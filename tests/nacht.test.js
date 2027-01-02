// Regeln der Nacht: Ablauf, Karten, Truhen, Fenster, Treffer, Ende
const test = require('node:test'), assert = require('node:assert/strict');
const { G, zufallslauf, anfaenger, allesOffen } = require('./hilfe');
const { Nacht: N, Stand, Heldin: H, Zauber: Zb } = G;
const still = { x: 0, y: 0 };
// Hier geht es um die Regeln in der Nacht, darum ist alles offen. Was der Fortschritt verschließt, prüft fortschritt.test.js
const nacht = (seed, beginn, mehr) => { const s = allesOffen(seed); if (mehr) Object.assign(s.profil, mehr); N.neu(s, seed, beginn); return s; };
// Eine Nacht, in der von selbst nichts geschieht
const stille = (seed, beginn, mehr) => { const s = nacht(seed, beginn, mehr); Object.assign(s.nacht.regie, { naechste: 1e4, schrein: 1e4, i: 99 }); for (const id of Zb.LISTE) s.nacht.takt[id] = 1e4; return s; };
const setzen = (s, was) => { Object.assign(s.nacht, was); N.werteNeu(s); return s.nacht; };
// Ein Gegner, der stehen bleibt. tot: stirbt im nächsten Schritt
const stell = (S, art, x, y, eigenart, mehr) => Object.assign(N.gegnerNeu(S, art, x, y, eigenart), { v: 0 }, mehr), tot = { leben: -1 };
const truhen = S => S.orte.filter(o => o.art === 'truhe');
// Ein Fenster, dessen Wächter schon besiegt ist, und eine Nacht, in der gerade eines aufgeleuchtet ist
const offenesFenster = () => ({ art: 'fenster', x: 200, y: 0, segen: '', nr: 0, element: 'eis', birgt: '', waechter: 0, ganz: true });
const reif = (...ids) => ({ raenge: Object.fromEntries(ids.map(id => [id, Zb.REIF])), linse: Object.fromEntries(ids.map(id => [id, 'bannlinse'])) });
const mitFenster = (seed, ...ids) => { const s = stille(seed, 'feuerball'), S = setzen(s, Object.assign(reif(...(ids.length ? ids : ['feuerball'])), { zeit: 5 * 1800 })); N.schritt(s, still); return [s, S, S.orte.find(o => o.art === 'fenster')]; };

test('Dieselbe Nacht läuft zweimal gleich, auch mit Speichern und Laden mittendrin', () => {
  const baue = [{ raenge: { feuerball: 3, eispanzer: 10, kettenblitz: 8, geisterklinge: 10 }, evo: { eispanzer: 'eisfestung', geisterklinge: 'klingensturm' }, linse: { geisterklinge: 'bannlinse', kettenblitz: 'glutlinse' } },
    { raenge: { flutwelle: 10, sonnenuhr: 10, gewitterwolke: 10, feuerball: 10, mondsichel: 10 }, evo: { flutwelle: 'sturmflut', sonnenuhr: 'prisma', gewitterwolke: 'polarlicht', feuerball: 'phoenixschwarm', mondsichel: 'mondsplitter' }, linse: { sonnenuhr: 'bannlinse', feuerball: 'strudellinse', flutwelle: 'seelenlinse', mondsichel: 'vergeltungslinse' }, anfuehrer: 2, grad: 1 }];
  baue.forEach((bau, n) => {
    const lauf = speichern => {
      let s = nacht(3 + n, Object.keys(bau.raenge)[0]); setzen(s, JSON.parse(JSON.stringify(bau))); const weg = zufallslauf(4);
      for (let i = 0; i < 30 * 150 && s.nacht.phase !== 'ende'; i++) {
        if (i === 60) N.sargStellen(s.nacht, []);
        if (s.nacht.phase === 'karten') N.waehlen(s, 0); else N.schritt(s, weg());
        if (speichern && i % 700 === 350) { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); s = r.stand; }
      }
      return JSON.parse(Stand.schreiben(s));
    };
    assert.deepEqual(lauf(true), lauf(false));
  });
});

test('Beginn: genau ein Zauber ist wach, der gewählte, sonst der vom letzten Mal, sonst der erste', () => {
  const s = allesOffen(6), S = N.neu(s, 1, 'weihwasser'); assert.deepEqual(S.raenge, { weihwasser: 1 }); assert.deepEqual(Object.keys(S.W.zauber), ['weihwasser']); assert.equal(s.profil.beginn, 'weihwasser');
  s.nacht = null; assert.deepEqual(N.neu(s, 2, 'quatsch').raenge, { weihwasser: 1 }); assert.deepEqual(N.neu(Stand.neu(1), 1).raenge, { [Zb.LISTE[0]]: 1 });
});

test('Aufstieg: drei verschiedene Karten. Solange Platz ist, weckt mindestens eine, und eine stärkt einen der beiden stärksten Zauber', () => {
  const s = stille(6, 'feuerball'), S = s.nacht, legen = () => { S.offen = 1; N.aufstiegLegen(s); return S.wahl.slice(); };
  for (let i = 0; i < 300; i++) { const w = legen(); assert.equal(new Set(w).size, 3); assert.ok(w.every(id => Zb.ZAUBER[id])); assert.ok(w.some(id => !S.raenge[id])); assert.ok(w.includes('feuerball'), 'und eine gibt einen Rang'); }
  const nimm = id => { S.offen = 1; S.phase = 'karten'; S.aus = 'aufstieg'; S.wahl = [id]; assert.ok(N.waehlen(s, 0)); };
  nimm('frostwelle'); nimm('kettenblitz'); nimm('weihwasser'); nimm('weihwasser'); assert.deepEqual(S.raenge, { feuerball: 1, frostwelle: 1, kettenblitz: 1, weihwasser: 2 }); assert.equal(N.platzFrei(S), false);
  for (let i = 0; i < 300; i++) assert.ok(legen().every(id => S.raenge[id]), 'kein fünfter Zauber');
  setzen(s, { raenge: { feuerball: 1, frostwelle: 1, kettenblitz: 3, weihwasser: 2 } }); for (let i = 0; i < 100; i++) assert.ok(legen().some(id => ['kettenblitz', 'weihwasser'].includes(id)), 'man kann auf einen hinarbeiten');
  // Ausgereizt: Bei Stufe 8 ist Schluss, Gaben füllen auf
  setzen(s, { raenge: { feuerball: 8, frostwelle: 8, kettenblitz: 8, weihwasser: 7 } }); assert.equal(legen().filter(id => id[0] === '*').length, 2); setzen(s, { raenge: { feuerball: 8, frostwelle: 8, kettenblitz: 8, weihwasser: 8 } }); assert.deepEqual(legen().sort(), ['*gold', '*heilung', '*sog']);
  S.leben = 1; assert.ok(N.waehlen(s, S.wahl.indexOf('*heilung'))); assert.equal(S.leben, S.W.leben); assert.equal(S.phase, 'lauf');
  setzen(s, { evo: { weihwasser: 'gral' }, raenge: { feuerball: 7, frostwelle: 5, kettenblitz: 8, weihwasser: 10 } }); for (let i = 0; i < 50; i++) assert.deepEqual(legen().filter(id => id[0] !== '*').sort(), ['feuerball', 'frostwelle'], 'eine Evolution hat keine Stufen');
});

test('Nachglühen: Hebt eine Karte einen Zauber auf die letzte Stufe, glühen die anderen und bringen zwei Stufen', () => {
  const s = stille(6, 'feuerball'), S = s.nacht, vor = Zb.REIF - 1, liegt = (wahl, aus = 'aufstieg') => { Object.assign(S, { offen: 1, truhen: 1, phase: 'karten', aus, wahl }); return N.gluehende(S).map(i => wahl[i]); }, nimm = id => { assert.ok(N.waehlen(s, S.wahl.indexOf(id))); S.phase = 'lauf'; return S.raenge[id]; };
  const wach = r => setzen(s, { raenge: Object.assign({ feuerball: vor, frostwelle: 4, kettenblitz: 2, weihwasser: 5 }, r) });
  wach(); assert.deepEqual(liegt(['frostwelle', 'kettenblitz', 'weihwasser']), [], 'ohne eine solche Karte glüht nichts'); assert.equal(N.vorschau(s, 'frostwelle').rang, 5);
  assert.deepEqual(liegt(['frostwelle', 'feuerball', 'kettenblitz', 'weihwasser']), ['frostwelle', 'kettenblitz', 'weihwasser']); assert.equal(N.vorschau(s, 'frostwelle').rang, 6, 'die Karte zeigt es vorher'); assert.equal(N.vorschau(s, 'feuerball').rang, Zb.REIF);
  assert.equal(nimm('kettenblitz'), 4); assert.equal(S.raenge.feuerball, vor, 'die andere wartet weiter'); liegt(['feuerball', 'weihwasser']); assert.equal(nimm('weihwasser'), vor, 'nie weiter als bis vor die letzte Stufe'); liegt(['feuerball', 'frostwelle']); assert.equal(nimm('feuerball'), Zb.REIF); assert.equal(S.raenge.frostwelle, 4, 'was liegen bleibt, ändert sich nicht');
  assert.deepEqual(liegt(['frostwelle', 'kettenblitz']), [], 'danach ist es vorbei'); wach({ frostwelle: vor }); assert.deepEqual(liegt(['feuerball', 'frostwelle', 'kettenblitz']), ['kettenblitz'], 'wer selbst so weit ist, glüht nicht'); assert.deepEqual(liegt(['feuerball', '*gold', '*sog']), [], 'Gaben glühen nie'); assert.deepEqual(liegt(['bannlinse:feuerball', 'glutlinse:kettenblitz'], 'truhe'), [], 'Linsen auch nicht');
  wach({ frostwelle: vor - 1, kettenblitz: vor - 2 }); assert.deepEqual(liegt(['feuerball', 'frostwelle', 'kettenblitz']), ['kettenblitz'], 'auf Stufe 6 glüht er nicht mehr, sonst spränge er selbst auf 8');
  // Dann liegt alles da, was noch steigen kann, und solange ein Platz frei ist, ein schlafender Zauber. Er erwacht eine Stufe höher
  const legen = () => { S.offen = 1; N.aufstiegLegen(s); return S.wahl.slice().sort(); }, alle = Object.keys(S.raenge).sort(); wach(); for (let i = 0; i < 60; i++) { const l = legen(); if (l.includes('feuerball')) assert.deepEqual(l, alle); else assert.equal(l.length, 3); }
  wach({ frostwelle: vor }); S.raenge.kettenblitz = Zb.REIF; for (let i = 0; i < 20; i++) assert.deepEqual(legen(), ['feuerball', 'frostwelle', 'weihwasser']);
  setzen(s, { raenge: { feuerball: vor, frostwelle: 3, weihwasser: 1 } }); let neue = 0; for (let i = 0; i < 60; i++) { const l = legen(); if (!l.includes('feuerball')) continue; neue++; assert.equal(l.length, 4); assert.ok(['feuerball', 'frostwelle', 'weihwasser'].every(id => l.includes(id))); } assert.ok(neue > 10);
  liegt(['feuerball', 'sonnenuhr']); assert.equal(nimm('sonnenuhr'), 2);
});

test('Plätze im ersten Level: vier, und einen fünften ab der dritten Evolution. Was dort erwacht, beginnt auf Stufe 2', () => {
  const vier = ['feuerball', 'frostwelle', 'sonnenuhr', 'flutwelle'], s = stille(6, 'feuerball'), S = setzen(s, reif(...vier)), legen = () => { S.offen = 1; N.aufstiegLegen(s); return S.wahl.slice(); };
  vier.forEach((id, i) => { assert.deepEqual([N.plaetze(S), N.platzFrei(S)], i < 3 ? [4, false] : [5, true], i + ' Evolutionen'); setzen(s, { orte: [offenesFenster()], phase: 'karten', aus: 'fenster', offen: 0, wahl: [Zb.ZAUBER[id].evolutionen[0]] }); assert.ok(N.waehlen(s, 0)); N.zuenden(s, S.hand[0], []); });
  const l = legen(); assert.ok(l.length === 3 && l.every(id => Zb.ZAUBER[id] && !vier.includes(id)), 'sind alle vier entwickelt, liegen nur neue da: ' + l); assert.ok(N.waehlen(s, 0)); assert.equal(S.raenge[l[0]], 2); assert.equal(N.platzFrei(S), false);
  assert.ok(Stand.lesen(Stand.schreiben(s), 1).stand.nacht, 'fünf wache Zauber überstehen das Speichern');
});
// Liefert, wie viele Sekunden nach der Wahl der Zauber wieder wirkt
const gewaehlt = (s, id) => { const S = s.nacht; Object.assign(S, { offen: 1, phase: 'karten', aus: 'aufstieg', wahl: [id] }); assert.ok(N.waehlen(s, 0)); S.phase = 'lauf'; const takt = S.takt[id]; for (let i = 1; i < 300; i++) { const vor = S.takt[id]; N.schritt(s, still); S.erf = 0; if (S.takt[id] > vor) return i / 30; } return Infinity; };
test('Der gewählte Zauber wirkt sofort, ob er erwacht, aufsteigt oder sich entwickelt. Nur ein Rad, das noch steht, bekommt kein zweites dazu', () => {
  for (const id of Zb.LISTE) for (const r of [0, 1, 2, 3, 6, 7]) {
    const s = stille(6, id === 'feuerball' ? 'frostwelle' : 'feuerball'), S = s.nacht; if (r) S.raenge[id] = r; N.werteNeu(s); stell(S, 'gargoyle', 90, 0, '', { leben: 1e9, voll: 1e9 }); const t = gewaehlt(s, id); assert.ok(t <= 0.35, `${id} ${r}: ${t}`);
    for (const evo of r === 7 ? Zb.ZAUBER[id].evolutionen : []) { setzen(s, { orte: [offenesFenster()], phase: 'karten', aus: 'fenster', offen: 0, wahl: [evo] }); S.takt[id] = 1e3; assert.ok(N.waehlen(s, 0)); S.phase = 'lauf'; N.zuenden(s, evo, []); assert.ok(S.takt[id] <= 0.3, evo); }
  }
  const s = stille(6, 'sonnenrad'), S = setzen(s, { raenge: { sonnenrad: 3 } }); S.takt.sonnenrad = 0; N.schritt(s, still); const raeder = () => S.wirkungen.filter(p => p.art === 'rad').length; for (let i = 0; i < 30; i++) N.schritt(s, still); const takt = S.takt.sonnenrad;
  Object.assign(S, { offen: 1, phase: 'karten', aus: 'aufstieg', wahl: ['sonnenrad'] }); N.waehlen(s, 0); assert.equal(S.takt.sonnenrad, takt); for (let i = 0; i < 45; i++) { N.schritt(s, still); assert.equal(raeder(), 1); } assert.equal(S.W.zauber.sonnenrad.anzahl, 3, 'es dreht sich schon mit drei Strahlen');
});
test('Kommt eine zweite Wolke dazu, lösen die neuen die alte an ihrem Ort ab. Fläschchen einer alten Spirale fallen nicht mehr', () => {
  const s = stille(6, 'gewitterwolke'), S = setzen(s, { raenge: { gewitterwolke: 3 } }); S.takt.gewitterwolke = 0; for (let i = 0; i < 50; i++) N.schritt(s, still); const alt = S.wirkungen.find(p => p.art === 'wolke'), da = () => S.wirkungen.filter(p => p.art === 'wolke' && p.rest > 0); let hoch = 0;
  Object.assign(S, { offen: 1, phase: 'karten', aus: 'aufstieg', wahl: ['gewitterwolke'] }); N.waehlen(s, 0); for (let i = 0; i < 12; i++) { N.schritt(s, still); hoch = Math.max(hoch, da().length); assert.ok(da().length, 'nie ohne Wolke'); } assert.ok(hoch <= 3); assert.equal(da().length, 2); assert.ok(da().some(p => Math.hypot(p.x - alt.x, p.y - alt.y) < 12), 'eine steht, wo die alte stand');
  const t = S.takt.gewitterwolke; Object.assign(S, { offen: 1, phase: 'karten', aus: 'aufstieg', wahl: ['gewitterwolke'] }); N.waehlen(s, 0); assert.equal(S.takt.gewitterwolke, t, 'ohne weitere Wolke bleibt alles im Takt');
  for (const warten of [1, 8, 20]) for (const rang of [3, 4, 7]) { const s = stille(6, 'weihwasser'), S = setzen(s, { raenge: { weihwasser: rang } }); S.takt.weihwasser = 0; for (let i = 0; i < warten; i++) N.schritt(s, still); const offen = () => S.wirkungen.filter(p => p.art === 'flasche' && p.warte > 0).length, n = offen(), vor = S.stelle.weihwasser; Object.assign(S, { offen: 1, phase: 'karten', aus: 'aufstieg', wahl: ['weihwasser'] }); N.waehlen(s, 0); assert.equal(offen(), 0); assert.ok(Math.abs(((vor - S.stelle.weihwasser) % 360 + 360) % 360 - n * 45 / 8) < 1e-6, `${rang}: ${n} Würfe zurück`); }
});

