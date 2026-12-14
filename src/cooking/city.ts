import * as T from "three";
import { batch, box, group, green, cream } from "../art";
import { View } from "../view";
import { Config } from "../sim/world";
import { accents } from "./charm";
import { buildBlock, sign } from "./block";
import { traffic } from "./traffic";
import { equipment } from "../sim/catalog";
import { Business } from "../sim/engine";
import { ambience } from "../sound";
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const amber = new T.MeshBasicMaterial(),
  glass = new T.MeshBasicMaterial(),
  paving = new T.MeshLambertMaterial({ vertexColors: true });
const cloud = new T.MeshBasicMaterial({
  color: 0xfff1d2,
  transparent: true,
  opacity: 0.43,
  depthWrite: false,
});
const glow = new T.MeshBasicMaterial({ color: 0xffa13c });
const drop = new T.MeshBasicMaterial({
  color: 0xcfe7ef,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
});
const shade = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.26,
  color: 0x372632,
  depthWrite: false,
});
const disk = new T.CircleGeometry(1, 16),
  sphere = new T.IcosahedronGeometry(0.12),
  line = new T.BoxGeometry(0.018, 0.34, 0.018);
const pool = new T.MeshBasicMaterial({
  color: 0xffc65b,
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
});
const temp = new T.Object3D();
function instances(
  root: T.Group,
  geometry: T.BufferGeometry,
  material: T.Material,
  n: number,
) {
  const m = new T.InstancedMesh(geometry, material, n);
  root.add(m);
  m.frustumCulled = false;
  return m;
}
function spot(
  m: T.InstancedMesh,
  i: number,
  x: number,
  y: number,
  z: number,
  r: number,
  depth = r,
) {
  temp.position.set(x, y, z);
  temp.rotation.set(-Math.PI / 2, 0, 0);
  temp.scale.set(r, depth, 1);
  temp.updateMatrix();
  m.setMatrixAt(i, temp.matrix);
  m.instanceMatrix.needsUpdate = true;
}
export class City {
  block: ReturnType<typeof buildBlock>;
  street: ReturnType<typeof traffic>;
  door: T.Group;
  open: T.Mesh;
  closed: T.Mesh;
  shadows: T.InstancedMesh;
  pools: T.InstancedMesh;
  steam: T.InstancedMesh;
  rain: T.InstancedMesh;
  sparks: T.InstancedMesh;
  kitchen = new T.PointLight(0xffdfab, 0, 16, 1.3);
  clock = 0;
  opening = 0;
  nearDoor = false;
  focusCrew = false;
  lastSky = -1;
  constructor(
    public v: View,
    public base: T.Group,
    public live: T.Group,
    public c: Config,
  ) {
    const { width: w, depth: d } = c;
    const b = (this.block = buildBlock(
      base,
      w,
      d,
      !v.quality,
      c.brand?.name,
      "#" + accents(c.brand).toString(16).padStart(6, "0"),
    ));
    this.street = traffic(live, w, d, v.quality, c.settings);
    (b.windows.children[0] as T.Mesh).material = glass;
    (b.bulbs.children[0] as T.Mesh).material = amber;
    (b.ground.children[0] as T.Mesh).material = paving;
    this.door = group(live, w - 0.46, 0, d + 0.54);
    box(this.door, green, 0, 1, 0.49, 0.07, 2, 0.95, 0);
    box(this.door, 0x91b3b7, 0.04, 1.27, 0.49, 0.04, 1.16, 0.8, 0);
    box(this.door, cream, 0.08, 0.87, 0.84, 0.09, 0.2, 0.08, 0);
    batch(this.door);
    this.open = sign(live, "OPEN", w - 0.58, 2.45, d + 1.62, 1.18, 0.4);
    this.closed = sign(
      live,
      "CLOSED",
      w - 0.58,
      2.45,
      d + 1.62,
      1.18,
      0.4,
      "#a13824",
    );
    this.kitchen.position.set((w - 1) / 2, 5, d / 2);
    base.add(this.kitchen);
    this.shadows = instances(live, disk, shade, 60);
    this.pools = instances(live, disk, pool, b.pools.length * 4);
    this.steam = instances(live, sphere, cloud, 64);
    this.rain = instances(live, line, drop, [120, 360, 650][v.quality]);
    this.sparks = instances(live, sphere, glow, 64);
    const size = [512, 1024, 2048][v.quality];
    if (v.sun.shadow.mapSize.x !== size) {
      v.sun.shadow.map?.dispose();
      v.sun.shadow.map = null;
      v.sun.shadow.mapSize.set(size, size);
    }
    const range = Math.max(12, w * 0.85, d);
    Object.assign(v.sun.shadow.camera, {
      left: -range,
      right: range,
      top: range,
      bottom: -range,
      far: 65,
    });
    v.sun.shadow.camera.updateProjectionMatrix();
    v.sun.target.position.set(w / 2, 0, d / 2);
    v.scene.fog = new T.Fog(0xadc3ca, 34, 55);
  }
  update(
    dt: number,
    h: number,
    exterior: boolean,
    open: boolean,
    b: Business,
    menu: boolean,
  ) {
    const { block, v, c } = this,
      { width: w, depth: d } = c;
    const rain = c.settings.weather === "Light rain",
      gray = rain || c.settings.weather === "Overcast";
    const night = smooth((h - 17.7) / 2.85),
      sunset = Math.exp(-((h - 17.8) ** 2) / 2.6),
      morning = 1 - smooth((h - 8) / 3);
    const t = (this.clock += dt);
    this.street(dt, h, night);
    const fog = v.scene.fog as T.Fog;
    fog.color.setHex(0xc6d7d8).lerp(dusk, night);
    fog.near = rain ? 26 : 34;
    fog.far = rain ? 42 : 55;
    v.r.setClearColor(fog.color, 1);
    const hemi = v.scene.children.find(
      (o) => o instanceof T.HemisphereLight,
    ) as T.HemisphereLight;
    const rim = v.scene.children.find(
      (o) => o instanceof T.DirectionalLight && o !== v.sun,
    ) as T.DirectionalLight;
    hemi.color.setHex(gray ? 0xbcd0de : 0xfff9ee).lerp(blue, night);
    hemi.groundColor.setHex(0xffd4bf).lerp(dusk, night);
    hemi.intensity = 1.72 - night * 0.81;
    rim.intensity = 0.64 * (1 - night);
    v.sun.position.set(
      w / 2 + (h - 13) * 2.5,
      Math.max(6, 18 - Math.abs(h - 13) * 2.1),
      d / 2 + 7,
    );
    v.sun.color
      .setHex(0xfff3de)
      .lerp(orange, sunset * 0.9 + morning * 0.56)
      .lerp(blue, night);
    v.sun.intensity = (gray ? 0.85 : 2.18) * (1 - night * 0.84);
    this.kitchen.intensity = 4 + night * 39 + w * 0.24;
    glass.color.setHex(0x7297a2).lerp(lamp, night);
    amber.color.setHex(0xe8cc99).lerp(lamp, night);
    paving.color.setScalar(rain ? 0.61 : gray ? 0.84 : 1);
    pool.opacity = night * 0.088 + (rain ? 0.035 : 0);
    block.pools.forEach(([x, z], i) => {
      for (let j = 0; j < 4; j++)
        spot(
          this.pools,
          i * 4 + j,
          x,
          0.025 + j * 0.001,
          z,
          0.38 + j * 0.28,
          (0.38 + j * 0.28) * (rain ? 1.75 : 1),
        );
    });
    this.pools.visible = pool.opacity > 0.001;
    block.roof.visible = exterior;
    if (v.quality)
      block.trees.forEach(
        (tree, i) => (tree.rotation.z = 0.044 * Math.sin(t * 1.6 + i)),
      );
    this.open.visible = open;
    this.closed.visible = !open;
    this.open.scale.y = 0.4 + 0.016 * Math.sin(t * 3);
    this.opening +=
      ((this.nearDoor ? 1 : 0) - this.opening) * Math.min(1, dt * 9);
    this.door.rotation.y = this.opening * 1.55;
    let shadows = 0,
      smoke = 0,
      lights = 0;
    this.live.traverseVisible((o) => {
      if (o.userData.person && shadows < 60)
        spot(
          this.shadows,
          shadows++,
          o.position.x,
          0.032,
          o.position.z,
          0.34,
          0.24,
        );
    });
    for (const a of b.workers)
      if (!this.focusCrew || a.id === "player")
        spot(this.shadows, shadows++, a.x, 0.028, a.z, 0.39, 0.29);
    this.shadows.count = shadows;
    const puff = (x: number, y: number, z: number, n: number) => {
      for (let i = 0; i < n && smoke < 64; i++) {
        const p = (t * 0.62 + i / n) % 1;
        temp.position.set(x + 0.15 * Math.sin(5 * p + i), y + p * 0.85, z);
        temp.scale.setScalar((1 - p) * 1.26);
        temp.updateMatrix();
        this.steam.setMatrixAt(smoke++, temp.matrix);
      }
    };
    puff(exterior ? 0.65 : 0, exterior ? 4.11 : 3, exterior ? 1 : -0.6, 4);
    for (const product of b.products) {
      const f = b.stations.find((f) => f.id === product.station);
      if (!f) continue;
      if (product.state === "cooked") puff(f.x, 1.22, f.z, 3);
      if (equipment(f).kind === "oven" && lights < 64) {
        temp.position.set(f.x, 0.58, f.z + 0.48);
        temp.scale.set(2.5, 0.6 + 0.12 * Math.sin(t * 11), 0.55);
        temp.updateMatrix();
        this.sparks.setMatrixAt(lights++, temp.matrix);
      }
    }
    for (const a of b.workers)
      if (
        (!this.focusCrew || a.id === "player") &&
        a.task?.state === "Processing" &&
        lights < 60
      )
        for (let i = 0; i < 3; i++) {
          temp.position.set(
            a.x + 0.29 * Math.cos(i * 2),
            1 + ((t * 3 + i / 3) % 1) * 0.48,
            a.z + 0.26 * Math.sin(i * 2),
          );
          temp.scale.setScalar(0.24);
          temp.updateMatrix();
          this.sparks.setMatrixAt(lights++, temp.matrix);
        }
    this.steam.count = smoke;
    this.sparks.count = lights;
    this.steam.instanceMatrix.needsUpdate =
      this.sparks.instanceMatrix.needsUpdate = true;
    this.rain.visible = rain;
    if (rain) {
      temp.rotation.set(0, 0, 0.17);
      temp.scale.setScalar(1);
      for (let i = 0; i < this.rain.count; i++) {
        const p = (t * 0.89 + i * 0.413) % 1;
        const x = ((i * 17.387) % 35) - 13 + p * 1.45,
          z = ((i * 9.6173) % 30) - 10;
        const interior =
          !exterior && x > -0.8 && x < w && z > -0.8 && z < d + 2.7;
        temp.position.set(x, interior ? -10 : 10 - p * 10, z);
        temp.updateMatrix();
        this.rain.setMatrixAt(i, temp.matrix);
      }
      this.rain.instanceMatrix.needsUpdate = true;
    }
    if (dt > 0) ambience(night, rain, exterior, open && lights > 0);
    const sky = (gray ? 50 : 0) + (rain ? 50 : 0) + (exterior ? 120 : 0);
    const changed = sky !== this.lastSky;
    this.lastSky = sky;
    return changed;
  }
  dispose() {
    this.live.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
    });
  }
}
const dusk = new T.Color(0x293658),
  orange = new T.Color(0xff934b),
  lamp = new T.Color(0xffcf77),
  blue = new T.Color(0x89acff);
