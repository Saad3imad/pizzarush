import { test } from "node:test";
import assert from "node:assert/strict";
import { Kitchen, fresh, route } from "../src/kitchen.ts";
function thirdOrder() {
  const g = new Kitchen(fresh());
  g.add();
  g.add();
  g.selected = 3;
  assert.ok(g.active.extra);
  return g;
}
test("third visitor orders two cheese portions and the queue predicts both", () => {
  const g = thirdOrder();
  for (const tap of route.slice(0, 6)) assert.ok(g.tap(tap));
  assert.equal(g.tap("Prep"), false);
  for (const tap of route.slice(4)) assert.ok(g.tap(tap));
  assert.equal(g.queue.length, 13);
  for (let i = 0; i < 1400; i++) g.tick(1 / 60);
  assert.equal(g.sales, 15);
  assert.equal(g.spent, 4);
  assert.equal(g.served, 1);
  assert.ok(!g.orders.some((o) => o.id === 3));
});
test("undo projected extra cheese never spends a portion or moves a ticket", () => {
  const g = thirdOrder();
  for (const tap of route.slice(0, 6)) g.tap(tap);
  g.undo();
  assert.equal(g.choose().step, 5);
  g.undo(true);
  assert.equal(g.active.step, 0);
  assert.equal(g.spent, 0);
  assert.equal(g.stock, 4);
});
