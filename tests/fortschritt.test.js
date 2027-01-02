// Der Fortschritt über die Nächte: Phasen, Ereignisse, Taten, das große Fenster und was offen ist
const test = require('node:test'), assert = require('node:assert/strict');
const { G, allesOffen } = require('./hilfe');
const { Nacht: N, Stand, Heldin: H, Zauber: Zb, Linsen: Ln, Talente: Ta, Fortschritt: Fo, Regie: R } = G;
const still = { x: 0, y: 0 }, SCHEIBEN = Fo.SCHEIBEN;
// Eine Nacht ohne Zauber und ohne Schaden, die bei Minute m beginnt. bei: nach jedem Schritt
function lauf(stand, von, bis, bei) {
  const S = stand.nacht; S.W.zauber = {}; S.stufe = 900; S.zeit = Math.round(von * 1800); S.regie.i = N.REGIE[S.grad].filter(r => r[0] < von).length; S.regie.phase = N.phase(von);
  while (N.minute(S) < bis && S.phase !== 'ende') { S.leben = S.W.leben; S.erf = 0; const ev = N.schritt(stand, still); if (bei) bei(S, ev); }
  return S;
}

test('Das große Fenster: zehn Scheiben, jede verlangt eine Tat und schaltet etwas frei, das es gibt und das nicht schon offen ist', () => {
  assert.equal(SCHEIBEN.length, 10); assert.equal(new Set(SCHEIBEN).size, 10); assert.deepEqual(Object.keys(Fo.TATEN).sort(), SCHEIBEN.slice().sort()); const P = H.neu(1);
  for (const id of SCHEIBEN) { const T = Fo.TATEN[id]; assert.ok(Fo.art(id) && Fo.name(id), id); assert.ok(!Fo.istOffen(P, id), id); assert.ok(Number.isInteger(T.ziel) && T.ziel > 0); assert.match(T.text(T.ziel), /^[A-ZÄÖÜ][^{}]+\.$/); assert.ok(!/undefined|NaN/.test(T.text(T.ziel))); }
  assert.equal(new Set(SCHEIBEN.map(id => Fo.TATEN[id].text(Fo.TATEN[id].ziel))).size, 10, 'jede verlangt etwas anderes');
  // Die Scheibe füllt sich mit dem Fortschritt, ganz ist sie erst am Ziel
  for (const id of SCHEIBEN) { const { ziel, stuecke } = Fo.TATEN[id]; assert.equal(Fo.stuecke(id, 0), 0); assert.ok(Fo.stuecke(id, ziel - 1) < stuecke, id); assert.equal(Fo.stuecke(id, ziel), stuecke); }
  assert.deepEqual(Fo.offen(P, 'zauber'), ['feuerball', 'geisterklinge', 'flutwelle', 'sonnenrad']); assert.equal(Fo.offen(P, 'linse').length, 3, 'in einer Truhe liegen drei verschiedene'); assert.equal(Fo.offen(P, 'talent').length, 3);
  const A = H.neu(1, true); assert.deepEqual([Fo.offen(A, 'zauber'), Fo.offen(A, 'linse'), Fo.offen(A, 'talent')], [Zb.LISTE, Ln.LISTE, Ta.LISTE], '„Alles offen“'); for (const id of ['toString', '', null, 'gibtsnicht']) assert.ok(!Fo.istOffen(A, id));
});

