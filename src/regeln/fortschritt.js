// Der Fortschritt über die Nächte: was am Anfang offen ist und wie man den Rest freischaltet. Der Fahrplan dazu steht in PROGRESSION.md.
// Im Lager steht ein zerbrochenes Kirchenfenster mit zwei Bahnen. Jede überstandene Phase und jede neue Evolution bringt eine Scherbe, jede Scheibe schaltet etwas frei.
//   P.scherben = { bahn, hand, da: [links, rechts] }: woran sie baut (-1 = noch nicht gewählt), wie viele noch nicht eingesetzt sind, wie viele in jeder Bahn stecken
(function (G) {
  'use strict';
  const { Zauber, Linsen, Talente } = G;
  const LISTEN = { zauber: Zauber.LISTE, linse: Linsen.LISTE, talent: Talente.LISTE };
  // Womit man beginnt. Drei Linsen braucht es, weil in einer Truhe drei verschiedene liegen. Die erste Nacht beginnt immer mit dem Feuerball
  const ANFANG = { zauber: ['feuerball', 'geisterklinge', 'flutwelle', 'sonnenrad'], linse: ['berstlinse', 'bannlinse', 'querschlaegerlinse'], talent: ['leben', 'schaden', 'sammeln'] }, ERSTER = 'feuerball';
  // Das Fenster, je Bahn von unten nach oben: [was, aus wie vielen Stücken die Scheibe besteht]. Links vor allem neue Zauber, rechts vor allem Hilfen
  const FENSTER = [
    [['frostwelle', 1], ['kettenblitz', 2], ['mondsichel', 3], ['strudellinse', 4], ['weihwasser', 5]],
    [['tempo', 2], ['siegellinse', 3], ['regen', 4], ['zaubertempo', 5], ['risslinse', 6]]];
  const art = id => Object.keys(LISTEN).find(a => LISTEN[a].includes(id));
  const VOLL = FENSTER.map(b => b.reduce((n, [, k]) => n + k, 0));

  const neu = () => ({ bahn: -1, hand: 0, da: [0, 0] });
  // Alle Scheiben einer Bahn: was, wie viele Stücke, wie viele davon schon stecken
  function bahn(P, b) { let rest = P.scherben.da[b]; return FENSTER[b].map(([id, n]) => { const da = Math.min(n, rest); rest -= da; return { id, n, da }; }); }
  const naechste = (P, b) => bahn(P, b).find(s => s.da < s.n) || null;
  // An welchen Bahnen sie weiterbauen kann. Die rechte beginnt erst, wenn unten links die Frostwelle steckt
  const waehlbar = P => [0, 1].filter(b => P.scherben.da[b] < VOLL[b] && (b === 0 || P.scherben.da[0] >= FENSTER[0][0][1]));
  const voll = P => !waehlbar(P).length;
  // alles: der Stand zum Testen, siehe tauschen in stand.js. Dort ist nichts verschlossen, und Scherben zählen nicht
  const zaehlt = P => !P.alles && !voll(P);
  const fertig = P => [0, 1].flatMap(b => bahn(P, b).filter(s => s.da === s.n).map(s => s.id));
  // Was offen ist, in der Reihenfolge der Listen. was: zauber, linse oder talent
  function offen(P, was) { if (P.alles) return LISTEN[was].slice(); const l = ANFANG[was].concat(fertig(P)); return LISTEN[was].filter(id => l.includes(id)); }
  const istOffen = (P, id) => { const a = art(id); return !!a && offen(P, a).includes(id); };
  // Mit welchen Zaubern die nächste Nacht beginnen kann
  const beginn = P => P.alles || P.bilanz.naechte ? offen(P, 'zauber') : [ERSTER];
  const handel = P => P.alles || P.bilanz.naechte > 0;   // Die Händlerin kommt nach der ersten Nacht

  // Setzt ein, was auf der Hand liegt. Ist eine Scheibe ganz, wählt sie neu, woran es weitergeht. Liefert, was dabei frei wurde
  function einsetzen(P) {
    const s = P.scherben, frei = [];
    for (;;) {
      const l = waehlbar(P); if (!l.includes(s.bahn)) s.bahn = l.length === 1 ? l[0] : -1;
      if (!l.length) s.hand = 0;
      if (s.bahn < 0 || !s.hand) return frei;
      const z = naechste(P, s.bahn), k = Math.min(s.hand, z.n - z.da); s.da[s.bahn] += k; s.hand -= k;
      if (z.da + k === z.n) { frei.push(z.id); s.bahn = -1; }
    }
  }
  function gutschreiben(P, n) { if (!zaehlt(P)) return []; P.scherben.hand += n; return einsetzen(P); }
  function waehlen(P, b) { if (!waehlbar(P).includes(b)) return []; P.scherben.bahn = b; return einsetzen(P); }
  // Aus einem Spielstand: Unsinniges fällt weg
  function pruefen(roh) {
    const s = neu(), ganz = (x, max) => Number.isInteger(x) ? Math.max(0, Math.min(max, x)) : 0; if (!roh || typeof roh !== 'object') return s;
    if (Array.isArray(roh.da)) s.da = VOLL.map((v, b) => ganz(roh.da[b], v)); if (s.da[0] < FENSTER[0][0][1]) s.da[1] = 0;
    s.hand = ganz(roh.hand, 1000); s.bahn = roh.bahn === 0 || roh.bahn === 1 ? roh.bahn : -1; return s;
  }

  G.Fortschritt = { ANFANG, ERSTER, FENSTER, VOLL, art, neu, bahn, naechste, waehlbar, voll, zaehlt, fertig, offen, istOffen, beginn, handel, einsetzen, gutschreiben, waehlen, pruefen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
