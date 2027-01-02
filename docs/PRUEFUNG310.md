# City Swing 3.10 · Großkampf

Grundlage: 3.9 (Commit 6c4c38a). Speicherstände bleiben gültig. Neu im Spielstand ist nur `schlacht` mit Stufe, Siegen, K.o. und Bestzeiten.

## Warum sich Kämpfe vorher leer anfühlten

Gemessen in 3.9: Ein Wurf wurde schon im ersten Bild wieder abgebrochen, weil der Gegner noch am Boden stand. Kräfte trafen 11 bis 16 von 16 Gegnern, sie rutschten aber nur rund 1,6 m. Dazu kamen nie mehr als drei bis fünf Gegner, und Bosse standen allein da.

## Was sich ändert

### Wucht (`wucht310.js`, `nieder.js`, `kraft.js`, `kampf.js`)

- Wer hart getroffen wird, fliegt vom ersten Moment an als Körper. Er schlägt gegen Hauswände (Risse), auf Autos (Dellen, Alarm) und reißt andere Gegner um.
- Kräfte wirken als Welle: Wer weiter weg steht, hebt später ab.
- Schläge streifen in der Menge auch die Nachbarn.
- Angefahrene Gegner fliegen nach Tempo des Wagens.

### Großkampf (`schlacht310.js`)

- Fünf Stufen mit 24, 38, 54, 72 und 95 Gegnern, danach endlos. Gleichzeitig höchstens 24 (Grafik hoch), 17 (mittel) oder 11 (niedrig).
- Sechs Trupps mit eigenen Auftritten: Meute, Schildwall, Seil vom Dach, Sprung durchs Fenster, Brecher, Koloss.
- Gegner stehen in Reihen. Bis zu drei zusätzliche dürfen gleichzeitig angreifen.
- Start mit L, über das Pausenmenü (Handy und Controller) oder über den Funk.
- Die normale Bande in der Stadt bekommt je nach Grafikstufe bis zu drei Mitläufer.

### Große Momente (`entfesselt310.js`)

Taste 3 bei drei vollen Fokus-Feldern, mit eigener Kamera: Netzkarussell, Rundumfeuer, Auge des Sturms, Lawine, Hundert Pfeile. SALTO, ORKAN und BASALT schleudern damit auch Bosse.

### Bosse (`bossarena310.js`)

- ENFORCER und ABRISS: Autowurf und Rammstoß. Beides lässt sich gegen sie wenden.
- SCHATTEN: Schattengestalten, ein Treffer genügt.
- Verstärkung nach 3 Sekunden und bei jeder Phase. Liegt der Boss, laufen seine Leute weg.
- Machtprobe bei jedem Phasenwechsel.
- Ist der Held weit weg, springt der Boss hinterher. Vorher lief er zu Passanten und war weg.
- REFLEX behält ihren eigenen Kampf.

### Helden

- BASALT: Fäuste, Säulenreihe und Ramme stärker.
- SEHNE: Pfeilhagel mit 40 Pfeilen und Sprengspitzen, Rauch- und Sprengpfeile stärker, gegen Bosse 35 Prozent mehr Schaden.
- Aufgesetzte Füße bleiben beim Schlagen stehen. Gleitgeschwindigkeit des Standfußes im Schlag: SALTO 0,88 auf 0,53 m/s, KOBALT 0,92 auf 0,25, ORKAN 0,96 auf 0,30, BASALT 0,95 auf 0,59. SEHNE fast unverändert (1,35 auf 1,15, wenige Nahkampfbilder).

## Behobene Fehler

- SEHNE hing nach manchen Saltos bis zu 1,9 s am Boden fest. Der Fehler steckte schon in 3.9.
- Bosse und Gegner liefen, rutschten oder fuhren in U-Bahn-Schächte und blieben unten.
- Wird „Entfesseln“ ohne Ziel gedrückt, bricht der laufende Schlag nicht mehr ab.

## Durchgespielt mit einem Test-Bot

Ein einfacher Bot schlägt alle 16 Bilder zu, nutzt Kräfte und weicht jeder zweiten Warnung aus. Die Zahlen vergleichen Helden und Stufen. Wie schwer es sich für einen Menschen anfühlt, sagen sie nicht.

| | SALTO | KOBALT | ORKAN | BASALT | SEHNE |
|---|---|---|---|---|---|
| ENFORCER | 54 s | 52 s | 37 s | 45 s | 64 s |
| SCHATTEN | nach 150 s noch 8 % Leben | 125 s | 100 s | 80 s | 87 s |
| ABRISS | 123 s | nach 150 s noch 2 % Leben | 66 s | 53 s | 80 s |
| Großkampf Stufe 3 (54 Gegner) | 61 s | 76 s | 49 s | 71 s | 53 s |
| dabei eingesteckt (von 190) | 66 | 52 | 9 | 58 | 0 |

Steht der Held in Stufe 2 nur da, ist er nach 15 s K.o. ORKAN und SEHNE halten sich die Menge mit ihren Kräften fast vollständig vom Leib. Das kann zu leicht sein.

## Rechenzeit

Server ohne Grafikkarte, nur Spiellogik, Bedingungen wie im echten Spiel (Kachelung und Sichtprüfung an). Die Zahlen vergleichen Versionen und sagen nichts über Bilder pro Sekunde auf einem Spielgerät.

| | 3.9 | 3.10 |
|---|---|---|
| Stadt ohne Gegner | 7,4 ms, p95 13,4 | 7,0 ms, p95 11,7 |
| Kampf gegen fünf | 8,9 ms, p95 17,0, höchstens 51 | 10,4 ms, p95 19,7, höchstens 140 |
| Großkampf, 16 Gegner | gab es nicht | 12,2 ms, p95 19,2 |
| Großkampf, 30 Gegner | gab es nicht | 15,4 ms, p95 19,7 |
| Zeichenaufrufe Großkampf | gab es nicht | 371 bis 834, bis 1,27 Mio. Dreiecke |

## Geprüft

- `node --test tools/test-*.cjs`: 749 bestanden, davon 19 neu in `test-kampf310.cjs`.
- Echter Spielstart ohne Fehlermeldung.
- Die drei Bossmissionen der Geschichte vom Treffpunkt bis nach dem Finale, mit allen Filmen.
- Großkampf auf niedrig, mittel und hoch, Heldenwechsel mitten im großen Moment, K.o., Flucht in die U-Bahn, Speichern.
- Anzeige am Desktop, Handy hoch und Handy quer (Fenstergröße nachgestellt).

## Offen

- Nicht auf einem echten Handy, nicht mit einem echten Controller und nicht auf einer echten Grafikkarte geprüft.
- Im Großkampf sind viele Figuren gleichzeitig zu sehen. Auf schwachen Geräten kann das ruckeln, dann hilft eine niedrigere Grafikstufe.
- Nach der ersten Wucht steht höchstens bei zwei Körpern gleichzeitig die genaue Physik bereit, alle anderen fliegen mit dem einfacheren Modell.
