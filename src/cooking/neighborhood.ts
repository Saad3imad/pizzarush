import * as T from "three";
import {
  group,
  box,
  ball,
  disk,
  batch,
  carton,
  cream,
  green,
  ink,
  wood,
  red,
} from "../art";
const simple = new T.IcosahedronGeometry(1, 0);
const bodyPaint = new T.MeshBasicMaterial({ vertexColors: true });
export function visitor(a: T.Object3D, id: number, ambient = false) {
  const root = group(a),
    body = group(root);
  const shirts = [0xc4523d, 0x477fa4, 0x669d73, 0xa36b99, 0xe0ad51, 0x536779];
  const skin = [0xf3bb8b, 0xbc805d, 0xe3a978, 0x8d5d43][id % 4];
  box(body, shirts[id % shirts.length], 0, 0.65, 0, 0.42, 0.48, 0.3, 0.09);
  ball(body, skin, 0, 1.08, 0, 0.24, 0.27, 0.23);
  ball(body, id % 2 ? 0x473327 : 0x382b26, 0, 1.25, -0.04, 0.255, 0.16, 0.24);
  for (let k of [-1, 1]) {
    ball(body, ink, k * 0.11, 1.09, 0.213, 0.017, 0.025, 0.014);
    box(
      body,
      shirts[id % shirts.length],
      k * 0.28,
      0.65,
      0,
      0.12,
      0.4,
      0.16,
      0.05,
    );
    ball(body, skin, k * 0.28, 0.4, 0.02, 0.065, 0.08, 0.065);
  }
  if (id % 3 === 0) box(body, 0x523b28, 0, 0.69, -0.2, 0.32, 0.35, 0.15, 0.06);
  if (id % 4 === 1) {
    disk(body, green, 0, 1.37, 0, 0.249, 0.11, 0.26, 10);
    box(body, green, 0, 1.33, 0.21, 0.35, 0.04, 0.23);
  }
  if (id % 4 === 2) ball(body, 0x473327, 0, 1.32, -0.23, 0.14, 0.16, 0.14);
  root.userData.person = true;
  root.scale.setScalar(0.94 + (id % 4) * 0.035);
  if (ambient)
    body.traverse((o) => {
      if (o instanceof T.Mesh && o.geometry.type === "SphereGeometry")
        o.geometry = simple;
    });
  batch(body);
  body.traverse((o) => {
    if (o instanceof T.Mesh) o.material = bodyPaint;
  });
  const legs = [-1, 1].map((k) => {
    const g = group(root, k * 0.12, 0.25, 0);
    box(g, ink, 0, 0, 0, 0.17, 0.42, 0.19, 0);
    box(g, 0x5d4637, 0, -0.19, 0.04, 0.18, 0.1, 0.27, 0);
    batch(g);
    g.traverse((o) => {
      if (o instanceof T.Mesh) o.material = bodyPaint;
    });
    return g;
  });
  const takeout = group(root, 0, 0.55, 0.37);
  takeout.scale.setScalar(0.65);
  if (!ambient) carton(takeout);
  batch(takeout);
  takeout.traverse((o) => {
    if (o instanceof T.Mesh) o.material = bodyPaint;
  });
  takeout.visible = false;
  return { root, legs, takeout };
}
