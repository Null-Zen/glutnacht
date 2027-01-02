// Spielstand: lesen, umwandeln, verwerfen, nie abstürzen
const test = require('node:test'), assert = require('node:assert/strict');
const { G, endlich, zufallslauf, allesOffen } = require('./hilfe');
const { Stand, Nacht: N, Zauber: Zb, Zufall: Z } = G;
// Ein Stand mitten in einer belebten Nacht
function voll() {
  const s = allesOffen(4), P = s.profil; P.gold = 77; P.talente = { leben: 2 }; P.entdeckt.donnerkeil = true;
  const S = N.neu(s, 5, 'kettenblitz'); Object.assign(S, { raenge: { kettenblitz: 3, frostwelle: Zb.HOECHSTRANG, feuerball: Zb.HOECHSTRANG }, evo: { frostwelle: 'scherbenfrost', feuerball: 'sternenfall' }, linse: { feuerball: 'strudellinse', kettenblitz: 'bannlinse' } }); S.zeit = 30 * 60 * 3; S.regie.i = 3; N.werteNeu(s);
  const w = zufallslauf(3); for (let i = 0; i < 2500; i++) { if (S.phase === 'karten') N.waehlen(s, 0); else { N.schritt(s, w()); S.leben = Math.max(50, S.leben); } }
  return s;
}
const TEXT = Stand.schreiben(voll()), kopie = () => JSON.parse(TEXT);

test('Hin und zurück bleibt alles gleich', () => { const r = Stand.lesen(TEXT, 1), S = r.stand.nacht; assert.equal(r.meldung, ''); assert.deepEqual(JSON.parse(Stand.schreiben(r.stand)), kopie()); assert.ok(!TEXT.includes('"W"')); assert.equal(S.W.zauber.feuerball.form, 'sternenfall'); assert.ok(S.gegner.length > 20 && S.erlitten && S.funde.length); });

test('Leer, kaputt oder fremd ergibt einen neuen Stand', () => {
  assert.equal(Stand.lesen(null, 1).meldung, 'neu'); assert.equal(Stand.lesen('', 1).meldung, 'neu');
  for (const t of ['{', 'null', '7', '[]', '"x"', '{"version":0}', '{"version":"1"}', '{"profil":{}}']) { const r = Stand.lesen(t, 1); assert.equal(r.meldung, 'defekt', t); assert.equal(r.stand.version, Stand.VERSION); assert.equal(r.stand.profil.gold, 0); }
  assert.equal(Stand.lesen(JSON.stringify({ version: Stand.VERSION + 1 }), 1).meldung, 'zukunft');
});

test('Stände aus der Zeit vor den neuen Zaubern beginnen von vorn, nur die Einstellungen bleiben', () => {
  for (let v = 1; v < Stand.NEUANFANG; v++) {
    const alt = { version: v, profil: { gold: 900, stufe: 12, rucksack: [{ nr: 1 }], wege: { zunder: true }, talente: { leben: 3 } }, nacht: { karten: { funken: 3 }, gegner: [] }, optionen: { ton: false, zahlen: true, verwerten: 2 } };
    const { stand, meldung, von } = Stand.lesen(JSON.stringify(alt), 1); assert.equal(meldung, 'neuanfang'); assert.equal(von, v); assert.deepEqual(stand.profil, G.Heldin.neu(1)); assert.equal(stand.nacht, null); assert.deepEqual(stand.optionen, { ton: false, zahlen: true, akku: false, evolutionen: false, linsenwahl: false, gratis: false }); assert.equal(Stand.lesen(Stand.schreiben(stand), 1).meldung, '', 'der Hinweis kommt nur einmal');
  }
});

