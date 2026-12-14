import * as T from "three";
import {
  group,
  box,
  ball,
  disk,
  batch,
  ink,
  cream,
  red,
  green,
  wood,
} from "../art";
const stone = 0xd9c6a5,
  clay = 0xb5684e,
  blue = 0x7897a6,
  olive = 0x647d62,
  slate = 0x414c57;
const signs = new Map<string, T.MeshBasicMaterial>();
const panel = new T.PlaneGeometry();
export function sign(
  parent: T.Object3D,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg = "#16483d",
) {
  const key = text + bg;
  if (!signs.has(key)) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const c = canvas.getContext("2d")!;
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 128);
    c.strokeStyle = "#ffd996";
    c.lineWidth = 5;
    c.strokeRect(6, 6, 500, 116);
    c.font = "900 91px sans-serif";
    c.textAlign = "center";
    c.fillStyle = "#fff2ce";
    c.fillText(text, 256, 97, 464);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    signs.set(key, new T.MeshBasicMaterial({ map }));
  }
  const m = new T.Mesh(panel, signs.get(key));
  m.position.set(x, y, z);
  m.scale.set(w, h, 1);
  m.rotation.x = -0.44;
  parent.add(m);
  return m;
}
function slab(
  a: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  return box(a, c, x, y, z, w, h, d, 0);
}
function awning(
  a: T.Object3D,
  x: number,
  y: number,
  z: number,
  width: number,
  color: number,
) {
  const n = Math.floor(width * 2) | 1;
  for (let i = 0; i < n; i++) {
    const X = x - width / 2 + (width * (i + 0.5)) / n,
      c = i % 2 ? cream : color;
    slab(a, c, X, y, z, width / n, 0.11, 0.86).rotation.x = 0.34;
    slab(a, c, X, y - 0.21, z + 0.38, width / n, 0.22, 0.09);
  }
}
function shop(
  a: T.Group,
  lit: T.Group,
  labels: T.Group,
  x: number,
  z: number,
  i: number,
  floors: number,
  name: string,
) {
  const g = group(a, x, 0, z),
    color = [clay, olive, blue, 0xca925e, 0x97ac8b, 0xc58373][i % 6],
    h = 2.8 + floors * 2;
  slab(g, color, 0, h / 2, 0, 4.95, h, 4);
  for (const y of [0.22, 2.73, h]) slab(g, stone, 0, y, 0, 5.08, 0.18, 4.18);
  slab(g, slate, 0, h + 0.1, 0, 4.75, 0.16, 3.75);
  for (const side of [-1, 1]) {
    slab(g, cream, side * 2.4, h / 2, 2, 0.15, h, 0.14);
    slab(g, stone, side * 2.45, h + 0.2, 0, 0.16, 0.36, 4);
    slab(g, stone, 0, h + 0.2, side * 1.98, 5, 0.36, 0.12);
  }
  slab(g, 0xa8a79a, -1, h + 0.45, -0.6, 1.45, 0.68, 1.25);
  for (let k = 0; k < 5; k++)
    slab(g, slate, -1.52 + 0.26 * k, h + 0.8, -0.6, 0.13, 0.03, 0.94);
  disk(g, clay, 1.3, h + 0.55, -1, 0.29, 0.97, 0.29, 10);
  disk(g, stone, 1.3, h + 1, -1, 0.35, 0.16, 0.35, 10);
  for (let f = 0; f <= floors; f++) {
    const y = f ? 1.65 + 2 * f : 1.12;
    for (let j = -1; j <= 1; j++) {
      const u = j * 1.49,
        height = f ? 1.07 : 1.84;
      slab(g, ink, u, y, 2.02, 1.26, height + 0.16, 0.12);
      const light = (j + f + i) % 3 !== 0;
      slab(light ? lit : a, blue, x + u, y, z + 2.1, 1.1, height, 0.035);
      slab(g, stone, u, y + 0.25, 2.16, 1.19, 0.07, 0.08);
      slab(g, stone, u, y - height / 2 - 0.07, 2.13, 1.42, 0.14, 0.34);
      slab(g, ink, 2.485, y, j * 1.23, 0.06, 1.3, 0.93);
      slab(g, blue, 2.53, y, j * 1.23, 0.05, 1.14, 0.79);
      if (f > 1 && j === 0) {
        slab(g, cream, 0, y - 0.49, 2.4, 1.87, 0.13, 0.83);
        for (let k = -3; k <= 3; k++)
          slab(g, ink, k * 0.265, y - 0.22, 2.8, 0.048, 0.56, 0.05);
        slab(g, ink, 0, y + 0.07, 2.8, 1.86, 0.06, 0.08);
        slab(g, olive, -0.3, y - 0.26, 2.53, 0.85, 0.34, 0.33);
      }
    }
  }
  awning(g, 0, 2.08, 2.44, 4.68, [green, 0xbb4834, 0x386778, 0xcb8431][i % 4]);
  sign(
    labels,
    name,
    x,
    2.67,
    z + 2.4,
    3.5,
    0.62,
    ["#23534a", "#913e31", "#345469"][i % 3],
  );
}
export function buildBlock(
  root: T.Group,
  w: number,
  d: number,
  low: boolean,
  storeName = "Dough & Co.",
  color = "#b93221",
) {
  const ground = group(root),
    houses = group(root),
    windows = group(root),
    props = group(root),
    labels = group(root),
    roof = group(root),
    facade = group(roof),
    bulbs = group(root),
    trees: T.Group[] = [],
    pools: number[][] = [];
  const avenue = d + 6.55,
    side = w + 4.2,
    mid = (w - 1) / 2;
  slab(ground, 0xb8ad98, mid, -0.23, 4, 140, 0.32, 140);
  for (const z of [avenue, -10]) {
    slab(ground, slate, mid, -0.12, z, 120, 0.16, 4.5);
    for (let i = -44; i < 50; i += 2)
      if (Math.abs(i - side) > 2.5)
        slab(ground, stone, i, -0.03, z, 1, 0.012, 0.08);
  }
  slab(ground, slate, side, -0.13, 0, 4.5, 0.19, 112);
  for (let z = -32; z < 39; z += 2)
    if (Math.abs(z - avenue) > 2.4)
      slab(ground, cream, side, -0.02, z, 0.08, 0.01, 1);
  for (let i = -23; i <= w + 22; i++) {
    if (Math.abs(i - side) < 2.65) continue;
    for (const z of [avenue - 2.46, avenue + 2.46, -7.55])
      slab(ground, stone, i, -0.045, z, 0.98, 0.14, 0.36);
  }
  for (let z = -7; z <= d + 4; z++) {
    for (const x of [side - 2.45, side + 2.45])
      slab(ground, stone, x, -0.05, z, 0.36, 0.14, 0.97);
  }
  for (let x = -13; x < w + 2; x++)
    for (let z = -6; z < d + 4; z++) {
      if (x >= 0 && x < w && z >= 0 && z < d + 2) continue;
      slab(
        ground,
        (x + z) % 3 ? 0xcbbfa9 : 0xc5b79f,
        x,
        -0.06,
        z + 0.38,
        0.981,
        0.11,
        0.983,
      );
    }
  for (let i = -3; i <= 3; i++) {
    slab(
      ground,
      0xe8debf,
      side + i * 0.6,
      -0.018,
      avenue - 3,
      0.31,
      0.016,
      1.16,
    );
    slab(
      ground,
      0xe8debf,
      side - 3.1,
      -0.018,
      avenue + i * 0.61,
      1.16,
      0.016,
      0.33,
    );
  }
  for (let x = -15; x < 0; x += 3)
    slab(ground, cream, x, 0.008, d + 3.52, 0.06, 0.025, 1.32);
  ["BAKERY", "CAFÉ", "MARKET", "FIORI", "POST"].forEach((n, i) => {
    shop(houses, windows, labels, -4.8 - 5 * i, d - 1.2, i, 1 + (i % 2), n);
    shop(
      houses,
      windows,
      labels,
      w - 1.5 - 5 * i,
      -4.66,
      i + 2,
      1 + ((i + 1) % 3),
      n,
    );
  });
  for (let i = 0; i < 4; i++)
    shop(
      houses,
      windows,
      labels,
      w + 11.2,
      d - 1.5 - i * 5,
      4 + i,
      (i % 2) + 1,
      ["DELI", "BOOKS", "TEA", "INN"][i],
    );
  const skyline = group(root);
  for (let i = -6; i <= 6; i++)
    for (const z of [-16, avenue + 8, -23, avenue + 15]) {
      const h = z > 0 ? 3.2 + (Math.abs(i) % 2) : 5 + (Math.abs(i * 7) % 6);
      const x = i * 5.4;
      if (Math.abs(x - side) < 4.8) continue;
      slab(
        skyline,
        [0x889ba4, 0xba9a85, 0xbac2b1][Math.abs(i) % 3],
        x,
        h / 2,
        z,
        5.24,
        h,
        5,
      );
      slab(skyline, stone, x, h, z, 5.38, 0.24, 5.15);
      for (let y = 1; y < h; y += 2)
        slab(skyline, slate, x, y, z + 2.52, 4.7, 0.8, 0.06);
    }
  skyline.visible = !low;
  function tree(x: number, z: number, k: number) {
    const h = [1.9, 2.35, 1.7][k % 3];
    slab(props, olive, x, 0, z, 1.4, 0.13, 1.38);
    disk(props, 0x75543c, x, h / 2, z, 0.102, h, 0.18, 8);
    const canopy = group(root, x, h * 0.65, z);
    for (let j = 0; j < 5; j++) {
      const leaf = ball(
        canopy,
        [0x709154, 0x87a955, 0x567949, 0x94ad63, 0x658a52][(j + k) % 5],
        Math.sin(j * 2) * 0.47,
        0.63 + j * 0.17,
        Math.cos(j * 2) * 0.45,
        0.64,
        k % 3 === 1 ? 1.12 : 0.73,
        0.68,
      );
      leaf.geometry = foliage;
    }
    batch(canopy);
    trees.push(canopy);
  }
  [
    [-1.55, -0.8],
    [-1.76, d - 0.96],
    [-7, d + 1.83],
    [w + 1, -1.22],
    [w + 7.65, 1],
    [w + 7.65, d + 2],
    [0, d + 10.2],
    [9, d + 10.2],
    [-9, -1],
    [-13, d + 2],
  ].forEach(([x, z], i) => tree(x, z, i));
  for (const [x, z] of [
    [-1.6, d + 2.4],
    [w + 1.58, d + 2.96],
    [w + 1.6, 2],
    [-9, d + 2.3],
    [w + 7, 3],
    [w + 7, d + 3],
    [4, d + 9.6],
  ]) {
    disk(props, ink, x, 1.37, z, 0.061, 2.75, 0.11, 8);
    disk(props, ink, x, 0.24, z, 0.15, 0.48, 0.21, 8);
    disk(bulbs, cream, x, 2.81, z, 0.23, 0.47, 0.17, 8);
    disk(props, ink, x, 3.13, z, 0.04, 0.21, 0.35, 8);
    pools.push([x, z]);
  }
  for (let i = 0; i < 4; i++) {
    const x = -4 + i * 0.54;
    slab(props, ink, x, 0.37, d + 1.65, 0.065, 0.74, 0.7);
    slab(props, wood, x, 0.47, d + 1.65, 0.5, 0.08, 0.68);
    slab(props, wood, x, 0.74, d + 1.33, 0.51, 0.5, 0.1);
  }
  disk(props, green, -4.83, 0.39, d + 1.6, 0.32, 0.8, 0.28, 12);
  disk(props, ink, -4.83, 0.81, d + 1.6, 0.34, 0.1);
  for (let i = 0; i < 4; i++) {
    const z = i * 0.62 + 1.1;
    for (const x of [0.25, 0.87])
      slab(props, ink, w + x, 0.31, z, 0.06, 0.62, 0.07);
    slab(props, ink, w + 0.56, 0.61, z, 0.68, 0.08, 0.07);
    disk(props, ink, w - 1 - i, 0.25, d + 4, 0.075, 0.52, 0.1, 8);
  }
  disk(props, ink, w + 1.64, 0.93, d + 3.94, 0.043, 1.84);
  disk(props, red, w + 1.64, 1.91, d + 3.94, 0.35, 0.08, 0.35, 8).rotation.x =
    1.57;
  slab(props, cream, w + 1.64, 1.91, d + 4, 0.48, 0.1, 0.04);
  for (const x of [-1.14, w - 0.05, -5.7, -8.4]) {
    disk(props, clay, x, 0.27, d + 0.02, 0.44, 0.58, 0.32, 10);
    for (let j = 0; j < 6; j++)
      ball(
        props,
        j % 2 ? green : olive,
        x + Math.cos(j) * 0.22,
        0.74,
        d + Math.sin(j) * 0.22,
        0.23,
        0.41,
        0.23,
      ).geometry = foliage;
  }
  for (const z of [1.65, 3.59]) {
    const x = -2.04;
    disk(props, ink, x, 0.36, z, 0.09, 0.75);
    disk(props, wood, x, 0.75, z, 0.53, 0.11);
    disk(props, cream, x, 0.83, z, 0.18, 0.05);
    for (const k of [-1, 1]) {
      slab(props, green, x + k * 0.75, 0.38, z, 0.45, 0.12, 0.53);
      slab(props, green, x + k * 0.99, 0.61, z, 0.1, 0.58, 0.52);
      for (const l of [-1, 1])
        slab(props, ink, x + k * 0.75, 0.17, z + l * 0.21, 0.27, 0.35, 0.06);
    }
  }
  // Public lobby and twin counters remain outside the kitchen navigation grid.
  slab(props, 0xa66549, mid, -0.071, d + 1, w, 0.14, 3.05);
  for (let i = 0; i < w; i++)
    for (let j = 0; j < 6; j++)
      slab(
        props,
        (i + j) % 2 ? 0xc48354 : 0xcf9569,
        i,
        0.004,
        d - 0.25 + j * 0.5,
        0.987,
        0.016,
        0.48,
      );
  for (const x of [w - 4, w - 2]) {
    slab(props, green, x, 0.43, d + 0.04, 1.95, 0.85, 0.74);
    slab(props, cream, x, 0.9, d + 0.04, 2, 0.12, 0.83);
    for (let i = -3; i <= 3; i++)
      slab(props, 0x3e9675, x + i * 0.255, 0.42, d + 0.42, 0.115, 0.66, 0.05);
    sign(
      labels,
      x === w - 4 ? "PICKUP" : "ORDER",
      x,
      0.62,
      d + 0.5,
      1.31,
      0.34,
    );
  }
  slab(props, ink, w - 1.65, 1.12, d, 0.56, 0.36, 0.24);
  slab(props, blue, w - 1.65, 1.13, d + 0.14, 0.43, 0.25, 0.04);
  for (const x of [-0.54, w - 0.46]) {
    slab(props, clay, x, 0.24, (d + 1) / 2, 0.14, 0.5, d + 2);
    slab(props, cream, x, 0.52, (d + 1) / 2, 0.18, 0.1, d + 2);
  }
  slab(props, green, mid, 0.16, d + 2.5, w, 0.32, 0.15);
  slab(props, cream, mid, 0.35, d + 2.5, w, 0.08, 0.18);
  for (const x of [0.15, w - 1.15]) {
    slab(props, ink, x, 2.7, -0.31, 0.065, 0.51, 0.08);
    disk(props, green, x, 2.46, -0.31, 0.1, 0.22, 0.3, 12);
    disk(bulbs, cream, x, 2.32, -0.31, 0.24, 0.065, 0.24, 12);
  }
  sign(labels, storeName, mid, 2.94, -0.19, 4.34, 0.79, color);
  // Cutaway shell. Keep the door jambs in the close view.
  for (const z of [d + 0.51, d + 2.46])
    slab(props, green, w - 0.46, 1.12, z, 0.15, 2.25, 0.13);
  slab(props, green, w - 0.46, 2.26, d + 1.5, 0.16, 0.18, 2.08);
  for (const x of [-0.52, w - 0.48]) {
    slab(facade, clay, x, 1.52, d / 2 - 0.14, 0.14, 3.05, d + 1.12);
    for (let z = 1; z < d; z += 2) {
      slab(facade, green, x + 0.09, 1.5, z, 0.1, 1.89, 1.67);
      slab(facade, blue, x + 0.17, 1.5, z, 0.11, 1.55, 1.46);
    }
  }
  slab(facade, green, mid, 1.5, d + 2.48, w, 2.94, 0.17);
  for (let i = 0; i < w; i++) {
    slab(facade, blue, i, 1.44, d + 2.59, 0.9, 1.89, 0.08);
    slab(facade, 0xc5dcce, i, 1.94, d + 2.645, 0.9, 0.07, 0.03);
  }
  awning(facade, mid, 2.45, d + 2.94, w + 0.25, red);
  slab(facade, clay, mid, 3.03, (d + 1.75) / 2, w + 0.37, 0.38, d + 3.6);
  slab(facade, 0x905449, mid, 3.24, (d + 1.75) / 2, w - 0.1, 0.14, d + 3.18);
  for (let i = 0; i < w * 2; i++)
    slab(
      facade,
      0xaa6350,
      i * 0.5 - 0.24,
      3.32,
      (d + 1.75) / 2,
      0.066,
      0.068,
      d + 3.16,
    );
  for (const x of [0.64, w - 1.63]) {
    slab(facade, stone, x, 3.65, 1, 1.39, 0.69, 1.3);
    disk(facade, slate, x, 4, 1, 0.54, 0.11);
    for (let i = -2; i < 3; i++)
      slab(facade, blue, x + i * 0.19, 4.08, 1, 0.07, 0.04, 0.85);
  }
  slab(facade, cream, mid, 3.48, d + 2.45, 5.42, 1.31, 0.21);
  sign(roof, storeName, mid, 3.57, d + 2.86, 5.26, 1.21, color);
  for (const a of [ground, houses, windows, props, facade, bulbs, skyline])
    batch(a);
  return { ground, houses, windows, props, roof, bulbs, trees, pools, skyline };
}
const foliage = new T.DodecahedronGeometry(1);
