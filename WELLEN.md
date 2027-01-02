# Wellen, Gegner und Ereignisse in Level 1

Hier stehen alle Werte so, wie sie gerade im Spiel gelten. **Du kannst sie ändern:** Datei auf GitHub öffnen, auf den Stift tippen, Zahlen oder Wörter in den Tabellen ändern, unten „Commit changes“. Danach sagst du Claude: „Übernimm meine Änderungen in WELLEN.md“.

- Eine Änderung hier wirkt nicht von allein, erst wenn Claude sie einbaut und veröffentlicht.
- Lass die senkrechten Striche `|` stehen, sie trennen die Spalten.
- Neue Zeilen, neue Gegner und Bemerkungen in Worten sind erlaubt, auch zwischen den Tabellen.

## 1. Wellen

Jede Minute startet eine neue Welle.

- **Mindestzahl:** Leben weniger Gegner, kommen beim nächsten Takt sofort so viele nach, bis sie wieder erreicht ist.
- **Takt:** Sekunden zwischen zwei Nachschüben. Sind genug Gegner da, kommt je Takt nur einer von jeder Art der Welle.
- **Gegner:** Die Zahl dahinter ist der Anteil beim Auffüllen. „Skelett 3, Dämon 1“ heißt: drei Skelette auf einen Dämon.
- **Woher:** „überall“ heißt von allen Seiten. „Flut 80 %“ heißt: 80 % kommen als geschlossene Masse von einer Seite, der Rest von überall. „über Eck“ heißt von zwei benachbarten Seiten zugleich.
- **Wolke:** ein dichter Schwarm, der geradeaus durchs Bild zieht, abwechselnd von oben und unten. Er verfolgt dich nicht, schiebt aber alle mit, durch die er zieht, auch auf dich zu. Nur Anführer, Wächter, Endgegner, Sarg, Gespenster und ein Kreis bleiben stehen. Der erste kommt 6 Sekunden nach Beginn der Minute.

| Minute | Mindestzahl | Takt (s) | Gegner | Woher | Wolke |
| --- | --- | --- | --- | --- | --- |
| 0 | 8 | 1 | Dämon 1 | überall | – |
| 1 | 22 | 0,95 | Dämon 1 | überall | – |
| 2 | 32 | 0,9 | Fledermaus 3, Dämon 1 | überall | 20 Fledermäuse, 3-mal, alle 4 s |
| 3 | 45 | 0,85 | Fledermaus 2, Dämon 1 | überall | – |
| 4 | 70 | 0,8 | Skelett 3, Dämon 1 | Flut 50 % | – |
| 5 | 45 | 0,75 | Skelett 3, Gespenst 1 | überall | – |
| 6 | 45 | 0,7 | Skelett 4, Gespenst 1, Gargoyle 1 | überall | – |
| 7 | 90 | 0,65 | Fledermaus 3, Gespenst 1 | überall | 45 Fledermäuse, 4-mal, alle 12 s |
| 8 | 150 | 0,6 | Skelett 20, Dämon 10, Gargoyle 1 | Flut 70 % | – |
| 9 | 45 | 0,55 | Gargoyle 2, Gespenst 4, Succubus 1 | überall | – |
| 10 | 70 | 0,5 | Aschdämon 2, Blutfledermaus 1 | überall | – |
| 11 | 280 | 0,45 | Skelett 1 | Flut 80 %, über Eck | – |
| 12 | 220 | 0,4 | Aschdämon 6, Gargoyle 2, Succubus 1 | überall | – |
| 13 | 260 | 0,35 | Gespenst 3, Werwolf 1 | Flut 50 % | 60 Gespenster, 4-mal, alle 12 s |
| 14 | 110 | 0,3 | Werwolf 2, Vampir 1 | Flut 50 % | – |
| 15 | 170 | 0,25 | Werwolf 1, Blutfledermaus 1 | überall | – |
| 16 | 220 | 0,2 | Aschdämon 6, Lavagargoyle 1, Vampir 1 | überall | – |
| 17 | 290 | 0,17 | Skelett 7, Dämon 4, Fledermaus 3, Vampir 1 | Flut 80 %, über Eck | – |
| 18 | 220 | 0,13 | Werwolf 5, Ritter 2 | überall | – |
| 19 | 150 | 0,1 | Werwolf 3, Ritter 1, Vampirfürst 1 | überall | 80 Fledermäuse, 17-mal, alle 3 s |
| 20 | 140 | 0,1 | Werwolf 4, Aschdämon 4, Ritter 1 | überall | – |

Minute 20 gilt, bis der Endgegner besiegt ist.

### Was für alle Wellen gilt

