// Regeln der Nacht
const test = require('node:test'), assert = require('node:assert/strict');
const { G, zufallslauf } = require('./hilfe');
const { Nacht: N, Stand, Heldin: H, Zauber: Zb, Talente: Ta } = G;
// Eine Laufbahn, deren Zauber mit `alles` in der Nacht diese Ränge bekommen
const RAENGE = new WeakMap(), mitZauber = (seed, r) => { const s = Stand.neu(seed); RAENGE.set(s, r); return s; };
// Weckt sie alle, auf Wunsch schon entwickelt
const alles = (s, wege) => { for (const [id, r] of Object.entries(RAENGE.get(s))) { s.nacht.wach[id] = true; s.nacht.karten[id] = r; } Object.assign(s.nacht.wege, wege); N.werteNeu(s); };

test('Dieselbe Nacht läuft zweimal gleich, auch mit Speichern und Laden mittendrin', () => {
  for (const seed of [3, 8]) {
    const lauf = speichern => {
      let s = mitZauber(seed, { funken: 3, irrlicht: 2, eisdorn: 2, frostring: 2, zuckblitz: 2, sturmkugel: 4 });
      N.neu(s, 99); alles(s, seed === 3 ? { funken: 'sternenfall', irrlicht: 'jagdlichter', eisdorn: 'eislanze', frostring: 'eisspiegel', sturmkugel: 'wirbelsturm' } : { funken: 'zunder', irrlicht: 'glutspur', eisdorn: 'hagel', zuckblitz: 'springfunke', sturmkugel: 'gewitterkrone' }); const weg = zufallslauf(4);
      for (let i = 0; i < 30 * 150 && s.nacht.phase !== 'ende'; i++) {
        if (s.nacht.phase === 'karten') N.waehlen(s, 0); else N.schritt(s, weg());
        if (speichern && i % 700 === 350) { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); s = r.stand; }
      }
      return JSON.parse(Stand.schreiben(s));
    };
    assert.deepEqual(lauf(true), lauf(false));
  }
});

test('Jeder Zauber und jeder Weg trifft; ersetzende Wege lösen den Grundzauber ab, ergänzende nicht', () => {
  for (const von of Zb.LISTE) for (const weg of [null, ...Zb.ZAUBER[von].wege]) {
    const s = mitZauber(5, { [von]: 6 }), weit = zufallslauf(2); N.neu(s, 11, von); alles(s, weg ? { [von]: weg } : {});
    for (let i = 0; i < 30 * 60; i++) { if (s.nacht.phase === 'karten') { s.nacht.phase = 'lauf'; s.nacht.offen = 0; s.nacht.wahl = null; } N.schritt(s, weit()); s.nacht.leben = 100; }
    const n = s.nacht.schadenNach; if (weg !== 'reifmantel') assert.ok(n[weg || von] > 0, (weg || von) + ' macht Schaden'); if (weg) assert.equal(n[von] > 0, !!Zb.WEGE[weg].dazu, weg);
  }
});

test('Neue Wege: Wirbel zieht heran, Lanze friert ein, Jagdlichter kehren zurück, Krone trifft nur in der Nähe', () => {
  const bau = (von, weg, gegner) => { const s = mitZauber(5, { [von]: 6 }); N.neu(s, 1, von); alles(s, { [von]: weg }); const S = s.nacht; S.regie.naechste = 1e4; S.gegner = gegner.map(([x, y], i) => ({ nr: 900 + i, art: 'gargoyle', x, y, ax: x, ay: y, leben: 1e6, voll: 1e6, v: 0, s: 0, r: 18, t: 0, z: 0, hieb: 9, starr: 0, lang: 0, wund: 0, seit: 0 })); return s; };
  const lauf = (s, n) => { for (let i = 0; i < n; i++) N.schritt(s, { x: 0, y: 0 }); return s.nacht; };
  let s = bau('sturmkugel', 'wirbelsturm', [[150, 60], [150, -60]]); lauf(s, 100); assert.ok(Math.abs(s.nacht.gegner[0].y - s.nacht.gegner[1].y) < 80, 'zusammengezogen');
  s = bau('eisdorn', 'eislanze', [[80, 0], [200, 0], [300, 5]]); lauf(s, 45); assert.ok(s.nacht.gegner.every(e => e.leben < 1e6), 'durchbohrt alle'); assert.ok(s.nacht.gegner.some(e => e.starr > 0));
  s = bau('irrlicht', 'jagdlichter', [[260, 0]]); lauf(s, 60); assert.equal(s.nacht.lichter.length, Zb.WEGE.jagdlichter.werte(6).anzahl); assert.ok(s.nacht.gegner[0].leben < 1e6); s.nacht.gegner = []; lauf(s, 60); assert.ok(s.nacht.lichter.every(l => Math.hypot(l.x - s.nacht.x, l.y - s.nacht.y) < 70), 'zurück im Kreis');
  s = bau('sturmkugel', 'gewitterkrone', [[90, 0], [300, 0]]); lauf(s, 60); assert.ok(s.nacht.gegner[0].leben < 1e6); assert.equal(s.nacht.gegner[1].leben, 1e6);
});

