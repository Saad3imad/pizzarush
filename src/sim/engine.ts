import { equipment, portionCosts, Role, roles, wages } from "./catalog";
import {
  Config,
  Fixture,
  Product,
  Worker,
  Job,
  Action,
  Transaction,
  clone,
  initial,
  worker,
  valid,
  path,
  approach,
} from "./world";
export const STEP = 1 / 30;
export class Business {
  config: Config;
  phase: "planning" | "open" | "closed" = "planning";
  paused = false;
  time = 0;
  day = 1;
  cash = 5000;
  reputation = 0.7;
  stage = 1;
  state = 182;
  nextArrival = 0;
  products: Product[] = [];
  ledger: Transaction[] = [];
  reports: ReturnType<Business["report"]>[] = [];
  notifications: string[] = [];
  locks: Record<string, string> = {};
  reserved: Record<string, number> = {};
  heat: Record<string, number> = {};
  history: Config[] = [];
  future: Config[] = [];
  historyCosts: number[] = [];
  futureCosts: number[] = [];
  openingCash = 5000;
  closedReport = false;
  wipIntegral = 0;
  queueIntegral = 0;
  waste = 0;
  ingredientWaste = 0;
  consumed = 0;
  lastOutput = 0;
  intervals: number[] = [];
  eventsDone = false;
  manualLabor = 0;
  acc = 0;
  baseInterval = 0;
  constructor(
    public mode: "career" | "sandbox" = "career",
    config = initial(mode === "sandbox"),
  ) {
    this.config = clone(config);
    this.state = config.settings.seed;
  }
  get workers() {
    return this.config.workers;
  }
  get stations() {
    return this.config.fixtures;
  }
  notify(s: string) {
    this.notifications.unshift(s);
    this.notifications = this.notifications.slice(0, 40);
  }
  post(
    description: string,
    category: string,
    cash = 0,
    expense = 0,
    revenue = 0,
  ) {
    this.cash += cash;
    this.ledger.push({
      id: this.ledger.length + 1,
      day: this.day,
      description,
      category,
      cash,
      expense,
      revenue,
      balance: this.cash,
    });
  }
  afford(n: number) {
    return (
      (this.mode === "sandbox" && this.config.settings.unlimited) ||
      this.cash >= n
    );
  }
  planning() {
    if (this.phase !== "planning")
      throw Error("Construction and purchases are available between shifts");
  }
  edit(change: (c: Config) => void, cost = 0, description = "Construction") {
    this.planning();
    if (!this.afford(cost)) throw Error("Insufficient cash");
    const c = clone(this.config);
    change(c);
    const error = valid(c);
    if (error) throw Error(error);
    // Financially reversible history records live separately from the ledger.
    this.history.push(clone(this.config));
    this.historyCosts.push(cost);
    this.future = [];
    this.futureCosts = [];
    this.config = c;
    if (cost) this.post(description, cost > 0 ? "Capital" : "Resale", -cost);
  }
  undo(redo = false) {
    this.planning();
    const from = redo ? this.future : this.history,
      to = redo ? this.history : this.future;
    const c = from.at(-1);
    if (!c) return;
    const costs = redo ? this.futureCosts : this.historyCosts,
      other = redo ? this.historyCosts : this.futureCosts;
    const original = costs.at(-1) || 0,
      delta = redo ? original : -original;
    if (!this.afford(Math.max(0, delta)))
      throw Error("Insufficient cash to restore layout");
    to.push(clone(this.config));
    const layout = from.pop()!;
    this.config = {
      ...this.config,
      width: layout.width,
      depth: layout.depth,
      fixtures: layout.fixtures,
    };
    costs.pop();
    other.push(original);
    if (delta)
      this.post(
        redo ? "Redo construction" : "Undo construction",
        "Capital",
        -delta,
      );
  }
  place(type: string, x: number, z: number, rotation = 0, id?: string) {
    const d = equipment(type);
    if (this.mode === "career" && d.unlock > this.stage)
      throw Error("Unlocks at stage " + d.unlock);
    this.edit(
      (c) => {
        if (id) {
          const f = c.fixtures.find((f) => f.id === id)!;
          Object.assign(f, { x, z, rotation });
        } else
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
      id ? 0 : d.price,
      d.name,
    );
  }
  sell(id: string) {
    const f = this.stations.find((f) => f.id === id)!;
    this.edit(
      (c) => {
        c.fixtures = c.fixtures.filter((f) => f.id !== id);
      },
      -equipment(f).price * equipment(f).resale,
      "Sell " + equipment(f).name,
    );
  }
  expand(width: number, depth: number) {
    this.edit(
      (c) => Object.assign(c, { width, depth }),
      Math.max(0, width * depth - this.config.width * this.config.depth) * 35,
      "Floor expansion",
    );
  }
  hire(role: Role) {
    this.planning();
    if (this.workers.length >= 16) throw Error("Maximum 16 workers");
    const w = worker(
      this.workers.reduce((n, w) => Math.max(n, +w.id.slice(1) + 1), 0),
      role,
    );
    const occupied = new Set(
      this.workers.map((w) => Math.round(w.x) + "," + Math.round(w.z)),
    );
    let spawn = { x: 0, z: this.config.depth - 1 };
    outer: for (let z = this.config.depth - 1; z >= 0; z--)
      for (let x = 0; x < this.config.width; x++)
        if (
          !occupied.has(x + "," + z) &&
          path(this.config, { x: 0, z: this.config.depth - 1 }, [{ x, z }])
        ) {
          spawn = { x, z };
          break outer;
        }
    w.x = spawn.x;
    w.z = spawn.z;
    this.workers.push(w);
  }
  dismiss(id: string) {
    this.planning();
    this.config.workers = this.workers.filter((w) => w.id !== id);
  }
  train(id: string) {
    this.planning();
    if (!this.afford(150)) throw Error("Training costs $150");
    const w = this.workers.find((w) => w.id === id)!;
    this.post("Training " + w.name, "Training", -150, 150);
    w.skill = Math.min(3, w.skill + 0.15);
    w.speed = Math.min(10, w.speed + 0.2);
    w.accuracy = Math.min(1, w.accuracy + 0.02);
    w.experience++;
  }
  assign(id: string, role: Role) {
    const w = this.workers.find((w) => w.id === id)!;
    w.role = role;
    w.wage =
      wages[
        roles.indexOf(role)
      ]; /* Finish reserved work before changing role. */
  }
  capacity() {
    return (
      200 +
      this.stations
        .filter((s) => equipment(s).kind === "storage")
        .reduce((n, s) => n + equipment(s).capacity, 0)
    );
  }
  purchase(part: string, amount: number) {
    this.planning();
    if (!(part in portionCosts) || !Number.isInteger(amount) || amount < 1)
      throw Error("Invalid ingredient quantity");
    if (
      Object.values(this.config.inventory).reduce((a, b) => a + b, 0) + amount >
      this.capacity()
    )
      throw Error("Storage full");
    const cost = portionCosts[part] * amount;
    if (!this.afford(cost)) throw Error("Insufficient cash");
    this.post("Buy " + amount + " " + part, "Inventory", -cost);
    this.config.inventory[part] = (this.config.inventory[part] || 0) + amount;
  }
  open() {
    this.planning();
    const error = valid(this.config);
    if (error) throw Error(error);
    if (!this.workers.length) throw Error("Hire at least one employee");
    if (!this.config.recipes.some((r) => r.enabled))
      throw Error("Enable a menu item");
    if (this.cash < 0 && !this.config.settings.unlimited)
      throw Error("Resolve the negative cash balance before opening");
    this.phase = "open";
    this.openingCash = this.cash;
    this.state = this.config.settings.seed;
    this.baseInterval = this.config.settings.interval;
    this.nextArrival = 0;
    this.notify("Doors open. Employees are ready.");
  }
  random() {
    this.state = (Math.imul(this.state, 1664525) + 1013904223) >>> 0;
    return this.state / 4294967296;
  }
  advance(seconds: number) {
    this.acc += seconds;
    while (this.acc + 1e-9 >= STEP) {
      this.tick();
      this.acc -= STEP;
    }
  }
  run() {
    while (this.phase === "open") this.tick();
    return this.report();
  }
  tick() {
    if (this.phase !== "open" || this.paused) return;
    const dt = STEP;
    this.time = Math.min(this.config.settings.duration, this.time + dt);
    if (
      this.time + 1e-7 >= this.nextArrival &&
      this.time < this.config.settings.duration - 1e-6
    ) {
      this.arrive();
      let interval = this.config.settings.interval;
      if (this.mode === "career") {
        const prices = this.config.recipes
          .filter((r) => r.enabled)
          .map((r) => r.price);
        interval *=
          Math.max(
            0.7,
            Math.min(
              2,
              prices.reduce((a, b) => a + b, 0) / (prices.length * 28),
            ),
          ) *
          (1.2 - this.reputation * 0.3);
      }
      const pattern = this.config.settings.pattern;
      if (
        pattern === "Lunch rush" &&
        this.time > this.config.settings.duration * 0.3 &&
        this.time < this.config.settings.duration * 0.65
      )
        interval *= 0.5;
      if (
        pattern === "Dinner rush" &&
        this.time > this.config.settings.duration * 0.6
      )
        interval *= 0.5;
      if (pattern === "Quiet") interval *= 2;
      if (pattern === "Weekend") interval *= 0.7;
      this.nextArrival += Math.max(0.5, interval);
    }
    if (
      this.config.settings.events &&
      !this.eventsDone &&
      this.time >= this.config.settings.duration * 0.5
    ) {
      this.eventsDone = true;
      this.event(this.random() < 0.5 ? "Breakdown" : "Rush");
    }
    for (const p of this.products) {
      if (p.state === "delivered" || p.state === "discarded") continue;
      if (this.time > p.deadline) p.expired = true;
      if (p.state === "waiting" && p.expired) {
        p.state = "discarded";
        continue;
      }
      if (
        p.state === "baking" &&
        this.time - p.bakeAt! >=
          equipment(this.stations.find((s) => s.id === p.station)!).time
      ) {
        p.state = "cooked";
      }
      if (
        (p.state === "cooked" || p.state === "finishing") &&
        p.station &&
        equipment(this.stations.find((s) => s.id === p.station)!).kind ===
          "oven" &&
        this.time - p.bakeAt! >
          equipment(this.stations.find((s) => s.id === p.station)!).time + 12
      ) {
        p.burned = true;
        const employee = this.workers.find(
          (w) => w.id === p.employee && w.task,
        );
        if (employee) this.cancel(employee);
        else this.discard(p);
        this.notify("Pizza burned in the oven");
      }
    }
    for (const s of this.stations) s.busyTime += s.occupied * dt;
    this.wipIntegral +=
      this.products.filter(
        (p) =>
          p.start !== undefined &&
          !["delivered", "discarded"].includes(p.state),
      ).length * dt;
    this.queueIntegral +=
      this.products.filter((p) =>
        ["waiting", "assembled", "cooked"].includes(p.state),
      ).length * dt;
    for (const w of this.workers) {
      if (!w.task && !w.manual && Math.floor(this.time * 30) % 10 === 0)
        this.schedule(w);
      if (w.manual) this.manualLabor += dt;
      if (w.task) this.work(w, dt);
      else {
        w.idle += dt;
        w.activity = w.manual ? "Chef • choose a task" : "Idle";
      }
    }
    if (this.time >= this.config.settings.duration - 1e-7) this.close();
  }
  arrive() {
    const available = this.config.recipes.filter((r) => r.enabled);
    let total = available.reduce(
        (s, r) => s + r.weight * Math.max(0.1, 25 / r.price),
        0,
      ),
      roll = this.random() * total,
      r = available[0];
    for (const a of available) {
      roll -= a.weight * Math.max(0.1, 25 / a.price);
      if (roll <= 0) {
        r = a;
        break;
      }
    }
    if (!r) return;
    this.products.push({
      id: this.products.length + 1,
      recipe: clone(r),
      parts: [],
      state: "waiting",
      at: this.time,
      deadline: this.time + this.config.settings.patience,
      expired: false,
      cost: 0,
      quality: 1,
    });
  }
  available(kind: string) {
    return this.stations.filter((s) => {
      const d = equipment(s);
      return (
        d.kind === kind &&
        !s.broken &&
        s.occupied < d.capacity &&
        !this.locks[s.id]
      );
    });
  }
  nearest(w: Worker, ss: Fixture[]) {
    return ss
      .map((s) => ({ s, p: path(this.config, w, approach(s)) }))
      .filter((a) => a.p !== null)
      .sort((a, b) => a.p!.length - b.p!.length)[0]?.s;
  }
  allowed(w: Worker, k: string) {
    return (
      w.role === "General worker" ||
      (k === "prepare" && w.role === "Preparation cook") ||
      (k === "load" && w.role === "Oven operator") ||
      (k === "finish" &&
        ["Packaging assistant", "Oven operator"].includes(w.role)) ||
      (k === "refill" &&
        ["Stock assistant", "Preparation cook"].includes(w.role))
    );
  }
  schedule(w: Worker, forced?: number) {
    const ps = this.products
      .filter(
        (p) =>
          !p.employee && p.state !== "discarded" && p.state !== "delivered",
      )
      .sort((a, b) => a.deadline - b.deadline);
    for (const kind of w.priority === 1
      ? ["prepare", "finish", "load"]
      : ["finish", "load", "prepare"]) {
      if (!this.allowed(w, kind) && !w.manual) continue;
      for (const p of ps) {
        if (forced !== undefined && p.id !== forced) continue;
        let actions: Action[] = [],
          locks: string[] = [],
          target: Fixture | undefined;
        const act = (
          s: Fixture,
          duration: number,
          effect: string,
          part?: string,
        ) => actions.push({ station: s.id, duration, effect, part });
        if (kind === "finish" && p.state === "cooked") {
          const source = this.stations.find((s) => s.id === p.station)!,
            box = this.nearest(w, this.available("box")),
            serve = this.nearest(w, this.available("serve"));
          if (!box || !serve) continue;
          target = source;
          locks = [box.id, serve.id];
          act(source, 0.25, "retrieve");
          act(box, equipment(box).time, "box");
          act(serve, equipment(serve.type).time, "deliver");
        } else if (kind === "load" && p.state === "assembled") {
          const oven = this.nearest(w, this.available("oven"));
          if (!oven) continue;
          const source = this.stations.find((s) => s.id === p.station)!;
          target = oven;
          oven.occupied++;
          act(source, 0.25, "lift");
          act(oven, 0.3, "bake");
        } else if (kind === "prepare" && p.state === "waiting" && !p.expired) {
          const prep = this.nearest(w, this.available("prep"));
          if (!prep) continue;
          const need = p.recipe.parts;
          const compatible = this.stations.filter(
            (s) =>
              equipment(s).kind === "flow" &&
              s.bases.length &&
              s.bases[0].every(
                (n, i, a) =>
                  a.slice(0, i + 1).filter((x) => x === n).length <=
                  need.filter((x) => x === n).length,
              ) &&
              !this.locks[s.id],
          );
          const flow = this.nearest(w, compatible);
          let missing = [...need];
          if (flow)
            for (const n of flow.bases[0])
              missing.splice(missing.indexOf(n), 1);
          const counts: Record<string, number> = {};
          missing.forEach((n) => (counts[n] = (counts[n] || 0) + 1));
          if (
            Object.entries(counts).some(
              ([n, v]) =>
                !this.config.settings.unlimited &&
                (this.config.inventory[n] || 0) - (this.reserved[n] || 0) < v,
            )
          )
            continue;
          const sources = missing.map((n) =>
            this.nearest(
              w,
              this.available("ingredient").filter(
                (s) => equipment(s).ingredient === n,
              ),
            ),
          );
          if (sources.some((s) => !s)) continue;
          target = prep;
          prep.occupied++;
          p.station = prep.id;
          p.start = this.time;
          locks = [prep.id];
          if (flow) {
            locks.push(flow.id);
            act(flow, 0.25, "base");
            act(prep, 0.2, "applyBase");
          }
          for (let i = 0; i < missing.length; i++) {
            const n = missing[i];
            this.reserved[n] = (this.reserved[n] || 0) + 1;
            act(sources[i]!, equipment(sources[i]!).time, "collect", n);
            act(prep, n === "Dough" ? 0.8 : 0.35, "apply", n);
          }
          act(prep, equipment(prep).time, "assemble");
        } else continue;
        const job: Job = {
          id: w.id + "-" + this.time,
          pizza: p.id,
          kind: kind as Job["kind"],
          actions,
          index: 0,
          path: null,
          remaining: 0,
          locks,
          state: "Reserved",
        };
        for (const id of locks) this.locks[id] = job.id;
        p.employee = w.id;
        if (kind === "prepare") p.state = "preparing";
        else p.state = kind === "load" ? "loading" : "finishing";
        w.task = job;
        return;
      }
    }
    if (forced !== undefined) return;
    // Standard bases consume ingredients now and reserve stock, storage and machine time.
    if (this.allowed(w, "refill")) {
      const flow = this.nearest(
        w,
        this.available("flow").filter(
          (s) => s.bases.length + s.occupied < equipment(s).capacity,
        ),
      );
      const parts = ["Dough", "Sauce", "Cheese"];
      if (
        flow &&
        parts.every(
          (n) =>
            this.config.settings.unlimited ||
            (this.config.inventory[n] || 0) - (this.reserved[n] || 0) > 0,
        )
      ) {
        flow.occupied++;
        parts.forEach((n) => (this.reserved[n] = (this.reserved[n] || 0) + 1));
        const job: Job = {
          id: w.id + "-" + this.time,
          kind: "refill",
          actions: parts
            .map((n) => ({
              station: flow.id,
              duration: equipment(flow).time / 3,
              effect: "flowCollect",
              part: n,
            }))
            .concat([
              { station: flow.id, duration: 0, effect: "refill", part: "" },
            ]),
          index: 0,
          path: null,
          remaining: 0,
          locks: [flow.id],
          state: "Reserved",
        };
        this.locks[flow.id] = job.id;
        w.task = job;
      }
    }
  }
  work(w: Worker, dt: number) {
    const j = w.task!,
      a = j.actions[j.index],
      s = this.stations.find((s) => s.id === a.station)!;
    if (!s || s.broken) {
      this.cancel(w);
      return;
    }
    if (j.path === null) {
      j.path = path(this.config, w, approach(s));
      j.remaining = a.duration / w.skill;
      if (j.path === null) {
        this.cancel(w);
        return;
      }
    }
    if (j.path.length) {
      j.state = "Traveling";
      w.activity = "Walking to " + equipment(s).name;
      const n = j.path[0];
      const congestion = this.workers.find(
        (o) =>
          o !== w &&
          o.task?.state === "Processing" &&
          Math.hypot(o.x - n.x, o.z - n.z) < 0.35,
      );
      if (congestion && Math.floor(this.time * 30) % 15 < 5) {
        w.idle += dt;
        w.activity = "Yielding in aisle";
        return;
      }
      const dx = n.x - w.x,
        dz = n.z - w.z,
        d = Math.hypot(dx, dz),
        step = Math.min(d, w.speed * dt);
      w.x += (dx * step) / (d || 1);
      w.z += (dz * step) / (d || 1);
      w.walk += dt;
      w.distance += step;
      this.heat[Math.round(w.x) + "," + Math.round(w.z)] =
        (this.heat[Math.round(w.x) + "," + Math.round(w.z)] || 0) + dt;
      if (d <= step + 1e-7) {
        w.x = n.x;
        w.z = n.z;
        j.path.shift();
      }
      return;
    }
    // Resource contention adds service waiting without locking circular worker routes.
    const occupied = this.workers.find(
      (o) =>
        o !== w &&
        o.task &&
        o.task.state === "Processing" &&
        o.task.actions[o.task.index].station === s.id &&
        equipment(s).kind !== "oven",
    );
    if (occupied) {
      w.idle += dt;
      w.activity = "Waiting for " + equipment(s).name;
      j.state = "Waiting";
      return;
    }
    if (!["oven", "prep", "flow"].includes(equipment(s).kind)) s.busyTime += dt;
    j.state = "Processing";
    w.activity = a.effect + " · " + equipment(s).name;
    w.work += dt;
    j.remaining -= dt;
    if (j.remaining <= 1e-7) {
      this.effect(w, s, a);
      if (!w.task) return;
      j.index++;
      j.path = null;
      if (j.index >= j.actions.length) {
        this.release(w);
        w.tasks++;
        w.experience += 0.01;
      }
    }
  }
  consume(n: string, p?: Product) {
    this.reserved[n] = Math.max(0, (this.reserved[n] || 0) - 1);
    if (!this.config.settings.unlimited) {
      this.config.inventory[n]--;
      if (this.config.inventory[n] === 3) this.notify("Low stock • " + n);
      if (this.config.inventory[n] === 0) this.notify("Out of stock • " + n);
    }
    this.consumed++;
    const cost = portionCosts[n];
    if (p) p.cost += cost;
    this.post("Use " + n, "Ingredients", 0, cost);
  }
  effect(w: Worker, s: Fixture, a: Action) {
    const p = this.products.find((p) => p.id === w.task!.pizza);
    switch (a.effect) {
      case "collect":
        this.consume(a.part!, p);
        w.held = [a.part!];
        break;
      case "apply":
        p!.parts.push(a.part!);
        w.held = [];
        break;
      case "base":
        w.held = s.bases.shift()!;
        break;
      case "applyBase":
        p!.parts.push(...w.held);
        w.held = [];
        break;
      case "assemble":
        p!.state = "assembled";
        break;
      case "lift":
        s.occupied = Math.max(0, s.occupied - 1);
        p!.station = undefined;
        w.held = [...p!.parts];
        break;
      case "bake":
        p!.state = "baking";
        p!.bakeAt = this.time;
        p!.station = s.id;
        w.held = [];
        break;
      case "retrieve":
        s.occupied = Math.max(0, s.occupied - 1);
        p!.station = undefined;
        w.held = [...p!.parts];
        break;
      case "box":
        p!.state = "packaged";
        break;
      case "deliver": {
        w.held = [];
        p!.delivered = this.time;
        if (p!.expired || this.random() > w.accuracy) {
          p!.state = "discarded";
          if (!p!.expired) w.errors++;
          this.waste++;
          this.ingredientWaste += p!.parts.length;
        } else {
          p!.state = "delivered";
          this.post(
            p!.recipe.name + " #" + p!.id,
            "Sales",
            p!.recipe.price,
            0,
            p!.recipe.price,
          );
          if (this.lastOutput) this.intervals.push(this.time - this.lastOutput);
          this.lastOutput = this.time;
          p!.quality = Math.max(
            0,
            1 - ((this.time - p!.at) / this.config.settings.patience) * 0.5,
          );
        }
        break;
      }
      case "flowCollect":
        this.consume(a.part!);
        w.held.push(a.part!);
        break;
      case "refill":
        s.occupied = Math.max(0, s.occupied - 1);
        s.bases.push([...w.held]);
        w.held = [];
        break;
    }
  }
  release(w: Worker) {
    const j = w.task!;
    for (const id of j.locks)
      if (this.locks[id] === j.id) delete this.locks[id];
    const p = this.products.find((p) => p.id === j.pizza);
    if (p) p.employee = undefined;
    w.task = undefined;
  }
  cancel(w: Worker) {
    const j = w.task!;
    for (const a of j.actions.slice(j.index))
      if (a.effect === "collect" || a.effect === "flowCollect")
        this.reserved[a.part!] = Math.max(0, (this.reserved[a.part!] || 0) - 1);
    const p = this.products.find((p) => p.id === j.pizza);
    if (j.kind === "prepare") this.ingredientWaste += w.held.length;
    if (p) this.discard(p);
    if (j.kind === "load") {
      const oven = j.actions.at(-1)!;
      const s = this.stations.find((s) => s.id === oven.station);
      if (s) s.occupied = Math.max(0, s.occupied - 1);
    }
    if (j.kind === "refill") {
      const s = this.stations.find((s) => s.id === j.actions[0].station);
      if (s) s.occupied = Math.max(0, s.occupied - 1);
      this.ingredientWaste += w.held.length;
    }
    w.held = [];
    this.release(w);
  }
  discard(p: Product) {
    if (p.state === "discarded") return;
    if (p.station) {
      const s = this.stations.find((s) => s.id === p.station);
      if (s) s.occupied = Math.max(0, s.occupied - 1);
    }
    p.state = "discarded";
    if (p.start !== undefined) {
      this.waste++;
      this.ingredientWaste += p.parts.length;
    }
  }
  event(name: string) {
    if (this.phase !== "open") return;
    if (name === "Rush") {
      this.config.settings.interval = Math.max(
        1,
        this.config.settings.interval * 0.7,
      );
      this.notify("Dinner rush • customers arrive more often");
    } else {
      const s = this.stations.find(
        (s) => equipment(s).kind === "oven" && !s.broken,
      );
      if (s) {
        s.broken = true;
        this.notify("Oven breakdown • select it to repair");
        for (const w of this.workers)
          if (w.task?.actions.some((a) => a.station === s.id)) this.cancel(w);
        for (const p of this.products.filter(
          (p) =>
            p.station === s.id && !["delivered", "discarded"].includes(p.state),
        ))
          this.discard(p);
      }
    }
  }
  repair(id: string) {
    const s = this.stations.find((s) => s.id === id)!;
    if (!this.afford(80)) throw Error("Repair costs $80");
    this.post("Repair " + equipment(s).name, "Repairs", -80, 80);
    s.broken = false;
  }
  close() {
    if (this.phase !== "open") return;
    if (this.time > this.config.settings.duration - 1e-6)
      this.time = this.config.settings.duration;
    this.phase = "closed";
    for (const w of this.workers) if (w.task) this.cancel(w);
    for (const p of this.products)
      if (!["delivered", "discarded"].includes(p.state)) this.discard(p);
    for (const w of this.workers)
      this.post("Wages " + w.name, "Wages", -w.wage, w.wage);
    const settings = this.config.settings;
    this.post("Daily rent", "Rent", -settings.rent, settings.rent);
    this.post(
      "Utilities",
      "Utilities",
      -settings.utilities,
      settings.utilities,
    );
    for (const s of this.stations) {
      const d = equipment(s),
        cost = d.operating + d.maintenance;
      this.post(d.name + " upkeep", "Equipment", -cost, cost);
    }
    if (settings.spoilage)
      for (const [n, q] of Object.entries(this.config.inventory)) {
        const amount = Math.floor(q * 0.05);
        this.config.inventory[n] -= amount;
        this.ingredientWaste += amount;
        this.post("Spoiled " + n, "Spoilage", 0, amount * portionCosts[n]);
      }
    const report = this.report();
    this.reports.push(report);
    this.reputation = Math.max(
      0.1,
      Math.min(1, this.reputation * 0.8 + (report.satisfaction ?? 0) * 0.2),
    );
    const total = this.reports.reduce((s, r) => s + r.completed, 0),
      profit = this.reports.reduce((s, r) => s + r.profit, 0);
    this.stage =
      1 +
      (total >= 10 && profit > 0 ? 1 : 0) +
      (total >= 30 && this.reputation > 0.55 ? 1 : 0) +
      (total >= 70 && profit > 1000 ? 1 : 0) +
      (total >= 150 && this.reputation > 0.75 ? 1 : 0);
    if (this.cash < 0)
      this.notify(
        "Cash below zero. Sell equipment or reduce expenses before opening again.",
      );
  }
  nextDay() {
    if (this.phase !== "closed") return;
    this.day++;
    this.config.settings.interval =
      this.baseInterval || this.config.settings.interval;
    this.phase = "planning";
    this.time = 0;
    this.products = [];
    this.nextArrival = 0;
    this.acc = 0;
    this.wipIntegral =
      this.queueIntegral =
      this.waste =
      this.ingredientWaste =
      this.consumed =
      this.lastOutput =
        0;
    this.intervals = [];
    this.eventsDone = false;
    this.manualLabor = 0;
    this.heat = {};
    for (const s of this.stations) {
      s.occupied = s.busyTime = 0;
    }
    for (const w of this.workers) {
      w.manual = false;
      w.work = w.walk = w.idle = w.distance = w.tasks = w.errors = 0;
      w.held = [];
    }
    this.history = [];
    this.future = [];
    this.historyCosts = [];
    this.futureCosts = [];
  }
  report() {
    const ps = this.products,
      done = ps.filter((p) => p.state === "delivered"),
      n = done.length,
      t = this.time,
      tx = this.ledger.filter((t) => t.day === this.day),
      sum = (k: "cash" | "expense" | "revenue") =>
        tx.reduce((n, t) => n + t[k], 0),
      avg = (a: number[]) =>
        a.length ? a.reduce((a, b) => a + b, 0) / a.length : null;
    return {
      day: this.day,
      seconds: t,
      received: ps.length,
      completed: n,
      unfulfilled: ps.length - n,
      expired: ps.filter((p) => p.expired).length,
      incorrect: this.workers.reduce((n, w) => n + w.errors, 0),
      burned: ps.filter((p) => p.burned).length,
      produced: ps.filter((p) => p.bakeAt !== undefined).length,
      waste: this.waste,
      consumed: this.consumed,
      ingredientWaste: this.ingredientWaste,
      orderTime: avg(done.map((p) => p.delivered! - p.at)),
      productionTime: avg(done.map((p) => p.delivered! - p.start!)),
      cycle: avg(this.intervals),
      throughput: t ? n / t : 0,
      avgWip: t ? this.wipIntegral / t : 0,
      avgQueue: t ? this.queueIntegral / t : 0,
      walk: this.workers.reduce((n, w) => n + w.walk, 0),
      work: this.workers.reduce((n, w) => n + w.work, 0),
      idle: this.workers.reduce((n, w) => n + w.idle, 0),
      distance: this.workers.reduce((n, w) => n + w.distance, 0),
      laborProductivity:
        t && this.workers.length ? n / (t * this.workers.length) : null,
      accuracy:
        n + this.workers.reduce((n, w) => n + w.errors, 0)
          ? n / (n + this.workers.reduce((n, w) => n + w.errors, 0))
          : null,
      satisfaction: avg(done.map((p) => p.quality)),
      revenue: sum("revenue"),
      expenses: sum("expense"),
      profit: sum("revenue") - sum("expense"),
      cashFlow: sum("cash"),
      cash: this.cash,
      costPerOrder: n ? sum("expense") / n : null,
      employeeUtilization:
        t && this.workers.length
          ? this.workers.reduce((s, w) => s + w.work + w.walk, 0) /
            (t * this.workers.length)
          : null,
      ovenUtilization: t
        ? this.stations
            .filter((s) => equipment(s).kind === "oven")
            .reduce((n, s) => n + s.busyTime, 0) /
          (t *
            (this.stations
              .filter((s) => equipment(s).kind === "oven")
              .reduce((n, s) => n + equipment(s).capacity, 0) || 1))
        : null,
      preparationUtilization: t
        ? this.stations
            .filter((s) => equipment(s).kind === "prep")
            .reduce((n, s) => n + s.busyTime, 0) /
          (t *
            (this.stations
              .filter((s) => equipment(s).kind === "prep")
              .reduce((n, s) => n + equipment(s).capacity, 0) || 1))
        : null,
      manualLabor: this.manualLabor,
      staff: this.workers.length,
      investment: this.stations.reduce((n, s) => n + equipment(s).price, 0),
      utilization: Object.fromEntries(
        this.stations.map((s) => [
          s.id,
          t ? s.busyTime / (t * equipment(s).capacity) : 0,
        ]),
      ),
    };
  }
}
