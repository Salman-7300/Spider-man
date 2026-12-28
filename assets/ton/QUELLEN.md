# Klang und Musik: Quellen

Musik und Geräusche stehen unter **CC0 1.0** (gemeinfrei): freie Nutzung, auch bearbeitet, ohne Pflicht zur Nennung. Die Namen stehen trotzdem hier, als Dank. Zu den Stimmen siehe unten.

## Musik
| Datei | Stück | Von |
|---|---|---|
| stadt1 | City In The Rearview | HoliznaCC0 |
| stadt2 | Make Money | HoliznaCC0 |
| stadt3 | Midnight Cruiser | Zane Little Music |
| stadt4 | Fires Uptown | HoliznaCC0 |
| stadt5 | Barriers | Zane Little Music |
| stadt6 | Dream Pop | HoliznaCC0 |
| stadt7 | Breath | HoliznaCC0 |
| stadt8 | Night Life | HoliznaCC0 |
| kampf1 | Determined Pursuit | Emma_MA |
| kampf2 | Battle Theme A | cynicmusic |
| boss1 | Epic Boss Battle | Juhani Junkala |
| boss2 | Corrupted Minds | vitalezzz |
| film1 | Dramatic Boss Encounter | cynicmusic |
| film2 | A Legend Will Rise | CodeManu |
| epos | Ausschnitte aus A Dispirited Epic (Eldritch Grim), Corrupted Minds, A Legend Will Rise | |
| sieg | Victory Fanfare Short | cynicmusic |
| gitarre1 | Etirwer | Kistol |
| gitarre2 | ChillAcousticGuitarLoop | freesound 127336 |

Fundort: opengameart.org, über die Sammlung `nyuuzyou/OpenGameArt-CC0` auf Hugging Face.

## Geräusche (effekte.ogg, strasse.ogg, eimer.ogg)
- freesound.org, nur einzeln als CC0 markierte Aufnahmen aus dem Datensatz FSD50K. Die Nummern stehen in `tools/ton/bau_effekte.py` und `bau_strasse.py`.
- opengameart.org: „37 hits/punches“ und „5 break, crunch impacts“ (Independent.nu), „40 wet towel …“ (qubodup), „75 CC0 breaking / falling / hit sfx“, „100 CC0 SFX“ 1 und 2, „100 CC0 metal and wood SFX“ (rubberduck), „Car_door_SFX“ (looneybits), „Glass Break“ (Till Behrend).

Gebaut mit `tools/ton/bau_effekte.py`, `bau_strasse.py` und `bau_musik.py`.

## Stimmen (stimmen.bin)
- Gesprochen vom Computer mit **Qwen3-TTS 12Hz 1.7B** (Alibaba, Apache-2.0-Lizenz), Zeile für Zeile aus `tools/ton/texte.py`.
- Alle 24 Stimmen sind **erfunden**: Jede entstand aus einer Beschreibung in Worten (`tools/ton/casting.py`), nicht aus der Aufnahme eines Menschen.
- `tools/ton/besetzung.py` hört das Vorsprechen ab und wählt je Figur die verständlichste und passendste Stimme.
- `tools/ton/sprich.py` spricht jede Zeile, hört sie mit und wiederholt Versprecher, `tools/ton/bau_stimmen.py` macht sie gleich laut und packt sie. `tools/ton/qw.py` ist der eigene Rechenweg dafür, er braucht nur onnxruntime.

## Bossdialoge ab Version 1.60.0

- `dialog160.bin` enthält 24 kurze Sprachaufnahmen. Die Zuordnung zu den alten und neuen Texten steht in `stimmen.js`.
- Enforcer und Schatten haben je acht neu geschriebene deutsche Sätze mit zwei synthetischen Stimmen aus OpenAI Sound. Beide Stimmen entstanden aus eigenen Rollenbeschreibungen.
- Für Abriss wurden acht bestehende Aufnahmen aus `stimmen.bin` klanglich überarbeitet. Bei einem Ladefehler bleiben die ursprünglichen Aufnahmen und Zitate verfügbar.

## Deutsche Dialoge ab Version 1.65.0

Für Mira und die fünf Helden wurden die deutschen Texte mit den sechs eigenen, synthetischen Rollenstimmen in OpenAI Sound neu eingesprochen. Die Szenen wurden in zusammenhängenden Abschnitten aufgenommen. Die einzelnen Antworten wurden anschließend ausgewählt, geschnitten, im Pegel angeglichen und als Mono-Opus gespeichert. Die Wiedergabe erhält das Sprechtempo und die Tonhöhe der Aufnahmen.

- `bahn164.bin` enthält die 15 Einsätze in der Zugrettung am Kraftwerk. Die Zeiten der Untertitel in `introbuch.js` folgen der Länge der jeweiligen Aufnahme.
- `ensemble162.bin` enthält die 302 Aufnahmen für das Spiel, darunter Heldenaufträge, Zurufe beim Wechsel und Hilfsaktionen. `stimmen.js` ordnet sie der jeweiligen Figur und Situation zu. Die Dateinamen bleiben für die vorhandenen Werkzeuge gleich.
- Die Basissammlung bleibt für weitere Rollen, einzelne ältere Szenen und als Ersatz bei einem fehlenden Zusatzpaket verfügbar. Für die Wiedergabe ist kein Sprachdienst nötig.

## Neue deutsche Dialoge ab 1.85.0

Alle 15 Sätze der Zugrettung wurden neu aufgenommen. Pro Held kommen fünf kurze Spielzeilen hinzu. Für die sechs Rollen wurden dieselben eigenen synthetischen Stimmen in OpenAI Sound eingesetzt. Die Auswahl der einzelnen Takes, Pausen, Dynamik, Tonhöhe einzelner Rollen und die Dauer einiger Sätze wurden vor dem Opus-Export bearbeitet. Die Wiedergabe im Spiel läuft mit Faktor 1.

- `bahn164.bin` enthält die 15 neuen Aufnahmen. `introbuch.js` enthält die zugehörigen Untertitel und die tatsächlichen Dauern.
- `ensemble162.bin` behält alle 302 alten Einträge und enthält zusätzlich 25 neue Aufnahmen. Die Zuordnung zu den Auslösern steht in `stimmen.js`.
- Die Lautfolge für Miras drei Sätze wurde mit Rhubarb Lip Sync 1.14 im phonetischen Modus erstellt und in `nachtlinie.js` mit der Pegelhüllkurve kombiniert. Das Werkzeug läuft ausschließlich in der Vorbereitung. Die Spieldateien enthalten keine Stimmprofile.