test('Karten: nur Erlaubtes, Neu mischen zählt herunter, ausgereizter Baum gibt Gaben', () => {
  const s = mitZauber(6, { funken: 1 }); N.neu(s, 1); s.nacht.offen = 1; N.kartenLegen(s);
  for (let i = 0; i < 200; i++) { const r = s.nacht.karten; for (const id of s.nacht.wahl) assert.ok(Zb.ZAUBER[id] && H.lernbar(id, r), id); assert.equal(new Set(s.nacht.wahl).size, 3); N.kartenLegen(s); }
  assert.ok(N.mischen(s) && N.mischen(s)); assert.equal(N.mischen(s), false); assert.equal(N.waehlen(s, 9), false); assert.ok(N.waehlen(s, 1)); assert.equal(s.nacht.phase, 'lauf');
  const v = mitZauber(7, Object.fromEntries(Zb.LISTE.map(id => [id, 10]))); N.neu(v, 1); alles(v, Object.fromEntries(Zb.LISTE.map(id => [id, Zb.ZAUBER[id].wege[0]]))); for (const id of Ta.LISTE) v.nacht.talente[id] = Ta.HOECHST; N.werteNeu(v); v.nacht.offen = 1; v.nacht.leben = 1; N.kartenLegen(v);
  assert.deepEqual(v.nacht.wahl.slice().sort(), ['*gold', '*heilung', '*sog']); N.waehlen(v, v.nacht.wahl.indexOf('*heilung')); assert.equal(v.nacht.leben, v.nacht.W.leben);
});

test('Alle sechs Zauber stehen bereit: einer ist wach, die anderen weckt eine Karte mit Rang 1 und dem, was die Ausrüstung dazulegt', () => {
  const s = Stand.neu(6); s.profil.angelegt.ring1 = { nr: 1, basis: 'ring', guete: 1, stufe: 1, name: 'x', werte: [['r:irrlicht', 2], ['r:zuckblitz', 1], ['glutrang', 1]] };
  N.neu(s, 1, 'eisdorn'); const S = s.nacht; assert.deepEqual(S.W.raenge, { eisdorn: 1 }); assert.deepEqual(S.karten, { eisdorn: 1 }); assert.equal(s.profil.beginn, 'eisdorn'); assert.deepEqual(Zb.LISTE.filter(id => N.schlaeft(s, id)), Zb.LISTE.filter(id => id !== 'eisdorn'));
  const nimm = id => { S.offen = 1; S.phase = 'karten'; S.wahl = [id]; assert.ok(N.waehlen(s, 0)); };
  nimm('irrlicht'); assert.equal(S.W.raenge.irrlicht, 4); assert.equal(S.karten.irrlicht, 1); nimm('irrlicht'); assert.equal(S.W.raenge.irrlicht, 5); nimm('sturmkugel'); assert.equal(S.W.raenge.sturmkugel, 1);
  // Solange etwas schläft, weckt genau eine Karte, sobald es genug Waches zu verbessern gibt
  for (let i = 0; i < 300; i++) { S.offen = 1; N.kartenLegen(s); assert.equal(S.wahl.filter(id => Zb.ZAUBER[id] && N.schlaeft(s, id)).length, 1); }
  const vor = S.W.leben; nimm('leben'); assert.equal(S.W.leben, vor + 20); assert.deepEqual(s.profil.talente, {}, 'nur für diese Nacht');
  // Ohne gültige Wahl beginnt der Zauber vom letzten Mal, sonst der erste. Karten gelten nicht weiter
  s.nacht = null; N.neu(s, 2, 'quatsch'); assert.deepEqual(s.nacht.karten, { eisdorn: 1 }); assert.deepEqual(Object.keys(Stand.neu(1).nacht || N.neu(Stand.neu(1), 1).wach), ['funken']);
});

test('Truhen lassen nur Anführer zurück; sie öffnen sich bei Berührung, beim Sieg auch die übrigen', () => {
  const s = Stand.neu(6); N.neu(s, 1); const S = s.nacht, ruhe = { x: 0, y: 0 }, truhen = () => S.orte.filter(o => o.art === 'truhe');
  const e = (nr, elite) => ({ nr, art: 'gargoyle', x: 400, y: 0, ax: 400, ay: 0, leben: -1, voll: 1, v: 0, s: 0, r: 18, t: 0, z: 0, hieb: 9, starr: 0, lang: 0, wund: 0, seit: 0, elite });
  let schreine = 0; for (let i = 0; i < 30 * 110; i++) { if (S.phase === 'karten') N.waehlen(s, 0); else N.schritt(s, ruhe); S.leben = S.W.leben; assert.equal(truhen().length, 0, 'keine von selbst'); schreine = Math.max(schreine, S.orte.filter(o => o.art === 'schrein').length); } assert.equal(schreine, 1, 'Schreine schon');
  S.regie.naechste = 1e4; S.funde = []; S.gegner = [e(900)]; N.schritt(s, ruhe); assert.equal(truhen().length, 0, 'gewöhnlicher Gegner'); S.gegner = [e(901, 'zaeh')]; N.schritt(s, ruhe); assert.equal(truhen().length, 1); S.gegner = [];
  const o = truhen()[0], gold = S.gold, n = S.dinge.length; o.x = S.x; o.y = S.y; assert.ok(N.schritt(s, ruhe).some(x => x.a === 'truhe')); assert.equal(truhen().length, 0); for (let i = 0; i < 90; i++) N.schritt(s, ruhe); assert.ok(S.dinge.length > n && S.dinge.slice(n).some(d => d.guete >= 1)); assert.ok(S.gold > gold);
  const m = S.dinge.length; S.gegner = [e(902, 'zaeh'), Object.assign(e(903), { art: 'engel' })]; N.schritt(s, ruhe); assert.ok(S.ergebnis.sieg); assert.ok(S.dinge.length >= m + 2, 'Truhe und Endgegner');
});

