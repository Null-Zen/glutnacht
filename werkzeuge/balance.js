// Spielt Laufbahnen mit der Test-KI und zeigt, wie weit sie kommt.
// Aufruf: node werkzeuge/balance.js [Laufbahnen je Ast] [Nächte je Laufbahn]
const G = require('./regeln-laden');
const bahnen = +process.argv[2] || 4, naechte = +process.argv[3] || 10;
const t0 = Date.now();
for (const ast of ['glut', 'frost', 'sturm']) {
  const reihen = Array.from({ length: naechte }, () => []);
  for (let b = 0; b < bahnen; b++) {
    const stand = G.Stand.neu(1000 * b + 7);
    for (let n = 0; n < naechte; n++) {
      G.KI.spieler.lager(stand, ast);
      stand.profil.grad = stand.profil.freierGrad;
      const S = G.KI.spieler.nacht(stand, b * 777 + n * 13 + 1);
      reihen[n].push({ grad: S.grad, sieg: S.ergebnis.sieg, min: S.zeit / 1800, st: S.stufe, k: S.besiegt, d: S.dinge.length, p: stand.profil.stufe, g: S.ergebnis.gold });
      stand.nacht = null;
    }
  }
  console.log('\n' + ast);
  reihen.forEach((r, i) => {
    const m = f => r.reduce((s, x) => s + f(x), 0) / r.length;
    console.log('Nacht ' + String(i + 1).padStart(2) + '  ' + r.map(x => 'ZMS'[x.grad] + (x.sieg ? '*' : ' ') + x.min.toFixed(1).padStart(4)).join(' ') +
      '   Aufstiege ' + m(x => x.st).toFixed(0) + '  besiegt ' + m(x => x.k).toFixed(0) + '  Beute ' + m(x => x.d).toFixed(0) + '  Gold ' + m(x => x.g).toFixed(0) + '  Stufe ' + m(x => x.p).toFixed(0));
  });
}
console.log('\n' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