test('Plätze: vier von Anfang an. Ab Level 2 öffnet der zweite Anführer einen fünften, ab Level 3 der dritte einen sechsten. Was dort erwacht, beginnt höher', () => {
  for (const [grad, folge] of [[0, [[], [], [], [], 4]], [1, [[], [5], [], [], 5]]]) { const s = stille(6, 'feuerball', { grad }), S = s.nacht; assert.deepEqual([1, 2, 3, 4].map(() => { stell(S, 'gargoyle', 400, 0, 'flink', tot); return N.schritt(s, still).filter(e => e.a === 'platz').map(e => e.n); }).concat(N.plaetze(S)), folge); }
  const s = stille(6, 'feuerball', { grad: 2 }), S = s.nacht, ab = () => { stell(S, 'gargoyle', 400, 0, 'flink', tot); return N.schritt(s, still).filter(e => e.a === 'platz').map(e => e.n); };
  assert.equal(N.plaetze(S), 4); assert.deepEqual([ab(), ab(), ab(), ab(), N.plaetze(S)], [[], [5], [6], [], 6]);
  setzen(s, { raenge: { feuerball: 2, frostwelle: 1, kettenblitz: 1, weihwasser: 1 } }); assert.ok(N.platzFrei(S)); const nimm = id => { S.offen = 1; S.phase = 'karten'; S.aus = 'aufstieg'; S.wahl = [id]; N.waehlen(s, 0); };
  nimm('sonnenuhr'); assert.equal(S.raenge.sonnenuhr, 3); S.anfuehrer = 2; assert.equal(N.beginnrang(S), 2); S.anfuehrer = 4; nimm('sonnenrad'); assert.equal(N.platzFrei(S), false); assert.equal(Object.keys(S.raenge).length, Zb.PLAETZE.hoechst); assert.ok(N.beginnrang(S) < Zb.REIF);
});

// Ein Level, in dem nichts von selbst kommt außer schlafenden Anführern
const level = (grad, seed = 6, beginn = 'feuerball') => { const s = stille(seed, beginn, { grad }); s.nacht.W.zauber = {}; s.nacht.stufe = 900; return s; }, schlaf = S => S.orte.filter(o => o.art === 'schlaf');
test('Level 1 und 3: Dort schläft niemand. Level 1 und 2: Dort hilft kein Rufen', () => {
  for (const grad of [0, 2]) { const s = level(grad); for (let i = 0; i < 60; i++) N.schritt(s, still); assert.equal(schlaf(s.nacht).length, 0); } for (const grad of [0, 1]) { const s = level(grad); N.schritt(s, { x: 0, y: 0, rufen: true }); assert.deepEqual([s.nacht.rufe, s.nacht.gegner.length], [0, 0]); }
  const kommt = N.REGIE.map(l => l.filter(r => r[1] === 'anfuehrer').length); assert.deepEqual(kommt, [4, 0, 0], 'nach der Uhr kommen sie nur im ersten');
});
test('Level 2, Wohin gehe ich: Drei Anführer schlafen in verschiedenen Richtungen, je einer jeder Stärke, und bewachen offene, verschiedene Linsen. Ihre Stärke hängt nicht von der Uhr ab', () => {
  let eng = 0; for (let seed = 1; seed <= 40; seed++) {
    const s = level(1, seed), S = s.nacht; N.schritt(s, still); const l = schlaf(S), W = l.map(o => Math.atan2(o.y - S.y, o.x - S.x)); assert.deepEqual(l.map(o => o.stark), [0, 1, 2]); assert.deepEqual(l.map(o => o.linsen.length), [1, 1, 2]); assert.equal(new Set(l.flatMap(o => o.linsen)).size, 4);
    l.forEach((o, i) => { const d = Math.hypot(o.x - S.x, o.y - S.y), A = N.SCHLAF.staerken[i]; assert.ok(d >= A.weit[0] - 1 && d <= A.weit[1] + 1); assert.ok(A.wer.includes(o.wer)); }); if (W.some((a, i) => W.some((b, k) => k > i && Math.cos(a - b) > 0.85))) eng++;
  }
  assert.ok(eng < 8, 'selten zwei in derselben Richtung: ' + eng);
  // Nur was im Spielstand offen ist
  const t = Stand.neu(3); t.profil.grad = t.profil.freierGrad = 1; N.neu(t, 4, 'feuerball'); N.schritt(t, still); const offen = G.Fortschritt.offen(t.profil, 'linse'); assert.ok(schlaf(t.nacht).flatMap(o => o.linsen).every(x => offen.includes(x))); assert.ok(offen.includes('elementlinse'));
  const leben = (minute, stark) => { const s = level(1), S = s.nacht; N.schritt(s, still); S.zeit = minute * 1800; const o = schlaf(S)[stark]; S.x = o.x + 100; S.y = o.y; N.schritt(s, still); const e = S.gegner.find(g => g.stark === stark); return [e.voll, e.s]; };
  for (const stark of [0, 1, 2]) assert.deepEqual(leben(1, stark), leben(15, stark)); assert.ok(leben(5, 0)[0] < leben(5, 1)[0] && leben(5, 1)[0] < leben(5, 2)[0]); assert.ok(leben(5, 0)[1] < leben(5, 2)[1]);
});
test('Level 2: Er erwacht erst im Kreis, verfolgt sie, und seine Truhe enthält genau seine Linsen. Danach schläft anderswo der nächste derselben Stärke, zwei je Nacht. Weit zurückgelassen schläft er anderswo', () => {
  const s = level(1), S = s.nacht; N.schritt(s, still); const o = schlaf(S)[2], { linsen } = o, zu = (o, d) => { S.x = o.x + d; S.y = o.y; S.leben = S.W.leben; return N.schritt(s, still); };
  assert.ok(!zu(o, N.SCHLAF.weck + 5).some(e => e.a === 'anfuehrer')); assert.ok(zu(o, N.SCHLAF.weck - 5).some(e => e.a === 'anfuehrer' && e.stark === 3)); assert.equal(schlaf(S).some(x => x.stark === 2), false); const e = S.gegner.find(g => g.stark === 2);
  for (let i = 0; i < 30 * 30; i++) { S.leben = S.W.leben; S.erf = 0; S.gegner = S.gegner.filter(g => g === e); e.leben = e.voll; S.orte = S.orte.filter(x => x.art !== 'schlaf' || x.stark === 2); S.regie.schlaf = [2, 2, 1]; N.schritt(s, { x: 1, y: 0 }); } assert.ok(S.gegner.includes(e) && Math.hypot(e.x - S.x, e.y - S.y) < N.SICHT_X + 260, 'er bleibt ihr auf den Fersen');
  e.leben = -1; N.schritt(s, still); const t = truhen(S)[0]; assert.deepEqual(t.linsen, linsen); assert.deepEqual([schlaf(S).filter(x => x.stark === 2).length, S.regie.schlaf[2]], [0, 1]); N.schritt(s, still); assert.deepEqual([schlaf(S).filter(x => x.stark === 2).length, S.regie.schlaf[2]], [1, 2]);
  setzen(s, { raenge: { feuerball: 3, frostwelle: 2 } }); S.W.zauber = {}; S.x = t.x; S.y = t.y; N.schritt(s, still); assert.equal(S.aus, 'truhe'); assert.deepEqual(S.wahl.slice().sort(), ['feuerball', 'frostwelle'].map(id => linsen[0] + ':' + id)); assert.ok(N.waehlen(s, 0)); assert.ok(S.wahl.every(k => k[0] === '*' || k.startsWith(linsen[1] + ':'))); N.waehlen(s, 0); assert.deepEqual([S.phase, S.bewacht, S.truhen, Object.keys(S.linse).length > 0], ['lauf', [], 0, true]);
  const n = schlaf(S)[0]; zu(n, 100); const f = S.gegner.find(g => g.stark === 2); f.leben = -1; N.schritt(s, still); S.orte = S.orte.filter(x => x.art !== 'truhe'); for (let i = 0; i < 30; i++) N.schritt(s, still); assert.equal(schlaf(S).filter(x => x.stark === 2).length, 0, 'mehr als zwei gibt es nicht');
  const q = level(1), Q = q.nacht; N.schritt(q, still); const a = schlaf(Q)[0]; Q.x = a.x + N.SCHLAF.fern - 5; Q.y = a.y; const vor = [a.x, a.y]; N.schritt(q, still); assert.deepEqual([a.x, a.y], vor); Q.x += 20; N.schritt(q, still); assert.ok(Math.hypot(a.x - Q.x, a.y - Q.y) < 1100);
});
test('Level 2: Neu mischen tauscht die bewachte Linse gegen eine andere. Steckt in allen schon eine, liegt Heilung dabei. Ein doppelter Fund bringt die erste Linse noch einmal', () => {
  const s = level(1), S = setzen(s, { raenge: { feuerball: 3, frostwelle: 2, sonnenrad: 1 } }); S.truhen = 1; S.bewacht = ['bannlinse']; N.weiter(s); assert.equal(S.wahl.length, 3); assert.ok(N.andereKarten(s)); const vor = S.mischen; assert.ok(N.mischen(s)); assert.equal(S.mischen, vor - 1); const neu = S.bewacht[0]; assert.notEqual(neu, 'bannlinse'); assert.ok(S.wahl.every(k => k.startsWith(neu + ':'))); N.waehlen(s, 0);
  setzen(s, { linse: { feuerball: 'bannlinse', frostwelle: 'strudellinse', sonnenrad: 'seelenlinse' }, truhen: 1, bewacht: ['bannlinse'] }); N.weiter(s); assert.deepEqual(S.wahl.slice().sort(), ['*heilung', 'bannlinse:frostwelle', 'bannlinse:sonnenrad']); N.waehlen(s, S.wahl.indexOf('*heilung')); assert.equal(S.phase, 'lauf');
  s.optionen.linsenwahl = true; Object.assign(S, { truhen: 1, bewacht: ['bannlinse'] }); N.weiter(s); assert.ok(N.freieTruhe(S), 'zum Testen liegt alles da'); N.waehlen(s, 0); s.optionen.linsenwahl = false; assert.deepEqual(S.bewacht, []);
  S.W.doppelt = 1; S.orte = [{ art: 'truhe', x: S.x, y: S.y, segen: '', linsen: ['bannlinse', 'strudellinse'] }]; S.regie.schlaf = [2, 2, 2]; N.schritt(s, still); assert.deepEqual([S.truhen, S.bewacht], [3, ['bannlinse', 'strudellinse', 'bannlinse']]);
});
test('Level 3, Wie viel wage ich: Sie ruft Anführer, wann sie will. Jeder ist stärker als der vorige, egal wie spät es ist, und in seiner Truhe liegt mehr Gold', () => {
  const reihe = minute => { const s = level(2), S = s.nacht, l = []; S.zeit = minute * 1800; for (let i = 0; i < 11; i++) { const ev = N.schritt(s, { x: 0, y: 0, rufen: true }); assert.ok(ev.some(e => e.a === 'anfuehrer' && e.ruf === i + 1)); const e = S.gegner.find(g => g.ruf === i + 1); l.push(e.voll); S.gegner = []; S.rufpause = 0; } return l; };
  const l = reihe(1); assert.deepEqual(reihe(18), l); for (let i = 1; i < l.length; i++) assert.ok(l[i] > l[i - 1] * 1.3, 'Ruf ' + (i + 1));
  const s = level(2), S = s.nacht; N.schritt(s, { x: 0, y: 0, rufen: true }); N.schritt(s, { x: 0, y: 0, rufen: true }); assert.equal(S.rufe, 1, 'ein Zittern ruft nicht zweimal'); for (let i = 0; i < 30 * N.RUF.pause; i++) { S.leben = S.W.leben; N.schritt(s, still); } N.schritt(s, { x: 0, y: 0, rufen: true }); assert.deepEqual([S.rufe, S.gegner.filter(e => e.ruf).length], [2, 2], 'auch wenn der erste noch lebt');
  while (S.gegner.length < N.MENGE) if (!N.gegnerNeu(S, 'daemon', 300, 0)) break; S.rufpause = 0; N.schritt(s, { x: 0, y: 0, rufen: true }); assert.ok(S.gegner.some(e => e.ruf === 3), 'für ihn ist immer Platz');
  const gold = ruf => { let n = 0; for (let seed = 1; seed <= 60; seed++) { const s = level(2, seed), S = s.nacht; S.orte = [{ art: 'truhe', x: 0, y: 0, segen: '', ruf }]; N.schritt(s, still); n += S.gold; assert.equal(S.wahl.length, 3); } return n / 60; }; assert.ok(gold(6) > gold(1) * 2);
});

test('Neu mischen zählt herunter und hilft beim Aufstieg, an Truhen und am Fenster', () => {
  const s = stille(6, 'feuerball'), S = s.nacht; assert.equal(S.mischen, N.MISCHEN); S.offen = 1; N.aufstiegLegen(s); assert.ok(N.mischen(s)); assert.equal(S.aus, 'aufstieg'); assert.equal(N.waehlen(s, 9), false); N.waehlen(s, 0);
  S.truhen = 1; N.truheLegenKarten(s); assert.ok(N.mischen(s)); assert.equal(S.aus, 'truhe'); assert.equal(N.mischen(s), false); N.waehlen(s, 0); assert.equal(S.phase, 'lauf'); assert.equal(N.mischen(s), false);
  setzen(s, Object.assign(reif('feuerball', 'frostwelle', 'sonnenuhr'), { orte: [offenesFenster()], mischen: 1 })); N.weiter(s); assert.equal(S.aus, 'fenster'); const vor = S.wahl.slice(); assert.ok(N.mischen(s)); assert.equal(S.aus, 'fenster'); assert.notDeepEqual(S.wahl.slice().sort(), vor.sort());
});