| Regel | Wert |
| --- | --- |
| Ab so vielen Gegnern kommen keine Wellen mehr, nur noch Anführer, Wolken und Ereignisse | 300 |
| Ab so vielen Gegnern kommt gar nichts mehr (für den Endgegner ist immer Platz) | 500 |
| Gegner erscheinen zufällig weit hinter dem Bildrand, mindestens so weit (in % der Bildbreite, an allen vier Seiten gleich) | 5 % |
| Gegner erscheinen höchstens so weit hinter dem Bildrand | 30 % |
| Läufst du ihnen davon, verschwinden sie so weit hinter dem Bildrand, und die Welle füllt mit frischen auf (Anführer, Wächter und Endgegner verschwinden nie) | 30 % |
| Eine Flut wechselt die Seite nach so vielen Sekunden | 15 |
| Tempo einer Wolke (die Zauberin läuft 120) | 270 |
| Solange ein Wächter wach ist, sinkt die Mindestzahl auf | 60 % |
| Solange ein Wächter wach ist, dauert der Takt so viel Mal so lang | 2 |
| Danach ist nach so vielen Sekunden wieder alles normal | 20 |

## 2. Gegner

Die Werte sind fest: Jeder Gegner einer Art ist die ganze Nacht gleich stark und gleich schnell. Zum Vergleich: Die Zauberin hat ohne Talente 100 Leben und läuft mit Tempo 120. Größe ist die halbe Breite des Körpers, Glut bleibt liegen, wenn er fällt.

| Gegner | Leben | Schaden je Treffer | Tempo | Größe | Glut | Besonderes | Kommt in Minute |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Dämon | 16 | 8 | 48 | 13 | 1 | – | 0, 1, 2, 3, 4, 8, 17 |
| Fledermaus | 10 | 9 | 84 | 10 | 1 | flattert in Wellenlinien | 2, 3, 7, 17 |
| Skelett | 24 | 15 | 50 | 12 | 1 | – | 4, 5, 6, 8, 11, 17 |
| Gargoyle | 350 | 36 | 39 | 18 | 4 | – | 6, 8, 9, 12 |
| Gespenst | 18 | 15 | 76 | 12 | 1 | gleitet durch andere hindurch | 5, 6, 7, 9, 13 |
| Succubus | 450 | 34 | 53 | 13 | 3 | hält Abstand, wirft alle 4 s einen Dorn, höchstens 2 zugleich (Minute 9 bis 13: 4) | 9, 12 |
| Blutfledermaus | 300 | 26 | 92 | 13 | 2 | – | 10, 15 |
| Aschdämon | 700 | 34 | 54 | 14 | 2 | – | 10, 12, 16, 20 |
| Werwolf | 1100 | 44 | 84 | 15 | 3 | – | 13, 14, 15, 18, 19, 20 |
| Vampir | 6000 | 38 | 66 | 14 | 1 | zerfällt in 2 Fledermäuse | 14, 16, 17 |
| Lavagargoyle | 10000 | 50 | 40 | 20 | 6 | – | 16 |
| Ritter | 14000 | 56 | 36 | 17 | 8 | – | 18, 19, 20 |
| Vampirfürst | 12000 | 48 | 70 | 16 | 4 | zerfällt in 2 Fledermäuse | 19 |

„Kommt in Minute“ ergibt sich aus den Wellen oben, dort ändern.

### So sehen sie aus

| Dämon | Fledermaus | Skelett | Gargoyle | Gespenst |
| --- | --- | --- | --- | --- |
| <img src="entwuerfe/gegner/daemon.svg" height="64"> | <img src="entwuerfe/gegner/fledermaus.svg" height="64"> | <img src="entwuerfe/gegner/skelett.svg" height="64"> | <img src="entwuerfe/gegner/gargoyle.svg" height="64"> | <img src="entwuerfe/gegner/gespenst.svg" height="64"> |

| Succubus | Blutfledermaus | Aschdämon | Werwolf | Vampir |
| --- | --- | --- | --- | --- |
| <img src="entwuerfe/gegner/succubus.svg" height="64"> | <img src="entwuerfe/gegner/blutfledermaus.svg" height="64"> | <img src="entwuerfe/gegner/aschdaemon.svg" height="64"> | <img src="entwuerfe/gegner/werwolf.svg" height="64"> | <img src="entwuerfe/gegner/vampir.svg" height="64"> |

| Lavagargoyle | Ritter | Vampirfürst | Sarg | Endgegner |
| --- | --- | --- | --- | --- |
| <img src="entwuerfe/gegner/lavagargoyle.svg" height="64"> | <img src="entwuerfe/gegner/ritter.svg" height="64"> | <img src="entwuerfe/gegner/fuerst.svg" height="64"> | <img src="entwuerfe/gegner/sarg.svg" height="64"> | <img src="entwuerfe/gegner/engel.svg" height="64"> |

## 3. Anführer, Wächter und Endgegner

Ihr Leben ist ein fester Wert mal deine Stufe in dem Augenblick, in dem sie erscheinen. Ihr Schaden ist fest.

### Anführer

