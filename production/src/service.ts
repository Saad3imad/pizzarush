import {
  Kitchen,
  fresh,
  type Cue,
  type Profile,
  type Station,
  price,
  route,
} from "./kitchen";
import { World, type Controls, type Mode } from "./world";
import { Gesture } from "./gesture";
import { native, play, silence, store } from "./device";
const key = "dough.production.basil.v1";
export class Service {
  c: Controls = {
    width: 0,
    height: 0,
    top: 0,
    bottom: 0,
    mode: "title",
    modal: "",
    profile: fresh(),
    game: new Kitchen(fresh()),
    debug: false,
  };
  world?: World;
  frame = 0;
  last = 0;
  acc = 0;
  stamp = "";
  start = 0;
  clock = 0;
  readySave = false;
  failed = false;
  saveError = "";
  career = false;
  camera = false;
  toast = "";
  expires = 0;
  undoBuild?: Profile;
  original?: Profile;
  practice = false;
  hidden = false;
  protect = false;
  gesture = new Gesture(
    () => this.world,
    (s) => this.tap(s),
  );
  constructor(public refresh: () => void) {}
  get p() {
    return this.c.profile;
  }
  get g() {
    return this.c.game;
  }
  get mode() {
    return this.c.mode;
  }
  get modal() {
    return this.c.modal;
  }
  sound = (s: Cue) => {
    if (!this.p.quiet && !this.hidden) play(s);
  };
  async load() {
    try {
      const raw = await store.getItem(key);
      if (raw) {
        const p = JSON.parse(raw);
        if (p.v !== 1 || !p.layout || !p.day || !Number.isFinite(p.cash))
          throw Error("save");
        this.c.profile = { ...fresh(), ...p };
        this.career = true;
      }
    } catch {
      this.saveError =
        "Save unavailable. Playing as a guest protects existing data.";
      this.protect = true;
    }
    this.readySave = true;
    this.refresh();
  }
  save() {
    if (this.protect) return;
    this.saveError = "";
    this.career = true;
    void store.setItem(key, JSON.stringify(this.p)).catch(() => {
      this.saveError = "Could not save. Keep this window open and retry.";
      this.refresh();
    });
  }
  fail = () => {
    this.failed = true;
    this.refresh();
  };
  attach = (gl: WebGL2RenderingContext, present: () => void) => {
    this.stop();
    this.stamp = "";
    try {
      this.world = new World(this.c, gl, native);
      this.failed = false;
      const loop = (now: number) => {
        const dt = this.last
          ? Math.min(0.15, Math.max(0, (now - this.last) / 1000))
          : 0;
        this.last = now;
        if (!this.hidden && (native || !gl.isContextLost())) {
          this.clock += dt;
          if (
            this.mode === "opening" &&
            this.clock - this.start > (this.p.reduced ? 0.12 : 1.1)
          )
            this.go("plan");
          if (this.mode === "shift" && !this.modal) {
            this.acc += dt;
            while (this.acc >= 1 / 60 && !this.g.done) {
              this.g.tick(1 / 60);
              this.acc -= 1 / 60;
            }
            if (this.g.done) this.results();
          }
          if (this.clock > this.expires) this.toast = "";
          this.world!.sync(dt);
          this.world!.draw();
          present();
          const g = this.g,
            w = this.world!,
            stamp = [
              this.mode,
              this.modal,
              this.toast,
              Math.ceil(g.remaining),
              g.selected,
              g.orders.length,
              g.queue.length,
              g.hand,
              Math.ceil(g.readyIn),
              g.until > g.time ? g.message : "",
              g.stock,
              !!g.refill,
              w.yaw.toFixed(2),
              w.panX.toFixed(0),
              w.panY.toFixed(0),
              w.scale.toFixed(1),
              this.c.debug && Math.floor(now / 250),
            ].join("/");
          if (this.stamp !== stamp) {
            this.stamp = stamp;
            this.refresh();
          }
        }
        this.frame = requestAnimationFrame(loop);
      };
      this.frame = requestAnimationFrame(loop);
    } catch (e) {
      console.error(e);
      this.fail();
    }
  };
  stop() {
    cancelAnimationFrame(this.frame);
    this.world?.dispose();
    this.world = undefined;
    this.last = 0;
  }
  background(hide: boolean) {
    this.hidden = hide;
    this.last = 0;
    this.gesture.change([], undefined, true);
    if (hide) {
      silence();
      if (this.mode === "shift" && !this.modal) this.sheet("Pause");
    } else if (this.mode !== "title" && !this.modal) this.sound("music");
  }
  note(s: string) {
    this.toast = s;
    this.expires = this.clock + 2.2;
    this.refresh();
  }
  go(mode: Mode) {
    if (mode === "title") {
      this.c.game = new Kitchen(this.p, this.sound);
      silence();
    }
    this.c.mode = mode;
    this.c.modal = "";
    this.camera = false;
    this.start = this.clock;
    this.toast = "";
    this.refresh();
  }
  sheet(name: string) {
    this.camera = false;
    this.c.modal = name;
    this.gesture.change([], undefined, true);
    if (name === "Pause") silence();
    if (name === "Studio" || name === "Welcome" || name === "Build")
      this.original = this.p;
    if (name === "Build") this.undoBuild = undefined;
    this.refresh();
  }
  close() {
    if (this.original) {
      this.c.profile = this.original;
      this.original = undefined;
    }
    if (this.mode === "shift") this.sound("music");
    this.sheet("");
  }
  patch(data: Partial<Profile>) {
    this.c.profile = { ...this.p, ...data };
    if (data.quiet === true) silence();
    if (data.quiet === false) this.sound("music");
    this.refresh();
  }
  commit() {
    this.original = undefined;
    this.save();
    this.close();
  }
  enter() {
    this.sound("music");
    if (!this.career) this.sheet("Welcome");
    else this.go("opening");
  }
  open() {
    this.original = undefined;
    this.save();
    this.go("opening");
  }
  begin(practice = false) {
    this.practice = practice;
    this.acc = 0;
    this.c.game = new Kitchen(this.p, this.sound);
    this.sound("music");
    this.sound("bell");
    this.go("shift");
  }
  tap(s: Station | "Cat") {
    if (this.modal) return;
    if (s === "Cat") {
      this.g.pet();
      if (this.mode === "plan") this.note("Biscuit found the warmest tile.");
      return;
    }
    if (this.mode === "shift") {
      this.g.tap(s);
      this.refresh();
    }
    if (this.mode === "plan") this.sheet(s === "Oven" ? "Build" : "Kitchen");
  }
  results() {
    this.g.finish();
    this.go("results");
    this.sound("sale");
  }
  collect() {
    if (!this.practice) {
      this.c.profile = {
        ...this.g.settle(),
        quiet: this.p.quiet,
        teach: this.p.teach,
      };
      this.save();
    }
    this.c.game = new Kitchen(this.p, this.sound);
    this.go("plan");
  }
  buy(item: "shoes" | "oven" | "helper") {
    const p = this.p,
      fee = item === "helper" ? 36 : price(p[item]);
    if (p.cash < fee || (item === "helper" ? p.helper : p[item] >= 2)) return;
    this.undoBuild = p;
    this.patch({
      cash: p.cash - fee,
      [item]: item === "helper" ? true : p[item] + 1,
    });
    this.save();
  }
  swap(a: Station, b: Station) {
    const l = this.p.layout;
    this.undoBuild = this.p;
    this.patch({ layout: { ...l, [a]: l[b], [b]: l[a] } });
  }
  toggleCamera() {
    this.camera = !this.camera;
    this.refresh();
  }
  debug() {
    this.c.debug = !this.c.debug;
    this.close();
  }
  follow() {
    if (this.world) this.world.follow = !this.world.follow;
    this.refresh();
  }
  cycle() {
    const g = this.g;
    if (g.orders.length > 1) {
      g.selected =
        g.orders[(g.orders.indexOf(g.active) + 1) % g.orders.length].id;
      this.refresh();
    }
  }
  setCenter() {
    if (this.world) {
      this.world.recenter();
      this.world.turn = 0;
    }
  }
  retry() {
    this.failed = false;
  }
  purchase(item: "oven" | "shoes") {
    this.buy(item);
    this.original = this.p;
  }
  revert() {
    if (this.undoBuild) {
      this.c.profile = this.undoBuild;
      this.undoBuild = undefined;
      this.original = this.p;
      this.save();
      this.refresh();
    }
  }
  get cue() {
    const o = this.g.choose();
    return o ? route[o.step] : undefined;
  }
}
