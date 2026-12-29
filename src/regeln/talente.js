// Talente: passive Fertigkeiten der Zauberin. Sie wirken immer und stehen jede für sich.
// Ränge kosten Gold bei der Händlerin und lassen sich jederzeit kostenlos zurücksetzen.
(function (G) {
  'use strict';
  const PREISE = [60, 150, 350, 800, 1800];   // Preis für den ersten bis fünften Rang, wenn ein Talent keine eigenen hat

  const zahl = (x, n) => x.toFixed(n).replace('.', ',').replace(/,0$/, '');
  const plus = x => '+' + zahl(Math.round(x * 10) / 10, 1), prozent = x => Math.round(x * 100) + '\u00a0%', pz = x => '+' + prozent(x);
  const mal = x => '×' + zahl(x, 1), sekunden = x => '+' + zahl(x, 2) + '\u00a0s', weniger = x => '−' + prozent(x);
  // was: Beschriftung, stat: Wert der Zauberin in Heldin.werte, je: Zuwachs je Rang. Ein Talent kann mehrere Werte stärken
  const T = (gruppe, name, ...werte) => ({ gruppe, name, werte: werte.map(([was, stat, je, form]) => ({ was, stat, je, form: form || pz })), preise: PREISE });
  const kostet = (t, preise) => Object.assign(t, { preise });
  const GRUPPEN = { leben: 'Überleben', zauber: 'Zaubern', beute: 'Ausbeute', fluch: 'Für Erfahrene' };
  const TALENTE = {
    leben: T('leben', 'Lebenskraft', ['Leben', 'leben', 10, plus]),
    regen: T('leben', 'Genesung', ['Leben je Sekunde', 'regen', 0.2, plus]),
    ruestung: T('leben', 'Dornenhaut', ['Erlittener Schaden', 'schutz', 0.04, weniger], ['Dornen', 'vergeltung', 1, mal]),
    tempo: T('leben', 'Leichtfuß', ['Lauftempo', 'tempo', 0.03]),
    schonfrist: T('leben', 'Schutzschleier', ['Schonfrist', 'schonfrist', 0.05, sekunden]),
    wiederkehr: kostet(T('leben', 'Wiederkehr', ['Aufstehen mit', 'wiederkehr', 0.5, x => prozent(x) + ' Leben']), [800, 2400]),
    schaden: T('zauber', 'Zauberkraft', ['Schaden', 'schaden', 0.05]),
    zaubertempo: T('zauber', 'Flinke Finger', ['Cooldown', 'zaubertempo', 0.04, weniger]),
    weite: T('zauber', 'Weiter Kreis', ['Umkreis und Breite', 'weite', 0.05]),
    dauer: T('zauber', 'Langer Atem', ['Wirkungsdauer', 'dauer', 0.06]),
    geschosse: kostet(T('zauber', 'Volle Hände', ['Anzahl bei jedem Zauber', 'geschosse', 1, plus]), [3000]),
    sammeln: T('beute', 'Langer Arm', ['Sammelweite', 'sammeln', 0.1]),
    erfahrung: T('beute', 'Wissensdurst', ['Mehr Glut', 'erfahrung', 0.04]),
    gold: T('beute', 'Goldene Hand', ['Gold', 'gold', 0.1]),
    mischen: T('beute', 'Freie Wahl', ['Neu mischen', 'mischen', 1, plus]),
    glueck: T('beute', 'Glückskind', ['Volltreffer', 'krit', 0.02], ['Gold, Tränke und Sog von Gegnern', 'fund', 0.05],
      ['Vierte Karte beim Aufstieg', 'vierte', 0.05, prozent], ['Zwei Funde in einer Truhe', 'doppelt', 0.03, prozent]),
    weihrauch: kostet(T('beute', 'Weihrauch', ['Segen der Schreine', 'segen', 3, x => '+' + zahl(x, 1) + '\u00a0s']), PREISE.slice(0, 3)),
    // Ein Wagnis für gute Spieler: stärkere Gegner gegen mehr Lohn je Nacht
    fluch: kostet(T('fluch', 'Fluch', ['Leben, Schaden, Tempo und Zahl der Gegner', 'fluch', 0.05], ['Gold', 'gold', 0.2]), [500, 1000])
  };
  for (const id in TALENTE) TALENTE[id].id = id;
  const LISTE = Object.keys(TALENTE);
  // Beschriftung und Wert je Zeile, so wie das Talent mit Rang r wirkt
  const zeilen = (id, r) => TALENTE[id].werte.map(w => [w.was, w.form(w.je * r)]);

  G.Talente = { TALENTE, GRUPPEN, LISTE, PREISE, zeilen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
