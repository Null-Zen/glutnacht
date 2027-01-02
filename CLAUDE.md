# Glutnacht – Rahmenpunkte

Überlebens-Roguelite fürs Handy: Eine Zauberin übersteht eine Nacht in einer Burgruine und baut dabei ihre Zauber aus.

**Die Idee (vom Nutzer, 01.01.2027): Das Fenster wächst mit den Leveln, jedes stellt eine neue Frage.** Der Plan mit Messwerten steht in `PROGRESSION.md`.

- Das Fenster der Nacht ist ein rundes Kirchenfenster, jedes Feld ein Platz für einen Zauber: vier in Level 1 und ganz spät ein fünftes, bis zu fünf in Level 2, bis zu sechs in Level 3.
- **Level 1, Zwielicht: „Wann zünde ich?“** Anführer kommen zu ihr. Ihre Evolution zündet sie selbst.
- **Level 2, Mitternacht: „Wohin gehe ich?“** Anführer schlafen verstreut, sie geht zu ihnen.
- **Level 3, Schwarznacht: „Wie viel wage ich?“** Sie ruft die Anführer selbst, und jeder Ruf macht den nächsten stärker.
- Jedes Level behält die Frage des vorigen und stellt eine dazu. Linsen liegen immer in der Truhe eines Anführers, nur der Weg zu ihm ändert sich.

Level 2 und 3 entstanden am 01.01.2027 als eigenes Spiel „Glutnacht 2“ und sind seit Fassung 1.0.166 hier eingebaut (vom Nutzer). An Glutnacht 2 wird nicht weitergebaut.

**Leitbild:** Daran misst sich jede neue Mechanik.

- Viele Variationen: Keine Nacht spielt sich wie die letzte.
- Stetig stärker werden, in der Nacht und über die Nächte hinweg.
- Auf Weiterentwicklungen arbeitet man hin. Woran, entscheidet der Spieler, was genau er bekommt, auch das Glück.
- Was sich entwickelt, kommt aus dem Zauber selbst. Nie braucht es dafür einen bestimmten Gegenstand, eine bestimmte Linse oder eine zweite Fähigkeit, die man zufällig dabeihaben muss.
  Eine Linse gehört nicht mehr dazu (vom Nutzer, 31.12.2026).
- Nie braucht man eine Liste neben sich (vom Nutzer, 30.12.2026): keine Rezepte. Was einem Zauber zur Evolution noch fehlt, steht unten auf seinen Karten, sonst nichts.

- **Zwölf Zauber, 24 Evolutionen** (`src/regeln/zauber.js`): zwei Zauber je Element, zwei Evolutionen je Zauber, eine davon je Nacht.
  Die Gestalt einer Evolution ist prächtiger als die ihres Zaubers, im Feld, auf der Karte und im Zauberbuch (goldene Zacken).
  Zauber stärken sich nie gegenseitig.
  - Feuer: Feuerball (Phönixschwarm, Sternenfall), Feuerwalze (Feuersturm, Flammenkreis)
  - Eis: Frostwelle (Scherbenfrost, Eisbruch), Eispanzer (Spiegelsaal, Eisfestung)
  - Blitz: Kettenblitz (Donnerkeil, Donnerschritt), Gewitterwolke (Polarlicht, Auge des Sturms)
  - Wasser: Weihwasser (Heiliger Gral, Geysire), Flutwelle (Tsunami, Sturmflut)
  - Licht: Sonnenuhr (Prisma, Leuchtfeuer), Sonnenrad (Mittagssonne, Kaleidoskop)
  - Klinge: Geisterklinge (Klingensturm, Klingenmühle), Mondsichel (Doppelmond, Mondsplitter)
- **Arten zu wirken (vom Nutzer):** Eingeordnet wird nach einer einzigen Frage: Was bestimmt, wo ein Zauber trifft?
  - **Sucht Gegner:** die Gegner. Zielt auf den nächsten oder den stärksten.
    Feuerball, Sternenfall, Phönixschwarm, Kettenblitz, Donnerkeil.
  - **Feste Bahn:** ein fester Ablauf, egal wohin sie läuft und wo Gegner stehen. Kein Zauber folgt der Laufrichtung (vom Nutzer, 30.12.2026, vorher taten es
    Geisterklinge, Flutwelle, Tsunami, Sturmflut und Polarlicht). Seitdem spielt es sich taktischer, weil es zählt, wo man steht (vom Nutzer, 31.12.2026). Ein Test prüft es.
    Einzige Ausnahme ist der Klingensturm, siehe „In Laufrichtung“. Zwei Formen:
    - Reihum: jeder Einsatz rückt im Uhrzeigersinn weiter (Muster siehe „Vorhersehbar“). Feuerwalze, Feuersturm, Sonnenuhr, Prisma, Leuchtfeuer, Mondsichel, Mondsplitter.
    - Feste Richtungen: immer dieselben, zum Beispiel links und rechts, oben und unten oder die Diagonalen. Donnerschritt (vom Nutzer): Jeder Einsatz geht auf beide Diagonalen zugleich.
      Geisterklinge (vom Nutzer, 31.12.2026): nur waagerecht. Der erste Hieb geht immer zu der Seite, zu der die Zauberin schaut, ab Stufe 2 folgt die Gegenseite. So lernt man, dass ihr Blick zählt,
      und der Klingensturm macht daraus freies Zielen. Weitere Klingen durch Volle Hände schlagen nach oben und unten.
      Flutwelle, Tsunami und Sturmflut (Vorschlag, vom Nutzer bestätigt): zwei Wogen im Wechsel waagerecht und senkrecht. Nur waagerecht träfen sie im Hochformat 13 % weniger, nur senkrecht 13 % mehr, dann blieben
      die Seiten aber offen. Ab drei schließen sie sich zum Ring und gehen im Sprung, die erste nach oben (vom Nutzer).
      Polarlicht: ein Vorhang reihum nach oben, rechts, unten und links, zwei wie die Wogen.
    - Wechselndes Bild (vom Nutzer, 01.01.2027): Weihwasser und Geysire. Das Weihwasser fällt in einer Spirale wie bei einer runden Muschel (`MUSCHEL`): acht Würfe, der erste weit draußen und am größten, jeder weitere näher und kleiner.
      Die Spirale selbst dreht sich nicht, die Würfe folgen ihr. Jede neue Muschel beginnt 45 Grad weiter im Uhrzeigersinn als die letzte, die erste oben. Die Würfe verteilen sich gleichmäßig über den Cooldown, damit sie nie abreißt.
      Von einzelnen Würfen zum geschlossenen Bild (vom Nutzer): Am Anfang schützt das Weihwasser kaum, es soll kein Rundumschutz sein wie die Flächen anderer Zauber. Mit den Stufen kommen die Würfe schneller und die äußeren Flächen wachsen.
      Auf Stufe 1 bis 3 liegen etwa zwei Becken zugleich, auf Stufe 4 eine halbe Muschel, erst auf Stufe 8 mehr als acht und damit immer eine ganze. Darum bleiben sie nur kurz liegen. Wer Cooldown, Dauer oder Anzahl ändert, rechnet das nach: Anzahl mal Dauer durch Cooldown.
      Die Plätze sind auf allen Stufen gleich. Die innersten Flächen sind von Anfang an fast voll groß, denn Lücken draußen schaden kaum, eine Lücke direkt an der Zauberin aber sehr.
      Gemessen liegt es auf den Stufen 4, 6 und 8 auf Platz 5 der zwölf Grundzauber, auf Stufe 3 ist es der schwächste. Das ist so gewollt (vom Nutzer).
      Geysire: drei feste Kreise um die Zauberin (`QUELLEN`), reihum von innen nach außen. Zusammen liegen sie wie Bienenwaben und decken die Fläche ohne Lücke.
      Das dichteste Gedränge zu suchen gefiel ihm nicht. Ihre Aufgabe sind kleine, schwache und mittelstarke Gegner, für einzelne starke gibt es andere Zauber. Sie stoßen immer von der Zauberin weg, sonst schöbe der innere Kreis Nahe auf sie zu.
      Gemessen an laufenden Horden: gegen schwache Gegner ein Drittel über der Mitte aller Evolutionen, in dichten Horden in der Mitte, gegen wenige sehr zähe knapp darunter.
  - **In Laufrichtung** (vom Nutzer, 31.12.2026): nur der Klingensturm, nach dem Vorbild von Thousand Edge aus Vampire Survivors. Stark gegen einzelne starke Gegner, dafür schützt er nicht rundum, das tut die Klingenmühle.
    Ein breiter Strom aus parallelen Schwertern, über den ganzen Cooldown verteilt. Jedes Schwert fliegt dorthin, wohin sie beim Abflug läuft. Steht sie, gilt die letzte Richtung (vom Nutzer bestätigt). Im Code zählt er zu `bahn`, seine Karte nennt „In Laufrichtung“ (`wohin`).
    Er soll wild aussehen, ohne Zufall zu sein (vom Nutzer): Platz im Band, Abstand, Größe und Tempo folgen festen Zahlenreihen, die sich nie wiederholen und das Band trotzdem gleichmäßig füllen. Feste Reihen wie 4, 4, 3 fand der Nutzer langweilig.
    Kleine Schwerter sind dunkler und schneller, große heller. So wirkt der Strom tief, obwohl alles flach gezeichnet ist.
    Abgestimmt gegen die frühere Fassung, die selbst zielte: Zielt man ein Drittel der Zeit, trifft er einen Wächter etwa gleich stark, die Hälfte der Zeit rund 25 % stärker. Normale Gegner besiegt er immer etwas weniger.
    Über ganze Nächte hält die Test-KI damit im Schnitt gleich lange durch, die Nächte streuen aber mehr: Sie fällt öfter früh und kommt öfter bis zum Endgegner.
    Vollständig freie Richtungswahl gibt es höchstens bei einer Evolution (vom Nutzer).
  - **Rund um dich:** der Standort der Zauberin. Zwei Formen, jede dauerhaft oder im Cooldown:
    - Aura: eine Fläche, eine Welle oder ein Ring um sie. Dauerhaft: Heiliger Gral, Auge des Sturms, Flammenkreis. Im Cooldown: Frostwelle, Scherbenfrost, Eisbruch, Eispanzer, Spiegelsaal,
      Eisfestung, Mittagssonne. Flammenkreis und Eisfestung bleiben liegen, wo sie entstehen, die übrigen gehen von ihr aus oder mit ihr mit.
      Der Scherbenfrost zündet mit einer Welle um sie und springt dann von Gegner zu Gegner. Er sucht niemanden: Er beginnt immer bei ihr, wie weit er kommt, entscheidet, wie dicht sie stehen.
    - Kreisend: dreht sich um sie. Dauerhaft: Gewitterwolke, Klingenmühle. Im Cooldown: Sonnenrad, Kaleidoskop, Doppelmond.
      Die Gewitterwolke zieht ihren Kreis dabei weiter und wieder enger (`WOLKE`, vom Nutzer, 01.01.2027), zwischen 130 und 270. Ist eine nah, ist die gegenüber weit draußen. In festem Abstand lief ihr auf den ersten Stufen ständig jemand unten durch.
  Höchstens gut ein Drittel der Gestalten sucht, sonst wird es unwichtig, wo man steht. Ein Test prüft das und dass den übrigen egal ist, wo Gegner stehen.
  Die Karten nennen weiter nur drei Arten (`art`), „Feste Bahn“ steht dort auch für den Flammenkreis und den Doppelmond. Nur beim Klingensturm steht „In Laufrichtung“.
