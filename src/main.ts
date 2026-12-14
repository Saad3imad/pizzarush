import { gameHeight } from "./pwa";
import * as T from "three";
import { pickStation } from "./cooking/picking";
import { Interactive as Management } from "./cooking/ui";
import "./management.css";
import "./cooking/style.css";
import { loadChef } from "./rig";
import { View, software } from "./view";
import { Game, levels, Station } from "./game";
import { home, tool, symbol } from "./ui";
import { Campaign } from "./cooking/campaign";
import { prefs, sound, unlock, musicScene } from "./sound";
import "./style.css";
import "./mobile.css";
import "./dough.css";
import { cookingSaves } from "./cooking/campaign";
import { installHelp } from "./pwa";
const root = document.querySelector("main")!;
if (!document.createElement("canvas").getContext("webgl2"))
  root.innerHTML =
    '<div id="overlay"><section class="panel"><h2>Dough & Co. needs WebGL 2</h2>Enable hardware acceleration or try a recent browser.</section></div>';
else boot();
async function boot() {
  const v = new View(await loadChef());
  const stationPicker = new T.Raycaster();
  const manager = new Management(v, menu);
  try {
    if (
      software &&
      !manager.visual.view.mobile.matches &&
      !localStorage.pizzaPrefs
    ) {
      prefs.quality = 0;
      prefs.ratio = 0.5;
    }
  } catch {}
  let g = new Game(),
    mode = "home",
    challenge = false,
    count = 0,
    prev = 0,
    acc = 0,
    lastScore = 0,
    stamp = "",
    pausedFrom = "",
    session = 0;
  type Report = ReturnType<Game["report"]> & {
    round: number;
    date: string;
    challenge: boolean;
  };
  let reports: Report[] = [];
  try {
    reports = JSON.parse(localStorage.pizzaResults || "[]");
  } catch {}
  const el = (id: string) => document.getElementById(id)!;
  const button = (doIt: string, label: string, primary = false) =>
    `<button class="btn ${primary ? "primary" : ""}" data-do="${doIt}">${label}</button>`;
  const link = (action: string, label: string) =>
    `<button class="flat" data-do="${action}">${label}</button>`;
  function panel(html: string) {
    el("overlay")?.remove();
    root.insertAdjacentHTML(
      "beforeend",
      '<div id="overlay"><section class="panel">' + html + "</section></div>",
    );
  }
  function apply() {
    v.quality = prefs.quality;
    v.ratio = prefs.ratio;
    v.resize();
  }
  function menu() {
    musicScene(0, false);
    document.body.className = "";
    mode = "home";
    root.innerHTML = home;
    const start = document.getElementById("home")!;
    const saved = cookingSaves()["Career 1"];
    start.className = "launch";
    start.innerHTML = `<div class="wordmark"><small>NEIGHBORHOOD PIZZERIA</small><strong>Dough</strong><em>&amp; Co.</em></div>
    <div class="start-stack">${saved ? '<button class="go" data-do="continueCareer">Continue · Day ' + Number(saved.shift) + "</button>" : ""}
    <button class="${saved ? "" : "go"}" data-do="${saved ? "newShop" : "career"}">${saved ? "New career" : "Start cooking"} <span>›</span></button>
    <button data-do="more">More ways to play</button><button class="credit" data-do="credits">Credits &amp; Education</button></div>`;
    const city = manager.visual;
    city.view.menu = true;
    city.view.recenter();
    city.view.build = false;
    const preview = new Campaign();
    if (saved?.config.brand) preview.config.brand = saved.config.brand;
    city.enter(preview);
    city.render(0);
  }
  function choose() {
    mode = "choose";
    panel(
      "<h1>Choose a kitchen</h1>" +
        levels
          .map(
            (n, i) =>
              `<button class="btn level" data-do="${i + 1}"><b>${i + 1}</b>${n}<small>60 sec</small></button>`,
          )
          .join("") +
        button("all", "Full challenge • All 3 kitchens", true) +
        link("home", "Back"),
    );
  }
  function settings() {
    pausedFrom = mode;
    mode = "settings";
    panel(
      `<h1>Settings</h1><label>Master<input type="range" data-key="master" value="${prefs.master}"></label><label>Environment<input type="range" data-key="environment" value="${prefs.environment}"></label><label>Sound effects<input type="range" data-key="effects" value="${prefs.effects}"></label><label>Music<input type="range" data-key="music" value="${prefs.music}"></label><label>Graphics<select data-key="quality"><option value="0">Low</option><option value="1">Medium</option><option value="2">High</option></select></label><label>Render scale<input type="range" data-key="ratio" min=".5" max="2" step=".25" value="${prefs.ratio}"></label>${installHelp()}${button("close", "Done", true)}${location.protocol !== "file:" && document.querySelector("meta[name=kit]") ? '<div class="downloads"><a download href="Dough-Co.html">Save offline game</a><a download href="Dough-Co.zip">Source &amp; guide</a></div>' : ""}`,
    );
    root.querySelector("select")!.value = "" + prefs.quality;
  }
  root.oninput = (e) => {
    let x = e.target as HTMLInputElement;
    prefs[x.dataset.key as keyof typeof prefs] = +x.value;
    if (x.dataset.key === "ratio" || x.dataset.key === "quality") {
      apply();
      if (manager.visual.view.active) {
        manager.visual.view.reduced = false;
        manager.visual.view.resize();
        if (x.dataset.key === "quality") manager.visual.view.rebuild();
      }
    }
    try {
      localStorage.pizzaPrefs = JSON.stringify(prefs);
    } catch {}
  };
  function start(level: number, practice = false) {
    document.body.className = "game";
    manager.visual.leave();
    g = new Game(level, practice);
    g.sound = sound;
    v.load(g);
    mode = "playing";
    count = practice ? 0 : 3;
    acc = 0;
    prev = performance.now();
    stamp = "";
    lastScore = 0;
    root.innerHTML = `<section id="hud"><div class="top"><div class="pill"><b>${practice ? "Practice" : level + " / 3"}</b>${levels[level - 1]}</div><div class="time" id="clock"></div><div class="pill"><b id="score">0</b> pts</div><div class="pill"><b id="served">0</b> served</div>${tool("pause")}</div><div id="tickets"></div><div id="labels">${g.stations.map((s, i) => `<button aria-label="${s.name}" class="station" id="s${i}" data-station="${s.name}"></button>`).join("")}</div><div class="bottom" id="held"></div><div id="hint"></div><div id="note"></div><div id="count"></div></section>`;
    sound(count ? "tick" : "order");
    v.render(0);
    hud();
    prev = performance.now();
  }
  function pause() {
    mode = "pause";
    g.paused = true;
    panel(
      "<h1>Paused</h1>" +
        button("resume", "Resume", true) +
        button("restart", "Restart kitchen") +
        (g.practice ? button("end", "Finish practice") : "") +
        button("settings", "Settings") +
        link("home", "Main menu"),
    );
  }
  function finish() {
    mode = "results";
    g.done = true;
    const r = {
      ...g.report(),
      round: reports.length + 1,
      date: new Date().toISOString(),
      challenge,
    };
    const old = reports.filter((t) => !t.practice).at(-1);
    reports.push(r);
    try {
      localStorage.pizzaResults = JSON.stringify(reports);
    } catch {}
    const delta = old ? r.score - old.score : 0;
    if (challenge) session += g.score;
    panel(`<h2>${g.practice ? "Practice" : levels[g.level - 1]}</h2><div class="result">${g.score} points</div>
 ${!g.practice && old ? `<p>${delta >= 0 ? "+" : ""}${delta} vs. last round · ${levels[old.level - 1]}</p>` : ""}
 ${challenge ? "<p>Challenge total · " + session + "</p>" : ""}
 <div class="stats">${[
   ["Correct", r.correct],
   ["Incorrect", r.incorrect],
   ["Expired", r.expired],
   ["Burned", r.burned],
   ["Avg. time", r.correct ? r.meanThroughputSeconds.toFixed(1) + "s" : "—"],
   ["Wasted items", r.waste],
 ]
   .map(([k, n]) => `<span>${k} <b>${n}</b></span>`)
   .join("")}</div>
 <div class="row">${button("restart", "Replay")}${g.level < 3 ? button("next", g.practice ? "Play level 1" : "Next level", true) : ""}${button("home", "Main menu")}</div>
 ${link("json", "Export JSON")}${link("csv", "Export CSV")}`);
  }
  function download(kind: string) {
    const keys = Object.keys(reports[0]),
      data =
        kind === "json"
          ? JSON.stringify(reports, null, 2)
          : [
              keys.join(","),
              ...reports.map((r) =>
                Object.values(r)
                  .map((x) => JSON.stringify(x))
                  .join(","),
              ),
            ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([data], {
        type: kind === "json" ? "application/json" : "text/csv",
      }),
    );
    a.download = "Dough-Co-simulated." + kind;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  root.onclick = (e) => {
    unlock();
    const b = (e.target as Element).closest("button")?.dataset,
      k = b?.do;
    if (k) {
      sound("pop");
      switch (k) {
        case "credits":
          return panel(
            "<h1>Credits &amp; Education</h1><p>Sa&#39;ad Younis<br>Instructor · Raed Handal</p><p>BUSA315 · Operations Management</p>" +
              button("om", "OM Demonstration", true) +
              link("home", "Back"),
          );
        case "more":
          return panel(
            "<h1>Play your way</h1>" +
              button("sandbox", "Sandbox", true) +
              button("practice", "Manual practice") +
              button("play", "Original challenges") +
              button("credits", "Credits & Education") +
              link("home", "Back"),
          );
        case "newShop":
          return panel(
            "<h1>Start fresh?</h1><p>Saving a new career will replace this device’s Dough &amp; Co. campaign.</p>" +
              button("career", "Start fresh", true) +
              link("home", "Keep my career"),
          );
        case "om":
        case "career":
        case "sandbox":
        case "continueCareer":
          try {
            manager.start(
              k === "om" || k === "sandbox" ? "sandbox" : "career",
              k === "continueCareer",
              k === "om",
            );
            mode = "management";
            root.innerHTML = "";
          } catch (e) {
            panel(
              (e instanceof Error && e.message === "Bankrupt"
                ? "<h2>Restaurant closed</h2><p>Two consecutive negative balances ended this career. Choose New Career to try again.</p>"
                : "<h2>No cooking career saved yet</h2><p>Start New Career. Previous challenge records and older business saves are preserved separately.</p>") +
                button("home", "Back"),
            );
          }
          return;
        case "play":
          return choose();
        case "practice":
          challenge = false;
          return start(1, true);
        case "home":
          return menu();
        case "settings":
          return settings();
        case "close":
          if (pausedFrom === "pause") pause();
          else {
            mode = "home";
            el("overlay").remove();
          }
          return;
        case "fullscreen":
          if (document.fullscreenElement) void document.exitFullscreen();
          else document.documentElement.requestFullscreen?.().catch(() => {});
          return;
        case "pause":
          return pause();
        case "resume":
          mode = "playing";
          g.paused = false;
          el("overlay").remove();
          prev = performance.now();
          return;
        case "restart":
          if (challenge && mode === "results") session -= g.score;
          return start(g.level, g.practice);
        case "end":
          return finish();
        case "json":
        case "csv":
          return download(k);
        case "next":
          return start(g.practice ? 1 : g.level + 1);
        default:
          session = 0;
          challenge = k === "all";
          return start(challenge ? 1 : +k);
      }
    }
    if (mode !== "playing" || count > 0) return;
    if (b?.station) g.click(b.station);
    else if (b?.order) g.click("Serve", +b.order);
    else {
      stationPicker.setFromCamera(
        new T.Vector2(
          (e.clientX / innerWidth) * 2 - 1,
          1 - (e.clientY / gameHeight) * 2,
        ),
        v.camera,
      );
      const hit = pickStation(
        stationPicker.ray,
        g.stations.map((s) => ({
          id: s.name,
          type: "prep",
          x: s.x,
          z: s.z,
          rotation: 0,
          broken: false,
          occupied: 0,
          busyTime: 0,
          bases: [],
        })),
      );
      if (hit) g.click(hit.id);
    }
  };
  window.onkeydown = (e) => {
    if (e.key === "Escape") {
      if (mode === "playing") pause();
      else if (mode === "pause")
        root.querySelector<HTMLButtonElement>("[data-do=resume]")!.click();
      else if (mode === "settings")
        root.querySelector<HTMLButtonElement>("[data-do=close]")!.click();
      else if (mode === "choose") menu();
    }
  };
  document.onvisibilitychange = () => {
    prev = performance.now();
    if (document.hidden && mode === "playing") pause();
  };
  function hint() {
    const h = g.held,
      s = g.stations.find((s) => s.name === g.active)!,
      o = g.stations.find((s) => s.name.startsWith("Oven") && s.p);
    if (h) {
      if (
        typeof h === "object" &&
        h.state === "raw" &&
        g.level === 3 &&
        h.parts.length === 3
      )
        return "Click an empty prep table to add toppings";
      if (typeof h === "string") {
        if (!s.p && h !== "Dough")
          return "Click Bin to discard, then collect dough";
        if (s.p && h === "Dough")
          return "Take dough to an empty table or click Bin";
        return "Click " + g.active + " to add " + h.toLowerCase();
      }
      return (
        {
          raw: "Click an empty oven to bake",
          ready: "Click Box to package",
          boxed: "Click Serve or a matching ticket",
          burned: "Discard the burned pizza in the bin",
        } as Record<string, string>
      )[h.state];
    }
    if (o)
      return o.p!.state === "baking"
        ? "Baking… click the oven when ready"
        : "Click the oven to collect your pizza";
    if (s.p && s.p.state !== "raw")
      return "Click " + g.active + " to pick up your pizza";
    if (!s.p)
      return g.level === 3
        ? "PizzaFlow gives dough, sauce & cheese. Click when empty to restock."
        : "Click Dough, then Prep A to start";
    if (
      g.practice &&
      g.orders[0] &&
      s.p.parts.some((x) => !g.orders[0].parts.includes(x))
    )
      return "Pick up the wrong pizza and click Bin to restart it";
    const missing = g.orders[0]?.parts.filter(
      (x, i, a) =>
        a.slice(0, i + 1).filter((y) => y === x).length >
        s.p!.parts.filter((y) => y === x).length,
    );
    return missing?.length
      ? "Click " + missing[0] + ", then " + g.active
      : "Click " + g.active + " to pick up your pizza";
  }
  function hud() {
    const h = g.held;
    el("clock").textContent = g.practice
      ? "∞"
      : g.time < 1
        ? "1:00"
        : "0:" + String(Math.ceil(60 - g.time)).padStart(2, "0");
    el("clock").style.color = !g.practice && g.time >= 55 ? "#ff7552" : "";
    if (lastScore !== g.score) {
      lastScore = g.score;
      el("score").textContent = "" + g.score;
      el("score").animate([{ scale: "1.4" }, { scale: "1" }], 260);
    }
    el("served").textContent = "" + g.stats.correct;
    const heldHTML = `<b>${g.active}</b> · Holding ${!h ? "nothing" : typeof h === "string" ? h : h.state + " pizza"} ${g.queue.length ? " → " + g.queue[0].s.name + (g.queue.length > 1 ? " +" + (g.queue.length - 1) : "") : ""}`;
    if (el("held").innerHTML !== heldHTML) el("held").innerHTML = heldHTML;
    el("hint").textContent =
      g.practice || (!g.stats.correct && g.time < 24) ? hint() : "";
    el("note").textContent = g.time < g.until ? g.note : "";
    el("note").className = /ready|Delivered|restocked/.test(g.note)
      ? "good"
      : "";
    el("count").style.display = count > 0 ? "grid" : "none";
    el("count").textContent = "" + Math.ceil(count);
    const key = g.orders.map((o) => o.id).join();
    if (stamp !== key) {
      stamp = key;
      for (const b of el("tickets").querySelectorAll("button"))
        if (!g.orders.some((o) => o.id === +b.dataset.order!)) b.remove();
      for (const o of g.orders)
        if (!el("ticket" + o.id))
          el("tickets").insertAdjacentHTML(
            "beforeend",
            `<button id="ticket${o.id}" class="ticket" data-order="${o.id}" title="${o.parts.join(" + ")}"><strong>${o.name}</strong><div>${o.parts.map(symbol).join("")}</div><i></i></button>`,
          );
    }
    for (const o of g.orders) {
      const f = g.practice ? 1 : 1 - (g.time - o.at) / g.patience,
        i = el("ticket" + o.id).querySelector("i")!;
      i.style.width = f * 100 + "%";
      i.style.background =
        f > 0.45 ? "#64b64c" : f > 0.22 ? "#ffa721" : "#ed4634";
    }
    g.stations.forEach((s, i) => {
      let [x, y] = v.project(s.x, 0.51, s.z + 0.49),
        b = el("s" + i);
      b.style.left = x + "px";
      b.style.top = y + "px";
      let title = s.name;
      if (title === "PizzaFlow") title += g.stock ? " ×" + g.stock : " +2";
      const p = s.p;
      if (p && title.startsWith("Prep")) b.title = p.parts.join(" + ");
      else b.title = "";
      if (p && title.startsWith("Oven")) {
        let f = (g.time - p.times.baking) / 5;
        title =
          p.state === "baking"
            ? Math.ceil(5 - 5 * f) + "s"
            : p.state === "ready"
              ? "Ready!"
              : "Burned";
        title +=
          '<i style="width:' +
          Math.max(0, (f < 1 ? f : 2 - f) * 100) +
          "%;background:" +
          (f < 1 ? "orange" : "red") +
          '"></i>';
      }
      if (b.dataset.title !== title) {
        b.dataset.title = title;
        b.innerHTML = title;
      }
      b.className =
        "station " +
        (g.queue.some((j) => j.s === s)
          ? "queued"
          : s.name === g.active
            ? "current"
            : p?.state === "ready"
              ? "ready"
              : "");
    });
  }
  function frame(now: number) {
    const dt = Math.max(0, (now - prev) / 1000);
    prev = now;
    if (mode === "management") {
      manager.update(dt);
    } else if (mode === "playing") {
      if (count > 0) {
        const n = Math.ceil(count);
        count = Math.max(0, count - dt);
        if (n !== Math.ceil(count)) sound(count ? "tick" : "order");
      } else {
        const before = Math.ceil(60 - g.time);
        acc += dt;
        while (acc >= 1 / 60 && !g.done) {
          g.tick(1 / 60);
          acc -= 1 / 60;
        }
        if (
          !g.practice &&
          before <= 6 &&
          before !== Math.ceil(60 - g.time) &&
          !g.done
        )
          sound("tick");
      }
      v.render(dt);
      hud();
      if (g.done) finish();
    } else if (
      mode === "home" ||
      (mode === "settings" && manager.visual.view.active)
    )
      manager.visual.render(Math.min(dt, 0.1));
    requestAnimationFrame(frame);
  }
  apply();
  menu();
  prev = performance.now();
  requestAnimationFrame(frame);
}
