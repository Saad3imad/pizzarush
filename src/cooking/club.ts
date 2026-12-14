import { Campaign } from "./campaign";
import {
  districts,
  layouts,
  layout,
  priceOf,
  repOf,
  level,
  upgrade,
  fresh,
  events,
  tune,
} from "./district";
import { equipment } from "../sim/catalog";
import { sound } from "../sound";
const safe = (v: string) => v.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const btn = (act: string, title: string, i = 0) =>
  `<button data-action="club" data-op="${act}" data-id="${i}">${title}</button>`;
const panel = (title: string) =>
  `<button data-action="panel" data-tab="${title}">${title}</button>`;
export function page(c: Campaign, tab: string, selected: string, html: string) {
  const b = c.config.brand;
  if (!b) return html;
  const d = districts[b.site];
  const status = `<section class="ledger"><b>Level ${level(b)} · ${b.xp % 100}/100 XP</b><progress value="${b.xp % 100}" max="100"></progress>♥ ${b.rep} reputation　★ ${b.stars}　$${Math.floor(c.money)}</section>`;
  if (tab === "Welcome")
    return `<div class="postcard"><small>DOUGH & CO.　/　${d[1]}</small><h2>${d[0]}</h2><p>${d[2]} · ${events[(c.shift - 1) % events.length]}</p></div>${status}<p>Tap stations in sequence. Your chef remembers up to ten taps. Follow the gold ring for your first cheese pizza.</p><p>Pinch to zoom. Drag to explore. Tap the camera to rotate or return to your chef.</p><label>Shift length<select data-setting="duration">${[240, 270, 300].map((t) => `<option value="${t}" ${c.config.settings.duration === t ? "selected" : ""}>${t / 60} min</option>`).join("")}</select></label><button class="red-button" data-action="dismiss">Open the kitchen</button>`;
  if (tab === "Districts")
    return (
      status +
      cityMap(b) +
      `<p>Buy a location with cash once your reputation qualifies. Return to any owned kitchen for free.</p><div class="districts">${districts.map(([name, title, rule, , , color, cap], i) => `<article id="district-${i}" style="--local:#${color.toString(16).padStart(6, "0")}"><strong>${i + 1} · ${name}</strong><small>${title} · ${cap} tiers<br>${rule}</small>${i === b.site ? "Current restaurant" : btn("visit", b.branches[i] ? "Visit" : "♥ " + repOf(i) + " · $" + priceOf(i), i)}</article>`).join("")}</div>`
    );
  if (tab === "Studio") {
    const field = (k: string, label: string, values: string[], v: number) =>
      `<label>${label}<select id="studio-${k}">${values.map((n, i) => `<option value="${i}" ${v === i ? "selected" : ""}>${n}</option>`).join("")}</select></label>`;
    const colors = ["House", "Sea glass", "Paprika", "Mulberry", "Honey"];
    return (
      `<p>Sign & chef</p><label>Storefront<input maxlength="18" id="studio-name"></label><label>Chef<input maxlength="12" id="studio-chef"></label>` +
      field("skin", "Skin", ["Peach", "Honey", "Umber", "Cocoa"], b.skin) +
      field(
        "hair",
        "Hair",
        ["Espresso", "Chestnut", "Gold", "Silver"],
        b.hair,
      ) +
      field(
        "beard",
        "Style",
        ["Clean shave", "Moustache", "Curly beard"],
        b.beard,
      ) +
      field("hat", "Hat", ["Classic", "Beret", "Crown ★ 3"], b.hat) +
      field("apron", "Apron", colors, b.apron) +
      field("trim", "Walls & sign", colors, b.trim) +
      field("floor", "Floor", colors, b.floor) +
      field(
        "decor",
        "Furniture",
        ["House", "Bistro", "Garden", "Golden lights ★ 2"],
        b.decor,
      ) +
      btn("style", "Save design") +
      `<p>Floor plans · $35 each. Existing equipment must fit. For a custom kitchen, use Build to move individual stations.</p>` +
      layouts.map((n, i) => btn("layout", n, i)).join("")
    );
  }
  if (tab === "Club")
    return (
      status +
      `<p>${d[0]} · ${events[(c.shift - 1) % events.length]}</p>` +
      ["Studio", "Growth", "Assistants", "Recipes", "Supplies", "Save"]
        .map(panel)
        .join("") +
      `<p>Maintenance · ${b.clean} shifts since cleaning. After three, work takes longer.</p>` +
      btn("wash", "Clean & service · $12") +
      btn("ad", b.ads ? "Campaign active" : "Advertise · $15") +
      btn(
        "endless",
        b.endless ? "Return to timed shifts" : "Survival · 3 missed orders",
      ) +
      `<p>Daily · Serve 4 pizzas<br>Weekly · Serve 10 in one shift<br>Secret · Serve 5 without waste</p><p>Best streak · ${b.best}<br>Badges · ${safe(b.awards.join(", ")) || "None yet"}<br>Guests served · ${safe(b.collection.join(", ")) || "No guests yet"}</p>`
    );
  if (tab === "Station") {
    const f = c.config.fixtures.find((f) => f.id === selected)!;
    const t = f.tier || 1;
    return (
      `<p>Tier ${t} / ${d[6]} · ${equipment(f).time.toFixed(2)}s</p>` +
      (t >= d[6]
        ? "Top tier"
        : btn("upgrade", "Upgrade · $" + t * 55 + " · Lv " + t)) +
      html
    );
  }
  if (tab === "Results")
    return status + "<p>" + safe(b.summary) + "</p>" + html;
  if (tab === "Growth")
    return (
      status +
      panel("Districts") +
      panel("Club") +
      panel("Studio") +
      html
        .replaceAll("Level ", "Shop stage ")
        .replace(
          "New benefits unlock every two shifts and still cost money.",
          "The shop catalog grows every two shifts. XP levels unlock individual station upgrades.",
        )
    );
  return html;
}
export function operate(
  c: Campaign,
  op: string,
  i: number,
  selected: string,
  el: HTMLElement,
) {
  const b = c.config.brand!;
  const pay = (n: number) => {
    if (c.money < n) throw Error("Earn $" + Math.ceil(n - c.money) + " more");
    c.money -= n;
  };
  if (op === "visit") {
    const saved = b.branches[i];
    if (!saved && b.rep < repOf(i))
      throw Error("Reach " + repOf(i) + " reputation first");
    const next = saved ? Campaign.restore(saved) : new Campaign();
    const snapshot = c.snapshot();
    delete snapshot.config.brand;
    if (!saved) pay(priceOf(i));
    b.local[b.site] = { layout: b.layout, clean: b.clean, ads: b.ads };
    b.branches[b.site] = snapshot;
    delete b.branches[i];
    b.site = i;
    next.config.brand = b;
    next.money = c.money;
    next.builder.cash = c.money;
    if (!saved) layout(next.config, [0, 1, 2, 3, 4, 5, 6, 9, 7, 8][i], true);
    Object.assign(
      b,
      b.local[i] || {
        layout: [0, 1, 2, 3, 4, 5, 6, 9, 7, 8][i],
        clean: 0,
        ads: false,
      },
    );
    tune(next.config, next.shift);
    sound("finish");
    return next;
  }
  if (op === "style") {
    const value = (k: string) =>
      el.querySelector<HTMLInputElement>("#studio-" + k)!.value;
    const cost =
      Number(+value("hat") === 2 && !b.awards.includes("Crown")) * 3 +
      Number(+value("decor") === 3 && !b.awards.includes("Lights")) * 2;
    if (cost > b.stars)
      throw Error("Earn " + cost + " stars to unlock this look");
    b.stars -= cost;
    b.name = value("name").trim() || "Dough & Co.";
    b.chef = value("chef").trim() || "Chef";
    for (const key of [
      "skin",
      "hair",
      "beard",
      "hat",
      "apron",
      "trim",
      "floor",
      "decor",
    ] as const)
      b[key] = +value(key);
    if (b.hat === 2 && !b.awards.includes("Crown")) b.awards.push("Crown");
    if (b.decor === 3 && !b.awards.includes("Lights")) b.awards.push("Lights");
  }
  if (op === "upgrade") {
    const f = c.config.fixtures.find((f) => f.id === selected)!,
      t = f.tier || 1;
    if (t >= districts[b.site][6] || level(b) < t)
      throw Error("Reach level " + t + " first");
    pay(55 * t);
    upgrade(c.config, selected);
  }
  if (op === "wash") {
    pay(12);
    b.clean = 0;
  }
  if (op === "ad" && !b.ads) {
    pay(15);
    b.ads = true;
  }
  if (op === "endless") b.endless = !b.endless;
  if (op === "layout") {
    if (c.money < 35) throw Error("Need $35");
    layout(c.config, i);
    pay(35);
  }
  c.builder.cash = c.money;
  sound("ding");
  return c;
}
export function enroll(c: Campaign) {
  c.config.brand = fresh();
  tune(c.config, 1);
}
function cityMap(b: ReturnType<typeof fresh>) {
  const dots = [
    [14, 80],
    [40, 81],
    [65, 79],
    [89, 63],
    [63, 57],
    [35, 55],
    [11, 42],
    [34, 21],
    [60, 20],
    [87, 18],
  ];
  return `<div class="city-map"><svg viewBox="0 0 340 220" preserveAspectRatio="none">
 <defs><pattern id="blocks" width="62" height="52" patternUnits="userSpaceOnUse" patternTransform="rotate(-13)">
 <rect fill="#d8c59e" width="62" height="52"/><rect x="3" y="2" rx="6" width="56" height="44" fill="#9fc18b"/>
 <path d="M10 8h19v30H10zM35 9h16v12H35zM35 25h16v13H35z" fill="#edcf97" stroke="#be835a" stroke-width="2"/></pattern></defs>
 <rect width="340" height="220" fill="url(#blocks)"/>
 <path d="M-12 14Q90 100 176 80T324 229" fill="none" stroke="#6ebfbf" stroke-width="23"/>
 <polyline points="${dots.map(([x, y]) => [x * 3.4, y * 2.2].join(",")).join(" ")}" fill="none" stroke="#fff7de" stroke-width="10" stroke-linejoin="round"/>
 </svg>${dots.map(([x, y], i) => `<button data-action="pin" data-id="${i}" style="left:${x}%;top:${y}%" class="${b.site === i ? "here" : b.branches[i] ? "owned" : ""}" aria-label="${districts[i][0]}">${i + 1}</button>`).join("")}</div>`;
}
