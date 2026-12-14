import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:3000");
await page.click("[data-do=more]");
await page.click("[data-do=sandbox]");
await page.click("[data-action=dismissPanel]");
await page.click("[data-tab=Employees]");
await page.click("[data-action=hire]");
assert.match(await page.locator(".manage-panel").textContent(), /2 employees/);
await page.click("[data-tab=Build]");
await page.click("[data-action=buy][data-id=oven]");
await page.mouse.move(520, 505);
await page.mouse.click(520, 505);
await page.waitForTimeout(200);
assert.match(
  await page.locator("#biz-message").textContent(),
  /Placement confirmed/,
);
const count = await page.locator(".biz-station").count();
await page.click("[data-action=undo]");
assert.equal(await page.locator(".biz-station").count(), count - 1);
await page.click("[data-action=redo]");
assert.equal(await page.locator(".biz-station").count(), count);
await page.click("[data-tab=Experiments]");
await page.fill("#experiment-name", "Kitchen A");
await page.click("[data-action=saveExperiment]");
await page.click("[data-action=runExperiment]");
await page.waitForFunction(() =>
  document
    .querySelector(".manage-panel")
    .textContent.includes("served · profit"),
);
await page.click("[data-action=duplicateExperiment]");
await page.locator("[data-action=runExperiment]").last().click();
await page.waitForTimeout(500);
await page.click("[data-action=compare]");
assert.equal(await page.locator("table tbody tr").count(), 15);
await page.click("[data-tab=Saves]");
await page.click("[data-action=save]");
await page.click("[data-action=dismissPanel]");
await page.click("[data-action=open]");
await page.selectOption("#speed", "10");
await page.waitForTimeout(4500);
await page.click("[data-action=pause]");
const status = await page.locator("#biz-status").textContent();
await page.waitForTimeout(300);
assert.equal(await page.locator("#biz-status").textContent(), status);
await page.click("[data-action=pause]");
await page.waitForFunction(
  () =>
    document
      .querySelector(".panel-heading")
      ?.textContent.includes("Day closed"),
  null,
  { timeout: 25000 },
);
assert.match(
  await page.locator(".management-stats").textContent(),
  /Operating profit/,
);
await page.click("[data-action=nextDay]");
assert.match(await page.locator("#biz-status").textContent(), /Day 2/);
await page.click("[data-action=home]");
await page.click("[data-do=continueCareer]");
await page.click("[data-action=dismissPanel]");
assert.match(await page.locator("#biz-status").textContent(), /Day 2/);
await page.screenshot({ path: "work/tycoon-verified.png" });
assert.deepEqual(errors, []);
console.log(
  "Management browser passed — construction, undo/redo, experiments, comparison, pause, closing, next day and save/load",
);
await browser.close();
