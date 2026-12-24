// Dino Room offline cache. Everything cache first, so a version swaps as a whole. Bump C on EVERY release.
const C = "dinoroom-v18", SHELL = ["./", "index.html", "update.js", "games.js", "dinos.json", "manifest.json", "icon-192.png", "icon-512.png", "vendor/model-viewer.min.js", "env/rolling_hills_1k.hdr",
  ...["puzzle", "pairs", "shadow", "feed", "odd", "colour", "win"].flatMap(k => [`audio/game_${k}_en.mp3`, `audio/game_${k}_ta.mp3`])];
// Also re-fetch whatever the old version had saved (models, sounds, pictures), so offline play survives an update.
async function install() {
  const had = await caches.has(C);
  try {
    const c = await caches.open(C);
    // "reload": full fresh copies, never a half (206) or stale one from the browser's own cache.
    const dinos = await (await fetch("dinos.json", { cache: "reload" })).json();
    const all = SHELL.concat(...dinos.map(d => [`thumbs/${d.id}.png`, `audio/${d.id}_en.mp3`, `audio/${d.id}_ta.mp3`, `audio/${d.id}_sound.mp3`]));
    await c.addAll(all.map(u => new Request(u, { cache: "reload" })));
    for (const name of (await caches.keys()).filter(k => k.startsWith("dinoroom-") && k !== C)) {
      for (const { url } of await (await caches.open(name)).keys()) {
        if (url.includes("/castle/") || await c.match(url, { ignoreSearch: true, ignoreVary: true })) continue;
        const res = await fetch(url, { cache: "reload" });
        if (res.status === 404) continue;                       // removed in the new version
        if (!res.ok) throw Error(res.status + " " + url);
        await c.put(url, res);
      }
    }
  } catch (err) { if (!had) await caches.delete(C); throw err; }   // no half version left behind; the old one stays
}
self.addEventListener("install", e => { e.waitUntil(install()); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("dinoroom-") && x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/castle/")) return;   // the castle has its own worker
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(r, { ignoreSearch: true, ignoreVary: true }); if (hit) return hit;
    const res = await fetch(r); if (res.status === 200) c.put(r, res.clone());
    return res;
  }));
});
