// Zauber: zwölf, je zwei aus einem Element, und zu jedem zwei Evolutionen. Hier steht, was sie sind und können.
// Was sie im Feld tun, steht in wirken.js. Linsen haben ihre eigene Mechanik in linsen.js.
(function (G) {
  'use strict';
  // Ein Zauber geht von Stufe 1 bis 8. Danach hilft ihm nur noch eine Evolution, sie ist sofort fertig und hat keine Stufen (vom Nutzer). Im Code heißt die Stufe rang.
  // Entwickelt zählt er dort als HOECHSTRANG, zwei mehr als reif: So wachsen auch die Linsen, die sich nach der Stufe richten
  const REIF = 8, HOECHSTRANG = 10;
  const PLAETZE = { anfang: 4, hoechst: 6 };       // so viele Zauber können in einer Nacht wach sein. Wie viele es höchstens werden, hängt vom Level ab, siehe Karten.plaetze
  const ELEMENTE = {
    feuer: { name: 'Feuer', merkmal: 'Getroffene brennen nach. Stirbt ein Brennender, springt der Rest auf Nachbarn über.' },
    eis: { name: 'Eis', merkmal: 'Schützt dich: Erstarrte Gegner können dich nicht verletzen. Danach sind sie langsam.', schutz: 'Eis schützt: Erstarrte Gegner können dich nicht verletzen.' },   // tauscht Kraft gegen Schutz
    blitz: { name: 'Blitz', merkmal: 'Trifft sofort und betäubt kurz.' },
    wasser: { name: 'Wasser', merkmal: 'Schwemmt Gegner fort oder weiht sie. Geweihte schlagen schwächer zu.' },
    licht: { name: 'Licht', merkmal: 'Kommt und geht in festem Takt.' },
    klinge: { name: 'Klinge', merkmal: 'Stößt Gegner zurück.' }
  };
  // Wie ein Zauber seinen Ort findet. Höchstens ein Drittel sucht sich Gegner, und nur mit kleineren Wirkungen.
  // Große springen nie hin und her: Sie folgen festen Bahnen oder bleiben rund um die Zauberin
  const ARTEN = {
    sucht: { name: 'Sucht Gegner', text: 'Findet seine Ziele selbst.' },
    bahn: { name: 'Feste Bahn', text: 'Geht immer denselben Weg, egal wo Gegner stehen.' },
    rund: { name: 'Rund um dich', text: 'Wirkt um dich herum und geht mit dir.' }
  };

  const f0 = x => String(Math.round(x)), f1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
  const s = x => (x < 2 ? String(Math.round(x * 100) / 100).replace('.', ',') : f1(x)) + ' s';
  // Beginnt auf Stufe 1 mit den Werten in grund, jede weitere legt ihre Zeile dazu. Ein Muster zieht sich durch alle: Auf 2 werden sie stärker, auf 3 größer oder bekommen
  // eine Eigenart, auf 4 kommt einer dazu, 5 rundet das ab. 6 bringt nur Schaden, 7 etwas Spürbares, 8 macht reif, zurückhaltend im Bild, denn prächtig werden erst die Evolutionen
  const zauber = (grund, ...raenge) => r => {
    const w = Object.assign({}, grund);
    raenge.slice(0, Math.max(0, r - 1)).forEach(z => { for (const k in z) w[k] += z[k]; });
    return w;
  };
  const evolution = w => () => Object.assign({}, w);
  // Trefferabstand in Schritten: Wer eine Fläche berührt, wird sofort getroffen. Danach ist er für diesen einen Einsatz so lange sicher, jeder Gegner für
  // sich, auch wenn er kurz hinausläuft. Wolken blitzen statt dessen im Takt, und was fliegt, trifft jeden einmal. je: so steht es auf der Karte
  const SPERRE = { walze: 11, wirbel: 10, feld: 15, wall: 14, polar: 10, becken: 14, zeiger: 5, rad: 7, scheibe: 15, muster: 11, kranz: 7, mond: 10 };
  const je = art => 'Schaden je ' + f1(SPERRE[art] / 30) + ' s';
  // Umlauf von Sonnenuhr und Prisma: Jeder Schlag rückt eine Stunde weiter, takt: ganze Spielschritte je Stunde (30 sind eine Sekunde). Das Leuchtfeuer schlägt alle zwei Stunden, springt aber weiter.
  // Alle drei teilen sich einen Zeitplan: 30, 27 und 21 Schritte je Stunde, also 12 Sekunden je Runde, ab Stufe 2 10,8 und als Evolution 8,4
  // SALVE: so viele Sonnen je Sekunde schießt die Sonnenuhr hinaus, ihre Dauer ist die Länge der Salve
  const SALVE = 10;
  const jeStunde = (schritte, stunden) => schritte * stunden / 30, runde = w => ['Eine Runde', s(w.takt * 12)];

  // Alle teilen sich dieselben Werte, damit Talente und Linsen überall gleich gelten:
  //   schaden, takt: Sekunden bis zum nächsten Einsatz, anzahl: wie viele je Einsatz, radius: Umkreis oder Breite, dauer: Sekunden
  // Wirkungen auf Getroffene:
  //   brand: Anteil des Schadens, der nachbrennt, starr und langsam: Sekunden, weihe: Sekunden, stoss: wie weit zurück,
  //   sprung: jeder wievielte Treffer als Funke auf den nächsten Nachbarn überspringt, frost: So lange er erstarrt ist, kann sein Eis bersten, scherben: wie weit die Scherben des Scherbenfrosts fliegen
  // zeilen(w) beschreibt sie für die Oberfläche
  const FARBWIRKUNG = { feuer: ['brand', 0.45], eis: ['langsam', 2], blitz: ['sprung', 3], wasser: ['weihe', 2] };   // was eine Farbe des Prismas dazugibt
  const faerben = (w, element, d) => { const [k, n] = FARBWIRKUNG[element]; w[k] = (w[k] || 0) + n * (k === 'sprung' ? 1 : d || 1); return w; };
  // neu(v, w): Was eine neue Stufe am Bild des Zaubers ändert, in einem Satz je Schwelle (vom Nutzer). v, w: Werte vorher und nachher, so stimmt es auch für zwei Stufen auf einmal und mit Talenten
  const zahlwort = n => ['null', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'][n] || String(n), mehr = (v, w, k, satz) => w[k] > v[k] && satz(zahlwort(w[k]));
  const ZAUBER = {
    // ---------- Suchen sich Gegner ----------
    feuerball: {
      name: 'Feuerball', element: 'feuer', art: 'sucht', text: 'Fliegt geradewegs auf den nächsten Gegner zu und explodiert dort.',
      werte: zauber({ schaden: 28, takt: 2.2, anzahl: 1, radius: 72, brand: 0.35 }, { schaden: 12, takt: -0.2 }, { schaden: 7, radius: 12, takt: -0.2 }, { anzahl: 1 }, { schaden: 30, radius: 8 }, { schaden: 32 }, { takt: -0.3 }, { schaden: 42, brand: 0.15 }),
      neu: (v, w) => [mehr(v, w, 'anzahl', n => `Jetzt fliegen ${n} Feuerbälle.`)],
      zeilen: w => [['Schaden', f0(w.schaden)], ['Feuerbälle', w.anzahl], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    kettenblitz: {
      name: 'Kettenblitz', element: 'blitz', art: 'sucht', text: 'Schlägt in den nächsten Gegner ein. Ab Stufe 2 springt er von ihm auf andere über.',
      werte: zauber({ schaden: 20, takt: 1.35, anzahl: 1, radius: 100, spruenge: 0, starr: 0.2 }, { spruenge: 2, takt: -0.1 }, { schaden: 25, spruenge: 4, takt: -0.15 }, { anzahl: 1, schaden: 10 }, { schaden: 35, spruenge: 4 }, { schaden: 30 }, { spruenge: 2 }, { schaden: 35, starr: 0.2 }),
      neu: (v, w) => [!v.spruenge && w.spruenge && 'Der Blitz springt jetzt auf andere über.', mehr(v, w, 'anzahl', n => `Jetzt schlagen ${n} Blitze ein.`)],
      zeilen: w => [['Schaden', f0(w.schaden)], ['Blitze', w.anzahl], ['Trifft je Blitz', w.spruenge + 1], ['Alle', s(w.takt)]]
    },
    weihwasser: {
      name: 'Weihwasser', element: 'wasser', art: 'bahn', text: 'Fläschchen zerbrechen in einer Spirale wie bei einer Muschel, erst weit draußen, dann immer näher. Wer hineinläuft, verätzt sich.',
      werte: zauber({ schaden: 22, takt: 1.4, anzahl: 1, radius: 80, dauer: 2.6, weihe: 1.5, kreis: 200 }, { takt: -0.2 }, { radius: 20, takt: -0.1 }, { anzahl: 1 }, { anzahl: 1 }, { schaden: 4 }, { radius: 10 }, { anzahl: 1 }),
      neu: (v, w) => [mehr(v, w, 'anzahl', () => 'Jetzt fallen mehr Fläschchen, und die Spirale wird dichter.')],
      zeilen: w => [[je('becken'), f0(w.schaden)], ['Fläschchen', w.anzahl], ['Umkreis', 'bis ' + f0(w.radius)], ['Bleibt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    geisterklinge: {
      name: 'Geisterklinge', element: 'klinge', art: 'bahn', text: 'Ein Schwert schlägt zu der Seite, zu der du schaust, ab Stufe 2 danach auch zur anderen. Ab Stufe 5 schließen die Hiebe den Kreis.',
      werte: zauber({ schaden: 54, takt: 1.3, anzahl: 1, radius: 106, bogen: 120, stoss: 18 }, { anzahl: 1, takt: -0.1 }, { radius: 26, bogen: 30 }, { schaden: 20, radius: 10, takt: -0.1 }, { schaden: 24, radius: 8, bogen: 30 }, { schaden: 36 }, { radius: 6, stoss: 10 }, { schaden: 40, takt: -0.2 }),
      neu: (v, w) => [mehr(v, w, 'anzahl', n => n === 'zwei' ? 'Jetzt schlägst du auch zur anderen Seite.' : `Jetzt schlägst du nach ${n} Seiten.`), v.bogen < 180 && w.bogen >= 180 && w.anzahl > 1 && 'Die Hiebe treffen jetzt rundum.'],
      zeilen: w => [['Schaden', f0(w.schaden)], ['Klingen', w.anzahl], ['Reichweite', f0(w.radius)], ['Bogen je Klinge', f0(w.bogen) + '°'], ['Alle', s(w.takt)]]
    },
    // ---------- Folgen festen Bahnen ----------
    feuerwalze: {
      name: 'Feuerwalze', element: 'feuer', art: 'bahn', text: 'Rollt durch alles hindurch und lässt den Boden brennen. Jede rollt ein Stück weiter im Uhrzeigersinn als die letzte.',
      werte: zauber({ schaden: 16, takt: 3.2, anzahl: 1, radius: 40, dauer: 2.4, brand: 0.3 }, { schaden: 6, takt: -0.3 }, { radius: 6, dauer: 0.4, takt: -0.3 }, { anzahl: 1 }, { schaden: 9, radius: 4 }, { schaden: 12 }, { dauer: 0.5, takt: -0.2 }, { anzahl: 1 }),
      neu: (v, w) => [mehr(v, w, 'anzahl', n => `Jetzt rollen ${n} Walzen.`)],
      zeilen: w => [[je('walze'), f0(w.schaden)], ['Walzen', w.anzahl], ['Größe', f0(w.radius)], ['Rollt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    flutwelle: {
      name: 'Flutwelle', element: 'wasser', art: 'bahn', text: 'Zwei breite Wogen schwemmen Gegner fort, im Wechsel zu den Seiten und nach oben und unten. Ab drei schließen sie sich zum Ring um dich.',
      werte: zauber({ schaden: 21, takt: 3.3, anzahl: 2, radius: 74, dauer: 1.1 }, { schaden: 17, takt: -0.3 }, { radius: 14, dauer: 0.2, takt: -0.1 }, { anzahl: 1 }, { schaden: 8, takt: -0.2 }, { schaden: 22 }, { dauer: 0.2, takt: -0.3 }, { schaden: 24 }),
      neu: (v, w) => [v.anzahl < 3 && w.anzahl > 2 ? 'Die Wogen schließen jetzt den Ring um dich.' : mehr(v, w, 'anzahl', n => `Jetzt rollen ${n} Wogen.`)],
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wogen', w.anzahl], ['Breite', f0(w.radius * 2)], ['Rollt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    sonnenuhr: {
      name: 'Sonnenuhr', element: 'licht', art: 'bahn', text: 'Schickt zu jeder Stunde kleine Sonnen hinaus, reihum wie ein Stundenzeiger.',
      werte: zauber({ schaden: 54, takt: jeStunde(30, 1), anzahl: 1, radius: 20, dauer: 0.1, durch: 0 }, { anzahl: 1, takt: -jeStunde(3, 1) }, { dauer: 0.1, durch: 1 }, { dauer: 0.2 }, { schaden: 6, dauer: 0.1, durch: 1 }, { schaden: 22 }, { radius: 4, durch: 1 }, { dauer: 0.2 }),
      neu: (v, w) => [mehr(v, w, 'anzahl', n => n === 'zwei' ? 'Jetzt fliegen auch Sonnen zur Gegenseite.' : `Jetzt fliegen Sonnen nach ${n} Seiten.`), !v.durch && w.durch && 'Die Sonnen durchschlagen jetzt Gegner.'],
      zeilen: w => [['Schaden', f0(w.schaden)], ['Salven', w.anzahl], ['Sonnen je Salve', f1(w.dauer * SALVE)], ['Größe', f0(w.radius)], ['Durchschlägt', w.durch], runde(w)]
    },
    mondsichel: {
      name: 'Mondsichel', element: 'klinge', art: 'bahn', text: 'Sicheln wirbeln hinaus und kehren zurück. Sie treffen auf beiden Wegen.',
      werte: zauber({ schaden: 48, takt: 1.9, anzahl: 1, radius: 48, stoss: 20, fern: 190 }, { schaden: 8, radius: 8 }, { anzahl: 1 }, { schaden: 15, takt: -0.2, fern: 24 }, { schaden: 18, takt: -0.2 }, { schaden: 36 }, { fern: 23 }, { schaden: 30, takt: -0.2 }),
      neu: (v, w) => [mehr(v, w, 'anzahl', n => `Jetzt fliegen ${n} Sicheln.`)],
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sicheln', w.anzahl], ['Größe', f0(w.radius)], ['Fliegt weit', f0(w.fern)], ['Alle', s(w.takt)]]
    },
    // ---------- Bleiben rund um sie ----------
    frostwelle: {
      name: 'Frostwelle', element: 'eis', art: 'rund', text: 'Eine Welle aus Kälte läuft von dir aus. Alles in der Nähe erstarrt, und Dornen zerspringen.',
      werte: zauber({ schaden: 40, takt: 3.6, anzahl: 1, radius: 110, starr: 0.5, langsam: 1 }, { radius: 26, takt: -0.2 }, { schaden: 14, radius: 26, takt: -0.2 }, { anzahl: 1 }, { schaden: 10, radius: 10, takt: -0.2 }, { schaden: 28 }, { takt: -0.4 }, { schaden: 28 }),
      neu: (v, w) => [mehr(v, w, 'anzahl', n => `Jetzt laufen ${n} Wellen, immer im gleichen Abstand.`)],
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wellen', w.anzahl], ['Umkreis', f0(w.radius)], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    eispanzer: {
      name: 'Eispanzer', element: 'eis', art: 'rund', text: 'Fängt einen Treffer ab und zerspringt. Hält er, sprengt er im selben Takt Splitter nach allen Seiten.',
      werte: zauber({ schaden: 41, takt: 3, anzahl: 4, radius: 13, dauer: 0.75, schichten: 1, starr: 0.35, langsam: 1.6 }, { anzahl: 4, takt: -0.2 }, { anzahl: 4, takt: -0.2 }, { schichten: 1 }, { schaden: 14, anzahl: 2 }, { schaden: 28 }, { anzahl: 2, takt: -0.2 }, { schichten: 1, schaden: 25 }),
      neu: (v, w) => [mehr(v, w, 'schichten', n => `Jetzt schützen dich ${n} Schilde.`)],
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schilde', w.schichten], ['Splitter', w.anzahl], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    gewitterwolke: {
      name: 'Gewitterwolke', element: 'blitz', art: 'rund', text: 'Eine Wolke kreist um dich, mal nah, mal weit draußen. Ihre Blitze treffen, wer dir unter ihr am nächsten ist.',
      werte: zauber({ schaden: 14, takt: 4.4, anzahl: 1, radius: 125, dauer: 4.4, ziele: 2, starr: 0.25 }, { ziele: 2 }, { schaden: 7, ziele: 2 }, { anzahl: 1 }, { schaden: 6, ziele: 2, radius: 15 }, { schaden: 12 }, { ziele: 2 }, { schaden: 12, radius: 15 }),
      neu: (v, w) => [mehr(v, w, 'anzahl', n => `Jetzt kreisen ${n} Wolken um dich.`)],
      zeilen: w => [['Schaden je 0,3 s', f0(w.schaden)], ['Wolken', w.anzahl], ['Ziele', w.ziele], ['Umkreis', f0(w.radius)], ['Bleibt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    sonnenrad: {
      name: 'Sonnenrad', element: 'licht', art: 'rund', text: 'Strahlen leuchten auf, drehen sich um dich wie die Speichen eines runden Fensters und verblassen wieder.',
      werte: zauber({ schaden: 17, takt: 5, anzahl: 1, radius: 156, dauer: 3.2 }, { schaden: 2, anzahl: 1 }, { schaden: 7, radius: 26 }, { schaden: 2, anzahl: 1 }, { schaden: 7, anzahl: 1 }, { schaden: 15 }, { anzahl: 1 }, { radius: 14, schaden: 12 }),   // der fünfte Strahl erst auf Stufe 7 (vom Nutzer, 02.01.2027)
      neu: (v, w) => [mehr(v, w, 'anzahl', n => `Jetzt leuchten ${n} Strahlen.`)],
      zeilen: w => [[je('rad'), f0(w.schaden)], ['Strahlen', w.anzahl], ['Umkreis', f0(w.radius)], ['Dreht sich', s(w.dauer)], ['Alle', s(w.takt)]]
    }
  };

  // Evolutionen: Jede ersetzt ihren reifen Zauber durch etwas deutlich Größeres und Prächtigeres
  const EVOLUTIONEN = {
    // ---------- Feuer ----------
    sternenfall: {
      name: 'Sternenfall', von: 'feuerball', art: 'sucht', text: 'Glühende Sterne regnen auf den stärksten Gegner in deiner Nähe und im Kreis um ihn herum. Sie verwüsten die ganze Fläche.',
      werte: evolution({ schaden: 172, takt: 1.1, anzahl: 8, radius: 68, brand: 0.3 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sterne', w.anzahl], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    phoenixschwarm: {
      name: 'Phönixschwarm', von: 'feuerball', art: 'sucht', text: 'Aus jeder Explosion steigt ein Vogel aus Feuer auf und stürzt sich auf die nächsten Gegner.',
      werte: evolution({ schaden: 198, takt: 1.6, anzahl: 3, radius: 92, brand: 0.35, vogel: 1, opfer: 6 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Vögel', w.anzahl], ['Opfer je Vogel', w.opfer], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    feuersturm: {
      name: 'Feuersturm', von: 'feuerwalze', art: 'bahn', text: 'Ein Wirbel aus Feuer zieht in einer Spirale nach außen, wirft Glut nach beiden Seiten und lässt brennenden Boden zurück.',
      werte: evolution({ schaden: 78, takt: 2.8, anzahl: 3, radius: 74, dauer: 3.5, brand: 0.3 }),
      zeilen: w => [[je('wirbel'), f0(w.schaden)], ['Wirbel', w.anzahl], ['Größe', f0(w.radius)], ['Tobt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    flammenkreis: {
      name: 'Flammenkreis', von: 'feuerwalze', art: 'bahn', text: 'Die Walzen brennen einen Ring in den Boden. Er bleibt, wo du ihn legst, und wer dir folgt, muss hindurch.',
      werte: evolution({ schaden: 86, takt: 3.8, anzahl: 4, radius: 52, dauer: 3.8, brand: 0.3, kreis: 142 }),
      zeilen: w => [[je('walze'), f0(w.schaden)], ['Walzen', w.anzahl], ['Ring', f0(w.kreis)], ['Kreist', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    // ---------- Eis ----------
    scherbenfrost: {
      name: 'Scherbenfrost', von: 'frostwelle', art: 'rund', text: 'Eine Welle vereist, wer dir nahe ist. Aus dem Eis brechen Scherben und vereisen die Nächsten, Sprung um Sprung durch die Menge.',
      werte: evolution({ schaden: 365, takt: 3.2, anzahl: 3, radius: 205, starr: 1.5, langsam: 2, scherben: 90 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sprünge', w.anzahl], ['Umkreis', f0(w.radius)], ['Scherben fliegen', f0(w.scherben)], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    eisbruch: {
      name: 'Eisbruch', von: 'frostwelle', art: 'rund', text: 'Eine gewaltige Welle friert alles ein, und Dornen zerspringen. Gleich darauf bricht das Eis, überall zugleich.',
      werte: evolution({ schaden: 170, takt: 3, anzahl: 1, radius: 271, starr: 1, langsam: 1, frost: 1, bruch: 1 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Beim Bersten', f0(w.schaden * w.bruch)], ['Umkreis', f0(w.radius)], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    spiegelsaal: {
      name: 'Spiegelsaal', von: 'eispanzer', art: 'rund', text: 'Ein Kreis aus Spiegeln umgibt dich. An ihnen prallen Splitter ab und treffen noch einmal, und Dornen fliegen zurück.',
      werte: evolution({ schaden: 324, takt: 1.9, anzahl: 20, radius: 14, dauer: 1.15, schichten: 3, starr: 0.4, langsam: 1.6, spiegel: 1 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schilde', w.schichten], ['Splitter', w.anzahl], ['Erstarrt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    eisfestung: {
      name: 'Eisfestung', von: 'eispanzer', art: 'rund', text: 'Mit den Splittern schießt ringsum ein Wall aus dem Boden. Wer hindurch will, friert darin fest.',
      werte: evolution({ schaden: 108, takt: 2.6, anzahl: 16, radius: 13, dauer: 0.75, schichten: 3, starr: 0.8, langsam: 2, wall: 3, wallkreis: 150 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schilde', w.schichten], ['Splitter', w.anzahl], ['Wall steht', s(w.wall)], ['Alle', s(w.takt)]]
    },
    // ---------- Blitz ----------
    donnerkeil: {
      name: 'Donnerkeil', von: 'kettenblitz', art: 'sucht', text: 'Schwere Keile aus Glas fahren in die stärksten Gegner in Sicht, jeder in einen anderen. Die Nachbarn trifft es kaum.',
      werte: evolution({ schaden: 1250, takt: 1.4, anzahl: 3, radius: 66, starr: 0.8 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schläge', w.anzahl], ['Umkreis', f0(w.radius)], ['Betäubt', s(w.starr)], ['Alle', s(w.takt)]]
    },
    donnerschritt: {
      name: 'Donnerschritt', von: 'kettenblitz', art: 'bahn', text: 'Der Donner geht in Riesenschritten schräg übers Feld, Schlag auf Schlag, jedes Mal auf der anderen Diagonalen.',
      werte: evolution({ schaden: 206, takt: 1.8, anzahl: 4, radius: 86, schritte: 6, starr: 0.4 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Spuren', w.anzahl], ['Schläge je Spur', w.schritte], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    polarlicht: {
      name: 'Polarlicht', von: 'gewitterwolke', art: 'bahn', text: 'Ein breiter Vorhang aus Licht zieht über dich hinweg, reihum nach oben, rechts, unten und links. Wen er streift, den bremst er lange.',
      werte: evolution({ schaden: 96, takt: 3.8, anzahl: 1, radius: 280, dauer: 5, langsam: 2.6 }),
      zeilen: w => [[je('polar'), f0(w.schaden)], ['Vorhänge', w.anzahl], ['Breite', f0(w.radius * 2)], ['Bremst', s(w.langsam)], ['Zieht', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    sturmauge: {
      name: 'Auge des Sturms', von: 'gewitterwolke', art: 'rund', text: 'Um dich ist es still, ringsum tobt ein Kreis aus schwarzen Wolken. Wer hindurch will, wird vom Blitz getroffen.',
      werte: evolution({ schaden: 250, takt: 4.6, anzahl: 11, radius: 88, dauer: 4.6, kreis: 172, starr: 0.35 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Blitze je 0,3 s', w.anzahl], ['Breite', f0(w.radius * 2)], ['Tobt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    // ---------- Wasser ----------
    gral: {
      name: 'Heiliger Gral', von: 'weihwasser', art: 'rund', text: 'Eine Quelle geht mit dir, wohin du auch läufst. Sie heilt dich, und Welle um Welle verätzt Gegner.',
      werte: evolution({ schaden: 206, takt: 0.68, anzahl: 1, radius: 184, dauer: 1, weihe: 1.5, heilung: 2.2 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Heilt je s', f1(w.heilung)], ['Umkreis', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    geysire: {
      name: 'Geysire', von: 'weihwasser', art: 'bahn', text: 'Heilige Quellen schießen im Kreis um dich empor, erst nah, dann immer weiter draußen. Sie schleudern alle von dir fort.',
      werte: evolution({ schaden: 150, takt: 1.1, anzahl: 6, radius: 74, weihe: 2, stoss: 34, dauer: 2.4, kreis: 118 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Geysire', w.anzahl], ['Umkreis', f0(w.radius)], ['Pfütze bleibt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    tsunami: {
      name: 'Tsunami', von: 'flutwelle', art: 'bahn', text: 'Eine Riesenwoge reißt Gegner mit und betäubt sie. Dahinter bleibt Wasser stehen, durch das sie nur langsam waten.',
      werte: evolution({ schaden: 224, takt: 2.5, anzahl: 3, radius: 116, dauer: 1.75, starr: 0.9, lache: 2.4 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Wogen', w.anzahl], ['Breite', f0(w.radius * 2)], ['Betäubt', s(w.starr)], ['Wasser bleibt', s(w.lache)], ['Alle', s(w.takt)]]
    },
    sturmflut: {
      name: 'Sturmflut', von: 'flutwelle', art: 'bahn', text: 'Links und rechts schlagen je zwei Wogen wie eine Zange zusammen, beim nächsten Mal über und unter dir.',
      werte: evolution({ schaden: 172, takt: 2.05, anzahl: 2, radius: 126, dauer: 0.8, zange: 1.6 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Beim Zusammenschlagen', f0(w.schaden * w.zange)], ['Paare', w.anzahl], ['Breite', f0(w.radius * 2)], ['Alle', s(w.takt)]]
    },
    // ---------- Licht ----------
    prisma: {
      name: 'Prisma', von: 'sonnenuhr', art: 'bahn', text: 'Der Strahl bricht sich in Farben: Rot brennt, Blau bremst, Violett springt über, Grün weiht, Gold trifft doppelt.',
      werte: evolution({ schaden: 110, takt: jeStunde(21, 1), anzahl: 5, radius: 18, dauer: 0.6, bunt: 1 }),
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Farben', w.anzahl], ['Breite', f0(w.radius * 2)], ['Leuchtet', s(w.dauer)], runde(w)]
    },
    leuchtfeuer: {
      name: 'Leuchtfeuer', von: 'sonnenuhr', art: 'bahn', text: 'Zwei Lichtkegel blitzen auf wie an einem Leuchtturm und rücken in großen Sprüngen weiter. Wen sie blenden, der bleibt stehen.',
      werte: evolution({ schaden: 96, takt: jeStunde(21, 2), anzahl: 2, radius: 56, dauer: 0.75, laden: 0.4, starr: 0.6, turm: 1 }),
      zeilen: w => [['Schaden je 0,2 s', f0(w.schaden)], ['Lichtkegel', w.anzahl * 2], ['Breite außen', f0(w.radius * 2)], ['Blendet', s(w.starr)], ['Leuchtet', s(w.dauer)], ['Springt alle', s(w.takt)]]
    },
    mittagssonne: {
      name: 'Mittagssonne', von: 'sonnenrad', art: 'rund', text: 'Eine Sonne geht um dich auf und versengt jeden, der dir nahe kommt. Dann geht sie unter, bis zum nächsten Mal.',
      werte: evolution({ schaden: 100, takt: 4.4, anzahl: 7, radius: 214, dauer: 3.2, scheibe: 0.9 }),
      zeilen: w => [[je('rad'), f0(w.schaden)], ['Strahlen', w.anzahl], ['Umkreis', f0(w.radius)], ['Scheint', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    kaleidoskop: {
      name: 'Kaleidoskop', von: 'sonnenrad', art: 'rund', text: 'Scherben aus farbigem Glas fügen sich um dich zu einem Muster, bei jedem Mal zu einem anderen. Wo eine liegt, schneidet sie tief.',
      werte: evolution({ schaden: 280, takt: 4, anzahl: 5, radius: 200, dauer: 3.2 }),
      zeilen: w => [[je('muster'), f0(w.schaden)], ['Scherben', w.anzahl * 3], ['Umkreis', f0(w.radius)], ['Leuchtet', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    // ---------- Klinge ----------
    klingensturm: {
      name: 'Klingensturm', von: 'geisterklinge', art: 'bahn', wohin: 'In Laufrichtung', text: 'Ein wilder Strom aus Schwertern fliegt durch alle Reihen dorthin, wohin du läufst. Stehst du, gilt die letzte Richtung.',
      werte: evolution({ schaden: 80, takt: 0.7, anzahl: 11, radius: 33, dauer: 0.95, stoss: 10 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Schwerter', w.anzahl], ['Größe', f0(w.radius)], ['Fliegt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    klingenmuehle: {
      name: 'Klingenmühle', von: 'geisterklinge', art: 'rund', text: 'Zwei Kränze aus Schwertern drehen sich gegeneinander, ein enger und ein weiter. Dazwischen bleibt nichts heil.',
      werte: evolution({ schaden: 128, takt: 4.6, anzahl: 5, radius: 156, dauer: 4.6, stoss: 8, innen: 0.55, aussen: 4 }),   // innen: Anteil des Umkreises, aussen: so viele Schwerter mehr trägt der weite Kranz, damit sie dort so dicht stehen wie innen (vom Nutzer)
      zeilen: w => [[je('kranz'), f0(w.schaden)], ['Schwerter', w.anzahl * 2 + w.aussen], ['Kreis', f0(w.radius)], ['Mahlt', s(w.dauer)], ['Alle', s(w.takt)]]
    },
    doppelmond: {
      name: 'Doppelmond', von: 'mondsichel', art: 'bahn', text: 'Riesige Monde ziehen in immer weiteren Bahnen um dich.',
      werte: evolution({ schaden: 310, takt: 2.5, anzahl: 3, radius: 57, dauer: 3.4, stoss: 10 }),
      zeilen: w => [[je('mond'), f0(w.schaden)], ['Monde', w.anzahl], ['Größe', f0(w.radius)], ['Alle', s(w.takt)]]
    },
    mondsplitter: {
      name: 'Mondsplitter', von: 'mondsichel', art: 'bahn', text: 'Am fernsten Punkt zerspringt jede Sichel. Ihre Splitter fliegen als Fächer weiter nach außen.',
      werte: evolution({ schaden: 197, takt: 1.5, anzahl: 3, radius: 56, stoss: 10, fern: 190, splitter: 7, weit: 0.7 }),
      zeilen: w => [['Schaden', f0(w.schaden)], ['Sicheln', w.anzahl], ['Splitter je Sichel', w.splitter], ['Größe', f0(w.radius)], ['Alle', s(w.takt)]]
    }
  };

  const LISTE = Object.keys(ZAUBER), EVOLISTE = Object.keys(EVOLUTIONEN), FORMEN = Object.assign({}, ZAUBER, EVOLUTIONEN);
  for (const id of LISTE) Object.assign(ZAUBER[id], { id, evolutionen: EVOLISTE.filter(e => EVOLUTIONEN[e].von === id) });
  for (const id of EVOLISTE) Object.assign(EVOLUTIONEN[id], { id, element: ZAUBER[EVOLUTIONEN[id].von].element });
  const grundzauber = form => FORMEN[form].von || form;
  const grenze = evo => evo ? HOECHSTRANG : REIF;   // höher geht ein Zauber nicht. evo: ob er sich schon entwickelt hat

  // Werte, wie ein Zauber wirklich trifft. W: Werte der Zauberin, linse: was in ihm steckt oder nichts
  const DAUERN = ['dauer', 'starr', 'langsam', 'weihe', 'brand', 'wall', 'lache', 'weit'];
  function werte(form, rang, W, linse) {
    const w = FORMEN[form].werte(rang); w.form = form;
    w.schaden *= 1 + W.schaden; w.takt *= 1 - W.zaubertempo; w.anzahl += W.geschosse;
    for (const k of ['radius', 'kreis', 'wallkreis', 'scherben']) if (w[k]) w[k] *= 1 + W.weite;
    if (linse) G.Linsen.LINSEN[linse].aendern(w, rang, W, form);
    for (const k of DAUERN) if (w[k]) w[k] *= 1 + W.dauer;
    return w;
  }

  G.Zauber = { SPERRE, SALVE, ELEMENTE, ARTEN, ZAUBER, LISTE, EVOLUTIONEN, EVOLISTE, FORMEN, REIF, HOECHSTRANG, PLAETZE, grenze, grundzauber, faerben, werte, f0, f1, s };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
