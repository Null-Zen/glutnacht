// Der Zauberbaum: sechs Grundzauber, zwei je Element. Mit dem Splitter eines Anführers entwickelt sich einer in der Nacht auf einem von zwei Wegen.
(function (G) {
  'use strict';
  const AESTE = {
    glut: { name: 'Glut', kurz: 'Glutzauber' },
    frost: { name: 'Frost', kurz: 'Frostzauber' },
    sturm: { name: 'Sturm', kurz: 'Sturmzauber' }
  };
  const HOECHSTRANG = 10;
  const SYNERGIE = 0.04;      // Schaden je Rang des anderen Zaubers im selben Element, wenn beide wach sind

  const f1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
  const f0 = x => String(Math.round(x));
  const pz = x => Math.round(x * 100) + ' %';
  const f2 = x => String(Math.round(x * 100) / 100).replace('.', ',') + ' s';
  const s = x => x < 2 ? f2(x) : f1(x) + ' s';
  // Was jeder Rang bringt: grund gilt mit Rang 1, jeder Rang bis zum zehnten legt seine Zeile dazu.
  // Darüber hinaus (nur durch Ausrüstung) zählt für jeden weiteren die Zeile „danach“
  const wachsen = (grund, raenge, danach) => r => {
    const w = Object.assign({}, grund);
    for (let i = 0; i < r - 1; i++) { const z = raenge[i] || danach; for (const k in z) w[k] += z[k]; }
    return w;
  };

  // werte(r) liefert die Grundwerte ohne Ausrüstung. Ein Rang stärkt nicht nur den Schaden, sondern das, was zum Zauber passt:
  // mehr Geschosse, kürzere Pausen, größerer Umkreis, längere Wirkung, mehr Ziele. zeilen(w) beschreibt sie für die Oberfläche.
  const ZAUBER = {
    funken: {
      name: 'Funkenwurf', ast: 'glut',
      text: 'Schleudert Funken auf die nächsten Gegner.',
      werte: wachsen({ schaden: 11, takt: 0.95, anzahl: 1, durch: 1, tempo: 310 }, [
        { anzahl: 1 }, { schaden: 9 }, { takt: -0.15 },
        { anzahl: 1 }, { schaden: 12 }, { durch: 1 },
        { takt: -0.12, schaden: 2 }, { anzahl: 1 }, { schaden: 9 }
      ], { schaden: 5.5 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Geschosse', w.anzahl], ['Ziele je Funke', w.durch], ['Alle', s(w.takt)]]
    },
    irrlicht: {
      name: 'Irrlichter', ast: 'glut',
      text: 'Flammen umkreisen dich und versengen, was sie berühren.',
      werte: wachsen({ schaden: 7, anzahl: 2, radius: 82, dick: 15, dreh: 2.5 }, [
        { anzahl: 1 }, { schaden: 5 }, { radius: 12, dreh: 0.4, schaden: 3 },
        { schaden: 5 }, { anzahl: 1 }, { dick: 5 },
        { schaden: 8 }, { anzahl: 1 }, { schaden: 5, radius: 12 }
      ], { schaden: 3.2 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Lichter', w.anzahl], ['Größe', f0(w.dick)], ['Kreis', f0(w.radius)]]
    },
    eisdorn: {
      name: 'Eisdorn', ast: 'frost',
      text: 'Ein Dorn aus Eis durchbohrt mehrere Gegner und macht sie langsam.',
      werte: wachsen({ schaden: 14, takt: 1.2, anzahl: 1, durch: 3, tempo: 360, langsam: 1.5 }, [
        { durch: 2, schaden: 5 }, { anzahl: 1 }, { takt: -0.2 },
        { schaden: 14 }, { durch: 3, langsam: 0.7 }, { anzahl: 1 },
        { takt: -0.2 }, { schaden: 14 }, { durch: 4, schaden: 8 }
      ], { schaden: 6 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Dornen', w.anzahl], ['Ziele je Dorn', w.durch], ['Bremst', s(w.langsam)], ['Alle', s(w.takt)]]
    },
    frostring: {
      name: 'Frostring', ast: 'frost',
      text: 'Ein Ring aus Kälte lässt nahe Gegner erstarren.',
      werte: wachsen({ schaden: 18, takt: 4.8, radius: 118, starr: 1 }, [
        { radius: 20 }, { schaden: 16 }, { takt: -0.8 },
        { starr: 0.4, schaden: 8 }, { radius: 22 }, { schaden: 22 },
        { takt: -0.6 }, { starr: 0.4, radius: 12 }, { schaden: 24 }
      ], { schaden: 9 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    zuckblitz: {
      name: 'Zuckblitz', ast: 'sturm',
      text: 'Ein Blitz betäubt einen nahen Gegner kurz. Mal kitzelt er, mal fällt er Bäume.',
      werte: wachsen({ schaden: 29, takt: 0.95, anzahl: 1, weite: 330, starr: 0.4 }, [
        { anzahl: 1 }, { schaden: 26 }, { takt: -0.15 },
        { anzahl: 1 }, { schaden: 35 }, { starr: 0.3, schaden: 10 },
        { anzahl: 1 }, { takt: -0.13 }, { schaden: 20 }
      ], { schaden: 13 }),
      zeilen: w => [['Schaden', f0(w.schaden * 0.3) + '–' + f0(w.schaden * 1.7)], ['Blitze', w.anzahl], ['Betäubt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    sturmkugel: {
      name: 'Sturmkugel', ast: 'sturm',
      text: 'Eine träge Kugel treibt davon und überschüttet Gegner mit Schlägen.',
      werte: wachsen({ schaden: 14, takt: 4.6, anzahl: 1, dauer: 4, radius: 108, ziele: 3, tempo: 72 }, [
        { ziele: 1 }, { schaden: 9 }, { dauer: 0.8, radius: 12 },
        { schaden: 9 }, { takt: -0.6 }, { ziele: 1, radius: 10 },
        { schaden: 7 }, { anzahl: 1 }, { schaden: 3, dauer: 0.6 }
      ], { schaden: 7 }),
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Kugeln', w.anzahl], ['Ziele', w.ziele], ['Umkreis', f0(w.radius)], ['Dauer', s(w.dauer)], ['Alle', s(w.takt)]]
    }
  };

  // Wege: von = Grundzauber, dazu = ergänzt den Grundzauber, statt ihn zu ersetzen
  const WEGE = {
    zunder: {
      name: 'Zunder', von: 'funken', dazu: true,
      text: 'Funkenwurf zerplatzt beim Treffer und verletzt alle Gegner ringsum.',
      werte: wachsen({ anteil: 0.35, radius: 50 }, [
        { radius: 9 }, { anteil: 0.08 }, { radius: 9 },
        { anteil: 0.08 }, { radius: 9 }, { anteil: 0.08 },
        { radius: 9 }, { anteil: 0.08 }, { radius: 9 }
      ], { anteil: 0.05 }),
      zeilen: w => [['Anteil am Schaden', pz(w.anteil)], ['Umkreis', f0(w.radius)]]
    },
    sternenfall: {
      name: 'Sternenfall', von: 'funken',
      text: 'Statt Funken stürzen glühende Sterne auf Gegner und reißen Krater.',
      werte: wachsen({ schaden: 36, anzahl: 1, radius: 72, takt: 2.6 }, [
        { anzahl: 1 }, { schaden: 50 }, { radius: 14 },
        { anzahl: 1 }, { schaden: 44 }, { takt: -0.5 },
        { anzahl: 1 }, { radius: 16 }, { schaden: 60 }
      ], { schaden: 19 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sterne', w.anzahl], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    glutspur: {
      name: 'Glutspur', von: 'irrlicht',
      text: 'Die Lichter sinken zu Boden: Wo du läufst, brennt es.',
      werte: wachsen({ schaden: 11, radius: 33, dauer: 2.5, takt: 0.3 }, [
        { dauer: 0.5 }, { schaden: 10 }, { radius: 7 },
        { schaden: 10 }, { dauer: 0.6 }, { radius: 6 },
        { schaden: 13 }, { dauer: 0.6 }, { schaden: 10, radius: 3 }
      ], { schaden: 4.6 }),
      zeilen: w => [['Schaden je ½ s', f0(w.schaden)], ['Brennt', s(w.dauer)], ['Breite', f0(w.radius * 2)]]
    },
    jagdlichter: {
      name: 'Jagdlichter', von: 'irrlicht',
      text: 'Die Lichter verlassen ihren Kreis, stürzen sich auf Gegner und kehren zurück.',
      werte: wachsen({ schaden: 24, anzahl: 2, weite: 330, radius: 44, takt: 0.65, tempo: 560 }, [
        { anzahl: 1 }, { schaden: 20 }, { radius: 8 },
        { schaden: 20 }, { takt: -0.15 }, { anzahl: 1 },
        { schaden: 25 }, { radius: 8 }, { anzahl: 1 }
      ], { schaden: 11 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Lichter', w.anzahl], ['Umkreis', f0(w.radius)], ['Pause', s(w.takt)]]
    },
    hagel: {
      name: 'Hagelwolke', von: 'eisdorn',
      text: 'Statt Dornen geht über dem dichtesten Gedränge Hagel nieder.',
      werte: wachsen({ schaden: 11, takt: 3.8, radius: 92, dauer: 3, langsam: 0.8 }, [
        { radius: 14 }, { schaden: 13 }, { dauer: 0.7 },
        { schaden: 8, radius: 8 }, { takt: -0.4 }, { radius: 14, langsam: 0.4 },
        { schaden: 14 }, { dauer: 0.6 }, { schaden: 10 }
      ], { schaden: 5.5 }),
      zeilen: w => [['Schaden je 0,4 s', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Hagelt', s(w.dauer)], ['Bremst', s(w.langsam)], ['Alle', s(w.takt)]]
    },
    eislanze: {
      name: 'Eislanze', von: 'eisdorn',
      text: 'Eine einzige große Lanze durchbohrt alles in ihrer Bahn und friert es ein.',
      werte: wachsen({ schaden: 40, takt: 1.5, dick: 15, tempo: 430, starr: 0.6 }, [
        { dick: 4, starr: 0.1 }, { schaden: 45 }, { takt: -0.2 },
        { schaden: 28, starr: 0.2 }, { dick: 4 }, { schaden: 45 },
        { takt: -0.2 }, { dick: 3, starr: 0.2 }, { schaden: 40 }
      ], { schaden: 20 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Breite', f0(w.dick * 2)], ['Friert ein', s(w.starr)], ['Alle', s(w.takt)]]
    },
    reifmantel: {
      name: 'Reifmantel', von: 'frostring', dazu: true,
      text: 'Zum Ring kommt ein Mantel aus Reif: Er schützt dich und macht nahe Gegner langsamer.',
      werte: wachsen({ ruestung: 6, bremse: 0.14, radius: 100 }, [
        { radius: 14 }, { ruestung: 12 }, { bremse: 0.07 },
        { ruestung: 12 }, { radius: 16 }, { ruestung: 12 },
        { bremse: 0.1 }, { radius: 16 }, { ruestung: 16, bremse: 0.1 }
      ], { ruestung: 6 }),
      zeilen: w => [['Rüstung', '+' + f0(w.ruestung)], ['Nahe Gegner', '−' + pz(w.bremse) + ' Tempo'], ['Umkreis', f0(w.radius)]]
    },
    eisspiegel: {
      name: 'Eisspiegel', von: 'frostring', dazu: true,
      text: 'Zum Ring kommt ein Spiegel: Er fängt einen Treffer ganz ab und zersplittert dabei.',
      werte: wachsen({ schaden: 45, takt: 14, radius: 112 }, [
        { takt: -1.5 }, { schaden: 60 }, { radius: 20 },
        { takt: -2 }, { schaden: 70 }, { takt: -2 },
        { radius: 22 }, { takt: -1.5 }, { schaden: 120, takt: -1 }
      ], { schaden: 30 }),
      zeilen: w => [['Splitterschaden', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Neuer Spiegel nach', s(w.takt)]]
    },
    springfunke: {
      name: 'Springfunke', von: 'zuckblitz',
      text: 'Der Blitz springt von Gegner zu Gegner.',
      werte: wachsen({ schaden: 30, takt: 1.15, spruenge: 5, weite: 150 }, [
        { spruenge: 2 }, { schaden: 30 }, { takt: -0.15 },
        { schaden: 24 }, { spruenge: 2, weite: 20 }, { schaden: 30 },
        { takt: -0.12 }, { spruenge: 2 }, { schaden: 24 }
      ], { schaden: 14.5 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Ziele', w.spruenge + 1], ['Alle', s(w.takt)]]
    },
    donner: {
      name: 'Donnerschlag', von: 'zuckblitz',
      text: 'Ein schwerer Schlag auf den stärksten Gegner in Sicht. Alle neben ihm sind betäubt.',
      werte: wachsen({ schaden: 90, takt: 1.6, radius: 76, starr: 0.8 }, [
        { radius: 12 }, { schaden: 105 }, { takt: -0.2 },
        { schaden: 70 }, { radius: 14, starr: 0.3 }, { schaden: 105 },
        { takt: -0.2 }, { radius: 12 }, { schaden: 90 }
      ], { schaden: 50 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Betäubt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    gewitterkrone: {
      name: 'Gewitterkrone', von: 'sturmkugel',
      text: 'Die Kugel bleibt über dir und trifft ständig, was dir zu nahe kommt.',
      werte: wachsen({ schaden: 15, takt: 0.42, ziele: 3, radius: 120 }, [
        { ziele: 1 }, { schaden: 14 }, { radius: 14 },
        { schaden: 12 }, { ziele: 1 }, { takt: -0.06 },
        { schaden: 15 }, { ziele: 1, radius: 18 }, { schaden: 14 }
      ], { schaden: 7.5 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Ziele', w.ziele], ['Umkreis', f0(w.radius)], ['Alle', f2(w.takt)]]
    },
    wirbelsturm: {
      name: 'Wirbelsturm', von: 'sturmkugel',
      text: 'Die Kugel saugt Gegner an und hält sie zusammen, während sie zuschlägt.',
      werte: wachsen({ schaden: 14, takt: 4.6, dauer: 4, radius: 136, ziele: 5, tempo: 52, sog: 90 }, [
        { ziele: 1, sog: 20 }, { schaden: 14 }, { dauer: 0.7 },
        { schaden: 10 }, { ziele: 2 }, { radius: 20, sog: 20, schaden: 4 },
        { schaden: 14 }, { takt: -0.6 }, { schaden: 12, ziele: 1 }
      ], { schaden: 7 }),
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Ziele', w.ziele], ['Umkreis', f0(w.radius)], ['Sog', f0(w.sog)], ['Dauer', s(w.dauer)], ['Alle', s(w.takt)]]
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
    if (w.dick) w.dick *= 1 + W.weite;
    for (const k of ['dauer', 'starr', 'langsam']) if (w[k]) w[k] *= 1 + W.dauer;
    if (w.anzahl) w.anzahl += W.geschosse;
    // Was treibt, bleibt träge: Schneller wäre es nur eher fort
    if (w.tempo && !w.dauer) w.tempo *= 1 + W.flug;
    if (w.dreh) w.dreh *= 1 + W.flug;
    if (W.besonders.funkenplus && (id === 'funken' || id === 'sternenfall')) w.anzahl += 1;
    if (W.besonders.sprungplus && id === 'springfunke') w.spruenge += 3;
    if (W.besonders.dauerfrost && id === 'frostring') w.starr *= 1.6;
    if (id === 'frostring') w.starr = Math.min(w.starr, w.takt * 0.7);   // nie dauerhaft
    return w;
  }

  G.Zauber = { AESTE, ZAUBER, LISTE, WEGE, WEGLISTE, ALLES, HOECHSTRANG, SYNERGIE, formen, werte };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
