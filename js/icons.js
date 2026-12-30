/* Small, consistent pictograms. All artwork is local and scales to touch displays. */
(function () {
  const paths = {
    spray:
      '<path d="M8 9h10v12H8ZM11 9V5h5v4M12 5V2h5"/><path d="M5 3h.1M2 2h.1M2 5h.1"/>',
    home: '<path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    undo: '<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12" transform="translate(0 -2)"/>',
    redo: '<path d="m16 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12" transform="translate(0 -2)"/>',
    new: '<path d="M14 3H5v18h14V8Zm0 0v5h5M8 14h8m-4-4v8"/>',
    save: '<path d="M5 3h14v18l-7-4-7 4Z"/><path d="m9 9 2 2 4-4"/>',
    gallery:
      '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1"/>',
    settings: '<path d="M12 8v5m0 3v.1"/><circle cx="12" cy="12" r="9"/>',
    full: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
    brush:
      '<path d="M14 13 21 3c-4-1-9 4-11 8l4 2ZM10 12c-5-2-4 5-7 7 6 2 11-1 7-7Z"/>',
    crayon: '<path d="m5 15 9-12 6 5-9 12-7 1Zm9-12 6 5M7 13l6 5M4 21l2-5"/>',
    marker: '<path d="m7 15 8-12 6 4-8 12-7 2Zm0 0 6 4M13 6l6 4"/>',
    water:
      '<path d="M12 3S5 11 5 15a7 7 0 0 0 14 0c0-4-7-12-7-12Z"/><path d="M8 15a4 4 0 0 0 4 4"/>',
    star: '<path d="m12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
    rainbow:
      '<path d="M2 19v-3a10 10 0 0 1 20 0v3M6 19v-3a6 6 0 0 1 12 0v3M10 19v-3a2 2 0 0 1 4 0v3"/>',
    mirror: '<path d="M12 2v20M8 5C0 0 2 20 8 18Zm8 0c8-5 6 15 0 13Z"/>',
    erase: '<path d="m4 12 9-9 8 8-9 9H7l-5-5ZM8 8l8 8M12 20h10"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2"/>',
    leaf: '<path d="M20 3C7 1 1 9 6 17s18-1 14-14ZM5 21 16 9"/>',
    puzzle:
      '<path d="M9 3H3v6c6-3 6 9 0 6v6h6c-3-6 9-6 6 0h6v-6c-6 3-6-9 0-6V3h-6c3 6-9 6-6 0Z"/>',
    search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
    rotate: '<path d="m20 3 1 6-6-1M20 9a8 8 0 1 0-1 9"/>',
    flip: '<path d="M12 2v20M8 5 2 19h6Zm8 0 6 14h-6Z"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    minus: '<path d="M4 12h16"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    heart: '<path d="M12 21S1 14 3 7c2-6 8-3 9 0 1-3 7-6 9 0 2 7-9 14-9 14Z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    path: '<path d="M3 18C3 4 21 22 21 6" stroke-dasharray="1 5"/><circle cx="3" cy="18" r="2"/><path d="m17 6 4-3 1 5"/>',
    sound:
      '<path d="M3 9h4l5-5v16l-5-5H3Zm13-2a7 7 0 0 1 0 10m3-13a11 11 0 0 1 0 16"/>',
    hand: '<path d="M8 12V5a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v3a2 2 0 0 1 4 0v3c0 8-9 9-12 4l-5-6c-1-2 1-4 3-2l2 2"/>',
  };
  // Coloured pictures for the tool rail: each shows the thing or what happens,
  // so a child who cannot read can guess it. Drawn on a 64 x 64 sheet.
  const INK = "#3d4a44";
  const line = `fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"`;
  const sheet = (x, y, w, h) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
  const lens = (sign) =>
    `<path d="m41 41 13 13" fill="none" stroke="#b0733c" stroke-width="8" stroke-linecap="round"/><circle cx="27" cy="27" r="18" fill="#dff1f8" stroke="${INK}" stroke-width="4.5"/>${sign}`;
  const pictures = {
    house:
      '<path d="M46 14v10l-7-6v-4Z" fill="#b5523a"/><path d="M15 31v22h34V31L32 16Z" fill="#ffd98a"/><path d="M9 33 32 12l23 21" fill="none" stroke="#dd5a3c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="27" y="38" width="11" height="15" rx="2" fill="#8a5a3c"/>',
    photos: `<rect x="22" y="9" width="33" height="27" rx="5" fill="#b9d4f3" stroke="${INK}" stroke-width="3" transform="rotate(9 38 22)"/>${sheet(8, 20, 40, 33)}<circle cx="38" cy="29" r="4.5" fill="#f6c453"/><path d="m11 50 11-15 8 9 5-5 10 11Z" fill="#7fb868"/>`,
    album:
      '<rect x="8" y="9" width="48" height="46" rx="6" fill="#d99a4e"/><rect x="14" y="15" width="36" height="34" rx="3" fill="#fff"/><path d="M32 44c-15-10-11-22-5-22 3 0 5 3 5 5 0-2 2-5 5-5 6 0 10 12-5 22Z" fill="#e0573f"/>',
    sheet: `<path d="M15 8h23l12 12v36H15Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M38 8v12h12" fill="#e4e8e2" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="m27 31 2 5 5 2-5 2-2 5-2-5-5-2 5-2Zm13 9 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#f6c453"/>`,
    undo: `<path d="M27 14 12 28l15 14M14 28h22a12 12 0 0 1 0 24h-7" ${line}/>`,
    redo: `<path d="m37 14 15 14-15 14M50 28H28a12 12 0 0 0 0 24h7" ${line}/>`,
    crayons: `<path d="m18 46 22-32 10 7-22 32-12 4Z" fill="#f29a4b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="m36 20 10 7" stroke="#fff" stroke-width="4"/><path d="m18 46 10 7-12 4Z" fill="#ffe2bd" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
    sponge:
      '<rect x="7" y="17" width="50" height="32" rx="10" fill="#f7cd58" stroke="#d29e2a" stroke-width="3"/><g fill="#d9a835"><circle cx="20" cy="28" r="4"/><circle cx="35" cy="38" r="3.2"/><circle cx="45" cy="27" r="3.6"/><circle cx="27" cy="41" r="2.4"/><circle cx="32" cy="25" r="2"/></g>',
    refill: `${sheet(8, 10, 48, 44)}<path d="m11 51 13-16 9 9 6-6 14 13Z" fill="#7fb868"/><path d="M9.5 11.5h45v23c-4 6-8 6-11 0s-8-6-11 0-8 6-12 0-7-5-11-1Z" fill="#a9d6e4"/><path d="M32 14v13m-6-6 6 6 6-6" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    lens: lens(
      '<path d="M18 27c5-8 13-8 18 0-5 8-13 8-18 0Z" fill="#fff"/><circle cx="27" cy="27" r="4" fill="#3d4a44"/>',
    ),
    zoomin: lens(
      `<path d="M27 18v18M18 27h18" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    ),
    zoomout: lens(
      `<path d="M18 27h18" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    ),
    fit: `<path d="M8 19V8h11M45 8h11v11M8 45v11h11m26 0h11V45" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>${sheet(17, 20, 30, 24)}<path d="m20 41 8-10 6 6 3-3 7 7Z" fill="#7fb868"/>`,
    grab: '<path d="M22 34V17a4.5 4.5 0 0 1 9 0v12-16a4.5 4.5 0 0 1 9 0v16-12a4.5 4.5 0 0 1 9 0v20c0 13-7 19-16 19-8 0-12-4-16-11l-6-10c-3-5 3-9 7-5Z" fill="#ffd9b0" stroke="#3d4a44" stroke-width="3.5" stroke-linejoin="round"/>',
    bin: `<path d="M16 21h32l-3 34H19Z" fill="#e98a78" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M11 19h42M26 17v-6h12v6" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 29v18m10-18v18" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
    arc: '<path d="M8 47v-4a24 24 0 0 1 48 0v4" fill="none" stroke="#e0573f" stroke-width="7"/><path d="M15 47v-4a17 17 0 0 1 34 0v4" fill="none" stroke="#f6c453" stroke-width="7"/><path d="M22 47v-4a10 10 0 0 1 20 0v4" fill="none" stroke="#58a7d8" stroke-width="7"/>',
    butterfly:
      '<path d="M30 30C20 8 6 12 8 25c1 7 8 9 14 8-9 3-11 13-5 17 6 3 12-5 13-14Z" fill="#a983c0"/><path d="M34 30c10-22 24-18 22-5-1 7-8 9-14 8 9 3 11 13 5 17-6 3-12-5-13-14Z" fill="#a983c0" opacity=".45"/><path d="M32 12v42" fill="none" stroke="#3d4a44" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 8"/>',
    kaleido:
      '<g stroke="#fff" stroke-width="2"><g fill="#e0573f"><path d="M32 32 25 14l7-8 7 8Z"/><path d="M32 32 25 14l7-8 7 8Z" transform="rotate(120 32 32)"/><path d="M32 32 25 14l7-8 7 8Z" transform="rotate(240 32 32)"/></g><g fill="#58a7d8"><path d="M32 32 25 14l7-8 7 8Z" transform="rotate(60 32 32)"/><path d="M32 32 25 14l7-8 7 8Z" transform="rotate(180 32 32)"/><path d="M32 32 25 14l7-8 7 8Z" transform="rotate(300 32 32)"/></g></g><circle cx="32" cy="32" r="6" fill="#f6c453" stroke="#fff" stroke-width="2"/>',
    stylus: `<path d="m14 50 4-13L44 11a6 6 0 0 1 9 9L27 46Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="m14 50 4-13 9 9Z" fill="#f6c453" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="m39 16 9 9" stroke="#8a6fd1" stroke-width="5"/><path d="M8 57c8-5 12 4 20 0s12-3 16-1" fill="none" stroke="#8a6fd1" stroke-width="4.5" stroke-linecap="round"/>`,
    drive: `<path d="M6 41V30l6-2 6-11h19l8 11 9 3v10Z" fill="#e0573f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M17 28l4-7h6v7Zm14 0v-7h4l5 7Z" fill="#cfe8f5"/><circle cx="18" cy="42" r="6.5" fill="${INK}"/><circle cx="43" cy="42" r="6.5" fill="${INK}"/><circle cx="18" cy="42" r="2.5" fill="#fff"/><circle cx="43" cy="42" r="2.5" fill="#fff"/><path d="M8 56h42m-8-6 8 6-8 6" fill="none" stroke="#7fb868" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    mud: '<path d="M12 24h40l-5 32H17Z" fill="#7fa7cf" stroke="#3d4a44" stroke-width="3" stroke-linejoin="round"/><path d="M10 25c0-8 8-12 14-10 4-8 16-7 18 0 7-2 12 4 12 10 0 5-6 5-7 1 0 9-7 9-8 1-1 13-9 12-9 0-1 7-8 6-8 0-2 4-12 4-12-2Z" fill="#7a5230"/><circle cx="27" cy="21" r="2.5" fill="#a5774b"/><circle cx="39" cy="20" r="2" fill="#a5774b"/>',
    suds: '<rect x="7" y="29" width="50" height="26" rx="9" fill="#f7cd58" stroke="#d29e2a" stroke-width="3"/><g fill="#d9a835"><circle cx="19" cy="46" r="3.5"/><circle cx="46" cy="47" r="3"/><circle cx="33" cy="49" r="2.5"/></g><g fill="#fff" stroke="#8cc4e0" stroke-width="2.5"><circle cx="17" cy="28" r="9"/><circle cx="46" cy="27" r="8"/><circle cx="31" cy="22" r="12"/><circle cx="49" cy="11" r="4.5"/><circle cx="13" cy="11" r="3.5"/></g>',
    shower:
      '<path d="M52 8H38a8 8 0 0 0-8 8v3" fill="none" stroke="#7d8b95" stroke-width="6" stroke-linecap="round"/><path d="M12 32a18 14 0 0 1 36 0Z" fill="#b9c7d1" stroke="#3d4a44" stroke-width="3" stroke-linejoin="round"/><g stroke="#4aa3dc" stroke-width="5" stroke-linecap="round"><path d="m17 40-2 5m-2 7-1 3M30 40v5m0 7v4m13-16 2 5m2 7 1 3"/></g>',
    towel:
      '<path d="M14 9h30a6 6 0 0 1 6 6v36H20V15a6 6 0 0 0-6-6 6 6 0 0 0-6 6v24h12" fill="#e8845f" stroke="#3d4a44" stroke-width="3" stroke-linejoin="round"/><path d="M20 40h30M20 45h30" stroke="#fff" stroke-width="3"/><path d="m49 6 2.5 5.5L57 14l-5.5 2.5L49 22l-2.5-5.5L41 14l5.5-2.5Z" fill="#ffd95e" stroke="#fff" stroke-width="1.5"/>',
    sandbrush: `<path d="m41 6 15 14-20 21-14-14Z" fill="#e0573f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="m22 26 15 15-6 6-15-15Z" fill="#f6c453" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="m16 31 15 15c-6 8-14 12-25 12 4-5 2-9 4-14 1-5 3-9 6-13Z" fill="#fff1d0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="m12 53 9-9m-3 11 8-8" fill="none" stroke="#c9a777" stroke-width="2.5" stroke-linecap="round"/>`,
    fields1: `${sheet(8, 12, 48, 40)}<path d="M9.5 13.5H32v37H9.5Z" fill="#f6c453"/>`,
    fields2: `${sheet(8, 12, 48, 40)}<path d="M9.5 13.5H32V32H9.5Z" fill="#f6c453"/><path d="M32 32h22.5v18.5H32Z" fill="#7fb868"/><path d="M32 12v40M8 32h48" stroke="${INK}" stroke-width="3"/>`,
    fields3: `${sheet(8, 12, 48, 40)}<path d="M9.5 13.5h12.5v12H9.5ZM42 25.5h12.5v13H42Z" fill="#f6c453"/><path d="M22 25.5h20v13H22Z" fill="#7fb868"/><path d="M42 38.5h12.5v12H42ZM22 13.5h20v12H22Z" fill="#e98a78"/><path d="M22 12v40m20-40v40M8 25.5h48M8 38.5h48" stroke="${INK}" stroke-width="2.5"/>`,
  };
  window.Icons = (name, cls = "") =>
    pictures[name]
      ? `<svg class="icon picture ${cls}" viewBox="0 0 64 64" aria-hidden="true">${pictures[name]}</svg>`
      : `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.star}</svg>`;
})();
