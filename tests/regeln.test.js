// Zauberbaum, Beute und Lager
const test = require('node:test'), assert = require('node:assert/strict');
const { G, endlich } = require('./hilfe');
const { Talente: Ta, Zauber: Zb, Beute: B, Heldin: H, Zufall: Z } = G;

test('Zufall ist wiederholbar und gleichmäßig', () => {
  const a = { zufall: 42 }, b = { zufall: 42 }; let s = 0;
  for (let i = 0; i < 20000; i++) { const x = Z.zahl(a); assert.equal(x, Z.zahl(b)); assert.ok(x >= 0 && x < 1); s += x; }
  assert.ok(Math.abs(s / 20000 - 0.5) < 0.01);
});

test('Zauberbaum: sechs Grundzauber, zwei je Element, jeder mit zwei Wegen', () => {
  assert.equal(Zb.LISTE.length, 6); assert.equal(Zb.WEGLISTE.length, 12);
  for (const id of Zb.LISTE) { const z = Zb.ZAUBER[id]; assert.equal(z.wege.length, 2); assert.equal(Zb.ZAUBER[z.partner].partner, id); assert.equal(Zb.ZAUBER[z.partner].ast, z.ast); }
  for (const id in Zb.ALLES) for (let r = 1; r <= 20; r++) { const z = Zb.ALLES[id]; endlich(z.werte(r)); for (const [k, v] of z.zeilen(z.werte(r))) assert.ok(k && !/NaN|undefined/.test(String(v)), id); }
});

// Was sich verbessert, wenn der Wert sinkt
const weniger = ['takt'];
test('Jeder Rang bringt jedem Zauber etwas, verschlechtert nichts, und nicht immer nur Schaden', () => {
  const W = (raenge, wegstark) => Object.assign(H.werte(H.neu(1)), { raenge, wegstark: wegstark || {} });
  for (const id in Zb.ALLES) {
    const z = Zb.ALLES[id], von = z.von || id, w = r => Zb.werte(id, W({ [von]: r })), arten = new Set();
    for (let r = 1; r < 20; r++) {
      const a = w(r), b = w(r + 1), neu = Object.keys(b).filter(k => Math.abs(b[k] - a[k]) > 1e-9);
      assert.ok(neu.length, `${id} Rang ${r + 1}`); for (const k of neu) { assert.ok(weniger.includes(k) ? b[k] < a[k] && b[k] > 0.2 : b[k] > a[k], `${id} Rang ${r + 1}: ${k}`); if (r < Zb.HOECHSTRANG) arten.add(k); }
      const [za, zb] = [z.zeilen(a), z.zeilen(b)]; assert.ok(zb.some((x, i) => String(x[1]) !== String(za[i][1])), `${id} Rang ${r + 1}: Die Karte zeigt nichts Neues`);
    }
    assert.ok(arten.size >= 2 && [...arten].some(k => k !== 'schaden'), id);
    if (!w(1).schaden) continue; const w5 = w(5).schaden;
    assert.ok(Math.abs(Zb.werte(id, W({ [von]: 5, [Zb.ZAUBER[von].partner]: 5 })).schaden / w5 - 1 - 5 * Zb.SYNERGIE) < 1e-9, id); assert.ok(Math.abs(Zb.werte(id, W({ [von]: 5 }, { [id]: 0.3 })).schaden / w5 - 1.3) < 1e-9, id);
  }
  // Alle sechs Grundzauber bekommen mehr Geschosse oder Ziele, eine kürzere Pause oder mehr Umkreis
  for (const id of Zb.LISTE) assert.ok(['anzahl', 'ziele', 'takt', 'radius'].some(k => w10(id)[k] !== Zb.ZAUBER[id].werte(1)[k]), id);
});
const w10 = id => Zb.ZAUBER[id].werte(10);

test('Zaubertempo, Umkreis und Wirkungsdauer wirken auf alle passenden Zauber', () => {
  const W = mehr => Object.assign(H.werte(H.neu(1)), { raenge: Object.fromEntries(Zb.LISTE.map(id => [id, 10])) }, mehr);
  for (const id in Zb.ALLES) {
    const a = Zb.werte(id, W()), t = Zb.werte(id, W({ zaubertempo: 0.25 })), u = Zb.werte(id, W({ weite: 0.2 })), d = Zb.werte(id, W({ dauer: 0.1 }));
    if (a.takt && id !== 'glutspur') assert.ok(Math.abs(t.takt - a.takt / 1.25) < 1e-9, id);
    if (a.radius || a.dick) assert.ok(['radius', 'dick'].some(k => a[k] && Math.abs(u[k] - a[k] * 1.2) < 1e-9), id);
    for (const k of ['dauer', 'starr', 'langsam']) if (a[k]) assert.ok(Math.abs(d[k] - a[k] * 1.1) < 1e-9, id + k);
  }
  // Volle Hände: eines mehr für alles, was geworfen wird. Rückenwind: Geschosse fliegen schneller, Kugeln treiben weiter träge
  for (const id in Zb.ALLES) {
    const a = Zb.werte(id, W()), g = Zb.werte(id, W({ geschosse: 2 })), f = Zb.werte(id, W({ flug: 0.4 })), treibt = id === 'sturmkugel' || id === 'wirbelsturm';
    assert.equal(g.anzahl, a.anzahl ? a.anzahl + 2 : undefined, id); if (a.tempo) assert.ok(Math.abs(f.tempo - a.tempo * (treibt ? 1 : 1.4)) < 1e-9, id); if (a.dreh) assert.ok(f.dreh > a.dreh);
  }
  const viel = Zb.werte('frostring', W({ dauer: 3, besonders: { dauerfrost: true } })); assert.ok(viel.starr < viel.takt, 'Frostring lässt nie dauerhaft erstarren');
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
  const billig = H.wagnisPreis(P, 'ring'); P.bilanz.laengste = 600; assert.ok(H.wagnisPreis(P, 'ring') > billig, 'wer länger durchhält, bekommt bessere Ware'); P.freierGrad = 2; for (let i = 0; i < 400; i++) { P.ware = 1; P.gold = 1e6; P.rucksack = []; assert.ok(H.wagen(P, Object.keys(B.ARTEN)[i % 9]).guete < 3, 'Sagenhaftes nur in der Nacht'); }
  P.freierGrad = P.bilanz.laengste = 0; P.gold = 100000; P.rucksack = [];
  for (let i = 0; i < 40; i++) { P.ware = 3; const art = Object.keys(B.ARTEN)[i % 9], k = H.wagnisPreis(P, art), g = P.gold, d = H.wagen(P, art); assert.equal(g - P.gold, k); assert.equal(B.BASEN[d.basis].art, art); assert.ok(d.guete >= 1); assert.ok(B.preis(d) < k * 3); }
});

