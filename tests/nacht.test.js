// Regeln der Nacht: Ablauf, Karten, Truhen, Fenster, Treffer, Ende
const test = require('node:test'), assert = require('node:assert/strict');
const { G, zufallslauf } = require('./hilfe');
const { Nacht: N, Stand, Heldin: H, Zauber: Zb } = G;
const still = { x: 0, y: 0 };
const nacht = (seed, beginn, mehr) => { const s = Stand.neu(seed); if (mehr) Object.assign(s.profil, mehr); N.neu(s, seed, beginn); return s; };
// Eine Nacht, in der von selbst nichts geschieht
const stille = (seed, beginn, mehr) => { const s = nacht(seed, beginn, mehr); Object.assign(s.nacht.regie, { naechste: 1e4, schrein: 1e4, i: 99, fenster: 1 }); for (const id of Zb.LISTE) s.nacht.takt[id] = 1e4; return s; };
const setzen = (s, was) => { Object.assign(s.nacht, was); N.werteNeu(s); return s.nacht; };
// Ein Gegner, der stehen bleibt. tot: stirbt im nächsten Schritt
const stell = (S, art, x, y, eigenart, mehr) => Object.assign(N.gegnerNeu(S, art, x, y, eigenart), { v: 0 }, mehr), tot = { leben: -1 };
const truhen = S => S.orte.filter(o => o.art === 'truhe'), fenster = S => S.orte.filter(o => o.art === 'fenster');

test('Dieselbe Nacht läuft zweimal gleich, auch mit Speichern und Laden mittendrin', () => {
  const baue = [{ raenge: { feuerball: 3, frostwelle: 4, kettenblitz: 2, geisterklinge: 5 }, wege: { feuerball: 'feuerwalze', frostwelle: 'eispanzer', geisterklinge: 'klingenkranz' }, linsen: { geisterklinge: ['zwillingslinse'] } },
    { raenge: { weihwasser: 6, lichtstrahl: 5, kettenblitz: 5, feuerball: 4 }, wege: { weihwasser: 'flutwelle', lichtstrahl: 'prisma', kettenblitz: 'gewitterwolke', feuerball: 'sternenfall' }, wandel: { lichtstrahl: 'regenbogen' }, linsen: { lichtstrahl: ['streulinse'], feuerball: ['bannlinse', 'strudellinse'], weihwasser: ['seelenlinse'] } }];
  baue.forEach((bau, n) => {
    const lauf = speichern => {
      let s = nacht(3 + n, Object.keys(bau.raenge)[0]); setzen(s, JSON.parse(JSON.stringify(bau))); const weg = zufallslauf(4);
      for (let i = 0; i < 30 * 150 && s.nacht.phase !== 'ende'; i++) {
        if (s.nacht.phase === 'karten') N.waehlen(s, 0); else N.schritt(s, weg());
        if (speichern && i % 700 === 350) { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); s = r.stand; }
      }
      return JSON.parse(Stand.schreiben(s));
    };
    assert.deepEqual(lauf(true), lauf(false));
  });
});

test('Beginn: genau ein Zauber ist wach, der gewählte, sonst der vom letzten Mal, sonst der erste', () => {
  const s = Stand.neu(6), S = N.neu(s, 1, 'weihwasser'); assert.deepEqual(S.raenge, { weihwasser: 1 }); assert.deepEqual(Object.keys(S.W.zauber), ['weihwasser']); assert.equal(s.profil.beginn, 'weihwasser');
  s.nacht = null; assert.deepEqual(N.neu(s, 2, 'quatsch').raenge, { weihwasser: 1 }); assert.deepEqual(N.neu(Stand.neu(1), 1).raenge, { [Zb.LISTE[0]]: 1 });
});

test('Aufstieg: drei verschiedene Karten. Solange Platz ist, weckt mindestens eine, danach geben alle nur noch Ränge', () => {
  const s = stille(6, 'feuerball'), S = s.nacht, legen = () => { S.offen = 1; N.kartenLegen(s); return S.wahl; };
  for (let i = 0; i < 300; i++) { const w = legen(); assert.equal(new Set(w).size, 3); assert.ok(w.every(id => Zb.ZAUBER[id])); assert.ok(w.some(id => !S.raenge[id])); assert.ok(w.includes('feuerball'), 'und eine gibt einen Rang'); }
  const nimm = id => { S.offen = 1; S.phase = 'karten'; S.aus = 'aufstieg'; S.wahl = [id]; assert.ok(N.waehlen(s, 0)); };
  nimm('frostwelle'); nimm('kettenblitz'); nimm('weihwasser'); nimm('weihwasser'); assert.deepEqual(S.raenge, { feuerball: 1, frostwelle: 1, kettenblitz: 1, weihwasser: 2 }); assert.equal(N.platzFrei(S), false);
  for (let i = 0; i < 300; i++) assert.ok(legen().every(id => S.raenge[id]), 'kein fünfter Zauber');
  // Ausgereizt: Ohne Evolution ist bei Rang 4 Schluss, Gaben füllen auf
  S.raenge.feuerball = S.raenge.frostwelle = S.raenge.kettenblitz = Zb.SCHWELLE.weg; N.werteNeu(s); assert.equal(legen().filter(id => id[0] === '*').length, 2); S.raenge.weihwasser = Zb.SCHWELLE.weg; N.werteNeu(s); assert.deepEqual(legen().slice().sort(), ['*gold', '*heilung', '*sog']);
  S.leben = 1; assert.ok(N.waehlen(s, S.wahl.indexOf('*heilung'))); assert.equal(S.leben, S.W.leben); assert.equal(S.phase, 'lauf');
});

test('Evolution: liegt ab Rang 4 beim Aufstieg bereit, sind beide bekannt, dann nebeneinander. Erst sie führt weiter bis Rang 8', () => {
  const s = stille(8, 'feuerball'), S = s.nacht, legen = () => { S.offen = 1; N.kartenLegen(s); return S.wahl.slice(); }, [a, b] = Zb.ZAUBER.feuerball.wege; Object.assign(s.profil.wege, { [a]: true, mondsichel: true });
  setzen(s, { raenge: { feuerball: 3 } }); for (let i = 0; i < 50; i++) assert.ok(!legen().some(id => Zb.WEGE[id]), 'noch zu niedrig');
  setzen(s, { raenge: { feuerball: 4 } }); for (let i = 0; i < 50; i++) { const w = legen(); assert.deepEqual(w.filter(id => Zb.WEGE[id]), [a], 'nur die bekannte, und nicht die eines schlafenden Zaubers'); assert.equal(new Set(w).size, 3); assert.ok(!w.includes('feuerball'), 'ohne sie geht es nicht weiter'); assert.ok(w.some(id => Zb.ZAUBER[id]), 'ein neuer Zauber bleibt zur Wahl'); }
  s.profil.wege[b] = true; for (let i = 0; i < 50; i++) { const w = legen(); assert.ok(w.includes(a) && w.includes(b)); assert.ok(w.some(id => Zb.ZAUBER[id])); }
  // Sind mehrere so weit, kommt jeder einmal dran, nie zwei zugleich
  setzen(s, { raenge: { feuerball: 4, geisterklinge: 4 } }); const dran = new Set(); for (let i = 0; i < 80; i++) { const von = new Set(legen().filter(id => Zb.WEGE[id]).map(id => Zb.WEGE[id].von)); assert.equal(von.size, 1); dran.add([...von][0]); } assert.equal(dran.size, 2);
  setzen(s, { raenge: { feuerball: 4 } }); legen(); assert.ok(N.waehlen(s, S.wahl.indexOf(a))); assert.equal(N.form(S, 'feuerball'), a); assert.equal(S.raenge.feuerball, 4); assert.equal(N.grenze(S, 'feuerball'), Zb.HOECHSTRANG);
  for (let i = 0; i < 50; i++) { const w = legen(); assert.ok(w.includes('feuerball')); assert.ok(!w.some(id => Zb.WEGE[id]), 'nur eine je Nacht'); }
  setzen(s, { raenge: { feuerball: 8 } }); for (let i = 0; i < 50; i++) assert.ok(!legen().includes('feuerball'));
});

