// Regler zum Testen: Werte der Gegner umstellen, wirken lassen, berichten und mit einem Tipp zurücksetzen
const test = require('node:test'), assert = require('node:assert/strict');
const { G, allesOffen } = require('./hilfe');
const { Nacht: N, Stand, Regler: R, Protokoll: Pr } = G, still = { x: 0, y: 0 };
const { bericht, auspacken } = require('../werkzeuge/auswertung.js');

test('Der Standard liegt auf dem Raster, und ohne Änderung gilt überall der Standard', () => {
  for (const id of R.LISTE) { const r = R.REGLER[id], k = (r.normal - r.min) / r.schritt; assert.ok(r.normal >= r.min && r.normal <= r.max && Math.abs(k - Math.round(k)) < 1e-6, id); const x = {}; R.setzen(x, id, r.normal); assert.deepEqual(x, {}, id); R.setzen(x, id, r.max + 1e6); assert.equal(x[id], r.max, id); R.setzen(x, id, -1e6); assert.equal(R.wert(x, id), r.min, id); }
  const W = R.werte({}); for (const a in N.ARTEN) for (const k in N.ARTEN[a]) assert.deepEqual(W[a][k], N.ARTEN[a][k], a + '.' + k); assert.deepEqual([W.anfuehrer, W.gargoyle.kreis, W.gargoyle.zu], [N.ANFUEHRER, N.RING.zahl, N.RING.zu]);
  assert.deepEqual(new Set(R.SEITEN), new Set(['alle', 'anfuehrer', 'waechter', ...Object.keys(N.ARTEN)]), 'jeder Gegner hat seine Seite');
});

// Eine Nacht ohne Zauber, die alles zeigt, was die Regler einer Seite betrifft. Liefert eine Spur aus allem, was im Feld geschah
function spur(seite, regler) {
  const s = allesOffen(3), spuren = [], grad = seite === 'gargoyle' ? 1 : 0; Object.assign(s.regler, regler); Object.assign(s.profil, { grad, freierGrad: 1 });   // in Level 2 kommen Gargoyles auch dann mit der Menge, wenn sie einkreisen
  N.neu(s, 11, 'feuerball'); const S = s.nacht, art = N.ARTEN[seite] ? seite : 'vampir', menge = seite === 'alle' || N.ARTEN[seite] && seite !== 'engel';
  S.takt.feuerball = 1e9; S.leben = S.W.leben = 1e9; const minute = seite === 'alle' ? 7 : Math.max(0, G.Regie.WELLEN[0].findLastIndex(w => w.aus[seite])) || 17; S.zeit = minute * 1800; Object.assign(S.regie, { i: 99, phase: N.phase(minute), schrein: 1e9, naechste: menge ? 0 : 1e9 });
  if (seite === 'waechter') { S.raenge.feuerball = G.Zauber.REIF; S.linse.feuerball = 'bannlinse'; N.werteNeu(s); S.W.leben = 1e9; S.takt.feuerball = 1e9; N.fensterLegen(S, []); Object.assign(S.orte[0], { x: 200, y: 0 }); }
  else if (seite === 'anfuehrer') for (const [i, e] of N.EIGENART.entries()) N.gegnerNeu(S, art, 150 + 60 * i, 90 * i, e);
  else if (seite !== 'alle') for (let i = 0; i < 3; i++) N.gegnerNeu(S, art, 180 + 50 * i, 40 * i).t = seite === 'succubus' ? i * 1.2 : 0;   // nacheinander, sonst werfen alle zugleich und keiner wartet
  if (seite === 'engel') S.gegner[2].leben /= 3;
  if (seite === 'sarg') { S.stufe = 25; S.gegner = S.gegner.filter(e => e.art !== 'sarg'); for (const alt of [0, 40]) { N.sargStellen(S, []); const e = S.gegner[S.gegner.length - 1]; e.rest -= alt; } }   // einer ist frisch, einer verschwindet gleich
  if (seite === 'gargoyle') S.regie.i = N.REGIE[grad].findIndex(r => r[1] === 'kreis'), S.zeit = 18.5 * 1800;
  for (let i = 0; i < 30 * 16; i++) { S.schon = Math.min(S.schon, 0.1); N.schritt(s, seite === 'anfuehrer' ? { x: Math.cos(i / 90), y: Math.sin(i / 90) } : still); if (i === 240 && menge) for (const e of S.gegner) if (e.art === art) e.leben = 0; if (i % 10 === 0) spuren.push([S.gegner.length, S.leben, S.feind.length, S.funde.reduce((a, f) => a + f.n, 0), ...S.gegner.slice(0, 40).flatMap(e => [e.x, e.y, e.voll, e.r]), ...S.feind.map(p => p.x)].map(x => Math.round(x * 100)).join()); }
  return spuren.join('|');
}
test('Jeder einzelne Regler bewirkt etwas, nach unten und nach oben', () => {
  const normal = {}; for (const id of R.LISTE) { const r = R.REGLER[id]; normal[r.seite] = normal[r.seite] || spur(r.seite, {});
    for (const x of [Math.max(r.min, r.normal / 2), Math.min(r.max, r.normal * 2 + r.schritt)]) { const o = {}; R.setzen(o, id, x); if (Object.keys(o).length) assert.notEqual(spur(r.seite, o), normal[r.seite], `${id} = ${o[id]}`); } }
});
test('Bei 0 % Häufigkeit kommt eine Art nicht mehr mit der Menge, bei allen auf 0 bleibt das Feld leer', () => {
  const lauf = (regler, grad = 1, minute = 17) => { const s = allesOffen(3); Object.assign(s.profil, { grad, freierGrad: 1 }); Object.assign(s.regler, regler); N.neu(s, 5, 'feuerball'); const S = s.nacht; S.zeit = minute * 1800; Object.assign(S.regie, { i: 99, phase: N.phase(minute) }); S.leben = S.W.leben = 1e9; S.takt.feuerball = 1e9; for (let i = 0; i < 600; i++) N.schritt(s, still); return new Set(S.gegner.map(e => e.art)); };
  const oft = arten => Object.fromEntries(arten.map(a => [a + '.oft', 0])), arten = Object.keys(N.ARTEN).filter(a => a !== 'engel' && a !== 'sarg'), fruehere = ['daemon', 'fledermaus', 'succubus', 'gargoyle', 'vampir'];
  for (const [i, w] of G.Regie.WELLEN[0].entries()) { const da = [...new Set([...Object.keys(w.aus), ...(w.zug ? [w.zug[0]] : [])])];   // auch wer nur in Wolken kommt
     assert.ok([...lauf({}, 0, i)].every(a => da.includes(a)), 'Welle ' + i); assert.deepEqual(lauf(oft(da.slice(1)), 0, i), new Set(da.slice(0, 1)), 'Welle ' + i); assert.deepEqual(lauf(oft(arten), 0, i), new Set(), 'Welle ' + i); }
  assert.deepEqual(lauf({}), new Set(fruehere)); assert.deepEqual(lauf(oft(['daemon', 'fledermaus', 'gargoyle', 'vampir'])), new Set(['succubus'])); assert.deepEqual(lauf(oft(arten)), new Set());
});

