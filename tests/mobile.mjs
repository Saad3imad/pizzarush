import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const dir = process.env.BROWSER === "webkit" ? "work/webkit" : "work/mobile";
mkdirSync(dir, { recursive: true });
const browser =
  process.env.BROWSER === "webkit"
    ? await webkit.launch()
    : await chromium.launch({
        executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
        args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
      });
const ctx = await browser.newContext({
  viewport: { width: 393, height: 852 },
  deviceScaleFactor: Number(process.env.DPR || 2),
  isMobile: true,
  hasTouch: true,
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
page.setDefaultTimeout(25000);
await page.addInitScript(() => {
  let fn;
  window.requestAnimationFrame = (f) => ((fn = f), 1);
  window.advance = (ms) =>
    fn((window.now = (window.now || performance.now()) + ms));
});
const step = (ms) => page.evaluate((ms) => window.advance(ms), ms);
const tap = (selector) => page.locator(selector).first().tap();
const action = (n) => tap('[data-action="' + n + '"]');
const shot = async (n) => {
  await page.waitForFunction(
    () =>
      innerWidth === document.documentElement.clientWidth &&
      innerHeight === document.documentElement.clientHeight,
    undefined,
    { polling: 100 },
  );
  await step(500);
  await step(180);
  console.log(
    n,
    await page.evaluate(() => [
      innerWidth,
      innerHeight,
      visualViewport.scale,
      document.body.scrollWidth,
    ]),
  );
  await page.screenshot({ scale: "css", path: dir + "/" + n + ".png" });
};
const open = async () => {
  await page.goto(process.env.TEST_URL || "http://localhost:4179/pizzarush/");
  await page.waitForSelector("#home");
};
try {
  await open();
  await page.addStyleTag({ content: ":root{--t:59px;--b:34px}" });
  await shot("menu");
  await page.waitForFunction(
    () => !!navigator.serviceWorker.controller,
    undefined,
    { polling: 100 },
  );
  await tap("[data-do=settings]");
  await shot("settings");
  await tap("[data-do=close]");
  await tap("[data-do=career]");
  await shot("welcome");
  await action("dismiss");
  await shot("plan");
  for (const tab of ["Districts", "Club", "Studio"]) {
    await tap("nav [data-tab=" + tab + "]");
    await page.locator("aside:not([hidden])").waitFor();
    assert.equal(
      await page.locator("#cooking").getAttribute("data-panel"),
      tab,
    );
    await page.waitForTimeout(280);
    await shot(tab);
    if (tab === "Studio") {
      await page.fill("#studio-name", "Dough & Co.");
      await page.selectOption("#studio-apron", "1");
      await tap('[data-op="style"]');
      await step(300);
      assert.ok(await page.locator("aside").isHidden());
    } else await action("dismiss");
  }

  await tap("[data-tab=Shop]");
  await shot("shop");
  await tap("[data-action=buy][data-id=prep]");
  await shot("placing");
  await action("turnPreview");
  await action("cancelPlace");
  await tap("[data-tab=Shop]");
  await tap("[data-action=buy][data-id=prep]");
  await step(400);
  await page.touchscreen.tap(195, 420);
  await step(200);
  await shot("tile");
  await action("placeNow");
  await step(300);
  await shot("placed");
  assert.equal(await page.locator("#cooking.placing").count(), 0);
  assert.match(await page.locator(".cook-top").textContent(), /350.00/);
  await action("play");
  await step(4000);
  await shot("play");
  await action("toggleView");
  await action("spin");
  await step(250);
  await action("zoomIn");
  await step(350);
  await action("center");
  await action("toggleView");
  await step(350);
  await page.setViewportSize({ width: 844, height: 390 });
  await shot("wide");
  await page.setViewportSize({ width: 393, height: 852 });
  await page.waitForFunction(() => innerWidth === 393, undefined, {
    polling: 80,
  });
  await step(250);
  const station = async (id) => {
    const [x, y] = await page
      .locator("#cook-s" + id)
      .evaluate((e) => [parseFloat(e.style.left), parseFloat(e.style.top)]);
    await page.touchscreen.tap(x, y);
    await step(2500);
    console.log(id, await page.locator("#cook-held").textContent());
  };
  for (const id of [0, 8, 1, 8, 2, 8, 8, 10]) await station(id);
  await step(3900);
  await shot("bake");
  for (const id of [10, 11, 12]) await station(id);
  await action("pause");
  await shot("pause");
  assert.match(await page.locator("aside").textContent(), /1 served/);
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector("#home");
  await page.setViewportSize({ width: 667, height: 375 });
  await shot("menuwide");
  await tap("[data-do=credits]");
  await tap("[data-do=om]");
  await shot("lab");
  await action("scenario");
  await action("play");
  await step(3500);
  await shot("offline");
  assert.deepEqual(errors, []);
  console.log("Touch cooking, rotation, offline reload and OM passed");
} finally {
  await browser.close();
}
