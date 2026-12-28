// Regie der Nacht: welche Gegner wann kommen, wie die Nacht schwerer wird, Minibosse, Einkreisung und die Fenster mit ihren Wächtern.
(function (G) {
  'use strict';
  const Z = G.Zufall, F = G.Feld, { Zauber, Heldin } = G, { DT, laenge, BREITE, SICHT_X, SICHT_Y } = F;
  const SCHRITTE = 30, DAUER = 900;     // Der Endgegner kommt nach 15 Minuten
  const MENGE = 440;                    // so viele Gegner stehen höchstens im Feld
  const minute = S => S.zeit / SCHRITTE / 60;

  // Wie die Nacht schwerer wird. Zwischen den Zeilen steigt alles gleichmäßig an, danach gilt die letzte weiter
  // Ab Minute 4 wächst vor allem das Leben der Gegner: Wer stärker geworden ist, merkt es daran, und wer noch keine Talente hat, scheitert eher
  // Die erste Minute ist ruhig: Zeit, sich hinzustellen und Glut zu sammeln. Bis Minute 2,5 wird es dann schnell voll
  //  Minute, Leben, Schaden, Tempo, höchstens zugleich, neue je Welle
  const VERLAUF = [
    [0, 0.85, 0.3, 0.7, 8, 1.6],
    [1, 1.47, 0.54, 0.8, 26, 3],
    [2.5, 2.4, 0.9, 0.95, 98, 7.4],
    [4, 7.5, 1.3, 0.98, 141, 10],
    [5.5, 16.5, 1.6, 1, 170, 11.8],
    [9.5, 111, 2.7, 1.06, 260, 16.5],
    [13.5, 450, 3.5, 1.12, 330, 21],
    [16.5, 810, 4.2, 1.15, 330, 25]];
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
  // Der Succubus wirft Dornen: pause: Sekunden dazwischen, weit: aus dieser Entfernung, dorntempo, dornkraft: Teil seiner Stärke, dornen: so viele fliegen
  // höchstens, dann warten alle, hoechst: so viele sind zugleich im Feld. Endgegner: pause und (halb besiegt) eile zwischen Angriffen, sturm: Tempo, dornen, ruf: wie viele
  // Das ist der Standard. Zum Testen lässt er sich umstellen (regler.js), darum lesen alle Regeln die Werte aus S.W.gegner
  const ARTEN = {
    daemon: { leben: 11, v: 54, s: 8, r: 13, glut: 1, ab: 0, haeufig: [10, 0] },
    fledermaus: { leben: 6, v: 88, s: 5, r: 10, glut: 1, ab: 0.6, haeufig: [5, 0] },
    succubus: { leben: 24, v: 53, s: 11, r: 13, glut: 3, ab: 1.8, haeufig: [1, 0.15], hoechst: 2, pause: 4, weit: 360, dorntempo: 130, dornkraft: 1, dornen: 2 },
    gargoyle: { leben: 52, v: 39, s: 20, r: 18, glut: 4, ab: 2.6, haeufig: [0.5, 0.37] },
    vampir: { leben: 48, v: 69, s: 14, r: 14, glut: 1, wucht: 1.5, zerfall: 2, ab: 4.4, haeufig: [0.5, 0.33] },
    engel: { leben: 36000, v: 50, s: 19, r: 36, glut: 0, wucht: 1.6, pause: 2.8, eile: 1.8, sturm: 370, dornen: 8, ruf: 5 }
  };
  // Anführer tragen eine Eigenart. Namen haben Gegner im Spiel nicht, ihr Aussehen genügt.
  const EIGENART = ['flink', 'dornig', 'eisig'];
  // innehalten: so lange bleiben sie nach ihrem Treffer stehen, damit die Zauberin entkommen kann. sprung: Tempo, dornen: Sekunden zwischen den Würfen der Dornigen
  const ANFUEHRER = { leben: 15, schaden: 1.7, tempo: 1.1, flink: 1.7, groesse: 1.6, innehalten: 1, sprung: 310, dornen: 5.2 };
  const WAECHTER = { leben: 1, schaden: 1, tempo: 1 }, ALLE = { menge: 1, nachschub: 1, leben: 1, schaden: 1, tempo: 1 };   // nur zum Umstellen
  const VERGESSEN = 2 * BREITE;   // so weit weg verschwinden Schreine und ganze Fenster. Ein neuer Schrein verdrängt nie einen alten
  // Der Takt der Nacht: [Minute, was]. Anführer mit Truhe und Fenster wechseln sich ab, dazwischen Schwärme und Kreise. Nach Minute 4 liegt mehr Luft dazwischen
  const REGIE = [[1, 'anfuehrer'], [1.5, 'schwarm'], [2, 'fenster'], [2.6, 'kreis'], [3, 'anfuehrer'], [4, 'fenster'], [5, 'schwarm'], [5.5, 'fenster'], [6, 'anfuehrer'],
    [8, 'kreis'], [8.5, 'fenster'], [9, 'anfuehrer'], [9.7, 'schwarm'], [12, 'anfuehrer'], [13.3, 'kreis'], [DAUER / 60, 'endgegner']];
  // Einkreisung: Gargoyles stehen Schulter an Schulter im Kreis, der sich langsam zuzieht. Sie lassen sich nicht beiseiteschieben, die
  // Zauberin muss sich eine Lücke schlagen. Ist sie draußen oder der Kreis eng, löst er sich auf und jeder läuft wieder für sich.
  // von, bis: Umkreis am Anfang und am Ende, zu: wie schnell er schrumpft, tempo: wie schnell jeder auf seinen Platz rückt,
  // leben, schaden: gemessen an gewöhnlichen Gargoyles, der erste Kreis ist zäher, weil sie da noch schwach sind, glut: was jeder hinterlässt
  const RING = { zahl: 66, von: 480, bis: 165, zu: 26, tempo: 95, leben: [2, 1], schaden: 0.5, glut: 2 };
  // Zerbrochene Glasfenster: vier je Nacht. Nähert sich die Zauberin mit einem reifen Zauber, erwacht der Wächter. Fällt er, entwickelt sich einer ihrer
  // Zauber, welcher, wählt sie. von, bis: Entfernung, weck: so nah erwacht der Wächter, waechter: wer in welchem
  // Fenster steckt, leben: um so viel zäher als ein Anführer zur selben Zeit, fern: so weit zurückgelassen leuchtet es anderswo in ihrer Nähe wieder auf
  const FENSTER = { von: 1250, bis: 1650, fern: 2600, weck: 320, waechter: ['gargoyle', 'vampir', 'daemon', 'gargoyle'], leben: [0.8, 0.75, 0.9, 0.75] };

  // ---------- Gegner ----------
  // Wie stark ein gewöhnlicher Gegner dieser Art in Minute m ist
  function staerke(S, art, m) {
    const A = S.W.gegner[art], alle = S.W.gegner.alle, V = verlauf(m), g = Heldin.GRADE[S.grad], fluch = 1 + S.W.fluch;
    return { leben: A.leben * (art === 'engel' ? 1 : V.leben) * g.leben * fluch * alle.leben, v: A.v * V.tempo * fluch * alle.tempo, s: A.s * V.schaden * g.schaden * fluch * alle.schaden };
  }
  function gegnerNeu(S, art, x, y, eigenart) {
    if (S.gegner.length >= MENGE) return null;
    const A = S.W.gegner[art], K = S.W.gegner.anfuehrer, wie = staerke(S, art, minute(S));
    const e = {
      nr: S.nr++, art, x, y, ax: x, ay: y, r: A.r,
      leben: wie.leben, voll: 0, v: wie.v * Z.zwischen(S, 0.9, 1.1), s: wie.s,
      t: Z.zwischen(S, 0, 2), z: 0, hieb: 0, seit: S.zeit, wund: 0,
      starr: 0, lang: 0, eis: 0, kalt: 0, weihe: 0, brand: 0, brandvon: '', von: '', sx: 0, sy: 0   // von: welcher Zauber ihn besiegt hat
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
  const mischung = (W, m) => Object.keys(ARTEN).map(a => [a, W[a]]).filter(([, A]) => A.haeufig && A.oft && m >= A.ab).map(([a, A]) => [a, (A.haeufig[0] + m * A.haeufig[1]) * A.oft]);

  // ---------- Fenster ----------
  // Ist ein Zauber auf Stufe 5 und noch nicht entwickelt, ist er reif
  const reif = S => Zauber.LISTE.filter(id => S.raenge[id] >= Zauber.REIF && !S.evo[id]);
  // Kann sich heute keiner mehr entwickeln, liegt hinter dem Wächter eine Truhe
  const fertig = S => !G.Karten.platzFrei(S) && Object.keys(S.raenge).every(id => S.evo[id]);
  const fensterOffen = S => reif(S).length > 0 || fertig(S);
  // element: nur sein Aussehen. birgt: die Evolution, die sie dort gewählt hat, oder „truhe“
  const irgendwo = S => { const w = Z.zwischen(S, 0, Math.PI * 2), d = Z.zwischen(S, FENSTER.von, FENSTER.bis); return { x: S.x + Math.cos(w) * d, y: S.y + Math.sin(w) * d }; };
  function fensterLegen(S, ev) {
    const { x, y } = irgendwo(S), nr = S.regie.fenster++;
    S.orte.push({ art: 'fenster', x, y, segen: '', nr, element: Z.waehle(S, Object.keys(Zauber.ELEMENTE)), birgt: '', waechter: 0, ganz: false, nah: false });
    ev.push({ a: 'ansage', text: 'In der Ferne leuchtet ein Fenster' });
  }
  // Ist noch kein Zauber reif, sagt das Fenster es jedes Mal, wenn sie kommt. Einmal wach, verfolgt der Wächter sie wie ein Anführer und kehrt nie zurück
  function fensterWachen(S, ev) {
    for (const o of S.orte) {
      if (o.art !== 'fenster' || o.ganz || o.waechter) continue;
      let d = laenge(o.x - S.x, o.y - S.y); if (d > FENSTER.fern) { Object.assign(o, irgendwo(S)); d = FENSTER.von; }
      if (!fensterOffen(S)) { if (d < FENSTER.weck !== o.nah) { o.nah = !o.nah; if (o.nah) ev.push({ a: 'fensterwartet' }); } continue; }
      if (d < FENSTER.weck) {
        const k = Math.min(o.nr, FENSTER.leben.length - 1), e = gegnerNeu(S, FENSTER.waechter[k], o.x, o.y + 20, Z.waehle(S, EIGENART)); if (!e) continue;
        const w = S.W.gegner.waechter; e.waechter = true; e.voll *= FENSTER.leben[k] * w.leben; e.leben = e.voll; e.s *= w.schaden; e.v *= w.tempo; o.waechter = e.nr;
        ev.push({ a: 'waechter', x: o.x, y: o.y });
      }
    }
  }
  // Der Wächter e ist besiegt, vielleicht weit weg von seinem Fenster. Eine Truhe liegt darum, wo er fiel. Danach stehen die Evolutionen zur Wahl, siehe karten.js
  function fensterFrei(S, e, ev) {
    const o = S.orte.find(x => x.art === 'fenster' && x.waechter === e.nr); S.waechter++; if (!o) return;
    o.ganz = true; o.waechter = 0; if (!reif(S).length) { o.birgt = 'truhe'; truheLegen(S, e.x, e.y); }
    ev.push({ a: 'fensterfrei', x: o.x, y: o.y, truhe: o.birgt === 'truhe' });
  }
  const truheLegen = (S, x, y) => S.orte.push({ art: 'truhe', x, y, segen: '' });

  function regie(S, ev) {
    const m = minute(S), R = S.regie, V = verlauf(m), W = S.W.gegner;
    const mehr = 1 + S.W.fluch;   // der Fluch lockt mehr an, außer Anführern und dem Endgegner
    if (R.ring) { R.ring.r -= W.gargoyle.zu * DT; if (R.ring.r <= RING.bis || laenge(S.x - R.ring.x, S.y - R.ring.y) > R.ring.r + 40) delete R.ring; }
    R.naechste -= DT;
    if (R.naechste <= 0) {
      R.naechste = WELLE;
      const liste = mischung(W, m), n = liste.length ? Math.min((S.endgegner ? 65 : V.hoechst) * mehr * W.alle.menge - S.gegner.length, V.neue * mehr * W.alle.nachschub) : 0;
      let succubus = 0;
      for (const e of S.gegner) if (e.art === 'succubus') succubus++;
      for (let i = 0; i < n; i++) {
        let art = Z.gewichtet(S, liste, a => a[1])[0];
        if (art === 'succubus' && succubus++ >= W.succubus.hoechst + (m < 6 || !W.succubus.hoechst ? 0 : 1)) { if (!W.daemon.oft) continue; art = 'daemon'; }
        const [x, y] = rand(S);
        gegnerNeu(S, art, x, y);
      }
    }
    while (R.i < REGIE.length && m >= REGIE[R.i][0]) {
      const was = REGIE[R.i++][1];
      if (was === 'fenster') fensterLegen(S, ev);
      else if (was === 'schwarm') {
        const w = Z.zwischen(S, 0, Math.PI * 2);
        for (let i = 0; i < (16 + m * 3) * mehr; i++) gegnerNeu(S, 'fledermaus', S.x + Math.cos(w) * 560 + Z.zwischen(S, -150, 150), S.y + Math.sin(w) * 800 + Z.zwischen(S, -150, 150));
        ev.push({ a: 'ansage', text: 'Ein Schwarm zieht auf' });
      } else if (was === 'kreis') {
        const zahl = W.gargoyle.kreis; let platz = MENGE - zahl; S.gegner = S.gegner.filter(e => e.elite || platz-- > 0);   // der Kreis hat nie Lücken
        for (const e of S.gegner) delete e.ring;
        R.ring = { x: S.x, y: S.y, r: RING.von };
        for (let i = 0; i < zahl; i++) {
          const w = i / zahl * 6.2832, e = gegnerNeu(S, 'gargoyle', S.x + Math.cos(w) * RING.von, S.y + Math.sin(w) * RING.von); if (!e) break;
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
    // Schreine: immer höchstens einer, außerhalb des Bildes. Truhen gibt es nur von Anführern und in Fenstern
    if (!S.orte.some(o => o.art === 'schrein')) {
      R.schrein -= DT;
      if (R.schrein <= 0) {
        const w = Z.zwischen(S, 0, Math.PI * 2), d = Z.zwischen(S, 540, 880);
        S.orte.push({ art: 'schrein', x: S.x + Math.cos(w) * d, y: S.y + Math.sin(w) * d, segen: Z.waehle(S, Object.keys(G.Funde.SEGEN)) });
        R.schrein = 55;
      }
    }
  }

  G.Regie = { SCHRITTE, DAUER, MENGE, VERLAUF, ARTEN, ANFUEHRER, WAECHTER, ALLE, EIGENART, RING, REGIE, FENSTER, VERGESSEN, minute, verlauf, staerke, gegnerNeu, rand, reif, fertig, fensterOffen, fensterLegen, fensterWachen, fensterFrei, truheLegen, regie };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