test('Das erste Stück jeder Nacht fällt spätestens beim 40. Gegner', () => {
  assert.equal(N.ERSTES, 40);
  for (let i = 0; i < 40; i++) {
    const s = Stand.neu(i); N.neu(s, i); const S = s.nacht, da = () => S.dinge.length + S.funde.filter(f => f.art === 'ding').length; S.regie.naechste = S.regie.schrein = 1e4;
    for (let k = 0; k < N.ERSTES; k++) { S.gegner = [{ nr: 900 + k, art: 'daemon', x: 300, y: 0, ax: 300, ay: 0, leben: -1, voll: 1, v: 0, s: 0, r: 13, t: 0, z: 0, hieb: 9, starr: 0, lang: 0, wund: 0, seit: 0 }]; N.schritt(s, { x: 0, y: 0 }); }
    assert.equal(S.besiegt, 40); assert.ok(da() >= 1);
  }
});

test('Splitter: Jeder zweite Anführer hinterlässt einen, er entwickelt einen wachen Zauber nach Wahl', () => {
  const s = mitZauber(6, { frostring: 2, funken: 6, eisdorn: 3 }); N.neu(s, 1, 'frostring'); const S = s.nacht, ruhe = { x: 0, y: 0 }; S.regie.naechste = S.regie.schrein = 1e4;
  const da = () => S.funde.filter(f => f.art === 'splitter'), hol = (n = 1) => { for (let i = 0; i < n; i++) S.funde.push({ art: 'splitter', x: S.x, y: S.y, ax: S.x, ay: S.y, zu: 0 }); return N.schritt(s, ruhe).filter(e => e.a === 'splitterfund'); };
  // Aufstiegskarten entwickeln nichts mehr, auch nicht bei hohem Rang
  S.karten.frostring = 8; N.werteNeu(s); for (let i = 0; i < 60; i++) { S.offen = 1; N.kartenLegen(s); assert.ok(S.wahl.every(id => !Zb.WEGE[id] && id[0] !== '+')); assert.ok(!N.entwickelt(S)); } S.offen = 0; S.wahl = null; S.phase = 'lauf';
  const e = (nr, elite) => ({ nr, art: 'gargoyle', x: 400, y: 0, ax: 400, ay: 0, leben: -1, voll: 1, v: 0, s: 0, r: 18, t: 0, z: 0, hieb: 9, starr: 0, lang: 0, wund: 0, seit: 0, elite });
  for (let i = 1; i < 7; i++) { S.gegner = [e(900), e(901, 'zaeh')]; N.schritt(s, ruhe); assert.equal(da().length, i >> 1, 'nur jeder zweite Anführer'); }
  // Ohne freigeschalteten Weg gibt es nur eine Gabe
  { const ev = hol()[0]; assert.equal(ev.gabe, true); assert.equal(ev.offen, false); assert.equal(S.phase, 'lauf'); } for (const w of ['zunder', 'hagel', 'reifmantel']) s.profil.wege[w] = true; assert.equal(S.phase, 'lauf', 'erst aufheben'); S.funde = [];
  // Nur ein wacher Zauber mit einem offenen Weg
  assert.equal(hol()[0].gabe, false); assert.deepEqual(S.wahl, ['reifmantel']); assert.equal(S.phase, 'karten'); assert.ok(N.entwickelt(S)); assert.equal(N.mischen(s), false); assert.ok(N.waehlen(s, 0)); assert.deepEqual(S.wege, { frostring: 'reifmantel' }); assert.equal(S.phase, 'lauf'); assert.equal(S.splitter, 0); assert.ok(S.W.zauber.reifmantel && S.W.zauber.frostring);
  // Mehrere wache: erst der Zauber, dann der Weg, und zurück. Schlafende stehen nicht zur Wahl
  s.profil.wege.sternenfall = true; S.wach.funken = true; S.karten.funken = 6; N.werteNeu(s); hol(); assert.deepEqual(S.wahl, ['zunder', 'sternenfall'], 'ein Zauber übrig: gleich seine Wege'); assert.equal(N.zurueck(s), false); S.phase = 'lauf'; S.wahl = null; S.splitter = 0;
  S.wach.eisdorn = true; N.werteNeu(s); hol(); const karten = S.wahl.slice(); assert.deepEqual(karten, ['+funken', 'hagel']); assert.ok(N.waehlen(s, 0)); assert.deepEqual(S.wahl, ['zunder', 'sternenfall']); assert.equal(S.splitter, 1); const l = Stand.lesen(Stand.schreiben(s), 1).stand.nacht; assert.deepEqual(l.wahl, S.wahl); assert.deepEqual(l.zurueck, karten);
  assert.ok(N.zurueck(s)); assert.deepEqual(S.wahl, karten); assert.equal(N.zurueck(s), false); N.waehlen(s, 0); assert.ok(N.waehlen(s, 1)); assert.equal(S.wege.funken, 'sternenfall'); assert.equal(S.phase, 'lauf');
  const vor = S.W.zauber.sternenfall; S.offen = 1; S.phase = 'karten'; S.wahl = ['funken']; N.waehlen(s, 0); assert.notDeepEqual(S.W.zauber.sternenfall, vor, 'Ränge gelten weiter'); assert.deepEqual(Object.keys(s.profil.wege), ['zunder', 'hagel', 'reifmantel', 'sternenfall']);
  // Zwei auf einmal, aber nur noch ein Zauber: Der zweite heilt und bringt Gold. Aufstieg geht vor
  S.leben = 1; const g = S.gold; S.erf = 1e4; const ev = hol(2); assert.deepEqual(ev.map(x => x.gabe), [false, true]); assert.equal(S.gold, g + N.SPLITTERGOLD); assert.ok(S.leben > S.W.leben * 0.5); assert.ok(!N.entwickelt(S)); S.offen = 1; S.wahl = ['*gold']; N.waehlen(s, 0); assert.deepEqual(S.wahl, ['hagel'], 'danach der Splitter'); N.waehlen(s, 0); assert.equal(S.phase, 'lauf');
  assert.equal(hol()[0].gabe, true); assert.equal(S.phase, 'lauf');
  s.nacht = null; N.neu(s, 2); assert.deepEqual(s.nacht.wege, {}); assert.equal(s.nacht.splitter, 0);
});

