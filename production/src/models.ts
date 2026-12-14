import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Station } from "./kitchen";
export const cream = 0xffedc2,
  green = 0x3c714e,
  gold = 0xffb32e,
  oak = 0xbf6937,
  walnut = 0x67341e,
  tomato = 0xde3820,
  ink = 0x311d23;
export const aprons = [0x26664a, 0xad3022, 0x214c71, 0x763f68],
  tones = [0xf9c491, 0xd78b58, 0xa55b3a, 0x673822],
  hair = [0x502317, 0x241b22, 0xb86028, 0xe6a03e];
const form = new T.MeshLambertMaterial({ vertexColors: true });
// A fine baked-clay finish and a stripe of afternoon light across the counter.
form.onBeforeCompile = (shader) => {
  shader.vertexShader =
    "varying vec3 bakeryPoint;\n" +
    shader.vertexShader.replace(
      "#include <worldpos_vertex>",
      "#include <worldpos_vertex>\n bakeryPoint=(modelMatrix*vec4(transformed,1.)).xyz;",
    );
  shader.fragmentShader =
    "varying vec3 bakeryPoint;\n" +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 vec2 floorPoint = bakeryPoint.xz;
 float band = floorPoint.x+.59*floorPoint.y+.25*bakeryPoint.y;
 float lightBand = smoothstep(-3.,-1.6,band)*(1.-smoothstep(.7,2.6,band));
 float grit=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float ao = .84+.16*smoothstep(.0,.55,bakeryPoint.y);
 outgoingLight *= ao*mix(vec3(.87,.90,.98),vec3(1.09,1.04,.97),lightBand) * (.949+.102*grit);
 #include <opaque_fragment>
 `,
    );
};
const shadeMat = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
});
const meshes = new Map<string, T.BufferGeometry>();
function reuse(key: string, make: () => T.BufferGeometry) {
  let g = meshes.get(key);
  if (!g) {
    g = make();
    meshes.set(key, g);
  }
  return g;
}
export function group(p: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
}
function shape(
  p: T.Object3D,
  g: T.BufferGeometry,
  c: number,
  x: number,
  y: number,
  z: number,
  a = 1,
  b = 1,
  d = 1,
) {
  const m = new T.Mesh(g, form);
  m.userData.color = c;
  m.position.set(x, y, z);
  m.scale.set(a, b, d);
  p.add(m);
  return m;
}
export function box(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  if (r)
    return shape(
      p,
      reuse(
        [w, h, d, r].join("/"),
        () => new RoundedBoxGeometry(w, h, d, 1, r),
      ),
      c,
      x,
      y,
      z,
    );
  return shape(
    p,
    reuse("cube", () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  );
}
export function ball(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  a: number,
  b = a,
  d = a,
  n = 12,
) {
  return shape(
    p,
    reuse(
      "e" + n,
      () => new T.SphereGeometry(1, n, Math.max(6, (n * 0.65) | 0)),
    ),
    c,
    x,
    y,
    z,
    a,
    b,
    d,
  );
}
export function pot(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  a: number,
  h: number,
  b = a,
  n = 24,
) {
  const ratio = b / a;
  return shape(
    p,
    reuse("c" + ratio + "/" + n, () => new T.CylinderGeometry(1, ratio, 1, n)),
    c,
    x,
    y,
    z,
    a,
    h,
    a,
  );
}
export function ring(
  p: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  s: number,
) {
  const m = shape(
    p,
    reuse("r" + r + "/" + s, () => new T.TorusGeometry(r, s, 8, 32)),
    c,
    x,
    y,
    z,
  );
  m.rotation.x = Math.PI / 2;
  return m;
}
export function shadow(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  opacity = 0.32,
) {
  const key = "s" + opacity;
  const g = reuse(key, () => {
    const geo = new T.CircleGeometry(1, 22);
    geo.rotateX(-Math.PI / 2);
    const cols = [];
    for (let i = 0; i < geo.attributes.position.count; i++)
      cols.push(0.052, 0.018, 0.007, i === 0 ? opacity : 0);
    geo.setAttribute("color", new T.Float32BufferAttribute(cols, 4));
    return geo;
  });
  const m = new T.Mesh(g, shadeMat);
  m.scale.set(w, 1, d);
  m.position.set(x, y, z);
  p.add(m);
}
export function bake(root: T.Group) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  for (const mat of [form, shadeMat]) {
    const pos: number[] = [],
      norm: number[] = [],
      index: number[] = [],
      cols: number[] = [];
    const v = new T.Vector3(),
      m = new T.Matrix4(),
      nm = new T.Matrix3(),
      cc = new T.Color();
    root.traverse((o) => {
      if (!(o instanceof T.Mesh) || o.material !== mat) return;
      const g = o.geometry,
        attrs = g.attributes,
        start = pos.length / 3;
      m.multiplyMatrices(inverse, o.matrixWorld);
      nm.getNormalMatrix(m);
      cc.setHex(o.userData.color ?? 0xffffff);
      for (let i = 0; i < attrs.position.count; i++) {
        v.fromBufferAttribute(attrs.position, i).applyMatrix4(m);
        pos.push(v.x, v.y, v.z);
        const ao =
          0.78 + 0.22 * Math.min(1, Math.max(0, attrs.position.getY(i) + 0.5));
        v.fromBufferAttribute(attrs.normal, i).applyNormalMatrix(nm);
        norm.push(v.x, v.y, v.z);
        if (mat === shadeMat)
          cols.push(0.05, 0.018, 0.007, attrs.color.getW(i));
        else cols.push(cc.r * ao, cc.g * ao, cc.b * ao);
      }
      if (g.index) for (const i of g.index.array) index.push(start + i);
      else for (let i = 0; i < attrs.position.count; i++) index.push(start + i);
    });
    if (!pos.length) continue;
    const g = new T.BufferGeometry();
    g.setIndex(index);
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(norm, 3));
    g.setAttribute(
      "color",
      new T.Float32BufferAttribute(cols, mat === shadeMat ? 4 : 3),
    );
    const obj = new T.Mesh(g, mat);
    obj.userData.merged = true;
    root.add(obj);
  }
  for (const o of [...root.children]) if (!o.userData.merged) root.remove(o);
  return root;
}
export function free(root: T.Object3D) {
  root.traverse((m) => {
    if (m instanceof T.Mesh && m.userData.merged) m.geometry.dispose();
  });
  root.removeFromParent();
}
function herb(p: T.Group, x: number, y: number, z: number, s: number) {
  const g = group(p, x, y, z);
  g.scale.setScalar(s);
  pot(g, 0xb35332, 0, 0.23, 0, 0.36, 0.46, 0.26);
  pot(g, 0xe68750, 0, 0.44, 0, 0.395, 0.12);
  pot(g, walnut, 0, 0.5, 0, 0.34, 0.03);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      r = 0.14 + i * 0.016;
    const leaf = ball(
      g,
      [0x679629, 0x467e2f, 0x98b638, 0x387132][i % 4],
      Math.sin(a) * r,
      0.96 - r * 0.8,
      Math.cos(a) * r,
      0.14,
      0.26,
      0.09,
      8,
    );
    leaf.rotation.order = "YXZ";
    leaf.rotation.y = a;
    leaf.rotation.x = 0.45 + r * 3;
  }
  shadow(g, 0, 0.01, 0, 0.61, 0.6);
}
export function street(root: T.Object3D) {
  const g = group(root);
  box(g, 0xc09068, 0, -0.22, 0, 70, 0.25, 70);
  for (let i = -9; i <= 9; i++)
    for (let j = -11; j <= 10; j++) {
      if (Math.abs(i) < 3 && j >= -3 && j <= 3) continue;
      box(
        g,
        [0xcda585, 0xdcb795, 0xd3ab8e, 0xe1c09d][Math.abs(i * 19 + j * 37) % 4],
        i * 1.05 + (j % 2) * 0.525,
        -0.11,
        j * 0.9,
        1.032,
        0.19,
        0.875,
      );
    }
  for (const a of [0]) {
    const row = group(g);
    row.rotation.y = a;
    for (let i = -2; i <= 2; i++) {
      const home = group(row, i * 4.5, 0, -10.6);
      box(
        home,
        [0xe5a670, 0xf0c98a, 0x87aa91, 0xf6b983, 0xd7835d][i + 2],
        0,
        2.5,
        0,
        4.46,
        5,
        3.4,
      );
      for (let j = 0; j < 3; j++)
        for (let k = -1; k <= 1; k++) {
          box(home, cream, 1.3 * k, 0.9 + j * 1.65, 1.75, 1, 1.3, 0.16);
          box(home, 0x4c6b69, 1.3 * k, 0.9 + j * 1.65, 1.85, 0.78, 1.09, 0.08);
          box(home, cream, 1.3 * k, 0.9 + j * 1.65, 1.91, 0.06, 1.12, 0.08);
        }
      for (let j = -4; j <= 4; j++)
        box(
          home,
          j % 2 ? 0xb5482c : cream,
          j * 0.48,
          1.86,
          2.15,
          0.48,
          0.14,
          0.95,
        ).rotation.x = 0.31;
      box(home, 0xae5131, 0, 5.1, 0, 4.65, 0.29, 3.9);
    }
    for (let i = -1; i <= 1; i++) {
      const x = 4.4 * i + 1.75;
      pot(row, walnut, x, 1, -6.4, 0.15, 2, 0.21, 9);
      shadow(row, x, 0, -6.4, 2, 1.3);
      for (let j = 0; j < 9; j++)
        ball(
          row,
          [0x70943a, 0x91ac45, 0x49752f][j % 3],
          x + 0.66 * Math.sin(j * 2.4),
          2.45 + j * 0.13,
          -6.4 + 0.52 * Math.cos(j * 2.4),
          0.82,
          0.88,
          0.83,
          9,
        );
    }
  }
  for (const k of [-1, 1]) {
    herb(g, k * 3.26, 0, 4.72, 1.19);
    shadow(g, k * 2.95, 0.012, 5.3, 1.5, 1.6, 0.4);
    for (let j = 0; j < 8; j++)
      shadow(
        g,
        k * (3.12 + 0.77 * Math.sin(j * 3.12)),
        0.013,
        4.84 + j * 0.55,
        0.72 + 0.63 * Math.cos(j * 2.3),
        0.65,
        0.24,
      );
  }
  for (const i of [-1, 1])
    for (let j = 0; j < 5; j++)
      herb(g, i * (3.64 + 0.14 * Math.sin(j)), 0, -3.45 + j * 1.54, 0.95);
  return bake(g);
}
export function room(root: T.Object3D) {
  const g = group(root);
  box(g, 0xb47c50, 0, 0.025, 0, 6.45, 0.13, 7.55, 0.06);
  for (let j = 0; j < 10; j++)
    for (let i = 0; i < 9; i++)
      box(
        g,
        (j + i) % 2 ? 0xf7e2b5 : 0xaab580,
        (i - 4) * 0.71,
        0.092,
        (j - 4.5) * 0.75,
        0.703,
        0.05,
        0.741,
        0.019,
      );
  for (let i = 0; i < 9; i++)
    box(g, oak, (i - 4) * 0.71, 0.04, 3.845, 0.702, 0.12, 0.24, 0.018);
  for (let i = -3; i <= 3; i++)
    box(g, 0xc4653b, i * 0.85, 0.03, 4.52, 0.83, 0.07, 0.89, 0.045);
  for (let j = 0; j < 2; j++)
    box(g, 0xe7b56d, 0, 0.068, 4.19 + j * 0.66, 5.94, 0.008, 0.027);
  for (const k of [-1, 1]) {
    shadow(g, k * 2.69, 0.123, -0.37, 1.8, 2.84, 0.39);
    shadow(g, k * 2.32, 0.126, 2.57, 1.38, 1.47, 0.36);
  }
  shadow(g, 0, 0.125, -1.89, 2.93, 2.2, 0.42);
  shadow(g, 0.3, 0.126, 2.59, 1.87, 1.73, 0.34);
  return bake(g);
}
export function wall(root: T.Object3D) {
  const g = group(root);
  box(g, 0xf2bc80, 0, 1.58, -3.5, 6.72, 3.2, 0.38, 0.07);
  for (let j = -4; j <= 4; j++)
    box(g, 0xa63c25, j * 0.75, 3.16, -3.5, 0.75, 0.23, 0.52, 0.045);
  for (const k of [-1, 1]) {
    box(g, 0xf7cc91, k * 3.19, 1, -2.28, 0.33, 2, 2.3, 0.05);
    box(g, 0xb1492c, k * 3.19, 2, -2.28, 0.41, 0.21, 2.4, 0.05);
    for (let i = 0; i < 4; i++)
      herb(g, k * (3 - i * 0.23), 3.16, -3.27, 0.68 - i * 0.074);
    box(g, walnut, k * 2.25, 0.78, -2.82, 1.52, 1.41, 1, 0.08);
    for (let j = 0; j < 2; j++) {
      box(g, oak, k * 2.25, 1.47 - j * 0.59, -2.82, 1.61, 0.12, 1.15, 0.04);
      for (let i = 0; i < 3; i++)
        pot(
          g,
          0xd59a58,
          k * (1.84 + i * 0.395),
          1.1 - j * 0.56,
          -2.56,
          0.17,
          0.8,
          0.18,
          9,
        ).rotation.x = 1.58;
    }
    herb(g, k * 2.31, 1.54, -2.59, 1.24);
    pot(g, walnut, k * 2.36, 3.11, -2.74, 0.035, 0.59);
    pot(g, 0x73422b, k * 2.36, 2.93, -2.74, 0.11, 0.25, 0.36);
    ball(g, 0xffdd7b, k * 2.36, 2.8, -2.74, 0.17);
  }
  return bake(g);
}
function counter(g: T.Group, w: number, d: number) {
  shadow(g, 0, 0.129, 0, w * 0.95, d * 1.06, 0.65);
  box(g, 0x284a31, 0, 0.54, 0, w - 0.12, 0.93, d - 0.12, 0.055);
  for (let i = 0; i < 7; i++)
    box(
      g,
      i % 2 ? 0x487450 : green,
      ((i - 3) * (w - 0.16)) / 7,
      0.59,
      d / 2 - 0.038,
      (w - 0.2) / 7,
      0.8,
      0.075,
      0.017,
    );
  box(g, oak, 0, 0.97, 0, w, 0.09, d, 0.03);
  box(g, cream, 0, 1.07, 0, w + 0.025, 0.16, d + 0.025, 0.055);
  for (const k of [-1, 1]) ball(g, gold, k * 0.13, 0.78, d / 2 + 0.055, 0.052);
}
export function station(root: T.Object3D, s: Station) {
  const g = group(root);
  if (s === "Oven") {
    counter(g, 3.1, 1.86);
    // courses of arched terra-cotta masonry
    ball(g, 0x9a3921, 0, 1.4, -0.23, 1.55, 1.47, 1.03, 28);
    pot(g, 0xa3452c, 0, 2.85, -0.48, 0.37, 0.79, 0.4);
    pot(g, 0xb95837, 0, 3.24, -0.48, 0.46, 0.18);
    pot(g, walnut, 0, 3.335, -0.48, 0.34, 0.02);
    for (let j = 0; j < 4; j++) {
      const a = 0.18 + j * 0.306,
        r = 1.55 * Math.cos(a);
      for (let i = -7; i <= 7; i++) {
        const f = (i + (j % 2) * 0.5) * 0.217;
        const b = box(
          g,
          [0xb9492c, 0xcb5630, 0xaf3b22, 0xc54a2a][(i + 7 + j) % 4],
          Math.sin(f) * r,
          1.4 + 1.47 * Math.sin(a),
          -0.23 + Math.cos(f) * r * 0.68,
          r * 0.226,
          0.45,
          0.16,
          0.025,
        );
        b.rotation.order = "YXZ";
        b.rotation.y = f;
        b.rotation.x = -a;
      }
    }
    ball(g, 0x421713, 0, 1.42, 0.91, 1, 0.93, 0.16, 26);
    ball(g, 0x932d12, 0, 1.36, 0.99, 0.84, 0.77, 0.15, 26);
    for (let i = -6; i <= 6; i++) {
      const a = (i * Math.PI) / 12;
      box(
        g,
        i % 2 ? 0xffb974 : 0xe69b57,
        1.06 * Math.sin(a),
        1.34 + 1.06 * Math.cos(a),
        0.955,
        0.262,
        0.34,
        0.45,
        0.035,
      ).rotation.z = -a;
    }
    box(g, 0x903a29, 0, 1.18, 1.07, 2.86, 0.2, 0.91, 0.045);
    box(g, 0x4a241b, 0, 1.29, 1.04, 1.89, 0.035, 0.78, 0.016);
    for (let i = -4; i <= 4; i++)
      ball(
        g,
        0xf77a12,
        i * 0.16,
        1.49 + Math.cos(i * 2) * 0.06,
        1.125,
        0.16,
        0.27,
        0.035,
      ).rotation.z = i * 0.13;
  } else if (s === "Serve") {
    counter(g, 2.02, 0.91);
    pot(g, walnut, 0, 1.2, 0, 0.35, 0.1);
    ring(g, gold, 0, 1.25, 0, 0.275, 0.04);
    ball(g, gold, 0, 1.28, 0, 0.265, 0.22, 0.265, 22);
    pot(g, walnut, 0, 1.51, 0, 0.025, 0.12);
    ball(g, gold, 0, 1.58, 0, 0.083, 0.045, 0.083);
  } else {
    counter(
      g,
      s === "Prep" ? 2.2 : s === "Sauce" || s === "Cheese" ? 1.29 : 1.82,
      s === "Sauce" || s === "Cheese" ? 1.96 : 1.5,
    );
    shadow(g, 0, 1.16, 0, 0.97, 0.79, 0.55);
    if (s === "Dough") {
      box(g, 0xd78a48, 0, 1.2, 0, 1.6, 0.095, 1.26, 0.04);
      for (const i of [-1, 1]) {
        box(g, oak, 0.76 * i, 1.29, 0, 0.11, 0.21, 1.32, 0.025);
        box(g, oak, 0, 1.29, 0.62 * i, 1.56, 0.21, 0.1, 0.025);
      }
      for (const [x, z] of [
        [0, -0.27],
        [-0.33, 0.24],
        [0.33, 0.24],
      ]) {
        shadow(g, x, 1.26, z, 0.45, 0.4);
        ball(g, 0xffe4b0, x, 1.38, z, 0.31, 0.23, 0.29, 18);
      }
    } else if (s === "Prep") {
      pot(g, 0xc77b43, 0, 1.204, 0, 0.84, 0.095, 0.83, 40);
      ring(g, 0xeaaa63, 0, 1.25, 0, 0.803, 0.031);
      for (let i = 1; i <= 85; i++) {
        const r = 0.74 * Math.sqrt(i / 85);
        ball(
          g,
          i % 4 ? 0xe4a865 : 0xf2ca8c,
          Math.sin(i * 37.247) * r,
          1.253,
          Math.cos(i * 37.247) * r,
          0.012 + 0.009 * (i % 4),
          0.006,
          0.02,
          6,
        );
      }
      for (const x of [-0.69, 0.69])
        for (let i = 0; i < 4; i++)
          ball(
            g,
            cream,
            x + 0.033 * Math.sin(i),
            1.258,
            i * 0.074,
            0.016,
            0.006,
            0.016,
            6,
          );
    } else if (s === "Box") {
      for (let i = 0; i < 3; i++) {
        const b = group(g, 0, 1.23 + i * 0.16, 0);
        b.rotation.y = 0.06 * Math.sin(i * 4);
        box(b, 0xba6937, 0, 0, 0, 1.28, 0.15, 1.17, 0.022);
        box(b, 0xe7a256, 0, 0.047, 0, 1.33, 0.086, 1.21, 0.017);
        box(b, walnut, 0, 0.034, 0.607, 0.18, 0.039, 0.013);
      }
      pot(g, tomato, 0, 1.654, 0, 0.27, 0.015);
      for (let i = 0; i < 3; i++)
        ball(g, green, 0, 1.67, -0.19, 0.045, 0.014, 0.115).rotation.y =
          (i - 1) * 1.1;
    } else {
      const sauce = s === "Sauce",
        c = sauce ? 0xb55428 : 0xffde9a;
      pot(g, c, 0, 1.39, 0, 0.54, 0.47, 0.45, 28);
      ring(g, sauce ? 0xf18a47 : cream, 0, 1.62, 0, 0.53, 0.045);
      pot(g, sauce ? tomato : gold, 0, 1.6, 0, 0.51, 0.04);
      for (let i = 0; i < 48; i++) {
        const r = 0.45 * Math.sqrt(i / 48),
          x = Math.sin(i * 2.4) * r,
          z = Math.cos(i * 2.4) * r;
        if (sauce)
          ball(
            g,
            i % 3 ? 0xfa4922 : 0xff8233,
            x,
            1.624,
            z,
            0.03,
            0.017,
            0.038,
            6,
          );
        else
          box(
            g,
            i % 3 ? 0xffdb55 : 0xffec89,
            x,
            1.82 - 0.42 * r,
            z,
            0.2,
            0.065,
            0.052,
          ).rotation.y = i * 2;
      }
      if (sauce) {
        for (const x of [-0.32, -0.04]) {
          ball(g, tomato, x, 1.288, 0.709, 0.161, 0.15, 0.151);
          for (let k = -1; k <= 1; k++)
            ball(g, green, x, 1.415, 0.695, 0.033, 0.022, 0.117, 7).rotation.y =
              k * 1.6;
        }
        box(g, 0xfff0d0, 0.32, 1.163, 0.748, 0.339, 0.026, 0.478, 0.012);
        box(g, 0xfff0d0, 0.32, 0.899, 0.99, 0.339, 0.552, 0.035, 0.011);
        for (let i = 0; i < 2; i++) {
          box(g, tomato, 0.24 + i * 0.05, 0.9, 1.012, 0.021, 0.54, 0.012);
          box(g, tomato, 0.24 + i * 0.05, 1.18, 0.748, 0.021, 0.011, 0.49);
        }
        pot(g, walnut, 0.19, 1.9, -0.13, 0.053, 0.82).rotation.z = -0.46;
        ball(g, 0x843a22, 0.06, 1.64, -0.1, 0.13, 0.06, 0.14);
      }
      for (const i of [-1, 1]) ring(g, c, 0.51 * i, 1.52, 0, 0.106, 0.036);
    }
  }
  return bake(g);
}
export function pizza(parent: T.Object3D, step: number) {
  const g = group(parent);
  if (step === 10) {
    box(g, 0xe6a157, 0, 0, 0, 1.2, 0.13, 1.2, 0.025);
    pot(g, tomato, 0, 0.074, 0, 0.25, 0.012);
    return bake(g);
  }
  pot(g, step >= 8 ? 0xdd772a : cream, 0, 0.04, 0, 0.65, 0.086, 0.64, 32);
  ring(g, step >= 8 ? 0xffa83b : cream, 0, 0.083, 0, 0.585, 0.088);
  if (step >= 4) pot(g, tomato, 0, 0.113, 0, 0.53, 0.042, 0.52, 32);
  if (step >= 8)
    for (let i = 0; i < 29; i++)
      ball(
        g,
        i % 3 ? 0xb65919 : 0x94411b,
        Math.sin(i * 2.4) * 0.589,
        0.167,
        Math.cos(i * 2.4) * 0.589,
        0.028,
        0.009,
        0.022,
        7,
      );
  if (step >= 6) {
    pot(g, 0xffd648, 0, 0.139, 0, 0.48, 0.026, 0.49, 32);
    for (let i = 0; i < 23; i++) {
      const r = Math.sqrt(i / 23) * 0.43;
      ball(
        g,
        i % 4 ? 0xffefa0 : 0xf69023,
        Math.sin(i * 2.4) * r,
        0.151,
        Math.cos(i * 2.4) * r,
        0.064,
        0.017,
        0.075,
        8,
      );
    }
  }
  return bake(g);
}
