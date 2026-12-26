# Prototyp „Regie“: New York, Kampf, Bild

Stand der Analyse: `1a6430e` (1.16.0), 22.12.2026. Gemessen mit dem echten
Spiel im kopflosen Chromium (Keim 4711). Bildraten fehlen bewusst: gerendert
wurde ohne Grafikkarte.

## 1. Befunde

| Befund | Messung | Stelle |
|---|---|---|
| Passanten sind schwerer als der Held | 35.193 bis 53.452 Dreiecke, Held 13.400 | `assets/civilian*.glb` |
| Figuren machen rund 44 % aller Dreiecke auf Straßenhöhe aus | 1,70 von 3,86 Mio. (Passanten 1,09, Fahrer und Fahrgäste 0,61) | Blick Straße 25/-5 |
| Ein Straßenmöbel-Netz wird immer komplett gezeichnet | 124 Stück mit je 3.424 Dreiecken = 424.576, `frustumCulled` aus | größtes Netz der Szene |
| Keine Nachbearbeitung, keine Tonkurve, keine Umgebungsspiegelung | 0 Materialien mit `envMap` | Renderer, game.js 1573 |
| Schatten grob | 1024 Punkte auf 180 m = 17,6 cm je Punkt | game.js 1599 ff. |
| Leichter Treffer bewegt das Bild kaum | 0,3 Pixel zusätzlicher Ruck bei 540 Zeilen (Median aus 5) | `resolveAttackHit` |
| Trefferstopp kurz | Schlag 33 ms, Tritt 65 ms, Finisher 55 ms (kürzer als der Tritt) | `resolveAttackHit` |
| Kampf klein im Bild | Held 30 % der Bildhöhe | `updateCamera` |
| Gehwegtextur sehr klein | 128 x 128, keine Anisotropie | `sidewalkTex` |
| Jeder Schlag klingt gleich | drei feste Töne ohne Variation | `SFX.punch`, `SFX.kick` |

## 2. Was der Prototyp schon macht

Neue Datei `regie.js`, Aufrufe in `game.js` an den mit `REGIE` markierten
Stellen. Vergleich mit dem alten Stand: `?regie=alt` an die Adresse hängen.
(Die leichteren Passanten bleiben dabei aktiv.)

- **Bild:** Kontaktschatten, Leuchten, weiche Farbkurve, Spiegelung von Himmel
  und Kulisse in Lack und Glas, Schatten mit 6 cm je Punkt.
  Grafikstufe „mittel“ läuft ohne Kontaktschatten, „niedrig“ ganz ohne Regie-Bild.
- **Passanten:** 14.283 bis 19.425 Dreiecke. Straßenblick 3,82 -> 3,06 Mio.,
  Downloads der fünf Modelle 19,0 -> 13,2 MB.
- **Kampfkamera:** rückt heran, hält Held und Gruppe zusammen im Bild, dreht
  bei ruhender Maus langsam mit. Held 40 % der Bildhöhe.
- **Treffer:** Kamerastoß in Schlagrichtung, Zoomruck, Trefferblitz, Zittern
  des Getroffenen, gerichtete Funken, Randunschärfe bei Finisher und Konter.
  Zusätzlicher Ruck beim leichten Schlag 0,3 -> 9,3 Pixel.
- **Trefferstopp:** Schlag 52, Tritt 80, Finisher 105, Konter 125 ms.
- **Klang:** vier Schichten, jede Wiederholung leicht anders, Kombo steigt mit.
- „Kamera & Tempoeffekte: reduziert / aus“ wird überall beachtet.

Alle Stellwerte stehen oben in `regie.js` unter `WERTE`.

Geprüft: 289 von 289 Tests grün, alle drei Grafikstufen, An/Aus-Schalter.
**Nicht geprüft:** Bildrate auf echter Grafikkarte, Klang nach Gehör,
Spielgefühl durch einen Menschen, Handy, Innenräume, Boss.

## 3. New York (`newyork.js`)

Vorbild ist der Aufbau von Manhattan. Türme, Werbung und Namen sind erfunden.
Das bisherige Straßenraster mit allen 621 Häusern bleibt Punkt für Punkt gleich
(Prüfsumme stimmt überein), Spielstände und Aufträge passen weiter.
Vergleich mit der alten Karte: `?newyork=alt`.

