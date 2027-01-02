// Alle Masken als HTML-Text: Lager, Zauberfenster, Händlerin mit Talenten, Regeln, Fenster in der Nacht.
// Knöpfe tragen data-tat="name:wert"; was sie tun, steht in app.js.
(function (G) {
  'use strict';
  const Gr = G.Grafik, Zb = G.Zauber, Ln = G.Linsen, Fo = G.Fortschritt, { ZAUBER, LISTE, EVOLUTIONEN, EVOLISTE, FORMEN, ELEMENTE, ARTEN, REIF, HOECHSTRANG } = Zb, N_PLAETZE = Zb.PLAETZE, { LINSEN } = Ln, { TALENTE } = G.Talente, Ta = G.Talente, H = G.Heldin, N = G.Nacht;
  const speicher = {};
  const uri = (k, fn) => speicher[k] || (speicher[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fn()));
  const img = (k, fn, b, h, kl, alt) => `<img src="${uri(k, fn)}" width="${b}" height="${h}" alt="${alt || ''}" draggable="false"${kl ? ` class="${kl}"` : ''}>`;
  const klein = (n, g) => img('k' + n, () => Gr.klein(n), g, g);
  const medaillon = (id, g, matt) => img('m' + id + (matt ? 1 : 0), () => Gr.medaillon(id, (FORMEN[id] || {}).element, matt, !!EVOLUTIONEN[id]), g, g);
  const figur = (n, h) => { const [w, k] = Gr.masse(n); return img('g' + n, () => Gr.figur(n), Math.round(w * h / k), h); };
  const zeit = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const zahl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
  const pz = x => Math.round(x * 100) + '\u00a0%';
  const sicher = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const knopf = (tat, text, kl, aus) => `<button class="knopf ${kl || ''}" data-tat="${tat}"${aus ? ' disabled' : ''}>${text}</button>`;
  const schalter = (o, k, t, klein) => `<button class="schalter" role="switch" aria-checked="${!!o[k]}" data-tat="option:${k}"><span>${t}${klein ? `<small>${klein}</small>` : ''}</span><i></i></button>`;
  const liste = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1];
  // ---------- Lager ----------
  function lager(stand, A) {
    const P = stand.profil, r = A.reiter;
    const inhalt = { nacht: start, grossfenster, zauber, haendlerin, mehr }[r](stand, A);
    const reiter = [['nacht', 'Nacht', klein('glut', 34)], ['grossfenster', 'Fenster', img('gfz', () => Gr.fensterzeichen(), 34, 34)], ['zauber', 'Zauber', img('zg', () => Gr.huelle(48, 48, Gr.ZEICHEN['*zauber']()), 34, 34)], ['haendlerin', 'Händlerin', klein('gold', 34)], ['mehr', 'Mehr', img('buch', () => Gr.buch(), 34, 34)]];
    return `<section class="reiter-inhalt r-${r}">${inhalt}</section><nav class="leiste">${reiter.map(([id, n, b]) =>
      `<button data-tat="reiter:${id}"${id === r ? ' aria-current="page"' : ''}>${b}<span>${n}</span></button>`).join('')}</nav>`;
  }
  function kopfzeile(P, titel) {
    return `<header class="kopf"><h2>${titel}</h2><p>${klein('gold', 24)}<b>${zahl(P.gold)}</b></p></header>`;
  }
  // So viele Felder zeigt das Fenster eines Levels. Das fünfte im ersten ist eine Überraschung am Ende und erscheint erst, wenn es da ist
  const felderzahl = g => g.ab ? N_PLAETZE.anfang : g.plaetze;
  const levelbild = (g, zu, b) => img('level' + g.id + zu, () => Gr.levelfenster(Object.keys(ELEMENTE).slice(0, felderzahl(g)).map(element => ({ element })), zu), b, b);
  function start(stand, A) {
    const P = stand.profil, S = stand.nacht;
    const grade = H.GRADE.map(g => {
      const zu = !H.gradOffen(P, g.id);
      return `<button class="grad" data-tat="grad:${g.id}"${zu ? ' disabled' : ''}${g.id === P.grad ? ' aria-pressed="true"' : ''} aria-label="Level ${g.id + 1}, ${g.name}, ${felderzahl(g)} Felder${zu ? ', noch verschlossen' : ''}">${levelbild(g, zu, 104)}<b>${g.name}</b></button>`;
    }).join(''), dies = H.GRADE[P.grad];
    return `${A.fassungNeu ? `<button class="neufassung" data-tat="erneuern">Neue Fassung – tippen</button>` : ''}
      <div class="titel">${img('titel', () => Gr.titel(400, 520), 400, 520)}<h1>Glutnacht</h1></div>
      <div class="stufe"><b>Nacht ${P.bilanz.naechte + 1}${P.alles ? ' <small>Alles offen</small>' : ''}</b><span class="gold">${klein('gold', 22)}${zahl(P.gold)}</span></div>
      ${S ? `<div class="unterfuss">${knopf('fortsetzen', `Weiter bei ${zeit(S.zeit / N.SCHRITTE)}`, 'glut')}${knopf('frage:aufgeben', 'Nacht aufgeben', 'still')}</div>`
        : `<div class="grade">${grade}</div><p class="frage-des-levels"><span>${dies.weg}</span><b>Neu: ${dies.frage}</b></p><div class="unterfuss">${knopf('los', 'In die Nacht', 'glut')}</div>`}`;
  }

  const wort = n => ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'][n] || String(n), gross = t => t[0].toUpperCase() + t.slice(1);
  const NEU = `Die Nacht dauert jetzt ${N.DAUER / 60} Minuten und hat fünf Phasen. Am großen Fenster im Lager schaltest du mit Taten Zauber, Linsen und Talente frei.`;
  function blatt(stand, A) {
    const P = stand.profil, b = A.blatt;
    if (!b) return '';
    if (b.was === 'senden') return rahmen(senden(A.paket));
    if (b.was === 'abgeschickt') return rahmen(`<h3 class="frage">Hast du den Eintrag abgeschickt?</h3><p>Erst mit dem grünen Knopf auf der Seite von GitHub ${A.paket.linkIds.length === 1 ? 'ist' : 'sind'} ${naechte(A.paket.linkIds.length)} gesendet.</p><div class="knoepfe">${knopf('gesendet', 'Ja', 'glut')}${knopf('senden', 'Nein', 'still')}</div>`);
    const berichte = G.Auswertung.alle(), offen = b.was === 'loeschen' ? berichte.filter(x => !x.weg).length : 0;
    const F = {
      aufgeben: ['Nacht aufgeben?', `Dein Gold und entdeckte Evolutionen behältst du${Fo.zaehlt(P) ? ', auch für deine Taten zählt die Nacht bis hierher' : ''}.`, 'aufgeben', 'Aufgeben'],
      talente: ['Alle Talente zurücksetzen?', `${H.talentWert(P) ? `Du bekommst das ganze Gold wieder, ${zahl(H.talentWert(P))} Stück, und kannst neu wählen.` : 'Danach kannst du neu wählen.'} Das kostet nichts.${P.geschenkt ? ' Für Talente, die gratis waren, gibt es kein Gold.' : ''}`, 'talenteZurueck', 'Neu wählen'],
      neuanfang: ['Alles neu', NEU + '</p><p>Darum beginnst du von vorne.', '', ''],
      talenteNeu: ['Die Talente sind neu', 'Sie haben andere Werte und Preise. Darum sind alle zurückgesetzt, und dein ganzes Gold ist wieder da. Bei der Händlerin wählst du neu.', '', ''],
      umbau: ['Level 1 ist neu', NEU + '</p><p>Darum beginnst du es von vorne. Dein bisheriger Stand ist nicht weg: Mit „Alles offen“ unter „Mehr“ wechselst du zu ihm und zurück. Eine angefangene Nacht ist damit vorbei.', '', ''],
      unlesbar: ['Ein neuer Anfang', 'Der alte Spielstand war nicht lesbar. Du beginnst neu.', '', ''],
      nachtweg: ['Die Nacht ist vorbei', 'Die angefangene Nacht passt nicht zur neuen Fassung. Gold, Talente und Evolutionen sind noch da.', '', ''],
      berichte: ['Berichte löschen?', `Das Spiel vergisst die Berichte über ${naechte(berichte.length)}. Gold, Talente und Evolutionen bleiben. Was du schon gesendet hast, bleibt auf GitHub.`, 'berichteLoeschen', 'Berichte löschen'],
      loeschen: ['Spielstand löschen?', `Talente, Evolutionen, Taten und Gold sind dann weg, auch der Stand mit „Alles offen“, ebenso die gemerkten Auswertungen deiner letzten Nächte.${offen ? ` Noch nicht gesendet: ${naechte(offen)}.` : ''} Das lässt sich nicht rückgängig machen.`, 'loeschen', 'Endgültig löschen']
    }[b.was];
    const i = `<h3 class="frage">${F[0]}</h3><p>${F[1]}</p><div class="knoepfe">${offen ? knopf('senden', 'Erst senden', 'glut') : ''}${F[2] ? knopf(F[2], F[3], b.was === 'loeschen' || b.was === 'berichte' ? 'gefahr' : 'glut') + knopf('zu', 'Zurück', 'still') : knopf('zu', 'Verstanden', 'glut')}</div>`;
    return rahmen(i);
  }
  // Der Schleier ist ein Knopf, weil Safari das Antippen einer bloßen Fläche nicht meldet
  const rahmen = i => `<button class="schleier" data-tat="zu" aria-label="Schließen"></button><div class="blatt rollen" role="dialog" aria-modal="true">${i}</div>`;
  const naechte = n => n === 1 ? 'eine Nacht' : n + ' Nächte';
  // p: das vorbereitete Paket aus auswertung.js, undefined solange es gepackt wird, null ohne Nächte
  function senden(p) {
    if (!p) return `<h3 class="frage">Auswertung senden</h3><p>${p === null ? 'Es gibt noch keine abgeschlossene Nacht.' : 'Einen Moment, die Nächte werden gepackt.'}</p><div class="knoepfe">${knopf('zu', 'Zurück', 'still')}</div>`;
    const teil = p.linkIds.length, rest = p.ids.length - teil;
    return `<h3 class="frage">Auswertung senden</h3><p>${p.neu ? `Noch nicht gesendet: ${naechte(p.neu)}.` : `Alles ist schon gesendet. Du kannst ${naechte(p.ids.length)} noch einmal senden.`} GitHub öffnet einen fertigen Eintrag, den du nur noch abschickst. Er ist öffentlich und enthält nur Werte aus dem Spiel.${teil && rest ? ` Auf einmal passen ${naechte(teil)} hinein, der Rest danach.` : ''}</p>
      <div class="stapel senden">${teil ? `<a class="knopf glut" href="${sicher(p.link)}" target="_blank" rel="noopener" data-tat="github">Auf GitHub öffnen</a>` : ''}${knopf('kopieren', `Kopieren (${naechte(p.ids.length)})`, '')}${knopf('zu', 'Zurück', 'still')}</div>`;
  }

  // ---------- Das große Fenster ----------
  // Oben das Fenster, jede Scheibe ein Knopf. Darunter steht, welche Tat die angetippte verlangt, wie weit sie ist und was es dafür gibt
  const ding = id => { const a = Fo.art(id); return a === 'zauber' ? { name: ZAUBER[id].name, was: 'Zauber', farbe: ZAUBER[id].element, text: ZAUBER[id].text } : a === 'linse' ? { name: LINSEN[id].name, was: 'Linse', farbe: 'linse', text: LINSEN[id].text } : { name: TALENTE[id].name, was: 'Talent', farbe: 'talent', text: Ta.zeilen(id, 1).map(([n, w]) => `${n} ${w} je Rang`).join(', ') + '. Die Händlerin verkauft es.' }; };
  const tat = id => Fo.TATEN[id].text(Fo.TATEN[id].ziel);
  // Wie weit eine Tat ist. Was nicht über alle Nächte zählt, muss in einer einzigen gelingen
  const standDerTat = (P, id) => { const t = Fo.TATEN[id], n = P.taten[id], w = t.zeit ? zeit : zahl; return `${t.alle ? 'Bisher' : 'Bestwert'} <b>${w(n)}</b> von ${w(t.ziel)}${t.dazu ? ', ' + t.dazu : ''}${t.schon && n < t.ziel && t.schon(P).length ? ': ' + liste(t.schon(P)) : ''}`; };
  function grossfenster(stand, A) {
    const P = stand.profil, frei = Fo.fertig(P).length, alt = A.tatenAlt || P.taten, mond = P.alles || P.freierGrad > 0;
    const bahnen = Fo.FENSTER.map(l => l.map(id => { const n = Fo.TATEN[id].stuecke, da = P.alles ? n : Fo.stuecke(id, P.taten[id]); return Object.assign({ id, n, da, alt: P.alles ? n : Fo.stuecke(id, alt[id] || 0) }, ding(id)); }));
    const MOND = { id: 'mond', name: H.GRADE[1].name, was: 'Level', text: `Öffnet das zweite Level. Mit ihm kommen ${liste(H.GRADE[1].neu.map(Fo.name))}.`, farbe: 'gabe', da: +mond, n: 1 };
    const alle = bahnen.flat().concat(MOND), z = alle.find(x => x.id === A.scheibe) || alle.find(x => x.da < x.n) || alle[0], ganz = z.da === z.n;
    const satz = P.alles ? 'Zum Testen ist alles offen, Taten zählen hier nicht. Unter „Mehr“ wechselst du zurück.' : Fo.voll(P) ? 'Alle Taten sind vollbracht.' : `Jede Scheibe verlangt eine Tat. <b>${frei} von ${Fo.SCHEIBEN.length}</b> leuchten.`;
    const flaeche = (x, ort) => `<button data-tat="scheibe:${x.id}" style="left:${ort[0]};top:${ort[1]};width:${ort[2]};height:${ort[3]}"${x.id === z.id ? ' aria-pressed="true"' : ''}${x === MOND ? ' class="mond"' : ''} aria-label="${x.name}, ${x.da === x.n ? 'frei' : 'verschlossen'}"></button>`;
    return `<header class="kopf mitte"><h2>${H.GRADE[0].name}</h2></header><p class="lage">${satz}</p>
      <div class="gross">${Gr.grossfenster({ bahnen, mond, wahl: z.id })}${bahnen.flatMap((l, b) => l.map((x, i) => flaeche(x, Gr.grossort(b, i)))).join('')}${flaeche(MOND, Gr.grossort())}</div>
      <div class="scheibe a-${ELEMENTE[z.farbe] ? z.farbe : 'gabe'}"><p class="aufgabe">${z === MOND ? 'Besiege den Endgegner.' : tat(z.id)}</p><p class="stand">${ganz ? '<b>Geschafft</b>' : z === MOND ? `Er kommt nach ${N.DAUER / 60} Minuten` : standDerTat(P, z.id)}</p><div class="zk"><h3>${z.name}</h3><span>${z.was}${ganz ? ', frei' : ''}</span></div><p>${z.text}</p></div>`;
  }

  // ---------- Zauberbuch ----------
  // Zwei Seiten, oben umzuschalten: links die Zauber, rechts die Linsen (vom Nutzer).
  // Zauber: ein rundes Fenster, innen die zwölf Zauber, nach Elementen geordnet, außen ihre Evolutionen. Was entdeckt ist, leuchtet
  const RUND = Object.keys(ELEMENTE).flatMap(e => LISTE.filter(id => ZAUBER[id].element === e));
  const artname = z => z.wohin || ARTEN[z.art].name, artzeile = z => `<i class="art">${artname(z)}</i>`;
  function buchkopf(stand, seite) {
    const feld = (id, name, klein) => `<button data-tat="buch:${id}"${seite === id ? ' aria-current="page"' : ''}><b>${name}</b><small>${klein}</small></button>`;
    return `<header class="kopf felder">${feld('zauber', 'Zauber', `${EVOLISTE.filter(e => H.kennt(stand, e)).length} von ${EVOLISTE.length} Evolutionen`)}${feld('linsen', 'Linsen', `${Fo.offen(stand.profil, 'linse').length} von ${Ln.LISTE.length} in Truhen`)}</header>`;
  }
  const linsenraster = (frei, wahl, g) => `<div class="linsen">${Ln.LISTE.map(l => `<button class="linse" data-tat="zauber:${l}"${wahl === l ? ' aria-pressed="true"' : ''} aria-label="${LINSEN[l].name}${frei.includes(l) ? '' : ', noch verschlossen'}">${medaillon(l, g, !frei.includes(l))}<span>${LINSEN[l].name}</span></button>`).join('')}</div>`;
  function linsenseite(stand, A) {
    const P = stand.profil, frei = Fo.offen(P, 'linse'), wahl = LINSEN[A.linse] ? A.linse : Ln.LISTE[0];
    return `${buchkopf(stand, 'linsen')}${linsenraster(frei, wahl, 52)}${linseninfo(P, wahl)}`;
  }
  function zauber(stand, A) {
    if (A.buch === 'linsen') return linsenseite(stand, A);
    const R = Gr.ROSETTE, frei = Fo.offen(stand.profil, 'zauber'), da = e => H.kennt(stand, e), wahl = FORMEN[A.zauber] ? A.zauber : RUND[0], je = 360 / RUND.length;
    const ort = (winkel, radius, g) => { const w = winkel * Math.PI / 180; return `left:${(R.mitte + Math.cos(w) * radius - g / 2).toFixed(1)}px;top:${(R.mitte + Math.sin(w) * radius - g / 2).toFixed(1)}px`; };
    const an = id => wahl === id ? ' aria-pressed="true"' : '';
    const knoten = RUND.map((id, i) => {
      const z = ZAUBER[id], w = i * je - 90;
      return `<button class="knoten" style="${ort(w, R.innen, 46)}" data-tat="zauber:${id}"${an(id)} aria-label="${z.name}${frei.includes(id) ? ', ' + weitwort(stand.profil, id) : ', noch verschlossen'}">${medaillon(id, 42, !frei.includes(id))}${frei.includes(id) ? Gr.phasenrand(Math.min(5, Fo.weit(stand.profil, id)), Fo.weit(stand.profil, id) === Fo.SIEG) : ''}</button>`
        + z.evolutionen.map((e, k) => `<button class="knoten evo" style="${ort(w + (k - 0.5) * je / 2, R.aussen, 42)}" data-tat="zauber:${e}"${an(e)} aria-label="${da(e) ? EVOLUTIONEN[e].name : 'Unbekannte Evolution'} von ${z.name}">${da(e) ? medaillon(e, 42) : medaillon('*unbekannt', 42, true)}</button>`).join('');
    }).join('');
    const felder = RUND.map(id => ({ element: ZAUBER[id].element, zu: !frei.includes(id), evo: ZAUBER[id].evolutionen.map(da) }));
    return `${buchkopf(stand, 'zauber')}
      <div class="baum"><img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(Gr.rosette(felder))}" width="${R.breite}" height="${R.breite}" alt="" draggable="false">${knoten}</div>
      ${EVOLUTIONEN[wahl] ? evoinfo(stand, wahl) : zauberinfo(stand, wahl)}`;
  }
  // Was einem Zauber zur Evolution noch fehlt (vom Nutzer: nur das, kein Rezept). Leer, wenn er so weit ist
  // Wie weit sie kam, wenn sie mit ihm begann: ein Stück je Phase, dahinter der Endgegner
  const weitwort = (P, id) => { const n = Fo.weit(P, id); return n === Fo.SIEG ? 'Endgegner besiegt' : n ? `bis Minute ${N.phasenende(n - 1)}` : 'noch keine Phase überstanden'; };
  const weite = (P, id) => `<p class="syn">Als Startzauber${P.freierGrad ? ' in der ' + H.GRADE[P.grad].name : ''}:</p><div class="weit" role="img" aria-label="${weitwort(P, id)}">${N.PHASEN.map((_, i) => `<i${Fo.weit(P, id) > i ? ' class="an"' : ''}>${zeit(N.phasenende(i) * 60)}</i>`).join('')}<i${Fo.weit(P, id) === Fo.SIEG ? ' class="an"' : ''}>★</i></div>`;
  const fehlt = rang => rang < REIF ? `Evolution: noch ${rang === REIF - 1 ? 'eine Stufe' : REIF - rang + ' Stufen'}` : '';
  const werteliste = l => `<ul>${l.map(([k, a, b]) => `<li>${k} ${a != null ? `<b>${a}</b>` : ''}${b != null && String(b) !== String(a) ? `<em>${b}</em>` : ''}</li>`).join('')}</ul>`;
  // Werte einer Gestalt auf zwei Stufen, mit allen Talenten. Sind sie gleich, stehen sie einmal da
  function spanne(P, id, von, bis) { const W = H.werte(P), a = FORMEN[id].zeilen(Zb.werte(id, von, W)), b = FORMEN[id].zeilen(Zb.werte(id, bis, W)); return werteliste(a.map(([k, v], i) => [k, v, b[i][1]])); }
  const tafelinfo = (element, titel, marke, inhalt) => `<div class="zauberinfo rollen a-${element}"><div class="zk"><h3>${titel}</h3><span>${marke}</span></div>${inhalt}</div>`;
  // Wo es Verschlossenes gibt
  const verschlossen = (P, id) => Fo.istOffen(P, id) ? '' : `<p class="freigabe tat">${Fo.TATEN[id] ? 'Tat: ' + tat(id) : Fo.level(id) > 0 ? `Kommt mit Level ${Fo.level(id) + 1}, ${H.GRADE[Fo.level(id)].name}.` : 'Gibt es bisher nur unter „Alles offen“.'}</p>`;
  function zauberinfo(stand, id) {
    const P = stand.profil, z = ZAUBER[id], da = z.evolutionen.filter(e => H.kennt(stand, e)).map(e => EVOLUTIONEN[e].name);
    return tafelinfo(z.element, z.name, ELEMENTE[z.element].name, `${artzeile(z)}<p>${z.text}</p>${verschlossen(P, id) || weite(P, id)}<p class="syn">${ELEMENTE[z.element].merkmal}</p>${spanne(P, id, 1, REIF)}
      <p class="syn">Werte von Stufe 1 bis ${REIF}. Danach geht es nur mit einer Evolution weiter. ${!da.length ? 'Beide sind noch unentdeckt.' : `Du kennst: ${da.join(' und ')}.${da.length < 2 ? ' Eine ist noch unentdeckt.' : ''}`}</p>`);
  }
  function evoinfo(stand, e) {
    const P = stand.profil, z = EVOLUTIONEN[e], von = ZAUBER[z.von].name;
    if (!H.kennt(stand, e)) return tafelinfo(z.element, 'Unbekannte Evolution', 'aus ' + von, `<p>Bringe den Zauber in der Nacht auf Stufe ${REIF}. Dann leuchtet ein zerbrochenes Fenster auf. Besiegst du dort den Wächter, kann der Zauber sich entwickeln.</p>`);
    return tafelinfo(z.element, z.name, 'aus ' + von, `${artzeile(z)}<p>${z.text}</p>${spanne(P, e, HOECHSTRANG, HOECHSTRANG)}<p class="syn">Eine Evolution hat keine Stufen, sie ist sofort ganz da.</p>`);
  }
  function linseninfo(P, l) {
    const g = LINSEN[l], zu = !Fo.istOffen(P, l);
    return tafelinfo('gabe', g.name, zu ? 'verschlossen' : 'aus Truhen', `<p>${g.text}</p>${verschlossen(P, l)}<p class="syn">Passt in jeden Zauber und gilt für eine Nacht. Jeder Zauber fasst genau eine Linse.</p>`);
  }

  // ---------- Händlerin ----------
  function haendlerin(stand) {
    const P = stand.profil, umsonst = H.schalter(stand, 'gratis'), frei = Fo.offen(P, 'talent'), zu = Fo.SCHEIBEN.filter(id => TALENTE[id] && !frei.includes(id));
    if (!Fo.handel(P)) return `${kopfzeile(P, 'Händlerin')}<p class="einleitung">Sie kommt nach deiner ersten Nacht. Für Gold verkauft sie Talente, die in jeder weiteren Nacht wirken.</p>`;
    const talent = id => {
      const t = TALENTE[id], n = P.talente[id] || 0, k = H.talentPreis(P, id);
      return `<button class="talent t-${t.gruppe}" data-tat="talent:${id}"${!k || (!umsonst && P.gold < k) ? ' disabled' : ''}>${medaillon(id, 44)}<span><b>${t.name}</b>${Ta.zeilen(id, n).map(([was, jetzt], i) => `<span>${was} ${n ? jetzt : ''}${n && k ? ' → ' : ''}${k ? `<strong>${Ta.zeilen(id, n + 1)[i][1]}</strong>` : ''}</span>`).join('')}
        <span class="unten"><i class="raenge" aria-label="Rang ${n} von ${t.preise.length}">${'<u class="an"></u>'.repeat(n)}${'<u></u>'.repeat(t.preise.length - n)}</i>${!k ? '<em>voll</em>' : umsonst ? '<em>gratis</em>' : `<em>${klein('gold', 18)}${zahl(k)}</em>`}</span></span></button>`;
    };
    const talente = Object.keys(Ta.GRUPPEN).filter(g => frei.some(id => TALENTE[id].gruppe === g)).map(g => `<h4>${Ta.GRUPPEN[g]}</h4><div class="talente">${frei.filter(id => TALENTE[id].gruppe === g).map(talent).join('')}</div>`).join('');
    return `${kopfzeile(P, 'Händlerin')}<div class="rollen"><p class="einleitung">Talente wirken in jeder Nacht, vom ersten Schritt an.</p>${P.alles ? schalter(stand.optionen, 'gratis', 'Talente gratis', 'Nur zum Testen, solange das Spiel entsteht') : ''}${talente}${zu.length ? `<p class="einleitung">${liste(zu.map(id => TALENTE[id].name))} ${zu.length > 1 ? 'warten' : 'wartet'} am großen Fenster.</p>` : ''}
      <div class="knoepfe">${knopf('frage:talente', 'Talente zurücksetzen', 'still', !Object.keys(P.talente).length)}</div></div>`;
  }

  // ---------- Gegner einstellen (zum Testen) ----------
  const komma = x => zahl(Math.floor(x)) + (x % 1 ? ',' + String(x).split('.')[1] : ''), Rg = G.Regler;
  const mitEinheit = (r, x) => komma(x) + (r.einheit && r.einheit !== '-mal' ? '\u00a0' : '') + r.einheit;
  // Namen tragen Gegner nicht, darum Bild und Aufgabe
  const WER = { alle: ['Alle zusammen', 'Kommt zu den Werten der einzelnen dazu'], sarg: ['', 'Lässt Schwärme heraus, bis man ihn zerbricht'], daemon: ['', 'Drängt in großer Zahl heran'], fledermaus: ['', 'Flattert schnell heran'], succubus: ['', 'Hält Abstand und wirft Dornen'], gargoyle: ['', 'Langsam und zäh, kreist dich ein'], vampir: ['', 'Zerfällt beim Sterben in Kleine'], skelett: ['', 'Schwach, kommt in Massen'], gespenst: ['', 'Gleitet durch alle anderen hindurch'], werwolf: ['', 'Rennt schneller als alle am Boden'], ritter: ['', 'Sehr langsam, hält am meisten aus'], aschdaemon: ['', 'Umgefärbt und viel zäher'], blutfledermaus: ['', 'Umgefärbt, größer und schneller'], lavagargoyle: ['', 'Umgefärbt, härter als Stein'], fuerst: ['', 'Umgefärbt, zerfällt auch in Kleine'], anfuehrer: ['Anführer', 'Größer und golden umrandet'], waechter: ['Wächter', 'Erwachen am Fenster'], engel: ['Endgegner', `Kommt nach ${N.DAUER / 60} Minuten`] };
  const abbild = (s, h) => s === 'alle' ? '' : figur({ anfuehrer: 'vampir', waechter: 'gargoyle' }[s] || s, h);
  // Was der Regler gerade zeigt. app.js tauscht nur das aus, solange man zieht
  function reglerstand(stand, id) {
    const r = Rg.REGLER[id], x = Rg.wert(stand.regler, id), neu = x !== r.normal;
    return `<p${neu ? ' class="neu"' : ''}><b>${r.name}</b><output>${mitEinheit(r, x)}</output></p><p class="sonst"><span>${r.hilfe}</span>${neu ? `<button data-tat="standard:${id}">Standard ${mitEinheit(r, r.normal)}</button>` : '<i>Standard</i>'}</p>`;
  }
  const regler = (stand, r) => `<div class="regler" data-regler="${r.id}"><div class="stand">${reglerstand(stand, r.id)}</div><div class="zug"><button data-tat="regler:${r.id}:-1" aria-label="weniger">−</button><input type="range" min="${r.min}" max="${r.max}" step="${r.schritt}" value="${Rg.wert(stand.regler, r.id)}" style="--n:${((r.normal - r.min) / (r.max - r.min)).toFixed(4)}" aria-label="${r.name}"><button data-tat="regler:${r.id}:1" aria-label="mehr">+</button></div></div>`;
  // Wie stark dieser Gegner im Lauf der Nacht wirklich ist, denn die Regler stellen nur die Grundwerte
  // In Level 1 sind die Werte fest, und was sich nach der Stufe richtet, steht je Stufe da
  function wirklich(stand, seite) {
    const S = stand.nacht, A = N.ARTEN[seite]; if (!A) return ''; const W = Rg.werte(stand.regler), s = { W: { gegner: W, fluch: S ? S.W.fluch : H.werte(stand.profil).fluch }, grad: S ? S.grad : stand.profil.grad };
    const reihe = (kopf, l) => `<table><tr>${kopf.map(k => `<th>${k}</th>`).join('')}</tr>${l.map(z => `<tr>${z.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`, rund = w => [komma(Math.round(w.s * 10) / 10), zahl(w.v)];
    if (N.festes(s)) { const w = N.staerke(s, seite, 0), je = N.JE_STUFE[seite]; return reihe([je ? 'Leben je Stufe' : 'Leben', 'Treffer', 'Tempo'], [[zahl(je ? N.jeStufe(Object.assign({ stufe: 1 }, s), je, W[seite].leben / A.leben) : w.leben), ...rund(w)]]); }
    const erste = N.PHASEN.find(p => p.mischung[seite] || seite === 'sarg' && p.ab === 5); if (!erste && seite !== 'engel') return `<p class="einleitung">Kommt nur im ${H.GRADE[0].name}.</p>`;
    return reihe(['Minute', 'Leben', 'Treffer', 'Tempo'], (seite === 'engel' ? [N.DAUER / 60] : [...new Set([erste.ab || 1, 5, 9, 14, 19])].sort((a, b) => a - b).filter((m, i, l) => m >= l[0])).map(m => { const w = N.staerke(s, seite, m); return [m, zahl(w.leben), ...rund(w)]; }));
  }
  function gegnerSeiten(stand, unter) {
    const seite = unter.split('.')[1], n = s => Rg.geaendert(stand.regler, s).length, zurueck = z => knopf('unter:' + z, 'Zurück', 'still klein'), rollen = i => `<div class="rollen einstellen" data-rolle="${unter}">${i}</div>`;
    if (seite) return `<header class="kopf"><h2 class="wer">${abbild(seite, 44)}${WER[seite][0]}</h2>${zurueck('gegner')}</header>${rollen(`<p class="einleitung">${WER[seite][1]}. ${N.ARTEN[seite] ? `Du stellst die Grundwerte. Im ${H.GRADE[0].name} bleibt er die ganze Nacht gleich stark, in den anderen Leveln wächst er mit der Zeit. Was daraus wird, steht unten.` : ''}</p>
      ${knopf('standard:' + seite, 'Diese Seite auf Standard', 'still', !n(seite))}${Rg.LISTE.map(id => Rg.REGLER[id]).filter(r => r.seite === seite).map(r => regler(stand, r)).join('')}${N.ARTEN[seite] ? `<h3>So stark ist er wirklich</h3><div id="wirklich">${wirklich(stand, seite)}</div>` : ''}`)}`;
    return `<header class="kopf"><h2>Gegner einstellen</h2>${zurueck('')}</header>${rollen(`<p class="einleitung">Zum Testen. Es gilt für alle Gegner, die ab jetzt erscheinen. Geänderte Werte stehen in der Auswertung. Zum Vergleich: Du läufst ${N.LAUF} Punkte/s und hast ${H.werte(stand.profil).leben} Leben, das Bild ist ${N.BREITE} Punkte breit.</p>
      ${knopf('standard:', n() ? `Alles auf Standard (${n()} geändert)` : 'Alles steht auf Standard', n() ? 'glut' : 'still', !n())}
      ${Rg.SEITEN.map(s => `<button class="wahl" data-tat="unter:gegner.${s}"><i>${abbild(s, 42)}</i><span>${WER[s][0] ? `<b>${WER[s][0]}</b>` : ''}<small>${WER[s][1]}</small></span><em>${n(s) ? n(s) + ' geändert' : ''}</em></button>`).join('')}`)}`;
  }
  const zuGegnern = stand => { const n = Rg.geaendert(stand.regler).length; return knopf('unter:gegner', `Gegner einstellen${n ? ` (${n} geändert)` : ''}`, ''); };

  // ---------- Mehr ----------
  function mehr(stand, A) {
    const P = stand.profil, o = stand.optionen, B = P.bilanz;
    if (A.unter === 'regeln') return `<header class="kopf"><h2>Regeln</h2>${knopf('unter:', 'Zurück', 'still klein')}</header><div class="rollen regeln">${regeln(stand)}</div>`;
    if (A.unter.startsWith('gegner')) return gegnerSeiten(stand, A.unter);
    return `<header class="kopf"><h2>Mehr</h2></header><div class="rollen">${knopf('unter:regeln', 'Regeln nachlesen', 'glut')}
      <h3>Einstellungen</h3>${schalter(o, 'ton', 'Töne')}${schalter(o, 'zahlen', 'Schadenszahlen')}${schalter(o, 'akku', 'Akku sparen', '30 Bilder je Sekunde, etwas weniger weich')}
      <h3>Zum Testen</h3><button class="schalter" role="switch" aria-checked="${P.alles}" data-tat="alles"${stand.nacht ? ' disabled' : ''}><span>Alles offen<small>${stand.nacht ? 'Geht erst, wenn die angefangene Nacht vorbei ist' : 'Alle Zauber, Linsen, Talente und Level, mit eigenem Gold. Dein eigener Fortschritt bleibt unberührt'}</small></span><i></i></button>${!P.alles ? '' : `${schalter(o, 'evolutionen', 'Alle Evolutionen entdeckt', 'Zeigt alle im Zauberbuch und auf den Karten. Aus: nur die, die du selbst entdeckt hast')}${schalter(o, 'linsenwahl', 'Linsen frei wählen', 'In Truhen liegen alle Linsen, und du suchst auch den Zauber aus. Aus: drei zufällige Karten')}`}<p class="einleitung">Stelle Tempo, Angriff, Leben und mehr für jeden Gegner einzeln ein.</p>${zuGegnern(stand)}
      <h3>Bisher</h3><dl class="bilanz"><dt>Nächte</dt><dd>${zahl(B.naechte)}</dd><dt>Überstanden</dt><dd>${zahl(B.siege)}</dd><dt>Längste Nacht</dt><dd>${zeit(B.laengste)}</dd><dt>Gegner besiegt</dt><dd>${zahl(B.besiegt)}</dd></dl>
      <h3>Auswertung</h3><p class="einleitung">Das Spiel merkt sich deine letzten 20 Nächte. Du kannst sie senden, damit das Spiel besser wird. Von selbst sendet es nie etwas.</p>${knopf('senden', 'Auswertung senden', '')}${knopf('frage:berichte', 'Berichte löschen', 'still', !G.Auswertung.alle().length)}
      <h3>Spielstand</h3><p class="einleitung">Alles wird von selbst auf diesem Gerät gespeichert. Löschst du das Symbol vom Home-Bildschirm, ist auch der Spielstand weg.</p>${knopf('frage:loeschen', 'Spielstand löschen', 'gefahr')}
      <p class="fassung">Glutnacht ${sicher(G.FASSUNG || 'Entwicklung')}</p></div>`;
  }
  function regeln(stand) {
    const g = (n, t) => `<li>${figur(n, 50)}<span>${t}</span></li>`, m = (id, t) => `<li>${medaillon(id, 50)}<span>${t}</span></li>`, W0 = H.werte(H.neu(1)), wann = (was, level = 0) => liste(N.REGIE[level].filter(x => x[1] === was).map(x => String(x[0]).replace('.', ',')));
    const arten = a => `<li>${m0(a)}<span><b>${ARTEN[a].name}.</b> ${ARTEN[a].text} ${LISTE.filter(id => ZAUBER[id].art === a).map(id => ZAUBER[id].name).join(', ')}.</span></li>`, m0 = a => medaillon(LISTE.find(id => ZAUBER[id].art === a), 50);
    const m0r = `<li>${ruf(50)}<span>In der ${H.GRADE[2].name} rufst du die Anführer selbst. Tippe unten links auf die Glocke, wann und so oft du willst.</span></li>`;
    return `<h3>Worum es geht</h3><p>Überstehe eine Nacht in der Burgruine. Nach ${N.DAUER / 60} Minuten reißt der Himmel auf, und der stärkste Gegner kommt herab. Besiegst du ihn, graut der Morgen und die Nacht ist gewonnen.</p>
      <h3>Drei Level, drei Fragen</h3><p>Im Fenster der Zauberin hat jeder wache Zauber sein eigenes Feld. Mit jedem Level wächst es, und jedes stellt eine neue Frage. Die früheren gelten weiter.</p><ul class="arten">${H.GRADE.map(x => `<li>${levelbild(x, false, 50)}<span><b>${x.name}: ${x.frage}</b> ${gross(wort(felderzahl(x)))} Felder${x.ab ? ', spät in der Nacht ein fünftes' : ''}. ${x.weg}</span></li>`).join('')}</ul><p>Eine gewonnene Nacht öffnet das nächste Level. Dort sind die Gegner viel stärker, und es gibt mehr Gold. ${H.GRADE.slice(1).map(x => `Mit der ${x.name} kommen ${liste(x.neu.map(Fo.name))} dazu.`).join(' ')}</p>
      <h3>Laufen und zaubern</h3><p>Lege den Finger irgendwo aufs Feld und ziehe in die Richtung, in die du laufen willst. Die Zauberin läuft immer mit vollem Tempo. Lässt du los, bleibt sie stehen. Zaubern geht von allein.</p>
      <p>Berühren dich Gegner oder Dornen, verlierst du Leben. Danach bist du eine Viertelsekunde lang durchscheinend und nichts kann dir etwas anhaben. Berühren dich mehrere Gegner zugleich, trifft nur der stärkste.</p>
      <h3>Fünf Phasen</h3><p>Eine Nacht hat fünf Phasen. Jede bringt neue Gegner und dauert länger als die vorige. Ein Glockenschlag sagt dir, dass du eine überstanden hast: nach Minute ${liste(N.PHASEN.map((_, i) => String(N.phasenende(i))))}.</p>
      <h3>Wellen</h3><p>Im ${H.GRADE[0].name} kommt jede Minute eine andere Welle. Mal sind es wenige, die viel aushalten, mal eine Flut von Schwachen, die reihenweise fallen.</p><p>Jede Welle hat eine Mindestzahl. Sind es weniger, kommen sofort so viele nach, dass sie wieder erreicht ist: Je schneller du sie besiegst, desto schneller kommen neue. Sind es mehr, kommt nur noch einer von jeder Art auf einmal. Am Anfang geschieht das jede Sekunde, am Ende zehnmal so oft. Ab ${N.GRENZE.welle} Gegnern ist Schluss, dann kommen nur noch Anführer und Besonderes.</p><p>Alle kommen von außerhalb des Bildes, manche von knapp dahinter, manche von etwas weiter weg. Läufst du ihnen davon, verschwinden sie, und frische rücken nach. Anführer und Wächter wirst du so nicht los.</p><p>In einer Flut drängt die Masse geschlossen von einer oder zwei Seiten heran, die anderen bleiben offen. Nach einer Weile kommt sie von woanders. Manchmal zieht eine dichte Wolke schneller Gegner geradeaus durchs Bild, abwechselnd von oben und von unten. Sie folgt dir nicht: Weich zur Seite aus.</p>
      <h3>Das große Fenster</h3><p>Im Lager steht ein zerbrochenes Fenster. Jede Scheibe verlangt eine Tat und schaltet dafür einen Zauber, eine Linse oder ein Talent frei. Tippst du sie an, siehst du die Tat und wie weit du bist. Alle Taten stehen dir von Anfang an offen, die Reihenfolge bestimmst du.</p><p>Es zählt auch, was du in einer verlorenen Nacht geschafft hast. Das Neue bekommst du ab der nächsten Nacht. Die runde Scheibe oben öffnet das nächste Level.</p>
      <h3>Was wovon kommt</h3><ul class="arten"><li>${klein('glut', 46)}<span><b>Aufstieg.</b> Weckt Zauber und hebt sie Stufe für Stufe.</span></li><li>${img('ortruhe', () => Gr.ort('truhe'), 50, 44)}<span><b>Truhen der Anführer.</b> Setzen Linsen in deine Zauber.</span></li><li>${img('randfenster', () => Gr.randzeichen('fenster', Gr.RANDFARBE.feuer), 46, 46)}<span><b>Zerbrochene Fenster.</b> Entwickeln einen Zauber.</span></li></ul>
      <h3>Zauber</h3><p>Mit einem beginnst du, weitere weckst du beim Aufstieg. In der ersten Nacht ist es der ${ZAUBER[Fo.ERSTER].name}, danach wählst du unter allen, die offen sind. Dein Fenster beginnt mit ${wort(N_PLAETZE.anfang)} Feldern, so viele Zauber können zugleich wach sein. Im ${H.GRADE[0].name} bringt die dritte gezündete Evolution ein Feld mehr. In der ${H.GRADE[1].name} setzt der zweite besiegte Anführer ein Feld mehr ein, in der ${H.GRADE[2].name} auch der dritte. Was dann erst erwacht, beginnt auf einer höheren Stufe. Zauber stärken sich nie gegenseitig, jeder wirkt für sich.</p><p>Im Zauberbuch siehst du am Rand eines Zaubers, wie weit du schon gekommen bist, wenn du mit ihm begonnen hast: ein Stück für jede überstandene Phase und ein Stern, wenn du den Endgegner besiegt hast.</p>
      <ul class="arten">${Object.keys(ARTEN).map(arten).join('')}</ul>
      <h3>Cooldown und Dauer</h3><p>Zauber wirken von selbst und immer weiter, auch wenn kein Gegner in der Nähe ist. Nur wer Gegner sucht, wartet, bis einer in Reichweite kommt.</p><p>„Alle 4,4 s“ auf seiner Karte ist der Cooldown: So lange dauert es von einem Einsatz bis zum nächsten, egal ob der letzte noch wirkt. Dauert ein Einsatz genauso lange, ist der Zauber immer da. Dauert er länger, sind mehrere zugleich da, und der neue füllt die Lücken.</p>
      <p>Wer in eine Fläche gerät, wird sofort getroffen, danach in festem Abstand, zum Beispiel „je ${Zb.f1(Zb.SPERRE.becken / N.SCHRITTE)} s“. ${TALENTE.zaubertempo.name} verkürzt den Cooldown, ${TALENTE.dauer.name} verlängert die Dauer. Schüsse fliegen immer gleich schnell, daran ändert kein Talent etwas.</p>
      <h3>Sechs Elemente</h3><ul class="arten">${Object.keys(ELEMENTE).map(e => m(LISTE.find(id => ZAUBER[id].element === e), `<b>${ELEMENTE[e].name}.</b> ${ELEMENTE[e].merkmal}`)).join('')}</ul>
      <h3>Aufstieg</h3><p>Besiegte Gegner lassen Glut fallen. Ist der Balken oben voll, steigst du auf und wählst eine von drei Karten: Sie weckt einen neuen Zauber oder hebt einen wachen um eine Stufe. Jede Stufe bringt etwas anderes, die Karte zeigt, was sich ändert. Der Zauber, den du gewählt hast, wirkt danach sofort.</p>
      <p>Ein Zauber geht bis Stufe ${REIF}. Danach hilft ihm nur noch eine Evolution. Wie viele Stufen ihm dafür fehlen, zeigen die Kästchen auf seinen Karten.</p><p>Oben links siehst du deine wachen Zauber. Die ${wort(REIF)} Kästchen darunter zeigen die Stufe. Nach der Evolution wird daraus ein goldener Streifen. Gestrichelte Kreise sind freie Plätze.</p><p>Gibt es nichts mehr zu stärken, bringt der Aufstieg Heilung, Gold oder einen Sog.</p>
      <h3>Glühende Karten</h3><p>Liegt eine Karte da, die einen Zauber auf Stufe ${REIF} hebt, glühen die anderen Zauber. Eine glühende Karte bringt zwei Stufen auf einmal. Du wählst also: jetzt eine Evolution oder zwei Stufen für einen anderen. Damit du alles abwägen kannst, liegen dann alle wachen Zauber da, die noch steigen können. Ist noch ein Platz frei, liegt auch ein neuer dabei. Glühen kann ein Zauber nur bis Stufe ${REIF - 3}. Mit deiner Wahl erlischt das Glühen.</p><p>Auch der glühende Anführer bringt glühende Karten.</p>
      <h3>Zerbrochene Fenster</h3><p>Hat ein Zauber Stufe ${REIF} erreicht, leuchtet in der Ferne ein zerbrochenes Fenster auf. Kommst du näher, erwacht der Wächter des Fensters. Er verfolgt dich, bis einer von euch fällt. Solange er wach ist, kommen nur halb so viele neue Gegner nach. Fällt er, werden es nach und nach wieder mehr.</p>
      <p>Besiegst du ihn, setzt sich das Fenster zusammen, und du hast dir eine Evolution verdient. Welche, wählst du. Jeder hat zwei Evolutionen, in einer Nacht geht nur eine davon. Sie ist sofort ganz da und hat keine Stufen mehr. Welche du schon entdeckt hast, zeigt das Zauberbuch.</p>
      <p>Das Fenster wartet, bis du kommst. Läufst du sehr weit fort, leuchtet es anderswo wieder auf. Es gibt immer nur eines zugleich. Sind zwei Zauber so weit, wählst du am ersten, welcher sich entwickelt, danach leuchtet das nächste auf.</p>
      <h3>Wann zünde ich?</h3><p>Nach dem Fenster wartet die Evolution unten rechts, und der Zauber bleibt so lange, wie er ist. Tippst du sie an, entwickelt er sich, und im selben Moment fallen alle gewöhnlichen Gegner um dich herum. Anführer und Wächter werden nur zurückgestoßen.</p><p>Zündest du sofort, bist du früher stark. Wartest du, rettet sie dich aus großer Not. Was du bis zum Ende der Nacht nicht zündest, ist verloren.</p>
      <h3>Wohin gehe ich?</h3><ul class="arten"><li>${img('rubin', () => Gr.rubin(), 30, 30)}<span>In der ${H.GRADE[1].name} kommt kein Anführer von selbst. Sie schlafen in der Ferne. Am Rand siehst du die Linse, die einer bewacht, und darunter ein bis drei Rubine: Je mehr, desto stärker ist er.</span></li></ul><p>Wie stark er ist, steht fest und ändert sich nicht mit der Zeit. Gehst du früh zu einem starken, ist es schwer, aber du hast seine Linse länger. Mit drei Rubinen bewacht er ${wort(N.SCHLAF.staerken[2].linsen)} Linsen.</p><p>Betrittst du den roten Kreis um ihn, erwacht er und verfolgt dich, bis einer von euch fällt. In seiner Truhe liegt genau seine Linse, und du entscheidest, in welchen Zauber sie kommt. Mischst du neu, wird eine andere daraus. Ist einer besiegt, schläft anderswo der nächste, von jeder Stärke ${wort(N.SCHLAF.je)} in einer Nacht.</p>
      <h3>Wie viel wage ich?</h3><ul class="arten">${m0r}</ul><p>Die Zahl an der Glocke sagt, der wievielte Ruf es wäre. Jeder Anführer ist viel stärker als der vorige, und in seiner Truhe liegt mehr Gold. Die Linsen darin sind wie im ${H.GRADE[0].name} zufällig. Du darfst auch rufen, solange ein anderer noch lebt. Ohne Ruf bekommst du weder Linsen noch neue Felder.</p>
      <h3>Truhen und Linsen</h3><p>Im ${H.GRADE[0].name} kommt in Minute ${wann('anfuehrer')} ein Anführer. Besiegst du einen, lässt er eine Truhe zurück. Sie bleibt liegen, bis du sie holst, und bietet dir Linsen für deine wachen Zauber. Willst du nicht warten, bis sie aufgegangen ist, tippe auf den Bildschirm.</p>
      <p>Eine <b>Linse</b> hängt einen zusätzlichen Effekt an einen Zauber. Jeder Zauber fasst genau eine. Eine neue ersetzt die alte. Entwickelt er sich, bleibt sie darin. Am Morgen sind alle Linsen wieder fort.</p>
      <ul class="arten">${Ln.LISTE.map(l => m(l, `<b>${LINSEN[l].name}.</b> ${LINSEN[l].text}`)).join('')}</ul><p>Was eine Linse hervorbringt, trägt das Element ihres Zaubers: Aus dem Feuerball setzt es in Brand, aus der Frostwelle lässt es erstarren.</p><p>Winkel über einem Gegner heißen, dass er mehr Schaden nimmt: in einer Farbe durch die ${LINSEN.elementlinse.name}, bunt durch die ${LINSEN.vielfaltlinse.name}.</p><p>Der helle Ring um einen Zauber oben links zeigt, wie viele Seelen er durch die ${LINSEN.erntelinse.name} schon hat. Mehr als ${Ln.ERNTE.zahl} fasst er nicht. Eine große Seele zählt ${wort(Ln.ERNTE.gross)}fach und heilt ein Fünftel deines Lebens.</p>
      <h3>Was auf dem Boden liegt</h3><ul class="arten">${[['glut', 'Glut', 'Füllt den Balken oben. Je größer der Stein, desto mehr ist er wert.'], ['glutrot', 'Roter Stein', 'Sammelt, was du weit hinter dir gelassen hast. Je größer, desto mehr steckt darin.'], ['gold', 'Gold', 'Für Talente bei der Händlerin.'], ['trank', 'Trank', 'Heilt ein Viertel deines Lebens.'], ['sog', 'Sog', 'Zieht alle Glut, alles Gold und alle Seelen zu dir, auch die roten Steine. Sehr selten.'], ['seele', 'Seele', `Nur mit der ${LINSEN.erntelinse.name}. Macht ihren Zauber für diese Nacht stärker.`]].map(([a, n, t]) => `<li>${klein(a, 46)}<span><b>${n}.</b> ${t}</span></li>`).join('')}</ul>
      <p>Glut bleibt liegen, bis du sie holst, und verfällt nie. Liegen mehr als ${N.GLUT.hoechst} Stücke in der Nacht, sammelt ein roter Stein die, die am weitesten von dir entfernt sind. Es gibt immer nur einen, und er wächst, bis du ihn holst. Dann ist seine ganze Glut auf einmal dein. Ziehst du weit fort oder siehst du ihn eine Weile nicht, taucht er seitlich vor dir auf.</p><p>Säulen, Mauern und Schutt sind nur Verzierung. Du läufst einfach darüber.</p>
      <h3>Schreine</h3><p>Sie tauchen von selbst auf und segnen dich ${N.SEGENSDAUER} Sekunden lang: ${Object.values(N.SEGEN).map(s => s.text.replace(/^(Doppelte|Halber)/, w => w.toLowerCase())).join(', ')}. Läufst du zu weit fort, verschwindet der Schrein, und nach einer Weile kommt anderswo ein neuer. Mit dem Talent ${TALENTE.weihrauch.name} hält ihr Segen länger an.</p>
      <h3>Zeichen am Rand</h3><p>Sie zeigen, in welcher Richtung etwas liegt:</p><ul class="arten">${[['fenster', Gr.RANDFARBE.feuer, 'Zerbrochenes Fenster'], ['truhe', '', 'Truhe, immer die nächste'], ['schrein', '', 'Schrein'], ['engel', '', 'Der Endgegner']].map(([a, f, t]) => `<li>${img('rand' + a, () => Gr.randzeichen(a, f), 50, 50)}<span>${t}</span></li>`).join('')}${m(Ln.LISTE[0], 'Schlafender Anführer mit der Linse, die er bewacht')}</ul>
      <h3>Neu mischen</h3><p>${N.MISCHEN === 2 ? 'Zweimal' : N.MISCHEN + '-mal'} je Nacht darfst du die Karten gegen neue tauschen, beim Aufstieg, an einer Truhe oder an einem Fenster. Gibt es keine anderen, geht es nicht. Mit dem Talent ${TALENTE.mischen.name} geht es öfter.</p>
      <h3>Wer dich jagt</h3><p>Im ${H.GRADE[0].name} ist derselbe Gegner immer gleich stark und gleich schnell, am Anfang der Nacht wie am Ende. Schwerer wird es, weil immer stärkere dazukommen. Hat einer eine andere Farbe, als du kennst, und ist er größer, hält er viel mehr aus. In den anderen Leveln werden alle mit der Zeit zäher und schlagen härter zu.</p><ul class="arten">${g('daemon', 'Kommt langsam, aber nie allein.')}${g('fledermaus', 'Schnell und zerbrechlich, taucht in Schwärmen auf.')}${g('succubus', 'Hält Abstand. Leuchtet ihre Kugel hell auf, wirft sie gleich einen Dorn.')}${g('gargoyle', 'Aus Stein: zäh, langsam, schlägt hart zu.')}${g('vampir', 'Zerfällt beim Sterben in zwei der schnellen Flatterer. Nur als Anführer oder Wächter springt er: Glüht er rot auf, zeigt eine Spur wohin. Weich zur Seite aus.')}${g('skelett', 'Schwach, aber es kommen Hunderte.')}${g('gespenst', 'Gleitet durch alle anderen hindurch und ist dadurch schnell bei dir.')}${g('werwolf', 'Zäh und schneller als alle anderen am Boden.')}${g('ritter', 'Kommt spät und langsam. Er hält am meisten aus und schlägt am härtesten zu.')}${g('aschdaemon', 'Grau mit goldenen Hörnern: viel zäher als der rote.')}${g('blutfledermaus', 'Rot und größer: schneller und viel zäher als die violette.')}${g('lavagargoyle', 'Glut in den Rissen: viel härter als der graue.')}${g('fuerst', 'Weißer Umhang: viel stärker als der rote.')}${g('engel', 'Wartet am Ende der Nacht. Zeigt er eine rote Bahn, stürmt er gleich los und trifft mit voller Wucht. Bläht er sich auf, fliegt ein Kranz aus Dornen: Lauf durch eine Lücke.')}</ul>
      <h3>Der glühende Anführer</h3><p>Im ${H.GRADE[0].name} jagt dich in Minute ${wann(N.GLUEHEND.art)} ein Anführer, der glüht. Später entscheidet der Zufall, ob er kommt. Du kannst dich ihm stellen oder vor ihm fliehen. Besiegst du ihn, geht seine Glut in einen deiner Zauber über und hebt ihn gleich zwei Stufen. Zur Wahl steht jeder wache Zauber bis Stufe ${REIF - 3}. Hast du keinen mehr, heilt sie dich ganz.</p><p>Sobald er ganz aus dem Bild verschwunden ist, bist du ihm entkommen, und er kommt nicht wieder. Willst du seine Glut, bleib also in seiner Nähe: Er jagt dich, bis einer von euch aufgibt.</p>
      <h3>Schwarm, Einkreisung und Sarg</h3><p>Immer wieder geschieht in der Nacht etwas Besonderes, zuerst der Schwarm, am Ende die Einkreisung. Dazwischen entscheidet oft der Zufall.</p><ul class="arten">${g('fledermaus', `<b>Schwarm.</b> Eine dichte Wolke schneller Gegner kommt von einer Seite. Im ${H.GRADE[0].name} zieht sie geradeaus vorbei und schiebt alle mit, die ihr im Weg stehen, auch auf dich zu. Spät in der Nacht sind es andere. Weich zur Seite aus.`)}${g('sarg', '<b>Sarg.</b> Er steht in deiner Nähe, und Schwärme strömen heraus. Zerbrich ihn, darin liegt viel Glut. Nach einer Weile versinkt er wieder.')}${g('gargoyle', '<b>Einkreisung.</b> Ein Kreis zieht sich um dich zusammen.')}</ul><p>Bei der Einkreisung zieht sich ein Kreis aus steinernen Gegnern langsam um dich zu. Sie lassen sich nicht beiseiteschieben: Schlag dir eine Lücke und lauf hindurch, dann löst sich der Kreis auf. Wird er ganz eng, greifen sie dich einzeln an.</p><p>Im ${H.GRADE[0].name} kreist dich in Minute ${liste(N.REGIE[0].filter(x => x[1] === 'wand').map(x => String(Math.floor(x[0]))))} eine viel größere Mauer ein, kurz nachdem besonders zähe Gegner gekommen sind. Sie rückt langsam heran und erschwert dir die Flucht. Brich aus oder halte durch: Nach einer halben Minute zerfällt sie von selbst.</p>
      <h3>Anführer und Wächter</h3><p>Sie sind größer und golden umrandet. Manche sind besonders schnell. Umgibt sie blaues Licht, macht ihre Nähe dich langsam. Umgibt sie violettes Licht, werfen sie ab und zu drei Dornen auf dich. Kurz vorher blähen sie sich auf.</p><p>Im ${H.GRADE[0].name} richtet sich ihr Leben nach deiner Stufe in dem Moment, in dem sie erscheinen. Das gilt auch für den Endgegner, den Sarg und die Einkreisung. Je später ein Anführer kommt, desto stärker ist seine Art.</p><p>Trifft dich einer, tut das sehr weh. Danach bleibt er ${N.ANFUEHRER.innehalten === 1 ? 'eine Sekunde' : N.ANFUEHRER.innehalten + ' Sekunden'} lang stehen: Nutze sie, um Abstand zu gewinnen.</p>
      <h3>Gold und Talente</h3><p>Gold liegt bei Gegnern, in Truhen und wartet am Morgen auf dich. Du behältst es immer. Bei der Händlerin kaufst du damit Talente. Sie kommt nach deiner ersten Nacht. Talente wirken in jeder Nacht. Du kannst jederzeit alle zurücksetzen und bekommst das ganze Gold wieder.</p>
      <p>Ein Volltreffer macht doppelten Schaden, ohne Talente bei ${pz(W0.krit)} aller Treffer. Als ${TALENTE.glueck.name} triffst du öfter voll und findest mehr Gold und Tränke. Manchmal liegt beim Aufstieg eine vierte Karte, oder du wählst an einer Truhe zweimal. ${TALENTE.ruestung.name} nimmt jedem Treffer ein wenig von seinem Schaden. Mit der ${TALENTE.wiederkehr.name} stehst du einmal je Nacht wieder auf. ${TALENTE.geschosse.name} geben jedem Zauber eines mehr.</p>
      <p>Der ${TALENTE.fluch.name} ist für Erfahrene: Je Rang haben alle Gegner ${pz(TALENTE.fluch.werte[0].je)} mehr Leben, schlagen härter zu, laufen schneller und kommen in größerer Zahl. Dafür gibt es ${pz(TALENTE.fluch.werte[1].je)} mehr Gold.</p>`;
  }

  // ---------- Fenster in der Nacht ----------
  // Vor der Nacht: Welcher Zauber ist von Anfang an wach? Der von letztem Mal steht oben, die anderen nach der Art, wie sie ihren Ort finden
  function beginn(stand) {
    const P = stand.profil, da = Fo.beginn(P), eine = id => { const z = ZAUBER[id]; return karte({ tat: 'beginn:' + id, bild: medaillon(id, 58), name: z.name, element: z.element, marke: ELEMENTE[z.element].name, text: z.text, rechts: z.evolutionen.map(e => H.kennt(stand, e) ? medaillon(e, 26) : medaillon('*unbekannt', 26, true)).join('') }); };
    const gruppe = (titel, text, l) => l.length ? `<h3>${titel}</h3>${text ? `<p class="einleitung">${text}</p>` : ''}<div class="karten viele">${l.map(eine).join('')}</div>` : '';
    return `<div class="voll beginn"><header class="kopf"><h2>Womit beginnst du?</h2>${knopf('weiter', 'Zurück', 'still klein')}</header><div class="rollen">${gruppe('Wie letztes Mal', '', da.filter(id => id === P.beginn))}${Object.keys(ARTEN).map(a => gruppe(ARTEN[a].name, ARTEN[a].text, da.filter(id => ZAUBER[id].art === a && id !== P.beginn))).join('')}</div></div>`;
  }
  // Ein Kästchen je Stufe, in der Nacht oben und an der Truhe unter dem Zauber
  const stufen = (S, id, auf = 0) => { const n = Math.min(REIF, S.raenge[id]), dazu = Math.max(0, Math.min(REIF, auf) - n); return `<i class="stufen${S.evo[id] ? ' evo' : n >= REIF ? ' reif' : ''}" role="img" aria-label="${S.evo[id] ? 'Evolution' : 'Stufe ' + n}">${'<u class="an"></u>'.repeat(n)}${'<u class="dazu"></u>'.repeat(dazu)}${'<u></u>'.repeat(REIF - n - dazu)}</i>`; };   // auf: Stufe nach dem Aufstieg, was dazukommt, ist grün
  // zeilen: [Beschriftung, vorher oder null, nachher], art: wie der Zauber seinen Ort findet, rechts: kleine Bilder in der oberen Ecke
  const schild = () => klein('schild', 19);
  // Eiskarten tragen ein Schild. Bei einem neuen Zauber steht dabei, wie Eis schützt
  const karte = k => { const schutz = k.element && k.kl !== 'mitlinse' && ELEMENTE[k.element].schutz, satz = schutz && k.text && (!k.kl || k.kl === 'glueht'); return `<button class="karte a-${k.element || 'gabe'}${k.kl ? ' ' + k.kl : ''}" data-tat="${k.tat}"><span class="bild">${k.bild}</span><span class="kt"><b>${k.name}</b>${k.marke || schutz && !satz ? `<em>${schutz && !satz ? schild() : ''}${k.marke}</em>` : ''}${k.rechts ? `<span class="ecke">${k.rechts}</span>` : ''}${k.art ? `<i class="art">${k.art}</i>` : ''}${k.text ? `<span>${k.text}</span>` : ''}${satz ? `<span class="schutz">${schild()}${schutz}</span>` : ''}${k.zeilen && k.zeilen.length ? `<span class="kz">${k.zeilen.map(([was, a, b]) => `<span>${was} ${a != null ? a + ' → ' : ''}<strong>${b}</strong></span>`).join('')}</span>` : ''}${k.hinweis ? `<span class="hinweis">${k.hinweis}</span>` : ''}${k.warnung ? `<span class="warnung">${k.warnung}</span>` : ''}</span></button>`; };
  const GABE = { '*heilung': ['Heilung', 'Füllt dein Leben ganz auf.'], '*gold': ['Handvoll Gold', 'Gleich auf die Hand.'], '*sog': ['Sog', 'Zieht alle Glut und alles Gold heran, das herumliegt.'] };
  function auswahl(stand, id, i) {
    const S = stand.nacht, k = N.karteLesen(id), tat = 'karte:' + i;
    if (k.art === 'gabe') return karte({ tat, bild: medaillon(id, 76), name: GABE[id][0], marke: 'Gabe', text: GABE[id][1] });
    const { form, rang, vorher, nachher } = N.vorschau(stand, id), z = FORMEN[form], element = z.element, neu = z.zeilen(nachher), linse = S.linse[k.von];
    // Was sich an den Werten ändert, solange die Gestalt dieselbe bleibt
    const anders = () => { const alt = z.zeilen(vorher); return neu.map(([n, v], j) => [n, alt[j][1], v]).filter(x => String(x[1]) !== String(x[2])).slice(0, 4); };
    const aussicht = r => fehlt(r) || `Bereit zur Evolution. ${S.orte.some(o => o.art === 'fenster' && !o.ganz) ? 'Ein Fenster wartet schon.' : 'Ein Fenster leuchtet auf.'} Besiege dort den Wächter.`;
    // Ändert sich das Bild des Zaubers, sagt es ein Satz. Wie viele Stufen noch fehlen, zeigen dann die Kästchen
    const bild = () => z.neu(vorher, nachher).filter(Boolean).map(t => t + '<br>').join('');
    // Was glüht, trägt einen warmen Schein und sagt, was es bringt
    const glut = N.glueht(S, id), kl = glut ? 'glueht' : '', nach = glut ? '<b>Glüht: zwei Stufen auf einmal</b>' : '';
    if (k.art === 'rang' && !vorher) return karte({ tat, bild: medaillon(form, 76), element, kl, name: z.name, marke: rang > 1 ? `Neu, Stufe <strong>${rang}</strong>` : 'Neu', art: artname(z), text: z.text, hinweis: nach });
    if (k.art === 'rang') return karte({ tat, bild: `<span class="steht">${medaillon(form, 76)}${linse ? `<span class="drin" role="img" aria-label="mit ${LINSEN[linse].name}">${medaillon(linse, 32)}</span>` : ''}${stufen(S, k.von, rang)}</span>`, element, kl, name: z.name, marke: `Stufe ${S.raenge[id]} → <strong>${rang}</strong>`, zeilen: anders(), hinweis: (nach && nach + '<br>') + (rang < REIF && bild() || aussicht(rang)) });
    if (k.art === 'evo') return karte({ tat, bild: medaillon(form, 88), element, kl: 'evo', name: z.name, marke: H.kennt(stand, id) ? '' : 'Neu', art: `<u>aus ${ZAUBER[k.von].name}</u>${artname(z)}`, text: z.text, zeilen: neu.slice(0, 3).map(([n, v]) => [n, null, v]), hinweis: linse ? `Die ${LINSEN[linse].name} bleibt darin.` : '' });
    const L = LINSEN[k.id];
    return karte({ tat, element, kl: 'mitlinse', bild: medaillon(k.id, 62) + `<span class="fuer">${medaillon(form, 40)}${stufen(S, k.von)}</span>`, name: L.name, marke: 'für ' + z.name, text: L.bei(form), zeilen: L.zeilen ? L.zeilen(nachher).map(([n, v]) => [n, null, v]) : anders(), warnung: linse ? `Ersetzt die ${LINSEN[linse].name}.` : '' });
  }
  // Truhe zum Testen: oben der Zauber, darunter alle Linsen, dann die Karte, wie sie sonst daläge
  function freieTruhe(stand, A) {
    const S = stand.nacht, wach = N.wach(S), ziel = wach.includes(A.ziel) ? A.ziel : wach.find(id => !S.linse[id]) || wach[0], linse = LINSEN[A.linse] ? A.linse : Ln.LISTE[0], i = S.wahl.indexOf(linse + ':' + ziel), gabe = S.wahl.findIndex(id => id[0] === '*');
    const zauber = wach.map(id => { const f = N.form(S, id), l = S.linse[id]; return `<button class="ziel" data-tat="ziel:${id}"${id === ziel ? ' aria-pressed="true"' : ''} aria-label="${FORMEN[f].name}, ${S.evo[id] ? 'Evolution' : 'Stufe ' + S.raenge[id]}${l ? ', mit ' + LINSEN[l].name : ''}">${medaillon(f, 46)}${l ? `<span class="fuer">${medaillon(l, 24)}</span>` : ''}${stufen(S, id)}</button>`; }).join('');
    return `<div class="tafel unten rollen frei aus-truhe"><h2>Truhe</h2><p class="einleitung">${S.truhen > 1 ? '<b>Doppelter Fund!</b> ' : ''}Wähle Zauber und Linse.</p><div class="ziele">${zauber}</div>${linsenraster(Fo.offen(stand.profil, 'linse'), linse, 38)}
      ${i < 0 ? `<p class="einleitung steckt">Die ${LINSEN[linse].name} steckt schon in diesem Zauber.</p>` : `<div class="karten">${auswahl(stand, S.wahl[i], i)}</div>`}
      <div class="knoepfe">${gabe < 0 ? '' : knopf('karte:' + gabe, 'Lieber Heilung', 'still')}${knopf('karte:' + i, 'Einsetzen', 'glut', i < 0)}</div></div>`;
  }
  // Eine Truhe geht auf. TRUHE: wann was geschieht, in Sekunden. Bild und Ton lesen dieselben Zahlen, damit sie genau zusammenpassen (app.js spielt die Töne)
  // pocht: sie rüttelt. auf: der Deckel springt auf. linse, je: wann die erste Linse aufsteigt und wie viel später jede weitere. ganz: Sie treffen sich. dauer: Jetzt liegen die Karten da
  const TRUHE = { pocht: [0.12, 0.44], auf: 0.76, linse: 0.9, je: 0.13, ganz: 1.85, dauer: 2.1, hoechst: 6 };
  // Was in der Truhe kreist, liegt gleich wirklich auf den Karten: Es verspricht nie etwas, das es dann nicht gibt
  const truhenfund = S => [...new Set(S.wahl.map(id => N.karteLesen(id).id))].slice(0, TRUHE.hoechst);
  function truhe(stand) {
    const l = truhenfund(stand.nacht), teil = n => img('tt' + n, () => Gr.truhenteil(n), 200, 180, n), s = x => x.toFixed(2) + 's';
    return `<button class="fund" data-tat="truhe" aria-label="Truhe, gleich zur Auswahl" style="--p0:${s(TRUHE.pocht[0])};--p1:${s(TRUHE.pocht[1])};--auf:${s(TRUHE.auf)};--ganz:${s(TRUHE.ganz)}"><i class="strahlen"></i><i class="glanz"></i><span class="truhe">${teil('kiste')}${teil('deckel')}</span>${l.map((id, i) => { const ab = TRUHE.linse + i * TRUHE.je; return `<span class="kreist" style="--w:${Math.round(i / l.length * 360) - 90}deg;--ab:${s(ab)};--lang:${s(TRUHE.ganz - ab)}">${medaillon(id, 72)}</span>`; }).join('')}<i class="blitz"></i></button>`;
  }
  // Unten rechts: verdiente Evolutionen, die man selbst zündet, die älteste unten
  const hand = S => S.hand.map((id, i) => `<button data-zuenden="${id}" aria-label="${EVOLUTIONEN[id].name} zünden">${medaillon(id, 64)}${i ? '' : '<b>Zünden</b>'}</button>`).join('');
  // Unten links im dritten Level: die Glocke, die den nächsten Anführer ruft. Die Zahl sagt, der wievielte es wäre
  const ruf = g => img('ruf', () => Gr.medaillon('*ruf', 'ruf'), g, g);
  const glocke = S => N.anfuehrer(S) === 'rufen' ? `<button data-rufen="1" aria-label="Anführer ${S.rufe + 1} rufen"${S.rufpause > 0 ? ' class="ruht"' : ''}>${ruf(64)}<i>${S.rufe + 1}</i><b>Rufen</b></button>` : '';
  function karten(stand, A) {
    if (N.freieTruhe(stand.nacht)) return freieTruhe(stand, A);
    const S = stand.nacht, neue = N.andereKarten(stand), frei = N.plaetze(S) - N.wach(S).length, wach = N.wach(S);
    const satt = S.wahl.every(id => id[0] === '*'), reif = N.reif(S);
    const [titel, zeile] = S.aus === 'truhe' ? ['Truhe', S.bewacht.length ? `${S.truhen > 1 ? `<b>Noch ${S.truhen} Linsen.</b> ` : ''}${LINSEN[S.bewacht[0]].name}: In welchen Zauber?` : S.truhen > 1 ? '<b>Doppelter Fund!</b> Du darfst zweimal wählen.' : 'Setze eine Linse in einen deiner Zauber.']
      : S.aus === 'fenster' ? ['Evolution', reif.length > 1 ? 'Einer deiner Zauber entwickelt sich. Welcher?' : `${ZAUBER[reif[0]].name} entwickelt sich, sobald du es willst. Wähle die neue Gestalt.`]
      : S.aus === 'beute' ? ['Glut des Anführers', S.wahl.length > 1 ? 'Sie hebt einen deiner Zauber zwei Stufen. Welchen?' : 'Sie hebt deinen Zauber zwei Stufen.']
      : ['Aufstieg', satt ? wach.every(id => S.evo[id]) ? 'Alle deine Zauber haben sich entwickelt.' : reif.length ? 'Weiter geht es an einem Fenster.' : 'Zünde deine Evolution.' : N.gluehende(S).length ? 'Evolution oder zwei Stufen für einen anderen?' : S.wahl.length > 3 ? '<b>Glück gehabt!</b> Eine vierte Karte.' : frei ? `Noch ${frei === 1 ? 'ein Platz' : frei + ' Plätze'} für neue Zauber.` : ''];
    return `<div class="tafel unten rollen aus-${S.aus}"><h2>${titel}</h2>${zeile ? `<p class="einleitung">${zeile}</p>` : ''}<div class="karten">${S.wahl.map((id, i) => auswahl(stand, id, i)).join('')}</div>${S.aus === 'beute' ? '' : `<div class="knoepfe">${knopf('mischen', !S.mischen ? 'Nichts mehr zu mischen' : neue ? `Neu mischen (${S.mischen})` : 'Keine anderen Karten', 'still', !S.mischen || !neue)}</div>`}</div>`;
  }
  // Was aus einem Zauber heute noch werden kann. Entdeckte Evolutionen zeigt es mit Namen
  function zukunft(stand, id) {
    const S = stand.nacht, rang = S.raenge[id], evo = e => H.kennt(stand, e) ? `<span>${medaillon(e, 34)}<b>${EVOLUTIONEN[e].name}</b></span>` : `<span class="zu">${medaillon('*unbekannt', 34, true)}<b>Unentdeckt</b></span>`;
    if (S.evo[id]) return ''; const f = fehlt(rang), da = S.hand.find(e => EVOLUTIONEN[e].von === id);
    if (da) return `<p class="syn">Liegt bereit. Zünde sie, wann du willst:</p><div class="aussicht">${evo(da)}</div>`;
    return `<p class="syn">${f ? `${f}. An einem Fenster wird dann daraus:` : 'Bereit zur Evolution. An einem Fenster wird daraus:'}</p><div class="aussicht">${ZAUBER[id].evolutionen.map(evo).join('<i>oder</i>')}</div>`;
  }
  // Pause: die Zauber dieser Nacht mit Gestalt, Stufe, Linse, Werten und Aussichten
  function diese(stand) {
    const S = stand.nacht, dies = H.GRADE[S.grad], l = N.wach(S), frei = N.plaetze(S) - l.length, spaeter = dies.plaetze - N.plaetze(S);
    const felder = Array.from({ length: Math.max(felderzahl(dies), N.plaetze(S)) }, (_, i) => l[i] ? { id: N.form(S, l[i]), element: ZAUBER[l[i]].element, evo: !!S.evo[l[i]], linse: S.linse[l[i]] } : { zu: i >= N.plaetze(S) });
    return `<img class="meinfenster" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(Gr.levelfenster(felder))}" width="330" height="330" alt="" draggable="false">${frei || spaeter ? `<p class="syn felder">${frei ? `Noch ${frei === 1 ? 'ein Feld' : frei + ' Felder'} frei. ` : ''}${spaeter ? `Dein Fenster wächst mit ${dies.ab ? 'der dritten gezündeten Evolution' : `dem ${liste(['zweiten', 'dritten'].slice(N.plaetze(S) - N_PLAETZE.anfang, dies.plaetze - N_PLAETZE.anfang))} besiegten Anführer`}.` : ''}</p>` : ''}` + l.map(id => {
      const f = N.form(S, id), z = FORMEN[f], w = S.W.zauber[id], L = LINSEN[S.linse[id]];
      return `<div class="platz a-${z.element}"><div class="zk">${medaillon(f, 56)}<h3>${z.name}</h3><span>${S.evo[id] ? 'Evolution' : `Stufe ${S.raenge[id]}/${REIF}`}</span><span class="sitz${L ? '' : ' leer'}">${L ? medaillon(S.linse[id], 38) : ''}</span></div>${werteliste(z.zeilen(w))}
        ${L ? `<p class="syn"><b>${L.name}.</b> ${L.bei(f)}${L.zeilen ? ' ' + L.zeilen(w).map(([n, x]) => `${n} <b>${x}</b>`).join(', ') + '.' : ''}</p>` : '<p class="syn">Noch ohne Linse.</p>'}${zukunft(stand, id)}</div>`;
    }).join('');
  }
  function pause(stand, A) {
    const S = stand.nacht, zurueck = `<div class="unterfuss">${knopf('unter:', 'Zurück', 'glut')}</div>`;
    if (A.unter === 'zauber') return `<div class="voll"><header class="kopf"><h2>Diese Nacht</h2></header><div class="rollen plaetze">${diese(stand)}</div>${zurueck}</div>`;
    if (A.unter === 'regeln') return `<div class="voll"><header class="kopf"><h2>Regeln</h2></header><div class="rollen regeln">${regeln(stand)}</div>${zurueck}</div>`;
    if (A.unter.startsWith('gegner')) return `<div class="voll">${gegnerSeiten(stand, A.unter)}</div>`;
    return `<div class="tafel rollen"><h2>Pause</h2><p class="einleitung">${zeit(S.zeit / N.SCHRITTE)} von ${zeit(N.DAUER)}, ${H.GRADE[S.grad].name}</p><div class="stapel">${knopf('weiter', 'Weiterspielen', 'glut')}${knopf('unter:zauber', 'Zauber dieser Nacht', '')}${knopf('unter:regeln', 'Regeln', '')}${zuGegnern(stand)}${knopf('option:ton', stand.optionen.ton ? 'Töne ausschalten' : 'Töne einschalten', 'still')}${knopf('insLager', 'Ins Lager (Nacht bleibt gespeichert)', 'still')}</div></div>`;
  }
  // Eine Zeile der Auswertung: Bild, was, Einzelheiten, Zahl
  const posten = (bild, was, mehr, n) => `<li>${bild}<b>${was}</b><small>${mehr}</small><em>${n}</em></li>`;
  // Woher der Schaden kam: Bild des Gegners statt eines Namens, dazu Rang und Art des Treffers. Die kleinsten Posten stehen zusammen in
  // einer Zeile, der tödliche Treffer aber immer für sich. hoechstens: so viele, dass alles auf ein Bildschirmfoto passt
  function verursacher(S, hoechstens) {
    const l = Object.entries(S.erlitten).sort((a, b) => b[1].summe - a[1].summe), rund = x => zahl(Math.max(1, Math.round(x))); if (!l.length) return '';
    const tot = q => !S.ergebnis.sieg && q === S.letzter && S.leben <= 0, viele = l.length > hoechstens + 1, zeigen = l.filter((x, i) => !viele || i < hoechstens || tot(x[0])), rest = l.filter(x => !zeigen.includes(x));
    return `<h3>Erlittener Schaden <small>${rund(l.reduce((a, x) => a + x[1].summe, 0))}</small></h3><ul class="posten erlitten">${zeigen.map(([q, x]) => {
      const { art, rang, weise } = N.quelleLesen(q), was = { nah: 'Berührung', dorn: 'Dorn', wucht: art === 'engel' ? 'Ansturm' : 'Sprung' }[weise];
      const wer = art === 'engel' ? 'Endgegner' : { anfuehrer: 'Anführer', waechter: 'Wächter' }[rang];
      return posten(figur(art, 21), wer ? wer + ', ' + was : was, `${x.n}-mal, max. ${rund(x.max)}${tot(q) ? ', tödlich' : ''}`, rund(x.summe));
    }).join('')}${rest.length ? posten('', `${rest.length} weitere`, `${rest.reduce((a, x) => a + x[1].n, 0)}-mal, max. ${rund(Math.max(...rest.map(x => x[1].max)))}`, rund(rest.reduce((a, x) => a + x[1].summe, 0))) : ''}</ul>`;
  }

  // Für die Entwicklungsphase: wie flüssig diese Nacht auf diesem Gerät lief
  function messung(A, o) {
    const m = A.messung; if (!m || !m.zeit) return '';
    return `<small>${Math.round(m.bilder / m.zeit)} Bilder/s, langsamste Sekunde ${Math.round(m.langsam)} bei ${zahl(m.gegner)} Gegnern${o.akku ? ' · Akku sparen' : ''}${G.Leinwand.voll() ? '' : ' · gröber'}</small>`;
  }
  // Mit welchen umgestellten Gegnern diese Nacht zu Ende ging
  const umgestellt = stand => { const l = Rg.SEITEN.map(s => [s, Rg.geaendert(stand.regler, s)]).filter(x => x[1].length); return l.length ? `<h3>Gegner umgestellt</h3><ul class="posten">${l.map(([s, ids]) => `<li>${abbild(s, 21)}<b>${WER[s][0]}</b><small>${ids.map(id => { const r = Rg.REGLER[id]; return `${r.name} ${mitEinheit(r, stand.regler[id])}`; }).join(', ')}</small></li>`).join('')}</ul>` : ''; };
  // Alles für ein einziges Bildschirmfoto: Ist die Überschrift weggescrollt, passt der Rest auf die Seite. Zweckmäßig statt schön
  function ende(stand, A) {
    const S = stand.nacht, E = S.ergebnis, P = stand.profil, top = Object.entries(S.schadenNach).sort((a, b) => b[1] - a[1]), summe = top.reduce((a, x) => a + x[1], 0) || 1;
    const wie = id => [S.evo[id] ? 'Evolution' : `Stufe ${S.raenge[id]}`].concat(S.linse[id] ? LINSEN[S.linse[id]].name : []).join(', '), talente = Ta.LISTE.filter(t => P.talente[t]).map(t => `${TALENTE[t].name} ${P.talente[t]}`);
    // Die Kopfzeile bleibt beim Blättern stehen: So ist auf jedem Bildschirmfoto zu sehen, um welche Nacht es geht
    return `<div class="voll ende ${E.sieg ? 'sieg' : ''}"><p class="welche"><b>Nacht ${zahl(P.bilanz.naechte)}</b> · ${H.GRADE[S.grad].name}${S.W.fluch ? ' · Fluch ' + Math.round(S.W.fluch / TALENTE.fluch.werte[0].je) : ''} · ${zeit(S.zeit / N.SCHRITTE)} · Stufe ${S.stufe} · ${sicher(G.FASSUNG || 'Entwicklung')}${messung(A, stand.optionen)}</p><div class="rollen"><h2>${E.sieg ? 'Endgegner besiegt' : 'Die Ruine behält dich'}</h2>${E.sieg ? `<p class="geschafft">Der Morgen graut, die Nacht ist gewonnen.${E.neuerGrad ? `<b>Level ${P.freierGrad + 1} ist offen: ${H.GRADE[P.freierGrad].name}</b>` : ''}</p>` : ''}
      <div class="auswertung"><p>${E.sieg ? '<b>Gewonnen</b>' : 'Gefallen'} · Besiegt ${zahl(S.besiegt)} · Anführer ${S.anfuehrer} · Gold +${zahl(S.gold)}</p>
      ${E.rekord ? '<p class="freigabe">Deine bisher längste Nacht</p>' : ''}${E.frei.length ? `<p class="freigabe">Neu: ${liste(E.frei.map(Fo.name))}</p>` : ''}${S.entdeckt.length ? `<p class="freigabe">Entdeckt: ${liste(S.entdeckt.map(e => EVOLUTIONEN[e].name))}</p>` : ''}${S.hand.length ? `<p>Nicht mehr gezündet: ${liste(S.hand.map(e => EVOLUTIONEN[e].name))}</p>` : ''}
      ${top.length ? `<h3>Deine Zauber <small>${zahl(summe)}</small></h3><ul class="posten genau">${top.map(([id, v]) => posten(medaillon(N.form(S, id), 28), FORMEN[N.form(S, id)].name, wie(id), `${zahl(v)}<small>${Math.round(v / summe * 100)} %</small>`)).join('')}</ul>` : ''}${verursacher(S, Math.max(6, 16 - top.length))}
      ${talente.length ? `<h3>Talente</h3><p>${talente.join(', ')}</p>` : ''}${umgestellt(stand)}</div></div>
      <div class="unterfuss neben">${knopf('senden', 'Auswertung', 'still')}${knopf('abschluss', 'Ins Lager', 'glut')}</div></div>`;
  }

  // Oben in der Nacht: jeder wache Zauber in der Reihenfolge, wie er erwacht ist, darunter ein Kästchen je Stufe. Auf der letzten Stufe leuchten sie weiß: Jetzt wartet
  // ein Fenster. Nach der Evolution wird daraus ein goldener Streifen. Wird in jedem Bild gefragt und darum gemerkt, bis sich etwas ändert
  let gemerkt = '', leistenbild = '';
  function leiste(S) {
    const plaetze = N.plaetze(S), da = Object.keys(S.raenge), voll = id => { const w = S.W.zauber[id]; return w && w.ernte ? Math.round((S.ladung[id] || 0) / Ln.ERNTE.zahl * 100) : -1; }, was = plaetze + da.map(id => N.form(S, id) + S.raenge[id] + ':' + voll(id)).join(); if (was === gemerkt) return leistenbild; gemerkt = was;
    return leistenbild = Array.from({ length: Math.max(plaetze, da.length) }, (_, i) => {
      const id = da[i]; if (!id) return '<span class="frei"></span>'; const v = voll(id);
      return `<span>${medaillon(N.form(S, id), 38)}${v < 0 ? '' : `<b class="ernte${v === 100 ? ' satt' : ''}" style="--v:${v}%"></b>`}${stufen(S, id)}</span>`;
    }).join('');
  }

  G.Masken = { leiste, lager, blatt, beginn, karten, truhe, truhenfund, TRUHE, hand, glocke, pause, ende, zeit, zahl, klein, sicher, reglerstand, wirklich, tatbild: id => `<div>${medaillon(id, 46)}<b>${Fo.name(id)}</b></div>` };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
