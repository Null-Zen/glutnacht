// Was die Zauber im Feld tun: jede Gestalt einzeln, mit fest aufgestellten Gegnern
const test = require('node:test'), assert = require('node:assert/strict');
const { G, zufallslauf, allesOffen } = require('./hilfe');
const { Nacht: N, Stand, Zauber: Zb, Linsen: Ln, Wirken: Wi, Feld: F } = G;
const ruhe = { x: 0, y: 0 }, ALLE = Object.keys(Zb.FORMEN);

// Eine stille Nacht, in der nur die Gestalt form wach ist. gegner: [x, y, mehr]
function feld(form, { rang = Zb.grenze(Zb.FORMEN[form].von), linse, gegner = [], talente = {} } = {}) {
  const s = allesOffen(5); s.profil.talente = talente; const id = Zb.grundzauber(form), S = N.neu(s, 7, id);
  S.raenge[id] = rang; if (form !== id) S.evo[id] = form; if (linse) S.linse[id] = linse;
  Object.assign(S.regie, { naechste: 1e4, schrein: 1e4, i: 99 }); N.werteNeu(s); S.W.krit = 0; S.schon = 1e4;
  for (const [x, y, mehr] of gegner) { const e = N.gegnerNeu(S, 'gargoyle', x, y); Object.assign(e, { leben: 1e6, voll: 1e6, v: 0, s: 0, t: -1e4 }, mehr); }
  return s;
}
const lauf = (s, sek, bei) => { const ev = []; for (let i = 0; i < sek * 30; i++) { const l = N.schritt(s, ruhe); ev.push(...l); if (bei) bei(s.nacht, l); } return ev; };
const werte = s => Object.values(s.nacht.W.zauber)[0], weh = e => 1e6 - e.leben, fern = (e, x, y) => Math.hypot(e.x - x, e.y - y);
const leicht = { art: 'daemon', r: 13 }, ringsum = [[60, 0], [0, 60], [-60, 0], [0, -60], [45, 45], [-45, -45]];
// Ein Haufen rechts von der Zauberin, für alle Zauber in Reichweite
const haufen = (x = 110) => [[x, 0, leicht], [x + 24, 24, leicht], [x + 24, -24, leicht], [x + 48, 0, leicht], [x, 40, leicht], [x, -40, leicht]];
// Was von einer Art im Feld ist und wie viele es höchstens zugleich waren
const zaehlen = (form, sek, was, gegner = ringsum, rang) => { const s = feld(form, { gegner, rang }); let n = 0; const ev = lauf(s, sek, S => { n = Math.max(n, S.wirkungen.filter(was).length); }); return { s, S: s.nacht, n, ev }; };

test('Jede Gestalt trifft, und zwar immer unter dem Namen ihres Grundzaubers', () => {
  for (const form of ALLE) { const s = feld(form, { gegner: ringsum.concat([[185, 0], [0, -185], [150, 40]]) }), id = Zb.grundzauber(form); lauf(s, 8); assert.deepEqual(Object.keys(s.nacht.schadenNach), [id], form); assert.ok(s.nacht.schadenNach[id] > 100, `${form}: ${s.nacht.schadenNach[id]}`); }
});

test('Jede Linse läuft in jeder Gestalt sauber und nach JSON und zurück gleich weiter', () => {
  for (const form of ALLE) for (const l of Ln.LISTE) {
    let s = feld(form, { rang: form in Zb.ZAUBER ? 4 : undefined, linse: l, gegner: ringsum }); s.nacht.leben = 60; lauf(s, 2); const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, '', form + ' ' + l);
    s.nacht.W = null; N.werteNeu(s); lauf(s, 1.5); lauf(r.stand, 1.5); assert.deepEqual(JSON.parse(Stand.schreiben(r.stand)), JSON.parse(Stand.schreiben(s)), form + ' ' + l);
  }
});

// Die Vielfaltlinse braucht ein zweites Element, das ist gewollt (vom Nutzer)
test('Keine Linse ist wirkungslos, in keiner Gestalt', () => {
  const ablauf = (form, linse, zweiter) => { const s = feld(form, { linse, gegner: [[15, 0], ...ringsum, [0, 118], [0, 200], [300, 10], [190, 0], [110, 110]] }), S = s.nacht; if (zweiter) { S.raenge[zweiter] = 2; N.werteNeu(s); S.W.krit = 0; } let kalt = 0, weg = 0; const orte = S.gegner.map(e => [e.x, e.y]);
    lauf(s, 14, (Q, ev) => {   // niemand weicht zurück, immer wieder fällt ein Schwacher, ab und zu gibt es Glut, und ab und zu steckt sie unter halbem Leben etwas ein
      Q.leben = Q.W.leben * 0.4; if (Q.zeit % 60 === 0) Ln.ruestung(Q, 5, ev); Q.erf = 0; Q.gegner.slice(0, orte.length).forEach((e, i) => { weg += Math.hypot(e.x - orte[i][0], e.y - orte[i][1]); [e.x, e.y] = orte[i]; if (e.lang > 0) kalt++; }); Q.funde = Q.funde.filter(f => f.art === 'glut' || f.art === 'seele'); for (const f of Q.funde) if (f.art === 'seele') Object.assign(f, { x: 5, y: 0, zu: 1 });
      if (Q.zeit % 45 === 0) Q.funde.push({ art: 'glut', x: 5, y: 0, ax: 5, ay: 0, zu: 1, n: 1 });
      if (Q.zeit % 20 === 0) Object.assign(N.gegnerNeu(Q, 'daemon', 50, 50), { v: 0, s: 0, leben: 1 });
    });
    return S.gegner.slice(0, orte.length).map(weh).join() + kalt + ' ' + weg.toFixed(3); }, tot = [];
  for (const form of ALLE) { const ohne = ablauf(form), dazu = Zb.FORMEN[form].element === 'licht' ? 'feuerball' : 'sonnenrad'; for (const l of Ln.LISTE) if (l === 'vielfaltlinse' ? ablauf(form, l, dazu) === ablauf(form, '', dazu) : ablauf(form, l) === ohne) tot.push(form + ' ' + l); } assert.deepEqual(tot, []);
});

// ---------- Elemente ----------
test('Feuer: Getroffene brennen nach. Stirbt ein Brennender, springt der Rest auf Nachbarn über', () => {
  const s = feld('feuerball', { gegner: [[200, 0], [260, 0]] }), S = s.nacht, [a, b] = S.gegner; S.takt.feuerball = 1e4; a.brand = 100; a.brandvon = 'feuerball';
  lauf(s, 5); assert.ok(weh(a) > 98 && weh(a) <= 100.001, 'brennt ganz ab: ' + weh(a)); assert.equal(weh(b), 0); assert.ok(Math.abs(S.schadenNach.feuerball - weh(a)) < 1e-6);
  a.brand = 80; a.leben = 0; lauf(s, 0.05); assert.ok(b.brand > 0 && b.brand <= 80);
  const tod = (leben, brand) => { const s = feld('feuerball', { gegner: [[200, 0]] }), e = s.nacht.gegner[0]; s.nacht.takt.feuerball = 1e4; Object.assign(e, { leben, brand, brandvon: 'feuerball' }); return lauf(s, 1).find(q => q.a === 'tod').verbrannt; }; assert.deepEqual([tod(5, 100), tod(0, 0)], [true, false], 'nur wer verbrennt, lodert auf');
});
test('Die Frostwelle hat keinen blinden Fleck: Wer ihr entgegenläuft, wird genau einmal getroffen, auch wenn mehrere Wellen zugleich laufen', () => {
  for (const [form, rang] of [['frostwelle', 1], ['frostwelle', 4], ['eisbruch']]) for (const v of [0, 60, 250, 420]) {
    const s = feld(form, { rang, gegner: Array.from({ length: 60 }, (_, i) => { const a = i * 2.4, d = 50 + i * 2.3; return [Math.cos(a) * d, Math.sin(a) * d, leicht]; }) }), S = s.nacht, n = {}, da = {}; let wellen = 0, los = false;
    for (let i = 0; i < 200; i++) {
      for (const e of S.gegner) { const d = Math.hypot(e.x, e.y), k = d > 25 && los ? Math.max(0, 1 - v / 30 / d) : 1; e.x *= k; e.y *= k; e.starr = 0; }
      const ev = N.schritt(s, ruhe), w = S.wirkungen.filter(p => p.art === 'welle'); if (w.length && !los) { los = true; wellen = w.length; S.takt[Zb.grundzauber(form)] = 1e4; } if (!los) continue;
      for (const e of S.gegner) if (Math.hypot(e.x, e.y) - e.r < werte(s).radius - 25) da[e.nr] = 1;
      for (const e of S.gegner) n[e.nr] = (n[e.nr] || 0) + ev.filter(q => q.a === 'schaden' && q.x === e.x && q.y === e.y - e.r).length;
      if (!w.length) break;
    }
    assert.ok(Object.keys(da).length > 15, form); for (const nr in da) assert.ok(n[nr] >= 1 && n[nr] <= wellen, `${form} Stufe ${rang}, Tempo ${v}: Gegner ${nr} ${n[nr]} mal getroffen, ${wellen} Wellen`);
  }
});
test('Eis: Die Frostwelle trifft jeden einmal, lässt erstarren und dann langsam werden', () => {
  const s = feld('frostwelle', { rang: 1, gegner: [[80, 0], [110, 0], [300, 0]] }), S = s.nacht; let starr = 0, lang = 0; const ev = lauf(s, 1, N => { starr = Math.max(starr, N.gegner[0].starr); lang = Math.max(lang, N.gegner[0].lang); });
  assert.equal(ev.filter(e => e.a === 'schaden').length, 2); assert.equal(weh(S.gegner[2]), 0); assert.ok(starr > 0.3 && lang > starr);
});
test('Wasser: Geweihte schlagen schwächer zu. Weihwasser, Gral und Geysire weihen, die Wogen schwemmen nur fort', () => {
  for (const form of ALLE.filter(f => Zb.FORMEN[f].element === 'wasser')) { const s = feld(form, { gegner: ringsum }); let n = 0; lauf(s, 4, S => { if (S.gegner.some(e => e.weihe > 0)) n++; }); assert.equal(n > 0, Zb.grundzauber(form) === 'weihwasser', form); }
  const s = feld('weihwasser', { gegner: [[70, 0]] }), S = s.nacht; lauf(s, 2); assert.ok(S.gegner[0].weihe > 0);
  const treffer = weihe => { const q = feld('feuerball', { gegner: [[15, 0, { s: 40, weihe }]] }), Q = q.nacht; Q.schon = 0; Q.takt.feuerball = 1e4; Q.W.regen = 0; N.schritt(q, ruhe); return 100 - Q.leben; }; assert.ok(Math.abs(treffer(5) / treffer(0) - F.WEIHE) < 1e-9);
});
test('Der Endgegner erstarrt nie, wird nicht verschoben und nicht eingesogen', () => {
  const alt = G.KI.gegner.engel; G.KI.gegner.engel = () => [0, 0];
  try { for (const form of ALLE) for (const linse of ['bannlinse', 'strudellinse']) { const s = feld(form, { linse, gegner: [[120, 0, { art: 'engel', r: 36 }]] }), e = s.nacht.gegner[0]; lauf(s, 8); assert.equal(e.starr, 0, form); assert.ok(Math.hypot(e.x - 120, e.y) < 1e-6, form); assert.ok(weh(e) > 0, form); } } finally { G.KI.gegner.engel = alt; }
});
test('Volltreffer verdoppeln, und auch bei schnellstem Takt bleibt das Feld überschaubar', () => {
  const s = feld('geisterklinge', { rang: 1, gegner: [[60, 0]] }); s.nacht.W.krit = 1; lauf(s, 0.6); assert.ok(Math.abs(weh(s.nacht.gegner[0]) - 2 * werte(s).schaden) < 1e-6);
  for (const form of ALLE) { const r = feld(form, { rang: Zb.grenze(Zb.FORMEN[form].von), gegner: ringsum }); werte(r).takt = 0.4; lauf(r, 5, S => assert.ok(S.wirkungen.length < 420, form + ' Wirkungen: ' + S.wirkungen.length)); }
});

