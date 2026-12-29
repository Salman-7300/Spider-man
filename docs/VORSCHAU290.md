# City Swing 2.81–2.90 · Testfassung

Das ZIP enthält ausschließlich die Änderungen gegenüber 2.80.0 (lokal 37062ed). Für eine lokale Vorschau in eine separate Kopie von 2.80.0 entpacken und im Projektverzeichnis mit `python -m http.server 8080` starten. Ein eigenes Browserprofil hält Spielstände getrennt.

## Gesichter · 2.81–2.83

Die acht Zivilisten verwenden wieder die ursprünglichen MakeHuman-Konturen als Grundlage. Das Skript tools/kopf281.py kombiniert sie mit den 52 abgeschwächten Mimikformen pro Kopf aus 2.80. Es braucht als erstes Argument das 2.80-Verzeichnis und als zweites das Verzeichnis mit den ursprünglichen 2.11-Modellen. Es schreibt ins aktuelle Projekt. Die Laufzeit verformt Wangen, Nase und Kiefer behutsamer. Augen, Schatten und Haaransatz wurden angepasst. Die Haut verwendet weiter die vorhandenen Texturen. Die Nahaufnahmen zeigen acht ausgewählte Varianten mit gezielt angesteuerter Mimik.

## Treffer · 2.84–2.86

Kobalts Q-Strahl erreicht die Fassade bei freier Schusslinie. Bei einem neuen Treffer wird das Material an der Oberfläche geprüft. Falls es unbekannt ist, schätzt das Spiel Glas oder Beton anhand der Geschosshöhe. Fünf Materialtests prüfen unterschiedliche Widerstände. Am City Diner traf der Strahl zweimal Glas. Die kleinen Öffnungen schneiden die sichtbare Oberfläche auf, ändern aber die Laufkollision nicht. Maximal 72 aktive Trefferstellen, ohne Speicherung im Spielstand.

## Brüche und Einsturz · 2.87–2.89

Basalts drei Bodenwellen folgen im selben Durchgang auf den Laser. Große Öffnungen haben schräge Bruchkanten und eine in Streifen angenäherte Kollision. Der Turmtest trifft das Tragwerk direkt. Die achte Belastung löst den Einsturz aus. Teile der Etagen kippen getrennt. Am Ende gab es im geprüften Zentrum keine hohe Restkollision. Polizei und Feuerwehr wurden ausgelöst. Die vier vereinfachten Auflager sind ein Spielmodell. Die Rettung wurde hier nicht bis zum Abschluss verfolgt.

## Prüfung · 2.90

673 von 673 Tests erfolgreich. Browseraufnahmen mit festem Zufallsstartwert 4711, Chromium und SwiftShader bei 512 × 320, niedriger Qualität ohne Schatten. Vier stumme H.264-Videos mit synchronen Spielschritten. Die Zeitlupe erleichtert den Vergleich, die Wiedergabegeschwindigkeit sagt nichts über die Hardwareleistung aus.

Für die Messungen im jeweiligen Spielverzeichnis die Skripte aus 2.90 aufrufen, jeweils mit Ausgabeverzeichnis und dem Argument bench. Bei tools/pruef/vergleich244.cjs gehen acht Figuren in zwei Durchläufen mit jeweils 30 Messbildern nach sechs Aufwärmbildern. Die FPS ergeben sich aus der gesamten Zeit der 60 Messbilder. Bei tools/pruef/film290.cjs werden je 18 Stichproben für die Angriffe und 29 für den Turm erhoben. Pro Stichprobe sind vier bzw. sechs Simulationsschritte und synchrones Auslesen eines Pixels enthalten. Weitere Schritte zwischen den Stichproben zählen nicht mit. Vergleiche innerhalb einer Zeile, keine Hochrechnung auf eine Grafikkarte oder ein Smartphone.

| Szene | FPS 2.80 | FPS 2.90 | Längste Stichprobe 2.80 / 2.90 in ms |
|---|---:|---:|---:|
| Acht Zivilisten | 2,18 | 2,08 | nicht erfasst |
| Kobalt | 2,09 | 1,98 | 2431,7 / 2541,3 |
| Basalt | 1,85 | 2,09 | 1737,6 / 1070,5 |
| Hochhaus | 2,16 | 2,32 | 2243,2 / 1239,5 |

Zivilisten einzeln in FPS mit 95. Perzentil der Bildzeit in Klammern. 2.80 erreichte 1,93 (647 ms) und 2,52 (505 ms). 2.90 erreichte 1,90 (719 ms) und 2,31 (567 ms). Die Actionszenen liefen je einmal pro Version. Die Schwankungen und die kurzen Reihen erlauben keine belastbare Aussage über einen allgemeinen Geschwindigkeitsgewinn. WebGL meldete in den Stichproben keinen Fehler.
