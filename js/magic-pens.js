/* The magic pens of Malatelier. Each paints one step of a stroke onto the
   transparent ink layer; js/brushes.js calls them and owns the ordinary pens.
   Glitter and neon put their light on top and their colour behind it
   (destination-over), so later steps never cover earlier sparkle. The trails
   (dino, tyre, brick) lay pictures along the way. The wand has no ink: it turns
   colours that are already on the sheet into other ones. */
(function () {
  const TAU = Math.PI * 2;
  function disc(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  function sparkle(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const d = i % 2 ? r * 0.26 : r,
        angle = (i * Math.PI) / 4;
      ctx[i ? "lineTo" : "moveTo"](
        x + Math.cos(angle) * d,
        y + Math.sin(angle) * d,
      );
    }
    ctx.closePath();
    ctx.fill();
  }
  // The same colour at full strength, as light would show it.
  const lit = {};
  function light(hex) {
    if (!/^#\w{6}$/.test(hex)) return hex;
    return (lit[hex] ??= (() => {
      const [r, g, b] = hex.match(/\w\w/g).map((v) => parseInt(v, 16));
      const max = Math.max(r, g, b),
        spread = max - Math.min(r, g, b);
      if (!spread) return "hsl(207 100% 80%)";
      const hue =
        max === r
          ? (g - b) / spread
          : max === g
            ? 2 + (b - r) / spread
            : 4 + (r - g) / spread;
      return `hsl(${hue * 60} 100% 56%)`;
    })());
  }
  function glitter(ctx, x, y, { size, pigment, pressure }) {
    const r = Math.max(1.4, size * 0.62 * pressure);
    for (let i = 0; i < 3; i++) {
      const angle = Math.random() * TAU,
        d = Math.sqrt(Math.random()) * r * 0.9;
      ctx.fillStyle = ["#fff", "#fff", "#ffe9a0", "#0003"][
        Math.floor(Math.random() * 4)
      ];
      ctx.globalAlpha = 0.5 + Math.random() * 0.5;
      disc(
        ctx,
        x + Math.cos(angle) * d,
        y + Math.sin(angle) * d,
        Math.min(1.9, 0.35 + r * 0.09),
      );
    }
    ctx.globalAlpha = 1;
    if (Math.random() < 0.09) {
      const angle = Math.random() * TAU,
        d = r * (0.6 + Math.random() * 1.1),
        s = 3.5 + r * (0.35 + Math.random() * 0.4),
        px = x + Math.cos(angle) * d,
        py = y + Math.sin(angle) * d;
      ctx.fillStyle = pigment;
      sparkle(ctx, px, py, s * 1.35);
      ctx.fillStyle = "#fffbe0";
      sparkle(ctx, px, py, s * 0.8);
    }
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = pigment;
    disc(ctx, x, y, r);
    ctx.globalCompositeOperation = "source-over";
  }
  function neon(ctx, x, y, { size, pigment, pressure }) {
    const r = Math.max(1.6, size * 0.5 * (0.6 + pressure * 0.4)),
      glow = r * 2.6 + 5;
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#fffef4";
    disc(ctx, x, y, r * 0.5);
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = pigment;
    disc(ctx, x, y, r);
    const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, glow);
    halo.addColorStop(0, pigment);
    halo.addColorStop(1, pigment.replace(")", " / 0)"));
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = halo;
    disc(ctx, x, y, glow);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  // Pictures along the way. They are drawn around 0,0 and walk to the right.
  // Three toes, walking to the right.
  const foot =
    "M-38 0C-38-13-27-17-15-14-5-24 10-37 29-40 39-41 41-31 33-26 21-19 11-13 7-9 21-11 37-9 50 0 37 9 21 11 7 9 11 13 21 19 33 26 41 31 39 41 29 40 10 37-5 24-15 14-27 17-38 13-38 0Z";
  const footprint = new Path2D(foot);
  const trails = {
    dino: {
      scale: (size) => 17 + size * 3,
      step: 0.86,
      draw(ctx, s, index) {
        ctx.translate(0, (index % 2 ? 1 : -1) * s * 0.42);
        ctx.rotate((index % 2 ? 1 : -1) * 0.12);
        ctx.scale(s / 100, s / 100);
        ctx.fill(footprint);
      },
    },
    tyre: {
      scale: (size) => 13 + size * 2.4,
      step: 0.36,
      draw(ctx, s) {
        const bar = s * 0.2;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(-bar / 2, side * s * 0.05);
          ctx.lineTo(bar / 2, side * s * 0.05);
          ctx.lineTo(bar / 2 - s * 0.2, side * s * 0.36);
          ctx.lineTo(bar / 2 - s * 0.2, side * s * 0.5);
          ctx.lineTo(-bar / 2 - s * 0.2, side * s * 0.5);
          ctx.lineTo(-bar / 2 - s * 0.2, side * s * 0.36);
          ctx.closePath();
          ctx.fill();
        }
      },
    },
    brick: {
      scale: (size) => 26 + size * 3.6,
      step: 1.02,
      draw(ctx, s) {
        const h = s / 2;
        ctx.beginPath();
        ctx.roundRect(-s / 2, -h / 2, s, h, s * 0.045);
        ctx.fill();
        ctx.lineWidth = Math.max(1, s * 0.03);
        ctx.strokeStyle = "#00000038";
        ctx.stroke();
        for (let column = 0; column < 4; column++)
          for (const row of [-1, 1]) {
            const x = (column - 1.5) * (s / 4),
              y = (row * h) / 4,
              r = s * 0.078;
            ctx.fillStyle = "#00000026";
            disc(ctx, x + r * 0.16, y + r * 0.22, r * 1.12);
            ctx.fillStyle = "#ffffff59";
            disc(ctx, x, y, r);
          }
      },
    },
  };
  // One picture every step, turned the way the pen goes. The very first one
  // stands upright until the way is known, then it turns.
  function trail(ctx, a, b, { brush, size, pigment, mirror, width }, state) {
    const kind = trails[brush],
      s = kind.scale(size),
      step = s * kind.step;
    const put = (x, y, angle) => {
      const hue = (state.hue += step * 0.35);
      const paint = (px, flip) => {
        ctx.save();
        ctx.fillStyle = pigment(hue);
        ctx.translate(px, y);
        if (flip) ctx.scale(-1, 1);
        ctx.rotate(angle);
        kind.draw(ctx, s, state.count);
        ctx.restore();
      };
      paint(x, false);
      if (mirror) paint(width - x, true);
      state.count++;
    };
    if (!state.at) {
      state.count = 0;
      state.at = { x: a.x, y: a.y };
      put(a.x, a.y, brush === "brick" ? 0 : -Math.PI / 2);
      state.waiting = true;
    }
    for (;;) {
      const dx = b.x - state.at.x,
        dy = b.y - state.at.y,
        way = Math.hypot(dx, dy);
      if (state.waiting && way >= step * 0.5) {
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        state.waiting = false;
        state.count = 0;
        put(state.at.x, state.at.y, Math.atan2(dy, dx));
      }
      if (way < step) return;
      state.at.x += (dx / way) * step;
      state.at.y += (dy / way) * step;
      put(state.at.x, state.at.y, Math.atan2(dy, dx));
    }
  }
  // The wand. Red turns green, green turns blue, blue turns red, and the dark
  // colour turns violet. Everything is measured from the paper, so the empty
  // sheet stays as it is and soft edges stay soft.
  function wandSource(sheet, paper) {
    const { width, height } = sheet;
    return {
      from: sheet.getContext("2d").getImageData(0, 0, width, height),
      to: new ImageData(width, height),
      paper: paper.match(/\w\w/g).map((v) => parseInt(v, 16)),
    };
  }
  function wand(ctx, a, b, { size }, state) {
    if (!state.magic) return;
    const { from, to, paper } = state.magic,
      w = from.width,
      h = from.height,
      old = from.data,
      out = to.data;
    const r = 9 + size * 1.5 * (0.6 + b.p * 0.8);
    const left = Math.max(0, Math.floor(Math.min(a.x, b.x) - r)),
      right = Math.min(w - 1, Math.ceil(Math.max(a.x, b.x) + r)),
      top = Math.max(0, Math.floor(Math.min(a.y, b.y) - r)),
      bottom = Math.min(h - 1, Math.ceil(Math.max(a.y, b.y) + r));
    if (left > right || top > bottom) return;
    const dx = b.x - a.x,
      dy = b.y - a.y,
      long = dx * dx + dy * dy || 1;
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const i = (y * w + x) * 4;
        if (out[i + 3]) continue;
        const t = Math.max(
          0,
          Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / long),
        );
        const ox = x - a.x - dx * t,
          oy = y - a.y - dy * t;
        if (ox * ox + oy * oy > r * r) continue;
        const red = old[i] - paper[0],
          green = old[i + 1] - paper[1],
          blue = old[i + 2] - paper[2];
        if (red > -6 && green > -6 && blue > -6) continue;
        // How dark it is without any colour: that part becomes violet.
        const dark = Math.max(0, -Math.max(red, green, blue)) / 175;
        out[i] = paper[0] + blue + dark * 78;
        out[i + 1] = paper[1] + red + dark * 8;
        out[i + 2] = paper[2] + green + dark * 150;
        out[i + 3] = 255;
        state.touched = true;
      }
    ctx.putImageData(to, 0, 0, left, top, right - left + 1, bottom - top + 1);
  }
  window.MagicPens = {
    foot,
    glitter,
    neon,
    trail,
    trails,
    light,
    wand,
    wandSource,
  };
})();
