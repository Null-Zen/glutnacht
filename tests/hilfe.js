// Gemeinsames für die Tests
const G = require('../werkzeuge/regeln-laden');
const { zahl } = G.Zufall;
// Durchsucht einen Zustand nach NaN und Unendlich, die JSON nicht kennt
function endlich(o, pfad = '') {
  if (typeof o === 'number') { if (!Number.isFinite(o)) throw new Error('Keine gültige Zahl bei ' + pfad); return; }
  if (o && typeof o === 'object') for (const k in o) endlich(o[k], pfad + '.' + k);
}
const zufallslauf = seed => { const o = { zufall: seed }; let w = 0; return () => { if (zahl(o) < 0.05) w = zahl(o) * 6.283; return { x: Math.cos(w), y: Math.sin(w) }; }; };
// Spielt wie ein Mensch beim ersten Mal: reagiert alle halbe Sekunde, verspätet und ungenau
function anfaenger(seed) {
  const o = { zufall: seed }; let i = 0, alt = { x: 0, y: 0 }, jetzt = alt;
  return S => { if (i++ % 15 === 0) { jetzt = alt; const b = G.KI.spieler.bewegung(S), w = Math.atan2(b.y, b.x) + (zahl(o) - 0.5) * 1.6; alt = { x: Math.cos(w), y: Math.sin(w) }; } return jetzt; };
}
// Ein Spielstand wie mit dem Schalter „Alles offen“: Jeder Zauber, jede Linse und jedes Talent ist zu haben
const allesOffen = seed => Object.assign(G.Stand.neu(seed), { profil: G.Heldin.neu(seed, true) });
module.exports = { G, allesOffen, endlich, zufallslauf, anfaenger };