| Ab Minute | Wer | Leben je Stufe |
| --- | --- | --- |
| 0 | Dämon, Skelett | 45 |
| 5 | Gargoyle, Vampir | 520 |
| 10 | Aschdämon, Vampir, Lavagargoyle | 1700 |
| 14 | Ritter, Vampirfürst | 3600 |

| Anführer im Vergleich zu seiner Art | Wert |
| --- | --- |
| Schaden, mal | 1,7 |
| Tempo, mal | 1,1 |
| Tempo der Flinken, mal | 1,7 |
| Größe, mal | 1,6 |
| Hält nach einem Treffer inne, Sekunden | 1 |
| Dornige werfen alle so viele Sekunden | 5,2 |
| Vampire springen mit Tempo | 310 |

Jeder hat eine Eigenart, sie wird ausgelost: flink, dornig (wirft Dornen) oder eisig (macht dich in seiner Nähe langsam).

### Wächter der Fenster

| Fenster | Wer | Leben je Stufe |
| --- | --- | --- |
| 1 | Gargoyle | 440 |
| 2 | Vampir | 1100 |
| 3 | Aschdämon | 900 |
| 4 und weitere | Lavagargoyle | 2700 |

### Endgegner

| Endgegner | Wert |
| --- | --- |
| Leben je Stufe | 2800 |
| Schaden je Treffer | 95 |
| Schaden im Ansturm, mal | 1,6 |
| Tempo | 55 |
| Tempo im Ansturm | 380 |
| Pause zwischen Angriffen, Sekunden | 2,4 |
| Pause mit halbem Leben, Sekunden | 1,6 |
| Dornen im Kranz | 10 |
| Ruft so viele Gegner herbei | 5 |

## 4. Ereignisse

Sie kommen zu festen Zeiten und zusätzlich zu den Wellen.

| Zeit (Minute) | Ereignis |
| --- | --- |
| 2 | Anführer |
| 3,5 | Schwarm |
| 6,25 | Wand mit Einkreisung |
| 7 | Anführer |
| 8 | Glühender Anführer |
| 10,25 | Wand mit Einkreisung |
| 11,5 | Anführer |
| 12,5 | Schwarm oder Sarg, ausgelost |
| 15,25 | Wand mit Einkreisung |
| 15,5 | Anführer |
| 18,5 | Einkreisung |
| 20 | Endgegner |

### Schwarm

Mehrere dichte Wolken ziehen kurz nacheinander geradeaus durchs Bild, abwechselnd von oben und unten. Man weicht zur Seite aus.

| Schwarm | Wolken |
| --- | --- |
| Bis Minute 9 | 30 Fledermäuse, 3-mal, alle 5 s |
| Danach | 60 Gespenster, 4-mal, alle 5 s |

### Einkreisung

Gargoyles stehen Schulter an Schulter im Kreis um dich, der sich langsam zuzieht. Man muss sich eine Lücke schlagen. Bist du draußen oder ist der Kreis eng, löst er sich auf.

In einer Wand kommt der Kreis, kurz nachdem die zähen Gegner da sind, und erschwert die schnelle Flucht. Er ist größer, ein Oval in der Form des Bildes, rückt langsam heran, ist weniger zäh und hält eine halbe Minute. Zur Mindestzahl der Welle zählt er nicht. Löst er sich auf, zerfallen seine Gargoyles zu Stein. Die späte Einkreisung ist zäher und zieht sich schneller zu, und wer davon übrig bleibt, verfolgt dich.

| Einkreisung | In einer Wand | Späte |
| --- | --- | --- |
| Wie viele | 94 | 66 |
| Leben je Stufe | 60 | 200 |
| Schaden, Teil eines gewöhnlichen Gargoyles | 50 % | 50 % |
| Beginnt außerhalb des Bildes, mit halber Höhe | 1130 | 890 |
| Breite, gemessen an der Höhe | 46 % | 100 % |
| Rückt zuerst rasch heran bis | – | 480 |
| Halbe Höhe am Ende | 680 | 165 |
| Zieht sich je Sekunde zu um | 15 | 26 |
| Glut von jedem, den du besiegst | 2 | 2 |

### Sarg

Ein Sarg steht in Sichtweite, und Fledermäuse strömen heraus, bis du ihn zerbrichst oder er versinkt. Darin liegt viel Glut. Seine Fledermäuse lassen keine zurück.

| Sarg | Wert |
| --- | --- |
| Leben je Stufe | 700 |
| Fledermäuse je Schub | 4 |
| Sekunden zwischen zwei Schüben | 1,6 |
| Versinkt nach Sekunden | 45 |
| Entfernung | 420 |
| Glut darin, gemessen am nächsten Aufstieg | 150 % |

### Glühender Anführer

Ein Anführer ohne Eigenart, so stark wie jeder andere zu dieser Zeit (siehe Anführer). Verschwindet er ganz aus dem Bild, bist du entkommen. Besiegst du ihn, steigt ein Zauber bis Stufe 5 um zwei Stufen, sonst heilt er dich voll. Eine Truhe lässt er nicht zurück.
