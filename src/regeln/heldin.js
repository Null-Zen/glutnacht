// Die Zauberin zwischen den Nächten: Gold, Talente, entdeckte Evolutionen, offene Grade. Und was sie dadurch kann.
(function (G) {
  'use strict';
  const { TALENTE, LISTE } = G.Talente;
  // leben, schaden: Faktoren für alle Gegner. lohn: Faktor für das Gold
  const GRADE = [
    { id: 0, name: 'Zwielicht', leben: 1, schaden: 1, lohn: 1 },
    { id: 1, name: 'Mitternacht', leben: 1.45, schaden: 1.3, lohn: 1.6 },
    { id: 2, name: 'Schwarznacht', leben: 2.35, schaden: 1.85, lohn: 2.4 }
  ];

  // entdeckt: Evolutionen, die sie schon einmal gewählt hat. bilanz: über alle Nächte. waechter und steine schalten Linsen frei, siehe linsen.js
  // steinhinweis: ob das Spiel den roten Stein schon einmal erklärt hat
  const neu = seed => ({
    zufall: seed | 0, gold: 0, talente: {}, entdeckt: {}, beginn: '', grad: 0, freierGrad: 0, steinhinweis: false,
    bilanz: { naechte: 0, siege: 0, besiegt: 0, laengste: 0, waechter: 0, steine: 0 }
  });
  // Preis des nächsten Rangs, 0 = mehr gibt es nicht zu kaufen
  const talentPreis = (P, id) => TALENTE[id].preise[P.talente[id] || 0] || 0;
  function talentKaufen(P, id) {
    if (!Object.hasOwn(TALENTE, id)) return false;
    const preis = talentPreis(P, id);
    if (!preis || P.gold < preis) return false;
    P.gold -= preis; P.talente[id] = (P.talente[id] || 0) + 1;
    return true;
  }
  // Alle Talente zurücksetzen: kostet nichts, das ganze Gold kommt wieder
  const talentWert = P => LISTE.reduce((g, id) => g + TALENTE[id].preise.slice(0, P.talente[id] || 0).reduce((a, b) => a + b, 0), 0);
  function talenteZurueck(P) { const g = talentWert(P); P.gold += g; P.talente = {}; return g; }

  // Werte der Zauberin: Grundwerte und Talente. Wo nichts steht, gilt der Wert als Anteil, der dazukommt
  function werte(P) {
    const W = {
      leben: 100, regen: 0.3, schutz: 0, vergeltung: 0, tempo: 0, schonfrist: 0, wiederkehr: 0,
      schaden: 0, zaubertempo: 0, weite: 0, dauer: 0, geschosse: 0, krit: 0.05,
      sammeln: 0, fund: 0, vierte: 0, doppelt: 0, erfahrung: 0, gold: 0, mischen: 0, fluch: 0
    };
    for (const id of LISTE) for (const w of TALENTE[id].werte) W[w.stat] += w.je * (P.talente[id] || 0);
    return W;
  }

  G.Heldin = { GRADE, neu, talentPreis, talentKaufen, talentWert, talenteZurueck, werte };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
