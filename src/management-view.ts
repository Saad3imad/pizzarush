import { gameHeight } from "./pwa";
import { animateShop, furnished, detailing } from "./cooking/charm";
import { chef } from "./art";
import { Scenery } from "./cooking/scenery";
import { equipmentModel } from "./cooking/equipment-info";
import { City } from "./cooking/city";
import { hour } from "./cooking/demand";
import { ambience } from "./sound";
import { pickStation } from "./cooking/picking";
import * as T from "three";
import { View } from "./view";
import {
  group,
  box,
  ball,
  station,
  room,
  batch,
  clear,
  pizza,
  food,
  carton,
  cream,
  green,
  ink,
  wood,
  red,
} from "./art";
import { Business } from "./sim/engine";
import { equipment, portionCosts } from "./sim/catalog";
import { Fixture, footprint, Config, valid, clone } from "./sim/world";
export class ManagementView {
  root = new T.Group();
  base = new T.Group();
  street = new T.Group();
  city!: City;
  night = document.createElement("canvas");
  slowSeconds = 0;
  frames = 0;
  reduced = false;
  focusCrew = false;
  get mobile() {
    return this.v.mobile;
  }
  private scenery = new Scenery();
  touching = false;
  petUntil = 0;
  arrival = 0;
  follow = true;
  angle = 0;
  happy = false;
  private life?: ReturnType<typeof animateShop>;
  private frameTime = 0;
  private sampleCount = 0;
  private scale = 1;
  rotate() {
    this.angle = (this.angle + 1) % 4;
    this.frameCamera();
  }

  projectionVersion = 0;
  menu = false;
  opened = false;
  wide = false;
  previewHour = 0;
  currentZoom = 1;
  tilt = 0;
  offset = 0;
  exterior = false;
  snap() {
    this.currentZoom = this.zoom;
    this.offset = 0;
    this.tilt = +this.build;
    this.exterior = false;
    this.frameCamera();
  }
  recenter() {
    this.follow = true;
    this.angle = 0;
    this.arrival = 0;
    this.panX = this.panZ = 0;
    this.wide = false;
    this.zoom = 1;
    if (this.active) this.frameCamera();
  }
  get worldHour() {
    return this.menu
      ? 16.8 + 2.6 * Math.sin(this.time * 0.038)
      : this.previewHour || hour(this.b.config.settings, this.b.time);
  }

