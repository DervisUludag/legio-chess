// Offline cache for the PWA. Cache-first only for files whose content never changes under the
// same URL (hashed /assets/, the versioned engine); everything else (the page, logo, icons,
// manifest, pieces, game art) is network-first with the cache as the offline fallback, so a new
// logo or icon shows on the next visit. CACHE is stamped with the build's hash by vite.config.ts, so every
// release is a new worker. A new worker waits until the page asks it to take over ("New version available ·
// Reload"), so a running page is never swapped under the player.
const CACHE = "legio-__BUILD__";
// /wood/ images and the puzzle pool (/puzzles/v1/, a new selection becomes /v2/) never change under the same name:
// cached on first use (not in the shell), then served offline.
const IMMUTABLE = (path) => path.startsWith("/assets/") || path.startsWith("/engine/") || path.startsWith("/wood/") || path.startsWith("/avatars/") || path.startsWith("/puzzles/");
const SHELL = ["/", "/manifest.webmanifest", "/engine/stockfish-19-lite-single.js", "/engine/stockfish-19-lite-single.wasm"];
// filled in by vite.config.ts at build: what a first visit needs offline (the app's files, pieces, board and game art,
// icons, puzzles, small portraits) at install, and the March maps, the woods and big portraits right after
const PRECACHE = "__PRECACHE__";
const LATER = "__LATER__";
const list = (v) => (Array.isArray(v) ? v : []);

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([...SHELL, ...list(PRECACHE)])));
});
self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "skip-waiting") self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
  // the rest in the background (one at a time, never blocking the page); a file already there is kept
  caches.open(CACHE).then(async (c) => {
    for (const f of list(LATER)) {
      if (await c.match(f)) continue;
      try {
        const r = await fetch(f);
        if (r.ok) await c.put(f, r);
      } catch (err) {
        return;
      }
    }
  });
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // The game server (/api) is live data: never cached. Firebase's sign-in helper (/__/auth/*, proxied) neither: a
  // navigation to its handler must not replace the cached app page.
  if (new URL(req.url).pathname.startsWith("/api/") || new URL(req.url).pathname.startsWith("/__/")) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => { caches.open(CACHE).then((c) => c.put("/", res.clone())); return res; }).catch(() => caches.match("/", { ignoreVary: true })));
    return;
  }
  const keep = (res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; };
  if (IMMUTABLE(new URL(req.url).pathname)) e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then(keep)));
  else e.respondWith(fetch(req).then(keep).catch(() => caches.match(req, { ignoreVary: true })));
});

// Daily games: "your move" notes from our own Worker (Web Push, VAPID; worker/src/push.ts). The payload is
// {title, body, url, tag}; a tap opens (or focuses) the app on that game.
self.addEventListener("push", (e) => {
  let m = {};
  try {
    m = e.data ? e.data.json() : {};
  } catch (err) {
    m = {};
  }
  const title = m.title || "Legio Chess";
  e.waitUntil(
    self.registration.showNotification(title, {
      body: m.body || "A Daily game changed.",
      tag: m.tag || "daily",
      renotify: true,
      icon: "/icons/icon-192.png",
      badge: "/icons/favicon-32.png",
      data: { url: m.url || "/?view=friends" },
    }),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/", location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) if (new URL(c.url).origin === location.origin && "focus" in c) return c.focus().then((w) => (w && "navigate" in w ? w.navigate(url) : w));
      return self.clients.openWindow(url);
    }),
  );
});
