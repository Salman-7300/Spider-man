# City Swing 3.11 · Zupacken

Grundlage: 3.10 (Commit 5045d62). Speicherstände bleiben gültig, im Spielstand ist nichts dazugekommen.

## Hausecken (`naht311.js`, `dynamik224.js`)

Fehler in 3.10: Jedes Loch baute seinen eigenen Raum mit vier Wänden. Wer ein Haus vorne und danach an der Seite aufriss, sah vorne auf die
Rückseite des zweiten Raums, eine glatte Wand.

- Räume eines Hauses werden verbunden. Wände, die im Nachbarraum stehen, fallen weg. Böden und Möbel gibt es nur noch einmal.
- An der Ecke bleibt ein Pfeiler stehen. Alle Seiten eines Hauses haben dieselben Stockwerkshöhen.
- Markisen und Laternenarme vor dem Loch werden mit ausgeschnitten, sie hingen vorher in der Luft.
- Angesehen an sieben Bauarten unten, an drei Bauarten in 11,5 m Höhe um die Ecke, nach Speichern und Laden sowie beim Einsturz.

## KOBALT packt Gegner im Flug (`packen311.js`)

- R im Flug: Er fliegt bis 24 m hin und packt zu. Nie von allein, weil er sonst beim Zielen ständig jemanden in der Hand hätte.
- Gegen eine Wand fliegen: Gegner und Fassade nehmen Schaden nach Tempo. Mit W A S D, Leertaste und C wird er daran entlanggezogen.
  Mit Turbo ins Erdgeschoss bricht die Wand, der Gegner fliegt hindurch.
- R lässt los. Ab 3,5 m tut der Aufschlag weh, etwa 4,6 Punkte je Meter. Wer darunter steht, fällt um.
- Klick wirft auf einen anderen Gegner, an der Wand ist es ein Impulsstoß. G schlägt mit ihm in den Boden ein.
- Solange er ihn festhält, geht der Gegner nicht K.o. Normale Gegner hält er 10 s, Kolosse 6 s, Bosse 4 s.
- Bosse nur, wenn sie gerade nicht angreifen, danach 14 s Pause. Nach dem Aufschlag sind sie kurz offen.

## BASALT federt an der Hauswand ab (`aufprall311.js`)

- Ab 8,5 m/s auf die Wand zu: Füße und Faust in die Fassade, Knie federn, er rutscht ein Stück. Risse und Scherben nach Tempo.
- Leertaste stößt ab, je härter der Aufprall, desto weiter. Erst dabei entsteht das Loch, sonst hinge er davor in der Luft.
- Ohne Taste klettert er weiter, S lässt los. Knapp unter der Dachkante zieht es ihn aufs Dach.
- Brocken fallen nach passender Zeit auf die Straße und treffen Gegner.

## Menschen und Autos, erste Korrekturen

- Passanten: Köpfe 2 bis 10 Prozent größer, Arme 8 bis 22 Prozent schmaler, je nach Figur (`passanten.js`).
- Geparkte Autos spiegelten nichts, weil beim Kopieren des Materials die Schalter für Glas und Lack verloren gingen (`game.js`).
- Autoscheiben dunkler und mit mehr Spiegelung. Scheinwerfer und Grill waren stellenweise vom Blech durchstochen (`karosse.js`).

## Rechenzeit

Server ohne Grafikkarte, nur Spiellogik, Bedingungen wie im echten Spiel, je zwei Durchläufe. Die Zahlen vergleichen Versionen und sagen
nichts über Bilder pro Sekunde auf einem Spielgerät.

| | 3.10 | 3.11 |
|---|---|---|
| Stadt ohne Gegner | 7,0 und 7,5 ms | 7,6 und 7,1 ms |
| Kampf gegen fünf | 8,6 und 8,4 ms | 9,2 und 9,4 ms |
| Treffer an einer Hausecke | 6 bis 65 ms | 6 bis 67 ms |
| KOBALT mit Gegner in der Hand | gab es nicht | 8,6 und 8,4 ms |
| Gegner an der Wand entlangziehen | gab es nicht | 11,7 und 11,8 ms, höchstens 51 |

## Geprüft

- `node --test tools/test-*.cjs`: 774 bestanden, davon 25 neu (`test-helden311.cjs`, `test-naht311.cjs`).
- Echter Spielstart ohne Fehlermeldung.
- Zufallstest: 22 Runden mit zufälligen Tasten, Bossen, Kolossen, BOLLWERK und Heldenwechsel mitten im Griff. Keine Fehlermeldung, niemand
  blieb im Griff hängen.

## Offen

- Nicht geprüft auf Handy, Controller und echter Grafikkarte.
- Passanten haben weiter bauschige Hosen und einfache Gesichter. Autos haben weiter eine rundliche Grundform.
- ORKAN und SEHNE sind im Großkampf vermutlich noch zu stark.
