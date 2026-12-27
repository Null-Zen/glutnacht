# Ideen für später

Besprochen, aber noch nicht gebaut.

- **VOR DEM NÄCHSTEN UPDATE ANSPRECHEN: Lichtzauber neu ordnen (vom Nutzer, 27.12.2026, noch nicht freigegeben):**
  - Vom Nutzer: Zauber sollen sich nicht zu ähnlich sein und jeweils eine andere Spielweise oder Stellung fördern. Statt Prisma beginnt man mit
    der „Sonnenuhr“: ein einfarbiger Strahl, der wie ein Sekundenzeiger um sie tickt, vor dem nächsten Tick aus- und dann wieder
    einblendet. Prisma ist die Evolution und tickt ähnlich. Regenbogen ist ihm optisch zu viel.
  - Vom Nutzer: Sonnenuhr und ihre Evolutionen gehen an und aus und reichen weit. Sonnenrad und seine sind dauerhaft und reichen nicht so weit.
  - Vom Nutzer, danach: Doch nichts ganz dauerhaft. Auch das Sonnenrad und seine Evolutionen klingen an und ab, damit kürzere Abklingzeit
    wirkt. Der Strahl der Sonnenuhr schießt wie ein Laser aus der Zauberin, das Sonnenrad blendet sich ein und aus.
  - Vorschlag: Leuchtfeuer wechselt zur Sonnenuhr und tickt, Kaleidoskop wechselt zum Sonnenrad und wird ein nahes Muster,
    das alle paar Sekunden umspringt. Regenbogen entfällt.
- **Alle Zauber entrümpeln und trennen (Vorgabe vom Nutzer, 27.12.2026, Umsetzung noch nicht freigegeben):** Die Regeln dazu stehen in CLAUDE.md.
  - Vorschlag: Sechs Evolutionen legen einen Ring um sie, drei füllen einen Kreis. Klingensturm schießt seine Schwerter gerade hinaus, der
    Flammenkreis bleibt liegen, wo er gelegt wurde, das Polarlicht zieht als Vorhang übers Feld, brennenden Boden hinterlässt nur die Feuerwalze.
  - Vorschlag nach der Auswertung: Rote Steine bringen 39 bis 54 % der Glut, das ist zu viel.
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
