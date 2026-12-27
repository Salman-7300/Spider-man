/* ======================= Stimmen =======================
   Helden, Bosse, Gegner und Passanten sprechen. Alle Zeilen liegen als
   kleine Opus-Aufnahmen hintereinander in assets/ton/stimmen.bin, die Karte
   stimmen.json sagt, wo welche beginnt. Geladen wird nach dem Klick auf
   "Spielen", entpackt erst, wenn eine Zeile wirklich gebraucht wird.

   Der Schluessel ist der Text selbst: Erscheint irgendwo eine Sprechblase
   oder eine Filmzeile, die es als Aufnahme gibt, spricht sie die passende
   Stimme von dort aus. Dazu Sprueche der Helden nach Anlass (HELD).

   window.CITY_STIMMEN(o) -> { lade, blase, film, held, sag, takt, spricht } */
(function () {
  'use strict';
  const ORT = 'assets/ton/', STAND = '6', klemm = (x, a, b) => x < a ? a : x > b ? b : x;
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
    const bahnText = {"haupt":[[0,15229,1.97,"Mira? Was ist denn los?"],
      [15229,22247,2.72,"Okay. Bleib dran. Ich komm zu dir."],
      [37476,31232,4.02,"Kobalt, hörst du mich? Meine Schwester steckt im Zug fest."],
      [68708,13748,1.62,"Hinter dir!"],
      [82456,13342,1.97,"Mira, geh zurück."],
      [95798,20339,2.74,"Ja. Du hast mir echt Angst gemacht."]],"kobalt":[[116137,20752,2.68,"Ich seh den Zug. Zwei Mann am Gleis."],
      [136889,18917,2.27,"Der Träger rutscht! Ich halt ihn!"]],"orkan":[[155806,21695,2.88,"Halt! Da ist noch Strom drauf!"],
      [177501,10722,1.19,"Jetzt!"]],"sehne":[[188223,21540,2.95,"Ich schieß das Schloss ab. Kopf runter!"]],"basalt":[[209763,27995,3.62,"Lass los, ich hab ihn. Zieh die Tür auf!"]],"mira":[[237758,28596,3.82,"Die Fahrgäste sind raus. Aber ... ich krieg die Tür nicht auf."],
      [266354,23712,3.42,"Oh Gott. Die sägen da unten am Träger."],
      [290066,22964,3.17,"Hey, kleiner Bruder. Du zitterst ja."]]};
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
        if(bytes.byteLength!==313030)throw Error('Filmton unvollständig');
        bahn=bytes;
        for(const [id,saetze] of Object.entries(bahnText)){
          for(const e of saetze){ bahnTon.add(e);filmZeilen.set(id+'/'+glatt(e[3]),e); }
        }
        K.bahn=bahnTon.size;
        return true;
      }).catch(()=>{filmLaden=null;return false;});
    };
    const texte = {"haupt":[[0,14040,3.052,"Meine Schwester fährt die letzte Bahn. Jede Nacht, halb zwei."],
      [14040,5736,1.199,"Das ist ihre Strecke."],
      [19776,5194,1.105,"Komm schon, geh ran."],
      [24970,11389,2.534,"Weg von der Tür! Da sind noch Leute drin!"],
      [36359,7005,1.574,"Kobalt? Ich brauch dich hier."],
      [43364,6713,1.441,"Hast du die Bahn gesehen?"],
      [50077,4561,0.973,"Und die Fahrerin?"],
      [54638,8670,1.985,"Gut. Dann holen wir sie da raus."],
      [63308,4032,0.866,"Kopf einziehen!"],
      [67340,5097,1.076,"Ich bin über dir."],
      [72437,5344,1.172,"Zieh ihn zu mir!"],
      [77781,2435,0.49,"Hab dich!"]],"kobalt":[[80216,8695,1.897,"Der Zug steht. Kurz vorm Tunnel."],
      [88911,6083,1.264,"Sie hat alle rausgeholt."],
      [94994,6971,1.478,"Sie selbst sitzt noch fest."],
      [101965,7339,1.614,"Hör mal, wer noch da ist."],
      [109304,4443,0.958,"Ich geh tiefer."],
      [113747,4811,1.017,"Bleib unter mir."],
      [118558,5476,1.168,"Halt ihn da fest!"],
      [124034,3866,0.824,"Hab ihn."],
      [127900,5169,1.105,"Keine Lücke lassen."],
      [133069,5056,1.078,"Antrieb läuft wieder."],
      [138125,3481,0.738,"Ziel erfasst."]],"sehne":[[141606,9968,2.148,"Ich seh sie. Vorn links, hinterm Glas."],
      [151574,6066,1.32,"Geh einen Schritt zurück."],
      [157640,4085,0.895,"Ich deck dich."],
      [161725,5483,1.195,"Dreh ihn zu mir!"],
      [167208,3618,0.793,"Bleib unten."],
      [170826,3880,0.836,"Zu langsam."],
      [174706,6912,1.49,"Genau da wollte ich dich."],
      [181618,3769,0.805,"Ganz ruhig."],
      [185387,6429,1.409,"Du hast da was verloren."],
      [191816,5999,1.288,"Ihr könnt jetzt rauskommen."]],"orkan":[[197815,11965,2.589,"Ich nehm die Spannung von den Gleisen."],
      [209780,8433,1.877,"Na, vermisst du mich?"],
      [218213,8094,1.691,"Aus der Bahn!"],
      [226307,9826,2.158,"Halt dich fest, jetzt kracht's!"],
      [236133,7517,1.53,"Komm näher!"],
      [243650,7028,1.522,"Der saß."],
      [250678,8212,1.572,"Noch mal!"],
      [258890,8025,1.521,"Spürst du das auch?"],
      [266915,9610,2.071,"Jetzt geht's erst richtig los."],
      [276525,9154,2.064,"Durchatmen. Ich bin ja da."]],"basalt":[[285679,12218,2.731,"Sag ihr, sie soll vom Fenster weg. Ich heb den Wagen an."],
      [297897,8618,1.872,"Hinter mich."],
      [306515,8591,1.872,"Ich halt das aus."],
      [315106,8051,1.821,"Jetzt! Gib alles!"],
      [323157,8380,1.683,"Das war's schon?"],
      [331537,6540,1.403,"Steh auf."],
      [338077,9668,1.985,"Keinen Schritt weiter."],
      [347745,9073,1.965,"Hier kommt keiner durch."],
      [356818,7300,1.661,"Ich hab dich. Ganz ruhig."]]};
    function besetzen(datei){
      if(!datei || datei.byteLength!==364118)return;
      ensemble=datei;
      for(const [id,liste] of Object.entries(texte)){
        for(const e of liste){
          neuerTon.add(e);
          J.stimmen[id][glatt(e[3])]=e;
        }
        // Weitere spontane Zeilen nur dort austauschen, wo sie zur Aktion passen.
        const rolle=J.held[id], t=i=>liste[i][3];
        if(id==='haupt')rolle.rettung=[t(11),...rolle.rettung.slice(1)];
        else {
          const index={kobalt:[7,8],orkan:[4,5,6],sehne:[4,5,6],basalt:[4,6,7]}[id];
          rolle.kampf=index.map(t);
          if(id==='kobalt')rolle.raketen=[t(10)];
          if(id==='orkan')rolle.kombo=[t(3),t(8)];
          if(id==='sehne')rolle.kombo=[t(8),t(6)];
          if(id==='basalt')rolle.kombo=[t(5),t(7)];
        }
      }
      K.ensemble=neuerTon.size;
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
      try { const h = async (n) => { const r = await fetch(ORT + n + '?v=' + STAND); if (!r.ok) throw new Error(n + ' ' + r.status); return r; }; const [j, b, clips] = await Promise.all([h('stimmen.json').then((r) => r.json()), h('stimmen.bin').then((r) => r.arrayBuffer()), h('ensemble162.bin').then(r=>r.arrayBuffer()).catch(()=>null)]); J = j; B = b; K.da = true; besetzen(clips);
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
    // Nur bei den fünf Helden: lange digitale Leerstellen zwischen Sätzen
    // verkürzen. Anlaute und echte Atemgeräusche bleiben erhalten.
    const stimmenFarbe = {
      haupt: [165,1.8,-1.9,1.015], sehne: [220,1.65,-2.05,1],
      basalt: [132,3.15,-3.3,.951], orkan: [156,1.7,-1.55,.986],
      kobalt: [275,-1.55,-1.4,1.026]
    };
    const schnitte = new WeakMap();
    function sprechpausen(c,b) {
      if(!b.getChannelData || !c.createBuffer || b.duration<.8) return b;
      if(schnitte.has(b)) return schnitte.get(b);
      const a=b.getChannelData(0), n=Math.round(b.sampleRate*.01), stellen=[];
      let s=0;
      for(let i=0;i+n<a.length;i+=n) {
        let spitze=0; for(let j=i;j<i+n;j+=3) spitze=Math.max(spitze,Math.abs(a[j]));
        if(spitze<.0022) continue;
        if(s && i-s>n*32) stellen.push([s+n*11,i-n*11]);
        s=i+n;
      }
      if(!stellen.length){schnitte.set(b,b);return b;}
      const neu=c.createBuffer(b.numberOfChannels,b.length-stellen.reduce((s,[x,y])=>s+y-x,0),b.sampleRate);
      for(let k=0;k<b.numberOfChannels;k++) {
        const quelle=b.getChannelData(k), ziel=neu.getChannelData(k); let pos=0,alt=0;
        for(const [x,y] of stellen){
          ziel.set(quelle.subarray(alt,x),pos);pos+=x-alt;alt=y;
          for(let j=0;j<n;j++)ziel[pos-1-j]*=j/n;
        }
        ziel.set(quelle.subarray(alt),pos);
      }
      schnitte.set(b,neu);return neu;
    }
    function farbe(c,q,g,h) {
      const profil=stimmenFarbe[h];
      if(!profil || !c.createBiquadFilter){q.connect(g);return;}
      let a=q;
      const eq=(typ,f,k,v)=>{const b=c.createBiquadFilter();b.type=typ;b.frequency.value=f;b.Q.value=k;b.gain.value=v;a.connect(b);a=b;};
      eq('highpass',h==='kobalt'?105:65,.66,0);
      eq('peaking',profil[0],.78,profil[1]); eq('highshelf',5750,.8,profil[2]);
      if(h==='kobalt')eq('peaking',1700,1.2,1.65);
      if(h==='basalt')eq('peaking',2400,1.1,1.5);
      if(c.createDynamicsCompressor){
        const d=c.createDynamicsCompressor();
        d.threshold.value=-16;d.ratio.value=1.95;d.knee.value=9;d.attack.value=.012;d.release.value=.15;
        a.connect(d);a=d;
      }
      a.connect(g);
    }
    function sprich(stimme, text, x) {
      x = x || {};
      const filmTon = x.art==='film' && filmZeilen.get(stimme+'/'+text);
      if ((!K.da && !filmTon) || S.stumm() || !an(x.art)) return 0;
      const e = filmTon || zeile(stimme, text); if (!e) { K.zaehler.fehlt++; return 0; } const c = S.kontext(); if (!c) return 0; const N = x.pos ? nahe(x.pos) : { v: 1, pan: x.pan || 0, d: 0 }; if (N.d > 34) return 0; const v0 = x.v === undefined ? .8 : x.v;
      const L = { e, stimme, text, art: x.art, pos: x.pos || null, v: v0, bis: uhr + e[2] + .25, vorn: !!x.vorn, wer: x.wer || null, vis: x.vis || null, g: null, p: null, q: null }; laufend.push(L); if (L.vorn) vorn++; K.zaehler.gesagt++; K.zaehler[x.art] = (K.zaehler[x.art] || 0) + 1; K.zuletzt = { stimme, text, art: x.art };
      hole(e).then((b) => { if (!b || L.aus) return; const q = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; const profil=stimmenFarbe[stimme];
        if(!neuerTon.has(e) && profil && x.art==='held') b=sprechpausen(c,b);
        q.buffer=b; q.playbackRate.value=x.rate || (!neuerTon.has(e) && profil && x.art==='held' ? profil[3] : 1); g.gain.value = v0 * N.v * S.pegel('stimmen'); if(bahnTon.has(e)) q.connect(g); else farbe(c,q,g,stimme); let a = g; if (p) { p.pan.value = N.pan; g.connect(p); a = p; } a.connect(S.ziel(c, { aussen: !!x.pos })); L.q = q; L.g = g; L.p = p; L.b = b; L.ab = c.currentTime + (x.bei || 0); L.rate=q.playbackRate.value; if(profil && b.duration) L.bis=uhr+(x.bei||0)+b.duration/L.rate+.17; q.start(L.ab); }).catch(() => {});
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
      for (const L of laufend) if (L.vis && L.b && !L.aus && uhr < L.bis && nah(L.vis)) { const w = huelle(L); M.auf(L.vis, w * .62); M.nicke(L.vis, w, t); }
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
      const k = h + anlass, i = reihum[k] = ((reihum[k] === undefined ? Math.floor(zf() * l.length) : reihum[k] + 1)) % l.length, d = sprich(h, glatt(l[i]), Object.assign({ art: 'held', vorn: true, v: 1.2, vis: o.figur && o.figur(h) }, x)); if (!d) return 0; pause[anlass] = uhr + r[1]; heldRuhe = uhr + d + 4.5; if (o.zeige) o.zeige(h, l[i], d + (x && x.bei || 0)); return d;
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
