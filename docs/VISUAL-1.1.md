# Visual-Update 1.1 – was eingebaut ist und wie man es zurücknimmt

Zweig `integration/nextgen-visual-v2`, aufgesetzt auf `claude/spider-man-game-dev-8cepen`
bei `f4f2b2b` (Mega-Update 1.0, M6). Die Modelle selbst, ihre Bauskripte, Messreihen,
Bilder und Videos liegen im Zweig `art/blender-nextgen-polish-v2` unter
`art/blender-nextgen/`. Lizenzlage: `LIZENZ-VISUAL-1.1.md`.

**Dieser Zweig ist nicht zusammengeführt.** Ein Merge in
`claude/spider-man-game-dev-8cepen` löst über `.github/workflows/deploy-pages.yml`
sofort die Veröffentlichung auf GitHub Pages aus – das ist eine menschliche Entscheidung.

## 1. Was eingebaut ist

Nur ein optischer Tausch. Spielwerte, Physik, KI, Missionen, Verkehr und Speicherstand
sind unverändert.

| Modell | Datei(en) | Stelle in `game.js` | Wirkung |
|---|---|---|---|
| Web-Hero v2 | `assets/webhero-nextgen.glb` | `GLB_SLOTS.hero` | der Held; Bewegungen weiter aus `hero@*.glb` |
| Held, Rückfall | `assets/webhero-ersatz.glb` | `GLB_ERSATZ.hero`, `ladeSlot` | lädt, wenn die Hauptdatei fehlt oder unbrauchbar ist |
| Enforcer v2 | `assets/enforcer.glb` | `GLB_SLOTS.enforcer`, `GANOVEN` (`brecher`: `model: 'enforcer'`), `makeCharacterVisual`, `evSetzeRollen` | Körper des schweren Gegners „Brecher“; Bewegungen vom `thug` |
| Premium-Limousine v2 | `assets/premium-sedan.glb`, `assets/premium-sedan-lod1.glb` | Abschnitt „Premium-Limousine“ (`ladePremiumWagen`, `updatePremiumWagen`), Aufruf in `simuliere` | Karosserie für höchstens 6 nahe fahrende `pkw` |

Einzelheiten, die man beim Ändern kennen muss:

- **Enforcer.** Der Körper bleibt beim Rollenwechsel, wie er gebaut wurde. `evSetzeRollen`
  gibt Enforcer-Körpern deshalb zuerst die Brecher-Plätze (ohne Zufall). `stArt` ändert
  nur die Rolle – ein so umgestellter Gegner behält seinen Körper. `v.modell` nennt nur
  ein wirklich geladenes Modell; fehlt `enforcer.glb`, ist der Brecher ein `thug`.
- **Limousine.** `PREMIUM_MAX = 6`, LOD0 bis `PREMIUM_NAH = 30` m, LOD1 bis
  `PREMIUM_WEIT = 70` m, dahinter das bisherige Spielauto; `PREMIUM_HYST = 8` m gegen
  Flackern (Zuordnung und LOD). Gemessen wird der Abstand zur Kamera. Der Wagen behält
  Verkehrslogik, Kollisionshülle und Fahrer; ausgeblendet wird nur seine Karosserie.
  Der Fahrer sitzt tiefer und bekommt ein Fußziel (`PREMIUM_SITZ.fuss`).
- **Zufallsstrom.** `Math.random` ist im Spiel der gesäte Strom der Welt, und jedes
  Three.js-Objekt zieht für seine Kennung vier Zahlen daraus. Alles, was nach dem Start
  noch Objekte anlegt, verschiebt deshalb die Welt. Die Limousine lädt und klont darum
  mit zurückgesetztem Strom (`ladePremiumWagen`, Pool in `updatePremiumWagen`). Gemessen:
  der Verkehr ist mit und ohne die beiden Dateien auf den Meter gleich. Wer hier etwas
  ergänzt, muss dieselbe Regel einhalten – ohne sie kippten vier Mega-Prüfstände.
  Für Held und Enforcer gilt das nicht: ihre Dateien laden wie alle Figuren vor dem
  ersten Passanten und werden zur Laufzeit geklont. Andere Objektzahlen bedeuten – wie
  bei jedem Modelltausch – eine andere Würfelfolge für Passanten und Gegner (gemessen:
  mit Keim 4712 von Beginn an andere Gegnerrollen; mit Keim 4711 ist der Stand nach dem
  Laden zufällig derselbe und weicht erst im Lauf des Spiels ab). Die Stadt selbst ist
  davon unberührt.

## 2. Rückfall

| Fehlt | passiert |
|---|---|
| `webhero-nextgen.glb` | `webhero-ersatz.glb` |
| beide Heldendateien | eingebaute Figur (`procedural`) |
| `enforcer.glb` | Brecher als `thug`-Körper mit der bisherigen Ausrüstung |
| eine oder beide Limousinen-Dateien | bisheriges Spielauto; mit nur LOD0 bleibt der Wagen ohne Fernstufe |

`assets/hero.glb` wird von diesem Zweig nicht mehr geladen (Grund: `LIZENZ-VISUAL-1.1.md`).
Die Datei ist unverändert im Bestand.