- **Kein Zufall (vom Nutzer):** Wohin ein Zauber geht und wen er trifft, ist nie Zufall. Entweder folgt er einem festen Ablauf und einer Bahn, oder er sucht Gegner
  nach einer klaren Regel. Das ersetzt die frühere Regel, dass große Wirkungen nie springen dürfen. Ein Test prüft es für jede Gestalt.
  - **Suche (vom Nutzer):** So wenige Sonderregeln wie möglich. Suchende Zauber nehmen nur noch den nächsten oder den stärksten Gegner, je nach Fähigkeit, bei Gleichstand den ältesten.
    Im Einzelfall darf man davon abweichen oder einen Angriff anders bauen, so liegen Weihwasser und Geysire auf festen Kreisen (vom Nutzer).
  - Der Feuerball und der Phönixschwarm nehmen den Nächsten, weitere Bälle den Zweitnächsten und so weiter. Sie fliegen geradeaus, ohne Bogen: Sie werden gezaubert, nicht geworfen (vom Nutzer).
  - Im Code noch nicht umgebaut: Feuervögel und Geister lassen aus, wen schon ein anderer jagt. Aufteilung für den Umbau (vom Nutzer bestätigt): Mehrere Geschosse eines
    Einsatzes gehen der Reihe nach auf den Nächsten, den Zweitnächsten und so weiter. Danach neu abstimmen.
  - Schon so: Kettenblitz (der zweite Blitz trifft den Zweitnächsten) und die Blitze der Gewitterwolke und des Auges des Sturms (unter ihren Wolken)
    nehmen den Nächsten, Donnerkeil und Sternenfall den Stärksten.
  - Donnerkeil und Sternenfall haben verschiedene Aufgaben (vom Nutzer) und werden zusammen abgestimmt: Der Donnerkeil schlägt mit wenigen schweren Hieben einzelne Starke nieder, jeden Keil in einen
    anderen, im ganzen Bild, und betäubt sie. Die Nachbarn trifft nur ein Viertel, sonst wäre er auch der bessere Flächenzauber. Der Sternenfall verwüstet die Fläche um den einen Stärksten in ihrer Nähe (220): der erste Stern auf ihn, die übrigen im Kranz um ihn, alle gleich groß. Ein Test vergleicht beide.
  - Zufall bleibt nur, ob ein Treffer ein Volltreffer ist. Beim Prisma springt jeder dritte Treffer in Violett über (`S.violett`), vorher waren es 33 %.
- **Einsatz (vom Nutzer):** alles, was ein Zauber bei einem Auslösen hervorbringt, auch wenn es mehrere Geschosse sind oder sie im Intervall nacheinander kommen. Zusätzliche Geschosse,
  etwa durch Volle Hände, gehören zum selben Einsatz und ändern den Cooldown nicht.
- **Zeiten eines Zaubers (vom Nutzer):** Jeder hat bis zu vier, jede mit einer einzigen Quelle.
  - Cooldown (`takt`, auf der Karte „Alle“): von Einsatz zu Einsatz. Er läuft immer ab dem Einsatz, egal wie lange der noch wirkt. Flinke Finger verkürzt ihn, je Rang um 2,5 % des Grundwerts.
    Ruhiger Anfang (vom Nutzer): Auf Stufe 1 sind Startzauber deutlich langsamer als am Ende und treffen dafür härter. Die Stufen danach holen Tempo
    zurück. So spürt man, dass Tempo verdient ist. Schmale Zauber (Mondsichel) brauchen dafür mehr Fläche, denn am Anfang tötet jeder Treffer ohnehin.
    Zauber ruhen nie (vom Nutzer): Sie wirken im Cooldown weiter, auch wenn kein Gegner da ist, das macht den Reiz solcher Spiele aus. Nur die Art
    „Sucht Gegner“ ist ausgenommen, sie wartet auf ein Ziel in Reichweite. Für den Strudel der Strudellinse gilt dasselbe wie für seinen Zauber.
    Strudellinse bei Zaubern rund um die Zauberin (vom Nutzer, 01.01.2027): nie ein großer Strudel unter ihr, der alle zu ihr zieht, sondern vier am Rand der Reichweite (`strudelmitten`). Sie ziehen Gegner auch von ihr weg.
    Die Geisterklinge hat zwei, links und rechts, denn nur dort schlägt sie. Gemessen kostete der große Strudel beim Auge des Sturms, der Klingenmühle und dem Gral mehr Leben, als ganz ohne Linse zu spielen.
  - Geschwindigkeit ist keine dieser Zeiten (vom Nutzer): Wie schnell Schüsse, Wellen (`WELLE`: Frostwelle und ihre Evolutionen) und andere Objekte sind, ändert kein Talent, denn das kann einem
    Zauber auch schaden. Eine Linse darf es für kurze Zeit (vom Nutzer). Man stimmt es je Zauber nur ab, wo es etwas bringt. Der Cooldown darf aber bestimmen, wie schnell ein Zauber reihum geht. Ein Test misst es.
  - Intervall (`warte`): Abstand innerhalb einer Salve. Er ist fest, kein Talent ändert ihn.
    Ausnahme: Weihwasser, Klingensturm, Frostwelle und Eisbruch verteilen ihre Würfe und Wellen gleichmäßig über den Cooldown, so kommt immer eine im gleichen Abstand (Wellen vom Nutzer, 01.01.2027, vorher 0,35 Sekunden hintereinander und dann eine lange Pause).
  - Dauer (`dauer`): wie lange ein Einsatz wirkt. Langer Atem verlängert sie. Je nach Fähigkeit darf mehr Dauer auch etwas anderes bringen (vom Nutzer): mehr Geschosse
    wie bei der Sonnenuhr oder Abpraller vom Bildrand. Nie macht sie etwas langsamer, nur damit es länger im Bild bleibt (vom Nutzer). Die Monde des Doppelmonds
    ziehen darum immer gleich schnell hinaus und kehren am Rand um, wenn ihre Dauer noch reicht (vom Nutzer). Kürzer als der Cooldown: Der Zauber macht Pause. Gleich lang: Er ist ohne
    Pause da, so Gewitterwolke, Auge des Sturms, Klingenmühle und Flammenkreis, ihre Grundwerte sind darum genau gleich. Der Wall der Eisfestung steht etwas länger als ihr Cooldown, damit der neue den alten ablöst. Länger: Einsätze überlappen.
    Bei Dauerangriffen ist eine Pause entweder gar nicht da oder deutlich, ohne Talente ab etwa einer Sekunde. Winzige sehen wie ein Fehler aus. Beim Sonnenrad und der
    Mittagssonne verkürzen Langer Atem und Flinke Finger sie: Voll ausgebaut bleiben dem Sonnenrad 0,6 Sekunden, die Mittagssonne scheint ohne Pause.
  - Trefferabstand (`SPERRE` in `src/regeln/zauber.js`, auf der Karte „Schaden je“): Wer eine Fläche berührt, wird sofort getroffen, danach ist er so lange sicher.
    Jeder Gegner und jeder Einsatz zählt für sich, nie setzt etwas alle zugleich zurück. Kein Talent ändert ihn.
  - Was überlappt, muss man sehen: Der neue Einsatz kreist mitten in der größten Lücke (`luecke`). Gibt es keine Lücken wie beim Auge des Sturms, sieht man
    einen Kranz und doppelt so viele Blitze. Das gilt auch für die Monde des Doppelmonds. Nie liegt etwas unsichtbar aufeinander.
- **Regeln für neue Zauber (vom Nutzer):** Sie wirken auch gegen Bosse. Die Suche folgt einer klaren Aussage in einem Satz, zum Beispiel „der stärkste
  Gegner“, ohne Ausnahmen und Vorrang. Um das, was er nicht trifft, kümmert sich ein anderer Zauber. Kein langer Vorgang, der die ganze Aufmerksamkeit
  braucht. Heilung ist erlaubt, Abprallen nur, wenn es zum Thema passt.
- **Linsen sind Spielwiesen für Ideen (vom Nutzer, 29.12.2026):** Die Regeln für Zauber und Evolutionen gelten für sie nicht. Sie dürfen Schaden, Größe und Cooldown ändern,
  den Zufall nutzen, abprallen, Gegner suchen, Tempo und Flugtempo für kurze Zeit ändern und Zauber oder Elemente miteinander verbinden. Nur das bleibt:
  - Keine wird zur Pflichtwahl, und keine ist wirkungslos.
  - Keine verändert das Bild eines Zaubers dauerhaft. Darum gibt es keine Sammel-, Streu- und Zwillingslinse mehr. Kurze Änderungen, die sich deutlich unterscheiden, sind gut.
  - Man erkennt die Zauberin weiterhin gut.
