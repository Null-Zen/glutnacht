// Eine Nacht in der Burgruine: feste Zeitschritte, Zustand als reines JSON.
// Nacht.schritt(stand, eingabe) rechnet einen Schritt weiter und liefert Ereignisse für die Oberfläche.
(function (G) {
  'use strict';
  const Z = G.Zufall, F = G.Feld, { Zauber, Heldin, Wirken } = G, { ZAUBER, LISTE, WEGE, WANDEL, LINSEN } = Zauber;
  const { DT, laenge, BREITE, SICHT_X, SICHT_Y, rastern, imKreis, erstarren, schaden } = F;
  const SCHRITTE = 30, DAUER = 660;     // Der Endgegner kommt nach 11 Minuten
  // Trefferzone der Zauberin für Geschosse: ein Kreis genau in der Mitte der Figur, bewusst viel kleiner als sie
  // (gut 40 % ihrer Höhe). Die Oberfläche zeichnet sie um denselben Punkt
  const TREFFER = 15;
  // Schonfrist: So viele Sekunden nach einem Treffer verletzt sie nichts. Ein Schwarm trifft damit nacheinander statt auf einmal
  // INNEHALTEN: So lange bleiben Anführer und Wächter nach ihrem Treffer stehen, damit sie entkommen kann
  const INNEHALTEN = 1, SCHONFRIST = 0.24, AUFSTEHEN = 1.5, MISCHEN = 2;
  const LAUF = 120, SAMMELN = 62, MENGE = 440;

  // Wie die Nacht schwerer wird. Zwischen den Zeilen steigt alles gleichmäßig an, danach gilt die letzte weiter
  //  Minute, Leben, Schaden, Tempo, höchstens zugleich, neue je Welle
  const VERLAUF = [
    [0, 0.85, 0.3, 0.7, 14, 3.2],
    [2.5, 2.1, 0.9, 0.95, 98, 7.4],
    [5, 5.7, 1.6, 1, 170, 11.8],
    [7.5, 22, 2.6, 1.06, 260, 16.5],
    [10, 64, 3.4, 1.12, 330, 21],
    [12, 105, 4.1, 1.15, 330, 25]];
  const WELLE = 0.8;         // Sekunden zwischen zwei Wellen
  function verlauf(m) {
    let i = 1; while (i < VERLAUF.length - 1 && m > VERLAUF[i][0]) i++;
    const a = VERLAUF[i - 1], b = VERLAUF[i], k = Math.min(1, (m - a[0]) / (b[0] - a[0])), x = j => a[j] + (b[j] - a[j]) * k;
    return { leben: x(1), schaden: x(2), tempo: x(3), hoechst: x(4), neue: x(5) };
  }

  // Jede Art hat eine Aufgabe: Dämonen drängen, Fledermäuse hetzen, der Gargoyle hält auf, der Succubus zwingt zum Ausweichen,
  // der Vampir zerfällt beim Sterben in Fledermäuse. Springen und stürmen dürfen nur Anführer und der Endgegner. Die Kleinen im
  // Gedränge schlagen mild zu. Hart trifft nur, wen man kommen sieht: der langsame Gargoyle, der angekündigte Dorn, Anführer, und mit „wucht“ der Sprung eines Anführers und der Ansturm des Endgegners.
  // ab: Minute, haeufig: Gewicht in der Mischung und wie schnell es je Minute steigt
  const ARTEN = {
    daemon: { leben: 11, v: 54, s: 8, r: 13, glut: 1, ab: 0, haeufig: [10, 0] },
    fledermaus: { leben: 6, v: 88, s: 5, r: 10, glut: 1, ab: 0.6, haeufig: [5, 0] },
    succubus: { leben: 24, v: 53, s: 11, r: 13, glut: 3, ab: 1.8, haeufig: [1, 0.2] },
    gargoyle: { leben: 52, v: 39, s: 20, r: 18, glut: 4, ab: 2.6, haeufig: [0.5, 0.5] },
    vampir: { leben: 48, v: 69, s: 14, r: 14, glut: 1, wucht: 1.5, zerfall: 2, ab: 4.4, haeufig: [0.5, 0.45] },
    engel: { leben: 20000, v: 50, s: 19, r: 36, glut: 0, wucht: 1.6 }
  };
  // Anführer tragen eine Eigenart. Namen haben Gegner im Spiel nicht, ihr Aussehen genügt.
  const EIGENART = ['flink', 'dornig', 'eisig'];
  const ANFUEHRER = { leben: 15, schaden: 1.7, tempo: 1.1, flink: 1.7, groesse: 1.6 };
  const SEGEN = {
    wut: { name: 'Schrein der Wut', text: '50 % mehr Schaden' }, eile: { name: 'Schrein der Eile', text: '35 % schneller' },
    fuelle: { name: 'Schrein der Fülle', text: 'Doppelte Glut' }, schutz: { name: 'Schrein der Ruhe', text: 'Halber Schaden' }
  };
  const SEGENSDAUER = 25;
  const VERGESSEN = 2 * BREITE;   // so weit weg verschwinden Schreine und ganze Fenster. Ein neuer Schrein verdrängt nie einen alten
  // Besondere Augenblicke der Nacht: [Minute, was]. Alle zwei Minuten ein Anführer, dazwischen Schwärme und Kreise
  const REGIE = [[1, 'anfuehrer'], [1.6, 'schwarm'], [2.5, 'kreis'], [3, 'anfuehrer'], [4.2, 'schwarm'], [5, 'anfuehrer'],
    [6, 'kreis'], [7, 'anfuehrer'], [7.8, 'schwarm'], [9, 'anfuehrer'], [9.8, 'kreis'], [DAUER / 60, 'endgegner']];
  // Einkreisung: Gargoyles stehen Schulter an Schulter im Kreis, der sich langsam zuzieht. Sie lassen sich nicht beiseiteschieben, die
  // Zauberin muss sich eine Lücke schlagen. Ist sie draußen oder der Kreis eng, löst er sich auf und jeder läuft wieder für sich.
  // von, bis: Umkreis am Anfang und am Ende, zu: wie schnell er schrumpft, tempo: wie schnell jeder auf seinen Platz rückt,
  // leben, schaden: gemessen an gewöhnlichen Gargoyles, der erste Kreis ist zäher, weil sie da noch schwach sind, glut: was jeder hinterlässt
  const RING = { zahl: 66, von: 480, bis: 165, zu: 26, tempo: 95, leben: [2, 1], schaden: 0.5, glut: 2 };
  // Das zerbrochene Glasfenster: eines je Nacht, weit draußen. Es öffnet sich erst, wenn sein Zauber hoch genug für seinen Weg ist.
  // Wer dann den Wächter davor besiegt, entdeckt ihn. ab: Minute, in der es aufleuchtet, weck: so nah erwacht der Wächter,
  // los: so weit weg gibt er auf, leben: um so viel zäher ist er als ein Anführer
  const FENSTER = { ab: 2, von: 2300, bis: 2900, weck: 320, los: 800, leben: 1.3 };
  const GOLD = { truhe: [30, 50], gabe: 60, sieg: 200 };
  const FUNDARTEN = ['glut', 'gold', 'trank', 'sog'];
  const FUNDE = { gold: 0.0125, trank: 0.0055, sog: 0.001 };   // Chance je besiegtem Gegner
  const ERSTES = 40;         // der wievielte Gegner sicher Gold fallen lässt, damit keine Nacht leer ausgeht
  const bedarf = stufe => Math.round(5 + 6 * (stufe - 1) + 1.3 * (stufe - 1) * (stufe - 1));

  // beginn: der Zauber, der von Anfang an wach ist. Alle anderen weckt erst eine Karte.
  function neu(stand, seed, beginn) {
    const P = stand.profil;
    P.beginn = beginn = [beginn, P.beginn].find(id => LISTE.includes(id)) || LISTE[0];
    const S = stand.nacht = {
      zufall: seed | 0, nr: 1, zeit: 0, grad: P.grad, phase: 'lauf',
      x: 0, y: 0, ax: 0, ay: 0, lx: 1, ly: 0, blick: 1, geht: false,
      leben: 1, schon: 0, lang: 0, wiederkehr: false, segen: {},
      // Zauber: raenge nennt die wachen mit ihrem Rang, wege, wandel und linsen, was aus ihnen geworden ist
      raenge: { [beginn]: 1 }, wege: {}, wandel: {}, linsen: {}, takt: {}, folge: {}, seelen: {}, panzer: 0, quellt: 0, wirkungen: [],
      // Aufstieg: offen und truhen zählen Auswahlen, die noch ausstehen. aus: woher die Karten in wahl stammen
      stufe: 1, erf: 0, offen: 0, truhen: 0, wahl: null, aus: '', mischen: 0, entdeckt: [],
      gegner: [], feind: [], funde: [], orte: [],
      regie: { naechste: 1, i: 0, schrein: 35, fenster: 0 }, endgegner: 0,
      besiegt: 0, anfuehrer: 0, gold: 0, schadenNach: {}, erlitten: {}, letzter: '', W: null, ergebnis: null
    };
    werteNeu(stand);
    S.leben = S.W.leben; S.mischen = MISCHEN + S.W.mischen;
    return S;
  }
  // Die Gestalt eines wachen Zaubers: Verwandlung, sonst Weg, sonst Grundzauber
  const form = (S, id) => S.wandel[id] || S.wege[id] || id;
  const zauberwerte = (S, W, id) => Zauber.werte(form(S, id), S.raenge[id], W, S.linsen[id]);
  // Nach jeder Wahl und nach dem Laden aufrufen
  function werteNeu(stand) {
    const S = stand.nacht, alt = S.W && S.W.leben, W = S.W = Heldin.werte(stand.profil);
    W.zauber = {};
    for (const id of LISTE) if (S.raenge[id]) W.zauber[id] = zauberwerte(S, W, id);
    if (alt && W.leben > alt) S.leben += W.leben - alt;
    S.leben = Math.min(S.leben, W.leben);
    if (!W.zauber.frostwelle || W.zauber.frostwelle.art !== 'eispanzer') S.panzer = 0;
  }
  const minute = S => S.zeit / SCHRITTE / 60;

  // ---------- Gegner ----------
  function gegnerNeu(S, art, x, y, eigenart) {
    if (S.gegner.length >= MENGE) return null;
    const A = ARTEN[art], V = verlauf(minute(S)), g = Heldin.GRADE[S.grad], fluch = 1 + S.W.fluch, K = ANFUEHRER;
    const e = {
      nr: S.nr++, art, x, y, ax: x, ay: y, r: A.r,
      leben: A.leben * (art === 'engel' ? 1 : V.leben) * g.leben * fluch, voll: 0,
      v: A.v * V.tempo * fluch * Z.zwischen(S, 0.9, 1.1), s: A.s * V.schaden * g.schaden * fluch,
      t: Z.zwischen(S, 0, 2), z: 0, hieb: 0, seit: S.zeit, wund: 0,
      starr: 0, lang: 0, eis: 0, weihe: 0, brand: 0, brandvon: '', von: '', sx: 0, sy: 0   // von: welcher Zauber ihn besiegt hat
    };
    if (eigenart) { e.elite = eigenart; e.leben *= K.leben; e.r *= K.groesse; e.s *= K.schaden; e.v *= eigenart === 'flink' ? K.flink : K.tempo; e.tt = 0; }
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
  const mischung = m => Object.keys(ARTEN).filter(a => ARTEN[a].haeufig && m >= ARTEN[a].ab).map(a => [a, ARTEN[a].haeufig[0] + m * ARTEN[a].haeufig[1]]);
  // Die Wege eines Zaubers, die die Zauberin noch nicht kennt
  const fehlt = (stand, id) => ZAUBER[id].wege.filter(w => !stand.profil.wege[w]);
  // Zu welchem Zauber gehört das Fenster? Zu dem, den sie am weitesten gebracht hat und dem noch ein Weg fehlt: erst die ohne Weg in
  // dieser Nacht, dann der höchste Rang, dann der zuerst geweckte. Fehlt keinem wachen etwas, wartet es auf einen neuen. Kann auch
  // keiner mehr dazukommen, der etwas hergibt, gehört es zum höchsten und bleibt zu
  function fensterZauber(stand) {
    const S = stand.nacht, l = Object.keys(S.raenge).sort((a, b) => !!S.wege[a] - !!S.wege[b] || S.raenge[b] - S.raenge[a]), da = l.find(id => fehlt(stand, id).length);
    return da || (platzFrei(S) && LISTE.some(id => !S.raenge[id] && fehlt(stand, id).length) ? '' : l[0]);
  }
  const fensterOffen = (S, o) => S.raenge[o.von] >= Zauber.SCHWELLE.weg;
  // Welcher der fehlenden Wege darin steckt, entscheidet das Los. Ist es zu, ist birgt leer
  function fensterLegen(stand, von, ev) {
    const S = stand.nacht, fremd = fehlt(stand, von), w = Z.zwischen(S, 0, Math.PI * 2), d = Z.zwischen(S, FENSTER.von, FENSTER.bis);
    S.orte.push({ art: 'fenster', x: S.x + Math.cos(w) * d, y: S.y + Math.sin(w) * d, segen: '', von, birgt: fremd.length ? Z.waehle(S, fremd) : '', waechter: 0, rest: 1, ganz: false, nah: false });
    S.regie.fenster = 1; ev.push({ a: 'ansage', text: fremd.length ? `In der Ferne leuchtet ein Fenster für ${ZAUBER[von].name}` : 'In der Ferne leuchtet ein Fenster' });
  }
  // Ist das Fenster noch nicht offen, sagt es das jedes Mal, wenn sie kommt. Sonst erwacht der Wächter, wenn die Zauberin näher kommt. Läuft sie fort, kehrt er ins Fenster zurück und behält seine Wunden
  function fensterWachen(S, ev) {
    for (const o of S.orte) {
      if (o.art !== 'fenster' || o.ganz) continue;
      const d = laenge(o.x - S.x, o.y - S.y);
      if (!o.birgt) { if (d < FENSTER.weck) { o.ganz = true; truheLegen(S, o.x, o.y + 70); ev.push({ a: 'fensterzu', von: o.von, x: o.x, y: o.y }); } continue; }   // zu: nur eine Truhe davor
      if (!fensterOffen(S, o)) { if (d < FENSTER.weck !== o.nah) { o.nah = !o.nah; if (o.nah) ev.push({ a: 'fensterwartet', von: o.von }); } continue; }
      if (!o.waechter && d < FENSTER.weck) {
        const e = gegnerNeu(S, 'gargoyle', o.x, o.y + 20, Z.waehle(S, ['flink', 'dornig', 'eisig']));
        if (!e) continue;
        e.waechter = true; e.voll *= FENSTER.leben; e.leben = e.voll * o.rest; o.waechter = e.nr;
        ev.push({ a: 'waechter', x: o.x, y: o.y });
      } else if (o.waechter && d > FENSTER.los) {
        const e = S.gegner.find(g => g.nr === o.waechter);
        if (e) { o.rest = Math.max(0.05, e.leben / e.voll); S.gegner = S.gegner.filter(g => g !== e); }
        o.waechter = 0;
      }
    }
  }
  const platzFrei = S => Object.keys(S.raenge).length < Zauber.PLAETZE;
  const truheLegen = (S, x, y) => S.orte.push({ art: 'truhe', x, y, segen: '' });
  // Der Wächter ist besiegt: Der Weg gehört der Zauberin für immer, und sein Zauber entwickelt sich sofort. Hat er heute schon
  // einen Weg, liegt dafür eine Truhe da, und sie darf sie gegen den neuen Weg tauschen, siehe wechseln. e: der Wächter
  function fensterGanz(stand, o, e, ev) {
    const S = stand.nacht, weg = o.birgt, von = o.von, geht = !S.wege[von];
    o.ganz = true; o.waechter = 0; stand.profil.wege[weg] = true; S.entdeckt.push(weg);
    if (geht) { Object.assign(S, mitKarte(S, weg)); umgestaltet(S, von); werteNeu(stand); } else truheLegen(S, o.x, o.y + 70);
    ev.push({ a: 'fenster', weg, entwickelt: geht, x: o.x, y: o.y, wx: e.x, wy: e.y });
  }
  // Statt der Truhe am Fenster nimmt der Zauber gleich seinen anderen Weg. Rang und Linsen bleiben, eine Vollendung des alten Wegs nicht.
  // Geht nur für den Weg, den sie zuletzt entdeckt hat, und nur, solange die Truhe noch zu haben ist
  function wechseln(stand, weg) {
    const S = stand.nacht; if (!S || S.phase === 'ende' || S.entdeckt[S.entdeckt.length - 1] !== weg) return false;
    const von = WEGE[weg].von, o = S.orte.find(x => x.art === 'fenster' && x.ganz && x.birgt === weg); if (!o || !S.wege[von] || S.wege[von] === weg) return false;
    const truhe = S.orte.find(x => x.art === 'truhe' && x.x === o.x && x.y === o.y + 70);
    if (truhe) S.orte = S.orte.filter(x => x !== truhe); else if (S.truhen > 0) S.truhen--; else return false;   // stand sie darauf, hat sie die Truhe schon
    delete S.wandel[von]; Object.assign(S, mitKarte(S, weg)); umgestaltet(S, von); werteNeu(stand);
    if (S.phase === 'karten') weiter(stand);
    return true;
  }
  function regie(stand, ev) {
    const S = stand.nacht, m = minute(S), R = S.regie, V = verlauf(m);
    const mehr = 1 + S.W.fluch;   // der Fluch lockt mehr an, außer Anführern und dem Endgegner
    if (R.ring) { R.ring.r -= RING.zu * DT; if (R.ring.r <= RING.bis || laenge(S.x - R.ring.x, S.y - R.ring.y) > R.ring.r + 40) delete R.ring; }
    R.naechste -= DT;
    if (R.naechste <= 0) {
      R.naechste = WELLE;
      const n = Math.min((S.endgegner ? 65 : V.hoechst) * mehr - S.gegner.length, V.neue * mehr), liste = mischung(m);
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
        for (let i = 0; i < (16 + m * 3) * mehr; i++) gegnerNeu(S, 'fledermaus', S.x + Math.cos(w) * 560 + Z.zwischen(S, -150, 150), S.y + Math.sin(w) * 800 + Z.zwischen(S, -150, 150));
        ev.push({ a: 'ansage', text: 'Ein Schwarm zieht auf' });
      } else if (was === 'kreis') {
        let platz = MENGE - RING.zahl; S.gegner = S.gegner.filter(e => e.elite || platz-- > 0);   // der Kreis hat nie Lücken
        for (const e of S.gegner) delete e.ring;
        R.ring = { x: S.x, y: S.y, r: RING.von };
        for (let i = 0; i < RING.zahl; i++) {
          const w = i / RING.zahl * 6.2832, e = gegnerNeu(S, 'gargoyle', S.x + Math.cos(w) * RING.von, S.y + Math.sin(w) * RING.von); if (!e) break;
          e.ring = w; e.leben = e.voll = e.voll * RING.leben[m < 4 ? 0 : 1]; e.s *= RING.schaden;
        }
        ev.push({ a: 'ansage', text: 'Sie kreisen dich ein, brich durch!' });
      } else if (was === 'anfuehrer') {
        const [x, y] = rand(S), art = Z.waehle(S, m < 3 ? ['daemon'] : ['daemon', 'gargoyle', 'vampir']);
        const e = gegnerNeu(S, art, x, y, Z.waehle(S, EIGENART)); if (e) ev.push({ a: 'anfuehrer', eigenart: e.elite });
      } else {
        S.gegner = S.gegner.slice(0, MENGE - 1);   // für ihn ist immer Platz
        S.endgegner = gegnerNeu(S, 'engel', S.x, S.y - SICHT_Y * 0.9).nr;
        ev.push({ a: 'endgegner' });
      }
    }
    if (!R.fenster && m >= FENSTER.ab) { const von = fensterZauber(stand); if (von) fensterLegen(stand, von, ev); }
    // Schreine: immer höchstens einer, außerhalb des Bildes. Truhen gibt es nur von Anführern und in Fenstern
    if (!S.orte.some(o => o.art === 'schrein')) {
      R.schrein -= DT;
      if (R.schrein <= 0) {
        const w = Z.zwischen(S, 0, Math.PI * 2), d = Z.zwischen(S, 540, 880);
        S.orte.push({ art: 'schrein', x: S.x + Math.cos(w) * d, y: S.y + Math.sin(w) * d, segen: Z.waehle(S, Object.keys(SEGEN)) });
        R.schrein = 55;
      }
    }
  }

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
    const W = S.W;
    // Vergeltung trifft den Angreifer und alle, die sie gerade berühren
    if (e && W.vergeltung) {
      const mehr = { nach: true };
      schaden(S, e, menge * W.vergeltung, 'vergeltung', ev, mehr); imKreis(S.x, S.y, 15, g => { if (g !== e) schaden(S, g, menge * W.vergeltung, 'vergeltung', ev, mehr); });
      ev.push({ a: 'vergeltung', x: S.x, y: S.y });
    }
    S.schon = SCHONFRIST + W.schonfrist;
    if (Wirken.abfangen(S, ev)) return;
    menge *= (1 - W.schutz) * (S.segen.schutz ? 0.5 : 1);
    S.leben -= menge;
    const l = S.erlitten[von] = S.erlitten[von] || { n: 0, summe: 0, max: 0 };
    l.n++; l.summe += menge; l.max = Math.max(l.max, menge); S.letzter = von;
    ev.push({ a: 'verletzt', n: Math.max(1, Math.round(menge)) });
  }

  const kraft = e => e.s * (e.weihe > 0 ? F.WEIHE : 1);   // wie hart ein Gegner gerade zuschlägt
  const haelt = e => !!e.elite && e.hieb > 0;   // hat gerade getroffen und hält inne. Auch Wächter tragen eine Eigenart
  // Weg zu seinem Platz im Kreis
  function einreihen(e, ring) {
    const x = ring.x + Math.cos(e.ring) * ring.r - e.x, y = ring.y + Math.sin(e.ring) * ring.r - e.y, d = laenge(x, y), v = Math.min(RING.tempo, d / DT);
    return d < 0.01 ? [0, 0] : [x / d * v, y / d * v];
  }
  function gegnerZiehen(S, ev) {
    const steht = e => !!S.regie.ring && e.ring !== undefined;   // gehört zu einem Kreis, der noch hält
    const mittel = {
      schiessen(e, w, v, mal) { if (S.feind.length < 24) S.feind.push({ x: e.x, y: e.y, ax: e.x, ay: e.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, s: kraft(e) * mal, rest: 5, von: quelle(e, 'dorn') }); },
      rufen(art, x, y) { gegnerNeu(S, art, x, y); }
    };
    const n = S.gegner.length;
    let kalt = false, hieb = null, wucht = 0;
    for (let i = 0; i < n; i++) {
      const e = S.gegner[i];
      e.ax = e.x; e.ay = e.y;
      if (e.leben <= 0) continue;
      if (e.wund) e.wund--;
      if (e.weihe > 0) e.weihe -= DT;
      if (e.eis > 0) e.eis -= DT;
      e.hieb -= DT;
      if (e.sx || e.sy) { const k = 0.3; e.x += e.sx * k; e.y += e.sy * k; e.sx *= 1 - k; e.sy *= 1 - k; if (Math.abs(e.sx) + Math.abs(e.sy) < 0.5) e.sx = e.sy = 0; }
      const dx = S.x - e.x, dy = S.y - e.y, d = laenge(dx, dy) || 1;
      if (e.starr > 0) e.starr -= DT;
      else if (!haelt(e)) {
        let f = 1;
        if (e.lang > 0) { e.lang -= DT; f = F.LANGSAM; }
        const [vx, vy] = steht(e) ? einreihen(e, S.regie.ring) : G.KI.gegner[e.art](S, e, DT, mittel);
        e.x += vx * f * DT; e.y += vy * f * DT;
        // Dornige Anführer werfen nach sichtbarem Ausholen drei Dornen im Fächer auf die Zauberin. Fliegt schon genug, warten sie
        if (e.elite === 'dornig') { e.tt += DT; if (e.tt > 5.2 && S.feind.length >= 4) e.tt = 3.7; if (e.tt > 5.2) { e.tt = 0; if (d < 450) for (let k = -1; k < 2; k++) mittel.schiessen(e, Math.atan2(dy, dx) + k * 0.35, 125, 0.6); } }
        if (e.elite === 'eisig' && d < 138) kalt = true;
      }
      // Zu weit abgehängt: auf der anderen Seite wieder auftauchen. Ein Wächter bleibt zurück
      if (!e.waechter && !steht(e) && (Math.abs(dx) > SICHT_X + 190 || Math.abs(dy) > SICHT_Y + 190)) {
        if (e.elite || e.art === 'engel') { e.x += dx * 0.45; e.y += dy * 0.45; } else { const p = rand(S); e.x = p[0]; e.y = p[1]; }
        e.ax = e.x; e.ay = e.y; continue;
      }
      // Berührung
      const nah = e.r + 11;
      if (d < nah) {
        const s = kraft(e) * (e.z === 2 && ARTEN[e.art].wucht || 1);
        if (e.hieb <= 0 && e.starr <= 0 && s > wucht) { hieb = e; wucht = s; }
        if (steht(e)) { S.x = e.x + dx / d * nah; S.y = e.y + dy / d * nah; } else if (e.art !== 'engel') { e.x = S.x - dx / d * nah; e.y = S.y - dy / d * nah; }
      }
    }
    // Von allen, die sie berühren, trifft der Stärkste. Danach hat sie die Schonfrist
    if (hieb && S.schon <= 0) {
      const von = quelle(hieb, hieb.z === 2 && ARTEN[hieb.art].wucht ? 'wucht' : 'nah');
      if (hieb.elite) { hieb.hieb = INNEHALTEN; hieb.z = hieb.t = 0; } else hieb.hieb = 0.8;   // ein Sprung endet mit dem Treffer
      verletzen(S, wucht, von, hieb, ev);
    }
    S.lang = kalt ? 0.3 : Math.max(0, S.lang - DT);
    F.auseinander(S, n);
  }
  function feindeFliegen(S, ev) {
    for (const p of S.feind) {
      p.ax = p.x; p.ay = p.y;
      p.x += p.vx * DT; p.y += p.vy * DT; p.rest -= DT;
      if ((p.x - S.x) ** 2 + (p.y - S.y) ** 2 < TREFFER ** 2) { p.rest = 0; verletzen(S, p.s, p.von, null, ev); }
    }
    S.feind = S.feind.filter(p => p.rest > 0);
  }

  // ---------- Funde ----------
  const fund = (S, art, x, y, n) => { S.funde.push({ art, x, y, ax: x, ay: y, zu: 0, n: n || 0 }); };
  // Sammelstein: Liegen GLUTVOLL Glutsteine im Bild, färbt sich der fernste sichtbare rot und nimmt von da an alle neue Glut auf.
  // Er bleibt der einzige, bis sie ihn holt oder weit genug fort ist, dass keiner mehr in der Nähe liegt (NAEHE, in Bildgrößen).
  // Nachrücken: Liegt der allerfernste Stein weiter als GLUTWEIT fort, verschwindet er und seine Glut geht an den Sammelstein,
  // sonst an den Stein, der ihr am nächsten liegt. Der bleibt gewöhnlich, sonst läge neben ihr ein Sammelstein nach dem anderen. War der
  // ferne selbst rot, wird es dafür der fernste sichtbare. Je neuer Glut einer, so geht keine verloren. GLUTMENGE begrenzt nur den Spielstand
  const GLUTVOLL = 200, GLUTWEIT = 3 * BREITE, GLUTMENGE = 600, NAEHE = 1.5;
  const zuwachsen = (g, n, rot) => { g.n += n; if (rot) g.rot = true; };
  function fernste(S, liste) { let g = null, weit = -1; for (const f of liste) { const d = laenge(f.x - S.x, f.y - S.y); if (d > weit) { weit = d; g = f; } } return g; }
  function glutLegen(S, x, y, n) {
    const liegt = S.funde.filter(f => f.art === 'glut' && !f.zu), rot = fernste(S, liegt.filter(f => f.rot && Math.abs(f.x - S.x) < SICHT_X * NAEHE && Math.abs(f.y - S.y) < SICHT_Y * NAEHE));
    const g = fernste(S, liegt);
    if (g && g !== rot && liegt.length > 1 && (laenge(g.x - S.x, g.y - S.y) > GLUTWEIT || liegt.length >= GLUTMENGE)) {
      let ziel = rot, nah = Infinity;
      if (!rot && g.rot) ziel = fernste(S, liegt.filter(f => f !== g && F.sichtbar(S, f)));
      if (!ziel) for (const f of liegt) { const d = laenge(f.x - S.x, f.y - S.y); if (f !== g && d < nah) { nah = d; ziel = f; } }
      zuwachsen(ziel, g.n, g.rot); S.funde.splice(S.funde.indexOf(g), 1);
    }
    const imBild = S.funde.filter(f => f.art === 'glut' && !f.zu && F.sichtbar(S, f));
    if (imBild.length >= GLUTVOLL) zuwachsen(rot || fernste(S, imBild), n, true); else fund(S, 'glut', x, y, n);
  }
  // Gold, wie es bei der Zauberin ankommt: Schwerere Nächte lohnen mehr
  const lohn = (S, n) => Math.round(n * (1 + S.W.gold) * Heldin.GRADE[S.grad].lohn);
  function gestorben(stand, e, ev) {
    const S = stand.nacht, streu = () => Z.zwischen(S, -26, 26);
    S.besiegt++;
    ev.push({ a: 'tod', art: e.art, x: e.x, y: e.y, r: e.r, elite: !!e.elite, waechter: !!e.waechter });
    F.ueberspringen(S, e, ev); Wirken.zerspringen(S, e, ev); Wirken.beseelen(S, e, ev);
    if (e.art === 'engel') { ende(stand, true, ev); return; }
    if (e.elite) {
      // Der Weg zum Fenster kostet Zeit. Sein Wächter lässt darum mehr Glut zurück
      for (let i = 0; i < (e.waechter ? 10 : 6); i++) glutLegen(S, e.x + streu(), e.y + streu(), e.waechter ? 6 + Math.floor(minute(S) * 3) : 5 + Math.floor(minute(S)));
      if (e.waechter) { const o = S.orte.find(x => x.art === 'fenster' && x.waechter === e.nr); if (o) fensterGanz(stand, o, e, ev); return; }
      S.anfuehrer++; truheLegen(S, e.x, e.y);
      if (Z.chance(S, 0.5)) fund(S, 'trank', e.x + streu(), e.y + streu());
      return;
    }
    glutLegen(S, e.x, e.y, e.ring === undefined ? ARTEN[e.art].glut : RING.glut);
    // Ein Vampir zerfällt in Fledermäuse. Sie stieben auseinander und beißen nicht sofort
    for (let i = 0, n = ARTEN[e.art].zerfall || 0; i < n; i++) { const w = Z.zwischen(S, 0, 6.283), f = gegnerNeu(S, 'fledermaus', e.x + Math.cos(w) * 12, e.y + Math.sin(w) * 12); if (f) Object.assign(f, { hieb: 0.6, sx: Math.cos(w) * 30, sy: Math.sin(w) * 30 }); }
    const glueck = 1 + S.W.fund; let r = Z.zahl(S);   // mehr Gold bringt die Goldene Hand, siehe lohn
    if ((r -= FUNDE.gold) < 0 || S.besiegt === ERSTES) fund(S, 'gold', e.x + 6, e.y, Z.ganz(S, 3, 6) + Math.floor(minute(S) / 2));
    else if ((r -= FUNDE.trank * glueck) < 0) fund(S, 'trank', e.x - 6, e.y);
    else if (r - FUNDE.sog * glueck < 0) fund(S, 'sog', e.x, e.y);
  }

  const heranziehen = S => { for (const g of S.funde) if ((g.art === 'glut' || g.art === 'gold') && !g.zu) g.zu = 200; };
  const heilen = (S, n) => { S.leben = Math.min(S.W.leben, S.leben + n); };
  function sammeln(stand, ev) {
    const S = stand.nacht, W = S.W, weite = SAMMELN * (1 + W.sammeln);
    for (const f of S.funde) {
      f.ax = f.x; f.ay = f.y;
      const dx = S.x - f.x, dy = S.y - f.y, d = laenge(dx, dy);
      if (!f.zu && d < weite) f.zu = 120;
      if (!f.zu) continue;
      f.zu += 700 * DT;
      const s = f.zu * DT;
      if (d > s + 10) { f.x += dx / d * s; f.y += dy / d * s; continue; }
      f.weg = true;
      if (f.art === 'glut') { const n = f.n * (1 + W.erfahrung) * (S.segen.fuelle ? 2 : 1); S.erf += n; ev.push({ a: 'glut', rot: !!f.rot, n, x: S.x, y: S.y }); }
      else if (f.art === 'gold') { const n = lohn(S, f.n); S.gold += n; ev.push({ a: 'gold', n, x: S.x, y: S.y }); }
      else if (f.art === 'trank') { const n = W.leben * 0.25; heilen(S, n); ev.push({ a: 'trank', n: Math.round(n), x: S.x, y: S.y }); }
      else { heranziehen(S); ev.push({ a: 'sog' }); }
    }
    S.funde = S.funde.filter(f => !f.weg);
    for (const o of S.orte) {
      const d = laenge(o.x - S.x, o.y - S.y);
      if (d > VERGESSEN && (o.art === 'schrein' || o.ganz)) o.weg = true;
      if (d > 46 || o.art === 'fenster') continue;
      o.weg = true;
      if (o.art === 'truhe') { S.truhen += Z.chance(S, W.doppelt) ? 2 : 1; const n = lohn(S, Z.ganz(S, ...GOLD.truhe)); S.gold += n; ev.push({ a: 'truhe', x: o.x, y: o.y, n }); }
      else { S.segen[o.segen] = SEGENSDAUER; ev.push({ a: 'schrein', segen: o.segen, x: o.x, y: o.y }); }
    }
    S.orte = S.orte.filter(o => !o.weg);
  }

  // ---------- Karten und Truhen ----------
  // Karten machen einen Zauber stärker, Truhen machen ihn anders. Mögliche Karten in S.wahl:
  //   feuerball: weckt den Zauber oder gibt ihm einen Rang     sternenfall: sein Weg     sonnensturz: seine Verwandlung
  //   bannlinse:feuerball: setzt die Linse in den Zauber        *heilung, *gold, *sog: Gaben, wenn sonst nichts mehr geht
  const GABEN = ['*heilung', '*gold', '*sog'];
  function karteLesen(id) {
    if (typeof id !== 'string') return null;
    if (GABEN.includes(id)) return { art: 'gabe', id };
    const [linse, von, mehr] = id.split(':');
    if (von !== undefined) return mehr === undefined && Object.hasOwn(LINSEN, linse) && Object.hasOwn(ZAUBER, von) ? { art: 'linse', id: linse, von } : null;
    for (const [art, l] of [['rang', ZAUBER], ['weg', WEGE], ['wandel', WANDEL]]) if (Object.hasOwn(l, id)) return { art, id, von: Zauber.grundzauber(id) };
    return null;
  }
  const drin = (S, id) => S.linsen[id] || [];
  const wach = S => LISTE.filter(id => S.raenge[id]);
  // Was gerade möglich ist. Jede Gestalt braucht ihren Rang
  const grenze = (S, id) => Zauber.grenze(S.wege[id]);
  const offeneWege = stand => { const S = stand.nacht; return wach(S).filter(id => !S.wege[id] && S.raenge[id] >= Zauber.SCHWELLE.weg).flatMap(id => ZAUBER[id].wege.filter(w => stand.profil.wege[w])); };
  // Verwandlungen gibt es noch nicht im ersten Grad
  const vollendbar = S => Heldin.GRADE[S.grad].vollendung;
  const offenerWandel = S => !vollendbar(S) ? [] : wach(S).filter(id => S.wege[id] && !S.wandel[id] && S.raenge[id] >= Zauber.SCHWELLE.wandel).flatMap(id => WEGE[S.wege[id]].wandel.filter(v => drin(S, id).includes(WANDEL[v].linse)));
  const offeneLinsen = S => wach(S).flatMap(id => Zauber.LINSENLISTE.filter(l => Zauber.passt(l, drin(S, id))).map(l => l + ':' + id));
  // Die beiden Verwandlungen eines Wegs und wie es um ihre Linse steht: „drin“, „offen“, weil sie noch hineinpasst, oder „zu“
  const aussicht = (S, weg) => { const l = drin(S, WEGE[weg].von); return WEGE[weg].wandel.map(v => [v, l.includes(WANDEL[v].linse) ? 'drin' : Zauber.passt(WANDEL[v].linse, l) ? 'offen' : 'zu']); };
  // Welche Verwandlungen kann dieser Zauber in dieser Nacht noch erreichen? Hat er schon einen Weg, zählt nur der, sonst jeder entdeckte.
  // n: Ränge, Wege und Linsen, die gelten sollen, sonst die von jetzt
  function erreichbar(stand, id, n) {
    const S = n || stand.nacht; if (S.wandel[id] || !vollendbar(stand.nacht)) return [];
    return (S.wege[id] ? [S.wege[id]] : ZAUBER[id].wege.filter(w => stand.profil.wege[w])).flatMap(w => aussicht(S, w)).filter(x => x[1] !== 'zu').map(x => x[0]);
  }
  // Zu welchen Verwandlungen führt diese Linse?
  const fuehrtZu = (stand, linse, von) => erreichbar(stand, von).filter(v => WANDEL[v].linse === linse);
  // Nimmt diese Karte dem Zauber die letzte Aussicht auf eine Verwandlung?
  const versperrt = (stand, id) => { const k = karteLesen(id); return !!k.von && k.art !== 'wandel' && erreichbar(stand, k.von).length > 0 && !erreichbar(stand, k.von, mitKarte(stand.nacht, id)).length; };

  // alt: die Karten, die beim Neumischen gerade dalagen. Sie kommen nur wieder, wenn es nichts anderes mehr gibt
  const frisch = (l, alt) => { const n = l.filter(id => !alt.includes(id)); return n.length ? n : l; };
  const ziehen = (S, l, wahl, alt, gewicht) => { if (!l.length) return; const f = frisch(l, alt), id = gewicht ? Z.gewichtet(S, f, gewicht) : Z.waehle(S, f); l.splice(l.indexOf(id), 1); wahl.push(id); };
  function auslegen(S, wahl, aus) {
    for (const g of GABEN) if (wahl.length < 3) wahl.push(g);
    for (let i = wahl.length - 1; i > 0; i--) { const j = Z.ganz(S, 0, i); [wahl[i], wahl[j]] = [wahl[j], wahl[i]]; }
    S.wahl = wahl; S.aus = aus; S.phase = 'karten';
  }
  // Aufstieg: Ist ein Zauber so weit und einer seiner Wege bekannt, liegt der obenauf, beide nebeneinander, wenn beide bekannt sind.
  // Solange ein Platz frei ist, weckt mindestens eine der Karten einen Zauber. Der Rest gibt Ränge. n: wie viele, mit Glück vier
  function kartenLegen(stand, n, alt = []) {
    const S = stand.nacht, wahl = [], wege = offeneWege(stand), staerker = wach(S).filter(id => S.raenge[id] < grenze(S, id)), wecken = platzFrei(S) ? LISTE.filter(id => !S.raenge[id]) : [];
    n = n || (Z.chance(S, S.W.vierte) ? 4 : 3);
    if (wege.length) { const von = WEGE[Z.waehle(S, frisch(wege, alt))].von; wahl.push(...wege.filter(w => WEGE[w].von === von)); }
    ziehen(S, wecken, wahl, alt); if (wahl.length < n) ziehen(S, staerker, wahl, alt);
    while (wahl.length < n && (staerker.length || wecken.length)) ziehen(S, staerker.length && (!wecken.length || Z.chance(S, 0.6)) ? staerker : wecken, wahl, alt);
    auslegen(S, wahl, 'aufstieg');
  }
  // Truhe: Eine Verwandlung liegt immer obenauf, wenn es sie gibt. Der Rest sind Linsen, am ehesten solche, die eine Verwandlung vorbereiten
  function truheLegenKarten(stand, alt = []) {
    const S = stand.nacht, wahl = [], wandel = offenerWandel(S); let linsen = offeneLinsen(S);
    ziehen(S, wandel, wahl, alt);
    while (wahl.length < 3 && linsen.length) {
      ziehen(S, linsen, wahl, alt, l => { const [linse, id] = l.split(':'); return S.wege[id] && fuehrtZu(stand, linse, id).length ? 3 : 1; });
      const art = wahl[wahl.length - 1].split(':')[0], andere = linsen.filter(l => l.split(':')[0] !== art); if (andere.length) linsen = andere;   // jede Linse nur einmal
    }
    while (wahl.length < 3 && wandel.length) ziehen(S, wandel, wahl, alt);
    auslegen(S, wahl, 'truhe');
  }
  // Ränge, Wege, Verwandlungen und Linsen, wie sie nach Wahl der Karte wären
  function mitKarte(S, id) {
    const k = karteLesen(id), n = {}; for (const f of ['raenge', 'wege', 'wandel', 'linsen']) n[f] = Object.assign({}, S[f]);
    if (k.art === 'rang') n.raenge[id] = (n.raenge[id] || 0) + 1;
    else if (k.art === 'weg') { n.wege[k.von] = id; n.raenge[k.von] = n.raenge[k.von] || 1; }
    else if (k.art === 'wandel') n.wandel[k.von] = id;
    else if (k.art === 'linse') n.linsen[k.von] = drin(S, k.von).concat(k.id);
    return n;
  }
  // Für die Oberfläche: Werte des Zaubers vor und nach der Wahl. vorher ist null, wenn er noch schläft
  function vorschau(stand, id) {
    const S = stand.nacht, k = karteLesen(id), n = mitKarte(S, id);
    return { form: form(n, k.von), vorher: S.W.zauber[k.von] || null, nachher: zauberwerte(n, S.W, k.von) };
  }
  // Eine neue Gestalt räumt auf, was die alte noch im Feld hat
  function umgestaltet(S, von) { S.wirkungen = S.wirkungen.filter(p => p.id !== von); S.takt[von] = 0.3; S.folge[von] = 0; }
  // Steht noch eine Auswahl aus? Karten kommen vor Truhen
  function weiter(stand) {
    const S = stand.nacht;
    if (S.offen > 0) kartenLegen(stand); else if (S.truhen > 0) truheLegenKarten(stand); else { S.wahl = null; S.aus = ''; S.phase = 'lauf'; }
  }
  function waehlen(stand, i) {
    const S = stand.nacht;
    if (!S || S.phase !== 'karten' || !S.wahl[i]) return false;
    const id = S.wahl[i], k = karteLesen(id);
    if (id === '*heilung') S.leben = S.W.leben;
    else if (id === '*gold') S.gold += lohn(S, GOLD.gabe);
    else if (id === '*sog') heranziehen(S);
    else { Object.assign(S, mitKarte(S, id)); if (k.art === 'weg' || k.art === 'wandel') umgestaltet(S, k.von); }
    if (S.aus === 'truhe') S.truhen--; else S.offen--;
    werteNeu(stand); weiter(stand);
    return true;
  }
  // Gibt es andere Karten als die, die gerade daliegen? Sonst lässt sich nicht mischen
  function andereKarten(stand) {
    const S = stand.nacht, l = S.aus === 'truhe' ? offenerWandel(S).concat(offeneLinsen(S)) : offeneWege(stand).concat(LISTE.filter(id => S.raenge[id] ? S.raenge[id] < grenze(S, id) : platzFrei(S)));
    return l.some(id => !S.wahl.includes(id));
  }
  function mischen(stand) {
    const S = stand.nacht;
    if (!S || S.phase !== 'karten' || S.mischen < 1 || !andereKarten(stand)) return false;
    S.mischen--; if (S.aus === 'truhe') truheLegenKarten(stand, S.wahl); else kartenLegen(stand, Math.max(3, S.wahl.length), S.wahl);   // eine vierte Karte bleibt
    return true;
  }

  // ---------- Ende ----------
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
    P.gold += S.gold;
    P.bilanz.naechte++; P.bilanz.besiegt += S.besiegt;
    P.bilanz.laengste = Math.max(P.bilanz.laengste, Math.floor(S.zeit / SCHRITTE));
    let neuerGrad = false;
    if (sieg) { P.bilanz.siege++; if (S.grad === P.freierGrad && P.freierGrad < Heldin.GRADE.length - 1) { P.freierGrad++; neuerGrad = true; } }
    S.ergebnis = { sieg, neuerGrad };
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

    regie(stand, ev); fensterWachen(S, ev);
    rastern(S);   // erst jetzt, damit auch die Neuen darin stehen
    gegnerZiehen(S, ev); feindeFliegen(S, ev);
    rastern(S);
    Wirken.zaubern(S, ev); Wirken.laufen(S, ev); F.brennen(S);

    const tote = S.gegner.filter(e => e.leben <= 0);
    for (const e of tote) gestorben(stand, e, ev);   // solange sie noch im Raster stehen, finden sie ihre Nachbarn
    if (tote.length) S.gegner = S.gegner.filter(e => e.leben > 0);
    if (S.phase !== 'lauf') return ev;
    sammeln(stand, ev);

    if (S.leben <= 0) {
      if (W.wiederkehr && !S.wiederkehr) {   // Aufstehen, einmal je Nacht
        S.wiederkehr = true; S.leben = W.leben * W.wiederkehr; S.schon = AUFSTEHEN;
        for (const e of S.gegner) if (laenge(e.x - S.x, e.y - S.y) < 390) erstarren(e, 3);
        ev.push({ a: 'wiederkehr', x: S.x, y: S.y });
      } else { S.leben = 0; ende(stand, false, ev); return ev; }
    }
    while (S.erf >= bedarf(S.stufe)) { S.erf -= bedarf(S.stufe); S.stufe++; S.offen++; }
    if (S.offen > 0) ev.push({ a: 'aufstieg' });
    if (S.offen > 0 || S.truhen > 0) weiter(stand);
    return ev;
  }

  G.Nacht = {
    DT, SCHRITTE, DAUER, TREFFER, SCHONFRIST, INNEHALTEN, haelt, MISCHEN, BREITE, LAUF, MENGE, SICHT_X, SICHT_Y, VERLAUF, ARTEN, ANFUEHRER, EIGENART, RING, SEGEN, SEGENSDAUER, VERGESSEN, REGIE, FENSTER, GOLD, GABEN, FUNDARTEN, GLUTVOLL, GLUTWEIT, GLUTMENGE, glutLegen,
    neu, schritt, waehlen, wechseln, mischen, andereKarten, aufgeben, werteNeu, bedarf, verlauf, minute, form, quelleLesen, karteLesen, kartenLegen, truheLegenKarten, vorschau, vollendbar, fehlt, grenze, fensterOffen, aussicht, erreichbar, fuehrtZu, versperrt, drin, wach, platzFrei, offeneWege, offenerWandel, offeneLinsen, gegnerNeu
  };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