// ---------- Drei Arten, ihren Ort zu finden ----------
test('Große Wirkungen folgen festen Bahnen oder bleiben bei ihr: Wo die Gegner stehen, ändert nichts daran', () => {
  const bahn = (form, gegner) => { const s = feld(form, { rang: form in Zb.ZAUBER ? 4 : 6, gegner }), l = []; for (let i = 0; i < 300; i++) { N.schritt(s, ruhe); for (const p of s.nacht.wirkungen) if (!['feld', 'splitter', 'funke', 'scherbe'].includes(p.art)) l.push([p.art, Math.round(p.x), Math.round(p.y), p.w && Math.round(p.w * 100)].join()); } return l; };
  for (const form of ALLE) { if (Zb.FORMEN[form].art === 'sucht' || form === 'eispanzer') continue; const a = bahn(form, [[80, 0]]); assert.ok(a.length > (['spiegelsaal'].includes(form) ? -1 : 25), form + ' ' + a.length); assert.deepEqual(a, bahn(form, [[-60, 50], [30, -70], [90, 20]]), form); }
  // Splitter und Scherben fliegen im festen Muster los
  for (const form of ['eispanzer', 'spiegelsaal', 'eisfestung']) { const los = g => { const s = feld(form, { gegner: g }); let l = null; lauf(s, 1, S => { const p = S.wirkungen.filter(p => p.art === 'splitter'); if (!l && p.length) l = p.map(q => [Math.round(q.vx), Math.round(q.vy)]); }); return l; }; const a = los([[80, 0]]); assert.equal(a.length, werte(feld(form)).anzahl); assert.deepEqual(a, los([[-60, 50], [30, 150]]), form); }
  // Splitter drehen sich nicht: Jeder Einsatz geht in dieselben Richtungen, auch wenn eine Hülle zerspringt. Auf Stufe 1 sind es oben, rechts, unten und links
  for (const [form, raenge] of [['eispanzer', [1, 2, 3, 4, 5]], ['spiegelsaal', [6, 10]], ['eisfestung', [6, 10]]]) for (const rang of raenge) for (const talente of [{}, { geschosse: 1, zaubertempo: 1 }]) {
    const s = feld(form, { rang, talente }), S = s.nacht, da = new Set(), l = []; const sieh = () => { const p = S.wirkungen.filter(p => p.art === 'splitter' && !da.has(p) && !p.zurueck); if (p.length) l.push(p.map(q => { da.add(q); return [Math.round(q.vx), Math.round(q.vy)].join(' '); }).join()); };
    lauf(s, 14, sieh); S.panzer = 1; Wi.abfangen(S, []); sieh(); assert.ok(l.length >= 5, form + ' ' + l.length); assert.equal(new Set(l).size, 1, `${form} ${rang}`); assert.ok(l[0].startsWith('0 -330'), l[0]); if (rang === 1 && !talente.geschosse) assert.equal(l[0], '0 -330,330 0,0 330,-330 0');
  }
});
test('Kein Zufall: Wohin ein Zauber geht und wen er trifft, hängt nie vom Glück ab', () => {
  const ablauf = (form, linse, zufall) => { const s = feld(form, { linse, gegner: ringsum.concat(haufen(), [[-150, 60, leicht], [-170, 80, leicht], [90, -150, leicht], [0, 210, leicht], [50, 50, { leben: 1 }], [-40, 90, { leben: 1 }], [140, 20, { leben: 1 }]]) }), S = s.nacht, l = []; S.zufall = zufall;
    // Wen der Rückstoß aus dem Bild schiebt, den setzt das Spiel an zufälliger Stelle neu ein. Darum holt der Test ihn vorher zurück
    lauf(s, 9, Q => { for (const e of Q.gegner) if (Math.abs(e.x) > 300 || Math.abs(e.y) > 600) { e.x /= 3; e.y /= 3; } l.push(Q.wirkungen.map(p => [p.art, p.x.toFixed(2), p.y.toFixed(2), p.w == null ? '' : p.w.toFixed(3)].join(' ')).join()); l.push(Q.gegner.map(e => e.leben.toFixed(1)).join()); }); return l; };
  for (const form of ALLE) for (const linse of [undefined, 'seelenlinse']) { const a = ablauf(form, linse, 1), b = ablauf(form, linse, 987654321), i = a.findIndex((x, k) => x !== b[k]); assert.equal(i, -1, `${form} ${linse || ''}: anders ab Schritt ${i >> 1}`); }
});
test('Prisma: Jeder dritte Treffer in Violett springt mit vollem Schaden auf den nächsten Nachbarn über', () => {
  const s = feld('prisma', { gegner: [[100, 0], [150, 0], [100, 300]] }), S = s.nacht, w = Object.assign({}, werte(s)); S.takt.sonnenuhr = 1e4; delete w.stoss; const v = Zb.faerben(Object.assign({}, w), 'blitz', 1), uebers = [];
  for (let i = 1; i <= 12; i++) { const vor = weh(S.gegner[1]), ev = []; F.rastern(S); F.treffen(S, S.gegner[0], 'sonnenuhr', w, ev, { wirkt: v }); if (ev.some(e => e.a === 'zack')) { uebers.push(i); assert.ok(Math.abs(weh(S.gegner[1]) - vor - w.schaden) < 1e-6); } } assert.deepEqual(uebers, [3, 6, 9, 12]); assert.equal(weh(S.gegner[2]), 0);
});
test('Feuerball und Phönixschwarm: fliegen geradeaus auf den Nächsten, weitere auf den Zweitnächsten, auch wenn anderswo mehr stehen', () => {
  for (const form of ['feuerball', 'phoenixschwarm']) {
    const s = feld(form, { gegner: [[0, 150], [-190, 0]].concat(haufen(230)) }), ziel = [], bahn = []; lauf(s, 1.2, S => S.wirkungen.filter(p => p.art === 'ball').forEach(p => { if (!ziel.includes(p)) ziel.push(p); if (p === ziel[0]) bahn.push([p.x - S.x, p.y - S.y]); }));
    assert.deepEqual(ziel.slice(0, 2).map(p => [p.zx, p.zy].map(Math.round).join()), ['0,150', '-190,0'], form); assert.ok(bahn.length > 3 && bahn.every(([x]) => Math.abs(x) < 1e-6), form + ' ohne Bogen');
  }
  const e = feld('feuerball', { gegner: [[0, 150]] }); lauf(e, 1.5); assert.ok(weh(e.nacht.gegner[0]) >= 2 * werte(e).schaden, 'steht nur einer da, nehmen ihn beide');
});
test('Klare Suche: Blitze treffen die Nächsten, Sterne regnen um den Stärksten, jeder Feuervogel jagt einen anderen', () => {
  const k = feld('kettenblitz', { gegner: [[150, 0], [0, 90], [-120, 0], [200, 60]] }), wege = lauf(k, 0.5).filter(e => e.a === 'kette').map(e => e.weg[1].map(Math.round).join()); assert.deepEqual(wege, ['0,90', '-120,0']);
  const g = feld('sturmauge', { gegner: Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6) * (120 + i * 10), Math.sin(i * Math.PI / 6) * (120 + i * 10)]) }), z = lauf(g, 0.6).filter(e => e.a === 'zack').map(e => Math.round(Math.hypot(e.zx, e.zy))); assert.equal(Math.max(...z), 120 + (werte(g).anzahl - 1) * 10);
  // Der Sternenfall verwüstet die Fläche um den Stärksten, auch wenn anderswo mehr stehen: der erste Stern auf ihn, die übrigen gleichmäßig im Kranz
  const t = feld('sternenfall', { gegner: [[-150, 60, { leben: 2e6, voll: 2e6 }], [0, 180], [30, 0]].concat(haufen()) }), r = werte(t).radius, stern = lauf(t, 2).filter(e => e.a === 'einschlag').slice(0, werte(t).anzahl); assert.equal(stern.length, 8); assert.ok(stern.every(e => e.r === r), 'alle gleich groß');
  assert.deepEqual([stern[0].x, stern[0].y].map(Math.round), [-150, 60]); assert.ok(stern.slice(1).every(e => Math.abs(fern(e, -150, 60) - r * 1.6) < 1e-6)); for (let i = 2; i < 8; i++) assert.ok(Math.abs(fern(stern[i], stern[i - 1].x, stern[i - 1].y) - 2 * r * 1.6 * Math.sin(Math.PI / 7)) < 1e-6);
  // Gegen einen Einzelnen ist der Donnerkeil stärker
  const einer = form => { const q = feld(form, { gegner: [[150, 0]] }); lauf(q, 4); return Object.values(q.nacht.schadenNach)[0]; }; assert.ok(einer('donnerkeil') > 2 * einer('sternenfall'));
  const p = feld('phoenixschwarm', { gegner: haufen().concat(ringsum) }); let n = 0; lauf(p, 6, S => { const l = S.wirkungen.filter(q => q.art === 'jaeger' && q.ziel).map(q => q.ziel); n = Math.max(n, l.length); assert.equal(new Set(l).size, l.length, 'zwei jagen denselben'); }); assert.ok(n >= 3);
});
test('Spiegelsaal: Die Splitter laufen mit ihr mit und kehren genau an den Spiegeln um', () => {
  for (const weg of [ruhe, { x: 1, y: 0 }, { x: -1, y: 1 }]) { const s = feld('spiegelsaal'), S = s.nacht; let n = 0; for (let i = 0; i < 200; i++) { N.schritt(s, weg); for (const p of S.wirkungen) if (p.art === 'splitter') { const d = Math.hypot(p.x - S.x, p.y - S.y); assert.ok(d < Wi.spiegel(S, werte(s)).r + 8, 'nie weiter als die Spiegel: ' + d); if (p.zurueck && p.t < p.dauer / 2 + 0.05) { n++; assert.ok(d > Wi.spiegel(S, werte(s)).r - 40, String(d)); } } } assert.ok(n > 20); }
  const e = feld('eispanzer'), S = e.nacht; let p = null; for (let i = 0; i < 40 && !p; i++) { N.schritt(e, { x: 1, y: 0 }); p = S.wirkungen.find(q => q.art === 'splitter' && q.vx === 0 || q.art === 'splitter' && Math.abs(q.vx) < 1e-6); } const x = p.x; N.schritt(e, { x: 1, y: 0 }); assert.ok(Math.abs(p.x - x) < 1e-6, 'beim Eispanzer fliegen sie geradeaus fort');
});
test('Eisfestung: Der Wall steht ohne Pause, auf jeder Stufe', () => {
  for (let rang = 6; rang <= 10; rang++) for (const talente of [{}, { zaubertempo: 2 }, { dauer: 2 }]) { const s = feld('eisfestung', { rang, talente }); let da = false; lauf(s, 20, S => { const l = S.wirkungen.filter(p => p.art === 'wall'); if (da) assert.ok(l.length >= 1, 'Stufe ' + rang); assert.ok(l.length <= 2); if (l.length) da = true; }); assert.ok(da); }
});
test('Doppelmond und Kaleidoskop lassen der Zauberin ihren Platz, und jedes Muster beginnt immer in derselben Stellung', () => {
  for (const talente of [{}, { weite: 2, geschosse: 1 }]) for (const rang of [6, 10]) {
    const m = feld('doppelmond', { rang, talente }); lauf(m, 8, S => { for (const p of S.wirkungen) if (p.art === 'mond') assert.ok(Math.hypot(p.x - S.x, p.y - S.y) - werte(m).radius >= 69.9, 'ein Mond liegt auf den Hüllen'); });
    const k = feld('kaleidoskop', { rang, talente }), beginn = {}, da = new Set(); k.nacht.zeit = 77; lauf(k, 60, S => { for (const p of S.wirkungen) if (p.art === 'muster') { for (const [, d, r] of Wi.scherben(p, werte(k), p.w)) assert.ok(d - r >= 70, 'eine Scherbe liegt auf den Hüllen: ' + (d - r)); if (!da.has(p)) { da.add(p); (beginn[p.nummer] = beginn[p.nummer] || new Set()).add(p.w.toFixed(4)); } } });
    assert.equal(Object.keys(beginn).length, Wi.MUSTER.length); assert.equal(new Set(Object.values(beginn).flatMap(x => [...x])).size, 1);
  }
});
test('Nur wer Gegner sucht, wartet auf sie. Alle anderen wirken in ihrem Cooldown immer weiter', () => {
  for (const form of ALLE) for (const linse of [undefined, 'strudellinse', 'bannlinse', 'seelenlinse']) {
    const s = feld(form, { linse }), S = s.nacht, id = Zb.grundzauber(form), w = werte(s), sucht = Zb.FORMEN[form].art === 'sucht'; let sieht = 0; const ev = lauf(s, 10, Q => { sieht = Math.max(sieht, Q.wirkungen.length); });
    assert.equal(S.folge[id] || 0, sucht ? 0 : Math.floor((10 - 0.4) / w.takt + 1e-6) + 1, form + ' ' + linse); assert.equal(sieht > 0, !sucht, form); assert.ok(!ev.some(e => e.a === 'schaden'));
    if (!sucht || linse) continue;   // steht jemand da, geht es sofort los
    Object.assign(N.gegnerNeu(S, 'gargoyle', S.x + 60, S.y), { leben: 1e6, voll: 1e6, v: 0, s: 0 }); lauf(s, 0.3); assert.equal(S.folge[id], 1, form);
  }
});
// Wie weit etwas im Bogenmaß gewandert ist
const gewandert = (S, p, alt) => { const w = Math.atan2(p.y - S.y, p.x - S.x); let d = w - alt; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return [w, d]; };
test('Die Gewitterwolken wandern im Uhrzeigersinn um sie, mal nah, mal weit und immer im Wechsel, jede Walze rollt ein Stück weiter als die letzte', () => {
  const s = feld('gewitterwolke', { rang: 4, gegner: [[80, 0]] }), S = s.nacht, alt = new Map(), weit = [], { bahn, hub } = Wi.WOLKE; let n = 0;
  for (let i = 0; i < 600; i++) { N.schritt(s, { x: 0, y: i % 60 < 30 ? 1 : -1 }); const je = S.wirkungen.map(p => fern(p, S.x, S.y)); weit.push(...je); if (je.length === 2) assert.ok(Math.abs(je[0] + je[1] - 2 * bahn) < 1, 'eine nah, die andere weit: ' + je); for (const p of S.wirkungen) { if (alt.has(p)) { const [w, d] = gewandert(S, p, alt.get(p)); assert.ok(d > 0 && d < 0.1, 'ruckt nicht: ' + d); alt.set(p, w); n++; } else alt.set(p, Math.atan2(p.y - S.y, p.x - S.x)); } } assert.ok(n > 500);
  assert.ok(Math.abs(Math.min(...weit) - (bahn - hub)) < 1 && Math.abs(Math.max(...weit) - (bahn + hub)) < 1, `${Math.min(...weit)} bis ${Math.max(...weit)}`); assert.ok(bahn - hub > 110, 'nie über ihr selbst');
  const q = feld('feuerwalze', { rang: 1, gegner: [[80, 0]] }), l = []; lauf(q, 9, Q => { for (const p of Q.wirkungen) if (p.art === 'walze' && !l.includes(p)) l.push(p); }); assert.ok(l.length >= 3); for (let i = 1; i < l.length; i++) assert.ok(Math.abs(l[i].hin - l[i - 1].hin - Math.PI / 4) < 1e-9, 'jede 45 Grad weiter');
});

