# Glutnacht – Rahmenpunkte

Überlebens-Roguelite fürs Handy: Eine Zauberin übersteht eine Nacht in einer Burgruine und baut dabei ihre Zauber aus.

**Leitbild:** Daran misst sich jede neue Mechanik.

- Viele Variationen: Keine Nacht spielt sich wie die letzte.
- Stetig stärker werden, in der Nacht und über die Nächte hinweg.
- Auf Weiterentwicklungen arbeitet man hin. Woran, entscheidet der Spieler, was genau er bekommt, auch das Glück.
- Was sich entwickelt, kommt aus dem Zauber selbst. Nie braucht es dafür einen Gegenstand oder eine zweite Fähigkeit, die man
  zufällig dabeihaben muss und die nichts damit zu tun hat. Vollendungen hängen bis zum Umbau mit Mitternacht noch an Linsen.

- **Sechs Zauber**, jeder mit eigenem Element, eigener Wirkung und eigenem Spielgefühl: Feuerball, Frostwelle, Kettenblitz,
  Weihwasser, Lichtstrahl, Geisterklinge. Höchstens vier sind in einer Nacht wach. Zauber stärken sich nie gegenseitig.
- **Drei Arten zu wirken:** Höchstens gut ein Drittel der Gestalten sucht sich Gegner, und nur mit kleinen Wirkungen. Große springen nie
  hin und her, das verwirrt. Sie folgen festen Bahnen, egal wo Gegner stehen. Jeder Zauber außer dem Eis bietet mit seinen Wegen
  verschiedene Arten an. Eine neue Gestalt oder Verwandlung behält die Art ihres Wegs.
  - Sucht Gegner (6): Feuerball, Sternenfall, Kettenblitz, Donnerkeil, Weihwasser, Geisterklinge
  - Feste Bahn oder Richtung (5): Lichtstrahl und Flutwelle (Laufrichtung und nach hinten), Feuerwalze und Mondsichel (ringsum, jedes Mal
    ein Stück weiter), Prisma (wandert wie ein Leuchtturm). `vorn` und `zeiger` in `src/regeln/wirken.js`
  - Rund um sie (7): Frostwelle, Scherbenfrost, Eispanzer, Gewitterwolke (kreist), Gnadenquell, Sonnenrad, Klingenkranz
- **Ränge:** Ein Zauber geht nur bis Rang 4, erst sein Weg führt weiter bis Rang 8 (`SCHWELLE`, `grenze` in
  `src/regeln/zauber.js`). Wer stärker werden will, muss Wege entdecken. Rang 4 ist bei jedem Zauber ein Einsatz mehr, und kein
  Weg darf auf Rang 4 schwächer sein als sein Zauber.
- **Woher etwas kommt, ist klar getrennt:** Der Aufstieg weckt Zauber, gibt Ränge und ab Rang 4 bekannte Wege. Truhen der
  Anführer geben Linsen und ab Rang 8 Verwandlungen. Unbekannte Wege stecken in Fenstern.
- **Eine Nacht** dauert 11 Minuten, dann kommt der Endgegner. In Minute 1, 3, 5, 7 und 9 kommt ein Anführer mit Truhe.
- **Einkreisung** in Minute 2,5, 6 und 9,8: ein dichter Kreis aus Gargoyles, der sich langsam zuzieht. Sie lassen sich als einzige
  Gegner nicht beiseiteschieben, man schlägt sich eine Lücke. Ist die Zauberin draußen oder der Kreis eng, löst er sich auf.
- **Zerbrochenes Fenster:** eines je Nacht, ab Minute 2. Es gehört zum Zauber mit dem höchsten Rang, dem noch ein Weg fehlt,
  und öffnet sich, sobald er Rang 4 hat. Es lässt einen seiner fehlenden Wege entdecken und entwickelt ihn sofort. Hat er heute schon einen Weg, wählt der Spieler:
  wechseln (Rang und Linsen bleiben) oder behalten und eine Truhe nehmen. Solange der Wächter zerspringt, steht das Spiel still. Ist heute
  nichts mehr zu entdecken, ist es zu und gibt nur eine Truhe: Andere Zauber auszuprobieren lohnt sich.
- **Namen im Spiel:** Ein Weg heißt für den Spieler „Evolution“, eine Verwandlung „Vollendung“. Im Code bleibt es bei `weg` und
  `wandel`, weil Spielstände diese Namen enthalten.
- **Wege:** Jeder Zauber hat zwei, einer je Nacht. Entdeckt wird für immer, nie gekauft. Im Lager wird nichts festgelegt,
  was die Wahl in der Nacht einschränkt.
- **Linsen:** Sechs, zwei Plätze je Zauber, nur für diese Nacht. Der Zauber bestimmt das Element, die Linse, wie er sich
  spielt. Jede passt in jeden Zauber, nur Sammel- und Streulinse schließen sich aus. Eine Linse wirkt nie neben dem Zauber
  her, sie greift in seinen Ablauf ein und tut darum in jedem Weg etwas anderes: Das Pentagramm flammt auf, wo er einschlägt,
  der Strudel zieht dorthin, wo er wirkt, der Geist wirkt ihn im Kleinen noch einmal. `bei` in `src/regeln/zauber.js` sagt es
  auf der Karte. Welcher Weg kommt, entscheidet eine Linse nie.
