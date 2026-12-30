/* Quiet sounds for what the child does (owner decision 2026-12-22). Made here
   with Web Audio: no sound files, nothing to load, works offline.
   `Sound.play(name)`  one short sound (a drop, a click, a note).
   `Sound.rub(name, way)`  while something moves; call it for every movement
   with the way since the last one in screen pixels. It fades by itself.
   Nothing sounds on its own: no music, no voice, no call to go on. Parents
   switch it off behind the three-second hold (`Sound.on`). */
(function () {
  const KEY = "studio-sound";
  let on = true;
  function read() {
    try {
      on = localStorage.getItem(KEY) !== "off";
    } catch (_) {}
  }
  read();
  let ctx, out, hiss, idle;
  // Notes that sound well together in any order.
  const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
  const random = (a, b) => a + Math.random() * (b - a);

  function open() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain();
    out.gain.value = 0.5;
    // Many sounds at once never get loud.
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -10;
    limit.ratio.value = 12;
    out.connect(limit).connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  // The browser allows sound only after the first touch. What was asked for
  // before that is dropped, not played late.
  function ready(run) {
    // In fullscreen the screen the child has left stays alive behind the frame
    // (js/tablet.js), perhaps with a car still driving. It is not heard.
    if (!on || document.getElementById("tablet-play-frame")) return;
    try {
      if (!ctx) open();
      clearTimeout(idle);
      idle = setTimeout(() => ctx.suspend().catch(() => {}), 6000);
      if (ctx.state === "running") return run();
      const asked = performance.now();
      ctx
        .resume()
        .then(() => {
          if (on && performance.now() - asked < 200) run();
        })
        .catch(() => {});
    } catch (_) {
      // No sound on this device: everything else goes on.
      on = false;
    }
  }

  // ---- Two building blocks: a tone and a puff of noise
  function envelope(at, level, length, attack) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    g.connect(out);
    return g;
  }
  function tone(after, from, to, length, level, type = "sine") {
    const at = ctx.currentTime + 0.005 + after,
      o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + length);
    o.connect(envelope(at, level, length, 0.006));
    o.start(at);
    o.stop(at + length + 0.02);
  }
  function puff(after, filter, from, to, length, level, attack = 0.004) {
    const at = ctx.currentTime + 0.005 + after,
      n = ctx.createBufferSource(),
      f = ctx.createBiquadFilter();
    n.buffer = hiss;
    f.type = filter;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + length);
    n.connect(f).connect(envelope(at, level, length, attack));
    n.start(at, random(0, 1.5));
    n.stop(at + length + 0.02);
  }
  // A small wooden bar, like on a toy xylophone.
  function bar(after, pitch, level = 0.2) {
    tone(after, pitch, pitch, 0.5, level);
    tone(after, pitch * 4, pitch * 4, 0.07, level * 0.3);
  }

  // ---- One short sound each
  const sounds = {
    tap: () => tone(0, 560, 430, 0.05, 0.13),
    page: () => puff(0, "bandpass", 1100, 3200, 0.2, 0.22, 0.07),
    back: () => tone(0, 640, 300, 0.13, 0.17),
    // A drop of paint; every colour has its own.
    drop(n = 0) {
      const p = 300 + n * 26;
      tone(0, p, p * 2.3, 0.12, 0.32);
      tone(0.08, p * 2.6, p * 3.2, 0.06, 0.09);
    },
    lift: () => tone(0, 360, 540, 0.07, 0.16),
    stick() {
      puff(0, "lowpass", 1400, 500, 0.06, 0.4);
      tone(0, 230, 150, 0.08, 0.32);
    },
    snap() {
      puff(0, "bandpass", 2100, 1500, 0.03, 0.6);
      tone(0, 330, 210, 0.07, 0.36);
    },
    found() {
      bar(0, 784, 0.18);
      bar(0.11, 1047, 0.2);
    },
    // Something is complete: four soft bars, then it is quiet.
    done: () => [523, 659, 784, 1047].forEach((p, i) => bar(i * 0.12, p, 0.18)),
    // The next note for every line between two stars.
    star: (n = 0) => bar(0, NOTES[n % NOTES.length], 0.2),
    album() {
      puff(0, "bandpass", 900, 2400, 0.22, 0.2, 0.1);
      tone(0.5, 300, 190, 0.09, 0.3);
      puff(0.5, "lowpass", 1500, 600, 0.05, 0.35);
    },
    bubble() {
      const p = random(420, 1100);
      tone(0, p, p * 1.7, 0.05, 0.08);
    },
    splat() {
      puff(0, "lowpass", 900, 220, 0.12, 0.42);
      tone(0, 150, 75, 0.1, 0.26);
    },
    chime() {
      const p = NOTES[Math.floor(random(3, NOTES.length))] * 2;
      tone(0, p, p, 0.24, 0.045);
    },
    foot() {
      tone(0, 150, 85, 0.1, 0.4);
      puff(0, "lowpass", 600, 250, 0.06, 0.22);
    },
    brick() {
      puff(0, "bandpass", 2600, 2000, 0.025, 0.4);
      tone(0, 480, 360, 0.045, 0.16);
    },
  };
  let told = 0;
  const lastAt = {};
  function play(name, n) {
    told++;
    if (!sounds[name]) return;
    const now = performance.now();
    if (now - (lastAt[name] || -1000) < 35) return;
    lastAt[name] = now;
    ready(() => sounds[name](n));
  }

  // ---- While something moves
  // Filter, its pitch, loudness, and what else sounds every so many pixels.
  // `steady` does not depend on how fast the hand is.
  const rubs = {
    pencil: ["bandpass", 2700, 0.22],
    ink: ["bandpass", 3900, 0.11],
    crayon: ["bandpass", 1350, 0.34],
    marker: ["bandpass", 1900, 0.18],
    brush: ["lowpass", 760, 0.28],
    water: ["lowpass", 1000, 0.22, { every: 170, grain: "bubble" }],
    spray: ["bandpass", 3600, 0.18, { steady: true }],
    star: ["bandpass", 2600, 0.04, { every: 90, grain: "chime" }],
    glitter: ["bandpass", 4200, 0.06, { every: 70, grain: "chime" }],
    neon: ["bandpass", 620, 0.17],
    dino: ["lowpass", 500, 0.04, { every: 80, grain: "foot" }],
    tyre: ["lowpass", 480, 0.42],
    brick: ["bandpass", 2400, 0.03, { every: 60, grain: "brick" }],
    wand: ["bandpass", 3000, 0.03, { every: 60, grain: "chime" }],
    erase: ["bandpass", 900, 0.31],
    sponge: ["lowpass", 1150, 0.28],
    suds: ["bandpass", 1600, 0.1, { every: 34, grain: "bubble" }],
    shower: ["bandpass", 2300, 0.28, { steady: true }],
    towel: ["bandpass", 780, 0.34],
    mud: ["lowpass", 500, 0.03, { every: 90, grain: "splat" }],
    sand: ["bandpass", 2100, 0.24],
    dirt: ["bandpass", 800, 0.31],
    asphalt: ["lowpass", 620, 0.36],
    moon: ["bandpass", 1500, 0.2],
    snow: ["bandpass", 1900, 0.18],
    bricks: ["bandpass", 1000, 0.28],
    rainbow: ["bandpass", 3000, 0.03, { every: 80, grain: "chime" }],
  };
  let voice = null,
    travelled = 0,
    moved = 0,
    quick = 0;
  function rub(name, way) {
    if (!rubs[name] || !(way >= 0)) return;
    told++;
    const [type, pitch, level, { steady, every, grain } = {}] = rubs[name];
    const now = performance.now(),
      gap = Math.min(100, Math.max(4, now - moved));
    moved = now;
    quick = quick * 0.6 + (way / gap) * 0.4; // pixels per millisecond
    if (every && (travelled += way) >= every) {
      travelled = 0;
      play(grain);
    }
    ready(() => {
      const t = ctx.currentTime;
      if (!voice) {
        const n = ctx.createBufferSource();
        n.buffer = hiss;
        n.loop = true;
        voice = { filter: ctx.createBiquadFilter(), gain: ctx.createGain() };
        voice.gain.gain.value = 0;
        voice.filter.Q.value = 0.8;
        n.connect(voice.filter).connect(voice.gain).connect(out);
        n.start();
      }
      const force = steady ? 1 : Math.min(1, Math.sqrt(quick / 1.6));
      voice.filter.type = type;
      voice.filter.frequency.setTargetAtTime(
        pitch * (0.85 + 0.3 * force),
        t,
        0.03,
      );
      const g = voice.gain.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(level * force, t, 0.025);
      g.setTargetAtTime(0, t + 0.09, 0.05); // the hand rests: silence
    });
  }
  // The toy motor: `speed` from 0 to 1. Fades like `rub`.
  let motor = null;
  function drive(speed) {
    told++;
    ready(() => {
      const t = ctx.currentTime;
      if (!motor) {
        const o = ctx.createOscillator(),
          f = ctx.createBiquadFilter();
        motor = { o, gain: ctx.createGain() };
        o.type = "triangle";
        f.frequency.value = 700;
        motor.gain.gain.value = 0;
        o.connect(f).connect(motor.gain).connect(out);
        o.start();
      }
      motor.o.frequency.setTargetAtTime(
        120 + 90 * speed + 9 * Math.sin(t * 40),
        t,
        0.03,
      );
      const g = motor.gain.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(0.05 + 0.06 * speed, t, 0.05);
      g.setTargetAtTime(0, t + 0.1, 0.06);
    });
  }

  // ---- Every button answers. What the button does may sound better: then
  // only that is heard.
  document.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest?.("button, a[href], summary");
      if (!b || b.matches(".world-sticker, .sticker-piece, .puzzle-piece"))
        return;
      const before = told,
        name = b.dataset.sound || "tap";
      setTimeout(() => {
        if (told === before) Sound.play(name);
      });
    },
    true,
  );
  // Wake the sound with the first touch, so that the first stroke is heard.
  for (const type of ["pointerdown", "pointerup"])
    addEventListener(type, () => ready(() => {}), {
      capture: true,
      passive: true,
    });
  const hush = () => ctx?.suspend().catch(() => {});
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hush();
  });
  // The switch was used on another screen that is open at the same time, or
  // while this one waited in the browser's history.
  for (const type of ["storage", "pageshow"])
    addEventListener(type, (e) => {
      if (type === "storage" && e.key !== KEY && e.key !== null) return;
      read();
      if (!on) hush();
    });

  window.Sound = {
    play,
    rub,
    drive,
    names: Object.keys(sounds),
    rubs: Object.keys(rubs),
    get on() {
      return on;
    },
    set on(value) {
      on = !!value;
      try {
        localStorage.setItem(KEY, on ? "on" : "off");
      } catch (_) {}
      if (on) play("done");
      else hush();
    },
  };
})();
