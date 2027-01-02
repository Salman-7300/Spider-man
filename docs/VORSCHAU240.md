# City Swing 2.40.0 – Vorschau auf Basis von 2.34.0

Das ZIP enthält die Änderungen für eine Arbeitskopie von 2.34.0. Der Ordner vendor muss neben index.html liegen. Zum Ansehen über HTTP ausliefern. Die Spielstände der Live-Version bleiben auf deren Domain.

## Gestaltung und Physik

- **2.35** erweitert die sieben Gegner und vier Bosse um separate Visier-, Kragen-, Schulter- und Unterarmformen. Die Rollen behalten ihre Skelette. Die sieben Gegner liegen nach erneuter Vereinfachung bei je 14.700 Dreiecken.
- **2.36** modelliert bei acht Zivilisten Gesichtspartien und Haarvolumen nach. Der Shader koppelt lächelnde Mundwinkel mit Wangen und Lidern. Aus kurzer Distanz sieht man auch Glanz und feine Hautdetails. Die Fernmodelle bleiben unverändert.
- **2.37** lädt Rapier lokal. Geworfene Gegner nutzen einen Kapselkörper und bis zu vier Nachbarn zur Impulsübertragung. Die vorhandene Spielwelt löst Wandkontakte und Schäden auf. Die Gliedmaßen bleiben animiert.
- **2.38** prüft die Straßenhöhe unter allen vier Rädern, neigt das Fahrzeug am Bordstein und korrigiert seitliches Rutschen bei Vorwärtsfahrt. Karosserieblech faltet sich quer zum Einschlag.
- **2.39** kombiniert den bestehenden Fassadenausschnitt mit rotierenden Trümmerkörpern und lokalen Kontaktflächen. Nach 2,6 Sekunden verschwinden die bewegten Teile. Der gespeicherte Durchbruch und sein Geröll bleiben. Die Simulation betrifft lokale Schäden, keine Gebäudestatik.
- **2.40** verändert Himmelslicht und indirekte Bodenfarbe bei Wolken und tiefem Sonnenstand. Auf Niedrig sind höchstens 18 bewegliche Trümmer aktiv, sonst 48. Die Standardphysik bleibt bei Ladefehlern aktiv.

## Modelle regenerieren

Aus dem Vorschauverzeichnis mit Python, NumPy, Pillow, SciPy und Node ausführen. Die Quelldaten müssen aus einer separaten, unveränderten 2.34-Arbeitskopie stammen.

    python tools/atelier235.py ../base240
    node tools/etat235.cjs

## Prüfung

    node --test tools/test-*.cjs
    mkdir -p ../bilder
    node tools/pruef/stadt240.cjs ../bilder/
    node tools/pruef/modell226.cjs ../bilder -

Für die Spielproben werden die Testabhängigkeiten und Chromium benötigt. Die Vergleiche zeigen ausgewählte Kamerawinkel und Schadensstufen auf Niedrig. Sie sind keine FPS-Messung.

## Fremdsoftware

Rapier 3D von Dimforge aus @dimforge/rapier3d-compat 0.17.3. Das ES-Modul liegt unverändert in vendor/rapier-0.17.3.js, die Apache-2.0-Lizenz in vendor/LICENSE-Rapier.txt. Quelle https://github.com/dimforge/rapier.js

SHA-256 des Moduls e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759
