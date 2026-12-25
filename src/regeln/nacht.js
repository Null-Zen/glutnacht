// Eine Nacht in der Burgruine: feste Zeitschritte, Zustand als reines JSON.
// Nacht.schritt(stand, eingabe) rechnet einen Schritt weiter und liefert Ereignisse für die Oberfläche.
(function (G) {
  'use strict';
  const Z = G.Zufall, { Zauber, Talente } = G, { ZAUBER, LISTE, WEGE } = Zauber, Heldin = G.Heldin, Beute = G.Beute;
  const DT = 1 / 30, SCHRITTE = 30, DAUER = 600;     // Der Endgegner kommt nach 10 Minuten
  // Trefferzone der Zauberin für Geschosse: ein Kreis genau in der Mitte der Figur, bewusst viel kleiner als sie
  // (gut 40 % ihrer Höhe). Die Oberfläche zeichnet sie um denselben Punkt
  const TREFFER = 15;
  // Schonfrist: So viele Sekunden nach einem Treffer verletzt sie nichts. Ein Schwarm trifft damit nacheinander statt auf einmal
  const SCHONFRIST = 0.24, AUFSTEHEN = 1.5, MISCHEN = 2;
  // SICHT: halbe Breite und Höhe des sichtbaren Feldes. BREITE: so viele Welteinheiten zeigt der Bildschirm nebeneinander
  const BREITE = 690, LAUF = 120, SAMMELN = 62, SICHT_X = 352, SICHT_Y = 705, MENGE = 500;
  const ZELLE = 48, FACH = 4096;

  // Die Kleinen im Gedränge schlagen mild zu. Hart trifft nur, wen man kommen sieht: der langsame Gargoyle, der angekündigte
  // Dorn, Anführer, und mit „wucht“ der Sprung des Vampirs und der Ansturm des Endgegners
  const ARTEN = {
    daemon: { leben: 11, v: 54, s: 8, r: 13, glut: 1 },
    fledermaus: { leben: 6, v: 88, s: 5, r: 10, glut: 1 },
    gargoyle: { leben: 52, v: 39, s: 20, r: 18, glut: 4 },
    succubus: { leben: 24, v: 53, s: 11, r: 13, glut: 3 },
    vampir: { leben: 28, v: 69, s: 11, r: 14, glut: 3, wucht: 1.5 },
    engel: { leben: 5000, v: 50, s: 19, r: 36, glut: 0, wucht: 1.6 }
  };
  // Anführer tragen eine Eigenart. Namen haben Gegner im Spiel nicht, ihr Aussehen genügt.
  const EIGENART = ['flink', 'zaeh', 'dornig', 'eisig'];
  const SEGEN = {
    wut: { name: 'Schrein der Wut', text: '50 % mehr Schaden' }, eile: { name: 'Schrein der Eile', text: '35 % schneller' },
    fuelle: { name: 'Schrein der Fülle', text: 'Doppelte Glut' }, schutz: { name: 'Schrein der Ruhe', text: 'Halber Schaden' }
  };
  const SEGENSDAUER = 25;
  // Besondere Augenblicke der Nacht: [Minute, was]
  const REGIE = [[1.2, 'schwarm'], [2, 'anfuehrer'], [3, 'kreis'], [3.8, 'anfuehrer'], [4.6, 'schwarm'], [5.3, 'anfuehrer'],
    [6, 'kreis2'], [6.7, 'anfuehrer'], [7.4, 'schwarm'], [8, 'anfuehrer'], [8.4, 'anfuehrer'], [9, 'kreis2'], [9.4, 'anfuehrer'], [10, 'endgegner']];

  const JE_SPLITTER = 2;     // so viele besiegte Anführer braucht es für einen Splitter
  const ERSTES = 40;         // spätestens beim wievielten Gegner das erste Stück einer Nacht fällt
  // Zerbrochene Glasfenster: tauchen zu zweit auf, weit draußen und in verschiedenen Richtungen. Wer den Wächter davor
  // besiegt, entdeckt einen Weg. ab: Minute, weck: so nah erwacht der Wächter, los: so weit weg gibt er auf.
  // leben: Ist das erste Fenster ganz, wird der andere Wächter stärker
  const FENSTER = { ab: 1, von: 2600, bis: 3200, weck: 320, los: 800, leben: [1, 2.4] };
  const SPLITTERGOLD = 60;   // gibt ein Splitter, wenn sich nichts mehr entwickeln kann
  const bedarf = stufe => Math.round(5 + 6.6 * (stufe - 1) + 0.9 * (stufe - 1) * (stufe - 1));

  // beginn: der Zauber, der von Anfang an wach ist. Alle anderen schlafen, bis eine Karte sie weckt.
  function neu(stand, seed, beginn) {
    const P = stand.profil;
    P.beginn = beginn = [beginn, P.beginn].find(id => LISTE.includes(id)) || LISTE[0];
    const S = stand.nacht = {
      zufall: seed | 0, nr: 1, zeit: 0, grad: P.grad, phase: 'lauf',
      x: 0, y: 0, ax: 0, ay: 0, lx: 1, ly: 0, blick: 1, geht: false,
      leben: 1, schon: 0, stufe: 1, erf: 0, karten: { [beginn]: 1 }, talente: {}, wach: { [beginn]: true }, wege: {}, offen: 0, splitter: 0, wahl: null, zurueck: null, mischen: 0, entdeckt: [],
      takt: {}, spiegel: false, lichter: [], dreh: 0, lang: 0, zweites: false, wiederkehr: false, segen: {},
      gegner: [], schuss: [], feind: [], felder: [], funde: [], orte: [],
      regie: { naechste: 1, i: 0, schrein: 35, fenster: 0 }, endgegner: 0,
      besiegt: 0, anfuehrer: 0, gold: 0, dinge: [], schadenNach: {}, erlitten: {}, letzter: '', W: null, ergebnis: null
    };
    werteNeu(stand);
    S.leben = S.W.leben; S.mischen = MISCHEN + S.W.mischen;
    if (S.W.besonders.fruehstart) { S.offen = 1; kartenLegen(stand); }
    return S;
  }

  // Nach Änderungen an Ausrüstung oder Rängen aufrufen
  function werteNeu(stand) {
    const S = stand.nacht, alt = S.W && S.W.leben, W = S.W = Heldin.werte(stand.profil, S);
    W.voll = Heldin.werte(stand.profil, { karten: S.karten, talente: S.talente }).raenge;   // auch die schlafenden Zauber
    W.zauber = {};
    for (const von in W.raenge) for (const id of Zauber.formen(von, S.wege[von])) W.zauber[id] = Zauber.werte(id, W);
    if (alt && W.leben > alt) S.leben += W.leben - alt;
    S.leben = Math.min(S.leben, W.leben);
    if (!W.zauber.eisspiegel) S.spiegel = false;
    if (!W.zauber.jagdlichter) S.lichter = [];
  }

  // ---------- Raster für schnelle Nachbarsuche (abgeleitet, wird nie gespeichert) ----------
  const kopf = new Int32Array(FACH), weiter = new Int32Array(1024), zx = new Int32Array(1024), zy = new Int32Array(1024);
  let rasterListe = [];
  const fach = (cx, cy) => ((cx * 73856093) ^ (cy * 19349663)) & (FACH - 1);
  function rastern(S) {
    kopf.fill(-1); rasterListe = S.gegner;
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
        const e = rasterListe[i];
        if (e.leben <= 0) continue;
        const dx = e.x - x, dy = e.y - y, d = r + e.r;
        if (dx * dx + dy * dy <= d * d && fn(e)) return;
      }
    }
  }
  const sichtbar = (S, e) => Math.abs(e.x - S.x) < SICHT_X && Math.abs(e.y - S.y) < SICHT_Y;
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

  // ---------- Gegner ----------
  const minute = S => S.zeit / SCHRITTE / 60;
  // Sanfter Auftakt: In den ersten zweieinhalb Minuten sind Gegner langsamer, schwächer und weniger. 0 → 1
  const auftakt = m => Math.min(1, m / 2.5);
  function gegnerNeu(S, art, x, y, eigenart) {
    if (S.gegner.length >= MENGE) return null;
    const A = ARTEN[art], m = Math.min(minute(S), 12), g = Heldin.GRADE[S.grad], fluch = 1 + S.W.fluch;
    const zaehigkeit = art === 'engel' ? g.leben : (1 + 0.45 * m + 0.068 * m * m) * g.leben;
    const e = {
      nr: S.nr++, art, x, y, ax: x, ay: y, leben: A.leben * zaehigkeit, voll: 0, v: A.v * Z.zwischen(S, 0.9, 1.1) * (0.7 + 0.3 * auftakt(m)) * fluch,
      // Nach dem sanften Auftakt verdoppelt sich der Schaden bis zum Ende der Nacht. Wegen der Schonfrist macht das mehr aus als noch mehr Gegner
      s: A.s * (0.62 + 0.14 * m) * (0.45 + 0.55 * auftakt(m)) * g.schaden * fluch, r: A.r, t: Z.zwischen(S, 0, 2), z: 0, hieb: 0, starr: 0, lang: 0, wund: 0, seit: S.zeit
    };
    if (eigenart) {
      e.elite = eigenart;
      e.leben *= (eigenart === 'zaeh' ? 22 : 13) * (g.anf || 1); e.r *= 1.6; e.s *= 1.7; e.v *= eigenart === 'flink' ? 1.7 : 1.1; e.tt = 0;
    }
    e.voll = e.leben;
    S.gegner.push(e);
    return e;
  }
  // Ein Punkt knapp außerhalb der Sicht
  function rand(S) {
    const X = SICHT_X + 25, Y = SICHT_Y + 95;
    // Oben und unten etwas häufiger, damit nicht alles von den Seiten kommt
    if (Z.chance(S, 0.45)) return [S.x + Z.zwischen(S, -X, X), S.y + (Z.chance(S, 0.5) ? -Y : Y)];
    return [S.x + (Z.chance(S, 0.5) ? -X : X), S.y + Z.zwischen(S, -Y, Y) * 0.8];
  }
  function mischung(m) {
    const l = [['daemon', 10]];
    if (m > 0.6) l.push(['fledermaus', 5]);
    if (m > 1.8) l.push(['succubus', 1 + m * 0.2]);
    if (m > 2.3) l.push(['gargoyle', 1 + m * 0.6]);
    if (m > 3.6) l.push(['vampir', 1.5 + m * 0.35]);
    return l;
  }
  // Jedes der beiden Fenster birgt einen unbekannten Weg, möglichst aus zwei Elementen. Sind alle bekannt, birgt es Beute („“)
  function fensterLegen(stand) {
    const S = stand.nacht, fremd = Zauber.WEGLISTE.filter(w => !Heldin.wegOffen(stand.profil, w));
    let w = Z.zwischen(S, 0, Math.PI * 2), ast = '';
    for (let i = 0; i < 2; i++) {
      const l = fremd.filter(x => WEGE[x].ast !== ast), birgt = fremd.length ? Z.waehle(S, l.length ? l : fremd) : '', d = Z.zwischen(S, FENSTER.von, FENSTER.bis);
      if (birgt) { fremd.splice(fremd.indexOf(birgt), 1); ast = WEGE[birgt].ast; }
      S.orte.push({ art: 'fenster', x: S.x + Math.cos(w) * d, y: S.y + Math.sin(w) * d, segen: '', birgt, waechter: 0, rest: 1, ganz: false });
      w += Math.PI + Z.zwischen(S, -1, 1);
    }
  }
  // Der Wächter erwacht, wenn die Zauberin näher kommt. Läuft sie fort, kehrt er ins Fenster zurück und behält seine Wunden
  function fensterWachen(S, ev) {
    for (const o of S.orte) {
      if (o.art !== 'fenster' || o.ganz) continue;
      const d = Math.hypot(o.x - S.x, o.y - S.y);
      if (!o.waechter && d < FENSTER.weck) {
        const e = gegnerNeu(S, 'gargoyle', o.x, o.y + 20, Z.waehle(S, ['flink', 'dornig', 'eisig']));
        if (!e) continue;
        e.waechter = true; e.voll *= FENSTER.leben[S.regie.fenster > 1 ? 1 : 0]; e.leben = e.voll * o.rest; o.waechter = e.nr;
        ev.push({ a: 'waechter', x: o.x, y: o.y });
      } else if (o.waechter && d > FENSTER.los) {
        const e = S.gegner.find(g => g.nr === o.waechter);
        if (e) { o.rest = Math.max(0.05, e.leben / e.voll); S.gegner = S.gegner.filter(g => g !== e); }
        o.waechter = 0;
      }
    }
  }
  // Der Wächter ist besiegt: Der Weg gehört der Zauberin für immer, und sein Zauber entwickelt sich sofort
  function fensterGanz(stand, o, ev) {
    const S = stand.nacht, weg = o.birgt, von = weg && WEGE[weg].von;
    o.ganz = true; o.waechter = 0; S.regie.fenster++;
    if (!weg) { dingLegen(stand, o.x, o.y + 70, { mind: 2 }, 4); ev.push({ a: 'fenster', weg: '', x: o.x, y: o.y }); return; }
    const geweckt = !S.wach[von], entwickelt = !S.wege[von];
    stand.profil.wege[weg] = true; S.entdeckt.push(weg);
    if (geweckt) { S.wach[von] = true; S.karten[von] = Math.max(1, S.karten[von] || 0); }
    if (entwickelt) S.wege[von] = weg; else fund(S, 'splitter', o.x, o.y + 70);   // schon entwickelt: dafür ein Splitter
    werteNeu(stand);
    ev.push({ a: 'fenster', weg, geweckt, entwickelt, x: o.x, y: o.y });
  }
  function regie(stand, ev) {
    const S = stand.nacht, m = minute(S), R = S.regie;
    const mehr = 1 + S.W.fluch;   // der Fluch lockt mehr an, außer Anführern und dem Endgegner
    R.naechste -= DT;
    if (R.naechste <= 0) {
      R.naechste = 0.8;
      const ziel = (S.endgegner ? 65 : Math.min(320, (26 + m * 33) * (0.5 + 0.5 * auftakt(m)))) * mehr, frei = ziel - S.gegner.length;
      const n = Math.min(frei, (3.2 + m * 1.75) * mehr), liste = mischung(m);
      let succubus = 0;
      for (const e of S.gegner) if (e.art === 'succubus') succubus++;
      for (let i = 0; i < n; i++) {
        let art = Z.gewichtet(S, liste, a => a[1])[0];
        if (art === 'succubus' && succubus++ >= (m < 6 ? 2 : 3)) art = 'daemon';
        const [x, y] = rand(S);
        gegnerNeu(S, art, x, y);
      }
    }
    while (R.i < REGIE.length && m >= REGIE[R.i][0]) {
      const was = REGIE[R.i++][1];
      if (was === 'schwarm') {
        const w = Z.zwischen(S, 0, Math.PI * 2);
        for (let i = 0; i < (22 + m * 4) * mehr; i++) gegnerNeu(S, 'fledermaus', S.x + Math.cos(w) * 560 + Z.zwischen(S, -150, 150), S.y + Math.sin(w) * 800 + Z.zwischen(S, -150, 150));
        ev.push({ a: 'ansage', text: 'Ein Schwarm zieht auf' });
      } else if (was === 'kreis' || was === 'kreis2') {
        const n = Math.round(38 * mehr), art = was === 'kreis' ? 'daemon' : 'gargoyle';
        for (let i = 0; i < n; i++) gegnerNeu(S, i % 3 && was === 'kreis2' ? 'daemon' : art, S.x + Math.cos(i / n * 6.283) * 365, S.y + Math.sin(i / n * 6.283) * 430);
        ev.push({ a: 'ansage', text: 'Sie kreisen dich ein' });
      } else if (was === 'anfuehrer') {
        const [x, y] = rand(S), art = Z.waehle(S, m < 3 ? ['daemon'] : ['daemon', 'gargoyle', 'vampir']);
        const e = gegnerNeu(S, art, x, y, Z.waehle(S, EIGENART));
        if (e) ev.push({ a: 'anfuehrer' });
      } else {
        const e = gegnerNeu(S, 'engel', S.x, S.y - SICHT_Y * 0.9);
        S.endgegner = e.nr;
        ev.push({ a: 'endgegner' });
      }
    }
    if (!R.fenster && m >= FENSTER.ab) { R.fenster = 1; fensterLegen(stand); ev.push({ a: 'ansage', text: 'In der Ferne leuchten zwei Fenster' }); }
    // Schreine: immer höchstens einer, außerhalb des Bildes. Truhen gibt es nur von Anführern
    if (!S.orte.some(o => o.art === 'schrein')) {
      R.schrein -= DT;
      if (R.schrein <= 0) {
        const w = Z.zwischen(S, 0, Math.PI * 2), d = Z.zwischen(S, 540, 880);
        S.orte.push({ art: 'schrein', x: S.x + Math.cos(w) * d, y: S.y + Math.sin(w) * d, segen: Z.waehle(S, Object.keys(SEGEN)) });
        R.schrein = 55;
      }
    }
  }

  function treffen(S, e, menge, ast, id, ev) {
    if (e.leben <= 0) return;
    if (S.segen.wut) menge *= 1.5;
    const krit = Z.chance(S, S.W.krit);
    if (krit) menge *= 1.5 + S.W.kritschaden;
    S.schadenNach[id] = (S.schadenNach[id] || 0) + Math.min(menge, e.leben);
    e.leben -= menge; e.wund = 3;
    ev.push({ a: 'schaden', x: e.x, y: e.y - e.r, n: Math.max(1, Math.round(menge)), k: krit, ast });
  }
  const bremsen = (e, s) => { e.lang = Math.max(e.lang, e.art === 'engel' ? s * 0.4 : s); };
  const erstarren = (e, s) => { e.starr = Math.max(e.starr, e.art === 'engel' ? 0 : e.elite ? s * 0.35 : s); if (e.art === 'engel') bremsen(e, s); };

  // Wer die Zauberin wie verletzt: art:rang:weise. Damit zählt die Nacht mit, woher der Schaden kam
  const WEISEN = ['nah', 'wucht', 'dorn'], RAENGE = ['', 'anfuehrer', 'waechter'];
  const quelle = (e, weise) => e.art + ':' + (e.waechter ? 'waechter' : e.elite ? 'anfuehrer' : '') + ':' + weise;
  function quelleLesen(q) {
    const [art, rang, weise, mehr] = String(q).split(':');
    return Object.hasOwn(ARTEN, art) && RAENGE.includes(rang) && WEISEN.includes(weise) && mehr === undefined ? { art, rang, weise } : null;
  }

  // von: siehe quelle. e: der Angreifer, wenn er sie berührt, sonst null
  function verletzen(S, menge, von, e, ev) {
    if (S.phase !== 'lauf' || S.schon > 0) return;
    const W = S.W, stachel = W.besonders.dornen;
    // Vergeltung trifft den Angreifer und alle, die sie gerade berühren
    if (e && (W.vergeltung || stachel)) {
      const n = menge * (W.vergeltung + (stachel ? 6 : 0)) + (stachel ? 40 : 0);
      treffen(S, e, n, 'dorn', 'dornen', ev); imKreis(S.x, S.y, 15, g => { if (g !== e) treffen(S, g, n, 'dorn', 'dornen', ev); });
      ev.push({ a: 'vergeltung', x: S.x, y: S.y });
    }
    if (W.besonders.ausweichen && Z.chance(S, 0.12)) { ev.push({ a: 'ausgewichen', x: S.x, y: S.y }); return; }
    S.schon = SCHONFRIST + W.schonfrist;
    if (S.spiegel) {
      const w = W.zauber.eisspiegel;
      S.spiegel = false; S.takt.eisspiegel = w.takt;
      ev.push({ a: 'splitter', x: S.x, y: S.y, r: w.radius });
      imKreis(S.x, S.y, w.radius, g => { treffen(S, g, w.schaden, 'frost', 'eisspiegel', ev); bremsen(g, 2); });
      return;
    }
    menge *= 1 - Heldin.schutz(W.ruestung);
    if (S.segen.schutz) menge *= 0.5;
    S.leben -= menge;
    const l = S.erlitten[von] = S.erlitten[von] || { n: 0, summe: 0, max: 0 };
    l.n++; l.summe += menge; l.max = Math.max(l.max, menge); S.letzter = von;
    ev.push({ a: 'verletzt', n: Math.max(1, Math.round(menge)) });
  }

  function gegnerZiehen(S, ev) {
    const mittel = {
      schiessen(e, w, v, s) { if (S.feind.length < 24) S.feind.push({ x: e.x, y: e.y, ax: e.x, ay: e.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, s, rest: 5, von: quelle(e, 'dorn') }); },
      rufen(art, x, y) { gegnerNeu(S, art, x, y); }
    };
    const mantel = S.W.zauber.reifmantel, n = S.gegner.length;
    let kalt = false, hieb = null, wucht = 0;
    for (let i = 0; i < n; i++) {
      const e = S.gegner[i];
      e.ax = e.x; e.ay = e.y;
      if (e.leben <= 0) continue;
      if (e.wund) e.wund--;
      e.hieb -= DT;
      const dx = S.x - e.x, dy = S.y - e.y, d = Math.hypot(dx, dy) || 1;
      if (e.starr > 0) e.starr -= DT;
      else {
        let f = 1;
        if (e.lang > 0) { e.lang -= DT; f = 0.6; }
        if (mantel && d < mantel.radius) f *= 1 - Math.min(0.6, mantel.bremse);
        const [vx, vy] = G.KI.gegner[e.art](S, e, DT, mittel);
        e.x += vx * f * DT; e.y += vy * f * DT;
        // Dornige Anführer werfen nach sichtbarem Ausholen drei Dornen im Fächer auf die Zauberin. Fliegt schon genug, warten sie
        if (e.elite === 'dornig') { e.tt += DT; if (e.tt > 5.2 && S.feind.length >= 4) e.tt = 3.7; if (e.tt > 5.2) { e.tt = 0; if (d < 450) for (let k = -1; k < 2; k++) mittel.schiessen(e, Math.atan2(dy, dx) + k * 0.35, 125, e.s * 0.6); } }
        if (e.elite === 'eisig' && d < 138) kalt = true;
      }
      // Zu weit abgehängt: auf der anderen Seite wieder auftauchen. Ein Wächter bleibt zurück
      if (!e.waechter && (Math.abs(dx) > SICHT_X + 190 || Math.abs(dy) > SICHT_Y + 190)) {
        if (e.elite || e.art === 'engel') { e.x += dx * 0.45; e.y += dy * 0.45; } else { const p = rand(S); e.x = p[0]; e.y = p[1]; }
        e.ax = e.x; e.ay = e.y; continue;
      }
      // Berührung
      const nah = e.r + 11;
      if (d < nah) {
        const s = e.s * (e.z === 2 && ARTEN[e.art].wucht || 1);
        if (e.hieb <= 0 && e.starr <= 0 && s > wucht) { hieb = e; wucht = s; }
        if (e.art !== 'engel') { e.x = S.x - dx / d * nah; e.y = S.y - dy / d * nah; }
      }
    }
    // Von allen, die sie berühren, trifft der Stärkste. Danach hat sie die Schonfrist
    if (hieb && S.schon <= 0) { hieb.hieb = 0.8; verletzen(S, wucht, quelle(hieb, hieb.z === 2 && ARTEN[hieb.art].wucht ? 'wucht' : 'nah'), hieb, ev); }
    S.lang = kalt ? 0.3 : Math.max(0, S.lang - DT);
    // Auseinanderschieben, je Schritt die Hälfte der Gegner
    for (let i = S.zeit & 1; i < n; i += 2) {
      const e = S.gegner[i];
      if (e.leben <= 0 || e.art === 'engel') continue;
      const cx = zx[i], cy = zy[i];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        for (let j = kopf[fach(cx + a, cy + b)]; j >= 0; j = weiter[j]) {
          if (j === i || zx[j] !== cx + a || zy[j] !== cy + b) continue;
          const o = S.gegner[j], dx = e.x - o.x, dy = e.y - o.y, R = (e.r + o.r) * 0.86, q = dx * dx + dy * dy;
          if (q >= R * R || o.leben <= 0) continue;
          const d = Math.sqrt(q) || 0.01, s = (R - d) * (o.r > e.r ? 0.45 : 0.28);
          e.x += dx / d * s; e.y += (dy || 0.01) / d * s;
        }
      }
    }
  }

  // ---------- Zauber ----------
  const schuss = (S, art, w, v, s, durch, rest, mehr) => S.schuss.push(Object.assign({ art, x: S.x, y: S.y - 8, ax: S.x, ay: S.y - 8, vx: Math.cos(w) * v, vy: Math.sin(w) * v, s, durch, rest, t: 0, traf: [] }, mehr));
  const WIRKEN = {
    funken(S, w, ev) {
      const ziele = naechste(S, w.anzahl);
      if (!ziele.length) return false;
      for (let i = 0; i < w.anzahl; i++) {
        const z = ziele[i % ziele.length], streu = i >= ziele.length ? (Math.ceil((i - ziele.length + 1) / 2) * 0.16 * (i % 2 ? 1 : -1)) : 0;
        schuss(S, 'funke', Math.atan2(z.y - S.y, z.x - S.x) + streu, w.tempo, w.schaden, w.durch, 2.2);
      }
      ev.push({ a: 'wurf', ast: 'glut' });
      return true;
    },
    eisdorn(S, w, ev) {
      const z = naechste(S, 1)[0];
      if (!z) return false;
      const r = Math.atan2(z.y - S.y, z.x - S.x);
      for (let i = 0; i < w.anzahl; i++) schuss(S, 'dorn', r + (i - (w.anzahl - 1) / 2) * 0.2, w.tempo, w.schaden, w.durch, 2, { l: w.langsam });
      ev.push({ a: 'wurf', ast: 'frost' });
      return true;
    },
    zuckblitz(S, w, ev) {
      const nah = naechste(S, 5 + w.anzahl, w.weite);
      if (!nah.length) return false;
      for (let i = 0; i < w.anzahl; i++) {
        const e = Z.waehle(S, nah);
        ev.push({ a: 'blitz', x: e.x, y: e.y });
        treffen(S, e, w.schaden * Z.zwischen(S, 0.3, 1.7), 'sturm', 'zuckblitz', ev);
        erstarren(e, w.starr);
      }
      return true;
    },
    springfunke(S, w, ev) {
      let e = naechste(S, 1, 390)[0];
      if (!e) return false;
      const weg = [[S.x, S.y - 10]], traf = [];
      for (let i = 0; i <= w.spruenge && e; i++) {
        weg.push([e.x, e.y]); traf.push(e.nr);
        treffen(S, e, w.schaden, 'sturm', 'springfunke', ev);
        let best = null, bd = w.weite * w.weite;
        imKreis(e.x, e.y, w.weite, g => { const d = (g.x - e.x) ** 2 + (g.y - e.y) ** 2; if (d < bd && !traf.includes(g.nr)) { bd = d; best = g; } });
        e = best;
      }
      ev.push({ a: 'kette', weg });
      return true;
    },
    frostring(S, w, ev) {
      let da = false;
      imKreis(S.x, S.y, w.radius, () => (da = true));
      if (!da) return false;
      imKreis(S.x, S.y, w.radius, e => { treffen(S, e, w.schaden, 'frost', 'frostring', ev); erstarren(e, w.starr); });
      ev.push({ a: 'ring', x: S.x, y: S.y, r: w.radius });
      return true;
    },
    sternenfall(S, w, ev) {
      const da = S.gegner.filter(e => e.leben > 0 && sichtbar(S, e));
      if (!da.length) return false;
      for (let i = 0; i < w.anzahl; i++) {
        const e = Z.waehle(S, da);
        S.felder.push({ art: 'stern', x: e.x + Z.zwischen(S, -12, 12), y: e.y + Z.zwischen(S, -12, 12), r: w.radius, rest: 0.6 + i * 0.12, dauer: 0.6 + i * 0.12, s: w.schaden, t: 0 });
      }
      return true;
    },
    hagel(S, w) {
      const da = S.gegner.filter(e => e.leben > 0 && sichtbar(S, e));
      if (!da.length) return false;
      // Dichteste Stelle aus einigen Stichproben
      let best = da[0], bn = -1;
      for (let i = 0; i < 8; i++) { const e = Z.waehle(S, da); let n = 0; imKreis(e.x, e.y, w.radius, () => { n++; }); if (n > bn) { bn = n; best = e; } }
      S.felder.push({ art: 'hagel', x: best.x, y: best.y, r: w.radius, rest: w.dauer, dauer: w.dauer, s: w.schaden, t: 0, l: w.langsam });
      return true;
    },
    sturmkugel(S, w, ev) {
      const z = naechste(S, 1)[0], r = z ? Math.atan2(z.y - S.y, z.x - S.x) : Math.atan2(S.ly, S.lx);
      for (let i = 0; i < w.anzahl; i++) schuss(S, 'kugel', r + i / w.anzahl * Math.PI * 2, w.tempo, w.schaden, w.ziele, w.dauer, { r: w.radius });
      ev.push({ a: 'wurf', ast: 'sturm' });
      return true;
    },
    wirbelsturm(S, w, ev) {
      const z = naechste(S, 1)[0], r = z ? Math.atan2(z.y - S.y, z.x - S.x) : Math.atan2(S.ly, S.lx);
      schuss(S, 'wirbel', r, w.tempo, w.schaden, w.ziele, w.dauer, { r: w.radius, sog: w.sog });
      ev.push({ a: 'wurf', ast: 'sturm' });
      return true;
    },
    gewitterkrone(S, w, ev) {
      const nah = naechste(S, w.ziele, w.radius);
      for (const e of nah) { ev.push({ a: 'zack', x: S.x, y: S.y - 58, zx: e.x, zy: e.y }); treffen(S, e, w.schaden, 'sturm', 'gewitterkrone', ev); }
      return nah.length > 0;
    },
    eislanze(S, w, ev) {
      const z = naechste(S, 1)[0];
      if (!z) return false;
      schuss(S, 'lanze', Math.atan2(z.y - S.y, z.x - S.x), w.tempo, w.schaden, 999, 2.2, { r: w.dick, starr: w.starr });
      ev.push({ a: 'wurf', ast: 'frost' });
      return true;
    },
    donner(S, w, ev) {
      let best = null;
      for (const e of S.gegner) if (e.leben > 0 && sichtbar(S, e) && (!best || e.leben > best.leben)) best = e;
      if (!best) return false;
      const { x, y } = best;
      treffen(S, best, w.schaden, 'sturm', 'donner', ev);
      imKreis(x, y, w.radius, e => { if (e !== best) treffen(S, e, w.schaden * 0.5, 'sturm', 'donner', ev); erstarren(e, w.starr); });
      ev.push({ a: 'donner', x, y, r: w.radius });
      return true;
    }
  };
  // Jagdlichter: Jedes Licht sucht sich ein Ziel, stürzt hin, zerplatzt dort in Glut und kehrt in den Kreis zurück
  function jagen(S, w, ev) {
    S.dreh = (S.dreh + 2 * DT) % (Math.PI * 2);
    while (S.lichter.length < w.anzahl) S.lichter.push({ x: S.x, y: S.y, ax: S.x, ay: S.y, z: 0, t: S.lichter.length * 0.15 });
    S.lichter.length = w.anzahl;
    let ziele = null;
    S.lichter.forEach((l, i) => {
      l.ax = l.x; l.ay = l.y; l.t -= DT;
      let e = l.z ? S.gegner.find(g => g.nr === l.z && g.leben > 0) : null;
      if (l.z && (!e || Math.hypot(e.x - S.x, e.y - S.y) > w.weite * 1.6)) { l.z = 0; e = null; }
      if (!e && l.t <= 0) { ziele = ziele || naechste(S, w.anzahl * 3, w.weite); if (ziele.length) { e = Z.waehle(S, ziele); l.z = e.nr; } }
      const a = S.dreh + i / w.anzahl * Math.PI * 2, zx = e ? e.x : S.x + Math.cos(a) * 62, zy = e ? e.y : S.y + Math.sin(a) * 62;
      const dx = zx - l.x, dy = zy - l.y, d = Math.hypot(dx, dy), s = w.tempo * DT;
      if (d > s) { l.x += dx / d * s; l.y += dy / d * s; } else { l.x = zx; l.y = zy; }
      if (e && d <= s + e.r) {
        imKreis(e.x, e.y, w.radius, g => { treffen(S, g, g === e ? w.schaden : w.schaden * 0.5, 'glut', 'jagdlichter', ev); });
        ev.push({ a: 'puff', x: e.x, y: e.y, r: w.radius });
        l.z = 0; l.t = w.takt;
      }
    });
  }
  function zaubern(S, ev) {
    const W = S.W;
    for (const id in W.zauber) {
      const w = W.zauber[id];
      if (id === 'zunder' || id === 'reifmantel') continue;   // wirken über Funkenwurf und in gegnerZiehen
      if (id === 'jagdlichter') { jagen(S, w, ev); continue; }
      if (id === 'irrlicht') {
        S.dreh = (S.dreh + w.dreh * DT) % (Math.PI * 2);
        if (S.zeit % 6 === 0) for (let i = 0; i < w.anzahl; i++) {
          const a = S.dreh + i / w.anzahl * Math.PI * 2;
          imKreis(S.x + Math.cos(a) * w.radius, S.y + Math.sin(a) * w.radius, w.dick, e => { treffen(S, e, w.schaden, 'glut', id, ev); });
        }
        continue;
      }
      if (id === 'eisspiegel') {
        if (!S.spiegel) { S.takt[id] = (S.takt[id] == null ? 1 : S.takt[id]) - DT; if (S.takt[id] <= 0) { S.spiegel = true; ev.push({ a: 'spiegel' }); } }
        continue;
      }
      S.takt[id] = (S.takt[id] == null ? 0.4 : S.takt[id]) - DT;
      if (S.takt[id] > 0) continue;
      if (id === 'glutspur') {
        if (S.geht) { S.felder.push({ art: 'spur', x: S.x, y: S.y + 6, r: w.radius, rest: w.dauer, dauer: w.dauer, s: w.schaden, t: 0 }); S.takt[id] = w.takt; }
        else S.takt[id] = 0.1;
        continue;
      }
      if (WIRKEN[id](S, w, ev)) {
        S.takt[id] = w.takt;
        if (W.besonders.doppelt && Z.chance(S, 0.15)) S.takt[id] = 0.15;
      } else S.takt[id] = 0.15;
    }
  }

  function schuesse(S, ev) {
    const zunder = S.W.zauber.zunder;
    for (const p of S.schuss) {
      p.ax = p.x; p.ay = p.y;
      p.x += p.vx * DT; p.y += p.vy * DT; p.rest -= DT; p.t += DT;
      if (p.art === 'wirbel') imKreis(p.x, p.y, p.r, e => {   // zieht Gegner zur Mitte, schwere kaum
        const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy), k = p.sog * DT * (e.art === 'engel' ? 0 : e.elite ? 0.3 : 1);
        if (d > 22) { e.x += dx / d * k; e.y += dy / d * k; }
      });
      if (p.art === 'kugel' || p.art === 'wirbel') {
        if (p.t >= 0.3) {
          p.t = 0; let n = 0;
          imKreis(p.x, p.y, p.r, e => { ev.push({ a: 'zack', x: p.x, y: p.y, zx: e.x, zy: e.y }); treffen(S, e, p.s, 'sturm', p.art === 'wirbel' ? 'wirbelsturm' : 'sturmkugel', ev); return ++n >= p.durch; });
        }
        continue;
      }
      imKreis(p.x, p.y, p.art === 'lanze' ? p.r : p.art === 'dorn' ? 8 : 6, e => {
        if (p.traf.includes(e.nr)) return false;
        p.traf.push(e.nr);
        if (p.art === 'dorn') { treffen(S, e, p.s, 'frost', 'eisdorn', ev); bremsen(e, p.l || 1.5); }
        else if (p.art === 'lanze') { treffen(S, e, p.s, 'frost', 'eislanze', ev); erstarren(e, p.starr); }
        else {
          treffen(S, e, p.s, 'glut', 'funken', ev);
          if (zunder) {
            ev.push({ a: 'puff', x: p.x, y: p.y, r: zunder.radius });
            imKreis(p.x, p.y, zunder.radius, g => { if (g !== e) treffen(S, g, p.s * zunder.anteil, 'glut', 'zunder', ev); });
          }
        }
        if (--p.durch <= 0) { p.rest = 0; return true; }
        return false;
      });
    }
    S.schuss = S.schuss.filter(p => p.rest > 0);
    for (const p of S.feind) {
      p.ax = p.x; p.ay = p.y;
      p.x += p.vx * DT; p.y += p.vy * DT; p.rest -= DT;
      if ((p.x - S.x) ** 2 + (p.y - S.y) ** 2 < TREFFER ** 2) { p.rest = 0; verletzen(S, p.s, p.von, null, ev); }
    }
    S.feind = S.feind.filter(p => p.rest > 0);
  }

  function felder(S, ev) {
    for (const f of S.felder) {
      f.rest -= DT; f.t -= DT;
      if (f.art === 'stern') {
        if (f.rest <= 0) { imKreis(f.x, f.y, f.r, e => { treffen(S, e, f.s, 'glut', 'sternenfall', ev); }); ev.push({ a: 'einschlag', x: f.x, y: f.y, r: f.r }); }
      } else if (f.t <= 0) {
        if (f.art === 'spur') { f.t = 0.5; imKreis(f.x, f.y, f.r, e => { treffen(S, e, f.s, 'glut', 'glutspur', ev); }); }
        else { f.t = 0.4; imKreis(f.x, f.y, f.r, e => { treffen(S, e, f.s, 'frost', 'hagel', ev); bremsen(e, f.l); }); }
      }
    }
    S.felder = S.felder.filter(f => f.rest > 0);
  }

  // ---------- Funde ----------
  const fund = (S, art, x, y, mehr) => { const f = Object.assign({ art, x, y, ax: x, ay: y, zu: 0 }, mehr); S.funde.push(f); return f; };
  function glutLegen(S, x, y, n) {
    if (S.funde.length > 260) { const g = S.funde.find(f => f.art === 'glut' && !f.zu); if (g) { g.n += n; return; } }
    fund(S, 'glut', x, y, { n });
  }
  const beutestufe = S => Math.round(1 + minute(S) * 0.9) + Heldin.GRADE[S.grad].beute;
  function dingLegen(stand, x, y, wunsch, plus) {
    const S = stand.nacht, ding = Beute.erzeugen(stand.profil, beutestufe(S) + (plus || 0), S.W.fund, wunsch);
    fund(S, 'ding', x, y, { ding });
  }
  // Gold, wie es bei der Zauberin ankommt: Schwerere Nächte lohnen mehr
  const lohn = (S, n) => Math.round(n * (1 + S.W.gold) * Heldin.GRADE[S.grad].lohn);
  // Die Truhe eines Anführers: zwei Stücke, manchmal ein drittes, und Gold
  function truheOeffnen(stand, o) {
    const S = stand.nacht;
    dingLegen(stand, o.x - 8, o.y - 38, { mind: 1 }, 3);
    dingLegen(stand, o.x + 34, o.y - 22, { mind: Z.chance(S, 0.45) ? 1 : 0 }, 2);
    if (Z.chance(S, 0.35 * (1 + S.W.fund))) dingLegen(stand, o.x + 28, o.y + 28, null, 3);
    if (S.W.besonders.truhenplus) dingLegen(stand, o.x - 34, o.y + 26, null, 2);
    fund(S, 'gold', o.x - 42, o.y - 8, { n: Z.ganz(S, 28, 46) });
  }
  function gestorben(stand, e, ev) {
    const S = stand.nacht, A = ARTEN[e.art];
    S.besiegt++;
    ev.push({ a: 'tod', art: e.art, x: e.x, y: e.y, r: e.r, elite: !!e.elite });
    if (S.W.lebenjetod) S.leben = Math.min(S.W.leben, S.leben + S.W.lebenjetod);
    if (S.W.besonders.totzunder && Z.chance(S, 0.12)) {
      ev.push({ a: 'puff', x: e.x, y: e.y, r: 60 });
      S.felder.push({ art: 'stern', x: e.x, y: e.y, r: 60, rest: 0.05, dauer: 0, s: e.voll * 0.6, t: 0 });
    }
    const streu = () => Z.zwischen(S, -26, 26);
    if (e.art === 'engel') {
      dingLegen(stand, e.x, e.y, { mind: 2 }, 4); ende(stand, true, ev);
      return;
    }
    if (e.waechter) {
      const o = S.orte.find(x => x.art === 'fenster' && x.waechter === e.nr); if (o) fensterGanz(stand, o, ev);
      for (let i = 0; i < 6; i++) glutLegen(S, e.x + streu(), e.y + streu(), 5 + Math.floor(minute(S)));
      return;
    }
    if (e.elite) {
      S.anfuehrer++; if (S.anfuehrer % JE_SPLITTER === 0) fund(S, 'splitter', e.x + 56, e.y + 6);
      for (let i = 0; i < 6; i++) glutLegen(S, e.x + streu(), e.y + streu(), 5 + Math.floor(minute(S)));
      S.orte.push({ art: 'truhe', x: e.x, y: e.y, segen: '' });
      if (Z.chance(S, 0.5)) fund(S, 'trank', e.x + streu(), e.y + streu());
      return;
    }
    glutLegen(S, e.x, e.y, A.glut);
    const r = Z.zahl(S), f = 1 + S.W.fund;
    // Das erste Stück einer Nacht lässt nicht lange auf sich warten
    const erstes = S.besiegt >= ERSTES && !S.dinge.length && !S.funde.some(x => x.art === 'ding');
    if (erstes || r < 0.0033 / (1 + 0.25 * minute(S)) * f) dingLegen(stand, e.x, e.y, null);
    else if (r < 0.018) fund(S, 'gold', e.x + 6, e.y, { n: Z.ganz(S, 2, 5) + Math.floor(minute(S) / 2) });
    else if (r < 0.0235) fund(S, 'trank', e.x - 6, e.y);
    else if (r < 0.0243) fund(S, 'sog', e.x, e.y);
  }

  function sammeln(stand, ev) {
    const S = stand.nacht, W = S.W, weite = SAMMELN * (1 + W.sammeln);
    for (const f of S.funde) {
      f.ax = f.x; f.ay = f.y;
      const dx = S.x - f.x, dy = S.y - f.y, d = Math.hypot(dx, dy);
      if (!f.zu && d < (f.art === 'ding' ? Math.max(40, weite * 0.6) : weite)) f.zu = 120;
      if (!f.zu) continue;
      f.zu += 700 * DT;
      const s = f.zu * DT;
      if (d > s + 10) { f.x += dx / d * s; f.y += dy / d * s; continue; }
      f.weg = true;
      if (f.art === 'glut') {
        const n = f.n * (1 + W.erfahrung) * (S.segen.fuelle ? 2 : 1);
        S.erf += n;
        ev.push({ a: 'glut' });
      } else if (f.art === 'gold') {
        const n = lohn(S, f.n);
        S.gold += n; ev.push({ a: 'gold', n, x: S.x, y: S.y });
      } else if (f.art === 'trank') {
        const n = W.leben * 0.25 * (W.besonders.trankplus ? 2 : 1);
        S.leben = Math.min(W.leben, S.leben + n); ev.push({ a: 'trank', n: Math.round(n), x: S.x, y: S.y });
      } else if (f.art === 'splitter') {
        // Entwickelt einen wachen Zauber, siehe entwickelnLegen. Gibt es keinen mehr, heilt er und bringt Gold
        const gabe = LISTE.filter(id => reif(stand, id)).length <= S.splitter;
        if (gabe) { S.leben = Math.min(W.leben, S.leben + W.leben * 0.5); S.gold += SPLITTERGOLD; } else S.splitter++;
        ev.push({ a: 'splitterfund', gabe, offen: Object.keys(stand.profil.wege).length > 0 });
      } else if (f.art === 'sog') {
        for (const g of S.funde) if (g.art === 'glut' && !g.zu) g.zu = 200;
        ev.push({ a: 'sog' });
      } else {
        const r = Heldin.aufnehmen(stand.profil, f.ding, stand.optionen.verwerten);
        S.dinge.push({ nr: f.ding.nr, name: f.ding.name, basis: f.ding.basis, guete: f.ding.guete, gold: r.gold });
        ev.push({ a: 'ding', ding: f.ding, gold: r.gold, voll: r.voll });
      }
    }
    S.funde = S.funde.filter(f => !f.weg);
    for (const o of S.orte) {
      const d = Math.hypot(o.x - S.x, o.y - S.y);
      if (d > 1900 && (o.art !== 'fenster' || o.ganz)) o.weg = true;
      if (d > 46 || o.art === 'fenster') continue;
      o.weg = true;
      if (o.art === 'truhe') {
        truheOeffnen(stand, o);
        ev.push({ a: 'truhe', x: o.x, y: o.y });
      } else {
        S.segen[o.segen] = SEGENSDAUER;
        ev.push({ a: 'schrein', segen: o.segen, x: o.x, y: o.y });
      }
    }
    S.orte = S.orte.filter(o => !o.weg);
  }

  // ---------- Aufstieg ----------
  // Alle sechs Zauber stehen in jeder Nacht bereit, aber nur einer ist von Anfang an wach
  const schlaeft = (stand, id) => !stand.nacht.wach[id];
  // Wach, noch ohne Weg, und mindestens einer ist freigeschaltet: Der Zauber kann sich entwickeln
  const reif = (stand, id) => { const S = stand.nacht; return !!S.wach[id] && !S.wege[id] && offeneWege(stand, id).length > 0; };
  const offeneWege = (stand, id) => ZAUBER[id].wege.filter(w => Heldin.wegOffen(stand.profil, w));
  // Ein Splitter wartet: Jeder Zauber, der sich entwickeln kann, steht zur Wahl. Mit einem offenen Weg gleich als
  // dieser Weg, mit zweien als „+funken“, dann folgt die Wahl des Wegs. Ist nur ein Zauber übrig, kommt sie sofort.
  function entwickelnLegen(stand) {
    const S = stand.nacht, l = LISTE.filter(id => reif(stand, id));
    if (!l.length) { S.splitter = 0; S.phase = 'lauf'; return; }
    S.wahl = l.length === 1 ? offeneWege(stand, l[0]) : l.map(id => { const w = offeneWege(stand, id); return w.length > 1 ? '+' + id : w[0]; });
    S.zurueck = null; S.phase = 'karten';
  }
  // Geht es in der offenen Auswahl ums Entwickeln und nicht um einen Aufstieg?
  const entwickelt = S => !!S.wahl && S.wahl.every(id => WEGE[id] || id[0] === '+');
  // Drei Karten: Solange etwas schläft, weckt mindestens eine. Mehr wecken nur, wenn es zu wenig zu verbessern gibt.
  // Höchstens eine gibt ein Talent, falls Talente.ALS_KARTE welche nennt.
  // Eine Karte ist ein Grundzauber, ein Talent oder eine Gabe („*gold“).
  function kartenLegen(stand) {
    const S = stand.nacht, n = S.W.besonders.vierkarten ? 4 : 3, wahl = [];
    const schlafend = LISTE.filter(id => schlaeft(stand, id)), wach = LISTE.filter(id => S.wach[id] && Heldin.lernbar(id, S.karten));
    const talente = Talente.ALS_KARTE.filter(id => Talente.rang(id, stand.profil.talente, S.talente) < Talente.HOECHST);
    const nehmen = l => { const id = Z.waehle(S, l); l.splice(l.indexOf(id), 1); wahl.push(id); };
    if (schlafend.length) nehmen(schlafend);
    if (talente.length && Z.chance(S, 0.5)) { nehmen(talente); talente.length = 0; }
    while (wahl.length < n && (wach.length || schlafend.length)) nehmen(wach.length ? wach : schlafend);
    if (wahl.length < n && talente.length) nehmen(talente);
    for (const e of ['*heilung', '*gold', '*sog']) if (wahl.length < n) wahl.push(e);
    for (let i = wahl.length - 1; i > 0; i--) { const j = Z.ganz(S, 0, i); [wahl[i], wahl[j]] = [wahl[j], wahl[i]]; }
    S.wahl = wahl; S.zurueck = null; S.phase = 'karten';
  }
  // Karten, Talente, wache Zauber und Wege, wie sie nach Wahl der Karte wären
  function mitKarte(stand, id) {
    const S = stand.nacht, n = {}; for (const k of ['karten', 'talente', 'wach', 'wege']) n[k] = Object.assign({}, S[k]);
    if (Talente.TALENTE[id]) n.talente[id] = (n.talente[id] || 0) + Talente.JE_KARTE;
    else if (WEGE[id]) n.wege[WEGE[id].von] = id;
    else { n.karten[id] = (n.karten[id] || 0) + 1; n.wach[id] = true; }   // die erste Karte weckt ihn
    return n;
  }
  function waehlen(stand, i) {
    const S = stand.nacht;
    if (!S || S.phase !== 'karten' || !S.wahl[i]) return false;
    const id = S.wahl[i];
    if (id[0] === '+') { S.zurueck = S.wahl; S.wahl = offeneWege(stand, id.slice(1)); return true; }   // erst noch den Weg wählen
    if (id === '*heilung') S.leben = S.W.leben;
    else if (id === '*gold') S.gold += 60;
    else if (id === '*sog') { for (const f of S.funde) if (f.art === 'glut' && !f.zu) f.zu = 200; }
    else Object.assign(S, mitKarte(stand, id));
    S.wahl = S.zurueck = null; if (WEGE[id]) S.splitter--; else S.offen--;
    werteNeu(stand);
    if (S.offen > 0) kartenLegen(stand); else if (S.splitter > 0) entwickelnLegen(stand); else S.phase = 'lauf';
    return true;
  }
  // Doch ein anderer Zauber: zurück zur Auswahl
  function zurueck(stand) {
    const S = stand.nacht;
    if (!S || S.phase !== 'karten' || !S.zurueck) return false;
    S.wahl = S.zurueck; S.zurueck = null;
    return true;
  }
  function mischen(stand) {
    const S = stand.nacht;
    if (!S || S.phase !== 'karten' || entwickelt(S) || S.mischen < 1) return false;
    S.mischen--; kartenLegen(stand);
    return true;
  }

  // ---------- Ende ----------
  function ende(stand, sieg, ev) {
    const S = stand.nacht, P = stand.profil;
    if (S.ergebnis) return;
    S.phase = 'ende';
    // Was beim Sieg noch am Boden liegt, gehört der Zauberin
    if (sieg) for (const o of S.orte) if (o.art === 'truhe') truheOeffnen(stand, o);
    if (sieg) for (const f of S.funde) {
      if (f.art === 'ding') {
        const r = Heldin.aufnehmen(P, f.ding, stand.optionen.verwerten);
        S.dinge.push({ nr: f.ding.nr, name: f.ding.name, basis: f.ding.basis, guete: f.ding.guete, gold: r.gold });
      } else if (f.art === 'gold') S.gold += lohn(S, f.n);
    }
    S.funde = [];
    const gold = Math.round(sieg ? S.gold + lohn(S, 150) : S.gold / 2);
    P.gold += gold;
    if (S.zeit >= 60 * SCHRITTE) P.ware = Heldin.WARE;   // neue Ware, außer die Nacht war gleich vorbei
    P.bilanz.naechte++; P.bilanz.besiegt += S.besiegt;
    P.bilanz.laengste = Math.max(P.bilanz.laengste, Math.floor(S.zeit / SCHRITTE));
    let neuerGrad = false;
    if (sieg) { P.bilanz.siege++; if (S.grad === P.freierGrad && P.freierGrad < Heldin.GRADE.length - 1) { P.freierGrad++; neuerGrad = true; } }
    S.ergebnis = { sieg, gold, neuerGrad };
    if (ev) ev.push({ a: 'ende', sieg });
  }
  const aufgeben = stand => { if (stand.nacht && !stand.nacht.ergebnis) ende(stand, false, null); };

  // ---------- Ein Zeitschritt ----------
  function schritt(stand, eingabe) {
    const S = stand.nacht, ev = [];
    if (!S || S.phase !== 'lauf') return ev;
    const W = S.W;
    S.zeit++;
    S.schon = Math.max(0, S.schon - DT);
    for (const k in S.segen) { S.segen[k] -= DT; if (S.segen[k] <= 0) delete S.segen[k]; }
    // Bewegung
    S.ax = S.x; S.ay = S.y;
    let ex = +eingabe.x || 0, ey = +eingabe.y || 0;
    const l = Math.hypot(ex, ey);
    S.geht = l > 0.12;
    if (S.geht) {
      // Die Eingabe gibt nur die Richtung vor: vom ersten Schritt an volles Tempo
      ex /= l; ey /= l;
      const v = LAUF * (1 + W.tempo) * (S.segen.eile ? 1.35 : 1) * (S.lang > 0 ? 0.7 : 1);
      S.x += ex * v * DT; S.y += ey * v * DT;
      S.lx = ex; S.ly = ey;
      if (Math.abs(ex) > 0.1) S.blick = ex < 0 ? -1 : 1;
    }
    S.leben = Math.min(W.leben, S.leben + W.regen * DT);

    regie(stand, ev); fensterWachen(S, ev);
    rastern(S);   // erst jetzt, damit auch die Neuen darin stehen
    gegnerZiehen(S, ev);
    rastern(S);
    zaubern(S, ev);
    schuesse(S, ev);
    felder(S, ev);

    const tote = [];
    S.gegner = S.gegner.filter(e => e.leben > 0 || (tote.push(e), false));
    for (const e of tote) gestorben(stand, e, ev);
    if (S.phase !== 'lauf') return ev;
    sammeln(stand, ev);

    if (S.leben <= 0) {
      // Aufstehen: erst durch das Talent, dann durch das Stundenglas, beides einmal je Nacht
      const talent = W.wiederkehr && !S.wiederkehr;
      if (talent || (W.besonders.zweitesleben && !S.zweites)) {
        S[talent ? 'wiederkehr' : 'zweites'] = true; S.leben = W.leben * (talent ? W.wiederkehr : 0.5); S.schon = AUFSTEHEN;
        for (const e of S.gegner) if (Math.hypot(e.x - S.x, e.y - S.y) < 390) erstarren(e, 3);
        ev.push({ a: 'zweites', talent, x: S.x, y: S.y });
      } else { S.leben = 0; ende(stand, false, ev); return ev; }
    }
    while (S.erf >= bedarf(S.stufe)) { S.erf -= bedarf(S.stufe); S.stufe++; S.offen++; }
    if (S.offen > 0) { ev.push({ a: 'aufstieg' }); kartenLegen(stand); } else if (S.splitter > 0) entwickelnLegen(stand);
    return ev;
  }

  G.Nacht = {
    quelleLesen, DT, SCHRITTE, DAUER, TREFFER, SCHONFRIST, MISCHEN, BREITE, LAUF, MENGE, ARTEN, EIGENART, SEGEN, SEGENSDAUER, SICHT_X, SICHT_Y, REGIE,
    neu, schritt, waehlen, zurueck, mischen, aufgeben, werteNeu, bedarf, kartenLegen, entwickelnLegen, entwickelt, SPLITTERGOLD, JE_SPLITTER, ERSTES, FENSTER, schlaeft, reif, offeneWege, mitKarte, minute
  };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