// Eine ruhige Nacht kurz vor dem Augenblick, in dem die Fenster auftauchen
const vorFenstern = (seed, beginn) => { const s = Stand.neu(seed); N.neu(s, seed, beginn); const S = s.nacht; S.regie.naechste = S.regie.schrein = 1e4; S.regie.i = N.REGIE.length; S.zeit = 30 * 60 * N.FENSTER.ab - 2; return s; };
const steh = { x: 0, y: 0 }, fenster = S => S.orte.filter(o => o.art === 'fenster');

test('Zerbrochene Fenster: zwei je Nacht, weit draußen, in verschiedenen Richtungen, mit unbekannten Wegen aus zwei Elementen', () => {
  for (let i = 0; i < 60; i++) {
    const s = vorFenstern(i), S = s.nacht; for (const w of Zb.WEGLISTE.slice(0, i % 13)) s.profil.wege[w] = true; const offen = 12 - i % 13;
    N.schritt(s, steh); assert.equal(fenster(S).length, 0); N.schritt(s, steh); const [a, b] = fenster(S); assert.equal(fenster(S).length, 2);
    for (const o of [a, b]) { const d = Math.hypot(o.x - S.x, o.y - S.y); assert.ok(d >= N.FENSTER.von - 1 && d <= N.FENSTER.bis + 1); }
    assert.ok((a.x - S.x) * (b.x - S.x) + (a.y - S.y) * (b.y - S.y) < 0, 'nicht in dieselbe Richtung'); const da = [a, b].filter(o => o.birgt);
    assert.equal(da.length, Math.min(2, offen)); assert.ok(da.every(o => !s.profil.wege[o.birgt])); if (offen > 4) assert.notEqual(Zb.WEGE[a.birgt].ast, Zb.WEGE[b.birgt].ast); if (offen > 1) assert.notEqual(a.birgt, b.birgt);
    S.gegner = []; for (let k = 0; k < 300; k++) N.schritt(s, steh); assert.equal(fenster(S).length, 2, 'nur einmal je Nacht, und sie bleiben stehen'); S.x += 9000; N.schritt(s, steh); assert.equal(fenster(S).length, 2);
  }
});

test('Der Wächter erwacht in der Nähe, gibt weit weg auf und behält seine Wunden. Der zweite ist stärker', () => {
  const s = vorFenstern(3), S = s.nacht; N.schritt(s, steh); N.schritt(s, steh); const [a, b] = fenster(S), hin = (o, d) => { S.x = o.x + d; S.y = o.y; S.leben = S.W.leben; return N.schritt(s, steh); }, wache = () => S.gegner.filter(e => e.waechter);
  hin(a, N.FENSTER.weck + 5); assert.equal(wache().length, 0); assert.ok(hin(a, N.FENSTER.weck - 5).some(e => e.a === 'waechter')); assert.equal(wache().length, 1); const erster = wache()[0].voll;
  { const e = wache()[0], x = e.x; hin(a, N.FENSTER.los - 50); assert.ok(Math.abs(e.x - x) < 20, 'er springt nicht hinterher'); }
  hin(a, N.FENSTER.weck - 5); assert.equal(wache().length, 1); wache()[0].leben = erster * 0.4; hin(a, N.FENSTER.los + 50); assert.equal(wache().length, 0); assert.deepEqual(s.profil.wege, {}); assert.equal(S.besiegt, 0);
  { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.deepEqual(r.stand.nacht.orte, S.orte); }
  hin(a, 300); const e = wache()[0]; assert.ok(Math.abs(e.leben / e.voll - 0.4) < 0.05); e.leben = 0; hin(a, 300); assert.ok(a.ganz); assert.equal(S.anfuehrer, 0, 'zählt nicht als Anführer'); assert.equal(S.orte.filter(o => o.art === 'truhe').length, 0);
  S.phase = 'lauf'; S.offen = 0; S.wahl = null; hin(a, 200); assert.equal(wache().length, 0, 'ein ganzes Fenster braucht keinen Wächter'); hin(b, 300); assert.ok(wache()[0].voll > erster * 2);
});