test('Neu mischen zählt herunter und hilft beim Aufstieg wie bei Truhen', () => {
  const s = stille(6), S = s.nacht; assert.equal(S.mischen, N.MISCHEN); S.offen = 1; N.kartenLegen(s); assert.ok(N.mischen(s)); assert.equal(S.aus, 'aufstieg'); assert.equal(N.waehlen(s, 9), false); N.waehlen(s, 0);
  S.truhen = 1; N.truheLegenKarten(s); assert.ok(N.mischen(s)); assert.equal(S.aus, 'truhe'); assert.equal(N.mischen(s), false); N.waehlen(s, 0); assert.equal(S.phase, 'lauf'); assert.equal(N.mischen(s), false);
});

test('Glückskind: manchmal eine vierte Karte, die beim Mischen bleibt, und manchmal zwei Funde in einer Truhe', () => {
  const s = stille(6), S = s.nacht; S.W.vierte = 1; S.offen = 1; N.kartenLegen(s); assert.equal(new Set(S.wahl).size, 4); S.W.vierte = 0; assert.ok(N.mischen(s)); assert.equal(new Set(S.wahl).size, 4, 'bleibt beim Mischen'); assert.ok(N.waehlen(s, 3)); assert.equal(S.phase, 'lauf');
  // Gibt es nichts mehr zu stärken, liegen drei Gaben da, nie eine leere vierte Karte
  setzen(s, { raenge: Object.fromEntries(Zb.LISTE.slice(0, 4).map(id => [id, Zb.SCHWELLE.weg])) }); S.W.vierte = 1; S.offen = 1; N.kartenLegen(s); assert.deepEqual(S.wahl.slice().sort(), ['*gold', '*heilung', '*sog']); N.waehlen(s, 0);
  for (const [doppelt, wieoft] of [[0, 1], [1, 2]]) { const q = stille(6), Q = q.nacht; Q.W.doppelt = doppelt; Q.orte = [{ art: 'truhe', x: 0, y: 0, segen: '' }]; N.schritt(q, still); let n = 0; while (Q.phase === 'karten') { assert.equal(Q.aus, 'truhe'); assert.equal(Q.wahl.length, 3); n++; N.waehlen(q, 0); } assert.equal(n, wieoft); }
  // Ohne das Talent nie, mit ihm so oft, wie es dasteht
  const oft = r => { const q = stille(6); q.profil.talente.glueck = r; N.werteNeu(q); let n = 0; for (let i = 0; i < 2000; i++) { N.kartenLegen(q); if (q.nacht.wahl.length > 3) n++; } return n / 2000; }; assert.equal(oft(0), 0); assert.ok(Math.abs(oft(5) - 0.25) < 0.04);
});

test('Truhe: Sie bietet passende Linsen und fertige Verwandlungen, nie Ränge, Wege oder Unmögliches', () => {
  const s = stille(8, 'feuerball', { grad: 1 }), S = s.nacht, legen = () => { S.truhen = 1; N.truheLegenKarten(s); return S.wahl.slice(); };
  for (let i = 0; i < 200; i++) { const w = legen(); assert.equal(new Set(w.map(k => k.split(':')[0])).size, 3, 'drei verschiedene Linsen'); for (const id of w) { const k = N.karteLesen(id); assert.equal(k.art, 'linse', id); assert.equal(k.von, 'feuerball'); } }
  s.profil.wege.sternenfall = true; S.raenge.feuerball = Zb.SCHWELLE.weg; N.werteNeu(s); for (let i = 0; i < 50; i++) assert.ok(legen().every(id => N.karteLesen(id).art === 'linse'), 'Wege gibt der Aufstieg');
  // Mit Weg und Linse liegt die Verwandlung obenauf
  setzen(s, { wege: { feuerball: 'sternenfall' } }); legen(); N.waehlen(s, S.wahl.findIndex(id => id[0] !== '*')); setzen(s, { linsen: {} }); assert.deepEqual(N.fuehrtZu(s, 'sammellinse', 'feuerball'), ['sonnensturz']);
  legen(); S.wahl = ['sammellinse:feuerball']; N.waehlen(s, 0); assert.deepEqual(S.linsen, { feuerball: ['sammellinse'] }); S.raenge.feuerball = Zb.SCHWELLE.wandel - 1; assert.deepEqual(N.offenerWandel(S), [], 'noch zu niedrig'); S.raenge.feuerball++; assert.deepEqual(N.offenerWandel(S), ['sonnensturz']);
  { const l = S.linsen; S.linsen = { feuerball: ['sammellinse', 'seelenlinse'] }; assert.deepEqual(N.offenerWandel(S), ['sonnensturz', 'phoenixschwarm']); for (let i = 0; i < 20; i++) assert.ok(['sonnensturz', 'phoenixschwarm'].every(x => legen().includes(x)), 'beide zur Wahl'); S.linsen = l; }
  for (let i = 0; i < 50; i++) { const w = legen(); assert.ok(w.includes('sonnensturz')); assert.ok(!w.includes('streulinse:feuerball')); } N.waehlen(s, S.wahl.indexOf('sonnensturz')); assert.equal(N.form(S, 'feuerball'), 'sonnensturz'); assert.equal(S.W.zauber.feuerball.form, 'sonnensturz');
  S.wahl = ['bannlinse:feuerball']; S.phase = 'karten'; S.aus = 'truhe'; S.truhen = 1; N.waehlen(s, 0); assert.equal(S.linsen.feuerball.length, 2); assert.deepEqual(legen().sort(), ['*gold', '*heilung', '*sog'], 'nichts mehr zu verändern');
  // Ränge gelten in jeder Gestalt weiter
  N.waehlen(s, 0); S.raenge.feuerball = 5; N.werteNeu(s); const vor = S.W.zauber.feuerball.schaden; for (let i = 0; i < 2; i++) { S.offen = 1; S.phase = 'karten'; S.aus = 'aufstieg'; S.wahl = ['feuerball']; N.waehlen(s, 0); } assert.ok(S.W.zauber.feuerball.schaden > vor); assert.equal(N.form(S, 'feuerball'), 'sonnensturz');
});

