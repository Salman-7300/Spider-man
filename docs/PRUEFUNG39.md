# City Swing 3.9 · Demolition City

Fasst die geplanten Stufen 3.7 (Autos), 3.8 (Gebäudeschaden, Innenräume) und 3.9 (Einstürze, Rauch) zusammen. Grundlage: 3.6 (Commit 7c1c8fd). Speicherstände bleiben gültig, der Bauschaden-Speicher bekommt eine zusätzliche Liste `loecher` für Löcher weiter oben am Haus.

## Was sich ändert

### Autos (`schrott39.js`, dazu `wagen.js`, `auto.js`, `fahrwerk36.js`, `fahrphysik36.js`)

- Knautschzone: Vorder- oder Hinterwagen schiebt sich zusammen (vorn höchstens 62 cm, hinten 50 cm, Bus und Lkw 34 cm), die Haube wölbt sich.
- Stoßstangen, Motorhaube, eine Tür und Räder brechen ab und bleiben liegen. Dahinter sind Querträger, Kühler und Motorraum zu sehen.
- Fehlt ein Rad, sackt die Ecke durch, der Wagen bremst und zieht zu dieser Seite, die Bremsscheibe schlägt Funken. Das Rad rollt davon.
- Explosionen, Raketen, Fels, Beben, Donner, Windhose und Sprengpfeile werfen Wagen nach Gewicht um. Ein Bus fliegt deutlich weniger weit als ein Pkw.
- Nach einer Explosion ist der Wagen ausgebrannt. Nachbarwagen werden weggedrückt.
- Unterboden mit Auspuff, Achsen und Tank, sichtbar beim Kippen.
- Wagen beschädigen Häuser nach Gewicht und Tempo.

### Gebäudeschaden (`gewalt39.js`, `dynamik224.js`)

- 16 Schadensarten statt einer, in jeder Höhe. Je Wandfeld läuft ein Konto: Fäuste brauchen je nach Baustoff rund acht Treffer, ein geworfener Fels einen.
- Risse, abgeplatzter Putz (Ziegel oder Beton mit Bewehrung), Ruß und Einschusslöcher liegen auf der echten Fassade, zusammen ein Zeichenaufruf.
- Fensterscheiben springen als Ganzes heraus, der Rahmen bleibt. Häuser ohne eigene Fensterdaten werden über ihr Fassadenbild erkannt.
- Blitz und Donner schalten den Strom im Haus für eine Minute ab.
- Brände nach Raketen, dem großen Strahl und Einstürzen: höchstens drei zugleich, sie brennen aus.
- KOBALTs Raketen fliegen ohne Gegner dorthin, wohin er schaut.

### Räume (`bruch39.js`)

22 Raumarten nach Nutzung des Hauses: Wohnung (5), Büro (6), Hotel (3), Amt und Schule (2 eigene), Lobby, Rezeption, Laden, Kleidung, Buchladen, Café, Werkstatt. Vorher entschied die Hausnummer.

### Einstürze und Rauch (`bruch39.js`, `rauch39.js`)

- Ankündigung mit Knirschen und rieselndem Putz, dann sackt der obere Teil als Block nach und wird an der Bruchstelle zermahlen. Er neigt sich zur beschädigten Seite.
- Staubwelle, die den Straßen folgt und an Hauswänden entlanggleitet. Danach Rauchsäule, bis zu drei Brände, Schuttberg nach Hausgröße, einzelne Mauerecken.
- 585 von 591 Häusern im Prüfstadtplan können einstürzen, in 3.6 waren es 483 von 595. Ausgenommen sind fünf flache Bauten bis 10 m und ein Haus über einer Station.

## Rechenzeit

Server ohne Grafikkarte, nur Spiellogik, Bedingungen wie im echten Spiel (Kachelung und Sichtprüfung an). Die Zahlen vergleichen Versionen und sagen nichts über Bilder pro Sekunde auf einem Spielgerät.

| | 3.6 | 3.9 |
|---|---|---|
| Stehen in der Stadt, Mittel | 10,6 ms | 9,9 bis 10,8 ms |
| Treffer am Erdgeschoss, Stufe 1 bis 4 | 14 bis 18 ms | 6 bis 39 ms, meist 8 bis 16 ms |
| Beginn des Einsturzes, 42 m | 50 ms in einem Bild | auf 10 Bilder verteilt |
| Einsturz, 600 Bilder, Mittel | 13,3 ms | 13,7 ms |
| Zeichenaufrufe danach | 627 | 646 |

Der Staub ist ein Zeichenaufruf mit höchstens 620 Schwaden (200 auf „Niedrig“ und am Handy). Überdeckt er zu viel Bildfläche, werden Schwaden weggelassen und die übrigen dichter. Wie viel das auf echter Hardware kostet, ist noch nicht gemessen.

## Geprüft

- `node --test tools/test-*.cjs`: 730 bestanden, davon 21 neu in `test-zerstoerung39.cjs`. Fünf ältere Prüfungen sind an den neuen Einsturz und die neuen Möbel angepasst.
- Echter Spielstart ohne Fehlermeldung, Grafik niedrig/mittel/hoch, Bewegungstour aller fünf Helden, U-Bahn, Gebäudeschaden über ein Neuladen hinweg.
- Alle fünf Helden mit ihren echten Kräften gegen Häuser.
- 46 Wagen aller Arten hart angefasst (151 Würfe, 78 Räder ab, 24 Explosionen): keine ungültigen Zahlen, keine Fehlermeldung.
- Dauerlauf im Verkehr mit anschließender Ruhe: kein Wagen bleibt schief oder neben der Spur.
- Autorennen Stufe 1 ohne Verkehr: 28,6 s, Gold wie in 3.6.

## Behobener Fehler aus 3.6

Wurde an einem verbeulten Wagen eine Tür ausgeschnitten, passte die gemerkte Ruheform nicht mehr zu den Ecken. Die nächste Beule konnte ungültige Zahlen erzeugen, der Wagen verschwand dann teilweise.

## Offen

- Nicht auf einem echten Handy, nicht mit einem echten Controller und nicht auf einer echten Grafikkarte geprüft.
- Trümmerbrocken auf der Straße sind Zierde, Autos fahren hindurch. Der Schuttberg selbst ist fest.
- Gegner und Passanten werden vom Schuttberg nicht verschüttet, sie fliehen nur.
- Füße rutschen bei Ausfallschritten weiterhin leicht. Gehört zum Kampfumbau 3.10.