- **Stadtpark im Norden**, 520 x 264 m, begehbar: See mit Bogenbrücke, Brunnenplatz,
  Pavillon, Spielwiese, Felsen, Wachturm, 205 Bäume, Bänke mit Besuchern, Laternen.
  Ganoven und Passanten dürfen hinein.
- **15 Hochhäuser gestuft aufgestockt**, bis 142 m, dazu 10 Bauten am Parkrand.
  Alle Absätze sind begehbar und bekletterbar. Nachts gehen die Fenster an.
- **Platz der Lichter** an 7 AV / W 42 ST: Leuchtwände mit zwölf wechselnden
  Motiven, Laufschrift, Farbschein am Boden.
- **Straßenbild:** 13 Gehwegdächer, 11 Dampfrohre, Zeitungskästen, Müllsäcke,
  Boden mit 1024er Texturen, Laternenkreise 12 m, Scheinwerfer- und Rücklicht
  auf der Fahrbahn, Bäume mit Blättern statt Kugeln.

## 4. Kampf (`kampf.js`)

Ergänzt das vorhandene System. Vergleich mit dem alten Kampf: `?kampf=alt`.
Stellwerte stehen oben in der Datei unter `WERTE`.

| Technik | Eingabe | Wirkung |
|---|---|---|
| Sprungangriff | Richtung + Klick oder F | überbrückt bis zu 8,5 m |
| Konterkette | Ausweichen im letzten Moment, dann 1 + 3 x Klick | springt von Gegner zu Gegner, Schaden x1,35 / x1,6 / x2,1 |
| Rundumschlag | Klick, Klick, kurz warten, Klick | trifft alle im Umkreis von 3,8 m |
| Fokus: heilen | 1 | +40 Leben, ein Feld |
| Fokus: Finale | 2 | drei Varianten im Wechsel, ein Feld |
| Fokus: Netzwelle | 3 | spinnt bis zu 8 Gegner ein, zwei Felder |
| Umgebung | Gegner wegtreten | Wand, Parkauto (Alarm), Mast, anderer Gegner: Schaden und Fokus |

Dazu: Abschlüsse schleudern, K.o.-Gegner federn am Boden nach und fliegen nicht
mehr durch Wände, wer im Flug ist, wird nicht mehr vom Boden gebremst. Die Kamera
weicht aus, wenn jemand zwischen ihr und dem Helden steht.

## 5. Geprüft und nicht geprüft

- 289 von 289 Projekttests grün.
- Alle 15 Türme: Landung auf der Spitze. An 4 Türmen mit echten Tasten auf den
  Absatz geklettert, an einem weiter bis zum nächsten Absatz.
- Zufallskampf an acht Orten, 7.200 Schritte: keine Fehler.
- Alles ausgeschaltet ergibt dieselbe Stadt mit gleich vielen Kollisionskörpern.
- Straßenblick 3,09 -> 2,93 Mio. Dreiecke, Zeichenaufrufe 1.131 -> 1.260.
- Bosskampf mit vier Zufallsfolgen: im Schnitt 33 s, vorher 30 s. Bosse haben dafür
  30 % mehr Leben (`WERTE.boss`), weil der Sprungangriff öfter trifft.
- Geschichte m1 bis m8 und die Nebenreihe mit SCHATTEN laufen durch (Prüf-Bot,
  Anfahrten gesetzt). Touch-Knöpfe in drei Bildschirmgrößen ohne Überlappung.
- **Nicht geprüft:** Bildrate auf echter Grafikkarte, Klang nach Gehör,
  Spielgefühl durch einen Menschen, echtes Handy, Controller.

## 6. Grafikschutz (`schutz.js`), Stand 23.12.2026

Auf einem echten Rechner ging am 23.12. die Verbindung zur Grafikkarte verloren
(weißes Bild, WebGL context lost). Die genaue Ursache ist nicht bewiesen. Gemessen
bei 1908 x 957: Original rund 520 MB Grafikspeicher, mit Bildaufbereitung rund 690.

- Bildaufbereitung aus Abschnitt 2 läuft nur noch auf der neuen Stufe „Ultra“.
  „Hoch“ (Standard) zeichnet wie das Original und braucht rund 545 MB.
