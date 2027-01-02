# Progression – Fahrplan

Stand 01.01.2027. Level 1 ist gebaut (ab Fassung 1.0.118), Level 2 und 3 ebenso (ab Fassung 1.0.166). Diese beiden hat noch kein Mensch gespielt. Mit „Alles offen“ unter „Mehr“ lässt sich alles sofort testen.
Erst kommt Level 1: was es dort gibt, **wie** man es sich verdient und wie eine Nacht abläuft. Danach Level 2 und 3.

## Kurz

- **Drei Level:** Zwielicht, Mitternacht, Schwarznacht. Jedes bringt eine eigene neue Mechanik, nicht nur härtere Gegner. Ein Level ist eine Nacht, die man mehrmals spielt.
- **Das Fenster wächst mit den Leveln, jedes stellt eine neue Frage** (vom Nutzer, 01.01.2027), siehe die Tabelle unten.
- **Der Inhalt richtet sich nach dem Level, nicht umgekehrt** (vom Nutzer). Alle Zauber und Evolutionen bleiben. Talente und Linsen kommen nur dazu, wenn ein Level sie braucht, die übrigen warten.
- **Level 1** beginnt mit vier Zaubern, drei Linsen und drei Talenten und endet mit acht, sechs und sechs.
- **Eine Nacht dauert 20 Minuten** (vom Nutzer), in jedem Level. Sie hat fünf deutlich verschiedene Phasen. Am Anfang scheitert man viel früher, das ist gewollt.
- **Freigeschaltet wird mit Taten** (vom Nutzer): Im Lager steht ein zerbrochenes Kirchenfenster. Jede Scheibe verlangt eine Tat und bringt dafür einen Zauber, eine Linse oder ein Talent.

| Level | Felder | Anführer | Frage | Neu dabei |
| --- | --- | --- | --- | --- |
| 1, Zwielicht | 4, ganz spät 5 | kommen zu ihr | Wann zünde ich? | – |
| 2, Mitternacht | 4, dann 5 | schlafen verstreut, sie geht hin | Wohin gehe ich? | Feuerwalze, Gewitterwolke, Elementlinse, Vielfaltlinse |
| 3, Schwarznacht | 4, dann 5 und 6 | sie ruft sie, jeder wird stärker | Wie viel wage ich? | Eispanzer, Sonnenuhr |

Gleich bleiben in jedem Level: 20 Minuten, fünf Phasen, acht Stufen, Fenster mit Wächter, Evolutionen, die man selbst zündet, und der Endgegner.

## Regeln

1. **Die Nacht ist der Lehrplan.** Neue Mechaniken erscheinen nach der Uhr. Wer weiter kommt, sieht mehr. So braucht es keine Sperren und keine Anleitung, und gute Spieler müssen nicht warten.
2. **Immer nur eines auf einmal.** Zwischen zwei neuen Gegnerarten liegt immer eine ganze Phase, zwischen zwei neuen Zaubern, Linsen oder Talenten möglichst eine Nacht.
3. **Erst das Problem, dann die Lösung.** Was neu ist, hilft gegen das, woran man gerade gescheitert ist.
4. **Freischalten macht nie schwächer.** Jeder neue Zauber und jede neue Linse ist im selben Level so viel wert wie die, die man schon hat.
5. **Jede Nacht bringt etwas Bleibendes**, auch eine verlorene.
6. **Talente helfen, sie gewinnen nicht.** Lieber wenige, die man spürt.
7. **Ein Ziel vor Augen.** Man sieht immer, was als Nächstes kommt und wie nah es ist.
8. **Jede Belohnung hat eine Quelle und einen Zweck.** Nichts gibt es auf zwei Wegen.

## Level 1: Zwielicht

Ziel: das Spiel verstehen, die erste Evolution erleben, den Endgegner besiegen. Wie lange das dauern soll, steht unter „Wie lange bis zum Endgegner?“.

### Wie man freischaltet: das große Fenster

Im Lager steht ein hohes, zerbrochenes Kirchenfenster, eines je Level. Es hat zwei Bahnen mit je fünf Scheiben und oben eine runde. Jede Scheibe zeigt, was sie freischaltet, und verlangt dafür eine **Tat** (vom Nutzer, 30.12.2026).

- **Antippen genügt:** Unter dem Fenster steht die Tat in einem Satz, wie weit man ist und was es dafür gibt.
- **Alle zehn sind von Anfang an offen** und hängen nicht voneinander ab. Man nimmt sich vor, was man als Nächstes haben will. Unten sitzen die leichten Taten, oben die schweren.
- **Die Scheibe füllt sich mit dem Fortschritt.** Ganz ist sie erst, wenn die Tat getan ist.
- **Zwei Arten:** Manche zählen über alle Nächte zusammen, die gelingen jedem irgendwann. Andere müssen in einer einzigen Nacht gelingen, die muss man wollen.
- **Der Moment:** Gelingt eine Tat, leuchtet noch in der Nacht auf, was sie bringt. Ab der nächsten Nacht hat man es, auch wenn diese verloren geht.
- **Oben die runde Scheibe:** Sie leuchtet auf, wenn der Endgegner besiegt ist, und öffnet Level 2.

Die Ziele stehen in `TATEN` in `src/regeln/fortschritt.js`. Die beiden letzten Spalten sagen, in welcher Nacht die Tat gemessen gelingt: die Mitte und in Klammern die Spanne aller Laufbahnen.

| Scheibe | Tat | Zählt | Gewohnt | Geübt |
|---|---|---|---|---|
| Zauber **Frostwelle**: Man wurde überrannt, sie schützt | 3 Minuten überstehen | eine Nacht | 1 | 1 |
| Talent **Leichtfuß**: besser davonkommen | 8 Minuten überstehen | eine Nacht | 3 (1–9) | 2 (1–4) |
| Zauber **Mondsichel**: die zweite Klinge, diesmal fern | die Geisterklinge auf Stufe 5 bringen | eine Nacht | 3 (1–9) | 2 (1–4) |
| **Siegellinse**: Anführer und Wächter sind jetzt das Hindernis | 5 Anführer besiegen | alle Nächte | 4 (2–5) | 3 (2–4) |
| Zauber **Kettenblitz**: das sechste Element, die Auswahl wird größer als die Plätze am Anfang | 6.000 Gegner besiegen | alle Nächte | 4 (2–6) | 3 (1–4) |
| Talent **Genesung**: Die Nächte werden länger, kleine Treffer summieren sich | 1.000 Leben heilen | alle Nächte | 4 (3–7) | 3 (2–4) |
| **Strudellinse**: zieht zusammen, was andere treffen | 180 Gegner in 10 Sekunden besiegen | eine Nacht | 14 (ab 6) | 8 (ab 2) |
| Talent **Flinke Finger**: etwas mehr Tempo für den Endspurt | in 4 Nächten jeweils einen anderen Zauber zuerst entwickeln | alle Nächte | 10 (ab 5) | 7 (4–11) |
| Zauber **Weihwasser**: macht Boden gefährlich, belohnt gutes Hinstellen | 8 verschiedene Evolutionen entdecken | alle Nächte | 12 (ab 8) | 7 (3–12) |
| **Risslinse**: hält das Hinstellen weiter wach | ab Minute 5 zwei Minuten lang keinen Schaden nehmen | eine Nacht | 7 (1–10) | 2 (1–7) |

Gemessen am 01.01.2027 mit den gestreckten Zielen, je 16 Laufbahnen: gewohnt zu 14 Nächten, geübt zu 24. „Ab“ heißt: Nicht jeder Laufbahn gelang die Tat. Gewohnt fehlte die Strudellinse sieben, Weihwasser zweien und Flinke Finger einer, geübt fehlte die Strudellinse einer.
Nach drei Nächten sind gewohnt 3,6 und geübt 6,2 Scheiben frei, mit den alten Zielen waren es geübt 6,7. Der Abstand wird erst danach größer: Nach fünf Nächten sind es 7,8 statt 9,1.

**Warum so und nicht anders**

- **Vorher waren es Scherben:** eine je überstandener Phase und je neuer Evolution, dazu musste man eine Bahn wählen. Ohne Anleitung war das nicht zu verstehen (Einwand des Nutzers). Außerdem hing es fast nur daran, wie weit man kam.
- **Gegen die lange Liste wie in Vampire Survivors:** Es sind nur zehn, und sie stehen dort, wo man die Belohnung sieht. Weitere Ideen liegen in `VORBILD-TATEN.md`.
- **Gegen Gold:** Gold kauft die Grundlage, nie das Beste.
- **Im Auge behalten:** Zwei Minuten ohne Schaden könnten dazu verleiten, nur wegzulaufen. Zeigen das die gespielten Nächte, bekommt die Risslinse eine andere Tat.

**Einstellen:** Jeder Bericht auf GitHub nennt zu jeder Tat, wie weit sie vor der Nacht war, was die Nacht beitrug und wann sie gelang. `node werkzeuge/auswertung.js` zeigt daraus am Ende den Verlauf je Tat. Gelingt eine zu früh oder nie, ändert man die eine Zahl in `TATEN`.

### Belohnungen, jede mit einem Zweck

| Woher | Was | Wofür | Bleibt es? |
|---|---|---|---|
| gewöhnliche Gegner | Glut | Aufstieg: neuer Zauber, eine Stufe oder zwei, wenn die Karte glüht | diese Nacht |
| Anführer | Truhe | eine Linse | diese Nacht |
| Wächter am Fenster | Fenster | eine Evolution | diese Nacht |
| Taten | Scheiben am großen Fenster | neue Zauber, Linsen und Talente | für immer |
| Gegner, nebenbei | Gold | Ränge der Talente bei der Händlerin | für immer |

- Die Wächter an den Fenstern bleiben, wie sie sind (vom Nutzer: sie gefallen).
- Für entdeckte Evolutionen gibt es kein Gold, sie zählen für eine Tat.
- Vom ersten Anführer an kommt alle ein bis zweieinhalb Minuten etwas, auf das man sich freut oder vor dem man sich fürchtet.
- **Jeder Aufstieg kostet 24 Glut mehr als der vorige**, der erste vier. Eine einzige Regel für die ganze Nacht. Von Fassung 145 bis 159 waren es 34.
- Schreine, Tränke und Sog liegen wie bisher am Weg.

### Eine Nacht in fünf Phasen

Jede Phase führt genau eine neue Gegnerart ein und verlangt etwas anderes. Jede dauert eine Minute länger als die vorige. Der Anfang ist kurz, weil man ihn am häufigsten spielt.

