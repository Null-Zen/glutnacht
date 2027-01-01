// Talente: passive Fertigkeiten der Zauberin. Sie wirken immer und stehen jede für sich.
// Ränge kosten Gold bei der Händlerin und lassen sich jederzeit kostenlos zurücksetzen.
(function (G) {
  'use strict';
  // Werte und Ränge richten sich nach dem Grundspiel von Vampire Survivors, wo es dort ein Gegenstück gibt (vom Nutzer, 01.01.2027). Die Liste steht in VORBILD-TATEN.md. Ändern nur nach Rückfrage.
  // Die Preise sind unsere eigenen: Dort bringt eine Runde viel mehr Gold, hier soll schon die erste Nacht für einen Rang reichen
  const preise = raenge => [60, 150, 350, 800, 1800].slice(0, raenge);

  const zahl = (x, n) => x.toFixed(n).replace('.', ',').replace(/,0$/, '');
  const plus = x => '+' + zahl(Math.round(x * 10) / 10, 1), prozent = x => zahl(Math.round(x * 1000) / 10, 1) + '\u00a0%', pz = x => '+' + prozent(x);
  const sekunden = x => '+' + zahl(x, 2) + '\u00a0s', weniger = x => '−' + prozent(x), minus = x => '−' + zahl(x, 1);
  // was: Beschriftung, stat: Wert der Zauberin in Heldin.werte, je: Zuwachs je Rang. Ein Talent kann mehrere Werte stärken
  const T = (gruppe, name, preise, ...werte) => ({ gruppe, name, preise, werte: werte.map(([was, stat, je, form]) => ({ was, stat, je, form: form || pz })) });
  const GRUPPEN = { leben: 'Überleben', zauber: 'Zaubern', beute: 'Ausbeute', fluch: 'Für Erfahrene' };
  const TALENTE = {
    leben: T('leben', 'Lebenskraft', preise(3), ['Leben', 'leben', 10, plus]),
    regen: T('leben', 'Genesung', preise(5), ['Leben je Sekunde', 'regen', 0.1, plus]),
    ruestung: T('leben', 'Dicke Haut', preise(3), ['Schaden je Treffer', 'schutz', 1, minus]),
    tempo: T('leben', 'Leichtfuß', preise(2), ['Lauftempo', 'tempo', 0.05]),
    schonfrist: T('leben', 'Schutzschleier', preise(5), ['Schonfrist', 'schonfrist', 0.05, sekunden]),
    wiederkehr: T('leben', 'Wiederkehr', [800], ['Aufstehen mit', 'wiederkehr', 0.5, x => prozent(x) + ' Leben']),
    schaden: T('zauber', 'Zauberkraft', preise(5), ['Schaden', 'schaden', 0.05]),
    zaubertempo: T('zauber', 'Flinke Finger', preise(2), ['Cooldown', 'zaubertempo', 0.025, weniger]),
    weite: T('zauber', 'Weiter Kreis', preise(2), ['Umkreis und Breite', 'weite', 0.05]),
    dauer: T('zauber', 'Langer Atem', preise(2), ['Wirkungsdauer', 'dauer', 0.15]),
    geschosse: T('zauber', 'Volle Hände', [3000], ['Anzahl bei jedem Zauber', 'geschosse', 1, plus]),
    sammeln: T('beute', 'Langer Arm', preise(2), ['Sammelweite', 'sammeln', 0.25]),
    erfahrung: T('beute', 'Wissensdurst', preise(5), ['Mehr Glut', 'erfahrung', 0.03]),
    gold: T('beute', 'Goldene Hand', preise(5), ['Gold', 'gold', 0.1]),
    mischen: T('beute', 'Freie Wahl', preise(5), ['Neu mischen', 'mischen', 1, plus]),
    glueck: T('beute', 'Glückskind', preise(3), ['Volltreffer', 'krit', 0.02], ['Gold, Tränke und Sog von Gegnern', 'fund', 0.05],
      ['Vierte Karte beim Aufstieg', 'vierte', 0.05, prozent], ['Zwei Funde in einer Truhe', 'doppelt', 0.03, prozent]),
    weihrauch: T('beute', 'Weihrauch', preise(3), ['Segen der Schreine', 'segen', 3, x => '+' + zahl(x, 1) + '\u00a0s']),
    // Ein Wagnis für gute Spieler: stärkere Gegner gegen mehr Lohn je Nacht
    fluch: T('fluch', 'Fluch', [500, 1000], ['Leben, Schaden, Tempo und Zahl der Gegner', 'fluch', 0.05], ['Gold', 'gold', 0.2])
  };
  for (const id in TALENTE) TALENTE[id].id = id;
  const LISTE = Object.keys(TALENTE);
  // Beschriftung und Wert je Zeile, so wie das Talent mit Rang r wirkt
  const zeilen = (id, r) => TALENTE[id].werte.map(w => [w.was, w.form(w.je * r)]);

  G.Talente = { TALENTE, GRUPPEN, LISTE, zeilen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
