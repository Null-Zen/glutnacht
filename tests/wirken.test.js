// Was die Zauber im Feld tun: jede Gestalt einzeln, mit fest aufgestellten Gegnern
const test = require('node:test'), assert = require('node:assert/strict');
const { G, zufallslauf } = require('./hilfe');
const { Nacht: N, Stand, Zauber: Zb, Wirken: Wi, Feld: F } = G;
const ruhe = { x: 0, y: 0 };

// Eine stille Nacht, in der nur die Gestalt form wach ist. gegner: [x, y, mehr]
function feld(form, { rang = 4, linsen = [], gegner = [], talente = {} } = {}) {
  const s = Stand.neu(5); s.profil.talente = talente; const id = Zb.grundzauber(form), S = N.neu(s, 7, id), Fo = Zb.FORMEN[form];
  S.raenge[id] = rang; if (Zb.WANDEL[form]) { S.wege[id] = Fo.weg; S.wandel[id] = form; S.linsen[id] = [Fo.linse]; } else { if (Fo.von) S.wege[id] = form; S.linsen[id] = linsen; }
  Object.assign(S.regie, { naechste: 1e4, schrein: 1e4, i: 99, fenster: 1 }); N.werteNeu(s); S.W.krit = 0; S.schon = 1e4;
  for (const [x, y, mehr] of gegner) { const e = N.gegnerNeu(S, 'gargoyle', x, y); Object.assign(e, { leben: 1e6, voll: 1e6, v: 0, s: 0, t: -1e4 }, mehr); }
  return s;
}
const lauf = (s, sek, bei) => { const ev = []; for (let i = 0; i < sek * 30; i++) { const l = N.schritt(s, ruhe); ev.push(...l); if (bei) bei(s.nacht, l); } return ev; };
const weh = e => 1e6 - e.leben, ringsum = [[60, 0], [0, 60], [-60, 0], [0, -60], [45, 45], [-45, -45]];

test('Jede Gestalt trifft, und zwar immer unter dem Namen ihres Grundzaubers', () => {
  for (const form in Zb.FORMEN) {
    const s = feld(form, { gegner: ringsum }); s.nacht.schon = ['eispanzer', 'spiegelsaal', 'eisfestung'].includes(form) ? 0 : 1e4; lauf(s, 8);
    assert.ok(Object.keys(s.nacht.schadenNach).every(k => k === Zb.grundzauber(form)), form); assert.ok(s.nacht.schadenNach[Zb.grundzauber(form)] > 50, `${form}: ${s.nacht.schadenNach[Zb.grundzauber(form)]}`);
  }
});

test('Jede erlaubte Linse läuft in jeder Gestalt sauber und nach JSON und zurück gleich weiter', () => {
  for (const form of [...Zb.LISTE, ...Zb.WEGLISTE]) for (const l of Zb.LINSENLISTE) {
    let s = feld(form, { rang: 8, linsen: [l], gegner: ringsum }); lauf(s, 2); const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, '', form + ' ' + l);
    s.nacht.W = null; N.werteNeu(s); lauf(s, 2); lauf(r.stand, 2); assert.deepEqual(JSON.parse(Stand.schreiben(r.stand)), JSON.parse(Stand.schreiben(s)), form + ' ' + l);
  }
});

test('Keine Linse ist wirkungslos, in keiner Gestalt', () => {
  const ablauf = (form, linse) => { const s = feld(form, { gegner: [[15, 0, { s: 5 }], ...ringsum, [0, 118], [0, 200], [300, 10], [190, 0]] }), S = s.nacht, id = Zb.grundzauber(form); if (linse) S.linsen[id] = S.linsen[id].concat(linse); N.werteNeu(s); S.schon = 0; let kalt = 0, weg = 0; const orte = S.gegner.map(e => [e.x, e.y]);
    lauf(s, 26, Q => {   // niemand weicht zurück, und immer wieder kommt ein Schwacher, der gleich fällt
      Q.leben = Q.W.leben; Q.erf = 0; Q.gegner.slice(0, orte.length).forEach((e, i) => { weg += Math.hypot(e.x - orte[i][0], e.y - orte[i][1]); [e.x, e.y] = orte[i]; if (e.lang > 0) kalt++; });
      if (Q.zeit % 20 === 0) Object.assign(N.gegnerNeu(Q, 'daemon', 50, 50), { v: 0, s: 0, leben: 1 });
    });
    return S.gegner.slice(0, orte.length).map(weh).join() + kalt + ' ' + weg.toFixed(3); }, tot = [];
  for (const form in Zb.FORMEN) { const ohne = ablauf(form), da = Zb.WANDEL[form] ? [Zb.WANDEL[form].linse] : []; for (const l of Zb.LINSENLISTE) if (Zb.passt(l, da) && ablauf(form, l) === ohne) tot.push(form + ' ' + l); } assert.deepEqual(tot, []);
});

