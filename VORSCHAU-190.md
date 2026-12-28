# City Swing 1.90.0 · Gegenstrom

Das Paket enthält die Änderungen von 1.86 bis 1.90 für [City Swing 1.85.0](https://github.com/Salman-7300/Spider-man/commit/e383b4340af08070f4f43f422bd6b584de594f56). Die Vorschau läuft lokal. Die 3D-Modelle, Spielstände, Steuerung und deutschen Sprachaufnahmen der Basis bleiben erhalten.

## So erkennst du die Unterschiede

| Teil | Im Spiel ausprobieren | Warum es sich anders anfühlt |
|---|---|---|
| 1.86 · Kampf | Greife am Boden wiederholt mit der linken Maustaste an. Wechsle zwischen Schlägen und Tritten. Probiere auch einen Konter. | Salto, Kobalt, Sehne, Orkan und Basalt haben je zwei weitere Folgen aus den vorhandenen Bewegungen. Die Führhand oder der Fuß richtet sich kurz vor dem Treffer aufs Ziel aus. Die Gegenschulter fängt den Rückstoß ab. Normale Gegner merken sich sichtbare Angriffe kurz. Nach zwei gleichartigen Angriffen wird es leichter, sie mit einer anderen Technik zu überraschen. Bosse und Training behalten ihre bisherigen Regeln für diese Anpassung. |
| 1.87 · Effekte | Richte Orkan auf eine Gegnergruppe und drücke **4**, wenn „Sturmzug“ freigeschaltet ist. Nutze mit Basalt am Boden **T**. | Verästelte Blitze verbinden den Wirbel mit Zielen. Risse folgen der Druckwelle über den Boden und hören an Kanten auf. Bruchstücke fallen zurück. Ein Motorbrand erzeugt zusätzliche Glut und Rauch. Der Bruch klingt nach wenigen Sekunden ab. Die Karte bleibt befahrbar. |
| 1.88 · Stadt | Beobachte Passanten und die Fahrspur vor einem brennenden Auto. Vergleiche einen Kampf auf der Straße und auf einem hohen Dach. | Die Stadt merkt sich bis zu zwölf lokale Gefahren. Verkehr berücksichtigt Fahrtrichtung, Abstand und Bremsweg. Die Höhenprüfung trennt Straße, Hochbahn und Dächer. Auch mit ausgeschalteten Zusatzeffekten reagieren die Menschen. |
| 1.89 · Film | Spiele den Vorspann ab. Achte beim Anruf auf Miras Hand, danach auf Salto an der Zugfront, Sehne und die beiden Züge. | 44 Einstellungen wechseln zwischen Überblick und Nahaufnahme. Die Kamera folgt den Zügen und hält in den wichtigen Momenten länger auf den Händen und Gesichtern. Am Höhepunkt wechselt sie von der Draufsicht auf Gleishöhe. Geschichte, Laufzeit und Stimmen bleiben mit 1.85 vergleichbar. |
| 1.90 · Grafik | Vergleiche zur Dämmerung die Schatten auf der Straße mit der sonnenzugewandten Seite der Hochhäuser. | Sonnenlicht, Himmelslicht und Dunst folgen der Tageszeit. Die fernen Glasfassaden bekommen Glanzkanten. Die Sichtprüfung spart Geometrie außerhalb des Bildes. Touch-Geräte zeichnen weniger Blitzäste und Rauchwirbel. |

**Im Video** siehst du oben die Live-Version und unten die Vorschau. Die Aufnahmen zeigen reproduzierbare Situationen aus dem Spiel. Für den Kampf wurden die Schlagfolgen gezielt ausgewählt. Die vier Passanten und der beschädigte Wagen wurden im Test an dieselben Startpositionen gesetzt. Die Reaktionen berechnet anschließend das Spiel. Zeitlupe ohne Ton macht die Bewegungsphasen vergleichbar. Sie erlaubt keine Aussage zur Bildrate.

## Lokale Vorschau

1. Erstelle eine eigene Kopie des vollständigen Projekts auf dem oben verlinkten Stand 1.85.0.
2. Entpacke die Dateien des Updates in diese Kopie. Die neue Datei `index.html` muss direkt neben `game.js` liegen. Übernimm auch die Prüfwerkzeuge unter `tools`.
3. Starte im Projektordner einen lokalen Webserver. Unter Windows funktioniert mit dem Python-Launcher auch `py` anstelle von `python`.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Öffne [die lokale Vorschau](http://127.0.0.1:8080/index.html?v=1900). Die Titelleiste zeigt City Swing 1.90.0. Der Webserver ermöglicht dem Browser das Nachladen von Modellen und Aufnahmen. Das Grundspiel benötigt weiterhin seine Internet-Abhängigkeiten.

## Prüfungen wiederholen

Die folgenden Befehle gelten für die separate Projektkopie mit Node.js und Chromium. Falls die Testabhängigkeiten fehlen, kann man sie im Unterordner `tools` mit `npm install --no-save --package-lock=false playwright three@0.128.0` und `npx playwright install chromium` einrichten. Für ein bereits installiertes Chromium akzeptiert die Testumgebung die Variable `PLAYWRIGHT_CHROMIUM`. Die Tests werden im Projektstamm gestartet.

```sh
node --test --test-concurrency=2 tools/test-*.cjs
node tools/pruef/kampf-171.js
node tools/pruef/vorspann-185.js
node tools/pruef/viertel-190.js
node tools/pruef/strasse-190.js
```

## Ergebnisse in der Testumgebung

- Alle 582 automatisierten Tests bestanden. Im Kampftest wurden die drei aufeinanderfolgenden Treffer, ein Konter und der Abschluss ausgelöst. Die automatisierten Tests prüfen zusätzlich das Ende aller neuen Schlagfolgen.
- Der Vorspann lief vom Start über alle 15 Dialoge bis zur Rückkehr ins Spiel nach 71,2 Sekunden. Der Test prüft Kopf, Hüfte, Hände und Füße in 5.712 Figurenposen. In 114 Messungen blieb der berechnete Griffpunkt weniger als 2 mm von der Hebelachse entfernt. Diese Messung prüft die Position des Griffs. Für den sichtbaren Kontakt der Finger dient die Bildkontrolle.
- Beim Motorbrand liefen in 1.85 alle vier beobachteten Personen weiter. In der Vorschau flohen alle vier und ein herannahendes Auto bremste. Die Touch-Simulation bestätigte vier Rauchwirbel und drei Blitzäste. Auf der hohen Effektstufe waren es elf Rauchwirbel und sechs Blitzäste. Nach der Attacke blieben keine Blitzäste sichtbar.

### Wie die Leistung gemessen wurde

Vier isolierte Chromium-Läufe in der Reihenfolge 1.85, 1.90, 1.90, 1.85. Orkan steht an derselben Kreuzung. Gleicher Startwert 4711, Sichtprüfung und Figurenfilter aktiv, kein Regen und keine dynamischen Schatten. Je Lauf wurden fünf Bilder zum Aufwärmen übersprungen, 20 vollständige Bilder gemessen und danach 180 Simulationsschritte separat ausgeführt. Die Tabelle zeigt je Stand den Median der zusammengefassten Messungen.

| Messwert | 1.85 | 1.90 |
|---|---:|---:|
| Zeichenaufrufe je Bild | 369,5 | 365,5 |
| Dreiecke je Bild | 688.792 | 685.267 |
| Simulation je Schritt ohne Zeichnen | 8,8 ms | 7,6 ms |
| Ein Schritt mit Zeichnen und synchronem Auslesen | 410,5 ms | 344,5 ms |

Die Szene benötigte etwas weniger Geometrie und Zeichenaufrufe. Die Zeiten schwankten zwischen den Läufen. Das Zeichnen über SwiftShader auf der CPU bei 480 × 270 Pixeln war langsam. Daraus lässt sich keine Bildrate für eine echte Grafikkarte oder ein Smartphone ableiten. Die Touch-Prüfung erfolgte im Browser mit emuliertem Touchscreen. Ein Test auf einem physischen Handy steht aus.
