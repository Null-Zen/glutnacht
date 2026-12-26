// Was die Zauber tun. EINSATZ: ein Zauber wird gewirkt und setzt Wirkungen ins Feld. LAUF: was eine Wirkung je Zeitschritt tut.
// Alle Wirkungen stehen in S.wirkungen: { art, id: Grundzauber, x, y, rest: Sekunden, warte: Sekunden bis zum Beginn … }.
// Schaden und Umkreis lesen sie immer frisch aus S.W.zauber[id], ein neuer Rang gilt also sofort.
(function (G) {
  'use strict';
  const Z = G.Zufall, F = G.Feld, { DT, laenge, imKreis, naechste, nachbarn, gedraenge, zuSehen, stossen } = F;
  const KREIS = Math.PI * 2, STRAHL = 430, BRUCH = 300, ZWEIG = 190;   // Länge von Strahlen, gebrochenen Strahlen und ihren Zweigen
  // Feste Bahnen. Große Wirkungen jagen keine Gegner, damit man sie vorausahnt: Sie gehen dorthin, wohin die Zauberin läuft (vorn),
  // oder folgen einem Zeiger, der im Uhrzeigersinn um sie wandert. BAHN: Abstand der Wolken, KRISTALL: Abstand, in dem das Prisma bricht
  const BAHN = 185, KRISTALL = 120, SCHWENK = 1, UMLAUF = { wolke: 0.85, prisma: 0.95, wurf: 0.63 };   // Tempo in Bogenmaß je Sekunde
  const vorn = S => Math.atan2(S.ly, S.lx), zeiger = (S, tempo) => S.zeit * DT * tempo;
  const ZANGE = 185;                                      // so weit draußen beginnen die Wogen der Sturmflut
  const SEELEN = 28, GEISTER = 8;                         // so viele Seelen fliegen höchstens zugleich, und so viele davon als Geister der Seelenlinse
  const ANSAUGEN = 0.45;                                  // so lange zieht ein Strudel, bevor der Zauber hineinschlägt
  const PULS = 5, WEHR = 78, KLINGE = 27;                 // Strahlen und Klingen treffen alle 5 Schritte. WEHR: so weit friert der Eispanzer, KLINGE: halbe Länge der kreisenden Schwerter

  const dazu = (S, art, id, mehr) => {
    const p = Object.assign({ art, id, x: S.x, y: S.y, ax: 0, ay: 0, t: 0, rest: 1, warte: 0 }, mehr);
    p.ax = p.x; p.ay = p.y; S.wirkungen.push(p);
    return p;
  };
  // Trifft mit der Kraft des Zaubers. Ein Geist wirkt ihn schwächer, das gilt dann für alles, was in diesem Augenblick trifft
  let kraft = 1;
  const treffen = (S, e, id, ev, mehr) => F.treffen(S, e, id, ev, kraft === 1 ? mehr : Object.assign({}, mehr, { mal: (mehr && mehr.mal || 1) * kraft }));
  // Trifft alle im Umkreis und sagt, wie viele es waren
  const flaeche = (S, x, y, r, id, ev, mehr) => { let n = 0; imKreis(x, y, r, e => { n++; treffen(S, e, id, ev, mehr); }); return n; };
  // Was um die Zauberin herum wirkt, geht mit ihr. Was ein Geist gewirkt hat, bleibt, wo es ist
  const mitgehen = (S, p) => { if (!p.fest) { p.x = S.x; p.y = S.y; } };
  const zu = (S, o) => Math.atan2(o.y - S.y, o.x - S.x);
  const drehen = (von, nach) => { let d = (nach - von) % KREIS; if (d > Math.PI) d -= KREIS; if (d < -Math.PI) d += KREIS; return d; };
  // Zieht einen Gegner ein Stück zu (x, y) hin, höchstens bis auf den Abstand nah
  function ziehen(e, x, y, tempo, nah) {
    const dx = x - e.x, dy = y - e.y, d = laenge(dx, dy); if (e.art === 'engel' || d <= nah) return;
    const k = Math.min(d - nah, tempo * DT * (e.elite ? 0.3 : 1)) / d; e.x += dx * k; e.y += dy * k;
  }
  // Geister, Feuervögel, losgelassene Schwerter: steigen auf und jagen dann einen nach dem anderen. bild: wie sie aussehen,
  // mal: Teil des Zauberschadens, noch: so viele treffen sie, heim: fliegt erst zur Zauberin und heilt sie so viel
  function seele(S, id, x, y, mehr) {
    let n = 0; for (const p of S.wirkungen) if (p.art === 'seele') n++;
    if (n >= SEELEN || (mehr.wirkt && S.wirkungen.filter(p => p.wirkt).length >= GEISTER)) return;
    const a = Z.zwischen(S, 0, KREIS); dazu(S, 'seele', id, Object.assign({ x, y, vx: Math.cos(a) * 80, vy: Math.sin(a) * 50 - 70, rest: 3.2, noch: 3, ziel: 0, heim: 0, traf: [] }, mehr));
  }
  // mal: Teil des Zauberschadens, kalt: Eis statt Feuer
  const feldLegen = (S, id, x, y, r, dauer, mal, kalt, klein) => dazu(S, 'feld', id, { x, y, r, rest: dauer, dauer, mal, kalt: !!kalt, klein: !!klein });

  // Was sich bewegt, zieht eine Spur aus Feldern hinter sich her. Steht es fast, kommt keines dazu
  function spur(S, p, r, dauer, mal, kalt) {
    if (p.sx != null && laenge(p.x - p.sx, p.y - p.sy) < r * 0.9) return;
    p.sx = p.x; p.sy = p.y; feldLegen(S, p.id, p.x, p.y, r, dauer, mal, kalt, p.klein);
  }

  // Steht ein Strudel dieses Zaubers, zielt er dort hinein
  const offenerStrudel = (S, id) => S.wirkungen.find(p => p.art === 'strudel' && p.id === id && p.rest > 0.1);
  function ziele(S, id, n, radius, weite) { const l = gedraenge(S, n, radius, weite), s = offenerStrudel(S, id); if (s && l.length) l[0] = s; return l; }
  const erstes = (S, id, weite) => offenerStrudel(S, id) || naechste(S, 1, weite)[0];

  // Verteilt einen Einsatz gleichmäßig ringsum. Der nächste beginnt ein Stück weiter im Uhrzeigersinn
  const ringsum = (S, w, tempo, fn) => { for (let i = 0; i < w.anzahl; i++) fn(zeiger(S, tempo) + i / w.anzahl * KREIS, i); };
  // Stehen die vom letzten Einsatz noch, kommen die neuen in ihre Lücken
  const luecke = (S, art, w) => S.wirkungen.some(p => p.art === art && p.ab != null && p.rest > 0.3) ? KREIS / 2 / w.anzahl : 0;

  const EINSATZ = {
    // ---------- Feuer ----------
    feuerball(S, w, id, ev) {
      const orte = ziele(S, id, w.anzahl, w.radius, 340); if (!orte.length) return false;
      orte.forEach((e, i) => { const n = Math.max(0.1, laenge(e.x - S.x, e.y - S.y) / 400); dazu(S, 'ball', id, { zx: e.x, zy: e.y, rest: n, dauer: n, warte: i * 0.1 }); });
      ev.push({ a: 'wurf', element: 'feuer' });
      return true;
    },
    sternenfall(S, w, id) {
      const da = zuSehen(S, 560); if (!da.length) return false;
      const n = w.krater ? 0.9 : 0.5, orte = w.krater ? ziele(S, id, w.anzahl, w.radius, 420) : [], sog = offenerStrudel(S, id);
      for (let i = 0; i < w.anzahl; i++) { const e = orte[i] || sog || Z.waehle(S, da), s = w.krater ? 0 : 38; dazu(S, 'stern', id, { x: e.x + Z.zwischen(S, -s, s), y: e.y + Z.zwischen(S, -s, s), rest: n, dauer: n, warte: i * 0.09 }); }
      return true;
    },
    feuerwalze(S, w, id, ev) {
      if (w.kreis) {   // Flammenkreis: Sie rollen gleichmäßig verteilt um die Zauberin
        if (!naechste(S, 1, w.kreis + 120).length) return false;
        const a = zeiger(S, UMLAUF.wurf); for (let i = 0; i < w.anzahl; i++) dazu(S, 'walze', id, { w: a + i / w.anzahl * KREIS, vx: 1, vy: 0, rest: w.dauer, dauer: w.dauer, t: 0.2 });
        ev.push({ a: 'wurf', element: 'feuer' });
        return true;
      }
      if (!naechste(S, 1, 430).length) return false;
      ringsum(S, w, UMLAUF.wurf, r => { dazu(S, 'walze', id, { hin: r, vx: Math.cos(r) * 145, vy: Math.sin(r) * 145, rest: w.dauer, dauer: w.dauer, t: 0.2 }); });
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
    eispanzer: (S, w, id, ev) => EINSATZ.frostwelle(S, w, id, ev),
    // ---------- Blitz ----------
    kettenblitz(S, w, id, ev) {
      let nah = naechste(S, 4 + w.anzahl, 340); if (!nah.length) return false;
      const sog = offenerStrudel(S, id); if (sog) { const l = nachbarn(sog.x, sog.y, sog.r, 4 + w.anzahl, []); if (l.length) nah = l; }
      for (let i = 0; i < w.anzahl; i++) {
        let e = Z.waehle(S, nah); const weg = [[S.x, S.y - 10]], traf = [];
        for (let k = 0; k <= w.spruenge && e; k++) { weg.push([e.x, e.y]); traf.push(e.nr); treffen(S, e, id, ev); e = nachbarn(e.x, e.y, w.radius, 1, traf)[0]; }
        ev.push({ a: 'kette', weg }); const [x, y] = weg[weg.length - 1]; einschlag(S, w, id, x, y, traf.length);
      }
      return true;
    },
    donnerkeil(S, w, id) {
      const sog = offenerStrudel(S, id), drin = sog && w.anzahl === 1 ? nachbarn(sog.x, sog.y, sog.r, 99, []) : [], l = (drin.length ? drin : zuSehen(S, 620)).sort((a, b) => b.leben - a.leben).slice(0, w.anzahl); if (!l.length) return false;
      if (w.schritte) {   // Donnerschritt: eine Spur auf den Stärksten zu, weitere gleichmäßig ringsum
        for (let i = 0; i < w.anzahl; i++) for (let k = 0; k < w.schritte; k++) { const r = zu(S, l[0]) + i / w.anzahl * KREIS, d = 50 + k * w.radius * 1.2; dazu(S, 'schritt', id, { x: S.x + Math.cos(r) * d, y: S.y + Math.sin(r) * d, warte: 0.02 + k * 0.1 }); }
        return true;
      }
      for (let i = 0; i < w.anzahl; i++) dazu(S, 'keil', id, { nr: l[i % l.length].nr, warte: i * 0.13 });
      return true;
    },
    gewitterwolke(S, w, id) {
      if (w.form === 'polarlicht') { if (!naechste(S, 1, w.radius).length) return false; dazu(S, 'polar', id, { rest: w.dauer, dauer: w.dauer, t: 0.4 }); return true; }
      if (!naechste(S, 1, BAHN + w.radius).length) return false;
      const l = luecke(S, 'wolke', w); for (let i = 0; i < w.anzahl; i++) kreisen(S, dazu(S, 'wolke', id, { ab: l + i / w.anzahl * KREIS, rest: w.dauer, dauer: w.dauer }), true);
      return true;
    },
    // ---------- Weihwasser ----------
    weihwasser(S, w, id, ev) {
      const orte = ziele(S, id, w.anzahl, w.radius, 330), da = []; if (!orte.length) return false;
      const heim = o => Math.atan2(S.y - o[1], S.x - o[0]);
      orte.forEach((e, i) => {   // ins Gedränge, knapp vor die Füße, damit sie hineinlaufen
        const d = laenge(e.x - S.x, e.y - S.y) || 1, k = Math.max(0, d - 26) / d; let x = S.x + (e.x - S.x) * k, y = S.y + (e.y - S.y) * k;
        // Liegt dort schon eines, zerbricht es im Kreis um das erste, am liebsten auf der Seite der Zauberin: Dorthin laufen sie.
        // So deckt jedes Fläschchen eigenen Boden ab
        for (let n = 0; n < 6 && da.some(z => laenge(z[0] - x, z[1] - y) < w.radius * 1.2); n++) { const a = heim(da[0]) + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * KREIS / 6; x = da[0][0] + Math.cos(a) * w.radius * 1.4; y = da[0][1] + Math.sin(a) * w.radius * 1.4; }
        da.push([x, y]); dazu(S, 'flasche', id, { zx: x, zy: y, rest: 0.42, dauer: 0.42, warte: i * 0.09 });
      });
      ev.push({ a: 'wurf', element: 'wasser' });
      return true;
    },
    gnadenquell(S, w, id, ev) {
      if (w.mit) {   // der Gral ist immer genau einer, er versiegt nicht
        const da = S.wirkungen.find(p => p.art === 'becken' && p.id === id), rest = w.dauer + 0.2;
        if (da) da.rest = da.dauer = rest; else { dazu(S, 'becken', id, { rest, dauer: rest, quelle: true }); ev.push({ a: 'quelle', x: S.x, y: S.y }); }
        return true;
      }
      const a = zeiger(S, UMLAUF.wurf);
      for (let i = 0; i < w.anzahl; i++) { const r = i ? w.radius * 1.5 : 0, k = a + i * 2.4; dazu(S, 'becken', id, { x: S.x + Math.cos(k) * r, y: S.y + Math.sin(k) * r, rest: w.dauer, dauer: w.dauer, quelle: true }); }
      ev.push({ a: 'quelle', x: S.x, y: S.y });
      return true;
    },
    flutwelle(S, w, id, ev) {
      if (!naechste(S, 1, 420).length) return false;
      if (w.zange) {   // Sturmflut: je zwei laufen quer zu ihrem Weg aufeinander zu, nie auf die Zauberin
        for (let i = 0; i < w.anzahl; i++) {
          const r = vorn(S) + i / w.anzahl * KREIS, d = w.radius + 45, x = S.x + Math.cos(r) * d, y = S.y + Math.sin(r) * d, c = -Math.sin(r), s = Math.cos(r), n = ZANGE / 235;
          for (const k of [1, -1]) dazu(S, 'flut', id, { x: x + c * k * ZANGE, y: y + s * k * ZANGE, vx: -c * k * 235, vy: -s * k * 235, rest: n, dauer: n, traf: [], schluss: k > 0 });
        }
        ev.push({ a: 'flut' });
        return true;
      }
      for (let i = 0; i < w.anzahl; i++) { const r = vorn(S) + i / w.anzahl * KREIS; dazu(S, 'flut', id, { vx: Math.cos(r) * 235, vy: Math.sin(r) * 235, rest: w.dauer, dauer: w.dauer, traf: [] }); }
      ev.push({ a: 'flut' });
      return true;
    },
    // ---------- Licht ----------
    lichtstrahl(S, w, id, ev) {
      if (!naechste(S, 1, 400).length) return false;
      const z = offenerStrudel(S, id), a = (z ? zu(S, z) : vorn(S)) - SCHWENK * w.dauer / 2;   // die Mitte des Bogens
      for (let i = 0; i < w.anzahl; i++) dazu(S, 'strahl', id, { w: a + i / w.anzahl * KREIS, rest: w.dauer, dauer: w.dauer });
      ev.push({ a: 'strahl' });
      return true;
    },
    sonnenrad(S, w, id, ev) {
      if (!naechste(S, 1, w.radius + 60).length) return false;
      dazu(S, 'rad', id, { w: zeiger(S, radtempo(w)), sinn: 1, rest: w.dauer, dauer: w.dauer });
      ev.push({ a: 'strahl' });
      return true;
    },
    prisma(S, w, id, ev) {
      if (!naechste(S, 1, KRISTALL + BRUCH).length) return false;
      const ab = S.wirkungen.some(p => p.art === 'prisma' && p.id === id && p.rest > 0.3) ? KREIS / 2 : 0;   // leuchtet noch eines, steht das neue gegenüber
      dazu(S, 'prisma', id, { ab, w: zeiger(S, UMLAUF.prisma) + ab, n: w.anzahl, rest: w.dauer, dauer: w.dauer });
      ev.push({ a: 'strahl' });
      return true;
    },
    // ---------- Klingen ----------
    geisterklinge(S, w, id) {
      const z = erstes(S, id, w.radius + 12); if (!z) return false;
      for (let i = 0; i < w.anzahl; i++) dazu(S, 'hieb', id, { w: zu(S, z) + [0, Math.PI, Math.PI / 2, -Math.PI / 2][i % 4], seite: i % 2 ? -1 : 1, warte: i * 0.13, rest: 0.22, dauer: 0.22, los: false });
      return true;
    },
    klingenkranz(S, w, id, ev) {
      if (!naechste(S, 1, w.radius + 120).length) return false;
      dazu(S, 'kranz', id, { w: zeiger(S, UMLAUF.wurf), sinn: 1, rest: w.dauer, dauer: w.dauer });
      ev.push({ a: 'hieb' });
      return true;
    },
    mondsichel(S, w, id, ev) {
      if (!naechste(S, 1, 380).length) return false;
      ringsum(S, w, UMLAUF.wurf, r => {
        if (w.form === 'doppelmond') dazu(S, 'mond', id, { w: r, r: 40, rest: w.dauer, dauer: w.dauer, traf: [] });
        else dazu(S, 'sichel', id, { vx: Math.cos(r) * 400, vy: Math.sin(r) * 400, rest: 3, zurueck: false, traf: [] });
      });
      ev.push({ a: 'hieb' });
      return true;
    }
  };
  // Was der Geist der Seelenlinse beim nächsten Gegner tut: denselben Zauber noch einmal, kleiner. x, y: dort steht der Gegner e,
  // a: Richtung von der Zauberin weg, d: Faktor der Wirkungsdauer. Die Maße stehen in kleiner()
  const NACHHALL = {
    feuerball(S, w, id, x, y) { klein(S, 'ball', id, x, y, 0.05, { zx: x, zy: y }); },
    sternenfall(S, w, id, x, y, a) { for (const k of [-1, 1]) klein(S, 'stern', id, x - Math.sin(a) * k * 26, y + Math.cos(a) * k * 26, 0.35 + k * 0.05); },
    feuerwalze(S, w, id, x, y, a, d) { for (const k of [-0.5, 0.5]) klein(S, 'walze', id, x, y, 1.6 * d, { vx: Math.cos(a + k) * 145, vy: Math.sin(a + k) * 145, t: 0.2 }); },
    frostwelle(S, w, id, x, y, a, d, e, ev) { klein(S, 'welle', id, x, y, 1, { r: 0 }); ev.push({ a: 'welle' }); },
    kettenblitz(S, w, id, x, y, a, d, e, ev) { const weg = [[x, y]], traf = []; for (let g = e; g && traf.length <= w.spruenge; g = nachbarn(g.x, g.y, S.W.zauber[id].radius, 1, traf)[0]) { weg.push([g.x, g.y]); traf.push(g.nr); treffen(S, g, id, ev); } ev.push({ a: 'kette', weg }); },
    donnerkeil(S, w, id, x, y, a, d, e) { klein(S, 'keil', id, x, y, 1, { nr: e.nr }); },
    gewitterwolke(S, w, id, x, y, a, d) { klein(S, 'wolke', id, x, y, 1.6 * d); },
    weihwasser(S, w, id, x, y, a, d) { klein(S, 'becken', id, x, y, 1.6 * d, { t: 0.4 }); },
    gnadenquell(S, w, id, x, y, a, d) { klein(S, 'becken', id, x, y, 1.6 * d, { t: 0.4, quelle: true }); },
    flutwelle(S, w, id, x, y, a, d) { klein(S, 'flut', id, x, y, d, { vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, traf: [] }); },
    lichtstrahl(S, w, id, x, y, a, d) { klein(S, 'strahl', id, x, y, 0.7 * d, { w: a, lang: BRUCH }); },
    prisma(S, w, id, x, y, a, d) { for (const k of [-1, 0, 1]) klein(S, 'strahl', id, x, y, 0.7 * d, { w: a + k * 0.5, lang: BRUCH, ton: (k + 1) * 2 }); },
    sonnenrad(S, w, id, x, y, a, d) { klein(S, 'rad', id, x, y, d, { w: a, sinn: 1 }); },
    geisterklinge(S, w, id, x, y, a) { for (const k of [0, 1]) klein(S, 'hieb', id, x, y, 0.22, { w: a + k * Math.PI, seite: k ? -1 : 1, warte: k * 0.1, los: false }); },
    klingenkranz(S, w, id, x, y, a, d) { klein(S, 'kranz', id, x, y, 0.8 * d, { w: a, sinn: 1 }); },
    mondsichel(S, w, id, x, y, a) { klein(S, 'sichel', id, x, y, 3, { vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, t: 0.4, zurueck: false, traf: [] }); }
  };
  const klein = (S, art, id, x, y, rest, mehr) => dazu(S, art, id, Object.assign({ x, y, rest, dauer: rest, klein: true, fest: true }, mehr));
  NACHHALL.scherbenfrost = NACHHALL.eispanzer = NACHHALL.frostwelle;
  // Die Werte des Zaubers, wie ein Geist ihn wirkt. Was eine Vollendung zusätzlich auslöst, lässt er weg
  const KLEINER = new WeakMap(), LASSEN = ['krater', 'vogel', 'ausfall', 'splitter', 'eis', 'bruch'];
  function kleiner(w) {
    let k = KLEINER.get(w); if (k) return k;
    k = Object.assign({}, w, { radius: w.radius * 0.6, anzahl: Math.ceil(w.anzahl / 2) }); if (w.ziele) k.ziele = Math.ceil(w.ziele / 3); if (w.spruenge) k.spruenge = Math.ceil(w.spruenge / 2);
    for (const n of LASSEN) if (k[n]) k[n] = 0;
    KLEINER.set(w, k); return k;
  }
  // Mit welchen Werten eine Wirkung im Feld gerade rechnet
  const werteVon = (S, p) => { const w = S.W.zauber[p.id]; return w && p.klein ? kleiner(w) : w; };

  // Bannlinse: Trifft der Zauber, flammt dort ein Pentagramm auf, wenn sein Takt um ist. Er wartet kurz auf ein Gedränge
  // Es zählt, wer nach dem Treffer noch steht, damit es nicht ins Leere geht. Solange ein Strudel desselben Zaubers zieht, wartet es
  // n: wie viele der Zauber gerade trifft, mit: Es gehört zur Zauberin und geht mit ihr
  function einschlag(S, w, id, x, y, n, mit) {
    const k = 'bann:' + id; if (!w.bann || !n || S.takt[k] == null || S.takt[k] > 0 || offenerStrudel(S, id)) return;
    let da = 0; imKreis(x, y, w.bannkreis * 0.95, () => { da++; }); if (!da || (da < 4 && S.takt[k] > -1)) return;
    S.takt[k] = w.banntakt; dazu(S, 'bann', id, { x, y, r: w.bannkreis, rest: 0.5, dauer: 0.5, mal: 1, folgt: !!mit });
  }
  // Strudellinse: Was über das Feld zieht oder lange steht, trägt den Sog selbst. Alle anderen öffnen vor dem Einsatz einen Strudel, siehe strudeln()
  function tragen(S, p, w, x = p.x, y = p.y) {
    if (!w.traegt || p.klein) return;
    const [weit, tempo, nah] = w.traegt; imKreis(x, y, w.radius + weit * (1 + S.W.weite), e => { ziehen(e, x, y, tempo, w.radius * nah); });
  }
  // Eine Wolke zieht in festem Abstand um die Zauberin. ab: ihr Vorsprung vor dem Zeiger, neu: steht eben erst da
  function kreisen(S, p, neu) { const w = zeiger(S, UMLAUF.wolke) + p.ab; p.x = S.x + Math.cos(w) * BAHN; p.y = S.y + Math.sin(w) * BAHN; if (neu) { p.ax = p.x; p.ay = p.y; } }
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
  // Fliegt geradeaus und trifft jeden einmal
  function flug(S, p, r, ev, mehr) {
    p.x += p.vx * DT; p.y += p.vy * DT;
    imKreis(p.x, p.y, r, e => { if (p.traf.includes(e.nr)) return false; p.traf.push(e.nr); treffen(S, e, p.id, ev, mehr); return p.durch != null && --p.durch <= 0 ? (p.rest = 0, true) : false; });
  }
  const FARBTON = ['feuer', 'eis', 'blitz', 'wasser'];

  const LAUF = {
    ball(S, p, w, ev) {
      const k = Math.min(1, DT / (p.rest + DT)); p.x += (p.zx - p.x) * k; p.y += (p.zy - p.y) * k;
      if (p.rest <= 0) { einschlag(S, w, p.id, p.zx, p.zy, flaeche(S, p.zx, p.zy, w.radius, p.id, ev)); ev.push({ a: 'einschlag', x: p.zx, y: p.zy, r: w.radius }); }
    },
    stern(S, p, w, ev) {
      if (p.rest > 0) return;
      einschlag(S, w, p.id, p.x, p.y, flaeche(S, p.x, p.y, w.radius, p.id, ev)); ev.push({ a: 'einschlag', x: p.x, y: p.y, r: w.radius, gross: !!w.krater });
      if (w.krater) feldLegen(S, p.id, p.x, p.y, w.radius * 0.85, w.krater, 0.12);
      if (w.vogel) seele(S, p.id, p.x, p.y, { mal: w.vogel, bild: 'vogel' });
    },
    walze(S, p, w, ev) {
      if (w.kreis && p.w != null) { p.w += 215 / w.kreis * DT; const r = w.kreis * Math.min(1, (p.dauer - p.rest) / 0.4); p.x = S.x + Math.cos(p.w) * r; p.y = S.y + Math.sin(p.w) * r; } else { p.x += p.vx * DT; p.y += p.vy * DT; }
      if (w.sog && p.hin != null) { const r = p.hin + 1.1 * Math.cos((p.dauer - p.rest) * 2.4); p.vx = Math.cos(r) * 145; p.vy = Math.sin(r) * 145; }   // der Feuersturm schlängelt sich hinaus
      if (w.sog) imKreis(p.x, p.y, w.radius * 1.7, e => { ziehen(e, p.x, p.y, w.sog, 18); });
      tragen(S, p, w);
      if (p.t < 0.3) return;
      p.t = 0; einschlag(S, w, p.id, p.x, p.y, flaeche(S, p.x, p.y, w.radius, p.id, ev));
      spur(S, p, w.radius * 0.8, 1.8 * (1 + S.W.dauer), 0.36);
    },
    feld(S, p, w, ev) {
      if (p.t < 0.5) return;
      p.t = 0; const mehr = { mal: p.mal, farbe: p.kalt ? 'eis' : 'feuer', nach: !p.kalt, wirkt: { langsam: 1.2 } };
      imKreis(p.x, p.y, p.r, e => { treffen(S, e, p.id, ev, mehr); });
    },
    welle(S, p, w, ev) {   // trifft, wen ihr Rand gerade erreicht
      const alt = p.r; p.r += w.radius * DT / 0.36; if (p.r >= w.radius) { p.r = w.radius; p.rest = 0; if (w.bruch) dazu(S, 'bruch', p.id, { x: p.x, y: p.y, r: p.r, rest: 0.6, dauer: 0.6 }); } else p.rest = 1;
      imKreis(p.x, p.y, p.r, e => { if (!alt || laenge(e.x - p.x, e.y - p.y) - e.r > alt) { p.n = (p.n || 0) + 1; treffen(S, e, p.id, ev); } });
      if (!p.rest) einschlag(S, w, p.id, p.x, p.y, p.n, !p.fest);
    },
    bruch(S, p, w, ev) {   // Eisbruch: Was die Welle eingefroren hat, birst auf einen Schlag. Nicht jeder verstreut dabei Scherben, das wären zu viele
      if (p.rest > 0) return;
      let n = 0; const wirkt = { langsam: w.langsam };
      imKreis(p.x, p.y, p.r, e => { if (!(e.eis > 0)) return; treffen(S, e, p.id, ev, { mal: w.bruch, wirkt }); if (n++ < 12) { if (S.wirkungen.length < 140) scherben(S, p.id, e.x, e.y, 3, 0.35, 0.4, 2, [e.nr]); ev.push({ a: 'scherben', x: e.x, y: e.y }); } });
      ev.push({ a: 'bruch', x: p.x, y: p.y, r: p.r });
    },
    wall(S, p, w, ev) {   // Eisfestung: Wer den Ring berührt, erstarrt
      if (p.t < 0.4) return;
      p.t = 0; imKreis(p.x, p.y, p.r + 12, e => { if (laenge(e.x - p.x, e.y - p.y) > p.r - 12 - e.r) treffen(S, e, p.id, ev, { mal: 0.2 }); });
    },
    scherbe(S, p, w, ev) { flug(S, p, 9, ev, { mal: p.mal, wirkt: w.bluete ? null : { langsam: w.langsam } }); },
    keil(S, p, w, ev) {
      let e = S.gegner.find(g => g.nr === p.nr && g.leben > 0); p.rest = 0;
      if (!e) for (const g of zuSehen(S, 620)) if (!e || g.leben > e.leben) e = g;
      if (!e) return;
      const { x, y } = e, sog = offenerStrudel(S, p.id); let n = 1; treffen(S, e, p.id, ev); imKreis(x, y, w.radius, g => { if (g !== e) { n++; treffen(S, g, p.id, ev, { mal: sog || p.klein ? 1 : 0.5 }); } }); einschlag(S, w, p.id, x, y, n);
      ev.push({ a: 'donner', x, y, r: w.radius });
      if (w.krater) feldLegen(S, p.id, x, y, w.radius, w.krater, 0.16).stern = true;
    },
    schritt(S, p, w, ev) { p.rest = 0; einschlag(S, w, p.id, p.x, p.y, flaeche(S, p.x, p.y, w.radius, p.id, ev)); ev.push({ a: 'donner', x: p.x, y: p.y, r: w.radius, klein: true }); },
    wolke(S, p, w, ev) {
      if (p.ab != null) kreisen(S, p);
      if (w.wirbel) imKreis(p.x, p.y, w.radius, e => {   // Auge des Sturms: Alles kreist um die Mitte und treibt langsam hinein
        const dx = e.x - p.x, dy = e.y - p.y, d = laenge(dx, dy); if (e.art === 'engel' || d < 20) return;
        const k = w.wirbel * DT * (e.elite ? 0.3 : 1) / d; e.x -= dy * k; e.y += dx * k; ziehen(e, p.x, p.y, 45, 45);
      });
      tragen(S, p, w);
      if (p.t < 0.3) return;
      p.t = 0; const l = []; imKreis(p.x, p.y, w.radius, e => { l.push(e); }); einschlag(S, w, p.id, p.x, p.y, l.length);
      for (let i = 0; i < w.ziele && l.length; i++) { const e = l.splice(Z.ganz(S, 0, l.length - 1), 1)[0]; ev.push({ a: 'zack', x: p.x, y: p.y - 30, zx: e.x, zy: e.y }); treffen(S, e, p.id, ev); }
    },
    polar(S, p, w, ev) {
      p.x = S.x; p.y = S.y; if (p.t < 0.5) return;
      p.t = 0; einschlag(S, w, p.id, S.x, S.y, flaeche(S, S.x, S.y, w.radius, p.id, ev), true);
    },
    flasche(S, p, w, ev) {
      const k = Math.min(1, DT / (p.rest + DT)); p.x += (p.zx - p.x) * k; p.y += (p.zy - p.y) * k;
      if (p.rest <= 0) { dazu(S, 'becken', p.id, { x: p.zx, y: p.zy, rest: w.dauer, dauer: w.dauer, t: 0.4 }); ev.push({ a: 'zerbricht', x: p.zx, y: p.zy, r: w.radius }); }
    },
    becken(S, p, w, ev) {
      if (w.mit) mitgehen(S, p);
      tragen(S, p, w);
      if (p.quelle && w.heilung && laenge(S.x - p.x, S.y - p.y) < w.radius) S.quellt = w.heilung;
      if (p.t < 0.4) return;
      p.t = 0; einschlag(S, w, p.id, p.x, p.y, flaeche(S, p.x, p.y, w.radius, p.id, ev));
    },
    flut(S, p, w, ev) {
      p.x += p.vx * DT; p.y += p.vy * DT; tragen(S, p, w);
      const v = laenge(p.vx, p.vy), c = p.vx / v, s = p.vy / v;
      imKreis(p.x, p.y, w.radius + 10, e => {
        const dx = e.x - p.x, dy = e.y - p.y, l = dx * c + dy * s;
        if (l < -14 || l > 20 + e.r || Math.abs(dy * c - dx * s) > w.radius + e.r) return;
        if (!p.traf.includes(e.nr)) { p.traf.push(e.nr); treffen(S, e, p.id, ev); }
        if (e.art !== 'engel') { const k = v * DT * (e.elite ? 0.2 : e.art === 'gargoyle' ? 0.55 : 0.95); e.x += c * k; e.y += s * k; }
      });
      if (w.eis) spur(S, p, w.radius * 0.8, w.eis, 0.1, true);
      if (p.rest <= 0) einschlag(S, w, p.id, p.x, p.y, p.traf.length);
      if (p.schluss && p.rest <= 0) { imKreis(p.x, p.y, w.radius * 1.1, e => { treffen(S, e, p.id, ev, { mal: w.zange }); }); ev.push({ a: 'zusammen', x: p.x, y: p.y, r: w.radius * 1.1 }); }
    },
    strahl(S, p, w, ev) {
      mitgehen(S, p); if (!p.fest) p.w += SCHWENK * DT;
      if (S.zeit % PULS) return;
      let erster = null, l = STRAHL, n = 0; aufStrecke(S, p.x, p.y, p.w, p.lang || STRAHL, w.radius, (e, d) => { n++; if (d < l) { l = d; erster = e; } treffen(S, e, p.id, ev); });
      if (erster) einschlag(S, w, p.id, erster.x, erster.y, n);
    },
    rad(S, p, w, ev) {
      mitgehen(S, p); p.w += radtempo(w) * p.sinn * DT; tragen(S, p, w);
      if (S.zeit % PULS === 0) { let n = 0; for (let i = 0; i < w.anzahl; i++) aufStrecke(S, p.x, p.y, p.w + i / w.anzahl * KREIS, w.radius, w.breit || 10, e => { n++; treffen(S, e, p.id, ev); }); einschlag(S, w, p.id, p.x, p.y, n, !p.fest); }
      if (w.scheibe && S.zeit % 15 === 7) imKreis(p.x, p.y, w.radius, e => { treffen(S, e, p.id, ev, { mal: w.scheibe, farbe: 'feuer' }); });
    },
    prisma(S, p, w, ev) {   // Der Strahl bricht sich immer im selben Abstand und wandert mit dem Zeiger, ohne jemanden zu suchen
      p.x = S.x; p.y = S.y; p.n = w.anzahl; p.w = zeiger(S, UMLAUF.prisma) + (p.ab || 0);
      const x = S.x + Math.cos(p.w) * KRISTALL, y = S.y + Math.sin(p.w) * KRISTALL; tragen(S, p, w, x, y);
      if (S.zeit % PULS) return;
      const traf = new Set(), je = (x, y, r, lang, breit, mehr) => aufStrecke(S, x, y, r, lang, breit, e => { if (traf.has(e)) return; traf.add(e); treffen(S, e, p.id, ev, mehr); });
      je(S.x, S.y, p.w, KRISTALL, w.radius);
      for (let i = 0; i < p.n; i++) {
        const mehr = { mal: 0.7 }, r = faecher(p, i), l = w.zweig ? ZWEIG : BRUCH; if (w.bunt) { mehr.farbe = FARBTON[i % 4]; mehr.wirkt = G.Zauber.faerben(Object.assign({}, w), mehr.farbe, 1 + S.W.dauer); }
        je(x, y, r, l, w.radius * 0.8, mehr);
        if (w.zweig) for (const k of [-1, 1]) je(x + Math.cos(r) * l, y + Math.sin(r) * l, r + k * GABEL, ZWEIG, w.radius * 0.7, { mal: w.zweig });   // Kaleidoskop: Dort verzweigt sich jede Farbe
      }
      einschlag(S, w, p.id, x, y, traf.size);
    },
    hieb(S, p, w, ev) {
      mitgehen(S, p); if (p.los) return;
      p.los = true; ev.push({ a: 'hieb' });
      let n = 0; imKreis(p.x, p.y, w.radius, e => { if (Math.abs(drehen(p.w, zu(p, e))) < 1.25 || laenge(e.x - p.x, e.y - p.y) < 28) { n++; treffen(S, e, p.id, ev); } });
      einschlag(S, w, p.id, p.x, p.y, n, !p.fest);
    },
    kranz(S, p, w, ev) {
      mitgehen(S, p); p.w += 3.1 * (w.schnell || 1) * p.sinn * DT; tragen(S, p, w);
      if (S.zeit % PULS === 0) { let n = 0; for (let i = 0; i < w.anzahl; i++) { const a = p.w + i / w.anzahl * KREIS; n += flaeche(S, p.x + Math.cos(a) * w.radius, p.y + Math.sin(a) * w.radius, KLINGE, p.id, ev); } einschlag(S, w, p.id, p.x, p.y, n, !p.fest); }
      if (w.mahlt && !p.fest) imKreis(S.x, S.y, w.radius + 105, e => {   // Klingenmühle: hinein in die Klingen, von außen wie von innen
        const dx = e.x - S.x, dy = e.y - S.y, d = laenge(dx, dy) || 1; ziehen(e, S.x + dx / d * w.radius, S.y + dy / d * w.radius, w.mahlt, 0);
      });
      if (w.ausfall && p.rest <= 0) for (let i = 0; i < w.anzahl; i++) { const a = p.w + i / w.anzahl * KREIS; seele(S, p.id, S.x + Math.cos(a) * w.radius, S.y + Math.sin(a) * w.radius, { vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, mal: w.ausfall, bild: 'schwert' }); }
    },
    sichel(S, p, w, ev) {
      if (!p.zurueck) {
        p.vx *= 0.955; p.vy *= 0.955; tragen(S, p, w);
        if (p.t > 0.8) {
          p.zurueck = true; einschlag(S, w, p.id, p.x, p.y, p.traf.length); p.traf = [];
          if (w.splitter && !p.splitter) { const a = Z.zwischen(S, 0, KREIS); for (let k = 0; k < w.splitter; k++) { const r = a + k / w.splitter * KREIS; dazu(S, 'sichel', p.id, { x: p.x, y: p.y, vx: Math.cos(r) * 340, vy: Math.sin(r) * 340, rest: 3, t: 0.8 - w.weit, zurueck: false, traf: [], splitter: true }); } ev.push({ a: 'splittert', x: p.x, y: p.y }); }
        }
      } else {
        const dx = S.x - p.x, dy = S.y - p.y, d = laenge(dx, dy) || 1, v = Math.min(430, 90 + (p.t - 0.8) * 620); p.vx = dx / d * v; p.vy = dy / d * v; if (d < 26) p.rest = 0;
      }
      flug(S, p, w.radius * (p.splitter ? 0.62 : 1), ev, { x: p.x, y: p.y, mal: p.splitter ? 0.5 : 1 });
    },
    mond(S, p, w, ev) {
      p.r += 290 / p.dauer * DT; p.w += (3.6 - p.r / 200) * DT; if (p.t > 1) { p.t = 0; einschlag(S, w, p.id, p.x, p.y, p.traf.length); p.traf = []; }
      p.vx = p.vy = 0; p.x = S.x + Math.cos(p.w) * p.r; p.y = S.y + Math.sin(p.w) * p.r; flug(S, p, w.radius, ev);
    },
    // ---------- Was Linsen und Vollendungen auf eigene Faust tun ----------
    bann(S, p, w, ev) {   // zeichnet sich erst in den Boden und bricht dann aus
      if (p.folgt) { p.x = S.x; p.y = S.y; }
      if (p.rest > 0) return;
      imKreis(p.x, p.y, p.r, e => { treffen(S, e, p.id, ev, { mal: w.bann * p.mal / w.schaden }); stossen(e, S.x, S.y, Math.max(50, p.r + 30 - laenge(e.x - p.x, e.y - p.y))); });
      ev.push({ a: 'bann', x: p.x, y: p.y, r: p.r, id: p.id });
    },
    strudel(S, p, w, ev) {
      if (p.folgt) { p.x = S.x; p.y = S.y; }
      imKreis(p.x, p.y, p.r * 1.15, e => { ziehen(e, p.x, p.y, 135, p.nah || 16); });
      if (p.t >= 0.4) { p.t = 0; const mehr = { mal: w.strudel / w.schaden, wirkt: Object.assign({}, w, { stoss: 0 }) }; imKreis(p.x, p.y, p.r, e => { treffen(S, e, p.id, ev, mehr); }); }
    },
    seele(S, p, w, ev) {
      let z = null;
      if (p.dauer == null) p.dauer = p.rest;
      if (p.t > 0.3) {
        if (p.heim) z = S; else {
          z = p.ziel ? S.gegner.find(e => e.nr === p.ziel && e.leben > 0) : null;
          if (!z) { const l = nachbarn(p.x, p.y, 240, 5, p.traf); z = l.length ? Z.waehle(S, l) : null; p.ziel = z ? z.nr : 0; }
        }
        if (z) { const dx = z.x - p.x, dy = z.y - p.y, d = laenge(dx, dy) || 1, v = p.heim ? 430 : 340; p.vx += (dx / d * v - p.vx) * 0.2; p.vy += (dy / d * v - p.vy) * 0.2; }
      }
      p.x += p.vx * DT; p.y += p.vy * DT;
      if (!z || laenge(z.x - p.x, z.y - p.y) > (p.heim ? 24 : z.r + 13)) return;
      if (p.heim) { S.leben = Math.min(S.W.leben, S.leben + p.heim); ev.push({ a: 'erloest', x: S.x, y: S.y }); p.heim = 0; return; }
      if (p.wirkt) {   // der Geist der Seelenlinse vergeht und wirkt dabei den Zauber
        p.rest = 0; kraft = w.seele || 0; if (kraft) NACHHALL[w.art](S, kleiner(w), p.id, z.x, z.y, zu(S, z), 1 + S.W.dauer, z, ev); kraft = 1; return;
      }
      p.traf.push(z.nr); p.ziel = 0; treffen(S, z, p.id, ev, { mal: p.mal, x: p.x, y: p.y }); if (--p.noch <= 0) p.rest = 0;
    }
  };
  const GABEL = 0.5;                                      // so weit spreizen sich die Zweige des Kaleidoskops
  const radtempo = w => w.breit ? 2.5 : 1.7;              // wie schnell sich das Sonnenrad dreht
  // Richtung des i-ten gebrochenen Strahls
  const faecher = (p, i) => p.w + (i - (p.n - 1) / 2) * Math.min(0.26, 1.6 / p.n);

  // Zwillingslinse: Nach jedem dritten Einsatz folgt fast sofort ein vierter, der nicht mitzählt
  const nochmal = (S, id) => (S.folge[id] = ((S.folge[id] || 0) + 1) % 4) === 3;
  const pause = (S, w, id) => w.zwilling && nochmal(S, id) ? 0.25 : w.takt;

  // Bannlinse und Strudellinse haben ihren eigenen Takt. Ist er um, wartet das Pentagramm auf den nächsten Treffer, siehe einschlag()
  // S.seelen: so viele Schritte, bis der nächste Geist aufsteigen kann
  function nebenher(S, w, id) { if (S.seelen[id] > 0) S.seelen[id]--; for (const n of ['bann', 'strudel']) if (w[n]) { const k = n + ':' + id; S.takt[k] = Math.max(-2, (S.takt[k] == null ? 1.5 : S.takt[k]) - DT); } }
  // Strudellinse: Bevor der Zauber zuschlägt, reißt dort, wo er hinschlägt, ein Strudel auf und zieht zusammen, was er dann trifft
  // Mit der Bannlinse im selben Zauber wechseln sie sich ab: Das Pentagramm kommt frühestens, wenn der halbe Takt des Strudels um ist
  const oeffnen = (S, w, id, ev, mehr) => {
    S.takt['strudel:' + id] = w.strudeltakt; if (w.bann) S.takt['bann:' + id] = w.strudeltakt / 2;
    dazu(S, 'strudel', id, Object.assign({ rest: w.strudeldauer, dauer: w.strudeldauer }, mehr)); ev.push({ a: 'strudel' });
  };
  const RINGSUM = ['frostwelle', 'scherbenfrost', 'geisterklinge'];
  function strudeln(S, w, id, ev) {
    const k = 'strudel:' + id; if (!w.strudel || w.traegt || S.takt[k] > 0) return;
    if (w.art === 'eispanzer') {   // ringsum, von weit her, aber nie bis zu ihr
      if (!naechste(S, 1, w.radius + 110).length) return;
      oeffnen(S, w, id, ev, { r: w.radius + 110, nah: w.radius * 0.55, folgt: true }); return;
    }
    if (w.art === 'lichtstrahl') {   // auf der Bahn des Strahls, wenn dort jemand ist
      const r = vorn(S), x = S.x + Math.cos(r) * 170, y = S.y + Math.sin(r) * 170; let da = false; imKreis(x, y, w.strudelkreis, () => da = true);
      if (da) oeffnen(S, w, id, ev, { x, y, r: w.strudelkreis }); return;
    }
    const rund = RINGSUM.includes(w.art), o = w.art === 'donnerkeil' ? zuSehen(S, 620).reduce((a, e) => !a || e.leben > a.leben ? e : a, null) : gedraenge(S, 1, w.strudelkreis, rund ? w.radius + 80 : 340)[0]; if (!o) return;
    const q = rund ? Math.min(1, w.radius * 0.7 / (laenge(o.x - S.x, o.y - S.y) || 1)) : 1;   // was rundum wirkt, zieht sie in seine Reichweite
    oeffnen(S, w, id, ev, { x: S.x + (o.x - S.x) * q, y: S.y + (o.y - S.y) * q, r: w.strudelkreis });
  }
  const einsetzen = (S, w, id, ev) => EINSATZ[w.art](S, w, id, ev) ? pause(S, w, id) : 0.15;   // die Zeit bis zum nächsten

  function zaubern(S, ev) {
    for (const id in S.W.zauber) {
      const w = S.W.zauber[id];
      nebenher(S, w, id);
      if (w.art === 'eispanzer') { panzern(S, w, id, ev); continue; }
      S.takt[id] = (S.takt[id] == null ? 0.4 : S.takt[id]) - DT; if (S.takt[id] <= ANSAUGEN) strudeln(S, w, id, ev);
      if (S.takt[id] <= 0) S.takt[id] = einsetzen(S, w, id, ev);
    }
  }
  // Der Eispanzer wird nicht geworfen: Er wächst Schicht um Schicht nach. Ist er ganz, schickt er im selben Takt je Schicht eine Frostwelle los.
  // Solange eine Schicht hält, friert, wer nahe kommt
  function panzern(S, w, id, ev) {
    S.takt[id] = (S.takt[id] == null ? 0.8 : S.takt[id]) - DT; if (S.takt[id] <= ANSAUGEN) strudeln(S, w, id, ev);
    if (S.takt[id] <= 0) {
      if (S.panzer < w.anzahl) { S.panzer++; S.takt[id] = w.takt; ev.push({ a: 'panzer' }); } else S.takt[id] = einsetzen(S, w, id, ev);
    }
    S.panzer = Math.min(S.panzer, w.anzahl);
    if (S.panzer && S.zeit % 15 === 5) { const wirkt = Object.assign({}, w, { starr: 0, langsam: 0.8 }); let n = 0; imKreis(S.x, S.y, WEHR * (1 + S.W.weite), e => { n++; treffen(S, e, id, ev, { mal: 0.3, wirkt }); }); einschlag(S, w, id, S.x, S.y, n, true); }
  }
  // Fängt einen Treffer ab, wenn eine Schicht da ist
  function abfangen(S, ev) {
    const id = 'frostwelle', w = S.W.zauber[id];
    if (!S.panzer || !w) return false;
    const neu = pause(S, w, id); S.panzer--; S.takt[id] = S.takt[id] > 0 ? Math.min(S.takt[id], neu) : neu;
    EINSATZ.eispanzer(S, w, id, ev); ev.push({ a: 'zerspringt', x: S.x, y: S.y, r: w.radius });
    scherben(S, id, S.x, S.y, w.scherben || 0, 1.1, 0.7, 5, []);
    if (w.wall) {   // nur einer steht: Wächst der nächste, schmilzt der alte
      for (const p of S.wirkungen) if (p.art === 'wall') p.rest = Math.min(p.rest, 0.3);
      const r = w.radius * 0.9; dazu(S, 'wall', id, { r, rest: w.wall, dauer: w.wall });
      imKreis(S.x, S.y, r + 10, e => { stossen(e, S.x, S.y, r + 48 - laenge(e.x - S.x, e.y - S.y)); });
    }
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

  // Seelenlinse: Ist ihr Takt um, steigt der Nächste, den ihr Zauber besiegt, als Geist auf und wirkt ihn beim nächsten Gegner noch einmal, siehe NACHHALL. Erlösung: jeder, der in der Quelle fällt
  function beseelen(S, e, ev) {
    const id = e.von, w = S.W.zauber[id]; if (!w || !w.seele) return;
    const erloest = !!w.erloest && S.wirkungen.some(p => p.art === 'becken' && laenge(e.x - p.x, e.y - p.y) < w.radius + e.r);
    if (!erloest) { if (S.seelen[id] > 0) return; S.seelen[id] = Math.round(w.seelentakt / DT); }
    seele(S, id, e.x, e.y, { wirkt: true, heim: erloest ? w.erloest : 0, bild: 'geist' }); ev.push({ a: 'seele', x: e.x, y: e.y });
  }

  function laufen(S, ev) {
    S.quellt = 0;
    const n = S.wirkungen.length;   // was jetzt dazukommt, beginnt im nächsten Schritt
    for (let i = 0; i < n; i++) {
      const p = S.wirkungen[i], w = werteVon(S, p);
      if (!w) { p.rest = 0; continue; }
      if (p.warte > 0) { p.warte -= DT; if (p.mit || p.zx != null || p.traf) { p.x = S.x; p.y = S.y; } p.ax = p.x; p.ay = p.y; continue; }
      p.ax = p.x; p.ay = p.y; if (p.w != null) p.aw = p.w;
      p.rest -= DT; p.t += DT;
      kraft = p.klein ? w.seele || 0.5 : 1; LAUF[p.art](S, p, w, ev); kraft = 1;
    }
    S.wirkungen = S.wirkungen.filter(p => p.rest > 0);
    if (S.quellt) S.leben = Math.min(S.W.leben, S.leben + S.quellt * DT);
  }

  G.Wirken = { EINSATZ, LAUF, NACHHALL, STRAHL, KRISTALL, BRUCH, ZWEIG, GABEL, WEHR, SEELEN, GEISTER, werteVon, faecher, radtempo, zaubern, laufen, abfangen, zerspringen, beseelen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
