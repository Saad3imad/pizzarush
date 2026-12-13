let ctx: AudioContext | undefined;
export const prefs = {
  master: 80,
  environment: 40,
  effects: 60,
  music: 0,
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
  effects[k]?.forEach((hz, j) => tone(hz, prefs.effects, j * 0.085));
}
let beat = 0;
setInterval(() => {
  if (document.hidden || !prefs.music) return;
  const scale = [
    262, 330, 392, 494, 440, 392, 330, 294, 196, 294, 392, 440, 494, 392, 294,
    330,
  ];
  tone(scale[beat++ % 16], prefs.music * 0.35, 0, 0.29);
  if (beat % 2) tone(beat % 16 < 8 ? 131 : 98, prefs.music * 0.42, 0, 0.39);
}, 223);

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