  dynamic = new T.Group();
  grid = new T.Group();
  overlay = new T.Group();
  ghost = new T.Group();
  proxies = new T.Group();
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  zoom = 1;
  panX = 0;
  panZ = 0;
  dirty = true;
  build = false;
  overlayMode = "None";
  actors = new Map<
    string,
    { root: T.Object3D; hand: T.Object3D; key: string }
  >();
  products = new Map<number, { root: T.Group; key: string }>();
  fixtureGroups = new Map<string, T.Group>();
  b!: Business;
  pointer = new T.Raycaster();
  active = false;
  time = 0;
  constructor(public v: View) {
    v.back.after(this.night);
    this.night.style.pointerEvents = "none";
    this.night.hidden = true;
    v.scene.add(this.root);
    this.root.add(
      this.street,
      this.base,
      this.dynamic,
      this.grid,
      this.overlay,
      this.ghost,
      this.proxies,
    );
    this.root.visible = false;
    window.addEventListener("resize", () => this.resize());
    this.mobile.addEventListener("change", () => this.resize());
    v.r.domElement.addEventListener("webglcontextrestored", () => {
      this.scenery.dispose();
      this.resize();
    });
  }
  enter(b: Business) {
    this.b = b;
    this.active = true;
    this.v.stage.visible = false;
    this.root.visible = true;
    this.v.light.visible = false;
    if (this.menu) {
      if (this.mobile.matches) this.panX = 2.7;
      this.currentZoom = 0.83;
      this.offset = 1;
    }
    this.rebuild();
  }
  leave() {
    this.scenery.dispose();
    this.night.hidden = true;
    this.active = false;
    this.root.visible = false;
    this.v.stage.visible = true;
    this.v.scene.fog = null;
    this.v.r.setClearColor(0, 0);
    const sun = this.v.sun;
    sun.position.set(1, 10, 7);
    sun.target.position.set(4, 0, 2);
    sun.intensity = 2.12;
    sun.color.setHex(0xffeed5);
    Object.assign(sun.shadow.camera, {
      left: -7,
      right: 7,
      top: 6,
      bottom: -6,
      far: 24,
    });
    sun.shadow.camera.updateProjectionMatrix();
    this.v.scene.children.forEach((o) => {
      if (o instanceof T.HemisphereLight) {
        o.intensity = 1.86;
        o.color.setHex(0xfff9ee);
        o.groundColor.setHex(0xffd0c1);
      } else if (o instanceof T.DirectionalLight && o !== sun)
        o.intensity = 1.2;
    });
    ambience(0, false, false, false, true);
    this.v.resize();
  }
  rebuild() {
    this.scenery.invalidate();
    this.city?.dispose();
    clear(this.street);
    clear(this.base);
    clear(this.dynamic);
    clear(this.grid);
    clear(this.proxies);
    clear(this.overlay);
    this.actors.clear();
    this.products.clear();
    this.fixtureGroups.clear();
    const c = this.b.config;

    const env = group(this.base);
    room(env, false);
    // Keep the work surface visible as the floor grows.
    for (const part of [...env.children])
      if (part.position.y > 2.65) part.removeFromParent();
    env.scale.set(c.width / 9, 1, c.depth / 6);
    env.position.set((c.width / 9 - 1) * 0.5, 0, (c.depth / 6 - 1) * 0.5);
    for (const s of c.fixtures) {
      const d = equipment(s),
        f = footprint(s),
        g = group(this.base, s.x + (f.w - 1) / 2, 0, s.z + (f.d - 1) / 2);
      g.rotation.y = (-s.rotation * Math.PI) / 180;
      g.scale.x = d.w;
      equipmentModel(g, d);
      detailing(g, s, c);
      this.fixtureGroups.set(s.id, g);
      box(
        this.proxies,
        wood,
        s.x + (f.w - 1) / 2,
        0.48,
        s.z + (f.d - 1) / 2,
        f.w,
        0.96,
        f.d,
        0,
      );
    }
    furnished(this.base, c);
    batch(this.base);
    this.life = animateShop(this.street, c);
    this.city = new City(this.v, this.base, this.street, c);
    batch(this.proxies);
    if (this.proxies.children.length)
      (this.proxies.children[0] as T.Mesh).material = new T.MeshBasicMaterial({
        colorWrite: false,
      });
    for (let x = 0; x < c.width; x++)
      for (let z = 0; z < c.depth; z++) {
        const p = group(this.grid, x, 0.03, z);
        box(p, cream, 0, 0, -0.5, 1, 0.018, 0.025, 0);
        box(p, cream, -0.5, 0, 0, 0.025, 0.018, 1, 0);
      }
    batch(this.grid);
    for (const w of this.b.workers) {
      let actor = this.v.model.scene.clone(true);
      if (w.id === "player" && c.brand) {
        actor = new T.Group();
        const rig = chef(actor, c.brand);
        rig.body.name = "Body";
        rig.hand.name = "Tray";
        rig.feet.forEach((o, i) => (o.name = "Foot" + i));
        rig.arms.forEach((o, i) => (o.name = "Arm" + i));
      }
      if (this.v.quality === 0)
        actor.traverse((o) => {
          if (o instanceof T.Mesh) {
            const existing = bakedGeometry.get(o.geometry);
            const geometry: T.BufferGeometry = existing || o.geometry.clone();
            if (!existing) {
              const normal = geometry.getAttribute("normal"),
                colors = geometry.getAttribute("color");
              if (colors)
                for (let i = 0; i < colors.count; i++) {
                  const light =
                    0.77 +
                    0.23 *
                      Math.max(0, normal.getY(i) * 0.8 + normal.getZ(i) * 0.6);
                  colors.setXYZ(
                    i,
                    colors.getX(i) * light,
                    colors.getY(i) * light,
                    colors.getZ(i) * light,
                  );
                }
              bakedGeometry.set(o.geometry, geometry);
            }
            o.geometry = geometry;
            o.material = cheapChef;
          }
        });
      if (w.id !== "player") {
        const body = actor.getObjectByName("Body")!;
        body.traverse((o) => {
          if (!(o instanceof T.Mesh)) return;
          const key = this.actors.size;
          let variants = aprons.get(o.geometry);
          if (!variants) {
            variants = new Map();
            aprons.set(o.geometry, variants);
          }
          if (!variants.has(key)) {
            const geometry = o.geometry.clone();
            const color = geometry.getAttribute("color");
            const tint = new T.Color(
              [0x396d92, 0x26846b, 0xb7832b, 0x86507c][(key - 1) % 4],
            );
            if (color)
              for (let i = 0; i < color.count; i++)
                if (
                  color.getX(i) > 0.4 &&
                  color.getY(i) < 0.055 &&
                  color.getZ(i) < 0.04
                )
                  color.setXYZ(i, tint.r, tint.g, tint.b);
            variants.set(key, geometry);
          }
          o.geometry = variants.get(key)!;
        });
      }
      actor.scale.setScalar(0.8);
      this.dynamic.add(actor);
      this.actors.set(w.id, {
        root: actor,
        hand: actor.getObjectByName("Tray")!,
        key: "",
      });
      actor.getObjectByName("Tray")!.clear();
    }
    this.resize();
    this.dirty = true;
  }
  private viewportWidth = 0;
  private viewportHeight = 0;
  resize() {
    if (!this.active) return;
    const resolution = this.mobile.matches
      ? this.v.mobileResolution * this.scale
      : this.v.ratio * (this.reduced ? 0.7 : this.v.quality === 2 ? 1.12 : 1);
    if (this.v.r.getPixelRatio() !== resolution)
      this.v.r.setPixelRatio(resolution);
    this.scenery.invalidate();
    this.v.r.shadowMap.enabled = this.v.quality > 0;
    this.viewportWidth = innerWidth;
    this.viewportHeight = gameHeight;
    this.v.r.setSize(innerWidth, gameHeight);
    this.frameCamera();
  }
  floorPoint(x: number, y: number) {
    this.pointer.setFromCamera(
      new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / gameHeight) * 2),
      this.camera,
    );
    return this.pointer.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), 0),
      new T.Vector3(),
    )!;
  }
  frameCamera() {
    this.projectionVersion++;

    this.panX = T.MathUtils.clamp(
      this.panX,
      -this.b.config.width * 0.6,
      this.b.config.width * 0.6,
    );
    this.panZ = T.MathUtils.clamp(this.panZ, -5, 5);
    const w = innerWidth,
      h = gameHeight,
      aspect = w / h,
      c = this.b.config,
      height =
        Math.max(
          c.depth * 1.16 + (this.mobile.matches && !this.menu ? 5.2 : 6.9),
          c.width * 0.46 +
            c.depth * 0.83 +
            (this.mobile.matches && !this.menu ? 3.6 : 4.8),
          (c.width + (aspect < 0.9 && !this.menu ? 2.4 : 6)) / aspect,
        ) / this.currentZoom;
    this.camera.left = (-height * aspect) / 2;
    this.camera.right = -this.camera.left;
    this.camera.top = height / 2;
    this.camera.bottom = -height / 2;
    const target = new T.Vector3(
      (c.width - 1) / 2 + this.panX - this.offset * 4.5 + this.tilt * 1.55,
      0.5,
      (c.depth - 1) / 2 + this.panZ + 0.93 + this.offset * 3.8,
    );
    this.camera.position
      .copy(target)
      .add(
        new T.Vector3(
          5.7 - this.tilt * 4,
          16 + this.tilt * 7 - this.offset * 5,
          11 - this.tilt * 6 + this.offset * 3,
        ).applyAxisAngle(new T.Vector3(0, 1, 0), (this.angle * Math.PI) / 2),
      );
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.dirty = true;
  }
  project(x: number, y: number, z: number) {
    let p = new T.Vector3(x, y, z).project(this.camera);
    return {
      x: ((p.x + 1) * innerWidth) / 2,
      y: ((1 - p.y) * gameHeight) / 2,
    };
  }
  stationAt(x: number, y: number) {
    this.pointer.setFromCamera(
      new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / gameHeight) * 2),
      this.camera,
    );
    return pickStation(this.pointer.ray, this.b.config.fixtures);
  }
  tile(x: number, y: number) {
    this.pointer.setFromCamera(
      new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / gameHeight) * 2),
      this.camera,
    );
    const p = this.pointer.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), 0),
      new T.Vector3(),
    );
    return p ? { x: Math.round(p.x), z: Math.round(p.z) } : null;
  }
  preview(type: string, x: number, z: number, rotation: number, id?: string) {
    clear(this.ghost);
    const c = clone(this.b.config),
      s = {
        id: id || "ghost",
        type,
        x,
        z,
        rotation,
        broken: false,
        occupied: 0,
        busyTime: 0,
        bases: [],
      };
    c.fixtures = c.fixtures.filter((f) => f.id !== id);
    c.fixtures.push(s);
    const f = footprint(s),
      ok = !valid(c);
    const g = group(this.ghost, x + (f.w - 1) / 2, 0, z + (f.d - 1) / 2);
    g.rotation.y = (-rotation * Math.PI) / 180;
    equipmentModel(g, equipment(type));
    g.scale.x = equipment(type).w;
    g.traverse((o) => {
      if (o instanceof T.Mesh)
        o.material = new T.MeshBasicMaterial({
          color: ok ? 0x73ee8c : 0xff3c39,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        });
    });
    return ok;
  }
  previewExpansion() {
    clear(this.ghost);
    const { width, depth } = this.b.config;
    for (let z = 0; z < depth; z++)
      box(this.ghost, 0x86e891, width, 0.064, z, 0.95, 0.08, 0.94, 0);
    batch(this.ghost);
  }
  clearPreview() {
    clear(this.ghost);
  }
  render(dt: number) {
    if (innerWidth !== this.viewportWidth || gameHeight !== this.viewportHeight)
      this.resize();
    // One-way reduction per visit. Simulation and player settings remain unchanged.
    if (!this.mobile.matches && !this.reduced && dt > 0 && this.v.quality > 0) {
      this.frames++;
      this.slowSeconds += dt;
      if (this.slowSeconds >= 6) {
        if (this.frames / this.slowSeconds < 26) {
          this.reduced = true;
          this.resize();
        }
        this.frames = this.slowSeconds = 0;
      }
    }
    if (
      this.mobile.matches &&
      this.opened &&
      dt > 0 &&
      dt < 0.1 &&
      !this.touching
    ) {
      this.frameTime += dt;
      this.sampleCount++;
      if (this.frameTime > 4) {
        const fps = this.sampleCount / this.frameTime;
        this.frameTime = this.sampleCount = 0;
        const next = Math.min(
          1,
          Math.max(0.72, this.scale + (fps < 39 ? -0.14 : fps > 57 ? 0.07 : 0)),
        );
        if (this.scale !== next) {
          this.scale = next;
          this.resize();
        }
      }
    }
    if (this.arrival > 0) {
      this.arrival = Math.max(0, this.arrival - dt * 0.67);
      const p = this.arrival * this.arrival * (3 - 2 * this.arrival);
      this.panX = -3.5 * p;
      this.panZ = 3 * p;
      this.currentZoom = this.zoom = 1 - 0.38 * p;
      this.frameCamera();
    }
    this.time += dt;
    this.life?.(
      this.time,
      this.opened,
      this.happy || this.time < this.petUntil,
    );
    if (
      this.mobile.matches &&
      this.follow &&
      this.opened &&
      !this.touching &&
      this.currentZoom > 1.25
    ) {
      const a = this.b.workers[0],
        p = this.project(a.x, 0.5, a.z);
      if (
        p.x < innerWidth * 0.24 ||
        p.x > innerWidth * 0.76 ||
        p.y < gameHeight * 0.29 ||
        p.y > gameHeight * 0.71
      ) {
        const ease = 1 - Math.exp(-dt * 5);
        this.panX += (a.x - (this.b.config.width - 1) * 0.5 - this.panX) * ease;
        this.panZ +=
          (a.z - (this.b.config.depth - 1) * 0.5 - 0.93 - this.panZ) * ease;
        this.frameCamera();
      }
    }
    const { b, v } = this;
    const zoom = this.menu
      ? 0.83
      : this.build
        ? this.zoom
        : this.wide
          ? 0.56
          : this.zoom;
    const ease = (a: number, b: number) =>
      Math.abs(a - b) < 0.003
        ? b
        : T.MathUtils.lerp(a, b, 1 - Math.exp(-dt * 10));
    const newZoom = ease(this.currentZoom, zoom),
      tilt = ease(this.tilt, +this.build),
      offset = ease(this.offset, +this.menu);
    const changingAngle = this.tilt !== tilt || this.offset !== offset;
    const moving =
      this.currentZoom !== newZoom ||
      this.tilt !== tilt ||
      this.offset !== offset;
    if (moving) {
      this.currentZoom = newZoom;
      this.tilt = tilt;
      this.offset = offset;
      this.frameCamera();
    }
    this.city.focusCrew = this.focusCrew;
    this.exterior =
      this.menu ||
      (!this.opened && !this.build && this.wide && this.currentZoom < 0.74);
    if (
      this.city.update(
        dt,
        this.worldHour,
        this.exterior,
        this.opened || this.menu,
        b,
        this.menu,
      )
    ) {
      this.scenery.invalidate();
      this.dirty = true;
    }
    this.grid.visible = this.build;
    for (const [wi, w] of b.workers.entries()) {
      const a = this.actors.get(w.id);
      if (!a) continue;
      a.root.visible = wi === 0 || !this.focusCrew;
      if (wi > 0) a.root.scale.setScalar(b.workers.length >= 3 ? 0.61 : 0.72);
      a.root.position.set(w.x + (wi % 2) * 0.08, 0, w.z + (wi % 3) * 0.05);
      const next = w.task?.path?.[0];
      if (next && !this.opened)
        a.root.rotation.y = Math.atan2(next.x - w.x, next.z - w.z);
      const walking = w.task?.state === "Traveling",
        processing = w.task?.state === "Processing";
      for (let i = 0; i < 2; i++) {
        const f = a.root.getObjectByName("Foot" + i)!,
          arm = a.root.getObjectByName("Arm" + i)!;
        f.position.z = walking
          ? Math.sin(this.time * 14 + i * Math.PI) * 0.16
          : 0;
        arm.rotation.x = w.held.length
          ? -1.6
          : processing
            ? -1.1 + 0.35 * Math.sin(this.time * 17)
            : walking
              ? Math.sin(this.time * 14 + i * Math.PI) * 0.5
              : -0.17;
      }
      const key =
        w.held.join(",") +
        (w.task?.actions[w.task.index]?.effect === "deliver"
          ? "box"
          : w.activity === "Burned pizza"
            ? "burn"
            : "");
      if (a.key !== key) {
        clear(a.hand);
        a.key = key;
        if (key.endsWith("box")) carton(a.hand);
        else if (w.held.length === 1 && w.held[0] !== "Dough")
          food(a.hand, Object.keys(portionCosts).indexOf(w.held[0]), 0, 0, 0);
        else if (w.held.length)
          pizza(
            a.hand,
            w.held,
            key.endsWith("burn"),
            w.task?.kind === "finish",
          );
        batch(a.hand);
      }
    }
    for (const [id, entry] of this.products)
      if (!b.products.some((p) => p.id === id)) {
        clear(entry.root);
        entry.root.removeFromParent();
        this.products.delete(id);
      }
    for (const p of b.products) {
      if (
        !p.station ||
        [
          "waiting",
          "delivered",
          "discarded",
          "loading",
          "finishing",
          "packaged",
        ].includes(p.state)
      ) {
        const old = this.products.get(p.id);
        if (old) {
          clear(old.root);
          old.root.removeFromParent();
          this.products.delete(p.id);
        }
        continue;
      }
      const s = b.stations.find((s) => s.id === p.station)!;
      const slot = b.products
        .filter(
          (q) =>
            q.station === s.id && !["delivered", "discarded"].includes(q.state),
        )
        .findIndex((q) => q.id === p.id);
      let a = this.products.get(p.id);
      if (!a) {
        a = { root: group(this.dynamic, s.x, 1.08, s.z), key: "" };
        if (equipment(s).capacity > 1) {
          a.root.scale.setScalar(0.7);
          a.root.position.y += slot * 0.12;
        }
        this.products.set(p.id, a);
      }
      a.root.position.set(
        s.x,
        1.08 + (equipment(s).capacity > 1 ? slot * 0.12 : 0),
        s.z,
      );
      a.root.scale.setScalar(equipment(s).capacity > 1 ? 0.7 : 1);
      const k = p.parts.join(",") + p.state;
      if (a.key !== k) {
        clear(a.root);
        a.key = k;
        pizza(
          a.root,
          p.parts,
          !!p.burned || p.state === "burned",
          p.state === "cooked",
        );
        batch(a.root);
      }
    }
    this.overlay.traverse((o) => {
      if (o instanceof T.Line || o instanceof T.Mesh) {
        o.geometry.dispose();
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
        else o.material.dispose();
      }
    });
    this.overlay.clear();
    if (this.overlayMode === "Heatmap")
      for (const [key, n] of Object.entries(b.heat)) {
        const [x, z] = key.split(",").map(Number);
        const m = new T.Mesh(
          new T.PlaneGeometry(0.95, 0.95),
          new T.MeshBasicMaterial({
            color: 0xff6826,
            transparent: true,
            opacity: Math.min(0.8, n / 20),
            depthWrite: false,
          }),
        );
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, 0.04, z);
        this.overlay.add(m);
      }
    if (this.overlayMode === "Paths")
      for (const w of b.workers)
        if (w.task?.path?.length) {
          const pts = [w, ...w.task.path].map(
            (p) => new T.Vector3(p.x, 0.08, p.z),
          );
          this.overlay.add(
            new T.Line(
              new T.BufferGeometry().setFromPoints(pts),
              new T.LineBasicMaterial({ color: 0xffd64f }),
            ),
          );
        }
    if (this.mobile.matches && !changingAngle) {
      this.night.hidden = true;
      v.back.style.display = "none";
      this.street.visible = true;
      this.dynamic.visible = !this.exterior;
      this.scenery.draw(
        v.r,
        v.scene,
        this.camera,
        this.worldHour,
        this.touching || moving,
        [this.dynamic, this.grid, this.street, this.overlay, this.ghost],
        this.base,
        this.proxies,
      );
      return;
    }
    const cached = v.quality === 0 && !moving;
    v.r.shadowMap.enabled = v.quality > 0;
    this.street.visible = true;
    this.base.visible = true;
    this.dynamic.visible = !this.exterior;
    const clearColor = new T.Color();
    v.r.getClearColor(clearColor);
    this.night.hidden = !cached;
    this.night.style.opacity = String(
      T.MathUtils.smoothstep(this.worldHour, 17.55, 20.35),
    );
    v.back.style.display = cached ? "block" : "none";
    this.proxies.visible = false;
    if (cached && this.dirty) {
      const ratio = v.r.getPixelRatio();
      v.r.setPixelRatio(Math.min(1, ratio + 0.35));
      v.r.shadowMap.enabled = true;
      this.base.visible = true;
      this.street.visible = false;
      this.dynamic.visible =
        this.grid.visible =
        this.overlay.visible =
        this.ghost.visible =
          false;
      // Low composites two light bakes so the simulation never stalls to rebuild shadows at dusk.
      for (const [target, hour] of [
        [v.back, 11],
        [this.night, 21],
      ] as const) {
        this.city.update(
          0,
          hour,
          this.exterior,
          this.opened || this.menu,
          b,
          this.menu,
        );
        v.r.render(v.scene, this.camera);
        target.width = v.r.domElement.width;
        target.height = v.r.domElement.height;
        target.style.width = innerWidth + "px";
        target.style.height = gameHeight + "px";
        target.getContext("2d")!.drawImage(v.r.domElement, 0, 0);
      }
      this.city.update(
        0,
        this.worldHour,
        this.exterior,
        this.opened || this.menu,
        b,
        this.menu,
      );
      v.r.setPixelRatio(ratio);
      v.r.shadowMap.enabled = false;
      this.street.visible = false;
      this.dynamic.visible = this.overlay.visible = this.ghost.visible = true;
      this.grid.visible = this.build;
      this.dirty = false;
    }
    this.street.visible = true;
    this.dynamic.visible = !this.exterior;
    if (cached) v.r.setClearColor(0, 0);
    this.base.visible = !cached;
    this.proxies.visible = cached;
    v.r.render(v.scene, this.camera);
    if (cached) v.r.setClearColor(clearColor, 1);
    v.r.domElement.dataset.stats = JSON.stringify(v.r.info.render);
  }
}

const bakedGeometry = new WeakMap<T.BufferGeometry, T.BufferGeometry>();
const cheapChef = new T.MeshBasicMaterial({ vertexColors: true });

const aprons = new WeakMap<T.BufferGeometry, Map<number, T.BufferGeometry>>();
