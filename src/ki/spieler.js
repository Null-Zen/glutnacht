// Eine einfache Spielerin für Tests und Balance: weicht aus, sammelt, legt bessere Beute an.
(function (G) {
  'use strict';
  const { Heldin, Beute, Nacht, Zauber, Talente } = G;

  // Bewegung aus Abstoßung (Gegner, Geschosse) und Anziehung (Glut, Beute, Truhen)
  function bewegung(S) {
    let x = 0, y = 0, druck = 0;
    for (const e of S.gegner) {
      const dx = S.x - e.x, dy = S.y - e.y, d = Math.hypot(dx, dy) - e.r;
      const weit = e.art === 'engel' ? 230 : 115;
      if (d > weit) continue;
      const k = (weit - d) / weit, s = k * k * (e.elite || e.art === 'engel' ? 4 : 1);
      x += dx / (d + e.r) * s; y += dy / (d + e.r) * s; druck += s;
    }
    for (const p of S.feind) {
      const dx = S.x - p.x, dy = S.y - p.y, d = Math.hypot(dx, dy);
      if (d > 110 || dx * p.vx + dy * p.vy < 0) continue;
      // seitlich aus der Flugbahn
      const v = Math.hypot(p.vx, p.vy), seite = (dx * -p.vy + dy * p.vx) >= 0 ? 1 : -1;
      x += -p.vy / v * seite * 1.2; y += p.vx / v * seite * 1.2;
    }
    let ziel = null, best = 1e9;
    for (const f of S.funde) {
      if (f.art === 'splitter') { const d = Math.hypot(f.x - S.x, f.y - S.y) / 6; if (d < best) { best = d; ziel = f; } continue; }
      const d = Math.hypot(f.x - S.x, f.y - S.y) / (f.art === 'ding' ? 4 : f.art === 'trank' ? (S.leben < S.W.leben * 0.6 ? 6 : 0.5) : 1 + f.n * 0.05);
      if (d < best) { best = d; ziel = f; }
    }
    for (const o of S.orte) { const d = Math.hypot(o.x - S.x, o.y - S.y) / 5; if (d < best) { best = d; ziel = o; } }
    if (ziel) {
      const dx = ziel.x - S.x, dy = ziel.y - S.y, d = Math.hypot(dx, dy) || 1, k = druck > 1.6 ? 0.25 : 0.9;
      x += dx / d * k; y += dy / d * k;
    }
    const l = Math.hypot(x, y);
    return l < 0.05 ? { x: 0, y: 0 } : { x: x / l, y: y / l };
  }

  // Bevorzugt den Ast mit den meisten Rängen, weckt sofort und nimmt jedes vierte Mal ein Talent.
  // Splitter entwickeln den stärksten Zauber, die Wege wechseln je Nacht
  function karte(stand) {
    const S = stand.nacht, r = Nacht.gesamtraenge(stand), ast = { glut: 0, frost: 0, sturm: 0 };
    for (const id in r) ast[Zauber.ZAUBER[id].ast] += r[id];
    let best = 0, bw = -1;
    S.wahl.forEach((id, i) => {
      if (id[0] === '+' || Zauber.WEGE[id]) { const von = id[0] === '+' ? id.slice(1) : Zauber.WEGE[id].von, w = S.W.raenge[von] + (i === stand.profil.bilanz.naechte % S.wahl.length ? 0.5 : 0); if (w > bw) { bw = w; best = i; } return; }
      const z = Zauber.ZAUBER[id];
      const w = z ? ast[z.ast] + (r[id] ? 2 : 0) + (Nacht.schlaeft(stand, id) ? 12 : 0) : Talente.TALENTE[id] ? (S.stufe % 4 === 0 ? 99 : 1) : 0;
      if (w > bw) { bw = w; best = i; }
    });
    return best;
  }

  // Zwischen den Nächten: Punkte verteilen, Besseres anlegen, Überflüssiges verkaufen, wagen
  function lager(stand, ast) {
    const P = stand.profil;
    ruesten(stand);
    const reihen = Zauber.LISTE.filter(id => Zauber.ZAUBER[id].ast === ast);
    while (P.punkte > 0) {
      // Erst fünf Ränge im ersten Zauber, dann beide gleich hoch, dann die übrigen
      const frei = l => l.filter(id => Heldin.lernbar(id, P.raenge)).sort((a, b) => (P.raenge[a] || 0) - (P.raenge[b] || 0))[0];
      const id = (P.raenge[reihen[0]] || 0) < 5 ? reihen[0] : frei(reihen) || frei(Zauber.LISTE);
      if (!id || !Heldin.lernen(P, id)) break;
    }
    for (const d of P.rucksack.slice()) Heldin.verkaufen(P, d.nr);
    // Erst Zauber ohne offenen Weg, dann der eigene Ast
    const wegwert = w => (Zauber.WEGE[w].ast === ast ? 1 : 0) + (Zauber.ZAUBER[Zauber.WEGE[w].von].wege.some(x => Heldin.wegOffen(P, x)) ? 0 : 2);
    // Talente und Wege, Wege dürfen etwas teurer sein. Was übrig bleibt, bekommt die Händlerin für ihre Ware
    for (;;) {
      const id = Talente.LISTE.filter(t => Heldin.talentPreis(P, t)).sort((a, b) => Heldin.talentPreis(P, a) - Heldin.talentPreis(P, b))[0];
      const weg = Zauber.WEGLISTE.filter(w => !Heldin.wegOffen(P, w)).sort((a, b) => wegwert(b) - wegwert(a))[0];
      if (weg && (!id || Heldin.wegPreis(P) <= 3 * Heldin.talentPreis(P, id)) && Heldin.wegKaufen(P, weg)) continue;
      if (!id || !Heldin.talentKaufen(P, id)) break;
    }
    for (let i = 0; P.ware > 0 && i < 20; i++) {
      const arten = Object.keys(Beute.ARTEN), art = arten[(P.naechste + i) % arten.length];
      if (P.gold < Heldin.wagnisPreis(P, art)) break;
      if (Heldin.wagen(P, art)) ruesten(stand);
    }
  }
  function ruesten(stand) {
    const P = stand.profil;
    for (const d of P.rucksack.slice()) {
      const platz = Heldin.platzFuer(P, d), alt = P.angelegt[platz];
      if (!alt || Beute.macht(d) > Beute.macht(alt)) Heldin.anlegen(P, d.nr, platz);
    }
    if (stand.nacht) Nacht.werteNeu(stand);
  }

  // Spielt eine ganze Nacht. bei(stand) wird nach jedem Schritt aufgerufen.
  function nacht(stand, seed, bei) {
    Nacht.neu(stand, seed);
    const S = stand.nacht;
    for (let i = 0; i < 30 * 60 * 25 && S.phase !== 'ende'; i++) {
      if (S.phase === 'karten') { Nacht.waehlen(stand, karte(stand)); continue; }
      const ev = Nacht.schritt(stand, bewegung(S));
      if (ev.some(e => e.a === 'ding')) ruesten(stand);
      if (bei) bei(stand, ev);
    }
    return S;
  }

  G.KI = G.KI || {};
  G.KI.spieler = { bewegung, karte, lager, ruesten, nacht };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
