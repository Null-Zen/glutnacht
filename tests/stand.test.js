// Spielstand: lesen, umwandeln, verwerfen, nie abstürzen
const test = require('node:test'), assert = require('node:assert/strict');
const { G, endlich, zufallslauf } = require('./hilfe');
const { Stand, Nacht: N, Heldin: H, Beute: B, Zufall: Z } = G;
function voll() {
  const s = Stand.neu(4), P = s.profil; P.gold = 77; P.talente = { leben: 2 }; P.wege.donner = true;
  for (let i = 0; i < 12; i++) P.rucksack.push(B.erzeugen(P, 15, 0.3)); for (const d of P.rucksack.slice(0, 6)) H.anlegen(P, d.nr);
  N.neu(s, 5); const w = zufallslauf(3); for (let i = 0; i < 2500; i++) { if (s.nacht.phase === 'karten') N.waehlen(s, 0); else { N.schritt(s, w()); s.nacht.leben = Math.max(50, s.nacht.leben); } }
  return s;
}
test('Hin und zurück bleibt alles gleich', () => { const s = voll(), t = Stand.schreiben(s), r = Stand.lesen(t, 1); assert.equal(r.meldung, ''); assert.deepEqual(JSON.parse(Stand.schreiben(r.stand)), JSON.parse(t)); assert.ok(Object.keys(r.stand.nacht.W.zauber).length); });
test('Leer, kaputt oder fremd ergibt einen neuen Stand', () => {
  assert.equal(Stand.lesen(null, 1).meldung, 'neu'); assert.equal(Stand.lesen('', 1).meldung, 'neu');
  for (const t of ['{', 'null', '7', '[]', '"x"', '{"version":0}', '{"version":"1"}', '{"profil":{}}']) { const r = Stand.lesen(t, 1); assert.equal(r.meldung, 'defekt', t); assert.equal(r.stand.version, Stand.VERSION); assert.equal(r.stand.profil.gold, 0); }
  assert.equal(Stand.lesen(JSON.stringify({ version: Stand.VERSION + 1 }), 1).meldung, 'zukunft');
});
// Ein Profil, wie es bis Version 5 aussah, mit den Rängen r
const frueher = (P, r) => Object.assign(P, { stufe: 12, erfahrung: 50, punkte: 3, raenge: r, freiUmlernen: false });
test('Für jede ältere Version gibt es eine Umwandlung', () => { for (let v = 1; v < Stand.VERSION; v++) assert.equal(typeof Stand.UMWANDELN[v], 'function', 'Version ' + v); });
test('Ein Stand aus Version 1 behält Profil und laufende Nacht', () => {
  const alt = { daemon: 'moorling', fledermaus: 'falter', gargoyle: 'wicht', succubus: 'spucker', vampir: 'hund', engel: 'koenig' }, s = voll(), S = s.nacht;
  S.leben = 50; S.regie.fenster = 0; S.orte = S.orte.filter(x => x.art !== 'fenster'); S.gegner = S.gegner.filter(e => !e.waechter); S.gegner.forEach((e, i) => { e.art = Object.keys(alt)[i % 6]; }); const soll = JSON.parse(Stand.schreiben(s)), o = JSON.parse(Stand.schreiben(s));
  // Alte Zauber: Ränge kommen in die laufende Nacht
  frueher(o.profil, { funken: 3, zunder: 1, sternenfall: 2, eisdorn: 1 }); o.nacht.karten = { sternenfall: 2, zuckblitz: 1 }; o.nacht.phase = 'lauf'; o.nacht.offen = 0; o.nacht.wahl = null; o.nacht.spiegel = false;
  o.version = 1; for (const k of ['talente', 'wege', 'beginn', 'ware', 'freiUmlernen']) delete o.profil[k]; for (const k of ['talente', 'wach', 'wege', 'lichter', 'zurueck', 'splitter']) delete o.nacht[k]; for (const e of o.nacht.gegner) e.art = alt[e.art];
  soll.profil.beginn = ''; soll.profil.talente = {}; soll.profil.wege = { zunder: true, sternenfall: true };
  for (const p of soll.nacht.feind) p.von = 'succubus::dorn'; Object.assign(soll.nacht, { wiederkehr: false, schon: 0, erlitten: {}, letzter: '', wach: Object.fromEntries(G.Zauber.LISTE.map(id => [id, true])), wege: { funken: 'sternenfall' }, karten: Object.fromEntries(G.Zauber.LISTE.map(id => [id, id === 'funken' ? 4 : 1])), talente: {}, lichter: [], zurueck: null, splitter: Math.max(0, Math.min(6, Math.floor(soll.nacht.anfuehrer / 2)) - 1), phase: 'lauf', offen: 0, wahl: null, spiegel: false }); o.nacht.koenig = o.nacht.endgegner; delete o.nacht.endgegner;
  const r = Stand.lesen(JSON.stringify(o), 1); assert.equal(r.meldung, ''); assert.deepEqual(JSON.parse(Stand.schreiben(r.stand)), soll);
  for (const nacht of [null, 7, 'x', [], { gegner: [null, 3, { art: 'toString' }] }]) { const q = Stand.lesen(JSON.stringify({ version: 1, profil: o.profil, nacht }), 1); assert.equal(q.stand.nacht, null); assert.equal(q.stand.profil.gold, 77); }
});
test('Version 2: Ränge alter Passiver ziehen um, Beute und Nacht bleiben', () => {
  const s = voll(), o = JSON.parse(Stand.schreiben(s)); o.version = 2; frueher(o.profil, { funken: 2, zuckblitz: 1, windschritt: 4, glutherz: 1 }); delete o.profil.talente; delete o.profil.ware; for (const k of ['talente', 'wach', 'wege', 'lichter', 'zurueck', 'splitter']) delete o.nacht[k];
  o.profil.rucksack[0].werte = [['r:windschritt', 2], ['leben', 5]]; o.profil.angelegt = { ring1: { nr: 900, basis: 'ring', guete: 1, stufe: 9, name: 'x', werte: [['r:glutherz', 1]] } };
  o.nacht.karten = { eisdorn: 2, hochspannung: 1 }; o.nacht.phase = 'karten'; o.nacht.offen = 1; o.nacht.wahl = ['winterherz', 'funken', 'windschritt'];
  const { stand, meldung, von } = Stand.lesen(JSON.stringify(o), 1), P = stand.profil; assert.equal(meldung, ''); assert.equal(von, 2);
  assert.equal(P.ware, H.WARE); assert.equal(P.rucksack.length, o.profil.rucksack.length); assert.deepEqual(P.rucksack[0].werte[0], ['r:zuckblitz', 2]); assert.deepEqual(P.angelegt.ring1.werte, [['r:funken', 1]]);
  const S = stand.nacht; assert.deepEqual(S.karten, { funken: 2, irrlicht: 1, eisdorn: 2, frostring: 1, zuckblitz: 1, sturmkugel: 1 }); assert.deepEqual(S.wahl, ['*sog', 'funken', '*gold']); assert.equal(S.W.raenge.eisdorn, 2); assert.ok(N.waehlen(stand, 1)); N.schritt(stand, { x: 1, y: 0 });
});
test('Version 3: gelernte Zauber werden offene Wege, Beute bleibt, die Nacht geht weiter', () => {
  const s = voll(), o = JSON.parse(Stand.schreiben(s)); o.version = 3; frueher(o.profil, { funken: 2, zunder: 2, sternenfall: 3, zuckblitz: 1, springfunke: 1 }); o.profil.beginn = 'sternenfall'; o.profil.talente = { leben: 3 }; delete o.profil.wege;
  o.profil.rucksack[0].werte = [['r:hagel', 2], ['r:eisdorn', 1], ['leben', 5]]; for (const k of ['wege', 'lichter', 'zurueck', 'splitter']) delete o.nacht[k];
  Object.assign(o.nacht, { wach: { sternenfall: true, funken: true, zuckblitz: true }, karten: { sternenfall: 9 }, phase: 'karten', offen: 1, wahl: ['sternenfall', 'zunder', 'donner'] });
  const { stand, meldung, von } = Stand.lesen(JSON.stringify(o), 1), P = stand.profil, S = stand.nacht; assert.equal(meldung, ''); assert.equal(von, 3); assert.deepEqual(P.wege, { zunder: true, sternenfall: true, springfunke: true }); assert.equal(P.beginn, 'funken'); assert.deepEqual(P.talente, { leben: 3 }); assert.equal(P.gold, o.profil.gold); assert.equal(P.rucksack.length, o.profil.rucksack.length); assert.equal(B.summe(P.rucksack[0])['r:eisdorn'], 3);
  assert.deepEqual(S.wach, { funken: true, zuckblitz: true }); assert.deepEqual(S.wege, { funken: 'sternenfall' }); assert.equal(S.karten.funken, 10); assert.deepEqual(S.wahl, ['funken', '*sog', 'zuckblitz']); assert.ok(S.W.zauber.sternenfall && !S.W.zauber.funken); assert.ok(N.waehlen(stand, 2)); N.schritt(stand, { x: 1, y: 0 });
});
test('Version 4: Karten zum Entwickeln werden Gaben, besiegte Anführer zählen als Splitter', () => {
  const s = voll(), o = JSON.parse(Stand.schreiben(s)); o.version = 4; delete o.nacht.splitter; s.profil.wege.glutspur = o.profil.wege.glutspur = true; Object.assign(o.nacht, { wach: { funken: true, irrlicht: true }, wege: { funken: 'zunder' }, anfuehrer: 6, phase: 'karten', offen: 1, wahl: ['glutspur', 'jagdlichter'], zurueck: ['+irrlicht', 'eisdorn', '*heilung'] });
  const { stand, meldung } = Stand.lesen(JSON.stringify(o), 1), S = stand.nacht; assert.equal(meldung, ''); assert.deepEqual(stand.profil, s.profil); assert.deepEqual(S.wahl, ['*gold', 'eisdorn', '*heilung']); assert.equal(S.zurueck, null); assert.equal(S.splitter, 2);
  assert.ok(N.waehlen(stand, 1)); assert.ok(N.entwickelt(S)); while (S.phase === 'karten') N.waehlen(stand, 0); assert.ok(S.wege.irrlicht); assert.equal(S.phase, 'lauf'); assert.equal(S.splitter, 0);
  o.nacht = null; assert.equal(Stand.lesen(JSON.stringify(o), 1).meldung, '');
});
test('Version 5: Stufe und Zauberpunkte fallen weg, die laufende Nacht behält ihre Ränge', () => {
  const s = voll(), o = JSON.parse(Stand.schreiben(s)); o.version = 5; frueher(o.profil, { funken: 4, irrlicht: 9, eisdorn: 2 }); o.nacht.erfGesamt = 99; o.nacht.regie.truhe = 12;
  Object.assign(o.nacht, { wach: { funken: true, irrlicht: true, zuckblitz: true }, karten: { funken: 3, irrlicht: 5 }, wege: {}, phase: 'lauf', offen: 0, wahl: null });
  const { stand, meldung, von } = Stand.lesen(JSON.stringify(o), 1), S = stand.nacht; assert.equal(meldung, ''); assert.equal(von, 5); assert.deepEqual(stand.profil, s.profil); assert.deepEqual(S.karten, { funken: 7, irrlicht: 10, zuckblitz: 1 }); assert.ok(N.schlaeft(stand, 'eisdorn')); assert.ok(!('erfGesamt' in S) && !('truhe' in S.regie)); N.schritt(stand, { x: 1, y: 0 });
});
test('Version 6: Gekaufte Wege bleiben, in der laufenden Nacht tauchen die Fenster noch auf', () => {
  const s = voll(), o = JSON.parse(Stand.schreiben(s)); o.version = 6; delete o.nacht.entdeckt; delete o.nacht.regie.fenster; o.nacht.orte = [{ art: 'truhe', x: 9000, y: 0, segen: '' }]; o.nacht.phase = 'lauf'; o.nacht.offen = 0; o.nacht.wahl = null;
  const { stand, meldung, von } = Stand.lesen(JSON.stringify(o), 1), S = stand.nacht; assert.equal(meldung, ''); assert.equal(von, 6); assert.deepEqual(stand.profil, s.profil); assert.ok(stand.profil.wege.donner); assert.deepEqual(S.entdeckt, []); N.schritt(stand, { x: 1, y: 0 }); assert.equal(S.orte.filter(x => x.art === 'fenster').length, 2);
});
test('Version 7: Die laufende Nacht bekommt eine Schonfrist und zählt den erlittenen Schaden, sonst bleibt alles', () => {
  const s = voll(), o = JSON.parse(Stand.schreiben(s)); s.nacht.feind = [{ x: 90, y: 0, ax: 90, ay: 0, vx: 1, vy: 0, s: 5, rest: 2, von: 'succubus::dorn' }]; o.nacht.feind = [{ x: 90, y: 0, ax: 90, ay: 0, vx: 1, vy: 0, s: 5, rest: 2 }]; o.version = 7; for (const k of ['schon', 'erlitten', 'letzter']) delete o.nacht[k]; const { stand, meldung, von } = Stand.lesen(JSON.stringify(o), 1); assert.equal(meldung, ''); assert.equal(von, 7); Object.assign(s.nacht, { schon: 0, erlitten: {}, letzter: '' }); assert.deepEqual(JSON.parse(Stand.schreiben(stand)), JSON.parse(Stand.schreiben(s)));
});
test('Version 8: Wer noch keine Wiederkehr kannte, darf in der laufenden Nacht einmal aufstehen; zu viele Ränge werden gekappt', () => {
  const s = voll(), o = JSON.parse(Stand.schreiben(s)); o.version = 8; delete o.nacht.wiederkehr; o.profil.talente = { wiederkehr: 5, geschosse: 9, gold: 7, leben: 2 };
  const { stand, meldung, von } = Stand.lesen(JSON.stringify(o), 1); assert.equal(meldung, ''); assert.equal(von, 8); assert.equal(stand.nacht.wiederkehr, false); assert.deepEqual(stand.profil.talente, { leben: 2, wiederkehr: 2, geschosse: 2, gold: 5 });
});
test('Version 9: Gold für Scharfblick kommt zurück, ein Talent zur Wahl wird neu gemischt', () => {
  const s = voll(), o = JSON.parse(Stand.schreiben(s)); o.version = 9; o.profil.gold = 40; o.profil.talente = { leben: 2, krit: 3 }; Object.assign(o.nacht, { phase: 'karten', offen: 1, splitter: 0, zurueck: null, wahl: ['krit', 'funken', 'eisdorn'], talente: { krit: 2, leben: 4 } });
  const { stand, meldung, von } = Stand.lesen(JSON.stringify(o), 1), S = stand.nacht; assert.equal(meldung, ''); assert.equal(von, 9); assert.equal(stand.profil.gold, 40 + 60 + 150 + 350); assert.deepEqual(stand.profil.talente, { leben: 2 }); assert.deepEqual(S.talente, { leben: 4 });
  assert.equal(S.phase, 'lauf'); assert.equal(S.offen, 1); S.leben = S.W.leben; N.schritt(stand, { x: 0, y: 0 }); assert.equal(S.phase, 'karten'); assert.ok(S.wahl.every(id => G.Zauber.ZAUBER[id]));
  const ohne = JSON.parse(Stand.schreiben(voll())); ohne.version = 9; const r = Stand.lesen(JSON.stringify(ohne), 1); assert.equal(r.stand.profil.gold, 77); assert.equal(r.meldung, '');
});
test('Version 10: Vom Fluch bleiben zwei Ränge, das Gold für höhere kommt zurück', () => {
  for (const [hatte, bleibt, gold] of [[5, 2, 9000], [3, 2, 2000], [2, 2, 0], [1, 1, 0]]) {
    const o = JSON.parse(Stand.schreiben(voll())); o.version = 10; o.profil.gold = 40; o.profil.talente = { leben: 2, fluch: hatte };
    const { stand, meldung, von } = Stand.lesen(JSON.stringify(o), 1); assert.equal(meldung, ''); assert.equal(von, 10); assert.deepEqual(stand.profil.talente, { leben: 2, fluch: bleibt }); assert.equal(stand.profil.gold, 40 + gold); assert.ok(stand.nacht);
  }
});
test('Eine unpassende Nacht wird verworfen, der Rest bleibt', () => {
  for (const kaputt of [n => { n.v = 0; }, n => { n.gegner[0].art = 'gibtsnicht'; }, n => { n.x = null; }, n => { n.schon = 'x'; }, n => { n.mischen = null; }, n => { n.letzter = 'toString::nah'; }, n => { n.erlitten = { 'daemon::nah': { n: 1 } }; }, n => { n.erlitten = { fremd: { n: 1, summe: 1, max: 1 } }; }, n => { n.feind = [{ x: 0, y: 0, von: 'x' }]; }, n => { n.erf = 1e99; }, n => { n.zeit = 1e99; }, n => { n.regie.naechste = -1e99; }, n => { n.offen = 1e9; }, n => { delete n.regie; }, n => { n.phase = 'karten'; n.wahl = null; }, n => { n.karten.fremd = 1; }, n => { n.karten.funken = 1e99; }, n => { n.karten.funken = 'x'; }, n => { n.wach.fremd = true; }, n => { n.talente.leben = 'x'; }, n => { delete n.wach; }, n => { delete n.splitter; }, n => { n.splitter = 1e9; }, n => { n.wege.funken = 'hagel'; }, n => { n.wege = { funken: 'toString' }; }, n => { n.lichter = [null]; }, n => { n.entdeckt = ['fremd']; }, n => { delete n.entdeckt; }, n => { n.orte = [{ art: 'fremd', x: 0, y: 0 }]; }, n => { n.orte = [{ art: 'fenster', x: 0, y: 0, birgt: 'toString', waechter: 0, rest: 1 }]; }, n => { n.regie.fenster = null; }, n => { n.phase = 'karten'; n.wahl = ['+zunder']; }]) {
    const o = JSON.parse(Stand.schreiben(voll())); kaputt(o.nacht); const r = Stand.lesen(JSON.stringify(o), 1); assert.equal(r.meldung, 'nacht'); assert.equal(r.stand.nacht, null); assert.equal(r.stand.profil.gold, 77); assert.ok(r.stand.profil.rucksack.length > 3);
  }
});
test('Unbekannte Stücke fliegen raus, unsinnige Talente und Wege auch', () => {
  const o = JSON.parse(Stand.schreiben(voll())); o.nacht = null; o.profil.rucksack[0].basis = 'fremd'; o.profil.talente = { leben: 99, gibtsnicht: 3, krit: -1 }; o.profil.wege = { donner: true, hagel: 1, fremd: true };
  const n = o.profil.rucksack.length, r = Stand.lesen(JSON.stringify(o), 1).stand.profil; assert.equal(r.rucksack.length, n - 1); assert.deepEqual(r.talente, { leben: G.Talente.KAUFBAR }); assert.deepEqual(r.wege, { donner: true });
});
test('3.000 zufällig beschädigte Stände: Laden stürzt nie ab, danach ist immer eine neue Nacht spielbar', () => {
  const text = Stand.schreiben(voll()), o = { zufall: 77 }, muell = [null, -1, 1e99, 'x', [], {}, true, 0]; let gescheitert = 0;
  for (let i = 0; i < 3000; i++) {
    let t;
    if (i % 2) { const p = Z.ganz(o, 0, text.length - 1); t = text.slice(0, p) + (i % 4 === 1 ? '' : 'x') + text.slice(p + Z.ganz(o, 1, 5)); }
    else {
      const d = JSON.parse(text); let q = d; for (let k = 0; k < 5; k++) { const s = Object.keys(q); if (!s.length) break; const n = Z.waehle(o, s); if (q[n] && typeof q[n] === 'object' && Z.chance(o, 0.75)) q = q[n]; else { q[n] = Z.waehle(o, muell); break; } }
      t = JSON.stringify(d);
    }
    const { stand } = Stand.lesen(t, 1);
    Stand.schreiben(stand);
    if (i % 10 === 0) {
      const spielen = () => { for (let k = 0; k < 20; k++) { if (stand.nacht.phase === 'karten') N.waehlen(stand, 0); else N.schritt(stand, { x: 1, y: 0 }); } };
      // Eine unbemerkt beschädigte Nacht darf scheitern, app.js verwirft dann nur sie. Alles andere muss heil sein.
      if (stand.nacht) try { spielen(); } catch (e) { gescheitert++; }
      stand.nacht = null;
      N.neu(stand, 1); spielen(); endlich(stand.profil);
    }
  }
  assert.ok(gescheitert < 30, 'gescheiterte Nächte: ' + gescheitert);
});
