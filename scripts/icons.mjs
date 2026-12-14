// Render the game's existing vector wordmark with its bundled font.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
const code = (
  await build({
    entryPoints: ["src/ui.ts"],
    bundle: true,
    format: "esm",
    write: false,
  })
).outputFiles[0].text;
const { home } = await import(
  "data:text/javascript;base64," + Buffer.from(code).toString("base64")
);
const font = readFileSync(
  "node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-900-normal.woff2",
).toString("base64");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  for (const [name, size] of [
    ["icon-192", 192],
    ["icon-512", 512],
    ["maskable", 512],
    ["apple-touch-icon", 180],
  ]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<style>@font-face{font-family:'Barlow Condensed';font-weight:900;src:url(data:font/woff2;base64,${font})}body{margin:0;display:grid;place-items:center;height:100vh;background:radial-gradient(circle at 40% 30%,#266857,#092e2b)}svg{width:${name === "maskable" ? 69 : 87}vw;overflow:visible;transform:rotate(-6deg) skew(-8deg);filter:drop-shadow(0 1vw #071e20)}</style>` +
        home.match(/<svg class="logo"[\s\S]*?<\/svg>/)[0],
    );
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "public/" + name + ".png" });
  }
} finally {
  await browser.close();
}
