export const route = [
  "Dough",
  "Prep",
  "Sauce",
  "Prep",
  "Cheese",
  "Prep",
  "Prep",
  "Oven",
  "Oven",
  "Box",
  "Serve",
] as const;
export type Station = (typeof route)[number];
export type Cue =
  | "tap"
  | "pop"
  | "bell"
  | "sale"
  | "fire"
  | "flour"
  | "cat"
  | "pour"
  | "box"
  | "music";
export const prompts = [
  "Take dough",
  "Lay out dough",
  "Take sauce",
  "Spread sauce",
  "Take cheese",
  "Add cheese",
  "Lift pizza",
  "Bake pizza",
  "Take pizza",
  "Box pizza",
  "Ring the bell",
];
export const held = [
  "Empty",
  "Dough",
  "Empty",
  "Sauce",
  "Empty",
  "Cheese",
  "Empty",
  "Raw pizza",
  "Empty",
  "Cheese pizza",
  "Boxed pizza",
];
export const stops: Record<Station, [number, number]> = {
  Dough: [-2.12, 2.1],
  Prep: [0, 2.1],
  Box: [2.12, 2.1],
  Oven: [0, -2.3],
  Sauce: [-2.55, -0.4],
  Cheese: [2.55, -0.4],
  Serve: [0.6, 3.55],
};
export const names = ["Ari", "Mia", "Jules", "Sam", "Lina", "Noor"];
export function fresh() {
  return {
    v: 1,
    shop: "Basil Street",
    chef: "Oli",
    tone: 1,
    apron: 0,
    hair: 0,
    hat: 0,
    day: 1,
    cash: 40,
    xp: 0,
    oven: 0,
    shoes: 0,
    helper: false,
    quiet: false,
    reduced: false,
    left: false,
    teach: true,
    large: false,
    stock: 4,
    stars: 0,
    sign: "Tomato",
    layout: { ...stops },
    record: 0,
  };
}
export type Profile = ReturnType<typeof fresh>;
export type Job = { station: Station; step: number; id: number };
export type Ticket = {
  id: number;
  arrival: number;
  step: number;
  ready: number;
  extra: boolean;
  secondPortion: boolean;
};
export const dist = (x: number, z: number) => Math.hypot(x, z);
export const price = (level: number) => 24 + level * 24;
export const bakeTime = (p: Profile) => 5 - p.oven;
export function workingPoint(s: Station, p: Profile) {
  const [x, z] = p.layout[s];
  return z >= 2
    ? [s === "Serve" ? 1.03 : x * 0.71, 1.05]
    : s === "Oven"
      ? [-1.04, -0.58]
      : [x * 0.58, z];
}
// Projections and execution must advance identically, including repeated Prep.
function advanceRecipe(o: Ticket) {
  if (o.step === 5 && o.extra && !o.secondPortion) {
    o.secondPortion = true;
    o.step = 4;
  } else o.step++;
}
export class Kitchen {
  time = 0;
  remaining = 110;
  issued = 0;
  served = 0;
  tips = 0;
  waste = 0;
  spent = 0;
  sales = 0;
  travel = 0;
  waiting = 0;
  labor = 0;
  orders: Ticket[] = [];
  queue: Job[] = [];
  done = false;
  paused = false;
  stock = 0;
  refill = 0;
  x = -0.85;
  z = 0;
  angle = 0.22;
  stride = 0;
  moving = false;
  work = 0;
  duration = 0;
  message = "";
  until = 0;
  flashed: Station | null = null;
  flashTime = 0;
  selected = 0;
  hand = "Empty";
  cat = 0;
  opened = false;
  streak = 0;
  best = 0;
  p: Profile;
  sound: (c: Cue) => void;
  constructor(p: Profile, sound: (c: Cue) => void = () => {}) {
    this.p = p;
    this.sound = sound;
    this.stock = p.stock;
    this.add();
  }
  add() {
    this.orders.push({
      id: ++this.issued,
      arrival: this.time,
      step: 0,
      ready: 0,
      extra: this.issued % 3 === 0,
      secondPortion: false,
    });
    if (!this.selected) this.selected = this.issued;
  }
  get active() {
    return this.orders.find((o) => o.id === this.selected) || this.orders[0];
  }
  get next() {
    return this.queue.length
      ? this.queue[0].station
      : this.active
        ? route[this.active.step]
        : undefined;
  }
  get oven() {
    return this.orders.find((t) => t.step === 8);
  }
  get board() {
    return this.orders.find((t) => t.step >= 2 && t.step <= 6);
  }
  get readyIn() {
    return this.oven ? this.oven.ready - this.time : Infinity;
  }
  get wages() {
    return this.p.helper ? 6 : 0;
  }
  get net() {
    return this.sales + this.tips - this.spent - this.wages;
  }
  get stars() {
    return this.served >= 5 && !this.waste
      ? 3
      : this.served >= 3
        ? 2
        : this.served
          ? 1
          : 0;
  }
  get xp() {
    return this.served * 10 + this.stars * 5;
  }
  get advice() {
    if (this.waste)
      return "A pizza overbaked. Take it out as soon as the bell rings.";
    if (this.waiting > this.travel * 0.55)
      return (
        "Oven waits took " +
        Math.round(this.waiting) +
        "s. A hotter oven saves a second per bake."
      );
    if (this.travel > this.labor)
      return (
        "Walking took " +
        Math.round(this.travel) +
        "s. Faster shoes shorten every trip."
      );
    return "Queue the next steps while your chef is walking.";
  }
  say(text: string) {
    this.message = text;
    this.until = this.time + 2;
  }
  pet() {
    this.cat = 1.8;
    this.sound("cat");
  }
  plan() {
    const projected = this.orders.map((o) => ({ ...o }));
    for (const j of this.queue) {
      const o = projected.find((t) => t.id === j.id);
      if (o) advanceRecipe(o);
    }
    return projected;
  }
  choose(projected = this.plan()) {
    const occupied = projected.find((t) =>
      [1, 3, 5, 7, 9, 10].includes(t.step),
    );
    if (occupied) return occupied;
    return (
      projected.find((t) => t.id === this.selected && t.step < 11) ||
      projected.find((t) => t.step < 11)
    );
  }
  tap(station: Station) {
    if (this.done || this.paused) return false;
    if (this.queue.length >= 16) {
      this.say("Queue full. Undo a tap or wait.");
      return false;
    }
    const projected = this.plan(),
      o = this.choose(projected);
    if (!o) {
      this.say("Waiting for the next guest");
      return false;
    }
    if (route[o.step] !== station) {
      this.say("Tap " + route[o.step] + " next · " + prompts[o.step]);
      return false;
    }
    if (o.step === 0 && projected.some((t) => t.step >= 2 && t.step <= 7)) {
      this.say("Finish the pizza on Prep first");
      return false;
    }
    if (o.step === 6 && projected.some((t) => t.step === 8)) {
      this.say("Collect the oven pizza first");
      return false;
    }
    this.selected = o.id;
    this.queue.push({ station, id: o.id, step: o.step });
    this.flashed = station;
    this.flashTime = 0.32;
    this.until = 0;
    this.sound("tap");
    return true;
  }
  undo(clear = false) {
    if (!this.queue.length) return;
    if (clear) this.queue.length = 0;
    else this.queue.pop();
    if (!this.queue.length) {
      this.work = 0;
      this.moving = false;
      this.duration = 0;
    }
    this.sound("pop");
  }
  tick(dt: number) {
    if (this.done || this.paused) return;
    this.time += dt;
    this.cat = Math.max(0, this.cat - dt);
    this.flashTime = Math.max(0, this.flashTime - dt);
    if (this.opened || this.served || this.p.day > 1)
      this.remaining = Math.max(0, this.remaining - dt);
    if (!this.remaining) {
      this.finish();
      return;
    }
    if (
      !this.orders.length ||
      (this.served >= 1 &&
        this.orders.length < 3 &&
        this.time - this.orders.at(-1)!.arrival >
          Math.max(9, 21 - this.p.day * 1.5))
    ) {
      this.add();
      this.sound("bell");
    }
    if (this.refill > 0) {
      this.refill -= dt;
      if (this.refill <= 0) {
        this.stock += 4;
        this.sound("pop");
        this.say("Four kits restocked");
      }
    }
    if (this.p.helper && this.stock <= 1 && this.refill <= 0) this.refill = 1.5;
    const oven = this.oven;
    if (oven && this.readyIn <= 0 && this.readyIn > -dt) this.sound("bell");
    if (oven && this.readyIn < -12 && (this.p.day > 1 || this.served > 0)) {
      this.waste++;
      this.streak = 0;
      oven.step = 0;
      oven.secondPortion = false;
      this.queue = this.queue.filter((q) => q.id !== oven.id);
      this.work = 0;
      this.say("Overbaked. Start again with dough.");
      this.sound("pop");
    }
    const j = this.queue[0];
    this.moving = false;
    if (!j) {
      this.angle +=
        Math.atan2(Math.sin(0.15 - this.angle), Math.cos(0.15 - this.angle)) *
        dt *
        4;
      return;
    }
    const o = this.orders.find((t) => t.id === j.id);
    if (!o || o.step !== j.step) {
      this.undo(true);
      this.say("Order changed. Check the ticket.");
      return;
    }
    const [tx, tz] = workingPoint(j.station, this.p),
      dx = tx - this.x,
      dz = tz - this.z,
      l = dist(dx, dz);
    const [sx, sz] = this.p.layout[j.station];
    const a =
      l > 0.005 ? Math.atan2(dx, dz) : Math.atan2(sx - this.x, sz - this.z);
    const turn = Math.atan2(Math.sin(a - this.angle), Math.cos(a - this.angle));
    this.angle += turn * Math.min(1, dt * 20);
    if (l > 0.005) {
      if (Math.abs(turn) > 1.55) return;
      let d = Math.min(l, dt * (3.9 + this.p.shoes * 0.8));
      this.moving = true;
      this.travel += dt;
      this.x += (dx * d) / l;
      this.z += (dz * d) / l;
      this.stride += d * 6;
      return;
    }
    if (j.step === 8 && this.readyIn > 0) {
      this.waiting += dt;
      return;
    }
    if (j.step === 0 && !this.stock) {
      if (this.refill <= 0) {
        this.refill = 2.5;
        this.say("Restocking dough, sauce and cheese");
      }
      this.waiting += dt;
      return;
    }
    this.labor += dt;
    this.duration = [
      0.23, 0.46, 0.23, 0.56, 0.23, 0.48, 0.23, 0.38, 0.26, 0.47, 0.28,
    ][j.step];
    this.work += dt;
    if (this.work < this.duration) return;
    this.work = 0;
    this.queue.shift();
    advanceRecipe(o);
    if (j.step === 5 && o.extra && o.step === 6) this.spent++;
    if (j.step === 5 && o.extra && o.step === 4)
      this.say("Add cheese once more");
    this.hand = held[o.step] || "Empty";
    this.sound(
      (
        [
          "flour",
          "flour",
          "pop",
          "pour",
          "pop",
          "flour",
          "pop",
          "fire",
          "pop",
          "box",
          "sale",
        ] as Cue[]
      )[j.step],
    );
    if (j.step === 0) {
      this.stock--;
      this.spent += 3;
      this.opened = true;
    }
    if (j.step === 7) o.ready = this.time + bakeTime(this.p);
    if (j.step === 10) {
      this.served++;
      const sale = o.extra ? 15 : 12;
      this.sales += sale;
      this.streak++;
      this.best = Math.max(this.streak, this.best);
      const tip = Math.max(0, Math.ceil((48 - (this.time - o.arrival)) / 10));
      this.tips += tip;
      this.say("Served · $" + sale + " + $" + tip + " tip");
      this.orders = this.orders.filter((t) => t.id !== o.id);
      this.selected = this.queue[0]?.id || this.orders[0]?.id || 0;
      if (this.streak % 3 === 0) this.cat = 2;
    }
  }
  finish() {
    this.done = true;
    this.moving = false;
    this.queue = [];
    this.work = 0;
  }
  settle() {
    return {
      ...this.p,
      day: this.p.day + 1,
      cash: Math.max(0, this.p.cash + this.net),
      stock: this.stock,
      stars: this.stars + this.p.stars,
      xp: this.p.xp + this.xp,
      record: Math.max(this.p.record, this.served),
    };
  }
}
