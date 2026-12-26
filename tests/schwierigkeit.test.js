// Der Computerspieler prüft, ob das Spiel weder zu leicht noch zu schwer ist
const test = require('node:test'), assert = require('node:assert/strict'), { isMainThread } = require('worker_threads');
const { G, anfaenger } = require('./hilfe'), { verteilt, antworten } = require('./nebeneinander');
const { Stand, KI, Nacht: N, Zauber: Zb } = G;

// Spielt mit einem Startzauber bis zum ersten Sieg, höchstens neun Nächte. Liefert, in der wievielten er kam, 0 = nie
function laufbahn(b) {
  const s = Stand.neu(b * 100 + 3);
  for (let n = 0; n < 9; n++) { KI.spieler.lager(s, Zb.LISTE[b]); if (KI.spieler.nacht(s, b * 50 + n).ergebnis.sieg) return n + 1; s.nacht = null; }
  return 0;
}
if (!isMainThread) antworten(laufbahn);
else {
  test('Schwierigkeit: die erste Nacht ist hart, mit Übung wird das Zwielicht gewonnen, gleich mit welchem Zauber', async () => {
    const siege = await verteilt(__filename, Zb.LISTE.map((_, b) => b));
    // Über viele Nächte gemessen gewinnt der Computerspieler etwa jede vierte erste Nacht. Mehr als die Hälfte hieße: zu leicht
    assert.ok(siege.filter(n => n === 1).length <= 6, 'Siege in der ersten Nacht: ' + siege); assert.ok(siege.filter(n => n).length >= 11, 'Laufbahnen mit Sieg: ' + siege);
  });
  test('Einstieg: Auch ungeübt dauert die erste Nacht über eine Minute und bringt etwas ein', () => {
    let leer = 0; const kurz = { mit: 0, ohne: 0 };
    for (let i = 0; i < 24; i++) {
      KI.spieler.sucht.fenster = i >= 12;   // die Hälfte läuft gleich zum ersten Wächter, das ist gewagt
      const s = Stand.neu(i), S = N.neu(s, i * 13 + 1, Zb.LISTE[i % 12]), weg = anfaenger(i);
      while (S.phase !== 'ende') { if (S.phase === 'karten') N.waehlen(s, i % S.wahl.length); else N.schritt(s, weg(S)); }
      assert.ok(S.zeit > 30 * 60, `Nacht ${i}: ${Math.round(S.zeit / 30)} s`); if (!s.profil.gold) leer++; kurz[i >= 12 ? 'mit' : 'ohne'] += S.zeit / 1800 / 12;
    }
    assert.ok(leer <= 3, 'Nächte ganz ohne Gold: ' + leer); if (process.env.ZEIGEN) console.log(kurz, leer); assert.ok(kurz.ohne > 2.2, 'Minuten im Schnitt: ' + JSON.stringify(kurz));
  });
}
