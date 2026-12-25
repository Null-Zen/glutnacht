// Der Zauberbaum: sechs Grundzauber, zwei je Element. Jeder kann sich in der Nacht auf einem von zwei Wegen entwickeln.
(function (G) {
  'use strict';
  const AESTE = {
    glut: { name: 'Glut', kurz: 'Glutzauber' },
    frost: { name: 'Frost', kurz: 'Frostzauber' },
    sturm: { name: 'Sturm', kurz: 'Sturmzauber' }
  };
  const HOECHSTRANG = 10;
  const ENTWICKELN_AB = 5;    // ab diesem Rang kann sich ein wacher Zauber entwickeln
  const SYNERGIE = 0.04;      // Schaden je Rang des anderen Zaubers im selben Element, wenn beide wach sind
  // Preis des ersten, zweiten … freigeschalteten Wegs, gleich welcher es ist
  const WEGPREISE = [300, 600, 1000, 1600, 2400, 3400];

  const f1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
  const f0 = x => String(Math.round(x));
  const pz = x => Math.round(x * 100) + ' %';
  const s = x => f1(x) + ' s';

  // werte(r) liefert die Grundwerte ohne Ausrüstung. zeilen(w) beschreibt sie für die Oberfläche.
  const ZAUBER = {
    funken: {
      name: 'Funkenwurf', ast: 'glut',
      text: 'Schleudert Funken auf die nächsten Gegner.',
      werte: r => ({ schaden: 11 + 5.5 * (r - 1), takt: 0.85, anzahl: 1 + Math.floor(r / 3), tempo: 310 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Geschosse', w.anzahl], ['Alle', s(w.takt)]]
    },
    irrlicht: {
      name: 'Irrlichter', ast: 'glut',
      text: 'Flammen umkreisen dich und versengen, was sie berühren.',
      werte: r => ({ schaden: 7 + 3.2 * (r - 1), anzahl: 2 + Math.floor(r / 3), radius: 78 + 3.6 * r, dreh: 2.5 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Lichter', w.anzahl], ['Kreis', f0(w.radius)]]
    },
    eisdorn: {
      name: 'Eisdorn', ast: 'frost',
      text: 'Ein Dorn aus Eis durchbohrt mehrere Gegner und macht sie langsam.',
      werte: r => ({ schaden: 13 + 6 * (r - 1), takt: 1.15, anzahl: 1 + Math.floor(r / 4), durch: 2 + r, tempo: 360, langsam: 1.5 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Dornen', w.anzahl], ['Durchbohrt', w.durch], ['Alle', s(w.takt)]]
    },
    frostring: {
      name: 'Frostring', ast: 'frost',
      text: 'Ein Ring aus Kälte lässt nahe Gegner erstarren.',
      werte: r => ({ schaden: 17 + 9 * (r - 1), takt: 4.8, radius: 112 + 7 * r, starr: 0.9 + 0.1 * r }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    zuckblitz: {
      name: 'Zuckblitz', ast: 'sturm',
      text: 'Ein Blitz betäubt einen nahen Gegner kurz. Mal kitzelt er, mal fällt er Bäume.',
      werte: r => ({ schaden: 29 + 13 * (r - 1), takt: 0.85, anzahl: 1 + Math.floor((r + 1) / 3), weite: 345, starr: 0.4 }),
      zeilen: w => [['Schaden', f0(w.schaden * 0.3) + '–' + f0(w.schaden * 1.7)], ['Blitze', w.anzahl], ['Betäubt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    sturmkugel: {
      name: 'Sturmkugel', ast: 'sturm',
      text: 'Eine träge Kugel treibt davon und überschüttet Gegner mit Schlägen.',
      werte: r => ({ schaden: 14 + 7 * (r - 1), takt: 4.6, dauer: 4, radius: 106 + 3.6 * r, ziele: 3 + Math.floor(r / 4), tempo: 72 }),
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Ziele', w.ziele], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    }
  };

  // Wege: von = Grundzauber, frei = von Anfang an offen, dazu = ergänzt den Grundzauber, statt ihn zu ersetzen
  const WEGE = {
    zunder: {
      name: 'Zunder', von: 'funken', frei: true, dazu: true,
      text: 'Funkenwurf zerplatzt beim Treffer und verletzt alle Gegner ringsum.',
      werte: r => ({ anteil: 0.35 + 0.05 * (r - 1), radius: 48 + 3.6 * r }),
      zeilen: w => [['Anteil am Schaden', pz(w.anteil)], ['Umkreis', f0(w.radius)]]
    },
    sternenfall: {
      name: 'Sternenfall', von: 'funken',
      text: 'Statt Funken stürzen glühende Sterne auf Gegner und reißen Krater.',
      werte: r => ({ schaden: 34 + 19 * (r - 1), anzahl: 1 + Math.floor((r + 1) / 3), radius: 68 + 3.6 * r, takt: 2.4 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sterne', w.anzahl], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    glutspur: {
      name: 'Glutspur', von: 'irrlicht', frei: true,
      text: 'Die Lichter sinken zu Boden: Wo du läufst, brennt es.',
      werte: r => ({ schaden: 10 + 4.6 * (r - 1), radius: 32 + 1.4 * r, dauer: 2.4 + 0.15 * r, takt: 0.3 }),
      zeilen: w => [['Schaden je ½ s', f0(w.schaden)], ['Brennt', s(w.dauer)], ['Breite', f0(w.radius * 2)]]
    },
    jagdlichter: {
      name: 'Jagdlichter', von: 'irrlicht',
      text: 'Die Lichter verlassen ihren Kreis, stürzen sich auf Gegner und kehren zurück.',
      werte: r => ({ schaden: 24 + 11 * (r - 1), anzahl: 2 + Math.floor(r / 3), weite: 330, radius: 46, takt: 0.55, tempo: 560 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Lichter', w.anzahl], ['Umkreis', f0(w.radius)], ['Pause', s(w.takt)]]
    },
    hagel: {
      name: 'Hagelwolke', von: 'eisdorn', frei: true,
      text: 'Statt Dornen geht über dem dichtesten Gedränge Hagel nieder.',
      werte: r => ({ schaden: 11 + 5.5 * (r - 1), takt: 3.7, radius: 87 + 5 * r, dauer: 3.2, langsam: 0.8 }),
      zeilen: w => [['Schaden je 0,4 s', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Hagelt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    eislanze: {
      name: 'Eislanze', von: 'eisdorn',
      text: 'Eine einzige große Lanze durchbohrt alles in ihrer Bahn und friert es ein.',
      werte: r => ({ schaden: 38 + 20 * (r - 1), takt: 1.4, dick: 15 + 0.7 * r, tempo: 430, starr: 0.6 + 0.05 * r }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Breite', f0(w.dick * 2)], ['Friert ein', s(w.starr)], ['Alle', s(w.takt)]]
    },
    reifmantel: {
      name: 'Reifmantel', von: 'frostring', frei: true, dazu: true,
      text: 'Zum Ring kommt ein Mantel aus Reif: Er schützt dich und macht nahe Gegner langsamer.',
      werte: r => ({ ruestung: 6 * r, bremse: 0.12 + 0.03 * r, radius: 96 + 5 * r }),
      zeilen: w => [['Rüstung', '+' + f0(w.ruestung)], ['Nahe Gegner', '−' + pz(w.bremse) + ' Tempo']]
    },
    eisspiegel: {
      name: 'Eisspiegel', von: 'frostring', dazu: true,
      text: 'Zum Ring kommt ein Spiegel: Er fängt einen Treffer ganz ab und zersplittert dabei.',
      werte: r => ({ schaden: 45 + 30 * (r - 1), takt: Math.max(5, 15 - 0.9 * r), radius: 108 + 5 * r }),
      zeilen: w => [['Splitterschaden', f0(w.schaden)], ['Neuer Spiegel nach', s(w.takt)]]
    },
    springfunke: {
      name: 'Springfunke', von: 'zuckblitz', frei: true,
      text: 'Der Blitz springt von Gegner zu Gegner.',
      werte: r => ({ schaden: 29 + 14.5 * (r - 1), takt: 1.05, spruenge: 5 + Math.floor(r / 2), weite: 155 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Ziele', w.spruenge + 1], ['Alle', s(w.takt)]]
    },
    donner: {
      name: 'Donnerschlag', von: 'zuckblitz',
      text: 'Ein schwerer Schlag auf den stärksten Gegner in Sicht. Alle neben ihm sind betäubt.',
      werte: r => ({ schaden: 90 + 50 * (r - 1), takt: 1.5, radius: 75 + 3.6 * r, starr: 0.8 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Betäubt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    gewitterkrone: {
      name: 'Gewitterkrone', von: 'sturmkugel', frei: true,
      text: 'Die Kugel bleibt über dir und trifft ständig, was dir zu nahe kommt.',
      werte: r => ({ schaden: 15 + 7.5 * (r - 1), takt: 0.4, ziele: 3 + Math.floor(r / 3), radius: 118 + 3.6 * r }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Ziele', w.ziele], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    wirbelsturm: {
      name: 'Wirbelsturm', von: 'sturmkugel',
      text: 'Die Kugel saugt Gegner an und hält sie zusammen, während sie zuschlägt.',
      werte: r => ({ schaden: 14 + 7 * (r - 1), takt: 4.6, dauer: 4, radius: 135 + 4 * r, ziele: 5 + Math.floor(r / 3), tempo: 52, sog: 95 }),
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Ziele', w.ziele], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    }
  };
  const LISTE = Object.keys(ZAUBER), WEGLISTE = Object.keys(WEGE);
  for (const id of LISTE) Object.assign(ZAUBER[id], { id, wege: WEGLISTE.filter(w => WEGE[w].von === id), partner: LISTE.find(x => x !== id && ZAUBER[x].ast === ZAUBER[id].ast) });
  for (const id of WEGLISTE) Object.assign(WEGE[id], { id, ast: ZAUBER[WEGE[id].von].ast });
  const ALLES = Object.assign({}, ZAUBER, WEGE);

  // Was wirkt, wenn der Grundzauber wach ist und (vielleicht) einen Weg gewählt hat
  const formen = (id, weg) => !weg ? [id] : WEGE[weg].dazu ? [id, weg] : [weg];

  // Werte mit allen Boni der Zauberin: das, was wirklich trifft. id ist ein Grundzauber oder ein Weg, der Rang ist derselbe
  function werte(id, W) {
    const z = ALLES[id], von = z.von || id, w = z.werte(W.raenge[von]);
    if (w.schaden) w.schaden *= (1 + SYNERGIE * (W.raenge[ZAUBER[von].partner] || 0)) * (1 + W.schaden + W[z.ast]) * (1 + (W.wegstark[id] || 0));
    if (w.anteil) w.anteil *= 1 + (W.wegstark[id] || 0);
    if (w.takt && id !== 'glutspur') w.takt /= 1 + W.zaubertempo;
    if (w.radius && id !== 'irrlicht') w.radius *= 1 + W.weite;
    if (W.besonders.funkenplus && (id === 'funken' || id === 'sternenfall')) w.anzahl += 1;
    if (W.besonders.sprungplus && id === 'springfunke') w.spruenge += 3;
    if (W.besonders.dauerfrost && id === 'frostring') w.starr *= 1.6;
    return w;
  }

  G.Zauber = { AESTE, ZAUBER, LISTE, WEGE, WEGLISTE, ALLES, WEGPREISE, HOECHSTRANG, ENTWICKELN_AB, SYNERGIE, formen, werte };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
