// Der Zauberbaum: drei Äste mit je sechs Zaubern, ihre Voraussetzungen und Werte je Rang.
(function (G) {
  'use strict';
  const AESTE = {
    glut: { name: 'Glut', kurz: 'Glutzauber' },
    frost: { name: 'Frost', kurz: 'Frostzauber' },
    sturm: { name: 'Sturm', kurz: 'Sturmzauber' }
  };
  // Mindeststufe je Reihe des Baums
  const REIHENSTUFE = [0, 1, 4, 8, 12];
  const HOECHSTRANG = 10;

  const f1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
  const f0 = x => String(Math.round(x));
  const pz = x => Math.round(x * 100) + ' %';

  // werte(r) liefert die Grundwerte ohne Ausrüstung. zeilen(w) beschreibt sie für die Oberfläche.
  // synergie: Schadensbonus je Rang eines anderen Zaubers.
  const ZAUBER = {
    funken: {
      name: 'Funkenwurf', ast: 'glut', reihe: 1, spalte: 1, aktiv: true, braucht: [],
      synergie: { zunder: 0.05, irrlicht: 0.04 },
      text: 'Schleudert Funken auf die nächsten Gegner.',
      werte: r => ({ schaden: 11 + 5.5 * (r - 1), takt: 0.85, anzahl: 1 + Math.floor(r / 3), tempo: 310 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Geschosse', w.anzahl], ['Alle', f1(w.takt) + ' s']]
    },
    irrlicht: {
      name: 'Irrlichter', ast: 'glut', reihe: 2, spalte: 0, aktiv: true, braucht: ['funken'],
      synergie: { funken: 0.04, glutspur: 0.05 },
      text: 'Flammen umkreisen dich und versengen, was sie berühren.',
      werte: r => ({ schaden: 7 + 3.2 * (r - 1), anzahl: 2 + Math.floor(r / 3), radius: 78 + 3.6 * r, dreh: 2.5 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Lichter', w.anzahl], ['Kreis', f0(w.radius)]]
    },
    zunder: {
      name: 'Zunder', ast: 'glut', reihe: 2, spalte: 2, aktiv: false, braucht: ['funken'], synergie: {},
      text: 'Funkenwurf zerplatzt beim Treffer und verletzt alle Gegner ringsum.',
      werte: r => ({ anteil: 0.35 + 0.08 * (r - 1), radius: 43 + 4.8 * r }),
      zeilen: w => [['Anteil am Schaden', pz(w.anteil)], ['Umkreis', f0(w.radius)]]
    },
    glutspur: {
      name: 'Glutspur', ast: 'glut', reihe: 3, spalte: 0, aktiv: true, braucht: ['irrlicht'],
      synergie: { irrlicht: 0.05, glutherz: 0.03 },
      text: 'Wo du läufst, brennt der Boden.',
      werte: r => ({ schaden: 9 + 4.5 * (r - 1), radius: 28 + 1.4 * r, dauer: 2.4 + 0.15 * r, takt: 0.3 }),
      zeilen: w => [['Schaden je ½ s', f0(w.schaden)], ['Brennt', f1(w.dauer) + ' s'], ['Breite', f0(w.radius * 2)]]
    },
    sternenfall: {
      name: 'Sternenfall', ast: 'glut', reihe: 3, spalte: 2, aktiv: true, braucht: ['zunder'],
      synergie: { funken: 0.05, zunder: 0.05 },
      text: 'Glühende Sterne stürzen auf Gegner und reißen Krater.',
      werte: r => ({ schaden: 42 + 24 * (r - 1), anzahl: 1 + Math.floor((r + 1) / 3), radius: 68 + 3.6 * r, takt: 3.6 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sterne', w.anzahl], ['Umkreis', f0(w.radius)], ['Alle', f1(w.takt) + ' s']]
    },
    glutherz: {
      name: 'Glutherz', ast: 'glut', reihe: 4, spalte: 1, aktiv: false, braucht: ['sternenfall'], synergie: {},
      text: 'Alle Glutzauber werden stärker.',
      werte: r => ({ bonus: 0.14 * r }),
      zeilen: w => [['Glutschaden', '+' + pz(w.bonus)]]
    },

    eisdorn: {
      name: 'Eisdorn', ast: 'frost', reihe: 1, spalte: 1, aktiv: true, braucht: [],
      synergie: { frostring: 0.04, hagel: 0.04 },
      text: 'Ein Dorn aus Eis durchbohrt mehrere Gegner und macht sie langsam.',
      werte: r => ({ schaden: 13 + 6 * (r - 1), takt: 1.15, anzahl: 1 + Math.floor(r / 4), durch: 2 + r, tempo: 360, langsam: 1.5 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Dornen', w.anzahl], ['Durchbohrt', w.durch], ['Alle', f1(w.takt) + ' s']]
    },
    frostring: {
      name: 'Frostring', ast: 'frost', reihe: 2, spalte: 0, aktiv: true, braucht: ['eisdorn'],
      synergie: { eisdorn: 0.04, reifmantel: 0.04 },
      text: 'Ein Ring aus Kälte lässt nahe Gegner erstarren.',
      werte: r => ({ schaden: 17 + 9 * (r - 1), takt: 4.8, radius: 112 + 7 * r, starr: 0.9 + 0.1 * r }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Erstarrt', f1(w.starr) + ' s'], ['Alle', f1(w.takt) + ' s']]
    },
    reifmantel: {
      name: 'Reifmantel', ast: 'frost', reihe: 2, spalte: 2, aktiv: false, braucht: ['eisdorn'], synergie: {},
      text: 'Reif schützt dich. Gegner in deiner Nähe werden langsamer.',
      werte: r => ({ ruestung: 6 * r, bremse: 0.12 + 0.03 * r, radius: 96 + 5 * r }),
      zeilen: w => [['Rüstung', '+' + f0(w.ruestung)], ['Nahe Gegner', '−' + pz(w.bremse) + ' Tempo']]
    },
    hagel: {
      name: 'Hagelwolke', ast: 'frost', reihe: 3, spalte: 0, aktiv: true, braucht: ['frostring'],
      synergie: { eisdorn: 0.05, frostring: 0.05 },
      text: 'Über dem dichtesten Gedränge geht Hagel nieder.',
      werte: r => ({ schaden: 11 + 5.5 * (r - 1), takt: 5, radius: 87 + 5 * r, dauer: 3.2, langsam: 0.8 }),
      zeilen: w => [['Schaden je 0,4 s', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Hagelt', f1(w.dauer) + ' s'], ['Alle', f1(w.takt) + ' s']]
    },
    eisspiegel: {
      name: 'Eisspiegel', ast: 'frost', reihe: 3, spalte: 2, aktiv: true, braucht: ['reifmantel'],
      synergie: { reifmantel: 0.08 },
      text: 'Fängt einen Treffer ganz ab und zersplittert dabei.',
      werte: r => ({ schaden: 45 + 30 * (r - 1), takt: Math.max(5, 15 - 0.9 * r), radius: 108 + 5 * r }),
      zeilen: w => [['Splitterschaden', f0(w.schaden)], ['Neuer Spiegel nach', f1(w.takt) + ' s']]
    },
    winterherz: {
      name: 'Winterherz', ast: 'frost', reihe: 4, spalte: 1, aktiv: false, braucht: ['hagel'], synergie: {},
      text: 'Alle Frostzauber werden stärker.',
      werte: r => ({ bonus: 0.14 * r }),
      zeilen: w => [['Frostschaden', '+' + pz(w.bonus)]]
    },

    zuckblitz: {
      name: 'Zuckblitz', ast: 'sturm', reihe: 1, spalte: 1, aktiv: true, braucht: [],
      synergie: { springfunke: 0.04, donner: 0.05 },
      text: 'Ein Blitz betäubt einen nahen Gegner kurz. Mal kitzelt er, mal fällt er Bäume.',
      werte: r => ({ schaden: 25 + 11 * (r - 1), takt: 0.85, anzahl: 1 + Math.floor((r + 1) / 3), weite: 345, starr: 0.4 }),
      zeilen: w => [['Schaden', f0(w.schaden * 0.3) + '–' + f0(w.schaden * 1.7)], ['Blitze', w.anzahl], ['Betäubt', f1(w.starr) + ' s'], ['Alle', f1(w.takt) + ' s']]
    },
    springfunke: {
      name: 'Springfunke', ast: 'sturm', reihe: 2, spalte: 0, aktiv: true, braucht: ['zuckblitz'],
      synergie: { zuckblitz: 0.05 },
      text: 'Ein Funke springt von Gegner zu Gegner.',
      werte: r => ({ schaden: 19 + 9.5 * (r - 1), takt: 1.8, spruenge: 3 + Math.floor(r / 2), weite: 155 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Ziele', w.spruenge + 1], ['Alle', f1(w.takt) + ' s']]
    },
    windschritt: {
      name: 'Windschritt', ast: 'sturm', reihe: 2, spalte: 2, aktiv: false, braucht: ['zuckblitz'], synergie: {},
      text: 'Der Wind trägt dich und weht dir die Glut zu.',
      werte: r => ({ tempo: 0.04 * r, sammeln: 0.12 * r }),
      zeilen: w => [['Lauftempo', '+' + pz(w.tempo)], ['Sammelweite', '+' + pz(w.sammeln)]]
    },
    sturmkugel: {
      name: 'Sturmkugel', ast: 'sturm', reihe: 3, spalte: 0, aktiv: true, braucht: ['springfunke'],
      synergie: { springfunke: 0.05, zuckblitz: 0.03 },
      text: 'Eine träge Kugel treibt davon und überschüttet Gegner mit Schlägen.',
      werte: r => ({ schaden: 12 + 6 * (r - 1), takt: 4.6, dauer: 4, radius: 106 + 3.6 * r, ziele: 3 + Math.floor(r / 4), tempo: 72 }),
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Ziele', w.ziele], ['Umkreis', f0(w.radius)], ['Alle', f1(w.takt) + ' s']]
    },
    donner: {
      name: 'Donnerschlag', ast: 'sturm', reihe: 3, spalte: 2, aktiv: true, braucht: ['windschritt'],
      synergie: { zuckblitz: 0.06, windschritt: 0.05 },
      text: 'Trifft den stärksten Gegner in Sicht und betäubt alle neben ihm.',
      werte: r => ({ schaden: 95 + 55 * (r - 1), takt: 5.5, radius: 75 + 3.6 * r, starr: 0.8 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Betäubt', f1(w.starr) + ' s'], ['Alle', f1(w.takt) + ' s']]
    },
    hochspannung: {
      name: 'Hochspannung', ast: 'sturm', reihe: 4, spalte: 1, aktiv: false, braucht: ['sturmkugel'], synergie: {},
      text: 'Alle Sturmzauber werden stärker und treffen häufiger besonders hart.',
      werte: r => ({ bonus: 0.12 * r, krit: 0.02 * r }),
      zeilen: w => [['Sturmschaden', '+' + pz(w.bonus)], ['Volltreffer', '+' + pz(w.krit)]]
    }
  };
  for (const id in ZAUBER) ZAUBER[id].id = id;
  const LISTE = Object.keys(ZAUBER);

  // Grundwerte eines Zaubers samt Synergien, ohne Ausrüstung
  function grundwerte(id, rang, raenge) {
    const z = ZAUBER[id], w = z.werte(rang);
    if (w.schaden) {
      let b = 1;
      for (const s in z.synergie) b += z.synergie[s] * (raenge[s] || 0);
      w.schaden *= b;
    }
    return w;
  }
  // Werte mit allen Boni der Zauberin: das, was wirklich trifft
  function werte(id, W) {
    const z = ZAUBER[id], w = grundwerte(id, W.raenge[id], W.raenge);
    if (w.schaden) w.schaden *= (1 + W.schaden + W[z.ast]);
    if (w.takt && id !== 'glutspur') w.takt /= 1 + W.zaubertempo;
    if (w.radius && id !== 'irrlicht') w.radius *= 1 + W.weite;
    if (id === 'funken' && W.besonders.funkenplus) w.anzahl += 1;
    if (id === 'springfunke' && W.besonders.sprungplus) w.spruenge += 3;
    if (id === 'frostring' && W.besonders.dauerfrost) w.starr *= 1.6;
    return w;
  }

  G.Zauber = { AESTE, ZAUBER, LISTE, REIHENSTUFE, HOECHSTRANG, grundwerte, werte };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
