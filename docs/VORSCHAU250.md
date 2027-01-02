# City Swing 2.50 · Teststand

Das Änderungspaket auf eine lokale Kopie von City Swing 2.44.0 (GitHub f2702563) entpacken. Es enthält nur die geänderten Dateien. Mit HTTP-Server starten, etwa python -m http.server 8080. Beim Testen ein eigenes Browserprofil verwenden, da die Stadt Schäden lokal speichert.

## Änderungen

- 2.45 ergänzt die Gesichtsflächen der acht bestehenden Zivilistenmodelle, erhält UV-Grenzen, Hautgewichte und vier Mimikformen. Neue Profile für Kiefer, Kinn, Wangen und Nase. Kleine zusätzliche Irisdetails in der Nähe. Kein Austausch des gesamten Kopfes. Die Modelle lassen sich mit python tools/portrait245.py ../base250 aus der unveränderten 2.44 erzeugen.
- 2.46 nutzt zehn gedämpfte Gelenkmotoren beim nicht tödlichen Niederschlag. Das System reagiert auf die Bodenlage und blendet in den vorhandenen Aufstehclip über. Es balanciert keine frei stehenden Figuren. Maximal zwei detaillierte Stürze gleichzeitig.
- 2.47 ergänzt die lokalen Kollisionsflächen für sichtbare Fahrzeuge um drei Abschnitte je Wagen. Das ist eine Annäherung an die Karosserie. Keine wechselseitige Impulsübertragung zwischen Auto und Körper. Wände kommen aus der vorhandenen Kollisionswelt.
- 2.48 ergänzt zwei Stützen in Stufe drei. Ein weiterer Treffer an demselben Gebäude über zehn Metern Höhe öffnet bis zu 16,2 m der Fassade, lässt Platten fallen und aktualisiert die Kollisionsflächen. Die äußeren Schutthaufen haben vereinfachte Kollisionen. Es handelt sich um einen lokalen Teileinsturz mit vorgegebenen Bewegungsbahnen, keine statische Simulation des gesamten Gebäudes.
- 2.49 vergrößert den Fluchtbereich auf 24 Meter und ruft bei freier Kapazität Polizei sowie für bereits Verletzte den Rettungsdienst. Beim erneuten Laden bleibt der Schaden erhalten, der Alarm wird nicht erneut ausgelöst.
- 2.50 setzt entfernte Gesichtsposen zurück, bündelt Trümmer in einem InstancedMesh und reduziert ihre Zahl bei niedriger Grafik oder Touch von 24 auf 12. Pro Figur gelten weiterhin die Tests für maximal 17.000 Dreiecke und 1,8 MB.

## Prüfablauf

Im jeweiligen Spielverzeichnis mit installierten Testabhängigkeiten und Chromium ausführen. Für die Referenz den Pfad zum Prüfskript im Vorschauverzeichnis verwenden. Die Skripte laden das Spiel aus dem aktuellen Arbeitsverzeichnis.

    node --test tools/test-*.cjs
    node tools/pruef/vergleich244.cjs ../bilder faces
    node tools/pruef/vergleich250.cjs ../bilder
    node tools/pruef/vergleich244.cjs ../bilder bench

Die Aufnahmen zeigen gesteuerte Spielszenen. Der Test setzt den Impuls des Schlägers und vier Gebäudetreffer direkt. Er prüft die Öffnung mit einem Strahl in acht Metern Höhe. Die FPS-Messung mit acht Zivilisten erfolgt separat in Chromium mit SwiftShader auf niedriger Grafik, Schatten aus, 512 × 320, Seed 4711. Pro Durchlauf sechs Vorlaufbilder und 30 gemessene Bilder inklusive synchronem Pixelauslesen. Zwei Durchläufe pro Start. Die absolute Geschwindigkeit ist nicht auf Desktop-GPUs oder Handys übertragbar.

| Version | Durchlauf | FPS | 95. Perzentil Bildzeit in ms | Draw Calls | Dreiecke |
|---|---|---|---|---|---|
| 2.44 | 1 | 1,939 | 611,7 | 498,1 | 1.041.080 |
| 2.50 | 1 | 1,888 | 598,3 | 498,1 | 1.074.583 |
| 2.44 | 2 | 2,456 | 440,0 | 449,6 | 931.931 |
| 2.50 | 2 | 2,465 | 466,4 | 449,6 | 950.322 |

Gesamtrate aus jeweils 60 Bildern geteilt durch die summierte Messzeit ergibt 2,167 gegenüber 2,138 FPS. Bei der kurzen Messdauer lässt sich kein belastbarer Vorteil ableiten. Der erste und zweite Durchlauf derselben Version unterscheiden sich stärker als die Builds. Keine FPS-Aussage zu Stürzen, Zerstörung oder mobilen GPUs.
