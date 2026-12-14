export type Point = { x: number; z: number };
export const ingredients = [
  "Dough",
  "Sauce",
  "Cheese",
  "Pepperoni",
  "Mushroom",
  "Pepper",
  "Olive",
  "Onion",
];
export type Pizza = {
  parts: string[];
  state:
    "raw" | "baking" | "ready" | "burned" | "boxed" | "served" | "discarded";
  times: Record<string, number>;
  order?: number;
};
export type Station = Point & { name: string; p?: Pizza };
export type Ticket = { id: number; name: string; parts: string[]; at: number };
export const spot = (name: string, x: number, z: number): Station => ({
  name,
  x,
  z,
});
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function route(stations: Station[], from: Point, target: Point) {
  const queue = [[from]],
    seen = new Set<string>();
  for (const path of queue) {
    const p = path.at(-1)!;
    if (distance(p, target) === 1) return path.slice(1);
    for (const [dx, dz] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ]) {
      const q = { x: p.x + dx, z: p.z + dz },
        k = q.x + "," + q.z;
      if (
        q.x < 0 ||
        q.x > 8 ||
        q.z < 0 ||
        q.z > 5 ||
        seen.has(k) ||
        stations.some((s) => !distance(q, s))
      )
        continue;
      seen.add(k);
      queue.push([...path, q]);
    }
  }
  throw Error("Unreachable station");
}
export const matches = (a: string[], b: string[]) =>
  [...a].sort().join() == [...b].sort().join();
