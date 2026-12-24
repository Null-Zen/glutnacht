// Hält Glutnacht offline bereit. Erzeugt von werkzeuge/bauen.js, nicht von Hand ändern.
const NAME = 'glutnacht-%KENNUNG%', DATEIEN = %DATEIEN%;
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(DATEIEN.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('glutnacht-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  if (u.pathname.endsWith('/fassung.json')) return;   // immer frisch aus dem Netz
  if (e.request.mode === 'navigate') {
    // Mit Internet die neueste Fassung, ohne oder bei träger Verbindung (3 s) die gespeicherte
    const netz = fetch('./', { cache: 'no-cache' }).then(async r => { if (!r.ok) throw new Error(r.status); const c = await caches.open(NAME); await c.put('./', r.clone()); return r; });
    e.waitUntil(netz.catch(() => {}));
    e.respondWith((async () => {
      const da = await (await caches.open(NAME)).match('./');
      if (!da) return netz;
      return Promise.race([netz.catch(() => da), new Promise(r => setTimeout(() => r(da), 3000))]);
    })());
    return;
  }
  e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
