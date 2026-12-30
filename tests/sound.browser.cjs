/* The sounds: they answer what the child does, never start on their own, stay
   quiet, fall silent, and parents can switch them off. */
const { chromium } = require("playwright");
const assert = require("./quiet-assert.cjs");
const base = process.env.APP_URL || "http://127.0.0.1:8000";
const pages = [
  "index",
  "free",
  "water",
  "coloring",
  "stickers",
  "puzzle",
  "find",
  "roads",
  "wash",
  "stars",
  "dig",
];
async function main() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
  });
  const errors = [];
  async function check(name, fn) {
    await fn();
    console.log("PASS", name);
  }
  // Notes every sound that is asked for, and listens at the loudspeaker.
  async function visit(name, context) {
    context ||= await browser.newContext({
      viewport: { width: 1280, height: 800 },
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
    await page.addInitScript(() => {
      window.heard = [];
      let sound;
      Object.defineProperty(window, "Sound", {
        get: () => sound,
        set(value) {
          sound = value;
          for (const key of ["play", "rub", "drive"]) {
            const original = value[key];
            value[key] = (...args) => {
              heard.push(key === "drive" ? "drive" : args[0]);
              original(...args);
            };
          }
        },
      });
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (to, ...rest) {
        if (to === this.context.destination) {
          window.ear = this.context.createAnalyser();
          ear.fftSize = 2048;
          connect.call(this, ear);
        }
        return connect.call(this, to, ...rest);
      };
    });
    await page.goto(`${base}/${name}.html`);
    // A canvas is 300 wide until its picture has arrived.
    await page.waitForFunction(() =>
      [...document.querySelectorAll("#art, #cover")].every(
        (canvas) => canvas.width !== 300,
      ),
    );
    await page.waitForTimeout(700);
    return page;
  }
  const heard = (page) => page.evaluate(() => [...new Set(heard)]);
  async function wait(page, name) {
    await page
      .waitForFunction((n) => heard.includes(n), name, { timeout: 10000 })
      .catch(async () =>
        assert.fail(`"${name}" was not heard, only ${await heard(page)}`),
      );
  }
  async function drag(page, selector, from, to) {
    const r = await page.locator(selector).first().boundingBox();
    const at = ([x, y]) => [r.x + r.width * x, r.y + r.height * y];
    await page.mouse.move(...at(from));
    await page.mouse.down();
    await page.mouse.move(...at(to), { steps: 8 });
    await page.mouse.up();
  }

  await Promise.all([
    check("No screen makes a sound on its own", () =>
      Promise.all(
        pages.map(async (name) => {
          const page = await visit(name);
          await page.waitForTimeout(800);
          assert.deepEqual(await heard(page), [], name);
          assert.equal(await page.evaluate(() => typeof ear), "undefined");
          await page.context().close();
        }),
      ),
    ),
    check("Painting, wiping and building answer with their own sound", () =>
      Promise.all([
        visit("free").then(async (page) => {
          await drag(page, "#paper", [0.3, 0.3], [0.6, 0.5]);
          await wait(page, "pencil");
          await page.locator('[data-brush="dino"]').click();
          await drag(page, "#paper", [0.3, 0.6], [0.7, 0.6]);
          await wait(page, "dino");
          await page.locator('[data-sound="back"]').first().click();
          await wait(page, "back");
          await page.context().close();
        }),
        visit("water").then(async (page) => {
          await drag(page, "#cover", [0.3, 0.3], [0.6, 0.5]);
          await wait(page, "sponge");
          await page.context().close();
        }),
        visit("coloring").then(async (page) => {
          await page.locator("#art").click({ position: { x: 12, y: 12 } });
          await wait(page, "drop");
          await page.context().close();
        }),
        visit("stickers").then(async (page) => {
          await page.locator(".sticker-piece").first().click();
          await wait(page, "stick");
          await drag(page, ".world-sticker", [0.5, 0.5], [1.4, 0.2]);
          await wait(page, "lift");
          await page.context().close();
        }),
        visit("puzzle").then(async (page) => {
          for (let i = 0; i < 4; i++) {
            const piece = page.locator(".puzzle-tray .puzzle-piece").first();
            const n = await piece.getAttribute("data-piece");
            await piece.click();
            await page.locator(`[data-slot="${n}"]`).click();
          }
          await wait(page, "snap");
          await wait(page, "done");
          // A finished puzzle that is opened again stays quiet.
          await page.waitForTimeout(300);
          await page.reload();
          await page.waitForSelector(".complete");
          assert.deepEqual(await heard(page), []);
          await page.context().close();
        }),
        visit("find").then(async (page) => {
          await page
            .locator(".seek-friend")
            .last()
            .evaluate((b) => b.click());
          await wait(page, "found");
          await page.context().close();
        }),
      ]),
    ),
    check("Road, car wash, stars and dig answer with their own sound", () =>
      Promise.all([
        visit("roads").then(async (page) => {
          const spots = await page.evaluate(() =>
            ["road-end", "road-goal"].map((id) => {
              const s = document.getElementById(id).style;
              return [parseFloat(s.left) / 100, parseFloat(s.top) / 100];
            }),
          );
          await drag(page, "#road-world", ...spots);
          for (const name of ["dirt", "drive", "done"]) await wait(page, name);
          await page.waitForTimeout(300);
          await page.reload();
          await page.waitForSelector("#road-world.arrived");
          await page.waitForTimeout(500);
          assert.deepEqual(await heard(page), [], "arrived earlier");
          await page.context().close();
        }),
        visit("wash").then(async (page) => {
          await drag(page, "#wash-world", [0.4, 0.5], [0.6, 0.7]);
          await wait(page, "suds");
          await page.getByRole("button", { name: "Dusche" }).click();
          await drag(page, "#wash-world", [0.4, 0.5], [0.6, 0.7]);
          await wait(page, "shower");
          await page.context().close();
        }),
        visit("stars").then(async (page) => {
          const [a, b] = await page.evaluate(() => {
            const s = document.getElementById("sky-picture").style;
            return StarPictures[0].stars
              .slice(0, 2)
              .map(([x, y]) => [
                (parseFloat(s.left) + x * parseFloat(s.width)) / 100,
                (parseFloat(s.top) + y * parseFloat(s.height)) / 100,
              ]);
          });
          await drag(page, "#sky", a, b);
          await wait(page, "star");
          await page.context().close();
        }),
        visit("dig").then(async (page) => {
          await drag(page, "#dig-world", [0.3, 0.7], [0.6, 0.8]);
          await wait(page, "sand");
          await page.context().close();
        }),
      ]),
    ),
    check("Every sound is heard, stays quiet and ends by itself", async () => {
      const list = await visit("coloring");
      const jobs = await list.evaluate(() => [
        ...Sound.names.map((n) => ["play", n]),
        ...Sound.rubs.map((n) => ["rub", n]),
        ["drive", 0.8],
      ]);
      await list.context().close();
      await Promise.all(
        Array.from({ length: 4 }, async () => {
          const page = await visit("coloring");
          await page.mouse.click(1275, 4);
          await page.waitForFunction(
            () => window.ear?.context.state === "running",
          );
          while (jobs.length) {
            const job = jobs.shift();
            const peak = (time, act) =>
              page.evaluate(
                async ([[kind, n], time, act]) => {
                  const wave = new Float32Array(2048),
                    end = performance.now() + time;
                  let most = 0;
                  if (act && kind === "play") Sound.play(n, 3);
                  while (performance.now() < end) {
                    if (act && kind !== "play")
                      kind === "rub" ? Sound.rub(n, 18) : Sound.drive(n);
                    await new Promise((done) => setTimeout(done, 14));
                    ear.getFloatTimeDomainData(wave);
                    for (const v of wave) most = Math.max(most, Math.abs(v));
                  }
                  return most;
                },
                [job, time, act],
              );
            const loud = await peak(350, true);
            assert.ok(loud > 0.01, `${job} is not heard (${loud})`);
            assert.ok(loud < 0.5, `${job} is too loud (${loud})`);
            await page.waitForTimeout(850);
            const after = await peak(60, false);
            assert.ok(after < 0.004, `${job} does not end (${after})`);
          }
          await page.context().close();
        }),
      );
    }),
    check("A screen left behind in fullscreen falls silent", async () => {
      const page = await visit("roads");
      await page.getByRole("button", { name: "Vollbild" }).click();
      await page.waitForFunction(() => !!document.fullscreenElement);
      const [from, to] = await page.evaluate(() =>
        ["road-end", "road-goal"].map((id) => {
          const s = document.getElementById(id).style;
          return [parseFloat(s.left) / 100, parseFloat(s.top) / 100];
        }),
      );
      await drag(page, "#road-world", from, to);
      await wait(page, "drive");
      await page.getByRole("link", { name: "Zum Spielzimmer" }).click();
      await page.waitForSelector("#tablet-play-frame");
      await page.waitForTimeout(400);
      const { most, driving } = await page.evaluate(async () => {
        const wave = new Float32Array(2048),
          before = heard.length;
        let most = 0;
        for (let i = 0; i < 30; i++) {
          await new Promise((done) => setTimeout(done, 14));
          ear.getFloatTimeDomainData(wave);
          for (const v of wave) most = Math.max(most, Math.abs(v));
        }
        return { most, driving: heard.length > before };
      });
      assert.ok(driving, "The car should still be on its way for this check");
      assert.ok(most < 0.004, `The car hums behind the home screen (${most})`);
      await page.context().close();
    }),
    check("Parents switch the sounds off, and it stays that way", async () => {
      const page = await visit("index");
      const press = async () => {
        await page.locator("#parents").click();
        const box = await page.locator(".parent-hold").boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.waitForTimeout(3150);
        await page.mouse.up();
      };
      // Another screen is open already and has made a sound.
      const open = await visit("coloring", page.context());
      await open.locator("#art").click({ position: { x: 12, y: 12 } });
      await open.waitForFunction(() => window.ear?.context.state === "running");
      await page.bringToFront();
      await press();
      const button = page.getByRole("button", { name: "Geräusche" });
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      await button.click();
      assert.equal(await button.getAttribute("aria-pressed"), "false");
      await open
        .waitForFunction(() => ear.context.state === "suspended", null, {
          timeout: 3000,
        })
        .catch(() => assert.fail("An open screen must fall silent as well"));
      assert.equal(await open.evaluate(() => Sound.on), false);
      await open.close();
      const other = await visit("coloring", page.context());
      // The draft is red there already, and red on red changes nothing.
      await other.getByRole("button", { name: "Blau", exact: true }).click();
      await other.locator("#art").click({ position: { x: 12, y: 12 } });
      await wait(other, "drop");
      await other.waitForTimeout(300);
      assert.equal(await other.evaluate(() => typeof ear), "undefined");
      await other.close();
      await button.click();
      assert.equal(await button.getAttribute("aria-pressed"), "true");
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
