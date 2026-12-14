import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ingredients } from "./game";
export const cream = 0xffedbf,
  red = 0xd83320,
  green = 0x258065,
  wood = 0xb36032,
  brown = 0x66301e,
  ink = 0x283138,
  gold = 0xffaf22,
  white = 0xfff9e5;
type Obj = T.Object3D;
const geos = new Map<string, T.BufferGeometry>(),
  mats = new Map<number, T.MeshStandardMaterial>();
function mesh(
  a: Obj,
  g: T.BufferGeometry,
  c: number,
  x: number,
  y: number,
  z: number,
) {
  if (!mats.has(c))
    mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.82 }));
  const b = new T.Mesh(g, mats.get(c));
  a.add(b);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  return b;
}
export function group(a: Obj, x = 0, y = 0, z = 0) {
  const b = new T.Group();
  a.add(b);
  b.position.set(x, y, z);
  return b;
}
export function box(
  a: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.03,
) {
  const k = [w, h, d, r].join();
  if (!geos.has(k))
    geos.set(
      k,
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
    );
  return mesh(a, geos.get(k)!, c, x, y, z);
}
const sphere = new T.SphereGeometry(1, 12, 8);
export function ball(
  a: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) {
  let m = mesh(a, sphere, c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function disk(
  a: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  base = r,
  n = 20,
) {
  const k = "c" + [r, h, base, n];
  if (!geos.has(k)) geos.set(k, new T.CylinderGeometry(r, base, h, n));
  return mesh(a, geos.get(k)!, c, x, y, z);
}
function ring(
  a: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  t: number,
) {
  const m = mesh(a, new T.TorusGeometry(r, t, 6, 24), c, x, y, z);
  m.rotation.x = Math.PI / 2;
  return m;
}
// Bake static transforms and vertex colors into one draw call
export function batch(a: Obj) {
  a.updateWorldMatrix(true, true);
  const inv = a.matrixWorld.clone().invert(),
    list: T.BufferGeometry[] = [];
  a.traverse((b) => {
    if (b instanceof T.Mesh) {
      const g: T.BufferGeometry = b.geometry.index
        ? b.geometry.toNonIndexed()
        : b.geometry.clone();
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, b.matrixWorld));
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3)
        b.material.color.toArray(colors, i);
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      g.deleteAttribute("uv");
      list.push(g);
    }
  });
  if (!list.length) return;
  const g = mergeGeometries(list)!;
  a.clear();
  const m = new T.Mesh(g, paint);
  m.castShadow = m.receiveShadow = true;
  a.add(m);
  m.userData.baked = true;
}
const paint = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.85,
});
export function clear(a: Obj) {
  a.traverse((b) => {
    if (b instanceof T.Mesh && b.userData.baked) b.geometry.dispose();
  });
  a.clear();
}
export function food(a: Obj, i: number, x: number, y: number, z: number) {
  const b = group(a, x, y, z);
  if (i === 0) ball(b, cream, 0, 0.05, 0, 0.22, 0.115, 0.19);
  if (i === 1) {
    disk(b, 0xabab9c, 0, 0.08, 0, 0.34, 0.19, 0.29);
    disk(b, red, 0, 0.18, 0, 0.31, 0.02);
    box(b, wood, 0.22, 0.29, 0.02, 0.06, 0.42, 0.06).rotation.z = -0.65;
  }
  if (i === 2) {
    box(b, 0xffc326, 0, 0.08, 0, 0.29, 0.17, 0.21);
    for (let j = -1; j <= 1; j++)
      disk(b, 0xd88115, j * 0.08, 0.165, (j % 2) * 0.044, 0.026, 0.01);
  }
  if (i === 3) {
    disk(b, 0xba2617, 0, 0.038, 0, 0.124, 0.07);
    for (let j = 0; j < 3; j++)
      disk(
        b,
        0xff7941,
        0.06 * Math.cos(j * 2),
        0.075,
        0.06 * Math.sin(j * 2),
        0.016,
        0.008,
        0.016,
        6,
      );
  }
  if (i === 4) {
    disk(b, cream, 0, 0.07, 0, 0.055, 0.14, 0.07);
    ball(b, 0xa86539, 0, 0.15, 0, 0.15, 0.098, 0.15);
  }
  if (i === 5) {
    for (let j = 0; j < 3; j++)
      ball(
        b,
        0x66ad29,
        0.066 * Math.cos(j * 2),
        0.12,
        0.066 * Math.sin(j * 2),
        0.094,
        0.126,
        0.094,
      );
    disk(b, green, 0, 0.26, 0, 0.032, 0.1);
  }
  if (i === 6) ring(b, ink, 0, 0.039, 0, 0.069, 0.036);
  if (i === 7) {
    ball(b, 0xa53c89, 0, 0.12, 0, 0.16, 0.15, 0.16);
    disk(b, 0xd492b2, 0, 0.26, 0, 0.027, 0.08, 0.07);
  }
  return b;
}
export function pizza(a: Obj, parts: string[], burn = false, cooked = false) {
  disk(
    a,
    burn ? 0x3c2014 : cooked ? 0xda7120 : 0xf9cd82,
    0,
    0.038,
    0,
    0.408,
    0.076,
  );
  ring(a, burn ? ink : cooked ? 0xed8b30 : 0xffd99c, 0, 0.069, 0, 0.355, 0.059);
  if (parts.includes("Sauce"))
    disk(a, burn ? ink : red, 0, 0.09, 0, 0.34, 0.024);
  let cheese = parts.filter((n) => n === "Cheese").length;
  if (cheese)
    disk(
      a,
      burn ? 0x49332c : cheese === 2 ? white : 0xffce47,
      0,
      0.109,
      0,
      cheese === 2 ? 0.34 : 0.306,
      0.025,
    );
  parts.slice(2).forEach((n, k) => {
    if (n === "Cheese") return;
    for (let j = 0; j < 6; j++) {
      let t = j * 1.047 + k * 0.51,
        r = k % 2 ? 0.225 : 0.15;
      const b = food(
        a,
        ingredients.indexOf(n),
        Math.sin(t) * r,
        0.128 + k * 0.014,
        Math.cos(t) * r,
      );
      b.scale.setScalar(0.56);
      b.rotation.y = t;
      if (n === "Pepper" || n === "Onion") b.scale.y = 0.19;
      if (burn)
        b.traverse((m) => {
          if (m instanceof T.Mesh) m.material = mats.get(ink);
        });
    }
  });
}
function plant(a: Obj, x: number, y: number, z: number) {
  disk(a, 0xdb532c, x, y + 0.15, z, 0.23, 0.3, 0.16);
  disk(a, brown, x, y + 0.302, z, 0.206, 0.02);
  for (let i = 0; i < 8; i++) {
    let b = group(a, x, y + 0.29, z);
    b.rotation.y = i * 2.4;
    ball(
      b,
      i % 2 ? 0x489b39 : 0x80b936,
      0.13,
      0.19 + (i % 3) * 0.046,
      0,
      0.119,
      0.28,
      0.077,
    ).rotation.z = -0.9 + (i % 3) * 0.3;
  }
}
function bottle(a: Obj, x: number, y: number, z: number, c: number) {
  disk(a, c, x, y + 0.205, z, 0.122, 0.41);
  disk(a, c, x, y + 0.44, z, 0.053, 0.08, 0.123);
  disk(a, c, x, y + 0.54, z, 0.052, 0.16);
  disk(a, gold, x, y + 0.62, z, 0.06, 0.06);
  disk(a, cream, x, y + 0.23, z, 0.125, 0.167);
}
export function counter(a: Obj, c = green) {
  box(a, brown, 0, 0.1, 0, 0.94, 0.19, 0.89);
  box(a, c, 0, 0.48, 0, 0.968, 0.75, 0.92, 0.055);
  box(a, c, 0, 0.53, 0.468, 0.823, 0.5, 0.068);
  box(a, cream, 0, 0.68, 0.522, 0.34, 0.057, 0.067);
  box(a, wood, 0, 0.84, 0, 1, 0.13, 1);
  box(a, 0xffd190, 0, 0.933, 0, 1, 0.113, 1);
}
export function carton(a: Obj, y = 0) {
  box(a, 0xd89451, 0, y + 0.06, 0, 0.85, 0.12, 0.82);
  box(a, cream, 0, y + 0.136, 0, 0.874, 0.043, 0.84);
  disk(a, red, 0, y + 0.16, 0, 0.22, 0.012);
  disk(a, gold, 0, y + 0.17, 0, 0.149, 0.012, 0.149, 3);
}
export function station(a: Obj, n: string) {
  const i = ingredients.indexOf(n);
  if (n.startsWith("Oven")) {
    box(a, ink, 0, 0.55, 0, 0.99, 1.1, 0.98, 0.07);
    box(a, 0xa3b4b6, 0, 0.64, 0.015, 0.96, 0.84, 0.985);
    box(a, ink, 0, 0.57, 0.51, 0.85, 0.5, 0.03);
    box(a, 0x581f13, 0, 0.55, 0.535, 0.72, 0.32, 0.02);
    box(a, ink, 0, 0.84, 0.565, 0.8, 0.07, 0.08);
    for (let j = -1; j <= 1; j++)
      disk(a, j === 1 ? red : ink, j * 0.25, 1, 0.52, 0.056, 0.06).rotation.x =
        1.57;
    return;
  }
  if (n === "Bin") {
    disk(a, ink, 0, 0.43, 0, 0.428, 0.86, 0.34, 10);
    ring(a, 0x8c9b9c, 0, 0.87, 0, 0.412, 0.05);
    return;
  }
  counter(a, n === "Serve" ? red : n.startsWith("Prep") ? wood : green);
  if (i >= 0) {
    box(a, 0xc2caca, 0, 1, 0, 0.87, 0.12, 0.84);
    box(a, ink, 0, 1.056, 0, 0.796, 0.06, 0.76);
    if (i === 1) food(a, i, 0, 1.1, 0);
    else
      for (let j = 0; j < 4; j++)
        food(
          a,
          i,
          j % 2 ? 0.181 : -0.181,
          1.083,
          j > 1 ? 0.17 : -0.17,
        ).rotation.y = j * 0.5;
  } else if (n === "Box") for (let j = 0; j < 3; j++) carton(a, 1 + j * 0.16);
  else if (n === "Serve") {
    disk(a, ink, 0, 1.05, 0, 0.3, 0.09);
    ball(a, gold, 0, 1.1, 0, 0.25, 0.192, 0.25);
    disk(a, brown, 0, 1.31, 0, 0.053, 0.1);
  } else if (n === "PizzaFlow") {
    box(a, red, 0, 1.1, 0, 0.94, 0.22, 0.94);
  } else disk(a, 0xc17a3c, 0, 1, 0, 0.463, 0.05);
}
export function chef(a: Obj, b?: import("./cooking/district").Brand) {
  const red = [0xd83320, 0x15837b, 0xd6552d, 0x834688, 0xf1aa34][b?.apron || 0];
  const body = group(a),
    skin = [0xfaa267, 0xc47b40, 0x90502a, 0x633623][b?.skin || 0],
    hair = [0x41211c, 0x974931, 0xe3ae38, 0xa6a9ae][b?.hair || 0];
  const feet = [-1, 1].map((k) =>
    ball(a, hair, 0.145 * k, 0.096, 0.035, 0.127, 0.112, 0.189),
  );
  disk(body, white, 0, 0.438, 0, 0.254, 0.5, 0.32);
  disk(body, red, 0, 0.27, 0, 0.33, 0.097, 0.324);
  box(body, red, 0, 0.434, 0.27, 0.388, 0.395, 0.086, 0.04);
  box(body, cream, 0, 0.36, 0.32, 0.25, 0.112, 0.025);
  ring(body, red, 0, 0.683, 0, 0.231, 0.067);
  ball(body, hair, 0, 1.026, -0.069, 0.45, 0.444, 0.427);
  ball(body, skin, 0, 1.032, 0.04, 0.448, 0.424, 0.434);
  for (let k of [-1, 1]) {
    ball(body, skin, k * 0.431, 0.985, 0, 0.079, 0.111, 0.083);
    ball(body, hair, k * 0.394, 1.136, 0.117, 0.061, 0.153, 0.089);
    ball(body, hair, k * 0.17, 1.073, 0.442, 0.04, 0.065, 0.033);
    ball(body, white, k * 0.17 - 0.008, 1.095, 0.471, 0.012);
    ball(body, 0xed7448, k * 0.289, 0.981, 0.363, 0.069, 0.037, 0.029);
    ball(body, hair, k * 0.18, 1.198, 0.418, 0.084, 0.023, 0.029).rotation.z =
      k * 0.14;
    if (b?.beard !== 0)
      ball(body, hair, k * 0.09, 0.922, 0.471, 0.137, 0.066, 0.057).rotation.z =
        -k * 0.25;
  }
  ball(body, skin, 0, 0.994, 0.497, 0.086, 0.072, 0.076);
  if (b?.beard === 2)
    for (let i = -2; i <= 2; i++) ball(body, hair, i * 0.11, 0.79, 0.32, 0.136);
  if (b?.hat === 1) {
    ball(body, red, 0, 1.4, 0, 0.52, 0.19, 0.51);
    ball(body, red, 0, 1.43, 0.38, 0.4, 0.06, 0.31);
  } else if (b?.hat === 2) {
    disk(body, gold, 0, 1.42, 0, 0.43, 0.24);
    for (let i = 0; i < 6; i++)
      disk(
        body,
        gold,
        Math.sin(i * 1.047) * 0.34,
        1.65,
        Math.cos(i * 1.047) * 0.34,
        0.01,
        0.34,
        0.14,
        4,
      );
  } else {
    disk(body, white, 0, 1.398, 0, 0.47, 0.233, 0.423);
    for (let j = 0; j < 7; j++)
      ball(
        body,
        white,
        Math.sin(j * 0.898) * 0.305,
        1.586,
        Math.cos(j * 0.898) * 0.305,
        0.239,
        0.212 + (j % 2) * 0.05,
        0.239,
      );
    ball(body, white, 0, 1.684, 0, 0.356, 0.218, 0.356);
  }
  batch(body);
  const arms = [-1, 1].map((k) => {
    let b = group(a, k * 0.318, 0.598, 0);
    ball(b, white, 0, -0.091, 0, 0.125, 0.193, 0.134);
    ball(b, skin, 0, -0.247, 0.034, 0.107);
    batch(b);
    return b;
  });
  return { body, arms, feet, hand: group(a, 0, 0.632, 0.578) };
}
export function room(a: Obj, menu: boolean) {
  const W = 9,
    D = 6;
  box(a, brown, 4, -0.405, 2.5, 9.37, 0.56, 6.38, 0.18);
  box(a, wood, 4, -0.21, 2.5, 9.44, 0.25, 6.45, 0.105);
  box(a, 0xffc07b, 4, -0.099, 2.5, 9.48, 0.097, 6.49);
  for (let x = 0; x < W; x++)
    for (let z = 0; z < D; z++)
      box(
        a,
        (x + z) % 2 ? 0xf8dfac : 0x9ec9ac,
        x,
        -0.05,
        z,
        0.994,
        0.101,
        0.994,
        0.009,
      );
  box(a, 0x983924, 4, 1.46, -0.634, 9.36, 3, 0.326);
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 11; i++)
      box(
        a,
        [0xcd5231, 0xe97744, 0xde5d35][(j * j + i * 7) % 3],
        -0.32 + i * 0.84 + (j % 2) * 0.33,
        0.16 + j * 0.34,
        -0.45,
        0.812,
        0.317,
        0.115,
        0.018,
      );
  for (let x of [-0.48, 8.49]) {
    box(a, brown, x, 1.55, -0.399, 0.32, 3.23, 0.39);
    box(a, wood, x, 1.53, -0.18, 0.243, 3.22, 0.092);
  }
  box(a, brown, 4, 3.024, -0.47, 9.56, 0.24, 0.72);
  // canvas canopy
  for (let i = 0; i < 15; i++) {
    const c = i % 2 ? white : red,
      x = (i - 7) * 0.64 + 4;
    box(a, c, x, 3.158, -0.098, 0.644, 0.135, 1.32).rotation.x = 0.38;
    box(a, c, x, 2.812, 0.523, 0.644, 0.315, 0.129);
    ball(a, c, x, 2.671, 0.523, 0.32, 0.181, 0.067);
  }
  // pantry
  for (let x of [1, 6.96]) {
    box(a, wood, x, 1.713, -0.116, 2.45, 0.14, 0.59);
    box(a, brown, x, 1.612, -0.132, 2.41, 0.089, 0.52);
    plant(a, x + 0.85, 1.78, -0.102);
    for (let k = 0; k < 4; k++)
      bottle(
        a,
        x - 0.89 + k * 0.367,
        1.78,
        -0.12,
        [green, red, gold, green][k],
      );
  }
  // pizza medallion
  disk(a, brown, 4, 1.865, -0.208, 0.88, 0.13, 0.88, 36).rotation.x = 1.571;
  let logo = group(a, 4, 1.865, -0.11);
  logo.rotation.x = 1.571;
  logo.scale.setScalar(1.83);
  pizza(logo, ingredients.slice(0, 4), false, true);
  if (!menu) return;
  // mosaic counter and fridge
  for (let i = 0; i < 9; i++)
    counter(group(a, i, 0, 0.24), i % 2 ? 0x24795f : 0x379478);
  let fridge = group(a, 7.79, 0, 0.495);
  box(fridge, 0x8cd2bb, 0, 1.186, 0, 1.11, 2.372, 1.066, 0.136);
  for (let i = 0; i < 2; i++) {
    box(
      fridge,
      0x69c6ad,
      0,
      i ? 1.93 : 0.783,
      0.519,
      1.08,
      i ? 0.793 : 1.436,
      0.191,
      0.082,
    );
    box(fridge, white, -0.348, i ? 1.797 : 1.149, 0.66, 0.079, 0.431, 0.087);
  }
  plant(a, 7.76, 2.366, 0.49);
  const oven = group(a, 1.22, 1, 0.43);
  ball(oven, 0xa52e1e, 0, 0.2, 0, 1.417, 1.189, 0.88);
  box(oven, ink, 0, 0.263, 0.69, 1.74, 0.54, 0.16);
  ball(oven, ink, 0, 0.45, 0.68, 0.858, 0.599, 0.14);
  for (let i = 0; i < 11; i++) {
    let t = ((i - 5) * Math.PI) / 10;
    box(
      oven,
      i % 2 ? 0xffc88b : 0xf3a05c,
      Math.sin(t) * 0.978,
      0.232 + Math.cos(t) * 0.948,
      0.747,
      0.294,
      0.373,
      0.31,
      0.04,
    ).rotation.z = -t;
  }
  box(oven, 0x553028, 0, 0.023, 0.785, 2.816, 0.141, 0.729);
  for (let i = 0; i < 7; i++)
    ball(
      oven,
      i % 2 ? 0xff5315 : gold,
      (i - 3) * 0.18,
      0.231,
      0.841,
      0.141,
      0.122 + (i % 3) * 0.105,
      0.082,
    ).rotation.z = -0.27;
  for (let i = 0; i < 6; i++)
    disk(a, white, 3.07, 1 + i * 0.062, 0.466, 0.35, 0.067, 0.297);
  for (let i = 0; i < 3; i++)
    bottle(a, 4.91 + i * 0.421, 1, 0.49, [red, gold, green][i]);
  // island with cutting board, tomatoes, basil, rolling pin
  for (let k = 0; k < 3; k++) counter(group(a, k, 0, 3.96), red);
  for (let k = 0; k < 2; k++) counter(group(a, 7 + k, 0, 3.41), green);
  for (let i = 0; i < 3; i++) carton(group(a, 7, 0, 3.4), 1 + i * 0.159);
  plant(a, 8.04, 0.99, 3.358);
  box(a, wood, 1.66, 1.031, 3.905, 1.265, 0.103, 0.737, 0.08);
  let pin = group(a, 1.715, 1.212, 3.92);
  pin.rotation.z = 1.571;
  pin.rotation.x = 0.328;
  disk(pin, brown, 0, 0, 0, 0.051, 1.14);
  disk(pin, 0xf1ae5f, 0, 0, 0, 0.13, 0.76);
  for (let i = 0; i < 3; i++) {
    let x = 0.206 + i * 0.34,
      z = 3.839 + (i % 2) * 0.328;
    ball(a, red, x, 1.128, z, 0.186, 0.166, 0.186);
    disk(a, green, x, 1.292, z, 0.041, 0.071, 0.094);
  }
  plant(a, 0, 1, 3.74);
  for (let j = 0; j < 2; j++) counter(group(a, 0, 0, 1.297 + j));
  disk(a, cream, 0, 1.205, 2.27, 0.222, 0.422, 0.174);
  for (let j = -1; j <= 1; j++) {
    let b = group(a, 0, 1.3, 2.27);
    b.rotation.z = j * 0.415;
    disk(b, wood, 0, 0.273, 0, 0.037, 0.565);
    ball(b, wood, 0, 0.608, 0, 0.094, 0.169, 0.048);
  }
}
