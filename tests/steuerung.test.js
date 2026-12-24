// Steuerung: sofort volles Tempo, schnelle Kehrtwende, Stillstand beim Loslassen
const test = require('node:test'), assert = require('node:assert/strict');
const { starten } = require('./browser'), { G } = require('./hilfe');

test('Kleine Fingerbewegung: sofort volles Tempo; Umkehren und Loslassen wirken sofort', async () => {
  const st = G.Stand.neu(2); st.profil.raenge = { funken: 1 }; st.profil.punkte = 0; G.Nacht.neu(st, 3);
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, finger, tippen, lesen } = s;
  // Schreibt je Rechenschritt mit, wie weit die Zauberin gekommen ist. Gegner und Glut bleiben fern, damit nichts dazwischenkommt
  await lesen(() => { const N = Glutnacht.Nacht, alt = N.schritt; window.WEGE = []; N.schritt = (stand, e) => { const S = stand.nacht, x = S.x, y = S.y; S.gegner.length = 0; S.leben = S.W.leben; const r = alt(stand, e); WEGE.push([S.x - x, S.y - y]); return r; }; });
  // Wege der nächsten n Schritte
  const wege = async n => { await lesen(() => { WEGE.length = 0; }); await p.waitForFunction(n => WEGE.length >= n, n); return (await lesen(() => WEGE)).slice(0, n); };
  const voll = G.Nacht.LAUF / 30, gleich = (w, x, y, was) => w.forEach(([a, b], i) => assert.ok(Math.abs(a - x * voll) < 0.01 && Math.abs(b - y * voll) < 0.01, `${was}, Schritt ${i + 1}: ${a}, ${b}`));
  try {
    await tippen('[data-tat=fortsetzen]'); await finger.runter(214, 640); gleich(await wege(3), 0, 0, 'nur aufgesetzt');
    await finger.zu(222, 640); await p.waitForFunction(() => WEGE.at(-1)[0]);
    const w = await lesen(() => WEGE), i = w.findIndex(v => v[0]); gleich(w.slice(i), 1, 0, '8 Punkte nach rechts');
    // Weit gezogen, dann nur ein kleines Stück zurück: Sie kehrt um, ohne dabei je langsamer zu werden
    await finger.zu(334, 640); await wege(2); await lesen(() => { WEGE.length = 0; });
    for (const x of [324, 314, 310, 304]) await finger.zu(x, 640); await p.waitForFunction(() => WEGE.length && WEGE.at(-1)[0] < 0);
    assert.ok((await lesen(() => WEGE)).every(v => Math.abs(Math.abs(v[0]) - voll) < 0.01), 'immer volles Tempo'); gleich(await wege(3), -1, 0, 'umgekehrt');
    await finger.hoch(); await p.waitForFunction(() => WEGE.length && !WEGE.at(-1)[0]); gleich(await wege(4), 0, 0, 'losgelassen');
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

// Misst auf dem Bild, wo die Zauberin steht, damit Bild und Trefferzone nie wieder auseinanderlaufen
test('Die Zauberin ist um ihre Trefferzone gezeichnet', async () => {
  const st = G.Stand.neu(2); st.profil.raenge = { funken: 1 }; st.profil.punkte = 0; G.Nacht.neu(st, 3);
  const s = await starten({ stand: G.Stand.schreiben(st) }), { p, tippen, lesen } = s;
  try {
    await tippen('[data-tat=fortsetzen]');
    const r = await lesen(() => new Promise(fertig => {
      const N = Glutnacht.Nacht, L = Glutnacht.Leinwand, alt = L.malen; N.schritt = () => [];
      L.malen = (stand, a, dt) => {
        L.malen = alt; const S = stand.nacht, cv = document.querySelector('canvas'), cx = cv.getContext('2d'); S.gegner.length = S.feind.length = S.schuss.length = S.funde.length = 0; S.geht = false;
        // Alle gezeichneten Bilder mitschreiben, die Figur ist das letzte in ihrer Größe. Die Trefferzone liegt immer bei 52 % der Bildhöhe
        const bilder = [], z0 = cx.drawImage; cx.drawImage = function (b, x, y, w, h) { const m = cx.getTransform(); if (h) bilder.push({ w: w, h: h, x: m.a * (x + w / 2) + m.c * (y + h / 2) + m.e, y: m.b * (x + w / 2) + m.d * (y + h / 2) + m.f }); return z0.apply(cx, arguments); };
        alt(stand, 1, 0); delete cx.drawImage;
        fertig({ bilder: bilder.filter(b => b.h > 60 && b.h < 90 && b.w > 50 && b.w < 80), breite: cv.width, hoehe: cv.height, zone: 2 * N.TREFFER });
      };
    }));
    const f = r.bilder.at(-1); assert.ok(f, 'Figur gefunden'); assert.ok(Math.abs(f.x - r.breite / 2) < 3, 'waagerecht mittig');
    assert.ok(Math.abs(f.y - r.hoehe * 0.52) < 1, 'senkrecht mittig: ' + (f.y - r.hoehe * 0.52)); const teil = r.zone / f.h; assert.ok(teil > 1 / 3 && teil < 1 / 2, 'Zone zwischen einem Drittel und der Hälfte der Figur: ' + teil);
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
