# City Swing 2.26 und 2.30

Die Vorschau baut auf dem öffentlichen Stand d5c986c auf. Die ZIP enthält nur geänderte Dateien, mit Pfaden relativ zum Spielordner.

## Vergleich wiederholen

In einer lokalen Kopie mit installierten Testabhängigkeiten und Chromium aus dem Stammverzeichnis starten. Für den älteren Stand dasselbe Skript aus der Vorschau mit absolutem Pfad verwenden. Das Arbeitsverzeichnis bestimmt den Spielstand.

```sh
node tools/pruef/vergleich230.cjs bilder --bench
node tools/pruef/vergleich230.cjs bilder
node tools/pruef/vergleich230.cjs bilder --extra
node tools/pruef/niedrig214.cjs rundblick
node --test tools/test-*.cjs
```

Die Messung verwendet Chromium mit SwiftShader, 512 × 320, niedrige Grafik, keine Schatten, Seed 4711. Pro Durchlauf folgen auf sechs Vorlaufbilder 30 Messbilder. Jede Messung umfasst einen Simulationsschritt bei 60 Hz und ein Kamerabild mit synchronem Auslesen eines Pixels. Das Auslesen erzwingt die Fertigstellung der Grafik. Es kostet selbst Zeit. Die Bildrate ist 1000 geteilt durch die mittlere Dauer in Millisekunden. Die Werte taugen zum direkten Vergleich in dieser Umgebung. Eine Hardwaremessung auf einem PC oder Smartphone steht aus.

Die Filmaufnahmen nutzen getrennte Durchläufe. Körper und Kamera werden mit festen Zeitschritten simuliert. Die Wiedergabe zeigt zehn aufgenommene Spielbilder pro Sekunde, in H.264 mit 30 Ausgabebildern pro Sekunde. Die Lichtfahrt beschleunigt die Uhr der Spielwelt. Die Clips enthalten keinen Ton.

## Was geändert wurde

- 2.27 prüft das Sichtfeld vor der Verdeckung, spart Schattenarbeit und schaltet vorhandene Fernmodelle früher um. Die Optionen Automatisch und Sehr niedrig sowie eine freiwillige FPS-Anzeige stehen in den Einstellungen.
- 2.28 passt die vorhandenen Materialien von Rüstungen, Stoff, Fels, Gegnern und Gesichtern an. Die Modelle aus 2.26 bleiben erhalten.
- 2.29 erweitert die bestehenden Animationsclips und die prozedurale Haltung. Die Treffpose bleibt für die bestehende Handkorrektur frei. Beim Schwingen reagieren die Beine auf Last und Höhe.
- 2.30 passt Dunst, Gegenlicht an den Wolken, Fensterspiegelungen und nassen Asphalt an. Die Farben der Pfützen werden im Material angenähert.

Die Vorschau enthält keine neue Motion-Capture-Bibliothek, keinen Wechsel der Physikengine und keine vollständige Neumodellierung. Der Test misst keine Zuverlässigkeit auf allen Endgeräten.
