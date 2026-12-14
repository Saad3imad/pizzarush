import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => {
  let fn;
  window.requestAnimationFrame = (f) => ((fn = f), 1);
  window.advance = (ms) => {
    window.now = Math.max(window.now || 0, performance.now()) + ms;
    fn(window.now);
  };
});
await page.goto("http://localhost:4000");
await page.click("[data-do=career]");
await page.click("[data-action=dismiss]");
assert.match(await page.locator("#cook-status").textContent(), /\$500.00/);
assert.match(await page.locator("#cook-status").textContent(), /0 helpers/);
await page.click("[data-action=play]");
await page.evaluate(() => window.advance(3500));
const prep = page
  .getByRole("button", { name: "Preparation counter", exact: true })
  .first();
const station = async (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
for (const name of [
  "Dough station",
  "Preparation counter",
  "Sauce station",
  "Preparation counter",
  "Cheese station",
  "Preparation counter",
  "Preparation counter",
  "Basic oven",
])
  await station(name);
await page.evaluate(() => window.advance(16000));
await page.screenshot({ path: "work/cooking-baking.png" });
for (const name of ["Basic oven", "Packaging station", "Serving counter"])
  await station(name);
await page.evaluate(() => window.advance(4500));
assert.match(await page.locator("#cook-status").textContent(), /1 served/);
assert.match(
  await page.locator("#cook-status").textContent(),
  /\$1[0-3]\.00 earned/,
);
await page.screenshot({ path: "work/cooking-served.png" });
await page.keyboard.press("Escape");
const status = await page.locator("#cook-status").textContent();
await page.evaluate(() => window.advance(5000));
assert.equal(await page.locator("#cook-status").textContent(), status);
await page.click("[data-action=resume]");
await page.evaluate(() => window.advance(280000));
assert.match(await page.locator("aside").textContent(), /Shift complete/);
assert.match(await page.locator("aside").textContent(), /Pizza earnings/);
await page.click("[data-action=next]");
assert.match(await page.locator("#cook-title").textContent(), /Day 2/);
await page.click("[data-action=panel][data-tab=Assistants]");
await page.click("[data-action=hire][data-id=Dough]");
assert.match(await page.locator("#cook-status").textContent(), /1 helper/);
await page.click("[data-action=home]");
await page.click("[data-do=continueCareer]");
await page.click("[data-action=dismiss]");
assert.match(await page.locator("#cook-status").textContent(), /1 helper/);
await page.click("[data-action=home]");
await page.click("[data-do=more]");
await page.click("[data-do=sandbox]");
await page.click("[data-action=dismiss]");
await page.click("[data-action=panel][data-tab=Build]");
await page.click("[data-action=buy][data-id=oven]");
for (let i = 0; i < 7; i++) await page.evaluate(() => window.advance(125));
// Tile (7, 4) under the overhead construction camera.
await page.mouse.move(800, 484);
await page.mouse.click(800, 484);
assert.match(
  await page.locator("#cook-toast").textContent(),
  /Kitchen updated/,
);
await page.click("[data-action=undo]");
await page.click("[data-action=redo]");
await page.click("[data-action=panel][data-tab=Layouts]");
await page.fill("#layout-name", "Layout A");
await page.click("[data-action=saveLayout]");
await page.click("[data-action=duplicate]");
assert.match(await page.locator("aside").textContent(), /Layout A copy/);
await page.locator("[data-action=loadLayout]").first().click();
await page.click("[data-action=play]");
await page.evaluate(() => window.advance(3500));
await page.evaluate(() => window.advance(92000));
assert.match(await page.locator("aside").textContent(), /0 orders served/);
await page.click("[data-action=compare]");
assert.match(await page.locator("aside").textContent(), /Attempt 1/);
assert.equal(await page.locator("[data-action=runExperiment]").count(), 0);
assert.deepEqual(errors, []);
console.log(
  "Hands-on Career and Sandbox passed — manual pizza delivery, pause, earnings, progression, hiring, saves, construction and played comparisons",
);
await browser.close();
