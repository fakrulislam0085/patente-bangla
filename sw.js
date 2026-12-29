/* Works without internet after a page or lesson has been opened once.
   App files: network first, so fixes arrive. Pictures and voice: saved copy first. */
const C = 'patente-bn-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  const keep = res => { if (res.status === 200) { const copy = res.clone(); caches.open(C).then(c => c.put(r, copy)); } return res; };
  if (/\/(img|voice|vendor)\//.test(u.pathname)) e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(keep)));
  else e.respondWith(fetch(r).then(keep).catch(() => caches.match(r)));
});