// ---------- Zauber ----------
test('Kettenblitz: Der erste Gegner muss bis auf 200 herankommen, jeder weitere höchstens 100 vom letzten entfernt stehen', () => {
  const kette = gegner => lauf(feld('kettenblitz', { rang: 2, gegner }), 0.5).filter(e => e.a === 'kette').map(e => e.weg.length - 1);
  assert.deepEqual(kette([[205, 0, leicht]]), []); assert.deepEqual(kette([[195, 0, leicht], [195, 120, leicht]]), [1]); assert.deepEqual(kette([[195, 0, leicht], [195, 105, leicht]]), [2], 'bis an den Rand seines Körpers');
});
test('Kettenblitz: springt von einem zum nächsten, jeden nur einmal, auf Stufe 1 trifft er nur einen', () => { for (const [rang, orte] of [[1, 2], [2, 4]]) { const s = feld('kettenblitz', { rang, gegner: [[100, 0], [140, 40], [180, 0], [400, 300]] }), k = lauf(s, 0.5).find(e => e.a === 'kette'); assert.equal(k.weg.length, orte, 'Zauberin und ' + (orte - 1) + ' Gegner'); assert.equal(new Set(k.weg.map(String)).size, orte); } });
test('Kettenblitz: Stufe 2 macht aus dem einzelnen Blitz eine Kette, die Karte zeigt es', () => {
  const K = Zb.ZAUBER.kettenblitz, trifft = r => K.zeilen(K.werte(r)).find(([n]) => n === 'Trifft je Blitz')[1]; assert.deepEqual([1, 2, 3, 4].map(trifft), [1, 3, 7, 7]);
  const a = K.werte(1), b = K.werte(2); assert.equal(a.schaden, b.schaden); assert.ok(b.takt < a.takt);
});
test('Weihwasser: fällt in einer Muschel, acht Würfe im Uhrzeigersinn, jeder näher und kleiner, jede neue Muschel beginnt 45 Grad weiter', () => {
  for (const geschosse of [0, 1]) for (const rang of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const s = feld('weihwasser', { rang, talente: { geschosse }, gegner: [[90, 0]] }), S = s.nacht, w = werte(s), da = new Set(), l = [], was = `Stufe ${rang}, ${w.anzahl}`;
    lauf(s, w.takt / w.anzahl * 68 + 1, Q => { for (const p of Q.wirkungen) if (p.art === 'flasche' && p.warte <= 0 && !da.has(p)) { da.add(p); l.push([p.zx - S.x, p.zy - S.y, p.gross * w.radius]); } });
    assert.ok(l.length > 64, was + ': ' + l.length); const weit = l.map(([x, y]) => Math.hypot(x, y)), grad = l.map(([x, y]) => Math.atan2(y, x) / Math.PI * 180 + 90);
    for (let k = 0; k < 64; k++) {
      const n = k % 8, soll = (k - n) / 8 * 45 + n * 56; assert.ok(Math.abs(Math.sin((grad[k] - soll) * Math.PI / 360)) < 1e-6, `${was}: Wurf ${k} auf ${grad[k]} statt ${soll}`);
      if (n) assert.ok(weit[k] < weit[k - 1] && l[k][2] < l[k - 1][2], was + ': jeder näher und kleiner'); else assert.ok(Math.abs(weit[k] - w.kreis) < 1e-6 && Math.abs(l[k][2] - w.radius) < 1e-6, was + ': der erste am weitesten und größten');
      assert.ok(weit[k] - l[k][2] >= 24, was + ': sie selbst steht frei');
    }
    assert.ok(Math.abs(grad[64] - grad[0]) < 1e-6, was + ': nach acht Muscheln von vorn');
    // Mit den Stufen schließt sich die Muschel: am Anfang Lücken zwischen den äußeren, auf Stufe 8 überlappen sich alle Nachbarn
    const luecke = k => Math.hypot(l[k][0] - l[k + 1][0], l[k][1] - l[k + 1][1]) - l[k][2] - l[k + 1][2]; if (rang < 3) assert.ok(luecke(0) > 0, was); if (rang === 8) for (let k = 0; k < 7; k++) assert.ok(luecke(k) < 0, was);
  }
  // Von einzelnen Würfen zum geschlossenen Bild (vom Nutzer): So viele Becken liegen zugleich, acht sind eine ganze Muschel. Zwischen zwei Würfen vergeht dabei nie mehr Zeit als auf der Stufe davor
  const W = [1, 2, 3, 4, 5, 6, 7, 8].map(r => Zb.ZAUBER.weihwasser.werte(r)), zugleich = W.map(w => w.anzahl * w.dauer / w.takt), pause = W.map(w => w.takt / w.anzahl);
  assert.ok(zugleich.slice(0, 3).every(n => n < 3) && zugleich[3] < 6 && zugleich[6] < 8 && zugleich[7] > 8, String(zugleich)); for (let i = 1; i < 8; i++) assert.ok(pause[i] <= pause[i - 1], 'Stufe ' + (i + 1)); assert.ok(pause[1] < pause[0] && pause[2] < pause[1]);
  // Sie fällt auch neben eine laufende Zauberin in derselben Form, und die Becken sind so groß wie ihr Platz
  const u = feld('weihwasser', { rang: 8, gegner: [[90, 0]] }), U = u.nacht, v = werte(u), alt = new Set(); for (let i = 0, k = 0; i < 200; i++) { N.schritt(u, { x: 1, y: 0 }); for (const p of U.wirkungen) if (p.art === 'flasche' && p.warte <= 0 && !alt.has(p)) { alt.add(p); if (k++ === 0) assert.ok(Math.abs(Math.hypot(p.zx - U.x, p.zy - U.y) - v.kreis) < 12); } }
  assert.ok(new Set(U.wirkungen.filter(p => p.art === 'becken').map(p => p.gross.toFixed(3))).size >= 6);
  // Der Strudel der Strudellinse reißt genau dort auf, wo das nächste Fläschchen fällt
  const s = feld('weihwasser', { rang: 1, linse: 'strudellinse', gegner: [[90, 0]] }), S = s.nacht; let strudel, flasche; lauf(s, 9, Q => { strudel = strudel || Q.wirkungen.find(p => p.art === 'strudel'); if (strudel) flasche = flasche || Q.wirkungen.find(p => p.art === 'flasche'); });
  assert.ok(Math.hypot(strudel.x - flasche.zx, strudel.y - flasche.zy) < 1e-6);
});
test('Eispanzer: fängt einen Treffer ganz ab, zerspringt in Splitter und wächst nach', () => {
  for (const form of ['eispanzer', 'spiegelsaal', 'eisfestung']) {
    const s = feld(form, { gegner: [[15, 0, { s: 40, v: 40 }], [160, 30]] }), S = s.nacht, e = S.gegner[0]; e.hieb = 1e4; lauf(s, 16); assert.equal(S.panzer, werte(s).schichten, 'voll aufgebaut'); assert.ok(weh(S.gegner[1]) > 0, 'Splitter fliegen auch von selbst');
    const voll = S.panzer; S.wirkungen = []; S.takt.eispanzer = 1e4; S.leben = S.W.leben; S.schon = 0; Object.assign(e, { x: S.x + 15, y: S.y, hieb: 0, starr: 0 }); const ev = lauf(s, 0.05); assert.ok(ev.some(x => x.a === 'zerspringt')); assert.equal(S.leben, S.W.leben, 'kein Schaden'); assert.equal(S.panzer, voll - 1); assert.deepEqual(S.erlitten, {}); assert.equal(S.wirkungen.filter(p => p.art === 'splitter').length, werte(s).anzahl);
    e.hieb = 1e4; S.schon = 1e4; lauf(s, Wi.NEU + 0.2); assert.equal(S.panzer, voll, 'nachgewachsen');
    S.panzer = 0; S.schon = 0; S.takt.panzer = 3; Object.assign(e, { x: S.x + 15, y: S.y, hieb: 0, starr: 0 }); lauf(s, 0.05); assert.ok(S.leben < S.W.leben, 'ohne Schicht trifft es');
  }
});
// ---------- Eis tauscht Kraft gegen Schutz ----------
const dorn = (S, x, y, v = 130) => { const l = Math.hypot(x, y), d = { x: S.x + x, y: S.y + y, ax: S.x + x, ay: S.y + y, vx: -x / l * v, vy: -y / l * v, s: 10, rest: 5, von: 'succubus::dorn' }; S.feind.push(d); return d; };
test('An der Frostwelle und ihren Evolutionen zerspringen Dornen, an anderen Zaubern nicht', () => {
  for (const form of ['frostwelle', 'scherbenfrost', 'eisbruch', 'feuerwalze', 'eispanzer', 'eisfestung']) {
    const s = feld(form, { gegner: [[60, 0]] }), S = s.nacht; S.W.leben = S.leben = 1e4; let l = []; for (let i = 0; i < 90 && !S.wirkungen.length; i++) l = N.schritt(s, ruhe); const nah = dorn(S, 100, 20), weit = dorn(S, 330, 0); const ev = lauf(s, 0.4), welle = Zb.grundzauber(form) === 'frostwelle';
    assert.equal(S.feind.includes(nah), !welle, form); assert.ok(S.feind.includes(weit), form + ': außerhalb fliegt er weiter'); assert.equal(ev.filter(e => e.a === 'dornbruch').length, welle ? 1 : 0, form);
  }
});
test('Spiegelsaal: Ein Dorn, der einen Spiegel trifft, fliegt als Splitter zurück. Zwischen den Spiegeln kommt er durch', () => {
  const wurf = daneben => {
    const s = feld('spiegelsaal'), S = s.nacht, w = werte(s); w.takt = 1e4; S.takt.eispanzer = 1e4; S.panzer = 0; S.takt.panzer = 1e4; S.schon = 0; S.W.leben = S.leben = 1e4; S.W.regen = 0;
    const m = Wi.spiegel(S, w), a = m.w + (daneben ? Math.PI / Wi.SPIEGEL.zahl : 0) + 0.12 * 0.4, x = Math.cos(a), y = Math.sin(a); const e = N.gegnerNeu(S, 'gargoyle', S.x + x * 330, S.y + y * 330); Object.assign(e, { leben: 1e6, voll: 1e6, v: 0, s: 0, t: -1e4 });
    dorn(S, x * 290, y * 290); lauf(s, 3); return { heil: S.leben === 1e4, getroffen: e.leben < 1e6 };
  };
  assert.deepEqual(wurf(false), { heil: true, getroffen: true }); assert.deepEqual(wurf(true), { heil: false, getroffen: false });
});
test('Ab drei Wogen schließt sich der Ring: die erste nach oben, der nächste Einsatz in die Lücken', () => {
  for (const [form, rang] of [['flutwelle', 5], ['tsunami', 8], ['sturmflut', 6]]) for (const [x, y] of [[1, 0], [0.3, -1], [-1, 0.4]]) {
    const s = feld(form, { rang, talente: form === 'sturmflut' ? { geschosse: 1 } : {}, gegner: [[2000, 0]] }), S = s.nacht, da = new Set(), l = []; assert.equal(werte(s).anzahl, 3);
    for (let i = 0; i < 300 && l.length < 3; i++) { S.leben = S.W.leben; N.schritt(s, { x, y }); const neu = S.wirkungen.filter(p => p.art === 'flut' && !da.has(p)); neu.forEach(p => da.add(p)); if (neu.length) l.push(neu.map(p => Math.round(((Math.atan2(p.vy, p.vx) * 180 / Math.PI + 90) % 360 + 360) % 360) % 360).filter((g, k) => form !== 'sturmflut' || k % 2 === 0)); }
    const quer = form === 'sturmflut' ? 90 : 0; assert.deepEqual(l.map(w => w.map(g => (g + quer) % 360)), [0, 1, 2].map(k => [0, 120, 240].map(g => (g + k * 60) % 360)), `${form} ${x} ${y}`);
  }
});
test('Donnerschritt: Vier Spuren gehen in alle Ecken, egal wohin sie läuft. Eine fünfte wechselt mit jedem Einsatz die Diagonale', () => {
  for (const [geschosse, soll] of [[0, [[45, 135, 225, 315], [45, 135, 225, 315]]], [1, [[45, 45, 135, 225, 315], [45, 135, 135, 225, 315]]]]) for (const x of [1, -1]) {
    const s = feld('donnerschritt', { talente: { geschosse }, gegner: [[2000, 0]] }), S = s.nacht, da = new Set(), l = [];
    for (let i = 0; i < 300 && l.length < soll.length; i++) { S.leben = S.W.leben; N.schritt(s, { x, y: 0.3 }); const neu = S.wirkungen.filter(p => p.art === 'schritt' && !da.has(p)); neu.forEach(p => da.add(p)); if (neu.length) l.push(neu.filter(p => p.nummer === 4).map(p => { const g = Math.atan2(p.y - S.y, p.x - S.x) * 180 / Math.PI + 90 + 0.1 * 180 / Math.PI; return (Math.round(g / 45) * 45 + 360) % 360; }).sort((a, b) => a - b)); }
    assert.deepEqual(l, soll, String(geschosse));
  }
});
test('Feuersturm: Die Wirbel ziehen gleich schnell auf einer Spirale um die Stelle, an der sie entstanden, und bleiben dort, wenn sie weiterläuft', () => {
  const s = feld('feuersturm', { gegner: [[2000, 0]] }), S = s.nacht; let p = null; for (let i = 0; i < 90 && !p; i++) { N.schritt(s, ruhe); p = S.wirkungen.find(q => q.art === 'wirbel'); } const x = S.x, y = S.y; let weit = Math.hypot(p.x - x, p.y - y), dreh = 0, a = Math.atan2(p.y - y, p.x - x);
  N.schritt(s, { x: 1, y: 0 }); while (S.wirkungen.includes(p)) { const vx = p.x, vy = p.y, d = Math.hypot(p.x - x, p.y - y), b = Math.atan2(p.y - y, p.x - x); assert.ok(d > weit); weit = d; dreh += ((b - a) + Math.PI * 3) % (Math.PI * 2) - Math.PI; a = b; S.leben = S.W.leben; N.schritt(s, { x: 1, y: 0 }); if (S.wirkungen.includes(p)) assert.ok(Math.abs(Math.hypot(p.x - vx, p.y - vy) * 30 - 155) < 4, 'Tempo ' + Math.hypot(p.x - vx, p.y - vy) * 30); }
  assert.ok(weit > 240 && weit < 330, 'so weit: ' + weit); assert.ok(dreh > 3.4 && dreh < 5, 'im Uhrzeigersinn: ' + dreh);
});
test('Zwei Wogen rollen in voller Breite los, ab drei gehen sie als geschlossener Ring auf, ohne ihre Enden übereinander zu legen', () => {
  for (const form of ['flutwelle', 'tsunami']) for (const n of [2, 3, 4, 5, 6]) {   // sechs sind es mit allen Talenten und der Streulinse
    const s = feld(form, { gegner: [[80, 0]] }), S = s.nacht, w = werte(s); w.anzahl = n; let l = []; for (let i = 0; i < 90 && !l.length; i++) { N.schritt(s, ruhe); l = S.wirkungen.filter(p => p.art === 'flut'); }
    w.takt = 1e3; assert.equal(l.length, n); const x = S.x, y = S.y; if (n === 2) { assert.equal(Wi.breite(l[0], w), w.radius); continue; } assert.ok(Wi.breite(l[0], w) < w.radius * 0.5); let vor = 0;
    while (S.wirkungen.includes(l[0])) { const b = Wi.breite(l[0], w), d = Math.hypot(l[0].x - x, l[0].y - y); assert.ok(b >= vor); vor = b; if (d > 20 && b < w.radius) assert.ok(Math.abs(b - d * Math.tan(Math.PI / n)) < 1, `${form} ${n}: ${b} bei ${d}`); N.schritt(s, ruhe); }
    assert.equal(vor, w.radius);
  }
});
test('Sonnenuhr, Prisma und Leuchtfeuer teilen sich einen Zeitplan, und Boni treffen alle gleich', () => {
  const runde = (form, rang, zaubertempo, linse) => {   // im Spiel gemessen, über drei Runden
    const s = feld(form, { rang, linse, gegner: [[90, 0]] }), S = s.nacht, l = []; S.W.zauber.sonnenuhr = Zb.werte(form, rang, Object.assign({}, S.W, { zaubertempo }), linse); S.gegner[0].starr = 1e9;
    let f = 0; for (let i = 0; i < 1400; i++) { S.leben = S.W.leben * 0.5; N.schritt(s, ruhe); if ((S.folge.sonnenuhr || 0) !== f) { f = S.folge.sonnenuhr; l.push(i); } } const n = form === 'leuchtfeuer' ? 18 : 36; assert.ok(l.length > n, form + ' ' + l.length); return (l[n] - l[0]) / 90;
  };
  [12, 10.8, 10.8, 10.8, 10.8, 10.8, 10.8, 10.8].forEach((soll, i) => assert.ok(Math.abs(runde('sonnenuhr', i + 1, 0) - soll) < 0.02, 'Sonnenuhr Stufe ' + (i + 1) + ' ' + runde('sonnenuhr', i + 1, 0)));
  for (const evo of ['prisma', 'leuchtfeuer']) assert.ok(Math.abs(runde(evo, Zb.HOECHSTRANG, 0) - 8.4) < 0.02, evo);
  for (const linse of [undefined, 'glutlinse', 'vergeltungslinse']) for (const tempo of [0, 0.04, 0.12, 0.2, 0.35]) { const a = runde('sonnenuhr', 5, tempo, linse); for (const evo of ['prisma', 'leuchtfeuer']) { const b = runde(evo, Zb.HOECHSTRANG, tempo, linse) * 10.8 / 8.4; assert.ok(Math.abs(a - b) < 0.05, `${evo} ${linse} ${tempo}: ${a} ${b}`); } if (!linse) assert.ok(Math.abs(a - 10.8 * (1 - tempo)) < 0.03, `${tempo}: ${a}`); }
});
// Nach dem n-ten Einsatz kommt ein Aufstieg oder eine Evolution (karte), oder nichts. Liefert die Richtungen des nächsten Einsatzes in Grad
const WOHIN = { walze: p => p.hin == null ? p.w : p.hin, wirbel: p => p.hin, sonne: p => Math.atan2(p.vy, p.vx), sichel: p => Math.atan2(p.vy, p.vx), flut: p => Math.atan2(p.vy, p.vx), hieb: p => p.w, polar: p => Math.atan2(p.vy, p.vx), zeiger: p => p.w, rad: p => p.w, mond: p => p.w };
function danach(form, rang, geschosse, n, karte) {
  const s = feld(form, { rang, talente: geschosse ? { geschosse } : {} }), S = s.nacht, id = Zb.grundzauber(form); let f = 0, da = new Set();
  for (let i = 0; i < 3000; i++) {
    N.schritt(s, ruhe); Object.assign(S, { erf: 0, gegner: [], funde: [] }); const neu = S.wirkungen.filter(p => !da.has(p) && WOHIN[p.art]); da = new Set(S.wirkungen); if ((S.folge[id] || 0) === f) continue; f = S.folge[id] || 0;
    if (n-- === 0) return neu.map(p => WOHIN[p.art](p) * 180 / Math.PI);
    if (n === 0 && karte) { const evo = !!Zb.EVOLUTIONEN[karte]; Object.assign(S, { phase: 'karten', wahl: [karte], aus: evo ? 'fenster' : 'aufstieg', offen: evo ? 0 : 1, orte: evo ? [{ art: 'fenster', x: 900, y: 0, segen: '', nr: 0, element: 'eis', birgt: '', waechter: 0, ganz: true, nah: false }] : [] }); assert.ok(N.waehlen(s, 0)); S.phase = 'lauf'; S.orte = []; f = S.folge[id] || 0; }
  }
  return assert.fail(form + ' wirkt nicht mehr');
}
const abstand = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
test('Eine neue Stufe lässt keinen Zauber anderswo weitermachen: Der nächste Einsatz geht dorthin, wohin er ohnehin gegangen wäre, oder auf die nächste Stelle, die ins neue Muster passt', () => {
  for (const form of ['feuerwalze', 'sonnenuhr', 'sonnenrad', 'mondsichel', 'flutwelle', 'geisterklinge']) for (const hand of [0, 1]) for (let r = 1; r < Zb.REIF; r++) for (const n of [1, 2, 3, 6]) {
    const ohne = danach(form, r, hand, n), mit = danach(form, r, hand, n, form), was = `${form} ${r} ${hand} ${n}: ${ohne[0]} ${mit[0]}`; assert.ok(abstand(ohne[0], mit[0]) <= (ohne.length === mit.length ? 1.5 : 30.01), was);
  }
});
test('Auch die Evolution macht weiter, wo der Zauber war', () => {
  for (const [form, evos] of [['feuerwalze', ['feuersturm', 'flammenkreis']], ['sonnenuhr', ['prisma', 'leuchtfeuer']], ['sonnenrad', ['mittagssonne']], ['mondsichel', ['mondsplitter', 'doppelmond']]]) for (const evo of evos) for (const hand of [0, 1]) for (const n of [1, 2, 3, 5]) {
    const a = danach(form, Zb.REIF, hand, n)[0], b = danach(form, Zb.REIF, hand, n, evo)[0]; assert.ok(abstand(a, b) <= 30.01, `${evo} ${hand} ${n}: ${a} ${b}`);
  }
});
test('Schließen sich die Wogen zum Ring, geht eine davon nach oben, egal wie oft sie vorher gerollt sind', () => { for (const n of [1, 2, 5]) { const l = danach('flutwelle', 3, 0, n, 'flutwelle'); assert.equal(l.length, 3); assert.ok(l.some(x => abstand(x, -90) < 1e-6), n + ' ' + l); } });
// ---------- Linsen mit eigenem Takt ----------
const erste = (s, art, sek = 6) => { s.nacht.erf = -1e9; for (let i = 0; i < sek * 30; i++) { N.schritt(s, ruhe); const p = s.nacht.wirkungen.find(p => p.art === art); if (p) return p; } assert.fail(art + ' kommt nicht'); };
test('Querschlägerlinse: Die Kugel springt weiter, wird mit jedem Sprung größer und härter und zerplatzt. Ganz allein prallt sie ab', () => {
  for (const gegner of [ringsum.concat([[160, 0], [160, 120]]), [[100, 0]]]) {
    const s = feld('feuerball', { rang: 1, linse: 'querschlaegerlinse', gegner }), S = s.nacht, p = erste(s, 'murmel'); S.takt.feuerball = 1e4; S.takt['linse:feuerball'] = 1e4; const r = p.r, traf = []; let knall = null, letzter = 0;
    for (let i = 0; i < 300 && !knall; i++) { const vor = S.gegner.map(e => e.leben), brand = S.gegner.map(e => e.brand); S.gegner.forEach(e => { e.brand = 0; }); const ev = N.schritt(s, ruhe); if (ev.some(e => e.a === 'prall')) { const n = Math.max(...S.gegner.map((e, k) => vor[k] - e.leben)); if (!ev.some(e => e.a === 'murmel')) { assert.ok(n > letzter, n + ' nach ' + letzter); letzter = n; } traf.push(n); } knall = ev.find(e => e.a === 'murmel'); }
    assert.equal(traf.length, Ln.KUGEL.prall + 1); assert.ok(knall && p.r > r * 1.8); assert.ok(!S.wirkungen.some(p => p.art === 'murmel'));
  }
});
test('Jagdlinse: Das Licht kriecht zum Stärksten, wächst an jedem, den es streift, und zerspringt an ihm', () => {
  const lauf1 = streift => { const s = feld('feuerball', { rang: 1, linse: 'jagdlinse', gegner: [[40, 0], [300, 0, { leben: 2e6, voll: 2e6 }]].concat(streift ? [[120, 0], [170, 0], [220, 0]] : []) }), S = s.nacht, p = erste(s, 'licht'), r = p.r, chef = S.gegner[1]; S.takt.feuerball = 1e4; S.takt['linse:feuerball'] = 1e4; let ev; for (let i = 0; i < 240; i++) { S.gegner.forEach(e => { e.brand = 0; }); ev = N.schritt(s, ruhe).find(e => e.a === 'jagd'); if (ev) break; } assert.ok(ev && fern(ev, chef.x, chef.y) < 60); assert.equal(p.ziel, chef.nr); return [2e6 - chef.leben, p.n, p.r - r]; };
  const [a, n, g] = lauf1(true), [b, m] = lauf1(false); assert.ok(n >= 3 && m <= 1 && g > 0); assert.ok(a > b * 1.5, a + ' ' + b);
});
test('Fadenlinse: Was einen verletzt, spüren die anderen zum Teil mit, auch von anderen Zaubern. Danach reißen die Fäden', () => {
  const s = feld('feuerball', { rang: 1, linse: 'fadenlinse', gegner: [[60, 0], [160, 0], [160, 60], [0, 900]] }), S = s.nacht, p = erste(s, 'faden'), [a, b, c, d] = S.gegner; S.takt.feuerball = 1e4; assert.deepEqual([a, b, c].map(e => e.faden), [p.bund, p.bund, p.bund]); assert.equal(d.faden, undefined);
  S.gegner.forEach(e => { e.leben = 1e6; e.brand = 0; }); F.schaden(S, a, 100, 'frostwelle', [], { nach: true }); assert.deepEqual([a, b, c, d].map(e => Math.round(weh(e))), [100, 40, 40, 0]); assert.ok(Math.abs(werte(s).faden - 0.4) < 1e-9);
  a.leben = 10; b.leben = 1e6; F.schaden(S, a, 1e5, 'frostwelle', [], { nach: true }); assert.equal(Math.round(weh(b)), 4, 'nie mehr, als er noch hatte'); lauf(s, 4); assert.ok(!S.gegner.some(e => e.faden === p.bund));
});
test('Schattenlinse: Gegner ringsum gehen auf den Schatten los, Anführer nicht. Dann zerspringt er und verletzt sie. Niemand flieht', () => {
  const s = feld('feuerball', { rang: 1, linse: 'schattenlinse', gegner: [[150, 0, { leben: 1 }], [220, 0], [150, 70], [150, -70], [200, 40], [250, 0, { elite: 'flink' }]] }), S = s.nacht; S.takt['linse:feuerball'] = 0; const p = erste(s, 'schatten'); S.takt.feuerball = 1e4; assert.equal(p.bild, 'gargoyle'); const [a, , , , chef] = S.gegner; S.gegner.forEach(e => { e.v = 60; e.brand = 0; });
  const f = Ln.lockt(S); assert.equal(f(a), p); assert.equal(f(chef), null); assert.equal(f({ x: p.x, y: p.y, art: 'engel' }), null); const vorher = fern(a, p.x, p.y), zu = fern(chef, 0, 0); lauf(s, 0.8); assert.ok(fern(a, p.x, p.y) < vorher - 5); assert.ok(fern(chef, 0, 0) < zu, 'er bleibt bei der Zauberin');
  const vor = a.leben, ev = lauf(s, 2.5); assert.ok(ev.some(e => e.a === 'schattenbruch')); assert.ok(a.leben < vor); assert.ok(!S.wirkungen.some(p => p.art === 'schatten'));
});
test('Erntelinse: Manche Besiegte lassen eine Seele liegen. Sie macht den Zauber stärker, bis zur Grenze. Anführer lassen immer eine große liegen, sie heilt', () => {
  const s = feld('feuerball', { rang: 1, linse: 'erntelinse', gegner: [] }), S = s.nacht, tot = (von, mehr) => { const e = Object.assign(N.gegnerNeu(S, 'daemon', 400, 0), { v: 0, s: 0 }, mehr); F.schaden(S, e, 1e9, von, [], { nach: true }); N.schritt(s, ruhe); }, seelen = () => S.funde.filter(f => f.art === 'seele');
  S.takt.feuerball = 1e4; S.takt['linse:feuerball'] = 0; for (let i = 0; i < 10; i++) tot('feuerball'); assert.equal(seelen().length, 1, 'nicht jeder'); tot('frostwelle', { elite: 'flink' }); assert.deepEqual(seelen().map(f => [f.n, f.von]), [[1, 'feuerball'], [Ln.ERNTE.gross, 'feuerball']], 'der Anführer immer');
  const nimm = () => { S.leben = 10; for (const f of seelen()) Object.assign(f, { x: S.x, y: S.y, ax: S.x, ay: S.y, zu: 1 }); S.W.regen = 0; N.schritt(s, ruhe); return S.leben - 10; }; assert.ok(Math.abs(nimm() - S.W.leben * Ln.ERNTE.leben) < 0.5); assert.equal(S.ladung.feuerball, 1 + Ln.ERNTE.gross);
  assert.ok(Math.abs(Ln.reife(S, 'feuerball', werte(s)) - (1 + 6 * Ln.ERNTE.je)) < 1e-9); const e = Object.assign(N.gegnerNeu(S, 'gargoyle', 500, 0), { leben: 1e6, voll: 1e6 }); F.treffen(S, e, 'feuerball', werte(s), []); assert.ok(Math.abs(weh(e) - werte(s).schaden * 1.06) < 1e-6);
  S.ladung.feuerball = Ln.ERNTE.zahl - 2; S.takt['linse:feuerball'] = 0; tot('frostwelle', { elite: 'flink' }); nimm(); assert.equal(S.ladung.feuerball, Ln.ERNTE.zahl, 'mehr fasst er nicht'); S.takt['linse:feuerball'] = 0; tot('feuerball'); assert.ok(Math.abs(nimm() - S.W.leben * Ln.ERNTE.schluck) < 0.5, 'voll: Seelen heilen ein wenig');
  const ohne = feld('feuerball', { gegner: [] }), O = ohne.nacht; F.schaden(O, Object.assign(N.gegnerNeu(O, 'gargoyle', 400, 0), { elite: 'flink' }), 1e9, 'feuerball', [], { nach: true }); N.schritt(ohne, ruhe); assert.ok(!O.funde.some(f => f.art === 'seele'), 'nur mit der Linse');
});
test('Risslinse: Der Boden springt und bricht kurz darauf auf, auch unter dem, der nicht getroffen wurde', () => {
  const s = feld('feuerball', { rang: 1, linse: 'risslinse', gegner: [[100, 0], [190, 0]] }), S = s.nacht, p = erste(s, 'riss'), b = S.gegner[1]; S.takt.feuerball = 1e4; assert.ok(fern(b, p.x, p.y) < p.r + b.r); b.leben = 1e6; b.brand = 0; assert.ok(!lauf(s, 0.5).some(e => e.a === 'aufbruch')); assert.equal(weh(b), 0); const ev = lauf(s, 0.4); assert.ok(ev.some(e => e.a === 'aufbruch')); assert.ok(Math.abs(weh(b) - werte(s).riss) < werte(s).riss * 0.5);
});
test('Rankenlinse: Der Busch hält fest, wächst mit jedem, der darin fällt, bis zu einer Grenze, und je Zauber gibt es nur einen', () => {
  const s = feld('weihwasser', { linse: 'rankenlinse', gegner: [[60, 0], [60, 40]] }), S = s.nacht, p = erste(s, 'busch'), a = S.gegner[0]; a.v = 60; const x = a.x, r = p.r; S.takt['linse:weihwasser'] = 0; lauf(s, 1, Q => assert.ok(Q.wirkungen.filter(p => p.art === 'busch').length === 1)); assert.ok(Math.abs(a.x - x) < 8, 'kommt kaum voran: ' + (a.x - x));
  const fallen = n => { for (let i = 0; i < n; i++) { const e = N.gegnerNeu(S, 'daemon', p.x, p.y); F.schaden(S, e, 1e9, 'frostwelle', [], { nach: true }); N.schritt(s, ruhe); } }; fallen(3); assert.equal(p.r, r + 3 * Ln.BUSCH.wuchs); fallen(40); assert.ok(Math.abs(p.r - r * Ln.BUSCH.hoechst) < 1e-9);
});
test('Elementlinse: Getroffene nehmen kurz mehr Schaden von allem, was dieses Element hat', () => {
  const s = feld('feuerball', { rang: 1, linse: 'elementlinse', gegner: [[300, 0]] }), S = s.nacht, e = S.gegner[0], nimmt = id => { e.leben = 1e6; F.schaden(S, e, 100, id, [], { nach: true }); return Math.round(weh(e)); }; assert.equal(nimmt('feuerwalze'), 100); F.treffen(S, e, 'feuerball', werte(s), []); assert.deepEqual(['feuerwalze', 'feuerball', 'frostwelle'].map(nimmt), [130, 130, 100]); S.zeit += 200; assert.equal(nimmt('feuerwalze'), 100);
});
test('Vielfaltlinse: Getroffene nehmen kurz mehr Schaden von allen anderen Elementen. Zwei davon zählen nicht doppelt, mit der Elementlinse zusammen schon', () => {
  const s = feld('feuerball', { rang: 1, linse: 'vielfaltlinse', gegner: [[300, 0]] }), S = s.nacht, e = S.gegner[0], nimmt = id => { e.leben = 1e6; F.schaden(S, e, 100, id, [], { nach: true }); return Math.round(weh(e)); }; assert.equal(nimmt('frostwelle'), 100); F.treffen(S, e, 'feuerball', werte(s), []);
  assert.deepEqual(['feuerwalze', 'feuerball', 'frostwelle', 'mondsichel'].map(nimmt), [100, 100, 115, 115]); e.vielfalt.eis = S.zeit + 50; assert.deepEqual(['feuerball', 'frostwelle', 'mondsichel'].map(nimmt), [115, 115, 115]); e.anfaellig = { eis: S.zeit + 50 }; assert.equal(nimmt('frostwelle'), 145); S.zeit += 200; assert.equal(nimmt('frostwelle'), 100);
});

