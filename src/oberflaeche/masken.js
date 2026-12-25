// Alle Masken als HTML-Text: Lager, Ausrüstung, Zauberbaum, Händlerin, Regeln, Fenster in der Nacht.
// Knöpfe tragen data-tat="name:wert"; was sie tun, steht in app.js.
(function (G) {
  'use strict';
  const Gr = G.Grafik, { ZAUBER, LISTE, AESTE, REIHENSTUFE, HOECHSTRANG } = G.Zauber, H = G.Heldin, Be = G.Beute, N = G.Nacht;
  const speicher = {};
  const uri = (k, fn) => speicher[k] || (speicher[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fn()));
  const img = (k, fn, b, h, kl, alt) => `<img src="${uri(k, fn)}" width="${b}" height="${h}" alt="${alt || ''}" draggable="false"${kl ? ` class="${kl}"` : ''}>`;
  const klein = (n, g) => img('k' + n, () => Gr.klein(n), g, g);
  const medaillon = (id, g, matt) => img('m' + id + (matt ? 1 : 0), () => Gr.medaillon(id, ZAUBER[id] && ZAUBER[id].ast, matt), g, g);
  const fenster = (d, b) => img('f' + d.guete + Be.BASEN[d.basis].bild, () => Gr.fenster(d.guete, Be.BASEN[d.basis].bild), b, b * 1.25);
  const figur = (n, h) => { const [w, k] = Gr.masse(n); return img('g' + n, () => Gr.figur(n), Math.round(w * h / k), h); };
  const zeit = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const zahl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
  const pz = x => Math.round(x * 100) + '\u00a0%';
  const sicher = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const knopf = (tat, text, kl, aus) => `<button class="knopf ${kl || ''}" data-tat="${tat}"${aus ? ' disabled' : ''}>${text}</button>`;
  const PLATZBILD = { waffe: 'stab', nebenhand: 'kugel', kopf: 'kapuze', leib: 'robe', haende: 'handschuhe', guertel: 'guertel', fuesse: 'stiefel', amulett: 'amulett', ring1: 'ring', ring2: 'ring' };

  // Ist das Stück stärker als das Angelegte?
  const besser = (P, d) => { const v = P.angelegt[H.platzFuer(P, d)]; return !v || Be.macht(d) > Be.macht(v); };
  const anzahlBesser = P => P.rucksack.filter(d => besser(P, d)).length;

  // ---------- Lager ----------
  function lager(stand, A) {
    const P = stand.profil, r = A.reiter;
    const inhalt = { nacht: start, ausruestung, zauber, haendlerin, mehr }[r](stand, A);
    const reiter = [['nacht', 'Nacht', klein('glut', 34), 0], ['ausruestung', 'Beute', img('dkrone', () => Gr.ding('krone'), 34, 34), anzahlBesser(P)], ['zauber', 'Zauber', img('zg', () => Gr.huelle(48, 48, Gr.ZEICHEN.glutherz()), 34, 34), P.punkte],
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
        loeschen: ['Spielstand löschen?', 'Stufe, Zauber, Beute und Gold sind dann weg. Das lässt sich nicht rückgängig machen.', 'loeschen', 'Endgültig löschen']
      }[b.was];
      i = `<h3 class="frage">${F[0]}</h3><p>${F[1]}</p><div class="knoepfe">${knopf(F[2], F[3], b.was === 'loeschen' ? 'gefahr' : 'glut')}${knopf('zu', 'Zurück', 'still')}</div>`;
    }
    return `<div class="schleier" data-tat="zu"></div><div class="blatt rollen${b.seite ? ' ruhig' : ''}" role="dialog" aria-modal="true">${i}</div>`;
  }

  // ---------- Zauberbaum ----------
  const SPALTE = [32, 71, 110], REIHE = [0, 44, 138, 232, 326];
  function zauber(stand, A) {
    const P = stand.profil, S = stand.nacht, inNacht = A.ansicht === 'nacht' && S;
    const r = inNacht ? N.gesamtraenge(stand) : P.raenge, stufe = inNacht ? N.gesamtstufe(stand) : P.stufe, W = inNacht ? S.W : H.werte(P);
    const aeste = Object.keys(AESTE).map(a => {
      const ids = LISTE.filter(id => ZAUBER[id].ast === a);
      const linien = ids.flatMap(id => ZAUBER[id].braucht.map(b => {
        const u = ZAUBER[b], o = ZAUBER[id], an = r[b] > 0;
        return `<path d="M${SPALTE[u.spalte]} ${REIHE[u.reihe]}L${SPALTE[o.spalte]} ${REIHE[o.reihe]}" stroke="${an ? Gr.ASTFARBEN[a][1] : '#2c3140'}" stroke-width="5"/>`;
      })).join('');
      return `<div class="ast"><h3>${AESTE[a].name}</h3><div class="baum"><svg width="142" height="376" aria-hidden="true">${linien}</svg>${ids.map(id => {
        const z = ZAUBER[id], n = r[id] || 0, offen = !H.lernbar(id, r, stufe), extra = (W.raenge[id] || 0) - n;
        return `<button class="knoten${n ? ' gelernt' : ''}${offen && !inNacht && P.punkte ? ' offen' : ''}" style="left:${SPALTE[z.spalte] - 29}px;top:${REIHE[z.reihe] - 29}px" data-tat="zauber:${id}"${A.zauber === id ? ' aria-pressed="true"' : ''} aria-label="${z.name}, Rang ${n}">${medaillon(id, 58, !n && !offen)}<b>${n || (extra > 0 ? 0 : '')}${extra > 0 ? `<i>+${extra}</i>` : ''}</b></button>`;
      }).join('')}</div></div>`;
    }).join('');
    const id = A.zauber || 'funken', z = ZAUBER[id], n = r[id] || 0, grund = H.lernbar(id, r, stufe);
    const jetzt = W.raenge[id] ? G.Zauber.werte(id, W) : null;
    const probe = Object.assign({}, W, { raenge: Object.assign({}, W.raenge, { [id]: (W.raenge[id] || W.alle + W[z.ast + 'rang']) + 1 }) });
    const dann = n < HOECHSTRANG ? z.zeilen(G.Zauber.werte(id, probe)) : null, zj = jetzt ? z.zeilen(jetzt) : null;
    const zeilen = (dann || zj).map(([k, v], i) => `<li>${k} ${zj ? `<b>${zj[i][1]}</b>` : ''}${dann && (!zj || zj[i][1] !== v) ? `<em>${v}</em>` : ''}</li>`).join('');
    const syn = Object.keys(z.synergie).map(s => `${ZAUBER[s].name} +${Math.round(z.synergie[s] * 100)}\u00a0%`).join(', ');
    return `${inNacht ? '' : `<header class="kopf"><h2>Zauberbaum</h2><p class="punkte">${P.punkte === 1 ? '<b>1</b> Punkt' : `<b>${P.punkte}</b> Punkte`}</p></header>`}
      <div class="aeste">${aeste}</div>
      <div class="zauberinfo rollen a-${z.ast}"><div class="zk"><h3>${z.name}</h3><span>Rang ${n}${W.raenge[id] > n ? ` (+${W.raenge[id] - n})` : ''} von ${HOECHSTRANG}</span></div><p>${z.text}</p><ul>${zeilen}</ul>
      ${syn ? `<p class="syn">Mehr Schaden je Rang: ${syn}</p>` : ''}
      ${inNacht ? '' : `<div class="knoepfe">${knopf('lernen:' + id, grund || (P.punkte ? (n ? 'Verbessern' : 'Lernen') : 'Keine Punkte übrig'), 'glut', !!grund || !P.punkte)}${H.verteilt(P) ? knopf('frage:umlernen', H.umlernPreis(P) ? `Vergessen (${H.umlernPreis(P)} Gold)` : 'Vergessen', 'still', P.gold < H.umlernPreis(P)) : ''}</div>`}</div>`;
  }

  // ---------- Händlerin ----------
  function haendlerin(stand) {
    const P = stand.profil, voll = P.rucksack.length >= H.RUCKSACK;
    return `${kopfzeile(P, 'Händlerin')}<div class="rollen"><p class="einleitung">Unter ihrem Tuch liegt immer etwas. Was genau, siehst du erst nach dem Bezahlen. Mindestens verzaubert ist es.</p>
      ${voll ? '<p class="warnung">Dein Rucksack ist voll. Verkaufe erst etwas.</p>' : ''}
      <div class="waren">${Object.keys(Be.ARTEN).map(a => { const k = H.wagnisPreis(P, a), b = { waffe: 'stab', nebenhand: 'kugel', kopf: 'krone', leib: 'robe', haende: 'handschuhe', guertel: 'guertel', fuesse: 'stiefel', amulett: 'amulett', ring: 'ring' }[a];
        return `<button class="ware" data-tat="wagen:${a}"${P.gold < k || voll ? ' disabled' : ''}>${img('d' + b, () => Gr.ding(b), 62, 62)}<b>${Be.ARTEN[a]}</b><span>${klein('gold', 20)}${zahl(k)}</span></button>`; }).join('')}</div></div>`;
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
      <h3>Glut und Karten</h3><p>Besiegte Gegner lassen Glut fallen. Ist der Balken oben voll, steigst du auf und wählst eine von drei Karten. Jede Karte gibt einem Zauber einen Rang, aber nur für diese Nacht. Zweimal je Nacht darfst du neu mischen.</p>
      <h3>Zauberbaum</h3><p>Nach jeder Nacht bekommt die Zauberin Erfahrung. Jede Stufe bringt einen Zauberpunkt, und Punkte im Baum bleiben dauerhaft. Mit ihnen startest du stärker, und die Karten der Nacht bauen darauf auf.</p>
      <p>Tiefere Reihen öffnen sich ab Stufe ${REIHENSTUFE.slice(2).join(', ').replace(/, (\d+)$/, ' und $1')}. In der Nacht zählen deine Aufstiege dabei mit. Jeder Zauber braucht seinen Vorgänger. Mehr als ${HOECHSTRANG} Ränge gibt es nur durch Ausrüstung. Viele Zauber stärken sich gegenseitig, das steht jeweils dabei.</p>
      <h3>Beute</h3><p>Ein Lichtstrahl zeigt, wo etwas liegt. Je mehr Strahlen das Fenster hat, desto besser ist das Stück: schlicht, verzaubert, meisterlich, sagenhaft. Sagenhafte Stücke haben eine eigene Wirkung. Der grüne Pfeil bedeutet: vermutlich stärker als das, was du trägst.</p>
      <p>Anlegen kannst du jederzeit, auch mitten in der Nacht: über die Pause oder mit einem Tipp auf die Meldung, die nach dem Aufsammeln unten erscheint. Bei Ringen wählst du, mit welcher Hand du vergleichst und wo du anlegst. Der Rucksack fasst ${H.RUCKSACK} Stücke. Was nicht mehr hineinpasst, wird zu Gold.</p>
      <h3>Truhen und Schreine</h3><p>Pfeile am Rand zeigen den Weg. Truhen geben Beute und Gold. Schreine segnen dich ${N.SEGENSDAUER} Sekunden lang: ${Object.values(N.SEGEN).map(s => s.text.replace(/^(Doppelte|Halber)/, w => w.toLowerCase())).join(', ')}.</p>
      <h3>Wer dich jagt</h3><ul class="arten">${g('daemon', 'Kommt langsam, aber nie allein.')}${g('fledermaus', 'Schnell und zerbrechlich, taucht in Schwärmen auf.')}${g('succubus', 'Hält Abstand. Leuchtet ihre Kugel hell auf, wirft sie gleich einen Dorn.')}${g('gargoyle', 'Aus Stein: zäh, langsam, schlägt hart zu.')}${g('vampir', 'Duckt sich unter seinen Umhang, dann springt er. Weich zur Seite aus.')}${g('engel', 'Wartet am Ende der Nacht. Zeigt er eine rote Bahn, stürmt er gleich los. Bläht er sich auf, fliegt ein Kranz aus Dornen: Lauf durch eine Lücke.')}</ul>
      <h3>Anführer</h3><p>Sie sind größer, golden umrandet und lassen immer Beute fallen. Manche sind besonders schnell oder zäh. Umgibt sie blaues Licht, macht ihre Nähe dich langsam. Umgibt sie violettes Licht, werfen sie ab und zu drei Dornen auf dich. Kurz vorher blähen sie sich auf.</p>
      <h3>Wenn die Nacht endet</h3><p>Beute und Erfahrung behältst du immer. Fällst du oder gibst du auf, bleibt nur die Hälfte des Goldes. Eine gewonnene Nacht öffnet die nächste: ${H.GRADE.map(x => x.name).join(', ')}. Dort sind die Gegner viel stärker und die Beute besser.</p>
      <h3>Händlerin</h3><p>Sie verkauft unbekannte Stücke der Art, die du dir aussuchst. Verkaufen kannst du im Rucksack, wenn du ein Stück antippst.</p>`;
  }

  // ---------- Fenster in der Nacht ----------
  function anfang() {
    return `<div class="tafel rollen"><h2>Womit beginnst du?</h2><p class="einleitung">Dein erster Zauberpunkt. Wieder vergessen kostet am Anfang nichts.</p><div class="karten">${['funken', 'eisdorn', 'zuckblitz'].map(id => karte(id, 'anfang:' + id, ZAUBER[id].text, [], AESTE[ZAUBER[id].ast].name)).join('')}</div></div>`;
  }
  const karte = (id, tat, text, zeilen, marke) => {
    const z = ZAUBER[id];
    return `<button class="karte a-${z ? z.ast : 'gabe'}" data-tat="${tat}">${medaillon(id, 76)}<span class="kt"><b>${z ? z.name : { '*heilung': 'Heilung', '*gold': 'Handvoll Gold', '*sog': 'Sog' }[id]}</b><em>${marke}</em><span>${text}</span>${zeilen.length ? `<span class="kz">${zeilen.map(([k, a, b]) => `<span>${k} ${a != null ? a + ' → ' : ''}<strong>${b}</strong></span>`).join('')}</span>` : ''}</span></button>`;
  };
  function karten(stand) {
    const S = stand.nacht, P = stand.profil, r = N.gesamtraenge(stand);
    const l = S.wahl.map((id, i) => {
      if (id[0] === '*') return karte(id, 'karte:' + i, { '*heilung': 'Füllt dein Leben ganz auf.', '*gold': '60 Gold auf die Hand.', '*sog': 'Zieht alle Glut heran, die herumliegt.' }[id], [], 'Gabe');
      const z = ZAUBER[id], n = r[id] || 0, neu = H.werte(P, Object.assign({}, S.karten, { [id]: (S.karten[id] || 0) + 1 }));
      const b = z.zeilen(G.Zauber.werte(id, neu)), a = S.W.raenge[id] ? z.zeilen(G.Zauber.werte(id, S.W)) : null;
      const zeilen = b.map(([k, v], j) => [k, a ? a[j][1] : null, v]).filter(x => x[1] !== x[2]).slice(0, a ? 4 : 3);
      return karte(id, 'karte:' + i, a ? '' : z.text, zeilen, n ? `Rang ${n} → ${n + 1}` : 'Neu');
    });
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
      ${top.length ? `<h3>Stärkste Zauber</h3><ul class="staerkste">${top.map(([id, v]) => `<li>${ZAUBER[id] ? medaillon(id, 34) : klein('dornfeind', 30)}<span><i style="width:${v / max * 100}%"></i><b>${ZAUBER[id] ? ZAUBER[id].name : 'Dornen'}</b></span><em>${zahl(v)}</em></li>`).join('')}</ul>` : ''}</div>
      <div class="unterfuss">${knopf('abschluss', 'Ins Lager', 'glut')}</div></div>`;
  }

  G.Masken = { lager, blatt, anfang, karten, pause, ende, zeit, zahl, klein, fenster, sicher, anzahlBesser };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
