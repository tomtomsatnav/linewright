// Network first, so a new deploy shows up at once. GitHub lets browsers keep files for 10 minutes, so every
// request asks the server again: a mix of old and new modules does not start. The cache is only for offline use.
const CACHE = 'linewright';
const SHELL = ['./', 'style.css', 'manifest.webmanifest', 'icons/icon.svg', 'vendor/chess.js',
  'vendor/stockfish/stockfish-19-lite-single.js', 'vendor/stockfish/stockfish-19-lite-single.wasm', 'data/puzzles.json',
  'js/app.js', 'js/analyse.js', 'js/board.js', 'js/chesscom.js', 'js/core.js', 'js/openings.js', 'js/session.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request, { cache: 'no-cache' });
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
