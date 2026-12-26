/* The Grind, offline support. Change VERSION with every update so phones fetch the new files. */
const VERSION = 'grind-1.2.1';
const FILES = ['./', './index.html', './app.css', './manifest.webmanifest', './js/app.js', './js/cards.js', './js/charts.js', './js/parse.js', './js/analyse.js', './js/plan.js', './js/lessons.js', './js/store.js', './js/train.js', './fonts/zilla-600.woff2', './fonts/zilla-700.woff2', './fonts/inter.woff2', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('grind-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
/* The saved copy first, so the app opens at once and every file comes from the same version. */
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION), hit = await c.match(e.request.mode === 'navigate' ? './index.html' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
