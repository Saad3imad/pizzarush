import { it, expect } from "vitest";
import { Game, route } from "./game";
function run(g: Game, list: string) {
  for (const name of list.split(",")) {
    if (name.startsWith("+")) {
      for (let i = 0; i < Number(name.slice(1)) * 60; i++) g.tick(1 / 60);
    } else {
      g.click(name);
      while (g.queue.length && !g.done) g.tick(1 / 60);
    }
  }
}
const cheese =
  "Dough,Prep A,Sauce,Prep A,Cheese,Prep A,Prep A,Oven 1,+5,Oven 1,Box,Serve";
it("serves cheese once", () => {
  let g = new Game();
  run(g, cheese + ",Serve");
  expect(g.stats.correct).toBe(1);
  console.log(g.time, g.stats.distance);
});
it("saves walking", () => {
  const a = new Game(),
    b = new Game(2);
  run(a, cheese);
  run(b, cheese);
  console.log(a.time, b.time, a.stats.distance, b.stats.distance);
  expect(b.stats.distance).toBeLessThan(a.stats.distance);
  expect(b.stats.correct).toBe(1);
});
it("reaches all stations", () => {
  for (let l = 1; l <= 3; l++) {
    const g = new Game(l);
    for (const s of g.stations)
      for (const t of g.stations)
        for (const q of route(g.stations, { x: s.x, z: s.z }, t))
          expect(g.stations.some((r) => q.x === r.x && q.z === r.z)).toBe(
            false,
          );
  }
});
it("locks oven, burns once, preserves waste", () => {
  const g = new Game();
  run(g, cheese.split(",+")[0] + ",Oven 1");
  expect(g.held).toBeUndefined();
  run(g, "+5");
  expect(g.stations.find((s) => s.name === "Oven 1")?.p?.state).toBe("ready");
  run(g, "+6,Oven 1,Box,Bin");
  expect(g.stats.burned).toBe(1);
  expect(g.stats.waste).toBe(3);
  expect(g.score).toBe(-30);
});
it("rejects incorrect deliveries and retains order", () => {
  let g = new Game(2);
  run(g, cheese.replace("Prep A,Oven", "Mushroom,Prep A,Prep A,Oven"));
  expect(g.stats.incorrect).toBe(1);
  expect(g.orders[0].id).toBe(1);
  expect(g.score).toBe(-50);
});
it("counts simultaneous ovens and refill", () => {
  const g = new Game(3);
  run(g, "PizzaFlow,Oven 1,PizzaFlow,Oven 2");
  expect(g.stock).toBe(0);
  expect(g.stations.filter((s) => s.p?.state === "baking")).toHaveLength(2);
  run(g, "PizzaFlow");
  expect(g.stock).toBe(2);
  expect(g.stats.consumed).toBe(6);
  expect(g.report().ovenUtilization).toBeLessThan(1);
});
it("serves extra cheese and double pepperoni", () => {
  const g = new Game(3);
  run(g, "PizzaFlow,Prep A,Cheese,Prep A,Prep A,Oven 1,+5,Oven 1,Box,Serve");
  run(
    g,
    "PizzaFlow,Prep A,Pepperoni,Prep A,Pepperoni,Prep A,Prep A,Oven 2,+5,Oven 2,Box,Serve",
  );
  expect(g.stats.correct).toBe(2);
  expect(g.report().meanCycleSeconds).toBeCloseTo(
    g.last - g.history[0].times.delivery,
  );
});
it("freezes pause and ends rounds deterministically", () => {
  for (let l = 1; l <= 3; l++) {
    const g = new Game(l);
    g.paused = true;
    run(g, "+3");
    expect(g.time).toBe(0);
    g.paused = false;
    run(g, "+65");
    expect(g.time).toBe(60);
    expect(g.stats.received).toBe(l === 3 ? 15 : 9);
    expect(g.stats.expired).toBe(l === 3 ? 8 : 5);
  }
});
it("never expires practice tickets", () => {
  const g = new Game(1, true);
  run(g, "+90");
  expect(g.orders).toHaveLength(1);
  expect(g.done).toBe(false);
});
it("conserves held items on invalid actions", () => {
  let g = new Game(2);
  run(g, "Sauce,Dough,Prep A,Oven 1,Serve");
  expect(g.held).toBe("Sauce");
  expect(g.stats.consumed).toEqual(1);
  run(g, "Bin");
  expect(g.stats.waste).toBe(1);
});
it("allows a cheese-free scratch recipe in Dinner Rush", () => {
  const g = new Game(3);
  run(
    g,
    "Dough,Prep B,Sauce,Prep B,Pepperoni,Prep B,Pepper,Prep B,Prep B,Oven 2,+5,Oven 2,Box,Serve",
  );
  expect(g.stats.correct).toBe(1);
  expect(g.history[0].order).toBe(3);
});
it("keeps timed levels comparable", () => {
  const a = new Game(),
    b = new Game(2);
  for (let i = 0; i < 60; i++) {
    run(a, "+1");
    run(b, "+1");
    expect(a.orders).toEqual(b.orders);
  }
});
