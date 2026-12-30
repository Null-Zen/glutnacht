// Der Fortschritt über die Nächte: Phasen, Ereignisse, Scherben, das große Fenster und was offen ist
const test = require('node:test'), assert = require('node:assert/strict');
const { G, allesOffen } = require('./hilfe');
const { Nacht: N, Stand, Heldin: H, Zauber: Zb, Linsen: Ln, Talente: Ta, Fortschritt: Fo, Regie: R } = G;
const still = { x: 0, y: 0 }, SCHEIBEN = Fo.FENSTER.flat();
// Eine Nacht ohne Zauber und ohne Schaden, die bei Minute m beginnt. bei: nach jedem Schritt
function lauf(stand, von, bis, bei) {
  const S = stand.nacht; S.W.zauber = {}; S.stufe = 900; S.zeit = Math.round(von * 1800); S.regie.i = N.REGIE.filter(r => r[0] < von).length; S.regie.phase = N.phase(von);
  while (N.minute(S) < bis && S.phase !== 'ende') { S.leben = S.W.leben; S.erf = 0; const ev = N.schritt(stand, still); if (bei) bei(S, ev); }
  return S;
}

test('Das große Fenster: zehn Scheiben, jede schaltet etwas frei, das es gibt und das nicht schon offen ist', () => {
  assert.equal(SCHEIBEN.length, 10); assert.equal(new Set(SCHEIBEN.map(s => s[0])).size, 10); const P = H.neu(1);
  for (const [id, n] of SCHEIBEN) { assert.ok(Fo.art(id), id); assert.ok(!Fo.istOffen(P, id), id); assert.ok(Number.isInteger(n) && n >= 1 && n <= 6); }
  for (const b of Fo.FENSTER) for (let i = 1; i < b.length; i++) assert.ok(b[i][1] > b[i - 1][1], 'jede Scheibe braucht mehr als die darunter');
  assert.deepEqual(Fo.offen(P, 'zauber'), ['feuerball', 'geisterklinge', 'flutwelle', 'sonnenrad']); assert.equal(Fo.offen(P, 'linse').length, 3, 'in einer Truhe liegen drei verschiedene'); assert.equal(Fo.offen(P, 'talent').length, 3);
  const A = H.neu(1, true); assert.deepEqual([Fo.offen(A, 'zauber'), Fo.offen(A, 'linse'), Fo.offen(A, 'talent')], [Zb.LISTE, Ln.LISTE, Ta.LISTE], '„Alles offen“'); for (const id of ['toString', '', null, 'gibtsnicht']) assert.ok(!Fo.istOffen(A, id));
});

test('Scherben: Zuerst geht nur die Frostwelle, danach wählt sie nach jeder vollen Scheibe neu. Nichts geht verloren', () => {
  const P = H.neu(1); assert.deepEqual(Fo.waehlbar(P), [0]); assert.deepEqual(Fo.waehlen(P, 1), [], 'rechts geht es noch nicht'); assert.equal(P.scherben.bahn, -1);
  assert.deepEqual(Fo.gutschreiben(P, 3), ['frostwelle'], 'von selbst, denn es gibt nichts zu wählen'); assert.deepEqual(P.scherben, { bahn: -1, hand: 2, da: [1, 0] }); assert.deepEqual(Fo.waehlbar(P), [0, 1]);
  assert.deepEqual(Fo.waehlen(P, 1), ['tempo']); assert.deepEqual(P.scherben, { bahn: -1, hand: 0, da: [1, 2] }); assert.deepEqual(Fo.waehlen(P, 0), []); assert.equal(P.scherben.bahn, 0, 'man wählt auch im Voraus');
  assert.deepEqual(Fo.gutschreiben(P, 1), []); assert.deepEqual(Fo.naechste(P, 0), { id: 'kettenblitz', n: 2, da: 1 }); assert.deepEqual(Fo.gutschreiben(P, 1), ['kettenblitz']);
  // Immer wieder drei Scherben, bis alles voll ist. Jede steckt oder liegt auf der Hand
  let n = 5, frei = ['frostwelle', 'tempo', 'kettenblitz']; for (let i = 0; !Fo.voll(P); i++) { frei.push(...Fo.gutschreiben(P, 3)); n += 3; while (P.scherben.bahn < 0 && P.scherben.hand && !Fo.voll(P)) frei.push(...Fo.waehlen(P, Fo.waehlbar(P)[i % Fo.waehlbar(P).length])); if (!Fo.voll(P)) assert.equal(P.scherben.da[0] + P.scherben.da[1] + P.scherben.hand, n); assert.ok(i < 30); }
  assert.deepEqual(frei.sort(), SCHEIBEN.map(s => s[0]).sort()); assert.deepEqual(P.scherben.da, Fo.VOLL); assert.deepEqual(Fo.gutschreiben(P, 5), []); assert.equal(P.scherben.hand, 0, 'mehr braucht es nicht'); assert.equal(Fo.zaehlt(P), false);
});