test('Versionen 12 bis 37: Das große Fenster ist neu. Level 1 beginnt von vorn, und der alte Stand liegt mit Gold, Talenten und Entdecktem unter „Alles offen“ bereit', () => {
  const bilanz = { naechte: 9, siege: 1, besiegt: 5000, laengste: 400 };
  for (let v = Stand.NEUANFANG; v < 38; v++) {
    const alt = { version: v, profil: { zufall: 7, gold: 321, talente: { leben: 2, geschosse: 1 }, beginn: 'feuerball', grad: 1, freierGrad: 1, bilanz }, nacht: { v: 5, gegner: [{}], raenge: { feuerball: 3 } }, optionen: { ton: false, zahlen: true, akku: true }, regler: { 'succubus.v': 60 } };
    const { stand, meldung, von } = Stand.lesen(JSON.stringify(alt), 1); assert.deepEqual([meldung, von, stand.version, stand.nacht], ['umbau', v, Stand.VERSION, null]);
    assert.deepEqual(stand.profil, G.Heldin.neu(1), 'Level 1 beginnt von vorn'); assert.deepEqual([stand.optionen.ton, stand.optionen.akku, stand.regler], [false, true, { 'succubus.v': 60 }], 'Einstellungen bleiben');
    const P = stand.beiseite; assert.deepEqual([P.alles, P.gold, P.talente, P.grad, P.beginn, P.bilanz.naechte, P.bilanz.siege], [true, 321 + 160 + 3000, {}, 1, 'feuerball', 9, 1]);
    const r = Stand.lesen(Stand.schreiben(stand), 1); assert.equal(r.meldung, '', 'der Hinweis kommt nur einmal'); assert.deepEqual(r.stand.beiseite, P);
    assert.ok(Stand.tauschen(stand)); assert.equal(stand.profil.gold, 3481); N.neu(stand, 3, 'sonnenuhr'); assert.deepEqual(stand.nacht.raenge, { sonnenuhr: 1 }, 'dort ist alles offen'); assert.equal(Stand.tauschen(stand), false, 'nicht mitten in der Nacht');
    for (const kaputt of [{ nacht: null }, { nacht: 5 }, { profil: null }, { profil: 5 }, { profil: { entdeckt: 5, wege: 3 } }, { beiseite: 7 }]) { const k = Stand.lesen(JSON.stringify(Object.assign({ version: v, profil: {} }, kaputt)), 1).stand; assert.equal(k.version, Stand.VERSION); assert.equal(k.nacht, null); assert.deepEqual(k.profil, G.Heldin.neu(1)); }
  }
});
test('Entdecktes unter alten Namen bleibt entdeckt: die Wege vor Version 17, die Lichtzauber vor 19, der Gletscher vor 20', () => {
  const alt = (version, profil) => Stand.lesen(JSON.stringify({ version, profil }), 1).stand.beiseite;
  assert.deepEqual(alt(16, { wege: { sternenfall: true, prisma: true, klingenkranz: true, gnadenquell: true, mondsichel: true } }).entdeckt, { sternenfall: true, klingenmuehle: true, gral: true }); assert.deepEqual(alt(16, { wege: { sternenfall: 'x' } }).entdeckt, {});
  const P = alt(18, { beginn: 'prisma', entdeckt: { regenbogen: true, kaleidoskop: true, sternenfall: true } }); assert.deepEqual([P.beginn, P.entdeckt], ['sonnenuhr', { prisma: true, kaleidoskop: true, sternenfall: true }]);
  assert.deepEqual(alt(19, { entdeckt: { gletscher: true, gral: true } }).entdeckt, { tsunami: true, gral: true });
});
test('Zwei Profile: Das echte und das zum Testen verändern sich nie gegenseitig, und beide überstehen das Speichern', () => {
  const s = Stand.neu(4); s.profil.gold = 40; s.profil.taten.kettenblitz = 700; assert.ok(Stand.tauschen(s)); assert.deepEqual([s.profil.alles, s.profil.gold, s.beiseite.gold], [true, 0, 40]); s.profil.gold = 900; s.profil.grad = 2;
  const r = Stand.lesen(Stand.schreiben(s), 9); assert.equal(r.meldung, ''); assert.deepEqual(JSON.parse(Stand.schreiben(r.stand)), JSON.parse(Stand.schreiben(s))); assert.ok(Stand.tauschen(r.stand)); assert.deepEqual([r.stand.profil.alles, r.stand.profil.gold, r.stand.profil.taten.kettenblitz, r.stand.beiseite.taten.kettenblitz, r.stand.beiseite.gold], [false, 40, 700, 0, 900]);
  s.beiseite.alles = true; assert.equal(Stand.lesen(Stand.schreiben(s), 9).stand.beiseite, null, 'zwei gleiche gibt es nicht');
});
test('Taten: Unsinn fällt weg, der Rest bleibt', () => {
  const lesen = taten => { const s = Stand.neu(4); s.profil.taten = taten; return Stand.lesen(Stand.schreiben(s), 1).stand.profil.taten; }, leer = G.Fortschritt.neu();
  for (const x of [null, 5, 'x', [], {}, { quatsch: 3, toString: 1 }, { regen: 'x', tempo: -4, kettenblitz: null }]) assert.deepEqual(lesen(x), leer); assert.deepEqual(lesen({ kettenblitz: 1e99, regen: 12.7 }), Object.assign({}, leer, { kettenblitz: 6000, regen: 12 }));
});
test('Das Gedächtnis des Zauberbuchs: Unsinn fällt weg, der Rest bleibt', () => {
  const lesen = (erste, weit) => { const s = Stand.neu(4); Object.assign(s.profil, { erste, weit }); const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); return [r.stand.profil.erste, r.stand.profil.weit]; }, leer = [{}, [{}, {}, {}]];
  for (const x of [null, undefined, 5, 'x', [], {}, { quatsch: 3, feuerball: 'x' }, [null, 5, 'x']]) assert.deepEqual(lesen(x, x), leer); assert.deepEqual(lesen({ feuerball: true, flutwelle: 1 }, [{ feuerball: 99, flutwelle: -3, quatsch: 2, sonnenrad: 2.7, frostwelle: 'x' }, null, { eispanzer: 1 }, { feuerball: 4 }]), [{ feuerball: true }, [{ feuerball: 6, sonnenrad: 2 }, {}, { eispanzer: 1 }]]);
});
test('Version 43: Die Ziele von sechs Taten sind neu. Was frei war, bleibt frei, auch was in der angefangenen Nacht schon gelang', () => {
  const Fo = G.Fortschritt, alt = (taten, nacht = null) => { const s = Stand.neu(4); s.profil.taten = Object.assign(Fo.neu(), taten); s.beiseite = Object.assign(G.Heldin.neu(4, true), { taten: Object.assign(Fo.neu(), taten) }); if (nacht) { N.neu(s, 2, 'feuerball'); s.nacht.tat.getan = nacht; delete s.nacht.tat.erste; } const o = JSON.parse(Stand.schreiben(s)); o.version = 42; const r = Stand.lesen(JSON.stringify(o), 1); assert.equal(r.meldung, ''); assert.equal(r.von, 42); return r.stand; };
  const frei = { tempo: 300, kettenblitz: 3000, siegellinse: 3, strudellinse: 150, weihwasser: 6, zaubertempo: 3 }, s = alt(frei); for (const P of [s.profil, s.beiseite]) assert.deepEqual(Fo.fertig(P).sort(), Object.keys(frei).sort());
  const knapp = alt({ tempo: 299, kettenblitz: 2999, siegellinse: 2, strudellinse: 149, weihwasser: 5, zaubertempo: 2, frostwelle: 180, regen: 40 }).profil.taten; assert.deepEqual(knapp, Object.assign(Fo.neu(), { tempo: 299, kettenblitz: 2999, siegellinse: 2, strudellinse: 149, weihwasser: 5, zaubertempo: 0, frostwelle: 180, regen: 40 }), 'Gezähltes gilt weiter, nur die neue Tat beginnt von vorn');
  const mitten = alt({ kettenblitz: 2900 }, ['tempo', 'zaubertempo']); assert.ok(mitten.nacht); assert.equal(mitten.nacht.tat.erste, 0); assert.deepEqual(Fo.fertig(mitten.profil).sort(), ['tempo', 'zaubertempo']); assert.deepEqual(Fo.fertig(mitten.beiseite), []);
});
test('Version 38: Aus Scherben werden Taten. Was frei war, bleibt frei, Gezähltes gilt weiter, die angefangene Nacht geht zu Ende', () => {
  const Fo = G.Fortschritt, alt = (profil, mehr) => Stand.lesen(JSON.stringify(Object.assign({ version: 38, profil: Object.assign({ gold: 60, bilanz: { naechte: 4, besiegt: 1200, laengste: 200 } }, profil), nacht: null, beiseite: null }, mehr)), 1);
  const r = alt({ scherben: { bahn: 0, hand: 0, da: [6, 4] }, entdeckt: { sternenfall: true, gral: true } }), P = r.stand.profil; assert.equal(r.meldung, ''); assert.equal(P.gold, 60); assert.deepEqual(Fo.fertig(P).sort(), ['frostwelle', 'kettenblitz', 'mondsichel', 'tempo']); assert.equal(P.taten.weihwasser, 2);
  const q = alt({ scherben: { bahn: -1, hand: 0, da: [0, 0] } }).stand.profil; assert.deepEqual([Fo.fertig(q), q.taten.tempo, q.taten.kettenblitz], [['frostwelle'], 200, 1200]); assert.deepEqual(Fo.fertig(alt({ scherben: { da: [15, 20] } }).stand.profil), Fo.SCHEIBEN);
  for (const scherben of [undefined, null, 5, { da: 3 }, { da: ['x', null] }]) assert.deepEqual(Fo.fertig(alt({ scherben, bilanz: null }).stand.profil), [], JSON.stringify(scherben));
  assert.deepEqual([alt({}, { nacht: { v: 5, zeit: 900 } }).meldung, alt({}, { nacht: { v: 5 } }).stand.nacht], ['nacht', null]); assert.ok(alt({}, { beiseite: { alles: true, gold: 7, scherben: { da: [0, 0] } } }).stand.beiseite.alles);
});
test('Version 39 bis 41: Bis auf die Talente geht das Profil unverändert weiter. Eine Nacht, in der Zauber nur bis Stufe 5 gingen, endet, und das Spiel sagt es', () => {
  for (const version of [39, 40, 41]) { const alt = kopie(); alt.version = version; alt.nacht.v = 6; const r = Stand.lesen(JSON.stringify(alt), 1); assert.equal(r.meldung, 'nacht'); assert.equal(r.stand.nacht, null); assert.deepEqual(r.stand.profil, Object.assign(kopie().profil, { talente: {}, gold: 77 + 160 })); alt.nacht = null; alt.profil.talente = {}; assert.equal(Stand.lesen(JSON.stringify(alt), 1).meldung, ''); }
});
test('Version 42: Die Talente sind neu. Alle sind zurückgesetzt, das bezahlte Gold ist zum alten Preis wieder da, geschenktes nicht, und das Spiel sagt es', () => {
  const alt = (talente, geschenkt) => { const o = kopie(); o.version = 41; Object.assign(o.profil, { talente, geschenkt, gold: 10 }); o.beiseite = JSON.parse(JSON.stringify(Object.assign({}, o.profil, { alles: !o.profil.alles }))); o.nacht.schadenNach.vergeltung = 50; return Stand.lesen(JSON.stringify(o), 1); };
  for (const [talente, geschenkt, gold] of [[{ leben: 5, tempo: 1, wiederkehr: 2, geschosse: 1, weihrauch: 3, fluch: 2 }, 0, 10 + 1740 + 50 + 3200 + 3000 + 390 + 1500], [{ leben: 5 }, 1700, 50], [{ leben: 1 }, 900, 10], [{ leben: 99, quatsch: 3, tempo: -2, regen: 'x' }, 0, 1750]]) {
    const r = alt(talente, geschenkt); assert.equal(r.meldung, 'talenteNeu'); for (const P of [r.stand.profil, r.stand.beiseite]) assert.deepEqual([P.gold, P.talente, P.geschenkt], [gold, {}, 0]);
    assert.ok(r.stand.nacht, 'die Nacht geht weiter'); assert.ok(!('vergeltung' in r.stand.nacht.schadenNach)); assert.ok(r.stand.nacht.leben <= r.stand.nacht.W.leben); const q = Stand.lesen(Stand.schreiben(r.stand), 1); assert.equal(q.meldung, '', 'nur einmal'); assert.equal(q.stand.profil.gold, gold);
  }
  assert.equal(alt({}, 0).meldung, '');
});
test('Wirkungen merken sich je Gegner eine Sperre. Fehlt sie, geht es weiter, Unsinn verwirft die Nacht', () => {
  const lesen = bis => { const s = allesOffen(4); N.neu(s, 1, 'weihwasser'); const p = { art: 'becken', id: 'weihwasser', x: 0, y: 0, ax: 0, ay: 0, rest: 2, dauer: 2, t: 0.1, warte: 0 }; if (bis !== undefined) p.bis = bis; s.nacht.wirkungen = [p]; return Stand.lesen(Stand.schreiben(s), 1); };
  const { stand, meldung } = lesen(); assert.equal(meldung, ''); Object.assign(N.gegnerNeu(stand.nacht, 'gargoyle', 0, 0), { v: 0 }); N.schritt(stand, { x: 0, y: 0 }); assert.equal(Object.keys(stand.nacht.wirkungen[0].bis).length, 1); assert.equal(lesen({ 7: 30 }).meldung, '');
  for (const bis of [null, 5, [], { 7: 'x' }, { 7: null }]) assert.equal(lesen(bis).meldung, 'nacht', JSON.stringify(bis));
});
test('Scherbenfrost: Eine laufende Kette übersteht das Speichern. Alte fliegende Scherben fallen weg, die Nacht geht weiter, Unsinn verwirft sie', () => {
  const mit = p => { const o = kopie(); o.nacht.wirkungen = [Object.assign({ id: 'frostwelle', x: 0, y: 0, ax: 0, ay: 0, t: 0.1, rest: 1, warte: 0 }, p)]; const r = Stand.lesen(JSON.stringify(o), 1); if (r.stand.nacht && r.stand.nacht.phase === 'lauf') for (let i = 0; i < 90; i++) N.schritt(r.stand, { x: 0, y: 0 }); return r; };
  const kette = { art: 'kettenfrost', r: 165, marke: 1, gezuendet: true, fliegt: false, sprung: 1, uhr: 0.1, seit: 0.3, eis: [[1, 10, 10, 0, 0], [999999, 60, 10, 0, 0]], alt: [] };
  assert.equal(mit(kette).meldung, ''); const alt = mit({ art: 'scherbe', vx: 1, vy: 1, durch: 2, traf: [] }); assert.equal(alt.meldung, ''); assert.ok(alt.stand.nacht, 'aus Fassung 131');
  for (const unsinn of [{ eis: 5 }, { eis: [[1, 2]] }, { eis: [[1, 'x', 0, 0, 0]] }, { alt: undefined }, { uhr: 'x' }]) assert.equal(mit(Object.assign({}, kette, unsinn)).stand.nacht, null, JSON.stringify(unsinn));
});
test('Eine unpassende Nacht wird verworfen, der Rest bleibt', () => {
  const schlaeft = Zb.LISTE.find(id => !kopie().nacht.raenge[id]), kaputt = {
    fassung: n => { n.v = 0; }, gegner: n => { n.gegner[0].art = 'gibtsnicht'; }, gegnerwert: n => { delete n.gegner[0].brand; }, ort: n => { n.x = null; }, schonfrist: n => { n.schon = 'x'; }, panzer: n => { delete n.panzer; },
    weit: n => { n.x = 1e99; }, weiterGegner: n => { n.gegner[0].y = -1e30; }, riesig: n => { n.wirkungen = [{ art: 'feld', id: 'feuerball', x: 0, y: 0, r: 1e9, rest: 1, t: 0, warte: 0 }]; },
    letzter: n => { n.letzter = 'toString::nah'; }, erlitten: n => { n.erlitten = { 'daemon::nah': { n: 1 } }; }, quelle: n => { n.erlitten = { fremd: { n: 1, summe: 1, max: 1 } }; }, dorn: n => { n.feind = [{ x: 0, y: 0, von: 'x' }]; },
    erfahrung: n => { n.erf = 1e99; }, zeit: n => { n.zeit = 1e99; }, welle: n => { n.regie.naechste = -1e99; }, regie: n => { delete n.regie; }, offen: n => { n.offen = 1e9; }, truhen: n => { n.truhen = 1e9; },
    keinRang: n => { n.raenge = {}; }, fremderZauber: n => { n.raenge.funken = 1; }, hoherRang: n => { n.raenge.kettenblitz = Zb.REIF + 1; }, evoZuTief: n => { const id = Object.keys(n.evo)[0]; n.raenge[id] = Zb.HOECHSTRANG - 1; }, evoZuHoch: n => { const id = Object.keys(n.evo)[0]; n.raenge[id] = Zb.HOECHSTRANG + 1; }, krummerRang: n => { n.raenge.feuerball = 1.5; }, zuViele: n => { Object.assign(n.raenge, Object.fromEntries(Zb.LISTE.map(id => [id, 1]))); },
    falscheEvo: n => { n.evo.kettenblitz = 'sternenfall'; }, evoGeerbt: n => { n.evo = { kettenblitz: 'toString' }; }, evoSchlaeft: n => { n.evo[schlaeft] = Zb.ZAUBER[schlaeft].evolutionen[0]; }, zauberAlsEvo: n => { n.evo.frostwelle = 'eispanzer'; },
    fremdeLinse: n => { n.linse.feuerball = 'sprunglinse'; }, zweiLinsen: n => { n.linse.feuerball = ['bannlinse', 'strudellinse']; }, linseSchlaeft: n => { n.linse[schlaeft] = 'bannlinse'; }, alteFassung: n => { n.v = 3; }, seelen: n => { n.seelen = { feuerball: 'x' }; }, ladung: n => { n.ladung = { feuerball: 1.5 }; }, fremderTakt: n => { n.takt['bann:toString'] = 1; },
    siegel: n => { n.gegner[0].siegel = { feuerball: 'x' }; }, siegelFremd: n => { n.gegner[0].siegel = { [schlaeft]: [1, 5] }; }, siegelVoll: n => { n.gegner[0].siegel = { feuerball: [5, 5] }; }, siegelSchaden: n => { n.gegner[0].siegel = { feuerball: [1, null] }; },
    wirkung: n => { n.wirkungen = [null]; }, fremdeWirkung: n => { n.wirkungen = [{ art: 'toString', id: 'feuerball', x: 0, y: 0, rest: 1, t: 0, warte: 0 }]; }, wirkungSchlaeft: n => { n.wirkungen = [{ art: 'ball', id: schlaeft, x: 0, y: 0, rest: 1, t: 0, warte: 0 }]; },
    fund: n => { n.funde = [{ art: 'ding', x: 0, y: 0, n: 0 }]; }, steinOhneGroesse: n => { n.funde = [{ art: 'glut', x: 0, y: 0, n: 5, bezug: 20, rot: true }]; }, steinOhneBezug: n => { n.funde = [{ art: 'glut', x: 0, y: 0, n: 5, groesse: 1, rot: true }]; }, roterTrank: n => { n.funde = [{ art: 'trank', x: 0, y: 0, n: 0, rot: true }]; }, entdeckt: n => { n.entdeckt = ['fremd']; }, orte: n => { n.orte = [{ art: 'fremd', x: 0, y: 0 }]; }, fenster: n => { n.orte = [{ art: 'fenster', x: 0, y: 0, nr: 0, element: 'eis', birgt: 'toString', waechter: 0 }]; }, fremdesFenster: n => { n.orte = [{ art: 'fenster', x: 0, y: 0, nr: 0, element: 'holz', birgt: '', waechter: 0 }]; }, wahlOhneFenster: n => { Object.assign(n, { phase: 'karten', aus: 'fenster', wahl: ['donnerkeil'], orte: [] }); },
    phase: n => { n.regie.phase = 9; }, beute: n => { n.beute = -1; }, stelle: n => { n.stelle = { feuerwalze: 'x' }; }, stelleWeit: n => { n.stelle = { feuerwalze: 1e9 }; }, stelleFremd: n => { n.stelle = { toString: 0 }; }, ohneTat: n => { delete n.tat; }, tatHeilung: n => { n.tat.geheilt = 'x'; }, tatSchub: n => { n.tat.schub = Array(99).fill(1); }, tatGetan: n => { n.tat.getan = ['toString']; }, sargOhneRest: n => { Object.assign(n.gegner[0], { art: 'sarg', rest: null, t: 0 }); }, zuVielePlaetze: n => { for (const id of Zb.LISTE) n.raenge[id] = n.raenge[id] || 1; },
    keineWahl: n => { n.phase = 'karten'; n.wahl = null; }, falscheWahl: n => { n.phase = 'karten'; n.aus = 'aufstieg'; n.wahl = ['sprunglinse:feuerball']; }, woher: n => { n.phase = 'karten'; n.aus = 'x'; n.wahl = ['feuerball']; }
  };
  for (const k in kaputt) { const o = kopie(); kaputt[k](o.nacht); const r = Stand.lesen(JSON.stringify(o), 1); assert.equal(r.meldung, 'nacht', k); assert.equal(r.stand.nacht, null); assert.equal(r.stand.profil.gold, 77); assert.deepEqual(r.stand.profil.entdeckt, { donnerkeil: true }); }
});