test('Wie schnell etwas fliegt, ändert kein Talent und keine Linse', () => {
  const voll = { zaubertempo: 0.2, weite: 0.25, dauer: 0.3, geschosse: 1, schaden: 0.25 }, tempo = (form, mehr, linse) => {   // das Tempo, mit dem jede Art losfliegt
    const s = feld(form, { linse, gegner: [[150, 0], [0, 150]] }), S = s.nacht, id = Zb.grundzauber(form), t = {}, da = new Set(); Object.assign(S.W, mehr); S.W.zauber[id] = Zb.werte(form, S.raenge[id], S.W, linse);
    lauf(s, 6, S => { for (const p of S.wirkungen) if (!da.has(p)) { da.add(p); if (p.art !== 'jaeger' && !p.klein && (p.vx || p.vy) && p.t < 0.05) t[p.art] = Math.max(t[p.art] || 0, Math.round(Math.hypot(p.vx, p.vy))); } }); return t;
  };
  let n = 0; for (const form of ALLE) { const soll = tempo(form, {}); for (const [mehr, linse] of [[voll], ...Ln.LISTE.map(l => [{}, l])]) { const ist = tempo(form, mehr, linse); for (const art in soll) if (ist[art]) { n++; assert.ok(Math.abs(ist[art] - soll[art]) <= 1, `${form} ${linse}: ${art} ${soll[art]} → ${ist[art]}`); } } } assert.ok(n > 60, n);
  // Die Walzen im Flammenkreis rollen gleich schnell, ein größerer Ring dauert also länger
  const rollt = weite => { const s = feld('flammenkreis', { gegner: [[90, 0]] }), S = s.nacht; S.W.zauber.feuerwalze = Zb.werte('flammenkreis', S.raenge.feuerwalze, Object.assign({}, S.W, { weite })); lauf(s, 2); const p = S.wirkungen.find(p => p.art === 'walze'), x = p.x, y = p.y; N.schritt(s, ruhe); return Math.hypot(p.x - x, p.y - y) * 30; }; assert.ok(Math.abs(rollt(0) - rollt(0.25)) < 1);
});
test('Was sich um sie dreht, braucht je Thema gleich lang für eine Runde: Räder aus Licht 5 Sekunden, Klingen 4, Wolken 9', () => {
  for (const [form, art, soll] of [['sonnenrad', 'rad', 5], ['mittagssonne', 'rad', 5], ['klingenmuehle', 'kranz', 4], ['doppelmond', 'mond', 4]]) for (const rang of [4, 8]) {
    const s = feld(form, { rang, gegner: [[90, 0]] }), S = s.nacht, vor = new Map(); let n = 0; lauf(s, 6, () => { for (const p of S.wirkungen) if (p.art === art) { if (vor.has(p)) { n++; assert.ok(Math.abs(2 * Math.PI / Math.abs(p.w - vor.get(p)) / 30 - soll) < 0.01, form); } vor.set(p, p.w); } }); assert.ok(n > 60, form);
  }
  const s = feld('gewitterwolke', { gegner: [[90, 0]] }), S = s.nacht, vor = new Map(); let n = 0; lauf(s, 4, () => { for (const p of S.wirkungen) if (p.art === 'wolke') { const a = Math.atan2(p.y - S.y, p.x - S.x); if (vor.has(p)) { n++; const d = Math.abs(Math.atan2(Math.sin(a - vor.get(p)), Math.cos(a - vor.get(p)))); assert.ok(Math.abs(2 * Math.PI / d / 30 - 9) < 0.02, 'Wolke ' + 2 * Math.PI / d / 30); } vor.set(p, a); } }); assert.ok(n > 60);
});
// Alle Einsätze einer Art, die gerade wirken, je Einsatz der Platz in der Runde (ab). Beim Auge des Sturms gibt es keinen
const einsaetze = (S, art) => [...new Map(S.wirkungen.filter(p => p.art === art && !p.klein).map(p => [p.rest.toFixed(3), p])).values()], KREISEND = { gewitterwolke: 'wolke', sturmauge: 'auge', klingenmuehle: 'kranz', flammenkreis: 'walze' };
test('Doppelmond: Die neuen Monde kommen mitten in die Lücken der vorigen, mit jedem Talent, und nie liegen zwei aufeinander', () => {
  for (const talente of [{}, { dauer: 2 }, { zaubertempo: 2 }, { dauer: 1, zaubertempo: 2 }, { dauer: 2, zaubertempo: 1 }, { dauer: 2, zaubertempo: 2 }, { geschosse: 1 }]) for (const rang of [6, 9, 10]) {
    const s = feld('doppelmond', { rang, talente, gegner: [[90, 0]] }), n = werte(s).anzahl, je = Math.PI * 2 / n; let zwei = 0;
    lauf(s, 30, S => { const l = S.wirkungen.filter(p => p.art === 'mond' && !p.klein && p.rest > 0), ab = [...new Set(l.map(p => p.ab))]; if (ab.length === 2) { zwei++; const d = (((ab[1] - ab[0]) % je) + je) % je; assert.ok(Math.abs(d - je / 2) < 1e-6, `${rang} ${JSON.stringify(talente)}: ${d} von ${je}`); } });
    assert.ok(zwei > 60, `${rang} ${JSON.stringify(talente)}: ${zwei}`);
  }
});
test('Doppelmond: Die Monde ziehen mit jedem Talent gleich schnell hinaus und kehren am Rand um, solange ihre Dauer reicht', () => {
  for (const talente of [{}, { dauer: 2 }, { dauer: 2, zaubertempo: 2, weite: 2, geschosse: 1 }]) for (const rang of [6, 10]) {
    const s = feld('doppelmond', { rang, talente }), wer = `${rang} ${JSON.stringify(talente)}`, vor = new Map(); let weit = 0, zurueck = 0, nah = 1e9;
    lauf(s, 12, S => { for (const p of S.wirkungen) if (p.art === 'mond') {
      const alt = vor.get(p); if (alt && p.r !== 330 && alt.r !== 330) { assert.ok(Math.abs(Math.abs(p.r - alt.r) * 30 - 60) < 1e-6, wer); if (p.r < alt.r) { zurueck++; nah = Math.min(nah, p.r); } else assert.ok(!alt.um, wer + ': kehrt nur einmal um'); }
      vor.set(p, { r: p.r, um: p.um }); weit = Math.max(weit, p.r);
    } });
    assert.equal(weit, 330, wer); if (talente.dauer) { assert.ok(zurueck > 40, wer + ': ' + zurueck); assert.ok(nah < 280 && nah > 200, wer + ': ' + nah); } else assert.equal(zurueck, 0, wer);
  }
});
test('Cooldown und Dauer: Vier Zauber dauern ohne Talente genau so lange wie ihr Cooldown und sind ohne Pause und ohne Überlappung da', () => {
  for (const [form, art] of Object.entries(KREISEND)) {
    const s = feld(form, { gegner: ringsum.concat([[150, 0], [-150, 0]]) }), w = werte(s); assert.equal(w.dauer, w.takt, form); let n = 0, je = []; lauf(s, 1); lauf(s, 30, S => { n++; je.push(einsaetze(S, art).length); });
    assert.equal(je.filter(x => x === 0).length, 0, form + ' macht Pause'); assert.ok(je.filter(x => x > 1).length < n * 0.02, form + ' überlappt');
  }
});
test('Langer Atem lässt sie überlappen: Der neue Einsatz steht genau in der Mitte der Lücken, auch nach vielen Einsätzen', () => {
  for (const [form, art] of Object.entries(KREISEND)) for (const talente of [{ dauer: 2 }, { dauer: 2, zaubertempo: 2 }, { dauer: 2, zaubertempo: 2, geschosse: 1 }]) {
    const s = feld(form, { talente, gegner: ringsum.concat([[150, 0], [-150, 0]]) }), je = Math.PI * 2 / werte(s).anzahl; let doppelt = 0;
    lauf(s, 40, S => { const l = einsaetze(S, art).filter(p => p.rest > 0.4); if (l.length < 2) return; doppelt++; assert.equal(l.length, 2, form); if (art === 'auge') return; const d = (((l[1].ab - l[0].ab) % je) + je) % je; assert.ok(Math.abs(d - je / 2) < 1e-6, `${form}: ${d} von ${je}`); });
    assert.ok(doppelt > 200, `${form} ${JSON.stringify(talente)}: ${doppelt}`);
  }
  // Der weite Kranz der Klingenmühle trägt vier Schwerter mehr. Auch sie stehen beim Überlappen mitten in den Lücken
  for (const geschosse of [0, 1]) {
    const m = feld('klingenmuehle', { talente: { dauer: 2, geschosse }, gegner: ringsum }); let zwei = 0;
    lauf(m, 20, S => { for (const sinn of [1, -1]) { const l = S.wirkungen.filter(p => p.art === 'kranz' && p.sinn === sinn && p.rest > 0.4); if (l.length !== 2) continue; zwei++; const zahl = Wi.schwerter(l[0], werte(m)), je = Math.PI * 2 / zahl; assert.equal(zahl, (sinn > 0 ? 9 : 5) + geschosse); const d = (((l[1].ab - l[0].ab) % je) + je) % je; assert.ok(Math.abs(d - je / 2) < 1e-6); } }); assert.ok(zwei > 100, String(zwei));
  }
  // Drei zugleich: Der dritte nimmt die nächstgrößte Lücke, nie den Platz eines anderen
  const s = feld('klingenmuehle', { talente: { dauer: 2, zaubertempo: 2 }, gegner: ringsum }); let drei = 0; const id = Zb.grundzauber('klingenmuehle'); s.nacht.W.zauber[id].takt /= 1.9; lauf(s, 30, S => { const l = einsaetze(S, 'kranz').filter(p => p.rest > 0.4).map(p => p.ab); if (l.length > 2) drei++; assert.equal(new Set(l.map(a => a.toFixed(4))).size, l.length); }); assert.ok(drei > 50, 'drei: ' + drei);
});
test('Trefferabstand: Wer hineinkommt, wird sofort getroffen, danach zählt für jeden Gegner und jeden Einsatz eine eigene Sperre', () => {
  const s = feld('weihwasser', { rang: 1 }), S = s.nacht, p = Wi.dazu(S, 'becken', 'weihwasser', { x: 0, y: 200, rest: 1e3, dauer: 1e3 }); S.takt.weihwasser = 1e5; const setze = (e, drin) => { e.x = drin ? 0 : 400; e.y = 200; }, [a, b] = [0, 1].map(() => Object.assign(N.gegnerNeu(S, 'gargoyle', 400, 200), { leben: 1e6, voll: 1e6, v: 0, s: 0, t: -1e4 }));
  const treffer = e => { const l = []; let vor = e.leben; return { l, sieh: i => { if (e.leben < vor) l.push(i); vor = e.leben; } }; }, A = treffer(a), B = treffer(b), n = Zb.SPERRE.becken;
  for (let i = 0; i < 80; i++) { setze(a, i >= 5 && (i < 8 || i > 9)); setze(b, i >= 9); N.schritt(s, ruhe); A.sieh(i); B.sieh(i); }   // a läuft kurz hinaus und kommt vor Ablauf der Sperre zurück
  assert.deepEqual(A.l, [0, 1, 2, 3, 4, 5].map(k => 5 + k * n).filter(i => i < 80)); assert.deepEqual(B.l, [0, 1, 2, 3, 4, 5].map(k => 9 + k * n).filter(i => i < 80), 'eigene Uhr');
  // Ein zweites Becken an derselben Stelle trifft ihn gleich noch einmal
  Wi.dazu(S, 'becken', 'weihwasser', { x: 0, y: 200, rest: 1e3, dauer: 1e3 }); p.bis[a.nr] = S.zeit + 100; const vor = a.leben; N.schritt(s, ruhe); assert.ok(a.leben < vor, 'der zweite Einsatz sperrt für sich');
});
test('Würfe gehen reihum: einer oder zwei in Schritten von 45 Grad, mehr immer in die Mitte der Lücken, gleich mit welchem Talent', () => {
  const winkel = p => p.hin != null ? p.hin : Math.atan2(p.vy, p.vx);
  for (const [form, art] of [['feuerwalze', 'walze'], ['feuersturm', 'wirbel'], ['mondsichel', 'sichel'], ['mondsplitter', 'sichel']]) for (const talente of [{}, { zaubertempo: 1 }, { geschosse: 1 }, { zaubertempo: 2, geschosse: 1 }]) for (const rang of Zb.FORMEN[form].von ? [6, 10] : [1, 4]) {
    const s = feld(form, { rang, talente, gegner: [[90, 0]] }), S = s.nacht, n = werte(s).anzahl, da = new Set(), wuerfe = [];
    lauf(s, 24, () => { const neu = S.wirkungen.filter(p => p.art === art && !p.splitter && !p.klein && !da.has(p)); neu.forEach(p => da.add(p)); if (neu.length) wuerfe.push(neu.map(winkel)); });
    const was = `${form} ${rang} ${JSON.stringify(talente)}`; assert.ok(wuerfe.length > 6, was);
    wuerfe.forEach((l, k) => { assert.equal(l.length, n, was); const grad = l[0] / Math.PI * 180 + 90, soll = k * (n > 2 ? 180 / n : 45); assert.ok(Math.abs(Math.sin((grad - soll) * Math.PI / 360)) < 1e-6, `${was}: Wurf ${k} auf ${grad} statt ${soll}`); });
  }
});
test('Leuchtfeuer: Wie an einem Leuchtturm stehen sich immer zwei Lichtkegel gegenüber. Alle stehen gleichmäßig ringsum, und sie reichen bis zum Bildrand', () => {
  for (const geschosse of [0, 1, 2, 3]) {
    const s = feld('leuchtfeuer', { gegner: [[90, 0]] }), S = s.nacht; Object.assign(S.W, { geschosse }); S.W.zauber.sonnenuhr = Zb.werte('leuchtfeuer', 6, S.W); const n = S.W.zauber.sonnenuhr.anzahl; let l = [];
    for (let i = 0; i < 90 && !l.length; i++) { N.schritt(s, ruhe); l = S.wirkungen.filter(p => p.art === 'zeiger'); } const h = l.map(p => ((Math.round(p.w / Math.PI * 180) + 90) % 360 + 360) % 360).sort((a, b) => a - b);
    assert.equal(l.length, n * 2, `${geschosse}: immer paarweise`); assert.equal(new Set(h).size, h.length, 'keine zwei übereinander'); assert.ok(h.every(x => h.includes((x + 180) % 360)), 'je zwei gegenüber: ' + h); assert.deepEqual(h, h.map((_, i) => i * 180 / n), 'gleichmäßig');
  }
  const s = feld('leuchtfeuer', { gegner: [[0, -690], [0, 690], [0, -90], [60, -90], [60, -690]] }), S = s.nacht; lauf(s, 1.2); const [oben, unten, nah, daneben, aussen] = S.gegner.map(e => weh(e) > 0);
  assert.deepEqual([oben, unten, nah, daneben, aussen], [true, true, true, false, true], 'bis zum Rand, innen schmal und außen breit');
});
test('Flutwelle: schwemmt Gegner fort', () => { const s = feld('flutwelle', { gegner: [[90, 0, leicht]] }); lauf(s, 1.5); assert.ok(s.nacht.gegner[0].x > 200, 'weit weg: ' + s.nacht.gegner[0].x); });
// Je Einsatz die Richtungen in Achteln: 0 rechts, 2 unten, 4 links, 6 oben
const wohin = (form, rang, art, weg, wie = {}, zahl = 6) => { const s = feld(form, { rang, gegner: [[2000, 0]], talente: wie.talente }), S = s.nacht, da = new Set(), l = []; S.takt[Zb.grundzauber(form)] = 0.3; Object.assign(S, wie.nacht); for (let i = 0; i < 30 * 40 && l.length < zahl; i++) { S.leben = S.W.leben; N.schritt(s, weg(i)); const neu = S.wirkungen.filter(p => p.art === art && p.los !== false && !da.has(p)); if (neu.length) l.push(neu.map(p => { da.add(p); return (Math.round((p.vx == null ? p.w : Math.atan2(p.vy, p.vx)) / (Math.PI / 4)) + 16) % 8; }).join()); } return l; };
test('Wohin die Zauberin läuft, ändert bei keinem Zauber die Richtung, auch nicht mit der Strudellinse. Nur der Klingensturm folgt ihr, und die Geisterklinge schlägt zuerst zu der Seite, zu der sie schaut', () => {
  assert.deepEqual(ALLE.filter(f => Zb.FORMEN[f].wohin), ['klingensturm'], 'die einzige Ausnahme');
  for (const form of ALLE.filter(f => Zb.FORMEN[f].art !== 'sucht' && f !== 'klingensturm')) for (const linse of [undefined, 'strudellinse']) for (const rang of Zb.FORMEN[form].von ? [Zb.HOECHSTRANG] : [1, 3, 5, 8]) {
    // Sie läuft kurz, bleibt dann stehen, wo sie begann, und zaubert von dort. Nur ihre letzte Richtung ist eine andere
    const bild = weg => { const s = feld(form, { rang, linse, gegner: [[2000, 0]] }), S = s.nacht, l = []; Object.assign(S, { lx: weg[0], ly: weg[1] }); lauf(s, 6, Q => l.push(Q.wirkungen.map(p => [p.art, p.x.toFixed(2), p.y.toFixed(2), (p.w || 0).toFixed(3)].join(' ')).join())); return l.join('|'); };
    const erst = bild([1, 0]); for (const weg of [[0, -1], [-1, 0], [0.6, 0.8]]) assert.ok(bild(weg) === erst, `${form} ${rang} ${linse || ''} ${weg}`);
  }
});
test('Wogen: Zwei gehen im Wechsel nach rechts und links, dann nach unten und oben, egal wohin sie läuft. Das Polarlicht zieht reihum nach oben, rechts, unten und links', () => {
  for (const weg of [() => ruhe, () => ({ x: 0, y: -1 }), () => ({ x: -1, y: 0.4 }), i => ({ x: Math.cos(i / 20), y: Math.sin(i / 20) })]) {
    const paare = (form, rang, waag, senk) => assert.deepEqual(wohin(form, rang, 'flut', weg).map(x => x.split(',').sort().join()), [waag, senk, waag, senk, waag, senk], form + ' ' + rang);
    for (const rang of [1, 2, 3]) paare('flutwelle', rang, '0,4', '2,6');
    paare('sturmflut', undefined, '2,2,6,6', '0,0,4,4');   // Ihre Wogen laufen quer aufeinander zu: rechts von ihr eine nach oben und eine nach unten
    assert.deepEqual(wohin('polarlicht', undefined, 'polar', weg), ['6', '0', '2', '4', '6', '0']); assert.deepEqual(wohin('polarlicht', undefined, 'polar', weg, { talente: { geschosse: 1 } }, 3), ['6,2', '0,4', '2,6']);
  }
  // Die Zange der Sturmflut steht zuerst neben ihr, dann über und unter ihr
  const s = feld('sturmflut', { gegner: [[2000, 0]] }), da = new Set(), l = []; lauf(s, 6, S => { for (const p of S.wirkungen) if (p.art === 'flut' && p.schluss && !da.has(p)) { da.add(p); l.push(Math.abs(p.vy) > Math.abs(p.vx) ? 'seitlich' : 'oben und unten'); } }); assert.deepEqual(l.slice(0, 4), ['seitlich', 'seitlich', 'oben und unten', 'oben und unten']);
});
test('Geisterklinge: Der erste Hieb geht immer zu der Seite, zu der sie schaut, ab Stufe 2 folgt die Gegenseite', () => {
  for (const [blick, erst, dann] of [[1, '0', '4'], [-1, '4', '0']]) for (const weg of [() => ruhe, () => ({ x: 0, y: 1 }), () => ({ x: 0, y: -1 })]) for (const rang of [1, 2, 3, 5, 8]) assert.deepEqual(wohin('geisterklinge', rang, 'hieb', weg, { nacht: { blick } }), rang === 1 ? [erst, erst, erst, erst, erst, erst] : [erst, dann, erst, dann, erst, dann], `${blick} ${rang}`);
  // Dreht sie sich um, dreht sich der nächste Hieb mit. Senkrecht laufen ändert nichts
  assert.deepEqual(wohin('geisterklinge', 1, 'hieb', i => ({ x: i < 15 ? -1 : i < 60 ? 1 : 0, y: i < 60 ? 0 : 1 })), ['4', '0', '0', '0', '0', '0']); assert.deepEqual(wohin('geisterklinge', 5, 'hieb', () => ruhe, { talente: { geschosse: 1 } }, 3), ['0', '4', '6'], 'eine dritte nach oben');
});
test('Klingensturm: Ein Strom einzelner Schwerter fliegt dorthin, wohin sie läuft. Steht sie, gilt die letzte Richtung. Er sieht wild aus und läuft doch immer gleich ab', () => {
  for (const geschosse of [0, 1, 2]) {
    const film = () => {
      const s = feld('klingensturm', { talente: geschosse ? { geschosse } : {}, gegner: [[2000, 0]] }), S = s.nacht, da = new Set(), n = werte(s).anzahl, alle = []; let i = 0;
      const los = (weg, w) => { N.schritt(s, weg); i++; for (const p of S.wirkungen) if (p.art === 'schwert' && p.warte <= 0 && p.rest < p.dauer && !da.has(p)) { da.add(p); alle.push([i, p.quer, p.gross, Math.hypot(p.vx, p.vy)]); if (w != null) assert.ok(Math.abs(Math.atan2(p.vy, p.vx) - w) < 1e-6, 'jedes Schwert folgt ihr, auch mitten im Einsatz'); } };
      los({ x: 1, y: 0 }); los(ruhe); for (const w of [0, 1.1, 2.6, -1.9]) { los({ x: Math.cos(w), y: Math.sin(w) }); los(ruhe); for (let k = 0; k < 63; k++) los(ruhe, w); }   // antippen, dann stehen
      return { alle, n };
    }, { alle, n } = film(), quer = alle.map(a => a[1]), gross = alle.map(a => a[2]); assert.deepEqual(film().alle, alle, 'kein Zufall');
    assert.ok(alle.length > n * 10); assert.ok(quer.every(q => Math.abs(q) <= 50)); assert.ok(Math.abs(quer.reduce((a, b) => a + b, 0) / quer.length) < 2, 'die Mitte liegt in der Laufrichtung');
    for (let i = 0; i + n <= quer.length; i += n) { const l = quer.slice(i, i + n); assert.ok(Math.min(...l) < -30 && Math.max(...l) > 30, 'jeder Einsatz füllt die ganze Breite'); }
    assert.ok(Math.min(...gross) < 0.75 && Math.max(...gross) > 1.25, 'kleine und große'); assert.equal(new Set(quer.map(q => q.toFixed(3))).size, quer.length, 'kein Muster wiederholt sich');
  }
});
test('Strudellinse am Donnerschritt: Der Strudel öffnet sich auf der Diagonale, auf der gleich der Donner einschlägt', () => {
  const s = feld('donnerschritt', { linse: 'strudellinse', gegner: [[2000, 0]] }), S = s.nacht, da = new Set(), grad = p => Math.round(Math.atan2(p.y - S.y, p.x - S.x) * 180 / Math.PI); let auf = null, n = 0;
  for (let i = 0; i < 30 * 20; i++) { N.schritt(s, { x: 0, y: i % 40 < 20 ? 1 : -1 }); const neu = S.wirkungen.filter(p => !da.has(p)); neu.forEach(p => da.add(p));
    for (const p of neu) if (p.art === 'strudel') auf = grad(p); const erste = neu.filter(p => p.art === 'schritt' && p.nummer === 0).map(grad); if (auf != null && erste.length) { assert.ok(erste.some(g => Math.abs((g - auf + 540) % 360 - 180) < 25), `${auf}: ${erste}`); auf = null; n++; } }
  assert.ok(n >= 2, String(n));
});
test('Prisma und Leuchtfeuer: Der Strahl steht still, geht mit ihr und springt bei jedem Schlag weiter, das Prisma eine Stunde, das Leuchtfeuer 45 Grad', () => {
  for (const [form, sprung] of [['prisma', 1], ['leuchtfeuer', 1.5]]) {
    const s = feld(form, { gegner: [[90, 0]] }), S = s.nacht, l = []; for (let i = 0; i < 300; i++) { N.schritt(s, { x: 0, y: i % 60 < 30 ? 1 : -1 }); for (const p of S.wirkungen) { if (p.art !== 'zeiger') continue; let a = l.find(q => q.p === p); if (!a) l.push(a = { p, w: p.w }); assert.equal(p.w, a.w, 'dreht sich nicht'); assert.ok(fern(p, S.x, S.y) < 8, 'geht mit'); } }
    if (form === 'leuchtfeuer') { for (let i = 0; i + 3 < l.length; i += 4) assert.equal(new Set(l.slice(i, i + 4).map(x => ((Math.round((x.w - l[i].w) * 180 / Math.PI) % 360) + 360) % 360)).size, 4, 'vier Kegel stehen über Kreuz'); l.splice(0, l.length, ...l.filter((_, i) => i % 4 === 0)); }
    assert.ok(l.length >= 5, form + ' ' + l.length); for (let i = 1; i < l.length; i++) assert.ok(Math.abs(Math.sin((l[i].w - l[i - 1].w - sprung * Math.PI / 6) / 2)) < 1e-9, form + ' ' + i);
  }
  for (const [form, stellen] of [['prisma', () => 12], ['leuchtfeuer', n => n * 4]]) for (const geschosse of [0, 1]) {   // immer dieselben Stellen, auch mit Talent. 4 Strahlen: + und × im Wechsel, 6: um 30 Grad versetzt
    const s = feld(form, { talente: { geschosse }, gegner: [[90, 0]] }), da = new Set(), n = stellen(werte(s).anzahl); lauf(s, 16, () => { for (const p of s.nacht.wirkungen) if (p.art === 'zeiger') { const h = (p.w / Math.PI / 2 + 0.25) * n; assert.ok(Math.abs(h - Math.round(h)) < 1e-6, form + ' steht auf ' + h); da.add(((Math.round(h) % n) + n) % n); } });
    assert.equal(da.size, n, `${form} ${geschosse}: jede Stelle kommt dran`);
  }
  const p = feld('prisma', { gegner: [[180, -640], [180, 640], [-180, 640], [-180, -640]] }); lauf(p, 11.5); assert.ok(p.nacht.gegner.every(e => weh(e) > 0), 'seine Farben reichen bis zum Bildrand');
});
// Die Sonnen einer Nacht in der Reihenfolge, wie sie entstehen, je Einsatz eine Liste. r: Richtung in Zwölfteln eines Kreises
const salven = (s, sek) => { const S = s.nacht, l = [], da = new Set(); lauf(s, sek, () => { const neu = S.wirkungen.filter(p => p.art === 'sonne' && !da.has(p)); if (neu.length) l.push(neu.map(p => { da.add(p); return { p, r: Math.atan2(p.vy, p.vx) / Math.PI * 6, warte: p.warte }; })); }); return l; };
const rest12 = x => ((x % 12) + 12) % 12, gleich12 = (a, b) => { const d = rest12(a - b); return Math.min(d, 12 - d) < 1e-6; };
test('Sonnenuhr: Jede Salve beginnt auf der nächsten Stunde, jede Sonne fliegt etwas weiter im Uhrzeigersinn, weitere Salven stehen gleichmäßig ringsum', () => {
  for (const [rang, soll, geschosse] of [[1, 1, 0], [2, 1, 0], [3, 2, 0], [4, 4, 0], [5, 5, 0], [5, 5, 1], [5, 5, 2]]) {
    const s = feld('sonnenuhr', { rang, gegner: [[2000, 0]] }); s.nacht.W.zauber.sonnenuhr = Zb.werte('sonnenuhr', rang, Object.assign({}, s.nacht.W, { geschosse })); const n = s.nacht.W.zauber.sonnenuhr.anzahl, l = salven(s, 13), je = l[0].length / n; assert.ok(l.length >= 12 && je === soll, `${rang} ${geschosse}: ${l.length} ${je}`);
    l.slice(0, 12).forEach((e, i) => { assert.ok(gleich12(e[0].r - l[0][0].r, i), 'Schlag ' + i); assert.ok(gleich12(e[0].r * 1, Math.round(e[0].r)), 'genau auf der Stunde'); for (let k = 0; k < n; k++) for (let j = 0; j < je; j++) { const p = e[k * je + j]; assert.ok(gleich12(p.r, e[0].r + 12 * k / n + j / 5), `Salve ${k} Sonne ${j}`); assert.equal(p.p.nummer, j); } });
  }
  const s = feld('sonnenuhr', { rang: 5, gegner: [[2000, 0]] }), l = salven(s, 1)[0]; assert.deepEqual(l.slice(0, 5).map(x => Math.round(x.warte * 10)), [0, 1, 2, 3, 4], 'eine nach der anderen');
});
test('Sonnenuhr: Die Sonnen fliegen bis zum Bildrand und durchschlagen ab Stufe 3 einen Gegner, ab Stufe 5 zwei', () => {
  for (const [rang, tief] of [[1, 1], [2, 1], [3, 2], [4, 2], [5, 3]]) { const s = feld('sonnenuhr', { rang, gegner: [100, 180, 260, 340].map(y => [0, -y]) }); lauf(s, 1.3); const l = s.nacht.gegner.map(e => weh(e) > 0); assert.deepEqual(l, [0, 1, 2, 3].map(i => i < tief), 'Stufe ' + rang); }
  const s = feld('sonnenuhr', { rang: 1, gegner: [[0, -690]] }), S = s.nacht; let weit = 0; lauf(s, 8, () => { for (const p of S.wirkungen) if (p.art === 'sonne') weit = Math.max(weit, Math.abs(p.y - S.y)); }); assert.ok(weh(S.gegner[0]) > 0, 'trifft am Bildrand'); assert.ok(weit < N.SICHT_Y + 70, 'dahinter ist Schluss: ' + weit);
  // Eine Sonne trifft denselben Gegner nur einmal, fünf Sonnen einen Boss mehrmals
  const b = feld('sonnenuhr', { rang: 5, gegner: [[0, -200, { r: 40 }]] }); lauf(b, 1.2); const je = b.nacht.W.zauber.sonnenuhr.schaden, n = weh(b.nacht.gegner[0]) / je; assert.ok(n >= 3 && n <= 5.01, 'Treffer am Boss: ' + n);
});
test('Sonnenuhr: Langer Atem macht die Salve länger, ein Bruchteil geht nicht verloren', () => {
  const je = (rang, dauer) => { const s = feld('sonnenuhr', { rang, gegner: [[2000, 0]] }), S = s.nacht; S.W.zauber.sonnenuhr = Zb.werte('sonnenuhr', rang, Object.assign({}, S.W, { dauer })); return salven(s, 10.5).slice(0, 10).map(l => l.length); }, summe = l => l.reduce((a, b) => a + b, 0);
  // Auf Stufe 5 zwei Salven zu fünf Sonnen. Auch bei einer einzelnen Sonne zählt jedes bisschen
  assert.deepEqual(je(5, 0), Array(10).fill(10)); assert.equal(summe(je(5, 0.06)), 106); assert.equal(summe(je(5, 0.3)), 130); assert.deepEqual([...new Set(je(5, 0.3))].sort((a, b) => a - b), [12, 14]);
  assert.deepEqual(je(1, 0), Array(10).fill(1)); assert.equal(summe(je(1, 0.3)), 13); assert.deepEqual([...new Set(je(1, 0.3))].sort(), [1, 2]);
});
test('Sonnenrad: leuchtet auf, trifft rundum und macht Pause', () => {
  const s = feld('sonnenrad', { rang: 1, gegner: ringsum }); let an = 0; lauf(s, 20, S => { an += S.wirkungen.some(p => p.art === 'rad') / 600; }); assert.ok(s.nacht.gegner.every(e => weh(e) > 0)); assert.ok(an > 0.5 && an < 0.7, 'leuchtet nicht dauernd: ' + an);
});
test('Sonnenrad und Mittagssonne: Ohne Talente eine klare Pause, mit vollen scheint die Mittagssonne durch und das Sonnenrad fast, und nie ist sie so kurz, dass sie flackern', () => {
  for (const [form, rang] of [['sonnenrad', 1], ['sonnenrad', 4], ['mittagssonne', 4], ['mittagssonne', 8]]) for (const zaubertempo of [0, 1, 2]) for (const dauer of [0, 1, 2]) {
    const s = feld(form, { rang, talente: { zaubertempo, dauer } }), pausen = new Set(); let leer = 0; lauf(s, 1); lauf(s, 24, S => { if (S.wirkungen.some(p => p.art === 'rad')) { if (leer) pausen.add(leer); leer = 0; } else leer++; });
    const kurz = Math.min(...pausen), was = `${form} ${rang} ${zaubertempo} ${dauer}: ${[...pausen]}`; assert.ok(kurz > 3, was); if (zaubertempo + dauer === 0) assert.ok(kurz > 30, was); if (zaubertempo + dauer === 4) { if (form === 'mittagssonne') assert.equal(pausen.size, 0, was); else assert.ok(kurz > 12 && kurz < 24, was); }
  }
});
test('Geisterklinge: Eine Klinge deckt auf einer Seite ein Drittel, zwei ab Stufe 2 auch die andere, auf Stufe 5 schließen sie den Kreis und treffen jeden genau einmal', () => {
  const rundum = Array.from({ length: 24 }, (_, i) => [Math.cos(i * Math.PI / 12 + 0.05) * 95, Math.sin(i * Math.PI / 12 + 0.05) * 95]);
  const treffer = rang => { const s = feld('geisterklinge', { rang, gegner: [[60, 0], ...rundum] }), S = s.nacht; S.W.krit = 0; S.W.zauber.geisterklinge.stoss = 0; const je = werte(s).schaden; S.takt.geisterklinge = 0; lauf(s, 0.9); return S.gegner.slice(1).map(e => Math.round(weh(e) / je)); };
  const zahl = [1, 2, 3, 5].map(r => treffer(r).filter(n => n > 0).length); assert.deepEqual(zahl, [8, 16, 20, 24]); assert.ok(treffer(5).every(n => n === 1), 'jeden einmal: ' + treffer(5));
});
test('Geisterklinge und Mondsichel: Der Hieb trifft im Bogen und stößt zurück, die Sichel trifft hin und zurück', () => {
  let s = feld('geisterklinge', { rang: 1, gegner: [[70, 0, leicht], [-90, 0]] }); lauf(s, 0.6); assert.ok(weh(s.nacht.gegner[0]) > 0 && s.nacht.gegner[0].x > 80); assert.equal(weh(s.nacht.gegner[1]), 0, 'nicht hinter ihr');
  s = feld('mondsichel', { rang: 1, gegner: [[0, -120]] }); werte(s).takt = 1e3; const n = lauf(s, 3).filter(e => e.a === 'schaden').length; assert.equal(n, 2); assert.equal(s.nacht.wirkungen.length, 0, 'wieder gefangen');
});

