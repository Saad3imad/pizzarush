import { Recipe } from "../sim/catalog";
export type CustomerKind = "Neighbor" | "Commuter" | "Family";
export type Customer = {
  fulfilled?: boolean;
  arrivedAt?: number;
  plannedAt?: number;
  impatient?: boolean;
  collected?: boolean;
  stage?: "sidewalk" | "outside" | "queue" | "pickup" | "receiving" | "exit";
  id: number;
  name: string;
  kind: CustomerKind;
  x: number;
  z: number;
  path: { x: number; z: number }[];
  state: "entering" | "ordering" | "waiting" | "leaving" | "gone";
  order?: number;
  placedAt?: number;
  talk: number;
  request: string;
};
export function demandGap(
  random: () => number,
  mean: number,
  time: number,
  duration: number,
  difficulty = "Busy",
  variable = true,
) {
  if (!variable) return mean;
  const progress = time / duration;
  const peak = progress > 0.35 && progress < 0.75 ? 0.65 : 1.1;
  const multiplier =
    difficulty === "Rush" ? 0.7 : difficulty === "Relaxed" ? 1.3 : 1;
  const irregular = Math.max(
    0.28,
    Math.min(2.4, -Math.log(Math.max(0.0001, 1 - random()))),
  );
  return Math.max(2, mean * peak * multiplier * irregular);
}
export function customize(
  recipe: Recipe,
  available: Set<string>,
  random: () => number,
  chance: number,
) {
  const result = {
    name: recipe.name,
    parts: [...recipe.parts],
    price: recipe.price,
  };
  if (random() >= chance) return result;
  const options: string[] = [];
  if (result.parts.includes("Cheese"))
    options.push("Extra cheese", "No cheese");
  if (available.has("Pepperoni"))
    options.push(
      result.parts.includes("Pepperoni") ? "Extra pepperoni" : "Add pepperoni",
    );
  for (const n of ["Mushroom", "Pepper", "Olive", "Onion"])
    if (available.has(n))
      options.push(result.parts.includes(n) ? "No " + n : "Add " + n);
  const change = options[Math.floor(random() * options.length)];
  if (!change) return result;
  const n = change.toLowerCase().includes("cheese")
    ? "Cheese"
    : change.toLowerCase().includes("pepperoni")
      ? "Pepperoni"
      : change.split(" ").slice(1).join(" ");
  if (change.startsWith("No "))
    result.parts = result.parts.filter((p) => p !== n);
  else if (
    result.parts.filter((p) => p === n).length <
    (n === "Cheese" || n === "Pepperoni" ? 2 : 1)
  )
    result.parts.push(n);
  else return result;
  result.name = recipe.name + " · " + change.toLowerCase();
  result.price += change.startsWith("No ") ? 0 : 2;
  return result;
}
export function patienceFor(
  kind: CustomerKind,
  base: number,
  bundle: number,
  parts: number,
  difficulty = "Busy",
) {
  const factor = kind === "Commuter" ? 0.72 : kind === "Family" ? 1.3 : 1;
  return Math.max(
    22,
    Math.round(
      base *
        factor *
        (difficulty === "Rush" ? 0.85 : difficulty === "Relaxed" ? 1.2 : 1) +
        (bundle - 1) * 14 +
        Math.max(0, parts - 3) * 2,
    ),
  );
}

import type { Settings } from "../sim/world";
export const profiles = [
  "Quiet",
  "Normal",
  "Busy",
  "Lunch rush",
  "Dinner rush",
  "Custom",
];
export function hour(s: Settings, t: number) {
  const start = s.startHour ?? 8;
  return start + (22 - start) * Math.min(1, t / s.duration);
}
export function clock(h: number) {
  const m = Math.floor(h * 60);
  return (
    (Math.floor(m / 60) % 12 || 12) +
    ":" +
    String(m % 60).padStart(2, "0") +
    (h >= 12 ? " PM" : " AM")
  );
}
export const defaultCurve = [0.53, 0.86, 1.84, 1.12, 0.72, 1.7, 1.44, 0.32];
export function demandAt(h: number, profile = "Normal", custom = defaultCurve) {
  const curve = profile === "Custom" ? custom : defaultCurve;
  const i = Math.max(0, Math.min(6, Math.floor((h - 8) / 2)));
  const density =
    curve[i] +
    (curve[i + 1] - curve[i]) * Math.max(0, Math.min(1, (h - 8) / 2 - i));
  if (profile === "Custom") return density;
  if (profile === "Lunch rush" || profile === "Dinner rush")
    return (
      density *
      (0.8 +
        Math.max(0, 1 - Math.abs(h - (profile === "Lunch rush" ? 12 : 18)) / 3))
    );
  return density * (profile === "Quiet" ? 0.62 : profile === "Busy" ? 1.45 : 1);
}
// Integrate demand in quarter-second steps so a long lull cannot skip a peak.
export function schedule(s: Settings) {
  if (!(s.interval > 0) || !(s.duration > 0 && s.duration <= 600))
    throw Error("Invalid demand timing");
  let seed = s.seed;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const times = [0];
  let t = 0;
  while (t < s.duration) {
    if (s.variableDemand === false) t += s.interval;
    else {
      let gap = demandGap(random, s.interval, 0, 1, s.difficulty) / 1.1;
      const start = t;
      while (t < s.duration && gap > 0) {
        gap -=
          0.25 *
          demandAt(hour(s, t), s.profile, s.curve) *
          (s.events && t > s.duration * 0.6 ? 1.54 : 1);
        t += 0.25;
      }
      t = Math.max(start + 2, t);
    }
    if (t < s.duration) times.push(t);
  }
  return times;
}
