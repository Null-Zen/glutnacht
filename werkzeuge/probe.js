// Stellt jede Gestalt einzeln auf die Probe: ein Zauber allein, fester Rang, mitten in der Nacht.
// Überlebt: Minuten, bis sie fällt. Schaden: je Sekunde, wenn sie nicht fallen kann, gegen die Menge und gegen einen Anführer allein.
// Aufruf: node werkzeuge/probe.js [Rang] [Ab Minute] [Wiederholungen] [Linse|-] [verwandelt|wege|grund]
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), os = require('os');
const G = require('./regeln-laden'), { Zauber, Nacht, Stand } = G;
const wunsch = +process.argv[2] || 5, ab = +process.argv[3] || 3.5, mal = +process.argv[4] || 5, linse = process.argv[5], nur = { grund: Zauber.ZAUBER, wege: Zauber.WEGE, verwandelt: Zauber.WANDEL }[process.argv[6]];
function aufstellen(form, seed) {
  const stand = Stand.neu(seed), id = Zauber.grundzauber(form), S = Nacht.neu(stand, seed, id), F = Zauber.FORMEN[form];
  S.raenge[id] = F.von ? Math.max(wunsch, Zauber.SCHWELLE.weg) : Math.min(wunsch, Zauber.SCHWELLE.weg); S.zeit = Math.round(ab * 1800); S.regie.i = Nacht.REGIE.filter(r => r[0] < ab).length; S.regie.fenster = 1; S.stufe = 900;   // kein Aufstieg unterbricht die Probe
  if (F.weg) { S.wege[id] = F.weg; S.wandel[id] = form; S.linsen[id] = [F.linse]; } else if (F.von) S.wege[id] = form;
  if (Zauber.LINSEN[linse] && Zauber.passt(linse, Nacht.drin(S, id))) S.linsen[id] = Nacht.drin(S, id).concat(linse);
  Nacht.werteNeu(stand);
  return stand;
}
function laufen(stand, minuten, ewig) {
  const S = stand.nacht, bis = S.zeit + minuten * 1800;
  while (S.zeit < bis && S.phase === 'lauf') { S.erf = 0; S.orte = []; if (ewig) S.leben = S.W.leben; Nacht.schritt(stand, G.KI.spieler.bewegung(S)); }
  return S;
}
function messen(form) {
  let lebt = 0, menge = 0, einzeln = 0;
  for (let i = 0; i < mal; i++) {
    lebt += laufen(aufstellen(form, 100 + i), 6).zeit / 1800 - ab;
    const T = laufen(aufstellen(form, 200 + i), 0.75, true); menge += T.schadenNach[Zauber.grundzauber(form)] / 45 || 0;
    const stand = aufstellen(form, 300 + i), S = stand.nacht; S.regie.naechste = 1e4; S.regie.i = 99;
    const e = Nacht.gegnerNeu(S, 'daemon', 90, 0, 'eisig'); e.leben = e.voll = 1e6; laufen(stand, 0.4, true); einzeln += (1e6 - e.leben) / 24;
  }
  return [lebt / mal, menge / mal, einzeln / mal];
}
if (!isMainThread) parentPort.postMessage(workerData.map(f => [f, messen(f)]));
else {
  const alle = Object.keys(nur || Zauber.FORMEN), n = os.cpus().length, aus = {}; let offen = n;
  for (let i = 0; i < n; i++) new Worker(__filename, { argv: process.argv.slice(2), workerData: alle.filter((f, j) => j % n === i) }).on('message', l => {
    for (const [f, w] of l) aus[f] = w;
    if (--offen) return;
    for (const l of nur ? [nur] : [Zauber.ZAUBER, Zauber.WEGE, Zauber.WANDEL]) { console.log(''); for (const f in l) console.log(l[f].name.padEnd(16) + ' überlebt ' + aus[f][0].toFixed(1).padStart(4) + ' min   Menge ' + aus[f][1].toFixed(0).padStart(5) + '/s   einzeln ' + aus[f][2].toFixed(0).padStart(4) + '/s'); }
  }).on('error', e => { throw e; });
}
