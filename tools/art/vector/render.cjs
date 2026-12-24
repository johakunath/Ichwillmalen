/* Renders tools/art/sources/<set>/*.svg to art-work/<set>/<id>_v1.png in the
   size of the SVG. What the drawing leaves empty stays transparent. */
const { chromium } = require("playwright"),
  fs = require("node:fs"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "../../.."),
  set = process.argv[2],
  from = path.join(root, "tools/art/sources", set),
  to = path.join(root, "art-work", set);
(async () => {
  fs.mkdirSync(to, { recursive: true });
  const browser = await chromium.launch();
  await Promise.all(
    fs.readdirSync(from).map(async (file) => {
      const svg = fs.readFileSync(path.join(from, file), "utf8"),
        [, width, height] = svg.match(/width="(\d+)" height="(\d+)"/);
      const page = await browser.newPage({
        viewport: { width: +width, height: +height },
      });
      // A scene shows sticker files, so it is opened from the disk.
      if (svg.includes("<image"))
        await page.goto(pathToFileURL(path.join(from, file)).href);
      else
        await page.setContent(
          "<style>body{margin:0}svg{display:block}</style>" + svg,
        );
      await page.screenshot({
        path: path.join(to, file.replace(".svg", "_v1.png")),
        omitBackground: true,
      });
    }),
  );
  await browser.close();
})();
