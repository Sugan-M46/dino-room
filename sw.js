// Dino Room offline cache. Page + dino list: network first (updates show up). Models, sounds, pictures: cache first.
const C = "dinoroom-v14", SHELL = ["./", "index.html", "dinos.json", "manifest.json", "icon-192.png", "icon-512.png", "vendor/model-viewer.min.js", "env/rolling_hills_1k.hdr", "thumbs/trex.png", "thumbs/raptor.png", "thumbs/trike.png", "thumbs/para.png", "thumbs/stego.png", "thumbs/brachio.png", "thumbs/pachy.png", "thumbs/ankylo.png", "thumbs/ptera.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("dinoroom-") && x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  const fresh = /\/(index\.html|dinos\.json)?$/.test(new URL(r.url).pathname) || r.mode === "navigate";
  const save = res => { if (res.ok && res.status === 200) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; };
  e.respondWith(fresh
    ? fetch(r).then(save).catch(() => caches.match(r, { ignoreSearch: true }))
    : caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(save)));
});