test('Glückskind: manchmal eine vierte Karte, die beim Mischen bleibt, und manchmal zwei Funde in einer Truhe', () => {
  const s = stille(6), S = s.nacht; S.W.vierte = 1; S.offen = 1; N.aufstiegLegen(s); assert.equal(new Set(S.wahl).size, 4); S.W.vierte = 0; assert.ok(N.mischen(s)); assert.equal(new Set(S.wahl).size, 4, 'bleibt beim Mischen'); assert.ok(N.waehlen(s, 3)); assert.equal(S.phase, 'lauf');
  // Gibt es nichts mehr zu stärken, liegen drei Gaben da, nie eine leere vierte Karte
  setzen(s, { raenge: Object.fromEntries(Zb.LISTE.slice(0, 4).map(id => [id, Zb.REIF])) }); S.W.vierte = 1; S.offen = 1; N.aufstiegLegen(s); assert.deepEqual(S.wahl.slice().sort(), ['*gold', '*heilung', '*sog']); N.waehlen(s, 0);
  for (const [doppelt, wieoft] of [[0, 1], [1, 2]]) { const q = stille(6), Q = q.nacht; Q.W.doppelt = doppelt; Q.orte = [{ art: 'truhe', x: 0, y: 0, segen: '' }]; N.schritt(q, still); let n = 0; while (Q.phase === 'karten') { assert.equal(Q.aus, 'truhe'); assert.equal(Q.wahl.length, 3); n++; N.waehlen(q, 0); } assert.equal(n, wieoft); }
  // Ohne das Talent nie, mit ihm so oft, wie es dasteht
  const oft = r => { const q = stille(6); q.profil.talente.glueck = r; N.werteNeu(q); let n = 0; for (let i = 0; i < 2000; i++) { N.aufstiegLegen(q); if (q.nacht.wahl.length > 3) n++; } return n / 2000; }; assert.equal(oft(0), 0); assert.ok(Math.abs(oft(3) - 0.15) < 0.04);
});

test('Truhe: Sie bietet nur Linsen, drei verschiedene, am ehesten für Zauber ohne Linse. Eine neue ersetzt die alte', () => {
  const s = stille(8, 'feuerball'), S = s.nacht, legen = () => { S.truhen = 1; N.truheLegenKarten(s); return S.wahl.slice(); }, lesen = w => w.filter(k => k[0] !== '*').map(N.karteLesen);
  for (let i = 0; i < 200; i++) { const l = lesen(legen()); assert.equal(new Set(l.map(k => k.id)).size, 3); assert.ok(l.every(k => k.art === 'linse' && k.von === 'feuerball')); }
  setzen(s, { raenge: { feuerball: 4, frostwelle: 2, sonnenuhr: 1 }, linse: { feuerball: 'bannlinse' } }); for (let i = 0; i < 200; i++) { const l = lesen(legen()); assert.equal(new Set(l.map(k => k.von)).size, 3, 'jede für einen anderen Zauber'); assert.ok(!S.wahl.includes('bannlinse:feuerball'), 'nie dieselbe'); }
  { const q = stille(8, 'feuerball'), vier = ['feuerball', 'frostwelle', 'sonnenuhr', 'mondsichel', 'eispanzer', 'sonnenrad']; setzen(q, { raenge: Object.fromEntries(vier.map(id => [id, 2])), linse: Object.fromEntries(vier.slice(1).map(id => [id, 'bannlinse'])) }); let frei = 0; for (let i = 0; i < 200; i++) { N.truheLegenKarten(q); frei += q.nacht.wahl.some(k => k.endsWith(':feuerball')); } assert.ok(frei > 150, 'meist auch für den einen ohne Linse: ' + frei); }
  legen(); S.wahl = ['strudellinse:feuerball']; N.waehlen(s, 0); assert.deepEqual(S.linse, { feuerball: 'strudellinse' }, 'ersetzt'); assert.equal(S.W.zauber.feuerball.bann, undefined); assert.ok(S.W.zauber.feuerball.strudel > 0);
  setzen(s, { linse: { feuerball: 'bannlinse', frostwelle: 'bannlinse', sonnenuhr: 'bannlinse' } }); for (let i = 0; i < 50; i++) assert.equal(legen().filter(k => k[0] === '*').length, 1, 'haben alle eine, liegt eine Gabe dabei');
  setzen(s, { linse: {} }); const da = new Set(); for (let i = 0; i < 300; i++) lesen(legen()).forEach(k => da.add(k.id)); assert.deepEqual([...da].sort(), G.Linsen.LISTE.slice().sort());
});

test('Die Vorschau zeigt genau, was die Karte bringt', () => {
  const s = stille(8, 'geisterklinge'), S = setzen(s, { raenge: { geisterklinge: 3, feuerball: 1 }, anfuehrer: 2, grad: 1 });
  for (const id of ['geisterklinge', 'weihwasser', 'klingensturm', 'seelenlinse:geisterklinge', 'geisterklinge', 'vergeltungslinse:geisterklinge']) {
    const v = N.vorschau(s, id), k = N.karteLesen(id), von = k.von; assert.equal(!!v.vorher, !!S.raenge[von]); S.offen = 1; S.phase = 'karten'; S.aus = k.art === 'evo' ? 'fenster' : 'aufstieg'; if (k.art === 'evo') S.orte = [offenesFenster()]; S.wahl = [id]; N.waehlen(s, 0); if (k.art === 'evo') N.zuenden(s, id, []); assert.deepEqual(S.W.zauber[von], v.nachher, id); assert.equal(N.form(S, von), v.form); assert.equal(S.raenge[von], v.rang); S.offen = 0; S.phase = 'lauf';
  }
  assert.equal(S.raenge.weihwasser, 2);
  for (const id of ['quatsch', 'toString', 'bannlinse:quatsch', 'bannlinse:feuerball:x', ':', '', null, 5, 'constructor:feuerball']) assert.equal(N.karteLesen(id), null, String(id));
});

test('Truhen lassen nur Anführer zurück. Berühren öffnet sie, beim Sieg werden die übrigen zu Gold', () => {
  const s = nacht(6), S = s.nacht; let schreine = 0;
  for (let i = 0; i < 30 * 105; i++) { if (S.phase === 'karten') N.waehlen(s, 0); else N.schritt(s, still); S.leben = S.W.leben; assert.equal(truhen(S).length, 0, 'keine von selbst'); schreine = Math.max(schreine, S.orte.filter(o => o.art === 'schrein').length); } assert.equal(schreine, 1, 'Schreine schon');
  const q = stille(6), Q = q.nacht; stell(Q, 'gargoyle', 400, 0, '', tot); N.schritt(q, still); assert.equal(truhen(Q).length, 0, 'gewöhnlicher Gegner'); stell(Q, 'gargoyle', 400, 0, 'dornig', tot); N.schritt(q, still); assert.equal(truhen(Q).length, 1); assert.equal(Q.anfuehrer, 1);
  const o = truhen(Q)[0], gold = Q.gold; Q.funde = []; o.x = Q.x; o.y = Q.y; const ev = N.schritt(q, still); assert.ok(ev.some(x => x.a === 'truhe')); assert.equal(Q.phase, 'karten'); assert.equal(Q.aus, 'truhe'); assert.ok(Q.gold >= gold + N.GOLD.truhe[0]); N.waehlen(q, 0); assert.equal(Q.phase, 'lauf');
  const g = Q.gold; stell(Q, 'gargoyle', 400, 0, 'flink', tot); stell(Q, 'engel', 0, 300, '', tot); N.schritt(q, still); assert.ok(Q.ergebnis.sieg); assert.equal(Q.gold, g + N.GOLD.sieg + N.GOLD.gabe);
});

test('Ein Schrein verschwindet nach zwei Bildschirmbreiten, sonst bleibt er stehen. Truhen bleiben immer', () => {
  const s = stille(6), S = s.nacht, legen = (art, x) => S.orte.push({ art, x, y: 0, segen: art === 'schrein' ? 'wut' : '' }); assert.equal(N.VERGESSEN, 2 * N.BREITE);
  S.regie.schrein = 1; legen('schrein', N.VERGESSEN - 5); legen('truhe', 5000); for (let i = 0; i < 30 * 120; i++) { S.leben = S.W.leben; S.erf = 0; N.schritt(s, still); } assert.deepEqual(S.orte.filter(o => o.art !== 'fenster').map(o => [o.art, o.x]), [['schrein', N.VERGESSEN - 5], ['truhe', 5000]], 'kein neuer verdrängt ihn');
  S.orte[0].x = N.VERGESSEN + 5; N.schritt(s, still); assert.deepEqual(S.orte.filter(o => o.art !== 'fenster').map(o => o.art), ['truhe']);
});

test('Alles zugleich: erst das Fenster, dann die Aufstiege, dann die Truhe', () => {
  const s = stille(6), S = s.nacht; S.erf = N.bedarf(1) + N.bedarf(2); setzen(s, Object.assign(reif('feuerball'), { orte: [{ art: 'truhe', x: 0, y: 0, segen: '' }, offenesFenster()] })); N.schritt(s, still); const folge = []; while (S.phase === 'karten') { folge.push(S.aus); N.waehlen(s, 0); } assert.deepEqual(folge, ['fenster', 'aufstieg', 'aufstieg', 'truhe']); assert.equal(S.stufe, 3);
});

test('Ein Fenster leuchtet erst auf, wenn ein Zauber auf seiner letzten Stufe steht, mit oder ohne Linse, nie zu festen Zeiten und nie zwei zugleich', () => {
  assert.ok(N.REGIE.flat().every(r => r[1] !== 'fenster')); assert.equal(N.FENSTER.waechter.length, N.FENSTER.leben.length);
  const s = stille(3, 'feuerball'), S = s.nacht, da = () => { N.schritt(s, still); return S.orte.filter(o => o.art === 'fenster' && !o.ganz).length; };
  setzen(s, { raenge: { feuerball: Zb.REIF - 1, frostwelle: 1 }, linse: { feuerball: 'bannlinse' } }); assert.equal(da(), 0, 'eine Stufe fehlt');
  for (const linse of [{}, { frostwelle: 'bannlinse' }, { feuerball: 'bannlinse' }]) { S.orte = []; setzen(s, { raenge: { feuerball: Zb.REIF, frostwelle: 1 }, linse }); assert.equal(da(), 1, JSON.stringify(linse)); }
  assert.equal(S.orte[0].element, 'feuer', 'es trägt die Farbe des Zaubers'); setzen(s, reif('feuerball', 'frostwelle', 'sonnenuhr')); for (let i = 0; i < 90; i++) assert.equal(da(), 1, 'immer nur eines');
  // Ist es ganz und die Wahl getroffen, leuchtet für den nächsten gleich ein neues auf. Ist keiner mehr reif, bleibt es dunkel
  for (const id of ['feuerball', 'frostwelle', 'sonnenuhr']) { S.orte.find(o => !o.birgt).ganz = true; S.phase = 'karten'; S.aus = 'fenster'; S.wahl = [Zb.ZAUBER[id].evolutionen[0]]; assert.ok(N.waehlen(s, 0)); assert.equal(da(), id === 'sonnenuhr' ? 0 : 1, id); }
});
test('Fenster: weit draußen. Weit zurückgelassen leuchtet es anderswo wieder auf', () => {
  for (let i = 0; i < 20; i++) { const [, S, o] = mitFenster(i), d = Math.hypot(o.x - S.x, o.y - S.y); assert.ok(d >= N.FENSTER.von - 1 && d <= N.FENSTER.bis + 1); assert.equal(o.birgt, ''); }
  const [s, S, o] = mitFenster(3), ort = [o.x, o.y]; S.x = o.x + N.FENSTER.fern - 9; S.y = o.y; N.schritt(s, still); assert.deepEqual([o.x, o.y], ort, 'noch nah genug'); S.x += 20; N.schritt(s, still); assert.notDeepEqual([o.x, o.y], ort); assert.ok(Math.hypot(o.x - S.x, o.y - S.y) <= N.FENSTER.bis + 1);
});

test('Der Wächter erwacht in der Nähe, verfolgt sie überallhin und kehrt nie zurück', () => {
  const [s, S, a] = mitFenster(3), hin = d => { S.x = a.x + d; S.y = a.y; S.leben = S.W.leben; return N.schritt(s, still); }, wache = () => S.gegner.filter(e => e.waechter);
  hin(N.FENSTER.weck + 5); assert.equal(wache().length, 0); assert.ok(hin(N.FENSTER.weck - 5).some(e => e.a === 'waechter')); assert.equal(wache().length, 1); assert.equal(wache()[0].art, N.FENSTER.waechter[0]);
  const e = wache()[0]; e.voll = 1e9; e.leben = 4e8; let weit = 0;
  for (let i = 0; i < 30 * 40; i++) { S.leben = S.W.leben; S.erf = 0; S.gegner = S.gegner.filter(g => g === e); assert.ok(!N.schritt(s, { x: 1, y: 0 }).some(x => x.a === 'waechter'), 'er erwacht nur einmal'); weit = Math.max(weit, Math.hypot(e.x - S.x, e.y - S.y)); }
  assert.ok(S.x - a.x > N.VERGESSEN * 2, 'sie ist weit gelaufen'); assert.equal(wache()[0], e, 'es ist noch derselbe'); assert.ok(weit < N.SICHT_X + 260, 'er bleibt ihr auf den Fersen: ' + weit); assert.ok(e.leben <= 4e8, 'seine Wunden bleiben');
  for (let i = 0; i < 30 * 12; i++) { S.leben = S.W.leben; S.erf = 0; S.gegner = S.gegner.filter(g => g === e); N.schritt(s, still); } assert.ok(Math.hypot(e.x - S.x, e.y - S.y) < 60, 'bleibt sie stehen, holt er sie ein');
  // Weit weg von seinem Fenster besiegt: Die Wahl kommt trotzdem, und das Fenster verschwindet erst danach
  e.leben = 0; S.erf = 0; const ev = N.schritt(s, still); assert.ok(a.ganz); assert.ok(ev.some(x => x.a === 'fensterfrei')); assert.ok(ev.some(x => x.a === 'tod' && x.waechter)); assert.deepEqual([S.anfuehrer, S.waechter, truhen(S).length], [0, 1, 0], 'zählt nicht als Anführer');
  assert.equal(S.phase, 'karten'); assert.equal(S.aus, 'fenster'); assert.ok(S.orte.includes(a)); assert.equal(Stand.lesen(Stand.schreiben(s), 1).meldung, ''); N.waehlen(s, 0); assert.equal(S.hand.length, 1); while (S.phase === 'karten') N.waehlen(s, 0);
  S.erf = 0; N.schritt(s, still); assert.ok(!S.orte.includes(a)); assert.equal(wache().length, 0, 'ein ganzes Fenster braucht keinen Wächter');
});

test('Am Fenster: beide Evolutionen eines reifen Zaubers, dazu eine eines zweiten. Gezündet ist sie sofort fertig, die Linse bleibt, entdeckt ist für immer', () => {
  const s = stille(5, 'feuerball'), S = s.nacht, legen = () => { setzen(s, { orte: [offenesFenster()], offen: 0, truhen: 0 }); N.weiter(s); assert.equal(S.aus, 'fenster'); return S.wahl.slice(); }, von = e => Zb.EVOLUTIONEN[e].von;
  setzen(s, { raenge: { feuerball: 8, frostwelle: 7, sonnenuhr: 5 }, linse: { frostwelle: 'bannlinse' } }); for (let i = 0; i < 20; i++) assert.deepEqual(legen().sort(), Zb.ZAUBER.feuerball.evolutionen.slice().sort(), 'nur reife Zauber');
  setzen(s, reif('feuerball', 'frostwelle', 'sonnenuhr')); const da = new Set(); for (let i = 0; i < 200; i++) { const w = legen(); assert.equal(new Set(w).size, 3); const n = {}; w.forEach(e => { n[von(e)] = (n[von(e)] || 0) + 1; da.add(e); }); assert.deepEqual(Object.values(n).sort(), [1, 2]); } assert.equal(da.size, 6, 'alle kommen vor');
  setzen(s, { gold: 0, wirkungen: [{ art: 'ball', id: 'feuerball', x: 0, y: 0, rest: 1, t: 0, warte: 0 }] }); const e = stell(S, 'daemon', 60, 0, '', { leben: 1e6 }); legen(); S.wahl = ['sternenfall']; assert.ok(N.waehlen(s, 0)); N.zuenden(s, 'sternenfall', []);
  assert.deepEqual([S.evo, S.raenge.feuerball, S.linse.feuerball, N.form(S, 'feuerball'), S.W.zauber.feuerball.form, N.grenze(S, 'feuerball'), S.wirkungen.length], [{ feuerball: 'sternenfall' }, 10, 'bannlinse', 'sternenfall', 'sternenfall', 10, 0]); assert.equal(S.orte[0].birgt, 'sternenfall'); assert.ok(S.schon > 1 && e.sx > 50, 'die Verwandlung fegt alles fort');
  assert.deepEqual([S.entdeckt, S.gold], [['sternenfall'], 0]); for (let i = 0; i < 20; i++) assert.ok(!legen().some(x => von(x) === 'feuerball'), 'nur eine je Zauber und Nacht');
  N.aufgeben(s); assert.deepEqual(s.profil.entdeckt, { sternenfall: true }); s.nacht = null; N.neu(s, 2); assert.deepEqual([s.nacht.evo, s.nacht.linse, s.nacht.entdeckt], [{}, {}, []], 'aber jede Nacht beginnt neu');
  const t = stille(5, 'feuerball', { entdeckt: { sternenfall: true } }); setzen(t, Object.assign(reif('feuerball'), { orte: [offenesFenster()] })); N.weiter(t); t.nacht.linse = {}; t.nacht.wahl = ['sternenfall']; assert.ok(N.waehlen(t, 0), 'auch ohne Linse'); N.zuenden(t, 'sternenfall', []); assert.deepEqual([t.nacht.evo, t.nacht.linse, t.nacht.entdeckt], [{ feuerball: 'sternenfall' }, {}, []], 'schon bekannt');
});

