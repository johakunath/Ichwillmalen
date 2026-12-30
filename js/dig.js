/* Dino-Ausgrabung: the bones of a dinosaur lie in the sand. The pen brushes
   them free (pressing harder clears more, light strokes work as well) and
   carries them up into the shadow of the dinosaur. With the last bone it wakes
   up, stomps into the museum, it gets dark and the light goes out. That is the
   end until the child asks for a new dig.
   A bone is "buried", then "loose" (it can be carried), then "in". */
(function () {
  const { nav } = Studio.mount("dig");
  const W = 1200,
    H = 800,
    INK = "#4a2210";
  const $ = (id) => document.getElementById(id);
  const world = $("dig-world"),
    dinoBox = $("dig-dino"),
    skeleton = $("dig-skeleton"),
    readyPen = $("dig-pen"),
    held = $("dig-brush"),
    sand = $("dig-sand").getContext("2d"),
    fling = Splash($("dig-grains"));
  const dino = DigDinos.trex;
  // Where the dinosaur stands, and how big its sticker is there.
  const stand = { x: 510, y: 44, scale: 0.865 };
  const door = { x: 165, y: 428 };
  // The top of the sand.
  const GROUND = "M0 440Q150 424 300 438T600 436T900 440T1200 434V800H0Z";
  const random = (a, b) => a + Math.random() * (b - a);
  const share = (value, whole) => (value / whole) * 100 + "%";
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- The meadow with the museum, and the night
  const museum = `<g transform="translate(24 428)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"><rect x="6" y="-140" width="270" height="140" fill="#e9dcc0"/><path d="M-10-138 141-226 292-138Z" fill="#d9785a"/>${[18, 64, 196, 242].map((x) => `<rect x="${x}" y="-130" width="22" height="130" rx="6" fill="#fff6e2" stroke-width="5"/>`).join("")}<path d="M98 0v-74a43 43 0 0 1 86 0V0Z" fill="#5b3a63"/><g id="dig-door"><path d="M98 0v-74a43 43 0 0 1 86 0V0Z" fill="#7fb3d0"/><path d="M141 0v-116" stroke-width="4"/></g></g><g transform="translate(144 232) scale(.18)">${dino.bones.find((b) => b.key === "skull").svg}</g>`;
  $("dig-land").innerHTML =
    `<defs><linearGradient id="dig-sky" x2="0" y2="1"><stop stop-color="#8fd3f4"/><stop offset="1" stop-color="#e4f6fb"/></linearGradient></defs>
<rect width="1200" height="470" fill="url(#dig-sky)"/>
<image href="templates/stickers/vulkan.webp" x="330" y="190" width="190" height="190" opacity=".75"/>
<path d="M0 380Q300 330 640 372T1200 350V470H0Z" fill="#8cc761"/>
<image href="templates/stickers/palme.webp" x="1010" y="130" width="230" height="300"/>
${museum}<g id="dig-steps" fill="#6b9a45"></g>
<path d="${GROUND}" fill="#a86f3c"/>
<g fill="#8f5a2e"><ellipse cx="90" cy="776" rx="40" ry="14"/><ellipse cx="400" cy="590" rx="30" ry="12"/><ellipse cx="596" cy="782" rx="54" ry="14"/><ellipse cx="800" cy="566" rx="34" ry="12"/><ellipse cx="1130" cy="770" rx="44" ry="15"/></g>`;
  $("dig-night").innerHTML =
    `<rect width="1200" height="800" fill="#1a2250" opacity=".68"/><g fill="#fff6c9"><circle cx="420" cy="70" r="5"/><circle cx="560" cy="130" r="4"/><circle cx="730" cy="60" r="5"/><circle cx="880" cy="150" r="4"/><circle cx="640" cy="230" r="4"/><circle cx="960" cy="60" r="4"/></g><path d="M1080 50a46 46 0 1 0 50 62 38 38 0 0 1-50-62Z" fill="#ffe9a0"/><g id="dig-light"><path d="M122 428v-74a43 43 0 0 1 86 0v74Z" fill="#ffd95e" stroke="${INK}" stroke-width="6"/><path d="M110 432h110l34 44H76Z" fill="#ffd95e" opacity=".35"/></g>`;

  // ---- The bones
  const svgBone = (bone) =>
    `<g data-bone="${bone.key}"><g class="turning">${bone.svg}</g></g>`;
  // Points all over the bone, seen from its middle: whether the sand is off
  // and whether the pen is on it is asked at these points.
  async function measure(bone) {
    const image = new Image();
    image.src =
      "data:image/svg+xml," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${dino.width}" height="${dino.height}">${bone.svg}</svg>`,
      );
    await image.decode();
    const step = 5,
      canvas = document.createElement("canvas");
    canvas.width = Math.ceil(dino.width / step);
    canvas.height = Math.ceil(dino.height / step);
    const c = canvas.getContext("2d");
    c.drawImage(image, 0, 0, dino.width / step, dino.height / step);
    const data = c.getImageData(0, 0, canvas.width, canvas.height).data,
      points = [];
    for (let i = 0; i < data.length / 4; i++)
      if (data[i * 4 + 3] > 120)
        points.push([
          ((i % canvas.width) + 0.5) * step - bone.middle[0],
          (Math.floor(i / canvas.width) + 0.5) * step - bone.middle[1],
        ]);
    return points;
  }
  const slot = (bone) => ({
    x: stand.x + bone.middle[0] * stand.scale,
    y: stand.y + bone.middle[1] * stand.scale,
    turn: 0,
    scale: stand.scale,
  });
  const pieces = dino.bones.map((bone) => ({
    bone,
    key: bone.key,
    slot: slot(bone),
    points: [],
    state: "buried",
    // Where it lies: the middle, how it is turned, how big.
    at: { x: 0, y: 0, turn: 0, scale: 1 },
    home: null,
    move: 0,
    node: null,
  }));
  function show(piece) {
    const { x, y, turn, scale } = piece.at,
      [mx, my] = piece.bone.middle;
    piece.node.setAttribute(
      "transform",
      `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${scale.toFixed(3)}) translate(${-mx} ${-my})`,
    );
  }
  // Put it where its state says: below the sand, above it, or in the skeleton.
  function sort(piece) {
    const place = skeleton.querySelector(`[data-bone="${piece.key}"]`);
    place.classList.toggle("in", piece.state === "in");
    piece.node.remove();
    if (piece.state === "in") return;
    $(piece.state === "loose" ? "dig-loose" : "dig-buried").append(piece.node);
    show(piece);
  }
  // Glide to `to` in `time` milliseconds. A newer glide or the pen takes over.
  function glide(piece, to, time, after) {
    const id = ++piece.move,
      from = { ...piece.at },
      began = performance.now();
    const step = (now) => {
      if (id !== piece.move) return;
      const t = time ? Math.min(1, Math.max(0, (now - began) / time)) : 1,
        eased = 1 - (1 - t) ** 3;
      for (const k of Object.keys(to))
        piece.at[k] = from[k] + (to[k] - from[k]) * eased;
      show(piece);
      if (t < 1) requestAnimationFrame(step);
      else after?.();
    };
    if (time) requestAnimationFrame(step);
    else step(began);
  }
  // Its points in the scene.
  function* spots(piece) {
    const { x, y, turn, scale } = piece.at,
      cos = Math.cos((turn * Math.PI) / 180) * scale,
      sin = Math.sin((turn * Math.PI) / 180) * scale;
    for (const [px, py] of piece.points)
      yield [x + px * cos - py * sin, y + px * sin + py * cos];
  }
  // The loose bone under the pen, with some room around it.
  function under(p) {
    let best = null,
      near = 34;
    for (const piece of pieces) {
      if (piece.state !== "loose") continue;
      for (const [x, y] of spots(piece)) {
        const way = Math.hypot(x - p.x, y - p.y);
        if (way < near) {
          near = way;
          best = piece;
        }
      }
    }
    return best;
  }

  // ---- The sand
  // Always the same grains, so a dig that is opened again looks the same.
  const pour = (() => {
    const full = document.createElement("canvas");
    full.width = W;
    full.height = H;
    const c = full.getContext("2d");
    c.fillStyle = "#efbf6e";
    c.fill(new Path2D(GROUND));
    c.globalCompositeOperation = "source-atop";
    let seed = 7;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = ["#d99a4a", "#f8d896", "#c98a3e"][i % 3];
      c.beginPath();
      c.arc(next() * W, 420 + next() * 380, 1 + next() * 2, 0, 7);
      c.fill();
    }
    return () => {
      sand.globalCompositeOperation = "source-over";
      sand.clearRect(0, 0, W, H);
      sand.drawImage(full, 0, 0);
    };
  })();
  function wipe(x, y, r, strength) {
    sand.globalCompositeOperation = "destination-out";
    const soft = sand.createRadialGradient(x, y, r * 0.45, x, y, r);
    soft.addColorStop(0, `rgb(0 0 0 / ${strength})`);
    soft.addColorStop(1, "rgb(0 0 0 / 0)");
    sand.fillStyle = soft;
    sand.beginPath();
    sand.arc(x, y, r, 0, Math.PI * 2);
    sand.fill();
  }
  // How much sand lies where, at an eighth of the size.
  const small = document.createElement("canvas");
  small.width = W / 8;
  small.height = H / 8;
  const smallCtx = small.getContext("2d", { willReadFrequently: true });
  let looked = 0;
  function look() {
    looked = performance.now();
    smallCtx.clearRect(0, 0, small.width, small.height);
    smallCtx.drawImage(sand.canvas, 0, 0, small.width, small.height);
    const data = smallCtx.getImageData(0, 0, small.width, small.height).data;
    for (const piece of pieces) {
      if (piece.state !== "buried") continue;
      let free = 0;
      for (const [x, y] of spots(piece)) {
        const i = Math.floor(y / 8) * small.width + Math.floor(x / 8);
        if (data[i * 4 + 3] < 110) free++;
      }
      if (free >= piece.points.length * 0.72) loosen(piece);
    }
  }
  // Free enough: the last sand falls off, and it can be carried.
  function loosen(piece) {
    let i = 0;
    for (const [x, y] of spots(piece)) if (i++ % 5 === 0) wipe(x, y, 34, 1);
    piece.state = "loose";
    sort(piece);
    replay(piece.node.firstChild, "freed");
    fling(piece.at.x, piece.at.y, "#efbf6e", 14, 6);
    Sound.play("found");
  }

  // ---- What is kept: where the bones are and where the sand is gone
  let ready = false;
  function persist() {
    if (!ready) return;
    const mask = document.createElement("canvas");
    mask.width = W / 4;
    mask.height = H / 4;
    const c = mask.getContext("2d");
    c.drawImage(sand.canvas, 0, 0, mask.width, mask.height);
    c.globalCompositeOperation = "source-in";
    c.fillRect(0, 0, mask.width, mask.height);
    StudioStore.draft("dig", {
      dino: "trex",
      bones: Object.fromEntries(
        pieces.map(({ key, state, home }) => [key, { state, ...home }]),
      ),
      sand: mask.toDataURL("image/png"),
    }).catch(() => {});
  }
  const usable = (saved) =>
    saved?.dino === "trex" &&
    typeof saved.sand === "string" &&
    pieces.every(({ key }) => {
      const b = saved.bones?.[key];
      return (
        ["buried", "loose", "in"].includes(b?.state) &&
        [b.x, b.y, b.turn].every(Number.isFinite)
      );
    });
  async function restore(saved) {
    const mask = new Image();
    mask.src = saved.sand;
    await mask.decode();
    pour();
    sand.globalCompositeOperation = "destination-in";
    sand.drawImage(mask, 0, 0, W, H);
    for (const piece of pieces) {
      const { state, x, y, turn } = saved.bones[piece.key];
      piece.state = state;
      piece.home = { x, y, turn };
      piece.at = { x, y, turn, scale: piece.bone.lie };
      sort(piece);
    }
  }

  // ---- A new dig, and its end
  let visit = 0,
    walking = null;
  const all = (state) => pieces.every((piece) => piece.state === state);
  const wait = (ms) =>
    new Promise((resolve) => setTimeout(resolve, calm() ? ms / 4 : ms));
  function clearStage() {
    visit++;
    walking?.cancel();
    walking = null;
    world.classList.remove("awake", "open", "night", "dark", "over", "still");
    $("dig-steps").replaceChildren();
    readyPen.hidden = true;
  }
  function bury() {
    clearStage();
    pour();
    // Six places in two rows, apart from each other; who lies where changes.
    const places = Studio.shuffle(
      pieces.map((_, i) => ({ x: 125 + i * 190, y: i % 2 ? 682 : 566 })),
    );
    pieces.forEach((piece, i) => {
      piece.move++;
      const home = {
        x: places[i].x + random(-14, 14),
        y: places[i].y + random(-8, 8),
        turn: random(-32, 32),
      };
      piece.state = "buried";
      piece.home = home;
      piece.at = { ...home, scale: piece.bone.lie };
      sort(piece);
    });
    // One bone looks out already, and the pen lies beside it.
    const first = pieces[Math.floor(Math.random() * pieces.length)];
    const { x, y } = first.home;
    for (const [dx, dy] of [
      [-22, -10],
      [0, 0],
      [22, 8],
    ])
      wipe(x + dx, y + dy, 38, 0.9);
    pointAt(first);
    refresh();
    persist();
  }
  function pointAt(piece) {
    readyPen.style.left = share(piece.at.x, W);
    readyPen.style.top = share(piece.at.y, H);
    readyPen.hidden = false;
  }
  function refresh() {
    brushButton.disabled = all("in");
  }
  // The last bone is in. All of it follows from that one touch.
  async function wake() {
    const turn = visit,
      gone = () => turn !== visit;
    await wait(450);
    if (gone()) return;
    world.classList.add("awake");
    Sound.play("done");
    await wait(1900);
    if (gone()) return;
    world.classList.add("open");
    // To the museum: smaller with every step, because the door is far away.
    const steps = 11,
      way = ((door.x - (stand.x + (dino.width * stand.scale) / 2)) / W) * 100,
      far = ((door.y - (stand.y + dino.height * stand.scale)) / H) * 100,
      frames = Array.from({ length: steps * 2 + 1 }, (_, i) => {
        const t = i / (steps * 2),
          up = i % 2 ? 1.6 : 0,
          tilt = i % 2 ? (i % 4 === 1 ? 4 : -4) : 0;
        return {
          transform: `translate(${way * t}cqw, ${far * t - up}cqh) scale(${1 - 0.74 * t}) rotate(${tilt}deg)`,
          opacity: 1,
        };
      });
    frames.push({ ...frames.at(-1), opacity: 0 });
    const time = calm() ? 400 : 4600;
    walking = dinoBox.animate(frames, { duration: time, fill: "forwards" });
    for (let i = 1; i <= steps; i++) {
      await wait(time / (steps + 0.5));
      if (gone()) return;
      Sound.play("foot");
      const t = i / steps,
        x = stand.x + (dino.width * stand.scale) / 2,
        size = 1 - 0.74 * t;
      if (i < steps - 1)
        $("dig-steps").insertAdjacentHTML(
          "beforeend",
          `<ellipse cx="${(x + (door.x - x) * t).toFixed(0)}" cy="${422 - (i % 2) * 11 * size}" rx="${(19 * size).toFixed(1)}" ry="${(8 * size).toFixed(1)}"/>`,
        );
    }
    await walking.finished.catch(() => {});
    if (gone()) return;
    world.classList.remove("open");
    await wait(500);
    if (gone()) return;
    world.classList.add("night");
    await wait(3200);
    if (gone()) return;
    world.classList.add("dark", "over");
  }
  // Opened again after the end: it is night already, and quiet.
  function asleep() {
    world.classList.add("still", "awake", "night", "dark", "over");
    refresh();
  }

  // ---- The rail
  const picture = (body) =>
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -20 632 485" width="632" height="485">${body}</svg>`,
    );
  function again() {
    const touched = pieces.some((piece) => piece.state !== "buried");
    if (!touched || all("in")) return bury();
    // A dig that has begun is not lost by one tap.
    const drawn = (test) =>
      pieces
        .map(
          (piece) =>
            `<g opacity="${test(piece) ? 1 : 0.18}">${piece.bone.svg}</g>`,
        )
        .join("");
    Studio.confirmNew(bury, {
      now: picture(
        `<rect x="-60" y="-20" width="632" height="485" fill="#dff3fb"/>${drawn((piece) => piece.state !== "buried")}`,
      ),
      fresh: picture(
        `<rect x="-60" y="-20" width="632" height="485" fill="#efbf6e"/><ellipse cx="256" cy="250" rx="190" ry="110" fill="#a86f3c"/><g transform="translate(140 175) scale(.95)">${pieces.find((piece) => piece.key === "skull").bone.svg}</g>`,
      ),
      label: "Neue Ausgrabung",
      keep: "Weitergraben",
    });
  }
  nav.append(Studio.button("refill", "Neue Ausgrabung", again));
  // The brush shows what can be done next: a loose bone and its place, or
  // where something still lies in the sand.
  const brushButton = Studio.button(
    "sandbrush",
    "Zeig mir einen Knochen",
    () => {
      const loose = pieces.find((piece) => piece.state === "loose");
      if (loose) {
        replay(loose.node.firstChild, "freed");
        return hint(loose);
      }
      const buried = pieces.find((piece) => piece.state === "buried");
      if (!buried) return;
      pointAt(buried);
      replay(readyPen, "sweeps");
    },
  );
  $("dig-tools").append(brushButton);
  const hint = (piece) =>
    replay(skeleton.querySelector(`[data-bone="${piece.key}"]`), "here");

  // ---- The pen: on a loose bone it carries, on sand it brushes
  let carried = null,
    grip = null,
    last = null;
  function hold(p) {
    const shown = !!p && !carried && p.y > 400 && !all("in") && !under(p);
    held.classList.toggle("shown", shown);
    if (!shown) return;
    held.style.left = share(p.x, W);
    held.style.top = share(p.y, H);
  }
  function brush(p, way) {
    // Between a light stroke and a firm one lies about double the width.
    const force = Math.min(1, Math.max(0.15, p.pressure || 0.5));
    wipe(p.x, p.y, 36 + 40 * force, 0.4 + 0.6 * force);
    if (Math.random() < 0.35 && way > 3)
      fling(p.x, p.y, Math.random() < 0.5 ? "#efbf6e" : "#d99a4a", 2, 5, 4);
  }
  PenArea(world, {
    width: W,
    height: H,
    hover: hold,
    start(p) {
      if (!ready || all("in")) return false;
      carried = under(p);
      if (carried) {
        const piece = carried;
        grip = { x: piece.at.x - p.x, y: piece.at.y - p.y };
        $("dig-loose").append(piece.node);
        glide(piece, { turn: 0, scale: stand.scale }, 180);
        hint(piece);
        Sound.play("lift");
      } else {
        if (p.y < 425) return false;
        brush(p, 0);
      }
      readyPen.hidden = true;
      last = p;
      hold(p);
    },
    move(p) {
      if (carried) {
        carried.at.x = Math.min(W - 20, Math.max(20, p.x + grip.x));
        carried.at.y = Math.min(H - 20, Math.max(20, p.y + grip.y));
        show(carried);
        return;
      }
      const way = Math.hypot(p.x - last.x, p.y - last.y);
      if (way < 4) return;
      const count = Math.ceil(way / 14);
      for (let i = 1; i <= count; i++)
        brush(
          {
            x: last.x + ((p.x - last.x) * i) / count,
            y: last.y + ((p.y - last.y) * i) / count,
            pressure: p.pressure,
          },
          way,
        );
      Sound.rub("sand", (way * world.clientWidth) / W);
      last = p;
      if (performance.now() - looked > 250) look();
    },
    end() {
      if (carried) drop(carried);
      else look();
      carried = null;
      persist();
    },
  });
  function drop(piece) {
    const { x, y } = piece.slot;
    if (Math.hypot(piece.at.x - x, piece.at.y - y) < 95) {
      piece.state = "in";
      Sound.play("snap");
      glide(piece, piece.slot, 150, () => sort(piece));
      refresh();
      if (all("in")) wake();
      return;
    }
    // Put down on the sand it stays there; anywhere else it goes back.
    if (piece.at.y > 520)
      piece.home = {
        x: Math.min(W - 90, Math.max(90, piece.at.x)),
        y: Math.min(H - 80, piece.at.y),
        turn: 0,
      };
    glide(piece, { ...piece.home, scale: piece.bone.lie }, 380);
    hint(piece);
  }

  // ---- Start
  async function begin() {
    held.innerHTML = Icons("sandbrush");
    readyPen.innerHTML = Icons("stylus");
    Object.assign(dinoBox.style, {
      left: share(stand.x, W),
      top: share(stand.y, H),
      width: share(dino.width * stand.scale, W),
      height: share(dino.height * stand.scale, H),
    });
    dinoBox.querySelectorAll("img").forEach((img) => (img.src = dino.file));
    skeleton.setAttribute("viewBox", `0 0 ${dino.width} ${dino.height}`);
    skeleton.innerHTML = dino.bones.map(svgBone).join("");
    await Promise.all(
      pieces.map(async (piece) => {
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.innerHTML = svgBone(piece.bone);
        piece.node = g.firstChild;
        piece.points = await measure(piece.bone);
      }),
    );
    let saved = null;
    try {
      saved = await StudioStore.getDraft("dig");
    } catch (_) {}
    ready = true;
    try {
      if (!usable(saved)) throw new Error("new");
      await restore(saved);
      if (all("in")) asleep();
      // Nothing done yet: the pen lies beside the bone that looks out.
      const first =
        all("buried") &&
        pieces.find(
          ({ at }) =>
            sand.getImageData(Math.round(at.x), Math.round(at.y), 1, 1)
              .data[3] < 128,
        );
      if (first) pointAt(first);
      refresh();
    } catch (_) {
      bury();
    }
    world.dataset.ready = "true";
  }
  begin();
})();