// Was in der Nacht stehen muss, damit eine Tat bei n ist
const LAGE = {
  frostwelle: (S, n) => { S.zeit = n * 30; }, tempo: (S, n) => { S.zeit = n * 30; }, mondsichel: (S, n) => { S.raenge = { geisterklinge: n }; }, kettenblitz: (S, n) => { S.besiegt = n; }, siegellinse: (S, n) => { S.anfuehrer = n; },
  regen: (S, n) => { S.tat.geheilt = n; }, strudellinse: (S, n) => { S.tat.viele = n; }, weihwasser: (S, n) => { S.entdeckt = Zb.EVOLISTE.slice(0, n); }, zaubertempo: (S, n) => { S.tat.erste = n; }, risslinse: (S, n) => { S.tat.ruhe = n * 30; }
};
test('Jede Tat gelingt genau am Ziel, in einer Nacht oder über mehrere, und hängt an keiner anderen', () => {
  for (const id of SCHEIBEN) {
    const { ziel, alle } = Fo.TATEN[id], s = Stand.neu(3), P = s.profil, nacht = n => { const S = N.neu(s, 1); S.raenge = {}; LAGE[id](S, n); N.aufgeben(s); s.nacht = null; return S.ergebnis; };
    assert.ok(!nacht(ziel - 1).frei.includes(id), id); assert.equal(P.taten[id], ziel - 1); assert.ok(!Fo.istOffen(P, id));
    if (alle) assert.ok(nacht(1).frei.includes(id), 'über alle Nächte zusammen'); else { assert.ok(!nacht(1).frei.includes(id), 'muss in einer Nacht gelingen'); assert.equal(P.taten[id], ziel - 1, 'der Bestwert bleibt'); const E = nacht(ziel); assert.ok(E.frei.includes(id)); assert.equal(E.vorher[id], ziel - 1); }
    assert.ok(Fo.istOffen(P, id)); assert.equal(P.taten[id], ziel); assert.ok(!nacht(ziel).frei.includes(id), 'nur einmal'); assert.equal(P.taten[id], ziel, 'nie mehr als das Ziel');
  }
});

