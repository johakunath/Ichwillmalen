/* Ich will malen — shared color theme.
   `palette` for drawing (Malatelier, Zauberspuren), `strong` for filling
   whole areas (Bunte Bilder), plus the app-wide "done" green.
   Keep in sync with the CSS tokens in styles.css (--ok). */
window.THEME = {
  palette: [
    "#354B45",
    "#DD685E",
    "#ED9B55",
    "#F2CB5C",
    "#89B779",
    "#559B8D",
    "#7CB9CC",
    "#6689C0",
    "#AA8ABD",
    "#DEA3B7",
    "#B88C66",
    "#FFFFFF",
  ],
  names: [
    "Dunkelgrün",
    "Rot",
    "Orange",
    "Gelb",
    "Hellgrün",
    "Grün",
    "Hellblau",
    "Blau",
    "Lila",
    "Rosa",
    "Braun",
    "Weiß",
  ],
  // Bunte Bilder: strong colours (owner's choice, 2026-12-22). A fire engine is
  // really red, a digger really yellow, a tyre really dark.
  strong: [
    ["#E3231B", "Rot"],
    ["#FF8A00", "Orange"],
    ["#FFD500", "Gelb"],
    ["#F6C296", "Sand"],
    ["#7ACB2A", "Hellgrün"],
    ["#12913F", "Grün"],
    ["#38B8F2", "Hellblau"],
    ["#1A5CDB", "Blau"],
    ["#FF72B4", "Rosa"],
    ["#8A35CC", "Lila"],
    ["#93501F", "Braun"],
    ["#3A3F4B", "Dunkelgrau"],
    ["#B4BCC6", "Hellgrau"],
    ["#FFFFFF", "Weiß"],
  ],
  ok: "#6F9F7A",
};