// Am offenen Fenster die Evolution e wählen
const amFenster = (s, e) => { setzen(s, { orte: s.nacht.orte.concat(offenesFenster()) }); N.weiter(s); assert.equal(s.nacht.aus, 'fenster'); s.nacht.wahl = [e]; assert.ok(N.waehlen(s, 0)); };
test('Selbst zünden: Die Evolution wartet in der Hand, der Zauber bleibt, wie er ist, und für ihn leuchtet kein Fenster mehr auf', () => {
  const s = stille(5, 'feuerball'), S = s.nacht; setzen(s, reif('feuerball')); amFenster(s, 'sternenfall');
  assert.deepEqual([S.hand, S.evo, S.raenge.feuerball, N.form(S, 'feuerball'), S.schon, S.entdeckt, s.profil.entdeckt, S.phase], [['sternenfall'], {}, 8, 'feuerball', 0, ['sternenfall'], { sternenfall: true }, 'lauf']); assert.equal(S.orte[0].birgt, 'sternenfall');
  for (let i = 0; i < 40; i++) N.schritt(s, still); assert.deepEqual([S.orte.filter(o => o.art === 'fenster' && !o.birgt).length, S.hand.length, N.reif(S)], [0, 1, []], 'sie wartet, so lange man will');
  setzen(s, { raenge: { feuerball: 8, frostwelle: 8 } }); N.schritt(s, still); assert.equal(S.orte.filter(o => o.art === 'fenster' && !o.birgt).length, 1, 'der nächste Zauber bekommt sein Fenster trotzdem');
  S.orte = []; amFenster(s, 'scherbenfrost'); assert.deepEqual(S.hand, ['sternenfall', 'scherbenfrost']); const ev = N.schritt(s, { x: 1, y: 0, zuenden: 'scherbenfrost' });
  assert.deepEqual([S.hand, S.evo, S.raenge.frostwelle, S.W.zauber.frostwelle.form, S.geht], [['sternenfall'], { frostwelle: 'scherbenfrost' }, 10, 'scherbenfrost', true]); assert.ok(ev.some(e => e.a === 'gezuendet' && e.id === 'scherbenfrost'));
  for (const id of ['scherbenfrost', 'prisma', 'quatsch', 5]) assert.ok(!N.schritt(s, { x: 0, y: 0, zuenden: id }).some(e => e.a === 'gezuendet'), 'zündet nur, was sie hält'); assert.deepEqual(S.evo, { frostwelle: 'scherbenfrost' });
  N.aufgeben(s); assert.deepEqual([S.hand, S.evo], [['sternenfall'], { frostwelle: 'scherbenfrost' }], 'was sie nicht zündet, ist verloren');
});
test('Selbst zünden: Gewöhnliche Gegner und Dornen ringsum fallen und lassen zurück, was sie tragen. Anführer, Wächter, Endgegner und Sarg bleiben', () => {
  const s = stille(5, 'feuerball'), S = setzen(s, Object.assign(reif('feuerball'), { hand: ['sternenfall'] })); const nah = ['daemon', 'gargoyle', 'vampir', 'succubus', 'fledermaus'].map((a, i) => stell(S, a, Math.cos(i) * 150, Math.sin(i) * 150, '', { leben: 1e6, voll: 1e6 })), fern = stell(S, 'daemon', 320, 0, '', { leben: 1e6 });
  const stark = [stell(S, 'daemon', -120, 0, 'flink'), stell(S, 'vampir', 0, -200, 'dornig', { waechter: true }), stell(S, 'engel', 0, 200), stell(S, 'sarg', 200, 100, '', { rest: 30, t: 0 })]; for (const e of stark) e.leben = e.voll = 1e6;
  nah.push(stell(S, 'gargoyle', 100, 100, '', { leben: 1e6, ring: 1 })); S.regie.ring = { x: 0, y: 0, r: 260 }; const dorn = x => ({ x, y: 30, ax: x, ay: 30, vx: 0, vy: 0, s: 5, rest: 5, von: 'succubus::dorn' }); S.feind = [dorn(100), dorn(400)];
  const ev = N.schritt(s, { x: 0, y: 0, zuenden: 'sternenfall' }); assert.equal(ev.filter(e => e.a === 'tod').length, 6); assert.ok(S.funde.filter(f => f.art === 'glut').length >= 6, 'ihre Glut liegt da');
  assert.ok(nah.every(e => !S.gegner.includes(e)), 'auch wer zu einem Kreis gehört'); assert.ok([fern, ...stark].every(e => S.gegner.includes(e))); assert.ok(stark[0].sx < 0, 'sie weichen zurück'); assert.ok(S.gegner.filter(e => e.art === 'fledermaus').length === 2, 'der Vampir zerfällt wie immer');
  assert.deepEqual([S.feind.length, S.besiegt], [1, 6]); assert.ok(S.schon > 1); assert.ok(!(S.schadenNach.feuerball > 1e5), 'ihr Leben zählt nicht als Schaden des Zaubers');
});
test('Selbst zünden: Eine ganze Nacht, mit Speichern und Laden. Im ersten Level bringt die dritte gezündete Evolution das fünfte Feld, und das Protokoll schreibt jede mit', () => {
  const s = stille(5, 'feuerball'), S = setzen(s, Object.assign(reif('feuerball', 'frostwelle', 'sonnenuhr'), { hand: ['sternenfall', 'scherbenfrost', 'prisma'], grad: 0 })), P = G.Protokoll.neu(s, 'x', 'v1'), platz = [];
  for (const id of S.hand.slice()) { const ev = N.schritt(s, { x: 0, y: 0, zuenden: id }); G.Protokoll.schritt(P, s, ev); platz.push(ev.find(e => e.a === 'gezuendet').platz); } assert.deepEqual(platz, [false, false, true]); assert.equal(N.plaetze(S), 5); assert.deepEqual(P.e.filter(e => e[1] === 'gezündet').map(e => e[2]), ['sternenfall', 'scherbenfrost', 'prisma']);
  let t = Stand.neu(11); t.profil.talente = { leben: 3, regen: 3, schaden: 3, zaubertempo: 2 }; N.neu(t, 78, 'feuerball'); setzen(t, { raenge: { feuerball: 7, frostwelle: 7 } }); let z = 0, halt = 0;
  for (let i = 0; i < 30 * 60 * 12 && t.nacht.phase !== 'ende'; i++) {
    const Q = t.nacht; Q.leben = Q.W.leben; if (Q.phase === 'karten') { N.waehlen(t, G.KI.spieler.karte(t)); continue; }
    halt = Q.hand.length ? halt + 1 : 0; z += N.schritt(t, Object.assign({ zuenden: halt > 300 ? Q.hand[0] : '' }, G.KI.spieler.bewegung(Q))).filter(e => e.a === 'gezuendet').length;
    if (i % 900 === 450) { const r = Stand.lesen(Stand.schreiben(t), 1); assert.equal(r.meldung, ''); t = r.stand; }
  }
  assert.ok(z >= 1, 'gezündet: ' + z); assert.equal(Object.keys(t.nacht.evo).length, z); S.hand = []; assert.equal(G.Protokoll.ende(G.Protokoll.neu(s, 'y', 'v1'), s, null).liegt.hand, undefined); S.hand = ['tsunami']; assert.equal(G.Protokoll.ende(G.Protokoll.neu(s, 'y', 'v1'), s, null).liegt.hand, 1);
});

test('Rekord: Überlebt sie länger als je zuvor, schlägt die Glocke genau einmal. Nicht in der ersten Nacht, und nicht mehr, wenn sie schon einmal beim Endgegner war', () => {
  const lauf = (laengste, von, bis, mehr) => { const s = stille(5, 'feuerball', { bilanz: Object.assign(G.Heldin.neu(1).bilanz, { laengste }) }); s.nacht.zeit = von * 30; if (mehr) mehr(s); let n = 0, wann = 0; while (s.nacht.zeit < bis * 30) { s.nacht.schon = 1; if (N.schritt(s, still).some(e => e.a === 'rekord')) { n++; wann = s.nacht.zeit; } } N.aufgeben(s); return [n, wann, s.nacht.ergebnis.rekord, s.profil.bilanz.laengste]; };
  assert.deepEqual(lauf(100, 98, 110), [1, 3001, true, 110]); assert.deepEqual(lauf(100, 90, 100), [0, 0, false, 100]); assert.deepEqual(lauf(0, 0, 5), [0, 0, false, 5]); assert.deepEqual(lauf(N.DAUER, N.DAUER - 2, N.DAUER + 5), [0, 0, false, N.DAUER + 5]);
  assert.deepEqual(lauf(N.DAUER - 1, N.DAUER - 3, N.DAUER + 5).slice(0, 3), [1, (N.DAUER - 1) * 30 + 1, true], 'zum ersten Mal beim Endgegner');
});

test('Sog zieht Glut und Gold heran, Tränke bleiben liegen', () => {
  const s = stille(5, 'feuerball'), S = s.nacht, f = (art, x) => ({ art, x, y: S.y, ax: x, ay: S.y, n: 3, zu: 0 });
  S.funde = [f('sog', S.x), f('gold', S.x + 700), f('glut', S.x - 700), f('trank', S.x + 710)]; N.schritt(s, still);
  assert.deepEqual(S.funde.map(g => [g.art, g.zu > 0]).sort(), [['glut', true], ['gold', true], ['trank', false]]);
  for (let i = 0; i < 120; i++) { S.schon = 1; N.schritt(s, still); } assert.ok(S.gold >= 3); assert.deepEqual(S.funde.map(g => g.art), ['trank']);
});

test('Sieg gibt den nächsten Grad frei; das Gold bleibt auch bei einer Niederlage ganz', () => {
  const s = Stand.neu(8); N.neu(s, 8); s.nacht.gold = 100; N.aufgeben(s); assert.equal(s.profil.gold, 100); assert.equal(s.profil.freierGrad, 0); assert.equal(s.profil.bilanz.naechte, 1);
  s.nacht = null; N.neu(s, 2); s.nacht.zeit = 30 * N.DAUER - 1; s.nacht.regie.i = N.REGIE[0].length - 1; N.schritt(s, still);
  const k = s.nacht.gegner.find(e => e.nr === s.nacht.endgegner); assert.equal(k.art, 'engel'); k.leben = 0; N.schritt(s, still); assert.equal(s.nacht.phase, 'ende'); assert.ok(s.nacht.ergebnis.sieg && s.nacht.ergebnis.neuerGrad); assert.equal(s.profil.freierGrad, 1); assert.equal(s.profil.gold, 100 + s.nacht.gold); assert.ok(s.nacht.gold >= N.GOLD.sieg);
});

test('Grad und Fluch: Gegner zäher, stärker, schneller, und dafür mehr Gold', () => {
  const einer = mehr => { const s = stille(4, '', mehr), S = s.nacht; S.zufall = 9; const e = N.gegnerNeu(S, 'gargoyle', 300, 0); S.funde = [{ art: 'gold', x: 0, y: 0, ax: 0, ay: 0, zu: 0, n: 100 }]; N.schritt(s, still); return [e.voll, e.s, e.v, S.gold]; }, a = einer(), fluch = einer({ talente: { fluch: 2 } }), grad = einer({ grad: 2, freierGrad: 2 }), zwei = einer({ grad: 1, freierGrad: 1 });
  [1.1, 1.1, 1.1, 1.4].forEach((f, i) => assert.ok(Math.abs(fluch[i] / a[i] - f) < 1e-9, 'Fluch ' + i)); const g = H.GRADE[2], g0 = H.GRADE[1]; [g.leben / g0.leben, g.schaden / g0.schaden, 1, g.lohn / g0.lohn].forEach((f, i) => assert.ok(Math.abs(grad[i] / zwei[i] - f) < 1e-9, 'Grad ' + i));   // Level 1 hat eigene, feste Werte
});

test('Volles Tempo vom ersten Schritt an, gleich wie weit der Finger zieht', () => {
  const weit = e => { const s = stille(3), S = s.nacht; N.schritt(s, e); return Math.hypot(S.x, S.y); }, voll = weit({ x: 1, y: 0 }); assert.ok(Math.abs(voll - N.LAUF / 30) < 1e-9);
  for (const e of [{ x: 0.2, y: 0 }, { x: -0.5, y: 0.1 }, { x: 0.7, y: 0.7 }, { x: 3, y: -4 }]) assert.ok(Math.abs(weit(e) - voll) < 1e-9, JSON.stringify(e)); assert.equal(weit(still), 0);
});

// Eine stille Nacht mit Gegnern, die die Zauberin schon berühren
const umringt = (n, mehr) => { const s = stille(3), S = s.nacht; S.leben = S.W.leben = 1000; S.W.regen = 0; Object.assign(S.W, mehr);
  for (let i = 0; i < n; i++) stell(S, 'daemon', Math.cos(i) * 20, Math.sin(i) * 20, '', { leben: 1e5, voll: 1e5, v: 50, s: 10 }); return s; };

test('Schonfrist: Nach einem Treffer verletzt sie eine Viertelsekunde lang nichts, auch kein Schwarm', () => {
  assert.equal(N.SCHONFRIST, 0.24); const s = umringt(12), S = s.nacht, wann = [];
  for (let t = 0; t < 60; t++) { const vor = S.leben; N.schritt(s, still); if (S.leben < vor) { assert.equal(Math.round(vor - S.leben), 10, 'nur ein Treffer auf einmal'); wann.push(t); } }
  assert.equal(wann[0], 0); for (let i = 1; i < wann.length; i++) assert.ok((wann[i] - wann[i - 1]) * N.DT >= N.SCHONFRIST - 1e-9, wann.join()); assert.ok(wann.length >= 7, 'danach geht es weiter: ' + wann.length);
  const e = umringt(1), L = e.nacht; let n = 0; for (let t = 0; t < 60; t++) { const vor = L.leben; N.schritt(e, still); if (L.leben < vor) n++; } assert.equal(n, 3, 'ein einzelner trifft seltener');
  const d = umringt(1), D = d.nacht; N.schritt(d, still); const vor = D.leben; D.feind.push({ x: D.x, y: D.y, ax: 0, ay: 0, vx: 0, vy: 0, s: 50, rest: 1, von: 'succubus::dorn' }); N.schritt(d, still); assert.equal(D.leben, vor); assert.equal(D.feind.length, 0);
});

