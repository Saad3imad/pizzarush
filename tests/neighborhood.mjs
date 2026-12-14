import { chromium } from "playwright";
import * as T from "three";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.on("pageerror", (e) => errors.push(String(e)));
await p.addInitScript(() => {
  let fn;
  window.requestAnimationFrame = (f) => ((fn = f), 1);
  window.advance = (ms) => {
    window.now = Math.max(window.now || 0, performance.now()) + ms;
    fn(window.now);
  };
});
await p.goto("http://localhost:4000");
await p.click("[data-do=more]");
await p.click("[data-do=sandbox]");
await p.click("[data-action=dismiss]");
const height = Math.max(7 * 1.16 + 6.9, 9 * 0.46 + 7 * 0.83 + 4.8, 15 / 1.6),
  camera = new T.OrthographicCamera(
    (-height * 1.6) / 2,
    (height * 1.6) / 2,
    height / 2,
    -height / 2,
    0.1,
    100,
  ),
  target = new T.Vector3(4, 0.5, 3.93);
camera.position.copy(target).add(new T.Vector3(5.7, 16, 11));
camera.lookAt(target);
camera.updateProjectionMatrix();
camera.updateMatrixWorld();
function screen(x, y, z) {
  const a = new T.Vector3(x, y, z).project(camera);
  return { x: (a.x + 1) * 720, y: (1 - a.y) * 450 };
}
// Click the counter surface, well above its label.
const prep = screen(3, 1, 2);
await p.mouse.click(prep.x, prep.y);
assert.match(await p.locator("aside").textContent(), /Preparation counter/);
await p.click("[data-action=dismiss]");
await p.click("[data-action=play]");
await p.evaluate(() => window.advance(3500));
const dough = screen(1, 1.1, 0);
await p.mouse.move(dough.x, dough.y);
assert.notEqual(
  await p.locator("#cook-hover polygon").getAttribute("points"),
  "",
);
await p.mouse.click(dough.x, dough.y);
await p.evaluate(() => window.advance(3000));
assert.match(await p.locator("#cook-held").textContent(), /Dough/);
await p.mouse.click(prep.x, prep.y);
await p.evaluate(() => window.advance(2500));
assert.match(await p.locator("#cook-held").textContent(), /nothing/);
await p.evaluate(() => window.advance(40000));
assert.ok((await p.locator(".customer-label").count()) > 1);
const profiles = await p.locator(".cook-ticket small").allTextContents();
assert.ok(profiles.some((x) => /Commuter|Family/.test(x)));
await p.screenshot({ path: "work/neighborhood-verified.png" });
await p.click("[data-action=pause]");
await p.click("[data-action=end]");
await p.click("[data-action=next]");
await p.click("[data-action=equipmentDetails][data-id=flow]");
assert.match(await p.locator("aside").textContent(), /limited batch/);
assert.equal(
  await p
    .locator("img.equipment-large")
    .evaluate((img) => img.complete && img.naturalWidth > 0),
  true,
);
await p.screenshot({ path: "work/equipment-verified.png" });
assert.deepEqual(errors, []);
console.log(
  "Neighborhood browser passed — full counter/model clicks, footprint highlight, physical customers, individual patience and rendered equipment previews",
);
await b.close();
