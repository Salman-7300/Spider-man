# City Swing 3.13 · Wiederaufbau

Grundlage: 3.12 (Commit 3cdcf1a). Speicherstände bleiben gültig.

## Häuser (`dynamik224.js`, `bauhof313.js`, `laden313.js`)

- Die bunten Wände zum Durchlaufen waren Zimmerwände. Nahe einer Hausecke standen sie vor der Fassade, und sie hatten keine Kollision. Jetzt liegen sie im Haus und halten auf. 116 Läufe durch Ruinen, keiner ging durch eine Wand.
- Hausecken brechen, wenn beide Seiten daneben offen sind oder die Ecke selbst oft getroffen wird.
- Ein Haus fällt, wenn rundum zu wenig trägt. Bis 3.12 musste man immer dieselbe Stelle treffen. Davor bebt es kurz, mit Warnung.
- Wiederaufbau: Ist es am Haus 75 bis 170 Sekunden ruhig (je nach Schaden), kommen Bauzaun und Gerüst, danach steht das Haus wieder wie vorher. Das gilt auch für eingestürzte Türme.
- Hinter einer Ladenscheibe bleibt es nach dem Aufbrechen derselbe Laden mit denselben Möbeln.

## Einsatz (`einsatz313.js`)

- Rettungsdienst mit Trage, Feuerwehr mit eigenem Ablauf, Abschleppwagen mit Rampe und Seilwinde.

## Helden und Kampf

- SALTO, Verwandlung: Die sechs Arme fehlten, weil die Vereinfachung für die Ferne das Netz der Arme auf 36 von 15.840 Punkten zusammenzog. Der Fehler steckt seit 1.28 im Spiel. Neue Haltung ohne gekreuzte Arme, Kamera näher.
- SALTO, Netzkarussell: neu als Hammerwurf. Er fasst die Netze, dreht sich mit Gewicht, wird schneller und lässt los.
- SEHNE, Hundert Pfeile: Pfeile stecken an Armen, Beinen und Rumpf und bewegen sich mit. Der Rest steckt im Boden. Kamera tiefer.
- Kräftemessen: Hände von Held und Boss greifen an gemeinsamen Punkten. Leiste in den Farben beider Seiten, mit Namen und Taste.
- Weggeschleuderte Gegner fliegen jetzt in die richtige Richtung.

## ORKAN und SEHNE im Großkampf

Gemessen mit einem einfachen Testspieler, 4 bis 6 Kämpfe je Held, also nur ein grober Hinweis:

- Zeit bis zum Sieg: BASALT 44 bis 62 s, ORKAN 40 bis 69 s, SEHNE 52 bis 62 s, KOBALT 65 bis 94 s, SALTO 57 bis 87 s. ORKAN und SEHNE sind also nicht allein vorn.
- Sie wurden aber kaum getroffen (SEHNE rund 5, ORKAN 17 Schaden, SALTO 45, KOBALT 50). Gegner ließen sich aus der Ferne endlos unterbrechen.
- Geändert: Fernangriffe unterbrechen einen Gegner einmal, danach drückt er rund zwei Sekunden durch. Der Schaden der Helden ist gleich geblieben.
- Die letzten drei Werfer kommen jetzt näher. Vorher blieb mancher Kampf hängen. Danach 10 von 10 Testkämpfen gewonnen.

## Beim Prüfen gefunden und behoben

- Ein seltener Abbruch der Physik konnte den Kampf anhalten. Er wird abgefangen, und die Physik startet neu.
- Der Abschleppwagen gab auf, wenn sich nebenan Autos stauten.
- Zimmer verschwanden eine Sekunde vor dem Einsturz.
- Treffer an Läden kosteten zwischenzeitlich doppelt so viel Rechenzeit. Das Zerschneiden ist jetzt schneller, das Ergebnis ist in 160 Vergleichen bitgleich.

## Rechenzeit

Server ohne Grafikkarte, Zeichnen in Software. Die Zahlen vergleichen nur die Versionen und sagen nichts über Bilder pro Sekunde auf einem Spielgerät.
Die Geschwindigkeit des Servers schwankt zwischen den Durchläufen.

Spiellogik, je drei Durchläufe:

| | 3.12 | 3.13 |
|---|---|---|
| Stadt ohne Gegner | 12,7 bis 16,6 ms | 12,4 bis 14,5 ms |
| Kampf gegen fünf | 17,9 bis 20,4 ms | 13,7 bis 16,6 ms |
| Erster Treffer, Kalksteinecke mit Laden | 58 bis 104 ms | 99 bis 134 ms |
| Weitere Treffer an drei Hausecken | 8 bis 134 ms | 4 bis 57 ms |

Der erste Treffer auf einen Laden ist teurer, weil dabei der echte Laden gebaut wird. Das passiert einmal je Laden.

Zeichnen, 960 × 540, Zeit je Bild an drei Orten (ein Durchlauf):

| | 3.12 | 3.13 |
|---|---|---|
| Niedrig, Tag | 1395 / 1394 / 1076 ms | 1040 / 1093 / 901 ms |
| Mittel, Tag | 1181 / 1537 / 1210 ms | 1170 / 1174 / 925 ms |
| Hoch, Tag | 1276 / 1586 / 1247 ms | 1117 / 1338 / 1196 ms |
| Hoch, Nacht | 1434 / 1609 / 1227 ms | 1084 / 1285 / 1025 ms |

Zeichenaufrufe und Dreiecke sind an denselben Orten fast gleich. Der Unterschied kommt also vom Server, nicht vom Spiel.

## Tests

- `node --test tools/test-*.cjs`: 821 bestanden, 0 durchgefallen. 36 sind neu.
- Echter Spielstart über 200 Sekunden ohne Fehlermeldung.
- Zufallstest: 13 Runden mit allen fünf Helden, drei Grafikstufen, Bossen, Spezialattacken, Verwandlung, 104 Hausschäden und Wiederaufbau, ohne Fehlermeldung. Zwei weitere Runden hat das Zeitlimit abgeschnitten.
- Speichern, Heilen, Laden: 53 veränderte Netze, danach kein Hausteil anders als vorher.

## Offen

- Nicht geprüft auf Handy und Controller. Auf echter Grafikkarte lief nur eine kleine Probe zu den sechs Armen.
- Der Ausgleich im Großkampf beruht auf einem einfachen Testspieler. Wie es sich anfühlt, zeigt erst das Spielen.
- Abschleppen: In frühen Testläufen brach ein Einsatz ab. Auf dem Endstand liefen zwei von zwei durch, in sehr dichtem Stau kann er weiterhin aufgeben.
- Häuser auf Säulen können weiterhin nur über ihre Säulen einstürzen.
