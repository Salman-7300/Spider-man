# City Swing 2.51–2.60 · Vorschau

Änderungspaket auf eine lokale Kopie von 2.50.0 (GitHub cdb8186) entpacken, mit python -m http.server 8080 starten. Separates Browserprofil verwenden, da Schäden lokal gespeichert werden.

## Umfang und Grenzen

- 2.51–2.53 · Acht Gesichtsprofile mit neuem Gesichtsgitter, Hautdetails und Iriszeichnung. 24 statt vier Mimikformen pro Modell, gekoppelt an Blick, Emotion und Sprache. Halsanschluss, Haare und Skelett bleiben erhalten. Keine phonemgenaue Lippensynchronisation. Mit python tools/kopf251.py ../base260 aus einer separaten Kopie von 2.50 neu erzeugen.
- 2.54–2.55 · Bis zu zwei detaillierte Stürze gleichzeitig in einer Rapier-Welt. Die Aufstehbewegung berücksichtigt die Körperlage und verwendet weiterhin den bisherigen Clip. Keine selbstständige Balance im Stehen oder vollständige Impulsübertragung auf Fahrzeuge.
- 2.56–2.57 · Vier Auflager, lokale Treffer, Teileinsturz und Totaleinsturz bei über 10 bis 28 m hohen Häusern bis 22 × 22 m Grundfläche. Die Fassade wird in animierte Abschnitte zerlegt. Einzelne Platten simuliert Rapier zeitweise, die Ruine behält vereinfachte Kollisionen. Keine statische Berechnung einzelner Geschosse.
- 2.58 · Feuerwehr bei freien Kapazitäten, Flucht und Polizeieinsatz. Keine Bergung verschütteter Figuren.
- 2.59 · Abriss kündigt seinen unterbrechbaren dritten Schlag mit Warnkreis an. Unterbrechung im automatisierten Test geprüft. Kein vollständiger Kampagnendurchlauf.
- 2.60 · Vier statt sieben Fassadensegmente und zwölf statt 24 Platten auf niedriger Stufe oder bei Touch. Maximal zwei gleichzeitige Einstürze mit detaillierter Plattenphysik.

## Reproduktion

node --test tools/test-*.cjs

Mit Playwright und Chromium im Projektverzeichnis jeweils auf 2.50 und der Vorschau starten. Für den älteren Stand das Prüfskript einsturz260.cjs aus diesem Paket übernehmen.

    node tools/pruef/vergleich244.cjs ../bilder faces
    node tools/pruef/vergleich250.cjs ../bilder
    node tools/pruef/einsturz260.cjs ../bilder
    node tools/pruef/vergleich244.cjs ../bilder bench

Chromium mit SwiftShader, 512 × 320, niedrig ohne Schatten, Seed 4711, acht Fußgänger. Zwei Durchgänge je Version mit je sechs Vorlaufbildern und 30 gemessenen Bildern inklusive synchroner Pixelabfrage. Messung vor der letzten Dachkorrektur, ohne Einsturz.

| Stand | FPS A / B | FPS über 60 Bilder | P95 Bildzeit A / B |
| --- | --- | --- | --- |
| 2.50 | 1,78 / 2,60 | 2,12 | 604 / 444 ms |
| 2.60 | 1,91 / 2,49 | 2,16 | 560 / 509 ms |

Kein belastbarer Geschwindigkeitsgewinn. Keine Geräteprognose. Die Videos zeigen simulierte Zeit in Zeitlupe.
