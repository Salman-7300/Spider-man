# Klang und Musik: Quellen

Alles hier steht unter **CC0 1.0** (gemeinfrei): freie Nutzung, auch bearbeitet, ohne Pflicht zur Nennung. Die Namen stehen trotzdem hier, als Dank.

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
- Gesprochen vom Computer mit **Chatterbox Multilingual** (Resemble AI, MIT-Lizenz), Zeile für Zeile aus `tools/ton/texte.py`.
- Die Vorlagen sind keine echten Personen: Sie entstehen aus den CC0-Stimmen **Thorsten** (Thorsten Müller) und **Kerstin** aus dem Projekt Piper, in Tonhöhe und Klangkörper so verändert, dass für jede Figur eine eigene, erfundene Stimme herauskommt.
- Gebaut mit `tools/ton/sprich.py` (sprechen, mithören, Versprecher wiederholen) und `tools/ton/bau_stimmen.py` (Klang je Figur, packen).
