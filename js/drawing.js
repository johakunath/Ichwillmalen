/* Fixed-resolution paper: rotation changes the camera, never the child's artwork. */
(async function () {
  const { nav, actions } = Studio.mount("free");
  const canvas = document.getElementById("paper"),
    ctx = canvas.getContext("2d", { alpha: false });
  const stage = document.getElementById("drawing-stage"),
    hint = document.getElementById("drawing-hint");
  const WIDTH = 1600,
    HEIGHT = 1100,
    PAPER = "#FFFEF9",
    HISTORY_LIMIT = 8,
    // An empty sheet for the question before a new page.
    BLANK =
      "data:image/svg+xml," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 11"><rect width="16" height="11" fill="${PAPER}"/></svg>`,
      );
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  let color = THEME.palette[1],
    brush = "pencil",
    size = 6,
    rainbow = false,
    mirror = false,
    kaleido = false,
    // The last real pen: a colour chosen with eraser or wand returns to it.
    pen = "pencil",
    hue = 0,
    hand = false;
  let undoStack = [],
    redoStack = [],
    active = null,
    stroke = null,
    zoom = 1,
    pan = { x: 0, y: 0 },
    fitScale = 1,
    minZoom = 1,
    pinch = null,
    gesture = false,
    ready = false;
  let penDown = false,
    hasArt = false,
    hasArtAt = new WeakMap();
  const pointers = new Map();
  const undo = Studio.button("undo", "Letzten Strich zurücknehmen", () =>
    restoreHistory(undoStack, redoStack),
  );
  const save = Studio.button(
    "album",
    "Bild in Meine Bilder speichern",
    async () => {
      const at = draft.revision;
      if (await Studio.save(canvas, "free", { image: canvas.toDataURL() }))
        draft.saved(at);
    },
  );
  save.dataset.save = "";
  const newPage = Studio.button("sheet", "Neues Blatt", () =>
    Studio.confirmNew(
      async () => {
        // A drawing that is not in the album yet is hung there first, so a
        // fresh sheet never costs a picture (undo works as well).
        if (hasArt && draft.unsaved) {
          const at = draft.revision;
          if (
            await Studio.save(
              canvas,
              "free",
              { image: canvas.toDataURL() },
              true,
            )
          )
            draft.saved(at);
        }
        // A stroke begun while the picture was being hung belongs to nothing.
        cancelStroke();
        remember();
        ctx.fillStyle = PAPER;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        hasArt = false;
        resetCamera();
        changed();
      },
      { now: canvas.toDataURL(), fresh: BLANK },
    ),
  );
  const redo = Studio.button("redo", "Strich wiederholen", () =>
    restoreHistory(redoStack, undoStack),
  );
  const full = Studio.button("full", "Vollbild", () => {
    const mode = Tablet.state();
    const toggle = async () => {
      try {
        if (active !== null) endStroke();
        await Tablet.toggleFullscreen();
      } catch (_) {
        Studio.toast(
          "Vollbild ist hier nicht verfügbar. Öffne das Atelier als installierte App.",
        );
      }
    };
    if (mode.browserFullscreen) Tablet.forParents(toggle);
    else if (mode.fullscreen) Studio.toast("Du spielst bereits im Vollbild.");
    else toggle();
  });
  full.dataset.ownFullscreen = "";
  const fullscreenHost =
    window.frameElement?.id === "tablet-play-frame" ? parent : window;
  const updateFullscreen = () => {
    const mode = Tablet.state(),
      enabled = mode.fullscreen;
    full.classList.toggle("on", enabled);
    full.setAttribute("aria-pressed", String(enabled));
    full.title = mode.browserFullscreen
      ? "Vollbild verlassen · Für Erwachsene"
      : enabled
        ? "Vollbild ist aktiv"
        : "Vollbild";
  };
  fullscreenHost.addEventListener("tabletchange", updateFullscreen);
  addEventListener(
    "pagehide",
    () => fullscreenHost.removeEventListener("tabletchange", updateFullscreen),
    { once: true },
  );
  updateFullscreen();
  const zoomOut = Studio.button("zoomout", "Verkleinern", () =>
    zoomAt(zoom / 1.25),
  );
  const zoomIn = Studio.button("zoomin", "Vergrößern", () =>
    zoomAt(zoom * 1.25),
  );
  const fit = Studio.button("fit", "Ganzes Blatt zeigen", () => {
    zoom = minZoom;
    pan = { x: 0, y: 0 };
    applyCamera();
  });
  const handBtn = Studio.button("grab", "Blatt verschieben", () => {
    hand = !hand;
    handBtn.classList.toggle("on", hand);
    handBtn.setAttribute("aria-pressed", String(hand));
    stage.classList.toggle("hand-mode", hand);
  });
  nav.append(newPage, save, undo, redo, handBtn);
  document.getElementById("draw-view").append(zoomOut, fit, zoomIn);
  actions.append(
    Studio.button("download", "Bild herunterladen", () =>
      Studio.download(canvas),
    ),
    full,
  );
  const ink = document.createElement("canvas");
  ink.width = WIDTH;
  ink.height = HEIGHT;
  const inkCtx = ink.getContext("2d");
  const draft = Studio.drafts("free", {
    warn: "Der Entwurf kann hier nicht gespeichert werden. Nutze „Herunterladen“.",
    keep: (old) =>
      old.image && old.hasArt !== false
        ? Studio.keepImage("free", old.image, { image: old.image })
        : null,
  });
  // Each history step remembers whether its sheet had a drawing on it.
  function snapshot() {
    const c = document.createElement("canvas");
    c.width = WIDTH;
    c.height = HEIGHT;
    c.getContext("2d").drawImage(canvas, 0, 0);
    hasArtAt.set(c, hasArt);
    return c;
  }
  function remember() {
    undoStack.push(snapshot());
    while (undoStack.length > HISTORY_LIMIT) release(undoStack.shift());
    redoStack.forEach(release);
    redoStack = [];
    updateUndo();
  }
  function release(c) {
    c.width = 0;
    c.height = 0;
  }
  function updateUndo() {
    undo.disabled = !undoStack.length;
    redo.disabled = !redoStack.length;
  }
  function restoreHistory(from, to) {
    if (!from.length || active !== null) return;
    to.push(snapshot());
    const c = from.pop();
    ctx.drawImage(c, 0, 0);
    hasArt = hasArtAt.get(c) ?? true;
    release(c);
    changed();
    updateUndo();
  }
  // An empty sheet shows the pen hint and needs no fresh sheet.
  function showEmpty() {
    hint.classList.toggle("hidden", hasArt);
    newPage.disabled = !hasArt;
  }
  function changed() {
    showEmpty();
    persist();
  }
  function persist() {
    if (!ready) return;
    draft.write({ image: canvas.toDataURL("image/png"), hasArt });
  }
  document
    .querySelector(".home-button")
    .addEventListener("click", async (e) => {
      e.preventDefault();
      if (active !== null) endStroke();
      await draft.done;
      location.href = "index.html";
    });
  function layout() {
    const r = stage.getBoundingClientRect();
    // The original document becomes hidden when fullscreen transfers to its frame.
    if (!r.width || !r.height) return;
    fitScale = Math.max(r.width / WIDTH, r.height / HEIGHT);
    minZoom = Math.min(r.width / WIDTH, r.height / HEIGHT) / fitScale;
    zoom = Math.max(minZoom, zoom);
    applyCamera();
  }
  function applyCamera() {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const w = WIDTH * fitScale * zoom,
      h = HEIGHT * fitScale * zoom;
    pan.x = Math.max(
      -Math.max(0, (w - r.width) / 2),
      Math.min(Math.max(0, (w - r.width) / 2), pan.x),
    );
    pan.y = Math.max(
      -Math.max(0, (h - r.height) / 2),
      Math.min(Math.max(0, (h - r.height) / 2), pan.y),
    );
    zoomOut.disabled = zoom <= minZoom + 0.001;
    zoomIn.disabled = zoom >= 8;
    fit.title = "Ganzes Blatt zeigen · " + Math.round(zoom * 100) + "%";
    canvas.style.width = WIDTH * fitScale + "px";
    canvas.style.height = HEIGHT * fitScale + "px";
    canvas.style.transform = `translate(${pan.x}px,${pan.y}px) scale(${zoom})`;
  }
  function zoomAt(value, clientX, clientY) {
    const r = stage.getBoundingClientRect();
    const x = (clientX ?? r.left + r.width / 2) - r.left - r.width / 2;
    const y = (clientY ?? r.top + r.height / 2) - r.top - r.height / 2;
    const next = Math.max(minZoom, Math.min(8, value));
    pan.x = x - ((x - pan.x) * next) / zoom;
    pan.y = y - ((y - pan.y) * next) / zoom;
    zoom = next;
    applyCamera();
  }
  stage.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoomAt(zoom * Math.exp(-e.deltaY * 0.002), e.clientX, e.clientY);
    },
    { passive: false },
  );
  function resetCamera() {
    zoom = 1;
    pan = { x: 0, y: 0 };
    layout();
  }
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * WIDTH,
      y: ((e.clientY - r.top) / r.height) * HEIGHT,
      p:
        e.pointerType === "pen" && e.pressure
          ? Math.max(0.15, e.pressure)
          : 0.5,
      // 0 while the pen stands as in writing, 1 when it lies almost flat.
      f:
        e.pointerType === "pen"
          ? Math.max(
              0,
              Math.min(1, (Math.hypot(e.tiltX, e.tiltY) - 48) / 17),
            ) || 0
          : 0,
    };
  }
  const tools = document.querySelector(".drawing-tools"),
    colors = document.getElementById("draw-colors");
  // Pens, stars and size dots carry the colour they will draw with.
  function showInk() {
    tools.style.setProperty("--ink-color", color);
    tools.classList.toggle("rainbow-ink", rainbow);
  }
  THEME.palette.forEach((value, i) => {
    const b = Studio.button(
      "",
      THEME.names[i],
      () => chooseColor(value),
      "paint-pot",
    );
    b.innerHTML = "<span></span>";
    b.style.setProperty("--paint", value);
    b.dataset.color = value;
    colors.append(b);
  });
  const colorless = (key) => key === "erase" || key === "wand";
  function chooseColor(value) {
    color = value;
    if (colorless(brush)) chooseBrush(pen);
    rainbow = false;
    rainbowBtn.classList.remove("on");
    rainbowBtn.setAttribute("aria-pressed", "false");
    colors.querySelectorAll("button").forEach((b) => {
      b.classList.toggle("on", b.dataset.color === color);
      b.setAttribute("aria-pressed", String(b.dataset.color === color));
    });
    showInk();
  }
  const brushes = document.getElementById("draw-brushes");
  Brushes.tools.forEach(([key, label]) => {
    const b = Studio.button("", label, () => chooseBrush(key));
    b.innerHTML = Brushes.illustration(key);
    b.dataset.brush = key;
    brushes.append(b);
  });
  function chooseBrush(value) {
    brush = value;
    if (!colorless(brush)) pen = brush;
    hand = false;
    handBtn.classList.remove("on");
    handBtn.setAttribute("aria-pressed", "false");
    stage.classList.remove("hand-mode");
    brushes.querySelectorAll("button").forEach((b) => {
      b.classList.toggle("on", b.dataset.brush === brush);
      b.setAttribute("aria-pressed", String(b.dataset.brush === brush));
    });
  }
  const sizes = document.getElementById("draw-sizes");
  [1, 3, 6, 12, 24].forEach((n) => {
    const b = Studio.button("", "Pinselgröße " + n, () => {
      size = n;
      Studio.select(sizes, b);
    });
    b.dataset.size = n;
    b.innerHTML =
      '<span class="brush-dot" style="--dot:' +
      { 1: 5, 3: 9, 6: 14, 12: 21, 24: 30 }[n] +
      'px"></span>';
    b.classList.toggle("on", n === size);
    b.setAttribute("aria-pressed", String(n === size));
    sizes.append(b);
  });
  const rainbowBtn = Studio.button("arc", "Regenbogenfarben", () => {
    rainbow = !rainbow;
    // Eraser and wand have no colours: rainbow goes on with a pen, as a colour does.
    if (rainbow && colorless(brush)) chooseBrush(pen);
    rainbowBtn.classList.toggle("on", rainbow);
    rainbowBtn.setAttribute("aria-pressed", String(rainbow));
    showInk();
  });
  const mirrorBtn = Studio.button("butterfly", "Spiegelmalen", () =>
    setSymmetry(!mirror, false),
  );
  const kaleidoBtn = Studio.button("kaleido", "Kaleidoskop", () =>
    setSymmetry(false, !kaleido),
  );
  // One picture beside its mirror, or six around the middle; never both.
  function setSymmetry(two, six) {
    mirror = two;
    kaleido = six;
    for (const [b, on] of [
      [mirrorBtn, mirror],
      [kaleidoBtn, kaleido],
    ]) {
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    }
  }
  document
    .getElementById("draw-magic")
    .append(rainbowBtn, mirrorBtn, kaleidoBtn);
  let around = null;
  // The six turns of the kaleidoscope, each with its mirror image.
  const turns = Array.from({ length: 12 }, (_, i) => {
    const angle = (Math.floor(i / 2) * Math.PI) / 3,
      flip = i % 2 ? -1 : 1,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    return [
      cos * flip,
      sin * flip,
      -sin,
      cos,
      WIDTH / 2 - (cos * flip * WIDTH) / 2 + (sin * HEIGHT) / 2,
      HEIGHT / 2 - (sin * flip * WIDTH) / 2 - (cos * HEIGHT) / 2,
    ];
  });
  const turned = ({ x, y, p }, [a, b, c, d, e, f]) => ({
    x: a * x + c * y + e,
    y: b * x + d * y + f,
    p,
  });
  // The part of the ink layer this stroke has reached, with room for the widest
  // pen: the kaleidoscope copies only that.
  function reach(...points) {
    const room = 20 + size * 6,
      box = (stroke.box ??= { l: WIDTH, t: HEIGHT, r: 0, b: 0 });
    for (const { x, y } of points) {
      box.l = Math.max(0, Math.min(box.l, Math.floor(x - room)));
      box.t = Math.max(0, Math.min(box.t, Math.floor(y - room)));
      box.r = Math.min(WIDTH, Math.max(box.r, Math.ceil(x + room)));
      box.b = Math.min(HEIGHT, Math.max(box.b, Math.ceil(y + room)));
    }
  }
  function drawSegment(a, b) {
    if (kaleido) reach(a, b);
    if (brush === "wand") {
      // The wand works on what lies under it, so it goes to every place itself.
      const places = kaleido
        ? turns
        : [[1, 0, 0, 1, 0, 0], ...(mirror ? [[-1, 0, 0, 1, WIDTH, 0]] : [])];
      for (const place of places)
        Brushes.render(
          inkCtx,
          turned(a, place),
          turned(b, place),
          { brush, size },
          stroke,
        );
      return;
    }
    Brushes.render(
      inkCtx,
      a,
      b,
      { brush, size, color, rainbow, mirror, width: WIDTH, paper: PAPER },
      stroke,
    );
  }
  function composite() {
    Brushes.finish(inkCtx, { brush, color, rainbow, width: WIDTH }, stroke);
    let layer = ink;
    if (kaleido && brush !== "wand") {
      if (!around) {
        around = document.createElement("canvas");
        around.width = WIDTH;
        around.height = HEIGHT;
      }
      const c = around.getContext("2d");
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, WIDTH, HEIGHT);
      const { l, t } = stroke.box,
        w = stroke.box.r - l,
        h = stroke.box.b - t;
      for (const turn of turns) {
        c.setTransform(...turn);
        if (w > 0 && h > 0) c.drawImage(ink, l, t, w, h, l, t, w, h);
      }
      layer = around;
    }
    ctx.drawImage(stroke.base, 0, 0);
    ctx.save();
    ctx.globalAlpha = Brushes.opacity(brush);
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  }
  function startStroke(e) {
    active = e.pointerId;
    const p = point(e);
    inkCtx.clearRect(0, 0, WIDTH, HEIGHT);
    stroke = { last: p, remaining: 0, hue, base: snapshot(), hadArt: hasArt };
    if (brush === "wand") {
      stroke.magic = MagicPens.wandSource(stroke.base, PAPER);
      twinkle(e);
    }
    drawSegment(p, p);
    composite();
    hasArt = true;
    hint.classList.add("hidden");
  }
  // Little lights follow the wand and go out again, also where there is no
  // colour to change: they are never part of the picture.
  let twinkled = 0;
  function twinkle(e) {
    if (
      performance.now() - twinkled < 45 ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    twinkled = performance.now();
    const r = stage.getBoundingClientRect(),
      light = document.createElement("i");
    light.className = "twinkle";
    light.style.left = e.clientX - r.left + (Math.random() - 0.5) * 46 + "px";
    light.style.top = e.clientY - r.top + (Math.random() - 0.5) * 46 + "px";
    light.style.setProperty(
      "--light",
      ["#ffc93c", "#e0573f", "#58a7d8", "#7fb868", "#a983c0"][
        Math.floor(Math.random() * 5)
      ],
    );
    light.addEventListener("animationend", () => light.remove());
    stage.append(light);
  }
  function endStroke() {
    if (active === null) return;
    // A wand that met no colour has changed nothing: no step to take back.
    if (stroke.magic && !stroke.touched) return cancelStroke();
    undoStack.push(stroke.base);
    while (undoStack.length > HISTORY_LIMIT) release(undoStack.shift());
    redoStack.forEach(release);
    redoStack = [];
    hue = stroke.hue;
    active = null;
    stroke = null;
    updateUndo();
    changed();
  }
  function cancelStroke() {
    if (active === null) return;
    ctx.drawImage(stroke.base, 0, 0);
    release(stroke.base);
    hasArt = stroke.hadArt;
    showEmpty();
    active = null;
    stroke = null;
    updateUndo();
  }
  function geometry() {
    const [a, b] = Array.from(pointers.values());
    return {
      cx: (a.x + b.x) / 2,
      cy: (a.y + b.y) / 2,
      d: Math.hypot(a.x - b.x, a.y - b.y),
    };
  }
  stage.addEventListener("pointerdown", (e) => {
    if (!ready || e.button > 0) return;
    if (e.pointerType === "pen") {
      penDown = true;
      if (active !== null) cancelStroke();
      pointers.clear();
      gesture = false;
      pinch = null;
    } else if (penDown || e.width > 50) return;
    if (pointers.size >= 2) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    stage.setPointerCapture(e.pointerId);
    if (pointers.size === 2) {
      cancelStroke();
      gesture = true;
      pinch = geometry();
    } else if (pointers.size === 1 && !gesture && !hand) startStroke(e);
    e.preventDefault();
  });
  stage.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    const previousPointer = pointers.get(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (hand && !gesture) {
      pan.x += e.clientX - previousPointer.x;
      pan.y += e.clientY - previousPointer.y;
      applyCamera();
    } else if (gesture && pointers.size >= 2) {
      const g = geometry();
      if (pinch) {
        const previous = zoom;
        zoom = Math.max(
          minZoom,
          Math.min(8, (zoom * g.d) / Math.max(1, pinch.d)),
        );
        const r = stage.getBoundingClientRect(),
          cx = pinch.cx - (r.left + r.width / 2),
          cy = pinch.cy - (r.top + r.height / 2);
        pan.x = g.cx - pinch.cx + cx - ((cx - pan.x) * zoom) / previous;
        pan.y = g.cy - pinch.cy + cy - ((cy - pan.y) * zoom) / previous;
        applyCamera();
      }
      pinch = g;
    } else if (e.pointerId === active && stroke) {
      let events = e.getCoalescedEvents?.();
      if (!events?.length) events = [e];
      for (const event of events) {
        const p = point(event);
        drawSegment(stroke.last, p);
        stroke.last = p;
      }
      composite();
      Sound.rub(
        brush,
        Math.hypot(
          e.clientX - previousPointer.x,
          e.clientY - previousPointer.y,
        ),
      );
      if (stroke.magic) twinkle(e);
    }
    e.preventDefault();
  });
  function pointerEnd(e) {
    if (e.pointerType === "pen") penDown = false;
    pointers.delete(e.pointerId);
    if (e.pointerId === active) endStroke();
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0) gesture = false;
  }
  stage.addEventListener("pointerup", pointerEnd);
  stage.addEventListener("pointercancel", pointerEnd);
  stage.addEventListener("lostpointercapture", pointerEnd);
  stage.addEventListener("contextmenu", (e) => e.preventDefault());
  new ResizeObserver(layout).observe(stage);
  chooseColor(color);
  chooseBrush(brush);
  updateUndo();
  hint.innerHTML = Icons("crayon");
  const idea = new URLSearchParams(location.search).get("idea");
  // The home screen offers sticker pictures as ideas; older links name a drawn figure.
  if (/^[a-z-]+$/.test(idea || "") && !Art.names[idea]) {
    const picture = new Image();
    picture.alt = "";
    picture.draggable = false;
    picture.onload = () => {
      hint.replaceChildren(picture);
      hint.setAttribute("aria-label", "Malidee");
    };
    picture.src = "templates/stickers/" + idea + ".webp";
  } else if (Art.names[idea]) {
    hint.innerHTML = Art.svg(idea);
    hint.setAttribute("aria-label", "Malidee: " + Art.names[idea]);
  }
  try {
    const id = new URLSearchParams(location.search).get("art");
    const transfer =
      window.frameElement?.id === "tablet-play-frame"
        ? parent.DrawingTransfer?.()
        : null;
    if (transfer) await transfer.pending;
    const saved =
      transfer ||
      (id
        ? (await StudioStore.get(id))?.data
        : await StudioStore.getDraft("free"));
    if (transfer) draft.adopt(transfer.draft);
    else if (!id) draft.restore(saved);
    if (transfer) {
      undoStack = transfer.undoStack;
      redoStack = transfer.redoStack;
      hasArtAt = transfer.hasArtAt || hasArtAt;
      chooseColor(transfer.color);
      chooseBrush(transfer.brush);
      pen = transfer.pen;
      size = transfer.size;
      Studio.select(sizes, sizes.querySelector('[data-size="' + size + '"]'));
      rainbow = transfer.rainbow;
      rainbowBtn.classList.toggle("on", rainbow);
      rainbowBtn.setAttribute("aria-pressed", String(rainbow));
      showInk();
      setSymmetry(transfer.mirror, transfer.kaleido);
      zoom = transfer.zoom;
      pan = transfer.pan;
      updateUndo();
    }
    if (saved?.image) {
      const im = new Image();
      im.src = saved.image;
      await im.decode();
      ctx.drawImage(im, 0, 0, WIDTH, HEIGHT);
      hasArt = saved.hasArt !== false;
      showEmpty();
    }
  } catch (_) {}
  showEmpty();
  ready = true;
  canvas.dataset.ready = "true";
  if (window === window.top)
    window.DrawingTransfer = () => {
      if (active !== null) endStroke();
      const state = {
        image: canvas.toDataURL(),
        hasArt,
        brush,
        pen,
        color,
        size,
        rainbow,
        mirror,
        kaleido,
        zoom,
        pan: { ...pan },
        undoStack,
        redoStack,
        hasArtAt,
        draft: draft.handOver(),
        pending: draft.done,
      };
      ready = false;
      window.DrawingTransfer = null;
      // Ownership moves to the visible editor; do not retain old image buffers.
      undoStack = [];
      redoStack = [];
      canvas.width = ink.width = 1;
      canvas.height = ink.height = 1;
      return state;
    };
  layout();
})();
