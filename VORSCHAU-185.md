# City Swing 1.85.0 · Unter Strom

Lokale Testfassung für den Vergleich mit 1.81.0, Git-Stand 33476ae. Dieses Paket bündelt 1.82 bis 1.85. Es enthält die geänderten Dateien und braucht eine vollständige Kopie von 1.81.0. Das Entpacken löst keine Veröffentlichung aus.

## So startest du die Vorschau

1. Verwende eine separate Kopie des Projekts auf dem angegebenen Stand. Der öffentliche Spielstand und die Originaldateien bleiben dadurch erhalten.
2. Entpacke die ZIP-Datei in die Kopie. Die neue index.html liegt neben game.js. Übernimm auch den Unterordner assets/ton.
3. Starte im Projektordner mit Python 3 einen lokalen Webserver. Auf Windows kannst du python durch py ersetzen.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Öffne [die lokale Vorschau](http://127.0.0.1:8080/index.html?v=1850). Im Menü steht 1.85.0. Ein eigener Server ist wichtig, weil der Browser Aufnahmen und Modelle nachlädt. Die unveränderten Internet-Abhängigkeiten des Grundspiels bleiben gleich.

## Vier Schritte zum Vergleich

| Stand | Was du ausprobieren kannst | Weshalb die Änderung sichtbar oder hörbar wird |
|---|---|---|
| 1.82 · Stimmen | Vergleiche den ersten Anruf mit dem Wiedersehen am Gleis. | Alle 15 Introzeilen wurden mit den sechs freigegebenen synthetischen Rollenstimmen neu eingesprochen und geschnitten. Hinzu kommen fünf kurze Spielzeilen je Held. Die 302 älteren Spielzeilen bleiben erhalten. |
| 1.83 · Mimik | Achte auf Miras Blick unter der Kappe, ihre Lippen und die Reaktion auf Salto. | Drei Lautspuren und die Lautstärke der Aufnahme steuern Kiefer und Lippen. Licht, Kameradistanz und Mütze legen ihre Augen frei. Zivilisten und Gegner erhalten feinere Blick- und Lidbewegungen. |
| 1.84 · Bewegung | Beobachte die Hand am Bremshebel, Sehne beim Auslösen und Saltos Netzwechsel. Schwing mit gehaltener Netztaste auf eine Fassade zu. | Eigene Fingerstellungen und an die sichtbaren Kontaktpunkte gebundene Griffe stabilisieren die Hände. Beim Abbremsen folgen Schultern und Unterarme leicht zeitversetzt. Beim Wandkontakt bekommt der automatische Lauf Zeit für den Abdruck. |
| 1.85 · Helden | Wechsle zwischen allen fünf Helden. Vergleiche Kobalts Abschuss, Orkans Sturm und Basalts Erdbeben. | Jede Rolle bekommt eigene Armschützer und Materialdetails am vorhandenen Charaktermodell. Kobalts Werfer fahren nach dem Öffnen aus, Orkan zieht die Ladung zwischen den Händen zusammen, Basalt federt bei der Landung auf den Träger ein. Die vorhandenen fünf Grundmodelle und Spielregeln bleiben die Basis. |

Die Zeitlupen verwenden denselben Spielfeldstart und dieselben Kameravorgaben für die jeweilige Aktion. Im Intro sind die Nahaufnahmen, das Licht und der Bildausschnitt Teil der Überarbeitung. Die Aufnahmen zeigen ausgewählte Szenen. Im Mira-Video sind die Stimmen einzeln synchron angelegt. Der Stimmvergleich verwendet Standbilder, damit man jede Rolle samt Text zuordnen kann.

## Prüfungen

- 573 von 573 automatisierten Node-Tests bestanden. Dazu gehören die Zuordnung aller neuen Zeilen, die drei Lautspuren, getrennte Fingerhaltungen, die fünf Armschützer und der Griff am bewegten Bremshebel.
- Chromium hat alle 40 neuen Audioclips dekodiert. Der vollständige Vorspann lief in 2.136 Simulationsschritten über 71,2 Sekunden bis zur Rückkehr. Alle 15 Sätze wurden ausgelöst. Die Stichproben umfassten 5.712 sichtbare Figurenposen. In 114 Messungen am Hebel lag die Abweichung des Griffpunkts unter 2 mm. Gemessen wurden Knochen und Griffpunkte. Einzelne Fingerflächen können sich noch berühren.
- Fünf Schwungfolgen mit unterschiedlichen Pausen, vier automatischen Dreharten und 46 Messzeitpunkten mit beiden Händen am Netz. Im zusätzlichen Fassadentest blieb der Wandlauf 31 Schritte zu je einer Sechzigstelsekunde aktiv. Danach folgten Absprung und nächstes Netz.
- Der historische Schwungtest prüft jetzt die sichtbare Dachkante getrennt vom Drehpunkt. Er unterscheidet den geplanten automatischen Absprung von unbeabsichtigtem Seilverlust. Die ursprüngliche Strecke liegt auf der aktualisierten Karte mitten auf der Straße. Ein zusätzlicher Test fährt deshalb gezielt auf eine echte Fassade zu.

### Leistungsprobe

Orkan an derselben Kreuzung, gleiche Karte und Kamera, 544 × 306 Pixel ohne Schatten. Zwei getrennte Durchläufe pro Fassung mit je fünf Aufwärmbildern, 24 vollständig gezeichneten Bildern und 180 weiteren Simulationsschritten. Die Zeit für die vollständigen Bilder umfasst das Auslesen eines Pixels. Die Messung bezieht sich auf die Straßenszene vor den letzten Änderungen am Netzgriff und am Wandlauf. Diese beiden Aktionen kommen in der Messszene nicht vor.

| Messwert | 1.81 | 1.85 |
|---|---:|---:|
| Reine Spiellogik, Median | 17,4 ms | 16,4 ms |
| Reine Spiellogik, 95. Perzentil | 38,8 ms | 31,3 ms |
| Gesamtes Bild mit Softwaregrafik, Median | 914,0 ms | 904,5 ms |
| Zeichenaufrufe, Median | 1.073,5 | 1.075,5 |
| Dreiecke, Median | 2.954.524 | 2.954.956 |

Chromium lief hier mit SwiftShader auf der CPU. Die gemessenen Bildzeiten schwankten stark. Die Rohmessung belegt weder einen Geschwindigkeitsgewinn noch flüssiges Echtzeitspiel auf echter Grafikhardware. Für die Vergleichsvideos wurden einzelne gerenderte Bilder mit festen Zeitabständen zusammengesetzt. Ein echter Android- und iPhone-Test steht aus.

### Tests wiederholen

Die Projektabhängigkeiten liegen unter tools. Für die Browser-Prüfungen werden Playwright mit Chromium und Three.js 0.128.0 benötigt. Die Aufrufe erfolgen aus dem Projektordner. Die Leistungsmessung allein laufen lassen.

```sh
node --test --test-concurrency=2 tools/test-*.cjs
node tools/pruef/vorspann-185.js
node tools/pruef/animation-171.js
node tools/pruef/animation-187.js
node tools/pruef/strasse-185.js
```
