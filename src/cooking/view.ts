import { visitor } from "./neighborhood";
import * as T from "three";
import { ManagementView } from "../management-view";
import { View } from "../view";
import { Business } from "../sim/engine";
import { Campaign } from "./campaign";
import { CookingSession } from "./session";
import { worker, Product } from "../sim/world";
export class CookingView {
  view: ManagementView;
  adapter!: Business;
  visitors = new Map<number, ReturnType<typeof visitor>>();
  pool: ReturnType<typeof visitor>[] = [];
  constructor(v: View) {
    this.view = new ManagementView(v);
  }
  enter(c: Campaign) {
    this.pool = [];
    this.visitors.clear();
    this.view.previewHour = 0;
    this.view.opened = false;
    this.adapter = c.builder;
    this.adapter.config.workers = [worker(0)];
    this.adapter.config.workers[0].id = "player";
    this.adapter.config.workers[0].name = "You";
    this.view.enter(this.adapter);
  }
  begin(s: CookingSession) {
    this.pool = [];
    this.visitors.clear();
    this.view.previewHour = 0;
    this.view.opened = false;
    this.adapter = new Business("sandbox", s.config);
    this.adapter.config = s.config;
    this.adapter.config.workers = s.chefs.map((a, i) => {
      const w = worker(i);
      w.id = a.actorId;
      w.name = i === 0 ? "You" : a.assistant!.type + " helper";
      return w;
    });
    this.view.enter(this.adapter);
    this.view.opened = true;
    this.view.build = false;
    this.view.recenter();
    this.view.snap();
  }
  countdown = 0;
  sync(s: CookingSession, dt = 1 / 60, alpha = 1) {
    const b = this.adapter;
    b.time = s.time;
    this.view.happy = s.streak >= 2;
    b.heat = s.heat;
    for (const [i, a] of s.chefs.entries()) {
      const w = b.workers[i];
      const prev = a.previous ?? a.pos;
      w.x = prev.x + (a.pos.x - prev.x) * alpha;
      w.z = prev.z + (a.pos.z - prev.z) * alpha;
      w.held = typeof a.held === "string" ? [a.held] : a.held?.parts || [];
      w.activity =
        typeof a.held === "object" && a.held.state === "burned"
          ? "Burned pizza"
          : a.taskLabel;
      w.distance = a.stats.distance;
      w.work = a.stats.prep + a.stats.pack;
      w.walk = a.stats.walk;
      if (a.queue.length) {
        w.task = {
          id: a.actorId,
          kind: "prepare",
          state: a.walking ? "Traveling" : "Processing",
          path: a.path,
          actions: [
            {
              station: a.queue[0].s.name,
              duration: a.duration,
              effect:
                typeof a.held === "object" && a.held.state === "boxed"
                  ? "deliver"
                  : "cook",
            },
          ],
          index: 0,
          remaining: a.busy,
          locks: [],
        };
      } else {
        w.task = undefined;
        if (typeof a.held === "object" && a.held.state === "boxed")
          w.task = {
            id: a.actorId,
            kind: "finish",
            state: "Waiting",
            path: [],
            actions: [{ station: "", duration: 0, effect: "deliver" }],
            index: 0,
            remaining: 0,
            locks: [],
          };
      }
      const model = this.view.actors.get(a.actorId);
      if (model) model.root.rotation.y = a.angle;
    }
    const products: Product[] = [];
    for (const f of s.config.fixtures) {
      const slots = s.slots[f.id];
      for (const p of slots) {
        const i = s.pizzas.indexOf(p);
        products.push({
          id: i,
          recipe: {
            id: "",
            name: "",
            parts: p.parts,
            price: 0,
            weight: 1,
            enabled: true,
          },
          parts: p.parts,
          state:
            p.state === "raw"
              ? "preparing"
              : p.state === "ready"
                ? "cooked"
                : p.state === "boxed"
                  ? "cooked"
                  : p.state === "burned"
                    ? "burned"
                    : "baking",
          at: 0,
          cost: 0,
          expired: false,
          deadline: 0,
          quality: 1,
          station: f.id,
        });
      }
      for (const [i, parts] of f.bases.entries())
        products.push({
          id: 100000 + s.config.fixtures.indexOf(f) * 10 + i,
          recipe: {
            id: "",
            name: "",
            parts,
            price: 0,
            weight: 1,
            enabled: true,
          },
          parts,
          state: "preparing",
          at: 0,
          cost: 0,
          expired: false,
          deadline: 0,
          quality: 1,
          station: f.id,
        });
      f.occupied = slots.length;
    }
    b.products = products;
    this.view.city.nearDoor = false;
    for (const c of s.customers) {
      let model = this.visitors.get(c.id);
      if (c.state === "gone") {
        if (model) {
          model.root.visible = false;
          this.pool.push(model);
          this.visitors.delete(c.id);
        }
        continue;
      }
      if (Math.abs(c.x - s.config.width + 0.46) < 1.08 && c.z > s.config.depth)
        this.view.city.nearDoor = true;
      if (!model) {
        model = this.pool.pop() ?? visitor(this.view.street, c.id);
        this.visitors.set(c.id, model);
      }
      model.root.visible = true;
      model.takeout.visible = !!c.collected;
      const goal = c.path[0],
        happy = c.stage === "receiving";
      model.root.position.set(
        c.x,
        happy
          ? 0.17 * Math.abs(Math.sin(c.talk * 10))
          : goal
            ? 0.034 * Math.abs(Math.sin(s.time * 10))
            : 0,
        c.z,
      );
      if (c.id === 1 && this.countdown > 0) {
        const t = this.countdown;
        const { width: w, depth: d } = s.config;
        model.root.position.set(
          w - 2 + Math.min(3.15, t * 2.1),
          0.035 * Math.abs(Math.sin(t * 10)),
          d + 0.85 + Math.min(0.57, t * 0.69) - Math.max(0, t - 1.5) * 1.86,
        );
        this.view.city.nearDoor = t > 0.36 && t < 1.99;
        model.root.rotation.y = t > 1.5 ? 0 : -1.67;
        model.legs.forEach(
          (leg, i) => (leg.rotation.x = Math.sin(t * 10 + i * Math.PI) * 0.4),
        );
        continue;
      }
      const angle = goal ? Math.atan2(goal.x - c.x, goal.z - c.z) : Math.PI;
      const delta = angle - model.root.rotation.y;
      model.root.rotation.y +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 19));
      model.root.rotation.z = c.impatient
        ? 0.102 * Math.sin(s.time * 9)
        : 0.016 * Math.sin(s.time * 2 + c.id);
      model.root.rotation.x =
        c.state === "ordering" ? 0.14 * Math.sin(c.talk * 6) : 0;
      model.legs.forEach(
        (leg, i) =>
          (leg.rotation.x = goal
            ? Math.sin(s.time * 10 + i * Math.PI) * 0.4
            : 0),
      );
    }
  }
  render(dt: number, s?: CookingSession, alpha = 1) {
    if (s) this.sync(s, s.paused ? 0 : dt, alpha);
    this.view.render(s?.paused ? 0 : dt);
  }
  leave() {
    this.view.leave();
  }
}