test('Die erste Nacht beginnt mit dem Feuerball, danach wählt sie unter den offenen Zaubern. Karten und Truhen bieten nur, was offen ist', () => {
  const s = Stand.neu(3), S = N.neu(s, 1, 'kettenblitz'); assert.deepEqual(S.raenge, { feuerball: 1 }); assert.deepEqual(Fo.beginn(s.profil), ['feuerball']); assert.equal(Fo.handel(s.profil), false, 'die Händlerin kommt erst nach der ersten Nacht');
  const da = new Set(); for (let i = 0; i < 200; i++) { S.offen = 1; N.aufstiegLegen(s); S.wahl.forEach(id => da.add(id)); } assert.deepEqual([...da].sort(), Fo.offen(s.profil, 'zauber').slice().sort());
  da.clear(); for (let i = 0; i < 200; i++) { S.truhen = 1; N.truheLegenKarten(s); S.wahl.forEach(id => da.add(id)); } assert.deepEqual([...da].sort(), Ln.LISTE.filter(l => Fo.istOffen(s.profil, l)).map(l => l + ':feuerball').sort());
  N.aufgeben(s); s.nacht = null; assert.ok(Fo.handel(s.profil)); assert.deepEqual(N.neu(s, 2, 'flutwelle').raenge, { flutwelle: 1 }); s.nacht = null; assert.deepEqual(N.neu(s, 2, 'kettenblitz').raenge, { flutwelle: 1 }, 'noch verschlossen');
  // Talente: Verschlossene gibt es nicht zu kaufen
  const P = s.profil; P.gold = 9000; assert.equal(H.talentKaufen(P, 'tempo'), false); P.scherben.da = [1, 2]; assert.ok(H.talentKaufen(P, 'tempo'));
});

test('Schalter zum Testen gelten nur mit „Alles offen“', () => {
  for (const [s, gilt] of [[Stand.neu(3), false], [allesOffen(3), true]]) { for (const k of ['evolutionen', 'linsenwahl', 'gratis']) { s.optionen[k] = true; assert.equal(!!H.schalter(s, k), gilt, k); } assert.equal(H.gradOffen(s.profil, 2), gilt); }
});

test('Jede überstandene Phase und jede neue Evolution bringt eine Scherbe, auch wenn die Nacht danach verloren geht', () => {
  const s = Stand.neu(3); N.neu(s, 1); let n = 0; const S = lauf(s, 0, 5.1, (S, ev) => { n += ev.filter(e => e.a === 'phase').length; }); assert.deepEqual([n, S.scherben, S.regie.phase], [2, 2, 2]);
  Object.assign(S, { raenge: { feuerball: 5 }, orte: [{ art: 'fenster', x: 200, y: 0, segen: '', nr: 0, element: 'eis', birgt: '', waechter: 0, ganz: true, nah: false }], offen: 0, truhen: 0, phase: 'lauf' }); N.werteNeu(s); N.weiter(s); assert.equal(S.aus, 'fenster'); N.waehlen(s, 0); assert.equal(S.scherben, 3);
  N.aufgeben(s); assert.deepEqual([S.ergebnis.scherben, S.ergebnis.frei, S.ergebnis.vorher, s.profil.scherben], [3, ['frostwelle'], [0, 0], { bahn: -1, hand: 2, da: [1, 0] }]);
  // Mit „Alles offen“ zählt nichts
  const t = allesOffen(3); N.neu(t, 1); lauf(t, 0, 2.1); N.aufgeben(t); assert.deepEqual([t.nacht.ergebnis.scherben, t.profil.scherben], [0, Fo.neu()]);
});

test('Fünf Phasen: Jede bringt genau eine neue Art und dauert länger als die vorige', () => {
  const kannte = new Set(); let lang = 0;
  for (const [p, P] of R.PHASEN.entries()) { const neu = Object.keys(P.mischung).filter(a => !kannte.has(a)); assert.equal(neu.length, 1, 'Phase ' + (p + 1)); neu.forEach(a => kannte.add(a)); const d = R.phasenende(p) - P.ab; assert.ok(d > lang); lang = d; }
  assert.equal(R.phasenende(4), 20);
  // Im Feld ist nur, was zur Phase gehört. Anführer dürfen von jeder Art sein, der Sarg zählt nicht
  for (const [von, erlaubt] of [[1, ['daemon']], [3, ['daemon', 'fledermaus']], [7.5, ['daemon', 'fledermaus', 'gargoyle']]]) { const s = allesOffen(5); N.neu(s, 2); s.nacht.regie.schrein = 1e9; const da = new Set(); lauf(s, von, von + 0.4, S => { S.gegner.forEach(e => { if (!e.elite && e.art !== 'sarg') da.add(e.art); }); }); assert.deepEqual([...da].sort(), erlaubt); }
});

