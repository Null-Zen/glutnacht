// Spielstand: lesen, umwandeln, verwerfen, nie abstürzen
const test = require('node:test'), assert = require('node:assert/strict');
const { G, endlich, zufallslauf } = require('./hilfe');
const { Stand, Nacht: N, Zauber: Zb, Zufall: Z } = G;
// Ein Stand mitten in einer belebten Nacht
function voll() {
  const s = Stand.neu(4), P = s.profil; P.gold = 77; P.talente = { leben: 2 }; P.entdeckt.donnerkeil = true;
  const S = N.neu(s, 5, 'kettenblitz'); Object.assign(S, { raenge: { kettenblitz: 3, frostwelle: 6, feuerball: 7 }, evo: { frostwelle: 'scherbenfrost', feuerball: 'sternenfall' }, linse: { feuerball: 'strudellinse', kettenblitz: 'bannlinse' } }); S.zeit = 30 * 60 * 3; S.regie.i = 3; N.werteNeu(s);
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
  for (let v = Stand.NEUANFANG; v < Stand.VERSION; v++) assert.equal(typeof Stand.UMWANDELN[v], 'function', 'Version ' + v);
});

test('Versionen 12 bis 16: Gold, Talente und Zählungen bleiben. Was es von den alten Wegen als Evolution noch gibt, bleibt entdeckt. Die angefangene Nacht ist vorbei', () => {
  for (let v = 12; v <= 16; v++) {
    const alt = { version: v, profil: { zufall: 7, gold: 321, talente: { leben: 2, geschosse: 1 }, wege: { sternenfall: true, prisma: true, klingenkranz: true, gnadenquell: true, mondsichel: true }, beginn: 'lichtstrahl', grad: 1, freierGrad: 1, bilanz: { naechte: 9, siege: 1, besiegt: 5000, laengste: 400 } }, nacht: { v: 3, gegner: [{ elite: 'zaeh' }], raenge: { lichtstrahl: 3 } }, optionen: { ton: false, zahlen: true, akku: true, evolutionen: false, linsenwahl: false, gratis: false } };
    const { stand, meldung, von } = Stand.lesen(JSON.stringify(alt), 1), P = stand.profil; assert.equal(meldung, 'umbau'); assert.equal(von, v); assert.equal(stand.version, Stand.VERSION); assert.equal(stand.nacht, null);
    assert.deepEqual([P.gold, P.talente, P.grad, P.beginn, P.bilanz.naechte, P.bilanz.waechter, P.bilanz.steine], [321, { leben: 2, geschosse: 1 }, 1, '', 9, 0, 0]); assert.deepEqual(P.entdeckt, { sternenfall: true, klingenmuehle: true, gral: true }); assert.ok(!('wege' in P)); assert.deepEqual(stand.optionen, { ton: false, zahlen: true, akku: true, evolutionen: false, linsenwahl: false, gratis: false });
    assert.equal(Stand.lesen(Stand.schreiben(stand), 1).meldung, '', 'der Hinweis kommt nur einmal'); N.neu(stand, 3, 'sonnenuhr'); assert.deepEqual(stand.nacht.raenge, { sonnenuhr: 1 });
  }
  for (const p of [null, 5, {}, { wege: 3 }, { wege: { sternenfall: 'x' } }]) assert.deepEqual(Stand.lesen(JSON.stringify({ version: 16, profil: p }), 1).stand.profil.entdeckt, {});
});
test('Version 17: Die angefangene Nacht geht weiter, Fenster merken sich keine Wunden mehr', () => {
  const s = Stand.neu(4); N.neu(s, 1, 'feuerball'); const o = { art: 'fenster', x: 900, y: 0, segen: '', nr: 0, element: 'eis', birgt: '', waechter: 0, ganz: false, nah: false }; s.nacht.orte = [{ ...o, rest: 0.4 }]; s.version = 17;
  const { stand, meldung } = Stand.lesen(Stand.schreiben(s), 1); assert.equal(meldung, ''); assert.deepEqual(stand.nacht.orte, [o]);
  for (const nacht of [null, 5, {}, { orte: 3 }, { orte: [null] }]) assert.equal(Stand.lesen(JSON.stringify({ version: 17, profil: {}, nacht }), 1).stand.version, Stand.VERSION);
});
test('Version 18: Die Lichtzauber heißen neu, eine angefangene Nacht geht mit Stufe, Linse und Schaden weiter', () => {
  const s = Stand.neu(4); N.neu(s, 1, 'sonnenuhr'); s.version = 18; Object.assign(s.profil, { gold: 50, beginn: 'prisma', entdeckt: { regenbogen: true, kaleidoskop: true, sternenfall: true } });
  Object.assign(s.nacht, { raenge: { prisma: 6, sonnenrad: 5, feuerball: 2 }, evo: { prisma: 'kaleidoskop', sonnenrad: 'leuchtfeuer' }, linse: { prisma: 'seelenlinse' }, takt: { prisma: 1, 'linse:prisma': 2 }, schadenNach: { prisma: 99, sonnenrad: 5 }, wirkungen: [{ art: 'prisma', id: 'prisma', x: 0, y: 0, rest: 1, t: 0, warte: 0 }], entdeckt: ['kaleidoskop'], phase: 'karten', aus: 'aufstieg', offen: 1, wahl: ['prisma', 'sonnenrad', '*gold'] });
  const { stand, meldung } = Stand.lesen(Stand.schreiben(s), 1), S = stand.nacht; assert.equal(meldung, ''); assert.deepEqual([stand.profil.gold, stand.profil.beginn], [50, 'sonnenuhr']); assert.deepEqual(stand.profil.entdeckt, { prisma: true, kaleidoskop: true, sternenfall: true, leuchtfeuer: true });
  assert.deepEqual([S.raenge, S.evo, S.linse, S.wahl, S.wirkungen, S.schadenNach], [{ sonnenuhr: 8, sonnenrad: 7, feuerball: 2 }, { sonnenuhr: 'leuchtfeuer', sonnenrad: 'kaleidoskop' }, { sonnenuhr: 'seelenlinse' }, ['sonnenuhr', 'sonnenrad', '*gold'], [], { sonnenuhr: 99, sonnenrad: 5 }]); N.waehlen(stand, 0); for (let i = 0; i < 90; i++) N.schritt(stand, { x: 1, y: 0 });
  const b = Stand.neu(4); N.neu(b, 1, 'sonnenuhr'); b.version = 18; Object.assign(b.nacht, { raenge: { prisma: 4 }, evo: { prisma: 'regenbogen' }, takt: {} }); const B = Stand.lesen(Stand.schreiben(b), 1); assert.equal(B.meldung, ''); assert.deepEqual(B.stand.nacht.evo, { sonnenuhr: 'prisma' });
  for (const kaputt of [{ nacht: null }, { nacht: 5 }, { nacht: { evo: 3 } }, { profil: { entdeckt: 5 } }, { profil: null, nacht: {} }]) assert.equal(Stand.lesen(JSON.stringify(Object.assign({ version: 18, profil: {} }, kaputt)), 1).stand.version, Stand.VERSION);
});
test('Version 19: Der Gletscher heißt Tsunami, eine angefangene Nacht und das Entdeckte gehen mit', () => {
  const s = Stand.neu(4); N.neu(s, 1, 'flutwelle'); s.version = 19; s.profil.entdeckt = { gletscher: true, gral: true };
  const feld = { art: 'feld', id: 'flutwelle', x: 0, y: 0, r: 60, rest: 2, dauer: 2, mal: 0.13, klein: false, t: 0, warte: 0, kalt: true }; Object.assign(s.nacht, { raenge: { flutwelle: 6 }, evo: { flutwelle: 'gletscher' }, takt: {}, entdeckt: ['gletscher'], wirkungen: [feld] });
  const { stand, meldung } = Stand.lesen(Stand.schreiben(s), 1), S = stand.nacht; assert.equal(meldung, ''); assert.deepEqual(stand.profil.entdeckt, { tsunami: true, gral: true }); assert.deepEqual([S.evo, S.entdeckt], [{ flutwelle: 'tsunami' }, ['tsunami']]); assert.equal(S.wirkungen[0].nass, true); assert.ok(!('kalt' in S.wirkungen[0])); for (let i = 0; i < 90; i++) N.schritt(stand, { x: 1, y: 0 });
  for (const kaputt of [{ nacht: null }, { nacht: 5 }, { nacht: { wirkungen: [null, 3] } }, { profil: { entdeckt: 5 } }, { profil: null, nacht: {} }]) assert.equal(Stand.lesen(JSON.stringify(Object.assign({ version: 19, profil: {} }, kaputt)), 1).stand.version, Stand.VERSION);
});
test('Version 21: Wirkungen kannten noch keine Sperre je Gegner, eine angefangene Nacht läuft weiter. Unsinnige Sperren verwerfen sie', () => {
  const alt = bis => { const s = Stand.neu(4); N.neu(s, 1, 'weihwasser'); s.version = 21; const p = { art: 'becken', id: 'weihwasser', x: 0, y: 0, ax: 0, ay: 0, rest: 2, dauer: 2, t: 0.1, warte: 0 }; if (bis !== undefined) p.bis = bis; s.nacht.wirkungen = [p]; return Stand.lesen(Stand.schreiben(s), 1); };
  const { stand, meldung } = alt(); assert.equal(meldung, ''); assert.equal(stand.version, Stand.VERSION); Object.assign(N.gegnerNeu(stand.nacht, 'gargoyle', 0, 0), { v: 0 }); N.schritt(stand, { x: 0, y: 0 }); assert.equal(Object.keys(stand.nacht.wirkungen[0].bis).length, 1); assert.equal(alt({ 7: 30 }).meldung, '');
  for (const bis of [null, 5, [], { 7: 'x' }, { 7: null }]) assert.equal(alt(bis).meldung, 'nacht', JSON.stringify(bis));
});
test('Version 22: Zauber gehen jetzt bis Stufe 5 und Evolutionen bis 10. Eine angefangene Nacht behält, was reif war, und kein Fenster fällt aus', () => {
  const alt = mehr => { const s = Stand.neu(4); N.neu(s, 1, 'sonnenuhr'); s.version = 22; Object.assign(s.nacht, { raenge: { sonnenuhr: 4, feuerball: 3, flutwelle: 4, eispanzer: 8 }, evo: { flutwelle: 'tsunami', eispanzer: 'spiegelsaal' }, takt: {} }, mehr); return Stand.lesen(Stand.schreiben(s), 1); };
  const w = (art, id) => ({ art, id, x: 0, y: 0, w: 0, rest: 1, dauer: 1, t: 0, warte: 0 }), { stand, meldung } = alt({ wirkungen: [w('zeiger', 'sonnenuhr'), w('strahl', 'sonnenuhr'), w('ball', 'feuerball')] }), S = stand.nacht; assert.equal(meldung, '');
  assert.deepEqual(S.raenge, { sonnenuhr: 5, feuerball: 3, flutwelle: 6, eispanzer: 10 }); assert.deepEqual(S.wirkungen.map(p => p.art), ['ball']); for (let i = 0; i < 300; i++) { S.leben = S.W.leben; N.schritt(stand, { x: 1, y: 0 }); if (S.phase === 'karten') N.waehlen(stand, 0); }
  // Der Platz im Ablauf: Was in der alten Fassung schon vorbei war, kommt nicht noch einmal, was noch fehlte, kommt noch
  const ALT = [[1, 'a'], [1.5, 's'], [2, 'f'], [2.6, 'k'], [3, 'a'], [4, 'f'], [5, 's'], [6, 'a'], [7, 'f'], [8, 'k'], [9, 'a'], [9.7, 's'], [10, 'f'], [12, 'a'], [13.3, 'k']], fenster = l => l.filter(r => r[1] === 'f' || r[1] === 'fenster').length;
  for (let i = 0; i <= ALT.length; i++) { const zeit = i ? ALT[i - 1][0] * 1800 + 60 : 60, n = alt({ zeit, regie: Object.assign({}, N.neu(Stand.neu(4), 1, 'sonnenuhr').regie, { i }) }), neu = n.stand.nacht.regie.i; assert.equal(n.meldung, ''); assert.equal(fenster(ALT.slice(i)), fenster(N.REGIE.slice(neu)), 'nach ' + i); }
  for (const kaputt of [{ nacht: null }, { nacht: 5 }, { nacht: { raenge: 3, evo: null, wirkungen: [null] } }, { profil: null, nacht: {} }]) assert.equal(Stand.lesen(JSON.stringify(Object.assign({ version: 22, profil: {} }, kaputt)), 1).stand.version, Stand.VERSION);
});
test('Version 23 bis 25: Wo ein Zauber in seiner Runde steht, zählt folge, vorher kurz uhr oder schlag. Eine angefangene Nacht macht dort weiter', () => {
  const alt = (version, mehr) => { const s = Stand.neu(4); N.neu(s, 1, 'sonnenuhr'); s.version = version; Object.assign(s.nacht, mehr); return Stand.lesen(Stand.schreiben(s), 1); };
  for (const [version, mehr, soll] of [[23, { folge: { sonnenuhr: 7 } }, { sonnenuhr: 7 }], [23, { folge: {} }, {}], [24, { folge: { sonnenuhr: 9 }, uhr: 7.4 }, { sonnenuhr: 7 }], [24, { folge: {}, uhr: 0 }, { sonnenuhr: 0 }], [25, { folge: { sonnenuhr: 9 }, schlag: { sonnenuhr: 6 } }, { sonnenuhr: 6 }]]) {
    const { stand, meldung } = alt(version, mehr); assert.equal(meldung, ''); assert.equal(stand.version, Stand.VERSION); assert.deepEqual(stand.nacht.folge, soll); assert.equal(stand.nacht.uhr, undefined); assert.equal(stand.nacht.schlag, undefined); for (let i = 0; i < 60; i++) N.schritt(stand, { x: 1, y: 0 });
  }
  for (const version of [23, 24, 25]) for (const kaputt of [{ nacht: null }, { nacht: 5 }, { nacht: { folge: 3 } }, { nacht: { linse: 3, wahl: 5 } }, { nacht: { schlag: 'x', wahl: [null] } }, { profil: null, nacht: {} }]) assert.equal(Stand.lesen(JSON.stringify(Object.assign({ version, profil: {} }, kaputt)), 1).stand.version, Stand.VERSION);
});
test('Version 25: Streu-, Sammel- und Zwillingslinse sind fort, ihr Platz ist frei, die Nacht geht weiter. Volle Hände bleibt', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); s.version = 25; s.profil.talente.geschosse = 1; s.profil.gold = 50; Object.assign(S, { schlag: {}, raenge: { feuerball: 4, frostwelle: 2, sonnenuhr: 3, mondsichel: 1 }, linse: { feuerball: 'streulinse', frostwelle: 'sammellinse', sonnenuhr: 'zwillingslinse', mondsichel: 'bannlinse' }, phase: 'karten', aus: 'truhe', truhen: 1, wahl: ['streulinse:mondsichel', 'seelenlinse:feuerball', 'zwillingslinse:frostwelle'] });
  const lesen = s => { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.equal(r.stand.version, Stand.VERSION); return r.stand; }, a = lesen(s);
  assert.deepEqual(a.nacht.linse, { mondsichel: 'bannlinse' }); assert.deepEqual(a.nacht.wahl, ['seelenlinse:feuerball']); assert.equal(a.profil.talente.geschosse, 1); assert.equal(a.profil.gold, 50); N.waehlen(a, 0); assert.equal(a.nacht.linse.feuerball, 'seelenlinse');
  S.wahl = ['streulinse:mondsichel']; const b = lesen(s); assert.deepEqual(b.nacht.wahl, ['*gold']); N.waehlen(b, 0); for (let i = 0; i < 60; i++) N.schritt(b, { x: 1, y: 0 });
});
test('Version 27: Die Ruhelinse ist fort, ihr Platz ist frei. Aus der Wagnislinse wird die Vergeltungslinse, und die Nacht geht weiter', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); s.version = 27; s.profil.gold = 50; delete S.ladung;
  Object.assign(S, { nach: { sonnenuhr: 40 }, raenge: { feuerball: 4, frostwelle: 2, sonnenuhr: 3, mondsichel: 1 }, linse: { feuerball: 'ruhelinse', frostwelle: 'wagnislinse', sonnenuhr: 'glutlinse', mondsichel: 'bannlinse' }, phase: 'karten', aus: 'truhe', truhen: 1, wahl: ['ruhelinse:mondsichel', 'wagnislinse:feuerball', 'glutlinse:frostwelle'],
    wirkungen: [{ art: 'ruhe', id: 'feuerball', x: 30, y: 0, ax: 30, ay: 0, r: 70, rest: 5, dauer: 8, t: 0, warte: 0 }] });
  const lesen = s => { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.equal(r.stand.version, Stand.VERSION); return r.stand; }, a = lesen(s), A = a.nacht;
  assert.deepEqual(A.linse, { frostwelle: 'vergeltungslinse', sonnenuhr: 'glutlinse', mondsichel: 'bannlinse' }); assert.deepEqual(A.wahl, ['vergeltungslinse:feuerball', 'glutlinse:frostwelle']); assert.deepEqual(A.wirkungen, []); assert.deepEqual(A.ladung, {}); assert.equal(A.nach, undefined); assert.equal(a.profil.gold, 50);
  N.waehlen(a, 0); assert.equal(A.linse.feuerball, 'vergeltungslinse'); for (let i = 0; i < 60; i++) N.schritt(a, { x: 1, y: 0 });
  S.wahl = ['ruhelinse:mondsichel']; const b = lesen(s); assert.deepEqual(b.nacht.wahl, ['*gold']); N.waehlen(b, 0); for (let i = 0; i < 60; i++) N.schritt(b, { x: 1, y: 0 });
  for (const kaputt of [{ nacht: null }, { nacht: 5 }, { nacht: { linse: 3, wahl: 5, wirkungen: 'x' } }, { nacht: { linse: { feuerball: 7 }, wahl: [null], wirkungen: [null] } }, { nacht: { linse: { feuerball: ['ruhelinse'] } } }, { profil: null, nacht: {} }]) assert.equal(Stand.lesen(JSON.stringify(Object.assign({ version: 27, profil: {} }, kaputt)), 1).stand.version, Stand.VERSION);
});
test('Eine unpassende Nacht wird verworfen, der Rest bleibt', () => {
  const schlaeft = Zb.LISTE.find(id => !kopie().nacht.raenge[id]), kaputt = {
    fassung: n => { n.v = 0; }, gegner: n => { n.gegner[0].art = 'gibtsnicht'; }, gegnerwert: n => { delete n.gegner[0].brand; }, ort: n => { n.x = null; }, schonfrist: n => { n.schon = 'x'; }, panzer: n => { delete n.panzer; },
    weit: n => { n.x = 1e99; }, weiterGegner: n => { n.gegner[0].y = -1e30; }, riesig: n => { n.wirkungen = [{ art: 'feld', id: 'feuerball', x: 0, y: 0, r: 1e9, rest: 1, t: 0, warte: 0 }]; },
    letzter: n => { n.letzter = 'toString::nah'; }, erlitten: n => { n.erlitten = { 'daemon::nah': { n: 1 } }; }, quelle: n => { n.erlitten = { fremd: { n: 1, summe: 1, max: 1 } }; }, dorn: n => { n.feind = [{ x: 0, y: 0, von: 'x' }]; },
    erfahrung: n => { n.erf = 1e99; }, zeit: n => { n.zeit = 1e99; }, welle: n => { n.regie.naechste = -1e99; }, regie: n => { delete n.regie; }, offen: n => { n.offen = 1e9; }, truhen: n => { n.truhen = 1e9; },
    keinRang: n => { n.raenge = {}; }, fremderZauber: n => { n.raenge.funken = 1; }, hoherRang: n => { n.raenge.kettenblitz = Zb.REIF + 1; }, evoZuTief: n => { const id = Object.keys(n.evo)[0]; n.raenge[id] = Zb.REIF; }, evoZuHoch: n => { const id = Object.keys(n.evo)[0]; n.raenge[id] = Zb.HOECHSTRANG + 1; }, krummerRang: n => { n.raenge.feuerball = 1.5; }, zuViele: n => { Object.assign(n.raenge, Object.fromEntries(Zb.LISTE.map(id => [id, 1]))); },
    falscheEvo: n => { n.evo.kettenblitz = 'sternenfall'; }, evoGeerbt: n => { n.evo = { kettenblitz: 'toString' }; }, evoSchlaeft: n => { n.evo[schlaeft] = Zb.ZAUBER[schlaeft].evolutionen[0]; }, zauberAlsEvo: n => { n.evo.frostwelle = 'eispanzer'; },
    fremdeLinse: n => { n.linse.feuerball = 'sprunglinse'; }, zweiLinsen: n => { n.linse.feuerball = ['bannlinse', 'strudellinse']; }, linseSchlaeft: n => { n.linse[schlaeft] = 'bannlinse'; }, alteFassung: n => { n.v = 3; }, seelen: n => { n.seelen = { feuerball: 'x' }; }, ladung: n => { n.ladung = { feuerball: 1.5 }; }, fremderTakt: n => { n.takt['bann:toString'] = 1; },
    siegel: n => { n.gegner[0].siegel = { feuerball: 'x' }; }, siegelFremd: n => { n.gegner[0].siegel = { [schlaeft]: [1, 5] }; }, siegelVoll: n => { n.gegner[0].siegel = { feuerball: [5, 5] }; }, siegelSchaden: n => { n.gegner[0].siegel = { feuerball: [1, null] }; },
    wirkung: n => { n.wirkungen = [null]; }, fremdeWirkung: n => { n.wirkungen = [{ art: 'toString', id: 'feuerball', x: 0, y: 0, rest: 1, t: 0, warte: 0 }]; }, wirkungSchlaeft: n => { n.wirkungen = [{ art: 'ball', id: schlaeft, x: 0, y: 0, rest: 1, t: 0, warte: 0 }]; },
    fund: n => { n.funde = [{ art: 'ding', x: 0, y: 0, n: 0 }]; }, steinOhneGroesse: n => { n.funde = [{ art: 'glut', x: 0, y: 0, n: 5, bezug: 20, rot: true }]; }, steinOhneBezug: n => { n.funde = [{ art: 'glut', x: 0, y: 0, n: 5, groesse: 1, rot: true }]; }, roterTrank: n => { n.funde = [{ art: 'trank', x: 0, y: 0, n: 0, rot: true }]; }, entdeckt: n => { n.entdeckt = ['fremd']; }, orte: n => { n.orte = [{ art: 'fremd', x: 0, y: 0 }]; }, fenster: n => { n.orte = [{ art: 'fenster', x: 0, y: 0, nr: 0, element: 'eis', birgt: 'toString', waechter: 0 }]; }, fremdesFenster: n => { n.orte = [{ art: 'fenster', x: 0, y: 0, nr: 0, element: 'holz', birgt: '', waechter: 0 }]; }, wahlOhneFenster: n => { Object.assign(n, { phase: 'karten', aus: 'fenster', wahl: ['donnerkeil'], orte: [] }); },
    keineWahl: n => { n.phase = 'karten'; n.wahl = null; }, falscheWahl: n => { n.phase = 'karten'; n.aus = 'aufstieg'; n.wahl = ['sprunglinse:feuerball']; }, woher: n => { n.phase = 'karten'; n.aus = 'x'; n.wahl = ['feuerball']; }
  };
  for (const k in kaputt) { const o = kopie(); kaputt[k](o.nacht); const r = Stand.lesen(JSON.stringify(o), 1); assert.equal(r.meldung, 'nacht', k); assert.equal(r.stand.nacht, null); assert.equal(r.stand.profil.gold, 77); assert.deepEqual(r.stand.profil.entdeckt, { donnerkeil: true }); }
});