test('Die Vorschau zeigt genau, was die Karte bringt', () => {
  const s = stille(8, 'geisterklinge'); s.profil.wege.klingenkranz = true; const S = setzen(s, { raenge: { geisterklinge: 3, feuerball: 1 } });
  for (const id of ['geisterklinge', 'weihwasser', 'klingenkranz', 'seelenlinse:geisterklinge', 'klingensturm']) {
    const v = N.vorschau(s, id), von = N.karteLesen(id).von; assert.equal(!!v.vorher, !!S.raenge[von]); S.offen = 1; S.phase = 'karten'; S.aus = 'aufstieg'; S.wahl = [id]; N.waehlen(s, 0); assert.deepEqual(S.W.zauber[von], v.nachher, id); assert.equal(N.form(S, von), v.form);
  }
});

test('Aussichten: Wohin eine Linse führt, und wann eine Karte die letzte Vollendung verbaut', () => {
  const s = stille(8, 'feuerball', { grad: 1 }), S = s.nacht, setz = mehr => setzen(s, Object.assign({ raenge: { feuerball: 5 }, wege: {}, wandel: {}, linsen: {} }, mehr));
  setz(); assert.deepEqual(N.erreichbar(s, 'feuerball'), [], 'nichts entdeckt'); assert.deepEqual(N.fuehrtZu(s, 'sammellinse', 'feuerball'), [], 'verrät nichts'); assert.ok(!N.versperrt(s, 'zwillingslinse:feuerball'));
  s.profil.wege.sternenfall = true; assert.deepEqual(N.fuehrtZu(s, 'sammellinse', 'feuerball'), ['sonnensturz'], 'schon vor der Evolution'); assert.deepEqual(N.fuehrtZu(s, 'bannlinse', 'feuerball'), [], 'gehört zur anderen, noch unentdeckten'); assert.deepEqual(N.aussicht(S, 'sternenfall'), [['sonnensturz', 'offen'], ['phoenixschwarm', 'offen']]);
  setz({ linsen: { feuerball: ['zwillingslinse'] } }); assert.ok(N.versperrt(s, 'bannlinse:feuerball')); assert.ok(!N.versperrt(s, 'seelenlinse:feuerball')); assert.ok(!N.versperrt(s, 'feuerball')); assert.ok(!N.versperrt(s, '*gold'));
  s.profil.wege.feuerwalze = true; setz({ linsen: { feuerball: ['bannlinse', 'zwillingslinse'] } }); assert.ok(N.versperrt(s, 'sternenfall'), 'die falsche Evolution'); assert.ok(!N.versperrt(s, 'feuerwalze')); assert.deepEqual(N.aussicht(S, 'sternenfall').map(x => x[1]), ['zu', 'zu']);
  setz({ wege: { feuerball: 'feuerwalze' }, linsen: { feuerball: ['bannlinse', 'zwillingslinse'] } }); assert.deepEqual(N.erreichbar(s, 'feuerball'), ['flammenkreis']); assert.deepEqual(N.aussicht(S, 'feuerwalze').map(x => x[1]), ['zu', 'drin']);
});

