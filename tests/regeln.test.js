// Zauberbaum, Beute und Lager
const test = require('node:test'), assert = require('node:assert/strict');
const { G, endlich } = require('./hilfe');
const { Talente: Ta, Zauber: Zb, Beute: B, Heldin: H, Zufall: Z } = G;

test('Zufall ist wiederholbar und gleichmäßig', () => {
  const a = { zufall: 42 }, b = { zufall: 42 }; let s = 0;
  for (let i = 0; i < 20000; i++) { const x = Z.zahl(a); assert.equal(x, Z.zahl(b)); assert.ok(x >= 0 && x < 1); s += x; }
  assert.ok(Math.abs(s / 20000 - 0.5) < 0.01);
});

test('Zauberbaum: sechs Grundzauber, zwei je Element, jeder mit einem offenen und einem käuflichen Weg', () => {
  assert.equal(Zb.LISTE.length, 6); assert.equal(Zb.WEGLISTE.length, 12);
  for (const id of Zb.LISTE) { const z = Zb.ZAUBER[id]; assert.equal(z.wege.length, 2); assert.equal(z.wege.filter(w => Zb.WEGE[w].frei).length, 1, id); assert.equal(Zb.ZAUBER[z.partner].partner, id); assert.equal(Zb.ZAUBER[z.partner].ast, z.ast); }
  for (const id in Zb.ALLES) for (let r = 1; r <= 20; r++) { const z = Zb.ALLES[id]; endlich(z.werte(r)); for (const [k, v] of z.zeilen(z.werte(r))) assert.ok(k && !/NaN|undefined/.test(String(v)), id); }
  const P = H.neu(1); P.punkte = 60; for (let i = 0; i < 60; i++) assert.ok(H.lernen(P, Zb.LISTE[i % 6])); P.punkte = 5;
  assert.ok(Zb.LISTE.every(id => P.raenge[id] === Zb.HOECHSTRANG && !H.lernen(P, id))); assert.ok(H.HOECHSTSTUFE < 60, 'Punkte reichen nie für alles');
});

test('Höherer Rang macht mehr Schaden, der Partner im Element und passende Beute auch', () => {
  const W = (raenge, wegstark) => Object.assign(H.werte(H.neu(1)), { raenge, wegstark: wegstark || {} });
  for (const id in Zb.ALLES) { const von = Zb.ALLES[id].von || id, w = r => Zb.werte(id, W({ [von]: r })).schaden; if (!w(1)) continue; for (let r = 1; r < 15; r++) assert.ok(w(r + 1) > w(r), id);
    assert.ok(Math.abs(Zb.werte(id, W({ [von]: 5, [Zb.ZAUBER[von].partner]: 5 })).schaden / w(5) - 1 - 5 * Zb.SYNERGIE) < 1e-9, id); assert.ok(Math.abs(Zb.werte(id, W({ [von]: 5 }, { [id]: 0.3 })).schaden / w(5) - 1.3) < 1e-9, id); }
});

test('Lernen kostet einen Punkt, Umlernen gibt alles zurück', () => {
  const P = H.neu(1);
  assert.equal(H.lernen(P, 'sturmkugel'), true); assert.equal(H.lernen(P, 'funken'), false); P.punkte = 3; assert.equal(H.lernen(P, 'zunder'), false, 'Wege lernt man nicht'); assert.ok(H.lernen(P, 'irrlicht'));
  P.stufe = 4; assert.equal(H.umlernen(P), true); assert.equal(P.punkte, 4); assert.deepEqual(P.raenge, {});
  const Q = H.neu(1); Q.stufe = 20; Q.punkte = 20; Q.freiUmlernen = true; H.lernen(Q, 'funken'); assert.equal(H.umlernPreis(Q), 0); assert.ok(H.umlernen(Q)); assert.ok(H.umlernPreis(Q) > 0, 'nur einmal geschenkt');
  P.stufe = 20; P.punkte = 20; H.lernen(P, 'funken'); P.gold = 0; assert.equal(H.umlernen(P), false);
});

