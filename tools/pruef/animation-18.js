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
      const voraus=()=>pos('head').sub(pos('hips')).dot(p.vel.clone().normalize());
      const messung=[];
      for(const hz of [30,60,120]){
        const test=(name,dauer,...keys)=>{
          const werte={hz,name,hand:0,foot:0,fehler:0,drift:0};
          const punkte=new Map();
          // Ohne Taste bleibt der Vierpunktgriff. Y allein richtet den
          // Körper auf und wird nach den Kontaktmessungen geprüft.
          tasten(...(keys.length ? ['KeyZ',...keys] : []));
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
      const pruefeStand=()=>{
        if(p.state!=='climb'||p.wandBoden!=='stand'||p.vel.length()>.01)
          throw Error('Kein fester Stand mit Y');
        const {nx,nz,fl,allgemein}=p.griffFlaeche;
        const normal=new THREE.Vector3(nx,0,nz);
        const tiefe=k=>pos(k).dot(normal)-(allgemein ? fl : fl*(nx||nz));
        if(tiefe('head')<1.38)throw Error('Kopf bleibt an der Wand');
        for(const s of ['left','right']){
          if(v.kletterAnker(s+'hand')||tiefe(s+'hand')<.65)throw Error('Hand greift im Stand');
          if(Math.abs(tiefe(s+'foot')-.104)>.018)throw Error('Sohle im Stand');
        }
      };
      for(const hz of [30,60,120]){
        const halte=(zeit,...t)=>{tasten(...t);d.schritt(1/hz,Math.round(hz*zeit));};
        halte(.72,'KeyZ');
        pruefeStand();
        halte(.64,'KeyZ','KeyW','ShiftLeft');
        if(p.wandBoden!=='lauf'||p.vel.y<9)throw Error('Sprint aus dem Stand mit Y bei '+hz+' Hz');
        halte(.62,'KeyZ','ShiftLeft');
        pruefeStand();
        halte(.60,'KeyZ','KeyD');
        if(p.wandBoden||p.wandlauf||p.vel.x> -2)throw Error('Seitlicher Klettergriff');
        if(voraus()<.41 || Math.abs(pos('head').y-pos('hips').y)>.14)throw Error('Kletterrichtung D');
        halte(.05,'KeyZ');
        if(p.wandBoden)throw Error('Ungewollter Stand beim Richtungswechsel');
        halte(.60,'KeyZ','KeyA');
        if(p.wandBoden||p.wandlauf||p.vel.x<2)throw Error('Rückweg im Klettergriff');
        if(voraus()<.41 || Math.abs(pos('head').y-pos('hips').y)>.14)throw Error('Kletterrichtung A');
      }
      tasten('KeyZ');
      d.schritt(1/60,48);
      pruefeStand();
      tasten('KeyD','ShiftLeft');
      d.schritt(1/60,29);
      if(p.wandBoden!=='lauf'||p.vel.x> -8)throw Error('Seitlicher Sprint ohne Y');
      if(voraus()<.34)throw Error('Körper zeigt beim Sprint nicht nach rechts');
      tasten('KeyA','ShiftLeft');
      for(let i=0;i<32;i++){
        d.schritt(1/60,1);
        if(p.wandBoden!=='lauf')throw Error('Griffwechsel mitten in der Sprintwende');
      }
      if(p.vel.x<8 || voraus()<.34)throw Error('Wende beim seitlichen Sprint');
      tasten('KeyZ');
      d.schritt(1/60,42);
      pruefeStand();
      const absprung=p.pos.clone();
      d.tippeSprung();
      for(let i=0;i<17;i++){
        d.schritt(1/60,1);
        if(p.state!=='air'||p.wandBoden)throw Error('Absprung mit gehaltenem Y abgebrochen');
      }
      if(p.pos.distanceTo(absprung)<1.9)throw Error('Absprung erreicht keine Höhe oder Weite');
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
    console.log('City Swing 1.8.5 – Klettergriff, Wandstand, Sprint, Richtungswechsel und Absprung bestanden.');
  }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
