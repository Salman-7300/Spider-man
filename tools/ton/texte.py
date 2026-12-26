"""Alles, was im Spiel gesprochen wird. Schluessel ist der Text selbst: steht er als „…“ in einer Sprechblase
oder im Film, spricht ihn die passende Stimme. Dazu Sprueche der Helden nach Anlass."""
HELDEN = {
 'haupt': {
  'kampf': ['Ist das hier die Schlange für Prügel?', 'Okay, wer will zuerst?', 'Ihr hättet heute im Bett bleiben sollen.', 'Na dann, aufwärmen!'],
  'kombo': ['Und noch einer!', 'Ich habe heute einen Lauf!', 'Nicht einschlafen, Leute!'],
  'netz': ['Schön hängen bleiben!', 'Einmal einpacken, bitte!'],
  'fokus1': ['Achtung, das wird wehtun!', 'Und jetzt alle zusammen: Autsch!'], 'fokus2': ['Alle mal herkommen!'],
  'zorn': ['Jetzt habt ihr mich wütend gemacht.'], 'knapp': ['Autsch. Das gibt einen blauen Fleck.', 'Okay, das hat gesessen.'],
  'sieg': ['Und Feierabend!', 'Die Nachbarschaft sagt Danke.', 'Bitte ordentlich in einer Reihe warten.'],
  'gruss': ['Kein Ding!', 'Pass auf dich auf!', 'Immer gern!'], 'selfie': ['Und jetzt lächeln!'], 'autogramm': ['Für wen darf es sein?'], 'abklatschen': ['Hoch die Hand!'],
  'film': ['Zusammen.']},
 'kobalt': {
  'kampf': ['Ziele erfasst.', 'Ihr habt genau eine Chance zu gehen.', 'Systeme bereit. Ich auch.', 'Abstand halten wäre jetzt klug.'],
  'kombo': ['Präzise wie ein Uhrwerk.', 'Genau nach Plan.', 'Leistung steigt.'],
  'raketen': ['Raketen frei!', 'Ausweichen ist zwecklos.'], 'fokus1': ['Volle Leistung, auf einen Punkt!'], 'fokus2': ['Kopf runter, es regnet!'], 'kern': ['Kern bei hundert Prozent. Feuer!'], 'drohne': ['Drohne, sieh dich um.', 'Mal sehen, wer da wartet.'],
  'knapp': ['Panzerung kritisch. Das merke ich mir.', 'Schadensbericht später.'], 'sieg': ['Einsatz beendet.', 'Kaum ein Kratzer im Lack.', 'Gebiet gesichert.'],
  'gruss': ['Gern geschehen.', 'Bleiben Sie wachsam.', 'Bitte die Rüstung nicht anfassen.'], 'selfie': ['Das Visier spiegelt. Egal, lächeln.'], 'autogramm': ['Mit Handschuhen schreibt es sich schlecht.'], 'abklatschen': ['Vorsicht, Metall.'],
  'film': ['Zusammen.', 'BOLLWERK. Komm zu mir.', 'Gute Arbeit. Ab nach Hause.']},
 'orkan': {
  'kampf': ['Der Wind hat euch verraten.', 'Kommt! Ich habe den ganzen Himmel dabei.', 'Hört ihr das Grollen? Das bin ich.'],
  'kombo': ['Der Sturm wird stärker!', 'Weiter! Ich werde gerade erst wach.'], 'speer': ['Flieg!', 'Triff!'], 'teleport': ['Hinter dir.', 'Zu langsam.'], 'fokus1': ['Himmel, falle!'], 'fokus2': ['Tanzt im Wind!'], 'sturm': ['Gewitter, zu mir!'],
  'knapp': ['Ein Kratzer. Mehr nicht.'], 'sieg': ['Nach dem Sturm wird es still.', 'Geht nach Hause.'],
  'gruss': ['Sei unbesorgt.', 'Der Regen meint es gut mit dir.', 'Halt mich nicht zu lange auf.'], 'selfie': ['Was tut dieses kleine Ding?'], 'autogramm': ['Mein Name braucht kein Papier. Na gut.'], 'abklatschen': ['Fester!'],
  'film': ['Zusammen.', 'Steh auf. Der Große gehört nicht dir allein.', 'Zusammen?', 'Jetzt!', 'Nicht schlecht für jemanden, der an Fäden hängt.', 'Nicht schlecht für einen Mann aus Blech.', 'Nicht schlecht für jemanden mit einem Bogen.', 'Der Große gehört nicht dir allein.', 'Orkan. Reden können wir später.', 'Er wankt. Nicht nachlassen!', 'Jetzt. Zusammen!', 'Dein Turm hat Platz für zwei. Ich komme vorbei.']},
 'sehne': {
  'kampf': ['Ich sehe euch schon eine Weile.', 'Lauft. Ich mag bewegliche Ziele.', 'Leise sein war noch nie eure Stärke.'],
  'kombo': ['Einer nach dem anderen.', 'Ruhig atmen. Weiter.'], 'spreng': ['Vorsicht, der knallt.'], 'fokus1': ['Ein Atemzug. Ein Pfeil.'], 'fokus2': ['Vorsicht, der knallt.'], 'hagel': ['Schaut nach oben.'], 'rauch': ['Und weg.'], 'horch': ['Still. Ich höre euch.'],
  'knapp': ['Zu nah. Viel zu nah.'], 'sieg': ['Kein Pfeil verschwendet.', 'Still. So mag ich die Stadt.'],
  'gruss': ['Geh nur. Ich passe auf.', 'Kein Wort über mein Versteck.', 'Bleib im Licht.'], 'selfie': ['Nur eins. Und ohne Blitz.'], 'autogramm': ['Für dich? Also gut.'], 'abklatschen': ['Na schön.'],
  'film': ['Zusammen.', 'Auf die Beine. Er blinzelt gleich.', 'Links oder rechts?', 'Halt ihn still!', 'Du bist laut. Aber du triffst.', 'Er blinzelt immer, bevor er verschwindet.', 'Sehne. Ich halte dir den Rücken frei.', 'Noch zwei, drei gute Treffer!', 'Halt ihn still. Jetzt!', 'Ich nehme das Zimmer mit der besten Sicht.', 'Ich mache dir Licht. Dann schlag zu!', 'Licht!']}}