- Geht die Verbindung verloren, erscheint eine Meldung, der Spielstand wird
  gesichert und das Spiel startet sparsamer (Stufe 1: mittel, Stufe 2: niedrig
  und alte Karte). `?sicher=0` oder „Hoch“ im Menü hebt das auf.

## 7. Vorschläge in Reihenfolge

Erledigt oder teilweise erledigt: 2, 3, 10 (Alarm, noch keine Dellen), 11, 12.

### Stufe 1: günstig, sofort sichtbar
1. **Mützen neu formen.** Halbkugeln von 24 bis 27 cm Breite und Tiefe sitzen
   wie Eierschalen, darunter schaut Haar hervor (`streetDetail`,
   city-visuals.js). Enger an den Kopf, Haare darunter ausblenden.
2. **Böden schärfer.** Gehweg auf 1024 mit Anisotropie 8, vier Plattenvarianten,
   Kaugummi, Flicken, Gullirand. Auf der Fahrbahn Ölspuren und Reifenabrieb.
3. **Nacht heller auf der Straße.** Lichtkreise der Laternen von 7,7 auf etwa
   12 m, dazu Scheinwerferkegel vor den Autos und rotes Bremslicht am Boden.
4. **Kahle Wände beleben.** Große einfarbige Seitenwände brauchen Regenrohre,
   Klimageräte, verblasste Wandschrift, Schmutzkante unten.
5. **Straßenmöbel nach Blick und Entfernung zeichnen.** Das schwerste Netz in
   Straßenabschnitte teilen, ab 40 m eine einfache Form.

### Stufe 2: Figuren und Fahrzeuge
6. **Zweite und dritte Detailstufe für Passanten:** 6.000 Dreiecke ab 20 m,
   1.500 ab 50 m. Fahrer und Fahrgäste immer in der leichten Stufe.
7. **Passanten mit Eigenleben im Kleinen:** Blick folgt dem Helden, Blinzeln,
   Gewicht verlagern im Stand, Handy heben, Schrecken bei Landung in der Nähe.
   Körpergröße 94 bis 106 % und eigenes Gehtempo je Person.
8. **Autos mit Federung:** Nicken beim Bremsen, Neigen in Kurven, Absacken und
   Nachfedern, wenn jemand auf dem Dach landet. `updateCar` dreht heute nur
   Räder und Lenkung.
9. **Karosserien runder:** Radläufe, Türfugen, Kotflügel. Die Hauben sind heute
   breite, ebene Flächen. Lieber drei gute Modelle als sechs kantige.
10. **Autos reagieren im Kampf:** Dellen, platzende Scheibe, Alarm, wenn ein
    Gegner dagegen fliegt.

### Stufe 3: Kampf auf neuem Niveau
11. **Ausweichkette:** perfektes Ausweichen gibt einen Wechsel zum nächsten
    Gegner mit einem Schlag, nicht nur den Konter auf denselben.
12. **Umgebung als Waffe:** Gegner gegen Auto, Laterne oder Wand schlagen ergibt
    je eine eigene Reaktion. Die Wandprüfung (`megaEchteWand`) ist schon da.
13. **Körperphysik beim K.O.:** die letzten 0,5 s des Fallens als einfaches
    Gelenkmodell statt festem Clip. Jeder Sturz sieht anders aus.
14. **Mehr Trefferclips:** Kopf links/rechts, Bauch, Bein, Rückwärtsstolpern.
    Heute trägt ein `hit`-Clip mit Neigung alles.
15. **Eigene Silhouette je Gegnerrolle.** Fünf von sieben Rollen teilen sich ein
    Modell. Breite, Haltung und Gangart unterscheiden, nicht nur Farbe.
16. **Gegner vor der Kamera ausblenden** (Raster wie bei `kamFade`), damit keiner
    das Bild verdeckt.

### Stufe 4: großer Umbau, nur bewusst
17. **Linearer Farbraum mit echten PBR-Materialien.** Technisch der richtige Weg,
    aber alle Farben und Shader müssten neu abgestimmt werden. Erst sinnvoll,
    wenn die Stufen 1 und 2 stehen.

## 8. Dazugekommen am 23.12.2026

