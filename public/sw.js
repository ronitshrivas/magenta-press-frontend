const CACHE = "magentapress-static-v1";
self.addEventListener("install", event => { event.waitUntil(self.skipWaiting()); });
self.addEventListener("activate", event => { event.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
    return;
  }
  if (["image", "font", "style", "script"].includes(request.destination)) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const cached = await cache.match(request);
      const path = new URL(request.url).pathname;
      if (cached && (path.startsWith("/_next/static/") || /^\/api\/media\/uploads\/[a-f0-9]{32}\./i.test(path))) {
        return cached;
      }
      const network = fetch(request).then(response => {
        if (response.ok) cache.put(request, response.clone()).catch(() => {});
        return response;
      });
      if (!cached) return network;
      network.catch(() => {});
      return cached;
    }));
  }
});
