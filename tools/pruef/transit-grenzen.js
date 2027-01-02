'use strict';
// node tools/pruef/transit-grenzen.js
// Reproduziert auch die zwei Sprünge im Tunnel und den schrägen
// Anlauf auf das Drehkreuz. Jeder Teil beginnt am eigenen Prüfpunkt.
const {starte}=require('./basis');
const assert=require('node:assert/strict');
(async()=>{
  const {b,page}=await starte(856,482,4711,{frierSofort:true});
  const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  page.on('console',m=>{if(m.type()==='error')fehler.push(m.text().slice(-300));});
  try{
    const ergebnis=await page.evaluate(()=>{
      const d=__dbg,p=d.player,pi=Math.PI,ergebnis=[];
      d.frier(true);document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();d.evAlleBeenden();d.mega.blockiere(true);
      d.setzeRegen(0);d.setzeMissionCd(1e8);d.setzeTempo('maxEnemies',0);
      for(const e of d.enemies){e.dead=true;e.deadT=.01;e.liegt=true;}
      const werte=()=>[...p.pos.toArray().map(x=>+x.toFixed(3)),p.state];
      const pruefe=(name,ok,details)=>ergebnis.push({name,ok:!!ok,ort:werte(),details});
      function start(x,y,z,yaw=0){
        d.taste('KeyW',false);d.setzePos(x,y,z);d.kamStart(yaw,.05);
        Object.assign(p,{state:'ground',onGround:true,dead:false,wall:null,wallInfo:null,zip:null,
          swing:null,platform:null,zug:null,kabine:null,attack:null,hautTiefe:0,eckT:0,perchMix:0});
      }
      const t=(n=1)=>d.schritt(1/60,n);
      const key=code=>{for(const type of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(type,{bubbles:true,code}));};
      function gehe(winkel,n){
        d.kamStart(winkel,.04);d.taste('KeyW',true);
        let max=0,klettern=false,hoehe=-100;
        for(let i=0;i<n;i++){
          const a=p.pos.clone();t();max=Math.max(max,a.distanceTo(p.pos));
          klettern ||= p.state==='climb';hoehe=Math.max(hoehe,p.pos.y);
        }
        d.taste('KeyW',false);t(6);
        return {max:+max.toFixed(3),klettern,hoehe};
      }
      let boden=0,fehler=0;
      for(const [dz,h] of [[0,179],[100,129],[-100,129]])
        for(let x=-h;x<=h;x+=.5)for(let k=0;k<=92;k++){
          const z=15.8+.2*k+dz;
          if(d.groundYAt(x,z,-9)>-8.1)fehler++;
          boden++;
        }
      const z=d.zuegeRoh()[0];
      start(z.x,-9,z.z);t(38);
      pruefe('Tiefenprüfung U1 bis U3',!fehler,{boden,fehler});
      pruefe('Wagenboden',p.zug===z);
      const rueck=gehe(pi,34);
      pruefe('Gegenseite trotz Halt dicht',p.zug===z && p.pos.z<z.z+1.12,rueck);
      const seite=gehe(0,55);
      pruefe('Keine Öffnung zwischen den Türen',p.zug===z && p.pos.z>z.z-1.12,seite);
      t(155);
      key('KeyE');key('KeyQ');key('Space');
      const fahrt=gehe(0,64);
      pruefe('Mitnahme auf der Fahrt, Netz und Sprung',!z.haelt && p.zug===z && !p.zip && !p.swing &&
        p.pos.z>z.z-1.12 && fahrt.hoehe<-7.91 && fahrt.max<.55,fahrt);
      for(const [x,zz,a] of [[-104,30.23,pi],[-10,20.5,0]]){
        const alt=d.groundYAt(x,x===-104?32.494:17.54,-9);
        start(x,-9,zz,a);t(8);
        const info=gehe(a,64);
        pruefe('Tunnel unter Haus '+x,alt===-9 && info.hoehe<-8.98 && !info.klettern && info.max<.45,{alt,...info});
      }
      const sitze=()=>d.innenLeute().flatMap((g,i)=>g.visual.root.visible && g.platz?.sitz!==undefined?
        [[i,g.platz.x,g.platz.z]]:[]);
      start(-139.55,-4.2,34.96,pi);t(12);
      const links=sitze();
      start(-139.40,-4.2,34.96,pi);t(12);
      const rechts=sitze();
      pruefe('Beide Sitznachbarn bleiben dieselben',links.length===2 && JSON.stringify(links)===JSON.stringify(rechts),{links,rechts});
      for(const [s,yaw] of [[1,pi],[-1,0]]){
        start(-150+s*10.78,-4.2,25+s*13,yaw);t(7);
        const tor=d.bahnInfo().tor,a=gehe(yaw,56);
        pruefe('Gates '+(s===1?'Nord':'Süd'),!a.klettern && a.max<.54 && (p.pos.z-25)*s>16.9 &&
          Math.abs(p.pos.y+4.2)<.03 && d.bahnInfo().tor>tor,a);
      }
      const lift=()=>d.aufzuege()[0],L=lift();
      start(L.x+2.6,.25,L.z,pi/2);t(6);
      const zu=gehe(pi/2,36);
      pruefe('Geschlossener Schacht',!p.kabine && p.pos.y>=.2 && p.pos.x-L.x>1.49,zu);
      key('KeyC');t(360);
      pruefe('Ruf zur Straße',lift().etage===0 && lift().offen>.99,lift());
      gehe(pi/2,21);key('Digit1');t(225);
      pruefe('Straße bis B',p.kabine && Math.abs(p.pos.y+4.2)<.03 && lift().etage===1,lift());
      const gang=gehe(pi,45);
      pruefe('Seitenausstieg B',!p.kabine && p.pos.z>L.z+2.1 && Math.abs(p.pos.y+4.2)<.04,gang);
      start(-142.45,-4.58,33.68,pi/2);t(25);
      const rolle=p.pos.x;
      t(340);
      pruefe('Rolltreppe trägt ohne Eingabe',rolle-p.pos.x>4.45 && p.pos.y< -8.7 && p.state==='ground',{rolle});
      return ergebnis;
    });
    for(const e of ergebnis)console.log(e.ok?'OK':'FEHLER',e.name,e.ort,e.details||'');
    assert.deepEqual(ergebnis.filter(e=>!e.ok),[]);
    assert.deepEqual(fehler,[]);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