| Datei | Inhalt | Abschalten |
|---|---|---|
| `tempo.js` | Shader einzeln vorwärmen, Figuren außerhalb des Bildes sparen | `?tempo=alt` |
| `innen.js` | Innenräume, Türen, kein Klettern an Türen und im Kampf | |
| `netz.js` | Zielmarke, Anziehen und Abspringen, Fangnetz, Wandnetz | `?netz=alt` |
| `auto.js` | Selbst fahren: Fahrphysik, Schaden, Verkehr, Anzeige | `?fahren=aus` |
| `passanten.js` | Kleidung, Muster, Statur, Zubehör, Menge, ferne Menge | `?passanten=alt` |
| `wasser.js` | Brunnen: Spiegel, Vorhang, Fontänen, Licht | |
| `symbiont.js` | Verwandlung: sechs Arme, Schlagmuster, Stacheln, Welle | |

- **Wandnetz:** `netzMauern` sucht alle Mauern in Reichweite, `netzMauer` prüft mit vier
  Strahlen, ob dort wirklich etwas zu sehen ist. Kontrolle an 133 Stellen: 70
  angenommen, davon 3 nicht sauber (zweimal zum Teil ohne Wand dahinter, einmal 1,5 m Abstand).
- **Arme:** Ansatz aus `spine`, `spine1`, `spine2`, `neck` und den Oberarmen, also mit jeder
  Haltung. Fünf Knoten je Arm, Schlauch im Shader (`FORM`). Muster in `MUSTER`: Klaue,
  Speer, Pranke, Riss, Stampfer, Sog. Welcher Angriff welches Muster nimmt, steht in
  `symMuster` (`game.js`).
- **Rechner mit Intel-Grafik:** kein Abbruch der Grafikkarte. Ladezeiten stehen in Abschnitt 9.
- **Nicht geprüft:** Fahren mit Controller und Handy, Klang nach Gehör.

## 9. Zweite Runde am 23.12.2026

| Datei | Inhalt | Abschalten |
|---|---|---|
| `verkehr.js` | Rechtsverkehr auf den Avenuen, Bögen beim Abbiegen, Blinker, Spurwechsel, Federung | `?verkehr=alt` |
| `wagen.js` | sechs neue Wagentypen, Türen, Beulen, Scheiben | `?wagen=alt` |
| `kippen.js` | Laternen, Mülleimer, Hydranten, Zäune kippen, wenn ein Wagen sie trifft | |
| `vorab.js` | holt alle Modelle ab Seitenaufruf gleichzeitig | `?vorab=aus` |
| `sicht.js`, `fern.js` | zeichnet nur Sichtbares, ferne Modelle mit weniger Dreiecken | `?sicht=alt` |
| `tempo.js` | Shader gleichzeitig statt nacheinander übersetzen | `?shader=einzeln` |
| `gegner.js` | Körperbau, Ausrüstung und Haltung je Rolle | `?gegner=alt` |
| `sturz.js` | K.O. mit Körperphysik, 16 Punkte (Verlet) | `?sturz=alt` |
| `auftrag.js` | Aufträge mit Auto und U-Bahn | `?auftrag=alt` |

- **Laden bis zum Startmenü** auf dem Rechner mit Intel-Grafik: 12,4 bis 13,6 s, mit dem
  alten Shader-Weg 17,4 s. Der erste Aufruf direkt nach einem Upload brauchte 17,3 s.
- **Dreiecke je Bild** an fünf Stellen: 2,76 auf 1,43 Mio., 2,52 auf 1,42, 2,28 auf 1,08,
  2,79 auf 1,62, 1,21 auf 0,31. Die Bilder weichen in höchstens 0,16 % der Bildpunkte ab.
- **Verwandlung:** `wandBeine` setzt die Arme beim Klettern an die Wand, `L.griff` legt sie
  um gepackte Gegner. Packen, Schleudern und Niederschmettern in `symPacken` bis
  `symGriffEnde` (`game.js`).
- **Aufträge:** `strecke` sucht einen freien Weg auf dem Straßenraster, `steuern` und
  `faehrtWeg` lenken mit derselben Fahrphysik wie beim Helden. `zeuge`: zwei Wagen der Gang
  verfolgen und rammen. `rtw`: zwei Straßensperren auf dem Weg. `kuehl`: schnelles
  Schwingen, harte Landungen und Treffer schaden dem Koffer.
