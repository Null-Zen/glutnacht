// WELLEN.md: alle Wellen, Gegner und Ereignisse von Level 1 als Tabellen, die der Nutzer auf GitHub ändern kann.
//   node werkzeuge/wellen.js         zeigt, was in der Datei anders steht als im Spiel. So findet man, was der Nutzer geändert hat
//   node werkzeuge/wellen.js --neu   schreibt die Datei nach dem Stand des Spiels neu, samt den Bildern der Gegner. Erst, wenn seine Änderungen übernommen sind
const fs = require('fs'), path = require('path'), ORT = path.join(__dirname, '..'), DATEI = path.join(ORT, 'WELLEN.md'), BILDER = 'entwuerfe/gegner';
const G = require('./regeln-laden'); require('../src/oberflaeche/daemonen.js');
const N = G.Nacht, R = G.Regie, { ARTEN, FEST, JE_STUFE, WELLEN: [WELLEN], ANFUEHRER: A, RING, SARG, ZUG, GRENZE, WACHE, FRONT, ABSTAND } = R;

const NAME = { daemon: 'Dämon', fledermaus: 'Fledermaus', skelett: 'Skelett', gargoyle: 'Gargoyle', gespenst: 'Gespenst', succubus: 'Succubus', blutfledermaus: 'Blutfledermaus', aschdaemon: 'Aschdämon', werwolf: 'Werwolf', vampir: 'Vampir', lavagargoyle: 'Lavagargoyle', ritter: 'Ritter', fuerst: 'Vampirfürst', sarg: 'Sarg', engel: 'Endgegner' };
const BESONDERES = { daemon: '–', fledermaus: 'flattert in Wellenlinien', skelett: '–', gargoyle: '–', gespenst: 'gleitet durch andere hindurch', succubus: `hält Abstand, wirft alle ${zahl(ARTEN.succubus.pause)} s einen Dorn, höchstens ${ARTEN.succubus.hoechst} zugleich (Minute 9 bis 13: ${2 * ARTEN.succubus.hoechst})`, blutfledermaus: '–', aschdaemon: '–', werwolf: '–', vampir: `zerfällt in ${ARTEN.vampir.zerfall} Fledermäuse`, lavagargoyle: '–', ritter: '–', fuerst: `zerfällt in ${ARTEN.fuerst.zerfall} Fledermäuse` };
const prozent = x => Math.round(x * 100) + ' %';
function zahl(x) { return String(Math.round(x * 1000) / 1000).replace('.', ','); }
const MEHRERE = { fledermaus: 'Fledermäuse', blutfledermaus: 'Blutfledermäuse', gespenst: 'Gespenster', daemon: 'Dämonen', skelett: 'Skelette' };
const liste = l => l.map(a => NAME[a]).join(', '), wolke = ([art, n, oft, pause]) => `${n} ${MEHRERE[art] || NAME[art]}, ${oft}-mal, alle ${pause} s`;
const tafel = (kopf, zeilen) => [kopf, kopf.map(() => '---'), ...zeilen].map(z => `| ${z.join(' | ')} |`).join('\n');
const wert = (art, k) => zahl(FEST[art] && k in FEST[art] ? FEST[art][k] : ARTEN[art][k]);

