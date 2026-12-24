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
  const voll = 96 / 30, gleich = (w, x, y, was) => w.forEach(([a, b], i) => assert.ok(Math.abs(a - x * voll) < 0.01 && Math.abs(b - y * voll) < 0.01, `${was}, Schritt ${i + 1}: ${a}, ${b}`));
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
