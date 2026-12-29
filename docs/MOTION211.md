# City Swing 2.11.0 · Bewegung

Die Vorschau baut auf der veröffentlichten Version 2.5.1 auf. Die sechs Schritte werden gemeinsam ausgeliefert. Spielstände, Steuerung und Trefferwerte bleiben unverändert.

- **2.6** Der Laufzyklus in reborn.js koppelt Schulter und Rumpf an die Gangphase. Beim Schleichen wird der kürzere Duckschritt mit 1,4 m/s eingesetzt. Die Füße behalten beim Wechsel zwischen Laufen und Sprinten ihren Kontakt, bis sie sich lösen. Unterschiedliche Schaltschwellen verhindern Flattern nahe 8 m/s.
- **2.7** Finger schließen bei halbem Griff von außen. Beim Vollgriff verschwindet die Zusatzkrümmung. Die Reihenfolge für Hebel, Bogen, Sehne und Seil unterscheidet sich.
- **2.8** Die Augen richten sich vor dem Kopf aus. Blickhöhe, Lippenrundung und Brauen reagieren auf Handys, Gefahr und Gespräche. Mira blickt vor ihrer Kopfwendung kurz zum Signal.
- **2.9** Nach einem Einschlag federt der Oberkörper gedämpft zurück. Haare und Kleidung der nahen Zivilisten bewegen sich über den Vertex-Shader mit. Das ist eine Näherung ohne Kollisionen für einzelne Haarsträhnen oder Stofflagen.
- **2.10** Kamerabögen über dem Kraftwerk, seitliche Fahrt am Zug und Wechsel von Signallicht zu Pultlicht in der Kabine. Die Sprachspur und die Schnittzeiten bleiben erhalten.
- **2.11** Bei hoher Rechenlast wechseln sich vier Hintergrundaufgaben ab. Die Kontaktberechnung verwendet pro Fuß wiederverwendbare Vektoren und Quaternionen. Der Sichtabstand bleibt unverändert.

## Vergleich wiederholen

Im jeweiligen Spielordner mit den in tools/pruef/basis.js beschriebenen Voraussetzungen ausführen. Für den älteren Stand den Pfad zum neuen Aufnahmeskript angeben. Das Arbeitsverzeichnis bestimmt, welches Spiel geladen wird.

```sh
node tools/pruef/motion211.cjs /tmp/vergleich211
node tools/pruef/schleichen211.cjs /tmp/vergleich211
node tools/pruef/wechsel210.cjs --salto22
node tools/pruef/vorspann-185.js
node tools/pruef/kampf-171.js
node tools/pruef/fuss-rutschen.js
node tools/pruef/leistung-193.js --touch
node --test tools/test-*.cjs
```

Die Aufnahmen verwenden eine feste Kamera am Kampfplatz und folgen dem Spieler beim Sprint. Für den Porträtvergleich wird eine Figur in den Bildausschnitt gesetzt. Die Filmaufnahmen stammen aus der Spielkamera. Die Testschritte haben feste Zeitabstände. Die verlangsamte Wiedergabe erlaubt keine Aussage über die Bildrate. Für die Leistungsmessung in Chromium den WebGL-Renderer mit angeben und die Läufe einzeln ausführen.
