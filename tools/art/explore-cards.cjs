/* Home cards of the pen activities (templates/cards/roads|wash|stars|dig.webp),
   2 : 1: plays each one for a moment and keeps what is on the screen. The local server
   must run (`npm start`). Names of cards as arguments make only those.
   Afterwards `npm run versions`. */
const { chromium } = require("playwright");
const fs = require("node:fs"),
  path = require("node:path");
const base = process.env.APP_URL || "http://127.0.0.1:8000";
const out = path.resolve(__dirname, "../../templates/cards");
// `top`: where the 2 : 1 piece of the 3 : 2 scene begins, as a share of it.
const cards = {
  roads: {
    size: [1536, 1024],
    top: 0.2,
    async play(draw, page) {
      await draw([
        [330, 800],
        [520, 910],
        [760, 760],
        [900, 560],
        [1010, 640],
        [1160, 640],
      ]);
      await page.waitForTimeout(1500);
    },
  },
  wash: {
    size: [1200, 800],
    top: 0.2,
    async play(draw, page) {
      await page.getByRole("button", { name: "Der Nächste, bitte" }).click();
      await page.waitForTimeout(1300);
      const rows = (from, to) =>
        Array.from({ length: 12 }, (_, i) => [
          i % 2 ? from : to,
          200 + Math.floor(i / 2) * 95,
        ]);
      await draw(rows(660, 940));
      await page.mouse.move(5, 5);
      await page.waitForTimeout(700);
    },
  },
  stars: {
    size: [1200, 800],
    top: 0.06,
    async play(draw, page) {
      await page.getByRole("button", { name: "Nächste Seite" }).click();
      await page.waitForTimeout(600);
      const stars = await page.evaluate(() => {
        const s = document.getElementById("sky-picture").style;
        return StarPictures[1].stars.map(([x, y]) => [
          (parseFloat(s.left) + x * parseFloat(s.width)) * 12,
          (parseFloat(s.top) + y * parseFloat(s.height)) * 8,
        ]);
      });
      await draw([...stars, stars[0]]);
      await page.waitForTimeout(2200);
    },
  },
  dig: {
    size: [1200, 800],
    top: 0.04,
    // Two bones are in, two lie free, and the brush is at work on the ribs.
    async play(draw, page) {
      await page.evaluate(() => {
        const sand = document.createElement("canvas");
        sand.width = 300;
        sand.height = 200;
        sand.getContext("2d").fillRect(0, 0, 300, 200);
        const at = (state, x, y, turn) => ({ state, x, y, turn });
        return StudioStore.draft("dig", {
          dino: "trex",
          bones: {
            skull: at("in", 900, 700, 0),
            tail: at("in", 900, 700, 0),
            "leg-near": at("buried", 270, 535, 64),
            ribs: at("buried", 640, 540, 14),
            "leg-far": at("buried", 960, 535, -70),
            arm: at("buried", 1100, 720, 0),
          },
          sand: sand.toDataURL(),
        });
      });
      await page.reload();
      await page.waitForSelector('.scene[data-ready="true"]');
      await page.waitForTimeout(700);
      const rows = (x, y) =>
        Array.from({ length: 6 }, (_, i) => [
          x + (i % 2 ? 105 : -105),
          y - 70 + i * 28,
        ]);
      await draw(rows(270, 535));
      await draw(rows(640, 540).slice(0, 5));
      await page.waitForTimeout(900);
    },
  },
};
const wanted = process.argv.slice(2);
const chosen = Object.entries(cards).filter(
  ([key]) => !wanted.length || wanted.includes(key),
);
(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
  });
  await Promise.all(
    chosen.map(async ([key, { size, top, play }]) => {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      await page.goto(`${base}/${key}.html`);
      await page.waitForSelector('.scene[data-ready="true"]');
      await page.waitForTimeout(900);
      const box = await page.locator(".scene").boundingBox();
      const at = ([x, y]) => [
        box.x + (x / size[0]) * box.width,
        box.y + (y / size[1]) * box.height,
      ];
      await play(async (points) => {
        await page.mouse.move(...at(points[0]));
        await page.mouse.down();
        for (const p of points.slice(1))
          await page.mouse.move(...at(p), { steps: 12 });
        await page.mouse.up();
      }, page);
      const shot = await page.screenshot({
        clip: {
          x: box.x,
          y: box.y + box.height * top,
          width: box.width,
          height: box.width / 2,
        },
      });
      const webp = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = "data:image/png;base64," + data;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = 900;
        canvas.height = 450;
        canvas.getContext("2d").drawImage(image, 0, 0, 900, 450);
        return canvas.toDataURL("image/webp", 0.86).split(",")[1];
      }, shot.toString("base64"));
      fs.writeFileSync(
        path.join(out, key + ".webp"),
        Buffer.from(webp, "base64"),
      );
      await context.close();
    }),
  );
  await browser.close();
  console.log("CARDS: " + chosen.map(([key]) => key).join(", "));
})();
