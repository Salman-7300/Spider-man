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
ZIVIL = {'m': ['zm1', 'zm2', 'zm3'], 'f': ['zf1', 'zf2', 'zf3']}
GEGNER = {'g1': ['Schnappt ihn euch!', 'Du schon wieder?', 'Das ist unser Viertel!', 'Los, alle drauf!', 'Dich mach ich fertig!'], 'g2': ['Verzieh dich, Held!', 'Jetzt bist du dran!', 'Ganz allein? Schlechte Idee.', 'Ihr da, von hinten!', 'Den Anzug behalte ich!'],
 'beide': ['Ich hau ab!', 'Rückzug!', 'Raus da!', 'Verloren.', 'Ich geb auf!', 'Schon gut, ich rede!', 'Auf ihn!', 'Halt durch!', 'Wo ist er hin?', 'Hey, was war das?']}
ZUSATZ = ['Ganz ruhig, ich helfe dir.', 'Bleib liegen, Hilfe kommt!', 'Kannst du mich hören?', 'Da hinten gab es Ärger. Beeil dich!', 'Da oben glitzert etwas auf einem Dach.']
def liste():
    """-> [(Stimme, Text, Gefuehl)], das Wichtige zuerst"""
    l=[]; g={'film':.6,'kampf':.6,'kombo':.7,'knapp':.6,'sieg':.55,'gruss':.5,'zorn':.75}
    for t in ('film',): l+=[(s,x,.6) for s,d in {**HELDEN,**BOSSE}.items() for x in d[t]]
    for s,d in HELDEN.items(): l+=[(s,x,g.get(a,.65)) for a,v in d.items() if a!='film' for x in v]
    for s,d in BOSSE.items(): l+=[(s,x,.75) for a,v in d.items() if a!='film' for x in v]
    laut={'Hilfe!','Weg hier!','Vorsicht!','Wahnsinn!','Taxi!','Haltet den Dieb!','Jaaa!','Verschwinde!','Buh!'}
    for i,x in enumerate(SONST): l+=[(ZIVIL['m'][i%3],x,.8 if x in laut else .55),(ZIVIL['f'][(i+1)%3],x,.8 if x in laut else .55)]
    for x in OFT: l+=[(s,x,.8 if x in laut else .55) for s in ZIVIL['m']+ZIVIL['f']]
    l+=[(s,x,.75) for s in ('g1','g2') for x in GEGNER[s]+GEGNER['beide']]; l+=[(s,x,.55) for i,x in enumerate(ZUSATZ) for s in (ZIVIL['m'][i%3],ZIVIL['f'][i%3])]
    l+=[(v,x,.6) for v,d in FREI.items() for z in d.values() for x in z]; l+=[(z,x,.7) for i,x in enumerate(NAMEN) for z in ((ZIVIL['m'][i%3],ZIVIL['f'][i%3]) if i<3 else (ZIVIL['m'][i%3],ZIVIL['f'][(i+1)%3]))]
    r=[]; [r.append(q) for q in l if (q[0],q[1]) not in {(a,b) for a,b,_ in r}]; return r
if __name__=='__main__':
    l=liste(); print(len(l),'Zeilen',sum(len(x[1]) for x in l),'Zeichen')
