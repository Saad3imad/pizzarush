import * as T from "three";
import { group, box, ball, disk, batch, ink, cream, green } from "../art";
import { visitor } from "./neighborhood";
import type { Settings } from "../sim/world";

const headlights = new T.MeshBasicMaterial({ color: 0xffefbd }),
  brake = new T.MeshBasicMaterial({ color: 0xff4721 });
function car(parent: T.Group, i: number, parked = false) {
  const root = group(parent),
    chassis = group(root),
    lights = group(root),
    tail = group(root),
    wheels = group(root);
  const c = [0xb64b36, 0xe6ae50, 0x508885, 0xe5dbc1, 0x7794ab, 0x964d41][i % 6],
    type = i % 4;
  const len = [2.15, 2.55, 2.39, 2.96][type],
    h = [0.46, 0.42, 0.59, 0.92][type];
  box(chassis, c, 0, 0.44, 0, len, 0.52, 1.12, 0.135);
  box(chassis, 0x385264, -0.13, 0.68 + h * 0.4, 0, len * 0.64, h, 1, 0.135);
  box(chassis, c, -0.14, 0.69 + h * 0.88, 0, len * 0.62, 0.13, 1.02, 0.064);
  box(chassis, c, -0.21, 0.68 + h * 0.4, 0, 0.09, h, 1.03, 0);
  if (type === 3) {
    box(chassis, c, -0.59, 1, 0, 1.75, 1.19, 1.09, 0.08);
    box(chassis, green, -0.59, 0.97, 0, 1.79, 0.31, 1.11, 0);
  }
  for (const k of [-1, 1]) {
    box(chassis, ink, (k * len) / 2, 0.26, 0, 0.09, 0.12, 1, 0);
    box(lights, cream, len / 2, 0.49, k * 0.36, 0.08, 0.17, 0.27, 0);
    box(tail, 0xd33a1c, -len / 2, 0.47, k * 0.39, 0.06, 0.21, 0.22, 0);
    for (const j of [-1, 1]) {
      const x = j * len * 0.32;
      disk(wheels, ink, x, 0.21, k * 0.53, 0.235, 0.16, 0.235, 10).rotation.x =
        1.57;
      disk(
        wheels,
        0xa6a6a1,
        x,
        0.21,
        k * 0.53,
        0.126,
        0.18,
        0.126,
        8,
      ).rotation.x = 1.57;
    }
  }
  for (const a of [chassis, lights, tail, wheels]) batch(a);
  (lights.children[0] as T.Mesh).material = headlights;
  (tail.children[0] as T.Mesh).material = brake;
  // Wheel spokes share one dynamic geometry, with independent axle pivots in local space.
  const pos = (wheels.children[0] as T.Mesh).geometry.getAttribute(
    "position",
  ) as T.BufferAttribute;
  const initial = pos.array.slice();
  function roll(t: number) {
    if (parked) return;
    const a = Math.sin(t),
      b = Math.cos(t);
    for (let j = 0; j < pos.count; j++) {
      const offset = Math.sign(initial[j * 3]) * len * 0.32,
        x = initial[j * 3] - offset,
        y = initial[j * 3 + 1] - 0.21;
      pos.setXY(j, offset + b * x + a * y, 0.21 + b * y - a * x);
    }
    pos.needsUpdate = true;
  }
  lights.visible = tail.visible = false;
  return { root, roll, tail, lights };
}
export function traffic(
  parent: T.Group,
  w: number,
  d: number,
  q: number,
  s: Settings,
) {
  const count = Math.min([4, 8, 12][q], s.traffic ?? 12);
  const cars = Array.from({ length: count }, (_, i) => car(parent, i));
  for (let i = 0; i < 4; i++)
    car(parent, i + 1, true).root.position.set(-1.5 - 3 * i, 0, d + 3.46);
  const pedestrians = Array.from(
    { length: Math.min([6, 16, 24][q], s.walkers ?? 25) },
    (_, i) => visitor(parent, i + 1, true),
  );
  const roads = w + 4.2,
    main = d + 6.55;
  let time = 0;
  return (dt: number, hour: number, night: number) => {
    const activity =
      0.55 +
      0.38 * Math.exp(-((hour - 12) ** 2) / 11) +
      0.32 * Math.exp(-((hour - 18) ** 2) / 7);
    time += dt * activity;
    cars.forEach(({ root, roll, lights, tail }, i) => {
      const lane = i % 4,
        dir = lane % 2 ? 1 : -1,
        vertical = lane > 1;
      const phase =
        ((time * 3.5 + Math.floor(i / 4) * 20 + (vertical ? 10 : 0) + 3) % 60) -
        30;
      // Ease into each junction. Cross street traffic is offset by half a headway.
      const dist = phase - 0.86 * Math.exp(-((phase + 3) ** 2) / 6);
      root.position.set(
        vertical ? roads - dir * 1.04 : roads + dir * dist,
        -0.02,
        vertical ? main + dir * dist : main + dir * 1.04,
      );
      root.rotation.y = (vertical ? -Math.PI / 2 : 0) + (dir < 0 ? Math.PI : 0);
      lights.visible = night > 0.18;
      tail.visible = phase < -3 && phase > -7;
      roll(dist / 0.23);
    });
    pedestrians.forEach(({ root, legs }, i) => {
      const lane = i % 6,
        k = Math.floor(i / 6),
        dir = k % 2 ? -1 : 1;
      const dist =
        (((time * (1.2 + lane * 0.081) + k * 11 + lane * 7) % 44) - 22) * dir;
      const vertical = lane === 1 || lane === 3;
      const offset = dir * 0.2;
      const x = vertical
        ? roads + (lane === 1 ? -2.88 : 3.14) + offset
        : dist + w * 0.5;
      const z = vertical
        ? dist + d * 0.5
        : [d + 2.75, 0, d + 9.5, 0, -1.67, d + 11.42][lane] + offset;
      root.position.set(
        x,
        Math.abs(x - roads) < 2.25 || Math.abs(z - main) < 2.25 ? -0.04 : 0,
        z,
      );
      root.rotation.y = (vertical ? 0 : Math.PI / 2) + (dir < 0 ? Math.PI : 0);
      const swing = Math.sin(time * (7.5 + lane * 0.5) + i * 3.7) * 0.41;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
    });
  };
}
