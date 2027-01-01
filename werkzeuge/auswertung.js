// Liest gesendete Auswertungen und fasst sie zusammen. Was die Felder bedeuten, steht in src/regeln/protokoll.js.
// Aufruf: node werkzeuge/auswertung.js                 alle offenen Einträge des Besitzers auf GitHub (braucht gh)
//         node werkzeuge/auswertung.js datei.txt       ein kopierter Text, - liest von der Standardeingabe
//         ... --voll                                   dazu Verlauf, Karten, Treffer und Ereignisse jeder Nacht
const fs = require('fs'), zlib = require('zlib'), { execFileSync } = require('child_process');
const { Regler, Fortschritt: Fo } = require('./regeln-laden.js'), PROJEKT = 'Null-Zen/glutnacht';

const alteFassung = n => { const m = /^v1\.0\.(\d+)$/.exec(n.f || ''); return m && +m[1] <= 62; };
// Alle Nächte aus einem Text. Doppelt gesendete zählen einmal, Unlesbares wird übergangen
function auspacken(text) {
  const da = new Map();
  for (const [, art, daten] of String(text).matchAll(/glutnacht-([01]):([\w-]+)/g)) try {
    const roh = Buffer.from(daten, 'base64url'), l = JSON.parse(art === '1' ? zlib.inflateRawSync(roh, { maxOutputLength: 5e6 }) : roh);
    for (const n of l) if (n && [1, 2, 3].includes(n.art) && n.id && Array.isArray(n.z) && Array.isArray(n.k) && Array.isArray(n.h) && Array.isArray(n.e) && Array.isArray(n.trank)) {
      if (alteFassung(n)) Object.assign(n, JSON.parse(JSON.stringify(n).replace(/\bprisma\b/g, 'sonnenuhr')));   // so hieß der Startzauber bis v1.0.62
      if (n.art === 1) n.linse = Object.fromEntries(Object.entries(n.linsen || {}).map(([id, x]) => [id, [].concat(x).join('+')]));   // bis zum Neubau trug ein Zauber zwei Linsen
      da.set(n.id, n);
    }
  } catch (e) { console.error('Übergangen, nicht lesbar:', e.message); }
  return [...da.values()].sort((a, b) => a.nr - b.nr);
}
// Wie weit eine Tat vor und nach einer Nacht war, gemessen an den heutigen Zielen. Mit „alles offen“ zählt nichts
const mitTaten = n => n.tat && n.offen !== 'alles', wert = (id, x) => Fo.TATEN[id].zeit ? min(x) : String(x), danach = (n, id) => { const T = Fo.TATEN[id], v = n.offen[id] || 0, x = n.tat[id] || 0; return Math.min(T.ziel, T.alle ? v + x : Math.max(v, x)); };
function taten(n) {
  const gelang = id => { const e = n.e.find(e => e[1] === 'tat' && e[2] === id); return e ? ' (' + min(e[0]) + ')' : ''; }, da = Fo.SCHEIBEN.filter(id => danach(n, id) >= Fo.TATEN[id].ziel);
  return [`  Fenster:  ${da.length} von ${Fo.SCHEIBEN.length} Scheiben${n.neu.length ? ', neu: ' + n.neu.map(id => Fo.name(id) + gelang(id)).join(', ') : ''}`,
    '  Taten:    ' + (Fo.SCHEIBEN.filter(id => !da.includes(id)).map(id => `${Fo.name(id)} ${wert(id, danach(n, id))} von ${wert(id, Fo.TATEN[id].ziel)} (diese Nacht ${wert(id, n.tat[id] || 0)})`).join(', ') || 'alle geschafft')];
}
// Über alle Nächte: wann jede Tat gelang und was jede Nacht dazu beitrug. Daran stellt man die Ziele ein
function tatenverlauf(l) {
  const m = l.filter(mitTaten); if (!m.length) return [];
  return ['', `Taten in den Nächten ${m.map(n => n.nr).join(', ')}:`].concat(Fo.SCHEIBEN.map(id => { const n = m.find(n => n.neu.includes(id)), T = Fo.TATEN[id]; return `  ${Fo.name(id).padEnd(13)} ${T.text(T.ziel)} ${n ? `Gelungen in Nacht ${n.nr}` : (m[0].offen[id] || 0) >= T.ziel ? 'Schon vorher gelungen' : 'Noch offen'}. Je Nacht: ${m.map(n => wert(id, n.tat[id] || 0)).join(', ')}`; }));
}
const min = s => Math.floor(Math.round(s) / 60) + ':' + String(Math.round(s) % 60).padStart(2, '0');
const anteile = o => { const g = Object.values(o).reduce((a, b) => a + b, 0) || 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / g * 100)}%`).join(', '); };
// Schaden je Sekunde, seit der Zauber wach ist
function jeSekunde(n) {
  return Object.fromEntries(Object.keys(n.rang).map(id => {
    const k = id === n.beginn ? null : n.k.find(k => k[3] >= 0 && k[2][k[3]].split(':').pop() === id);
    const ab = id === n.beginn ? 0 : k ? k[0] : n.t; return [id, Math.round((n.scha[id] || 0) / Math.max(1, n.t - ab))];
  }));
}
// Wann Fensterwächter und Anführer zugleich da waren: [[von, bis, Schaden durch beide]]. Zieht sich ein Wächter zurück, steht das nicht im Protokoll
const vonBossen = q => /:(anfuehrer|waechter):/.test(q);
function zugleich(n) {
  const fenster = n.e.filter(e => e[1] === 'fenster' && e[2] !== 'zu').map(e => e[0]), spanne = (was, enden) => n.e.filter(e => e[1] === was).map(e => [e[0], enden.find(t => t >= e[0]) ?? n.t]);
  const besiegt = n.e.filter(e => ['besiegt', 'erloschen', 'entkommen'].includes(e[1]) && !fenster.some(t => Math.abs(t - e[0]) < 0.2)).map(e => e[0]), aus = [];
  const w = spanne('waechter', fenster).filter(([, bis], i, l) => i === 0 || bis !== l[i - 1][1]);   // mehrmals geweckt zählt einmal
  for (const [a, b] of w) for (const [c, d] of spanne('anfuehrer', besiegt)) {
    const von = Math.max(a, c), bis = Math.min(b, d); if (bis > von) aus.push([von, bis, n.h.filter(h => h[0] >= von && h[0] <= bis && vonBossen(h[1])).reduce((s, h) => s + h[2], 0)]);
  }
  return aus;
}
// Der glühende Anführer: wie die Jagd ausging
function gluehender(n) {
  const da = n.e.find(e => e[1] === 'anfuehrer' && / gluehend$/.test(e[2])); if (!da) return '';
  const weg = n.e.find(e => e[1] === 'erloschen' || e[1] === 'entkommen'), wahl = n.k.find(k => k[1] === 'b' && k[3] >= 0), art = da[2].split(' ')[0], tot = n.e.find(e => e[1] === 'besiegt' && e[2] === art && e[0] >= da[0]);
  return `${art} ab ${min(da[0])}, ` + (weg ? weg[1] + ' nach ' + min(weg[0]) : wahl ? `besiegt ${min(wahl[0])}, zwei Stufen für ${wahl[2][wahl[3]]}` : tot ? `besiegt ${min(tot[0])}, geheilt` : 'bis zum Ende da');
}
function bericht(l, voll) {
  const aus = [], wovon = {}, gewaehlt = {}, angeboten = {};
  for (const n of l) {
    const s = n.erl, letzte = n.h.slice(-4).map(h => `${min(h[0])} ${h[1]} -${h[2]}`).join(' | '), sch = n.e.filter(e => e[1] === 'schrein da').length, geholt = n.e.filter(e => e[1] === 'schrein').length;
    aus.push(`Nacht ${n.nr} (${n.f}), Grad ${n.grad}, ${n.aus} nach ${min(n.t)}${n.ab ? ', Protokoll erst ab ' + min(n.ab) : ''}: Stufe ${n.stufe}, besiegt ${n.besiegt}, Anführer ${n.anf}, Gold ${n.gold}, läuft ${n.geht}%`);
    if (n.offen === 'alles') aus.push('  Fenster:  alles offen (Testen)'); else if (mitTaten(n)) aus.push(...taten(n)); else if (Array.isArray(n.offen)) aus.push(`  Fenster:  vorher ${n.offen.join(' und ')} Scherben, diese Nacht ${n.sch}`);   // Scherben gab es von v1.0.118 bis v1.0.124
    // Bis v1.0.87 gingen Zauber von 1 bis 4 und Evolutionen von 4 bis 8, seitdem von 1 bis 5 und von 6 bis 10
    const fassung = /^v1\.0\.\d+$/.test(n.f) ? +n.f.slice(5) : 999;   // bis 128 gingen Zauber bis Stufe 5 und Evolutionen von 6 bis 10, seitdem Zauber bis 8, und Evolutionen haben keine Stufen
    aus.push(`  Zauber${fassung < 88 ? ' (alte Stufen)' : fassung < 129 ? ' (Zauber bis 5, Evolutionen bis 10)' : ''}: ` + Object.keys(n.rang).map(id => `${n.form[id]}${fassung > 128 && n.form[id] !== id ? '' : ' R' + n.rang[id]}${n.linse[id] ? ' [' + n.linse[id] + ']' : ''} ${n.scha[id] || 0} (${jeSekunde(n)[id]}/s)`).join(', '));
    if (n.regler) aus.push('  UMGESTELLT: ' + Regler.text(n.regler).join(', '));
    const wann = n.e.filter(e => e[1] === 'regler'); if (wann.length) aus.push('  In der Nacht umgestellt: ' + wann.map(e => min(e[0]) + ' ' + e[2]).join(', '));
    const evo = n.k.filter(k => k[1] === 'f' && k[3] >= 0); if (evo.length) aus.push('  Evolutionen: ' + evo.map(k => min(k[0]) + ' ' + k[2][k[3]]).join(', '));
    const glut = n.k.filter(k => k[1] === 'a' && k.length > 4 && k[3] >= 0); if (glut.length) aus.push(`  Nachglühen: lag bei ${glut.length} von ${n.k.filter(k => k[1] === 'a' && k[3] >= 0).length} Aufstiegen dabei, ${glut.filter(k => k.indexOf(k[3], 4) > 0).length}-mal genommen${fassung > 159 ? ', sonst Stufe 8' : ''}`);
    const jagd = gluehender(n); if (jagd) aus.push('  Glühender Anführer: ' + jagd);
    aus.push('  Erlitten: ' + anteile(Object.fromEntries(Object.entries(s).map(([q, x]) => [q, x[1]]))), '  Zuletzt:  ' + letzte);
    aus.push(`  Schreine ${geholt} von ${sch}, liegen geblieben: Truhen ${n.liegt.truhe}, Fenster ${n.liegt.fenster} | getrunken: ${n.trank[0]} Tränke (${n.trank[1]} Leben) | gemischt ${n.k.filter(k => k[3] < 0).length}`);
    aus.push('  Talente:  ' + (Object.entries(n.tal).map(([t, r]) => t + ' ' + r).join(', ') || 'keine') + (n.fps ? `  |  Bilder ${n.fps[0]}/s, tiefst ${n.fps[1]} bei ${n.fps[2]} Gegnern` : ''));
    if (Array.isArray(n.rot)) aus.push(`  Rote Glut: ${n.rot[0]} Steine mit ${n.rot[1]} Glut, das sind ${Math.round(n.rot[1] / Math.max(1, n.rot[2]) * 100)} % aller eingesammelten${n.rot.length > 4 ? `, ${n.rot[4]} Steine waren voll` : ''}. Zuletzt lagen noch ${n.rot[3]}`);
    for (const [von, bis, s] of zugleich(n)) aus.push(`  HINWEIS:  Wächter und Anführer zugleich von ${min(von)} bis ${min(bis)}, beide zusammen -${s} Leben${n.aus === 'tot' && n.t - bis < 20 ? ', kurz darauf gefallen' : ''}`);
    if (n.fehler) aus.push('  FEHLER:   ' + n.fehler);
    if (voll) {
      aus.push('  Minute: Stufe, Leben% (tiefst), Gegner, besiegt, erlitten, Glut am Boden');
      for (const z of n.z) aus.push(`    ${min(z[0])}: ${z[1]}, ${z[2]} (${z[3]}), ${z[4]}, ${z[5]}, ${z[6]}, ${z[7]}  ${JSON.stringify(z[8])}`);
      aus.push('  Karten:   ' + n.k.map(k => `${min(k[0])}${k[1]} ${k[2].map((c, i) => i === k[3] ? '[' + c + ']' : c).join('/')}${k[3] < 0 ? ' gemischt' : ''}`).join('; '), '  Treffer:  ' + n.h.map(h => `${min(h[0])} ${h[1]} -${h[2]} (${h[3]}%)`).join('; '), '  Ereignisse: ' + n.e.map(e => min(e[0]) + ' ' + e.slice(1).join(' ')).join('; '));
    }
    for (const q in s) wovon[q] = (wovon[q] || 0) + s[q][1];
    for (const k of n.k) if (k[3] >= 0 && k[1] !== 'w') k[2].forEach((c, i) => { const id = c.split(':')[0]; angeboten[id] = (angeboten[id] || 0) + 1; if (i === k[3]) gewaehlt[id] = (gewaehlt[id] || 0) + 1; });
  }
  const t = l.map(n => n.t).sort((a, b) => a - b);
  aus.push('', `Zusammen: ${l.length} Nächte, ${l.filter(n => n.aus === 'sieg').length} gewonnen, mittlere Dauer ${min(t[t.length >> 1] || 0)}`,
    `Wächter und Anführer zugleich: in ${l.filter(n => zugleich(n).length).length} Nächten. Ihr Anteil am erlittenen Schaden: ${Math.round(Object.entries(wovon).reduce((a, [q, x]) => a + (vonBossen(q) ? x : 0), 0) / Math.max(1, Object.values(wovon).reduce((a, x) => a + x, 0)) * 100)} %`, 'Erlitten: ' + anteile(wovon));
  aus.push('Gewählt von angeboten: ' + Object.keys(angeboten).sort((a, b) => (gewaehlt[b] || 0) / angeboten[b] - (gewaehlt[a] || 0) / angeboten[a]).map(id => `${id} ${gewaehlt[id] || 0}/${angeboten[id]}`).join(', '));
  return aus.concat(tatenverlauf(l)).join('\n');
}
// Nur Einträge des Besitzers: In einem öffentlichen Projekt kann jeder etwas schreiben
const vonGithub = () => JSON.parse(execFileSync('gh', ['api', `repos/${PROJEKT}/issues?state=open&per_page=100&creator=${PROJEKT.split('/')[0]}`], { encoding: 'utf8', maxBuffer: 5e7 })).map(i => i.body || '').join('\n');

module.exports = { auspacken, bericht, zugleich };
if (require.main === module) {
  const w = process.argv.slice(2), datei = w.find(x => x !== '--voll'), l = auspacken(datei ? fs.readFileSync(datei === '-' ? 0 : datei, 'utf8') : vonGithub());
  console.log(l.length ? bericht(l, w.includes('--voll')) : 'Keine Auswertungen gefunden.');
}
