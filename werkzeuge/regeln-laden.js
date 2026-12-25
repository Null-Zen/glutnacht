// Lädt die Regeln und die KI in Node, in derselben Reihenfolge wie die Oberfläche.
const path = require('path');
for (const f of ['regeln/zufall', 'regeln/zauber', 'regeln/beute', 'regeln/talente', 'regeln/heldin', 'ki/gegner', 'regeln/nacht', 'regeln/stand', 'ki/spieler']) require(path.join(__dirname, '../src', f + '.js'));
module.exports = globalThis.Glutnacht;
