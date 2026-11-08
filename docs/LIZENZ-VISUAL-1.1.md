# Visual-Update 1.1 – Herkunft, Lizenzlage, Rückfall

Stand 08.11.2026. Alles unten ist aus den Dateien selbst gelesen (glTF-`asset`,
Knoten-, Netz- und Bildnamen) oder aus den Bauskripten in
`art/blender-nextgen/source/` (Zweig `art/blender-nextgen-polish-v2`).
**Das hier ist keine Rechtsprüfung und keine Lizenzfreigabe.** Es benennt, was
belegt ist, was nicht, und wo ein Mensch entscheiden muss.

## 1. Die drei neuen Modelle

| Datei im Spiel | Inhalt | Eigene Arbeit | Fremdanteil |
|---|---|---|---|
| `assets/webhero-nextgen.glb` | Web-Hero v2 | Körpernetz (Metaball/Remesh), Hände, Anzug, Linsen, Texturen – alles per Skript in Blender gebaut | **Skelett**: Knotenhierarchie und Ruhelage aus `assets/thug.glb` (Mixamo-Rig, 67 Knochen `mixamorig:*`). Gewichte per Übertragung von einem Mixamo-Referenzkörper gerechnet. |
| `assets/webhero-ersatz.glb` | vereinfachter Rückfall | dasselbe eigene Netz, reduziert (~5k Dreiecke, 512-px-Texturen) | wie oben: nur das Skelett |
| `assets/enforcer.glb` | Armored Street Enforcer v2 | Weste, Kragen, Gürtel, Taschen, Schulterplatten, Mütze, Ausrüstungstextur | **Grundkörper**: Netz `ely_vanguardsoldier_kerwinatienza_Mesh` aus `thug.glb` (Mixamo-Figur „Vanguard“, Kerwin Atienza) samt Normal-Map; aufgedickt und umgefärbt, aber abgeleitet. |
| `assets/premium-sedan.glb`, `-lod1.glb` | Premium-Limousine v2 | vollständig eigene Geometrie, keine Bilddateien | keiner |

Keine der Dateien enthält Material aus einem kommerziellen Spiel, kein
`.smpcmod`/`.pak`/`.uasset`, kein bezahltes Modell, keine KI-Generierung.

## 2. Skelett und Bewegungen (Mixamo)

- Skelett und alle `hero@*.glb`/`*@*.glb`-Bewegungen sind Mixamo-Daten
  (Knochennamen `mixamorig:*`, siehe `ANIMATION-QUELLEN.md`).
- Adobe beschreibt Mixamo-Figuren und -Animationen als lizenzfrei für
  persönliche wie kommerzielle Projekte, auch in Spielen. Nicht erlaubt ist,
  die **Rohdateien selbst** als eigenständige Dateien weiterzugeben oder
  zu verkaufen. Gelesen über die Suche zur Adobe-FAQ
  („Mixamo FAQ“, helpx.adobe.com) – die Seite selbst lieferte beim Abruf
  HTTP 403, der Wortlaut ist also **nicht** im Original geprüft.
- **Risiko (Mensch entscheidet):** GitHub Pages liefert jede GLB-Datei
  einzeln abrufbar aus. Ob „im Spiel eingebettet, aber einzeln ladbar“ noch
  als Nutzung im Projekt gilt, ist eine Auslegungsfrage, die dieses Update
  nicht beantworten kann. Sie galt schon vor Visual 1.1 für alle
  Mixamo-Dateien des Spiels und wird durch 1.1 nicht größer.

## 3. Der bisherige Rückfall `assets/hero.glb`

Aus dem glTF-`asset.extras` der Datei selbst:

    title   "The Amazing Spider-Man 2 Spider-Man"
    author  "fredbear1211 (https://sketchfab.com/fredbear1211)"
    license "CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)"
    source  https://sketchfab.com/3d-models/the-amazing-spider-man-2-spider-man-def66432d0434cceb2e2ad260a94b5af

Wurzelknoten `Sketchfab_model` → `Amazing Spider Man 2 Rigged.fbx`.

- Die CC-BY-4.0-Angabe stammt vom **Hochladenden**. Sie kann nicht mehr
  Rechte einräumen, als dieser selbst hat. Die Figur ist erkennbar ein
  Marvel-/Sony-Charakter; ob das Netz aus dem gleichnamigen kommerziellen
  Spiel stammt, ist **nicht** geprüft. Eine Freigabe lässt sich daraus
  **nicht** ableiten.
- `MODELL-QUELLEN.md` nennt für `hero.glb` „Mixamo“ – das ist durch die
  Datei widerlegt (Skelett Mixamo-kompatibel, Netz Sketchfab).
- CC-BY verlangt außerdem eine Namensnennung, die das Spiel bisher nirgends
  zeigt.

**Konsequenz im Integrationszweig:** `GLB_ERSATZ.hero` zeigt nicht mehr auf
`assets/hero.glb`, sondern auf die eigene `assets/webhero-ersatz.glb`. Fällt
auch die aus, nimmt das Spiel wie bisher seine prozedurale Figur. `hero.glb`
wird von `game.js` in diesem Zweig **nicht mehr geladen**; die Datei bleibt
unangetastet im Repository (Löschen aus dem produktiven Bestand ist eine
menschliche Entscheidung, siehe Abschnitt 5).

## 4. Rückfallkette Held (Integrationszweig)

1. `assets/webhero-nextgen.glb` – eigenes Modell
2. `assets/webhero-ersatz.glb` – eigenes, vereinfachtes Modell
3. prozedurale Figur aus `game.js` (`procedural: true`)

Geprüft mit dem echten Fehlerweg (404) – Ergebnis im Abschlussbericht.

## 5. Offen für die menschliche Abnahme

- `hero.glb` und die Nennung „Mixamo“ in `MODELL-QUELLEN.md`: behalten,
  korrigieren oder aus dem Bestand nehmen.
- Mixamo-Rohdateien über GitHub Pages (Abschnitt 2).
- Enforcer: abgeleitet von der Mixamo-Figur „Vanguard“ – gleiche Regel wie
  Abschnitt 2.
- Namensnennungen (Sketchfab-Häuser, ggf. weitere) im Spiel sichtbar machen.
