const CACHE_PREFIX = "wine-ratings-v";
const CACHE = CACHE_PREFIX + "11";
const CORE = ["./", "./index.html", "./app.js?v=11", "./config.js?v=1", "./supabase.min.js", "./manifest.webmanifest"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    CORE.map(path => new Request(path, { cache: "reload" }))
  )).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const navigation = request.mode === "navigate";

  event.respondWith(
    fetch(request, navigation ? { cache: "reload" } : undefined)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then(cache => cache.put(navigation ? "./index.html" : request, copy)).catch(() => {}));
        }
        return response;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE);
        return await cache.match(navigation ? "./index.html" : request) || Response.error();
      })
  );
});