test('Der Spielstand merkt sich nur Änderungen, Unsinn fällt weg, und ohne Angabe gilt der Standard', () => {
  const s = Stand.neu(4); R.setzen(s.regler, 'succubus.v', 60); R.setzen(s.regler, 'anfuehrer.tempo', 1.35); N.neu(s, 1, 'feuerball'); const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); assert.deepEqual(r.stand.regler, { 'succubus.v': 60, 'anfuehrer.tempo': 1.35 }); assert.equal(r.stand.nacht.W.gegner.succubus.v, 60);
  s.regler = { 'succubus.v': 1e9, 'daemon.v': 'schnell', 'gibt.esnicht': 3, 'daemon.leben': null, 'alle.leben': 100 }; assert.deepEqual(Stand.lesen(Stand.schreiben(s), 1).stand.regler, { 'succubus.v': 200 }); for (const x of [null, 5, [1], 'x']) { s.regler = x; assert.deepEqual(Stand.lesen(Stand.schreiben(s), 1).stand.regler, {}); }
  delete s.regler; const ohne = Stand.lesen(Stand.schreiben(s), 1); assert.equal(ohne.meldung, ''); assert.deepEqual(ohne.stand.regler, {}); assert.ok(ohne.stand.nacht);
});

test('Der Bericht nennt geänderte Werte, auch während der Nacht geänderte, und schweigt, wenn alles Standard ist', () => {
  const nacht = tun => { const s = Stand.neu(4); N.neu(s, 1, 'feuerball'); const P = Pr.neu(s, 'x1', 'v1.0.99'); for (let i = 0; i < 90; i++) Pr.schritt(P, s, N.schritt(s, still)); tun(s, P); N.aufgeben(s); return Pr.ende(P, s, null); };
  const stellen = (s, P, id, x) => { R.setzen(s.regler, id, x); Pr.regler(P, s, id); };
  const l = nacht((s, P) => { stellen(s, P, 'succubus.v', 58); stellen(s, P, 'succubus.v', 60); stellen(s, P, 'alle.leben', 80); });
  assert.deepEqual(l.regler, { 'succubus.v': 60, 'alle.leben': 80 }); assert.match(Pr.kurz(l), /\nGeänderte Gegnerwerte: alle\.leben 80 statt 100, succubus\.v 60 statt 53$/); assert.deepEqual(l.e.filter(e => e[1] === 'regler').map(e => e[2]), ['succubus.v=60', 'alle.leben=80'], 'mehrmals getippt zählt nur der letzte Wert');
  const text = bericht(auspacken('glutnacht-0:' + Buffer.from(JSON.stringify([l])).toString('base64url')), false); assert.match(text, /UMGESTELLT: alle\.leben 80 statt 100, succubus\.v 60 statt 53/); assert.match(text, /In der Nacht umgestellt: 0:03 succubus\.v=60/);
  const leer = nacht((s, P) => { stellen(s, P, 'succubus.v', 60); R.standard(s.regler, ''); Pr.regler(P, s, ''); }); assert.equal('regler' in leer, false); assert.doesNotMatch(Pr.kurz(leer), /Gegnerwerte/); assert.deepEqual(leer.e.filter(e => e[1] === 'regler').map(e => e[2]), ['succubus.v=60', 'alles=standard']);
  const o = { 'succubus.v': 60, 'succubus.leben': 30, 'daemon.v': 60 }; R.standard(o, 'succubus.v'); assert.deepEqual(Object.keys(o), ['succubus.leben', 'daemon.v']); R.standard(o, 'succubus'); assert.deepEqual(Object.keys(o), ['daemon.v']);
});
