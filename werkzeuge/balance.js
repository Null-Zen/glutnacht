// Spielt Laufbahnen mit der Test-KI und zeigt, wie weit sie kommt und was die Zauber leisten. Rechnet auf allen Kernen.
// Aufruf: node werkzeuge/balance.js [Laufbahnen je Startzauber] [Nächte je Laufbahn] [ohne|alle]   (ohne: läuft nicht zu den Fenstern, alle: kennt alle Wege von Anfang an)
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), os = require('os');
const G = require('./regeln-laden');
if (!isMainThread) {
  const { beginn, b, naechte, art } = workerData, stand = G.Stand.neu(1000 * b + 7), reihe = [];
  G.KI.spieler.sucht.fenster = art !== 'ohne';
  if (art === 'alle') for (const w of G.Zauber.WEGLISTE) stand.profil.wege[w] = true;
  for (let n = 0; n < naechte; n++) {
    G.KI.spieler.lager(stand, beginn);
    stand.profil.grad = stand.profil.freierGrad;
    let meiste = 0;
    const alt = {}, nach = {};   // je Gestalt: Sekunden wach (t) und Anteil am Schaden, 1 = wie die anderen wachen Zauber (a)
    const S = G.KI.spieler.nacht(stand, b * 777 + n * 13 + 1, s => {
      const N = s.nacht; meiste = Math.max(meiste, N.gegner.length);
      if (N.zeit % 150) return;
      const wach = Object.keys(N.raenge), neu = wach.map(id => (N.schadenNach[id] || 0) - (alt[id] || 0)), summe = neu.reduce((x, y) => x + y, 0);
      wach.forEach((id, i) => {
        alt[id] = N.schadenNach[id] || 0;
        const o = nach[G.Nacht.form(N, id)] = nach[G.Nacht.form(N, id)] || { t: 0, a: 0 };
        if (summe > 0 && wach.length > 1) { o.t += 5; o.a += 5 * neu[i] / summe * wach.length; }
      });
    });
    const W = Object.keys(S.wandel).length, L = Object.values(S.linsen).flat().length;
    reihe.push({ grad: S.grad, sieg: S.ergebnis.sieg, min: S.zeit / 1800, st: S.stufe, k: S.besiegt, w: Object.keys(S.wege).length, v: W, li: L, a: S.anfuehrer, p: Object.keys(stand.profil.wege).length, g: S.gold, m: meiste, e: S.erlitten, l: S.ergebnis.sieg ? '' : S.letzter, nach });
    stand.nacht = null;
  }
  parentPort.postMessage(reihe);
} else {
  const bahnen = +process.argv[2] || 2, naechte = +process.argv[3] || 10, t0 = Date.now();
  const auftraege = [], aus = {};
  for (let b = 0; b < bahnen; b++) for (const beginn of G.Zauber.LISTE) { aus[beginn] = []; auftraege.push({ beginn, b, naechte, art: process.argv[4] }); }
  let offen = auftraege.length;
  const los = () => {
    const a = auftraege.shift();
    if (!a) return;
    new Worker(__filename, { workerData: a }).on('message', r => { aus[a.beginn][a.b] = r; if (!--offen) zeigen(); los(); }).on('error', e => { throw e; });
  };
  for (let i = 0; i < Math.max(1, os.cpus().length); i++) los();
  const mittel = (r, f, n) => (r.reduce((s, x) => s + f(x), 0) / (r.length || 1)).toFixed(n || 0);
  const zeigen = () => {
    for (const beginn in aus) {
      console.log('\n' + G.Zauber.ZAUBER[beginn].name);
      for (let i = 0; i < naechte; i++) {
        const r = aus[beginn].map(x => x[i]);
        console.log(String(i + 1).padStart(2) + '  ' + r.map(x => 'ZMS'[x.grad] + (x.sieg ? '*' : ' ') + x.min.toFixed(1).padStart(4)).join(' ') +
          '  Karten ' + mittel(r, x => x.st) + '  besiegt ' + mittel(r, x => x.k) + '  Gold ' + mittel(r, x => x.g) + '  Wege ' + mittel(r, x => x.w, 1) + '  Linsen ' + mittel(r, x => x.li, 1) + '  Verwandlungen ' + mittel(r, x => x.v, 1) + '  bekannt ' + mittel(r, x => x.p) + '  Gedränge ' + mittel(r, x => x.m));
      }
    }
    const alle = Object.values(aus).flat(2);
    for (const grad of [0, 1, 2]) {
      const n = alle.filter(x => x.grad === grad); if (!n.length) continue;
      console.log(`\n${G.Heldin.GRADE[grad].name}: ${n.length} Nächte, ${mittel(n, x => x.sieg ? 100 : 0)} % Siege, Ø ${mittel(n, x => x.min, 1)} min, ${mittel(n, x => x.st)} Karten, ${mittel(n, x => x.g)} Gold`);
      // Wer hat wie viel Schaden gemacht, und wer den letzten Treffer gesetzt?
      const l = {}; let summe = 0;
      for (const x of n) { for (const q in x.e) { const o = l[q] = l[q] || { s: 0, n: 0, tot: 0 }; o.s += x.e[q].summe; o.n += x.e[q].n; summe += x.e[q].summe; } if (x.l && l[x.l]) l[x.l].tot++; }
      console.log('  Erlitten  ' + Object.entries(l).sort((a, b) => b[1].s - a[1].s).map(([q, o]) => `${q} ${Math.round(100 * o.s / summe)} % (${Math.round(o.s / o.n)} je Treffer, ${o.tot} Tode)`).join('  '));
    }
    // Wann endet die Nacht? Je Minute, wie viele Nächte dort verloren gingen
    console.log('\nVerloren je Minute: ' + Array.from({ length: 13 }, (_, i) => i + ': ' + alle.filter(x => !x.sieg && Math.floor(x.min) === i).length).join('  '));
    const erste = Object.values(aus).map(b => b.map(r => r[0])).flat();
    console.log(`\nErste Nacht: Ø ${mittel(erste, x => x.min, 1)} min`);
    // Was die Gestalten leisten: Anteil am Schaden, 1 = genau so viel wie die anderen wachen Zauber zur selben Zeit
    const g = {}; for (const x of alle) for (const f in x.nach) { const o = g[f] = g[f] || { t: 0, a: 0 }; o.t += x.nach[f].t; o.a += x.nach[f].a; }
    console.log('\nAnteil am Schaden (1 = wie die anderen)');
    for (const l of [G.Zauber.ZAUBER, G.Zauber.WEGE, G.Zauber.WANDEL]) console.log('  ' + Object.keys(l).map(f => `${l[f].name} ${g[f] && g[f].t ? (g[f].a / g[f].t).toFixed(2) : '–'} (${g[f] ? Math.round(g[f].t / 60) : 0} min)`).join('  '));
    console.log('\nStartzauber: ' + Object.keys(aus).map(z => { const r = aus[z].flat(); return `${G.Zauber.ZAUBER[z].name} ${mittel(r, x => x.sieg ? 100 : 0)} % Ø ${mittel(r, x => x.min, 1)} min`; }).join('  '));
    console.log('\n' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  };
}
