import { View } from "./view";
import { ManagementView } from "./management-view";
import { Business } from "./sim/engine";
import { initial, clone, Config, Fixture, valid, worker } from "./sim/world";
import { catalog, equipment, roles, Role, portionCosts } from "./sim/catalog";
import {
  save,
  load,
  slots,
  snapshot,
  restore,
  experiments,
  storeExperiments,
  runExperiment,
  Experiment,
} from "./sim/saves";
import { symbol } from "./ui";
const esc = (v: unknown) =>
  String(v).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const money = (n: number) => "$" + n.toFixed(2);
const fmt = (n: unknown) =>
  n === null ? "—" : typeof n === "number" ? n.toFixed(2) : esc(n);
const btn = (a: string, label: string, extra = "") =>
  `<button data-action="${a}" ${extra}>${label}</button>`;
export class Management {
  b!: Business;
  view: ManagementView;
  root = document.createElement("section");
  speed = 1;
  acc = 0;
  tab = "";
  selection = "";
  placement?: {
    type: string;
    id?: string;
    x: number;
    z: number;
    rotation: number;
  };
  savedConfig!: Config;
  message = "";
  lastHUD = 0;
  experiments: Experiment[] = experiments();
  seenPhase = "";
  slot = "Career 1";
  manual?: string;
  comparison = new Set<string>();
  constructor(
    v: View,
    public back: () => void,
  ) {
    this.view = new ManagementView(v);
    this.root.id = "business";
    document.body.append(this.root);
    this.root.hidden = true;
    this.root.onclick = (e) => this.click(e);
    this.root.onchange = (e) => this.change(e);
    this.root.onpointermove = (e) => {
      if (
        this.placement &&
        !(e.target as Element).closest(".manage-panel,nav,.biz-top")
      ) {
        const p = this.view.tile(e.clientX, e.clientY);
        if (p) {
          Object.assign(this.placement, p);
          this.view.preview(
            this.placement.type,
            p.x,
            p.z,
            this.placement.rotation,
            this.placement.id,
          );
        }
      }
    };
    window.addEventListener("keydown", (e) => {
      if (this.root.hidden) return;
      if (e.key === "Escape") {
        if (this.placement) {
          this.placement = undefined;
          this.view.clearPreview();
        } else if (this.tab) this.closePanel();
        else this.b.paused = !this.b.paused;
      }
      if (e.key.toLowerCase() === "r" && this.placement) {
        this.placement.rotation = (this.placement.rotation + 90) % 360;
        this.showPlacement();
      }
    });
  }
  start(mode: "career" | "sandbox", continuing = false, challenge = 0) {
    this.b = continuing ? load(this.slot) : new Business(mode);
    if (challenge) {
      const c = this.b.config;
      c.settings.duration = 60;
      c.settings.interval = challenge === 3 ? 4 : 7;
      c.settings.patience = 30;
      c.workers = [worker(0), worker(1)];
      if (challenge === 1) {
        c.fixtures.find((f) => f.type === "ingredient1")!.x = 8;
        c.fixtures.find((f) => f.type === "ingredient1")!.z = 4;
      } else {
        c.fixtures.push({
          id: "oven2",
          type: "oven",
          x: 3,
          z: 5,
          rotation: 0,
          broken: false,
          occupied: 0,
          busyTime: 0,
          bases: [],
        });
      }
      if (challenge === 3) {
        c.fixtures.push({
          id: "flow",
          type: "flow",
          x: 0,
          z: 4,
          rotation: 270,
          broken: false,
          occupied: 0,
          busyTime: 0,
          bases: [],
        });
        c.recipes.push({
          id: "extra",
          name: "Extra cheese",
          parts: ["Dough", "Sauce", "Cheese", "Cheese"],
          price: 30,
          weight: 2,
          enabled: true,
        });
      }
      c.name = ["", "Kitchen Chaos", "Smart Kitchen", "Dinner Rush"][challenge];
    }
    this.savedConfig = clone(this.b.config);
    this.root.hidden = false;
    this.view.enter(this.b);
    this.tab = "";
    this.speed = 1;
    this.acc = 0;
    this.layout();
    this.panel("Guide");
  }
  layout() {
    this.root.innerHTML = `<header class="biz-top"><div><small>PIZZA RUSH</small><strong>${esc(this.b.config.name)}</strong></div><div id="biz-status"></div><div class="biz-controls">${btn("pause", "Ⅱ")}<select id="speed" aria-label="Simulation speed">${[1, 2, 5, 10].map((n) => `<option value="${n}">${n}×</option>`).join("")}</select>${btn("open", "Open restaurant")}${btn("closeDay", "Close early")}${btn("home", "Menu")}</div></header><div id="biz-tickets"></div><div id="biz-labels"></div><div id="biz-message"></div><aside class="manage-panel" hidden></aside><nav>${["Build", "Employees", "Inventory", "Menu", "Finances", "Statistics", "Experiments", "Saves", "Notifications"].map((n) => btn("panel", n, `data-tab="${n}"`)).join("")}</nav><div class="view-tools">${btn("zoomIn", "＋")}${btn("zoomOut", "−")}${btn("left", "←")}${btn("right", "→")}<select id="overlay-mode" aria-label="Kitchen overlay">${["None", "Paths", "Heatmap", "Utilization", "Stock", "Activity"].map((n) => `<option>${n}</option>`).join("")}</select>${btn("guide", "?")}</div>`;
    this.hud();
    this.labels();
  }
  get panelElement() {
    return this.root.querySelector<HTMLElement>(".manage-panel")!;
  }
  closePanel() {
    this.tab = "";
    this.panelElement.hidden = true;
    this.view.build = false;
    this.placement = undefined;
    this.view.clearPreview();
  }
  messageUI(s: string) {
    this.message = s;
    this.root.querySelector("#biz-message")!.textContent = s;
  }
  panel(tab: string) {
    this.tab = tab;
    this.panelElement.hidden = false;
    this.view.build = tab === "Build";
    const b = this.b,
      planning = b.phase === "planning";
    let html = "";
    const number = (
      label: string,
      key: string,
      value: number,
      min = 0,
      max = 10000,
      step = 1,
    ) =>
      `<label>${label}<input type="number" data-setting="${key}" value="${value}" min="${min}" max="${max}" step="${step}" ${!planning ? "disabled" : ""}></label>`;
    if (tab === "Guide")
      html = `<p>Build. Optimize. Operate. Expand.</p><p>Start with the kitchen you own. Open the restaurant to watch your team collect ingredients, prepare, bake, box and deliver.</p><p>Between shifts, move equipment, add workers and restock. Select any station or employee to inspect it.</p><p>Try adding a second worker and moving ingredient stations closer to the prep counters. Compare their actual travel and output.</p><p>Sandbox includes unlimited stock and budget by default. Use Experiments to repeat the same seed.</p>${btn("dismissPanel", "Let’s run a restaurant")}`;
    if (tab === "Build")
      html = `<p>${planning ? "Select an item, move the preview over the floor and click to confirm. R rotates. Escape cancels." : "Construction opens between shifts."}</p><div class="button-row">${btn("undo", "Undo")}${btn("redo", "Redo")}${btn("expand", "Expand +1 column")}</div>${number("Floor width", "width", b.config.width, 6, 18)}${number("Floor depth", "depth", b.config.depth, 6, 14)}${catalog.map((d) => `<button class="shop-item" data-action="buy" data-id="${d.id}" ${!planning ? "disabled" : ""}><span><b>${d.name}</b><small>${d.kind} · ${d.capacity} slot${d.capacity > 1 ? "s" : ""} · ${d.time}s${b.mode === "career" && d.unlock > b.stage ? " · Stage " + d.unlock : ""}</small></span><strong>${money(d.price)}</strong></button>`).join("")}`;
    if (tab === "Equipment") {
      const s = b.stations.find((s) => s.id === this.selection);
      if (!s) return this.closePanel();
      const d = equipment(s);
      html = `<h3>${d.name}</h3><p>${s.broken ? "Needs repair" : s.occupied ? "Occupied" : "Available"} · ${s.occupied}/${d.capacity} slots</p><p>${d.time}s processing · ${money(d.operating)}/day upkeep</p><p>Utilization ${fmt(b.time ? (s.busyTime / (b.time * d.capacity)) * 100 : 0)}%</p><p>${
        b.products
          .filter(
            (p) =>
              p.station === s.id &&
              !["delivered", "discarded"].includes(p.state),
          )
          .map((p) => "#" + p.id + " " + p.recipe.name + " · " + p.state)
          .join("<br>") || "No products here"
      }</p><div class="button-row">${btn("move", "Move")}${btn("rotate", "Rotate")}${btn("duplicate", "Duplicate")}${btn("sell", "Sell " + money(d.price * d.resale))}${s.broken ? btn("repair", "Repair $80") : ""}</div>${b.mode === "sandbox" ? number("Processing seconds", "stationTime", d.time, 0.1, 120, 0.1) + number("Capacity", "stationCapacity", d.capacity, 1, 12) + number("Daily operating cost", "stationOperating", d.operating, 0, 500) : ""}`;
    }
    if (tab === "Employees")
      html = `<p>${b.workers.length} employees · ${money(b.workers.reduce((n, w) => n + w.wage, 0))}/day</p>${planning ? `<div class="button-row"><select id="hire-role">${roles.map((r) => `<option>${r}</option>`).join("")}</select>${btn("hire", "Hire")}</div>` : ""}${b.workers.map((w) => `<article><h3>${esc(w.name)}</h3><p>${esc(w.activity)}</p><label>Assignment<select data-role="${w.id}">${roles.map((r) => `<option ${r === w.role ? "selected" : ""}>${r}</option>`).join("")}</select></label><label>Priority<select data-priority="${w.id}"><option value="0">Urgent retrieval first</option><option value="1" ${w.priority === 1 ? "selected" : ""}>Preparation first</option></select></label><p>Work ${w.work.toFixed(0)}s · travel ${w.walk.toFixed(0)}s · idle ${w.idle.toFixed(0)}s<br>${w.tasks} tasks · ${w.errors} errors · ${money(w.wage)}/day</p>${planning ? `${btn("train", "Train $150", `data-id="${w.id}"`)} ${btn("fire", "Dismiss", `data-id="${w.id}"`)}` : ""}${b.mode === "sandbox" && planning ? `<label>Task speed<input type="number" data-worker-skill="${w.id}" value="${w.skill}" min=".5" max="3" step=".1"></label><label>Accuracy<input type="number" data-accuracy="${w.id}" value="${w.accuracy}" min="0" max="1" step=".05"></label><label>Walk tiles/s<input type="number" data-worker-speed="${w.id}" value="${w.speed}" min="1" max="10" step=".5"></label><label>Daily wage<input type="number" data-wage="${w.id}" value="${w.wage}" min="0" max="500"></label>` : ""}${b.mode === "career" && b.phase === "open" ? btn("chef", w.manual ? "Return to manager" : "Control this chef", `data-id="${w.id}"`) : ""}</article>`).join("")}`;
    if (tab === "Inventory")
      html = `<p>${Object.values(b.config.inventory).reduce((a, b) => a + b, 0)} / ${b.capacity()} portions stored</p>${Object.entries(
        portionCosts,
      )
        .map(
          ([n, c]) =>
            `<article class="stock-row"><div>${symbol(n)}<b>${n}</b><small>${b.config.inventory[n] || 0} portions · ${money(c)} each</small></div>${btn("stock", "Buy 20", `data-id="${n}" ${!planning ? "disabled" : ""}`)}</article>`,
        )
        .join(
          "",
        )}${b.mode === "sandbox" ? `<label><input id="unlimited" type="checkbox" ${b.config.settings.unlimited ? "checked" : ""} ${!planning ? "disabled" : ""}> Unlimited resources</label>` : ""}`;
    if (tab === "Menu")
      html = `${b.config.recipes
        .map(
          (r, i) =>
            `<article><label><input type="checkbox" data-enabled="${i}" ${r.enabled ? "checked" : ""} ${!planning ? "disabled" : ""}><b>${esc(r.name)}</b></label><div class="recipe-icons">${r.parts.map(symbol).join("")}</div><label>Price<input type="number" data-price="${i}" value="${r.price}" min="1" max="100" ${!planning ? "disabled" : ""}></label><small>Materials ${money(r.parts.reduce((n, p) => n + portionCosts[p], 0))}</small><label>Popularity weight<input type="number" data-weight="${i}" value="${r.weight}" min=".1" max="10" step=".1" ${!planning ? "disabled" : ""}></label>${
              planning
                ? `<details><summary>Edit toppings</summary>${Object.keys(
                    portionCosts,
                  )
                    .map(
                      (n) =>
                        `<label>${n}<input type="number" data-edit-recipe="${i}" data-part="${n}" min="0" max="2" value="${r.parts.filter((p) => p === n).length}"></label>`,
                    )
                    .join("")}</details>`
                : ""
            }</article>`,
        )
        .join("")}${
        planning
          ? `<details><summary>Create a recipe</summary><label>Name<input id="recipe-name" value="House special" maxlength="40"></label>${Object.keys(
              portionCosts,
            )
              .map(
                (n) =>
                  `<label>${n}<input data-quantity="${n}" type="number" min="0" max="2" value="${["Dough", "Sauce"].includes(n) ? 1 : 0}"></label>`,
              )
              .join("")}${btn("recipe", "Add recipe")}</details>`
          : ""
      }`;
    if (tab === "Finances")
      html = `<h3>Cash ${money(b.cash)}</h3><p>Stage ${b.stage} · reputation ${(b.reputation * 100).toFixed(0)}%</p>${this.reportHTML()}<details open><summary>Ledger</summary><div class="ledger">${
        b.ledger
          .slice(-80)
          .reverse()
          .map(
            (t) =>
              `<p><span>Day ${t.day} · ${esc(t.description)}<small>${t.category} · balance ${money(t.balance)}</small></span><b>${money(t.cash)}</b></p>`,
          )
          .join("") || "<p>No transactions yet</p>"
      }</div></details>`;
    if (tab === "Statistics" || tab === "Day closed")
      html =
        this.reportHTML() +
        `<p>${b.phase === "closed" ? "Shift finished. Review your results, then plan tomorrow." : "Measured from this shift."}</p>${b.phase === "closed" ? btn("nextDay", "Plan day " + (b.day + 1)) : ""}${b.reports.length ? `<details><summary>Previous shifts</summary>${b.reports.map((r) => `<p>Day ${r.day} · ${r.completed} served · profit ${money(r.profit)}</p>`).join("")}</details>` : ""}`;
    if (tab === "Experiments")
      html = `${b.mode === "sandbox" ? `${number("Seed", "seed", b.config.settings.seed, 0, 4294967295)}${number("Duration, seconds", "duration", b.config.settings.duration, 30, 1800)}${number("Arrival interval, seconds", "interval", b.config.settings.interval, 0.5, 120, 0.5)}${number("Customer patience, seconds", "patience", b.config.settings.patience, 10, 600)}${number("Rent / day", "rent", b.config.settings.rent)}${number("Utilities / day", "utilities", b.config.settings.utilities)}<label>Demand<select id="pattern" ${!planning ? "disabled" : ""}>${["Normal", "Lunch rush", "Dinner rush", "Quiet", "Weekend"].map((n) => `<option ${n === b.config.settings.pattern ? "selected" : ""}>${n}</option>`).join("")}</select></label><label><input id="events" type="checkbox" ${b.config.settings.events ? "checked" : ""} ${!planning ? "disabled" : ""}> Seeded operational events</label><label><input id="spoilage" type="checkbox" ${b.config.settings.spoilage ? "checked" : ""} ${!planning ? "disabled" : ""}> 5% nightly spoilage</label>` : ""}<label>Experiment name<input id="experiment-name" value="${esc(b.config.name)}" maxlength="60"></label><div class="button-row">${btn("saveExperiment", "Save configuration")}${btn("resetExperiment", "Reset original")}</div><p>Headless runs use the same fixed simulation steps.</p>${this.experiments.map((e) => `<article><label><input type="checkbox" data-compare="${e.id}" ${this.comparison.has(e.id) ? "checked" : ""}><h3>${esc(e.name)}</h3></label><small>Seed ${e.config.settings.seed} · ${e.config.workers.length} workers</small><div class="button-row">${btn("loadExperiment", "Load", `data-id="${e.id}"`)}${btn("duplicateExperiment", "Duplicate", `data-id="${e.id}"`)}${btn("runExperiment", "Run headless", `data-id="${e.id}"`)}${btn("batchExperiment", "3 seeds", `data-id="${e.id}"`)}</div>${e.report ? `<p>${e.report.completed} served · profit ${money(e.report.profit)}</p>` : ""}</article>`).join("")}<div class="button-row">${btn("compare", "Compare results")}${btn("exportJSON", "JSON")}${btn("exportCSV", "CSV")}</div>`;
    if (tab === "Comparison") {
      const results = this.experiments.filter(
        (e) => e.report && (!this.comparison.size || this.comparison.has(e.id)),
      );
      html = `<div class="comparison"><table><thead><tr><th>Measured result</th>${results.map((e) => `<th>${esc(e.name)}</th>`).join("")}<th>Last − first</th></tr></thead><tbody>${[
        "investment",
        "staff",
        "completed",
        "orderTime",
        "distance",
        "employeeUtilization",
        "ovenUtilization",
        "preparationUtilization",
        "work",
        "avgWip",
        "waste",
        "accuracy",
        "revenue",
        "expenses",
        "profit",
      ]
        .map((k) => {
          const values = results.map(
              (e) => (e.report as unknown as Record<string, unknown>)[k],
            ),
            first = values[0],
            last = values.at(-1),
            diff =
              typeof first === "number" && typeof last === "number"
                ? last - first
                : null;
          return `<tr><th>${k}</th>${values.map((n) => `<td>${fmt(n)}</td>`).join("")}<td>${fmt(diff)} ${diff !== null && typeof first === "number" && first !== 0 ? "(" + fmt((diff / Math.abs(first)) * 100) + "%)" : ""}</td></tr>`;
        })
        .join(
          "",
        )}</tbody></table></div><div class="bars">${results.map((e) => `<label>${esc(e.name)}<meter min="0" max="${Math.max(1, ...results.map((e) => e.report!.completed))}" value="${e.report!.completed}"></meter>${e.report!.completed} served</label>`).join("")}</div>`;
    }
    if (tab === "Saves")
      html = `<p>Save between shifts. Original challenge records remain available.</p><label>Slot name<input id="slot-name" value="${esc(this.slot)}" maxlength="50"></label><div class="button-row">${btn("save", "Save slot")}${btn("exportSave", "Export save")}</div><label class="import">Import save<input id="import-save" type="file" accept="application/json"></label>${Object.entries(
        slots(),
      )
        .map(
          ([name, s]) =>
            `<article><b>${esc(name)}</b><small>${esc(s.name)} · ${esc(s.saved)}</small>${btn("load", "Load", `data-id="${esc(name)}"`)}</article>`,
        )
        .join("")}`;
    if (tab === "Notifications")
      html = `${b.notifications.map((n) => `<p>${esc(n)}</p>`).join("") || "<p>No notifications yet</p>"}${b.mode === "sandbox" && b.phase === "open" ? btn("breakdown", "Trigger oven breakdown") + btn("rush", "Trigger dinner rush") : ""}`;
    this.panelElement.innerHTML = `<div class="panel-heading"><h2>${tab}</h2>${btn("dismissPanel", "×")}</div>${html}`;
  }
  reportHTML() {
    const r = this.b.report();
    return `<div class="management-stats">${[
      ["Revenue", money(r.revenue)],
      ["Operating expenses", money(r.expenses)],
      ["Operating profit", money(r.profit)],
      ["Cash flow", money(r.cashFlow)],
      ["Orders received", r.received],
      ["Correct deliveries", r.completed],
      ["Expired", r.expired],
      ["Burned pizzas", r.burned],
      ["Unfulfilled", r.unfulfilled],
      ["Avg order time", fmt(r.orderTime) + "s"],
      ["Production time", fmt(r.productionTime) + "s"],
      ["Cycle time", fmt(r.cycle) + "s"],
      ["Pizzas / minute", fmt(r.throughput * 60)],
      ["Walking distance", fmt(r.distance) + " tiles"],
      [
        "Work / walking / idle",
        `${fmt(r.work)} / ${fmt(r.walk)} / ${fmt(r.idle)}s`,
      ],
      ["Average WIP", fmt(r.avgWip)],
      ["Average queue", fmt(r.avgQueue)],
      ["Ingredient waste", r.ingredientWaste],
      ["Cost per order", r.costPerOrder === null ? "—" : money(r.costPerOrder)],
      ["Accuracy", r.accuracy === null ? "—" : fmt(r.accuracy * 100) + "%"],
    ]
      .map(([k, v]) => `<p><span>${k}</span><b>${v}</b></p>`)
      .join("")}</div>`;
  }
  showPlacement() {
    if (this.placement) {
      const p = this.placement;
      this.view.preview(p.type, p.x, p.z, p.rotation, p.id);
      this.messageUI(
        "Click the floor to confirm · R to rotate · Escape to cancel",
      );
    }
  }
  refresh() {
    this.view.b = this.b;
    this.view.rebuild();
    this.labels();
    if (this.tab) this.panel(this.tab);
    this.hud();
  }
  labels() {
    this.root.querySelector("#biz-labels")!.innerHTML =
      this.b.workers
        .map(
          (w) =>
            `<button class="biz-worker" data-action="workerInspect" data-id="${w.id}" id="worker-${w.id}"></button>`,
        )
        .join("") +
      this.b.stations
        .map(
          (s) =>
            `<button class="biz-station" data-action="inspect" data-id="${s.id}" id="biz-${s.id}"></button>`,
        )
        .join("");
  }
  hud() {
    const b = this.b,
      r = b.report();
    this.root.querySelector("#biz-status")!.innerHTML =
      `<b>Day ${b.day}</b><span>${b.phase === "open" ? Math.floor(b.time) + " / " + b.config.settings.duration + "s" : b.phase}</span><strong>${money(b.cash)}</strong><span>${r.completed} served</span><span>${fmt((r.satisfaction ?? b.reputation) * 100)}% happy</span>`;
    this.root.querySelector<HTMLButtonElement>("[data-action=open]")!.hidden =
      b.phase !== "planning";
    this.root.querySelector<HTMLButtonElement>(
      "[data-action=closeDay]",
    )!.hidden = b.phase !== "open";
    this.root.querySelector("[data-action=home]")!.textContent =
      b.phase === "open" ? "End shift & menu" : "Menu";
    this.root.querySelector("[data-action=pause]")!.textContent = b.paused
      ? "▶"
      : "Ⅱ";
    this.root.querySelector("#biz-tickets")!.innerHTML = b.products
      .filter((p) => !["delivered", "discarded"].includes(p.state))
      .slice(0, 7)
      .map(
        (p) =>
          `<button class="biz-ticket" data-action="manualTask" data-id="${p.id}"><b>#${p.id} ${esc(p.recipe.name)}</b><span>${p.recipe.parts.map(symbol).join("")}</span><small>${p.state} · ${Math.max(0, Math.ceil(p.deadline - b.time))}s</small></button>`,
      )
      .join("");
    for (const w of b.workers) {
      const el = this.root.querySelector<HTMLElement>("#worker-" + w.id);
      if (el) {
        const p = this.view.project(w.x, 1.6, w.z);
        el.style.left = p.x + "px";
        el.style.top = p.y + "px";
        el.textContent =
          w.name +
          (this.view.overlayMode === "Activity" ? " · " + w.activity : "");
      }
    }
    for (const s of b.stations) {
      const el = this.root.querySelector<HTMLElement>("#biz-" + s.id);
      if (!el) continue;
      const d = equipment(s),
        f = this.view.project(s.x, 0.47, s.z + 0.48);
      el.style.left = f.x + "px";
      el.style.top = f.y + "px";
      el.textContent =
        d.name.replace(" station", "").replace(" counter", "") +
        (s.broken
          ? " ⚠"
          : this.view.overlayMode === "Utilization"
            ? " " +
              fmt(b.time ? (s.busyTime / (b.time * d.capacity)) * 100 : 0) +
              "%"
            : this.view.overlayMode === "Stock" && d.ingredient
              ? " " + b.config.inventory[d.ingredient]
              : "");
      el.classList.toggle("busy", s.occupied > 0);
    }
  }
  async click(e: MouseEvent) {
    const target = e.target as Element,
      button = target.closest<HTMLButtonElement>("[data-action]");
    if (!button) {
      if (target.closest("aside,header,nav,.view-tools,input,select")) return;
      if (this.placement) {
        try {
          const p = this.placement;
          this.b.place(p.type, p.x, p.z, p.rotation, p.id);
          this.placement = undefined;
          this.view.clearPreview();
          this.messageUI("Placement confirmed");
          this.refresh();
        } catch (e) {
          this.messageUI(String((e as Error).message));
        }
        return;
      }
      const pos = this.view.tile(e.clientX, e.clientY);
      if (pos) {
        const w = this.b.workers.find(
          (w) => Math.hypot(w.x - pos.x, w.z - pos.z) < 0.8,
        );
        if (w) this.panel("Employees");
      }
      return;
    }
    const a = button.dataset.action!,
      id = button.dataset.id!,
      b = this.b;
    try {
      switch (a) {
        case "home":
          if (b.phase === "open") b.close();
          if (b.phase !== "open")
            try {
              save(this.slot, b);
            } catch {}
          this.root.hidden = true;
          this.view.leave();
          this.back();
          return;
        case "panel":
          this.panel(button.dataset.tab!);
          return;
        case "dismissPanel":
          this.closePanel();
          return;
        case "guide":
          this.panel("Guide");
          return;
        case "open":
          b.open();
          this.closePanel();
          break;
        case "closeDay":
          b.close();
          break;
        case "pause":
          b.paused = !b.paused;
          break;
        case "nextDay":
          b.nextDay();
          this.savedConfig = clone(b.config);
          this.panel("Build");
          break;
        case "zoomIn":
          this.view.zoom = Math.min(1.8, this.view.zoom + 0.1);
          this.view.resize();
          return;
        case "zoomOut":
          this.view.zoom = Math.max(0.55, this.view.zoom - 0.1);
          this.view.resize();
          return;
        case "left":
          this.view.panX -= 1;
          this.view.resize();
          return;
        case "right":
          this.view.panX += 1;
          this.view.resize();
          return;
        case "workerInspect":
          this.panel("Employees");
          return;
        case "inspect":
          this.selection = id;
          this.panel("Equipment");
          return;
        case "buy":
          b.planning();
          this.placement = { type: id, x: 1, z: 3, rotation: 0 };
          this.showPlacement();
          return;
        case "move":
        case "duplicate": {
          b.planning();
          const s = b.stations.find((s) => s.id === this.selection)!;
          this.placement = {
            type: s.type,
            x: s.x,
            z: s.z,
            rotation: s.rotation,
            id: a === "move" ? s.id : undefined,
          };
          this.showPlacement();
          return;
        }
        case "rotate": {
          const s = b.stations.find((s) => s.id === this.selection)!;
          b.place(s.type, s.x, s.z, (s.rotation + 90) % 360, s.id);
          break;
        }
        case "sell":
          b.sell(this.selection);
          this.panel("Build");
          break;
        case "repair":
          b.repair(this.selection);
          break;
        case "undo":
          b.undo();
          break;
        case "redo":
          b.undo(true);
          break;
        case "expand":
          b.expand(b.config.width + 1, b.config.depth);
          break;
        case "hire":
          b.hire(
            (this.root.querySelector("#hire-role") as HTMLSelectElement)
              .value as Role,
          );
          break;
        case "train":
          b.train(id);
          break;
        case "fire":
          b.dismiss(id);
          break;
        case "stock":
          b.purchase(id, 20);
          break;
        case "chef": {
          const w = b.workers.find((w) => w.id === id)!;
          w.manual = !w.manual;
          this.manual = w.manual ? w.id : undefined;
          this.messageUI(
            w.manual
              ? "Select an order ticket to reserve its next task. Existing work finishes first."
              : "Autonomous control restored",
          );
          break;
        }
        case "manualTask": {
          if (!this.manual) return;
          const w = b.workers.find((w) => w.id === this.manual)!;
          if (w.task) throw Error("Finish the current task first");
          b.schedule(w, +id);
          break;
        }
        case "recipe": {
          b.planning();
          const parts = Array.from(
            this.root.querySelectorAll<HTMLInputElement>("[data-quantity]"),
          ).flatMap((x) =>
            Array(Math.max(0, Math.min(2, +x.value))).fill(x.dataset.quantity),
          );
          if (!parts.includes("Dough") || !parts.includes("Sauce"))
            throw Error("Include dough and sauce");
          b.config.recipes.push({
            id: "custom" + b.config.recipes.length,
            name: (
              this.root.querySelector("#recipe-name") as HTMLInputElement
            ).value.slice(0, 40),
            parts,
            price: 30,
            weight: 1,
            enabled: true,
          });
          break;
        }
        case "save":
          this.slot =
            (this.root.querySelector("#slot-name") as HTMLInputElement).value ||
            "Career 1";
          save(this.slot, b);
          this.messageUI("Saved " + this.slot);
          break;
        case "load":
          this.b = load(id);
          this.slot = id;
          this.savedConfig = clone(this.b.config);
          this.view.b = this.b;
          this.tab = "Saves";
          break;
        case "exportSave":
          this.download(
            "Pizza-Rush-save.json",
            JSON.stringify(snapshot(b), null, 2),
          );
          return;
        case "saveExperiment":
          if (b.phase === "open")
            throw Error("Save the configuration between shifts");
          this.experiments.push({
            id: Date.now().toString(36),
            name: (
              this.root.querySelector("#experiment-name") as HTMLInputElement
            ).value.slice(0, 60),
            config: clone(b.config),
          });
          storeExperiments(this.experiments);
          break;
        case "duplicateExperiment": {
          const original = this.experiments.find((e) => e.id === id)!;
          this.experiments.push({
            ...clone(original),
            id: Date.now().toString(36),
            name: original.name + " copy",
            report: undefined,
          });
          storeExperiments(this.experiments);
          break;
        }
        case "batchExperiment": {
          const ex = this.experiments.find((e) => e.id === id)!;
          for (let i = 1; i <= 3; i++) {
            const copy = {
              ...clone(ex),
              id: Date.now().toString(36) + i,
              name: ex.name + " · seed " + (ex.config.settings.seed + i),
            };
            copy.config.settings.seed += i;
            copy.report = runExperiment(copy);
            this.experiments.push(copy);
            await new Promise((resolve) => setTimeout(resolve, 0));
          }
          storeExperiments(this.experiments);
          break;
        }
        case "loadExperiment": {
          const ex = this.experiments.find((e) => e.id === id)!;
          this.b = new Business("sandbox", ex.config);
          this.savedConfig = clone(ex.config);
          break;
        }
        case "runExperiment": {
          const ex = this.experiments.find((e) => e.id === id)!;
          this.messageUI("Running " + ex.name + "…");
          await new Promise((resolve) => setTimeout(resolve, 20));
          ex.report = runExperiment(ex);
          storeExperiments(this.experiments);
          this.messageUI("Completed " + ex.name);
          break;
        }
        case "resetExperiment":
          this.b = new Business("sandbox", this.savedConfig);
          break;
        case "compare":
          this.panel("Comparison");
          return;
        case "exportJSON":
          this.download(
            "Pizza-Rush-experiments.json",
            JSON.stringify(
              {
                source: "Fictional gameplay measurements",
                experiments: this.experiments,
              },
              null,
              2,
            ),
          );
          return;
        case "exportCSV": {
          const r = this.experiments.filter((e) => e.report);
          const keys = r.length ? Object.keys(r[0].report!) : [];
          const csv = (x: unknown) =>
            '"' +
            String(
              typeof x === "object" ? JSON.stringify(x) : (x ?? ""),
            ).replaceAll('"', '""') +
            '"';
          this.download(
            "Pizza-Rush-experiments.csv",
            [
              ["name", "config", ...keys].map(csv).join(","),
              ...r.map((e) =>
                [e.name, e.config, ...Object.values(e.report!)]
                  .map(csv)
                  .join(","),
              ),
            ].join("\r\n"),
          );
          return;
        }
        case "breakdown":
          b.event("Breakdown");
          break;
        case "rush":
          b.event("Rush");
          break;
      }
      this.refresh();
    } catch (err) {
      this.messageUI((err as Error).message);
    }
  }
  async change(e: Event) {
    const x = e.target as HTMLInputElement,
      b = this.b;
    try {
      if (x.dataset.compare) {
        if (x.checked) this.comparison.add(x.dataset.compare);
        else this.comparison.delete(x.dataset.compare);
        return;
      }
      if (x.id === "speed") {
        this.speed = +x.value;
        return;
      }
      if (x.id === "overlay-mode") {
        this.view.overlayMode = x.value;
        return;
      }
      if (x.dataset.role) {
        b.assign(x.dataset.role, x.value as Role);
        return;
      }
      if (x.dataset.priority) {
        b.workers.find((w) => w.id === x.dataset.priority)!.priority = +x.value;
        return;
      }
      if (x.id === "import-save") {
        const file = x.files?.[0];
        if (file) {
          this.b = restore(JSON.parse(await file.text()));
          this.savedConfig = clone(this.b.config);
          this.refresh();
        }
        return;
      }
      if (
        ["experiment-name", "slot-name", "recipe-name", "hire-role"].includes(
          x.id,
        ) ||
        x.dataset.quantity
      )
        return;
      b.planning();
      if (x.dataset.setting) {
        let n = +x.value;
        if (!Number.isFinite(n) || n < +x.min || n > +x.max)
          throw Error("Value outside allowed range");
        if (x.dataset.setting === "width" || x.dataset.setting === "depth")
          b.expand(
            x.dataset.setting === "width" ? n : b.config.width,
            x.dataset.setting === "depth" ? n : b.config.depth,
          );
        else if (x.dataset.setting.startsWith("station")) {
          const s = b.stations.find((s) => s.id === this.selection)!;
          const k =
            x.dataset.setting === "stationTime"
              ? "time"
              : x.dataset.setting === "stationCapacity"
                ? "capacity"
                : "operating";
          s.overrides = { ...s.overrides, [k]: n };
        } else
          (b.config.settings as unknown as Record<string, number>)[
            x.dataset.setting
          ] = n;
      }
      if (x.dataset.weight)
        b.config.recipes[+x.dataset.weight].weight = Math.max(
          0.1,
          Math.min(10, +x.value),
        );
      if (x.dataset.editRecipe) {
        const r = b.config.recipes[+x.dataset.editRecipe],
          part = x.dataset.part!,
          q = Math.max(0, Math.min(2, Math.floor(+x.value)));
        if (["Dough", "Sauce"].includes(part) && q !== 1)
          throw Error("Use exactly one dough and sauce");
        r.parts = r.parts.filter((n) => n !== part).concat(Array(q).fill(part));
      }
      if (x.dataset.enabled) {
        b.config.recipes[+x.dataset.enabled].enabled = x.checked;
      }
      if (x.dataset.price) {
        if (+x.value < 1 || +x.value > 100) throw Error("Price must be $1–100");
        b.config.recipes[+x.dataset.price].price = +x.value;
      }
      if (x.dataset.workerSkill)
        b.workers.find((w) => w.id === x.dataset.workerSkill)!.skill = Math.max(
          0.5,
          Math.min(3, +x.value),
        );
      if (x.dataset.accuracy)
        b.workers.find((w) => w.id === x.dataset.accuracy)!.accuracy = Math.max(
          0,
          Math.min(1, +x.value),
        );
      if (x.dataset.workerSpeed) {
        b.workers.find((w) => w.id === x.dataset.workerSpeed)!.speed = Math.max(
          1,
          Math.min(10, +x.value),
        );
      }
      if (x.dataset.wage) {
        b.workers.find((w) => w.id === x.dataset.wage)!.wage = Math.max(
          0,
          Math.min(500, +x.value),
        );
      }
      if (x.id === "unlimited") b.config.settings.unlimited = x.checked;
      if (x.id === "events") b.config.settings.events = x.checked;
      if (x.id === "spoilage") b.config.settings.spoilage = x.checked;
      if (x.id === "pattern") b.config.settings.pattern = x.value;
      this.view.b = this.b;
      this.view.rebuild();
      this.labels();
      this.hud();
    } catch (err) {
      this.messageUI((err as Error).message);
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
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  update(dt: number) {
    if (this.root.hidden) return;
    const b = this.b;
    if (!b.paused) {
      this.acc += Math.min(dt, 0.5) * this.speed;
      while (this.acc >= 1 / 30) {
        b.tick();
        this.acc -= 1 / 30;
      }
    }
    this.view.render(Math.min(dt, 0.1));
    if (this.seenPhase !== b.phase) {
      this.seenPhase = b.phase;
      if (b.phase === "closed") {
        try {
          save(this.slot, b);
        } catch (e) {
          this.messageUI("Autosave unavailable. Export from Saves.");
        }
        this.panel("Day closed");
      }
    }
    this.lastHUD += dt;
    if (this.lastHUD > 0.15) {
      this.lastHUD = 0;
      this.hud();
    }
  }
}