test('Von mehreren trifft der Stärkste, und Sprung und Ansturm haben mehr Wucht', () => {
  const treffer = mach => { const s = umringt(6), S = s.nacht; mach(S.gegner); const vor = S.leben; N.schritt(s, still); return Math.round(vor - S.leben); };
  assert.equal(treffer(() => {}), 10); assert.equal(treffer(l => { l[4].s = 37; }), 37, 'ein Kleiner schützt nicht vor einem Großen');
  const v = z => treffer(l => { Object.assign(l[2], { art: 'vampir', elite: 'flink', tt: 0, z, t: 0, w: Math.atan2(-l[2].y, -l[2].x) }); }); assert.equal(v(0), 10); assert.equal(v(2), Math.round(10 * N.ARTEN.vampir.wucht));
  for (const a of ['daemon', 'fledermaus']) assert.ok(N.ARTEN[a].s * 1.4 < N.ARTEN.gargoyle.s, 'Die Kleinen bleiben mild');
});

test('Vampire springen nur als Anführer. Die anderen laufen heran und zerfallen beim Sterben in zwei Fledermäuse', () => {
  const lauf = eigenart => { const s = umringt(1), S = s.nacht; S.gegner = []; S.regie.i = 99; S.regie.naechste = S.regie.schrein = 1e4; const e = N.gegnerNeu(S, 'vampir', 170, 0, eigenart); e.leben = e.voll = 1e9; let sprang = false, schnell = 0; for (let i = 0; i < 300; i++) { S.schon = 9; N.schritt(s, still); sprang = sprang || e.z > 0; schnell = Math.max(schnell, Math.hypot(e.x - e.ax, e.y - e.ay) * 30); } return [sprang, schnell, s, e]; };
  const [sprang, schnell, s, e] = lauf(); assert.equal(sprang, false); assert.ok(schnell < 110, 'kein Satz nach vorn: ' + schnell); assert.equal(lauf('flink')[0], true, 'als Anführer schon');
  const S = s.nacht; e.z = 1; N.schritt(s, still); assert.equal(e.z, 0, 'auch in einer älteren gespeicherten Nacht nicht');
  S.schon = 0; e.leben = 0; const vor = S.leben; N.schritt(s, still); assert.deepEqual(S.gegner.map(g => g.art), ['fledermaus', 'fledermaus']); for (let i = 0; i < 12; i++) N.schritt(s, still); assert.equal(S.leben, vor, 'sie beißen nicht sofort');
  S.gegner = [S.gegner[0]]; S.gegner[0].leben = 0; N.schritt(s, still); assert.equal(S.gegner.length, 0, 'eine Fledermaus zerfällt nicht weiter');
});

test('Die Nacht zählt mit, welcher Gegner wie viel Schaden gemacht hat und wer zuletzt traf', () => {
  const s = umringt(1), S = s.nacht, weiter = () => { S.schon = 0; S.gegner[0].hieb = 0; S.gegner[0].x = S.x + 5; S.gegner[0].y = S.y; const vor = S.leben; N.schritt(s, still); return vor - S.leben; };
  let summe = weiter(); summe += weiter(); assert.deepEqual(Object.keys(S.erlitten), ['daemon::nah']); assert.equal(S.erlitten['daemon::nah'].n, 2);
  Object.assign(S.gegner[0], { art: 'vampir', elite: 'flink', tt: 0, z: 2, w: 0, t: 0 }); summe += weiter(); assert.equal(S.letzter, 'vampir:anfuehrer:wucht');
  Object.assign(S.gegner[0], { art: 'gargoyle', z: 0, elite: 'flink', tt: 0 }); summe += weiter(); S.gegner[0].waechter = true; summe += weiter();
  S.gegner = []; S.schon = 0; S.feind.push({ x: S.x, y: S.y, ax: 0, ay: 0, vx: 0, vy: 0, s: 50, rest: 1, von: 'succubus::dorn' }); const vor = S.leben; N.schritt(s, still); summe += vor - S.leben;
  assert.deepEqual(Object.keys(S.erlitten), ['daemon::nah', 'vampir:anfuehrer:wucht', 'gargoyle:anfuehrer:nah', 'gargoyle:waechter:nah', 'succubus::dorn']); assert.equal(S.letzter, 'succubus::dorn');
  assert.ok(Math.abs(Object.values(S.erlitten).reduce((a, l) => a + l.summe, 0) - summe) < 1e-6, 'zusammen genau das verlorene Leben'); for (const l of Object.values(S.erlitten)) assert.ok(l.max > 0 && l.max <= l.summe + 1e-9);
  for (const q of ['toString::nah', 'daemon:x:nah', 'daemon::x', 'daemon', 'daemon::nah:x', '', null]) assert.equal(N.quelleLesen(q), null);
});

