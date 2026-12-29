# City Swing 2.5.0 · Ensemble

Lokale Vorschau auf Grundlage von 1dc14df. Das ZIP enthält geänderte und neue Dateien, die im Hauptordner auf diesen Stand gehören. Für einen Test eine separate Kopie verwenden. Der Browser lädt die fertigen GLBs direkt. Blender und die folgenden Werkzeuge werden nur zum Neubau benötigt.

## 2.3 · Team

Kobalt, Orkan, Sehne und Basalt sowie Bollwerk und die Bergform erhalten neu berechnete Körper einschließlich Händen. Das gemeinsame Bindeskelett und die Fingergrundform aus 2.2 bleiben erhalten. Die Formen entstehen aus Abstandsfeldern. Blender reduziert die Flächen und erzeugt die UV-Koordinaten. Die vier Texturen beschreiben Farbe, Normalen, Material und Leuchten. Die alten Steinhand-Ersatzstücke entfallen. Die neuen Figuren tragen die Panzerung direkt im skinnenden Netz. Salto behält seine eigenen Detailstufen.

## 2.4 · Gegner

Sieben Rollen und vier Bosse verwenden das gleiche Gelenksystem mit eigenen Körperprofilen. Normale Gegner bleiben unter 15.100 Dreiecken. Waffen, offene Gesichtsvarianten, Kampfabläufe und KI kommen weiterhin aus dem Spiel. Die alte Ersatzfigur thug.glb bleibt für Ladefehler verfügbar.

## 2.5 · Stadt

Acht CC0-basierte Grundfiguren aus dem Projekt werden unterteilt, an Brust, Taille, Wangen, Kinn und Haaren geformt und pro Kleidungsstück neu trianguliert. Hautbilder, UV-Grundlage, Augenhöhe und das Skelett der Ausgangsmodelle bleiben erhalten. Ein gemeinsames Koordinatensystem für Stoff und Körper verhindert, dass die beiden beim Ändern der Statur auseinanderlaufen. Gesichtsanimation und die vereinfachten Fernfiguren verwenden die bisherige Logik.

## Reproduktion

Vom Repository-Stamm aus. Voraussetzungen sind GCC mit OpenMP, Blender 4.3 mit SciPy, Python mit NumPy, SciPy, scikit-image, Pillow und OpenCV, Node mit @gltf-transform/core und extensions 4.5, meshoptimizer und basisu. Für die Zivilisten muss der Ausgangsordner die Modelle aus 2.2 enthalten.

```bash
for i in {0..16}; do bash tools/blender/bau25.sh "$i" || exit 1; done
node tools/pack175.mjs
node tools/pruef/pack25.mjs
node tools/zivi25.mjs ../vor/assets
node --test tools/test-*.cjs
```

Der Browserprüfstand benötigt Chromium, Playwright und three 0.128.0. Die Aufnahmen verwenden 624 × 352 Pixel, denselben Startwert und feste Simulationsschritte. Für den Vergleich jeweils aus dem alten und dem neuen Projektstamm dasselbe Skript aus der Vorschau starten. Im Modellvergleich stehen die Personen an derselben Straßenposition. Die Verdeckung des Spielers und Fahrzeuge sind für die Aufnahmen ausgeblendet. Die Heldenaufnahme zeigt einen Angriff mit freier Kamera. Die Bildfolgen sind kein FPS-Test.

```bash
node tools/pruef/team25.cjs ../team
node tools/pruef/ensemble25.cjs ../personen
node tools/pruef/wechsel210.cjs --salto22
```