- **Die 16 Linsen von heute** (`src/regeln/linsen.js`). `bei` sagt auf der Karte, was eine Linse in dieser Gestalt tut.
  - Die ersten sieben: Bann schleudert fort, Strudel zieht heran, Seelen wirken den Zauber am Gegner noch einmal, Berst lässt Besiegte zerspringen, Siegel sammeln Treffer an einem Gegner und brechen auf,
    Glut antwortet aufs Sammeln, Vergeltung auf Treffer in der Not.
  - Neun neue (vom Nutzer ausgewählt, 29.12.2026), fast alle mit eigenem Takt (`linsentakt`, `TRIFFT`):
    - Querschläger: Eine Kugel springt von Gegner zu Gegner und wird größer, schneller und härter. Sie springt lieber weit, damit man sie sieht.
    - Jagd: Ein Licht kriecht zum Stärksten, wächst an allen, die es streift, und zerspringt am Ziel.
    - Faden: Gegner hängen an goldenen Fäden, ein Treffer an einem trifft die anderen mit, egal von welchem Zauber. Nie in der Farbe des Elements, sonst hält man sie für einen Blitz.
    - Schatten: Ein Besiegter lockt Gegner an und zerspringt. Anführer, Wächter und der Endgegner fallen nicht darauf herein. Gegner fliehen nie (vom Nutzer).
    - Ernte: Manche Besiegte, nie alle (vom Nutzer), lassen eine Seele liegen. Sie stärkt den Zauber für diese Nacht bis zu einer Grenze, der Ring um sein Zeichen zeigt den Stand. Anführer lassen immer eine große liegen, die auch heilt.
    - Riss: Der Boden springt und bricht kurz darauf noch einmal auf. Er sammelt keinen Schaden, sondern hat seinen eigenen (vom Nutzer).
    - Ranken: Ein Busch hält fest, verletzt kaum und wächst mit jedem, der darin fällt. Je Zauber nur einer (vom Nutzer).
    - Element und Vielfalt (Idee des Nutzers), ein Gegenpaar: Getroffene nehmen vier Sekunden lang mehr Schaden, von demselben Element 30 %, von allen anderen 15 %. Andere hat man fast immer mehr, so bringen beide gleich viel.
      Zu sehen ist nur ein Winkel über ihnen, in der Farbe des Elements oder bunt. Mit nur einem Element bringt Vielfalt nichts, das ist gewollt (vom Nutzer). Die Karte listet nicht auf, welche Zauber stärker werden (vom Nutzer).
      Sie ersetzen Katalyse und Essenz, deren Farbpunkte zu unruhig waren (Code in Fassung 1.0.116).
  - Die Zeitlinse ist vorerst heraus (vom Nutzer, 30.12.2026), der Code steht in Fassung 1.0.115. Gemessen: Nur langsamere Gegner brachten kaum Schaden. Als Blase um die Zauberin (Umkreis 170, 3 s alle 5 s) hielt sie ein Viertel des Schadens ab.
  - Man verdient sie sich am großen Fenster, siehe „Fortschritt über die Nächte“. In Level 1 gibt es sechs, in Level 2 zwei weitere.
- **Ein Linsenplatz je Zauber**, nur für diese Nacht. Jede passt in jeden Zauber, eine neue ersetzt die alte. Entwickelt er sich,
  bleibt sie darin. In Truhen liegen nur Linsen, die offen sind. Linsen gibt es nie für Gold.
- **Keine Linse darf zur Pflichtwahl werden (vom Nutzer).** Bei jeder neuen oder geänderten Linse über alle Zauber und Stufen vergleichen.
  Die Berstlinse zündet höchstens einmal je Sekunde, und eine Explosion löst keine weitere aus (vom Nutzer). Wo ein Zauber sonst nur wenige zugleich trifft, ist sie
  schwächer (`WENIGE`), ebenso die Funken der Glutlinse. Für die Linsen mit eigenem Takt gilt dasselbe (`RUHIG`). Aus demselben Grund ist das Pentagramm der Bannlinse bei Kettenblitz und Sonnenuhr auf den ersten Stufen schwächer (`BANN_JUNG`). Die Siegellinse ist ihr Gegenstück: stark gegen einen, wenig gegen viele.
- **Glutlinse:** Aufgehobene Glut steckt als Funke im Zauber (`S.ladung`), höchstens zwölf. Erst wenn er trifft, springen alle los, höchstens einmal je Sekunde.
  Sie lässt sich nur in ganzen Nächten beurteilen: Mit sechs Zaubern hebt man rund 430 Glut in der Minute auf, mit einem allein nur ein Sechstel davon.
- **Vergeltungslinse (vom Nutzer):** Sie hilft nicht dauernd, sondern rettet in der Not. Unter der Hälfte des Lebens (`NOT`) trägt die Zauberin eine Rüstung aus rotem Glas,
  und was sie einsteckt, löst eine Welle aus. Rüstung und Welle gibt es nur einmal, egal wie viele dieser Linsen da sind. Gegner fliehen nie vor ihr, das hat er abgelehnt.
- **Stufen (vom Nutzer, 30.12.2026, vorher 5 und danach Evolutionen von 6 bis 10):** Ein Zauber geht von Stufe 1 bis 8 (`REIF`). Steht er dort, leuchtet ein Fenster für seine Evolution auf.
  Eine Linse ist dafür keine Voraussetzung mehr (vom Nutzer, 31.12.2026): Die Regel stand im luftleeren Raum, und Regeln sollen sich durch die Spielmechanik erklären, nicht durch eine Szene im Nachhinein.
  Die Evolution ist sofort fertig und hat keine Stufen, innen zählt sie als Rang 10 (`HOECHSTRANG`). So kommt sie später, muss erkämpft werden und fühlt sich wie die Rettung in großer Not an.
  Im Spiel heißt es Stufe, im Code `rang` und `raenge`, denn `stufe` ist dort die Zahl der Aufstiege. Nur Talente haben auch im Spiel Ränge.
  Jede Evolution ist deutlich mächtiger und prächtiger als ihr Zauber auf Stufe 8 (vom Nutzer). Im Zweifel nimmt man den Zauber optisch zurück, nicht die Evolution. Ausreißer unter den Evolutionen darf man heben.
  Ein Test verlangt mindestens ein Fünftel mehr Schaden in der Menge.
- **Plätze sind die Felder des Fensters** (`plaetze` in `src/regeln/karten.js`, Grenze je Level in `GRADE`, `src/regeln/heldin.js`): Die Nacht beginnt in jedem Level mit vier. In Level 2 und 3 setzt der zweite besiegte Anführer das fünfte Feld ein, in Level 3 der dritte das sechste. Was erst dann erwacht, beginnt auf Stufe 2 oder 3.
  In Level 1 bringt die dritte gezündete Evolution ein fünftes Feld (`ab`, vom Nutzer, 01.01.2027), damit ein Aufstieg spät in der Nacht noch etwas bringt: Vorher waren bei vier Evolutionen im Schnitt acht Aufstiege leer. Bis dahin zeigt das Fenster dort nur vier Felder (`felderzahl` in `masken.js`).
  Ein Feld zeigt die Farbe des Elements, die Linse sitzt als goldenes Medaillon am Rand des eigenen Feldes, eine Evolution leuchtet heller (`levelfenster` in `src/oberflaeche/grafik.js`). Zu sehen ist es bei der Wahl des Levels und in der Pause unter „Zauber dieser Nacht“.
- **Drei Quellen, klar getrennt** (`src/regeln/karten.js`): Der Aufstieg weckt Zauber und hebt sie um eine Stufe. Truhen der Anführer geben Linsen.
  Fenster geben Evolutionen, und die zündet sie selbst. Beim Aufstieg weckt mindestens eine Karte etwas Neues, solange ein Platz frei ist, und eine stärkt einen der
  beiden Zauber, die am weitesten sind. In einer Truhe liegen drei verschiedene Linsen für je einen Zauber. Hat ein schlafender Anführer sie bewacht, ist es nur seine, und sie wählt den Zauber dafür. Unter dem Zauber auf der Karte zeigen dieselben Kästchen wie oben in der Nacht seine Stufe (vom Nutzer).
  Ändert eine Stufe das Bild des Zaubers, sagt die Karte es in einem Satz („Die Hiebe treffen jetzt rundum.“, `neu` in `src/regeln/zauber.js`) statt „Evolution: noch 3 Stufen“, denn das zeigen schon die Kästchen. Auf der Karte zu Stufe 8 steht, dass man am Fenster den Wächter besiegen muss (vom Nutzer, 01.01.2027).
  Beim Aufstieg ebenso, was die Karte dazubringt, ist grün, auch die neue Stufe als Zahl, und rechts unten am Zauber sitzt klein die Linse, die darin steckt (vom Nutzer).
- **Der gewählte Zauber wirkt sofort (vom Nutzer, 01.01.2027)** (`gleich` in `src/regeln/wirken.js`), ob er erwacht, aufsteigt oder sich entwickelt: So sieht man gleich, was die Wahl gebracht hat. Vorher wartete man im Schnitt 1,2 Sekunden, beim Sonnenrad bis zu 5.
  Ein Sonnenrad, das gerade steht, hat die neuen Strahlen schon und bekommt kein zweites dazu. Kommt eine Wolke dazu, lösen die neuen die alte an ihrem Ort ab. Fläschchen einer alten Spirale, die noch nicht geworfen sind, fallen nicht mehr.
- **Nachglühen (vom Nutzer, 31.12.2026, neu gefasst am 01.01.2027)** (`glueht` in `src/regeln/karten.js`): Liegt beim Aufstieg eine Karte da, die einen Zauber auf Stufe 8 hebt, glühen die anderen Zauber bis Stufe 5 und bringen sofort zwei Stufen. Die Wahl lautet: jetzt eine Evolution oder zwei Stufen für einen anderen.
  - Dann liegen alle wachen Zauber da, die noch steigen können, und ein schlafender, wenn ein Platz frei ist, damit nicht der Zufall entscheidet. Ab Stufe 6 glüht keiner (vom Nutzer, 01.01.2027): Von dort spränge er selbst auf Stufe 8 und wäre neben einem auf Stufe 7 immer die bessere Karte. Gaben glühen auch nicht. Mit der Wahl ist es vorbei, gespeichert wird dafür nichts.
  - **Wozu:** Bei uns führt jede Karte zu einer Evolution. Das Nachglühen soll kommen, wenn es wichtig wird (vom Nutzer). Bis Fassung 159 glühte eine liegen gelassene Karte bis zum nächsten Mal nach, das war oft und selten eine Entscheidung.
  - Der Wächter wird dafür nicht eigens stärker: Er wächst ohnehin, in Level 1 mit der Stufe der Zauberin, sonst mit der Zeit, wer wartet, zahlt also schon. Nimmt der Nutzer laut Berichten immer die zwei Stufen, wieder ansprechen.
  - Die Karte trägt einen weichen warmen Schein ohne harte Kante und sagt „Glüht: zwei Stufen auf einmal“. Der Nachtbericht zählt mit, wie oft geglüht und was genommen wurde.