test('Wege freischalten: kostet Gold, wird teurer, gilt dauerhaft', () => {
  const P = H.neu(1), zu = Zb.WEGLISTE.filter(w => !Zb.WEGE[w].frei); assert.equal(zu.length, Zb.WEGPREISE.length); assert.equal(H.wegKaufen(P, zu[0]), false, 'ohne Gold nichts'); P.gold = 100000;
  assert.equal(H.wegKaufen(P, 'zunder'), false, 'schon offen'); for (const w of ['funken', 'toString', '__proto__', undefined]) assert.equal(H.wegKaufen(P, w), false);
  zu.forEach((w, i) => { const g = P.gold; assert.ok(!H.wegOffen(P, w)); assert.ok(H.wegKaufen(P, w)); assert.equal(g - P.gold, Zb.WEGPREISE[i]); assert.ok(H.wegOffen(P, w)); assert.equal(H.wegKaufen(P, w), false); });
  assert.ok(Zb.WEGPREISE.every((p, i, l) => !i || p > l[i - 1]));
});

test('Beute: 20.000 Stücke sind gültig, benannt und passen in ihre Grenzen', () => {
  const o = { zufall: 7, naechste: 1 }, guete = [0, 0, 0, 0], nummern = new Set();
  for (let i = 0; i < 20000; i++) {
    const stufe = 1 + i % 45, d = B.erzeugen(o, stufe, (i % 5) * 0.2);
    assert.ok(B.gueltig(d), JSON.stringify(d)); assert.ok(!nummern.has(d.nr)); nummern.add(d.nr); guete[d.guete]++;
    assert.ok(B.BASEN[d.basis].ab <= stufe || d.einzel); assert.ok(d.name.length > 2 && !/undefined|NaN/.test(d.name), d.name);
    for (const [k, v] of d.werte) { assert.ok(v > 0, k); assert.ok(!/undefined|NaN/.test(B.wertText(k, v))); }
    if (!d.einzel) assert.equal(new Set(d.werte.slice(B.BASEN[d.basis].stat ? 1 : 0).map(w => w[0])).size, d.werte.length - (B.BASEN[d.basis].stat ? 1 : 0));
    assert.ok(B.preis(d) > 0);
  }
  assert.ok(guete[3] > 100 && guete[2] > guete[3] && guete[1] > guete[2], guete.join());
});

test('Jedes sagenhafte Stück lässt sich finden und hat eine Wirkung im Spiel', () => {
  const o = { zufall: 3, naechste: 1 }, da = new Set();
  for (let i = 0; i < 4000; i++) { const d = B.erzeugen(o, 45, 0, { guete: 3 }); if (d.einzel) da.add(d.einzel); }
  assert.equal(da.size, Object.keys(B.EINZEL).length);
  const code = ['nacht', 'zauber'].map(f => require('fs').readFileSync(require('path').join(__dirname, '../src/regeln', f + '.js'), 'utf8')).join('');
  for (const e of Object.values(B.EINZEL)) assert.ok(code.includes('besonders.' + e.wirkung), e.wirkung);
});

test('Anlegen, tauschen, ablegen, verkaufen: kein Stück geht verloren', () => {
  const P = H.neu(5), zaehlen = () => P.rucksack.length + Object.keys(P.angelegt).length;
  for (let i = 0; i < 40; i++) H.aufnehmen(P, B.erzeugen(P, 20, 0), 0);
  assert.equal(zaehlen(), 40);
  for (const d of P.rucksack.slice()) { assert.ok(H.anlegen(P, d.nr)); assert.equal(zaehlen(), 40); }
  for (const p in B.PLAETZE) if (P.angelegt[p]) assert.equal(B.BASEN[P.angelegt[p].basis].art, B.PLAETZE[p].art);
  const ring = P.rucksack.find(d => B.BASEN[d.basis].art !== 'ring'); assert.equal(H.anlegen(P, ring.nr, 'ring1'), false);
  assert.ok(H.ablegen(P, 'waffe')); assert.equal(zaehlen(), 40);
  const g = P.gold, d = P.rucksack[0]; assert.equal(H.verkaufen(P, d.nr), P.gold - g); assert.equal(zaehlen(), 39); assert.equal(H.verkaufen(P, d.nr), 0);
});

