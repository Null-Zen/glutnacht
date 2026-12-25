// Der Computerspieler prüft, ob das Spiel weder zu leicht noch zu schwer ist
const test = require('node:test'), assert = require('node:assert/strict');
const { G, anfaenger } = require('./hilfe');
const { Stand, KI, Nacht: N } = G;

test('Schwierigkeit: die erste Nacht ist hart, mit Übung wird das Zwielicht gewonnen', () => {
  let erste = 0, geschafft = 0;
  for (let b = 0; b < 6; b++) {
    const s = Stand.neu(b * 100 + 3), ast = ['glut', 'frost', 'sturm'][b % 3];
    for (let n = 0; n < 9; n++) { KI.spieler.lager(s, ast); const S = KI.spieler.nacht(s, b * 50 + n); if (S.ergebnis.sieg) { if (n === 0) erste++; geschafft++; break; } s.nacht = null; }
  }
  assert.ok(erste <= 1, 'Siege in der ersten Nacht: ' + erste); assert.ok(geschafft >= 5, 'Laufbahnen mit Sieg: ' + geschafft);
});

test('Einstieg: Auch ungeübt dauert die erste Nacht über eine Minute und bringt etwas ein', () => {
  for (let i = 0; i < 24; i++) {
    const s = Stand.neu(i); N.neu(s, i * 13 + 1, ['funken', 'eisdorn', 'zuckblitz'][i % 3]); const S = s.nacht, weg = anfaenger(i);
    while (S.phase !== 'ende') { if (S.phase === 'karten') N.waehlen(s, i % 3); else N.schritt(s, weg(S)); }
    assert.ok(S.zeit > 30 * 60, `Nacht ${i}: ${Math.round(S.zeit / 30)} s`); assert.ok(s.profil.gold > 0 || S.dinge.length, `Nacht ${i}: nichts gefunden`);
  }
});
