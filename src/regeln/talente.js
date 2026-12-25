// Talente: passive Fertigkeiten der Zauberin. Sie wirken immer und stehen jede für sich.
// Ränge kosten Gold bei der Händlerin und lassen sich jederzeit kostenlos zurücksetzen.
(function (G) {
  'use strict';
  const PREISE = [60, 150, 350, 800, 1800];   // Preis für den ersten bis fünften Rang, wenn ein Talent keine eigenen hat
  const KAUFBAR = PREISE.length, HOECHST = 10, JE_KARTE = 2;
  // Welche Talente auch als Karte in der Nacht liegen, jede mit JE_KARTE Rängen bis höchstens HOECHST. Vorerst keins:
  // In der Nacht geht es nur um Zauber. Kommen später einzelne dazu, genügt ihr Name in dieser Liste
  const ALS_KARTE = [];

  const zahl = (x, n) => x.toFixed(n).replace('.', ',').replace(/,0$/, '');
  const plus = x => '+' + zahl(Math.round(x * 10) / 10, 1), prozent = x => Math.round(x * 100) + '\u00a0%', pz = x => '+' + prozent(x);
  const mal = x => '×' + zahl(x, 1), sekunden = x => '+' + zahl(x, 2) + '\u00a0s';
  // was: Beschriftung, stat: Wert der Zauberin in Heldin.werte, je: Zuwachs je Rang. Ein Talent kann mehrere Werte stärken
  const T = (gruppe, name, ...werte) => ({ gruppe, name, werte: werte.map(([was, stat, je, form]) => ({ was, stat, je, form: form || pz })), preise: PREISE, hoechst: HOECHST });
  // Eigene Preise, und nie mehr Ränge als zu kaufen sind
  const nurKauf = (t, preise) => Object.assign(t, { preise, hoechst: preise.length });
  const GRUPPEN = { leben: 'Überleben', zauber: 'Zaubern', beute: 'Ausbeute', fluch: 'Für Erfahrene' };
  const TALENTE = {
    leben: T('leben', 'Lebenskraft', ['Leben', 'leben', 10, plus]),
    regen: T('leben', 'Genesung', ['Leben je Sekunde', 'regen', 0.2, plus]),
    ruestung: T('leben', 'Dornenhaut', ['Rüstung', 'ruestung', 5, plus], ['Vergeltung', 'vergeltung', 1, mal]),
    tempo: T('leben', 'Leichtfuß', ['Lauftempo', 'tempo', 0.03]),
    schonfrist: T('leben', 'Schutzschleier', ['Schonfrist', 'schonfrist', 0.05, sekunden]),
    wiederkehr: nurKauf(T('leben', 'Wiederkehr', ['Aufstehen mit', 'wiederkehr', 0.5, x => prozent(x) + ' Leben']), [800, 2400]),
    schaden: T('zauber', 'Zauberkraft', ['Schaden', 'schaden', 0.05]),
    zaubertempo: T('zauber', 'Flinke Finger', ['Zaubertempo', 'zaubertempo', 0.04]),
    weite: T('zauber', 'Weiter Kreis', ['Umkreis', 'weite', 0.05]),
    dauer: T('zauber', 'Langer Atem', ['Wirkungsdauer', 'dauer', 0.06]),
    flug: T('zauber', 'Rückenwind', ['Geschosstempo', 'flug', 0.08]),
    geschosse: nurKauf(T('zauber', 'Volle Hände', ['Geschosse', 'geschosse', 1, plus]), [1000, 3000]),
    sammeln: T('beute', 'Langer Arm', ['Sammelweite', 'sammeln', 0.1]),
    fund: T('beute', 'Glückskind', ['Finderglück', 'fund', 0.08], ['Volltreffer', 'krit', 0.02]),
    erfahrung: T('beute', 'Wissensdurst', ['mehr Glut', 'erfahrung', 0.04]),
    gold: nurKauf(T('beute', 'Goldene Hand', ['Gold', 'gold', 0.1]), PREISE),
    mischen: nurKauf(T('beute', 'Freie Wahl', ['Neu mischen', 'mischen', 1, plus]), PREISE),
    // Ein Wagnis für gute Spieler: stärkere Gegner gegen mehr Belohnung je Nacht. Die paar Gegner mehr bringen allein kaum
    // etwas ein, deshalb gehören Gold und Finderglück fest dazu
    fluch: nurKauf(T('fluch', 'Fluch', ['Schaden, Tempo, Anzahl der Gegner', 'fluch', 0.05], ['Gold', 'gold', 0.15], ['Finderglück', 'fund', 0.15]), [500, 1000])
  };
  for (const id in TALENTE) TALENTE[id].id = id;
  const LISTE = Object.keys(TALENTE);

  // gekauft und karten: { Talent: Ränge }
  const rang = (id, gekauft, karten) => Math.min(TALENTE[id].hoechst, ((gekauft && gekauft[id]) || 0) + ((karten && karten[id]) || 0));
  // Beschriftung und Wert je Zeile, so wie das Talent mit Rang r wirkt
  const zeilen = (id, r) => TALENTE[id].werte.map(w => [w.was, w.form(w.je * r)]);

  G.Talente = { TALENTE, GRUPPEN, LISTE, ALS_KARTE, KAUFBAR, HOECHST, JE_KARTE, PREISE, rang, zeilen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