// Eine stille Nacht mit so vielen ruhenden Stücken zu je 1, alle außer Reichweite und näher als 1.200. erste: Orte der ersten
const mitGlut = (n, erste = []) => { const s = stille(3), S = s.nacht; S.stufe = 8; S.zeit = 9000; S.W.zauber = {}; S.x = S.y = 0; S.funde = Array.from({ length: n }, (_, i) => { const [x, y] = erste[i] || [300 + i % 20 * 5, 300 + i]; return { art: 'glut', x, y, ax: x, ay: y, zu: 0, n: 1 }; }); return s; };
const roter = (S, x, y, n, bezug = 100) => { const f = { art: 'glut', x: S.x + x, y: S.y + y, ax: S.x + x, ay: S.y + y, zu: 0, n, rot: true, groesse: 1, bezug }; S.funde.push(f); return f; };
// Mehrere Gegner fallen im selben Schritt nah bei ihr, jeder mit seinem Wert
const fallen = (s, werte, bild) => { const S = s.nacht; S.gegner = []; for (const w of werte) N.fund(S, 'glut', S.x + 200, S.y, w); return N.schritt(s, still, bild); };
// Alles, was es an Glut gibt: am Boden, im Anflug und gutgeschrieben
const gutgeschrieben = S => { let n = S.erf; for (let i = 8; i < S.stufe; i++) n += N.bedarf(i); return n; }, summe = S => S.funde.reduce((a, f) => a + (f.art === 'glut' ? f.n : 0), gutgeschrieben(S));
const imBild = (S, f, b = N.BILD) => f.x - S.x - N.STEIN >= b.l - 1e-6 && f.x - S.x + N.STEIN <= b.r + 1e-6 && f.y - S.y - N.STEIN >= b.o - 1e-6 && f.y - S.y + N.STEIN <= b.u + 1e-6;
const nurRot = S => S.funde.filter(f => f.rot), eng = { l: -60, r: 60, o: -90, u: 90, meiden: [] };
test('Rote Glut: Ab 400 Stücken geht immer das am weitesten entfernte in den roten Stein, frische Glut bleibt gewöhnlich', () => {
  const s = mitGlut(398, [[0, 1100], [0, -1200], [1000, 0]]), S = s.nacht, vor = summe(S), nah = S.funde[2]; assert.equal(N.GLUT.hoechst, 400); S.funde[0].n = 6; S.funde[1].n = 4; fallen(s, [2, 3]); assert.equal(N.liegend(S), 400); assert.equal(nurRot(S).length, 0);
  fallen(s, [5, 7]); const [z] = nurRot(S); assert.equal(nurRot(S).length, 1); assert.deepEqual([z.n, z.x, z.y], [10, 0, -1200], 'er entsteht beim fernsten Stück'); assert.equal(N.liegend(S), 400); assert.ok(S.funde.includes(nah)); assert.deepEqual(S.funde.filter(f => f.x === 200).map(f => f.n), [2, 3, 5, 7]); assert.equal(summe(S), vor + 8 + 17); assert.equal(gutgeschrieben(S), 0);
  // Derselbe Stein wächst ohne Obergrenze und bleibt dabei liegen
  for (let i = 0; i < 500; i++) fallen(s, [10]); assert.deepEqual(nurRot(S), [z]); assert.deepEqual([z.x, z.y], [0, -1200]); assert.equal(N.liegend(S), 400); assert.ok(z.n > 1000); assert.equal(z.groesse, 3); assert.equal(summe(S), vor + 8 + 17 + 5000); assert.equal(gutgeschrieben(S), 0);
  // Ein großer Fund allein macht keinen roten Stein, und mit freien Plätzen bleibt auch ganz ferne Glut liegen
  const g = mitGlut(399, [[3000, 0]]); fallen(g, [5000]); assert.equal(nurRot(g.nacht).length, 0); assert.equal(N.liegend(g.nacht), 400);
});
test('Rote Glut: Angezogene Stücke zählen nicht mehr mit, und ein fliegender roter Stein behält seinen Wert', () => {
  const s = mitGlut(400, Array.from({ length: 10 }, (_, i) => [50, i])), S = s.nacht; S.erf = -1e4; N.schritt(s, still); assert.equal(N.liegend(S), 390); fallen(s, Array(10).fill(3)); assert.equal(N.liegend(S), 400); assert.equal(nurRot(S).length, 0);
  const z = roter(S, 250, 100, 40); fallen(s, [4]); assert.equal(z.n, 41); z.zu = 1; z.x = S.x + 200; fallen(s, [9]); assert.equal(z.n, 41); const neu = nurRot(S).filter(f => f !== z); assert.equal(neu.length, 1); assert.equal(neu[0].n, 1);
});
test('Rote Glut: Nach zwei Bildschirmbreiten springt der rote Stein ins Bild, mit Inhalt und Größe', () => {
  const s = mitGlut(0), S = s.nacht, z = roter(S, 0, -2 * N.BREITE, 70); z.groesse = 2; N.schritt(s, still); assert.equal(z.y, -2 * N.BREITE, 'genau zwei Breiten sind noch nah genug'); z.y -= 1; const ev = N.schritt(s, still);
  assert.ok(imBild(S, z)); assert.deepEqual([z.n, z.groesse, S.erf], [70, 2, 0]); assert.deepEqual(ev.filter(e => e.a === 'glutstein').map(e => e.groesse), [2]); assert.ok(Math.abs(z.x - S.x) >= N.BILD.r * 2 / 3 - N.STEIN, 'seitlich');
  // Er bleibt dann liegen. Was schon zu ihr fliegt, wird nie versetzt. Ohne Platz bleibt er, wo er ist, und springt, sobald es geht
  const da = [z.x, z.y]; for (let i = 0; i < 90; i++) N.schritt(s, still); assert.deepEqual([z.x, z.y], da);
  const t = mitGlut(0), T = t.nacht, f = roter(T, 3000, 0, 9); f.zu = 200; N.schritt(t, still); assert.ok(f.x > 2900); f.zu = 0; const fern = f.x; N.schritt(t, still, eng); assert.equal(f.x, fern); const r = Stand.lesen(Stand.schreiben(t), 1); assert.equal(r.meldung, ''); N.schritt(r.stand, still); assert.ok(imBild(r.stand.nacht, nurRot(r.stand.nacht)[0]));
});
test('Rote Glut: Liegt der Stein 30 Sekunden am Stück nicht im Bild, springt er auch von nahem hinein. Jeder Blick auf ihn setzt die Zeit zurück', () => {
  const geduld = N.GLUT.geduld; assert.equal(geduld, 900);
  const s = mitGlut(0), S = s.nacht, z = roter(S, 700, 0, 50), warte = n => { for (let i = 0; i < n; i++) N.schritt(s, still); }; warte(geduld - 1); assert.equal(z.x, 700); warte(1); assert.ok(imBild(S, z)); assert.deepEqual([z.n, z.fort, S.erf], [50, 0, 0]);
  const da = [z.x, z.y]; warte(geduld + 5); assert.deepEqual([z.x, z.y], da, 'im Bild bleibt er liegen');
  const t = mitGlut(0), T = t.nacht, f = roter(T, 700, 0, 5), geh = n => { for (let i = 0; i < n; i++) N.schritt(t, still); }; geh(geduld - 5); f.x = f.ax = T.x + 300; geh(1); assert.equal(f.fort, 0); f.x = f.ax = T.x + 700; geh(geduld - 1); assert.equal(f.x, T.x + 700);
  const r = Stand.lesen(Stand.schreiben(t), 1); assert.equal(r.meldung, ''); N.schritt(r.stand, still); assert.ok(imBild(r.stand.nacht, nurRot(r.stand.nacht)[0]), 'der Zähler steht im Spielstand');
});
test('Rote Glut: Er landet immer ganz im freien Bild, nie in ihrer Reichweite, auf ihrem Weg oder auf etwas anderem', () => {
  const bilder = [N.BILD, { l: -325, r: 325, o: -300, u: 260, meiden: [] }, { l: -325, r: 325, o: -520, u: 480, meiden: [{ x: 300, y: 0, r: 70 }, { x: -200, y: 300, r: 70 }] }]; let n = 0;
  for (const bild of bilder) for (const arm of [0, 0.5]) for (let i = 0; i < 48; i++) {
    const s = mitGlut(0), S = s.nacht, w = i / 48 * Math.PI * 2; S.W.sammeln = arm; S.lx = Math.cos(i * 1.7); S.ly = Math.sin(i * 1.7); const z = roter(S, Math.cos(w) * 1500, Math.sin(w) * 1500, 4);
    S.orte = [{ art: 'truhe', x: S.x + 260, y: S.y + 40 }, { art: 'fenster', x: S.x - 250, y: S.y - 100, element: 'eis', birgt: '', nr: 1, waechter: 1, ganz: false }]; N.sammeln(S, [], bild); n++;
    const x = z.x - S.x, y = z.y - S.y, d = Math.hypot(x, y); assert.ok(imBild(S, z, bild)); assert.ok(d > N.SAMMELN * (1 + arm) + 30 && d <= N.GLUT.umkreis); assert.ok(x * S.lx + y * S.ly <= 0 || Math.abs(x * S.ly - y * S.lx) >= N.SAMMELN * (1 + arm), 'nicht auf ihrem Weg');
    assert.ok(Math.hypot(x - 260, y - 40) >= 95); assert.ok(Math.hypot(x + 250, y + 160) >= 150); for (const m of bild.meiden) assert.ok(Math.hypot(x - m.x, y - m.y) >= m.r);
  }
  assert.equal(n, 288);
});
test('Rote Glut: Drei Größen nach dem Bedarf bei der Entstehung. Ein großer Stein bringt mehrere Aufstiege, auch über Speichern und Laden, und keiner zählt doppelt', () => {
  const s = mitGlut(400, [[0, 1000], [0, 990], [0, 980], [0, 970]]), S = s.nacht, B = N.bedarf(8), groessen = []; [Math.ceil(B / 2) - 1, 1, B - Math.ceil(B / 2), 3000].forEach((n, i) => { S.funde[i].n = n; }); for (let i = 0; i < 4; i++) { fallen(s, [1]); groessen.push(nurRot(S)[0].groesse); } const [z] = nurRot(S); assert.equal(z.bezug, B); assert.deepEqual(groessen, [1, 2, 3, 3]);
  const jung = mitGlut(400); jung.nacht.stufe = 1; fallen(jung, [2]); assert.equal(nurRot(jung.nacht)[0].bezug, 18, 'mindestens 18');
  const vor = summe(S), wert = z.n; S.funde = S.funde.filter(f => f === z); const rest = vor - summe(S); S.x = z.x - 70; S.y = z.y; let ev = []; for (let i = 0; i < 40 && S.phase === 'lauf'; i++) ev = ev.concat(N.schritt(s, { x: 1, y: 0 })); assert.deepEqual(ev.filter(e => e.a === 'glut' && e.rot).map(e => [e.rot, e.n]), [[3, wert]]); assert.equal(S.phase, 'karten'); assert.ok(S.offen >= 3); assert.equal(summe(S), vor - rest);
  const r = Stand.lesen(Stand.schreiben(s), 1), R = r.stand.nacht; assert.equal(r.meldung, ''); assert.equal(R.offen, S.offen); assert.equal(R.stufe, S.stufe); let n = 0; while (R.phase === 'karten' && n < 99) { N.waehlen(r.stand, 0); n++; } assert.equal(n, S.offen); assert.equal(summe(R), vor - rest); N.schritt(r.stand, still); assert.equal(summe(R), vor - rest);
});
test('Rote Glut: In ganzen Nächten geht nichts verloren und nichts zählt doppelt', () => {
  for (let i = 0; i < 4; i++) {
    const s = Stand.neu(i), S = N.neu(s, i * 7 + 1, Zb.LISTE[i * 3]), weg = anfaenger(i); let erzeugt = 0;
    const boden = () => S.funde.reduce((a, f) => a + (f.art === 'glut' ? f.n : 0), 0), bekommen = () => { let n = S.erf; for (let k = 1; k < S.stufe; k++) n += N.bedarf(k); return n; }; let vor = 0, gut = 0;
    while (S.zeit < 1800 * 6) {
      if (S.phase === 'karten') { N.waehlen(s, 0); continue; } if (S.phase === 'ende') break; S.leben = S.W.leben; const fuelle = S.segen.fuelle > N.DT ? 2 : 1, ev = N.schritt(s, S.zeit % 900 < 450 ? weg(S) : { x: Math.cos(S.zeit / 60), y: Math.sin(S.zeit / 60) }); if (S.phase === 'ende') break;
      const jetzt = boden(), auf = ev.filter(e => e.a === 'glut').reduce((a, e) => a + e.n / fuelle, 0), neu = jetzt - vor + auf; assert.ok(neu > -1e-6, 'Glut verschwindet'); erzeugt += neu; gut += ev.filter(e => e.a === 'glut').reduce((a, e) => a + e.n, 0); vor = jetzt; assert.ok(N.liegend(S) <= 400); assert.ok(S.funde.filter(f => f.rot && !f.zu).length <= 1); assert.ok(Math.abs(bekommen() - gut) < 1e-6, 'gutgeschrieben wird genau, was ankam');
    }
    assert.ok(erzeugt > 500);
  }
});
test('Neu mischen bringt nie dasselbe Ergebnis, solange andere Karten möglich sind', () => {
  const gleich = (a, b) => a.length === b.length && a.every(id => b.includes(id));
  for (let i = 0; i < 60; i++) {
    const s = stille(i + 1, 'feuerball'), S = s.nacht, mischen = was => { S.mischen = 1; const vor = S.wahl.slice(); assert.ok(N.mischen(s)); assert.ok(!gleich(vor, S.wahl), `${was}: ${vor} → ${S.wahl}`); return S.wahl.filter(id => !vor.includes(id)).length; };
    S.offen = S.truhen = 1; N.aufstiegLegen(s); assert.equal(mischen('Anfang'), 2, 'beide schlafenden Zauber sind neu');
    // Vier wache Zauber, alle können steigen: Die vierte Karte muss dabei sein
    setzen(s, { raenge: { feuerball: 1, frostwelle: 2, weihwasser: 1, kettenblitz: 3 } }); S.W.vierte = 0; N.aufstiegLegen(s, 3); assert.equal(mischen('vier Zauber'), 1); N.truheLegenKarten(s); assert.equal(mischen('Truhe'), 3);
    // Geht nichts anderes, bleibt es dabei
    setzen(s, { raenge: { feuerball: 8, frostwelle: 8, weihwasser: 8, kettenblitz: 7 } }); N.aufstiegLegen(s, 3); S.mischen = 1; const vor = S.wahl.slice(); assert.equal(N.andereKarten(s), false); assert.equal(N.mischen(s), false); assert.deepEqual([S.wahl, S.mischen], [vor, 1], 'kostet nichts');
    setzen(s, Object.assign(reif('feuerball'), { orte: [offenesFenster()], offen: 0, truhen: 0 })); N.weiter(s); assert.equal(N.andereKarten(s), false, 'beide liegen schon da');
  }
});
test('Einkreisung: dichter Kreis, zieht sich langsam zu, hält sie auf und löst sich auf, wenn sie draußen ist', () => {
  const beginnen = () => { const s = stille(4), S = s.nacht; S.W.zauber = {}; S.gegner = []; S.stufe = 900; S.zeit = 18.5 * 1800; Object.assign(S.regie, { i: N.REGIE[0].findIndex(r => r[1] === 'kreis'), naechste: 1e4, schrein: 1e4 }); N.schritt(s, still); const im = () => S.gegner.filter(e => e.ring !== undefined);
    // Keiner taucht im Bild auf: Der Kreis beginnt außerhalb und ist in wenigen Sekunden da
    const B = G.Regie.SCHIRM; assert.ok(im().every(e => Math.abs(e.x) - e.r > B.x || e.y + e.r < -B.oben || e.y - e.r > B.unten), 'außerhalb des Bildes'); let t = 0; while (S.regie.ring.r > N.RING.von) { S.leben = S.W.leben; N.schritt(s, still); t++; } assert.ok(t * N.DT > 1.5 && t * N.DT < 3, 'Anmarsch ' + t * N.DT); return { s, S, im }; };
  const { s, S, im } = beginnen(); assert.equal(im().length, N.RING.zahl); assert.ok(S.regie.ring.r > N.RING.von - 6);
  const luecke = () => { const g = im().sort((a, b) => a.ring - b.ring); return Math.max(...g.map((e, i) => { const o = g[(i + 1) % g.length]; return Math.hypot(e.x - o.x, e.y - o.y); })); }; assert.ok(luecke() < 2 * (im()[0].r + 11), 'niemand passt hindurch');
  // Sie läuft nach rechts gegen die Wand und kommt nicht durch
  for (let i = 0; i < 200; i++) { S.leben = S.W.leben; N.schritt(s, { x: 1, y: 0 }); } assert.ok(S.regie.ring); assert.ok(S.x < S.regie.ring.r && S.x > S.regie.ring.r - 60, 'steht an der Wand'); assert.ok(luecke() < 58);
  { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.deepEqual(r.stand.nacht.regie.ring, S.regie.ring); const kaputt = JSON.parse(Stand.schreiben(s)); kaputt.nacht.regie.ring.r = 'x'; assert.equal(Stand.lesen(JSON.stringify(kaputt), 1).stand.nacht, null); }
  // Eine Lücke genügt, dann löst er sich auf
  for (const e of im()) if (Math.abs(e.y - S.y) < 90 && e.x > 0) e.leben = 0; for (let i = 0; i < 60 && S.regie.ring; i++) { S.leben = S.W.leben; N.schritt(s, { x: 1, y: 0 }); } assert.ok(!S.regie.ring, 'ausgebrochen'); assert.ok(im().length > 40);
  // Wer nichts tut, steht am Ende im engen Kreis, dann läuft jeder wieder für sich
  const b = beginnen(); let zeit = 0; while (b.S.regie.ring) { b.S.leben = b.S.W.leben; N.schritt(b.s, still); zeit++; } assert.ok(zeit > 300 && zeit < 420); for (let i = 0; i < 150; i++) { b.S.leben = b.S.W.leben; N.schritt(b.s, still); } assert.ok(b.im().some(e => Math.hypot(e.x - b.S.x, e.y - b.S.y) < 60), 'rücken nach');
});
// Vom Nutzer, 02.01.2027: „Die Kombination aus zähen Gegnern und Blütenmauer ist da wohl das Konzept“
test('Level 1: Eine Wand kreist sie ein, hält eine halbe Minute und zerfällt dann, ohne jemanden zurückzulassen', () => {
  const wande = N.REGIE[0].filter(r => r[1] === 'wand').map(r => r[0]); assert.deepEqual(wande, [6.25, 10.25, 15.25]);
  for (const m of wande) {
    const s = stille(4), S = s.nacht; S.W.zauber = {}; S.gegner = []; S.stufe = 20; S.zeit = m * 1800 - 1; S.regie.phase = N.phase(m); S.regie.i = N.REGIE[0].findIndex(r => r[0] === m); S.leben = S.W.leben = 1e9; const im = () => S.gegner.filter(e => e.ring !== undefined);
    const ev = N.schritt(s, still); assert.ok(ev.some(e => e.a === 'ansage' && e.was === 'wand')); assert.equal(im().length, N.RING.wand.zahl); const g = im(), B = G.Regie.SCHIRM; assert.ok(g.every((e, i) => { const o = g[(i + 1) % g.length]; return Math.hypot(e.x - o.x, e.y - o.y) < 2 * (e.r + 11); }), 'von Anfang an lückenlos'); assert.ok(g.every(e => Math.abs(e.x) - e.r > B.x || e.y + e.r < -B.oben || e.y - e.r > B.unten), 'keiner erscheint im Bild'); assert.equal(im()[0].voll, N.RING.wand.leben * 20); assert.ok(N.RING.wand.leben < G.Regie.JE_STUFE.kreis, 'weniger zäh als die späte');
    { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.deepEqual(r.stand.nacht.regie.ring, S.regie.ring); const k = JSON.parse(Stand.schreiben(s)); k.nacht.regie.ring.wand = 'x'; assert.equal(Stand.lesen(JSON.stringify(k), 1).stand.nacht, null); }
    const fremd = N.gegnerNeu(S, 'daemon', 200, 0).nr; let t = 0, ende = null; while (S.regie.ring) { const l = N.schritt(s, still); t++; if (!ende) ende = l.find(e => e.a === 'zerfallen') || null; } assert.ok(Math.abs(t * N.DT - 30) < 1, 'Minute ' + m + ': ' + t * N.DT);
    assert.equal(im().length, 0); assert.equal(ende.orte.length, N.RING.wand.zahl); assert.ok(S.gegner.some(e => e.nr === fremd), 'die anderen bleiben'); assert.equal(S.besiegt, 0, 'zerfallen heißt nicht besiegt');
  }
});
test('Level 1: Eine Wolke schiebt gewöhnliche Gegner mit, auch auf sie zu. Anführer, Endgegner und der stehende Kreis bleiben, wo sie sind', () => {
  const weit = (art, mehr, mit = true) => { const s = stille(3), S = s.nacht; S.W.zauber = {}; S.leben = S.W.leben = 1e9; if (mehr && mehr.ring !== undefined) S.regie.ring = { x: 0, y: 0, r: 1e4 }; const e = N.gegnerNeu(S, art, 0, -300, mehr && mehr.elite); Object.assign(e, { v: 0 }, mehr && mehr.ring !== undefined ? { ring: mehr.ring } : {});
    if (mit) for (let i = 0; i < 24; i++) { const f = N.gegnerNeu(S, 'fledermaus', (i % 6 - 2.5) * 16, -420 - Math.floor(i / 6) * 22); Object.assign(f, { zug: Math.PI / 2, v: G.Regie.ZUG.tempo }); } const y = e.y; for (let i = 0; i < 45; i++) N.schritt(s, still); return e.y - y; };
  for (const art of ['skelett', 'gargoyle', 'ritter']) assert.ok(weit(art) > 60, art + ' ' + weit(art)); assert.ok(Math.abs(weit('skelett', null, false)) < 1, 'ohne Wolke steht es');
  assert.ok(weit('daemon', { elite: 'flink' }) < weit('skelett') / 3, 'ein Anführer wird nur wie immer beiseitegedrückt'); assert.ok(weit('gargoyle', { ring: 0 }) < 20, 'der Kreis hält'); for (const art of ['gespenst', 'engel']) assert.equal(weit(art), 0, art);
});
test('Talente in der Nacht: Schutzschleier, Dicke Haut, Freie Wahl, Goldene Hand, Langer Arm, Wissensdurst, Leichtfuß', () => {
  const s = umringt(12, { schonfrist: 0.25 }), S = s.nacht, wann = []; for (let t = 0; t < 60; t++) { const vor = S.leben; N.schritt(s, still); if (S.leben < vor) wann.push(t); }
  assert.ok(wann.length >= 3 && wann.length <= 5, wann.join()); for (let i = 1; i < wann.length; i++) assert.ok((wann[i] - wann[i - 1]) * N.DT >= N.SCHONFRIST + 0.25 - 1e-9);
  // Dicke Haut nimmt jedem Treffer einen festen Betrag, mindestens eins kommt durch, und ganz schwache werden nie stärker. Dornen hat sie keine
  const treffer = (schutz, kraft) => { const d = umringt(3, { schutz }), D = d.nacht; for (const e of D.gegner) e.s = kraft; N.schritt(d, still); assert.ok(D.gegner.every(e => e.leben === e.voll)); assert.deepEqual(D.schadenNach, {}); return Math.round((1000 - D.leben) * 1e6) / 1e6; };
  assert.deepEqual([[0, 10], [3, 10], [3, 3], [3, 0.5]].map(x => treffer(...x)), [10, 7, 1, 0.5]);
  const mit = talente => stille(3, '', { talente }), m = mit({ mischen: 3 }); assert.equal(m.nacht.mischen, N.MISCHEN + 3);
  const geh = (talente, art, x, n) => { const q = mit(talente), Q = q.nacht; Q.funde = [{ art, x, y: 0, ax: x, ay: 0, zu: 0, n, seit: 0 }]; for (let i = 0; i < 30; i++) N.schritt(q, still); return Q; };
  assert.equal(geh({}, 'gold', 5, 100).gold, 100); assert.equal(geh({ gold: 5 }, 'gold', 5, 100).gold, 150); assert.equal(geh({}, 'glut', 80, 2).erf, 0); assert.equal(geh({ sammeln: 2 }, 'glut', 80, 2).erf, 2); assert.ok(Math.abs(geh({ erfahrung: 5 }, 'glut', 5, 2).erf - 2.3) < 1e-9);
  const t = mit({ tempo: 2 }); N.schritt(t, { x: 1, y: 0 }); assert.ok(Math.abs(t.nacht.x - N.LAUF / 30 * 1.1) < 1e-9);
});

test('Wiederkehr: einmal je Nacht aufstehen, mit halbem Leben', () => {
  {
    const s = stille(9, '', { talente: { wiederkehr: 1 } }), S = s.nacht; S.leben = -5; const ev = N.schritt(s, still); assert.ok(ev.some(e => e.a === 'wiederkehr')); assert.equal(S.leben, S.W.leben * 0.5); assert.ok(S.schon > 1);
    S.leben = -5; N.schritt(s, still); assert.equal(S.phase, 'ende'); assert.equal(S.ergebnis.sieg, false);
  }
  const s = stille(9), S = s.nacht; S.leben = -5; N.schritt(s, still); assert.equal(S.phase, 'ende', 'ohne Talent ist es aus');
});

test('Geschosse bleiben sparsam, und ihre Trefferzone ist kleiner als die Zauberin', () => {
  for (const seed of [1, 2, 3]) { const s = nacht(seed), S = s.nacht, weg = zufallslauf(seed); S.zeit = 30 * 60 * 6; S.regie.i = 7; let meiste = 0; for (let i = 0; i < 30 * 60; i++) { if (S.phase === 'karten') N.waehlen(s, 0); else N.schritt(s, weg()); S.leben = S.W.leben; meiste = Math.max(meiste, S.feind.length); } assert.ok(meiste <= 24, 'zugleich: ' + meiste); }
  const knapp = y => { const s = stille(3), S = s.nacht; S.feind.push({ x: -60, y, ax: -60, ay: y, vx: 150, vy: 0, s: 10, rest: 2, von: 'succubus::dorn' }); for (let i = 0; i < 30; i++) N.schritt(s, still); return S.erlitten['succubus::dorn'] != null; }; assert.equal(knapp(N.TREFFER - 2), true); assert.equal(knapp(N.TREFFER + 2), false);
});