// Eine Nacht, in der sie die Zauber der Reihe nach entwickelt
const entwickeln = (s, seed, zauber) => { const S = N.neu(s, seed, zauber[0]); S.raenge = Object.fromEntries(zauber.map(id => [id, Zb.REIF])); N.werteNeu(s); for (const id of zauber) { Object.assign(S, { phase: 'karten', aus: 'fenster', wahl: [Zb.ZAUBER[id].evolutionen[0]], orte: [{ art: 'fenster', x: 0, y: 0, segen: '', nr: 0, element: 'eis', birgt: '', waechter: 0, ganz: true }] }); assert.ok(N.waehlen(s, 0)); N.zuenden(s, S.hand[0], []); } N.aufgeben(s); s.nacht = null; return s.profil.taten.zaubertempo; };
test('Flinke Finger: In vier Nächten muss jeweils ein anderer Zauber der erste sein, der sich entwickelt', () => {
  const s = Stand.neu(3); s.profil.bilanz.naechte = 1;
  assert.equal(entwickeln(s, 1, ['feuerball', 'flutwelle', 'sonnenrad']), 1, 'je Nacht zählt nur der erste'); assert.equal(entwickeln(s, 2, ['feuerball', 'flutwelle']), 1, 'derselbe zählt nicht noch einmal'); assert.deepEqual(Fo.TATEN.zaubertempo.schon(s.profil), ['Feuerball']);
  assert.equal(entwickeln(s, 3, ['flutwelle', 'feuerball']), 2); assert.equal(entwickeln(s, 4, ['geisterklinge']), 3); assert.ok(!Fo.istOffen(s.profil, 'zaubertempo')); const r = Stand.lesen(Stand.schreiben(s), 1).stand; assert.deepEqual(r.profil.erste, s.profil.erste, 'übersteht das Speichern'); assert.equal(entwickeln(r, 5, ['sonnenrad']), 4); assert.ok(Fo.istOffen(r.profil, 'zaubertempo'));
});
test('Das Zauberbuch merkt sich je Level und Startzauber, wie weit sie kam. Es zählt auch, wenn alles offen ist', () => {
  for (const s of [Stand.neu(3), allesOffen(3)]) {
    const P = s.profil, nacht = (beginn, minute, sieg, grad = 0) => { P.bilanz.naechte = 1; P.freierGrad = P.grad = grad; const S = N.neu(s, 1, beginn); S.raenge.sonnenrad = 1; lauf(s, minute - 0.01, minute + 0.01); if (sieg) { const e = N.gegnerNeu(S, 'engel', S.x + 300, S.y); e.leben = 0; N.schritt(s, still); } else N.aufgeben(s); assert.equal(S.ergebnis.sieg, !!sieg); s.nacht = null; return Fo.weit(P, beginn, grad); };
    assert.deepEqual([1.5, 2, 1, 4.9, 9, 14, 20].map(m => nacht('flutwelle', m)), [0, 1, 1, 1, 3, 4, 5], 'der Bestwert bleibt'); assert.equal(nacht('flutwelle', 20, true), Fo.SIEG); assert.equal(nacht('flutwelle', 3), Fo.SIEG);
    assert.deepEqual(P.weit[0], { flutwelle: Fo.SIEG }, 'nur der Startzauber'); assert.equal(nacht('flutwelle', 5.1, false, 1), 2); assert.deepEqual(P.weit, [{ flutwelle: Fo.SIEG }, { flutwelle: 2 }, {}]); assert.equal(Fo.weit(P, 'flutwelle'), 2, 'gefragt ist das gewählte Level');
    assert.deepEqual(Stand.lesen(Stand.schreiben(s), 1).stand.profil.weit, P.weit);
  }
});
test('Beim Umstieg trägt das Zauberbuch nach, was die gespeicherten Berichte wissen', () => {
  const s = Stand.neu(3); s.beiseite = H.neu(3, true); const evo = id => [500, 'f', Zb.ZAUBER[id].evolutionen, 1];
  Fo.erinnern(s, [{ grad: 0, beginn: 'feuerball', t: 560, aus: 'tot', offen: {}, k: [[10, 'a', ['feuerball'], 0], evo('feuerball'), evo('flutwelle')] }, { grad: 0, beginn: 'flutwelle', t: 1250, aus: 'sieg', offen: {}, k: [evo('sonnenrad')] }, { grad: 0, beginn: 'flutwelle', t: 100, aus: 'tot', offen: {}, k: [evo('feuerball')] },
    { grad: 1, beginn: 'kettenblitz', t: 130, aus: 'tot', offen: 'alles', k: [evo('kettenblitz')] }, { grad: 0, beginn: 'zunder', t: 900 }, { grad: 9, beginn: 'feuerball', t: 900 }, { grad: 0, beginn: 'sonnenrad', t: 119, aus: 'tot', offen: {} }]);
  assert.deepEqual([s.profil.weit, s.profil.erste, s.profil.taten.zaubertempo], [[{ feuerball: 3, flutwelle: Fo.SIEG }, {}, {}], { feuerball: true, sonnenrad: true }, 2]); assert.deepEqual([s.beiseite.weit, s.beiseite.erste, s.beiseite.taten.zaubertempo], [[{}, { kettenblitz: 1 }, {}], { kettenblitz: true }, 0]);
  Fo.erinnern({ profil: H.neu(1), beiseite: null }, [{ grad: 0, beginn: 'feuerball', t: 300, offen: 'alles', k: [] }]);
});
test('Was die Nacht für die Taten zählt: nur echte Heilung, Ruhe erst ab Minute 5 und nur ohne Schaden, viele Besiegte in zehn Sekunden', () => {
  const s = Stand.neu(3), S = N.neu(s, 1); S.W.zauber = {}; S.W.regen = 0; Object.assign(S.regie, { i: 99, naechste: 1e9, schrein: 1e9 }); S.gegner = [];
  G.Funde.heilen(S, 50); assert.equal(S.tat.geheilt, 0, 'bei vollem Leben heilt nichts'); S.leben -= 30; G.Funde.heilen(S, 50); assert.equal(S.tat.geheilt, 30);
  const warten = sek => { for (let i = 0; i < sek * 30; i++) N.schritt(s, still); }; S.zeit = 4 * 1800; warten(60); assert.equal(S.tat.ruhe, 0); warten(20); assert.equal(S.tat.ruhe, 600);
  Object.assign(N.gegnerNeu(S, 'daemon', S.x + 5, S.y), { leben: 1e9 }); warten(2); assert.ok(S.leben < S.W.leben); S.gegner = []; warten(10); assert.ok(S.tat.ruhe < 660 && S.tat.heil <= 330, 'ein Treffer beginnt von vorn'); warten(15); assert.ok(S.tat.ruhe > 700, 'die längste zählt');
  // Je Sekunde zwölf Besiegte sind in zehn Sekunden 120, egal wie lange es so weitergeht
  S.tat.viele = 0; S.tat.schub = [S.besiegt]; for (let i = 0; i < 25; i++) { S.besiegt += 12; warten(1); } assert.equal(S.tat.viele, 120); assert.equal(S.tat.schub.length, 11);
});