- **Eine Nacht** dauert in jedem Level 20 Minuten (vom Nutzer), dann kommt der Endgegner (`src/regeln/regie.js`). Der ganze Plan mit seinen Gründen steht in `PROGRESSION.md`.
  - Fünf deutlich verschiedene Phasen (`PHASEN`) ab Minute 0, 2, 5, 9 und 14: Stille, Jagd, Gedränge, Dornen, letzte Stunde. Jede bringt neue Gegner und dauert länger als die vorige.
    In Level 2 und 3 ist es genau eine neue Art, und mit jeder Phase wird es kurz leerer, dann voller als zuvor (`DICHTE`). Level 1 hat Wellen, siehe „Gegner und Wellen in Level 1“. Eine Glocke und anderes Licht zeigen den Wechsel, kein Text, keine Pause.
  - Die erste Minute ist ruhig (vom Nutzer): Höchstens 8 Gegner zu Beginn, damit Zeit bleibt, sich hinzustellen und Glut zu sammeln.
  - Der Takt (`REGIE`, je Level eine Liste): In Level 1 kommen Anführer mit Truhe in Minute 2, 7, 11,5 und 15,5. Zerbrochene Fenster haben keine festen Zeiten (vom Nutzer, 30.12.2026).
  - Ein Fenster leuchtet auf, sobald ein Zauber Stufe 8 hat (`fensterWachen`), immer nur eines, in der Farbe des Zaubers. Kommt sie näher, erwacht dort ein Wächter, jeder stärker als der letzte. Er
    verfolgt die Zauberin wie ein Anführer und kehrt nie zurück. Solange er wach ist, kommt nur halb so viel Nachschub (`WACHE`, vom Nutzer freigegeben), er selbst wird nicht schwächer.
    Fällt er, steigt der Nachschub über 20 Sekunden wieder auf das volle Maß (vom Nutzer, 01.01.2027, „erstmal“). Vorher kam alles auf einen Schlag zurück, beim vierten Wächter mitten in die letzte Phase.
    Keine festen Obergrenzen für seine Zähigkeit (vom Nutzer, 31.12.2026): Das wäre zu leicht und nähme dem Spiel eine faire Wand.
    Ist er besiegt, setzt sich das Fenster zusammen, und man wählt: beide Evolutionen eines reifen Zaubers, dazu eine eines zweiten. Ist danach noch einer reif, leuchtet gleich das nächste auf. Fenster verfallen nie, sie rücken nach.
  - **Jedes Level hat seine eigene Dramaturgie** (vom Nutzer, 02.01.2027). Eine Nacht erzählt einen Verlauf: Mühe, Gefahr, Belohnung, Ernte und Atempause wechseln sich ab und steigern sich bis zum Finale. Wellen, Anführer und Ereignisse dienen diesem Bogen und werden zusammen geplant, nicht jedes für sich.
    Jedes Level baut seinen Bogen anders auf, damit es sich anders anfühlt und nicht nur schwerer ist. Ausgenommen sind Speziallevel, falls es einmal welche gibt. Eine feste Zahl von Ereignissen je Phase gibt es nicht mehr, die hat der Nutzer dafür gestrichen.
  - Ereignisse: in Minute 3,5 der Schwarm, in Minute 8 in Level 1 der glühende Anführer, in Level 2 der Sarg und in Level 3 ein ausgelostes, in Minute 12,5 eines, das ausgelost wird (`LOSE`), in Minute 18,5 die Einkreisung. In Level 1 kreisen dazu drei Wände ein. Jedes verlangt etwas anderes:
    - Schwarm: ausweichen. In Level 1 sind es mehrere dichte Wolken (`ZUG`), die geradeaus durchs Bild ziehen.
    - Einkreisung: ausbrechen. Ein dichter Kreis aus Gargoyles zieht sich langsam zu. Sie lassen sich als einzige Gegner nicht beiseiteschieben. Ist die Zauberin draußen oder der Kreis eng, löst er sich auf. Nie im Bild auftauchen lassen: Er beginnt immer außerhalb (vom Nutzer, 02.01.2027). Bei einer Wand in Level 1 ist er ein großes Oval, siehe „Der Bogen von Level 1“.
    - Sarg: hinlaufen. Fledermäuse strömen heraus, bis man ihn zerbricht. Darin liegt viel Glut. Er verschwindet nach 45 Sekunden von selbst.
    - Glühender Anführer (`GLUEHEND`, vom Nutzer, 01.01.2027): kämpfen oder fliehen. Die Ansage nennt beides und was es bringt: „Besieg ihn für zwei Stufen oder häng ihn ab!“ Er ist so zäh wie jeder Anführer, aber weder flink noch eisig noch dornig, damit man ihm davonlaufen kann. War er im Bild und ist ganz daraus verschwunden, ist man ihm sofort entkommen (vom Nutzer). Eine Frist hat er nicht (vom Nutzer, 01.01.2027): Er jagt sie, bis er fällt oder sie ihn abhängt. Bis Fassung 164 erlosch er nach 45 Sekunden, das sah aus wie ein Sieg ohne Lohn.
      Besiegt hinterlässt er keine Truhe: Seine Glut geht sofort in einen wachen Zauber bis Stufe 5 über und hebt ihn zwei Stufen (Auswahl `beute` in `karten.js`, kein Neumischen). Danach sagt das Spiel an, welcher Zauber auf welche Stufe gestiegen ist, und sein Zeichen oben leuchtet auf (`gestiegen` in `src/oberflaeche/app.js`, vom Nutzer). Gibt es keinen, heilt sie ganz. So zahlt man für die zwei Stufen mit Gefahr und nicht mit einer Linse. Anführer bringen Linsen, Wächter Evolutionen, der glühende Anführer Stufen.
  - Der nächste Aufstieg kostet immer 24 Glut mehr als der vorige (`bedarf` in `src/regeln/funde.js`). Eine volle Nacht bringt rund 36 Aufstiege. 31 braucht es, um vier Zauber zu wecken und auf Stufe 8 zu bringen, jedes genommene Nachglühen spart einen, der glühende Anführer zwei.
  - Solange ein Wächter zerspringt und einen Augenblick nach dem Zünden steht das Spiel still.
- **Selbst zünden, in jedem Level** (`zuenden` in `src/regeln/karten.js`): Nach dem Fenster liegt die gewählte Evolution in `S.hand` und wartet unten rechts, der Zauber bleibt auf Stufe 8. Gezündet entwickelt er sich für den Rest der Nacht, und alle gewöhnlichen Gegner im Umkreis der Wucht fallen.
  Anführer, Wächter, Endgegner und Sarg werden nur gestoßen. Sie schützt die Zauberin kurz. Man darf mehrere halten, der nächste reife Zauber bekommt sein Fenster trotzdem. Was am Ende der Nacht noch wartet, ist verloren. Entdeckt ist sie schon mit der Wahl.
  Ein kurzer Tipp zündet, Ziehen ab dem Knopf lenkt, ein zweiter Finger zündet sofort (`TIPP` in `src/oberflaeche/app.js`). Die Glocke in Level 3 gehorcht genauso.
  Evolutionen dürfen nicht zu früh zu zünden sein, sonst sind sie kein Lohn für die Mühe (vom Nutzer). Darum bleibt der Weg dahin: Stufe 8, Fenster, Wächter.
- **Schlafende Anführer, Level 2** (`SCHLAF` in `src/regeln/regie.js`): Von Anfang an schlafen drei verstreut, je einer der drei Stärken. Je weiter weg, desto stärker. Jeder bewacht eine feste Linse, der stärkste zwei, am Rand des Bildes stehen Stärke (ein bis drei Rubine) und Linse.
  - Kommt sie in den roten Kreis, erwacht er und verfolgt sie wie jeder Anführer. Seine Stärke steht fest und wächst nicht mit der Zeit (vom Nutzer bevorzugte Fassung, 30.12.2026).
  - Je Stärke kommen zwei in einer Nacht, der zweite erst, wenn der erste besiegt ist. Wer zu weit weg gerät, rückt nach. Sie liegen möglichst in einer anderen Richtung als die übrigen und als ein Fenster (`abseits`).
  - **Warum drei Stärken:** Wer gut ist, holt sonst alle früh. So gibt es immer einen, der noch zu schwer ist. Wer keinen weckt, bekommt keine Linsen und kein fünftes Feld.
- **Gerufene Anführer, Level 3** (`RUF` in `src/regeln/regie.js`): Die Glocke hängt unten links, die Zahl daran sagt, der wievielte Ruf es wäre. Jeder ist deutlich stärker als der vorige, egal wann sie ruft, danach ruht die Glocke zwei Sekunden. Ohne Ruf kommt keiner, eine Obergrenze gibt es nicht.
  Gold bringt jeder Ruf mehr (`GOLD.ruf`). Wer früh oft ruft, hat früh Linsen und Felder und lebt gefährlich.
- **Scheitern gehört dazu (vom Nutzer, 30.12.2026):** Den Endgegner eines neuen Levels erreicht auch ein geübter Spieler in den ersten Nächten nicht. Es ist kein Spiel für Gelegenheitsspieler, muss aber nicht extrem hart sein.
  - Richtwerte für Level 1 (vom Nutzer bestätigt, 30.12.2026), aus einer Recherche in ähnlichen Spielen (`PROGRESSION.md`): Die ersten Nächte enden nach 3 bis 8 Minuten. Den Endgegner erreicht man nach etwa zwei bis drei Spielstunden, besiegt ist er nach etwa drei bis fünf.
    Genau eingemessen wird nach den Nächten, die der Nutzer spielt.
  - `tests/schwierigkeit.test.js` überwacht es mit der Hand eines geübten Menschen (`hand` in `src/ki/spieler.js`). Die fehlerfreie Test-Spielerin taugt dafür nicht, sie spielt weit besser als ein Mensch.
  - Am 30.12.2026 wurden die Gegner härter, zusammen mit stärkeren Talenten. Die Talente sind seit dem 01.01.2027 wieder schwächer, die Gegner noch nicht angepasst. Was das ausmacht, steht in `PROGRESSION.md`.
- **Fortschritt über die Nächte** (`src/regeln/fortschritt.js`, vom Nutzer bestätigt): Level 1 beginnt mit vier Zaubern, drei Linsen und drei Talenten und endet mit acht, sechs und sechs.
  Mit Level 2 kommen Feuerwalze, Gewitterwolke, Elementlinse und Vielfaltlinse dazu, mit Level 3 Eispanzer und Sonnenuhr (`neu` in `GRADE`). Die übrigen Linsen und Talente gibt es bisher nur unter „Alles offen“.
  - Freigeschaltet wird durch **Taten** (vom Nutzer, 30.12.2026, vorher durch Scherben je Phase, das war ohne Anleitung nicht zu verstehen). Im Lager steht das große Fenster mit zehn Scheiben. Jede verlangt eine Tat und schaltet dafür etwas frei.
    Alle sind von Anfang an offen und hängen nicht voneinander ab, nichts davon kostet Gold. Tippt man eine an, steht da die Tat, wie weit man ist und was es dafür gibt. Die Scheibe füllt sich mit dem Fortschritt.
    Ist sie voll, brennt hinter ihrem Zeichen ein Licht mit goldenem Reif (vom Nutzer, 31.12.2026): So sind freie Scheiben auf einen Blick von fast vollen zu unterscheiden.
  - Ziele, Texte und was eine Nacht beiträgt, stehen nur in `TATEN`. Eine Tat zählt über alle Nächte zusammen (`alle`) oder muss in einer einzigen gelingen. Gelingt sie, leuchtet noch in der Nacht auf, was sie bringt, die Belohnung gibt es ab der nächsten.
    Bessere Zauber, Linsen und Talente liegen hinter schwereren Taten (vom Nutzer). Keine Tat soll zu einer Spielweise verleiten, die keinen Spaß macht. Ideen für weitere stehen in `VORBILD-TATEN.md`, dort auch die dauerhaften Verbesserungen von Vampire Survivors mit Werten und Preisen.
  - Sechs Ziele sind seit dem 01.01.2027 gestreckt (vom Nutzer): Nach drei Nächten war sonst schon das meiste frei. Flinke Finger verlangt jetzt, in vier Nächten jeweils einen anderen Zauber zuerst zu entwickeln (`P.erste`). Was frei war, blieb frei.
  - **Das Zauberbuch hat ein Gedächtnis (vom Nutzer, 01.01.2027)** (`merken` in `fortschritt.js`, `P.weit` je Level): Der Rand um jeden Startzauber zeigt in fünf Bögen, wie viele Phasen man mit ihm überstanden hat, ein Stern den Sieg. Es gibt dafür weder Gold noch Kraft.
  - Die runde Scheibe oben leuchtet, wenn der Endgegner besiegt ist, und öffnet das nächste Level.
  - Die erste Nacht beginnt ohne Auswahl mit dem Feuerball, danach wählt man unter den offenen Zaubern. Die Händlerin kommt nach der ersten Nacht und verkauft nur offene Talente.
  - Freischalten macht nie schwächer: Jeder neue Zauber ist im selben Level so viel wert wie die, die man schon hat.