## 3. Prüfstände

Neu: `tools/pruef/premium-sedan.js`, `tools/pruef/held-rueckfall.js`,
`tools/pruef/enforcer-rueckfall.js` (alle mit echtem Netzfehler, Exit 1 bei Fehler).
Geändert: `tools/pruef/vehicle-civilians.js` misst die Füße des Fahrers an den Knochen
statt an der Hüllkiste der Bindehaltung; `tools/test-bruecke.cjs` und
`tools/test-verkehr.cjs` vereinheitlichen die Zeilenenden (unter Windows steht CRLF im
Arbeitsbaum, im Repo LF) – die Prüfungen selbst sind unverändert.

    cd tools && node --test
    node tools/pruef/premium-sedan.js ohne
    node tools/pruef/held-rueckfall.js
    node tools/pruef/enforcer-rueckfall.js

### Stand der Prüfung (14.11.2026, `78c522c`, Keim 4711, alles streng nacheinander)

Bestanden: `node --test` 187/187 · `kernsysteme` (Story Akt 1: 8 von 8) · `mega-ereignisse` ·
`mega-kampf` · `mega-innen` · `mega-fortschritt` · `mega-klang` · `mission6` · `spielstand` ·
`parkautos` · `vehicle-civilians` · `verkehr-dichte` · `mega-last` b1 und b2 · `held-rueckfall` ·
`enforcer-rueckfall` · `premium-sedan ohne` · `schwingen` · `gleitflug` · `sprung-gleiten` ·
`kletterstetigkeit` · `kletterflaeche` · `topout` · `topoutlandung` · `wandlauf` · `kletterproxy` ·
`landung-hocke` (Bewegung: dieselben Befunde wie auf `f4f2b2b`).
`stadt-leistung`: Median 853 Zeichenaufrufe (Straße 781,5 · Dach 781 · Luft 884); `f4f2b2b`: 857
(788 · 785 · 890,5).

Drei Einzelprüfungen schlagen fehl. Alle drei schlagen auch auf dem unveränderten `f4f2b2b` fehl,
sobald dort dieselbe Lage eintritt – sie hängen an der Würfelfolge, nicht an den neuen Modellen:

| Prüfstand, Prüfung | Ursache | Beleg auf `f4f2b2b` |
|---|---|---|
| `mega-last teil=b3`: „der Gegner steckt nie in der Wand“ | hängt am Radius des gewürfelten Gegners: mit 0,40 m steckt er, mit 0,488 m nicht. Der Prüfstand setzt nur die Rolle, nicht den Radius. | mit `stArt(g, 'schlaeger')` an 2 von 3 Fassaden rot, mit `'brecher'` grün – auf beiden Ständen gleich |
| `mega-neben`: „s2: Tür, Empfang, Ausgang“ (Türhinweis leer) | Der Bot wartet 8 Bilder. Endet der Auftrag davor mit einem K.-o.-Schlag, läuft noch der Treffer-Stopp (Zeit × 0,12), und der Hinweis (Takt 0,1 s) erscheint 1–3 Bilder später. Die Tür selbst geht. | Kleinversuch K.-o. → Tür: in 3 von 7 Taktlagen fehlt der Hinweis nach 8 Bildern, auf beiden Ständen Zeile für Zeile gleich |
| `mega-bewegung`: „kette: Ziel immer an einem echten Haus“ (22/24) | E zieht zuerst zu einem Gegner im vorderen Halbraum (`webZip`), sonst an die Hauskante. Steht eine nachgewachsene Ambient-Gang in der Nähe, ist das Ziel ein Gegner. | mit `teil=kette` 22/24; beide Ziele sind Gang-Mitglieder (`flink`, `duellant`, Quelle `ambient`) |

Zusätzlich gemessen: `mega-neben` mit den Keimen 4712–4714. Referenz: zwei Keime ganz grün, bei 4713
eine verfehlte Prüfung und ein Skriptabbruch. Integration: ein Keim ganz grün, bei den beiden anderen
nur der Türhinweis.

## 4. Zurücknehmen

**Ganz.** Solange nicht zusammengeführt ist, ist nichts zu tun: der Spielzweig und
GitHub Pages sind unberührt. Nach einem Merge: den Merge-Commit zurücknehmen
(`git revert -m 1 <merge>`), das veröffentlicht den alten Stand von selbst neu.

**Einzeln**, jeweils eine Stelle in `game.js`:

| Zurück zu | Änderung |
|---|---|
| altem Helden | `GLB_SLOTS.hero` auf `'assets/hero.glb'`, `GLB_ERSATZ` auf `{}` – beachte die Lizenzlage |
| `thug` als Brecher | in `GANOVEN` beim Eintrag `brecher` das `model: 'enforcer'` streichen und in `GLB_SLOTS` die Zeile `enforcer` (sonst lädt die Datei ungenutzt) |
| bisherigen Spielautos | den Aufruf `ladePremiumWagen(loader);` in `loadGlbAssets` streichen |

Das Löschen der jeweiligen Datei in `assets/` hat dieselbe Wirkung (Abschnitt 2), kostet
aber je Start eine fehlgeschlagene Anfrage.
