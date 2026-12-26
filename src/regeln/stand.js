// Spielstand: ein JSON-Objekt { version, profil, nacht, optionen }. Lesen, prüfen, umwandeln.
(function (G) {
  'use strict';
  const VERSION = 16;        // erhöhen, wenn sich das Format ändert, und unten umwandeln
  const NACHTVERSION = 3;    // erhöhen, wenn laufende Nächte nicht mehr passen: nur die Nacht wird verworfen
  const NEUANFANG = 12;      // Stände aus älteren Versionen beginnen von vorn, nur ihre Einstellungen bleiben
  const { Heldin, Zauber, Talente } = G;

  // UMWANDELN[n] macht aus Version n die Version n + 1, für alle n ab NEUANFANG
  const UMWANDELN = {
    12: s => s,   // neu ist nur die Einstellung „akku“, fehlt sie, ist sie aus
    13: s => { const l = objekt(s.nacht) && s.nacht.gegner; for (const e of Array.isArray(l) ? l : []) if (objekt(e) && e.elite === 'zaeh') e.elite = 'flink'; return s; },   // zähe Anführer gibt es nicht mehr
    14: s => s,   // neu ist nur das Merkmal „rot“ an Sammelsteinen, fehlt es, ist die Glut gewöhnlich
    15: s => s,   // neu ist nur die Einkreisung (regie.ring und ring an Gegnern), fehlt sie, läuft gerade keine
  };

  const optionen = () => ({ ton: true, zahlen: true, akku: false });
  const neu = seed => ({ version: VERSION, profil: Heldin.neu(seed), nacht: null, optionen: optionen() });

  const objekt = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const zahl = (x, sonst, min, max) => Number.isFinite(x) ? Math.min(max == null ? 1e12 : max, Math.max(min == null ? 0 : min, x)) : sonst;
  const kennt = (l, id) => typeof id === 'string' && Object.hasOwn(l, id);
  function profilPruefen(roh, seed) {
    const P = Heldin.neu(seed);
    if (!objekt(roh)) return P;
    P.zufall = Number.isInteger(roh.zufall) ? roh.zufall | 0 : P.zufall;
    P.gold = Math.floor(zahl(roh.gold, 0));
    P.freierGrad = Math.floor(zahl(roh.freierGrad, 0, 0, Heldin.GRADE.length - 1));
    P.grad = Math.floor(zahl(roh.grad, 0, 0, P.freierGrad));
    const talente = objekt(roh.talente) ? roh.talente : {}, wege = objekt(roh.wege) ? roh.wege : {}, b = objekt(roh.bilanz) ? roh.bilanz : {};
    for (const id of Talente.LISTE) { const r = Math.floor(zahl(talente[id], 0, 0, Talente.TALENTE[id].preise.length)); if (r) P.talente[id] = r; }
    for (const w of Zauber.WEGLISTE) if (wege[w] === true) P.wege[w] = true;
    P.beginn = kennt(Zauber.ZAUBER, roh.beginn) ? roh.beginn : '';
    for (const k in P.bilanz) P.bilanz[k] = Math.floor(zahl(b[k], 0));
    return P;
  }

  // Prüft eine laufende Nacht auf Vollständigkeit. Im Zweifel wird nur sie verworfen.
  function nachtPruefen(S) {
    const N = G.Nacht, { ZAUBER, WEGE, WANDEL, LINSEN } = Zauber, alle = (o, fn) => Object.entries(o).every(([k, x]) => fn(k, x)), wach = id => kennt(S.raenge, id);
    if (!objekt(S) || S.v !== NACHTVERSION) return null;
    for (const k of ['zufall', 'nr', 'zeit', 'grad', 'x', 'y', 'leben', 'schon', 'lang', 'panzer', 'stufe', 'erf', 'offen', 'truhen', 'mischen', 'endgegner', 'besiegt', 'anfuehrer', 'gold']) if (!Number.isFinite(S[k])) return null;
    // Unsinnig große Zähler ließen das Spiel endlos nachrechnen
    if (Math.abs(S.erf) > 1e6 || S.stufe < 1 || S.stufe > 1000 || S.offen < 0 || S.offen > 100 || S.truhen < 0 || S.truhen > 100 || S.zeit < 0 || S.zeit > N.SCHRITTE * 86400) return null;
    if (!Heldin.GRADE[S.grad] || !['lauf', 'karten', 'ende'].includes(S.phase)) return null;
    for (const k of ['raenge', 'wege', 'wandel', 'linsen', 'takt', 'folge', 'seelen', 'segen', 'regie', 'schadenNach', 'erlitten']) if (!objekt(S[k])) return null;
    // Zauber: höchstens so viele wach, wie Platz ist. Weg, Verwandlung und Linsen müssen zu ihnen passen
    const n = Object.keys(S.raenge).length;
    if (n < 1 || n > Zauber.PLAETZE || !alle(S.raenge, (id, r) => kennt(ZAUBER, id) && Number.isInteger(r) && r >= 1 && r <= Zauber.HOECHSTRANG)) return null;
    if (!alle(S.wege, (id, w) => wach(id) && kennt(WEGE, w) && WEGE[w].von === id)) return null;
    if (!alle(S.wandel, (id, v) => kennt(WANDEL, v) && WANDEL[v].weg === S.wege[id])) return null;
    if (!alle(S.linsen, (id, l) => wach(id) && Array.isArray(l) && l.every((x, i) => kennt(LINSEN, x) && Zauber.passt(x, l.slice(0, i))))) return null;
    const takte = Object.keys(ZAUBER).flatMap(id => [id, 'bann:' + id, 'strudel:' + id]);
    if (!alle(S.takt, (id, t) => takte.includes(id) && Number.isFinite(t)) || !alle(S.seelen, (id, n) => kennt(ZAUBER, id) && Number.isInteger(n)) || !alle(S.folge, (id, t) => kennt(ZAUBER, id) && Number.isInteger(t))) return null;
    // Was im Feld ist
    for (const k of ['gegner', 'feind', 'funde', 'orte', 'wirkungen', 'entdeckt']) if (!Array.isArray(S[k])) return null;
    // Riesige Orte oder Umkreise ließen die Suche nach Nachbarn nie enden
    const klein = n => !(Math.abs(n) > 1e7), gross = r => r === undefined || (Number.isFinite(r) && r >= 0 && r < 2000);
    if (!klein(S.x) || !klein(S.y)) return null;
    for (const k of ['gegner', 'feind', 'funde', 'orte', 'wirkungen']) if (S[k].length > 2000 || !S[k].every(e => objekt(e) && Number.isFinite(e.x) && Number.isFinite(e.y) && gross(e.r) && Object.values(e).every(n => typeof n !== 'number' || klein(n)))) return null;
    if (!S.gegner.every(e => kennt(N.ARTEN, e.art) && ['leben', 'voll', 'r', 'v', 's', 'starr', 'lang', 'weihe', 'brand'].every(k => Number.isFinite(e[k])))) return null;
    if (!S.wirkungen.every(p => kennt(G.Wirken.LAUF, p.art) && wach(p.id) && ['rest', 't', 'warte'].every(k => Number.isFinite(p[k])))) return null;
    if (!S.feind.every(p => N.quelleLesen(p.von) && Number.isFinite(p.s)) || (S.letzter !== '' && !N.quelleLesen(S.letzter))) return null;
    if (!S.funde.every(f => N.FUNDARTEN.includes(f.art) && Number.isFinite(f.n) && (f.rot === undefined || (f.rot === true && f.art === 'glut')))) return null;
    if (!S.orte.every(o => o.art === 'truhe' || (o.art === 'schrein' && kennt(N.SEGEN, o.segen)) || (o.art === 'fenster' && wach(o.von) && (o.birgt === '' || (kennt(WEGE, o.birgt) && WEGE[o.birgt].von === o.von)) && Number.isFinite(o.waechter) && Number.isFinite(o.rest)))) return null;
    if (!S.entdeckt.every(w => kennt(WEGE, w)) || !alle(S.segen, (id, t) => kennt(N.SEGEN, id) && Number.isFinite(t))) return null;
    if (!['naechste', 'i', 'schrein', 'fenster'].every(k => Number.isFinite(S.regie[k]) && Math.abs(S.regie[k]) < 1e5)) return null;
    const ring = S.regie.ring; if (ring !== undefined && !(objekt(ring) && ['x', 'y', 'r'].every(k => Number.isFinite(ring[k]) && klein(ring[k])))) return null;
    if (!S.gegner.every(e => e.ring === undefined || Number.isFinite(e.ring))) return null;
    if (!alle(S.erlitten, (q, l) => N.quelleLesen(q) && objekt(l) && ['n', 'summe', 'max'].every(k => Number.isFinite(l[k])))) return null;
    // Die Auswahl muss noch wählbar sein
    if (S.phase === 'karten' && !(Array.isArray(S.wahl) && S.wahl.length && ['aufstieg', 'truhe'].includes(S.aus) && S.wahl.every(id => N.karteLesen(id)))) return null;
    if (S.phase === 'ende' && !objekt(S.ergebnis)) return null;
    return S;
  }

  function schreiben(stand) {
    if (stand.nacht) stand.nacht.v = NACHTVERSION;
    // Die berechneten Werte W entstehen beim Laden neu
    return JSON.stringify(stand, function (k, v) { return k === 'W' ? undefined : v; });
  }
  // Liefert immer einen spielbaren Stand. meldung: '' | 'neu' | 'defekt' | 'zukunft' | 'nacht' | 'neuanfang'
  function lesen(text, seed) {
    if (text == null || text === '') return { stand: neu(seed), meldung: 'neu' };
    let roh;
    try { roh = JSON.parse(text); } catch (e) { return { stand: neu(seed), meldung: 'defekt' }; }
    try {
      if (!objekt(roh) || !Number.isInteger(roh.version) || roh.version < 1) return { stand: neu(seed), meldung: 'defekt' };
      if (roh.version > VERSION) return { stand: neu(seed), meldung: 'zukunft' };
      const stand = neu(seed), o = objekt(roh.optionen) ? roh.optionen : {}, von = roh.version;
      for (const k in stand.optionen) if (typeof o[k] === 'boolean') stand.optionen[k] = o[k];
      if (von < NEUANFANG) return { stand, meldung: 'neuanfang', von };
      while (roh.version < VERSION) { const n = roh.version; roh = UMWANDELN[n](roh); roh.version = n + 1; }
      stand.profil = profilPruefen(roh.profil, seed);
      let meldung = '';
      try { stand.nacht = nachtPruefen(roh.nacht); if (stand.nacht) { stand.nacht.W = null; G.Nacht.werteNeu(stand); } } catch (e) { stand.nacht = null; }
      if (roh.nacht && !stand.nacht) meldung = 'nacht';
      return { stand, meldung, von };
    } catch (e) { return { stand: neu(seed), meldung: 'defekt' }; }
  }

  G.Stand = { VERSION, NACHTVERSION, NEUANFANG, UMWANDELN, neu, schreiben, lesen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
