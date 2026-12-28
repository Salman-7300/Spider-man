'use strict';
// Überprüft direkt im Spiel die Distanzstufen und die zweite Kombo nach der Standardfolge.
// Voraussetzung wie in basis.js. Die Freischaltung gilt nur in diesem isolierten Browser.
const {starte}=require('./basis');
const assert=require('node:assert/strict');
(async()=>{
 const {page,b}=await starte(480,270,4711,{frierSofort:true});
 const fehler=[];
 page.on('pageerror',e=>fehler.push(e.message));
 page.on('console',m=>{if(m.type()==='error' && m.text().includes('WebGL'))fehler.push(m.text());});
 try{
 const probe=await page.evaluate(async()=>{
 const d=window.__dbg,v=d.heroVisual,p=d.player,c=d.camera,H=d.helden();
 d.frier(true);d.setSchatten(false);d.evAlleBeenden();d.mega.blockiere(true);
 d.setzeRegen(0);d.setzeMissionCd(1e8);H.offen=H.fertig=()=>true;
 d.setzePos(25,d.groundYAt(25,22.3,2),22.3);d.kamStart(Math.PI,.12);
 if(!v.detail193)throw Error('Keine Zusatzgeometrie geladen');
 const q=[];
 for(let id of ['orkan','kobalt','sehne','basalt','haupt','orkan','haupt']){
   await H.waehle(id);await v.form193;d.schritt(1/60,6);
   const aktiv=[];
   v.root.traverseVisible(o=>{if(o.name.startsWith('Detail193'))aktiv.push(o.name)});
   if(aktiv.length!==1||aktiv[0]!=='Detail193_'+id) throw Error(id+' zeigt '+aktiv);
   const l=v.detail193;
   if(!l.nah || !l.fern)throw Error('fehlende Stufe '+id);
   if(id==='orkan'){
    c.position.copy(v.root.position);c.position.z+=6;c.position.y+=1.46;
    c.lookAt(v.root.position.x,v.root.position.y+1.24,v.root.position.z);
    c.updateMatrixWorld();d.zeichne();
    if(l.mesh.geometry!==l.fern)throw Error('Fernsatz nicht aktiv');
    c.position.z-=3.9;c.updateMatrixWorld();d.zeichne();
    if(l.mesh.geometry!==l.nah)throw Error('Nahsatz nicht aktiv');
   }
   q.push([id,l.fern.index.count/3,l.nah.index.count/3]);
 }
 return q;
});
console.log('Wechsel',JSON.stringify(probe));
const daten=await page.evaluate(()=>{
      const d=window.__dbg,p=d.player, v=d.heroVisual, V=THREE.Vector3;
      d.frier(true);d.setzeRegen(0);d.evAlleBeenden();d.mega.blockiere(true);
      d.setzeMissionCd(1e8);d.setzeTempo('maxEnemies',14);
      const tick=(n=1)=>d.schritt(1/60,n);
      const muss=(ok,t)=>{if(!ok)throw Error(t);};
      const ort=(figur,k)=>figur.knochen[k].getWorldPosition(new V());
      for(const liste of [d.enemies,d.cars,d.civilians]){
        for(const e of liste)if(e.visual?.root)e.visual.root.visible=false;
        liste.length=0;
      }
      function paar(werte={}){
        for(const e of d.enemies){e.liegt=true;e.dead=true;e.deadT=.01;}
        tick(20);
        d.setzePos(25,d.groundYAt(25,22.3,2),22.3);d.kamStart(Math.PI,.12);
        p.vel.set(0,0,0);
        Object.assign(p,{state:'ground',onGround:true,facing:0,attack:null,attackCd:0,rollT:0,dodgeT:0,
          combo:0,comboTimer:0,stufe:0,konterT:0,konterZiel:null,attackBuffer:null,ziel:null,anlaufT:0,
          hitT:0,landT:0,hartLandung:0,aufprall:null,gleiten:false,dead:false});
        tick(28);
        const g=d.spawnGang(25,24.26,1,'event').enemies[0];
        g.pos.set(25,d.groundYAt(25,24.26,2),24.26);
        Object.assign(g,{typ:d.mega.ganoven().find(o=>o.art==='schlaeger'),hp:600,hpMax:600,state:'chase',
          target:'player',anfuehrer:false,elite:false,antwortBis:1e9,blockT:0,
          blockCd:99,paradeCd:99,ausweichCd:99,attackCd:99,...werte});
        return g;
      }
      p.pulsReihen={haupt:0};let e=paar();tick(9);
      const treffer=[];
      for(let i=0;i<42;i++){
        if([3,15,29].includes(i))d.tryAttack('punch');
        const hp=e.hp;tick(2);
        if(e.hp>=hp)continue;
        const a=p.attack, fuss=a.type==='kick';
        const ziel=ort(e.visual,'spine2');
        const weg=Math.min(...(fuss?['leftfoot','rightfoot']:['lefthand','righthand']).map(k=>ort(v,k).distanceTo(ziel)));
        muss(Number.isFinite(weg)&&weg<(fuss?.78:.55),a.art+' verfehlt das Ziel um '+weg);
        treffer.push([a.art,p.combo,+weg.toFixed(3)]);
      }
      muss(treffer.length===3&&treffer.every((t,i)=>t[1]===i+1),'Kombo '+JSON.stringify(treffer));
      muss(new Set(treffer.map(t=>t[0])).size>=2,'Keine Variation');
      e=paar({warnMax:.9,warnT:.29,warnKeinKonter:false});
      tick(); d.dodge(); d.tryAttack('punch');tick();
      muss(p.konterZiel===e && p.iFrames>.55,'Ausweichen');
      let konter=false;
      for(let i=0;i<120&&e.hp===600;i++){
        tick(); if(p.attack?.ausKonter)konter=true;
      }
      muss(konter&&e.hp<600&&p.konterT<=0&&p.combo===1,'Konter');
      e=paar();tick(8);
      muss(d.finisher().start(e,'salto'),'Einstieg');
      let naechster=0,kontakte=0;
      for(let i=0;i<182;i++){
        const hp=e.hp;tick();
        if(e.hp<hp)kontakte++;
        if(d.finisher().an){
          const q=d.camera.position;
          muss(Number.isFinite(q.x+q.y+q.z+d.camera.fov),'Kamera');
          naechster=i;
        }
      }
      muss(naechster>35 && !d.finisher().an && e.hp<=0 && kontakte===1 && v.root.visible,'Abschluss');
      return {treffer,konter,kontakte,naechster};
    });

   assert.deepEqual(fehler,[]);
   console.log(daten);
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
