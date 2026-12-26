// Spielstand: lesen, umwandeln, verwerfen, nie abstürzen
const test = require('node:test'), assert = require('node:assert/strict');
const { G, endlich, zufallslauf } = require('./hilfe');
const { Stand, Nacht: N, Zauber: Zb, Zufall: Z } = G;
// Ein Stand mitten in einer belebten Nacht
function voll() {
  const s = Stand.neu(4), P = s.profil; P.gold = 77; P.talente = { leben: 2 }; P.wege.donnerkeil = true;
  const S = N.neu(s, 5, 'kettenblitz'); Object.assign(S, { raenge: { kettenblitz: 3, frostwelle: 4, feuerball: 5 }, wege: { frostwelle: 'eispanzer', feuerball: 'sternenfall' }, wandel: { feuerball: 'sonnensturz' }, linsen: { feuerball: ['sammellinse', 'strudellinse'], kettenblitz: ['zwillingslinse'] } }); S.zeit = 30 * 60 * 3; S.regie.i = 3; N.werteNeu(s);
  const w = zufallslauf(3); for (let i = 0; i < 2500; i++) { if (S.phase === 'karten') N.waehlen(s, 0); else { N.schritt(s, w()); S.leben = Math.max(50, S.leben); } }
  return s;
}
const TEXT = Stand.schreiben(voll()), kopie = () => JSON.parse(TEXT);

test('Hin und zurück bleibt alles gleich', () => { const r = Stand.lesen(TEXT, 1), S = r.stand.nacht; assert.equal(r.meldung, ''); assert.deepEqual(JSON.parse(Stand.schreiben(r.stand)), kopie()); assert.ok(!TEXT.includes('"W"')); assert.equal(S.W.zauber.feuerball.form, 'sonnensturz'); assert.ok(S.gegner.length > 20 && S.erlitten && S.funde.length); });

test('Leer, kaputt oder fremd ergibt einen neuen Stand', () => {
  assert.equal(Stand.lesen(null, 1).meldung, 'neu'); assert.equal(Stand.lesen('', 1).meldung, 'neu');
  for (const t of ['{', 'null', '7', '[]', '"x"', '{"version":0}', '{"version":"1"}', '{"profil":{}}']) { const r = Stand.lesen(t, 1); assert.equal(r.meldung, 'defekt', t); assert.equal(r.stand.version, Stand.VERSION); assert.equal(r.stand.profil.gold, 0); }
  assert.equal(Stand.lesen(JSON.stringify({ version: Stand.VERSION + 1 }), 1).meldung, 'zukunft');
});

test('Stände aus der Zeit vor den neuen Zaubern beginnen von vorn, nur die Einstellungen bleiben', () => {
  for (let v = 1; v < Stand.NEUANFANG; v++) {
    const alt = { version: v, profil: { gold: 900, stufe: 12, rucksack: [{ nr: 1 }], wege: { zunder: true }, talente: { leben: 3 } }, nacht: { karten: { funken: 3 }, gegner: [] }, optionen: { ton: false, zahlen: true, verwerten: 2 } };
    const { stand, meldung, von } = Stand.lesen(JSON.stringify(alt), 1); assert.equal(meldung, 'neuanfang'); assert.equal(von, v); assert.deepEqual(stand.profil, G.Heldin.neu(1)); assert.equal(stand.nacht, null); assert.deepEqual(stand.optionen, { ton: false, zahlen: true, akku: false }); assert.equal(Stand.lesen(Stand.schreiben(stand), 1).meldung, '', 'der Hinweis kommt nur einmal');
  }
  for (let v = Stand.NEUANFANG; v < Stand.VERSION; v++) assert.equal(typeof Stand.UMWANDELN[v], 'function', 'Version ' + v);
});

