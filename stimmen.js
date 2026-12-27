/* ======================= Stimmen =======================
   Helden, Bosse, Gegner und Passanten sprechen. Die Grundfassung liegt als
   Sammlung kleiner Opus-Aufnahmen hintereinander in assets/ton/stimmen.bin, die Karte
   stimmen.json sagt, wo welche beginnt. Geladen wird nach dem Klick auf
   "Spielen", entpackt erst, wenn eine Zeile wirklich gebraucht wird.

   Der Schluessel ist der Text selbst: Erscheint irgendwo eine Sprechblase
   oder eine Filmzeile, die es als Aufnahme gibt, spricht sie die passende
   Stimme von dort aus. Dazu Sprueche der Helden nach Anlass (HELD).

   window.CITY_STIMMEN(o) -> { lade, blase, film, held, sag, takt, spricht } */
(function () {
  'use strict';
  const ORT = 'assets/ton/', STAND = '8', klemm = (x, a, b) => x < a ? a : x > b ? b : x;
  const glatt = (t) => { const r = String(t).toLowerCase().replace(/[^a-zäöüß? ]/g, ' ').replace(/\s+/g, ' ').trim(); return r.replace(/\?/g, '').replace(/\s+/g, ' ').trim() + (/\?$/.test(r) ? '?' : ''); };
  /* Sprechblasen, die anders geschrieben sind als gesprochen */
  const ANDERS = { danke: ['Danke! Das war knapp.', 'Danke! Danke! Danke!'], rueckzug: ['Rückzug!'], buh: ['Schäm dich!', 'Verschwinde!'], 'da ist er': ['Da oben! Siehst du das?'] };
  const MUSTER = [[/gab es ärger/, 'Da hinten gab es Ärger. Beeil dich!'], [/glitzert etwas/, 'Da oben glitzert etwas auf einem Dach.']];
  const NETZ = { 'Eingewickelt!': 1, 'Netzsalve!': 1, 'An die Wand genetzt!': 1, 'Festgesponnen!': 1 };
  const NAME = { MIRA: 'mira', KOBALT: 'kobalt', ORKAN: 'orkan', SEHNE: 'sehne', BASALT: 'basalt', ABRISS: 'abriss', ENFORCER: 'enforcer', SCHATTEN: 'schatten', SALTO: 'haupt', GANOVE: 'g1', GANOVIN: 'g3', REFLEX: 'reflex', 'CITY SWING NEWS': 'zf3' }, GLEICH = { kernstrahl: 'kern', nebelpfeil: 'rauch' };
  /* Anlass: [Wahrscheinlichkeit, eigene Pause in s]. Lieber selten und passend als staendig. */
  const HELD = { kampf: [.75, 24], kombo: [.8, 22], netz: [.22, 20], fokus1: [.85, 9], fokus2: [.85, 9], zorn: [1, 30], knapp: [1, 45], sieg: [.8, 14], gruss: [.85, 5], selfie: [1, 5], autogramm: [1, 5], abklatschen: [.9, 5],
    rettung: [1, 12], unten: [.9, 12], unfall: [1, 14], feuer: [1, 14], hilfe: [.8, 14], alltag: [1, 60],
    raketen: [.3, 26], kern: [1, 8], drohne: [.9, 14], speer: [.2, 24], teleport: [.22, 20], sturm: [1, 10], hagel: [.7, 16], rauch: [.7, 16], horch: [1, 10], stampf: [.5, 20], wurf: [.5, 18], sprung: [.6, 30], haut: [1, 8] };

  window.CITY_STIMMEN = function (o) {
    const S = o.SFX, K = { da: false, zaehler: { gesagt: 0, passant: 0, held: 0, boss: 0, gegner: 0, film: 0, fehlt: 0 }, zuletzt: null }; let J = null, B = null, laedt = false, uhr = 0;
    let s0 = 0x2f6b1a93; const zf = () => { s0 ^= s0 << 13; s0 ^= s0 >>> 17; s0 ^= s0 << 5; return (s0 >>> 0) / 4294967296; };
    const an = (art) => { const m = o.modus ? o.modus() : 'an'; return m === 'an' || m === 'helden' && art !== 'passant'; };

    // Zusatzpaket mit eigenen Takes. Die alten Namen bleiben als Schlüssel für
    // Film, Replay und vorhandene Spielstände gültig. Defekter Download: Original.
    const takes = {"enforcer": {"du stehst mir im weg": [0, 17180, 2.8, "Die Straße gehört heute mir."], "zeit zu schlafen kleiner": [17180, 17180, 2.8, "Deine Deckung. Viel zu tief."], "ist das alles?": [34360, 17180, 2.8, "War das dein bester Schlag?"], "bleib liegen": [51540, 17180, 2.8, "Bleib unten. Letzte Warnung."], "ich breche dich in zwei hälften": [68720, 17180, 2.8, "Jetzt geh ich durch deine Deckung!"], "mich hält keiner auf": [85900, 17180, 2.8, "Aus dem Weg!"], "das wirst du bereuen": [103080, 17180, 2.8, "Den hab ich gespürt."], "das ist noch nicht vorbei": [120260, 17180, 2.8, "Nächstes Mal kenn ich deine Tricks."]}, "schatten": {"du hättest wegsehen sollen": [137440, 17180, 2.8, "Du hast den falschen Schatten verfolgt."], "ganz still jetzt": [154620, 17180, 2.8, "Still. Da war was."], "hinter dir": [171800, 17180, 2.8, "Dreh dich mal um."], "du schlägst ins leere": [188980, 17180, 2.8, "Knapp daneben."], "hörst du mich atmen?": [206160, 17180, 2.8, "Wo schaust du denn hin?"], "die dunkelheit gehört mir": [223340, 17180, 2.8, "Und jetzt geht das Licht aus."], "nicht das licht": [240520, 17180, 2.8, "Ah! Meine Augen!"], "schatten sterben nicht": [257700, 17180, 2.8, "Bei Sonnenuntergang sehen wir uns."]}, "abriss": {"dieses viertel steht mir im weg": [274880, 11852, 1.91, null], "alles fällt irgendwann um": [286732, 9692, 1.54, null], "ich mache alles platt": [296424, 10124, 1.61, null], "weg mit dem alten kram": [306548, 12572, 2.04, null], "stahl bricht jeden knochen": [319120, 12860, 2.08, null], "du bist der nächste": [331980, 8972, 1.44, null], "meine hydraulik": [340952, 7964, 1.26, null], "die bagger kommen trotzdem": [348916, 10700, 1.71, null]}};
    let dialog = null, ensemble = null;
    const neuerTon = new Set(), bahnTon = new Set();
    let bahn = null;
    const bahnText = {"haupt":[[0,20514,2.009,"Hey, ich bin's. Ist alles okay?"],
      [90635,21096,2.164,"Ja, bleib dran, ich bin gleich bei dir."],
      [111731,36012,3.712,"Kobalt, nimm den Gegenzug. Ich brems Miras Bahn."],
      [170483,21517,2.28,"Mira, zieh die Bremse noch mal!"],
      [331960,27885,2.624,"Ja, ich hab mir echt Sorgen gemacht."]],"mira":[[20514,36865,3.648,"Die Bremse greift nicht. Ich hab den ganzen Zug voll Leute."],
      [57379,33256,2.949,"Da kommt uns einer entgegen! Direkt vorm Kraftwerk."],
      [309328,22632,2.33,"Hey, ich bin doch da. Du zitterst ja."]],"kobalt":[[147743,22740,2.215,"Bin schon dran. Der schiebt mich weg!"],
      [292912,16416,1.8,"Wir kommen durch!"]],"orkan":[[192000,27625,2.77,"Die Motoren ziehen noch Strom. Ich nehm ihn raus."],
      [219625,7976,0.715,"Jetzt!"]],"sehne":[[227601,30491,3.225,"Ich krieg die Weiche rum. Aber die Brücke da hinten …"],
      [277579,15333,1.475,"Die Weiche ist um!"]],"basalt":[[258092,19487,2.029,"Ich heb sie an. Stell die Weiche!"]]};
    // Die kurze Filmrolle liegt separat. Der erste Anruf wartet dadurch
    // weder auf die Stadtgeräusche noch auf sechs MB Alltagsstimmen.
    const filmZeilen=new Map();
    let filmLaden;
    K.vorspann = () => {
      if(filmLaden)return filmLaden;
      if(typeof fetch!=='function')return Promise.resolve(false);
      return filmLaden=fetch(ORT+'bahn164.bin?v='+STAND).then(async r=>{
        if(!r.ok)throw Error('Filmton '+r.status);
        const bytes=await r.arrayBuffer();
        if(bytes.byteLength!==359845)throw Error('Filmton unvollständig');
        bahn=bytes;
        for(const [id,saetze] of Object.entries(bahnText)){
          for(const e of saetze){ bahnTon.add(e);filmZeilen.set(id+'/'+glatt(e[3]),e); }
        }
        K.bahn=bahnTon.size;
        // Auch kurze Zurufe sind beim Schnitt schon abspielbereit. Alle
        // Filmzeilen passen zugleich in den vorhandenen Decoder-Cache.
        if (S.kontext()?.decodeAudioData) await Promise.all([...bahnTon].map(hole));
        return true;
      }).catch(()=>{filmLaden=null;return false;});
    };
    const texte = {"haupt":[[0,6848,1.103,"Kopf einziehen!"],
      [6848,6808,1.12,"Ich bin über dir."],
      [13656,7383,1.225,"Zieh ihn zu mir!"],
      [21039,8573,1.39,"Wer von euch fängt an?"],
      [29612,9729,1.605,"Na, was wird das denn?"],
      [39341,10682,1.735,"Ich war gerade auf dem Heimweg."],
      [50023,10509,1.701,"Warte, da fehlt noch einer."],
      [60532,7262,1.175,"Und noch mal."],
      [67794,9418,1.545,"Bleib mal kurz da hängen."],
      [77212,9028,1.473,"Einmal einpacken, bitte."],
      [86240,6738,1.095,"Alles okay?"],
      [92978,8420,1.363,"Pass auf dich auf."],
      [101398,8617,1.495,"So, wo waren wir?"],
      [110015,10635,1.79,"Okay, das hab ich gespürt."],
      [120650,10406,1.75,"Ganz ruhig, ich hab dich."],
      [131056,9001,1.54,"Das war knapp."],
      [140057,12777,2.105,"Ist ja doch ganz schön hier oben."],
      [152834,10551,1.735,"Ab jetzt haltet ihr Abstand."],
      [163385,8402,1.405,"Kommt mal kurz her."],
      [171787,7431,1.22,"Okay, das reicht."],
      [179218,8693,1.43,"War doch ganz nett."],
      [187911,8183,1.4,"Hey, wie geht's dir?"],
      [196094,12168,2.071,"Warte, das Licht ist hier besser."],
      [208262,9126,1.51,"Für wen ist das denn?"],
      [217388,7831,1.288,"Na komm, schlag ein."],
      [225219,11773,1.985,"Schau mich an, ich lass nicht los."],
      [236992,8919,1.56,"So, da wären wir."],
      [245911,13785,2.285,"Geh mal zur Seite, ich mach die Tür auf."],
      [259696,12174,2.12,"Vorsicht, es brennt noch da hinten."],
      [271870,11346,1.96,"Bleib mal kurz bei mir, ja?"],
      [283216,12514,2.025,"Ich sollt echt mal wieder zu Hause anrufen."],
      [295730,9406,1.66,"Ich glaub, das war's."],
      [305136,12108,2.039,"Also los. Einmal um den Block."],
      [317244,14460,2.43,"So fühlt sich Fliegen an. Fast."],
      [331704,19714,3.265,"Da unten sucht jemand Streit. Na, den kann er haben."],
      [351418,9963,1.665,"Nicht getroffen. Schade, was?"],
      [361381,13948,2.376,"Läuft doch. Die Stadt gehört uns."],
      [375329,19107,3.23,"Eine Katze. In einem Ballonkorb. Klar, warum auch nicht."],
      [394436,10185,1.726,"Halt durch, Mimi, ich komme!"],
      [404621,15758,2.658,"Hab dich! Nicht kratzen. Bitte nicht kratzen."],
      [420379,17167,2.785,"Einmal Katze, einmal Ballon, beides ganz geblieben."],
      [437546,13227,2.13,"Das hängt da oben aber ziemlich schief."],
      [450773,8708,1.433,"Eins sitzt. Noch drei."],
      [459481,7632,1.249,"Zwei. Halbzeit."],
      [467113,9647,1.588,"Drei. Bloß nicht niesen."],
      [476760,11362,1.905,"Und fest! Da wackelt nichts mehr."],
      [488122,10514,1.803,"Oh nein. Nein, nein, nein!"],
      [498636,5585,0.928,"Zusammen."],
      [504221,10265,1.705,"Habt ihr ohne mich angefangen?"],
      [514486,8255,1.37,"Platz da, ich komme!"],
      [522741,12452,2.061,"Hier ist ja gar nichts los. Schön!"],
      [535193,12082,2.029,"Gutes Team. Wirklich gutes Team."],
      [547275,13665,2.285,"Ich muss los. Mein Abendessen wird kalt!"],
      [560940,8271,1.365,"Du bist ja noch da."],
      [569211,9903,1.65,"Das lief doch ganz gut, oder?"],
      [579114,10460,1.72,"Klar, für wen soll ich unterschreiben?"],
      [589574,8280,1.353,"Komm, eins geht noch."],
      [597854,7235,1.183,"Hey, nicht so fest!"],
      [605089,10237,1.683,"So, jetzt kannst du loslassen."],
      [615326,11888,2.04,"Alles gut. Kannst du aufstehen?"],
      [627214,12696,2.089,"Ich sollte echt mal wieder was essen."],
      [639910,10012,1.655,"Moment, lass mich kurz durch."],
      [649922,8895,1.445,"Na, alles klar bei dir?"],
      [658817,8994,1.465,"Wer zählt eigentlich mit?"],
      [667811,9414,1.625,"Okay, einen hab ich noch."]],"kobalt":[[677225,6140,1.045,"Ich geh tiefer."],
      [683365,6688,1.139,"Bleib unter mir."],
      [690053,6687,1.115,"Halt ihn da fest!"],
      [696740,7166,1.21,"Okay, den hab ich."],
      [703906,7505,1.243,"Der links ist meiner."],
      [711411,7026,1.215,"Bleib hinter mir."],
      [718437,7666,1.239,"Raketen sind raus."],
      [726103,6927,1.148,"Das war knapp."],
      [733030,9341,1.548,"Mal sehen, wer da wartet."],
      [742371,7980,1.365,"So. Alles in Ordnung?"],
      [750351,9921,1.69,"Keine Sorge, ich hab Sie."],
      [760272,7047,1.215,"War mir ein Vergnügen."],
      [767319,6806,1.183,"Und noch mal."],
      [774125,8920,1.461,"Jetzt hast du mich erwischt."],
      [783045,7470,1.248,"Ich hab freie Sicht."],
      [790515,6160,1.055,"Geh in Deckung."],
      [796675,5158,0.885,"Jetzt geht's."],
      [801833,7098,1.22,"Ich schick die Drohne."],
      [808931,6551,1.173,"Alles noch dran?"],
      [815482,8407,1.456,"Gut, dann wär das geklärt."],
      [823889,5756,0.945,"Hey, grüß dich."],
      [829645,10030,1.655,"Moment, ich mach das Visier auf."],
      [839675,6774,1.163,"Klar, gib mal her."],
      [846449,9735,1.61,"Nicht so fest, das ist Metall."],
      [856184,9372,1.565,"Halten Sie sich an mir fest."],
      [865556,8676,1.473,"Sie können jetzt loslassen."],
      [874232,11316,1.905,"Kurz die Augen zu, das funkt gleich."],
      [885548,7611,1.261,"Das krieg ich aus."],
      [893159,10144,1.685,"Der Krankenwagen ist unterwegs."],
      [903303,10336,1.73,"Ich sollte langsam mal aufladen."],
      [913639,16868,2.918,"Vier Drohnen, alle gestohlen. Und zwar von mir."],
      [930507,7137,1.18,"Eine weniger."],
      [937644,15572,2.665,"Die habe ich selbst gebaut. Das tut jetzt weh."],
      [953216,6914,1.135,"Luftraum sauber."],
      [960130,15335,2.758,"Die Kapsel ist zu schnell. Ich fange sie ab."],
      [975465,10766,1.92,"Ich habe sie. Voller Gegenschub!"],
      [986231,10278,1.796,"Langsam. Ganz langsam."],
      [996509,13858,2.435,"Gelandet. Und nicht einmal die Farbe ist ab."],
      [1010367,7509,1.26,"Das war nicht der Plan."],
      [1017876,5156,0.875,"Zusammen."],
      [1023032,9271,1.533,"Unterstützung trifft ein."],
      [1032303,8339,1.386,"Ich übernehme die Luft."],
      [1040642,14073,2.345,"Keine Ziele. Ich begleite dich ein Stück."],
      [1054715,7166,1.175,"Sauber erledigt."],
      [1061881,14461,2.45,"Ich fliege zurück. Der Akku ist fast leer."],
      [1076342,8851,1.45,"Schon gut, ich bin da."],
      [1085193,8245,1.38,"Bleib mal kurz stehen."],
      [1093438,12138,1.971,"Zeig mal, wie sieht das Foto aus?"],
      [1105576,9063,1.495,"Den Stift brauch ich noch."],
      [1114639,8577,1.495,"Hey, du hast Kraft."],
      [1123216,8748,1.535,"Okay, ich bin unten."],
      [1131964,9546,1.565,"Der da drüben fehlt noch."],
      [1141510,10254,1.665,"Wir haben noch ein bisschen Zeit."],
      [1151764,7162,1.17,"Alles ruhig hier."],
      [1158926,7385,1.205,"Sind alle draußen?"],
      [1166311,7513,1.235,"Ich hab dich im Blick."]],"orkan":[[1173824,8585,1.42,"Na, vermisst du mich?"],
      [1182409,6876,1.119,"Aus der Bahn!"],
      [1189285,10112,1.653,"Halt dich fest, jetzt kracht's!"],
      [1199397,6353,1.018,"Na, komm her."],
      [1205750,7723,1.26,"Wo willst du hin?"],
      [1213473,7196,1.195,"Der hat gesessen."],
      [1220669,6426,1.071,"Noch einer?"],
      [1227095,8786,1.435,"Das war schon alles?"],
      [1235881,6712,1.118,"Hinter dir."],
      [1242593,6507,1.095,"Den nehm ich."],
      [1249100,9532,1.58,"Da braut sich was zusammen."],
      [1258632,10486,1.74,"Los, halt dich an mir fest."],
      [1269118,7321,1.2,"Na, alles klar?"],
      [1276439,7811,1.265,"Und weiter geht's."],
      [1284250,7203,1.211,"Gut getroffen."],
      [1291453,6187,1.03,"Den da noch."],
      [1297640,6993,1.15,"Seht euch mal um."],
      [1304633,7337,1.225,"Es geht los."],
      [1311970,6761,1.11,"Der saß."],
      [1318731,11584,1.875,"Ganz schön ruhig auf einmal."],
      [1330315,7844,1.363,"Hey, wie läuft's?"],
      [1338159,11881,2.036,"Warte, die Haare. Ach, egal."],
      [1350040,9073,1.505,"Wo soll ich unterschreiben?"],
      [1359113,7253,1.235,"Geht doch."],
      [1366366,12016,2.028,"Ich hab dich, halt dich einfach fest."],
      [1378382,10993,1.875,"Siehst du, schon sind wir unten."],
      [1389375,10717,1.8,"Geh kurz von der Tür weg."],
      [1400092,10082,1.658,"Ein bisschen Regen wär gut."],
      [1410174,11212,1.878,"Ich bleib hier, bis Hilfe kommt."],
      [1421386,9200,1.54,"Riecht nach Regen."],
      [1430586,11083,1.891,"Den Rest schaff ich allein."],
      [1441669,10389,1.741,"Dunkelheit? In meiner Stadt?"],
      [1452058,8687,1.43,"Wach auf, kleine Lampe!"],
      [1460745,7132,1.185,"Noch zwei Kästen."],
      [1467877,12338,2.035,"So. Jetzt findet jeder nach Hause."],
      [1480215,15276,2.433,"Drei Dächer brennen. Ich bringe den Regen."],
      [1495491,8569,1.553,"Trink, Feuer. Trink."],
      [1504060,11917,2.073,"Weiter. Der Wind trägt die Funken."],
      [1515977,13637,2.329,"Aus. Und die Blumen freuen sich auch."],
      [1529614,13804,2.345,"Ich war zu langsam. Das vergesse ich nicht."],
      [1543418,5499,0.93,"Zusammen."],
      [1548917,9648,1.631,"Du rufst, der Sturm kommt."],
      [1558565,6685,1.1,"Wer wagt es?"],
      [1565250,13245,2.29,"Kein Kampf? Dann gehen wir eben spazieren."],
      [1578495,8528,1.375,"Das war kaum ein Windhauch."],
      [1587023,12729,2.11,"Ruf mich, wenn es wieder donnern soll."],
      [1599752,14568,2.455,"Steh auf. Der Große gehört nicht dir allein."],
      [1614320,5059,0.86,"Zusammen?"],
      [1619379,3651,0.615,"Jetzt!"],
      [1623030,15439,2.538,"Nicht schlecht für jemanden, der an Fäden hängt."],
      [1638469,13093,2.16,"Nicht schlecht für einen Mann aus Blech."],
      [1651562,13998,2.32,"Nicht schlecht für jemanden mit einem Bogen."],
      [1665560,11309,1.86,"Der Große gehört nicht dir allein."],
      [1676869,11534,1.935,"Orkan. Reden können wir später."],
      [1688403,10042,1.708,"Er wankt. Nicht nachlassen!"],
      [1698445,7361,1.215,"Jetzt. Zusammen!"],
      [1705806,15481,2.625,"Dein Turm hat Platz für zwei. Ich komme vorbei."],
      [1721287,8671,1.4,"Läuft doch ganz gut."],
      [1729958,8774,1.333,"Na, auch noch wach?"],
      [1738732,7773,1.276,"Halt dich an mir fest."],
      [1746505,8452,1.385,"Für die Kamera, ja?"],
      [1754957,6498,1.145,"Na, komm her."]],"sehne":[[1761455,8764,1.449,"Geh einen Schritt zurück."],
      [1770219,7160,1.201,"Ich deck dich."],
      [1777379,7212,1.213,"Dreh ihn zu mir!"],
      [1784591,5070,0.93,"Bleib unten."],
      [1789661,6891,1.16,"Hab dich gesehen."],
      [1796552,8884,1.501,"Genau da wollte ich dich."],
      [1805436,8029,1.335,"Da fehlt noch einer."],
      [1813465,9878,1.65,"Du hast da was verloren."],
      [1823343,10561,1.759,"Ihr könnt jetzt rauskommen."],
      [1833904,7016,1.153,"Alles gut bei dir?"],
      [1840920,8217,1.349,"Jetzt wird's neblig."],
      [1849137,7617,1.241,"Vorsicht, der knallt."],
      [1856754,10073,1.653,"Das Seil hält, keine Sorge."],
      [1866827,7794,1.285,"Jetzt seid ihr dran."],
      [1874621,7389,1.229,"Das war zu nah."],
      [1882010,7613,1.271,"Ich seh euch."],
      [1889623,7754,1.299,"Oben aufpassen."],
      [1897377,9824,1.66,"Gut, da ist niemand mehr."],
      [1907201,6730,1.115,"Alles in Ordnung?"],
      [1913931,8052,1.356,"Hey, grüß dich."],
      [1921983,9942,1.686,"Okay, aber ohne Blitz."],
      [1931925,7424,1.289,"Für dich? Klar."],
      [1939349,9515,1.603,"Vorsicht mit den Fingern."],
      [1948864,9487,1.601,"Vertrau mir, das hält."],
      [1958351,9919,1.635,"Wieder Boden unter den Füßen."],
      [1968270,11056,1.83,"Rück mal ein Stück zur Seite."],
      [1979326,7756,1.295,"Weg vom Feuer."],
      [1987082,11984,2.016,"Gib mir mal die Hand. Ganz ruhig."],
      [1999066,10256,1.7,"Heute ist es echt still hier."],
      [2009322,8856,1.47,"Da hinten ist noch einer."],
      [2018178,9278,1.55,"Ich weiß, wo ihr seid."],
      [2027456,14762,2.535,"Sechs Wachen. Keine darf einen Laut machen."],
      [2042218,4247,0.705,"Einer."],
      [2046465,7501,1.209,"Weiter. Leise."],
      [2053966,17250,2.895,"Sie haben mich gesehen. Also gut, dann eben laut."],
      [2071216,9324,1.528,"Niemand hat etwas gehört."],
      [2080540,14066,2.373,"Drei Zünder. Wenig Zeit. Ruhig bleiben."],
      [2094606,4672,0.753,"Erster."],
      [2099278,14116,2.389,"Zweiter. Ich höre den letzten noch ticken."],
      [2113394,8440,1.46,"Stille. Endlich."],
      [2121834,7589,1.248,"Zu spät. Verdammt."],
      [2129423,6439,1.039,"Zusammen."],
      [2135862,10724,1.78,"Ich war schon die ganze Zeit hier."],
      [2146586,8377,1.401,"Sag mir, wen zuerst."],
      [2154963,12738,2.26,"Ruhig heute. Genau so mag ich es."],
      [2167701,10246,1.76,"Sechs Pfeile, sechs Treffer."],
      [2177947,11756,1.965,"Ich bin wieder oben auf den Dächern."],
      [2189703,12092,2.06,"Auf die Beine. Er blinzelt gleich."],
      [2201795,7587,1.27,"Links oder rechts?"],
      [2209382,6345,1.046,"Halt ihn still!"],
      [2215727,10956,1.86,"Du bist laut. Aber du triffst."],
      [2226683,13043,2.165,"Er blinzelt immer, bevor er verschwindet."],
      [2239726,12350,2.141,"Sehne. Ich halte dir den Rücken frei."],
      [2252076,9281,1.535,"Noch zwei, drei gute Treffer!"],
      [2261357,8363,1.42,"Halt ihn still. Jetzt!"],
      [2269720,13704,2.29,"Ich nehme das Zimmer mit der besten Sicht."],
      [2283424,10234,1.616,"Hab ich dich erschreckt?"],
      [2293658,7162,1.178,"Alles wieder ruhig."],
      [2300820,7228,1.195,"Da bist du ja."],
      [2308048,10224,1.74,"Warte, ich komm mit aufs Bild."],
      [2318272,8125,1.396,"Bleib da, ich komm."],
      [2326397,9033,1.543,"Das ging mir zu schnell."]],"basalt":[[2335430,5913,0.985,"Hinter mich."],
      [2341343,7230,1.18,"Ich halt das aus."],
      [2348573,7412,1.215,"Jetzt! Gib alles!"],
      [2355985,6547,1.095,"Das war's schon?"],
      [2362532,9037,1.481,"Hier kommst du nicht durch."],
      [2371569,9236,1.551,"Leg dich mal kurz hin."],
      [2380805,7224,1.215,"Bleib besser liegen."],
      [2388029,8347,1.39,"So, das hätten wir."],
      [2396376,5570,0.94,"Festhalten!"],
      [2401946,7056,1.223,"Achtung, da unten!"],
      [2409002,10048,1.665,"Ich hab dich. Ganz ruhig."],
      [2419050,8566,1.41,"Vorsicht, ich mach auf."],
      [2427616,7555,1.261,"Kannst du aufstehen?"],
      [2435171,9327,1.565,"Der war für mich, oder?"],
      [2444498,7401,1.273,"Einmal tief Luft."],
      [2451899,5626,0.92,"Fang mal."],
      [2457525,7190,1.158,"Ich mach das schon."],
      [2464715,7469,1.213,"Aus dem Weg, bitte."],
      [2472184,5970,0.98,"Hält noch."],
      [2478154,8464,1.373,"Die andern sind schon weg."],
      [2486618,7662,1.26,"So, alle noch da?"],
      [2494280,6778,1.106,"Na, grüß dich."],
      [2501058,13734,2.22,"Geh mal weiter weg, sonst pass ich nicht drauf."],
      [2514792,12951,2.095,"Ist das dein Stift? Der ist ja winzig."],
      [2527743,7209,1.156,"Ganz vorsichtig."],
      [2534952,9113,1.499,"Ich lass dich nicht fallen."],
      [2544065,8030,1.316,"Da bist du wieder."],
      [2552095,9694,1.595,"Die Tür nehm ich einfach ab."],
      [2561789,7411,1.211,"Ich komm schon durch."],
      [2569200,8090,1.35,"Komm, ich bleib bei dir."],
      [2577290,9627,1.57,"Ich könnt jetzt echt was essen."],
      [2586917,12094,1.981,"Eingestürzt? Ich schau mal rein."],
      [2599011,10220,1.673,"Ich halte das. Geht! Schnell!"],
      [2609231,12916,2.116,"Puh. Das war schwerer als gedacht."],
      [2622147,12716,2.156,"Alle draußen? Dann lass ich jetzt los."],
      [2634863,10401,1.73,"Das schiebe ich schnell zur Seite."],
      [2645264,9314,1.619,"Oh je. Das tut mir leid."],
      [2654578,5834,0.961,"Zusammen."],
      [2660412,11449,1.675,"Wer hat hier Streit bestellt?"],
      [2671861,11067,1.883,"Geht zur Seite. Jetzt komme ich."],
      [2682928,12664,2.21,"Kein Ärger? Dann setze ich mich kurz."],
      [2695592,12838,2.093,"Die stehen so schnell nicht wieder auf."],
      [2708430,13829,2.433,"Ich geh dann. Hoffentlich hält die Treppe."],
      [2722259,13144,2.16,"Lass das Haus in Ruhe. Da wohnen Leute."],
      [2735403,10535,1.59,"Du links, ich mitten durch?"],
      [2745938,5786,0.96,"Jetzt du!"],
      [2751724,14950,2.443,"Du triffst gut. Für jemanden, der so dünn ist."],
      [2766674,13413,2.218,"Du triffst gut. Für eine Blechbüchse."],
      [2780087,15337,2.523,"Du triffst gut. Für jemanden mit Zahnstochern."],
      [2795424,16252,2.515,"Du triffst gut. Für jemanden aus heißer Luft."],
      [2811676,9578,1.64,"Er wackelt schon. Weiter!"],
      [2821254,7318,1.285,"Zusammen. Jetzt!"],
      [2828572,7320,1.31,"So. Feierabend."],
      [2835892,17889,3.06,"Bei dir oben ist noch ein Zimmer frei? Mit starkem Boden?"],
      [2853781,6962,1.15,"Alles gut bei dir?"],
      [2860743,11167,1.845,"Mach mal ein Foto von uns beiden."],
      [2871910,6656,1.111,"Kein Problem."]]};
    // Die Regie wählt je nach Situation eine andere Aufnahme, auch bei gleichem Wortlaut.
    const anlaesse = {"haupt":{"kampf":[3,4,5],"kombo":[6,7,63,64],"netz":[8,9],"gruss":[10,11,21,53,62],"sieg":[12,15,20,31,54],"knapp":[13],"rettung":[14,25],"alltag":[16,30,60],"fokus1":[17],"fokus2":[18],"zorn":[19],"selfie":[22,56],"autogramm":[23,55],"abklatschen":[24,57],"unten":[26,58],"unfall":[27,61],"feuer":[28],"hilfe":[29,59]},
      "kobalt":{"kampf":[3,4,5,46],"raketen":[6],"knapp":[7,13],"drohne":[8,17,55],"sieg":[9,18,19,53],"rettung":[10,24,45],"gruss":[11,20],"kombo":[12,51],"fokus1":[14],"fokus2":[15],"kern":[16],"selfie":[21,47],"autogramm":[22,48],"abklatschen":[23,49],"unten":[25,50],"unfall":[26],"feuer":[27,54],"hilfe":[28],"alltag":[29,52]},
      "orkan":{"kampf":[3,4,6,30],"kombo":[5,13],"sieg":[7,19,57],"teleport":[8],"speer":[9],"sturm":[10,17],"rettung":[11,24,59],"gruss":[12,20,58],"knapp":[14,18],"fokus1":[15],"fokus2":[16],"selfie":[21,60],"autogramm":[22],"abklatschen":[23,61],"unten":[25],"unfall":[26],"feuer":[27],"hilfe":[28],"alltag":[29]},
      "sehne":{"kampf":[3,4,13,29],"kombo":[5,6,7],"sieg":[8,17,57],"gruss":[9,19,56,58],"rauch":[10],"fokus2":[11],"rettung":[12,23,60],"knapp":[14,61],"fokus1":[15],"hagel":[16],"hilfe":[18,27],"selfie":[20,59],"autogramm":[21],"abklatschen":[22],"unten":[24],"unfall":[25],"feuer":[26],"alltag":[28],"horch":[30]},
      "basalt":{"kampf":[3,4,14],"kombo":[5,6],"sieg":[7,19,20],"stampf":[8],"sprung":[9],"rettung":[10,25],"unfall":[11,27],"hilfe":[12,29],"knapp":[13],"wurf":[15],"fokus1":[16],"fokus2":[17],"haut":[18],"gruss":[21,54],"selfie":[22,55],"autogramm":[23,56],"abklatschen":[24],"unten":[26],"feuer":[28],"alltag":[30]}};
    function besetzen(datei) {
      if (!datei || datei.byteLength !== 2878566) return;
      ensemble = datei;
      for (const [id,liste] of Object.entries(texte)) {
        for (const e of liste) {
          neuerTon.add(e);
          J.stimmen[id][glatt(e[3])] = e;
        }
        for (const [anlass,indices] of Object.entries(anlaesse[id])) {
          J.held[id][anlass] = indices.map(i => liste[i][3]);
        }
      }
      K.ensemble = neuerTon.size;
    }
    const ersetzt = new Map();
    function stimmenErgaenzen(bytes) {
      if (bytes.byteLength !== 359616) return;
      dialog = bytes;
      for (const [rolle,saetze] of Object.entries(takes)) {
        const quelle = J.stimmen[rolle];
        if (!quelle) continue;
        for (const [alt,e] of Object.entries(saetze)) {
          ersetzt.set(e, quelle[alt]);
          quelle[alt] = e;
          if (e[3]) quelle[glatt(e[3])] = e;
        }
      }
    }
    K.lade = async function () {
      if (laedt || typeof fetch !== 'function') return; const c = S.kontext(); if (!c || !c.decodeAudioData) return; laedt = true;
      try { const h = async (n) => { const r = await fetch(ORT + n + '?v=' + (n==='ensemble162.bin' ? STAND : '6')); if (!r.ok) throw new Error(n + ' ' + r.status); return r; }; const [j, b, clips] = await Promise.all([h('stimmen.json').then((r) => r.json()), h('stimmen.bin').then((r) => r.arrayBuffer()), h('ensemble162.bin').then(r=>r.arrayBuffer()).catch(()=>null)]); J = j; B = b; K.da = true; besetzen(clips);
        h('dialog160.bin').then(r => r.arrayBuffer()).then(stimmenErgaenzen).catch(() => {}); if (S) { S.rufAlt = S.ruf; S.schreiAlt = S.schrei; S.ruf = (v, pan) => ruf(v, pan) || S.rufAlt(v, pan); S.schrei = (v, pan) => typeof v === 'number' && ruf(v * 1.6, pan) || typeof v === 'number' && S.schreiAlt(v, pan); } }
      catch (e) { K.fehler = String(e && e.message || e); }
    };
    /* ---- Entpacken bei Bedarf, die letzten 48 bleiben liegen ---- */
    const fertig = new Map();
    function hole(e) { let p = fertig.get(e); if (p) { fertig.delete(e); fertig.set(e, p); return p; } p = S.kontext().decodeAudioData((bahnTon.has(e) ? bahn : neuerTon.has(e) ? ensemble : ersetzt.has(e) ? dialog : B).slice(e[0], e[0] + e[1])).catch(() => ersetzt.get(e) ? hole(ersetzt.get(e)) : null); fertig.set(e, p); if (fertig.size > 48) fertig.delete(fertig.keys().next().value); return p; }
    const zeile = (stimme, text) => { const L = J && J.stimmen[stimme];
      if (!L) return null;
      if (L[text]) return L[text];
      for (const [alt,e] of Object.entries(takes[stimme] || {})) if (e[3] && glatt(e[3]) === text) return L[alt];
      return null; };

    /* ---- Sprechen ---- */
    const laufend = []; let vorn = 0;
    function nahe(pos) { const p = o.ohr(), dx = pos.x - p.x, dy = (pos.y || 0) - p.y, dz = pos.z - p.z, d = Math.hypot(dx, dy, dz); return { v: 1 / (1 + (d / 7) * (d / 7)), pan: o.pan(dx, dz), d }; }
    // Originaltempo und natürliche Pausen der Figuren auch bei spontanen Rufen bewahren.
    function sprich(stimme, text, x, aufnahme) {
      x = x || {};
      const filmTon = x.art==='film' && (!o.vorspann || o.vorspann()) && filmZeilen.get(stimme+'/'+text);
      if ((!K.da && !filmTon) || S.stumm() || !an(x.art)) return 0;
      const e = filmTon || aufnahme || zeile(stimme, text); if (!e) { K.zaehler.fehlt++; return 0; } const c = S.kontext(); if (!c) return 0; const N = x.pos ? nahe(x.pos) : { v: 1, pan: x.pan || 0, d: 0 }; if (N.d > 34) return 0; const v0 = x.v === undefined ? .8 : x.v;
      const L = { e, stimme, text, art: x.art, pos: x.pos || null, v: v0, bis: uhr + e[2] + .25, vorn: !!x.vorn, wer: x.wer || null, vis: x.vis || null, g: null, p: null, q: null }; laufend.push(L); if (L.vorn) vorn++; K.zaehler.gesagt++; K.zaehler[x.art] = (K.zaehler[x.art] || 0) + 1; K.zuletzt = { stimme, text, art: x.art };
      hole(e).then(b => {
        if (!b || L.aus || uhr >= L.bis || S.stumm() || !an(x.art)) return;
        const q = c.createBufferSource(), g = c.createGain();
        const p = c.createStereoPanner ? c.createStereoPanner() : null;
        q.buffer = b;
        q.playbackRate.value = x.rate || 1;
        g.gain.value = v0 * N.v * S.pegel('stimmen');
        q.connect(g);
        if (p) { p.pan.value = N.pan; g.connect(p); }
        (p || g).connect(S.ziel(c, { aussen: !!x.pos }));
        L.q = q; L.g = g; L.p = p; L.b = b;
        L.ab = c.currentTime + (x.bei || 0);
        L.rate = q.playbackRate.value;
        if (b.duration) L.bis = uhr + (x.bei || 0) + b.duration / L.rate + .17;
        q.start(L.ab);
      }).catch(() => {});
      if (x.bei) L.bis += x.bei; return e[2];
    }
    function stopp(L) { L.aus = true; L.bis = 0; if (L.g && L.q) { const t = S.kontext().currentTime; L.g.gain.setTargetAtTime(0, t, .04); try { L.q.stop(t + .2); } catch (e) { /* schon zu Ende */ } } }
    K.spricht = () => vorn > 0; K.still = function () { for (const L of laufend) stopp(L); };

    /* ---- Wer spricht, bewegt Mund und Kopf ---- */
    function huelle(L) { const c = S.kontext(), b = L.b, d = b.getChannelData(0), n = b.sampleRate, i = Math.floor((c.currentTime - L.ab) * L.rate * n); if (i < 0 || i >= d.length) return 0; let m = 0, k = 0; for (let j = i, e = Math.min(d.length, i + n * .035); j < e; j += 7) { m += d[j] * d[j]; k++; } return klemm(Math.sqrt(m / Math.max(1, k)) * 5.2, 0, 1); }
    let plauderer = [];
    K.plaudernde = () => plauderer.length;
    K.koepfe = function (t) {
      const M = o.mund && o.mund(); if (!M) return; const p = o.ohr(), nah = (v) => { const r = v.root && v.root.position; return !!r && v.root.visible && (r.x - p.x) * (r.x - p.x) + (r.z - p.z) * (r.z - p.z) < 324; };
      for (const L of laufend) if (L.vis && L.b && !L.aus && uhr < L.bis && (bahnTon.has(L.e) ? L.vis.root?.visible : nah(L.vis))) { const w = huelle(L); M.auf(L.vis, w * .62); M.nicke(L.vis, w, t); }
      /* Paare im Gespraech und Leute am Telefon reden auch ohne Ton: mal der eine, mal der andere */
      for (const c of plauderer) { if (!c.visual || !nah(c.visual) || laufend.some((L) => L.wer === c)) continue; const s = stimmeNr(c), dran = Math.sin(t * .55 + s * 3.14159) > -.15 ? 1 : 0, w = dran * Math.max(0, Math.sin(t * 11.3 + s * 2) * .6 + Math.sin(t * 6.1 + s) * .5) * (.6 + .4 * Math.sin(t * 1.7 + s)); M.auf(c.visual, w * .5); M.nicke(c.visual, w * .8, t + s); }
      M.takt();
    };
    const nummer = new WeakMap(); let nummern = 0; const stimmeNr = (c) => { let n = nummer.get(c); if (n === undefined) nummer.set(c, n = nummern++); return n; };

    /* ---- Passanten: jeder behaelt seine Stimme ---- */
    const stimmen = new WeakMap(); let nr = 0;
    function stimmeVon(w) { if (!w) return (zf() < .5 ? 'zm' : 'zf') + (1 + Math.floor(zf() * 6)); let s = stimmen.get(w.c); if (!s) { nr++;
      /* Sechs Maenner, sechs Frauen, vier Ganoven. Nummer 3 klingt alt und gehoert den Grauhaarigen. */
      const jung = [1, 2, 4, 5, 6][nr * 3 % 5]; s = w.gegner ? 'g' + (1 + nr % 4) : (w.frau ? 'zf' : 'zm') + (w.alt ? 3 : jung); stimmen.set(w.c, s); } return s; }
    /* Kennt diese Stimme den Satz nicht, spricht ihn die naechste gleichen Geschlechts */
    const wer = (s, text) => { if (zeile(s, text)) return s; const g = s.slice(0, -1), n = g === 'g' ? 4 : 6, ab = +s.slice(-1); for (let i = 0; i < n; i++) { const k = g + (1 + (ab + i) % n); if (zeile(k, text)) return k; } return null; };
    let ruhe = 0; const gesagt = new Map(), sprach = new WeakSet();
    function person(w, text, pos, x) { const s = wer(stimmeVon(w), text); if (!s) return 0; if (w && !sprach.has(w.c)) { sprach.add(w.c); stimmen.set(w.c, s); } /* der erste Satz legt die Stimme fest */ if (uhr - (gesagt.get(s + text) || -99) < 7 || laufend.filter((l) => l.art === 'passant' || l.art === 'gegner').length > 2) return 0; if (w && laufend.some((l) => l.wer === w.c)) return 0; gesagt.set(s + text, uhr); return sprich(s, text, Object.assign({ art: w && w.gegner ? 'gegner' : 'passant', pos, v: .85, wer: w && w.c, vis: w && w.c.visual, rate: .985 + zf() * .03 }, x)); }
    function ruf(v, pan) { if (!K.da || !an('passant')) return false; if (uhr < ruhe) return true; ruhe = uhr + 2.2; const s = (zf() < .5 ? 'zm' : 'zf') + (1 + Math.floor(zf() * 6)); return sprich(s, zf() < .75 ? 'hilfe' : 'weg hier', { art: 'passant', pan, v: klemm((v || .05) * 6, .03, .7) }) > 0; }

    /* Eine Sprechblase in der Welt: gibt es die Zeile, wird sie gesprochen */
    K.blase = function (text, pos) {
      if (!K.da || !pos) return; if (NETZ[text]) { K.held('netz'); return; } let t = glatt(text); if (!t) return; for (const [m, n] of MUSTER) if (m.test(t)) t = glatt(n); const a = ANDERS[t]; if (a) t = glatt(a[Math.floor(zf() * a.length)]); if (!J.alle) { J.alle = new Set(); for (const s in J.stimmen) if (/^(z[mf]|g)\d$/.test(s)) for (const k in J.stimmen[s]) J.alle.add(k); } if (!J.alle.has(t)) return; const w = o.wer(pos); person(w, t, w ? pos : { x: pos.x, y: pos.y, z: pos.z });
    };

    /* ---- Film: Name und Text wie eingeblendet. Der Hauptheld heisst, wie der Spieler ihn nennt ---- */
    const vonWem = (name) => NAME[name] || (o.name && name === o.name('haupt') ? 'haupt' : null);
    K.bossText = (rolle, original) => {
      // Das neue Zitat nur mit passender Tonspur einblenden.
      const e = dialog && J.stimmen[vonWem(rolle)]?.[glatt(original)];
      return e && e[3] ? '„' + e[3] + '“' : original;
    };
    K.film = function (name, text) { if ((!K.da && !bahn) || !text) return 0; const s = vonWem(name); if (!s) return 0; for (const L of laufend) if (L.vorn) stopp(L); return sprich(s, glatt(text), { art: 'film', vorn: true, v: 1.25, vis: o.figur && o.figur(s) }); };
    /* Zeile eines Helfers im Kampf (helfer.js) */
    K.helfer = function (name, text) { const s = vonWem(name); return s && K.da ? sprich(s, glatt(text), { art: 'held', vorn: true, v: 1.2, vis: o.figur && o.figur(s) }) : 0; };

    /* Feste Zeile einer Figur, etwa in einem Heldenauftrag */
    K.sprich = function (stimme, text) { if (!K.da || !an('held')) return 0; for (const L of laufend) if (L.vorn && L.art === 'held') stopp(L); const d = sprich(stimme, glatt(text), { art: 'held', vorn: true, v: 1.2, vis: o.figur && o.figur(stimme) }); if (d) heldRuhe = uhr + d + 6.8; return d; };
    /* ---- Sprueche des gespielten Helden ---- */
    const pause = {}, reihum = {}; let heldRuhe = 0;
    K.held = function (anlass, x) {
      if (!K.da || !an('held')) return 0; anlass = GLEICH[anlass] || anlass; const h = o.held(), l = J.held[h] && J.held[h][anlass], r = HELD[anlass]; if (!l || !r) return 0; const eilig = r[0] === 1;
      if (o.film() || uhr < (pause[anlass] || 0) || !eilig && (uhr < heldRuhe || vorn > 0) || laufend.some((L) => L.art === 'held' && L.bis > uhr)) return 0; if (zf() > r[0]) { pause[anlass] = uhr + r[1] * .4; return 0; }
      const variante = ensemble && anlaesse[h]?.[anlass];
      const k = h + anlass, i = reihum[k] = ((reihum[k] === undefined ? Math.floor(zf() * l.length) : reihum[k] + 1)) % l.length;
      const d = sprich(h, glatt(l[i]), Object.assign({ art: 'held', vorn: true, v: 1.2, vis: o.figur && o.figur(h) }, x), variante ? texte[h][variante[i]] : null);
      if (!d) return 0; pause[anlass] = uhr + r[1]; heldRuhe = uhr + d + 4.5; if (o.zeige) o.zeige(h, l[i], d + (x && x.bei || 0)); return d;
    };
    K.sag = (anlass, x) => K.held(anlass, x);

    /* ---- Boss ---- */
    let bossT = 6, bossWar = null, bossHalb = false; const bossStimme = (b) => b.bossName === 'ABRISS' ? 'abriss' : b.schatten || b.bossName === 'SCHATTEN' ? 'schatten' : 'enforcer';
    K.boss = function (anlass, b, x) { if (!K.da || !b || o.film()) return 0; const s = bossStimme(b), l = J.boss[s] && J.boss[s][anlass]; if (!l) return 0; if (anlass === 'kampf' && (vorn || b.dead || b.staggerT > 0 || b.webT > 0)) return 0;
      const k = s + anlass, last = reihum[k];
      const dist = nahe(b.pos).d;
      let i = anlass !== 'kampf' ? 0 : s === 'schatten' ? (b.attack ? 0 : dist > 5 ? 2 : 1)
        : s === 'abriss' ? (b.attack ? 3 : dist > 5 ? 1 : 0) : (b.attack ? 2 : dist > 4 ? 3 : 0);
      if (i === last) i += 1 + Math.floor(zf() * (l.length-1));
      i %= l.length;
      reihum[k] = i; return sprich(s, glatt(l[i]), Object.assign({ art: 'boss', vorn: true, pos: b.pos, v: 1.9, vis: b.visual }, x)); };

    /* ---- Mithoeren: was passiert gerade? ---- */
    const war = {}; const stieg = (k, v) => { const a = war[k]; war[k] = v; return a !== undefined && v > a; };
    let alltagT = 70, kampfT = 0, ruhigT = 9, kos = 0, umT = 0, telT = 6, staunT = 0, flucht = 0, gegT = 0;
    K.takt = function (dt, i) {
      if (!K.da && !bahn) return; uhr += dt; for (let n = laufend.length - 1; n >= 0; n--) { const L = laufend[n]; if (uhr >= L.bis) { laufend.splice(n, 1); if (L.vorn) vorn--; continue; } if (L.pos && L.g) { const N = nahe(L.pos), t = S.kontext().currentTime; L.g.gain.setTargetAtTime(L.v * N.v * S.pegel('stimmen'), t, .08); if (L.p) L.p.pan.setTargetAtTime(N.pan, t, .08); } }
      if (!K.da) return;
      if (i.ko !== war.ko) { if (war.ko !== undefined && i.ko > war.ko) kos += i.ko - war.ko; war.ko = i.ko; }
      /* Kampf beginnt: erst poebelt einer, dann antwortet der Held */
      if (i.kampf >= .6) { if (ruhigT > 5 && !i.film) { let b = 0; const g = i.gegner; if (g && !g.boss && zf() < .7) { const s = stimmeVon({ c: g, gegner: true }), l = J.gegner[s] || J.gegner.g1; b = person({ c: g, gegner: true }, glatt(l[Math.floor(zf() * l.length)]), g.pos, { v: 1.1 }); } K.held('kampf', { bei: b ? b + .25 : .2 }); kos = 0; gegT = 7 + zf() * 6; } ruhigT = 0; kampfT += dt;
        if ((gegT -= dt) <= 0) { gegT = 9 + zf() * 9; const g = i.gegner; if (g && !g.boss && !g.dead && !vorn && zf() < .7) { const s = stimmeVon({ c: g, gegner: true }), l = J.gegner[s] || J.gegner.g1; person({ c: g, gegner: true }, glatt(l[Math.floor(zf() * l.length)]), g.pos, { v: 1.1 }); } } }
      else { ruhigT += dt; if (kampfT > 0 && ruhigT > 1.6) { if (kos >= 2 && !i.tot) K.held('sieg'); kampfT = 0; kos = 0; } }
      const st = i.kombo >= 25 ? 2 : i.kombo >= 12 ? 1 : 0; if (stieg('kombo', st)) K.held('kombo'); const zu = i.leben < .3 && i.leben > 0 ? 1 : 0; if (stieg('knapp', zu)) K.held('knapp', { bei: .35 }); if (stieg('zorn', i.zorn ? 1 : 0)) K.held('zorn', { bei: .5 });
      if (i.held !== war.held) { war.held = i.held; for (const k in war) if (k[0] === '_') delete war[k]; } const z = i.kraft; if (z) for (const [k, a] of ZAEHLT) if (z[k] !== undefined && stieg('_' + k, z[k])) K.held(a); const m = i.manoever; if (m) { if (stieg('m1', m.abschluss)) K.held('fokus1'); if (stieg('m2', m.welle)) K.held('fokus2'); }
      /* Der Boss droht, wird wuetend und geht nicht wortlos */
      const b = i.boss; if (b !== bossWar) { if (bossWar && bossWar.dead && !b) { K.boss('ende', bossWar, { bei: .5 }); } bossWar = b; bossT = 5 + zf() * 4; bossHalb = false; }
      if (b && !b.dead && !i.film) { const r = b.hpMax ? b.hp / b.hpMax : 1; if (!bossHalb && r < .5) { bossHalb = true; K.boss('getroffen', b); bossT = 9; } else if ((bossT -= dt) <= 0) { bossT = 12 + zf() * 8; if (!vorn) K.boss('kampf', b); } }
      /* Allein unterwegs und lange nichts los: ein Gedanke, hoechstens alle zwei Minuten */
      if (i.kampf < .3 && !i.film && !i.drin && !i.tot && !b && ruhigT > 30) { if ((alltagT -= dt) <= 0) { alltagT = 110 + zf() * 90; K.held('alltag'); } } else alltagT = Math.max(alltagT, 45);
      if ((umT -= dt) <= 0) { umT = .4; umfeld(i); if (o.redet) { plauderer = []; const p = o.ohr(); if (!i.film && !i.drin) for (const c of o.leute()) if (plauderer.length < 4 && Math.abs(c.pos.x - p.x) < 8 && Math.abs(c.pos.z - p.z) < 8 && Math.abs(c.pos.y - p.y) < 3 && o.redet(c)) plauderer.push(c); } }
    };
    const ZAEHLT = [['raketen', 'raketen'], ['wurf', 'speer'], ['sprung', 'teleport'], ['hagel', 'hagel'], ['rauch', 'rauch']];

    /* ---- Was Passanten nebenbei sagen ---- */
    const TELEFON = ['Ja, ich bin gleich da.', 'Nein, ich stehe noch an der Ampel.', 'Endlich Feierabend.', 'Wo bleibt denn der Bus?', 'Hast du das Wetter gesehen? Schirm vergessen.', 'Nein, Mama, ich esse genug.', 'Ich schwöre dir, der ist gerade über mich drüber geflogen.', 'Zehn Minuten Verspätung. Wie immer.', 'Warte kurz, ich verstehe dich ganz schlecht.', 'Kannst du Milch mitbringen?'], STAUNEN = ['Wahnsinn!', 'Da oben! Siehst du das?', 'Das gibt es doch nicht!', 'Das glaubt mir keiner!', 'Ist der echt?', 'Das ist ja mal ein Anzug.', 'Schau mal, da oben auf dem Dach!'], ANGST = ['Weg hier!', 'Hilfe!', 'Vorsicht!', 'Oh mein Gott!', 'Ruft die Polizei!'];
    function umfeld(i) {
      telT -= .4; staunT -= .4; flucht -= .4; if (i.film || i.drin) return; if (telT > 0 && staunT > 0 && flucht > 0) return; const p = o.ohr(); let tel = null, st = null, fl = null, dt_ = 1e9, ds = 1e9, df = 1e9;
      for (const c of o.leute()) { const dx = c.pos.x - p.x, dz = c.pos.z - p.z, dy = c.pos.y - p.y, d = dx * dx + dz * dz + dy * dy; if (d > 520) continue; if (c.state === 'flee') { if (d < df) { df = d; fl = c; } } else if (c.state === 'walk') { if (d < 100 && d < dt_ && o.telefoniert(c)) { dt_ = d; tel = c; } if (d < ds) { ds = d; st = c; } } }
      const los = (c, l, v) => person(o.wer(c.pos), glatt(l[Math.floor(zf() * l.length)]), c.pos, { v });
      if (fl && flucht <= 0) { flucht = 4 + zf() * 4; los(fl, ANGST, 1); } if (tel && telT <= 0) { telT = 11 + zf() * 12; los(tel, TELEFON, .6); } if (st && staunT <= 0 && i.tempo > 13 && ds < 260) { staunT = 9 + zf() * 9; los(st, STAUNEN, 1.2); }
    }
    return K;
  };
})();
