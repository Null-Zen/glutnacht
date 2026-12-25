// Ausrüstung: Grundstücke, Zusätze, Einzelstücke und wie sie ausgewürfelt werden.
(function (G) {
  'use strict';
  const Z = G.Zufall;

  // Plätze am Körper. Ringe haben zwei Plätze, aber nur eine Art.
  const PLAETZE = {
    waffe: { name: 'Waffe', art: 'waffe' }, kopf: { name: 'Kopf', art: 'kopf' },
    nebenhand: { name: 'Nebenhand', art: 'nebenhand' }, amulett: { name: 'Amulett', art: 'amulett' },
    leib: { name: 'Leib', art: 'leib' }, haende: { name: 'Hände', art: 'haende' },
    guertel: { name: 'Gürtel', art: 'guertel' }, fuesse: { name: 'Füße', art: 'fuesse' },
    ring1: { name: 'Ring links', art: 'ring' }, ring2: { name: 'Ring rechts', art: 'ring' }
  };
  const ARTEN = {
    waffe: 'Waffe', nebenhand: 'Nebenhand', kopf: 'Kopf', leib: 'Rüstung', haende: 'Handschuhe',
    guertel: 'Gürtel', fuesse: 'Stiefel', amulett: 'Amulett', ring: 'Ring'
  };

  // Güte der Stücke
  const GUETE = [
    { id: 'schlicht', name: 'Schlicht', punkte: 0 },
    { id: 'verzaubert', name: 'Verzaubert', punkte: 1 },
    { id: 'meisterlich', name: 'Meisterlich', punkte: 2 },
    { id: 'sagenhaft', name: 'Sagenhaft', punkte: 3 }
  ];

  // Eigenschaften: p = Prozentwert (0.12 = 12 %), m = Gewicht für den Machtwert, s = Nachkommastellen
  const WERTE = {
    leben: { name: 'Leben', m: 0.5 },
    regen: { name: 'Leben je Sekunde', m: 14, s: 1 },
    ruestung: { name: 'Rüstung', m: 0.9 },
    tempo: { name: 'Lauftempo', p: true, m: 150 },
    zaubertempo: { name: 'Zaubertempo', p: true, m: 200 },
    schaden: { name: 'Zauberschaden', p: true, m: 170 },
    glut: { name: 'Glutschaden', p: true, m: 90 },
    frost: { name: 'Frostschaden', p: true, m: 90 },
    sturm: { name: 'Sturmschaden', p: true, m: 90 },
    krit: { name: 'Volltreffer', p: true, m: 220 },
    kritschaden: { name: 'Volltrefferschaden', p: true, m: 50 },
    weite: { name: 'Umkreis der Zauber', p: true, m: 110 },
    sammeln: { name: 'Sammelweite', p: true, m: 25 },
    fund: { name: 'Finderglück', p: true, m: 35 },
    gold: { name: 'Gold', p: true, m: 15 },
    erfahrung: { name: 'Erfahrung', p: true, m: 70 },
    lebenjetod: { name: 'Leben je besiegtem Gegner', m: 25, s: 1 },
    alle: { name: 'zu allen erlernten Zaubern', m: 45, rang: true },
    glutrang: { name: 'zu erlernten Glutzaubern', m: 22, rang: true },
    frostrang: { name: 'zu erlernten Frostzaubern', m: 22, rang: true },
    sturmrang: { name: 'zu erlernten Sturmzaubern', m: 22, rang: true }
  };
  // „r:funken“ schenkt Ränge in einem Grundzauber, auch wenn er nicht erlernt ist. „w:hagel“ stärkt einen Weg
  function wertInfo(k) {
    if (WERTE[k]) return WERTE[k];
    if (k.slice(0, 2) === 'r:' && G.Zauber.ZAUBER[k.slice(2)]) return { name: 'zu ' + G.Zauber.ZAUBER[k.slice(2)].name, m: 14, rang: true };
    if (k.slice(0, 2) === 'w:' && G.Zauber.WEGE[k.slice(2)]) return { name: 'Schaden: ' + G.Zauber.WEGE[k.slice(2)].name, p: true, m: 60 };
    return null;
  }
  function wertText(k, v) {
    const i = wertInfo(k), vz = v < 0 ? '−' : '+', a = Math.abs(v);
    if (i.p) return vz + Math.round(a * 100) + ' % ' + i.name;
    return vz + (i.s ? a.toFixed(i.s).replace('.', ',') : Math.round(a)) + ' ' + i.name;
  }

  // Grundstücke: g = Geschlecht für den Namen, ab = ab dieser Beutestufe, fest = Grundwert
  const B = (art, name, g, bild, ab, stat, von, bis) => ({ art, name, g, bild, ab, stat, von, bis });
  const BASEN = {
    stab1: B('waffe', 'Weidenstab', 'm', 'stab', 1, 'schaden', 0.06, 0.1),
    stab2: B('waffe', 'Mooreichenstab', 'm', 'stab', 12, 'schaden', 0.14, 0.2),
    stab3: B('waffe', 'Rabenstab', 'm', 'stab', 26, 'schaden', 0.25, 0.34),
    rute1: B('waffe', 'Haselrute', 'f', 'rute', 1, 'zaubertempo', 0.05, 0.08),
    rute2: B('waffe', 'Knochenrute', 'f', 'rute', 12, 'zaubertempo', 0.11, 0.15),
    rute3: B('waffe', 'Sternenrute', 'f', 'rute', 26, 'zaubertempo', 0.18, 0.24),
    dolch1: B('waffe', 'Kräutermesser', 'n', 'dolch', 1, 'krit', 0.04, 0.06),
    dolch2: B('waffe', 'Opferdolch', 'm', 'dolch', 12, 'krit', 0.08, 0.11),
    dolch3: B('waffe', 'Mondklinge', 'f', 'dolch', 26, 'krit', 0.13, 0.17),
    kugel1: B('nebenhand', 'Glaskugel', 'f', 'kugel', 1, 'weite', 0.05, 0.08),
    kugel2: B('nebenhand', 'Nebelkugel', 'f', 'kugel', 12, 'weite', 0.1, 0.14),
    kugel3: B('nebenhand', 'Augenkugel', 'f', 'kugel', 26, 'weite', 0.16, 0.22),
    buch1: B('nebenhand', 'Kräuterbuch', 'n', 'buch', 1, 'erfahrung', 0.05, 0.08),
    buch2: B('nebenhand', 'Schattenbuch', 'n', 'buch', 14, 'erfahrung', 0.1, 0.15),
    schild1: B('nebenhand', 'Rindenschild', 'm', 'schild', 1, 'ruestung', 8, 12),
    schild2: B('nebenhand', 'Eisenschild', 'm', 'schild', 12, 'ruestung', 17, 24),
    schild3: B('nebenhand', 'Drachenschild', 'm', 'schild', 26, 'ruestung', 30, 42),
    kapuze: B('kopf', 'Kapuze', 'f', 'kapuze', 1, 'ruestung', 3, 6),
    reif: B('kopf', 'Stirnreif', 'm', 'reif', 10, 'ruestung', 7, 11),
    krone: B('kopf', 'Krone', 'f', 'krone', 24, 'ruestung', 13, 19),
    kutte: B('leib', 'Kutte', 'f', 'robe', 1, 'ruestung', 6, 10),
    robe: B('leib', 'Samtrobe', 'f', 'robe', 10, 'ruestung', 13, 19),
    harnisch: B('leib', 'Schuppenharnisch', 'm', 'harnisch', 22, 'ruestung', 24, 34),
    hand1: B('haende', 'Wollhandschuhe', 'p', 'handschuhe', 1, 'ruestung', 2, 4),
    hand2: B('haende', 'Lederhandschuhe', 'p', 'handschuhe', 12, 'ruestung', 6, 9),
    hand3: B('haende', 'Runenhandschuhe', 'p', 'handschuhe', 26, 'ruestung', 11, 15),
    gurt1: B('guertel', 'Strick', 'm', 'guertel', 1, 'leben', 6, 10),
    gurt2: B('guertel', 'Ledergürtel', 'm', 'guertel', 12, 'leben', 14, 22),
    gurt3: B('guertel', 'Schuppengürtel', 'm', 'guertel', 26, 'leben', 28, 40),
    fuss1: B('fuesse', 'Filzstiefel', 'p', 'stiefel', 1, 'tempo', 0.03, 0.04),
    fuss2: B('fuesse', 'Burgstiefel', 'p', 'stiefel', 12, 'tempo', 0.05, 0.07),
    fuss3: B('fuesse', 'Sturmstiefel', 'p', 'stiefel', 26, 'tempo', 0.08, 0.1),
    amulett: B('amulett', 'Amulett', 'n', 'amulett', 1, null, 0, 0),
    ring: B('ring', 'Ring', 'm', 'ring', 1, null, 0, 0)
  };
  for (const id in BASEN) BASEN[id].id = id;

  // Zusätze. vor = Beiwort vor dem Namen, nach = Anhang. st = Stufen [ab Beutestufe, von, bis]
  const SCHMUCK = ['amulett', 'ring'];
  const A = (typ, wort, stat, st, arten, gew) => ({ typ, wort, stat, st, arten: arten || null, gew: gew || 10 });
  const ZUSAETZE = {
    glut: A('vor', 'Glimmend', 'glut', [[1, 0.06, 0.12], [10, 0.13, 0.22], [22, 0.23, 0.36], [34, 0.37, 0.5]], ['waffe', 'nebenhand', 'amulett', 'ring', 'haende']),
    frost: A('vor', 'Frostig', 'frost', [[1, 0.06, 0.12], [10, 0.13, 0.22], [22, 0.23, 0.36], [34, 0.37, 0.5]], ['waffe', 'nebenhand', 'amulett', 'ring', 'haende']),
    sturm: A('vor', 'Stürmisch', 'sturm', [[1, 0.06, 0.12], [10, 0.13, 0.22], [22, 0.23, 0.36], [34, 0.37, 0.5]], ['waffe', 'nebenhand', 'amulett', 'ring', 'haende']),
    schaden: A('vor', 'Mächtig', 'schaden', [[1, 0.04, 0.08], [12, 0.09, 0.15], [24, 0.16, 0.25], [36, 0.26, 0.34]], ['waffe', 'nebenhand', 'amulett', 'ring']),
    leben: A('vor', 'Zäh', 'leben', [[1, 6, 14], [10, 15, 28], [22, 29, 46], [34, 47, 70]], ['kopf', 'leib', 'guertel', 'haende', 'amulett', 'ring'], 14),
    ruestung: A('vor', 'Gepanzert', 'ruestung', [[1, 3, 7], [10, 8, 14], [22, 15, 24], [34, 25, 36]], ['kopf', 'leib', 'haende', 'fuesse', 'guertel', 'nebenhand'], 12),
    erfahrung: A('vor', 'Wissbegierig', 'erfahrung', [[1, 0.03, 0.06], [15, 0.07, 0.11], [30, 0.12, 0.16]], ['kopf', 'nebenhand', 'amulett', 'ring'], 6),
    alle: A('vor', 'Meisterhaft', 'alle', [[14, 1, 1], [32, 1, 2]], ['waffe', 'nebenhand', 'kopf', 'amulett'], 3),
    glutrang: A('vor', 'Feuerkundig', 'glutrang', [[6, 1, 1], [20, 1, 2], [34, 2, 3]], ['waffe', 'nebenhand', 'kopf', 'leib', 'amulett'], 5),
    frostrang: A('vor', 'Eiskundig', 'frostrang', [[6, 1, 1], [20, 1, 2], [34, 2, 3]], ['waffe', 'nebenhand', 'kopf', 'leib', 'amulett'], 5),
    sturmrang: A('vor', 'Wetterkundig', 'sturmrang', [[6, 1, 1], [20, 1, 2], [34, 2, 3]], ['waffe', 'nebenhand', 'kopf', 'leib', 'amulett'], 5),

    zaubertempo: A('nach', 'der Eile', 'zaubertempo', [[1, 0.03, 0.06], [12, 0.07, 0.11], [26, 0.12, 0.17]], ['waffe', 'nebenhand', 'haende', 'ring', 'amulett']),
    tempo: A('nach', 'des Windes', 'tempo', [[1, 0.03, 0.05], [12, 0.06, 0.09], [26, 0.1, 0.13]], ['fuesse'], 22),
    krit: A('nach', 'des Falken', 'krit', [[1, 0.02, 0.04], [14, 0.05, 0.07], [28, 0.08, 0.1]], ['waffe', 'haende', 'ring', 'amulett', 'kopf']),
    kritschaden: A('nach', 'der Rache', 'kritschaden', [[1, 0.1, 0.2], [14, 0.21, 0.35], [28, 0.36, 0.55]], ['waffe', 'haende', 'ring', 'amulett']),
    regen: A('nach', 'des Mondes', 'regen', [[1, 0.2, 0.5], [12, 0.6, 1], [26, 1.1, 1.8]], ['leib', 'guertel', 'kopf', 'amulett', 'ring']),
    lebenjetod: A('nach', 'des Egels', 'lebenjetod', [[8, 0.2, 0.3], [22, 0.4, 0.6], [34, 0.7, 0.9]], ['waffe', 'guertel', 'ring'], 6),
    weite: A('nach', 'der Weite', 'weite', [[1, 0.04, 0.07], [14, 0.08, 0.12], [28, 0.13, 0.18]], ['waffe', 'nebenhand', 'leib', 'amulett']),
    sammeln: A('nach', 'der Sehnsucht', 'sammeln', [[1, 0.1, 0.2], [12, 0.21, 0.35], [26, 0.36, 0.5]], ['guertel', 'fuesse', 'haende', 'ring', 'amulett'], 7),
    fund: A('nach', 'des Fuchses', 'fund', [[1, 0.05, 0.12], [12, 0.13, 0.22], [26, 0.23, 0.35]], ['kopf', 'haende', 'fuesse', 'ring', 'amulett'], 8),
    gold: A('nach', 'der Elster', 'gold', [[1, 0.1, 0.25], [12, 0.26, 0.45], [26, 0.46, 0.7]], ['guertel', 'haende', 'fuesse', 'ring'], 7)
  };
  const RANGWORT = { funken: 'des Funkenwurfs', irrlicht: 'der Irrlichter', eisdorn: 'des Eisdorns', frostring: 'des Frostrings', zuckblitz: 'des Zuckblitzes', sturmkugel: 'der Sturmkugel' };
  for (const id in RANGWORT) {
    ZUSAETZE['r_' + id] = A('nach', RANGWORT[id], 'r:' + id, [[4, 1, 1], [18, 1, 2], [32, 2, 3]], ['waffe', 'nebenhand', 'haende', 'amulett', 'ring'], 3);
  }
  const WEGWORT = {
    zunder: 'des Zunders', sternenfall: 'des Sternenfalls', glutspur: 'der Glutspur', jagdlichter: 'der Jagdlichter', hagel: 'der Hagelwolke', eislanze: 'der Eislanze',
    eisspiegel: 'des Eisspiegels', springfunke: 'des Springfunkens', donner: 'des Donners', gewitterkrone: 'der Gewitterkrone', wirbelsturm: 'des Wirbelsturms'
  };
  for (const id in WEGWORT) ZUSAETZE['w_' + id] = A('nach', WEGWORT[id], 'w:' + id, [[4, 0.12, 0.2], [18, 0.21, 0.34], [32, 0.35, 0.5]], ['waffe', 'nebenhand', 'haende', 'amulett', 'ring'], 1);
  for (const id in ZUSAETZE) ZUSAETZE[id].id = id;

  // Einzelstücke mit festen Eigenschaften [Wert, von, bis] und einer besonderen Wirkung
  const EINZEL = {
    letzteglut: { name: 'Letzte Glut', basis: 'stab1', ab: 6, werte: [['glut', 0.25, 0.4], ['r:funken', 1, 2], ['zaubertempo', 0.06, 0.1]], wirkung: 'funkenplus', text: 'Funkenwurf schleudert ein weiteres Geschoss, Sternenfall einen weiteren Stern.', spruch: 'Eine reicht, um den Wald daran zu erinnern.' },
    wintermund: { name: 'Wintermund', basis: 'dolch2', ab: 8, werte: [['frost', 0.25, 0.4], ['r:frostring', 2, 3], ['krit', 0.04, 0.07]], wirkung: 'dauerfrost', text: 'Frostring lässt Gegner 60 % länger erstarren.', spruch: 'Er flüstert, und der See hält still.' },
    gewittertochter: { name: 'Gewittertochter', basis: 'kugel2', ab: 8, werte: [['sturm', 0.25, 0.4], ['r:zuckblitz', 1, 2], ['w:springfunke', 0.2, 0.35], ['weite', 0.05, 0.1]], wirkung: 'sprungplus', text: 'Springfunke springt dreimal öfter weiter.', spruch: 'Im Glas ist immer Juli, kurz vor sechs.' },
    mottenkleid: { name: 'Kleid der Motten', basis: 'robe', ab: 10, werte: [['leben', 25, 45], ['schaden', 0.1, 0.18], ['regen', 0.5, 1]], wirkung: 'totzunder', text: 'Besiegte Gegner zerplatzen manchmal und verletzen die Umstehenden.', spruch: 'Getragen von allem, was ans Licht will.' },
    siebenschritt: { name: 'Siebenschritt', basis: 'fuss2', ab: 6, werte: [['tempo', 0.1, 0.15], ['r:irrlicht', 1, 2], ['w:glutspur', 0.25, 0.4], ['leben', 10, 25]], wirkung: 'ausweichen', text: 'Du weichst 12 % aller Treffer aus.', spruch: 'Der achte gehört schon der nächsten Nacht.' },
    elsternring: { name: 'Elsternring', basis: 'ring', ab: 4, werte: [['gold', 0.5, 0.9], ['fund', 0.25, 0.45], ['sammeln', 0.25, 0.4]], wirkung: 'truhenplus', text: 'Truhen enthalten ein weiteres Stück.', spruch: 'Gestohlen, verloren, gestohlen.' },
    zwillingsmond: { name: 'Zwillingsmond', basis: 'ring', ab: 14, werte: [['schaden', 0.08, 0.15], ['zaubertempo', 0.06, 0.1], ['krit', 0.03, 0.05]], wirkung: 'doppelt', text: 'Zauber wirken in 15 % der Fälle gleich noch einmal.', spruch: 'Einer für dich, einer für die im Brunnen.' },
    daemmerkrone: { name: 'Dämmerkrone', basis: 'krone', ab: 20, werte: [['alle', 1, 2], ['weite', 0.08, 0.14], ['leben', 20, 40]], wirkung: 'fruehstart', text: 'Du beginnst jede Nacht mit einer zusätzlichen Karte.', spruch: 'Wer sie trägt, hat den Morgen schon gesehen.' },
    ahninnenglas: { name: 'Stundenglas der Ahnin', basis: 'amulett', ab: 12, werte: [['leben', 20, 40], ['alle', 1, 1], ['regen', 0.4, 0.8]], wirkung: 'zweitesleben', text: 'Einmal je Nacht stehst du mit halbem Leben wieder auf.', spruch: 'Sie hat es umgedreht, als niemand hinsah.' },
    dornenherz: { name: 'Dornenherz', basis: 'schild2', ab: 8, werte: [['ruestung', 15, 25], ['leben', 20, 40], ['regen', 0.4, 0.8]], wirkung: 'dornen', text: 'Wer dich trifft, nimmt selbst schweren Schaden.', spruch: 'Umarmungen auf eigene Gefahr.' },
    hungergurt: { name: 'Hungriger Gurt', basis: 'gurt2', ab: 10, werte: [['lebenjetod', 0.5, 0.9], ['leben', 15, 30], ['schaden', 0.05, 0.1]], wirkung: 'trankplus', text: 'Tränke heilen doppelt.', spruch: 'Ein Loch weiter. Immer ein Loch weiter.' },
    naehhand: { name: 'Hände der Näherin', basis: 'hand2', ab: 12, werte: [['krit', 0.05, 0.08], ['kritschaden', 0.2, 0.4], ['zaubertempo', 0.06, 0.1]], wirkung: 'vierkarten', text: 'Beim Aufstieg wählst du aus vier Karten.', spruch: 'Sie säumte das Schicksal und ließ einen Faden stehen.' }
  };
  for (const id in EINZEL) EINZEL[id].id = id;

  const VORNE = ['Raben', 'Dornen', 'Nebel', 'Schatten', 'Aschen', 'Burg', 'Sturm', 'Mond', 'Wolfs', 'Blut', 'Frost', 'Geister', 'Eulen', 'Rost', 'Sternen', 'Nacht'];
  const HINTEN = {
    waffe: ['zahn', 'ruf', 'zunge', 'zorn', 'finger', 'stachel'], nebenhand: ['auge', 'wacht', 'herz', 'spiegel', 'lied'],
    kopf: ['stirn', 'blick', 'traum', 'schein'], leib: ['haut', 'hülle', 'kleid', 'schwinge'], haende: ['griff', 'klauen', 'segen', 'faust'],
    guertel: ['schlinge', 'fessel', 'band', 'wurzel'], fuesse: ['pfad', 'sprung', 'schritt', 'fährte'],
    amulett: ['träne', 'schwur', 'kern', 'lied'], ring: ['kreis', 'schwur', 'schlaufe', 'biss']
  };
  const ENDUNG = { m: 'er', f: 'e', n: 'es', p: 'e' };

  const runden = (stat, v) => { const i = wertInfo(stat); return i.p ? Math.round(v * 100) / 100 : i.s ? Math.round(v * 10) / 10 : Math.round(v); };
  const wuerfeln = (o, stat, von, bis) => {
    const i = wertInfo(stat);
    return i.rang ? Z.ganz(o, von, bis) : runden(stat, Z.zwischen(o, von, bis));
  };

  // Wählt die Güte. glueck = Finderglück (0.5 = +50 %), mind = Mindestgüte
  function gueteWuerfeln(o, glueck, mind) {
    const g = 1 + glueck, r = Z.zahl(o);
    const sag = 0.02 * g, mei = 0.13 * g, ver = 0.5 * Math.sqrt(g);
    const q = r < sag ? 3 : r < sag + mei ? 2 : r < sag + mei + ver ? 1 : 0;
    return Math.max(q, mind || 0);
  }

  // Erzeugt ein Stück. o trägt den Zufall und den Zähler `naechste` für die Kennung.
  // wunsch: { art, mind, hoechst, guete, einzel }
  function erzeugen(o, stufe, glueck, wunsch) {
    wunsch = wunsch || {};
    let guete = wunsch.guete != null ? wunsch.guete : gueteWuerfeln(o, glueck || 0, wunsch.mind);
    if (wunsch.hoechst != null) guete = Math.min(guete, wunsch.hoechst);
    const nr = o.naechste++;
    if (guete === 3 || wunsch.einzel) {
      const moeglich = Object.values(EINZEL).filter(e => e.ab <= stufe && (!wunsch.art || BASEN[e.basis].art === wunsch.art));
      const e = wunsch.einzel ? EINZEL[wunsch.einzel] : moeglich.length ? Z.waehle(o, moeglich) : null;
      if (e) {
        const b = BASEN[e.basis], w = [];
        if (b.stat) w.push([b.stat, wuerfeln(o, b.stat, b.von, b.bis)]);
        for (const [s, von, bis] of e.werte) w.push([s, wuerfeln(o, s, von, bis)]);
        return { nr, basis: e.basis, guete: 3, stufe, name: e.name, einzel: e.id, werte: w };
      }
      guete = 2;
    }
    const art = wunsch.art || Z.waehle(o, Object.keys(ARTEN));
    const basen = Object.values(BASEN).filter(b => b.art === art && b.ab <= stufe);
    // Bessere Grundstücke sind häufiger, sobald sie verfügbar sind
    const b = Z.gewichtet(o, basen, x => 1 + x.ab);
    const werte = [];
    if (b.stat) werte.push([b.stat, wuerfeln(o, b.stat, b.von, b.bis)]);
    const anzahl = guete === 0 ? 0 : guete === 1 ? Z.ganz(o, 1, 2) : Z.ganz(o, 3, stufe >= 20 ? 5 : 4);
    const genommen = [];
    for (let i = 0; i < anzahl; i++) {
      const frei = Object.values(ZUSAETZE).filter(z => (!z.arten || z.arten.includes(art)) && z.st[0][0] <= stufe
        && !genommen.includes(z)
        && genommen.filter(g => g.typ === z.typ).length < (guete === 1 ? 1 : 3));
      if (!frei.length) break;
      const z = Z.gewichtet(o, frei, x => x.gew);
      genommen.push(z);
      const stufen = z.st.filter(s => s[0] <= stufe);
      const s = stufen[Math.max(0, stufen.length - 1 - (Z.chance(o, 0.35) ? 1 : 0))];
      werte.push([z.stat, wuerfeln(o, z.stat, s[1], s[2])]);
    }
    let name = b.name;
    if (guete === 2) name = Z.waehle(o, VORNE) + Z.waehle(o, HINTEN[art]);
    else for (const z of genommen) name = z.typ === 'vor' ? z.wort + ENDUNG[b.g] + ' ' + name : name + ' ' + z.wort;
    return { nr, basis: b.id, guete, stufe, name, werte };
  }

  // Summiert gleiche Eigenschaften eines Stücks
  function summe(ding) {
    const s = {};
    for (const [k, v] of ding.werte) s[k] = (s[k] || 0) + v;
    return s;
  }
  // Grobe Einschätzung der Stärke, für Pfeile in der Anzeige, Preise und die Test-KI
  function macht(ding) {
    let m = 0;
    for (const [k, v] of ding.werte) m += v * wertInfo(k).m;
    if (ding.einzel) m += 25;
    return Math.max(1, Math.round(m));
  }
  const preis = ding => Math.round((4 + macht(ding) * 0.8) * [0.6, 1, 1.6, 3][ding.guete]);

  // Prüft ein Stück aus einem gespeicherten Stand
  function gueltig(d) {
    return !!d && typeof d === 'object' && Number.isInteger(d.nr) && !!BASEN[d.basis] && !!GUETE[d.guete] && Number.isFinite(d.stufe)
      && typeof d.name === 'string' && (!d.einzel || !!EINZEL[d.einzel]) && Array.isArray(d.werte)
      && d.werte.every(w => Array.isArray(w) && typeof w[0] === 'string' && wertInfo(w[0]) && Number.isFinite(w[1]));
  }

  G.Beute = { PLAETZE, ARTEN, GUETE, WERTE, BASEN, ZUSAETZE, EINZEL, SCHMUCK, wertInfo, wertText, erzeugen, summe, macht, preis, gueltig, runden };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