test('Version 12 bleibt ganz erhalten, auch mitten in der Nacht. Neu ist nur „Akku sparen“, anfangs aus', () => {
  const s = Stand.neu(4); s.profil.gold = 321; s.profil.talente.leben = 2; s.profil.wege.prisma = true; G.Nacht.neu(s, 7, 'feuerball'); for (let i = 0; i < 300; i++) G.Nacht.schritt(s, { x: 1, y: 0 });
  const alt = JSON.parse(Stand.schreiben(s)); alt.version = 12; delete alt.optionen.akku; alt.optionen.ton = false; const { stand, meldung } = Stand.lesen(JSON.stringify(alt), 1);
  assert.equal(meldung, ''); assert.deepEqual(stand.profil, s.profil); assert.equal(stand.nacht.zeit, s.nacht.zeit); assert.deepEqual(stand.optionen, { ton: false, zahlen: true, akku: false }); assert.equal(stand.version, Stand.VERSION);
});
test('Version 14: Alte Glut bleibt gewöhnlich, Sammelsteine überstehen das Speichern', () => {
  const s = Stand.neu(4), S = G.Nacht.neu(s, 7, 'feuerball'); S.funde = [{ art: 'glut', x: 50, y: 0, ax: 50, ay: 0, zu: 0, n: 2 }]; const alt = JSON.parse(Stand.schreiben(s)); alt.version = 14;
  const a = Stand.lesen(JSON.stringify(alt), 1); assert.equal(a.meldung, ''); assert.deepEqual(a.stand.nacht.funde, S.funde); assert.equal(a.stand.version, Stand.VERSION);
  S.funde[0].rot = true; const b = Stand.lesen(Stand.schreiben(s), 1); assert.equal(b.meldung, ''); assert.equal(b.stand.nacht.funde[0].rot, true);
});
test('Version 13: Zähe Anführer gibt es nicht mehr, die laufende Nacht geht trotzdem weiter', () => {
  const s = Stand.neu(4), S = G.Nacht.neu(s, 7, 'feuerball'); G.Nacht.gegnerNeu(S, 'daemon', 90, 0, 'dornig'); const alt = JSON.parse(Stand.schreiben(s)); alt.version = 13; alt.nacht.gegner[0].elite = 'zaeh';
  const { stand, meldung } = Stand.lesen(JSON.stringify(alt), 1); assert.equal(meldung, ''); assert.equal(stand.nacht.gegner[0].elite, 'flink'); assert.equal(stand.version, Stand.VERSION); assert.equal(Stand.lesen(JSON.stringify({ version: 13, nacht: { gegner: 5 } }), 1).meldung, 'nacht');
});
test('Eine unpassende Nacht wird verworfen, der Rest bleibt', () => {
  const schlaeft = Zb.LISTE.find(id => !kopie().nacht.raenge[id]), kaputt = {
    fassung: n => { n.v = 0; }, gegner: n => { n.gegner[0].art = 'gibtsnicht'; }, gegnerwert: n => { delete n.gegner[0].brand; }, ort: n => { n.x = null; }, schonfrist: n => { n.schon = 'x'; }, panzer: n => { delete n.panzer; },
    weit: n => { n.x = 1e99; }, weiterGegner: n => { n.gegner[0].y = -1e30; }, riesig: n => { n.wirkungen = [{ art: 'feld', id: 'feuerball', x: 0, y: 0, r: 1e9, rest: 1, t: 0, warte: 0 }]; },
    letzter: n => { n.letzter = 'toString::nah'; }, erlitten: n => { n.erlitten = { 'daemon::nah': { n: 1 } }; }, quelle: n => { n.erlitten = { fremd: { n: 1, summe: 1, max: 1 } }; }, dorn: n => { n.feind = [{ x: 0, y: 0, von: 'x' }]; },
    erfahrung: n => { n.erf = 1e99; }, zeit: n => { n.zeit = 1e99; }, welle: n => { n.regie.naechste = -1e99; }, regie: n => { delete n.regie; }, offen: n => { n.offen = 1e9; }, truhen: n => { n.truhen = 1e9; },
    keinRang: n => { n.raenge = {}; }, fremderZauber: n => { n.raenge.funken = 1; }, hoherRang: n => { n.raenge.feuerball = 9; }, krummerRang: n => { n.raenge.feuerball = 1.5; }, zuViele: n => { Object.assign(n.raenge, { feuerball: 1, frostwelle: 1, kettenblitz: 1, weihwasser: 1, lichtstrahl: 1 }); },
    falscherWeg: n => { n.wege.kettenblitz = 'sternenfall'; }, wegGeerbt: n => { n.wege = { kettenblitz: 'toString' }; }, wegSchlaeft: n => { n.wege[schlaeft] = Zb.ZAUBER[schlaeft].wege[0]; }, falscherWandel: n => { n.wandel.frostwelle = 'sonnensturz'; },
    alteLinse: n => { n.linsen.feuerball = ['glutlinse']; }, dreiLinsen: n => { n.linsen.feuerball = ['sammellinse', 'strudellinse', 'bannlinse']; }, gegensatz: n => { n.linsen.feuerball = ['sammellinse', 'streulinse']; }, linseSchlaeft: n => { n.linsen[schlaeft] = ['bannlinse']; }, alteFassung: n => { n.v = 1; }, seelen: n => { n.seelen = { feuerball: 'x' }; }, fremderTakt: n => { n.takt['bann:toString'] = 1; },
    wirkung: n => { n.wirkungen = [null]; }, fremdeWirkung: n => { n.wirkungen = [{ art: 'toString', id: 'feuerball', x: 0, y: 0, rest: 1, t: 0, warte: 0 }]; }, wirkungSchlaeft: n => { n.wirkungen = [{ art: 'ball', id: schlaeft, x: 0, y: 0, rest: 1, t: 0, warte: 0 }]; },
    fund: n => { n.funde = [{ art: 'ding', x: 0, y: 0, n: 0 }]; }, roterTrank: n => { n.funde = [{ art: 'trank', x: 0, y: 0, n: 0, rot: true }]; }, entdeckt: n => { n.entdeckt = ['fremd']; }, orte: n => { n.orte = [{ art: 'fremd', x: 0, y: 0 }]; }, fenster: n => { n.orte = [{ art: 'fenster', x: 0, y: 0, von: 'feuerball', birgt: 'toString', waechter: 0, rest: 1 }]; }, fremdesFenster: n => { n.orte = [{ art: 'fenster', x: 0, y: 0, von: 'feuerball', birgt: 'prisma', waechter: 0, rest: 1 }]; }, fensterSchlaeft: n => { n.orte = [{ art: 'fenster', x: 0, y: 0, von: schlaeft, birgt: '', waechter: 0, rest: 1 }]; },
    keineWahl: n => { n.phase = 'karten'; n.wahl = null; }, falscheWahl: n => { n.phase = 'karten'; n.aus = 'aufstieg'; n.wahl = ['glutlinse:feuerball']; }, woher: n => { n.phase = 'karten'; n.aus = 'x'; n.wahl = ['feuerball']; }
  };
  for (const k in kaputt) { const o = kopie(); kaputt[k](o.nacht); const r = Stand.lesen(JSON.stringify(o), 1); assert.equal(r.meldung, 'nacht', k); assert.equal(r.stand.nacht, null); assert.equal(r.stand.profil.gold, 77); assert.deepEqual(r.stand.profil.wege, { donnerkeil: true }); }
});

