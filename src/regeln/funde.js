// Was auf dem Boden liegt: Glut und rote Steine, Gold, Tränke und Sog, dazu Truhen und Schreine zum Aufheben.
(function (G) {
  'use strict';
  const Z = G.Zufall, F = G.Feld, { Heldin, Regie, Linsen, Wirken } = G, { DT, laenge, SICHT_X, SICHT_Y } = F, { SCHRITTE, RING, VERGESSEN, minute, gegnerNeu, truheLegen } = Regie;
  const SAMMELN = 62;
  const SEGEN = {
    wut: { name: 'Schrein der Wut', text: '50 % mehr Schaden' }, eile: { name: 'Schrein der Eile', text: '35 % schneller' },
    fuelle: { name: 'Schrein der Fülle', text: 'Doppelte Glut' }, schutz: { name: 'Schrein der Ruhe', text: 'Halber Schaden' }
  };
  const SEGENSDAUER = 25;
  const GOLD = { truhe: [30, 50], gabe: 60, sieg: 200, entdeckt: 50 };
  const FUNDARTEN = ['glut', 'gold', 'trank', 'sog'];
  const FUNDE = { gold: 0.0125, trank: 0.0055, sog: 0.001 };   // Chance je besiegtem Gegner
  const ERSTES = 40;         // der wievielte Gegner sicher Gold fallen lässt, damit keine Nacht leer ausgeht
  // So viel Glut braucht der nächste Aufstieg. Die Zauber gehen bis Stufe 10, darum sind es 28 % weniger als zu der Zeit, als sie bis 8 gingen
  const bedarf = stufe => Math.round((5 + 6 * (stufe - 1) + 1.3 * (stufe - 1) * (stufe - 1)) * 0.72);

  // ---------- Glut ----------
  // Was liegen bleibt, geht nie verloren und füllt nie den Boden: Nach einer Weile fliegt es zu einem roten Stein in einiger Entfernung. Der wächst in
  // drei Größen und ist voll einen ganzen Aufstieg wert. Erst dann beginnt der nächste. Ein neuer entsteht nur, wenn sich genug angesammelt hat.
  // liegen: Sekunden, hoechst: so viele Steine zugleich, geburt: so viel eines Aufstiegs braucht ein neuer, mindest aber so viel Glut,
  // nah: so weit weg von ihr entsteht er mindestens, rand: höchstens, fern: so weit zurückgelassen rückt er nach, menge: begrenzt den Spielstand
  const GLUT = { liegen: 25, hoechst: 2, geburt: 0.35, mindest: 40, nah: 240, rand: [290, 540], fern: 1000, menge: 600 };
  const fund = (S, art, x, y, n) => { const f = { art, x, y, ax: x, ay: y, zu: 0, n: n || 0 }; if (art === 'glut') f.seit = S.zeit; S.funde.push(f); return f; };
  const steine = S => S.funde.filter(f => f.rot && !f.zu);
  // Zu diesem Stein fliegt gerade, was liegen bleibt
  const wachsender = S => { const l = steine(S); return l.find(f => f.groesse < 3) || (l.length >= GLUT.hoechst ? l[l.length - 1] : null); };
  // Wo ein Stein entsteht: im Bild, aber nicht bei ihr, am liebsten dort, wo am meisten liegt
  function geburtsort(S, liegt) {
    const l = liegt.filter(f => Math.abs(f.x - S.x) < GLUT.rand[0] && Math.abs(f.y - S.y) < GLUT.rand[1] && laenge(f.x - S.x, f.y - S.y) > GLUT.nah), je = Math.ceil(l.length / 40); let best = null, bw = 0;
    for (let i = 0; i < l.length; i += je) { let n = 0; for (const f of l) if (laenge(f.x - l[i].x, f.y - l[i].y) < 130) n += f.n; if (n > bw) { bw = n; best = l[i]; } }
    if (best) return [best.x, best.y];
    const w = Z.zwischen(S, 0, 6.2832); return [S.x + Math.cos(w) * GLUT.rand[0], S.y + Math.sin(w) * GLUT.rand[1]];
  }
  // Ein zurückgelassener Stein rückt nach: knapp außerhalb des Bildes, schräg vor sie, damit sie ihn kommen sieht
  function nachruecken(S, f) {
    const w = Math.atan2(S.ly, S.lx) + Z.zwischen(S, 0.5, 1) * (Z.chance(S, 0.5) ? 1 : -1), c = Math.cos(w), s = Math.sin(w), d = Math.min((SICHT_X + 30) / Math.max(0.01, Math.abs(c)), (SICHT_Y + 30) / Math.max(0.01, Math.abs(s)));
    f.x = f.ax = S.x + c * d; f.y = f.ay = S.y + s * d;
  }
  function glutWandern(S, ev) {
    for (const f of steine(S)) if (laenge(f.x - S.x, f.y - S.y) > GLUT.fern) nachruecken(S, f);
    if (S.zeit % 6 === 0) {
      const liegt = S.funde.filter(f => f.art === 'glut' && !f.rot && !f.zu && !f.hin), bis = S.zeit - (liegt.length > GLUT.menge ? 3 : GLUT.liegen) * SCHRITTE, alt = liegt.filter(f => f.seit <= bis); let z = wachsender(S);
      if (!z && alt.reduce((a, f) => a + f.n, 0) >= Math.max(GLUT.mindest, bedarf(S.stufe) * GLUT.geburt)) {
        const [x, y] = geburtsort(S, liegt); z = fund(S, 'glut', x, y, 0); z.rot = true; z.groesse = 1; ev.push({ a: 'glutstein', x, y });
      }
      if (z) for (const f of alt) f.hin = 60;
    }
    const z = wachsender(S);
    for (const f of S.funde) if (f.hin && !f.zu) {
      f.ax = f.x; f.ay = f.y; if (!z) { f.hin = 0; continue; }   // der Stein ist geholt, sie fällt zu Boden und wartet auf den nächsten
      f.hin = Math.min(620, f.hin + 420 * DT); const dx = z.x - f.x, dy = z.y - f.y, d = laenge(dx, dy), s = f.hin * DT;
      if (d > s + 6) { f.x += dx / d * s; f.y += dy / d * s; continue; }
      f.weg = true; z.n += f.n; const b = bedarf(S.stufe), g = z.n >= b ? 3 : z.n >= b / 2 ? 2 : 1; if (g > z.groesse) { z.groesse = g; ev.push({ a: 'glutstein', x: z.x, y: z.y, groesse: g }); }
    }
  }

  // Gold, wie es bei der Zauberin ankommt: Schwerere Nächte lohnen mehr
  const lohn = (S, n) => Math.round(n * (1 + S.W.gold) * Heldin.GRADE[S.grad].lohn);
  // Was ein Besiegter fallen lässt
  function hinterlassen(S, e, ev) {
    const streu = () => Z.zwischen(S, -26, 26), glut = (x, y, n) => fund(S, 'glut', x, y, n);
    if (e.elite) {
      // Der Weg zum Fenster kostet Zeit. Sein Wächter lässt darum mehr Glut zurück
      for (let i = 0; i < (e.waechter ? 10 : 6); i++) glut(e.x + streu(), e.y + streu(), e.waechter ? 6 + Math.floor(minute(S) * 3) : 5 + Math.floor(minute(S)));
      if (e.waechter) { Regie.fensterFrei(S, e, ev); return; }
      const plaetze = G.Karten.plaetze(S); S.anfuehrer++; truheLegen(S, e.x, e.y); if (G.Karten.plaetze(S) > plaetze) ev.push({ a: 'platz', n: G.Karten.plaetze(S) });
      if (Z.chance(S, 0.5)) fund(S, 'trank', e.x + streu(), e.y + streu());
      return;
    }
    glut(e.x, e.y, e.ring === undefined ? S.W.gegner[e.art].glut : RING.glut);
    // Ein Vampir zerfällt in Fledermäuse. Sie stieben auseinander und beißen nicht sofort
    for (let i = 0, n = S.W.gegner[e.art].zerfall || 0; i < n; i++) { const w = Z.zwischen(S, 0, 6.283), f = gegnerNeu(S, 'fledermaus', e.x + Math.cos(w) * 12, e.y + Math.sin(w) * 12); if (f) Object.assign(f, { hieb: 0.6, sx: Math.cos(w) * 30, sy: Math.sin(w) * 30 }); }
    const glueck = 1 + S.W.fund; let r = Z.zahl(S);   // mehr Gold bringt die Goldene Hand, siehe lohn
    if ((r -= FUNDE.gold) < 0 || S.besiegt === ERSTES) fund(S, 'gold', e.x + 6, e.y, Z.ganz(S, 3, 6) + Math.floor(minute(S) / 2));
    else if ((r -= FUNDE.trank * glueck) < 0) fund(S, 'trank', e.x - 6, e.y);
    else if (r - FUNDE.sog * glueck < 0) fund(S, 'sog', e.x, e.y);
  }

  const heranziehen = S => { for (const g of S.funde) if ((g.art === 'glut' || g.art === 'gold') && !g.zu) g.zu = 200; };
  const heilen = (S, n) => { S.leben = Math.min(S.W.leben, S.leben + n); };
  function sammeln(S, ev) {
    glutWandern(S, ev);
    const W = S.W, weite = SAMMELN * (1 + W.sammeln);
    for (const f of S.funde) {
      if (f.weg) continue;
      if (!f.hin || f.zu) { f.ax = f.x; f.ay = f.y; }
      const dx = S.x - f.x, dy = S.y - f.y, d = laenge(dx, dy);
      if (!f.zu && d < weite) f.zu = 120;
      if (!f.zu) continue;
      f.zu += 700 * DT;
      const s = f.zu * DT;
      if (d > s + 10) { f.x += dx / d * s; f.y += dy / d * s; continue; }
      f.weg = true;
      if (f.art === 'glut') { const n = f.n * (1 + W.erfahrung) * (S.segen.fuelle ? 2 : 1); S.erf += n; if (f.rot) S.steine++; Linsen.aufgesammelt(S, !!f.rot); ev.push({ a: 'glut', rot: f.rot ? f.groesse : 0, n, x: S.x, y: S.y }); }
      else if (f.art === 'gold') { const n = lohn(S, f.n); S.gold += n; ev.push({ a: 'gold', n, x: S.x, y: S.y }); }
      else if (f.art === 'trank') { const n = W.leben * 0.25; heilen(S, n); ev.push({ a: 'trank', n: Math.round(n), x: S.x, y: S.y }); }
      else { heranziehen(S); ev.push({ a: 'sog' }); }
    }
    S.funde = S.funde.filter(f => !f.weg);
    for (const o of S.orte) {
      const d = laenge(o.x - S.x, o.y - S.y);
      if (d > VERGESSEN && (o.art === 'schrein' || o.birgt)) o.weg = true;   // ein ganzes Fenster bleibt, bis sie gewählt hat
      if (d > 46 || o.art === 'fenster') continue;
      o.weg = true;
      if (o.art === 'truhe') { S.truhen += Z.chance(S, W.doppelt) ? 2 : 1; const n = lohn(S, Z.ganz(S, ...GOLD.truhe)); S.gold += n; ev.push({ a: 'truhe', x: o.x, y: o.y, n }); }
      else { S.segen[o.segen] = SEGENSDAUER; ev.push({ a: 'schrein', segen: o.segen, x: o.x, y: o.y }); }
    }
    S.orte = S.orte.filter(o => !o.weg);
  }

  G.Funde = { SAMMELN, SEGEN, SEGENSDAUER, GOLD, FUNDARTEN, GLUT, bedarf, fund, steine, wachsender, lohn, hinterlassen, heranziehen, heilen, sammeln };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