test('Fenster geschafft: Der Weg gehört ihr für immer, der Zauber erwacht und entwickelt sich sofort', () => {
  const brich = (s, birgt) => { const S = s.nacht; S.phase = 'lauf'; S.offen = S.erf = 0; S.wahl = null; S.funde = []; S.orte = [{ art: 'fenster', x: S.x + 300, y: S.y, segen: '', birgt, waechter: 0, rest: 1, ganz: false }]; N.schritt(s, steh); S.gegner.find(e => e.waechter).leben = 0; return N.schritt(s, steh).find(e => e.a === 'fenster'); };
  const s = vorFenstern(5, 'funken'), S = s.nacht;
  assert.deepEqual((({ weg, geweckt, entwickelt }) => [weg, geweckt, entwickelt])(brich(s, 'hagel')), ['hagel', true, true]); assert.ok(S.wach.eisdorn && S.karten.eisdorn === 1 && S.W.zauber.hagel); assert.equal(S.wege.eisdorn, 'hagel');
  assert.equal(brich(s, 'zunder').geweckt, false); assert.equal(S.wege.funken, 'zunder'); assert.equal(S.karten.funken, 1);
  // Schon entwickelt: Der gewählte Weg bleibt, dafür liegt ein Splitter da
  assert.equal(brich(s, 'sternenfall').entwickelt, false); assert.equal(S.wege.funken, 'zunder'); assert.ok(S.funde.some(f => f.art === 'splitter')); assert.deepEqual(S.entdeckt, ['hagel', 'zunder', 'sternenfall']);
  // Alle bekannt: meisterliche Beute
  assert.equal(brich(s, '').weg, ''); assert.ok(S.funde.some(f => f.art === 'ding' && f.ding.guete >= 2)); assert.equal(S.entdeckt.length, 3);
  S.gold = 0; N.aufgeben(s); assert.deepEqual(Object.keys(s.profil.wege), ['hagel', 'zunder', 'sternenfall'], 'bleibt auch nach einer verlorenen Nacht'); s.nacht = null; N.neu(s, 2); assert.deepEqual(s.nacht.wege, {}); assert.deepEqual(s.nacht.entdeckt, []);
});

test('Nach einer richtigen Nacht hat die Händlerin neue Ware, nach einer abgebrochenen nicht', () => {
  const s = mitZauber(8, { funken: 5 }); s.profil.ware = 0; N.neu(s, 1); N.aufgeben(s); assert.equal(s.profil.ware, 0); s.nacht = null; N.neu(s, 1); s.nacht.zeit = 30 * 61; N.aufgeben(s); assert.equal(s.profil.ware, H.WARE);
});

test('Sieg gibt den nächsten Grad frei, Niederlage halbiert das Gold', () => {
  const s = mitZauber(8, { funken: 5 }); N.neu(s, 1); s.nacht.gold = 100; N.aufgeben(s); assert.equal(s.profil.gold, 50); assert.equal(s.profil.freierGrad, 0);
  s.nacht = null; N.neu(s, 2); s.nacht.zeit = 30 * 600 - 1; s.nacht.regie.i = N.REGIE.length - 1; N.schritt(s, { x: 0, y: 0 });
  const k = s.nacht.gegner.find(e => e.nr === s.nacht.endgegner); assert.equal(k.art, 'engel'); k.leben = 0; N.schritt(s, { x: 0, y: 0 });
  assert.equal(s.nacht.phase, 'ende'); assert.ok(s.nacht.ergebnis.sieg && s.nacht.ergebnis.neuerGrad); assert.equal(s.profil.freierGrad, 1); assert.ok(s.nacht.dinge.some(d => d.guete >= 2));
});

test('Volles Tempo vom ersten Schritt an, gleich wie weit der Finger zieht', () => {
  const weit = e => { const s = mitZauber(3, { funken: 1 }); N.neu(s, 1); const S = s.nacht, x = S.x, y = S.y; N.schritt(s, e); return Math.hypot(S.x - x, S.y - y); };
  const voll = weit({ x: 1, y: 0 }); assert.ok(Math.abs(voll - N.LAUF / 30) < 1e-9);
  for (const e of [{ x: 0.2, y: 0 }, { x: -0.5, y: 0.1 }, { x: 0.7, y: 0.7 }, { x: 3, y: -4 }]) assert.ok(Math.abs(weit(e) - voll) < 1e-9, JSON.stringify(e));
  assert.equal(weit({ x: 0, y: 0 }), 0);
});

// Eine stille Nacht mit Gegnern, die die Zauberin schon berühren
const umringt = (n, mehr) => { const s = mitZauber(3, { funken: 1 }); N.neu(s, 1); const S = s.nacht; Object.assign(S.regie, { naechste: 1e4, schrein: 1e4, i: 99, fenster: 1 }); S.takt.funken = 1e4; S.leben = S.W.leben = 1000; S.W.regen = 0; Object.assign(S.W, mehr);
  S.gegner = Array.from({ length: n }, (_, i) => ({ nr: 900 + i, art: 'daemon', x: Math.cos(i) * 20, y: Math.sin(i) * 20, ax: 0, ay: 0, leben: 1e5, voll: 1e5, v: 50, s: 10, r: 13, t: 0, z: 0, hieb: 0, starr: 0, lang: 0, wund: 0, seit: 0 })); return s; };

test('Schonfrist: Nach einem Treffer verletzt sie eine Viertelsekunde lang nichts, auch kein Schwarm', () => {
  assert.equal(N.SCHONFRIST, 0.24); const ruhe = { x: 0, y: 0 }, s = umringt(12), S = s.nacht, wann = [];
  for (let t = 0; t < 60; t++) { const vor = S.leben; N.schritt(s, ruhe); if (S.leben < vor) { assert.equal(Math.round(vor - S.leben), 10, 'nur ein Treffer auf einmal'); wann.push(t); } }
  assert.equal(wann[0], 0); for (let i = 1; i < wann.length; i++) assert.ok((wann[i] - wann[i - 1]) * N.DT >= N.SCHONFRIST - 1e-9, wann.join()); assert.ok(wann.length >= 7, 'danach geht es weiter: ' + wann.length);
  // Ein einzelner Gegner trifft so oft wie eh und je, und Dornen prallen in der Schonfrist ab
  const e = umringt(1), L = e.nacht; let n = 0; for (let t = 0; t < 60; t++) { const vor = L.leben; N.schritt(e, ruhe); if (L.leben < vor) n++; } assert.equal(n, 3);
  const d = umringt(1), D = d.nacht; N.schritt(d, ruhe); const vor = D.leben; D.feind.push({ x: D.x, y: D.y, ax: 0, ay: 0, vx: 0, vy: 0, s: 50, rest: 1, von: 'succubus::dorn' }); N.schritt(d, ruhe); assert.equal(D.leben, vor); assert.equal(D.feind.length, 0);
});