| Phase | Minuten | Neu | Was sie verlangt | Gegner höchstens zugleich |
|---|---|---|---|---|
| 1. Stille | 0 bis 2 | Dämonen, wenige | laufen, Glut sammeln, beim Aufstieg wählen | 8, dann 26 |
| 2. Jagd | 2 bis 5 | Fledermäuse | in Bewegung bleiben | 14, dann 85 |
| 3. Gedränge | 5 bis 9 | Gargoyles, zäh und langsam | Platz schaffen, sich gut hinstellen | 40, dann 150 |
| 4. Dornen | 9 bis 14 | der Succubus wirft aus der Ferne | ausweichen und trotzdem treffen | 60, dann 155 |
| 5. Letzte Stunde | 14 bis 20 | Vampire, dazu alle anderen | zeigen, was man gebaut hat | 60, dann 270 |

- **Alle fünf Gegnerarten kommen in Level 1 vor**, auch der Vampir. Eine sechste braucht es nicht. Was Level 2 Neues bekommt, wird später geplant.
- **Die Gegnerzahl geht im Zickzack:** Mit jeder neuen Phase wird es kurz leerer, dann voller als zuvor. So bleibt Luft, das Neue kennenzulernen, und die Phasen unterscheiden sich spürbar.
- **Phasenwechsel:** ein Glockenschlag, und das Licht ändert sich. Kein Text, keine Pause.
- **Gargoyles** kommen am Anfang der dritten Phase einzeln und schlagen ein Drittel schwächer zu. Vorher waren sie für Ungeübte eine Mauer.
- **Succubus:** in der vierten Phase bis zu vier zugleich, sonst zwei. Es fliegen aber nie mehr als zwei Dornen.
- **Solange ein Wächter wach ist**, kommt nur halb so viel Nachschub. Der Wächter selbst wird nicht schwächer. Ist er besiegt, steigt der Nachschub über 20 Sekunden wieder auf das volle Maß.

Der Takt dazu:

- **Anführer mit Truhe:** Minute 2, 7, 11,5 und 15,5
- **Fenster mit Wächter:** keine festen Zeiten mehr. Eines leuchtet auf, sobald ein Zauber Stufe 8 erreicht hat, siehe „Warum Evolutionen später kommen“
- **Ereignisse** (vom Nutzer bestätigt): eines je Phase, ab der zweiten
  - Phase 2, Minute 3,5: immer der Schwarm, damit man ihn kennenlernt
  - Phase 3, Minute 8: immer der glühende Anführer
  - Phase 4, Minute 12,5: ausgelost unter Schwarm, Einkreisung und Sarg
  - Phase 5, Minute 18,5: immer die Einkreisung, der letzte Prüfstein vor dem Endgegner
- **Endgegner:** Minute 20

**Vier Ereignisse, jedes verlangt etwas anderes:** Dem Schwarm weicht man aus. Aus der Einkreisung bricht man aus. Zum **Sarg** läuft man hin: Er steht irgendwo im Feld, und Fledermäuse strömen heraus, bis man
ihn zerbricht. Darin liegt viel Glut. Hingehen oder abwarten ist die Entscheidung, und er kündigt den Vampir an. Vor dem **glühenden Anführer** flieht man, oder man stellt sich ihm.

**Vier Plätze, ein fünfter nach der dritten Evolution, vier Truhen.** Wer bis zum Ende kommt, kann vier oder fünf Zauber entwickelt haben, vier davon mit einer Linse darin. Vier brauchen 31 der rund 36 Aufstiege, der fünfte beginnt auf Stufe 2 und braucht sieben weitere. Jedes genommene Nachglühen spart einen, der glühende Anführer zwei.

### Warum Evolutionen später kommen

Einwand des Nutzers (30.12.2026): Die Evolutionen kamen zu früh und fühlten sich nicht an wie Retter in großer Not. Vorher war ein Zauber auf Stufe 5 reif, die Fenster standen in Minute 5, 9, 14 und 17 bereit,
und die Evolution begann auf Stufe 6 und musste bis 10 noch wachsen.

- **Jetzt:** Zauber gehen bis Stufe 8. Erst dann leuchtet ein Fenster auf, und die Evolution ist sofort fertig. Bis zum 31.12.2026 gehörte dazu irgendeine Linse, das hat der Nutzer gestrichen.
- **Kein Rezept:** In ähnlichen Spielen verlangt eine Evolution oft einen bestimmten zweiten Gegenstand. Das ist schwer zu erreichen, braucht aber eine Übersicht neben dem Spiel, und das gefiel dem Nutzer dort nicht. Hier steht auf der Karte, was noch fehlt.
- **Nachteile, dem Nutzer genannt:** Evolutionen sind seltener, manche Nacht endet ohne eine. Die Fenster eröffnen keine Phase mehr.
- **Gemessen mit der Test-KI, zwölf Laufbahnen zu je acht Nächten, geübte Hand:** Die erste Evolution kommt in der Mitte in Minute 6,8 statt 5,7. Ohne eine enden 23 Nächte statt 4.
- **Die Taten bleiben erreichbar** (geübte Hand, zwölf Laufbahnen zu je 24 Nächten): Flinke Finger gelingt in der Mitte in Nacht 4 (2–6), Weihwasser in Nacht 5 (4–7). Ihre Ziele sind darum unverändert.
- **Keine Zeitschranke** (vom Nutzer, 30.12.2026): Ein Fenster, das erst ab einer bestimmten Minute aufleuchtet, wäre schlechtes Spieldesign. Kommt die erste Evolution noch zu früh, braucht es einen anderen Weg.
- **Beobachten:** Ob Evolutionen ohne die Linse als Bedingung zu früh oder zu oft kommen. Gemessen steht unten bei den Nächten vom 31.12.2026.

### Nachglühen: Evolution jetzt oder zwei Stufen für einen anderen

Der Einwand des Nutzers (31.12.2026): Bei uns führt jede Entscheidung zu einer Evolution. In Vampire Survivors bremsen Karten, die zu keiner führen. Das bauen wir nicht nach, wir machen eine Stärke daraus.

- **Erste Fassung (145 bis 159):** Die liegen gelassene Karte mit der höchsten Stufe glühte nach und brachte beim nächsten Mal zwei Stufen. Das kam bei gut der Hälfte aller Aufstiege vor und war selten eine Entscheidung. Ein Aufstieg kostete dafür 34 statt 24 Glut mehr als der vorige.
- **Der Einwand des Nutzers (01.01.2027):** Es soll kommen, wenn es wichtig wird, also erst, wenn ein Zauber auf Stufe 8 steigen könnte. In seinen drei Nächten mit Fassung 147 gab es acht solche Momente mit Auswahl, siebenmal nahm er Stufe 8.
- **Die Regel jetzt (160):** Liegt eine Karte da, die auf Stufe 8 führt, glühen die anderen Zauber und bringen sofort zwei Stufen. Alle wachen Zauber, die noch steigen können, liegen dann da. Wer selbst auf Stufe 7 steht, glüht nicht.
- **Warum sofort:** Glüht die liegen gelassene Karte erst beim nächsten Mal, gibt es nichts abzuwägen. Man nimmt Stufe 8 und bekommt das Nachglühen geschenkt.
- **Gemessen** (geübte Hand, alle zehn Taten, sechs Talente auf Rang 3, je gut 400 Nächte): Den Endgegner erreicht, wer fast immer Stufe 8 nimmt, in 13 % der Nächte, wer immer die zwei Stufen nimmt, in 17 %, und wer erst eine Evolution holt und dann die zwei Stufen nimmt, auch in 17 %. Der Unterschied liegt am Rand der Messgenauigkeit, kein Weg ist klar der beste. Mit der ersten Fassung waren es gut gespielt 18 %. Es glüht zwei- bis achtmal je Nacht, ab etwa Minute 5.
- **In den ersten Nächten ohne Talente** (je 192 Nächte) lebt, wer erst eine Evolution holt und dann die zwei Stufen nimmt, im Mittel 8,3 Minuten, mit einem der beiden festen Wege 7,4. Mit der ersten Fassung waren es 8,8, sie hatte die ersten Nächte leichter gemacht. Wer immer die zwei Stufen nimmt, kommt nur auf 0,25 statt 0,55 Evolutionen.
- **Ein stärkerer Wächter als Preis** (Idee des Nutzers, nicht gebaut): Er wächst ohnehin mit der Zeit, der erste hat in Minute 6 rund 5.000 Leben, in Minute 8 rund 12.200 und in Minute 10 rund 23.600. Mit einem Viertel mehr Leben je genommenem Nachglühen sank die Zahl der Evolutionen von 2,7 auf 1,9 je Nacht, der Endgegner kam gleich oft. Wieder ansprechen, falls die Berichte zeigen, dass der Nutzer immer die zwei Stufen nimmt.
- **Nur bis Stufe 5** (vom Nutzer, ab Fassung 161): Ein Zauber auf Stufe 6 sprang glühend auch auf 8 und war neben einem auf Stufe 7 immer die bessere Karte. Sein Einwand dazu, das bestrafe gleichmäßiges Bauen, trifft kaum zu: Wer erst eine Evolution holt und dann die zwei Stufen nimmt, für den ändert sich gemessen nichts. Wer immer die zwei Stufen nimmt, kommt auf 2,2 statt 2,7 Evolutionen.

### Der glühende Anführer: kämpfen oder fliehen

Der Nutzer wollte an zweiter Stelle noch eine solche Entscheidung (01.01.2027). Vorgeschlagen war eine glühende Karte in der Truhe, neben den Linsen. Besser ist seine Idee: ein Ereignis, vor dem man fliehen kann.

- **Die Regel:** In Minute 8 kommt ein Anführer, der glüht. Besiegt bringt er einem wachen Zauber bis Stufe 5 zwei Stufen, welchem, wählt man. Gibt es keinen, heilt er ganz. Sobald er ganz aus dem Bild verschwunden ist, ist man ihm entkommen (vom Nutzer). Bis Fassung 164 erlosch seine Glut nach 45 Sekunden. Seit Fassung 165 hat er keine Frist mehr (vom Nutzer): Man sah ihn vergehen und wusste nicht, ob man ihn besiegt hatte. Nach der Wahl sagt das Spiel an, welcher Zauber gestiegen ist.
- **Warum so:** Man zahlt mit Gefahr und nicht mit einer Linse, die Linsenwahl bleibt für sich. Entschieden wird mit den Füßen. Er trägt keine der drei Eigenarten: Einem flinken Vampir könnte man nicht davonlaufen, ein eisiger bremst.
- **Gemessen, noch mit der Frist** (geübte Hand, je 160 Nächte mit sechs Talenten auf Rang 3, in Klammern je 320 erste Nächte ohne Talente):
  - Wer in seiner Nähe bleibt, besiegt ihn in 81 % (76 %) der Fälle, nach rund 20 Sekunden.
  - In den 45 Sekunden ab seinem Auftritt fällt, wer kämpft, in 12 % (27 %), wer flieht, in 5 % (24 %). Ohne ihn wären es 4 % (15 %).
  - Auf der Flucht kommt fast aller Schaden von der Menge, nicht von ihm. Als nur die 45 Sekunden zählten, lohnte sich die Flucht kaum: 10 % statt 12 %. Die Regel des Nutzers mit dem Bildrand hat das gelöst, außer in den ersten Nächten.
  - In die ersten Nächte kommt er selten: Minute 8 erreicht man dort in gut 40 % der Fälle. Wie lange die Nächte dauern und wie oft man den Endgegner erreicht, ändert sich nicht messbar.
