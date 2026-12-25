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
  const k = s.nacht.gegner.find(e => e.nr === s.nacht.endgegner); assert.equal(k.art, 'engel'); k.leben = 0; N.schritt(s, { x: 0, y: 0 });
  assert.equal(s.nacht.phase, 'ende'); assert.ok(s.nacht.ergebnis.sieg && s.nacht.ergebnis.neuerGrad); assert.equal(s.profil.freierGrad, 1); assert.ok(s.nacht.dinge.some(d => d.guete >= 2));
});

test('Volles Tempo vom ersten Schritt an, gleich wie weit der Finger zieht', () => {
  const weit = e => { const s = mitZauber(3, { funken: 1 }); N.neu(s, 1); const S = s.nacht, x = S.x, y = S.y; N.schritt(s, e); return Math.hypot(S.x - x, S.y - y); };
  const voll = weit({ x: 1, y: 0 }); assert.ok(Math.abs(voll - N.LAUF / 30) < 1e-9);
  for (const e of [{ x: 0.2, y: 0 }, { x: -0.5, y: 0.1 }, { x: 0.7, y: 0.7 }, { x: 3, y: -4 }]) assert.ok(Math.abs(weit(e) - voll) < 1e-9, JSON.stringify(e));
  assert.equal(weit({ x: 0, y: 0 }), 0);
});

test('Dornen treffen nur in der Mitte der Zauberin, in alle Richtungen gleich weit', () => {
  const trifft = (x, y) => { const s = mitZauber(3, { funken: 1 }); N.neu(s, 1); const S = s.nacht, vor = S.leben; S.feind.push({ x: S.x + x, y: S.y + y, ax: 0, ay: 0, vx: 0, vy: 0, s: 5, rest: 1 }); N.schritt(s, { x: 0, y: 0 }); return S.leben < vor; };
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
