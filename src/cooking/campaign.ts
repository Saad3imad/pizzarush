import { reward, tune } from "./district";
import { Business } from "../sim/engine";
import { Config, clone, valid, Fixture } from "../sim/world";
import { catalog, equipment, EquipmentDef, portionCosts } from "../sim/catalog";
import {
  Assistant,
  assistantCosts,
  AssistantType,
  CookingSession,
  kitchen,
  Layout,
  ShiftResult,
} from "./session";
// Gameplay prices are deliberately separate from the retired business simulation's balance.
export const prices: Record<string, number> = {
  drinks: 110,
  dessert: 110,
  bread: 110,
  wings: 110,
  washer: 110,
  check: 110,
  roller: 170,
  slice: 140,
  delivery: 150,
  drive: 250,
  cut: 190,
  prep: 150,
  advanced: 300,
  oven: 350,
  double: 700,
  commercial: 1000,
  conveyor: 1500,
  box: 150,
  autoBox: 500,
  serve: 100,
  fridge: 250,
  largeFridge: 450,
  rack: 150,
  flow: 600,
  doughMachine: 500,
  sauceMachine: 300,
  cheeseMachine: 300,
  fastOven: 550,
  finished: 100,
  bin: 0,
};
export const price = (type: string) =>
  prices[type] ?? (type.startsWith("ingredient") ? 60 : 75);
