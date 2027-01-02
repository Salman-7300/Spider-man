# City Swing 3.6 · Real Driving

Grundlage: 3.5.1 (Commit b257c43). Speicherstände bleiben gültig. Zwei neue Einstellungen kommen dazu, `fahrhilfe` und `fahrmodell`.

## Was sich ändert

- **`fahrphysik36.js` (neu):** Der Wagen des Helden ist ein Körper in Rapier mit Masse, Schwerpunkt und Trägheit. Federung und Reifen rechnet das Modul je Rad: Feder, Dämpfer, Haftung mal Radlast, gemeinsam für Gas, Bremse und Seitenführung. Regen, ein beschädigter Reifen und die Handbremse wirken nur an den betroffenen Rädern. Acht Klassen: Pkw, Sportwagen, Geländewagen und Lieferwagen, Taxi, Streifenwagen, Bus, Lkw, Rettungswagen.
- **`fahrwerk36.js` (neu):** Verbindet Physik und Stadt. Verkehr und parkende Wagen bekommen erst dann einen Körper, wenn sie im nächsten Augenblick getroffen werden. Danach rangiert der Fahrer selbst auf seine Spur zurück. Umgekippte Wagen richtet Taste R auf, von außen geht es mit C. Am Handy passiert es nach zwei Sekunden von selbst. Dazu Reifenspuren (ein Zeichenaufruf) und Reifenqualm.
- **`auto.js`:** Nutzt das neue Fahrwerk, solange Rapier geladen ist und das Fahrmodell nicht auf „Bisher“ steht. Das alte Modell bleibt vollständig erhalten. Beulen werden auf mehrere Bilder verteilt.
- **`verkehr.js`, `game.js`:** Der Verkehr hält vor angefahrenen Wagen und fährt um sie herum. Fahrer und Fahrgäste neigen sich mit dem Wagen.
- **Einstellungen:** „Fahrhilfe im Auto“ (Voll, Etwas, Aus) und „Fahrmodell“ (Neu, Bisher).

Der übrige Verkehr fährt weiter auf seinen Spuren. Verfolger und der Rettungswagen im Auftrag haben Körper, aber griffigere Reifen, damit ihre Streckenplanung aufgeht. Flucht- und Einsatzwagen bleiben auf ihrer Bahn.

## Fahrwerte

Gemessen im Spiel mit Tasten, trockene Straße, Fahrhilfe voll.

| | 0–50 km/h vorher | nachher | Bremsweg aus 50 vorher | nachher |
|---|---|---|---|---|
| Pkw | 1,7 s | 2,3 s | 4,8 m | 8,8 m |
| Sportwagen | 1,0 s | 1,4 s | 3,6 m | 7,5 m |
| Taxi | 1,8 s | 2,4 s | 4,8 m | 9,0 m |
| Bus | 3,8 s | 7,4 s | 7,7 m | 12,4 m |
| Lkw | 3,2 s | 6,0 s | 7,1 m | 12,2 m |

Der Lkw kippt ohne Fahrhilfe in scharfen Kurven ab rund 55 km/h, mit voller Hilfe nicht. Im alten Modell konnte kein Wagen kippen.

Autorennen mit demselben Selbstfahrer, ohne Verkehr: 27,6 / 43,9 / 64,3 s vorher, 29,0 / 46,1 / 67,3 s nachher. Gold bleibt in allen drei Stufen erreichbar, die Medaillenzeiten sind unverändert.

## Rechenzeit

Server ohne Grafikkarte, nur Spiellogik, Bedingungen wie im echten Spiel (Kachelung und Sichtprüfung an). Die Zahlen vergleichen Versionen und sagen nichts über Bilder pro Sekunde auf einem Spielgerät.

- Fahrwerk 3.6 während der Fahrt: 0,3 bis 0,5 ms je Bild, in einer Massenkarambolage bis 0,8 ms.
- Bild des Aufpralls: ohne Verteilung der Beulen 47 bis 59 ms, mit Verteilung unter 25 ms.
- Auf echter Hardware noch nicht gemessen.

## Geprüft

- `node --test tools/test-*.cjs`: 709 bestanden, davon 19 neu in `test-fahrt36.cjs` (mit dem mitgelieferten Rapier gerechnet).
- Echter Spielstart, Grafik niedrig/mittel/hoch, Bewegungstour aller fünf Helden, Heldenwechsel, U-Bahn, Gebäudeschaden über ein Neuladen hinweg, Intro bis zum Ende.
- Aufträge „Zeugin“ mit zwei Verfolgern und „Rettungswagen“ bis zum Ende, Autorennen Stufe 1 bis 3.
- Dauerlauf: knapp drei Minuten rücksichtslos durch den Verkehr, 15 angefahrene Wagen, danach zwei Minuten Ruhe. Kein Wagen bleibt schief oder neben der Spur, der Stau löst sich auf das normale Maß auf.
- Ohne Unfall ändert sich am Verkehr nichts: Über vier Minuten standen in 3.5.1 und 3.6 zu jedem der zwölf Messpunkte gleich viele Wagen.

## Offen

- Nicht auf einem echten Handy und nicht mit einem echten Controller geprüft.
- Die Unterseite der Wagen ist eine glatte schwarze Fläche. Beim Überschlag sieht man das. Gehört zu 3.7.
- Explosionen und Heldenkräfte beschädigen Autos, werfen sie aber noch nicht um. Gehört zu 3.7.