test('Feuer: Getroffene brennen nach. Stirbt ein Brennender, springt der Rest auf Nachbarn über', () => {
  const s = feld('feuerball', { gegner: [[200, 0], [260, 0]] }), S = s.nacht, [a, b] = S.gegner; S.takt.feuerball = 1e4; a.brand = 100; a.brandvon = 'feuerball';
  lauf(s, 5); assert.ok(weh(a) > 98 && weh(a) <= 100.001, 'brennt ganz ab: ' + weh(a)); assert.equal(weh(b), 0); assert.ok(Math.abs(S.schadenNach.feuerball - weh(a)) < 1e-6);
  a.brand = 80; a.leben = 0; const ev = lauf(s, 0.05); assert.ok(b.brand > 0 && b.brand <= 80); assert.ok(ev.some(e => e.a === 'funkenflug'));
});

test('Eis: Frostwelle trifft jeden einmal, lässt erstarren und dann langsam werden', () => {
  const s = feld('frostwelle', { rang: 1, gegner: [[80, 0], [110, 0], [300, 0]] }), S = s.nacht; let starr = 0, lang = 0; const ev = lauf(s, 1, N => { starr = Math.max(starr, N.gegner[0].starr); lang = Math.max(lang, N.gegner[0].lang); });
  assert.equal(ev.filter(e => e.a === 'schaden').length, 2); assert.equal(weh(S.gegner[2]), 0); assert.ok(starr > 0.3 && lang > starr);
});

test('Scherbenfrost: nur wer erstarrt stirbt, zerspringt. Frostblüte: auch wer nur ausgekühlt ist', () => {
  const zerspringt = (form, eis) => { const s = feld(form, { gegner: [[200, 0], [230, 0]] }), S = s.nacht; S.takt.frostwelle = 1e4; S.gegner[0].eis = eis; S.gegner[0].leben = 0; const n = S.gegner[1]; return [lauf(s, 1).some(e => e.a === 'scherben'), weh(n) > 0]; };
  assert.deepEqual(zerspringt('scherbenfrost', 0.3), [true, true]); assert.deepEqual(zerspringt('scherbenfrost', 0), [false, false]);
  const eis = form => { const s = feld(form, { gegner: [[80, 0]] }), S = s.nacht; let m = 0; lauf(s, 1, () => { m = Math.max(m, S.gegner[0].eis); }); return m; }; assert.ok(eis('frostbluete') > eis('scherbenfrost') * 1.5);
});

test('Eispanzer: fängt einen Treffer ganz ab, zerspringt, wächst nach; der Spiegelsaal schleudert Scherben', () => {
  for (const form of ['eispanzer', 'spiegelsaal']) {
    const s = feld(form, { gegner: [[15, 0, { s: 40, v: 40 }], [160, 30]] }), S = s.nacht; S.gegner[0].hieb = 1e4; lauf(s, 11); assert.equal(S.panzer, S.W.zauber.frostwelle.anzahl, 'voll aufgebaut'); assert.ok(weh(S.gegner[1]) > 0, 'ist er ganz, bricht die Welle von selbst hervor'); lauf(s, 1); S.gegner[0].starr = 0; const voll = S.panzer;
    S.leben = S.W.leben; S.schon = 0; S.gegner[0].hieb = 0; const ev = lauf(s, 0.05); assert.ok(ev.some(e => e.a === 'zerspringt')); assert.equal(S.leben, S.W.leben, 'kein Schaden'); assert.equal(S.panzer, voll - 1); assert.deepEqual(S.erlitten, {});
    const wehtun = weh(S.gegner[1]); S.gegner[0].hieb = 1e4; assert.equal(S.wirkungen.filter(p => p.art === 'scherbe').length, form === 'spiegelsaal' ? 14 : 0); lauf(s, 1); assert.ok(form === 'eispanzer' || weh(S.gegner[1]) >= wehtun); lauf(s, 8); assert.equal(S.panzer, voll, 'nachgewachsen');
    S.panzer = 0; S.schon = 0; S.takt.frostwelle = 3; S.gegner[0].hieb = S.gegner[0].starr = 0; lauf(s, 0.05); assert.ok(S.leben < S.W.leben, 'ohne Schicht trifft es');
  }
});

test('Blitz: Die Kette springt von einem zum nächsten, der Donnerkeil sucht den Stärksten', () => {
  let s = feld('kettenblitz', { rang: 1, gegner: [[100, 0], [140, 40], [180, 0], [400, 300]] }); const k = lauf(s, 0.5).find(e => e.a === 'kette'); assert.equal(k.weg.length, 4, 'Zauberin und drei Gegner'); assert.equal(new Set(k.weg.map(String)).size, 4, 'jeder nur einmal');
  s = feld('donnerkeil', { rang: 1, gegner: [[60, 0, { leben: 1000 }], [260, 0], [-260, 0, { leben: 500 }]] }); lauf(s, 0.6); assert.ok(weh(s.nacht.gegner[1]) >= 100); assert.equal(s.nacht.gegner[0].leben, 1000);
  s = feld('polarlicht', { gegner: ringsum }); lauf(s, 1.5); assert.ok(s.nacht.gegner.every(e => weh(e) > 0 && e.lang > 0), 'trifft alle und bremst sie');
});

