# Werkstatt für die acht Passanten

Aus diesen Dateien entstehen `assets/civilian.glb` bis `assets/civilian8.glb`.

- **Körper und Gesichter:** freie Grunddaten von MakeHuman (Netz, Formziele, Gewichte, Hautmasken, alles CC0). Die Personen sind erfunden, ihre Zahlen stehen in `leute8.py`.
- **Kleidung:** Schnitt als Abstandsfeld, danach als Stoff gerechnet (`zivi.c`, `kleider.py`, `outfits.py`).
- **Haare:** einzelne Strähnen je Frisur (`haare.py`).
- **Bilder:** Haut, Nähte, Muster und Schatten selbst gebacken (`figur.py`, `stoffe.py`, `backe.py`, `zivibau.py`).

Ablauf: `gcc -O3 -march=native -ffast-math -shared -fPIC -o zivi.so zivi.c -lm`, dann `alles.sh`, dann `einbau.sh`.
Gebraucht werden Python mit numpy, scipy, scikit-image, opencv, bpy, trimesh, embreex und xatlas sowie die Repositories `makehumancommunity/makehuman` und `makehumancommunity/mpfb2`. Die Pfade stehen am Anfang der Dateien.
