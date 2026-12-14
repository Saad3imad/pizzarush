import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("work", { recursive: true });
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 667 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  await page.addInitScript(() => {
    let fn, t;
    window.requestAnimationFrame = (f) => ((fn = f), 1);
    window.step = (ms) => fn((t = (t || performance.now()) + ms));
  });
  const step = (ms = 16) => page.evaluate((ms) => window.step(ms), ms);
  await page.goto(process.env.TEST_URL || "http://localhost:4179/pizzarush/");
  await page.tap("[data-do=career]");
  await page.tap("[data-action=dismiss]");
  await page.tap("[data-action=play]");
  await step(4000);
  for (let i = 0; i < 7; i++) await step(100);
  const cdp = await page.context().newCDPSession(page);
  async function send(type, ...points) {
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
    await step();
  }
  const station = () =>
    page
      .locator("#cook-s8")
      .evaluate((e) => [parseFloat(e.style.left), parseFloat(e.style.top)]);
  const start = await station();
  const close = (a, b) =>
    assert.ok(
      a.every((v, i) => Math.abs(v - b[i]) < 2),
      JSON.stringify({ a, b }),
    );
  assert.ok(
    await page.evaluate(() =>
      [...document.querySelectorAll("canvas")].some(
        (c) => c.width >= innerWidth * 2,
      ),
    ),
  );
  await send("touchStart", [80, 320], [220, 320]);
  await send("touchMove", [65, 330], [275, 330]);
  close(await station(), [
    (start[0] - 150) * 1.5 + 170,
    (start[1] - 320) * 1.5 + 330,
  ]);
  await page.screenshot({ path: "work/pinch.png", scale: "css" });
  await send("touchEnd");
  await step(200);
  await page.screenshot({ path: "work/released.png", scale: "css" });
  const before = await station();
  await send("touchStart", [170, 325]);
  await send("touchMove", [205, 366]);
  await send("touchEnd");
  close(await station(), [before[0] + 35, before[1] + 41]);
  assert.match(await page.locator("#cook-held").textContent(), /Tap a station/);
  await page.tap('[data-action="toggleView"]');
  await page.tap('[data-action="center"]');
  for (let i = 0; i < 7; i++) await step(100);
  close(await station(), start);
  await page.tap('[data-action="toggleView"]');
  const [x, y] = await page
    .locator("#cook-s0")
    .evaluate((e) => [parseFloat(e.style.left), parseFloat(e.style.top)]);
  await page.touchscreen.tap(x, y);
  await step(2600);
  assert.match(await page.locator("#cook-held").textContent(), /Dough/);
  for (const id of [8, 1, 8, 2, 8]) {
    const coords = await page
      .locator("#cook-s" + id)
      .evaluate((el) => [parseFloat(el.style.left), parseFloat(el.style.top)]);
    await page.touchscreen.tap(...coords);
  }
  assert.equal(await page.locator(".path-rail span").count(), 5);
  await page.tap('[data-action="undoTap"]');
  assert.equal(await page.locator(".path-rail span").count(), 4);
  console.log("Pinch anchor, pan, recenter and station touch passed");
} finally {
  await browser.close();
}
