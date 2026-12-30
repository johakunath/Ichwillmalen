/* The fixed tool rail on the left: nothing to touch lies elsewhere, nothing is
   cut off, and the tools that only exist in the rail do what they show. */
const { chromium } = require("playwright");
const assert = require("./quiet-assert.cjs");
const base = process.env.APP_URL || "http://127.0.0.1:8000";
const modes = [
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
const sizes = [
  [1280, 800],
  [1024, 768],
  [768, 1024],
  [1280, 640],
];
// Things in the picture itself that a child touches there.
const content =
  ".world-sticker,.puzzle-piece,.puzzle-slot,.seek-hide,.seek-friend";
async function main() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
  });
  async function check(name, fn) {
    await fn();
    console.log("PASS", name);
  }
  async function open(name, width = 1280, height = 800) {
    const context = await browser.newContext({
      viewport: { width, height },
      serviceWorkers: "block",
    });
    const page = await context.newPage();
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
  const button = (page, name) =>
    page.getByRole("button", { name, exact: true });
  const albumSize = (page) =>
    page.evaluate(async () => (await StudioStore.list()).length);

  await check("Every tool sits in the rail on the left, complete", () =>
    Promise.all(
      modes.map(async (mode) => {
        const page = await open(mode);
        for (const [width, height] of sizes) {
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(250);
          const at = `${mode} at ${width}x${height}`;
          const found = await page.evaluate((content) => {
            const seen = [...document.querySelectorAll("button,a[href]")]
              .filter((el) => el.checkVisibility() && !el.closest(content))
              .map((el) => ({
                name: el.getAttribute("aria-label") || el.className,
                inRail: !!el.closest(".rail"),
                scrolls: !!el.closest(".sticker-pieces"),
                box: el.getBoundingClientRect().toJSON(),
              }));
            const rail = document.querySelector(".rail");
            return {
              seen,
              rail: rail.getBoundingClientRect().toJSON(),
              full: rail.scrollHeight - rail.clientHeight,
              main: document.querySelector("main").getBoundingClientRect().x,
            };
          }, content);
          const { seen, rail, full, main } = found;
          assert.ok(seen.length >= 4, at);
          assert.equal(rail.x, 0, at);
          assert.equal(Math.round(rail.height), height, at);
          assert.ok(main >= rail.right, at + ": the picture is beside it");
          assert.ok(full <= 0, at + ": the rail must not need scrolling");
          for (const { name, inRail, scrolls, box } of seen) {
            assert.ok(inRail, `${at}: ${name} lies outside the rail`);
            assert.ok(
              box.x >= -1 && box.right <= rail.right + 1,
              `${at}: ${name} is cut off at the side`,
            );
            if (!scrolls)
              assert.ok(
                box.y >= -1 && box.bottom <= height + 1,
                `${at}: ${name} is cut off`,
              );
          }
        }
        await page.context().close();
      }),
    ),
  );
  await check("The picture gets the room beside the rail", () =>
    Promise.all(
      Object.entries({
        water: ["#water-paper", 0.85],
        find: ["#find-world", 0.85],
        coloring: ["#art", 0.72],
        stickers: ["#sticker-world", 0.62],
        puzzle: ["#puzzle-board", 0.5],
        roads: ["#road-world", 0.72],
        wash: ["#wash-world", 0.8],
        stars: ["#sky", 0.8],
        dig: ["#dig-world", 0.8],
      }).map(async ([mode, [selector, share]]) => {
        const page = await open(mode);
        const box = await page.locator(selector).boundingBox();
        const part = (box.width * box.height) / (1280 * 800);
        assert.ok(part >= share, `${mode} uses only ${part.toFixed(2)}`);
        await page.context().close();
      }),
    ),
  );
  await check("A finished puzzle shows the whole picture in full", async () => {
    const page = await open("puzzle");
    for (const id of await page
      .locator(".puzzle-tray .puzzle-piece")
      .evaluateAll((nodes) => nodes.map((n) => n.dataset.piece))) {
      await page.locator(`[data-piece="${id}"]`).click();
      await page.locator(`[data-slot="${id}"]`).click();
    }
    const pieces = await page.locator(".placed").evaluateAll((nodes) =>
      nodes.map((n) => {
        const style = getComputedStyle(n);
        return [style.opacity, style.outlineStyle];
      }),
    );
    assert.equal(pieces.length, 4);
    for (const [opacity, outline] of pieces) {
      assert.equal(opacity, "1");
      assert.equal(outline, "none");
    }
    // The ending leaves nothing to press outside the rail, on any screen.
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(700);
      const end = await page.evaluate(() => {
        const rail = document.querySelector(".rail"),
          shown = (n) => n.getClientRects().length && !n.disabled;
        return {
          outside: [...document.querySelectorAll("button, a")]
            .filter((n) => shown(n) && !rail.contains(n))
            .map((n) => n.getAttribute("aria-label")),
          tooLong: rail.scrollHeight - rail.clientHeight,
          again: document.querySelector(".puzzle-again").getBoundingClientRect()
            .right,
          rail: rail.getBoundingClientRect().right,
        };
      });
      assert.deepEqual(end.outside, [], `${width}x${height}`);
      assert.ok(end.tooLong <= 0, `${width}x${height}: the rail scrolls`);
      assert.ok(end.again <= end.rail + 1, `${width}x${height}: cut off`);
    }
    await button(page, "Dieses Puzzle nochmal").click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator(".puzzle-tray .puzzle-piece").count(), 4);
    await page.context().close();
  });
  await check("Stickers: copy, remove and a fresh world", async () => {
    const page = await open("stickers");
    assert.ok(await button(page, "Leere Klebewelt").isDisabled());
    assert.ok(await button(page, "Sticker größer").isDisabled());
    await button(page, "T-Rex hinzufügen").click();
    await button(page, "Noch so einen Sticker").click();
    assert.equal(await page.locator(".world-sticker").count(), 2);
    await button(page, "Diesen Sticker entfernen").click();
    assert.equal(await page.locator(".world-sticker").count(), 1);
    await button(page, "Leere Klebewelt").click();
    await button(page, "Weiterspielen").click();
    assert.equal(await page.locator(".world-sticker").count(), 1);
    await button(page, "Leere Klebewelt").click();
    await button(page, "Neu anfangen").click();
    await page.waitForFunction(() => !document.querySelector(".world-sticker"));
    // Nothing is lost: the full world hangs in the album, and undo works.
    assert.equal(await albumSize(page), 1);
    await button(page, "Letzte Änderung zurücknehmen").click();
    assert.equal(await page.locator(".world-sticker").count(), 1);
    await page.context().close();
  });
  await check("Another colouring page keeps the coloured one", async () => {
    const page = await open("coloring");
    assert.ok(await button(page, "Bild neu ausmalen").isDisabled());
    await page.locator("#art").click({ position: { x: 20, y: 20 } });
    assert.ok(await button(page, "Bild neu ausmalen").isEnabled());
    await button(page, "Ein anderes Bild").click();
    const all = await page.locator(".pcard").count();
    await button(page, "Viele Details").click();
    const detailed = await page.locator(".pcard").count();
    assert.ok(detailed > 0 && detailed < all);
    await button(page, "Viele Details").click();
    assert.equal(await page.locator(".pcard").count(), all);
    await page.locator(".pcard").nth(2).click();
    await page.waitForFunction(
      async () => (await StudioStore.list()).length === 1,
    );
    // An untouched page is not worth a place in the album.
    await page.waitForTimeout(400);
    await button(page, "Ein anderes Bild").click();
    await page.locator(".pcard").nth(4).click();
    await page.waitForTimeout(600);
    assert.equal(await albumSize(page), 1);
    await page.context().close();
  });
  await check("A resting hand leaves no trace beside the pen", async () => {
    const page = await open("water");
    const covered = () =>
      page.$eval("#cover", (c) => {
        const d = c
          .getContext("2d")
          .getImageData(c.width * 0.8, c.height * 0.8, 1, 1).data;
        return d[3] > 200;
      });
    const send = (type, id, kind, x, y, width = 1) =>
      page.$eval(
        "#cover",
        (c, [type, id, kind, x, y, width]) => {
          c.setPointerCapture = () => {};
          const r = c.getBoundingClientRect();
          c.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              pointerId: id,
              pointerType: kind,
              clientX: r.x + r.width * x,
              clientY: r.y + r.height * y,
              width,
              height: width,
            }),
          );
        },
        [type, id, kind, x, y, width],
      );
    // The heel of the hand is a very wide touch.
    await send("pointerdown", 1, "touch", 0.8, 0.8, 120);
    assert.ok(await covered(), "a wide touch must not wipe");
    // A finger-sized touch wipes, but the pen that follows takes it back.
    await send("pointerdown", 2, "touch", 0.8, 0.8, 20);
    assert.ok(!(await covered()), "a finger wipes");
    await send("pointerdown", 3, "pen", 0.3, 0.3);
    assert.ok(await covered(), "the pen takes the hand's wipe back");
    await send("pointerup", 3, "pen", 0.3, 0.3);
    await send("pointerdown", 4, "touch", 0.8, 0.8, 20);
    assert.ok(await covered(), "touches right after the pen are the hand");
    await page.waitForTimeout(800);
    await send("pointerdown", 5, "touch", 0.8, 0.8, 20);
    assert.ok(!(await covered()), "later the finger wipes again");
    await page.context().close();
  });
  await browser.close();
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
