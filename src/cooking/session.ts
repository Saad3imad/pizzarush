import {
  Customer,
  CustomerKind,
  schedule,
  customize,
  patienceFor,
} from "./demand";
import {
  Game,
  ingredients,
  matches,
  Pizza,
  Station,
  Ticket,
  Point,
} from "../game";
import {
  Config,
  Fixture,
  clone,
  initial,
  path,
  approach,
  blocked,
  worker,
  Worker,
  Product,
} from "../sim/world";
import { equipment, portionCosts, Recipe } from "../sim/catalog";
import { Business } from "../sim/engine";
export const assistantTypes = [
  "Dough",
  "Oven",
  "Packaging",
  "Stock",
  "Preparation",
] as const;
export type AssistantType = (typeof assistantTypes)[number];
export const assistantCosts = {
  Dough: { hire: 200, wage: 30 },
  Oven: { hire: 250, wage: 35 },
  Packaging: { hire: 150, wage: 25 },
  Stock: { hire: 150, wage: 25 },
  Preparation: { hire: 180, wage: 30 },
};
export type Assistant = {
  id: string;
  type: AssistantType;
  speed: number;
  enabled: boolean;
  preparation: "Sauce" | "Cheese";
  oven: "Both" | "Load" | "Retrieve";
};
export type CookPizza = Pizza & { playerMade?: boolean; finished?: boolean };
export type CookTicket = Ticket & {
  side?: string;
  price: number;
  bundle: number;
  remaining: number;
  patience: number;
  deadline: number;
  customer: number;
};
export type Layout = {
  id: string;
  name: string;
  config: Config;
  assistants: Assistant[];
  attempts: ShiftResult[];
};
export type ShiftResult = {
  schedule?: number[];
  visits?: {
    id: number;
    arrivedAt?: number;
    placedAt?: number;
    request: string;
  }[];
  shift: number;
  seed: number;
  duration: number;
  completed: number;
  failed: number;
  incorrect: number;
  accuracy: number | null;
  averageTime: number | null;
  playerDistance: number;
  assistantDistance: number;
  burned: number;
  waste: number;
  consumed: number;
  ovenUtilization: number;
  queue: number;
  earnings: number;
  tips: number;
  reward: number;
  ingredients: number;
  wages: number;
  operating: number;
  expenses: number;
  startingMoney: number;
  finalMoney: number;
  score: number;
  stars: number;
};
export function kitchen(sandbox = false): Config {
  const c = initial(sandbox);
  c.name = sandbox ? "My kitchen" : "Little Basil";
  c.workers = [worker(0)];
  c.workers[0].name = "You";
  c.workers[0].id = "player";
  c.fixtures = c.fixtures.filter(
    (f) => !["ingredient6", "ingredient7"].includes(f.type),
  );
  c.fixtures.push({
    id: "bin",
    type: "bin",
    x: 8,
    z: 3,
    rotation: 0,
    broken: false,
    occupied: 0,
    busyTime: 0,
    bases: [],
  });
  c.fixtures.push({
    id: "finished",
    type: "finished",
    x: 6,
    z: 3,
    rotation: 0,
    broken: false,
    occupied: 0,
    busyTime: 0,
    bases: [],
  });
  c.recipes = c.recipes.map((r, i) => ({
    ...r,
    price: [10, 12, 14][i],
    enabled: true,
  }));
  c.settings = {
    ...c.settings,
    duration: sandbox ? 90 : 300,
    interval: 14,
    patience: 55,
    rent: 3,
    utilities: 2,
    events: false,
    difficulty: "Busy",
    variableDemand: true,
    customChance: 0.35,
  };
  return c;
}
export class Chef extends Game {
  previous?: Point;
  doughReady = false;
  actorId: string;
  assistant?: Assistant;
  idle = 0;
  taskLabel = "Ready";
  yielded = 0;
  constructor(
    public session: CookingSession,
    id: string,
    assistant?: Assistant,
  ) {
    super(3, true);
    this.actorId = id;
    this.assistant = assistant;
    this.orders = session.orders;
    this.history = session.pizzas;
    this.stations = session.targets;
    this.assistant = assistant;
    this.pos =
      id === "player"
        ? { x: 4, z: 3 }
        : { x: 1 + session.chefs.length, z: session.config.depth - 1 };
    if (blocked(session.config, this.pos.x, this.pos.z))
      this.pos = { x: 0, z: session.config.depth - 1 };
    this.active =
      session.config.fixtures.find((f) => equipment(f).kind === "prep")?.id ||
      "";
  }
  override arrive() {}
  override start() {
    const s = this.queue[0]?.s;
    if (!s) return;
    const f = this.session.fixture(s.name);
    const nav = path(this.session.config, this.pos, approach(f));
    if (!nav) {
      this.queue.shift();
      this.say("Station is unreachable");
      this.start();
      return;
    }
    this.path = nav;
    this.duration =
      this.session.duration(this, f) *
      (this.session.config.brand && this.session.config.brand.clean >= 3
        ? 1.4
        : 1);
    this.busy = this.duration;
    this.taskLabel = equipment(f).name;
  }
  override consume(n: string) {
    this.session.take(n);
    super.consume(n);
  }
  override act(s: Station, id?: number) {
    this.session.interact(this, this.session.fixture(s.name), id);
  }
  legacy(s: Station, id?: number) {
    super.act(s, id);
  }
  override make(parts: string[]) {
    return super.make(parts) as CookPizza;
  }
  step(dt: number) {
    this.previous = { ...this.pos };
    this.time = this.session.time;
    this.orders = this.session.orders;
    this.paused = this.session.paused;
    const job = this.queue[0];
    this.walking = !!this.path.length;
    if (!job) {
      this.idle += dt;
      return;
    }
    const next = this.path[0] || job.s,
      dx = next.x - this.pos.x,
      dz = next.z - this.pos.z;
    this.face = Math.atan2(dx, dz);
    this.angle +=
      Math.atan2(
        Math.sin(this.face - this.angle),
        Math.cos(this.face - this.angle),
      ) * Math.min(1, dt * 22);
    if (this.path.length) {
      const d = Math.hypot(dx, dz),
        step = Math.min(d, dt * (this.assistant?.speed || 6));
      this.pos.x += (dx * step) / (d || 1);
      this.pos.z += (dz * step) / (d || 1);
      this.stats.distance += step;
      this.stats.walk += dt;
      this.session.heat[Math.round(this.pos.x) + "," + Math.round(this.pos.z)] =
        (this.session.heat[
          Math.round(this.pos.x) + "," + Math.round(this.pos.z)
        ] || 0) + dt;
      if (step >= d - 1e-8) this.pos = this.path.shift()!;
      return;
    }
    if (job.s.name === "__walk") {
      this.queue.shift();
      this.walking = false;
      this.start();
      return;
    }
    const owner = this.session.locks[job.s.name];
    if (owner && owner !== this.actorId) {
      this.taskLabel = "Waiting for station";
      return;
    }
    this.session.locks[job.s.name] = this.actorId;
    const d = equipment(this.session.fixture(job.s.name));
    if (d.kind === "prep") this.stats.prep += dt;
    if (d.kind === "box") this.stats.pack += dt;
    this.busy -= dt;
    if (this.busy <= 1e-7) {
      try {
        this.act(job.s, job.id);
      } catch (error) {
        this.say((error as Error).message);
      }
      delete this.session.locks[job.s.name];
      this.queue.shift();
      this.start();
    }
  }
}
export class CookingSession {
  config: Config;
  time = 0;
  paused = false;
  done = false;
  orders: CookTicket[] = [];
  pizzas: CookPizza[] = [];
  chefs: Chef[] = [];
  targets: Station[] = [];
  slots: Record<string, CookPizza[]> = {};
  stock: Record<string, number> = {};
  locks: Record<string, string> = {};
  heat: Record<string, number> = {};
  seed: number;
  customers: Customer[] = [];
  planned: number[];
  customerSerial = 0;
  received = 0;
  expired = 0;
  nextArrival = 0;
  income = 0;
  tips = 0;
  reward = 0;
  ovenSeconds = 0;
  queueIntegral = 0;
  startingMoney: number;
  sound = (name: string) => {};
  result?: ShiftResult;
  flowMode: Record<string, number> = {};
  supplyCost = 0;
  prepaid = 0;
  streak = 0;
  checked = new WeakSet<CookPizza>();
  best = 0;
  guests: string[] = [];
  bonusUntil = 0;
  sides: Record<string, number> = {};
  eventAt = false;
  moveTime = 0;
  constructor(
    config: Config,
    public assistants: Assistant[] = [],
    public shift = 1,
    public mode: "career" | "sandbox" = "career",
    money = 500,
  ) {
    this.config = clone(config);
    this.seed = config.settings.seed;
    this.planned = schedule(config.settings);
    this.startingMoney = money;
    for (const f of this.config.fixtures) {
      this.slots[f.id] = [];
      this.targets.push({ name: f.id, x: f.x, z: f.z });
      const d = equipment(f);
      if (d.ingredient)
        this.stock[f.id] = this.config.settings.unlimited
          ? 12
          : Math.min(12, this.config.inventory[d.ingredient] || 0);
      f.occupied = 0;
      f.busyTime = 0;
      f.bases = [];
    }
    this.chefs.push(new Chef(this, "player"));
    for (const assistant of assistants)
      this.chefs.push(new Chef(this, assistant.id, assistant));
    for (const chef of this.chefs) chef.sound = (n) => this.sound(n);
    this.arrive();
  }
  get player() {
    return this.chefs[0];
  }
  fixture(id: string) {
    const f = this.config.fixtures.find((f) => f.id === id);
    if (!f) throw Error("Unknown station");
    return f;
  }
  random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  changeDemand(seconds: number) {
    this.config.settings.interval = seconds;
    this.planned.length = this.customerSerial;
    for (
      let at = this.time + seconds;
      at < this.config.settings.duration;
      at += seconds
    )
      this.planned.push(at);
    this.nextArrival = this.planned[this.customerSerial] ?? Infinity;
  }
  arrive() {
    const first = this.customerSerial === 0,
      id = ++this.customerSerial;
    this.seed = (this.config.settings.seed + Math.imul(id, 2246822519)) >>> 0;
    const kind: CustomerKind = first
      ? "Neighbor"
      : (["Neighbor", "Commuter", "Family"] as const)[
          Math.floor(this.random() * 3)
        ];
    const { width: w, depth: d } = this.config;
    const counter = { x: w - 2, z: d + 0.85 };
    const customer: Customer = {
      id,
      name: ["Ari", "Leila", "Omar", "Mina", "Sam", "Noor", "Jo", "Ravi"][
        (id - 1) % 8
      ],
      kind,
      plannedAt: this.planned[id - 1],
      arrivedAt: this.time,
      x: first ? counter.x : w + 1.15,
      z: first ? counter.z : d - 3,
      stage: first ? undefined : "sidewalk",
      path: first ? [] : [{ x: w + 1.15, z: d + 1.6 }],
      state: first ? "waiting" : "entering",
      talk: 0.8 + this.random(),
      request: "",
    };
    this.customers.push(customer);
    if (first) this.placeOrder(customer, true);
    this.nextArrival = this.planned[id] ?? Infinity;
  }
  placeOrder(c: Customer, first = false) {
    if (c.order) return;
    // Recipe rolls are keyed by the visitor, independent of queue delays.
    this.seed = (this.config.settings.seed + Math.imul(c.id, 2654435761)) >>> 0;
    this.random();
    this.random();
    const menu = this.config.recipes.filter((r) => r.enabled);
    if (!menu.length) return;
    const recipe = menu[first ? 0 : Math.floor(this.random() * menu.length)];
    const available = new Set(
      this.config.fixtures
        .map((s) => equipment(s).ingredient)
        .filter((s): s is string => !!s),
    );
    const choice = first
      ? { name: recipe.name, parts: [...recipe.parts], price: recipe.price }
      : customize(
          recipe,
          available,
          () => this.random(),
          this.config.settings.customChance ?? 0.35,
        );
    const brand = this.config.brand;
    if (brand && !first) {
      const site = brand.site,
        day = (this.shift - 1) % 9;
      const persona = [
        "Student",
        "Regular",
        "Critic",
        "Tourist",
        "VIP",
        "Courier",
        "Office",
        "Family",
      ][c.id % 8];
      c.name += " · " + persona;
      if (c.id % 3 === 0) {
        const special = [
          "Small",
          "Large",
          "Thin crust",
          "Stuffed crust",
          "Half & half",
          "Extra sauce",
          "Plant style",
          "Family combo",
        ][c.id % 8];
        if (special === "Extra sauce") choice.parts.push("Sauce");
        if (special === "Stuffed crust") {
          choice.parts = choice.parts.filter((x) => x !== "Cheese");
          choice.parts.push("Cheese", "Cheese");
        }
        if (special === "Plant style")
          choice.parts = ["Dough", "Sauce", "Pepper", "Mushroom"].filter((x) =>
            available.has(x),
          );
        if (special === "Half & half")
          choice.parts.push(
            ...["Pepperoni", "Mushroom"].filter(
              (x) => available.has(x) && !choice.parts.includes(x),
            ),
          );
        choice.name =
          special + (special === "Plant style" ? "" : " · " + choice.name);
        choice.price += special === "Small" ? -2 : 4;
      }
      if (day === 3 || site === 7 || site === 9 || persona === "VIP")
        choice.price += 6;
      if (day === 6 || persona === "Student") choice.price -= 2;
      if (site === 3 || day === 7 || persona === "Family") c.kind = "Family";
      if (persona === "Office" || persona === "Courier") c.kind = "Commuter";
    }
    const bundle =
      !first &&
      (c.kind === "Family" || this.shift >= 4) &&
      this.random() < (brand?.site === 3 ? 0.75 : 0.35)
        ? 2
        : 1;
    const patience = first
      ? this.config.settings.patience
      : patienceFor(
          c.kind,
          this.config.settings.patience,
          bundle,
          choice.parts.length,
          this.config.settings.difficulty,
        );
    const sides = this.config.fixtures
      .map((f) => f.type)
      .filter((t) => ["drinks", "dessert", "bread", "wings"].includes(t));
    const side =
      brand && !first && sides.length && c.id % 2 === 0
        ? sides[(c.id / 2) % sides.length]
        : undefined;
    if (side) {
      choice.name += " + " + equipment(side).name.split(" ")[0];
      choice.price += 5;
    }
    const order = {
      side,
      id: ++this.received,
      ...choice,
      at: this.time,
      bundle,
      remaining: bundle,
      patience,
      deadline: this.time + patience,
      customer: c.id,
    };
    this.orders.push(order);
    c.order = order.id;
    c.request = choice.name + (bundle > 1 ? " ×" + bundle : "");
    c.placedAt = this.time;
    c.state = "waiting";
    c.stage = undefined;
    c.path = [];
    this.sound("order");
  }
  customerLeaves(id: number, served = false) {
    const c = this.customers.find((c) => c.id === id);
    if (!c || c.state !== "waiting") return;
    c.state = "leaving";
    c.fulfilled = served;
    c.impatient = !served;
    c.stage = served ? "pickup" : "exit";
    c.path = served
      ? [{ x: this.config.width - 4, z: this.config.depth + 0.85 }]
      : this.exitRoute();
  }
  exitRoute() {
    const { width: w, depth: d } = this.config;
    return [
      { x: w - 1.4, z: d + 2.15 },
      { x: w + 0.95, z: d + 2.15 },
      { x: w + 0.95, z: d + 2.83 },
      { x: Math.max(0.2, w - 12), z: d + 2.83 },
    ];
  }
  updateCustomers(dt: number) {
    const { width: w, depth: d, settings } = this.config;
    let queued = 0,
      waiting = 0;
    const cap = Math.min(settings.capacity ?? 8, 2 * (w - 3));
    let occupied = this.orders.length;
    for (const c of this.customers) {
      if (c.state === "gone") continue;
      if (c.state === "waiting") {
        const idx = waiting++;
        const order = this.orders.find((o) => o.id === c.order);
        c.impatient =
          !!order && order.deadline - this.time < order.patience * 0.27;
        const x = w - 3.45 - (idx % (w - 3)),
          z = d + 1.35 + 0.8 * Math.floor(idx / (w - 3));
        if (!c.path.length && Math.abs(c.x - x) + Math.abs(c.z - z) > 0.01)
          c.path.push({ x, z });
      } else if (c.state === "ordering") {
        queued++;
        if ((c.talk -= dt) <= 0) {
          this.placeOrder(c);
          occupied++;
        }
      } else if (c.state === "entering") {
        if (c.stage === "sidewalk" && !c.path.length) c.stage = "outside";
        if (c.stage !== "sidewalk") {
          const i = queued++ + Math.max(0, occupied - cap + 1) * 2;
          if (i >= 5) {
            c.state = "leaving";
            c.stage = "exit";
            c.impatient = true;
            c.path = [{ x: w + 1.15, z: d - 9 }];
          } else {
            const x =
                i === 0 ? w - 2 : i === 1 ? w - 1.2 : w + 0.18 + (i - 2) * 0.59,
              z = i === 0 ? d + 0.85 : d + 1.38 - (i > 2 ? (i - 2) * 0.48 : 0);
            if (c.stage === "outside" && i <= 1) {
              this.sound("door");
              c.stage = "queue";
              c.path = [{ x: w - 1.2, z: d + 1.38 }];
            }
            if (!c.path.length) {
              if (Math.hypot(c.x - x, c.z - z) > 0.01) c.path.push({ x, z });
              else if (i === 0) c.state = "ordering";
            }
          }
        }
      } else if (!c.path.length) {
        if (c.stage === "pickup") {
          c.stage = "receiving";
          c.collected = true;
          c.talk = 0.65;
          this.sound("happy");
        } else if (c.stage === "receiving") {
          if ((c.talk -= dt) <= 0) {
            c.stage = "exit";
            c.path = this.exitRoute();
          }
        } else c.state = "gone";
      }
      const p = c.path[0];
      if (!p) continue;
      const dx = p.x - c.x,
        dz = p.z - c.z,
        dist = Math.hypot(dx, dz);
      const step = Math.min(dist, dt * (c.kind === "Commuter" ? 2.3 : 1.8));
      c.x += (dx * step) / (dist || 1);
      c.z += (dz * step) / (dist || 1);
      if (step >= dist - 1e-7) c.path.shift();
    }
  }
  select(id: string, ticket?: number) {
    if (this.done || this.paused) return;
    const owner = this.locks[id];
    if (owner && owner !== "player") {
      this.player.say("Assistant is using this station");
      return;
    }
    // Cancel a helper's unstarted trip when the player takes over an available interaction.
    for (const chef of this.chefs.slice(1))
      if (chef.queue[0]?.s.name === id && chef.path.length && !chef.held) {
        chef.queue = [];
        chef.path = [];
        chef.yielded = this.time + 1;
      }
    this.player.click(id, ticket);
  }
  move(x: number, z: number) {
    if (this.paused || this.done || this.player.queue.length) return;
    const nav = path(this.config, this.player.pos, [{ x, z }]);
    if (!nav) return;
    this.player.path = nav;
    this.player.queue = [{ s: { name: "__walk", x, z } }];
    this.player.taskLabel = "Walking";
  }
  supplies() {
    return this.config.fixtures
      .flatMap((f) => {
        const name = equipment(f).ingredient;
        if (!name) return [];
        const total = this.config.settings.unlimited
          ? Infinity
          : this.config.inventory[name] || 0;
        const left = Math.min(total, this.stock[f.id]);
        return [
          { id: f.id, name, left, total, canFill: left < Math.min(12, total) },
        ];
      })
      .sort((a, b) => a.left - b.left);
  }
  restock() {
    if (this.done || this.paused) return;
    const a = this.player;
    if (a.held || a.queue.length)
      return a.say("Finish your task and empty your hands first");
    const low = this.supplies().filter((x) => x.left <= 3 && x.canFill);
    if (!low.length) return a.say("No low bins with spare stock");
    const fridge = this.config.fixtures.find(
      (f) => equipment(f).kind === "storage",
    );
    const empty = low.find((x) => x.left === 0);
    if (fridge) this.select(fridge.id);
    else if (empty) this.select(empty.id);
    else a.say("No fridge • click a bin when empty");
  }
  hint() {
    const a = this.player,
      h = a.held;
    if (typeof h === "string")
      return "Click a preparation counter to add " + h.toLowerCase();
    if (h)
      return h.state === "raw"
        ? "Click an oven to bake your pizza"
        : h.state === "ready"
          ? "Click Packaging, then Serving"
          : h.state === "boxed"
            ? "Click Serving or a matching ticket"
            : "Discard the burned pizza in the bin";
    if (
      Object.values(this.slots)
        .flat()
        .some((p) => p.state === "ready")
    )
      return "Pizza ready! Click the oven before it burns";
    const p = this.slots[a.active]?.[0];
    if (p?.state === "raw") {
      const order =
        this.orders.find((o) => p.parts.every((n) => o.parts.includes(n))) ||
        this.orders[0];
      const needed = order?.parts.find(
        (n, i, all) =>
          all.slice(0, i + 1).filter((x) => x === n).length >
          p.parts.filter((x) => x === n).length,
      );
      return needed
        ? "Next, collect " + needed + " and click your preparation counter"
        : "Click Prep to pick up your pizza, or call your oven helper";
    }
    return "Click Dough, then a preparation counter to start";
  }
  take(n: string) {
    if (!this.config.settings.unlimited) {
      if ((this.config.inventory[n] || 0) < 1) throw Error("Out of " + n);
      this.config.inventory[n]--;
    }
  }
  duration(a: Chef, f: Fixture) {
    const d = equipment(f);
    if (d.kind === "prep")
      return (
        (a.held === "Dough" ? (a.doughReady ? 0.2 : 0.8) : 0.35) *
        Math.min(1, d.time / 2)
      );
    if (d.kind === "flow") return f.bases.length ? 0.25 : d.time * 1.5;
    if (
      d.kind === "storage" ||
      (d.kind === "ingredient" && this.stock[f.id] === 0)
    )
      return 1.5;
    return d.kind === "box" || d.kind === "serve" || d.kind === "ingredient"
      ? d.time
      : 0.25;
  }
  interact(a: Chef, f: Fixture, ticketId?: number) {
    const d = equipment(f),
      items = this.slots[f.id],
      h = a.held,
      p = typeof h === "object" ? (h as CookPizza) : undefined;
    if (["drinks", "dessert", "bread", "wings"].includes(f.type)) {
      this.sides[f.type] = (this.sides[f.type] || 0) + 1;
      return a.say(d.name.split(" ")[0] + " ready", "ding");
    }
    if (f.type === "washer") {
      if (this.config.brand) this.config.brand.clean = 0;
      return a.say("Stations clean", "water");
    }
    if (f.type === "check") {
      if (!p || p.state !== "boxed" || this.checked.has(p))
        return a.say("Bring a fresh boxed pizza");
      this.checked.add(p);
      this.bonusUntil = this.time + 3;
      return a.say("Tap the gold zone", "ding");
    }
    if (this.config.brand && a === this.player) {
      this.sound(
        (
          {
            prep: "knead",
            box: "pack",
            oven: "fire",
            ingredient: "chop",
          } as Record<string, string>
        )[d.kind] || "pop",
      );
      if (d.kind === "prep" && h === "Dough") this.bonusUntil = this.time + 3;
    }
    const alias =
      d.ingredient ||
      (
        {
          prep: "Prep " + f.id,
          box: "Box",
          serve: "Serve",
          bin: "Bin",
        } as Record<string, string>
      )[d.kind] ||
      "";
    if (f.broken) return a.say("Temporarily unavailable");
    if (d.kind === "ingredient") {
      if (h) return a.say("Put down your item first");
      const n = d.ingredient!;
      if (
        !this.config.settings.unlimited &&
        (this.config.inventory[n] || 0) <= 0
      )
        return a.say("Out of " + n + " • buy stock between shifts");
      if (this.stock[f.id] === 0) {
        this.stock[f.id] = this.config.settings.unlimited
          ? 12
          : Math.min(12, this.config.inventory[n] || 0);
        return a.say(n + " refilled", "ding");
      }
      if (a.assistant?.type === "Stock") return;
      a.legacy({ name: n, x: f.x, z: f.z });
      if (a.held === n) {
        this.stock[f.id]--;
        if (n === "Dough") a.doughReady = !!d.automatic;
      }
      return;
    }
    if (d.kind === "storage") {
      if (h) return a.say("Put down your item first");
      for (const s of this.config.fixtures) {
        const n = equipment(s).ingredient;
        if (n)
          this.stock[s.id] = this.config.settings.unlimited
            ? 12
            : Math.min(12, this.config.inventory[n] || 0);
      }
      return a.say("Ingredient stations refilled", "ding");
    }
    if (d.kind === "flow") {
      if (h) return a.say("Empty your hands first");
      if (f.bases.length) {
        a.held = a.make(f.bases.shift()!);
        if (a.actorId === "player") (a.held as CookPizza).playerMade = true;
        a.say("Base ready • add the requested toppings", "pop");
        return;
      }
      const base = ingredients.slice(0, this.flowMode[f.id] || 3);
      const count = d.capacity;
      if (
        !this.config.settings.unlimited &&
        base.some((n) => (this.config.inventory[n] || 0) < count)
      )
        return a.say("Not enough ingredients to refill PizzaFlow");
      for (let i = 0; i < count; i++) {
        for (const n of base) a.consume(n);
        f.bases.push([...base]);
      }
      return a.say(count + " prepared bases • click to collect", "ding");
    }
    if (d.kind === "oven") {
      if (!h) {
        const ready = items.findIndex((p) =>
          ["ready", "burned"].includes(p.state),
        );
        if (ready < 0)
          return a.say(
            items.length ? "Still baking" : "Bring a prepared pizza",
          );
        a.held = items.splice(ready, 1)[0];
        return a.sound("pop");
      }
      if (p?.state !== "raw" || !p.parts.includes("Sauce"))
        return a.say("Bring a pizza with sauce and toppings");
      if (items.length >= d.capacity)
        return a.say("All oven slots are occupied");
      if (a.assistant && (!p.playerMade || !p.finished))
        return a.say("The chef must finish this pizza");
      p.state = "baking";
      p.times.baking = this.time;
      items.push(p);
      a.held = undefined;
      return a.sound("pop");
    }
    if (d.kind === "finished") {
      if (!h) {
        if (!items.length)
          return a.say("Leave cooked pizzas here for your assistant");
        a.held = items.shift();
        return;
      }
      if (!p || !["ready", "boxed"].includes(p.state))
        return a.say("Only cooked or boxed pizzas go here");
      if (items.length >= d.capacity) return a.say("Finished counter is full");
      items.push(p);
      a.held = undefined;
      return a.sound("pop");
    }
    if (!alias) return a.say("Storage upgrade • more supplies between shifts");
    const slot: Station = { name: alias, x: f.x, z: f.z };
    Object.defineProperty(slot, "p", {
      get: () => items[0],
      set: (p: CookPizza | undefined) => {
        items.splice(0, items.length, ...(p ? [p] : []));
      },
    });
    if (d.kind === "serve") {
      if (p?.state !== "boxed") return a.say("Box the pizza before serving");
      const order = ticketId
        ? this.orders.find((o) => o.id === ticketId)
        : this.orders.find((o) => matches(o.parts, p.parts)) || this.orders[0];
      if (!order) return a.say("No matching customer");
      if (order.side && !this.sides[order.side])
        return a.say("Tap " + equipment(order.side).name + " first");
      const correct = matches(order.parts, p.parts);
      const elapsed = this.time - order.at;
      // Use the original scoring and validation, while retaining large-order tickets until complete.
      const remaining = order.remaining;
      a.streak = this.streak;
      a.orders = this.orders;
      a.legacy(slot, order.id);
      this.streak = a.streak;
      if (correct) {
        if (order.side) this.sides[order.side]--;
        this.best = Math.max(this.best, this.streak);
        const guest = this.customers.find((c) => c.id === order.customer);
        if (guest) this.guests.push(guest.name.split(" · ")[1] || guest.kind);
        order.remaining = remaining - 1;
        if (order.remaining > 0) {
          this.orders.push(order);
          this.orders.sort((a, b) => a.id - b.id);
        }
        if (order.remaining === 0) this.customerLeaves(order.customer, true);
        this.income += order.price;
        const tip =
          Math.max(0, Math.round(3 * (1 - elapsed / order.patience))) +
          (a.streak > 1 ? 1 : 0);
        this.tips +=
          tip +
          (this.config.brand
            ? Number(this.config.brand.site === 4) * 2 +
              (this.streak >= 5 ? 4 : 0) +
              Number((this.shift - 1) % 9 === 4) * 3
            : 0);
        if (this.streak === 5) this.sound("combo");
        a.say("Served! +$" + (order.price + tip), "win");
      }
      return;
    }
    const before = items[0];
    a.legacy(slot, ticketId);
    if (
      d.kind === "box" &&
      typeof a.held === "object" &&
      a.held.state === "boxed"
    )
      this.sound("pack");
    if (d.kind === "prep") {
      if (h === "Dough" && a.held === undefined) a.doughReady = false;
      a.active = f.id;
      const after = items[0] || (typeof a.held === "object" && a.held);
      if (
        after &&
        a.actorId === "player" &&
        typeof h === "string" &&
        h !== "Dough" &&
        after.parts.length > (before?.parts.length || 0)
      )
        after.playerMade = true;
      // Arrays in the original interaction mutate in place, so mark deliberate ingredient application explicitly.
      if (
        a.actorId === "player" &&
        typeof h === "string" &&
        h !== "Dough" &&
        a.held === undefined &&
        items[0]
      )
        items[0].playerMade = true;
    }
  }
  tick(dt = 1 / 60) {
    if (this.done || this.paused) return;
    if (this.config.brand?.endless) {
      if (this.expired >= 3) {
        this.finish();
        return;
      }
      if (this.time >= this.config.settings.duration - 1) {
        this.config.settings.duration += 90;
        this.changeDemand(Math.max(4, this.config.settings.interval - 1));
      }
    }
    if (this.bonusUntil <= this.time) this.bonusUntil = 0;
    this.time = Math.min(this.config.settings.duration, this.time + dt);
    if (
      this.time >= this.nextArrival &&
      this.time < this.config.settings.duration
    )
      this.arrive();
    this.updateCustomers(dt);
    for (const order of [...this.orders])
      if (this.time >= order.deadline) {
        this.orders.splice(this.orders.indexOf(order), 1);
        this.customerLeaves(order.customer);
        this.expired++;
        this.streak = 0;
        this.player.score -= 25;
        this.player.say(order.name + " customer left • −25 points");
      }
    for (const f of this.config.fixtures) {
      const d = equipment(f);
      const ps = this.slots[f.id];
      if (d.kind === "oven") {
        if (f.broken) {
          for (const p of ps) p.times.baking += dt;
          continue;
        }
        f.busyTime += ps.length * dt;
        this.ovenSeconds += ps.length * dt;
        for (const p of ps) {
          const age = this.time - p.times.baking;
          if (p.state === "baking" && age >= d.time - 1e-7) {
            p.state = "ready";
            p.times.ready = this.time;
            this.player.say("Pizza ready! Collect before it burns", "ding");
          } else if (
            p.state === "ready" &&
            age >= d.time + (this.mode === "career" && this.shift <= 2 ? 12 : 7)
          ) {
            p.state = "burned";
            p.times.burned = this.time;
            this.streak = 0;
            this.player.stats.burned++;
            this.player.stats.waste += p.parts.length;
            this.player.score -= 30;
            this.player.say("Burned pizza! Use the bin");
          }
        }
      }
    }
    this.queueIntegral +=
      Object.values(this.slots)
        .flat()
        .filter((p) => p.state === "raw" && p.parts.length > 2).length * dt;
    for (const chef of this.chefs) {
      if (
        chef.assistant &&
        !chef.queue.length &&
        this.time >= chef.yielded &&
        Math.floor(this.time * 60) % 15 === 0
      )
        this.help(chef);
      chef.step(dt);
    }
    if (
      this.config.settings.events &&
      !this.eventAt &&
      this.time > this.config.settings.duration * 0.6
    ) {
      this.eventAt = true;

      if (this.config.brand) {
        if ((this.shift - 1) % 9 === 5) this.config.brand.clean = 4;
        if ((this.shift - 1) % 9 === 2)
          for (const k in this.stock)
            this.stock[k] = Math.min(2, this.stock[k]);
      }
      this.player.say("Dinner rush! More orders incoming", "order");
    }

    if (this.time >= this.config.settings.duration - 1e-7) this.finish();
  }
  advance(seconds: number) {
    for (let i = 0; i < Math.round(seconds * 60); i++) this.tick();
  }
  help(a: Chef) {
    const helper = a.assistant!;
    if (!helper.enabled) return;
    const stations = this.config.fixtures;
    const find = (
      kind: string,
      predicate: (s: Fixture) => boolean = () => true,
    ) =>
      stations.find(
        (s) =>
          equipment(s).kind === kind &&
          !s.broken &&
          !this.locks[s.id] &&
          predicate(s),
      );
    const click = (s?: Fixture) => {
      if (s) a.click(s.id);
    };
    const p = typeof a.held === "object" ? (a.held as CookPizza) : undefined;
    if (helper.type === "Stock") {
      const source = find(
        "ingredient",
        (s) =>
          this.stock[s.id] === 0 &&
          (this.config.settings.unlimited ||
            (this.config.inventory[equipment(s).ingredient!] || 0) > 0),
      );
      click(source);
      return;
    }
    if (helper.type === "Dough") {
      if (a.held === "Dough") {
        click(find("prep", (s) => !this.slots[s.id].length));
        return;
      }
      if (a.held) return;
      // Keep one plain base available, leaving the other table for the player.
      const empty = find("prep", (s) => !this.slots[s.id].length);
      if (
        empty &&
        !stations.some((s) =>
          this.slots[s.id].some(
            (p) => p.state === "raw" && p.parts.length === 1,
          ),
        )
      )
        click(find("ingredient", (s) => equipment(s).ingredient === "Dough"));
      return;
    }
    if (helper.type === "Preparation") {
      if (a.held === helper.preparation) {
        const target = find(
          "prep",
          (s) =>
            this.slots[s.id][0]?.state === "raw" &&
            this.slots[s.id][0].parts.length ===
              (helper.preparation === "Sauce" ? 1 : 2),
        );
        click(target);
        return;
      }
      if (a.held) return;
      const ready = find(
        "prep",
        (s) =>
          this.slots[s.id][0]?.state === "raw" &&
          this.slots[s.id][0].parts.length ===
            (helper.preparation === "Sauce" ? 1 : 2),
      );
      if (ready)
        click(
          find(
            "ingredient",
            (s) => equipment(s).ingredient === helper.preparation,
          ),
        );
      return;
    }
    if (helper.type === "Oven") {
      if (p) {
        if (p.state === "raw")
          click(
            find(
              "oven",
              (s) => this.slots[s.id].length < equipment(s).capacity,
            ),
          );
        else
          click(
            find(
              "finished",
              (s) => this.slots[s.id].length < equipment(s).capacity,
            ),
          );
        return;
      }
      if (helper.oven !== "Load") {
        const ready = find("oven", (s) =>
          this.slots[s.id].some((p) => p.state === "ready"),
        );
        if (ready) {
          click(ready);
          return;
        }
      }
      if (
        helper.oven !== "Retrieve" &&
        find("oven", (s) => this.slots[s.id].length < equipment(s).capacity)
      ) {
        const assembled = find(
          "prep",
          (s) =>
            this.slots[s.id][0]?.state === "raw" &&
            !!this.slots[s.id][0].playerMade &&
            !!this.slots[s.id][0].finished,
        );
        click(assembled);
      }
      return;
    }
    if (helper.type === "Packaging") {
      if (p) {
        if (p.state === "ready") click(find("box"));
        else if (p.state === "boxed") click(find("serve"));
        return;
      }
      click(
        find("finished", (s) =>
          this.slots[s.id].some((p) => ["ready", "boxed"].includes(p.state)),
        ),
      );
      return;
    }
  }
  finish() {
    if (this.done) return this.result!;
    this.done = true;
    // Unserved products are cleared at closing and counted once as waste.
    for (const p of this.pizzas)
      if (!["served", "discarded"].includes(p.state)) {
        if (p.state !== "burned") this.player.stats.waste += p.parts.length;
        p.state = "discarded";
        p.times.discarded = this.time;
      }
    for (const chef of this.chefs) {
      if (typeof chef.held === "string") this.player.stats.waste++;
      chef.held = undefined;
      chef.queue = [];
      chef.path = [];
    }
    for (const f of this.config.fixtures) {
      for (const base of f.bases) this.player.stats.waste += base.length;
      f.bases = [];
      this.slots[f.id] = [];
    }
    this.locks = {};
    this.reward =
      this.chefs.reduce((n, a) => n + a.stats.correct, 0) > 0
        ? 5 + Math.min(10, this.shift)
        : 0;
    this.result = this.report();
    return this.result;
  }
  report(): ShiftResult {
    const actors = this.chefs,
      correct = actors.reduce((n, a) => n + a.stats.correct, 0),
      incorrect = actors.reduce((n, a) => n + a.stats.incorrect, 0),
      cost = actors.reduce((n, a) => n + a.stats.foodCost, 0),
      wages = this.assistants.reduce(
        (n, a) => n + assistantCosts[a.type].wage,
        0,
      ),
      operating =
        5 +
        this.config.fixtures.reduce(
          (n, f) => n + equipment(f).operating * 0.1,
          0,
        ),
      due = Math.max(0, cost - this.prepaid),
      expenses = due + wages + operating,
      earnings = this.income + this.tips + this.reward,
      score = actors.reduce((n, a) => n + a.score, 0),
      ovens = this.config.fixtures
        .filter((f) => equipment(f).kind === "oven")
        .reduce((n, f) => n + equipment(f).capacity, 0);
    return {
      ...(this.done
        ? {
            schedule: this.planned.slice(),
            visits: this.customers.map(
              ({ id, arrivedAt, placedAt, request }) => ({
                id,
                arrivedAt,
                placedAt,
                request,
              }),
            ),
          }
        : {}),
      shift: this.shift,
      seed: this.config.settings.seed,
      duration: this.time,
      completed: correct,
      failed: this.expired + incorrect,
      incorrect,
      accuracy: correct + incorrect ? correct / (correct + incorrect) : null,
      averageTime: correct
        ? actors.reduce((n, a) => n + a.stats.throughput, 0) / correct
        : null,
      playerDistance: this.player.stats.distance,
      assistantDistance: actors
        .slice(1)
        .reduce((n, a) => n + a.stats.distance, 0),
      burned: actors.reduce((n, a) => n + a.stats.burned, 0),
      waste: actors.reduce((n, a) => n + a.stats.waste, 0),
      consumed: actors.reduce((n, a) => n + a.stats.consumed, 0),
      ovenUtilization:
        this.time && ovens ? this.ovenSeconds / (this.time * ovens) : 0,
      queue: this.time ? this.queueIntegral / this.time : 0,
      earnings: this.income,
      tips: this.tips,
      reward: this.reward,
      ingredients: due,
      wages,
      operating,
      expenses,
      startingMoney: this.startingMoney,
      finalMoney: this.startingMoney + earnings - expenses,
      score,
      stars:
        correct >= 5 && incorrect === 0
          ? 3
          : correct >= 3
            ? 2
            : correct > 0
              ? 1
              : 0,
    };
  }
}
