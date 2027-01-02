# City Swing 3.0 · lokale Vorschau

Das Änderungsarchiv in einer Kopie von City Swing 2.90 (b5005256) im Hauptordner entpacken. Lokal per HTTP starten. Ein eigenes Browserprofil schützt den Spielstand der Hauptversion. Der geänderte Stand wurde nicht veröffentlicht.

## 2.91 bis 2.95 · Bauschäden

Hinter aufgebrochenem Glas werden geschlossene Raumstücke aus Boden, Decke, Seiten und Rückwand sowie einfacher Büroeinrichtung sichtbar. Das sind kleine Kulissen. Die normalen Innenräume der Missionen bleiben unabhängig. Bei größeren Schäden erscheinen Trennwände, Geschossdecken, Schreibtische und Reste der Konstruktion.

Bis zu fünf große Schadenszonen je Haus teilen eine Kollisionshülle. Die verbleibende Tragfähigkeit anderer Zonen beeinflusst die Lastreserve. Das Modell hat weiter vier Auflager pro Zone. Kleine Laserlöcher bleiben für Figuren gesperrt. Glas, Ziegel, Holz, Beton und Stahl haben verschiedene Widerstände. Ist ein Material unbenannt, wird es weiterhin über die Stockwerkshöhe geschätzt.

Ein Teilbruch löst an einer nahen, passend ausgerichteten Nachbarfassade zeitversetzt einen zweiten Treffer aus. Bei einem Einsturz sind bis zu drei Nachbarn möglich. Die Reichweite ist begrenzt, es gibt keine endlose Kettenreaktion. Das ist eine Näherung anhand von Abständen, keine Lastberechnung für das gesamte Viertel. Die bestehenden Größenbeschränkungen für komplette Einstürze gelten weiter.

## 2.96 bis 2.99 · Verkehr, Brand und Stadt

Beim ersten Treffer wechselt ein parkendes Auto aus der Sammeldarstellung zu einem einzeln verformbaren Modell. Der Speer trifft nur einmal pro Wurf. Beim getesteten Pkw verursacht er je 21 Schaden. Ab 28 beginnt Rauch, ab 70 fällt der Antrieb aus. Ab 85 kann nach einer Verzögerung ein Brand entstehen. Zusätzliche starke Treffer während eines unkontrollierten Brandes können eine einmalige Explosion auslösen. Der Löschdienst nutzt das bestehende Feuerwehrsystem. Der Abschlepper fährt auf einem lokalen, vorgegebenen Weg ohne allgemeine Routenplanung.

Die Schadenswerte für Elektrik, Reifen, Motor, Heck und Seite ergänzen die Gesamtbeschädigung. Die mechanischen Komponenten sind vereinfacht. Der Zustand von Fahrzeugen gilt in der laufenden Sitzung. Gespeicherte kleinere Fassadentreffer bleiben bis zu einem Tag erhalten. Große Schäden werden beim Laden ab einem Tag teilweise zurückgebaut, nach zwei Tagen entfallen sie. Das ist ein zeitbasierter Wiederaufbau ohne animierte Baustellenkolonne.

## 3.0 · Messverfahren

Vergleich im echten Browser-Spiel über tools/pruef/film300.cjs, Chromium mit SwiftShader, 512 × 320, niedrig ohne Schatten, fester Startwert 4711, angehaltene automatische Parkmanöver und deaktivierte Zufallsereignisse. Die Heldenfähigkeiten werden über Spieleingaben und interne Aktionen ausgelöst. Für den fahrenden Wagen wird ein Pkw auf eine Testspur gesetzt. Beide Fassungen mit identischer Kamera. Die Bildzeit umfasst einen Simulationsschritt, Zeichnen und synchrones Auslesen eines Pixels. Zusätzliche Simulationsschritte zwischen Bildern und JPEG-Ausgabe zählen nicht mit. Die ersten vier Bilder jeder Szene dienen zum Aufwärmen. Es handelt sich um einzelne Softwaremessungen mit langen Ausreißern, nicht um FPS auf einer echten Grafikkarte. Die Videos sind stumme Einzelbildfolgen, teils in Zeitlupe oder Zeitraffer.

| Szene | Messbilder | 2.90 FPS | 3.0 FPS |
|---|---:|---:|---:|
| Kobalt | 38 | 0,99 | 1,19 |
| Basalt | 50 | 1,56 | 1,49 |
| Orkan | 44 | 0,62 | 1,23 |
| Feuerwehr | 75 | 1,27 | 1,41 |

Je Version erst kb und getrennt davon of ausführen. Die Feuerwehrsequenz setzt den Orkan-Test fort. Das Video endet nach Bild 55, die Messung enthält zusätzlich die Zeit nach dem Abtransport. Die Bildraten sind wegen der Softwaredarstellung und einzelner langer Wartezeiten nur als Anhaltspunkt geeignet. Die Zahl der Tests mit node --test tools/test-*.cjs beträgt 676, alle bestanden. Kein WebGL-Fehler am Ende der vier Szenen.

Im Browser stieg der Schaden beider Wagen von 21 über 42 und 63 auf 84. In der Anschlusssequenz sank der Brand nach dem Eintreffen der Feuerwehr bis Bild 34 auf null. Bei Bild 46 war das Wrack aufgeladen und bei Bild 52 aus der Szene entfernt. Das Vorbeifahren an Einsatzfahrzeugen ist sehr eng. Die einmalige Explosion wurde separat im automatisierten Logiktest geprüft.
