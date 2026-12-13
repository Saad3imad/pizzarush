import { describe, it, expect } from "vitest";
import { Business, STEP } from "./engine";
import { initial, valid, worker, clone, path, approach } from "./world";
import { equipment } from "./catalog";
function simulation(staff = 2) {
  const c = initial(true);
  c.workers = Array.from({ length: staff }, (_, i) => worker(i));
  const b = new Business("sandbox", c);
  b.open();
  b.run();
  return b;
}
describe("business simulation", () => {
  it("autonomously delivers without duplicate orders or revenue", () => {
    const b = simulation();
    console.log(b.report());
    expect(b.report().completed).toBeGreaterThan(4);
    expect(b.ledger.filter((t) => t.category === "Sales")).toHaveLength(
      b.report().completed,
    );
    expect(
      new Set(
        b.ledger
          .filter((t) => t.category === "Sales")
          .map((t) => t.description),
      ).size,
    ).toBe(b.report().completed);
  });
  it("repeats identical experiments", () =>
    expect(simulation().report()).toEqual(simulation().report()));
  it("scales time identically", () => {
    const a = new Business("sandbox"),
      b = new Business("sandbox");
    a.open();
    b.open();
    for (let i = 0; i < 180; i++) a.advance(1);
    b.advance(180);
    expect(a.report()).toEqual(b.report());
  });
  it("freezes paused activity", () => {
    const a = new Business();
    a.open();
    a.paused = true;
    for (let i = 0; i < 30; i++) a.tick();
    expect(a.time).toBe(0);
    expect(a.products).toHaveLength(0);
  });
  it("validates footprints, directions, overlaps, entrance and routes", () => {
    const c = initial();
    expect(valid(c)).toBe("");
    c.fixtures[0].x = 2;
    expect(valid(c)).toMatch(/overlaps/);
    c.fixtures[0].x = 1;
    c.fixtures[0].rotation = 180;
    expect(valid(c)).toMatch(/unreachable/);
    c.fixtures[0].rotation = 0;
    c.fixtures[0].x = 0;
    c.fixtures[0].z = c.depth - 1;
    expect(valid(c)).toMatch(/entrance/);
    expect(
      path(initial(), { x: 0, z: 6 }, approach(initial().fixtures[0])),
    ).not.toBeNull();
  });
  it("uses real inventory and fails with missing stock", () => {
    const c = initial();
    c.inventory.Dough = 0;
    const b = new Business("career", c);
    b.open();
    b.run();
    expect(b.report().completed).toBe(0);
    expect(b.consumed).toBe(0);
  });
  it("reconciles stock purchase, consumption, wages and cash", () => {
    const b = new Business();
    b.purchase("Dough", 10);
    expect(b.cash).toBe(4995.5);
    expect(b.ledger[0].expense).toBe(0);
    b.open();
    b.run();
    expect(b.ledger.filter((t) => t.category === "Wages")).toHaveLength(1);
    expect(b.cash).toBeCloseTo(5000 + b.ledger.reduce((s, t) => s + t.cash, 0));
    const cash = b.cash;
    b.close();
    expect(b.cash).toBe(cash);
    b.nextDay();
    b.open();
    b.run();
    expect(b.ledger.filter((t) => t.category === "Wages")).toHaveLength(2);
  });
  it("charges only confirmed equipment, resale, undo and redo", () => {
    const b = new Business();
    expect(() => b.place("oven", 3, 2)).toThrow();
    expect(b.cash).toBe(5000);
    b.place("oven", 7, 4);
    expect(b.cash).toBe(4200);
    b.undo();
    expect(b.cash).toBe(5000);
    b.undo(true);
    expect(b.cash).toBe(4200);
    b.sell(b.stations.at(-1)!.id);
    expect(b.cash).toBe(4680);
  });
  it("reserves limited stock without negatives with 8 employees", () => {
    const c = initial();
    c.workers = Array.from({ length: 8 }, (_, i) => worker(i));
    c.inventory.Dough = 2;
    const b = new Business("career", c);
    b.open();
    b.run();
    expect(
      b.products.filter((p) => p.start !== undefined).length,
    ).toBeLessThanOrEqual(2);
    expect(Object.values(b.config.inventory).every((n) => n >= 0)).toBe(true);
  });
  it("recovers equipment breakdown and ends reservations", () => {
    const b = new Business("sandbox");
    b.open();
    b.advance(20);
    b.event("Breakdown");
    b.run();
    expect(b.locks).toEqual({});
    expect(b.workers.every((w) => !w.task)).toBe(true);
    expect(Object.values(b.reserved).every((n) => n === 0)).toBe(true);
  });
});
import { snapshot, restore, runExperiment } from "./saves";
it("round-trips business state and rejects corrupt data", () => {
  const b = simulation();
  const copy = restore(snapshot(b));
  expect(copy.report()).toEqual(b.report());
  copy.nextDay();
  copy.open();
  copy.run();
  expect(copy.reports).toHaveLength(2);
  expect(() => restore({})).toThrow();
  expect(() => restore({ version: 2, business: { cash: 1 } })).toThrow();
});
it("measures longer travel after moving stations", () => {
  const a = initial(true),
    b = clone(a);
  b.fixtures.find((s) => s.type === "ingredient0")!.x = 0;
  b.fixtures.find((s) => s.type === "ingredient0")!.z = 4;
  b.fixtures.find((s) => s.type === "ingredient0")!.rotation = 270;
  expect(valid(b)).toBe("");
  const x = runExperiment({ id: "a", name: "A", config: a }),
    y = runExperiment({ id: "b", name: "B", config: b });
  expect(x.distance).not.toBe(y.distance);
  console.log(
    "layout comparison",
    x.completed,
    y.completed,
    x.orderTime,
    y.orderTime,
  );
});
it("honors role specialization and capacity with no duplicate consumption", () => {
  const c = initial(true);
  c.workers = [
    worker(0, "Preparation cook"),
    worker(1, "Oven operator"),
    worker(2, "Packaging assistant"),
  ];
  const b = new Business("sandbox", c);
  b.open();
  b.run();
  expect(b.report().completed).toBeGreaterThan(4);
  for (const s of b.stations) expect(s.occupied).toBe(0);
  expect(b.locks).toEqual({});
});
it("PizzaFlow charges ingredients once, refills, and skips incompatible bases", () => {
  const c = initial(true);
  c.workers = [worker(0), worker(1), worker(2, "Stock assistant")];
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
  c.recipes = [
    {
      id: "none",
      name: "No cheese",
      parts: ["Dough", "Sauce", "Pepper"],
      price: 30,
      weight: 1,
      enabled: true,
    },
  ];
  const b = new Business("sandbox", c);
  b.open();
  b.run();
  expect(b.report().completed).toBeGreaterThan(2);
  expect(
    b.products
      .filter((p) => p.state === "delivered")
      .every((p) => !p.parts.includes("Cheese")),
  ).toBe(true);
  expect(b.stations.find((s) => s.id === "flow")!.bases.length).toBeGreaterThan(
    0,
  );
});
it("sandbox overrides affect actual oven processing", () => {
  const c = initial(true);
  c.fixtures.find((s) => s.type === "oven")!.overrides = { time: 45 };
  const b = new Business("sandbox", c);
  b.open();
  b.run();
  expect(b.report().completed).toBeLessThan(simulation(1).report().completed);
});
it("repairs equipment and prevents construction while open", () => {
  const b = new Business("sandbox");
  b.open();
  b.event("Breakdown");
  const s = b.stations.find((s) => s.broken)!;
  expect(() => b.place("prep", 7, 3)).toThrow();
  b.repair(s.id);
  expect(s.broken).toBe(false);
  expect(b.ledger.at(-1)?.expense).toBe(80);
});
it("undoes and redoes resale without creating cash", () => {
  const b = new Business();
  const s = b.stations.find((s) => s.type === "oven")!;
  b.sell(s.id);
  expect(b.cash).toBe(5480);
  b.undo();
  expect(b.cash).toBe(5000);
  b.undo(true);
  expect(b.cash).toBe(5480);
});
it("construction undo preserves staffing and inventory decisions", () => {
  const b = new Business();
  b.place("oven", 7, 4);
  b.hire("General worker");
  b.purchase("Dough", 10);
  b.undo();
  expect(b.workers).toHaveLength(2);
  expect(b.config.inventory.Dough).toBe(30);
  expect(b.cash).toBeCloseTo(4995.5);
});
