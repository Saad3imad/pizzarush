import * as T from "three";
import { Kitchen, type Profile, type Station, stops, route } from "./kitchen";
import {
  bake,
  ball,
  box,
  free,
  group,
  pizza,
  room,
  station,
  street,
  wall,
} from "./models";
import { person, biscuit, carryingProps } from "./actors";
export type Point = { x: number; y: number };
export type Bounds = Point & { w: number; h: number };
export type Target = Bounds & { s: Station };
export type Mode = "title" | "plan" | "shift" | "results" | "opening";
export type Controls = {
  width: number;
  height: number;
  top: number;
  bottom: number;
  mode: Mode;
  modal: string;
  profile: Profile;
  game: Kitchen;
  debug: boolean;
};
const clamp = (x: number, l: number, h: number) => Math.max(l, Math.min(h, x));
const stations = Object.keys(stops) as Station[];
export class World {
  scene = new T.Scene();
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  city = street(this.scene);
  floor = room(this.scene);
  rear = wall(this.scene);
  chef: ReturnType<typeof person>;
  guest: ReturnType<typeof person>;
  helper: ReturnType<typeof person>;
  carried: ReturnType<typeof carryingProps>;
  cat = biscuit(this.scene);
  fixtures = {} as Record<Station, T.Group>;
  targets: Target[] = [];
  food: T.Group[] = [];
  plate: T.Group;
  carton: T.Group;
  lamps = new T.PointLight(0xff8c23, 4, 3.2);
  fire = group(this.scene);
  mark = group(this.scene);
  shutter = group(this.scene);
  renderer: T.WebGLRenderer;
  width = 0;
  height = 0;
  zoom = 1;
  yaw = 0;
  turn = 0;
  panX = 0;
  panY = 0;
  follow = false;
  scale = 50;
  age = 0;
  previous = "";
  look = "";
  guestNo = 0;
  arrival = 0;
  pose = 0;
  triangles = 0;
  calls = 0;
  constructor(
    public c: Controls,
    public gl: WebGL2RenderingContext,
    public native = false,
  ) {
    const canvas = native
      ? {
          width: gl.drawingBufferWidth,
          height: gl.drawingBufferHeight,
          style: {},
          addEventListener() {},
          removeEventListener() {},
          getContext: () => gl,
        }
      : gl.canvas;
    this.renderer = new T.WebGLRenderer({
      context: gl,
      canvas: canvas as HTMLCanvasElement,
      antialias: true,
      alpha: false,
    });
    this.scene.background = new T.Color(0xe4bb8a);
    const sun = new T.DirectionalLight(0xffe5bd, 2.04);
    sun.position.set(-4, 9, 5);
    const fill = new T.DirectionalLight(0xffd09a, 0.86);
    fill.position.set(4, 4, -3);
    this.scene.add(
      new T.HemisphereLight(0xfff6ee, 0xf1ae93, 1.79),
      sun,
      fill,
      this.lamps,
    );
    this.lamps.position.set(0, 1.82, -1.46);
    for (const s of stations) this.fixtures[s] = station(this.scene, s);
    for (let i = 0; i < 7; i++)
      ball(
        this.fire,
        i % 2 ? 0xffb121 : 0xffd133,
        (i - 3) * 0.154,
        0.22,
        0,
        0.114,
        0.201 + (i % 3) * 0.071,
        0.042,
        8,
      ).rotation.z = (i - 3) * 0.16;
    bake(this.fire);
    this.fire.position.set(0, 1.28, -1.126);
    this.chef = person(this.scene, c.profile);
    this.carried = carryingProps(this.chef.carry);
    this.plate = pizza(this.chef.carry, 8);
    this.carton = pizza(this.chef.carry, 10);
    this.look = this.styleKey();
    this.guest = person(
      this.scene,
      { ...c.profile, tone: 1, hair: 0, apron: 0 },
      true,
    );
    this.helper = person(this.scene, {
      ...c.profile,
      hat: 1,
      tone: 2,
      apron: 2,
    });
    this.helper.actor.scale.setScalar(0.76);
    for (const n of [2, 4, 6, 8]) this.food.push(pizza(this.scene, n));
    for (let i = 0; i < 3; i++) {
      const v = group(this.mark, 0, 0.05 * i, 0);
      for (const k of [-1, 1])
        box(
          v,
          i === 2 ? 0xffdf56 : 0x73411e,
          k * 0.117,
          0,
          0,
          0.324,
          0.107,
          0.102,
          0.034,
        ).rotation.z = k * 0.56;
    }
    bake(this.mark);
    for (let i = 0; i < 15; i++)
      box(
        this.shutter,
        i % 2 ? 0x21513a : 0x345f3d,
        0,
        0.15 + i * 0.285,
        3.92,
        6.67,
        0.29,
        0.18,
        0.034,
      );
    box(this.shutter, 0xf3a643, 0, 0.1, 3.92, 6.72, 0.18, 0.24, 0.033);
    bake(this.shutter);
    this.sync(0);
  }
  styleKey() {
    const p = this.c.profile;
    return [p.tone, p.apron, p.hair, p.hat].join("/");
  }
  project(x: number, y: number, z: number) {
    const v = new T.Vector3(x, y, z).project(this.cam);
    return {
      x: ((v.x + 1) * this.width) / 2,
      y: ((1 - v.y) * this.height) / 2,
    };
  }
  recenter() {
    this.zoom = 1;
    this.panX = this.panY = 0;
    this.follow = false;
  }
  rotate() {
    this.turn += Math.PI / 2;
    this.recenter();
  }
  drag(x: number, y: number) {
    this.follow = false;
    this.panX = clamp(this.panX + x, -this.scale * 3.1, this.scale * 3.1);
    this.panY = clamp(this.panY + y, -this.scale * 3.8, this.scale * 3.8);
  }
  pinch(ratio: number, x: number, y: number) {
    const z = clamp(this.zoom * ratio, 0.78, 2.1),
      r = z / this.zoom;
    this.zoom = z;
    this.drag(
      (x - this.width / 2 - this.panX) * (1 - r),
      (y - this.mid - this.panY) * (1 - r),
    );
  }
  mid = 0;
  sync(dt: number) {
    const {
      width,
      height,
      top,
      bottom,
      mode,
      modal,
      profile: p,
      game: g,
    } = this.c;
    if (!width || !height) return;
    if (width !== this.width || height !== this.height) {
      this.width = width;
      this.height = height;
      if (!this.native) {
        const dpr = Math.min(
          globalThis.devicePixelRatio || 1,
          2.5,
          Math.sqrt(1950000 / width / height),
        );
        this.renderer.setSize(
          Math.round(width * dpr),
          Math.round(height * dpr),
          false,
        );
      }
      this.recenter();
    }
    if (this.native)
      this.renderer.setViewport(
        0,
        0,
        this.gl.drawingBufferWidth,
        this.gl.drawingBufferHeight,
      );
    if (this.previous !== mode) {
      if (mode === "title" || mode === "shift" || mode === "plan") {
        this.recenter();
        this.turn = 0;
      }
      if (mode === "opening") this.pose = 1;
      this.previous = mode;
    }
    if (this.look !== this.styleKey()) {
      free(this.chef.actor);
      this.chef = person(this.scene, p);
      this.carried = carryingProps(this.chef.carry);
      this.plate = pizza(this.chef.carry, 8);
      this.carton = pizza(this.chef.carry, 10);
      this.look = this.styleKey();
    }
    const title = mode === "title";
    this.age += dt;
    const t = p.reduced ? 0 : this.age;
    this.pose =
      mode === "opening" && !p.reduced ? Math.max(0, this.pose - dt * 0.95) : 0;
    const anim = p.reduced ? 1 : 1 - Math.exp(-dt * 14);
    this.yaw += (this.turn - this.yaw) * anim;
    const angle =
      this.yaw + (title ? 0.066 * Math.sin(t * 0.39) : 0.3 * this.pose);
    this.rear.visible = Math.cos(angle) > 0.2;
    this.city.rotation.y = angle;
    const wide = width > height;
    const size = height - top - bottom;
    const preview =
      (modal === "Build" || modal === "Studio") && height > 600 && !wide;
    const portraitScale = Math.min(width / 6.95, size / (title ? 13.8 : 11.95));
    this.scale = preview
      ? Math.min(width / 7.2, size / 16.8)
      : (wide ? Math.min(height / 7.6, width / 12) : portraitScale) *
        this.zoom *
        (1 - this.pose * 0.28);
    this.mid =
      top +
      size *
        (preview
          ? 0.307
          : wide
            ? 0.52
            : title
              ? 0.54
              : mode === "plan"
                ? 0.492
                : 0.536) +
      this.pose * height * 0.14;
    const w = width / this.scale,
      h = height / this.scale;
    const lean = wide ? 0.91 : 0.72;
    this.cam.position.set(
      Math.sin(angle) * Math.cos(lean) * 25,
      Math.sin(lean) * 25,
      Math.cos(angle) * Math.cos(lean) * 25,
    );
    this.cam.lookAt(0, 0, 0);
    const dx = this.panX / this.scale,
      dy = (this.mid - height / 2 + this.panY) / this.scale;
    this.cam.left = -w / 2 - dx;
    this.cam.right = w / 2 - dx;
    this.cam.top = h / 2 + dy;
    this.cam.bottom = -h / 2 + dy;
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    if (this.follow && g.moving) {
      const pt = this.project(g.x, 1, g.z);
      if (Math.abs(width / 2 - pt.x) > width * 0.23)
        this.panX += clamp(width / 2 - pt.x, -6, 6) * anim;
      if (Math.abs(height / 2 - pt.y) > height * 0.19)
        this.panY += clamp(height / 2 - pt.y, -6, 6) * anim;
    }
    this.targets = [];
    for (const s of stations) {
      const [x, z] = p.layout[s];
      const object = this.fixtures[s];
      object.position.set(x, 0, z);
      const blink = g.flashTime > 0 && g.flashed === s && !p.reduced;
      object.scale.y = blink ? 1 + 0.052 * Math.sin(g.flashTime * 9.8) : 1;
      const oven = s === "Oven",
        pos = this.project(x, oven ? 1.6 : 1.22, z + (oven ? 1.04 : 0));
      const bw =
        (oven ? 2.92 : s === "Prep" ? 1.98 : s === "Serve" ? 1.38 : 1.59) *
        this.scale;
      const bh = (oven ? 2.23 : s === "Serve" ? 1.15 : 1.49) * this.scale;
      this.targets.push({
        s,
        ...pos,
        w: Math.max(44, bw),
        h: Math.max(44, bh),
      });
    }
    const spirit = g.oven;
    this.shutter.visible = this.pose > 0.01;
    this.shutter.position.y = 0.13 + 6.4 * (1 - this.pose);
    this.fire.scale.y = (spirit ? 1.14 : 0.63) + 0.12 * Math.sin(t * 8);
    this.lamps.intensity = (spirit ? 1.05 : 0.49) + 0.16 * Math.sin(t * 8);
    this.food.forEach((m, i) => {
      const a = g.board?.secondPortion ? 6 : g.board?.step || 0;
      m.visible =
        i === 3
          ? !!spirit || title || mode === "plan"
          : a >= 2 && Math.floor(a / 2) - 1 === i;
      if (i < 3) {
        const placement = g.queue[0]?.step === i * 2 + 1 && g.work > 0;
        const ratio = placement ? Math.max(0.08, g.work / g.duration) : 1;
        if (placement) m.visible = true;
        m.scale.set(ratio, 1, ratio);
      }
      if (i === 3) {
        m.position.set(0, 1.314, -0.966);
        m.scale.setScalar(0.87);
      } else m.position.set(p.layout.Prep[0], 1.259, p.layout.Prep[1]);
    });
    const chef = this.chef;
    const walking = g.moving && mode === "shift",
      work = g.work ? Math.sin((g.work / g.duration) * Math.PI) : 0;
    const studio = modal === "Studio";
    chef.actor.position.set(
      studio ? 0 : mode === "shift" ? g.x : -0.85,
      0.135,
      studio ? -0.35 : g.z,
    );
    chef.actor.rotation.y = studio ? t * 0.87 : g.angle;
    chef.actor.scale.setScalar(studio ? 1.74 : 1.08);
    chef.move(g.stride, walking, t, work, g.hand !== "Empty");
    this.carried.dough.visible = g.hand === "Dough";
    this.carried.sauce.visible = g.hand === "Sauce";
    this.carried.cheese.visible = g.hand === "Cheese";
    this.plate.visible = g.hand.endsWith("pizza") && g.hand !== "Boxed pizza";
    this.carton.visible = g.hand === "Boxed pizza";
    const id = mode === "shift" ? g.orders[0]?.id || 0 : 0;
    if (this.guestNo !== id) {
      if (id) {
        free(this.guest.actor);
        this.guest = person(
          this.scene,
          { ...p, apron: (id - 1) % 4, hair: (id - 1) % 4, tone: id % 4 },
          true,
        );
        this.guest.actor.scale.setScalar([1, 0.91, 1.04, 0.96][(id - 1) % 4]);
      }
      this.guestNo = id;
      this.arrival = this.age;
    }
    const f = p.reduced ? 1 : Math.min(1, (this.age - this.arrival) / 1.54);
    this.guest.actor.visible = mode === "shift" && !!id;
    this.guest.actor.position.set(
      -0.883 - (1 - f) * 2.8,
      0.016,
      4.995 + (1 - f) * 2.22,
    );
    this.guest.actor.rotation.y = Math.PI - 0.37 - (1 - f) * 0.68;
    this.guest.move(t * 12, f < 1, t, 0, false);
    this.helper.actor.visible = p.helper && g.refill > 0 && mode === "shift";
    this.helper.actor.position.set(
      -1.53,
      0.14,
      0.58 + 0.28 * Math.cos(t * 1.9),
    );
    this.helper.actor.rotation.y = -1.42;
    this.helper.move(t * 6, false, t, g.refill > 0 ? 0.7 : 0, false);
    const b = this.cat;
    b.cat.position.set(2.28, 0.14, 3.44);
    b.head.rotation.z = -0.27 + 0.035 * Math.sin(t * 3) + g.cat * 0.25;
    b.tail.rotation.y = 0.27 * Math.sin(t * 1.5) + g.cat * 0.4;
    b.head.position.y = 0.5 + 0.025 * Math.sin(t * 3) + g.cat * 0.08;
    const target = g.choose(),
      hint = target ? route[target.step] : undefined;
    this.mark.visible =
      hint !== "Oven" &&
      !!hint &&
      mode === "shift" &&
      p.teach &&
      !g.queue.length &&
      !modal;
    if (hint) {
      const [x, z] = p.layout[hint];
      this.mark.position.set(
        x,
        (hint === "Oven" ? 2.95 : hint === "Box" ? 2.15 : 2.12) +
          0.045 * Math.sin(t * 4),
        z,
      );
      this.mark.quaternion.copy(this.cam.quaternion);
    }
  }
  pick(x: number, y: number) {
    let best = Infinity,
      result: Station | undefined;
    for (const a of this.targets) {
      const [cx, cz] = this.c.profile.layout[a.s],
        f = this.project(cx, 0.22, cz);
      const px = x - a.x,
        py = y - a.y;
      const hand = a.s === "Serve";
      if (
        a.s === "Oven" &&
        Math.abs(px) < a.w * 0.46 &&
        py < 0 &&
        py > -a.h * 1.3
      )
        return a.s;
      const score = Math.min(
        Math.hypot(px / a.w, py / a.h),
        Math.hypot((x - f.x) / a.w, (y - f.y) / (a.h * 0.79)) + 0.13,
      );
      if (
        score < best &&
        (score < 0.644 || (Math.abs(px) < a.w / 2 && Math.abs(py) < a.h / 2))
      ) {
        best = score;
        result = a.s;
      }
      if (hand && Math.abs(px) < 21 && Math.abs(py) < 21) return a.s;
    }
    return result;
  }
  draw() {
    this.renderer.render(this.scene, this.cam);
    this.calls = this.renderer.info.render.calls;
    this.triangles = this.renderer.info.render.triangles;
  }
  dispose() {
    free(this.scene);
    this.renderer.dispose();
  }
}
