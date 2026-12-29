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
  const GOLD = { truhe: [30, 50], gabe: 60, sieg: 200, entdeckt: 50 };
  const FUNDARTEN = ['glut', 'gold', 'trank', 'sog'];
  const FUNDE = { gold: 0.0125, trank: 0.0055, sog: 0.001 };   // Chance je besiegtem Gegner
  const ERSTES = 40;         // der wievielte Gegner sicher Gold fallen lässt, damit keine Nacht leer ausgeht
  // So viel Glut braucht der nächste Aufstieg. Die Zauber gehen bis Stufe 10, darum sind es 28 % weniger als zu der Zeit, als sie bis 8 gingen
  const bedarf = stufe => Math.round((5 + 6 * (stufe - 1) + 1.3 * (stufe - 1) * (stufe - 1)) * 0.72);

  // ---------- Glut ----------
  // Glut bleibt liegen, wo ein Gegner fiel, und verfällt nie. In der ganzen Nacht liegen höchstens so viele gewöhnliche Stücke zugleich, auch die außerhalb
  // des Bildes zählen. Was darüber hinausgeht, sammelt ein roter Stein, ohne Obergrenze. Wer sammelt, hält also Plätze frei, und wer ausweicht, holt es später.
  // hoechst: gewöhnliche Stücke, umkreis: so nah an ihr nimmt ein Stein den Überschuss auf, fern: weiter weg kehrt er zu ihr zurück, und Glut macht dort Platz, pause: Schritte zwischen
  // zwei Rückkehren, mindest: kleinster Bezug für seine drei Größen
  const GLUT = { hoechst: 300, umkreis: 620, fern: 1800, pause: 2 * SCHRITTE, mindest: 18 };
  // Der freie Teil des Bildes in Welteinheiten, von der Zauberin aus gemessen. Die Oberfläche gibt ihn schritt() mit, denn nur sie kennt Bildschirm und Anzeigen.
  // Ohne sie gilt das iPhone 13 Pro Max. meiden: Orte, an denen gerade etwas anderes liegt, etwa der Finger
  const BILD = { l: -325, r: 325, o: -530, u: 590, meiden: [] };
  const STEIN = { halb: 40, oben: 74, unten: 34 };   // so viel Platz braucht der größte Stein samt Zahl darüber
  const steine = S => S.funde.filter(f => f.rot && !f.zu), liegend = S => { let n = 0; for (const f of S.funde) if (f.art === 'glut' && !f.rot && !f.zu) n++; return n; };
  function fund(S, art, x, y, n) {
    if (art === 'glut' && liegend(S) >= GLUT.hoechst) { const U = S.ueber; if (!U.n) { U.x = x; U.y = y; } U.n += n; return null; }   // noch im selben Schritt gebündelt
    const f = { art, x, y, ax: x, ay: y, zu: 0, n: n || 0 }; S.funde.push(f); return f;
  }
  const groesse = f => f.n >= f.bezug ? 3 : f.n >= f.bezug / 2 ? 2 : 1;
  // Wo ein Stein erscheint: ganz im freien Bild, am liebsten seitlich im äußeren Drittel und in der Richtung (rx, ry). Nie in ihrer Reichweite, auf ihrem Weg
  // oder auf etwas anderem. null: gerade nirgends. eigen: der Stein selbst, wenn er zurückkehrt
  function steinplatz(S, bild, rx, ry, eigen) {
    const l = bild.l + STEIN.halb, r = bild.r - STEIN.halb, o = bild.o + STEIN.oben, u = bild.u - STEIN.unten, frei = sammelweite(S) + STEIN.halb, wohin = laenge(rx, ry) || 1; let best = null, bw = 1e9;
    const nah = (x, y, l, d) => l.some(q => laenge(q.x - x, q.y - y) < d), andere = steine(S).filter(f => f !== eigen);
    for (let i = 0; i <= 8; i++) for (let k = 0; k <= 16; k++) {
      const x = l + (r - l) * i / 8, y = o + (u - o) * k / 16, d = laenge(x, y), voraus = x * S.lx + y * S.ly, wx = S.x + x, wy = S.y + y;
      if (d <= frei || d > GLUT.umkreis || (voraus > 0 && Math.abs(x * S.ly - y * S.lx) < frei)) continue;
      if (nah(wx, wy, andere, 110) || S.orte.some(q => laenge(q.x - wx, (q.art === 'fenster' ? q.y - 60 : q.y) - wy) < (q.art === 'fenster' ? 150 : 95)) || bild.meiden.some(q => laenge(q.x - x, q.y - y) < q.r + STEIN.halb)) continue;
      const seite = x >= bild.r * 2 / 3 || x <= bild.l * 2 / 3, wert = (seite ? 0 : 10) + Math.acos(Math.max(-1, Math.min(1, (x * rx + y * ry) / (d * wohin))));
      if (wert < bw - 1e-9) { bw = wert; best = [wx, wy]; }
    }
    return best;
  }
  // Sind alle Plätze belegt, zählt auch das zum Überschuss, was weit hinter ihr liegt. Sonst hielte alte Glut, die niemand mehr holt, die Plätze besetzt
  function einholen(S) {
    if (liegend(S) < GLUT.hoechst) return;
    const U = S.ueber; S.funde = S.funde.filter(f => {
      if (f.art !== 'glut' || f.rot || f.zu || laenge(f.x - S.x, f.y - S.y) <= GLUT.fern) return true;
      if (!U.n) { U.x = f.x; U.y = f.y; } U.n += f.n; return false;
    });
  }
  // Alles, was in diesem Schritt über die Plätze hinausging, fließt als eine Summe in den nächsten Stein. Der Abstand zählt von ihr aus, bei gleichem gilt der ältere
  function buendeln(S, bild, ev) {
    const U = S.ueber; if (!U.n) return;
    let z = null, best = GLUT.umkreis; for (const f of steine(S)) { const d = laenge(f.x - S.x, f.y - S.y); if (d < best || (!z && d === best)) { best = d; z = f; } }
    if (!z) {
      const ort = steinplatz(S, bild, U.x - S.x, U.y - S.y); if (!ort) return;   // der Überschuss wartet bis zum nächsten Schritt
      z = { art: 'glut', x: ort[0], y: ort[1], ax: ort[0], ay: ort[1], zu: 0, n: U.n, rot: true, groesse: 1, bezug: Math.max(GLUT.mindest, bedarf(S.stufe)) };
      z.groesse = groesse(z); S.funde.push(z); ev.push({ a: 'glutstein', x: z.x, y: z.y, neu: true, groesse: z.groesse });
    } else { z.n += U.n; const g = groesse(z); if (g > z.groesse) { z.groesse = g; ev.push({ a: 'glutstein', x: z.x, y: z.y, groesse: g }); } }
    S.ueber = { n: 0, x: 0, y: 0 };
  }
  // Der fernste zurückgelassene Stein kehrt zu ihr zurück, einer nach dem anderen. Findet er keinen Platz, bleibt er liegen, wo er ist
  function zurueckkehren(S, bild, ev) {
    if (S.zeit < S.heim) return; let z = null, best = GLUT.fern; for (const f of steine(S)) { const d = laenge(f.x - S.x, f.y - S.y); if (d > best) { best = d; z = f; } }
    const ort = z && steinplatz(S, bild, S.lx, S.ly, z); if (!ort) return;
    z.x = z.ax = ort[0]; z.y = z.ay = ort[1]; S.heim = S.zeit + GLUT.pause; ev.push({ a: 'glutstein', x: z.x, y: z.y, groesse: z.groesse });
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
  // bild: der freie Teil des Bildes, siehe BILD
  function sammeln(S, ev, bild) {
    einholen(S); buendeln(S, bild || BILD, ev); zurueckkehren(S, bild || BILD, ev);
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

  G.Funde = { SAMMELN, SEGEN, SEGENSDAUER, GOLD, FUNDARTEN, GLUT, BILD, STEIN, bedarf, fund, steine, liegend, lohn, hinterlassen, heranziehen, heilen, sammeln };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
