// Spielstand: ein JSON-Objekt { version, profil, nacht, optionen, regler }. Lesen, prüfen, umwandeln.
(function (G) {
  'use strict';
  const VERSION = 37;        // erhöhen, wenn sich das Format ändert, und unten umwandeln
  const NACHTVERSION = 4;    // erhöhen, wenn laufende Nächte nicht mehr passen: nur die Nacht wird verworfen
  const NEUANFANG = 12;      // Stände aus älteren Versionen beginnen von vorn, nur ihre Einstellungen bleiben
  const UMBAU = 17;          // seitdem gibt es zwölf Zauber. Wer von davor kommt, erfährt es einmal
  const { Heldin, Zauber, Linsen, Talente } = G;

  // UMWANDELN[n] macht aus Version n die Version n + 1, für alle n ab NEUANFANG
  const UMWANDELN = {
    12: s => s,   // neu ist nur die Einstellung „akku“, fehlt sie, ist sie aus
    13: s => { const l = objekt(s.nacht) && s.nacht.gegner; for (const e of Array.isArray(l) ? l : []) if (objekt(e) && e.elite === 'zaeh') e.elite = 'flink'; return s; },   // zähe Anführer gibt es nicht mehr
    14: s => s,   // neu ist nur das Merkmal „rot“ an Sammelsteinen, fehlt es, ist die Glut gewöhnlich
    15: s => s,   // neu ist nur die Einkreisung (regie.ring und ring an Gegnern), fehlt sie, läuft gerade keine
    16: s => {   // Aus sechs Zaubern mit je zwei Wegen wurden zwölf mit je zwei Evolutionen. Die meisten Wege sind jetzt selbst Zauber, die übrigen bleiben entdeckt
      const P = objekt(s.profil) ? s.profil : {}, wege = objekt(P.wege) ? P.wege : {}; P.entdeckt = {}; delete P.wege;
      for (const [alt, evo] of [['sternenfall', 'sternenfall'], ['donnerkeil', 'donnerkeil'], ['scherbenfrost', 'scherbenfrost'], ['gnadenquell', 'gral'], ['klingenkranz', 'klingenmuehle']]) if (wege[alt] === true) P.entdeckt[evo] = true;
      return s;
    },
    17: s => { const l = objekt(s.nacht) && s.nacht.orte; for (const o of Array.isArray(l) ? l : []) if (objekt(o)) delete o.rest; return s; },   // Wächter kehren nicht mehr zurück, ihr Fenster merkt sich keine Wunden
    18: s => {   // Die Lichtzauber sind neu geordnet: Man beginnt mit der Sonnenuhr, das Prisma ist ihre Evolution. Leuchtfeuer und Kaleidoskop haben den Zauber getauscht, der Regenbogen entfällt
      const P = objekt(s.profil) ? s.profil : {}, E = objekt(P.entdeckt) ? P.entdeckt : {}; if (E.regenbogen === true) E.prisma = true; delete E.regenbogen; if (P.beginn === 'prisma') P.beginn = 'sonnenuhr';
      if (!objekt(s.nacht)) return s;
      // Eine laufende Nacht behält Rang, Linse und Platz in der Auswahl. Was gerade im Feld wirkt, vergeht, der nächste Einsatz kommt sofort
      const neu = { prisma: 'sonnenuhr', regenbogen: 'prisma', kaleidoskop: 'leuchtfeuer', leuchtfeuer: 'kaleidoskop' }; s.nacht.wirkungen = [];
      s.nacht = JSON.parse(JSON.stringify(s.nacht).replace(/\b(prisma|regenbogen|kaleidoskop|leuchtfeuer)\b/g, n => neu[n])); if (objekt(s.nacht.evo)) for (const e of Object.values(s.nacht.evo)) E[e] = true;
      return s;
    },
    19: s => {   // Der Gletscher heißt Tsunami, denn Eis und Wasser sind klar getrennt. Seine Eisflächen im Feld sind jetzt Wasser
      const E = objekt(s.profil) && objekt(s.profil.entdeckt) ? s.profil.entdeckt : {}; if (E.gletscher === true) E.tsunami = true; delete E.gletscher;
      if (objekt(s.nacht)) { s.nacht = JSON.parse(JSON.stringify(s.nacht).replace(/\bgletscher\b/g, 'tsunami')); for (const p of Array.isArray(s.nacht.wirkungen) ? s.nacht.wirkungen : []) if (objekt(p) && p.art === 'feld') { p.nass = p.kalt === true; delete p.kalt; } }
      return s;
    },
    20: s => s,   // neu sind nur die Regler zum Testen, fehlen sie, gilt überall der Standard
    21: s => s,   // neu ist nur, dass sich Wirkungen je Gegner merken, bis wann er gesperrt ist (bis). Fehlt es, ist keiner gesperrt
    22: s => {   // Zauber gehen von Stufe 1 bis 5 statt 1 bis 4, Evolutionen von 6 bis 10 statt 4 bis 8. Wer reif war, bleibt reif. Die Strahlen der Sonnenuhr sind jetzt kleine Sonnen
      const S = s.nacht; if (!objekt(S)) return s; const R = objekt(S.raenge) ? S.raenge : {}, E = objekt(S.evo) ? S.evo : {};
      for (const id in R) if (Number.isInteger(R[id])) R[id] += E[id] ? 2 : R[id] >= 4 ? 1 : 0;
      if (Array.isArray(S.wirkungen)) S.wirkungen = S.wirkungen.filter(p => objekt(p) && p.art !== 'strahl' && (p.art !== 'zeiger' || E[p.id]));
      if (objekt(S.regie)) S.regie.i = { 8: 7, 11: 10, 12: 10 }[S.regie.i] || S.regie.i;   // das dritte und vierte Fenster kommen früher als bisher. Fehlt noch eines, geht es im Ablauf ein Stück zurück, damit es kommt
      return s;
    },
    23: s => s,   // Version 24 und 25 gab es nur kurz: Dort zählte uhr und danach schlag, wo ein Zauber in seiner Runde steht. Jetzt gilt wieder folge
    24: s => { const S = s.nacht; if (objekt(S)) { if (Number.isFinite(S.uhr) && objekt(S.folge)) S.folge.sonnenuhr = Math.floor(S.uhr); delete S.uhr; } return s; },
    25: s => {   // Sammel-, Streu- und Zwillingslinse entfallen. In einer laufenden Nacht ist ihr Platz wieder frei
      const S = s.nacht, alt = l => /^(sammel|streu|zwillings)linse/.test(l); if (!objekt(S)) return s; if (objekt(S.schlag)) S.folge = S.schlag; delete S.schlag;
      if (objekt(S.linse)) for (const id in S.linse) if (alt(S.linse[id])) delete S.linse[id];
      if (Array.isArray(S.wahl) && S.wahl.some(alt)) { S.wahl = S.wahl.filter(k => !alt(k)); if (!S.wahl.length) S.wahl = ['*gold']; }
      return s;
    },
    26: s => s,   // neu ist nur, dass sich Gegner die Siegel der Siegellinse merken (siegel). Fehlt es, tragen sie keine
    27: s => {   // Die Ruhelinse entfällt, in einer laufenden Nacht ist ihr Platz wieder frei. Aus der Wagnislinse wird die Vergeltungslinse. Funken und Vergeltung zählt ladung
      const S = s.nacht, neu = l => typeof l === 'string' ? l.replace(/^wagnislinse/, 'vergeltungslinse') : l, fort = l => /^ruhelinse/.test(l); if (!objekt(S)) return s; delete S.nach; S.ladung = {};
      if (objekt(S.linse)) for (const id in S.linse) if (fort(S.linse[id])) delete S.linse[id]; else S.linse[id] = neu(S.linse[id]);
      if (Array.isArray(S.wahl)) { const war = S.wahl.length; S.wahl = S.wahl.filter(k => !fort(k)).map(neu); if (war && !S.wahl.length) S.wahl = ['*gold']; }
      if (Array.isArray(S.wirkungen)) S.wirkungen = S.wirkungen.filter(p => !objekt(p) || p.art !== 'ruhe');
      return s;
    },
    28: s => { if (objekt(s.nacht)) s.nacht.violett = 0; return s; },   // Im Prisma springt jeder dritte violette Treffer über, vorher war es Zufall. violett zählt sie
    29: s => {   // Glut wandert nicht mehr nach einer Weile. Die Größe eines roten Steins misst sich am Bedarf des Aufstiegs bei seiner Entstehung (bezug)
      const S = s.nacht; if (!objekt(S) || !Array.isArray(S.funde)) return s; const { GLUT, bedarf } = G.Funde;
      for (const f of S.funde) if (objekt(f) && f.art === 'glut') { delete f.seit; delete f.hin; if (f.rot) { f.bezug = Math.max(GLUT.mindest, bedarf(S.stufe)); f.groesse = f.n >= f.bezug ? 3 : f.n >= f.bezug / 2 ? 2 : 1; } }
      return s;
    },
    30: s => {   // Es ruht nur noch ein roter Stein. Der jüngste nimmt die anderen auf, und was auf einen Platz wartete (ueber), liegt wieder als Glut am Boden
      if (objekt(s.profil)) delete s.profil.steinhinweis; const S = s.nacht; if (!objekt(S)) return s; const U = S.ueber; delete S.ueber; delete S.heim; if (!Array.isArray(S.funde)) return s;
      const ruht = S.funde.filter(f => objekt(f) && f.rot && !f.zu), z = ruht.pop();
      if (ruht.length) { for (const f of ruht) z.n += f.n; z.groesse = z.n >= z.bezug ? 3 : z.n >= z.bezug / 2 ? 2 : 1; S.funde = S.funde.filter(f => !ruht.includes(f)); }
      if (objekt(U) && U.n > 0) S.funde.push({ art: 'glut', x: U.x, y: U.y, ax: U.x, ay: U.y, zu: 0, n: U.n });
      return s;
    },
    31: s => s,   // neu ist nur, wie lange ein roter Stein schon nicht im Bild ist (fort). Fehlt es, zählt er von vorn
    32: s => {   // Der Feuersturm zieht auf einer Spirale um die Stelle, an der er entstand (mx, my). Wirbel von früher kennen sie nicht, sie leben nur drei Sekunden und verschwinden
      const S = s.nacht; if (objekt(S) && Array.isArray(S.wirkungen)) S.wirkungen = S.wirkungen.filter(p => !objekt(p) || p.art !== 'wirbel'); return s;
    },
    33: s => s,   // neu sind elf Linsen und was sie im Feld lassen, die Schalter zum Testen und der Goldwert geschenkter Talente (geschenkt). Fehlt es, gilt der Vorgabewert
    34: s => s,   // neu ist nur der Schalter „Linsen frei wählen“ (linsenwahl)
    35: s => {   // Die Zeitlinse entfällt, in einer laufenden Nacht ist ihr Platz wieder frei
      const S = s.nacht, fort = l => /^zeitlinse/.test(l); if (!objekt(S)) return s;
      if (objekt(S.linse)) for (const id in S.linse) if (fort(S.linse[id])) delete S.linse[id];
      if (Array.isArray(S.wahl) && S.wahl.some(fort)) { S.wahl = S.wahl.filter(k => !fort(k)); if (!S.wahl.length) S.wahl = ['*gold']; }
      if (Array.isArray(S.wirkungen)) S.wirkungen = S.wirkungen.filter(p => !objekt(p) || p.art !== 'blase');
      return s;
    },
    36: s => {   // Aus Katalyselinse und Essenzlinse wird die Vielfaltlinse. Farben gibt es nicht mehr
      const S = s.nacht, neu = l => typeof l === 'string' ? l.replace(/^(katalyse|essenz)linse/, 'vielfaltlinse') : l; if (!objekt(S)) return s;
      if (objekt(S.linse)) for (const id in S.linse) S.linse[id] = neu(S.linse[id]);
      if (Array.isArray(S.wahl)) S.wahl = [...new Set(S.wahl.map(neu))];
      if (Array.isArray(S.gegner)) for (const e of S.gegner) if (objekt(e)) delete e.farben;
      return s;
    }
  };

  // evolutionen, linsenwahl und gratis gibt es nur, solange das Spiel entwickelt wird (vom Nutzer): alle Evolutionen zeigen, in Truhen Linse und Zauber selbst wählen, Talente umsonst
  const optionen = () => ({ ton: true, zahlen: true, akku: false, evolutionen: false, linsenwahl: false, gratis: false });
  const neu = seed => ({ version: VERSION, profil: Heldin.neu(seed), nacht: null, optionen: optionen(), regler: {} });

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
    const talente = objekt(roh.talente) ? roh.talente : {}, entdeckt = objekt(roh.entdeckt) ? roh.entdeckt : {}, b = objekt(roh.bilanz) ? roh.bilanz : {};
    for (const id of Talente.LISTE) { const r = Math.floor(zahl(talente[id], 0, 0, Talente.TALENTE[id].preise.length)); if (r) P.talente[id] = r; }
    P.geschenkt = Math.floor(zahl(roh.geschenkt, 0));
    for (const e of Zauber.EVOLISTE) if (entdeckt[e] === true) P.entdeckt[e] = true;
    P.beginn = kennt(Zauber.ZAUBER, roh.beginn) ? roh.beginn : '';
    for (const k in P.bilanz) P.bilanz[k] = Math.floor(zahl(b[k], 0));
    return P;
  }

  // Prüft eine laufende Nacht auf Vollständigkeit. Im Zweifel wird nur sie verworfen.
  function nachtPruefen(S) {
    const N = G.Nacht, { ZAUBER, EVOLUTIONEN } = Zauber, evo = e => kennt(EVOLUTIONEN, e), alle = (o, fn) => Object.entries(o).every(([k, x]) => fn(k, x)), wach = id => kennt(S.raenge, id);
    if (!objekt(S) || S.v !== NACHTVERSION) return null;
    for (const k of ['zufall', 'nr', 'zeit', 'grad', 'x', 'y', 'leben', 'schon', 'lang', 'panzer', 'stufe', 'erf', 'offen', 'truhen', 'mischen', 'endgegner', 'besiegt', 'anfuehrer', 'waechter', 'steine', 'gold']) if (!Number.isFinite(S[k])) return null;
    // Unsinnig große Zähler ließen das Spiel endlos nachrechnen
    if (Math.abs(S.erf) > 1e6 || S.stufe < 1 || S.stufe > 1000 || S.offen < 0 || S.offen > 100 || S.truhen < 0 || S.truhen > 100 || S.zeit < 0 || S.zeit > N.SCHRITTE * 86400) return null;
    if (!Heldin.GRADE[S.grad] || !['lauf', 'karten', 'ende'].includes(S.phase)) return null;
    for (const k of ['raenge', 'evo', 'linse', 'takt', 'folge', 'ladung', 'seelen', 'segen', 'regie', 'schadenNach', 'erlitten']) if (!objekt(S[k])) return null;
    // Zauber: höchstens so viele wach, wie Platz ist. Stufe, Evolution und Linse müssen zu ihnen passen
    const n = Object.keys(S.raenge).length;
    if (n < 1 || n > Zauber.PLAETZE.hoechst || !alle(S.raenge, (id, r) => kennt(ZAUBER, id) && Number.isInteger(r) && r >= (S.evo[id] ? Zauber.REIF + 1 : 1) && r <= Zauber.grenze(S.evo[id]))) return null;
    if (!alle(S.evo, (id, e) => wach(id) && evo(e) && EVOLUTIONEN[e].von === id) || !alle(S.linse, (id, l) => wach(id) && kennt(Linsen.LINSEN, l))) return null;
    if (!Number.isInteger(S.violett) || S.violett < 0 || S.violett > 1e6) return null;
    const takte = Object.keys(ZAUBER).flatMap(id => [id, 'linse:' + id]).concat('panzer');
    if (!alle(S.takt, (id, t) => takte.includes(id) && Number.isFinite(t)) || !['seelen', 'folge', 'ladung'].every(k => alle(S[k], (id, n) => kennt(ZAUBER, id) && Number.isInteger(n) && Math.abs(n) < 1e6))) return null;
    // Was im Feld ist
    for (const k of ['gegner', 'feind', 'funde', 'orte', 'wirkungen', 'entdeckt']) if (!Array.isArray(S[k])) return null;
    // Riesige Orte oder Umkreise ließen die Suche nach Nachbarn nie enden
    const klein = n => !(Math.abs(n) > 1e7), gross = r => r === undefined || (Number.isFinite(r) && r >= 0 && r < 2000);
    if (!klein(S.x) || !klein(S.y)) return null;
    for (const k of ['gegner', 'feind', 'funde', 'orte', 'wirkungen']) if (S[k].length > 2000 || !S[k].every(e => objekt(e) && Number.isFinite(e.x) && Number.isFinite(e.y) && gross(e.r) && Object.values(e).every(n => typeof n !== 'number' || klein(n)))) return null;
    if (!S.gegner.every(e => kennt(N.ARTEN, e.art) && ['leben', 'voll', 'r', 'v', 's', 'starr', 'lang', 'weihe', 'brand'].every(k => Number.isFinite(e[k])))) return null;
    if (!S.gegner.every(e => e.siegel === undefined || (objekt(e.siegel) && alle(e.siegel, (id, a) => wach(id) && Array.isArray(a) && a.length === 2 && Number.isInteger(a[0]) && a[0] > 0 && a[0] < Linsen.SIEGEL && Number.isFinite(a[1]) && a[1] >= 0 && klein(a[1]))))) return null;   // je Zauber: Anzahl und Schaden
    // Elementlinse und Vielfaltlinse, je Element: bis zu welchem Zeitschritt. faden: Nummer des Bunds der Fadenlinse
    if (!S.gegner.every(e => ['anfaellig', 'vielfalt'].every(k => e[k] === undefined || (objekt(e[k]) && alle(e[k], (f, n) => kennt(Zauber.ELEMENTE, f) && Number.isFinite(n) && klein(n)))) && (e.faden === undefined || Number.isInteger(e.faden)))) return null;
    if (!S.wirkungen.every(p => kennt(G.Wirken.LAUF, p.art) && wach(p.id) && ['rest', 't', 'warte'].every(k => Number.isFinite(p[k])) && (p.bis === undefined || (objekt(p.bis) && alle(p.bis, (_, n) => Number.isFinite(n)))) && (!['murmel', 'licht'].includes(p.art) || (Array.isArray(p.traf) && ['vx', 'vy', 'n', 'r'].every(k => Number.isFinite(p[k])))) && (p.art !== 'schatten' || kennt(N.ARTEN, p.bild)))) return null;
    if (!S.feind.every(p => N.quelleLesen(p.von) && Number.isFinite(p.s)) || (S.letzter !== '' && !N.quelleLesen(S.letzter))) return null;
    if (!S.funde.every(f => N.FUNDARTEN.includes(f.art) && Number.isFinite(f.n) && (f.art !== 'seele' || kennt(ZAUBER, f.von)) && (f.rot === undefined || (f.rot === true && f.art === 'glut' && [1, 2, 3].includes(f.groesse) && Number.isFinite(f.bezug) && f.bezug > 0)))) return null;
    if (!S.orte.every(o => o.art === 'truhe' || (o.art === 'schrein' && kennt(N.SEGEN, o.segen)) || (o.art === 'fenster' && kennt(Zauber.ELEMENTE, o.element) && (o.birgt === '' || o.birgt === 'truhe' || evo(o.birgt)) && ['nr', 'waechter'].every(k => Number.isFinite(o[k]))))) return null;
    if (!S.entdeckt.every(evo) || !alle(S.segen, (id, t) => kennt(N.SEGEN, id) && Number.isFinite(t))) return null;
    if (!['naechste', 'i', 'schrein', 'fenster'].every(k => Number.isFinite(S.regie[k]) && Math.abs(S.regie[k]) < 1e5)) return null;
    const ring = S.regie.ring; if (ring !== undefined && !(objekt(ring) && ['x', 'y', 'r'].every(k => Number.isFinite(ring[k]) && klein(ring[k])))) return null;
    if (!S.gegner.every(e => e.ring === undefined || Number.isFinite(e.ring))) return null;
    if (!alle(S.erlitten, (q, l) => N.quelleLesen(q) && objekt(l) && ['n', 'summe', 'max'].every(k => Number.isFinite(l[k])))) return null;
    // Die Auswahl muss noch wählbar sein
    if (S.phase === 'karten' && !(Array.isArray(S.wahl) && S.wahl.length && N.AUS.includes(S.aus) && S.wahl.every(id => N.karteLesen(id)) && (S.aus !== 'fenster' || N.amFenster(S)))) return null;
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
      stand.profil = profilPruefen(roh.profil, seed); stand.regler = G.Regler.pruefen(roh.regler);
      let meldung = '';
      try { stand.nacht = nachtPruefen(roh.nacht); if (stand.nacht) { stand.nacht.W = null; G.Nacht.werteNeu(stand); } } catch (e) { stand.nacht = null; }
      if (roh.nacht && !stand.nacht) meldung = 'nacht';
      if (von < UMBAU) meldung = 'umbau';
      return { stand, meldung, von };
    } catch (e) { return { stand: neu(seed), meldung: 'defekt' }; }
  }

  G.Stand = { VERSION, NACHTVERSION, NEUANFANG, UMWANDELN, neu, schreiben, lesen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