test('Die violetten Treffer des Prismas überstehen das Speichern, Unsinn verwirft die Nacht', () => {
  const s = allesOffen(4), S = N.neu(s, 1, 'sonnenuhr'); Object.assign(S, { raenge: { sonnenuhr: Zb.HOECHSTRANG }, evo: { sonnenuhr: 'prisma' }, violett: 2 }); const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.equal(r.stand.nacht.violett, 2);
  for (const x of ['3', -1, 1.5, null]) { const t = JSON.parse(Stand.schreiben(r.stand)); t.nacht.violett = x; assert.equal(Stand.lesen(JSON.stringify(t), 1).stand.nacht, null, String(x)); }
});
test('Version 44: Level 2 und 3 haben eigene Regeln. Eine angefangene Nacht geht in jedem Level weiter, und was in ihr schon geschah, kommt nicht noch einmal', () => {
  for (const grad of [0, 1, 2]) for (const minute of [0.5, 3.6, 9, 13, 19]) {
    const s = allesOffen(4); s.profil.grad = grad; const S = N.neu(s, 1, 'feuerball'); S.zeit = minute * 1800; S.schon = 1e4; const vorher = [2, 3.5, 7, 8, 11.5, 12.5, 15.5, 18.5].filter(m => m <= minute).length; S.regie.i = vorher; S.regie.phase = N.phase(minute); delete S.bewacht; delete S.rufe; delete S.rufpause; delete S.regie.schlaf;
    const o = JSON.parse(Stand.schreiben(s)); o.version = 43; o.optionen.zuenden = true; const r = Stand.lesen(JSON.stringify(o), 1), R = r.stand, Q = R.nacht; assert.deepEqual([r.meldung, r.von, R.version], ['', 43, Stand.VERSION]); assert.ok(!('zuenden' in R.optionen)); assert.deepEqual([Q.zeit, Q.raenge, Q.bewacht, Q.rufe], [S.zeit, { feuerball: 1 }, [], 0]);
    if (!grad) assert.equal(Q.regie.i, vorher); assert.ok(N.REGIE[grad].every((e, i) => (i < Q.regie.i) === (e[0] <= minute)), grad + ' ' + minute); Q.W.zauber = {}; const ev = N.schritt(R, { x: 0, y: 0 }); assert.ok(!ev.some(e => ['anfuehrer', 'schwarm', 'sarg', 'einkreisung', 'endgegner'].includes(e.a)), JSON.stringify(ev)); assert.equal(Q.orte.filter(o => o.art === 'schlaf').length, grad === 1 ? 3 : 0);
  }
  for (const nacht of [null, 5, {}, { v: 7 }, { v: 7, regie: 3 }, { v: 7, grad: 9, regie: {} }]) { const r = Stand.lesen(JSON.stringify({ version: 43, profil: { gold: 7 }, nacht }), 1); assert.equal(r.stand.nacht, null); assert.equal(r.stand.profil.gold, 7); }
});
test('Schlafende und gerufene Anführer, bewachte Linsen und ihre Truhe überstehen das Speichern, Unfug nicht', () => {
  const nacht = (grad, n) => { const s = allesOffen(4); s.profil.grad = grad; N.neu(s, 1, 'feuerball'); for (let i = 0; i < n; i++) N.schritt(s, { x: 0, y: 0 }); return s; }, hin = s => { const r = Stand.lesen(Stand.schreiben(s), 1); return r.meldung ? null : r.stand; };
  const s = nacht(1, 3), S = s.nacht, schlaf = () => S.orte.filter(o => o.art === 'schlaf'); assert.equal(schlaf().length, 3); assert.deepEqual(hin(s).nacht.orte, JSON.parse(JSON.stringify(S.orte)));
  for (const [was, x] of [['stark', 3], ['stark', -1], ['wer', 'engel'], ['eigenart', 'gluehend'], ['linsen', []], ['linsen', ['quatsch']], ['linsen', 'bannlinse']]) { const o = schlaf()[0], gut = o[was]; o[was] = x; assert.equal(hin(s), null, was + ' ' + x); o[was] = gut; }
  const o = schlaf()[2]; Object.assign(o, { x: S.x + 200, y: S.y }); N.schritt(s, { x: 0, y: 0 }); const e = S.gegner.find(g => g.stark === 2); assert.deepEqual(hin(s).nacht.gegner.find(g => g.stark === 2).linsen, e.linsen); e.linsen = ['quatsch']; assert.equal(hin(s), null); e.linsen = ['bannlinse', 'strudellinse']; S.regie.schlaf = [1]; assert.equal(hin(s), null); S.regie.schlaf = [1, 1, 1]; assert.ok(hin(s));
  e.leben = -1; N.schritt(s, { x: 0, y: 0 }); const t = S.orte.find(x => x.art === 'truhe'); assert.deepEqual(hin(s).nacht.orte.find(x => x.art === 'truhe').linsen, ['bannlinse', 'strudellinse']); Object.assign(t, { x: S.x, y: S.y }); S.gegner = []; N.schritt(s, { x: 0, y: 0 }); assert.equal(S.aus, 'truhe'); const r = hin(s).nacht; assert.deepEqual([r.bewacht, r.wahl, r.truhen], [['bannlinse', 'strudellinse'], S.wahl, 2]);
  S.bewacht.push('bannlinse'); assert.equal(hin(s), null, 'mehr Linsen als Truhen'); S.bewacht = ['quatsch']; assert.equal(hin(s), null);
  const q = nacht(2, 3), Q = q.nacht; N.schritt(q, { x: 0, y: 0, rufen: true }); assert.deepEqual([hin(q).nacht.rufe, hin(q).nacht.gegner.find(g => g.ruf).ruf], [1, 1]); for (const x of [-1, 1.5, 'x', 1e6]) { Q.rufe = x; assert.equal(hin(q), null, String(x)); } Q.rufe = 1; Q.rufpause = 1e9; assert.equal(hin(q), null);
});
test('Der glühende Anführer und seine Beute überstehen das Speichern, Nächte von vorher gehen weiter', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'), lesen = () => { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); return r.stand; }; N.gegnerNeu(S, 'daemon', 90, 0, 'gluehend').gesehen = true; assert.equal(lesen().nacht.gegner[0].gesehen, true); S.gegner[0].rest = 12.5; assert.equal(lesen().nacht.gegner.length, 1, 'aus einer Fassung mit Frist');
  delete S.beute; S.regie.los = 'sarg'; assert.equal(lesen().nacht.beute, 0); S.beute = 1; G.Karten.weiter(s); const r = lesen(); assert.deepEqual([r.nacht.aus, r.nacht.wahl], ['beute', ['feuerball']]); N.waehlen(r, 0); assert.deepEqual([r.nacht.raenge.feuerball, r.nacht.beute, r.nacht.phase], [3, 0, 'lauf']);
});
test('Nächte aus der Zeit, als ein Zauber bis zum nächsten Mal nachglühte, gehen weiter', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); for (const x of ['feuerball', '', 'toString', 3]) { S.glueht = x; const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.ok(r.stand.nacht && !('glueht' in r.stand.nacht)); }
});
test('Siegel überstehen das Speichern, auch mit sehr viel Schaden', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); N.gegnerNeu(S, 'gargoyle', 90, 0); S.linse = { feuerball: 'siegellinse' }; const lesen = () => { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.equal(r.stand.version, Stand.VERSION); return r.stand.nacht; };
  assert.equal(lesen().gegner[0].siegel, undefined); S.gegner[0].siegel = {}; assert.deepEqual(lesen().gegner[0].siegel, {}); S.gegner[0].siegel = { feuerball: [4, 250000.5] }; assert.deepEqual(lesen().gegner[0].siegel, { feuerball: [4, 250000.5] });
});
test('Unsinnige Talente, Evolutionen und Zahlen fliegen raus', () => {
  const o = kopie(); o.nacht = null; Object.assign(o.profil, { alles: false, gold: -5, grad: 7, freierGrad: 1, beginn: 'toString', talente: { leben: 99, wiederkehr: 5, gibtsnicht: 3, schaden: -1 }, entdeckt: { kaleidoskop: true, doppelmond: 1, fremd: true, sonnenuhr: true, regenbogen: true }, rucksack: [1] });
  const P = Stand.lesen(JSON.stringify(o), 1).stand.profil; assert.deepEqual(P.talente, { leben: 3, wiederkehr: 1 }); assert.deepEqual(P.entdeckt, { kaleidoskop: true }); assert.equal(P.gold, 0); assert.equal(P.grad, 1); assert.equal(P.beginn, ''); assert.ok(!('rucksack' in P));
});

