const paths = {
  play: "M5 3Q5 1 8 2L22 11Q24 12 22 14L8 22Q5 24 5 21Z",
  practice:
    "M6 17V13A5 5 0 0 1 6 3.6A7 7 0 0 1 18 3.6A5 5 0 0 1 18 13V17ZM6 19H18V23H6Z",
  settings:
    "M10 0h4l1 3 2 1 3-1 2 3-2 3 1 2 3 1-1 4-3 .5-1 2 .4 3-4 2-2-2h-3l-2 2-4-2 .5-3-1-2L0 15v-4l3-1 1-2-2-3 3-3 3 2 1-1ZM12 7.5a4.5 4.5 0 1 0 .01 9A4.5 4.5 0 0 0 12 7.5",
  fullscreen:
    "M1 1h9v3H4v6H1ZM14 1h9v9h-3V4h-6ZM1 14h3v6h6v3H1ZM20 14h3v9h-9v-3h6Z",
  pause: "M5 3h5v18H5ZM14 3h5v18h-5Z",
};
export const icon = (k: keyof typeof paths) =>
  `<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${paths[k]}"/></svg>`;
export const home = `<section id="home"><svg class="logo" viewBox="0 0 420 278" aria-label="Pizza Rush" role="img">
<g fill="#ffc33d"><path d="M13 65l-5-24 17 17 7-36 7 37zM379 170l39-4-33 18zm-2 22 32 6-38 6z"/><path d="M385 14q0 22 17 22-17 0-17 21 0-21-17-21 17 0 17-22M29 222q0 20 16 20-16 0-16 21 0-21-16-21 16 0 16-20"/></g>
<g stroke-linejoin="round" font-family="Barlow Condensed" font-weight="900" font-size="180" text-anchor="middle" letter-spacing="0">
${["PIZZA", "RUSH"].map((word, i) => [0, 1, 2].map((j) => `<text x="209" y="${126 + i * 138 + [10, 8, 0][j]}" textLength="${i ? 335 : 330}" lengthAdjust="spacingAndGlyphs" stroke="${["#79221b", "#d63221", "none"][j]}" stroke-width="${[25, 18, 0][j]}" fill="${j === 2 ? (i ? "#ffca37" : "#fff5d3") : "#d63221"}">${word}</text>`).join("")).join("")}</g>
<path fill="#ffcf3d" d="M0 156h54l-1 13zm8 21h44v11zm17 19h24v8z"/></svg>
<p class="tagline">Same kitchen. Same resources. Better operations.</p>
<button class="btn primary" data-do="play">${icon("play")}Play</button>
<button class="btn" data-do="practice">${icon("practice")}Practice</button></section>
<div class="tools">${tool("settings")}${tool("fullscreen")}</div>`;
export function tool(name: "settings" | "pause" | "fullscreen") {
  return `<button class="tool" aria-label="${name}" title="${name}" data-do="${name}">${icon(name)}</button>`;
}
import { ingredients } from "./game";
const shapes = [
  '<ellipse fill="#ffda97" cx="16" cy="17" rx="14" ry="10"/><path d="M9 16q2-5 7-5" stroke="white" fill="none"/>',
  '<path fill="#d8391a" d="M2 13q2 23 28 0Z"/><ellipse fill="#f94325" cx="16" cy="13" rx="14" ry="6"/>',
  '<path fill="#ffbf15" d="M2 12L20 4Q30 6 30 13V26H2Z"/><path fill="#ffe768" d="M2 12L20 4Q30 6 30 13Z"/><circle cx="12" cy="20" r="2" fill="#e39613"/>',
  '<circle cx="16" cy="16" r="13" fill="#dc341a"/><path stroke="#ffac69" stroke-width="4" d="M11 12h3m4 8h4m-12 1h3m6-10h3"/>',
  '<path d="M13 14L10 28H22L19 14" fill="#ffeac7"/><path fill="#b87a4a" d="M2 17C2-2 30-2 30 17Z"/>',
  '<path fill="#6fb835" d="M16 9C-4-2 1 36 16 27C30 36 36 0 16 9Z"/><path d="M16 10l2-8"/>',
  '<circle cx="16" cy="16" r="10" stroke="#202931" stroke-width="8" fill="none"/>',
  '<path fill="#b44a89" d="M16 2C10 12 3 9 3 19C3 33 29 33 29 19C29 9 20 12 16 2Z"/>',
];
export function symbol(n: string) {
  return `<svg role="img" aria-label="${n}" viewBox="0 0 32 32" stroke="#603722" stroke-width="1.8"><title>${n}</title>${shapes[ingredients.indexOf(n)]}</svg>`;
}
