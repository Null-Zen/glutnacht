// Die Zauberin zwischen den Nächten: Gold, Talente, entdeckte Evolutionen, Taten, offene Level. Und was sie dadurch kann.
(function (G) {
  'use strict';
  const { TALENTE, LISTE } = G.Talente;
  // Die Level, im Code Grade. Das Fenster der Zauberin wächst mit ihnen, und jedes stellt eine neue Frage (vom Nutzer). Die Fragen der früheren Level gelten weiter.
  // leben, schaden: Faktoren für alle Gegner. lohn: Faktor für das Gold. plaetze: so viele Felder hat ihr Fenster hier höchstens, siehe Karten.plaetze.
  // ab: Nach so vielen gezündeten Evolutionen kommt ein Feld dazu (vom Nutzer). Wo es fehlt, setzen besiegte Anführer es ein.
  // anfuehrer: wie man an Anführer kommt, siehe regie.js. weg: dasselbe als Satz. frage: was es neu zu entscheiden gibt.
  // neu: was mit dem Level dazukommt. Im ersten schaltet man es am großen Fenster frei, siehe fortschritt.js
  const GRADE = [
    { id: 0, name: 'Zwielicht', leben: 1, schaden: 1, lohn: 1, plaetze: 5, ab: 3, anfuehrer: 'kommen', weg: 'Anführer kommen zu dir.', frage: 'Wann zünde ich?', neu: [] },
    { id: 1, name: 'Mitternacht', leben: 1.45, schaden: 1.3, lohn: 1.6, plaetze: 5, anfuehrer: 'schlafen', weg: 'Du gehst zu den Anführern.', frage: 'Wohin gehe ich?', neu: ['feuerwalze', 'gewitterwolke', 'elementlinse', 'vielfaltlinse'] },
    { id: 2, name: 'Schwarznacht', leben: 2.35, schaden: 1.85, lohn: 2.4, plaetze: 6, anfuehrer: 'rufen', weg: 'Du rufst sie selbst, jeder Ruf macht sie stärker.', frage: 'Wie viel wage ich?', neu: ['eispanzer', 'sonnenuhr'] }
  ];

  // entdeckt: Evolutionen, die sie schon einmal gewählt hat. geschenkt: Goldwert der Talente, die sie zum Testen umsonst bekam. taten, erste, weit: siehe fortschritt.js. bilanz: über alle Nächte
  // alles: der Stand zum Testen, in dem nichts verschlossen ist, siehe tauschen in stand.js. Nur dort gelten auch die übrigen Schalter zum Testen, sonst verfälschten sie den echten Fortschritt
  const neu = (seed, alles) => ({
    zufall: seed | 0, alles: !!alles, gold: 0, talente: {}, geschenkt: 0, entdeckt: {}, beginn: '', grad: 0, freierGrad: 0, taten: G.Fortschritt.neu(), erste: {}, weit: GRADE.map(() => ({})),
    bilanz: { naechte: 0, siege: 0, besiegt: 0, laengste: 0, waechter: 0, steine: 0 }
  });
  const gradOffen = (P, g) => P.alles || g <= P.freierGrad;
  // Preis des nächsten Rangs, 0 = mehr gibt es nicht zu kaufen
  const talentPreis = (P, id) => TALENTE[id].preise[P.talente[id] || 0] || 0;
  // umsonst: nur zum Testen, siehe optionen in stand.js. Was nichts kostete, bringt beim Zurücksetzen auch kein Gold
  function talentKaufen(P, id, umsonst) {
    if (!G.Fortschritt.istOffen(P, id)) return false;
    const preis = talentPreis(P, id);
    if (!preis || (!umsonst && P.gold < preis)) return false;
    if (umsonst) P.geschenkt += preis; else P.gold -= preis;
    P.talente[id] = (P.talente[id] || 0) + 1;
    return true;
  }
  // Alle Talente zurücksetzen: kostet nichts, alles bezahlte Gold kommt wieder
  const talentWert = P => Math.max(0, LISTE.reduce((g, id) => g + TALENTE[id].preise.slice(0, P.talente[id] || 0).reduce((a, b) => a + b, 0), 0) - P.geschenkt);
  function talenteZurueck(P) { const g = talentWert(P); P.gold += g; P.talente = {}; P.geschenkt = 0; return g; }
  // Welche Evolutionen das Zauberbuch und die Karten zeigen: die entdeckten, zum Testen auf Wunsch alle. Was sie wirklich entdeckt hat, bleibt davon unberührt
  const schalter = (stand, k) => stand.profil.alles && stand.optionen[k];
  const kennt = (stand, evo) => schalter(stand, 'evolutionen') || !!stand.profil.entdeckt[evo];

  // Werte der Zauberin: Grundwerte und Talente. Wo nichts steht, gilt der Wert als Anteil, der dazukommt
  function werte(P) {
    const W = {
      leben: 100, regen: 0.3, schutz: 0, tempo: 0, schonfrist: 0, wiederkehr: 0,
      schaden: 0, zaubertempo: 0, weite: 0, dauer: 0, geschosse: 0, krit: 0.05,
      sammeln: 0, segen: 0, fund: 0, vierte: 0, doppelt: 0, erfahrung: 0, gold: 0, mischen: 0, fluch: 0
    };
    for (const id of LISTE) for (const w of TALENTE[id].werte) W[w.stat] += w.je * (P.talente[id] || 0);
    return W;
  }

  G.Heldin = { GRADE, neu, gradOffen, talentPreis, talentKaufen, talentWert, talenteZurueck, schalter, kennt, werte };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