test('Von mehreren trifft der Stärkste, und Sprung und Ansturm haben mehr Wucht', () => {
  const treffer = (mach) => { const s = umringt(6), S = s.nacht; mach(S.gegner); const vor = S.leben; N.schritt(s, { x: 0, y: 0 }); return Math.round(vor - S.leben); };
  assert.equal(treffer(() => {}), 10); assert.equal(treffer(l => { l[4].s = 37; }), 37, 'ein Kleiner schützt nicht vor einem Großen');
  const v = z => treffer(l => { Object.assign(l[2], { art: 'vampir', z, w: Math.atan2(-l[2].y, -l[2].x) }); }); assert.equal(v(0), 10); assert.equal(v(2), Math.round(10 * N.ARTEN.vampir.wucht));
  for (const a of ['daemon', 'fledermaus']) assert.ok(N.ARTEN[a].s * 2 < N.ARTEN.gargoyle.s, 'Die Kleinen bleiben mild');
});

test('Die Nacht zählt mit, welcher Gegner wie viel Schaden gemacht hat und wer zuletzt traf', () => {
  const s = umringt(1), S = s.nacht, still = { x: 0, y: 0 }, weiter = () => { S.schon = 0; S.gegner[0].hieb = 0; S.gegner[0].x = S.x + 5; S.gegner[0].y = S.y; const vor = S.leben; N.schritt(s, still); return vor - S.leben; };
  let summe = weiter(); summe += weiter(); assert.deepEqual(Object.keys(S.erlitten), ['daemon::nah']); assert.equal(S.erlitten['daemon::nah'].n, 2);
  Object.assign(S.gegner[0], { art: 'vampir', z: 2, w: 0 }); summe += weiter(); assert.equal(S.letzter, 'vampir::wucht');
  Object.assign(S.gegner[0], { art: 'gargoyle', z: 0, elite: 'flink', tt: 0 }); summe += weiter(); S.gegner[0].waechter = true; summe += weiter();
  S.gegner = []; S.schon = 0; S.feind.push({ x: S.x, y: S.y, ax: 0, ay: 0, vx: 0, vy: 0, s: 50, rest: 1, von: 'succubus::dorn' }); const vor = S.leben; N.schritt(s, still); summe += vor - S.leben;
  assert.deepEqual(Object.keys(S.erlitten), ['daemon::nah', 'vampir::wucht', 'gargoyle:anfuehrer:nah', 'gargoyle:waechter:nah', 'succubus::dorn']); assert.equal(S.letzter, 'succubus::dorn');
  assert.ok(Math.abs(Object.values(S.erlitten).reduce((a, l) => a + l.summe, 0) - summe) < 1e-6, 'zusammen genau das verlorene Leben'); for (const l of Object.values(S.erlitten)) assert.ok(l.max > 0 && l.max <= l.summe + 1e-9);
  for (const q of ['toString::nah', 'daemon:x:nah', 'daemon::x', 'daemon', 'daemon::nah:x', '', null]) assert.equal(N.quelleLesen(q), null);
});

test('Schutzschleier verlängert die Schonfrist, Freie Wahl gibt mehr Neumischen, Goldene Hand mehr Gold', () => {
  const s = umringt(12, { schonfrist: 0.25 }), S = s.nacht, wann = []; for (let t = 0; t < 60; t++) { const vor = S.leben; N.schritt(s, { x: 0, y: 0 }); if (S.leben < vor) wann.push(t); }
  assert.ok(wann.length >= 3 && wann.length <= 5, wann.join()); for (let i = 1; i < wann.length; i++) assert.ok((wann[i] - wann[i - 1]) * N.DT >= N.SCHONFRIST + 0.25 - 1e-9);
  const nacht = talente => { const x = Stand.neu(3); x.profil.talente = talente; N.neu(x, 1); return x; };
  assert.equal(nacht({}).nacht.mischen, N.MISCHEN); const m = nacht({ mischen: 3 }); assert.equal(m.nacht.mischen, N.MISCHEN + 3); m.nacht.offen = 1; N.kartenLegen(m); for (let i = 0; i < N.MISCHEN + 3; i++) assert.ok(N.mischen(m)); assert.equal(N.mischen(m), false);
  const sieg = talente => { const x = nacht(talente), X = x.nacht; X.funde = [{ art: 'gold', x: X.x, y: X.y, n: 100 }]; N.schritt(x, { x: 0, y: 0 }); return X.gold; };
  assert.equal(sieg({}), 100); assert.equal(sieg({ gold: 5 }), 150);
});

