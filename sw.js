const CACHE = "globenav-pro-v2";
const ASSETS = ["index.html", "css/styles.css", "js/app.js", "js/routing.js", "js/overlays.js", "js/storage.js", "js/bluetooth_sync.js", "manifest.json"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener("fetch", e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