test('Zwielicht: Vollendungen gibt es noch nicht, und keine Karte verspricht eine', () => {
  for (const g of H.GRADE) {
    const s = stille(8, 'feuerball', { grad: g.id, wege: { sternenfall: true } }), S = setzen(s, { raenge: { feuerball: 8 }, wege: { feuerball: 'sternenfall' }, linsen: { feuerball: ['sammellinse'] } }), da = g.id > 0; assert.equal(!!g.vollendung, da);
    for (let i = 0; i < 30; i++) { S.truhen = 1; N.truheLegenKarten(s); assert.equal(S.wahl.includes('sonnensturz'), da); }
    assert.equal(N.erreichbar(s, 'feuerball').length > 0, da); assert.equal(N.fuehrtZu(s, 'seelenlinse', 'feuerball').length > 0, da); setzen(s, { linsen: { feuerball: ['zwillingslinse'] } }); assert.equal(N.versperrt(s, 'bannlinse:feuerball'), da);
  }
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

test('Aufstieg und Truhe zugleich: erst die Karten, dann die Truhe', () => {
  const s = stille(6), S = s.nacht; S.erf = N.bedarf(1) + N.bedarf(2); S.orte = [{ art: 'truhe', x: 0, y: 0, segen: '' }]; N.schritt(s, still); const folge = []; while (S.phase === 'karten') { folge.push(S.aus); N.waehlen(s, 0); } assert.deepEqual(folge, ['aufstieg', 'aufstieg', 'truhe']); assert.equal(S.stufe, 3);
});

// Eine ruhige Nacht kurz vor dem Augenblick, in dem das Fenster auftaucht
const vorFenstern = (seed, beginn, mehr) => { const s = stille(seed, beginn, mehr); setzen(s, { raenge: { [beginn || 'feuerball']: Zb.SCHWELLE.weg } }); s.nacht.regie.fenster = 0; s.nacht.zeit = 30 * 60 * N.FENSTER.ab - 2; return s; };
test('Zerbrochenes Fenster: eines je Nacht, weit draußen, für den Zauber mit dem höchsten Rang, dem noch eine Evolution fehlt', () => {
  const kennt = (...l) => ({ wege: Object.fromEntries(l.map(w => [w, true])) }), alle = (...ohne) => kennt(...Zb.WEGLISTE.filter(w => !ohne.includes(w))), F = Zb.ZAUBER.feuerball.wege, G4 = Zb.ZAUBER.geisterklinge.wege;
  const legt = (seed, mehr, raenge, wege) => { const s = vorFenstern(seed, 'feuerball', mehr), S = setzen(s, { raenge, wege: wege || {} }); N.schritt(s, still); assert.equal(fenster(S).length, 0, 'nicht zu früh'); N.schritt(s, still); return [s, S, fenster(S)[0]]; };
  // Die Farbe folgt der Wahl der Spielerin, nur welche der fehlenden darin steckt, ist Zufall. Auf Rang 4 wartet es nicht
  const inhalt = new Set();
  for (let i = 0; i < 30; i++) {
    const [s, S, o] = legt(i, kennt(...F), { feuerball: 4, lichtstrahl: 1, geisterklinge: 2 }), d = Math.hypot(o.x - S.x, o.y - S.y); assert.equal(o.von, 'geisterklinge'); inhalt.add(o.birgt); assert.ok(d >= N.FENSTER.von - 1 && d <= N.FENSTER.bis + 1);
    for (let k = 0; k < 200; k++) N.schritt(s, still); S.x += 9000; N.schritt(s, still); assert.equal(fenster(S).length, 1, 'nur einmal je Nacht, und es bleibt stehen');
  }
  assert.deepEqual([...inhalt].sort(), G4.slice().sort()); assert.equal(legt(3, kennt(...F, G4[0]), { feuerball: 4, geisterklinge: 1 })[2].birgt, G4[1], 'nie eine bekannte');
  // Der höchste Rang, bei Gleichstand der zuerst geweckte, und zuletzt, wer heute schon einen Weg hat
  assert.equal(legt(3, {}, { geisterklinge: 2, feuerball: 3 })[2].von, 'feuerball'); assert.equal(legt(3, {}, { geisterklinge: 3, feuerball: 3 })[2].von, 'geisterklinge'); assert.equal(legt(3, kennt(F[0]), { feuerball: 6, geisterklinge: 1 }, { feuerball: F[0] })[2].von, 'geisterklinge');
  // Fehlt den wachen nichts mehr, wartet es auf einen neuen Zauber
  { const [s, S, o] = legt(3, alle(G4[0]), { feuerball: 4 }); assert.equal(o, undefined); for (let i = 0; i < 200; i++) N.schritt(s, still); assert.equal(fenster(S).length, 0); S.raenge.geisterklinge = 1; N.schritt(s, still); assert.equal(fenster(S)[0].von, 'geisterklinge'); assert.equal(fenster(S)[0].birgt, G4[0]); }
  // Zu ist es nur, wenn heute nichts mehr zu entdecken ist
  assert.equal(legt(3, alle(), { feuerball: 4 })[2].birgt, ''); assert.equal(legt(3, alle(G4[0]), { feuerball: 4, frostwelle: 1, kettenblitz: 1, lichtstrahl: 1 })[2].birgt, '');
});

test('Das Fenster öffnet sich erst mit Rang 4 seines Zaubers. Vorher sagt es das jedes Mal, wenn sie kommt', () => {
  const s = vorFenstern(3), S = setzen(s, { raenge: { feuerball: 3 } }); N.schritt(s, still); N.schritt(s, still); const [o] = fenster(S), hin = d => { S.x = o.x + d; S.y = o.y; S.leben = S.W.leben; return N.schritt(s, still).filter(e => e.a === 'fensterwartet').map(e => e.von); }, wache = () => S.gegner.filter(e => e.waechter).length;
  assert.deepEqual(hin(N.FENSTER.weck + 9), []); assert.deepEqual(hin(N.FENSTER.weck - 9), ['feuerball']); for (let i = 0; i < 30; i++) assert.deepEqual(hin(200), [], 'nicht ohne Ende'); assert.equal(wache(), 0);
  hin(N.FENSTER.weck + 9); assert.deepEqual(hin(200), ['feuerball'], 'beim nächsten Mal wieder'); assert.equal(Stand.lesen(Stand.schreiben(s), 1).meldung, ''); setzen(s, { raenge: { feuerball: 4 } }); assert.deepEqual(hin(200), []); assert.equal(wache(), 1, 'steht sie schon davor, geht es sofort los');
});

test('Ist nichts mehr zu entdecken, ist das Fenster zu: kein Wächter, nur eine Truhe und ein Hinweis', () => {
  const s = vorFenstern(3, 'feuerball', { wege: Object.fromEntries(Zb.WEGLISTE.map(w => [w, true])) }), S = s.nacht; N.schritt(s, still); N.schritt(s, still); const [o] = fenster(S); assert.equal(o.birgt, ''); assert.equal(truhen(S).length, 0);
  S.x = o.x + N.FENSTER.weck - 5; S.y = o.y; const ev = N.schritt(s, still); assert.deepEqual(ev.filter(e => e.a === 'fensterzu').map(e => e.von), ['feuerball']); assert.ok(o.ganz); assert.equal(truhen(S).length, 1); assert.ok(!S.gegner.some(e => e.waechter));
  for (let i = 0; i < 60; i++) assert.ok(!N.schritt(s, still).some(e => e.a === 'fensterzu'), 'nur einmal'); assert.equal(truhen(S).length, 1); assert.deepEqual(S.entdeckt, []);
});

test('Der Wächter erwacht in der Nähe, gibt weit weg auf und behält seine Wunden', () => {
  const s = vorFenstern(3), S = s.nacht; N.schritt(s, still); N.schritt(s, still); const [a] = fenster(S), hin = (o, d) => { S.x = o.x + d; S.y = o.y; S.leben = S.W.leben; return N.schritt(s, still); }, wache = () => S.gegner.filter(e => e.waechter);
  hin(a, N.FENSTER.weck + 5); assert.equal(wache().length, 0); assert.ok(hin(a, N.FENSTER.weck - 5).some(e => e.a === 'waechter')); assert.equal(wache().length, 1); const voll = wache()[0].voll;
  { const e = wache()[0], x = e.x; hin(a, N.FENSTER.los - 50); assert.ok(Math.abs(e.x - x) < 20, 'er springt nicht hinterher'); }
  hin(a, N.FENSTER.weck - 5); assert.equal(wache().length, 1); wache()[0].leben = voll * 0.4; hin(a, N.FENSTER.los + 50); assert.equal(wache().length, 0); assert.deepEqual(s.profil.wege, {}); assert.equal(S.besiegt, 0);
  { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.deepEqual(r.stand.nacht.orte, S.orte); }
  hin(a, 300); const e = wache()[0]; assert.ok(Math.abs(e.leben / e.voll - 0.4) < 0.05); e.leben = 0; hin(a, 300); assert.ok(a.ganz); assert.equal(S.anfuehrer, 0, 'zählt nicht als Anführer'); assert.equal(truhen(S).length, 0);
  S.phase = 'lauf'; S.offen = 0; S.wahl = null; hin(a, 200); assert.equal(wache().length, 0, 'ein ganzes Fenster braucht keinen Wächter');
});

test('Fenster geschafft: Der Weg gehört ihr für immer, der Zauber entwickelt sich sofort. Hat er heute schon einen Weg, gibt es eine Truhe', () => {
  const s = stille(5, 'feuerball'), S = setzen(s, { raenge: { feuerball: 4, geisterklinge: 4 } });
  const brich = birgt => { Object.assign(S, { phase: 'lauf', offen: 0, erf: 0, wahl: null, funde: [], orte: [{ art: 'fenster', x: S.x + 300, y: S.y, segen: '', von: Zb.WEGE[birgt].von, birgt, waechter: 0, rest: 1, ganz: false, nah: false }] }); N.schritt(s, still); S.gegner.find(e => e.waechter).leben = 0; const e = N.schritt(s, still).find(x => x.a === 'fenster'); return [e.weg, e.entwickelt, truhen(S).length]; };
  assert.deepEqual(brich('mondsichel'), ['mondsichel', true, 0]); assert.equal(S.raenge.geisterklinge, 4, 'der Rang bleibt'); assert.equal(N.form(S, 'geisterklinge'), 'mondsichel');
  assert.deepEqual(brich('feuerwalze'), ['feuerwalze', true, 0]); assert.equal(S.raenge.feuerball, 4);
  assert.deepEqual(brich('sternenfall'), ['sternenfall', false, 1]); assert.equal(S.wege.feuerball, 'feuerwalze', 'der gewählte Weg bleibt'); assert.deepEqual(S.entdeckt, ['mondsichel', 'feuerwalze', 'sternenfall']);
  N.aufgeben(s); assert.deepEqual(Object.keys(s.profil.wege), S.entdeckt, 'bleibt auch nach einer verlorenen Nacht'); s.nacht = null; N.neu(s, 2); assert.deepEqual([s.nacht.wege, s.nacht.linsen, s.nacht.entdeckt], [{}, {}, []], 'aber jede Nacht beginnt neu');
});

test('Zweite Evolution am Fenster: wechseln statt Truhe, Rang und Linsen bleiben', () => {
  const vor = (mehr = {}) => { const s = stille(5, 'feuerball'), S = setzen(s, Object.assign({ raenge: { feuerball: 6 }, wege: { feuerball: 'feuerwalze' }, linsen: { feuerball: ['bannlinse', 'streulinse'] } }, mehr)); Object.assign(S, { funde: [], orte: [{ art: 'fenster', x: S.x + 300, y: S.y, segen: '', von: 'feuerball', birgt: 'sternenfall', waechter: 0, rest: 1, ganz: false, nah: false }] }); N.schritt(s, still); const e = S.gegner.find(g => g.waechter); e.leben = 0; const ev = N.schritt(s, still), f = ev.find(x => x.a === 'fenster'); assert.ok(Math.hypot(f.wx - e.x, f.wy - e.y) < 1, 'sagt, wo der Wächter fiel'); assert.ok(ev.some(x => x.a === 'tod' && x.waechter)); return { s, S }; };
  const { s, S } = vor(); assert.equal(truhen(S).length, 1); assert.equal(N.wechseln(s, 'feuerwalze'), false); assert.equal(N.wechseln(s, 'prisma'), false); assert.ok(N.wechseln(s, 'sternenfall'));
  assert.deepEqual([S.wege.feuerball, S.raenge.feuerball, S.linsen.feuerball, truhen(S).length, S.W.zauber.feuerball.form], ['sternenfall', 6, ['bannlinse', 'streulinse'], 0, 'sternenfall']); assert.equal(N.wechseln(s, 'sternenfall'), false, 'nur einmal'); assert.equal(Stand.lesen(Stand.schreiben(s), 1).meldung, '');
  const b = vor(); b.S.x = truhen(b.S)[0].x; b.S.y = truhen(b.S)[0].y; N.schritt(b.s, still); assert.equal(b.S.phase, 'karten'); const n = b.S.truhen; assert.ok(N.wechseln(b.s, 'sternenfall')); assert.equal(b.S.truhen, n - 1, 'stand sie schon auf der Truhe, gibt sie sie zurück'); if (n === 1) assert.equal(b.S.phase, 'lauf');
  const w = vor({ raenge: { feuerball: 8 }, wandel: { feuerball: 'sonnensturz' }, wege: { feuerball: 'sternenfall' } }); w.S.orte[0].birgt = 'feuerwalze'; w.S.entdeckt = ['feuerwalze']; assert.ok(N.wechseln(w.s, 'feuerwalze')); assert.equal(N.form(w.S, 'feuerball'), 'feuerwalze', 'ohne die alte Vollendung');
  const c = vor(); c.S.orte = c.S.orte.filter(o => o.art !== 'truhe'); assert.equal(N.wechseln(c.s, 'sternenfall'), false, 'ist die Truhe verbraucht, geht es nicht mehr');
});

test('Sog zieht Glut und Gold heran, Tränke bleiben liegen', () => {
  const s = stille(5, 'feuerball'), S = s.nacht, f = (art, x) => ({ art, x, y: S.y, ax: x, ay: S.y, n: 3, zu: 0 });
  S.funde = [f('sog', S.x), f('gold', S.x + 700), f('glut', S.x - 700), f('trank', S.x + 710)]; N.schritt(s, still);
  assert.deepEqual(S.funde.map(g => [g.art, g.zu > 0]).sort(), [['glut', true], ['gold', true], ['trank', false]]);
  for (let i = 0; i < 120; i++) { S.schon = 1; N.schritt(s, still); } assert.ok(S.gold >= 3); assert.deepEqual(S.funde.map(g => g.art), ['trank']);
});

test('Sieg gibt den nächsten Grad frei; das Gold bleibt auch bei einer Niederlage ganz', () => {
  const s = stille(8); s.nacht.gold = 100; N.aufgeben(s); assert.equal(s.profil.gold, 100); assert.equal(s.profil.freierGrad, 0); assert.equal(s.profil.bilanz.naechte, 1);
  s.nacht = null; N.neu(s, 2); s.nacht.zeit = 30 * N.DAUER - 1; s.nacht.regie.i = N.REGIE.length - 1; N.schritt(s, still);
  const k = s.nacht.gegner.find(e => e.nr === s.nacht.endgegner); assert.equal(k.art, 'engel'); k.leben = 0; N.schritt(s, still); assert.equal(s.nacht.phase, 'ende'); assert.ok(s.nacht.ergebnis.sieg && s.nacht.ergebnis.neuerGrad); assert.equal(s.profil.freierGrad, 1); assert.equal(s.profil.gold, 100 + s.nacht.gold); assert.ok(s.nacht.gold >= N.GOLD.sieg);
});

test('Grad und Fluch: Gegner zäher, stärker, schneller, und dafür mehr Gold', () => {
  const einer = mehr => { const s = stille(4, '', mehr), S = s.nacht; S.zufall = 9; const e = N.gegnerNeu(S, 'gargoyle', 300, 0); S.funde = [{ art: 'gold', x: 0, y: 0, ax: 0, ay: 0, zu: 0, n: 100 }]; N.schritt(s, still); return [e.voll, e.s, e.v, S.gold]; }, a = einer(), fluch = einer({ talente: { fluch: 2 } }), grad = einer({ grad: 2, freierGrad: 2 });
  [1.1, 1.1, 1.1, 1.4].forEach((f, i) => assert.ok(Math.abs(fluch[i] / a[i] - f) < 1e-9, 'Fluch ' + i)); const g = H.GRADE[2], g0 = H.GRADE[0]; [g.leben / g0.leben, g.schaden / g0.schaden, 1, g.lohn / g0.lohn].forEach((f, i) => assert.ok(Math.abs(grad[i] / a[i] - f) < 1e-9, 'Grad ' + i));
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
  for (const a of ['daemon', 'fledermaus']) assert.ok(N.ARTEN[a].s * 2 < N.ARTEN.gargoyle.s, 'Die Kleinen bleiben mild');
});

test('Vampire springen nur als Anführer. Die anderen laufen heran und zerfallen beim Sterben in zwei Fledermäuse', () => {
  const lauf = eigenart => { const s = umringt(1), S = s.nacht; S.gegner = []; S.regie.i = 99; S.regie.naechste = S.regie.schrein = 1e4; S.regie.fenster = 1; const e = N.gegnerNeu(S, 'vampir', 170, 0, eigenart); e.leben = e.voll = 1e9; let sprang = false, schnell = 0; for (let i = 0; i < 300; i++) { S.schon = 9; N.schritt(s, still); sprang = sprang || e.z > 0; schnell = Math.max(schnell, Math.hypot(e.x - e.ax, e.y - e.ay) * 30); } return [sprang, schnell, s, e]; };
  const [sprang, schnell, s, e] = lauf(); assert.equal(sprang, false); assert.ok(schnell < 110, 'kein Satz nach vorn: ' + schnell); assert.equal(lauf('flink')[0], true, 'als Anführer schon');
  const S = s.nacht; e.z = 1; N.schritt(s, still); assert.equal(e.z, 0, 'auch in einer älteren gespeicherten Nacht nicht');
  S.schon = 0; e.leben = 0; const vor = S.leben; N.schritt(s, still); assert.deepEqual(S.gegner.map(g => g.art), ['fledermaus', 'fledermaus']); for (let i = 0; i < 12; i++) N.schritt(s, still); assert.equal(S.leben, vor, 'sie beißen nicht sofort');
  S.gegner = [S.gegner[0]]; S.gegner[0].leben = 0; N.schritt(s, still); assert.equal(S.gegner.length, 0, 'eine Fledermaus zerfällt nicht weiter');
});

test('Die Nacht zählt mit, welcher Gegner wie viel Schaden gemacht hat und wer zuletzt traf', () => {
  const s = umringt(1), S = s.nacht, weiter = () => { S.schon = 0; S.gegner[0].hieb = 0; S.gegner[0].x = S.x + 5; S.gegner[0].y = S.y; const vor = S.leben; N.schritt(s, still); return vor - S.leben; };
  let summe = weiter(); summe += weiter(); assert.deepEqual(Object.keys(S.erlitten), ['daemon::nah']); assert.equal(S.erlitten['daemon::nah'].n, 2);
  Object.assign(S.gegner[0], { art: 'vampir', elite: 'flink', tt: 0, z: 2, w: 0 }); summe += weiter(); assert.equal(S.letzter, 'vampir:anfuehrer:wucht');
  Object.assign(S.gegner[0], { art: 'gargoyle', z: 0, elite: 'flink', tt: 0 }); summe += weiter(); S.gegner[0].waechter = true; summe += weiter();
  S.gegner = []; S.schon = 0; S.feind.push({ x: S.x, y: S.y, ax: 0, ay: 0, vx: 0, vy: 0, s: 50, rest: 1, von: 'succubus::dorn' }); const vor = S.leben; N.schritt(s, still); summe += vor - S.leben;
  assert.deepEqual(Object.keys(S.erlitten), ['daemon::nah', 'vampir:anfuehrer:wucht', 'gargoyle:anfuehrer:nah', 'gargoyle:waechter:nah', 'succubus::dorn']); assert.equal(S.letzter, 'succubus::dorn');
  assert.ok(Math.abs(Object.values(S.erlitten).reduce((a, l) => a + l.summe, 0) - summe) < 1e-6, 'zusammen genau das verlorene Leben'); for (const l of Object.values(S.erlitten)) assert.ok(l.max > 0 && l.max <= l.summe + 1e-9);
  for (const q of ['toString::nah', 'daemon:x:nah', 'daemon::x', 'daemon', 'daemon::nah:x', '', null]) assert.equal(N.quelleLesen(q), null);
});

test('Sammelstein: Ist das Bild voll, bündelt ein einziger roter Stein alle neue Glut, sehr ferne rückt nach', () => {
  const s = stille(3), S = s.nacht, summe = () => S.funde.reduce((a, f) => a + f.n, 0), rote = () => S.funde.filter(f => f.rot).map(f => [f.x, f.n]).sort((a, b) => a[0] - b[0]); S.funde = []; S.x = S.y = 0;
  for (let i = 0; i < N.GLUTVOLL; i++) N.glutLegen(S, 100 + i, 0, 1);
  assert.equal(S.funde.length, N.GLUTVOLL); assert.deepEqual(rote(), [], 'bis dahin alles gewöhnlich');
  N.glutLegen(S, 0, 50, 3); assert.equal(S.funde.length, N.GLUTVOLL); assert.deepEqual(rote(), [[299, 4]], 'der fernste sichtbare');
  for (const x of [400, 250, -20, 330]) { S.x = x; N.glutLegen(S, x, 50, 2); } assert.deepEqual(rote(), [[299, 12]], 'wer sich nur bewegt, bekommt keinen zweiten roten Stein');
  S.funde = S.funde.filter(f => !f.rot); S.funde.push({ art: 'glut', x: 150, y: 9, ax: 150, ay: 9, zu: 0, n: 1 }); S.x = 0; N.glutLegen(S, 0, 50, 5); assert.deepEqual(rote(), [[298, 6]], 'ist er geholt, wird es der nächste fernste');
  // Außer Sicht liegt neue Glut wieder gewöhnlich da. Noch nicht weit genug fort: Nichts rückt nach
  S.x = 298 + N.GLUTWEIT - 300; N.glutLegen(S, S.x, 50, 1); assert.equal(S.funde.length, N.GLUTVOLL + 1); assert.deepEqual(rote(), [[298, 6]]);
  // Sehr weit fort: Je neuer Glut verschwindet der allerfernste Stein, seine Glut geht an den nächstgelegenen, dann bleibt es bei dem
  S.x = 5000; S.funde.push({ art: 'glut', x: 5100, y: 0, ax: 5100, ay: 0, zu: 0, n: 1 }); const vorher = summe(), zahl = S.funde.length;
  N.glutLegen(S, 5200, 0, 1); assert.equal(S.funde.length, zahl); assert.equal(summe(), vorher + 1); assert.ok(!S.funde.some(f => f.x === 100), 'der allerfernste ist fort'); assert.deepEqual(rote(), [[298, 6]], 'der nächstgelegene bleibt gewöhnlich'); assert.equal(S.funde.find(f => f.x === 5100).n, 2);
  for (let i = 0; i < 250; i++) { N.glutLegen(S, 5300, 0, 1); } assert.equal(summe(), vorher + 251); assert.ok(S.funde.every(f => f.x > 5000), 'alles ist nachgerückt'); assert.equal(rote().length, 1, 'der rote ist mitgekommen'); assert.ok(rote()[0][1] >= 6);
  const erf = S.erf, r = S.funde.find(f => f.rot); S.stufe = 200; S.funde = [r]; S.x = r.x; const ev = N.schritt(s, still); assert.ok(ev.some(e => e.a === 'glut' && e.rot)); assert.ok(S.erf - erf >= r.n - 1e-9);
});
test('Neu mischen bringt nie dasselbe Ergebnis, solange andere Karten möglich sind', () => {
  const gleich = (a, b) => a.length === b.length && a.every(id => b.includes(id));
  for (let i = 0; i < 60; i++) {
    const s = stille(i + 1), S = s.nacht, mischen = (soll, was) => { S.mischen = 1; const vor = S.wahl.slice(); assert.ok(N.mischen(s)); assert.equal(gleich(vor, S.wahl), !soll, `${was}: ${vor} → ${S.wahl}`); return S.wahl.filter(id => !vor.includes(id)).length; };
    S.offen = S.truhen = 1; N.kartenLegen(s); assert.equal(mischen(true, 'Anfang'), 2, 'beide schlafenden Zauber sind neu');
    // Vier wache Zauber, alle können steigen: Die vierte Karte muss dabei sein
    setzen(s, { raenge: { feuerball: 1, frostwelle: 2, weihwasser: 1, kettenblitz: 3 } }); S.W.vierte = 0; N.kartenLegen(s, 3); assert.equal(mischen(true, 'vier Zauber'), 1);
    N.truheLegenKarten(s); assert.equal(mischen(true, 'Truhe'), 3);
    // Eine Evolution liegt weiter obenauf, der Rest wechselt
    s.profil.wege = { sternenfall: true }; setzen(s, { raenge: { feuerball: 4, frostwelle: 2, weihwasser: 1, kettenblitz: 3 } }); N.kartenLegen(s, 3); mischen(true, 'mit Evolution'); assert.ok(S.wahl.includes('sternenfall'));
    // Geht nichts anderes, bleibt es dabei
    s.profil.wege = {}; setzen(s, { raenge: { feuerball: 4, frostwelle: 4, weihwasser: 4, kettenblitz: 3 } }); N.kartenLegen(s, 3); S.mischen = 1; const vor = S.wahl.slice(); assert.equal(N.andereKarten(s), false); assert.equal(N.mischen(s), false); assert.deepEqual([S.wahl, S.mischen], [vor, 1], 'kostet nichts');
  }
});
test('Einkreisung: dichter Kreis, zieht sich langsam zu, hält sie auf und löst sich auf, wenn sie draußen ist', () => {
  const beginnen = () => { const s = stille(4), S = s.nacht; S.W.zauber = {}; S.gegner = []; S.stufe = 900; S.zeit = 2.5 * 1800; Object.assign(S.regie, { i: N.REGIE.findIndex(r => r[1] === 'kreis'), naechste: 1e4, schrein: 1e4, fenster: 1 }); N.schritt(s, still); return { s, S, im: () => S.gegner.filter(e => e.ring !== undefined) }; };
  const { s, S, im } = beginnen(); assert.equal(im().length, N.RING.zahl); assert.ok(S.regie.ring.r > N.RING.von - 2);
  const luecke = () => { const g = im().sort((a, b) => a.ring - b.ring); return Math.max(...g.map((e, i) => { const o = g[(i + 1) % g.length]; return Math.hypot(e.x - o.x, e.y - o.y); })); }; assert.ok(luecke() < 2 * (im()[0].r + 11), 'niemand passt hindurch');
  // Sie läuft nach rechts gegen die Wand und kommt nicht durch
  for (let i = 0; i < 200; i++) { S.leben = S.W.leben; N.schritt(s, { x: 1, y: 0 }); } assert.ok(S.regie.ring); assert.ok(S.x < S.regie.ring.r && S.x > S.regie.ring.r - 60, 'steht an der Wand'); assert.ok(luecke() < 58);
  { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.deepEqual(r.stand.nacht.regie.ring, S.regie.ring); const kaputt = JSON.parse(Stand.schreiben(s)); kaputt.nacht.regie.ring.r = 'x'; assert.equal(Stand.lesen(JSON.stringify(kaputt), 1).stand.nacht, null); }
  // Eine Lücke genügt, dann löst er sich auf
  for (const e of im()) if (Math.abs(e.y - S.y) < 90 && e.x > 0) e.leben = 0; for (let i = 0; i < 60 && S.regie.ring; i++) { S.leben = S.W.leben; N.schritt(s, { x: 1, y: 0 }); } assert.ok(!S.regie.ring, 'ausgebrochen'); assert.ok(im().length > 40);
  // Wer nichts tut, steht am Ende im engen Kreis, dann läuft jeder wieder für sich
  const b = beginnen(); let zeit = 0; while (b.S.regie.ring) { b.S.leben = b.S.W.leben; N.schritt(b.s, still); zeit++; } assert.ok(zeit > 300 && zeit < 420); for (let i = 0; i < 150; i++) { b.S.leben = b.S.W.leben; N.schritt(b.s, still); } assert.ok(b.im().some(e => Math.hypot(e.x - b.S.x, e.y - b.S.y) < 60), 'rücken nach');
});
test('Sammelstein: Nach dem Aufheben entsteht neben ihr kein neuer, auch wenn ferne Glut nachrückt', () => {
  const s = stille(3), S = s.nacht, stein = (x, n, rot) => Object.assign({ art: 'glut', x, y: 0, ax: x, ay: 0, zu: 0, n }, rot ? { rot: true } : {}), summe = () => S.funde.reduce((a, f) => a + f.n, 0);
  S.x = S.y = 0; S.funde = [stein(40, 1), stein(90, 1), stein(180, 1)]; for (let i = 0; i < 50; i++) S.funde.push(stein(N.GLUTWEIT + 100 + i, 2));
  for (let i = 0; i < 40; i++) N.glutLegen(S, 60, 40, 1); assert.ok(!S.funde.some(f => f.rot)); assert.equal(summe(), 143);
  S.funde.push(stein(N.GLUTWEIT + 900, 70, true)); N.glutLegen(S, 60, 40, 1); assert.deepEqual(S.funde.filter(f => f.rot).map(f => [f.x, f.n]), [[180, 71]], 'ein ferner roter kommt am Rand des Bildes an, nicht neben ihr');
});
test('Talente in der Nacht: Schutzschleier, Dornenhaut, Freie Wahl, Goldene Hand, Langer Arm, Wissensdurst, Leichtfuß', () => {
  const s = umringt(12, { schonfrist: 0.25 }), S = s.nacht, wann = []; for (let t = 0; t < 60; t++) { const vor = S.leben; N.schritt(s, still); if (S.leben < vor) wann.push(t); }
  assert.ok(wann.length >= 3 && wann.length <= 5, wann.join()); for (let i = 1; i < wann.length; i++) assert.ok((wann[i] - wann[i - 1]) * N.DT >= N.SCHONFRIST + 0.25 - 1e-9);
  const d = umringt(3, { vergeltung: 2, schutz: 0.2 }), D = d.nacht; D.W.krit = 0; N.schritt(d, still); assert.ok(Math.abs(1000 - D.leben - 8) < 1e-9); assert.ok(D.gegner.every(e => Math.abs(e.voll - e.leben - 20) < 1e-9), 'alle, die sie berühren, bekommen den Treffer doppelt zurück'); assert.ok(D.schadenNach.vergeltung > 0);
  const mit = talente => stille(3, '', { talente }), m = mit({ mischen: 3 }); assert.equal(m.nacht.mischen, N.MISCHEN + 3);
  const geh = (talente, art, x, n) => { const q = mit(talente), Q = q.nacht; Q.funde = [{ art, x, y: 0, ax: x, ay: 0, zu: 0, n }]; for (let i = 0; i < 30; i++) N.schritt(q, still); return Q; };
  assert.equal(geh({}, 'gold', 5, 100).gold, 100); assert.equal(geh({ gold: 5 }, 'gold', 5, 100).gold, 150); assert.equal(geh({}, 'glut', 80, 2).erf, 0); assert.equal(geh({ sammeln: 5 }, 'glut', 80, 2).erf, 2); assert.ok(Math.abs(geh({ erfahrung: 5 }, 'glut', 5, 2).erf - 2.4) < 1e-9);
  const t = mit({ tempo: 5 }); N.schritt(t, { x: 1, y: 0 }); assert.ok(Math.abs(t.nacht.x - N.LAUF / 30 * 1.15) < 1e-9);
});

test('Wiederkehr: einmal je Nacht aufstehen, mit halbem oder ganzem Leben', () => {
  for (const [r, teil] of [[1, 0.5], [2, 1]]) {
    const s = stille(9, '', { talente: { wiederkehr: r } }), S = s.nacht; S.leben = -5; const ev = N.schritt(s, still); assert.ok(ev.some(e => e.a === 'wiederkehr')); assert.equal(S.leben, S.W.leben * teil); assert.ok(S.schon > 1);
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
  assert.deepEqual(zugleich(nacht([[180, 'anfuehrer'], [207, 'besiegt', 'gargoyle'], [213, 'waechter'], [253, 'besiegt', 'gargoyle'], [253, 'fenster', 'prisma'], [299, 'anfuehrer']])), [], 'nacheinander ist kein Hinweis');
  assert.deepEqual(zugleich(nacht([[180, 'anfuehrer'], [190, 'waechter'], [200, 'waechter'], [250, 'besiegt', 'gargoyle'], [250, 'fenster', 'prisma'], [260, 'besiegt', 'daemon']])), [[190, 250, 0]], 'der besiegte Wächter ist nicht der Anführer');
});
test('Protokoll: zählt rote Steine, ihre Glut und was liegen blieb', () => {
  const s = stille(3), S = s.nacht; S.stufe = 200; S.funde = [[5, 40, true], [6, 10], [300, 25, true]].map(([x, n, rot]) => Object.assign({ art: 'glut', x: S.x + x, y: S.y, ax: x, ay: 0, zu: 0, n }, rot ? { rot } : {}));
  const P = G.Protokoll.neu(s, 'r', 'v1'); for (let i = 0; i < 20; i++) G.Protokoll.schritt(P, s, N.schritt(s, still)); assert.deepEqual(G.Protokoll.ende(P, s, null).rot, [1, 40, 50, 25]);
  const alt = G.Protokoll.neu(s, 'r', 'v1'); delete alt.rot; assert.deepEqual(G.Protokoll.lesen(alt, s).rot, [0, 0, 0, 0], 'ein älteres laufendes Protokoll geht weiter');
});
test('Protokoll: liest nur mit, stimmt mit der Nacht überein und kommt beim Auswerten unverändert an', () => {
  const spielen = mit => {
    const s = Stand.neu(11); s.profil.talente = { schaden: 2, regen: 1 }; N.neu(s, 77, 'feuerball'); const P = mit && G.Protokoll.neu(s, 'abc', 'v1'), S = s.nacht;
    for (let i = 0; i < 30 * 60 * 16 && S.phase !== 'ende'; i++) {
      if (S.phase === 'karten') { if (S.mischen && i % 3 === 0) { const { wahl, aus } = S; N.mischen(s); if (P) G.Protokoll.karte(P, s, aus, wahl, -1); } const { wahl, aus } = S; assert.ok(N.waehlen(s, i % 3)); if (P) G.Protokoll.karte(P, s, aus, wahl, i % 3); continue; }
      const ev = N.schritt(s, G.KI.spieler.bewegung(S)); if (P) G.Protokoll.schritt(P, s, ev);
    }
    return { s, P };
  };
  const ohne = spielen(false), { s, P } = spielen(true), S = s.nacht; assert.deepEqual(JSON.parse(JSON.stringify(S)), JSON.parse(JSON.stringify(ohne.s.nacht)), 'verändert die Nacht nicht');
  const roh = JSON.parse(JSON.stringify(P)), n = G.Protokoll.ende(roh, s, [59.6, 41.2, 150]), summe = Object.values(S.erlitten).reduce((a, x) => a + x.n, 0);
  assert.equal(n.t, Math.round(S.zeit / 30)); assert.equal(n.besiegt, S.besiegt); assert.equal(n.h.length, summe, 'jeder Treffer'); assert.equal(n.z.length, Math.floor(S.zeit / 1800) + 1); assert.deepEqual(n.fps, [60, 41, 150]);
  assert.ok(n.k.filter(k => k[3] >= 0).length >= S.stufe - 1); assert.ok(n.k.every(k => k[3] === -1 || k[2][k[3]])); assert.ok(n.k.some(k => k[3] === -1)); assert.equal(n.aus, S.ergebnis.sieg ? 'sieg' : 'tot'); assert.ok(n.geht > 50 && n.geht <= 100);
  const { auspacken, bericht } = require('../werkzeuge/auswertung'), zlib = require('zlib'), text = 'x\nglutnacht-1:' + zlib.deflateRawSync(JSON.stringify([n])).toString('base64url') + '\n';
  assert.deepEqual(auspacken(text + text), [JSON.parse(JSON.stringify(n))], 'doppelt gesendet zählt einmal'); assert.deepEqual(auspacken('glutnacht-0:' + Buffer.from(JSON.stringify([n])).toString('base64url')).length, 1); assert.deepEqual(auspacken('nichts da'), []); assert.match(bericht([n], true), /Nacht 1 .*Zauber:.*Karten:.*1 Nächte/s);
  // Ein laufendes Protokoll gilt nur für seine Nacht
  const t = Stand.neu(1); assert.equal(G.Protokoll.lesen(P, t), null); N.neu(t, 5, 'feuerball'); assert.equal(G.Protokoll.lesen(P, t), null, 'ist schon weiter als die Nacht'); const f = G.Protokoll.neu(t, 'x', 'v1'); assert.equal(G.Protokoll.lesen(f, t), f);
  for (const k of [null, 5, {}, { art: 1 }, Object.assign({}, f, { z: 3 })]) assert.equal(G.Protokoll.lesen(k, t), null);
  assert.match(G.Protokoll.kurz(n), /^Nacht 1, v1, Zwielicht, \d+\.\d\d min, /); assert.equal(G.Protokoll.ende(G.Protokoll.neu(t, 'y', 'v1'), t, null, 'Fehler: ' + 'x'.repeat(900)).fehler.length, 400);
});
