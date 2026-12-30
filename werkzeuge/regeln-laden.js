// Lädt die Regeln und die KI in Node, in derselben Reihenfolge wie die Oberfläche.
const path = require('path');
for (const f of ['regeln/zufall', 'regeln/zauber', 'regeln/talente', 'regeln/heldin', 'regeln/feld', 'regeln/linsen', 'regeln/fortschritt', 'regeln/wirken', 'ki/gegner', 'regeln/regie', 'regeln/regler', 'regeln/funde', 'regeln/karten', 'regeln/nacht', 'regeln/stand', 'regeln/protokoll', 'ki/spieler']) require(path.join(__dirname, '../src', f + '.js'));
module.exports = globalThis.Glutnacht;