test('Weihwasser: Das erste Fläschchen fällt ins Gedränge, jedes weitere mit Abstand daneben, auch bei einem einzigen Gegner', () => {
  const flaschen = (gegner, rang) => { const s = feld('weihwasser', { gegner, rang }), S = s.nacht; S.takt.weihwasser = 0; for (let i = 0; i < 9 && !S.wirkungen.some(p => p.art === 'flasche'); i++) N.schritt(s, ruhe); return { S, l: S.wirkungen.filter(p => p.art === 'flasche') }; };
  const dicht = Array.from({ length: 12 }, (_, i) => [200 + i % 4 * 12, 100 + (i >> 2) * 12]), { l: [erste] } = flaschen(dicht.concat([[-90, 0], [0, -120]]), 1);
  assert.ok(Math.hypot(erste.zx - 218, erste.zy - 112) < 60, `${erste.zx}, ${erste.zy}`);
  for (const gegner of [[[90, 0]], dicht, dicht.concat([[-90, 0], [0, -120], [-200, 200]])]) {
    const { S, l } = flaschen(gegner, 8), r = S.W.zauber.weihwasser.radius; assert.equal(l.length, S.W.zauber.weihwasser.anzahl); assert.ok(l.length >= 3);
    l.forEach((a, i) => l.slice(0, i).forEach(b => assert.ok(Math.hypot(a.zx - b.zx, a.zy - b.zy) >= r * 1.19, 'zu nah beieinander')));
  }
});

test('Weihwasser: Getroffene schlagen schwächer zu. Der Gnadenquell heilt nur, wer darin steht, der Gral geht mit', () => {
  const s = feld('weihwasser', { gegner: [[70, 0]] }), S = s.nacht; lauf(s, 2); assert.ok(S.gegner[0].weihe > 0);
  const treffer = weihe => { const q = feld('feuerball', { gegner: [[15, 0, { s: 40, weihe }]] }), Q = q.nacht; Q.schon = 0; Q.takt.feuerball = 1e4; Q.W.regen = 0; N.schritt(q, ruhe); return 100 - Q.leben; }; assert.ok(Math.abs(treffer(5) / treffer(0) - F.WEIHE) < 1e-9);
  for (const form of ['gnadenquell', 'gral']) {
    const q = feld(form, { rang: 1 }), Q = q.nacht; Q.W.regen = 0; Q.leben = 20; lauf(q, 1); const l = Q.leben; assert.ok(l > 20.5, form + ' heilt: ' + l); assert.equal(Q.wirkungen.filter(p => p.art === 'becken').length, 1);
    Q.x += 400; Q.takt.weihwasser = 1; lauf(q, 0.5); assert.equal(Q.leben > l + 0.2, form === 'gral', form + ' nach dem Weglaufen');
  }
  // Der Gral versiegt nie und liegt nie doppelt
  const g = feld('gral', { rang: 8, talente: { zaubertempo: 5, dauer: 5 } }); lauf(g, 1); lauf(g, 14, Q => assert.equal(Q.wirkungen.length, 1));
});

// Wie weit etwas im Bogenmaß gewandert ist
const gewandert = (S, p, alt) => { const w = Math.atan2(p.y - S.y, p.x - S.x); let d = w - alt; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return [w, d]; };
test('Große Wirkungen folgen festen Bahnen: Wo die Gegner stehen, ändert nichts daran', () => {
  const bahn = (form, gegner, laufe = ruhe) => { const s = feld(form, { rang: 6, gegner }), l = []; for (let i = 0; i < 300; i++) { N.schritt(s, laufe); for (const p of s.nacht.wirkungen) if (p.art !== 'feld') l.push([p.art, Math.round(p.x), Math.round(p.y), p.w && Math.round(p.w * 100)].join()); } return l; };
  for (const form of ['lichtstrahl', 'prisma', 'sonnenrad', 'gewitterwolke', 'flutwelle', 'feuerwalze', 'mondsichel', 'klingenkranz', 'gnadenquell', 'frostwelle']) { const a = bahn(form, [[80, 0]]); assert.ok(a.length > 50, form); assert.deepEqual(a, bahn(form, [[-60, 50], [30, -70], [90, 20]]), form); }
  // Strahl und Woge gehen dorthin, wohin sie läuft, und nach hinten
  for (const [form, art] of [['lichtstrahl', 'strahl'], ['flutwelle', 'flut']]) for (const [x, y] of [[0, -1], [-1, 0]]) {
    const s = feld(form, { gegner: [[80, 0]] }), S = s.nacht; let l = []; for (let i = 0; i < 90 && !l.length; i++) { N.schritt(s, { x, y }); l = S.wirkungen.filter(p => p.art === art); } const p = l[0], r = p.w === undefined ? Math.atan2(p.vy, p.vx) : p.w + p.dauer / 2; assert.ok(Math.cos(r - Math.atan2(y, x)) > 0.95, `${form} ${r}`); assert.ok(l.length >= 2);
  }
  // Die Wolken bleiben im selben Abstand und gleichmäßig verteilt, auch wenn eine neue kommt. Sie wandern im Uhrzeigersinn
  { const s = feld('gewitterwolke', { rang: 8, gegner: [[80, 0]] }), S = s.nacht; const alt = new Map(); let n = 0; for (let i = 0; i < 600; i++) { N.schritt(s, { x: 0, y: i % 60 < 30 ? 1 : -1 }); for (const p of S.wirkungen) { assert.ok(Math.abs(fern(p, S.x, S.y) - 185) < 1); if (alt.has(p)) { const [w, d] = gewandert(S, p, alt.get(p)); assert.ok(d > 0 && d < 0.1, 'ruckt nicht: ' + d); alt.set(p, w); n++; } else alt.set(p, Math.atan2(p.y - S.y, p.x - S.x)); } } assert.ok(n > 500); }
  // Jede Walze rollt ein Stück weiter als die letzte
  { const s = feld('feuerwalze', { rang: 4, gegner: [[80, 0]] }), l = []; lauf(s, 9, S => { for (const p of S.wirkungen) if (p.art === 'walze' && !l.includes(p)) l.push(p); }); assert.ok(l.length >= 3); for (let i = 1; i < l.length; i++) assert.ok(l[i].hin - l[i - 1].hin > 0.8 && l[i].hin - l[i - 1].hin < 2.4); }
});