// ---------- Evolutionen ----------
test('Aus Feuer: Vögel aus jeder Explosion, Wirbel, die Glut werfen, ein Ring aus Walzen, der liegen bleibt', () => {
  assert.ok(zaehlen('phoenixschwarm', 3, p => p.art === 'jaeger' && p.bild === 'vogel').n >= 2);
  assert.ok(zaehlen('feuersturm', 2.5, p => p.art === 'funke').n >= 2);
  const { S, s } = zaehlen('flammenkreis', 1.2, p => p.art === 'walze'), w = werte(s), l = S.wirkungen.filter(p => p.art === 'walze'); assert.equal(l.length, w.anzahl); S.x += 200; N.schritt(s, ruhe); for (const p of l) { assert.deepEqual([p.mx, p.my], [0, 0]); assert.ok(Math.abs(fern(p, 0, 0) - w.kreis) < 1, 'bleibt, wo er gelegt wurde'); }
  const f = feld('sternenfall', { gegner: ringsum }); lauf(f, 6, Q => assert.ok(!Q.wirkungen.some(p => p.art === 'feld'), 'nur die Walzen lassen den Boden brennen'));
});
test('Frostwelle, Scherbenfrost und Eisbruch laufen immer gleich schnell hinaus, mehr Umkreis heißt nur länger. Das Eis birst, bevor jemand auftaut', () => {
  for (const [form, rang] of [['frostwelle', 1], ['frostwelle', 5], ['scherbenfrost', 6], ['eisbruch', 6], ['eisbruch', 10]]) for (const weite of [0, 5]) {
    const s = feld(form, { rang, talente: { weite }, gegner: [[30, 0, leicht], [90, 0, leicht]] }), r = []; const ev = lauf(s, 2, S => { const p = S.wirkungen.find(q => q.art === 'welle' || q.art === 'kettenfrost'); if (p && (!r.length || p.r > r[r.length - 1])) r.push(p.r); });
    for (let i = 1; i < r.length - 1; i++) assert.ok(Math.abs((r[i] - r[i - 1]) * 30 - 490) < 1e-6, form + ' ' + weite); assert.ok(r.length >= Math.floor(werte(s).radius / 490 * 30 - 1e-6), form + ' läuft bis zum Rand');
    if (form === 'eisbruch') assert.equal(ev.filter(e => e.a === 'scherben').length, 2 * ev.filter(e => e.a === 'bruch').length, 'jeder birst');
  }
});
test('Mehrere Wellen kommen in gleichem Abstand, auch über den Cooldown hinweg, mit Talenten und gleich nach einer neuen Stufe. Nach der Kette des Scherbenfrosts ist Pause', () => {
  for (const [form, rang] of [['frostwelle', 4], ['frostwelle', 8], ['eisbruch', 10]]) for (const talente of [{}, { geschosse: 1 }, { geschosse: 1, zaubertempo: 2 }]) {
    const s = feld(form, { rang, talente, gegner: [] }), w = werte(s), wann = []; let i = 0; lauf(s, 9, (S, ev) => { i++; (ev || []).forEach(e => { if (e.a === 'welle') wann.push(i); }); });
    assert.ok(wann.length >= 3, form); for (let k = 1; k < wann.length; k++) assert.ok(Math.abs((wann[k] - wann[k - 1]) / 30 - w.takt / w.anzahl) < 0.07, form + ' ' + wann);
  }
  const s = feld('frostwelle', { rang: 4, gegner: [] }), S = s.nacht; lauf(s, 1); assert.ok(S.wirkungen.some(p => p.art === 'welle' && p.warte > 0)); const vorher = S.W.zauber.frostwelle; S.raenge.frostwelle = 5; N.werteNeu(s); Wi.gleich(S, 'frostwelle', vorher); assert.ok(!S.wirkungen.some(p => p.art === 'welle' && p.warte > 0), 'die wartende fällt weg');
  for (const geschosse of [0, 1]) { const k = feld('scherbenfrost', { talente: { geschosse }, gegner: Array.from({ length: 9 }, (_, i) => [0, 150 + i * 60]) }), K = k.nacht; K.takt.frostwelle = 0.01; let ruhig = 0; lauf(k, werte(k).takt - 0.1, Q => { if (!Q.wirkungen.some(p => p.art === 'kettenfrost')) ruhig++; }); assert.ok(ruhig / 30 > 0.45, 'Pause: ' + ruhig / 30); }
});
test('Scherbenfrost, die Kettenreaktion: Die Welle vereist, das Eis birst im Takt, und seine Scherben vereisen die Nächsten, jeden nur einmal', () => {
  // Eine Reihe nach unten, ab dem Rand der Welle alle 60 einer, und drei weit weg. Ein Einsatz, dann ist Ruhe
  const kette = (orte, mehr = {}) => { const s = feld('scherbenfrost', { gegner: orte.map(([x, y, m]) => [x, y, Object.assign({}, leicht, m)]), talente: mehr.talente }), S = s.nacht, da = S.gegner.slice(), kalt = da.map(() => 0), wann = da.map(() => []), leben = da.map(e => e.leben); S.takt.frostwelle = 0.01;
    for (let i = 0; i < 120; i++) { if (mehr.bei) mehr.bei(S, i); N.schritt(s, ruhe); S.takt.frostwelle = 1e4; da.forEach((e, k) => { if (e.starr > 0 && !kalt[k]) kalt[k] = i; if (e.leben < leben[k]) { wann[k].push(i); leben[k] = e.leben; } }); } return { s, S, da, kalt, wann, w: werte(s) }; };
  const reihe = [100, 200, 260, 320, 380].map(y => [0, y]), a = kette(reihe.concat([[-300, 0], [0, -340], [0, -400]])), n = a.wann.map(l => l.length); assert.deepEqual(n, [1, 1, 1, 1, 1, 0, 0, 0], 'jeder in der Reihe genau einmal, wer allein steht, bleibt verschont');
  assert.equal(a.wann[0][0], a.wann[1][0], 'alles Eis eines Sprungs birst zugleich'); const t = a.wann.slice(1, 5).map(l => l[0]), abstand = Math.round((Wi.EIS.steht + Wi.EIS.fliegt) * 30); t.slice(1).forEach((x, i) => assert.ok(Math.abs(x - t[i] - abstand) <= 1, 'immer im selben Takt: ' + t)); a.wann.slice(0, 5).forEach(([x], i) => assert.ok(a.kalt[i] < x, 'erst vereist, dann birst es'));
  // So viele Sprünge, wie auf der Karte steht, Volle Hände gibt einen mehr
  const lang = Array.from({ length: 9 }, (_, i) => [0, 200 + i * 60]), weit = talente => kette(lang, { talente }).wann.filter(l => l.length).length; assert.equal(weit({}), 1 + a.w.anzahl); assert.equal(weit({ geschosse: 1 }), 2 + a.w.anzahl);
  // Eine Lücke, die breiter ist als die Scherben fliegen, hält ihn auf. Wer vereist stirbt, birst trotzdem und gibt es weiter
  assert.deepEqual(kette([[150, 0], [150 + a.w.scherben + 40, 0]]).wann.map(l => l.length), [1, 0]);
  const tot = kette([[200, 0], [260, 0]], { bei(S) { const e = S.gegner[0]; if (e && e.x === 200 && e.starr > 0) e.leben = 0; } }); assert.equal(tot.wann[1].length, 1);
  // Kein Bild hinaus geht es nicht weiter, und dichtes Gedränge ändert nichts daran, dass jeder nur einmal drankommt
  const rand = kette([[150, 0], [215, 0], [280, 0], [345, 0], [410, 0]]); assert.equal(rand.wann[4].length, 0, 'außerhalb des Bildes'); const dicht = kette(Array.from({ length: 150 }, (_, i) => [Math.cos(i * 2.4) * (40 + i * 1.7), Math.sin(i * 2.4) * (40 + i * 1.7)])); assert.ok(dicht.wann.every(l => l.length === 1), 'jeder genau einmal'); assert.equal(dicht.S.wirkungen.length, 0, 'und dann ist Schluss');
});
test('Aus Eis: Das Eis birst überall zugleich, Splitter prallen zurück, ein Wall hält auf', () => {
  const b = zaehlen('eisbruch', 1.7, p => p.art === 'bruch', [[80, 0], [-140, 0]]); assert.equal(b.ev.filter(e => e.a === 'bruch').length, werte(b.s).anzahl); assert.ok(b.ev.filter(e => e.a === 'schaden').length >= 4, 'jeder von Welle und Bruch');
  assert.ok(zaehlen('spiegelsaal', 2, p => p.art === 'splitter' && p.zurueck).n > 0); assert.equal(zaehlen('eispanzer', 2, p => p.art === 'splitter' && p.zurueck).n, 0);
  const s = feld('eisfestung', { gegner: [[15, 0, leicht], [230, 0, leicht]] }), S = s.nacht; lauf(s, 0.8); const wall = S.wirkungen.find(p => p.art === 'wall'), [a, e] = S.gegner; assert.ok(wall); assert.ok(fern(a, 0, 0) > wall.r, 'hinausgeschleudert'); let starr = 0; e.starr = 0; lauf(s, 0.5, () => { e.x = wall.r; e.y = 0; starr = Math.max(starr, e.starr); }); assert.ok(starr > 0.3); lauf(s, 8, Q => assert.ok(Q.wirkungen.filter(p => p.art === 'wall' && p.rest > 0.3).length <= 1, 'nur ein Wall'));
});
test('Aus Blitz: Der Keil sucht den Stärksten, Schritte gehen immer weiter hinaus, das Polarlicht zieht über alle hinweg, das Auge trifft nur seinen Kreis', () => {
  let s = feld('donnerkeil', { gegner: [[60, 0, { leben: 1000 }], [260, 0], [-260, 0, { leben: 500 }]] }); werte(s).anzahl = 1; lauf(s, 0.6); assert.ok(weh(s.nacht.gegner[1]) >= 100); assert.equal(s.nacht.gegner[0].leben, 1000);
  const q = feld('donnerschritt', { gegner: [[150, 0]] }), w = werte(q); w.anzahl = 1; const d = lauf(q, 1.2).filter(e => e.a === 'donner').map(e => Math.hypot(e.x, e.y)); assert.equal(d.length, w.schritte); for (let i = 1; i < d.length; i++) assert.ok(d[i] > d[i - 1]); assert.ok(d[d.length - 1] > d[0] * 4);
  s = feld('polarlicht', { gegner: [[0, 170], [200, 0], [0, -170], [330, -170]] }); const da = s.nacht.gegner, wann = da.map(() => 0); let alleLang = false; lauf(s, 4.2, S => { da.forEach((e, i) => { if (weh(e) > 0 && !wann[i]) wann[i] = S.zeit; }); alleLang = alleLang || da.slice(0, 3).every(e => e.lang > 0); }); assert.ok(0 < wann[0] && wann[0] < wann[1] && wann[1] < wann[2], 'zieht von unten nach oben: ' + wann); assert.equal(wann[3], 0, 'nicht breiter als gezeigt'); assert.ok(alleLang, 'bremst lange');
  s = feld('sturmauge', { gegner: [[20, 0]] }); const { kreis } = werte(s); s.nacht.gegner[0].x = 20; Object.assign(N.gegnerNeu(s.nacht, 'gargoyle', kreis, 0), { leben: 1e6, voll: 1e6, v: 0, s: 0 }); lauf(s, 3); assert.equal(weh(s.nacht.gegner[0]), 0, 'im Auge ist es still'); assert.ok(weh(s.nacht.gegner[1]) > 0);
});
test('Aus Wasser: Der Gral heilt und geht mit, Geysire hinterlassen Weihwasser, der Tsunami betäubt und lässt Wasser stehen, die Zange schlägt zusammen', () => {
  const q = feld('gral'), Q = q.nacht; Q.W.regen = 0; Q.leben = 20; lauf(q, 1); const l = Q.leben; assert.ok(l > 20.5, 'heilt: ' + l); Q.x += 400; lauf(q, 0.5); assert.ok(Q.leben > l + 0.2, 'auch nach dem Weglaufen'); const g = feld('gral', { talente: { zaubertempo: 2, dauer: 2 } }); lauf(g, 1); lauf(g, 14, S => assert.equal(S.wirkungen.filter(p => p.art === 'quelle').length, 1, 'versiegt nie und liegt nie doppelt'));
  const y = zaehlen('geysire', 2, p => p.art === 'becken'); assert.ok(y.ev.some(e => e.a === 'geysir')); assert.ok(y.n >= 2);
  const e = feld('tsunami', { gegner: [[90, 0]] }); let starr = 0, nass = false; lauf(e, 1.2, S => { starr = Math.max(starr, S.gegner[0].starr); nass = nass || S.wirkungen.some(p => p.art === 'feld' && p.nass); assert.ok(!(S.gegner[0].kalt > 0), 'gefroren sieht nur aus, wen Eis trifft'); }); assert.ok(starr > 0.8); assert.ok(nass);
  const f = feld('sturmflut', { gegner: [[157, 110, leicht], [157, -110, leicht], [157, 0, leicht]] }); let nah = 1e3; assert.ok(lauf(f, 2, S => { nah = Math.min(nah, Math.abs(S.gegner[0].y - S.gegner[1].y)); }).some(e => e.a === 'zusammen')); assert.ok(nah < 120, 'zusammengeschoben: ' + nah);
});
test('Geysire: Drei feste Kreise im Wechsel, von innen nach außen, liegen wie Bienenwaben und decken die Fläche um die Zauberin ohne Lücke', () => {
  for (const geschosse of [0, 1]) {
    const s = feld('geysire', { talente: { geschosse }, gegner: [[90, 0]] }), S = s.nacht, w = werte(s), da = new Set(), kreise = []; lauf(s, w.takt * 4 + 0.3, Q => { for (const p of Q.wirkungen) if (p.art === 'geysir' && !da.has(p)) { da.add(p); kreise.push([p.x - S.x, p.y - S.y]); } });
    const n = w.anzahl, runde = k => kreise.slice(k * n, k * n + n), weit = k => runde(k).map(([x, y]) => Math.round(Math.hypot(x, y))); assert.equal(n, 6 + geschosse); assert.ok(kreise.length >= 4 * n);
    for (const k of [0, 1, 2]) assert.equal(new Set(weit(k)).size, 1); assert.ok(weit(0)[0] < weit(1)[0] && weit(1)[0] < weit(2)[0]); assert.deepEqual(weit(3), weit(0), 'dann wieder innen'); assert.ok(Math.abs(kreise[0][0]) < 1e-6 && kreise[0][1] < 0, 'der erste steht oben');
    const alle = kreise.slice(0, 3 * n); for (let r = 50; r <= 270; r += 10) for (let a = 0; a < 6.28; a += 0.05) { const x = Math.cos(a) * r, y = Math.sin(a) * r; assert.ok(alle.some(([u, v]) => Math.hypot(u - x, v - y) < w.radius + 10), `Lücke bei ${r}, ${a.toFixed(2)}`); }
    assert.ok(alle.every(([u, v]) => Math.hypot(u, v) > w.radius + 25), 'sie selbst steht frei');
  }
  const s = feld('geysire', { gegner: [[0, -70, leicht]] }), e = s.nacht.gegner[0]; lauf(s, 0.9); assert.ok(weh(e) > 0); assert.ok(e.y < -80, 'stößt nie auf sie zu: ' + e.y);
});
test('Kein Muster des Kaleidoskops gleicht einem anderen, auch nicht gedreht oder gespiegelt, und keine Scherbe verdeckt eine andere', () => {
  for (const anzahl of [3, 4, 5, 6]) {
    const w = { anzahl, radius: 200 }, legen = nummer => Wi.scherben({ nummer }, w, 0).map(([a, d, r]) => [a, d, r]), alle = Wi.MUSTER.map((_, i) => legen(i));
    // Zwei Muster sind gleich, wenn sich eines so drehen lässt, dass jede Scherbe auf einer des anderen liegt
    const deckt = (A, B) => A.every(([a, d]) => B.some(([b, e]) => Math.abs(d - e) < 12 && Math.abs(Math.sin((a - b) / 2)) * 2 * d < 12));
    const gleich = (A, B) => [1, -1].some(s => A.some(([a]) => B.some(([b]) => deckt(A.map(([c, d]) => [s * c + b - s * a, d]), B))));
    for (let i = 0; i < alle.length; i++) for (let j = 0; j < i; j++) assert.ok(!gleich(alle[i], alle[j]), `Muster ${j + 1} und ${i + 1} sind bei ${anzahl} gleich`);
    for (const m of alle) m.forEach(([a, d, r], i) => m.slice(0, i).forEach(([b, e, q]) => assert.ok(Math.hypot(Math.cos(a) * d - Math.cos(b) * e, Math.sin(a) * d - Math.sin(b) * e) > (r + q) * 0.5, 'zwei Scherben liegen aufeinander')));
    for (const m of alle) { const g = m.map(x => x[2]); assert.ok(Math.max(...g) < Math.min(...g) * 1.25, 'einheitliche Rauten, nur kleine Abweichungen'); }
  }
});
test('Woge: Die Linse wirkt immer gleich weit draußen und noch im Bild, auch in Wogen, die weiter rollen, als man sieht', () => {
  for (const [rang, form] of [[1, 'flutwelle'], [Zb.REIF, 'flutwelle'], [undefined, 'tsunami']]) {
    const s = feld(form, Object.assign({ linse: 'bannlinse', gegner: ringsum }, rang ? { rang } : {})), orte = [];
    lauf(s, 12, Q => { for (const p of Q.wirkungen) if (p.art === 'bann' && !orte.some(o => o[0] === p)) orte.push([p, Math.hypot(p.x - Q.x, p.y - Q.y)]); }); assert.ok(orte.length, `${form} ${rang}: wirkungslos`); for (const [, d] of orte) assert.ok(d > 120 && d < 330 && Math.abs(d - orte[0][1]) < 12, `${form} ${rang}: ${orte.map(o => Math.round(o[1]))}`);
  }
});
test('Aus Licht: Jede Farbe des Prismas wirkt anders, das Leuchtfeuer lädt und blendet, die Sonne versengt alle, das Kaleidoskop wechselt sein Muster', () => {
  const bogen = Array.from({ length: 40 }, (_, i) => [Math.cos(i / 6.4) * 240, Math.sin(i / 6.4) * 240]), r = feld('prisma', { gegner: bogen }); let brand = 0, lang = 0, weihe = 0; lauf(r, 3, S => { for (const e of S.gegner) { if (e.brand) brand = 1; if (e.lang) lang = 1; if (e.weihe) weihe = 1; } }); assert.deepEqual([brand, lang, weihe], [1, 1, 1]);
  const f = feld('prisma', { gegner: bogen }), arme = new Set(); lauf(f, 0.6, S => { for (const e of S.gegner) if (weh(e) > 0) arme.add(Math.round(Math.atan2(e.y, e.x) * 10)); }); assert.ok(arme.size >= 3, 'fächert sich auf: ' + arme.size);
  const s = feld('leuchtfeuer', { gegner: [[0, -260, leicht], [30, -380, leicht]] }), S = s.nacht; let starr = 0; lauf(s, 0.5); assert.ok(S.wirkungen.some(p => p.art === 'zeiger')); assert.equal(weh(S.gegner[0]), 0, 'lädt noch'); lauf(s, 0.6, () => { starr = Math.max(starr, S.gegner[0].starr); }); assert.ok(starr > 0); assert.ok(weh(S.gegner[1]) > 0, 'reicht weit');
  const m = feld('mittagssonne', { gegner: ringsum }); lauf(m, 1.1); assert.ok(m.nacht.gegner.every(e => weh(e) > 0), 'alle zugleich');
  const k = feld('kaleidoskop', { gegner: ringsum }), muster = new Set(); lauf(k, 20, Q => { for (const p of Q.wirkungen) if (p.art === 'muster') { muster.add(p.nummer); assert.equal(Wi.scherben(p, Q.W.zauber.sonnenrad, p.w).length, Q.W.zauber.sonnenrad.anzahl * 3); } }); assert.equal(muster.size, Wi.MUSTER.length); assert.ok(k.nacht.gegner.some(e => weh(e) > 0));
});
test('Aus Klinge: Schwerter fliegen geradeaus durch alle Reihen, zwei Kränze drehen gegeneinander, Monde ziehen hinaus, jede Sichel zerspringt einmal', () => {
  const k = feld('klingensturm', { gegner: [[90, 0], [180, 0], [270, 0], [-150, 0]] }), hinten = k.nacht.gegner[3], bahn = new Map(); let salve = 0; lauf(k, 2.2, S => { const l = S.wirkungen.filter(p => p.art === 'schwert'); salve = Math.max(salve, l.length); for (const p of l) { if (!bahn.has(p)) bahn.set(p, [p.vx, p.vy]); assert.deepEqual([p.vx, p.vy], bahn.get(p), 'ändert nie die Richtung'); } }); assert.ok(salve >= werte(k).anzahl); assert.ok(k.nacht.gegner.every(e => weh(e) > 0 === (e !== hinten)), 'alle Reihen dahinter, nicht die auf der anderen Seite');
  const z = zaehlen('klingenmuehle', 1, p => p.art === 'kranz'); assert.equal(z.n, 2); assert.deepEqual(z.S.wirkungen.map(p => p.sinn).sort(), [-1, 1]); assert.notEqual(z.S.wirkungen[0].teil, z.S.wirkungen[1].teil);
  const s = feld('doppelmond', { gegner: [[60, 0]] }); let weit = 0; lauf(s, 2.8, S => { for (const p of S.wirkungen) weit = Math.max(weit, Math.hypot(p.x, p.y)); }); assert.ok(weit > 250);
  const m = feld('mondsplitter', { gegner: [[120, 0]] }), w = werte(m); let n = 0; w.takt = 1e3; const ev = lauf(m, 1.6, S => { n = Math.max(n, S.wirkungen.filter(p => p.splitter).length); }); assert.equal(n, w.splitter * w.anzahl); assert.equal(ev.filter(e => e.a === 'splittert').length, w.anzahl);
  // Die Sichel zerspringt ganz, und kein Splitter kommt zurück
  const f = feld('mondsplitter', { gegner: [[120, 0]] }), weg = new Map(); werte(f).takt = 1e3; let zurueck = 0; lauf(f, 3, S => { for (const p of S.wirkungen) { const d = Math.hypot(p.x - S.x, p.y - S.y); if (d < (weg.get(p) || 0) - 1e-6) zurueck++; weg.set(p, d); } }); assert.equal(zurueck, 0); assert.ok(weg.size > w.splitter); assert.equal(f.nacht.wirkungen.length, 0);
});

