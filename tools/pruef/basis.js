/* =========================================================================
   Pruefstand: das ECHTE Spiel in einem Browser starten und messen.

   Die Werkzeuge in tools/ lesen Dateien. Vieles laesst sich so aber gar
   nicht beantworten - ob ein Wagen ueber die Bruecke faehrt, ob ein Fuss
   beim Gehen rutscht, ob ein Passant stecken bleibt. Dafuer muss das
   Spiel laufen.

   Dieser Aufbau serviert index.html, game.js und die Assets aus dem Repo
   an einen kopflosen Chromium, wartet bis die Figuren geladen sind und
   gibt Playwrights page zurueck. Alles weitere laeuft ueber window.__dbg
   im Spiel.

   WICHTIG, sonst misst man Standbilder:
     d.frier(true)   haelt animate() an
     d.schritt(dt)   rechnet EINEN Schritt - OHNE zu zeichnen
     d.zeichne()     zeichnet
     d.aufnahme(...) setzt die Kamera und zeichnet sofort
   Ein Bildschirmfoto ohne zeichne() oder aufnahme() zeigt das Bild von
   vor dem Einfrieren.

   Voraussetzungen (bewusst NICHT in tools/package.json, weil sie einen
   ganzen Browser nachladen):
     npm i -D playwright three@0.128.0
     npx playwright install chromium
   Liegt Chromium schon irgendwo, hilft PLAYWRIGHT_CHROMIUM.

   Die Version 0.128.0 ist KEINE Vorsichtsmassnahme, sondern noetig:
   das Spiel laedt genau diese (siehe index.html), und ab three 0.15x
   liegt in build/ gar keine three.min.js mehr. Ein schlichtes
   "npm i -D three" installiert dann etwas, das dieser Pruefstand nicht
   ausliefern kann - jeder Browser-Pruefstand bricht mit "three fehlt"
   ab, obwohl das Paket da ist.

   Aufruf aus einem eigenen Skript:
     const { starte } = require('./basis');
     const { b, page } = await starte(800, 480, 4711);
   ========================================================================= */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const WURZEL = path.resolve(__dirname, '..', '..');
/* three.min.js wird im Spiel vom CDN geholt. Im Pruefstand gibt es kein
   Netz, deshalb wird die Anfrage auf die lokale Kopie umgebogen. */
const THREE_DATEI = path.join(WURZEL, 'tools', 'node_modules', 'three', 'build', 'three.min.js');

/* opt: { touch: true } schaltet den Browser auf Beruehrung um - nur dann
   baut das Spiel seine Touch-Bedienung auf. */
/* opt.autos setzt die Zahl der Fahrzeuge im Umlauf, bevor die Stadt
   gebaut wird - fuer den Vergleich von Verkehrsdichten. */
