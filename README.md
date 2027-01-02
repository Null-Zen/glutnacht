# Glutnacht

Ein Überlebens-Roguelite fürs Handy. Eine Zauberin übersteht eine Nacht in einer Burgruine und entwickelt
dabei ihre Zauber. Hochformat, ein Finger, läuft ohne Internet.

Das Fenster wächst mit den Leveln, jedes stellt eine neue Frage:

- **Level 1, Zwielicht:** vier Felder, ganz spät ein fünftes. Anführer kommen zu dir. *Wann zünde ich?*
- **Level 2, Mitternacht:** fünf Felder. Du gehst zu den Anführern. *Wohin gehe ich?*
- **Level 3, Schwarznacht:** sechs Felder. Du rufst sie selbst, jeder Ruf macht sie stärker. *Wie viel wage ich?*

![Symbol](symbole/symbol-192.png)

## Aufs iPhone holen

1. **https://null-zen.github.io/glutnacht/** in Safari öffnen.
2. Auf **Teilen** tippen, dann **Zum Home-Bildschirm**.
3. Glutnacht über das neue Symbol starten.

Nach dem ersten Start läuft das Spiel auch ohne Internet. Mit Internet holt es sich beim Starten die
neueste Fassung. Erscheint im Lager „Neue Fassung – tippen“, genügt ein Tipp. Eine laufende Nacht
wird dafür nie unterbrochen.

Der Spielstand liegt nur auf dem Gerät. Safari und das Symbol auf dem Home-Bildschirm haben getrennte
Spielstände. Wer das Symbol löscht, löscht auch den Spielstand.

Als einzelne Datei gibt es das Spiel unter
[Releases](https://github.com/Null-Zen/glutnacht/releases/latest). `Glutnacht.html` läuft in jedem
aktuellen Browser, aktualisiert sich aber nicht selbst.

## Bedienung

- **Laufen:** Finger irgendwo aufs Feld legen und ziehen. Nur die Richtung zählt, das Tempo ist immer voll. Am PC gehen auch WASD und die Pfeiltasten.
- **Zaubern:** geht von allein. Es gibt zwölf Zauber mit je zwei Evolutionen und 16 Linsen. Jedes Feld deines Fensters fasst einen Zauber. Eine Nacht beginnt mit vier. In Level 1 bringt die dritte Evolution ein fünftes, ab Level 2 setzen besiegte Anführer weitere ein. Was man wählt, wirkt sofort.
- **Stärker werden:** Der Aufstieg weckt Zauber und hebt sie Stufe für Stufe. Führt eine Karte auf Stufe 8, glühen die anderen bis Stufe 5 und bringen zwei Stufen: eine Evolution jetzt oder zwei Stufen für einen anderen Zauber. Zwei Stufen bringt auch der glühende Anführer, wenn man sich ihm stellt, statt zu fliehen. Truhen setzen Linsen ein. Hat ein Zauber Stufe 8 erreicht, leuchtet ein zerbrochenes Fenster auf. Wer dort den Wächter besiegt, wählt eine Evolution.
- **Zünden:** Die Evolution wartet unten rechts, bis du sie antippst. Sie fegt das Feld frei und bleibt für den Rest der Nacht.
- **Anführer:** In Level 2 zeigen Zeichen am Bildrand, wo sie schlafen, wie stark sie sind und welche Linse sie bewachen. In Level 3 rufst du sie mit der Glocke unten links.
- **Freischalten:** Im Lager steht ein zerbrochenes Fenster. Jede Scheibe verlangt eine Tat, zum Beispiel drei Minuten überstehen oder insgesamt 6.000 Gegner besiegen, und bringt dafür einen neuen Zauber, eine Linse oder ein Talent.
- **Pause:** Knopf oben rechts. Dort stehen auch die Zauber dieser Nacht mit allen Werten.

Alle Regeln stehen im Spiel unter „Mehr“ und in der Pause. Zum Ausprobieren öffnet im Lager unter „Mehr“
der Schalter „Alles offen“ alle Level, der eigene Fortschritt bleibt dabei unberührt.

## Entwickeln

Es braucht Node 22 oder neuer. Für die Oberflächentests zusätzlich `npm ci` und
`npx playwright install chromium`.

| Befehl | Wirkung |
| --- | --- |
| `npm run bauen` | baut nach `dist/`: `Glutnacht.html` und `seite/` für den Home-Bildschirm |
| `npm test` | alle Tests |
| `npm run test:regeln` | nur die Tests ohne Browser |
| `npm run balance` | spielt Laufbahnen ab der ersten Nacht und zeigt, wann der Endgegner fällt, mit `-- 8 12 mitternacht` oder `schwarznacht` in Level 2 oder 3 |
| `npm run wellen` | zeigt, was in [WELLEN.md](WELLEN.md) anders steht als im Spiel, mit `-- --neu` schreibt es die Tabellen neu |
| `node werkzeuge/probe.js` | misst jede Gestalt der Zauber einzeln |
| `node werkzeuge/auswertung.js` | fasst gesendete Auswertungen echter Nächte zusammen |
| `npm run symbole` | malt die App-Symbole neu |

Zum Ausprobieren ohne Build genügt es, `src/index.html` im Browser zu öffnen.

| Ordner | Inhalt |
| --- | --- |
| `src/regeln/` | Zufall, Zauber, Linsen, Talente, Heldin, Spielfeld, Wirkung der Zauber, Regie, Funde, Karten, Ablauf der Nacht, Spielstand |
| `src/ki/` | Verhalten der Gegner, dazu ein Computerspieler für Tests und Balance |
| `src/oberflaeche/` | Grafik, Spielfeld, Töne, Masken, Ablauf |
| `src/stil/` | Schriften und Aussehen |
| `werkzeuge/` | Build, Symbole, Balance, Probe der Zauber |
| `tests/` | automatische Tests |

Jede Änderung auf `main` wird in GitHub Actions geprüft. Nur wenn alle Tests bestehen, entstehen ein
neues Release und die neue Fassung der Seite. Die Grundsätze des Projekts stehen in [CLAUDE.md](CLAUDE.md),
der Plan für die Level in [PROGRESSION.md](PROGRESSION.md). Alle Wellen, Gegner und Ereignisse von Level 1 stehen
als Tabellen zum Ändern in [WELLEN.md](WELLEN.md).

## Schriften

Rakkas und Overlock stehen unter der SIL Open Font License. Die Lizenztexte liegen in `fonts/`.