test('Unsinnige Talente, Wege und Zahlen fliegen raus', () => {
  const o = kopie(); o.nacht = null; Object.assign(o.profil, { gold: -5, grad: 7, freierGrad: 1, beginn: 'toString', talente: { leben: 99, wiederkehr: 5, gibtsnicht: 3, schaden: -1 }, wege: { prisma: true, mondsichel: 1, fremd: true }, rucksack: [1] });
  const P = Stand.lesen(JSON.stringify(o), 1).stand.profil; assert.deepEqual(P.talente, { leben: 5, wiederkehr: 2 }); assert.deepEqual(P.wege, { prisma: true }); assert.equal(P.gold, 0); assert.equal(P.grad, 1); assert.equal(P.beginn, ''); assert.ok(!('rucksack' in P));
});

test('Karten und Truhen überstehen das Speichern', () => {
  for (const wahl of [['feuerball', 'weihwasser', '*gold'], ['donnerkeil', 'bannlinse:kettenblitz', '*sog']]) { const o = kopie(); Object.assign(o.nacht, { phase: 'karten', wahl, aus: 'truhe', truhen: 1, offen: 0 }); const { stand, meldung } = Stand.lesen(JSON.stringify(o), 1); assert.equal(meldung, ''); assert.deepEqual(stand.nacht.wahl, wahl); assert.ok(N.waehlen(stand, 0)); assert.equal(stand.nacht.phase, 'lauf'); }
});

test('3.000 zufällig beschädigte Stände: Laden stürzt nie ab, danach ist immer eine neue Nacht spielbar', () => {
  const o = { zufall: 77 }, muell = [null, -1, 1e99, 'x', [], {}, true, 0]; let gescheitert = 0;
  for (let i = 0; i < 3000; i++) {
    let t;
    if (i % 2) { const p = Z.ganz(o, 0, TEXT.length - 1); t = TEXT.slice(0, p) + (i % 4 === 1 ? '' : 'x') + TEXT.slice(p + Z.ganz(o, 1, 5)); }
    else {
      const d = kopie(); let q = d; for (let k = 0; k < 5; k++) { const s = Object.keys(q); if (!s.length) break; const n = Z.waehle(o, s); if (q[n] && typeof q[n] === 'object' && Z.chance(o, 0.75)) q = q[n]; else { q[n] = Z.waehle(o, muell); break; } }
      t = JSON.stringify(d);
    }
    const { stand } = Stand.lesen(t, 1);
    Stand.schreiben(stand);
    if (i % 10 === 0) {
      const spielen = () => { for (let k = 0; k < 20; k++) { if (stand.nacht.phase === 'karten') N.waehlen(stand, 0); else N.schritt(stand, { x: 1, y: 0 }); } };
      // Eine unbemerkt beschädigte Nacht darf scheitern, app.js verwirft dann nur sie. Alles andere muss heil sein.
      if (stand.nacht) try { spielen(); } catch (e) { gescheitert++; }
      stand.nacht = null; N.neu(stand, 1); spielen(); endlich(stand.profil);
    }
  }
  assert.ok(gescheitert < 30, 'gescheiterte Nächte: ' + gescheitert);
});
