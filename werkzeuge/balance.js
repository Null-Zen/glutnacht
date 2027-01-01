// Spielt Laufbahnen von der ersten Nacht an und zeigt, wie weit sie kommen und was die Zauber leisten. Rechnet auf allen Kernen.
// Aufruf: node werkzeuge/balance.js [Laufbahnen] [Nächte] [Wörter …]
//   geuebt (Vorgabe), gewohnt, fehlerfrei: wie gut die Hand ist, siehe hand in src/ki/spieler.js. ohne: läuft nicht zu den Fenstern der Ruine. alles: alles offen, mit 3500 Gold für Talente
//   mitternacht, schwarznacht: spielt dieses Level statt des ersten. Sie hat dann alle Taten hinter sich und Gold für Talente, wie viel, steht bei GOLD. mutig, feige: holt und ruft Anführer, die ihr zwei Minuten voraus sind oder drei hinterherhinken
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), os = require('os');
const G = require('./regeln-laden'), { spieler } = G.KI;
if (!isMainThread) {
  const { b, naechte, worte } = workerData, alles = worte.includes('alles'), stand = G.Stand.neu(1000 * b + 7), P = stand.profil, reihe = []; spieler.sucht.fenster = !worte.includes('ohne');
  const grad = worte.includes('schwarznacht') ? 2 : worte.includes('mitternacht') ? 1 : 0, GOLD = [0, 3000, 5000]; spieler.mut.vor = worte.includes('mutig') ? 2 : worte.includes('feige') ? -3 : 0;
  if (grad) { P.freierGrad = P.grad = grad; P.bilanz.naechte = 20 * grad; P.gold = GOLD[grad]; for (const id of G.Fortschritt.SCHEIBEN) P.taten[id] = G.Fortschritt.TATEN[id].ziel; }
  if (alles) { stand.profil = G.Heldin.neu(1000 * b + 7, true); stand.profil.gold = 3500; stand.profil.grad = grad; }
  for (let n = 0; n < naechte; n++) {
    const Q = alles ? stand.profil : P, da = G.Fortschritt.beginn(Q); spieler.lager(stand, da[(b + n) % da.length]);
    const frei = G.Fortschritt.fertig(Q).length, alt = {}, nach = {};   // nach, je Gestalt: Sekunden wach (t) und Anteil am Schaden, 1 = wie die anderen wachen Zauber (a)
    const S = spieler.nacht(stand, b * 777 + n * 13 + 1, s => {
      const N = s.nacht; if (N.zeit % 150) return;
      const wach = Object.keys(N.raenge), neu = wach.map(id => (N.schadenNach[id] || 0) - (alt[id] || 0)), summe = neu.reduce((x, y) => x + y, 0);
      wach.forEach((id, i) => { alt[id] = N.schadenNach[id] || 0; const f = G.Nacht.form(N, id), o = nach[f] = nach[f] || { t: 0, a: 0 }; if (summe > 0 && wach.length > 1) { o.t += 5; o.a += 5 * neu[i] / summe * wach.length; } });
    }, worte.includes('fehlerfrei') ? undefined : spieler.hand(worte.includes('gewohnt') ? 'gewohnt' : 'geuebt', b * 31 + n));
    reihe.push({ n, frei, anf: S.anfuehrer, rufe: S.rufe, linsen: Object.keys(S.linse).length, sieg: S.ergebnis.sieg, boss: !!S.endgegner, min: S.zeit / 1800, st: S.stufe, w: Object.keys(S.evo).length, tat: G.Fortschritt.nacht(S), neu: S.ergebnis.frei, g: S.gold, e: S.erlitten, l: S.ergebnis.sieg ? '' : S.letzter, beginn: Object.keys(S.raenge)[0], nach });
    stand.nacht = null; if (alles) stand.profil.gold = 0;
  }
  parentPort.postMessage(reihe);
} else {
  const bahnen = +process.argv[2] || 12, naechte = +process.argv[3] || 12, worte = process.argv.slice(4), t0 = Date.now(), aus = []; let b = 0;
  const los = () => { if (b >= bahnen) return null; const i = b++; return new Promise((gut, schlecht) => new Worker(__filename, { workerData: { b: i, naechte, worte } }).on('message', r => { aus[i] = r; gut(); }).on('error', schlecht)).then(los); };
  const mw = (r, f, n = 0) => (r.reduce((s, x) => s + f(x), 0) / (r.length || 1)).toFixed(n), mitte = l => l.length ? l.sort((x, y) => x - y)[l.length >> 1] : NaN, zuerst = f => aus.map(r => r.findIndex(f) + 1).sort((x, y) => (x || 99) - (y || 99)).map(x => x || '–').join(' ');
  Promise.all(Array.from({ length: Math.max(1, os.cpus().length) }, los)).then(() => {
    const alle = aus.flat();
    for (let n = 0; n < naechte; n++) { const r = alle.filter(x => x.n === n); console.log(`Nacht ${String(n + 1).padStart(2)}  Mitte ${mitte(r.map(x => x.min)).toFixed(1).padStart(4)} min  Endgegner ${mw(r, x => 100 * x.boss).padStart(3)} %  Siege ${mw(r, x => 100 * x.sieg).padStart(3)} %  Aufstiege ${mw(r, x => x.st)}  Evolutionen ${mw(r, x => x.w, 1)}  Anführer ${mw(r, x => x.anf, 1)}  Linsen ${mw(r, x => x.linsen, 1)}  Taten ${mw(r, x => x.neu.length, 1)}  davor frei ${mw(r, x => x.frei, 1)}  Gold ${mw(r, x => x.g)}`); }
    console.log(`\nEndgegner zuerst in Nacht ${zuerst(x => x.boss)}\nErster Sieg in Nacht      ${zuerst(x => x.sieg)}`);
    const std = f => mitte(aus.map(r => { const i = r.findIndex(f); return i < 0 ? 99 : r.slice(0, i + 1).reduce((s, x) => s + x.min, 0) / 60; })), h = x => x === 99 ? 'nie' : x.toFixed(1) + ' Stunden'; console.log(`In der Mitte erreicht nach ${h(std(x => x.boss))}, besiegt nach ${h(std(x => x.sieg))}`);
    if (!worte.some(w => ['alles', 'mitternacht', 'schwarznacht'].includes(w))) { console.log('\nTaten: in welcher Nacht je Laufbahn gelungen, dann die Mitte je Nacht'); for (const id of G.Fortschritt.SCHEIBEN) console.log(`  ${G.Fortschritt.name(id).padEnd(13)} ${zuerst(x => x.neu.includes(id))}  |  ${Array.from({ length: naechte }, (_, n) => mitte(alle.filter(x => x.n === n).map(x => x.tat[id]))).join(' ')}`); }
    const l = {}; let summe = 0;   // Wer hat wie viel Schaden gemacht, und wer den letzten Treffer gesetzt?
    for (const x of alle) { for (const q in x.e) { const o = l[q] = l[q] || { s: 0, n: 0, tot: 0 }; o.s += x.e[q].summe; o.n += x.e[q].n; summe += x.e[q].summe; } if (x.l && l[x.l]) l[x.l].tot++; }
    console.log('\nErlitten  ' + Object.entries(l).sort((x, y) => y[1].s - x[1].s).slice(0, 14).map(([q, o]) => `${q} ${Math.round(100 * o.s / summe)} % (${Math.round(o.s / o.n)} je Treffer, ${o.tot} Tode)`).join('  '));
    console.log('\nVerloren je Minute: ' + Array.from({ length: G.Nacht.DAUER / 60 + 2 }, (_, i) => i + ': ' + alle.filter(x => !x.sieg && Math.floor(x.min) === i).length).join('  '));
    const g = {}; for (const x of alle) for (const f in x.nach) { const o = g[f] = g[f] || { t: 0, a: 0 }; o.t += x.nach[f].t; o.a += x.nach[f].a; }
    console.log('\nAnteil am Schaden (1 = wie die anderen)'); for (const r of [G.Zauber.ZAUBER, G.Zauber.EVOLUTIONEN]) console.log('  ' + Object.keys(r).filter(f => g[f] && g[f].t).map(f => `${r[f].name} ${(g[f].a / g[f].t).toFixed(2)} (${Math.round(g[f].t / 60)} min)`).join('  '));
    console.log('\nBegonnen mit: ' + G.Zauber.LISTE.map(z => [z, alle.filter(x => x.beginn === z)]).filter(x => x[1].length).map(([z, r]) => `${G.Zauber.ZAUBER[z].name} ${mitte(r.map(x => x.min)).toFixed(1)} min (${r.length})`).join('  ') + `\n\n${((Date.now() - t0) / 1000).toFixed(0)} s`);
  });
}
