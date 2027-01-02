// Eine Nacht in der Burgruine: feste Zeitschritte, Zustand als reines JSON.
// Nacht.schritt(stand, eingabe) rechnet einen Schritt weiter und liefert Ereignisse für die Oberfläche.
// Gegner und Fenster kommen aus regie.js, Funde aus funde.js, Karten aus karten.js, die Zauber aus wirken.js und linsen.js.
(function (G) {
  'use strict';
  const Z = G.Zufall, F = G.Feld, { Zauber, Heldin, Fortschritt, Linsen, Wirken, Regie, Funde, Karten } = G, { LISTE } = Zauber;
  const { DT, laenge, BREITE, SICHT_X, SICHT_Y, rastern, erstarren } = F, { SCHRITTE, ARTEN, RING, gegnerNeu, rand } = Regie, { GOLD, bedarf, lohn, heilen } = Funde;
  // Trefferzone der Zauberin für Geschosse: ein Kreis genau in der Mitte der Figur, bewusst viel kleiner als sie
  // (gut 40 % ihrer Höhe). Die Oberfläche zeichnet sie um denselben Punkt
  const TREFFER = 15;
  // Schonfrist: So viele Sekunden nach einem Treffer verletzt sie nichts. Ein Schwarm trifft damit nacheinander statt auf einmal
  const SCHONFRIST = 0.24, AUFSTEHEN = 1.5, MISCHEN = 2;
  const LAUF = 120;

  // beginn: der Zauber, der von Anfang an wach ist, welche zur Wahl stehen, sagt Fortschritt.beginn. Alle anderen weckt erst eine Karte.
  function neu(stand, seed, beginn) {
    const P = stand.profil, darf = Fortschritt.beginn(P);
    P.beginn = beginn = [beginn, P.beginn].find(id => darf.includes(id)) || darf[0];
    const S = stand.nacht = {
      zufall: seed | 0, nr: 1, zeit: 0, grad: P.grad, phase: 'lauf',
      x: 0, y: 0, ax: 0, ay: 0, lx: 1, ly: 0, blick: 1, geht: false,
      leben: 1, schon: 0, lang: 0, wiederkehr: false, segen: {},
      // Zauber: raenge nennt die wachen mit ihrem Rang, evo ihre Evolution, linse die Linse in ihnen. folge zählt ihre Einsätze, stelle: wohin der nächste geht, siehe wirken.js
      raenge: { [beginn]: 1 }, evo: {}, linse: {}, takt: {}, folge: {}, stelle: {}, ladung: {}, seelen: {}, violett: 0, panzer: 0, quellt: 0, wirkungen: [],
      // Aufstieg: offen, truhen und beute zählen Auswahlen, die noch ausstehen. aus: woher die Karten in wahl stammen.
      // bewacht: die Linsen aus Truhen schlafender Anführer, in der Reihenfolge, in der sie zur Wahl stehen
      stufe: 1, erf: 0, offen: 0, truhen: 0, bewacht: [], beute: 0, wahl: null, aus: '', mischen: 0, entdeckt: [],
      hand: [],   // verdiente Evolutionen, die noch zu zünden sind, siehe zuenden in karten.js
      gegner: [], feind: [], funde: [], orte: [],
      regie: { naechste: 1, i: 0, phase: 0, schrein: 35, fenster: 0, schlaf: Regie.SCHLAF.staerken.map(() => 0) }, endgegner: 0,   // phase: so viele sind überstanden, schlaf: so viele Anführer jeder Stärke gab es schon
      rufe: 0, rufpause: 0,   // so viele Anführer hat sie schon gerufen, und so viele Sekunden dauert es bis zum nächsten Ruf
      besiegt: 0, anfuehrer: 0, waechter: 0, steine: 0, tat: Fortschritt.zaehler(), gold: 0, schadenNach: {}, erlitten: {}, letzter: '', W: null, ergebnis: null
    };
    werteNeu(stand);
    S.leben = S.W.leben; S.mischen = MISCHEN + S.W.mischen;
    return S;
  }
  // Nach jeder Wahl, jedem Regler und nach dem Laden aufrufen. W.zauber: Werte der wachen Zauber, W.geist: womit ihre Geister wirken, W.gegner: siehe regler.js
  function werteNeu(stand) {
    const S = stand.nacht, alt = S.W && S.W.leben, W = S.W = Heldin.werte(stand.profil);
    W.zauber = {}; W.geist = {}; W.gegner = G.Regler.werte(stand.regler);
    for (const id of LISTE) if (S.raenge[id]) { W.zauber[id] = Karten.zauberwerte(S, W, id); W.geist[id] = Linsen.geistwerte(id, S.raenge[id], W); }
    if (alt && W.leben > alt) S.leben += W.leben - alt;
    S.leben = Math.min(S.leben, W.leben); if (!S.raenge.eispanzer) S.panzer = 0;
  }

  // Wer die Zauberin wie verletzt: art:rang:weise. Damit zählt die Nacht mit, woher der Schaden kam
  const WEISEN = ['nah', 'wucht', 'dorn'], RAENGE = ['', 'anfuehrer', 'waechter'];
  const quelle = (e, weise) => e.art + ':' + (e.waechter ? 'waechter' : e.elite ? 'anfuehrer' : '') + ':' + weise;
  function quelleLesen(q) {
    const [art, rang, weise, mehr] = String(q).split(':');
    return Object.hasOwn(ARTEN, art) && RAENGE.includes(rang) && WEISEN.includes(weise) && mehr === undefined ? { art, rang, weise } : null;
  }
  // von: siehe quelle
  function verletzen(S, menge, von, ev) {
    if (S.phase !== 'lauf' || S.schon > 0) return;
    const W = S.W;
    S.schon = SCHONFRIST + W.schonfrist;
    if (Wirken.abfangen(S, ev)) return;
    menge = Linsen.ruestung(S, Math.max(Math.min(1, menge), menge - W.schutz) * (S.segen.schutz ? 0.5 : 1), ev);
    S.leben -= menge; S.tat.heil = 0;
    const l = S.erlitten[von] = S.erlitten[von] || { n: 0, summe: 0, max: 0 };
    l.n++; l.summe += menge; l.max = Math.max(l.max, menge); S.letzter = von;
    ev.push({ a: 'verletzt', n: Math.max(1, Math.round(menge)) });
  }

  const kraft = e => e.s * (e.weihe > 0 ? F.WEIHE : 1);   // wie hart ein Gegner gerade zuschlägt
  const haelt = e => !!e.elite && e.hieb > 0;   // hat gerade getroffen und hält inne. Auch Wächter tragen eine Eigenart
  // Weg zu seinem Platz im Kreis
  function einreihen(e, ring) {
    const x = ring.x + Math.cos(e.ring) * ring.r * Regie.form(ring) - e.x, y = ring.y + Math.sin(e.ring) * ring.r - e.y, d = laenge(x, y), v = Math.min(!ring.wand && ring.r > RING.von - 10 ? RING.anmarsch * 1.2 : RING.tempo, d / DT);
    return d < 0.01 ? [0, 0] : [x / d * v, y / d * v];
  }
  // Geradewegs auf einen Schatten der Schattenlinse zu, bis er dicht davor steht
  function herbei(e, p) { const dx = p.x - e.x, dy = p.y - e.y, d = laenge(dx, dy) || 1; return d < e.r + 14 ? [0, 0] : [dx / d * e.v, dy / d * e.v]; }
  function gegnerZiehen(S, ev) {
    const steht = e => !!S.regie.ring && e.ring !== undefined;   // gehört zu einem Kreis, der noch hält
    const mittel = {
      schiessen(e, w, v, mal) { if (S.feind.length < 24) S.feind.push({ x: e.x, y: e.y, ax: e.x, ay: e.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, s: kraft(e) * mal, rest: 5, von: quelle(e, 'dorn') }); },
      rufen(art, x, y) { gegnerNeu(S, art, x, y); }
    };
    const n = S.gegner.length, bremst = Linsen.zonen(S), lockt = Linsen.lockt(S), festes = Regie.festes(S);
    let kalt = false, hieb = null, wucht = 0, fort = false;
    for (let i = 0; i < n; i++) {
      const e = S.gegner[i];
      e.ax = e.x; e.ay = e.y;
      if (e.leben <= 0) continue;
      if (e.wund) e.wund--;
      if (e.weihe > 0) e.weihe -= DT;
      if (e.eis > 0) e.eis -= DT;
      if (e.kalt > 0) e.kalt -= DT;
      e.hieb -= DT;
      if (e.sx || e.sy) { const k = 0.3; e.x += e.sx * k; e.y += e.sy * k; e.sx *= 1 - k; e.sy *= 1 - k; if (Math.abs(e.sx) + Math.abs(e.sy) < 0.5) e.sx = e.sy = 0; }
      const dx = S.x - e.x, dy = S.y - e.y, d = laenge(dx, dy) || 1;
      if (e.starr > 0) e.starr -= DT;
      else if (!haelt(e)) {
        let f = 1;
        if (e.lang > 0) { e.lang -= DT; f = F.LANGSAM; }
        const zeit = bremst ? bremst(e) : 1, zu = lockt && !steht(e) ? lockt(e) : null; f *= zeit;   // im Rosenbusch vergeht für ihn weniger Zeit. zu: der Schatten, der ihn anlockt
        const [vx, vy] = steht(e) ? einreihen(e, S.regie.ring) : zu ? herbei(e, zu) : e.zug !== undefined ? [Math.cos(e.zug) * e.v, Math.sin(e.zug) * e.v] : G.KI.gegner[e.art](S, e, DT * zeit, mittel);
        e.x += vx * f * DT; e.y += vy * f * DT;
        // Dornige Anführer werfen nach sichtbarem Ausholen drei Dornen im Fächer auf die Zauberin. Fliegt schon genug, warten sie
        if (e.elite === 'dornig') { const T = S.W.gegner.anfuehrer.dornen; e.tt += DT * zeit; if (e.tt > T && S.feind.length >= 4) e.tt = T - 1.5; if (e.tt > T) { e.tt = 0; if (d < 450) for (let k = -1; k < 2; k++) mittel.schiessen(e, Math.atan2(dy, dx) + k * 0.35, 125, 0.6); } }
        if (e.elite === 'eisig' && d < 138) kalt = true;
      }
      // Zu weit abgehängt: Anführer, Wächter und Endgegner rücken ein Stück näher. In Level 1 verschwinden gewöhnliche Gegner, und die Welle füllt mit frischen auf
      // (vom Nutzer, siehe ABSTAND). In Level 2 und 3 tauchen sie auf einer anderen Seite wieder auf
      const grosser = e.elite || e.art === 'engel', geht = festes && !grosser;
      if (!steht(e) && e.art !== 'sarg' && (geht ? Regie.abgehaengt(S, e) : Math.abs(dx) > SICHT_X + 190 || Math.abs(dy) > SICHT_Y + 190)) {
        if (geht) { e.weg = fort = true; continue; }
        if (grosser) { e.x += dx * 0.45; e.y += dy * 0.45; } else { const p = rand(S); e.x = p[0]; e.y = p[1]; }
        e.ax = e.x; e.ay = e.y; continue;
      }
      // Berührung
      const nah = e.r + 11;
      if (d < nah) {
        const s = kraft(e) * (e.z === 2 && ARTEN[e.art].wucht || 1);
        if (e.hieb <= 0 && e.starr <= 0 && s > wucht) { hieb = e; wucht = s; }
        if (steht(e) || e.art === 'sarg') { S.x = e.x + dx / d * nah; S.y = e.y + dy / d * nah; } else if (e.art !== 'engel') { e.x = S.x - dx / d * nah; e.y = S.y - dy / d * nah; }
      }
    }
    // Von allen, die sie berühren, trifft der Stärkste. Danach hat sie die Schonfrist
    if (hieb && S.schon <= 0) {
      const von = quelle(hieb, hieb.z === 2 && ARTEN[hieb.art].wucht ? 'wucht' : 'nah');
      if (hieb.elite) { hieb.hieb = S.W.gegner.anfuehrer.innehalten; hieb.z = hieb.t = 0; } else hieb.hieb = 0.8;   // ein Sprung endet mit dem Treffer
      verletzen(S, wucht, von, ev);
    }
    S.lang = kalt ? 0.3 : Math.max(0, S.lang - DT);
    F.auseinander(S, n);
    if (fort) S.gegner = S.gegner.filter(e => !e.weg);   // gleich, damit der nächste Takt schon auffüllt
  }
  function feindeFliegen(S, ev) {
    for (const p of S.feind) {
      p.ax = p.x; p.ay = p.y; p.x += p.vx * DT; p.y += p.vy * DT; p.rest -= DT;
      if ((p.x - S.x) ** 2 + (p.y - S.y) ** 2 < TREFFER ** 2) { p.rest = 0; verletzen(S, p.s, p.von, ev); }
    }
    S.feind = S.feind.filter(p => p.rest > 0);
  }

  // ---------- Ende ----------
  // Die längste Nacht zählt als Rekord, solange noch keine bis zum Endgegner reichte. Danach hieße länger nur, länger gegen ihn zu kämpfen
  const zaehltRekord = P => P.bilanz.laengste > 0 && P.bilanz.laengste < Regie.DAUER;
  function ende(stand, sieg, ev) {
    const S = stand.nacht, P = stand.profil;
    if (S.ergebnis) return;
    S.phase = 'ende';
    // Was beim Sieg noch am Boden liegt, gehört der Zauberin
    if (sieg) {
      S.gold += lohn(S, GOLD.sieg);
      for (const o of S.orte) if (o.art === 'truhe') S.gold += lohn(S, GOLD.gabe);
      for (const f of S.funde) if (f.art === 'gold') S.gold += lohn(S, f.n);
    }
    S.funde = [];
    P.gold += S.gold; const vorher = Object.assign({}, P.taten), frei = Fortschritt.gutschreiben(P, S);
    P.bilanz.naechte++; for (const k of ['besiegt', 'waechter', 'steine']) P.bilanz[k] += S[k];
    Fortschritt.merken(P, S.grad, Fortschritt.startzauber(S), sieg ? Fortschritt.SIEG : S.regie.phase);
    const rekord = zaehltRekord(P) && S.zeit > P.bilanz.laengste * SCHRITTE; P.bilanz.laengste = Math.max(P.bilanz.laengste, Math.floor(S.zeit / SCHRITTE));
    let neuerGrad = false;
    if (sieg) { P.bilanz.siege++; if (!P.alles && S.grad === P.freierGrad && P.freierGrad < Heldin.GRADE.length - 1) { P.freierGrad++; neuerGrad = true; } }
    S.ergebnis = { sieg, neuerGrad, frei, vorher, rekord };   // frei: was die Taten dieser Nacht freigeschaltet haben, vorher: wie weit sie bis dahin war
    if (ev) ev.push({ a: 'ende', sieg });
  }
  const aufgeben = stand => { if (stand.nacht && !stand.nacht.ergebnis) ende(stand, false, null); };

  function gestorben(stand, e, ev) {
    const S = stand.nacht; S.besiegt++;
    ev.push({ a: 'tod', art: e.art, x: e.x, y: e.y, r: e.r, elite: !!e.elite, waechter: !!e.waechter, verbrannt: !!e.verbrannt });
    F.ueberspringen(S, e); Linsen.gefallen(S, e, ev);
    if (e.art === 'engel') ende(stand, true, ev); else Funde.hinterlassen(S, e, ev);
  }

  // ---------- Ein Zeitschritt ----------
  // eingabe: wohin sie läuft (x, y), welche Evolution aus S.hand sie gerade zündet (zuenden) und ob sie einen Anführer ruft (rufen)
  // bild: welcher Teil des Bildes frei ist, siehe BILD in funde.js. Fehlt es, gilt das iPhone 13 Pro Max
  function schritt(stand, eingabe, bild) {
    const S = stand.nacht, ev = [];
    if (!S || S.phase !== 'lauf') return ev;
    const W = S.W;
    S.zeit++;
    S.schon = Math.max(0, S.schon - DT);
    for (const k in S.segen) { S.segen[k] -= DT; if (S.segen[k] <= 0) delete S.segen[k]; }
    // Bewegung
    S.ax = S.x; S.ay = S.y;
    let ex = +eingabe.x || 0, ey = +eingabe.y || 0;
    const l = laenge(ex, ey);
    S.geht = l > 0.12;
    if (S.geht) {
      // Die Eingabe gibt nur die Richtung vor: vom ersten Schritt an volles Tempo
      ex /= l; ey /= l;
      const v = LAUF * (1 + W.tempo) * (S.segen.eile ? 1.35 : 1) * (S.lang > 0 ? 0.7 : 1);
      S.x += ex * v * DT; S.y += ey * v * DT;
      S.lx = ex; S.ly = ey;
      if (Math.abs(ex) > 0.1) S.blick = ex < 0 ? -1 : 1;
    }
    heilen(S, W.regen * DT);

    Regie.regie(S, ev); Regie.fensterWachen(S, ev); Regie.schlaefer(stand, ev); if (eingabe.rufen) Regie.rufen(S, ev);
    rastern(S);   // erst jetzt, damit auch die Neuen darin stehen
    gegnerZiehen(S, ev); feindeFliegen(S, ev);
    if (eingabe.zuenden) Karten.zuenden(stand, eingabe.zuenden, ev);
    rastern(S);
    Wirken.zaubern(S, ev); Wirken.laufen(S, ev); F.brennen(S);

    const tote = S.gegner.filter(e => e.leben <= 0);
    for (const e of tote) gestorben(stand, e, ev);   // solange sie noch im Raster stehen, finden sie ihre Nachbarn
    if (tote.length) S.gegner = S.gegner.filter(e => e.leben > 0);
    if (S.phase !== 'lauf') return ev;
    Funde.sammeln(S, ev, bild);

    if (S.leben <= 0) {
      if (W.wiederkehr && !S.wiederkehr) {   // Aufstehen, einmal je Nacht
        S.wiederkehr = true; S.leben = W.leben * W.wiederkehr; S.schon = AUFSTEHEN;
        for (const e of S.gegner) if (laenge(e.x - S.x, e.y - S.y) < 390) { erstarren(e, 3); e.kalt = e.starr; }
        ev.push({ a: 'wiederkehr', x: S.x, y: S.y });
      } else { S.leben = 0; ende(stand, false, ev); return ev; }
    }
    while (S.erf >= bedarf(S.stufe)) { S.erf -= bedarf(S.stufe); S.stufe++; S.offen++; }
    if (S.offen > 0) ev.push({ a: 'aufstieg' });
    if (S.zeit === stand.profil.bilanz.laengste * SCHRITTE + 1 && zaehltRekord(stand.profil)) ev.push({ a: 'rekord' });
    Fortschritt.messen(stand, ev);
    Karten.weiter(stand);
    return ev;
  }

  G.Nacht = Object.assign({}, Regie, Funde, Karten, { DT, TREFFER, SCHONFRIST, haelt, MISCHEN, BREITE, LAUF, SICHT_X, SICHT_Y, neu, schritt, aufgeben, werteNeu, quelleLesen });
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
