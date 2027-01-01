// Der Fortschritt über die Nächte: was am Anfang offen ist und wie man den Rest freischaltet. Der Fahrplan dazu steht in PROGRESSION.md.
// Im Lager steht ein zerbrochenes Kirchenfenster. Jede Scheibe verlangt eine Tat (vom Nutzer) und schaltet dafür etwas frei, alle sind von Anfang an offen und unabhängig voneinander.
//   P.taten = { was: wie weit sie ist }, höchstens bis zum Ziel. Gutgeschrieben wird am Ende der Nacht, das Neue gibt es ab der nächsten
//   S.tat: was die Nacht dafür mitzählt, siehe zaehler
//   P.erste = { Zauber: true }: welche in einer Nacht schon einmal als Erste entwickelt waren     P.weit = je Level { Startzauber: wie weit sie mit ihm kam }, siehe merken
(function (G) {
  'use strict';
  const { Zauber, Linsen, Talente } = G;
  const LISTEN = { zauber: Zauber.LISTE, linse: Linsen.LISTE, talent: Talente.LISTE }, NAMEN = { zauber: Zauber.ZAUBER, linse: Linsen.LINSEN, talent: Talente.TALENTE };
  // Womit man beginnt. Drei Linsen braucht es, weil in einer Truhe drei verschiedene liegen. Die erste Nacht beginnt immer mit dem Feuerball
  const ANFANG = { zauber: ['feuerball', 'geisterklinge', 'flutwelle', 'sonnenrad'], linse: ['berstlinse', 'bannlinse', 'querschlaegerlinse'], talent: ['leben', 'schaden', 'sammeln'] }, ERSTER = 'feuerball';
  // Wo die Scheiben im Fenster sitzen, je Bahn von unten nach oben, unten die leichten
  const FENSTER = [['frostwelle', 'mondsichel', 'kettenblitz', 'strudellinse', 'weihwasser'], ['tempo', 'siegellinse', 'regen', 'zaubertempo', 'risslinse']], SCHEIBEN = FENSTER.flat();
  // Die Taten. Die Ziele stehen nur hier, auch die Texte lesen sie.
  //   nacht: was eine Nacht dazu beiträgt. alle: Zählt über alle Nächte zusammen, sonst gilt die beste Nacht. zeit: in Sekunden. dazu: eine Bedingung, die im Satz keinen Platz hat. schon: was davon schon zählt
  //   stuecke: in so viele Stücke ist die Scheibe zerbrochen, sie füllen sich mit dem Fortschritt
  const RUHE_AB = 5, SCHUB = 10;   // Ohne Treffer zählt ab dieser Minute, vorher ist es zu leicht. SCHUB: so viele Sekunden für viele auf einmal
  const tsd = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), sek = n => Math.floor(n / G.Regie.SCHRITTE), minuten = n => n % 60 ? `${n} Sekunden` : n === 60 ? 'eine Minute' : `${n / 60} Minuten`;
  const TATEN = {
    frostwelle: { ziel: 180, zeit: true, stuecke: 3, text: z => `Überstehe ${minuten(z)} in einer Nacht.`, nacht: S => sek(S.zeit) },
    tempo: { ziel: 480, zeit: true, stuecke: 4, text: z => `Überstehe ${minuten(z)} in einer Nacht.`, nacht: S => sek(S.zeit) },
    mondsichel: { ziel: 5, stuecke: 5, text: z => `Bringe die ${Zauber.ZAUBER.geisterklinge.name} auf Stufe ${z}.`, nacht: S => S.raenge.geisterklinge || 0 },
    kettenblitz: { ziel: 6000, alle: true, stuecke: 6, text: z => `Besiege insgesamt ${tsd(z)} Gegner.`, nacht: S => S.besiegt },
    siegellinse: { ziel: 5, alle: true, stuecke: 5, text: z => `Besiege insgesamt ${z} Anführer.`, nacht: S => S.anfuehrer },
    regen: { ziel: 1000, alle: true, stuecke: 5, text: z => `Heile insgesamt ${tsd(z)} Leben.`, nacht: S => Math.floor(S.tat.geheilt) },
    strudellinse: { ziel: 180, stuecke: 6, text: z => `Besiege ${z} Gegner in ${SCHUB} Sekunden.`, nacht: S => S.tat.viele },
    weihwasser: { ziel: 8, alle: true, stuecke: 8, text: z => `Entdecke ${z} verschiedene Evolutionen.`, nacht: S => S.entdeckt.length },
    zaubertempo: { ziel: 4, alle: true, stuecke: 4, schon: P => Zauber.LISTE.filter(id => P.erste[id]).map(id => Zauber.ZAUBER[id].name), text: z => `Entwickle in ${z} Nächten jeweils einen anderen Zauber zuerst.`, nacht: S => S.tat.erste },
    risslinse: { ziel: 120, zeit: true, stuecke: 4, dazu: `zählt ab Minute ${RUHE_AB}`, text: z => `Nimm ${minuten(z)} lang keinen Schaden.`, nacht: S => sek(S.tat.ruhe) }
  };
  const art = id => Object.keys(LISTEN).find(a => LISTEN[a].includes(id)), name = id => NAMEN[art(id)][id].name;

  const neu = () => Object.fromEntries(SCHEIBEN.map(id => [id, 0]));
  // Was ein späteres Level mitbringt, ist da, sobald es offen ist. level: in welchem etwas dazukommt, -1 = in keinem
  const geschenkt = P => G.Heldin.GRADE.slice(0, P.freierGrad + 1).flatMap(g => g.neu), level = id => G.Heldin.GRADE.findIndex(g => g.neu.includes(id));
  const getan = (P, id) => P.taten[id] >= TATEN[id].ziel, fertig = P => SCHEIBEN.filter(id => getan(P, id)), voll = P => SCHEIBEN.every(id => getan(P, id));
  // Wie viele Stücke einer Scheibe stecken, wenn sie n von ihrem Ziel geschafft hat. Das letzte erst, wenn die Tat getan ist
  const stuecke = (id, n) => Math.min(TATEN[id].stuecke, Math.floor(n / TATEN[id].ziel * TATEN[id].stuecke + 1e-9));
  // alles: der Stand zum Testen, siehe tauschen in stand.js. Dort ist nichts verschlossen, und Taten zählen nicht
  const zaehlt = P => !P.alles && !voll(P);
  // Was offen ist, in der Reihenfolge der Listen. was: zauber, linse oder talent
  function offen(P, was) { if (P.alles) return LISTEN[was].slice(); const l = ANFANG[was].concat(fertig(P), geschenkt(P)); return LISTEN[was].filter(id => l.includes(id)); }
  const istOffen = (P, id) => { const a = art(id); return !!a && offen(P, a).includes(id); };
  // Mit welchen Zaubern die nächste Nacht beginnen kann
  const beginn = P => P.alles || P.bilanz.naechte ? offen(P, 'zauber') : [ERSTER];
  const handel = P => P.alles || P.bilanz.naechte > 0;   // Die Händlerin kommt nach der ersten Nacht

  // ---------- In der Nacht ----------
  // geheilt: Leben, das wirklich zurückkam. heil: Schritte seit dem letzten Schaden, ruhe: die längste solche Strecke, beides ab RUHE_AB.
  // schub: wie viele bis zu jeder der letzten Sekunden besiegt waren, viele: die meisten in SCHUB Sekunden. erste: 1, wenn sie als Ersten einen Zauber entwickelt hat, mit dem das noch in keiner Nacht so war.
  // getan: was in dieser Nacht geschafft wurde
  const zaehler = () => ({ geheilt: 0, heil: 0, ruhe: 0, schub: [0], viele: 0, erste: 0, getan: [] });
  const nacht = S => Object.fromEntries(SCHEIBEN.map(id => [id, TATEN[id].nacht(S)]));
  const stand = (P, id, n) => Math.min(TATEN[id].ziel, TATEN[id].alle ? P.taten[id] + n : Math.max(P.taten[id], n));
  // Nach jedem Schritt. Meldet einmal je Sekunde, welche Tat gerade gelungen ist
  function messen(st, ev) {
    const S = st.nacht, P = st.profil, t = S.tat, je = G.Regie.SCHRITTE;
    if (S.zeit > RUHE_AB * 60 * je) t.ruhe = Math.max(t.ruhe, ++t.heil);
    if (S.zeit % je) return;
    t.schub.push(S.besiegt); if (t.schub.length > SCHUB + 1) t.schub.shift(); t.viele = Math.max(t.viele, S.besiegt - t.schub[0]);
    if (zaehlt(P)) for (const id of SCHEIBEN) if (!getan(P, id) && !t.getan.includes(id) && stand(P, id, TATEN[id].nacht(S)) >= TATEN[id].ziel) { t.getan.push(id); ev.push({ a: 'tat', id }); }
  }
  // Am Ende der Nacht. Liefert, was dadurch frei wurde
  function gutschreiben(P, S) {
    if (!zaehlt(P)) return [];
    const da = fertig(P), n = nacht(S); for (const id of SCHEIBEN) P.taten[id] = stand(P, id, n[id]); return fertig(P).filter(id => !da.includes(id));
  }
  // ---------- Das Gedächtnis des Zauberbuchs ----------
  // Wie weit sie mit jedem Startzauber kam (vom Nutzer): so viele Phasen sind überstanden, SIEG heißt, der Endgegner ist besiegt. Es bringt weder Gold noch Kraft, darum zählt es auch beim Testen
  const SIEG = 6, weit = (P, id, grad = P.grad) => P.weit[grad][id] || 0, startzauber = S => Object.keys(S.raenge)[0];
  const merken = (P, grad, id, n) => { if (id && n > weit(P, id, grad)) P.weit[grad][id] = n; };
  // Einmal beim Umstieg: trägt nach, was die Berichte auf dem Gerät noch wissen. l: Protokolle fertiger Nächte
  function erinnern(stand, l) {
    for (const n of l) {
      const P = [stand.profil, stand.beiseite].find(P => P && P.alles === (n.offen === 'alles')), { PHASEN, phasenende } = G.Regie; if (!P || !P.weit[n.grad] || !Zauber.ZAUBER[n.beginn]) continue;
      merken(P, n.grad, n.beginn, n.aus === 'sieg' ? SIEG : PHASEN.filter((_, i) => n.t >= phasenende(i) * 60).length);
      const k = (n.k || []).find(k => k[1] === 'f' && k[3] >= 0), evo = k && Zauber.EVOLUTIONEN[k[2][k[3]]]; if (!evo || P.erste[evo.von]) continue;
      P.erste[evo.von] = true; if (zaehlt(P)) P.taten.zaubertempo = Math.min(TATEN.zaubertempo.ziel, P.taten.zaubertempo + 1);
    }
  }
  // Aus einem Spielstand: Unsinniges fällt weg
  function pruefen(roh) { const t = neu(); if (roh && typeof roh === 'object') for (const id of SCHEIBEN) if (Object.hasOwn(roh, id) && Number.isFinite(roh[id])) t[id] = Math.max(0, Math.min(TATEN[id].ziel, Math.floor(roh[id]))); return t; }

  G.Fortschritt = { ANFANG, ERSTER, FENSTER, SCHEIBEN, TATEN, RUHE_AB, SCHUB, art, name, level, neu, getan, fertig, voll, stuecke, zaehlt, offen, istOffen, beginn, handel, zaehler, nacht, stand, messen, gutschreiben, SIEG, weit, startzauber, merken, erinnern, pruefen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
