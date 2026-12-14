import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
p.on("pageerror", (e) => errors.push(String(e)));
await p.goto("http://localhost:4000");
await p.click("[data-do=more]");
await p.click("[data-do=sandbox]");
await p.click("[data-action=dismiss]");
await p.click("[data-action=panel][data-tab=Assistants]");
await p.click("[data-action=hire][data-id=Oven]");
await p.click("[data-action=hire][data-id=Packaging]");
await p.click("[data-action=dismiss]");
await p.click("[data-action=play]");
await p.waitForFunction(() => document.querySelector("#cook-count").hidden);
for (const name of [
  "Dough station",
  "Preparation counter",
  "Sauce station",
  "Preparation counter",
  "Cheese station",
  "Preparation counter",
])
  await p.getByRole("button", { name, exact: true }).first().click();
await p.waitForFunction(
  () =>
    document.querySelector("#cook-toast").textContent.startsWith("Click Prep"),
  null,
  { timeout: 20000 },
);
await p.click("[data-action=ready]");
const rates = await p.evaluate(async () => {
  const result = [];
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    let n = 0;
    do {
      await new Promise(requestAnimationFrame);
      n++;
    } while (performance.now() - start < 1000);
    result.push((n * 1000) / (performance.now() - start));
  }
  return result;
});
await p.screenshot({ path: "work/cooking-helpers.png" });
await p.waitForFunction(
  () => document.querySelector("#cook-status").textContent.includes("1 served"),
  null,
  { timeout: 25000 },
);
console.log(
  JSON.stringify({
    viewport: "1920×1080",
    characters: "player and two assistants",
    settings: "Low, 50% render scale, software renderer",
    rates,
    status: await p.locator("#cook-status").textContent(),
    errors,
  }),
);
assert.deepEqual(errors, []);
await b.close();