test('Die erste Nacht beginnt mit dem Feuerball, danach wählt sie unter den offenen Zaubern. Karten und Truhen bieten nur, was offen ist', () => {
  const s = Stand.neu(3), S = N.neu(s, 1, 'kettenblitz'); assert.deepEqual(S.raenge, { feuerball: 1 }); assert.deepEqual(Fo.beginn(s.profil), ['feuerball']); assert.equal(Fo.handel(s.profil), false, 'die Händlerin kommt erst nach der ersten Nacht');
  const da = new Set(); for (let i = 0; i < 200; i++) { S.offen = 1; N.aufstiegLegen(s); S.wahl.forEach(id => da.add(id)); } assert.deepEqual([...da].sort(), Fo.offen(s.profil, 'zauber').slice().sort());
  da.clear(); for (let i = 0; i < 200; i++) { S.truhen = 1; N.truheLegenKarten(s); S.wahl.forEach(id => da.add(id)); } assert.deepEqual([...da].sort(), Ln.LISTE.filter(l => Fo.istOffen(s.profil, l)).map(l => l + ':feuerball').sort());
  N.aufgeben(s); s.nacht = null; assert.ok(Fo.handel(s.profil)); assert.deepEqual(N.neu(s, 2, 'flutwelle').raenge, { flutwelle: 1 }); s.nacht = null; assert.deepEqual(N.neu(s, 2, 'kettenblitz').raenge, { flutwelle: 1 }, 'noch verschlossen');
  // Talente: Verschlossene gibt es nicht zu kaufen
  const P = s.profil; P.gold = 9000; assert.equal(H.talentKaufen(P, 'tempo'), false); P.taten.tempo = Fo.TATEN.tempo.ziel; assert.ok(H.talentKaufen(P, 'tempo'));
});

test('Schalter zum Testen gelten nur mit „Alles offen“', () => {
  for (const [s, gilt] of [[Stand.neu(3), false], [allesOffen(3), true]]) { for (const k of ['evolutionen', 'linsenwahl', 'gratis']) { s.optionen[k] = true; assert.equal(!!H.schalter(s, k), gilt, k); } assert.equal(H.gradOffen(s.profil, 2), gilt); }
});

test('In der Nacht meldet sich eine Tat einmal, sobald sie gelingt. Das Neue gibt es ab der nächsten Nacht, auch wenn diese verloren geht', () => {
  const s = Stand.neu(3); N.neu(s, 1); const l = []; const S = lauf(s, 0, 8.1, (S, ev) => ev.forEach(e => { if (e.a === 'tat') l.push([e.id, S.zeit / 30]); })); assert.deepEqual(l, [['frostwelle', 180], ['tempo', 480]]); assert.ok(!Fo.istOffen(s.profil, 'frostwelle'), 'in dieser Nacht noch nicht');
  const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); N.schritt(r.stand, still); assert.deepEqual(r.stand.nacht.tat.getan, ['frostwelle', 'tempo'], 'nach dem Laden nicht noch einmal');
  N.aufgeben(s); assert.deepEqual(S.ergebnis.frei.slice().sort(), ['frostwelle', 'tempo']); assert.deepEqual(S.ergebnis.vorher, Fo.neu()); assert.ok(Fo.beginn(s.profil).includes('frostwelle')); s.nacht = null;
  const T = N.neu(s, 2); let n = 0; lauf(s, 2.9, 3.1, (S, ev) => { n += ev.filter(e => e.a === 'tat').length; }); assert.equal(n, 0, 'nie zweimal'); assert.deepEqual(T.tat.getan, []);
  // Mit „Alles offen“ zählt nichts
  const t = allesOffen(3); N.neu(t, 1); lauf(t, 0, 3.1, (S, ev) => assert.ok(!ev.some(e => e.a === 'tat'))); N.aufgeben(t); assert.deepEqual([t.nacht.ergebnis.frei, t.profil.taten], [[], Fo.neu()]);
});

