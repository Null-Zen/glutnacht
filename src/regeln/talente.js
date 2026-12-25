// Talente: passive Fertigkeiten der Zauberin. Sie wirken immer und stehen jede für sich.
// Dauerhafte Ränge kosten Gold bei der Händlerin, Karten geben weitere Ränge für eine Nacht.
(function (G) {
  'use strict';
  const KAUFBAR = 5, HOECHST = 10, JE_KARTE = 2;
  const PREISE = [60, 150, 350, 800, 1800];   // Preis für den ersten bis fünften Rang

  const f1 = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '');
  const pz = x => Math.round(x * 100) + '\u00a0%';
  const mal = x => '×' + f1(x);
  // was: Beschriftung, stat: Wert der Zauberin in Heldin.werte, je: Zuwachs je Rang. Ein Talent kann mehrere Werte stärken
  const T = (name, ...werte) => ({ name, werte: werte.map(([was, stat, je, form]) => ({ was, stat, je, form: form || pz })) });
  const TALENTE = {
    leben: T('Lebenskraft', ['Leben', 'leben', 10, f1]),
    regen: T('Genesung', ['Leben je Sekunde', 'regen', 0.2, f1]),
    ruestung: T('Dornenhaut', ['Rüstung', 'ruestung', 5, f1], ['Vergeltung', 'vergeltung', 1, mal]),
    tempo: T('Leichtfuß', ['Lauftempo', 'tempo', 0.03]),
    schaden: T('Zauberkraft', ['Schaden', 'schaden', 0.05]),
    krit: T('Scharfblick', ['Volltreffer', 'krit', 0.02]),
    zaubertempo: T('Flinke Finger', ['Zaubertempo', 'zaubertempo', 0.04]),
    weite: T('Weiter Kreis', ['Umkreis', 'weite', 0.05]),
    dauer: T('Langer Atem', ['Wirkungsdauer', 'dauer', 0.06]),
    sammeln: T('Langer Arm', ['Sammelweite', 'sammeln', 0.1]),
    fund: T('Glückskind', ['Finderglück', 'fund', 0.08]),
    erfahrung: T('Wissensdurst', ['mehr Glut', 'erfahrung', 0.04])
  };
  for (const id in TALENTE) TALENTE[id].id = id;
  const LISTE = Object.keys(TALENTE);

  // gekauft und karten: { Talent: Ränge }
  const rang = (id, gekauft, karten) => Math.min(HOECHST, ((gekauft && gekauft[id]) || 0) + ((karten && karten[id]) || 0));
  // Beschriftung und Wert je Zeile, so wie das Talent mit Rang r wirkt
  const zeilen = (id, r) => TALENTE[id].werte.map(w => [w.was, (w.form === mal ? '' : '+') + w.form(w.je * r)]);

  G.Talente = { TALENTE, LISTE, KAUFBAR, HOECHST, JE_KARTE, PREISE, rang, zeilen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
