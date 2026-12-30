// Ganze Nächte in der Simulation: Nichts läuft aus dem Ruder, und jede Stufe und jede Linse hat eine Herkunft
const test = require('node:test'), assert = require('node:assert/strict'), { isMainThread } = require('worker_threads');
const { G, endlich, allesOffen } = require('./hilfe'), { verteilt, antworten } = require('./nebeneinander');
const { Stand, KI, Nacht: N, Zauber: Zb, Fortschritt: Fo } = G;

function pruefen(stand) {
  const S = stand.nacht; endlich(S);
  assert.ok(S.leben <= S.W.leben + 1e-9); assert.ok(S.gegner.length <= N.MENGE); assert.ok(N.liegend(S) <= N.GLUT.hoechst); assert.ok(S.funde.length <= N.GLUT.hoechst + 400, 'Funde ' + S.funde.length); assert.ok(S.wirkungen.length < 500, 'Wirkungen ' + S.wirkungen.length);
  assert.ok(S.gegner.every(e => e.leben > 0)); assert.equal(new Set(S.gegner.map(e => e.nr)).size, S.gegner.length); assert.ok(S.wirkungen.every(p => S.raenge[p.id]), 'nur wache Zauber wirken');
  assert.equal(Stand.lesen(Stand.schreiben(stand), 1).meldung, '', 'ließe sich jederzeit speichern');
}
function spielen(i) {
  // Zwei von drei Nächten mit allem, die dritte mit dem, was mitten in Level 1 offen ist
  const echt = i % 3 === 2, formen = new Set(), stand = echt ? Stand.neu(i) : allesOffen(i), P = stand.profil; if (echt) { P.bilanz.naechte = 1; P.scherben.da = [i % 16, i % 16 ? i % 21 : 0]; } P.gold = 40 * (i % 20) * (i % 3 ? 1 : 20); P.freierGrad = P.grad = i % 4 === 3 ? 1 + (i >> 2) % 2 : 0; if (i % 2) for (const e of Zb.EVOLISTE) P.entdeckt[e] = true;
  const darf = Fo.offen(P, 'zauber'), linsen = Fo.offen(P, 'linse'), stuecke = P.scherben.da[0] + P.scherben.da[1]; KI.spieler.lager(stand, darf[i % darf.length]); const gold = P.gold, kannte = Object.keys(P.entdeckt), naechte = P.bilanz.naechte; let k = 0;
  const S = KI.spieler.nacht(stand, i * 31 + 5, s => { if (++k % 400 === 0) { pruefen(s); for (const id in s.nacht.raenge) formen.add(N.form(s.nacht, id)); } });
  assert.equal(S.phase, 'ende', 'Nacht ' + i + ' endet'); assert.ok(S.ergebnis); assert.equal(P.gold, gold + S.gold); assert.equal(P.bilanz.naechte, naechte + 1);
  // Jede Stufe stammt aus dem Aufstieg, dem Beginn oder einem Fenster, wer spät erwacht, bringt welche mit. Evolutionen kommen nur von Wächtern, Linsen nur aus Truhen
  const zahl = o => Object.keys(o).length, raenge = Object.values(S.raenge).reduce((a, b) => a + b, 0), spaet = [0, 1, 2].slice(0, 1 + N.plaetze(S) - Zb.PLAETZE.anfang).reduce((a, b) => a + b, 0) * 2; assert.ok(raenge <= S.stufe + spaet + zahl(S.evo), `${raenge} Stufen nach ${S.stufe} Aufstiegen`); for (const id in S.raenge) assert.ok(S.raenge[id] <= N.grenze(S, id)); assert.ok(zahl(S.raenge) <= N.plaetze(S));
  assert.ok(zahl(S.evo) <= S.waechter); assert.ok(zahl(S.linse) <= (S.anfuehrer + 1) * (P.talente.glueck ? 2 : 1), 'mit Glück zwei Funde je Truhe'); assert.deepEqual(Object.keys(P.entdeckt).sort(), kannte.concat(S.entdeckt).sort()); assert.ok(Object.keys(S.raenge).every(id => darf.includes(id)) && Object.values(S.linse).every(l => linsen.includes(l)), 'nur, was offen ist');
  assert.equal(S.scherben, S.regie.phase + S.entdeckt.length, 'je Phase und je neuer Evolution eine Scherbe'); assert.equal(P.scherben.da[0] + P.scherben.da[1] + P.scherben.hand - stuecke, echt && !Fo.voll(P) ? S.scherben : echt ? P.scherben.da[0] + P.scherben.da[1] - stuecke : 0);
  return [...formen];
}
if (isMainThread) test('36 Nächte mit allen Startzaubern und Graden laufen sauber bis zum Ende', async () => {
  const formen = new Set((await verteilt(__filename, Array.from({ length: 6 }, (_, t) => t))).flat()); assert.ok(formen.size >= 30, 'So viele Gestalten kamen vor: ' + formen.size);
}); else antworten(t => Array.from({ length: 6 }, (_, i) => spielen(t * 6 + i)).flat());
