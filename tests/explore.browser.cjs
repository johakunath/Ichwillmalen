/* The pen activities: Straßenmaler, Waschanlage, Sternbilder-Buch and
   Dino-Ausgrabung. Only the pen draws, a finger never leaves a mark, and each one has an ending that
   stays until the child chooses what comes next. */
const { chromium } = require("playwright");
const assert = require("./quiet-assert.cjs");
const base = process.env.APP_URL || "http://127.0.0.1:8000";
const sizes = {
  roads: [1536, 1024],
  wash: [1200, 800],
  stars: [1200, 800],
  dig: [1200, 800],
};
async function main() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
  });
  const errors = [];
  async function check(name, fn) {
    await fn();
    console.log("PASS", name);
  }
  async function open(name) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      hasTouch: true,
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
    await page.goto(`${base}/${name}.html`);
    await ready(page);
    return page;
  }
  const ready = (page) =>
    page.waitForSelector('.scene[data-ready="true"]', { timeout: 10000 });
  const button = (page, name) =>
    page.getByRole("button", { name, exact: true });
  // Draws through points given in the picture's own size.
  async function draw(page, name, points, steps = 12) {
    // A new page or place slides in: measure it once it lies still.
    await page
      .locator(".scene")
      .evaluate((n) => Promise.all(n.getAnimations().map((a) => a.finished)));
    const box = await page.locator(".scene").boundingBox(),
      [w, h] = sizes[name],
      at = ([x, y]) => [
        box.x + (x / w) * box.width,
        box.y + (y / h) * box.height,
      ];
    await page.mouse.move(...at(points[0]));
    await page.mouse.down();
    for (const p of points.slice(1)) await page.mouse.move(...at(p), { steps });
    await page.mouse.up();
  }
  const pixels = (page, selector) =>
    page.locator(selector).evaluate((c) => c.toDataURL());
  // Start and goal of the road, in the size of the scene.
  const spots = (page) =>
    page.evaluate(() =>
      ["road-end", "road-goal"].map((id) => {
        const s = document.getElementById(id).style;
        return [parseFloat(s.left) * 15.36, parseFloat(s.top) * 10.24];
      }),
    );
  const carX = (page) =>
    page
      .locator("#road-car")
      .evaluate((n) => n.getBoundingClientRect().x + n.offsetWidth / 2);

  // Every check has a page of its own, so they run side by side.
  await Promise.all([
    check("A finger leaves no mark and is shown a pen", () =>
      Promise.all(
        [
          ["roads", "#road-paper"],
          ["wash", "#wash-foam"],
          ["stars", "#sky-paper"],
          ["dig", "#dig-sand"],
        ].map(async ([name, canvas]) => {
          const page = await open(name);
          const before = await pixels(page, canvas);
          const box = await page.locator(".scene").boundingBox();
          await page.touchscreen.tap(
            box.x + box.width * 0.5,
            box.y + box.height * 0.5,
          );
          assert.equal(await page.locator(".pen-hint").count(), 1, name);
          assert.equal(await pixels(page, canvas), before, name);
          await page.waitForSelector(".pen-hint", { state: "detached" });
          await page.context().close();
        }),
      ),
    ),
    check(
      "Straßenmaler: a road in two goes, undo, arrival and a new drive",
      async () => {
        const page = await open("roads");
        const [start, goal] = await spots(page);
        const empty = await pixels(page, "#road-paper");
        // Far away from the car nothing starts.
        await draw(page, "roads", [goal, [goal[0] - 200, goal[1] + 60]]);
        assert.equal(await pixels(page, "#road-paper"), empty);
        const parked = await carX(page);
        await draw(page, "roads", [start, [start[0] + 320, start[1] + 60]]);
        await page.waitForFunction(
          (x) =>
            document.querySelector("#road-car").getBoundingClientRect().x > x,
          parked + 60,
          { timeout: 6000 },
        );
        await button(page, "Letztes Stück Straße weg").click();
        assert.equal(await pixels(page, "#road-paper"), empty);
        await page.waitForFunction(
          (x) => {
            const car = document.querySelector("#road-car");
            const r = car.getBoundingClientRect();
            return Math.abs(r.x + car.offsetWidth / 2 - x) < 14;
          },
          parked,
          { timeout: 6000 },
        );
        await draw(page, "roads", [start, [start[0] + 320, start[1] + 60]]);
        const [next] = await spots(page);
        await draw(page, "roads", [next, [900, 620], goal]);
        await page.waitForSelector("#road-world.arrived", { timeout: 12000 });
        await page.locator("[data-mascot]").waitFor({ timeout: 3000 });
        assert.ok(
          (await page.locator("[data-who]").getAttribute("src")).includes(
            "dino-baby",
          ),
          "The egg hatches when the car arrives",
        );
        // The ending stays; the pen cannot spoil it.
        const road = await pixels(page, "#road-paper");
        await draw(page, "roads", [
          [700, 900],
          [900, 900],
        ]);
        assert.equal(await pixels(page, "#road-paper"), road);
        await button(page, "Nochmal fahren").click();
        assert.equal(await page.locator("#road-world.arrived").count(), 0);
        await page.waitForSelector("#road-world.arrived", { timeout: 12000 });
        await button(page, "Bild in Meine Bilder speichern").click();
        await page.waitForFunction(
          async () => (await StudioStore.list()).length === 1,
        );
        // Another place and back: the road is still there, also after a reload.
        await button(page, "Nächster Ort").click();
        assert.notEqual(await pixels(page, "#road-paper"), road);
        await button(page, "Ein anderer Ort").click();
        await button(page, "Dino-Wiese").click();
        assert.equal(await pixels(page, "#road-paper"), road);
        await page.waitForTimeout(200);
        await page.reload();
        await ready(page);
        assert.equal(await pixels(page, "#road-paper"), road);
        assert.equal(await page.locator("#road-world.arrived").count(), 1);
        // A new road, and the old one back.
        await button(page, "Neue Straße").click();
        assert.equal(await pixels(page, "#road-paper"), empty);
        await button(page, "Letztes Stück Straße weg").click();
        assert.equal(await pixels(page, "#road-paper"), road);
        await page.context().close();
      },
    ),
    check("A finger on a button ends the stroke of the pen, and keeps it", () =>
      Promise.all(
        [
          ["roads", "Nächster Ort"],
          ["wash", "Der Nächste, bitte"],
          ["stars", "Nächste Seite"],
          ["dig", "Neue Ausgrabung"],
        ].map(async ([name, next]) => {
          const page = await open(name);
          const problems = [];
          page.on("pageerror", (e) => problems.push(e.message));
          const box = await page.locator(".scene").boundingBox();
          const from =
            name === "roads"
              ? (await spots(page))[0].map((v, i) => v / sizes.roads[i])
              : [0.4, 0.4];
          const go = (dx) =>
            page.mouse.move(
              box.x + (from[0] + dx) * box.width,
              box.y + from[1] * box.height,
              { steps: 4 },
            );
          await go(0);
          await page.mouse.down();
          await go(0.2);
          const target = await button(page, next).boundingBox();
          await page.touchscreen.tap(
            target.x + target.width / 2,
            target.y + target.height / 2,
          );
          await go(0.3);
          await page.mouse.up();
          await ready(page);
          assert.deepEqual(problems, [], name);
          if (name === "roads") {
            const drawn = () =>
              page.evaluate(
                async () => (await StudioStore.getDraft("roads"))?.drawn,
              );
            await page.waitForFunction(
              async () =>
                (await StudioStore.getDraft("roads"))?.scene === "strasse",
            );
            const kept = await drawn();
            assert.equal(kept.lichtung.length, 1, "The road is kept");
            assert.equal((kept.strasse || []).length, 0, "Nothing spills over");
          }
          await page.context().close();
        }),
      ),
    ),
    check("Straßenmaler: every place can be finished", async () => {
      const page = await open("roads");
      const seen = new Set();
      for (let i = 0; i < 6; i++) {
        seen.add(await page.locator("#road-ground").getAttribute("src"));
        const [start, goal] = await spots(page);
        await draw(page, "roads", [start, goal], 8);
        await page.waitForSelector("#road-world.arrived", { timeout: 12000 });
        await button(page, "Nächster Ort").click();
      }
      assert.equal(seen.size, 6);
      await page.context().close();
    }),
    check("Waschanlage: mud, foam, water, towel, and dirty again", async () => {
      const page = await open("wash");
      const over = async (name) => {
        await button(page, name).click();
        for (const shift of [0, 22])
          await draw(
            page,
            "wash",
            Array.from({ length: 26 }, (_, i) => [
              i % 4 === 0 || i % 4 === 3 ? 190 + shift : 1010 + shift,
              170 + Math.floor(i / 2) * 47 + shift,
            ]),
            4,
          );
      };
      const ink = (selector) =>
        page.locator(selector).evaluate((c) => {
          const d = c
            .getContext("2d")
            .getImageData(0, 0, c.width, c.height).data;
          let n = 0;
          for (let i = 3; i < d.length; i += 4) if (d[i] > 70) n++;
          return n / (d.length / 4);
        });
      const muddy = await ink("#wash-mud");
      assert.ok(muddy > 0.05, "It arrives dirty");
      await over("Schwamm mit Schaum");
      assert.ok((await ink("#wash-mud")) < muddy * 0.1, "Foam takes the mud");
      assert.ok((await ink("#wash-foam")) > 0.05);
      assert.equal(await page.locator("#wash-world.clean").count(), 0);
      await over("Dusche");
      assert.ok((await ink("#wash-foam")) < 0.01, "Water takes the foam");
      assert.ok((await ink("#wash-wet")) > 0.005, "It is wet now");
      await over("Handtuch");
      await page.waitForSelector("#wash-world.clean", { timeout: 3000 });
      for (const layer of ["#wash-mud", "#wash-foam", "#wash-wet"])
        assert.equal(await ink(layer), 0, layer);
      // It stays until the child does something, for instance with the bucket.
      await button(page, "Matsch").click();
      await draw(page, "wash", [
        [500, 500],
        [760, 520],
      ]);
      assert.ok((await ink("#wash-mud")) > 0.002);
      assert.equal(await page.locator("#wash-world.clean").count(), 0);
      const guest = await page.locator("#wash-picture").getAttribute("src");
      await button(page, "Der Nächste, bitte").click();
      await ready(page);
      assert.notEqual(
        await page.locator("#wash-picture").getAttribute("src"),
        guest,
      );
      await page.context().close();
    }),
    check(
      "Sternbilder-Buch: every page can be joined and lights up",
      async () => {
        const page = await open("stars");
        const places = () =>
          page.evaluate(() => {
            const img = document.getElementById("sky-picture"),
              s = img.style;
            return StarPictures.find((p) => img.src.endsWith(p.file)).stars.map(
              ([x, y]) => [
                (parseFloat(s.left) + x * parseFloat(s.width)) * 12,
                (parseFloat(s.top) + y * parseFloat(s.height)) * 8,
              ],
            );
          });
        const found = () => page.locator("#sky.found").count();
        const count = await page.evaluate(() => StarPictures.length);
        assert.equal(count, 17);
        for (let i = 0; i < count; i++) {
          const stars = await places();
          assert.equal(await found(), 0);
          if (i === 0) {
            // A line into the dark joins nothing and fades.
            const before = await pixels(page, "#sky-paper");
            await draw(page, "stars", [stars[0], [960, 84]]);
            await page.waitForFunction(
              (before) =>
                document.getElementById("sky-paper").toDataURL() === before,
              before,
              { timeout: 6000 },
            );
          }
          // Backwards on every other page, in two goes, and never exact.
          const way = i % 2 ? [...stars].reverse() : stars,
            round = [...way, way[0]].map(([x, y], n) => [
              x + (n % 3) * 9 - 9,
              y + (n % 2) * 12 - 6,
            ]),
            half = Math.floor(round.length / 2);
          await draw(page, "stars", round.slice(0, half + 1), 4);
          assert.equal(await found(), 0);
          await draw(page, "stars", round.slice(half), 4);
          assert.equal(await found(), 1, `page ${i + 1} lights up`);
          if (i < count - 1) await button(page, "Nächste Seite").click();
        }
        // The lit page is still lit after a visit elsewhere, and can be repeated.
        await page.waitForTimeout(200);
        await page.reload();
        await ready(page);
        assert.equal(await found(), 1);
        await button(page, "Diese Seite nochmal").click();
        assert.equal(await found(), 0);
        await page.context().close();
      },
    ),
    check("Dino-Ausgrabung: brush, carry, wake up, lights out", async () => {
      const page = await open("dig");
      const bones = () =>
        page.evaluate(async () => (await StudioStore.getDraft("dig")).bones);
      const state = (key, wanted) =>
        page.waitForFunction(
          async ([key, wanted]) =>
            (await StudioStore.getDraft("dig")).bones[key].state === wanted,
          [key, wanted],
          { timeout: 4000 },
        );
      const free = async (key) => {
        const { x, y } = (await bones())[key];
        await draw(
          page,
          "dig",
          Array.from({ length: 8 }, (_, i) => [
            x + (i % 2 ? 110 : -110),
            Math.max(445, y - 95 + i * 27),
          ]),
          8,
        );
        await state(key, "loose");
      };
      // Where a piece of the bone is now, and the way from there to its place.
      const ways = (key) =>
        page.evaluate((key) => {
          const middle = (n) => {
            const r = n.getBoundingClientRect(),
              s = document.querySelector(".scene").getBoundingClientRect();
            return [
              ((r.x + r.width / 2 - s.x) / s.width) * 1200,
              ((r.y + r.height / 2 - s.y) / s.height) * 800,
            ];
          };
          const part = "circle, rect, path:not([fill=none])";
          return {
            grip: middle(
              document
                .querySelector(`#dig-loose [data-bone="${key}"]`)
                .querySelector(part),
            ),
            slot: DigDinos.trex.bones.find((b) => b.key === key).middle,
            box: (() => {
              const s = document.getElementById("dig-dino").style;
              return ["left", "top", "width"].map((k) => parseFloat(s[k]));
            })(),
          };
        }, key);
      const carry = async (key, dx = 0, dy = 0) => {
        await page.waitForTimeout(650);
        const { grip, slot, box } = await ways(key),
          scale = (box[2] * 12) / 512,
          from = (await bones())[key];
        const to = [
          box[0] * 12 + slot[0] * scale + dx,
          box[1] * 8 + slot[1] * scale + dy,
        ];
        await draw(page, "dig", [
          grip,
          [grip[0] + to[0] - from.x, grip[1] + to[1] - from.y],
        ]);
      };
      // Brushing the meadow does nothing.
      const full = await pixels(page, "#dig-sand");
      await draw(page, "dig", [
        [300, 200],
        [420, 380],
      ]);
      assert.equal(await pixels(page, "#dig-sand"), full);
      // Opened again untouched, the pen still shows where to begin.
      await page.reload();
      await ready(page);
      assert.ok(await page.locator("#dig-pen").isVisible());
      const keys = Object.keys(await bones());
      assert.equal(keys.length, 6);
      const [first, ...others] = keys;
      await free(first);
      // Far from its place it goes back, near it it snaps in.
      const lay = (await bones())[first];
      await carry(first, 330, 60);
      await page.waitForTimeout(450);
      assert.deepEqual((await bones())[first], lay);
      await carry(first, 40, -30);
      await state(first, "in");
      // A dig that has begun survives a visit elsewhere and one wrong tap.
      await page.reload();
      await ready(page);
      assert.equal((await bones())[first].state, "in");
      assert.equal(await page.locator("#dig-skeleton .in").count(), 1);
      assert.notEqual(await pixels(page, "#dig-sand"), full);
      await button(page, "Neue Ausgrabung").click();
      await page
        .getByRole("button", { name: "Weitergraben", exact: true })
        .click();
      assert.equal((await bones())[first].state, "in");
      for (const key of others) {
        await free(key);
        await carry(key);
        await state(key, "in");
      }
      await page.waitForSelector("#dig-world.awake", { timeout: 3000 });
      await page.waitForSelector("#dig-world.over", { timeout: 15000 });
      // The end stays, also when it is opened again.
      const end = await pixels(page, "#dig-sand");
      await draw(page, "dig", [
        [300, 600],
        [700, 700],
      ]);
      assert.equal(await pixels(page, "#dig-sand"), end);
      await page.reload();
      await ready(page);
      assert.equal(await page.locator("#dig-world.over").count(), 1);
      await button(page, "Neue Ausgrabung").click();
      assert.equal(await page.locator("#dig-world.over").count(), 0);
      assert.ok(
        Object.values(await bones()).every((b) => b.state === "buried"),
      );
      await page.context().close();
    }),
    check("Dino-Ausgrabung: a new dig in the middle of the walk", async () => {
      const page = await open("dig");
      await page.evaluate(async () => {
        const saved = await StudioStore.getDraft("dig");
        for (const b of Object.values(saved.bones)) b.state = "in";
        saved.bones.skull = { state: "loose", x: 600, y: 620, turn: 0 };
        await StudioStore.draft("dig", saved);
      });
      await page.reload();
      await ready(page);
      const target = await page.evaluate(() => {
        const s = document.getElementById("dig-dino").style,
          scale = (parseFloat(s.width) * 12) / 512;
        return [
          parseFloat(s.left) * 12 + 110 * scale,
          parseFloat(s.top) * 8 + 88 * scale,
        ];
      });
      await draw(page, "dig", [[600, 620], target]);
      await page.waitForSelector("#dig-world.open", { timeout: 5000 });
      await page.waitForTimeout(900);
      await button(page, "Neue Ausgrabung").click();
      await page.waitForTimeout(5500);
      assert.equal(
        await page.locator("#dig-world").getAttribute("class"),
        "scene",
      );
      assert.equal(await page.locator("#dig-steps > *").count(), 0);
      const still = await page
        .locator("#dig-dino")
        .evaluate((n) => getComputedStyle(n).transform);
      assert.equal(still, "none");
      await page.context().close();
    }),
  ]);
  assert.deepEqual(errors, []);
  await browser.close();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