test('Flutwelle schwemmt Gegner fort, der Gletscher lässt sie erstarren', () => {
  const s = feld('flutwelle', { gegner: [[90, 0, { art: 'daemon', r: 13 }]] }); s.nacht.takt.weihwasser = 0; lauf(s, 1); assert.ok(s.nacht.gegner[0].x > 200, 'weit weg: ' + s.nacht.gegner[0].x);
  const g = feld('gletscher', { gegner: [[90, 0]] }); let starr = 0, feldEis = false; lauf(g, 1.2, S => { starr = Math.max(starr, S.gegner[0].starr); feldEis = feldEis || S.wirkungen.some(p => p.art === 'feld' && p.kalt); }); assert.ok(starr > 0.8); assert.ok(feldEis);
});

test('Licht: Der Strahl durchdringt alles auf seiner Bahn, das Prisma bricht ihn in festem Abstand und wandert um sie herum', () => {
  const s = feld('lichtstrahl', { rang: 1, gegner: [[80, 0], [200, 0], [350, 0], [80, 160]] }); lauf(s, 1); const [a, b, c, d] = s.nacht.gegner.map(weh); assert.ok(a > 0 && b > 0 && c > 0); assert.equal(d, 0, 'daneben');
  const p = feld('prisma', { gegner: [[90, 0], [-300, 40], [0, 380], [0, -380]] }); lauf(p, 11); const w = p.nacht.gegner.map(weh); assert.ok(w.every(n => n > 0), w.join());
  { const q = feld('prisma', { gegner: [[200, 0]] }); let vorher = 0; lauf(q, 5, S => { const l = S.wirkungen.filter(p => p.art === 'prisma'); assert.ok(l.length < 2); if (l[0]) { assert.ok(l[0].w > vorher && l[0].w - vorher < 0.5 || !vorher); vorher = l[0].w; } }); assert.ok(vorher > 3); }
  const t = feld('sonnenrad', { gegner: ringsum }); lauf(t, 2.5); assert.ok(t.nacht.gegner.every(e => weh(e) > 0), 'rundum');
  // Regenbogen: Jede Farbe wirkt anders
  const r = feld('regenbogen', { rang: 8, gegner: [[60, 0], ...Array.from({ length: 13 }, (_, i) => [60 + Math.cos((i - 6) / 5) * 180, Math.sin((i - 6) / 5) * 180])] }); let brand = 0, lang = 0, weihe = 0; lauf(r, 3, S => { for (const e of S.gegner) { if (e.brand) brand = 1; if (e.lang) lang = 1; if (e.weihe) weihe = 1; } }); assert.deepEqual([brand, lang, weihe], [1, 1, 1]);
});

test('Klinge: Der Hieb trifft im Bogen und stößt zurück, der Kranz kreist, Sicheln kehren um, Monde ziehen hinaus', () => {
  let s = feld('geisterklinge', { rang: 1, gegner: [[70, 0, { art: 'daemon', r: 13 }], [-90, 0]] }); lauf(s, 0.6); assert.ok(weh(s.nacht.gegner[0]) > 0 && s.nacht.gegner[0].x > 80); assert.equal(weh(s.nacht.gegner[1]), 0, 'nicht hinter ihr');
  s = feld('mondsichel', { rang: 1, gegner: [[120, 0]] }); s.nacht.W.zauber.geisterklinge.takt = 1e3; const n = lauf(s, 3).filter(e => e.a === 'schaden').length; assert.equal(n, 2, 'hin und zurück'); assert.equal(s.nacht.wirkungen.length, 0, 'wieder gefangen');
  s = feld('klingensturm', { gegner: ringsum }); let klingen = 0; lauf(s, 7, S => { klingen = Math.max(klingen, S.wirkungen.filter(p => p.art === 'seele' && p.bild === 'schwert').length); }); assert.equal(klingen, s.nacht.W.zauber.geisterklinge.anzahl, 'schießen zum Schluss davon');
  s = feld('doppelmond', { gegner: [[60, 0]] }); let weit = 0; lauf(s, 2.4, S => { for (const p of S.wirkungen) weit = Math.max(weit, Math.hypot(p.x, p.y)); }); assert.ok(weit > 250);
});

