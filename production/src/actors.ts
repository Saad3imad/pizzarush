import * as T from "three";
import {
  group,
  box,
  ball,
  ring,
  pot,
  shadow,
  bake,
  cream,
  aprons,
  hair,
  tones,
  ink,
  tomato,
  walnut,
  gold,
  green,
} from "./models";
import type { Profile } from "./kitchen";
export function person(parent: T.Object3D, p: Profile, guest = false) {
  const actor = group(parent);
  const skin = tones[p.tone],
    brown = hair[p.hair],
    cloth = guest
      ? [0xf7a52c, 0x39828a, 0xcf4b41, 0x7971b2][p.apron]
      : aprons[p.apron];
  const trunk = group(actor, 0, 0.63, 0),
    body = group(trunk);
  ball(body, guest ? cloth : cream, 0, 0.19, 0, 0.373, 0.46, 0.286);
  if (!guest) {
    pot(body, cloth, 0, 0.036, 0.026, 0.319, 0.44, 0.403, 16);
    box(body, cloth, 0, 0.254, 0.23, 0.5, 0.36, 0.13, 0.048);
    box(body, 0xf5ba62, 0, 0.071, 0.363, 0.25, 0.12, 0.025, 0.012);
    for (const k of [-1, 1])
      box(body, cloth, k * 0.18, 0.409, 0.178, 0.081, 0.22, 0.109, 0.023);
    ring(body, tomato, 0, 0.515, 0, 0.27, 0.08);
    ball(body, tomato, 0.09, 0.45, 0.305, 0.088, 0.137, 0.068).rotation.z =
      0.54;
  } else {
    box(body, walnut, 0.14, 0.03, -0.255, 0.53, 0.4, 0.18, 0.063);
    box(body, walnut, 0, 0.265, -0.254, 0.085, 0.77, 0.063).rotation.z = 0.63;
  }
  bake(body);
  const head = group(trunk, 0, 0.976, 0.022);
  ball(head, skin, 0, 0, 0, 0.514, 0.495, 0.474, 22);
  ball(head, brown, 0, 0.165, -0.095, 0.555, 0.492, 0.503, 20);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ball(
      head,
      brown,
      0.424 * Math.sin(a),
      0.228 + 0.141 * Math.cos(a) + 0.033 * Math.sin(i * 19),
      0.382 * Math.cos(a) - 0.045,
      0.17,
      0.17,
      0.157,
    );
  }
  for (const k of [-1, 1]) {
    ball(head, skin, 0.504 * k, -0.044, 0, 0.103, 0.13, 0.087);
    ball(head, 0xcf6541, 0.252 * k, -0.119, 0.398, 0.096, 0.054, 0.042);
    ball(head, ink, 0.19 * k, 0.021, 0.438, 0.062, 0.094, 0.046);
    ball(head, 0xfffdf4, 0.19 * k - 0.014, 0.055, 0.479, 0.019);
    ball(head, brown, 0.187 * k, 0.176, 0.416, 0.089, 0.026, 0.026).rotation.z =
      -k * 0.19;
  }
  ball(head, skin, 0, -0.065, 0.468, 0.072, 0.051, 0.063);
  ball(head, 0x682828, 0, -0.184, 0.426, 0.092, 0.051, 0.023);
  ball(head, 0xff9989, 0, -0.2, 0.444, 0.055, 0.022, 0.014);
  if (!guest) {
    const hat = group(head, 0, 0.45, -0.054);
    hat.rotation.z = 0.09;
    pot(hat, 0xfff7de, 0, 0.09, 0, 0.54, 0.235, 0.495, 26);
    if (!p.hat) {
      for (let i = 0; i < 7; i++)
        ball(
          hat,
          0xfffaed,
          Math.cos((i * 6.28) / 7) * 0.36,
          0.305,
          Math.sin((i * 6.28) / 7) * 0.36,
          0.274,
          0.28,
          0.259,
        );
      ball(hat, 0xfffcf5, 0, 0.38, 0, 0.425, 0.303, 0.426);
    } else {
      ball(hat, cloth, 0, 0.214, 0, 0.535, 0.25, 0.53);
      ball(hat, cloth, 0, 0.04, 0.486, 0.44, 0.045, 0.261);
    }
  }
  bake(head);
  const arms: T.Group[] = [],
    legs: T.Group[] = [];
  for (const k of [-1, 1]) {
    const arm = group(trunk, 0.34 * k, 0.366, 0);
    ball(
      arm,
      guest ? cloth : 0xfff8df,
      0.079 * k,
      -0.151,
      0,
      0.138,
      0.252,
      0.143,
    ).rotation.z = k * 0.31;
    pot(arm, skin, 0.134 * k, -0.32, 0.041, 0.092, 0.253).rotation.x = -0.28;
    ball(arm, skin, 0.135 * k, -0.442, 0.071, 0.121, 0.123, 0.123);
    ball(arm, skin, 0.061 * k, -0.398, 0.145, 0.053, 0.087, 0.049);
    arms.push(bake(arm));
    const leg = group(actor, k * 0.184, 0.582, 0);
    pot(leg, guest ? 0x69422f : 0xe9d4a3, 0, -0.185, 0, 0.143, 0.39, 0.124, 12);
    ball(leg, 0x512b23, 0, -0.425, 0.06, 0.155, 0.148, 0.219);
    box(leg, ink, 0, -0.508, 0.05, 0.306, 0.088, 0.409, 0.04);
    legs.push(bake(leg));
  }
  shadow(actor, 0, 0.018, 0, 0.659, 0.476, 0.63);
  shadow(actor, 0.25, 0.016, -0.17, 1.05, 0.65, 0.41);
  const carry = group(trunk, 0, 0.39, 0.65);
  function move(
    stride: number,
    walk: boolean,
    t: number,
    working: number,
    holding: boolean,
  ) {
    const swing = walk ? Math.sin(stride) : 0;
    trunk.position.y =
      0.631 +
      (walk ? 0.057 * Math.abs(swing) : 0.015 * Math.sin(t * 3)) -
      0.06 * working;
    trunk.rotation.z = swing * 0.044;
    head.rotation.y = 0.15 * Math.sin(t * 1.7);
    head.rotation.x = working * 0.24 - 0.1;
    for (let i = 0; i < 2; i++) {
      const dir = i ? 1 : -1;
      legs[i].rotation.x = dir * swing * 0.65;
      arms[i].rotation.x = holding
        ? -1.25
        : working
          ? -0.75 - 0.57 * working
          : -0.14 - dir * swing * 0.53;
      arms[i].rotation.z = holding ? -dir * 0.2 : 0;
    }
  }
  return { actor, move, carry, head };
}
export function biscuit(root: T.Object3D) {
  const cat = group(root),
    body = group(cat),
    fur = 0xf48725;
  shadow(body, 0, 0.02, 0, 0.92, 0.61, 0.5);
  pot(body, 0xac5229, 0, 0.071, 0, 0.648, 0.116);
  for (let i = 0; i < 4; i++)
    ring(body, 0xe5ae62, 0, 0.126, 0, 0.19 + i * 0.13, 0.067);
  ball(body, fur, 0, 0.392, 0, 0.523, 0.34, 0.385);
  for (let i = -1; i <= 1; i++)
    ball(
      body,
      0xc4531d,
      i * 0.166,
      0.656 - i * i * 0.03,
      -0.041,
      0.046,
      0.083,
      0.226,
    );
  ball(body, cream, -0.13, 0.299, 0.292, 0.32, 0.124, 0.12);
  bake(body);
  const head = group(cat, 0.244, 0.521, 0.174);
  ball(head, fur, 0, 0, 0, 0.343, 0.285, 0.284);
  for (const k of [-1, 1]) {
    pot(head, fur, k * 0.209, 0.218, 0, 0.019, 0.28, 0.143, 5).rotation.z =
      -k * 0.29;
    ball(head, cream, k * 0.09, -0.091, 0.218, 0.136, 0.096, 0.089);
    ball(
      head,
      walnut,
      k * 0.146,
      0.026,
      0.253,
      0.081,
      0.018,
      0.022,
    ).rotation.z = k * 0.12;
    ball(head, 0xc65623, k * 0.069, 0.206, 0.169, 0.026, 0.082, 0.036);
  }
  ball(head, 0xa14633, 0, -0.059, 0.309, 0.04, 0.028, 0.019);
  bake(head);
  const tail = group(cat, -0.399, 0.33, 0);
  for (let i = 0; i < 8; i++)
    ball(
      tail,
      i === 7 ? cream : i % 2 ? 0xd45d1a : fur,
      -0.13 * Math.sin(i * 0.58),
      0.023 * i,
      0.066 * i,
      0.107,
    );
  bake(tail);
  return { cat, head, tail };
}
export function carryingProps(c: T.Group) {
  const dough = group(c);
  ball(dough, cream, 0, 0, 0, 0.28, 0.205, 0.27);
  bake(dough);
  const sauce = group(c);
  pot(sauce, walnut, 0, 0, 0, 0.239, 0.21, 0.19);
  pot(sauce, tomato, 0, 0.112, 0, 0.212, 0.021);
  bake(sauce);
  const cheese = group(c);
  pot(cheese, green, 0, 0, 0, 0.244, 0.22, 0.17);
  ball(cheese, gold, 0, 0.131, 0, 0.231, 0.13, 0.215);
  bake(cheese);
  return { dough, sauce, cheese };
}
