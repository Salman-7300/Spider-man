# City Swing 3.5.1 · Feinschliff

Reine Reparaturversion auf Grundlage von 3.5.0 (Commit 2e972f9). Keine neuen Spielfunktionen, keine Änderung an Speicherständen.

## Was sich ändert

- **Einsturz:** Während zwei Häuser einstürzten, brach ein drittes mit `phys?.schritt is not a function` ab und blieb beschädigt stehen. Jetzt fällt es über den festen Ablauf ohne Rapier. Die Grenze von zwei Einstürzen mit Rapier bleibt.
- **Zerschneiden:** `schneide` sortiert Dreiecke, die weit vom Schnitt liegen, an einer lokalen Kiste aus und kopiert die Punkte ohne Zwischenfunktionen. Das Ergebnis ist bei achsparallelen Häusern gleich, bei gedrehten entfallen überflüssige Teilungen.
- **Bewegungen der Helden:** `fluss.js` glättet jetzt auch den Helden, am Boden und in der Luft. An Seil und Wand liest es nur mit, in Filmen setzt es aus. Bis zum Kontakt eines Schlags holt der Arm schnell auf. SEHNE und BASALT legen eigene Haltungen darüber und haben dafür ein zweites Gedächtnis. In `bogen.js` folgen die Arme der Schützin zügig, statt umzuklappen, bevor Bogen und Pfeil angelegt werden.
- **Mitwirkende:** Neue Tafel im Menü mit den Quellen, deren Lizenz eine Nennung verlangt.
- **Kleines:** Schilder an Startplätzen liegen in der Nähe nicht mehr über Figuren. Das Menü passt auf Handys im Querformat ohne Rollen. Leerzeichen bei der Schwierigkeit.

## Messwerte

Software-Rendering auf einem Server ohne Grafikkarte, fester Startwert. Die Zahlen vergleichen die Versionen miteinander und sagen nichts über Bilder pro Sekunde auf einem Spielgerät.

| 15 s Nahkampf gegen drei Gegner | 3.5.0 | 3.5.1 |
|---|---|---|
| SALTO, Gelenksprünge über 34 Grad je Bild | 76 | 0 |
| KOBALT | 61 | 0 |
| ORKAN | 64 | 2 |
| SEHNE | 177 | 2 |
| BASALT | 47 | 0 |

Abstand von Faust oder Fuß zum Gegner im Moment des Treffers, vorher und nachher: SALTO 0,18 / 0,18 m, KOBALT 0,22 / 0,26 m, ORKAN 0,32 / 0,33 m, SEHNE 0,84 / 0,73 m, BASALT 0,23 / 0,24 m.

Gebäudetreffer mit eingeschalteter Kachelung: vorher 6 bis 111 ms, nachher 4 bis 30 ms. Vollständiger Einsturz: vorher 25 bis 145 ms, nachher 18 bis 58 ms.

Auf echter Hardware (24 Rechenkerne, Chromium) wurde nur das Zerschneiden einer nachgebauten Stadtkachel mit 5.900 Dreiecken gemessen: vorher 31 ms, nachher 2 ms.

## Geprüft

- `node --test tools/test-*.cjs`: 690 bestanden, davon 7 neu in `test-reparatur351.cjs`. Drei davon schlagen mit 3.5.0 fehl.
- Echter Spielstart, Grafik niedrig/mittel/hoch, alle fünf Helden mit Laufen, Springen, Schwingen, Ausweichen und Schlagen, Heldenwechsel, Intro bis zum Ende, Fahrwerte von fünf Fahrzeugklassen (unverändert), Autobrand mit Feuerwehr, Gebäudeschaden über ein Neuladen hinweg.
- Speicher: Acht Einstürze hinterlassen rund 15 MB mehr als dieselbe Strecke ohne Zerstörung. Kein Leck.

## Offen

- Nicht auf einem echten Handy und nicht mit einem echten Controller geprüft.
- Beim Ausfallschritt rutscht der Standfuß weiter mit der Figur.
- Der Löschwagen bleibt nach dem Löschen rund zehn Sekunden stehen. Das gehört zu 3.8.
