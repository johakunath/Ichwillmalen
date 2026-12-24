/* Straßenmaler: the pen draws a road from the car to whoever is waiting, and
   the car drives along it. A road may be drawn in several goes and take any
   detour; nothing can go wrong. The end: the car arrives.
   All positions are in the size of the scene pictures, 1536 x 1024. */
(async function () {
  const { nav, actions } = Studio.mount("roads");
  const W = 1536,
    H = 1024;
  const world = document.getElementById("road-world"),
    ground = document.getElementById("road-ground"),
    paper = document.getElementById("road-paper"),
    ctx = paper.getContext("2d"),
    things = document.getElementById("road-things"),
    car = document.getElementById("road-car"),
    goalSpot = document.getElementById("road-goal"),
    endSpot = document.getElementById("road-end"),
    readyPen = document.getElementById("road-pen");
  readyPen.innerHTML = Icons("stylus");
  const S = "templates/stickers/",
    F = "templates/find/sprites/";
  // `goal.at`: where the road ends; `goal.who` waits beside it. Figures along
  // the way hop when the car passes: a reason to take the long way round.
  const scenes = [
    {
      key: "lichtung",
      name: "Dino-Wiese",
      road: "dirt",
      start: [330, 800],
      goal: { at: [1160, 640], who: [S + "dino-ei", 1340, 660, 210] },
      after: S + "dino-baby",
      friends: [
        [S + "trex", 640, 640, 230],
        [S + "triceratops", 830, 940, 250],
        [S + "flugsaurier", 1080, 300, 230],
      ],
    },
    {
      key: "strasse",
      name: "Stadt",
      road: "asphalt",
      start: [200, 900],
      goal: { at: [1230, 720], who: [S + "feuerwehrfrau", 1410, 740, 130] },
      friends: [
        [S + "polizist", 560, 640, 150],
        [S + "huetchen", 800, 830, 110],
        [F + "bahn-hund", 1010, 960, 150],
      ],
    },
    {
      key: "baustelle",
      name: "Baustelle",
      road: "dirt",
      start: [480, 930],
      goal: { at: [1220, 700], who: [S + "bauarbeiter", 1410, 730, 170] },
      friends: [
        [S + "kran", 560, 620, 260],
        [F + "bau-katze", 820, 790, 130],
        [F + "bau-maulwurf", 1080, 950, 140],
      ],
    },
    {
      key: "bauernhof",
      name: "Bauernhof",
      road: "dirt",
      start: [210, 900],
      goal: { at: [1220, 720], who: [F + "bahn-oma", 1400, 740, 160] },
      friends: [
        [F + "dino-kueken", 520, 740, 120],
        [F + "bahn-katze", 790, 940, 150],
        [F + "bau-hund", 900, 660, 140],
      ],
    },
    {
      key: "mond",
      name: "Mond",
      road: "moon",
      start: [230, 880],
      goal: { at: [1200, 660], who: [S + "rakete", 1380, 690, 190] },
      friends: [
        [S + "astronaut", 600, 610, 160],
        [F + "stein-roboter", 860, 900, 150],
        [F + "dino-ball", 1060, 440, 170],
      ],
    },
    {
      key: "himmel",
      name: "Wolkenland",
      road: "rainbow",
      start: [230, 840],
      goal: {
        at: [1170, 420],
        who: [S + "baustein-burgturm", 1350, 440, 150],
      },
      clouds: true,
      friends: [
        [S + "flugzeug", 560, 420, 260],
        [S + "hubschrauber", 890, 830, 240],
        [S + "flugsaurier", 850, 260, 210],
      ],
    },
    {
      key: "bausteinplatte-gross",
      name: "Bausteinland",
      road: "bricks",
      start: [260, 890],
      goal: { at: [1150, 560], who: [F + "stein-giraffe", 1320, 600, 140] },
      friends: [
        [F + "stein-hund", 560, 610, 170],
        [F + "stein-ente", 860, 910, 150],
        [F + "stein-vogel", 880, 520, 130],
      ],
    },
    {
      key: "winterplatz",
      name: "Winterdorf",
      road: "snow",
      start: [270, 700],
      goal: { at: [1180, 540], who: [F + "bahn-kind", 1350, 580, 110] },
      friends: [
        [S + "felt-wollmammut", 620, 540, 230],
        [F + "dino-rucksack", 800, 900, 190],
        [F + "bau-vogel", 1090, 860, 110],
      ],
    },
    {
      key: "muschelbucht",
      name: "Strand",
      road: "dirt",
      start: [330, 660],
      goal: { at: [1090, 560], who: [S + "knet-krebs", 1290, 600, 200] },
      friends: [
        [F + "dino-kueken", 620, 520, 110],
        [S + "spinosaurus", 760, 950, 240],
        [F + "dino-schlaf", 1080, 900, 210],
      ],
    },
    {
      key: "alpenpass",
      name: "Berge",
      road: "asphalt",
      start: [220, 880],
      goal: { at: [1160, 560], who: [S + "filz-bergretter", 1330, 600, 100] },
      friends: [
        [S + "ankylosaurus", 560, 590, 240],
        [F + "dino-blatt", 850, 500, 140],
        [S + "stegosaurus", 840, 940, 250],
      ],
    },
    {
      key: "drehscheibenhof",
      name: "Lokschuppen",
      road: "asphalt",
      start: [560, 900],
      goal: { at: [1170, 640], who: [F + "bahn-schaffner", 1330, 690, 130] },
      friends: [
        [F + "bahn-lokfuehrer", 690, 620, 120],
        [F + "bahn-taube", 950, 560, 100],
        [F + "bahn-traeger", 960, 950, 160],
      ],
    },
    {
      key: "spielzimmer",
      name: "Spielzimmer",
      road: "rainbow",
      start: [270, 880],
      goal: { at: [1130, 560], who: [S + "baustein-haus", 1310, 600, 190] },
      friends: [
        [S + "ton-gabelstapler", 540, 570, 200],
        [S + "baustein-roboter", 820, 530, 120],
        [F + "stein-katze", 860, 920, 170],
      ],
    },
  ];
  // -1: the picture faces left and is mirrored to drive to the right.
  const cars = [
    ["feuerwehrauto", "Feuerwehrauto", -1],
    ["polizeiauto", "Polizeiauto", -1],
    ["muellauto", "Müllauto", -1],
    ["traktor", "Traktor", 1],
    ["kipplaster", "Kipplaster", -1],
    ["bus", "Bus", -1],
    ["betonmischer", "Betonmischer", -1],
    ["krankenwagen", "Krankenwagen", -1],
    ["dampflok", "Dampflok", -1],
    ["baustein-auto", "Baustein-Auto", 1],
  ];
  // Each road from its widest, lowest layer up: width, colour, dashes.
  const roads = {
    asphalt: [
      [92, "#4b5058"],
      [80, "#808790"],
      [6, "#fff", [26, 24]],
    ],
    dirt: [
      [92, "#94683d"],
      [80, "#cfa36c"],
      [44, "#b98a55", [5, 34]],
    ],
    moon: [
      [92, "#6c7180"],
      [80, "#e3e6ee"],
      [48, "#b4b9c8", [7, 28]],
    ],
    snow: [
      [92, "#7fa6c4"],
      [80, "#fff"],
      [46, "#c9deec", [7, 26]],
    ],
    bricks: [
      [92, "#a8701c"],
      [80, "#f6c453"],
      [34, "#dc9c2c", [34, 24]],
    ],
    rainbow: [
      [100, "#fff"],
      [90, "#e0573f"],
      [75, "#f29a4b"],
      [60, "#f6cf58"],
      [45, "#7fb868"],
      [30, "#58a7d8"],
      [15, "#a983c0"],
    ],
  };
  const near = (a, b, distance) =>
    Math.hypot(a[0] - b[0], a[1] - b[1]) < distance;
  let scene = scenes[0],
    vehicle = cars[0],
    // The strokes of every scene: a road stays when he looks at another place.
    drawn = {},
    history = [],
    live = null,
    line = [],
    total = 0,
    // What the car drives on; after "undo" still the old road until it is back.
    track = [],
    s = 0,
    speed = 0,
    facing = 1,
    frame = 0,
    arrived = false,
    greeted = new Set();
  const strokes = () => (drawn[scene.key] ||= []);
  const complete = () => {
    const last = strokes().at(-1)?.at(-1);
    return !!last && near(last, scene.goal.at, 1);
  };
  const roadEnd = () => strokes().at(-1)?.at(-1) || scene.start;

  // ---- The road
  // Corner cutting twice: the shaky line of a child becomes a soft road.
  function soften(points) {
    if (points.length < 3) return points;
    const out = [points[0]];
    for (let i = 0; i < points.length - 1; i++) {
      const [a, b] = [points[i], points[i + 1]];
      out.push(
        [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
        [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75],
      );
    }
    out.push(points.at(-1));
    return out;
  }
  // Points with the way driven up to each of them.
  function measure(points) {
    let way = 0;
    return points.map((p, i) => {
      if (i)
        way += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]);
      return [p[0], p[1], way];
    });
  }
  function rebuild() {
    const points = [scene.start, ...strokes().flat(), ...(live || [])];
    line = measure(soften(soften(points)));
    if (!live) {
      total = line.at(-1)[2];
      if (s <= total) track = line;
    }
    paint(ctx, scene, line);
    const end = roadEnd();
    place(endSpot, end[0], end[1], 210);
    endSpot.hidden = !!live || complete();
    readyPen.hidden = !!live || strokes().length > 0;
    undo.disabled = !history.length;
    fresh.disabled = again.disabled = !strokes().length;
  }
  function cloud(c, [x, y], size) {
    c.fillStyle = "#fff";
    for (const [dx, dy, r] of [
      [-120, 34, 46],
      [-60, 14, 62],
      [20, 6, 74],
      [100, 20, 58],
      [160, 40, 40],
    ]) {
      c.beginPath();
      c.arc(x + dx * size, y + dy * size, r * size, 0, Math.PI * 2);
      c.fill();
    }
  }
  function paint(c, scene, line) {
    c.clearRect(0, 0, W, H);
    if (scene.clouds) {
      cloud(c, scene.start, 1);
      cloud(c, [scene.goal.at[0] + 60, scene.goal.at[1]], 1.45);
    }
    if (line.length < 2) return;
    c.lineJoin = "round";
    for (const [width, colour, dash] of roads[scene.road]) {
      c.beginPath();
      line.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.lineCap = dash ? "butt" : "round";
      c.setLineDash(dash || []);
      c.lineWidth = width;
      c.strokeStyle = colour;
      c.stroke();
    }
    c.setLineDash([]);
  }

  // ---- The car
  function sample(way) {
    const last = track.length - 1;
    if (last < 1) return track[0];
    let i = 1;
    while (i < last && track[i][2] < way) i++;
    const [a, b] = [track[i - 1], track[i]];
    const t = b[2] > a[2] ? Math.min(1, (way - a[2]) / (b[2] - a[2])) : 0;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  function showCar() {
    const [x, y] = sample(s),
      back = sample(Math.max(0, s - 45)),
      ahead = sample(s + 45);
    const dx = ahead[0] - back[0],
      dy = ahead[1] - back[1];
    // Wheels stay down: it turns round when the road leads back, and only
    // leans on a slope.
    if (Math.abs(dx) > 22) facing = Math.sign(dx);
    const lean = Math.max(
      -24,
      Math.min(24, (Math.atan2(dy, Math.abs(dx) + 30) * 180) / Math.PI),
    );
    const bounce = speed ? Math.abs(Math.sin(s / 34)) * 5 : 0;
    car.style.transform =
      `translate(${(x / W) * 100}cqw, ${((y + 22 - bounce) / H) * 100}cqh) ` +
      `translate(-50%, -100%) scaleX(${facing * vehicle[2]}) ` +
      `rotate(${lean * vehicle[2]}deg)`;
    car.style.zIndex = Math.round(y);
    things.querySelectorAll("img[data-friend]").forEach((img) => {
      const [, fx, fy, width] = scene.friends[img.dataset.friend];
      if (
        !speed ||
        greeted.has(img) ||
        !near([x, y], [fx, fy - 40], width * 0.6 + 110)
      )
        return;
      greeted.add(img);
      replay(img, "hop");
      Sound.play("lift");
    });
  }
  function drive() {
    cancelAnimationFrame(frame);
    let before = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      const left = total - s,
        most = Math.min(430, Math.abs(left) * 3 + 70);
      speed += (Math.sign(left) * most - speed) * Math.min(1, dt * 6);
      s = Math.max(0, s + speed * dt);
      if (track !== line && s <= total) track = live ? track : line;
      if (Math.abs(total - s) < 4) {
        s = total;
        speed = 0;
        if (!live) track = line;
        showCar();
        frame = 0;
        if (complete() && !live && !arrived) {
          arrive();
          Sound.play("done");
        }
        return;
      }
      showCar();
      Sound.drive(Math.min(1, Math.abs(speed) / 430));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  // The end: whoever waited is happy, and the dino comes to look.
  function arrive() {
    if (arrived) return;
    arrived = true;
    world.classList.add("arrived");
    const who = things.querySelector("[data-who]");
    if (scene.after) who.src = scene.after + ".webp";
    replay(who, "cheer");
    things
      .querySelectorAll("[data-friend]")
      .forEach((img) => replay(img, "hop"));
  }
  function depart() {
    arrived = false;
    greeted.clear();
    world.classList.remove("arrived");
    const who = things.querySelector("[data-who]");
    who.src = scene.goal.who[0] + ".webp";
    who.classList.remove("cheer");
  }
  function driveAgain() {
    if (!strokes().length || live) return;
    depart();
    s = 0;
    speed = 0;
    track = line;
    drive();
  }

  // ---- The place
  function place(element, x, y, width) {
    element.style.left = (x / W) * 100 + "%";
    element.style.top = (y / H) * 100 + "%";
    element.style.width = (width / W) * 100 + "%";
  }
  function figure([file, x, y, width], role, value = "") {
    const img = new Image();
    img.src = file + ".webp";
    img.alt = "";
    img.draggable = false;
    img.dataset[role] = value;
    place(img, x, y, width);
    img.style.zIndex = y;
    things.append(img);
  }
  function show() {
    cancelAnimationFrame(frame);
    frame = 0;
    live = null;
    history = [];
    ground.src = `templates/stages/${scene.key}.webp`;
    things.replaceChildren();
    figure(scene.goal.who, "who");
    scene.friends.forEach((friend, i) => figure(friend, "friend", i));
    const [gx, gy] = scene.goal.at;
    figure(
      [F + "dino-hut", gx - 70, gy + (scene.clouds ? 108 : 170), 135],
      "mascot",
    );
    readyPen.style.left = ((scene.start[0] + 125) / W) * 100 + "%";
    readyPen.style.top = ((scene.start[1] + 10) / H) * 100 + "%";
    place(goalSpot, gx, gy, 230);
    depart();
    s = 0;
    speed = 0;
    facing = 1;
    rebuild();
    track = line;
    // A finished road is shown finished, the car stands at its end.
    s = total;
    if (complete()) arrive();
    showCar();
    Studio.showNext(nextButton, `templates/stages/${following().key}.webp`);
  }
  const following = () => scenes[(scenes.indexOf(scene) + 1) % scenes.length];
  function choose(next) {
    scene = next;
    show();
    persist();
  }
  function chooseCar(next, button) {
    vehicle = next;
    car.firstElementChild.src = S + vehicle[0] + ".webp";
    Studio.select(document.getElementById("road-cars"), button);
    showCar();
  }
  let ready = false;
  function persist() {
    if (ready)
      StudioStore.draft("roads", {
        scene: scene.key,
        car: vehicle[0],
        drawn,
      }).catch(() => {});
  }
  function change(next) {
    history.push(strokes());
    drawn[scene.key] = next;
    if (arrived) depart();
    rebuild();
    drive();
    persist();
  }

  // ---- The rail
  const nextButton = Studio.button("arrow", "Nächster Ort", () =>
    choose(following()),
  );
  nav.append(
    Studio.button("photos", "Ein anderer Ort", () => {
      const content = document.createElement("div");
      content.className = "puzzle-pictures";
      scenes.forEach((it) => {
        const b = document.createElement("button");
        b.setAttribute("aria-label", it.name);
        b.setAttribute("aria-pressed", String(it === scene));
        const im = new Image();
        im.src = `templates/stages/${it.key}.webp`;
        im.alt = it.name;
        b.append(im);
        b.addEventListener("click", () => {
          dialog.close();
          choose(it);
        });
        content.append(b);
      });
      const dialog = Studio.modal("Wo soll die Straße sein?", content);
    }),
    nextButton,
  );
  const garage = document.getElementById("road-cars");
  cars.forEach((it) => {
    const b = Studio.button("", it[1], () => {
      chooseCar(it, b);
      persist();
    });
    b.innerHTML = `<img src="${S + it[0]}.webp" alt="" draggable="false" />`;
    b.dataset.car = it[0];
    garage.append(b);
  });
  const again = Studio.button("drive", "Nochmal fahren", driveAgain);
  const undo = Studio.button("undo", "Letztes Stück Straße weg", () => {
    if (!history.length) return;
    drawn[scene.key] = history.pop();
    if (arrived) depart();
    rebuild();
    drive();
    persist();
  });
  // Without a question: "undo" brings the old road back.
  const fresh = Studio.button("sheet", "Neue Straße", () => change([]));
  const save = Studio.button(
    "album",
    "Bild in Meine Bilder speichern",
    async () => {
      await Studio.save(await picture(), "roads");
    },
  );
  save.dataset.save = "";
  actions.append(again, undo, fresh, save);
  // The scene as it stands, for the album.
  async function picture() {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext("2d");
    await ground.decode();
    c.drawImage(ground, 0, 0, W, H);
    c.drawImage(paper, 0, 0);
    const stand = (img, x, y, width, mirrored) => {
      const height = (width * img.naturalHeight) / img.naturalWidth;
      c.save();
      c.translate(x, y);
      if (mirrored) c.scale(-1, 1);
      c.drawImage(img, -width / 2, -height, width, height);
      c.restore();
    };
    const figures = [...things.children]
      .filter((img) => img.checkVisibility())
      .map((img) => ({
        img,
        x: (parseFloat(img.style.left) / 100) * W,
        y: (parseFloat(img.style.top) / 100) * H,
        width: (parseFloat(img.style.width) / 100) * W,
      }));
    const [x, y] = sample(s);
    figures.push({
      img: car.firstElementChild,
      x,
      y: y + 22,
      width: 230,
      mirrored: facing * vehicle[2] < 0,
    });
    figures.sort((a, b) => a.y - b.y);
    for (const { img, x, y, width, mirrored } of figures) {
      await img.decode();
      stand(img, x, y, width, mirrored);
    }
    return canvas;
  }

  // ---- The pen
  // Returns false once the waiting one is reached: the road is finished.
  function extend({ x, y }) {
    const point = [
      Math.round(Math.max(30, Math.min(W - 30, x))),
      Math.round(Math.max(60, Math.min(H - 30, y))),
    ];
    const from = live.at(-1) || roadEnd();
    if (near(point, from, 14)) return;
    Sound.rub(
      scene.road,
      (Math.hypot(point[0] - from[0], point[1] - from[1]) * world.clientWidth) /
        W,
    );
    live.push(point);
    if (near(point, scene.goal.at, 95)) {
      live.push(scene.goal.at);
      return false;
    }
    rebuild();
  }
  PenArea(world, {
    width: W,
    height: H,
    start(p) {
      const at = [p.x, p.y];
      if (complete()) {
        // The road is finished; touching the car lets it drive once more.
        if (near(at, sample(s), 170)) driveAgain();
        else replay(car, "look");
        return false;
      }
      if (!near(at, roadEnd(), 190)) {
        replay(endSpot, "look");
        return false;
      }
      live = [];
      extend(p);
    },
    move: extend,
    end() {
      const stroke = live,
        last = stroke.at(-1),
        goal = scene.goal.at;
      live = null;
      if (!last) return rebuild();
      if (near(last, goal, 170) && !near(last, goal, 1)) stroke.push(goal);
      change([...strokes(), stroke]);
    },
    tap(p) {
      if (!strokes().length || !near([p.x, p.y], sample(s), 170)) return false;
      driveAgain();
      return true;
    },
  });
  try {
    const saved = await StudioStore.getDraft("roads");
    if (saved) {
      scene = scenes.find((it) => it.key === saved.scene) || scene;
      vehicle = cars.find((it) => it[0] === saved.car) || vehicle;
      if (saved.drawn && typeof saved.drawn === "object") drawn = saved.drawn;
    }
  } catch (_) {}
  track = [[...scene.start, 0]];
  chooseCar(vehicle, garage.querySelector(`[data-car="${vehicle[0]}"]`));
  show();
  ready = true;
  world.dataset.ready = "true";
})();