// ---------- Linsen ----------
test('Bannlinse: Das Pentagramm flammt auf, wo der Zauber trifft, und schleudert alle von der Zauberin fort', () => {
  for (const form of ALLE) {
    const rund = Zb.FORMEN[form].art === 'rund', s = feld(form, { linse: 'bannlinse', gegner: haufen(rund && form !== 'gewitterwolke' && form !== 'sturmauge' ? 60 : 110).concat([[185, 0], [0, 185], [-185, 0], [0, -185]].map(([x, y]) => [x, y, leicht])) }), ev = lauf(s, 9), b = ev.filter(e => e.a === 'bann'); assert.ok(b.length >= 1 && b.length <= 2, form + ': höchstens alle vier Sekunden, ' + b.length);
    if (!['gewitterwolke', 'geisterklinge', 'polarlicht'].includes(form)) assert.ok(rund ? Math.hypot(b[0].x, b[0].y) < 5 : Math.hypot(b[0].x, b[0].y) > 30, `${form}: ${Math.hypot(b[0].x, b[0].y)}`);
  }
  // Ohne Treffer kein Pentagramm, auch nicht, wenn keiner mehr steht. Es trägt das Element
  const leer = feld('feuerball', { linse: 'bannlinse' }); assert.ok(!lauf(leer, 6).some(e => e.a === 'bann')); const tot = feld('feuerball', { linse: 'bannlinse', gegner: haufen(150).map(g => [g[0], g[1], { leben: 1, voll: 1 }]) }); assert.ok(!lauf(tot, 6).some(e => e.a === 'bann'), 'niemand steht mehr');
  const f = feld('feuerball', { linse: 'bannlinse', gegner: haufen(200) }); let vorher = 0; lauf(f, 6, (Q, l) => { if (l.some(e => e.a === 'bann')) vorher = Q.gegner.map(e => e.x); }); assert.ok(f.nacht.gegner.every((e, i) => e.x > vorher[i] + 15), 'alle weiter weg'); assert.ok(f.nacht.gegner.some(e => e.brand > 0));
  const je = (rang, form = 'geisterklinge') => werte(feld(form, { rang, linse: 'bannlinse' })).bann; assert.ok(je(5) > je(1) * 2, 'wächst mit der Stufe');
  // Wer anfangs nur wenige trifft, hat bis zur Reife ein schwächeres. Es wächst trotzdem mit jeder Stufe, und die Evolution hat das volle
  for (const form of ['kettenblitz', 'sonnenuhr']) { [0.5, 0.5, 0.5, 0.75, 1].forEach((teil, i) => assert.ok(Math.abs(je(i + 1, form) / je(i + 1) - teil) < 1e-9, form + ' ' + (i + 1))); for (let r = 2; r <= 5; r++) assert.ok(je(r, form) > je(r - 1, form)); for (const evo of Zb.ZAUBER[form].evolutionen) assert.equal(je(6, evo), je(6, 'klingensturm')); }
});
test('Strudellinse: Der Strudel reißt auf, wo der Zauber wirkt, oder der Zauber trägt ihn selbst', () => {
  const weit = [[150, 0, leicht], [150, 75, leicht], [150, -75, leicht], [215, 0, leicht], ...[[0, 190], [-190, 0], [0, -190]].map(([x, y]) => [x, y, Object.assign({}, leicht, { leben: 5e5 })])];
  for (const form of ALLE) {
    const s = feld(form, { linse: 'strudellinse', gegner: weit }), S = s.nacht, w = werte(s), o = feld(form, { gegner: weit }); lauf(o, 6); const n = lauf(s, 6).filter(e => e.a === 'strudel').length; assert.ok(['ziel', 'voraus', 'traegt', 'ringsum'].includes(w.sog));
    assert.ok(w.sog === 'traegt' ? n === 0 : n >= 1 && n <= 2, form + ' ' + n); assert.notDeepEqual(S.gegner.map(e => [e.x, e.y]), o.nacht.gegner.map(e => [e.x, e.y]), form + ' zieht'); assert.ok(S.gegner.every(e => fern(e, 0, 0) > 34), form + ': nie bis zur Zauberin ' + Math.min(...S.gegner.map(e => fern(e, 0, 0))));
  }
  // Rund um die Zauberin sind es vier am Rand, nie ein großer unter ihr: Wer bei ihr steht, wird nach außen gezogen, und jeden trifft nur einer. Die Geisterklinge hat zwei, links und rechts
  const ringsum = ALLE.filter(f => werte(feld(f, { linse: 'strudellinse' })).sog === 'ringsum'); assert.ok(ringsum.length >= 12);
  for (const form of ringsum) {
    const s = feld(form, { linse: 'strudellinse', gegner: [[50, 0, { leben: 1e6, voll: 1e6 }], [-50, 0, { leben: 1e6, voll: 1e6 }], [320, 0, { leben: 1e6, voll: 1e6 }]] }), S = s.nacht, id = Zb.grundzauber(form), w = werte(s), mitten = G.Linsen.strudelmitten(w), r = Math.hypot(...mitten[0]); S.takt[id] = 1e4; S.panzer = 0;
    assert.equal(mitten.length, form === 'geisterklinge' ? 2 : 4, form); assert.ok(r > 100 && r < w.strudelkreis * 1.41, `${form}: ${r}`); assert.deepEqual(mitten.slice(0, 2).map(m => m.map(Math.abs)), [[r, 0], [r, 0]]);
    Wi.dazu(S, 'strudel', id, { r: w.strudelkreis, rest: 1.6, dauer: 1.6, folgt: true }); lauf(s, 1.5); const [a, b] = S.gegner; assert.ok(a.x > 75 && b.x < -75, `${form}: zieht beide nach außen ${a.x}, ${b.x}`); assert.ok(Math.abs(a.x) <= r + 1);
  }
  // Der Feuerball fliegt mitten hinein und trifft alle, die sonst zu weit auseinander stünden
  const treffer = linse => { const s = feld('feuerball', { rang: 1, linse, gegner: [[150, 0, leicht], [150, 95, leicht], [150, -95, leicht], [235, 0, leicht]] }); s.nacht.takt['linse:feuerball'] = 0; s.nacht.takt.feuerball = 1.2; lauf(s, 2.4); return s.nacht.gegner.filter(e => e.brand > 0).length; }; assert.ok(treffer('strudellinse') > treffer());
  // Der Keil trifft im Strudel alle mit voller Wucht
  const s = feld('donnerkeil', { linse: 'strudellinse', gegner: [[150, 0, { leben: 2e6, voll: 2e6 }], [180, 0, leicht]] }); werte(s).anzahl = 1; s.nacht.takt['linse:kettenblitz'] = 0; s.nacht.takt.kettenblitz = 0.6; const ev = lauf(s, 0.8).filter(e => e.a === 'schaden' && e.n >= 100); assert.equal(ev.length, 2); assert.ok(Math.abs(ev[0].n - ev[1].n) <= 1, ev.map(e => e.n).join());
});
test('Seelenlinse: Immer wieder steigt ein Besiegter auf und wirkt den Zauber beim nächsten Gegner noch einmal, kleiner', () => {
  for (const form of ALLE) {
    const id = Zb.grundzauber(form), s = feld(form, { linse: 'seelenlinse', gegner: [[150, 0, { leben: 0, von: id }], [150, 10, { leben: 0, von: id }], [150, 20, { leben: 0, von: id === 'feuerball' ? 'frostwelle' : 'feuerball' }], [210, 0], [230, 20], [230, -20]] }), S = s.nacht; S.takt[id] = 1e4; S.panzer = 0;
    let ev = lauf(s, 0.1); assert.equal(ev.filter(e => e.a === 'seele').length, 1, form + ': einer auf einmal, fremde zählen nicht'); ev = lauf(s, 3.5); assert.ok(S.gegner.some(e => weh(e) > 0), form + ' trifft'); assert.ok(!S.wirkungen.some(p => p.wirkt), form + ' vergeht'); assert.equal(Object.keys(S.schadenNach).join(), id);
    assert.ok(Wi.werteVon(S, { id, klein: true }).radius < Zb.werte(id, 4, S.W).radius);
  }
  // Nur alle Sekunde einer, auch wenn viele fallen
  const v = feld('kettenblitz', { linse: 'seelenlinse', gegner: [[200, 0]] }); let n = 0; for (let i = 0; i < 150; i++) { Object.assign(N.gegnerNeu(v.nacht, 'daemon', 120, 0), { leben: 0, von: 'kettenblitz' }); n += N.schritt(v, ruhe).filter(e => e.a === 'seele').length; v.nacht.erf = 0; assert.ok(v.nacht.wirkungen.filter(p => p.wirkt).length <= Ln.HOECHSTENS.geister); } assert.ok(n >= 5 && n <= 6, String(n));
});
test('Berstlinse: Wen der Zauber besiegt, der zerspringt und verletzt alle ringsum, höchstens einer je Sekunde und nie der Nächste durch ihn', () => {
  for (const form of ALLE) {
    const id = Zb.grundzauber(form), s = feld(form, { linse: 'berstlinse', gegner: [[400, 0, { leben: 0, von: id }], [440, 0], [440, 40, { leben: 1 }], [470, 40], [400, 200]] }), S = s.nacht, w = werte(s); S.takt[id] = 1e4; S.takt['linse:' + id] = 0; S.panzer = 0;
    S.wirkungen = []; const weite = w.berstkreis; assert.ok(weite > 80 && weite < 95); const ev = lauf(s, 0.9), b = ev.filter(e => e.a === 'berst'); assert.equal(b.length, 1, form + ': nur einer'); assert.equal(b[0].x, 400);
    assert.ok(Math.abs(weh(S.gegner[0]) - w.berst) < w.berst * 0.6 + 1, form + ' trifft'); assert.equal(weh(S.gegner[S.gegner.length - 1]), 0, form + ': so weit reicht es nicht'); assert.ok(!S.gegner.some(e => e.x === 440 && e.y === 40), form + ': der Schwache fällt, zerspringt aber nicht'); assert.equal(Object.keys(S.schadenNach).join(), id);
  }
  // Auch wenn ständig welche fallen: eine je Sekunde. Fremde Tote und Tote ohne Nachbarn zählen nicht
  const oft = (von, x, linse = 'berstlinse') => { const v = feld('kettenblitz', { linse, gegner: [[200, 0]] }); v.nacht.takt.kettenblitz = 1e4; let n = 0; for (let i = 0; i < 300; i++) { Object.assign(N.gegnerNeu(v.nacht, 'daemon', x, 0), { leben: 0, von }); n += N.schritt(v, ruhe).filter(e => e.a === 'berst').length; v.nacht.erf = 0; } return n; };
  const n = oft('kettenblitz', 150); assert.ok(n >= 8 && n <= 10, String(n)); assert.equal(oft('feuerball', 150), 0); assert.equal(oft('kettenblitz', 400), 0, 'niemand steht daneben'); assert.equal(oft('kettenblitz', 150, null), 0);
  const feuer = feld('feuerball', { linse: 'berstlinse', gegner: [[400, 0, { leben: 0, von: 'feuerball' }], [440, 0]] }); feuer.nacht.takt['linse:feuerball'] = 0; feuer.nacht.takt.feuerball = 1e4; lauf(feuer, 0.3); assert.ok(feuer.nacht.gegner[0].brand > 0, 'trägt das Element');
});
test('Siegellinse: Jeder fünfte Treffer lässt die Siegel aufbrechen und wiederholt einen Teil ihres Schadens', () => {
  const s = feld('kettenblitz', { rang: 1, linse: 'siegellinse', gegner: [[100, 0]] }), S = s.nacht, w = werte(s), e = S.gegner[0]; S.takt.kettenblitz = 1e4;
  const schlag = () => { const ev = []; F.treffen(S, e, 'kettenblitz', w, ev); return ev; };
  for (let i = 1; i < Ln.SIEGEL; i++) { const ev = schlag(); assert.ok(!ev.some(x => x.a === 'siegel')); assert.equal(e.siegel.kettenblitz[0], i); } const vorher = weh(e), ev = schlag(), treffer = weh(e) - vorher;
  assert.equal(ev.filter(x => x.a === 'siegel').length, 1); assert.ok(Math.abs(weh(e) - 5 * w.schaden * 1.6) < 1e-6, String(weh(e))); assert.ok(treffer > w.schaden * 3.9); assert.deepEqual(e.siegel, {}, 'danach von vorn');
  // Wut verdoppelt sich dabei nicht
  const z = feld('kettenblitz', { rang: 1, linse: 'siegellinse', gegner: [[100, 0]] }); z.nacht.segen.wut = 9; for (let i = 0; i < 5; i++) F.treffen(z.nacht, z.nacht.gegner[0], 'kettenblitz', werte(z), []); assert.ok(Math.abs(weh(z.nacht.gegner[0]) - 5 * w.schaden * 1.6 * 1.5) < 1e-6, String(weh(z.nacht.gegner[0])));
  // Jeder Zauber zählt seine eigenen Siegel, in jeder Gestalt brechen sie auf, auch am Endgegner
  for (const form of ALLE) { const q = feld(form, { linse: 'siegellinse', gegner: [[60, 0], [0, 60], [-60, 0], [0, -60], [150, 0], [0, -150], [185, 0], [0, 185]].map(([x, y]) => [x, y, { art: 'engel', r: 36 }]) }), alt = G.KI.gegner.engel; G.KI.gegner.engel = () => [0, 0]; try { assert.ok(lauf(q, 25).some(x => x.a === 'siegel'), form); } finally { G.KI.gegner.engel = alt; } }
});
test('Glutlinse: Aufgehobene Glut steckt als Funke im Zauber. Trifft er, springen alle auf Gegner ringsum, höchstens einmal je Sekunde', () => {
  const heben = (s, rot) => { s.nacht.funde.push(Object.assign({ art: 'glut', x: s.nacht.x, y: s.nacht.y, ax: 0, ay: 0, zu: 1, n: 0 }, rot ? { rot: true, groesse: 1, bezug: 100 } : {})); };
  // Jeder Stein ein Funke, höchstens zwölf, auch ein roter ist nur einer. Ohne Treffer bleiben sie darin
  const s = feld('feuerball', { linse: 'glutlinse' }), S = s.nacht, voll = Ln.FUNKEN.zahl; assert.equal(voll, 12);
  heben(s); heben(s); N.schritt(s, ruhe); assert.equal(S.ladung.feuerball, 2); for (let i = 0; i < 20; i++) heben(s); N.schritt(s, ruhe); assert.equal(S.ladung.feuerball, voll); lauf(s, 4); assert.equal(S.ladung.feuerball, voll, 'ohne Treffer springt keiner');
  S.ladung.feuerball = 0; heben(s, true); N.schritt(s, ruhe); assert.equal(S.ladung.feuerball, 1); const ohne = feld('feuerball'); heben(ohne, true); N.schritt(ohne, ruhe); assert.deepEqual(ohne.nacht.ladung, {});
  for (const form of ALLE) {
    const id = Zb.grundzauber(form), um = ringsum.concat([[150, 0], [0, 150], [-150, 0], [0, -150], [110, 0], [185, 0]]), a = feld(form, { linse: 'glutlinse', gegner: um }), A = a.nacht, w = werte(a); A.ladung[id] = voll; const ev = lauf(a, 9), n = ev.filter(e => e.a === 'glutfunke').length;
    assert.ok(n > 0 && n <= voll, `${form}: ${n}`); assert.equal(A.ladung[id], 0, form + ' ist leer'); assert.equal(Object.keys(A.schadenNach).join(), id);
    // Der Zauber selbst wirkt genau so oft wie ohne Linse
    const b = feld(form, { linse: 'glutlinse', gegner: um }), c = feld(form, { gegner: um }); lauf(b, 9, Q => { Q.ladung[id] = voll; Q.erf = 0; }); lauf(c, 9); assert.equal(b.nacht.folge[id], c.nacht.folge[id], form); assert.ok(w.funkentakt >= 1);
  }
  // Die Funken gehen an verschiedene Gegner, tragen das Element und kosten jeden genau ihren Schaden
  const f = feld('feuerball', { rang: 1, linse: 'glutlinse', gegner: [[200, 0], [260, 60], [260, -60], [300, 0], [0, 900]] }), F0 = f.nacht; F0.takt.feuerball = 1e4; N.schritt(f, ruhe); F0.takt['linse:feuerball'] = 0; F0.ladung.feuerball = 4; Ln.einschlag(F0, werte(f), 'feuerball', 200, 0, 1); let ev = lauf(f, 1);
  assert.equal(ev.filter(e => e.a === 'glutfunke').length, 4); for (const e of F0.gegner.slice(0, 4)) assert.ok(weh(e) >= werte(f).funke * 0.99 && e.brand > 0, String(weh(e))); assert.equal(weh(F0.gegner[4]), 0, 'so weit springt keiner');
  // Auch mit immer neuer Glut nur einmal je Sekunde
  const oft = feld('klingenmuehle', { linse: 'glutlinse', gegner: ringsum }), id = Zb.grundzauber('klingenmuehle'); let los = 0; lauf(oft, 10, Q => { if (!Q.ladung[id]) { los++; Q.ladung[id] = voll; } }); assert.ok(los >= 8 && los <= 11, String(los));
});
test('Vergeltungslinse: Unter halbem Leben trifft sie alles nur halb so hart, und jeder eingesteckte Treffer wird zu genau einer Welle', () => {
  const treffer = (linse, leben, s = 30, mehr = {}) => { const q = feld('feuerball', { linse, gegner: [[0, 0, { s }]], ...mehr }), Q = q.nacht; Q.schon = 0; Q.panzer = 0; Q.W.regen = 0; Q.leben = leben; Q.takt.feuerball = 1e4; const ev = N.schritt(q, ruhe); return { q, Q, ev, weg: leben - Q.leben }; }, nah = (a, b, was) => assert.ok(Math.abs(a - b) < 1e-6, `${was}: ${a} ${b}`);
  nah(treffer(null, 40, 10).weg, 10, 'ohne Linse'); nah(treffer('vergeltungslinse', 40, 10).weg, 5, 'halb'); nah(treffer('vergeltungslinse', 100).weg, 30, 'darüber ganz'); nah(treffer('vergeltungslinse', 60).weg, 20, 'zehn ganz, zwanzig halb'); nah(treffer('vergeltungslinse', 50, 10).weg, 5, 'genau auf der Hälfte');
  assert.ok(!treffer('vergeltungslinse', 100).Q.ladung.feuerball, 'über der Hälfte lädt nichts'); assert.equal(treffer('vergeltungslinse', 40).Q.ladung.feuerball, 1); assert.equal(treffer('vergeltungslinse', 40).ev.filter(e => e.a === 'gepanzert').length, 1);
  for (const form of ALLE) {
    const id = Zb.grundzauber(form), um = ringsum.concat([[150, 0], [0, 150], [-150, 0], [0, -150], [110, 0], [185, 0]]), s = feld(form, { linse: 'vergeltungslinse', gegner: um }), S = s.nacht; S.leben = 40; assert.equal(lauf(s, 4, Q => { Q.leben = 40; }).filter(e => e.a === 'vergolten').length, 0, form + ': ohne Treffer keine');
    Ln.ruestung(S, 5, []); Ln.ruestung(S, 5, []); const ev = lauf(s, 9), l = ev.filter(e => e.a === 'vergolten'); assert.equal(l.length, 1, form); assert.ok(Math.hypot(l[0].x - S.x, l[0].y - S.y) < 1 && l[0].r >= 150, form); assert.equal(Object.keys(S.schadenNach).join(), id); assert.equal(S.ladung[id], 0);
    const o = feld(form, { gegner: um }); lauf(o, 13); assert.equal(S.folge[id], o.nacht.folge[id], form + ' wirkt genau so oft');
  }
  // Zwei dieser Linsen: dieselbe Rüstung, und zusammen eine Welle
  const s = feld('feuerball', { linse: 'vergeltungslinse', gegner: ringsum }), S = s.nacht; S.raenge.mondsichel = 5; S.linse.mondsichel = 'vergeltungslinse'; N.werteNeu(s); S.leben = 40; nah(Ln.ruestung(S, 10, []), 5, 'nur einmal'); assert.deepEqual([S.ladung.feuerball, S.ladung.mondsichel], [1, 1]); assert.equal(lauf(s, 6).filter(e => e.a === 'vergolten').length, 1);
  // Die Welle trifft ringsum, was nah ist, und nur einmal. Setzt man eine andere Linse ein, ist nichts mehr offen
  const w = feld('feuerball', { rang: 1, linse: 'vergeltungslinse', gegner: [[100, 0], [-100, 0], [0, 400]] }), W = w.nacht; W.takt.feuerball = 1e4; W.leben = 40; Ln.ruestung(W, 5, []); Ln.einschlag(W, werte(w), 'feuerball', 300, 0, 1); lauf(w, 1); assert.deepEqual(W.gegner.map(e => Math.round(weh(e))), [60, 60, 0]);
  Ln.ruestung(W, 5, []); Object.assign(W, { phase: 'karten', aus: 'truhe', truhen: 1, wahl: ['glutlinse:feuerball'] }); assert.ok(N.waehlen(w, 0)); assert.equal(W.ladung.feuerball, 0);
});
test('Die Karte sagt für jede Gestalt, was die Linse dort tut', () => { for (const l of Ln.LISTE) for (const f of ALLE) { const t = Ln.LINSEN[l].bei(f); assert.ok(t.length > 25 && t.length < 150 && !/undefined/.test(t), `${l} ${f}: ${t}`); } });

