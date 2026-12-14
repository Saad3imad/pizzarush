import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
p.on("pageerror", (e) => errors.push(String(e)));
await p.goto(process.env.BASE_URL || "http://localhost:4000");
await p.click("[data-do=more]");
await p.click("[data-do=sandbox]");
await p.click("[data-action=dismissPanel]");
await p.click("[data-tab=Build]");
await p.fill("[data-setting=width]", "12");
await p.locator("[data-setting=width]").press("Tab");
await p.fill("[data-setting=depth]", "10");
await p.locator("[data-setting=depth]").press("Tab");
await p.click("[data-tab=Employees]");
for (let i = 0; i < 5; i++) await p.click("[data-action=hire]");
await p.click("[data-action=dismissPanel]");
await p.click("[data-action=open]");
await p.waitForTimeout(3000);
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
await p.screenshot({ path: "work/large-kitchen.png" });
console.log(
  JSON.stringify({
    viewport: "1920×1080",
    floor: "12×10",
    employees: 6,
    settings: "auto-detected Low, 50% scale",
    rates,
    errors,
  }),
);
await browser.close();
