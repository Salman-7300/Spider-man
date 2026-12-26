'use strict';
// node tools/pruef/stadt-114.js [optionales Bildverzeichnis]
// Drei komplette Wege im Browser, einschließlich des Spielfelds und der Modelle.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {starte}=require('./basis');
(async()=>{
  const bilder=process.argv[2];
  if(bilder)fs.mkdirSync(bilder,{recursive:true});
  const {b,page}=await starte(960,540,4711,{frierSofort:true});
  const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  page.on('console',m=>{if(m.type()==='error')fehler.push(m.text().slice(-500));});
  try {
    async function bild(name){
      if(!bilder)return;
      const bild=await page.evaluate(()=>__dbg.bildDaten(.95).split(',')[1]);
      fs.writeFileSync(path.join(bilder,name+'.jpg'),Buffer.from(bild,'base64'));
      if(name==='fahrt')await page.screenshot({path:path.join(bilder,'hud.jpg'),quality:95});
    }
    const bau=await page.evaluate(()=>{
      const d=__dbg,p=d.player;
      d.frier(true);document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();
      d.evAlleBeenden();d.mega.blockiere(true);d.setzeRegen(0);
      d.setzeMissionCd(1e8);d.setzeTempo('maxEnemies',0);
      window.__setzeZeit(.55);
      const rc=new THREE.Raycaster(),V=THREE.Vector3;
      const max={};
      const orte=d.hausStellen;
      for(const haus of d.kitKopien()){
        const {x,z}=haus.position;
        const ort=orte.find(e=>e.x===x && e.z===z);
        const a=Math.round(Math.sin(ort.ry)),b=Math.round(Math.cos(ort.ry));
        const c=d.colliderNah(x,z).find(k=>k.bau?.kit && k.bau.ox===x && k.bau.oz===z).bau;
        haus.updateMatrixWorld(true);
        const seite=a>0?c.x1:a<0?c.x0:b>0?c.z1:c.z0;
        const mitte=a?(c.z0+c.z1)/2:(c.x0+c.x1)/2;
        const breite=a?c.z1-c.z0:c.x1-c.x0;
        const wert=max[c.typ]??={anzahl:0,abstand:0,treffer:0};
        wert.anzahl++;
        // Oberhalb des Eingangs 19 Proben von der Kletterebene zur sichtbaren Front.
        for(let i=-9;i<=9;i++){
          const u=mitte+i*breite/20;
          rc.set(new V(a?seite+a*1.5:u,6.45,b?seite+b*1.5:u),new V(-a,0,-b));
          const hit=rc.intersectObject(haus,true)[0];
          if(!hit)continue;
          wert.abstand=Math.max(wert.abstand,Math.abs(hit.distance-1.5));wert.treffer++;
        }
      }
      return max;
    });
    console.log('Fassaden',bau);
    assert.equal(Object.keys(bau).length,3);
    for(const m of Object.values(bau)){
      assert.ok(m.treffer>=16*m.anzahl && m.abstand<.26);
    }
    const einstieg=await page.evaluate(()=>{
      const d=__dbg,p=d.player,t=d.zuegeRoh()[0];
      d.setzePos(t.x,-9,t.z);p.vel.set(0,0,0);
      Object.assign(p,{state:'ground',onGround:true,dead:false,facing:Math.PI*.5});
      d.kamStart(-Math.PI*.5,.1);
      d.schritt(1/60,50);
      return [p.zug===t,t.haelt,t.tuer,p.pos.y,document.getElementById('fahrplan').innerText];
    });
    console.log('Einstieg',einstieg);
    assert.ok(einstieg[0]&&einstieg[1]&&einstieg[2]>.85&&einstieg[4].includes('West End'));
    const fahrt=await page.evaluate(()=>{
      const d=__dbg,p=d.player,t=d.zuegeRoh()[0],start=p.pos.x-t.x;
      let ab=0,maxSchritt=0;
      for(let i=0;i<378;i++){
        d.schritt(1/60);
        ab=Math.max(ab,Math.abs(p.pos.x-t.x-start));
        maxSchritt=Math.max(maxSchritt,Math.abs(t.weg));
      }
      return {ab,maxSchritt,x:t.x,anzeige:document.getElementById('fahrplan').innerText};
    });
    console.log('Fahrt',fahrt);await bild('fahrt');
    assert.ok(fahrt.ab<.02 && fahrt.maxSchritt<=19/60+1e-6 && fahrt.anzeige.includes('Riverside'));
    const halt=await page.evaluate(()=>{
      const d=__dbg,p=d.player,t=d.zuegeRoh()[0];
      d.schritt(1/60,280);
      const ort=[t.x,p.pos.x,t.tuer,document.getElementById('fahrplan').innerText];
      d.setzePos(-50,-9,20);d.schritt(1/60,5);
      return [...ort,!p.zug,document.getElementById('fahrplan').hidden];
    });
    console.log('Ausstieg',halt);
    assert.ok(halt[0]===-50 && Math.abs(halt[1]+50)<.02 && halt[2]>.85 && halt[3].includes('Abfahrt') && halt[4] && halt[5]);
    const probe=await page.evaluate(()=>{
      const d=__dbg,p=d.player;
      for(const e of d.enemies){e.dead=true;e.deadT=.01;e.liegt=true;}
      d.setzePos(25,d.groundYAt(25,21,2),21);d.kamStart(Math.PI,.15);
      Object.assign(p,{dead:false,onGround:true,state:'ground',hp:100,facing:0,iFrames:0});
      d.schritt(1/60,40);
      const trupp=d.spawnGang(25,25,5,'ambient');
      const aufstellung=trupp.enemies.map((e,i)=>{
        const x=22+1.5*i,z=24+Math.abs(i-2)*.7;
        e.pos.set(x,d.groundYAt(x,z,2),z);
        Object.assign(e,{target:'player',state:'chase',mut:1,facing:Math.PI});
        return [e.typ.art,e.hpMax,e.visual.root.userData.cityRole,!!e.visual.kopfSchutz];
      });
      const angriffe=new Set();let gleichzeitig=0,erster=0;
      for(let i=0;i<270;i++){
        d.schritt(1/60);
        let n=0;
        for(const e of trupp.enemies){
          if(e.warnT>0||e.attack){
            angriffe.add(e.typ.art);
            if(e.typ.art!=='werfer')n++;
          }
        }
        gleichzeitig=Math.max(n,gleichzeitig);
        if(!erster && p.hp<100)erster=i;
      }
      return {aufstellung,angriffe:[...angriffe],gleichzeitig,erster,hp:p.hp};
    });
    console.log('Trupp',probe);await bild('kampf');
    assert.equal(new Set(probe.aufstellung.map(e=>e[0])).size,5);
    assert.ok(probe.aufstellung.every(([typ,hp,rolle,kopf])=>hp>=40 && (rolle===typ||typ==='boss')&&kopf));
    assert.ok(probe.gleichzeitig<=2 && probe.angriffe.length>=2 && probe.erster>0);
    assert.deepEqual(fehler,[]);
    console.log('Stadt 1.14 OK');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
