// Die Zauberin zwischen den Nächten: Stufe, Zauberpunkte, Ausrüstung, Rucksack, Gold.
(function (G) {
  'use strict';
  const { ZAUBER, LISTE, REIHENSTUFE, HOECHSTRANG } = G.Zauber, Beute = G.Beute, Z = G.Zufall;
  const RUCKSACK = 48, HOECHSTSTUFE = 50;
  const GRADE = [
    { id: 0, name: 'Zwielicht', leben: 1, schaden: 1, beute: 0, lohn: 1 },
    { id: 1, name: 'Mitternacht', leben: 6, schaden: 2.4, beute: 13, lohn: 1.8 },
    { id: 2, name: 'Schwarznacht', leben: 34, schaden: 5, beute: 26, lohn: 3 }
  ];

  function neu(seed) {
    return {
      zufall: seed | 0, naechste: 1, stufe: 1, erfahrung: 0, punkte: 1, gold: 0,
      raenge: {}, angelegt: {}, rucksack: [], grad: 0, freierGrad: 0,
      bilanz: { naechte: 0, siege: 0, besiegt: 0, laengste: 0, sagenhaft: 0 }, gesehen: {}
    };
  }
  const bedarf = stufe => Math.round(70 * Math.pow(stufe, 1.45) - 40);   // die erste Stufe soll schon die erste Nacht bringen

  // Schreibt Erfahrung gut und liefert die Zahl der Aufstiege
  function erfahren(P, menge) {
    let auf = 0;
    P.erfahrung += Math.round(menge);
    while (P.stufe < HOECHSTSTUFE && P.erfahrung >= bedarf(P.stufe)) { P.erfahrung -= bedarf(P.stufe); P.stufe++; P.punkte++; auf++; }
    if (P.stufe >= HOECHSTSTUFE) P.erfahrung = 0;
    return auf;
  }

  // Kann der Zauber gesteigert werden? stufe = maßgebliche Stufe, raenge = erlernte Ränge
  function lernbar(id, raenge, stufe) {
    const z = ZAUBER[id];
    if ((raenge[id] || 0) >= HOECHSTRANG) return 'Höchster Rang erreicht';
    if (stufe < REIHENSTUFE[z.reihe]) return 'Ab Stufe ' + REIHENSTUFE[z.reihe];
    for (const b of z.braucht) if (!raenge[b]) return 'Braucht ' + ZAUBER[b].name;
    return '';
  }
  function lernen(P, id) {
    if (P.punkte < 1 || !ZAUBER[id] || lernbar(id, P.raenge, P.stufe)) return false;
    P.raenge[id] = (P.raenge[id] || 0) + 1; P.punkte--;
    return true;
  }
  const verteilt = P => LISTE.reduce((s, id) => s + (P.raenge[id] || 0), 0);
  const umlernPreis = P => P.stufe <= 5 ? 0 : 25 * P.stufe;
  function umlernen(P) {
    if (!verteilt(P) || P.gold < umlernPreis(P)) return false;
    P.gold -= umlernPreis(P); P.punkte += verteilt(P); P.raenge = {};
    return true;
  }
  const hatAngriff = raenge => LISTE.some(id => ZAUBER[id].aktiv && raenge[id] > 0);

  const platzFuer = (P, ding) => {
    const art = Beute.BASEN[ding.basis].art;
    if (art !== 'ring') return art;
    if (!P.angelegt.ring1) return 'ring1';
    if (!P.angelegt.ring2) return 'ring2';
    return Beute.macht(P.angelegt.ring1) <= Beute.macht(P.angelegt.ring2) ? 'ring1' : 'ring2';
  };
  function anlegen(P, nr, platz) {
    const i = P.rucksack.findIndex(d => d.nr === nr);
    if (i < 0) return false;
    const ding = P.rucksack[i], art = Beute.BASEN[ding.basis].art;
    if (!platz) platz = platzFuer(P, ding);
    if (!Beute.PLAETZE[platz] || Beute.PLAETZE[platz].art !== art) return false;
    const alt = P.angelegt[platz];
    if (alt) P.rucksack[i] = alt; else P.rucksack.splice(i, 1);
    P.angelegt[platz] = ding;
    return true;
  }
  function ablegen(P, platz) {
    if (!P.angelegt[platz] || P.rucksack.length >= RUCKSACK) return false;
    P.rucksack.push(P.angelegt[platz]); delete P.angelegt[platz];
    return true;
  }
  function verkaufen(P, nr) {
    const i = P.rucksack.findIndex(d => d.nr === nr);
    if (i < 0) return 0;
    const g = Beute.preis(P.rucksack[i]);
    P.gold += g; P.rucksack.splice(i, 1);
    return g;
  }
  // Stücke bis zur Güte „verzaubert“, die schwächer sind als das Angelegte
  function entbehrlich(P) {
    return P.rucksack.filter(d => {
      if (d.guete > 1) return false;
      const v = P.angelegt[platzFuer(P, d)];
      return v && Beute.macht(v) >= Beute.macht(d);
    });
  }
  // Nimmt ein gefundenes Stück auf. Volle Rucksäcke und aussortierte Güten werden zu Gold.
  function aufnehmen(P, ding, verwerten) {
    if (ding.guete === 3) P.bilanz.sagenhaft++;
    if (ding.einzel) P.gesehen[ding.einzel] = 1;
    if (ding.guete < (verwerten || 0) || P.rucksack.length >= RUCKSACK) {
      const g = Beute.preis(ding); P.gold += g;
      return { gold: g, voll: P.rucksack.length >= RUCKSACK };
    }
    P.rucksack.push(ding);
    return { gold: 0 };
  }

  // Händlerin: ein unbekanntes Stück der gewünschten Art
  const wagnisStufe = P => Math.max(1, Math.round(P.stufe * 0.8) + GRADE[P.freierGrad].beute);
  const wagnisPreis = (P, art) => Math.round((art === 'ring' || art === 'amulett' ? 90 : 65) * (1 + wagnisStufe(P) * 0.2));
  function wagen(P, art) {
    const kosten = wagnisPreis(P, art);
    if (!Beute.ARTEN[art] || P.gold < kosten || P.rucksack.length >= RUCKSACK) return null;
    P.gold -= kosten;
    const ding = Beute.erzeugen(P, wagnisStufe(P), 0.6, { art, mind: 1 });
    aufnehmen(P, ding, 0);
    return ding;
  }

  // Alle Werte der Zauberin aus Stufe, Baum, Karten der Nacht und Ausrüstung
  function werte(P, karten) {
    const W = {
      leben: 100 + 5 * (P.stufe - 1), regen: 0.3, ruestung: 0, tempo: 0, zaubertempo: 0, schaden: 0.02 * (P.stufe - 1),
      glut: 0, frost: 0, sturm: 0, krit: 0.05, kritschaden: 0.5, weite: 0, sammeln: 0, fund: 0, gold: 0, erfahrung: 0,
      lebenjetod: 0, alle: 0, glutrang: 0, frostrang: 0, sturmrang: 0, raenge: {}, besonders: {}
    };
    const extra = {};
    for (const p in P.angelegt) {
      const d = P.angelegt[p];
      for (const [k, v] of d.werte) { if (k.slice(0, 2) === 'r:') extra[k.slice(2)] = (extra[k.slice(2)] || 0) + v; else W[k] += v; }
      if (d.einzel) W.besonders[Beute.EINZEL[d.einzel].wirkung] = true;
    }
    for (const id of LISTE) {
      let r = (P.raenge[id] || 0) + ((karten && karten[id]) || 0);
      if (r > 0) r += W.alle + W[ZAUBER[id].ast + 'rang'];
      r += extra[id] || 0;
      if (r > 0) W.raenge[id] = r;
    }
    const passiv = id => W.raenge[id] ? ZAUBER[id].werte(W.raenge[id]) : null;
    let p;
    if ((p = passiv('glutherz'))) W.glut += p.bonus;
    if ((p = passiv('winterherz'))) W.frost += p.bonus;
    if ((p = passiv('hochspannung'))) { W.sturm += p.bonus; W.krit += p.krit; }
    if ((p = passiv('windschritt'))) { W.tempo += p.tempo; W.sammeln += p.sammeln; }
    if ((p = passiv('reifmantel'))) W.ruestung += p.ruestung;
    return W;
  }
  // Anteil des Schadens, den Rüstung abhält
  const schutz = ruestung => ruestung / (ruestung + 90);

  G.Heldin = {
    RUCKSACK, HOECHSTSTUFE, GRADE, neu, bedarf, erfahren, lernbar, lernen, verteilt, umlernPreis, umlernen, hatAngriff,
    platzFuer, anlegen, ablegen, verkaufen, entbehrlich, aufnehmen, wagnisPreis, wagen, werte, schutz
  };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
