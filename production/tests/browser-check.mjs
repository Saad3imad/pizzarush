import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, mkdirSync } from "node:fs";
const web = process.env.BROWSER === "webkit";
const dir = process.env.ARTIFACTS || "../work";
mkdirSync(dir, { recursive: true });
const host = createServer((req, res) => {
  const name = req.url.split("?")[0].slice(1) || "index.html";
  if (!/^(index\.html|manifest\.webmanifest|sw\.js|[\w-]+\.png)$/.test(name))
    return res.writeHead(404).end();
  res.setHeader(
    "Content-Type",
    name.endsWith(".js")
      ? "text/javascript"
      : name.endsWith(".html")
        ? "text/html; charset=utf-8"
        : name.endsWith(".png")
          ? "image/png"
          : "application/manifest+json",
  );
  res.end(readFileSync("dist/" + name));
});
await new Promise((resolve) => host.listen(0, "127.0.0.1", resolve));
const url = "http://127.0.0.1:" + host.address().port + "/";
const b = web
  ? await webkit.launch()
  : await chromium.launch({
      executablePath: process.env.CHROMIUM,
      args: ["--enable-unsafe-swiftshader"],
    });
try {
  for (const h of process.env.HEIGHT
    ? [Number(process.env.HEIGHT)]
    : [793, 852]) {
    const context = await b.newContext({
      hasTouch: true,
      isMobile: true,
      screen: { width: 393, height: 852 },
      viewport: { width: 393, height: h },
      deviceScaleFactor: Number(process.env.DPR || 1),
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
    });
    const p = await context.newPage(),
      errors = [];
    p.on("pageerror", (e) => {
      errors.push(String(e));
      console.log(e);
    });
    p.on("console", (m) => {
      if (m.type() !== "debug") console.log(m.text().slice(0, 180));
    });
    p.setDefaultTimeout(42000);
    await p.addInitScript(
      ({ standalone }) => {
        Object.defineProperty(navigator, "standalone", { value: standalone });
        const add = () => {
          document.documentElement.style.setProperty("--top", "59px");
          document.documentElement.style.setProperty("--bottom", "34px");
        };
        if (document.documentElement) add();
        else
          document.addEventListener(
            "DOMContentLoaded",
            () => {
              add();
              window.dispatchEvent(new Event("resize"));
            },
            { once: true },
          );
      },
      { standalone: !web },
    );
    await p.goto(url);
    const ctrl = (name) => p.getByRole("button", { name, exact: true }).first();
    const tap = async (name) => {
      await ctrl(name).tap();
    };
    const shot = async (name) => {
      await p.screenshot({
        scale: "css",
        path: dir + "/" + (web ? "webkit-" : "") + name + "-" + h + ".png",
      });
    };
    const text = () => p.locator("body").innerText();
    await p.waitForSelector(
      '[aria-label="Start cooking"],[aria-label="Retry"]',
    );
    if (await ctrl("Retry").isVisible()) {
      console.log(
        "GL startup",
        await p.evaluate(() => [
          !!document.createElement("canvas").getContext("webgl2"),
          location.origin,
          navigator.userAgent,
        ]),
      );
      await tap("Retry");
      await ctrl("Start cooking").waitFor();
    }
    await p.waitForTimeout(500);
    console.log("title", h, await text());
    await tap("Start cooking");
    await p.getByLabel("Restaurant name").fill("Basil Street");
    await p.getByLabel("Restaurant name").press("Enter");
    await p.getByLabel("Restaurant name").blur();
    await tap("Open the shutters");
    await ctrl("Start shift").waitFor();
    async function dock() {
      const frame = await p.evaluate(() => [
        screen.height,
        innerHeight,
        visualViewport.height,
        document.querySelector("canvas").getBoundingClientRect().bottom,
      ]);
      console.log("bounds", frame);
      assert.equal(frame[3], h);
      assert.equal(frame[2], h);
      for (const label of ["Kitchen", "Build", "Team", "City", "Studio"]) {
        const r = await ctrl(label).evaluate((el) => {
          const { left, right, top, bottom, width, height } =
            el.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(el.lastElementChild);
          const points = [
            [left + 5, top + 5],
            [left + 5, bottom - 5],
            [right - 5, top + 5],
            [right - 5, bottom - 5],
            [(left + right) / 2, (top + bottom) / 2],
          ];
          return [
            width,
            height,
            top,
            bottom,
            range.getBoundingClientRect().bottom,
            points.every(([x, y]) =>
              el.contains(document.elementFromPoint(x, y)),
            ),
          ];
        });
        console.log(label, r);
        assert.ok(
          r[0] >= 44 &&
            r[1] >= 44 &&
            r[2] >= 59 &&
            r[3] <= h - 34 &&
            r[4] <= h - 34 &&
            r[5],
        );
        await tap(label);
        await p.getByRole("heading", { name: label, exact: true }).waitFor();
        await tap("Close");
        await ctrl("Close").waitFor({ state: "hidden" });
      }
    }
    await shot("dock");
    await dock();
    if (!web) {
      await p.setViewportSize({ width: 852, height: 393 });
      await p.waitForFunction(
        () =>
          document.querySelector("canvas").getBoundingClientRect().height ===
          393,
      );
      await p.setViewportSize({ width: 393, height: h });
      await p.waitForFunction(
        (h) =>
          document.querySelector("canvas").getBoundingClientRect().height === h,
        h,
      );
    }
    if (web || process.env.DOCK_ONLY) {
      await context.close();
      continue;
    }
    await tap("Start shift");
    await ctrl("Pause").waitFor();
    await p.waitForTimeout(1800);
    await shot("shift");
    const mid = 59 + (h - 93) * 0.536,
      scale = Math.min(393 / 6.95, (h - 93) / 11.95);
    const stations = [
      [-2.12, 2.1],
      [0, 2.1],
      [-2.55, -0.4],
      [2.55, -0.4],
      [0, -1.26],
      [2.12, 2.1],
      [0.6, 3.55],
    ];
    async function station(i) {
      const [x, z] = stations[i];
      await p.touchscreen.tap(
        196.5 + x * scale,
        mid +
          (z * Math.sin(0.72) - (i === 4 ? 1.6 : 1.22) * Math.cos(0.72)) *
            scale,
      );
    }
    await tap("Camera controls");
    await tap("Zoom in");
    await tap("Rotate kitchen");
    await tap("Center");
    await tap("Camera controls");
    await p.waitForTimeout(1250);
    for (const i of [0, 1, 2, 1, 3, 1, 1, 4]) await station(i);
    await p.evaluate(() => {
      Object.defineProperty(document, "visibilityState", {
        value: "hidden",
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await ctrl("Resume").waitFor();
    await p.evaluate(() => {
      delete document.visibilityState;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await tap("Resume");
    console.log("queued", await text());
    await shot("queued");
    await p
      .getByText("Ready", { exact: true })
      .first()
      .waitFor({ timeout: 110000 });
    await shot("ready");
    console.log("ready", await text());
    for (const i of [4, 5, 6]) await station(i);
    await p.getByText(/#2 ·/).first().waitFor({ timeout: 55000 });
    await tap("Pause");
    await ctrl("Resume").waitFor();
    assert.match(await text(), /Pizzas served\s*1/);
    console.log("served", await text());
    await tap("Finish shift");
    await ctrl("Collect & continue").waitFor();
    await shot("results");
    await tap("Collect & continue");
    await dock();
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await context.setOffline(true);
    await p.reload();
    await ctrl("Continue · Day 2").waitFor();
    console.log("offline day 2 passed", h);
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await b.close();
  host.close();
}
