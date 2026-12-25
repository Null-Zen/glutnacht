// Spielt Laufbahnen mit der Test-KI und zeigt, wie weit sie kommt. Rechnet auf allen Kernen.
// Aufruf: node werkzeuge/balance.js [Laufbahnen je Ast] [Nächte je Laufbahn] [ohne]   (ohne: läuft nicht zu den Fenstern)
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), os = require('os');
if (!isMainThread) {
  const G = require('./regeln-laden');
  const { ast, b, naechte, ohne } = workerData, stand = G.Stand.neu(1000 * b + 7), reihe = [];
  G.KI.spieler.sucht.fenster = !ohne;
  for (let n = 0; n < naechte; n++) {
    G.KI.spieler.lager(stand, ast);
    stand.profil.grad = stand.profil.freierGrad;
    let meiste = 0;
    const S = G.KI.spieler.nacht(stand, b * 777 + n * 13 + 1, s => { meiste = Math.max(meiste, s.nacht.gegner.length); });
    reihe.push({ grad: S.grad, sieg: S.ergebnis.sieg, min: S.zeit / 1800, st: S.stufe, k: S.besiegt, d: S.dinge.length, p: Object.keys(stand.profil.wege).length, g: S.ergebnis.gold, m: meiste, e: S.erlitten, l: S.ergebnis.sieg ? '' : S.letzter });
    stand.nacht = null;
  }
  parentPort.postMessage(reihe);
} else {
  const bahnen = +process.argv[2] || 4, naechte = +process.argv[3] || 10, t0 = Date.now();
  const auftraege = [], aus = { glut: [], frost: [], sturm: [] };
  for (const ast in aus) for (let b = 0; b < bahnen; b++) auftraege.push({ ast, b, naechte, ohne: process.argv[4] === 'ohne' });
  let offen = auftraege.length;
  const los = () => {
    const a = auftraege.shift();
    if (!a) return;
    new Worker(__filename, { workerData: a }).on('message', r => { aus[a.ast][a.b] = r; if (!--offen) zeigen(); los(); }).on('error', e => { throw e; });
  };
  for (let i = 0; i < Math.max(1, os.cpus().length); i++) los();
  const zeigen = () => {
    for (const ast in aus) {
      console.log('\n' + ast);
      for (let i = 0; i < naechte; i++) {
        const r = aus[ast].map(x => x[i]), m = f => (r.reduce((s, x) => s + f(x), 0) / r.length).toFixed(0);
        console.log(String(i + 1).padStart(2) + '  ' + r.map(x => 'ZMS'[x.grad] + (x.sieg ? '*' : ' ') + x.min.toFixed(1).padStart(4)).join(' ') +
          '  Karten ' + m(x => x.st) + '  besiegt ' + m(x => x.k) + '  Beute ' + m(x => x.d) + '  Gold ' + m(x => x.g) + '  Wege ' + m(x => x.p) + '  Gedränge ' + m(x => x.m));
      }
    }
    // Wer hat wie viel Schaden gemacht, und wer den letzten Treffer gesetzt?
    for (const grad of [0, 1, 2]) {
      const l = {}; let summe = 0;
      for (const x of Object.values(aus).flat(2)) if (x.grad === grad) { for (const q in x.e) { const o = l[q] = l[q] || { s: 0, n: 0, tot: 0 }; o.s += x.e[q].summe; o.n += x.e[q].n; summe += x.e[q].summe; } if (x.l && l[x.l]) l[x.l].tot++; }
      console.log('\nSchaden ' + 'ZMS'[grad] + '  ' + Object.entries(l).sort((a, b) => b[1].s - a[1].s).map(([q, o]) => `${q} ${Math.round(100 * o.s / summe)} % (${Math.round(o.s / o.n)} je Treffer, ${o.tot} Tode)`).join('  '));
    }
    console.log('\n' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  };
}
