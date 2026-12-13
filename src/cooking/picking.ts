import { equipment } from "../sim/catalog";
import * as T from "three";
import { Fixture, footprint } from "../sim/world";
// Both the full floor footprint and the solid station body are interactive.
export function pickStation(ray: T.Ray, fixtures: Fixture[]) {
  let closest = Infinity,
    result: Fixture | undefined;
  for (const f of fixtures) {
    const size = footprint(f);
    const box = new T.Box3(
      new T.Vector3(f.x - 0.5, -0.03, f.z - 0.5),
      new T.Vector3(
        f.x + size.w - 0.5,
        equipment(f).kind === "storage" ? 2.1 : 1.4,
        f.z + size.d - 0.5,
      ),
    );
    const hit = ray.intersectBox(box, new T.Vector3());
    if (hit) {
      const d = hit.distanceToSquared(ray.origin);
      if (d < closest) {
        closest = d;
        result = f;
      }
    }
  }
  return result;
}
