# City Swing 2.71–2.80 · Vorschau

Das ZIP enthält die geänderten Dateien für eine separate Kopie von City Swing 2.70.0 (76b6e324). Im Hauptverzeichnis entpacken und mit python -m http.server 8080 starten. Ein eigenes Browserprofil hält die Testspielstände getrennt.

## Zivilisten · 2.71–2.74

Acht existierende Grundmodelle mit je zwei geometrischen Kopfvarianten und je drei Haarvarianten. Der Schnitt verändert Kinn, Nase, Wangen und Kiefer im Ruhezustand. Helme und Hüte verwenden die vertraute Passform. Keine 16 separat modellierten Köpfe. Bart und Bewegung der Haare nutzen weiter das vorhandene Materialsystem.

Jedes Modell enthält 52 relative Formen mit sparsamen Positionsdaten. Die 28 zusätzlichen Kanäle sind links und rechts getrennt. Das Spiel gewichtet sie nach Blick, Blinzeln, Stimmung und Sprechbewegung. Der Renderer priorisiert die stärksten Formen. Die Kanäle sind ein eigenes Schema und keine ARKit-Übertragung. Sprachbewegung basiert auf einem Rhythmus, ohne Phonemanalyse. Der Porträttest steuert die Mimik direkt an.

## Stürze und Treffer · 2.75–2.76

Rapier simuliert pro aktivem Sturz 23 Teilkörper mit 22 Gelenken. Bei nicht tödlichen Stürzen steuern 18 Motoren die Haltung. Hals, Wirbelsäule und Schultern folgen getrennten Drehungen. Die Vorderfüße stabilisieren den Kontakt. Die vorhandenen fünf Heldenprofile treiben die Stürze an. Ein harter Kontakt mit einem Fahrzeug übergibt einmal pro Sturz und Fahrzeug einen Schadensimpuls. Das Auto bleibt für diese Berechnung ein statischer Kollisionskörper. Maximal zwei detaillierte Stürze gleichzeitig, weitere Stürze verwenden das Punktmodell.

## Gebäude und Rettung · 2.77–2.79

Vier Auflager verteilen Last auf benachbarte Stützen. Die Restlast beeinflusst den tragenden Kern und die Bruchfolge. Fassadenabschnitte fallen in 1/120-Sekunden-Schritten. Kontakt überträgt vertikalen Impuls. Kippen und Kompression sind visuell angenähert. Der Ansatz gilt für freigegebene Gebäude und ist eine Spielsimulation. Die Feuerwehr prüft bei Bergungen alle zwei Sekunden auf weitere Verletzte. Nach 24 Stunden seit dem letzten Schaden zeigt das nächste Laden eine Baustelle, nach 48 Stunden wird die unbeschädigte Geometrie geladen. Die Tests simulieren das Alter des Spielstands.

## Prüfverfahren · 2.80

Chromium mit SwiftShader, 512 × 320, Grafik niedrig, Schatten aus, Seed 4711. Acht gehende Figuren und bewegte Kamera. Pro Durchlauf sechs Vorlaufbilder und 30 Zeitmessungen mit synchroner Pixelabfrage. Zeitmessung separat von der Aufnahme. Gesamt-FPS entsprechen 60 Bildern geteilt durch ihre gesamte Messzeit. Die Videos nutzen gespeicherte 2.70-Bilder und neue 2.80-Aufnahmen aus denselben Skripten. Die Abspielgeschwindigkeit ist fest vorgegeben.

- node tools/pruef/vergleich244.cjs out faces
- node tools/pruef/vergleich250.cjs out
- node tools/pruef/turm270.cjs out
- node tools/pruef/vergleich244.cjs out bench
- node --test tools/test-*.cjs

## Beobachtungen

668 von 668 automatisierten Tests bestanden. Bei acht Porträts bleibt der Unterschied am Helm und auf Distanz klein. Die Gesichter sind weiterhin stilisiert. Der Sturz zeigt eine veränderte Beinstellung, eine Bodenphase und die Rückkehr in den Stand. Bei vier Treffern auf die Fassade blieb der geprüfte Strahl durch die Öffnung frei. Am 63,09-m-Turm mit Aufsatz begann der Kollaps in beiden Versionen beim achten Treffer. Die obere Fassade fällt in der Vorschau früher. Danach blieben im Zentrum keine Kollisionen über vier Metern und keine laufenden Einstürze. Feuerwehr und Polizei wurden angefordert. Die vollständige Bergung wurde nicht durchgespielt. Beim Fahrzeugkontakt wurde der Impuls gegen einen Testkörper geprüft.

Die Spielaufnahmen sind skriptgesteuert. Für den Vergleich werden in den Szenen störende Figuren und Fahrzeuge ausgeblendet. Die Kameraposition ist in beiden Versionen gleich. Die Bildraten betreffen ausschließlich die Fußgängerszene im Software-Renderer. Für Smartphones, echte Grafikkarten und den Turmeinsturz fehlen gesonderte Leistungswerte.

| Version | FPS 1 / 2 | Gesamt-FPS | P95 in ms 1 / 2 |
|---|---|---|---|
| 2.70 | 1.60 / 2.35 | 1.90 | 893.5 / 535.1 |
| 2.80 | 1.81 / 2.45 | 2.09 | 750.6 / 467.5 |

Die Unterschiede zwischen den Durchläufen sind größer als der Versionsunterschied. Daraus lässt sich kein verlässlicher Geschwindigkeitsgewinn ableiten.