test('Der Bericht nennt zu jeder Tat, wie weit sie vorher war, was die Nacht brachte und wann sie gelang. Die Auswertung liest es', () => {
  const s = Stand.neu(3), { Protokoll: Pr } = G, { bericht, auspacken } = require('../werkzeuge/auswertung'); s.profil.taten.kettenblitz = 5990; s.profil.taten.siegellinse = 1; N.neu(s, 1); const P = Pr.neu(s, 'a', 'v1.0.125'); assert.deepEqual(P.offen, { kettenblitz: 5990, siegellinse: 1 });
  const S = lauf(s, 0, 3.2, (S, ev) => { if (S.zeit === 900) S.besiegt += 25; Pr.schritt(P, s, ev); }); N.aufgeben(s); const l = JSON.parse(JSON.stringify(Pr.ende(P, s, null, '')));
  assert.deepEqual(Object.keys(l.tat).sort(), SCHEIBEN.slice().sort()); assert.deepEqual([l.tat.kettenblitz, l.tat.frostwelle, l.neu.slice().sort()], [S.besiegt, Math.floor(S.zeit / 30), ['frostwelle', 'kettenblitz']]); assert.deepEqual(l.e.filter(e => e[1] === 'tat').map(e => e[2]), ['kettenblitz', 'frostwelle']);
  assert.match(Pr.kurz(l), /Taten: 2 von 10, neu Frostwelle, Kettenblitz/); const da = auspacken('glutnacht-0:' + Buffer.from(JSON.stringify([l])).toString('base64url')); assert.equal(da.length, 1); const text = bericht(da);
  assert.match(text, /2 von 10 Scheiben, neu: Frostwelle \(3:00\), Kettenblitz \(0:3[01]\)/); assert.match(text, /Siegellinse 1 von 5 \(diese Nacht 0\)/); assert.match(text, /Kettenblitz +Besiege insgesamt 6\.000 Gegner\. Gelungen in Nacht 1\./); assert.match(text, /Risslinse.*Noch offen/);
  // Berichte aus der Zeit der Scherben und ohne Fenster bleiben lesbar
  for (const [mehr, muster] of [[{ art: 2, offen: [3, 2], sch: 2, tat: undefined, neu: undefined }, /vorher 3 und 2 Scherben, diese Nacht 2/], [{ offen: 'alles' }, /alles offen/], [{ art: 2, offen: undefined, tat: undefined, neu: undefined }, /Nacht 1/]]) { const b = bericht([Object.assign({}, l, mehr)]); assert.match(b, muster); assert.ok(!/Scheiben|Noch offen/.test(b)); }
});

test('Fünf Phasen: Jede bringt genau eine neue Art und dauert länger als die vorige', () => {
  const kannte = new Set(); let lang = 0;
  for (const [p, P] of R.PHASEN.entries()) { const neu = Object.keys(P.mischung).filter(a => !kannte.has(a)); assert.equal(neu.length, 1, 'Phase ' + (p + 1)); neu.forEach(a => kannte.add(a)); const d = R.phasenende(p) - P.ab; assert.ok(d > lang); lang = d; }
  assert.equal(R.phasenende(4), 20);
  // In Level 2 und 3 ist im Feld nur, was zur Phase gehört. Anführer dürfen von jeder Art sein, der Sarg zählt nicht. Level 1 hat eigene Wellen, siehe nacht.test.js
  for (const [von, erlaubt] of [[1, ['daemon']], [3, ['daemon', 'fledermaus']], [7.5, ['daemon', 'fledermaus', 'gargoyle']]]) { const s = allesOffen(5); Object.assign(s.profil, { grad: 1, freierGrad: 1 }); N.neu(s, 2); s.nacht.regie.schrein = 1e9; const da = new Set(); lauf(s, von, von + 0.4, S => { S.gegner.forEach(e => { if (!e.elite && e.art !== 'sarg') da.add(e.art); }); }); assert.deepEqual([...da].sort(), erlaubt); }
});

test('Ereignisse: in jeder Phase ab der zweiten mindestens eines, in Minute 12,5 ausgelost. Was zur Wahl steht, kommt alles vor', () => {
  for (const l of N.REGIE) assert.deepEqual([...new Set(l.filter(r => ['schwarm', 'gluehend', 'sarg', 'los', 'kreis', 'wand'].includes(r[1])).map(r => N.phase(r[0])))], [1, 2, 3, 4], 'in jedem Level'); const da = new Set();
  for (let seed = 1; seed <= 24; seed++) { const s = allesOffen(seed); N.neu(s, seed); const l = []; lauf(s, 12.49, 12.52, (S, ev) => ev.forEach(e => { if (e.a === 'ansage' && R.EREIGNISSE.includes(e.was)) l.push(e.was); })); assert.equal(l.length, 1); da.add(l[0]); }
  assert.deepEqual([...da].sort(), R.LOSE[0].slice().sort()); assert.ok(!R.LOSE[0].includes('kreis'), 'in Level 1 kreisen schon die Wände ein'); for (const g of [1, 2]) assert.deepEqual(R.LOSE[g], R.EREIGNISSE); assert.ok([1, 2].every(g => !N.REGIE[g].some(r => r[1] === 'wand')), 'Wände gibt es nur in Level 1');
});

