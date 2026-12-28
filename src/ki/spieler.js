// Eine einfache Spielerin für Tests und Balance: weicht aus, sammelt, wählt Karten und kauft Talente.
(function (G) {
  'use strict';
  const { Heldin, Nacht, Talente } = G, { laenge } = G.Feld;

  const sucht = { fenster: true };   // zum Messen abschaltbar

  // Bewegung aus Abstoßung (Gegner, Geschosse) und Anziehung (Glut, Funde, Truhen)
  function bewegung(S) {
    let x = 0, y = 0, druck = 0;
    for (const e of S.gegner) {
      const dx = S.x - e.x, dy = S.y - e.y, d = laenge(dx, dy) - e.r;
      const weit = e.art === 'engel' ? 230 : 115;
      if (d > weit) continue;
      const k = (weit - d) / weit, s = k * k * (e.elite || e.art === 'engel' ? 4 : 1);
      x += dx / (d + e.r) * s; y += dy / (d + e.r) * s; druck += s;
    }
    // Dornen, Sprüngen und Anstürmen geht sie seitlich aus der Bahn
    const ausweichen = (px, py, vx, vy, weit, k) => {
      const dx = S.x - px, dy = S.y - py, v = laenge(vx, vy) || 1;
      if (laenge(dx, dy) > weit || dx * vx + dy * vy < 0) return;
      const seite = (dx * -vy + dy * vx) >= 0 ? 1 : -1;
      x += -vy / v * seite * k; y += vx / v * seite * k;
    };
    for (const p of S.feind) ausweichen(p.x, p.y, p.vx, p.vy, 110, 1.2);
    for (const e of S.gegner) if (e.z === 2 && (e.art === 'vampir' || e.art === 'engel')) ausweichen(e.x, e.y, Math.cos(e.w), Math.sin(e.w), e.art === 'engel' ? 330 : 190, 2);
    let ziel = null, best = 1e9;
    const ring = S.regie.ring;   // eingekreist holt sie nur, was drinnen liegt
    const naeher = (o, wert) => { if (ring && laenge(o.x - ring.x, o.y - ring.y) > ring.r - 70) return; if (wert < best) { best = wert; ziel = o; } };
    for (const f of S.funde) naeher(f, laenge(f.x - S.x, f.y - S.y) / (f.art === 'trank' ? (S.leben < S.W.leben * 0.6 ? 6 : 0.5) : 1 + f.n * 0.05));
    for (const o of S.orte) {
      const d = laenge(o.x - S.x, o.y - S.y);
      if (o.art !== 'fenster') naeher(o, d / (o.art === 'truhe' ? 6 : 5));
      // Zerbrochene Fenster: hinlaufen, solange es ihr gut geht und nichts Besseres nahe liegt. Der Wächter kommt dann von selbst
      else if (sucht.fenster && !o.ganz && !o.waechter && Nacht.fensterOffen(S) && !S.endgegner && S.leben > S.W.leben * 0.4) naeher(o, 60 + d / 1e4);
    }
    if (S.leben < S.W.leben) for (const p of S.wirkungen) if (p.art === 'ruhe' && (p.an || S.leben < S.W.leben * 0.8)) { const d = laenge(p.x - S.x, p.y - S.y); if (d < p.r * 0.6) { ziel = null; best = -1; } else naeher(p, d / 8); }   // verletzt geht sie in den Heilkreis und bleibt
    if (ziel) {
      const dx = ziel.x - S.x, dy = ziel.y - S.y, d = laenge(dx, dy) || 1, k = druck > 1.6 ? 0.25 : 0.9;
      x += dx / d * k; y += dy / d * k;
    }
    const l = laenge(x, y);
    return l < 0.05 ? { x: 0, y: 0 } : { x: x / l, y: y / l };
  }

  // Am Fenster entwickelt sie den Zauber mit dem höchsten Rang, in Truhen füllt sie zuerst leere Plätze. Beim Aufstieg weckt sie früh und stärkt sonst am liebsten den Zauber, der schon weit ist. Bei Gleichstand wechselt sie je Nacht
  function karte(stand) {
    const S = stand.nacht, glatt = stand.profil.bilanz.naechte % S.wahl.length;
    let best = 0, bw = -1;
    S.wahl.forEach((id, i) => {
      const k = Nacht.karteLesen(id), r = S.raenge[k.von] || 0;
      const w = { evo: 90 + r, linse: (S.linse[k.von] ? 5 : 40) + r, rang: r ? 10 + r : 14, gabe: 0 }[k.art] + (i === glatt ? 0.5 : 0);
      if (w > bw) { bw = w; best = i; }
    });
    return best;
  }

  // Zwischen den Nächten: Startzauber festlegen und Talente kaufen, das billigste zuerst
  function lager(stand, beginn) {
    const P = stand.profil;
    P.beginn = beginn || P.beginn;
    for (;;) {
      const id = Talente.LISTE.filter(t => t !== 'mischen' && t !== 'fluch' && Heldin.talentPreis(P, t))   // sie mischt nie neu und will es nicht schwerer
        .sort((a, b) => Heldin.talentPreis(P, a) - Heldin.talentPreis(P, b))[0];
      if (!id || !Heldin.talentKaufen(P, id)) break;
    }
  }

  // Spielt eine ganze Nacht. bei(stand) wird nach jedem Schritt aufgerufen.
  function nacht(stand, seed, bei) {
    Nacht.neu(stand, seed);
    const S = stand.nacht;
    for (let i = 0; i < 30 * 60 * 25 && S.phase !== 'ende'; i++) {
      if (S.phase === 'karten') { Nacht.waehlen(stand, karte(stand)); continue; }
      const ev = Nacht.schritt(stand, bewegung(S));
      if (bei) bei(stand, ev);
    }
    return S;
  }

  G.KI = G.KI || {};
  G.KI.spieler = { sucht, bewegung, karte, lager, nacht };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
