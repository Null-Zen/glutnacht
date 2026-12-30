// Der Computerspieler prüft, ob das Spiel weder zu leicht noch zu schwer ist.
// Vorgabe des Nutzers: Auch wer geübt ist, erreicht den Endgegner eines neuen Levels in den ersten Nächten nicht. Scheitern gehört dazu
const test = require('node:test'), assert = require('node:assert/strict'), { isMainThread } = require('worker_threads');
const { G, anfaenger } = require('./hilfe'), { verteilt, antworten } = require('./nebeneinander');
const { Stand, KI, Nacht: N, Fortschritt: F } = G, LANG = 14, FRUEH = 3;

// Spielt mit der Hand eines geübten Menschen von der ersten Nacht an, höchstens so viele. Liefert je Nacht Minuten, ob der Endgegner kam und ob er fiel. Nach dem ersten Sieg ist Schluss
function laufbahn([b, naechte]) {
  const s = Stand.neu(b * 100 + 3), l = [];
  for (let n = 0; n < naechte; n++) {
    const da = F.beginn(s.profil); KI.spieler.lager(s, da[(b + n) % da.length]);
    const S = KI.spieler.nacht(s, b * 50 + n, null, KI.spieler.hand('geuebt', b * 31 + n)); l.push([S.zeit / 1800, !!S.endgegner, S.ergebnis.sieg]); s.nacht = null; if (S.ergebnis.sieg) break;
  }
  return l;
}
if (!isMainThread) antworten(laufbahn);
else {
  test('Schwierigkeit: Den Endgegner sieht auch ein geübter Spieler in den ersten Nächten kaum. Danach kommt er Nacht für Nacht weiter und besiegt ihn', async () => {
    const aus = await verteilt(__filename, [...Array.from({ length: 10 }, (_, b) => [b, LANG]), ...Array.from({ length: 10 }, (_, b) => [b + 20, FRUEH])]), lang = aus.slice(0, 10), mitte = l => l.sort((x, y) => x - y)[l.length >> 1];
    const frueh = aus.flatMap(l => l.slice(0, FRUEH)), erste = mitte(aus.map(l => l[0][0])), erreicht = lang.map(l => l.findIndex(x => x[1]) + 1), besiegt = lang.map(l => l.findIndex(x => x[2]) + 1);
    const zeile = `erste Nacht ${erste.toFixed(1)} min, Endgegner in den ersten ${FRUEH} Nächten ${frueh.filter(x => x[1]).length} von ${frueh.length}, zuerst erreicht in Nacht ${erreicht}, besiegt in Nacht ${besiegt} (0 = nie)`; if (process.env.ZEIGEN) console.log(zeile);
    assert.ok(frueh.filter(x => x[1]).length <= 5, 'zu früh: ' + zeile); assert.ok(erste > 3 && erste < 12, zeile);
    assert.ok(erreicht.filter(Boolean).length >= 5, 'zu selten erreicht: ' + zeile); assert.ok(besiegt.filter(Boolean).length >= 3, 'zu selten besiegt: ' + zeile);
  });
  test('Einstieg: Auch ungeübt dauert die erste Nacht über eine Minute und bringt etwas ein', () => {
    let leer = 0, ohne = 0, minuten = 0; const zahl = 24;
    for (let i = 0; i < zahl; i++) {
      const s = Stand.neu(i), S = N.neu(s, i * 13 + 1), weg = anfaenger(i);
      while (S.phase !== 'ende') { if (S.phase === 'karten') N.waehlen(s, i % S.wahl.length); else N.schritt(s, weg(S)); }
      assert.ok(S.zeit > 30 * 60, `Nacht ${i}: ${Math.round(S.zeit / 30)} s`); if (!s.profil.gold) leer++; if (!S.ergebnis.frei.length) ohne++; minuten += S.zeit / 1800 / zahl;
    }
    const zeile = `${minuten.toFixed(1)} Minuten im Schnitt, ohne Gold ${leer}, ohne gelungene Tat ${ohne} von ${zahl}`; if (process.env.ZEIGEN) console.log(zeile);
    assert.ok(leer <= 3 && ohne <= zahl / 2 && minuten > 2, zeile);
  });
}
