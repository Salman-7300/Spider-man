/* ======================= Feste Formen =======================
   Passanten, Autos und Gegner bekamen ihre Felder nach und nach: 224
   Passanten hatten nach einer Minute 165 verschiedene Bauplaene. Der Browser
   uebersetzt seine schnellen Funktionen je Bauplan und warf sie deshalb
   staendig wieder weg. Hier entstehen alle mit denselben Feldern in
   derselben Reihenfolge; was noch nicht gilt, ist undefined wie vorher.
   window.CITY_FORMEN -> { zivi(o), auto(o), gegner(o) }   (?formen=alt) */
(function () {
  'use strict';
  if (/[?&]formen=alt/.test(typeof location === 'undefined' ? '' : location.search)) return;
  function Zivi() {
    this.visual = undefined; this.loop = undefined; this.wp = undefined; this.knoten = undefined; this.pos = undefined; this.vel = undefined;
    this.radius = undefined; this.eingestiegen = undefined; this.facing = undefined; this.phase = undefined; this.speed = undefined; this.neugier = undefined;
    this.mut = undefined; this.gesellig = undefined; this.state = undefined; this.gehZustand = undefined; this.route = undefined; this.routeI = undefined;
    this.warteT = undefined; this.querT = undefined; this.sozialPartner = undefined; this.sozialCd = undefined; this.vorsicht = undefined; this.fleeT = undefined;
    this.hurtT = undefined; this.hp = undefined; this.savedCd = undefined; this.onGround = undefined; this.wall = undefined; this.wegLust = undefined;
    this.look = undefined; this.ziviNr = undefined; this.dtRest = undefined; this.handy = undefined; this.handyInHand = undefined; this.schirmTyp = undefined;
    this.schirm = undefined; this.schirmInHand = undefined; this.sozialSuchT = undefined; this.saSuchT = undefined; this.gafft = undefined; this.filmt = undefined;
    this.staunT = undefined; this.gaffZiel = undefined; this.handyLaeufer = undefined; this.spurKnoten = undefined; this.spurVersatz = undefined; this.wechselBild = undefined;
    this.weichT = undefined; this.weichX = undefined; this.weichZ = undefined; this.gehG = undefined; this.poseT = undefined; this.gaffPose = undefined;
    this.ausweichT = undefined; this.ausweichW = undefined; this.ausweichSeite = undefined; this.vorPos = undefined; this.festMess = undefined; this.festLetzte = undefined;
    this.festGezaehlt = undefined; this.gleitX = undefined; this.gleitZ = undefined; this.festStufeN = undefined; this.festAlt = undefined; this.saSuchN = undefined;
    this.saDurchlauf = undefined; this.saAnker = undefined; this.saPlatz = undefined; this.saArt = undefined; this.saDauer = undefined; this.saT = undefined;
    this.saW = undefined; this.saFlucht = undefined; this.saWeg = undefined; this.saWegI = undefined; this.saPhase = undefined; this.saBis = undefined;
    this.saHinStart = undefined; this.saHinMax = undefined; this.ruhePose = undefined; this.saStart = undefined; this.saLage = undefined; this.saCd = undefined;
    this.pruefT = undefined; this.losT = undefined; this.warteVersatz = undefined; this.frei = undefined; this.handyMix = undefined; this.ruheMix = undefined;
    this.autoWeg = undefined; this.autoWegX = undefined; this.autoWegZ = undefined; this.ausweichX = undefined; this.ausweichZ = undefined; this.begleiter = undefined;
    this.zielSuchT = undefined; this.saMass = undefined; this.fleeMessT = undefined; this.fleeWeit = undefined; this.fleeAlt = undefined; this.fleeDreh = undefined;
    this.aktivT = undefined; this.saPartnerT = undefined; this.eventId = undefined; this.eventRolle = undefined; this.sozialT = undefined; this.sozialDauer = undefined;
    this.sozialArt = undefined; this.festT = undefined; this.letzteDist = undefined; this.saW0 = undefined; this.saAufDauer = undefined; this.saPlatzWeg = undefined;
    this.zugFahrt = undefined; this.sitzIdx = undefined; this.bahnsteig = undefined; this.steigSeite = undefined; this.metro = undefined; this.hilfeBar = undefined;
    this.kreuz = undefined; this.heimat = undefined; this.sozialSuchN = undefined; this.waypoint = undefined; this.menge = undefined; this.jubelt = undefined;
    this.dachRettung = undefined; this.imWagen = undefined; this.megaHeim = undefined; this.geisel = undefined; this.mitfahrt = undefined; this.storyRolle = undefined;
    this.massSitz = undefined; this.geiselSitzY = undefined; this.zeuge = undefined;
  }
  function Auto() {
    this.axis = undefined; this.lane = undefined; this.dir = undefined; this.s = undefined; this.sMin = undefined; this.sMax = undefined;
    this.speed = undefined; this.tempoJetzt = undefined; this.hupCd = undefined; this.typ = undefined; this.mesh = undefined; this.vx = undefined;
    this.vz = undefined; this.hitCd = undefined; this.kurve = undefined; this.kreuzung = undefined; this.nr = undefined; this.aus = undefined;
    this.offen = undefined; this.gleitZ = undefined; this.gleitX = undefined; this.planId = undefined; this.will = undefined; this.plan = undefined;
    this.wartBogen = undefined; this.raeumT = undefined; this.stauT = undefined; this.fed = undefined; this.bogen = undefined; this.bogenWart = undefined;
    this.quer = undefined; this.fussgaenger = undefined; this.um = undefined; this.eventId = undefined; this.altTempo = undefined; this.diebstahl = undefined;
    this.leer = undefined; this.flucht = undefined; this.unfall = undefined; this.held = undefined; this.notfall = undefined; this.notfallEinsatz = undefined;
    this.sirene = undefined; this.blaulichtAn = undefined; this.rammT = undefined;
  }
  function Gegner() {
    this.visual = undefined; this.hpBar = undefined; this.cocoon = undefined; this.pos = undefined; this.vel = undefined; this.radius = undefined;
    this.facing = undefined; this.phase = undefined; this.typ = undefined; this.warn = undefined; this.blockZ = undefined; this.umwegT = undefined;
    this.umwegSeite = undefined; this.blockiertT = undefined; this.inDerLuft = undefined; this.geworfen = undefined; this.betaeubtT = undefined; this.dieb = undefined;
    this.bewacht = undefined; this.ausweichCd = undefined; this.iFrames = undefined; this.hp = undefined; this.hpMax = undefined; this.blockT = undefined;
    this.blockCd = undefined; this.warnT = undefined; this.mut = undefined; this.finteT = undefined; this.komboRest = undefined; this.paradeT = undefined;
    this.paradeCd = undefined; this.paradeFehlT = undefined; this.paradeAnzeigeT = undefined; this.paradePlan = undefined; this.poiseSchutzT = undefined; this.kippT = undefined;
    this.quelle = undefined; this.abbau = undefined; this.abbauT = undefined; this.state = undefined; this.target = undefined; this.waypoint = undefined;
    this.waitT = undefined; this.attackT = undefined; this.attackCd = undefined; this.attack = undefined; this.staggerT = undefined; this.webT = undefined;
    this.webStufe = undefined; this.dead = undefined; this.deadT = undefined; this.gang = undefined; this.onGround = undefined; this.wall = undefined;
    this.liegt = undefined; this.blendMats = undefined; this.vergeblichT = undefined; this.rueckzugT = undefined; this.rueckzugCd = undefined; this.poiseRest = undefined;
    this.guard = undefined; this.schrittZ = undefined; this.schrittX = undefined; this.vorPos = undefined; this.festStufeN = undefined; this.festMess = undefined;
    this.festAlt = undefined; this.letzteBlockade = undefined; this.gangTempo = undefined; this.geht = undefined; this.laufPunkt = undefined; this.gehtRueck = undefined;
    this.gangDreh = undefined; this.ausweichT = undefined; this.ausweichW = undefined; this.ausweichSeite = undefined; this.ringWinkel = undefined; this.hochT = undefined;
    this.schlagPlan = undefined; this.klingeGeplant = undefined; this.warnMax = undefined; this.warnSchwer = undefined; this.warnKeinKonter = undefined; this.haltW = undefined;
    this.haltR = undefined; this.gangWeg = undefined; this.letzterHieb = undefined; this.finte = undefined; this.elite = undefined; this.eliteZeichen = undefined;
    this.anfuehrer = undefined; this.schildW = undefined; this.eventId = undefined; this.eventRolle = undefined; this.chef = undefined; this.boss = undefined;
    this.bossName = undefined; this.bossT = undefined; this.slamBis = undefined; this.dominoBis = undefined; this.schleuder = undefined; this.gewandet = undefined;
    this.gefedert = undefined; this.sturz = undefined; this.ein = undefined; this.uebSteht = undefined; this.training = undefined; this.finish = undefined;
    this.netzWand = undefined; this.anWand = undefined; this.gehalten = undefined; this.luftFinish = undefined; this.wandFinish = undefined; this.kontaktZeit = undefined;
    this.abfangZeit = undefined; this.antwort = undefined; this.abwehr = undefined; this.standW = undefined;
    this.fuss = undefined; this.fussW = undefined; this.lauf = undefined; this.laufW = undefined; this.gkStand = undefined; this.gkVx = undefined; this.gkVz = undefined; this.nieder = undefined; this.nachPose = undefined; this.flugT = undefined; this.vor = undefined; this.greift = undefined;
  }
  /* Objekte werden an manchen Stellen gleich nach dem Bau verglichen oder
     gemerkt, deshalb immer VOR dem Einhaengen umwandeln. */
  const als = (F) => (o) => Object.assign(new F(), o);
  window.CITY_FORMEN = { zivi: als(Zivi), auto: als(Auto), gegner: als(Gegner) };
})();
