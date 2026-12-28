/* ======================= Taxi rufen, einsteigen, aussteigen =======================
   Ein Passant geht an den Bordstein, hebt den Arm, das naechste freie Taxi
   haelt, die Tuer geht auf, er duckt sich hinein, die Tuer faellt zu, das Taxi
   faehrt weiter. Oder andersherum: Ein Taxi haelt und jemand steigt aus.
   Das Taxi faehrt mit den normalen Verkehrsregeln und haelt nur an einer
   Stelle; wer dahinter kommt, wartet.

   window.CITY_TAXI(THREE, o) -> { fuehrt, takt }, haengt an leute.js */
(function () {
  'use strict';
  window.CITY_TAXI = function (T, o) {
    const S = { zaehler: { gerufen: 0, ein: 0, aus: 0, abbruch: 0 }, aktiv: [] }, L = o.leben, WG = window.CITY_WAGEN; if (!L || !WG || !WG.tuer) return null;
    let keim = 0x71c39b, cd = .7; const zf = () => { keim ^= keim << 13; keim ^= keim >>> 17; keim ^= keim << 5; return (keim >>> 0) / 4294967296; };
    const klemm = (x, a, b) => x < a ? a : x > b ? b : x, gl = (a, b, x) => { x = klemm((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    const stand = (q) => Object.assign({ b: 0, h: [0, 0, .93, .03, 0, 0], s: [.04, 0, 0], k: [0, 0], kopf: [.05, 0], hl: [.06, .27, .84], hr: [.06, -.27, .84], fl: [.03, .11, .10, 0], fr: [-.03, -.11, .10, 0] }, q);
    L.HALT.rufen = stand({ h: [.02, 0, .93, .04, 0, 0], kopf: [-.06, 0], hr: [.26, -.26, 1.80], hand: { r: ['flach', [.12, -.08, 1], [1, 0, 0]], l: ['locker'] } });
    L.HALT.griff = stand({ h: [.03, 0, .92, .08, 0, 0], kopf: [.16, 0], hr: [.46, -.10, 1.02], hand: { r: ['halten', [1, .1, .05], [0, .5, -1]], l: ['locker'] } });
    L.HALT.ducken = stand({ h: [.08, 0, .68, .55, 0, 0], s: [.30, 0, 0], kopf: [.30, 0], hl: [.40, .20, .96], hr: [.40, -.16, .92], fl: [.22, .12, .14, 0], fr: [-.16, -.12, .10, .3] });

    /* Ort am Wagen: seit nach rechts (Bordstein), vor nach vorn */
    const am = (m, seit, vor) => { const r = m.rotation.y, s = Math.sin(r), c = Math.cos(r); return { x: m.position.x - c * seit + s * vor, z: m.position.z + s * seit + c * vor }; };
    const zumWagen = (m) => m.rotation.y + Math.PI / 2;               // Blick vom Bordstein auf den Wagen
    const taugt = (c) => c.typ && c.typ.art === 'taxi' && !c.aus && !c.held && !c.leer && !c.kaputt && !c.flucht && !c.notfall && !c.jagdZiel && !c.eventId && !c.bogen && !c.um && !c.taxiHalt && !c.fest && c.mesh && c.mesh.visible;

    /* ---- Haltestelle ---- an einer breiten Strasse, mitten im Block, ohne geparkten Wagen davor */
    function stelle(achse, linie, dir, s) {
      const quer = achse === 'x' ? 'z' : 'x', M = o.spuren(quer, linie, dir); if (!M.length) return null; const lane = M.reduce((a, b) => Math.abs(b - linie) > Math.abs(a - linie) ? b : a), v = lane - linie; if (Math.abs(v) < 2.35) return null;
      for (const l of o.linien(achse)) if (Math.abs(l - s) < 13.25) return null; const k = linie + Math.sign(v) * 6.62, w = (a, b) => achse === 'x' ? { x: a, z: b } : { x: b, z: a }, K = w(s, k), H = w(s, linie + Math.sign(v) * 7.5);
      if (!o.platz(K.x, K.z, .34) || !o.platz(H.x, H.z, .34) || o.parkt(K.x, K.z, 5.2)) return null; return { achse, linie, dir, lane, s, K, H, ruf: achse === 'x' ? Math.atan2(-dir, 0) : dir > 0 ? Math.PI : 0 };
    }
    /* Kommt gerade eins? Rechte Spur, noch weit genug weg zum ruhigen Bremsen. */
    function kommt(p, weit) {
      let b = null, bd = weit || 75; for (const c of o.cars) { if (!taugt(c) || c.axis !== p.achse || c.dir !== p.dir || Math.abs(c.lane - p.lane) > .4) continue; const d = (p.s - c.s) * c.dir; if (d < 5 + (c.tempoJetzt || 0) * 1.5 || d > bd) continue; let dazw = false; for (const l of o.linien(p.achse)) if ((l - c.s) * c.dir > 1 && (p.s - l) * c.dir > 0) dazw = true; if (dazw) continue; bd = d; b = c; } return b;
    }
    function halte(c, p) { const t = WG.tuer(T, c.mesh, 'pkw', -1); if (!t || t.weg || t.s !== -1) return false; o.vergiss(c.mesh); const vor = t.griff[2] - .30; c.taxiHalt = { s: p.s - c.dir * vor, vor }; return true; }
    const steht = (c) => (c.tempoJetzt || 0) < .12 && Math.abs((c.taxiHalt.s - c.s) * c.dir) < (c.parkt ? .7 : 2.2);
    function fertig(e) { e.fertig = true; const i = S.aktiv.indexOf(e); if (i >= 0) S.aktiv.splice(i, 1); const c = e.auto; if (c) { c.wartetFahrer=false; if (c.taxiHalt) c.taxiHalt = null; WG.oeffnen(c.mesh, false, 9); c.vergissT = 2; S.nachher = S.nachher || []; S.nachher.push(c); } }

    /* ---- Aussuchen ---- */
    function suche() {
      const P = o.held(); for (let v = 0; v < 26; v++) {
        const achse = zf() < .5 ? 'x' : 'z', quer = achse === 'x' ? 'z' : 'x', Q = o.linien(quer).filter(q=>Math.abs(q-P[quer])<34), linie = Q[Math.floor(zf()*Q.length)], pq = achse === 'x' ? P.z : P.x, ps = achse === 'x' ? P.x : P.z; if (linie == null || Math.abs(linie - pq) > 34) continue;
        const p = stelle(achse, linie, zf() < .5 ? 1 : -1, ps + (zf() - .5) * 84); if (!p) continue; const d = Math.hypot(p.K.x - P.x, p.K.z - P.z); if (d < 7 || d > 46) continue; if (S.aktiv.some((e) => Math.hypot(e.p.K.x - p.K.x, e.p.K.z - p.K.z) < 14)) continue; return p;
      } return null;
    }
    // Zuerst eine echte Fahrt im selben Straßenblock suchen. Die Person
    // läuft nur am Gehweg, der Fahrer muss keine rote Ampel passieren.
    // Bestehende, nicht sichtbare Passanten über einen echten Eingang
    // zurück auf den Gehweg schicken. Kein Versetzen im Blickfeld.
    function ausHaus(ziel) {
      const h=o.held();
      if(!L.o?.tueren || Math.hypot(ziel.x-h.x,ziel.z-h.z)<11)return null;
      let start=null,dist=10;
      for(const t of L.o.tueren()){
        if(Math.abs(t.x-ziel.x)>12||Math.abs(t.z-ziel.z)>12)continue;
        const x=t.x+t.nx*.82,z=t.z+t.nz*.82,d=Math.hypot(x-ziel.x,z-ziel.z);
        if(d>dist||d<1.6||!o.platz(x,z,.26)||o.ueberFahrbahn(x,z,ziel.x,ziel.z)||!o.wegFrei(x,z,ziel.x,ziel.z,true))continue;
        if(o.leute.some(c=>Math.hypot(x-c.pos.x,z-c.pos.z)<1.6))continue;
        start={x,z};dist=d;
      }
      // Blöcke ohne begehbaren Eingang: von einem Gehweg außerhalb
      // des Bildes her laufen. Niemals einen sichtbaren Passanten versetzen.
      if(!start && o.hinterKamera) {
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          for(let d=3;d<14;d+=2){
            const x=ziel.x+dx*d,z=ziel.z+dz*d;
            if(!o.hinterKamera(x,z)||Math.abs(o.boden(x,z))>.55||!o.platz(x,z,.35)||
               o.ueberFahrbahn(x,z,ziel.x,ziel.z)||!o.wegFrei(x,z,ziel.x,ziel.z,true)||
               o.leute.some(c=>Math.hypot(x-c.pos.x,z-c.pos.z)<1.9))continue;
            start={x,z};break;
          }
          if(start)break;
        }
      }
      if(!start)return null;
      const b=o.leute.find(c=>L.frei(c)&&!c.hund&&!c.begleiter&&!c.ausser&&
         Math.hypot(c.pos.x-h.x,c.pos.z-h.z)>68&&!o.sichtbar(c.pos.x,c.pos.z,260));
      if(!b)return null;
      o.setze(b,start.x,start.z);b.facing=Math.atan2(ziel.x-start.x,ziel.z-start.z);
      return b;
    }
    function abholen() {
      const h=o.held();
      const nah=car=>Math.hypot(car.mesh.position.x-h.x,car.mesh.position.z-h.z);
      for (const car of o.cars.filter(taugt).sort((a,b)=>nah(a)-nah(b))) {
        if(!taugt(car)||car.will||car.parkt||car.manoever||Math.hypot(car.mesh.position.x-h.x,car.mesh.position.z-h.z)>89)continue;
        const a=car.axis,quer=a==='x'?'z':'x',l=o.linien(quer).find(k=>Math.abs(k-car.lane)<5.5);
        if(l==null || Math.abs(car.lane-l)<2.35)continue;
        for(let d=Math.max(7.5,4+1.25*(car.tempoJetzt||0));d<45;d+=2.5) {
          const s=car.s+car.dir*d;
          if(o.linien(a).some(k=>(k-car.s)*car.dir>1&&(s-k)*car.dir>0))break;
          const p=stelle(a,l,car.dir,s);
          if(!p||Math.abs(p.lane-car.lane)>.4||Math.hypot(p.K.x-h.x,p.K.z-h.z)>46||
             S.aktiv.some(e=>Math.hypot(e.p.K.x-p.K.x,e.p.K.z-p.K.z)<13))continue;
          if(o.cars.some(c=>c!==car && !c.aus && c.axis===a && Math.abs(c.lane-car.lane)<1.9 &&
              (c.s-car.s)*car.dir>0 && (c.s-s)*car.dir<5 && (c.tempoJetzt||0)<1))continue;
          let b=null,bd=11;
          for(const c of o.leute) {
            const dx=c.pos.x-p.K.x,dz=c.pos.z-p.K.z;
            if(Math.abs(dx)>bd||Math.abs(dz)>bd||Math.abs(c.pos.y)>.65||c.begleiter||c.hund||c.bahnsteig!==undefined||!L.frei(c))continue;
            const r=Math.hypot(dx,dz);
            if(r<bd&&!o.ueberFahrbahn(c.pos.x,c.pos.z,p.H.x,p.H.z)&&o.wegFrei(c.pos.x,c.pos.z,p.H.x,p.H.z,true)){b=c;bd=r}
          }
          if(!b)b=ausHaus(p.H);
          if(!b||!halte(car,p))continue;
          const w=L.beginne(b,'taxi',{p,auto:car,sucht:0}),e={c:b,w,p,auto:car,t:0};
          w.e=e;S.aktiv.push(e);S.zaehler.gerufen++;return true;
        }
      }
      return false;
    }

    function neu() {
      if(abholen())return true;
      let p = null;
      for(let i=0;i<5;i++){
        const q=suche();if(!q)continue;
        if(!p)p=q;
        if(o.hinterKamera?.(q.H.x,q.H.z)){p=q;break}
      }
      if (!p) return false;
      if (S.zaehler.ein===0 || zf() < .78) {
        let b = null, bd = 24; for (const c of o.leute) { if (!L.frei(c) || c.begleiter && c.begleiter.begleiter === c || c.hund || c.fanWar && zf() < .5 || Math.abs(c.pos.y - o.boden(p.K.x, p.K.z)) > .6) continue; const d = Math.hypot(c.pos.x - p.K.x, c.pos.z - p.K.z); if (d < bd && o.wegFrei(c.pos.x, c.pos.z, p.H.x, p.H.z, true) && !o.ueberFahrbahn(c.pos.x, c.pos.z, p.H.x, p.H.z)) { bd = d; b = c; } }
        if (!b)b=ausHaus(p.H);if (!b) return false; const w = L.beginne(b, 'taxi', { p, sucht: 0 }), e = { c: b, w, p, auto: null, t: 0 }; w.e = e; S.aktiv.push(e); S.zaehler.gerufen++; return true;
      }
      const car = kommt(p, 95) || o.bringe(taugt, p); if (!car) return false; const P = o.held(); let b = null, bd = 118; for (const c of o.leute) { if (!L.frei(c) || c.begleiter && c.begleiter.begleiter === c || c.hund || c.bahnsteig !== undefined) continue; const d = Math.hypot(c.pos.x - P.x, c.pos.z - P.z); if (d > bd && !o.sichtbar(c.pos.x, c.pos.z, 230)) { bd = d; b = c; } }
      if (!b || !halte(car, p)) return false; o.setze(b, p.H.x, p.H.z); b.ausser = true; b.visual.root.visible = false; const w = L.beginne(b, 'aussteigen', { p, auto: car }), e = { c: b, w, p, auto: car, t: 0 }; w.e = e; S.aktiv.push(e); return true;
    }

    /* ---- Der Passant ---- */
    const G = (c, x, z, v) => { c.wG = c.wG || {}; c.wG.dirX = x; c.wG.dirZ = z; c.wG.speed = v; return true; }, dreh = (c, z, dt, k) => { c.facing += Math.atan2(Math.sin(z - c.facing), Math.cos(z - c.facing)) * (1 - Math.exp(-dt * (k || 8))); };
    const geh = (c, q, v, halt) => { const dx = q.x - c.pos.x, dz = q.z - c.pos.z, d = Math.hypot(dx, dz); if (d < (halt || .25)) { G(c, 0, 0, 0); return true; } G(c, dx / d, dz / d, Math.min(v, .5 + d * 2.4)); return false; };
    S.fuehrt = function (c, w, dt, zeig, weiter) {
      if (w.art !== 'taxi' && w.art !== 'aussteigen') return undefined; const p = w.p, car = w.auto, aus = () => { fertig(w.e); S.zaehler.abbruch++; if (c.ausser) { c.ausser = false; c.visual.root.visible = true; c.pos.x = p.H.x; c.pos.z = p.H.z; } o.ende(c); return false; };
      if (car && (car.aus || car.held || car.flucht || car.kaputt || !car.taxiHalt && w.phase < 5)) return aus();
      if (w.art === 'taxi') {
        if (w.phase === 0) { if (w.t > 15) return aus(); if (geh(c, p.K, c.speed || 1.5, .30)) weiter(1); return true; }
        /* Weggeschoben? Dann zurueck an den Bordstein. */
        const zurueck = () => { if (Math.hypot(p.K.x - c.pos.x, p.K.z - c.pos.z) > .7) geh(c, p.K, 1.3, .3); return true; };
        if (w.phase === 1) {                                          // Arm hoch, Ausschau halten
          G(c, 0, 0, 0); dreh(c, p.ruf + .35 * Math.sin(w.pT * .6), dt, 5); if(car){zeig('rufen');if(w.pT>1.3)weiter(2);return zurueck()} if ((w.sucht -= dt) <= 0) { w.sucht = .3; const t = kommt(p) || w.pT > 2.2 && !w.geholt && (w.geholt = o.bringe(taugt, p)); if (t && halte(t, p)) { w.auto = w.e.auto = t; weiter(2); return true; } } if (w.pT > .5) zeig('rufen'); if (w.pT > 26) return aus(); return zurueck();
        }
        const m = car.mesh, D = am(m, 1.52, car.taxiHalt ? car.taxiHalt.vor : .4);
        if (w.phase === 2) { G(c, 0, 0, 0); dreh(c, Math.atan2(m.position.x - c.pos.x, m.position.z - c.pos.z), dt, 6); const nah=Math.abs(car.taxiHalt.s-car.s)<5;
          if (!nah && w.pT%3.8<1.6) zeig('rufen');
          w.still=steht(car)?(w.still||0)+dt:0;
          if (w.still>.28) weiter(3); else {
            const rest=Math.abs(car.taxiHalt.s-car.s);
            if(w.rest===undefined||rest<w.rest-.55){w.rest=rest;w.stau=0}
            else w.stau=(w.stau||0)+dt;
            if(w.stau>13 || w.pT>41){
              if(w.neu || w.t>52)return aus();
              car.taxiHalt=null;w.auto=w.e.auto=null;w.neu=true;w.geholt=false;w.stau=0;w.rest=undefined;weiter(1);
            }
          } return zurueck(); }
        if (w.phase === 3) { const limit=w.privat?12:6; if (geh(c, D, 1.6, .16) || w.pT > limit) { if (w.pT > limit && Math.hypot(D.x - c.pos.x, D.z - c.pos.z) > .8) return aus(); weiter(4); } return true; }
        if (w.phase === 4) {
          G(c, 0, 0, 0); const t = w.pT; dreh(c, zumWagen(m) - .15, dt, 11); if (t > .29 && !w.auf) { w.auf = true; WG.oeffnen(m, true, 7); o.klang(m.position); }
          if (t < .62) zeig('griff'); else { zeig('ducken'); const e = gl(.71, 1.37, t), I = am(m, 1.52 - .92 * e, car.taxiHalt.vor - .12 * e); c.pos.x = I.x; c.pos.z = I.z; }
          if (t > 1.4) { car.wartetFahrer=false; w.e.sitzt=true; if(w.privat)S.zaehler.selbst=(S.zaehler.selbst||0)+1; c.ausser = true; c.visual.root.visible = false; c.pos.x = p.H.x; c.pos.z = p.H.z; if(!w.privat)S.zaehler.ein++; weiter(5); } return true;
        }
        G(c, 0, 0, 0); if (w.pT > .15 && !w.zu) { w.zu = true; WG.oeffnen(m, false, 10); } if (w.pT > .34 && !w.zuTon) { w.zuTon = true; o.klang(m.position); } if (w.pT > 1.1 && !w.los) { w.los = true; car.taxiHalt = null; fertig(w.e); }
        if (w.pT > (w.privat?12:22) && o.woanders(c)) { c.ausser = false; c.visual.root.visible = true; o.ende(c); return false; } return true;
      }
      /* aussteigen */
      const m = car.mesh; G(c, 0, 0, 0);
      if (w.phase === 0) { if (steht(car)) { weiter(1); WG.oeffnen(m, true, 6); o.klang(m.position); } else if (w.t > 45) return aus(); return true; }
      if (w.phase === 1) {
        const t = w.pT, e = gl(.52, 1.12, t), I = am(m, .60 + .95 * e, car.taxiHalt.vor - .12 * (1 - e)); if (t > .48 && c.ausser) { c.ausser = false; c.visual.root.visible = true; c.facing = m.rotation.y - Math.PI / 2; w.g = 1; } if (!c.ausser) { c.pos.x = I.x; c.pos.z = I.z; c.pos.y = o.boden(I.x, I.z); if (t < 1.02) zeig('ducken'); }
        if (t > 1.35) { S.zaehler.aus++; weiter(2); } return true;
      }
      if (w.phase === 2) { if (w.pT > .25 && !w.zu) { w.zu = true; WG.oeffnen(m, false, 8); } if (w.pT > .5 && !w.zuTon) { w.zuTon = true; o.klang(m.position); } if (geh(c, p.H, 1.4, .35) || w.pT > 4) { weiter(5); car.taxiHalt = null; fertig(w.e); o.ende(c); return false; } return true; }
      return aus();
    };

    // Reserviere nur Fußgänger, die vom Gehweg direkt an die Tür kommen.
    // Bis die Tür wieder zu ist, darf das Auto nicht anfahren.
    S.fahrer = function(p){
      const x=p.x-Math.cos(p.ry)*2.22, z=p.z+Math.sin(p.ry)*2.22;
      if(!o.platz(x,z,.24))return null;
      let person=null, dist=14;
      for(const c of o.leute){
        if(!L.frei(c)||c.begleiter||c.hund||c.bahnsteig!==undefined||Math.abs(c.pos.y)>.68)continue;
        const d=Math.hypot(x-c.pos.x,z-c.pos.z);
        if(d>dist||!o.wegFrei(c.pos.x,c.pos.z,x,z,true)||o.ueberFahrbahn(c.pos.x,c.pos.z,x,z))continue;
        person=c;dist=d;
      }
      return person || ausHaus({x,z});
    };
    S.steigEin=function(car,b){
      const m=car.mesh,t=WG.tuer(T,m,'pkw',-1);
      if(!t||t.weg||t.s!==-1||!b)return null;
      const vor=t.griff[2]-.30, K=am(m,1.56,vor),H=am(m,2.25,vor);
      o.vergiss(m);car.taxiHalt={s:car.s,vor};car.wartetFahrer=true;
      const p={K,H},w=L.beginne(b,'taxi',{p,auto:car,privat:true}),e={c:b,w,p,auto:car,fertig:false};
      w.phase=3;w.pT=0;w.e=e;S.aktiv.push(e);return e;
    };
    /* Aus einem beliebigen Wagen am Bordstein steigt jemand aus (parken.js) */
    S.steigAus = function (car) {
      const t = WG.tuer(T, car.mesh, 'pkw', -1); if (!t || t.weg || t.s !== -1) return null; const vor = t.griff[2] - .30, m = car.mesh, K = am(m, 1.75, vor), H = am(m, 2.9, vor + .6); if (!o.platz(H.x, H.z, .28)) return null; const P = o.held(); let b = null, bd = 80; for (const c of o.leute) { if (!L.frei(c) || c.begleiter && c.begleiter.begleiter === c || c.hund || c.bahnsteig !== undefined) continue; const d = Math.hypot(c.pos.x - P.x, c.pos.z - P.z); if (d > bd && !o.sichtbar(c.pos.x, c.pos.z, 230)) { bd = d; b = c; } } if (!b) return null;
      o.vergiss(m); car.taxiHalt = { s: car.s, vor }; o.setze(b, H.x, H.z); b.ausser = true; b.visual.root.visible = false; const p = { K, H }, w = L.beginne(b, 'aussteigen', { p, auto: car }), e = { c: b, w, p, auto: car, t: 0, fertig: false }; w.e = e; S.aktiv.push(e); return e;
    };

    /* ---- Je Bild ---- */
    S.takt = function (dt) {
      for (const e of S.aktiv.slice()) if (e.c.vorhaben !== e.w || e.c.state !== 'walk') { fertig(e); if (e.c.ausser && !e.c.vorhaben) { e.c.ausser = false; e.c.visual.root.visible = true; } }
      if (S.nachher) for (let i = S.nachher.length - 1; i >= 0; i--) { const c = S.nachher[i]; if ((c.vergissT -= dt) <= 0) { o.vergiss(c.mesh); S.nachher.splice(i, 1); } }
      if ((cd -= dt) > 0) return; cd = 1.2; const P = o.held(); if (P.y < -3 || P.y > 40 || o.pause() || S.aktiv.filter(e=>!e.w.privat && e.w.art==="taxi").length >= 2) return; if (neu()) cd = 3.1 + 2.4 * zf();
    };
    return S;
  };
})();
