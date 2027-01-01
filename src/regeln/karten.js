// Was die Zauberin in der Nacht wählt. Vier Quellen, jede gibt etwas anderes:
//   Aufstieg: weckt einen Zauber oder hebt ihn eine Stufe     Truhe: setzt eine Linse in einen Zauber     Fenster: entwickelt einen reifen Zauber     Beute eines glühenden Anführers: zwei Stufen für einen Zauber
// Mögliche Karten in S.wahl: feuerball: wecken oder Stufe     sternenfall: Evolution     bannlinse:feuerball: Linse     *heilung, *gold, *sog: Gaben
(function (G) {
  'use strict';
  const Z = G.Zufall, F = G.Feld, { Zauber, Linsen, Regie, Funde, Heldin, Fortschritt } = G, { ZAUBER, LISTE, EVOLUTIONEN, PLAETZE } = Zauber;
  const GABEN = ['*heilung', '*gold', '*sog'], AUS = ['aufstieg', 'truhe', 'fenster', 'beute'];
  function karteLesen(id) {
    if (typeof id !== 'string') return null;
    if (GABEN.includes(id)) return { art: 'gabe', id };
    const [linse, von, mehr] = id.split(':');
    if (von !== undefined) return mehr === undefined && Object.hasOwn(Linsen.LINSEN, linse) && Object.hasOwn(ZAUBER, von) ? { art: 'linse', id: linse, von } : null;
    if (Object.hasOwn(ZAUBER, id)) return { art: 'rang', id, von: id };
    return Object.hasOwn(EVOLUTIONEN, id) ? { art: 'evo', id, von: EVOLUTIONEN[id].von } : null;
  }
  // ---------- Zustand ----------
  const wach = S => LISTE.filter(id => S.raenge[id]);
  // Das Fenster der Zauberin: Jede Nacht beginnt mit vier Feldern. Im ersten Level kommt mit der dritten Evolution ein fünftes dazu, damit spät in der Nacht noch etwas zu wählen ist (vom Nutzer).
  // In den nächsten setzen der zweite und der dritte besiegte Anführer je eines ein. Was dann erst erwacht, beginnt höher, damit es noch mithält
  const plaetze = S => { const g = Heldin.GRADE[S.grad]; return Math.min(g.plaetze, PLAETZE.anfang + (g.ab ? +(Object.keys(S.evo).length >= g.ab) : Math.max(0, S.anfuehrer - 1))); };
  const platzFrei = S => wach(S).length < plaetze(S);
  const beginnrang = S => 1 + plaetze(S) - PLAETZE.anfang;
  const grenze = (S, id) => Zauber.grenze(S.evo[id]);
  const form = (S, id) => S.evo[id] || id;
  const zauberwerte = (S, W, id) => Zauber.werte(form(S, id), S.raenge[id], W, S.linse[id]);
  // Ein Fenster, an dem sie noch wählen muss
  const amFenster = S => S.orte.find(o => o.art === 'fenster' && o.ganz && !o.birgt);

  // ---------- Auslegen ----------
  // alt: die Karten, die beim Neumischen gerade dalagen. Sie kommen nur wieder, wenn es nichts anderes mehr gibt
  const frisch = (l, alt) => { const n = l.filter(id => !alt.includes(id)); return n.length ? n : l; };
  const ziehen = (S, l, wahl, alt, gewicht) => { if (!l.length) return; const f = frisch(l, alt), id = gewicht ? Z.gewichtet(S, f, gewicht) : Z.waehle(S, f); l.splice(l.indexOf(id), 1); wahl.push(id); };
  function auslegen(S, wahl, aus, gaben) {
    if (gaben) for (const g of GABEN) if (wahl.length < 3) wahl.push(g);
    for (let i = wahl.length - 1; i > 0; i--) { const j = Z.ganz(S, 0, i); [wahl[i], wahl[j]] = [wahl[j], wahl[i]]; }
    S.wahl = wahl; S.aus = aus; S.phase = 'karten';
  }
  const staerkbar = S => wach(S).filter(id => S.raenge[id] < grenze(S, id)), weckbar = stand => platzFrei(stand.nacht) ? Fortschritt.offen(stand.profil, 'zauber').filter(id => !stand.nacht.raenge[id]) : [];
  // Aufstieg: Solange ein Platz frei ist, weckt mindestens eine Karte einen Zauber. Eine weitere stärkt sicher einen der beiden, die schon am
  // weitesten sind, damit man auf eine Evolution hinarbeiten kann. Der Rest ist Glück. n: wie viele, mit Glück vier
  function aufstiegLegen(stand, n, alt = []) {
    const S = stand.nacht, wecken = weckbar(stand), staerker = staerkbar(S).sort((a, b) => S.raenge[b] - S.raenge[a]);
    let wahl = []; n = n || (Z.chance(S, S.W.vierte) ? 4 : 3);
    ziehen(S, wecken, wahl, alt);
    if (staerker.length) { const id = Z.waehle(S, frisch(staerker.slice(0, 2), alt)); staerker.splice(staerker.indexOf(id), 1); wahl.push(id); }
    while (wahl.length < n && (staerker.length || wecken.length)) ziehen(S, staerker.length && (!wecken.length || Z.chance(S, 0.6)) ? staerker : wecken, wahl, alt);
    // Hebt eine Karte einen Zauber auf die letzte Stufe, glühen die anderen, siehe unten. Dann liegt alles da, was noch steigen kann, und ein schlafender Zauber, wenn ein Platz frei ist
    if (wahl.some(id => vorReif(S, id))) { const alle = staerkbar(S); wahl = alle.concat(wahl.filter(id => !S.raenge[id])).slice(0, Math.max(n, alle.length + 1)); }
    auslegen(S, wahl, 'aufstieg', true);
  }
  // Jede offene Linse für jeden wachen Zauber, außer der, die schon darin steckt
  const passend = stand => wach(stand.nacht).flatMap(id => Fortschritt.offen(stand.profil, 'linse').filter(x => stand.nacht.linse[id] !== x).map(x => x + ':' + id));
  // Truhe: drei verschiedene Linsen, am ehesten für Zauber, die noch keine haben. Haben alle eine, liegt eine Gabe dabei. Eine neue ersetzt die alte
  // Hat ein schlafender Anführer die Linse bewacht (S.bewacht), steht sie fest, und man wählt ihren Zauber: Es liegen alle wachen da. Neu mischen tauscht sie gegen eine andere
  function truheLegenKarten(stand, alt = []) {
    const S = stand.nacht, wahl = []; let l = passend(stand); const alle = wach(S).every(id => S.linse[id]), n = alle ? 2 : 3, fest = S.bewacht.length && !Heldin.schalter(stand, 'linsenwahl');
    if (fest) {
      if (alt.length) S.bewacht[0] = Z.waehle(S, andereLinsen(stand));
      l = l.filter(k => k.split(':')[0] === S.bewacht[0]); auslegen(S, alle || !l.length ? l.concat(GABEN[0]) : l, 'truhe', false); return;
    }
    if (Heldin.schalter(stand, 'linsenwahl')) { S.wahl = alle ? l.concat(GABEN[0]) : l; S.aus = 'truhe'; S.phase = 'karten'; return; }   // zum Testen: jede Linse für jeden Zauber
    while (wahl.length < n && l.length) {
      ziehen(S, l, wahl, alt, k => S.linse[k.split(':')[1]] ? 1 : 5);
      const [linse, id] = wahl[wahl.length - 1].split(':'), andere = l.filter(k => k.split(':')[0] !== linse), noch = andere.filter(k => k.split(':')[1] !== id); l = noch.length ? noch : andere;
    }
    auslegen(S, wahl, 'truhe', true);
  }
  // Liegt gerade alles da, statt weniger Karten? Gilt, bis gewählt ist, auch wenn der Schalter inzwischen aus ist
  const freieTruhe = S => S.aus === 'truhe' && S.wahl.length > PLAETZE.hoechst + 1;
  // Welche Linsen könnten statt der bewachten daliegen? Jede offene, die noch in einen wachen Zauber passt
  const andereLinsen = stand => [...new Set(passend(stand).map(k => k.split(':')[0]))].filter(l => l !== stand.nacht.bewacht[0]);
  // Fenster: beide Evolutionen eines reifen Zaubers, dazu eine eines zweiten, wenn es einen gibt
  function fensterLegenKarten(stand, alt = []) {
    const S = stand.nacht, reif = Regie.reif(S), wahl = [], neu = e => Heldin.kennt(stand, e) ? 1 : 2, l = reif.flatMap(id => ZAUBER[id].evolutionen);
    ziehen(S, l, wahl, alt, neu); const von = EVOLUTIONEN[wahl[0]].von, andere = l.filter(e => EVOLUTIONEN[e].von !== von); wahl.push(l.find(e => EVOLUTIONEN[e].von === von)); if (andere.length) ziehen(S, andere, wahl, alt, neu);
    auslegen(S, wahl, 'fenster', false);
  }
  // Beute des glühenden Anführers: alle wachen Zauber, die noch glühen können
  const beuteLegen = stand => { const S = stand.nacht; auslegen(S, gluehbar(S), 'beute', false); };
  // Steht noch eine Auswahl aus? Erst das Fenster, dann die Beute, damit kein Aufstieg sie vorher entwertet, dann Aufstiege, dann Truhen
  function weiter(stand) {
    const S = stand.nacht;
    if (amFenster(S)) fensterLegenKarten(stand); else if (S.beute > 0 && gluehbar(S).length) beuteLegen(stand); else if (S.offen > 0) aufstiegLegen(stand); else if (S.truhen > 0) truheLegenKarten(stand); else { S.wahl = null; S.aus = ''; S.phase = 'lauf'; }
  }

  // ---------- Wählen ----------
  // Nachglühen (vom Nutzer): Liegt beim Aufstieg eine Karte da, die einen Zauber auf die letzte Stufe hebt, glühen die anderen Zauber und bringen zwei Stufen. So wählt man zwischen
  // einer Evolution jetzt und zwei Stufen für einen anderen. Glühen kann ein Zauber nur bis Stufe 5 (vom Nutzer), sonst spränge er selbst auf die letzte Stufe und wäre immer die bessere Karte. Es ergibt sich aus den Karten, die daliegen, und endet mit der Wahl
  // Die Beute eines glühenden Anführers glüht immer
  const vorReif = (S, id) => S.raenge[id] === Zauber.REIF - 1, kannGluehen = (S, id) => !!ZAUBER[id] && (S.raenge[id] || 0) + 2 < Zauber.REIF, gluehbar = S => wach(S).filter(id => kannGluehen(S, id));
  const glueht = (S, id) => kannGluehen(S, id) && (S.aus === 'beute' || S.aus === 'aufstieg' && (S.wahl || []).some(x => vorReif(S, x)));
  const gluehende = S => (S.wahl || []).map((_, i) => i).filter(i => glueht(S, S.wahl[i]));
  // Stufen, Evolutionen und Linsen, wie sie nach Wahl der Karte wären. Eine Evolution ist sofort fertig
  function mitKarte(S, id) {
    const k = karteLesen(id), n = {}; for (const f of ['raenge', 'evo', 'linse']) n[f] = Object.assign({}, S[f]);
    if (k.art === 'rang') n.raenge[id] = (n.raenge[id] ? n.raenge[id] + 1 : beginnrang(S)) + (glueht(S, id) ? 1 : 0); else if (k.art === 'evo') { n.evo[k.von] = id; n.raenge[k.von] = Zauber.HOECHSTRANG; } else if (k.art === 'linse') n.linse[k.von] = k.id;
    return n;
  }
  // Für die Oberfläche: Werte des Zaubers vor und nach der Wahl. vorher ist null, wenn er noch schläft
  function vorschau(stand, id) {
    const S = stand.nacht, k = karteLesen(id), n = mitKarte(S, id);
    return { form: form(n, k.von), rang: n.raenge[k.von], vorher: S.W.zauber[k.von] || null, nachher: zauberwerte(n, S.W, k.von) };
  }
  // Der Augenblick der Verwandlung stößt alles um sie herum fort und schützt sie kurz
  const WUCHT = { weit: 290, stoss: 110, schutz: 1.2 };
  function verwandelt(S) { S.schon = Math.max(S.schon, WUCHT.schutz); for (const e of S.gegner) if (e.leben > 0 && F.laenge(e.x - S.x, e.y - S.y) < WUCHT.weit) F.stossen(e, S.x, S.y, WUCHT.stoss); }
  // Aus einem Zauber wird seine Evolution. Räumt auf, was die alte Gestalt noch im Feld hat
  function entwickeln(stand, id) {
    const S = stand.nacht, P = stand.profil, { von } = EVOLUTIONEN[id], vorher = S.W.zauber[von];
    Object.assign(S, mitKarte(S, id)); S.wirkungen = S.wirkungen.filter(p => p.id !== von); S.folge[von] = 0; verwandelt(S);
    if (Object.keys(S.evo).length === 1 && !P.erste[von]) { P.erste[von] = true; S.tat.erste = 1; }
    G.Nacht.werteNeu(stand); G.Wirken.gleich(S, von, vorher);
  }
  // Wann zünde ich? Die Frage des ersten Levels, sie gilt in allen: Die Evolution vom Fenster wartet in S.hand, bis die Spielerin sie zündet. Das fegt das Feld frei. Gewöhnliche Gegner fallen wie sonst auch,
  // Anführer, Wächter, Endgegner und Sarg bleiben. Ihr Leben zählt nicht als Schaden des Zaubers, sonst sähe er in der Auswertung stärker aus, als er ist
  function zuenden(stand, id, ev) {
    const S = stand.nacht, i = S.hand.indexOf(id), vorher = plaetze(S); if (i < 0) return;
    S.hand.splice(i, 1); entwickeln(stand, id);
    const nah = o => F.laenge(o.x - S.x, o.y - S.y) < WUCHT.weit; for (const e of S.gegner) if (e.leben > 0 && !e.elite && e.art !== 'engel' && e.art !== 'sarg' && nah(e)) e.leben = 0;
    S.feind = S.feind.filter(p => !nah(p)); ev.push({ a: 'gezuendet', id, element: EVOLUTIONEN[id].element, weit: WUCHT.weit, platz: plaetze(S) > vorher });
  }
  function waehlen(stand, i) {
    const S = stand.nacht, P = stand.profil;
    if (!S || S.phase !== 'karten' || !S.wahl[i]) return false;
    const id = S.wahl[i], k = karteLesen(id), vorher = S.W.zauber[k.von];
    if (k.art === 'evo') {
      amFenster(S).birgt = id; if (!P.entdeckt[id]) { P.entdeckt[id] = true; S.entdeckt.push(id); }
      S.hand.push(id); weiter(stand); return true;
    }
    if (id === '*heilung') Funde.heilen(S, S.W.leben);
    else if (id === '*gold') S.gold += Funde.lohn(S, Funde.GOLD.gabe);
    else if (id === '*sog') Funde.heranziehen(S);
    else Object.assign(S, mitKarte(S, id));
    if (S.aus === 'truhe') { S.truhen--; S.bewacht.shift(); if (k.art === 'linse') S.ladung[k.von] = 0; } else if (S.aus === 'beute') S.beute--; else S.offen--;   // die alte Linse nimmt ihre Funken mit
    G.Nacht.werteNeu(stand); if (k.art === 'rang') G.Wirken.gleich(S, k.von, vorher); weiter(stand);
    return true;
  }
  // Gibt es andere Karten als die, die gerade daliegen? Sonst lässt sich nicht mischen
  function andereKarten(stand) {
    const S = stand.nacht, l = S.aus === 'beute' ? [] : S.aus === 'fenster' ? Regie.reif(S).flatMap(id => ZAUBER[id].evolutionen) : S.aus === 'truhe' ? S.bewacht.length && !freieTruhe(S) ? andereLinsen(stand) : passend(stand) : staerkbar(S).concat(weckbar(stand));
    return l.some(id => !S.wahl.includes(id));
  }
  function mischen(stand) {
    const S = stand.nacht;
    if (!S || S.phase !== 'karten' || S.mischen < 1 || !andereKarten(stand)) return false;
    const alt = S.wahl; S.mischen--;
    if (S.aus === 'fenster') fensterLegenKarten(stand, alt); else if (S.aus === 'truhe') truheLegenKarten(stand, alt); else aufstiegLegen(stand, Math.max(3, alt.length), alt);   // eine vierte Karte bleibt
    return true;
  }

  G.Karten = { GABEN, AUS, glueht, gluehende, gluehbar, karteLesen, wach, plaetze, platzFrei, beginnrang, grenze, form, zauberwerte, amFenster, staerkbar, weckbar, aufstiegLegen, truheLegenKarten, freieTruhe, fensterLegenKarten, weiter, mitKarte, vorschau, waehlen, zuenden, andereKarten, mischen };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
