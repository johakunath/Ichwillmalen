/* Waschanlage: dirty vehicles and dinosaurs. The sponge turns mud into foam,
   the shower rinses, the towel dries and polishes. The mud bucket is a tool as
   well: making it dirty again is half the fun. Every tool may be used at any
   time. The end: nothing on it any more, and it shines.
   Mud, foam and drops are three canvases above the picture, 1200 x 800. */
(async function () {
  const { nav } = Studio.mount("wash");
  const W = 1200,
    H = 800;
  const world = document.getElementById("wash-world"),
    guestBox = document.getElementById("wash-guest"),
    picture = document.getElementById("wash-picture"),
    gleam = document.getElementById("wash-gleam"),
    held = document.getElementById("wash-tool"),
    sparkles = document.getElementById("wash-sparkles");
  const layer = (id) => {
    const canvas = document.getElementById(id);
    return canvas.getContext("2d");
  };
  const mud = layer("wash-mud"),
    wet = layer("wash-wet"),
    foam = layer("wash-foam"),
    splash = layer("wash-splash");
  const layers = [mud, wet, foam];
  const guests = [
    ["bagger", "Bagger"],
    ["triceratops", "Triceratops"],
    ["muellauto", "Müllauto"],
    ["langhals", "Langhals"],
    ["traktor", "Traktor"],
    ["trex", "T-Rex"],
    ["feuerwehrauto", "Feuerwehrauto"],
    ["stegosaurus", "Stegosaurus"],
    ["kipplaster", "Kipplaster"],
    ["spinosaurus", "Spinosaurus"],
    ["polizeiauto", "Polizeiauto"],
    ["bus", "Bus"],
    ["ankylosaurus", "Ankylosaurus"],
    ["betonmischer", "Betonmischer"],
    ["felt-wollmammut", "Mammut"],
    ["dampflok", "Dampflok"],
    ["raptor", "Raptor"],
    ["kran", "Kranwagen"],
    ["krankenwagen", "Krankenwagen"],
    ["flugsaurier", "Flugsaurier"],
    ["hubschrauber", "Hubschrauber"],
    ["ton-gabelstapler", "Gabelstapler"],
    ["rakete", "Rakete"],
    ["baustein-auto", "Baustein-Auto"],
    ["monstertruck", "Monstertruck"],
    ["radlader", "Radlader"],
    ["rennauto", "Rennauto"],
    ["planierraupe", "Planierraupe"],
    ["strassenwalze", "Straßenwalze"],
    ["abschleppwagen", "Abschleppwagen"],
    ["postauto", "Postauto"],
    ["u-boot", "U-Boot"],
  ].map(([key, name]) => ({
    key,
    name,
    file: `templates/stickers/${key}.webp`,
  }));
  const tools = [
    ["mud", "Matsch"],
    ["suds", "Schwamm mit Schaum"],
    ["shower", "Dusche"],
    ["towel", "Handtuch"],
  ];
  const random = (a, b) => a + Math.random() * (b - a);
  let guest = guests[0],
    tool = "suds",
    // Where the picture is not transparent, at an eighth of the size.
    solid = null,
    visit = 0,
    pen = null,
    dirty = false,
    looked = 0,
    drops = [],
    frame = 0;

  // ---- The hall
  document.getElementById("wash-hall").innerHTML = (() => {
    const roll = (x, a, b) =>
      `<g transform="translate(${x} 70)"><rect x="34" y="-70" width="12" height="800" fill="#8fa3b5"/>${Array.from(
        { length: 11 },
        (_, i) =>
          `<rect y="${i * 56}" width="80" height="56" rx="26" fill="${i % 2 ? a : b}"/>`,
      ).join("")}</g>`;
    return `<defs><pattern id="tiles" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="#cfe9f4"/><rect x="3" y="3" width="74" height="74" rx="9" fill="#e2f3fa"/><path d="M12 24V12h14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></pattern></defs>
<rect width="1200" height="800" fill="url(#tiles)"/>
<rect y="176" width="1200" height="42" fill="#9b83dd"/><rect y="188" width="1200" height="9" fill="#c3b3f0"/>
<rect y="620" width="1200" height="180" fill="#b7c4cf"/><rect y="620" width="1200" height="12" fill="#93a4b2"/>
<g stroke="#a5b4c0" stroke-width="5"><path d="M260 632 130 800M480 632 430 800M720 632l50 168M940 632l130 168M0 706h1200"/></g>
<ellipse cx="600" cy="738" rx="430" ry="42" fill="#9fd0e8"/><ellipse cx="560" cy="732" rx="300" ry="22" fill="#c4e5f4"/>
<path d="M150 0v40h900V0" fill="none" stroke="#8fa3b5" stroke-width="18" stroke-linejoin="round"/>
<g fill="#b9c7d1" stroke="#6f8291" stroke-width="5" stroke-linejoin="round"><path d="M330 74a36 28 0 0 1 72 0ZM564 74a36 28 0 0 1 72 0ZM798 74a36 28 0 0 1 72 0Z"/></g>
${roll(38, "#e8845f", "#f6c453")}${roll(1082, "#58a7d8", "#7fb868")}`;
  })();

  // ---- The layers
  function box() {
    const ratio = picture.naturalWidth / picture.naturalHeight,
      width = Math.min(760, 520 * ratio),
      height = width / ratio;
    return { x: (W - width) / 2, y: 728 - height, width, height };
  }
  const inside = (x, y) =>
    !!solid &&
    solid[(Math.floor(y / 8) * 150 + Math.floor(x / 8)) * 4 + 3] > 90;
  function readShape() {
    const small = document.createElement("canvas");
    small.width = W / 8;
    small.height = H / 8;
    const c = small.getContext("2d"),
      b = box();
    c.drawImage(picture, b.x / 8, b.y / 8, b.width / 8, b.height / 8);
    solid = c.getImageData(0, 0, W / 8, H / 8).data;
  }
  // How much of the guest each layer still covers, from 0 to 1.
  const small = document.createElement("canvas");
  small.width = W / 8;
  small.height = H / 8;
  const smallCtx = small.getContext("2d", { willReadFrequently: true });
  function covered(ctx) {
    smallCtx.clearRect(0, 0, W / 8, H / 8);
    smallCtx.drawImage(ctx.canvas, 0, 0, W / 8, H / 8);
    const data = smallCtx.getImageData(0, 0, W / 8, H / 8).data;
    let all = 0,
      on = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (solid[i] <= 90) continue;
      all++;
      if (data[i] > 70) on++;
    }
    return all ? on / all : 0;
  }
  const disc = (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  function rub(ctx, x, y, r, strength) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    const soft = ctx.createRadialGradient(x, y, r * 0.55, x, y, r);
    soft.addColorStop(0, `rgb(0 0 0 / ${strength})`);
    soft.addColorStop(1, "rgb(0 0 0 / 0)");
    ctx.fillStyle = soft;
    disc(ctx, x, y, r);
    ctx.restore();
  }
  function splat(x, y, r) {
    mud.fillStyle = ["#6b4a2b", "#7a5532", "#5d3f24"][
      Math.floor(Math.random() * 3)
    ];
    disc(mud, x, y, r);
    for (let i = 0; i < 9; i++) {
      const angle = random(0, Math.PI * 2),
        way = r * random(0.75, 1.35);
      disc(
        mud,
        x + Math.cos(angle) * way,
        y + Math.sin(angle) * way,
        r * random(0.12, 0.42),
      );
    }
    // A drip and a wet light.
    mud.beginPath();
    mud.roundRect(x - r * 0.16, y, r * 0.3, r * random(1.1, 1.9), r * 0.15);
    mud.fill();
    mud.fillStyle = "#ffffff2e";
    mud.beginPath();
    mud.ellipse(x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.15, -0.6, 0, 7);
    mud.fill();
  }
  function bubble(x, y, r) {
    foam.fillStyle = "#fffffff0";
    foam.strokeStyle = "#a9d3e8";
    foam.lineWidth = 2;
    foam.beginPath();
    foam.arc(x, y, r, 0, Math.PI * 2);
    foam.fill();
    foam.stroke();
    foam.strokeStyle = "#dff1fa";
    foam.lineWidth = r * 0.18;
    foam.beginPath();
    foam.arc(x, y, r * 0.62, 0.2, 1.5);
    foam.stroke();
  }
  function drop(x, y, r) {
    wet.fillStyle = "#6bb9e4d0";
    wet.beginPath();
    wet.moveTo(x, y - r * 1.7);
    wet.quadraticCurveTo(x + r * 1.1, y - r * 0.2, x + r * 0.9, y + r * 0.3);
    wet.arc(x, y + r * 0.2, r * 0.95, 0.1, Math.PI - 0.1);
    wet.quadraticCurveTo(x - r * 1.1, y - r * 0.2, x, y - r * 1.7);
    wet.fill();
    wet.fillStyle = "#fff";
    disc(wet, x - r * 0.3, y + r * 0.1, r * 0.26);
  }

  // ---- What flies around: never part of the picture
  function fling(x, y, colour, count, wild, r = 5) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (let i = 0; i < count && drops.length < 160; i++)
      drops.push({
        x: x + random(-40, 40),
        y: y + random(-14, 14),
        vx: random(-wild, wild),
        vy: random(-wild, wild * 0.4),
        r: random(r * 0.5, r * 1.3),
        colour,
        life: 0,
      });
    if (!frame) frame = requestAnimationFrame(fly);
  }
  function fly() {
    splash.clearRect(0, 0, W, H);
    drops = drops.filter((d) => {
      d.vy += 0.75;
      d.x += d.vx;
      d.y += d.vy;
      d.life++;
      splash.globalAlpha = Math.max(0, 1 - d.life / 34);
      splash.fillStyle = d.colour;
      disc(splash, d.x, d.y, d.r);
      return d.life < 34 && d.y < H;
    });
    splash.globalAlpha = 1;
    frame = drops.length ? requestAnimationFrame(fly) : 0;
  }

  // ---- The tools
  function work(x, y, strength = 1) {
    if (!solid) return;
    if (tool === "mud") {
      if (inside(x, y)) {
        rub(foam, x, y, 60, 1);
        splat(x + random(-16, 16), y + random(-16, 16), random(20, 38));
      }
      fling(x, y, "#6b4a2b", 3, 7);
      makeDirty();
    } else if (tool === "suds") {
      rub(mud, x, y, 74, 0.55 * strength);
      for (let i = 0; i < 6; i++) {
        const bx = x + random(-52, 52),
          by = y + random(-48, 48);
        if (!inside(bx, by)) continue;
        bubble(bx, by, random(8, 22));
        dirty = true;
      }
      if (Math.random() < 0.3) fling(x, y, "#ffffffd0", 1, 3, 9);
    } else if (tool === "shower") {
      const low = y + 62;
      rub(foam, x, low, 92, 0.8 * strength);
      rub(mud, x, low, 78, 0.13 * strength);
      for (let i = 0; i < 2; i++) {
        const dx = x + random(-70, 70),
          dy = low + random(-60, 60);
        if (Math.random() > 0.5 || !inside(dx, dy)) continue;
        rub(wet, dx, dy, 24, 1);
        drop(dx, dy, random(5, 10));
        dirty = true;
      }
      fling(x, y + 26, "#58aee0", 3, 3);
    } else {
      rub(wet, x, y, 84, 1);
      rub(foam, x, y, 70, 0.35 * strength);
    }
    if (dirty && performance.now() - looked > 500) check();
  }
  function makeDirty() {
    dirty = true;
    if (!world.classList.contains("clean")) return;
    world.classList.remove("clean");
    sparkles.replaceChildren();
  }
  // Clean once almost nothing is left; the last bits go by themselves.
  function check() {
    looked = performance.now();
    if (!dirty || tool === "mud") return;
    if (covered(mud) > 0.035 || covered(foam) > 0.035 || covered(wet) > 0.03)
      return;
    dirty = false;
    layers.forEach((ctx) => ctx.clearRect(0, 0, W, H));
    world.classList.add("clean");
    Sound.play("done");
    replay(guestBox, "proud");
    const b = box();
    sparkles.replaceChildren(
      ...Array.from({ length: 9 }, (_, i) => {
        const star = document.createElement("i");
        star.style.left =
          ((b.x + b.width * random(0.02, 0.98)) / W) * 100 + "%";
        star.style.top = ((b.y + b.height * random(0, 0.85)) / H) * 100 + "%";
        star.style.setProperty("--size", random(3, 7) + "cqw");
        star.style.animationDelay = i * 0.09 + "s";
        return star;
      }),
    );
  }
  function choose(next, button) {
    tool = next;
    held.innerHTML = Icons(tool);
    held.dataset.tool = tool;
    Studio.select(bench, button);
  }
  function hold(p) {
    held.classList.toggle("shown", !!p);
    if (!p) return;
    held.style.left = (p.x / W) * 100 + "%";
    held.style.top = (p.y / H) * 100 + "%";
  }

  // ---- The guest
  async function welcome(next) {
    const turn = ++visit;
    guest = next;
    solid = null;
    pen = null;
    world.dataset.ready = "false";
    Studio.showNext(nextButton, following().file);
    StudioStore.draft("wash", { file: guest.file }).catch(() => {});
    const image = new Image();
    image.src = guest.file;
    try {
      await image.decode();
    } catch (_) {
      return Studio.toast("Dieses Bild lädt gerade nicht.");
    }
    if (turn !== visit) return;
    picture.src = guest.file;
    await picture.decode().catch(() => {});
    if (turn !== visit) return;
    const b = box(),
      share = (value, whole) => (value / whole) * 100 + "%";
    Object.assign(picture.style, {
      left: share(b.x, W),
      top: share(b.y, H),
      width: share(b.width, W),
      height: share(b.height, H),
    });
    // Mud and gleam stay on the guest: they are cut out with its own shape.
    for (const element of [mud.canvas, gleam]) {
      element.style.maskImage = `url("${guest.file}")`;
      element.style.maskSize = `${share(b.width, W)} ${share(b.height, H)}`;
      element.style.maskPosition = `${share(b.x, W - b.width)} ${share(b.y, H - b.height)}`;
    }
    layers.forEach((ctx) => ctx.clearRect(0, 0, W, H));
    world.classList.remove("clean");
    sparkles.replaceChildren();
    readShape();
    for (let i = 0; i < 400 && covered(mud) < 0.55; i++) {
      const x = random(b.x, b.x + b.width),
        y = random(b.y, b.y + b.height);
      if (inside(x, y)) splat(x, y, random(24, 58));
    }
    dirty = true;
    replay(guestBox, "arrives");
    world.dataset.ready = "true";
  }
  const following = () => guests[(guests.indexOf(guest) + 1) % guests.length];
  const nextButton = Studio.button("arrow", "Der Nächste, bitte", () =>
    welcome(following()),
  );
  nav.append(
    Studio.button("photos", "Jemand anderen waschen", () => {
      const content = document.createElement("div");
      content.className = "puzzle-pictures guests";
      guests.forEach((it) => {
        const b = document.createElement("button");
        b.setAttribute("aria-label", it.name);
        b.setAttribute("aria-pressed", String(it === guest));
        const im = new Image();
        im.src = it.file;
        im.alt = it.name;
        b.append(im);
        b.addEventListener("click", () => {
          dialog.close();
          welcome(it);
        });
        content.append(b);
      });
      const dialog = Studio.modal("Wer soll gewaschen werden?", content);
    }),
    nextButton,
  );
  const bench = document.getElementById("wash-tools");
  tools.forEach(([key, label]) => {
    const b = Studio.button(key, label, () => choose(key, b));
    b.dataset.tool = key;
    bench.append(b);
    if (key === tool) choose(key, b);
  });

  // ---- The pen
  let last = null;
  PenArea(world, {
    width: W,
    height: H,
    hover: hold,
    start(p) {
      if (!solid) return false;
      pen = last = p;
      hold(p);
      work(p.x, p.y);
      if (tool === "mud") Sound.play("splat");
      if (tool === "shower") pour(p);
    },
    move(p) {
      const way = Math.hypot(p.x - last.x, p.y - last.y),
        step = tool === "mud" ? 46 : 26;
      if (way < step && tool === "mud") return;
      Sound.rub(tool, (way * world.clientWidth) / W);
      const count = Math.max(1, Math.round(way / step));
      for (let i = 1; i <= count; i++)
        work(
          last.x + ((p.x - last.x) * i) / count,
          last.y + ((p.y - last.y) * i) / count,
          Math.min(1, 0.3 + way / step),
        );
      last = pen = p;
    },
    end() {
      pen = null;
      check();
    },
  });
  // Water keeps running while the pen rests on the glass.
  function pour() {
    if (!pen || tool !== "shower" || !solid) return;
    work(pen.x, pen.y, 0.5);
    Sound.rub("shower", 0);
    setTimeout(pour, 60);
  }
  try {
    const saved = await StudioStore.getDraft("wash");
    guest = guests.find((it) => it.file === saved?.file) || guest;
  } catch (_) {}
  await welcome(guest);
})();