test('Ereignisse: in jeder Phase ab der zweiten eines, zweimal ausgelost, nie zweimal dasselbe. Alle drei kommen vor', () => {
  const zeiten = N.REGIE.filter(r => ['schwarm', 'los', 'kreis'].includes(r[1])).map(r => N.phase(r[0])); assert.deepEqual(zeiten, [1, 2, 3, 4]); const da = new Set();
  for (let seed = 1; seed <= 24; seed++) { const s = allesOffen(seed); N.neu(s, seed); const l = []; for (const m of [7.99, 12.49]) lauf(s, m, m + 0.03, (S, ev) => ev.forEach(e => { if (e.a === 'ansage' && R.EREIGNISSE.includes(e.was)) l.push(e.was); })); assert.equal(l.length, 2); assert.notEqual(l[0], l[1]); l.forEach(x => da.add(x)); }
  assert.deepEqual([...da].sort(), R.EREIGNISSE.slice().sort());
});

test('Sarg: Er steht in Sichtweite, entlässt Schübe von Fledermäusen ohne Glut und versinkt nach einer Weile', () => {
  const s = allesOffen(4), S = N.neu(s, 3); Object.assign(S.regie, { i: 99, naechste: 1e9, schrein: 1e9 }); S.zeit = 8 * 1800; S.W.zauber = {}; S.stufe = 900; const ev = []; N.sargStellen(S, ev); assert.ok(ev.some(e => e.a === 'sarg'));
  const e = S.gegner[0], A = S.W.gegner.sarg, ort = [e.x, e.y]; assert.equal(e.art, 'sarg'); assert.ok(Math.abs(e.x - S.x) < N.SICHT_X && Math.abs(e.y - S.y) < N.SICHT_Y, 'man sieht ihn'); let weg = 0, t = 0;
  while (!weg && t < 60 * 30) { S.leben = S.W.leben; weg = N.schritt(s, still).filter(x => x.a === 'sargweg').length; t++; if (t === 300) { assert.ok(S.gegner.filter(g => g.art === 'fledermaus').length >= A.zahl * 5); assert.deepEqual([e.x, e.y], ort, 'er rührt sich nicht'); for (const g of S.gegner) if (g !== e) g.leben = 0; N.schritt(s, still); assert.equal(S.funde.filter(f => f.art === 'glut').length, 0, 'sonst ließe man ihn stehen'); } }
  assert.ok(Math.abs(t / 30 - A.dauer) < 0.2); assert.ok(!S.gegner.includes(e)); assert.equal(S.funde.filter(f => f.art === 'glut').length, 0, 'versunken lässt er nichts zurück');
  // Zerbrochen lässt er Glut für einen Aufstieg und die Hälfte des nächsten liegen
  S.stufe = 12; S.gegner = []; N.sargStellen(S, []); S.gegner[0].leben = 0; N.schritt(s, still); const n = S.funde.filter(f => f.art === 'glut').reduce((a, f) => a + f.n, 0); assert.ok(Math.abs(n / N.bedarf(12) - A.glut) < 0.1, n + ' von ' + N.bedarf(12));
});

test('Solange ein Wächter wach ist, kommt nur halb so viel nach und das Feld wird leerer. Er selbst bleibt gleich stark', () => {
  const kommt = wach => { const s = allesOffen(4), S = N.neu(s, 3); Object.assign(S.regie, { i: 99, schrein: 1e9, phase: 2 }); S.W.zauber = {}; S.stufe = 900; S.zeit = Math.round(8 * 1800); if (wach) Object.assign(N.gegnerNeu(S, 'gargoyle', 100, 0, 'flink'), { waechter: 1, v: 0, leben: 1e9, voll: 1e9 }); for (let i = 0; i < 30 * 45; i++) { S.leben = S.W.leben; S.erf = 0; N.schritt(s, still); } return S.gegner.length; };
  const mit = kommt(true), ohne = kommt(false); assert.ok(mit < 0.7 * ohne && mit > 0.45 * ohne, `${mit} statt ${ohne}`);
});