test('Karten und Truhen überstehen das Speichern', () => {
  const orte = [{ art: 'fenster', x: 0, y: 0, nr: 1, element: 'eis', birgt: '', waechter: 0, ganz: true }];
  for (const [aus, wahl] of [['aufstieg', ['feuerball', 'weihwasser', '*gold']], ['truhe', ['bannlinse:kettenblitz', '*sog']], ['fenster', ['donnerkeil', 'donnerschritt']]]) { const o = kopie(); Object.assign(o.nacht, { phase: 'karten', wahl, aus, orte, truhen: aus === 'truhe' ? 1 : 0, offen: aus === 'aufstieg' ? 1 : 0 }); if (aus !== 'fenster') o.nacht.orte = []; o.nacht.raenge.kettenblitz = aus === 'fenster' ? Zb.REIF : 4; const { stand, meldung } = Stand.lesen(JSON.stringify(o), 1); assert.equal(meldung, ''); assert.deepEqual(stand.nacht.wahl, wahl); assert.ok(N.waehlen(stand, 0)); assert.equal(stand.nacht.phase, 'lauf'); }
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
test('Schalter zum Testen, geschenkte Talente und was Linsen im Feld lassen, überstehen das Speichern, Unfug nicht', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); delete s.optionen.gratis; delete s.optionen.evolutionen; delete s.profil.geschenkt; s.profil.talente.leben = 2; const lesen = () => { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); return r.stand; };
  let a = lesen(); assert.equal(a.version, Stand.VERSION); assert.deepEqual([a.optionen.gratis, a.optionen.evolutionen, a.profil.geschenkt, a.profil.talente.leben], [false, false, 0, 2]); assert.ok(a.nacht);
  Object.assign(s.optionen, { gratis: true, evolutionen: true }); s.profil.geschenkt = 90; const e = N.gegnerNeu(S, 'gargoyle', 90, 0); Object.assign(e, { vielfalt: { eis: 50 }, anfaellig: { feuer: 60 }, faden: 7 }); S.funde.push({ art: 'seele', x: 9, y: 0, ax: 9, ay: 0, zu: 0, n: 5, von: 'feuerball' }); S.linse.feuerball = 'erntelinse'; S.ladung.feuerball = 12;
  a = lesen(); assert.deepEqual([a.optionen.gratis, a.optionen.evolutionen, a.profil.geschenkt, a.nacht.ladung.feuerball], [true, true, 90, 12]); assert.deepEqual([a.nacht.gegner[0].vielfalt, a.nacht.gegner[0].anfaellig, a.nacht.gegner[0].faden, a.nacht.funde[0].von], [{ eis: 50 }, { feuer: 60 }, 7, 'feuerball']);
  for (const [was, falsch] of [['vielfalt', { quatsch: 5 }], ['vielfalt', 5], ['anfaellig', { feuer: 'x' }], ['faden', 'x']]) { const gut = e[was]; e[was] = falsch; assert.equal(Stand.lesen(Stand.schreiben(s), 1).stand.nacht, null, was); e[was] = gut; } S.funde[0].von = 'quatsch'; assert.equal(Stand.lesen(Stand.schreiben(s), 1).stand.nacht, null);
});
test('Evolutionen in der Hand überstehen das Speichern. Ältere Nächte gehen ohne weiter, Unfug nicht', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'), lesen = () => Stand.lesen(Stand.schreiben(s), 1).stand; S.raenge = { feuerball: 8, frostwelle: 8, sonnenrad: 3 }; S.hand = ['sternenfall', 'scherbenfrost'];
  assert.deepEqual(lesen().nacht.hand, ['sternenfall', 'scherbenfrost']); delete S.hand; assert.deepEqual(lesen().nacht.hand, []);
  for (const hand of ['sternenfall', ['quatsch'], ['prisma'], ['mittagssonne'], ['sternenfall', 'sternenfall'], ['sternenfall', 'phoenixschwarm'], [5]]) { S.hand = hand; assert.equal(lesen().nacht, null, JSON.stringify(hand)); }
  S.hand = ['sternenfall']; S.raenge.feuerball = 10; S.evo.feuerball = 'phoenixschwarm'; assert.equal(lesen().nacht, null, 'hat sich schon entwickelt');
});
test('Eine Truhe, in der alles liegt, übersteht das Speichern', () => {
  const s = allesOffen(4), S = N.neu(s, 1, 'feuerball'); s.optionen.linsenwahl = true; S.truhen = 1; N.truheLegenKarten(s); const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.stand.optionen.linsenwahl, true); assert.deepEqual(r.stand.nacht.wahl, S.wahl); r.stand.optionen.linsenwahl = false; assert.ok(N.freieTruhe(r.stand.nacht)); assert.ok(N.waehlen(r.stand, 0)); assert.equal(r.stand.nacht.phase, 'lauf');
});
test('Wolken, die noch ausstehen oder gerade vorbeiziehen, überstehen das Speichern. Unsinn darin verwirft nur die Nacht', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); N.ziehen(S, 'gespenst', 6); S.regie.schwarm = { nr: 1, rest: 3, warte: 40 }; const r = Stand.lesen(Stand.schreiben(s), 1);
  assert.equal(r.meldung, ''); assert.equal(r.stand.version, Stand.VERSION); assert.deepEqual(r.stand.nacht.regie.schwarm, S.regie.schwarm); assert.deepEqual(r.stand.nacht.gegner.map(e => e.zug), S.gegner.map(e => e.zug)); N.schritt(r.stand, { x: 0, y: 0 });
  for (const kaputt of [S => { S.gegner[0].zug = 'links'; }, S => { S.regie.schwarm.nr = 7; }, S => { S.regie.schwarm.rest = 1e9; }, S => { S.regie.schwarm = 5; }]) { const o = JSON.parse(Stand.schreiben(s)); kaputt(o.nacht); const k = Stand.lesen(JSON.stringify(o), 1); assert.equal(k.stand.nacht, null); assert.ok(k.stand.profil); }
  // Eine Nacht aus der Fassung davor (Version 44) geht weiter
  const alt = JSON.parse(Stand.schreiben(s)); alt.version = 44; delete alt.nacht.regie.schwarm; alt.nacht.gegner = []; const q = Stand.lesen(JSON.stringify(alt), 1).stand; assert.ok(q.nacht); for (let i = 0; i < 60; i++) N.schritt(q, { x: 0, y: 0 });
});
