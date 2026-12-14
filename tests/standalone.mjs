import { webkit, chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("work", { recursive: true });
const browser =
  process.env.BROWSER === "webkit"
    ? await webkit.launch()
    : await chromium.launch({
        executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
        args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
      });
try {
  const page = await browser.newPage({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 3,
    screen: { width: 393, height: 852 },
    viewport: { width: 393, height: 793 },
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "standalone", { value: true });
  });
  await page.goto(process.env.TEST_URL || "http://localhost:4191/pizzarush/");
  await page.addStyleTag({ content: ":root{--t:59px;--b:34px}" });
  await page.waitForSelector("#home");
  const box = await page.evaluate(() => ({
    screen: screen.height,
    window: innerHeight,
    canvas: document
      .querySelector("body>canvas:last-of-type")
      .getBoundingClientRect().height,
  }));
  console.log(box);
  assert.equal(box.canvas, 852);
  await page.setViewportSize({ width: 393, height: 852 });
  await page.tap("[data-do=career]");
  await page.tap("[data-action=dismiss]");
  await page.tap("nav [data-tab=Districts]");
  await page.waitForSelector(".city-map");
  await page.waitForTimeout(650);
  await page.screenshot({ path: "work/map-final.png", scale: "css" });
  await page.tap(".city-map button[data-id='3']");
  await page.tap("aside [data-action=dismiss]");
  await page.tap("[data-action=play]");
  await page.waitForSelector(".cook-ticket");
  await page.screenshot({ path: "work/shift-final.png", scale: "css" });
  console.log("Standalone sizing and live animation loop passed");
} finally {
  await browser.close();
}