- **Werkzeuge:** `tools/figuren-schlank.py`, `tools/netz-schlank.mjs`, `tools/fernmodelle.mjs`.
- **Nicht geprüft:** Bildrate beim Spielen auf echter Grafikkarte, Fahren mit Controller und
  Handy, Klang nach Gehör. Die Aufträge hat bisher nur ein Testprogramm gespielt, kein
  Mensch. Den Weg von der Straße zum Bahnsteig ist es dabei nicht gelaufen.

## 10. Dritte Runde: neun Punkte (23.12.2026, abends)

| Datei | Inhalt | Abschalten |
|---|---|---|
| `licht.js` | eine Lichtkarte für alle Laternen, Ampelmasten und Läden | `?licht=alt` |
| `westufer.js` | Promenade, Fluss, vier Piers, Rummel, Trainingspier | `?ufer=alt` |
| `uebung.js` | neun Übungen mit Tastenanzeige | `?uebung=aus` |
| `finisher.js` | fünf weitere Finale mit Greifen, Ausbruch bei der Verwandlung | `?finisher=alt` |
| `stapel.js`, `figuren.js` | gleiche Häuser und ferne Figuren gemeinsam zeichnen | `?stapel=alt`, `?figuren=alt` |
| `formen.js` | gleicher Bauplan für alle Passanten, Autos und Gegner | `?formen=alt` |

- **Bildrate** auf dem Rechner mit Intel-Grafik (1920 x 957): im Stand 19 auf 28,4, im
  Sprint 35,9 Bilder je Sekunde. Rechenzeit je Bild 19,3 auf 13,9 ms.
- **Helligkeit** des Bodens bei Nacht (untere Bildhälfte): 27 auf 48 bis 93 von 255.

## 11. Vierte Runde: Befunde aus zwei Videos des Spielers (24.12.2026)

Beide Videos zeigen echtes Spielen auf 3392 x 1314 mit Grafik Ultra. Rund 27 von 30
Videobildern je Sekunde sind neu, an der Bildrate lag es dort also nicht.

| Gesehen | Geändert |
|---|---|
| Held nachts kaum zu erkennen | eigenes Formlicht im Shader (`lichtsaum`) |
| alle wirken wie ausgeschnitten, nichts unter den Füßen | Kontaktflecken jetzt auch bei vollen Schatten, sobald es dunkel wird |
| Hände am Kopf in der Kampfhaltung | `halteDeckung(..., stand)`: Fäuste vor dem Kinn |
| Gegner warten auf den Zehenspitzen | `kampfBeine` auch für wartende Gegner im Umkreis von 9 m |
| neue Figuren stehen kurz mit ausgebreiteten Armen da | allererste Bewegung ohne Überblendung |
| rote Klötze und riesige Rauten über Gegnern | `klar.js`: Zeichen mit Obergrenze nah an der Kamera |
| Gegner und Schirme verdecken den Helden | Fragmente vor dem Helden werden gerastert (`FIGUR_NAH`) |
| Passanten laufen im Kampf mit | `kampfRing` hält einen Kreis frei |
| fremde Bande und Leute auf dem Trainingspier | `trainingFrei` |
| Anzeige winzig | `--hz` wächst mit dem Fenster, dazu eine Einstellung |
| Auftragssäule wie eine rote Wand | weiche, leuchtende Säule (`KLAR.saeule`) |
| Hochhäuser wie Schachbretter | Fenster verschieden hell, dunkle spiegeln den Himmel |
| Lichtstreifen quer über den Fluss | Spiegelung läuft vom Ufer auf den Betrachter zu |
| Teich als türkise Scheibe, Figuren stehen darauf | Wellen, Spiegelung, man steht bis zu den Waden darin |
| Betonsplitter auf Holz und Matte | dort nur noch Staub |

`?klar=alt` schaltet Zeichen, Durchsicht, Säulen, Teich und Anzeigegröße zurück.

## 12. Nächste Vorschläge

1. Bildrate auf schwächeren Rechnern: unbenannte Einzelteile zusammenfassen, geparkte Wagen
   in der Ferne vereinfachen.
2. Fahren mit Controller und Handy prüfen, Klang nach Gehör abstimmen.