test('Innehalten: Nach ihrem Treffer bleiben Anführer und Wächter eine Sekunde stehen, gewöhnliche Gegner nicht', () => {
  const lauf = (art, elite, mehr, zug) => { const s = stille(5, '', {}), S = s.nacht; S.gegner = []; S.leben = S.W.leben = 1e6; const e = N.gegnerNeu(S, art, S.x + 12, S.y, elite); Object.assign(e, mehr, { voll: 1e9, leben: 1e9 }); const treffer = [], ab = []; for (let i = 0; i < 45; i++) { const vor = S.leben, x = e.x; const ev = N.schritt(s, zug); if (ev.some(q => q.a === 'verletzt')) treffer.push(i); else if (treffer.length) ab.push(Math.abs(e.x - x)); if (S.leben < vor && e.elite) assert.equal(e.z, 0, 'ein Sprung ist zu Ende'); } return { S, e, treffer, ab }; };
  const flucht = { x: -1, y: 0 };
  for (const [art, mehr] of [['vampir', {}], ['vampir', { z: 2, t: 0, w: Math.PI }], ['gargoyle', { waechter: true }]]) {
    const { S, e, treffer, ab } = lauf(art, 'flink', mehr, flucht); assert.equal(treffer.length, 1, art + ': ein einziger Treffer'); assert.ok(ab.slice(0, 28).every(d => d < 1e-9), art + ' steht'); assert.ok(ab.slice(-5).every(d => d > 0), art + ' läuft wieder'); assert.ok(Math.abs(e.x - S.x) > 100, 'sie ist entkommen');
  }
  assert.ok(lauf('daemon', undefined, {}, flucht).ab[0] > 0, 'ein gewöhnlicher Gegner läuft weiter');
});

