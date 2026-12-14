import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("work/om", { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(9000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(String(e));
    console.error(e);
  });
  await p.addInitScript(() => {
    let fn;
    window.requestAnimationFrame = (f) => ((fn = f), 1);
    window.advance = (ms) =>
      fn((window.now = (window.now || performance.now()) + ms));
  });
  const act = (a) => p.click('[data-action="' + a + '"]'),
    step = (ms) => p.evaluate((ms) => window.advance(ms), ms),
    shot = (name) => p.screenshot({ path: "work/om/" + name + ".png" });
  const home = async () => {
    await p.goto("http://localhost:4000");
    await p.waitForSelector("[data-do=credits]");
  };
  await home();
  await home();
  await shot("newmenu");
  await p.click("[data-do=credits]");
  await p.click("[data-do=om]");
  await shot("lab");
  await p.click('[data-action=scenario][data-id="0"]');
  await act("play");
  await step(3500);
  await step(1200);
  await shot("simple");
  await act("controls");
  await act("rate");
  await p.click('[data-action=rate][data-id="5"]');
  await act("fault");
  await shot("controls");
  await act("shortage");
  await step(12500);
  await shot("stopped");
  await act("controls");
  await act("fault");
  await act("supply");
  await step(500);
  await act("pause");
  await act("end");
  await act("lab");
  await p.click('[data-action=scenario][data-id="2"]');
  await act("play");
  await step(4000);
  await step(2000);
  await shot("redesign");
  await home();
  await p.click("[data-do=career]");
  await act("dismiss");
  await p.click("[data-tab=Growth]");
  await shot("growth");
  assert.deepEqual(errors, []);
  console.log("OM browser checks passed");
} finally {
  await b.close();
}
