import { test } from "node:test";
import assert from "node:assert/strict";
import { Kitchen, fresh, route, bakeTime } from "../src/kitchen.ts";
import { Gesture } from "../src/gesture.ts";
function advance(g, seconds) {
  for (let i = 0; i < seconds * 60; i++) g.tick(1 / 60);
}
const queue = (g, actions = route) =>
  actions.forEach((s) => assert.ok(g.tap(s), s + " rejected " + g.message));
test("all 11 touches, including two on prep and oven, stay in order and pay once", () => {
  const g = new Kitchen(fresh());
  queue(g);
  assert.deepEqual(
    g.queue.map((j) => j.station),
    route,
  );
  assert.equal(g.x, -0.85);
  advance(g, 19);
  assert.equal(g.served, 1);
  assert.equal(g.spent, 3);
  assert.equal(g.hand, "Empty");
  assert.equal(g.stock, 3);
  assert.ok(g.tips > 0);
  assert.equal(g.settle().cash, 49 + g.tips);
  assert.equal(g.p.cash, 40);
});
test("chef can queue all 8, wait until ready, tap 3 more", () => {
  const g = new Kitchen(fresh());
  queue(g, route.slice(0, 8));
  advance(g, 15);
  assert.ok(g.readyIn <= 0);
  assert.equal(g.hand, "Empty");
  queue(g, route.slice(8));
  advance(g, 5);
  assert.equal(g.served, 1);
});
test("undo and clear preserve committed work and recover wrong station", () => {
  const g = new Kitchen(fresh());
  assert.equal(g.tap("Box"), false);
  queue(g, route.slice(0, 2));
  g.undo();
  advance(g, 3);
  assert.equal(g.hand, "Dough");
  queue(g, route.slice(1, 6));
  g.undo(true);
  assert.equal(g.hand, "Dough");
  assert.equal(g.stock, 3);
  queue(g, route.slice(1));
  advance(g, 18);
  assert.equal(g.served, 1);
});
test("stock refills and wages charge once", () => {
  const p = { ...fresh(), stock: 0, helper: true };
  const g = new Kitchen(p);
  queue(g);
  advance(g, 20);
  assert.equal(g.served, 1);
  assert.equal(g.stock, 3);
  assert.equal(g.net, 3 + g.tips);
});
test("16 queued jobs keep both ticket identities", () => {
  const g = new Kitchen(fresh());
  g.add();
  queue(g);
  queue(g, route.slice(0, 5));
  assert.equal(g.queue.at(-1).id, 2);
  assert.equal(g.tap("Prep"), false);
  advance(g, 22);
  assert.equal(g.hand, "Cheese");
  assert.equal(g.served, 1);
  assert.equal(g.active.step, 5);
  queue(g, route.slice(5));
  advance(g, 15);
  assert.equal(g.served, 2);
});
test("move equipment without losing ability to finish", () => {
  const p = fresh();
  [p.layout.Dough, p.layout.Box] = [p.layout.Box, p.layout.Dough];
  p.oven = 2;
  const g = new Kitchen(p);
  queue(g);
  advance(g, 20);
  assert.equal(g.served, 1);
  assert.equal(bakeTime(g.p), 3);
});
test("paused time and ended shifts cannot consume stock", () => {
  const g = new Kitchen(fresh());
  queue(g);
  g.paused = true;
  advance(g, 20);
  assert.equal(g.stock, 4);
  assert.equal(g.time, 0);
  g.paused = false;
  advance(g, 125);
  assert.equal(g.done, true);
  assert.equal(g.tap("Dough"), false);
  assert.equal(g.remaining, 0);
});
test("burned order can be cooked again", () => {
  const g = new Kitchen({ ...fresh(), day: 2 });
  queue(g, route.slice(0, 8));
  advance(g, 30);
  assert.equal(g.waste, 1);
  assert.equal(g.active.step, 0);
  queue(g);
  advance(g, 20);
  assert.equal(g.served, 1);
  assert.equal(g.spent, 6);
});
test("drag, pinch, two to one and cancellation never cook", () => {
  let touches = 0;
  const w = {
    pinch() {},
    drag() {},
    project: () => ({ x: 500, y: 500 }),
    pick: () => "Dough",
    scale: 20,
  };
  const gesture = new Gesture(
      () => w,
      () => touches++,
    ),
    a = { x: 2, y: 4 },
    b = { x: 55, y: 10 };
  gesture.change([a]);
  gesture.change([b]);
  gesture.change([], b);
  gesture.change([a]);
  gesture.change([a, b]);
  gesture.change([a, b]);
  gesture.change([a]);
  gesture.change([], a);
  gesture.change([a]);
  gesture.change([], undefined, true);
  gesture.change([], a);
  assert.equal(touches, 0);
  gesture.change([a]);
  gesture.change([], a);
  assert.equal(touches, 1);
});
