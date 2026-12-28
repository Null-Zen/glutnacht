// Was bringt es, sich hinzustellen? Spielt jeden Startzauber die ersten anderthalb Minuten auf einer festen Stufe, einmal mit der Test-KI, die nur ausweicht
// und sammelt, einmal mit einer, die alle acht Schritte neun Richtungen kurz vorausspielt und die beste nimmt.
// node werkzeuge/stellung.js [Stufe] [Nächte] [Zauber …]
const { Nacht, Stand, Zauber, KI } = require('./regeln-laden.js');
const [stufe = 1, mal = 4, ...nur] = process.argv.slice(2), MINUTEN = 1.5, VORAUS = 24;
const RICHTUNGEN = Array.from({ length: 8 }, (_, i) => ({ x: Math.cos(i * Math.PI / 4), y: Math.sin(i * Math.PI / 4) }));
// Ein Schritt ohne Aufstieg, Truhen und Tod. Zurück kommt der erlittene Schaden
function schritt(stand, lenken) {
  const S = stand.nacht; Object.assign(S, { phase: 'lauf', offen: 0, truhen: 0, erf: 0, orte: [], leben: S.W.leben });
  Nacht.schritt(stand, lenken); return Math.max(0, S.W.leben - S.leben);
}
function beste(stand, id) {
  let wert = -Infinity, wahl = null;
  for (const l of [KI.spieler.bewegung(stand.nacht), ...RICHTUNGEN]) {
    const probe = structuredClone(stand), S = probe.nacht, schaden = S.schadenNach[id] || 0, besiegt = S.besiegt; let weh = 0;
    for (let i = 0; i < VORAUS; i++) weh += schritt(probe, l);
    const w = (S.schadenNach[id] || 0) - schaden + (S.besiegt - besiegt) * 8 - weh * 6; if (w > wert + 1e-9) { wert = w; wahl = l; }
  }
  return wahl;
}
function spielen(id, zahl, stelltSich) {
  const stand = Stand.neu(zahl), S = Nacht.neu(stand, zahl, id); let weh = 0, l = null;
  S.raenge[id] = +stufe; S.regie.fenster = 1; S.stufe = 900; Nacht.werteNeu(stand);
  for (let i = 0; i < MINUTEN * 1800; i++) { if (!stelltSich) l = KI.spieler.bewegung(S); else if (i % 8 === 0) l = beste(stand, id); weh += schritt(stand, l); }
  return [S.besiegt / MINUTEN, weh / MINUTEN];
}
console.log(`Stufe ${stufe}: besiegt je Minute (erlittener Schaden je Minute)`);
for (const id of nur.length ? nur : Zauber.LISTE) {
  const [a, b] = [false, true].map(klug => { const l = Array.from({ length: +mal }, (_, i) => spielen(id, 500 + i, klug)); return [0, 1].map(k => l.reduce((s, x) => s + x[k], 0) / l.length); });
  const zeigen = ([besiegt, weh]) => `${besiegt.toFixed(0).padStart(4)} (${weh.toFixed(0)})`.padEnd(10);
  console.log(`${Zauber.ZAUBER[id].name.padEnd(15)} weicht nur aus ${zeigen(a)} stellt sich hin ${zeigen(b)} ${(b[0] / a[0]).toFixed(2)}-fach`);
}
