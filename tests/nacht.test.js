// Regeln der Nacht
const test = require('node:test'), assert = require('node:assert/strict');
const { G, zufallslauf } = require('./hilfe');
const { Nacht: N, Stand, Heldin: H, Zauber: Zb } = G;
const mitZauber = (seed, r) => { const s = Stand.neu(seed); s.profil.stufe = 20; s.profil.raenge = r; s.profil.punkte = Math.max(0, 20 - Object.values(r).reduce((a, b) => a + b, 0)); return s; };

test('Dieselbe Nacht läuft zweimal gleich, auch mit Speichern und Laden mittendrin', () => {
  for (const seed of [3, 8]) {
    const lauf = speichern => {
      let s = mitZauber(seed, { funken: 3, irrlicht: 2, eisdorn: 2, frostring: 2, zuckblitz: 2, springfunke: 2, hagel: 1, eisspiegel: 1, reifmantel: 1, sternenfall: 1, zunder: 1 });
      N.neu(s, 99); const weg = zufallslauf(4);
      for (let i = 0; i < 30 * 150 && s.nacht.phase !== 'ende'; i++) {
        if (s.nacht.phase === 'karten') N.waehlen(s, 0); else N.schritt(s, weg());
        if (speichern && i % 700 === 350) { const r = Stand.lesen(Stand.schreiben(s), 1); assert.equal(r.meldung, ''); s = r.stand; }
      }
      return JSON.parse(Stand.schreiben(s));
    };
    assert.deepEqual(lauf(true), lauf(false));
  }
});

test('Jeder Angriffszauber trifft und besiegt Gegner', () => {
  for (const id of Zb.LISTE.filter(i => Zb.ZAUBER[i].aktiv)) {
    const s = mitZauber(5, { [id]: 4 }), weg = zufallslauf(2); N.neu(s, 11);
    for (let i = 0; i < 30 * 60; i++) { if (s.nacht.phase === 'karten') { s.nacht.phase = 'lauf'; s.nacht.offen = 0; s.nacht.wahl = null; } N.schritt(s, weg()); s.nacht.leben = 100; }
    assert.ok(s.nacht.schadenNach[id] > 0, id + ' macht Schaden');
  }
});

test('Karten: nur Erlaubtes, Neu mischen zählt herunter, ausgereizter Baum gibt Gaben', () => {
  const s = mitZauber(6, { funken: 1 }); N.neu(s, 1); s.nacht.offen = 1; N.kartenLegen(s);
  for (let i = 0; i < 200; i++) { const r = N.gesamtraenge(s); for (const id of s.nacht.wahl) assert.equal(H.lernbar(id, r, N.gesamtstufe(s)), ''); assert.equal(new Set(s.nacht.wahl).size, 3); N.kartenLegen(s); }
  assert.ok(N.mischen(s) && N.mischen(s)); assert.equal(N.mischen(s), false); assert.equal(N.waehlen(s, 9), false); assert.ok(N.waehlen(s, 1)); assert.equal(s.nacht.phase, 'lauf');
  const v = mitZauber(7, Object.fromEntries(Zb.LISTE.map(id => [id, 10]))); N.neu(v, 1); v.nacht.offen = 1; v.nacht.leben = 1; N.kartenLegen(v);
  assert.deepEqual(v.nacht.wahl, ['*heilung', '*gold', '*sog']); N.waehlen(v, 0); assert.equal(v.nacht.leben, v.nacht.W.leben);
});

test('Sieg gibt den nächsten Grad frei, Niederlage halbiert das Gold', () => {
  const s = mitZauber(8, { funken: 5 }); N.neu(s, 1); s.nacht.gold = 100; N.aufgeben(s); assert.equal(s.profil.gold, 50); assert.equal(s.profil.freierGrad, 0);
  s.nacht = null; N.neu(s, 2); s.nacht.zeit = 30 * 600 - 1; s.nacht.regie.i = N.REGIE.length - 1; N.schritt(s, { x: 0, y: 0 });
  const k = s.nacht.gegner.find(e => e.nr === s.nacht.koenig); assert.equal(k.art, 'koenig'); k.leben = 0; N.schritt(s, { x: 0, y: 0 });
  assert.equal(s.nacht.phase, 'ende'); assert.ok(s.nacht.ergebnis.sieg && s.nacht.ergebnis.neuerGrad); assert.equal(s.profil.freierGrad, 1); assert.ok(s.nacht.dinge.some(d => d.guete >= 2));
});

test('Volles Tempo vom ersten Schritt an, gleich wie weit der Finger zieht', () => {
  const weit = e => { const s = mitZauber(3, { funken: 1 }); N.neu(s, 1); const S = s.nacht, x = S.x, y = S.y; N.schritt(s, e); return Math.hypot(S.x - x, S.y - y); };
  const voll = weit({ x: 1, y: 0 }); assert.ok(Math.abs(voll - 96 / 30) < 1e-9);
  for (const e of [{ x: 0.2, y: 0 }, { x: -0.5, y: 0.1 }, { x: 0.7, y: 0.7 }, { x: 3, y: -4 }]) assert.ok(Math.abs(weit(e) - voll) < 1e-9, JSON.stringify(e));
  assert.equal(weit({ x: 0, y: 0 }), 0);
});

test('Dornen treffen den ganzen Körper der Zauberin, nicht daneben, oben wie unten', () => {
  const trifft = (x, y) => { const s = mitZauber(3, { funken: 1 }); N.neu(s, 1); const S = s.nacht, vor = S.leben; S.feind.push({ x: S.x + x, y: S.y + y, ax: 0, ay: 0, vx: 0, vy: 0, s: 5, rest: 1 }); N.schritt(s, { x: 0, y: 0 }); return S.leben < vor; };
  for (const y of [-24, -12, 0, 12, 24]) assert.ok(trifft(0, y), 'Höhe ' + y);
  for (const v of [-1, 1]) { assert.ok(trifft(10 * v, 14 * v)); assert.ok(!trifft(14 * v, 0)); assert.ok(!trifft(0, 28 * v)); assert.ok(!trifft(11 * v, 24 * v)); }
});

test('Stundenglas rettet genau einmal', () => {
  const s = mitZauber(9, { funken: 1 }); s.profil.angelegt.amulett = G.Beute.erzeugen(s.profil, 20, 0, { einzel: 'ahninnenglas' }); N.neu(s, 1);
  s.nacht.leben = -5; N.schritt(s, { x: 0, y: 0 }); assert.equal(s.nacht.phase, 'lauf'); assert.ok(s.nacht.leben > 0); s.nacht.leben = -5; N.schritt(s, { x: 0, y: 0 }); assert.equal(s.nacht.phase, 'ende');
});
