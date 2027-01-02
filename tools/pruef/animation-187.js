'use strict';
// Feste Karte, feste Zeitschritte, echte Eingaben und das geladene Spielmodell.
// Von der Projektwurzel aus mit node tools/pruef/animation-187.js starten.
const {starte}=require('./basis');
const assert=require('node:assert/strict');

(async()=>{
  const {page,b}=await starte(548,344,4711,{frierSofort:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  try {
    const daten=await page.evaluate(()=>{
      const d=window.__dbg,p=d.player,v=d.heroVisual;
      d.frier(true);
      document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();
      d.setzeRegen(0);
      d.evAlleBeenden();
      d.setzeMissionCd(1e8);
      d.mega.blockiere(true);
      for(const l of [d.enemies,d.cars,d.civilians])l.length=0;
      const ort=k=>v.knochen[k].getWorldPosition(new THREE.Vector3()).sub(p.pos);
      const w='KeyW';
      const tasten=(...codes)=>{
        d.taste(w,codes.includes(w));
        d.mausRechts(codes.includes('netz'));
      };
      const tick=(n=1)=>d.schritt(1/60,n);
      function start(x,z,h,vy=0,vz=0,winkel=0,boden=false){
        tasten();
        d.setzePos(x,h,z);
        Object.assign(p,{state:boden?'ground':'air',onGround:boden,facing:winkel,attack:null,
          swing:null,wallInfo:null,zip:null,wall:null,kante:null,wandlauf:false,wandSchwung:0,
          wandSperre:0,jumps:0,landT:0,gleiten:false,wandSteuerung:null,eckBogen:null,eckT:0,
          luftSalto:0,saltoCd:0,warSchwung:0,rollT:0,hartLandung:0,fangPause:0,swingLock:false,
          kettenPause:0,kettenNr:0,wandTrag:null,netzAbprall:null,haltenT:0,
          luftDreh:null,aufprall:null,gleitAus:0,dreiPunktT:0,aktivGesprungen:false,hockeT:0});
        p.vel.set(0,vy,vz);
        d.kamStart(Math.PI+winkel,.12);
      }
      const pruefe=(ok,info)=>{if(!ok)throw Error(info+' ('+p.state+')');};
      // Beide Seilenden am tatsächlichen Zylindergitter nachmessen.
      // Der geflochtene Rand ist ungleichmäßig. Über den Ring mitteln.
      const ende=(mesh,anker)=>{
        // clone() verwirft die ursprünglichen CylinderGeometry-Parameter.
        const {position:ps,uv}=mesh.geometry.attributes,mitte=new THREE.Vector3();
        let radialSegments=1;
        while(radialSegments<uv.count && uv.getX(radialSegments)<1) radialSegments++;
        pruefe(radialSegments<uv.count,'Kein geschlossener Fadenring');
        const i=anker?0:ps.count-radialSegments-1;
        for(let j=0;j<radialSegments;j++)
          mitte.add(new THREE.Vector3().fromBufferAttribute(ps,i+j));
        return mesh.localToWorld(mitte.divideScalar(radialSegments));
      };
      const faden=d.faden,griff=d.szene.getObjectByName('Netz · Griff');
      const hand=h=>v.netzGriff(h,new THREE.Vector3());
      const koerper=()=>['hips','head','lefthand','righthand','leftfoot','rightfoot'].map(ort);
      let maxAbstand=0,maxSchritt=0,doppelt=0;
      function messen(){
        const s=p.swing;
        pruefe(faden.visible && s?.griff,'Faden fehlt');
        if(s.t<.15)return;
        v.root.updateMatrixWorld(true);
        const oben=hand(s.hand);
        maxAbstand=Math.max(maxAbstand,ende(faden,false).distanceTo(oben));
        pruefe(maxAbstand<.002,'Netz verfehlt die Hand um '+maxAbstand+' m');
        // Bei Kurven liegt der Pendeldrehpunkt vor der wirklichen Fassade.
        const fassade=s.sicht||s.anchor;
        pruefe(ende(faden,true).distanceTo(fassade)<.002,'Netz verfehlt das Gebäude');
        if(s.griff.unten){
          pruefe(griff.visible && s.hand!==s.griff.unten,'Fehlende Übergabe');
          pruefe(ende(griff,true).distanceTo(oben)<.002,'Unterbrechung am Griff');
          const unten=hand(s.griff.unten);
          pruefe(ende(griff,false).distanceTo(unten)<.002,'Zweite Hand greift ins Leere');
          pruefe(oben.distanceTo(unten)>.075,'Fäuste überlagern sich');
          doppelt++;
        }
      }
      const tricks=[];
      for(const pause of [7,17,28,40,53]){
        start(25,-68,15,-3,19);
        tasten('netz',w);
        let anfang;
        const vorher=doppelt;
        for(let i=0;i<67;i++){
          tick();
          anfang??=p.swing.hand;
          messen();
        }
        const zuletzt=p.swing.hand;
        pruefe(anfang!==zuletzt && doppelt-vorher>=4,'Kein fließender Handwechsel');
        tasten();tick();
        const art=p.luftDreh?.art;
        tricks.push(art);tick(pause-1);
        let alt=koerper(), pauseAuto=0;
        tasten('netz',w);
        for(let i=1;i<=46 || p.state==='air';i++){
          tick();
          // Bei gehaltenem Netz löst die Automatik absichtlich vor dem
          // nächsten Seil. Nur diese kurze aufsteigende Flugphase zulassen.
          if(p.state==='air'){
            pruefe(i>1 && ++pauseAuto<=12 && p.kettenPause>0 && p.vel.y>0 &&
              !p.onGround && !p.netzAbprall,'Ungeplanter Seilverlust');
            alt=koerper();
            continue;
          }
          pruefe(p.state==='swing' && !p.onGround,'Kette unterbrochen nach '+pause+' Bildern');
          if(i===1){
            pruefe(!p.luftDreh && p.swing.hand!==zuletzt,'Falsche Fanghand');
            if(pause===28 || pause===40)pruefe(v.flugBild.art==='ausdrehen','Drehung abgebrochen');
          }
          messen();
          const neu=koerper();
          maxSchritt=Math.max(maxSchritt,...neu.map((b,j)=>b.distanceTo(alt[j])));
          pruefe(maxSchritt<.32,'Glied springt beim Weitergreifen um '+maxSchritt+' m');
          alt=neu;
        }
        pruefe(p.swing && v.flugBild.art==='swing','Überblendung endet nicht');
      }
      // Bei W + Netz an einer Fassade kam für ein Bild die Kletterpose,
      // oder erneuter Kontakt gab pro Bild einen zusätzlichen Startschub.
      start(25,-96,22,-3,19);
      tasten(w,'netz');tick(67);tasten();tick(11);tasten(w,'netz');
      for(let i=0;i<46;i++){
        tick();
        pruefe(p.state==='swing' && !p.onGround && p.vel.y<22,'Ruck auf der Straßengeraden');
        messen();
      }
      // Die Route von 1.8.7 ist heute eine freie Straße. Zusätzlich frontal
      // auf ein echtes hohes Haus schwingen und die Netztaste durchhalten.
      const haus=d.colliders.filter(c=>c.h>=40&&!c.klein&&!c.keinKlettern&&
        c.x1-c.x0>=12&&c.z1-c.z0>=12).sort((a,b)=>b.h-a.h)[0];
      start((haus.x0+haus.x1)/2,haus.z0-3,16,-2,17);
      tasten(w,'netz');
      let lauf=0,gestartet=false,ab=false,weiter=false;
      for(let i=0;i<68;i++){
        tick();
        if(i===0)gestartet=p.state==='swing';
        pruefe(!p.onGround && p.vel.y<22,'Ruck an der Fassade');
        if(p.state==='climb'){
          pruefe(p.wandTrag&&p.wandlauf&&!ab,'Unerwarteter Klettergriff');
          lauf++;
        }
        if(lauf&&p.netzAbprall&&p.state==='air')ab=true;
        if(ab&&p.state==='swing'){weiter=true;messen();}
      }
      pruefe(gestartet&&lauf>=28&&lauf<=39&&ab&&weiter&&p.state==='swing',
        'Kein durchgehender Wandlauf mit Anschluss an den nächsten Schwung');
      return {tricks,lauf,doppelt,maxAbstand,maxSchritt};
    });
    assert.deepEqual(errors,[]);
    assert.deepEqual(daten.tricks,['vorwaerts','rueckwaerts','seitlich','schraube','vorwaerts']);
    console.log('Netzschwung, Fanghand und Anschluss geprüft',daten);
  }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