async function starte(breite, hoehe, seed, opt) {
  if (!fs.existsSync(THREE_DATEI)) {
    throw new Error('three fehlt: npm i -D three im Ordner tools/');
  }
  const start = { args: ['--use-gl=angle', '--use-angle=swiftshader',
                         '--enable-unsafe-swiftshader'] };
  if (process.env.PLAYWRIGHT_CHROMIUM) start.executablePath = process.env.PLAYWRIGHT_CHROMIUM;
  const b = await chromium.launch(start);
  const seiteEin = { viewport: { width: breite || 800, height: hoehe || 500 } };
  if (opt && opt.touch) { seiteEin.hasTouch = true; seiteEin.isMobile = true; }
  const page = await b.newPage(seiteEin);
  page.on('pageerror', (e) => console.log('SEITENFEHLER:', e.message));
  await page.route('**/cdn.jsdelivr.net/**',
    (r) => r.fulfill({ path: THREE_DATEI, contentType: 'application/javascript' }));
  await page.route('http://webhero.test/**', (route) => {
    const p = new URL(route.request().url()).pathname;
    const vorher=opt?.vergleich225 && /^\/assets\/(pack\/)?(civilian[2-8]?|(?:held|boss|gegner)-[a-z]+)\.glb$/.test(p);
    const f = path.join(vorher ? path.resolve(opt.vergleich225) : WURZEL, p === '/' ? '/index.html' : p);
    if ((!vorher && !f.startsWith(WURZEL)) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    const t = f.endsWith('.html') ? 'text/html; charset=utf-8'
            : f.endsWith('.js') ? 'application/javascript'
            : f.endsWith('.css') ? 'text/css'
            : f.endsWith('.webp') ? 'image/webp'
            : 'application/octet-stream';
    route.fulfill({ path: f, contentType: t });
  });
  await page.addInitScript((ein) => {
    window.__WEBHERO_TEST__ = true;
    if (ein.sichtAktiv) {
      window.__WEBHERO_SICHT = true;
      window.__WEBHERO_SPAREN = true;
    }
    if (ein.seed !== null) window.__WEBHERO_SEED = ein.seed;
    if (ein.autos) window.__WEBHERO_AUTOS = ein.autos;
    if (ein.park !== null) window.__WEBHERO_PARKAUTOS = ein.park;
    /* Mehr Verkehr und Parkstreifen: Zahl der zusaetzlichen fahrenden
       Wagen (0 = wie vorher) und Parken ohne Streifen - auch ueber die
       Umgebung ZUSATZVERKEHR=n und OHNE_PARKSTREIFEN=1, damit jeder
       Pruefstand den Stand davor messen kann. */
    if (ein.zusatzVerkehr !== null) window.__WEBHERO_ZUSATZVERKEHR = ein.zusatzVerkehr;
    if (ein.ohneParkstreifen) window.__WEBHERO_OHNE_PARKSTREIFEN = 1;
    if (ein.streetSpur) window.__WEBHERO_STREETSPUR = ein.streetSpur;
    /* CITY V2 Stufe 5: Hoehenschwelle, ab der ein Haus ein echtes Modell
       bekommt statt prozedural zu bleiben. Damit lassen sich Kandidaten
       vergleichen, ohne game.js anzufassen. */
    if (ein.hybrid) window.__WEBHERO_HYBRID = ein.hybrid;
    /* Nur fuer den Pruefstand: so tun, als waere eine der vorbereiteten
       Modellplatzierungen ungueltig - nach so vielen Stueck wird
       abgebrochen. */
    if (ein.modellFehler) window.__WEBHERO_MODELLFEHLER = ein.modellFehler;
    /* Nur zum Messen: die Hindernisse der Dachaufbauten abschalten -
       derselbe Stadtplan, aber der Stand vor problem-1 Punkt 5. */
    if (ein.dachAlt) window.__WEBHERO_DACH_ALT = 1;
    /* Nur zum Messen: die Dachkrone im Stand vor problem-1 Punkt 6. */
    if (ein.kroneAlt) window.__WEBHERO_KRONE_ALT = 1;
    /* Nur zum Messen: die Sturzflug-Schwelle ohne Hysterese. */
    if (ein.sturzAlt) window.__WEBHERO_STURZ_ALT = 1;
    /* Nur zum Messen: Eckenwechsel ohne Bogen, Stand vor problem-2 A. */
    if (ein.eckAlt) window.__WEBHERO_ECK_ALT = 1;
    /* Nur zum Messen: Kamerastrahl faellt auf null, sobald sein Anfang in
       der aufgeblasenen Huelle liegt - Stand vor problem-2 A.1. */
    if (ein.kamEngAlt) window.__WEBHERO_KAMENG_ALT = 1;
    /* Nur zum Messen: Rohre und Antennen ohne Hindernis, Stand vor
       problem-2 Punkt B. */
    if (ein.duennAlt) window.__WEBHERO_DUENN_ALT = 1;
    /* Nur zum Messen: ganze Kolliderseite kletterbar, Stand vor A.2. */
    if (ein.flaecheAlt) window.__WEBHERO_FLAECHE_ALT = 1;
    /* Nur zum Messen: Kamera zieht immer gleich langsam nach. */
    if (ein.kamNachAlt) window.__WEBHERO_KAMNACH_ALT = 1;
    /* Nur zum Messen: Kletterflaechen ohne Tiefenkarte der sichtbaren
       Fassade - Stand vor Human Rejection Pass 2, Blocker 1. */
    if (ein.fassAlt) window.__WEBHERO_FASS_ALT = 1;
    /* Nur zum Messen: Kamera ohne Ausweichlagen - Stand vor Human
       Rejection Pass 2, Blocker 2. */
    if (ein.kamAusAlt) window.__WEBHERO_KAMAUS_ALT = 1;
    if (ein.kollQuelle) window.__WEBHERO_KOLL_QUELLE = 1;
    if (ein.kamSichtAlt) window.__WEBHERO_KAM_SICHT_ALT = 1;
    if (ein.dachlebenAlt) window.__WEBHERO_DACHLEBEN_ALT = 1;
    if (ein.duennKlasse) window.__WEBHERO_DUENN_KLASSE = ein.duennKlasse;
    if (ein.fadeAlt) window.__WEBHERO_FADE_ALT = 1;
    /* Nur zum Messen: die Modellkrone als EIN Quader (vor dem
       FlatFacade-Top-out-Pass) bzw. das Ueberziehen ohne Landepruefung. */
    if (ein.kroneTeileAlt) window.__WEBHERO_KRONE_TEILE_ALT = 1;
    if (ein.kanteLandungAlt) window.__WEBHERO_KANTE_LANDUNG_ALT = 1;
    /* Nur zum Messen: ModernOffice_1 ohne Erdgeschoss-Profil (die ganze
       Hauskiste auch unter der Arkade, Stand vor der Arkaden-Aufgabe). */
    if (ein.bodenProfilAlt) window.__WEBHERO_BODEN_PROFIL_ALT = 1;
    /* Nur zum Messen: Ankleben/Climb-Owner fragen wieder die grobe
       Hauskiste statt der massiven Erdgeschoss-Geometrie (Stand ba014f6). */
    if (ein.bodenOwnerAlt) window.__WEBHERO_BODEN_OWNER_ALT = 1;
    /* Nur zum Messen: Downtown_Brutal_1 ohne Grundriss-Raster (die ganze
       Hauskiste auch in der offenen Erdgeschosshalle, Stand 97849d6). */
    if (ein.bodenRasterAlt) window.__WEBHERO_BODEN_RASTER_ALT = 1;
    /* Nur zum Messen: Leuchtreklame wie vor der MO1-West-Aufgabe (0,16 m
       tiefe Kiste 0,06 m vor der Kolliderebene, mit Halter). */
    if (ein.neonAlt) window.__WEBHERO_NEON_ALT = 1;
    /* Nur fuer Vorher-Bilder: die Leuchtreklame wie vor Paket 3 bauen. */
    if (ein.neonAn) window.__WEBHERO_NEON_AN = 1;
    /* Nur zum Messen: Kletterhaut nur ueber den Fussabdruck, ohne den
       Koerperrahmen der gezeigten Figur (Stand vor problem-2, Ueberhaenge). */
    if (ein.koerperHautAlt) window.__WEBHERO_KOERPERHAUT_ALT = 1;
    /* Nur zum Messen: Kampf ohne die Teile des Mega-Updates M2
       (Wand-/Luft-Finisher, Rollentaktik, Kameraimpuls). */
    if (ein.kampfAlt) window.__WEBHERO_KAMPF_ALT = 1;
    /* Nur zum Messen: Bewegung ohne die Teile des Mega-Updates M3
       (Zip-Armblende, Zip -> Wandlauf, Fluss). */
    if (ein.flussAlt) window.__WEBHERO_FLUSS_ALT = 1;
    /* Nur zum Messen: Tiefenversatz der Tafel in Stufen (0 = aus). */
    if (ein.neonVersatz !== null) window.__WEBHERO_NEON_VERSATZ = ein.neonVersatz;
    /* Nur zum Messen: Kletterhaut ohne die Leuchttafeln (Stand vor dem
       Neon Climb Overlay) bzw. Tafeln jenseits HAUT_MAX immer auf der
       Kiste (Stand vor 3445 Ost). */
    if (ein.neonUeberAlt) window.__WEBHERO_NEON_UEBER_ALT = 1;
    if (ein.neonEbeneAlt) window.__WEBHERO_NEON_EBENE_ALT = 1;
    /* Nur zum Messen: Blickpunkt auf fester Hoehe (Stand vor KAM_POSE). */
    if (ein.kamPoseAlt) window.__WEBHERO_KAM_POSE_ALT = 1;
    /* Nur zum Messen: Kletterhaut aus (Stand vor
       problem-3, Blocker 1). */
    if (ein.proxyAlt) window.__WEBHERO_PROXY_ALT = 1;
    /* Nur zum Messen: Kamera ohne den Zustand CLIMB_TOP_OUT (Stand vor
       problem-3, Blocker 2). */
    if (ein.topAlt) window.__WEBHERO_TOPOUT_ALT = 1;
    /* Nur zum Messen: CLIMB_TOP_OUT beginnt wie vorher fest 1,2 m unter
       der Kante (ohne Vorausschau auf den Kamerapfad). */
    if (ein.topVorausAlt) window.__WEBHERO_TOPVORAUS_ALT = 1;
    /* Nur zum Messen: Gleithaltung ohne die gespiegelten Gelenkziele
       (Stand vor problem-3, Blocker 3). */
    if (ein.gelenkAlt) window.__WEBHERO_GLEIT_GELENK_ALT = 1;
    if (ein.fadeMin !== null && ein.fadeMin !== undefined) window.__WEBHERO_FADE_MIN = ein.fadeMin;
    /* Nur zum Messen: die Tiefenkarte waehrend des Kletterns
       abschalten (siehe FASS_IM_LAUF_AUS). */
    if (ein.fassLaufAus) window.__WEBHERO_FASS_LAUF_AUS = 1;
    /* Nur zum Messen: Rumpfpruefung aus (Stand vor Ort-1-Fix). */
    if (ein.rumpfAlt) window.__WEBHERO_RUMPF_ALT = 1;
    /* Nur zum Messen: die Wiederholungsbremsen aus Teil E abschalten,
       damit derselbe Pruefstand beide Verhaltensweisen messen kann. */
    if (ein.wdhAlt) window.__WEBHERO_WDH_ALT = 1;
    /* Nur zum Messen: welche der drei Wiederholungsbremsen aus Teil E an
       sind - A ungleiche Lotbreiten, B Fassade, C Modellwahl. */
    if (ein.bremsen !== null) window.__WEBHERO_BREMSEN = ein.bremsen;
    /* Nur zum Messen: die Wandsuche an der Zeilennaht abschalten, damit
       derselbe Pruefstand das Verhalten vor und nach der Korrektur
       messen kann. */
    if (ein.nahtAlt) window.__WEBHERO_NAHT_ALT = 1;
    /* Nur zum Messen: die Stadt ohne die Strassenbaeume und -moebel aus
       CITY V2 Stufe 6A (Stand vor 6A, derselbe Code). */
    if (ein.ohneSD) window.__WEBHERO_OHNE_SD = 1;
    /* ---- Gleich nach dem Laden einfrieren (Stufe 7A) ----
       Zwischen actorsReady und dem ersten frier(true) eines Skripts laeuft
       das Spiel einige Sekunden in Echtzeit weiter - auf SwiftShader mal
       dreissig, mal hundert Bilder. Die Passanten stehen danach jedes Mal
       woanders, und zwei Laeufe mit demselben Code zeigten an demselben
       Ort 0 und 3 Figuren. Mit dieser Option haelt das Spiel im ERSTEN Bild
       nach actorsReady an, bevor dort simuliert wird; der Pruefstand rechnet
       danach selbst in festen Schritten. Das Spiel merkt davon nichts:
       umgebogen wird nur requestAnimationFrame dieser Seite. */
    /* Stufe 7A: Zahl der zusaetzlichen Strassenpassanten (Kandidaten wie
       bei den Wagen) und Figuren ohne Sichtfeld-Pruefung (Stand davor). */
    if (ein.zivis !== null) window.__WEBHERO_ZIVIS = ein.zivis;
    if (ein.ziviCullAlt) window.__WEBHERO_ZIVI_CULL_ALT = 1;
    if (ein.frierSofort) {
      const rafOrig = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => rafOrig((t) => {
        const d = window.__dbg;
        if (d && d.actorsReady && !window.__frierSofortGetan) { window.__frierSofortGetan = true; d.frier(true); }
        cb(t);
      });
    }
  }, { seed: seed === undefined ? null : seed, autos: (opt && opt.autos) || 0,
       sichtAktiv: !!(opt && opt.sichtAktiv),
       frierSofort: !!(opt && opt.frierSofort),
       zivis: (opt && typeof opt.zivis === 'number') ? opt.zivis : null,
       ziviCullAlt: !!(opt && opt.ziviCullAlt),
       park: (opt && opt.park !== undefined) ? opt.park : null,
       zusatzVerkehr: (opt && typeof opt.zusatzVerkehr === 'number') ? opt.zusatzVerkehr
         : (process.env.ZUSATZVERKEHR !== undefined && process.env.ZUSATZVERKEHR !== '') ? +process.env.ZUSATZVERKEHR : null,
       ohneParkstreifen: !!((opt && opt.ohneParkstreifen) || process.env.OHNE_PARKSTREIFEN === '1'),
       streetSpur: (opt && opt.streetSpur) || 0,
       hybrid: (opt && opt.hybrid) || 0,
       modellFehler: (opt && opt.modellFehler) || 0,
       wdhAlt: !!(opt && opt.wdhAlt),
       bremsen: (opt && typeof opt.bremsen === 'string') ? opt.bremsen : null,
       nahtAlt: !!(opt && opt.nahtAlt),
       ohneSD: !!(opt && opt.ohneSD),
       dachAlt: !!(opt && opt.dachAlt),
       kroneAlt: !!(opt && opt.kroneAlt),
       sturzAlt: !!(opt && opt.sturzAlt),
       eckAlt: !!(opt && opt.eckAlt),
       kamEngAlt: !!(opt && opt.kamEngAlt),
       duennAlt: !!(opt && opt.duennAlt),
       flaecheAlt: !!(opt && opt.flaecheAlt),
       kamNachAlt: !!(opt && opt.kamNachAlt),
       fassAlt: !!(opt && opt.fassAlt),
       kamAusAlt: !!(opt && opt.kamAusAlt),
       kollQuelle: !!(opt && opt.kollQuelle),
       kamSichtAlt: !!(opt && opt.kamSichtAlt),
       dachlebenAlt: !!(opt && opt.dachlebenAlt),
       duennKlasse: (opt && opt.duennKlasse) || null,
       fadeAlt: !!(opt && opt.fadeAlt),
       kroneTeileAlt: !!(opt && opt.kroneTeileAlt),
       kanteLandungAlt: !!(opt && opt.kanteLandungAlt),
       bodenProfilAlt: !!(opt && opt.bodenProfilAlt),
       bodenOwnerAlt: !!(opt && opt.bodenOwnerAlt),
       bodenRasterAlt: !!(opt && opt.bodenRasterAlt),
       neonAlt: !!(opt && opt.neonAlt),
       neonAn: !!(opt && opt.neonAn),
       koerperHautAlt: !!(opt && opt.koerperHautAlt),
       kampfAlt: !!(opt && opt.kampfAlt),
       flussAlt: !!(opt && opt.flussAlt),
       neonVersatz: opt && typeof opt.neonVersatz === 'number' ? opt.neonVersatz : null,
       neonUeberAlt: !!(opt && opt.neonUeberAlt),
       neonEbeneAlt: !!(opt && opt.neonEbeneAlt),
       kamPoseAlt: !!(opt && opt.kamPoseAlt),
       proxyAlt: !!(opt && opt.proxyAlt),
       topAlt: !!(opt && opt.topAlt),
       topVorausAlt: !!(opt && opt.topVorausAlt),
       gelenkAlt: !!(opt && opt.gelenkAlt),
       fadeMin: opt && opt.fadeMin !== undefined ? opt.fadeMin : null,
       fassLaufAus: !!(opt && opt.fassLaufAus),
       rumpfAlt: !!(opt && opt.rumpfAlt),
       ohneHaeuser: !!(opt && opt.ohneHaeuser) });
  /* ---- Rueckfalltest: haeuser.glb mit 404 beantworten ----
     WICHTIG: diese Route wird NACH der Sammelroute registriert. Playwright
     nimmt bei mehreren passenden Routen die ZULETZT registrierte - stand
     sie davor, lieferte die Sammelroute die Datei trotzdem aus, und der
     Test mass dann einen ganz normalen Lauf. Genau das ist passiert:
     "ohne haeuser.glb" meldete 413 gesetzte Modelle. */
  if (opt && opt.ohneHaeuser) {
    await page.route('**/assets/haeuser.glb',
      (r) => r.fulfill({ status: 404, body: 'nicht da' }));
  }
  await page.goto(opt?.salto22?'http://webhero.test/?salto=22':'http://webhero.test/');
  await page.waitForFunction(() => window.__dbg && window.__dbg.actorsReady, undefined, { timeout: 150000 });
  /* ---- Warten, bis die STADT wirklich steht ----
     actorsReady meldet nur die Figuren. assets/haeuser.glb (2,8 MB) wird
     als LETZTE aller rund 300 GLB-Dateien angefordert; erst danach
     ersetzt setzeHausModelle() die einfachen Fassadenkisten durch 287
     Hausmodelle und 37 gebaute Hochhaeuser.
     Gemessen: 1,8 Sekunden nach actorsReady steht davon NICHTS, nach drei
     Sekunden alles. Wer frueher misst, misst eine andere Stadt - mir sind
     damit eine LOD-Messung und eine Reihe Bildschirmfotos verdorben. */
  /* Beim Rueckfalltest wird haeuser.glb absichtlich nicht ausgeliefert -
     dann auf die Modelle zu warten hiesse, eine Minute auf etwas zu
     warten, das per Absicht nicht kommt. */
  if (!(opt && opt.ohneHaeuser || opt && opt.modellFehler)) {
    await page.waitForFunction(() => {
      let n = 0;
      window.__dbg.szene.traverse((o) => {
        if (o.userData && o.userData.visualKind === 'tower') n++;
      });
      return n > 0;
    }, undefined, { timeout: 60000 }).catch(() => {
      console.log('WARNUNG: die Hausmodelle sind nicht erschienen - '
                + 'die Messung laeuft auf den einfachen Fassadenkisten.');
    });
  } else {
    /* Trotzdem warten, bis der Ladeversuch durch ist - beim erzwungenen
       Fehlschlag laedt die Datei ja, es wird nur nichts gesetzt. */
    await page.waitForTimeout(8000);
  }
  await page.waitForTimeout(900);
  /* ---- Und jetzt warten, bis sich an der Szene NICHTS mehr aendert ----
     Die Abfrage darueber wartet auf den ERSTEN Turm. Danach laufen aber
     noch stadtteile.glb (Requisiten und fertige Haeuser) und
     stadtmoebel.glb (Ampel, Laterne, Poller, Beet) weiter ein, und
     setzeHausModelle() setzt noch. Wer in dieses Fenster hinein misst,
     misst eine halb geladene Stadt.

     Gemessen hat mich das eine falsche Schlussfolgerung gekostet: bei
     Keim 777 kamen fuer denselben Stand 848,5 / 857 / 863 / 936 / 943 /
     948 Zeichenaufrufe heraus - rund hundert Streuung. Ich hatte daraus
     erst gelesen, eine eigene Aenderung habe 93 Aufrufe gekostet. Sie
     hat es nicht; die Ladewolke war es. Die Zahl der Szenenobjekte
     schwankte zwischen den Laeufen um 170.

     Gewartet wird deshalb, bis die Zahl der Objekte in der Szene vier
     Abfragen lang (also rund anderthalb Sekunden) gleich bleibt. Das
     kommt ohne eine Liste aller Ladevorgaenge aus - was immer noch
     nachkommt, faellt auf. */
  await page.waitForFunction(() => {
    let n = 0;
    window.__dbg.szene.traverse(() => n++);
    const w = window.__pruefStand || (window.__pruefStand = { n: -1, gleich: 0 });
    if (n === w.n) w.gleich++; else { w.n = n; w.gleich = 0; }
    return w.gleich >= 4;
  }, undefined, { timeout: 60000, polling: 400 }).catch(() => {
    console.log('WARNUNG: die Szene kam nicht zur Ruhe - die Messung '
              + 'kann eine halb geladene Stadt zeigen.');
  });
  await page.evaluate(() => {
    const o = document.getElementById('overlay');
    if (o) o.style.display = 'none';
  });
  return { b, page };
}

/* ---- "-" ist kein Dateiname ----
   Mehrere Pruefstaende nehmen ihren Ausgabepfad aus argv und schreiben
   ihn mit writeFileSync. Wird "-" als Platzhalter uebergeben, weil erst
   das NAECHSTE Argument gemeint ist, legen sie eine Datei namens "-" an.
   Genau das ist passiert: die Datei landete im Repo und wurde
   mitversioniert - sie liess sich nur mit "./-" wieder loeschen.
   Pruefstaende benutzen dafuer ausgabePfad(). */
function ausgabePfad(v) {
  if (!v || v === '-') return null;
  /* Benannte Argumente wie "seed=1234" oder "bremsen=AB" sind KEINE
     Dateinamen. Ohne diese Zeile hat stadtbestand.js eine Datei namens
     "seed=4711" ins Repo geschrieben - derselbe Fehler wie zuvor mit
     "-", nur eine Stufe subtiler: das Argument sah nach einem Pfad aus,
     weil es an der Stelle des Vergleichspfads stand. */
  if (/^[a-z]+=/.test(v)) return null;
  return v;
}

module.exports = { starte, ausgabePfad };
