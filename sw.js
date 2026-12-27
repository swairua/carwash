const CACHE = "carwash-demo-v6";
const SCOPE = self.registration.scope;
const SHELL = [
  new URL("./", SCOPE).pathname,
  new URL("./index.html", SCOPE).pathname,
  new URL("./404.html", SCOPE).pathname,
  new URL("./manifest.webmanifest", SCOPE).pathname,
  new URL("./icon.svg", SCOPE).pathname,
  new URL("./icon-192.png", SCOPE).pathname,
  new URL("./icon-512.png", SCOPE).pathname,
  new URL("./icon-512-maskable.png", SCOPE).pathname
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  // API responses must always be live (never cached offline).
  if (new URL(event.request.url).pathname.includes('/api/')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Navigations must be network-first so a new deploy's index.html is used.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (!response.ok) return response;
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(new URL("./index.html", SCOPE).pathname, copy));
          return response;
        })
        .catch(() => caches.match(event.request).then((c) => c || caches.match(new URL("./index.html", SCOPE).pathname)))
    );
    return;
  }

  // Static assets: cache-first (hashed filenames change on each deploy).
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response.ok) return response;
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        return response;
      });
    })
  );
});
