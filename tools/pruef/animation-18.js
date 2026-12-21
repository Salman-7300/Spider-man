'use strict';
// Messung nach der gesamten Spielsimulation einschließlich Kollisionskorrektur.
// Die Lastphasen zählen nur dann als stabil, wenn die Figur ihr Ziel
// wirklich erreicht und Handgelenk und Knöchel bis zum Lösen dort bleiben.
const {starte}=require('./basis');
const assert=require('node:assert/strict');

(async()=>{
  const {b,page}=await starte(600,340,4711,{frierSofort:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  try {
    const ergebnis=await page.evaluate(()=>{
      const d=window.__dbg,p=d.player,v=d.heroVisual;
      d.frier(true);
      document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();
      d.setzeRegen(0);
      d.evAlleBeenden();
      d.mega.blockiere(true);
      d.enemies.length=0;
      const tasten=(...codes)=>{
        for(const k of ['KeyW','KeyS','KeyA','KeyD','KeyZ','ShiftLeft']) d.taste(k,codes.includes(k));
      };
      const haus=d.colliders.filter(c=>c.h>=40 && !c.klein && !c.keinKlettern &&
        c.x1-c.x0>=12 && c.z1-c.z0>=12).sort((a,b)=>b.h-a.h)[0];
      const x=(haus.x0+haus.x1)/2,z=haus.z0-.48;
      d.setzePos(x,d.groundYAt(x,z,2),z);
      Object.assign(p,{state:'ground',onGround:true,facing:0,attack:null,swing:null,wallInfo:null,
        zip:null,wall:null,kante:null,wandlauf:false,wandSchwung:0,wandSperre:0,jumps:0,landT:0,gleiten:false});
      p.vel.set(0,0,0);
      d.kamStart(Math.PI,.12);
      tasten('KeyW','KeyZ');
      d.schritt(1/60,180);
      const pos=k=>v.knochen[k].getWorldPosition(new THREE.Vector3());
      const messung=[];
      for(const hz of [30,60,120]){
        const test=(name,dauer,...keys)=>{
          const werte={hz,name,hand:0,foot:0,fehler:0,drift:0};
          const punkte=new Map();
          tasten('KeyZ',...keys);
          for(let i=0;i<Math.round(dauer*hz);i++){
            d.schritt(1/hz,1);
            if(p.state!=='climb'||p.wandlauf)throw Error('Unerwarteter Wandwechsel bei '+name);
            for(const s of ['left','right'])for(const art of ['hand','foot']){
              const k=s+art, ziel=v.kletterAnker(k);
              if(!ziel){punkte.delete(k);continue;}
              const ort=pos(k);
              werte.fehler=Math.max(werte.fehler,ort.distanceTo(ziel));
              if(!punkte.has(k))punkte.set(k,[]);
              const reihe=punkte.get(k);
              for(const vorher of reihe)werte.drift=Math.max(werte.drift,ort.distanceTo(vorher));
              reihe.push(ort);
              if(reihe.length===Math.ceil(.11*hz))werte[art]++;
            }
          }
          messung.push(werte);
        };
        test('Hoch',1.45,'KeyW');
        test('Rechts',1.45,'KeyD');
        test('Links',1.45,'KeyA');
        test('Stopp',.83);
        test('Diagonal',.95,'KeyW','KeyD');
        test('Zurück',.95,'KeyW','KeyA');
        test('Abstieg',1.56,'KeyS');
        test('Halt',.83);
      }
      tasten();
      d.zeichne();
      return messung;
    });
    console.table(ergebnis.map(r=>({...r,fehler:+r.fehler.toFixed(5),drift:+r.drift.toFixed(5)})));
    for(const m of ergebnis){
      const hinweis=m.name+' bei '+m.hz+' Hz';
      assert.ok(m.hand>=2 && m.foot>=2,'zu wenige längere Kontakte '+hinweis);
      assert.ok(m.fehler<=.02 && m.drift<=.02,'mehr als 2 cm Abweichung '+hinweis);
    }
    assert.deepEqual(errors,[]);
    console.log('City Swing 1.8 – Griffe und Schritte nach der Kollisionskorrektur bestanden.');
  }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