const leicht = { art: 'daemon', r: 13 }, fern = (e, x, y) => Math.hypot(e.x - x, e.y - y), ALLE = [...Zb.LISTE, ...Zb.WEGLISTE];
// Ein Haufen rechts von der Zauberin, für alle Zauber in Reichweite
const haufen = (x = 110) => [[x, 0, leicht], [x + 24, 24, leicht], [x + 24, -24, leicht], [x + 48, 0, leicht], [x, 40, leicht], [x, -40, leicht]];
test('Bannlinse: Das Pentagramm flammt auf, wo der Zauber einschlägt, und schleudert alle von der Zauberin fort', () => {
  const RINGSUM = ['frostwelle', 'scherbenfrost', 'eispanzer', 'sonnenrad', 'geisterklinge', 'klingenkranz', 'gnadenquell'];
  for (const form of ALLE) {
    const s = feld(form, { linsen: ['bannlinse'], gegner: haufen(...(RINGSUM.includes(form) ? [60] : [])) }), ev = lauf(s, 9), b = ev.filter(e => e.a === 'bann'); assert.ok(b.length >= 1 && b.length <= 2, form + ': höchstens alle fünf Sekunden, ' + b.length);
    const d = Math.hypot(b[0].x, b[0].y); assert.ok(RINGSUM.includes(form) ? d < 5 : d > 50, `${form}: ${d}`);
  }
  // Ohne Treffer kein Pentagramm, und es trägt das Element
  const leer = feld('feuerball', { linsen: ['bannlinse'] }); assert.ok(!lauf(leer, 6).some(e => e.a === 'bann'));
  const f = feld('feuerball', { linsen: ['bannlinse'], gegner: haufen(200) }); let vorher = 0; lauf(f, 6, (Q, l) => { if (l.some(e => e.a === 'bann')) vorher = Q.gegner.map(e => e.x); }); assert.ok(f.nacht.gegner.every((e, i) => e.x > vorher[i] + 15), 'alle weiter weg'); assert.ok(f.nacht.gegner.some(e => e.brand > 0));
  const je = rang => { const q = feld('geisterklinge', { rang, linsen: ['bannlinse'] }); q.nacht.W = null; N.werteNeu(q); return q.nacht.W.zauber.geisterklinge.bann; }; assert.ok(je(4) > je(1) * 2, 'wächst mit dem Rang');
});

test('Strudellinse: Der Strudel reißt vor dem Einsatz auf, wo der Zauber hinzielt, oder der Zauber trägt ihn selbst', () => {
  const weit = [[150, 0, leicht], [150, 75, leicht], [150, -75, leicht], [215, 0, leicht]], breit = S => Math.max(...S.gegner.map(e => fern(e, S.gegner[0].x, S.gegner[0].y)));
  for (const form of ALLE) {
    const s = feld(form, { linsen: ['strudellinse'], gegner: weit }), S = s.nacht, w = S.W.zauber[Zb.grundzauber(form)], o = feld(form, { gegner: weit }); lauf(o, 6); const ev = lauf(s, 6), n = ev.filter(e => e.a === 'strudel').length;
    assert.equal(!!w.traegt, form in { feuerwalze: 1, flutwelle: 1, gewitterwolke: 1, mondsichel: 1, gnadenquell: 1, sonnenrad: 1, klingenkranz: 1, prisma: 1 }, form); assert.ok(w.traegt ? n === 0 : n >= 1 && n <= 2, form + ' ' + n);
    assert.notDeepEqual(S.gegner.map(e => [e.x, e.y]), o.nacht.gegner.map(e => [e.x, e.y]), form + ' zieht');
    assert.ok(S.gegner.every(e => fern(e, 0, 0) > 40), form + ': nie bis zur Zauberin');
  }
  // Der Feuerball fliegt mitten hinein und trifft alle, die sonst zu weit auseinander stünden
  const treffer = linsen => { const s = feld('feuerball', { rang: 1, linsen, gegner: weit }); s.nacht.takt['strudel:feuerball'] = 0; s.nacht.takt.feuerball = 1.2; lauf(s, 2.4); return s.nacht.gegner.filter(e => e.brand > 0).length; }; assert.ok(treffer(['strudellinse']) > treffer([]));
  // Der Keil trifft im Strudel alle mit voller Wucht
  { const s = feld('donnerkeil', { linsen: ['strudellinse'], gegner: [[150, 0, { leben: 2e6, voll: 2e6 }], [180, 0, leicht]] }); s.nacht.takt['strudel:kettenblitz'] = 0; s.nacht.takt.kettenblitz = 0.6; const ev = lauf(s, 0.8).filter(e => e.a === 'schaden' && e.n >= 150); assert.equal(ev.length, 2); assert.ok(Math.abs(ev[0].n - ev[1].n) <= 1, ev.map(e => e.n).join()); }
  // Mit der Bannlinse im selben Zauber wechseln sie sich ab, und kein Pentagramm flammt auf, solange der Strudel zieht oder wo niemand mehr steht
  for (const form of ['feuerball', 'sternenfall', 'frostwelle', 'eispanzer', 'kettenblitz', 'weihwasser', 'lichtstrahl', 'geisterklinge']) {
    const s = feld(form, { linsen: ['strudellinse', 'bannlinse'], gegner: haufen(90) }), id = Zb.grundzauber(form); let folge = '';
    lauf(s, 24, (Q, l) => { for (const e of l) if (e.a === 'strudel') folge += 's'; else if (e.a === 'bann') { folge += 'b'; assert.ok(!Q.wirkungen.some(p => p.art === 'strudel' && p.id === id && p.rest > 0.1), form); } });
    const b = folge.split('b').length - 1, n = folge.length - b; assert.ok(b >= 1 && n >= 2 && b <= n + 1, form + ' ' + folge);
  }
  { const s = feld('feuerball', { rang: 4, linsen: ['bannlinse'], gegner: haufen(150).map(g => [g[0], g[1], { leben: 1, voll: 1 }]) }); assert.ok(!lauf(s, 6).some(e => e.a === 'bann'), 'niemand steht mehr'); }
});

