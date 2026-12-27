'use strict';
// node tools/pruef/animation-171.js
// Mit Spielphysik, Skelett und sichtbarem Netz. Die Zeitschritte sind
// fest, damit die Übergabe auch bei langsamer Softwaregrafik messbar ist.
const {starte}=require('./basis');
const assert=require('node:assert/strict');

(async()=>{
  const {page,b}=await starte(720,360,4711,{frierSofort:true});
  const fehler=[];
  page.on('pageerror',err=>fehler.push(err.message));
  try{
    const ergebnis=await page.evaluate(async()=>{
      const d=window.__dbg,p=d.player,H=d.helden(),T=window.THREE;
      const muss=(ok,meldung)=>{if(!ok)throw Error(meldung);};
      const tick=(n=1)=>d.schritt(1/60,n);
      const V=()=>new T.Vector3(),v=d.heroVisual;
      d.frier(true); d.evAlleBeenden(); d.mega.blockiere(true);
      d.setzeRegen(0); d.setzeMissionCd(1e8);
      d.setzeTempo('maxEnemies',0);
      for(const g of d.enemies)if(g.visual)g.visual.root.visible=false;
      d.enemies.length=0;
      const los=()=>{
        for(const k of ['Space','KeyW','KeyD','KeyZ','KeyA'])d.taste(k,false);
        d.mausRechts(false);
      };
      function start(x,y,z,luft=false){
        los(); d.setzePos(x,y,z); d.kamStart(Math.PI,.12);
        Object.assign(p,{state:luft?'air':'ground',onGround:!luft,facing:0,attack:null,wallInfo:null,zip:null,
          wandSteuerung:null,wandSchwung:0,wandSperre:0,swing:null,wall:null,kante:null,wandlauf:false,rollT:0,landT:0,gleiten:false,flug:false,
          eckBogen:null,eckT:0,jumps:0,aufprall:null,hartLandung:0,luftDreh:null,aktivGesprungen:false,hockeT:0,
          luftSalto:0,saltoCd:0,warSchwung:0,fangPause:0,swingLock:false,gleitAus:0,dreiPunktT:0,kettenPause:0,kettenNr:0});
        p.vel.set(0,0,0);
      }
      tick(30);
      const leute=d.civilians.filter(c=>c.visual?.mimik?.reaktion&&!c.bahnsteig&&!c.geisel&&c.state==='walk'&&c.pos.y>=0&&!c.vorhaben&&!c.saAnker);
      const ort=d.aufenthalt().anker.filter(a=>a.art==='paar').sort((a,b)=>Math.hypot(a.x-25,a.z-25)-Math.hypot(b.x-25,b.z-25))[0];
      const paar=leute.slice(0,2);
      muss(paar.length===2&&ort,'Kein Gesprächsplatz');
      ort.belegt=paar;
      start(ort.x+5,d.groundYAt(ort.x+5,ort.z,2),ort.z);
      paar.forEach((c,i)=>{
        const pl=ort.plaetze[i];
        Object.assign(c,{sozialPartner:paar[1-i],gehZustand:'sozial',sozialT:1.75,saAnker:ort,saPlatz:i,saPhase:'paar',
          saArt:'reden',saT:2,sozialDauer:15,sozialArt:'reden',facing:pl.blick,handyLaeufer:true,neugier:1});
        c.pos.set(pl.x,d.groundYAt(pl.x,pl.z,2),pl.z);
      });
      const rollen=new Set();
      for(let i=0;i<298;i++){
        tick();
        if(i<45)continue;
        muss(paar.every(c=>!c.handy?.visible&&!c.filmt),'Handy im Gespräch');
        const sprecher=paar.map(c=>c.ruhePose==='froh');
        if(sprecher[0]!==sprecher[1]){
          const j=sprecher[0]?0:1;
          if(paar[j].visual.mimik.reaktion.x>paar[1-j].visual.mimik.reaktion.x+.1)rollen.add(j);
        }
      }
      muss(rollen.size===2,'Gesicht und Sprecher wechseln nicht gemeinsam');
      for(const l of [d.cars,d.civilians])l.length=0;

      // Sichtbare Dachkante und leicht versetzter Drehpunkt sind getrennt.
      const ende=(m,oben)=>{
        const {position,uv}=m.geometry.attributes;
        let n=1;
        while(n<uv.count&&uv.getX(n)<1)n++;
        muss(n<uv.count,'Seilring fehlt');
        const i=oben?0:position.count-n-1,q=V();
        for(let j=0;j<n;j++)q.add(V().fromBufferAttribute(position,i+j));
        return m.localToWorld(q.divideScalar(n));
      };
      let maxFehler=0,uebergaben=0,anknuepfungen=0;
      const kurz=d.szene.getObjectByName('Netz · Griff');
      const messen=()=>{
        const s=p.swing;
        if(!s||s.t<.15)return;
        v.root.updateMatrixWorld(true);
        const oben=v.netzGriff(s.griff.oben,V());
        muss(d.faden.visible,'Hauptseil fehlt');
        maxFehler=Math.max(maxFehler,ende(d.faden,false).distanceTo(oben),ende(d.faden,true).distanceTo(s.sicht||s.anchor));
        muss(maxFehler<.002,'Sichtbares Seil versetzt');
        if(!s.griff.unten)return;
        const unten=v.netzGriff(s.griff.unten,V());
        const a=ende(kurz,false),b=ende(kurz,true),linie=new T.Line3(a,b);
        muss(kurz.visible&&b.distanceTo(oben)<.002&&oben.distanceTo(unten)>.075,'Fehler bei der Übergabe');
        // Der Faden ragt durch die untere Hand noch knapp fünf Zentimeter hinaus.
        muss(linie.closestPointToPoint(unten,true,V()).distanceTo(unten)<.002,'Untere Hand verfehlt das Seil');
        uebergaben++;
      };
      const auto=[];
      for(const pause of [7,17,28,40,53]){
        start(25,15,-68,true);p.vel.set(0,-3,19);d.mausRechts(true);d.taste('KeyW',true);
        const vorher=uebergaben;
        let erste;
        for(let i=0;i<67;i++){tick();muss(p.state==='swing','Kein Schwung');erste??=p.swing.hand;messen();}
        const letzte=p.swing.hand;
        muss(erste!==letzte&&uebergaben-vorher>=4,'Kein Handwechsel');
        los();tick();auto.push(p.luftDreh?.art);tick(pause-1);
        d.mausRechts(true);d.taste('KeyW',true);tick();
        muss(p.state==='swing'&&p.swing.hand!==letzte&&!p.luftDreh,'Falsche Fanghand nach '+pause);
        if(pause===28||pause===40)muss(v.flugBild.art==='ausdrehen','Salto wurde abgebrochen');
        anknuepfungen++;
        for(let i=1;i<46;i++){
          tick();
          if(p.state==='air'){
            muss(p.kettenPause>0&&p.vel.y>0,'Unbeabsichtigter Seilverlust');
            let nachlauf=0;
            while(p.state==='air'&&nachlauf++<12)tick();
            muss(p.state==='swing','Automatik greift nicht wieder zu');
            break;
          }
          muss(p.state==='swing'&&!p.onGround,'Fassade oder Boden berührt');
          messen();
        }
      }
      muss(auto.every((a,i)=>a&&a!==auto[i-1])&&new Set(auto).size===4,'Salto wiederholt sich');
      const h=d.colliders.filter(c=>c.h>=40&&!c.klein&&!c.keinKlettern&&c.x1-c.x0>=12&&c.z1-c.z0>=12).sort((a,b)=>b.h-a.h)[0];
      const x=(h.x0+h.x1)/2,z=h.z0-.48;
      start(x,d.groundYAt(x,z,2),z);tick(7);d.taste('KeyW',true);d.taste('KeyZ',true);tick(100);
      muss(p.state==='climb','Wand nicht erreicht');const seit=p.pos.x;
      d.taste('KeyW',false);d.taste('KeyD',true);tick(48);
      muss(p.state==='climb'&&Math.abs(p.pos.x-seit)>1,'Kein Queren');
      const helden=[];
      H.offen=H.fertig=()=>true;
      for(const id of ['sehne','basalt','kobalt','orkan']){
        start(25,0,-68);tick(45);await H.waehle(id);tick(22);
        muss(H.jetzt===id,'Kein Wechsel zu '+id);
        const flug=['kobalt','orkan'].includes(id);
        start(25,flug?82:21,-68,true);
        p.vel.set(0,-2,flug?16:2);
        if(flug){d.taste('KeyW',true);d.mausRechts(true);}
        let aktiv=0;
        for(let i=0;i<172;i++){
          if(flug&&i===40)d.taste('KeyD',true);
          tick();
          const figur=d.heroVisual;
          muss(figur.root.visible,id+' fehlt');
          for(const n of ['hips','head','lefthand','righthand','leftfoot','rightfoot']){
            const q=figur.knochen[n].getWorldPosition(V());
            muss(q.distanceTo(p.pos)<4.5,'Ungültige Pose '+id+' '+n);
          }
          if(flug?p.flug:p.aufprall)aktiv++;
          if(aktiv===(flug?33:9))break;
        }
        muss(aktiv===(flug?33:9),'Bewegung fehlt bei '+id);
        helden.push(id);
      }
      return {sprecher:rollen.size,uebergaben,anknuepfungen,maxFehler,auto,helden};
    });
    assert.deepEqual(fehler,[]);
    console.log(ergebnis);
  }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
