// Zauber: sechs Elemente, jedes mit genau einem Grundzauber und einer eigenen Art zu wirken.
// Ein Zauber hat immer genau eine Gestalt: Grundzauber → Weg → Verwandlung. Jede ersetzt die vorige.
// Ränge machen ihn stärker, Linsen ändern, wie er wirkt. Ein Grundzauber geht bis Rang 4, erst seine Evolution führt weiter bis 8.
(function (G) {
  'use strict';
  const HOECHSTRANG = 8;
  const PLAETZE = 4;          // so viele Zauber können in einer Nacht wach sein
  const LINSENPLAETZE = 2;    // so viele Linsen fasst ein Zauber
  const SCHWELLE = { weg: 4, wandel: 8 };   // hier endet eine Gestalt, und die nächste wird möglich
  const ELEMENTE = {
    feuer: { name: 'Feuer', merkmal: 'Getroffene brennen nach. Stirbt ein Brennender, springt der Rest auf Nachbarn über.' },
    eis: { name: 'Eis', merkmal: 'Getroffene erstarren und sind danach langsam.' },
    blitz: { name: 'Blitz', merkmal: 'Trifft sofort und betäubt kurz.' },
    wasser: { name: 'Wasser', merkmal: 'Getroffene sind geweiht und schlagen schwächer zu.' },
    licht: { name: 'Licht', merkmal: 'Durchdringt alles auf seiner Bahn.' },
    klinge: { name: 'Klinge', merkmal: 'Stößt Gegner zurück.' }
  };

  const f0 = x => String(Math.round(x)), f1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
  const s = x => (x < 2 ? String(Math.round(x * 100) / 100).replace('.', ',') : f1(x)) + ' s';
  // Eine Gestalt beginnt bei Rang ab mit den Werten in grund, jeder weitere Rang legt seine Zeile dazu
  const wachsen = (ab, grund, ...raenge) => r => {
    const w = Object.assign({}, grund);
    raenge.slice(0, Math.max(0, r - ab)).forEach(z => { for (const k in z) w[k] += z[k]; });
    return w;
  };
  const zauber = (...l) => wachsen(1, ...l), evolution = (...l) => wachsen(SCHWELLE.weg, ...l);

  // Alle Gestalten teilen sich dieselben Werte, damit Talente und Linsen überall gleich gelten:
  //   schaden, takt: Sekunden bis zum nächsten Einsatz, anzahl: wie viele je Einsatz, radius: Umkreis oder Breite, dauer: Sekunden
  // Wirkungen auf Getroffene:
  //   brand: Anteil des Schadens, der nachbrennt, starr und langsam: Sekunden, weihe: Sekunden, stoss: wie weit zurück,
  //   sprung: Chance auf einen Funkenüberschlag
  // zeilen(w) beschreibt sie für die Oberfläche
  // WIRKUNG: was eine Farbe des Regenbogens dazugibt
  const WIRKUNG = { feuer: ['brand', 0.45], eis: ['langsam', 2], blitz: ['sprung', 0.33], wasser: ['weihe', 2] };
  const faerben = (w, element, d) => { const [k, n] = WIRKUNG[element]; w[k] = (w[k] || 0) + n * (k === 'sprung' ? 1 : d || 1); return w; };
  const ZAUBER = {
    feuerball: {
      name: 'Feuerball', element: 'feuer',
      text: 'Fliegt ins dichteste Gedränge und explodiert dort.',
      werte: zauber({ schaden: 17, takt: 1.65, anzahl: 1, radius: 60, brand: 0.35 },
        { schaden: 9 }, { radius: 12 }, { anzahl: 1 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Feuerbälle', w.anzahl], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    frostwelle: {
      name: 'Frostwelle', element: 'eis',
      text: 'Eine Welle aus Kälte läuft von dir aus und lässt alles in der Nähe erstarren.',
      werte: zauber({ schaden: 29, takt: 2.2, anzahl: 1, radius: 142, starr: 0.6, langsam: 1.6 },
        { radius: 26 }, { schaden: 29 }, { anzahl: 1 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wellen', w.anzahl], ['Umkreis', f0(w.radius)], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    kettenblitz: {
      name: 'Kettenblitz', element: 'blitz',
      text: 'Schlägt in einen Gegner ein und springt von ihm auf andere über.',
      werte: zauber({ schaden: 15, takt: 1, anzahl: 1, radius: 130, spruenge: 3, starr: 0.2 },
        { spruenge: 1 }, { schaden: 9 }, { anzahl: 1 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Blitze', w.anzahl], ['Sprünge', w.spruenge], ['Alle', s(w.takt)]]
    },
    weihwasser: {
      name: 'Weihwasser', element: 'wasser',
      text: 'Fläschchen zerbrechen dort, wo Gegner dicht stehen. Wer hineinläuft, verätzt sich und ist geweiht: Er schlägt schwächer zu.',
      werte: zauber({ schaden: 7, takt: 2.1, anzahl: 1, radius: 54, dauer: 3, weihe: 1.5 },
        { anzahl: 1 }, { schaden: 4, radius: 5 }, { anzahl: 1 }),
      zeilen: w => [['Schaden je 0,4 s', f0(w.schaden)], ['Fläschchen', w.anzahl], ['Umkreis', f0(w.radius)], ['Bleibt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    lichtstrahl: {
      name: 'Lichtstrahl', element: 'licht',
      text: 'Strahlen wie Morgenlicht streichen in festem Bogen über das Feld, vor dir und hinter dir.',
      werte: zauber({ schaden: 8, takt: 2.1, anzahl: 2, radius: 13, dauer: 1.05 },
        { schaden: 4 }, { dauer: 0.3, radius: 3 }, { anzahl: 1 }),
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Strahlen', w.anzahl], ['Breite', f0(w.radius * 2)], ['Leuchtet', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    geisterklinge: {
      name: 'Geisterklinge', element: 'klinge',
      text: 'Ein beschworenes Schwert schlägt im weiten Bogen zu und stößt Gegner zurück.',
      werte: zauber({ schaden: 40, takt: 0.95, anzahl: 1, radius: 124, stoss: 18 },
        { schaden: 26 }, { radius: 18 }, { anzahl: 1 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Hiebe', w.anzahl], ['Reichweite', f0(w.radius)], ['Alle', s(w.takt)]]
    }
  };

  // Im Spiel heißen Wege „Evolution“ und Verwandlungen „Vollendung“.
  // Wege: Jeder Grundzauber kann sich in der Nacht auf einem von zweien entwickeln
  const WEGE = {
    sternenfall: {
      name: 'Sternenfall', von: 'feuerball',
      text: 'Glühende Sterne regnen überall herab, wo Gegner sind.',
      werte: evolution({ schaden: 37, takt: 1.35, anzahl: 4, radius: 60, brand: 0.3 },
        { anzahl: 1 }, { schaden: 16 }, { takt: -0.25 }, { anzahl: 2 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sterne', w.anzahl], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    feuerwalze: {
      name: 'Feuerwalze', von: 'feuerball',
      text: 'Rollt durch alles hindurch und lässt den Boden brennen. Jede Walze rollt im Uhrzeigersinn ein Stück weiter als die letzte.',
      werte: evolution({ schaden: 44, takt: 2.5, anzahl: 1, radius: 49, dauer: 3, brand: 0.3 },
        { schaden: 20 }, { anzahl: 1 }, { dauer: 0.8, radius: 6 }, { schaden: 28 }),
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Walzen', w.anzahl], ['Größe', f0(w.radius)], ['Rollt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    scherbenfrost: {
      name: 'Scherbenfrost', von: 'frostwelle',
      text: 'Wer erstarrt stirbt, zerspringt. Die Scherben treffen seine Nachbarn.',
      werte: evolution({ schaden: 81, takt: 2.1, anzahl: 1, radius: 168, starr: 0.8, langsam: 1.8, scherben: 3 },
        { scherben: 2 }, { schaden: 34 }, { takt: -0.3 }, { anzahl: 1 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wellen', w.anzahl], ['Scherben', w.scherben], ['Umkreis', f0(w.radius)], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    eispanzer: {
      name: 'Eispanzer', von: 'frostwelle',
      text: 'Fängt einen Treffer ab. Dabei und immer wieder, wenn er ganz ist, bricht je Schicht eine Frostwelle hervor.',
      werte: evolution({ schaden: 195, takt: 4.6, anzahl: 1, radius: 178, starr: 1.1, langsam: 2 },
        { schaden: 45 }, { anzahl: 1 }, { takt: -0.9 }, { schaden: 50, radius: 16 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schichten', w.anzahl], ['Umkreis', f0(w.radius)], ['Erstarrt', s(w.starr)], ['Erneuert in', s(w.takt)]]
    },
    donnerkeil: {
      name: 'Donnerkeil', von: 'kettenblitz',
      text: 'Ein einziger gewaltiger Schlag auf den stärksten Gegner in Sicht.',
      werte: evolution({ schaden: 204, takt: 1.45, anzahl: 1, radius: 92, starr: 0.6 },
        { schaden: 105 }, { anzahl: 1 }, { radius: 14, starr: 0.2 }, { schaden: 143 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schläge', w.anzahl], ['Umkreis', f0(w.radius)], ['Betäubt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    gewitterwolke: {
      name: 'Gewitterwolke', von: 'kettenblitz',
      text: 'Eine Wolke zieht in weitem Kreis um dich und lässt Blitze regnen.',
      werte: evolution({ schaden: 34, takt: 4.4, anzahl: 1, radius: 155, dauer: 4.4, ziele: 8, starr: 0.35 },
        { ziele: 4 }, { schaden: 16 }, { anzahl: 1 }, { schaden: 18, ziele: 3 }),
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Wolken', w.anzahl], ['Ziele', w.ziele], ['Umkreis', f0(w.radius)], ['Bleibt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    gnadenquell: {
      name: 'Gnadenquell', von: 'weihwasser',
      text: 'Unter dir entspringt eine Quelle. Sie verätzt Gegner und heilt dich, solange du darin stehst.',
      werte: evolution({ schaden: 35, takt: 5.5, anzahl: 1, radius: 120, dauer: 5, weihe: 1.5, heilung: 2.2 },
        { schaden: 13 }, { dauer: 1.5 }, { anzahl: 1 }, { schaden: 18, heilung: 0.8 }),
      zeilen: w => [['Schaden je 0,4 s', f0(w.schaden)], ['Quellen', w.anzahl], ['Heilt je s', f1(w.heilung)], ['Umkreis', f0(w.radius)], ['Bleibt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    flutwelle: {
      name: 'Flutwelle', von: 'weihwasser',
      text: 'Breite Wogen rollen los, vor dir und hinter dir, und schwemmen Gegner fort.',
      werte: evolution({ schaden: 112, takt: 2.4, anzahl: 2, radius: 104, dauer: 1.3, weihe: 2 },
        { schaden: 38 }, { anzahl: 1 }, { dauer: 0.35, radius: 10 }, { schaden: 50 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wellen', w.anzahl], ['Breite', f0(w.radius * 2)], ['Rollt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    sonnenrad: {
      name: 'Sonnenrad', von: 'lichtstrahl',
      text: 'Strahlen drehen sich um dich wie die Speichen eines runden Fensters.',
      werte: evolution({ schaden: 29, takt: 5, anzahl: 4, radius: 198, dauer: 3.4 },
        { schaden: 9 }, { dauer: 0.8 }, { anzahl: 1 }, { schaden: 17 }),
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Strahlen', w.anzahl], ['Umkreis', f0(w.radius)], ['Dreht sich', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    prisma: {
      name: 'Prisma', von: 'lichtstrahl',
      text: 'Vor dir bricht sich ein Strahl und fächert in Farben weit hinaus. Er wandert langsam um dich wie das Licht eines Leuchtturms.',
      werte: evolution({ schaden: 34, takt: 5.6, anzahl: 4, radius: 11, dauer: 4.4 },
        { schaden: 11 }, { anzahl: 1 }, { takt: -0.7 }, { schaden: 16, radius: 3 }),
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Farben', w.anzahl], ['Breite', f0(w.radius * 2)], ['Leuchtet', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    klingenkranz: {
      name: 'Klingenkranz', von: 'geisterklinge',
      text: 'Schwerter kreisen um dich und schlagen jeden zurück, der herankommt.',
      werte: evolution({ schaden: 62, takt: 5.4, anzahl: 4, radius: 104, dauer: 5.2, stoss: 12 },
        { schaden: 20 }, { anzahl: 1 }, { radius: 14 }, { schaden: 20, anzahl: 1 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schwerter', w.anzahl], ['Kreis', f0(w.radius)], ['Kreist', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    mondsichel: {
      name: 'Mondsichel', von: 'geisterklinge',
      text: 'Sicheln wirbeln nach allen Seiten hinaus und kehren zurück. Sie treffen auf beiden Wegen.',
      werte: evolution({ schaden: 75, takt: 1.5, anzahl: 2, radius: 37, stoss: 10 },
        { schaden: 25 }, { takt: -0.3 }, { anzahl: 1 }, { schaden: 34 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sicheln', w.anzahl], ['Größe', f0(w.radius)], ['Alle', s(w.takt)]]
    }
  };

  // Verwandlungen: weg und linse müssen beide da sein. aendern(w, d) macht aus den fertigen Werten des Wegs die der Verwandlung.
  // d: Faktor der Wirkungsdauer, für Zeiten, die erst hier dazukommen. Jede bringt etwas Neues mit und hat höchstens einen
  // Faktor auf ihre Kraft. Ist eine zu stark oder zu schwach, wird nur an dem gedreht.
  // Jeder Weg hat zwei, jede mit einer anderen Linse. Die vier eines Zaubers brauchen vier verschiedene, und jede Linse führt gleich oft zum Ziel
  const WANDEL = {
    sonnensturz: {
      name: 'Sonnensturz', weg: 'sternenfall', linse: 'sammellinse',
      text: 'Statt vieler Sterne stürzt eine ganze Sonne ins Gedränge. Ihr Krater brennt lange weiter.',
      aendern(w, d) { w.schaden *= w.anzahl * 0.57; w.anzahl = 1; w.radius *= 2.15; w.krater = 3 * d; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Krater brennt', s(w.krater)], ['Alle', s(w.takt)]]
    },
    phoenixschwarm: {
      name: 'Phönixschwarm', weg: 'sternenfall', linse: 'seelenlinse',
      text: 'Aus jedem Einschlag steigt ein Vogel aus Feuer auf und jagt die Gegner weiter.',
      aendern(w) { w.vogel = 1.1; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Je Vogel', f0(w.schaden * w.vogel)], ['Sterne', w.anzahl], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    feuersturm: {
      name: 'Feuersturm', weg: 'feuerwalze', linse: 'strudellinse',
      text: 'Die Walze richtet sich auf: Ein Wirbel aus Feuer schlängelt sich hinaus und saugt Gegner ein.',
      aendern(w) { w.radius *= 1.5; w.sog = 95; },
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Wirbel', w.anzahl], ['Größe', f0(w.radius)], ['Tobt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    flammenkreis: {
      name: 'Flammenkreis', weg: 'feuerwalze', linse: 'bannlinse',
      text: 'Die Walzen kreisen um dich und brennen einen Ring in den Boden.',
      aendern(w) { w.anzahl += 1; w.schaden *= 1.15; w.kreis = 96 + w.radius; },
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Walzen', w.anzahl], ['Ring', f0(w.kreis)], ['Kreist', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    frostbluete: {
      name: 'Frostblüte', weg: 'scherbenfrost', linse: 'streulinse',
      text: 'Auch wer nur ausgekühlt ist, zerspringt. Jede Scherbe lässt weitere erstarren.',
      aendern(w) { w.schaden *= 1.25; w.bluete = true; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wellen', w.anzahl], ['Scherben', w.scherben], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    eisbruch: {
      name: 'Eisbruch', weg: 'scherbenfrost', linse: 'sammellinse',
      text: 'Eine einzige gewaltige Welle friert alles ein. Gleich darauf bricht das Eis, überall zugleich.',
      aendern(w) { w.schaden *= w.anzahl * 0.8; w.anzahl = 1; w.radius *= 1.5; w.starr *= 1.6; w.bruch = 1; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Beim Bersten', f0(w.schaden * w.bruch)], ['Scherben', w.scherben], ['Umkreis', f0(w.radius)], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    spiegelsaal: {
      name: 'Spiegelsaal', weg: 'eispanzer', linse: 'zwillingslinse',
      text: 'Eine Schicht mehr. Zerspringt eine, fliegen ihre Scherben weit hinaus.',
      aendern(w) { w.anzahl += 1; w.schaden *= 1.25; w.scherben = 14; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schichten', w.anzahl], ['Scherben', w.scherben], ['Umkreis', f0(w.radius)], ['Erneuert in', s(w.takt)]]
    },
    eisfestung: {
      name: 'Eisfestung', weg: 'eispanzer', linse: 'bannlinse',
      text: 'Zerspringt eine Schicht, schleudert sie alle fort und ringsum wächst ein Wall. Wer hindurch will, friert darin fest.',
      aendern(w, d) { w.wall = 4 * d; w.schaden *= 1.2; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schichten', w.anzahl], ['Wall steht', s(w.wall)], ['Umkreis', f0(w.radius)], ['Erneuert in', s(w.takt)]]
    },
    himmelsfeuer: {
      name: 'Himmelsfeuer', weg: 'donnerkeil', linse: 'bannlinse',
      text: 'Wo der Keil einschlägt, brennt er ein glühendes Pentagramm in die Erde.',
      aendern(w, d) { w.radius *= 1.25; w.krater = 2.6 * d; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schläge', w.anzahl], ['Umkreis', f0(w.radius)], ['Pentagramm brennt', s(w.krater)], ['Alle', s(w.takt)]]
    },
    donnerschritt: {
      name: 'Donnerschritt', weg: 'donnerkeil', linse: 'streulinse',
      text: 'Der Donner geht in Riesenschritten übers Feld, Schlag auf Schlag.',
      aendern(w) { w.schritte = 6; w.schaden *= 0.62; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Spuren', w.anzahl], ['Schläge je Spur', w.schritte], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    polarlicht: {
      name: 'Polarlicht', weg: 'gewitterwolke', linse: 'seelenlinse',
      text: 'Farbige Bänder wogen um dich, treffen alles in weitem Umkreis und machen es langsam.',
      aendern(w, d) { w.radius *= 1.75; w.schaden *= 0.055 * w.ziele * w.anzahl; w.anzahl = 1; w.langsam = 1.6 * d; },
      zeilen: w => [['Schaden je 0,5 s', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Leuchtet', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    sturmauge: {
      name: 'Auge des Sturms', weg: 'gewitterwolke', linse: 'strudellinse',
      text: 'Die Wolke wird zum Wirbelsturm. Er reißt Gegner im Kreis mit, während Blitze auf sie herabfahren.',
      aendern(w) { w.radius *= 1.25; w.ziele += 2; w.wirbel = 150; },
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Stürme', w.anzahl], ['Ziele', w.ziele], ['Umkreis', f0(w.radius)], ['Tobt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    gral: {
      name: 'Heiliger Gral', weg: 'gnadenquell', linse: 'sammellinse',
      text: 'Die Quelle geht mit dir, wohin du auch läufst.',
      // Sie versiegt nie. Was sonst Dauer, Pause und Zwillingslinse ausmachen, steckt darum in ihrer Kraft
      aendern(w) { const k = 2.15 * w.dauer / w.takt * (w.zwilling ? 4 / 3 : 1); w.schaden *= k * w.anzahl; w.heilung *= k; w.anzahl = 1; w.radius *= 1.3; w.dauer = w.takt; w.mit = true; },
      zeilen: w => [['Schaden je 0,4 s', f0(w.schaden)], ['Heilt je s', f1(w.heilung)], ['Umkreis', f0(w.radius)]]
    },
    erloesung: {
      name: 'Erlösung', weg: 'gnadenquell', linse: 'seelenlinse',
      text: 'Wer in der Quelle fällt, ist erlöst: Seine Seele fliegt zu dir, heilt dich und kämpft dann für dich.',
      aendern(w) { w.erloest = w.heilung * 0.3; w.radius *= 1.15; },
      zeilen: w => [['Schaden je 0,4 s', f0(w.schaden)], ['Quellen', w.anzahl], ['Heilt je s', f1(w.heilung)], ['Heilt je Seele', f1(w.erloest)], ['Umkreis', f0(w.radius)], ['Bleibt', s(w.dauer)]]
    },
    gletscher: {
      name: 'Gletscher', weg: 'flutwelle', linse: 'strudellinse',
      text: 'Die Woge gefriert im Lauf. Wen sie erfasst, der erstarrt, und hinter ihr bleibt Eis.',
      aendern(w, d) { w.starr = 1.2 * d; w.schaden *= 1.45; w.eis = 2.4 * d; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wellen', w.anzahl], ['Breite', f0(w.radius * 2)], ['Erstarrt', s(w.starr)], ['Eis bleibt', s(w.eis)], ['Alle', s(w.takt)]]
    },
    sturmflut: {
      name: 'Sturmflut', weg: 'flutwelle', linse: 'zwillingslinse',
      text: 'Zwei Wogen nehmen die Gegner vor dir in die Zange und schlagen über ihnen zusammen.',
      aendern(w) { w.zange = 1.5; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Beim Zusammenschlagen', f0(w.schaden * w.zange)], ['Paare', w.anzahl], ['Breite', f0(w.radius * 2)], ['Alle', s(w.takt)]]
    },
    mittagssonne: {
      name: 'Mittagssonne', weg: 'sonnenrad', linse: 'bannlinse',
      text: 'Zwischen den Strahlen flirrt die Luft: Im ganzen Rad versengt es jeden.',
      aendern(w) { w.scheibe = 0.9; },
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Strahlen', w.anzahl], ['Umkreis', f0(w.radius)], ['Dreht sich', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    leuchtfeuer: {
      name: 'Leuchtfeuer', weg: 'sonnenrad', linse: 'sammellinse',
      text: 'Statt vieler Speichen kreist ein einziger gewaltiger Strahl weit hinaus. Wen er blendet, der bleibt stehen.',
      aendern(w, d) { w.schaden *= w.anzahl * 0.7; w.anzahl = 1; w.radius *= 1.75; w.breit = 32; w.starr = 0.6 * d; },
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Reichweite', f0(w.radius)], ['Blendet', s(w.starr)], ['Dreht sich', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    regenbogen: {
      name: 'Regenbogen', weg: 'prisma', linse: 'streulinse',
      text: 'Jede Farbe wirkt anders: Rot brennt, Blau bremst, Violett springt über, Grün weiht.',
      aendern(w) { w.anzahl += 2; w.schaden *= 1.55; w.bunt = true; },
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Farben', w.anzahl], ['Breite', f0(w.radius * 2)], ['Leuchtet', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    kaleidoskop: {
      name: 'Kaleidoskop', weg: 'prisma', linse: 'zwillingslinse',
      text: 'Jede Farbe bricht sich unterwegs noch einmal und verzweigt sich.',
      aendern(w) { w.zweig = 0.75; },
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Farben', w.anzahl], ['Zweige', w.anzahl * 2], ['Breite', f0(w.radius * 2)], ['Leuchtet', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    klingensturm: {
      name: 'Klingensturm', weg: 'klingenkranz', linse: 'seelenlinse',
      text: 'Mehr Schwerter rasen im weiten Kreis. Zum Schluss fliegen sie los und jagen, was noch steht.',
      aendern(w) { w.anzahl += 2; w.radius *= 1.15; w.schnell = 1.6; w.ausfall = 4; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schwerter', w.anzahl], ['Zum Schluss', f0(w.schaden * w.ausfall)], ['Kreis', f0(w.radius)], ['Kreist', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    klingenmuehle: {
      name: 'Klingenmühle', weg: 'klingenkranz', linse: 'strudellinse',
      text: 'Der Kranz zieht alles ringsum in seine Klingen und lässt keinen hindurch.',
      aendern(w) { w.radius *= 1.1; w.stoss = 0; w.mahlt = 110; w.schaden *= 0.8; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schwerter', w.anzahl], ['Kreis', f0(w.radius)], ['Mahlt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    doppelmond: {
      name: 'Doppelmond', weg: 'mondsichel', linse: 'zwillingslinse',
      text: 'Riesige Monde ziehen in immer weiteren Bahnen um dich.',
      aendern(w, d) { w.anzahl += 1; w.radius *= 1.5; w.dauer = 2.6 * d; w.takt *= 1.5; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Monde', w.anzahl], ['Größe', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    mondsplitter: {
      name: 'Mondsplitter', weg: 'mondsichel', linse: 'streulinse',
      text: 'Am fernsten Punkt zerspringt jede Sichel. Ihre Splitter wirbeln auseinander und kehren mit ihr zurück.',
      aendern(w, d) { w.splitter = 4; w.weit = 0.5 * d; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sicheln', w.anzahl], ['Splitter je Sichel', w.splitter], ['Größe', f0(w.radius)], ['Alle', s(w.takt)]]
    }
  };

  // Linsen: Der Zauber bestimmt das Element, die Linse, wie er sich spielt. Jede passt in jeden Zauber, nur Bündeln und Fächern
  // schließen sich aus. Bann, Strudel und Seelen greifen in den Ablauf ihres Zaubers ein und tun darum in jeder Gestalt etwas anderes.
  // bei: was genau, für die Karte. Pentagramm und Strudel haben eigenen Schaden. Er wächst mit dem Rang so schnell wie die Zauber selbst
  const eigen = (r, W, grund) => grund * Math.pow(1.35, r - 1) * (1 + W.schaden);
  // Diese Gestalten tragen den Sog der Strudellinse selbst: [wie weit über den eigenen Umkreis hinaus, Tempo, bis auf welchen Teil des
  // Umkreises an die Mitte heran]. Alle anderen öffnen vor dem Einsatz einen Strudel. AUSSER: Vollendungen, die es doch tun
  const TRAGEN = { feuerwalze: [75, 135, 0.2], flutwelle: [70, 120, 0.3], gewitterwolke: [60, 75, 0.25], mondsichel: [75, 150, 0.2], gnadenquell: [80, 60, 0.6], sonnenrad: [70, 45, 0.5], klingenkranz: [70, 50, 1], prisma: [85, 60, 1.5] };
  const AUSSER = ['polarlicht', 'doppelmond'];
  const pentagramm = wo => wo + ' flammt immer wieder ein Pentagramm auf. Es verletzt alle darin und wirft sie zurück.';
  const sog = (wo, dann) => wo + ' reißt ein Strudel auf und zieht Gegner zusammen. ' + dann, geist = was => 'Immer wieder wird ein Besiegter zum Geist. Beim nächsten Gegner ' + was;
  const je = (fn, l) => { const o = {}; for (const k in l) o[k] = fn(...[].concat(l[k])); return o; };
  const LINSEN = {
    bannlinse: {
      name: 'Bannlinse', text: pentagramm('Wo der Zauber einschlägt,'),
      bei: je(pentagramm, {
        feuerball: 'Wo der Feuerball einschlägt,', sternenfall: 'Wo Sterne einschlagen,', feuerwalze: 'Unter der Walze', frostwelle: 'Unter dir', scherbenfrost: 'Unter dir', eispanzer: 'Unter dir',
        kettenblitz: 'Am Ende der Blitzkette', donnerkeil: 'Wo der Keil einschlägt,', gewitterwolke: 'Unter der Wolke', weihwasser: 'Wo das Weihwasser steht,', gnadenquell: 'Mitten in der Quelle', flutwelle: 'Wo die Woge ausläuft,',
        lichtstrahl: 'Beim Nächsten im Strahl', sonnenrad: 'Unter dir', prisma: 'Wo sich der Strahl bricht,', geisterklinge: 'Unter dir', klingenkranz: 'Unter dir', mondsichel: 'Wo die Sichel umkehrt,'
      }),
      aendern(w, r, W) { w.bann = eigen(r, W, 35); w.bannkreis = 118 * (1 + W.weite); w.banntakt = 5 / (1 + W.zaubertempo); },
      zeilen: w => [['Schaden', f0(w.bann)], ['Umkreis', f0(w.bannkreis)], ['Alle', s(w.banntakt)]]
    },
    strudellinse: {
      name: 'Strudellinse', text: 'Ein Strudel zieht Gegner dort zusammen, wo der Zauber wirkt. Manche Evolution trägt ihn selbst mit sich.',
      bei: Object.assign(je(sog, {
        feuerball: ['Vor dem Wurf', 'Der Feuerball fliegt mitten hinein.'], sternenfall: ['Bevor sie fallen,', 'Alle Sterne stürzen mitten hinein.'], frostwelle: ['Vor der Welle', 'Dann erfasst sie alle zugleich.'],
        scherbenfrost: ['Vor der Welle', 'So dicht treffen die Scherben am besten.'], kettenblitz: ['Vor dem Blitz', 'Dann springt er von einem zum anderen.'],
        donnerkeil: ['Um den Stärksten', 'Dann trifft der Keil sie alle mit voller Wucht.'], weihwasser: ['Vor dem Wurf', 'Das Fläschchen zerbricht mitten darin.'], lichtstrahl: ['Vor dir', 'Dann leuchtet der Strahl mitten hinein.'],
        geisterklinge: ['Vor dem Hieb', 'Dann trifft die Klinge sie alle.']
      }), {
        feuerwalze: 'Die Walze reißt Gegner an sich und schleift sie mit durchs Feuer.', flutwelle: 'Die Woge saugt Gegner von beiden Seiten in ihre Bahn.', gewitterwolke: 'Die Wolke zieht Gegner unter sich zusammen und trifft mehr von ihnen.', prisma: 'Wo sich der Strahl bricht, zieht er Gegner in sein Licht, aber nie bis zu dir.',
        gnadenquell: 'Die Quelle zieht Gegner in sich hinein, aber nie bis zu dir.', sonnenrad: 'Das Rad zieht Gegner zwischen seine Strahlen, aber nie bis zu dir.', klingenkranz: 'Der Kranz zieht Gegner von weit her in seine Klingen.',
        eispanzer: 'Immer wieder zieht ein großer Strudel Gegner in die Reichweite deiner Wellen, aber nie bis zu dir.', mondsichel: 'Auf dem Hinweg reißt die Sichel Gegner mit sich hinaus, weg von dir.'
      }),
      aendern(w, r, W) {
        w.traegt = AUSSER.includes(w.form) ? null : TRAGEN[w.art] || null; w.strudel = eigen(r, W, 3.5); w.strudelkreis = 120 * (1 + W.weite); w.strudeldauer = 1.6 * (1 + W.dauer); w.strudeltakt = 5 / (1 + W.zaubertempo); if (w.ziele) w.ziele += 4;
      },
      zeilen: w => w.traegt ? [['Sog', f0(w.radius + w.traegt[0])]] : [['Schaden je 0,4 s', f0(w.strudel)], ['Umkreis', f0(w.strudelkreis)], ['Alle', s(w.strudeltakt)]]
    },
    seelenlinse: {
      name: 'Seelenlinse', text: geist('wirkt er deinen Zauber noch einmal, nur kleiner.'),
      bei: je(geist, {
        feuerball: 'explodiert er.', sternenfall: 'ruft er einen Stern herab.', feuerwalze: 'rollt er als zwei kleine Walzen weiter.', frostwelle: 'löst er eine kleine Frostwelle aus.', scherbenfrost: 'löst er eine kleine Frostwelle aus, und wieder fliegen Scherben.',
        eispanzer: 'löst er eine kleine Frostwelle aus.', kettenblitz: 'springen von ihm Blitze weiter.', donnerkeil: 'lenkt er einen kleinen Keil herab.', gewitterwolke: 'wird er zu einer kleinen Wolke.', weihwasser: 'zerfließt er zu Weihwasser.',
        gnadenquell: 'wird er zu einer kleinen Quelle. Auch sie heilt dich.', flutwelle: 'rollt er als kleine Woge los.', lichtstrahl: 'schickt er einen Strahl durch alle dahinter.', sonnenrad: 'wird er zu einem kleinen Sonnenrad.',
        prisma: 'zerspringt er in farbige Strahlen.', geisterklinge: 'schlägt er rundum zu.', klingenkranz: 'kreisen kleine Schwerter um ihn.', mondsichel: 'wirft er eine kleine Sichel, die zu dir zurückkehrt.'
      }),
      aendern(w, r, W) { w.seele = 0.7; w.seelentakt = 1 / (1 + W.zaubertempo); },
      zeilen: w => [['Schaden', f0(w.schaden * w.seele)], ['Höchstens alle', s(w.seelentakt)]]
    },
    sammellinse: {
      name: 'Sammellinse', gegen: 'streulinse', text: 'Bündelt: halb so viele, dafür größer und viel stärker.',
      aendern(w) { const n = w.anzahl; w.anzahl = Math.ceil(n / 2); w.schaden *= 1.35 * n / w.anzahl; w.radius *= 1.15; }
    },
    streulinse: {
      name: 'Streulinse', gegen: 'sammellinse', text: 'Fächert auf: mehr auf einmal, jedes etwas schwächer.',
      aendern(w) { const n = w.anzahl; w.anzahl = n + Math.max(1, Math.round(n / 2)); w.schaden *= n === 1 ? 0.7 : 0.9; }
    },
    zwillingslinse: { name: 'Zwillingslinse', text: 'Jeder dritte Einsatz wirkt gleich noch einmal.', aendern(w) { w.zwilling = true; } }
  };

  const LISTE = Object.keys(ZAUBER), WEGLISTE = Object.keys(WEGE), LINSENLISTE = Object.keys(LINSEN);
  for (const id of LISTE) Object.assign(ZAUBER[id], { id, wege: WEGLISTE.filter(w => WEGE[w].von === id) });
  for (const id of WEGLISTE) Object.assign(WEGE[id], { id, element: ZAUBER[WEGE[id].von].element, wandel: Object.keys(WANDEL).filter(v => WANDEL[v].weg === id) });
  for (const id in WANDEL) { const g = WEGE[WANDEL[id].weg]; Object.assign(WANDEL[id], { id, von: g.von, element: g.element, werte: g.werte }); }
  for (const id of LINSENLISTE) LINSEN[id].id = id;
  const FORMEN = Object.assign({}, ZAUBER, WEGE, WANDEL);
  const grundzauber = form => FORMEN[form].von || form;

  // Bis zu diesem Rang geht eine Gestalt. weg: ob der Zauber sich schon entwickelt hat
  const grenze = weg => weg ? HOECHSTRANG : SCHWELLE.weg;
  // Passt die Linse noch zu denen, die schon in einem Zauber stecken?
  const passt = (linse, drin) => drin.length < LINSENPLAETZE && !drin.includes(linse) && !drin.includes(LINSEN[linse].gegen);

  // Werte einer Gestalt, wie sie wirklich trifft. W: Werte der Zauberin, linsen: was in dem Zauber steckt
  function werte(form, rang, W, linsen) {
    const g = FORMEN[form], w = g.werte(rang);
    w.form = form; w.art = WANDEL[form] ? g.weg : form;   // art: wie er gewirkt wird, siehe wirken.js
    w.schaden *= 1 + W.schaden;
    w.takt /= 1 + W.zaubertempo;
    w.radius *= 1 + W.weite;
    w.anzahl += W.geschosse;
    for (const l of linsen || []) LINSEN[l].aendern(w, rang, W);
    for (const k of ['dauer', 'starr', 'langsam', 'weihe', 'brand']) if (w[k]) w[k] *= 1 + W.dauer;
    if (WANDEL[form]) g.aendern(w, 1 + W.dauer);
    return w;
  }

  G.Zauber = { ELEMENTE, ZAUBER, LISTE, WEGE, WEGLISTE, WANDEL, LINSEN, LINSENLISTE, FORMEN, HOECHSTRANG, PLAETZE, LINSENPLAETZE, SCHWELLE, grenze, grundzauber, passt, faerben, werte };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