test('Seelenlinse: Immer wieder steigt ein Besiegter auf und wirkt den Zauber beim nächsten Gegner noch einmal, kleiner', () => {
  for (const form of ALLE) {
    const id = Zb.grundzauber(form), s = feld(form, { linsen: ['seelenlinse'], gegner: [[150, 0, { leben: 0, von: id }], [150, 10, { leben: 0, von: id }], [150, 20, { leben: 0, von: 'vergeltung' }], [210, 0], [230, 20], [230, -20]] }), S = s.nacht; S.takt[id] = 1e4; S.panzer = 0;
    let ev = lauf(s, 0.1); assert.equal(ev.filter(e => e.a === 'seele').length, 1, form + ': einer auf einmal, fremde zählen nicht'); ev = lauf(s, 3.5);
    assert.ok(S.gegner.some(e => weh(e) > 0), form + ' trifft'); assert.ok(S.wirkungen.every(p => p.art === 'feld' || p.art !== 'seele'), form + ' vergeht'); assert.equal(Object.keys(S.schadenNach).join(), id);
    const g = Wi.werteVon(S, { id, klein: true }), w = S.W.zauber[id]; assert.ok(g.radius < w.radius && g.anzahl <= w.anzahl);
  }
  // Nur alle Sekunde einer, auch wenn viele fallen, und schneller mit dem Talent
  const wie = talente => { const v = feld('kettenblitz', { linsen: ['seelenlinse'], talente, gegner: [[200, 0]] }); let n = 0; for (let i = 0; i < 150; i++) { Object.assign(N.gegnerNeu(v.nacht, 'daemon', 120, 0), { leben: 0, von: 'kettenblitz' }); n += N.schritt(v, ruhe).filter(e => e.a === 'seele').length; v.nacht.leben = v.nacht.W.leben; v.nacht.erf = 0; assert.ok(v.nacht.wirkungen.filter(p => p.wirkt).length <= Wi.GEISTER); } return n; }; assert.equal(wie({}), 5);
  // Eine kleine Quelle heilt auch
  const q = feld('gnadenquell', { linsen: ['seelenlinse'], gegner: [[30, 0]] }), Q = q.nacht; Q.takt.weihwasser = 1e4; Q.leben = 10; Q.gegner[0].hieb = 1e4; Wi.NACHHALL.gnadenquell(Q, Q.W.zauber.weihwasser, 'weihwasser', 20, 0, 0, 1); lauf(q, 1); assert.ok(Q.leben > 10.5);
});

test('Linsen: Die Karte sagt für jede Gestalt, was die Linse dort tut', () => {
  for (const l of ['bannlinse', 'strudellinse', 'seelenlinse']) { assert.deepEqual(Object.keys(Zb.LINSEN[l].bei).sort(), ALLE.slice().sort(), l); for (const f of ALLE) assert.ok(Zb.LINSEN[l].bei[f].length > 30 && Zb.LINSEN[l].bei[f].length < 150, `${l} ${f} ${Zb.LINSEN[l].bei[f].length}`); }
});

test('Zwillingslinse zaubert jedes dritte Mal doppelt', () => {
  const hiebe = linsen => { const q = feld('geisterklinge', { rang: 1, linsen, gegner: [[60, 0]] }); return lauf(q, 20, Q => { Q.gegner[0].x = 60; }).filter(e => e.a === 'hieb').length; }; const f = hiebe(['zwillingslinse']) / hiebe([]); assert.ok(f > 1.15 && f < 1.4, 'ein Drittel mehr, abzüglich der kurzen Pause: ' + f);
});