test('Version 29 und 30: Es ruht nur noch ein roter Stein. Was auf einen Platz wartete, liegt wieder am Boden, nichts geht verloren', () => {
  const alt = (version, mehr) => { const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); s.version = version; S.stufe = 9; mehr(s, S); const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.equal(r.stand.version, Stand.VERSION); return r.stand; };
  const glut = (x, n, mehr) => Object.assign({ art: 'glut', x, y: 900, ax: x, ay: 900, zu: 0, n }, mehr), boden = S => S.funde.reduce((a, f) => a + (f.art === 'glut' ? f.n : 0), 0);
  const a = alt(29, (s, S) => { S.funde = Array.from({ length: 420 }, (_, i) => glut(200 + i, 2, { seit: 5, hin: i % 3 ? 0 : 60 })).concat(glut(0, 90, { seit: 5, rot: true, groesse: 1 }), { art: 'gold', x: 900, y: 0, ax: 900, ay: 0, zu: 0, n: 3 }); }), A = a.nacht;
  assert.equal(boden(A), 930); assert.ok(A.funde.every(f => f.seit === undefined && f.hin === undefined)); N.schritt(a, { x: 1, y: 0 }); assert.equal(N.liegend(A), 400); assert.equal(N.roterStein(A).n, 130); assert.equal(boden(A), 930);
  const b = alt(30, (s, S) => { s.profil.steinhinweis = true; S.heim = 7; S.ueber = { n: 15, x: 50, y: 60 }; S.funde = [glut(300, 40, { rot: true, groesse: 2, bezug: 80 }), glut(500, 30, { rot: true, groesse: 1, bezug: 80 }), glut(100, 9, { rot: true, groesse: 1, bezug: 80, zu: 150 }), glut(700, 20, { rot: true, groesse: 1, bezug: 80 }), glut(400, 1)]; }), B = b.nacht;
  assert.ok(!('steinhinweis' in b.profil) && !('ueber' in B) && !('heim' in B)); assert.equal(boden(B), 115); assert.deepEqual(B.funde.filter(f => f.rot && !f.zu).map(f => [f.x, f.n, f.groesse]), [[700, 90, 3]]); assert.ok(B.funde.some(f => f.zu && f.n === 9)); assert.ok(B.funde.some(f => !f.rot && f.n === 15 && f.x === 50));
  for (const version of [29, 30]) for (const kaputt of [{ nacht: null }, { nacht: 5 }, { nacht: {} }, { nacht: { funde: 3, ueber: 4 } }, { nacht: { funde: [null, { art: 'glut' }, { rot: true }, { rot: true }], ueber: { n: 'x' } } }, { profil: null, nacht: {} }]) assert.equal(Stand.lesen(JSON.stringify(Object.assign({ version, profil: {} }, kaputt)), 1).stand.version, Stand.VERSION);
});
test('Version 32: Wirbel des alten Feuersturms verschwinden, eine angefangene Nacht geht weiter', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerwalze'); s.version = 32; Object.assign(S, { raenge: { feuerwalze: 8 }, evo: { feuerwalze: 'feuersturm' } }); S.wirkungen = [{ art: 'wirbel', id: 'feuerwalze', x: 9, y: 9, ax: 9, ay: 9, hin: 0, seite: 1, vx: 0, vy: 0, t: 0, warte: 0, rest: 2, dauer: 3 }];
  const r = Stand.lesen(Stand.schreiben(s), 1), Q = r.stand.nacht; assert.equal(r.meldung, ''); assert.equal(r.stand.version, Stand.VERSION); assert.equal(Q.wirkungen.length, 0); for (let i = 0; i < 120; i++) { Q.leben = Q.W.leben; N.schritt(r.stand, { x: 1, y: 0 }); assert.ok(Q.wirkungen.every(p => Number.isFinite(p.x) && Number.isFinite(p.y))); }
  for (const kaputt of [{ nacht: null }, { nacht: 5 }, { nacht: { wirkungen: [null, 3] } }, { nacht: { wirkungen: 'x' } }]) assert.equal(Stand.lesen(JSON.stringify(Object.assign({ version: 32, profil: {} }, kaputt)), 1).stand.version, Stand.VERSION);
});
test('Version 28: Die violetten Treffer des Prismas werden jetzt gezählt, eine angefangene Nacht geht weiter', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'sonnenuhr'); s.version = 28; delete S.violett; Object.assign(S, { raenge: { sonnenuhr: 8 }, evo: { sonnenuhr: 'prisma' } });
  const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.equal(r.stand.version, Stand.VERSION); assert.equal(r.stand.nacht.violett, 0); for (let i = 0; i < 90; i++) N.schritt(r.stand, { x: 1, y: 0 }); assert.ok(Number.isInteger(r.stand.nacht.violett));
  for (const x of ['3', -1, 1.5, null]) { const t = JSON.parse(Stand.schreiben(r.stand)); t.nacht.violett = x; assert.equal(Stand.lesen(JSON.stringify(t), 1).stand.nacht, null, String(x)); }
  for (const kaputt of [{ nacht: null }, { nacht: 5 }, { nacht: {} }, { profil: null, nacht: {} }]) assert.equal(Stand.lesen(JSON.stringify(Object.assign({ version: 28, profil: {} }, kaputt)), 1).stand.version, Stand.VERSION);
});
test('Version 26 wird übernommen, und Siegel überstehen das Speichern, auch mit sehr viel Schaden', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); s.version = 26; N.gegnerNeu(S, 'gargoyle', 90, 0); S.linse = { feuerball: 'siegellinse' }; const lesen = () => { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.equal(r.stand.version, Stand.VERSION); return r.stand.nacht; };
  assert.equal(lesen().gegner[0].siegel, undefined); S.gegner[0].siegel = {}; assert.deepEqual(lesen().gegner[0].siegel, {}); S.gegner[0].siegel = { feuerball: [4, 250000.5] }; assert.deepEqual(lesen().gegner[0].siegel, { feuerball: [4, 250000.5] });
  for (const kaputt of [{ nacht: null }, { nacht: 5 }, { nacht: { gegner: [null] } }, { profil: null, nacht: {} }]) assert.equal(Stand.lesen(JSON.stringify(Object.assign({ version: 26, profil: {} }, kaputt)), 1).stand.version, Stand.VERSION);
});
test('Unsinnige Talente, Evolutionen und Zahlen fliegen raus', () => {
  const o = kopie(); o.nacht = null; Object.assign(o.profil, { gold: -5, grad: 7, freierGrad: 1, beginn: 'toString', talente: { leben: 99, wiederkehr: 5, gibtsnicht: 3, schaden: -1 }, entdeckt: { kaleidoskop: true, doppelmond: 1, fremd: true, sonnenuhr: true, regenbogen: true }, rucksack: [1] });
  const P = Stand.lesen(JSON.stringify(o), 1).stand.profil; assert.deepEqual(P.talente, { leben: 5, wiederkehr: 2 }); assert.deepEqual(P.entdeckt, { kaleidoskop: true }); assert.equal(P.gold, 0); assert.equal(P.grad, 1); assert.equal(P.beginn, ''); assert.ok(!('rucksack' in P));
});

