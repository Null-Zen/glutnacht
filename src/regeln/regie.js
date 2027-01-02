// Regie der Nacht: ihre fünf Phasen, welche Gegner wann kommen, wie die Nacht schwerer wird, Anführer, Ereignisse und die Fenster mit ihren Wächtern.
(function (G) {
  'use strict';
  const Z = G.Zufall, F = G.Feld, { Zauber, Heldin } = G, { DT, laenge, BREITE, SICHT_X, SICHT_Y } = F;
  const SCHRITTE = 30, DAUER = 1200;    // Der Endgegner kommt nach 20 Minuten
  const MENGE = 440;                    // so viele Gegner stehen in Level 2 und 3 höchstens im Feld
  // Level 1 (vom Nutzer): Leben so viele wie welle, kommt mit den Wellen keiner mehr nach, nur noch Anführer, Wächter und Ereignisse. Bei alle ist ganz Schluss
  const GRENZE = { welle: 300, alle: 500 }, hoechstens = S => festes(S) ? GRENZE.alle : MENGE;
  const minute = S => S.zeit / SCHRITTE / 60;

  // Fünf Phasen: Jede bringt genau eine neue Art und dauert länger als die vorige. Der Anfang ist kurz, weil man ihn am häufigsten spielt.
  // mischung: Gewicht jeder Art am Anfang und am Ende der Phase
  const PHASEN = [
    { ab: 0, mischung: { daemon: [10, 10] } },
    { ab: 2, mischung: { fledermaus: [8, 8], daemon: [3, 3] } },
    { ab: 5, mischung: { daemon: [10, 8], gargoyle: [0.4, 2.2], fledermaus: [1, 1] } },
    { ab: 9, mischung: { succubus: [0.8, 1.4], daemon: [6, 6], fledermaus: [3, 3], gargoyle: [0.4, 0.8] } },
    { ab: 14, mischung: { vampir: [0.6, 4.2], daemon: [6, 5], gargoyle: [0.8, 2.4], fledermaus: [3, 3], succubus: [0.4, 0.4] } }];
  const DORNEN = 3;   // in dieser Phase sind doppelt so viele Succubi zugleich im Feld
  const phase = m => { let p = 0; while (p < PHASEN.length - 1 && m >= PHASEN[p + 1].ab) p++; return p; };
  const phasenende = p => p < PHASEN.length - 1 ? PHASEN[p + 1].ab : DAUER / 60;

  // Level 2 und 3: Wie die Nacht schwerer wird. Zwischen den Zeilen steigt alles gleichmäßig an, danach gilt die letzte weiter
  // Level 1 kennt das nicht, dort hat jede Art feste Werte, siehe FEST und WELLEN
  //  Minute, Leben, Schaden, Tempo
  const VERLAUF = [
    [0, 0.6, 0.42, 0.72],
    [1.3, 1.08, 0.9, 0.86],
    [3.2, 2.2, 1.7, 0.97],
    [5, 5.6, 2, 1],
    [7, 10.5, 2.2, 1.01],
    [12, 56, 2.7, 1.04],
    [17, 205, 3.4, 1.08],
    [21, 380, 4, 1.1]];
  // Wie voll es ist, im Zickzack: Mit jeder Phase wird es kurz leerer, dann voller als zuvor. So bleibt Luft, das Neue kennenzulernen.
  // Die erste Minute ist ruhig: Zeit, sich hinzustellen und Glut zu sammeln
  //  Minute, höchstens zugleich, neue je Welle
  const DICHTE = [[0, 8, 1.6], [1.8, 26, 3.5], [2, 14, 1], [2.3, 40, 5], [4.7, 85, 7.5], [5, 40, 2.5], [5.6, 80, 7], [8.7, 150, 10.5], [9, 60, 4], [9.7, 90, 7], [13.7, 155, 11], [14, 60, 4], [15.2, 125, 9], [19.6, 270, 18], [20, 110, 9]];
  const WELLE = 0.8;         // Sekunden zwischen zwei Wellen
  // Solange ein Wächter wach ist, kommt nur halb so viel nach (vom Nutzer). Er selbst wird nicht schwächer. Fällt er, steigt der Nachschub über so viele Sekunden wieder auf das volle Maß, statt auf einen Schlag (vom Nutzer)
  const WACHE = { hoechst: 0.6, neue: 0.5, zurueck: 20 };
  function ablesen(tafel, m) {
    let i = 1; while (i < tafel.length - 1 && m > tafel[i][0]) i++;
    const a = tafel[i - 1], b = tafel[i], k = Math.max(0, Math.min(1, (m - a[0]) / (b[0] - a[0]))); return a.map((x, j) => x + (b[j] - x) * k);
  }
  function verlauf(m) { const [, leben, schaden, tempo] = ablesen(VERLAUF, m), [, hoechst, neue] = ablesen(DICHTE, m); return { leben, schaden, tempo, hoechst, neue }; }

  // Jede Art hat eine Aufgabe: Dämonen drängen, Fledermäuse hetzen, der Gargoyle hält auf, der Succubus zwingt zum Ausweichen,
  // der Vampir zerfällt beim Sterben in Fledermäuse. Springen und stürmen dürfen nur Anführer und der Endgegner. Die Kleinen im
  // Gedränge schlagen mild zu. Hart trifft nur, wen man kommen sieht: der langsame Gargoyle, der angekündigte Dorn, Anführer, und mit „wucht“ der Sprung eines Anführers und der Ansturm des Endgegners.
  // Wann welche kommt, steht in PHASEN
  // Der Succubus wirft Dornen: pause: Sekunden dazwischen, weit: aus dieser Entfernung, dorntempo, dornkraft: Teil seiner Stärke, dornen: so viele fliegen
  // höchstens, dann warten alle, hoechst: so viele sind zugleich im Feld, in der Phase der Dornen doppelt so viele. Endgegner: pause und (halb besiegt) eile zwischen Angriffen, sturm: Tempo, dornen, ruf: wie viele
  // Das ist der Standard. Zum Testen lässt er sich umstellen (regler.js), darum lesen alle Regeln die Werte aus S.W.gegner
  const ARTEN = {
    daemon: { leben: 11, v: 54, s: 8, r: 13, glut: 1 },
    fledermaus: { leben: 6, v: 88, s: 5, r: 10, glut: 1 },
    succubus: { leben: 24, v: 53, s: 11, r: 13, glut: 3, hoechst: 2, pause: 4, weit: 360, dorntempo: 130, dornkraft: 1, dornen: 2 },
    gargoyle: { leben: 52, v: 39, s: 13, r: 18, glut: 4 },
    vampir: { leben: 48, v: 69, s: 14, r: 14, glut: 1, wucht: 1.5, zerfall: 2 },
    // Diese gibt es bisher nur in Level 1. Skelette kommen in Massen, Geister gleiten durch alle anderen hindurch, Werwölfe rennen, den Ritter hält kaum etwas auf
    skelett: { leben: 24, v: 50, s: 15, r: 12, glut: 1 },
    gespenst: { leben: 18, v: 76, s: 15, r: 12, glut: 1 },
    werwolf: { leben: 1100, v: 84, s: 44, r: 15, glut: 3 },
    ritter: { leben: 14000, v: 36, s: 56, r: 17, glut: 8 },
    // Umgefärbt (vom Nutzer): dieselbe Gestalt in anderem Glas und etwas größer, aber eine eigene, viel stärkere Art
    aschdaemon: { leben: 700, v: 54, s: 34, r: 14, glut: 2 },
    blutfledermaus: { leben: 300, v: 92, s: 26, r: 13, glut: 2 },
    lavagargoyle: { leben: 10000, v: 40, s: 50, r: 20, glut: 6 },
    fuerst: { leben: 12000, v: 70, s: 48, r: 16, glut: 4, wucht: 1.5, zerfall: 2 },
    sarg: { leben: 260, v: 0, s: 0, r: 30, glut: 1.5, takt: 1.6, zahl: 4, dauer: 45 },
    engel: { leben: 52000, v: 50, s: 28, r: 36, glut: 0, wucht: 1.6, pause: 2.4, eile: 1.6, sturm: 380, dornen: 10, ruf: 5 }
  };
  // Level 1 (vom Nutzer, 02.01.2027): Derselbe Gegner ist immer gleich stark und gleich schnell, in Minute 1 wie in Minute 19. Schwerer wird die Nacht, weil stärkere Arten kommen.
  // So stark sind hier die Arten, die es auch in den anderen Leveln gibt. Die übrigen haben ihre festen Werte schon in ARTEN
  const FEST = { daemon: { leben: 16, v: 48, s: 8 }, fledermaus: { leben: 10, v: 84, s: 9 }, succubus: { leben: 450, v: 53, s: 34 }, gargoyle: { leben: 350, v: 39, s: 36 }, vampir: { leben: 6000, v: 66, s: 38 }, engel: { v: 55, s: 95 } };
  // Ausgenommen sind Anführer, Wächter, Endgegner, Sarg und Einkreisung (vom Nutzer): Ihr Leben richtet sich nach der Stufe der Zauberin in dem Augenblick, in dem sie erscheinen. Hier steht, wie viel je Stufe.
  // kommt: wer ab welcher Minute Anführer sein kann. Die Stärkeren kündigen an, was später in Mengen kommt. waechter: einer je Fenster, ab dem vierten immer der letzte
  const JE_STUFE = {
    kommt: [{ ab: 0, wer: ['daemon', 'skelett'], leben: 45 }, { ab: 5, wer: ['gargoyle', 'vampir'], leben: 520 }, { ab: 10, wer: ['aschdaemon', 'vampir', 'lavagargoyle'], leben: 1700 }, { ab: 14, wer: ['ritter', 'fuerst'], leben: 3600 }],
    waechter: [['gargoyle', 440], ['vampir', 1100], ['aschdaemon', 900], ['lavagargoyle', 2700]], engel: 2800, sarg: 700, kreis: 200
  };
  // Die Wellen in Level 1, jede Minute eine andere (Ablauf vom Nutzer, nach Vampire Survivors). ab: Minute, mindest: so viele sollen es mindestens sein, takt: Sekunden bis zum nächsten Nachschub, er sinkt im Lauf der Nacht von 1 auf 0,1. aus: wer, mit seinem Gewicht.
  // Leben weniger als mindest, füllt der nächste Takt auf einen Schlag bis dahin auf, gemischt nach den Gewichten. Wer schnell tötet, bekommt also schnell Nachschub. Sind es genug, kommt je Takt nur einer von jeder Art der Welle, bis zur Grenze, siehe GRENZE.
  // Mühe und Macht wechseln sich ab: Neue, zähe Arten kommen zuerst in einer ruhigen Minute, danach folgt oft eine Flut schwacher (nach Mad Forest, siehe PROGRESSION.md).
  // front: dieser Teil kommt als geschlossene Masse, siehe FRONT. ecke: von zwei benachbarten Seiten zugleich, die beiden anderen bleiben offen. zug: [Art, wie viele, wie oft, Sekunden dazwischen], siehe ziehen
  const WELLEN = [[
    { ab: 0, mindest: 8, takt: 1, aus: { daemon: 1 } },
    { ab: 1, mindest: 22, takt: 0.95, aus: { daemon: 1 } },
    { ab: 2, mindest: 32, takt: 0.9, aus: { fledermaus: 3, daemon: 1 }, zug: ['fledermaus', 20, 3, 4] },
    { ab: 3, mindest: 45, takt: 0.85, aus: { fledermaus: 2, daemon: 1 } },
    { ab: 4, mindest: 70, takt: 0.8, aus: { skelett: 3, daemon: 1 }, front: 0.5 },
    { ab: 5, mindest: 45, takt: 0.75, aus: { skelett: 3, gespenst: 1 } },
    { ab: 6, mindest: 45, takt: 0.7, aus: { skelett: 4, gespenst: 1, gargoyle: 1 } },
    { ab: 7, mindest: 90, takt: 0.65, aus: { fledermaus: 3, gespenst: 1 }, zug: ['fledermaus', 45, 4, 12] },
    { ab: 8, mindest: 150, takt: 0.6, aus: { skelett: 20, daemon: 10, gargoyle: 1 }, front: 0.7 },
    { ab: 9, mindest: 45, takt: 0.55, aus: { gargoyle: 2, gespenst: 4, succubus: 1 } },
    { ab: 10, mindest: 70, takt: 0.5, aus: { aschdaemon: 2, blutfledermaus: 1 } },
    { ab: 11, mindest: 280, takt: 0.45, aus: { skelett: 1 }, front: 0.8, ecke: true },
    { ab: 12, mindest: 220, takt: 0.4, aus: { aschdaemon: 6, gargoyle: 2, succubus: 1 } },
    { ab: 13, mindest: 260, takt: 0.35, aus: { gespenst: 3, werwolf: 1 }, front: 0.5, zug: ['gespenst', 60, 4, 12] },
    { ab: 14, mindest: 110, takt: 0.3, aus: { werwolf: 2, vampir: 1 }, front: 0.5 },
    { ab: 15, mindest: 170, takt: 0.25, aus: { werwolf: 1, blutfledermaus: 1 } },
    { ab: 16, mindest: 220, takt: 0.2, aus: { aschdaemon: 6, lavagargoyle: 1, vampir: 1 } },
    { ab: 17, mindest: 290, takt: 0.17, aus: { skelett: 7, daemon: 4, fledermaus: 3, vampir: 1 }, front: 0.8, ecke: true },
    { ab: 18, mindest: 220, takt: 0.13, aus: { werwolf: 5, ritter: 2 } },
    { ab: 19, mindest: 150, takt: 0.1, aus: { werwolf: 3, ritter: 1, fuerst: 1 }, zug: ['fledermaus', 80, 17, 3] },
    { ab: 20, mindest: 140, takt: 0.1, aus: { werwolf: 4, aschdaemon: 4, ritter: 1 } }
  ], null, null];
  const festes = S => !!WELLEN[S.grad], welle = (S, m) => { const l = WELLEN[S.grad]; let i = 0; while (i < l.length - 1 && m >= l[i + 1].ab) i++; return l[i]; };
  // Wo gewöhnliche Gegner in Level 1 erscheinen und wo sie verschwinden, wenn die Zauberin ihnen davonläuft: so weit hinter dem Bildrand, als Teil der Bildbreite, an allen vier Seiten gleich
  // (vom Nutzer, 02.01.2027). SCHIRM: so weit sieht man von ihr aus zur Seite, nach oben und nach unten. Sie steht etwas unter der Mitte (iPhone 13 Pro Max).
  // Jeder erscheint zufällig zwischen von und bis (vom Nutzer): Bei fester Weite marschieren sie in geraden Reihen ins Bild
  const ABSTAND = { von: 0.05, bis: 0.3, weg: 0.3 }, SCHIRM = { x: BREITE / 2, oben: 776, unten: 717 };
  const draussen = teil => [SCHIRM.x + teil * BREITE, SCHIRM.oben + teil * BREITE, SCHIRM.unten + teil * BREITE];
  const abgehaengt = (S, e) => { const [X, oben, unten] = draussen(ABSTAND.weg), y = e.y - S.y; return Math.abs(e.x - S.x) > X || y < -oben || y > unten; };
  const FRONT = 15;          // so viele Sekunden kommt die Masse von derselben Seite. So hat sie eine klare Kante, und man sieht, wohin man laufen kann
  // Der Zug: eine dichte Wolke Schwacher zieht geradeaus übers Feld, gut doppelt so schnell wie die Zauberin und der Länge nach durchs Bild, damit man sie kommen sieht. Sie folgt ihr nicht, man weicht zur Seite aus.
  // schwarm: als Ereignis [Art, wie viele, wie oft, Sekunden dazwischen], schraeg: so weit weicht die Richtung ab, dicht: Umkreis der Wolke
  const ZUG = { tempo: 270, schraeg: 0.35, dicht: 9, schwarm: [['fledermaus', 30, 3, 5], ['gespenst', 60, 4, 5]] };
  // Anführer tragen eine Eigenart. Namen haben Gegner im Spiel nicht, ihr Aussehen genügt.
  const FUEHREN = ['daemon', 'gargoyle', 'vampir'];   // wer Anführer sein kann
  const EIGENART = ['flink', 'dornig', 'eisig'];
  // Der glühende Anführer (vom Nutzer) ist ein Ereignis, vor dem man fliehen kann: Er ist weder schneller als sie noch bremst er sie. War er im Bild und ist
  // ganz daraus verschwunden, ist sie sofort entkommen (vom Nutzer). Eine Frist hat er nicht (vom Nutzer): Er jagt sie, bis er fällt oder sie ihn abhängt. rand: so weit neben dem Bild ist er ganz fort. Besiegt bringt er statt einer Truhe zwei Stufen für einen Zauber, siehe beuteLegen in karten.js
  const GLUEHEND = { art: 'gluehend', rand: [45, 120] };
  // innehalten: so lange bleiben sie nach ihrem Treffer stehen, damit die Zauberin entkommen kann. sprung: Tempo, dornen: Sekunden zwischen den Würfen der Dornigen
  const ANFUEHRER = { leben: 15, schaden: 1.7, tempo: 1.1, flink: 1.7, groesse: 1.6, innehalten: 1, sprung: 310, dornen: 5.2 };
  const WAECHTER = { leben: 1, schaden: 1, tempo: 1 }, ALLE = { menge: 1, nachschub: 1, leben: 1, schaden: 1, tempo: 1 };   // nur zum Umstellen
  const VERGESSEN = 2 * BREITE;   // so weit weg verschwinden Schreine und ganze Fenster. Ein neuer Schrein verdrängt nie einen alten
  // Der Takt der Nacht, je Level: [Minute, was]. Fenster stehen nicht darin, sie leuchten auf, sobald ein Zauber so weit ist, siehe fensterWachen.
  // In jeder Phase ab der zweiten geschieht etwas Besonderes, am Anfang immer der Schwarm, am Ende die Einkreisung, los: wird ausgelost. Nur im ersten Level kommen Anführer nach der Uhr, im zweiten schlafen sie, im dritten ruft man sie
  const ENDE = [DAUER / 60, 'endgegner'], REGIE = [
    [[2, 'anfuehrer'], [3.5, 'schwarm'], [6.25, 'wand'], [7, 'anfuehrer'], [8, 'gluehend'], [10.25, 'wand'], [11.5, 'anfuehrer'], [12.5, 'los'], [15.25, 'wand'], [15.5, 'anfuehrer'], [18.5, 'kreis'], ENDE],
    [[3.5, 'schwarm'], [8, 'sarg'], [12.5, 'los'], [18.5, 'kreis'], ENDE],
    [[3.5, 'schwarm'], [8, 'los'], [12.5, 'los'], [18.5, 'kreis'], ENDE]];
  const anfuehrer = S => Heldin.GRADE[S.grad].anfuehrer;   // kommen, schlafen oder rufen
  // Zweites Level, „Wohin gehe ich?“: Anführer schlafen verstreut, von jeder Stärke einer. Fällt er, schläft anderswo noch einer derselben Stärke, je: so viele gibt es in einer Nacht.
  // Ihre Stärke ist fest und hängt nicht von der Uhr ab: minute, so hart schlagen sie zu wie sonst einer in dieser Minute, leben: vor dem Faktor des Levels. linsen: so viele bewachen sie, und man sieht von weitem, welche.
  // weit: Entfernung, weck: so nah erwacht er, vorher sieht man ihn schon schlafen, dann verfolgt er sie wie ein Wächter. fern: so weit zurückgelassen schläft er anderswo in ihrer Nähe
  const SCHLAF = { je: 2, weck: 230, fern: 2600, staerken: [
    { minute: 3, leben: 500, linsen: 1, weit: [800, 1050], wer: ['daemon'] },
    { minute: 8, leben: 12000, linsen: 1, weit: [1100, 1400], wer: ['gargoyle', 'vampir'] },
    { minute: 14, leben: 75000, linsen: 2, weit: [1350, 1700], wer: ['gargoyle', 'vampir'] }] };
  // Drittes Level, „Wie viel wage ich?“: Sie ruft die Anführer selbst, wann und so oft sie will. Jeder Ruf macht den nächsten stärker, auch das hängt nicht von der Uhr ab.
  // staerken: [Minute, Leben] wie oben, danach hat jeder mehr-mal so viel Leben. pause: Sekunden bis zum nächsten Ruf, damit ein Zittern des Fingers nicht zweimal ruft
  const RUF = { staerken: [[2, 250], [4.5, 2500], [7, 6000], [9.5, 17000], [12, 31000], [15, 80000], [18, 140000], [21, 210000]], mehr: 1.4, pause: 2 };
  // Jedes Ereignis verlangt etwas anderes: Dem Schwarm weicht man aus, aus der Einkreisung bricht man aus, zum Sarg läuft man hin. Vor dem glühenden Anführer flieht man, oder man stellt sich ihm
  const EREIGNISSE = ['schwarm', 'kreis', 'sarg'], LOSE = [['schwarm', 'sarg'], EREIGNISSE, EREIGNISSE];   // LOSE: was je Level ausgelost wird. Im ersten kreisen schon die Wände ein
  // Einkreisung: Gargoyles stehen Schulter an Schulter im Kreis, der sich langsam zuzieht. Sie lassen sich nicht beiseiteschieben, die
  // Zauberin muss sich eine Lücke schlagen. Ist sie draußen oder der Kreis eng, löst er sich auf und jeder läuft wieder für sich.
  // weit: Er beginnt ganz außerhalb des Bildes und taucht nicht aus dem Nichts auf (vom Nutzer, 02.01.2027). Bis von rückt er rasch heran (anmarsch) und steht dann lückenlos,
  // von da an zieht er sich langsam zu (zu), bis er am Ende bei bis ist. tempo: wie schnell jeder dabei auf seinen Platz rückt,
  // schaden: gemessen an gewöhnlichen Gargoyles, glut: was jeder hinterlässt
  const RING = { zahl: 66, weit: 890, anmarsch: 175, von: 480, bis: 165, zu: 26, tempo: 95, schaden: 0.5, glut: 2,
    // Wand (nur Level 1, vom Nutzer, 02.01.2027): In einer Minute mit zähen Gegnern soll sie nur die schnelle Flucht erschweren. Wie die Blütenmauer in Mad Forest (im Video gemessen) ist sie ein Oval in
    // der Form des Bildes, beginnt außerhalb, rückt langsam heran und ist nach einer halben Minute knapp so groß wie das Bild. Dann zerfällt sie. von, bis: halbe Höhe, form: Breite gemessen an der Höhe,
    // zu: wie schnell sie schrumpft, leben: je Stufe. Sie steht von Anfang an lückenlos. Zur Mindestzahl der Welle zählt sie nicht
    wand: { zahl: 94, von: 1130, bis: 680, form: 0.46, zu: 15, leben: 60 } };
  // Form eines stehenden Kreises, 1 heißt rund. imRing: Abstand von seiner Mitte, am Rand gleich ring.r. ringPlaetze: n Winkel, mit denen alle gleich weit auseinanderstehen, auch im Oval
  const form = ring => ring.wand ? RING.wand.form : 1, imRing = (ring, x, y) => laenge((x - ring.x) / form(ring), y - ring.y);
  function ringPlaetze(n, f) {
    const M = 720, weg = [0]; for (let i = 1; i <= M; i++) { const w = (i - 0.5) / M * 6.2832; weg.push(weg[i - 1] + laenge(f * Math.sin(w), Math.cos(w))); }
    return Array.from({ length: n }, (_, k) => { const z = k / n * weg[M]; let i = 1; while (weg[i] < z) i++; return (i - 1 + (z - weg[i - 1]) / (weg[i] - weg[i - 1])) / M * 6.2832; });
  }
  // Sarg: Er steht in Sichtweite, und Fledermäuse strömen heraus, bis man ihn zerbricht oder er wieder versinkt. In ihm liegt viel Glut, die Fledermäuse selbst lassen keine
  // zurück, sonst wäre es besser, ihn stehen zu lassen. weit: so weit von ihr steht er, takt: Sekunden zwischen zwei Schüben, zahl: wie viele je Schub, dauer: so lange steht er,
  // glut: Teil dessen, was der nächste Aufstieg braucht, auf stuecke verteilt
  const SARG = { weit: 420, stuecke: 12 };
  // Zerbrochene Glasfenster: Eines leuchtet auf, sobald ein Zauber reif ist, nie zwei zugleich. Nähert sich die Zauberin, erwacht der Wächter. Fällt er, entwickelt sich einer ihrer
  // reifen Zauber, welcher, wählt sie. von, bis: Entfernung, weck: so nah erwacht der Wächter, waechter: wer in welchem
  // Fenster steckt, ab dem vierten immer der letzte, leben: um so viel zäher als ein Anführer zur selben Zeit, fern: so weit zurückgelassen leuchtet es anderswo in ihrer Nähe wieder auf
  const FENSTER = { von: 1250, bis: 1650, fern: 2600, weck: 320, waechter: ['gargoyle', 'vampir', 'daemon', 'gargoyle'], leben: [0.8, 0.75, 0.9, 0.75] };
  const SPRINGER = ['vampir', 'fuerst'];   // springen als Anführer und Wächter
  const GROSSE = [...new Set([...FUEHREN, ...JE_STUFE.kommt.flatMap(k => k.wer), ...FENSTER.waechter, ...JE_STUFE.waechter.map(w => w[0])])];   // kommen auch als Anführer oder Wächter

  // ---------- Gegner ----------
  // Wie stark ein gewöhnlicher Gegner dieser Art in Minute m ist
  function staerke(S, art, m) {
    const A = S.W.gegner[art], alle = S.W.gegner.alle, g = Heldin.GRADE[S.grad], fluch = 1 + S.W.fluch;
    if (festes(S)) {   // die Minute zählt hier nicht. Ein Regler verändert den festen Wert im selben Verhältnis wie den Standard
      const wert = k => FEST[art] && k in FEST[art] ? FEST[art][k] * A[k] / ARTEN[art][k] : A[k];
      return { leben: wert('leben') * g.leben * fluch * alle.leben, v: wert('v') * fluch * alle.tempo, s: wert('s') * g.schaden * fluch * alle.schaden };
    }
    const V = verlauf(m);
    return { leben: A.leben * (art === 'engel' ? 1 : V.leben) * g.leben * fluch * alle.leben, v: A.v * V.tempo * fluch * alle.tempo, s: A.s * V.schaden * g.schaden * fluch * alle.schaden };
  }
  // Leben je Stufe der Zauberin, mit allem, was sonst noch darauf wirkt. mal: vom Regler
  const jeStufe = (S, leben, mal = 1) => leben * S.stufe * mal * Heldin.GRADE[S.grad].leben * (1 + S.W.fluch) * S.W.gegner.alle.leben;
  const kommt = m => JE_STUFE.kommt.filter(k => m >= k.ab).pop();
  // fest: { minute, leben } für Anführer, deren Stärke nicht von der Uhr abhängt
  function gegnerNeu(S, art, x, y, eigenart, fest) {
    if (S.gegner.length >= hoechstens(S)) return null;
    const A = S.W.gegner[art], K = S.W.gegner.anfuehrer, wie = staerke(S, art, fest ? fest.minute : minute(S));
    const e = {
      nr: S.nr++, art, x, y, ax: x, ay: y, r: A.r,
      leben: wie.leben, voll: 0, v: festes(S) ? wie.v : wie.v * Z.zwischen(S, 0.9, 1.1), s: wie.s,
      t: Z.zwischen(S, 0, 2), z: 0, hieb: 0, seit: S.zeit, wund: 0,
      starr: 0, lang: 0, eis: 0, kalt: 0, weihe: 0, brand: 0, brandvon: '', von: '', sx: 0, sy: 0, wellen: 0   // von: welcher Zauber ihn besiegt hat, wellen: welche Frostwellen ihn schon getroffen haben
    };
    if (festes(S) && (art === 'engel' || art === 'sarg')) e.leben = jeStufe(S, JE_STUFE[art], A.leben / ARTEN[art].leben);
    if (eigenart) { e.elite = eigenart; e.leben = festes(S) ? jeStufe(S, kommt(minute(S)).leben, K.leben / ANFUEHRER.leben) : e.leben * K.leben; e.r *= K.groesse; e.s *= K.schaden; e.v *= eigenart === 'flink' ? K.flink : K.tempo; e.tt = 0; }
    if (fest) { e.minute = fest.minute; e.leben = fest.leben * K.leben / ANFUEHRER.leben * Heldin.GRADE[S.grad].leben * (1 + S.W.fluch) * S.W.gegner.alle.leben; }
    e.voll = e.leben;
    S.gegner.push(e);
    return e;
  }
  // Dasselbe für eine Masse: teil von ihr kommt geschlossen von einer Seite, mit ecke auch von der daneben
  function front(S, teil, ecke) {
    if (!Z.chance(S, teil)) return rand(S);
    const seite = (Math.floor(S.zeit / SCHRITTE / FRONT) + (ecke && Z.chance(S, 0.5) ? 1 : 0)) % 4, [X, oben, unten] = draussen(ABSTAND.von), t = Z.zwischen(S, 0, (ABSTAND.bis - ABSTAND.von) * BREITE), q = Z.zwischen(S, -1, 1), vor = seite < 2 ? -1 : 1;
    return seite % 2 ? [S.x - vor * (X + t), S.y + q * (q < 0 ? oben : unten) * 0.7] : [S.x + q * X, S.y + (vor < 0 ? -oben - t : unten + t)];
  }
  // Schickt eine Wolke los, siehe ZUG. Die geraden kommen von oben, die ungeraden von unten: Nach jeder weiß man, woher die nächste kommt
  function ziehen(S, art, zahl, nr = 0) {
    const oben = nr % 2 ? -1 : 1, w = Math.atan2(oben, Z.zwischen(S, -ZUG.schraeg, ZUG.schraeg)), R = ZUG.dicht * Math.sqrt(zahl), weit = (draussen(ABSTAND.von)[oben > 0 ? 1 : 2] + R) / Math.abs(Math.sin(w));   // auch ihr vorderster ist noch nicht im Bild
    for (let i = 0; i < zahl; i++) {
      const a = Z.zwischen(S, 0, 6.283), d = R * Math.sqrt(Z.zahl(S)), e = gegnerNeu(S, art, S.x - Math.cos(w) * weit + Math.cos(a) * d, S.y - Math.sin(w) * weit + Math.sin(a) * d); if (!e) return;
      e.zug = w; e.v = ZUG.tempo * S.W.gegner.alle.tempo;
    }
  }
  // Ein Punkt außerhalb der Sicht
  function rand(S) {
    const [X, oben, unten] = festes(S) ? draussen(Z.zwischen(S, ABSTAND.von, ABSTAND.bis)) : [SICHT_X + 25, SICHT_Y + 95, SICHT_Y + 95];
    // Oben und unten etwas häufiger, damit nicht alles von den Seiten kommt
    if (Z.chance(S, 0.45)) return [S.x + Z.zwischen(S, -X, X), S.y + (Z.chance(S, 0.5) ? -oben : unten)];
    return [S.x + (Z.chance(S, 0.5) ? -X : X), S.y + Z.zwischen(S, -oben, unten) * 0.8];
  }
  function mischung(S, m) {
    const W = S.W.gegner; if (festes(S)) return Object.entries(welle(S, m).aus).filter(([a]) => W[a].oft).map(([a, n]) => [a, n * W[a].oft]);
    const p = phase(m), { ab, mischung: l } = PHASEN[p], k = Math.min(1, (m - ab) / (phasenende(p) - ab));
    return Object.keys(l).filter(a => W[a].oft).map(a => [a, (l[a][0] + (l[a][1] - l[a][0]) * k) * W[a].oft]);
  }

  // ---------- Fenster ----------
  // Reif für eine Evolution ist ein Zauber auf seiner letzten Stufe. Eine Linse braucht er dafür nicht (vom Nutzer)
  // Was schon eine Evolution in der Hand hat, braucht kein Fenster mehr
  const reif = S => Zauber.LISTE.filter(id => S.raenge[id] >= Zauber.REIF && !S.evo[id] && !S.hand.some(e => Zauber.EVOLUTIONEN[e].von === id));
  // element: nur sein Aussehen, das des Zaubers, für den es aufleuchtet. birgt: die Evolution, die sie dort gewählt hat
  const irgendwo = S => { const w = Z.zwischen(S, 0, Math.PI * 2), d = Z.zwischen(S, FENSTER.von, FENSTER.bis); return { x: S.x + Math.cos(w) * d, y: S.y + Math.sin(w) * d }; };
  function fensterLegen(S, ev) {
    const { x, y } = irgendwo(S), nr = S.regie.fenster++;
    S.orte.push({ art: 'fenster', x, y, segen: '', nr, element: Zauber.ZAUBER[reif(S)[0]].element, birgt: '', waechter: 0, ganz: false });
    ev.push({ a: 'ansage', was: 'leuchtet', text: 'In der Ferne leuchtet ein Fenster' });
  }
  // Einmal wach, verfolgt der Wächter sie wie ein Anführer und kehrt nie zurück
  function fensterWachen(S, ev) {
    if (reif(S).length && !S.orte.some(o => o.art === 'fenster' && !o.birgt)) fensterLegen(S, ev);
    for (const o of S.orte) {
      if (o.art !== 'fenster' || o.ganz || o.waechter) continue;
      let d = laenge(o.x - S.x, o.y - S.y); if (d > FENSTER.fern) { Object.assign(o, irgendwo(S)); d = FENSTER.von; }
      if (d < FENSTER.weck) {
        const k = Math.min(o.nr, FENSTER.leben.length - 1), [art, je] = festes(S) ? JE_STUFE.waechter[k] : [FENSTER.waechter[k]], e = gegnerNeu(S, art, o.x, o.y + 20, Z.waehle(S, EIGENART)); if (!e) continue;
        const w = S.W.gegner.waechter; e.waechter = true; e.voll = je ? jeStufe(S, je, S.W.gegner.anfuehrer.leben / ANFUEHRER.leben * w.leben) : e.voll * FENSTER.leben[k] * w.leben; e.leben = e.voll; e.s *= w.schaden; e.v *= w.tempo; o.waechter = e.nr;
        ev.push({ a: 'waechter', x: o.x, y: o.y, art: e.art, eigenart: e.elite });
      }
    }
  }
  // Der Wächter e ist besiegt, vielleicht weit weg von seinem Fenster. Danach stehen die Evolutionen zur Wahl, siehe karten.js
  function fensterFrei(S, e, ev) {
    const o = S.orte.find(x => x.art === 'fenster' && x.waechter === e.nr); S.waechter++; if (!o) return;
    o.ganz = true; o.waechter = 0; ev.push({ a: 'fensterfrei', x: o.x, y: o.y });
  }
  // Seitlich von ihrem Weg, damit sie sich entscheiden muss. t zählt bis zum nächsten Schub, rest, bis er versinkt
  function sargStellen(S, ev) {
    const w = Math.atan2(S.ly, S.lx) + (Z.chance(S, 0.5) ? 1 : -1) * Z.zwischen(S, 0.7, 1.6), weit = Math.min(1, 270 / (SARG.weit * Math.abs(Math.cos(w)) || 1)) * SARG.weit;
    const e = gegnerNeu(S, 'sarg', S.x + Math.cos(w) * weit, S.y + Math.sin(w) * weit); if (!e) return;
    Object.assign(e, { rest: S.W.gegner.sarg.dauer, t: 0 }); ev.push({ a: 'ansage', was: 'sarg', text: 'Ein Sarg geht auf, zerbrich ihn!' }, { a: 'sarg', x: e.x, y: e.y });
  }
  function vergaengliche(S, ev) {
    const A = S.W.gegner.sarg;
    for (const e of S.gegner) if (e.elite === GLUEHEND.art && e.leben > 0) {
      e.gesehen = e.gesehen || F.sichtbar(S, e);
      if (e.gesehen && (Math.abs(e.x - S.x) > SICHT_X + GLUEHEND.rand[0] || Math.abs(e.y - S.y) > SICHT_Y + GLUEHEND.rand[1])) { e.weg = true; ev.push({ a: 'entkommen', x: e.x, y: e.y }); }
    }
    for (const e of S.gegner) if (e.art === 'sarg' && e.leben > 0) {
      e.rest -= DT; e.t += DT; if (e.rest <= 0) { e.weg = true; ev.push({ a: 'sargweg', x: e.x, y: e.y }); continue; }
      if (e.t < A.takt) continue; e.t = 0;
      for (let i = 0; i < A.zahl; i++) { const w = Math.atan2(S.y - e.y, S.x - e.x) + Z.zwischen(S, -1.2, 1.2), f = gegnerNeu(S, 'fledermaus', e.x + Math.cos(w) * 20, e.y + Math.sin(w) * 20 - 10); if (f) Object.assign(f, { leer: true, hieb: 0.5, sx: Math.cos(w) * 34, sy: Math.sin(w) * 34 }); }
    }
    if (S.gegner.some(e => e.weg)) S.gegner = S.gegner.filter(e => !e.weg);
  }
  // Die Truhe des Anführers e. linsen: was er bewacht hat, ruf: der wievielte Ruf ihn holte. Fehlt beides, entscheidet der Zufall
  const truheLegen = (S, e) => S.orte.push(Object.assign({ art: 'truhe', x: e.x, y: e.y, segen: '' }, e.linsen && { linsen: e.linsen }, e.ruf && { ruf: e.ruf }));

  // ---------- Schlafende Anführer ----------
  // Ein Ort in dieser Entfernung, möglichst in einer anderen Richtung als alles, was sonst noch in der Ferne liegt. So ist „wohin“ eine echte Wahl
  function abseits(S, [von, bis]) {
    const da = S.orte.filter(o => o.art === 'schlaf' || (o.art === 'fenster' && !o.ganz)).map(o => Math.atan2(o.y - S.y, o.x - S.x)); let w = 0, bw = -1;
    for (let i = 0; i < 6; i++) { const a = Z.zwischen(S, 0, Math.PI * 2), frei = Math.min(Math.PI, ...da.map(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))))); if (frei > bw) { bw = frei; w = a; } }
    const d = Z.zwischen(S, von, bis); return { x: S.x + Math.cos(w) * d, y: S.y + Math.sin(w) * d };
  }
  function schlaefer(stand, ev) {
    const S = stand.nacht, R = S.regie; if (anfuehrer(S) !== 'schlafen') return;
    if (S.zeit === 1) ev.push({ a: 'ansage', text: 'In der Ferne schlafen Anführer' });
    SCHLAF.staerken.forEach((A, stark) => {
      if (R.schlaf[stark] >= SCHLAF.je || S.orte.some(o => o.art === 'schlaf' && o.stark === stark) || S.gegner.some(e => e.stark === stark)) return;
      const offen = G.Fortschritt.offen(stand.profil, 'linse'), fremd = S.orte.flatMap(o => o.art === 'schlaf' ? o.linsen : []), linsen = [];
      while (linsen.length < A.linsen) { const l = offen.filter(x => !linsen.includes(x)), neu = l.filter(x => !fremd.includes(x)); linsen.push(Z.waehle(S, neu.length ? neu : l)); }
      R.schlaf[stark]++; S.orte.push(Object.assign({ art: 'schlaf', segen: '', stark, wer: Z.waehle(S, A.wer), eigenart: Z.waehle(S, EIGENART), linsen }, abseits(S, A.weit)));
    });
    for (const o of S.orte) {
      if (o.art !== 'schlaf') continue;
      const A = SCHLAF.staerken[o.stark], d = laenge(o.x - S.x, o.y - S.y); if (d > SCHLAF.fern) { Object.assign(o, abseits(S, A.weit)); continue; }
      const e = d < SCHLAF.weck && gegnerNeu(S, o.wer, o.x, o.y, o.eigenart, A); if (!e) continue;
      Object.assign(e, { stark: o.stark, linsen: o.linsen }); o.weg = true; ev.push({ a: 'anfuehrer', art: e.art, eigenart: e.elite, stark: o.stark + 1, x: o.x, y: o.y });
    }
    S.orte = S.orte.filter(o => !(o.art === 'schlaf' && o.weg));
  }

  // ---------- Gerufene Anführer ----------
  const rufstaerke = n => { const l = RUF.staerken, [m, leben] = l[Math.min(n, l.length - 1)]; return { minute: m, leben: leben * RUF.mehr ** Math.max(0, n - l.length + 1) }; };
  const rufbar = S => anfuehrer(S) === 'rufen' && S.rufpause <= 0;
  function rufen(S, ev) {
    if (!rufbar(S)) return; const [x, y] = rand(S), n = S.rufe++; S.rufpause = RUF.pause;
    if (S.gegner.length >= hoechstens(S)) S.gegner.splice(S.gegner.findIndex(e => !e.elite && e.art !== 'engel'), 1);   // für ihn ist immer Platz
    const e = gegnerNeu(S, Z.waehle(S, n ? FUEHREN : ['daemon']), x, y, Z.waehle(S, EIGENART), rufstaerke(n)); e.ruf = n + 1; ev.push({ a: 'anfuehrer', art: e.art, eigenart: e.elite, ruf: n + 1 });
  }

  // Der Kreis löst sich auf, und jeder läuft wieder für sich. Der einer Wand zerfällt zu Stein und hinterlässt nichts, sonst stünde man danach vor 66 Gegnern
  function ringEnde(S, ev) {
    const wand = S.regie.ring.wand; delete S.regie.ring; if (!wand) return;
    const orte = []; S.gegner = S.gegner.filter(e => { if (e.ring === undefined || e.elite) return true; orte.push([e.x, e.y]); return false; }); ev.push({ a: 'zerfallen', orte });
  }

  function regie(S, ev) {
    const m = minute(S), R = S.regie, W = S.W.gegner, ablauf = REGIE[S.grad], jetzt = festes(S) && welle(S, m), V = jetzt ? null : verlauf(m);
    if (S.rufpause > 0) S.rufpause = Math.max(0, S.rufpause - DT); if (S.zeit === 1 && anfuehrer(S) === 'rufen') ev.push({ a: 'ansage', text: 'Rufe Anführer, wann du willst' });
    if (S.gegner.some(e => e.waechter)) R.wache = S.zeit;   // R.wache: bis hierhin war zuletzt einer wach
    const q = R.wache === undefined ? 1 : Math.min(1, (S.zeit - R.wache) / (WACHE.zurueck * SCHRITTE)), ruhig = k => WACHE[k] + (1 - WACHE[k]) * q;
    // Eine Phase ist überstanden. Der Glockenschlag dazu kommt aus der Oberfläche
    while (R.phase < PHASEN.length && m >= phasenende(R.phase)) { R.phase++; ev.push({ a: 'phase', n: R.phase }); }
    const mehr = 1 + S.W.fluch;   // der Fluch lockt mehr an, außer Anführern und dem Endgegner
    if (R.ring) { R.ring.r -= (R.ring.wand ? W.gargoyle.zu * RING.wand.zu / RING.zu : R.ring.r > RING.von ? RING.anmarsch : W.gargoyle.zu) * DT; if (R.ring.r <= (R.ring.wand ? RING.wand : RING).bis || imRing(R.ring, S.x, S.y) > R.ring.r + 40) ringEnde(S, ev); }
    R.naechste -= DT;
    if (R.naechste <= 0) {
      const liste = mischung(S, m), wand = R.ring && R.ring.wand; let succubus = 0, da = S.gegner.length;
      for (const e of S.gegner) if (e.art === 'succubus') succubus++; else if (wand && e.ring !== undefined) da--;
      const zuviel = art => art === 'succubus' && succubus++ >= W.succubus.hoechst * (phase(m) === DORNEN ? 2 : 1);
      if (jetzt) {   // siehe WELLEN
        R.naechste += jetzt.takt / (ruhig('neue') * mehr * W.alle.nachschub);
        const fehlen = Math.min(GRENZE.welle, Math.round(jetzt.mindest * ruhig('hoechst') * mehr * W.alle.menge)) - da;
        const kommen = fehlen > 0 && liste.length ? Array.from({ length: fehlen }, () => Z.gewichtet(S, liste, a => a[1])[0]) : liste.map(a => a[0]);
        for (const art of kommen) if (S.gegner.length < GRENZE.welle && !zuviel(art)) gegnerNeu(S, art, ...(jetzt.front ? front(S, jetzt.front, jetzt.ecke) : rand(S)));
      } else {
        R.naechste = WELLE;
        const n = liste.length ? Math.min(V.hoechst * ruhig('hoechst') * mehr * W.alle.menge - da, V.neue * ruhig('neue') * mehr * W.alle.nachschub) : 0;
        for (let i = 0; i < n; i++) {
          let art = Z.gewichtet(S, liste, a => a[1])[0]; if (zuviel(art)) { if (!W.daemon.oft) continue; art = 'daemon'; }
          gegnerNeu(S, art, ...rand(S));
        }
      }
    }
    // Züge einer Welle kommen zu festen Sekunden. R.schwarm: die Züge des Ereignisses, die noch ausstehen
    if (jetzt && jetzt.zug) { const [art, zahl, oft, pause] = jetzt.zug, t = S.zeit - jetzt.ab * 60 * SCHRITTE - 6 * SCHRITTE, k = t / (pause * SCHRITTE); if (k >= 0 && k < oft && Number.isInteger(k) && W[art].oft) ziehen(S, art, zahl * mehr, k); }
    if (R.schwarm && --R.schwarm.warte <= 0) { const Q = R.schwarm, [art, zahl, , pause] = ZUG.schwarm[Q.nr]; ziehen(S, art, zahl * mehr, Q.rest); Q.warte = pause * SCHRITTE; if (--Q.rest <= 0) delete R.schwarm; }
    while (R.i < ablauf.length && m >= ablauf[R.i][0]) {
      let was = ablauf[R.i++][1]; if (was === 'los') was = Z.waehle(S, LOSE[S.grad]);
      if (was === 'schwarm') {
        const w = Z.zwischen(S, 0, Math.PI * 2);
        if (jetzt) { const nr = m < PHASEN[DORNEN].ab ? 0 : 1; R.schwarm = { nr, rest: ZUG.schwarm[nr][2], warte: 1 }; }   // spät in der Nacht sind es Geister
        else for (let i = 0; i < (16 + m * 3) * mehr; i++) gegnerNeu(S, 'fledermaus', S.x + Math.cos(w) * 560 + Z.zwischen(S, -150, 150), S.y + Math.sin(w) * 800 + Z.zwischen(S, -150, 150));
        ev.push({ a: 'ansage', was: 'schwarm', text: 'Ein Schwarm zieht auf' });
      } else if (was === 'kreis' || was === 'wand') {
        const zahl = was === 'wand' ? Math.round(W.gargoyle.kreis * RING.wand.zahl / RING.zahl) : W.gargoyle.kreis; let platz = hoechstens(S) - zahl; S.gegner = S.gegner.filter(e => e.elite || platz-- > 0);   // der Kreis hat nie Lücken
        for (const e of S.gegner) delete e.ring;
        const ring = R.ring = { x: S.x, y: S.y, r: was === 'wand' ? RING.wand.von : RING.weit }; if (was === 'wand') ring.wand = 1;
        for (const w of ringPlaetze(zahl, form(ring))) {
          const e = gegnerNeu(S, 'gargoyle', S.x + Math.cos(w) * ring.r * form(ring), S.y + Math.sin(w) * ring.r); if (!e) break;
          e.ring = w; e.s *= RING.schaden; if (jetzt) e.leben = e.voll = jeStufe(S, was === 'wand' ? RING.wand.leben : JE_STUFE.kreis, W.gargoyle.leben / ARTEN.gargoyle.leben);
        }
        ev.push({ a: 'ansage', was, text: was === 'wand' ? 'Sie kreisen dich ein!' : 'Sie kreisen dich ein, brich durch!' });
      } else if (was === 'sarg') sargStellen(S, ev);
      else if (was === 'anfuehrer' || was === GLUEHEND.art) {
        const [x, y] = rand(S), art = Z.waehle(S, jetzt ? kommt(m).wer : m < 3 ? ['daemon'] : FUEHREN);
        const e = gegnerNeu(S, art, x, y, was === GLUEHEND.art ? was : Z.waehle(S, EIGENART)); if (!e) continue;
        ev.push({ a: 'anfuehrer', art, eigenart: e.elite });
      } else {
        S.gegner = S.gegner.slice(0, hoechstens(S) - 1);   // für ihn ist immer Platz
        S.endgegner = gegnerNeu(S, 'engel', S.x, S.y - SICHT_Y * 0.9).nr;
        ev.push({ a: 'endgegner' });
      }
    }
    vergaengliche(S, ev);
    // Schreine: immer höchstens einer, außerhalb des Bildes. Truhen gibt es nur von Anführern
    if (!S.orte.some(o => o.art === 'schrein')) {
      R.schrein -= DT;
      if (R.schrein <= 0) {
        const w = Z.zwischen(S, 0, Math.PI * 2), d = Z.zwischen(S, 540, 880);
        S.orte.push({ art: 'schrein', x: S.x + Math.cos(w) * d, y: S.y + Math.sin(w) * d, segen: Z.waehle(S, Object.keys(G.Funde.SEGEN)) });
        R.schrein = 55;
      }
    }
  }

  G.Regie = { SCHRITTE, DAUER, MENGE, GRENZE, hoechstens, PHASEN, DORNEN, VERLAUF, DICHTE, FEST, JE_STUFE, WELLEN, FRONT, ABSTAND, SCHIRM, draussen, abgehaengt, ZUG, SPRINGER, GROSSE, festes, welle, kommt, jeStufe, ziehen, WACHE, EREIGNISSE, LOSE, form, imRing, SARG, ARTEN, ANFUEHRER, WAECHTER, ALLE, FUEHREN, EIGENART, GLUEHEND, RING, REGIE, SCHLAF, RUF, FENSTER, VERGESSEN, minute, phase, phasenende, verlauf, staerke, gegnerNeu, sargStellen, rand, reif, fensterLegen, fensterWachen, fensterFrei, truheLegen, anfuehrer, schlaefer, rufstaerke, rufbar, rufen, regie };
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
