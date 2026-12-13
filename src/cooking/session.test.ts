import { it, expect } from "vitest";
import { CookingSession, kitchen, Assistant, assistantTypes } from "./session";
import { Campaign } from "./campaign";
import { equipment } from "../sim/catalog";
const all: Assistant[] = assistantTypes.map((type, i) => ({
  id: "helper" + i,
  type,
  speed: 5,
  enabled: true,
  preparation: "Sauce",
  oven: "Both",
}));
function id(s: CookingSession, model: string) {
  return s.config.fixtures.find((f) => equipment(f).model === model)!.id;
}
function command(s: CookingSession, model: string) {
  s.select(id(s, model));
  for (let i = 0; i < 6000 && s.player.queue.length && !s.done; i++) s.tick();
}
function cheese(s: CookingSession, oven = "Oven 1") {
  for (const n of [
    "Dough",
    "Prep A",
    "Sauce",
    "Prep A",
    "Cheese",
    "Prep A",
    "Prep A",
    oven,
  ])
    command(s, n);
  s.advance(5);
  for (const n of [oven, "Box", "Serve"]) command(s, n);
}
it("starts Career with $500, one player and no assistants", () => {
  const c = new Campaign();
  expect(c.money).toBe(500);
  expect(c.assistants).toHaveLength(0);
  expect(c.open().chefs).toHaveLength(1);
});
it("manual cooking drives Career earnings and tips", () => {
  const s = new CookingSession(kitchen());
  cheese(s);
  expect(s.report().completed).toBe(1);
  expect(s.income).toBe(10);
  expect(s.tips).toBeGreaterThan(0);
  expect(s.player.stats.distance).toBeGreaterThan(0);
  expect(s.report().assistantDistance).toBe(0);
});
it("all assistants together cannot run the restaurant without player input", () => {
  const c = kitchen(true);
  const s = new CookingSession(c, all);
  s.advance(89);
  expect(s.report().completed).toBe(0);
  expect(s.income).toBe(0);
  expect(s.pizzas.every((p) => !p.playerMade)).toBe(true);
});
it("freezes physics, orders and baking while paused", () => {
  const s = new CookingSession(kitchen());
  s.select(id(s, "Dough"));
  s.paused = true;
  s.advance(20);
  expect(s.time).toBe(0);
  expect(s.player.pos).toEqual({ x: 4, z: 3 });
  expect(s.received).toBe(1);
});
it("assistant wages repeat and hiring charges cash", () => {
  const c = new Campaign();
  c.hire("Dough");
  expect(c.money).toBe(300);
  c.open().advance(c.config.settings.duration);
  const a = c.close();
  expect(a.wages).toBe(30);
  c.next();
  c.open().advance(c.config.settings.duration);
  expect(c.close().wages).toBe(30);
});
it("previews cost nothing, purchases charge only after valid placement", () => {
  const c = new Campaign();
  expect(() => c.placement("oven", 3, 2, 0)).toThrow();
  expect(c.money).toBe(500);
  c.placement("oven", 7, 4, 0);
  expect(c.money).toBe(150);
  c.undo();
  expect(c.money).toBe(500);
  c.undo(true);
  expect(c.money).toBe(150);
});
it("seeded orders repeat in manually played layouts", () => {
  const a = new CookingSession(kitchen(true)),
    b = new CookingSession(kitchen(true));
  a.advance(45);
  b.advance(45);
  expect(a.orders).toEqual(b.orders);
});
it("saves and loads cooking progression separately from management saves", () => {
  const c = new Campaign();
  c.hire("Dough");
  const b = Campaign.restore(c.snapshot());
  expect(b.assistants).toEqual(c.assistants);
  expect(b.money).toBe(300);
  expect(() => Campaign.restore({})).toThrow();
});
it("oven and packaging assistants complete only a pizza explicitly released by the player", () => {
  const s = new CookingSession(
    kitchen(true),
    all.filter((a) => ["Oven", "Packaging"].includes(a.type)),
  );
  for (const n of ["Dough", "Prep A", "Sauce", "Prep A", "Cheese", "Prep A"])
    command(s, n);
  s.advance(2);
  expect(s.report().completed).toBe(0);
  const prep = s.config.fixtures.find((f) => equipment(f).kind === "prep")!;
  s.slots[prep.id][0].finished = true;
  s.advance(35);
  expect(s.report().completed).toBe(1);
  expect(s.income).toBe(10);
  expect(s.report().assistantDistance).toBeGreaterThan(0);
  expect(s.slots[prep.id]).toHaveLength(0);
});
it("oven capacity accepts two distinct pizzas and never duplicates either", () => {
  const c = kitchen(true);
  c.fixtures.find((f) => f.type === "oven")!.type = "double";
  const s = new CookingSession(c);
  for (let j = 0; j < 2; j++)
    for (const n of [
      "Dough",
      "Prep A",
      "Sauce",
      "Prep A",
      "Cheese",
      "Prep A",
      "Prep A",
      "Oven 1",
    ])
      command(s, n);
  const oven = c.fixtures.find((f) => f.type === "double")!;
  expect(s.slots[oven.id]).toHaveLength(2);
  expect(new Set(s.slots[oven.id]).size).toBe(2);
});
it("PizzaFlow consumes ingredients when preparing the batch, not when collecting", () => {
  const c = kitchen(true);
  c.fixtures.push({
    id: "flow",
    type: "flow",
    x: 0,
    z: 4,
    rotation: 270,
    broken: false,
    occupied: 0,
    busyTime: 0,
    bases: [],
  });
  const s = new CookingSession(c);
  command(s, "PizzaFlow");
  expect(s.config.fixtures.find((f) => f.id === "flow")!.bases).toHaveLength(3);
  expect(s.player.stats.consumed).toBe(9);
  command(s, "PizzaFlow");
  expect(s.player.stats.consumed).toBe(9);
  expect(typeof s.player.held).toBe("object");
});
it("inventory stock and ingredient cost are not duplicated by assistant/player contention", () => {
  const c = kitchen();
  c.inventory.Dough = 1;
  const s = new CookingSession(
    c,
    all.filter((a) => a.type === "Dough"),
  );
  command(s, "Dough");
  s.advance(10);
  expect(s.config.inventory.Dough).toBe(0);
  expect(s.chefs.reduce((n, a) => n + a.stats.consumed, 0)).toBe(1);
});
it("wrong deliveries keep the ticket available and do not award money", () => {
  const s = new CookingSession(kitchen());
  for (const n of [
    "Dough",
    "Prep A",
    "Sauce",
    "Prep A",
    "Pepperoni",
    "Prep A",
    "Prep A",
    "Oven 1",
  ])
    command(s, n);
  s.advance(5);
  for (const n of ["Oven 1", "Box", "Serve"]) command(s, n);
  expect(s.income).toBe(0);
  expect(s.report().incorrect).toBe(1);
  expect(s.orders[0].id).toBe(1);
});
it("faster equipment changes actual interaction and baking times", () => {
  const base = new CookingSession(kitchen(true));
  const c = kitchen(true);
  c.fixtures.find((s) => s.type === "oven")!.type = "fastOven";
  c.fixtures.find((s) => s.type === "ingredient0")!.type = "doughMachine";
  const fast = new CookingSession(c);
  command(base, "Dough");
  command(fast, "Dough");
  expect(fast.time).toBeLessThan(base.time);
  const oven = c.fixtures.find((s) => s.type === "fastOven")!;
  const p = fast.player.make(["Dough", "Sauce", "Cheese"]);
  p.state = "baking";
  p.times.baking = fast.time;
  fast.slots[oven.id].push(p);
  fast.advance(3);
  expect(p.state).toBe("ready");
});
it("stock credit prevents paying twice for ingredient purchases", () => {
  const c = new Campaign();
  c.buyStock("Cheese", 0.55);
  expect(c.money).toBe(489);
  const s = c.open();
  cheese(s);
  const result = c.close();
  expect(result.ingredients).toBe(0);
  expect(result.finalMoney).toBeCloseTo(
    489 +
      result.earnings +
      result.tips +
      result.reward -
      result.wages -
      result.operating,
  );
});
it("closed shifts charge idle assistants, too", () => {
  const c = new Campaign();
  c.hire("Dough");
  c.assistants[0].enabled = false;
  c.open().advance(c.config.settings.duration);
  expect(c.close().wages).toBe(30);
});
it("player can walk independently and navigation avoids furniture", () => {
  const s = new CookingSession(kitchen(true));
  s.move(0, 6);
  s.advance(3);
  expect(s.player.pos).toEqual({ x: 0, z: 6 });
  const before = { ...s.player.pos };
  s.move(3, 2);
  s.advance(3);
  expect(s.player.pos).toEqual(before);
});
it("large orders keep one ticket until all pizzas have been delivered", () => {
  const s = new CookingSession(kitchen(true), [], 6);
  s.orders[0].bundle = 2;
  s.orders[0].remaining = 2;
  cheese(s);
  expect(s.orders[0].remaining).toBe(1);
  expect(s.income).toBe(10);
  cheese(s);
  expect(s.orders.some((o) => o.id === 1)).toBe(false);
  expect(s.income).toBe(20);
});
it("closing records abandoned ingredients and clears shared reservations once", () => {
  const s = new CookingSession(kitchen());
  command(s, "Dough");
  expect(s.player.held).toBe("Dough");
  s.finish();
  expect(s.report().waste).toBe(1);
  expect(s.player.held).toBeUndefined();
  s.finish();
  expect(s.report().waste).toBe(1);
  expect(s.locks).toEqual({});
});
it("rotating equipment changes the chef interaction side", () => {
  const c = kitchen(true);
  const dough = c.fixtures.find((f) => f.type === "ingredient0")!;
  dough.rotation = 90;
  const s = new CookingSession(c);
  command(s, "Dough");
  expect(s.player.pos).toEqual({ x: dough.x - 1, z: dough.z });
});
it("refill shortcut sends the chef to storage without consuming an ingredient", () => {
  const s = new CookingSession(kitchen(true));
  const dough = id(s, "Dough");
  s.stock[dough] = 2;
  expect(s.supplies()[0].left).toBe(2);
  s.restock();
  expect(s.player.queue[0].s.name).toBe(id(s, "Fridge"));
  s.advance(5);
  expect(s.stock[dough]).toBe(12);
  expect(s.player.held).toBeUndefined();
});
it("empty stores cannot create a refill and a late stock helper never takes food", () => {
  const c = kitchen();
  c.inventory.Dough = 0;
  const s = new CookingSession(c, all);
  s.restock();
  expect(s.player.queue).toHaveLength(0);
  const a = s.chefs.find((a) => a.assistant?.type === "Stock")!;
  s.interact(a, s.fixture(id(s, "Sauce")));
  expect(a.held).toBeUndefined();
});
it("allows a rescue shift, then closes a persistently insolvent career", () => {
  const c = new Campaign();
  c.money = 0;
  c.open();
  c.close();
  expect(c.bankrupt).toBe(false);
  c.next();
  c.open();
  c.close();
  expect(c.bankrupt).toBe(true);
  expect(() => c.open()).toThrow(/Bankruptcy/);
  expect(Campaign.restore(c.snapshot()).bankrupt).toBe(true);
});
it("changes future demand without replacing the current ticket", () => {
  const s = new CookingSession(kitchen(true));
  const order = s.orders[0];
  s.changeDemand(5);
  expect(s.nextArrival).toBe(5);
  s.changeDemand(20);
  expect(s.orders[0]).toBe(order);
  expect(s.nextArrival).toBe(20);
});
it("discounts expansion of the same kitchen at level five", () => {
  const c = new Campaign();
  c.shift = 9;
  c.expand();
  expect(c.money).toBe(300);
  expect(c.config.width).toBe(10);
});
