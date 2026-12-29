// Network first, so a new deploy shows up at once. GitHub lets browsers keep files for 10 minutes, so every
// request asks the server again. The cache is only for offline use.
const CACHE = 'linewright';
const SHELL = ['./', 'style.css', 'manifest.webmanifest', 'icons/icon.svg', 'vendor/chess.js',
  'vendor/stockfish/stockfish-19-lite-single.js', 'vendor/stockfish/stockfish-19-lite-single.wasm', 'data/puzzles.json',
  'js/app.js', 'js/mistakes.js', 'js/board.js', 'js/chesscom.js', 'js/core.js', 'js/openings.js', 'js/review.js', 'js/session.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const { origin, pathname } = new URL(e.request.url);
  if (e.request.method !== 'GET' || origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE); // kept by path without ?v=, so only the newest copy of a file exists
    try {
      const res = await fetch(e.request, { cache: 'no-cache' });
      if (res.ok) await cache.put(pathname, res.clone());
      return res;
    } catch {
      return (await cache.match(pathname)) ?? Response.error();
    }
  })());
});
