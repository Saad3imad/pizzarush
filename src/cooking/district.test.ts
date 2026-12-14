import { expect, it } from "vitest";
import { Campaign } from "./campaign";
import { fresh, districts, layout, layouts, upgrade } from "./district";
import { valid } from "../sim/world";
import { equipment } from "../sim/catalog";
import { enroll, operate } from "./club";
it("all ten kitchen plans have reachable stations", () => {
  for (const [i, name] of layouts.entries()) {
    const c = new Campaign();
    c.config.brand = fresh();
    layout(c.config, i);
    expect(valid(c.config), name).toBe("");
  }
});
it("revisits each district while carrying reputation and cash", () => {
  let c = new Campaign();
  enroll(c);
  c.config.brand!.rep = 100;
  c.money = 20000;
  const visit = (i: number) => operate(c, "visit", i, "", {} as HTMLElement);
  for (let i = 1; i < districts.length; i++) {
    c = visit(i);
    expect(valid(c.config), districts[i][0]).toBe("");
    c = Campaign.restore(JSON.parse(JSON.stringify(c.snapshot())));
    expect(c.config.brand!.site).toBe(i);
    const s = c.open();
    s.advance(10);
    expect(s.orders.length).toBeGreaterThan(0);
  }
  const m = c.money;
  c = visit(0);
  expect(c.money).toBe(m);
  expect(c.config.brand!.site).toBe(0);
});
it("locks new shops and keeps upgraded oven stats in the save", () => {
  const c = new Campaign();
  enroll(c);
  expect(() => operate(c, "visit", 1, "", {} as HTMLElement)).toThrow(
    /reputation/,
  );
  upgrade(c.config, "s10");
  const v = Campaign.restore(c.snapshot());
  expect(
    equipment(v.config.fixtures.find((f) => f.id === "s10")!).capacity,
  ).toBe(2);
});
