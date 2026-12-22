/* Hors ligne : on sert le cache et on le rafraîchit en arrière-plan. */
const V = 'of-2', F = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/maths.js', 'js/sources.js', 'js/verifies.js', 'js/questions.js', 'js/culture.js', 'js/calculs.js', 'js/chiffres.js', 'js/donnees.js', 'js/cas.js', 'js/moteur.js', 'js/app.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('of-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {
    const h = await c.match(e.request, { ignoreSearch: true });
    const n = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (h) { e.waitUntil(n.catch(() => {})); return h; }
    return n;
  }));
});
