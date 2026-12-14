const prefix = "basil-street:" + self.registration.scope + ":",
  key = prefix + "DIGEST";
const assets = [
  "index.html",
  "touch.png",
  "manifest.webmanifest",
  "app-192.png",
  "app-512.png",
  "maskable.png",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((cache) =>
        cache.addAll(
          assets.map(
            (s) =>
              new Request(new URL(s, self.registration.scope), {
                cache: "reload",
              }),
          ),
        ),
      ),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k !== key && k.startsWith(prefix)) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope))
    return;
  const filename =
    req.url.slice(self.registration.scope.length).split("?")[0] || "index.html";
  if (assets.includes(filename))
    event.respondWith(
      caches
        .open(key)
        .then(async (cache) => (await cache.match(filename)) || fetch(req)),
    );
});