HELDEN['basalt'] = {
  'kampf': ['Ich zähle bis drei. Eins. Drei!', 'Ihr habt euch den Falschen ausgesucht.', 'Kommt ruhig alle auf einmal.', 'Das wird laut.'],
  'kombo': ['Ich bin gerade erst warm geworden!', 'Noch mehr? Gern!'], 'stampf': ['Festhalten!'], 'wurf': ['Fang!', 'Der war gerade frei.'], 'fokus1': ['Und jetzt der ganze Berg!'], 'fokus2': ['Die Erde hört auf mich.'], 'sprung': ['Achtung, da unten!'], 'haut': ['Hart wie Stein.'],
  'knapp': ['Da ist ein Riss. Na und?'], 'sieg': ['So. Feierabend.', 'Wer räumt das jetzt auf?', 'Und keiner sagt Danke.'],
  'gruss': ['Vorsichtig drücken.', 'Schön hast du es hier.', 'Halt dich an mir fest.'], 'selfie': ['Passe ich da überhaupt drauf?'], 'autogramm': ['Der Stift ist abgebrochen. Tut mir leid.'], 'abklatschen': ['Ganz sanft. Versprochen.'],
  'film': ['Zusammen.', 'Lass das Haus in Ruhe. Da wohnen Leute.', 'Du links, ich mitten durch?', 'Jetzt du!', 'Du triffst gut. Für jemanden, der so dünn ist.', 'Du triffst gut. Für eine Blechbüchse.', 'Du triffst gut. Für jemanden mit Zahnstochern.', 'Du triffst gut. Für jemanden aus heißer Luft.', 'Er wackelt schon. Weiter!', 'Zusammen. Jetzt!', 'Bei dir oben ist noch ein Zimmer frei? Mit starkem Boden?']}
