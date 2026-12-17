/* Offline cache. Bump VERSION when files change. */
const VERSION = "idea-vault-v7";
const FILES = ["./", "index.html", "css/app.css", "js/app.js", "js/ai.js", "js/categories.js", "manifest.webmanifest",
  "img/cave.jpg", "img/lamp-smoke.jpg", "img/chest.jpg", "img/avatar.jpg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-180.png", "fonts/cinzel-decorative-700.woff2", "fonts/cinzel-decorative-900.woff2", "fonts/macondo-swash-caps-400.woff2", "fonts/alegreya-sans-400.woff2", "fonts/alegreya-sans-500.woff2", "fonts/alegreya-sans-700.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // API calls and thumbnails go straight to the network
  // Network first, so a new push shows up on the next open; the cache is the offline fallback.
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
