/* ======================= Zwei Helden, ein Kampf =======================
   Der Partner springt auf Tastendruck fuer dich ein (X). Wer gerade gekaempft
   hat, bleibt noch ein paar Sekunden als Mitstreiter dabei (helfer.js). Jeder
   Treffer fuellt den Duo-Balken; ist er voll, schlagen beide gemeinsam zu (Y):
   der gespielte Held bereitet vor, der Partner macht den Abschluss. Jeder Held
   kann beides, so ergibt jedes Paar einen eigenen Angriff.

   Dazu die Staerke jedes Helden: SALTO in der Luft, KOBALT auf Abstand, ORKAN
   gegen Gruppen, SEHNE gegen Ahnungslose, BASALT gegen Schwere.

   window.CITY_WECHSEL(T, o) -> { taste, duo, takt, fuehrt, nachBild, kamera,
     staerke, treffer, partner, stand } - siehe wechselEinrichten in game.js */
(function () {
  'use strict';
  const NAMEN = { 'haupt+kobalt': 'Netz und Nova', 'haupt+orkan': 'Sturmnetz', 'haupt+sehne': 'Fadenkreuz', 'basalt+haupt': 'Abrissschaukel', 'kobalt+orkan': 'Überspannung', 'kobalt+sehne': 'Zielerfassung', 'basalt+kobalt': 'Schwerlast', 'orkan+sehne': 'Donnerhagel', 'basalt+orkan': 'Grollen', 'basalt+sehne': 'Steinschlag' };
  const STARK = { haupt: { kurz: 'stark in der Luft', treffer: 'Luftkampf', mal: 1.4 }, kobalt: { kurz: 'stark auf Abstand', treffer: 'Auf Abstand', mal: 1.35 }, orkan: { kurz: 'stark gegen Gruppen', treffer: 'Überschlag', mal: 1 }, sehne: { kurz: 'stark gegen Ahnungslose', treffer: 'Lautlos', mal: 2 }, basalt: { kurz: 'stark gegen Schwere', treffer: 'Gegen Schwere', mal: 1.5 } };
  // Sprachausgabe und Titel verwenden denselben Wortlaut.
  const RUFE = {
  "wechsel": {
    "haupt": [
      "Kopf einziehen!",
      "Ich bin über dir."
    ],
    "kobalt": [
      "Ich geh tiefer.",
      "Bleib unter mir."
    ],
    "sehne": [
      "Geh einen Schritt zurück.",
      "Ich deck dich."
    ],
    "orkan": [
      "Na, vermisst du mich?",
      "Aus der Bahn!"
    ],
    "basalt": [
      "Hinter mich.",
      "Ich halt das aus."
    ]
  },
  "duo": {
    "haupt": [
      "Zieh ihn zu mir!"
    ],
    "kobalt": [
      "Halt ihn da fest!"
    ],
    "sehne": [
      "Dreh ihn zu mir!"
    ],
    "orkan": [
      "Halt dich fest, jetzt kracht's!"
    ],
    "basalt": [
      "Jetzt! Gib alles!"
    ]
  }
};
  const paar = (a, b) => NAMEN[[a, b].sort().join('+')] || 'Duo-Angriff';
  window.CITY_WECHSEL = function (T, o) {
    const p = o.player, G = o.enemies, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (v, a, b) => v < a ? a : v > b ? b : v, weich = (u) => u * u * (3 - 2 * u), zu = () => Math.random() * 2 - 1, H = o.helden;
    const S = { cd: 0, balken: 0, laeuft: false, E: null, D: null, gesehen: new Set([H.jetzt]), zaehler: { gewechselt: 0, duo: 0, stark: 0 }, STARK, paar }; let wunsch = o.einst.partner || null, druck = null, rederuhe = 0, stark = 0, ketteCd = 0, holT = .12;
    const lebt = (e) => e && !e.dead && e.pos && G.indexOf(e) >= 0, mitte = (e) => V(e.pos.x, e.pos.y + 1.1 * ((e.typ && e.typ.groesse) || 1), e.pos.z), boden = (x, z, y) => o.boden(x, z, y);
    const kaempft = (e) => lebt(e) && !e.gehalten && !e.unsichtbar && !e.anWand && (e.state === 'chase' || e.state === 'attack' || e.target === 'player' || e.boss);
    const handV = (v, s) => { const k = v && v.knochen, h = k && (s === 'L' ? k.lefthand : k.righthand); return h ? h.getWorldPosition(V()) : V(p.pos.x, p.pos.y + 1.3, p.pos.z); };
    const name = (id) => H.held(id).name, farbe = (id) => '#' + H.held(id).farbe.toString(16).padStart(6, '0');

    const spruchNr = {}; const ruf = (id, art) => { const l = RUFE[art][id], k = id + art; spruchNr[k] = spruchNr[k] === undefined ? Math.floor(Math.random() * l.length) : spruchNr[k] + 1; o.sprich(id, l[spruchNr[k] % l.length]); };

    /* ---- Wer kommt als Naechster? ---- */
    S.liste = () => H.LISTE.filter((h) => h.id !== H.jetzt && H.offen(h.id) && H.fertig(h.id)).map((h) => h.id);
    S.partner = () => { const l = S.liste(); return l.includes(wunsch) ? wunsch : l[0] || null; };
    S.naechster = () => { const l = S.liste(); if (l.length < 2) return false; wunsch = l[(l.indexOf(S.partner()) + 1) % l.length]; o.einst.partner = wunsch; o.speichern(); holT = 0; return true; };
    // Die aktuelle Paarung vorbereiten. Keine komplette Heldengalerie im RAM.
    let bestellung='', helferLaedt=false;
    const bereit214=new Set();
    let vorlauf214=false,ruhe214=0;
    function vorlauf(b,HF){
      // Auf kleinen Geräten nur das aktive Paar. Sonst jeweils eine weitere Haut.
      if(vorlauf214 || helferLaedt || druck || !HF.figur(b) || o.kampf() ||
         typeof navigator==='undefined' || navigator.connection?.saveData ||
         (navigator.deviceMemory || 4)<6 || ++ruhe214<4)return;
      ruhe214=0;
      const id=S.liste().find(id=>id!==b && id!=='haupt' && !bereit214.has(id));
      if(!id)return;
      vorlauf214=true;
      o.naehe(id).then(teile=>{
        if(teile){bereit214.add(id);o.hochladen(teile,id);}
      }).catch(()=>{}).finally(()=>{vorlauf214=false;});
    }
    function holen(dt) {
      if ((holT -= dt) > 0 || S.laeuft || S.E || S.D || S.nah || S.luft) return;
      holT=.25;
      const b=S.partner(),HF=o.helfer();
      if(!b||!HF)return;
      if(!bild && o.szene){
        bild=ausruesten();
        for(const m of bild.teile)m.visible=false;
      }
      const key=b+'/'+(H.ruestung||'')+'/'+(H.anzug||'');
      if(bestellung!==key){
        bestellung=key;
        HF.kraft?.(b);
        o.naehe(b).then(teile=>{
          if(teile){bereit214.add(b);o.hochladen(teile,b);}
          else if(b!=='haupt'&&bestellung===key)bestellung='';
        }).catch(()=>{if(bestellung===key){bestellung='';holT=2;}});
      }
      vorlauf(b,HF);
      if(!helferLaedt){
        const id=!HF.figur(H.jetzt) ? H.jetzt : !o.kampf() && !HF.figur(b) ? b : null;
        if(id){
          holT=.35;
          helferLaedt=true;
          Promise.resolve(HF.lade(id)).then(v=>{if(!v)holT=2;},()=>{holT=2;})
            .finally(()=>{helferLaedt=false;});
        }
      }
    }

    /* ================= Wechsel ================= */
    const steht = () => p.onGround && p.state === 'ground';
    function zielNah(weit) { let b = null, bw = weit; const w = p.facing; for (const e of G) { if (!kaempft(e) || Math.abs(e.pos.y - p.pos.y) > 3) continue; const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz), vorn = (dx * Math.sin(w) + dz * Math.cos(w)) / (d || 1), g = d * (1.25 - .25 * vorn); if (g < bw) { bw = g; b = e; } } return b; }
    S.wechsle = function () {
      if (S.laeuft || S.E || S.D) return false; const nein = o.nein(); if (nein) { o.melde(nein); return false; } const nach = S.partner(); if (!nach) { o.melde('Noch springt niemand für dich ein'); return false; } if (S.cd > 0) { S.ruckT = .3; return false; }
      const HF = o.helfer(), von = H.jetzt, war = { p: p.pos.clone(), y: p.facing, steht: steht() }, da = HF && HF.an && HF.frei() && HF.an.id === nach && HF.an.ein ? HF.an.pos.clone() : null; if (HF && HF.an && !HF.frei() && HF.an.id === nach) { o.melde(name(nach) + ' ist schon im Kampf'); return false; } S.laeuft = true;
      const alt=war.steht && !HF?.figur?.(von) && HF?.lade ? HF.lade(von) : null;
      // Haut und abgehende Figur gleichzeitig laden, beide vor dem Umschalten bereit.
      const wechsel=alt ? Promise.all([Promise.resolve(alt).catch(()=>null),o.naehe(nach)])
        .then(()=>H.jetzt===von && !o.nein() && H.waehle(nach)) : H.waehle(nach);
      wechsel.then((ok) => { S.laeuft = false; if (!ok) { o.melde(name(nach) + ' ist noch unterwegs'); return; } war.p.copy(p.pos); war.y=p.facing; war.steht=steht(); fertig(von, nach, war, da); }).catch(() => { S.laeuft = false; }); return true;
    };
    function fertig(von, nach, war, da) {
      const HF = o.helfer(), kampf = o.kampf(), e = war.steht ? zielNah(13) : null; S.cd = kampf ? 3.2 : 1.6; S.zaehler.gewechselt++; wunsch = von; o.einst.partner = von;
      // localStorage erst nach der Übergabe schreiben.
      if(typeof requestIdleCallback==='function')requestIdleCallback(()=>o.speichern(),{timeout:800});
      else o.speichern(); S.gesehen.add(nach); holT = 0; p.iFrames = Math.max(p.iFrames || 0, 1.1);
      if (rederuhe <= 0) { rederuhe = 9; ruf(nach, 'wechsel'); } const f = HF && HF.schein ? HF.schein(nach, o.visual(), p) : null; if (f) f.K.A.kugel(V(p.pos.x, p.pos.y + 1, p.pos.z), .72, .32); o.SFX.swoosh && o.SFX.swoosh();
      const anker=nach==='haupt' ? o.anker?.() || war.p.clone().add(V(7,15,4)) : null;
      if (anker) o.SFX.thwip?.();
      if (!war.steht) {
        S.luft={t:0,luft:true,id:nach,b:war.y,gast:f,anker,seite:'R',ziel:p.pos.clone(),start:p.pos.clone().add(V(-2,3,-2))};
        return;
      }
      const a = war.y, zx = e ? e.pos.x - war.p.x : Math.sin(a), zz = e ? e.pos.z - war.p.z : Math.cos(a), l = Math.hypot(zx, zz) || 1, dx = zx / l, dz = zz / l, weit = e ? Math.max(0, l - 1.45) : 2.2; let x = war.p.x + dx * weit, z = war.p.z + dz * weit; if (e && l < 1.9) { x = e.pos.x + dz * 1.5; z = e.pos.z - dx * 1.5; }
      // Jeder Ersatzpunkt braucht dieselbe Auflage wie das eigentliche Ziel.
      // Bei einem schmalen Vorsprung ist der alte Stand der sichere Rückfall.
      let y = war.p.y;
      const passt = (X,Z) => {
        const Y=boden(X,Z,war.p.y+1);
        if(!Number.isFinite(Y)||Math.abs(Y-war.p.y)>1.05||
           !o.frei(war.p.x,war.p.y+1,war.p.z,X,Y+1,Z)||
           (o.standFrei && !o.standFrei(X,Y,Z)))return false;
        for(const [fx,fz] of [[.28,0],[-.28,0],[0,.28],[0,-.28]]){
          const h=boden(X+fx,Z+fz,Y+.55);
          if(!Number.isFinite(h)||Math.abs(h-Y)>.56)return false;
        }
        x=X;y=Y;z=Z;
        return true;
      };
      if(!passt(x,z)){
        x=war.p.x;z=war.p.z;
        for(const [q,v] of [[.9,0],[-.9,0],[0,1.05],[0,-1.2],[1.6,-.6],[-1.6,-.6]]){
          if(passt(war.p.x+q*dz+v*dx,war.p.z-q*dx+v*dz))break;
        }
      }
      /* Abgang: Der Alte gibt dem Ziel noch einen mit und springt zur Seite weg,
         damit er dem Neuen nicht im Bild steht. Danach kaempft er mit. */
      let F = null, ab = null, seite = 1; if (HF && HF.figur(von) && (!HF.an || HF.frei())) { const a0 = Math.atan2(dx, dz); HF.uebernimmFrei(von, war.p, a0, kampf ? 9 : 1.2); F = HF.an; for (const [q, v] of [[1, .4], [-1, .4], [1, -1.4], [-1, -1.4], [0, -3.2]]) { const w = q ? 3.5 : 0, X = war.p.x + dz * q * w + dx * v, Z = war.p.z - dx * q * w + dz * v, Y = boden(X, Z, war.p.y + 1); if (Math.abs(Y - war.p.y) < 1.1 && o.frei(war.p.x, war.p.y + 1, war.p.z, X, Y + 1, Z)) { ab = V(X, Y, Z); seite = q || 1; break; } } if (F) { F.ry = a0; F.naechster = 1.4; if (e && F.v && !F.v.handAn && F.v.attackOneShot) F.v.attackOneShot(0, 'kick', .5); } }
      const ART = { haupt: [.40, 3.1, 4.2], kobalt: [.36, 3.45, 3.3], orkan: [.18, 0, 0], sehne: [.38, 2.45, 3.5], basalt: [.42, 5.0, 2.2] }[nach] || [.38, 4, 3.6], start = da ? da.sub(V(x, y, z)) : V(-dx * 1.2 - dz * ART[2] * seite, ART[1], -dz * 1.2 + dx * ART[2] * seite); if (!da) while (start.lengthSq() > 1 && !o.frei(x, y + 1, z, x + start.x, y + 1 + start.y, z + start.z)) start.multiplyScalar(.7);
      S.E = { t: 0, vor: e ? .20 : .06, F, ab, e0: e, d: da ? .34 : ART[0], von: war.p.clone(), nach: V(x, y, z), weg: start, e, id: nach, kampf, hop: da ? 1.4 : 0, b: e ? Math.atan2(e.pos.x - x, e.pos.z - z) : a }; p.vel.set(0, 0, 0); p.attack = null; p.facing = S.E.b; S.nah = { t: 0, d: e ? 1.15 : .8 }; streif(nach); if (e) { o.zeitlupe(.32); o.brichAb(e); e.staggerT = Math.max(e.staggerT || 0, 1.1); }
      const E=S.E;E.gast=f;E.anker=anker;E.seite=seite>0?'R':'L';E.ziel=E.nach;
      E.vor=.035; E.d=({haupt:.88,kobalt:.80,sehne:.79,basalt:.76,orkan:.56})[nach]; if(e)E.d=Math.min(.71,E.d);
      E.start=E.von.clone().add(start);
      if(da)E.start.copy(E.nach).add(start);
      if(nach==='orkan')E.start.y=E.nach.y+2;
      if(nach==='basalt'||nach==='orkan'){E.weg.set(0,0,0);E.start.x=E.nach.x;E.start.z=E.nach.z;}
      if(!o.frei(E.nach.x,E.nach.y+1,E.nach.z,E.start.x,E.start.y+1,E.start.z)){
        E.start.copy(E.nach);E.start.y+=1.2;
      }
      S.nah.d=E.d+.44;
      if(nach!=='haupt')o.heldSchlag(nach==='sehne'?'wurf':'sturzland',E.d+.26);
    }
    function landet(E) {
      const HF = o.helfer(), f = HF && HF.schein ? HF.schein(E.id, o.visual(), p) : null, m = V(p.pos.x, p.pos.y + .4, p.pos.z); if (f && E.id!=='haupt') HF.bild(E.id).auftritt(f, m); o.staub(p.pos, E.id === 'basalt' ? 2.6 : 1.5); o.ruck(E.id === 'basalt' ? .4 : .22); p.landT = .40; p.anim = 'land'; let n = 0;
      if (E.kampf) for (const e of G.slice()) if (lebt(e) && !e.gehalten && !e.unsichtbar) { const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; if (d > 4.0 || Math.abs(e.pos.y - p.pos.y) > 1.6) continue; o.brichAb(e); o.schaden(e, e === E.e ? 26 : 15, 'kick'); if (lebt(e) && f) f.K.A.stosse(e, dx / d, dz / d, e === E.e ? 7 : 5, 3.6); n++; }
      if (f && E.kampf) signatur(E, f, m); if (n) { o.halt(.09); o.zeitlupe(.20); o.SFX.wucht ? o.SFX.wucht(.9) : o.SFX.kick && o.SFX.kick(); }
    }

    /* Jeder steigt mit seinem eigenen Schlag ein: bis zu drei weitere Gegner bekommen etwas ab */
    function signatur(E, f, m) {
      const K = f.K, l = G.filter((e) => kaempft(e) && e !== E.e && Math.abs(e.pos.y - p.pos.y) < 3 && e.pos.distanceTo(p.pos) < 13).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos)).slice(0, 3); K.A.welle(p.pos, E.id === 'basalt' ? 9 : 7, .6);
      l.forEach((e, i) => { const z = mitte(e), h = handV(o.visual(), i % 2 ? 'L' : 'R'); o.brichAb(e); if (E.id === 'haupt') o.faden(h, z); else if (E.id === 'orkan') K.blitz(V(m.x, m.y + 1.2, m.z), z, .07, .3, 3); else if (E.id === 'kobalt') o.helfer().bild('kobalt').streut(null, h, z); else if (E.id === 'sehne') K.helferin.pfeil(h, z, { art: 'normal', dmg: 0, tempo: 90, fall: 0, durch: 9, treffer: () => {} }); else if (K.saeule) K.saeule(e.pos.x, boden(e.pos.x, e.pos.z, e.pos.y + 1), e.pos.z, 1.3, { r: .7, warte: i * .06, dauer: 1.1 }); o.schaden(e, 11, 'kick'); if (lebt(e)) { e.staggerT = Math.max(e.staggerT || 0, .7); if (E.id === 'basalt') K.A.stosse(e, 0, 0, 0, 5); } }); if (E.id === 'haupt' && l.length) o.SFX.thwip && o.SFX.thwip();
    }
    /* Namensstreifen: wer da jetzt steht */
    let streifEl = null; function streif(id) { if (typeof document === 'undefined' || !baue()) return; if (!streifEl) { streifEl = document.createElement('div'); streifEl.id = 'heldStreif'; streifEl.innerHTML = '<i></i><b></b><span></span>'; (document.getElementById('hud') || document.body).appendChild(streifEl); } streifEl.style.setProperty('--f', farbe(id)); streifEl.children[1].textContent = name(id); streifEl.children[2].textContent = STARK[id] ? STARK[id].kurz : ''; streifEl.className = 'an';
      // Nächster Wechsel frühestens nach 1,6 Sekunden. Kein synchrones Layout.
      streifEl.onanimationend = () => { streifEl.className = ''; }; }

    /* ================= Duo-Angriff ================= */
    S.bereit = () => S.balken >= 1 && !!S.partner();
    S.duo = function () {
      if (S.D || S.E || S.laeuft) return false; const nein = o.nein(true); if (nein) { o.melde(nein); return false; } const mit = S.partner(), HF = o.helfer(); if (!mit || !HF) { o.melde('Für den Duo-Angriff brauchst du einen zweiten Helden'); return false; } if (S.balken < 1) { S.ruckT = .3; o.melde('Duo-Angriff: ' + Math.floor(S.balken * 100) + ' %. Jeder Treffer füllt ihn.'); return false; }
      if (HF.an && !HF.frei()) { o.melde('In diesem Kampf schlagt ihr am Ende zusammen zu'); return false; } if (!steht() && !(p.state === 'air' && p.pos.y - boden(p.pos.x, p.pos.z, p.pos.y) < 9)) { o.melde('Erst landen'); return false; } const e0 = zielNah(steht() ? 20 : 26); if (!e0) { o.melde('Kein Gegner in der Nähe'); return false; }
      if (!HF.figur(mit)) { HF.lade(mit); o.melde(name(mit) + ' ist unterwegs …'); S.duoWart = 4; return false; }
      const C = V(), nah = G.filter((e) => kaempft(e) && e.pos.distanceTo(e0.pos) < 7 && Math.abs(e.pos.y - e0.pos.y) < 2.5); for (const e of nah) C.add(e.pos); C.multiplyScalar(1 / nah.length); if (nah.some((e) => e.boss)) C.copy(nah.find((e) => e.boss).pos); if (!o.frei(e0.pos.x, e0.pos.y + 1, e0.pos.z, C.x, C.y + 1, C.z)) C.copy(e0.pos); C.y = boden(C.x, C.z, e0.pos.y + 1);
      const L = G.filter((e) => lebt(e) && !e.gehalten && !e.unsichtbar && !e.anWand && e.pos.distanceTo(C) < 11 && Math.abs(e.pos.y - C.y) < 3).slice(0, 14).map((e, i) => ({ e, von: e.pos.clone(), hoch: 0, w: i * 2.4, r: .95 + (i % 3) * .42 }));
      const d = V(p.pos.x - C.x, 0, p.pos.z - C.z); if (d.lengthSq() < .04) d.set(-Math.sin(p.facing), 0, -Math.cos(p.facing)); d.normalize(); const platz = (w, ab) => { let a = ab; for (; a > 1.4; a -= .4) { const x = C.x + w.x * a, z = C.z + w.z * a, y = boden(x, z, C.y + 1); if (Math.abs(y - C.y) < 1.2 && o.frei(C.x, C.y + 1, C.z, x, y + 1, z)) return V(x, y, z); } return V(C.x + w.x * 1.4, C.y, C.z + w.z * 1.4); };
      if (HF.an) HF.geh(true); const D = S.D = { t: 0, i: 0, C, L, d, von: H.jetzt, mit, pVon: p.pos.clone(), pA: platz(d, 3), pB: platz(d.clone().negate(), 3), seite: 0, boss: nah.some((e) => e.boss), F: null, z0: 0 }; D.name = paar(D.von, mit); D.plan = plan(D);
      S.balken = 0; S.zaehler.duo++; p.iFrames = 6; p.attack = null; p.vel.set(0, 0, 0); for (const q of L) { o.brichAb(q.e); q.e.staggerT = Math.max(q.e.staggerT || 0, 1.2); } o.zeitlupe(.3); ruf(D.von, 'duo'); titel(D); o.SFX.duo ? o.SFX.duo() : o.SFX.tone && o.SFX.tone(110, .9, 'sawtooth', .07, 2.2); if (o.musik) o.musik(); return true;
    };
    /* Ziele der Gegner waehrend der Vorbereitung: zur Mitte, manche nach oben */
    const HOCH = { haupt: .15, kobalt: 1.55, orkan: 1.1, sehne: .1, basalt: 2.5 };
    function plan(D) {
      const HF = o.helfer(), v = () => o.visual(), A = () => HF.kraft(D.von).A, alle = (fn) => D.L.forEach((q, i) => { if (lebt(q.e)) fn(q.e, i, q); }), K = () => HF.kraft(D.von), SFX = o.SFX;
      const VOR = {
        haupt: (k) => { alle((e, i) => { if ((i + k) % 2 === 0 || k === 0) o.faden(handV(v(), i % 2 ? 'L' : 'R'), mitte(e)); if (k === 3) o.netz(e); }); if (k < 4) { SFX.thwip && SFX.thwip(); } },
        kobalt: (k) => { alle((e, i) => { HF.bild('kobalt').streut(null, handV(v(), i % 2 ? 'L' : 'R'), mitte(e)); A().spritzer(mitte(e), 3, 2, .04); }); if (k % 2 === 0) A().kugel(V(D.C.x, D.C.y + 1.7, D.C.z), 2.6, .5); SFX.tone && SFX.tone(220 + k * 60, .2, 'sawtooth', .03, 1.3); },
        orkan: (k) => { let vor = handV(v(), 'R'); alle((e) => { const m = mitte(e); K().blitz(vor, m, .07, .24, 2); vor = m; }); A().welle(D.C, 5, .4); if (k === 0) K().vomHimmel(V(D.C.x, D.C.y + .4, D.C.z), 0, null); },
        sehne: (k) => { const h = handV(v(), 'L'); if (k < 3) alle((e, i) => { if (i % 3 === k) K().helferin.pfeil(h, mitte(e), { art: 'normal', dmg: 0, tempo: 80, fall: 0, durch: 9, treffer: () => {} }); }); else alle((e) => o.faden(mitte(e), V(D.C.x, D.C.y + 1.1, D.C.z))); if (k < 3) K().helferin.klang.schuss(.8); else K().helferin.klang.seil(); },
        basalt: (k) => { if (k === 0) { o.bruch(D.C, 1.6); o.staub(D.C, 3.4); A().welle(D.C, 9, .6); o.ruck(.55); SFX.ton && SFX.ton('knall', { v: .5, rate: .55 }); } alle((e) => { if (k < 2) o.staub(e.pos, .9); }); }
      }[D.von], GRIFF = { haupt: 'wurf', kobalt: 'wurf', orkan: 'uppercut', sehne: 'wurf', basalt: 'sturzland' }[D.von];
      const l = [[.62, () => { D.z = 1; o.heldSchlag(GRIFF, D.von === 'basalt' ? .6 : .95); }]]; for (let k = 0; k < 6; k++) l.push([.74 + k * .15, () => VOR(k)]);
      // Flugkurve, Angriff und Landepunkt des zweiten Helden.
      const [hoch,abstand,versatz,art,dauer] = {
        haupt:[1.65,1.15,.85,'kick',.45], kobalt:[3.35,1.84,-.64,'sturzland',.48],
        orkan:[1.08,1.5,.18,'uppercut',.34], sehne:[1.84,2.32,1.42,'wurf',.47],
        basalt:[.52,1.12,-.14,'sturzland',.38]
      }[D.mit];
      const paarID=[D.von,D.mit].sort().join('+');
      const effekt=(phase)=>{
        if(!D.F)return;
        const ort=(id)=>handV(id===D.von?v():D.F.v,id==='sehne'?'L':'R');
        const z=V(D.C.x,D.C.y+1.14,D.C.z);
        const punkt=(s,h)=>V(z.x+D.d.z*s,D.C.y+h,z.z-D.d.x*s);
        const faden=(ziel)=>o.faden(ort('haupt'),ziel);
        const blitz=(a,b)=>HF.kraft('orkan')?.blitz?.(a,b,.068,.25,2);
        const schuss=(a,b)=>HF.bild('kobalt')?.streut?.(null,a,b);
        const pfeil=(a,b)=>HF.kraft('sehne')?.helferin?.pfeil?.(a,b,{art:'normal',dmg:0,tempo:58,fall:0,durch:8,treffer:()=>{}});
        const stein=(a,h)=>o.fels?.()?.pfeiler?.(a.x,D.C.y,a.z,h,{r:.72,warte:0,dauer:1.05,einzeln:true});
        const seite=phase?1:-1, oben=punkt(seite*1.85,2.65);
        switch(paarID){
          case 'haupt+kobalt': faden(oben); schuss(ort('kobalt'),oben); schuss(oben,z);break;
          case 'haupt+orkan': faden(oben); blitz(ort('orkan'),oben); blitz(oben,z);break;
          case 'haupt+sehne': faden(punkt(-seite*1.52,1.4)); pfeil(ort('sehne'),punkt(seite*1.52,1.4));break;
          case 'basalt+haupt': stein(punkt(seite*1.74,0),2.6); faden(oben); o.faden(oben,z);break;
          case 'kobalt+orkan': blitz(ort('orkan'),ort('kobalt')); schuss(ort('kobalt'),z); blitz(z,oben);break;
          case 'kobalt+sehne': pfeil(ort('sehne'),z); schuss(ort('kobalt'),z); schuss(oben,z);break;
          case 'basalt+kobalt': stein(punkt(seite*1.68,0),1.65); schuss(ort('kobalt'),punkt(seite*1.68,1.7)); A().spritzer(punkt(seite*1.68,1.7),10,5,.07);break;
          case 'orkan+sehne': for(let i=-1;i<=1;i++){const a=punkt(i*1.28+seite*.21,4.4);pfeil(a,z);blitz(a,z);}break;
          case 'basalt+orkan': stein(punkt(seite*1.85,0),2.63); blitz(ort('orkan'),oben); blitz(oben,z);break;
          case 'basalt+sehne': stein(punkt(seite*1.54,0),1.8); pfeil(ort('sehne'),punkt(seite*1.54,1.8));pfeil(punkt(seite*1.54,1.8),z);break;
        }
      };
      l.push([1.56, () => { D.z = 2; const F=D.F; if(F){
        if(D.mit==='sehne')F.zielF=V(D.C.x,D.C.y+1,D.C.z);
        F.v.attackOneShot?.(0,art,.81);
        const q=V(D.C.x-D.d.x*abstand+D.d.z*versatz,D.C.y,D.C.z-D.d.z*abstand-D.d.x*versatz);
        if(!o.frei(D.C.x,D.C.y+1,D.C.z,q.x,q.y+1,q.z) || Math.abs(boden(q.x,q.z,q.y+1)-q.y)>.65)q.copy(D.pB);
        HF.satz(F,q,dauer,hoch,null);
      }}], [1.65,()=>effekt(0)],[1.89,()=>effekt(1)],
        [1.76, () => o.heldSchlag(D.von === 'haupt' || D.von === 'sehne' ? 'kick' : 'uppercut', .62)], [2.06, () => { D.z = 3; schlag(D); }], [3.2, () => ende(D)]); return l.sort((a, b) => a[0] - b[0]);
    }
    function schlag(D) {
      const HF = o.helfer(), F = D.F || HF.schein(D.mit, o.visual(), p), m = V(D.C.x, D.C.y + 1.1, D.C.z), A = HF.kraft(D.von).A, B = HF.kraft(D.mit).A; HF.bild(D.mit).finale(F, m, D.C.clone()); A.welle(D.C, 12, .85); B.welle(D.C, 8, .6); A.spritzer(m, 34, 12, .07); B.spritzer(m, 34, 14, .07); if (D.von === 'basalt' || D.mit === 'basalt') o.bruch(D.C, 1.8); else o.bruch(D.C, 1.1); o.staub(D.C, 3); o.ruck(.62); o.halt(.12); o.zeitlupe(.6); o.SFX.ton && o.SFX.ton('knall', { v: .6, rate: .72 }); o.SFX.wucht && o.SFX.wucht(1);
      let ko = 0; S.duoSchlag = true; try { for (const q of D.L) { const e = q.e; if (!lebt(e)) continue; const dx = e.pos.x - D.C.x, dz = e.pos.z - D.C.z, l = Math.hypot(dx, dz) || 1; e.iFrames = 0; o.brichAb(e); o.schaden(e, e.boss ? Math.max(70, e.hpMax * .085) : Math.max(85, e.hpMax * .62), 'kick'); if (e.dead) ko++; if (!e.boss) B.stosse(e, dx / l, dz / l, 10 + Math.random() * 4, 6.5); else e.staggerT = Math.max(e.staggerT || 0, 1.6); } } finally { S.duoSchlag = false; }

      o.punkte(120 + ko * 40, 'Duo: ' + D.name); if (o.nachricht) o.nachricht(D.mit);
    }
    function ende(D) { const F = D.F, HF = o.helfer(); S.D = null; p.iFrames = 1; S.cd = Math.max(S.cd, .6); if (F && HF.an === F) { F.zielF=null; F.z = 'kampf'; F.t = 0; F.da = 0; F.bleibt = 5; F.naechster = 1; } titelWeg(); }

    /* ---- Fuehrt den Helden durch Auftritt und Duo-Angriff ---- */
    S.fuehrt = function (dt) {
      const E = S.E; if (E) { E.t += dt; const u = klemm((E.t - E.vor) / E.d, 0, 1); if (!E.los && E.t>E.d*.42) {
          E.los = true; const HF = o.helfer(); if (E.e0 && lebt(E.e0) && E.F && E.F.pos.distanceTo(E.e0.pos)<2.55) { o.schaden(E.e0, 9, 'kick'); if (E.F.K && E.F.K.A) E.F.K.A.spritzer(mitte(E.e0), 10, 6, .05); o.SFX.kick && o.SFX.kick(); } if (E.F && E.ab && HF.an === E.F) HF.satz(E.F, E.ab, .55, .65, null); } p.pos.lerpVectors(E.von, E.nach, weich(u)); p.vel.set(0, 0, 0); p.state = 'ground'; p.onGround = true; p.facing = E.b; p.anim = u < 1 ? 'air' : 'idle'; if(E.id==='orkan')p.anim='idle'; if(E.id==='haupt' && !E.schlag && u>.7){ E.schlag=true; o.heldSchlag(E.e?'kick':'sturzland',.43); } if (u >= 1) { S.E = null; landet(E); } return true; }
      const D = S.D; if (!D) return false; if (p.dead) { S.D = null; titelWeg(); return false; } D.t += dt; const u = klemm(D.t / .28, 0, 1), HF = o.helfer(), n = D.z === 2 ? klemm((D.t - 1.76) / .28, 0, 1) : D.z === 3 ? 1 : 0;
      if (!D.F && D.t > .02) { HF.uebernimmFrei(D.mit, D.pB.clone().add(V(-D.d.x * 5, 8, -D.d.z * 5)), Math.atan2(D.d.x, D.d.z), 6, 'duo'); D.F = HF.an; if (D.F) HF.satz(D.F, D.pB.clone(), .34, 0, () => { HF.bild(D.mit).auftritt(D.F, V(D.pB.x, D.pB.y + .4, D.pB.z)); o.staub(D.pB, 1.5); o.ruck(.2); D.F.v.attackOneShot && D.F.v.attackOneShot(0, 'sturzland', .6); }); }
      p.pos.lerpVectors(D.pVon, D.pA, weich(u)); if (n > 0) { const q = V(D.C.x + D.d.x * 1.2, D.pA.y, D.C.z + D.d.z * 1.2); p.pos.lerp(q, weich(n)); } p.vel.set(0, 0, 0); p.state = 'ground'; p.onGround = true; p.facing = Math.atan2(-D.d.x, -D.d.z); p.anim = u < 1 ? 'air' : 'kampfstand'; D.hop = Math.sin(u * Math.PI) * .7;
      if (D.F) { D.F.ry = Math.atan2(D.d.x, D.d.z); D.F.vel.set(0, 0, 0); }
      if (D.z === 1 || D.z === 2) for (const q of D.L) {      // zusammenziehen und halten
        const e = q.e; if (!lebt(e)) continue; e.staggerT = Math.max(e.staggerT || 0, .5); if (e.boss) continue; const k = klemm((D.t - .80) / .66, 0, 1), g = weich(k), dreh = D.von === 'orkan' ? D.t * 2.6 : D.von === 'kobalt' ? D.t * .7 : 0, sx = D.C.x + Math.sin(q.w + dreh) * q.r, sz = D.C.z + Math.cos(q.w + dreh) * q.r; e.vel.x = e.vel.z = 0; e.pos.x = q.von.x + (sx - q.von.x) * g; e.pos.z = q.von.z + (sz - q.von.z) * g;
        const h = HOCH[D.von] || 0; if (h > .3) { const s = D.von === 'basalt' ? Math.sin(klemm((D.t - .74) / 1.30, 0, 1) * Math.PI * .82) : weich(k); e.pos.y = boden(e.pos.x, e.pos.z, D.C.y + 1) + h * s * (.8 + .3 * Math.sin(q.w)); e.vel.y = 0; e.onGround = false; }
      }
      while (S.D === D && D.i < D.plan.length && D.t >= D.plan[D.i][0]) D.plan[D.i++][1](); if (D.t > 5 && S.D === D) ende(D); return true;
    };
    /* Der Flug beim Auftritt ist nur im Bild: die Kamera bleibt am Boden */
    // Eigene Bahnen für die Ankunft, ohne der Spielfigur in der Luft
    // einen zweiten physikalischen Impuls zu geben.
    let bild=null;
    function ausruesten(){
      const g=new T.Group();g.name='Heldenwechsel';o.szene.add(g);
      const teile=[];
      function stab(farbe,vier=false){
        const m=new T.Mesh(vier?new T.OctahedronGeometry(1):new T.CylinderGeometry(.13,1,1,9),
          new T.MeshBasicMaterial({color:farbe,transparent:true,opacity:.88,depthWrite:false,blending:T.AdditiveBlending}));
        g.add(m);teile.push(m);return m;
      }
      return {g,teile,duesen:[stab(0x2a97ff),stab(0xdffaff),stab(0x2a97ff),stab(0xdffaff)],
        leine:stab(0xceff87),pfeil:stab(0xc9ff4f,true),spur:stab(0x7be64e),lot:V(0,1,0)};
    }
    function verbinde(m,a,b,r){
      const diff=b.clone().sub(a);
      m.visible=true;m.position.lerpVectors(a,b,.5);m.scale.set(r,diff.length(),r);
      m.quaternion.setFromUnitVectors(bild.lot,diff.normalize());
    }
    function kraftbild(E,v,u) {
      if(!o.szene || !v?.root)return;
      if(!bild)bild=ausruesten();
      const f=1-weich(u),r=v.root,b=E.b,vor=V(Math.sin(b),0,Math.cos(b)),seite=V(vor.z,0,-vor.x);
      const ort=r.position, k=v.knochen, F=E.gast;
      if(E.id==='haupt' && E.anker && u<.88){
        const w=weich(klemm((.88-u)/.2,0,1)),seite=E.seite;
        if(!E.luft)v.poseSchwung?.(E.anker,seite,E.t+.35,1.3*u-.76,-.22*f,false,w,.93,21,-.35,1);
        r.updateMatrixWorld(true);
        const h=v.netzGriff?.(seite,V()) || handV(v,seite);
        if(h && w>.025 && o.spann) S.seilAktiv=o.spann(h,E.anker,w);
      }
      if(E.id==='kobalt' && k) {
        for(let i=0;i<2;i++){
          const fuss=k[i?'rightfoot':'leftfoot'];if(!fuss)continue;
          const a=fuss.getWorldPosition(V()).addScaledVector(vor,-.034);
          const richt=vor.clone().multiplyScalar(-.65*f).add(V(0,-1,0)).normalize();
          const l=(.16+.61*f+.22*Math.sin(u*Math.PI))*(.96+.04*Math.sin(E.t*70))*klemm((1-u)*7,0,1);
          verbinde(bild.duesen[i*2],a,a.clone().addScaledVector(richt,l),.066);
          verbinde(bild.duesen[i*2+1],a,a.clone().addScaledVector(richt,l*.76),.036);
        }
      }
      if(E.id==='sehne' && u<.78){
        const x=klemm(u/.7,0,1),pfeil=bild.pfeil;
        const a=E.ziel.clone().addScaledVector(vor,1.3).add(V(0,.1,0));
        const start=E.start.clone().add(V(0,1.36,0));
        const b=V().lerpVectors(start,a,x);b.y+=Math.sin(Math.PI*x)*.55;
        const d=a.clone().sub(start).normalize();
        verbinde(pfeil,b,b.clone().addScaledVector(d,.29),.032);
        verbinde(bild.spur,b,b.clone().addScaledVector(d,-1.33),.023);
        const griff=handV(v,'L');
        if(griff && u>.12)verbinde(bild.leine,griff,b,.011*klemm((.78-u)*9,0,1));
        if(x>=1&&!E.pfeil){E.pfeil=true;F?.K?.A?.spritzer(a,9,4,.028);}
      }
      if(E.id==='orkan' && !E.funke){
        const m=ort.clone().add(V(0,.82,0)); E.funke=true;
        F?.K?.blitz?.(m.clone().add(V(-1.6,11,1)),m,.25,.34,3);
      }
      if(E.id==='basalt' && !E.stein && !E.luft){
        E.stein=true; o.staub(E.ziel,1.65);
        for(let i=-1;i<=1;i++){
          const q=E.ziel.clone().addScaledVector(seite,i*1.04).addScaledVector(vor,i===0?.97:.05);
          o.fels?.()?.pfeiler?.(q.x,E.ziel.y,q.z,i===0?.42:.82,{r:.32,warte:.04*(i+1),dauer:.72,einzeln:true});
        }
      }
    }
    S.nachBild = function(v){
      const E=S.E;
      if(!E){if(S.D && S.D.hop>.01){v.root.position.y+=S.D.hop;v.root.updateMatrixWorld(true)}return;}
      const u=klemm((E.t-E.vor)/E.d,0,1),f=1-weich(u),r=v.root;
      // Gewicht am Ende in die Knie legen, ohne die Kollision zu verschieben.
      r.visible=true;
      const flug=E.start.clone().lerp(E.nach,weich(u)),h=E.start.y-E.nach.y;
      if(E.id==='haupt'){
        const s=1-(1-u)**1.68;
        flug.lerpVectors(E.start,E.nach,s);
        flug.y=E.nach.y+h*(1-s)**2+.29*Math.sin(Math.PI*s);
        r.rotation.set(-.42*f,E.b+.46*f,.27*f,'YXZ');
      }else if(E.id==='kobalt'){
        flug.lerpVectors(E.start,E.nach,1-(1-u)**2);
        flug.y=E.nach.y+h*(1-u)**2+.26*Math.sin(Math.PI*u)**2;
        r.rotation.set(.63*f,E.b,-.16*Math.sin(u*Math.PI),'YXZ');
      }else if(E.id==='basalt'){
        flug.copy(E.nach);flug.y+=-.89*(1-weich(Math.min(1,u*1.73)))+.31*Math.sin(Math.PI*u);
        r.rotation.set(.49*f,E.b,0,'YXZ');
      }else if(E.id==='orkan'){
        flug.copy(E.nach);flug.y+=Math.min(h,2.1)*f*f;
        r.rotation.set(-.14*f,E.b-1.6*f,0,'YXZ');
      }else{
        const rolle=weich(klemm((u-.51)/.49,0,1));
        flug.y=E.nach.y+h*(1-u)**2+.25*Math.sin(Math.PI*u)**2;
        flug.y+=.86*(1-Math.cos(rolle*2*Math.PI));
        r.rotation.set(.27*f+rolle*2*Math.PI,E.b-.82*f,-.32*Math.sin(Math.PI*u),'YXZ');
      }
      r.position.add(flug.sub(p.pos));r.updateMatrixWorld(true);
    };


    // Beide Kräfte laufen beim Finale am selben Punkt zusammen. Alle Stränge
    // werden in einem einzigen, wiederverwendeten Linienpuffer gezeichnet.
    let spur=null;
    const farben={haupt:[.55,.93,1],kobalt:[1,.62,.22],orkan:[.63,.43,1],sehne:[.55,1,.14],basalt:[1,.23,.036]};
    function duoSpur(D) {
      if(!D?.F || D.t<.67 || D.t>2.31){if(spur)spur.visible=false;return;}
      if(!spur){
        const geo=new T.BufferGeometry();
        for(const n of ['position','color']) geo.setAttribute(n,new T.BufferAttribute(new Float32Array(2*4*24*2*3),3));
        spur=new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,opacity:.85,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending}));
        spur.frustumCulled=false;spur.name='Duo · Kraftlinien';o.szene.add(spur);
      }
      const g=spur.geometry,a=g.attributes.position,b=g.attributes.color,t=D.t,mitte=D.C;
      const end=weich(klemm((t-1.82)/.24,0,1)), raus=klemm((t-2.06)/.25,0,1);
      const ziel=V(),vor=V(),punkt=V(),seite=V(D.d.z,0,-D.d.x);
      let k=0;
      for(let seiteNr=0;seiteNr<2;seiteNr++){
        const id=seiteNr?D.mit:D.von;
        const u=klemm((t-(seiteNr?1.36:.67))/(seiteNr?.40:.76),0,1);if(u<=0)continue;
        const von=handV(seiteNr?D.F.v:o.visual(),id==='sehne'?'L':'R');
        const farbe=farben[id],linien=id==='haupt'?4:id==='kobalt'?2:3;
        for(let l=0;l<linien;l++){
          const w=(l-(linien-1)*.5);
          ziel.copy(mitte).addScaledVector(seite,w*1.12*(1-end));ziel.y+=1+(id==='haupt'?l*.44:0)*(1-end);
          for(let j=0;j<=24;j++){
            const f=(raus+(1-raus)*j/24)*u, bogen=Math.sin(Math.PI*f),phase=5*t+l*2.09;
            punkt.lerpVectors(von,ziel,f);
            if(id==='haupt')punkt.y+=bogen*(w*.42-.27);
            if(id==='kobalt')punkt.addScaledVector(seite,bogen*w*.18);
            if(id==='sehne'){punkt.y+=bogen*(.75+w*.4);punkt.addScaledVector(seite,w*bogen*.63);}
            if(id==='orkan'){
              punkt.addScaledVector(seite,.27* Math.sin(phase*2+37*j)*bogen);
              punkt.y+=bogen*(.58+.39*Math.sin(phase+43*j));
            }
            if(id==='basalt'){punkt.y=mitte.y+.07+.14*Math.abs(Math.sin(j*24+phase))+f*f*.27;punkt.addScaledVector(seite,bogen*(w+.15*Math.sin(j*71+l)));}
            if(j){
              a.setXYZ(k,vor.x,vor.y,vor.z);a.setXYZ(k+1,punkt.x,punkt.y,punkt.z);
              for(let i=0;i<2;i++)b.setXYZ(k+i,...farbe);
              k+=2;
            }
            vor.copy(punkt);
          }
        }
      }
      spur.material.opacity=.86*(1-raus);a.needsUpdate=b.needsUpdate=true;g.setDrawRange(0,k);spur.visible=k>0;
    }
    // Endpunkte erst nach dem finalen Knochenupdate lesen.
    S.haende = () => {
      duoSpur(S.D);
      if(bild)for(const m of bild.teile)m.visible=false;
      S.seilAktiv=false;
      const E=S.E||S.luft;
      if(E&&!S.D)kraftbild(E,o.visual(),klemm(E.luft?E.t/.36:(E.t-E.vor)/E.d,0,1));
    };
    /* ---- Kamera: seitlich um die Mitte, beim Schlag tiefer und naeher ---- */
    /* Abstand eines Dings zur Sichtlinie, am Boden gemessen; hinter dem Ziel zaehlt es nicht */
    const weg = (q, a, b) => { const x = b.x - a.x, z = b.z - a.z, L = x * x + z * z || 1, u = ((q.x - a.x) * x + (q.z - a.z) * z) / L; return u < .05 || u > 1.3 ? 99 : Math.hypot(q.x - a.x - x * u, q.z - a.z - z * u); };
    const kp = V(), kz = V(), M = new T.Matrix4(), q1 = new T.Quaternion(); let kamG = 0;
    S.kamera = function (cam, begrenze, dt) {
      const N = S.nah; if (N) { N.t += dt; const u = N.t / N.d; if (u >= 1 || S.D) S.nah = null; else { if (!N.v) { N.v = cam.position.clone().sub(p.pos); const l = Math.hypot(N.v.x, N.v.z); if (l > 5.5) N.v.multiplyScalar(5.5 / l);
          N.v.y=klemm(N.v.y,1.5,3.8);
          if(l<1) {N.v.x=-Math.sin(p.facing)*4; N.v.z=-Math.cos(p.facing)*4;}
          N.y = p.pos.y; } N.y += (p.pos.y - N.y) * Math.min(1, dt * 9); const g = weich(klemm(u / .21, 0, 1)) * weich(klemm((1 - u) / .38, 0, 1)) * o.kraft2(), b = p.facing; kp.set(p.pos.x + N.v.x * .88, N.y + 1.1 + Math.max(.1, N.v.y - 1.1) * .60, p.pos.z + N.v.z * .88); kz.set(p.pos.x + Math.sin(b) * .8, N.y + 1.25, p.pos.z + Math.cos(b) * .8);
          // Mitte zwischen der Übergabestelle und dem anfliegenden Helden.
          // Die Figur hat im Anflug einen anderen Ort als ihr Kollisionskörper.
          const E=S.E; let fov=52;
          if(E && E.id!=='basalt'){
            const ort=o.visual()?.root?.position;
            if(ort){
              // Den Bildausschnitt stetig auf beide Figuren ziehen.
              const d=ort.clone().sub(p.pos).clampLength(0,6);
              if(!N.versatz)N.versatz=d.clone();
              N.versatz.lerp(d,1-Math.exp(-dt*18));
              d.copy(N.versatz);
              const abstand=klemm(d.length()/3.6,0,1);
              kp.x+=N.v.x*.25*abstand;kp.z+=N.v.z*.25*abstand;
              kp.y+=.62*abstand;
              kz.x+=d.x*.48;kz.z+=d.z*.48;kz.y+=d.y*.56;
              fov+=8*abstand;
            }
          }
          begrenze(V(p.pos.x, N.y + 1.3, p.pos.z), kp); cam.position.lerp(kp, g); M.lookAt(cam.position, kz, V(0, 1, 0)); q1.setFromRotationMatrix(M); cam.quaternion.slerp(q1, g); cam.fov += (fov - cam.fov) * g; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } }
      // Vordergrund bleibt sichtbar. Nur die direkte Sichtlinie wird in klar.js behandelt.
      const D = S.D; if (D && o.kraft2() > .2) {
        const C = D.C; kz.set(C.x, C.y + 1.25, C.z); if (!D.seite) { const a = V(C.x - D.d.z * 7, C.y + 1.8, C.z + D.d.x * 7), b = V(C.x + D.d.z * 7, C.y + 1.8, C.z - D.d.x * 7); const sperrt = (q) => (o.wagen ? o.wagen().filter((m) => weg(m.position, kz, q) < 2.6).length : 0) * 1.5; D.seite = begrenze(kz.clone(), a) - sperrt(a) >= begrenze(kz.clone(), b) - sperrt(b) ? 1 : -1; }
        /* Ein ruhiger Bogen von der Schulter des Partners bis zur Landung. */
        const t = D.t, d = D.d, sx = -d.z * D.seite, sz = d.x * D.seite, an = (v, l, h) => kp.set(C.x + d.x * v + sx * l, C.y + h, C.z + d.z * v + sz * l), F = D.F, u = (a, b) => weich(klemm((t - a) / (b - a), 0, 1)); D.fov = 50;
        // Eine Kamerafahrt über die freie Seite, ohne Sprung beim Einschlag.
        const ein=u(.04,1.30),bogen=u(.8,2.1),aus=u(2.1,3.2);
        const bahn={kobalt:.34,orkan:.52,basalt:-.29,haupt:.18,sehne:-.16}[D.mit]||0;
        const winkel=-1.24+ein*1.04+bogen*(.72+bahn)-aus*.18;
        const radius=5.45-.48*ein-.85*bogen+2.25*aus+(D.mit==="kobalt"||D.mit==="sehne"?1.5:0)*u(1.1,1.64)*(1-u(1.85,2.4));
        an(Math.sin(winkel)*radius,Math.cos(winkel)*radius,1.82-.6*ein-.32*bogen+1.25*aus);
        const sprung = F ? klemm(F.v.root.position.y-C.y,0,2.4) : 0;
        kz.set(C.x,C.y+1.13+sprung*.31*u(1.25,1.73)*(1-u(1.8,2.17)),C.z);
        kz.lerp(D.pA.clone().add(V(0,1.12,0)),.52*(1-ein));
        D.fov=49+6*ein+6*u(1.42,1.85)-10*u(1.88,2.13)+6*aus;
      }
      kamG = klemm(kamG + (D ? dt / .2 : -dt / .4), 0, 1); if (kamG <= 0) return; if (D) begrenze(kz.clone(), kp); const g = weich(kamG); cam.position.lerp(kp, g); M.lookAt(cam.position, kz, V(0, 1, 0)); q1.setFromRotationMatrix(M); cam.quaternion.slerp(q1, g); cam.fov += ((D && D.fov || 50) - cam.fov) * g; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      // Vordergrund bleibt sichtbar. Nur die direkte Sichtlinie wird in klar.js behandelt.
    };

    /* ================= Staerke je Held ================= */
    const ahnungslos = (e) => !e.boss && e.state !== 'chase' && e.state !== 'attack' && e.target !== 'player', schwer = (e) => !!e.boss || ((e.typ && e.typ.standfest) || 0) >= .3 || ((e.typ && e.typ.groesse) || 1) > 1.12, inLuft = (e) => !p.onGround || e.pos.y - boden(e.pos.x, e.pos.z, e.pos.y + .5) > .55;
    function passt(id, e) { return id === 'haupt' ? inLuft(e) : id === 'kobalt' ? Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) > 7 : id === 'orkan' ? G.filter((q) => q !== e && lebt(q) && q.pos.distanceTo(e.pos) < 5.5).length >= 2 : id === 'sehne' ? ahnungslos(e) : id === 'basalt' ? schwer(e) : false; }
    /* Vor jedem Schaden des Spielers. eigen: der Pfeil rechnet seinen Bonus schon selbst */
    S.staerke = function (e, dmg, kind, eigen) {
      const HF = o.helfer(); S.leise = false; if (S.duoSchlag || S.kette || HF && HF.schlaegt || !lebt(e) || dmg <= 0) return 1; const id = H.jetzt, st = STARK[id]; if (!st || !passt(id, e)) return 1; if (id === 'sehne') S.leise = true;
      if (id === 'orkan') { if (ketteCd > 0 || dmg < 6) return 1; ketteCd = .35; const l = G.filter((q) => q !== e && lebt(q) && !q.gehalten && !q.unsichtbar && q.pos.distanceTo(e.pos) < 5.5).sort((a, b) => a.pos.distanceTo(e.pos) - b.pos.distanceTo(e.pos)).slice(0, 2), K = HF && HF.kraft('orkan'); S.kette = true; try { for (const q of l) { if (K && K.blitz) K.blitz(mitte(e), mitte(q), .05, .22, 1); o.schaden(q, dmg * .4, 'kette'); if (lebt(q)) q.staggerT = Math.max(q.staggerT || 0, .35); } } finally { S.kette = false; } }
      if (stark <= 0) S.zaehler.stark++; stark = 1.5; return id === 'sehne' && eigen ? 1 : st.mal;
    };
    S.treffer = (dmg, ko) => { const HF = o.helfer(); if (S.D || S.duoSchlag) return; const war = S.balken; S.balken = klemm(S.balken + Math.min(dmg, 60) * (HF && HF.schlaegt ? .0008 : .0018) * (o.schneller ? o.schneller() : 1) + (ko ? .04 : 0), 0, 1); if (war < 1 && S.balken >= 1 && S.partner()) { bereitZeigen(); o.SFX.tone && (o.SFX.tone(520, .14, 'triangle', .08, 1.5), o.SFX.tone(780, .24, 'triangle', .08, 1.3, { bei: .12 })); } };
    /* Passt gerade ein anderer Held besser? */
    let ratT = 0; S.rat = null; function rate(dt) {
      if ((ratT -= dt) > 0) return; ratT = .6; S.rat = null; if (!o.kampf()) return; const l = G.filter((e) => kaempft(e) && e.pos.distanceTo(p.pos) < 26); if (!l.length) return; const dicht = l.some((e) => l.filter((q) => q !== e && q.pos.distanceTo(e.pos) < 5).length >= 3), fern = l.every((e) => e.pos.distanceTo(p.pos) > 9), sw = l.filter(schwer).length * 2 >= l.length && l.some(schwer);
      const w = { basalt: sw, orkan: dicht, kobalt: fern }, frei = S.liste(), b = S.partner(); S.rat = w[b] ? b : w[H.jetzt] ? null : frei.find((id) => w[id]) || null;
    }

    /* ================= Anzeige ================= */
    let el = null, titelEl = null, bildT = 0, letzt = '';
    function baue() {
      if (el || typeof document === 'undefined') return el; const s = document.createElement('style'); s.textContent = '#heldStreif{position:fixed;left:0;bottom:26%;z-index:29;display:flex;align-items:baseline;gap:14px;padding:10px 46px 10px 26px;opacity:0;pointer-events:none;color:#fff;background:linear-gradient(90deg,rgba(6,10,16,.88) 62%,rgba(6,10,16,0));transform:translateX(-60px);zoom:var(--hudm,1)}#heldStreif i{position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--f)}#heldStreif b{font:italic 900 38px/1 system-ui,sans-serif;letter-spacing:.02em;text-shadow:0 0 22px var(--f)}#heldStreif span{font:600 15px/1 system-ui,sans-serif;color:#cfd9e4}#heldStreif.an{animation:hstreif 1.45s cubic-bezier(.2,.9,.3,1) forwards}@keyframes hstreif{0%{opacity:0;transform:translateX(-90px)}12%{opacity:1;transform:none}78%{opacity:1;transform:translateX(10px)}100%{opacity:0;transform:translateX(40px)}}#duoRuf{position:fixed;left:50%;bottom:24%;z-index:29;display:flex;align-items:center;gap:14px;padding:11px 24px 11px 14px;border-radius:12px;opacity:0;pointer-events:none;color:#fff;background:rgba(6,10,16,.86);border-bottom:3px solid var(--f);transform:translateX(-50%);zoom:var(--hudm,1)}#duoRuf kbd{min-width:44px;font:900 26px/44px system-ui,sans-serif;text-align:center;border-radius:9px;color:#0b1017;background:linear-gradient(135deg,var(--e),var(--f))}#duoRuf small{display:block;font:700 12px/1.3 system-ui,sans-serif;color:#cfd9e4}#duoRuf b{font:800 18px/1.25 system-ui,sans-serif}#duoRuf.an{animation:druf 3.2s ease-out forwards}@keyframes druf{0%{opacity:0;transform:translateX(-50%) scale(.8)}8%{opacity:1;transform:translateX(-50%) scale(1.08)}14%,84%{opacity:1;transform:translateX(-50%) scale(1)}100%{opacity:0;transform:translateX(-50%) translateY(10px)}}body.duo #neuLevel,body.filmt #neuLevel,body.duo #heldRede,body.duo #heldStreif,body.filmt #heldStreif,body.duo #duoRuf,body.filmt #duoRuf{visibility:hidden}#wechsel{position:fixed;left:22px;bottom:calc(108px + env(safe-area-inset-bottom));z-index:28;display:none;align-items:center;gap:10px;padding:8px 13px 8px 9px;border-radius:9px;background:rgba(8,13,20,.72);border-left:3px solid var(--f,#fff);pointer-events:none;color:#eef3f8;font:600 12.5px/1.25 system-ui,sans-serif;zoom:var(--hudm,1);transition:opacity .25s}#wechsel.da{display:flex}#wechsel.pause{opacity:.6}#wechsel.ruck{animation:wruck .28s}@keyframes wruck{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}#wechsel kbd{min-width:24px;padding:0 5px;border:1px solid #ffffff40;border-radius:6px;background:#ffffff14;font:800 14px/24px system-ui,sans-serif;text-align:center}#wechsel b{display:block;font-weight:800;font-size:14px;letter-spacing:.05em}#wechsel span{display:block;color:#b9c5d2;font-size:12px}#wechsel.rat span{color:var(--f);font-weight:700}#wechsel .duo{width:128px;height:6px;margin-top:6px;border-radius:3px;background:#ffffff1f;overflow:hidden}#wechsel .duo i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--e),var(--f));transition:width .2s}#wechsel em{display:none;margin-top:5px;font-style:normal;font-weight:800;font-size:12.5px;color:#fff}#wechsel em kbd{margin-right:6px;font-size:12px;line-height:19px;min-width:19px;border-color:var(--f);display:inline-block}#wechsel.voll em{display:block}#wechsel.voll .duo i{animation:wvoll 1s ease-in-out infinite alternate}@keyframes wvoll{to{filter:brightness(1.6)}}#staerke{position:fixed;left:22px;bottom:calc(196px + env(safe-area-inset-bottom));z-index:28;padding:5px 11px;border-radius:7px;background:var(--e,#333);color:#0a0f16;font:800 12.5px/1.2 system-ui,sans-serif;opacity:0;transform:translateX(-10px);transition:opacity .16s,transform .16s;pointer-events:none;zoom:var(--hudm,1)}#staerke.an{opacity:1;transform:none}#duoTitel{position:fixed;left:50%;top:21%;transform:translate(-50%,0) skewX(-8deg) scale(1.3);opacity:0;z-index:33;pointer-events:none;text-align:center;font:900 clamp(30px,5vw,68px)/1 system-ui,sans-serif;letter-spacing:.01em;color:#fff;text-shadow:0 4px 24px #000a;transition:opacity .12s,transform .22s cubic-bezier(.2,.9,.3,1)}#duoTitel.an{opacity:1;transform:translate(-50%,0) skewX(-8deg) scale(1)}#duoTitel small{display:block;margin-bottom:8px;font-size:.34em;font-weight:800;letter-spacing:.14em}body.touch #wechsel{left:calc(10px + env(safe-area-inset-left));bottom:auto!important;top:calc(92px + env(safe-area-inset-top));padding:5px 10px;max-width:190px;zoom:.92}body.touch.symbalken314 #wechsel{top:calc(106px + env(safe-area-inset-top))}body.touch #wechsel kbd{display:none}body.touch #staerke{left:12px;bottom:auto;top:calc(286px + env(safe-area-inset-top))}body.duo :is(#wechsel,#staerke,#hint,#megaPrompt,#kampfHinweis,#prompt,#heldHilfe){visibility:hidden}body.drohnenblick :is(#wechsel,#staerke){visibility:hidden}#hud.vorspann :is(#wechsel,#staerke){display:none}'; document.head.appendChild(s);
      const h = document.getElementById('hud') || document.body; el = document.createElement('div'); el.id = 'wechsel'; el.innerHTML = '<kbd>X</kbd><div><b></b><span></span><div class="duo"><i></i></div><em><kbd>Y</kbd><u style="text-decoration:none"></u></em></div>'; h.appendChild(el); const k = document.createElement('div'); k.id = 'staerke'; h.appendChild(k); el.stark = k; el.b = el.querySelector('b'); el.s = el.querySelector('span'); el.i = el.querySelector('.duo i'); el.u = el.querySelector('u'); return el;
    }
    let rufEl = null; function bereitZeigen() { if (typeof document === 'undefined' || !baue()) return; if (!rufEl) { rufEl = document.createElement('div'); rufEl.id = 'duoRuf'; rufEl.innerHTML = '<kbd>Y</kbd><div><small>Duo-Angriff bereit</small><b></b></div>'; (document.getElementById('hud') || document.body).appendChild(rufEl); } const b = S.partner(); rufEl.style.setProperty('--f', farbe(b)); rufEl.style.setProperty('--e', farbe(H.jetzt)); rufEl.querySelector('b').textContent = paar(b, H.jetzt) + ' mit ' + name(b); rufEl.className = ''; void rufEl.offsetWidth; rufEl.className = 'an'; }
    function titelWeg() { if (titelEl) titelEl.className = ''; if (typeof document !== 'undefined') document.body.classList.remove('duo'); }
    function titel(D) { if (typeof document === 'undefined') return; if (!titelEl) { titelEl = document.createElement('div'); titelEl.id = 'duoTitel'; titelEl.innerHTML = '<small></small><div></div>'; (document.getElementById('hud') || document.body).appendChild(titelEl); } titelEl.children[0].innerHTML = '<span style="color:' + farbe(D.von) + '">' + name(D.von) + '</span> + <span style="color:' + farbe(D.mit) + '">' + name(D.mit) + '</span>'; titelEl.children[1].textContent = D.name; titelEl.className = 'an'; document.body.classList.add('duo'); if (rufEl) rufEl.className = ''; }
    function anzeige(dt) {
      if ((bildT -= dt) > 0) return; bildT = .1; const d = baue(); if (!d) return; const b = S.partner(), weg = !b || o.ruhig(); if (weg) { if (letzt) { d.className = ''; d.stark.className = ''; letzt = ''; } return; } const rat = S.rat && S.rat !== H.jetzt ? S.rat : null, voll = S.balken >= 1;
      const kl = 'da' + (S.cd > 0 ? ' pause' : '') + (S.ruckT > 0 ? ' ruck' : '') + (voll ? ' voll' : '') + (rat === b ? ' rat' : ''), text = rat && rat !== b ? (o.wechselTaste ? o.wechselTaste() : 'X') + ' halten: ' + name(rat) + ' passt hier' : STARK[b].kurz; if (d.className !== kl) d.className = kl; const neu = b + H.jetzt + text; if (neu !== letzt) { letzt = neu; d.style.setProperty('--f', farbe(b)); d.style.setProperty('--e', farbe(H.jetzt)); d.stark.style.setProperty('--e', farbe(H.jetzt)); d.b.textContent = name(b); d.s.textContent = text; d.u.textContent = paar(b, H.jetzt); d.stark.textContent = STARK[H.jetzt].treffer; }
      d.i.style.width = (S.balken * 100).toFixed(0) + '%'; const st = stark > 0 ? 'an' : ''; if (d.stark.className !== st) d.stark.className = st;
    }

    /* ---- Taste X: antippen = Wechsel, halten = anderer Partner ---- */
    S.taste = function (runter) { if (runter) { if (!druck) {
        druck = { t: 0, n: 0 };
        if(S.cd<=0 && !S.E && !S.D && !S.laeuft){holT=0;holen(0);}
      } return; } const q = druck; druck = null; if (q && q.n === 0) S.wechsle(); };
    S.takt = function (dt, bild) {
      if(S.luft && (S.luft.t+=dt)>=.36)S.luft=null;
      if (S.cd > 0) S.cd -= bild; if (rederuhe > 0) rederuhe -= bild; if (stark > 0) stark -= bild; if (ketteCd > 0) ketteCd -= dt; if (S.ruckT > 0) S.ruckT -= bild; if (druck && (druck.t += bild) > .42 && S.naechster()) { druck.t = -.2; druck.n++; }
      if (S.duoWart > 0) { S.duoWart -= bild; const m = S.partner(), HF = o.helfer(); if (HF && m && HF.figur(m)) { S.duoWart = 0; S.duo(); } } if (!o.kampf() && S.balken > 0 && S.balken < 1) S.balken = Math.max(0, S.balken - dt * .004); holen(bild); rate(dt); anzeige(bild);
    };
    S.stand = () => ({ partner: S.partner(), balken: S.balken, cd: S.cd, duo: !!S.D, ein: !!S.E, rat: S.rat, stark: stark > 0 });
    return S;
  };
  window.CITY_WECHSEL.NAMEN = NAMEN; window.CITY_WECHSEL.RUFE = RUFE; window.CITY_WECHSEL.STARK = STARK;
})();
