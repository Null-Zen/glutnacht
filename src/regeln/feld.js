// Das Spielfeld für alle, die darauf wirken: wer steht wo, wer wird getroffen, was richtet ein Treffer an.
(function (G) {
  'use strict';
  const Z = G.Zufall;
  const DT = 1 / 30;
  const laenge = (x, y) => Math.sqrt(x * x + y * y);   // viel schneller als Math.hypot
  // SICHT: halbe Breite und Höhe des sichtbaren Feldes. BREITE: so viele Welteinheiten zeigt der Bildschirm nebeneinander
  const BREITE = 690, SICHT_X = 352, SICHT_Y = 705;
  const VOLLTREFFER = 2, WEIHE = 0.7, LANGSAM = 0.55;      // Faktoren: Schaden, wie hart Geweihte zuschlagen, Tempo Ausgekühlter
  const SPRUNG = { weite: 130, starr: 0.2, hoechst: 8 };   // Violett im Prisma: so weit springt der Funke, höchstens so viele je Zeitschritt
  const BRAND = { takt: 15, teil: 0.45, weite: 80, nachbarn: 2 };   // alle 15 Schritte verbrennt knapp die Hälfte des Rests, beim Tod springt er auf Nachbarn über

  // ---------- Raster für schnelle Nachbarsuche (abgeleitet, wird nie gespeichert) ----------
  const ZELLE = 48, FACH = 4096;
  const kopf = new Int32Array(FACH), weiter = new Int32Array(1024), zx = new Int32Array(1024), zy = new Int32Array(1024);
  let liste = [], spruenge = 0;
  const fach = (cx, cy) => ((cx * 73856093) ^ (cy * 19349663)) & (FACH - 1);
  function rastern(S) {
    kopf.fill(-1); liste = S.gegner; spruenge = 0;
    const n = Math.min(S.gegner.length, 1024);
    for (let i = 0; i < n; i++) {
      const e = S.gegner[i], cx = zx[i] = Math.floor(e.x / ZELLE), cy = zy[i] = Math.floor(e.y / ZELLE), h = fach(cx, cy);
      weiter[i] = kopf[h]; kopf[h] = i;
    }
  }
  // Ruft fn für jeden lebenden Gegner auf, dessen Rand den Kreis berührt. fn liefert true zum Abbrechen.
  function imKreis(x, y, r, fn) {
    const R = r + 40, x0 = Math.floor((x - R) / ZELLE), x1 = Math.floor((x + R) / ZELLE), y0 = Math.floor((y - R) / ZELLE), y1 = Math.floor((y + R) / ZELLE);
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
      for (let i = kopf[fach(cx, cy)]; i >= 0; i = weiter[i]) {
        if (zx[i] !== cx || zy[i] !== cy) continue;
        const e = liste[i];
        if (e.leben <= 0) continue;
        const dx = e.x - x, dy = e.y - y, d = r + e.r;
        if (dx * dx + dy * dy <= d * d && fn(e)) return;
      }
    }
  }
  // Schiebt Gegner auseinander, die ineinanderstehen, je Schritt die Hälfte
  // Eine Wolke schiebt alle mit, durch die sie zieht (vom Nutzer, 02.01.2027, wie in Vampire Survivors), nur nicht Anführer, Wächter, Endgegner, Sarg, den stehenden Kreis und Geister.
  // SCHUB: wie viel ihres Tempos sie weitergibt, doppelt, denn jeder ist nur in jedem zweiten Schritt an der Reihe
  const SCHUB = 1.2;
  function auseinander(S, n) {
    for (let i = S.zeit & 1; i < n; i += 2) {
      const e = S.gegner[i];
      if (e.leben <= 0 || fest(e) || e.art === 'gespenst') continue;
      const cx = zx[i], cy = zy[i]; let mit = e.zug === undefined && !e.elite && (e.ring === undefined || !S.regie.ring);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        for (let j = kopf[fach(cx + a, cy + b)]; j >= 0; j = weiter[j]) {
          if (j === i || zx[j] !== cx + a || zy[j] !== cy + b) continue;
          const o = S.gegner[j], dx = e.x - o.x, dy = e.y - o.y, R = (e.r + o.r) * 0.86, q = dx * dx + dy * dy;
          if (q >= R * R || o.leben <= 0) continue;
          if (mit && o.zug !== undefined) { mit = false; const k = o.v * SCHUB * DT; e.x += Math.cos(o.zug) * k; e.y += Math.sin(o.zug) * k; }
          if (o.art === 'gespenst') continue;
          const d = Math.sqrt(q) || 0.01, s = (R - d) * (o.r > e.r ? 0.45 : 0.28);
          e.x += dx / d * s; e.y += (dy || 0.01) / d * s;
        }
      }
    }
  }
  // Der Endgegner und der Sarg lassen sich nicht verschieben, heranziehen oder anlocken
  const fest = e => e.art === 'engel' || e.art === 'sarg';
  const schwer = e => e.art === 'gargoyle' || e.art === 'lavagargoyle' || e.art === 'ritter';   // lässt sich nur wenig stoßen
  const sichtbar = (S, e) => Math.abs(e.x - S.x) < SICHT_X && Math.abs(e.y - S.y) < SICHT_Y;
  // Alle lebenden Gegner im Bild, auf Wunsch nur bis zu einem Abstand
  const zuSehen = (S, weite) => S.gegner.filter(e => e.leben > 0 && sichtbar(S, e) && (!weite || laenge(e.x - S.x, e.y - S.y) < weite));
  // Die n nächsten sichtbaren Gegner
  function naechste(S, n, weite) {
    const l = [];
    for (const e of S.gegner) {
      if (e.leben <= 0 || !sichtbar(S, e)) continue;
      const d = (e.x - S.x) ** 2 + (e.y - S.y) ** 2;
      if (weite && d > weite * weite) continue;
      if (l.length < n || d < l[l.length - 1][0]) {
        let i = l.length; while (i > 0 && l[i - 1][0] > d) i--;
        l.splice(i, 0, [d, e]); if (l.length > n) l.pop();
      }
    }
    return l.map(a => a[1]);
  }
  // Die n Nächsten um einen Punkt, ohne die schon Genannten
  function nachbarn(x, y, weite, n, ohne) {
    const l = [];
    imKreis(x, y, weite, g => { if (!ohne.includes(g.nr)) l.push([(g.x - x) ** 2 + (g.y - y) ** 2, g]); });
    return l.sort((a, b) => a[0] - b[0]).slice(0, n).map(a => a[1]);
  }
  // Die n dichtesten Stellen, mit Abstand zueinander: dort, wo im Umkreis die meisten stehen, bei Gleichstand die nähere. Gibt es weniger als n, beginnt es von vorn
  function gedraenge(S, n, radius, weite) {
    const da = zuSehen(S, weite), l = [], orte = [];
    if (!da.length) return orte;
    for (const e of da) { let k = 0; imKreis(e.x, e.y, radius, () => { k++; }); l.push([k, laenge(e.x - S.x, e.y - S.y), e]); }
    l.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    for (const [, , e] of l) if (orte.length < n && orte.every(o => laenge(o.x - e.x, o.y - e.y) > radius * 0.8)) orte.push(e);
    for (let i = 0; orte.length < n; i++) orte.push(orte[i]);
    return orte;
  }

  // ---------- Treffer ----------
  // Der Endgegner erstarrt nie, er wird nur gebremst. Anführer erstarren kurz
  const bremsen = (e, s) => { e.lang = Math.max(e.lang, e.art === 'engel' ? s * 0.4 : s); };
  const erstarren = (e, s) => { if (e.art === 'engel') bremsen(e, s); else e.starr = Math.max(e.starr, e.elite ? s * 0.35 : s); };
  // Stößt einen Gegner sanft weg, weg von (x, y). Wer schwer ist, bewegt sich kaum
  function stossen(e, x, y, weite) {
    if (fest(e)) return;
    const dx = e.x - x, dy = e.y - y, d = laenge(dx, dy) || 1, k = weite * (e.elite ? 0.25 : schwer(e) ? 0.6 : 1);
    e.sx = dx / d * k; e.sy = dy / d * k;
  }

  // von: Grundzauber, w: Werte des Zaubers. mehr: { mal: Teil des Schadens, farbe: Element für die Anzeige, wirkt: andere Wirkungen, nach: löst nichts weiter aus, x, y: Mitte für den Rückstoß,
  // faden: über einen Lichtfaden mitgefühlt, kein eigener Treffer mehr }
  function treffen(S, e, von, w, ev, mehr) { const m = mehr || {}; schaden(S, e, w.schaden * (m.mal || 1) * G.Linsen.reife(S, von, w), von, ev, m, w); }
  function schaden(S, e, menge, von, ev, m, werte) {
    if (e.leben <= 0) return;
    const L = G.Linsen, farbe = m.farbe || G.Zauber.ZAUBER[von].element; let krit = false;
    if (!m.faden) {
      if (S.segen.wut) menge *= 1.5;
      krit = Z.chance(S, S.W.krit); if (krit) menge *= VOLLTREFFER;
      menge *= L.haerter(S, e, farbe);
    }
    const kommt = Math.min(menge, e.leben); S.schadenNach[von] = (S.schadenNach[von] || 0) + kommt;
    e.leben -= menge; e.wund = 3; if (e.leben <= 0) e.von = von;
    ev.push({ a: 'schaden', x: e.x, y: e.y - e.r, n: Math.max(1, Math.round(menge)), k: krit, farbe, leise: !!m.faden });
    if (e.faden && !m.faden) L.mitfuehlen(S, e, kommt, ev);
    const w = m.wirkt || werte;
    if (w && !m.nach) wirken(S, e, menge, w, von, ev, m);
    L.schwaechen(S, e, von, werte, m);
    if (werte && werte.siegel && !m.nach) L.siegeln(S, e, menge, werte, von, ev);
  }
  // Was ein Treffer außer Schaden anrichtet
  function wirken(S, e, menge, w, von, ev, m) {
    if (w.brand) { e.brand += menge * w.brand; e.brandvon = von; }
    if (w.weihe) e.weihe = Math.max(e.weihe, w.weihe);
    if (w.starr) { erstarren(e, w.starr); if (G.Zauber.ZAUBER[von].element === 'eis') e.kalt = Math.max(e.kalt || 0, e.starr); }   // kalt: so lange sieht er gefroren aus
    if (w.langsam) bremsen(e, w.langsam);
    if (w.frost) e.eis = Math.max(e.eis, w.starr * (e.elite ? 0.35 : 1));   // so lange kann sein Eis bersten
    if (w.stoss) stossen(e, m.x == null ? S.x : m.x, m.y == null ? S.y : m.y, w.stoss);
    if (w.sprung && ++S.violett >= w.sprung && spruenge < SPRUNG.hoechst) {   // S.violett zählt die Treffer seit dem letzten Funken
      S.violett = 0; const z = nachbarn(e.x, e.y, SPRUNG.weite, 1, [e.nr])[0];
      if (z) { spruenge++; ev.push({ a: 'zack', x: e.x, y: e.y, zx: z.x, zy: z.y }); schaden(S, z, menge, von, ev, { nach: true, farbe: 'blitz' }); erstarren(z, SPRUNG.starr); }
    }
  }
  // Was brennt, verliert alle halbe Sekunde einen Teil dessen, was noch in ihm glimmt
  function brennen(S) {
    if (S.zeit % BRAND.takt) return;
    for (const e of S.gegner) if (e.brand > 0 && e.leben > 0) {
      const n = e.brand < 1 ? e.brand : e.brand * BRAND.teil;
      S.schadenNach[e.brandvon] = (S.schadenNach[e.brandvon] || 0) + Math.min(n, e.leben);
      e.leben -= n; e.brand = n === e.brand ? 0 : e.brand - n; if (e.leben <= 0) { e.von = e.brandvon; e.verbrannt = true; }
    }
  }
  // Stirbt ein Brennender, springt der Rest des Feuers auf seine Nachbarn über
  function ueberspringen(S, e) {
    if (!(e.brand > 1)) return;
    const l = nachbarn(e.x, e.y, BRAND.weite, BRAND.nachbarn, [e.nr]);
    for (const g of l) { g.brand += e.brand / l.length; g.brandvon = e.brandvon; }
  }

  G.Feld = { DT, laenge, BREITE, SICHT_X, SICHT_Y, VOLLTREFFER, WEIHE, LANGSAM, rastern, imKreis, auseinander, fest, schwer, sichtbar, zuSehen, naechste, nachbarn, gedraenge, bremsen, erstarren, stossen, treffen, schaden, brennen, ueberspringen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
