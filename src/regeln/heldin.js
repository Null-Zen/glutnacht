// Die Zauberin zwischen den Nächten: Talente, Wege, Ausrüstung, Rucksack, Gold.
(function (G) {
  'use strict';
  const { ZAUBER, LISTE, WEGE, WEGLISTE, WEGPREISE, HOECHSTRANG } = G.Zauber, Beute = G.Beute, Talente = G.Talente;
  const RUCKSACK = 48, WARE = 3;   // WARE: so viele Stücke hat die Händlerin nach jeder Nacht
  // leben, schaden: Faktoren für alle Gegner. anf: weiterer Faktor für das Leben der Anführer, damit ihre Splitter erreichbar bleiben
  const GRADE = [
    { id: 0, name: 'Zwielicht', leben: 1, schaden: 1, beute: 0, lohn: 1 },
    { id: 1, name: 'Mitternacht', leben: 3.8, schaden: 2.15, beute: 13, lohn: 1.8 },
    { id: 2, name: 'Schwarznacht', leben: 14, schaden: 4.5, anf: 0.5, beute: 26, lohn: 3 }
  ];

  function neu(seed) {
    return {
      zufall: seed | 0, naechste: 1, gold: 0,
      talente: {}, wege: {}, beginn: '', ware: WARE, angelegt: {}, rucksack: [], grad: 0, freierGrad: 0,
      bilanz: { naechte: 0, siege: 0, besiegt: 0, laengste: 0, sagenhaft: 0 }, gesehen: {}
    };
  }
  // Karten geben höchstens zehn Ränge, mehr gibt es nur durch Ausrüstung
  const lernbar = (id, raenge) => (raenge[id] || 0) < HOECHSTRANG;
  // Talente: Preis des nächsten Rangs, 0 = mehr gibt es nicht zu kaufen
  const talentPreis = (P, id) => Talente.PREISE[P.talente[id] || 0] || 0;
  function talentKaufen(P, id) {
    if (!Talente.TALENTE[id]) return false;
    const preis = talentPreis(P, id);
    if (!preis || P.gold < preis) return false;
    P.gold -= preis; P.talente[id] = (P.talente[id] || 0) + 1;
    return true;
  }
  // Wege: Am Anfang sind alle verschlossen, Gold schaltet sie einzeln und dauerhaft frei
  const wegOffen = (P, weg) => !!P.wege[weg];
  const wegPreis = P => WEGPREISE[Math.min(WEGPREISE.length - 1, WEGLISTE.filter(w => P.wege[w]).length)];
  function wegKaufen(P, weg) {
    if (!Object.hasOwn(WEGE, weg) || wegOffen(P, weg) || P.gold < wegPreis(P)) return false;
    P.gold -= wegPreis(P); P.wege[weg] = true;
    return true;
  }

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
  // Wie gut die Ware ist, hängt von der längsten Nacht und vom höchsten offenen Grad ab
  const wagnisStufe = P => 1 + Math.round(Math.min(10, P.bilanz.laengste / 60) * 0.7) + GRADE[P.freierGrad].beute;
  const wagnisPreis = (P, art) => Math.round((art === 'ring' || art === 'amulett' ? 90 : 65) * (1 + wagnisStufe(P) * 0.2));
  function wagen(P, art) {
    const kosten = wagnisPreis(P, art);
    if (!Beute.ARTEN[art] || P.ware < 1 || P.gold < kosten || P.rucksack.length >= RUCKSACK) return null;
    P.gold -= kosten; P.ware--;
    const ding = Beute.erzeugen(P, wagnisStufe(P), 0.6, { art, mind: 1, hoechst: 2 });   // Sagenhaftes gibt es nur in der Nacht
    aufnehmen(P, ding, 0);
    return ding;
  }

  // Alle Werte der Zauberin aus Talenten, Ausrüstung und Karten.
  // nacht: { karten, talente, wach, wege } der laufenden Nacht. Mit `wach` zählen nur die erweckten Zauber.
  // Jeder Zauber hat mindestens Rang 1: So erwacht er.
  function werte(P, nacht) {
    const { karten, talente, wach, wege } = nacht || {};
    const W = {
      leben: 100, regen: 0.3, ruestung: 0, tempo: 0, zaubertempo: 0, schaden: 0,
      glut: 0, frost: 0, sturm: 0, krit: 0.05, kritschaden: 0.5, weite: 0, sammeln: 0, fund: 0, gold: 0, erfahrung: 0,
      lebenjetod: 0, alle: 0, glutrang: 0, frostrang: 0, sturmrang: 0, raenge: {}, besonders: {}, wegstark: {}
    };
    for (const id of Talente.LISTE) W[Talente.TALENTE[id].stat] += Talente.TALENTE[id].je * Talente.rang(id, P.talente, talente);
    const extra = {};
    for (const p in P.angelegt) {
      const d = P.angelegt[p];
      for (const [k, v] of d.werte) { if (k.slice(0, 2) === 'r:') extra[k.slice(2)] = (extra[k.slice(2)] || 0) + v; else if (k.slice(0, 2) === 'w:') W.wegstark[k.slice(2)] = (W.wegstark[k.slice(2)] || 0) + v; else W[k] += v; }
      if (d.einzel) W.besonders[Beute.EINZEL[d.einzel].wirkung] = true;
    }
    for (const id of LISTE) {
      if (wach && !wach[id]) continue;
      W.raenge[id] = Math.max(1, (karten && karten[id]) || 0) + W.alle + W[ZAUBER[id].ast + 'rang'] + (extra[id] || 0);
    }
    if (wege && wege.frostring === 'reifmantel' && W.raenge.frostring) W.ruestung += WEGE.reifmantel.werte(W.raenge.frostring).ruestung;
    return W;
  }
  // Anteil des Schadens, den Rüstung abhält
  const schutz = ruestung => ruestung / (ruestung + 90);

  G.Heldin = {
    RUCKSACK, WARE, GRADE, neu, talentPreis, talentKaufen, lernbar, wegOffen, wegPreis, wegKaufen,
    platzFuer, anlegen, ablegen, verkaufen, entbehrlich, aufnehmen, wagnisPreis, wagen, werte, schutz
  };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