- **Verwandlungen:** Jeder Weg hat zwei, jede mit einer anderen Linse. Überall gleich viele: vier verschiedene Linsen je Zauber,
  vier Verwandlungen je Linse. Steckt die Linse und ist Rang 8 erreicht, liegt die Verwandlung sicher in der nächsten Truhe.
  Im Zwielicht gibt es noch keine (`vollendung` in `src/regeln/heldin.js`), und dort verspricht auch keine Karte eine.
- **Hinweise:** Karten und Pause zeigen, welche Linse wohin führt, und warnen, bevor die letzte Verwandlung verbaut ist.
  Was noch nicht entdeckt ist, verraten sie nicht.
- Jeder Rang bringt einem Zauber etwas Passendes, nicht nur Schaden. Kein Rang, keine Linse und kein Talent darf wirkungslos sein.
- **Talente** sind das einzige, was dauerhaft stärker macht: passiv, für Gold, jedes für sich, jederzeit kostenlos
  zurückzusetzen. In der Nacht geben Karten nur Zauber.
- **Schwierigkeit:** Leben und Schaden der Gegner steigen mit der Zeit. Die Kleinen im Schwarm schlagen mild zu, hart trifft,
  wen man kommen sieht. Springen und stürmen mit roter Warnung dürfen nur Anführer und der Endgegner, gewöhnliche Gegner
  drängen einfach heran. Geschosse der Gegner bleiben die Ausnahme. Nach einem Treffer schützt eine kurze Schonfrist.
- **Ausrüstung** gibt es nicht und ist nicht mehr geplant. Was Gegner fallen lassen, wirkt sofort und nur in dieser Nacht.

Bevor eine neue Mechanik dazukommt: Tut eine vorhandene schon dasselbe? Dann lieber die ausbauen oder ersetzen.
Eine neue Wirkung kommt nur hinein, wenn sie eine Entscheidung verändert oder einen spürbaren Moment schafft. Macht sie nur
Zahlen größer, gehört sie in einen Wert, den es schon gibt. Jeder Wert hat genau eine Quelle im Code, jede Verwandlung höchstens
einen Faktor auf ihre Kraft, und was ein Talent tut, steht auch da.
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
  Version, ergänzt die Umwandlung und einen Test dazu.
- **Auswertung:** Ein Protokoll je Nacht (`src/regeln/protokoll.js`) liest nur mit. Die letzten 20 Nächte liegen neben dem
  Spielstand auf dem Gerät und gehen nur hinaus, wenn der Spieler es antippt: als vorausgefüllter GitHub-Eintrag oder kopiert.
  Sie sind öffentlich und enthalten darum nur Spielwerte, nie Angaben zur Person oder ein Datum. Im Spiel steckt kein Schlüssel.
- Zum Spiel gehört eine **Regelübersicht**. Ändern sich Regeln, ändert sie sich mit.
- **Automatische Tests:** Regeln per Simulation vieler Nächte, Oberfläche per Finger-Wischen
  einer ganzen Nacht. Nach jeder Änderung laufen sie (`npm test`). Sie laufen auch in GitHub
  Actions; schlagen sie fehl, wird weder veröffentlicht noch ein Release erzeugt.
- **Grafiken** als SVG im Code, keine Bilder aus fremden Quellen. Stil: Buntglas wie in
  alten Kirchenfenstern, also leuchtende Farbflächen mit kräftigen dunklen Konturen (Bleiruten)
  auf fast schwarzem Grund. Kleine Figuren bestehen aus wenigen großen Flächen, der Boden bleibt
  dunkel und ruhig. Gemalt wird aus Bildern, die einmal aus dem SVG entstehen; häufige Effekte ebenso (`vorrat` in
  `src/oberflaeche/leinwand.js`), statt sie in jedem Bild als Linien zu zeichnen.
  Flächen liegen immer unter Gegnern und Zauberin, darüber nur, was fliegt, schmale Klingen, Blitze und Dornen der Gegner.
  Reihenfolge im Feld von unten nach oben: Boden, Fenster, Glut und Münzen, Flächen, gewöhnliche Gegner, dann Truhen, Schreine,
  Tränke, Sog und Sammelsteine (ihr Schein bleibt unten), Anführer und Wächter, Endgegner, Zauberin, Geschosse, Zahlen, Dornen der Gegner. Gegner tragen im Spiel keine Namen, sie sprechen für sich.
- **Vorbilder:** Nur Mechanik übernehmen. Alle Namen, Texte und Grafiken sind eigene, auch die
  Regeltexte; der Grafikstil imitiert kein Original.
- **Sprache** in Spiel und Doku: Deutsch. Auch Bezeichner im Code sind deutsch.
- **Git:** direkt auf `main` pushen, keine Pull Requests.

## Befehle

- `npm test` – alle Tests (Regeln, Spielstand, Build, Oberfläche)
- `npm run test:regeln` – nur die schnellen Tests ohne Browser
- `npm run bauen` – baut nach `dist/`
- `npm run symbole` – malt die App-Symbole aus dem SVG neu (braucht Playwright)
- `npm run balance` – spielt viele Nächte mit der Test-KI und zeigt die Kennzahlen
- `node werkzeuge/auswertung.js [Datei] [--voll]` (steht dort ein HINWEIS, dass Wächter und Anführer zugleich da waren, dem Nutzer immer sagen) – liest die gesendeten Auswertungen von GitHub oder aus einer Datei
- `node werkzeuge/probe.js [Rang] [Ab Minute]` – misst jede Gestalt der Zauber einzeln