- **Zauber schlicht halten (Vorgabe):** Gezeigt wird nur, was wirkt: die Schadenszone und das, woraus der Schaden kommt (Wolke, Schwert,
  Kristall). Außerhalb der Schadenszone kein Schein, kein Nachleuchten, kein Abdunkeln des Bodens und keine Hilfslinien an den Grenzen.
  Ein- und Ausblenden ist erlaubt.
- **Bild und Trefferzone (Vorgabe):** Kleine Abweichungen sind erlaubt, jede mit einem Grund.
  - Angriffe der Gegner: streng. Was die Zauberin trifft, muss man sehen. Im Zweifel ist die Gefahr kleiner als das Bild, nie größer.
  - Eigene Zauber: Das Bild darf kleiner oder ruhiger sein als die Wirkung, wenn es der Übersicht hilft. Das gilt vor allem dicht an der
    Zauberin: Ein Zauber darf dort treffen, ohne dass man ihn sieht (so die Splitter des Eispanzers unter seinen Hüllen).
  - Nie umgekehrt: Ein Zauber, der sichtbar über einen Gegner geht, trifft ihn auch. Schaden im Takt ist erlaubt.
  - Der äußere Rand stimmt immer, aus ihm liest man die Reichweite ab.
- **Zauberbilder selbst prüfen (Vorgabe):** Jedes neue oder geänderte Zauberbild vor dem Veröffentlichen ansehen, allein und zusammen mit
  anderen nahen Zaubern im Gedränge, und ungefragt nachbessern. Die Fragen dabei: Erkennt man die Zauberin und die Gegner dicht bei ihr?
  Ist die Mitte ruhig genug? Hebt er sich von den anderen ab? Stimmen der Rand und die Regeln oben?
- **Überschneidungen nahe an der Zauberin prüfen (Vorgabe):** Zu jedem neuen oder geänderten Zauberbild gehört ein Bild zusammen mit einem
  Eiszauber bei voller Schichtzahl und eines ohne Hüllen. Der Platz um sie herum gehört ihr, dem Lebensbalken und den Hüllen des Eispanzers. Wie groß er ist, richtet sich
  nach dem, was gerade da ist (vom Nutzer, `platzVon`): Ohne Hüllen beginnen Strahlen dicht bei ihr, damit man sie ganz sieht, mit Hüllen oder der Rüstung der Vergeltungslinse
  knapp außerhalb davon. Kommt oder geht eine Hülle, gleitet der Abstand. Das betrifft nur das Bild, nie die Trefferzone. Sie selbst steht immer für sich auf ihrer Fläche (vom Nutzer),
  Dauerhaftes unter ihr bleibt durchscheinend. Was in den Regeln einen festen Abstand hat (Monde, Kaleidoskop, Kristall), hält 70 Einheiten. Teile anderer Zauber wie Linsen, Klingen, Kristalle, Sonnen oder die Strahlen des Sonnenrads stehen außerhalb und liegen auf keinem davon. Der Schaden darf dort
  unsichtbar schon weiter innen beginnen, siehe oben. Auch mit mehr Anzahl durch Volle Hände prüfen.
- **Zauber unterscheidbar halten (Vorgabe):** Jeder Zauber und jede Evolution fördert eine eigene Spielweise oder Stellung. Die beiden Zauber
  eines Elements haben getrennte Mechaniken:
  - Feuer: Der Feuerball fliegt auf den Nächsten und explodiert, nur die Feuerwalze lässt den Boden brennen. Der Flammenkreis bleibt liegen, wo er gelegt wird.
  - Eis ist das Schutzelement (Vorgabe): Es tauscht Kraft gegen Schutz. Jeder Eiszauber schützt auf seine Art, macht dafür weniger Schaden
    und trägt auf der Karte ein Schild. An den Wellen der Frostwelle zerspringen Dornen, der Eispanzer fängt Treffer ab, der Spiegelsaal
    wirft Dornen zurück, die einen Spiegel treffen, die Eisfestung hält alles draußen. Kein anderes Element friert ein: Gefroren sieht nur
    aus, wen Eis festhält, wen Blitz, Licht oder Wasser betäubt, der steht nur still.
    Die drei Wellen: Die Frostwelle trifft ihren Kreis. Der Eisbruch friert alles ein und birst überall zugleich. Der Scherbenfrost ist eine Kettenreaktion (neu aufgebaut am 31.12.2026,
    vorher war er fast dieselbe Doppelwelle wie die ausgebaute Frostwelle, der Nutzer wollte kein Flickwerk): Die Welle vereist, wer nahe ist, aus dem Eis brechen im festen Takt (`EIS`) Scherben und vereisen
    jeden Nachbarn, Sprung um Sprung nach außen. Jeder kommt je Einsatz nur einmal dran, Volle Hände gibt einen Sprung mehr. Eine Kette ist kürzer als ihr Cooldown, danach ist gut eine Sekunde Pause, mit Volle Hände eine halbe (vom Nutzer, 01.01.2027: Vorher ging eine in die nächste über).
    Im Bild birst das Eis einmal um jeden Gegner, und zu jedem Nächsten fliegt genau eine Scherbe. Unter der Zauberin liegt nichts.
    Seine Welle ist ein Kranz aus hohen Kristallen (`eiskranz`, vom Nutzer gewünscht), größer als jede Frostwelle. Er steht, solange das Eis hält, und zerspringt mit ihm. Die Kristalle wachsen erst außerhalb der Hüllen des Eispanzers. Zwei vorgemalte Bilder, gemessen nicht teurer als der alte Ring. Größere Kränze und Eisblumen am Boden machten ihn zur teuersten Evolution beim Zeichnen.
  - Blitz: Der Kettenblitz trifft sofort einzelne, die Gewitterwolke pendelt zwischen nah und fern. Das Polarlicht zieht als Vorhang übers Feld.
  - Wasser: Weihwasser macht Boden gefährlich, die Flutwelle schafft Platz. Nur Weihwasser, Gral und Geysire weihen, Flutwelle, Tsunami und Sturmflut nicht mehr (vom Nutzer): Man merkte es kaum, sie hielt damit 6 % länger durch. Eis und Wasser sind auch im Aussehen klar getrennt.
  - Licht: Die Sonnenuhr reicht weit und rückt Schlag auf Schlag weiter, das Sonnenrad ist nah und dreht sich. Beide gehen an und aus.
    Das Sonnenrad hat auf Stufe 1 bis 8 einen, zwei, zwei, drei, vier, vier, fünf und fünf Strahlen: Zwei auf Stufe 2 sind gut, der fünfte kommt erst auf Stufe 7 (vom Nutzer, 02.01.2027, vorher auf 5 und auf 7 schon sechs).
    Dafür trifft jeder Strahl härter, denn beim Schaden liegt es nur auf Platz 9 von 12. Auf Stufe 3 werden die Strahlen länger.
    Die Sonnenuhr schießt Salven kleiner Sonnen, keine Strahlen, sonst ist sie ihren Evolutionen zu ähnlich (vom Nutzer). Eine Salve beginnt genau auf ihrer Stunde,
    jede Sonne fliegt 6 Grad weiter im Uhrzeigersinn und bis zum Bildrand. Die Dauer bestimmt, wie viele Sonnen eine Salve hat (`SALVE` je Sekunde), ein Rest geht
    in die nächste über. Auf Stufe 1 ist es eine einzige Sonne, auf Stufe 5 sind es zweimal fünf (vom Nutzer), auf Stufe 8 zweimal sieben. Eine Sonne erlischt am ersten Gegner, ab Stufe 3 durchschlägt sie einen, ab Stufe 5 zwei, ab Stufe 7 drei (`durch`).
    Sie bleibt auf den zwölf Stunden: Fünf Sonnen zu 6 Grad füllen genau den Weg bis zur nächsten Stunde, bei größeren Sprüngen blieben Lücken.
    Auch die Strahlen des Prismas stehen immer genau auf einer der zwölf Stunden, auch mit Talenten, und reichen bis zum Bildrand.
    Es ist ein Leuchtturm (vom Nutzer): von Anfang an zwei Lichtkegel einander gegenüber, die pulsieren. Mehr Kegel gibt es wenn möglich nur im
    Doppelpack, `anzahl` zählt deshalb Paare. Zwei Kegel springen um 45 Grad, vier wechseln zwischen + und ×, sechs springen um 30 Grad in die Lücken (vom Nutzer).
    Die Kegel reichen bis zum Bildrand, und ihr Schaden ist überall genau so breit wie ihr Bild (`kegel`).
    Nur ganz innen trifft er schon unsichtbar: Die Linsen stehen außerhalb der Hüllen des Eispanzers (vom Nutzer), auch bei drei Schichten, und des Lebensbalkens.
    Alle drei teilen sich einen Zeitplan (vom Nutzer): Eine Runde dauert 12 Sekunden, ab Stufe 2 10,8, bei den Evolutionen 8,4. Das Leuchtfeuer schlägt alle zwei Stunden. Schneller kommt man
    mit dem Hinstellen nicht hinterher (vom Nutzer, vorher 6,8 bis 4,4). Talente und Linsen treffen alle gleich. Neue Werte immer als ganze Spielschritte je Stunde (`jeStunde`).
  - Umlauf (vom Nutzer): Ähnliche Zauber, deren begrenzte Schadensflächen sich um die Zauberin drehen, drehen sich vergleichbar schnell. Das macht
    es leichter, sich richtig hinzustellen. Andere Themen dürfen ein anderes Tempo haben, wenn es zu ihnen passt. Eine Runde dauert: Sonnenuhr 12 und 10,8
    Sekunden, ihre Evolutionen 8,4, Räder aus Licht und der Flammenkreis 5 (`RAD`), kreisende Klingen 4 (`SCHNITT`), die Gewitterwolke 9.
    Langsamer als 4 Sekunden bekommen die Klingen zu große Lücken.
    Bei jedem neuen oder geänderten Zauber die Umlaufzeit im laufenden Spiel nachmessen.
  - Vorhersehbar (vom Nutzer): Bei Zaubern mit fester Bahn lässt sich einschätzen, wohin der nächste Einsatz geht, auch mit Talenten. Darum rückt die Richtung
    mit jedem Wurf weiter, nie mit der Zeit, und immer zur nächsten Stelle im Uhrzeigersinn. Jeder Zauber merkt sich, wohin sein nächster Einsatz geht (`S.stelle`), und macht nach jeder neuen Stufe und
    Evolution dort weiter (vom Nutzer, 30.12.2026). Passt die Stelle nicht ins neue Muster, gilt die nächstgelegene, höchstens einen halben Schritt daneben. Schließen sich die Wogen zum Ring, geht dabei immer eine nach oben.
    Die Linse einer Woge wirkt immer gleich weit draußen und noch im Bild, auch wenn die Woge weiter rollt (`BRICHT`).
    Ein Test prüft das für alle Stufen und Evolutionen. Dafür gibt es zwei Muster,
    und bei jedem Zauber wird einzeln entschieden, welches passt (vom Nutzer). Keines ist die Vorgabe, die Wahl steht mit ihrem Grund hier:
    - Uhrzeit (`STUNDE`): jeder Einsatz eine Stunde weiter, 30 Grad. Passt, wenn ein Zauber selbst streut oder den Kreis lückenlos nacheinander abgehen soll.
      Sonnenuhr (ihre Salve füllt genau den Weg bis zur nächsten Stunde) und Prisma (ein einzelner schmaler Strahl, der wie ein Zeiger wandert).
    - Sprung (`sprung`): Was zugleich losgeht, steht gleichmäßig ringsum, der nächste Einsatz springt in die Mitte der Lücken. Eines allein oder zwei gegenüber gehen in
      Schritten von 45 Grad, sonst kämen sie nie in die Schrägen. Passt zu wenigen großen, breiten Wirkungen, die ein klares, symmetrisches Bild geben sollen.
      Leuchtfeuer und Feuerwalze (vom Nutzer), dazu Feuersturm, Mondsichel und Mondsplitter. Der Feuersturm zieht von dort in einer Spirale hinaus und lässt gut sichtbar brennenden Boden zurück (vom Nutzer).
      Er bleibt um die Stelle, an der er entstand, so unterscheidet er sich vom Doppelmond.
    Mit jeder Anzahl und jedem Tempo prüfen.
    Die Splitter des Eispanzers und seiner Evolutionen drehen sich gar nicht (vom Nutzer): immer dieselben Richtungen, der erste nach oben. Auf Stufe 1 sind es oben, rechts, unten und links.
    Im Spiegelsaal laufen sie mit der Zauberin mit, wie die Spiegel (vom Nutzer). Das Kaleidoskop ist nicht durchscheinend (vom Nutzer). Jedes seiner Muster beginnt in derselben Stellung (Vorschlag, vom Nutzer bestätigt).
    Alle vier bestehen aus denselben Rauten, kleine Unterschiede in der Größe sind in Ordnung, und keine zwei sind gleich, auch nicht gedreht oder gespiegelt (vom Nutzer, 30.12.2026). Das cremefarbene ist die Blüte im Kranz, vom Nutzer ausgesucht.
  - Klinge: Geisterklinge nah, Mondsichel fern. Die Geisterklinge hat ohne Talent höchstens zwei Klingen (vom Nutzer). Dafür wachsen ihr Bogen
    (`bogen` in Grad), ihre Größe und mit dem Bogen die Dauer des Schwungs, bis beide ab Stufe 5 zusammen den ganzen Kreis abdecken.
    Einen Kranz um sie hat nur die Klingenmühle, der Klingensturm schießt in Laufrichtung.
