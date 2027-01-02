# City Swing 3.14 · Stadt zum Anfassen

Grundlage: 3.13 (Commit 81b261f). Speicherstände bleiben gültig.

## Häuser (`einsturz314.js`, `dynamik224.js`, `newyork.js`)

- Einstürze je Bauart: Backstein bricht in Wandscheiben und Ziegel, Beton kippt am Stück und zerbricht beim Aufschlag, bei Glastürmen platzen erst die Scheiben, dann fallen die Decken aufeinander.
- Alle 591 Häuser und die 10 Hochhäuser am Park lassen sich zerstören. Ausnahme ist der Turm mit der Heldenbasis, er bleibt stehen. Brückenpfeiler, Pierhallen und die ferne Skyline sind keine Häuser im Spiel.
- Häuser auf Säulen haben ein richtiges Erdgeschoss mit Wänden, Fenstern und Läden. Vorher standen Läden frei zwischen den Säulen.
- Gesimse und Dachteile bleiben nach einem Einsturz nicht mehr in der Luft hängen.

## Läden und Räume (`laden312.js`, `laden313.js`, `city-visuals.js`)

- 421 Läden statt 327. Gemalte Ladenzeilen sind durch gebaute Läden ersetzt, jeder hat eine Tür, die aufschwingt, und man kann hineingehen.
- Zweite Namen und Farben je Ladensorte, damit sich nebeneinander weniger wiederholt.
- Räume hinter Scheiben: Möbel haben gut einen halben Meter Tiefe, dahinter liegt der leere Raum. Bis 3.13 stand ein Stuhl schräg gesehen bis zu zehnmal hintereinander. Ganz schräg sind an den Kanten noch kleine Stufen zu sehen.

## City Swing News, Meldungen, Musiker

- Die Nachrichten zeigen Bilder aus dem eigenen Kampf und melden auch Einsturz, Wiederaufbau und Großkampf.
- Meldungen stehen am Rand statt mitten im Bild, am Handy oben. Im Kampf warten sie.
- Der Trommler sitzt auf seiner Kiste. Gemessen wird jetzt die Hüfthöhe der Figur, und er sitzt schon, wenn er ins Bild kommt.

## Steuerung (`steuerung314.js`)

- Controller: alle Menüs bedienbar, Schnellwahl über die Ansicht-Taste (Held, Duo, Verwandlung, Fähigkeiten).
- Handy: Knöpfe erscheinen nach Lage, seltene liegen hinter „Mehr“.

## Straße

- Pfützen spiegeln Himmel und Häuserfenster, statt hellblauer Kreise.
- Wagen zwischen Kamera und Held werden durchscheinend.
- Schild und Stern der eigenen Aufträge stehen mit Abstand zur Hauswand und schneiden nicht mehr in Ladenfronten.
- Abschleppwagen: Die Nebenspur lässt ihn ein. Abbieger und Wender, die an einem Wrack hingen, kommen frei. In nachgestellten Staus blieb er zuerst stecken, auf dem Endstand liefen alle vier Unfälle außerhalb von Kreuzungen durch. Mitten auf einer Kreuzung kann es weiter scheitern, dort entstehen im Spiel aber keine Unfälle.

## Beim Prüfen gefunden und behoben

- Ging ein Laden wieder zu, während seine Möbel noch für die Ferne vereinfacht wurden, brach das Bild mit einem Fehler ab.
- Eine krumme Trefferstärke ließ eine ganze Hauswand verschwinden. Die Stärke wird jetzt gerundet.
- Der erste Treffer an einem Haus schnitt bis zu 30 Stadtkacheln im selben Bild. Jetzt verteilt sich das auf die folgenden Bilder unter dem Staub.

## Rechenzeit

Server ohne Grafikkarte, Zeichnen in Software. Die Zahlen vergleichen nur die Versionen und sagen nichts über Bilder pro Sekunde auf einem Spielgerät. Der Server schwankt zwischen den Durchläufen um mehr als zehn Prozent.

Spiellogik, je vier Durchläufe:

| | 3.13 | 3.14 |
|---|---|---|
| Stadt ohne Gegner, Mittel | 9,0 bis 11,3 ms | 9,3 bis 10,9 ms |
| Kampf gegen fünf, Mittel | 10,8 bis 12,1 ms | 10,9 bis 12,7 ms |
| Erster Treffer, Kalksteinecke | 70 bis 83 ms | 58 bis 80 ms |
| Treffer auf vier Ladenfronten, je zwei Durchläufe | 39 bis 108 ms, im Schnitt 78 | 16 bis 52 ms, im Schnitt 34 |

Zeichnen, 960 × 540, Grafik hoch, Zeit je Bild an drei Orten, zwei Durchläufe:

| | 3.13 | 3.14 |
|---|---|---|
| Tag | 869 bis 1136 ms | 920 bis 1138 ms |
| Nacht | 882 bis 1233 ms | 934 bis 1226 ms |

Im Schnitt zeichnet 3.14 hier bis zu sechs Prozent langsamer. Das liegt noch im Bereich der Schwankung. Die Bilder im Grafikspeicher brauchen rund 24 MB mehr (653 statt 629 MB).

## Tests

- `node --test tools/test-*.cjs`: 844 bestanden, 0 durchgefallen. 23 sind neu.
- Echter Spielstart über 160 Sekunden mit laufendem Spiel: keine Fehlermeldung. Der frühere Start-Test hatte das Spiel seit dem neuen Controller-Code nur geladen und nicht gespielt, das ist behoben.
- Zufallstest: 11 Runden mit allen fünf Helden, drei Grafikstufen, Bossen, Spezialattacken, Verwandlung, 88 Hausschäden und Wiederaufbau, ohne Fehlermeldung.
- 108 Läden probeweise betreten: 105 gingen auf Anhieb oder nach der Korrektur, bei dreien steht ein U-Bahn-Geländer direkt vor der Tür, dort muss man außen herum.
- Sechs Häuser zerstört und geheilt: danach kein Hausteil anders als vorher.
- Handy und Controller im Browser nachgestellt (Knöpfe, Menüs, Schnellwahl), nicht auf echten Geräten.

## Offen

- Nicht auf einer echten Grafikkarte, einem echten Handy oder mit einem echten Controller geprüft.
- Längere Zufallstests brach der Testserver aus Speichermangel ab (8 GB für Spiel und Software-Grafik zusammen). Ein stetiges Anwachsen des Speichers war dabei nicht zu sehen.
- Der Turm mit der Heldenbasis bleibt unzerstörbar.
- Räume hinter Scheiben sind gemalt. Ganz schräg gesehen haben Möbelkanten noch kleine Stufen.
