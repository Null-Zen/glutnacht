// Spielstand: ein JSON-Objekt { version, profil, nacht, optionen, regler, beiseite }. Lesen, prüfen, umwandeln.
// beiseite: das andere Profil. Mit „Alles offen“ spielt man zum Testen auf einem eigenen, damit der echte Fortschritt unberührt bleibt, siehe tauschen
(function (G) {
  'use strict';
  const VERSION = 46;        // erhöhen, wenn sich das Format ändert, und unten umwandeln
  const NACHTVERSION = 7;    // erhöhen, wenn laufende Nächte nicht mehr passen: nur die Nacht wird verworfen
  const NEUANFANG = 12;      // Stände aus älteren Versionen beginnen von vorn, nur ihre Einstellungen bleiben
  const UMBAU = 38;          // seitdem gibt es das große Fenster. Wer von davor kommt, erfährt es einmal
  const { Heldin, Zauber, Linsen, Talente, Fortschritt, Regie } = G;

  // UMWANDELN[n] macht aus Version n die Version n + 1. Fehlt eine, hat sich nur etwas geändert, wofür profilPruefen einen Vorgabewert kennt.
  // Eine angefangene Nacht aus einer älteren NACHTVERSION geht nie weiter, darum kümmern sich die Schritte bis dahin nur um das Profil
  const UMWANDELN = {
    16: s => {   // Aus sechs Zaubern mit je zwei Wegen wurden zwölf mit je zwei Evolutionen. Die meisten Wege sind jetzt selbst Zauber, die übrigen bleiben entdeckt
      const P = objekt(s.profil) ? s.profil : {}, wege = objekt(P.wege) ? P.wege : {}; P.entdeckt = {}; delete P.wege;
      for (const [alt, evo] of [['sternenfall', 'sternenfall'], ['donnerkeil', 'donnerkeil'], ['scherbenfrost', 'scherbenfrost'], ['gnadenquell', 'gral'], ['klingenkranz', 'klingenmuehle']]) if (wege[alt] === true) P.entdeckt[evo] = true;
      return s;
    },
    18: s => {   // Die Lichtzauber sind neu geordnet: Man beginnt mit der Sonnenuhr, das Prisma ist ihre Evolution, der Regenbogen entfällt
      const P = objekt(s.profil) ? s.profil : {}, E = objekt(P.entdeckt) ? P.entdeckt : {}; if (E.regenbogen === true) E.prisma = true; delete E.regenbogen; if (P.beginn === 'prisma') P.beginn = 'sonnenuhr'; return s;
    },
    19: s => { const E = objekt(s.profil) && objekt(s.profil.entdeckt) ? s.profil.entdeckt : {}; if (E.gletscher === true) E.tsunami = true; delete E.gletscher; return s; },   // Der Gletscher heißt Tsunami, denn Eis und Wasser sind klar getrennt
    37: s => {   // Level 1 ist neu: Zauber, Linsen und Talente schaltet man am großen Fenster frei. Der alte Stand kannte das nicht, er liegt jetzt unter „Alles offen“ bereit
      if (objekt(s.profil)) { s.profil.alles = true; s.beiseite = s.profil; } s.profil = null; s.nacht = null; return s;
    },
    38: s => {   // Das große Fenster verlangt jetzt Taten statt Scherben. Was frei war, bleibt frei, und was die Bilanz schon zählt, gilt für die Taten
      const ALT = [[['frostwelle', 1], ['kettenblitz', 2], ['mondsichel', 3], ['strudellinse', 4], ['weihwasser', 5]], [['tempo', 2], ['siegellinse', 3], ['regen', 4], ['zaubertempo', 5], ['risslinse', 6]]];
      for (const P of [s.profil, s.beiseite]) if (objekt(P)) {
        const da = objekt(P.scherben) && Array.isArray(P.scherben.da) ? P.scherben.da : [0, 0], b = objekt(P.bilanz) ? P.bilanz : {}, t = P.taten = { frostwelle: b.laengste, tempo: b.laengste, kettenblitz: b.besiegt, weihwasser: objekt(P.entdeckt) ? Object.keys(P.entdeckt).length : 0 };
        ALT.forEach((bahn, i) => { let rest = da[i]; for (const [id, n] of bahn) { if (rest >= n) t[id] = Fortschritt.TATEN[id].ziel; rest -= n; } }); delete P.scherben;
      }
      return s;
    },
    41: s => {   // Talente haben jetzt Werte, Ränge und Preise wie im Grundspiel von Vampire Survivors. Alle sind zurückgesetzt, das bezahlte Gold ist zum alten Preis wieder da
      const PREISE = [50, 110, 230, 450, 900], EIGENE = { wiederkehr: [800, 2400], geschosse: [3000], weihrauch: PREISE.slice(0, 3), fluch: [500, 1000] }; let weg = false;
      for (const P of [s.profil, s.beiseite]) if (objekt(P) && objekt(P.talente)) {
        const wert = Talente.LISTE.reduce((g, id) => g + (EIGENE[id] || PREISE).slice(0, zahl(P.talente[id], 0)).reduce((a, b) => a + b, 0), 0); weg = weg || (P === s.profil && wert > 0);
        P.gold = zahl(P.gold, 0) + Math.max(0, wert - zahl(P.geschenkt, 0)); P.talente = {}; P.geschenkt = 0;
      }
      s.talenteNeu = weg; if (objekt(s.nacht) && objekt(s.nacht.schadenNach)) delete s.nacht.schadenNach.vergeltung;   // die Dornen der Dornenhaut gibt es nicht mehr
      return s;
    },
    42: s => {   // Sechs Taten verlangen mehr oder etwas anderes. Was frei war, bleibt frei, auch was in der angefangenen Nacht schon gelungen ist
      const ALT = { tempo: 300, kettenblitz: 3000, siegellinse: 3, strudellinse: 150, weihwasser: 6, zaubertempo: 3 }, gelang = objekt(s.nacht) && objekt(s.nacht.tat) && Array.isArray(s.nacht.tat.getan) ? s.nacht.tat.getan : [];
      for (const P of [s.profil, s.beiseite]) if (objekt(P) && objekt(P.taten)) for (const id in ALT) { const da = zahl(P.taten[id], 0) >= ALT[id] || (P === s.profil && gelang.includes(id)); if (da) P.taten[id] = Fortschritt.TATEN[id].ziel; else if (id === 'zaubertempo') P.taten[id] = 0; }
      return s;
    },
    43: s => {   // Level 2 und 3 haben eigene Regeln für Anführer und einen eigenen Ablauf. Die angefangene Nacht geht weiter, regie.i zählt darum neu, was in diesem Level schon geschehen ist
      const S = s.nacht; if (!objekt(S)) return s;
      Object.assign(S, { bewacht: [], rufe: 0, rufpause: 0 }); if (!objekt(S.regie)) return s;
      S.regie.schlaf = Regie.SCHLAF.staerken.map(() => 0); if (S.grad > 0 && Regie.REGIE[S.grad]) S.regie.i = Regie.REGIE[S.grad].filter(r => r[0] <= Regie.minute(S)).length; return s;
    },
    45: s => {   // In Level 1 kommen drei Einkreisungen dazu. Die angefangene Nacht geht weiter, was vor ihrer Minute liegt, gilt als geschehen
      const S = s.nacht; if (objekt(S) && objekt(S.regie) && !S.grad) S.regie.i = Regie.REGIE[0].filter(r => r[0] <= Regie.minute(S)).length; return s;
    }
  };

  // evolutionen, linsenwahl und gratis gibt es nur, solange das Spiel entwickelt wird, und nur mit „Alles offen“ (vom Nutzer): alle Evolutionen zeigen, in Truhen Linse und Zauber selbst wählen, Talente umsonst
  const optionen = () => ({ ton: true, zahlen: true, akku: false, evolutionen: false, linsenwahl: false, gratis: false });
  const neu = seed => ({ version: VERSION, profil: Heldin.neu(seed), nacht: null, optionen: optionen(), regler: {}, beiseite: null });
  // Wechselt zwischen dem echten Profil und dem zum Testen, in dem alles offen ist. Geht nur zwischen zwei Nächten
  function tauschen(stand) {
    if (stand.nacht) return false;
    const P = stand.profil; stand.profil = stand.beiseite || Heldin.neu(P.zufall + 1, !P.alles); stand.beiseite = P; return true;
  }

  const objekt = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const zahl = (x, sonst, min, max) => Number.isFinite(x) ? Math.min(max == null ? 1e12 : max, Math.max(min == null ? 0 : min, x)) : sonst;
  const kennt = (l, id) => typeof id === 'string' && Object.hasOwn(l, id);
  function profilPruefen(roh, seed) {
    const P = Heldin.neu(seed);
    if (!objekt(roh)) return P;
    P.zufall = Number.isInteger(roh.zufall) ? roh.zufall | 0 : P.zufall; P.alles = roh.alles === true; P.taten = Fortschritt.pruefen(roh.taten);
    P.gold = Math.floor(zahl(roh.gold, 0));
    P.freierGrad = Math.floor(zahl(roh.freierGrad, 0, 0, Heldin.GRADE.length - 1));
    P.grad = Math.floor(zahl(roh.grad, 0, 0, P.alles ? Heldin.GRADE.length - 1 : P.freierGrad));
    const talente = objekt(roh.talente) ? roh.talente : {}, entdeckt = objekt(roh.entdeckt) ? roh.entdeckt : {}, b = objekt(roh.bilanz) ? roh.bilanz : {};
    for (const id of Talente.LISTE) { const r = Math.floor(zahl(talente[id], 0, 0, Talente.TALENTE[id].preise.length)); if (r) P.talente[id] = r; }
    P.geschenkt = Math.floor(zahl(roh.geschenkt, 0));
    for (const e of Zauber.EVOLISTE) if (entdeckt[e] === true) P.entdeckt[e] = true;
    for (const k in P.bilanz) P.bilanz[k] = Math.floor(zahl(b[k], 0));
    P.beginn = Fortschritt.beginn(P).includes(roh.beginn) ? roh.beginn : ''; const erste = objekt(roh.erste) ? roh.erste : {};
    for (const id of Zauber.LISTE) { if (erste[id] === true) P.erste[id] = true; P.weit.forEach((w, g) => { const r = Array.isArray(roh.weit) && objekt(roh.weit[g]) ? Math.floor(zahl(roh.weit[g][id], 0, 0, Fortschritt.SIEG)) : 0; if (r) w[id] = r; }); }
    return P;
  }

  // Prüft eine laufende Nacht auf Vollständigkeit. Im Zweifel wird nur sie verworfen.
  function nachtPruefen(S) {
    const N = G.Nacht, { ZAUBER, EVOLUTIONEN } = Zauber, evo = e => kennt(EVOLUTIONEN, e), alle = (o, fn) => Object.entries(o).every(([k, x]) => fn(k, x)), wach = id => kennt(S.raenge, id);
    if (!objekt(S) || S.v !== NACHTVERSION) return null;
    if (S.beute === undefined) S.beute = 0; if (objekt(S.tat) && S.tat.erste === undefined) S.tat.erste = 0; if (S.hand === undefined) S.hand = [];   // kamen mit Fassung 161, 163 und 164 dazu
    for (const k of ['zufall', 'nr', 'zeit', 'grad', 'x', 'y', 'leben', 'schon', 'lang', 'panzer', 'stufe', 'erf', 'offen', 'truhen', 'beute', 'mischen', 'endgegner', 'besiegt', 'anfuehrer', 'waechter', 'steine', 'gold', 'rufe', 'rufpause']) if (!Number.isFinite(S[k])) return null;
    // Unsinnig große Zähler ließen das Spiel endlos nachrechnen
    if (Math.abs(S.erf) > 1e6 || S.stufe < 1 || S.stufe > 1000 || S.offen < 0 || S.offen > 100 || S.truhen < 0 || S.truhen > 100 || S.beute < 0 || S.beute > 100 || !Number.isInteger(S.rufe) || S.rufe < 0 || S.rufe > 1000 || S.rufpause < 0 || S.rufpause > 100 || S.zeit < 0 || S.zeit > N.SCHRITTE * 86400) return null;
    if (!Heldin.GRADE[S.grad] || !['lauf', 'karten', 'ende'].includes(S.phase)) return null;
    for (const k of ['raenge', 'evo', 'linse', 'takt', 'folge', 'stelle', 'ladung', 'seelen', 'segen', 'regie', 'schadenNach', 'erlitten', 'tat']) if (!objekt(S[k])) return null;
    // Zauber: höchstens so viele wach, wie Platz ist. Stufe, Evolution und Linse müssen zu ihnen passen
    const n = Object.keys(S.raenge).length;
    if (n < 1 || n > Heldin.GRADE[S.grad].plaetze || !alle(S.raenge, (id, r) => kennt(ZAUBER, id) && Number.isInteger(r) && (S.evo[id] ? r === Zauber.HOECHSTRANG : r >= 1 && r <= Zauber.REIF))) return null;
    if (!alle(S.evo, (id, e) => wach(id) && evo(e) && EVOLUTIONEN[e].von === id) || !alle(S.linse, (id, l) => wach(id) && kennt(Linsen.LINSEN, l))) return null;
    if (!Array.isArray(S.hand) || new Set(S.hand.map(e => evo(e) && EVOLUTIONEN[e].von)).size !== S.hand.length || !S.hand.every(e => evo(e) && S.raenge[EVOLUTIONEN[e].von] === Zauber.REIF)) return null;   // je Zauber höchstens eine Evolution in der Hand
    // Linsen aus Truhen schlafender Anführer: höchstens so viele, wie Truhen ausstehen
    const bewacht = l => Array.isArray(l) && l.every(x => kennt(Linsen.LINSEN, x)), stark = n => Number.isInteger(n) && n >= 0 && n < N.SCHLAF.staerken.length; if (!bewacht(S.bewacht) || S.bewacht.length > S.truhen) return null;
    delete S.glueht;   // von Fassung 145 bis 159 glühte ein Zauber bis zu einem späteren Aufstieg nach, solche Nächte gehen ohne weiter
    if (!alle(S.stelle, (id, n) => kennt(ZAUBER, id) && Number.isFinite(n) && n >= 0 && n < 360)) return null;
    if (!(Number.isInteger(S.violett) && S.violett >= 0 && S.violett <= 1e6)) return null;
    const t = S.tat; if (!['geheilt', 'heil', 'ruhe', 'viele', 'erste'].every(k => Number.isFinite(t[k]) && t[k] >= 0 && t[k] < 1e9) || !Array.isArray(t.schub) || !t.schub.length || t.schub.length > Fortschritt.SCHUB + 1 || !t.schub.every(n => Number.isInteger(n)) || !Array.isArray(t.getan) || !t.getan.every(id => kennt(Fortschritt.TATEN, id))) return null;
    const takte = Object.keys(ZAUBER).flatMap(id => [id, 'linse:' + id]).concat('panzer');
    if (!alle(S.takt, (id, t) => takte.includes(id) && Number.isFinite(t)) || !['seelen', 'folge', 'ladung'].every(k => alle(S[k], (id, n) => kennt(ZAUBER, id) && Number.isInteger(n) && Math.abs(n) < 1e6))) return null;
    // Was im Feld ist
    for (const k of ['gegner', 'feind', 'funde', 'orte', 'wirkungen', 'entdeckt']) if (!Array.isArray(S[k])) return null;
    S.wirkungen = S.wirkungen.filter(p => !(objekt(p) && p.art === 'scherbe'));   // flogen bis Fassung 131 beim alten Scherbenfrost, die Nacht geht ohne sie weiter
    // Riesige Orte oder Umkreise ließen die Suche nach Nachbarn nie enden
    const klein = n => !(Math.abs(n) > 1e7), gross = r => r === undefined || (Number.isFinite(r) && r >= 0 && r < 2000);
    if (!klein(S.x) || !klein(S.y)) return null;
    for (const k of ['gegner', 'feind', 'funde', 'orte', 'wirkungen']) if (S[k].length > 2000 || !S[k].every(e => objekt(e) && Number.isFinite(e.x) && Number.isFinite(e.y) && gross(e.r) && Object.values(e).every(n => typeof n !== 'number' || klein(n)))) return null;
    if (!S.gegner.every(e => kennt(N.ARTEN, e.art) && ['leben', 'voll', 'r', 'v', 's', 'starr', 'lang', 'weihe', 'brand'].every(k => Number.isFinite(e[k])))) return null;
    if (!S.gegner.every(e => e.siegel === undefined || (objekt(e.siegel) && alle(e.siegel, (id, a) => wach(id) && Array.isArray(a) && a.length === 2 && Number.isInteger(a[0]) && a[0] > 0 && a[0] < Linsen.SIEGEL && Number.isFinite(a[1]) && a[1] >= 0 && klein(a[1]))))) return null;   // je Zauber: Anzahl und Schaden
    // Elementlinse und Vielfaltlinse, je Element: bis zu welchem Zeitschritt. faden: Nummer des Bunds der Fadenlinse
    if (!S.gegner.every(e => ['anfaellig', 'vielfalt'].every(k => e[k] === undefined || (objekt(e[k]) && alle(e[k], (f, n) => kennt(Zauber.ELEMENTE, f) && Number.isFinite(n) && klein(n)))) && (e.faden === undefined || Number.isInteger(e.faden)))) return null;
    if (!S.wirkungen.every(p => kennt(G.Wirken.LAUF, p.art) && wach(p.id) && ['rest', 't', 'warte'].every(k => Number.isFinite(p[k])) && (p.bis === undefined || (objekt(p.bis) && alle(p.bis, (_, n) => Number.isFinite(n)))) && (!['murmel', 'licht'].includes(p.art) || (Array.isArray(p.traf) && ['vx', 'vy', 'n', 'r'].every(k => Number.isFinite(p[k])))) && (p.art !== 'schatten' || kennt(N.ARTEN, p.bild)) && (p.art !== 'kettenfrost' || (['r', 'sprung', 'uhr', 'seit'].every(k => Number.isFinite(p[k])) && ['eis', 'alt'].every(k => Array.isArray(p[k]) && p[k].length <= 2000 && p[k].every(h => Array.isArray(h) && h.length === 5 && h.every(n => Number.isFinite(n) && klein(n)))))))) return null;
    if (!S.feind.every(p => N.quelleLesen(p.von) && Number.isFinite(p.s)) || (S.letzter !== '' && !N.quelleLesen(S.letzter))) return null;
    if (!S.funde.every(f => N.FUNDARTEN.includes(f.art) && Number.isFinite(f.n) && (f.art !== 'seele' || kennt(ZAUBER, f.von)) && (f.rot === undefined || (f.rot === true && f.art === 'glut' && [1, 2, 3].includes(f.groesse) && Number.isFinite(f.bezug) && f.bezug > 0)))) return null;
    if (!S.gegner.every(e => (e.linsen === undefined || bewacht(e.linsen)) && (e.stark === undefined || stark(e.stark)))) return null;
    if (!S.orte.every(o => (o.art === 'truhe' && (o.linsen === undefined || bewacht(o.linsen))) || (o.art === 'schlaf' && stark(o.stark) && N.FUEHREN.includes(o.wer) && N.EIGENART.includes(o.eigenart) && bewacht(o.linsen) && o.linsen.length) || (o.art === 'schrein' && kennt(N.SEGEN, o.segen)) || (o.art === 'fenster' && kennt(Zauber.ELEMENTE, o.element) && (o.birgt === '' || evo(o.birgt)) && ['nr', 'waechter'].every(k => Number.isFinite(o[k]))))) return null;
    if (!S.entdeckt.every(evo) || !alle(S.segen, (id, t) => kennt(N.SEGEN, id) && Number.isFinite(t))) return null;
    if (!['naechste', 'i', 'phase', 'schrein', 'fenster'].every(k => Number.isFinite(S.regie[k]) && Math.abs(S.regie[k]) < 1e5) || !(Number.isInteger(S.regie.phase) && S.regie.phase >= 0 && S.regie.phase <= N.PHASEN.length) || !(Array.isArray(S.regie.schlaf) && S.regie.schlaf.length === N.SCHLAF.staerken.length && S.regie.schlaf.every(n => Number.isInteger(n) && n >= 0))) return null;
    if (!S.gegner.every(e => e.art !== 'sarg' || (Number.isFinite(e.rest) && Number.isFinite(e.t)))) return null;
    const wache = S.regie.wache; if (wache !== undefined && !(Number.isFinite(wache) && wache >= 0 && wache <= S.zeit)) return null;
    const ring = S.regie.ring; if (ring !== undefined && !(objekt(ring) && ['x', 'y', 'r'].every(k => Number.isFinite(ring[k]) && klein(ring[k])) && (ring.wand === undefined || ring.wand === 1))) return null;
    if (!S.gegner.every(e => ['ring', 'zug'].every(k => e[k] === undefined || Number.isFinite(e[k])))) return null;
    const zug = S.regie.schwarm; if (zug !== undefined && !(objekt(zug) && N.ZUG.schwarm[zug.nr] && ['rest', 'warte'].every(k => Number.isInteger(zug[k]) && zug[k] >= 0 && zug[k] < 1e4))) return null;   // Wolken, die noch ausstehen
    if (!alle(S.erlitten, (q, l) => N.quelleLesen(q) && objekt(l) && ['n', 'summe', 'max'].every(k => Number.isFinite(l[k])))) return null;
    // Die Auswahl muss noch wählbar sein
    if (S.phase === 'karten' && !(Array.isArray(S.wahl) && S.wahl.length && N.AUS.includes(S.aus) && S.wahl.every(id => N.karteLesen(id)) && (S.aus !== 'fenster' || (N.amFenster(S) && N.reif(S).length)))) return null;
    if (S.phase === 'ende' && !(objekt(S.ergebnis) && Array.isArray(S.ergebnis.frei) && S.ergebnis.frei.every(id => kennt(Fortschritt.TATEN, id)) && objekt(S.ergebnis.vorher))) return null;
    return S;
  }

  function schreiben(stand) {
    if (stand.nacht) stand.nacht.v = NACHTVERSION;
    // Die berechneten Werte W entstehen beim Laden neu
    return JSON.stringify(stand, function (k, v) { return k === 'W' ? undefined : v; });
  }
  // Liefert immer einen spielbaren Stand. meldung: '' | 'neu' | 'defekt' | 'zukunft' | 'nacht' | 'neuanfang' | 'umbau' | 'talenteNeu'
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
      while (roh.version < VERSION) { const n = roh.version; if (UMWANDELN[n]) roh = UMWANDELN[n](roh); roh.version = n + 1; }
      stand.profil = profilPruefen(roh.profil, seed); if (objekt(roh.beiseite)) { stand.beiseite = profilPruefen(roh.beiseite, seed); if (stand.beiseite.alles === stand.profil.alles) stand.beiseite = null; } stand.regler = G.Regler.pruefen(roh.regler);
      let meldung = roh.talenteNeu ? 'talenteNeu' : '';
      try { stand.nacht = nachtPruefen(roh.nacht); if (stand.nacht) { stand.nacht.W = null; G.Nacht.werteNeu(stand); } } catch (e) { stand.nacht = null; }
      if (roh.nacht && !stand.nacht) meldung = 'nacht';
      if (von < UMBAU) meldung = 'umbau';
      return { stand, meldung, von };
    } catch (e) { return { stand: neu(seed), meldung: 'defekt' }; }
  }

  G.Stand = { VERSION, NACHTVERSION, NEUANFANG, UMWANDELN, neu, tauschen, schreiben, lesen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
