// Startet das gebaute Spiel in einem Handy-Browser und bedient es mit dem Finger.
// BROWSER=webkit prüft in der Technik von Safari (läuft in GitHub Actions).
const fs = require('fs'), os = require('os'), path = require('path'), playwright = require('playwright');
const { bauen } = require('../werkzeuge/bauen.js');
const ART = process.env.BROWSER || 'chromium', IPHONE = { width: 428, height: 926 };
async function starten({ groesse = IPHONE, url, stand } = {}) {
  const ziel = fs.mkdtempSync(path.join(os.tmpdir(), 'glutnacht-')); bauen(ziel, 'v-Test');
  const b = await playwright[ART].launch(), c = await b.newContext({ viewport: groesse, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'de-DE' });
  const p = await c.newPage(), fehler = [];
  p.on('pageerror', e => fehler.push(e.message)); p.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });
  const adresse = url || 'file://' + path.join(ziel, 'Glutnacht.html');
  if (stand) { await p.addInitScript(t => { if (!localStorage.getItem('glutnacht.stand') && !sessionStorage.gesetzt) { sessionStorage.gesetzt = 1; localStorage.setItem('glutnacht.stand', t); } }, stand); }
  await p.goto(adresse); await p.waitForFunction(() => globalThis.Glutnacht && Glutnacht.App && Glutnacht.Leinwand.bereit());
  const cdp = ART === 'chromium' ? await c.newCDPSession(p) : null;
  // Finger aufsetzen, ziehen, loslassen. In Chromium echte Berührung, sonst Zeigerereignisse über die Maus.
  const finger = {
    async runter(x, y) { if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); else { await p.mouse.move(x, y); await p.mouse.down(); } },
    async zu(x, y) { if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); else await p.mouse.move(x, y); },
    async hoch() { if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await p.mouse.up(); },
    // Hält den Finger, bis das Spiel n Schritte weiter ist. So zählt Spielzeit, auch auf langsamen Testrechnern.
    async ziehen(x1, y1, x2, y2, n) { const z = await p.evaluate(() => Glutnacht.App.A.stand.nacht.zeit); await this.runter(x1, y1); for (let i = 1; i <= 4; i++) await this.zu(x1 + (x2 - x1) * i / 4, y1 + (y2 - y1) * i / 4); await p.waitForFunction(m => Glutnacht.App.A.stand.nacht.zeit >= m, z + n); await this.hoch(); },
    async wischen(x1, y1, x2, y2, halten = 0) { await this.runter(x1, y1); for (let i = 1; i <= 4; i++) await this.zu(x1 + (x2 - x1) * i / 4, y1 + (y2 - y1) * i / 4); if (halten) await p.waitForTimeout(halten); await this.hoch(); }
  };
  const tippen = async s => { await p.locator(s).first().scrollIntoViewIfNeeded(); await p.locator(s).first().tap(); };
  const lesen = f => p.evaluate(f);
  return { p, c, fehler, finger, tippen, lesen, ziel, ende: async () => { await b.close(); fs.rmSync(ziel, { recursive: true, force: true }); } };
}
module.exports = { starten, ART, IPHONE };
