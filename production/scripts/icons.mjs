import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";
const src = readFileSync("src/marks.tsx", "utf8");
let paths = src
  .slice(
    src.indexOf("<G ", src.indexOf("export function Biscuit")),
    src.lastIndexOf("</Svg>"),
  )
  .replaceAll("<G ", "<g ")
  .replaceAll("</G>", "</g>")
  .replaceAll("<Path", "<path")
  .replaceAll("strokeWidth", "stroke-width")
  .replaceAll("strokeLinecap", "stroke-linecap")
  .replaceAll("strokeLinejoin", "stroke-linejoin")
  .replace(/\{([.\d]+)\}/g, '"$1"');
const emblem = (r) =>
  '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 128 128"><rect width="128" height="128" fill="#184333"/><g transform="translate(64 66) scale(' +
  r +
  ') translate(-64 -64)">' +
  paths +
  "</g></svg>";
mkdirSync("web/public", { recursive: true });
writeFileSync("assets/biscuit.svg", emblem(0.99));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const page = await browser.newPage();
  for (const [name, size] of Object.entries({
    icon: 1024,
    touch: 180,
    "app-192": 192,
    "app-512": 512,
    maskable: 512,
  })) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      "<style>body{margin:0}svg{width:100%;height:100%}</style>" +
        emblem(name === "maskable" ? 0.78 : 0.99),
    );
    await page.screenshot({
      path: name === "icon" ? "assets/icon.png" : "web/public/" + name + ".png",
    });
  }
} finally {
  await browser.close();
}
