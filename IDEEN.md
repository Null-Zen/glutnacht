# Ideen für später

Besprochen, aber noch nicht gebaut.

- **Nach dem Neubau (12 Zauber, 24 Evolutionen, ein Linsenplatz) beobachten:**
  - Wird es mit sechs Zaubern zugleich zu voll auf dem Bild? Dann bleibt es bei fünf Plätzen (`PLAETZE` in `src/regeln/zauber.js`).
  - Vier Fenster je Nacht: Sind die Wächter stark genug, dass die Verwandlung verdient ist, und schwach genug, dass man sich hintraut?
  - Gibt es Zauber, Evolutionen oder Linsen, die man immer nimmt oder nie? `werkzeuge/auswertung.js` zählt es.
  - Sind alle Zauber reif und kein Platz frei, bringt der Aufstieg nur Heilung, Gold oder Sog. Das soll zum Fenster drängen, nicht ärgern.
- **Mehr Linsen:** Acht sind genug. Neue nur, wenn sie anders wirken als die vorhandenen, und nur durch Taten, nie für Gold.
  - Beispiel Elementlinse: Sie verstärkt, was das Element tut. Feuer brennt länger und springt über, Frost hält länger fest.
- **Dritte Stufe ab Mitternacht (offen):** Die alten Vollendungen sind im Neubau aufgegangen, ihre besten Bilder sind jetzt Evolutionen. Ob
  Mitternacht eine Stufe über den Evolutionen braucht, zum Beispiel Rang 9 bis 12 mit eigenem Aussehen, entscheidet sich, wenn sich
  Zwielicht gut spielt. Fest steht: Nie hängt sie an einer Linse, und sie gilt nach denselben Regeln wie die Evolutionen.
- **Kampf im Fenster (gewünscht):** Man geht in das zerbrochene Fenster hinein und kämpft dort gegen einen Boss, nicht zu lang
  und nicht zu kurz. Er benutzt selbst die Evolution, die man bei ihm gewinnt. Seine Angriffe
  kündigen sich mit klaren Zeichen am Boden an, wie in großen Bosskämpfen von Online-Rollenspielen, nur abgespeckt.
- **Schlüssel und weitere Level (beschlossen):** Der besiegte Endgegner gibt den Schlüssel zum
  nächsten Level. Schlüssel gibt es nie für Gold. Mitternacht und Schwarznacht werden dafür eigene Level statt nur
  schwererer Nächte. Das kommt erst, wenn Zwielicht sich gut spielt. Bis dahin bleiben beide, wie sie sind.
  Beim Bauen die Gegner dort neu einstellen, sie stammen noch aus der Zeit vor dem Neubau.
- **Nacht mit 20 Minuten:** Seit dem 27.12.2026 dauert sie 15 statt 11. 20 erst, wenn es mehr zu holen gibt, denn die Zauber sind vorher
  ausgereift. Gemessen mit der Test-KI: Mehr Leben der Gegner trennt Anfänger von Fortgeschrittenen, mehr Schaden nicht.
- **Reihenfolge (vom Nutzer, 27.12.2026):** Erst Zauber und Evolutionen mit unterschiedlichen Mechaniken, die Spieler und Gegner zu
  verschiedenen Stellungen bewegen, dann alles abstimmen und an der Progression arbeiten.
- **Neue Mechaniken für fünf Evolutionen (Vorschlag, noch nicht freigegeben):** Kein Zauber fragt bisher, ob man läuft, steht oder wohin man
  zurückkehrt, und kein Zauber lockt Gegner weg. Die zwölf Startzauber bleiben.
  - Flammenkreis: Man läuft den Ring selbst. Hinter der Zauberin brennt eine Spur, und schließt sie sich, brennt alles darin.
  - Blitzableiter statt Donnerschritt: Eine Stange bleibt im Boden, zwischen ihr und der Zauberin spannt sich ein Blitz.
  - Spiegelbild statt Spiegelsaal: Eine Figur aus Eis bleibt stehen und lockt gewöhnliche Gegner an, dann zerspringt sie.
  - Heiliger Gral: Die Quelle bleibt am Ort und wächst, solange man in ihr steht.
  - Klingenzug statt Klingenmühle: Im Laufen sammeln sich Schwerter hinter der Zauberin, beim Anhalten schießen sie nach vorn.
