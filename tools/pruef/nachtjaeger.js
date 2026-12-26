'use strict';
// node tools/pruef/nachtjaeger.js [kontakte.csv]
// Renderpfad des echten Spiels, vier Treffer, harter Fall und drei Zeitschritte.
const {starte} = require('./basis');
const fs = require('node:fs');
const assert = require('node:assert/strict');

(async()=>{
  const {b,page} = await starte(548,344,4711,{frierSofort:true});
  const fehler = [];
  page.on('pageerror',e=>fehler.push(e.message));
  page.on('console',m=>{ if(m.type()==='error' && /shader|WebGL/i.test(m.text())) fehler.push(m.text()); });
  try {
    const ergebnis=await page.evaluate(()=>{
      const d=window.__dbg,p=d.player,v=d.heroVisual;
      d.frier(true);
      document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();
      d.evAlleBeenden(); d.mega.blockiere(true);
      for(const a of [d.enemies,d.cars,d.civilians])a.length=0;
      if(d.stufe<3)d.addScore(60000);
      d.setzeRegen(0);
      const pruefe=(ok,grund)=>{if(!ok)throw Error(grund);};
      const t=(n=1)=>d.schritt(1/60,n);
      function bis(test) {
        for(let i=0;i<200 && !test();i++)t();
        pruefe(test(),'Zeitüberschreitung '+test);
      }
      function start(z,h=0){
        d.setzePos(25,h+d.groundYAt(25,z,2),z);
        d.kamStart(Math.PI,.12);
        p.vel.set(0,0,0);
        Object.assign(p,{state:h?'air':'ground',onGround:!h,facing:0,attack:null,
          attackCd:0,attackBuffer:null,rollT:0,dodgeT:0,combo:0,comboTimer:0,stufe:0,ziel:null,
          anlaufT:0,landT:0,hartLandung:0,aufprall:null,swing:null,wallInfo:null,zip:null,
          wandlauf:false,wandSchwung:0,wandSperre:0,jumps:0,gleiten:false,luftSalto:0,
          saltoCd:0,warSchwung:0,fangPause:0,swingLock:false,luftDreh:null});
      }
      function taste(code){
        for(const art of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(art,{code,bubbles:true}));
      }
      const sichtbar=name=>d.szene.children.filter(o=>o.name===name&&o.visible);
      const ausbruch=()=>sichtbar('Symbiont · Ausbruch').length;
      const risse=()=>sichtbar('Aufprall · Risse');
      const knochen=name=>v.knochen[name].getWorldPosition(new THREE.Vector3());
      const r={kontakte:[],schlaege:[],flug:[],wechsel:[]};
      start(22.3);t(35);
      pruefe(v.root.userData.anzugShader,'Hauptmodell oder Shader fehlt');
      window.__setzeZeit(.92); d.zeichne();
      p.symEnergie=1;taste('KeyT');t(14);d.zeichne();
      pruefe(p.symAn&&ausbruch()===1,'Kein Ausbruch');
      t(38);pruefe(!ausbruch()&&p.symAn,'Ausbruch klingt nicht ab');
      taste('KeyT');t(30);
      for(const art of ['dynamisch','reduziert','aus']){
        const feld=document.getElementById('setEffekte');
        feld.value=art;feld.dispatchEvent(new Event('change'));
        p.symEnergie=1;taste('KeyT');t(8);
        pruefe(p.symAn && ausbruch()===Number(art==='dynamisch'),'Effekte '+art);
        taste('KeyT');t(26);
        pruefe(!p.symAn&&!ausbruch()&&!p.symEnergie,'Abbruch '+art);
        r.wechsel.push(art);
      }
      const feld=document.getElementById('setEffekte');
      feld.value='dynamisch';feld.dispatchEvent(new Event('change'));
      window.__setzeZeit(.6);
      function gegner(z){
        const g=d.spawnGang(25,z,1,'event').enemies[0];
        g.pos.set(25,d.groundYAt(25,z,2),z);
        Object.assign(g,{typ:d.mega.ganoven().find(o=>o.art==='schlaeger'),hp:600,hpMax:600,
          state:'chase',target:'player',anfuehrer:false,blockT:0,blockCd:99,paradeCd:99,ausweichCd:99,attackCd:99});
        return g;
      }
      const g=gegner(24.3);
      t(6);
      let bild=0;
      for(let i=0;i<4;i++){
        bis(()=>p.attackCd<=0);
        d.tryAttack(i===3?'kick':'punch');
        const a=p.attack,hp=g.hp;
        pruefe(a&&a.tritt,'Fehlende Angriffspose '+i);
        const fix={};
        for(let j=0;j<90 && p.attack===a && a.t<.8;j++){
          t();bild++;
          if(a.t>.8||p.attack!==a)break;
          for(const s of ['left','right']){
            if(!a.tritt[s])continue;
            const punkt=knochen(s+'foot');
            if(!fix[s])fix[s]=punkt;
            // Die Referenz liegt am Knöchel, zehn Zentimeter über dem Straßenbelag.
            r.kontakte.push([bild/60,i+'-'+a.art+'-'+s,punkt.x,punkt.z,punkt.y-a.tritt[s].y]);
            pruefe(punkt.distanceTo(fix[s])<.025,'Standbein rutscht '+a.art+' '+s);
          }
        }
        pruefe(fix.left&&a.hitDone&&g.hp<hp,'Kein gestützter Treffer '+a.art);
        if(i===3)pruefe(a.finisher&&!fix.right,'Abschluss muss das rechte Bein lösen');
        r.schlaege.push(a.art);
      }
      g.dead=true;g.deadT=.01;g.liegt=true;t(54);
      start(25,54);p.vel.y=-22;
      bis(()=>p.onGround);
      pruefe(p.aufprall?.gross&&!risse().length,'Bruch vor dem Aufsetzen');
      bis(()=>risse().length>0);
      r.kontakt=p.aufprall.t;
      pruefe(Math.abs(r.kontakt-p.aufprall.kontakt)<.04,'Aufprall nicht synchron');
      const pos=risse()[0].position;
      bis(()=>p.aufprall.t>=p.aufprall.kontakt);
      const hand=knochen('righthand');
      r.versatz=Math.hypot(hand.x-pos.x,hand.z-pos.z);
      pruefe(r.versatz<.16,'Versatz Hand zur Bruchmitte '+r.versatz);
      d.zeichne();t(58);
      p.symEnergie=1;taste('KeyT');t(42);
      const ziel=gegner(26.65);t(4);taste('KeyF');
      pruefe(p.attack?.art==='stampfen','Symbiont ohne Stampfer');
      const vorher=p.pos.clone();
      bis(()=>p.attack?.t>.30);
      pruefe(ziel.hp===600&&risse().length===1,'Stampfer löst beim Ausholen aus');
      bis(()=>p.attack?.hitDone);
      const fuss=knochen('rightfoot'), spur=risse()[1]?.position;
      r.stampfer={zeit:p.attack.t,hoehe:knochen('righttoebase').y-p.pos.y,
        abstand:spur?Math.hypot(fuss.x-spur.x,fuss.z-spur.z):Infinity};
      pruefe(risse().length===2&&ziel.hp<600,'Zweiter Aufprall fehlt');
      pruefe(Math.abs(r.stampfer.hoehe)<.075&&r.stampfer.abstand<.12,'Fuß zu weit entfernt '+JSON.stringify(r.stampfer));
      t(15);
      pruefe(p.pos.distanceTo(vorher)<.03,'Gleiten beim Stampfer');
      ziel.dead=true;ziel.deadT=.01;ziel.liegt=true;
      taste('KeyT');t(44);
      for(const hz of [30,60,120]){
        start(-68,15);p.vel.set(0,-3,19);
        d.taste('KeyW',true);d.mausRechts(true);
        let zug=0,dehnung=0,sprung=0;
        for(let i=0;i<hz;i++){
          const alt=p.pos.clone();
          d.schritt(1/hz);
          sprung=Math.max(sprung,p.pos.distanceTo(alt)*hz);
          if(!p.swing)continue;
          const s=p.swing;
          zug=Math.max(zug,s.last||0);
          dehnung=Math.max(dehnung,p.pos.distanceTo(s.anchor)-s.len);
        }
        const daten={hz,zug,dehnung,sprung,pos:p.pos.toArray()};
        pruefe(p.state==='swing'&&zug>0&&zug<=1.31&&dehnung<.15&&sprung<48,'Seil '+JSON.stringify(daten));
        r.flug.push(daten);
        document.dispatchEvent(new MouseEvent('mouseup',{button:2,bubbles:true}));
        t();d.mausRechts(false);d.taste('KeyW',false);
        pruefe(!p.swing&&p.luftDreh?.art==='vorwaerts','Loslassen '+hz);
      }
      for(const {pos} of r.flug){
        pruefe(new THREE.Vector3(...pos).distanceTo(new THREE.Vector3(...r.flug[1].pos))<.2,'Zu starke Abhängigkeit von der Schrittweite');
      }
      pruefe(d.szene.children.filter(o=>o.name==='Symbiont · Ausbruch').length===1,'Doppelte Geometrie');
      return r;
    });
    assert.deepEqual(fehler,[]);
    const {kontakte,...werte}=ergebnis;
    assert.ok(kontakte.length>=14);
    if(process.argv[2])fs.writeFileSync(process.argv[2],['t,phase,u,v,n',...kontakte.map(a=>a.join(',')),''].join('\n'));
    console.log(JSON.stringify({...werte,stuetzproben:kontakte.length}));
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
