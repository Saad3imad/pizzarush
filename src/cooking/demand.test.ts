import { it, expect } from "vitest";
import * as T from "three";
import { pickStation } from "./picking";
import { CookingSession, kitchen } from "./session";
import { customize, patienceFor, demandGap } from "./demand";
import { clone } from "../sim/world";
it("the whole footprint and station model are clickable, including rotated larger machines", () => {
  const f = kitchen().fixtures.find((f) => f.type === "prep")!;
  for (const dx of [-0.49, 0, 0.49])
    for (const dz of [-0.49, 0, 0.49])
      expect(
        pickStation(
          new T.Ray(
            new T.Vector3(f.x + dx, 10, f.z + dz),
            new T.Vector3(0, -1, 0),
          ),
          [f],
        )?.id,
      ).toBe(f.id);
  const big = { ...f, type: "commercial", rotation: 90 };
  expect(
    pickStation(
      new T.Ray(new T.Vector3(big.x, 5, big.z + 1.45), new T.Vector3(0, -1, 0)),
      [big],
    )?.id,
  ).toBe(big.id);
  expect(
    pickStation(
      new T.Ray(new T.Vector3(-10, 5, -10), new T.Vector3(0, -1, 0)),
      [f],
    ),
  ).toBeUndefined();
});
it("new customers physically arrive and place orders after walking in", () => {
  const s = new CookingSession(kitchen(true));
  s.nextArrival = 0.1;
  s.tick();
  s.advance(0.15);
  expect(s.customers.length).toBeGreaterThan(1);
  const c = s.customers[1];
  expect(c.state).toBe("entering");
  expect(c.order).toBeUndefined();
  const pos = { x: c.x, z: c.z };
  s.advance(2);
  expect(c.x).not.toBe(pos.x);
  s.advance(10);
  expect(c.order).toBeDefined();
  expect(c.placedAt).toBeGreaterThan(2);
});
it("real demand has reproducible gaps, varied patience and available customizations", () => {
  const c = kitchen(true);
  c.settings.duration = 180;
  c.settings.customChance = 1;
  const a = new CookingSession(c),
    b = new CookingSession(clone(c));
  a.advance(100);
  b.advance(100);
  expect(a.orders).toEqual(b.orders);
  expect(a.customers).toEqual(b.customers);
  expect(new Set(a.orders.map((o) => o.patience)).size).toBeGreaterThan(1);
  expect(new Set(a.orders.map((o) => o.parts.join(","))).size).toBeGreaterThan(
    2,
  );
  const times = a.customers
    .filter((c) => c.placedAt !== undefined)
    .map((c) => c.placedAt!);
  expect(
    new Set(times.slice(1).map((v, i) => Math.round(v - times[i]))).size,
  ).toBeGreaterThan(1);
});
it("later impatient customers can leave before an earlier patient customer", () => {
  const s = new CookingSession(kitchen(true));
  s.orders[0].deadline = 100;
  while (s.orders.length < 2 && s.time < 50) s.advance(1);
  expect(s.orders.length).toBeGreaterThan(1);
  const [a, b] = s.orders;
  a.deadline = 100;
  b.deadline = s.time + 0.1;
  s.nextArrival = Infinity;
  const id = b.id;
  s.advance(0.2);
  expect(s.orders.some((o) => o.id === id)).toBe(false);
  expect(s.orders.some((o) => o.id === a.id)).toBe(true);
  expect(s.customers.find((c) => c.id === b.customer)?.state).toBe("leaving");
});
it("pause freezes customers walking, arrivals and patience together", () => {
  const s = new CookingSession(kitchen(true));
  s.advance(8);
  const before = clone(s.customers);
  s.paused = true;
  s.advance(20);
  expect(s.customers).toEqual(before);
});
it("difficulty changes actual arrivals and patience, not score multipliers", () => {
  expect(demandGap(() => 0.5, 14, 40, 90, "Rush")).toBeLessThan(
    demandGap(() => 0.5, 14, 40, 90, "Relaxed"),
  );
  expect(patienceFor("Commuter", 50, 1, 3)).toBeLessThan(
    patienceFor("Family", 50, 1, 3),
  );
  expect(demandGap(() => 0.5, 14, 40, 90, "Rush", false)).toBe(14);
});
it("no-cheese and extra-cheese requests change actual required ingredients", () => {
  const recipe = {
    id: "cheese",
    name: "Cheese",
    parts: ["Dough", "Sauce", "Cheese"],
    price: 10,
    weight: 1,
    enabled: true,
  };
  let values = [0, 0.9];
  const no = customize(recipe, new Set(["Cheese"]), () => values.shift()!, 1);
  expect(no.name).toContain("no cheese");
  expect(no.parts).not.toContain("Cheese");
  values = [0, 0];
  const extra = customize(
    recipe,
    new Set(["Cheese"]),
    () => values.shift()!,
    1,
  );
  expect(extra.parts.filter((n) => n === "Cheese")).toHaveLength(2);
});