test('Auswertung: weist darauf hin, wenn Wächter und Anführer zugleich da waren', () => {
  const { zugleich } = require('../werkzeuge/auswertung'), nacht = (e, h = []) => ({ e, h, t: 300 });
  assert.deepEqual(zugleich(nacht([[173, 'waechter'], [180, 'anfuehrer']], [[190, 'vampir:anfuehrer:nah', 25], [191, 'daemon::nah', 8]])), [[180, 300, 25]]);
  assert.deepEqual(zugleich(nacht([[180, 'anfuehrer'], [207, 'besiegt', 'gargoyle'], [213, 'waechter'], [253, 'besiegt', 'gargoyle'], [253, 'fenster', 'wahl'], [299, 'anfuehrer']])), [], 'nacheinander ist kein Hinweis');
  assert.deepEqual(zugleich(nacht([[180, 'anfuehrer'], [190, 'waechter'], [200, 'waechter'], [250, 'besiegt', 'gargoyle'], [250, 'fenster', 'wahl'], [260, 'besiegt', 'daemon']])), [[190, 250, 0]], 'der besiegte Wächter ist nicht der Anführer');
  assert.deepEqual(zugleich(nacht([[180, 'anfuehrer', 'daemon gluehend'], [225, 'erloschen'], [230, 'waechter']])), [], 'der erloschene ist fort');
});
test('Sprung eines Vampirs: Die Richtung steht fest, sobald er sich duckt. Wer nach 0,3 Sekunden zur Seite läuft, entkommt auch aus der Nähe und verlangsamt', () => {
  for (const eigenart of N.EIGENART) for (const weit of [80, 120, 160]) for (const waechter of [false, true]) {
    const s = Stand.neu(3); N.neu(s, 4, 'feuerball'); const S = s.nacht; Object.assign(S.regie, { naechste: 1e4, schrein: 1e4, i: 99 }); S.zeit = 30 * 60 * 9; const e = N.gegnerNeu(S, 'vampir', weit, 0, eigenart); Object.assign(e, { waechter, t: 9, leben: 1e9, voll: 1e9 });
    let seit = 0, w = null, sprang = false; for (let i = 0; i < 90 && !(sprang && e.z === 0); i++) { S.takt.feuerball = 99; S.gegner = [e]; S.feind = []; if (e.z) seit++; N.schritt(s, { x: 0, y: seit > 9 ? 1 : 0 }); if (e.z) { if (w == null) w = e.w; assert.equal(e.w, w, 'fest'); } if (e.z === 2) sprang = true; }
    assert.ok(sprang); assert.equal(S.erlitten['vampir:' + (waechter ? 'waechter' : 'anfuehrer') + ':wucht'], undefined, `${eigenart} aus ${weit}`);
  }
});
test('Protokoll: nennt bei Anführern und Wächtern Art und Eigenart', () => {
  const s = Stand.neu(3); N.neu(s, 4, 'feuerball'); const P = G.Protokoll.neu(s, 'r', 'v1'), S = s.nacht; S.zeit = 30 * 125; for (let i = 0; i < 90; i++) { S.leben = S.W.leben; G.Protokoll.schritt(P, s, N.schritt(s, still)); } const z = P.e.find(e => e[1] === 'anfuehrer'); assert.match(z[2], /^daemon (flink|dornig|eisig)$/);
  G.Protokoll.schritt(P, s, [{ a: 'waechter', x: 0, y: 0, art: 'vampir', eigenart: 'eisig' }]); assert.deepEqual(P.e[P.e.length - 1].slice(1), ['waechter', 'vampir eisig']);
});
test('Protokoll: zählt rote Steine, ihre Glut und was liegen blieb', () => {
  const s = stille(3), S = s.nacht; S.stufe = 200; S.funde = [[5, 40, 3], [6, 10], [9, 7, 1], [300, 25, 2]].map(([x, n, g]) => Object.assign({ art: 'glut', x: S.x + x, y: S.y, ax: x, ay: 0, zu: 0, n }, g ? { rot: true, groesse: g, bezug: 100 } : {}));
  const P = G.Protokoll.neu(s, 'r', 'v1'); for (let i = 0; i < 20; i++) G.Protokoll.schritt(P, s, N.schritt(s, still)); assert.deepEqual(G.Protokoll.ende(P, s, null).rot, [2, 47, 57, 25, 1]);
  const alt = G.Protokoll.neu(s, 'r', 'v1'); alt.art = 1; assert.equal(G.Protokoll.lesen(alt, s), null, 'ein laufendes Protokoll aus der alten Fassung beginnt neu');
});
test('Auswertung: Nächte aus der Zeit mit zwei Linsen bleiben lesbar', () => {
  const alt = { art: 1, id: 'a', nr: 3, f: 'v1.0.50', grad: 0, beginn: 'feuerball', tal: {}, ab: 0, aus: 'tot', t: 300, stufe: 9, besiegt: 500, anf: 2, gold: 90, rang: { feuerball: 5 }, form: { feuerball: 'sternenfall' }, linsen: { feuerball: ['bannlinse', 'streulinse'] }, scha: { feuerball: 900 }, erl: {}, liegt: { truhe: 0, fenster: 0, glut: 3 }, trank: [0, 0], geht: 80, z: [], k: [], h: [], e: [] };
  const { auspacken, bericht } = require('../werkzeuge/auswertung'), l = auspacken('glutnacht-0:' + Buffer.from(JSON.stringify([alt])).toString('base64url')); assert.equal(l.length, 1); assert.match(bericht(l, true), /sternenfall R5 \[bannlinse\+streulinse\] 900 \(3\/s\)/);
});
test('Protokoll: liest nur mit, stimmt mit der Nacht überein und kommt beim Auswerten unverändert an', () => {
  const spielen = mit => {
    const s = Stand.neu(11); s.profil.talente = { schaden: 2, regen: 1 }; N.neu(s, 77, 'feuerball'); s.nacht.raenge.feuerball = 6; N.werteNeu(s); const P = mit && G.Protokoll.neu(s, 'abc', 'v1'), S = s.nacht;
    for (let i = 0; i < 30 * 60 * 30 && S.phase !== 'ende'; i++) {
      if (S.phase === 'karten') { if (S.mischen && i % 3 === 0) { const { wahl, aus } = S, glut = N.gluehende(S); N.mischen(s); if (P) G.Protokoll.karte(P, s, aus, wahl, -1, glut); } const { wahl, aus } = S, glut = N.gluehende(S), n = i % wahl.length; assert.ok(N.waehlen(s, n)); if (P) G.Protokoll.karte(P, s, aus, wahl, n, glut); continue; }
      const ev = N.schritt(s, Object.assign({ zuenden: S.hand[0] }, G.KI.spieler.bewegung(S))); if (P) G.Protokoll.schritt(P, s, ev);
    }
    return { s, P };
  };
  const ohne = spielen(false), { s, P } = spielen(true), S = s.nacht; assert.deepEqual(JSON.parse(JSON.stringify(S)), JSON.parse(JSON.stringify(ohne.s.nacht)), 'verändert die Nacht nicht');
  const roh = JSON.parse(JSON.stringify(P)), n = G.Protokoll.ende(roh, s, [59.6, 41.2, 150]), summe = Object.values(S.erlitten).reduce((a, x) => a + x.n, 0);
  assert.equal(n.t, Math.round(S.zeit / 30)); assert.equal(n.besiegt, S.besiegt); assert.equal(n.h.length, summe, 'jeder Treffer'); assert.equal(n.z.length, Math.floor(S.zeit / 1800) + 1); assert.deepEqual(n.fps, [60, 41, 150]);
  assert.ok(n.k.filter(k => k[3] >= 0).length >= S.stufe - 1); assert.ok(n.k.every(k => k[3] === -1 || k[2][k[3]])); assert.ok(n.k.some(k => k[3] === -1)); assert.equal(n.aus, S.ergebnis.sieg ? 'sieg' : 'tot'); assert.ok(n.geht > 50 && n.geht <= 100);
  const { auspacken, bericht } = require('../werkzeuge/auswertung'), zlib = require('zlib'), text = 'x\nglutnacht-1:' + zlib.deflateRawSync(JSON.stringify([n])).toString('base64url') + '\n';
  assert.deepEqual(auspacken(text + text), [JSON.parse(JSON.stringify(n))], 'doppelt gesendet zählt einmal'); assert.deepEqual(auspacken('glutnacht-0:' + Buffer.from(JSON.stringify([n])).toString('base64url')).length, 1); assert.deepEqual(auspacken('nichts da'), []); assert.match(bericht([n], true), /Nacht 1 .*Zauber:.*Nachglühen: lag bei \d+ von \d+ Aufstiegen dabei, \d+-mal genommen, sonst Stufe 8.*Karten:.*1 Nächte/s);
  const glut = n.k.filter(k => k.length > 4); assert.ok(glut.length); assert.ok(glut.every(k => 'ab'.includes(k[1]) && k.slice(4).every(i => k[2][i])), 'nennt die Karten, die glühten');
  // Ein laufendes Protokoll gilt nur für seine Nacht
  const t = Stand.neu(1); assert.equal(G.Protokoll.lesen(P, t), null); N.neu(t, 5, 'feuerball'); assert.equal(G.Protokoll.lesen(P, t), null, 'ist schon weiter als die Nacht'); const f = G.Protokoll.neu(t, 'x', 'v1'); assert.equal(G.Protokoll.lesen(f, t), f);
  for (const k of [null, 5, {}, { art: 2 }, Object.assign({}, f, { z: 3 })]) assert.equal(G.Protokoll.lesen(k, t), null);
  assert.match(G.Protokoll.kurz(n), /^Nacht 1, v1, Zwielicht, \d+\.\d\d min, /); assert.equal(G.Protokoll.ende(G.Protokoll.neu(t, 'y', 'v1'), t, null, 'Fehler: ' + 'x'.repeat(900)).fehler.length, 400);
});
test('Die erste Minute ist ruhig, danach wird es stetig voller und die Gegner stärker', () => {
  const s = nacht(11), S = s.nacht, da = []; for (let i = 1; i <= 2700; i++) { S.leben = S.W.leben; S.erf = 0; S.takt.feuerball = S.takt[Object.keys(S.raenge)[0]] = 1e4; N.schritt(s, { x: 0, y: 0 }); if (i % 900 === 0) da.push(S.gegner.filter(e => !e.elite).length); }
  assert.ok(da[0] < da[1] && da[1] < da[2] && da[0] < 50, 'auch ohne einen Treffer füllt es sich nur langsam: ' + da);
  const { VERLAUF: V, DICHTE: D, PHASEN } = G.Regie; for (let i = 1; i < V.length; i++) { assert.ok(V[i][0] > V[i - 1][0]); for (let k = 1; k <= 3; k++) assert.ok(V[i][k] >= V[i - 1][k], 'Zeile ' + i + ' Spalte ' + k); }
  // Jede Phase beginnt leerer, als die vorige aufhört, und wird voller als sie
  for (let i = 1; i < D.length; i++) assert.ok(D[i][0] > D[i - 1][0]); const voll = p => Math.max(...D.filter(z => z[0] >= PHASEN[p].ab && z[0] < G.Regie.phasenende(p)).map(z => z[1]));
  for (let p = 1; p < PHASEN.length; p++) { assert.ok(N.verlauf(PHASEN[p].ab).hoechst < voll(p - 1), 'Phase ' + p); assert.ok(voll(p) > voll(p - 1), 'Phase ' + p); }
});
// Vom Nutzer, 02.01.2027: Gewöhnliche Gegner sind in Level 1 immer gleich stark. Schwerer wird es durch stärkere Arten
test('Level 1: Jede gewöhnliche Art hat die ganze Nacht dasselbe Leben, denselben Schaden und dasselbe Tempo, ohne Streuung', () => {
  const R = G.Regie, s = nacht(5), S = s.nacht, da = {}; for (const a in N.ARTEN) for (const m of [1, 7.5, 13, 19.9]) assert.deepEqual(N.staerke(S, a, m), N.staerke(S, a, 0), a);
  for (let i = 0; i < 30 * 60 * 20 - 5; i++) {
    S.leben = S.W.leben; S.erf = 0; S.zeit % 300 === 0 && (S.gegner = S.gegner.filter(e => e.elite)); for (const id in S.raenge) S.takt[id] = 1e4; if (S.phase === 'karten') { N.waehlen(s, 0); continue; } N.schritt(s, { x: Math.cos(i / 200), y: Math.sin(i / 200) });
    for (const e of S.gegner) if (!e.elite && e.ring === undefined && e.zug === undefined && e.art !== 'sarg') (da[e.art] = da[e.art] || new Set()).add([e.voll, e.s, e.v].join());
  }
  assert.deepEqual(Object.keys(da).sort(), Object.keys(N.ARTEN).filter(a => a !== 'engel' && a !== 'sarg').sort(), 'alle Arten kommen vor'); for (const a in da) assert.equal(da[a].size, 1, a + ': ' + [...da[a]].join(' | '));
  // Die Arten unterscheiden sich im Tempo, aber keine holt die Zauberin ein. Umgefärbte sind größer und viel stärker als ihr Vorbild
  const w = a => N.staerke(S, a, 0); assert.ok(new Set(Object.keys(da).map(a => w(a).v)).size >= 8); for (const a in da) assert.ok(w(a).v < N.LAUF * 0.85, a);
  for (const [neu, alt] of [['aschdaemon', 'daemon'], ['blutfledermaus', 'fledermaus'], ['lavagargoyle', 'gargoyle'], ['fuerst', 'vampir']]) { assert.ok(w(neu).leben >= 2 * w(alt).leben && w(neu).s > w(alt).s && w(neu).v >= w(alt).v, neu); assert.ok(N.ARTEN[neu].r > N.ARTEN[alt].r, neu); }
  // Kein Anführer vor Minute 10 tötet mit einem Treffer, auch nicht im Sprung
  for (const k of R.JE_STUFE.kommt.filter(k => k.ab < 10)) for (const a of k.wer) assert.ok(w(a).s * N.ANFUEHRER.schaden * (N.ARTEN[a].wucht || 1) < 100, a);
  // In den anderen Leveln bleibt es, wie es war
  const z = nacht(5, '', { grad: 1, freierGrad: 1 }).nacht; assert.ok(N.staerke(z, 'daemon', 15).leben > 20 * N.staerke(z, 'daemon', 1).leben); assert.ok(!N.festes(z) && N.festes(S));
});
test('Level 1: Anführer, Wächter, Endgegner, Sarg und Einkreisung richten ihr Leben nach der Stufe, in der sie erscheinen, ihr Schaden bleibt fest', () => {
  const R = G.Regie, wer = { anfuehrer: S => N.gegnerNeu(S, 'daemon', 90, 0, 'flink'), engel: S => N.gegnerNeu(S, 'engel', 90, 0), sarg: S => { N.sargStellen(S, []); return S.gegner[S.gegner.length - 1]; } };
  const messen = (fn, stufe) => { const s = stille(3), S = s.nacht; S.stufe = stufe; const e = fn(S); return [e.voll, e.leben, e.s]; };
  for (const k in wer) { const [a, , s1] = messen(wer[k], 5), [b, l, s2] = messen(wer[k], 20); assert.ok(Math.abs(b / a - 4) < 1e-9, k); assert.equal(l, b, k); assert.equal(s1, s2, k); }
  const kreis = stufe => { const s = stille(3), S = s.nacht; S.stufe = stufe; S.zeit = 18.5 * 1800; S.regie.i = N.REGIE[0].findIndex(r => r[1] === 'kreis'); N.schritt(s, still); return S.gegner.filter(e => e.ring !== undefined)[0]; }; assert.ok(Math.abs(kreis(30).voll / kreis(10).voll - 3) < 1e-9); assert.equal(kreis(30).s, kreis(10).s);
  // Steigt sie danach auf, ändert sich an ihnen nichts mehr
  const s = stille(3), S = s.nacht; S.stufe = 10; const e = N.gegnerNeu(S, 'gargoyle', 200, 0, 'flink'), voll = e.voll; S.stufe = 20; N.schritt(s, still); assert.equal(e.voll, voll);
});
test('Level 1: Wellen wechseln zwischen ruhig und Flut, und stärkere Arten kommen nach und nach', () => {
  const W = G.Regie.WELLEN[0], erst = {}; W.forEach((w, i) => { assert.equal(w.ab, i, 'jede Minute eine'); assert.ok(w.mindest < N.GRENZE.welle); assert.ok(!i || w.takt <= W[i - 1].takt, 'der Takt wird nie langsamer'); for (const a in w.aus) { assert.ok(N.ARTEN[a], a); if (!(a in erst)) erst[a] = i; } });
  assert.deepEqual([W[0].takt, W[19].takt], [1, 0.1]); for (const i of [9, 14]) assert.ok(W[i].mindest < W[i - 1].mindest * 0.6, 'in Minute ' + i + ' ist erst einmal Ruhe'); for (const i of [11, 17]) assert.ok(W[i].mindest >= 250 && W[i].front, 'Flut in Minute ' + i);
  const folge = ['skelett', 'gargoyle', 'succubus', 'aschdaemon', 'werwolf', 'vampir', 'lavagargoyle', 'ritter', 'fuerst'].map(a => erst[a]); assert.deepEqual(folge, folge.slice().sort((a, b) => a - b));
  // Der Bogen: Auf jede Wand folgen ein Anführer und eine Flut von Schwachen, am Ende steht das Wolkenfinale
  const zaeh = w => { let z = 0, alle = 0; for (const a in w.aus) { alle += w.aus[a]; if ((G.Regie.FEST[a] || N.ARTEN[a]).leben >= 200) z += w.aus[a]; } return z / alle; }, R = N.REGIE[0], SCHWACH = [7, 8, 11, 17];
  // Die Mauer versperrt den Weg erst, wenn die Zähen schon da sind (vom Nutzer, 02.01.2027)
  for (const [m] of R.filter(r => r[1] === 'wand')) { const k = Math.floor(m); assert.ok(zaeh(W[k]) > 0.15, 'Zähe bei der Mauer in Minute ' + m); assert.ok(m > k || zaeh(W[k - 1]) > 0.15, 'Die Zähen kommen vor der Mauer, Minute ' + m); }
  for (const [wand, danach, teil] of [[6, [7, 8], 0.15], [10, [11, 13], 0.25], [16, [17], 0.25]]) { assert.ok(zaeh(W[wand]) >= teil, 'Wand in Minute ' + wand + ': ' + zaeh(W[wand])); assert.ok(R.some(r => r[1] === 'anfuehrer' && r[0] > wand - 1 && r[0] < wand + 2), 'Belohnung nach Minute ' + wand); assert.ok(danach.every(m => zaeh(W[m]) <= 0.3), 'Ernte nach Minute ' + wand); } for (const m of SCHWACH) assert.ok(zaeh(W[m]) < 0.1, 'Minute ' + m);
  assert.deepEqual([W[19].zug[0], W[19].zug[2] >= 10, W[19].zug[3] <= 4], ['fledermaus', true, true]); assert.ok(W[19].zug[2] * W[19].zug[3] + 6 <= 60, 'die letzte Wolke kommt vor dem Endgegner');
  // Eine Wolke zieht geradeaus vorbei, folgt der Zauberin nicht und verschwindet
  const s = stille(3), S = s.nacht; N.ziehen(S, 'fledermaus', 30); assert.equal(S.gegner.length, 30); const w = S.gegner[0].zug, vor = S.gegner.map(e => [e.x, e.y]); S.leben = S.W.leben = 1e6; S.x += 250; for (let i = 0; i < 30; i++) N.schritt(s, still);
  S.gegner.slice(0, 5).forEach((e, i) => assert.ok(Math.abs(Math.atan2(e.y - vor[i][1], e.x - vor[i][0]) - w) < 0.2, 'gerade')); for (let i = 0; i < 300; i++) N.schritt(s, still); assert.equal(S.gegner.length, 0);
});
// Ablauf vom Nutzer, 02.01.2027, nach Vampire Survivors
test('Level 1: Unter der Mindestzahl füllt der nächste Takt sofort auf, darüber kommt je Takt einer von jeder Art, ab 300 keiner mehr und ab 500 gar nichts', () => {
  const { WELLEN: [W], GRENZE, WACHE } = G.Regie; assert.deepEqual(GRENZE, { welle: 300, alle: 500 });
  const stelle = m => { const s = stille(4), S = s.nacht; Object.assign(S.regie, { i: 99, schrein: 1e9, naechste: 0, phase: N.phase(m) }); S.zeit = m * 1800 + 60; S.gegner = []; S.W.zauber = {}; S.W.leben = S.leben = 1e9; return s; };
  const takt = s => { N.schritt(s, still); return s.nacht.gegner.length; }, warten = s => { s.nacht.regie.naechste = 0; return takt(s); };
  for (const m of [0, 4, 8, 11, 16]) {
    const s = stelle(m), S = s.nacht, arten = Object.keys(W[m].aus).length; assert.equal(takt(s), W[m].mindest, 'Minute ' + m + ': sofort die Mindestzahl');
    assert.ok(Math.abs(S.regie.naechste - W[m].takt) <= N.DT + 1e-9); assert.equal(takt(s), W[m].mindest, 'dazwischen keiner');
    S.gegner.splice(0, 7); assert.equal(warten(s), W[m].mindest, 'genau wieder aufgefüllt'); const nr = S.nr; assert.equal(warten(s), W[m].mindest + arten); assert.deepEqual(new Set(S.gegner.filter(e => e.nr >= nr).map(e => e.art)), new Set(Object.keys(W[m].aus)), 'einer von jeder Art');
    while (S.gegner.length < GRENZE.welle - 1) N.gegnerNeu(S, 'daemon', 300, 300); assert.equal(warten(s), GRENZE.welle); assert.equal(warten(s), GRENZE.welle, 'die Wellen ruhen');
  }
  // Jede Sekunde einer in Minute 0, zehnmal so viele in Minute 19
  const s = stelle(0); takt(s); for (let i = 0; i < 300; i++) takt(s); assert.ok(Math.abs(s.nacht.gegner.length - W[0].mindest - 10) <= 1, String(s.nacht.gegner.length));
  // Ereignisse und Anführer kommen auch dann noch, aber nie mehr als 500. Für den Endgegner ist immer Platz
  const v = stelle(11), V = v.nacht; while (V.gegner.length < GRENZE.welle) N.gegnerNeu(V, 'daemon', 300, 300); N.ziehen(V, 'gespenst', 60); assert.equal(V.gegner.length, 360); assert.ok(N.gegnerNeu(V, 'vampir', 300, 300, 'flink')); for (let i = 0; i < 6; i++) N.ziehen(V, 'gespenst', 60); assert.equal(V.gegner.length, GRENZE.alle); assert.equal(N.gegnerNeu(V, 'daemon', 0, 0), null);
  V.zeit = 20 * 1800; V.regie.i = N.REGIE[0].length - 1; N.schritt(v, still); assert.ok(V.gegner.some(e => e.art === 'engel')); assert.ok(V.gegner.length <= GRENZE.alle);
  // Ein wacher Wächter senkt die Mindestzahl und verdoppelt den Takt. Danach steigt beides über 20 Sekunden zurück
  const w = stelle(8), U = w.nacht; U.regie.wache = U.zeit; takt(w); assert.equal(U.gegner.length, Math.round(W[8].mindest * WACHE.hoechst)); assert.ok(Math.abs(U.regie.naechste - W[8].takt / WACHE.neue) <= 0.05);
});
// Weiten vom Nutzer, 02.01.2027
test('Level 1: Gegner erscheinen zufällig weit hinter dem Bildrand und verschwinden, wenn die Zauberin ihnen davonläuft. Anführer und Wächter bleiben ihr auf den Fersen', () => {
  const { ABSTAND, SCHIRM, WELLEN: [W] } = G.Regie; assert.deepEqual(ABSTAND, { von: 0.05, bis: 0.3, weg: 0.3 });
  const weit = (S, e) => Math.max(Math.abs(e.x - S.x) - SCHIRM.x, S.y - SCHIRM.oben - e.y, e.y - S.y - SCHIRM.unten) / N.BREITE;
  const stelle = (m, grad = 0) => { const s = stille(4); if (grad) { s.profil.freierGrad = 2; s.nacht.grad = grad; N.werteNeu(s); } const S = s.nacht; Object.assign(S.regie, { i: 99, schrein: 1e9, naechste: 0, phase: N.phase(m) }); S.zeit = m * 1800 + 60; S.gegner = []; S.W.zauber = {}; S.W.leben = S.leben = 1e9; return s; };
  // In jeder Welle sind sie über die ganze Spanne verteilt, an allen vier Seiten. Eine Wolke beginnt ganz hinter dem Rand
  for (let m = 0; m < 20; m++) {
    const S = stelle(m).nacht; G.Regie.regie(S, []); const l = S.gegner.filter(e => e.zug === undefined).map(e => weit(S, e)); assert.ok(l.length > W[m].mindest / 2);   // weniger als die Mindestzahl, wo Succubi zu viele wären
    assert.ok(Math.min(...l) > ABSTAND.von - 1e-6 && Math.max(...l) < ABSTAND.bis + 1e-6, `Minute ${m}: ${Math.min(...l)} bis ${Math.max(...l)}`);
    if (l.length > 50) for (let k = 0; k < 5; k++) { const teil = l.filter(x => Math.floor((x - 0.05) / 0.05 + 1e-9) === k).length / l.length; assert.ok(teil > 0.05 && teil < 0.4, `Minute ${m}, Streifen ${k}: ${teil}`); }
    if (m > 9) { const seiten = new Set(S.gegner.map(e => e.y < S.y - SCHIRM.oben ? 'oben' : e.y > S.y + SCHIRM.unten ? 'unten' : e.x < S.x ? 'links' : 'rechts')); assert.equal(seiten.size, 4, 'Minute ' + m); }
  }
  for (const nr of [0, 1]) { const S = stelle(3).nacht; N.ziehen(S, 'gespenst', 60, nr); assert.ok(S.gegner.every(e => weit(S, e) > ABSTAND.von - 1e-6 && weit(S, e) < ABSTAND.weg)); }
  // Knapp davor bleibt einer da, knapp dahinter verschwindet er, auf jeder Seite. Das zählt nicht als Sieg und lässt nichts zurück
  for (const [x, y] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) for (const [teil, da] of [[ABSTAND.weg - 0.02, true], [ABSTAND.weg + 0.02, false]]) {
    const s = stelle(6), S = s.nacht; S.regie.naechste = 1e9; const r = teil * N.BREITE, e = N.gegnerNeu(S, 'skelett', S.x + x * (SCHIRM.x + r), S.y + y * ((y < 0 ? SCHIRM.oben : SCHIRM.unten) + r)); N.schritt(s, still); N.schritt(s, still);
    assert.equal(S.gegner.includes(e), da, [x, y, teil].join()); assert.equal(S.besiegt, 0); assert.equal(S.funde.length, 0);
  }
  // Was fehlt, füllt der nächste Takt mit Gegnern der laufenden Welle auf
  const s = stelle(6), S = s.nacht; for (let i = 0; i < 70; i++) N.gegnerNeu(S, 'ritter', S.x + 900, S.y); N.schritt(s, still); S.regie.naechste = 0; N.schritt(s, still); assert.equal(S.gegner.length, W[6].mindest); assert.ok(S.gegner.every(e => e.art in W[6].aus && weit(S, e) < ABSTAND.bis + 1e-6));
  // Anführer und Wächter rücken nach, und in Level 2 taucht jeder auf einer anderen Seite wieder auf
  const a = stelle(6), A = a.nacht, f = N.gegnerNeu(A, 'gargoyle', A.x + 1200, A.y, 'flink'); N.schritt(a, still); N.schritt(a, still); assert.ok(A.gegner.includes(f) && weit(A, f) < ABSTAND.weg + 0.2);
  const b = stelle(6, 1), U = b.nacht, g = N.gegnerNeu(U, 'daemon', U.x + 900, U.y); U.regie.naechste = 1e9; N.schritt(b, still); N.schritt(b, still); assert.ok(U.gegner.includes(g) && Math.abs(g.x - U.x) < 400);
});
test('Weihrauch verlängert den Segen der Schreine um 3 Sekunden je Rang, Glückskind lässt Gegner öfter Gold verlieren', () => {
  for (let r = 0; r <= 3; r++) { const s = stille(6), S = s.nacht; s.profil.talente.weihrauch = r; N.werteNeu(s); S.orte.push({ art: 'schrein', x: S.x, y: S.y, segen: 'eile' }); N.schritt(s, { x: 0, y: 0 }); assert.ok(Math.abs(S.segen.eile - 25 - 3 * r) < 0.05, r + ': ' + S.segen.eile); }
  const gold = r => { const s = stille(6), S = s.nacht; s.profil.talente.glueck = r; N.werteNeu(s); S.besiegt = 1e3; for (let i = 0; i < 40000; i++) G.Funde.hinterlassen(S, { x: 0, y: 0, art: 'daemon' }, []); return S.funde.filter(f => f.art === 'gold').length; };
  const mehr = gold(5) / gold(0); assert.ok(mehr > 1.1 && mehr < 1.4, 'etwa ein Viertel mehr: ' + mehr);
});

test('Von den Succubi fliegen nie mehr als zwei Dornen zugleich, auch wenn alle im selben Moment werfen könnten', () => {
  const s = stille(6), S = s.nacht; setzen(s, { leben: 1e6 }); let meiste = 0, geworfen = 0;
  for (let i = 0; i < 4; i++) Object.assign(N.gegnerNeu(S, 'succubus', S.x + 230 * Math.cos(i * Math.PI / 2), S.y + 230 * Math.sin(i * Math.PI / 2)), { t: 9, leben: 1e6 });
  for (let i = 0; i < 30 * 40; i++) { S.leben = S.W.leben; const vor = S.feind.length; N.schritt(s, still); meiste = Math.max(meiste, S.feind.length); geworfen += Math.max(0, S.feind.length - vor); }
  assert.equal(meiste, S.W.gegner.succubus.dornen); assert.ok(geworfen >= 8, geworfen + ' Würfe');
});
