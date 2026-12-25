// Spielstand: lesen, umwandeln, verwerfen, nie abstürzen
const test = require('node:test'), assert = require('node:assert/strict');
const { G, endlich, zufallslauf } = require('./hilfe');
const { Stand, Nacht: N, Heldin: H, Beute: B, Zufall: Z } = G;
function voll() {
  const s = Stand.neu(4), P = s.profil; P.stufe = 12; P.punkte = 12; for (const id of ['funken', 'funken', 'zunder', 'eisdorn', 'frostring']) H.lernen(P, id);
  for (let i = 0; i < 12; i++) P.rucksack.push(B.erzeugen(P, 15, 0.3)); for (const d of P.rucksack.slice(0, 6)) H.anlegen(P, d.nr);
  N.neu(s, 5); const w = zufallslauf(3); for (let i = 0; i < 2500; i++) { if (s.nacht.phase === 'karten') N.waehlen(s, 0); else { N.schritt(s, w()); s.nacht.leben = Math.max(50, s.nacht.leben); } }
  return s;
}
test('Hin und zurück bleibt alles gleich', () => { const s = voll(), t = Stand.schreiben(s), r = Stand.lesen(t, 1); assert.equal(r.meldung, ''); assert.deepEqual(JSON.parse(Stand.schreiben(r.stand)), JSON.parse(t)); assert.ok(r.stand.nacht.W.zauber.funken); });
test('Leer, kaputt oder fremd ergibt einen neuen Stand', () => {
  assert.equal(Stand.lesen(null, 1).meldung, 'neu'); assert.equal(Stand.lesen('', 1).meldung, 'neu');
  for (const t of ['{', 'null', '7', '[]', '"x"', '{"version":0}', '{"version":"1"}', '{"profil":{}}']) { const r = Stand.lesen(t, 1); assert.equal(r.meldung, 'defekt', t); assert.equal(r.stand.version, Stand.VERSION); assert.equal(r.stand.profil.punkte, 1); }
  assert.equal(Stand.lesen(JSON.stringify({ version: Stand.VERSION + 1 }), 1).meldung, 'zukunft');
});
test('Für jede ältere Version gibt es eine Umwandlung', () => { for (let v = 1; v < Stand.VERSION; v++) assert.equal(typeof Stand.UMWANDELN[v], 'function', 'Version ' + v); });
test('Ein Stand aus Version 1 behält Profil und laufende Nacht', () => {
  const alt = { daemon: 'moorling', fledermaus: 'falter', gargoyle: 'wicht', succubus: 'spucker', vampir: 'hund', engel: 'koenig' }, s = voll(), S = s.nacht;
  S.gegner.forEach((e, i) => { e.art = Object.keys(alt)[i % 6]; }); const soll = JSON.parse(Stand.schreiben(s)), o = JSON.parse(Stand.schreiben(s));
  o.version = 1; for (const e of o.nacht.gegner) e.art = alt[e.art]; o.nacht.koenig = o.nacht.endgegner; delete o.nacht.endgegner;
  const r = Stand.lesen(JSON.stringify(o), 1); assert.equal(r.meldung, ''); assert.deepEqual(JSON.parse(Stand.schreiben(r.stand)), soll);
  for (const nacht of [null, 7, 'x', [], { gegner: [null, 3, { art: 'toString' }] }]) { const q = Stand.lesen(JSON.stringify({ version: 1, profil: o.profil, nacht }), 1); assert.equal(q.stand.nacht, null); assert.equal(q.stand.profil.stufe, 12); }
});
test('Eine unpassende Nacht wird verworfen, der Rest bleibt', () => {
  for (const kaputt of [n => { n.v = 0; }, n => { n.gegner[0].art = 'gibtsnicht'; }, n => { n.x = null; }, n => { delete n.regie; }, n => { n.phase = 'karten'; n.wahl = null; }, n => { n.karten.fremd = 1; }]) {
    const o = JSON.parse(Stand.schreiben(voll())); kaputt(o.nacht); const r = Stand.lesen(JSON.stringify(o), 1); assert.equal(r.meldung, 'nacht'); assert.equal(r.stand.nacht, null); assert.equal(r.stand.profil.stufe, 12); assert.ok(r.stand.profil.rucksack.length > 3);
  }
});
test('Unbekannte Stücke fliegen raus, unpassende Ränge werden wieder zu Punkten', () => {
  const o = JSON.parse(Stand.schreiben(voll())); o.nacht = null; o.profil.rucksack[0].basis = 'fremd'; o.profil.raenge = { funken: 2, hagel: 5, gibtsnicht: 3 };
  const n = o.profil.rucksack.length, r = Stand.lesen(JSON.stringify(o), 1).stand.profil; assert.equal(r.rucksack.length, n - 1); assert.deepEqual(r.raenge, { funken: 2 }); assert.equal(r.punkte, 10);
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
      stand.nacht = null; if (!H.hatAngriff(stand.profil.raenge)) stand.profil.raenge.funken = 1;
      N.neu(stand, 1); spielen(); endlich(stand.profil);
    }
  }
  assert.ok(gescheitert < 30, 'gescheiterte Nächte: ' + gescheitert);
});
