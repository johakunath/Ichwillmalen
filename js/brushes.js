/* Pigment is added to a transparent stroke layer; texture never erases older marks. */
(function () {
  const tools = [
    ["pencil", "Buntstift"],
    ["ink", "Fineliner"],
    ["crayon", "Wachsmaler"],
    ["marker", "Filzstift"],
    ["brush", "Pinsel"],
    ["water", "Wasserfarbe"],
    ["spray", "Sprühfarbe"],
    ["star", "Sternenstaub"],
    ["glitter", "Glitzerstift"],
    ["neon", "Leuchtstift"],
    ["dino", "Dino-Spuren"],
    ["tyre", "Reifenspuren"],
    ["brick", "Bausteine"],
    ["wand", "Zauberstift"],
    ["erase", "Radierer"],
  ];
  function illustration(key) {
    const nib = {
      pencil:
        '<path d="M13 31 18 45 23 31Z" fill="#e7c995"/><path d="m16 40 2 5 2-5Z" fill="#425a50"/>',
      ink: '<path d="M15 30h6v9h-2v6h-2v-6h-2Z" fill="#425a50"/>',
      crayon: '<path d="m12 30 6 14 6-14Z" fill="currentColor"/>',
      marker: '<path d="M13 30h10v9l-10 5Z" fill="currentColor"/>',
      brush:
        '<path d="M12 29h12v7H12Z" fill="#bcc8bf"/><path d="M12 36c-4 6 1 9 6 10 5-4 8-6 6-10Z" fill="currentColor"/>',
      water:
        '<path d="M13 30h10l-5 15Z" fill="#8bb9ca"/><path d="M18 41s-5 5-1 7c5 0 1-7 1-7Z" fill="currentColor"/>',
    }[key];
    // Whole pictures: the can and the star carry the chosen colour like the pens.
    const whole = {
      spray:
        '<path d="M14 14h12v6H14Z" fill="#bcc8bf"/><path d="M17 8h6v6h-6Z" fill="#425a50"/><rect x="11" y="19" width="18" height="28" rx="4" fill="currentColor"/><path d="M15 25v16" stroke="#fff" opacity=".5" stroke-width="2.5"/><g fill="currentColor"><circle cx="11" cy="9" r="1.8"/><circle cx="6" cy="6" r="1.5"/><circle cx="6" cy="12" r="1.5"/><circle cx="2" cy="9" r="1.2"/></g>',
      star: '<path d="m18 5 4.5 9.5 10.5 1.2-7.8 7.1 2.1 10.2L18 28l-9.3 5 2.1-10.2L3 15.7l10.5-1.2Z" fill="currentColor"/><path d="m29 33 1.7 3.8 4.1.4-3 2.8.8 4-3.6-2-3.6 2 .8-4-3-2.8 4.1-.4ZM8 36l1.3 2.8 3 .3-2.2 2.1.6 3L8 42.7l-2.7 1.5.6-3-2.2-2.1 3-.3Z" fill="currentColor" opacity=".7"/>',
      glitter:
        '<rect x="9" y="3" width="13" height="29" rx="3" fill="currentColor"/><path d="M9 31h13l-6.5 13Z" fill="currentColor"/><g fill="#fff"><circle cx="13" cy="9" r="1.5"/><circle cx="18" cy="14" r="1.3"/><circle cx="12.5" cy="19" r="1.2"/><circle cx="17.5" cy="24" r="1.5"/><circle cx="14" cy="29" r="1.1"/></g><path d="m27 28 1.8 5.200L34 35l-5.2 1.800L27 42l-1.8-5.200L20 35l5.2-1.800Z" fill="#ffd95e" stroke="#fff" stroke-width="1"/>',
      neon: '<path d="M18 5v26" stroke="currentColor" stroke-width="17" stroke-linecap="round" opacity=".32"/><path d="M18 5v28" stroke="currentColor" stroke-width="10" stroke-linecap="round"/><path d="M18 6v26" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M13 38h10v5a5 5 0 0 1-10 0Z" fill="#425a50"/>',
      dino: [
        [11, 36],
        [25, 14],
      ]
        .map(
          ([x, y]) =>
            `<path transform="translate(${x} ${y}) rotate(-90) scale(.25)" fill="currentColor" d="${MagicPens.foot}"/>`,
        )
        .join(""),
      tyre: '<g fill="currentColor"><path d="M17 1v5L9 11v4H4V9ZM17 13v5L9 23v4H4v-6ZM17 25v5L9 35v4H4v-6ZM17 37v5L9 47v2H4v-4ZM19 1v5l8 5v4h5V9ZM19 13v5l8 5v4h5v-6ZM19 25v5l8 5v4h5v-6ZM19 37v5l8 5v2h5v-4Z"/></g>',
      brick:
        '<rect x="3" y="17" width="30" height="21" rx="2.5" fill="currentColor"/><path d="M6 11h8v7H6Zm16 0h8v7h-8Z" fill="currentColor"/><path d="M3 32h30v3.500a2.5 2.5 0 0 1-2.5 2.500h-25A2.5 2.5 0 0 1 3 35.500Z" fill="#000" opacity=".2"/><path d="M6 11h8v2.500H6Zm16 0h8v2.500h-8ZM3 19.500A2.5 2.5 0 0 1 5.5 17h25a2.5 2.5 0 0 1 2.5 2.500Z" fill="#fff" opacity=".45"/>',
      wand: '<path d="m7 46 14-25" stroke="#6b4a8f" stroke-width="6" stroke-linecap="round"/><path d="m7 46 3-5.5" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/><path d="m24 2 3.3 7.2 7.7.9-5.7 5.3 1.5 7.600L24 19.2 17.2 23l1.5-7.600L13 10.100l7.7-.9Z" fill="#ffc93c" stroke="#fff" stroke-width="1"/><g><circle cx="7" cy="12" r="2.2" fill="#e0573f"/><circle cx="31" cy="31" r="2.2" fill="#58a7d8"/><circle cx="24" cy="38" r="1.7" fill="#7fb868"/></g>',
      erase:
        '<g transform="rotate(28 18 25)"><rect x="9" y="6" width="18" height="38" rx="4" fill="#6f9bd1"/><path d="M9 30h18v10a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4Z" fill="#f0a3b4"/><path d="M9 27h18v4H9Z" fill="#fff"/></g>',
    }[key];
    if (whole)
      return (
        '<svg class="pen-picture" viewBox="0 0 36 50" aria-hidden="true">' +
        whole +
        "</svg>"
      );
    return (
      '<svg class="pen-picture" viewBox="0 0 36 50" aria-hidden="true"><rect x="12" y="3" width="12" height="28" rx="3" fill="currentColor"/><path d="M15 6v21" stroke="#fff" opacity=".5" stroke-width="2"/>' +
      nib +
      "</svg>"
    );
  }
  function render(ctx, a, b, options, state) {
    const { brush, size, color, rainbow, mirror, width, paper } = options;
    if (brush === "wand") return MagicPens.wand(ctx, a, b, options, state);
    if (MagicPens.trails[brush])
      return MagicPens.trail(
        ctx,
        a,
        b,
        {
          ...options,
          pigment: (hue) => (rainbow ? `hsl(${hue % 360} 70% 55%)` : color),
        },
        state,
      );
    const distance = Math.hypot(b.x - a.x, b.y - a.y);
    const spacing =
      brush === "star"
        ? Math.max(12, size * 2.8)
        : brush === "glitter" || brush === "neon"
          ? Math.max(1, size * 0.14)
          : Math.max(0.5, size * 0.16);
    let offset = state.remaining || 0;
    state.startHue ??= state.hue;
    // `f`: how flat the pen lies. A flat pencil or crayon shades with its side.
    function dab(x, y, p, f) {
      const pressure = 0.25 + p * 1.5;
      const radius = Math.max(0.35, (size * pressure) / 2);
      const pigment =
        brush === "erase"
          ? paper
          : rainbow
            ? `hsl(${state.hue % 360} 70% 55%)`
            : color;
      ctx.fillStyle = pigment;
      ctx.globalAlpha = 1;
      const circle = (dx, dy, r) => {
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fill();
      };
      if (brush === "glitter")
        MagicPens.glitter(ctx, x, y, { size, pigment, pressure });
      else if (brush === "neon")
        MagicPens.neon(ctx, x, y, {
          size,
          pressure,
          pigment: rainbow
            ? `hsl(${state.hue % 360} 100% 56%)`
            : MagicPens.light(color),
        });
      else if (brush === "pencil" || brush === "crayon") {
        const wide = 1 + f * (brush === "pencil" ? 5 : 1.5),
          r = radius * (brush === "pencil" ? 0.7 : 1.6) * wide;
        ctx.globalAlpha = (brush === "pencil" ? 0.18 : 0.3) / (1 + f * 5);
        circle(x, y, r);
        ctx.globalAlpha = 0.32 / (1 + f);
        // Small pigment flecks leave the underlying drawing visible through the grain.
        for (let i = 0; i < Math.max(2, (r * 2) / wide); i++) {
          const angle = Math.random() * Math.PI * 2,
            d = Math.sqrt(Math.random()) * r;
          circle(
            x + Math.cos(angle) * d,
            y + Math.sin(angle) * d,
            Math.min(0.65, r * 0.25),
          );
        }
      } else if (brush === "spray") {
        ctx.globalAlpha = 0.18;
        for (let i = 0; i < 12; i++) {
          const angle = Math.random() * Math.PI * 2,
            d = Math.sqrt(Math.random()) * radius * 4;
          circle(
            x + Math.cos(angle) * d,
            y + Math.sin(angle) * d,
            Math.max(0.4, size * 0.055),
          );
        }
      } else if (brush === "star") {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = Math.max(4, radius * 2.5) * (i % 2 ? 0.43 : 1),
            angle = (i * Math.PI) / 5 - Math.PI / 2;
          const px = x + Math.cos(angle) * r,
            py = y + Math.sin(angle) * r;
          if (i) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      } else if (brush === "marker") {
        ctx.beginPath();
        ctx.ellipse(
          x,
          y,
          radius * 1.8,
          Math.max(0.6, radius * 0.65),
          -0.6,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      } else if (brush === "water" || brush === "brush") {
        const r = radius * (brush === "water" ? 3 : 1.8);
        const gradient = ctx.createRadialGradient(x, y, r * 0.45, x, y, r);
        gradient.addColorStop(0, "#ffffff");
        gradient.addColorStop(1, "#ffffff00");
        ctx.fillStyle = gradient;
        circle(x, y, r);
      } else
        circle(x, y, brush === "erase" ? radius * 3 : Math.max(0.35, size / 2));
    }
    ctx.save();
    for (; offset <= distance; offset += spacing) {
      const t = distance ? offset / distance : 0;
      const x = a.x + (b.x - a.x) * t,
        y = a.y + (b.y - a.y) * t,
        p = a.p + (b.p - a.p) * t,
        f = (a.f || 0) + ((b.f || 0) - (a.f || 0)) * t;
      state.hue += spacing * 0.35;
      dab(x, y, p, f);
      if (mirror) dab(width - x, y, p, f);
    }
    state.remaining = offset - distance;
    ctx.restore();
  }
  // Finish once after all coalesced samples in a pointer event have been added.
  function finish(ctx, { brush, color, rainbow, width }, state) {
    if (brush === "brush" || brush === "water") {
      // Tint the accumulated opacity mask once, avoiding dark rounding artifacts
      // from repeatedly compositing very faint colored edges on an 8-bit canvas.
      ctx.save();
      ctx.globalCompositeOperation = "source-in";
      ctx.globalAlpha = 1;
      if (rainbow) {
        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        for (let i = 0; i <= 6; i++)
          gradient.addColorStop(
            i / 6,
            `hsl(${state.startHue + i * 60} 70% 55%)`,
          );
        ctx.fillStyle = gradient;
      } else ctx.fillStyle = color;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.restore();
    }
  }
  window.Brushes = {
    tools,
    illustration,
    render,
    finish,
    opacity: (key) => (key === "water" ? 0.28 : key === "marker" ? 0.8 : 1),
  };
})();
