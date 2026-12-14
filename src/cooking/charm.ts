import * as T from "three";
import {
  group,
  box,
  disk,
  ball,
  cream,
  batch,
  ink,
  wood,
  gold,
  green,
  red,
} from "../art";
import type { Config, Fixture } from "../sim/world";
import { districts, palette, type Brand } from "./district";
import { equipment } from "../sim/catalog";
export function accents(b?: Brand) {
  const d = districts[b?.site || 0];
  return b?.trim ? palette[b.trim] : d[5];
}
export function furnished(root: T.Group, c: Config) {
  const b = c.brand;
  if (!b) return;
  const w = c.width,
    h = c.depth,
    d = districts[b.site],
    tint = accents(b);
  for (let x = 0; x < w; x++)
    for (let z = 0; z < h; z++)
      box(
        root,
        (x + z) % 2 ? (b.floor ? palette[b.floor] : d[3]) : d[4],
        x,
        0.008,
        z,
        0.985,
        0.012,
        0.985,
        0,
      );
  box(root, tint, (w - 1) / 2, 1.35, -0.64, w, 2.75, 0.08, 0);
  for (let i = 0; i < w * 2; i++)
    box(
      root,
      i % 2 ? cream : tint,
      i / 2 - 0.25,
      3.48,
      -0.59,
      0.5,
      0.15,
      0.67,
      0.04,
    );
  if (b.site === 1)
    for (const z of [1, h - 2]) {
      disk(root, ink, -0.67, 0.28, z, 0.51, 0.27).rotation.z = 1.57;
      disk(root, cream, -0.82, 0.28, z, 0.26, 0.29).rotation.z = 1.57;
    }
  if (b.layout === 6)
    for (const z of [0, 1, 5, 6, 7])
      box(root, tint, 4.5, 0.35, z, 0.08, 0.7, 1);
  for (const x of [-1.35, w + 0.25]) {
    for (let j = 0; j < 2; j++) {
      const z = 1 + j * 3.4;
      if (b.decor === 2 || [2, 4, 9].includes(b.site)) {
        disk(root, wood, x, 0.45, z, 0.12, 1.2);
        for (let a = 0; a < 6; a++) {
          const leaf = ball(
            root,
            a % 2 ? green : 0x89b849,
            x + 0.29 * Math.sin(a),
            1.2,
            z + 0.29 * Math.cos(a),
            0.17,
            0.14,
            0.55,
          );
          leaf.rotation.y = a;
        }
      } else {
        disk(root, wood, x, 0.46, z, 0.09, 0.92);
        disk(root, d[4], x, 0.94, z, 0.62, 0.12);
        for (const k of [-1, 1]) {
          disk(root, ink, x, 0.31, z + k * 0.81, 0.1, 0.56);
          disk(
            root,
            b.decor === 1 ? red : tint,
            x,
            0.59,
            z + k * 0.81,
            0.33,
            0.16,
          );
        }
        disk(root, cream, x, 1.02, z, 0.25, 0.04);
        disk(root, gold, x, 1.06, z, 0.2, 0.05);
        if (b.site === 3 || b.decor === 1)
          box(root, red, x - 0.49, 0.8, z + 0.85, 0.12, 0.68, 0.73);
      }
    }
    if ([5, 8].includes(b.site))
      for (let j = 0; j < 4; j++)
        box(root, 0x94a7a5, x, 1.3, j * 1.7, 0.12, 2.6, 0.12);
    if (b.site === 7 || b.site === 6 || b.decor === 3)
      for (let i = 0; i < 12; i++)
        ball(
          root,
          b.site === 6 ? 0xff70ed : gold,
          x,
          2 + 0.12 * Math.sin(i),
          i * 0.55,
          0.085,
        );
  }
}
export function detailing(g: T.Group, f: Fixture, c: Pick<Config, "brand">) {
  const t = f.tier || 1,
    d = equipment(f);
  if (!c.brand && t === 1 && f.id !== "demo") return;
  const color = [0, accents(c.brand), 0x82c4bb, 0x4f759a, 0x333443, 0xe9a12c][
    t
  ];
  box(g, color, 0, 0.21, 0.49, 0.84, 0.13, 0.045);
  if (d.kind === "oven" && d.id !== "oven") {
    const level = ["fastOven", "double", "commercial", "conveyor"].indexOf(
      d.id,
    );
    box(
      g,
      [red, ink, 0x507580, 0x23695b][level] || ink,
      0,
      1.16,
      0,
      0.97,
      0.19,
      0.9,
    );
    for (let j = 0; j <= level; j++)
      ball(g, gold, j * 0.16 - 0.24, 1.16, 0.47, 0.05);
  }
  if (
    d.automatic ||
    ["cut", "roller", "slice", "delivery", "drive"].includes(f.type)
  ) {
    box(g, ink, 0, 1.26, -0.38, 0.93, 0.52, 0.15);
    box(g, cream, 0, 1.55, -0.29, 0.98, 0.12, 0.33);
    if (f.type === "roller")
      disk(g, wood, 0, 1.21, 0, 0.14, 0.86).rotation.z = 1.57;
    else if (f.type === "slice")
      disk(g, 0xbcced1, 0.24, 1.29, 0, 0.22, 0.065).rotation.x = 1.57;
    else box(g, 0x8ddcc7, 0, 1.27, -0.27, 0.48, 0.22, 0.08);
  }
  if (t > 1 || d.unlock > 1) {
    box(g, color, -0.445, 0.7, 0, 0.1, 1.05, 0.94);
    box(g, color, 0.445, 0.7, 0, 0.1, 1.05, 0.94);
    for (let i = 0; i < t; i++)
      ball(g, gold, -0.3 + i * 0.15, 0.22, 0.53, 0.05);
    if (t >= 3 || (d.capacity > 1 && d.kind === "oven"))
      box(g, color, 0, 1.15, -0.41, 0.95, 0.29, 0.2);
    if (t >= 4) box(g, ink, 0, 1.26, -0.31, 0.55, 0.22, 0.08);
    if (t >= 5) box(g, 0x7fffff, 0, 1.27, -0.25, 0.41, 0.1, 0.08);
  }
}
export function animateShop(root: T.Group, c: Config) {
  const cat = group(root, 1, 0.04, c.depth + 0.96),
    fur = 0xef8236;
  ball(cat, fur, 0, 0.29, 0, 0.28, 0.25, 0.43);
  ball(cat, cream, 0, 0.33, 0.24, 0.21, 0.21, 0.24);
  ball(cat, fur, 0, 0.63, 0.26, 0.37, 0.31, 0.29);
  for (const k of [-1, 1]) {
    disk(cat, fur, k * 0.21, 0.9, 0.25, 0.016, 0.29, 0.15, 4);
    ball(cat, ink, k * 0.145, 0.65, 0.529, 0.038, 0.052, 0.03);
    ball(cat, cream, k * 0.115, 0.1, 0.26, 0.095);
    ball(cat, cream, k * 0.063, 0.55, 0.536, 0.08, 0.055, 0.04);
  }
  ball(cat, ink, 0, 0.58, 0.57, 0.04);
  batch(cat);
  const tail = group(cat, 0, 0.29, -0.28);
  ball(tail, fur, 0, 0.23, -0.13, 0.073, 0.34, 0.08).rotation.x = -0.4;
  const fan = group(root, -0.52, 2.2, 2.7);
  for (let i = 0; i < 3; i++) {
    const arm = group(fan);
    arm.rotation.y = 2.094 * i;
    box(arm, wood, 0.36, 0, 0, 0.72, 0.06, 0.16);
  }
  ball(fan, gold, 0, 0, 0, 0.14);
  batch(fan);
  const sauce = c.fixtures.find((f) => equipment(f).ingredient === "Sauce");
  const bubbles = group(root, sauce?.x || 0, 1.28, sauce?.z || 0);
  if (sauce)
    for (let i = 0; i < 4; i++)
      ball(
        bubbles,
        0xff6a34,
        0.12 * Math.sin(i * 2),
        0,
        0.12 * Math.cos(i * 2),
        0.052,
      );
  batch(bubbles);
  const flames = c.fixtures
    .filter((f) => equipment(f).kind === "oven")
    .map((f) => {
      const p = group(root, f.x, 0.42, f.z);
      p.rotation.y = (-f.rotation * Math.PI) / 180;
      for (let j = -1; j <= 1; j++)
        ball(
          p,
          j ? 0xff6a19 : gold,
          j * 0.18,
          0.12,
          0.556,
          0.087,
          0.135,
          0.035,
        );
      batch(p);
      return p;
    });
  const diners = [0, 1].map((i) => {
    const g = group(root, -1.35, 0.6, 1.79 + i * 3.4);
    ball(g, i ? red : green, 0, 0.3, 0, 0.24, 0.36, 0.2);
    ball(g, 0xe6986d, 0, 0.77, 0, 0.24);
    ball(g, ink, 0, 0.9, 0.04, 0.256, 0.18, 0.26);
    batch(g);
    return g;
  });
  return (t: number, open: boolean, happy: boolean) => {
    bubbles.scale.y = 1 + 0.65 * Math.sin(t * 6);
    bubbles.position.y = 1.28 + 0.04 * Math.sin(t * 7);
    cat.rotation.y = 0.4 * Math.sin(t * 1.4);
    tail.rotation.z = 0.72 * Math.cos(t * 3);
    cat.position.y =
      0.05 +
      (happy ? 0.22 * Math.abs(Math.sin(t * 6)) : 0.018 * Math.sin(t * 3));
    cat.scale.y = open ? 1 : 0.68;
    fan.rotation.y = t * 2;
    diners.forEach((a, i) => {
      a.visible =
        !!c.brand &&
        open &&
        c.brand.decor !== 2 &&
        ![2, 4, 9].includes(c.brand.site);
      a.rotation.x = -0.13 * Math.sin(t * 2 + i);
    });
    for (const f of flames) {
      f.visible = open;
      f.scale.y = 0.8 + 0.2 * Math.sin(t * 15);
    }
  };
}