# Mehr Abwechslung bei Begegnungen und beim Helfen. Wird zu den Spruechen oben dazugelegt.
MEHR = {
 'haupt': {
  'kampf': ['Hallo zusammen! Störe ich gerade?', 'Wir können das auch wie Erwachsene klären. Nein? Schade.', 'Ich hatte gerade noch so gute Laune.'],
  'kombo': ['Links, rechts, und noch mal von vorne!', 'Wer zählt eigentlich mit?'], 'netz': ['Bleib da, ich komme gleich wieder.'], 'zorn': ['So. Jetzt reicht es mir aber.'], 'knapp': ['Uff. Kurz durchatmen.'], 'sieg': ['War noch was? Nein? Gut.', 'So, wo war ich stehen geblieben?'],
  'gruss': ['Na, alles klar bei dir?', 'Schöner Tag heute, oder?', 'Hey! Coole Jacke übrigens.', 'Grüß dich! Ich muss gleich weiter.', 'Mach keinen Unsinn. Das ist mein Job.', 'Hi! Weißt du zufällig, wo es hier gute Pizza gibt?', 'Ich wohne quasi um die Ecke. Also, oben um die Ecke.'],
  'selfie': ['Moment, meine Haare! Ach nein, Maske. Alles gut.', 'Von links bitte, das ist meine Schokoladenseite.', 'Hab ich jetzt geblinzelt? Sieht man ja nicht.', 'Schick mir das, ja? Ach so, ich habe gar keine Tasche.', 'Eins, zwei, drei, Käsekuchen!'],
  'autogramm': ['Oh, ein Autogramm? Von mir? Klar!', 'Mein Stift, dein Stift? Dein Stift.', 'So, bitte. Kann man sogar fast lesen.', 'Ich übe die Unterschrift seit der dritten Klasse.', 'Bitte nicht im Internet verkaufen. Oder doch, dann aber teuer.'],
  'abklatschen': ['Zack! Der saß!', 'Oh, du hast ja richtig Kraft!', 'Einschlagen, na los!', 'Und noch mal für die Kamera.', 'Aua. Nein, Spaß.'],
  'rettung': ['Hab dich! Nicht nach unten schauen.', 'Alles gut, ich lass dich nicht los.', 'Festhalten, wir nehmen die Abkürzung!'], 'unten': ['So. Fester Boden. Schön, oder?', 'Nächstes Mal lieber die Treppe nehmen.'],
  'unfall': ['Kopf weg, ich mach die Tür auf!', 'Ganz ruhig, ich hol dich da raus.', 'Kannst du laufen? Komm, stütz dich auf mich.'], 'feuer': ['Heiß hier! Das haben wir gleich.', 'Netz drauf, Deckel zu.'], 'hilfe': ['Du machst das super. Weiter atmen.', 'Der Krankenwagen ist gleich da, versprochen.'],
  'alltag': ['Ich liebe diese Aussicht.', 'Irgendwo riecht es nach Waffeln.', 'Habe ich eigentlich den Herd ausgemacht?', 'Eine ruhige Minute. Dass es so etwas noch gibt.', 'Ich sollte mal wieder Mama anrufen.']},
 'kobalt': {
  'kampf': ['Ich habe das durchgerechnet. Es geht nicht gut aus für euch.', 'Sie stehen in meiner Schusslinie. Alle.'], 'kombo': ['Das war erst der Testlauf.', 'Und das ganz ohne Automatik.'], 'raketen': ['Bitte nicht füttern.'], 'drohne': ['Flieg los, Kleine.'], 'knapp': ['Das zahlt keine Versicherung.'], 'sieg': ['Sieben Minuten schneller als geplant.', 'Schicken Sie die Rechnung an mich.'],
  'gruss': ['Guten Tag. Schöne Schuhe.', 'Sie haben meine Nummer nicht. Und das bleibt auch so.', 'Ja, sie ist echt. Nein, Sie dürfen nicht damit fliegen.', 'Ich habe zwei Minuten. Eine ist schon um.', 'Freut mich. Wirklich. Man hört es nur nicht.', 'Trinken Sie genug Wasser. Sagt mein Bordcomputer.', 'Weitergehen, bitte. Oder stehen bleiben. Ganz wie Sie möchten.'],
  'selfie': ['Halten Sie das Telefon höher. Noch höher. So.', 'Ich könnte Ihnen auch eins in viel besser schicken.', 'Lächeln Sie. Einer von uns muss es ja tun.', 'Das Licht ist schlecht. Moment. Jetzt ist es gut.', 'Bitte ohne Filter. Ich brauche keinen.'],
  'autogramm': ['Mit Seriennummer oder ohne?', 'Die Unterschrift ist fälschungssicher. Ich nicht.', 'Für Ihre Tochter? Natürlich. Für Ihre Tochter.', 'Den Stift hätte ich gerne wieder.', 'Kobalt mit K. Das wird oft falsch gemacht.'],
  'abklatschen': ['Sanft, bitte. Das sind achtzig Kilo Metall.', 'Ich regle die Kraft herunter. So.', 'Gute Technik. Fast wie berechnet.', 'Keine Sorge, der Handschuh ist desinfiziert.', 'Das kam jetzt überraschend. Aber gut.'],
  'rettung': ['Ich habe Sie. Bitte nicht strampeln.', 'Wir landen in fünf Sekunden. Oder in vier.', 'Festhalten. Aber nicht am Triebwerk.'], 'unten': ['Danke, dass Sie mit mir geflogen sind.', 'Unten angekommen. Ganz ohne Rechnung.'],
  'unfall': ['Augen zu, ich schneide das Schloss auf.', 'Der Wagen ist hin. Sie zum Glück nicht.', 'Nicht bewegen. Ich mache das von außen.'], 'feuer': ['Löschschaum läuft.', 'Dreihundert Grad. Das hatte ich schon schlimmer.'], 'hilfe': ['Puls ist stabil. Das wird wieder.', 'Hilfe ist unterwegs. Ich habe ihr Grün geschaltet.'],
  'alltag': ['Akku bei zweiundachtzig Prozent. Reicht.', 'Von hier oben sieht sogar der Stau hübsch aus.', 'Ich müsste dringend das linke Knie ölen.', 'Kaffee. Ich hätte einen Becherhalter einbauen sollen.', 'Keine Auffälligkeiten. Verdächtig.']},
 'orkan': {
  'kampf': ['Ihr wollt wirklich Regen? Bitte sehr.', 'Ich habe schon Berge kleiner gemacht als euch.'], 'kombo': ['Hört ihr den Donner? Der lacht mit.'], 'speer': ['Finde ihn!'], 'knapp': ['Gut. Endlich ein Gegner.', 'Ah. Der war gut gezielt.'], 'sieg': ['Setzt euch. Der Boden ist noch warm.', 'Und jetzt habe ich Hunger.'],
  'gruss': ['Ich grüße dich, kleiner Mensch.', 'Zieh dich warm an. Es kommt Wind auf.', 'Du hast ein gutes Gesicht. Lauf nicht so krumm.', 'Morgen wird es schön. Ich habe das geregelt.', 'Was steht ihr alle an diesen bunten Lampen und wartet?', 'Sag deiner Mutter, der Sturm lässt grüßen.', 'Hast du etwas zu essen dabei? Nein? Schade.'],
  'selfie': ['Soll ich blitzen? Ich kann das.', 'Da drin bin ich? So klein?', 'Halt still. Der Wind macht mir die Haare.', 'Noch einmal. Diesmal schaue ich grimmig.', 'Früher hat man dafür einen Maler geholt.'],
  'autogramm': ['Ich schreibe selten. Meistens in Fels.', 'So. Drei Striche und ein Blitz. Das bin ich.', 'Papier. Es wird nass werden.', 'Dein Name zuerst. Dann meiner.', 'Verlier es nicht. Ich merke mir so etwas.'],
  'abklatschen': ['Ha! Ein Händedruck wie ein Donnerschlag!', 'Nicht zögern. Schlag ein!', 'Deine Hand kribbelt jetzt. Das geht vorbei.', 'So grüßt man bei uns im Norden!', 'Stark! Aus dir wird noch etwas.'],
  'rettung': ['Der Wind trägt dich. Vertrau ihm.', 'Fall ruhig. Ich lasse dich nicht landen.', 'Mach die Augen auf! So schön siehst du es nie wieder!'], 'unten': ['Da hast du deine Erde zurück.', 'Und das nächste Mal springst du freiwillig.'],
  'unfall': ['Geh von der Tür weg. Es blitzt gleich.', 'Diese Blechkisten taugen nichts.', 'Komm heraus. Die Luft hier draußen ist besser.'], 'feuer': ['Regen! Hierher!', 'Feuer gegen Himmel. Rate, wer gewinnt.'], 'hilfe': ['Schmerz geht vorbei. Du bleibst.', 'Atme mit dem Wind. Ein. Und aus.'],
  'alltag': ['Es riecht nach Regen. Gut.', 'Diese Stadt schläft nie. Ich auch nicht.', 'So viele Lichter. Man sieht die Sterne nicht mehr.', 'Der Wind dreht auf Nordwest.', 'Ich vermisse das Meer.']},
 'sehne': {
  'kampf': ['Sechs von euch. Ich habe genug Pfeile.', 'Ihr steht genau richtig. Danke.'], 'kombo': ['Das war der leichte Teil.'], 'knapp': ['Das wird eine Narbe. Noch eine.'], 'sieg': ['Ich hole nur schnell meine Pfeile.', 'Erledigt. Und keiner hat etwas gesehen.'],
  'gruss': ['Du hast mich gesehen? Respekt.', 'Hallo. Geh lieber auf der hellen Seite.', 'Ich kenne dich. Du nimmst immer den Bus um acht.', 'Hübscher Hund. Du auch.', 'Rede leiser. Ich höre alles.', 'Ich bin nicht hier. Verstanden?', 'Schönen Abend. Schließ dein Fenster heute Nacht.'],
  'selfie': ['Von schräg oben. Vertrau mir, ich kenne mich mit Winkeln aus.', 'Du zitterst. Halt den Atem an, dann abdrücken.', 'Das bleibt unter uns. Und unter deinen Freunden.', 'Schnell, bevor ich es mir anders überlege.', 'Ich lächle doch. So sieht das aus.'],
  'autogramm': ['Hier. Und verrate keinem, dass ich nett bin.', 'Meine Schrift ist schlechter als mein Schuss.', 'Ich könnte es dir auch an die Wand schießen.', 'Nur der Name. Mehr musst du nicht wissen.', 'Bitte. Pass gut darauf auf.'],
  'abklatschen': ['Okay. Aber nur einmal.', 'Guter Schlag. Ruhige Hand.', 'Vorsicht, die Finger brauche ich noch.', 'Das bleibt aber unser Geheimnis.', 'Getroffen. Genau in die Mitte.'],
  'rettung': ['Das Seil hält. Meine Seile halten immer.', 'Schau zu mir. Nur zu mir. Gut.', 'Einmal tief einatmen. Und los.'], 'unten': ['Siehst du? War gar nicht so hoch.', 'Geh nach Hause und trink einen Tee.'],
  'unfall': ['Die Tür klemmt. Rück ein Stück zur Seite.', 'Ich habe dich. Langsam, ganz langsam.', 'Schau mich an. Wie viele Finger? Gut.'], 'feuer': ['Schaumpfeil. Zurück!', 'Ein Schuss genügt.'], 'hilfe': ['Ruhig. Druck auf die Stelle. Genau so.', 'Die Sanitäter sind zwei Straßen weiter. Ich höre sie.'],
  'alltag': ['Drei Tauben, zwei Katzen, kein Ärger.', 'Von hier hätte ich freie Sicht. Auf alles.', 'Der Wind steht gut.', 'Jemand kocht Curry. Vierter Stock, links.', 'Ruhe. Gleich passiert wieder etwas.']},
 'basalt': {
  'kampf': ['Setzt euch hin, dann tut es nicht weh.'], 'kombo': ['Nicht drängeln, jeder kommt dran!'], 'knapp': ['Oh. Das hat gekitzelt.'], 'sieg': ['Ich fege das nachher weg.', 'Ist noch alles heil? Fast alles?'],
  'gruss': ['Na, Kleiner? Alles gut?', 'Oh, Entschuldigung. Stand ich auf deinem Fuß?', 'Grüß dich! Ich wollte nur mal gucken.', 'Nicht erschrecken. Ich bin nur groß.', 'Du bist ja nett. Bleib so.', 'Weißt du, ob der Gehweg mich aushält?', 'Hallo! Kommst du an die Klingel? Ich bin zu dick dafür.'],
  'selfie': ['Ich mach mich klein. Moment. Kleiner geht nicht.', 'Du musst weiter weg. Noch weiter. Siehst du mich ganz?', 'Oh, das bin ja ich! Schön!', 'Soll ich dich hochheben? Von oben sieht man mehr.', 'Ich blinzle immer. Mach lieber zwei.'],
  'autogramm': ['Hast du einen dickeren Stift?', 'Ich drücke nur meinen Daumen drauf, ja?', 'So. Oh. Jetzt ist der Tisch auch unterschrieben.', 'Mein Name ist kurz. Zum Glück.', 'Bitte schön. Nicht schwer tragen.'],
  'abklatschen': ['Nur mit einem Finger, ja?', 'Uh, du bist aber stark!', 'Ganz vorsichtig. So. Lebst du noch?', 'Hoppla. Alles dran?', 'Noch mal! Das macht Spaß!'],
  'rettung': ['Komm auf meinen Arm. Da ist Platz.', 'Ich hab dich. Du wiegst ja gar nichts.', 'Nicht erschrecken, es rumst gleich.'], 'unten': ['So. Und jetzt iss was, du bist ganz dünn.', 'Da wären wir. Der Boden hat gehalten!'],
  'unfall': ['Ich nehme mal kurz die Tür ab.', 'Oh. Das war gar nicht verschlossen.', 'Rauskommen, Kleiner. Das Auto wird heiß.'], 'feuer': ['Einmal pusten. Oder zwei Mal treten.', 'Aus. Aus! Braves Feuer.'], 'hilfe': ['Nicht weinen. Ich bleibe hier sitzen, bis jemand kommt.', 'Das wird wieder. Ich war auch schon mal kaputt.'],
  'alltag': ['Ich habe Hunger. Schon wieder.', 'Schöne Häuser. Nicht dagegen lehnen, hat sie gesagt.', 'Eine Ente! Schau mal, eine Ente!', 'Wer hat denn die Türen so niedrig gebaut?', 'Heute noch gar nichts kaputt gemacht.']}}
