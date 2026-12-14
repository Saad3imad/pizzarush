// Render the original bakery badge at each platform's required resolution.
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
for (const [name, size] of [
  ["apple-touch-icon", 180],
  ["icon-192", 192],
  ["icon-512", 512],
  ["maskable", 512],
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
<defs><linearGradient id="sky" x2=".25" y2="1"><stop stop-color="#268b68"/><stop offset="1" stop-color="#072f2b"/></linearGradient></defs><rect width="256" height="256" fill="url(#sky)"/>
<g transform="translate(128 128) scale(${name === "maskable" ? 0.83 : 1}) rotate(-7) translate(-128 -128)">
<g stroke="#603221" stroke-width="6" stroke-linejoin="round"><path fill="#fdad38" d="M46 132L49 52Q51 38 64 46L97 71Q128 63 165 71L198 45Q211 37 212 53L211 130C231 224 31 224 46 132Z"/>
<path fill="#fff2d1" d="M81 86Q43 45 91 37Q121 2 151 35Q210 24 176 87Q132 69 81 86Z"/>
<path fill="#fff9e9" d="M77 75Q128 59 179 75L174 94Q128 81 82 94Z"/></g>
<g fill="#382520"><ellipse cx="92" cy="122" rx="9" ry="13"/><ellipse cx="164" cy="122" rx="9" ry="13"/></g>
<path fill="#ffeacc" d="M80 164Q88 134 128 126Q168 134 176 164L128 189Z"/>
<path d="M119 132Q128 128 137 132L128 142Z" fill="#6b3024"/>
<path d="M45 187Q128 129 211 187L128 237Z" fill="#ffca42" stroke="#72311c" stroke-width="6" stroke-linejoin="round"/>
<path d="M47 184Q128 131 209 184" fill="none" stroke="#a43c1b" stroke-width="24" stroke-linecap="round"/>
<path d="M47 180Q128 127 209 180" fill="none" stroke="#ff9749" stroke-width="16" stroke-linecap="round"/>
<g fill="#d53424"><circle cx="104" cy="185" r="13"/><circle cx="154" cy="181" r="13"/><circle cx="133" cy="209" r="12"/></g>
<g fill="#fff2d1" stroke="#713b24" stroke-width="5"><ellipse cx="64" cy="174" rx="19" ry="15"/><ellipse cx="192" cy="174" rx="19" ry="15"/></g></g></svg>`);
  await page.screenshot({ path: "public/" + name + ".png" });
}
await browser.close();