export class Campaign {
  builder: Business;
  money = 500;
  shift = 1;
  assistants: Assistant[] = [];
  results: ShiftResult[] = [];
  layouts: Layout[] = [];
  prepaid = 0;
  flowModes: Record<string, number> = {};
  session?: CookingSession;
  activeLayout?: string;
  name = "Career 1";
  constructor(
    public mode: "career" | "sandbox" = "career",
    config = kitchen(mode === "sandbox"),
  ) {
    if (mode === "sandbox") this.name = "Sandbox";
    this.builder = new Business("sandbox", config);
    this.builder.cash = this.money;
  }
  get config() {
    return this.builder.config;
  }
  get bankrupt() {
    return (
      this.mode === "career" &&
      this.money < 0 &&
      this.results.length >= 2 &&
      this.results.slice(-2).every((r) => r.finalMoney < 0)
    );
  }
  get stage() {
    return Math.min(5, 1 + Math.floor((this.shift - 1) / 2));
  }
  affordable(cost: number) {
    return (
      (this.mode === "sandbox" && this.config.settings.unlimited) ||
      this.money >= cost
    );
  }
  placement(type: string, x: number, z: number, rotation: number, id?: string) {
    const d = equipment(type);
    if (this.mode === "career" && d.unlock > this.stage)
      throw Error("Unlocks after shift " + (d.unlock - 1) * 2);
    const cost = id ? 0 : price(type);
    if (!this.affordable(cost))
      throw Error("You need $" + cost + " to buy this");
    this.builder.cash = this.money;
    this.builder.config.settings.unlimited =
      this.mode === "sandbox" && this.config.settings.unlimited;
    this.builder.edit(
      (c) => {
        if (id)
          Object.assign(
            c.fixtures.find((s) => s.id === id)!,
            { x, z, rotation },
          );
        else
          c.fixtures.push({
            id: "s" + Date.now().toString(36) + c.fixtures.length,
            type,
            x,
            z,
            rotation,
            broken: false,
            occupied: 0,
            busyTime: 0,
            bases: [],
          });
      },
      cost,
      d.name,
    );
    this.money = this.builder.cash;
  }
  sell(id: string) {
    const f = this.config.fixtures.find((s) => s.id === id)!;
    this.builder.cash = this.money;
    this.builder.edit(
      (c) => {
        c.fixtures = c.fixtures.filter((s) => s.id !== id);
      },
      -price(f.type) * 0.6,
    );
    this.money = this.builder.cash;
  }
  undo(redo = false) {
    this.builder.cash = this.money;
    this.builder.undo(redo);
    this.money = this.builder.cash;
  }
  get expansionCost() {
    return this.mode === "career"
      ? 400 - 100 * Math.max(0, this.stage - 3)
      : 400;
  }
  expand() {
    if (this.config.width >= 18) throw Error("Maximum kitchen width reached");
    if (!this.affordable(this.expansionCost))
      throw Error("Expansion costs $" + this.expansionCost);
    this.builder.cash = this.money;
    this.builder.edit(
      (c) => {
        c.width++;
      },
      this.expansionCost,
      "Kitchen expansion",
    );
    this.money = this.builder.cash;
  }
  hire(type: AssistantType) {
    if (this.assistants.length >= 4)
      throw Error("Up to four assistants can help the chef");
    const cost = assistantCosts[type].hire;
    if (!this.affordable(cost)) throw Error("Hiring costs $" + cost);
    this.money -= cost;
    this.assistants.push({
      id: "helper" + Date.now().toString(36) + this.assistants.length,
      type,
      speed: 4.5,
      enabled: true,
      preparation: "Sauce",
      oven: "Both",
    });
    this.assistants.at(-1)!.preparation = "Sauce";
  }
  buyStock(n: string, cost: number, amount = 20) {
    if (!this.affordable(cost * amount)) throw Error("Not enough money");
    const stored = Object.values(this.config.inventory).reduce(
        (a, b) => a + b,
        0,
      ),
      capacity =
        160 +
        this.config.fixtures
          .filter((f) => equipment(f).kind === "storage")
          .reduce((n, f) => n + equipment(f).capacity, 0);
    if (stored + amount > capacity)
      throw Error("Storage is full • add a refrigerator");
    this.money -= cost * amount;
    this.prepaid += cost * amount;
    this.config.inventory[n] = (this.config.inventory[n] || 0) + amount;
  }
  open() {
    if (!this.config.recipes.some((r) => r.enabled))
      throw Error("Select at least one recipe");
    if (
      !this.config.fixtures.some((s) => equipment(s).kind === "prep") ||
      !this.config.fixtures.some((s) => equipment(s).kind === "oven") ||
      !this.config.fixtures.some((s) => equipment(s).kind === "serve")
    )
      throw Error("Keep a preparation counter, oven and serving counter");
    const error = valid(this.config);
    if (error) throw Error(error);
    if (this.bankrupt) throw Error("Bankruptcy • start a new career");
    if (this.config.brand) tune(this.config, this.shift);
    this.session = new CookingSession(
      this.config,
      this.assistants,
      this.shift,
      this.mode,
      this.money,
    );
    this.session.prepaid = this.prepaid;
    this.session.flowMode = clone(this.flowModes);
    return this.session;
  }
  close() {
    const s = this.session!;
    const report = s.finish();
    if (!this.results.includes(report)) {
      if (this.config.brand)
        reward(this.config.brand, report, s.best, s.guests);
      this.money = report.finalMoney;
      this.prepaid = Math.max(
        0,
        this.prepaid - s.chefs.reduce((n, a) => n + a.stats.foodCost, 0),
      );
      this.config.inventory = clone(s.config.inventory);
      this.results.push(report);
      const layout = this.layouts.find((l) => l.id === this.activeLayout);
      if (layout) layout.attempts.push(clone(report));
    }
    return report;
  }
  next() {
    this.shift++;
    this.session = undefined;
    if (this.mode === "career") {
      this.config.settings.interval = Math.max(
        6,
        14 - this.results.filter((r) => r.completed > 0).length * 1.1,
      );
      this.config.settings.patience = Math.max(30, 55 - (this.shift - 1) * 1.5);

      if (this.shift === 4)
        this.config.recipes.push(
          {
            id: "extra",
            name: "Extra cheese",
            parts: ["Dough", "Sauce", "Cheese", "Cheese"],
            price: 16,
            weight: 1,
            enabled: true,
          },
          {
            id: "no-cheese",
            name: "No cheese",
            parts: ["Dough", "Sauce", "Pepperoni", "Pepper"],
            price: 16,
            weight: 1,
            enabled: true,
          },
        );
    }
    this.builder.cash = this.money;
  }
  saveLayout(name: string) {
    const l: Layout = {
      id: Date.now().toString(36),
      name: name.slice(0, 60),
      config: clone(this.config),
      assistants: clone(this.assistants),
      attempts: [],
    };
    this.layouts.push(l);
    this.activeLayout = l.id;
    return l;
  }
  loadLayout(id: string) {
    const l = this.layouts.find((l) => l.id === id)!;
    if (!l) throw Error("Layout not found");
    this.builder = new Business("sandbox", l.config);
    this.assistants = clone(l.assistants);
    this.activeLayout = id;
    this.session = undefined;
  }
  duplicate(id: string) {
    const l = this.layouts.find((l) => l.id === id)!;
    const copy = {
      ...clone(l),
      id: Date.now().toString(36),
      name: l.name + " copy",
      attempts: [],
    };
    this.layouts.push(copy);
    return copy;
  }
  snapshot() {
    return {
      version: 3,
      mode: this.mode,
      name: this.name,
      money: this.money,
      shift: this.shift,
      config: clone(this.config),
      assistants: clone(this.assistants),
      results: clone(this.results),
      layouts: clone(this.layouts),
      flowModes: clone(this.flowModes),
      prepaid: this.prepaid,
      activeLayout: this.activeLayout,
    };
  }
  static restore(raw: unknown) {
    const r = raw as ReturnType<Campaign["snapshot"]>;
    if (
      !r ||
      r.version !== 3 ||
      !["career", "sandbox"].includes(r.mode) ||
      !Number.isFinite(r.money) ||
      !Number.isInteger(r.shift) ||
      r.shift < 1 ||
      !r.config ||
      !Array.isArray(r.assistants) ||
      r.assistants.length > 4 ||
      !Array.isArray(r.results) ||
      !Array.isArray(r.layouts)
    )
      throw Error("Invalid cooking save");
    const cfg = r.config;
    const finite = (n: unknown, min: number, max: number) =>
      typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
    if (
      !Number.isInteger(cfg.width) ||
      !Number.isInteger(cfg.depth) ||
      !finite(cfg.width, 6, 18) ||
      !finite(cfg.depth, 6, 14) ||
      !cfg.settings ||
      (cfg.settings.curve !== undefined &&
        (!Array.isArray(cfg.settings.curve) ||
          cfg.settings.curve.length !== 8 ||
          cfg.settings.curve.some((x) => !finite(x, 0, 3)))) ||
      (["walkers", "traffic", "startHour", "capacity"] as const).some(
        (key, i) => {
          const n = cfg.settings[key];
          return (
            n !== undefined &&
            (!Number.isInteger(n) ||
              !finite(n, [0, 0, 8, 1][i], [25, 12, 21, 12][i]))
          );
        },
      ) ||
      !finite(cfg.settings.duration, 30, 600) ||
      !finite(cfg.settings.interval, 3, 60) ||
      !finite(cfg.settings.patience, 15, 180) ||
      !finite(cfg.settings.seed, 0, 4294967295) ||
      !Array.isArray(cfg.fixtures) ||
      cfg.fixtures.length > 180 ||
      !Array.isArray(cfg.recipes) ||
      cfg.recipes.length > 40 ||
      cfg.recipes.some(
        (recipe) =>
          !Array.isArray(recipe.parts) ||
          recipe.parts.length > 12 ||
          recipe.parts.some((n) => !Object.hasOwn(portionCosts, n)),
      )
    )
      throw Error("Invalid kitchen settings");
    if (
      cfg.fixtures.some(
        (f) =>
          !Number.isInteger(f.x) ||
          !Number.isInteger(f.z) ||
          ![0, 90, 180, 270].includes(f.rotation),
      ) ||
      new Set(cfg.fixtures.map((f) => f.id)).size !== cfg.fixtures.length ||
      r.layouts.some(
        (l) =>
          !l ||
          typeof l.name !== "string" ||
          !Array.isArray(l.attempts) ||
          !Array.isArray(l.assistants) ||
          !l.config,
      )
    )
      throw Error("Invalid layout data");
    const err = valid(r.config);
    if (err) throw Error(err);
    if (
      r.config.fixtures.some((s) => !/^[-a-zA-Z0-9]+$/.test(s.id)) ||
      !Object.values(r.config.inventory).every(
        (n) => Number.isFinite(n) && n >= 0,
      ) ||
      r.assistants.some(
        (a) =>
          !["Dough", "Oven", "Packaging", "Stock", "Preparation"].includes(
            a.type,
          ),
      )
    )
      throw Error("Invalid kitchen data");
    const c = new Campaign(r.mode, r.config);
    Object.assign(c, {
      name: r.name,
      money: r.money,
      shift: r.shift,
      assistants: clone(r.assistants),
      results: clone(r.results),
      layouts: clone(r.layouts),
      prepaid: r.prepaid || 0,
      flowModes: r.flowModes || {},
      activeLayout: r.activeLayout,
    });
    return c;
  }
}
export function cookingSaves(): Record<
  string,
  ReturnType<Campaign["snapshot"]>
> {
  try {
    return JSON.parse(localStorage.getItem("doughCo1") || "{}");
  } catch {
    return {};
  }
}
export function persist(c: Campaign, slot = c.name) {
  const all = cookingSaves();
  c.name = slot;
  all[slot] = c.snapshot();
  localStorage.setItem("doughCo1", JSON.stringify(all));
}
