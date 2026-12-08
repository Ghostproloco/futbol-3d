// Eleven Reign 27 · service worker
// Red primero, siempre preguntando al servidor si hay versión nueva (cache: 'no-cache' → 304 si no cambió):
// así el iPhone nunca mezcla archivos nuevos con viejos. Sin red, juega con la última copia guardada.
const CACHE = 'golazo';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => {
    if (res.ok && res.status === 200) { const c = res.clone(); caches.open(CACHE).then(ca => ca.put(r, c)); }
    return res;
  }).catch(() => caches.match(r).then(m => m || caches.match(r, { ignoreSearch: true }))));
});