test('Wiederkehr: einmal je Nacht aufstehen, mit halbem oder ganzem Leben, und danach noch durch das Stundenglas', () => {
  for (const [r, teil] of [[1, 0.5], [2, 1]]) {
    const s = Stand.neu(9); s.profil.talente = { wiederkehr: r }; s.profil.angelegt.amulett = G.Beute.erzeugen(s.profil, 20, 0, { einzel: 'ahninnenglas' }); N.neu(s, 1); const S = s.nacht, still = { x: 0, y: 0 };
    S.leben = -5; const ev = N.schritt(s, still); assert.ok(ev.some(e => e.a === 'zweites' && e.talent)); assert.equal(S.leben, S.W.leben * teil); assert.ok(S.schon > 1); assert.ok(S.wiederkehr && !S.zweites);
    const g = Stand.lesen(Stand.schreiben(s), 1).stand; assert.equal(g.nacht.wiederkehr, true, 'auch nach dem Laden nur einmal');
    S.leben = -5; N.schritt(s, still); assert.equal(S.leben, S.W.leben * 0.5); assert.ok(S.zweites); S.leben = -5; N.schritt(s, still); assert.equal(S.phase, 'ende'); assert.equal(S.ergebnis.sieg, false);
  }
});

test('Karten geben nur Zauber. Später freigegebene Talente liegen höchstens einmal je Auswahl dabei', () => {
  const s = Stand.neu(5); N.neu(s, 2); const S = s.nacht, zaehlen = () => { const da = new Set(); S.offen = 1; for (let i = 0; i < 400; i++) { N.kartenLegen(s); assert.ok(S.wahl.filter(id => Ta.TALENTE[id]).length <= 1); S.wahl.forEach(id => da.add(id)); } return da; };
  assert.deepEqual(Ta.ALS_KARTE, []); assert.deepEqual([...zaehlen()].sort(), Zb.LISTE.slice().sort());
  S.wahl = ['leben', 'funken', 'eisdorn']; assert.equal(Stand.lesen(Stand.schreiben(s), 1).stand.nacht, null);
  try { Ta.ALS_KARTE.push('leben', 'flug'); const da = zaehlen(); for (const id of Ta.LISTE) assert.equal(da.has(id), Ta.ALS_KARTE.includes(id), id); S.wahl = ['leben', 'funken', 'eisdorn']; assert.ok(Stand.lesen(Stand.schreiben(s), 1).stand.nacht); } finally { Ta.ALS_KARTE.length = 0; }
});

test('Fluch: Gegner machen je Rang 5 % mehr Schaden, laufen schneller und sind mehr, Anführer aber nicht. Dafür gibt es mehr Gold', () => {
  const nacht = r => { const s = Stand.neu(3); s.profil.talente = { fluch: r }; N.neu(s, 7); return s; };
  // Mitten in der Nacht: gleicher Zufall, also genau dieselben Gegner, nur stärker
  const erster = r => { const s = nacht(r); s.nacht.zeit = 5 * 60 * N.SCHRITTE; Object.assign(s.nacht.regie, { i: 99, naechste: 0 }); N.schritt(s, { x: 0, y: 0 }); return s.nacht.gegner; };
  const a = erster(0), b = erster(2); assert.ok(b.length > a.length); assert.equal(b.length, Math.ceil((3.2 + 5 * 1.75) * 1.1));
  assert.equal(a[0].art, b[0].art); assert.ok(Math.abs(b[0].s / a[0].s - 1.1) < 1e-9); assert.ok(Math.abs(b[0].v / a[0].v - 1.1) < 1e-9); assert.equal(a[0].voll, b[0].voll, 'nicht zäher');
  const menge = r => { const s = nacht(r), S = s.nacht, still = { x: 0, y: 0 }; S.regie.i = 99; S.W.leben = S.leben = 1e9; let summe = 0; for (let i = 0; i < 30 * 60; i++) { S.zeit = 6 * 60 * N.SCHRITTE; S.takt.funken = 9; S.leben = 1e9; if (S.phase !== 'lauf') break; N.schritt(s, still); summe = S.gegner.length; } return summe; };
  const ohne = menge(0), mit = menge(2); assert.ok(mit / ohne > 1.05 && mit / ohne < 1.15, ohne + ' → ' + mit);
  const anf = r => { const s = nacht(r), S = s.nacht; S.zeit = 2 * 60 * N.SCHRITTE; S.regie.i = 1; S.regie.naechste = 99; N.schritt(s, { x: 0, y: 0 }); return S.gegner.length; }; assert.equal(anf(0), 1); assert.equal(anf(2), 1);
  const gold = r => { const s = nacht(r), S = s.nacht; S.funde = [{ art: 'gold', x: S.x, y: S.y, n: 100 }]; N.schritt(s, { x: 0, y: 0 }); return S.gold; }; assert.deepEqual([0, 1, 2].map(gold), [100, 115, 130]);
  assert.deepEqual([0, 1, 2].map(r => Math.round(nacht(r).nacht.W.fund * 100)), [0, 15, 30]); assert.equal(Ta.TALENTE.fluch.hoechst, 2);
});

test('Vergeltung trifft alle, die sie beim Treffer berühren, sonst niemanden', () => {
  const ohne = umringt(3); N.schritt(ohne, { x: 0, y: 0 }); assert.ok(ohne.nacht.gegner.every(e => e.leben === 1e5));
  const s = umringt(3, { vergeltung: 2, krit: 0 }), S = s.nacht; S.gegner.push(Object.assign({}, S.gegner[0], { nr: 950, x: 200, y: 0, v: 0 })); N.schritt(s, { x: 0, y: 0 });
  assert.deepEqual(S.gegner.map(e => Math.round(1e5 - e.leben)), [20, 20, 20, 0]); assert.equal(Math.round(S.schadenNach.dornen), 60);
});

