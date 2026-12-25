# Glutnacht – Rahmenpunkte

Loot-Roguelite fürs Handy: Eine Zauberin übersteht eine Nacht in einer Burgruine, sammelt Beute
und entwickelt ihre Zauber. Es gibt sechs Grundzauber mit je zwei Wegen, alle stehen in jeder Nacht bereit.
Zauber schlafen zu Beginn der Nacht, erwachen durch Karten mit Rang 1 und entwickeln sich mit Splittern (jeder zweite
besiegte Anführer); der gewählte Weg gilt nur für diese Nacht. Wege werden nie gekauft, sondern
in der Nacht für immer entdeckt: Zwei zerbrochene Fenster weit draußen bergen je einen, davor steht ein Wächter.
Jeder Rang bringt einem Zauber etwas Passendes, nicht nur Schaden: Geschosse, kürzere Pausen, Umkreis, Wirkungsdauer, Ziele.
Nach einem Treffer schützt eine kurze Schonfrist. Schwer wird die Nacht darum nicht nur durch mehr Gegner: Ihr Schaden
steigt mit der Zeit. Die Kleinen im Schwarm bleiben mild, hart trifft, wen man kommen sieht.
Dauerhaft stärker machen nur Ausrüstung und Talente (passiv, für Gold, jederzeit kostenlos zurückzusetzen), keine Stufen
oder Zauberpunkte. In der Nacht geben Karten nur Zauber, keine Talente. Beute kommt
von Gegnern, die beste aus den Truhen besiegter Anführer. Vertagte Ideen stehen in `IDEEN.md`.
Vorbilder für die Mechanik: Überlebens-Roguelites mit selbsttätigen Angriffen, dazu Beute und Fertigkeitsbaum klassischer Action-Rollenspiele.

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
- Zum Spiel gehört eine **Regelübersicht**. Ändern sich Regeln, ändert sie sich mit.
- **Automatische Tests:** Regeln per Simulation vieler Nächte, Oberfläche per Finger-Wischen
  einer ganzen Nacht. Nach jeder Änderung laufen sie (`npm test`). Sie laufen auch in GitHub
  Actions; schlagen sie fehl, wird weder veröffentlicht noch ein Release erzeugt.
- **Grafiken** als SVG im Code, keine Bilder aus fremden Quellen. Stil: Buntglas wie in
  alten Kirchenfenstern, also leuchtende Farbflächen mit kräftigen dunklen Konturen (Bleiruten)
  auf fast schwarzem Grund. Kleine Figuren bestehen aus wenigen großen Flächen, der Boden bleibt
  dunkel und ruhig. Je seltener ein Beutestück, desto stärker strahlt es. Gegner tragen im Spiel
  keine Namen, sie sprechen für sich.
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