test('Der glühende Anführer: Er kommt in Minute 8, ist langsamer als die Zauberin, bremst sie nicht und jagt ohne Frist, solange sie in seiner Nähe bleibt', () => {
  const arten = new Set();
  for (let seed = 1; seed <= 16; seed++) {
    const s = allesOffen(seed), S = N.neu(s, seed); let kam = null; lauf(s, 7.99, 8.01, (S, ev) => { kam = ev.find(e => e.a === 'anfuehrer') || kam; }); const e = S.gegner.find(e => e.elite); arten.add(e.art); assert.deepEqual([kam.eigenart, e.elite], ['gluehend', 'gluehend']); assert.ok(e.v < N.LAUF * 0.85, 'man kann ihm davonlaufen');
    const soll = N.gegnerNeu(S, e.art, 0, 0, 'eisig'); assert.ok(Math.abs(e.voll / soll.voll - 1) < 0.02, 'so zäh wie jeder Anführer');
    if (seed > 2) continue;
    S.gegner = [e]; Object.assign(S.regie, { naechste: 1e9, schrein: 1e9 }); for (let t = 0; t < 2700; t++) { S.leben = S.W.leben; N.schritt(s, still); assert.equal(S.lang, 0); }
    assert.ok(S.gegner.includes(e), 'nach anderthalb Minuten ist er noch da'); assert.deepEqual([S.phase, S.anfuehrer, S.orte.length], ['lauf', 0, 0]);
  }
  assert.deepEqual([...arten].sort(), R.kommt(8).wer.slice().sort());
});

test('Die Flucht vor ihm zählt sofort, wenn er aus dem Bild verschwunden ist, aber erst, nachdem er darin war', () => {
  for (const art of R.FUEHREN) for (const [x, y] of [[1, 0], [0, 1], [0, -1]]) {
    const s = allesOffen(2), S = N.neu(s, 2); Object.assign(S.regie, { i: 99, naechste: 1e9, schrein: 1e9 }); S.W.zauber = {}; S.stufe = 900; const e = N.gegnerNeu(S, art, S.x - x * 150, S.y - y * 150, 'gluehend'); let t = 0, ende = '';
    while (!ende && t < 1800) { S.leben = S.W.leben; const da = Math.abs(e.x - S.x) < N.BREITE / 2 && Math.abs(e.y - S.y) < N.SICHT_Y; for (const k of N.schritt(s, { x, y })) if (k.a === 'entkommen') { ende = k.a; assert.ok(!da, 'solange man ihn sieht, jagt er'); } t++; }
    assert.equal(ende, 'entkommen', `${art} ${x} ${y}`); assert.ok(t / 30 < (x ? 10 : 25), art + ' nach ' + t / 30); assert.deepEqual([S.gegner.length, S.beute, S.anfuehrer], [0, 0, 0]);
  }
  const s = allesOffen(2), S = N.neu(s, 2); Object.assign(S.regie, { i: 99, naechste: 1e9, schrein: 1e9 }); S.W.zauber = {}; N.gegnerNeu(S, 'daemon', S.x + N.SICHT_X + 60, S.y, 'gluehend'); N.schritt(s, still); assert.equal(S.gegner.length, 1, 'er ist noch unterwegs ins Bild');
});

