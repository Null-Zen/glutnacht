// Alle Masken als HTML-Text: Lager, Ausrüstung, Zauberbaum, Händlerin mit Talenten, Regeln, Fenster in der Nacht.
// Knöpfe tragen data-tat="name:wert"; was sie tun, steht in app.js.
(function (G) {
  'use strict';
  const Gr = G.Grafik, Zb = G.Zauber, { ZAUBER, LISTE, WEGE, ALLES, AESTE, HOECHSTRANG } = Zb, { TALENTE } = G.Talente, Ta = G.Talente, H = G.Heldin, Be = G.Beute, N = G.Nacht;
  const speicher = {};
  const uri = (k, fn) => speicher[k] || (speicher[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fn()));
  const img = (k, fn, b, h, kl, alt) => `<img src="${uri(k, fn)}" width="${b}" height="${h}" alt="${alt || ''}" draggable="false"${kl ? ` class="${kl}"` : ''}>`;
  const klein = (n, g) => img('k' + n, () => Gr.klein(n), g, g);
  const medaillon = (id, g, matt) => img('m' + id + (matt ? 1 : 0), () => Gr.medaillon(id, ALLES[id] && ALLES[id].ast, matt), g, g);
  const fenster = (d, b) => img('f' + d.guete + Be.BASEN[d.basis].bild, () => Gr.fenster(d.guete, Be.BASEN[d.basis].bild), b, b * 1.25);
  const figur = (n, h) => { const [w, k] = Gr.masse(n); return img('g' + n, () => Gr.figur(n), Math.round(w * h / k), h); };
  const zeit = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const zahl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
  const pz = x => Math.round(x * 100) + '\u00a0%';
  const sicher = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const knopf = (tat, text, kl, aus) => `<button class="knopf ${kl || ''}" data-tat="${tat}"${aus ? ' disabled' : ''}>${text}</button>`;
  const PLATZBILD = { waffe: 'stab', nebenhand: 'kugel', kopf: 'kapuze', leib: 'robe', haende: 'handschuhe', guertel: 'guertel', fuesse: 'stiefel', amulett: 'amulett', ring1: 'ring', ring2: 'ring' };

  const liste = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1];
  // Ist das Stück stärker als das Angelegte?
  const besser = (P, d) => { const v = P.angelegt[H.platzFuer(P, d)]; return !v || Be.macht(d) > Be.macht(v); };
  const anzahlBesser = P => P.rucksack.filter(d => besser(P, d)).length;

  // ---------- Lager ----------
  function lager(stand, A) {
    const P = stand.profil, r = A.reiter;
    const inhalt = { nacht: start, ausruestung, zauber, haendlerin, mehr }[r](stand, A);
    const reiter = [['nacht', 'Nacht', klein('glut', 34), 0], ['ausruestung', 'Beute', img('dkrone', () => Gr.ding('krone'), 34, 34), anzahlBesser(P)], ['zauber', 'Zauber', img('zg', () => Gr.huelle(48, 48, Gr.ZEICHEN['*zauber']()), 34, 34), P.punkte],
      ['haendlerin', 'Händlerin', klein('gold', 34), 0], ['mehr', 'Mehr', img('dbuch', () => Gr.ding('buch'), 34, 34), 0]];
    return `<section class="reiter-inhalt r-${r}">${inhalt}</section><nav class="leiste">${reiter.map(([id, n, b, z]) =>
      `<button data-tat="reiter:${id}"${id === r ? ' aria-current="page"' : ''}>${b}<span>${n}</span>${z ? `<em>${z}</em>` : ''}</button>`).join('')}</nav>`;
  }
  function kopfzeile(P, titel) {
    return `<header class="kopf"><h2>${titel}</h2><p>${klein('gold', 24)}<b>${zahl(P.gold)}</b></p></header>`;
  }
  function start(stand, A) {
    const P = stand.profil, S = stand.nacht;
    const grade = H.GRADE.map(g => {
      const zu = g.id > P.freierGrad;
      return `<button class="grad" data-tat="grad:${g.id}"${zu ? ' disabled' : ''}${g.id === P.grad ? ' aria-pressed="true"' : ''}>${g.name}<small>${zu ? 'verschlossen' : g.id === 0 ? 'zum Lernen' : 'Beute +' + g.beute + ' Stufen'}</small></button>`;
    }).join('');
    return `${A.fassungNeu ? `<button class="neufassung" data-tat="erneuern">Neue Fassung – tippen</button>` : ''}
      <div class="titel">${img('titel', () => Gr.titel(400, 520), 400, 520)}<h1>Glutnacht</h1></div>
      <div class="stufe"><b>Stufe ${P.stufe}</b><span class="balken"><i style="width:${P.stufe >= H.HOECHSTSTUFE ? 100 : P.erfahrung / H.bedarf(P.stufe) * 100}%"></i></span><span class="gold">${klein('gold', 22)}${zahl(P.gold)}</span></div>
      ${S ? `<div class="unterfuss">${knopf('fortsetzen', `Weiter bei ${zeit(S.zeit / N.SCHRITTE)}`, 'glut')}${knopf('frage:aufgeben', 'Nacht aufgeben', 'still')}</div>`
        : `<div class="grade">${grade}</div><div class="unterfuss">${knopf('los', 'In die Nacht', 'glut')}</div>`}`;
  }

  // ---------- Ausrüstung ----------
  function zelle(P, d, tat, frisch) {
    return `<button class="zelle g${d.guete}${frisch ? ' frisch' : ''}" data-tat="${tat}" aria-label="${sicher(d.name)}">${fenster(d, 56)}${tat.startsWith('ding') && besser(P, d) ? '<i class="auf"></i>' : ''}</button>`;
  }
  function ausruestung(stand, A) {
    const P = stand.profil, W = stand.nacht ? stand.nacht.W : H.werte(P);
    const platz = p => P.angelegt[p] ? zelle(P, P.angelegt[p], 'platz:' + p)
      : `<button class="zelle leer" data-tat="leer:${p}" aria-label="${Be.PLAETZE[p].name}, leer">${img('l' + PLATZBILD[p], () => Gr.fenster(0, PLATZBILD[p]), 56, 70)}</button>`;
    const w = [['Leben', zahl(W.leben)], ['Schutz', pz(H.schutz(W.ruestung))], ['Zauberschaden', '+' + pz(W.schaden)], ['Zaubertempo', '+' + pz(W.zaubertempo)], ['Volltreffer', pz(W.krit)], ['Lauftempo', '+' + pz(W.tempo)]];
    const sortiert = P.rucksack.slice().sort((a, b) => b.guete - a.guete || Be.macht(b) - Be.macht(a));
    const weg = H.entbehrlich(P);
    return `${kopfzeile(P, 'Ausrüstung')}
      <div class="puppe"><div>${['waffe', 'haende', 'guertel', 'ring1'].map(platz).join('')}</div>
        <div class="mitte"><div class="oben">${platz('kopf')}${platz('amulett')}</div>${figur('zauberin', 132)}<dl>${w.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>
        <div>${['nebenhand', 'leib', 'fuesse', 'ring2'].map(platz).join('')}</div></div>
      <div class="zeile"><h3>Rucksack <small>${P.rucksack.length} von ${H.RUCKSACK}</small></h3>${weg.length ? knopf('frage:aufraeumen', 'Aufräumen', 'still klein') : ''}</div>
      <div class="raster rollen" data-rolle="rucksack">${sortiert.map(d => zelle(P, d, 'ding:' + d.nr, A.frisch === d.nr)).join('') || '<p class="leerhinweis">Noch leer. Anführer und Truhen geben die beste Beute her.</p>'}</div>`;
  }
  // Karte eines Stücks, auf Wunsch mit Vergleich zum Angelegten
  function dingkarte(d) {
    const b = Be.BASEN[d.basis], e = d.einzel && Be.EINZEL[d.einzel];
    return `<div class="dingkarte g${d.guete}">${fenster(d, 100)}<div><h3>${sicher(d.name)}</h3><p class="art">${b.name === d.name ? Be.ARTEN[b.art] : b.name}, ${Be.GUETE[d.guete].name.toLowerCase()}</p>
      <ul>${Object.entries(Be.summe(d)).map(([k, v]) => `<li>${Be.wertText(k, v)}</li>`).join('')}</ul>${e ? `<p class="wirkung">${e.text}</p><p class="spruch">${e.spruch}</p>` : ''}</div></div>`;
  }
  function vergleich(neu, alt) {
    if (!alt) return '<p class="vergleich"><b>Dieser Platz ist noch frei.</b></p>';
    const a = Be.summe(neu), b = Be.summe(alt), z = [];
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const u = Be.runden(k, (a[k] || 0) - (b[k] || 0)); if (u) z.push(`<li class="${u > 0 ? 'plus' : 'minus'}">${Be.wertText(k, u)}</li>`); }
    if (alt.einzel) z.push(`<li class="minus">Verliert: ${Be.EINZEL[alt.einzel].text}</li>`);
    return `<div class="vergleich"><b>Statt ${sicher(alt.name)}:</b><ul>${z.join('') || '<li>Kein Unterschied</li>'}</ul></div>`;
  }
  function blatt(stand, A) {
    const P = stand.profil, b = A.blatt;
    if (!b) return '';
    let i = '';
    if (b.art === 'ding' || b.art === 'wagnis') {
      const d = P.rucksack.find(x => x.nr === b.nr); if (!d) return '';
      // Ringe: zwischen linker und rechter Hand umschalten, Vergleich und „Anlegen“ gelten für die gewählte Seite
      const ringe = Be.BASEN[d.basis].art === 'ring' && (P.angelegt.ring1 || P.angelegt.ring2), zu = ringe && b.seite || H.platzFuer(P, d);
      const seiten = !ringe ? '' : `<div class="seiten" role="group" aria-label="Vergleichen mit">${[['ring1', 'Links'], ['ring2', 'Rechts']].map(([p, n]) => `<button data-tat="seite:${p}"${p === zu ? ' aria-pressed="true"' : ''}>${P.angelegt[p] ? fenster(P.angelegt[p], 32) : ''}<span>${n}${P.angelegt[p] ? '' : ' (frei)'}</span></button>`).join('')}</div>`;
      i = `${b.art === 'wagnis' ? '<p class="oberzeile">Die Händlerin schlägt das Tuch zurück:</p>' : ''}${dingkarte(d)}${vergleich(d, P.angelegt[zu])}${seiten}<div class="knoepfe">${knopf(`anlegen:${d.nr}:${zu}`, 'Anlegen', 'glut')}</div>
        <div class="knoepfe">${knopf('verkaufen:' + d.nr, `Verkaufen für ${zahl(Be.preis(d))} Gold`, 'still')}${knopf('zu', 'Behalten', 'still')}</div>`;
    } else if (b.art === 'platz') {
      const d = P.angelegt[b.platz]; if (!d) return '';
      i = `${dingkarte(d)}<div class="knoepfe">${knopf('ablegen:' + b.platz, 'Ablegen', 'still', P.rucksack.length >= H.RUCKSACK)}${knopf('zu', 'Schließen', 'still')}</div>`;
    } else if (b.art === 'frage') {
      const F = {
        aufgeben: ['Nacht aufgeben?', 'Deine Beute und die Hälfte des Goldes behältst du.', 'aufgeben', 'Aufgeben'],
        umlernen: ['Alles vergessen?', `Du bekommst ${H.verteilt(P)} Zauberpunkte zurück${H.umlernPreis(P) ? ` und zahlst ${H.umlernPreis(P)} Gold` : ''}.`, 'umlernen', 'Vergessen'],
        aufraeumen: ['Rucksack aufräumen?', (() => { const w = H.entbehrlich(P); return `${w.length === 1 ? 'Ein Stück ist schwächer' : w.length + ' Stücke sind schwächer'} als das, was du trägst. Verkauf bringt ${zahl(w.reduce((s, d) => s + Be.preis(d), 0))} Gold. Meisterliches und Sagenhaftes bleibt.`; })(), 'aufraeumen', 'Verkaufen'],
        neues: ['Dein Zauberbaum ist neu', `${b.schlaf ? 'Zauber schlafen jetzt zu Beginn der Nacht. Mit einem fängst du an, die anderen weckst du beim Aufstieg. Bei der Händlerin gibt es Talente, die immer wirken.</p><p>' : ''}Es gibt nur noch sechs Grundzauber. Jeder zweite besiegte Anführer hinterlässt einen Splitter. Damit entwickelt sich einer in der Nacht auf einem von zwei Wegen. Die alten Zauber findest du dort wieder.</p><p>Wege schaltest du mit Gold dauerhaft frei.${Object.keys(P.wege).length ? ' Schon gelernte sind offen: ' + liste(Object.keys(P.wege).map(w => WEGE[w].name)) + '.' : ''}</p><p>Alle Zauberpunkte hast du zurück und kannst sie neu verteilen.`, '', ''],
        loeschen: ['Spielstand löschen?', 'Stufe, Zauber, Beute und Gold sind dann weg. Das lässt sich nicht rückgängig machen.', 'loeschen', 'Endgültig löschen']
      }[b.was];
      i = `<h3 class="frage">${F[0]}</h3><p>${F[1]}</p><div class="knoepfe">${F[2] ? knopf(F[2], F[3], b.was === 'loeschen' ? 'gefahr' : 'glut') + knopf('zu', 'Zurück', 'still') : knopf('zu', 'Verstanden', 'glut')}</div>`;
    }
    return `<div class="schleier" data-tat="zu"></div><div class="blatt rollen${b.seite ? ' ruhig' : ''}" role="dialog" aria-modal="true">${i}</div>`;
  }

  // ---------- Zauberbaum ----------
  // Rundes Fenster: innen die sechs Grundzauber, außen ihre Wege. Im Lager leuchtet, was gelernt oder offen ist, in der Nacht, was wach ist
  function zauber(stand, A) {
    const P = stand.profil, S = stand.nacht, inNacht = A.ansicht === 'nacht' && S;
    const r = inNacht ? N.gesamtraenge(stand) : P.raenge, W = inNacht ? S.W : H.werte(P);
    const schlaeft = id => inNacht && N.schlaeft(stand, id), rang = id => (schlaeft(id) ? W.voll : W.raenge)[id] || 0;
    const wegAn = w => inNacht ? S.wege[WEGE[w].von] === w : H.wegOffen(P, w), R = Gr.ROSETTE;
    const felder = LISTE.map(id => ({ ast: ZAUBER[id].ast, an: inNacht ? !!S.wach[id] : rang(id) > 0, wege: ZAUBER[id].wege.map(wegAn) }));
    const ort = (winkel, radius, g) => { const w = winkel * Math.PI / 180; return `left:${(R.mitte + Math.cos(w) * radius - g / 2).toFixed(1)}px;top:${(R.mitte + Math.sin(w) * radius - g / 2).toFixed(1)}px`; };
    const wahl = ALLES[A.zauber] ? A.zauber : 'funken';
    const knoten = LISTE.map((id, i) => {
      const z = ZAUBER[id], n = r[id] || 0, traum = schlaeft(id), extra = rang(id) - n, w = i * 60 - 120;
      return `<button class="knoten${n ? ' gelernt' : ''}${traum ? ' schlaeft' : ''}${!inNacht && P.punkte && H.lernbar(id, r) ? ' offen' : ''}" style="${ort(w, R.innen, 62)}" data-tat="zauber:${id}"${wahl === id ? ' aria-pressed="true"' : ''} aria-label="${z.name}, Rang ${rang(id)}${traum ? ', schläft' : ''}">${medaillon(id, 62, !rang(id))}<b>${n || (extra > 0 ? 0 : '')}${extra > 0 ? `<i>+${extra}</i>` : ''}</b></button>`
        + z.wege.map((g, k) => { const offen = H.wegOffen(P, g), an = wegAn(g); return `<button class="knoten weg" style="${ort(w - 15 + k * 30, R.aussen, 52)}" data-tat="zauber:${g}"${wahl === g ? ' aria-pressed="true"' : ''} aria-label="${WEGE[g].name}, Weg von ${z.name}${offen ? '' : ', verschlossen'}">${medaillon(g, 52, !an)}${offen || an ? '' : `<i class="schloss">${img('schloss', () => Gr.huelle(48, 48, Gr.ZEICHEN.schloss()), 24, 24)}</i>`}</button>`; }).join('');
    }).join('');
    return `${inNacht ? '' : `<header class="kopf"><h2>Zauberbaum</h2><p class="punkte">${P.punkte === 1 ? '<b>1</b> Punkt' : `<b>${P.punkte}</b> Punkte`}</p></header>`}
      <div class="baum">${`<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(Gr.rosette(felder))}" width="${R.breite}" height="${R.breite}" alt="" draggable="false">`}${knoten}</div>
      ${inNacht ? `<div class="talentreihe">${Ta.LISTE.map(t => { const n = Ta.rang(t, P.talente, S.talente); return `<span class="${n ? '' : 'aus'}" aria-label="${TALENTE[t].name}, Rang ${n}">${medaillon(t, 38, !n)}<b>${n || ''}</b></span>`; }).join('')}</div>` : ''}
      ${WEGE[wahl] ? weginfo(stand, wahl, inNacht, rang) : zauberinfo(stand, wahl, inNacht, r, W, schlaeft(wahl))}`;
  }
  const werteliste = l => `<ul>${l.map(([k, a, b]) => `<li>${k} ${a != null ? `<b>${a}</b>` : ''}${b != null && b !== a ? `<em>${b}</em>` : ''}</li>`).join('')}</ul>`;
  function zauberinfo(stand, id, inNacht, r, W, traum) {
    const P = stand.profil, z = ZAUBER[id], n = r[id] || 0, frei = H.lernbar(id, r);
    const Wz = traum ? H.werte(P, N.mitKarte(stand, id)) : W;   // schlafende Zauber zeigen, wie sie erwachen
    const jetzt = Wz.raenge[id] ? z.zeilen(Zb.werte(id, Wz)) : null;
    const probe = Object.assign({}, W, { raenge: Object.assign({}, W.raenge, { [id]: (W.raenge[id] || W.alle + W[z.ast + 'rang']) + 1 }) });
    const dann = !traum && frei ? z.zeilen(Zb.werte(id, probe)) : null;
    const zeilen = (dann || jetzt).map(([k, v], i) => [k, jetzt && jetzt[i][1], dann && v]), weg = inNacht && stand.nacht.wege[id];
    return `<div class="zauberinfo rollen a-${z.ast}"><div class="zk"><h3>${z.name}</h3><span>Rang ${n}${Wz.raenge[id] > n ? ` (+${Wz.raenge[id] - n})` : ''} von ${HOECHSTRANG}</span></div><p>${z.text}</p>${traum ? '<p class="syn">Schläft noch. Beim Aufstieg kann eine Karte ihn wecken.</p>' : ''}${werteliste(zeilen)}
      <p class="syn">${weg ? `In dieser Nacht: ${WEGE[weg].name}.` : `Mit dem Splitter eines Anführers: ${z.wege.map(w => WEGE[w].name).join(' oder ')}.`} Je Rang +${pz(Zb.SYNERGIE)} Schaden für ${ZAUBER[z.partner].name}, wenn beide wach sind.</p>
      ${inNacht ? '' : `<div class="knoepfe">${knopf('lernen:' + id, !frei ? 'Höchster Rang' : P.punkte ? (n ? 'Verbessern' : 'Lernen') : 'Keine Punkte übrig', 'glut', !frei || !P.punkte)}${H.verteilt(P) ? knopf('frage:umlernen', H.umlernPreis(P) ? `Vergessen (${H.umlernPreis(P)} Gold)` : 'Vergessen', 'still', P.gold < H.umlernPreis(P)) : ''}</div>`}</div>`;
  }
  // Werte eines Wegs so, als wäre er gerade gewählt, mindestens auf Rang 1
  function wegwerte(P, w, nacht) {
    const g = WEGE[w], W = H.werte(P, nacht), n = Math.max(W.raenge[g.von] || 0, 1);
    return [n, g.zeilen(Zb.werte(w, Object.assign({}, W, { raenge: Object.assign({}, W.raenge, { [g.von]: n }) })))];
  }
  function weginfo(stand, w, inNacht) {
    const P = stand.profil, g = WEGE[w], offen = H.wegOffen(P, w), k = H.wegPreis(P), an = inNacht && stand.nacht.wege[g.von] === w;
    const [n, zeilen] = wegwerte(P, w, inNacht ? { karten: stand.nacht.karten, talente: stand.nacht.talente } : null);
    return `<div class="zauberinfo rollen a-${g.ast}"><div class="zk"><h3>${g.name}</h3><span>${an ? 'gewählt' : offen ? 'offen' : 'verschlossen'}</span></div><p>${g.text}</p>${werteliste(zeilen.map(([a, b]) => [a, b]))}
      <p class="syn">Werte bei Rang ${n}. ${ZAUBER[g.von].name} nimmt diesen Weg in der Nacht mit dem Splitter eines Anführers.</p>
      ${inNacht || offen ? '' : `<div class="knoepfe">${knopf('weg:' + w, `Freischalten für ${zahl(k)} Gold`, 'glut', P.gold < k)}</div>`}</div>`;
  }

  // ---------- Händlerin ----------
  const WARENBILD = { waffe: 'stab', nebenhand: 'kugel', kopf: 'krone', leib: 'robe', haende: 'handschuhe', guertel: 'guertel', fuesse: 'stiefel', amulett: 'amulett', ring: 'ring' };
  function haendlerin(stand) {
    const P = stand.profil, voll = P.rucksack.length >= H.RUCKSACK, leer = P.ware < 1;
    const talente = Ta.LISTE.map(id => {
      const t = TALENTE[id], n = P.talente[id] || 0, k = H.talentPreis(P, id);
      return `<button class="talent" data-tat="talent:${id}"${!k || P.gold < k ? ' disabled' : ''}>${medaillon(id, 52)}<span><b>${t.name}</b><span>${t.was} ${n ? Ta.text(id, n) : ''}${n && k ? ' → ' : ''}${k ? `<strong>${Ta.text(id, n + 1)}</strong>` : ''}</span>
        <span class="unten"><i class="raenge" aria-label="Rang ${n} von ${Ta.KAUFBAR}">${'<u class="an"></u>'.repeat(n)}${'<u></u>'.repeat(Ta.KAUFBAR - n)}</i>${k ? `<em>${klein('gold', 18)}${zahl(k)}</em>` : '<em>voll</em>'}</span></span></button>`;
    }).join('');
    const k = H.wegPreis(P), zu = Zb.WEGLISTE.filter(w => !H.wegOffen(P, w)).length;
    const wege = Zb.WEGLISTE.map(w => { const da = H.wegOffen(P, w); return `<button class="talent a-${WEGE[w].ast}" data-tat="${da ? 'zeigeweg' : 'weg'}:${w}"${!da && P.gold < k ? ' disabled' : ''}>${medaillon(w, 52)}<span><b>${WEGE[w].name}</b><span>für ${ZAUBER[WEGE[w].von].name}</span><span class="unten">${da ? '<em class="da">offen</em>' : `<em>${klein('gold', 18)}${zahl(k)}</em>`}</span></span></button>`; }).join('');
    return `${kopfzeile(P, 'Händlerin')}<div class="rollen"><h3>Talente</h3><p class="einleitung">Wirken immer, vom ersten Schritt an.</p><div class="talente">${talente}</div>
      <h3>Wege <small>${zu ? `noch ${zu} verschlossen` : 'alle offen'}</small></h3><p class="einleitung">Zum Entwickeln in der Nacht. Einmal freigeschaltet, steht ein Weg immer zur Wahl. Jeder macht den nächsten teurer.</p><div class="talente">${wege}</div>
      <h3>Unter dem Tuch <small>${leer ? 'ausverkauft' : P.ware === 1 ? 'noch 1 Stück' : `noch ${P.ware} Stücke`}</small></h3>
      <p class="einleitung">${leer ? 'Nach der nächsten Nacht hat sie wieder etwas.' : 'Was es genau ist, siehst du erst nach dem Bezahlen.'}</p>
      ${voll ? '<p class="warnung">Dein Rucksack ist voll. Verkaufe erst etwas.</p>' : ''}
      <div class="waren">${Object.keys(Be.ARTEN).map(a => { const k = H.wagnisPreis(P, a), b = WARENBILD[a];
        return `<button class="ware" data-tat="wagen:${a}"${P.gold < k || voll || leer ? ' disabled' : ''}>${img('d' + b, () => Gr.ding(b), 56, 56)}<b>${Be.ARTEN[a]}</b><span>${klein('gold', 20)}${zahl(k)}</span></button>`; }).join('')}</div></div>`;
  }

  // ---------- Mehr ----------
  function mehr(stand, A) {
    const P = stand.profil, o = stand.optionen, B = P.bilanz;
    if (A.unter === 'regeln') return `<header class="kopf"><h2>Regeln</h2>${knopf('unter:', 'Zurück', 'still klein')}</header><div class="rollen regeln">${regeln()}</div>`;
    const schalter = (k, t) => `<button class="schalter" role="switch" aria-checked="${!!o[k]}" data-tat="option:${k}"><span>${t}</span><i></i></button>`;
    const gef = Object.keys(Be.EINZEL).filter(id => P.gesehen[id]).length;
    return `<header class="kopf"><h2>Mehr</h2></header><div class="rollen">${knopf('unter:regeln', 'Regeln nachlesen', 'glut')}
      <h3>Einstellungen</h3>${schalter('ton', 'Töne')}${schalter('zahlen', 'Schadenszahlen')}
      <div class="wahlreihe"><span>Gleich zu Gold machen</span><div>${['Nichts', 'Schlichtes', 'bis Verzaubert'].map((t, i) => `<button data-tat="verwerten:${i}"${o.verwerten === i ? ' aria-pressed="true"' : ''}>${t}</button>`).join('')}</div></div>
      <h3>Sagenhaftes <small>${gef} von ${Object.keys(Be.EINZEL).length} gefunden</small></h3>
      <div class="sammlung">${Object.values(Be.EINZEL).map(e => { const da = P.gesehen[e.id], b = Be.BASEN[e.basis].bild; return `<div class="${da ? '' : 'fehlt'}">${img('f' + (da ? 3 : 0) + b, () => Gr.fenster(da ? 3 : 0, b), 62, 78)}<span>${da ? e.name : 'Unentdeckt'}</span></div>`; }).join('')}</div>
      <h3>Bisher</h3><dl class="bilanz"><dt>Nächte</dt><dd>${zahl(B.naechte)}</dd><dt>Überstanden</dt><dd>${zahl(B.siege)}</dd><dt>Längste Nacht</dt><dd>${zeit(B.laengste)}</dd><dt>Gegner besiegt</dt><dd>${zahl(B.besiegt)}</dd></dl>
      <h3>Spielstand</h3><p class="einleitung">Alles wird von selbst auf diesem Gerät gespeichert. Löschst du das Symbol vom Home-Bildschirm, ist auch der Spielstand weg.</p>${knopf('frage:loeschen', 'Spielstand löschen', 'gefahr')}
      <p class="fassung">Glutnacht ${sicher(G.FASSUNG || 'Entwicklung')}</p></div>`;
  }
  function regeln() {
    const g = (n, t) => `<li>${figur(n, 50)}<span>${t}</span></li>`;
    return `<h3>Worum es geht</h3><p>Überstehe eine Nacht in der Burgruine. Nach ${N.DAUER / 60} Minuten reißt der Himmel auf, und der stärkste Gegner kommt herab. Besiegst du ihn, graut der Morgen und die Nacht ist gewonnen.</p>
      <h3>Laufen und zaubern</h3><p>Lege den Finger irgendwo aufs Feld und ziehe in die Richtung, in die du laufen willst. Schon eine kleine Bewegung genügt, die Zauberin läuft immer mit vollem Tempo. Lässt du los, bleibt sie stehen. Zaubern geht von allein. Berühren dich Gegner oder Dornen, verlierst du Leben. Der rote Balken unter der Zauberin zeigt, wie viel noch da ist.</p>
      <h3>Glut und Karten</h3><p>Besiegte Gegner lassen Glut fallen. Ist der Balken oben voll, steigst du auf und wählst eine von drei Karten. Karten gelten nur für diese Nacht. Zweimal je Nacht darfst du neu mischen.</p>
      <h3>Schlafende Zauber</h3><p>Vor der Nacht wählst du einen Zauber. Nur er ist von Anfang an wach. Alle anderen gelernten schlafen, bis du sie mit einer Karte weckst. Dann erwachen sie sofort mit vollem Rang aus Baum und Ausrüstung.</p>
      <p>Solange etwas schläft, weckt mindestens eine der Karten einen Zauber. Die übrigen geben einem wachen Zauber einen Rang, lehren einen neuen oder stärken ein Talent.</p>
      <h3>Entwickeln</h3><p>Jeder zweite besiegte Anführer lässt einen leuchtenden Splitter liegen. Hebst du ihn auf, entwickelst du sofort einen wachen Zauber deiner Wahl, für den ein Weg offen ist. Jeder Grundzauber hat zwei Wege. Sind beide offen, wählst du einen aus. Er gilt bis zum Ende der Nacht und bekommt weiter die Ränge des Grundzaubers.</p>
      <p>Kann sich nichts entwickeln, füllt der Splitter die Hälfte deines Lebens auf und bringt ${N.SPLITTERGOLD} Gold.</p>
      <p>Am Anfang sind alle Wege verschlossen. Du schaltest sie mit Gold dauerhaft frei: bei der Händlerin oder im Zauberbaum. Der erste kostet ${zahl(Zb.WEGPREISE[0])} Gold, jeder weitere mehr.</p>
      <h3>Zauberbaum</h3><p>Nach jeder Nacht bekommt die Zauberin Erfahrung. Jede Stufe bringt einen Zauberpunkt für einen der sechs Grundzauber, und Punkte bleiben dauerhaft. Je mehr Ränge ein Zauber hat, desto stärker erwacht er.</p>
      <p>Mehr als ${HOECHSTRANG} Ränge gibt es nur durch Ausrüstung. Die beiden Zauber eines Elements stärken sich gegenseitig, wenn beide wach sind: je Rang ${pz(Zb.SYNERGIE)} mehr Schaden.</p>
      <h3>Talente</h3><p>Talente wirken immer, ohne dass du sie wecken musst. Bei der Händlerin kaufst du mit Gold bis zu ${Ta.KAUFBAR} Ränge je Talent. In der Nacht geben Karten je ${Ta.JE_KARTE} Ränge dazu, auch für Talente, die du noch nicht hast. Höher als Rang ${Ta.HOECHST} geht es nicht.</p>
      <h3>Beute</h3><p>Ein Lichtstrahl zeigt, wo etwas liegt. Je mehr Strahlen das Fenster hat, desto besser ist das Stück: schlicht, verzaubert, meisterlich, sagenhaft. Sagenhafte Stücke haben eine eigene Wirkung. Der grüne Pfeil bedeutet: vermutlich stärker als das, was du trägst.</p>
      <p>Anlegen kannst du jederzeit, auch mitten in der Nacht: über die Pause oder mit einem Tipp auf die Meldung, die nach dem Aufsammeln unten erscheint. Bei Ringen wählst du, mit welcher Hand du vergleichst und wo du anlegst. Der Rucksack fasst ${H.RUCKSACK} Stücke. Was nicht mehr hineinpasst, wird zu Gold.</p>
      <h3>Truhen und Schreine</h3><p>Pfeile am Rand zeigen den Weg. Truhen geben Beute und Gold. Schreine segnen dich ${N.SEGENSDAUER} Sekunden lang: ${Object.values(N.SEGEN).map(s => s.text.replace(/^(Doppelte|Halber)/, w => w.toLowerCase())).join(', ')}.</p>
      <h3>Wer dich jagt</h3><ul class="arten">${g('daemon', 'Kommt langsam, aber nie allein.')}${g('fledermaus', 'Schnell und zerbrechlich, taucht in Schwärmen auf.')}${g('succubus', 'Hält Abstand. Leuchtet ihre Kugel hell auf, wirft sie gleich einen Dorn.')}${g('gargoyle', 'Aus Stein: zäh, langsam, schlägt hart zu.')}${g('vampir', 'Duckt sich unter seinen Umhang, dann springt er. Weich zur Seite aus.')}${g('engel', 'Wartet am Ende der Nacht. Zeigt er eine rote Bahn, stürmt er gleich los. Bläht er sich auf, fliegt ein Kranz aus Dornen: Lauf durch eine Lücke.')}</ul>
      <h3>Anführer</h3><p>Sie sind größer, golden umrandet und lassen immer Beute fallen, jeder zweite auch einen Splitter. Manche sind besonders schnell oder zäh. Umgibt sie blaues Licht, macht ihre Nähe dich langsam. Umgibt sie violettes Licht, werfen sie ab und zu drei Dornen auf dich. Kurz vorher blähen sie sich auf.</p>
      <h3>Wenn die Nacht endet</h3><p>Beute und Erfahrung behältst du immer. Fällst du oder gibst du auf, bleibt nur die Hälfte des Goldes. Eine gewonnene Nacht öffnet die nächste: ${H.GRADE.map(x => x.name).join(', ')}. Dort sind die Gegner viel stärker und die Beute besser.</p>
      <h3>Händlerin</h3><p>Neben Talenten und Wegen verkauft sie unbekannte Stücke der Art, die du dir aussuchst, mindestens verzaubert. Nach jeder Nacht, die länger als eine Minute dauert, hat sie wieder ${H.WARE} Stücke. Sagenhaftes findest du nur in der Nacht. Verkaufen kannst du im Rucksack, wenn du ein Stück antippst.</p>`;
  }

  // ---------- Fenster in der Nacht ----------
  function anfang() {
    return `<div class="tafel rollen"><h2>Womit beginnst du?</h2><p class="einleitung">Dein erster Zauberpunkt. Wieder vergessen kostet am Anfang nichts.</p><div class="karten">${['funken', 'eisdorn', 'zuckblitz'].map(id => karte(id, 'anfang:' + id, ZAUBER[id].text, [], AESTE[ZAUBER[id].ast].name)).join('')}</div></div>`;
  }
  // Vor der Nacht: Welcher Zauber ist von Anfang an wach? Der von letztem Mal steht oben.
  function beginn(stand) {
    const P = stand.profil, W = H.werte(P), l = N.anfaenge(P).sort((a, b) => (b === P.beginn) - (a === P.beginn));
    return `<div class="tafel rollen"><h2>Womit beginnst du?</h2><p class="einleitung">Dieser Zauber ist von Anfang an wach. Die anderen weckst du beim Aufstieg.</p><div class="karten">${l.map(id => karte(id, 'beginn:' + id, '', ZAUBER[id].zeilen(Zb.werte(id, H.werte(P, { wach: { [id]: true } }))).map(([k, v]) => [k, null, v]).slice(0, 3), 'Rang ' + W.raenge[id])).join('')}</div><div class="knoepfe">${knopf('weiter', 'Zurück', 'still')}</div></div>`;
  }
  const karte = (id, tat, text, zeilen, marke, gr) => {
    const z = ALLES[id];
    return `<button class="karte a-${z ? z.ast : 'gabe'}" data-tat="${tat}">${medaillon(id, gr || 76)}<span class="kt"><b>${z ? z.name : TALENTE[id] ? TALENTE[id].name : { '*heilung': 'Heilung', '*gold': 'Handvoll Gold', '*sog': 'Sog' }[id]}</b><em>${marke}</em>${text ? `<span>${text}</span>` : ''}${zeilen.length ? `<span class="kz">${zeilen.map(([k, a, b]) => `<span>${k} ${a != null ? a + ' → ' : ''}<strong>${b}</strong></span>`).join('')}</span>` : ''}</span></button>`;
  };
  function karten(stand) {
    const S = stand.nacht, P = stand.profil, r = N.gesamtraenge(stand);
    // Beim Entwickeln: erst der Zauber, dann der Weg. Viele Karten werden kleiner, damit alle auf den Bildschirm passen
    const entw = N.entwickelt(S), einer = entw && S.wahl.every(id => WEGE[id] && WEGE[id].von === WEGE[S.wahl[0]].von), viele = S.wahl.length > 4, gr = viele ? 58 : 76;
    const l = S.wahl.map((id, i) => {
      if (id[0] === '+') { const g = id.slice(1); return karte(g, 'karte:' + i, `Zu ${N.offeneWege(stand, g).map(w => WEGE[w].name).join(' oder ')}`, [], 'Rang ' + S.W.raenge[g], gr); }
      if (id[0] === '*') return karte(id, 'karte:' + i, { '*heilung': 'Füllt dein Leben ganz auf.', '*gold': '60 Gold auf die Hand.', '*sog': 'Zieht alle Glut heran, die herumliegt.' }[id], [], 'Gabe');
      const nach = N.mitKarte(stand, id);
      if (TALENTE[id]) { const a = Ta.rang(id, P.talente, S.talente), b = Ta.rang(id, P.talente, nach.talente); return karte(id, 'karte:' + i, '', [[TALENTE[id].was, a ? Ta.text(id, a) : null, Ta.text(id, b)]], 'Talent'); }
      const neu = H.werte(P, nach);
      if (WEGE[id]) return karte(id, 'karte:' + i, WEGE[id].text, einer ? WEGE[id].zeilen(Zb.werte(id, neu)).map(([k, v]) => [k, null, v]).slice(0, 3) : [], einer ? '' : 'für ' + ZAUBER[WEGE[id].von].name, gr);
      // Hat sich der Zauber entwickelt, zeigt die Karte, was der Rang seinem Weg bringt
      const n = r[id] || 0, g = S.wege[id] || id, z = ALLES[g];
      const b = z.zeilen(Zb.werte(g, neu)), a = S.W.raenge[id] ? z.zeilen(Zb.werte(g, S.W)) : null;
      const zeilen = b.map(([k, v], j) => [k, a ? a[j][1] : null, v]).filter(x => x[1] !== x[2]).slice(0, a ? 4 : 3);
      if (N.schlaeft(stand, id)) return karte(id, 'karte:' + i, z.text, [['Rang', null, neu.raenge[id]]].concat(zeilen.slice(0, 2)), 'Erwecken');
      return karte(g, 'karte:' + i, a ? '' : z.text, zeilen, n ? `Rang ${n} → ${n + 1}` : 'Neu');
    });
    if (entw) return `<div class="tafel unten rollen"><h2>${einer ? ZAUBER[WEGE[S.wahl[0]].von].name + ' entwickeln' : 'Splitter'}</h2>${einer ? '' : '<p class="einleitung">Welcher Zauber soll sich für diese Nacht entwickeln?</p>'}<div class="karten${viele ? ' viele' : ''}">${l.join('')}</div>${S.zurueck ? `<div class="knoepfe">${knopf('zurueck', 'Zurück', 'still')}</div>` : ''}</div>`;
    return `<div class="tafel unten rollen"><h2>Aufstieg</h2><div class="karten">${l.join('')}</div><div class="knoepfe">${knopf('mischen', S.mischen ? `Neu mischen (${S.mischen})` : 'Nichts mehr zu mischen', 'still', !S.mischen)}</div></div>`;
  }
  function pause(stand, A) {
    const S = stand.nacht;
    if (A.unter === 'ausruestung') return `<div class="voll r-ausruestung">${ausruestung(stand, A)}<div class="unterfuss">${A.direkt ? knopf('weiter', 'Weiterspielen', 'glut') : knopf('unter:', 'Zurück', 'glut')}</div></div>`;
    if (A.unter === 'baum') return `<div class="voll r-zauber"><header class="kopf"><h2>Diese Nacht</h2></header>${zauber(stand, A)}<div class="unterfuss">${knopf('unter:', 'Zurück', 'glut')}</div></div>`;
    if (A.unter === 'regeln') return `<div class="voll"><header class="kopf"><h2>Regeln</h2></header><div class="rollen regeln">${regeln()}</div><div class="unterfuss">${knopf('unter:', 'Zurück', 'glut')}</div></div>`;
    const b = anzahlBesser(stand.profil);
    return `<div class="tafel rollen"><h2>Pause</h2><p class="einleitung">${zeit(S.zeit / N.SCHRITTE)} von ${zeit(N.DAUER)}, ${H.GRADE[S.grad].name}</p><div class="stapel">${knopf('weiter', 'Weiterspielen', 'glut')}${knopf('unter:ausruestung', 'Ausrüstung' + (b ? ` <em>${b}</em>` : ''), '')}${knopf('unter:baum', 'Zauber dieser Nacht', '')}${knopf('unter:regeln', 'Regeln', '')}${knopf('option:ton', stand.optionen.ton ? 'Töne ausschalten' : 'Töne einschalten', 'still')}${knopf('insLager', 'Ins Lager (Nacht bleibt gespeichert)', 'still')}</div></div>`;
  }
  function ende(stand) {
    const S = stand.nacht, E = S.ergebnis, P = stand.profil;
    const top = Object.entries(S.schadenNach).sort((a, b) => b[1] - a[1]).slice(0, 5), max = top.length ? top[0][1] : 1;
    const stuecke = S.dinge.slice().sort((a, b) => b.guete - a.guete);
    return `<div class="voll ende ${E.sieg ? 'sieg' : ''}"><div class="rollen"><h2>${E.sieg ? 'Der Morgen graut' : 'Die Ruine behält dich'}</h2>
      <p class="einleitung">${E.sieg ? 'Du hast die Nacht überstanden.' : `Du hast ${zeit(S.zeit / N.SCHRITTE)} durchgehalten. Beute und Erfahrung bleiben dir.`}</p>
      ${E.neuerGrad ? `<p class="freigabe">Neu geöffnet: ${H.GRADE[P.freierGrad].name}</p>` : ''}
      <dl class="bilanz"><dt>Besiegt</dt><dd>${zahl(S.besiegt)}</dd><dt>Anführer</dt><dd>${S.anfuehrer}</dd><dt>Gold</dt><dd>+${zahl(E.gold)}</dd><dt>Erfahrung</dt><dd>+${zahl(E.erf)}</dd></dl>
      <div class="stufe"><b>Stufe ${P.stufe}</b><span class="balken"><i style="width:${P.erfahrung / H.bedarf(P.stufe) * 100}%"></i></span></div>
      ${E.auf ? `<p class="freigabe">${E.auf === 1 ? 'Eine Stufe aufgestiegen: 1 neuer Zauberpunkt' : `${E.auf} Stufen aufgestiegen: ${E.auf} neue Zauberpunkte`}</p>` : ''}
      <h3>Beute <small>${stuecke.length}</small></h3>${stuecke.length ? `<div class="raster">${stuecke.map(d => `<div class="zelle g${d.guete}${d.gold ? ' weg' : ''}" title="${sicher(d.name)}">${fenster(d, 56)}</div>`).join('')}</div>` : '<p class="einleitung">Diesmal nichts.</p>'}
      ${top.length ? `<h3>Stärkste Zauber</h3><ul class="staerkste">${top.map(([id, v]) => `<li>${ALLES[id] ? medaillon(id, 34) : klein('dornfeind', 30)}<span><i style="width:${v / max * 100}%"></i><b>${ALLES[id] ? ALLES[id].name : 'Dornen'}</b></span><em>${zahl(v)}</em></li>`).join('')}</ul>` : ''}</div>
      <div class="unterfuss">${knopf('abschluss', 'Ins Lager', 'glut')}</div></div>`;
  }

  G.Masken = { lager, blatt, anfang, beginn, karten, pause, ende, zeit, zahl, klein, fenster, sicher, anzahlBesser };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
