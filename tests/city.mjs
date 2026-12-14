import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("work/city", { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const q of [0, 1, 2]) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(String(e));
    });
    await p.addInitScript((q) => {
      localStorage.pizzaPrefs = JSON.stringify({
        quality: q,
        ratio: q ? 1 : 0.5,
      });
      let fn;
      window.requestAnimationFrame = (f) => ((fn = f), 1);
      window.advance = (ms) => {
        window.now = (window.now || performance.now()) + ms;
        fn(window.now);
      };
    }, q);
    const step = (ms) => p.evaluate((ms) => window.advance(ms), ms);
    async function shot(name) {
      await p.screenshot({ path: "work/city/" + name + ".png" });
      console.log(
        name,
        await p.locator("canvas[data-stats]").getAttribute("data-stats"),
      );
    }
    const click = (a) => p.click("[data-action=" + a + "]");
    const tab = (t) => p.click("[data-tab=" + t + "]");
    const settle = async () => {
      for (let i = 0; i < 7; i++) await step(120);
    };
    await p.goto("http://localhost:4000");
    await p.waitForSelector("[data-do=more]");
    if (q === 1) await shot("menu");
    await p.click("[data-do=more]");
    await p.click("[data-do=sandbox]");
    await click("dismiss");
    await settle();
    if (q === 1) {
      await click("district");
      await settle();
      await shot("exterior");
      await click("center");
      await tab("Build");
      await settle();
      await shot("construction");
      await tab("Expand");
      await click("expand");
      await click("dismiss");
      await settle();
      await shot("expanded");
    }
    await tab("Sandbox");
    await p.selectOption("#profile", "Busy");
    await p.fill("[data-setting=interval]", "7");
    if (q === 2) await p.selectOption("#weather", "Light rain");
    await click("play");
    await step(3500);
    await shot(["low", "medium", "high"][q]);
    if (q === 1) {
      for (const [name, t] of [
        ["morning", 3000],
        ["lunch", 20700],
        ["midday", 3500],
        ["queue", 13900],
        ["golden", 18000],
        ["dinner", 7500],
        ["night", 19500],
      ]) {
        await step(t);
        await shot(name);
      }
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
