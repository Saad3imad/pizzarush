import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => {
  let fn;
  window.requestAnimationFrame = (f) => {
    fn = f;
    return 1;
  };
  window.advance = (ms) => {
    window.now = Math.max(window.now || 0, performance.now()) + ms;
    fn(window.now);
  };
});
await page.goto("http://localhost:4000/");
await page.waitForSelector("#home", { state: "attached" });
await page.context().setOffline(true);
const advance = (ms) => page.evaluate((ms) => window.advance(ms), ms);
const click = (name) =>
  page.evaluate((n) => {
    const b = document.querySelector(
      '[data-do="' + n + '"],[data-station="' + n + '"]',
    );
    if (!b) throw Error(n);
    b.click();
  }, name);
const sequence = async (names) => {
  for (let n of names.split(",")) await click(n);
};
const check = async (sel, txt) =>
  assert.match(await page.locator(sel).textContent(), txt);
await advance(1000);
await click("settings");
await click("close");
await click("more");
await click("practice");
await sequence("Dough,Prep A,Sauce,Prep A,Cheese,Prep A,Prep A,Oven 1");
await advance(13500);
await check("#held", /nothing/);
await sequence("Oven 1,Box,Serve");
await advance(5000);
await check("#served", /1/);
await page.keyboard.press("Escape");
await advance(10000);
await check("h1", /Paused/);
await click("end");
await click("home");
await click("more");
await click("play");
await click("all");
for (let i = 1; i <= 3; i++) {
  await advance(3500);
  await check("#clock", /1:00/);
  if (i === 3) {
    await sequence("PizzaFlow,Prep A,Cheese,Prep A,Prep A,Oven 1");
    await advance(10000);
    await sequence("Oven 1,Box,Serve");
    await advance(3000);
    await check("#served", /1/);
    await advance(15900);
    await page.waitForTimeout(420);
    if (process.env.CAPTURE)
      await page.screenshot({ path: process.env.CAPTURE });
  }
  await advance(61000);
  await check(".stats", /Expired/);
  if (i < 3) await click("next");
}
for (const kind of ["json", "csv"]) {
  const promise = page.waitForEvent("download");
  await click(kind);
  const data = await readFile(await (await promise).path(), "utf-8");
  if (kind === "json") {
    const r = JSON.parse(data);
    console.log(
      r.map((x) => [x.level, x.correct, x.received, x.expired, x.score]),
    );
    assert.equal(r.length, 4);
    assert.equal(r[3].correct, 1);
  } else assert.equal(data.split("\n").length, 5);
}
await click("restart");
await advance(3300);
await check("#served", /^0$/);
await click("pause");
await click("home");
assert.deepEqual(errors, []);
await browser.close();