test('Volltreffer verdoppeln, Talente wirken im Feld', () => {
  const s = feld('geisterklinge', { rang: 1, gegner: [[60, 0]] }); s.nacht.W.krit = 1; lauf(s, 0.6); assert.ok(Math.abs(weh(s.nacht.gegner[0]) - 2 * s.nacht.W.zauber.geisterklinge.schaden) < 1e-6);
  const r = feld('feuerwalze', { rang: 8, gegner: ringsum }); r.nacht.W.zauber.feuerball.takt = 0.3; lauf(r, 12, S => assert.ok(S.wirkungen.length < 400, 'Wirkungen: ' + S.wirkungen.length));
});

test('Der Endgegner erstarrt nie, wird nicht verschoben und nicht eingesogen', () => {
  for (const form of ['frostwelle', 'donnerkeil', 'gletscher', 'feuersturm', 'geisterklinge', 'klingenkranz', 'eisfestung', 'sturmauge', 'sturmflut', 'leuchtfeuer', 'klingenmuehle']) { const s = feld(form, { rang: 8, linsen: ['bannlinse', 'strudellinse'], gegner: [[90, 0, { art: 'engel', r: 36 }]] }), e = s.nacht.gegner[0]; const alt = G.KI.gegner.engel; G.KI.gegner.engel = () => [0, 0]; try { lauf(s, 4); } finally { G.KI.gegner.engel = alt; } assert.equal(e.starr, 0, form); assert.ok(Math.hypot(e.x - 90, e.y) < 1e-6, form); assert.ok(weh(e) > 0, form); }
});

// Was von einer Art im Feld ist und wie viele es höchstens zugleich waren
const zaehlen = (form, sek, was, gegner = ringsum, rang) => { const s = feld(form, { gegner, rang }); let n = 0; const ev = lauf(s, sek, S => { n = Math.max(n, S.wirkungen.filter(was).length); }); return { s, S: s.nacht, n, ev }; };
test('Feuer vollendet: Aus jedem Stern steigt ein Vogel, der Flammenkreis rollt im festen Abstand mit ihr', () => {
  assert.ok(zaehlen('phoenixschwarm', 3, p => p.art === 'seele' && p.bild === 'vogel').n >= 3);
  const { S, s } = zaehlen('flammenkreis', 1, p => p.art === 'walze'), w = S.W.zauber.feuerball, l = S.wirkungen.filter(p => p.art === 'walze'); assert.equal(l.length, w.anzahl); S.x += 200; N.schritt(s, ruhe); for (const p of l) assert.ok(Math.abs(fern(p, S.x, S.y) - w.kreis) < 1, 'auch nach dem Weglaufen');
});

test('Eis vollendet: Das Eis bricht überall zugleich, und der Wall der Festung hält auf, wer hindurch will', () => {
  const b = zaehlen('eisbruch', 1.4, p => p.art === 'bruch', [[80, 0], [-140, 0]]); assert.equal(b.ev.filter(e => e.a === 'bruch').length, 1); const treffer = b.ev.filter(e => e.a === 'schaden').length; assert.ok(treffer >= 4, 'jeder von Welle und Bruch: ' + treffer);
  const s = feld('eisfestung', { gegner: [[15, 0, { s: 40 }], [320, 0, leicht]] }), S = s.nacht; lauf(s, 6); S.schon = 0; Object.assign(S.gegner[0], { x: 15, y: 0, hieb: 0, starr: 0 }); lauf(s, 0.1); const wall = S.wirkungen.find(p => p.art === 'wall'); assert.ok(wall); assert.ok(fern(S.gegner[0], 0, 0) > 15, 'fortgeschleudert');
  S.schon = 1e4; let starr = 0; const e = S.gegner[1]; e.x = wall.r; e.y = 0; lauf(s, 0.4, () => { starr = Math.max(starr, e.starr); }); assert.ok(starr > 0.3);
});

test('Blitz vollendet: brennendes Pentagramm, Schritte immer weiter hinaus, ein Wirbel, der im Kreis mitreißt', () => {
  assert.ok(zaehlen('himmelsfeuer', 1.5, p => p.art === 'feld' && p.stern).n > 0);
  const d = zaehlen('donnerschritt', 1.2, () => false, [[150, 0]], 1).ev.filter(e => e.a === 'donner').map(e => Math.hypot(e.x, e.y)); assert.ok(d.length >= 6); for (let i = 1; i < d.length; i++) assert.ok(d[i] > d[i - 1] - 1e-6); assert.ok(d[d.length - 1] > d[0] * 5);
  const s = feld('sturmauge', { gegner: [[200, 60, leicht], [200, -60, leicht], [200, 0]] }), S = s.nacht, e = S.gegner[0]; let um = 0, vor = null; lauf(s, 3, () => { const p = S.wirkungen.find(x => x.art === 'wolke'); if (!p) return; const a = Math.atan2(e.y - p.y, e.x - p.x); if (vor != null) um += Math.atan2(Math.sin(a - vor), Math.cos(a - vor)); vor = a; }); assert.ok(Math.abs(um) > 1.5, 'Drehung: ' + um);
});