for _v, _d in MEHR.items():
    for _a, _l in _d.items(): HELDEN[_v].setdefault(_a, []).extend(_l)
# Eigene Auftraege je Held (heldenauftrag.js): Die Zeile steht dort im selben Wortlaut
AUFTRAG = {
 'haupt': ['Eine Katze. In einem Ballonkorb. Klar, warum auch nicht.', 'Halt durch, Mimi, ich komme!', 'Hab dich! Nicht kratzen. Bitte nicht kratzen.', 'Einmal Katze, einmal Ballon, beides ganz geblieben.', 'Das hängt da oben aber ziemlich schief.', 'Eins sitzt. Noch drei.', 'Zwei. Halbzeit.', 'Drei. Bloß nicht niesen.', 'Und fest! Da wackelt nichts mehr.', 'Oh nein. Nein, nein, nein!'],
 'kobalt': ['Vier Drohnen, alle gestohlen. Und zwar von mir.', 'Eine weniger.', 'Die habe ich selbst gebaut. Das tut jetzt weh.', 'Luftraum sauber.', 'Die Kapsel ist zu schnell. Ich fange sie ab.', 'Ich habe sie. Voller Gegenschub!', 'Langsam. Ganz langsam.', 'Gelandet. Und nicht einmal die Farbe ist ab.', 'Das war nicht der Plan.'],
 'orkan': ['Dunkelheit? In meiner Stadt?', 'Wach auf, kleine Lampe!', 'Noch zwei Kästen.', 'So. Jetzt findet jeder nach Hause.', 'Drei Dächer brennen. Ich bringe den Regen.', 'Trink, Feuer. Trink.', 'Weiter. Der Wind trägt die Funken.', 'Aus. Und die Blumen freuen sich auch.', 'Ich war zu langsam. Das vergesse ich nicht.'],
 'sehne': ['Sechs Wachen. Keine darf einen Laut machen.', 'Einer.', 'Weiter. Leise.', 'Sie haben mich gesehen. Also gut, dann eben laut.', 'Niemand hat etwas gehört.', 'Drei Zünder. Wenig Zeit. Ruhig bleiben.', 'Erster.', 'Zweiter. Ich höre den letzten noch ticken.', 'Stille. Endlich.', 'Zu spät. Verdammt.'],
 'basalt': ['Eingestürzt? Ich schau mal rein.', 'Ich halte das. Geht! Schnell!', 'Puh. Das war schwerer als gedacht.', 'Alle draußen? Dann lass ich jetzt los.', 'Das schiebe ich schnell zur Seite.', 'Oh je. Das tut mir leid.']}