test('Karten und Truhen überstehen das Speichern', () => {
  const orte = [{ art: 'fenster', x: 0, y: 0, nr: 1, element: 'eis', birgt: '', waechter: 0, ganz: true, nah: true }];
  for (const [aus, wahl] of [['aufstieg', ['feuerball', 'weihwasser', '*gold']], ['truhe', ['bannlinse:kettenblitz', '*sog']], ['fenster', ['donnerkeil', 'donnerschritt']]]) { const o = kopie(); Object.assign(o.nacht, { phase: 'karten', wahl, aus, orte, truhen: aus === 'truhe' ? 1 : 0, offen: aus === 'aufstieg' ? 1 : 0 }); if (aus !== 'fenster') o.nacht.orte = []; o.nacht.raenge.kettenblitz = 4; const { stand, meldung } = Stand.lesen(JSON.stringify(o), 1); assert.equal(meldung, ''); assert.deepEqual(stand.nacht.wahl, wahl); assert.ok(N.waehlen(stand, 0)); assert.equal(stand.nacht.phase, 'lauf'); }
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
test('Version 33: Die Schalter zum Testen sind aus, nichts ist geschenkt. Was die elf neuen Linsen im Feld lassen, übersteht das Speichern, Unfug nicht', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); s.version = 33; delete s.optionen.gratis; delete s.optionen.evolutionen; delete s.profil.geschenkt; s.profil.talente.leben = 2; const lesen = () => { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); return r.stand; };
  let a = lesen(); assert.equal(a.version, Stand.VERSION); assert.deepEqual([a.optionen.gratis, a.optionen.evolutionen, a.profil.geschenkt, a.profil.talente.leben], [false, false, 0, 2]); assert.ok(a.nacht);
  s.version = Stand.VERSION; Object.assign(s.optionen, { gratis: true, evolutionen: true }); s.profil.geschenkt = 90; const e = N.gegnerNeu(S, 'gargoyle', 90, 0); Object.assign(e, { vielfalt: { eis: 50 }, anfaellig: { feuer: 60 }, faden: 7 }); S.funde.push({ art: 'seele', x: 9, y: 0, ax: 9, ay: 0, zu: 0, n: 5, von: 'feuerball' }); S.linse.feuerball = 'erntelinse'; S.ladung.feuerball = 12;
  a = lesen(); assert.deepEqual([a.optionen.gratis, a.optionen.evolutionen, a.profil.geschenkt, a.nacht.ladung.feuerball], [true, true, 90, 12]); assert.deepEqual([a.nacht.gegner[0].vielfalt, a.nacht.gegner[0].anfaellig, a.nacht.gegner[0].faden, a.nacht.funde[0].von], [{ eis: 50 }, { feuer: 60 }, 7, 'feuerball']);
  for (const [was, falsch] of [['vielfalt', { quatsch: 5 }], ['vielfalt', 5], ['anfaellig', { feuer: 'x' }], ['faden', 'x']]) { const gut = e[was]; e[was] = falsch; assert.equal(Stand.lesen(Stand.schreiben(s), 1).stand.nacht, null, was); e[was] = gut; } S.funde[0].von = 'quatsch'; assert.equal(Stand.lesen(Stand.schreiben(s), 1).stand.nacht, null);
});
test('Version 34: „Linsen frei wählen“ ist aus. Eine Truhe, in der alles liegt, übersteht das Speichern', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); s.version = 34; delete s.optionen.linsenwahl; let r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.equal(r.stand.version, Stand.VERSION); assert.equal(r.stand.optionen.linsenwahl, false); assert.ok(r.stand.nacht);
  s.version = Stand.VERSION; s.optionen.linsenwahl = true; S.truhen = 1; N.truheLegenKarten(s); r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.stand.optionen.linsenwahl, true); assert.deepEqual(r.stand.nacht.wahl, S.wahl); r.stand.optionen.linsenwahl = false; assert.ok(N.freieTruhe(r.stand.nacht)); assert.ok(N.waehlen(r.stand, 0)); assert.equal(r.stand.nacht.phase, 'lauf');
});
test('Version 35: Die Zeitlinse entfällt. In einer laufenden Nacht ist ihr Platz wieder frei, ihre Blase ist fort', () => {
  const alt = (linse, wahl) => { const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); s.version = 35; S.raenge.frostwelle = 2; S.linse = linse; S.wirkungen = [{ art: 'blase', id: 'feuerball', x: 0, y: 0, r: 125, rest: 2, dauer: 2.4, t: 0, warte: 0 }]; if (wahl) Object.assign(S, { phase: 'karten', aus: 'truhe', truhen: 1, wahl }); const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.equal(r.stand.version, Stand.VERSION); return r.stand.nacht; };
  const a = alt({ feuerball: 'zeitlinse', frostwelle: 'bannlinse' }); assert.deepEqual(a.linse, { frostwelle: 'bannlinse' }); assert.equal(a.wirkungen.length, 0);
  assert.deepEqual(alt({}, ['zeitlinse:feuerball', 'bannlinse:frostwelle']).wahl, ['bannlinse:frostwelle']); assert.deepEqual(alt({}, ['zeitlinse:feuerball']).wahl, ['*gold']);
});
test('Version 36: Aus Katalyselinse und Essenzlinse wird die Vielfaltlinse, in Zaubern und auf Karten. Die Farben sind fort', () => {
  const s = Stand.neu(4), S = N.neu(s, 1, 'feuerball'); s.version = 36; S.raenge.frostwelle = 2; S.linse = { feuerball: 'katalyselinse', frostwelle: 'essenzlinse' }; N.gegnerNeu(S, 'gargoyle', 90, 0).farben = { eis: 50 }; Object.assign(S, { phase: 'karten', aus: 'truhe', truhen: 1, wahl: ['katalyselinse:feuerball', 'essenzlinse:feuerball', 'bannlinse:frostwelle'] });
  const r = Stand.lesen(Stand.schreiben(s), 1), Q = r.stand.nacht; assert.equal(r.meldung, ''); assert.deepEqual(Q.linse, { feuerball: 'vielfaltlinse', frostwelle: 'vielfaltlinse' }); assert.deepEqual(Q.wahl, ['vielfaltlinse:feuerball', 'bannlinse:frostwelle']); assert.equal(Q.gegner[0].farben, undefined);
});