function text() {
  const arten = Object.keys(NAME).filter(a => WELLEN.some(w => w.aus[a])), minuten = a => WELLEN.filter(w => w.aus[a]).map(w => w.ab).join(', ');
  const E = { anfuehrer: 'Anführer', schwarm: 'Schwarm', gluehend: 'Glühender Anführer', los: 'Schwarm oder Sarg, ausgelost', wand: 'Wand mit Einkreisung', kreis: 'Einkreisung', endgegner: 'Endgegner' };
  return `# Wellen, Gegner und Ereignisse in Level 1

Hier stehen alle Werte so, wie sie gerade im Spiel gelten. **Du kannst sie ändern:** Datei auf GitHub öffnen, auf den Stift tippen, Zahlen oder Wörter in den Tabellen ändern, unten „Commit changes“. Danach sagst du Claude: „Übernimm meine Änderungen in WELLEN.md“.

- Eine Änderung hier wirkt nicht von allein, erst wenn Claude sie einbaut und veröffentlicht.
- Lass die senkrechten Striche \`|\` stehen, sie trennen die Spalten.
- Neue Zeilen, neue Gegner und Bemerkungen in Worten sind erlaubt, auch zwischen den Tabellen.

## 1. Wellen

Jede Minute startet eine neue Welle.

- **Mindestzahl:** Leben weniger Gegner, kommen beim nächsten Takt sofort so viele nach, bis sie wieder erreicht ist.
- **Takt:** Sekunden zwischen zwei Nachschüben. Sind genug Gegner da, kommt je Takt nur einer von jeder Art der Welle.
- **Gegner:** Die Zahl dahinter ist der Anteil beim Auffüllen. „Skelett 3, Dämon 1“ heißt: drei Skelette auf einen Dämon.
- **Woher:** „überall“ heißt von allen Seiten. „Flut 80 %“ heißt: 80 % kommen als geschlossene Masse von einer Seite, der Rest von überall. „über Eck“ heißt von zwei benachbarten Seiten zugleich.
- **Wolke:** ein dichter Schwarm, der geradeaus durchs Bild zieht, abwechselnd von oben und unten. Er verfolgt dich nicht, schiebt aber alle mit, durch die er zieht, auch auf dich zu. Nur Anführer, Wächter, Endgegner, Sarg, Gespenster und ein Kreis bleiben stehen. Der erste kommt 6 Sekunden nach Beginn der Minute.

${tafel(['Minute', 'Mindestzahl', 'Takt (s)', 'Gegner', 'Woher', 'Wolke'], WELLEN.map(w => [w.ab, w.mindest, zahl(w.takt), Object.entries(w.aus).map(([a, n]) => `${NAME[a]} ${zahl(n)}`).join(', '), w.front ? `Flut ${Math.round(w.front * 100)} %${w.ecke ? ', über Eck' : ''}` : 'überall', w.zug ? wolke(w.zug) : '–']))}

Minute ${WELLEN.at(-1).ab} gilt, bis der Endgegner besiegt ist.

### Was für alle Wellen gilt

${tafel(['Regel', 'Wert'], [
    ['Ab so vielen Gegnern kommen keine Wellen mehr, nur noch Anführer, Wolken und Ereignisse', GRENZE.welle],
    ['Ab so vielen Gegnern kommt gar nichts mehr (für den Endgegner ist immer Platz)', GRENZE.alle],
    ['Gegner erscheinen zufällig weit hinter dem Bildrand, mindestens so weit (in % der Bildbreite, an allen vier Seiten gleich)', prozent(ABSTAND.von)],
    ['Gegner erscheinen höchstens so weit hinter dem Bildrand', prozent(ABSTAND.bis)],
    ['Läufst du ihnen davon, verschwinden sie so weit hinter dem Bildrand, und die Welle füllt mit frischen auf (Anführer, Wächter und Endgegner verschwinden nie)', prozent(ABSTAND.weg)],
    ['Eine Flut wechselt die Seite nach so vielen Sekunden', FRONT],
    ['Tempo einer Wolke (die Zauberin läuft ' + N.LAUF + ')', ZUG.tempo],
    ['Solange ein Wächter wach ist, sinkt die Mindestzahl auf', Math.round(WACHE.hoechst * 100) + ' %'],
    ['Solange ein Wächter wach ist, dauert der Takt so viel Mal so lang', zahl(1 / WACHE.neue)],
    ['Danach ist nach so vielen Sekunden wieder alles normal', WACHE.zurueck]])}

## 2. Gegner

Die Werte sind fest: Jeder Gegner einer Art ist die ganze Nacht gleich stark und gleich schnell. Zum Vergleich: Die Zauberin hat ohne Talente 100 Leben und läuft mit Tempo ${N.LAUF}. Größe ist die halbe Breite des Körpers, Glut bleibt liegen, wenn er fällt.

${tafel(['Gegner', 'Leben', 'Schaden je Treffer', 'Tempo', 'Größe', 'Glut', 'Besonderes', 'Kommt in Minute'], arten.map(a => [NAME[a], wert(a, 'leben'), wert(a, 's'), wert(a, 'v'), zahl(ARTEN[a].r), zahl(ARTEN[a].glut), BESONDERES[a], minuten(a)]))}

„Kommt in Minute“ ergibt sich aus den Wellen oben, dort ändern.

### So sehen sie aus

${[arten.slice(0, 5), arten.slice(5, 10), [...arten.slice(10), 'sarg', 'engel']].map(r => tafel(r.map(a => NAME[a]), [r.map(a => `<img src="${BILDER}/${a}.svg" height="64">`)])).join('\n\n')}

## 3. Anführer, Wächter und Endgegner

Ihr Leben ist ein fester Wert mal deine Stufe in dem Augenblick, in dem sie erscheinen. Ihr Schaden ist fest.

### Anführer

${tafel(['Ab Minute', 'Wer', 'Leben je Stufe'], JE_STUFE.kommt.map(k => [k.ab, liste(k.wer), k.leben]))}

${tafel(['Anführer im Vergleich zu seiner Art', 'Wert'], [['Schaden, mal', zahl(A.schaden)], ['Tempo, mal', zahl(A.tempo)], ['Tempo der Flinken, mal', zahl(A.flink)], ['Größe, mal', zahl(A.groesse)], ['Hält nach einem Treffer inne, Sekunden', zahl(A.innehalten)], ['Dornige werfen alle so viele Sekunden', zahl(A.dornen)], ['Vampire springen mit Tempo', A.sprung]])}

Jeder hat eine Eigenart, sie wird ausgelost: flink, dornig (wirft Dornen) oder eisig (macht dich in seiner Nähe langsam).

### Wächter der Fenster

${tafel(['Fenster', 'Wer', 'Leben je Stufe'], JE_STUFE.waechter.map(([a, n], i) => [i + 1 + (i === JE_STUFE.waechter.length - 1 ? ' und weitere' : ''), NAME[a], n]))}

### Endgegner

${tafel(['Endgegner', 'Wert'], [['Leben je Stufe', JE_STUFE.engel], ['Schaden je Treffer', wert('engel', 's')], ['Schaden im Ansturm, mal', zahl(ARTEN.engel.wucht)], ['Tempo', wert('engel', 'v')], ['Tempo im Ansturm', ARTEN.engel.sturm], ['Pause zwischen Angriffen, Sekunden', zahl(ARTEN.engel.pause)], ['Pause mit halbem Leben, Sekunden', zahl(ARTEN.engel.eile)], ['Dornen im Kranz', ARTEN.engel.dornen], ['Ruft so viele Gegner herbei', ARTEN.engel.ruf]])}

## 4. Ereignisse

Sie kommen zu festen Zeiten und zusätzlich zu den Wellen.

${tafel(['Zeit (Minute)', 'Ereignis'], R.REGIE[0].map(([m, was]) => [zahl(m), E[was]]))}

### Schwarm

Mehrere dichte Wolken ziehen kurz nacheinander geradeaus durchs Bild, abwechselnd von oben und unten. Man weicht zur Seite aus.

${tafel(['Schwarm', 'Wolken'], [['Bis Minute ' + R.PHASEN[R.DORNEN].ab, wolke(ZUG.schwarm[0])], ['Danach', wolke(ZUG.schwarm[1])]])}

### Einkreisung

Gargoyles stehen Schulter an Schulter im Kreis um dich, der sich langsam zuzieht. Man muss sich eine Lücke schlagen. Bist du draußen oder ist der Kreis eng, löst er sich auf.

In einer Wand kommt der Kreis, kurz nachdem die zähen Gegner da sind, und erschwert die schnelle Flucht. Er ist größer, ein Oval in der Form des Bildes, rückt langsam heran, ist weniger zäh und hält eine halbe Minute. Zur Mindestzahl der Welle zählt er nicht. Löst er sich auf, zerfallen seine Gargoyles zu Stein. Die späte Einkreisung ist zäher und zieht sich schneller zu, und wer davon übrig bleibt, verfolgt dich.

${tafel(['Einkreisung', 'In einer Wand', 'Späte'], [['Wie viele', RING.wand.zahl, RING.zahl], ['Leben je Stufe', RING.wand.leben, JE_STUFE.kreis], ['Schaden, Teil eines gewöhnlichen Gargoyles', ...Array(2).fill(Math.round(RING.schaden * 100) + ' %')], ['Beginnt außerhalb des Bildes, mit halber Höhe', RING.wand.von, RING.weit], ['Breite, gemessen an der Höhe', Math.round(RING.wand.form * 100) + ' %', '100 %'], ['Rückt zuerst rasch heran bis', '–', RING.von], ['Halbe Höhe am Ende', RING.wand.bis, RING.bis], ['Zieht sich je Sekunde zu um', zahl(RING.wand.zu), RING.zu], ['Glut von jedem, den du besiegst', RING.glut, RING.glut]])}

### Sarg

Ein Sarg steht in Sichtweite, und Fledermäuse strömen heraus, bis du ihn zerbrichst oder er versinkt. Darin liegt viel Glut. Seine Fledermäuse lassen keine zurück.

${tafel(['Sarg', 'Wert'], [['Leben je Stufe', JE_STUFE.sarg], ['Fledermäuse je Schub', ARTEN.sarg.zahl], ['Sekunden zwischen zwei Schüben', zahl(ARTEN.sarg.takt)], ['Versinkt nach Sekunden', ARTEN.sarg.dauer], ['Entfernung', SARG.weit], ['Glut darin, gemessen am nächsten Aufstieg', Math.round(ARTEN.sarg.glut * 100) + ' %']])}

### Glühender Anführer

Ein Anführer ohne Eigenart, so stark wie jeder andere zu dieser Zeit (siehe Anführer). Verschwindet er ganz aus dem Bild, bist du entkommen. Besiegst du ihn, steigt ein Zauber bis Stufe 5 um zwei Stufen, sonst heilt er dich voll. Eine Truhe lässt er nicht zurück.
`;
}

