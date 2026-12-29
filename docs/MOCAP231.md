# City Swing 2.31–2.33 und Kobalt 2.34 (Vorschau)

Diese Dateien werden auf den Stand 2.30 im Stammverzeichnis gelegt. Das ZIP enthält nur geänderte Dateien. Vor dem Überschreiben einen separaten Arbeitsbaum verwenden. Zum Spielen sind weder Python noch die BVH-Quelldaten erforderlich.

## 2.31 – Bewegungsdaten

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

MotionBuilder BVH conversion by Bruce Hahne (cgspeed). Die BVH-Dateien aus [dem Datenarchiv](https://github.com/una-dinosauria/cmu-mocap/tree/09a07f54f3bbb58797325f009282d0b2048a2871/data) liegen für die Konvertierung in einem gemeinsamen Eingabeordner. Die Quellen sind 002/02_01.bvh (Gehen), 002/02_03.bvh (Laufen), 002/02_04.bvh (Sprung), 002/02_05.bvh (drei Schläge) und 074/74_03.bvh (Tritt). Die konkreten Zeitfenster stehen im Konverter.

Mit Python, NumPy und SciPy im Spielverzeichnis ausführen.

    python tools/mocap231.py /pfad/zum/eingabeordner
    node --test tools/test-mocap231.cjs

Der Konverter löst die Hierarchie mit 120 Hz auf und glättet die Werte vor der Reduktion auf 30 Hz. Er speichert je Bild 22 Messwerte relativ zum Becken. Die ersten vier sind Schulterdrehung, zwei Neigungen und Beckenhub. Pro Seite folgen Hand, Ellenbogen und Fuß in drei Achsen. Der Browser interpoliert dazwischen kubisch. Die zyklischen Ausschnitte haben angeglichene Enden.

## 2.32 – Bewegung

Die Aufnahme steuert über die Gelenkberechnung Armziele und Ellenbogen. Beim Laufen beeinflusst sie den freien Fuß zwischen zwei Bodenkontakten. Der Standfuß bleibt in der vorhandenen Bodenberechnung. Beim freien Sprung bestimmt die Vertikalgeschwindigkeit die Phase. Flugbahn und Kollisionen bleiben beim Spiel. Die Daten ergänzen vorhandene Posen, inklusive der jeweils heldenspezifischen Armhaltung.

## 2.33 – Nahkampf

Im bodengebundenen Nahkampf werden die Schlagbahnen gespiegelt und nach der Kombo gewählt. Die halbe Aufnahme trifft auf das vorhandene Trefferfenster. Dort hat das konkrete Ziel Vorrang. Beim Tritt beeinflusst die Aufnahme die Ausholbewegung. Schaden, freie Luftkombos und Spezialfilmsequenzen bleiben beim alten System.

## 2.34 – Falke

Das Skript tools/kobalt234.py erzeugt Kobalts Standardrüstung ausgehend von den GLB-Dateien der Version 2.30 und überschreibt beide Varianten. Nur in einer Arbeitskopie verwenden. Skelett, Normaltextur und Ladeformat bleiben erhalten. Die alternative Rüstung Bollwerk wurde nicht geändert.

## Reproduktion

Mit den Browser-Abhängigkeiten des Projekts im jeweiligen Spielverzeichnis dasselbe Vergleichsskript aus dieser Vorschau ausführen, für die Referenz mit absolutem Skriptpfad. Die Messung läuft ohne Bildexport. Sie enthält eine synchrone Pixelabfrage pro Bild und ist kein Maß für die FPS auf einer echten Grafikkarte.

    node tools/pruef/vergleich234.cjs ../bilder --bench
    node tools/pruef/vergleich234.cjs ../bilder
    node tools/pruef/vergleich234.cjs ../bilder --ufer

Der Test verwendet eine kontrollierte Kobalt-Kamerafahrt und die Grafikstufe Niedrig. Die Filme zeigen alle drei Simulationsschritte bei 60 Hz ein Bild und werden zur Prüfung mit zehn Quellbildern pro Sekunde abgespielt.

## Messwerte auf Niedrig

Chromium mit Software-Rendering bei 512 × 320 ohne Schatten. Zwei Starts je Version in der Reihenfolge 2.30, Vorschau, Vorschau, 2.30. Pro Start zwei Durchläufe zu je 6 Vorlaufbildern und 30 Messbildern. Die Werte für die 95. Perzentile beziehen sich auf die Bildzeit.

| Stand | Start | Durchlauf | FPS | Median ms | P95 ms | Simulation ms Ø | Dreiecke Ø |
|---|---|---|---|---|---|---|---|
| 2.30 | 1 | 1 | 1.958 | 398.0 | 1135.2 | 10.67 | 1151314 |
| 2.30 | 1 | 2 | 2.557 | 390.7 | 441.6 | 8.92 | 1073731 |
| 2.30 | 2 | 1 | 1.538 | 513.5 | 865.6 | 12.13 | 1151314 |
| 2.30 | 2 | 2 | 2.580 | 367.3 | 577.9 | 9.54 | 1073731 |
| Vorschau | 1 | 1 | 1.663 | 476.2 | 904.8 | 11.71 | 1129806 |
| Vorschau | 1 | 2 | 2.354 | 401.4 | 582.1 | 11.29 | 1052223 |
| Vorschau | 2 | 1 | 1.722 | 446.4 | 892.1 | 11.45 | 1129806 |
| Vorschau | 2 | 2 | 2.533 | 388.9 | 425.6 | 8.83 | 1052223 |