- **Entdecken:** Eine Evolution gilt als entdeckt, sobald man sie einmal gewählt hat. Man braucht das nicht, um sie wieder zu bekommen, es
  füllt das Zauberbuch und zählt für eine Tat am großen Fenster, Gold gibt es dafür keines. Unentdeckte liegen etwas öfter auf den Karten. Lager und Pause verraten sie nicht. Im Lager
  wird nichts festgelegt, was die Wahl in der Nacht einschränkt.
- **Rote Glut** (`GLUT` in `src/regeln/funde.js`, vom Nutzer): Glut fällt immer als gewöhnliches Stück und verfällt nie. Liegen mehr als 400, auch außerhalb des Bildes, geht das am weitesten
  entfernte in den roten Stein (`roteGlut`). Er ist nur die Reserve: Nichts geht verloren, aber gewöhnliche Glut zu sammeln soll sich lohnen, und niemand soll rote Steine jagen müssen.
  - Es ruht nie mehr als einer. Er entsteht beim ersten dieser fernen Stücke, wächst ohne Obergrenze und behält den vollen Wert. Hebt sie ihn auf, macht der nächste Überschuss einen neuen.
  - Ist er weiter als zwei Bildschirmbreiten entfernt oder 30 Sekunden am Stück nicht im freien Bild, springt er ins freie Bild (`steinplatz`), am liebsten seitlich, nie in ihre Reichweite, auf ihren Weg oder unter eine Anzeige. Das freie Bild
    misst die Oberfläche (`freiraum` in `src/oberflaeche/leinwand.js`) und gibt es `schritt` mit. Findet sich kein Platz, bleibt er liegen und versucht es im nächsten Schritt wieder.
  - Kein Pfeil, keine Zahl, kein Hinweis, das lüde zur Jagd ein. Drei Größen, gemessen am Bedarf des Aufstiegs bei seiner Entstehung, zeigen, ob er sich lohnt. Beim Aufheben steht der Betrag da.
  - Glut gibt nur Erfahrung, die Farbe löst nichts weiter aus. Auch für die Glutlinse zählt ein roter Stein wie jeder andere.
  - Ein Test rechnet über ganze Nächte nach, dass nichts verloren geht und nichts doppelt zählt.
- **Was eine Stufe bringt (vom Nutzer):**
  - Jeder Zauber wird einzeln abgestimmt. Keine Stufe muss mehr ein fester Sprung sein, etwa Stufe 4 mit dem zweiten Geschoss, dafür gibt es zu viele Stufen (vom Nutzer, 31.12.2026).
  - Jede Stufe muss man spüren. Am besten sieht man sie: mehr, größer, weiter, schneller oder anders. Reiner Schaden ist erlaubt, wenn Gegner dadurch merklich früher fallen, aber nie zweimal direkt hintereinander (vom Nutzer bestätigt, 31.12.2026).
    Mit Abstand sind auch zwei in Ordnung, wie 6 und 8 bei der Flutwelle (vom Nutzer). Dass nie zwei aufeinander folgen, prüft ein Test. Ob Gegner früher fallen, rechnet man beim Abstimmen nach: Treffer bis zum Tod vorher und nachher,
    zu der Minute, in der die Stufe meist kommt. Stand 1.0.137, Stufe 6 in Minute 7: Mittlere und zähe Gegner fallen bei allen zwölf Zaubern früher.
  - Sichtbar ändert sich ein Zauber dort, wo es zum Thema oder zur Mechanik passt, nicht nach festem Plan. Das darf schon auf Stufe 2 sein, wie bei der
    Peitsche in Vampire Survivors, aus der da zwei werden.
  - Stufe 1 zeigt so wenig wie möglich (vom Nutzer): eine Sonne, ein Strahl, eine Wolke mit wenigen Blitzen, vier Splitter, ein Blitz für einen Gegner. Bis Stufe 5 wächst
    der Zauber deutlich sichtbar, danach verhaltener, damit die Evolution sich abhebt. Ausgleichen soll das zuerst der Schaden, die Fläche nur, wenn es nicht reicht. Was nur in eine Richtung wirkt, muss dabei von selbst
    reihum gehen oder die Seite wechseln, sonst trifft es auf der Flucht nichts. Ausnahme: Die Flutwelle beginnt mit zwei Wogen, dafür schwächeren (Vorschlag, vom Nutzer bestätigt).
  - Das Ziel, auf das man hinarbeitet, ist die Evolution.
- Keine Stufe, keine Linse und kein Talent darf wirkungslos sein.
- **Talente** sind das einzige, was dauerhaft stärker macht: passiv, für Gold, jedes für sich, jederzeit kostenlos
  zurückzusetzen. In der Nacht geben Karten nur Zauber und Linsen.
  **Talente nie ändern, ohne den Nutzer vorher zu fragen** (vom Nutzer, 31.12.2026): weder Werte noch Preise, Ränge oder Regeln. Die Frage nennt alte und neue Zahl und steht für sich, nicht als Halbsatz in einem Bericht.
  Werte und Ränge richten sich nach dem Grundspiel von Vampire Survivors, wo es dort ein Gegenstück gibt (vom Nutzer, 01.01.2027, Liste in `VORBILD-TATEN.md`), ohne das, was erst später dazukam. Die Preise sind unsere eigenen von vor dem 30.12.2026.
  Dicke Haut (`ruestung`) nimmt jedem Treffer einen festen Betrag, mindestens 1 kommt durch. Dornen hat sie nicht mehr (vom Nutzer). Werden Fähigkeiten mit Dornenschaden gebaut, den Nutzer an die Idee dazu erinnern, vorher nicht (`PROGRESSION.md`, „Zurückgestellt: Dornenschaden“).
  Weihrauch verlängert den Segen der Schreine um 3 Sekunden je Rang. Glückskind lässt Gegner auch öfter Gold verlieren, bringt aber deutlich weniger als die Goldene Hand (vom Nutzer).