- **Evolutionen später in der Nacht (vom Nutzer, 27.12.2026, für später):** Zum Testen ist es gut, dass sie früh kommen, auf Dauer kommen sie
  zu früh. Gesucht ist eine Lösung, die zum Thema passt. Wer im Endgame alles ausreizt, darf weiterhin schnell fertig sein.
  - Stand mit der Test-KI: erste Evolution nach etwa 2,7 von 15 Minuten, die zweite nach 4,5, die dritte nach 7,6, die vierte nach 12.
  - Vorschlag: Einem zerbrochenen Fenster fehlen Scherben, und die tragen die Anführer. Erst mit genug Scherben erwacht der Wächter. Braucht
    das erste Fenster drei, kommt die erste Evolution etwa in Minute 6. Wer stark ist, könnte Anführer später selbst früher rufen.
  - Haken: Zwischen Minute 2 und 6 braucht es dann andere Höhepunkte, und die Gegner in dieser Zeit müssen ohne Evolution zu schaffen sein.
- **Zauber nach und nach freischalten (vom Nutzer, 27.12.2026, für später):** Zum Testen sind im Zwielicht alle da. Später gibt es im ersten
  Level nur einen Teil der Zauber und Evolutionen, die übrigen kommen mit den nächsten Leveln, vier Level sollten rechnerisch aufgehen. Jede
  Stufe braucht einen Mix aus verschiedenen Mechaniken.
  - Vorschlag: Level 1 mit sechs Zaubern, einem je Element, und ihren zwölf Evolutionen. Jedes weitere Level bringt die zweiten Zauber zweier
    Elemente mit vier Evolutionen. Das geht genau auf: 6, 8, 10, 12.
  - Haken: Sechs Zauber auf sechs Plätze wären jede Nacht dieselben. Darum im ersten Level nur vier Plätze, der fünfte und der sechste kämen
    mit den nächsten Leveln.
  - Dazu vom Nutzer, zur Diskussion: auch oder stattdessen die Talente über die Level freischalten, oder wie hoch man sie ausbauen kann.
  - Vorschlag dazu: Bei den Zaubern die Breite freischalten, bei den Talenten nur die Höhe, zum Beispiel Rang 3, 4, 5 und im vierten Level
    besondere Talente. Alle siebzehn bleiben von Anfang an da, nur Volle Hände und der zweite Rang der Wiederkehr kämen später.
  - Haken: Der Endgegner muss mit der jeweiligen Höchstgrenze zu schaffen sein, sonst sammelt man Gold ohne Nutzen. Wer schon höher gekauft
    hat, bekommt das Gold zurück.
- **Was ein neues Level ausmacht:** Nicht nur mehr Leben und Schaden der Gegner, sondern je Level eigene
  Dinge:
  - Eigene Gegner und ein eigener Endgegner.
  - Eine eigene Regel, zum Beispiel enge Gänge oder ein Boden, der stellenweise brennt.
- **Freiwillige Erschwernisse:** Vor der Nacht wählbar, dafür mehr Lohn. Zum Beispiel „Anführer kommen zu
  zweit“ oder „keine Heilung“.
- **Grundsatz für Gold:** Es kauft die Grundlage, nie das Beste, und Goldsammeln wird nie zur
  Hauptbeschäftigung. Beim Aufstieg geht es nie um Gold gegen Stärke. Lange zu überleben bringt weit mehr Gold als
  viele kurze Nächte.
- **Wohin mit dem Gold:** Gold kauft gerade nur Talente. Was dazukommt, wenn das nicht mehr reicht, ist noch offen.
- **Besondere Talente freischalten:** Siebzehn Talente gibt es von Anfang an. Später kommen besondere dazu, die sich auf
  die Gegner beziehen. Man schaltet sie durch Taten in der Nacht frei, zum Beispiel „Besiege 25 Anführer“, nie für Gold.
  Welche es werden, ist noch offen.
- **Passives in der Nacht:** Vorerst keins, die Karten geben nur Zauber. Später Stück für Stück entscheiden, ob einzelnes
  dazukommt.
- **Zweiter Endgegner:** Der Erzdämon liegt gezeichnet in `entwuerfe/erzdaemon.svg`.
