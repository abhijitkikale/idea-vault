/* Offline cache. Bump VERSION when files change. */
const VERSION = "idea-vault-v3";
const FILES = ["./", "index.html", "css/app.css", "js/app.js", "js/ai.js", "js/categories.js", "manifest.webmanifest",
  "img/cave.jpg", "img/lamp-smoke.jpg", "img/chest.jpg", "img/avatar.jpg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-180.png", "fonts/cinzel-latin.woff2", "fonts/plus-jakarta-sans-latin.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // API calls and thumbnails go straight to the network
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
