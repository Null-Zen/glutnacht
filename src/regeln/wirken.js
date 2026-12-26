// Was die Zauber tun. EINSATZ: ein Zauber wird gewirkt und setzt Wirkungen ins Feld. LAUF: was eine Wirkung je Zeitschritt tut.
// Alle Wirkungen stehen in S.wirkungen: { art, id: Grundzauber, x, y, rest: Sekunden, warte: Sekunden bis zum Beginn … }.
// Schaden und Umkreis lesen sie immer frisch aus S.W.zauber[id], ein neuer Rang gilt also sofort.
(function (G) {
  'use strict';
  const Z = G.Zufall, F = G.Feld, { DT, laenge, imKreis, naechste, nachbarn, gedraenge, zuSehen, treffen, bremsen } = F;
  const KREIS = Math.PI * 2, STRAHL = 430, BRUCH = 300;   // Länge von Strahlen und gebrochenen Strahlen
  const PULS = 5, WEHR = 78, KLINGE = 27;                 // Strahlen und Klingen treffen alle 5 Schritte. WEHR: so weit friert der Eispanzer, KLINGE: halbe Länge der kreisenden Schwerter

  const dazu = (S, art, id, mehr) => {
    const p = Object.assign({ art, id, x: S.x, y: S.y, ax: 0, ay: 0, t: 0, rest: 1, warte: 0 }, mehr);
    p.ax = p.x; p.ay = p.y; S.wirkungen.push(p);
    return p;
  };
  const zu = (S, o) => Math.atan2(o.y - S.y, o.x - S.x);
  const drehen = (von, nach) => { let d = (nach - von) % KREIS; if (d > Math.PI) d -= KREIS; if (d < -Math.PI) d += KREIS; return d; };
  // mal: Teil des Zauberschadens, kalt: Eis statt Feuer
  const feldLegen = (S, id, x, y, r, dauer, mal, kalt) => dazu(S, 'feld', id, { x, y, r, rest: dauer, dauer, mal, kalt: !!kalt });

  // Was sich bewegt, zieht eine Spur aus Feldern hinter sich her. Steht es fast, kommt keines dazu
  function spur(S, p, r, dauer, mal, kalt) {
    if (p.sx != null && laenge(p.x - p.sx, p.y - p.sy) < r * 0.9) return;
    p.sx = p.x; p.sy = p.y; feldLegen(S, p.id, p.x, p.y, r, dauer, mal, kalt);
  }

  const EINSATZ = {
    // ---------- Feuer ----------
    feuerball(S, w, id, ev) {
      const orte = gedraenge(S, w.anzahl, w.radius, 340); if (!orte.length) return false;
      orte.forEach((e, i) => { const n = Math.max(0.1, laenge(e.x - S.x, e.y - S.y) / 400); dazu(S, 'ball', id, { zx: e.x, zy: e.y, rest: n, dauer: n, warte: i * 0.1 }); });
      ev.push({ a: 'wurf', element: 'feuer' });
      return true;
    },
    sternenfall(S, w, id) {
      const da = zuSehen(S, 560); if (!da.length) return false;
      const n = w.krater ? 0.9 : 0.5, orte = w.krater ? gedraenge(S, w.anzahl, w.radius, 420) : [];
      for (let i = 0; i < w.anzahl; i++) { const e = orte[i] || Z.waehle(S, da), s = w.krater ? 0 : 38; dazu(S, 'stern', id, { x: e.x + Z.zwischen(S, -s, s), y: e.y + Z.zwischen(S, -s, s), rest: n, dauer: n, warte: i * 0.09 }); }
      return true;
    },
    feuerwalze(S, w, id, ev) {
      const orte = gedraenge(S, w.anzahl, 110, 430); if (!orte.length) return false;
      orte.forEach((e, i) => { const r = zu(S, e); dazu(S, 'walze', id, { vx: Math.cos(r) * 145, vy: Math.sin(r) * 145, rest: w.dauer, warte: i * 0.15, t: 0.2 }); });
      ev.push({ a: 'wurf', element: 'feuer' });
      return true;
    },
    // ---------- Eis ----------
    frostwelle(S, w, id, ev) {
      if (!naechste(S, 1, w.radius + 10).length) return false;
      for (let i = 0; i < w.anzahl; i++) welle(S, id, i * 0.35);
      ev.push({ a: 'welle' });
      return true;
    },
    scherbenfrost: (S, w, id, ev) => EINSATZ.frostwelle(S, w, id, ev),
    // ---------- Blitz ----------
    kettenblitz(S, w, id, ev) {
      const nah = naechste(S, 4 + w.anzahl, 340); if (!nah.length) return false;
      for (let i = 0; i < w.anzahl; i++) {
        let e = Z.waehle(S, nah); const weg = [[S.x, S.y - 10]], traf = [];
        for (let k = 0; k <= w.spruenge && e; k++) { weg.push([e.x, e.y]); traf.push(e.nr); treffen(S, e, id, ev); e = nachbarn(e.x, e.y, w.radius, 1, traf)[0]; }
        ev.push({ a: 'kette', weg });
      }
      return true;
    },
    donnerkeil(S, w, id) {
      const l = zuSehen(S, 620).sort((a, b) => b.leben - a.leben).slice(0, w.anzahl); if (!l.length) return false;
      for (let i = 0; i < w.anzahl; i++) dazu(S, 'keil', id, { nr: l[i % l.length].nr, warte: i * 0.13 });
      return true;
    },
    gewitterwolke(S, w, id) {
      if (w.form === 'polarlicht') { if (!naechste(S, 1, w.radius).length) return false; dazu(S, 'polar', id, { rest: w.dauer, dauer: w.dauer, t: 0.4 }); return true; }
      const orte = gedraenge(S, w.anzahl, w.radius, 340); if (!orte.length) return false;
      for (const e of orte) dazu(S, 'wolke', id, { x: e.x, y: e.y, rest: w.dauer, dauer: w.dauer });
      return true;
    },
    // ---------- Weihwasser ----------
    weihwasser(S, w, id, ev) {
      const orte = gedraenge(S, w.anzahl, w.radius, 330), ziele = []; if (!orte.length) return false;
      const heim = o => Math.atan2(S.y - o[1], S.x - o[0]);
      orte.forEach((e, i) => {   // ins Gedränge, knapp vor die Füße, damit sie hineinlaufen
        const d = laenge(e.x - S.x, e.y - S.y) || 1, k = Math.max(0, d - 26) / d; let x = S.x + (e.x - S.x) * k, y = S.y + (e.y - S.y) * k;
        // Liegt dort schon eines, zerbricht es im Kreis um das erste, am liebsten auf der Seite der Zauberin: Dorthin laufen sie.
        // So deckt jedes Fläschchen eigenen Boden ab
        for (let n = 0; n < 6 && ziele.some(z => laenge(z[0] - x, z[1] - y) < w.radius * 1.2); n++) { const a = heim(ziele[0]) + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * KREIS / 6; x = ziele[0][0] + Math.cos(a) * w.radius * 1.4; y = ziele[0][1] + Math.sin(a) * w.radius * 1.4; }
        ziele.push([x, y]); dazu(S, 'flasche', id, { zx: x, zy: y, rest: 0.42, dauer: 0.42, warte: i * 0.09 });
      });
      ev.push({ a: 'wurf', element: 'wasser' });
      return true;
    },
    gnadenquell(S, w, id, ev) {
      if (w.mit) {   // der Gral ist immer genau einer, er versiegt nicht
        const da = S.wirkungen.find(p => p.id === id), rest = w.dauer + 0.2;
        if (da) da.rest = da.dauer = rest; else { dazu(S, 'becken', id, { rest, dauer: rest, quelle: true }); ev.push({ a: 'quelle', x: S.x, y: S.y }); }
        return true;
      }
      const a = Z.zwischen(S, 0, KREIS);
      for (let i = 0; i < w.anzahl; i++) { const r = i ? w.radius * 1.5 : 0, k = a + i * 2.4; dazu(S, 'becken', id, { x: S.x + Math.cos(k) * r, y: S.y + Math.sin(k) * r, rest: w.dauer, dauer: w.dauer, quelle: true }); }
      ev.push({ a: 'quelle', x: S.x, y: S.y });
      return true;
    },
    flutwelle(S, w, id, ev) {
      const z = naechste(S, 1, 420)[0]; if (!z) return false;
      for (let i = 0; i < w.anzahl; i++) { const r = zu(S, z) + i / w.anzahl * KREIS; dazu(S, 'flut', id, { vx: Math.cos(r) * 235, vy: Math.sin(r) * 235, rest: w.dauer, dauer: w.dauer, traf: [] }); }
      ev.push({ a: 'flut' });
      return true;
    },
    // ---------- Licht ----------
    lichtstrahl(S, w, id, ev) {
      const z = naechste(S, 1, 400)[0]; if (!z) return false;
      for (let i = 0; i < w.anzahl; i++) { const r = zu(S, z) + i / w.anzahl * KREIS; dazu(S, 'strahl', id, { w: r, zw: r, rest: w.dauer, dauer: w.dauer }); }
      ev.push({ a: 'strahl' });
      return true;
    },
    sonnenrad(S, w, id, ev) {
      if (!naechste(S, 1, w.radius + 60).length) return false;
      dazu(S, 'rad', id, { w: Z.zwischen(S, 0, KREIS), sinn: Z.chance(S, 0.5) ? 1 : -1, rest: w.dauer, dauer: w.dauer });
      ev.push({ a: 'strahl' });
      return true;
    },
    prisma(S, w, id, ev) {
      const z = naechste(S, 1, 400)[0]; if (!z) return false;
      const r = zu(S, z); dazu(S, 'prisma', id, { w: r, zw: r, l: 0, n: w.anzahl, rest: w.dauer, dauer: w.dauer });
      ev.push({ a: 'strahl' });
      return true;
    },
    // ---------- Klingen ----------
    geisterklinge(S, w, id) {
      const z = naechste(S, 1, w.radius + 12)[0]; if (!z) return false;
      for (let i = 0; i < w.anzahl; i++) dazu(S, 'hieb', id, { w: zu(S, z) + [0, Math.PI, Math.PI / 2, -Math.PI / 2][i % 4], seite: i % 2 ? -1 : 1, warte: i * 0.13, rest: 0.22, dauer: 0.22, los: false });
      return true;
    },
    klingenkranz(S, w, id, ev) {
      if (!naechste(S, 1, w.radius + 120).length) return false;
      dazu(S, 'kranz', id, { w: Z.zwischen(S, 0, KREIS), sinn: Z.chance(S, 0.5) ? 1 : -1, rest: w.dauer, dauer: w.dauer });
      ev.push({ a: 'hieb' });
      return true;
    },
    mondsichel(S, w, id, ev) {
      const nah = naechste(S, w.anzahl, 380); if (!nah.length) return false;
      if (w.form === 'doppelmond') { const a = zu(S, nah[0]); for (let i = 0; i < w.anzahl; i++) dazu(S, 'mond', id, { w: a + i / w.anzahl * KREIS, r: 40, rest: w.dauer, dauer: w.dauer, traf: [] }); } else for (let i = 0; i < w.anzahl; i++) {
        const r = nah[i] ? zu(S, nah[i]) : zu(S, nah[0]) + (i - nah.length + 1) * 0.6;
        dazu(S, 'sichel', id, { vx: Math.cos(r) * 400, vy: Math.sin(r) * 400, rest: 3, zurueck: false, traf: [], warte: i * 0.08 });
      }
      ev.push({ a: 'hieb' });
      return true;
    }
  };
  const welle = (S, id, warte) => dazu(S, 'welle', id, { r: 0, rest: 1, warte, mit: true });

  // Trifft alle auf einer Strecke ab (x, y) in Richtung r. Die Strecke ist 2 × breit
  function aufStrecke(S, x, y, r, lang, breit, fn) {
    const c = Math.cos(r), s = Math.sin(r);
    for (const e of S.gegner) {
      if (e.leben <= 0) continue;
      const dx = e.x - x, dy = e.y - y, l = dx * c + dy * s;
      if (l > -e.r && l < lang + e.r && Math.abs(dy * c - dx * s) < breit + e.r) fn(e, l);
    }
  }
  // Ein Strahl schwenkt langsam zu dem Gegner, der seiner Richtung am nächsten liegt
  function nachschwenken(S, p) {
    if (S.zeit % PULS === 0) { let best = 1.2; for (const e of naechste(S, 8, 420)) { const d = drehen(p.w, zu(S, e)); if (Math.abs(d) < Math.abs(best)) { best = d; p.zw = p.w + d; } } }
    p.w += Math.max(-1.4 * DT, Math.min(1.4 * DT, drehen(p.w, p.zw)));
  }
  // Fliegt geradeaus und trifft jeden einmal
  function flug(S, p, r, ev, mehr) {
    p.x += p.vx * DT; p.y += p.vy * DT;
    imKreis(p.x, p.y, r, e => { if (p.traf.includes(e.nr)) return false; p.traf.push(e.nr); treffen(S, e, p.id, ev, mehr); return p.durch != null && --p.durch <= 0 ? (p.rest = 0, true) : false; });
  }
  const FARBTON = ['feuer', 'eis', 'blitz', 'wasser'];

  const LAUF = {
    ball(S, p, w, ev) {
      const k = Math.min(1, DT / (p.rest + DT)); p.x += (p.zx - p.x) * k; p.y += (p.zy - p.y) * k;
      if (p.rest <= 0) { imKreis(p.zx, p.zy, w.radius, e => { treffen(S, e, p.id, ev); }); ev.push({ a: 'einschlag', x: p.zx, y: p.zy, r: w.radius }); }
    },
    stern(S, p, w, ev) {
      if (p.rest > 0) return;
      imKreis(p.x, p.y, w.radius, e => { treffen(S, e, p.id, ev); }); ev.push({ a: 'einschlag', x: p.x, y: p.y, r: w.radius, gross: !!w.krater });
      if (w.krater) feldLegen(S, p.id, p.x, p.y, w.radius * 0.85, w.krater, 0.12);
    },
    walze(S, p, w, ev) {
      p.x += p.vx * DT; p.y += p.vy * DT;
      if (w.sog) imKreis(p.x, p.y, w.radius * 1.7, e => { const dx = p.x - e.x, dy = p.y - e.y, d = laenge(dx, dy); if (d > 18 && e.art !== 'engel') { const k = w.sog * DT * (e.elite ? 0.3 : 1); e.x += dx / d * k; e.y += dy / d * k; } });
      if (p.t < 0.3) return;
      p.t = 0; imKreis(p.x, p.y, w.radius, e => { treffen(S, e, p.id, ev); });
      spur(S, p, w.radius * 0.8, 1.8 * (1 + S.W.dauer), 0.42);
      if (w.sog) {   // jagt den Nächsten, der noch nicht in ihm steckt
        let z = null, zd = 320; imKreis(p.x, p.y, 320, e => { const d = laenge(e.x - p.x, e.y - p.y); if (d > w.radius && d < zd) { zd = d; z = e; } });
        if (z) { p.vx = (z.x - p.x) / zd * 145; p.vy = (z.y - p.y) / zd * 145; }
      }
    },
    feld(S, p, w, ev) {
      if (p.t < 0.5) return;
      p.t = 0; const mehr = { mal: p.mal, farbe: p.kalt ? 'eis' : 'feuer', nach: !p.kalt, wirkt: { langsam: 1.2 } };
      imKreis(p.x, p.y, p.r, e => { treffen(S, e, p.id, ev, mehr); });
    },
    welle(S, p, w, ev) {   // trifft, wen ihr Rand gerade erreicht
      const alt = p.r; p.r += w.radius * DT / 0.36; if (p.r >= w.radius) { p.r = w.radius; p.rest = 0; } else p.rest = 1;
      imKreis(p.x, p.y, p.r, e => { if (!alt || laenge(e.x - p.x, e.y - p.y) - e.r > alt) treffen(S, e, p.id, ev); });
    },
    scherbe(S, p, w, ev) { flug(S, p, 9, ev, { mal: p.mal, wirkt: w.bluete ? null : { langsam: w.langsam } }); },
    keil(S, p, w, ev) {
      let e = S.gegner.find(g => g.nr === p.nr && g.leben > 0); p.rest = 0;
      if (!e) for (const g of zuSehen(S, 620)) if (!e || g.leben > e.leben) e = g;
      if (!e) return;
      const { x, y } = e; treffen(S, e, p.id, ev); imKreis(x, y, w.radius, g => { if (g !== e) treffen(S, g, p.id, ev, { mal: 0.5 }); });
      ev.push({ a: 'donner', x, y, r: w.radius });
      if (w.krater) feldLegen(S, p.id, x, y, w.radius, w.krater, 0.16);
    },
    wolke(S, p, w, ev) {
      if (p.zx != null) { const dx = p.zx - p.x, dy = p.zy - p.y, d = laenge(dx, dy); if (d > 4) { p.x += dx / d * 65 * DT; p.y += dy / d * 65 * DT; } }
      if (p.t < 0.3) return;
      p.t = 0; const l = []; imKreis(p.x, p.y, w.radius, e => { l.push(e); });
      const z = naechste(S, 1)[0]; if (z) { p.zx = z.x; p.zy = z.y; }   // zieht dem nach, der ihr am nächsten ist
      for (let i = 0; i < w.ziele && l.length; i++) { const e = l.splice(Z.ganz(S, 0, l.length - 1), 1)[0]; ev.push({ a: 'zack', x: p.x, y: p.y - 30, zx: e.x, zy: e.y }); treffen(S, e, p.id, ev); }
    },
    polar(S, p, w, ev) {
      p.x = S.x; p.y = S.y; if (p.t < 0.5) return;
      p.t = 0; imKreis(S.x, S.y, w.radius, e => { treffen(S, e, p.id, ev); });
    },
    flasche(S, p, w, ev) {
      const k = Math.min(1, DT / (p.rest + DT)); p.x += (p.zx - p.x) * k; p.y += (p.zy - p.y) * k;
      if (p.rest <= 0) { dazu(S, 'becken', p.id, { x: p.zx, y: p.zy, rest: w.dauer, dauer: w.dauer, t: 0.4 }); ev.push({ a: 'zerbricht', x: p.zx, y: p.zy, r: w.radius }); }
    },
    becken(S, p, w, ev) {
      if (w.mit) { p.x = S.x; p.y = S.y; }
      if (p.quelle && w.heilung && laenge(S.x - p.x, S.y - p.y) < w.radius) S.quellt = w.heilung;
      if (p.t < 0.4) return;
      p.t = 0; imKreis(p.x, p.y, w.radius, e => { treffen(S, e, p.id, ev); });
    },
    flut(S, p, w, ev) {
      p.x += p.vx * DT; p.y += p.vy * DT;
      const v = laenge(p.vx, p.vy), c = p.vx / v, s = p.vy / v;
      imKreis(p.x, p.y, w.radius + 10, e => {
        const dx = e.x - p.x, dy = e.y - p.y, l = dx * c + dy * s;
        if (l < -14 || l > 20 + e.r || Math.abs(dy * c - dx * s) > w.radius + e.r) return;
        if (!p.traf.includes(e.nr)) { p.traf.push(e.nr); treffen(S, e, p.id, ev); }
        if (e.art !== 'engel') { const k = v * DT * (e.elite ? 0.2 : e.art === 'gargoyle' ? 0.55 : 0.95); e.x += c * k; e.y += s * k; }
      });
      if (w.eis) spur(S, p, w.radius * 0.8, w.eis, 0.1, true);
    },
    strahl(S, p, w, ev) {
      p.x = S.x; p.y = S.y; nachschwenken(S, p);
      if (S.zeit % PULS === 0) aufStrecke(S, S.x, S.y, p.w, STRAHL, w.radius, e => treffen(S, e, p.id, ev));
    },
    rad(S, p, w, ev) {
      p.x = S.x; p.y = S.y; p.w += 1.7 * p.sinn * DT;
      if (S.zeit % PULS === 0) for (let i = 0; i < w.anzahl; i++) aufStrecke(S, S.x, S.y, p.w + i / w.anzahl * KREIS, w.radius, 10, e => treffen(S, e, p.id, ev));
      if (w.scheibe && S.zeit % 15 === 7) imKreis(S.x, S.y, w.radius, e => { treffen(S, e, p.id, ev, { mal: w.scheibe, farbe: 'feuer' }); });
    },
    prisma(S, p, w, ev) {
      p.x = S.x; p.y = S.y; p.n = w.anzahl; nachschwenken(S, p);
      if (S.zeit % PULS) return;
      let erster = null, l = STRAHL; aufStrecke(S, S.x, S.y, p.w, STRAHL, w.radius, (e, d) => { if (d < l) { l = d; erster = e; } });
      p.l = erster ? Math.max(20, l) : 0; if (!erster) return;
      treffen(S, erster, p.id, ev);
      const x = S.x + Math.cos(p.w) * p.l, y = S.y + Math.sin(p.w) * p.l;
      for (let i = 0; i < p.n; i++) {
        const mehr = { mal: 0.7 }; if (w.bunt) { mehr.farbe = FARBTON[i % 4]; mehr.wirkt = G.Zauber.faerben(Object.assign({}, w), mehr.farbe, 1 + S.W.dauer); }
        aufStrecke(S, x, y, faecher(p, i), BRUCH, w.radius * 0.8, e => { if (e !== erster) treffen(S, e, p.id, ev, mehr); });
      }
    },
    hieb(S, p, w, ev) {
      p.x = S.x; p.y = S.y; if (p.los) return;
      p.los = true; ev.push({ a: 'hieb' });
      imKreis(S.x, S.y, w.radius, e => { if (Math.abs(drehen(p.w, zu(S, e))) < 1.25 || laenge(e.x - S.x, e.y - S.y) < 28) treffen(S, e, p.id, ev); });
    },
    kranz(S, p, w, ev) {
      p.x = S.x; p.y = S.y; p.w += 3.1 * (w.schnell || 1) * p.sinn * DT;
      if (S.zeit % PULS === 0) for (let i = 0; i < w.anzahl; i++) { const a = p.w + i / w.anzahl * KREIS; imKreis(S.x + Math.cos(a) * w.radius, S.y + Math.sin(a) * w.radius, KLINGE, e => { treffen(S, e, p.id, ev); }); }
      if (w.ausfall && p.rest <= 0) for (let i = 0; i < w.anzahl; i++) { const a = p.w + i / w.anzahl * KREIS; dazu(S, 'klinge', p.id, { x: S.x + Math.cos(a) * w.radius, y: S.y + Math.sin(a) * w.radius, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, rest: 0.8, traf: [], mal: w.ausfall }); }
    },
    klinge(S, p, w, ev) { flug(S, p, 22, ev, { mal: p.mal, x: p.x, y: p.y }); },
    sichel(S, p, w, ev) {
      if (!p.zurueck) { p.vx *= 0.955; p.vy *= 0.955; if (p.t > 0.8) { p.zurueck = true; p.traf = []; } } else {
        const dx = S.x - p.x, dy = S.y - p.y, d = laenge(dx, dy) || 1, v = Math.min(430, 90 + (p.t - 0.8) * 620); p.vx = dx / d * v; p.vy = dy / d * v; if (d < 26) p.rest = 0;
      }
      flug(S, p, w.radius, ev, { x: p.x, y: p.y });
    },
    mond(S, p, w, ev) {
      p.r += 290 / p.dauer * DT; p.w += (3.6 - p.r / 200) * DT; if (p.t > 1) { p.t = 0; p.traf = []; }
      p.vx = p.vy = 0; p.x = S.x + Math.cos(p.w) * p.r; p.y = S.y + Math.sin(p.w) * p.r; flug(S, p, w.radius, ev);
    }
  };
  // Richtung des i-ten gebrochenen Strahls
  const faecher = (p, i) => p.w + (i - (p.n - 1) / 2) * Math.min(0.42, 2.4 / p.n);

  // Zwillingslinse: Nach jedem dritten Einsatz folgt fast sofort ein vierter, der nicht mitzählt
  const nochmal = (S, id) => (S.folge[id] = ((S.folge[id] || 0) + 1) % 4) === 3;
  const pause = (S, w, id) => w.zwilling && nochmal(S, id) ? 0.25 : w.takt;

  function zaubern(S, ev) {
    for (const id in S.W.zauber) {
      const w = S.W.zauber[id];
      if (w.art === 'eispanzer') { panzern(S, w, id, ev); continue; }
      S.takt[id] = (S.takt[id] == null ? 0.4 : S.takt[id]) - DT;
      if (S.takt[id] > 0) continue;
      S.takt[id] = EINSATZ[w.art](S, w, id, ev) ? pause(S, w, id) : 0.15;
    }
  }
  // Der Eispanzer wird nicht geworfen: Er wächst Schicht um Schicht nach. Solange eine hält, friert, wer nahe kommt
  function panzern(S, w, id, ev) {
    if (S.panzer < w.anzahl) { S.takt[id] = (S.takt[id] > 0 ? S.takt[id] : S.takt[id] == null ? 0.8 : w.takt) - DT; if (S.takt[id] <= 0) { S.panzer++; S.takt[id] = 0; ev.push({ a: 'panzer' }); } }
    S.panzer = Math.min(S.panzer, w.anzahl);
    if (S.panzer && S.zeit % 15 === 5) { const wirkt = Object.assign({}, w, { starr: 0, langsam: 0.8 }); imKreis(S.x, S.y, WEHR * (1 + S.W.weite), e => { treffen(S, e, id, ev, { mal: 0.3, wirkt }); }); }
  }
  // Fängt einen Treffer ab, wenn eine Schicht da ist
  function abfangen(S, ev) {
    const id = 'frostwelle', w = S.W.zauber[id];
    if (!S.panzer || !w) return false;
    const neu = pause(S, w, id); S.panzer--; S.takt[id] = S.takt[id] > 0 ? Math.min(S.takt[id], neu) : neu;
    welle(S, id, 0); ev.push({ a: 'zerspringt', x: S.x, y: S.y, r: w.radius });
    scherben(S, id, S.x, S.y, w.scherben || 0, 1.1, 0.7, 5, []);
    return true;
  }
  function scherben(S, id, x, y, n, rest, mal, durch, traf) {
    const a = Z.zwischen(S, 0, KREIS);
    for (let i = 0; i < n; i++) dazu(S, 'scherbe', id, { x, y, vx: Math.cos(a + i / n * KREIS) * 330, vy: Math.sin(a + i / n * KREIS) * 330, rest, mal, durch, traf: traf.slice() });
  }
  // Scherbenfrost: Wer von der Frostwelle erstarrt stirbt, zerspringt. In der Frostblüte genügt es, ausgekühlt zu sein
  function zerspringen(S, e, ev) {
    const id = 'frostwelle', w = S.W.zauber[id];
    if (!w || w.art !== 'scherbenfrost' || !(e.eis > 0) || S.wirkungen.length > 140) return;
    scherben(S, id, e.x, e.y, w.scherben, 0.42, 0.6, 2, [e.nr]);
    ev.push({ a: 'scherben', x: e.x, y: e.y });
  }

  function laufen(S, ev) {
    S.quellt = 0;
    const n = S.wirkungen.length;   // was jetzt dazukommt, beginnt im nächsten Schritt
    for (let i = 0; i < n; i++) {
      const p = S.wirkungen[i], w = S.W.zauber[p.id];
      if (!w) { p.rest = 0; continue; }
      if (p.warte > 0) { p.warte -= DT; if (p.mit || p.zx != null || p.traf) { p.x = S.x; p.y = S.y; } p.ax = p.x; p.ay = p.y; continue; }
      p.ax = p.x; p.ay = p.y; if (p.w != null) p.aw = p.w;
      p.rest -= DT; p.t += DT;
      LAUF[p.art](S, p, w, ev);
    }
    S.wirkungen = S.wirkungen.filter(p => p.rest > 0);
    if (S.quellt) S.leben = Math.min(S.W.leben, S.leben + S.quellt * DT);
  }

  G.Wirken = { EINSATZ, LAUF, STRAHL, BRUCH, WEHR, faecher, zaubern, laufen, abfangen, zerspringen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
