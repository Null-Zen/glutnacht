// Protokoll einer Nacht für die Auswertung. Liest nur mit und verändert nie den Stand. Enthält ausschließlich Spielwerte.
//   id, nr, f, grad, beginn, tal   Kennung, wievielte Nacht, Fassung, Schwierigkeit, erster Zauber, Talente
//   offen wie weit jede Tat des großen Fensters vor der Nacht war, was fehlt, stand bei 0, oder „alles“ beim Testen. Ziele: TATEN in fortschritt.js
//   tat   was diese Nacht zu jeder Tat beitrug, auch zu schon geschafften, damit man die Ziele einstellen kann. neu: was sie freischaltete. Wann eine Tat gelang, steht unter e
//   ab    ab welcher Sekunde mitgeschrieben wurde. Mehr als 0, wenn die Nacht schon lief
//   z     jede Minute: [Sekunde, Stufe, Leben %, tiefstes Leben % seit der letzten Zeile, Gegner, besiegt, erlitten, Glut am Boden, { Zauber: Schaden }]
//   k     Karten: [Sekunde, a = Aufstieg | t = Truhe | f = Fenster | b = Beute eines glühenden Anführers | w = Truhe mit freier Wahl zum Testen, nur die gewählte steht da, [angeboten], gewählt], gewählt -1 = neu gemischt
//   h     Treffer: [Sekunde, wovon (siehe quelle in nacht.js), wie viel, Leben % danach]
//   e     Ereignisse: [Sekunde, was, Zusatz]. Bei Anführern und Wächtern ist der Zusatz Art und Eigenart, etwa „vampir eisig“. Schlief er, folgt seine Stärke von 1 bis 3, wurde er gerufen, der wievielte Ruf es war
//         „gezündet“: eine Evolution, Zusatz ist ihr Name. Wann sie am Fenster verdient war, steht unter k
//   regler  Werte der Gegner, die der Spieler zum Testen umgestellt hat, wie sie zuletzt galten (regler.js). Fehlt, wenn alles Standard ist. Wann er in der Nacht etwas umstellte, steht unter e
//   geht  wie viel Prozent der Zeit sie lief. trank: [wie viele, geheilt zusammen]
//   rot   Sammelsteine: [wie viele eingesammelt, ihre Glut, alle eingesammelte Glut, Glut in roten Steinen, die zuletzt noch lagen, volle Steine unter den eingesammelten]
//   liegt was liegen blieb. hand: Evolutionen, die sie nicht mehr gezündet hat, fehlt bei keiner
//   Am Ende: aus (sieg, tot, auf = aufgegeben, fehler), t, stufe, besiegt, anf, gold, form, rang, linse, scha, erl, liegt, fps
(function (G) {
  'use strict';
  const N = G.Nacht, Fo = G.Fortschritt, ART = 3, HOECHST = { k: 150, h: 200, e: 150 };
  const sek = S => Math.round(S.zeit / N.SCHRITTE * 10) / 10, teil = S => Math.max(0, Math.round(S.leben / S.W.leben * 100));
  const runden = o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, Math.round(x)]));
  const grob = o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, x < 1000 ? Math.round(x) : Number(x.toPrecision(3))]));   // drei Stellen genügen für den Verlauf und sparen Platz
  const dazu = (P, feld, zeile) => { if (P[feld].length < HOECHST[feld]) P[feld].push(zeile); };
  const erlitten = S => Math.round(Object.values(S.erlitten).reduce((a, x) => a + x.summe, 0));
  const glut = S => S.funde.reduce((a, f) => a + (f.art === 'glut' ? f.n : 0), 0);
  const zeile = (P, S) => { P.z.push([Math.round(S.zeit / N.SCHRITTE), S.stufe, teil(S), Math.min(P.tief, teil(S)), S.gegner.length, S.besiegt, erlitten(S), glut(S), grob(S.schadenNach)]); P.tief = 100; };

  function neu(stand, id, fassung) {
    const S = stand.nacht;
    return {
      art: ART, id, nr: stand.profil.bilanz.naechte + 1, f: fassung, grad: S.grad, beginn: Object.keys(S.raenge)[0], tal: Object.assign({}, stand.profil.talente), offen: stand.profil.alles ? 'alles' : Object.fromEntries(Object.entries(stand.profil.taten).filter(x => x[1])),
      ab: Math.round(S.zeit / N.SCHRITTE), z: [], k: [], h: [], e: [], trank: [0, 0], rot: [0, 0, 0, 0, 0], tief: 100, lief: 0, schritte: 0, schrein: false
    };
  }
  // Nach jedem Schritt der Nacht mit dem, was dabei geschah
  function schritt(P, stand, ev) {
    const S = stand.nacht;
    P.schritte++; if (S.geht) P.lief++;
    P.tief = Math.min(P.tief, teil(S));
    if (S.phase !== 'ende') P.rot[3] = S.funde.reduce((a, f) => a + (f.rot ? f.n : 0), 0);   // am Ende ist das Feld schon leer
    const da = S.orte.some(o => o.art === 'schrein');
    if (da && !P.schrein) dazu(P, 'e', [sek(S), 'schrein da']);
    P.schrein = da;
    for (const e of ev) {
      if (e.a === 'verletzt') dazu(P, 'h', [sek(S), S.letzter, e.n, teil(S)]);
      else if (e.a === 'schrein') dazu(P, 'e', [sek(S), 'schrein', e.segen]);
      else if (e.a === 'fensterfrei') dazu(P, 'e', [sek(S), 'fenster', 'wahl']);
      else if (e.a === 'trank') { P.trank[0]++; P.trank[1] += e.n; }
      else if (e.a === 'glut') { P.rot[2] += e.n; if (e.rot) { P.rot[0]++; P.rot[1] += e.n; if (e.rot === 3) P.rot[4]++; } }
      else if (e.a === 'tod' && e.elite) dazu(P, 'e', [sek(S), 'besiegt', e.art]);
      else if (e.a === 'anfuehrer' || e.a === 'waechter') dazu(P, 'e', [sek(S), e.a, e.art + ' ' + e.eigenart + (e.stark || e.ruf ? ' ' + (e.stark || e.ruf) : '')]);
      else if (['endgegner', 'truhe', 'sog', 'wiederkehr', 'sargweg', 'entkommen', 'rekord'].includes(e.a)) dazu(P, 'e', [sek(S), e.a]);
      else if (e.a === 'gezuendet') dazu(P, 'e', [sek(S), 'gezündet', e.id]);
      else if (e.a === 'tat') dazu(P, 'e', [sek(S), 'tat', e.id]);
      else if (e.a === 'ansage' && e.was) dazu(P, 'e', [sek(S), e.was]);
      else if (e.a === 'tod' && e.art === 'sarg') dazu(P, 'e', [sek(S), 'sarg zerbrochen']);
    }
    if (S.zeit % (60 * N.SCHRITTE) === 0) zeile(P, S);
  }
  // aus und wahl: woher die Karten kamen und welche es waren. i: gewählte Karte, -1 = gemischt. glut: welche Karten dabei glühten (N.gluehende), sie stehen am Ende
  const karte = (P, stand, aus, wahl, i, glut = []) => {
    const frei = N.freieTruhe({ aus, wahl });
    dazu(P, 'k', [Math.round(stand.nacht.zeit / N.SCHRITTE), frei ? 'w' : aus[0], frei ? [wahl[i]] : wahl.slice(), frei ? 0 : i].concat(glut));
  };
  // In der Nacht umgestellt. was: '' für „alles auf Standard“, sonst eine Seite oder ein Regler
  function regler(P, stand, was) {
    const w = Object.hasOwn(G.Regler.REGLER, was) ? was + '=' + G.Regler.wert(stand.regler, was) : (was || 'alles') + '=standard', t = sek(stand.nacht), l = P.e[P.e.length - 1];
    if (l && l[0] === t && l[1] === 'regler' && l[2].split('=')[0] === w.split('=')[0]) l[2] = w; else dazu(P, 'e', [t, 'regler', w]);   // mehrmals getippt zählt nur der letzte Wert
  }
  // Schließt ab. bilder: [je Sekunde, langsamste Sekunde, bei wie vielen Gegnern] oder null. fehler: Text, wenn die Nacht daran zerbrach
  function ende(P, stand, bilder, fehler) {
    const S = stand.nacht, orte = art => S.orte.filter(o => o.art === art && !o.ganz).length;
    zeile(P, S);
    const l = {
      art: P.art, id: P.id, nr: P.nr, f: P.f, grad: P.grad, beginn: P.beginn, tal: P.tal, offen: P.offen, ab: P.ab,
      aus: fehler ? 'fehler' : S.ergebnis && S.ergebnis.sieg ? 'sieg' : S.leben <= 0 ? 'tot' : 'auf', t: Math.round(S.zeit / N.SCHRITTE), stufe: S.stufe, besiegt: S.besiegt, anf: S.anfuehrer, gold: S.gold, tat: Fo.nacht(S), neu: S.ergebnis ? S.ergebnis.frei.slice() : [],
      rang: Object.assign({}, S.raenge), form: Object.fromEntries(Object.keys(S.raenge).map(id => [id, N.form(S, id)])), linse: Object.assign({}, S.linse),
      scha: runden(S.schadenNach), erl: Object.fromEntries(Object.entries(S.erlitten).map(([q, x]) => [q, [x.n, Math.round(x.summe), Math.round(x.max)]])), letzter: S.letzter,
      liegt: { truhe: orte('truhe'), fenster: orte('fenster'), glut: glut(S) }, trank: P.trank, rot: P.rot.map(Math.round), geht: Math.round(P.lief / Math.max(1, P.schritte) * 100), z: P.z, k: P.k, h: P.h, e: P.e
    };
    if (G.Regler.geaendert(stand.regler).length) l.regler = Object.assign({}, stand.regler);
    if (bilder) l.fps = bilder.map(Math.round);
    if (S.hand.length) l.liegt.hand = S.hand.length;
    if (fehler) l.fehler = String(fehler).slice(0, 400);
    return l;
  }
  // Liest ein gespeichertes laufendes Protokoll. Passt es nicht zur Nacht, beginnt ein neues
  function lesen(roh, stand) {
    const S = stand.nacht;
    if (!roh || roh.art !== ART || !S || !['z', 'k', 'h', 'e', 'trank', 'rot'].every(f => Array.isArray(roh[f])) || roh.nr !== stand.profil.bilanz.naechte + 1 || roh.z.some(z => z[0] * N.SCHRITTE > S.zeit)) return null;
    return roh;
  }
  // Zum Lesen, ohne Zeichen, die in einer Adresse viel Platz brauchen: eine Zeile, eine zweite für die Taten und eine dritte, wenn Gegner umgestellt waren. Alle Werte stehen in den Daten, hier nur die ersten
  const umgestellt = l => { const t = G.Regler.text(l.regler || {}), n = 15; return t.length ? `\nGeänderte Gegnerwerte: ${t.slice(0, n).join(', ')}${t.length > n ? ` und ${t.length - n} weitere` : ''}` : ''; };
  const fenster = l => l.offen === 'alles' || !l.tat ? '' : `\nTaten: ${Fo.SCHEIBEN.filter(id => (l.offen[id] || 0) >= Fo.TATEN[id].ziel || l.neu.includes(id)).length} von ${Fo.SCHEIBEN.length}${l.neu.length ? ', neu ' + l.neu.map(Fo.name).join(', ') : ''}`;
  const kurz = l => `Nacht ${l.nr}, ${l.f}, ${G.Heldin.GRADE[l.grad].name}${l.offen === 'alles' ? ' (alles offen)' : ''}, ${Math.floor(l.t / 60)}.${String(l.t % 60).padStart(2, '0')} min, ${{ sieg: 'gewonnen', tot: 'gefallen', auf: 'aufgegeben', fehler: 'Fehler' }[l.aus]}, Stufe ${l.stufe}, ${l.besiegt} besiegt${fenster(l)}${umgestellt(l)}`;

  G.Protokoll = { neu, schritt, karte, regler, ende, lesen, kurz };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
