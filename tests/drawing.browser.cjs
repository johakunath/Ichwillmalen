const assert = require("./quiet-assert.cjs");
const { chromium } = require("playwright");
const fs = require("node:fs");
const base = process.env.APP_URL || "http://127.0.0.1:8000";
async function main() {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.BROWSER_CHANNEL
      ? { channel: process.env.BROWSER_CHANNEL }
      : {}),
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    hasTouch: true,
    serviceWorkers: "block",
  });
  const page = await context.newPage(),
    errors = [],
    passed = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const check = async (name, run) => {
    await run();
    passed.push(name);
    console.log("PASS", name);
  };
  const paper = (scope) => scope.locator('#paper[data-ready="true"]');
  const pixels = (scope) => paper(scope).evaluate((c) => c.toDataURL());
  try {
    await page.goto(base + "/free.html");
    await paper(page).waitFor();
    await check(
      "Tablet canvas fills at least 80% of the screen with every tool visible",
      async () => {
        for (const [width, height] of [
          [1280, 800],
          [1024, 768],
          [768, 1024],
        ]) {
          await page.setViewportSize({ width, height });
          const layout = await page.evaluate(() => {
            const stage = document
              .querySelector("#drawing-stage")
              .getBoundingClientRect();
            const rail = document.querySelector(".drawing-tools");
            return {
              area: (stage.width * stage.height) / (innerWidth * innerHeight),
              scroll: rail.scrollHeight > rail.clientHeight,
              clipped: [
                ...document.querySelectorAll(
                  ".drawing-tools button,.activity-header button",
                ),
              ].filter((b) => {
                const r = b.getBoundingClientRect();
                return (
                  r.x < 0 ||
                  r.y < 0 ||
                  r.right > innerWidth ||
                  r.bottom > innerHeight
                );
              }).length,
            };
          });
          assert.ok(layout.area >= 0.8);
          assert.equal(layout.scroll, false);
          assert.equal(layout.clipped, 0);
          assert.equal(await page.locator("#draw-brushes button").count(), 15);
          assert.equal(await page.locator("#draw-colors button").count(), 12);
          assert.equal(await page.locator("#draw-sizes button").count(), 5);
          await page.screenshot({
            path: `test-results/drawing-tablet-${width}.png`,
          });
        }
        await page.setViewportSize({ width: 1280, height: 800 });
      },
    );
    await check(
      "Zoom buttons, wheel anchoring and hand panning never change the drawing",
      async () => {
        const before = await pixels(page);
        const original = await paper(page).boundingBox();
        await page
          .getByRole("button", { name: "Vergrößern", exact: true })
          .click();
        const bigger = await paper(page).boundingBox();
        assert.ok(bigger.width > original.width * 1.2);
        const pos = { x: 500, y: 360 };
        const uv = {
          x: (pos.x - bigger.x) / bigger.width,
          y: (pos.y - bigger.y) / bigger.height,
        };
        await page.mouse.move(pos.x, pos.y);
        await page.mouse.wheel(0, -160);
        await page.waitForTimeout(100);
        const zoomed = await paper(page).boundingBox();
        assert.ok(Math.abs((pos.x - zoomed.x) / zoomed.width - uv.x) < 0.002);
        assert.ok(Math.abs((pos.y - zoomed.y) / zoomed.height - uv.y) < 0.002);
        await page
          .getByRole("button", { name: "Blatt verschieben", exact: true })
          .click();
        await page.mouse.move(500, 360);
        await page.mouse.down();
        await page.mouse.move(560, 400, { steps: 5 });
        await page.mouse.up();
        assert.notEqual((await paper(page).boundingBox()).x, zoomed.x);
        assert.equal(await pixels(page), before);
        await page
          .getByRole("button", { name: "Ganzes Blatt zeigen", exact: true })
          .click();
        const fit = await paper(page).boundingBox(),
          stage = await page.locator("#drawing-stage").boundingBox();
        assert.ok(
          fit.width <= stage.width + 1 && fit.height <= stage.height + 1,
        );
      },
    );
    await check(
      "Fine liner widths and pen pressure produce distinct, finer marks",
      async () => {
        // Exercise the renderer directly on transparent paper to inspect pigment width.
        const stats = await page.evaluate(() => {
          const draw = (brush, size, pressure) => {
            const c = document.createElement("canvas");
            c.width = 300;
            c.height = 150;
            const ctx = c.getContext("2d");
            const state = { remaining: 0, hue: 0 };
            Brushes.render(
              ctx,
              { x: 20, y: 75, p: pressure },
              { x: 280, y: 75, p: pressure },
              {
                brush,
                size,
                color: "#223344",
                rainbow: false,
                mirror: false,
                width: 300,
                paper: "#fff",
              },
              state,
            );
            Brushes.finish(
              ctx,
              { brush, color: "#223344", rainbow: false, width: 300 },
              state,
            );
            const d = ctx.getImageData(100, 0, 1, 150).data;
            const ys = [];
            let colorError = 0;
            for (let y = 0; y < 150; y++) if (d[y * 4 + 3] > 10) ys.push(y);
            for (let y = 0; y < 150; y++) {
              if (d[y * 4 + 3] > 100) {
                [34, 51, 68].forEach((value, channel) => {
                  colorError = Math.max(
                    colorError,
                    Math.abs(d[y * 4 + channel] - value),
                  );
                });
              }
            }
            return {
              colorError,
              width: ys.length ? ys.at(-1) - ys[0] + 1 : 0,
              pixels: c.toDataURL(),
            };
          };
          return {
            thin: draw("ink", 1, 0.5),
            wide: draw("ink", 12, 0.5),
            light: draw("brush", 12, 0.15),
            heavy: draw("brush", 12, 0.9),
            tools: Brushes.tools
              .filter(([k]) => k !== "erase" && k !== "wand")
              .map(([k]) => draw(k, 12, 0.5).pixels),
          };
        });
        assert.ok(stats.thin.width > 0 && stats.thin.width <= 2);
        assert.ok(stats.wide.width >= 10);
        assert.ok(stats.heavy.width > stats.light.width * 1.5);
        assert.ok(
          stats.heavy.colorError <= 3,
          "Soft brush edges must not turn black",
        );
        assert.equal(new Set(stats.tools).size, 13);
      },
    );
    await check(
      "Coalesced soft-brush samples tint and composite only once per pointer event",
      async () => {
        for (const name of ["Pinsel", "Wasserfarbe"]) {
          await page.getByRole("button", { name, exact: true }).click();
          await page.evaluate(() => {
            document.querySelector("#drawing-stage").addEventListener(
              "pointerdown",
              (e) => {
                window.testPointerId = e.pointerId;
              },
              { once: true },
            );
          });
          await page.mouse.move(350, 330);
          await page.mouse.down();
          const before = await pixels(page);
          const counts = await page.evaluate(() => {
            const proto = CanvasRenderingContext2D.prototype;
            const fill = proto.fillRect,
              copy = proto.drawImage;
            const render = Brushes.render;
            const counts = { samples: 0, tints: 0, copies: 0 };
            proto.fillRect = function (...args) {
              if (
                this.globalCompositeOperation === "source-in" &&
                args[2] === this.canvas.width &&
                args[3] === this.canvas.height
              )
                counts.tints++;
              return fill.apply(this, args);
            };
            proto.drawImage = function (...args) {
              if (this.canvas.id === "paper") counts.copies++;
              return copy.apply(this, args);
            };
            Brushes.render = function (...args) {
              counts.samples++;
              return render(...args);
            };
            try {
              const samples = Array.from(
                { length: 16 },
                (_, i) =>
                  new PointerEvent("pointermove", {
                    pointerId: window.testPointerId,
                    pointerType: "pen",
                    buttons: 1,
                    clientX: 360 + i * 10,
                    clientY: 330 + i,
                    pressure: 0.2 + i * 0.04,
                  }),
              );
              const move = new PointerEvent("pointermove", {
                pointerId: window.testPointerId,
                pointerType: "pen",
                buttons: 1,
                clientX: 510,
                clientY: 345,
                pressure: 0.8,
              });
              Object.defineProperty(move, "getCoalescedEvents", {
                value: () => samples,
              });
              document.querySelector("#drawing-stage").dispatchEvent(move);
              return counts;
            } finally {
              proto.fillRect = fill;
              proto.drawImage = copy;
              Brushes.render = render;
            }
          });
          await page.mouse.up();
          assert.deepEqual(counts, { samples: 16, tints: 1, copies: 2 }, name);
          assert.notEqual(
            await pixels(page),
            before,
            name + " must paint the samples",
          );
        }
      },
    );
    await check(
      "Pen hover permits immediate pinching; cancelled gestures preserve redo",
      async () => {
        await page
          .getByRole("button", { name: "Fineliner", exact: true })
          .click();
        const before = await pixels(page);
        await page.mouse.move(350, 330);
        await page.mouse.down();
        await page.mouse.move(600, 350, { steps: 10 });
        await page.mouse.up();
        const painted = await pixels(page);
        assert.notEqual(painted, before);
        await page
          .getByRole("button", {
            name: "Letzten Strich zurücknehmen",
            exact: true,
          })
          .click();
        await page.locator("#drawing-stage").dispatchEvent("pointermove", {
          pointerId: 50,
          pointerType: "pen",
          clientX: 400,
          clientY: 300,
          pressure: 0,
        });
        const cdp = await context.newCDPSession(page);
        const a = { x: 400, y: 330, id: 1 },
          b = { x: 650, y: 330, id: 2 };
        const start = await paper(page).boundingBox();
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [a],
        });
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [a, b],
        });
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [
            { ...a, x: 350 },
            { ...b, x: 700 },
          ],
        });
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
        assert.ok((await paper(page).boundingBox()).width > start.width * 1.2);
        assert.equal(await pixels(page), before);
        assert.equal(
          await page
            .getByRole("button", { name: "Strich wiederholen", exact: true })
            .isEnabled(),
          true,
        );
        await page
          .getByRole("button", { name: "Strich wiederholen", exact: true })
          .click();
        assert.equal(await pixels(page), painted);
        await cdp.detach();
      },
    );
    await check(
      "Direct fullscreen preserves the live drawing, selected pen and undo history",
      async () => {
        await page
          .getByRole("button", { name: "Filzstift", exact: true })
          .click();
        await page
          .getByRole("button", { name: "Pinselgröße 3", exact: true })
          .click();
        await page
          .getByRole("button", { name: "Kaleidoskop", exact: true })
          .click();
        const before = await pixels(page);
        await page.mouse.move(400, 430);
        await page.mouse.down();
        await page.mouse.move(650, 450, { steps: 10 });
        await page.mouse.up();
        const painted = await pixels(page);
        await page
          .getByRole("button", { name: "Vollbild", exact: true })
          .click();
        const frame = page.frameLocator("#tablet-play-frame");
        await paper(frame).waitFor();
        assert.equal(
          await page.evaluate(() => !!document.fullscreenElement),
          true,
        );
        assert.equal(await pixels(frame), painted);
        const fullSize = await paper(frame).boundingBox();
        await frame
          .getByRole("button", { name: "Vergrößern", exact: true })
          .click();
        assert.ok(
          (await paper(frame).boundingBox()).width > fullSize.width * 1.2,
          "The transferred camera must remain usable after the original document is hidden",
        );
        assert.equal(await pixels(frame), painted);
        assert.equal(
          await frame
            .locator('[data-brush="marker"]')
            .getAttribute("aria-pressed"),
          "true",
        );
        assert.equal(
          await frame
            .getByRole("button", { name: "Kaleidoskop", exact: true })
            .getAttribute("aria-pressed"),
          "true",
        );
        assert.equal(
          await frame.locator('[data-size="3"]').getAttribute("aria-pressed"),
          "true",
        );
        await frame
          .getByRole("button", {
            name: "Letzten Strich zurücknehmen",
            exact: true,
          })
          .click();
        assert.equal(await pixels(frame), before);
        await page.evaluate(() => document.exitFullscreen());
        assert.equal(await pixels(frame), before);
      },
    );
    // The magic pens on a sheet of their own.
    const magic = await context.newPage();
    magic.on("pageerror", (e) => errors.push(e.message));
    await magic.goto(base + "/free.html");
    await paper(magic).waitFor();
    const press = (name) =>
      magic.getByRole("button", { name, exact: true }).click();
    const line = async (x1, y1, x2, y2) => {
      await magic.mouse.move(x1, y1);
      await magic.mouse.down();
      await magic.mouse.move(x2, y2, { steps: 12 });
      await magic.mouse.up();
    };
    // Colours of the sheet at places given as screen positions.
    const colours = (...places) =>
      paper(magic).evaluate((canvas, places) => {
        const r = canvas.getBoundingClientRect(),
          c = canvas.getContext("2d");
        return places.map(([x, y]) =>
          [
            ...c.getImageData(
              Math.round(((x - r.left) / r.width) * canvas.width),
              Math.round(((y - r.top) / r.height) * canvas.height),
              1,
              1,
            ).data,
          ].join(),
        );
      }, places);
    const undoButton = magic.getByRole("button", {
      name: "Letzten Strich zurücknehmen",
      exact: true,
    });
    const fresh = async () => {
      while (await undoButton.isEnabled()) await undoButton.click();
    };
    const [empty] = await colours([600, 300]);
    await check(
      "The wand turns painted colours into others and leaves the paper alone",
      async () => {
        await press("Zauberstift");
        await line(400, 300, 900, 300);
        assert.ok(
          await undoButton.isDisabled(),
          "A wand without colour under it leaves no step to take back",
        );
        await press("Rot");
        assert.equal(
          await magic
            .locator('[data-brush="pencil"]')
            .getAttribute("aria-pressed"),
          "true",
          "A colour returns to the last pen",
        );
        await press("Fineliner");
        await press("Pinselgröße 24");
        await line(400, 300, 900, 300);
        const [red] = await colours([800, 300]);
        await press("Zauberstift");
        await line(600, 200, 600, 400);
        const [changed, kept, blank] = await colours(
          [600, 300],
          [800, 300],
          [600, 220],
        );
        const [r, g] = changed.split(",").map(Number);
        assert.ok(g > r + 60, "Red becomes green, not " + changed);
        assert.equal(kept, red);
        assert.equal(blank, empty);
        await undoButton.click();
        assert.deepEqual(await colours([600, 300]), [red]);
        await fresh();
      },
    );
    await check(
      "Kaleidoscope repeats a line six times and excludes the mirror",
      async () => {
        const pressed = (name) =>
          magic
            .getByRole("button", { name, exact: true })
            .getAttribute("aria-pressed");
        await press("Spiegelmalen");
        await press("Kaleidoskop");
        assert.equal(await pressed("Spiegelmalen"), "false");
        assert.equal(await pressed("Kaleidoskop"), "true");
        for (const pen of ["Fineliner", "Zauberstift", "Bausteine"]) {
          await press("Fineliner");
          await press("Blau");
          const box = await paper(magic).boundingBox(),
            cx = box.x + box.width / 2,
            cy = box.y + box.height / 2,
            around = (radius) =>
              Array.from({ length: 6 }, (_, i) => [
                cx + Math.sin((i * Math.PI) / 3) * radius,
                cy - Math.cos((i * Math.PI) / 3) * radius,
              ]);
          if (pen === "Zauberstift") {
            await line(cx, cy - 120, cx, cy - 260);
            await press(pen);
          } else await press(pen);
          const before = await colours(...around(190));
          await line(cx, cy - 170, cx, cy - 210);
          const after = await colours(...around(190));
          after.forEach((colour, i) =>
            assert.notEqual(colour, before[i], `${pen}, turn ${i}`),
          );
          await fresh();
        }
        await press("Kaleidoskop");
      },
    );
    await check(
      "Glitter and neon keep their light; a flat pencil shades wide",
      async () => {
        const marks = await magic.evaluate(() => {
          const draw = (brush, f) => {
            const c = document.createElement("canvas");
            c.width = 300;
            c.height = 150;
            const ctx = c.getContext("2d");
            const options = {
              brush,
              size: 12,
              color: "#DD685E",
              width: 300,
              paper: "#fff",
            };
            Brushes.render(
              ctx,
              { x: 20, y: 75, p: 0.5, f },
              { x: 280, y: 75, p: 0.5, f },
              options,
              { remaining: 0, hue: 0 },
            );
            const d = ctx.getImageData(0, 0, 300, 150).data;
            let light = 0,
              wide = 0;
            for (let i = 0; i < d.length; i += 4)
              if (d[i + 3] > 200 && Math.min(d[i], d[i + 1], d[i + 2]) > 215)
                light++;
            for (let y = 0; y < 150; y++)
              if (d[(y * 300 + 150) * 4 + 3] > 10) wide++;
            return { light, wide };
          };
          return {
            glitter: draw("glitter", 0),
            neon: draw("neon", 0),
            upright: draw("pencil", 0),
            flat: draw("pencil", 1),
          };
        });
        assert.ok(marks.glitter.light > 150, "sparkle");
        assert.ok(marks.neon.light > 1000, "a white core");
        assert.ok(marks.flat.wide > marks.upright.wide * 2.5, "tilt");
      },
    );
    await check("Fullscreen remembers the pen behind the eraser", async () => {
      await press("Leuchtstift");
      await press("Radierer");
      await press("Vollbild");
      const frame = magic.frameLocator("#tablet-play-frame");
      await paper(frame).waitFor();
      const pressed = (key) =>
        frame.locator(`[data-brush="${key}"]`).getAttribute("aria-pressed");
      assert.equal(await pressed("erase"), "true");
      await frame.getByRole("button", { name: "Rot", exact: true }).click();
      assert.equal(await pressed("neon"), "true");
    });
    await magic.close();
    assert.deepEqual(errors, []);
    fs.writeFileSync(
      "test-results/drawing-results.json",
      JSON.stringify({ passed, errors }, null, 2),
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
