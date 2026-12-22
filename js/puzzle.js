(async function () {
  const { nav } = Studio.mount("puzzle");
  const board = document.getElementById("puzzle-board"),
    tray = document.getElementById("puzzle-tray"),
    tools = document.getElementById("puzzle-tools");
  let list = [],
    file = "templates/water/garden-kitten.webp",
    columns = 2,
    rows = 2,
    placed = [],
    image = null,
    chosen = null,
    order = [],
    loading = 0,
    ghost = null,
    dragId = null,
    ready = false;
  const layouts = [
    [2, 2],
    [3, 2],
    [3, 3],
  ];
  const nextButton = Studio.button("arrow", "Nächstes Puzzle", next);
  nav.append(
    Studio.button("photos", "Ein anderes Puzzlebild", choosePicture),
    nextButton,
  );
  // The button shows the pieces as they are now: four, six or nine.
  const sizeButton = Studio.button(
    "grid",
    "Anzahl der Puzzleteile",
    chooseSize,
  );
  const againButton = Studio.button("grid", "Dieses Puzzle nochmal", () =>
    load(),
  );
  againButton.classList.add("puzzle-again");
  againButton.hidden = true;
  // Only for screen readers: the ending itself needs no words.
  const spoken = document.createElement("p");
  spoken.className = "unseen";
  spoken.setAttribute("role", "status");
  tools.append(sizeButton, againButton, spoken);
  const miniGrid = (c, r) =>
    `<span class="mini-grid" style="grid-template-columns:repeat(${c},1fr)">${"<i></i>".repeat(c * r)}</span>`;
  const following = () =>
    list[(list.findIndex((it) => it.file === file) + 1) % list.length];
  const shuffle = Studio.shuffle;
  function persist() {
    if (ready)
      StudioStore.draft("puzzle", { file, columns, rows, placed }).catch(
        () => {},
      );
  }
  async function load(reset = true) {
    const request = ++loading;
    ready = false;
    chosen = null;
    ghost?.remove();
    ghost = null;
    dragId = null;
    if (reset) placed = [];
    const im = new Image();
    im.src = file;
    try {
      await im.decode();
      if (request !== loading) return;
      image = im;
      order = shuffle(Array.from({ length: columns * rows }, (_, i) => i));
      ready = true;
      render();
      persist();
    } catch (_) {
      if (request === loading) {
        Studio.toast("Dieses Bild lädt gerade nicht. Wähle ein anderes Bild.");
      }
    }
  }
  function render() {
    board.innerHTML = "";
    tray.innerHTML = "";
    board.classList.remove("complete");
    againButton.hidden = true;
    spoken.textContent = "";
    sizeButton.innerHTML = miniGrid(columns, rows);
    Studio.showNext(nextButton, following()?.file);
    const guide = new Image();
    guide.src = file;
    guide.className = "puzzle-guide";
    guide.alt = "So sieht dein fertiges Puzzle aus";
    board.append(guide);
    for (let i = 0; i < columns * rows; i++) {
      const slot = document.createElement("button");
      slot.className = "puzzle-slot";
      slot.dataset.slot = i;
      slot.setAttribute("aria-label", `Platz ${i + 1}`);
      slot.style.left = ((i % columns) / columns) * 100 + "%";
      slot.style.top = (Math.floor(i / columns) / rows) * 100 + "%";
      slot.style.width = 100 / columns + "%";
      slot.style.height = 100 / rows + "%";
      slot.addEventListener("click", () => {
        if (chosen === i) place(i);
        else if (chosen !== null) showHint(chosen);
      });
      board.append(slot);
    }
    order.forEach((i) => {
      const piece = document.createElement("button");
      piece.className = "puzzle-piece";
      piece.dataset.piece = i;
      piece.setAttribute("aria-label", `Puzzleteil ${i + 1}`);
      piece.style.backgroundImage = `url("${file}")`;
      piece.style.backgroundSize = `${columns * 100}% ${rows * 100}%`;
      piece.style.backgroundPosition = `${((i % columns) / (columns - 1)) * 100}% ${(Math.floor(i / columns) / (rows - 1)) * 100}%`;
      if (placed.includes(i)) {
        putOnBoard(piece, i);
      } else {
        tray.append(piece);
        PlayDrag(piece, {
          disabled: () => !ready,
          start(e) {
            chosen = i;
            dragId = i;
            updateChoice();
            ghost = piece.cloneNode(true);
            ghost.removeAttribute("data-piece");
            ghost.setAttribute("aria-hidden", "true");
            ghost.className = "puzzle-piece moving";
            const r = board.getBoundingClientRect();
            ghost.style.width = r.width / columns + "px";
            ghost.style.height = r.height / rows + "px";
            ghost.style.left = e.clientX - r.width / columns / 2 + "px";
            ghost.style.top = e.clientY - r.height / rows / 2 + "px";
            document.body.append(ghost);
            piece.classList.add("piece-space");
            Sound.play("lift");
          },
          move(e) {
            if (!ghost) return;
            ghost.style.left = e.clientX - ghost.offsetWidth / 2 + "px";
            ghost.style.top = e.clientY - ghost.offsetHeight / 2 + "px";
          },
          end(e, cancelled) {
            ghost?.remove();
            ghost = null;
            dragId = null;
            piece.classList.remove("piece-space");
            if (cancelled) {
              chosen = null;
              updateChoice();
              return;
            }
            const slot = board
              .querySelector(`[data-slot="${i}"]`)
              .getBoundingClientRect();
            const tolerance = Math.min(slot.width, slot.height) * 0.18;
            if (
              e.clientX >= slot.left - tolerance &&
              e.clientX <= slot.right + tolerance &&
              e.clientY >= slot.top - tolerance &&
              e.clientY <= slot.bottom + tolerance
            )
              place(i);
            else showHint(i);
          },
          tap() {
            chosen = chosen === i ? null : i;
            updateChoice();
            if (chosen !== null) showHint(i);
          },
        });
      }
    });
    layout();
    updateChoice();
    if (placed.length === columns * rows) finish();
  }
  function putOnBoard(piece, i) {
    piece.classList.remove("chosen");
    piece.classList.add("placed");
    piece.disabled = true;
    piece.style.left = ((i % columns) / columns) * 100 + "%";
    piece.style.top = (Math.floor(i / columns) / rows) * 100 + "%";
    piece.style.width = 100 / columns + "%";
    piece.style.height = 100 / rows + "%";
    board.append(piece);
    const slot = board.querySelector(`[data-slot="${i}"]`);
    slot.classList.add("filled");
    slot.disabled = true;
  }
  function place(i) {
    if (placed.includes(i) || !ready) return;
    placed.push(i);
    const piece = tray.querySelector(`[data-piece="${i}"]`);
    putOnBoard(piece, i);
    chosen = null;
    updateChoice();
    persist();
    Sound.play("snap");
    if (placed.length === columns * rows) {
      finish();
      Sound.play("done");
    }
  }
  function updateChoice() {
    tray.querySelectorAll(".puzzle-piece").forEach((p) => {
      p.classList.toggle("chosen", Number(p.dataset.piece) === chosen);
      p.setAttribute(
        "aria-pressed",
        String(Number(p.dataset.piece) === chosen),
      );
    });
    board
      .querySelectorAll(".puzzle-slot")
      .forEach((s) => s.classList.remove("hint"));
  }
  function showHint(i) {
    board
      .querySelectorAll(".puzzle-slot")
      .forEach((s) => s.classList.toggle("hint", Number(s.dataset.slot) === i));
  }
  // The ending: the seams close, light runs over the picture and it grows into
  // the room of the empty tray. The rail then offers the same pieces again.
  function finish() {
    board.classList.add("complete");
    againButton.innerHTML = Array.from(
      { length: 4 },
      (_, i) =>
        `<i style="background-image:url('${file}');background-position:${(i % 2) * 100}% ${i > 1 ? 100 : 0}%"></i>`,
    ).join("");
    againButton.hidden = false;
    layout();
    spoken.textContent = "Dein Bild ist fertig.";
  }
  function next() {
    if (!list.length) return;
    file = following().file;
    load();
  }
  function chooseSize() {
    const content = document.createElement("div");
    content.className = "puzzle-options";
    layouts.forEach(([c, r]) => {
      const b = document.createElement("button");
      b.setAttribute("aria-label", `${c * r} Teile`);
      b.setAttribute("aria-pressed", String(c === columns && r === rows));
      // The child's own picture, cut the way it would be.
      b.innerHTML = `<span class="cut-picture" style="background-image:url('${file}');grid-template-columns:repeat(${c},1fr)">${"<i></i>".repeat(c * r)}</span><small>${c * r} Teile</small>`;
      b.addEventListener("click", () => {
        columns = c;
        rows = r;
        load();
        dialog.close();
      });
      content.append(b);
    });
    const dialog = Studio.modal("Kleine oder große Teile?", content);
  }
  function choosePicture() {
    const content = document.createElement("div");
    content.className = "puzzle-pictures";
    list.forEach((it) => {
      const b = document.createElement("button");
      b.setAttribute("aria-label", it.name);
      const im = new Image();
      im.src = it.file;
      im.loading = "lazy";
      im.alt = it.name;
      b.append(im);
      b.addEventListener("click", () => {
        file = it.file;
        load();
        dialog.close();
      });
      content.append(b);
    });
    const dialog = Studio.modal("Welches Bild möchtest du puzzeln?", content);
  }
  // Tray on the left (below on a phone), board next to it. The board gets what
  // the tray leaves; the pieces get the column count that makes them biggest.
  function layout() {
    if (!image || dragId !== null) return;
    const play = tray.parentElement,
      r = play.getBoundingClientRect(),
      phone = innerWidth <= 650,
      ratio = image.naturalWidth / image.naturalHeight,
      gap = parseFloat(getComputedStyle(tray).gap) || 0,
      between = parseFloat(getComputedStyle(play).gap) || 0,
      upright = r.height > r.width,
      done = board.classList.contains("complete");
    // On an upright tablet pieces lie above the picture, never below it.
    play.classList.toggle("upright", upright);
    tray.hidden = done;
    let w, h, trayW, trayH;
    if (done) {
      w = Math.min(r.width, r.height * ratio);
      h = w / ratio;
    } else if (upright) {
      trayW = r.width;
      trayH = r.height * (phone ? 0.36 : 0.3);
      w = r.width;
      h = Math.min(w / ratio, r.height - trayH - between);
    } else {
      // Four and six pieces fit in one column, nine need two.
      trayW = r.width * (columns * rows > 6 ? 0.25 : 0.19);
      trayH = r.height;
      w = r.width - trayW - between;
      h = Math.min(w / ratio, r.height);
    }
    w = h * ratio;
    board.style.width = Math.floor(w) + "px";
    board.style.height = Math.floor(h) + "px";
    if (done) return;
    tray.style.width = Math.floor(trayW) + "px";
    tray.style.height = upright ? Math.floor(trayH) + "px" : "";
    const count = columns * rows,
      pieceRatio = (ratio * rows) / columns;
    let best = { w: 0, cols: 1 };
    for (let cols = 1; cols <= count; cols++) {
      const lines = Math.ceil(count / cols);
      const pw = Math.min(
        (trayW - gap * (cols - 1)) / cols,
        ((trayH - gap * (lines - 1)) / lines) * pieceRatio,
        w / columns,
      );
      if (pw > best.w) best = { w: pw, cols };
    }
    tray.style.gridTemplateColumns = `repeat(${best.cols}, auto)`;
    tray.querySelectorAll(".puzzle-piece").forEach((p) => {
      p.style.width = Math.floor(best.w) + "px";
      p.style.height = Math.floor(best.w / pieceRatio) + "px";
    });
  }
  new ResizeObserver(layout).observe(document.querySelector(".puzzle-play"));
  try {
    // Bilderpuzzle has its own pictures. A puzzle begun on an older picture
    // (from the Zauberwasser list or a retired one) can still be finished.
    const manifest = await Studio.library(),
      known = [...(manifest.puzzle || []), ...manifest.water];
    list = (manifest.puzzle?.length ? manifest.puzzle : manifest.water).filter(
      (it) => !it.retired,
    );
    if (!list.some((it) => it.file === file)) file = list[0].file;
    const saved = await StudioStore.getDraft("puzzle");
    if (
      saved &&
      known.some((it) => it.file === saved.file) &&
      layouts.some(([c, r]) => c === saved.columns && r === saved.rows)
    ) {
      file = saved.file;
      columns = saved.columns;
      rows = saved.rows;
      placed = (saved.placed || []).filter(
        (n, i, a) =>
          Number.isInteger(n) &&
          n >= 0 &&
          n < columns * rows &&
          a.indexOf(n) === i,
      );
    }
  } catch (_) {}
  await load(false);
})();