import { schedule, hour, demandAt } from "./demand";
it("integrates two daily peaks and preserves fixed spacing", () => {
  const s = kitchen().settings;
  expect(hour(s, 0)).toEqual(8);
  expect(hour(s, 300)).toEqual(22);
  expect(demandAt(12)).toBeGreaterThan(demandAt(10));
  expect(demandAt(18)).toBeGreaterThan(demandAt(16));
  expect(demandAt(19)).toBeGreaterThan(demandAt(22));
  expect(schedule({ ...s, profile: "Busy" }).length).toBeGreaterThan(
    schedule({ ...s, profile: "Quiet" }).length,
  );
  expect(
    schedule({ ...s, interval: 10, duration: 40, variableDemand: false }),
  ).toEqual([0, 10, 20, 30]);
});
it("traffic, weather and decorative density leave order data unchanged", () => {
  const a = kitchen(true),
    b = clone(a);
  Object.assign(b.settings, { traffic: 0, walkers: 0, weather: "Light rain" });
  const first = new CookingSession(a),
    second = new CookingSession(b);
  first.advance(82);
  second.advance(82);
  expect(first.orders).toEqual(second.orders);
  expect(first.finish().schedule).toEqual(second.finish().schedule);
  expect(first.result!.visits).toEqual(second.result!.visits);
});
it("an outside line waits for capacity and advances without duplicate orders", () => {
  const c = kitchen(true);
  Object.assign(c.settings, {
    capacity: 1,
    interval: 3,
    variableDemand: false,
    patience: 100,
  });
  const s = new CookingSession(c);
  s.advance(17);
  expect(s.orders).toHaveLength(1);
  expect(s.customers.some((c) => c.stage === "outside")).toBe(true);
  s.orders[0].deadline = s.time;
  s.advance(6);
  expect(s.orders).toHaveLength(1);
  expect(s.orders[0].customer).toEqual(2);
  expect(s.customers[1].placedAt!).toBeGreaterThan(s.customers[1].arrivedAt!);
  s.placeOrder(s.customers[1]);
  expect(s.orders).toHaveLength(1);
});
it("customer collects once then walks back outside carrying the order", () => {
  const s = new CookingSession(kitchen());
  const customer = s.customers[0];
  s.customerLeaves(1, true);
  s.customerLeaves(1, true);
  expect(customer.stage).toBe("pickup");
  expect(customer.collected).toBeFalsy();
  s.advance(1.5);
  expect(customer.collected).toBe(true);
  s.advance(3);
  expect(customer.stage).toBe("exit");
  expect(customer.state).toBe("leaving");
  s.advance(12);
  expect(customer.state).toBe("gone");
});
it("a custom curve can hold the morning empty after the opening order", () => {
  const settings = kitchen(true).settings;
  settings.profile = "Custom";
  settings.curve = [0, 0, 0, 0, 0, 2, 2, 2];
  expect(schedule(settings)[1]).toBeGreaterThan((settings.duration * 8) / 14);
  settings.curve.fill(0);
  expect(schedule(settings)).toEqual([0]);
});
