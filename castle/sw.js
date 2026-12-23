// Princess Castle offline cache. Everything cache first, so a version swaps as a whole. Bump C on EVERY release.
const C = "princess-v15", SHELL = ["./", "index.html", "update.js", "manifest.json", "icon-192.png", "icon-512.png"];
const MEDIA = ["assets/music/castle.mp3", "assets/art/puzzles/castle.webp", "assets/art/puzzles/p1_princess_pink.webp", "assets/art/puzzles/p2_friend_teal.webp", "assets/art/puzzles/p3_princess_lilac.webp", "assets/art/puzzles/p4_friend_coral.webp", "assets/art/puzzles/p5_princess_teal.webp", "assets/art/puzzles/p6_friend_yellow.webp", "assets/art/puzzles/p7_princess_wave.webp", "assets/art/castle.webp", "assets/art/friend_coral.webp", "assets/art/friend_teal.webp", "assets/art/friend_yellow.webp", "assets/art/princess_lilac.webp", "assets/art/princess_pink.webp", "assets/art/princess_teal.webp", "assets/art/princess_wave.webp", "assets/art/parts/bunny.webp", "assets/art/parts/door.webp", "assets/art/parts/flag.webp", "assets/art/parts/fountain.webp", "assets/art/parts/kitten.webp", "assets/art/parts/pony.webp", "assets/art/parts/puppy.webp", "assets/art/parts/rainbow.webp", "assets/art/parts/tower.webp", "assets/art/parts/tree.webp", "assets/art/parts/wall.webp", "assets/art/parts/window.webp", "assets/voice/castle.mp3", "assets/voice/dress.mp3", "assets/voice/friend.mp3", "assets/voice/great.mp3", "assets/voice/locked.mp3", "assets/voice/pair.mp3", "assets/voice/puzzle.mp3", "assets/voice/welcome.mp3", "assets/voice/ta/castle.mp3", "assets/voice/ta/dress.mp3", "assets/voice/ta/friend.mp3", "assets/voice/ta/great.mp3", "assets/voice/ta/locked.mp3", "assets/voice/ta/pair.mp3", "assets/voice/ta/puzzle.mp3", "assets/voice/ta/welcome.mp3", "assets/voice/dress_lilac.mp3", "assets/voice/dress_pink.mp3", "assets/voice/dress_teal.mp3", "assets/voice/spot.mp3", "assets/voice/pattern.mp3", "assets/voice/shape.mp3", "assets/voice/great2.mp3", "assets/voice/great3.mp3", "assets/voice/ta/dress_lilac.mp3", "assets/voice/ta/dress_pink.mp3", "assets/voice/ta/dress_teal.mp3", "assets/voice/ta/spot.mp3", "assets/voice/ta/pattern.mp3", "assets/voice/ta/shape.mp3", "assets/voice/ta/great2.mp3", "assets/voice/ta/great3.mp3", "assets/3d/princess_pink.glb", "assets/3d/princess_teal.glb", "assets/3d/faces/pink_happy.jpg", "assets/3d/faces/pink_talk.jpg", "vendor/model-viewer.min.js"];
self.addEventListener("install", e => { e.waitUntil((async () => {
  const had = await caches.has(C);
  try { await (await caches.open(C)).addAll(SHELL.concat(MEDIA).map(u => new Request(u, { cache: "no-cache" }))); }
  catch (err) { if (!had) await caches.delete(C); throw err; }   // no half version left behind; the old one stays
})()); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("princess-") && x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  // Own cache only: Dino Room's worker shares this origin and may hold old castle files.
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(r, { ignoreSearch: true }); if (hit) return hit;
    const res = await fetch(r); if (res.status === 200) c.put(r, res.clone());
    return res;
  }));
});
