let ctx: AudioContext | undefined;
export const prefs = {
  master: 80,
  environment: 40,
  effects: 60,
  music: 24,
  quality: 1,
  ratio: 1,
};
try {
  Object.assign(prefs, JSON.parse(localStorage.pizzaPrefs || "{}"));
} catch {}
export function unlock() {
  if (!window.AudioContext) return;
  ctx ??= new AudioContext();
  void ctx.resume();
}
function tone(hz: number, vol: number, delay = 0, dur = 0.17) {
  if (!ctx || !vol) return;
  const o = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime + delay;
  o.type = "triangle";
  o.frequency.value = hz;
  o.connect(gain);
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.0001, vol * prefs.master * 0.00002),
    t + 0.009,
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t);
  o.stop(t + dur);
}
const effects: Record<string, number[]> = {
  purr: [330, 492, 440, 367],
  knead: [120, 84],
  fire: [170, 250, 195],
  chop: [500, 275],
  water: [392, 560, 790],
  combo: [523, 659, 784, 1046, 1318],
  pop: [416, 554],
  bad: [210, 131],
  order: [699, 880],
  ding: [987, 1318],
  win: [523, 659, 784, 1047],
  finish: [392, 523, 659, 784, 1047, 1318],
  tick: [660],
  door: [1100, 1470],
  happy: [620, 932],
  pack: [330, 280],
};
export function sound(k: string) {
  if (ctx && ["fire", "pack", "chop", "water", "knead"].includes(k)) {
    const duration = k === "fire" ? 0.48 : k === "water" ? 0.27 : 0.085;
    const buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * duration),
      ctx.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++)
      samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 2;
    const player = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    player.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = (
      { fire: 2800, water: 800, knead: 170, pack: 1200, chop: 650 } as Record<
        string,
        number
      >
    )[k];
    gain.gain.value = prefs.master * prefs.effects * 0.000025;
    player.connect(filter).connect(gain).connect(ctx.destination);
    player.start();
  }
  effects[k]?.forEach((hz, j) => tone(hz, prefs.effects, j * 0.085));
}
let beat = 0,
  theme = 0,
  fast = false,
  next = 0;
export function musicScene(i: number, rush: boolean) {
  theme = i;
  fast = rush;
}
setInterval(() => {
  if (!ctx || document.hidden || !prefs.music || ctx.currentTime < next) return;
  const key = [0, 2, -3, 5, 7, 4, -2, 3, -5, 9][theme],
    pulse = (fast ? 0.154 : 0.23) + (theme % 4) * 0.012;
  next = ctx.currentTime + pulse;
  const riff = [
    [0, 4, 7, 11, 9, 7, 4, 2],
    [0, 3, 7, 10, 12, 7, 3, 5],
    [7, 9, 12, 16, 14, 9, 7, 4],
    [12, 7, 4, 0, 2, 4, 7, 11],
  ][theme % 4];
  const root = 196 * 2 ** ((key + [0, 5, 7, 0][Math.floor(beat / 8) % 4]) / 12);
  if (beat % 4 !== 3 || fast)
    tone(
      root * 2 ** (riff[beat % 8] / 12),
      prefs.music * 0.31,
      0,
      pulse * 1.65,
    );
  if (beat % 4 === 0) tone(root / 2, prefs.music * 0.45, 0, pulse * 3);
  if (fast && beat % 2) tone(79, prefs.music * 0.3, 0, 0.09);
  beat++;
}, 40);
let layers: GainNode[] = [];
let nextBird = 0,
  nextStep = 0,
  nextCar = 0;
export function ambience(
  night: number,
  rain: boolean,
  outdoor: boolean,
  oven: boolean,
  off = false,
) {
  if (!ctx) return;
  if (!layers.length) {
    const samples = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate);
    const data = samples.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    for (const hz of [145, 420, 3200, 85, 760]) {
      const noise = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        level = ctx.createGain();
      noise.buffer = samples;
      noise.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = hz;
      level.gain.value = 0;
      noise.connect(filter).connect(level).connect(ctx.destination);
      noise.start();
      layers.push(level);
    }
  }
  const now = ctx.currentTime;
  const vol =
    off || document.hidden ? 0 : prefs.environment * prefs.master * 0.0001;
  const street = outdoor ? 1 : 0.55;
  const levels = [
    (0.11 - 0.06 * night) * street,
    0.045 * street * (1 - night),
    rain ? 0.063 : 0,
    oven ? 0.11 : 0,
    0.016 * (1 - 0.6 * night) * street,
  ];
  layers.forEach((gain, i) =>
    gain.gain.setTargetAtTime(vol * levels[i], now, 0.3),
  );
  if (!vol) return;
  if (now > nextCar) {
    nextCar = now + 5 + night * 4;
    layers[0].gain.setTargetAtTime(vol * 0.29 * street, now, 0.05);
  }
  if (now > nextBird) {
    nextBird = now + 5.4;
    tone(1870, (4 * (1 - night) * street * prefs.environment) / 50, 0, 0.11);
    tone(2420, (3 * (1 - night) * street * prefs.environment) / 50, 0.13, 0.13);
  }
  if (now > nextStep) {
    nextStep = now + 0.47;
    tone(116, (4 * street * prefs.environment) / 50, 0, 0.07);
  }
}
