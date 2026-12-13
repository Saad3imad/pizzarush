import { kitchen } from "./session";
export const trials = [
  "Original",
  "Tight layout",
  "Inward layout",
  "Fast oven",
  "Inward + fast",
];
export function trial(index: number) {
  const c = kitchen(true);
  c.name = trials[index];
  Object.assign(c.settings, {
    duration: 180,
    seed: 182,
    interval: 5,
    variableDemand: false,
    customChance: 0,
    patience: 180,
  });
  c.recipes.forEach((r, i) => (r.enabled = i === 0));
  const move = (id: string, x: number, z: number, rotation = 0) =>
    Object.assign(
      c.fixtures.find((f) => f.id === id)!,
      { x, z, rotation },
    );
  if (index === 1) {
    move("s10", 2, 3);
    move("s11", 3, 4);
    move("s12", 4, 4);
  }
  if (index === 2 || index === 4) {
    move("s10", 2, 4, 180);
    move("s11", 3, 4, 180);
    move("s12", 4, 4, 180);
  }
  if (index >= 3) c.fixtures.find((f) => f.id === "s10")!.type = "fastOven";
  return c;
}
