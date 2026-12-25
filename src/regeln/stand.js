// Spielstand: ein JSON-Objekt { version, profil, nacht, optionen }. Lesen, prüfen, umwandeln.
(function (G) {
  'use strict';
  const VERSION = 11;        // erhöhen, wenn sich das Format ändert, und unten umwandeln
  const NACHTVERSION = 1;   // erhöhen, wenn laufende Nächte nicht mehr passen: nur die Nacht wird verworfen
  const { Heldin, Beute, Zauber, Talente } = G;

  // UMWANDELN[n] macht aus Version n die Version n + 1
  const UMWANDELN = {
    // Version 2: Die Gegner heißen im Code anders
    1(roh) {
      const neu = { moorling: 'daemon', falter: 'fledermaus', wicht: 'gargoyle', spucker: 'succubus', hund: 'vampir', koenig: 'engel' }, S = roh.nacht;
      if (S && Array.isArray(S.gegner)) for (const e of S.gegner) if (e && Object.hasOwn(neu, e.art)) e.art = neu[e.art];
      if (S && typeof S === 'object' && 'koenig' in S) { S.endgegner = S.koenig; delete S.koenig; }
      roh.version = 2;
      return roh;
    },
    // Version 3: Vier passive Zauber sind weg, dafür gibt es Talente. Zauber schlafen zu Beginn der Nacht.
    // Punkte der alten Passiven werden beim Prüfen frei, dazu ist einmal Umlernen geschenkt.
    2(roh) {
      const ersatz = { 'r:glutherz': 'r:funken', 'r:winterherz': 'r:eisdorn', 'r:hochspannung': 'r:zuckblitz', 'r:windschritt': 'r:springfunke' };
      const objekt = x => !!x && typeof x === 'object', liste = x => Array.isArray(x) ? x : [];
      const ding = d => { if (objekt(d)) for (const w of liste(d.werte)) if (Array.isArray(w) && Object.hasOwn(ersatz, w[0])) w[0] = ersatz[w[0]]; };
      const P = roh.profil, S = roh.nacht, weg = id => 'r:' + id in ersatz;
      if (objekt(P)) { P.freiUmlernen = true; liste(P.rucksack).forEach(ding); if (objekt(P.angelegt)) Object.values(P.angelegt).forEach(ding); }
      if (objekt(S)) {
        liste(S.funde).forEach(f => objekt(f) && ding(f.ding));
        // In der angefangenen Nacht bleibt wach, was schon gezaubert hat
        S.talente = {}; S.wach = {}; for (const id of ['funken', 'irrlicht', 'zunder', 'glutspur', 'sternenfall', 'eisdorn', 'frostring', 'reifmantel', 'hagel', 'eisspiegel', 'zuckblitz', 'springfunke', 'sturmkugel', 'donner']) S.wach[id] = true;
        if (objekt(S.karten)) for (const id in S.karten) if (weg(id)) delete S.karten[id];
        if (Array.isArray(S.wahl)) { const gaben = ['*heilung', '*gold', '*sog']; S.wahl = S.wahl.map(id => weg(id) ? gaben.pop() || '*gold' : id); }
      }
      roh.version = 3;
      return roh;
    },
    // Version 4: Aus 14 Zaubern werden sechs Grundzauber mit je zwei Wegen. Alle Zauberpunkte werden frei.
    // Ein Weg, dessen Zauber schon gelernt war, bleibt offen.
    3(roh) {
      const objekt = x => !!x && typeof x === 'object', liste = x => Array.isArray(x) ? x : [], n = x => Number.isFinite(x) && x > 0 ? Math.floor(x) : 0;
      const von = id => Object.hasOwn(Zauber.WEGE, id) ? Zauber.WEGE[id].von : id, P = roh.profil, S = roh.nacht;
      const ding = d => { if (objekt(d)) for (const w of liste(d.werte)) if (Array.isArray(w) && typeof w[0] === 'string' && w[0].slice(0, 2) === 'r:') w[0] = 'r:' + von(w[0].slice(2)); };
      const alt = objekt(P) && objekt(P.raenge) ? P.raenge : {};
      if (objekt(P)) {
        liste(P.rucksack).forEach(ding); if (objekt(P.angelegt)) Object.values(P.angelegt).forEach(ding);
        P.wege = {}; for (const w of Zauber.WEGLISTE) if (n(alt[w])) P.wege[w] = true;
        P.raenge = {}; if (typeof P.beginn === 'string') P.beginn = von(P.beginn);
      }
      if (objekt(S)) {
        liste(S.funde).forEach(f => objekt(f) && ding(f.ding));
        // Die angefangene Nacht geht mit den alten Rängen weiter, sie stecken jetzt in ihren Karten
        const k = objekt(S.karten) ? S.karten : {}, wach = objekt(S.wach) ? S.wach : {}, rang = id => n(alt[id]) + n(k[id]), da = id => wach[id] && rang(id);
        const karten = {}, neu = {}; S.wege = {};
        for (const id of Zauber.LISTE) {
          const wege = Zauber.ZAUBER[id].wege.filter(da).sort((a, b) => rang(b) - rang(a)), r = Math.max(rang(id), ...wege.map(rang));
          if (r) karten[id] = Math.min(Zauber.HOECHSTRANG, r);
          if (wach[id] || wege.length) neu[id] = true;
          if (wege.length) S.wege[id] = wege[0];
        }
        for (const id in k) if (!Zauber.ALLES[id]) karten[id] = k[id];
        S.karten = karten; S.wach = neu; S.lichter = []; S.zurueck = null;
        if (Array.isArray(S.wahl)) { const gaben = ['*heilung', '*gold', '*sog'], w = []; for (const id of S.wahl) { const x = typeof id === 'string' ? von(id) : id; w.push(w.includes(x) ? gaben.pop() || '*gold' : x); } S.wahl = w; }
      }
      roh.version = 4;
      return roh;
    },
    // Version 5: Zauber entwickeln sich mit Splittern der Anführer statt durch Karten ab Rang 5.
    // Schon besiegte Anführer einer laufenden Nacht zählen, soweit noch kein Weg gewählt ist.
    4(roh) {
      const S = roh.nacht;
      if (S && typeof S === 'object') {
        const wege = S.wege && typeof S.wege === 'object' ? Object.keys(S.wege).length : 0, alt = id => typeof id === 'string' && (id[0] === '+' || Object.hasOwn(Zauber.WEGE, id));
        S.splitter = Math.max(0, Math.min(Zauber.LISTE.length, Number.isFinite(S.anfuehrer) ? Math.floor(S.anfuehrer / 2) : 0) - wege);
        if (Array.isArray(S.zurueck)) S.wahl = S.zurueck;
        S.zurueck = null;
        if (Array.isArray(S.wahl)) S.wahl = S.wahl.map(id => alt(id) ? ['*heilung', '*gold', '*sog'].find(g => !S.wahl.includes(g)) || '*gold' : id);
      }
      roh.version = 5;
      return roh;
    },
    // Version 6: Keine dauerhaften Stufen und Zauberpunkte mehr. In einer laufenden Nacht stecken die alten Ränge in den Karten.
    5(roh) {
      const objekt = x => !!x && typeof x === 'object', n = x => Number.isFinite(x) && x > 0 ? Math.floor(x) : 0, P = roh.profil, S = roh.nacht;
      const alt = objekt(P) && objekt(P.raenge) ? P.raenge : {};
      if (objekt(P)) for (const k of ['stufe', 'erfahrung', 'punkte', 'raenge', 'freiUmlernen']) delete P[k];
      if (objekt(S)) {
        if (objekt(S.karten) && objekt(S.wach)) for (const id of Zauber.LISTE) { if (S.wach[id]) S.karten[id] = Math.max(1, Math.min(Zauber.HOECHSTRANG, n(S.karten[id]) + n(alt[id]))); else delete S.karten[id]; }
        delete S.erfGesamt; if (objekt(S.regie)) delete S.regie.truhe;
      }
      roh.version = 6;
      return roh;
    },
    // Version 7: Wege findet man in zerbrochenen Fenstern. Gekaufte bleiben, in einer laufenden Nacht tauchen die Fenster noch auf
    6(roh) {
      const S = roh.nacht;
      if (S && typeof S === 'object') { S.entdeckt = []; if (S.regie && typeof S.regie === 'object') S.regie.fenster = 0; }
      roh.version = 7;
      return roh;
    },
    // Version 8: Schonfrist nach einem Treffer. Die Nacht zählt mit, wer die Zauberin verletzt
    7(roh) {
      const S = roh.nacht;
      if (S && typeof S === 'object') {
        S.schon = 0; S.erlitten = {}; S.letzter = '';
        if (Array.isArray(S.feind)) for (const p of S.feind) if (p && typeof p === 'object') p.von = 'succubus::dorn';
      }
      roh.version = 8;
      return roh;
    },
    // Version 9: Das Talent Wiederkehr lässt einmal je Nacht aufstehen
    8(roh) {
      if (roh.nacht && typeof roh.nacht === 'object') roh.nacht.wiederkehr = false;
      roh.version = 9;
      return roh;
    },
    // Version 10: Volltreffer gehören zum Glückskind, das Gold für das eigene Talent kommt zurück. Karten geben nur noch
    // Zauber: Liegt gerade ein Talent zur Wahl, wird neu gemischt. Was die Nacht schon gab, bleibt bis zu ihrem Ende
    9(roh) {
      const P = roh.profil, S = roh.nacht, r = P && P.talente && Math.floor(Number(P.talente.krit));
      if (r > 0) P.gold = (Number.isFinite(P.gold) ? P.gold : 0) + [60, 150, 350, 800, 1800].slice(0, r).reduce((a, b) => a + b, 0);
      if (P && P.talente && typeof P.talente === 'object') delete P.talente.krit;
      if (S && typeof S === 'object') {
        if (S.talente && typeof S.talente === 'object') delete S.talente.krit;
        const alt = ['leben', 'regen', 'ruestung', 'tempo', 'schaden', 'krit', 'zaubertempo', 'weite', 'dauer', 'sammeln', 'fund', 'erfahrung', 'schonfrist', 'flug'];
        if (S.phase === 'karten' && Array.isArray(S.wahl) && S.wahl.some(id => alt.includes(id))) { S.phase = 'lauf'; S.wahl = null; S.zurueck = null; }
      }
      roh.version = 10;
      return roh;
    },
    // Version 11: Der Fluch hat nur noch zwei Ränge, das Gold für höhere kommt zurück
    10(roh) {
      const P = roh.profil, r = P && P.talente && Math.floor(Number(P.talente.fluch));
      if (r > 2) { P.gold = (Number.isFinite(P.gold) ? P.gold : 0) + [2000, 3000, 4000].slice(0, r - 2).reduce((a, b) => a + b, 0); P.talente.fluch = 2; }
      roh.version = 11;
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
    P.gold = Math.floor(zahl(roh.gold, 0));
    P.freierGrad = Math.floor(zahl(roh.freierGrad, 0, 0, Heldin.GRADE.length - 1));
    P.grad = Math.floor(zahl(roh.grad, 0, 0, P.freierGrad));
    const talente = roh.talente && typeof roh.talente === 'object' ? roh.talente : {};
    for (const id of Talente.LISTE) { const r = Math.floor(zahl(talente[id], 0, 0, Talente.TALENTE[id].preise.length)); if (r) P.talente[id] = r; }
    for (const w of Zauber.WEGLISTE) if (roh.wege && roh.wege[w] === true) P.wege[w] = true;
    P.beginn = Zauber.ZAUBER[roh.beginn] ? roh.beginn : '';
    P.ware = Math.floor(zahl(roh.ware, Heldin.WARE, 0, Heldin.WARE));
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
  const karteGueltig = id => typeof id === 'string' && (!!Zauber.ALLES[id] || Talente.ALS_KARTE.includes(id) || ['*heilung', '*gold', '*sog'].includes(id) || (id[0] === '+' && !!Zauber.ZAUBER[id.slice(1)]));
  // Prüft eine laufende Nacht auf Vollständigkeit. Im Zweifel wird nur sie verworfen.
  function nachtPruefen(S) {
    if (!S || typeof S !== 'object' || S.v !== NACHTVERSION) return null;
    const muster = { zufall: 0, nr: 0, zeit: 0, grad: 0, x: 0, y: 0, leben: 0, schon: 0, stufe: 0, erf: 0, offen: 0, splitter: 0, mischen: 0 };
    for (const k in muster) if (!Number.isFinite(S[k])) return null;
    // Unsinnig große Zähler ließen das Spiel endlos nachrechnen
    if (Math.abs(S.erf) > 1e6 || S.stufe < 1 || S.stufe > 1000 || Math.abs(S.offen) > 100 || S.splitter < 0 || S.splitter > 100 || S.zeit < 0 || S.zeit > G.Nacht.SCHRITTE * 86400) return null;
    if (!Heldin.GRADE[S.grad] || !['lauf', 'karten', 'ende'].includes(S.phase)) return null;
    for (const k of ['gegner', 'schuss', 'feind', 'felder', 'funde', 'orte', 'dinge', 'lichter', 'entdeckt']) if (!Array.isArray(S[k])) return null;
    for (const k of ['gegner', 'schuss', 'feind', 'felder', 'funde', 'orte', 'lichter']) if (!S[k].every(e => e && Number.isFinite(e.x) && Number.isFinite(e.y))) return null;
    if (!S.gegner.every(e => G.Nacht.ARTEN[e.art] && Number.isFinite(e.leben) && Number.isFinite(e.r))) return null;
    if (!S.feind.every(p => G.Nacht.quelleLesen(p.von)) || (S.letzter !== '' && !G.Nacht.quelleLesen(S.letzter))) return null;
    if (!Object.entries(S.erlitten).every(([q, l]) => G.Nacht.quelleLesen(q) && l && ['n', 'summe', 'max'].every(k => Number.isFinite(l[k])))) return null;
    if (!S.entdeckt.every(w => typeof w === 'string' && Object.hasOwn(Zauber.WEGE, w))) return null;
    if (!S.orte.every(o => o.art === 'truhe' || (o.art === 'schrein' && Object.hasOwn(G.Nacht.SEGEN, o.segen)) || (o.art === 'fenster' && (o.birgt === '' || (typeof o.birgt === 'string' && Object.hasOwn(Zauber.WEGE, o.birgt))) && Number.isFinite(o.waechter) && Number.isFinite(o.rest)))) return null;
    if (!S.funde.every(f => f.art !== 'ding' || Beute.gueltig(f.ding))) return null;
    for (const k of ['karten', 'talente', 'wach', 'wege', 'takt', 'segen', 'regie', 'schadenNach', 'erlitten']) if (!S[k] || typeof S[k] !== 'object') return null;
    if (!['naechste', 'i', 'schrein', 'fenster'].every(k => Number.isFinite(S.regie[k]) && Math.abs(S.regie[k]) < 1e5)) return null;
    if (!Object.keys(S.karten).concat(Object.keys(S.wach)).every(id => Zauber.ZAUBER[id])) return null;
    if (!Object.values(S.karten).every(r => Number.isInteger(r) && r >= 0 && r <= Zauber.HOECHSTRANG)) return null;
    if (!Object.entries(S.talente).every(([id, r]) => Object.hasOwn(Talente.TALENTE, id) && Number.isFinite(r) && r >= 0)) return null;
    if (!Object.entries(S.wege).every(([id, w]) => typeof w === 'string' && Object.hasOwn(Zauber.WEGE, w) && Zauber.WEGE[w].von === id)) return null;
    if (S.phase === 'karten' && !(Array.isArray(S.wahl) && S.wahl.length && S.wahl.every(karteGueltig))) return null;
    if (S.zurueck != null && !(S.phase === 'karten' && Array.isArray(S.zurueck) && S.zurueck.length && S.zurueck.every(karteGueltig))) return null;
    if (S.phase === 'ende' && !S.ergebnis) return null;
    return S;
  }

  function schreiben(stand) {
    if (stand.nacht) stand.nacht.v = NACHTVERSION;
    // Die berechneten Werte W entstehen beim Laden neu
    return JSON.stringify(stand, function (k, v) { return k === 'W' ? undefined : v; });
  }
  // Liefert immer einen spielbaren Stand und die Version, aus der er stammt. meldung: '' | 'neu' | 'defekt' | 'zukunft' | 'nacht'
  function lesen(text, seed) {
    if (text == null || text === '') return { stand: neu(seed), meldung: 'neu' };
    let roh;
    try { roh = JSON.parse(text); } catch (e) { return { stand: neu(seed), meldung: 'defekt' }; }
    try {
      if (!roh || typeof roh !== 'object' || !Number.isInteger(roh.version) || roh.version < 1) return { stand: neu(seed), meldung: 'defekt' };
      if (roh.version > VERSION) return { stand: neu(seed), meldung: 'zukunft' };
      const von = roh.version;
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
      return { stand, meldung, von };
    } catch (e) { return { stand: neu(seed), meldung: 'defekt' }; }
  }

  G.Stand = { VERSION, NACHTVERSION, UMWANDELN, neu, schreiben, lesen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
