// 60 ganze Nächte in der Simulation, aufgeteilt auf simulation1 und simulation2
const test = require('node:test'), assert = require('node:assert/strict');
const { G, endlich } = require('./hilfe');
const { Stand, Heldin: H, KI } = G;

function pruefen(stand) {
  const S = stand.nacht; endlich(S);
  assert.ok(S.leben <= S.W.leben + 1e-9); assert.ok(S.gegner.length <= G.Nacht.MENGE); assert.ok(S.funde.length <= 420, 'Funde ' + S.funde.length);
  assert.ok(S.gegner.every(e => e.leben > 0)); assert.equal(new Set(S.gegner.map(e => e.nr)).size, S.gegner.length);
  assert.ok(stand.profil.rucksack.length <= H.RUCKSACK);
}

module.exports = teil => test(`30 Nächte, Teil ${teil + 1}: alle Äste und Grade laufen sauber bis zum Ende`, () => {
  for (let i = teil * 30; i < teil * 30 + 30; i++) {
    const ast = ['glut', 'frost', 'sturm'][i % 3], stand = Stand.neu(i); stand.profil.gold = 40 * (i % 20); stand.profil.freierGrad = stand.profil.grad = i % 4 === 3 ? 1 : 0;
    KI.spieler.lager(stand, ast); const gold = stand.profil.gold; let k = 0;
    const S = KI.spieler.nacht(stand, i * 31 + 5, s => { if (++k % 400 === 0) pruefen(s); });
    assert.equal(S.phase, 'ende', 'Nacht ' + i + ' endet'); assert.ok(S.ergebnis); assert.ok(stand.profil.gold >= gold); assert.equal(stand.profil.bilanz.naechte, 1);
    assert.equal(Object.values(S.karten).reduce((a, b) => a + b, 0) <= S.stufe + S.entdeckt.length, true); assert.deepEqual(Object.keys(stand.profil.wege).sort(), S.entdeckt.slice().sort());
  }
});
