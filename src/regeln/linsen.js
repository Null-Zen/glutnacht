// Linsen: Der Zauber bestimmt Element, Form und Bahn, die Linse, was dazu geschieht. Jeder Zauber fasst genau eine, sie gilt nur diese Nacht.
// Linsen sind Spielwiesen für Ideen, die Regeln der Zauber gelten für sie nicht. Keine wird zur Pflichtwahl, keine ist wirkungslos, keine ändert das Bild eines Zaubers dauerhaft.
// Die Mechaniken sind getrennt: Was eine Linse tut, gibt es nur bei ihr, nie bei einem Zauber.
// Manche ändern nur Werte (aendern). Andere greifen beim Wirken ein, wirken.js und nacht.js rufen dafür die Funktionen unten auf.
(function (G) {
  'use strict';
  const F = G.Feld, Zb = G.Zauber, { DT, laenge, imKreis, nachbarn, gedraenge, zuSehen, stossen } = F, { f0, s } = Zb;
  const KREIS = Math.PI * 2, prozent = x => Math.round(x * 100) + '\u00a0%';
  // Pentagramm und Strudel haben eigenen Schaden. Er wächst mit der Stufe so schnell wie die Zauber selbst
  const eigen = (r, W, grund) => grund * Math.pow(1.285, r - 1) * (1 + W.schaden);
  // Kettenblitz und Sonnenuhr treffen anfangs nur einen oder zwei. Dort wäre das Pentagramm die Pflichtwahl, darum hat es bis Stufe 3 nur halb so viel Schaden, reif den vollen
  const BANN_JUNG = ['kettenblitz', 'sonnenuhr'];
  // Explosion und Funken sind überall gleich stark. Wer sonst nur wenige zugleich trifft, gewönne damit zu viel, bei ihm fallen sie schwächer aus
  const WENIGE = { kettenblitz: 0.3, gewitterwolke: 0.55, eispanzer: 0.5, eisfestung: 0.7, sonnenrad: 0.75, sonnenuhr: 0.6, spiegelsaal: 0.7 };
  // Dasselbe für die Linsen mit eigenem Takt. Sie bringen überall gleich viel dazu, darum fallen sie bei Zaubern mit wenig Schaden stärker ins Gewicht
  const RUHIG = { feuerball: 0.6, feuerwalze: 0.8, kettenblitz: 0.3, flutwelle: 0.7, gewitterwolke: 0.45, sturmauge: 0.7, eispanzer: 0.42, eisfestung: 0.65, spiegelsaal: 0.6, sonnenrad: 0.6, sonnenuhr: 0.6 };
  const SIEGEL = 5, AUFBRUCH = 0.6;   // so viele Siegel trägt ein Gegner, bis sie aufbrechen, und so viel von ihrem Schaden trifft ihn dann noch einmal
  // Glutlinse: so viele Funken fasst ein Zauber, so weit springen sie von dort, wo er trifft
  const FUNKEN = { zahl: 12, weit: 220 };
  const NOT = { unter: 0.5, ruestung: 0.5 };   // Vergeltungslinse: unter diesem Teil des Lebens trägt sie die Rüstung, so viel hält die ab
  const HOECHSTENS = { geister: 8, jaeger: 28 };   // so viele Geister der Seelenlinse und so viele Jäger insgesamt fliegen zugleich
  // Zeitlinse: Was sofort trifft oder jeden nur einmal, wird in der Blase durch mehr Tempo nicht besser. Diese Gestalten kommen dafür schneller wieder, solange sie steht
  const SOFORT = ['kettenblitz', 'geisterklinge', 'sternenfall', 'donnerkeil', 'donnerschritt', 'gral', 'flutwelle', 'tsunami', 'sturmflut', 'mondsplitter'], WIEDER = 0.8;   // WIEDER: um so viel schneller läuft ihr Cooldown
  // Zeitlinse und Rankenlinse: das Tempo, das in Blase und Rosenbusch noch bleibt. In der Blase gilt es auch für Dornen
  const ZAEH = { blase: { alle: 0.35, elite: 0.6, engel: 0.75, dorn: 0.35 }, busch: { alle: 0.06, elite: 0.5, engel: 0.8, dorn: 1 } };
  const KUGEL = { prall: 6, nah: 85, weit: 260, r: 12, waechst: 2.2, tempo: 290, wuchs: 0.22, knall: 62 };   // Querschlägerlinse: Sprünge, mindestens so weit, wenn es geht, höchstens so weit, Größe und Wachstum, Tempo, um so viel härter wird sie je Sprung, Umkreis am Ende
  const LICHT = { tempo: 165, dauer: 6, satt: 12, wuchs: 0.3 };                 // Jagdlinse: So schnell kriecht es, so lange höchstens, von so vielen wächst es, um so viel stärker zerspringt es je Gestreiftem
  const FADEN = { zahl: 5, weit: 190 };                                         // Fadenlinse: so viele hängen aneinander, höchstens so weit vom Treffer
  // Erntelinse: so viele Seelen fasst ein Zauber, so viel stärker macht ihn jede. gross: so viele ist die eines Anführers wert, leben und schluck: so viel heilen sie und jede weitere, wenn er voll ist
  const ERNTE = { zahl: 40, je: 0.01, gross: 5, leben: 0.2, schluck: 0.02 };
  const BUSCH = { wuchs: 5, hoechst: 1.8 };                                     // Rankenlinse: so viel wächst der Busch je Gefallenem, bis zum so Vielfachen
  // Farben: Trägt ein Zauber die Katalyselinse oder die Essenzlinse, färbt jeder Treffer aller Zauber den Gegner so viele Schritte lang in seinem Element
  const FARBE = { haelt: 120, nachbarn: 6, weit: 130, allein: 0.5 };
  const MEHR = 0.3, ANFAELLIG = 120;                                            // Elementlinse: so viel mehr Schaden, so viele Schritte lang
  // Was eine zersprungene Farbe bei den Nachbarn anrichtet. mal: Teil des Schadens
  const FARBWIRKUNG = { feuer: { brand: 0.6 }, eis: { starr: 0.7, langsam: 2 }, blitz: { starr: 0.4 }, wasser: { weihe: 3 }, licht: { mal: 1.6 }, klinge: { stoss: 45 } };

  // Wo der Sog der Strudellinse wirkt, richtet sich danach, wie der Zauber seinen Ort findet. Wenige Gestalten weichen ab
  //   ziel: vor dem Einsatz am Ziel, voraus: auf seiner Bahn, ringsum: um die Zauberin, traegt: was sich bewegt, nimmt ihn mit
  const SOG = { sucht: 'ziel', bahn: 'traegt', rund: 'ringsum' }, ABWEICHEND = { gewitterwolke: 'traegt', donnerschritt: 'voraus', sonnenuhr: 'voraus', prisma: 'voraus', leuchtfeuer: 'voraus', polarlicht: 'ringsum', geisterklinge: 'ringsum' };
  const sogart = form => ABWEICHEND[form] || SOG[Zb.FORMEN[form].art];
  // Wer Gegner auf Abstand hält, braucht ein größeres Pentagramm, sonst stünde keiner darin
  const HAELT_FERN = { eisfestung: 'wallkreis', klingenmuehle: 'radius' };
  // Wie weit eine Gestalt rund um die Zauberin reicht
  const reichweite = w => w.schichten ? 170 : w.kreis || w.radius;

  const LINSEN = {
    bannlinse: {
      name: 'Bannlinse', text: 'Ein Pentagramm flammt auf, wo der Zauber trifft. Es verletzt alle darin und wirft sie zurück.',
      bei: form => ({ sucht: 'Wo er trifft,', bahn: 'Mitten auf seiner Bahn', rund: 'Unter dir' })[Zb.FORMEN[form].art] + ' flammt immer wieder ein Pentagramm auf. Es verletzt alle darin und wirft sie zurück.',
      aendern(w, r, W, form) { w.bann = eigen(r, W, 36) * (BANN_JUNG.includes(form) ? Math.min(1, Math.max(0.5, (r - 1) / (Zb.REIF - 1))) : 1); w.bannkreis = Math.max(118 * (1 + W.weite), w[HAELT_FERN[form]] + 40 || 0); w.banntakt = 4.4 * (1 - W.zaubertempo); },
      zeilen: w => [['Schaden', f0(w.bann)], ['Umkreis', f0(w.bannkreis)], ['Alle', s(w.banntakt)]]
    },
    strudellinse: {
      name: 'Strudellinse', text: 'Ein Sog zieht Gegner dort zusammen, wo der Zauber wirkt.',
      bei: form => ({ ziel: 'Vor dem Einsatz reißt ein Strudel auf und zieht Gegner zusammen. Dann schlägt er mitten hinein.', voraus: 'Auf seiner Bahn reißt ein Strudel auf und zieht Gegner hinein.', traegt: 'Was über das Feld zieht, reißt Gegner an sich und nimmt sie mit.', ringsum: 'Ein großer Strudel zieht Gegner von weit her in seine Reichweite, aber nie bis zu dir.' })[sogart(form)],
      aendern(w, r, W, form) { w.sog = sogart(form); w.strudel = eigen(r, W, 3); w.strudelkreis = 120 * (1 + W.weite); w.strudeldauer = 1.6 * (1 + W.dauer); w.strudeltakt = 5 * (1 - W.zaubertempo); },
      zeilen: w => w.sog === 'traegt' ? [['Sog', f0(w.radius + 75)]] : [['Schaden je 0,4 s', f0(w.strudel)], ['Umkreis', f0(w.sog === 'ringsum' ? reichweite(w) + 100 : w.strudelkreis)], ['Alle', s(w.strudeltakt)]]
    },
    seelenlinse: {
      name: 'Seelenlinse', text: 'Wen der Zauber besiegt, der wird zum Geist und wirkt ihn beim nächsten Gegner noch einmal, nur kleiner.',
      bei: form => 'Immer wieder wird ein Besiegter zum Geist. Beim nächsten Gegner ' + GEIST[Zb.grundzauber(form)].text,
      aendern(w, r, W) { w.seelentakt = 0.9 * (1 - W.zaubertempo); },
      zeilen: w => [['Höchstens alle', s(w.seelentakt)]]
    },
    berstlinse: {
      name: 'Berstlinse', text: 'Wen der Zauber besiegt, der zerspringt wie ein Fenster und verletzt alle ringsum.',
      bei: () => 'Immer wieder zerspringt ein Besiegter wie ein Fenster und verletzt alle ringsum.',
      aendern(w, r, W, form) { w.berst = eigen(r, W, 23) * (WENIGE[form] || 1); w.berstkreis = 86 * (1 + W.weite); w.bersttakt = 1; },
      zeilen: w => [['Schaden', f0(w.berst)], ['Umkreis', f0(w.berstkreis)], ['Höchstens alle', s(w.bersttakt)]]
    },
    siegellinse: {
      name: 'Siegellinse', text: 'Jeder Treffer brennt dem Gegner ein Siegel ein. Das fünfte lässt alle aufbrechen. Stark gegen Anführer und Wächter.',
      bei: () => `Jeder Treffer brennt dem Gegner ein Siegel ein. Das ${['', '', '', 'dritte', 'vierte', 'fünfte', 'sechste'][SIEGEL]} lässt alle aufbrechen und trifft ihn schwer.`,
      aendern(w) { w.siegel = AUFBRUCH; },
      zeilen: w => [['Siegel', SIEGEL], ['Aufbruch', prozent(w.siegel) + ' ihres Schadens']]
    },
    glutlinse: {
      name: 'Glutlinse', text: 'Glut, die du aufhebst, steckt als Funke im Zauber. Trifft er, springen alle Funken auf Gegner ringsum.',
      bei: () => 'Glut, die du aufhebst, steckt als Funke in ihm. Trifft er, springen alle auf Gegner ringsum.',
      aendern(w, r, W, form) { w.funke = eigen(r, W, 20) * (WENIGE[form] || 1); w.funkentakt = 1; },
      zeilen: w => [['Schaden je Funke', f0(w.funke)], ['Funken', 'bis ' + FUNKEN.zahl], ['Höchstens alle', s(w.funkentakt)]]
    },
    vergeltungslinse: {
      name: 'Vergeltungslinse', text: 'Hast du weniger als die Hälfte deines Lebens, trifft dich alles nur halb so hart. Steckst du dann etwas ein, löst der Zauber eine Welle um dich aus.',
      bei: () => 'Unter halbem Leben trifft dich alles nur halb so hart. Steckst du etwas ein, löst sein nächster Treffer eine Welle um dich aus.',
      aendern(w, r, W) { w.vergilt = eigen(r, W, 60); w.vergiltkreis = 150 * (1 + W.weite); },
      zeilen: w => [['Schaden', f0(w.vergilt)], ['Umkreis', f0(w.vergiltkreis)]]
    },
    // Alle folgenden laufen im eigenen Takt (linsentakt)
    zeitlinse: {
      name: 'Zeitlinse', text: 'Wo der Zauber trifft, bleibt eine Blase. Darin sind Gegner und Dornen langsam, der Zauber selbst wirkt doppelt so schnell.',
      bei: form => (Zb.FORMEN[form].art === 'rund' ? 'Um dich' : 'Wo er trifft,') + ' bleibt eine Blase. Darin sind Gegner und Dornen langsam, er selbst ' + (SOFORT.includes(form) ? 'kommt so lange schneller wieder.' : 'wirkt doppelt so schnell.'),
      aendern(w, r, W, form) { w.eilig = SOFORT.includes(form); w.blase = 125 * (1 + W.weite); w.blasendauer = 2.4 * (1 + W.dauer); w.linsentakt = 5 * (1 - W.zaubertempo); },
      zeilen: w => [['Umkreis', f0(w.blase)], ['Dauer', s(w.blasendauer)], ['Alle', s(w.linsentakt)]]
    },
    querschlaegerlinse: {
      name: 'Querschlägerlinse', text: 'Eine Glaskugel springt von Gegner zu Gegner. Mit jedem Sprung wird sie größer, schneller und härter, am Ende zerplatzt sie.',
      bei: () => 'Vom Getroffenen springt eine Glaskugel weiter, von Gegner zu Gegner. Sie wird immer größer und schneller, am Ende zerplatzt sie.',
      aendern(w, r, W, form) { w.murmel = eigen(r, W, 13) * (RUHIG[form] || 1); w.linsentakt = 2.4 * (1 - W.zaubertempo); },
      zeilen: w => [['Schaden', f0(w.murmel) + ' bis ' + f0(w.murmel * (1 + KUGEL.wuchs * (KUGEL.prall + 1)))], ['Sprünge', KUGEL.prall], ['Alle', s(w.linsentakt)]]
    },
    jagdlinse: {
      name: 'Jagdlinse', text: 'Ein Licht kriecht zum stärksten Gegner. Es wächst an jedem, den es streift, und zerspringt am Ziel.',
      bei: () => 'Wo er trifft, löst sich ein Licht und kriecht zum stärksten Gegner. Es wächst an jedem, den es streift, und zerspringt am Ziel.',
      aendern(w, r, W, form) { w.jagd = eigen(r, W, 21) * (RUHIG[form] || 1); w.jagdkreis = 70 * (1 + W.weite); w.linsentakt = 4 * (1 - W.zaubertempo); },
      zeilen: w => [['Schaden', f0(w.jagd) + ' bis ' + f0(w.jagd * (1 + LICHT.wuchs * LICHT.satt))], ['Alle', s(w.linsentakt)]]
    },
    fadenlinse: {
      name: 'Fadenlinse', text: 'Ein Treffer verbindet Gegner mit Lichtfäden. Wird einer davon getroffen, spüren es die anderen mit, egal von welchem Zauber.',
      bei: () => 'Sein Treffer verbindet Gegner mit Lichtfäden. Wird einer davon getroffen, spüren es die anderen mit, egal von welchem Zauber.',
      aendern(w, r, W) { w.faden = 0.4; w.fadenweite = FADEN.weit * (1 + W.weite); w.fadendauer = 2.6 * (1 + W.dauer); w.linsentakt = 4 * (1 - W.zaubertempo); },
      zeilen: w => [['Verbindet', FADEN.zahl], ['Mitgefühlt', prozent(w.faden)], ['Dauer', s(w.fadendauer)], ['Alle', s(w.linsentakt)]]
    },
    schattenlinse: {
      name: 'Schattenlinse', text: 'Ab und zu steht ein Besiegter als Schatten auf. Gegner ringsum greifen ihn an statt dich. Dann zerspringt er und verletzt sie.',
      bei: () => 'Ab und zu steht ein Besiegter als Schatten auf. Gegner ringsum greifen ihn an statt dich. Dann zerspringt er und verletzt sie.',
      aendern(w, r, W, form) { w.schatten = eigen(r, W, 34) * (RUHIG[form] || 1); w.lockkreis = 155 * (1 + W.weite); w.schattendauer = 2.2 * (1 + W.dauer); w.linsentakt = 4.5 * (1 - W.zaubertempo); },
      zeilen: w => [['Schaden', f0(w.schatten)], ['Umkreis', f0(w.lockkreis)], ['Dauer', s(w.schattendauer)], ['Höchstens alle', s(w.linsentakt)]]
    },
    erntelinse: {
      name: 'Erntelinse', text: 'Manche Besiegte lassen eine Seele liegen. Sammelst du sie, wird der Zauber für diese Nacht stärker. Anführer lassen immer eine große liegen, die dich heilt.',
      bei: () => 'Manche Besiegte lassen eine Seele liegen. Jede, die du holst, macht ihn für diese Nacht stärker. Ist er voll, heilen sie dich.',
      aendern(w, r, W) { w.ernte = ERNTE.je; w.linsentakt = 4 * (1 - W.zaubertempo); },
      zeilen: w => [['Schaden je Seele', '+' + prozent(w.ernte)], ['Höchstens', '+' + prozent(w.ernte * ERNTE.zahl)]]
    },
    risslinse: {
      name: 'Risslinse', text: 'Wo der Zauber trifft, springt der Boden wie Glas und bricht kurz darauf noch einmal auf.',
      bei: () => 'Wo er trifft, springt der Boden wie Glas. Kurz darauf bricht er noch einmal auf und verletzt alle, die darauf stehen.',
      aendern(w, r, W, form) { w.riss = eigen(r, W, 26) * (RUHIG[form] || 1); w.risskreis = 105 * (1 + W.weite); w.linsentakt = 2 * (1 - W.zaubertempo); },
      zeilen: w => [['Schaden', f0(w.riss)], ['Umkreis', f0(w.risskreis)], ['Alle', s(w.linsentakt)]]
    },
    rankenlinse: {
      name: 'Rankenlinse', text: 'Ein gläserner Rosenbusch hält Gegner fest. Er wächst mit jedem, der darin fällt.',
      bei: () => 'Wo er trifft, schießt ein gläserner Rosenbusch auf. Er hält alle darin fest und wächst mit jedem, der darin fällt.',
      aendern(w, r, W) { w.ranken = eigen(r, W, 3); w.rankenkreis = 82 * (1 + W.weite); w.rankendauer = 5 * (1 + W.dauer); w.linsentakt = 7 * (1 - W.zaubertempo); },
      zeilen: w => [['Umkreis', f0(w.rankenkreis) + ' bis ' + f0(w.rankenkreis * BUSCH.hoechst)], ['Dauer', s(w.rankendauer)], ['Alle', s(w.linsentakt)]]
    },
    katalyselinse: {
      name: 'Katalyselinse', text: 'Treffer aller Zauber färben Gegner in ihrem Element. Trifft dieser Zauber eine fremde Farbe, zerspringt sie, und beide Wirkungen springen auf die Nachbarn.',
      bei: () => 'Jeder Zauber färbt, wen er trifft. Trifft dieser eine fremde Farbe, zerspringt sie, und beide Wirkungen springen auf die Nachbarn.',
      aendern(w, r, W, form) { w.katalyse = eigen(r, W, 13) * (RUHIG[form] || 1); w.farbweite = FARBE.weit * (1 + W.weite); w.linsentakt = 1.1 * (1 - W.zaubertempo); },
      zeilen: w => [['Schaden je Farbe', f0(w.katalyse)], ['Umkreis', f0(w.farbweite)], ['Höchstens alle', s(w.linsentakt)]]
    },
    essenzlinse: {
      name: 'Essenzlinse', text: 'Treffer aller Zauber färben Gegner in ihrem Element. Dieser Zauber verbraucht alle Farben an ihnen und schlägt je Farbe härter zu.',
      bei: () => 'Jeder Zauber färbt, wen er trifft. Dieser verbraucht alle Farben am Gegner und schlägt je Farbe härter zu, auch für seine eigene.',
      aendern(w) { w.essenz = 0.25; },
      zeilen: w => [['Je Farbe', '+' + prozent(w.essenz) + ' Schaden']]
    },
    elementlinse: {
      name: 'Elementlinse', text: 'Wen der Zauber trifft, der nimmt kurz mehr Schaden von allem, was sein Element hat.',
      bei: form => 'Wen er trifft, der nimmt kurz mehr Schaden durch ' + Zb.ELEMENTE[Zb.FORMEN[form].element].name + ', von ihm und von jedem anderen Zauber.',
      aendern(w, r, W) { w.anfaellig = MEHR; w.anfaelligdauer = ANFAELLIG / 30 * (1 + W.dauer); },
      zeilen: w => [['Schaden', '+' + prozent(w.anfaellig)], ['Dauer', s(w.anfaelligdauer)]]
    }
  };
  const LISTE = Object.keys(LINSEN); for (const id of LISTE) LINSEN[id].id = id;
  // Linsen kann man sich durch Taten verdienen lassen, nie durch Gold. ab: [Zähler in der Bilanz, wie viel, was zu tun ist]. In der Testphase trägt keine ein ab
  const offen = P => LISTE.filter(l => !LINSEN[l].ab || P.bilanz[LINSEN[l].ab[0]] >= LINSEN[l].ab[1]);

  // ---------- Takt ----------
  // Die Zeit bis zum nächsten Einsatz. S.folge zählt alle bisherigen: Daran hängt, wohin der nächste geht
  function pause(S, w, id) { S.folge[id] = (S.folge[id] || 0) + 1; return w.takt; }
  // Fast jede Linse hat ihren eigenen Takt, S.seelen zählt die Schritte bis zum nächsten Geist
  function nebenher(S, w, id) {
    if (S.seelen[id] > 0) S.seelen[id]--;
    if (w.eilig && S.takt[id] > 0 && S.wirkungen.some(p => p.art === 'blase' && p.id === id)) S.takt[id] = Math.max(0, S.takt[id] - DT * WIEDER);
    if (w.bann || w.strudel || w.berst || w.funke || w.linsentakt) { const k = 'linse:' + id; S.takt[k] = Math.max(-2, (S.takt[k] == null ? 1.5 : S.takt[k]) - DT); }
  }

  // ---------- Bannlinse ----------
  // Trifft der Zauber, flammt dort ein Pentagramm auf, wenn sein Takt um ist. Es wartet kurz auf ein Gedränge und zählt nur, wer nach
  // dem Treffer noch steht, damit es nicht ins Leere geht. n: wie viele er gerade trifft. Rund um die Zauberin geht es mit ihr
  function einschlag(S, w, id, x, y, n, mit) {
    const k = 'linse:' + id; if (n && w.funke) funken(S, w, id, x, y); if (n && w.vergilt) vergelten(S, id, w); if (n && w.linsentakt && S.takt[k] <= 0) for (const was in TRIFFT) if (w[was] && TRIFFT[was](S, w, id, x, y, mit)) { S.takt[k] = w.linsentakt; return; }
    if (!w.bann || !n || S.takt[k] == null || S.takt[k] > 0) return;
    let da = 0; imKreis(x, y, w.bannkreis * 0.95, () => { da++; }); if (!da || (da < 4 && S.takt[k] > -1)) return;
    S.takt[k] = w.banntakt; G.Wirken.dazu(S, 'bann', id, { x, y, r: w.bannkreis, rest: 0.5, dauer: 0.5, folgt: !!mit });
  }

  // ---------- Strudellinse ----------
  const offenerStrudel = (S, id) => S.wirkungen.find(p => p.art === 'strudel' && p.id === id && !p.folgt && p.rest > 0.1);
  // Zieht einen Gegner ein Stück zu (x, y) hin, höchstens bis auf den Abstand nah
  function ziehen(e, x, y, v, nah) {
    const dx = x - e.x, dy = y - e.y, d = laenge(dx, dy); if (e.art === 'engel' || d <= nah) return;
    const k = Math.min(d - nah, v * DT * (e.elite ? 0.3 : 1)) / d; e.x += dx * k; e.y += dy * k;
  }
  // Was sich über das Feld bewegt, nimmt den Sog mit, zieht aber niemanden bis zur Zauberin
  function tragen(S, p, w, x = p.x, y = p.y) { if (w.sog === 'traegt' && !p.klein) imKreis(x, y, w.radius + 75 * (1 + S.W.weite), e => { const d = laenge(e.x - S.x, e.y - S.y); if (d > 75 || laenge(x - S.x, y - S.y) > d) ziehen(e, x, y, 125, Math.max(16, w.radius * 0.25)); }); }
  // Alle anderen öffnen kurz vor dem Einsatz einen Strudel, damit der Zauber hineinschlägt. Nur wer Gegner sucht, wartet damit auf sie
  function strudeln(S, w, id, ev) {
    const k = 'linse:' + id; if (!w.strudel || w.sog === 'traegt' || S.takt[k] > 0) return;
    const auf = mehr => { S.takt[k] = w.strudeltakt; G.Wirken.dazu(S, 'strudel', id, Object.assign({ rest: w.strudeldauer, dauer: w.strudeldauer }, mehr)); ev.push({ a: 'strudel' }); };
    if (w.sog === 'ringsum') { const r = reichweite(w); auf({ r: r + 100, nah: Math.min(130, r * 0.6), folgt: true }); return; }
    // voraus: dorthin, wohin er gleich zielt
    if (w.sog === 'voraus') { const r = id === 'sonnenuhr' ? G.Wirken.richtung(S, w, id) : G.Wirken.vorn(S), x = S.x + Math.cos(r) * 170, y = S.y + Math.sin(r) * 170; auf({ x, y, r: w.strudelkreis }); return; }
    const o = w.form === 'donnerkeil' || w.form === 'sternenfall' ? zuSehen(S, w.form === 'donnerkeil' ? 620 : 220).reduce((a, e) => !a || e.leben > a.leben ? e : a, null) : gedraenge(S, 1, w.strudelkreis, 340)[0]; if (!o) return;
    auf({ x: o.x, y: o.y, r: w.strudelkreis });
  }

  // ---------- Seelenlinse ----------
  // Der Geist wirkt den Grundzauber noch einmal im Kleinen, auch wenn der sich schon entwickelt hat. x, y: dort steht der Gegner e,
  // a: Richtung von der Zauberin weg, d: Faktor der Wirkungsdauer, w: siehe geistwerte
  const mini = (S, art, id, x, y, rest, mehr) => G.Wirken.dazu(S, art, id, Object.assign({ x, y, rest, dauer: rest, klein: true, fest: true }, mehr));
  const GEIST = {
    feuerball: { text: 'explodiert er.', los(S, w, id, x, y) { mini(S, 'ball', id, x, y, 0.05, { zx: x, zy: y }); } },
    kettenblitz: { text: 'springen von ihm Blitze weiter.', los(S, w, id, x, y, a, d, e, ev) { G.Wirken.kette(S, w, id, e, [[x, y]], ev); } },
    weihwasser: { text: 'zerfließt er zu Weihwasser.', los(S, w, id, x, y, a, d) { mini(S, 'becken', id, x, y, 1.6 * d); } },
    geisterklinge: { text: 'schlägt er rundum zu.', los(S, w, id, x, y, a) { for (const k of [0, 1]) mini(S, 'hieb', id, x, y, 0.22, { w: a + k * Math.PI, seite: k ? -1 : 1, warte: k * 0.1, los: false }); } },
    feuerwalze: { text: 'rollt er als zwei kleine Walzen weiter.', los(S, w, id, x, y, a, d) { for (const k of [-0.5, 0.5]) mini(S, 'walze', id, x, y, 1.6 * d, { vx: Math.cos(a + k) * 145, vy: Math.sin(a + k) * 145, t: 0.2 }); } },
    flutwelle: { text: 'rollt er als kleine Woge los.', los(S, w, id, x, y, a, d) { mini(S, 'flut', id, x, y, d, { vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, traf: [] }); } },
    sonnenuhr: { text: 'vergeht er in drei kleinen Sonnen.', los(S, w, id, x, y, a, d, e) { for (const k of [-1, 0, 1]) mini(S, 'sonne', id, x, y, 0.8 * d, G.Wirken.sonne(a + k * 0.5, k + 1, w, e)); } },
    mondsichel: { text: 'wirft er eine kleine Sichel, die zu dir zurückkehrt.', los(S, w, id, x, y, a) { mini(S, 'sichel', id, x, y, 3, { vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, t: 0.4, zurueck: false, traf: [] }); } },
    frostwelle: { text: 'löst er eine kleine Frostwelle aus.', los(S, w, id, x, y, a, d, e, ev) { mini(S, 'welle', id, x, y, 1, { r: 0 }); ev.push({ a: 'welle' }); } },
    eispanzer: { text: 'zerspringt er in Splitter.', los(S, w, id, x, y) { G.Wirken.splittern(S, id, x, y, 6, { rest: 0.4, durch: 2, klein: true }); } },
    gewitterwolke: { text: 'wird er zu einer kleinen Wolke.', los(S, w, id, x, y, a, d) { mini(S, 'wolke', id, x, y, 1.6 * d); } },
    sonnenrad: { text: 'wird er zu einem kleinen Sonnenrad.', los(S, w, id, x, y, a, d) { mini(S, 'rad', id, x, y, d, { w: a, sinn: 1 }); } }
  };
  // Die Werte, mit denen ein Geist wirkt: der Grundzauber, kleiner, aber so stark, wie es zur Stufe passt
  function geistwerte(id, rang, W) {
    const w = Zb.werte(id, Math.min(rang, Zb.REIF), W, null); w.schaden *= 0.8 * Math.pow(1.24, Math.max(0, rang - Zb.REIF)); w.radius *= 0.6; if (w.bogen) w.bogen = 180;
    for (const [k, t] of [['anzahl', 2], ['ziele', 3], ['spruenge', 2]]) if (w[k]) w[k] = Math.ceil(w[k] / t);
    return w;
  }
  // Ist der Takt um, steigt der Nächste, den der Zauber besiegt, als Geist auf
  function beseelen(S, e, ev) {
    const id = e.von, w = S.W.zauber[id]; if (!w || !w.seelentakt || S.seelen[id] > 0 || S.wirkungen.filter(p => p.wirkt).length >= HOECHSTENS.geister) return;
    if (G.Wirken.jaeger(S, id, e.x, e.y, { wirkt: true, bild: 'geist' })) { S.seelen[id] = Math.round(w.seelentakt / DT); ev.push({ a: 'seele', x: e.x, y: e.y }); }
  }
  function geistWirkt(S, id, z, ev) { const w = S.W.geist[id]; if (w) GEIST[id].los(S, w, id, z.x, z.y, Math.atan2(z.y - S.y, z.x - S.x), 1 + S.W.dauer, z, ev); }

  // ---------- Berstlinse ----------
  // Ist der Takt um, zerspringt der Nächste, den der Zauber besiegt, wenn jemand nahe genug steht. Wer so stirbt, zerspringt nicht auch noch
  function bersten(S, e) {
    const id = e.von, w = S.W.zauber[id], k = 'linse:' + id; if (!w || !w.berst || e.geborsten || S.takt[k] > 0) return;
    let da = 0; imKreis(e.x, e.y, w.berstkreis, g => { if (g.leben > 0) da++; }); if (!da) return;
    S.takt[k] = w.bersttakt; G.Wirken.dazu(S, 'berst', id, { x: e.x, y: e.y, r: w.berstkreis, rest: 0.1, dauer: 0.1 });
  }

  // ---------- Siegellinse ----------
  // e.siegel: je Zauber, wie viele Siegel der Gegner trägt und wie viel Schaden darin steckt
  function siegeln(S, e, menge, w, id, ev) {
    if (e.leben <= 0) return;
    const l = e.siegel || (e.siegel = {}), a = l[id] || (l[id] = [0, 0]); a[0]++; a[1] += menge; if (a[0] < SIEGEL) return;
    delete l[id]; ev.push({ a: 'siegel', x: e.x, y: e.y, r: e.r, id }); F.schaden(S, e, a[1] * w.siegel / (S.segen.wut ? 1.5 : 1), id, ev, { nach: true });
  }

  // ---------- Glutlinse ----------
  // S.ladung: je Zauber, wie viele Funken in ihm stecken. Bei der Vergeltungslinse: ob noch ein eingesteckter Treffer offen ist
  function aufgesammelt(S) { for (const id in S.W.zauber) if (S.W.zauber[id].funke) S.ladung[id] = Math.min(FUNKEN.zahl, (S.ladung[id] || 0) + 1); }
  // Trifft der Zauber, springen alle Funken von dort los, jeder auf einen anderen. Sind es mehr Funken als Gegner, bekommt mancher mehrere
  function funken(S, w, id, x, y) {
    const k = 'linse:' + id, n = S.ladung[id] || 0; if (!n || S.takt[k] > 0) return;
    const l = nachbarn(x, y, FUNKEN.weit, n, []); if (!l.length) return; S.takt[k] = w.funkentakt; S.ladung[id] = 0;
    for (let i = 0; i < n; i++) { const e = l[i % l.length], rest = 0.12 + laenge(e.x - x, e.y - y) / 700 + i * 0.012; G.Wirken.dazu(S, 'glutfunke', id, { x, y, vonx: x, vony: y, nr: e.nr, zx: e.x, zy: e.y, rest, dauer: rest, bogen: 18 + i % 3 * 10 }); }
  }

  // ---------- Vergeltungslinse ----------
  const vergeltend = S => Object.keys(S.W.zauber).filter(id => S.W.zauber[id].vergilt), inNot = S => S.leben < S.W.leben * NOT.unter && vergeltend(S).length > 0;
  // Was von einem Treffer durchkommt. Nur was unter die Hälfte ihres Lebens geht, hält die Rüstung ab. Es gibt sie nur einmal, egal wie viele Vergeltungslinsen da sind
  function ruestung(S, menge, ev) {
    const frei = Math.max(0, S.leben - S.W.leben * NOT.unter), l = vergeltend(S); if (!l.length || menge <= frei) return menge;
    for (const id of l) S.ladung[id] = 1; ev.push({ a: 'gepanzert', x: S.x, y: S.y }); return frei + (menge - frei) * (1 - NOT.ruestung);
  }
  // Der erste Zauber, der danach trifft, gibt es zurück. Ein eingesteckter Treffer ist genau eine Welle
  function vergelten(S, id, w) { if (!S.ladung[id]) return; for (const i of vergeltend(S)) S.ladung[i] = 0; G.Wirken.dazu(S, 'vergeltung', id, { r: w.vergiltkreis, rest: 0.05, dauer: 0.05 }); }

  // ---------- Was ein Treffer auslöst ----------
  // Je Linse, erkannt an ihrem Wert. x, y: wo der Zauber gerade trifft, mit: rund um die Zauberin. true: Es ging los, der Takt beginnt neu
  const lebt = (S, nr) => S.gegner.find(e => e.nr === nr && e.leben > 0) || null;
  const beim = (S, x, y, mit) => mit ? F.naechste(S, 1, 330)[0] || null : nachbarn(x, y, 200, 1, [])[0] || null;   // der Nächste an der Stelle, rund um die Zauberin der Nächste an ihr
  const TRIFFT = {
    blase(S, w, id, x, y) { G.Wirken.dazu(S, 'blase', id, { x, y, r: w.blase, rest: w.blasendauer, dauer: w.blasendauer }); return true; },
    murmel(S, w, id, x, y, mit) { const e = beim(S, x, y, mit); if (!e) return false; G.Wirken.dazu(S, 'murmel', id, { x: e.x, y: e.y, vx: 0, vy: 0, r: KUGEL.r, n: 0, ziel: 0, traf: [e.nr], rest: 8, dauer: 8, fort: 0 }); return true; },
    jagd(S, w, id, x, y, mit) {
      const e = beim(S, x, y, mit); if (!e) return false; const rest = LICHT.dauer * (1 + S.W.dauer);
      G.Wirken.dazu(S, 'licht', id, { x: e.x, y: e.y, vx: 0, vy: 0, r: 12, n: 0, ziel: 0, traf: [], rest, dauer: rest }); return true;
    },
    faden(S, w, id, x, y, mit) {
      const e = beim(S, x, y, mit), l = e ? nachbarn(e.x, e.y, w.fadenweite, FADEN.zahl, []) : []; if (l.length < 2) return false;
      const bund = S.nr++; for (const g of l) g.faden = bund; G.Wirken.dazu(S, 'faden', id, { x: e.x, y: e.y, bund, zuckt: 0, rest: w.fadendauer, dauer: w.fadendauer }); return true;
    },
    riss(S, w, id, x, y, mit) {
      const e = mit ? beim(S, x, y, mit) : null; if (mit && !e) return false; if (e) { x = e.x; y = e.y; }
      let da = false; imKreis(x, y, w.risskreis, () => { da = true; return true; }); if (!da) return false; G.Wirken.dazu(S, 'riss', id, { x, y, r: w.risskreis, rest: 0.65, dauer: 0.65 }); return true;
    },
    ranken(S, w, id, x, y, mit) {
      const e = beim(S, x, y, mit); if (!e || S.wirkungen.some(p => p.art === 'busch' && p.id === id)) return false;
      G.Wirken.dazu(S, 'busch', id, { x: e.x, y: e.y, r: w.rankenkreis, rest: w.rankendauer, dauer: w.rankendauer }); return true;
    }
  };

  // ---------- Zeitlinse und Rankenlinse: was bremst ----------
  // Liefert, welcher Teil seines Tempos einem Gegner oder Dorn gerade bleibt. null, solange weder Blase noch Busch da ist
  function zonen(S) {
    const l = S.wirkungen.filter(p => (p.art === 'blase' || p.art === 'busch') && p.rest > 0); if (!l.length) return null;
    return (o, dorn) => { let f = 1; for (const p of l) if (laenge(o.x - p.x, o.y - p.y) < p.r) f = Math.min(f, ZAEH[p.art][dorn ? 'dorn' : o.art === 'engel' ? 'engel' : o.elite ? 'elite' : 'alle']); return f; };
  }
  // Berührt eine Wirkung die Blase ihres Zaubers? Was geradeaus wirkt oder um die Zauberin kreist, zählt mit seiner Reichweite
  const inBlase = (S, p, w) => S.wirkungen.some(b => b.art === 'blase' && b.id === p.id && b.rest > 0 && laenge(b.x - p.x, b.y - p.y) < b.r + (p.vx != null ? 0 : p.art === 'zeiger' ? 170 : w.kreis || w.radius));

  // ---------- Fadenlinse ----------
  // Wird einer im Bund getroffen, spüren es die anderen zum Teil mit. Nachbrennen ist kein Treffer. Mitgefühltes springt nicht noch einmal weiter
  function mitfuehlen(S, e, menge, ev) {
    const p = S.wirkungen.find(q => q.art === 'faden' && q.bund === e.faden), w = p && S.W.zauber[p.id]; if (!w || !w.faden) { delete e.faden; return; }
    p.zuckt = S.zeit; for (const g of S.gegner) if (g !== e && g.faden === p.bund && g.leben > 0) F.schaden(S, g, menge * w.faden, p.id, ev, { nach: true, faden: true });
  }

  // ---------- Schattenlinse ----------
  // Ist der Takt um, steht der Nächste, den der Zauber besiegt, als Schatten auf, wenn genug ringsum stehen
  function auferstehen(S, e, ev) {
    const id = e.von, w = S.W.zauber[id], k = 'linse:' + id; if (!w || !w.schatten || e.elite || S.takt[k] > 0) return;
    let da = 0; imKreis(e.x, e.y, w.lockkreis, g => { if (g.leben > 0) da++; }); if (da < (S.takt[k] > -1 ? 4 : 1)) return;
    S.takt[k] = w.linsentakt; G.Wirken.dazu(S, 'schatten', id, { x: e.x, y: e.y, r: w.lockkreis, bild: e.art, rest: w.schattendauer, dauer: w.schattendauer }); ev.push({ a: 'schatten', x: e.x, y: e.y });
  }
  // Wen lockt gerade ein Schatten? Liefert zu einem Gegner den nächsten, sonst null. Anführer, Wächter und der Endgegner fallen nicht darauf herein
  function lockt(S) {
    const l = S.wirkungen.filter(p => p.art === 'schatten' && p.rest > 0); if (!l.length) return null;
    return e => { if (e.elite || e.art === 'engel') return null; let best = null, nah = 1e9; for (const p of l) { const d = laenge(e.x - p.x, e.y - p.y); if (d < p.r && d < nah) { nah = d; best = p; } } return best; };
  }

  // ---------- Erntelinse ----------
  // S.ladung: je Zauber, wie viele Seelen er schon hat. Manche Besiegte lassen eine liegen, ein Anführer immer eine große, egal wer ihn besiegt hat
  function ernten(S, e) {
    const faehrt = id => S.W.zauber[id] && S.W.zauber[id].ernte;
    if (e.elite) { const id = faehrt(e.von) ? e.von : Object.keys(S.W.zauber).find(faehrt); if (id) G.Funde.fund(S, 'seele', e.x, e.y - 14, ERNTE.gross).von = id; return; }
    const id = e.von, k = 'linse:' + id; if (!faehrt(id) || S.takt[k] > 0) return; S.takt[k] = S.W.zauber[id].linsentakt; G.Funde.fund(S, 'seele', e.x, e.y - 8, 1).von = id;
  }
  function geerntet(S, f, ev) {
    const id = f.von, gross = f.n >= ERNTE.gross, w = S.W.zauber[id], voll = !w || !w.ernte || S.ladung[id] >= ERNTE.zahl, heilt = gross ? ERNTE.leben : voll ? ERNTE.schluck : 0;
    if (!voll) S.ladung[id] = Math.min(ERNTE.zahl, (S.ladung[id] || 0) + f.n); if (heilt) G.Funde.heilen(S, S.W.leben * heilt);
    ev.push({ a: 'ernte', x: S.x, y: S.y, id, gross, n: Math.round(S.W.leben * heilt) });
  }
  const reife = (S, id, w) => w.ernte ? 1 + w.ernte * (S.ladung[id] || 0) : 1;   // um so viel stärker trifft er schon

  // ---------- Farben: Katalyselinse, Essenzlinse, Elementlinse ----------
  // e.farben: je Element, bis zu welchem Zeitschritt der Gegner davon gefärbt ist. Es gibt sie nur, solange eine der beiden Linsen steckt (S.W.farbig)
  const farben = (S, e) => e.farben ? Object.keys(e.farben).filter(f => e.farben[f] > S.zeit) : [];
  // Vor dem Treffer: Was macht ihn härter? von: der Zauber, element: was gerade trifft
  function haerter(S, e, menge, von, element, w, m, ev) {
    if (e.anfaellig && e.anfaellig[element] > S.zeit) menge *= 1 + MEHR;
    if (!w || !w.essenz || m.nach) return menge;
    const l = farben(S, e); if (!l.length) return menge; e.farben = {}; if (l.length > 1) ev.push({ a: 'essenz', x: e.x, y: e.y, r: e.r, farben: l }); return menge * (1 + w.essenz * l.length);
  }
  // Nach dem Treffer: färben, anfällig machen, zerspringen lassen
  function faerben(S, e, von, element, w, m, ev) {
    if (m.nach || !Zb.ELEMENTE[element]) return;
    if (w && w.katalyse && S.takt['linse:' + von] <= 0) katalysieren(S, e, von, Zb.ZAUBER[von].element, w, ev);
    if (S.W.farbig && e.leben > 0) (e.farben || (e.farben = {}))[element] = S.zeit + FARBE.haelt;
    if (w && w.anfaellig && e.leben > 0) (e.anfaellig || (e.anfaellig = {}))[Zb.ZAUBER[von].element] = S.zeit + Math.round(w.anfaelligdauer * 30);
  }
  // Eine fremde Farbe zerspringt, ihre Wirkung und die eigene springen auf die Nachbarn. Kommt eine Weile keine, springt nur die eigene, und schwächer
  function katalysieren(S, e, von, eigene, w, ev) {
    const k = 'linse:' + von, fremd = farben(S, e).filter(f => f !== eigene).sort((a, b) => e.farben[b] - e.farben[a])[0]; if (!fremd && S.takt[k] > -0.5) return;
    let l = nachbarn(e.x, e.y, w.farbweite, FARBE.nachbarn, [e.nr]); if (!l.length && e.leben > 0) l = [e]; if (!l.length) return;   // steht niemand daneben, trifft es ihn selbst
    S.takt[k] = w.linsentakt; if (fremd) delete e.farben[fremd]; const wirken = fremd ? [eigene, fremd] : [eigene];
    ev.push({ a: 'katalyse', x: e.x, y: e.y, farben: wirken, zu: l.map(g => [g.x, g.y]) });
    for (const g of l) for (const f of wirken) { const wirkt = FARBWIRKUNG[f]; F.schaden(S, g, w.katalyse * (wirkt.mal || 1) * (fremd ? 1 : FARBE.allein), von, ev, { nach: true, farbe: f, bringt: wirkt, x: e.x, y: e.y }); }
  }

  // ---------- Was sie ins Feld setzen ----------
  const ohneStoss = w => Object.assign({}, w, { stoss: 0 });
  const LAUF = {
    blase() {},   // was sie bremst, fragt zonen ab, was sie beschleunigt, wirken.js
    murmel(S, p, w, ev) {   // springt geradewegs von einem zum anderen, am liebsten zu einem, den sie noch nicht getroffen hat
      const knall = () => { p.rest = 0; const r = KUGEL.knall * (1 + S.W.weite); ev.push({ a: 'murmel', x: p.x, y: p.y, r, id: p.id }); imKreis(p.x, p.y, r, e => { F.schaden(S, e, (w.murmel || 0) * (1 + KUGEL.wuchs * p.n), p.id, ev, { wirkt: ohneStoss(w) }); }); }, letzter = p.traf[p.traf.length - 1];
      if (p.fort > 0) { p.fort -= DT; p.x += p.vx * DT; p.y += p.vy * DT; return; }
      let z = lebt(S, p.ziel); if (!z) { const l = nachbarn(p.x, p.y, KUGEL.weit, 20, p.traf.slice(-4)); z = l.find(e => laenge(e.x - p.x, e.y - p.y) >= KUGEL.nah) || l[l.length - 1] || nachbarn(p.x, p.y, KUGEL.weit, 1, [letzter])[0] || lebt(S, letzter); if (!z || laenge(z.x - p.x, z.y - p.y) > KUGEL.weit + 60) { knall(); return; } p.ziel = z.nr; }
      if (z.nr === letzter && !p.vorbei) { p.vorbei = true; p.fort = 0.2; const a = p.n * 2.4, v = KUGEL.tempo * 0.7; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; return; }   // ganz allein: Sie prallt ab und kehrt zu ihm zurück
      const dx = z.x - p.x, dy = z.y - p.y, d = laenge(dx, dy) || 1, v = KUGEL.tempo * (1 + 0.14 * p.n), s = Math.min(d, v * DT); p.vx = dx / d * v; p.vy = dy / d * v; p.x += dx / d * s; p.y += dy / d * s;
      if (d - s > z.r * 0.6) return;
      F.schaden(S, z, (w.murmel || 0) * (1 + KUGEL.wuchs * p.n), p.id, ev, { wirkt: ohneStoss(w) }); p.n++; p.r = KUGEL.r + KUGEL.waechst * p.n; p.traf.push(z.nr); p.ziel = 0; p.vorbei = false; ev.push({ a: 'prall', x: p.x, y: p.y, id: p.id });
      if (p.n > KUGEL.prall) knall();
    },
    licht(S, p, w, ev) {   // kriecht zum Stärksten im Bild und bleibt bei ihm, bis er fällt
      let z = lebt(S, p.ziel); if (!z) { z = zuSehen(S).reduce((a, e) => !a || e.leben > a.leben ? e : a, null); p.ziel = z ? z.nr : 0; }
      if (z) { const dx = z.x - p.x, dy = z.y - p.y, d = laenge(dx, dy) || 1; p.vx = dx / d * LICHT.tempo; p.vy = dy / d * LICHT.tempo; } p.x += p.vx * DT; p.y += p.vy * DT;
      imKreis(p.x, p.y, p.r, e => { if (e === z || p.traf.includes(e.nr)) return; p.traf.push(e.nr); if (p.n < LICHT.satt) { p.n++; p.r += 1.3; } F.schaden(S, e, (w.jagd || 0) * 0.5, p.id, ev, { wirkt: ohneStoss(w) }); });
      if (p.rest > 0 && (!z || laenge(z.x - p.x, z.y - p.y) > z.r + p.r * 0.5)) return;
      p.rest = 0; const r = (w.jagdkreis || 0) + 3 * p.n; ev.push({ a: 'jagd', x: p.x, y: p.y, r, id: p.id }); imKreis(p.x, p.y, r, e => { F.schaden(S, e, (w.jagd || 0) * (1 + LICHT.wuchs * p.n), p.id, ev, { wirkt: ohneStoss(w) }); });
    },
    faden(S, p) {   // hält, solange noch zwei daran hängen
      const l = S.gegner.filter(e => e.faden === p.bund && e.leben > 0); if (l.length < 2) p.rest = 0; else { p.x = l.reduce((a, e) => a + e.x, 0) / l.length; p.y = l.reduce((a, e) => a + e.y, 0) / l.length; }
      if (p.rest <= 0) for (const e of l) delete e.faden;
    },
    schatten(S, p, w, ev) {
      if (p.rest > 0) return; ev.push({ a: 'schattenbruch', x: p.x, y: p.y, r: p.r, id: p.id });
      imKreis(p.x, p.y, p.r, e => { F.schaden(S, e, w.schatten || 0, p.id, ev, { wirkt: ohneStoss(w) }); });
    },
    riss(S, p, w, ev) {
      if (p.rest > 0) return; ev.push({ a: 'aufbruch', x: p.x, y: p.y, r: p.r, id: p.id });
      imKreis(p.x, p.y, p.r, e => { F.schaden(S, e, w.riss || 0, p.id, ev, { wirkt: ohneStoss(w) }); });
    },
    busch(S, p, w, ev) {   // hält fest, siehe zonen. Die Dornen ritzen nur
      if (p.t < 0.5) return; p.t = 0; imKreis(p.x, p.y, p.r, e => { F.schaden(S, e, w.ranken || 0, p.id, ev, { wirkt: ohneStoss(w) }); });
    },
    glutfunke(S, p, w, ev) {   // springt im Bogen auf seinen Gegner. Fällt der vorher, verglüht er dort
      const e = S.gegner.find(g => g.nr === p.nr), q = 1 - Math.max(0, p.rest) / p.dauer; if (e) { p.zx = e.x; p.zy = e.y; }
      p.x = p.vonx + (p.zx - p.vonx) * q; p.y = p.vony + (p.zy - p.vony) * q - Math.sin(q * Math.PI) * p.bogen;
      if (p.rest > 0 || !e || e.leben <= 0 || !w.funke) return;
      F.schaden(S, e, w.funke, p.id, ev, { wirkt: Object.assign({}, w, { stoss: 0 }) }); ev.push({ a: 'glutfunke', x: e.x, y: e.y, id: p.id });
    },
    vergeltung(S, p, w, ev) {
      p.x = S.x; p.y = S.y; if (p.rest > 0) return;
      ev.push({ a: 'vergolten', x: p.x, y: p.y, r: p.r }); imKreis(p.x, p.y, p.r, e => { F.schaden(S, e, w.vergilt || 0, p.id, ev, { nach: true, farbe: 'vergeltung' }); });
    },
    berst(S, p, w, ev) {   // glüht kurz auf, dann fliegen die Scherben
      if (p.rest > 0) return;
      imKreis(p.x, p.y, p.r, e => { if (e.leben <= 0) return; F.schaden(S, e, w.berst || 0, p.id, ev, { wirkt: w, x: p.x, y: p.y }); if (e.leben <= 0) e.geborsten = true; });
      ev.push({ a: 'berst', x: p.x, y: p.y, r: p.r, id: p.id });
    },
    bann(S, p, w, ev) {   // zeichnet sich erst in den Boden und bricht dann aus
      if (p.folgt) { p.x = S.x; p.y = S.y; }
      if (p.rest > 0) return;
      imKreis(p.x, p.y, p.r, e => { F.schaden(S, e, w.bann || 0, p.id, ev, { wirkt: w }); stossen(e, S.x, S.y, Math.max(50, p.r + 30 - laenge(e.x - p.x, e.y - p.y))); });
      ev.push({ a: 'bann', x: p.x, y: p.y, r: p.r, id: p.id });
    },
    strudel(S, p, w, ev) {
      if (p.folgt) { p.x = S.x; p.y = S.y; }
      imKreis(p.x, p.y, p.r * 1.15, e => { ziehen(e, p.x, p.y, 135, p.nah || 16); });
      if (p.t >= 0.4) { p.t = 0; const wirkt = Object.assign({}, w, { stoss: 0 }); imKreis(p.x, p.y, p.r, e => { F.schaden(S, e, w.strudel || 0, p.id, ev, { wirkt }); }); }
    }
  };

  // Wer im Busch fällt, lässt ihn wachsen
  function wachsen(S, e) { for (const p of S.wirkungen) if (p.art === 'busch' && p.rest > 0 && laenge(e.x - p.x, e.y - p.y) < p.r + e.r) { const w = S.W.zauber[p.id]; if (w && w.rankenkreis) p.r = Math.min(w.rankenkreis * BUSCH.hoechst, p.r + BUSCH.wuchs); } }
  // Ein Gegner ist gefallen
  function gefallen(S, e, ev) { beseelen(S, e, ev); bersten(S, e); auferstehen(S, e, ev); ernten(S, e); wachsen(S, e); }

  G.Linsen = { LINSEN, LISTE, LAUF, GEIST, HOECHSTENS, SIEGEL, FUNKEN, NOT, ZAEH, KUGEL, LICHT, FADEN, ERNTE, BUSCH, FARBE, MEHR, zonen, inBlase, lockt, mitfuehlen, geerntet, reife, haerter, faerben, farben, gefallen, offen, sogart, reichweite, pause, aufgesammelt, nebenher, einschlag, offenerStrudel, tragen, strudeln, geistwerte, geistWirkt, siegeln, ruestung, inNot };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
