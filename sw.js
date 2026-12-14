// Vite inserts the digest of the complete game and icon set on each build.
const prefix = "pizza-rush:" + self.registration.scope + ":";
const current = prefix + "a3b9ca5479d7704c";
const base = self.registration.scope;
const assets = [
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "apple-touch-icon.png",
  "maskable.png",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(current);
      await cache.addAll(
        assets.map(
          (name) => new Request(new URL(name, base), { cache: "reload" }),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await Promise.all(
        (await caches.keys())
          .filter((k) => k.startsWith(prefix) && k !== current)
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(base)) return;
  const name = request.url.slice(base.length).split("?")[0] || "index.html";
  if (!assets.includes(name)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(current);
      const cached = await cache.match(new URL(name, base));
      if (name === "index.html" && request.mode === "navigate") {
        try {
          const response = await fetch(request, { cache: "no-cache" });
          if (
            response.ok &&
            response.headers.get("content-type")?.includes("text/html")
          )
            return response;
          if (!cached) return response;
        } catch {}
      }
      return cached || fetch(request);
    })(),
  );
});