test('Talente: Kaufen kostet Gold, wirkt auf den richtigen Wert und endet beim letzten Rang', () => {
  assert.equal(Ta.LISTE.length, 18); assert.ok(!Ta.TALENTE.krit); assert.deepEqual(Ta.TALENTE.fund.werte.map(w => w.stat), ['fund', 'krit'], 'Glück bringt auch Volltreffer'); assert.ok(Ta.LISTE.every(id => Ta.GRUPPEN[Ta.TALENTE[id].gruppe]));
  for (const id of Ta.LISTE) {
    const P = H.neu(3), t = Ta.TALENTE[id], vor = H.werte(P); assert.equal(H.talentKaufen(P, id), false, 'ohne Gold nichts'); P.gold = 20000;
    for (let r = 1; r <= t.preise.length; r++) { const k = H.talentPreis(P, id), g = P.gold; assert.equal(k, t.preise[r - 1]); assert.ok(r === 1 || k > t.preise[r - 2]); assert.ok(H.talentKaufen(P, id)); assert.equal(g - P.gold, k); for (const w of t.werte) assert.ok(Math.abs(H.werte(P)[w.stat] - vor[w.stat] - w.je * r) < 1e-9, id); assert.equal(Ta.zeilen(id, r).length, t.werte.length); assert.ok(Ta.zeilen(id, r).every(z => /\d/.test(z[1]) && !/NaN|undefined/.test(z.join())), id); }
    const g = P.gold; assert.equal(H.talentKaufen(P, id), false); assert.equal(P.gold, g);
    for (const w of t.werte) assert.ok(Math.abs(H.werte(P, { talente: { [id]: 40 } })[w.stat] - vor[w.stat] - w.je * t.hoechst) < 1e-9, 'Höchstrang gilt für alles zusammen');
  }
  assert.equal(H.talentKaufen(Object.assign(H.neu(1), { gold: 999 }), 'toString'), false);
  // Wiederkehr und Volle Hände: nur zwei Ränge, jeder teurer als bei den anderen
  for (const id of ['wiederkehr', 'geschosse']) { const p = Ta.TALENTE[id].preise; assert.equal(p.length, 2); assert.ok(p[0] > Ta.PREISE[1] && p[1] > Ta.PREISE[4], id); }
  assert.deepEqual([1, 2].map(r => H.werte(Object.assign(H.neu(1), { talente: { wiederkehr: r } })).wiederkehr), [0.5, 1]);
});

test('Talente zurücksetzen: alle auf einmal, das ganze Gold kommt wieder', () => {
  const P = H.neu(3), leer = JSON.stringify(H.werte(P)); P.gold = 100000; for (const id of Ta.LISTE) for (let r = 0; r < Ta.TALENTE[id].preise.length; r++) assert.ok(H.talentKaufen(P, id));
  const weg = 100000 - P.gold; assert.ok(weg > 0); assert.equal(H.talentWert(P), weg); assert.equal(H.talenteZurueck(P), weg); assert.equal(P.gold, 100000); assert.deepEqual(P.talente, {}); assert.equal(JSON.stringify(H.werte(P)), leer); assert.equal(H.talenteZurueck(P), 0); assert.equal(P.gold, 100000);
});

test('Ausrüstung wirkt auf die Werte; ihre Ränge kommen zu denen der Karten dazu', () => {
  const P = H.neu(10), vor = H.werte(P); P.angelegt.ring1 = { nr: 1, basis: 'ring', guete: 1, stufe: 1, name: 'x', werte: [['leben', 30], ['r:funken', 2], ['alle', 1]] };
  const W = H.werte(P); assert.equal(W.leben, vor.leben + 30); assert.equal(vor.raenge.funken, 1); assert.equal(W.raenge.funken, 4); assert.equal(W.raenge.eisdorn, 2);
  const nacht = H.werte(P, { karten: { funken: 5 }, wach: { funken: true } }); assert.deepEqual(nacht.raenge, { funken: 8 });
});
