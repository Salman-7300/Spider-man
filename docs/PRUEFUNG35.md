# City Swing 3.5.0 · Tragende Säulen

Änderungspaket für 3.0.0, GitHub-Stand 40db3181. In eine separate Kopie des Spielordners entpacken und über HTTP laden. Eigenes Browserprofil für den Test nutzen, da die Speicherstände den Gebäudeschaden teilen.

## Was passiert bei einem Treffer?

- Die Kollisionsdaten des Modells Downtown_Brutal_1 enthalten zusammenhängende Teile. Sockel und Schaft zählen als eine Stütze. Die Halle bleibt unter der Geschossdecke offen. Der breitere Gebäudekern und die zurückgesetzten Arkaden bekommen keine künstliche Einrichtung im Freien. Alte Schadenskästen unter diesen Decken werden beim Laden ignoriert.
- Eine Stütze kann Risse zeigen, Material verlieren und brechen. Im dritten Zustand entfällt ihre Kollision. Der abgebrochene Fuß und die kurzen Stahlreste sind Dekoration. Lasertreffer brauchen direkten Kontakt. Eine Bodenwelle kann die nächste Säule im Wirkungsbereich treffen.
- Die verbleibenden Stützen übernehmen Last, abhängig von ihrem Abstand zur Bruchstelle. Einseitige Ausfälle beeinflussen das Kippen der Geschosssegmente und den Schuttfächer. Die Schwellen sind für das Spiel ausgelegt. Das ist keine bautechnische Simulation. Geschlossene Häuser verwenden weiter Schadensbereiche und ihre bisherigen Größenlimits.
- Nachbargebäude werden über einen begrenzten Bereich in Fallrichtung ausgewählt. Bis zu drei erhalten verzögert Treffer. Aufschlagstellen der fallenden Platten können Fahrzeuge beschädigen. Nicht jeder einzelne Splitter hat eine eigene Kollision.
- Bei geöffneten Fassaden variieren sechs einfache Einrichtungsgruppen je Haus und Etage. Möbel lassen sich gruppenweise zerstören. Die begehbare Tiefe beschränkt sich auf den Ausschnitt. Die Auswahl ist prozedural, vollständige Wohnungsgrundrisse und neue Rettungsmissionen fehlen.

## Vergleich vorbereiten

In der Testumgebung mit den bisherigen Playwright- und Three.js-Abhängigkeiten im jeweiligen Spielordner ausführen. Für den Vergleich mit 3.0 den Pfad zum neuen Prüfsystem von dort aus angeben.

    node tools/pruef/halle35.cjs bilder l
    node tools/pruef/halle35.cjs bilder r
    node tools/pruef/kontakt35.cjs kontakt
    node --test tools/test-*.cjs

Die ersten beiden Prüfungen richten je neun direkte Aufrufe der Schadensfunktion auf drei Säulen am selben Gebäude. Basalt steht als Größenvergleich davor. Der dritte Test aktiviert Kobalt über Q und Basalts Bodenwellen über die Aktionsfunktion. Pro Szene erzeugt das Spiel Einzelbilder bei 512 × 320 mit Software-Rendering, Schatten aus, Grafik niedrig, Startwert 4711. Die stummen Videos zeigen die Einzelbilder in vorgegebenem Tempo. Daraus lässt sich keine Bildrate auf einem Spielgerät ableiten.

## Ergebnisse

683 Tests bestanden. Bei den spiegelbildlichen Einschlägen betrug der Richtungsvektor in der XZ-Ebene (−0,953 / 0,303) bzw. (+0,953 / 0,303). Die Kontrollstrecke vor der Säule wurde zunächst bei 55,5 Prozent blockiert und nach dem Laser vollständig frei. Nach drei Bodenwellen an Haus 440 waren zwei Geschosse mit 26 Einrichtungsteilen sichtbar. Zwei gleichzeitig laufende Browseraufnahmen brachen ab, beide Wiederholungen im Einzelbetrieb gelangen. Die linke Aufnahme entstand vor der abschließenden Änderung der Trümmerkontakte und Nachbarwahl. Die Richtungsberechnung der Halle blieb unverändert. Im rechten Test und in der abschließenden Probe mit Laser und Bodenwellen lief der finale Code.
