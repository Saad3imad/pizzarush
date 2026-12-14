import { gameHeight } from "../pwa";
import { page, operate, enroll } from "./club";
import { level, events, districts } from "./district";
import { musicScene } from "../sound";
import { bindTouchCamera } from "./touch-camera";
import { trials, trial } from "./classroom";
import { clock, profiles, defaultCurve } from "./demand";
import { EquipmentThumbnails, equipmentInfo } from "./equipment-info";
import { View } from "../view";
import { CookingView } from "./view";
import { Campaign, price, cookingSaves, persist } from "./campaign";
import {
  CookingSession,
  assistantCosts,
  assistantTypes,
  AssistantType,
  Layout,
  ShiftResult,
} from "./session";
import { catalog, equipment, portionCosts } from "../sim/catalog";
import { clone, footprint } from "../sim/world";
import { symbol, icon } from "../ui";
import { sound, unlock } from "../sound";
const esc = (s: unknown) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const cash = (n: number) => "$" + n.toFixed(2);
const button = (action: string, label: string, extra = "") =>
  `<button data-action="${action}" ${extra}>${label}</button>`;
export class Interactive {
  thumbnails = new EquipmentThumbnails();
  inspectedType = "oven";
  c!: Campaign;
  visual: CookingView;
  root = document.createElement("section");
  phase: "plan" | "play" | "result" = "plan";
  tab = "";
  acc = 0;
  lastHUD = 0;
  selected = "";
  hover = "";
  comparison = new Set<string>();
  placement?: {
    type: string;
    id?: string;
    x: number;
    z: number;
    rotation: number;
  };
  count = 0;
  oldState = "";
  message = "";
  initialConfig?: ReturnType<Campaign["snapshot"]>;
  constructor(
    v: View,
    public back: () => void,
  ) {
    this.visual = new CookingView(v);
    this.root.oninput = (e) => {
      const x = e.target as HTMLInputElement;
      if (x.id === "lighting") this.visual.view.previewHour = +x.value;
    };
    let startY = 0;
    this.root.addEventListener(
      "touchstart",
      (e) => {
        startY = (e.target as Element).closest(".panel-heading")
          ? e.touches[0].clientY
          : 0;
      },
      { passive: true },
    );
    this.root.addEventListener(
      "touchend",
      (e) => {
        if (startY && e.changedTouches[0].clientY - startY > 60)
          this.panelEl
            .querySelector<HTMLButtonElement>("[data-action=dismiss]")
            ?.click();
        startY = 0;
      },
      { passive: true },
    );
    this.root.id = "cooking";
    this.root.hidden = true;
    document.body.append(this.root);
    const camera = this.visual.view;
    let drag: { x: number; y: number } | undefined,
      dragged = false;
    this.root.onwheel = (e) => {
      if ((e.target as Element).closest("aside,nav,#cook-tickets")) return;
      e.preventDefault();
      camera.wide = false;
      camera.zoom = Math.max(
        0.54,
        Math.min(1.8, camera.zoom * Math.exp(-e.deltaY * 0.001)),
      );
    };
    bindTouchCamera(this.root, camera);
    // A fast drag can suppress the next synthetic click on touch browsers.
    this.root.addEventListener(
      "touchend",
      (e) => {
        const button = (e.target as Element).closest<HTMLButtonElement>(
          ".cook-camera button",
        );
        if (!button || !e.cancelable || e.touches.length) return;
        const t = e.changedTouches[0];
        e.preventDefault();
        if (button.contains(document.elementFromPoint(t.clientX, t.clientY)))
          button.click();
      },
      { passive: false },
    );
    this.root.onpointerdown = (e) => {
      dragged = false;
      if (e.pointerType === "touch") return;
      if (
        !(e.target as Element).closest(
          "button,aside,header,nav,.cook-camera,#cook-tickets,.quick,.place-tools,#cook-held",
        ) &&
        !this.placement
      )
        drag = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("pointerup", () => (drag = undefined));
    window.addEventListener("blur", () => (drag = undefined));
    this.root.onclick = (e) => {
      if (!dragged) this.click(e);
      dragged = false;
    };
    this.root.oncontextmenu = (e) => {
      if (camera.mobile.matches) {
        e.preventDefault();
        return;
      }
      if (
        !(e.target as Element).closest("aside,header,nav,.cook-camera") &&
        !camera.exterior
      ) {
        const hit = camera.stationAt(e.clientX, e.clientY);
        if (hit) {
          e.preventDefault();
          this.selected = hit.id;
          this.panel("Station");
          return;
        }
      }
      const target = (e.target as Element).closest<HTMLElement>(
        "[data-station]",
      );
      if (target) {
        e.preventDefault();
        this.selected = target.dataset.station!;
        this.panel("Station");
      }
    };
    this.root.onchange = (e) => void this.change(e);
    this.root.onpointermove = (e) => {
      if (e.pointerType === "touch") return;
      if (drag && e.buttons) {
        const dx = e.clientX - drag.x,
          dy = e.clientY - drag.y;
        if (dragged || Math.hypot(dx, dy) > 5) {
          dragged = true;
          const scale = (camera.camera.top * 2) / gameHeight;
          camera.panX -= (dx * 0.9 + dy * 0.55) * scale;
          camera.panZ -= (dy - dx * 0.46) * scale;
          camera.frameCamera();
          drag = { x: e.clientX, y: e.clientY };
          return;
        }
      }

      if (!this.placement) {
        const ignored = (e.target as Element).closest(
          "aside,header,nav,.cook-camera",
        );
        const f =
          ignored || camera.exterior
            ? undefined
            : this.visual.view.stationAt(e.clientX, e.clientY);
        const polygon = this.root.querySelector<SVGPolygonElement>(
          "#cook-hover polygon",
        );
        if (polygon) {
          if (f) {
            const size = footprint(f);
            polygon.setAttribute(
              "points",
              [
                [f.x - 0.5, f.z - 0.5],
                [f.x + size.w - 0.5, f.z - 0.5],
                [f.x + size.w - 0.5, f.z + size.d - 0.5],
                [f.x - 0.5, f.z + size.d - 0.5],
              ]
                .map(([x, z]) => {
                  const p = this.visual.view.project(x, 0.03, z);
                  return p.x + "," + p.y;
                })
                .join(" "),
            );
          } else polygon.setAttribute("points", "");
        }
        this.hover = f?.id ?? "";
        this.showTarget();
        this.root.querySelector(".hovered")?.classList.remove("hovered");
        if (f)
          this.root.querySelector("#cook-" + f.id)?.classList.add("hovered");
        this.root.style.cursor = f ? "pointer" : "";
        return;
      }
      if ((e.target as Element).closest("aside,header,nav")) return;
      const p = this.visual.view.tile(e.clientX, e.clientY);
      if (p) {
        Object.assign(this.placement, p);
        this.preview();
      }
    };
    window.addEventListener("keydown", (e) => {
      if (this.root.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        if (this.placement) {
          this.placement = undefined;
          this.visual.view.clearPreview();
          this.notice("Placement cancelled");
        } else if (this.phase === "play") {
          this.pause();
        } else this.closePanel();
      }
      if (e.key.toLowerCase() === "r" && this.placement) {
        this.placement.rotation = (this.placement.rotation + 90) % 360;
        this.preview();
      }
      if (
        this.phase === "play" &&
        !this.session.paused &&
        this.count <= 0 &&
        !["INPUT", "SELECT", "TEXTAREA"].includes(
          (e.target as Element)?.tagName,
        )
      ) {
        if (!e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) {
          if (e.key.toLowerCase() === "f") {
            this.session.restock();
            this.hud();
            return;
          }
          if (e.key.toLowerCase() === "h") {
            this.visual.view.focusCrew = !this.visual.view.focusCrew;
            this.hud();
            return;
          }
        }
        const delta: Record<string, [number, number]> = {
          w: [0, -1],
          ArrowUp: [0, -1],
          s: [0, 1],
          ArrowDown: [0, 1],
          a: [-1, 0],
          ArrowLeft: [-1, 0],
          d: [1, 0],
          ArrowRight: [1, 0],
        };
        const dir = delta[e.key];
        if (dir) {
          e.preventDefault();
          this.session.move(
            Math.round(this.session.player.pos.x) + dir[0],
            Math.round(this.session.player.pos.z) + dir[1],
          );
        }
      }
      if (
        e.code === "Space" &&
        this.phase === "play" &&
        !this.c.session?.paused
      ) {
        e.preventDefault();
        this.ready();
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (
        document.hidden &&
        !this.root.hidden &&
        this.phase === "play" &&
        !this.c.session!.paused
      )
        this.pause();
    });
  }
  comparisons: string[] = [];
  demo = false;
  start(mode: "career" | "sandbox", continuing = false, demo = false) {
    this.comparisons = [];
    this.demo = demo;
    this.c = continuing
      ? Campaign.restore(cookingSaves()["Career 1"])
      : new Campaign(mode);
    if (mode === "career" && !this.c.config.brand) enroll(this.c);
    if (this.c.bankrupt) throw Error("Bankrupt");
    if (continuing && this.c.results.at(-1)?.shift === this.c.shift)
      this.c.next();
    this.visual.view.focusCrew = false;
    this.hover = "";
    this.visual.view.menu = false;
    this.visual.view.recenter();
    this.root.hidden = false;
    this.phase = "plan";
    this.visual.enter(this.c);
    this.initialConfig = this.c.snapshot();
    this.shell();
    this.panel(demo ? "OM Lab" : "Welcome");
    if (
      !continuing &&
      mode === "career" &&
      !matchMedia("(prefers-reduced-motion:reduce)").matches
    ) {
      this.visual.view.arrival = 1;
      this.root.classList.add("arrival");
      setTimeout(() => this.root.classList.remove("arrival"), 1700);
    }
  }
  get session() {
    return this.c.session!;
  }
  get panelEl() {
    return this.root.querySelector<HTMLElement>("aside")!;
  }
  showTarget() {
    const line = this.root.querySelector<HTMLElement>("#cook-target");
    if (!line) return;
    const s = this.c.session,
      f = this.c.config.fixtures.find((f) => f.id === this.hover);
    line.textContent = "";
    if (!s || !f || this.phase !== "play") return;
    const d = equipment(f),
      bin = s.supplies().find((t) => t.id === f.id);
    line.textContent =
      d.name +
      (bin
        ? " · " +
          (bin.total === 0
            ? "Sold out"
            : bin.left === 0
              ? "Click to refill"
              : bin.left + " left")
        : d.kind === "storage"
          ? " · Refill all bins"
          : "") +
      (s.locks[f.id] && s.locks[f.id] !== "player" ? " · In use" : "");
  }
  shell() {
    this.root.classList.remove("has-path");
    this.root.innerHTML = `<div class="touch-board"></div><button hidden class="finish-bonus" data-action="polish">Tap on gold · +$3<i></i></button><header class="cook-top"><div><small>DOUGH &amp; CO.</small><strong id="cook-title"></strong></div><div id="cook-status"></div><div id="cook-actions"></div></header><svg id="cook-hover"><polygon></polygon></svg><div id="cook-tickets"></div><div id="cook-labels"></div><div id="cook-workers"></div><div id="cook-customers"></div><div id="cook-target"></div><div id="cook-toast" role="status"></div><div id="cook-count"></div><div class="day-card"></div><div class="path-rail"></div><div id="cook-held"></div><div class="place-tools">${button("turnPreview", "Rotate")}${button("placeNow", "Confirm")}${button("cancelPlace", "Cancel")}</div><aside hidden></aside><nav></nav><div class="cook-camera">${button("zoomIn", "＋", 'aria-label="Zoom in"')}${button("zoomOut", "−", 'aria-label="Zoom out"')}${button("spin", "↻", 'aria-label="Rotate kitchen"')}${button("district", "City")}${button("center", "Center")}${button("screen", "⛶", 'aria-label="Fullscreen"')}<select id="cook-overlay" aria-label="Kitchen overlay"><option>None</option><option>Paths</option><option>Heatmap</option><option>Utilization</option></select>${button("toggleView", '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><circle cx="12" cy="12" r="4"/></svg>', 'aria-label="Camera controls" aria-expanded="false"')}</div>`;
    this.labels();
    this.hud();
    this.root
      .querySelector("#chef-player")
      ?.replaceChildren(this.c.config.brand?.chef || "YOU");
  }
  closePanel() {
    this.placement = undefined;
    this.visual.view.clearPreview();
    this.visual.view.previewHour = 0;
    this.tab = "";
    this.root.dataset.panel = "";
    this.panelEl.hidden = true;
    this.visual.view.build = false;
  }
  notice(s: string) {
    if (matchMedia("(pointer: coarse)").matches)
      s = s.replace(/click/gi, "Tap");
    this.message = s;
    const el = this.root.querySelector("#cook-toast");
    if (el && el.textContent !== s) el.textContent = s;
  }
  private lastProjection = -1;
  private positionLabels() {
    const view = this.visual.view;
    if (this.phase === "play") {
      const chef = view.actors.get("player")?.root.position;
      const tag = this.root.querySelector<HTMLElement>("#chef-player");
      if (chef && tag) {
        const pos = view.project(chef.x, 1.65, chef.z);
        tag.style.transform = "translate3d(" + pos.x + "px," + pos.y + "px,0)";
      }
    }
    if (this.lastProjection === view.projectionVersion) return;
    this.lastProjection = view.projectionVersion;
    for (const f of this.c.config.fixtures) {
      const el = document.getElementById("cook-" + f.id);
      if (!el) continue;
      const pos =
        view.mobile.matches && this.phase === "play"
          ? view.project(f.x, 1.1, f.z)
          : view.project(f.x, 0.52, f.z + 0.5);
      el.style.left = pos.x + "px";
      el.style.top = pos.y + "px";
    }
  }
  labels() {
    this.lastProjection = -1;
    this.root.querySelector("#cook-labels")!.innerHTML = this.c.config.fixtures
      .map(
        (f) =>
          `<button class="cook-station" data-station="${f.id}" id="cook-${f.id}" aria-label="${esc(equipment(f).name)}"></button>`,
      )
      .join("");
    this.root.querySelector("#cook-workers")!.innerHTML =
      this.phase === "play"
        ? '<span class="cook-actor" id="chef-player" data-id="player">YOU</span>'
        : "";
  }
  panel(tab: string) {
    this.placement = undefined;
    if (tab === "Build" || tab === "Expand") this.visual.view.recenter();
    this.tab = tab;
    this.root.dataset.panel = tab;
    this.panelEl.hidden = false;
    this.visual.view.build = tab === "Build" && this.phase === "plan";
    let html = "";
    const c = this.c,
      plan = this.phase === "plan",
      s = c.session;
    const number = (
      name: string,
      key: string,
      value: number,
      min: number,
      max: number,
      step = 1,
    ) =>
      `<label>${name}<input type="number" data-setting="${key}" value="${value}" min="${min}" max="${max}" step="${step}"></label>`;
    const opts = (
      id: string,
      label: string,
      choices: string[],
      current: string,
    ) =>
      `<label>${label}<select id="${id}">${choices.map((x) => `<option ${x === current ? "selected" : ""}>${x}</option>`).join("")}</select></label>`;
    const settings = c.config.settings;
    if (tab === "Expand") {
      this.visual.view.build = true;
      this.visual.view.previewExpansion();
      html = `<p>Extend the kitchen by one column to ${c.config.width + 1} × ${c.config.depth}. The lobby, roof and entrance move with the new wall.</p>${button("expand", "Confirm · $" + c.expansionCost)}`;
    } else this.visual.view.clearPreview();
    if (tab === "Welcome")
      html = `<p class="intro">Cook. Earn. Build. Upgrade.</p><p>You are the chef. Tap ingredients and stations to walk over and interact.</p><div class="instruction-strip">Dough → Prep → Sauce → Prep → Cheese → Prep</div><p>Tap Prep again to lift your pizza. Bake it, collect it when ready, then Box → Serve.</p><p>Pinch or scroll to zoom. Drag to pan. On phones, tap the view icon to reset the camera or swipe the bottom row for more stations.</p>${c.mode === "career" ? number("Shift seconds", "duration", settings.duration, 30, 600) : ""}${button("dismiss", "Let’s cook", 'class="red-button"')}`;
    if (tab === "Welcome" && c.mode === "sandbox")
      html +=
        '<details class="demo"><summary>BUSA315 layout demo</summary><p>One chef, cheese only, same demand. Choose a fresh trial and press Play shift.</p>' +
        trials
          .map((name, index) =>
            button("trial", name, 'data-id="' + index + '"'),
          )
          .join(" ") +
        "</details>";
    if (tab === "Welcome" && c.mode === "career")
      html =
        `<b>Level ${c.stage} · ${c.config.width} of 18 columns</b><p>Grow one shop. Finish two shifts per level to unlock upgrades. Use Growth to expand your floor. Your first two shifts give you 12 seconds to collect a baked pizza.</p>` +
        html;
    if (tab === "Growth") {
      html =
        `<p>Your restaurant is ${c.config.width} × ${c.config.depth}. Add one column for $${c.expansionCost}, up to 18. New benefits unlock every two shifts and still cost money.</p>` +
        button("panel", "Expand kitchen", "data-tab=Expand") +
        [
          "Corner shop",
          "Neighborhood favorite",
          "Busy kitchen",
          "High volume",
          "Flagship restaurant",
        ]
          .map(
            (name, i) =>
              `<article><b>${c.stage === i + 1 ? "★ " : ""}Level ${i + 1} · ${name}</b><p>Shift ${i * 2 + 1} · ${
                catalog
                  .filter(
                    (d) =>
                      ![
                        "decor",
                        "commercial",
                        "conveyor",
                        "largeFridge",
                      ].includes(d.id) &&
                      d.unlock === i + 1 &&
                      price(d.id) > 0,
                  )
                  .map((d) => d.name + " $" + price(d.id))
                  .join(", ") ||
                "Expansion discount · $" + (i === 3 ? 300 : 200) + " per column"
              }</p></article>`,
          )
          .join("") +
        "<p>Two consecutive negative closing balances mean bankruptcy. After the first, cut wages or sell spare equipment.</p>";
    }
    if (tab === "OM Lab") {
      html =
        "<p>Follow one cheese pizza from dough to pickup. Compare the same shop under different conditions. Each preset starts a fresh practice kitchen.</p>" +
        [
          "Quiet · 20s arrivals, one chef",
          "Rush · 5s arrivals, one chef",
          "Redesign · 5s arrivals, inward layout",
        ]
          .map((name, i) => button("scenario", name, 'data-id="' + i + '"'))
          .join(" ") +
        "<p>Use Assistants to change staffing, then Play shift. During service, use OM to change demand, empty a bin or stop the oven. Finish early from Pause to compare results.</p>" +
        button("panel", "Cooking instructions", "data-tab=Welcome");
    }
    if (tab === "Controls" && s) {
      const oven = s.config.fixtures.find((f) => equipment(f).kind === "oven")!;
      html =
        `<p>Paused · ${s.orders.length} tickets · ${s.config.settings.interval}s arrivals · ${s.assistants.filter((a) => a.enabled).length} helpers</p><p>New visitors follow the new interval. Existing tickets stay in line.</p>` +
        button("rate", "Quiet · 20s", "data-id=20") +
        button("rate", "Rush · 5s", "data-id=5") +
        button("fault", oven.broken ? "Repair oven" : "Stop oven") +
        button("shortage", "Empty dough bin") +
        button("supply", "Refill dough bin") +
        (s.assistants.length
          ? button("crew", "Manage helpers")
          : "<p>Hire helpers before opening a shift.</p>") +
        "<p>Stop the oven to freeze baking. Watch the queue, then repair it. The fridge has reserve dough. Press F to fetch it.</p>" +
        button("resume", "Resume shift") +
        button("lab", "Change scenario");
    }
    if (tab === "Build" || tab === "Shop")
      html = `<p>${tab === "Build" ? "Select equipment to move, rotate or sell it. R rotates your preview. Escape cancels." : "Choose equipment, place the preview on the floor, then click to buy."}</p><div class="button-row">${button("undo", "Undo")}${button("redo", "Redo")}${button("panel", "Expand kitchen · $" + c.expansionCost, 'data-tab="Expand"')}</div>${catalog
        .filter((d) => d.id !== "decor")
        .sort(
          (a, b) =>
            [
              "prep",
              "oven",
              "flow",
              "box",
              "ingredient",
              "storage",
              "serve",
              "finished",
              "bin",
            ].indexOf(a.kind) -
            [
              "prep",
              "oven",
              "flow",
              "box",
              "ingredient",
              "storage",
              "serve",
              "finished",
              "bin",
            ].indexOf(b.kind),
        )
        .map(
          (d) =>
            `<article class="equipment-card"><img src="${this.thumbnails.get(d.id)}" alt="3D preview of ${esc(d.name)}"><strong>${d.name}</strong><small>${equipmentInfo(d.id).summary}${c.mode === "career" && d.unlock > c.stage ? " · Unlocks after shift " + (d.unlock - 1) * 2 : ""}</small><div class="button-row">${button("equipmentDetails", "How to use", `data-id="${d.id}"`)}${button("buy", "Place · " + cash(price(d.id)), `data-id="${d.id}"`)}</div></article>`,
        )
        .join("")}`;
    if (tab === "Equipment") {
      const d = equipment(this.inspectedType),
        info = equipmentInfo(d.id);
      html = `<img class="equipment-large" src="${this.thumbnails.get(d.id)}" alt="3D preview of ${esc(d.name)}"><h3>${d.name}</h3><p>${info.summary}</p><ol>${info.steps.map((step) => `<li>${step}</li>`).join("")}</ol><p>${d.w} × ${d.d} tile footprint · ${cash(price(d.id))}</p>${button("buy", "Preview placement", `data-id="${d.id}" class="red-button"`)} ${button("panel", "Back to shop", 'data-tab="Shop"')}`;
    }
    if (tab === "Station") {
      const f = c.config.fixtures.find((f) => f.id === this.selected)!;
      const d = equipment(f);
      html = `<img class="equipment-large" src="${this.thumbnails.get(d.id)}" alt="3D preview"><h3>${d.name}</h3><p>${equipmentInfo(d.id).summary}</p><ol>${equipmentInfo(
        d.id,
      )
        .steps.map((step) => `<li>${step}</li>`)
        .join(
          "",
        )}</ol><p>${d.kind === "oven" ? d.capacity + " pizzas at once · " + d.time + "s bake" : d.kind === "finished" ? "Place cooked pizzas here for the packaging assistant" : "Click this station during the shift to use it."}</p>${plan ? `<div class="button-row">${button("move", "Move")}${button("rotate", "Rotate")}${button("sell", "Sell " + cash(price(f.type) * 0.6))}</div>` : ""}${d.kind === "flow" ? `<label>Base type<select id="flow-base"><option value="1">Plain dough</option><option value="2">Dough & sauce</option><option value="3" selected>Dough, sauce & cheese</option></select></label><p>Empty? Click to prepare a new batch. Click again to collect a base.</p>` : ""}`;
    }
    if (tab === "Assistants" || tab === "Assistant")
      html = `<p>Helpers take care of supporting tasks. You still finish each pizza.</p>${c.assistants.map((a, i) => `<article><h3>${a.type} assistant</h3><label>Responsibility<select data-role="${a.id}">${assistantTypes.map((t) => `<option ${t === a.type ? "selected" : ""}>${t}</option>`).join("")}</select></label><label><input type="checkbox" data-enabled-helper="${a.id}" ${a.enabled ? "checked" : ""}> Help this shift</label>${a.type === "Preparation" ? `<label>Apply<select data-preparation="${a.id}"><option ${a.preparation === "Sauce" ? "selected" : ""}>Sauce</option><option ${a.preparation === "Cheese" ? "selected" : ""}>Cheese</option></select></label>` : ""}${a.type === "Oven" ? `<label>Oven job<select data-oven="${a.id}">${["Both", "Load", "Retrieve"].map((n) => `<option ${a.oven === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}${plan ? button("upgradeHelper", "Faster helper · $100", `data-id="${a.id}"`) : ""}<small>${cash(assistantCosts[a.type].wage)} / shift${s ? " · " + (s.chefs.find((w) => w.actorId === a.id)?.taskLabel || "Ready") : ""}</small></article>`).join("")}${plan ? assistantTypes.map((t) => `<button class="cook-shop" data-action="hire" data-id="${t}"><span><b>${t} assistant</b><small>${({ Dough: "Prepares plain dough on an empty counter", Oven: "Loads pizzas you release and brings cooked pizzas to the finished counter", Packaging: "Boxes and serves pizzas from the finished counter", Stock: "Refills empty ingredient stations", Preparation: "Applies only sauce or cheese" } as Record<string, string>)[t]} · ${cash(assistantCosts[t].wage)} / shift</small></span><strong>${cash(assistantCosts[t].hire)}</strong></button>`).join("") : ""}`;
    if (tab === "Recipes")
      html = `<p>Start simple, then add toppings and custom orders.</p>${c.config.recipes.map((r, i) => `<article><label><input type="checkbox" data-recipe="${i}" ${r.enabled ? "checked" : ""} ${c.mode === "career" && i >= Math.max(3, c.shift) ? "disabled" : ""}><strong>${esc(r.name)}</strong><b>${cash(r.price)}</b></label><div class="recipe-icons">${r.parts.map(symbol).join("")}</div></article>`).join("")}${
        c.mode === "sandbox"
          ? `<details><summary>Add a custom pizza</summary><label>Name<input id="recipe-name" maxlength="30" value="House special"></label>${Object.keys(
              portionCosts,
            )
              .map(
                (n) =>
                  `<label>${n}<input type="number" data-quantity="${n}" min="0" max="${["Cheese", "Pepperoni"].includes(n) ? 2 : 1}" value="${["Dough", "Sauce"].includes(n) ? 1 : 0}"></label>`,
              )
              .join("")}${button("addRecipe", "Add recipe")}</details>`
          : ""
      }`;
    if (tab === "Supplies")
      html = `<p>Stations hold 12 portions. Click an empty ingredient station or the fridge during play to refill it.</p>${Object.entries(
        portionCosts,
      )
        .map(
          ([n, cost]) =>
            `<article class="supply"><span>${symbol(n)} <b>${n}</b><small>${c.config.inventory[n] || 0} portions</small></span>${button("stock", "+20 · " + cash(cost * 20), `data-id="${n}"`)}</article>`,
        )
        .join(
          "",
        )}<p>Stock purchases count toward your ingredient costs, so you won’t pay twice.</p>${c.mode === "sandbox" ? `<label><input type="checkbox" id="unlimited" ${c.config.settings.unlimited ? "checked" : ""}> Unlimited money and ingredients</label>` : ""}`;
    if (tab === "Sandbox")
      html = `<p>Build a kitchen, then play the shift yourself. Repeat the seed to face the same customer sequence.</p>${opts("profile", "Demand", profiles, settings.profile ?? "Normal")}<div id="curve" ${settings.profile === "Custom" ? "" : "hidden"}><p>Relative demand in percent. Enable natural arrivals to use this curve.</p>${(settings.curve ?? defaultCurve).map((x, i) => `<label>${clock(i * 2 + 8)}<input type="number" min="0" max="300" data-curve="${i}" value="${Math.round(x * 100)}"></label>`).join("")}</div>${number("Start hour (24h)", "startHour", settings.startHour ?? 8, 8, 21)}${number("Waiting places", "capacity", settings.capacity ?? 8, 1, 12)}${opts("weather", "Weather", ["Clear", "Overcast", "Light rain"], settings.weather ?? "Clear")}<label>Preview light<input type="range" id="lighting" min="8" max="22" step=".25" value="${settings.startHour ?? 8}"></label>${number("Pedestrians (preset limit)", "walkers", settings.walkers ?? 16, 0, 25)}${number("Moving vehicles", "traffic", settings.traffic ?? 8, 0, 12)}${number("Seed", "seed", c.config.settings.seed, 0, 4294967295)}${number("Shift seconds", "duration", c.config.settings.duration, 30, 600)}${number("Mean arrival interval", "interval", c.config.settings.interval, 3, 60)}${number("Base patience (varies per customer)", "patience", c.config.settings.patience, 15, 180)}<label>Difficulty<select id="difficulty">${["Relaxed", "Busy", "Rush"].map((n) => `<option ${n === (c.config.settings.difficulty || "Busy") ? "selected" : ""}>${n}</option>`).join("")}</select></label>${number("Customization chance, %", "customChance", Math.round((c.config.settings.customChance ?? 0.35) * 100), 0, 100)}<label><input id="variable-demand" type="checkbox" ${c.config.settings.variableDemand !== false ? "checked" : ""}> Natural arrival gaps and bursts</label><label><input id="rush" type="checkbox" ${c.config.settings.events ? "checked" : ""}> Dinner rush late in shift</label>`;
    if (tab === "Layouts")
      html = `<p>Save, duplicate and personally test your kitchens. Every attempt records your actual play.</p><label>Name<input id="layout-name" value="${esc(c.config.name)}" maxlength="50"></label>${button("saveLayout", "Save this layout")} ${button("compare", "Compare attempts")}${c.layouts.map((l) => `<article><label><input type="checkbox" data-compare="${l.id}" ${this.comparison.has(l.id) ? "checked" : ""}><strong>${esc(l.name)}</strong></label><small>Seed ${l.config.settings.seed} · ${l.attempts.length} played attempts</small><div class="button-row">${button("loadLayout", "Load & play", `data-id="${l.id}"`)}${button("duplicate", "Duplicate", `data-id="${l.id}"`)}</div></article>`).join("")}`;
    if (tab === "Compare") {
      const all = c.layouts.filter(
        (l) => !this.comparison.size || this.comparison.has(l.id),
      );
      html = `<p>Same controls, seed and settings make comparisons more useful. Multiple attempts let you account for practice.</p>${all.map((l) => `<article><h3>${esc(l.name)}</h3>${l.attempts.map((r, i) => `<div class="attempt"><b>Attempt ${i + 1} · ${r.completed} served</b><meter min="0" max="${Math.max(1, ...all.flatMap((l) => l.attempts.map((a) => a.completed)))}" value="${r.completed}"></meter><p>${r.averageTime?.toFixed(1) || "—"}s per order · ${r.playerDistance.toFixed(0)} tiles walked<br>${r.assistantDistance.toFixed(0)} helper tiles · ${r.incorrect} mistakes · ${r.burned} burned<br>${r.waste} wasted portions · ${(r.ovenUtilization * 100).toFixed(0)}% oven use<br>${cash(r.earnings + r.tips)} earned · ${cash(r.expenses)} expenses</p></div>`).join("") || "<p>Play this layout to record an attempt.</p>"}</article>`).join("")}${button("exportLayouts", "Export JSON")} ${button("exportCSV", "Export CSV")}`;
    }
    if (tab === "Save")
      html = `<label>Save name<input id="save-name" value="${esc(c.name)}" maxlength="50"></label>${button("save", "Save kitchen")} ${button("exportSave", "Export backup")}<label>Import backup<input type="file" id="import-save" accept="application/json"></label>${Object.keys(
        cookingSaves(),
      )
        .map(
          (name) =>
            `<article><b>${esc(name)}</b> ${button("loadSave", "Load", `data-id="${esc(name)}"`)}</article>`,
        )
        .join(
          "",
        )}<p>Original challenge records and older business saves are kept separately.</p>`;
    if (tab === "Assistant")
      html =
        "<p>Shift paused while you manage your team.</p>" +
        html +
        button("resume", "Resume shift");
    if (tab === "Pause")
      html = `<p>Paused · ${s!.report().completed} served · ${s!.report().score} points · ${cash(s!.income + s!.tips)} earned</p>${button("resume", "Resume", 'class="red-button"')}${button("restart", "Restart this shift")}${button("end", "Finish shift early")}${button("home", "Main menu")}`;
    if (tab === "Results") {
      const r = c.session?.result || c.results.at(-1)!;
      html = `<div class="shift-rating">${"★".repeat(r.stars)}${"☆".repeat(3 - r.stars)}</div><p class="result-number">${r.completed} orders served</p><div class="earnings">${[
        ["Starting money", r.startingMoney],
        ["Pizza earnings", r.earnings],
        ["Tips & streaks", r.tips],
        ["Shift reward", r.reward],
        ["Ingredients", -r.ingredients],
        ["Assistant wages", -r.wages],
        ["Kitchen expenses", -r.operating],
        ["Available money", r.finalMoney],
      ]
        .map(([k, v]) => `<p><span>${k}</span><b>${cash(v as number)}</b></p>`)
        .join(
          "",
        )}</div><p>${r.score} points · ${r.incorrect} mistakes · ${r.burned} burned</p>${button("next", c.mode === "career" ? "Shop & plan shift " + (c.shift + 1) : "Edit this kitchen", 'class="red-button"')}${button("restart", "Replay same shift")}${c.mode === "sandbox" ? button("compare", "Compare attempts") : ""}${button("home", "Save & main menu")}`;
    }
    if (tab === "Results") {
      const r = c.results.at(-1)!;
      const feedback = `<article><b>${r.failed} failed · ${Math.round(r.playerDistance)} tiles walked</b><p>Oven use ${Math.round(100 * r.ovenUtilization)}% · Mean wait ${r.averageTime === null ? "—" : r.averageTime.toFixed(1) + "s"} · ${r.duration ? ((60 * r.completed) / r.duration).toFixed(2) : 0} pizzas/min</p><p>${r.burned ? "Collect ready pizzas sooner." : r.ovenUtilization > 0.85 ? "Check whether pizzas wait for a free oven slot." : r.failed ? "Trace the route from prep to pickup before adding oven capacity." : "Try a shorter walking route and compare wait times."}</p></article>`;
      html = feedback + html;
      if (this.demo)
        html =
          button("lab", "Try another scenario") +
          "<p>" +
          this.comparisons.slice(-4).join("<br>") +
          "</p>" +
          html;
      if (c.mode === "career" && c.money < 0)
        html = c.bankrupt
          ? "<h3>Bankruptcy</h3><p>Two shifts closed below zero. Replay this shift to rescue the restaurant or return home for a new career.</p>" +
            feedback +
            button("restart", "Retry shift") +
            button("home", "Main menu")
          : "<p>Recovery shift left. Sell spare equipment or cut wages. Close at $0 or above to avoid bankruptcy.</p>" +
            html;
    }
    if (matchMedia("(pointer: coarse), (max-width: 900px)").matches) {
      html = html
        .replace(
          "R rotates your preview. Escape cancels.",
          "Tap a tile and use Rotate or Cancel.",
        )
        .replace(
          "place the preview on the floor, then click to buy.",
          "tap a floor tile, then Confirm to buy.",
        )
        .replace("Press F to fetch it.", "Tap the stock alert to fetch it.");
    }
    html = page(c, tab, this.selected, html);
    if (tab === "Station" && c.config.brand) {
      const f = c.config.fixtures.find((f) => f.id === this.selected)!;
      const tier = f.tier || 1;
      if (tier < districts[c.config.brand.site][6])
        html =
          '<div class="compare-gear"><img alt="Current equipment" src="' +
          this.thumbnails.get(f.type, tier) +
          '"> → <img alt="Next upgrade" src="' +
          this.thumbnails.get(f.type, tier + 1) +
          '"></div>' +
          html;
    }
    this.panelEl.innerHTML = `<div class="panel-heading"><h2>${tab === "Results" ? "Shift complete" : tab}</h2>${tab !== "Results" ? button("dismiss", "×", 'aria-label="Close panel"') : ""}</div>${html}`;
    if (tab === "Studio" && c.config.brand)
      for (const k of ["name", "chef"] as const)
        this.panelEl.querySelector<HTMLInputElement>("#studio-" + k)!.value =
          c.config.brand[k];
    this.panelEl.scrollTop = 0;
    const flowSelect =
      this.panelEl.querySelector<HTMLSelectElement>("#flow-base");
    if (flowSelect)
      flowSelect.value = String(this.c.flowModes[this.selected] || 3);
  }
  preview() {
    const p = this.placement!;
    const ok = this.visual.view.preview(p.type, p.x, p.z, p.rotation, p.id);
    this.notice(
      matchMedia("(pointer: coarse), (max-width: 900px)").matches
        ? ok
          ? "Tap a tile, then Confirm"
          : "Choose an empty, reachable tile"
        : (ok ? "Click to confirm" : "Choose an empty, reachable spot") +
            " · R rotates · Escape cancels",
    );
  }
  refresh() {
    this.visual.adapter = this.c.builder;
    this.visual.view.b = this.c.builder;
    this.visual.view.rebuild();
    this.labels();
    this.hud();
    if (this.tab) this.panel(this.tab);
  }
  play() {
    this.closePanel();
    this.initialConfig = this.c.snapshot();
    const s = this.c.open();
    s.sound = sound;
    this.phase = "play";
    this.acc = 0;
    this.count = 3;
    this.oldState = "";
    this.visual.begin(s);
    musicScene(s.config.brand?.site || 0, false);
    this.shell();
    sound("tick");
    this.notice(
      s.config.brand
        ? events[(this.c.shift - 1) % events.length] + " · Tap Dough"
        : "Click Dough, then a preparation counter to start",
    );
  }
  pause() {
    const s = this.session;
    s.paused = !s.paused;
    if (s.paused) this.panel("Pause");
    else this.closePanel();
    this.hud();
  }
  ready() {
    const s = this.session,
      f = s.config.fixtures.find((f) => f.id === s.player.active),
      p = f && s.slots[f.id][0];
    if (!p || p.state !== "raw" || !p.playerMade)
      return this.notice(
        "Finish adding ingredients on your preparation counter first",
      );
    p.finished = true;
    this.notice("Oven assistant called for this pizza");
    sound("pop");
  }
  hud() {
    const html = (selector: string, value: string) => {
      const element = this.root.querySelector<HTMLElement>(selector)!;
      if (element.dataset.content !== value) {
        element.dataset.content = value;
        element.innerHTML = value;
      }
    };
    const c = this.c,
      play = this.phase === "play",
      s = c.session,
      r = s?.report();
    this.root.classList.toggle("service", play);
    this.root.classList.toggle("focus", play && this.visual.view.focusCrew);
    this.showTarget();
    const low = play ? s!.supplies().filter((x) => x.left <= 3) : [];
    const urgent = low[0],
      more = low.length > 1 ? " +" + (low.length - 1) : "";
    const needs = low.some((t) => t.canFill);
    const stock = urgent
      ? button(
          "restock",
          urgent.name +
            " · " +
            (urgent.total === 0
              ? "Out"
              : urgent.left === 0
                ? "Empty"
                : urgent.left) +
            more +
            (needs && !matchMedia("(pointer: coarse)").matches ? " · F" : ""),
          'class="stock-alert ' +
            (urgent.left === 0 ? "empty" : "") +
            '" title="' +
            esc(
              low.map((t) => t.name + " " + t.left + " left").join(", ") +
                (needs ? " • F to refill" : " • Buy supplies between shifts"),
            ) +
            '"',
        )
      : "";
    this.root.classList.toggle("placing", !!this.placement);
    this.root.classList.toggle("exterior", this.visual.view.exterior);
    this.root.querySelector(".cook-top small")!.textContent =
      (matchMedia("(pointer: coarse), (max-width: 900px)").matches
        ? ""
        : clock(this.visual.view.worldHour) +
          (play ? " · OPEN" : " · CLOSED") +
          " · ") + cash(c.money + (play ? s!.income + s!.tips : 0));
    const brand = c.config.brand;
    this.root.classList.toggle("branded", !!brand);
    if (brand && !play)
      html(
        ".day-card",
        `<strong>${districts[brand.site][0]}</strong><span>${events[(c.shift - 1) % events.length]}</span><progress max="100" value="${brand.xp % 100}"></progress> ♥ ${brand.rep}`,
      );
    if (brand)
      musicScene(
        brand.site,
        !!play && (s!.streak >= 5 || s!.orders.length > 3),
      );
    this.root.querySelector("#cook-title")!.textContent = brand
      ? "Lv " +
        level(brand) +
        "  ·  Day " +
        c.shift +
        (play && s!.streak > 1 ? "  ×" + s!.streak : "")
      : c.mode === "career"
        ? "Lv " +
          c.stage +
          " · Shift " +
          c.shift +
          (play
            ? ""
            : c.stage < 5
              ? " · Next level at shift " + (c.stage * 2 + 1)
              : " · Max level")
        : this.demo
          ? c.config.name
          : trials.includes(c.config.name)
            ? c.config.name
            : "Sandbox kitchen";
    html(
      "#cook-status",
      play
        ? `<b class="timer">${Math.max(0, Math.ceil(s!.config.settings.duration - s!.time))}s</b><span>${cash(s!.income + s!.tips)} earned</span><b>${r!.score} pts</b><span>${r!.completed} served</span>`
        : `<strong>${cash(c.money)}</strong><span>${c.assistants.length} helper${c.assistants.length !== 1 ? "s" : ""}</span>`,
    );
    html(
      "#cook-actions",
      play
        ? stock +
            (this.demo ? button("controls", "OM") : "") +
            (c.assistants.length
              ? button(
                  "crew",
                  "Team " + c.assistants.length,
                  'title="Pause and manage helpers"',
                ) +
                button(
                  "focus",
                  this.visual.view.focusCrew ? "Show crew" : "Focus",
                  'aria-pressed="' +
                    this.visual.view.focusCrew +
                    '" title="H • Hide helper models and customer labels. Work continues."',
                )
              : "") +
            button("pause", icon("pause"), 'aria-label="Pause"')
        : this.phase === "plan"
          ? button(
              "play",
              brand ? "Open" : "Play shift",
              'class="red-button"',
            ) + button("home", "Menu")
          : "",
    );
    const nav = this.root.querySelector("nav")!;
    html(
      "nav",
      play
        ? ""
        : this.phase === "plan"
          ? brand && this.visual.view.mobile.matches
            ? ["Districts", "Build", "Shop", "Studio", "Club"]
                .map((n, j) =>
                  button(
                    "panel",
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="' +
                      [
                        "M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17",
                        "M3 20l10-10 3 3-10 10zM8 6l5-4 9 9-4 4z",
                        "M3 10v11h18V10M2 10l3-7h14l3 7q-2 5-5 1-3 4-5 0-3 4-5 0-3 4-5-1zM9 21v-6h6v6",
                        "M6 15a6 6 0 1 1 2-11q4-5 8 0a6 6 0 1 1 2 11v6H6zM6 17h12",
                        "M2 5h20v15H2zM7 9h10M7 13h4m2 3h5",
                      ][j] +
                      '"/></svg>' +
                      n,
                    'data-tab="' + n + '"',
                  ),
                )
                .join("")
            : [
                ...(c.mode === "career"
                  ? ["Growth"]
                  : this.demo
                    ? ["OM Lab"]
                    : []),
                "Build",
                "Shop",
                "Assistants",
                "Recipes",
                "Supplies",
                ...(c.mode === "sandbox" ? ["Sandbox", "Layouts"] : []),
                "Save",
              ]
                .map((n) => button("panel", n, `data-tab="${n}"`))
                .join("")
          : "",
    );
    const tickets = this.root.querySelector("#cook-tickets")!;
    const orderKey =
      this.count > 0
        ? ""
        : s?.orders.map((o) => o.id + ":" + o.remaining).join() || "";
    if (this.oldState !== orderKey) {
      this.oldState = orderKey;
      tickets.innerHTML = play
        ? s!.orders

            .map(
              (o) =>
                `<button data-order="${o.id}" class="cook-ticket"><strong>${esc(o.name)}${o.bundle > 1 ? " ×" + o.remaining : ""}</strong><small>${esc(s!.customers.find((c) => c.id === o.customer)?.name ?? "") + " · " + (s!.customers.find((c) => c.id === o.customer)?.kind || "Customer")} · <span data-customer-time="${o.id}"></span></small><div>${o.parts.map(symbol).join("")}</div><i></i></button>`,
            )
            .join("")
        : "";
    }
    if (play) {
      for (const o of s!.orders) {
        const e = tickets.querySelector<HTMLElement>(
          `[data-order="${o.id}"] i`,
        );
        if (e) {
          const f = Math.max(0, 1 - (s!.time - o.at) / o.patience);
          const remaining = tickets.querySelector(
            `[data-customer-time="${o.id}"]`,
          );
          if (remaining)
            remaining.textContent =
              Math.max(0, Math.ceil(o.deadline - s!.time)) + "s";
          e.style.width = f * 100 + "%";
          e.style.background =
            f > 0.4 ? "#64ad57" : f > 0.2 ? "#f3af31" : "#ed4d31";
        }
      }
      const held = s!.player.held;
      html(
        "#cook-held",
        `<span><b>Holding</b> ${held ? (typeof held === "string" ? held : held.state + " pizza") : "nothing"}</span><span>${s!.player.queue.length ? "→ " + (s!.player.queue[0].s.name === "__walk" ? "Walking" : equipment(s!.fixture(s!.player.queue[0].s.name)).name) + (s!.player.queue.length > 1 ? " +" + (s!.player.queue.length - 1) : "") : "Tap a station"}</span>${c.assistants.some((a) => a.type === "Oven" && a.enabled) ? button("ready", "Ready → oven helper", 'title="Or press Space"') : ""}`,
      );
      if (s!.player.time < s!.player.until) this.notice(s!.player.note);
      else this.notice(s!.hint());
      const customerLabels = this.root.querySelector("#cook-customers")!;
      if (!this.visual.view.mobile.matches)
        customerLabels.innerHTML = s!.customers
          .filter(
            (c) =>
              this.count <= 0 &&
              (c.state === "waiting" ||
                c.state === "ordering" ||
                c.stage === "receiving"),
          )
          .map((c) => {
            const p = this.visual.view.project(c.x, 1.5, c.z);
            const speech =
              c.stage === "receiving"
                ? "Thank you!"
                : c.impatient
                  ? "!"
                  : c.state === "ordering"
                    ? "Placing an order…"
                    : c.placedAt !== undefined && s!.time - c.placedAt < 3
                      ? c.request
                      : c.state === "entering"
                        ? "Walking in"
                        : c.state === "leaving"
                          ? "Leaving"
                          : "";
            return `<div class="customer-label" style="left:${p.x}px;top:${p.y}px"><b>${esc(c.name)}</b>${speech ? `<span>${esc(speech)}</span>` : ""}</div>`;
          })
          .join("");
    } else
      this.root.querySelector("#cook-held")!.textContent =
        "Arrange your kitchen, then press Play shift";
    if (this.phase === "play" && this.session.bonusUntil) {
      const bar = this.root.querySelector<HTMLElement>(".finish-bonus i")!;
      bar.style.left = 50 + 46 * Math.sin(this.session.time * 4) + "%";
    }
    this.positionLabels();
    const cfg = play ? s!.config : c.config;
    for (const f of cfg.fixtures) {
      const el = this.root.querySelector<HTMLElement>("#cook-" + f.id);
      if (!el) continue;
      const d = equipment(f);
      let name = d.name
        .replace(" station", "")
        .replace(" counter", "")
        .replace("Preparation", "Prep");
      if (play && d.kind === "oven") {
        const slots = s!.slots[f.id];
        name = s!.fixture(f.id).broken
          ? "Offline"
          : slots.length
            ? slots
                .map((p) =>
                  p.state === "baking"
                    ? Math.max(
                        0,
                        Math.ceil(d.time - s!.time + p.times.baking),
                      ) + "s"
                    : p.state === "ready"
                      ? "Ready!"
                      : "Burned",
                )
                .join(" · ")
            : "Oven " + d.capacity + " slot" + (d.capacity > 1 ? "s" : "");
      }
      const bin = low.find((t) => t.id === f.id);
      el.classList.toggle("low-bin", !!bin);
      el.classList.toggle("empty-bin", bin?.left === 0);
      if (bin)
        name = bin.total === 0 ? "×" : bin.left === 0 ? "!" : String(bin.left);
      else if (play && d.kind !== "oven")
        name = s!.player.queue.some((q) => q.s.name === f.id)
          ? String(1 + s!.player.queue.findIndex((q) => q.s.name === f.id))
          : "";

      if (play && d.kind === "flow") name += " ×" + f.bases.length;
      if (play && d.kind === "finished") name += " ×" + s!.slots[f.id].length;
      if (
        this.visual.view.overlayMode === "Utilization" &&
        play &&
        d.kind === "oven"
      )
        name +=
          " " +
          Math.round(
            (f.busyTime / (Math.max(0.01, s!.time) * d.capacity)) * 100,
          ) +
          "%";
      el.classList.toggle(
        "important",
        this.visual.view.build || d.kind === "oven" || !!bin,
      );
      if (el.textContent !== name) el.textContent = name;
      el.classList.toggle("active", play && s!.player.active === f.id);
      el.classList.toggle(
        "queued",
        play && s!.player.queue.some((q) => q.s.name === f.id),
      );
      el.classList.toggle(
        "oven-ready",
        play &&
          d.kind === "oven" &&
          s!.slots[f.id].some((p) => p.state === "ready"),
      );
    }
    if (play && brand) {
      const orderRail = this.root.querySelector<HTMLElement>(".path-rail")!;
      const steps = s!.player.queue;
      const keys = steps.map((q) => q.s.name).join(",");
      if (orderRail.dataset.path !== keys) {
        orderRail.dataset.path = keys;
        orderRail.innerHTML =
          steps
            .map((q, i) => {
              if (q.s.name === "__walk") return "<span>Walk</span>";
              const d = equipment(s!.fixture(q.s.name));
              const text =
                (
                  {
                    prep: "Prep",
                    oven: "Oven",
                    box: "Box",
                    serve: "Serve",
                    bin: "Bin",
                  } as Record<string, string>
                )[d.kind] || d.name.split(" ")[0];
              return (
                "<span>" +
                (d.ingredient ? symbol(d.ingredient) : esc(text)) +
                "</span>"
              );
            })
            .join("") +
          (steps.length > 1
            ? button("undoTap", "↶", 'aria-label="Remove last step"')
            : "");
      }
      this.root.classList.toggle("has-path", !!steps.length);
      const bonus =
        this.root.querySelector<HTMLButtonElement>(".finish-bonus")!;
      bonus.hidden = s!.bonusUntil <= s!.time || s!.paused;
      const queue = s!.player.queue;
      const pizza = Object.entries(s!.slots).find(([, v]) => v.length);
      const held = s!.player.held;
      let target = "s0";
      if (typeof held === "string") target = pizza?.[0] || "s8";
      else if (held)
        target =
          held.state === "raw" ? "s10" : held.state === "ready" ? "s11" : "s12";
      else if (pizza) {
        const [id, [p]] = pizza;
        target =
          p.state === "raw"
            ? !p.parts.includes("Sauce")
              ? "s1"
              : !p.parts.includes("Cheese")
                ? "s2"
                : id
            : id;
      }
      const next =
        brand.xp === 0 && s!.income === 0 && !queue.length && this.count <= 0
          ? target
          : "";
      this.root.querySelectorAll(".guide").forEach((el) => {
        if (el.id !== "cook-" + next) el.classList.remove("guide");
      });
      if (next) document.getElementById("cook-" + next)?.classList.add("guide");
      if (brand.endless)
        this.root.querySelector(".timer")!.textContent =
          "♥ " + (3 - s!.expired);
    }
    const count = this.root.querySelector<HTMLElement>("#cook-count")!;
    count.hidden = this.count <= 0;
    count.textContent = "" + Math.ceil(this.count);
  }
  async click(e: MouseEvent) {
    unlock();
    const target = e.target as Element,
      a = target.closest<HTMLButtonElement>("button"),
      k = a?.dataset.action,
      id = a?.dataset.id;
    try {
      if (a?.dataset.station) {
        const station = a.dataset.station;
        if (this.phase === "play") {
          if (this.count > 0 || this.session.paused) return;
          this.session.select(station);
          this.hud();
        } else {
          this.selected = station;
          this.panel("Station");
        }
        return;
      }
      if (a?.dataset.order && this.phase === "play") {
        const serving = this.session.config.fixtures.find(
          (f) => equipment(f).kind === "serve",
        );
        if (serving) this.session.select(serving.id, +a.dataset.order);
        return;
      }
      if (!k) {
        if (
          target.closest(
            "aside,header,nav,.cook-camera,.quick,.place-tools,#cook-held,#cook-tickets",
          )
        )
          return;
        if (this.visual.view.exterior) {
          this.visual.view.recenter();
          return;
        }
        const b = this.c.config.brand,
          view = this.visual.view;
        if (b && !this.placement && !this.tab) {
          const cat = view.project(1, 0.45, this.c.config.depth + 0.96);
          if (Math.hypot(cat.x - e.clientX, cat.y - e.clientY) < 21) {
            view.petUntil = view.time + 2;
            sound("purr");
            if (!b.awards.includes("Cat person")) {
              b.awards.push("Cat person");
              b.stars++;
              this.notice("Biscuit likes you! ★ +1");
            } else this.notice("Biscuit purrs");
            return;
          }
        }
        const p = this.visual.view.tile(e.clientX, e.clientY);
        if (this.placement) {
          const g = this.placement;
          if (!p) return;
          Object.assign(g, p);
          if (matchMedia("(pointer: coarse), (max-width: 900px)").matches) {
            this.preview();
            return;
          }
          this.c.placement(g.type, g.x, g.z, g.rotation, g.id);
          this.placement = undefined;
          this.visual.view.clearPreview();
          this.notice("Kitchen updated");
          this.refresh();
          return;
        }
        if (
          this.phase === "play" &&
          !this.session.paused &&
          this.count <= 0 &&
          p
        ) {
          const s = this.session,
            station = this.visual.view.stationAt(e.clientX, e.clientY);
          if (station && "vibrate" in navigator) navigator.vibrate(8);
          if (station) {
            s.select(station.id);
            this.hud();
          } else s.move(p.x, p.z);
        }
        if (this.phase === "plan" && !this.placement) {
          const f = this.visual.view.stationAt(e.clientX, e.clientY);
          if (f) {
            this.selected = f.id;
            this.panel("Station");
          }
        }
        return;
      }
      sound("pop");
      switch (k) {
        case "undoTap":
          if (this.session.player.queue.length > 1) {
            this.session.player.queue.pop();
            this.hud();
          }
          return;
        case "pin": {
          const card = this.root.querySelector<HTMLElement>("#district-" + id)!;
          this.panelEl.scrollTo({
            top: card.offsetTop - 85,
            behavior: "smooth",
          });
          card.animate([{ background: "#ffd366" }, { background: "#fffaf0" }], {
            duration: 1200,
          });
          return;
        }
        case "club": {
          this.c = operate(
            this.c,
            a!.dataset.op!,
            Number(id),
            this.selected,
            this.panelEl,
          );
          this.visual.enter(this.c);
          this.visual.view.recenter();
          this.visual.view.snap();
          this.closePanel();
          this.shell();
          this.autosave();
          this.notice("Saved · " + this.c.config.brand!.name);
          return;
        }
        case "spin":
          this.visual.view.rotate();
          return;
        case "polish": {
          const s = this.session;
          if (s.paused || !s.bonusUntil) return;
          if (Math.abs(Math.sin(s.time * 4)) < 0.46) {
            s.tips += 3;
            s.player.say("Perfect finish! +$3", "win");
          } else s.player.say("Almost!", "pop");
          s.bonusUntil = 0;
          this.hud();
          return;
        }
        case "turnPreview":
          if (this.placement) {
            this.placement.rotation = (this.placement.rotation + 90) % 360;
            this.preview();
          }
          return;
        case "cancelPlace":
          this.closePanel();
          this.hud();
          this.notice("Placement cancelled");
          return;
        case "placeNow": {
          const g = this.placement;
          if (!g) return;
          this.c.placement(g.type, g.x, g.z, g.rotation, g.id);
          this.closePanel();
          this.refresh();
          this.notice("Kitchen updated");
          return;
        }
        case "panel":
          this.panel(a!.dataset.tab!);
          return;
        case "dismiss":
          if (
            (this.tab === "Pause" ||
              this.tab === "Assistant" ||
              this.tab === "Controls" ||
              (this.tab === "OM Lab" && this.phase === "play")) &&
            this.session.paused
          )
            this.session.paused = false;
          if (this.tab === "OM Lab" && this.phase === "result") {
            this.panel("Results");
            return;
          }
          if (this.tab === "Welcome") {
            this.visual.view.recenter();
            this.root.classList.remove("arrival");
            this.visual.view.snap();
          }
          this.closePanel();
          return;
        case "play":
          this.play();
          return;
        case "pause":
          this.pause();
          return;
        case "resume":
          this.session.paused = false;
          this.closePanel();
          return;
        case "end":
          this.session.finish();
          this.complete();
          return;
        case "home":
          if (this.phase === "play") {
            this.session.finish();
            this.complete();
          }
          try {
            if (!this.demo) persist(this.c);
          } catch {}
          this.root.hidden = true;
          this.visual.leave();
          this.back();
          return;
        case "next":
          this.c.next();
          this.phase = "plan";
          this.visual.enter(this.c);
          this.shell();
          this.panel(this.c.mode === "career" ? "Growth" : "Shop");
          this.autosave();
          return;
        case "restart":
          if (this.initialConfig) {
            const layouts = this.c.layouts;
            this.c = Campaign.restore(this.initialConfig);
            this.c.layouts = layouts;
          }
          this.play();
          return;
        case "lab":
          this.panel("OM Lab");
          return;
        case "scenario": {
          const cfg = trial(id === "2" ? 2 : 0);
          cfg.settings.interval = id === "0" ? 20 : 5;
          cfg.settings.patience = 60;
          cfg.name = ["Quiet", "Rush", "Redesign"][Number(id)];
          this.c = new Campaign("sandbox", cfg);
          this.c.name = "OM practice";
          this.demo = true;
          this.phase = "plan";
          this.visual.enter(this.c);
          this.visual.view.snap();
          this.shell();
          this.closePanel();
          this.notice(
            "Choose helpers or press Play shift • OM pauses for experiments",
          );
          return;
        }
        case "controls":
          this.session.paused = true;
          this.panel("Controls");
          return;
        case "rate":
          this.session.changeDemand(Number(id));
          this.panel("Controls");
          return;
        case "fault": {
          const oven = this.session.config.fixtures.find(
            (f) => equipment(f).kind === "oven",
          )!;
          oven.broken = !oven.broken;
          this.panel("Controls");
          return;
        }
        case "shortage":
        case "supply":
          for (const f of this.session.config.fixtures)
            if (equipment(f).ingredient === "Dough")
              this.session.stock[f.id] = k === "supply" ? 12 : 0;
          this.session.paused = false;
          this.closePanel();
          this.hud();
          return;
        case "trial": {
          this.demo = false;
          const cfg = trial(Number(id));
          this.c = new Campaign("sandbox", cfg);
          this.visual.enter(this.c);
          this.visual.view.snap();
          this.shell();
          this.closePanel();
          this.notice(
            cfg.name + " • Make cheese pizzas at the left prep counter",
          );
          return;
        }
        case "focus":
          this.visual.view.focusCrew = !this.visual.view.focusCrew;
          this.hud();
          return;
        case "crew":
          if (!this.session.paused) this.pause();
          this.panel("Assistant");
          return;
        case "restock":
          if (!this.count) {
            if (this.session.supplies().some((t) => t.left <= 3 && t.canFill))
              this.session.restock();
            else this.session.player.say("Buy supplies between shifts");
            this.hud();
          }
          return;
        case "ready":
          this.ready();
          return;
        case "assistant":
          if (id === "player") return;
          this.panel("Assistant");
          return;
        case "district":
          this.visual.view.recenter();
          if (this.visual.view.build) this.closePanel();
          this.visual.view.wide = true;
          return;
        case "center":
          this.visual.view.recenter();
          return;
        case "screen":
          if (document.fullscreenElement) void document.exitFullscreen();
          else void document.documentElement.requestFullscreen?.();
          return;
        case "toggleView": {
          const tray = this.root.querySelector(".cook-camera")!;
          const open = tray.classList.toggle("expanded");
          tray
            .querySelector('[data-action="toggleView"]')!
            .setAttribute("aria-expanded", String(open));
          return;
        }
        case "zoomIn":
          this.visual.view.wide = false;
          this.visual.view.zoom = Math.min(3, this.visual.view.zoom * 1.22);
          this.visual.view.frameCamera();
          return;
        case "zoomOut":
          this.visual.view.wide = false;
          this.visual.view.zoom = Math.max(0.55, this.visual.view.zoom / 1.22);
          this.visual.view.frameCamera();
          return;
        case "panLeft":
          this.visual.view.panX -= 0.75;
          this.visual.view.frameCamera();
          return;
        case "panRight":
          this.visual.view.panX += 0.75;
          this.visual.view.frameCamera();
          return;
        case "equipmentDetails":
          this.inspectedType = id!;
          this.panel("Equipment");
          return;
        case "buy":
          this.visual.view.wide = false;
          this.placement = { type: id!, x: 1, z: 3, rotation: 0 };
          this.root.classList.add("placing");
          this.visual.view.build = true;
          this.preview();
          return;
        case "move": {
          const f = this.c.config.fixtures.find((f) => f.id === this.selected)!;
          this.visual.view.wide = false;
          this.placement = {
            type: f.type,
            id: f.id,
            x: f.x,
            z: f.z,
            rotation: f.rotation,
          };
          this.root.classList.add("placing");
          this.visual.view.build = true;
          this.preview();
          return;
        }
        case "rotate": {
          const f = this.c.config.fixtures.find((f) => f.id === this.selected)!;
          this.c.placement(f.type, f.x, f.z, (f.rotation + 90) % 360, f.id);
          break;
        }
        case "sell":
          this.c.sell(this.selected);
          this.panel("Shop");
          break;
        case "undo":
          this.c.undo();
          break;
        case "redo":
          this.c.undo(true);
          break;
        case "expand":
          this.c.expand();
          this.tab = "Build";
          break;
        case "upgradeHelper": {
          if (this.phase !== "plan") throw Error("Upgrade between shifts");
          if (!this.c.affordable(100)) throw Error("Upgrade costs $100");
          const helper = this.c.assistants.find((a) => a.id === id)!;
          if (helper.speed >= 7) throw Error("Helper is fully upgraded");
          this.c.money -= 100;
          helper.speed = Math.min(7, helper.speed + 0.5);
          break;
        }
        case "hire":
          this.c.hire(id as AssistantType);
          this.panel("Assistants");
          break;
        case "stock":
          this.c.buyStock(id!, portionCosts[id!]);
          break;
        case "addRecipe": {
          const parts = Array.from(
            this.root.querySelectorAll<HTMLInputElement>("[data-quantity]"),
          ).flatMap((x) =>
            Array(
              Math.max(
                0,
                Math.min(
                  ["Cheese", "Pepperoni"].includes(x.dataset.quantity!) ? 2 : 1,
                  Math.floor(+x.value),
                ),
              ),
            ).fill(x.dataset.quantity),
          );
          if (
            parts.filter((n) => n === "Dough").length !== 1 ||
            parts.filter((n) => n === "Sauce").length !== 1
          )
            throw Error("Use one dough and one sauce");
          this.c.config.recipes.push({
            id: "custom" + this.c.config.recipes.length,
            name: (
              this.root.querySelector("#recipe-name") as HTMLInputElement
            ).value.slice(0, 30),
            parts,
            price: 18,
            weight: 1,
            enabled: true,
          });
          break;
        }
        case "saveLayout": {
          const name = (
            this.root.querySelector("#layout-name") as HTMLInputElement
          ).value;
          this.c.config.name = name;
          this.c.saveLayout(name);
          this.autosave();
          break;
        }
        case "loadLayout":
          this.c.loadLayout(id!);
          this.initialConfig = this.c.snapshot();
          this.visual.enter(this.c);
          this.notice("Layout loaded • press Play shift");
          break;
        case "duplicate":
          this.c.duplicate(id!);
          break;
        case "compare":
          this.panel("Compare");
          return;
        case "save":
          this.c.name =
            (this.root.querySelector("#save-name") as HTMLInputElement).value ||
            "Career 1";
          persist(this.c);
          this.notice("Saved " + this.c.name);
          break;
        case "loadSave":
          this.c = Campaign.restore(cookingSaves()[id!]);
          this.phase = "plan";
          this.visual.enter(this.c);
          this.shell();
          this.panel("Save");
          return;
        case "exportSave":
          this.download(
            "Dough-Co-cooking-save.json",
            JSON.stringify(this.c.snapshot(), null, 2),
          );
          return;
        case "exportLayouts":
          this.download(
            "Dough-Co-played-layouts.json",
            JSON.stringify(
              {
                source: "Actual player-controlled gameplay",
                layouts: this.c.layouts,
              },
              null,
              2,
            ),
          );
          return;
        case "exportCSV": {
          const all = this.c.layouts.flatMap((l) =>
            l.attempts.map((r) => ({
              layout: l.name,
              config: JSON.stringify(l.config),
              assistants: JSON.stringify(l.assistants),
              ...r,
              schedule: JSON.stringify(r.schedule),
              visits: JSON.stringify(r.visits),
            })),
          );
          const quote = (v: unknown) =>
            '"' + String(v ?? "").replaceAll('"', '""') + '"';
          this.download(
            "Dough-Co-played-layouts.csv",
            all.length
              ? [
                  Object.keys(all[0]).join(","),
                  ...all.map((r) => Object.values(r).map(quote).join(",")),
                ].join("\r\n")
              : "No played attempts yet",
          );
          return;
        }
      }
      this.refresh();
    } catch (error) {
      this.notice((error as Error).message);
    }
  }
  async change(e: Event) {
    const x = e.target as HTMLInputElement;
    try {
      if (x.id === "cook-overlay") {
        this.visual.view.overlayMode = x.value;
        return;
      }
      if (x.id === "import-save") {
        const f = x.files?.[0];
        if (f) {
          this.c = Campaign.restore(JSON.parse(await f.text()));
          this.phase = "plan";
          this.visual.enter(this.c);
          this.shell();
          this.panel("Save");
        }
        return;
      }
      if (x.dataset.compare) {
        if (x.checked) this.comparison.add(x.dataset.compare);
        else this.comparison.delete(x.dataset.compare);
        return;
      }
      if (
        x.dataset.role ||
        x.dataset.enabledHelper ||
        x.dataset.preparation ||
        x.dataset.oven
      ) {
        const id =
          x.dataset.role ||
          x.dataset.enabledHelper ||
          x.dataset.preparation ||
          x.dataset.oven;
        const a = this.c.assistants.find((a) => a.id === id)!;
        if (x.dataset.role && this.phase !== "plan")
          throw Error("Reassign roles between shifts");
        if (x.dataset.role) a.type = x.value as AssistantType;
        if (x.dataset.enabledHelper) a.enabled = x.checked;
        if (x.dataset.preparation)
          a.preparation = x.value as "Sauce" | "Cheese";
        if (x.dataset.oven) a.oven = x.value as "Both" | "Load" | "Retrieve";
        const inShift = this.c.session?.chefs.find((w) => w.actorId === id);
        if (inShift?.assistant) Object.assign(inShift.assistant, a);
        this.panel(this.tab);
        return;
      }
      if (x.id === "flow-base") {
        this.c.flowModes[this.selected] = +x.value;
        if (this.c.session) this.c.session.flowMode[this.selected] = +x.value;
        return;
      }
      if (this.phase !== "plan") return;
      if (x.dataset.setting) {
        const n = +x.value;
        if (
          !x.checkValidity() ||
          !Number.isFinite(n) ||
          (x instanceof HTMLInputElement && (n < +x.min || n > +x.max))
        )
          throw Error("Value outside allowed range");
        (this.c.config.settings as unknown as Record<string, number>)[
          x.dataset.setting
        ] = x.dataset.setting === "customChance" ? n / 100 : n;
      }
      if (x.id === "profile") {
        this.c.config.settings.profile = x.value;
        this.root.querySelector<HTMLElement>("#curve")!.hidden =
          x.value !== "Custom";
      }
      if (x.dataset.curve !== undefined) {
        const settings = this.c.config.settings;
        if (!x.checkValidity())
          throw Error("Choose demand between 0 and 300 percent");
        settings.curve ??= defaultCurve.slice();
        settings.curve[+x.dataset.curve] = +x.value / 100;
      }
      if (x.id === "weather") this.c.config.settings.weather = x.value;
      if (x.id === "lighting") this.visual.view.previewHour = +x.value;
      if (["walkers", "traffic"].includes(x.dataset.setting ?? ""))
        this.visual.view.rebuild();
      if (x.id === "difficulty") this.c.config.settings.difficulty = x.value;
      if (x.id === "variable-demand")
        this.c.config.settings.variableDemand = x.checked;
      if (x.id === "unlimited") this.c.config.settings.unlimited = x.checked;
      if (x.id === "rush") this.c.config.settings.events = x.checked;
      if (x.dataset.recipe)
        this.c.config.recipes[+x.dataset.recipe].enabled = x.checked;
    } catch (error) {
      this.notice((error as Error).message);
    }
  }
  complete() {
    musicScene(0, false);
    this.visual.view.opened = false;
    const report = this.c.close();
    if (this.demo)
      this.comparisons.push(
        esc(this.c.config.name) +
          " · " +
          report.completed +
          " pizzas in " +
          Math.round(report.duration) +
          "s · " +
          report.failed +
          " failed",
      );
    for (const c of this.session.customers)
      if (c.state === "waiting") this.session.customerLeaves(c.id);

    this.phase = "result";
    this.count = 0;
    this.session.paused = false;
    this.shell();
    this.panel("Results");
    sound("finish");
    this.autosave();
  }
  autosave() {
    if (this.demo) return;
    try {
      persist(this.c, this.c.mode === "career" ? "Career 1" : "Sandbox");
    } catch {
      this.notice("Browser storage is unavailable. Export a backup from Save.");
    }
  }
  download(name: string, data: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([data], {
        type: name.endsWith("csv") ? "text/csv" : "application/json",
      }),
    );
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  update(dt: number) {
    if (this.root.hidden) return;
    if (this.phase === "play") {
      const s = this.session;
      if (!s.paused) {
        if (this.count > 0) {
          const previous = Math.ceil(this.count);
          this.count = Math.max(0, this.count - dt);
          if (!this.count) sound("order");
          if (previous !== Math.ceil(this.count)) sound("tick");
        } else {
          this.acc += dt;
          while (this.acc >= 1 / 60 && !s.done) {
            s.tick();
            this.acc -= 1 / 60;
          }
        }
      }
      this.visual.countdown = this.count;
      this.visual.render(Math.min(dt, 0.1), s, s.paused ? 1 : this.acc * 60);
      if (s.done) {
        this.complete();
        return;
      }
    } else if (this.phase === "result") {
      const s = this.session;
      for (const c of s.customers)
        if (c.state === "entering" || c.state === "ordering") {
          c.state = "leaving";
          c.stage = "exit";
          c.path =
            c.x >= s.config.width
              ? [{ x: s.config.width + 1.15, z: s.config.depth - 9 }]
              : s.exitRoute();
        }
      s.updateCustomers(Math.min(dt, 0.1));
      this.visual.render(Math.min(dt, 0.1), s);
    } else this.visual.render(Math.min(dt, 0.1));
    this.positionLabels();
    this.lastHUD += dt;
    if (this.lastHUD > 0.1) {
      this.lastHUD = 0;
      this.hud();
    }
  }
}