- **Gold kauft die Grundlage, nie das Beste (vom Nutzer).**
- **Gegner und Wellen in Level 1 (vom Nutzer, 02.01.2027, Lehren aus Vampire Survivors, Mad Forest).** Vorher wuchsen alle mit der Uhr mit, ab Minute 14 fiel kein Gegner mehr beim ersten Treffer, und man fühlte sich nie stark. Die Gründe und Messungen stehen in `PROGRESSION.md`.
  - **Gewöhnliche Gegner wachsen nie mit.** Jede Art hat festes Leben, festen Schaden und festes Tempo, in Minute 1 wie in Minute 19, ohne Streuung (`FEST` und `ARTEN` in `src/regeln/regie.js`). Im Tempo unterscheiden sich die Arten, innerhalb einer Art ist es gleich.
  - **Schwerer wird es durch stärkere Arten und durch Masse.** Ist ein Abschnitt zu leicht oder zu schwer, zuerst Menge und Mischung ändern (`WELLEN`), dann eine Art austauschen oder eine neue bauen, zuletzt ihren festen Wert ändern. Nie einen Faktor über die Zeit einführen.
  - **Nachschub nach Mindestzahl und Takt** (vom Nutzer, 02.01.2027, „erstmal nur Level 1“). Jede Welle legt Arten, Mindestzahl und Takt fest. Der Takt sinkt im Lauf der Nacht von 1 auf 0,1 Sekunden. Leben weniger als die Mindestzahl, füllt der nächste Takt sofort auf.
    Sind es genug, kommt je Takt genau einer von jeder Art der Welle. Ab 300 Gegnern ruhen die Wellen, nur Anführer, Wächter und Ereignisse kommen noch, ab 500 gar nichts mehr (`GRENZE`). Für den Endgegner ist immer Platz, sonst endete die Nacht nie.
  - **Spawnen zufällig 5 bis 30 %, Verschwinden bei 30 % der Bildbreite hinter dem Rand** (`ABSTAND`, vom Nutzer, 02.01.2027), an allen vier Seiten gleich und gemessen am wirklich sichtbaren Bild (`SCHIRM`), nicht an der Sichtweite der Zauber. Man sieht niemanden auftauchen. Nie eine feste Weite: Dann marschieren alle in geraden Reihen ins Bild, und eine Welle kommt auf einen Schlag.
    **Weglaufen bringt Sicherheit und kostet Erfahrung (vom Nutzer).** Wer davonläuft, wird gewöhnliche Gegner los, samt der Glut, die sie gebracht hätten, und der nächste Takt füllt mit frischen der laufenden Welle auf. Eine Wolke beginnt ganz hinter dem Rand. Anführer, Wächter und Endgegner verschwinden nie, sie rücken nach.
    Ausgenommen ist der glühende Anführer, ihm entkommt man. In Level 2 und 3 taucht ein abgehängter Gegner noch auf einer anderen Seite wieder auf.
  - **Beim Abstimmen beachten:** Mehr Schwache am Anfang machen die Nacht leichter, nicht schwerer, denn sie bringen Glut. Von einer zähen Art kommt je Takt mindestens einer, spät also bis zu zehn je Sekunde, egal wie klein ihr Gewicht ist. Ganze Laufbahnen zeigen, ob die Richtwerte stimmen. Zwei Fassungen vergleicht man besser an mindestens 160 einzelnen Nächten mit festem Profil: 16 Laufbahnen schwanken schon durch Zufall zwischen 5 und 13, die den Endgegner erreichen.
  - **`WELLEN.md` ist die Tabelle des Nutzers.** Er ändert darin Wellen, Gegner und Ereignisse auf GitHub, eingebaut wird es auf sein Wort. Vor jeder Arbeit an Wellen oder Gegnern `git pull` und `npm run wellen`: Das zeigt, was er geändert hat. Die Datei nie überschreiben, solange dort etwas steht.
    Nach jeder Änderung an diesen Werten mit `npm run wellen -- --neu` auf den Stand des Spiels bringen. Gewünschte Werte genau übernehmen und dann messen. Fällt dabei etwas auf, ihm sagen, statt es still zu ändern.
  - **Umfärben ist erlaubt,** macht aber eine eigene Art: andere Farben, etwas größer, mindestens doppelt so viel Leben wie das Vorbild.
  - **Ausgenommen sind nur Anführer, Wächter, Endgegner, Sarg und Einkreisung:** Ihr Leben ist ein fester Wert mal Stufe der Zauberin in dem Augenblick, in dem sie erscheinen (`JE_STUFE`). Ihr Schaden bleibt fest.
  - **Mühe und Macht wechseln sich ab.** Jede Minute hat ihre eigene Welle. Auf eine ruhige mit wenigen Zähen folgt eine Flut von Schwachen, die reihenweise fallen. Gleichmäßiger Druck fühlt sich nach nichts an.
  - **Der Bogen von Level 1 (vom Nutzer, 02.01.2027, nach Mad Forest): dreimal Wand, Belohnung, Ernte, dann das Finale.** Die Wände stehen in Minute 6, 9–10 und 14–16, die Ernten in 7–8, 11–13 und 17, das Finale in 19. Minute 5 ist die Ruhe davor.
    Eine Wand besteht aus zähen Gegnern und einer Einkreisung, die den Fluchtweg versperrt (`wand` in `REGIE`, `RING.wand`): „Die Kombination aus zähen Gegnern und Blütenmauer ist da wohl das Konzept.“ Sie soll nur die schnelle Flucht erschweren (vom Nutzer): ein Oval in der Form des Bildes, das außerhalb beginnt, langsam heranrückt, viel Platz lässt und nach einer halben Minute zerfällt. So ist es auch im Video von Mad Forest.
    Erst kommen die Zähen, kurz danach schließt sich das Oval (vom Nutzer): bei 6:15, 10:15 und 15:15. Nie ein Oval ohne Zähe. Die erste Wand ist weicher, mit etwa 10 Zähen statt 40 und 60 bis 90. Auf jede Wand müssen ein Anführer und eine Flut von Schwachen folgen. Das bei jeder Änderung an den Wellen prüfen, nicht nur die Schwierigkeit.
  - **Wolken schieben** jeden gewöhnlichen Gegner mit, durch den sie ziehen, auch auf die Zauberin zu (`SCHUB` in `src/regeln/feld.js`, vom Nutzer freigegeben). Anführer, Wächter, Endgegner, Sarg, Geister und ein stehender Kreis bleiben stehen, sonst schöbe eine Wolke den glühenden Anführer aus dem Bild, und er wäre entkommen.
  - **Neues zuerst in Ruhe.** Eine zähe Art kommt zum ersten Mal, wenn wenig los ist, oder einzeln als Anführer. Erst danach kommt sie in Mengen.
  - **Schwache kommen wieder.** Was in Minute 4 noch Mühe machte, kommt später zu Hunderten und fällt beim ersten Treffer. Daran merkt man, wie stark man geworden ist.
  - **Gewöhnliche laufen einfach auf die Zauberin zu** und schieben sich zu einer Masse mit klarem Rand zusammen. Keine Taktik, kein Ausweichen. Eine Art hat höchstens eine Eigenheit: flattern, rennen, durch andere hindurchgleiten.
  - **Eine Flut kommt geschlossen von einer oder zwei benachbarten Seiten** und bleibt dort 15 Sekunden (`FRONT`). Die anderen Seiten bleiben offen, damit man entscheiden kann, wohin man läuft. Nur ein Rest tröpfelt von überall.
  - **Eine Wolke zieht geradeaus durchs Bild** (`ZUG`), gut doppelt so schnell wie die Zauberin, und folgt ihr nicht. Sie kommt der Länge nach, abwechselnd von oben und unten, damit man sie auf dem Handy rechtzeitig sieht.
  - Level 2 und 3 wachsen noch mit der Zeit (`VERLAUF`). Ob sie das auch bekommen, entscheidet der Nutzer.
- **Schwierigkeit:** In Level 2 und 3 steigen Leben und Schaden der Gegner mit der Zeit, in Level 1 kommen stärkere Arten. Die Kleinen im Schwarm schlagen mild zu, hart trifft,
  wen man kommen sieht. Springen und stürmen mit roter Warnung dürfen nur Anführer, Wächter und der Endgegner, gewöhnliche Gegner
  drängen einfach heran. Die Warnung vor einem Sprung liegt sofort fest und dreht sich nicht mit, danach bleiben 0,7 Sekunden zum Ausweichen (vom Nutzer, 30.12.2026). Geschosse der Gegner bleiben die Ausnahme. Nach einem Treffer schützt eine kurze Schonfrist.
- **Ausrüstung** gibt es nicht und ist nicht mehr geplant. Was Gegner fallen lassen, wirkt sofort und nur in dieser Nacht.

Bevor eine neue Mechanik dazukommt (gilt nicht für Linsen, die sind frei): Tut eine vorhandene schon dasselbe? Dann lieber die ausbauen oder ersetzen.
Eine neue Wirkung kommt nur hinein, wenn sie eine Entscheidung verändert oder einen spürbaren Moment schafft. Macht sie nur
Zahlen größer, gehört sie in einen Wert, den es schon gibt. Jeder Wert hat genau eine Quelle im Code, und was ein Talent tut,
steht auch da.
Vorbilder für die Mechanik: Überlebens-Roguelites mit selbsttätigen Angriffen.

## Grundsätze

- **Zielplattform:** iPhone 13 Pro Max, Hochformat (428 × 926 Punkte). Keine exe.
- **Auslieferung:** Das Spiel ist eine einzige HTML-Datei, die offline läuft. Daneben liegen
  nur Manifest, Offline-Skript, Fassungsnummer und Symbole für den Home-Bildschirm.
  Mit Internet aktualisiert sich das Spiel. Eine laufende Nacht wird dafür nie unterbrochen.
- **Schriften** lokal in `fonts/`, nur benutzte Schnitte, nur lateinischer Zeichensatz,
  im Build eingebettet.
- **Quellcode** in übersichtlichen getrennten Dateien unter `src/`; `werkzeuge/bauen.js`
  erzeugt daraus die Einzeldatei. Schlichtes JavaScript ohne Framework.
- **Spielregeln** (`src/regeln/`) getrennt von Oberfläche (`src/oberflaeche/`) und KI (`src/ki/`).
  Regeln und KI greifen nie auf DOM, Uhrzeit oder `Math.random` zu.
- **Spielstand** ist reines JSON mit eigenem Zufallsgenerator und wird automatisch gespeichert.
- Der Spielstand enthält eine **Versionsnummer**. Alte Stände werden umgewandelt oder sauber
  verworfen (`src/regeln/stand.js`), nie stürzt das Spiel ab. Wer das Format ändert, erhöht die
  Version, ergänzt die Umwandlung in `UMWANDELN` und einen Test dazu.
- **Auswertung:** Ein Protokoll je Nacht (`src/regeln/protokoll.js`) liest nur mit. Die letzten 20 Nächte liegen neben dem
  Spielstand auf dem Gerät und gehen nur hinaus, wenn der Spieler es antippt: als vorausgefüllter GitHub-Eintrag oder kopiert.
  Als gesendet gilt eine Nacht erst, wenn er danach bestätigt, dass er den Eintrag abgeschickt hat (vom Nutzer).
  Zu jeder Tat steht darin, wie weit sie vor der Nacht war, was die Nacht beitrug und wann sie gelang (vom Nutzer, damit man die Ziele einstellen kann). `werkzeuge/auswertung.js` zeigt es je Nacht und am Ende als Verlauf je Tat.
  Sie sind öffentlich und enthalten darum nur Spielwerte, nie Angaben zur Person oder ein Datum. Im Spiel steckt kein Schlüssel.