export const levels = ["Kitchen Chaos", "Smart Kitchen", "Dinner Rush"];
const standard = ["Cheese", "Pepperoni", "Vegetable"];
const custom = [
  "Extra cheese",
  "Double pepperoni",
  "No cheese",
  "Garden • no olives",
  "Olive & onion",
];
const recipes = [
  [0, 1, 2],
  [0, 1, 2, 3],
  [0, 1, 2, 4, 5],
  [0, 1, 2, 2],
  [0, 1, 2, 3, 3],
  [0, 1, 3, 5],
  [0, 1, 2, 4, 5, 7],
  [0, 1, 2, 6, 7],
];
// Start with a predictable tutorial sequence, then use a fixed seed.
export const seed = 182;
export function ticket(i: number, rush: boolean): Ticket {
  const deck = rush ? [3, 4, 5, 7, 6, 1, 3, 7] : [0, 1, 2, 0, 1, 0, 2, 1];
  let state = seed;
  for (let n = 8; n <= i; n++)
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
  const type = deck[i < 8 ? i : state >>> 29];
  return {
    id: i + 1,
    at: i * (rush ? 4 : 7),
    name: [...standard, ...custom][type],
    parts: recipes[type].map((j) => ingredients[j]),
  };
}
export class Game {
  stations = [
    spot("Dough", 1, 0),
    spot("Sauce", 8, 4),
    spot("Cheese", 0, 4),
    spot("Prep A", 3, 2),
    spot("Prep B", 5, 2),
    spot("Oven 1", 7, 0),
    spot("Box", 1, 5),
    spot("Serve", 5, 5),
    spot("Bin", 8, 2),
  ];
  pos = { x: 4, z: 3 };
  angle = 0;
  face = 0;
  time = 0;
  score = 0;
  streak = 0;
  paused = false;
  done = false;
  held?: string | Pizza;
  active = "Prep A";
  orders: Ticket[] = [];
  stock = 0;
  patience = 30;
  last = 0;
  history: Pizza[] = [];
  constructor(
    public level = 1,
    public practice = false,
  ) {
    this.stations.push(
      spot("Pepperoni", 8, 1),
      spot("Mushroom", 0, 2),
      spot("Pepper", 7, 5),
    );
    if (level > 1) {
      this.stations = [
        spot("Dough", 2, 0),
        spot("Sauce", 3, 0),
        spot("Cheese", 4, 0),
        spot("Pepperoni", 5, 0),
        spot("Pepper", 6, 0),
        spot("Mushroom", 8, 1),
        spot("Prep A", 3, 2),
        spot("Prep B", 5, 2),
        spot("Oven 1", 3, 4),
        spot("Oven 2", 4, 4),
        spot("Box", 5, 4),
        spot("Serve", 6, 4),
        spot("Bin", 0, 3),
      ];
    }
    if (level === 3) {
      this.stock = 2;
      this.stations.push(
        spot("PizzaFlow", 1, 2),
        spot("Olive", 0, 1),
        spot("Onion", 8, 3),
      );
    }
    this.arrive();
  }
  arrive() {
    const t = ticket(this.stats.received++, this.level === 3);
    if (this.practice) t.at = this.time;
    this.orders.push(t);
    this.sound("order");
  }
  consume(n: string) {
    this.stats.consumed++;
    this.stats.foodCost += [0.45, 0.15, 0.55, 0.4, 0.2, 0.18, 0.12, 0.1][
      ingredients.indexOf(n)
    ];
  }
  make(parts: string[]): Pizza {
    const p: Pizza = { parts, state: "raw", times: { created: this.time } };
    this.history.push(p);
    return p;
  }
  report() {
    const m = this.stats,
      t = this.time,
      capacity = this.level === 1 ? 1 : 2;
    const ratio = (a: number, b: number) => (b ? a / b : 0);
    return {
      seed,
      source: "Simulated gameplay only - fictional kitchen, not Domino’s data",
      level: this.level,
      practice: this.practice,
      seconds: t,
      score: this.score,
      ...m,
      accuracy: ratio(m.correct, m.correct + m.incorrect),
      meanThroughputSeconds: ratio(m.throughput, m.correct),
      meanCycleSeconds: ratio(m.intervals, m.correct - 1),
      avgWip: ratio(m.wipSeconds, t),
      ovenUtilization: ratio(m.ovenSeconds, t * capacity),
      prepUtilization: ratio(m.slotSeconds, 2 * t),
      pizzasPerMinute: ratio(m.correct * 60, t),
      perLaborHour: ratio(m.correct * 3600, t),
      cost: m.foodCost + t * 0.004 + m.bake * 0.002,
    };
  }
  queue: { s: Station; id?: number }[] = [];
  path: Point[] = [];
  busy = 0;
  duration = 0;
  walking = false;
  note = "";
  until = 0;
  stats = {
    received: 0,
    expired: 0,
    consumed: 0,
    foodCost: 0,
    wipSeconds: 0,
    slotSeconds: 0,
    ovenSeconds: 0,
    waiting: 0,
    intervals: 0,
    correct: 0,
    incorrect: 0,
    burned: 0,
    waste: 0,
    distance: 0,
    walk: 0,
    prep: 0,
    pack: 0,
    bake: 0,
    throughput: 0,
  };
  sound = (name: string) => {};
  say(msg: string, snd = "bad") {
    this.note = msg;
    this.until = this.time + 1.6;
    this.sound(snd);
  }
  click(name: string, id?: number) {
    if (this.done || this.paused || this.queue.length >= 10) return;
    const s = this.stations.find((t) => t.name === name)!;
    this.queue.push({ s, id });
    if (this.queue.length === 1) this.start();
  }
  start() {
    const s = this.queue[0]?.s;
    if (!s) return;
    this.path = route(this.stations, this.pos, s);
    this.duration =
      s.name === "PizzaFlow" && !this.held && !this.stock
        ? 3
        : s.name.startsWith("Prep")
          ? this.held === "Dough"
            ? 0.8
            : 0.35
          : s.name === "Box"
            ? 0.8
            : s.name === "Serve"
              ? 0.4
              : 0.25;
    this.busy = this.duration;
  }
  tick(dt: number) {
    if (this.paused || this.done) return;
    this.time = Math.round((this.time + dt) * 1e9) / 1e9;
    if (Math.abs(this.time - Math.round(this.time)) < 1e-6)
      this.time = Math.round(this.time);
    if (!this.practice) {
      if (this.time >= 60) {
        this.time = 60;
        this.done = true;
        this.sound("finish");
      } else if (this.time >= this.stats.received * (this.level === 3 ? 4 : 7))
        this.arrive();
      while (
        this.orders.length &&
        this.time - this.orders[0].at >= this.patience
      ) {
        this.orders.shift();
        this.stats.expired++;
        this.score -= 25;
        this.streak = 0;
        this.say("Ticket expired  −25");
      }
    } else if (!this.orders.length) this.arrive();
    const m = this.stats;
    if (!this.queue.length) m.waiting += dt;
    if (typeof this.held === "object") m.wipSeconds += dt;
    for (const s of this.stations) {
      let p = s.p;
      if (!p) continue;
      m.wipSeconds += dt;
      if (s.name.startsWith("Prep")) {
        m.slotSeconds += dt;
        continue;
      }
      m.ovenSeconds += dt;
      let age = this.time - p.times.baking;
      if (p.state === "baking") {
        m.bake += dt;
        if (age >= 5 - 1e-6) {
          p.state = "ready";
          p.times.ready = this.time;
          this.say("Pizza ready!", "ding");
        }
      } else if (p.state === "ready" && age >= 10 - 1e-6) {
        p.state = "burned";
        p.times.burned = this.time;
        m.burned++;
        m.waste += p.parts.length;
        this.score -= 30;
        this.streak = 0;
        this.say("Burned!  −30");
      }
    }
    const job = this.queue[0];
    this.walking = !!this.path.length;
    if (!job) return;
    const next = this.path[0] || job.s;
    const dx = next.x - this.pos.x,
      dz = next.z - this.pos.z;
    this.face = Math.atan2(dx, dz);
    this.angle +=
      Math.atan2(
        Math.sin(this.face - this.angle),
        Math.cos(this.face - this.angle),
      ) * Math.min(1, dt * 22);
    if (this.walking) {
      const d = Math.hypot(dx, dz),
        step = Math.min(d, dt * 6);
      this.pos.x += (dx * step) / d;
      this.pos.z += (dz * step) / d;
      m.distance += step;
      m.walk += dt;
      if (step === d) this.pos = this.path.shift()!;
    } else {
      if (job.s.name.startsWith("Prep")) m.prep += dt;
      if (job.s.name === "Box") m.pack += dt;
      this.busy -= dt;
      if (this.busy < 1e-7) {
        this.act(job.s, job.id);
        this.queue.shift();
        this.start();
      }
    }
  }
  act(s: Station, id?: number) {
    const h = this.held,
      n = s.name,
      m = this.stats,
      p = s.p;
    const pizza = typeof h === "object" ? h : undefined;
    if (n === "PizzaFlow") {
      if (h) return this.say("Empty your hands first");
      if (!this.stock) {
        this.stock = 2;
        this.stats.foodCost += 0.3;
        return this.say("2 bases restocked", "ding");
      }
      this.stock--;
      const base = ingredients.slice(0, 3);
      base.forEach((x) => this.consume(x));
      this.held = this.make(base);
    } else if (n === "Bin") {
      if (!h) return this.say("Hands are empty");
      if (pizza?.state !== "burned") m.waste += pizza?.parts.length || 1;
      if (pizza) {
        pizza.state = "discarded";
        pizza.times.discarded = this.time;
      }
      this.held = undefined;
    } else if (ingredients.includes(n)) {
      if (h) return this.say("Put down your item first");
      this.consume(n);
      this.held = n;
    } else if (n.startsWith("Prep")) {
      this.active = n;
      if (!h) {
        if (!p) return this.say("Bring dough here");
        this.held = p;
        s.p = undefined;
      } else if (!p) {
        if (h === "Dough") s.p = this.make([h]);
        else if (pizza) s.p = pizza;
        else return this.say("Start with dough");
        this.held = undefined;
      } else {
        if (
          typeof h !== "string" ||
          p.state !== "raw" ||
          p.parts.filter((x) => x === h).length >=
            (this.level === 3 && ["Cheese", "Pepperoni", "Sauce"].includes(h)
              ? 2
              : 1)
        )
          return this.say("Use another table or the bin");
        if (this.level < 3 && p.parts.length === 2 && h !== "Cheese")
          return this.say("Add cheese first");
        if (p.parts.length === 1 && h !== "Sauce")
          return this.say("Add sauce first");
        p.parts.push(h);
        this.held = undefined;
      }
    } else if (n.startsWith("Oven")) {
      if (p) {
        if (h) return this.say("Oven occupied");
        if (p.state === "baking") return this.say("Still baking");
        this.held = p;
        s.p = undefined;
      } else {
        if (
          pizza?.state === "raw" &&
          this.level < 3 &&
          !pizza.parts.includes("Cheese")
        )
          return this.say("Add cheese at a prep table");
        if (pizza?.state !== "raw" || !pizza.parts.includes("Sauce"))
          return this.say("Bring a prepared pizza");
        pizza.state = "baking";
        pizza.times.baking = this.time;
        s.p = pizza;
        this.held = undefined;
      }
    } else if (n === "Box") {
      if (pizza?.state !== "ready") return this.say("Bring a baked pizza");
      pizza.state = "boxed";
      pizza.times.boxed = this.time;
    } else if (n === "Serve") {
      if (pizza?.state !== "boxed") return this.say("Box a pizza first");
      const o = id
        ? this.orders.find((o) => o.id === id)
        : this.orders.find((o) => matches(o.parts, pizza.parts)) ||
          this.orders[0];
      if (!o) return this.say("No active ticket");
      this.held = undefined;
      pizza.order = o.id;
      pizza.times.delivery = this.time;
      if (!matches(o.parts, pizza.parts)) {
        pizza.state = "discarded";
        m.waste += pizza.parts.length;
        m.incorrect++;
        this.score -= 50;
        this.streak = 0;
        return this.say("Wrong order  −50");
      }
      pizza.state = "served";
      this.orders.splice(this.orders.indexOf(o), 1);
      const elapsed = this.time - o.at,
        points =
          100 +
          Math.max(0, Math.round(30 - elapsed)) +
          (this.streak++ ? 20 : 0);
      if (m.correct) m.intervals += this.time - this.last;
      this.last = this.time;
      m.correct++;
      m.throughput += elapsed;
      this.score += points;
      return this.say("Delivered!  +" + points, "win");
    }
    this.sound("pop");
  }
}
