# City Swing 2.43 mit Sturzprototyp 2.44

Basis ist 2.40.0 (f1577db). Das ZIP enthält nur geänderte Dateien. In einer Kopie der Basis mit Ordnerstruktur darüber entpacken und über einen lokalen HTTP-Server öffnen.

- 2.41 verändert die acht vorhandenen Zivilistenmodelle, Körperproportionen, Kleidungsdetails und Frisuren. Die Skelette bleiben kompatibel.
- 2.42 ergänzt vier Gesichtsformen für Lächeln, Sorge, Mundöffnung und Brauen. Der Test steuert diese Ausdrücke direkt an. Es gibt keine automatische Spracherkennung.
- 2.43 variiert Atmung, Oberkörper, Schultern und Unterarme beim Gehen, Warten und Sitzen.
- 2.44 simuliert endgültige K.-o.-Stürze bei geeigneten Skeletten mit Rapier. 15 Segmente, 14 Gelenke, davon zehn mit Winkelgrenzen. Höchstens zwei detaillierte Stürze gleichzeitig. Ältere Stürze wechseln dann auf das Punktmodell. Die Figuren haben jeweils eine lokale Physikwelt. Keine gegenseitigen Ragdoll-Kollisionen, keine aktive Balance oder Aufstehsteuerung. Das fallende Rohr ist eine separate Bodenanimation.

## Reproduktion

Mit installiertem Projekt und Chromium im Projektordner ausführen.

    node --test tools/test-*.cjs
    node tools/pruef/vergleich244.cjs ../neu faces
    node tools/pruef/vergleich244.cjs ../neu ko
    node tools/pruef/vergleich244.cjs ../neu bench

Für die Referenz denselben Prüfcode aus dem Arbeitsverzeichnis der unveränderten 2.40 per relativem Pfad starten. Zur erneuten Asset-Erzeugung zuerst python tools/modelle241.py ../base244 mit der unveränderten Basis, dann python tools/mimik242.py ausführen.

## Messung

Chromium mit Software-WebGL, 512 × 320, niedrig, Schatten aus, Seed 4711. Acht gezielt platzierte Zivilisten mit Gehbewegung, bewegte Kamera, übrige Passanten, Spieler und Autos ausgeblendet. Pro Browserstart zweimal sechs Vorlaufbilder und 30 Messbilder mit synchronem Pixelabruf. Reihenfolge alt, neu, neu, alt. Die zweite Messung pro Start zeichnet weniger Geometrie. Nur gleiche Durchläufe vergleichen. Zwei Starts je Version reichen für eine Tendenz. Die Videos zeigen einzeln gerenderte Bilder in Zeitlupe. Die FPS messen die Zivilistenszene, keine Kämpfe oder Ragdoll-Last.

| Build | Start | Durchlauf | FPS | p95 ms | Draw Calls | Dreiecke |
|---|---|---|---|---|---|---|
| 2.40 | 1 | 1 | 1.612 | 689.5 | 498.1 | 1052872 |
| 2.40 | 1 | 2 | 2.359 | 502.8 | 449.6 | 938375 |
| 2.40 | 2 | 1 | 1.844 | 622.3 | 498.1 | 1052872 |
| 2.40 | 2 | 2 | 2.577 | 445.3 | 449.6 | 938375 |
| 2.43 | 1 | 1 | 1.917 | 567.1 | 498.1 | 1041080 |
| 2.43 | 1 | 2 | 2.508 | 445.3 | 449.6 | 931931 |
| 2.43 | 2 | 1 | 1.838 | 735.3 | 498.1 | 1041080 |
| 2.43 | 2 | 2 | 2.449 | 466.3 | 449.6 | 931931 |
