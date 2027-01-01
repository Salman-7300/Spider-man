# City Swing 3.12 · Neuer Glanz

Grundlage: 3.11 (Commit e471b61). Reines Grafik-Update: Kampf, Aufträge und Steuerung sind unverändert. Speicherstände bleiben gültig.

## Autos (`karosse312.js`, `gross312.js`)

- 15 Bauarten neu: Lichtkante, eigene Motorhaube, schmale Säulen, Grill, Kennzeichen, Scheinwerfer mit Linsen und Tagfahrlicht.
- Bus, Lastwagen, Rettungswagen und Feuerwehr neu: runde Ecken, schräge Front, Radläufe, Türen mit Glas, Warnstreifen.
- Jede Form hat eine leichte Fassung für weiter weg. Busse gleicher Farbe teilen sich eine Form.
- Sitzpositionen von SALTO, BASALT und fremden Fahrern angesehen, Türen an allen 15 Bauarten zu und offen.

## Menschen (`assets/civilian*.glb`, `passanten.js`, `facetten.js`)

- 12 statt 8 Personen, alle neu gebaut: Gesichter, Frisuren, Hände, Kleidung mit Falten und Nähten. 8.600 bis 12.400 Dreiecke, vorher rund 12.500.
- Alle 52 Gesichtsbewegungen bleiben, erzeugt mit `tools/mimik312.py`.
- Grundlage ist MakeHuman. Verwendet sind nur Körper, Frisuren und Kleidung, die das Projekt unter CC0 freigibt. Steht jetzt unter „Mitwirkende“.

## Helden, Gegner, Bosse (`held312.js`)

- Panzerplatten sind lackiertes Metall mit blanken Kanten, Stoff ist gewebt und matt. Leuchtlinien sind am Tag gedämpft.
- Kampfspuren: erst Kratzer, dann Ruß, dann Risse, offene Stellen und flackernde Linien. Sie heilen mit dem Leben, nur langsamer.
- Gegner und Bosse haben dieselben Oberflächen, aber einen festen Zustand.

## Stadt und Licht (`laden312.js`, `city-visuals.js`, `bild312.js`)

- 12 Ladensorten mit eigener Front, Schild, Markise und Leuchtreklame. 32 gerechnete Räume hinter den Scheiben.
- Scheiben sitzen tiefer in der Fassade, Kontaktschatten in Ecken und unter Autos, helle Stellen laufen weich aus.
- Auf „Niedrig“ bleibt die neue Bildberechnung aus. Wird es auf „Hoch“ zu langsam, gehen zuerst die Kontaktschatten aus, erst danach sinkt die Schärfe.

## Beim Prüfen gefunden und behoben

- Türverkleidung stieß bei schmalen Autos durchs Blech.
- Dächer und Züge im Vorspann überstrahlten. Zwei Dachplatten lagen auf gleicher Höhe und flimmerten, das war schon in 3.11 so.
- Nach einem Treffer blieb die neue Ladenfront vor dem Loch stehen.
- An Hausecken schob sich nach schweren Treffern eine glatte Wand vor die Scheiben.
- Möbel in Läden zerrten bei sehr schrägem Blick.
- Die Sonne brannte auf Motorhauben und Scheiben als großer weißer Fleck aus.

## Rechenzeit

Server ohne Grafikkarte. Die Zahlen vergleichen nur die Versionen und sagen nichts über Bilder pro Sekunde auf einem Spielgerät.

Spiellogik, je zwei Durchläufe:

| | 3.11 | 3.12 |
|---|---|---|
| Stadt ohne Gegner | 9,5 und 9,8 ms | 10,1 und 10,3 ms |
| Kampf gegen fünf | 12,6 und 13,1 ms | 11,7 und 12,0 ms |
| Treffer an einer Hausecke | 8 bis 71 ms | 6 bis 55 ms |

Zeichnen in Software, 960 × 540, Zeit je Bild an drei Orten (ein Durchlauf):

| | 3.11 | 3.12 |
|---|---|---|
| Niedrig, Tag | 741 / 871 / 691 ms | 889 / 1000 / 802 ms |
| Mittel, Tag | 752 / 918 / 735 ms | 962 / 962 / 801 ms |
| Hoch, Tag | 802 / 1025 / 805 ms | 1037 / 1158 / 910 ms |
| Hoch, Nacht | 897 / 1134 / 854 ms | 1023 / 1145 / 953 ms |

Das sind 1 bis 29 Prozent mehr. Ein Teil davon sind die gepackten Raumbilder, die eine echte Grafikkarte ohne Mehraufwand liest.
Zeichenaufrufe und Dreiecke liegen an denselben Orten zwischen 5 Prozent weniger und 26 Prozent mehr, je nach Verkehr.

## Tests

- `node --test tools/test-*.cjs`: 785 bestanden, 0 durchgefallen. 11 sind neu (`test-grafik312.cjs`, `test-regler.cjs`).
- Vier ältere Tests prüften den früheren Aufbau und wurden angepasst: Möbelkörper hinter Hochhausscheiben, Sitzhöhe der alten Autos,
  drei verbogene Frisuren je Figur, klares Lobbyglas.
- Echter Spielstart ohne Fehlermeldung.
- Zufallstest: 22 Runden mit Bossen, Kolossen und Heldenwechsel, ohne Fehlermeldung.
- Angesehen: Vorspann, Bossszenen, alle Helden bei vollem und wenig Leben, BOLLWERK, Basaltriese, dunkler Anzug, drei Grafikstufen bei Tag
  und Nacht, Hausecken nach Treffern.

## Offen

- Nicht geprüft auf Handy, Controller und echter Grafikkarte. Dort zählt vor allem „Hoch“ im Kampf.
- Möbel in Läden wirken bei schrägem Blick noch etwas gezogen.
- Nach einem Treffer liegt hinter jeder Ladenfront derselbe einfache Raum, nicht das Zimmer, das man vorher durch die Scheibe sah.
- ORKAN und SEHNE sind im Großkampf vermutlich noch zu stark.
