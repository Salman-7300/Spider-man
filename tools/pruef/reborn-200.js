'use strict';
// Prüft im Spiel die Detailstufen und alle fünf Richtungsfolgen.
// Voraussetzung wie in basis.js. Die Freischaltung gilt nur in diesem isolierten Browser.
const {starte}=require('./basis');
const assert=require('node:assert/strict');
(async()=>{
 const {page,b}=await starte(480,270,4711,{frierSofort:true});
 const fehler=[];
 const ziel=process.argv[2];
 if(ziel){
   const fs=require('node:fs'),path=require('node:path');
   fs.mkdirSync(ziel,{recursive:true});
   await page.exposeFunction('bild200',(n,data)=>fs.writeFileSync(path.join(ziel,n+'.jpg'),Buffer.from(data.split(',')[1],'base64')));
 }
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
const daten=await page.evaluate(async()=>{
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

      const H=d.helden(),out=[];
      H.offen=H.fertig=()=>true;
      d.setSchatten(false);
      for(const id of ['haupt','sehne','basalt','kobalt','orkan']){
        if(H.jetzt!==id)await H.waehle(id);
        await v.form193;tick(50);
        p.pulsReihen={[id]:0};
        const e=paar();tick(9);
        d.tryAttack('punch');tick(24);
        const hp=e.hp,reihe=[];
        for(let i=0;i<5;i++){
          if(!i)d.taste('KeyD',true);
          d.tryAttack('punch');tick(2);
          d.taste('KeyD',false);
          const a=p.attack;
          if(!a)break;
          const ziel=p.ziel===e;
          const vorher=e.hp;let treffer=false,gespeichert=false;
          for(let n=0;n<53;n++){
            tick();
            if(e.reiz196&&e.hp<vorher)treffer=true;
            if(window.bild200&&!gespeichert&&a.hitDone){
              gespeichert=true;
              const m=p.pos.clone().lerp(e.pos,.5);
              d.aufnahme(m.x+3.12,m.y+1.23,m.z+.22,m.x,m.y+.96,m.z);
              await window.bild200(id+i,d.renderer.domElement.toDataURL('image/jpeg',.965));
            }
            if(a.hitDone&&p.attackCd<=0)break;
          }
          reihe.push([a.art,a.wechsel196,ziel,+e.hp.toFixed(1),a.finisher,treffer,a.stufe,+p.pos.distanceTo(e.pos).toFixed(2)]);
          if(a.finisher)break;
        }
        out.push([id,hp,reihe]);
        for(const m of d.enemies){m.dead=m.liegt=true;m.deadT=.01}
        tick(60);
      }
      return out;
 });
 console.log(JSON.stringify(daten));
 assert.deepEqual(fehler,[]);
 for(const [id,hp,reihe] of daten){
   assert.ok(hp<600 && reihe[0]?.[1] && reihe[0][2] && reihe[0][3]<hp,id+' Seitenfolge');
   assert.ok(reihe.every((a,n)=>a[1]===-1&&a[2]&&a[5]&&a[6]===n+1),id+' Anschluss');
   assert.equal(reihe.length,id==='haupt'?5:4);
   assert.ok(reihe.at(-1)[4],id+' Abschluss');
 }
}finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)});
