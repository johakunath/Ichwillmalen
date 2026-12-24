/* Renders tools/art/sources/<set>/*.svg to art-work/<set>/<id>_v1.png (1536x1024). */
const { chromium } = require("playwright"),
  fs = require("node:fs"),
  path = require("node:path");
const root = path.resolve(__dirname, "../../.."),
  set = process.argv[2],
  from = path.join(root, "tools/art/sources", set),
  to = path.join(root, "art-work", set);
(async () => {
  fs.mkdirSync(to, { recursive: true });
  const browser = await chromium.launch();
  await Promise.all(
    fs.readdirSync(from).map(async (file) => {
      const page = await browser.newPage({
        viewport: { width: 1536, height: 1024 },
      });
      await page.setContent(
        "<style>body{margin:0}svg{display:block}</style>" +
          fs.readFileSync(path.join(from, file), "utf8"),
      );
      await page.screenshot({
        path: path.join(to, file.replace(".svg", "_v1.png")),
      });
    }),
  );
  await browser.close();
})();
