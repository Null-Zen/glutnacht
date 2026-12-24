// Eigener Zufallsgenerator (mulberry32). Der Zustand ist eine Ganzzahl im Feld `zufall` des
// übergebenen Objekts, damit er mit dem Spielstand gespeichert wird.
(function (G) {
  'use strict';
  const Z = G.Zufall = {
    zahl(o) {
      o.zufall = (o.zufall + 0x6D2B79F5) | 0;
      let t = o.zufall;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    zwischen(o, a, b) { return a + Z.zahl(o) * (b - a); },
    ganz(o, a, b) { return a + Math.floor(Z.zahl(o) * (b - a + 1)); },
    chance(o, p) { return Z.zahl(o) < p; },
    waehle(o, liste) { return liste[Math.floor(Z.zahl(o) * liste.length)]; },
    gewichtet(o, liste, gewicht) {
      let summe = 0;
      for (const x of liste) summe += gewicht(x);
      let r = Z.zahl(o) * summe;
      for (const x of liste) { r -= gewicht(x); if (r < 0) return x; }
      return liste[liste.length - 1];
    }
  };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
