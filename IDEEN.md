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
- **Länge der Nacht (Frage des Nutzers vom 27.12.2026, noch nicht freigegeben):** 11 Minuten sind ihm zu kurz und hektisch, 15 oder 20 stehen zur
  Wahl. Von ihm: Wer noch keine Evolutionen und Talente hat, darf weiterhin recht schnell scheitern, das verstärkt das Gefühl, besser zu werden.
  - Vorschlag: erst 15. Die ersten 4 Minuten bleiben, danach steigt alles langsamer an, Fenster und Anführer rücken weiter auseinander.
  - Gemessen mit der Test-KI, je 24 Nächte zu 15 Minuten: Wird der Anstieg nur flacher, gewinnt sie auch ohne Talente 13. Haben die Gegner ab
    Minute 4 dazu die Hälfte mehr Leben, sind es ohne Talente 7 und mit vielen Talenten 16. Mehr Schaden der Gegner trennt die beiden nicht.
  - 20 Minuten erst, wenn es mehr zu holen gibt, denn die Zauber sind vorher ausgereift.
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