for _v, _l in AUFTRAG.items(): HELDEN[_v]['auftrag'] = _l
# Ein freigeschalteter Held kommt auf Zuruf in die freie Stadt: Ankunft, nichts los, Sieg, Abschied
FREI = {
 'haupt': {'kommt': ['Habt ihr ohne mich angefangen?', 'Platz da, ich komme!'], 'ruhig': ['Hier ist ja gar nichts los. Schön!'], 'sieg': ['Gutes Team. Wirklich gutes Team.'], 'geht': ['Ich muss los. Mein Abendessen wird kalt!']},
 'kobalt': {'kommt': ['Unterstützung trifft ein.', 'Ich übernehme die Luft.'], 'ruhig': ['Keine Ziele. Ich begleite dich ein Stück.'], 'sieg': ['Sauber erledigt.'], 'geht': ['Ich fliege zurück. Der Akku ist fast leer.']},
 'orkan': {'kommt': ['Du rufst, der Sturm kommt.', 'Wer wagt es?'], 'ruhig': ['Kein Kampf? Dann gehen wir eben spazieren.'], 'sieg': ['Das war kaum ein Windhauch.'], 'geht': ['Ruf mich, wenn es wieder donnern soll.']},
 'sehne': {'kommt': ['Ich war schon die ganze Zeit hier.', 'Sag mir, wen zuerst.'], 'ruhig': ['Ruhig heute. Genau so mag ich es.'], 'sieg': ['Sechs Pfeile, sechs Treffer.'], 'geht': ['Ich bin wieder oben auf den Dächern.']},
 'basalt': {'kommt': ['Wer hat hier Streit bestellt?', 'Geht zur Seite. Jetzt komme ich.'], 'ruhig': ['Kein Ärger? Dann setze ich mich kurz.'], 'sieg': ['Die stehen so schnell nicht wieder auf.'], 'geht': ['Ich geh dann. Hoffentlich hält die Treppe.']}}
