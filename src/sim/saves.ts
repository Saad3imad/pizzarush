import { Business } from "./engine";
import { Config, clone, valid } from "./world";
export type Snapshot = {
  version: 2;
  name: string;
  saved: string;
  business: Record<string, unknown>;
};
export function snapshot(b: Business): Snapshot {
  if (b.phase === "open") throw Error("Save after closing or during planning");
  return {
    version: 2,
    name: b.config.name,
    saved: new Date().toISOString(),
    business: clone(b) as unknown as Record<string, unknown>,
  };
}
export function restore(input: unknown) {
  const data = input as Snapshot;
  if (!data || ![1, 2].includes(data.version) || !data.business)
    throw Error("Unsupported save version");
  const raw = data.business as unknown as Business;
  const c = raw.config;
  if (
    !c ||
    !Array.isArray(c.fixtures) ||
    !Array.isArray(c.workers) ||
    !c.settings ||
    !c.recipes?.some(
      (r) => r.parts.every((n) => typeof n === "string") && r.price > 0,
    ) ||
    !Number.isFinite(raw.cash)
  )
    throw Error("Invalid save");
  if (
    c.fixtures.length > 250 ||
    c.workers.length > 16 ||
    c.recipes.length > 100
  )
    throw Error("Save exceeds supported size");
  const finite = (n: unknown, min: number, max: number) =>
    typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
  if (
    !finite(c.settings.duration, 30, 1800) ||
    !finite(c.settings.interval, 0.5, 120) ||
    !finite(c.settings.patience, 10, 600) ||
    !finite(c.settings.seed, 0, 4294967295) ||
    !finite(c.width, 6, 18) ||
    !finite(c.depth, 6, 14)
  )
    throw Error("Invalid simulation settings");
  if (
    c.fixtures.some(
      (s) =>
        !Number.isInteger(s.x) ||
        !Number.isInteger(s.z) ||
        ![0, 90, 180, 270].includes(s.rotation) ||
        !Array.isArray(s.bases) ||
        (s.overrides &&
          Object.entries(s.overrides).some(
            ([k, v]) =>
              !["time", "capacity", "operating"].includes(k) ||
              !finite(v, k === "operating" ? 0 : 0.1, 500),
          )),
    )
  )
    throw Error("Invalid equipment");
  if (
    c.workers.some(
      (w) =>
        !finite(w.speed, 1, 10) ||
        !finite(w.skill, 0.5, 3) ||
        !finite(w.accuracy, 0, 1) ||
        !finite(w.wage, 0, 500),
    )
  )
    throw Error("Invalid employee");
  if (
    !c.inventory ||
    Object.values(c.inventory).some((n) => !finite(n, 0, 1000000)) ||
    c.recipes.some((r) =>
      r.parts.some(
        (n) =>
          ![
            "Dough",
            "Sauce",
            "Cheese",
            "Pepperoni",
            "Mushroom",
            "Pepper",
            "Olive",
            "Onion",
          ].includes(n),
      ),
    )
  )
    throw Error("Invalid inventory or recipe");
  const ids = [...c.fixtures, ...c.workers].map((s) => s.id);
  if (
    new Set(ids).size !== ids.length ||
    ids.some((id) => typeof id !== "string" || !/^[-a-zA-Z0-9]+$/.test(id))
  )
    throw Error("Invalid entity identifiers");
  if (
    !Array.isArray(raw.ledger) ||
    !Array.isArray(raw.reports) ||
    raw.ledger.some(
      (t) => ![t.cash, t.expense, t.revenue, t.balance].every(Number.isFinite),
    )
  )
    throw Error("Invalid financial history");
  if (
    Math.abs(5000 + raw.ledger.reduce((n, t) => n + t.cash, 0) - raw.cash) >
    0.01
  )
    throw Error("Cash does not reconcile with ledger");
  const err = valid(c);
  if (err) throw Error(err);
  if (!["career", "sandbox"].includes(raw.mode) || raw.phase === "open")
    throw Error("Save must be between shifts");
  return Object.assign(new Business(raw.mode, c), clone(raw), {
    locks: {},
    reserved: {},
    acc: 0,
    paused: false,
  });
}
const key = "pizzaRushTycoonV2";
export function slots(): Record<string, Snapshot> {
  try {
    const a = JSON.parse(localStorage.getItem(key) || "{}");
    return a && typeof a === "object" ? a : {};
  } catch {
    return {};
  }
}
export function save(slot: string, b: Business) {
  const all = slots();
  all[slot] = snapshot(b);
  localStorage.setItem(key, JSON.stringify(all));
}
export function load(slot: string) {
  return restore(slots()[slot]);
}
export type Experiment = {
  id: string;
  name: string;
  config: Config;
  report?: ReturnType<Business["report"]>;
};
export function experiments(): Experiment[] {
  try {
    const a = JSON.parse(localStorage.getItem("pizzaExperimentsV2") || "[]");
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}
export function storeExperiments(a: Experiment[]) {
  localStorage.setItem("pizzaExperimentsV2", JSON.stringify(a));
}
export function runExperiment(e: Experiment, seed = e.config.settings.seed) {
  const c = clone(e.config);
  c.settings.seed = seed;
  const b = new Business("sandbox", c);
  b.open();
  return b.run();
}
