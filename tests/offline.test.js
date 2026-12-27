// Die Seite für den Home-Bildschirm: startet ohne Internet und holt neue Fassungen
const test = require('node:test'), assert = require('node:assert/strict'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { starten, ART } = require('./browser'); const { bauen } = require('../werkzeuge/bauen.js');
const TYP = { html: 'text/html', js: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png' };
test('Offline spielen, danach aktualisieren, Spielstand bleibt', { skip: ART !== 'chromium' && 'nur in Chromium', timeout: 60000 }, async () => {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'glutnacht-')); bauen(ordner, 'v1');
  let server, port = 0;
  const an = () => new Promise(r => { server = http.createServer((q, a) => { const d = path.join(ordner, 'seite', q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(d)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TYP[path.extname(d).slice(1)] || 'text/plain' }); a.end(fs.readFileSync(d)); }).listen(port, '127.0.0.1', () => { port = server.address().port; r(); }); });
  const aus = () => new Promise(r => { server.closeAllConnections(); server.close(r); });
  await an(); const s = await starten({ url: `http://127.0.0.1:${port}/` }), { p, lesen, tippen } = s, bereit = () => p.waitForFunction(() => globalThis.Glutnacht && Glutnacht.App && Glutnacht.Leinwand.bereit());
  try {
    await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller);
    await lesen(() => { Glutnacht.App.A.stand.profil.gold = 777; Glutnacht.App.speichern(); });
    await aus(); await p.reload(); await bereit(); assert.equal(await lesen(() => Glutnacht.FASSUNG), 'v1'); assert.equal(await lesen(() => Glutnacht.App.A.stand.profil.gold), 777);
    await tippen('[data-tat=los]'); await tippen('[data-tat="beginn:feuerball"]'); await p.waitForTimeout(300); assert.ok(await lesen(() => Glutnacht.App.A.stand.nacht.zeit) > 0);
    // Neue Fassung liegt bereit: Der Hinweis erscheint im Lager, nicht mitten in der Nacht
    bauen(ordner, 'v2'); await an(); await lesen(() => { document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForFunction(() => Glutnacht.App.A.fassungNeu);
    assert.equal(await p.locator('[data-tat=erneuern]').count(), 0); await tippen('[data-tat=pause]'); await tippen('[data-tat=insLager]'); await tippen('[data-tat=erneuern]');
    await p.waitForFunction(() => globalThis.Glutnacht && Glutnacht.FASSUNG === 'v2' && Glutnacht.App); await bereit(); assert.equal(await lesen(() => Glutnacht.App.A.stand.profil.gold), 777); assert.ok(await lesen(() => Glutnacht.App.A.stand.nacht.zeit) > 0); assert.equal(await p.locator('[data-tat=erneuern]').count(), 0);
    // Erst wenn die neue Fassung fertig eingerichtet ist, geht das Netz weg. Mitten im Einrichten blieb das Neuladen in Chromium selten hängen
    await p.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration(), l = await caches.keys(); return !r.installing && !r.waiting && r.active.state === 'activated' && l.length === 1; }); await aus(); await p.reload(); await bereit(); assert.equal(await lesen(() => Glutnacht.FASSUNG), 'v2', 'auch offline die neue');
  } finally { await s.ende(); server.closeAllConnections(); server.close(); fs.rmSync(ordner, { recursive: true, force: true }); }
});
