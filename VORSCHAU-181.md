# City Swing 1.81.0 – Vorschau auf Basis von 1.75.0

Das ZIP enthält nur die Änderungen zum Stand e8fb9d6. Zum lokalen Test über eine Kopie von 1.75.0 entpacken und im Projektordner mit `python -m http.server 8080 --bind 127.0.0.1` starten. Im Browser http://127.0.0.1:8080/ öffnen. Die Kopie hat einen eigenen lokalen Spielstand.

- 1.76 · Pro Held zwei zusätzliche Kombinationen aus vorhandenen Kampfclips. Beim wiederholten Start von Faustkombos wechseln die Folgen. Gegner reagieren abhängig von ihrer Masse und wechseln die Angriffsposition.
- 1.77 · Radfahrer und Scooter reagieren auf Regen und Nähe. Taxis halten vor dem Einstieg kurz an. Parkvorgänge kommen häufiger vor.
- 1.78 · Neue Farbabstimmung für die Dämmerung, Fensterlicht und Glanz auf nassen Oberflächen.
- 1.79 · Vier angepasste Kamerafahrten im Zugintro und feinere Mimik für Mira.
- 1.80 · In der freien Stadt P drücken und unter Fortschritt „Signal 11“ wählen. Entweder mit der Zeugin oder dem Rettungswagen beginnen. Nach jedem erfolgreichen Einsatz im selben Menü weiterlesen. Drei bestehende Aufträge pro Weg und ein gemeinsamer Epilog. Nur abgeschlossene Schritte werden lokal gespeichert. Das Kapitel kann nach dem Epilog erneut gespielt werden.
- 1.81 · Begrenzte Auflösung auf Touchgeräten und größere Auswahlflächen für Signal 11.

## Prüfung

568 Node-Tests erfolgreich. Für die Wiederholung im Projektordner nach Installation der Abhängigkeiten in tools den Befehl `node --test --test-concurrency=2 tools/test-*.cjs` verwenden. Die Ink-Quelle wird mit `node tools/signal.cjs` kompiliert. Der Browser lädt die bereits enthaltene Laufzeit und Geschichte.

Im Browser wurden der Nahkampf, vier Einstellungen des Intros, die Stadt bei Regen und die Auswahl beider Einstiege mit Abbruch dazwischen geprüft. Der vollständige Verlauf beider Zweige wurde im Logiktest mit simulierten Auftragsabschlüssen geprüft. Ein durchgängiger Spieltest bis zum Epilog und Messungen auf echten Handys stehen aus. Die Aufnahmen verwenden feste Zeitschritte und dienen dem Bildvergleich.
