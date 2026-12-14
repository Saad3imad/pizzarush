import { gameHeight } from "./pwa";
import type { loadChef } from "./rig";
import * as T from "three";
import {
  group,
  box,
  ball,
  disk,
  room,
  station,
  food,
  pizza,
  carton,
  batch,
  clear,
  wood,
  gold,
  cream,
} from "./art";
import { Game, ingredients, Station } from "./game";
const probe = document.createElement("canvas").getContext("webgl2");
const info = probe?.getExtension("WEBGL_debug_renderer_info");
export const software =
  !!info &&
  /swiftshader|llvmpipe|software/i.test(
    probe!.getParameter(info.UNMASKED_RENDERER_WEBGL),
  );
probe?.getExtension("WEBGL_lose_context")?.loseContext();
export class View {
  r = new T.WebGLRenderer({ alpha: true, antialias: !software });
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  stage = group(this.scene);
  decor = group(this.stage);
  actor = group(this.stage);
  sun = new T.DirectionalLight(0xffeed5, 2.12);
  items = new Map<Station, { extra: T.Group; key: string; fx: T.Mesh[] }>();
  light = new T.PointLight(0xff7b1a, 4, 3);
  halo = group(this.stage);
  menu = true;
  hand = "";
  quality = 1;
  ratio = 1;
  g = new Game();
  t = 0;
  intro = 0;
  back = document.createElement("canvas");
  dynamic = group(this.stage);
  occlusion = group(this.stage);
  dirty = true;
  shadow = new T.Mesh(
    new T.CircleGeometry(0.46, 24),
    new T.MeshBasicMaterial({
      color: 0x311910,
      opacity: 0.29,
      transparent: true,
    }),
  );
  constructor(public model: Awaited<ReturnType<typeof loadChef>>) {
    this.actor.add(model.scene);
    this.shadow.rotation.x = -Math.PI / 2;
    this.stage.add(this.shadow);
    this.back.style.pointerEvents = "none";
    this.r.shadowMap.type = T.PCFSoftShadowMap;
    this.scene.add(
      new T.HemisphereLight(0xfff9ee, 0xffd0c1, 1.86),
      this.sun,
      this.light,
    );
    this.sun.position.set(1, 10, 7);
    this.sun.target.position.set(4, 0, 2);
    this.scene.add(this.sun.target);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, {
      left: -7,
      right: 7,
      top: 6,
      bottom: -6,
      near: 0.5,
      far: 24,
    });
    this.sun.shadow.normalBias = 0.014;
    this.sun.shadow.bias = -0.0002;
    this.light.position.set(1.22, 1.51, 1.65);
    const rim = new T.DirectionalLight(0xffcf91, 1.2);
    rim.position.set(3, 4, -5);
    this.scene.add(rim);
    document.body.prepend(this.back, this.r.domElement);
    for (let i of [-1, 1]) {
      box(this.halo, gold, i * 0.507, 0.047, 0, 0.068, 0.084, 1.05);
      box(this.halo, gold, 0, 0.047, i * 0.507, 1.05, 0.084, 0.068);
    }
    this.halo.visible = false;
    window.addEventListener("resize", () => this.resize());
  }
  load(g: Game, menu = false) {
    this.menu = menu;
    this.g = g;
    this.intro = 0;
    this.hand = "";
    clear(this.model.hand);
    clear(this.decor);
    clear(this.dynamic);
    clear(this.occlusion);
    this.items.clear();
    room(this.decor, menu);
    this.light.visible = menu;
    if (menu) {
      const tray = this.model.hand;
      disk(tray, wood, 0, 0, 0, 0.587, 0.073);
      const pie = group(tray, 0, 0.037, 0);
      pie.scale.setScalar(1.23);
      pizza(pie, ingredients.slice(0, 4), false, true);
      batch(tray);
    } else {
      for (let s of g.stations) {
        let base = group(this.decor, s.x, 0, s.z),
          extra = group(this.dynamic, s.x, 0, s.z);
        station(base, s.name);
        box(this.occlusion, wood, s.x, 0.46, s.z, 0.94, 0.91, 0.94, 0);
        const fx = s.name.startsWith("Oven")
          ? [0, 1, 2].map(() => ball(this.dynamic, cream, 0, 0, 0, 0.07))
          : [];
        this.items.set(s, { extra, key: "", fx });
      }
    }
    batch(this.decor);
    batch(this.occlusion);
    if (!menu) {
      (this.occlusion.children[0] as T.Mesh).material = depth;
      this.occlusion.renderOrder = -2;
    }
    this.resize();
  }
  readonly mobile = matchMedia("(pointer:coarse), (max-width:900px)");
  get mobileResolution() {
    // Budget the drawing buffer separately from the CSS size on Retina screens.
    return Math.min(
      devicePixelRatio,
      2.5,
      Math.sqrt(1800000 / (innerWidth * gameHeight)),
      Math.max(1.25, this.ratio * 2),
    );
  }
  resize() {
    const w = innerWidth,
      h = gameHeight,
      aspect = w / h,
      menu = this.menu,
      mobile = aspect < 1;
    this.dirty = true;
    const resolution = this.mobile.matches
      ? this.mobileResolution
      : this.menu
        ? Math.max(1, this.ratio)
        : this.ratio;
    if (this.r.getPixelRatio() !== resolution) this.r.setPixelRatio(resolution);
    this.r.setSize(w, h);
    this.r.shadowMap.enabled = this.quality > 0;
    const size = this.quality === 2 ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
      this.sun.shadow.mapSize.set(size, size);
    }
    const height = menu
      ? mobile
        ? Math.max(16, 12 / aspect)
        : Math.max(10.35, 19.4 / aspect)
      : Math.max(10.65, 11.6 / aspect);
    const cam = this.camera;
    cam.left = (-height * aspect) / 2;
    cam.right = -cam.left;
    cam.top = height / 2;
    cam.bottom = -cam.top;
    const target = new T.Vector3(4, 1.05, 2.5);
    cam.position
      .copy(target)
      .add(menu ? new T.Vector3(6.8, 8, 14) : new T.Vector3(1.65, 15, 11));
    cam.lookAt(target);
    cam.translateX(menu ? (mobile ? 0 : -height * aspect * 0.191) : 0);
    cam.translateY(menu ? (mobile ? -height * 0.187 : 0) : height * 0.046);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  project(x: number, y: number, z: number) {
    let p = new T.Vector3(x, y, z).project(this.camera);
    return [((p.x + 1) * innerWidth) / 2, ((1 - p.y) * gameHeight) / 2];
  }
  render(dt: number) {
    const { menu, g, actor, model: m } = this;
    this.t += dt;
    let t = this.t;
    const walk = !menu && g.walking,
      carry = menu || !!g.held,
      work = !menu && !walk && g.queue.length > 0;
    this.intro = Math.min(1, this.intro + dt * 2.3);
    this.camera.zoom =
      this.quality === 0 ? 1 : 1 - 0.057 * (1 - this.intro) ** 3;
    this.camera.updateProjectionMatrix();
    actor.position.set(menu ? 4.43 : g.pos.x, 0, menu ? 3.06 : g.pos.z);
    actor.scale.setScalar(menu ? 1.77 : 0.81);
    actor.rotation.y = menu ? 0.32 + 0.116 * Math.sin(t * 1.4) : g.angle;
    const bob = walk
      ? 0.057 * Math.abs(Math.sin(t * 15))
      : 0.015 * Math.sin(t * 3);
    m.body.position.y = bob;
    m.body.rotation.x = menu
      ? -0.13
      : work
        ? 0.19 * Math.sin((Math.PI * g.busy) / g.duration)
        : 0;
    m.feet.forEach((f, i) => {
      let swing = (i ? 1 : -1) * Math.sin(t * 15);
      f.position.z = walk ? swing * 0.16 : 0;
      f.position.y = 0.106 + (walk ? Math.max(0, swing) * 0.139 : 0);
      m.arms[i].rotation.x = work
        ? -1.3 + 0.53 * Math.sin(t * 26)
        : carry
          ? -1.64
          : walk
            ? swing * 0.69
            : -0.17;
      m.arms[i].position.y = 0.598 + bob;
      if (menu && i === 1) m.arms[i].rotation.x = -0.48;
    });
    m.hand.position.set(
      menu ? -0.67 : 0,
      (menu ? 0.53 : 0.643) + bob,
      menu ? 0.41 : 0.578,
    );
    m.hand.rotation.x = menu ? 0.19 : 0;
    this.light.intensity = 4 + Math.sin(t * 9);
    this.halo.visible = !menu && !!g.queue.length;
    if (this.halo.visible) {
      let s = g.queue[0].s;
      this.halo.position.set(s.x, 0, s.z);
    }
    if (!menu) {
      const h = g.held,
        key = JSON.stringify(h) || "";
      if (key !== this.hand) {
        clear(m.hand);
        this.hand = key;
        if (typeof h === "string")
          food(m.hand, ingredients.indexOf(h), 0, 0, 0);
        else if (h) {
          if (h.state === "boxed") carton(m.hand);
          else
            pizza(m.hand, h.parts, h.state === "burned", h.state === "ready");
        }
        batch(m.hand);
      }
      for (const [s, o] of this.items) {
        const p = s.p,
          k = JSON.stringify(p) || "";
        if (s.name === "PizzaFlow") {
          if (o.key !== String(g.stock)) {
            clear(o.extra);
            o.key = String(g.stock);
            for (let j = 0; j < g.stock; j++)
              pizza(
                group(o.extra, 0, 1.22 + j * 0.12, 0),
                ingredients.slice(0, 3),
              );
            batch(o.extra);
          }
          continue;
        }
        const current = work && s === g.queue[0]?.s;
        if (current && ingredients.includes(s.name) && !g.held) {
          clear(o.extra);
          const b = group(o.extra, 0, 1.24, 0);
          food(b, ingredients.indexOf(s.name), 0, 0, 0);
          o.key = "pick";
          const f = 1 - g.busy / g.duration;
          b.position.set(
            (g.pos.x - s.x) * f,
            1.23 + 0.34 * Math.sin(f * Math.PI) - 0.5 * f,
            (g.pos.z - s.z) * f,
          );
          continue;
        }
        if (
          current &&
          s.name === "Box" &&
          typeof g.held === "object" &&
          g.held.state === "ready"
        ) {
          clear(o.extra);
          o.key = "box";
          const lid = group(o.extra, 0, 1.57, -0.41);
          lid.rotation.x = (-1.51 * g.busy) / g.duration;
          box(lid, cream, 0, 0, 0.41, 0.85, 0.048, 0.82);
          continue;
        }
        if (k !== o.key) {
          clear(o.extra);
          o.key = k;
          if (p) {
            const oven = s.name.startsWith("Oven");
            if (oven)
              box(
                o.extra,
                p.state === "burned" ? 0x372729 : 0xff6518,
                0,
                0.57,
                0.563,
                0.7,
                0.27,
                0.03,
              );
            pizza(
              group(o.extra, 0, oven ? 1.102 : 1.029, 0),
              p.parts,
              p.state === "burned",
              p.state !== "raw" && p.state !== "baking",
            );
            batch(o.extra);
          }
        }
        o.fx.forEach((b, j) => {
          b.visible = !!p;
          if (!p) return;
          let f = (t + j / 3) % 1;
          b.position.set(
            s.x + 0.2 * Math.sin(t * 4 + j),
            1.24 + f * 0.74,
            s.z - 0.21,
          );
          b.scale.setScalar((1 - f) * 0.108);
          b.material = p.state === "burned" ? smoke : steam;
        });
      }
    }
    const cached = this.quality === 0;
    this.back.style.display = cached ? "block" : "none";
    this.occlusion.visible = false;
    this.shadow.position.copy(actor.position);
    this.shadow.position.y = 0.012;
    this.shadow.scale.setScalar(actor.scale.x);
    this.shadow.visible = false;
    if (cached && this.dirty) {
      const scale = this.r.getPixelRatio();
      this.r.setPixelRatio(Math.max(1.35, scale));
      this.r.shadowMap.enabled = true;
      this.back.width = this.r.domElement.width;
      this.back.height = this.r.domElement.height;
      this.back.style.width = innerWidth + "px";
      this.back.style.height = gameHeight + "px";
      this.decor.visible = true;
      actor.visible = this.dynamic.visible = this.halo.visible = false;
      this.r.render(this.scene, this.camera);
      this.back.getContext("2d")!.drawImage(this.r.domElement, 0, 0);
      this.r.shadowMap.enabled = false;
      this.r.setPixelRatio(scale);
      this.dirty = false;
      actor.visible = this.dynamic.visible = true;
    }
    this.decor.visible = !cached;
    this.occlusion.visible = cached;
    this.shadow.visible = cached;
    this.r.render(this.scene, this.camera);
  }
}
const steam = new T.MeshBasicMaterial({
    color: 0xfff8cf,
    transparent: true,
    opacity: 0.57,
  }),
  smoke = new T.MeshBasicMaterial({ color: 0x41352c });

const depth = new T.MeshBasicMaterial({ colorWrite: false });
depth.transparent = false;
