# City Swing 1.75.0 · lokale Vorschau

Basis ist Salman-7300/Spider-man, Commit eccc1499164c8fb47ea5a0c40a8b94e0e3b39a09.
Die Vorschau enthält nur die geänderten und neuen Dateien. Verzeichnisstruktur
über einer Kopie der Basis beibehalten, per HTTP ausliefern und index.html öffnen.

## Inhalt

- 1.72  Sechs Varianten mit Meshopt und KTX2 für die Normalen. Originale bleiben
  als Rückfall erhalten. Detailwechsel reagieren zusätzlich auf den Kamerazoom.
- 1.73  Streiflicht an den Anzügen, überarbeitete Gesichtsverformungen für Mira,
  Licht in der Kabine, am Kraftwerk und unter der Brücke.
- 1.74  Blender-Kurven für Atmung, Schulterbewegung und Last. Gegenbewegung bei
  Antritt und Richtungswechsel, abgestützter Griff im Führerstand, Zug am Netz.
- 1.75  Gemeinsamer Three.js-Partikelspeicher mit bis zu 384 Sprites, für
  Salto beim Schwingen, Kobalts Flug, Sehne beim Spannen, Basalts Gesten und
  Orkans Sturm. Eigene Auslöser für die Sequenzen der Zugrettung.

## Reproduktion

- Blender 4.3.2 aus dem Projektordner mit blender -b -t 2 -P tools/atem175.py.
- Für den Modellbau aus dem Projektordner mit node tools/pack175.mjs starten.
  Benötigt ImageMagick convert, Basis Universal 1.15 (BASISU oder basisu im
  Suchpfad) und die Pakete aus tools/package.json. Fertige Dateien liegen bei.
- lib/pack enthält Three.js-Zusatzmodule und den Basis-Transcoder aus
  three 0.137.5 sowie den Meshopt-Decoder 1.3.0. Das Spiel bleibt auf r128.
- Tests mit node --test --test-concurrency=2 tools/test-*.cjs, zusätzlich three
  0.128.0 für die vorhandenen Testskripte installieren.
- Die Vergleichsaufnahmen nutzen feste Zeitschritte mit angehaltener Hauptschleife.
  Die Abspielgeschwindigkeit sagt nichts über die Bildrate auf konkreter Hardware.
- Kein MediaPipe-Tracking und keine Effekseer-Laufzeit. Bewegungen sind von Hand
  erstellte Kurven. Die Vorschau verändert weder Schaden noch Spielstände.
