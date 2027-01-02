"use strict";

// The registration scope keeps this cache separate from any other app
// hosted under the same GitHub Pages domain.
const CACHE_PREFIX = "ble-controller-" + self.registration.scope + "-";
const CACHE_NAME = CACHE_PREFIX + "v1";
const APP_FILES = [
  "./", "./index.html", "./style.css", "./bluetooth.js", "./app.js",
  "./pwa.js", "./manifest.json", "./icon-192.png", "./icon-512.png"
].map(path => new URL(path, self.registration.scope).href);
const APP_ASSETS = new Set(APP_FILES);
const START_PAGE = new URL("./index.html", self.registration.scope).href;

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)));
  // Let Chrome activate the update when existing tabs close, rather than
  // forcing a software update during an active Bluetooth connection.
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  const navigation = request.mode === "navigate";
  if (!navigation && !APP_ASSETS.has(request.url)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      // Never store error responses or arbitrary external resources.
      if (response.ok && APP_ASSETS.has(request.url)) {
        try { await cache.put(request, response.clone()); }
        catch (error) { console.warn("App cache update failed:", error); }
      }
      return response;
    } catch (error) {
      const saved = await cache.match(request);
      if (saved) return saved;
      if (navigation) {
        const shell = await cache.match(START_PAGE);
        if (shell) return shell;
      }
      return Response.error();
    }
  })());
});