test('Seine Beute: zwei Stufen für einen wachen Zauber bis Stufe 5, noch vor dem Aufstieg und ohne Neumischen. Gibt es keinen, heilt sie ganz', () => {
  const beginnen = raenge => { const s = allesOffen(3), S = N.neu(s, 5, 'feuerball'); Object.assign(S.regie, { i: 99, naechste: 1e9, schrein: 1e9 }); S.raenge = raenge; N.werteNeu(s); S.W.zauber = {}; S.stufe = 30; S.leben = 20; S.offen = 1; S.mischen = 2; N.gegnerNeu(S, 'vampir', 300, 0, 'gluehend').leben = 0; return [s, S, N.schritt(s, still)]; };
  const [s, S] = beginnen({ feuerball: 7, frostwelle: 6, kettenblitz: 5, sonnenrad: 1 }); assert.deepEqual([S.phase, S.aus, S.wahl.slice().sort(), S.anfuehrer], ['karten', 'beute', ['kettenblitz', 'sonnenrad'], 1]); assert.equal(N.gluehende(S).length, 2); assert.ok(!S.orte.some(o => o.art === 'truhe'), 'keine Truhe');
  assert.equal(N.mischen(s), false); assert.equal(S.mischen, 2); N.waehlen(s, S.wahl.indexOf('kettenblitz')); assert.deepEqual([S.raenge.kettenblitz, S.beute, S.offen, S.aus], [7, 0, 1, 'aufstieg'], 'der Aufstieg kommt danach');
  const [, V, ev] = beginnen({ feuerball: 7, frostwelle: 6 }); assert.equal(V.aus, 'aufstieg'); assert.equal(V.beute, 0); assert.ok(V.leben > V.W.leben * 0.99); assert.ok(ev.some(e => e.a === 'ansage' && /heilt/.test(e.text)));
});

test('Auswertung: sagt, wie die Jagd des glühenden Anführers ausging', () => {
  const s = allesOffen(1); N.neu(s, 1); const n = JSON.parse(JSON.stringify(G.Protokoll.ende(G.Protokoll.neu(s, 'jagd', 'v1.0.161'), s, null))), { bericht } = require('../werkzeuge/auswertung'), text = (e, k = []) => bericht([Object.assign({}, n, { t: 700, e: [[480, 'anfuehrer', 'vampir gluehend']].concat(e), k })]);
  assert.match(text([[525, 'erloschen']]), /Glühender Anführer: vampir ab 8:00, erloschen nach 8:45/); assert.match(text([[490, 'entkommen']]), /entkommen nach 8:10/); assert.match(text([[500, 'besiegt', 'vampir']], [[500, 'b', ['feuerball', 'sonnenrad'], 1, 0, 1]]), /besiegt 8:20, zwei Stufen für sonnenrad/); assert.match(text([[500, 'besiegt', 'vampir']]), /besiegt 8:20, geheilt/); assert.match(text([]), /bis zum Ende da/); assert.ok(!/Nachglühen/.test(text([[500, 'besiegt', 'vampir']], [[500, 'b', ['feuerball'], 0, 0]])));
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
test('Fällt der Wächter, steigt der Nachschub über 20 Sekunden wieder auf das volle Maß, statt auf einen Schlag', () => {
  // Wie viele in einem Augenblick nachkommen, wenn das Feld leer ist: seit = Sekunden, seit zuletzt einer wach war
  const neue = seit => { const s = allesOffen(4), S = N.neu(s, 3); Object.assign(S.regie, { i: 99, schrein: 1e9, phase: 4, naechste: 0 }); S.W.zauber = {}; S.stufe = 900; S.zeit = 16 * 1800; if (seit !== null) S.regie.wache = S.zeit - seit * 30; S.gegner = []; N.schritt(s, still); return S.gegner.length; };
  const voll = neue(null), l = [0, 5, 10, 15, 20, 60].map(neue); assert.ok(voll >= 4); assert.ok(Math.abs(l[0] / voll - N.WACHE.neue) < 0.15, l + ' von ' + voll); l.forEach((n, i) => assert.ok(!i || n >= l[i - 1], 'nie weniger: ' + l)); assert.ok(l[2] > l[0] && l[2] < voll, l + ' von ' + voll); assert.deepEqual(l.slice(4), [voll, voll]);
  // Steht im Spielstand, sonst käme nach dem Fortsetzen alles auf einen Schlag
  const s = allesOffen(4), S = N.neu(s, 3); S.zeit = 9000; S.regie.wache = 8800; assert.equal(Stand.lesen(Stand.schreiben(s), 1).stand.nacht.regie.wache, 8800); for (const kaputt of ['x', -5, 9001]) { S.regie.wache = kaputt; assert.equal(Stand.lesen(Stand.schreiben(s), 1).stand.nacht, null, String(kaputt)); }
});
