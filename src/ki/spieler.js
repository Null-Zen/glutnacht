// Eine einfache Spielerin für Tests und Balance: weicht aus, sammelt, wählt Karten und kauft Talente.
(function (G) {
  'use strict';
  const { Heldin, Nacht, Talente, Fortschritt, Regie } = G, { laenge } = G.Feld, springt = e => Regie.SPRINGER.includes(e.art);

  const sucht = { fenster: true };   // zum Messen abschaltbar

  // Bewegung aus Abstoßung (Gegner, Geschosse) und Anziehung (Glut, Funde, Truhen)
  function bewegung(S) {
    let x = 0, y = 0, druck = 0;
    for (const e of S.gegner) {
      if (e.art === 'sarg') continue;   // er tut nichts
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
    for (const e of S.gegner) if ((e.z === 2 && (springt(e) || e.art === 'engel')) || (e.z === 1 && springt(e))) ausweichen(e.x, e.y, Math.cos(e.w), Math.sin(e.w), e.art === 'engel' ? 330 : 190, 2);
    let ziel = null, best = 1e9;
    const ring = S.regie.ring;   // eingekreist holt sie nur, was drinnen liegt
    const naeher = (o, wert) => { if (ring && Regie.imRing(ring, o.x, o.y) > ring.r - (ring.wand ? 150 : 70)) return; if (wert < best) { best = wert; ziel = o; } };
    for (const f of S.funde) naeher(f, laenge(f.x - S.x, f.y - S.y) / (f.art === 'trank' ? (S.leben < S.W.leben * 0.6 ? 6 : 0.5) : 1 + f.n * 0.05));
    for (const o of S.orte) {
      const d = laenge(o.x - S.x, o.y - S.y);
      if (o.art === 'schlaf') {   // wen sie nicht will, um den macht sie einen Bogen
        if (holt(S, o)) naeher(o, 50 + d / 1e4); else if (d < Regie.SCHLAF.weck + 110) { const k = 1.5 * (1 - (d - Regie.SCHLAF.weck) / 110); x -= (o.x - S.x) / d * k; y -= (o.y - S.y) / d * k; }
      }
      else if (o.art !== 'fenster') naeher(o, d / (o.art === 'truhe' ? 6 : 5));
      // Zerbrochene Fenster: hinlaufen, solange es ihr gut geht und nichts Besseres nahe liegt. Der Wächter kommt dann von selbst
      else if (sucht.fenster && !o.ganz && !o.waechter && !S.endgegner && S.leben > S.W.leben * 0.4) naeher(o, 60 + d / 1e4);
    }
    // Zum Sarg läuft sie hin, solange es ihr gut geht, und bleibt dicht bei ihm
    const s = S.leben > S.W.leben * 0.4 && S.gegner.find(e => e.art === 'sarg'); if (s && laenge(s.x - S.x, s.y - S.y) > 110) naeher(s, 40);
    if (ziel) {
      const dx = ziel.x - S.x, dy = ziel.y - S.y, d = laenge(dx, dy) || 1, k = druck > 1.6 ? 0.25 : 0.9;
      x += dx / d * k; y += dy / d * k;
    }
    // Der Klingensturm fliegt, wohin sie läuft: Ist es ruhig genug, dreht sie sich immer wieder kurz zum Stärksten und bleibt so stehen
    const uhr = S.zeit % 60; if (uhr < 24 && druck < 0.6 && Object.values(S.W.zauber).some(w => w.form === 'klingensturm')) { const m = G.Feld.zuSehen(S, 420).reduce((a, e) => !a || e.leben > a.leben ? e : a, null); if (m) { const d = laenge(m.x - S.x, m.y - S.y) || 1; return uhr < 8 ? { x: (m.x - S.x) / d, y: (m.y - S.y) / d } : { x: 0, y: 0 }; } }
    const l = laenge(x, y);
    return l < 0.05 ? { x: 0, y: 0 } : { x: x / l, y: y / l };
  }

  // Am Fenster entwickelt sie den Zauber mit dem höchsten Rang, in Truhen setzt sie zuerst dem eine Linse ein, der am weitesten ist und noch keine hat. Beim Aufstieg weckt sie früh und stärkt sonst am liebsten den Zauber, der schon weit ist. Was glüht, zählt drei Stufen mehr. Bei Gleichstand wechselt sie je Nacht
  function karte(stand) {
    const S = stand.nacht, glatt = stand.profil.bilanz.naechte % S.wahl.length;
    let best = 0, bw = -1;
    S.wahl.forEach((id, i) => {
      const k = Nacht.karteLesen(id), r = S.raenge[k.von] || 0;
      const w = { evo: 90 + r, linse: (S.linse[k.von] ? 5 : 40) + r, rang: (r ? 10 + r : 14) + (Nacht.glueht(S, id) ? 3 : 0), gabe: 0 }[k.art] + (i === glatt ? 0.5 : 0);
      if (w > bw) { bw = w; best = i; }
    });
    return best;
  }

  // Wohin? Zu einem schlafenden Anführer geht sie, wenn es ihr gut geht, gerade keiner wach ist und er nicht stärker ist, als die Nacht es schon ist
  const frisch = S => S.leben > S.W.leben * 0.6 && !S.gegner.some(e => e.elite) && !S.endgegner && !S.regie.ring;
  function holt(S, o) { return frisch(S) && Regie.SCHLAF.staerken[o.stark].minute <= Regie.minute(S) + mut.vor; }
  // Wie viel wagt sie? Sie ruft den nächsten Anführer nach demselben Maß. mut.vor: so viele Minuten darf er ihr voraus sein
  const mut = { vor: 0 };
  const ruft = S => Regie.rufbar(S) && frisch(S) && Regie.rufstaerke(S.rufe).minute <= Regie.minute(S) + mut.vor;

  // Hält sie eine Evolution in der Hand, zündet sie, wenn es eng wird, oder sobald die nächste verdient ist
  function zuendet(S) {
    if (!S.hand.length) return ''; const eng = S.leben < S.W.leben * 0.5 || S.gegner.filter(e => laenge(e.x - S.x, e.y - S.y) < 130).length >= 14;
    return eng || S.hand.length > 1 ? S.hand[0] : '';
  }

  // Zwischen den Nächten: Startzauber festlegen und Talente kaufen, das billigste zuerst
  function lager(stand, beginn) {
    const P = stand.profil;
    P.beginn = beginn || P.beginn;
    for (;;) {
      const id = Fortschritt.offen(P, 'talent').filter(t => t !== 'mischen' && t !== 'fluch' && Heldin.talentPreis(P, t))   // sie mischt nie neu und will es nicht schwerer
        .sort((a, b) => Heldin.talentPreis(P, a) - Heldin.talentPreis(P, b))[0];
      if (!id || !Heldin.talentKaufen(P, id)) break;
    }
  }

  // Eine Hand wie die eines Menschen: Sie entscheidet nur alle so viele Schritte neu, setzt es erst beim nächsten Mal um und zielt ungenau.
  // geuebt: 0,2 Sekunden. gewohnt: 0,33 Sekunden, so lang wie die 19 Nächte, die der Nutzer bis Fassung 1.0.84 gesendet hat (Mittel 6,5 Minuten, nachgespielt 5,9)
  const TAKT = { geuebt: 6, gewohnt: 10 };
  function hand(art, seed) {
    const wuerfel = { zufall: seed }; let i = 0, jetzt = { x: 0, y: 0 }, gleich = jetzt;
    return S => {
      if (i++ % TAKT[art] === 0) { jetzt = gleich; const b = bewegung(S), w = Math.atan2(b.y, b.x) + (G.Zufall.zahl(wuerfel) - 0.5) * 0.8; gleich = b.x || b.y ? { x: Math.cos(w), y: Math.sin(w) } : b; }
      return jetzt;
    };
  }

  // Spielt eine ganze Nacht. bei(stand) wird nach jedem Schritt aufgerufen. weg: wohin sie läuft, sonst fehlerfrei und ohne Verzögerung
  function nacht(stand, seed, bei, weg = bewegung) {
    Nacht.neu(stand, seed);
    const S = stand.nacht;
    for (let i = 0; i < 30 * 60 * 25 && S.phase !== 'ende'; i++) {
      if (S.phase === 'karten') { Nacht.waehlen(stand, karte(stand)); continue; }
      const ev = Nacht.schritt(stand, Object.assign({ zuenden: zuendet(S), rufen: ruft(S) }, weg(S)));
      if (bei) bei(stand, ev);
    }
    if (S.phase !== 'ende') Nacht.aufgeben(stand);   // nach 25 Minuten ohne Entscheidung gegen den Endgegner lässt sie es
    return S;
  }

  G.KI = G.KI || {};
  G.KI.spieler = { sucht, mut, hand, bewegung, karte, zuendet, ruft, lager, nacht };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
