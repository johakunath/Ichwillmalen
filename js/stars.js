/* Sternbilder-Buch: each page of the night sky hides a picture. The pen draws
   from star to star in any order and direction; a line that ends nowhere just
   fades. The end: all stars are joined and the picture lights up.
   Positions are in the size of the sky, 1200 x 800. */
(async function () {
  const { nav, actions } = Studio.mount("stars");
  const W = 1200,
    H = 800;
  const pages = window.StarPictures;
  const sky = document.getElementById("sky"),
    picture = document.getElementById("sky-picture"),
    readyPen = document.getElementById("sky-pen"),
    ctx = document.getElementById("sky-paper").getContext("2d");
  readyPen.innerHTML = Icons("stylus");
  let page = pages[0],
    // The joined neighbours of every page: number n means star n to star n + 1.
    joined = {},
    stars = [],
    at = null,
    pen = null,
    fade = null,
    ready = false;
  const lines = () => (joined[page.key] ||= []);
  const complete = (p = page) =>
    (joined[p.key] || []).length === p.stars.length;

  // ---- The sky
  document.getElementById("sky-far").innerHTML = (() => {
    // The same far stars every time, so that the page looks like a page.
    let seed = 7;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const far = Array.from({ length: 130 }, () => {
      const r = 0.8 + next() * 1.8;
      return `<circle cx="${(next() * W).toFixed(0)}" cy="${(next() * 720).toFixed(0)}" r="${r.toFixed(1)}" opacity="${(0.25 + next() * 0.45).toFixed(2)}"/>`;
    }).join("");
    return `<defs><linearGradient id="night" x2="0" y2="1"><stop stop-color="#141b46"/><stop offset=".65" stop-color="#2a3a7c"/><stop offset="1" stop-color="#46589f"/></linearGradient></defs>
<rect width="1200" height="800" fill="url(#night)"/><g fill="#fff">${far}</g>
<path d="M1092 54a66 66 0 1 0 46 88 62 62 0 0 1-46-88Z" fill="#ffe9a6"/>
<path d="M0 742c140-66 250-60 380-22 150-70 330-72 470-10 130-44 250-40 350 6v84H0Z" fill="#1c2a5c"/>
<path d="M0 776c190-40 380-34 560-8 230-44 450-32 640 4v28H0Z" fill="#131d45"/>`;
  })();
  function layout() {
    const scale = Math.min(860 / page.ratio, 570),
      height = scale,
      width = scale * page.ratio,
      left = (W - width) / 2,
      top = 90 + (570 - height) / 2;
    stars = page.stars.map(([x, y]) => [left + x * width, top + y * height]);
    // The pen lies at the first star until a line is drawn.
    readyPen.style.left = (stars[0][0] / W) * 100 + "%";
    readyPen.style.top = (stars[0][1] / H) * 100 + "%";
    Object.assign(picture.style, {
      left: (left / W) * 100 + "%",
      top: (top / H) * 100 + "%",
      width: (width / W) * 100 + "%",
      height: (height / H) * 100 + "%",
    });
  }
  function star(x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const d = i % 2 ? r * 0.5 : r,
        angle = (i * Math.PI) / 5 - Math.PI / 2;
      ctx[i ? "lineTo" : "moveTo"](
        x + Math.cos(angle) * d,
        y + Math.sin(angle) * d,
      );
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  function stroke(a, b, colour, width) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = ctx.lineJoin = "round";
    const count = stars.length;
    for (const [colour, width] of [
      ["#ffd95e38", 22],
      ["#ffe9a6", 7],
    ])
      for (const n of lines())
        stroke(stars[n], stars[(n + 1) % count], colour, width);
    // The line under the pen starts at the star it left.
    if (pen && at !== null) {
      stroke(stars[at], pen, "#ffffff30", 18);
      stroke(stars[at], pen, "#fff", 5);
    }
    if (fade) stroke(fade.from, fade.to, `rgb(255 255 255 / ${fade.light})`, 5);
    stars.forEach(([x, y], n) => {
      const open =
        !lines().includes(n) || !lines().includes((n + count - 1) % count);
      const near = n === at && pen;
      ctx.fillStyle = "#fff6d6" + (open ? "2e" : "18");
      ctx.beginPath();
      ctx.arc(x, y, near ? 48 : open ? 36 : 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = open ? "#fffdf0" : "#ffd95e";
      ctx.strokeStyle = open ? "#ffe9a6" : "#fff3c4";
      ctx.lineWidth = 5;
      star(x, y, near ? 25 : open ? 20 : 15);
    });
  }
  function fadeOut(from, to) {
    fade = { from, to, light: 0.8 };
    const step = () => {
      if (!fade) return;
      fade.light -= 0.07;
      if (fade.light <= 0) fade = null;
      draw();
      if (fade) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---- The pages
  // A page as a small picture: its stars, or the picture once it is found.
  function small(p) {
    const h = Math.min(74, 80 / p.ratio),
      w = h * p.ratio,
      points = p.stars.map(([x, y]) => [
        (75 - w / 2 + x * w).toFixed(1),
        (50 - h / 2 + y * h).toFixed(1),
      ]);
    return (
      "data:image/svg+xml," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 100"><rect width="150" height="100" fill="#26346f"/>` +
          (complete(p)
            ? `<path d="M${points.join("L")}Z" fill="#ffd95e" fill-opacity=".45" stroke="#ffe9a6" stroke-width="4" stroke-linejoin="round"/>`
            : "") +
          points
            .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`)
            .join("") +
          "</svg>",
      )
    );
  }
  function show() {
    at = pen = fade = null;
    picture.src = page.file;
    layout();
    sky.classList.toggle("found", complete());
    refresh();
    draw();
  }
  function refresh() {
    readyPen.hidden = lines().length > 0;
    again.disabled = !lines().length;
    Studio.showNext(nextButton, small(following()));
  }
  const following = () => pages[(pages.indexOf(page) + 1) % pages.length];
  function open(next) {
    page = next;
    show();
    replay(sky, "turned");
    persist();
  }
  function persist() {
    if (ready)
      StudioStore.draft("stars", { page: page.key, joined }).catch(() => {});
  }
  const nextButton = Studio.button("arrow", "Nächste Seite", () =>
    open(following()),
  );
  nav.append(
    Studio.button("photos", "Alle Sternbilder", () => {
      const content = document.createElement("div");
      content.className = "puzzle-pictures";
      pages.forEach((it) => {
        const b = document.createElement("button");
        b.setAttribute("aria-label", it.name);
        b.setAttribute("aria-pressed", String(it === page));
        const im = new Image();
        im.src = small(it);
        im.alt = "";
        b.append(im);
        b.addEventListener("click", () => {
          dialog.close();
          open(it);
        });
        content.append(b);
      });
      const dialog = Studio.modal("Welches Sternbild?", content);
    }),
    nextButton,
  );
  const again = Studio.button("undo", "Diese Seite nochmal", () => {
    joined[page.key] = [];
    show();
    persist();
  });
  actions.append(again);

  // ---- The pen
  function touched([x, y]) {
    let best = null,
      distance = 52;
    stars.forEach(([sx, sy], n) => {
      const d = Math.hypot(sx - x, sy - y);
      if (d < distance) {
        distance = d;
        best = n;
      }
    });
    return best;
  }
  // Joins the star with the one the pen came from. On the way it may brush
  // another star, so the one before that counts as well.
  let before = null;
  function reach(n) {
    const count = stars.length;
    for (const from of [at, before]) {
      if (from === null) continue;
      const line =
        (from + 1) % count === n ? from : (n + 1) % count === from ? n : null;
      if (line === null || lines().includes(line)) continue;
      lines().push(line);
      // The tune climbs with every line.
      Sound.play("star", Math.round(((lines().length - 1) / (count - 1)) * 9));
      refresh();
      persist();
    }
    before = at;
    at = n;
  }
  PenArea(sky, {
    width: W,
    height: H,
    start({ x, y }) {
      if (complete()) {
        replay(picture, "hop");
        return false;
      }
      fade = null;
      pen = [x, y];
      before = null;
      at = touched(pen);
      draw();
    },
    move({ x, y }) {
      pen = [x, y];
      const n = touched(pen);
      if (n !== null && n !== at) reach(n);
      if (complete()) return false;
      draw();
    },
    end() {
      const from = at === null ? null : stars[at],
        to = pen;
      at = pen = null;
      if (complete()) {
        sky.classList.add("found");
        replay(sky, "wish");
        Sound.play("done");
      } else if (from && to) fadeOut(from, to);
      draw();
    },
    tap({ x, y }) {
      if (!complete() || touched([x, y]) === null) return false;
      replay(picture, "hop");
      return true;
    },
  });
  try {
    const saved = await StudioStore.getDraft("stars");
    if (saved) {
      page = pages.find((it) => it.key === saved.page) || page;
      for (const p of pages) {
        const list = saved.joined?.[p.key];
        if (Array.isArray(list))
          joined[p.key] = [...new Set(list)].filter((n) => n in p.stars);
      }
    }
  } catch (_) {}
  show();
  ready = true;
  sky.dataset.ready = "true";
})();