NAMEN = ['Salto!', 'Da ist Salto!', 'Danke, Salto!', 'Kobalt!', 'Orkan!', 'Sehne!', 'Basalt!']
BOSSE = {
 'abriss': {'film': ['Dieses Viertel steht mir im Weg.', 'Alles fällt irgendwann um.'], 'kampf': ['Ich mache alles platt!', 'Weg mit dem alten Kram!', 'Stahl bricht jeden Knochen!', 'Du bist der Nächste!'], 'getroffen': ['Meine Hydraulik!'], 'ende': ['Die Bagger kommen trotzdem.']},
 'enforcer': {'film': ['Du stehst mir im Weg.', 'Zeit zu schlafen, Kleiner.'], 'kampf': ['Ist das alles?', 'Bleib liegen!', 'Ich breche dich in zwei Hälften!', 'Mich hält keiner auf!'], 'getroffen': ['Das wirst du bereuen!'], 'ende': ['Das ist noch nicht vorbei.']},
 'schatten': {'film': ['Du hättest wegsehen sollen.', 'Ganz still jetzt.'], 'kampf': ['Hinter dir.', 'Du schlägst ins Leere.', 'Hörst du mich atmen?', 'Die Dunkelheit gehört mir.'], 'getroffen': ['Nicht das Licht!'], 'ende': ['Schatten sterben nicht.']}}
# Passanten: alle Stimmen fuer das Haeufige, zwei (Mann, Frau) fuer den Rest
OFT = ['Hallo!', 'Schönen Tag noch!', 'Weiter so!', 'Danke, dass du aufpasst!', 'Hilfe!', 'Weg hier!', 'Vorsicht!', 'Wahnsinn!', 'Da oben! Siehst du das?', 'Hey, pass doch auf!']
SONST = ['Danke! Das war knapp.', 'Du hast mir das Leben gerettet!', 'Ruft die Polizei!', 'Das gibt es doch nicht!', 'Taxi!', 'Ja, ich bin gleich da.', 'Nein, ich stehe noch an der Ampel.', 'Endlich Feierabend.', 'Wo bleibt denn der Bus?', 'Entschuldigung, darf ich mal?', 'Einen Kaffee, bitte.', 'Lass mich in Ruhe!',
 'Oh mein Gott!', 'Ruft einen Krankenwagen!', 'Hat das jemand gesehen?', 'Das ist er! Lauft!', 'Bleib weg von mir!', 'Schäm dich!', 'So einen brauchen wir nicht!', 'Verschwinde!', 'Hey! Hast du kurz Zeit?', 'Das glaubt mir keiner!', 'Du bist mein Held!', 'Mein Ballon! Kannst du ihn holen?', 'Meine Katze kommt da oben nicht mehr runter!',
 'Jaaa!', 'Beste Stadt der Welt!', 'Danke für alles!', 'Schön, dich zu sehen!', 'Pass auf dich auf!', 'Hallo, Held!', 'Das hänge ich mir an die Wand!', 'Danke. Jetzt geht es wieder.', 'Puh. Gut, dass du da bist.', 'Na gut. Mach es besser.', 'Jeder verdient eine zweite Chance.', 'Spar dir das.', 'Taten zählen, keine Worte.', 'Du bist ein Schatz! Komm, Mimi.', 'Danke! Danke! Danke!',
 'Da oben fliegt er! Bitte hol ihn!', 'Mimi sitzt da oben auf dem Dach!', 'Hier ist alles ruhig. Zum Glück.', 'Haltet den Dieb!', 'Du hast sie! Danke!', 'Meine Tasche! Danke, Held!', 'Da ist alles noch drin. Danke!', 'Er mag dich!', 'Für dich spiel ich noch eins!', 'Danke! Das nächste Stück ist deins.', 'Ein Held mit Taktgefühl!', 'Der fährt ja wie ein Verrückter!', 'Und so einer will uns beschützen?', 'Das habe ich gefilmt!', 'Pass doch auf!']
