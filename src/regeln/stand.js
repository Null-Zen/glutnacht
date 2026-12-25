// Spielstand: ein JSON-Objekt { version, profil, nacht, optionen }. Lesen, prüfen, umwandeln.
(function (G) {
  'use strict';
  const VERSION = 2;        // erhöhen, wenn sich das Format ändert, und unten umwandeln
  const NACHTVERSION = 1;   // erhöhen, wenn laufende Nächte nicht mehr passen: nur die Nacht wird verworfen
  const { Heldin, Beute, Zauber } = G;

  // UMWANDELN[n] macht aus Version n die Version n + 1
  const UMWANDELN = {
    // Version 2: Die Gegner heißen im Code anders
    1(roh) {
      const neu = { moorling: 'daemon', falter: 'fledermaus', wicht: 'gargoyle', spucker: 'succubus', hund: 'vampir', koenig: 'engel' }, S = roh.nacht;
      if (S && Array.isArray(S.gegner)) for (const e of S.gegner) if (e && Object.hasOwn(neu, e.art)) e.art = neu[e.art];
      if (S && typeof S === 'object' && 'koenig' in S) { S.endgegner = S.koenig; delete S.koenig; }
      roh.version = 2;
      return roh;
    }
  };

  const optionen = () => ({ ton: true, zahlen: true, verwerten: 0 });
  const neu = seed => ({ version: VERSION, profil: Heldin.neu(seed), nacht: null, optionen: optionen() });

  const zahl = (x, sonst, min, max) => Number.isFinite(x) ? Math.min(max == null ? 1e12 : max, Math.max(min == null ? 0 : min, x)) : sonst;
  function profilPruefen(roh, seed) {
    const P = Heldin.neu(seed);
    if (!roh || typeof roh !== 'object') return P;
    P.zufall = Number.isInteger(roh.zufall) ? roh.zufall | 0 : P.zufall;
    P.stufe = Math.floor(zahl(roh.stufe, 1, 1, Heldin.HOECHSTSTUFE));
    P.erfahrung = Math.floor(zahl(roh.erfahrung, 0)); P.gold = Math.floor(zahl(roh.gold, 0));
    P.freierGrad = Math.floor(zahl(roh.freierGrad, 0, 0, Heldin.GRADE.length - 1));
    P.grad = Math.floor(zahl(roh.grad, 0, 0, P.freierGrad));
    // Ränge nur übernehmen, wenn sie zum Baum passen; der Rest wird wieder zu Punkten
    const soll = P.stufe;
    let vergeben = 0;
    const raenge = roh.raenge && typeof roh.raenge === 'object' ? roh.raenge : {};
    for (const id of Zauber.LISTE) {
      const r = Math.floor(zahl(raenge[id], 0, 0, Zauber.HOECHSTRANG));
      if (r > 0 && vergeben + r <= soll && Zauber.ZAUBER[id].braucht.every(b => P.raenge[b])) { P.raenge[id] = r; vergeben += r; }
    }
    P.punkte = soll - vergeben;
    P.rucksack = (Array.isArray(roh.rucksack) ? roh.rucksack : []).filter(Beute.gueltig).slice(0, Heldin.RUCKSACK);
    const an = roh.angelegt && typeof roh.angelegt === 'object' ? roh.angelegt : {};
    for (const p in Beute.PLAETZE) if (Beute.gueltig(an[p]) && Beute.BASEN[an[p].basis].art === Beute.PLAETZE[p].art) P.angelegt[p] = an[p];
    let hoechste = 0;
    for (const d of P.rucksack.concat(Object.values(P.angelegt))) hoechste = Math.max(hoechste, d.nr);
    P.naechste = Math.max(hoechste + 1, Math.floor(zahl(roh.naechste, 1, 1)));
    const b = roh.bilanz || {};
    for (const k in P.bilanz) P.bilanz[k] = Math.floor(zahl(b[k], 0));
    for (const id in Beute.EINZEL) if (roh.gesehen && roh.gesehen[id]) P.gesehen[id] = 1;
    return P;
  }
  // Prüft eine laufende Nacht auf Vollständigkeit. Im Zweifel wird nur sie verworfen.
  function nachtPruefen(S) {
    if (!S || typeof S !== 'object' || S.v !== NACHTVERSION) return null;
    const muster = { zufall: 0, nr: 0, zeit: 0, grad: 0, x: 0, y: 0, leben: 0, stufe: 0, erf: 0, offen: 0 };
    for (const k in muster) if (!Number.isFinite(S[k])) return null;
    if (!Heldin.GRADE[S.grad] || !['lauf', 'karten', 'ende'].includes(S.phase)) return null;
    for (const k of ['gegner', 'schuss', 'feind', 'felder', 'funde', 'orte', 'dinge']) if (!Array.isArray(S[k])) return null;
    for (const k of ['gegner', 'schuss', 'feind', 'felder', 'funde', 'orte']) if (!S[k].every(e => e && Number.isFinite(e.x) && Number.isFinite(e.y))) return null;
    if (!S.gegner.every(e => G.Nacht.ARTEN[e.art] && Number.isFinite(e.leben) && Number.isFinite(e.r))) return null;
    if (!S.funde.every(f => f.art !== 'ding' || Beute.gueltig(f.ding))) return null;
    for (const k of ['karten', 'takt', 'segen', 'regie', 'schadenNach']) if (!S[k] || typeof S[k] !== 'object') return null;
    if (!Object.keys(S.karten).every(id => Zauber.ZAUBER[id])) return null;
    if (S.phase === 'karten' && !(Array.isArray(S.wahl) && S.wahl.length && S.wahl.every(id => Zauber.ZAUBER[id] || id[0] === '*'))) return null;
    if (S.phase === 'ende' && !S.ergebnis) return null;
    return S;
  }

  function schreiben(stand) {
    if (stand.nacht) stand.nacht.v = NACHTVERSION;
    // Die berechneten Werte W entstehen beim Laden neu
    return JSON.stringify(stand, function (k, v) { return k === 'W' ? undefined : v; });
  }
  // Liefert immer einen spielbaren Stand. meldung: '' | 'neu' | 'defekt' | 'zukunft' | 'nacht'
  function lesen(text, seed) {
    if (text == null || text === '') return { stand: neu(seed), meldung: 'neu' };
    let roh;
    try { roh = JSON.parse(text); } catch (e) { return { stand: neu(seed), meldung: 'defekt' }; }
    try {
      if (!roh || typeof roh !== 'object' || !Number.isInteger(roh.version) || roh.version < 1) return { stand: neu(seed), meldung: 'defekt' };
      if (roh.version > VERSION) return { stand: neu(seed), meldung: 'zukunft' };
      while (roh.version < VERSION) { roh = UMWANDELN[roh.version](roh); }
      const stand = neu(seed), o = roh.optionen || {};
      stand.profil = profilPruefen(roh.profil, seed);
      if (typeof o.ton === 'boolean') stand.optionen.ton = o.ton;
      if (typeof o.zahlen === 'boolean') stand.optionen.zahlen = o.zahlen;
      stand.optionen.verwerten = Math.floor(zahl(o.verwerten, 0, 0, 2));
      let meldung = '';
      stand.nacht = nachtPruefen(roh.nacht);
      if (roh.nacht && !stand.nacht) meldung = 'nacht';
      if (stand.nacht) {
        try { stand.nacht.W = null; G.Nacht.werteNeu(stand); } catch (e) { stand.nacht = null; meldung = 'nacht'; }
      }
      return { stand, meldung };
    } catch (e) { return { stand: neu(seed), meldung: 'defekt' }; }
  }

  G.Stand = { VERSION, NACHTVERSION, UMWANDELN, neu, schreiben, lesen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
