// Was die Zauber tun. EINSATZ: eine Gestalt wird gewirkt und setzt Wirkungen ins Feld. LAUF: was eine Wirkung je Zeitschritt tut.
// Alle Wirkungen stehen in S.wirkungen: { art, id: Grundzauber, x, y, rest: Sekunden, warte: Sekunden bis zum Beginn … }.
// Schaden und Umkreis lesen sie immer frisch aus S.W, eine neue Stufe gilt also sofort. Was nur Linsen tun, steht in linsen.js.
(function (G) {
  'use strict';
  const F = G.Feld, L = G.Linsen, { DT, SICHT_X, SICHT_Y, laenge, imKreis, naechste, nachbarn, zuSehen, stossen, treffen } = F, { einschlag, tragen, offenerStrudel } = L;
  const KREIS = Math.PI * 2, KRISTALL = 110;   // so weit draußen steht der Kristall des Prismas
  // Feste Bahnen: immer dieselben Richtungen, Einsatz für Einsatz reihum. Wohin die Zauberin läuft, spielt keine Rolle (vom Nutzer).
  // Gewitterwolke (vom Nutzer): Sie kreist um die Zauberin und zieht dabei ihren Kreis weiter und wieder enger. bahn: mittlerer Abstand, hub: so viel näher und weiter, atem: Sekunden
  // von nah zu nah. Ein Umlauf dauert etwas länger, darum kommt sie jedes Mal an einer anderen Stelle nah vorbei. UMLAUF: ihr Tempo in Bogenmaß je Sekunde
  const WOLKE = { bahn: 200, hub: 70, atem: 7.2 }, UMLAUF = KREIS / 9;
  // S.stelle: wohin der nächste Einsatz eines Zaubers geht, der reihum geht, in Grad von oben im Uhrzeigersinn. Sie bleibt bei jeder neuen Stufe und Evolution (vom Nutzer): Er macht dort weiter, wo er war.
  // Ändert sich dabei der Schritt, gilt die nächste Stelle, die ins neue Muster passt, höchstens einen halben Schritt daneben. weiter: danach, schritt: um so viel
  const stelle = (S, id, schritt) => Math.round((S.stelle[id] || 0) / schritt) * schritt, ab = grad => grad * KREIS / 360 - KREIS / 4;
  const weiter = (S, id, schritt) => { S.stelle[id] = (stelle(S, id, schritt) + schritt) % 360; };
  // Alle Salven der Sonnenuhr beginnen genau auf einer der zwölf Stunden, die Strahlen des Prismas stehen darauf. Die erste ist oben, jeder Einsatz rückt eine Stunde weiter.
  // Fünf Sonnen je Salve füllen genau den Weg bis zur nächsten Stunde
  const STUNDE = 30;
  // Das zweite Muster, der Sprung (welcher Zauber welches nimmt, steht in CLAUDE.md): Was zugleich losgeht, steht gleichmäßig ringsum, der nächste Einsatz genau in den Lücken dazwischen. Eines allein oder zwei
  // gegenüber gehen in Schritten von 45 Grad, sonst kämen sie nie in die Schrägen. Es zählen die Einsätze, nicht die Zeit, darum ändert kein Tempo die Stellen. n: wie viele zugleich
  const sprung = n => n > 2 ? 180 / n : 45;
  const wuerfe = (S, id, n, fn, schritt = sprung(n)) => { const a = ab(stelle(S, id, schritt)); weiter(S, id, schritt); for (let i = 0; i < n; i++) fn(a + i / n * KREIS, i); };
  // Leuchtfeuer, ein Leuchtturm: Strahlen gibt es nur im Paar, einander gegenüber. Seine Kegel reichen bis zum Bildrand
  const strahlen = w => w.turm ? w.anzahl * 2 : 1;
  // Donnerschritt: Jeder Einsatz geht auf die nächste Diagonale im Uhrzeigersinn, zuerst nach rechts oben
  const diagonale = (S, id) => ((S.folge[id] || 0) % 4 * 2 - 1) * KREIS / 8;
  // Wohin der Donnerschritt, die Sonnenuhr und ihre Evolutionen als Nächstes gehen
  const schritt = w => w.turm ? sprung(strahlen(w)) : STUNDE, richtung = (S, w, id) => w.form === 'klingensturm' ? Math.atan2(S.ly, S.lx) : w.form === 'weihwasser' ? guss(S, w, id).a : w.schritte ? diagonale(S, id) : ab(stelle(S, id, schritt(w)));
  const bisZumRand = r => Math.min(SICHT_X / Math.max(0.01, Math.abs(Math.cos(r))), SICHT_Y / Math.max(0.01, Math.abs(Math.sin(r)))) + 45;
  const kegel = (w, weit) => w.radius * (0.4 + 0.6 * Math.max(0, weit) / SICHT_X);   // halbe Breite: schmal an der Lampe, am seitlichen Bildrand so breit wie der Umkreis
  const zeiger = (S, tempo) => S.zeit * DT * tempo;
  const FAECHER = 2.6;   // so breit streuen die Mondsplitter, von der Zauberin fort
  const ZANGE = 185, WOGE = 235, SPLITTER = 330;          // so weit draußen beginnen die Wogen der Sturmflut, Tempo von Wogen und Eissplittern
  const BRICHT = 0.85;                                    // Nach so vielen Sekunden wirkt die Linse einer Woge, also immer am selben Ort und noch im Bild, auch wenn sie danach weiter rollt
  const VORHANG = { ab: 250, tempo: 115, tief: 62 };      // Polarlicht: so weit hinter ihr beginnt es, Tempo, halbe Tiefe
  const SCHWUNG = 20;                                     // Geisterklinge: so viele Grad schwingt sie je Schritt, ein weiterer Bogen dauert also länger
  const SPIRALE = { ab: 40, hinaus: 66, tempo: 155 };     // Feuersturm: so weit weg beginnt ein Wirbel, so schnell zieht er hinaus, sein ganzes Tempo
  const SCHWERT = { tempo: 520, breit: 100, klein: 0.66, riesig: 1.36 };  // Klingensturm: mittleres Tempo, so breit ist das Band, vom Kleinsten bis zum Größten
  // Kaleidoskop: je Muster drei Kränze aus Rauten, [Abstand, um wie viel versetzt, dazu gedreht um den Winkel, liegt sie quer, wie groß], Abstand und Versatz gemessen am Umkreis und an der Lücke.
  // Der Reihe nach: versetzt, Blüte im Kranz (vom Nutzer: Blätter, außen dazwischen Paare, deren Spitzen sich berühren), Spirale, Gabeln. SCHERBE: Größe einer jeden, nach außen wachsen sie ein wenig
  const MUSTER = [[[0.485, 0], [0.68, 0.5], [0.87, 0]], [[0.58, 0, 0, 0, 1.1], [0.85, 0.5, -0.188, 1, 1.05], [0.85, 0.5, 0.188, 1, 1.05]], [[0.485, 0], [0.68, 0.25], [0.87, 0.5]], [[0.485, 0], [0.86, 0.18], [0.86, -0.18]]], SCHERBE = 0.14;
  const AUSLAUF = 0.475;                                  // Mondsichel: Sie wird immer langsamer und kommt so weit, wie sie mit ihrem ersten Tempo in dieser Zeit flöge
  const MONDE = { frei: 70, aussen: 330, tempo: 60 }, mondInnen = w => MONDE.frei + w.radius;   // Doppelmond: Die Monde beginnen gerade außerhalb des Platzes, der der Zauberin und ihren Hüllen gehört, ziehen immer gleich schnell bis aussen und kehren dort um, wenn ihre Dauer noch reicht
  // Umlauf: Räder aus Licht drehen sich ruhig (RAD, 5 Sekunden je Runde), Klingen etwas schneller, alle gleich (SCHNITT, 4 Sekunden je Runde)
  const RAD = KREIS / 5, SCHNITT = KREIS / 4, ROLLT = 178;   // ROLLT: Tempo der Walzen im Flammenkreis, auch 5 Sekunden je Runde
  const ANSAUGEN = 0.45;                                  // so lange zieht ein Strudel, bevor der Zauber hineinschlägt
  const SONNE = { tempo: 360, faecher: KREIS / 60 };      // Sonnenuhr: Tempo einer Sonne, um so viel weiter fliegt jede als die vor ihr
  const PULS = 5, KLINGE = 27, SPALT = 0.4;               // Ein Strahl von Prisma und Leuchtfeuer trifft alle 5 Schritte, KLINGE: halbe Länge der kreisenden Schwerter, SPALT: so lange brodelt ein Geysir
  const VOLL = 140;                                       // sind so viele Wirkungen im Feld, wirft kein Wirbel mehr Glut

  const dazu = (S, art, id, mehr) => {
    const p = Object.assign({ art, id, x: S.x, y: S.y, ax: 0, ay: 0, t: 0, rest: 1, warte: 0 }, mehr);
    p.ax = p.x; p.ay = p.y; S.wirkungen.push(p);
    return p;
  };
  // Ein Schwert des Klingensturms, bevor es losfliegt: an seinem Platz im Band, quer zur Richtung, in die sie gerade läuft oder zuletzt lief
  function ausrichten(S, p) { const v = p.v || SCHWERT.tempo; p.vx = S.lx * v; p.vy = S.ly * v; p.ax = p.x = S.x - S.ly * p.quer; p.ay = p.y = S.y + S.lx * p.quer; }
  // Trifft alle im Umkreis und sagt, wie viele es waren
  const flaeche = (S, x, y, r, id, w, ev, mehr) => { let n = 0; imKreis(x, y, r, e => { n++; treffen(S, e, id, w, ev, mehr); }); return n; };
  // Darf die Wirkung p den Gegner e jetzt treffen? Wenn ja, ist er danach für sie gesperrt. p.bis: bis zu welchem Zeitschritt, je Gegner
  function frei(S, p, e, art = p.art) {
    const alle = p.bis || (p.bis = {}), k = art === p.art ? e.nr : art + e.nr; if (alle[k] > S.zeit) return false;
    alle[k] = S.zeit + G.Zauber.SPERRE[art]; return true;
  }
  // Wie flaeche, aber für alles, was stehen bleibt oder weiterzieht: trifft nur, wer gerade nicht gesperrt ist
  const zone = (S, x, y, r, p, w, ev, mehr, art) => { let n = 0; imKreis(x, y, r, e => { if (frei(S, p, e, art)) { n++; treffen(S, e, p.id, w, ev, mehr); } }); return n; };
  // Was um die Zauberin herum wirkt, geht mit ihr. Was ein Geist gewirkt hat, bleibt, wo es ist
  const mitgehen = (S, p) => { if (!p.fest) { p.x = S.x; p.y = S.y; } };
  const zu = (S, o) => Math.atan2(o.y - S.y, o.x - S.x);
  const drehen = (von, nach) => { let d = (nach - von) % KREIS; if (d > Math.PI) d -= KREIS; if (d < -Math.PI) d += KREIS; return d; };
  // Feuervögel und Geister: steigen auf, der erste nach oben, weitere daneben, und jagen einen nach dem anderen, immer den Nächsten, den noch kein anderer jagt. bild: wie sie aussehen,
  // mal: Teil des Zauberschadens, noch: so viele treffen sie, wirkt: ein Geist der Seelenlinse
  function jaeger(S, id, x, y, mehr) {
    let n = 0; for (const p of S.wirkungen) if (p.art === 'jaeger') n++;
    if (n >= L.HOECHSTENS.jaeger) return null;
    const a = (n % 6) * KREIS / 6 - KREIS / 4; return dazu(S, 'jaeger', id, Object.assign({ x, y, vx: Math.cos(a) * 80, vy: Math.sin(a) * 50 - 70, rest: 3.2, noch: 3, ziel: 0, traf: [] }, mehr));
  }
  // mal: Teil des Zauberschadens, nass: Wasser statt Feuer
  const feldLegen = (S, id, x, y, r, dauer, mal, nass, klein) => dazu(S, 'feld', id, { x, y, r, rest: dauer, dauer, mal, nass: !!nass, klein: !!klein });
  // Was sich bewegt, zieht eine Spur aus Feldern hinter sich her. Steht es fast, kommt keines dazu
  // abstand: so weit liegen die Flächen auseinander
  // Ist das Feld übervoll, legt niemand noch mehr Boden darüber
  const UEBERVOLL = 300;
  function spur(S, p, r, dauer, mal, nass, abstand) {
    if (S.wirkungen.length > UEBERVOLL) return;
    if (p.sx != null && laenge(p.x - p.sx, p.y - p.sy) < (abstand || r * 0.9)) return;
    p.sx = p.x; p.sy = p.y; feldLegen(S, p.id, p.x, p.y, r, dauer, mal, nass, p.klein);
  }
  // Eissplitter nach allen Seiten, immer in dieselben Richtungen, der erste nach oben: So weiß man vor jedem Einsatz, wo man stehen muss
  function splittern(S, id, x, y, n, mehr) { for (let i = 0; i < n; i++) { const w = (i / n - 0.25) * KREIS; dazu(S, 'splitter', id, Object.assign({ x, y, vx: Math.cos(w) * SPLITTER, vy: Math.sin(w) * SPLITTER, traf: [], mal: 1 }, mehr)); } }

  // Weihwasser, eine Muschel (vom Nutzer): Ein Fläschchen nach dem anderen fällt im Uhrzeigersinn, das erste weit draußen, jedes weitere näher und kleiner. Nichts dreht sich, die Becken bleiben liegen.
  // Jede neue Muschel beginnt 45 Grad weiter rechts herum, die erste oben (vom Nutzer). Nur die äußeren Flächen wachsen mit den Stufen: Zuerst bleiben Lücken, am Ende ist die Muschel geschlossen.
  // plaetze: Würfe je Muschel, grad: von einem zum nächsten, innen: So viel vom Abstand bleibt beim letzten, umkreis: Umkreis des letzten als Teil des größten Abstands, weiter: von einer Muschel zur nächsten
  const MUSCHEL = { plaetze: 8, grad: 56, innen: 0.42, umkreis: 0.28, weiter: 45 }, PLATZ = MUSCHEL.weiter / MUSCHEL.plaetze;   // PLATZ: So zählt S.stelle die Würfe, nach 360 steht wieder der erste oben
  const guss = (S, w, id, i = 0) => {
    const wurf = Math.round(stelle(S, id, PLATZ) / PLATZ) + i, n = wurf % MUSCHEL.plaetze, k = n / (MUSCHEL.plaetze - 1);
    return { a: ab((wurf - n) * PLATZ + n * MUSCHEL.grad), weit: w.kreis * MUSCHEL.innen ** k, gross: (MUSCHEL.umkreis * w.kreis / w.radius) ** k };
  };
  // Geysire (vom Nutzer): drei feste Kreise um die Zauberin, reihum von innen nach außen. Zusammen liegen sie wie Bienenwaben und decken die ganze Fläche.
  // [wie oft der Abstand des innersten, um welchen Teil einer Lücke gedreht], der erste Geysir jedes Kreises steht oben oder gleich rechts davon
  const QUELLEN = [[1, 0], [Math.sqrt(3), 0.5], [2, 0]];
  const WELLE = 490;   // so schnell läuft jede Frostwelle hinaus. Mehr Umkreis heißt: Sie läuft länger, nicht schneller
  // Der Nächste, der Zweitnächste und so weiter. Sind es weniger als n, beginnt es von vorn
  function nahe(S, id, n, weite) { const da = naechste(S, n, weite), l = da.length ? Array.from({ length: n }, (_, i) => da[i % da.length]) : [], o = offenerStrudel(S, id); if (o && l.length) l[0] = o; return l; }
  // Wer am meisten Leben übrig hat, zuerst, bei Gleichstand der Älteste
  const staerkste = (S, weite) => zuSehen(S, weite).sort((a, b) => b.leben - a.leben), KRANZ = 1.6;   // so viele Umkreise ist der Kranz der Sterne weit
  // Zwei Wogen rollen in voller Breite auseinander. Ab drei beginnen sie schmal und gehen so schnell auf, dass sie als Ring um die
  // Zauberin geschlossen bleiben, ohne dass ihre Enden übereinander liegen. keil: um wie viel sie je Schritt Weg wachsen, 0: gar nicht. SCHMAL: so breit, als wären sie schon so weit gerollt
  const SCHMAL = 20, keil = n => n > 2 ? Math.tan(Math.PI / n) : 0, breite = (p, w) => p.keil ? Math.min(w.radius, Math.max(SCHMAL, (p.dauer - p.rest) * WOGE) * p.keil) : w.radius;
  // Was breit übers Feld zieht, geht einzeln reihum nach oben, rechts, unten und links, zu zweit im Wechsel waagerecht und senkrecht (vom Nutzer). Ab drei steht es ringsum, der nächste Einsatz in den Lücken
  const kreuz = (S, id, n, fn) => wuerfe(S, id, n, fn, n > 2 ? sprung(n) : 90);
  // Wogen: Zwei beginnen waagerecht. Von einem Paar zählt nur, ob es waagerecht (90) oder senkrecht (0) steht. So geht eine nach oben, wenn die dritte den Ring schließt
  const wogen = (S, w, id, fn) => { if (S.stelle[id] == null) S.stelle[id] = w.anzahl > 2 ? 0 : 90; kreuz(S, id, w.anzahl, fn); if (w.anzahl === 2) S.stelle[id] %= 180; };
  // Was um sie kreist, hat seinen Platz in der Runde (ab). Steht noch etwas von früheren Einsätzen, kommt das neue mitten in die größte Lücke, so
  // sieht man jedes. Sonst geht es dort weiter, wo das letzte gerade endet. n: wie viele ein Einsatz bringt, sie teilen sich die Runde gleichmäßig. sonst: wo das allererste beginnt
  function luecke(S, art, n, bald = 0.3, sonst = 0, nur = () => true) {   // bald: Was in dieser Zeit endet, zählt nicht mehr mit. nur: welche davon zählen
    const je = KREIS / n, da = S.wirkungen.filter(p => p.art === art && p.ab != null && !p.klein && p.rest > 0 && nur(p)), steht = da.filter(p => p.rest > bald);
    if (!steht.length) return da.length ? da[da.length - 1].ab : sonst;
    const l = steht.map(p => (p.ab % je + je) % je).sort((a, b) => a - b); let ab = 0, breit = 0;
    l.forEach((a, i) => { const d = (i + 1 < l.length ? l[i + 1] : l[0] + je) - a; if (d > breit + 1e-6) { breit = d; ab = a + d / 2; } });
    return ab % je;
  }
  const schwerter = (p, w) => w.anzahl + (p.teil < 1 ? 0 : w.aussen);   // so viele trägt ein Kranz der Klingenmühle
  // Ein Blitz springt vom Gegner e aus weiter. weg: woher er kommt
  function kette(S, w, id, e, weg, ev) {
    const traf = [];
    for (let k = 0; k <= w.spruenge && e; k++) { weg.push([e.x, e.y]); traf.push(e.nr); treffen(S, e, id, w, ev); e = nachbarn(e.x, e.y, w.radius, 1, traf)[0]; }
    ev.push({ a: 'kette', weg }); return traf.length;
  }

  // Nur wer Gegner sucht, wartet auf sie: Findet er keinen, gibt er false zurück und versucht es gleich wieder. Alle anderen wirken immer weiter, auch wenn niemand da ist
  const EINSATZ = {
    // ---------- Feuer ----------
    feuerball(S, w, id, ev) {
      const orte = nahe(S, id, w.anzahl, 340); if (!orte.length) return false;   // geradeaus dorthin, wo der Gegner gerade steht
      orte.forEach((e, i) => { const n = Math.max(0.1, laenge(e.x - S.x, e.y - S.y) / 400); dazu(S, 'ball', id, { zx: e.x, zy: e.y, rest: n, dauer: n, warte: i * 0.1 }); });
      ev.push({ a: 'wurf', element: 'feuer' });
    },
    sternenfall(S, w, id) {
      // Der erste Stern fällt auf den Stärksten in ihrer Nähe, die übrigen reihum im Kranz um ihn. Er verwüstet die Fläche, der Donnerkeil trifft den Einzelnen
      const m = offenerStrudel(S, id) || staerkste(S, 220)[0]; if (!m) return false; const ab = Math.atan2(m.y - S.y, m.x - S.x), r = w.radius * KRANZ;
      for (let i = 0; i < w.anzahl; i++) { const a = ab + (i - 1) / Math.max(1, w.anzahl - 1) * KREIS, d = i ? r : 0; dazu(S, 'stern', id, { x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d, rest: 0.5, dauer: 0.5, warte: i * 0.09 }); }
    },
    feuerwalze(S, w, id, ev) {
      wuerfe(S, id, w.anzahl, r => { dazu(S, 'walze', id, { hin: r, vx: Math.cos(r) * 145, vy: Math.sin(r) * 145, rest: w.dauer, dauer: w.dauer, t: 0.2 }); });
      ev.push({ a: 'wurf', element: 'feuer' });
    },
    feuersturm(S, w, id, ev) {
      wuerfe(S, id, w.anzahl, r => { dazu(S, 'wirbel', id, { mx: S.x, my: S.y, hin: r, vx: 0, vy: 0, rest: w.dauer, dauer: w.dauer, t: 0.2 }); });
      ev.push({ a: 'wurf', element: 'feuer' });
    },
    flammenkreis(S, w, id, ev) {
      const z = zeiger(S, ROLLT / w.kreis), l = luecke(S, 'walze', w.anzahl, 0.3, ab(S.stelle[id] || 0) - z); for (let i = 0; i < w.anzahl; i++) dazu(S, 'walze', id, { mx: S.x, my: S.y, ab: l, w: z + l + i / w.anzahl * KREIS, rest: w.dauer, dauer: w.dauer });   // der Ring bleibt um diese Stelle
      ev.push({ a: 'wurf', element: 'feuer' });
    },
    // ---------- Eis ----------
    frostwelle(S, w, id, ev) {
      for (let i = 0; i < w.anzahl; i++) dazu(S, 'welle', id, { r: 0, warte: i * w.takt / w.anzahl, mit: true });   // gleichmäßig über den Cooldown verteilt (vom Nutzer), dicht hintereinander sah man nur eine
    },
    scherbenfrost(S, w, id, ev) { dazu(S, 'kettenfrost', id, { r: 0, sprung: 0, uhr: 0, eis: [], alt: [], seit: 9 }); ev.push({ a: 'welle' }); },
    eispanzer(S, w, id, ev) {
      splittern(S, id, S.x, S.y, w.anzahl, Object.assign({ rest: w.dauer, dauer: w.dauer, durch: 3, zurueck: false }, w.spiegel ? { mx: S.x, my: S.y } : null));
      if (w.wall) {   // Eisfestung: Es steht immer nur ein Wall, der alte schmilzt. Wer drinnen ist, wird hinausgeschleudert
        for (const p of S.wirkungen) if (p.art === 'wall') p.rest = Math.min(p.rest, 0.3);
        dazu(S, 'wall', id, { r: w.wallkreis, rest: w.wall, dauer: w.wall });
        imKreis(S.x, S.y, w.wallkreis + 10, e => { stossen(e, S.x, S.y, w.wallkreis + 48 - laenge(e.x - S.x, e.y - S.y)); });
      }
      ev.push({ a: 'welle' });
    },
    // ---------- Blitz ----------
    kettenblitz(S, w, id, ev) {
      let nah = naechste(S, w.anzahl, 200); if (!nah.length) return false;   // sie müssen nah herankommen. Der erste schlägt in den Nächsten ein, der zweite in den Zweitnächsten
      const sog = offenerStrudel(S, id); if (sog) { const l = nachbarn(sog.x, sog.y, sog.r, w.anzahl, []); if (l.length) nah = l; }
      for (let i = 0; i < w.anzahl; i++) { const weg = [[S.x, S.y - 10]], n = kette(S, w, id, nah[i % nah.length], weg, ev), [x, y] = weg[weg.length - 1]; einschlag(S, w, id, x, y, n); }
    },
    donnerkeil(S, w, id) {
      const l = staerkste(S, 620).slice(0, w.anzahl); if (!l.length) return false;
      const sog = offenerStrudel(S, id); if (sog) { const m = nachbarn(sog.x, sog.y, sog.r, 99, []).sort((a, b) => b.leben - a.leben)[0]; if (m) l[0] = m; }
      for (let i = 0; i < w.anzahl; i++) dazu(S, 'keil', id, { nr: l[i % l.length].nr, warte: i * 0.13 });
    },
    donnerschritt(S, w, id) {   // zwei Spuren teilen sich eine Diagonale, vier gehen in alle Ecken. Eine fünfte läuft hinterher. Der erste Schlag liegt so weit außen, dass die vier Sterne einzeln stehen und die Zauberin frei bleibt
      [0, 2, 1, 3, 0].slice(0, w.anzahl).forEach((v, i) => { const r = diagonale(S, id) + v * KREIS / 4; for (let k = 0; k < w.schritte; k++) { const d = 80 + k * w.radius * 1.2, a = r + (k % 2 ? 0.1 : -0.1); dazu(S, 'schritt', id, { x: S.x + Math.cos(a) * d, y: S.y + Math.sin(a) * d, warte: 0.02 + k * 0.11 + (i > 3 ? 0.5 : 0), nummer: k }); } });
    },
    gewitterwolke(S, w, id) {
      const l = luecke(S, 'wolke', w.anzahl); for (let i = 0; i < w.anzahl; i++) kreisen(S, dazu(S, 'wolke', id, { ab: l + i / w.anzahl * KREIS, rest: w.dauer, dauer: w.dauer }), true);
    },
    polarlicht(S, w, id) {
      kreuz(S, id, w.anzahl, r => { const c = Math.cos(r), n = Math.sin(r); dazu(S, 'polar', id, { x: S.x - c * VORHANG.ab, y: S.y - n * VORHANG.ab, vx: c * VORHANG.tempo, vy: n * VORHANG.tempo, rest: w.dauer, dauer: w.dauer }); });
    },
    sturmauge(S, w, id) { dazu(S, 'auge', id, { rest: w.dauer, dauer: w.dauer, t: 0.1 }); },
    // ---------- Wasser ----------
    weihwasser(S, w, id, ev) {
      for (let i = 0; i < w.anzahl; i++) {   // gleichmäßig über den Cooldown verteilt, so reißt die Muschel nie ab
        const { a, weit, gross } = guss(S, w, id, i), dx = Math.cos(a) * weit, dy = Math.sin(a) * weit;
        dazu(S, 'flasche', id, { gross, dx, dy, zx: S.x + dx, zy: S.y + dy, rest: 0.42, dauer: 0.42, warte: i * w.takt / w.anzahl });
      }
      S.stelle[id] = (stelle(S, id, PLATZ) + w.anzahl * PLATZ) % 360;
      ev.push({ a: 'wurf', element: 'wasser' });
    },
    // Der Gral versiegt nie. Jeder Einsatz schickt Wellen durch ihn hindurch
    gral(S, w, id, ev) {
      const da = S.wirkungen.find(p => p.art === 'quelle'), rest = w.takt + 0.5;
      if (da) { da.rest = da.dauer = rest; } else { dazu(S, 'quelle', id, { rest, dauer: rest }); ev.push({ a: 'quelle', x: S.x, y: S.y }); }
      for (let i = 0; i < w.anzahl; i++) dazu(S, 'puls', id, { warte: i * 0.2, rest: 0.45, dauer: 0.45, los: false });
    },
    geysire(S, w, id) {
      const [weit, dreh] = QUELLEN[stelle(S, id, 360 / QUELLEN.length) * QUELLEN.length / 360 % QUELLEN.length]; weiter(S, id, 360 / QUELLEN.length);
      for (let i = 0; i < w.anzahl; i++) { const a = (i + dreh) / w.anzahl * KREIS - KREIS / 4, r = weit * w.kreis; dazu(S, 'geysir', id, { x: S.x + Math.cos(a) * r, y: S.y + Math.sin(a) * r, rest: SPALT + 0.6, dauer: SPALT + 0.6, warte: i * 0.06, los: false }); }
    },
    flutwelle(S, w, id, ev) {
      wogen(S, w, id, r => { dazu(S, 'flut', id, { vx: Math.cos(r) * WOGE, vy: Math.sin(r) * WOGE, rest: w.dauer, dauer: w.dauer, traf: [], keil: keil(w.anzahl) }); });
      ev.push({ a: 'flut' });
    },
    sturmflut(S, w, id, ev) {   // je zwei laufen quer zu ihrem Weg aufeinander zu, nie auf die Zauberin
      wogen(S, w, id, (r, i) => {
        const d = w.radius + 45, x = S.x + Math.cos(r) * d, y = S.y + Math.sin(r) * d, c = -Math.sin(r), t = Math.cos(r), n = ZANGE / WOGE;
        for (const k of [1, -1]) dazu(S, 'flut', id, { x: x + c * k * ZANGE, y: y + t * k * ZANGE, vx: -c * k * WOGE, vy: -t * k * WOGE, rest: n, dauer: n, traf: [], schluss: k > 0, warte: i * 0.22 });
      });
      ev.push({ a: 'flut' });
    },
    // ---------- Licht ----------
    // Jeder Einsatz ist ein Schlag der Uhr: Von der Stunde an schießen Sonnen hinaus, jede etwas weiter im Uhrzeigersinn. Weitere Salven verteilen sich
    // ringsum, die zweite genau gegenüber. Die Dauer bestimmt, wie viele es sind. Ein Rest geht in die nächste Salve über, so zählt jedes bisschen
    sonnenuhr(S, w, id, ev) {
      const f = S.folge[id] || 0, je = w.dauer * G.Zauber.SALVE + 1e-9, n = Math.floor(je * (f + 1)) - Math.floor(je * f);
      for (let i = 0; i < w.anzahl; i++) for (let k = 0; k < n; k++) dazu(S, 'sonne', id, Object.assign({ rest: 3, dauer: 3, mit: true, warte: k / G.Zauber.SALVE }, sonne(richtung(S, w, id) + i / w.anzahl * KREIS + k * SONNE.faecher, k, w)));
      weiter(S, id, STUNDE); ev.push({ a: 'tick', tack: f % 2 });
    },
    prisma(S, w, id, ev) {
      const n = strahlen(w), laden = w.laden || 0; for (let i = 0; i < n; i++) dazu(S, 'zeiger', id, { w: richtung(S, w, id) + i / n * KREIS, t: PULS * DT - laden, rest: w.dauer + laden, dauer: w.dauer + laden });
      weiter(S, id, schritt(w)); ev.push({ a: w.turm ? 'strahl' : 'tick', tack: (S.folge[id] || 0) % 2 });
    },
    sonnenrad(S, w, id, ev) {   // Fehlt durch Talente nur noch ein Augenblick bis zum nächsten Einsatz, bleibt es so lange stehen, sonst sähe man es flackern
      // Jeder Einsatz beginnt acht Stunden nach dem letzten, etwa dort, wo der aufgehört hat. So deckt auch ein einzelner Strahl nach und nach alles ab
      const da = S.wirkungen.some(p => p.art === 'rad' && !p.klein && p.rest > 0), l = da ? luecke(S, 'rad', w.anzahl) : ab(S.stelle[id] || 0) - zeiger(S, RAD); S.stelle[id] = ((S.stelle[id] || 0) + 240) % 360;
      const fehlt = w.takt - w.dauer, bleibt = fehlt >= 0 && fehlt < 0.13 ? w.takt + DT : w.dauer;
      dazu(S, 'rad', id, { ab: l, w: zeiger(S, RAD) + l, sinn: 1, rest: bleibt, dauer: bleibt });
      ev.push({ a: 'strahl' });
    },
    kaleidoskop(S, w, id, ev) {   // Jedes Muster beginnt in derselben Stellung, die erste Scherbe oben, und dreht sich dann langsam
      const nummer = (S.folge[id] || 0) % MUSTER.length; dazu(S, 'muster', id, { nummer, w: -KREIS / 4, rest: w.dauer, dauer: w.dauer });
      ev.push({ a: 'strahl' });
    },
    // ---------- Klinge ----------
    geisterklinge(S, w, id) {   // Nur waagerecht (vom Nutzer): Der erste Hieb geht immer zu der Seite, zu der sie schaut, die zweite Klinge danach gegenüber. Auf Stufe 5 schließt sich der Kreis. Weitere durch Volle Hände schlagen nach oben und unten
      const n = Math.round(w.bogen / SCHWUNG), dauer = n * DT, a = S.blick < 0 ? Math.PI : 0;
      for (let i = 0; i < w.anzahl; i++) dazu(S, 'hieb', id, { w: [a, a + Math.PI, -Math.PI / 2, Math.PI / 2][i % 4], seite: 1, warte: i * Math.ceil(n / 2) * DT, rest: dauer, dauer, los: false });
    },
    klingensturm(S, w, id, ev) {   // Als Einziger dorthin, wohin sie läuft (vom Nutzer): ein Strom einzelner Schwerter. Er soll wild aussehen und ist doch fest (vom Nutzer):
      // Platz, Abstand, Größe und Tempo folgen vier Reihen, die sich nie wiederholen und sich trotzdem gleichmäßig verteilen. Kleine sind schneller
      const f = (S.folge[id] || 0) % 1e4 * w.anzahl, reihe = (i, k) => ((f + i + 1) * k) % 1;
      for (let i = 0; i < w.anzahl; i++) { const g = reihe(i, 0.5698403) ** 1.6; ausrichten(S, dazu(S, 'schwert', id, { quer: (reihe(i, 0.6180340) - 0.5) * SCHWERT.breit, gross: SCHWERT.klein + g * (SCHWERT.riesig - SCHWERT.klein), v: SCHWERT.tempo * (1.14 - 0.24 * g), rest: w.dauer, dauer: w.dauer, traf: [], mit: true, warte: (i + reihe(i, 0.7548777)) * w.takt / w.anzahl })); }
      ev.push({ a: 'hieb' });
    },
    klingenmuehle(S, w, id, ev) {
      for (const k of [1, -1]) {
        const teil = k > 0 ? 1 : w.innen, ab = luecke(S, 'kranz', schwerter({ teil }, w), 0.3, 0, p => p.sinn === k);
        dazu(S, 'kranz', id, { ab, w: k * zeiger(S, SCHNITT) + ab, sinn: k, teil, rest: w.dauer, dauer: w.dauer });
      }
      ev.push({ a: 'hieb' });
    },
    mondsichel(S, w, id, ev) {
      const v = w.fern / AUSLAUF; wuerfe(S, id, w.anzahl, r => { dazu(S, 'sichel', id, { vx: Math.cos(r) * v, vy: Math.sin(r) * v, rest: 3, zurueck: false, traf: [] }); });
      ev.push({ a: 'hieb' });
    },
    doppelmond(S, w, id, ev) {
      const z = zeiger(S, SCHNITT), l = luecke(S, 'mond', w.anzahl, 0.45, ab(S.stelle[id] || 0) - z); for (let i = 0; i < w.anzahl; i++) dazu(S, 'mond', id, { ab: l, w: z + l + i / w.anzahl * KREIS, r: mondInnen(w), gold: i % 2 === 1, rest: w.dauer, dauer: w.dauer });
      ev.push({ a: 'hieb' });
    }
  };
  // Diese Evolutionen wirken wie ihr Zauber, der Unterschied zeigt sich erst im Feld
  for (const [evo, id] of [['phoenixschwarm', 'feuerball'], ['eisbruch', 'frostwelle'], ['spiegelsaal', 'eispanzer'], ['eisfestung', 'eispanzer'], ['tsunami', 'flutwelle'],
    ['leuchtfeuer', 'prisma'], ['mittagssonne', 'sonnenrad'], ['mondsplitter', 'mondsichel']]) EINSATZ[evo] = EINSATZ[id];

  // Eine Wolke zieht in festem Abstand um die Zauberin. ab: ihr Vorsprung vor dem Zeiger, neu: steht eben erst da
  // Ihr Atem hängt auch an ihrem Platz im Kreis: Ist eine nah, ist die gegenüber weit draußen
  function kreisen(S, p, neu) { const w = zeiger(S, UMLAUF) + p.ab, weit = WOLKE.bahn - WOLKE.hub * Math.cos(zeiger(S, KREIS / WOLKE.atem) + p.ab); p.x = S.x + Math.cos(w) * weit; p.y = S.y + Math.sin(w) * weit; if (neu) { p.ax = p.x; p.ay = p.y; } }
  // Trifft alle auf einer Strecke ab (x, y) in Richtung r. Die Strecke ist 2 × breit, breit darf sich mit der Entfernung ändern
  function aufStrecke(S, x, y, r, lang, breit, fn) {
    const c = Math.cos(r), n = Math.sin(r), halb = typeof breit === 'function' ? breit : () => breit;
    for (const e of S.gegner) {
      if (e.leben <= 0) continue;
      const dx = e.x - x, dy = e.y - y, l = dx * c + dy * n;
      if (l > -e.r && l < lang + e.r && Math.abs(dy * c - dx * n) < halb(l) + e.r) fn(e, l);
    }
  }
  // Fliegt geradeaus und trifft jeden einmal. durch: so viele, dann ist es vorbei
  function flug(S, p, r, w, ev, mehr) {
    p.x += p.vx * DT; p.y += p.vy * DT;
    imKreis(p.x, p.y, r, e => { if (p.traf.includes(e.nr)) return false; p.traf.push(e.nr); treffen(S, e, p.id, w, ev, mehr); return p.durch != null && --p.durch <= 0 ? (p.rest = 0, true) : false; });
  }
  // Was eine Sonne der Sonnenuhr mitbekommt. nummer: die wievielte ihrer Salve, e: aus wem sie kommt, den trifft sie nicht
  const sonne = (r, nummer, w, e) => ({ vx: Math.cos(r) * SONNE.tempo, vy: Math.sin(r) * SONNE.tempo, traf: e ? [e.nr] : [], durch: w.durch + 1, nummer });
  // Wen eine Frostwelle schon getroffen hat, steht am Gegner: Jede laufende Welle hat dort ein eigenes Bit (e.wellen). Eine Liste der Getroffenen
  // müsste sie im Gedränge für jeden Gegner in jedem Schritt durchsuchen, das kostet dort mehr als das Zehnfache
  function zeichnen(S, p) {
    let da = 0; for (const q of S.wirkungen) if (q.marke) da |= q.marke;
    p.marke = (~da & (da + 1)) || 1; for (const e of S.gegner) e.wellen &= ~p.marke;
  }
  // Takt des Scherbenfrosts in Sekunden: so lange steht das Eis, bis es birst, so lange fliegen die Scherben, so lange sieht man es nach dem letzten Sprung noch
  const EIS = { steht: 0.25, fliegt: 0.15, nachbild: 0.2 };
  const vereisen = (e, w) => { F.erstarren(e, w.starr); e.kalt = Math.max(e.kalt || 0, e.starr); F.bremsen(e, w.langsam); };
  const zumZiel = p => { const k = Math.min(1, DT / (p.rest + DT)); p.x += (p.zx - p.x) * k; p.y += (p.zy - p.y) * k; };
  const FARBTON = ['feuer', 'eis', 'blitz', 'wasser', 'licht'];   // Farben des Prismas der Reihe nach
  const faecher = (p, w, i) => p.w + (i - (w.anzahl - 1) / 2) * Math.min(0.3, 1.6 / w.anzahl);   // Richtung des i-ten gebrochenen Strahls
  // Scherben des Kaleidoskops, wie sie gerade liegen: [Winkel, Abstand, Umkreis, in welchem Kranz, wie weit gedreht]. Das Muster dreht sich langsam
  const scherben = (p, w, dreh) => MUSTER[p.nummer].flatMap(([r, v, um = 0, quer = 0, gross = 1], k) => Array.from({ length: w.anzahl }, (_, i) => [dreh + (i + v) / w.anzahl * KREIS + um, r * w.radius, w.radius * SCHERBE * (0.7 + 0.35 * r) * gross, k, quer * KREIS / 4]));

  // Eis hält Dornen auf: Alle, für die faengt gilt, sind weg. mit(d) sagt, was aus ihnen wird
  const DORN = 8, SPIEGEL = { zahl: 12, breit: 16, lang: 32 };
  function dornen(S, faengt, ev, mit) {
    if (!S.feind.length) return;
    S.feind = S.feind.filter(d => { if (!faengt(d)) return true; ev.push({ a: 'dornbruch', x: d.x, y: d.y }); if (mit) mit(d); return false; });
  }
  // Wo die Spiegel des Spiegelsaals stehen: Umkreis und Winkel des ersten. a: wie weit das Bild zwischen zwei Schritten ist
  const spiegel = (S, w, a) => ({ r: SPLITTER * w.dauer / 2 + 14, w: (S.zeit + (a || 0)) * DT * 0.12 });
  // Ein Dorn, der von außen einen Spiegel trifft, fliegt als Splitter dorthin zurück, wo er herkam. Zwischen den Spiegeln kommt er durch
  function spiegeln(S, ev) {
    const id = 'eispanzer', w = S.W.zauber[id]; if (!w || !w.spiegel) return;
    const m = spiegel(S, w), je = KREIS / SPIEGEL.zahl;
    dornen(S, d => {
      const x = d.x - S.x, y = d.y - S.y, l = laenge(x, y); if (Math.abs(l - m.r) > SPIEGEL.lang || x * d.vx + y * d.vy > 0) return false;
      const a = Math.atan2(y, x) - m.w; return Math.abs(a - Math.round(a / je) * je) * l < SPIEGEL.breit + DORN;
    }, ev, d => { const v = SPLITTER / laenge(d.vx, d.vy); dazu(S, 'splitter', id, { x: d.x, y: d.y, vx: -d.vx * v, vy: -d.vy * v, traf: [], mal: 1, rest: 0.9, dauer: 0.9, durch: 3, zurueck: true }); });
  }

  const LAUF = Object.assign({
    // ---------- Feuer ----------
    ball(S, p, w, ev) {
      zumZiel(p); if (p.rest > 0) return;
      einschlag(S, w, p.id, p.zx, p.zy, flaeche(S, p.zx, p.zy, w.radius, p.id, w, ev)); ev.push({ a: 'einschlag', x: p.zx, y: p.zy, r: w.radius });
      if (w.vogel) jaeger(S, p.id, p.zx, p.zy, { mal: w.vogel, noch: w.opfer, rest: 4, bild: 'vogel' });
    },
    stern(S, p, w, ev) {
      if (p.rest > 0) return;
      einschlag(S, w, p.id, p.x, p.y, flaeche(S, p.x, p.y, w.radius, p.id, w, ev)); ev.push({ a: 'einschlag', x: p.x, y: p.y, r: w.radius });
    },
    walze(S, p, w, ev) {
      if (p.w != null) { p.w += ROLLT / w.kreis * DT; const r = w.kreis * Math.min(1, (p.dauer - p.rest) / 0.4); p.x = p.mx + Math.cos(p.w) * r; p.y = p.my + Math.sin(p.w) * r; } else { p.x += p.vx * DT; p.y += p.vy * DT; }
      tragen(S, p, w); einschlag(S, w, p.id, p.x, p.y, zone(S, p.x, p.y, w.radius, p, w, ev));
      if (p.t < 0.3) return; p.t = 0; spur(S, p, w.radius * 0.8, 1.8 * (1 + S.W.dauer), 0.21);
    },
    wirbel(S, p, w, ev) {   // Feuersturm: im Uhrzeigersinn auf einer Spirale um die Stelle, an der er gezaubert wurde, überall gleich schnell
      const d = SPIRALE.ab + (p.dauer - p.rest) * SPIRALE.hinaus, a = p.hin + Math.sqrt((SPIRALE.tempo / SPIRALE.hinaus) ** 2 - 1) * Math.log(d / SPIRALE.ab), nx = p.mx + Math.cos(a) * d, ny = p.my + Math.sin(a) * d, r = Math.atan2(ny - p.y, nx - p.x), neu = p.vx === 0 && p.vy === 0;
      p.vx = Math.cos(r) * SPIRALE.tempo; p.vy = Math.sin(r) * SPIRALE.tempo; p.x = nx; p.y = ny; if (neu) { p.ax = nx; p.ay = ny; }
      tragen(S, p, w); einschlag(S, w, p.id, p.x, p.y, zone(S, p.x, p.y, w.radius, p, w, ev)); if (p.t < 0.3) return;
      p.t = 0; p.wurf = !p.wurf;
      if (p.wurf && S.wirkungen.length < VOLL) for (const k of [-1, 1]) dazu(S, 'funke', p.id, { x: p.x, y: p.y, vx: Math.cos(r + k * 1.4) * 260, vy: Math.sin(r + k * 1.4) * 260, rest: 0.55, dauer: 0.55, traf: [], durch: 3 });
      spur(S, p, w.radius * 0.7, 2.2 * (1 + S.W.dauer), 0.2);
    },
    funke(S, p, w, ev) { flug(S, p, 14, w, ev, { mal: 0.6 }); },
    feld(S, p, w, ev) {
      zone(S, p.x, p.y, p.r, p, w, ev, { mal: p.mal, farbe: p.nass ? 'wasser' : 'feuer', nach: !p.nass, wirkt: { langsam: 1.2 } });
    },
    // ---------- Eis ----------
    welle(S, p, w, ev) {   // trifft jeden in ihrem Kreis einmal, auch wer ihr entgegenläuft und so zwischen zwei Schritten durch ihren Rand schlüpft. Dornen darin zerspringen
      if (!p.marke) { zeichnen(S, p); ev.push({ a: 'welle' }); }
      p.r += WELLE * DT;
      if (p.r >= w.radius) { p.r = w.radius; p.rest = 0; if (w.bruch) { const n = Math.max(0.2, Math.min(0.6, w.starr - p.r / WELLE - 0.07)); dazu(S, 'bruch', p.id, { x: p.x, y: p.y, r: p.r, rest: n, dauer: n }); } } else p.rest = 1;   // das Eis birst, bevor die Ersten auftauen
      dornen(S, d => laenge(d.x - p.x, d.y - p.y) < p.r + DORN, ev);
      imKreis(p.x, p.y, p.r, e => { if (!(e.wellen & p.marke)) { e.wellen |= p.marke; p.n = (p.n || 0) + 1; treffen(S, e, p.id, w, ev); } });
      if (!p.rest) einschlag(S, w, p.id, p.x, p.y, p.n, !p.fest);
    },
    bruch(S, p, w, ev) {   // Eisbruch: Was die Welle eingefroren hat, birst auf einen Schlag
      if (p.rest > 0) return;
      let n = 0; const wirkt = { langsam: w.langsam };
      imKreis(p.x, p.y, p.r, e => { if (!(e.eis > 0)) return; treffen(S, e, p.id, w, ev, { mal: w.bruch, wirkt }); if (n++ < 14) ev.push({ a: 'scherben', x: e.x, y: e.y }); });
      ev.push({ a: 'bruch', x: p.x, y: p.y, r: p.r });
    },
    splitter(S, p, w, ev) {
      if (p.mx != null) { p.x += S.x - p.mx; p.y += S.y - p.my; p.mx = S.x; p.my = S.y; }   // Spiegelsaal: Sie laufen mit ihr mit wie die Spiegel, sonst verfehlten sie die
      if (w.spiegel && !p.klein && !p.zurueck && p.t > p.dauer / 2) { p.zurueck = true; p.vx = -p.vx; p.vy = -p.vy; p.traf = []; p.durch = 3; }   // Spiegelsaal: prallt ab
      const n = p.traf.length; flug(S, p, w.radius, w, ev, { mal: p.mal, x: p.x, y: p.y }); if (p.traf.length > n) einschlag(S, w, p.id, S.x, S.y, 1, true);
    },
    // Scherbenfrost, eine Kettenreaktion: Die Welle vereist, wer nahe ist. Dann birst alles Eis zugleich, das verletzt, und die Scherben fliegen auf jeden Nachbarn, der in diesem
    // Einsatz noch nicht vereist war. Alle Sprünge gehen im selben Takt. Jeder kommt nur einmal dran (e.wellen), darum endet es von selbst und kostet je Gegner nur eine Suche.
    // Auch wer inzwischen an etwas anderem gestorben ist, birst dort, wo er stand. p.eis: [Nummer, x, y, von x, von y], p.fliegt: noch in der Luft, p.alt: was eben barst, nur fürs Bild
    kettenfrost(S, p, w, ev) {
      if (!p.marke) zeichnen(S, p);
      p.rest = 1; p.seit += DT;
      if (!p.gezuendet) {
        p.r = Math.min(w.radius, p.r + WELLE * DT); dornen(S, d => laenge(d.x - p.x, d.y - p.y) < p.r + DORN, ev);
        imKreis(p.x, p.y, p.r, e => { if (!(e.wellen & p.marke)) { e.wellen |= p.marke; vereisen(e, w); p.eis.push([e.nr, e.x, e.y, p.x, p.y]); } });
        if (p.r < w.radius) return;
        p.gezuendet = true; p.uhr = EIS.steht; einschlag(S, w, p.id, p.x, p.y, p.eis.length, true); if (!p.eis.length) p.rest = 0;
        return;
      }
      if ((p.uhr -= DT) > 1e-9) return;
      if (!p.eis.length) { p.rest = 0; return; }
      const da = new Map(); for (const e of S.gegner) if (e.leben > 0 && e.wellen & p.marke) da.set(e.nr, e);
      if (p.fliegt) {   // die Scherben sind da
        p.eis = p.eis.filter(h => { const e = da.get(h[0]); if (e) { vereisen(e, w); h[1] = e.x; h[2] = e.y; } return e; });
        p.fliegt = false; p.uhr = EIS.steht; return;
      }
      const neu = []; for (const h of p.eis) { const e = da.get(h[0]); if (e) { h[1] = e.x; h[2] = e.y; } }
      if (p.sprung < w.anzahl) for (const [, x, y] of p.eis) imKreis(x, y, w.scherben, e => { if (!(e.wellen & p.marke) && F.sichtbar(S, e)) { e.wellen |= p.marke; neu.push([e.nr, e.x, e.y, x, y]); } });
      for (const [nr] of p.eis) { const e = da.get(nr); if (e) treffen(S, e, p.id, w, ev, { wirkt: { langsam: w.langsam } }); }
      ev.push({ a: 'frostsprung', x: p.eis[0][1], y: p.eis[0][2] });
      p.alt = p.eis; p.seit = 0; p.eis = neu; p.sprung++; p.fliegt = true; p.uhr = neu.length ? EIS.fliegt : EIS.nachbild;
    },
    wall(S, p, w, ev) {   // Eisfestung: Wer den Ring berührt, erstarrt
      imKreis(p.x, p.y, p.r + 12, e => { if (laenge(e.x - p.x, e.y - p.y) > p.r - 12 - e.r && frei(S, p, e)) treffen(S, e, p.id, w, ev, { mal: 0.5 }); });
    },
    // ---------- Blitz ----------
    keil(S, p, w, ev) {
      let e = S.gegner.find(g => g.nr === p.nr && g.leben > 0); p.rest = 0;
      if (!e) for (const g of zuSehen(S, 620)) if (!e || g.leben > e.leben) e = g;
      if (!e) return;
      const { x, y } = e, sog = offenerStrudel(S, p.id); let n = 1; treffen(S, e, p.id, w, ev); imKreis(x, y, w.radius, g => { if (g !== e) { n++; treffen(S, g, p.id, w, ev, { mal: sog ? 1 : 0.25 }); } }); einschlag(S, w, p.id, x, y, n);
      ev.push({ a: 'donner', x, y, r: w.radius, seite: x < S.x ? -1 : 1 });
    },
    schritt(S, p, w, ev) { p.rest = 0; einschlag(S, w, p.id, p.x, p.y, flaeche(S, p.x, p.y, w.radius, p.id, w, ev)); ev.push({ a: 'donner', x: p.x, y: p.y, r: w.radius, klein: true }); },
    wolke(S, p, w, ev) {
      if (p.ab != null) kreisen(S, p);
      tragen(S, p, w); if (p.t < 0.3) return;
      p.t = 0; const l = []; imKreis(p.x, p.y, w.radius, e => { l.push(e); }); einschlag(S, w, p.id, p.x, p.y, l.length); blitzen(S, l, w.ziele, p, w, ev, e => [p.x, p.y - 30]);
    },
    polar(S, p, w, ev) {   // ein Vorhang quer zu seiner Bahn, so breit wie zweimal der Umkreis
      p.x += p.vx * DT; p.y += p.vy * DT; let n = 0; const r = Math.atan2(p.vy, p.vx) + KREIS / 4; aufStrecke(S, p.x - Math.cos(r) * w.radius, p.y - Math.sin(r) * w.radius, r, w.radius * 2, VORHANG.tief, e => { if (!frei(S, p, e)) return; n++; treffen(S, e, p.id, w, ev); }); einschlag(S, w, p.id, p.x, p.y, n);
    },
    auge(S, p, w, ev) {   // Auge des Sturms: nur wer im Wolkenkreis steht
      mitgehen(S, p); if (p.t < 0.3) return;
      p.t = 0; const l = []; imKreis(S.x, S.y, w.kreis + w.radius, e => { if (laenge(e.x - S.x, e.y - S.y) > w.kreis - w.radius) l.push(e); });
      einschlag(S, w, p.id, S.x, S.y, l.length, true); blitzen(S, l, w.anzahl, p, w, ev, e => { const a = zu(S, e); return [S.x + Math.cos(a) * w.kreis, S.y + Math.sin(a) * w.kreis - 62]; });
    },
    // ---------- Wasser ----------
    flasche(S, p, w, ev) {
      zumZiel(p); if (p.rest > 0) return;
      dazu(S, 'becken', p.id, { gross: p.gross, x: p.zx, y: p.zy, rest: w.dauer, dauer: w.dauer }); ev.push({ a: 'zerbricht', x: p.zx, y: p.zy, r: w.radius * p.gross });
    },
    becken(S, p, w, ev) {   // gross: Anteil vom Umkreis, je nach Platz in der Muschel, mal: Teil des Schadens in der Pfütze eines Geysirs
      einschlag(S, w, p.id, p.x, p.y, zone(S, p.x, p.y, w.radius * (p.gross || 1), p, w, ev, p.mal ? { mal: p.mal, wirkt: { weihe: w.weihe } } : null));
    },
    quelle(S, p, w) { mitgehen(S, p); S.quellt = w.heilung || 0; },
    puls(S, p, w, ev) { mitgehen(S, p); if (p.los) return; p.los = true; einschlag(S, w, p.id, S.x, S.y, flaeche(S, S.x, S.y, w.radius, p.id, w, ev), true); },
    geysir(S, p, w, ev) {   // stößt alle von der Zauberin weg, nie auf sie zu
      if (p.los || p.t < SPALT) return;
      p.los = true; einschlag(S, w, p.id, p.x, p.y, flaeche(S, p.x, p.y, w.radius, p.id, w, ev)); ev.push({ a: 'geysir', x: p.x, y: p.y, r: w.radius });
      dazu(S, 'becken', p.id, { x: p.x, y: p.y, rest: w.dauer, dauer: w.dauer, mal: 0.25 });
    },
    flut(S, p, w, ev) {
      p.x += p.vx * DT; p.y += p.vy * DT; tragen(S, p, w);
      const v = laenge(p.vx, p.vy), c = p.vx / v, n = p.vy / v, b = breite(p, w);
      imKreis(p.x, p.y, b + 10, e => {
        const dx = e.x - p.x, dy = e.y - p.y, l = dx * c + dy * n;
        if (l < -14 || l > 20 + e.r || Math.abs(dy * c - dx * n) > b + e.r) return;
        if (!p.traf.includes(e.nr)) { p.traf.push(e.nr); treffen(S, e, p.id, w, ev); }
        if (!F.fest(e)) { const k = v * DT * (e.elite ? 0.2 : e.art === 'gargoyle' ? 0.55 : 0.95); e.x += c * k; e.y += n * k; }
      });
      if (w.lache) spur(S, p, b * 0.8, w.lache, 0.1, true, w.radius);
      if (!p.brach && (p.rest <= 0 || p.dauer - p.rest >= BRICHT)) { p.brach = true; einschlag(S, w, p.id, p.x, p.y, p.traf.length); }
      if (p.rest > 0) return;
      if (p.schluss) { flaeche(S, p.x, p.y, w.radius * 1.1, p.id, w, ev, { mal: w.zange }); ev.push({ a: 'zusammen', x: p.x, y: p.y, r: w.radius * 1.1 }); }
    },
    // ---------- Licht ----------
    sonne(S, p, w, ev) {   // fliegt bis zum Bildrand oder bis sie genug Gegner durchschlagen hat
      const n = p.traf.length; flug(S, p, w.radius, w, ev); if (p.traf.length > n) einschlag(S, w, p.id, p.x, p.y, p.traf.length);
      if (!p.klein && (Math.abs(p.x - S.x) > SICHT_X + 20 || Math.abs(p.y - S.y) > SICHT_Y + 45)) p.rest = 0;
    },
    rad(S, p, w, ev) {
      mitgehen(S, p); p.w += RAD * p.sinn * DT;
      let n = 0; for (let i = 0; i < w.anzahl; i++) aufStrecke(S, p.x, p.y, p.w + i / w.anzahl * KREIS, w.radius, 10, e => { if (frei(S, p, e)) { n++; treffen(S, e, p.id, w, ev); } }); einschlag(S, w, p.id, p.x, p.y, n, !p.fest);
      if (w.scheibe) zone(S, p.x, p.y, w.radius, p, w, ev, { mal: w.scheibe, farbe: 'feuer' }, 'scheibe');
    },
    zeiger(S, p, w, ev) {   // Prisma und Leuchtfeuer: Der Strahl steht kurz, dann erlischt er. Das Leuchtfeuer lädt sich vorher auf
      p.x = S.x; p.y = S.y; if (p.t < PULS * DT - 1e-9) return;
      let n = 0; const je = (x, y, r, lang, breit, mehr) => aufStrecke(S, x, y, r, lang, breit, e => { if (frei(S, p, e)) { n++; treffen(S, e, p.id, w, ev, mehr); } });
      if (w.turm) je(S.x, S.y, p.w, bisZumRand(p.w), l => kegel(w, l)); else je(S.x, S.y, p.w, KRISTALL, w.radius);
      if (w.bunt) for (let i = 0; i < w.anzahl; i++) {   // Prisma: Am Kristall bricht er sich, jede Farbe wirkt anders und reicht bis zum Bildrand
        const farbe = FARBTON[i % 5], mehr = farbe === 'licht' ? { mal: 2 } : { farbe, wirkt: G.Zauber.faerben(Object.assign({}, w), farbe, 1 + S.W.dauer) };
        je(S.x + Math.cos(p.w) * KRISTALL, S.y + Math.sin(p.w) * KRISTALL, faecher(p, w, i), bisZumRand(faecher(p, w, i)) - KRISTALL, w.radius, mehr);
      }
      einschlag(S, w, p.id, S.x + Math.cos(p.w) * 150, S.y + Math.sin(p.w) * 150, n);
    },
    muster(S, p, w, ev) {   // Kaleidoskop: trifft nur, wo eine Scherbe liegt
      mitgehen(S, p); p.w += 0.4 * DT; let n = 0; for (const [a, d, r] of scherben(p, w, p.w)) n += zone(S, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, r, p, w, ev);
      einschlag(S, w, p.id, p.x, p.y, n, true);
    },
    // ---------- Klinge ----------
    hieb(S, p, w, ev) {
      mitgehen(S, p); if (p.los) return;
      p.los = true; ev.push({ a: 'hieb' });
      let n = 0, x = 0, y = 0; imKreis(p.x, p.y, w.radius, e => { if (Math.abs(drehen(p.w, zu(p, e))) <= w.bogen * Math.PI / 360 + 1e-6 || laenge(e.x - p.x, e.y - p.y) < 28) { n++; x += e.x; y += e.y; treffen(S, e, p.id, w, ev); } });
      if (n) einschlag(S, w, p.id, x / n, y / n, n);
    },
    kranz(S, p, w, ev) {   // teil: wie weit draußen er kreist, gemessen am Umkreis
      mitgehen(S, p); p.w += SCHNITT * p.sinn * DT; const r = w.radius * p.teil, zahl = schwerter(p, w);
      let n = 0; for (let i = 0; i < zahl; i++) { const a = p.w + i / zahl * KREIS; n += zone(S, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, KLINGE, p, w, ev); } einschlag(S, w, p.id, p.x, p.y, n, true);
    },
    schwert(S, p, w, ev) { const n = p.traf.length; flug(S, p, w.radius * (p.gross || 1), w, ev); if (p.traf.length > n) einschlag(S, w, p.id, p.x, p.y, p.traf.length); },   // Klingensturm: geradeaus durch alle
    sichel(S, p, w, ev) {
      if (p.splitter) { flug(S, p, w.radius * 0.62, w, ev, { x: p.x, y: p.y, mal: 0.62 }); return; }   // Splitter fliegen geradeaus fort und vergehen
      if (!p.zurueck) {
        p.vx *= 0.955; p.vy *= 0.955; tragen(S, p, w);
        if (p.t > 0.8) {
          p.zurueck = true; einschlag(S, w, p.id, p.x, p.y, p.traf.length); p.traf = [];
          if (w.splitter && !p.klein) { const a = zu(S, p); p.rest = 0; for (let k = 0; k < w.splitter; k++) { const r = a + (k / (w.splitter - 1) - 0.5) * FAECHER; dazu(S, 'sichel', p.id, { x: p.x, y: p.y, vx: Math.cos(r) * 380, vy: Math.sin(r) * 380, rest: w.weit, dauer: w.weit, traf: [], splitter: true }); } ev.push({ a: 'splittert', x: p.x, y: p.y }); }
        }
      } else {
        const dx = S.x - p.x, dy = S.y - p.y, d = laenge(dx, dy) || 1, v = Math.min(430, 90 + (p.t - 0.8) * 620); p.vx = dx / d * v; p.vy = dy / d * v; if (d < 26) p.rest = 0;
      }
      flug(S, p, w.radius, w, ev, { x: p.x, y: p.y });
    },
    mond(S, p, w, ev) {
      p.r = Math.max(mondInnen(w), Math.min(MONDE.aussen, p.r + (p.um ? -1 : 1) * MONDE.tempo * DT)); if (p.r === MONDE.aussen) p.um = true; p.w += SCHNITT * DT; p.x = S.x + Math.cos(p.w) * p.r; p.y = S.y + Math.sin(p.w) * p.r;
      tragen(S, p, w); einschlag(S, w, p.id, p.x, p.y, zone(S, p.x, p.y, w.radius, p, w, ev, { x: p.x, y: p.y }));
    },
    jaeger(S, p, w, ev) {
      let z = null; if (p.dauer == null) p.dauer = p.rest;
      if (p.t > 0.3) {
        z = p.ziel ? S.gegner.find(e => e.nr === p.ziel && e.leben > 0) : null;
        if (!z) {   // der Nächste, den noch kein anderer jagt. Gibt es keinen, der Nächste überhaupt
          const gejagt = S.wirkungen.filter(q => q.art === 'jaeger' && q !== p && q.ziel).map(q => q.ziel); z = nachbarn(p.x, p.y, 240, 1, p.traf.concat(gejagt))[0] || nachbarn(p.x, p.y, 240, 1, p.traf)[0] || null; p.ziel = z ? z.nr : 0;
        }
        if (z) { const dx = z.x - p.x, dy = z.y - p.y, d = laenge(dx, dy) || 1, v = 340; p.vx += (dx / d * v - p.vx) * 0.2; p.vy += (dy / d * v - p.vy) * 0.2; }
      }
      p.x += p.vx * DT; p.y += p.vy * DT;
      if (!z || laenge(z.x - p.x, z.y - p.y) > z.r + 13) return;
      if (p.wirkt) { p.rest = 0; L.geistWirkt(S, p.id, z, ev); return; }   // der Geist vergeht und wirkt dabei den Zauber
      p.traf.push(z.nr); p.ziel = 0; treffen(S, z, p.id, w, ev, { mal: p.mal, x: p.x, y: p.y }); if (--p.noch <= 0) p.rest = 0;
    }
  }, L.LAUF);
  // Trifft n aus der Liste mit einem Blitz, immer die, die der Zauberin am nächsten sind. her(e): woher er kommt
  function blitzen(S, l, n, p, w, ev, her) { const fern = e => laenge(e.x - S.x, e.y - S.y); for (const e of l.sort((a, b) => fern(a) - fern(b)).slice(0, n)) { const [x, y] = her(e); ev.push({ a: 'zack', x, y, zx: e.x, zy: e.y, stark: p.art === 'auge' }); treffen(S, e, p.id, w, ev); } }

  function zaubern(S, ev) {
    for (const id in S.W.zauber) {
      const w = S.W.zauber[id]; L.nebenher(S, w, id); if (w.schichten) wachsen(S, w, ev);
      S.takt[id] = (S.takt[id] == null ? 0.4 : S.takt[id]) - DT; if (S.takt[id] <= ANSAUGEN) L.strudeln(S, w, id, ev);
      // Der Cooldown läuft immer ab dem Einsatz, egal wie lange der noch wirkt und ob ein Gegner da ist. Was der letzte Schritt zu viel war, zählt schon für den nächsten: So stimmt
      // die Zeit auf der Karte auch mit krummen Werten durch Talente, und was so lange dauert wie sein Cooldown, ist ohne Pause da
      if (S.takt[id] <= 1e-9) { const rest = Math.min(0, Math.max(S.takt[id], -DT)); S.takt[id] = EINSATZ[w.form](S, w, id, ev) === false ? 0.15 : L.pause(S, w, id) + rest; }
    }
  }
  // Nach einer neuen Stufe oder Evolution wirkt der Zauber sofort, damit man gleich sieht, was sie bringt (vom Nutzer). GLEICH: Sekunden bis dahin, so findet das Auge erst ins Spiel zurück. vorher: seine Werte bis eben.
  // Ein Rad, das gerade steht, hat die neuen Strahlen schon, ein zweites täuschte mehr vor, als es kann. Kommt eine Wolke dazu, lösen die neuen die alte an derselben Stelle ab.
  // Fläschchen, die noch nicht geworfen sind, fallen nicht mehr: Die neue Spirale setzt in der Richtung fort, in der die alte abbricht
  const GLEICH = 0.3;
  function gleich(S, id, vorher) {
    const w = S.W.zauber[id], da = S.wirkungen.filter(p => p.id === id && !p.klein && p.rest > GLEICH), wolken = da.filter(p => p.art === 'wolke'), wartet = da.filter(p => p.art === 'flasche' && p.warte > 0).length;
    if (da.some(p => p.art === 'rad') || (wolken.length && vorher.anzahl >= w.anzahl)) return;
    for (const p of wolken) p.rest = GLEICH;
    S.wirkungen = S.wirkungen.filter(p => !(p.id === id && p.art === 'welle' && !p.klein && p.warte > 0));   // die neuen Wellen zählen ab jetzt ihren eigenen Abstand
    if (wartet) { S.wirkungen = S.wirkungen.filter(p => !(p.id === id && p.art === 'flasche' && p.warte > 0)); S.stelle[id] = ((S.stelle[id] - wartet * PLATZ) % 360 + 360) % 360; }
    S.takt[id] = Math.min(S.takt[id] == null ? GLEICH : S.takt[id], GLEICH);
  }
  // Eispanzer: Schicht um Schicht wächst nach. S.panzer: wie viele gerade da sind
  const NEU = 5.5;
  function wachsen(S, w, ev) {
    S.panzer = Math.min(S.panzer, w.schichten); if (S.panzer >= w.schichten) { S.takt.panzer = NEU; return; }
    S.takt.panzer = (S.takt.panzer == null ? 0.5 : S.takt.panzer) - DT / (1 - S.W.zaubertempo); if (S.takt.panzer <= 0) { S.panzer++; S.takt.panzer = NEU; ev.push({ a: 'panzer' }); }
  }
  // Fängt einen Treffer ab, wenn eine Schicht da ist. Dabei bricht der Zauber sofort hervor
  function abfangen(S, ev) {
    const id = 'eispanzer', w = S.W.zauber[id]; if (!S.panzer || !w) return false;
    S.panzer--; S.takt.panzer = NEU; EINSATZ[w.form](S, w, id, ev); ev.push({ a: 'zerspringt', x: S.x, y: S.y, r: 110 }); return true;
  }

  // Mit welchen Werten eine Wirkung rechnet: Was ein Geist gewirkt hat, ist kleiner
  const werteVon = (S, p) => (p.klein ? S.W.geist : S.W.zauber)[p.id];
  function laufen(S, ev) {
    S.quellt = 0;
    const n = S.wirkungen.length;   // was jetzt dazukommt, beginnt im nächsten Schritt
    for (let i = 0; i < n; i++) {
      const p = S.wirkungen[i], w = werteVon(S, p);
      if (!w) { p.rest = 0; continue; }
      if (p.warte > 0) { p.warte -= DT; if (p.mit || p.zx != null) { p.x = S.x; p.y = S.y; if (p.dx != null) { p.zx = S.x + p.dx; p.zy = S.y + p.dy; } if (p.quer != null) ausrichten(S, p); } p.ax = p.x; p.ay = p.y; continue; }
      p.ax = p.x; p.ay = p.y; if (p.w != null) p.aw = p.w;
      p.rest -= DT; p.t += DT; LAUF[p.art](S, p, w, ev);
    }
    S.wirkungen = S.wirkungen.filter(p => p.rest > 0);
    spiegeln(S, ev);
    if (S.quellt) G.Funde.heilen(S, S.quellt * DT);
  }

  G.Wirken = { schwerter, QUELLEN, guss, WELLE, EINSATZ, LAUF, WOLKE, KRISTALL, SONNE, SPALT, SPLITTER, NEU, VORHANG, MUSTER, sprung, richtung, sonne, bisZumRand, kegel, dazu, breite, kette, jaeger, splittern, spiegel, SPIEGEL, werteVon, faecher, scherben, zaubern, gleich, GLEICH, laufen, abfangen, EIS };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
