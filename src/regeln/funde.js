// Was auf dem Boden liegt: Glut und rote Steine, Gold, Tränke und Sog, dazu Truhen und Schreine zum Aufheben.
(function (G) {
  'use strict';
  const Z = G.Zufall, F = G.Feld, { Heldin, Regie, Linsen, Wirken } = G, { DT, laenge } = F, { SCHRITTE, RING, VERGESSEN, minute, gegnerNeu, truheLegen } = Regie;
  const SAMMELN = 62, sammelweite = S => SAMMELN * (1 + S.W.sammeln);   // so nah kommt Glut von selbst geflogen
  const SEGEN = {
    wut: { name: 'Schrein der Wut', text: '50 % mehr Schaden' }, eile: { name: 'Schrein der Eile', text: '35 % schneller' },
    fuelle: { name: 'Schrein der Fülle', text: 'Doppelte Glut' }, schutz: { name: 'Schrein der Ruhe', text: 'Halber Schaden' }
  };
  const SEGENSDAUER = 25;
  const GOLD = { truhe: [30, 50], ruf: 20, gabe: 60, sieg: 200 };   // ruf: So viel mehr liegt in der Truhe eines gerufenen Anführers, je Ruf davor
  const FUNDARTEN = ['glut', 'gold', 'trank', 'sog', 'seele'];   // seele: nur mit der Erntelinse, von nennt ihren Zauber
  const FUNDE = { gold: 0.0125, trank: 0.0055, sog: 0.001 };   // Chance je besiegtem Gegner
  const ERSTES = 40;         // der wievielte Gegner sicher Gold fallen lässt, damit keine Nacht leer ausgeht
  // So viel Glut braucht der nächste Aufstieg: Jeder kostet 24 mehr als der vorige
  const AUFSTIEG = { erster: 4, mehr: 24 }, bedarf = stufe => AUFSTIEG.erster + AUFSTIEG.mehr * (stufe - 1);

  // ---------- Glut ----------
  // Glut fällt immer als gewöhnliches Stück, bleibt liegen und verfällt nie. Liegen mehr als erlaubt, geht das am weitesten entfernte Stück in den roten Stein.
  // So trägt er nur, was sie weit hinter sich ließ, und frische Glut lohnt sich immer. Es ruht nie mehr als ein roter Stein.
  // hoechst: gewöhnliche Stücke, auch die außerhalb des Bildes. fern: weiter weg springt der rote Stein in ihr Bild, zwei Bildschirmbreiten. geduld: so viele
  // Schritte am Stück darf er näher bei ihr außerhalb des freien Bildes liegen (f.fort zählt sie), dann springt er auch. umkreis: höchstens so
  // weit von ihr landet er dabei. mindest: kleinster Bezug für seine drei Größen
  const GLUT = { hoechst: 400, fern: VERGESSEN, geduld: 30 * SCHRITTE, umkreis: 620, mindest: 18 };
  // Der freie Teil des Bildes in Welteinheiten, von der Zauberin aus gemessen. Die Oberfläche gibt ihn schritt() mit, denn nur sie kennt Bildschirm und Anzeigen.
  // Ohne sie gilt das iPhone 13 Pro Max. meiden: Orte, an denen gerade etwas anderes liegt, etwa der Finger
  const BILD = { l: -325, r: 325, o: -530, u: 590, meiden: [] };
  const STEIN = 40;   // so viel Platz braucht der größte Stein ringsum
  const gewoehnlich = f => f.art === 'glut' && !f.rot && !f.zu, liegend = S => { let n = 0; for (const f of S.funde) if (gewoehnlich(f)) n++; return n; };
  const roterStein = S => S.funde.find(f => f.rot && !f.zu) || null;
  function fund(S, art, x, y, n) { const f = { art, x, y, ax: x, ay: y, zu: 0, n: n || 0 }; S.funde.push(f); return f; }
  const groesse = f => f.n >= f.bezug ? 3 : f.n >= f.bezug / 2 ? 2 : 1;
  // Wo der Stein landet: ganz im freien Bild, am liebsten seitlich im äußeren Drittel und dort, wohin sie läuft. Nie in ihrer Reichweite, auf ihrem Weg
  // oder auf etwas anderem. null: gerade nirgends
  function steinplatz(S, bild) {
    const l = bild.l + STEIN, r = bild.r - STEIN, o = bild.o + STEIN, u = bild.u - STEIN, frei = sammelweite(S) + STEIN; let best = null, bw = 1e9;
    for (let i = 0; i <= 8; i++) for (let k = 0; k <= 16; k++) {
      const x = l + (r - l) * i / 8, y = o + (u - o) * k / 16, d = laenge(x, y), voraus = x * S.lx + y * S.ly, wx = S.x + x, wy = S.y + y;
      if (d <= frei || d > GLUT.umkreis || (voraus > 0 && Math.abs(x * S.ly - y * S.lx) < frei)) continue;
      if (S.orte.some(q => laenge(q.x - wx, (q.art === 'fenster' ? q.y - 60 : q.y) - wy) < (q.art === 'fenster' ? 150 : q.art === 'schlaf' ? 130 : 95)) || bild.meiden.some(q => laenge(q.x - x, q.y - y) < q.r + STEIN)) continue;
      const seite = x >= bild.r * 2 / 3 || x <= bild.l * 2 / 3, wert = (seite ? 0 : 10) + Math.acos(Math.max(-1, Math.min(1, voraus / d)));
      if (wert < bw - 1e-9) { bw = wert; best = [wx, wy]; }
    }
    return best;
  }
  function roteGlut(S, bild, ev) {
    const ab = f => laenge(f.x - S.x, f.y - S.y), zuviel = liegend(S) - GLUT.hoechst; let z = roterStein(S);
    if (zuviel > 0) {
      const fernste = S.funde.filter(gewoehnlich).sort((a, b) => ab(b) - ab(a)).slice(0, zuviel);
      if (!z) { const { x, y } = fernste[0]; z = { art: 'glut', x, y, ax: x, ay: y, zu: 0, n: 0, rot: true, groesse: 0, bezug: Math.max(GLUT.mindest, bedarf(S.stufe)) }; S.funde.push(z); }
      for (const f of fernste) { z.n += f.n; f.weg = true; }
      S.funde = S.funde.filter(f => !f.weg);
      const g = groesse(z); if (g > z.groesse) { z.groesse = g; if (ab(z) <= GLUT.umkreis) ev.push({ a: 'glutstein', x: z.x, y: z.y, groesse: g }); }
    }
    if (!z) return; const x = z.x - S.x, y = z.y - S.y;
    z.fort = x >= bild.l && x <= bild.r && y >= bild.o && y <= bild.u ? 0 : (z.fort || 0) + 1;
    if (ab(z) <= GLUT.fern && z.fort < GLUT.geduld) return;
    const ort = steinplatz(S, bild); if (!ort) return;   // gerade kein Platz, er kommt einen Schritt später
    z.x = z.ax = ort[0]; z.y = z.ay = ort[1]; z.fort = 0; ev.push({ a: 'glutstein', x: z.x, y: z.y, groesse: z.groesse });
  }

  // Gold, wie es bei der Zauberin ankommt: Schwerere Nächte lohnen mehr
  const lohn = (S, n) => Math.round(n * (1 + S.W.gold) * Heldin.GRADE[S.grad].lohn);
  // Die Glut eines glühenden Anführers geht in einen ihrer Zauber über. Ist keiner mehr so niedrig, heilt sie
  const beute = (S, ev) => { if (G.Karten.gluehbar(S).length) S.beute++; else { heilen(S, S.W.leben); ev.push({ a: 'ansage', text: 'Seine Glut heilt dich ganz' }); } };
  // Was ein Besiegter fallen lässt
  function hinterlassen(S, e, ev) {
    const streu = () => Z.zwischen(S, -26, 26), glut = (x, y, n) => fund(S, 'glut', x, y, n);
    if (e.leer) return;   // aus einem Sarg
    if (e.art === 'sarg') { const n = Math.ceil(bedarf(S.stufe) * S.W.gegner.sarg.glut / Regie.SARG.stuecke); for (let i = 0; i < Regie.SARG.stuecke; i++) glut(e.x + streu() * 1.6, e.y + streu() * 1.6, n); return; }
    if (e.elite) {
      // Der Weg zum Fenster kostet Zeit. Sein Wächter lässt darum mehr Glut zurück
      const m = e.minute === undefined ? minute(S) : e.minute;   // wer eine feste Stärke hat, bringt auch die Glut dieser Stärke
      for (let i = 0; i < (e.waechter ? 10 : 6); i++) glut(e.x + streu(), e.y + streu(), e.waechter ? 6 + Math.floor(m * 3) : 5 + Math.floor(m));
      if (e.waechter) { Regie.fensterFrei(S, e, ev); return; }
      const plaetze = G.Karten.plaetze(S); S.anfuehrer++; if (e.elite === Regie.GLUEHEND.art) beute(S, ev); else truheLegen(S, e); if (G.Karten.plaetze(S) > plaetze) ev.push({ a: 'platz', n: G.Karten.plaetze(S) });
      if (Z.chance(S, 0.5)) fund(S, 'trank', e.x + streu(), e.y + streu());
      return;
    }
    glut(e.x, e.y, e.ring === undefined ? S.W.gegner[e.art].glut : RING.glut);
    // Ein Vampir zerfällt in Fledermäuse. Sie stieben auseinander und beißen nicht sofort
    for (let i = 0, n = S.W.gegner[e.art].zerfall || 0; i < n; i++) { const w = Z.zwischen(S, 0, 6.283), f = gegnerNeu(S, 'fledermaus', e.x + Math.cos(w) * 12, e.y + Math.sin(w) * 12); if (f) Object.assign(f, { hieb: 0.6, sx: Math.cos(w) * 30, sy: Math.sin(w) * 30 }); }
    const glueck = 1 + S.W.fund; let r = Z.zahl(S);   // mehr Gold je Fund bringt die Goldene Hand, siehe lohn
    if ((r -= FUNDE.gold * glueck) < 0 || S.besiegt === ERSTES) fund(S, 'gold', e.x + 6, e.y, Z.ganz(S, 3, 6) + Math.floor(minute(S) / 2));
    else if ((r -= FUNDE.trank * glueck) < 0) fund(S, 'trank', e.x - 6, e.y);
    else if (r - FUNDE.sog * glueck < 0) fund(S, 'sog', e.x, e.y);
  }

  const heranziehen = S => { for (const g of S.funde) if ((g.art === 'glut' || g.art === 'gold' || g.art === 'seele') && !g.zu) g.zu = 200; };
  const heilen = (S, n) => { n = Math.max(0, Math.min(n, S.W.leben - S.leben)); S.leben += n; S.tat.geheilt += n; };   // die einzige Quelle für Heilung, sie zählt für eine Tat
  // bild: der freie Teil des Bildes, siehe BILD
  function sammeln(S, ev, bild) {
    roteGlut(S, bild || BILD, ev);
    const W = S.W, weite = sammelweite(S);
    for (const f of S.funde) {
      if (f.weg) continue;
      f.ax = f.x; f.ay = f.y;
      const dx = S.x - f.x, dy = S.y - f.y, d = laenge(dx, dy);
      if (!f.zu && d < weite) f.zu = 120;
      if (!f.zu) continue;
      f.zu += 700 * DT;
      const s = f.zu * DT;
      if (d > s + 10) { f.x += dx / d * s; f.y += dy / d * s; continue; }
      f.weg = true;
      if (f.art === 'glut') { const n = f.n * (1 + W.erfahrung) * (S.segen.fuelle ? 2 : 1); S.erf += n; if (f.rot) S.steine++; Linsen.aufgesammelt(S); ev.push({ a: 'glut', rot: f.rot ? f.groesse : 0, n, x: S.x, y: S.y }); }
      else if (f.art === 'gold') { const n = lohn(S, f.n); S.gold += n; ev.push({ a: 'gold', n, x: S.x, y: S.y }); }
      else if (f.art === 'trank') { const n = W.leben * 0.25; heilen(S, n); ev.push({ a: 'trank', n: Math.round(n), x: S.x, y: S.y }); }
      else if (f.art === 'seele') Linsen.geerntet(S, f, ev);
      else { heranziehen(S); ev.push({ a: 'sog' }); }
    }
    S.funde = S.funde.filter(f => !f.weg);
    for (const o of S.orte) {
      const d = laenge(o.x - S.x, o.y - S.y);
      if (d > VERGESSEN && (o.art === 'schrein' || o.birgt)) o.weg = true;   // ein ganzes Fenster bleibt, bis sie gewählt hat
      if (d > 46 || o.art === 'fenster' || o.art === 'schlaf') continue;
      o.weg = true;
      if (o.art === 'truhe') {
        const l = o.linsen || [], mehr = Z.chance(S, W.doppelt) ? 1 : 0; S.truhen += Math.max(1, l.length) + mehr; if (l.length) S.bewacht.push(...l, ...l.slice(0, mehr));   // der doppelte Fund bringt die erste Linse noch einmal
        const n = lohn(S, Z.ganz(S, ...GOLD.truhe) + GOLD.ruf * Math.max(0, (o.ruf || 1) - 1)); S.gold += n; ev.push({ a: 'truhe', x: o.x, y: o.y, n });
      }
      else { S.segen[o.segen] = SEGENSDAUER + W.segen; ev.push({ a: 'schrein', segen: o.segen, x: o.x, y: o.y }); }
    }
    S.orte = S.orte.filter(o => !o.weg);
  }

  G.Funde = { SAMMELN, SEGEN, SEGENSDAUER, GOLD, FUNDARTEN, GLUT, BILD, STEIN, AUFSTIEG, bedarf, fund, roterStein, liegend, lohn, hinterlassen, heranziehen, heilen, sammeln };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