- **Beobachten:** Wie oft der Nutzer kämpft, flieht oder dabei fällt. Der Nachtbericht nennt es unter „Glühender Anführer“. Stellschraube ist sein Leben.

### Am Anfang offen

- **Zauber:** Feuerball (sucht den Nächsten), Geisterklinge (nah, seitlich), Flutwelle (schafft Platz), Sonnenrad (kreist um dich). Vier Elemente, vier Arten zu spielen.
- **Linsen:** Berstlinse, Bannlinse, Querschlägerlinse. Man sieht sofort, was sie tun. Drei braucht es, weil in einer Truhe drei verschiedene liegen.
- **Talente:** Lebenskraft, Zauberkraft, Langer Arm. Die Händlerin öffnet nach der ersten Nacht.
- Die erste Nacht beginnt immer mit dem Feuerball. Ab der zweiten wählt man den Startzauber selbst.

### Bewusst nicht in Level 1

- Der sechste Platz, Neu mischen, der Fluch.
- Goldene Hand und Wissensdurst. Sie sollte man überdenken: Wer sie nicht zuerst kauft, macht einen Fehler, und in der Nacht spürt man sie kaum.

### Evolutionen selbst zünden

Vorschlag vom 01.01.2027, erst ein Schalter zum Testen, seit Fassung 1.0.166 fest in allen Leveln (vom Nutzer). Nach dem Fenster hält man die Evolution in der Hand und zündet sie, wann man will. Dabei fallen die gewöhnlichen Gegner ringsum, danach gilt sie für den Rest der Nacht. Zwanzig Minuten, acht Stufen und das Fenster mit Wächter bleiben.

- **Wozu:** Evolutionen sollen die Rettung in großer Not sein. Bisher kam sie genau dann, wenn der Wächter schon besiegt und die Not vorbei war. Jetzt entscheidet man: gleich stärker sein oder sie für den Notfall aufheben.
- **Bedingung des Nutzers:** Man muss am Anfang auf Evolutionen hinarbeiten und früh scheitern dürfen. Sie dürfen nicht zu früh zu zünden sein, sonst sind sie kein Lohn für die Mühe. Darum ist der Weg bis dahin unverändert.
- **Gemessen** (Test-KI, geübte Hand, je 200 Nächte, sie zündet in Not): Die Nacht dauert 13,3 statt 13,5 Minuten, den Endgegner erreichen in beiden Fällen 17 %, besiegt wird er in 14 statt 15 %. Die erste Evolution wirkt ab Minute 7,3 statt 6,0. Je Zündung fallen im Schnitt 27 Gegner.
- **Zu prüfen beim Spielen:** Hebt man sie wirklich auf, oder zündet man immer sofort? Dann wäre der Knopf nur ein Griff mehr.

## Level 2: Wohin gehe ich?

Drei Anführer schlafen verstreut, je einer jeder Stärke. Am Rand des Bildes sieht man, wie stark sie sind und welche Linse sie bewachen. Je Stärke kommen zwei in einer Nacht.

- **Leicht:** 500 Leben, 800 bis 1050 entfernt, so stark wie in Minute 3.
- **Schwer:** 12.000 Leben, 1100 bis 1400 entfernt, so stark wie in Minute 8.
- **Sehr schwer:** 75.000 Leben, 1350 bis 1700 entfernt, so stark wie in Minute 14. Er bewacht zwei Linsen.

Dazu kommt die Zähigkeit des Levels. Die offenen Punkte der Idee vom 30.12.2026 sind so gelöst:

- **Wer gut ist, holt alle früh:** Den stärksten schafft man erst spät, und jeder hat nur, was er sichtbar bewacht.
- **Wer nicht hingeht, bekommt nichts:** Das ist so gewollt, der leichte liegt aber nah und ist schnell besiegt.
- **Die Nacht verliert ihren Takt:** Phasen und Ereignisse laufen weiter nach der Uhr, statt des glühenden Anführers kommt der Sarg.
- **Zwei Ziele in der Ferne:** Anführer liegen in einer anderen Richtung als das Fenster. So ist auch das eine Entscheidung.

## Level 3: Wie viel wage ich?

Unten links hängt eine Glocke. Jeder Ruf bringt sofort einen Anführer mit Truhe.

- Der erste ist so stark wie in Minute 2, jeder weitere rund zweieinhalb Minuten weiter: 250, 2500, 6000, 17.000, 31.000, 80.000, 140.000 und 210.000 Leben, danach je 40 Prozent mehr.
- Der zweite und dritte besiegte setzt das fünfte und sechste Feld ein. Jeder Ruf bringt 20 Gold mehr als der vorige.

## Level 2 und 3: gemessen und offen

Beide entstanden am 01.01.2027 als eigenes Spiel „Glutnacht 2“ und wurden noch am selben Tag hier eingebaut. Gemessen mit der Test-KI und der Hand eines geübten Menschen. **Noch hat sie niemand gespielt**, die Werte sagen nur, dass nichts völlig danebenliegt.

- **Level 2**, 16 Laufbahnen zu fünf Nächten mit 4000 Gold für Talente: 7 bis 10 Minuten. Den Endgegner erreichen höchstens 6 Prozent, keiner besiegt ihn. Wer sich zwei Minuten früher an die Anführer traut, lebt kürzer und siegt in bis zu 13 Prozent der Nächte. Wer drei Minuten wartet, siegt nie.
- **Level 3**, zwölf Laufbahnen zu vier Nächten mit 5000 Gold: 6 bis 8 Minuten, etwa jede siebte Nacht erreicht den Endgegner und besiegt ihn dann meist auch.
- **Auffällig:** In Level 3 stirbt die Test-KI früher als in Level 2, gewinnt aber öfter. Frühe Rufe bringen schnell Linsen und Felder, und wer die erste Hälfte übersteht, ist stark. Doppelt so zähe Anführer ab dem dritten Ruf änderten daran nichts.
  Liegt es beim Spielen auch so, brauchen die späten Phasen in Level 3 mehr Biss. Leben und Schaden der Gegner je Level sind noch nicht angepasst (`GRADE`), abgestimmt wird erst nach dem Spielen (vom Nutzer).

Was offen ist, entscheidet der Nutzer:

- **Linsen zwischen zwei Nachbarn:** Im runden Fenster liegen Felder nebeneinander. Eine Linse könnte auf beide wirken, dann zählt, welcher Zauber wo sitzt. Frühestens ab Level 2. Bisher wirkt jede nur im eigenen Feld.
- **Was Level 2 und 3 noch freischalten:** Die übrigen acht Linsen und Talente wie Neu mischen und der Fluch warten unter „Alles offen“. Das große Fenster im Lager mit seinen Taten gibt es nur für Level 1.
- **Eigene Gegner und Phasen** für Level 2 und 3.
- **Sondermodi** für alte Level: eine geänderte Regel statt nur mehr Leben für die Gegner. Als Lohn nichts, was stärker macht.
- **Kathedrale:** Jede Nacht hinterlässt dort ihr Fenster.

Der Nutzer dazu: Das Spiel besteht nicht nur aus Level 1. Dort muss man nicht so schnell übermächtig werden. Die meisten Nächte der ersten Spiele enden früh.
Verworfen: Nächte von zwölf Minuten und vier statt acht Stufen. Jede Stufe ist selbst schon eine kleine Belohnung (vom Nutzer).

## Idee: Linsen schleifen

Vom Nutzer, noch nicht beschlossen. Vorschlag, wie es gehen könnte: Liegt in einer Truhe eine Linse, die der Zauber schon trägt, wird sie geschliffen. Man wählt einen von zwei Schliffen, zum Beispiel
eine Berstlinse, die weiter reicht, oder eine, die öfter zündet. Es gilt nur für diese Nacht.

- **Dafür:** Truhen bleiben auch spät etwas wert. Wenige Linsen ergeben viele Möglichkeiten, neue braucht es dann seltener. Man kennt das Muster schon von den Evolutionen.
- **Dagegen:** Jede Linse braucht zwei Schliffe, die gleich gut sind.
- **Erst ab Level 2:** In Level 1 reichen die vier Truhen gerade für vier Zauber, zum Schleifen bliebe keine übrig.
- **Nicht dauerhaft:** Sonst sammelt man Stärke an wie bei den Talenten, und das Können zählt weniger.

## Idee: Weihlinse

Vom Nutzer (31.12.2026), kann warten: Wen der Zauber trifft, der ist geweiht und schlägt schwächer zu. Die Flutwelle und ihre Evolutionen weihen seitdem nicht mehr, als Linse wählt man es bewusst, und es passt zu jedem Zauber.

- **Stärke:** Mit den bisherigen 30 % wäre sie zu schwach. Gemessen in je 90 Nächten: Jeder achte Treffer war gemildert, das ersparte 8 % Schaden und brachte eine halbe Minute. Vorschlag: mit 50 % beginnen.
- **Sichtbarkeit:** Schutz, den man nicht sieht, fühlt sich nicht gut an. Der Heiligenschein müsste deutlicher werden.
- **Abgrenzung:** Schutz gibt schon die Vergeltungslinse, aber erst unter halbem Leben. In Weihwasser, Gral und Geysiren, die selbst weihen, darf die Linse nicht wirkungslos sein.

## Zurückgestellt: Dornenschaden

Vom Nutzer am 01.01.2027: Dornen, die Schaden auf Angreifer zurückwerfen, sind aus dem Talent gestrichen. Die Idee wäre etwas für eine Linse.

- **Erst wieder ansprechen, wenn Fähigkeiten mit Dornenschaden gebaut werden.** Bis dahin nicht daran erinnern (vom Nutzer).
- **Vorbild:** In Vampire Survivors verstärkt Armor nebenbei einen versteckten Wert, der nur bei bestimmter Ausrüstung mit solchem Schaden wirkt.
- **Nicht verwechseln:** Die Vergeltungslinse gibt es schon. Sie speichert eingesteckten Schaden und löst in der Not eine Welle aus.

## Wie lange bis zum Endgegner?

Vorgabe des Nutzers: Auch ein geübter Spieler erreicht den Endgegner eines neuen Levels in den ersten Nächten nicht, Scheitern gehört dazu. Extrem hart muss es nicht sein, für Gelegenheitsspieler ist es aber nicht gedacht.

### Richtwerte für Level 1 (vom Nutzer bestätigt)

- **Die ersten Nächte:** 3 bis 8 Minuten.
- **Den Endgegner zum ersten Mal erreichen:** nach etwa zwei bis drei Spielstunden, das sind 10 bis 15 Nächte.
- **Ihn zum ersten Mal besiegen:** nach etwa drei bis fünf Spielstunden, 15 bis 25 Nächte.
- **Danach, mit vollem Fenster und guten Talenten:** Jede zweite bis dritte Nacht gelingt.

