import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on("pageerror", console.error);
await p.goto("http://localhost:4000/");
await p.click("[data-do=more]");
await p.click("[data-do=play]");
await p.click('[data-do="3"]');
await p.waitForFunction(
  () => document.querySelector("#count").style.display === "none",
);
await p.evaluate(() => {
  let start = performance.now(),
    n = 0;
  window.framesMeasured = [];
  function frame(now) {
    n++;
    if (now - start >= 1000) {
      framesMeasured.push((n * 1000) / (now - start));
      n = 0;
      start = now;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
});
for (const name of [
  "PizzaFlow",
  "Prep A",
  "Cheese",
  "Prep A",
  "Prep A",
  "Oven 1",
])
  await p.getByRole("button", { name, exact: true }).click();
await p.waitForFunction(
  () =>
    document.querySelector('[aria-label="Oven 1"]').innerText.includes("Ready"),
  null,
  { timeout: 20000 },
);
for (const name of ["Oven 1", "Box", "Serve"])
  await p.getByRole("button", { name, exact: true }).click();
await p.waitForFunction(
  () => document.querySelector("#served").innerText === "1",
  null,
  { timeout: 8000 },
);
console.log(
  await p.evaluate(() => [
    framesMeasured,
    document.querySelector("#score").innerText,
    document.querySelectorAll("canvas")[1].width,
  ]),
);
await b.close();