test('Weihwasser vollendet: Erlöste heilen, die Zange schlägt über den Gegnern zusammen', () => {
  const s = feld('erloesung', { gegner: [[60, 0], [70, 0]] }), S = s.nacht; S.W.regen = 0; lauf(s, 1); S.W.zauber.weihwasser.heilung = 0; S.leben = 20; Object.assign(S.gegner[0], { leben: 0, von: 'weihwasser' }); assert.ok(lauf(s, 2).some(e => e.a === 'erloest')); assert.ok(Math.abs(S.leben - 20 - S.W.zauber.weihwasser.erloest) < 1e-6 || S.leben > 20);
  const f = feld('sturmflut', { gegner: [[200, 110, leicht], [200, -110, leicht], [200, 0, leicht]] }), F2 = f.nacht; assert.ok(lauf(f, 2).some(e => e.a === 'zusammen')); assert.ok(Math.abs(F2.gegner[0].y - F2.gegner[1].y) < 120, 'zusammengeschoben');
});

test('Licht vollendet: Ein einziger Strahl blendet, und jede Farbe verzweigt sich', () => {
  const s = feld('leuchtfeuer', { gegner: [[260, 0, leicht], [-260, 0, leicht]] }), S = s.nacht; assert.equal(S.W.zauber.lichtstrahl.anzahl, 1); S.gegner[0].x = 100; let starr = 0; lauf(s, 4, () => { starr = Math.max(starr, S.gegner[0].starr); }); assert.ok(starr > 0); assert.ok(weh(S.gegner[1]) > 0, 'reicht weit');
  const rund = r => Array.from({ length: 24 }, (_, i) => [Math.cos(i / 3.82) * r, Math.sin(i / 3.82) * r, leicht]).concat([[-60, 0]]), k = feld('kaleidoskop', { gegner: rund(440) }); lauf(k, 4); const p = feld('prisma', { gegner: rund(440) }); lauf(p, 4); const n = s => s.nacht.gegner.filter(e => weh(e) > 0).length; assert.ok(n(k) > n(p), `${n(k)} statt ${n(p)}: die Zweige reichen weiter`);
});

test('Klinge vollendet: Die Mühle zieht in ihre Klingen, jede Sichel zerspringt einmal', () => {
  const s = feld('klingenmuehle', { gegner: [[150, 0, leicht], [30, 0, leicht]] }), S = s.nacht; lauf(s, 2.5); const r = S.W.zauber.geisterklinge.radius; for (const e of S.gegner) assert.ok(Math.abs(fern(e, 0, 0) - r) < 45, `${fern(e, 0, 0)} statt ${r}`);
  const m = zaehlen('mondsplitter', 1.4, p => p.splitter, [[120, 0]], 1); const n = m.S.W.zauber.geisterklinge.anzahl; assert.equal(m.n, 4 * n); assert.equal(m.ev.filter(e => e.a === 'splittert').length, n);
});

// Schaden in einer halben Minute im Gedränge: gleiche Nacht, gleiche Laufstrecke
const leistung = (form, rang, minute, linsen) => { let sum = 0; for (const seed of [1, 2]) { const s = feld(form, { rang, linsen }), S = s.nacht, weg = zufallslauf(seed); S.zufall = seed; S.zeit = 30 * 60 * minute; Object.assign(S.regie, { naechste: 0, i: 99 }); S.schon = 0; S.stufe = 900; for (let i = 0; i < 30 * 30; i++) { S.leben = S.W.leben; S.erf = 0; S.orte = []; N.schritt(s, weg()); } sum += S.schadenNach[Zb.grundzauber(form)]; } return sum; };
// Die Verwandlungen werden mit Mitternacht neu gebaut. Bis dahin genügt es, dass keine ein Rückschritt ist
test('Jede Verwandlung schlägt ihren Weg im Gedränge', () => {
  const schwach = []; for (const id in Zb.WANDEL) { const v = Zb.WANDEL[id], f = leistung(id, 8, 9.5) / leistung(v.weg, 8, 9.5); if (process.env.ZEIGEN) console.log(id, f.toFixed(2)); if (!(f > 1.05)) schwach.push(`${id} ${f.toFixed(2)}`); } assert.deepEqual(schwach, []);
});

test('Keine Evolution ist ein Rückschritt: Schon auf Rang 4 leistet sie im Gedränge mehr als ihr Zauber', () => {   // der Eispanzer schützt dazu
  const schwach = []; for (const id of Zb.LISTE) { const vor = leistung(id, 4, 7); for (const w of Zb.ZAUBER[id].wege) { const f = leistung(w, 4, 7) / vor; if (process.env.ZEIGEN) console.log(w, f.toFixed(2)); if (!(f > 1.05)) schwach.push(`${w} ${f.toFixed(2)}`); } } assert.deepEqual(schwach, []);
});