// Zerlegt die Datei in Zellen: { 'Überschrift, Zeile, Spalte': Inhalt }, und in alles außerhalb der Tabellen
function lesen(md) {
  const zellen = new Map(), saetze = []; let titel = '', kopf = null;
  for (const roh of md.replace(/\r/g, '').split('\n')) {
    const z = roh.trim(); if (!z.startsWith('|')) { if (z.startsWith('#')) titel = z.replace(/^#+\s*(\d+\.\s*)?/, ''); if (z) saetze.push(z); kopf = null; continue; }
    const teile = z.replace(/^\||\|$/g, '').split('|').map(x => x.trim().replace(/\s+/g, ' '));
    if (!kopf) { kopf = teile; continue; } if (teile.every(x => /^:?-+:?$/.test(x))) continue;
    teile.forEach((x, i) => { if (i || teile.length === 1 || /^<img/.test(x)) zellen.set(`${titel}, ${/^<img/.test(teile[0]) ? 'Bild' : `${kopf[0]} ${teile[0]}`}, ${kopf[i] || 'Spalte ' + (i + 1)}`, x); });
  }
  return { zellen, saetze };
}
// Was in der Datei (ist) anders steht als im Spiel (soll)
function unterschiede(ist, soll = text()) {
  const a = lesen(soll), b = lesen(ist), aus = [];
  for (const [k, x] of b.zellen) if (!a.zellen.has(k)) aus.push(`neu: ${k}: ${x}`); else if (a.zellen.get(k) !== x) aus.push(`${k}: ${a.zellen.get(k)} → ${x}`);
  for (const [k, x] of a.zellen) if (!b.zellen.has(k)) aus.push(`gestrichen: ${k}: ${x}`);
  for (const s of b.saetze) if (!a.saetze.includes(s)) aus.push(`Text neu: ${s}`); for (const s of a.saetze) if (!b.saetze.includes(s)) aus.push(`Text gestrichen: ${s}`);
  return aus;
}
function bilder() {
  fs.mkdirSync(path.join(ORT, BILDER), { recursive: true });
  for (const a in NAME) { const [b, h, bild] = G.Daemonen[a]; fs.writeFileSync(path.join(ORT, BILDER, a + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${b}" height="${h}" viewBox="0 0 ${b} ${h}">${bild()}</svg>\n`); }
}
module.exports = { text, unterschiede, NAME };

if (require.main === module) {
  const da = fs.existsSync(DATEI) ? fs.readFileSync(DATEI, 'utf8') : '';
  if (process.argv.includes('--neu')) { fs.writeFileSync(DATEI, text()); bilder(); console.log('WELLEN.md entspricht jetzt dem Spiel.'); }
  else { const u = unterschiede(da); console.log(u.length ? u.join('\n') : 'WELLEN.md und das Spiel stimmen überein.'); }
}
