import { writeFileSync, mkdirSync } from "node:fs";
const dir = "assets/sounds/";
mkdirSync(dir, { recursive: true });
let seed = 37;
const noise = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
const sine = (freq, t) => Math.sin(2 * Math.PI * freq * t);
const tone = (t, f, d) =>
  t < 0
    ? 0
    : Math.min(t * 150, 1) *
      Math.exp(-t * d) *
      (sine(f, t) + 0.22 * sine(f * 2.002, t) + 0.07 * sine(f * 3, t));
function render(name, seconds, fn) {
  const rate = 22050,
    n = Math.round(seconds * rate),
    buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF");
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(2 * rate, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 2, 40);
  let low = 0;
  for (let i = 0; i < n; i++) {
    low = 0.8 * low + 0.2 * noise();
    let t = i / rate;
    buf.writeInt16LE(
      Math.round(
        19000 * Math.tanh(fn(t, low)) * Math.min(1, (n - i) / 280, i / 50),
      ),
      44 + i * 2,
    );
  }
  writeFileSync(dir + name + ".wav", buf);
}
render("tap", 0.14, (t) => tone(t, 550, 36) * 0.43 + tone(t, 1100, 60) * 0.14);
render("pop", 0.2, (t) => tone(t, 210 + t * 600, 21) * 0.7);
render(
  "flour",
  0.32,
  (t, l) => tone(t, 137 - 135 * t, 19) + l * Math.exp(-9 * t),
);
render(
  "bell",
  1.35,
  (t) => tone(t, 988, 4) * 0.52 + tone(t - 0.095, 1318, 5) * 0.36,
);
render(
  "pour",
  0.42,
  (t, l) =>
    l * Math.sin(t * 7.5) * 0.65 +
    0.13 * tone(t, 240 + 80 * Math.sin(t * 31), 6),
);
render(
  "box",
  0.4,
  (t, l) =>
    (l + 0.4 * noise()) *
      (Math.exp(-t * 22) + Math.exp(-Math.abs(t - 0.2) * 42)) +
    tone(t - 0.18, 150, 23),
);
render("fire", 0.68, (t, l) => l * Math.sin(t * 4.6) * (0.7 + noise() * 0.38));
render(
  "cat",
  0.61,
  (t) => tone(t, 455 + 65 * Math.sin(6 * t), 3) * Math.sin(t * 5) * 0.7,
);
render(
  "sale",
  0.85,
  (t) =>
    0.44 * (tone(t, 659, 7) + tone(t - 0.09, 830, 7) + tone(t - 0.18, 988, 7)),
);
const notes = [
  16, 19, 23, 26, 24, 23, 19, 14, 12, 16, 19, 23, 21, 19, 16, 12, 17, 21, 24,
  28, 26, 24, 21, 17, 14, 17, 21, 24, 23, 19, 14, 11,
];
render("music", 16, (t) => {
  let n = Math.floor(t * 2),
    v = 0;
  for (let i = Math.max(0, n - 4); i <= n; i++) {
    let a = t - i / 2;
    v += tone(a, 110 * 2 ** (notes[i] / 12), 4) * 0.25;
    if (i % 2 === 0)
      v += 0.28 * tone(a, 110 * 2 ** ([7, 0, 5, 7][i >> 3] / 12), 3);
  }
  return v * Math.min(1, 16 - t);
});