test('Voller Rucksack und Aussortieren geben Gold', () => {
  const P = H.neu(6); let n = 0;
  while (P.rucksack.length < H.RUCKSACK) H.aufnehmen(P, B.erzeugen(P, 5, 0), 0);
  const g = P.gold, r = H.aufnehmen(P, B.erzeugen(P, 5, 0), 0); assert.ok(r.voll && P.gold > g); assert.equal(P.rucksack.length, H.RUCKSACK);
  const Q = H.neu(7); H.aufnehmen(Q, B.erzeugen(Q, 5, 0, { guete: 0 }), 1); assert.equal(Q.rucksack.length, 0); assert.ok(Q.gold > 0);
});

test('Aufräumen trifft nur Schwächeres bis zur Güte verzaubert', () => {
  const P = H.neu(8); for (let i = 0; i < 45; i++) H.aufnehmen(P, B.erzeugen(P, 1 + i, 0.5), 0);
  for (const d of P.rucksack.slice()) { const a = P.angelegt[H.platzFuer(P, d)]; if (!a || B.macht(d) > B.macht(a)) H.anlegen(P, d.nr); }
  const weg = H.entbehrlich(P); assert.ok(weg.length > 3); for (const d of weg) { assert.ok(d.guete <= 1); assert.ok(B.macht(P.angelegt[H.platzFuer(P, d)]) >= B.macht(d)); }
});

test('Händlerin: Preis wird bezahlt, Art stimmt, ohne Gold gibt es nichts', () => {
  const P = H.neu(9); assert.equal(H.wagen(P, 'ring'), null); P.gold = 100000;
  for (let i = 0; i < H.WARE; i++) assert.ok(H.wagen(P, 'ring')); const rest = P.gold; assert.equal(H.wagen(P, 'ring'), null, 'ausverkauft'); assert.equal(P.gold, rest);
  P.stufe = 40; for (let i = 0; i < 400; i++) { P.ware = 1; P.gold = 1e6; P.rucksack = []; assert.ok(H.wagen(P, Object.keys(B.ARTEN)[i % 9]).guete < 3, 'Sagenhaftes nur in der Nacht'); }
  P.stufe = 1; P.gold = 100000; P.rucksack = [];
  for (let i = 0; i < 40; i++) { P.ware = 3; const art = Object.keys(B.ARTEN)[i % 9], k = H.wagnisPreis(P, art), g = P.gold, d = H.wagen(P, art); assert.equal(g - P.gold, k); assert.equal(B.BASEN[d.basis].art, art); assert.ok(d.guete >= 1); assert.ok(B.preis(d) < k * 3); }
});

test('Talente: Kaufen kostet Gold, wirkt auf den richtigen Wert und endet beim letzten Rang', () => {
  assert.equal(Ta.LISTE.length, 8);
  for (const id of Ta.LISTE) {
    const P = H.neu(3), t = Ta.TALENTE[id], vor = H.werte(P); assert.equal(H.talentKaufen(P, id), false, 'ohne Gold nichts'); P.gold = 10000;
    for (let r = 1; r <= Ta.KAUFBAR; r++) { const k = H.talentPreis(P, id), g = P.gold; assert.equal(k, Ta.PREISE[r - 1]); assert.ok(H.talentKaufen(P, id)); assert.equal(g - P.gold, k); assert.ok(Math.abs(H.werte(P)[t.stat] - vor[t.stat] - t.je * r) < 1e-9, id); assert.ok(!/NaN|undefined/.test(Ta.text(id, r))); }
    const g = P.gold; assert.equal(H.talentKaufen(P, id), false); assert.equal(P.gold, g);
    assert.ok(Math.abs(H.werte(P, { talente: { [id]: 40 } })[t.stat] - vor[t.stat] - t.je * Ta.HOECHST) < 1e-9, 'Höchstrang gilt für alles zusammen');
  }
  assert.equal(H.talentKaufen(Object.assign(H.neu(1), { gold: 999 }), 'toString'), false);
});

test('Ausrüstung wirkt auf die Werte; geschenkte Ränge gelten auch ohne Lernen', () => {
  const P = H.neu(10), vor = H.werte(P); P.angelegt.ring1 = { nr: 1, basis: 'ring', guete: 1, stufe: 1, name: 'x', werte: [['leben', 30], ['r:funken', 2], ['alle', 1]] };
  const W = H.werte(P); assert.equal(W.leben, vor.leben + 30); assert.equal(W.raenge.funken, 2); assert.equal(W.raenge.eisdorn, undefined);
  P.raenge.funken = 1; assert.equal(H.werte(P).raenge.funken, 4);
});
