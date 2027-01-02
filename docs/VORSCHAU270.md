# City Swing 2.61–2.70 · Teststand

Das ZIP enthält Änderungen zur 2.60.0 (GitHub 29640b9). In einer separaten Kopie darüber entpacken und über python -m http.server 8080 starten. Für Versuche ein eigenes Browserprofil nutzen, da Bauschäden im lokalen Spielstand gespeichert werden.

## Figuren

2.61–2.63 verändern bei acht Körpern Schädel, Kiefer, Brauen und Nasen. Die bestehenden UVs, Augen, Halsansätze und 24 Mimikformen bleiben kompatibel. Die Haare wurden aus einer angepassten Kopfhaut und gebogenen Strähnen neu aufgebaut. Bei längeren Strähnen reagieren die Spitzen auf Bewegung. Blickbewegungen, Bartfarbe und Lippenrundung ergänzen die Mimik. Der Mund folgt dem Sprachimpuls, ohne Phonemerkennung. Die Modelle enthalten 13.346 bis 16.647 Dreiecke pro Figur. Keine 16 völlig neuen Köpfe oder 52 unabhängigen Posen. Reproduktion mit Python und NumPy im Projektverzeichnis über python tools/kopf261.py ../base270 aus einer unveränderten Kopie von 2.60.

## Körperphysik

2.64–2.66 verwenden Fußkontakt und Hüftgeschwindigkeit für die Gelenksteuerung im Sturz. Die Stützseite bei der Rückkehr in den Stand berücksichtigt Schulterlage und Handabstand zum Boden. Fünf Impulsprofile gewichten Drehung, Anheben und Rückstoß. Der aktuelle Spielerheld liefert das Profil, weshalb Treffer durch andere Ursachen abweichen können. Zwei aktive Stürze mit je 15 Körpern. Keine autonome Stehbalance, vollständig bidirektionale Fahrzeugkopplung oder dauerhaft aktive Ragdolls.

## Hochhäuser

2.67–2.70 erlauben nach dem Versagen der vier Auflager auch Schäden am Kern ausgewählter Turm-Modelle mit über 28 bis 78 Metern Grundhöhe und maximal 26 × 26 Metern Grundfläche. Aufsätze können höher reichen. Die Heldenbasis ist gegen Totaleinsturz geschützt. Hochhaussegmente kippen versetzt zur getroffenen Seite und fallen mit einer vorgegebenen Kurve. Platten werden kurzzeitig in Rapier simuliert. Nach dem Einsturz verbleiben sichtbare Bruchstücke und vereinfachte Kollisionen. Fassaden und Kern folgen einem Spielmodell ohne echte Baustatik. Auf niedriger Grafik oder bei Touch bis zu sieben statt zwölf Segmente, zwölf statt 24 Platten. Größerer Fluchtradius, Schäden an nahen Fahrzeugen, Staub und längerer Feuerwehreinsatz. Keine Bergung verschütteter Personen.

## Tests

Im jeweiligen Projektverzeichnis mit Playwright, Three.js und Chromium starten. Für die Referenz das neue Turmskript aus der Vorschau mit dem Arbeitsverzeichnis der 2.60 ausführen.

    node --test tools/test-*.cjs
    node tools/pruef/vergleich244.cjs ../bilder faces
    node tools/pruef/vergleich250.cjs ../bilder
    node tools/pruef/turm270.cjs ../bilder
    node tools/pruef/vergleich244.cjs ../bilder bench

Die Videoaufnahmen nutzen die Spiel-Engine mit festen Zeitschritten und geskripteten Eingriffen. Die Porträts und die Sturzsequenz der Referenz stammen aus dem 2.60-Testlauf. Beim Turm werden Treffer direkt an die Gebäudelogik übergeben. Die Sturzprobe setzt Anfangsgeschwindigkeit und Flugzeit. Kein vollständiger Bosskampf oder Kampagnentest.

## Messwerte

667 von 667 automatisierten Tests bestanden. Chromium mit SwiftShader, 512 × 320, niedrige Grafik, Schatten aus, Seed 4711, acht Fußgänger. Sechs Vorlaufbilder und 30 gemessene Bilder pro Durchgang mit synchroner Pixelabfrage. Gleiche Bildanzahl, daher Gesamt-FPS als Gesamtbilder durch Gesamtzeit. Kein GPU- oder Handytest. Keine Messung während des Einsturzes.

| Version | FPS A / B | Gesamt-FPS | P95 A / B in ms |
| --- | --- | --- | --- |
| 2.60 | 1.95 / 2.45 | 2.17 | 573.3 / 504.4 |
| 2.70 | 2.03 / 2.60 | 2.28 | 527.4 / 449.9 |

Die Streuung ist größer als der Versionsunterschied. Beim Turm mit 63,09 m Grundhöhe samt Aufsatz blieb nach zehn Treffern in 2.60 die Stufe 4 bestehen. In 2.70 fiel der Kern beim achten Treffer. Nach dem Einsturz blieben im Zentrum keine Kollisionen über 4 m. Polizei und Feuerwehr wurden angefordert. Ankunft und Rettungsverlauf wurden nicht verifiziert.
