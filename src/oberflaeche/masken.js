// Alle Masken als HTML-Text: Lager, Zauberfenster, Händlerin mit Talenten, Regeln, Fenster in der Nacht.
// Knöpfe tragen data-tat="name:wert"; was sie tun, steht in app.js.
(function (G) {
  'use strict';
  const Gr = G.Grafik, Zb = G.Zauber, { ZAUBER, LISTE, WEGE, WANDEL, LINSEN, FORMEN, ELEMENTE, HOECHSTRANG, SCHWELLE } = Zb, { TALENTE } = G.Talente, Ta = G.Talente, H = G.Heldin, N = G.Nacht;
  const speicher = {};
  const uri = (k, fn) => speicher[k] || (speicher[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fn()));
  const img = (k, fn, b, h, kl, alt) => `<img src="${uri(k, fn)}" width="${b}" height="${h}" alt="${alt || ''}" draggable="false"${kl ? ` class="${kl}"` : ''}>`;
  const klein = (n, g) => img('k' + n, () => Gr.klein(n), g, g);
  const medaillon = (id, g, matt) => img('m' + id + (matt ? 1 : 0), () => Gr.medaillon(id, (FORMEN[id] || LINSEN[id] || {}).element, matt), g, g);
  const figur = (n, h) => { const [w, k] = Gr.masse(n); return img('g' + n, () => Gr.figur(n), Math.round(w * h / k), h); };
  const zeit = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const zahl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
  const pz = x => Math.round(x * 100) + '\u00a0%';
  const sicher = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const knopf = (tat, text, kl, aus) => `<button class="knopf ${kl || ''}" data-tat="${tat}"${aus ? ' disabled' : ''}>${text}</button>`;
  const liste = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1];
  // ---------- Lager ----------
  function lager(stand, A) {
    const P = stand.profil, r = A.reiter;
    const inhalt = { nacht: start, zauber, haendlerin, mehr }[r](stand, A);
    const reiter = [['nacht', 'Nacht', klein('glut', 34)], ['zauber', 'Zauber', img('zg', () => Gr.huelle(48, 48, Gr.ZEICHEN['*zauber']()), 34, 34)], ['haendlerin', 'Händlerin', klein('gold', 34)], ['mehr', 'Mehr', img('buch', () => Gr.buch(), 34, 34)]];
    return `<section class="reiter-inhalt r-${r}">${inhalt}</section><nav class="leiste">${reiter.map(([id, n, b]) =>
      `<button data-tat="reiter:${id}"${id === r ? ' aria-current="page"' : ''}>${b}<span>${n}</span></button>`).join('')}</nav>`;
  }
  function kopfzeile(P, titel) {
    return `<header class="kopf"><h2>${titel}</h2><p>${klein('gold', 24)}<b>${zahl(P.gold)}</b></p></header>`;
  }
  function start(stand, A) {
    const P = stand.profil, S = stand.nacht;
    const grade = H.GRADE.map(g => {
      const zu = g.id > P.freierGrad;
      return `<button class="grad" data-tat="grad:${g.id}"${zu ? ' disabled' : ''}${g.id === P.grad ? ' aria-pressed="true"' : ''}>${g.name}<small>${zu ? 'verschlossen' : g.id === 0 ? 'zum Lernen' : 'Gold ×' + String(g.lohn).replace('.', ',')}</small></button>`;
    }).join('');
    return `${A.fassungNeu ? `<button class="neufassung" data-tat="erneuern">Neue Fassung – tippen</button>` : ''}
      <div class="titel">${img('titel', () => Gr.titel(400, 520), 400, 520)}<h1>Glutnacht</h1></div>
      <div class="stufe"><b>Nacht ${P.bilanz.naechte + 1}</b><span class="gold">${klein('gold', 22)}${zahl(P.gold)}</span></div>
      ${S ? `<div class="unterfuss">${knopf('fortsetzen', `Weiter bei ${zeit(S.zeit / N.SCHRITTE)}`, 'glut')}${knopf('frage:aufgeben', 'Nacht aufgeben', 'still')}</div>`
        : `<div class="grade">${grade}</div><div class="unterfuss">${knopf('los', 'In die Nacht', 'glut')}</div>`}`;
  }

  function blatt(stand, A) {
    const P = stand.profil, b = A.blatt;
    if (!b) return '';
    if (b.was === 'senden') return rahmen(senden(A.paket));
    const berichte = G.Auswertung.alle(), offen = b.was === 'loeschen' ? berichte.filter(x => !x.weg).length : 0;
    const F = {
      aufgeben: ['Nacht aufgeben?', 'Dein Gold und entdeckte Evolutionen behältst du.', 'aufgeben', 'Aufgeben'],
      talente: ['Alle Talente zurücksetzen?', `Du bekommst das ganze Gold wieder, ${zahl(H.talentWert(P))} Stück, und kannst neu wählen. Das kostet nichts.`, 'talenteZurueck', 'Neu wählen'],
      neuanfang: ['Alles neu', 'Die Zauber sind von Grund auf neu: sechs Elemente, jedes spielt sich anders. Dazu kommen Linsen und Vollendungen aus den Truhen der Anführer.</p><p>Darum beginnst du von vorne. Ausrüstung gibt es nicht mehr.', '', ''],
      unlesbar: ['Ein neuer Anfang', 'Der alte Spielstand war nicht lesbar. Du beginnst neu.', '', ''],
      nachtweg: ['Die Nacht ist vorbei', 'Die angefangene Nacht passt nicht zur neuen Fassung. Gold, Talente und Evolutionen sind noch da.', '', ''],
      berichte: ['Berichte löschen?', `Das Spiel vergisst die Berichte über ${naechte(berichte.length)}. Gold, Talente und Evolutionen bleiben. Was du schon gesendet hast, bleibt auf GitHub.`, 'berichteLoeschen', 'Berichte löschen'],
      loeschen: ['Spielstand löschen?', `Talente, Evolutionen und Gold sind dann weg, ebenso die gemerkten Auswertungen deiner letzten Nächte.${offen ? ` Noch nicht gesendet: ${naechte(offen)}.` : ''} Das lässt sich nicht rückgängig machen.`, 'loeschen', 'Endgültig löschen']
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
      <div class="stapel senden">${teil ? `<a class="knopf glut" href="${sicher(p.link)}" target="_blank" rel="noopener" data-tat="gesendet">Auf GitHub öffnen</a>` : ''}${knopf('kopieren', `Kopieren (${naechte(p.ids.length)})`, '')}${knopf('zu', 'Zurück', 'still')}</div>`;
  }

  // ---------- Zauberfenster ----------
  // Rundes Fenster: innen die sechs Grundzauber, außen ihre Wege, darunter die Linsen. Entdeckte Wege leuchten
  function zauber(stand, A) {
    const P = stand.profil, R = Gr.ROSETTE, offen = w => !!P.wege[w], wahl = FORMEN[A.zauber] || LINSEN[A.zauber] ? A.zauber : LISTE[0];
    const ort = (winkel, radius, g) => { const w = winkel * Math.PI / 180; return `left:${(R.mitte + Math.cos(w) * radius - g / 2).toFixed(1)}px;top:${(R.mitte + Math.sin(w) * radius - g / 2).toFixed(1)}px`; };
    const an = id => wahl === id ? ' aria-pressed="true"' : '';
    const knoten = LISTE.map((id, i) => {
      const z = ZAUBER[id], w = i * 60 - 120;
      return `<button class="knoten" style="${ort(w, R.innen, 62)}" data-tat="zauber:${id}"${an(id)} aria-label="${z.name}">${medaillon(id, 62)}</button>`
        + z.wege.map((g, k) => `<button class="knoten weg" style="${ort(w - 15 + k * 30, R.aussen, 52)}" data-tat="zauber:${g}"${an(g)} aria-label="${offen(g) ? WEGE[g].name : 'Unbekannte Evolution'} von ${z.name}">${medaillon(offen(g) ? g : '*unbekannt', 52, !offen(g))}</button>`).join('');
    }).join('');
    const felder = LISTE.map(id => ({ element: ZAUBER[id].element, an: true, wege: ZAUBER[id].wege.map(offen) }));
    return `<header class="kopf"><h2>Zauber</h2><p><b>${Zb.WEGLISTE.filter(offen).length}</b> von ${Zb.WEGLISTE.length} Evolutionen</p></header>
      <div class="baum"><img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(Gr.rosette(felder))}" width="${R.breite}" height="${R.breite}" alt="" draggable="false">${knoten}</div>
      <div class="linsen">${Zb.LINSENLISTE.map(l => `<button class="knoten linse" data-tat="zauber:${l}"${an(l)} aria-label="${LINSEN[l].name}">${medaillon(l, 48)}</button>`).join('')}</div>
      ${LINSEN[wahl] ? linseninfo(P, wahl) : WEGE[wahl] ? weginfo(P, wahl) : zauberinfo(P, wahl)}`;
  }
  const werteliste = l => `<ul>${l.map(([k, a, b]) => `<li>${k} ${a != null ? `<b>${a}</b>` : ''}${b != null && String(b) !== String(a) ? `<em>${b}</em>` : ''}</li>`).join('')}</ul>`;
  // Bilder, die auseinander folgen: Zauber, Evolution, Linse, Vollendung
  const HIN = '<u class="hin"></u>', zweig = (inhalt, kl) => `<div class="zweig ${kl || ''}">${inhalt}</div>`, paar = (v, lage, g) => `<span class="paar ${lage}">${medaillon(WANDEL[v].linse, g)}${HIN}${medaillon(v, g + 6)}</span>`;
  // Werte einer Gestalt bei ihrem ersten und ihrem letzten Rang, mit allen Talenten
  function spanne(P, id, von, bis) { const W = H.werte(P), a = FORMEN[id].zeilen(Zb.werte(id, von, W)), b = FORMEN[id].zeilen(Zb.werte(id, bis, W)); return werteliste(a.map(([k, v], i) => [k, v, b[i][1]])); }
  const tafelinfo = (element, titel, marke, inhalt) => `<div class="zauberinfo rollen a-${element}"><div class="zk"><h3>${titel}</h3><span>${marke}</span></div>${inhalt}</div>`;
  function zauberinfo(P, id) {
    const z = ZAUBER[id], da = z.wege.filter(w => P.wege[w]).map(w => WEGE[w].name);
    return tafelinfo(z.element, z.name, ELEMENTE[z.element].name, `<p>${z.text}</p><p class="syn">${ELEMENTE[z.element].merkmal}</p>${spanne(P, id, 1, SCHWELLE.weg)}
      <p class="syn">Werte von Rang 1 bis ${SCHWELLE.weg}. Weiter geht es nur mit einer Evolution. ${!da.length ? 'Seine beiden sind noch unentdeckt.' : `Du kennst: ${da.join(' und ')}.${da.length < 2 ? ' Eine ist noch unentdeckt.' : ''}`}</p>`);
  }
  const VOLL = H.GRADE.find(g => g.vollendung).name;   // ab diesem Grad gibt es Vollendungen
  const RANDFARBE = Gr.RANDFARBE, PFEILFARBE = { feuer: 'in Orange', eis: 'in Blau', blitz: 'in Violett', wasser: 'in Grün', licht: 'in Gelb', klinge: 'in Silber' };
  function weginfo(P, w) {
    const g = WEGE[w];
    if (!P.wege[w]) return tafelinfo(g.element, 'Unbekannte Evolution', 'für ' + ZAUBER[g.von].name, `<p>Sie steckt in einem zerbrochenen Fenster draußen in der Ruine. Bringe in der Nacht ${ZAUBER[g.von].name} schneller voran als deine anderen Zauber. Dann leuchtet nach ${N.FENSTER.ab} Minuten sein Fenster auf, und mit Rang ${SCHWELLE.weg} öffnet es sich. Du findest es mit dem Spitzbogen am Rand ${PFEILFARBE[g.element]}.</p>`);
    return tafelinfo(g.element, g.name, 'für ' + ZAUBER[g.von].name, `<p>${g.text}</p>
      ${g.wandel.map(v => `<div class="fuehrt">${paar(v, 'offen', 40)}<p>Mit der ${LINSEN[WANDEL[v].linse].name}: <b>${WANDEL[v].name}.</b> ${WANDEL[v].text}</p></div>`).join('')}<p class="syn">Vollendungen gibt es ab ${VOLL}, erst mit Rang ${SCHWELLE.wandel}. Werte als ${g.name} von Rang ${SCHWELLE.weg} bis ${HOECHSTRANG}:</p>${spanne(P, w, SCHWELLE.weg, HOECHSTRANG)}`);
  }
  function linseninfo(P, l) {
    const g = LINSEN[l], alle = Object.values(WANDEL).filter(x => x.linse === l), v = alle.filter(x => P.wege[x.weg]);
    return tafelinfo('gabe', g.name, 'aus Truhen', `<p>${g.text}</p><p class="syn">Passt in jeden Zauber.${g.gegen ? ` Schließt sich mit der ${LINSEN[g.gegen].name} aus.` : ''} Jeder Zauber fasst ${Zb.LINSENPLAETZE} Linsen.</p>
      <div class="zweige">${v.map(x => zweig(`${medaillon(x.weg, 38)}${HIN}${medaillon(x.id, 44)}<b>${x.name}</b><small>aus ${WEGE[x.weg].name}</small>`)).join('')}</div>
      <p class="syn">${v.length < alle.length ? `Führt ab ${VOLL} zu ${alle.length} Vollendungen, ${v.length ? alle.length - v.length === 1 ? 'eine fehlt' : alle.length - v.length + ' fehlen' : 'alle fehlen'} dir noch.` : ''}</p>`);
  }

  // ---------- Händlerin ----------
  function haendlerin(stand) {
    const P = stand.profil;
    const talent = id => {
      const t = TALENTE[id], n = P.talente[id] || 0, k = H.talentPreis(P, id);
      return `<button class="talent t-${t.gruppe}" data-tat="talent:${id}"${!k || P.gold < k ? ' disabled' : ''}>${medaillon(id, 44)}<span><b>${t.name}</b>${Ta.zeilen(id, n).map(([was, jetzt], i) => `<span>${was} ${n ? jetzt : ''}${n && k ? ' → ' : ''}${k ? `<strong>${Ta.zeilen(id, n + 1)[i][1]}</strong>` : ''}</span>`).join('')}
        <span class="unten"><i class="raenge" aria-label="Rang ${n} von ${t.preise.length}">${'<u class="an"></u>'.repeat(n)}${'<u></u>'.repeat(t.preise.length - n)}</i>${k ? `<em>${klein('gold', 18)}${zahl(k)}</em>` : '<em>voll</em>'}</span></span></button>`;
    };
    const talente = Object.keys(Ta.GRUPPEN).map(g => `<h4>${Ta.GRUPPEN[g]}</h4><div class="talente">${Ta.LISTE.filter(id => TALENTE[id].gruppe === g).map(talent).join('')}</div>`).join('');
    return `${kopfzeile(P, 'Händlerin')}<div class="rollen"><p class="einleitung">Talente wirken in jeder Nacht, vom ersten Schritt an.</p>${talente}
      <div class="knoepfe">${knopf('frage:talente', 'Talente zurücksetzen', 'still', !H.talentWert(P))}</div></div>`;
  }

  // ---------- Mehr ----------
  function mehr(stand, A) {
    const P = stand.profil, o = stand.optionen, B = P.bilanz;
    if (A.unter === 'regeln') return `<header class="kopf"><h2>Regeln</h2>${knopf('unter:', 'Zurück', 'still klein')}</header><div class="rollen regeln">${regeln()}</div>`;
    const schalter = (k, t, klein) => `<button class="schalter" role="switch" aria-checked="${!!o[k]}" data-tat="option:${k}"><span>${t}${klein ? `<small>${klein}</small>` : ''}</span><i></i></button>`;
    return `<header class="kopf"><h2>Mehr</h2></header><div class="rollen">${knopf('unter:regeln', 'Regeln nachlesen', 'glut')}
      <h3>Einstellungen</h3>${schalter('ton', 'Töne')}${schalter('zahlen', 'Schadenszahlen')}${schalter('akku', 'Akku sparen', '30 Bilder je Sekunde, etwas weniger weich')}
      <h3>Bisher</h3><dl class="bilanz"><dt>Nächte</dt><dd>${zahl(B.naechte)}</dd><dt>Überstanden</dt><dd>${zahl(B.siege)}</dd><dt>Längste Nacht</dt><dd>${zeit(B.laengste)}</dd><dt>Gegner besiegt</dt><dd>${zahl(B.besiegt)}</dd></dl>
      <h3>Auswertung</h3><p class="einleitung">Das Spiel merkt sich deine letzten 20 Nächte. Du kannst sie senden, damit das Spiel besser wird. Von selbst sendet es nie etwas.</p>${knopf('senden', 'Auswertung senden', '')}${knopf('frage:berichte', 'Berichte löschen', 'still', !G.Auswertung.alle().length)}
      <h3>Spielstand</h3><p class="einleitung">Alles wird von selbst auf diesem Gerät gespeichert. Löschst du das Symbol vom Home-Bildschirm, ist auch der Spielstand weg.</p>${knopf('frage:loeschen', 'Spielstand löschen', 'gefahr')}
      <p class="fassung">Glutnacht ${sicher(G.FASSUNG || 'Entwicklung')}</p></div>`;
  }
  function regeln() {
    const g = (n, t) => `<li>${figur(n, 50)}<span>${t}</span></li>`, m = (id, t) => `<li>${medaillon(id, 50)}<span>${t}</span></li>`, W0 = H.werte(H.neu(1));
    return `<h3>Worum es geht</h3><p>Überstehe eine Nacht in der Burgruine. Nach ${N.DAUER / 60} Minuten reißt der Himmel auf, und der stärkste Gegner kommt herab. Besiegst du ihn, graut der Morgen und die Nacht ist gewonnen.</p>
      <h3>Laufen und zaubern</h3><p>Lege den Finger irgendwo aufs Feld und ziehe in die Richtung, in die du laufen willst. Die Zauberin läuft immer mit vollem Tempo. Lässt du los, bleibt sie stehen. Zaubern geht von allein.</p>
      <p>Berühren dich Gegner oder Dornen, verlierst du Leben. Danach bist du eine Viertelsekunde lang durchscheinend und nichts kann dir etwas anhaben. Berühren dich mehrere Gegner zugleich, trifft nur der stärkste.</p>
      <h3>Sechs Elemente</h3><ul class="arten">${LISTE.map(id => m(id, `<b>${ZAUBER[id].name}.</b> ${ELEMENTE[ZAUBER[id].element].merkmal}`)).join('')}</ul>
      <p>Kleine Zauber suchen sich ihre Gegner selbst. Große folgen festen Bahnen, damit du sie vorausahnst: Sie wirken rund um dich, wandern im Uhrzeigersinn oder gehen dorthin, wohin du läufst, und nach hinten.</p>
      <p>Mit einem Zauber beginnst du die Nacht. Bis zu ${Zb.PLAETZE} können wach sein, wähle also gut. Zauber stärken sich nie gegenseitig. Jeder wirkt für sich.</p>
      <h3>Aufstieg</h3><p>Besiegte Gegner lassen Glut fallen. Ist der Balken oben voll, steigst du auf und wählst eine von drei Karten: Sie weckt einen neuen Zauber oder gibt einem wachen einen Rang. Jeder Rang bringt etwas anderes, die Karte zeigt, was sich ändert.</p>
      <p>Ein Zauber geht nur bis Rang ${SCHWELLE.weg}. Kennst du eine seiner <b>Evolutionen</b>, liegt sie dann beim Aufstieg als Karte bereit. Sie gibt ihm eine neue Gestalt und führt ihn weiter bis Rang ${HOECHSTRANG}. Jeder Zauber hat zwei, es geht aber nur eine je Nacht. Sind alle deine Zauber am Ende, bringt der Aufstieg nur noch Heilung, Gold oder einen Sog.</p>
      <h3>Was auf dem Boden liegt</h3><ul class="arten">${[['glut', 'Glut', 'Füllt den Balken oben. Je größer der Stein, desto mehr ist er wert.'], ['glutrot', 'Sammelstein', 'Rote Glut, die besonders viel wert ist.'], ['gold', 'Gold', 'Für Talente bei der Händlerin.'], ['trank', 'Trank', 'Heilt ein Viertel deines Lebens.'], ['sog', 'Sog', 'Zieht alle Glut und alles Gold zu dir, auch die roten Steine. Sehr selten.']].map(([a, n, t]) => `<li>${klein(a, 46)}<span><b>${n}.</b> ${t}</span></li>`).join('')}</ul>
      <p>Liegen ${N.GLUTVOLL} Glutsteine im Bild, färbt sich der Stein rot, der am weitesten von dir entfernt ist. Er nimmt von da an alle neue Glut auf, bis du ihn holst oder weit fortläufst. Je länger du wartest, desto mehr bringt er. Glut, die du sehr weit zurücklässt, rückt nach und nach zu ihm auf. Verloren geht nichts.</p><p>Säulen, Mauern und Schutt sind nur Verzierung. Du läufst einfach darüber.</p>
      <h3>Truhen</h3><p>Alle zwei Minuten kommt ein Anführer, der erste nach einer. Jeder lässt eine Truhe zurück. Sie bleibt liegen, bis du sie holst. Auch sie bietet drei Karten zur Wahl, aber andere:</p>
      <p><b>Linsen</b> setzt du in einen wachen Zauber. Sie ändern, wie er wirkt. Jede passt in jeden Zauber. Jeder fasst ${Zb.LINSENPLAETZE}, und sie bleiben die ganze Nacht darin. Entwickelt er sich, passen sie sich seiner neuen Gestalt an: Dieselbe Linse tut in jeder Evolution etwas anderes. Die Karte sagt, was.</p>
      <p><b>Vollendungen</b> sind die letzte Gestalt. Es gibt sie erst ab ${VOLL}. Jede Evolution hat zwei, und jede braucht eine andere Linse. Steckt sie im Zauber und hat er Rang ${SCHWELLE.wandel}, liegt die Vollendung in der nächsten Truhe. Führt eine Linse dorthin, hat ihre Karte einen goldenen Rand. Verbaut eine Karte die letzte Vollendung eines Zaubers, warnt sie dich in Rot. In der Pause siehst du unter „Zauber dieser Nacht“, was noch geht.</p>
      <h3>Linsen</h3><ul class="arten">${Zb.LINSENLISTE.map(l => m(l, `<b>${LINSEN[l].name}.</b> ${LINSEN[l].text}`)).join('')}</ul><p>Pentagramm, Strudel und Geist tragen das Element ihres Zaubers: Aus dem Feuerball setzen sie in Brand, aus der Frostwelle lassen sie erstarren. Auch was ein Geist wirkt, kann das Pentagramm auslösen. Stecken Bannlinse und Strudellinse im selben Zauber, wechseln sie sich ab: erst der Strudel, beim nächsten Einsatz das Pentagramm. Sammellinse und Streulinse schließen sich aus.</p>
      <h3>Zerbrochene Fenster</h3><p>Am Anfang kennst du keine Evolution. Nach ${N.FENSTER.ab} Minuten leuchtet weit draußen ein zerbrochenes Fenster auf, eines je Nacht. Es gehört zu dem Zauber mit dem höchsten Rang, dem noch eine Evolution fehlt, und hat seine Farbe. Es öffnet sich, sobald er Rang ${SCHWELLE.weg} hat. Kommst du dann näher, erwacht ein steinerner Wächter. Läufst du fort, kehrt er zurück und behält seine Wunden.</p>
      <p>Besiegst du ihn, setzt sich das Fenster zusammen und du entdeckst eine Evolution, die dir noch fehlt. Sie gehört dir für immer, auch wenn du die Nacht verlierst: In späteren Nächten liegt sie beim Aufstieg bereit, sobald ihr Zauber Rang ${SCHWELLE.weg} hat. Der Zauber entwickelt sich sofort. Hat er das heute schon getan, wählst du: Entweder wechselt er mit Rang und Linsen in die neue Gestalt, oder er bleibt, wie er ist, und du bekommst eine Truhe.</p><p>Kennst du von allen deinen Zaubern schon beide Evolutionen, ist das Fenster zu und es gibt dort nur eine Truhe. Andere Zauber mitzunehmen lohnt sich also.</p>
      <h3>Schreine</h3><p>Sie tauchen von selbst auf und segnen dich ${N.SEGENSDAUER} Sekunden lang: ${Object.values(N.SEGEN).map(s => s.text.replace(/^(Doppelte|Halber)/, w => w.toLowerCase())).join(', ')}. Läufst du zu weit fort, verschwindet der Schrein, und nach einer Weile kommt anderswo ein neuer.</p>
      <h3>Zeichen am Rand</h3><p>Sie zeigen, in welcher Richtung etwas liegt:</p><ul class="arten">${[['fenster', RANDFARBE.feuer, 'Zerbrochenes Fenster, in der Farbe seines Elements'], ['truhe', '', 'Truhe, immer die nächste'], ['schrein', '', 'Schrein'], ['engel', '', 'Der Endgegner']].map(([a, f, t]) => `<li>${img('rand' + a, () => Gr.randzeichen(a, f), 50, 50)}<span>${t}</span></li>`).join('')}</ul>
      <h3>Neu mischen</h3><p>${N.MISCHEN === 2 ? 'Zweimal' : N.MISCHEN + '-mal'} je Nacht darfst du die Karten gegen neue tauschen, beim Aufstieg oder an einer Truhe. Gibt es keine anderen, geht es nicht. Mit dem Talent ${TALENTE.mischen.name} geht es öfter.</p>
      <h3>Wer dich jagt</h3><p>Je länger die Nacht dauert, desto zäher werden die Gegner und desto härter schlagen sie zu.</p><ul class="arten">${g('daemon', 'Kommt langsam, aber nie allein.')}${g('fledermaus', 'Schnell und zerbrechlich, taucht in Schwärmen auf.')}${g('succubus', 'Hält Abstand. Leuchtet ihre Kugel hell auf, wirft sie gleich einen Dorn.')}${g('gargoyle', 'Aus Stein: zäh, langsam, schlägt hart zu.')}${g('vampir', 'Zerfällt beim Sterben in zwei Fledermäuse. Nur als Anführer springt er: Glüht er rot auf, zeigt eine Spur wohin. Weich zur Seite aus.')}${g('engel', 'Wartet am Ende der Nacht. Zeigt er eine rote Bahn, stürmt er gleich los und trifft mit voller Wucht. Bläht er sich auf, fliegt ein Kranz aus Dornen: Lauf durch eine Lücke.')}</ul>
      <h3>Einkreisung</h3><p>Dreimal je Nacht zieht sich ein Kreis aus Gargoyles langsam um dich zu. Sie lassen sich nicht beiseiteschieben: Schlag dir eine Lücke und lauf hindurch, dann löst sich der Kreis auf. Wird er ganz eng, greifen sie dich einzeln an.</p>
      <h3>Anführer</h3><p>Sie sind größer und golden umrandet. Manche sind besonders schnell. Umgibt sie blaues Licht, macht ihre Nähe dich langsam. Umgibt sie violettes Licht, werfen sie ab und zu drei Dornen auf dich. Kurz vorher blähen sie sich auf.</p><p>Trifft dich ein Anführer oder ein Wächter, tut das sehr weh. Danach bleibt er ${N.INNEHALTEN === 1 ? 'eine Sekunde' : N.INNEHALTEN + ' Sekunden'} lang stehen: Nutze sie, um Abstand zu gewinnen.</p>
      <h3>Gold und Talente</h3><p>Gold liegt bei Gegnern, in Truhen und wartet am Morgen auf dich. Du behältst es immer. Bei der Händlerin kaufst du damit Talente. Sie wirken in jeder Nacht. Du kannst jederzeit alle zurücksetzen und bekommst das ganze Gold wieder.</p>
      <p>Ein Volltreffer macht doppelten Schaden, ohne Talente bei ${pz(W0.krit)} aller Treffer. Als ${TALENTE.glueck.name} triffst du öfter voll und findest mehr Tränke. Manchmal liegt beim Aufstieg eine vierte Karte, oder du wählst an einer Truhe zweimal. ${TALENTE.ruestung.name} mildert Treffer und wirft Schaden auf alle zurück, die dich berühren. Mit der ${TALENTE.wiederkehr.name} stehst du einmal je Nacht wieder auf. ${TALENTE.geschosse.name} geben jedem Zauber eines mehr.</p>
      <p>Der ${TALENTE.fluch.name} ist für Erfahrene: Je Rang haben alle Gegner ${pz(TALENTE.fluch.werte[0].je)} mehr Leben, schlagen härter zu, laufen schneller und kommen in größerer Zahl. Dafür gibt es ${pz(TALENTE.fluch.werte[1].je)} mehr Gold.</p>
      <h3>Drei Nächte</h3><p>Eine gewonnene Nacht öffnet die nächste: ${H.GRADE.map(x => x.name).join(', ')}. Dort sind die Gegner viel stärker, und es gibt mehr Gold. Vollendungen gibt es ab ${VOLL}.</p>`;
  }

  // ---------- Fenster in der Nacht ----------
  // Vor der Nacht: Welcher Zauber ist von Anfang an wach? Der von letztem Mal steht oben
  function beginn(stand) {
    const P = stand.profil, l = LISTE.slice().sort((a, b) => (b === P.beginn) - (a === P.beginn));
    return `<div class="tafel rollen"><h2>Womit beginnst du?</h2><p class="einleitung">Dieser Zauber ist von Anfang an wach. Bis zu ${Zb.PLAETZE - 1} weitere weckst du beim Aufstieg.</p><div class="karten viele">${l.map(id => karte({ tat: 'beginn:' + id, bild: medaillon(id, 58), name: ZAUBER[id].name, element: ZAUBER[id].element, marke: ELEMENTE[ZAUBER[id].element].name, text: ZAUBER[id].text })).join('')}</div><div class="knoepfe">${knopf('weiter', 'Zurück', 'still')}</div></div>`;
  }
  // Die Linsenplätze eines Zaubers: gefüllt oder leer
  const plaetze = (drin, g) => Array.from({ length: Zb.LINSENPLAETZE }, (_, i) => drin[i] ? medaillon(drin[i], g) : '<i></i>').join('');
  // zeilen: [Beschriftung, vorher oder null, nachher]
  const karte = k => `<button class="karte a-${k.element || 'gabe'}${k.kl ? ' ' + k.kl : ''}" data-tat="${k.tat}"><span class="bild">${k.bild}</span><span class="kt"><b>${k.name}</b><em>${k.marke}</em>${k.text ? `<span>${k.text}</span>` : ''}${k.zeilen && k.zeilen.length ? `<span class="kz">${k.zeilen.map(([was, a, b]) => `<span>${was} ${a != null ? a + ' → ' : ''}<strong>${b}</strong></span>`).join('')}</span>` : ''}${k.bilder ? `<span class="paare">${k.bilder}</span>` : ''}${k.hinweis ? `<span class="hinweis">${k.hinweis}</span>` : ''}${k.warnung ? `<span class="warnung">${k.warnung}</span>` : ''}</span></button>`;
  const GABE = { '*heilung': ['Heilung', 'Füllt dein Leben ganz auf.'], '*gold': ['Handvoll Gold', 'Gleich auf die Hand.'], '*sog': ['Sog', 'Zieht alle Glut und alles Gold heran, das herumliegt.'] };
  function auswahl(stand, id, i) {
    const S = stand.nacht, k = N.karteLesen(id), tat = 'karte:' + i;
    if (k.art === 'gabe') return karte({ tat, bild: medaillon(id, 76), name: GABE[id][0], marke: 'Gabe', text: GABE[id][1] });
    const { form, vorher, nachher } = N.vorschau(stand, id), z = FORMEN[form], element = z.element, neu = z.zeilen(nachher), bild = medaillon(form, 76), was = ZAUBER[k.von].name;
    // Was sich an den Werten ändert, solange die Gestalt dieselbe bleibt
    const anders = () => { const alt = z.zeilen(vorher); return neu.map(([n, v], j) => [n, alt[j][1], v]).filter(x => String(x[1]) !== String(x[2])).slice(0, 4); };
    const kurz = n => neu.slice(0, n).map(([n, v]) => [n, null, v]);
    const voll = N.vollendbar(S), warnung = N.versperrt(stand, id) || (k.art === 'weg' && voll && N.aussicht(S, id).every(x => x[1] === 'zu')) ? `Danach erreicht ${k.art === 'weg' ? z.name : FORMEN[N.form(S, k.von)].name} heute keine Vollendung mehr.` : '';
    if (k.art === 'rang') return vorher ? karte({ tat, bild, element, name: z.name, marke: `Rang ${S.raenge[id]} → ${S.raenge[id] + 1}`, zeilen: anders(), hinweis: schwelle(stand, id, S.raenge[id] + 1) }) : karte({ tat, bild, element, name: z.name, marke: 'Neu', text: z.text, hinweis: neuheit(stand, id) });
    if (k.art === 'weg') {
      const v = voll ? N.aussicht(S, id) : [], schon = v.find(x => x[1] === 'drin');
      return karte({ tat, bild, element, name: z.name, marke: 'Evolution', text: z.text, zeilen: kurz(2), warnung, bilder: v.map(([x, lage]) => `<span class="${lage}">${paar(x, lage, 30)}<b>${WANDEL[x].name}</b></span>`).join(''), hinweis: `${was} entwickelt sich und geht dann bis Rang ${HOECHSTRANG}.${fensterDa(S, k.von) ? ' In seinem Fenster wartet noch die andere.' : ''}${schon ? ` Die ${LINSEN[WANDEL[schon[0]].linse].name} steckt schon.` : ''}` });
    }
    if (k.art === 'wandel') return karte({ tat, bild, element, kl: 'wandel', name: z.name, marke: 'Vollendung', text: z.text, hinweis: `Aus ${WEGE[z.weg].name}.` });
    // Führt die Linse zu einer Vollendung, bekommt die Karte einen goldenen Rand und zeigt sie
    const L = LINSEN[k.id], ziel = N.fuehrtZu(stand, k.id, k.von), drin = N.drin(S, k.von);
    return karte({ tat, element, kl: 'mitlinse' + (ziel.length ? ' gut' : ''), bild: medaillon(form, 76) + `<span class="drin">${plaetze(drin, 35)}</span>`, name: medaillon(k.id, 36) + L.name, marke: 'für ' + z.name, text: L.bei ? L.bei[z.weg || form] : L.text, zeilen: L.zeilen ? L.zeilen(nachher).map(([n, v]) => [n, null, v]) : anders(), warnung,
      bilder: ziel.map(v => `<span>${medaillon(v, 36)}<b>${S.wege[k.von] ? 'Führt zu ' : `Als ${WEGE[WANDEL[v].weg].name} später: `}${WANDEL[v].name}</b></span>`).join(''), hinweis: !ziel.length && drin.length ? `Darin steckt schon: ${LINSEN[drin[0]].name}.` : '' });
  }
  // Steht das Fenster dieses Zaubers noch unberührt draußen?
  const fensterDa = (S, id) => S.orte.some(o => o.art === 'fenster' && o.von === id && o.birgt && !o.ganz);
  // Ein neuer Zauber: Fehlt ihm noch etwas, und was heißt das heute? Verraten wird nur, dass etwas fehlt, nie was
  function neuheit(stand, id) {
    const n = N.fehlt(stand, id).length; if (!n) return '';
    if (!stand.nacht.regie.fenster) return `${n > 1 ? 'Zwei Evolutionen sind' : 'Eine Evolution ist'} noch unentdeckt.`;
    return n > 1 ? `Ohne Evolution geht er heute nur bis Rang ${SCHWELLE.weg}.` : '';
  }
  // Was dieser Rang möglich macht, sonst nichts
  function schwelle(stand, id, rang) {
    const S = stand.nacht, v = N.erreichbar(stand, id);
    if (rang === SCHWELLE.weg && !S.wege[id]) return [ZAUBER[id].wege.some(w => stand.profil.wege[w]) ? 'Danach kann er sich entwickeln.' : '', fensterDa(S, id) ? `Mit Rang ${rang} öffnet sich sein Fenster.` : ''].filter(Boolean).join(' ');
    if (rang !== SCHWELLE.wandel || !S.wege[id] || !v.length) return '';
    const da = v.find(x => N.drin(S, id).includes(WANDEL[x].linse)); return da ? `Mit Rang ${rang} liegt ${WANDEL[da].name} in der nächsten Truhe.` : `Rang ${rang} reicht für seine Vollendung. Es fehlt nur die passende Linse.`;
  }
  function karten(stand) {
    const S = stand.nacht, neue = N.andereKarten(stand), truhe = S.aus === 'truhe', frei = Zb.PLAETZE - N.wach(S).length, satt = !truhe && S.wahl.every(id => id[0] === '*');
    const zeile = truhe ? S.truhen > 1 ? '<b>Doppelter Fund!</b> Du darfst zweimal wählen.' : 'Wähle, was du aus ihr nimmst.' : satt ? N.wach(S).every(id => S.wege[id]) ? 'Deine Zauber haben alle den höchsten Rang.' : 'Höher geht es heute nicht. Dafür fehlen noch Evolutionen.' : S.wahl.length > 3 ? '<b>Glück gehabt!</b> Eine vierte Karte.' : frei ? `Noch ${frei === 1 ? 'ein Platz' : frei + ' Plätze'} für neue Zauber.` : '';
    return `<div class="tafel unten rollen"><h2>${truhe ? 'Truhe' : 'Aufstieg'}</h2>${zeile ? `<p class="einleitung">${zeile}</p>` : ''}<div class="karten">${S.wahl.map((id, i) => auswahl(stand, id, i)).join('')}</div><div class="knoepfe">${knopf('mischen', !S.mischen ? 'Nichts mehr zu mischen' : neue ? `Neu mischen (${S.mischen})` : 'Keine anderen Karten', 'still', !S.mischen || !neue)}</div></div>`;
  }
  // Was aus einem Zauber heute noch werden kann. Vor der Evolution beide Zweige, danach nur noch der gewählte
  const LAGE = { drin: 'Linse steckt', offen: 'Linse fehlt', zu: 'heute nicht mehr' };
  function zukunft(stand, id) {
    const S = stand.nacht, weg = S.wege[id], rang = S.raenge[id], v = N.erreichbar(stand, id), kennt = ZAUBER[id].wege.filter(w => stand.profil.wege[w]);
    const voll = N.vollendbar(S), spaeter = ` Vollendungen gibt es ab ${VOLL}.`;
    if (S.wandel[id]) return `<p class="syn">Vollendet, weiter geht es nicht.</p>`;
    if (weg && !voll) return `<p class="syn">Er geht bis Rang ${HOECHSTRANG}.${spaeter}</p>`;
    if (weg) {
      const da = v.find(x => N.drin(S, id).includes(WANDEL[x].linse));
      return `<div class="zweige">${N.aussicht(S, weg).map(([x, lage]) => zweig(`${paar(x, lage, 32)}<b>${WANDEL[x].name}</b><small>${LAGE[lage]}</small>`, lage)).join('')}</div>
        <p class="syn">${da ? `${rang < SCHWELLE.wandel ? `Ab Rang ${SCHWELLE.wandel} liegt` : 'Jetzt liegt'} ${WANDEL[da].name} in der nächsten Truhe.` : v.length ? `Eine Vollendung liegt ab Rang ${SCHWELLE.wandel} in Truhen, sobald ihre Linse steckt.` : 'Heute ist keine Vollendung mehr möglich.'}</p>`;
    }
    const fenster = !fensterDa(S, id) ? '' : rang < SCHWELLE.weg ? `Sein Fenster öffnet sich mit Rang ${SCHWELLE.weg}.` : 'Sein Fenster in der Ferne ist offen.';
    if (!kennt.length) return `<p class="syn">Weiter als Rang ${SCHWELLE.weg} geht es nur mit einer Evolution. ${fenster || 'Sie stecken in zerbrochenen Fenstern.'}</p>`;
    return `<div class="zweige">${ZAUBER[id].wege.map(w => kennt.includes(w) ? zweig(`${medaillon(w, 38)}<b>${WEGE[w].name}</b>${(voll ? N.aussicht(S, w) : []).map(([x, lage]) => paar(x, lage, 28)).join('')}`) : zweig(`${medaillon('*unbekannt', 38, true)}<b>Unentdeckt</b>`, 'zu')).join('')}</div>
      <p class="syn">${rang < SCHWELLE.weg ? `Mit Rang ${SCHWELLE.weg} liegt seine Evolution beim Aufstieg bereit.` : 'Seine Evolution liegt jetzt beim Aufstieg bereit.'}${!voll ? spaeter : v.length ? '' : ' Eine Vollendung ist heute nicht mehr möglich.'} ${fenster}</p>`;
  }
  // Pause: die vier Plätze dieser Nacht mit Gestalt, Rang, Linsen, Werten und Aussichten
  function diese(stand) {
    const S = stand.nacht, l = N.wach(S);
    return l.map(id => {
      const f = N.form(S, id), z = FORMEN[f], w = S.W.zauber[id], drin = N.drin(S, id);
      return `<div class="platz a-${z.element}"><div class="zk">${medaillon(f, 56)}<h3>${z.name}</h3><span>Rang ${S.raenge[id]}/${N.grenze(S, id)}</span><span class="drin">${plaetze(drin, 34)}</span></div>${werteliste(z.zeilen(w))}${drin.filter(l => LINSEN[l].zeilen).map(l => `<p class="syn">${LINSEN[l].name}: ${LINSEN[l].zeilen(w).map(([n, x], i) => `${n === 'Alle' ? 'alle' : n} <b>${x}</b>`).join(', ')}</p>`).join('')}${zukunft(stand, id)}</div>`;
    }).join('') + (l.length < Zb.PLAETZE ? `<p class="syn">Noch ${Zb.PLAETZE - l.length === 1 ? 'ein Platz' : Zb.PLAETZE - l.length + ' Plätze'} frei.</p>` : '');
  }
  function pause(stand, A) {
    const S = stand.nacht, zurueck = `<div class="unterfuss">${knopf('unter:', 'Zurück', 'glut')}</div>`;
    if (A.unter === 'zauber') return `<div class="voll"><header class="kopf"><h2>Diese Nacht</h2></header><div class="rollen plaetze">${diese(stand)}</div>${zurueck}</div>`;
    if (A.unter === 'regeln') return `<div class="voll"><header class="kopf"><h2>Regeln</h2></header><div class="rollen regeln">${regeln()}</div>${zurueck}</div>`;
    return `<div class="tafel rollen"><h2>Pause</h2><p class="einleitung">${zeit(S.zeit / N.SCHRITTE)} von ${zeit(N.DAUER)}, ${H.GRADE[S.grad].name}</p><div class="stapel">${knopf('weiter', 'Weiterspielen', 'glut')}${knopf('unter:zauber', 'Zauber dieser Nacht', '')}${knopf('unter:regeln', 'Regeln', '')}${knopf('option:ton', stand.optionen.ton ? 'Töne ausschalten' : 'Töne einschalten', 'still')}${knopf('insLager', 'Ins Lager (Nacht bleibt gespeichert)', 'still')}</div></div>`;
  }
  // Eine Zeile der Auswertung: Bild, was, Einzelheiten, Zahl
  const posten = (bild, was, mehr, n) => `<li>${bild}<b>${was}</b><small>${mehr}</small><em>${n}</em></li>`;
  // Woher der Schaden kam: Bild des Gegners statt eines Namens, dazu Rang und Art des Treffers. Die kleinsten Posten stehen zusammen in
  // einer Zeile, der tödliche Treffer aber immer für sich
  const POSTEN = 12;
  function verursacher(S) {
    const l = Object.entries(S.erlitten).sort((a, b) => b[1].summe - a[1].summe), rund = x => zahl(Math.max(1, Math.round(x))); if (!l.length) return '';
    const tot = q => !S.ergebnis.sieg && q === S.letzter && S.leben <= 0, viele = l.length > POSTEN + 1, zeigen = l.filter((x, i) => !viele || i < POSTEN || tot(x[0])), rest = l.filter(x => !zeigen.includes(x));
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
  // Alles für ein einziges Bildschirmfoto: Ist die Überschrift weggescrollt, passt der Rest auf die Seite. Zweckmäßig statt schön
  function ende(stand, A) {
    const S = stand.nacht, E = S.ergebnis, P = stand.profil, top = Object.entries(S.schadenNach).sort((a, b) => b[1] - a[1]), summe = top.reduce((a, x) => a + x[1], 0) || 1;
    const wie = id => [`Rang ${S.raenge[id]}`].concat(N.drin(S, id).map(l => LINSEN[l].name)).join(', '), talente = Ta.LISTE.filter(t => P.talente[t]).map(t => `${TALENTE[t].name} ${P.talente[t]}`);
    // Die Kopfzeile bleibt beim Blättern stehen: So ist auf jedem Bildschirmfoto zu sehen, um welche Nacht es geht
    return `<div class="voll ende ${E.sieg ? 'sieg' : ''}"><p class="welche"><b>Nacht ${zahl(P.bilanz.naechte)}</b> · ${H.GRADE[S.grad].name}${S.W.fluch ? ' · Fluch ' + Math.round(S.W.fluch / TALENTE.fluch.werte[0].je) : ''} · ${zeit(S.zeit / N.SCHRITTE)} · Stufe ${S.stufe} · ${sicher(G.FASSUNG || 'Entwicklung')}${messung(A, stand.optionen)}</p><div class="rollen"><h2>${E.sieg ? 'Der Morgen graut' : 'Die Ruine behält dich'}</h2>
      <div class="auswertung"><p>${E.sieg ? '<b>Gewonnen</b>' : 'Gefallen'} · Besiegt ${zahl(S.besiegt)} · Anführer ${S.anfuehrer} · Gold +${zahl(S.gold)}</p>
      ${E.neuerGrad ? `<p class="freigabe">Neu geöffnet: ${H.GRADE[P.freierGrad].name}${H.GRADE[P.freierGrad].name === VOLL ? ', dort gibt es Vollendungen' : ''}</p>` : ''}${S.entdeckt.length ? `<p class="freigabe">Entdeckt: ${liste(S.entdeckt.map(w => WEGE[w].name))}</p>` : ''}
      ${top.length ? `<h3>Deine Zauber <small>${zahl(summe)}</small></h3><ul class="posten genau">${top.map(([id, v]) => posten(medaillon(ZAUBER[id] ? N.form(S, id) : 'ruestung', 28), ZAUBER[id] ? FORMEN[N.form(S, id)].name : 'Vergeltung', ZAUBER[id] ? wie(id) : 'Talent', `${zahl(v)}<small>${Math.round(v / summe * 100)} %</small>`)).join('')}</ul>` : ''}${verursacher(S)}
      ${talente.length ? `<h3>Talente</h3><p>${talente.join(', ')}</p>` : ''}</div></div>
      <div class="unterfuss neben">${knopf('senden', 'Auswertung', 'still')}${knopf('abschluss', 'Ins Lager', 'glut')}</div></div>`;
  }

  // Eine Evolution ist gefunden: Das Fenster setzt sich aus Scherben zusammen, in der Mitte erscheint ihr Zeichen
  function entdeckung(stand, A) {
    const e = A.fund, w = WEGE[e.weg], z = ZAUBER[w.von], S = stand.nacht, drin = N.drin(S, w.von), wert = f => FORMEN[f].zeilen(Zb.werte(f, S.raenge[w.von] || 1, S.W, drin)), n = 12, s = [];
    for (let i = 0; i < n; i++) {
      const p = k => { const a = (i + k) / n * 6.2832 + 0.2; return `${(50 + Math.cos(a) * 120).toFixed(1)}% ${(42 + Math.sin(a) * 120).toFixed(1)}%`; }, a = (i + 0.5) / n * 6.2832 + 0.2;
      s.push(`<i style="clip-path:polygon(50% 42%, ${p(0)}, ${p(1.02)});--x:${Math.round(Math.cos(a) * 210)}px;--y:${Math.round(Math.sin(a) * 210)}px;--d:${(i % 2 ? 1 : -1) * (70 + i * 13)}deg;--w:${((i * 5) % n) * 0.045}s">${img('rf' + w.element, () => Gr.ruinenfenster(w.element, true), 200, 312)}</i>`);
    }
    // Hat sich der Zauber heute schon entwickelt, darf sie wählen: beide Gestalten nebeneinander, mit Rang und Linsen, wie sie jetzt sind
    const alt = !e.entwickelt && N.form(S, w.von), seite = (f, was) => `<div class="seite"><small>${was}</small>${medaillon(f, 46)}<b>${FORMEN[f].name}</b>${werteliste(wert(f))}</div>`;
    const wahl = alt && `<div class="tausch">${seite(alt, 'Jetzt')}${seite(e.weg, 'Neu')}</div>${drin.map(l => `<p class="linsenzeile">${medaillon(l, 30)}<span><b>${LINSEN[l].name}</b> wird: ${LINSEN[l].bei ? LINSEN[l].bei[e.weg] : LINSEN[l].text}</span></p>`).join('')}
      <p class="syn">${w.name} gehört dir in jedem Fall für immer. Wechselst du, behält der Zauber Rang ${S.raenge[w.von]}${drin.length ? ' und seine Linsen' : ''}${S.wandel[w.von] ? ', verliert aber seine Vollendung' : ''}. Behältst du ${FORMEN[alt].name}, bekommst du eine Truhe.</p><div class="knoepfe">${knopf('behalten', 'Behalten + Truhe', '')}${knopf('wechseln', 'Wechseln', 'glut')}</div></div>`;
    return `<div class="tafel rollen entdeckung${alt ? ' mitwahl' : ''} a-${w.element}"><p class="oberzeile">Neue Evolution entdeckt</p><div class="scherben">${s.join('')}<span>${medaillon(e.weg, 92)}</span></div><h2>${w.name}</h2><p>${w.text}</p>${wahl || `${werteliste(wert(e.weg))}<div class="paare">${(N.vollendbar(S) ? N.aussicht(S, e.weg) : []).map(([v, lage]) => `<span class="${lage}">${paar(v, lage, 30)}<b>${WANDEL[v].name}</b></span>`).join('')}</div>
      <p class="syn">${z.name} entwickelt sich sofort. Die Evolution gehört dir für immer: In späteren Nächten liegt sie ab Rang ${SCHWELLE.weg} beim Aufstieg bereit.</p><div class="knoepfe">${knopf('weiter', 'Weiter', 'glut')}</div></div>`}`;
  }

  G.Masken = { lager, blatt, beginn, entdeckung, karten, pause, ende, zeit, zahl, klein, sicher };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
