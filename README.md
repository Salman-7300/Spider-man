# 🕸️ CITY SWING – Die Stadt braucht dich!

Ein Open-World-Action-Spiel im Browser, inspiriert von den großen
Netzschwinger-Spielen: Schwinge dich durch die Straßenschluchten einer
Großstadt, klettere an Wolkenkratzern hoch, stoppe Gangs und rette Zivilisten.

Komplett in **JavaScript + Three.js** – keine Installation nötig.

![Genre](https://img.shields.io/badge/Genre-Open--World--Action-red)
![Engine](https://img.shields.io/badge/Engine-Three.js-blue)
![Sprache](https://img.shields.io/badge/Sprache-Deutsch-yellow)

## ▶️ Spiel starten (kein Python, keine Installation nötig)

1. Auf GitHub oben den grünen Button **„Code“ → „Download ZIP“** klicken
   (dabei oben links den richtigen Branch auswählen, falls das Spiel noch
   nicht auf `main` liegt)
2. Die ZIP-Datei **komplett entpacken** (Rechtsklick → „Alle extrahieren…“)
3. Im entpackten Ordner **`index.html` doppelklicken** – das Spiel öffnet
   sich im Browser. Fertig! 🎉

Das Spiel läuft **komplett offline** – die 3D-Bibliothek Three.js liegt im
Ordner `lib/` bei. Wichtig ist nur, dass `index.html`, `game.js` und der
`lib`-Ordner zusammen in einem Ordner bleiben.

Empfohlen: Chrome, Edge oder Firefox am Desktop (Maus + Tastatur nötig).
Im Startbildschirm einmal klicken, damit das Spiel die Maus übernehmen darf.

## 🌐 Online spielen (GitHub Pages)

Das Spiel wird bei jedem Push **automatisch** über GitHub Actions auf
GitHub Pages veröffentlicht (Workflow: `.github/workflows/deploy-pages.yml`).

**▶️ Spiel-Link: https://salman-7300.github.io/Spider-man/**

> Der Pfad `/Spider-man/` in der Adresse ist noch der alte Repository-Name.
> Er aendert sich, sobald das Repository auf GitHub umbenannt wird
> (Settings → General → Rename); danach lautet die Adresse
> `https://salman-7300.github.io/city-swing/`. GitHub leitet die alte
> Adresse automatisch weiter.

Auf der Webseite werden zusätzlich die 3D-Menschenmodelle aus dem
`assets/`-Ordner geladen (siehe unten).

## 🧍 Echte 3D-Menschen-Charaktere (GLB-Modelle)

Das Spiel unterstützt geriggte 3D-Menschenmodelle im **GLB-Format** – ein
animiertes Beispielmodell für die Gegner (`assets/thug.glb`, Mixamo-Charakter
aus den offiziellen Three.js-Beispielen) liegt schon bei.

**Mixamo-Dateien sind zu groß für GitHub (>25 MB)?** Kein Problem: Hänge
einfach **alle** FBX-Dateien an ein **GitHub-Release** an (erlaubt bis 2 GB) –
ohne Sortieren, ohne Umbenennen. Der Workflow `convert-models.yml` erkennt
selbst, welche Datei ein Modell und welche eine Animation ist, wandelt alles
in kleine GLB-Dateien um und veröffentlicht sie aufs Spiel. Die komplette
Anleitung steht in [`assets/README.md`](assets/README.md).

Umwandeln geht auch lokal:

```bash
npm install --prefix tools
node tools/convert-mixamo.mjs tools/input assets
```

Fehlt ein Modell, verwendet das Spiel automatisch die eingebauten Figuren.
Hinweis: GLB-Modelle laden nur über http(s) (Webseite oder lokaler Server) –
beim Offline-Start per Doppelklick erscheinen die eingebauten Figuren.

## 🎮 Steuerung

| Taste | Aktion |
|---|---|
| **W A S D** | Laufen / an der Wand klettern |
| **Maus** | Kamera |
| **Shift** | Sprinten |
| **Leertaste** | Springen (2× drücken = Doppelsprung) |
| **Leertaste halten** (in der Luft) | 🕸️ **Netzschwung** · mit **W** reiht sich Netz an Netz |
| **Rechte Maustaste halten** | Netzschwung (alternativ) |
| **Linksklick** | Schlag-Kombo (jeder 4. Treffer ist ein Finisher) |
| **F** | Tritt (mehr Schaden, mehr Rückstoß) |
| **Richtung + Linksklick / F** | Sprungangriff bis 8 m |
| **1 / 2 / 3** | Fokus: heilen / Finale (je nach Lage ein anderes) / Netzwelle |
| **3** bei drei vollen Feldern | **Entfesseln**: der große Moment deines Helden |
| **L** | **Großkampf** in der Nähe starten (auch im Pausenmenü) |
| **N / B** im Training | nächste / vorige Übung · **C** beendet |
| **Q** | **Netzschuss** – wickelt einen Gegner ein (doppelter Schaden auf eingewickelte Gegner!) |
| **E** | **Netz-Zip** – zieht dich nach vorn/oben; zielt ein Gegner im Fadenkreuz: fliegender **Netz-Angriff** |
| **E, dann Leertaste** | an Kante, Laterne oder Ampel ziehen und nach vorn abspringen |
| **V halten** | Katapult zwischen zwei Häusern |
| **C** | Tür benutzen, helfen, reden · **ins Auto ein- und aussteigen** |
| **C halten** am Auto | Tür abreißen |
| **C aus dem Lauf** am Auto | durchs Fenster hineinspringen |
| **C aus 3 bis 9 m** auf ein Auto | Tür mit dem Netz aufreißen |
| **G** | Gegner packen und werfen (ab Stufe 3) · in der Verwandlung: bis zu drei Gegner mit den Armen greifen, noch einmal G schleudert sie |
| **X** | **Heldenwechsel** mitten im Kampf, halten: anderer Partner |
| **Y** | **Duo-Angriff** bei vollem Balken, jedes Heldenpaar hat seinen eigenen |
| **U** | anderen Helden zu Hilfe rufen |
| **O** | **Fotomodus**: Stadt anhalten, freie Kamera, Posen, Filter, Bild speichern |
| **J** | Auftrag |
| **T** | Verwandlung bei vollem Balken |
| **Strg** | Ausweichrolle (kurz unverwundbar) |
| **Wand berühren** (in der Luft) | automatisch klettern · Leertaste = Wandabsprung · oben angekommen: aufs Dach ziehen |
| **H** | Hilfe ein/aus |
| **M** | Ton ein/aus |
| **R** | Aufwärtshaken (ab Stufe 2) |
| **Esc** | Pause |

**Tipp für flüssiges Schwingen:** Beim Schwingen `W` gedrückt halten, um
Schwung aufzubauen, und am tiefsten Punkt die Leertaste loslassen – das gibt
einen Geschwindigkeits-Boost. Mit `E` (Netz-Zip) kommst du schnell wieder
nach oben.

**Training:** Im Menü auf „Training“ oder auf dem Pier an der Westpromenade `C`
drücken. Neun Übungen, jede sitzt nach drei sauberen Durchgängen.

**Anzeige zu klein oder zu groß?** Sie wächst mit dem Bildschirm. Unter Esc,
Einstellungen, „Größe der Anzeige“ geht es kleiner oder größer.

## 🌆 Was steckt drin?

- **Flüssiges Kampfsystem**: Schlag-Kombos mit Kombozähler, Tritte, Finisher,
  Zielmagnetismus, Ausweichrolle mit Unverwundbarkeits-Fenster, Hitstop und
  Kameraeffekte
- **Netzschwung** mit echter Pendelphysik (Seil-Constraint), Netz-Zip und
  Netzschuss zum Einwickeln von Gegnern
- **Klettern** an jedem Gebäude – bis aufs Dach, mit Wandabsprung
- **Gegner-Gangs**, die durch die Stadt ziehen, Zivilisten überfallen und sich
  gegenseitig zur Hilfe rufen – regelmäßige 🚨 **Überfall-Events** mit
  Leuchtmarkierung und Bonuspunkten
- **Zivilisten**, die auf den Gehwegen unterwegs sind, vor Gefahr fliehen und
  gerettet werden können (Punkte!)
- **Selbst fahren**: Autos, Taxis, Streifenwagen, Laster und Busse, mit Handbremse,
  Hupe, Schaden und Absprung in voller Fahrt
- **Belebte Straßen**: Passanten mit eigener Kleidung und Statur, in der Ferne eine
  einfache Menge. Brunnen mit bewegtem Wasser
- **U-Bahn**, die alle Stationen verbindet, und Häuser, die man betreten kann
- **Verwandlung** mit sechs Armen am Rücken und eigenen Angriffen: damit klettern,
  Gegner greifen und schleudern
- **Aufträge mit Auto und U-Bahn**: Zeugin abholen und Verfolger abschütteln,
  Rettungswagen durch Straßensperren begleiten, Blutkonserve per U-Bahn bringen
- **Verkehr**, der abbiegt, blinkt, Spuren wechselt und Platz macht. Straßenmöbel
  kippen um, wenn ein Wagen sie trifft
- **Gegner mit eigener Gestalt je Rolle**, die beim K.O. mit Körperphysik fallen
- **Trainingspier** mit neun Übungen für Kombos, Konter, Netz und Finale
- **Westufer**: Promenade, Fluss, Piers und ein Rummel mit Riesenrad
- **Großstadt** mit 49 Häuserblöcken, Wolkenkratzern, Wassertürmen,
  Straßenlampen, **Fluss samt Hängebrücke** und Skyline am anderen Ufer
- Punkte, Rekord (wird lokal gespeichert), Lebensanzeige mit Regeneration,
  Soundeffekte (WebAudio)

### 🏢 Die Heldenbase

Auf einem Glasturm in Midtown (Haussymbol auf der Minikarte) steht deine Base.
Jeder Spielstand hat seine eigene Stadt, deshalb sucht sie sich dort den
passenden Turm selbst: Halle, Terrasse und fünf Podeste, mitten in der Stadt und ohne Ladebild.
Du kommst mit Netz und Klettern hinauf oder unten an der Straße mit dem
gläsernen Aufzug „BASE“ (Taste C), der außen am Turm hinauffährt. Am Podest wechselst du mit C den Helden oder
verbesserst die Ausrüstung. Am Hologrammtisch startest du die nächste
Mission. Zwei Helden stehen noch als Umriss da und kommen mit den nächsten
Kapiteln dazu.

**KOBALT – der Rüstungsheld** (von Anfang an spielbar)

| Taste | Aktion |
|---|---|
| Leertaste in der Luft, rechte Maustaste | Triebwerke an |
| W A S D + Maus | fliegen, wohin du schaust |
| Leertaste / C | steigen / sinken |
| Shift | Turbo, rammt Gegner |
| V | Raketenstart, im Flug Triebwerke aus |
| Q halten | Energiestrahl, wird heiß |
| E | vier Zielraketen, auch auf Fluchtwagen |
| T | Schild |
| G | Stoßwelle, hoch in der Luft Einschlag |
| Linksklick im Flug | Impuls |
| **R im Flug** | **Gegner packen und mitnehmen** |
| 1 | Reparatur (ein Fokus-Feld) |
| 2 | Brennpunkt: beide Strahlen auf ein Ziel (ein Feld) |
| 3 | Raketenhagel (zwei Felder) |

Hat Kobalt jemanden in der Hand, entscheidest du: **gegen eine Wand fliegen** drückt ihn in die Fassade, mit W A S D, Leertaste und C
ziehst du ihn daran entlang. Mit Turbo ins Erdgeschoss geht es durch die Wand. **R** lässt ihn los, je höher, desto härter der Aufschlag.
**Klick** wirft ihn auf andere Gegner oder drückt an der Wand mit einem Impulsstoß ab. **G** schlägt mit ihm in den Boden ein. Bosse
lassen sich nur kurz festhalten und nur, wenn sie gerade nicht angreifen.

**BASALT gegen Hauswände.** Springt Basalt gegen ein Haus, federt er sich in der Fassade ab. Je schneller er ankommt, desto größer der
Schaden. Leertaste stößt ihn wieder ab, dabei bricht die Wand heraus. Ohne Taste klettert er weiter, mit S lässt er los. Herabfallende
Brocken treffen Gegner auf der Straße.

**ORKAN – der Sturmheld** (frei nach Kapitel 1)

In Mission 7 greift Orkan ein, sobald der ENFORCER angeschlagen ist, und kämpft
mit. Hat der Boss nur noch ein Viertel, kannst du mit C **gemeinsam zuschlagen**.
Nach dem Sieg ist Orkan in der Base wählbar. Wer Mission 7 schon geschafft hat,
hat ihn sofort und kann den Kampf am Hologrammtisch wiederholen.

| Taste | Aktion |
|---|---|
| Q | Blitzspeer werfen, nochmal: zurückrufen |
| E | Blitzsprung, auch zum steckenden Speer |
| T | Gewitter |
| G | Donnerschlag, auch aus der Luft |
| Leertaste in der Luft | Windstoß, bis zu dreimal |
| Leertaste halten | auf dem Wind reiten, Shift schneller |
| V | Böensprung |
| Linksklick, F, R | Schläge, jeder dritte Treffer mit Kettenblitz |
| 1 | Sturmatem: heilen (ein Fokus-Feld) |
| 2 | Himmelsspeer (ein Feld) |
| 3 | Windhose (zwei Felder) |

**Helden-Level.** Jeder Held sammelt eigene Erfahrung mit allem, was Punkte
bringt. Taste **K** (oder C am Podest in der Base, oder „Helden-Level“ im Menü)
öffnet seinen Baum. Kobalt und Orkan starten mit drei Punkten, jedes Level gibt
einen dazu. Was Kobalt ausbaut, sieht man an der Rüstung. Module liegen auf den
Tasten **4, 5 und 6**:

| Held | 4 | 5 | 6 |
|---|---|---|---|
| KOBALT | Späherdrohne mit Kamera: fliegen, Gegner markieren und zählen | Störimpuls | Kernstrahl |
| ORKAN | Sturmauge: zeigt alle Gegner im Umkreis | Donnerhaut | – |
| Hauptheld | Spürsinn: zeigt Gegner in der Nähe | Netzfallen | – |

**Ruf und Schuld.** Wer einen Passanten anfährt, verliert Ruf und Punkte und
hat Schuld offen, bis er hilft. Fünf Rufstufen von „Gefürchtet“ bis „Held der
Stadt“ bestimmen, wie die Leute reagieren, wie schnell der Held heilt und wie
viel Erfahrung er sammelt.

**Leute.** Passanten gehen in Läden und kommen mit Tüte heraus, kaufen am Stand,
machen Fotos, binden Schuhe, rennen vor dem Regen weg und helfen bei Unfällen.
Mit C kannst du grüßen, abklatschen, Selfies machen, Autogramme geben, nach
Hinweisen fragen, Ballons einfangen und Katzen von Dächern holen.

**Aufträge mit jedem Helden.** Alle Kapitel und Zufallsaufträge gehen mit jedem
Helden, und du kannst auch mitten im Auftrag wechseln. Strahl, Raketen, Speer und
Blitzsprung stoppen Fluchtwagen, die Zeugin wird von Kobalt und Orkan getragen
statt gefahren, und die Texte nennen die richtigen Tasten. Taste H zeigt die
Tasten des gespielten Helden.

## 🛠️ Technik

- [Three.js](https://threejs.org/) (r128) für 3D-Rendering, Schatten, Nebel
- Eigene Spielphysik: Schwerkraft, Kollision mit Gebäuden/Dächern/Autos,
  Seil-Pendel für den Netzschwung
- Prozedural generierte Stadt und Charaktere (keine externen Assets,
  Texturen werden zur Laufzeit auf Canvas gezeichnet)
- `index.html` (Oberfläche), `game.js` (Spiel) und kleine Module: `newyork.js`, `innen.js`,
  `kampf.js`, `netz.js`, `auto.js`, `passanten.js`, `wasser.js`, `symbiont.js`, `regie.js`,
  `schutz.js`, `tempo.js`, `vorab.js`, `sicht.js`, `fern.js`, `verkehr.js`, `wagen.js`, `kippen.js`,
  `gegner.js`, `sturz.js`, `auftrag.js`, `finisher.js`, `licht.js`, `westufer.js`, `uebung.js`,
  `klar.js`, `stapel.js`, `figuren.js`, `formen.js`,
  `helden.js`, `base.js`, `kraft.js`, `kobalt.js`, `orkan.js`, `helfer.js`. Näheres in `docs/REGIE-PROTOTYP.md`

## 🗞️ Die Stadt schaut zu

Einsätze, Aufträge und Duelle werden zur Schlagzeile: auf dem Laufband über den Läden und auf großen Bildschirmen an der
Neonkreuzung, mit einem Bild vom Einsatz. Passanten sprechen dich danach darauf an.

**REFLEX, die Prüferin**, taucht nach einem Kampf in der freien Stadt auf. Sie merkt sich, womit du am liebsten zuschlägst,
wehrt es ab und kontert. Wechselst du zwischen Schlägen, Tritten, Fernangriffen und dem Rest ab, ist sie kurz offen. Sie kommt
wieder und wird jedes Mal besser. Nach fünf Siegen gibt sie auf, dann füllt sich dein Duo-Balken schneller.

## ⚔️ Großkampf, Bosse, Entfesseln

**L** oder der Knopf im Pausenmenü macht eine Kreuzung in der Nähe zum Schlachtfeld. Es gibt fünf Stufen mit 24 bis 95 Gegnern,
danach geht es endlos weiter. Die Trupps kommen zu Fuß, hinter einer Schildwand, am Seil vom Dach oder durchs Fenster. Ab Stufe 2
ist ein Koloss dabei. Er wirft mit seinen eigenen Leuten und fällt erst, wenn genug Wucht zusammenkommt. Schleuder andere Gegner in
ihn hinein.

Sind alle drei Fokus-Felder voll, entfesselt **3** den großen Moment:

| Held | Großer Moment |
|---|---|
| SALTO | Netzkarussell: bis zu zehn Gegner kreisen an Fäden und fliegen weg, auch ein Boss |
| KOBALT | Rundumfeuer: zwei Strahlen, die sich um ihn drehen |
| ORKAN | Auge des Sturms: eine Windhose hebt alle hoch, Blitze schlagen ein |
| BASALT | Lawine: er rollt als Felskugel, du lenkst |
| SEHNE | Hundert Pfeile: die Zeit steht fast still, dann treffen alle zugleich |

ENFORCER und ABRISS werfen Autos und nehmen Anlauf. Triff sie beim Heben, dann fällt ihnen das Auto auf den Kopf. Locke sie gegen
eine Hauswand, dann sind sie offen. SCHATTEN ruft Schattengestalten. Jeder Boss bringt Leute mit, und bei jedem Phasenwechsel kommt
es zur Machtprobe: schnell auf Schlag drücken.

## 🏁 Zeitrennen und ruhigere Stadt

Der Startplatz mit der Zielflagge steht an der Neonkreuzung. **C** öffnet die Tafel mit drei Leveln. Es gibt Bronze, Silber und
Gold nach Zeit, ab Bronze ist das nächste Level offen. Jeder Held rennt auf seine Art:

| Held | Strecke |
|---|---|
| SALTO | Netz-Parcours: durch Ringe schwingen |
| KOBALT | Flugstrecke: weite Ringe, hoch und tief |
| ORKAN | Sturmflug: auf dem Wind reiten, jeder Ring gibt die Windstöße zurück |
| SEHNE | Straßenrennen im Sportwagen durch Lichttore |
| BASALT | Sprungbahn: auf jeder Fläche landen, auch auf Dächern |

Zwischen zwei Einsätzen liegen 60 bis 90 Sekunden Ruhe. Fahraufträge und Rennen kommen als Funkspruch, **J** nimmt an. Wer
weiterschwingt, verliert kein Ansehen. Unter Einstellungen → Einsätze lässt sich „Selten“, „Normal“ oder „Viel“ wählen.

## ⚖️ Hinweis

Dies ist ein nicht-kommerzielles Projekt mit eigenen Helden. Der Hauptheld heißt
**SALTO** und trägt seinen eigenen dunklen Anzug mit türkisen Leuchtlinien. Es werden keine offiziellen Namen, Logos oder
Assets von Marvel/Sony verwendet.