// ---------- Kraft ----------
// Schaden in 20 Sekunden im Gedränge dieser Minute: gleiche Nächte, gleiche Laufstrecken. Acht davon, damit nicht der Zufall entscheidet
const leistung = (form, rang, minute, linse, danach) => { let sum = 0; for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) { const s = feld(form, { rang, linse }), S = s.nacht, weg = zufallslauf(seed); S.zufall = seed; S.zeit = 1800 * minute; Object.assign(S.regie, { naechste: 0, i: 99 }); S.stufe = 900; for (let i = 0; i < 600; i++) { S.leben = S.W.leben; S.erf = 0; S.orte = []; N.schritt(s, weg()); } sum += S.schadenNach[Zb.grundzauber(form)]; if (danach) danach(S); } return sum; };
test('Donnerkeil und Sternenfall haben verschiedene Aufgaben: Im Gedränge besiegt der Sternenfall deutlich mehr', () => {
  const faellt = {}; for (const form of ['donnerkeil', 'sternenfall']) { faellt[form] = 0; for (const minute of [7.5, 12.1]) leistung(form, undefined, minute, null, S => { faellt[form] += S.besiegt; }); } assert.ok(faellt.sternenfall > 1.25 * faellt.donnerkeil, JSON.stringify(faellt));
});
test('Jede Evolution ist deutlich mächtiger als ihr Zauber auf seiner letzten Stufe', () => {
  // Minute 12 und 16 zusammen, wenn viele Zähe kommen. In ruhigen Minuten fehlen die Gegner, in einer Flut fällt auch ohne Evolution jeder beim ersten Treffer. Evolutionen sind so stark, dass zeitweise niemand mehr übrig ist, darum zählt schon ein Fünftel mehr
  const beide = form => leistung(form, undefined, 12.1) + leistung(form, undefined, 16.1);
  const schwach = []; for (const id of Zb.LISTE) { const vor = beide(id); for (const e of Zb.ZAUBER[id].evolutionen) { const f = beide(e) / vor; if (process.env.ZEIGEN) console.log(e, f.toFixed(2)); if (!(f > 1.2)) schwach.push(`${e} ${f.toFixed(2)}`); } } assert.deepEqual(schwach, []);
});
test('Viele Einsätze auf einmal füllen das Feld nicht mit Spuren, und danach brennt der Boden wieder', () => {
  for (const form of ['flammenkreis', 'feuersturm', 'tsunami']) {
    const s = feld(form, { gegner: ringsum }), S = s.nacht, id = Zb.grundzauber(form); let hoch = 0;
    lauf(s, 6, () => { S.takt[id] = Math.min(S.takt[id], 0); hoch = Math.max(hoch, S.wirkungen.filter(p => p.art === 'feld').length); }); assert.ok(hoch > 40 && hoch <= 301, form + ' ' + hoch);
    S.wirkungen = []; S.takt[id] = 0; let neu = 0; lauf(s, 3, () => { neu = Math.max(neu, S.wirkungen.filter(p => p.art === 'feld').length); }); assert.ok(neu > 0, form + ' legt wieder Spuren');
  }
});