# Neu: am Unfall, bei der Feuerwehr, mehr Alltag
SONST += ['Ich komme nicht raus! Die Tür klemmt!', 'Da brennt es! Ruft die Feuerwehr!', 'Der ist einfach weitergefahren!', 'Sind alle draußen?', 'Zurückbleiben, bitte! Wir löschen hier.', 'Danke. Ich dachte schon, das war es.', 'Mir geht es gut. Nur der Kopf brummt.', 'Zum Glück ist keinem etwas passiert.',
 'Hast du das Wetter gesehen? Schirm vergessen.', 'Nein, Mama, ich esse genug.', 'Ich schwöre dir, der ist gerade über mich drüber geflogen.', 'Zehn Minuten Verspätung. Wie immer.', 'Warte kurz, ich verstehe dich ganz schlecht.', 'Kannst du Milch mitbringen?', 'Schau mal, da oben auf dem Dach!', 'Ist der echt?', 'Das ist ja mal ein Anzug.', 'Komm, wir müssen weiter.']
# Vorspann (intro.js) und Einstieg, Wechsel mitten im Kampf, Doppelschlag, die Gegnerin REFLEX
INTRO = {
 'haupt': ['Acht Millionen Leute. Und irgendwer macht immer Ärger.', 'Da ist es schon.', 'Ich liebe meinen Arbeitsweg!', 'Guten Abend! Gibt es dafür einen Kassenzettel?', 'Okay. Das sind doch ein paar mehr als gedacht.', 'Und dir den Auftritt verderben?', 'Du links, ich rechts?', 'Eine Stadt, zwei Verrückte. Das kann ja was werden.',
  'Also los. Einmal um den Block.', 'So fühlt sich Fliegen an. Fast.', 'Da unten sucht jemand Streit. Na, den kann er haben.', 'Nicht getroffen. Schade, was?', 'Läuft doch. Die Stadt gehört uns.'],
 'kobalt': ['Du hättest auch einfach anrufen können.', 'Ich nehme beide Seiten.', 'Gern geschehen. Wieder einmal.', 'Ich zähle zwölf. Für jeden sechs.', 'Zwei? Schau mal nach oben.'],
 'basalt': ['Ihr wolltet Stein. Hier.', 'Alle raus? Gut. Er war schwer.'],
 'g1': ['Der schon wieder! Schnappt ihn euch!'], 'g3': ['Da kommt noch einer!']}
WECHSEL = {
 'haupt': ['Ich übernehme!', 'Platz da, jetzt ich!', 'Fliegender Wechsel!'], 'kobalt': ['Ich übernehme ab hier.', 'Ablösung ist da.', 'Wechsel bestätigt.'], 'orkan': ['Mach Platz für den Sturm!', 'Jetzt bin ich dran.', 'Ruh dich aus, Freund.'],
 'sehne': ['Meine Runde.', 'Geh in Deckung. Ich mache weiter.', 'Ich habe sie im Blick.'], 'basalt': ['Lass mich mal!', 'Ich bin dran, ich bin dran!', 'Geh ruhig. Ich halte sie auf.']}
DUO = {'haupt': ['Doppelpack!', 'Halt ihn fest, ich komme!'], 'kobalt': ['Auf mein Zeichen. Jetzt!', 'Gemeinsam. Volle Leistung!'], 'orkan': ['Zwei Stürme, ein Schlag!', 'Mit mir! Jetzt!'], 'sehne': ['Du von vorn, ich von oben!', 'Jetzt, zusammen!'], 'basalt': ['Zusammen macht es mehr Spaß!', 'Eins, zwei, rumms!']}
REFLEX = ['Interessant. Du kämpfst immer gleich.', 'Ich habe mitgeschrieben.', 'Da bist du ja. Ich habe geübt.', 'Den kenne ich schon.', 'Wieder derselbe? Wirklich?', 'Das ist neu. Gut.', 'Damit habe ich nicht gerechnet.', 'Genug gesehen. Bis zum nächsten Mal.', 'Du lernst langsam. Aber du lernst.', 'Neuer Tag, neue Stunde.', 'Heute ist Prüfung.', 'Zu langsam!', 'Du hast mich überrascht. Das schafft sonst keiner.', 'Behalte die Stadt. Ich finde eine schwerere Aufgabe.']
ZIVIL = {'m': ['zm%d'%i for i in range(1,7)], 'f': ['zf%d'%i for i in range(1,7)]}
GEGNER = {'g1': ['Schnappt ihn euch!', 'Du schon wieder?', 'Das ist unser Viertel!', 'Los, alle drauf!', 'Dich mach ich fertig!'], 'g2': ['Verzieh dich, Held!', 'Jetzt bist du dran!', 'Ganz allein? Schlechte Idee.', 'Ihr da, von hinten!', 'Den Anzug behalte ich!'],
 'g3': ['Oh nein, nicht der schon wieder!', 'Macht was, macht was!', 'Ich hab gesagt, wir sollen abhauen!', 'Den schaffen wir! Glaube ich.', 'Pass auf, der ist schnell!'], 'g4': ['Süßer Auftritt. Jetzt fall um.', 'Umzingeln! Keiner läuft weg!', 'Mehr hast du nicht drauf?', 'Der gehört mir!', 'Falsche Straße, Held.'],
 'beide': ['Ich hau ab!', 'Rückzug!', 'Raus da!', 'Verloren.', 'Ich geb auf!', 'Schon gut, ich rede!', 'Auf ihn!', 'Halt durch!', 'Wo ist er hin?', 'Hey, was war das?']}