- **Gegner einstellen (zum Testen, Vorgabe):** Unter „Mehr“ und in der Pause hat jeder Gegner eine Seite mit Reglern (`src/regeln/regler.js`).
  Der Standard steht in `src/regeln/regie.js`, alle Regeln lesen die Werte aus `S.W.gegner`. Der Spielstand merkt sich nur Abweichungen. Sie stehen
  im Bericht auf GitHub (`regler`) und am Ende der Nacht. Ein Tipp ohne Rückfrage setzt alles auf Standard. Ein neuer Wert für Gegner bekommt
  eine Zeile in `ZEILEN`, ein Test prüft, dass jeder Regler etwas bewirkt. Wer Werte misst oder abstimmt, geht immer vom Standard aus.
- **Schalter zum Testen (vom Nutzer, nur solange das Spiel entsteht):** Vor der fertigen Fassung kommen alle wieder heraus.
  - Unter „Mehr“: „Alles offen“ wechselt auf ein eigenes Profil mit allen Zaubern, Linsen, Talenten und Leveln (`tauschen` in `src/regeln/stand.js`, `P.alles`). Der echte Fortschritt in Level 1 bleibt unberührt. Taten zählen dort nicht.
    Geht nur ohne angefangene Nacht. Die folgenden Schalter gibt es nur in diesem Profil. So probiert man auch Level 2 und 3 sofort aus.
  - Unter „Mehr“: „Alle Evolutionen entdeckt“ zeigt alle im Zauberbuch und auf den Karten (`kennt` in `src/regeln/heldin.js`). Was man wirklich entdeckt hat, läuft unberührt mit.
  - Unter „Mehr“: „Linsen frei wählen“ legt in Truhen jede Linse für jeden wachen Zauber hin (`freieTruhe` in `src/regeln/karten.js`). Sonst bleiben es drei zufällige Karten.
  - Bei der Händlerin: „Talente gratis“. `geschenkt` merkt sich ihren Goldwert, Zurücksetzen gibt nur bezahltes Gold wieder.
- **Seite „Zauber“ (vom Nutzer):** Oben zwei Felder, links Zauber, rechts Linsen, jedes mit eigener Seite. Die Seiten im Lager nutzen den Platz bis oben, beginnen aber
  auf dem Home-Bildschirm erst unter der Unschärfe, die iOS dort zeichnet (`--lager` in `src/stil/spiel.css`): Auf dem iPhone 13 Pro Max ist erst ab Punkt 82 alles scharf. Im Browser sieht man sie nicht, darum bei jeder neuen Seite nachrechnen.
- **Anzeige in der Nacht (vom Nutzer):** Oben stehen die Aufstiege als bloße Zahl vor dem Glutbalken, darunter die wachen Zauber (`leiste` in `src/oberflaeche/masken.js`)
  mit acht Kästchen für die Stufe, daneben Zeit und Gold. Sind alle voll, werden sie weiß, nach der Evolution ein goldener Streifen. Die Besiegten zählt erst der Endbildschirm.
- **Der Sieg ist nicht zu übersehen (vom Nutzer):** Der Endgegner bekommt Risse und zerspringt, „Endgegner besiegt“ steht groß im Spiel (`vergehen` in `src/oberflaeche/app.js`) und noch einmal über dem Ergebnis, darunter golden das neue Level.
  Fällt er außerhalb des Bildes, zerspringt er an dessen Rand.
- **Eine Truhe geht auf (vom Nutzer freigegeben, 01.01.2027):** Alles steht still, zwei Sekunden lang pocht sie, springt auf, und die Linsen steigen heraus und kreisen. Dann liegen sie auf den Karten. Es kreist nur, was wirklich darin liegt, nichts wird vorgetäuscht.
  Bild und Ton lesen dieselben Zeiten (`TRUHE` in `src/oberflaeche/masken.js`). Ein Tipp kürzt ab, ohne etwas zu wählen. Wer am Gerät weniger Bewegung eingestellt hat, sieht gleich die Karten.
- **Rekord (vom Nutzer freigegeben, 01.01.2027):** Überlebt sie länger als in jeder Nacht zuvor, schlägt eine Glocke, und das Spiel sagt es an, genau einmal. In der ersten Nacht nicht, und nicht mehr, wenn man schon einmal beim Endgegner war (`zaehltRekord` in `src/regeln/nacht.js`).
- Zum Spiel gehört eine **Regelübersicht**. Ändern sich Regeln, ändert sie sich mit.
- **Automatische Tests:** Regeln per Simulation vieler Nächte, Oberfläche per Finger-Wischen
  einer ganzen Nacht. Nach jeder Änderung laufen sie (`npm test`). Sie laufen auch in GitHub
  Actions; schlagen sie fehl, wird weder veröffentlicht noch ein Release erzeugt.
  Dort sind sie auf mehrere Rechner verteilt (`.github/workflows/pruefen.yml`), Chromium und WebKit prüfen beide alles. Eine neue Testdatei kommt in `package.json` und in diese Liste.
- **Grafiken** als SVG im Code, keine Bilder aus fremden Quellen. Stil: Buntglas wie in
  alten Kirchenfenstern, also leuchtende Farbflächen mit kräftigen dunklen Konturen (Bleiruten)
  auf dunklem Grund. Kleine Figuren bestehen aus wenigen großen Flächen. Gemalt wird aus Bildern, die einmal aus dem SVG entstehen; häufige Effekte ebenso (`vorrat` in
  `src/oberflaeche/leinwand.js`), statt sie in jedem Bild als Linien zu zeichnen.
  Wer brennt, dem lodern Flammen von den Füßen, wer verbrennt, vergeht in einem Auflodern. Dass das Feuer überspringt, braucht kein eigenes Bild (vom Nutzer), auch keine Zahl.
  Blitze sehen überall gleich aus (`blitzen` in `src/oberflaeche/leinwand.js`): gezackte Glasscherben mit kurzem Knick zurück, eine Seite hell, eine violett, dazu kleine Äste und ein Funkenstern, wo sie einschlagen. Sie zucken, und der
  Kettenblitz springt sichtbar von einem zum nächsten. Auffallen sollen sie durch ihre Form, nicht durch ihre Dicke (vom Nutzer). Sie laufen nicht über die Zauberin, der Donnerschritt neigt sich von ihr weg.
  Seine Blitze sind kurz, und die Sterne am Boden tragen die Farben des Blitzes: Scheiben abwechselnd hell und lila, kein großer weißer Kern (vom Nutzer).
  Der Boden ist mittelhell, kühl und ruhig (weiche Fugen, kaum Moos, blasse Trümmer), damit sich die dunklen Umrisse der Gegner davon abheben.
  Flächen und alles Große liegen unter Gegnern und Zauberin, auch Geysire, Sicheln und die Eisfestung. Ausnahme (vom Nutzer): Wolken schweben über allen Gegnern und Funden, leicht durchscheinend, damit nahe Gegner erkennbar bleiben. Darüber nur Kleines, das fliegt, schmale Klingen, Blitze und Dornen der Gegner.
  Zweite Ausnahme (vom Nutzer): Ganz kurze Explosionen (`einschlag`: Feuerball, Phönixschwarm, Sternenfall) liegen am Boden und blitzen zugleich höchstens eine halbe Sekunde durchscheinend über den Gegnern auf, sonst sähe man sie im Gedränge nicht. Die Fläche der Zauberin sparen sie aus.
  Um die Zauberin bleibt Platz für die Hüllen des Eispanzers: Was rund um sie entsteht, beginnt außerhalb davon oder ist dort noch unsichtbar.
  Reihenfolge im Feld von unten nach oben: Boden mit dem Licht der Phase (`PHASENLICHT`), Eisfestung, Fenster, Glut und Münzen, Flächen, gewöhnliche Gegner, dann der Sarg, Truhen, Schreine,
  Tränke, Sog und Sammelsteine (ihr Schein bleibt unten), Anführer und Wächter, Endgegner, Wolken, rote Warnungen vor Sprüngen, Aufblitzen der Explosionen, Zauberin, Geschosse, Zahlen, Dornen der Gegner. Gegner tragen im Spiel keine Namen, sie sprechen für sich.
- **Rechenlast (vom Nutzer):** Wirken zwei Lösungen gleich gut, nehmen wir die, die das Handy am wenigsten rechnen lässt. Das wird im dichten Gedränge gemessen, nicht geschätzt.
  Die Regeln sind billig, teuer ist das Malen: Bilder eng beschneiden (auch leere Fläche kostet) und je Gegner möglichst nur ein Bild dazu.
- **Vorbilder:** Nur Mechanik übernehmen. Alle Namen, Texte und Grafiken sind eigene, auch die
  Regeltexte; der Grafikstil imitiert kein Original.
- **Sprache** in Spiel und Doku: Deutsch. Auch Bezeichner im Code sind deutsch.
- **Git:** direkt auf `main` pushen, keine Pull Requests.

## Befehle

- `npm test` – alle Tests (Regeln, Spielstand, Build, Oberfläche)
- `npm run test:regeln` – nur die schnellen Tests ohne Browser
- `npm run bauen` – baut nach `dist/`
- `npm run symbole` – malt die App-Symbole aus dem SVG neu (braucht Playwright)
- `npm run wellen` – zeigt, was der Nutzer in `WELLEN.md` geändert hat, mit `-- --neu` schreibt es die Datei nach dem Stand des Spiels neu
- `npm run balance` – spielt Laufbahnen in Level 1 ab der ersten Nacht und zeigt, wann der Endgegner erreicht und besiegt wird und in welcher Nacht jede Tat gelingt. `mitternacht` oder `schwarznacht` beginnt in Level 2 oder 3, `mutig` und `feige` stellt ein, wann sie sich an einen Anführer traut. `geuebt`, `gewohnt` oder `fehlerfrei` stellt ein, wie gut die Hand ist, `alles` öffnet alles
- `node werkzeuge/auswertung.js [Datei] [--voll]` (mit den Antworten des Nutzers in `PROGRESSION.md` vergleichen: Phasen und Abwechslung will er weiter beobachten; steht dort ein HINWEIS, dass Wächter und Anführer zugleich da waren, dem Nutzer immer sagen) – liest die gesendeten Auswertungen von GitHub oder aus einer Datei
- `node werkzeuge/probe.js [Stufe] [Ab Minute]` – misst jede Gestalt der Zauber einzeln
- `node werkzeuge/stellung.js [Stufe] [Nächte] [Zauber …]` – misst, was es bringt, sich hinzustellen