Die ersten drei Werte hat der Nutzer am 30.12.2026 bestätigt, der letzte ist ein Vorschlag. Genau eingemessen wird nach den Nächten, die er spielt.

Noch offen: Die geübte Hand besiegt den Endgegner meist kurz nach dem ersten Erreichen, also früher als gewollt. Ob er mehr Biss braucht, zeigen die gespielten Nächte.

### Woher die Werte kommen

Es gibt keine Statistik der ersten Durchläufe. Belegt sind einzelne Berichte von Spielern, darum zählt nur die Größenordnung. Steam zeigt zwar, wie viele je etwas geschafft haben, darin stecken aber auch alle, die früh aufgehört haben (Einwand des Nutzers).

- **Erste Runden:** Vampire Survivors: 2 bis 6 Minuten (Erfahrung des Nutzers), „wenige Minuten“ ([Hey Poor Player](https://www.heypoorplayer.com/2022/10/26/vampire-survivors-review-pc/)),
  selten über 10 ([Gamexta](https://gamexta.com/vampire-survivors-1-0-review/)). 20 Minutes Till Dawn: ein Spieler kam nach 55 Minuten Spielzeit auf 8 Minuten ([Steam](https://steamcommunity.com/app/1966900/discussions/0/6006138415299155952/)).
- **Endgegner erreicht:** Halls of Torment nach fast zwei Stunden ([Steam](https://steamcommunity.com/app/2218750/discussions/0/565926314183500989/)), Brotato in unter drei Stunden, dort aber immer wieder gescheitert ([Steam](https://steamcommunity.com/app/1942280/discussions/0/573792283565044474/)).
- **Endgegner besiegt oder erste ganze Runde:** 20 Minutes Till Dawn nach 2 Stunden ([Steam](https://steamcommunity.com/app/1966900/discussions/0/6006138415299155952/)), Brotato nach 3 ([Steam](https://steamcommunity.com/app/1942280/discussions/0/4555968543711325791/)),
  Death Must Die nach 4 ([Steam](https://steamcommunity.com/app/2334730/discussions/0/4036977035341783940/)) oder in der härteren ersten Fassung nach 10 ([Steam](https://steamcommunity.com/app/2334730/discussions/0/4036976577927254244/)),
  Halls of Torment nach 6 ([Steam](https://steamcommunity.com/app/2218750/discussions/0/3807284068740396645/)), Megabonk nach 18 ([Steam](https://steamcommunity.com/app/3405340/discussions/0/600791574125872385/)). Einzelne schaffen es überall beim ersten Versuch.
- **Lehre aus Death Must Die:** Die erste Fassung war vielen zu hart und wurde entschärft, danach fanden andere sie zu leicht. Lieber etwas zu hart beginnen und nach echten Nächten nachstellen.

## Antworten des Nutzers nach den ersten vier Nächten

Gespielt mit Fassung 1.0.125, 12:39, 7:23, 9:44 und 15:48 Minuten. Er hat schon viele Nächte in früheren Fassungen gespielt und kam schneller voran als geplant. Antworten vom 30.12.2026:

- **Eindruck:** Es hat sich das erste Mal wie ein echtes Spiel angefühlt, es wartet aber noch viel Arbeit.
- **Unfair** waren nur die Vampire als Anführer oder Wächter, vor allem schnelle und verlangsamende. Seit 1.0.127 liegt die Warnung vor ihrem Sprung sofort fest.
- **Phasen:** Die Wellen unterscheiden sich noch nicht deutlich genug. Das will er erst weiter beobachten.
- **Ereignisse:** Der Sarg gefällt ihm gut, die Einkreisung auch.
- **Taten:** Genau das Richtige. Sie brauchen nur Feinabstimmung, teilweise kamen viele auf einmal.
- **Abwechslung** hat ihm noch nicht gefehlt, er kam aber auch schnell durch. Bei den nächsten Nächten weiter beobachten.

### Nächte 1 bis 3 nach dem Neubeginn, 31.12.2026

Gespielt mit Fassung 1.0.129 und 1.0.130, 8:07, 8:47 und 18:55 Minuten. Anmerkungen des Nutzers:

- **Spielgefühl** ist schon besser, man freut sich auf eine Evolution. Die erste kam in Nacht 3 bei 10:55, die zweite bei 18:48.
- **Linse als Bedingung der Evolution:** So nicht zielführend. Vor allem stört ihn, dass sie im luftleeren Raum steht, ohne Grund in der Welt. Die Flutwelle war um 11:24 auf Stufe 8, das nächste Fenster leuchtete erst um 14:57.
- **Der zweite Wächter** (Vampir, ab 15:16) fühlte sich an wie ein Schwamm. Er hielt 212 Sekunden durch und traf nur zweimal. Von 14:57 bis 18:12 gab es keinen Aufstieg. Eine Wand ist gut, sie soll sich aber weicher anfühlen.
- **Taten:** zwei je Nacht. Mit den gestreckten Zielen von unten wären es 2, 0 und 3 gewesen.

Entschieden vom Nutzer:

- **Die Linse ist keine Voraussetzung mehr** (seit 1.0.133). Gemessen in acht Laufbahnen zu je zehn Nächten: 5 statt 22 von 80 Nächten ohne Evolution, die erste in der Mitte in Minute 6,1 statt 6,7. Der Endgegner kommt in den ersten drei Nächten weiter nie.
  Der Vampir am zweiten Fenster käme damit in seiner Nacht schon gegen 11:45 und hielte nachgestellt rund 100 statt 226 Sekunden durch.
- **Keine festen Obergrenzen für die Zähigkeit der Wächter:** Das wäre zu leicht und nähme dem Spiel eine faire Wand.
- **Abgelehnt:** eine Szene, in der die Linse das Licht des Fensters bündelt. Das erklärt nur im Nachhinein.

Überlegt, aber **nicht beschlossen**, falls der Linse in der Progression eine Rolle fehlt:

- **Linse mit Stufen je Zauber** (Idee des Nutzers): Ein Zauber hat weiter acht Kästchen, die letzten drei gehören der Linse. Heute hebt Stufe 6 bei allen zwölf Zaubern nur den Schaden. Sind alle voll, leuchtet das Fenster auf.
  Linsen gäbe es dann auch beim Aufstieg. Eigene Stufen obendrauf gehen nicht auf: Zwei mehr je Zauber wären 39 Aufstiege, eine volle Nacht brachte damals rund 35.
- **Linse als Werkzeug:** Der Wächter trägt eine Rüstung aus Glas, die Zauber mit Linse schneller brechen. Im Nachbau 80 Sekunden mit drei Linsen, 159 ohne. Wirkt nur bei Wächtern.
- **Linsen mit Stufen für alle Zauber zugleich:** Dann fehlt der Bezug zu einem bestimmten Zauber, und es liefe auf Rezepte hinaus.
- **Das Leben aller Gegner gleichmäßiger steigen lassen:** Half kaum. Der Vampir hielte dann noch 205 Sekunden durch, und die Tode ballen sich weiter in Minute 15 und 16.

### Nächte 1 bis 3 vom 01.01.2027

Gespielt mit Fassung 1.0.147 ohne Talente, 9:57, 14:44 und 11:44 Minuten. Anlass: Der Sprung in der Schwierigkeit nach der vierten Evolution kommt sehr unvermittelt.

- **Nacht 2:** Die vierte Evolution kam um 14:40, vier Sekunden später war die Nacht zu Ende. Eine Fledermaus (15) und zwei gewöhnliche Vampire (je 43) trafen in gut einer Sekunde, zusammen 101 von 100 Leben.
- **Drei Dinge fallen zusammen:** Solange ein Wächter wach ist, kommt nur halb so viel nach. Fällt er, gilt sofort wieder alles. Beim vierten Fenster läuft da schon die letzte Phase: Die Ruhe an ihrem Anfang ist vorbei, und die Vampire sind neu.
- **Gemessen in 107 Nächten der Test-KI ohne Talente:** Zehn Sekunden nach dem vierten Wächter stehen 137 statt 79 Gegner im Feld, nach den ersten dreien nur 15 bis 25 mehr als davor. In den 45 Sekunden danach enden 15 % der Nächte, bei der zweiten und dritten Evolution höchstens 2 %.
- **Umgesetzt (vom Nutzer, „erstmal über 20 Sekunden“):** Der Nachschub steigt nach jedem Wächter über 20 Sekunden auf das volle Maß. Gemessen in 107 Nächten sind es beim vierten nach zehn Sekunden 104 statt 137 Gegner, nach 40 Sekunden gleich viele wie vorher. In den 45 Sekunden danach enden 7 statt 15 % der Nächte, den Endgegner erreichen wie vorher rund 25 %. Die Wand bleibt, sie kommt nur nicht mehr auf einen Schlag.
- **Wächter und Anführer zugleich:** in Nacht 3 von 11:30 bis 11:44, sie endete damit.

### Zwei Designkritiken, geprüft am 01.01.2027

Der Nutzer brachte zwei Designkritiken von außen mit und ergänzte, dass er nicht am jetzigen Stand hängt, wenn es das Spiel verbessert. Geprüft wurde, was nützt, gemessen mit geübter Hand und teils ausgebauten Talenten in je 200 Nächten.

Umgesetzt (vom Nutzer freigegeben, Fassung 163):

- **Klarere Texte:** Die Karten beim Aufstieg sagen, was neu ist. Die Ansage des glühenden Anführers nennt beide Wege und den Lohn.
- **Der gewählte Zauber wirkt sofort:** Vorher wartete man im Schnitt 1,2 Sekunden auf das, was man gerade gewählt hatte.
- **Fünfter Platz nach der dritten Evolution:** Vorher kamen in 40 % der Nächte vier Evolutionen zusammen, danach waren im Schnitt acht Aufstiege leer, fast vier Minuten lang. Fünf Plätze von Anfang an wären schlechter, dann verteilen sich die Stufen und es gibt nur halb so viele Evolutionen.
- **Ziele von sechs Taten gestreckt:** siehe Tabelle oben. An den zwölf gespielten Nächten nachgerechnet wären nach drei Nächten fünf bis sechs Scheiben frei statt sechs bis neun.
- **Zauberbuch mit Gedächtnis:** Nach dem Freischalten bleibt etwas zu erreichen, ohne dass jemand stärker wird.

Geprüft und verworfen:

- **Talente auf acht Ränge kürzen:** Voll ausgebaut dauert eine Nacht dann 10,8 statt 14 Minuten. Die Wand würde härter statt weicher.
- **Fünf offene Zauber ab der ersten Nacht:** Die erste Nacht wird dadurch schwerer, bis zu den Dornen kommen 23 statt 30 %. Und es bleibt weniger freizuschalten.
- **Das Nachglühen vorerst aussetzen:** Es macht niemanden zu stark: Wer absichtlich auf Stufe 7 wartet, erreicht den Endgegner genauso selten. Und es ist beim Aufstieg die einzige Wahl zwischen jetzt und später.
- **Eine ganz neue Liste von Taten:** Die jetzigen hängen schon an dem, was man ohnehin tut. Nur die Ziele waren zu nah.

**Was es an der Schwierigkeit ändert:** In ganzen Laufbahnen mit geübter Hand (16 zu je 24 Nächten) kaum etwas. Den Endgegner erreichen 16 statt 15 % der Nächte, besiegt wird er in 12 statt 11 %, zum ersten Mal erreicht nach 1,7 statt 1,8 Spielstunden.
Wer gezielt auf Evolutionen spielt und einige Talente hat, merkt mehr: Den Endgegner erreichen dann 25 statt 13 % der Nächte, besiegt wird er in 19 statt 10 %, leer bleiben zwei statt acht Aufstiege.
1,7 Spielstunden sind früher als der Richtwert von zwei bis drei, das war auch vorher schon so. Gegner werden deswegen nicht ungefragt geändert, erst zählen gespielte Nächte.

### Lehren aus Artikeln über verwandte Spiele, 01.01.2027

- **Zu frühe Allmacht nutzt sich ab.** Wer schon in der ersten Woche alles wegfegt, dem fehlt bald der Grund weiterzuspielen. Das spricht für den weiten Weg bis zur ersten Evolution.
- **Den eigenen Rekord zu schlagen ist ein Moment für sich,** auch wenn die Nacht verloren geht. Darum schlägt jetzt die Glocke.
- **Eine Truhe wirkt, weil sie verdient ist,** weil dabei alles anhält und weil Ton und Bild auf den Punkt zusammenpassen. Darum geht sie jetzt auf.
- **Nicht übernommen:** gestellte Beinahe-Treffer, tägliche Serien, Zeitdruck und Käufe. Der Nutzer möchte kein Casino.

Für später notiert: eine Vorwarnung, welches Ereignis in Minute 12,5 kommt, und einmal je Nacht an einer Truhe einen Zauber tauschen.

### Lehren aus Mad Forest, dem ersten Level von Vampire Survivors, 01.01.2027

Anlass: ein Video, das der Nutzer geschickt hat ([FFM TV](https://youtu.be/lSi4YwPrdFE)). Abspielen ließ es sich hier nicht, ausgewertet sind vier Standbilder daraus und die [Wellentabelle des Wikis](https://vampire.survivors.wiki/w/Mad_Forest). **Gebaut ist davon nichts**, der Nutzer entscheidet.

- **Zähigkeit hängt an der Art, nicht an der Uhr:** Fledermaus 1 bis 5 Leben, Zombie 10, Skelett 15, Schlammwesen 70 und 150, Werwolf 180, Riesenfledermaus 270, Gottesanbeterin 500. Alte Arten kommen schwach zurück, in Minute 11 füllt das Spiel sofort auf 300 Skelette auf.
  Bei uns hat derselbe Dämon am Anfang 7 und in Minute 12 über 600 Leben und sieht gleich aus.
- **Besiegt je Minute:** im Video rund 200 bis Minute 7:41 (Stufe 17), danach im Schnitt 780 (Stufe 56 bei 18:27). In den 14 Nächten des Nutzers ab Fassung 125: 511 in Minute 4, rund 600 in Minute 12 und 13, danach 300 bis 400. Aufstiege je Minute: 2,2 in Minute 2 bis 4, ab Minute 14 weniger als einer.
- **Takt:** Jede Minute eine neue Mischung, volle und fast leere Minuten wechseln sich ab (10, 300, 20, 150, 20). Zähe neue Arten kommen zuerst in einer leeren Minute.
- **Schwärme** fliegen als dichte Wolke geradeaus über das Feld, mehrmals hintereinander. Im zweiten Video (siehe unten) queren sie das Bild in gut vier Sekunden, rund zweieinhalbmal so schnell wie die Figur. Unserer fliegt wie jede Fledermaus auf die Zauberin zu und fällt neben den vielen anderen kaum auf.
- **Die Blütenmauer** kommt in Minute 5, 10 und 15 wieder. An demselben Ereignis merkt man, wie stark man geworden ist.
- **Das nächste Level** öffnet sich mit Stufe 20, nicht mit einem Sieg.
- **Versuch „Flut“** (je 96 Nächte, geübte Hand): In Minute 10, 13 und 16,5 kommen eine Minute lang bis zu 200 Dämonen und Fledermäuse, so zäh wie in Minute 3, die anderen pausieren fast. In dieser Minute fallen 1.600 bis 2.000 Gegner statt rund 500.
  Bis Minute 10 ändert sich nichts, den Endgegner erreichen 8 bis 10 statt 3 von 96. In der Flut selbst steckt sie nur 9 statt 51 Leben ein, das wäre zu harmlos. Leere Minuten ohne Flut bringen das nicht.
- **Wann Level 2 aufginge** (je zwölf Laufbahnen zu zwölf Nächten): Mit dem Sieg bei 5 (geübt) und 1 (gewohnt), mit vier überstandenen Phasen bei 12 und 9, geübt in der Mitte in Nacht 5.
- **Nicht übernehmen:** Evolutionen aus Truhen, einen Boss fast jede Minute, 30 Minuten.

### Wellen und Gegner nach dem zweiten Video, 01.01.2027

Der Nutzer hat ein ganzes Video einer Nacht in Mad Forest mit neuem Spielstand geschickt. Ihm geht es um Wellen und Gegnerverhalten: „Bei unserem Spiel kommt wegen Mitwachsens kein Bullet-Heaven-Feeling auf.“ Die Vorschläge Flut, frühere Level und Strom in der Form von oben hat er abgelehnt. Der Versuch lief zuerst in einer Kopie, gebaut ist er seit Fassung 167, siehe unten.

- **Besiegt je Minute im Video,** ab Minute 0: 69, 142, 365, 217, 197, 79, 127, 472, 424, 147, 103, 1.107, 830, 1.075, 544, 197, 215, 40, 210, 376. Mühe und Machtgefühl wechseln sich ab. Bei uns liegt jede Minute ab der dritten zwischen 300 und 630.
- **Beim ersten Treffer fallen** bei uns (Test-KI, geübte Hand) 93 % in Minute 2, 48 % in Minute 5, 8 % in Minute 11 und keiner ab Minute 14. Dann braucht es 14 Treffer, in Minute 18 fast 40. Daran liegt es, dass man sich nie stark fühlt.
- **Bewegung:** Fast alle laufen stur geradeaus und schieben sich zu einer Masse zusammen, mit klarem Rand und klaren Lücken. Die Masse steht meist auf einer Seite, dort schlägt man Schneisen. Bei uns tröpfeln die Gegner gleichmäßig von allen Seiten.
- **Versuch „Festes Leben“** (je 96 Nächte): Jede Art behält ihr Leben, Dämon 20, Fledermaus 10, Succubus 500, Gargoyle 800, Vampir 7.000. Jede Minute hat ihre eigene Mischung und Menge. In vollen Minuten kommen bis zu drei Viertel von einer Seite. Zähere Gestalten von Dämon, Fledermaus und Gargoyle kommen ab Minute 10 dazu. Der Schaden der Gegner wächst weiter mit der Zeit.
  Besiegt je Minute 190 bis 2.255, in der Flut in Minute 11 fallen 91 % beim ersten Treffer. Die erste Evolution kommt wie bisher (Minute 7,2 statt 7,1), die mittlere Nacht dauert 9,6 statt 8,7 Minuten. Den Endgegner erreichen 10 statt 3, das ist noch zu leicht.

### Gebaut: feste Gegner und Wellen in Level 1, 02.01.2027 (Fassung 167)

Der Nutzer wollte nicht, dass der Schaden derselben Gegner weiterwächst: „Normale Standard-Gegner behalten grundsätzlich ihre festen Basiswerte, während im Verlauf der Runde einfach immer stärkere Gegner-Typen spawnen.“ Ausgenommen sind Bosse, Minibosse und besondere Wellen (Leben mal Stufe) und umgefärbte Varianten, die eigene Typen sind. Auch das Tempo ist je Art fest. Die Grundsätze daraus stehen in `CLAUDE.md`.

**Was das Video dazu zeigt:**

- Dieselbe Gestalt ist die ganze Nacht gleich stark: Die Skelette aus Minute 3 fallen in Minute 11 zu Hunderten beim ersten Treffer.
- Alle paar Minuten kommt eine stärkere Art dazu. Das Leben steigt von Art zu Art: 1, 10, 15, 70, 150, 180, 270, 500.
- Umgefärbt und größer: kleine schwarze und große rote Fledermaus (5 und 270), grüner und brauner Schlamm (70 und 150).
- Anführer sind anderthalbmal so groß wie ihre Art und haben Leben mal Stufe (50, 150 und 200 je Stufe), ihr Schaden ist fest. Auch der Blumenkreis hat Leben mal Stufe (30).
- Oft kommt erst der Anführer einer Art und einige Minuten später dieselbe Art in Mengen.

**Unsere Arten in Level 1** (Leben, Schaden je Treffer, Tempo; die Zauberin läuft 120). Mit * sind neu, mit ° umgefärbt:

| Art | Leben | Treffer | Tempo | ab Minute |
|---|---|---|---|---|
| Dämon | 16 | 10 | 48 | 0 |
| Fledermaus | 10 | 9 | 84 | 2 |
| Skelett * | 24 | 15 | 50 | 4 |
| Gargoyle | 700 | 36 | 39 | 5 |
| Gespenst * | 18 | 15 | 76 | 6 |
| Succubus | 450 | 34 | 53 | 9 |
| Aschdämon ° | 700 | 34 | 54 | 10 |
| Blutfledermaus ° | 300 | 26 | 92 | 10 |
| Werwolf * | 1.100 | 44 | 84 | 13 |
| Vampir | 6.000 | 38 | 66 | 14 |
| Lavagargoyle ° | 10.000 | 50 | 40 | 16 |
| Ritter * | 14.000 | 56 | 36 | 18 |
| Vampirfürst ° | 12.000 | 48 | 70 | 19 |

Die Namen stehen nur hier und im Code, nie im Spiel.

**Gemessen** (Test-KI, geübte Hand, 96 Nächte wie oben):

| | vorher | Versuch | gebaut |
|---|---|---|---|
| Mittlere Nacht | 8,7 Minuten | 9,6 | 9,4 |
| Erste Evolution | Minute 7,1 | 7,2 | 7,4 |
| Endgegner erreicht, besiegt | 3, 2 | 10, 9 | 8, 3 |
| Besiegt in Minute 11 und 17 | 523 und 455 | 1.881 und 2.255 | 1.717 und 1.764 |
| Fällt beim ersten Treffer, Minute 11 und 17 | 8 % und 0 % | 91 % und 88 % | 88 % und 87 % |

- **Laufbahnen** von der ersten Nacht an (16 zu je 9 Nächten, geübte Hand): In den ersten drei Nächten erreicht den Endgegner eine von 48, bis zur neunten Nacht 9 von 16, besiegt haben ihn bis dahin 4.
- **Der Endgegner** hatte vorher festes Leben (52.000), aber Schaden, der mit der Uhr wuchs (rund 108). Jetzt hat er 2.800 mal Stufe und trifft immer mit 95. Der Kampf dauert rund 100 statt 40 Sekunden.
- **Anführer** haben je nach Zeit 45, 520, 1.700 oder 3.600 Leben mal Stufe, die Wächter der Fenster 440, 1.100, 900 und dann immer 2.700. Kein Anführer vor Minute 10 tötet mit einem Treffer aus vollem Leben.
- **Abgestimmt** ist vor allem über die Masse. Die Fluten von nur einer oder zwei Seiten machten es leichter, darum kommen in den Minuten 8 bis 16 mehr.
- **Aufgefallen, nicht geändert:** In der Skelettflut (Minute 11) macht der Gral nur 0,7-mal so viel Schaden wie das Weihwasser auf Stufe 8. In Minuten mit zähen Gegnern ist er 1,1- bis 1,4-mal so stark.
- **Ungeprüft:** ob 300 Gegner auf dem iPhone flüssig bleiben. Auch vorher waren bis zu 270 im Feld.
- **Nicht übernommen:** Die Einkreisung kommt im Video dreimal (Minute 5, 10 und 15), das erste Mal mit einem Anführer darin. Bei uns blieb es zunächst bei einem Ereignis je Phase (vom Nutzer, am 02.01.2027 von ihm gestrichen, seit Fassung 172 gibt es drei Wände mit Einkreisung).

### Gebaut: Nachschub nach Mindestzahl und Takt, 02.01.2027 (Fassung 168)

Nach Fassung 167 schrieb der Nutzer: „Das Gefühl ist noch nicht so gut“ und gab den Ablauf von Vampire Survivors vor, erst einmal nur für Level 1. Jede Minute startet eine Welle mit Gegnertypen, Takt und Mindestzahl. Der Takt sinkt von 1 auf 0,1 Sekunden. Unter der Mindestzahl füllt der nächste Takt auf, darüber kommt nur noch einer von jedem Typ. Ab 300 ruhen die Wellen, ab 500 kommt nichts mehr.

Fluten von einer Seite und Wolken bleiben, sie legen nur fest, woher die Gegner kommen. Alle Werte stehen in `WELLEN.md`. Dort kann der Nutzer sie ändern (sein Wunsch).

**Was sich beim Abstimmen gezeigt hat** (Test-KI, geübte Hand):

- **Zähe kommen viel öfter als vorher.** In Minute 5 sind es 80 statt 22 Gargoyles je Minute, mit 700 Leben eine Mauer: 21 von 24 Nächten endeten vor Minute 8. Darum hat der Gargoyle jetzt 350 Leben.
- **Der Anfang braucht Ruhe.** Mit zwölf Dämonen zum Start starb eine ungeübte Hand in 13 von 96 ersten Nächten vor der ersten Minute. Mit acht und 8 statt 10 Schaden je Treffer in keiner, die Mitte liegt bei 5,2 Minuten. Alle anderen festen Werte sind unverändert.
- **Mehr Masse am Anfang macht es leichter.** Mit Mindestzahlen von 80 und 130 in Minute 3 und 4 dauerten die ersten drei Nächte in der Mitte 13,7 Minuten, mit 45 und 70 sind es 7. Mehr Schwache heißt mehr Glut und frühere Stufen.
- **Halb so zähe späte Gegner** ließen den Endgegner in den ersten drei Nächten 5-mal von 35 erreichen. Das war zu leicht, darum blieben sie, wie sie waren.

**Gemessen:**

| | Fassung 167 | Fassung 168 |
|---|---|---|
| Nacht 1 bis 3: Mitte, Endgegner erreicht | 7,1 Minuten, 1 von 48 | 7,2 Minuten, 0 von 48 |
| Nacht 4 bis 7 | 13,5 Minuten, 7 von 61 | 9,8 Minuten, 5 von 59 |
| Nacht 8 und 9 (Fassung 168: nur 8) | 15,8 Minuten, 5 von 26 | 15,5 Minuten, 3 von 12 |
| Erste Evolution | Minute 7,4 | Minute 7,3 |
| Besiegt in Minute 11 und 17 | 1.717 und 1.764 | 2.191 und 1.832 |
| Fällt beim ersten Treffer, Minute 11 und 17 | 88 % und 87 % | 86 % und 83 % |
| Zum ersten Mal erreicht, besiegt (Test, 10 Laufbahnen) | um Nacht 8 und 10 | um Nacht 9 und 11 |

- **Malen** kostet im Testbrowser bei 300 Gegnern 1,4-mal so viel wie bei 150, bei 500 1,8-mal so viel. Auf dem iPhone ist das ungeprüft.
- **Nachteil:** Das Gewicht zählt nur beim Auffüllen. In späten Wellen sammeln sich die Zähesten an, denn sie fallen am langsamsten: In Minute 18 waren im Bild 103 von 143 Ritter.

### Gebaut: Spawnen bei 5 %, Verschwinden bei 30 %, 02.01.2027 (Fassung 169)

Der Nutzer fragte, wie weit draußen Gegner erscheinen und verschwinden sollten: Er hatte von „kurz hinter dem sichtbaren Bildschirm“ bis „bis zu 50 % dahinter“ gelesen. Bis Fassung 168 verschwand niemand. Wer zurückblieb, tauchte auf einer anderen Seite wieder auf. Für Level 1 gilt jetzt, in Teilen der Bildbreite und an allen vier Seiten gleich: erscheinen 5 % hinter dem Rand, verschwinden 30 % dahinter. Danach füllt der Takt mit frischen Gegnern auf. Anführer, Wächter und Endgegner rücken weiter nach.

Nebenbei behoben: Fluten und Wolken begannen oben zum Teil schon im Bild, weil sie an der Sichtweite der Zauber gemessen waren, nicht am sichtbaren Bild.

**Warum 30 %** (eine Minute zur Seite rennen, Minute 12, Gegner im Bild von allen): bei 17 % 130 von 209, bei 30 % 110 von 210, bei 50 % 80 von 213. Bei 17 % ist ein Langsamer schon nach gut einer Sekunde weg, das fällt beim Umdrehen auf. Bei 50 % läuft der größte Teil unsichtbar hinterher.

**Gemessen** (Test-KI, geübte Hand, 16 Laufbahnen mit 8 Nächten):

| | Fassung 168 | Fassung 169 |
|---|---|---|
| Nacht 1 bis 3: Mitte, Endgegner erreicht | 7,2 Minuten, 0 von 48 | 7,8 Minuten, 2 von 47 |
| Nacht 4 bis 7 | 9,8 Minuten, 5 von 59 | 13,9 Minuten, 10 von 52 |
| Nacht 8 | 15,5 Minuten, 3 von 12 | 14,9 Minuten, 2 von 10 |
| Gargoyles zugleich, Minute 5, immer geradeaus nach oben | 39 | 10 |
| Ritter zugleich, Minute 18, mal laufen, mal stehen | 218 von 299 | 192 von 294 |

- **Es ist etwas leichter,** etwa wie in Fassung 167. Die Mindestzahlen blieben, damit der Nutzer erst nur die neuen Weiten spürt. Wird es zu leicht, sie anheben, am Anfang aber vorsichtig: Mehr Schwache bringen mehr Glut.
- **Die Zähen sammeln sich spät weiter an,** wenn man nicht weit in eine Richtung läuft. Die Hauptursache ist der Takt: Von jeder Art kommt gleich oft einer, egal wie klein ihr Gewicht ist.

**Was Weglaufen kostet** (vom Nutzer: Sicherheit gegen Erfahrung). Eine Minute blind zur Seite rennen bringt in Minute 3 28 statt 246 Glut, in Minute 8 87 statt 746. Sicherer ist es nur, wenn man dabei ausweicht: Wer blind rennt, läuft in die hinein, die vorn erscheinen, und nimmt mehr Schaden als im Kampf (43 statt 25 und 68 statt 24).

**Zufällige Weite von 5 bis 30 %** (Idee des Nutzers, seit Fassung 170 eingebaut). Verschwinden weiter bei 30 %. Näher als 5 % geht nicht, sonst ragen die Figuren schon ins Bild.

| | fest 5 % | zufällig 5 bis 30 % |
|---|---|---|
| Wie es aussieht, wenn eine Welle beginnt | gerade Reihen wie ein Rahmen | lockere Masse ohne Linien |
| Neu im Bild je Sekunde, Beginn von Minute 12, stehend (Sekunde 2, 3, 4) | 143, 73, 9 | 11, 54, 54 |
| Bis ein neuer Gegner zu sehen ist (Mitte) | 0,8 Sekunden | 2,8 Sekunden |
| Im Bild, Minute 12: stehend, zur Seite rennend | 200 und 104 | 171 und 87 |
| Glut im Kampf, Minute 3 und 8 | 246 und 746 | 216 und 555 |
| 160 einzelne Nächte: Mittel, Endgegner erreicht | 11,5 Minuten (± 0,8), 19 | 10,5 Minuten (± 0,8), 14 |
| Ungeübte Hand, erste Nacht | nicht gemessen | 5,3 Minuten, keine unter einer Minute |

**Berichtigt:** Mit 16 Laufbahnen sah die zufällige Weite viel schwerer aus (Nacht 4 bis 7: 7,7 statt 13,9 Minuten). Mit 160 Nächten ist es nur rund eine Minute. 16 Laufbahnen streuen zu stark für solche Vergleiche, auch die Werte für Nacht 4 bis 7 in den Tabellen darüber sind darum nur grob.

### Gebaut: Sonnenrad, der fünfte Strahl erst auf Stufe 7, 02.01.2027 (Fassung 171)

Dem Nutzer kam er auf Stufe 5 zu früh. Strahlen je Stufe jetzt 1, 2, 2, 3, 4, 4, 5, 5 (vorher 1, 2, 3, 4, 5, 5, 6, 6), Schaden je Treffer 17, 19, 26, 28, 35, 50, 50, 62 (vorher 17, 19, 19, 21, 28, 40, 40, 52). Der Gesamtschaden auf ein volles Feld bleibt gleich bis auf Stufe 3 (8 % weniger) und Stufe 7 (6 % mehr).
160 Nächte enden im Mittel nach 10,3 statt 10,5 Minuten (± 0,8), der Endgegner kam in 11 statt 14. Das ist kein Unterschied.

### Dramaturgie von Mad Forest, aus dem Video gelesen, 02.01.2027

Der Nutzer hat seinen eigenen Verlauf beschrieben und gebeten, die Dramaturgie aus dem Video (siehe oben) herauszulesen. Uhr, Zähler und Lebensbalken sind zweimal je Sekunde ausgelesen, alle 30 Minuten. Gebaut ist es seit Fassung 172, siehe unten.

**Das Muster: Wand, Belohnung, Ernte.** Der Nutzer: „Die Kombination aus zähen Gegnern und Blütenmauer ist da wohl das Konzept.“ Das stimmt, laut [Wellentabelle](https://vampire.survivors.wiki/w/Mad_Forest) fällt die Mauer immer auf eine Minute nur mit zähen Gegnern (5, 10 und 15).

| Minute | Was geschieht | Besiegt je Minute |
|---|---|---|
| 0 bis 4 | schwache Gegner, in Minute 2 drei Wolken | 69 bis 384 |
| 5 und 6 | erste Wand: wenige zähe, Mauer 30 Sekunden lang, Anführer | 67 und 116 |
| 7 und 8 | Ernte: Fledermäuse, Zombies, viele Wolken | 492 und 446 |
| 9 und 10 | zweite Wand: zähe, Mauer 60 Sekunden lang, großer Anführer | 120 und 79 |
| 11 bis 13 | Die Truhe des Anführers bringt bei 11:08 die erste Evolution, genau zur Flut aus 300 Skeletten | 1.147, 724, 1.228 |
| 14 bis 16 | dritte Wand: große zähe Masse. Der Spieler flieht in Minute 15 und 16 je gut vier Bildbreiten weit | 476, 196, 220 |
| 17 | Ruhe, höchstens 20 zähe | 31 |
| 18 und 19 | wieder mehr zähe | 214, 322 |
| 20 | gefährlichster Augenblick (21 % Leben): bis zu 42 Wolken schieben die Zähen auf ihn | 1.047 |
| 21 bis 26 | Plateau: Bild voll, fast immer dasselbe, nie unter 75 % Leben. In Minute 25 sechs Mauern hintereinander | 91 bis 130 |
| 27 bis 29 | Finale: Geister- und Fledermauswolken alle 3 Sekunden, am Ende nur noch Fledermäuse wie am Anfang | 844, 309, 764 |

- **Bei uns** gibt es die Ernten schon (Minute 7, 8, 11, 13, 17), die Wände davor fehlen: Vor Minute 12 besteht keine Welle nur aus zähen Gegnern, in Minute 10 fallen 1.008 statt 79. Die Einkreisung kommt fest erst bei 18,5 und ist nach 12 Sekunden vorbei.
- **Wolken** schieben bei uns niemanden mit, gemessen 0 bis 5 Einheiten in 6 Sekunden. In VS schieben sie.
- **Nicht übernehmen:** das Plateau in Minute 21 bis 26.
- **Versuch in einer Kopie:** Minute 5 nur Gargoyles (14), 6 Gargoyles und Skelette (35), 9 Blutfledermäuse und Dämonen (45), 10 Aschdämonen und Gargoyles (20), 14 Werwölfe und Blutfledermäuse (110). Dazu Einkreisungen in Minute 5, 10 und 15, 30 Sekunden lang, 80 Leben je Stufe, danach verschwinden sie. Wolken schieben.

| je 160 Nächte | Mittel (± 0,8) | Mitte | Endgegner |
|---|---|---|---|
| heute (Fassung 171) | 10,3 Minuten | 8,6 | 11 |
| nur Wolken schieben | 10,9 | 9,2 | 16 |
| nur zähe Minuten | 10,2 | 7,2 | 13 |
| dazu Einkreisungen | 10,0 | 7,2 | 9 |
| alles | 9,8 | 7,3 | 13 |

  Der Rhythmus entsteht (Minute 10: 213 statt 1.008), die Nächte dauern im Mittel etwa gleich lang. Die erste Wand ist so noch zu hart: In Minute 6 enden 24 von 70 Nächten statt 9 von 68. Ohne Evolution enden 47 statt 31 von 80. Laufbahnen sind noch nicht gemessen.

### Gebaut: drei Wände, schiebende Wolken, Wolkenfinale, 02.01.2027 (Fassung 172)

Freigegeben mit „Ja baue um“. Dazu hat der Nutzer die Regel „ein Ereignis je Phase“ gestrichen („Mir ist die Gesamtdramaturgie wichtiger“) und als Grundsatz bestimmt, dass jedes Level seine eigene Dramaturgie hat.

- **Die Mauer im Video, nachgemessen:** Sie ist kein Kreis, sondern ein Oval in der Form des Bildes. Bei 5:13 ist sie etwa 1,15-mal so hoch wie das Bild, bei 5:25 noch 0,97-mal. Zurückgerechnet beginnt sie bei rund dem 1,35-Fachen. Nach 30 Sekunden ist sie fort. Unsere ist ein hohes Oval, das beim Anderthalbfachen beginnt, damit auch in den Ecken keiner im Bild auftaucht, und beim 0,9-Fachen endet.
- **Engerer Kreis verworfen:** Im ersten Versuch zog sich ein Kreis im Bild von 480 auf 165 zu. Der Nutzer: „Er soll nur die schnelle Flucht erschweren.“
- **Erst die Zähen, dann das Oval:** Der Nutzer fragte nach, ob die Ovale bei VS nicht immer kurz nach dem Erscheinen zäher Gegner kommen. So ist es: In Minute 10 und 15 sind sie seit Minute 9 und 14 da, in Minute 5 kommen beide zugleich. Im ersten Entwurf stand unsere erste Mauer bei 5:00 noch ohne Zähe da. Jetzt schließen sich alle drei eine Viertelminute nach Beginn der Minute 6, 10 und 15.
- **Erste Wand weicher:** Kommen die Gargoyles schon in Minute 5, enden dort 27 bis 45 von 55 ersten Nächten, bisher waren es 40 von 57. In Minute 6 mit 60 Gegnern enden 41 von 53, mit 45 Gegnern und weniger Gargoyles 32 von 53. So ist es gebaut. Nach fünf Nächten enden in Minute 6 noch 6 von 60, in Minute 7 16 von 54.
- **Zähe bei der Mauer:** etwa 10 bei der ersten, 40 bei der zweiten, 60 bis 90 bei der dritten.
- **Zweite Wand:** Mit Blutfledermäusen oder Aschdämonen in Minute 9 endeten dort 12 von 42 Nächten. Mit Gargoyles und Geistern waren es 9 von 41, und die Wand steigert sich von 9 auf 10.
- **Finale:** 45 Fledermäuse je Wolke gingen in der Masse unter, jetzt sind es 80, alle drei Sekunden.
- **Auch zähe Arten kommen je Takt.** Eine Minute nur aus Zähen bringt trotzdem 80 und mehr, weil von jeder Art immer einer kommt. Wer eine Wand weicher machen will, nimmt Arten heraus.

Der Rhythmus, je 80 Nächte nach fünf gespielten, besiegt je Minute:

| Minute | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Fassung 171 | 345 | 189 | 292 | 583 | 829 | 344 | 1.008 | 1.555 | 908 | 2.058 | 560 | 968 | 791 | 1.855 | 823 | 1.353 |
| Fassung 172 | 337 | 263 | 209 | 590 | 807 | 273 | 314 | 1.593 | 898 | 1.937 | 450 | 1.062 | 602 | 1.547 | 633 | 1.767 |

Je 160 einzelne Nächte mit demselben Profil: im Mittel 11,8 statt 10,3 Minuten (± 0,8 und 0,7), Mitte 10,2 statt 8,6, Endgegner 18 statt 11, Siege 10 statt 6. Die Nächte sind also etwas länger geworden, nicht schwerer.

Wo sie enden (80 Nächte, Anteil derer, die die Minute erreichen): in Minute 6 12 von 78, in Minute 7 20 von 66, in Minute 9 11 von 44, in Minute 10 8 von 33. In Fassung 171 waren es in Minute 5 12 von 80, in Minute 7 17 von 59 und in Minute 9 6. Die zweite Wand ist also spürbar härter als vorher. Die erste Evolution kommt im Mittel nach 8,1 statt 7,7 Minuten.

**Beim Zerfallen der Mauer** bleiben gewöhnliche Gargoyles stehen, die sich von außen an ihr gestaut haben. Sie sehen kurz aus wie ein Rest der Mauer.

### Für später: die Einkreisung ausbauen

Idee des Nutzers, noch nicht geplant: eigene Figuren für den Kreis, und vielleicht ein etwas stärkerer Boss, der im Kreis angreift, knapp unter einem Miniboss oder sogar als einer.

## Messungen

Drei Hände (`hand` in `src/ki/spieler.js`): **gewohnt** entscheidet alle 0,33 Sekunden neu, **geübt** alle 0,2 Sekunden, **fehlerfrei** in jedem Schritt. Geeicht an den 19 Nächten, die der Nutzer bis Fassung 1.0.84 gesendet hat: Im Mittel hielt er 6,5 Minuten durch,
in denselben Fassungen mit denselben Talenten die gewohnte Hand 5,9, die geübte 8,3 und die fehlerfreie 9,7. Was die Computerspielerin nicht kann: dazulernen. Ein Mensch ist darum anfangs eher wie „gewohnt“ und später eher wie „geübt“.

| Mitte je Nacht | gewohnt (16 Laufbahnen) | geübt (12 Laufbahnen) |
|---|---|---|
| Nacht 1 bis 3 | 5,8 bis 7,1 Minuten, Endgegner nie | 7,2 bis 9,7 Minuten, Endgegner nie |
| Nacht 4 bis 8 | 7 bis 12 Minuten, nie | 10 bis 15 Minuten, 3 % |
| Nacht 9 bis 11 | 13 bis 15 Minuten, nie | 15 Minuten, 6 % |
| Nacht 12 bis 14 | 14 bis 15 Minuten, 8 % | 16 bis 19 Minuten, 31 % |
| Scheiben am Fenster | 5 nach drei Nächten, 9 nach zehn | 7 nach drei Nächten, alle 10 nach elf |
| Endgegner zum ersten Mal | in 4 von 16 Laufbahnen, ab Nacht 12 | in der Mitte nach 2,9 Spielstunden, besiegt nach 3,1 |

Gemessen mit den Taten, am 30.12.2026. Mit den Scherben davor waren es fast dieselben Werte. Neuere Zahlen stehen unter „Zwei Designkritiken“.

- **Der Hinweis des Nutzers hat einen Fehler aufgedeckt:** In der ersten Abstimmung gewann die fehlerfreie Hand schon jede vierte erste Nacht und wurde danach kaum besser. Seitdem sind die Gegner härter. Auch die Talente wurden stärker, das ist seit dem 01.01.2027 zurückgenommen.
- **Der Endkampf** ist eine eigene Hürde: Mit üblicher Ausrüstung gewinnt ihn die gewohnte Hand in 11 von 30 Fällen, die geübte in 18 von 32. Ein Sieg dauert rund 40 Sekunden.
- **Die Frostwelle war ein Ausreißer:** Mit Talenten hielt sie Gegner fast ohne Pause fest. Sie kommt jetzt seltener und trifft dafür härter. Vorn liegt nun die Flutwelle, der Feuerball hinten.
- **Gleichmäßige Wellen (vom Nutzer, 01.01.2027, Fassung 165):** Die Wellen der Frostwelle kamen 0,35 Sekunden nacheinander, dann war über zwei Sekunden Pause. Jetzt verteilen sie sich gleichmäßig über den Cooldown. Der Schaden bleibt gleich, der Schutz wird besser.
  In je 260 Nächten mit der Frostwelle als Startzauber hielt sie im Schnitt 10,2 statt 9,1 Minuten durch, vier andere Startzauber liegen bei 8 bis 9,5.
  Darum erstarren Gegner 0,5 statt 0,6 Sekunden, und Stufe 8 verlängert es nicht mehr. In 100 Nächten damit waren es weiter 10,2 Minuten: Geschützt wird durch den gleichmäßigen Abstand, nicht durch die Dauer. **Beobachten**, ob sie zu sicher wird.
  Der Scherbenfrost schlägt alle 3,2 statt 1,8 Sekunden zu, dafür mit 365 statt 230, der Schaden je Sekunde ist gleich.

**Ersetzen Talente das Können?** Vor dem Umbau gemessen: Mit allen 18 Talenten gewann man fast von allein, mit den sechs aus Level 1 nicht. Das spricht für wenige Talente, die man dafür spürt.

**Bringen die Talente genug?** Gemessen am 01.01.2027 mit den Werten des Grundspiels (Fassung 147), je 128 Nächte, alle zehn Taten, Talente voll ausgebaut:

- **Die sechs aus Level 1:** Mit geübter Hand dauert eine Nacht in der Mitte 15 statt 8 Minuten, den Endgegner erreichen 13 statt 5 %. Mit gewohnter Hand sind es 2 %. Mit den Werten davor waren es 45 und 27 %.
- **Alle außer Fluch:** 1,9- bis 3,1-mal so viel Schaden statt 3,6- bis 6,3-mal, 3,3- bis 6,5-mal so viel ausgehalten statt 6,7- bis 12-mal. Den Endgegner erreichen 55 % in Level 1 und 70 % in Level 3, vorher 91 und 88 %.
- **Zum Vergleich das Grundspiel allein**, ohne was wir zusätzlich haben: 1,8- bis 2,9-mal so viel Schaden, 2,9- bis 3,6-mal so viel ausgehalten, 51 % in Level 1 und 59 % in Level 3. Zusätzlich haben wir den Schutzschleier, die Volltreffer des Glückskinds und Weihrauch.

### Vorgemerkt: Talente umbauen

Vom Nutzer am 31.12.2026: Die Talente scheinen ihm später zu stark zu werden, an ihrem Umbau muss noch gefeilt werden.

- **Erster Schritt am 01.01.2027 (vom Nutzer):** Werte und Ränge wie im Grundspiel von Vampire Survivors, Dornen gestrichen, Preise wie vor dem 30.12.2026 (60, 150, 350, 800, 1.800). Alle Werte stehen in `VORBILD-TATEN.md`.
- **Warum nicht auch die Preise von dort:** Der erste Rang kostet dort 200 bis 900, eine erste Nacht bringt hier aber nur rund 190 Gold. Gemessen hält die gewohnte Hand damit auch in der 14. Nacht in der Mitte nur rund 9 Minuten durch.
- **Was vorher galt:** Am 30.12.2026 wurden Zauberkraft von 5 auf 15 %, Lebenskraft von 10 auf 20 und Genesung von 0,2 auf 0,4 je Rang gehoben, ohne Absprache. Im selben Zug wurden die Gegner härter.
- **Es ist die Summe, kein einzelnes Talent** (mit den Werten davor, Level 3): Einzelne abzuschwächen, auch drei auf einmal, änderte wenig.
- **Dort verblasst der dauerhafte Teil**, weil in der Runde Gegenstände dazukommen, die auf dieselben Werte zählen. Bei uns gibt es solche Gegenstände nicht.
- **Level 3 ist nicht schwerer als Level 1**, mit allen Talenten sogar leichter: Die zwei zusätzlichen Plätze gleichen die stärkeren Gegner mehr als aus. Level 2 und 3 brauchen härtere Gegner.
- **Abgelehnt vom Nutzer (31.12.2026):** eine Grenze, nach der höchstens sechs Talente zugleich wirken.
- **Offen: die Gegner in Level 1.** Sie wurden am 30.12.2026 auf stärkere Talente abgestimmt. Gemessen in je 24 Laufbahnen, gewohnte Hand 20 Nächte, geübte 12:
  - **Wie es jetzt ist:** Die gewohnte Hand erreicht den Endgegner in der Hälfte der Laufbahnen, die übrigen sehen ihn in 20 Nächten nie. Die geübte erreicht ihn in der Mitte nach 1,9 Stunden, in den ersten drei Nächten fast nie.
  - **Gegner mit 10 % weniger Leben und Schaden:** Die gewohnte Hand erreicht ihn nach 3,3 Stunden, die geübte nach 1,8. Dann steht aber ein Drittel der Geübten schon in den ersten drei Nächten vor ihm, das soll nicht sein.
  - **Gegner mit 15 % weniger:** Die gewohnte Hand erreicht ihn nach 2,1 Stunden und besiegt ihn nach 2,9.
  - **Vorschlag:** erst spielen, dann entscheiden. Geändert ist nichts.

## Zielwerte für Level 1

- Die erste Nacht bringt mindestens eine Tat, nach acht Nächten sind es im Mittel etwa acht. Die beiden schwersten dürfen bis zum Sieg über den Endgegner offen bleiben.
- Die erste Phase übersteht fast jeder. Danach ist keine eine Mauer und keine ein Spaziergang.
- Endgegner wie oben. `tests/schwierigkeit.test.js` schlägt an, wenn er zu früh oder nie erreicht wird.
- Kein Zauber ist Pflicht, und keiner macht die Nacht kürzer.

## Nächste Schritte

1. Level 1 spielen. Danach wird genau eingemessen, denn wie stark ein Zauber ist, hängt von den Gegnern, den Plätzen und dem Tempo ab. Es spielt auch jemand, der Glutnacht noch nicht kennt, ohne Erklärung. Wo er stockt,
   muss das Spiel besser werden, nicht er.
2. Prüfen, ob Level 1 abwechslungsreich genug ist (Hinweis des Nutzers): Andere Spiele haben am Anfang mehr zu entdecken, oft auch mehrere Figuren. Fehlt etwas, kommen neue Mechaniken dazu, Level 1 muss nicht mit dem heutigen Material auskommen.
3. Level 2 und 3 über „Alles offen“ ausprobieren und danach die Berichte ansehen (`node werkzeuge/auswertung.js`): Wann zündet er, zu welchen Anführern geht er, wie oft ruft er? Erst dann wird abgestimmt.

## Lehren aus drei Spielen mit 20 Minuten

**Brotato** (20 Wellen, rund 18 Minuten Kampf, mit Einkaufen etwa 25)

- Die erste Welle dauert 20 Sekunden, dann werden sie länger, bis zu 60, der Endgegner bekommt 90. Unsere Phasen wachsen genauso: 2, 3, 4, 5 und 6 Minuten.
- Zwischen den Wellen ist Pause. Spieler beschreiben sie als Aufatmen und als Moment, etwas zu ändern. Das spricht dafür, dass es bei uns zu Beginn jeder Phase leerer wird.
- Auf höheren Stufen kommt in der Mitte ausgelost eine Elite- oder eine Schwarmwelle. Daher das Ereignis je Phase.
- Fast jede Figur schaltet nach ihrem ersten Sieg etwas Eigenes frei. So probiert man alle aus.

**20 Minutes Till Dawn**

- Zwei große Bosse nach 5 und nach 15 Minuten, bei denen man eine Minute lang eingesperrt ist. Feste Höhepunkte, auf die man sich einstellt.
- Kritik: Es wiederholt sich schnell, Gegner und Orte ähneln sich, und Figuren und Waffen muss man sich lange zusammensparen. Daher deutlich verschiedene Phasen und kein Freischalten für Gold.

**Death Must Die** (20 Minuten, Bosse nach 7 und 14, Endgegner nach 20, ältere Fassung)

- Die Entwickler schreiben selbst, dass immer neue Götter und Gaben die Auswahl verwässert haben. Am Ende mussten sie das ganze System neu bauen. Genau das hat unsere Messung mit acht Zaubern gezeigt,
  Regel 4 ist also ernst zu nehmen.
- Neue Götter öffnen sich laut Fan-Wiki nach gesammelter Spielzeit, alle fünf bis zehn Minuten einer (nur eine Quelle). Jede Runde zählt, auch die verlorene.
- Kritik: unklare Aufgaben, Aufgaben, die vom Glück abhängen, und ein zu großer Sprung in der Schwierigkeit vom ersten zum zweiten Akt.

## Woher die Überlegungen sonst kommen

- **Plants vs. Zombies** (George Fan, Vortrag „How I Got My Mom to Play Through Plants vs. Zombies“): Man lernt beim Spielen, über das ganze Spiel verteilt, nicht aus Texten am Anfang.
- **Phasen und Pausen:** Spannung braucht Wellen. Auf einen Höhepunkt folgt kurz Ruhe, sonst stumpft man ab.
- **Vampire Survivors:** Die ersten Freischaltungen sind sehr leicht, etwa eine Minute überleben. Im ersten Level geht die Gegnerzahl im Zickzack, bei jedem Boss sind nur wenige andere da, danach wird es voller als zuvor.
  Fast jede Minute bringt andere Gegner, und Schwärme kommen an festen Stellen, aber nur mit einer gewissen Wahrscheinlichkeit. Das nächste Level öffnet sich durch eine erreichte Stufe, nicht erst durch einen Sieg.
- **Brotato:** Neue Gegnerarten kommen eine nach der anderen, jede mit einer klaren Aufgabe.
- **Slay the Spire:** Neue Karten bringen Auswahl, keine Kraft. Punkte dafür sammelt auch, wer verliert.
- **Bleibender Fortschritt** (Marcus Vale, „How to Design a Roguelite Meta-Progression“): Er hält bei Laune, darf das Können aber nicht ersetzen.
- **Lernen als Spaß** (Raph Koster, „A Theory of Fun“): Langweilig wird es, wenn nichts Neues mehr zu lernen ist, aber auch, wenn zu viel auf einmal kommt.
- **Nähe zum Ziel** (Kivetz und andere, 2006, Nunes und Drèze, 2006): Je näher eine Belohnung ist, desto mehr strengt man sich an. Beides stammt aus Treueprogrammen, nicht aus Spielen.