ZUSATZ = ['Ganz ruhig, ich helfe dir.', 'Bleib liegen, Hilfe kommt!', 'Kannst du mich hören?', 'Da hinten gab es Ärger. Beeil dich!', 'Da oben glitzert etwas auf einem Dach.', 'Hilfe! Wir sind hier unten!', 'Bitte beeil dich!', 'Danke!', 'Ich bin raus! Danke!']
STADT = ['Du warst gerade auf dem großen Bildschirm!', 'Ich hab dich in den Nachrichten gesehen!', 'Das warst doch du vorhin, oder?', 'Das ganze Viertel redet von dir.', 'Meine Kinder spielen nur noch dich.', 'Dich haben sie in den Nachrichten gezeigt. Schäm dich!', 'Ich habe genug von dir gehört.']      # nach einer Schlagzeile (nachrichten.js)
NEWS = ['City Swing News. Eilmeldung.', 'Und das sind die Bilder von eben.', 'Wir bleiben für Sie dran.']
RUHIG = {'news','gruss','selfie','autogramm','abklatschen','hilfe','alltag','unten','ruhig','geht','sieg','knapp','horch','drohne','rauch','teleport','unfall','rettung','film','auftrag'}
LAUT_T = {'Hilfe!','Hilfe! Wir sind hier unten!','Weg hier!','Vorsicht!','Wahnsinn!','Taxi!','Haltet den Dieb!','Jaaa!','Verschwinde!','Buh!','Weiter so!','Das ist er! Lauft!','Oh mein Gott!','Hey, pass doch auf!','Ruft einen Krankenwagen!','Ruft die Polizei!','Ich komme nicht raus! Die Tür klemmt!','Da brennt es! Ruft die Feuerwehr!','Beste Stadt der Welt!','Regen! Hierher!','Halt ihn still!','Licht!','Jetzt!','Jetzt du!','Fester!','Halt durch, Mimi, ich komme!','Ich halte das. Geht! Schnell!','Ich habe sie. Voller Gegenschub!'}
def laut(v,a,t):
    """Welche der beiden Vorlagen? 1 = gerufen, 0 = gesprochen"""
    if t in LAUT_T: return 1
    if v[0]=='z' or a=='name': return int(a=='name')
    if v[0]=='g': return int(not t.endswith(('?','.')))
    if a in RUHIG: return 0
    return int(t.endswith('!'))
def liste():
    """-> [(Stimme, Text, Anlass)], das Wichtige zuerst. BASALT und ABRISS (Kapitel 3) am Ende."""
    l=[]; H={k:v for k,v in HELDEN.items() if k!='basalt'}; B={k:v for k,v in BOSSE.items() if k!='abriss'}; Z=ZIVIL['m']+ZIVIL['f']
    l+=[(s,x,'film') for s,d in {**H,**B}.items() for x in d['film']]
    l+=[(s,x,'intro') for s,d in INTRO.items() for x in d]+[(s,x,'wechsel') for s,d in WECHSEL.items() for x in d]+[(s,x,'duo') for s,d in DUO.items() for x in d]+[('reflex',x,'intro') for x in REFLEX]
    erst=('gruss','selfie','autogramm','abklatschen','kampf','sieg','unfall','rettung','unten','feuer','hilfe')
    for a in erst: l+=[(s,x,a) for s,d in H.items() for x in d.get(a,[])]
    l+=[(s,x,'oft') for x in OFT for s in Z]
    for s,d in H.items(): l+=[(s,x,a) for a,v in d.items() if a!='film' and a not in erst for x in v]
    for s,d in B.items(): l+=[(s,x,a) for a,v in d.items() if a!='film' for x in v]
    for i,x in enumerate(SONST): l+=[(ZIVIL['m'][i%6],x,'sonst'),(ZIVIL['f'][(i*5+1)%6],x,'sonst')]
    l+=[(s,x,'kampf') for s in ('g1','g2','g3','g4') for x in GEGNER[s]+GEGNER['beide']]; l+=[(s,x,'sonst') for i,x in enumerate(ZUSATZ) for s in (ZIVIL['m'][i%6],ZIVIL['f'][(i+2)%6])]
    l+=[(s,x,'stadt') for i,x in enumerate(STADT) for s in (ZIVIL['m'][(i*2+1)%6],ZIVIL['f'][(i*2)%6])]+[('zf3',x,'news') for x in NEWS]
    l+=[(v,x,a) for v,d in FREI.items() if v!='basalt' for a,z in d.items() for x in z]; l+=[(z,x,'name') for i,x in enumerate(NAMEN) for z in (ZIVIL['m'][i%6],ZIVIL['f'][(i+3)%6])]
    l+=[(v,x,a) for v,d in (('basalt',HELDEN['basalt']),('basalt',FREI['basalt']),('abriss',BOSSE['abriss'])) for a,z in d.items() for x in z]
    r=[]; da=set()
    for q in l:
        if (q[0],q[1]) not in da: da.add((q[0],q[1])); r.append(q)
    return r
if __name__=='__main__':
    l=liste(); print(len(l),'Zeilen',sum(len(x[1]) for x in l),'Zeichen')