test('Ränge zeigen sich im Kampf: Funken durchschlagen, eine zweite Sturmkugel fliegt in die Gegenrichtung', () => {
  const wurf = (id, r, ziele) => { const s = Stand.neu(4); N.neu(s, 1, id); const S = s.nacht; S.karten[id] = r; N.werteNeu(s); Object.assign(S.regie, { naechste: 1e4, schrein: 1e4, i: 99, fenster: 1 }); S.gegner = ziele.map(([x, y], i) => ({ nr: 900 + i, art: 'gargoyle', x, y, ax: x, ay: y, leben: 1e6, voll: 1e6, v: 0, s: 0, r: 18, t: 0, z: 0, hieb: 9, starr: 0, lang: 0, wund: 0, seit: 0 })); while (!S.schuss.length) N.schritt(s, { x: 0, y: 0 }); return s; };
  const f = wurf('funken', 7, [[120, 0]]); assert.equal(f.nacht.schuss.length, Zb.ZAUBER.funken.werte(7).anzahl); assert.ok(f.nacht.schuss.every(p => p.durch === 2));
  const [a, b, c] = wurf('sturmkugel', 9, [[200, 0]]).nacht.schuss; assert.ok(a && b && !c); assert.ok(Math.abs(a.vx + b.vx) < 1e-6 && a.vx > 0);
});

test('Dornen treffen nur in der Mitte der Zauberin, in alle Richtungen gleich weit', () => {
  const trifft = (x, y) => { const s = mitZauber(3, { funken: 1 }); N.neu(s, 1); const S = s.nacht, vor = S.leben; S.feind.push({ x: S.x + x, y: S.y + y, ax: 0, ay: 0, vx: 0, vy: 0, s: 5, rest: 1, von: 'succubus::dorn' }); N.schritt(s, { x: 0, y: 0 }); return S.leben < vor; };
  assert.ok(trifft(0, 0)); for (let i = 0; i < 16; i++) { const c = Math.cos(i / 16 * 6.283), d = Math.sin(i / 16 * 6.283); assert.ok(trifft(c * 14.5, d * 14.5)); assert.ok(!trifft(c * 15.5, d * 15.5)); }
});

test('Geschosse bleiben sparsam: wenige zugleich, nie ohne Ankündigung', () => {
  let bilder = 0, summe = 0, schuesse = 0;
  for (let b = 0; b < 6; b++) {
    const s = Stand.neu(b * 31 + 5); G.KI.spieler.lager(s, ['glut', 'frost', 'sturm'][b % 3]); N.neu(s, b * 77 + 1); const S = s.nacht, bereit = new Map();
    for (let i = 0; i < 30 * 60 * 11 && S.phase !== 'ende'; i++) {
      if (S.phase === 'karten') { N.waehlen(s, 0); continue; }
      for (const e of S.gegner) if (e.art === 'succubus') bereit.set(e.nr, e.z === 1 ? (bereit.get(e.nr) || 0) + 1 : 0);
      const spuckt = S.gegner.filter(e => e.art === 'succubus' && e.z === 1).map(e => e.nr); N.schritt(s, G.KI.spieler.bewegung(S)); S.leben = S.W.leben;
      for (const e of S.gegner) if (spuckt.includes(e.nr) && e.z === 0) { schuesse++; assert.ok(bereit.get(e.nr) >= 15, 'vor dem Spucken mindestens eine halbe Sekunde aufgebläht'); }
      assert.ok(S.feind.length <= 24); if (!S.endgegner) { bilder++; summe += S.feind.length; assert.ok(S.gegner.filter(e => e.art === 'succubus').length <= 3); }
    }
  }
  assert.ok(schuesse > 20, 'es wird noch geschossen: ' + schuesse); assert.ok(summe / bilder < 2.5, 'im Schnitt zugleich: ' + summe / bilder);
});

test('Gegner tauchen außerhalb des sichtbaren Feldes auf', () => {
  // Sicht auf dem iPhone 13 Pro Max, die Zauberin steht bei 52 % der Höhe
  const b = N.BREITE / 2, hoch = N.BREITE * 926 / 428, oben = hoch * 0.52, unten = hoch * 0.48; assert.ok(Math.abs(N.SICHT_X - b) < 15 && N.SICHT_Y > unten - 20 && N.SICHT_Y < oben);
  const s = mitZauber(4, { funken: 1 }); N.neu(s, 5); const S = s.nacht; let n = 0;
  for (let i = 0; i < 30 * 68; i++) {   // bis kurz vor den ersten Schwarm
    if (S.phase === 'karten') { N.waehlen(s, 0); continue; } const alt = S.nr, ax = S.x, ay = S.y; N.schritt(s, { x: 0, y: 0 }); S.leben = S.W.leben;
    for (const e of S.gegner) if (e.seit === S.zeit && e.nr >= alt) { n++; assert.ok(Math.abs(e.x - S.x) > b || e.y - S.y < -oben || e.y - S.y > unten, `sichtbar aufgetaucht: ${e.x - S.x}, ${e.y - S.y}`); }
  }
  assert.ok(n > 30, 'aufgetaucht: ' + n);
});

test('Stundenglas rettet genau einmal', () => {
  const s = mitZauber(9, { funken: 1 }); s.profil.angelegt.amulett = G.Beute.erzeugen(s.profil, 20, 0, { einzel: 'ahninnenglas' }); N.neu(s, 1);
  s.nacht.leben = -5; N.schritt(s, { x: 0, y: 0 }); assert.equal(s.nacht.phase, 'lauf'); assert.ok(s.nacht.leben > 0); s.nacht.leben = -5; N.schritt(s, { x: 0, y: 0 }); assert.equal(s.nacht.phase, 'ende');
});
