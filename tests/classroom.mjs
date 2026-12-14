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
  await shot("title");
  await p.click("[data-do=credits]");
  assert.match(
    await p.textContent("#overlay"),
    /Sa'ad Younis.*Raed Handal/,
  );
  await p.click("[data-do=home]");
  await p.click("[data-do=more]");
  await p.click("[data-do=sandbox]");
  await act("dismiss");
  await p.click("[data-tab=Assistants]");
  for (const role of ["Oven", "Packaging", "Preparation", "Oven"])
    await p.click("[data-action=hire][data-id=" + role + "]");
  await act("dismiss");
  await act("play");
  await step(3400);
  await step(1100);
  assert.equal(await p.locator(".cook-actor").count(), 1);
  await act("crew");
  assert.equal(await p.locator("[data-enabled-helper]").count(), 4);
  await act("resume");
  for (let i = 0; i < 3; i++) {
    await p.evaluate(() => {
      for (let j = 0; j < 4; j++) {
        document.querySelector("#cook-s0").click();
        document.querySelector("#cook-bin").click();
      }
    });
    await step(19000);
  }
  await p.hover("#cook-s0");
  await step(210);
  await shot("crew");
  console.log(
    await p.textContent("#cook-actions"),
    await p.textContent("#cook-target"),
  );
  assert.match(await p.textContent("#cook-actions"), /Empty/);
  await p.keyboard.press("h");
  await step(200);
  await shot("focus");
  assert.ok(await p.locator(".focus").count());
  await p.keyboard.press("f");
  await step(4500);
  assert.equal(await p.locator(".stock-alert").count(), 0);
  await p.click("#cook-s0");
  await step(2500);
  assert.match(await p.textContent("#cook-held"), /Dough/);
  for (const i of [0, 1, 2]) {
    await home();
    await p.click("[data-do=more]");
    await p.click("[data-do=sandbox]");
    await p.click(".demo summary");
    await p.click('[data-action=trial][data-id="' + i + '"]');
    await act("play");
    await step(3500);
    await step(1800);
    await p.mouse.move(8, 400);
    await step(200);
    await shot("layout" + i);
    if (i === 2) {
      for (const n of ["s0", "s8", "s1", "s8", "s2", "s8", "s8", "s10"])
        await p.click("#cook-" + n);
      await step(10100);
      await shot("bake");
      await step(3300);
      for (const n of ["s10", "s11", "s12"]) await p.click("#cook-" + n);
      await step(3100);
      console.log(await p.textContent("#cook-status"));
      assert.match(await p.textContent("#cook-status"), /1 served/);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
