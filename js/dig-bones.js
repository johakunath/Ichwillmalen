/* The skeletons of the Dino-Ausgrabung. Every bone is drawn in the size of the
   sticker it belongs to (templates/stickers/<name>.webp), so that the finished
   skeleton lies exactly inside the living dinosaur. A bone has filled shapes
   and thick lines; both get the same dark outline. `middle` is the point it
   turns around, `lie` how much bigger it is in the ground. The bones are
   listed from the back to the front. */
(function () {
  const INK = "#4a2210",
    IVORY = "#fff1d0";
  const circle = (x, y, r) =>
    `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>`;
  // A long bone with two knobs at each end.
  function long(x1, y1, x2, y2, w) {
    const angle = Math.atan2(y2 - y1, x2 - x1),
      dx = -Math.sin(angle) * w * 0.42,
      dy = Math.cos(angle) * w * 0.42;
    let knobs = "";
    for (const [x, y] of [
      [x1, y1],
      [x2, y2],
    ])
      for (const side of [-1, 1])
        knobs += circle(x + dx * side, y + dy * side, w * 0.56);
    return { solid: knobs, lines: [[`M${x1} ${y1}L${x2} ${y2}`, w * 0.72]] };
  }
  // Vertebrae along a curve, from size `a` to size `b`.
  function spine(p0, p1, p2, count, a, b) {
    const at = (t) =>
      [0, 1].map(
        (i) => (1 - t) ** 2 * p0[i] + 2 * t * (1 - t) * p1[i] + t * t * p2[i],
      );
    let solid = "";
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1),
        [x, y] = at(t),
        [x1, y1] = at(Math.max(0, t - 0.05)),
        [x2, y2] = at(Math.min(1, t + 0.05)),
        turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI,
        h = a + (b - a) * t,
        n = (v) => v.toFixed(1);
      solid += `<rect x="${n(-h * 0.42)}" y="${n(-h / 2)}" width="${n(h * 0.84)}" height="${n(h)}" rx="${n(h * 0.26)}" transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)})"/>`;
    }
    return { solid, lines: [] };
  }
  const line = (w, ...paths) => ({
    solid: "",
    lines: paths.map((d) => [d, w]),
  });
  const shape = (solid, face = "") => ({ solid, lines: [], face });

  function draw(parts) {
    const layer = (colour, more) =>
      `<g fill="${colour}" stroke="${colour}" stroke-width="${more}" stroke-linejoin="round" stroke-linecap="round">` +
      parts
        .map(
          ({ solid, lines }) =>
            lines
              .map(
                ([d, w]) =>
                  `<path d="${d}" fill="none" stroke-width="${(w + more).toFixed(1)}"/>`,
              )
              .join("") + solid,
        )
        .join("") +
      "</g>";
    return (
      layer(INK, 9) + layer(IVORY, 0) + parts.map((p) => p.face || "").join("")
    );
  }
  const bone = (key, middle, lie, ...parts) => ({
    key,
    middle,
    lie,
    svg: draw(parts),
  });

  window.DigDinos = {
    trex: {
      name: "T-Rex",
      file: "templates/stickers/trex.webp",
      width: 512,
      height: 445,
      bones: [
        bone(
          "leg-far",
          [185, 355],
          1.15,
          long(204, 308, 198, 344, 19),
          long(200, 356, 206, 388, 15),
          line(12, "M206 398Q176 390 146 404", "M204 400Q178 400 160 409"),
        ),
        bone(
          "ribs",
          [250, 215],
          1,
          line(11, "M226 164Q172 196 186 262", "M248 172Q204 214 212 282"),
          line(11, "M270 186Q236 226 238 286", "M292 204Q268 236 264 276"),
          spine([206, 150], [262, 158], [326, 238], 8, 25, 30),
        ),
        bone(
          "tail",
          [425, 262],
          1.05,
          spine([352, 262], [424, 290], [488, 246], 8, 30, 11),
        ),
        bone(
          "leg-near",
          [305, 340],
          1.05,
          long(312, 262, 310, 330, 25),
          long(312, 346, 322, 392, 18),
          line(
            13,
            "M320 404Q292 396 262 418",
            "M322 406Q300 408 290 425",
            "M324 406Q318 414 318 426",
          ),
        ),
        bone(
          "arm",
          [196, 272],
          1.45,
          long(200, 232, 186, 268, 13),
          long(188, 276, 202, 296, 10),
          line(7, "M204 300l-10 12", "M206 300l4 13"),
        ),
        bone(
          "skull",
          [110, 88],
          1,
          shape(
            '<path d="M24 112C18 74 40 52 88 40C100 22 130 16 152 24C190 30 204 66 198 104C194 124 178 132 160 126L146 112C118 128 60 130 24 112Z"/><path d="M38 134C70 142 118 138 152 124L166 134C160 152 128 156 96 155C62 155 42 150 38 134Z"/>',
            '<circle cx="142" cy="70" r="19" fill="#5b3417"/><circle cx="147" cy="64" r="5" fill="#fff1d0"/><path d="M56 72q8-8 14-2" stroke="#5b3417" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M36 121l7 9 7-7 8 9 8-8 8 9 8-9 8 8 8-10 8 7 8-9" fill="#fff" stroke="#5b3417" stroke-width="3" stroke-linejoin="round"/>',
          ),
        ),
      ],
    },
  };
})();
