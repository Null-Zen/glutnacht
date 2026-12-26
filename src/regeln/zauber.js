// Zauber: sechs Elemente, jedes mit genau einem Grundzauber und einer eigenen Art zu wirken.
// Ein Zauber hat immer genau eine Gestalt: Grundzauber → Weg → Verwandlung. Jede ersetzt die vorige.
// Ränge machen ihn stärker, Linsen ändern, wie er wirkt.
(function (G) {
  'use strict';
  const HOECHSTRANG = 8;
  const PLAETZE = 4;          // so viele Zauber können in einer Nacht wach sein
  const LINSENPLAETZE = 2;    // so viele Linsen fasst ein Zauber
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
  // Rang 1 hat die Werte in grund, jeder weitere legt seine Zeile dazu
  const wachsen = (grund, ...raenge) => r => {
    const w = Object.assign({}, grund);
    for (let i = 0; i < r - 1; i++) for (const k in raenge[i]) w[k] += raenge[i][k];
    return w;
  };

  // Alle Gestalten teilen sich dieselben Werte, damit Talente und Linsen überall gleich gelten:
  //   schaden, takt: Sekunden bis zum nächsten Einsatz, anzahl: wie viele je Einsatz, radius: Umkreis oder Breite, dauer: Sekunden
  // Wirkungen auf Getroffene:
  //   brand: Anteil des Schadens, der nachbrennt, starr und langsam: Sekunden, weihe: Sekunden, stoss: wie weit zurück,
  //   sprung: Chance auf einen Funkenüberschlag
  // zeilen(w) beschreibt sie für die Oberfläche
  // WIRKUNG: was ein Element dazugibt, das ein Zauber von sich aus nicht hat. Farblinsen und Regenbogen nutzen dieselben Werte
  const WIRKUNG = { feuer: ['brand', 0.45], eis: ['langsam', 2], blitz: ['sprung', 0.33], wasser: ['weihe', 2] };
  const faerben = (w, element, d) => { const [k, n] = WIRKUNG[element]; w[k] = (w[k] || 0) + n * (k === 'sprung' ? 1 : d || 1); return w; };
  const ZAUBER = {
    feuerball: {
      name: 'Feuerball', element: 'feuer',
      text: 'Fliegt ins dichteste Gedränge und explodiert dort.',
      werte: wachsen({ schaden: 17, takt: 1.65, anzahl: 1, radius: 60, brand: 0.35 },
        { schaden: 9 }, { radius: 12 }, { anzahl: 1 }, { schaden: 14 }, { takt: -0.3 }, { radius: 12, schaden: 6 }, { anzahl: 1 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Feuerbälle', w.anzahl], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    frostwelle: {
      name: 'Frostwelle', element: 'eis',
      text: 'Eine Welle aus Kälte läuft von dir aus und lässt alles in der Nähe erstarren.',
      werte: wachsen({ schaden: 19, takt: 2.5, anzahl: 1, radius: 116, starr: 0.6, langsam: 1.6 },
        { radius: 16 }, { schaden: 16 }, { takt: -0.4 }, { starr: 0.3, schaden: 12 }, { anzahl: 1 }, { radius: 20 }, { schaden: 30 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wellen', w.anzahl], ['Umkreis', f0(w.radius)], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    kettenblitz: {
      name: 'Kettenblitz', element: 'blitz',
      text: 'Schlägt in einen Gegner ein und springt von ihm auf andere über.',
      werte: wachsen({ schaden: 13, takt: 1, anzahl: 1, radius: 120, spruenge: 2, starr: 0.2 },
        { spruenge: 1 }, { schaden: 9 }, { takt: -0.15 }, { anzahl: 1 }, { schaden: 12 }, { spruenge: 2 }, { anzahl: 1 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Blitze', w.anzahl], ['Sprünge', w.spruenge], ['Alle', s(w.takt)]]
    },
    weihwasser: {
      name: 'Weihwasser', element: 'wasser',
      text: 'Fläschchen zerbrechen dort, wo Gegner dicht stehen. Wer hineinläuft, verätzt sich und ist geweiht: Er schlägt schwächer zu.',
      werte: wachsen({ schaden: 7, takt: 2.1, anzahl: 1, radius: 54, dauer: 3, weihe: 1.5 },
        { anzahl: 1 }, { schaden: 4 }, { radius: 9 }, { dauer: 0.8, schaden: 2 }, { anzahl: 1 }, { schaden: 7 }, { radius: 9, schaden: 4 }),
      zeilen: w => [['Schaden je 0,4 s', f0(w.schaden)], ['Fläschchen', w.anzahl], ['Umkreis', f0(w.radius)], ['Bleibt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    lichtstrahl: {
      name: 'Lichtstrahl', element: 'licht',
      text: 'Ein Strahl wie Morgenlicht durch ein Kirchenfenster. Er schwenkt den Gegnern nach.',
      werte: wachsen({ schaden: 7, takt: 2.1, anzahl: 1, radius: 12, dauer: 1.05 },
        { schaden: 3 }, { dauer: 0.3 }, { radius: 3, schaden: 1 }, { schaden: 4 }, { anzahl: 1 }, { takt: -0.3 }, { schaden: 6 }),
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Strahlen', w.anzahl], ['Breite', f0(w.radius * 2)], ['Leuchtet', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    geisterklinge: {
      name: 'Geisterklinge', element: 'klinge',
      text: 'Ein beschworenes Schwert schlägt im weiten Bogen zu und stößt Gegner zurück.',
      werte: wachsen({ schaden: 30, takt: 0.95, anzahl: 1, radius: 104, stoss: 22 },
        { schaden: 18 }, { radius: 12 }, { takt: -0.13 }, { anzahl: 1 }, { schaden: 24 }, { radius: 14, stoss: 6 }, { schaden: 34 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Hiebe', w.anzahl], ['Reichweite', f0(w.radius)], ['Alle', s(w.takt)]]
    }
  };

  // Im Spiel heißen Wege „Evolution“ und Verwandlungen „Vollendung“.
  // Wege: Jeder Grundzauber kann sich in der Nacht auf einem von zweien entwickeln
  const WEGE = {
    sternenfall: {
      name: 'Sternenfall', von: 'feuerball',
      text: 'Glühende Sterne regnen überall herab, wo Gegner sind.',
      werte: wachsen({ schaden: 24, takt: 1.35, anzahl: 3, radius: 54, brand: 0.3 },
        { anzahl: 1 }, { schaden: 12 }, { radius: 8 }, { anzahl: 2 }, { schaden: 16 }, { takt: -0.25 }, { anzahl: 2, schaden: 8 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sterne', w.anzahl], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    feuerwalze: {
      name: 'Feuerwalze', von: 'feuerball',
      text: 'Rollt durch alles hindurch und lässt den Boden hinter sich brennen.',
      werte: wachsen({ schaden: 15, takt: 3, anzahl: 1, radius: 42, dauer: 3, brand: 0.3 },
        { schaden: 8 }, { radius: 7 }, { takt: -0.5 }, { schaden: 11 }, { anzahl: 1 }, { dauer: 0.8, radius: 6 }, { schaden: 16 }),
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Walzen', w.anzahl], ['Größe', f0(w.radius)], ['Rollt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    scherbenfrost: {
      name: 'Scherbenfrost', von: 'frostwelle',
      text: 'Wer erstarrt stirbt, zerspringt. Die Scherben treffen seine Nachbarn.',
      werte: wachsen({ schaden: 24, takt: 2.3, anzahl: 1, radius: 124, starr: 0.8, langsam: 1.8, scherben: 4 },
        { scherben: 1 }, { schaden: 16 }, { radius: 16 }, { takt: -0.4 }, { scherben: 2 }, { schaden: 22 }, { anzahl: 1 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wellen', w.anzahl], ['Scherben', w.scherben], ['Umkreis', f0(w.radius)], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    eispanzer: {
      name: 'Eispanzer', von: 'frostwelle',
      text: 'Fängt einen Treffer ab und zerspringt in einer Frostwelle. Solange er hält, friert und leidet, wer dir nahe kommt.',
      werte: wachsen({ schaden: 70, takt: 5, anzahl: 1, radius: 134, starr: 1.1, langsam: 2 },
        { schaden: 28 }, { takt: -0.6 }, { radius: 18 }, { schaden: 38 }, { anzahl: 1 }, { takt: -0.7 }, { schaden: 50, radius: 16 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schichten', w.anzahl], ['Umkreis', f0(w.radius)], ['Erstarrt', s(w.starr)], ['Erneuert in', s(w.takt)]]
    },
    donnerkeil: {
      name: 'Donnerkeil', von: 'kettenblitz',
      text: 'Ein einziger gewaltiger Schlag auf den stärksten Gegner in Sicht.',
      werte: wachsen({ schaden: 105, takt: 1.7, anzahl: 1, radius: 70, starr: 0.6 },
        { schaden: 55 }, { radius: 12 }, { takt: -0.25 }, { schaden: 75 }, { anzahl: 1 }, { radius: 12, starr: 0.2 }, { schaden: 110 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schläge', w.anzahl], ['Umkreis', f0(w.radius)], ['Betäubt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    gewitterwolke: {
      name: 'Gewitterwolke', von: 'kettenblitz',
      text: 'Eine Wolke zieht den Gegnern nach und lässt Blitze regnen.',
      werte: wachsen({ schaden: 19, takt: 4.4, anzahl: 1, radius: 125, dauer: 4.4, ziele: 3, starr: 0.35 },
        { schaden: 9 }, { ziele: 1 }, { radius: 16 }, { schaden: 13 }, { dauer: 1 }, { anzahl: 1 }, { schaden: 18 }),
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Wolken', w.anzahl], ['Ziele', w.ziele], ['Umkreis', f0(w.radius)], ['Bleibt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    gnadenquell: {
      name: 'Gnadenquell', von: 'weihwasser',
      text: 'Unter dir entspringt eine Quelle. Sie verätzt Gegner und heilt dich, solange du darin stehst.',
      werte: wachsen({ schaden: 14, takt: 5.5, anzahl: 1, radius: 94, dauer: 5, weihe: 1.5, heilung: 1.5 },
        { schaden: 6 }, { heilung: 0.7 }, { radius: 12 }, { schaden: 9 }, { dauer: 1.5 }, { anzahl: 1 }, { schaden: 13, heilung: 0.8 }),
      zeilen: w => [['Schaden je 0,4 s', f0(w.schaden)], ['Quellen', w.anzahl], ['Heilt je s', f1(w.heilung)], ['Umkreis', f0(w.radius)], ['Bleibt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    flutwelle: {
      name: 'Flutwelle', von: 'weihwasser',
      text: 'Eine breite Woge rollt los und schwemmt Gegner vor sich her.',
      werte: wachsen({ schaden: 38, takt: 2.8, anzahl: 1, radius: 90, dauer: 1.3, weihe: 2 },
        { schaden: 20 }, { radius: 14 }, { takt: -0.4 }, { schaden: 28 }, { anzahl: 1 }, { dauer: 0.35, radius: 10 }, { schaden: 38 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wellen', w.anzahl], ['Breite', f0(w.radius * 2)], ['Rollt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    sonnenrad: {
      name: 'Sonnenrad', von: 'lichtstrahl',
      text: 'Strahlen drehen sich um dich wie die Speichen eines runden Fensters.',
      werte: wachsen({ schaden: 13, takt: 5, anzahl: 3, radius: 180, dauer: 3.4 },
        { schaden: 5 }, { radius: 18 }, { anzahl: 1 }, { schaden: 7 }, { dauer: 0.8 }, { anzahl: 1 }, { schaden: 10 }),
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Strahlen', w.anzahl], ['Umkreis', f0(w.radius)], ['Dreht sich', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    prisma: {
      name: 'Prisma', von: 'lichtstrahl',
      text: 'Am ersten Gegner bricht sich der Strahl und fächert in Farben weiter.',
      werte: wachsen({ schaden: 15, takt: 1.95, anzahl: 3, radius: 11, dauer: 1.2 },
        { anzahl: 1 }, { schaden: 5 }, { dauer: 0.25 }, { schaden: 7 }, { anzahl: 1 }, { takt: -0.3 }, { schaden: 10, radius: 3 }),
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Farben', w.anzahl], ['Breite', f0(w.radius * 2)], ['Leuchtet', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    klingenkranz: {
      name: 'Klingenkranz', von: 'geisterklinge',
      text: 'Schwerter kreisen um dich und schlagen jeden zurück, der herankommt.',
      werte: wachsen({ schaden: 28, takt: 5.4, anzahl: 3, radius: 88, dauer: 4.4, stoss: 12 },
        { anzahl: 1 }, { schaden: 11 }, { dauer: 0.8 }, { schaden: 14 }, { anzahl: 1 }, { radius: 14 }, { schaden: 14 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schwerter', w.anzahl], ['Kreis', f0(w.radius)], ['Kreist', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    mondsichel: {
      name: 'Mondsichel', von: 'geisterklinge',
      text: 'Eine Sichel wirbelt hinaus und kehrt zurück. Sie trifft auf beiden Wegen.',
      werte: wachsen({ schaden: 40, takt: 1.5, anzahl: 1, radius: 32, stoss: 10 },
        { schaden: 18 }, { anzahl: 1 }, { radius: 5 }, { schaden: 19 }, { takt: -0.3 }, { anzahl: 1 }, { schaden: 26 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sicheln', w.anzahl], ['Größe', f0(w.radius)], ['Alle', s(w.takt)]]
    }
  };

  // Verwandlungen: weg und linse müssen beide da sein. aendern(w, d) macht aus den fertigen Werten des Wegs die der Verwandlung.
  // d: Faktor der Wirkungsdauer, für Zeiten, die erst hier dazukommen. Jede bringt etwas Neues mit und hat höchstens einen
  // Faktor auf ihre Kraft. Ist eine zu stark oder zu schwach, wird nur an dem gedreht
  const WANDEL = {
    sonnensturz: {
      name: 'Sonnensturz', weg: 'sternenfall', linse: 'sammellinse',
      text: 'Statt vieler Sterne stürzt eine ganze Sonne ins Gedränge. Ihr Krater brennt lange weiter.',
      aendern(w, d) { w.schaden *= w.anzahl * 0.57; w.anzahl = 1; w.radius *= 2.15; w.krater = 3 * d; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Krater brennt', s(w.krater)], ['Alle', s(w.takt)]]
    },
    feuersturm: {
      name: 'Feuersturm', weg: 'feuerwalze', linse: 'sturmlinse',
      text: 'Die Walze richtet sich auf: Ein Wirbel aus Feuer jagt Gegner und saugt sie ein.',
      aendern(w) { w.radius *= 1.5; w.sog = 95; },
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Wirbel', w.anzahl], ['Größe', f0(w.radius)], ['Tobt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    frostbluete: {
      name: 'Frostblüte', weg: 'scherbenfrost', linse: 'streulinse',
      text: 'Auch wer nur ausgekühlt ist, zerspringt. Jede Scherbe lässt weitere erstarren.',
      aendern(w) { w.schaden *= 1.1; w.bluete = true; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wellen', w.anzahl], ['Scherben', w.scherben], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    spiegelsaal: {
      name: 'Spiegelsaal', weg: 'eispanzer', linse: 'zwillingslinse',
      text: 'Eine Schicht mehr. Zerspringt eine, fliegen ihre Scherben weit hinaus.',
      aendern(w) { w.anzahl += 1; w.schaden *= 1.25; w.scherben = 14; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schichten', w.anzahl], ['Scherben', w.scherben], ['Umkreis', f0(w.radius)], ['Erneuert in', s(w.takt)]]
    },
    himmelsfeuer: {
      name: 'Himmelsfeuer', weg: 'donnerkeil', linse: 'glutlinse',
      text: 'Wo der Keil einschlägt, brennt die Erde.',
      aendern(w, d) { w.radius *= 1.25; w.krater = 2.6 * d; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schläge', w.anzahl], ['Umkreis', f0(w.radius)], ['Krater brennt', s(w.krater)], ['Alle', s(w.takt)]]
    },
    polarlicht: {
      name: 'Polarlicht', weg: 'gewitterwolke', linse: 'frostlinse',
      text: 'Farbige Bänder wogen um dich und treffen alles in weitem Umkreis.',
      aendern(w) { w.radius *= 1.75; w.schaden *= 0.13 * w.ziele * w.anzahl; w.anzahl = 1; },
      zeilen: w => [['Schaden je 0,5 s', f0(w.schaden)], ['Umkreis', f0(w.radius)], ['Leuchtet', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    gral: {
      name: 'Heiliger Gral', weg: 'gnadenquell', linse: 'sammellinse',
      text: 'Die Quelle geht mit dir, wohin du auch läufst.',
      // Sie versiegt nie. Was sonst Dauer, Pause und Zwillingslinse ausmachen, steckt darum in ihrer Kraft
      aendern(w) { const k = 1.45 * w.dauer / w.takt * (w.zwilling ? 4 / 3 : 1); w.schaden *= k * w.anzahl; w.heilung *= k; w.anzahl = 1; w.radius *= 1.3; w.dauer = w.takt; w.mit = true; },
      zeilen: w => [['Schaden je 0,4 s', f0(w.schaden)], ['Heilt je s', f1(w.heilung)], ['Umkreis', f0(w.radius)]]
    },
    gletscher: {
      name: 'Gletscher', weg: 'flutwelle', linse: 'frostlinse',
      text: 'Die Woge gefriert im Lauf. Wen sie erfasst, der erstarrt, und hinter ihr bleibt Eis.',
      aendern(w, d) { w.starr = 1.2 * d; w.schaden *= 1.25; w.eis = 2.4 * d; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wellen', w.anzahl], ['Breite', f0(w.radius * 2)], ['Erstarrt', s(w.starr)], ['Eis bleibt', s(w.eis)], ['Alle', s(w.takt)]]
    },
    mittagssonne: {
      name: 'Mittagssonne', weg: 'sonnenrad', linse: 'glutlinse',
      text: 'Zwischen den Strahlen flirrt die Luft: Im ganzen Rad versengt es jeden.',
      aendern(w) { w.scheibe = 0.9; },
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Strahlen', w.anzahl], ['Umkreis', f0(w.radius)], ['Dreht sich', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    regenbogen: {
      name: 'Regenbogen', weg: 'prisma', linse: 'streulinse',
      text: 'Jede Farbe wirkt anders: Rot brennt, Blau bremst, Violett springt über, Grün weiht.',
      aendern(w) { w.anzahl += 2; w.bunt = true; },
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Farben', w.anzahl], ['Breite', f0(w.radius * 2)], ['Leuchtet', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    klingensturm: {
      name: 'Klingensturm', weg: 'klingenkranz', linse: 'sturmlinse',
      text: 'Die Schwerter rasen im weiten Kreis und schießen zum Schluss nach allen Seiten davon.',
      aendern(w) { w.radius *= 1.15; w.schnell = 1.5; w.ausfall = 4; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schwerter', w.anzahl], ['Zum Schluss', f0(w.schaden * w.ausfall)], ['Kreis', f0(w.radius)], ['Kreist', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    doppelmond: {
      name: 'Doppelmond', weg: 'mondsichel', linse: 'zwillingslinse',
      text: 'Riesige Monde ziehen in immer weiteren Bahnen um dich.',
      aendern(w, d) { w.anzahl += 1; w.radius *= 1.5; w.dauer = 2.6 * d; w.takt *= 1.5; },
      zeilen: w => [['Schaden', f0(w.schaden)], ['Monde', w.anzahl], ['Größe', f0(w.radius)], ['Alle', s(w.takt)]]
    }
  };

  // Linsen: Farblinsen geben ein zweites Element dazu und passen darum nie in Zauber ihres eigenen.
  // Formlinsen gelten für alle. Bündeln und Fächern schließen sich aus
  const LINSEN = {
    glutlinse: { name: 'Glutlinse', element: 'feuer', text: 'Getroffene brennen nach.', aendern(w) { faerben(w, 'feuer'); } },
    frostlinse: { name: 'Frostlinse', element: 'eis', text: 'Getroffene werden langsam.', aendern(w) { faerben(w, 'eis'); } },
    sturmlinse: { name: 'Sturmlinse', element: 'blitz', text: 'Jeder dritte Treffer springt auf einen zweiten Gegner über.', aendern(w) { faerben(w, 'blitz'); } },
    sammellinse: {
      name: 'Sammellinse', gegen: 'streulinse', text: 'Bündelt: halb so viele, dafür viel stärker.',
      aendern(w) { const n = w.anzahl; w.anzahl = Math.ceil(n / 2); w.schaden *= 1.45 * n / w.anzahl; if (n === 1) w.radius *= 0.9; }
    },
    streulinse: {
      name: 'Streulinse', gegen: 'sammellinse', text: 'Fächert auf: mehr auf einmal, jedes etwas schwächer.',
      aendern(w) { const n = w.anzahl; w.anzahl = n + Math.max(1, Math.round(n / 2)); w.schaden *= n === 1 ? 0.68 : 0.88; }
    },
    zwillingslinse: { name: 'Zwillingslinse', text: 'Jeder dritte Einsatz wirkt gleich noch einmal.', aendern(w) { w.zwilling = true; } }
  };

  const LISTE = Object.keys(ZAUBER), WEGLISTE = Object.keys(WEGE), LINSENLISTE = Object.keys(LINSEN);
  for (const id of LISTE) Object.assign(ZAUBER[id], { id, wege: WEGLISTE.filter(w => WEGE[w].von === id) });
  for (const id of WEGLISTE) Object.assign(WEGE[id], { id, element: ZAUBER[WEGE[id].von].element, wandel: Object.keys(WANDEL).find(v => WANDEL[v].weg === id) });
  for (const id in WANDEL) { const g = WEGE[WANDEL[id].weg]; Object.assign(WANDEL[id], { id, von: g.von, element: g.element, werte: g.werte }); }
  for (const id of LINSENLISTE) LINSEN[id].id = id;
  const FORMEN = Object.assign({}, ZAUBER, WEGE, WANDEL);
  const grundzauber = form => FORMEN[form].von || form;

  // Passt die Linse in diesen Grundzauber, in dem schon andere stecken?
  const passt = (linse, id, drin) => drin.length < LINSENPLAETZE && LINSEN[linse].element !== ZAUBER[id].element && !drin.includes(linse) && !drin.includes(LINSEN[linse].gegen);

  // Werte einer Gestalt, wie sie wirklich trifft. W: Werte der Zauberin, linsen: was in dem Zauber steckt
  function werte(form, rang, W, linsen) {
    const g = FORMEN[form], w = g.werte(rang);
    w.form = form; w.art = WANDEL[form] ? g.weg : form;   // art: wie er gewirkt wird, siehe wirken.js
    w.schaden *= 1 + W.schaden;
    w.takt /= 1 + W.zaubertempo;
    w.radius *= 1 + W.weite;
    w.anzahl += W.geschosse;
    for (const l of linsen || []) LINSEN[l].aendern(w);
    for (const k of ['dauer', 'starr', 'langsam', 'weihe', 'brand']) if (w[k]) w[k] *= 1 + W.dauer;
    if (WANDEL[form]) g.aendern(w, 1 + W.dauer);
    return w;
  }

  G.Zauber = { ELEMENTE, ZAUBER, LISTE, WEGE, WEGLISTE, WANDEL, LINSEN, LINSENLISTE, FORMEN, HOECHSTRANG, PLAETZE, LINSENPLAETZE, grundzauber, passt, faerben, werte };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
