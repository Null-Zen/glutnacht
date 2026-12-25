// Talente: passive Fertigkeiten der Zauberin. Sie wirken immer und stehen jede für sich.
// Dauerhafte Ränge kosten Gold bei der Händlerin, Karten geben weitere Ränge für eine Nacht.
(function (G) {
  'use strict';
  const KAUFBAR = 5, HOECHST = 10, JE_KARTE = 2;
  const PREISE = [60, 150, 350, 800, 1800];   // Preis für den ersten bis fünften Rang

  const f1 = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '');
  const pz = x => Math.round(x * 100) + '\u00a0%';
  // stat: Wert der Zauberin in Heldin.werte, je: Zuwachs je Rang
  const TALENTE = {
    leben: { name: 'Lebenskraft', was: 'Leben', stat: 'leben', je: 10, form: f1 },
    regen: { name: 'Genesung', was: 'Leben je Sekunde', stat: 'regen', je: 0.2, form: f1 },
    ruestung: { name: 'Dicke Haut', was: 'Rüstung', stat: 'ruestung', je: 5, form: f1 },
    schaden: { name: 'Zauberkraft', was: 'Schaden', stat: 'schaden', je: 0.05, form: pz },
    krit: { name: 'Scharfblick', was: 'Volltreffer', stat: 'krit', je: 0.02, form: pz },
    tempo: { name: 'Leichtfuß', was: 'Lauftempo', stat: 'tempo', je: 0.03, form: pz },
    sammeln: { name: 'Langer Arm', was: 'Sammelweite', stat: 'sammeln', je: 0.1, form: pz },
    erfahrung: { name: 'Wissensdurst', was: 'mehr Glut', stat: 'erfahrung', je: 0.04, form: pz }
  };
  for (const id in TALENTE) TALENTE[id].id = id;
  const LISTE = Object.keys(TALENTE);

  // gekauft und karten: { Talent: Ränge }
  const rang = (id, gekauft, karten) => Math.min(HOECHST, ((gekauft && gekauft[id]) || 0) + ((karten && karten[id]) || 0));
  const text = (id, r) => '+' + TALENTE[id].form(TALENTE[id].je * r);

  G.Talente = { TALENTE, LISTE, KAUFBAR, HOECHST, JE_KARTE, PREISE, rang, text };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
