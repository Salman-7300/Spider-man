'use strict';
// node tools/pruef/transit-115.js [Bilder] [Nord]
// Nur ein Startpunkt auf dem Gehweg. Alle weiteren Ortswechsel werden
// durch die normalen Tasten, Rolltreppe, Aufzug oder Zug ausgeführt.
const {starte}=require('./basis');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
  const bilder=process.argv[2],seite=process.argv[3]==='Nord'?1:-1;
  if(bilder)fs.mkdirSync(bilder,{recursive:true});
  const {b,page}=await starte(928,522,4711,{frierSofort:true});
  const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  page.on('console',m=>{if(m.type()==='error')fehler.push(m.text().slice(-300));});
  try{
    const status=await page.evaluate(s=>{
      const d=__dbg,p=d.player;
      d.frier(true);document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();d.evAlleBeenden();d.mega.blockiere(true);
      d.setzeRegen(0);d.setzeMissionCd(1e8);d.setzeTempo('maxEnemies',0);window.__setzeZeit(.55);
      for(const e of d.enemies){e.dead=true;e.deadT=.01;e.liegt=true;}
      const start=-150,z=25+8.1*s;
      d.setzePos(start+18.74*s,.25,z);
      Object.assign(p,{state:'ground',onGround:true,dead:false,facing:-s*Math.PI/2});
      const t=d.zuegeRoh()[s>0?1:0];
      const clips=new Set(),r=x=>+x.toFixed(3);
      const spruenge=[];let abstand=Infinity,zeit=0,sprung=0,schritt=0,maxGast=0,falsch=0,netz=0,letzter=null;
      const gast=d.civilians.find(c=>c.metro?.s===s && c.bahnsteig===start && !c.metro.dz);
      const pendler=d.civilians.filter(c=>c.metro).map(c=>({c,vor:c.pos.clone()}));
      const lies=()=>({zeit:r(zeit),ort:p.pos.toArray().map(r),modus:p.state,zug:p.zug===t,lift:!!p.kabine,
        fahrt:[r(t.x),r(t.tuer),r(t.warten)],gast:gast.metro.art,sprung:r(sprung),schritt:r(schritt),
        maxGast:r(maxGast),abstand:r(abstand),spruenge,falsch,netz,clips:[...clips],anzeige:document.getElementById('fahrplan').innerText.split('\n').slice(0,3)});
      function tick(n=1){
        for(let i=0;i<n;i++){
          const vor=p.pos.clone();
          d.schritt(1/30);zeit+=1/30;
          sprung=Math.max(sprung,Math.abs(vor.y-p.pos.y));
          schritt=Math.max(schritt,vor.distanceTo(p.pos));
          for(const {c,vor:alt} of pendler){
            const wegGast=alt.distanceTo(c.pos);
            if(wegGast>.89 && spruenge.length<8)spruenge.push([r(zeit),c.metro.art,alt.toArray().map(r),c.pos.toArray().map(r)]);
            maxGast=Math.max(maxGast,wegGast);
            if(p.pos.y< -8 && Math.abs(p.pos.z-t.z)<2.57 &&
                ['ein','aussteigen','bereit'].includes(c.metro?.art))
              abstand=Math.min(abstand,p.pos.distanceTo(c.pos));
            alt.copy(c.pos);
          }
          if(!Number.isFinite(p.pos.y) || p.state==='climb' || p.dead)falsch++;
          if(p.zip || p.swing)netz++;
          if(gast.metro.art!==letzter)clips.add(letzter=gast.metro.art);
        }
      }
      const blick=(winkel,neig=.13)=>d.kamStart(winkel,neig);
      const taste=code=>{for(const typ of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(typ,{code,bubbles:true}));};
      function bis(test,limit){for(let i=0;i<limit;i++){if(test())return;tick();}
        throw Error('Zeitlimit '+test+' '+JSON.stringify(lies()));}
      function lauf(x,z){
        let miss=0,dist=1000;
        for(let i=0;i<190;i++){
          const dx=x-p.pos.x,dz=z-p.pos.z,len=Math.hypot(dx,dz);
          if(len<.15 && p.vel.length()<.48)break;
          if(dist-len<.001)miss++;else miss=0;
          if(miss>23)break;
          dist=len;
          if(len>.1)blick(Math.atan2(-dx,-dz));
          d.taste('KeyW',len>Math.max(.09,.064*p.vel.length()));
          tick();
        }
        d.taste('KeyW',false);tick(5);
        if(Math.hypot(x-p.pos.x,z-p.pos.z)>.34)throw Error('Blockiert bei Ziel '+[x,z]+' '+JSON.stringify(lies()));
      }
      blick(s*Math.PI/2);tick(5);
      window.route={d,p,t,lies,bis,lauf,tick,taste,blick,s,X:n=>start+n*s,Z:n=>z+n*s};
      return lies();
    },seite);
    console.log('Start',status.ort);
    const schritt=async(name,code,bild=true)=>{
      const stand=await page.evaluate('(()=>{const {p,d,t,lauf,tick,taste,bis,lies,blick,s,X,Z}=window.route;'+code+';return lies()})()');
      console.log(name,stand.zeit,stand.ort,stand.zug?'ZUG':stand.lift?'LIFT':stand.modus,stand.fahrt,stand.gast);
      if(bilder && bild){
        const datei=path.join(bilder,name+'.jpg');
        fs.writeFileSync(datei,Buffer.from(await page.evaluate(()=>__dbg.bildDaten(.94).split(',')[1]),'base64'));
        if(['03-ticket','05-ruf','10-wagen','06-lift','12-ankunft'].includes(name))await page.screenshot({path:datei.replace('.jpg','-hud.jpg')});
      }
      // Ein Warteclip in Sitzhaltung war im Positionsprotokoll unauffällig.
      // Deshalb auch die sichtbaren Knochen relativ zum Fußboden prüfen.
      const wartende=await page.evaluate(()=>__dbg.civilians
        .filter(c=>c.metro?.art==='bereit' && c.visual.root.visible && c.visual.sitzMasse)
        .map(c=>{const m=c.visual.sitzMasse();return m && [c.metro.nr,m.huefte-c.pos.y,m.fuss-c.pos.y];}).filter(Boolean));
      if(wartende.length)console.log('Warten',name,wartende.length,Math.min(...wartende.map(e=>e[1])).toFixed(3));
      for(const [nr,h,f] of wartende)assert.ok(h>.72 && Math.abs(f)<.24,name+' Fahrgast '+[nr,h,f]);
      if(bilder && bild){
        const {calls,dreiecke}=await page.evaluate(()=>__dbg.renderInfo());
        console.log('Bild',name,calls,dreiecke);
      }
      assert.equal(stand.falsch,0);assert.ok(stand.sprung<.75,JSON.stringify(stand));
      assert.ok(stand.schritt<1.06,JSON.stringify(stand));
      return stand;
    };
    await schritt('01-strasse','tick(4)');
    await schritt('02-eingang','lauf(X(10),Z(0));blick(s>0?Math.PI:0,.04);tick(10)');
    await schritt('03-ticket','lauf(X(10),Z(5.55));lauf(X(15.85),Z(5.55));lauf(X(15.85),Z(4.0));blick(-s*Math.PI/2,.03);tick(7);taste("KeyC");tick(5)');
    assert.ok(await page.evaluate(()=>__dbg.bahnInfo().pass),'Automat ohne Fahrkarte');
    await schritt('04-sperren','lauf(X(15.85),Z(5.55));lauf(X(10),Z(5.55));lauf(X(10),Z(10.6));blick(s>0?Math.PI:0,.05);tick(5)');
    assert.ok(await page.evaluate(()=>__dbg.bahnInfo().tor>0));
    await schritt('05-passage','lauf(X(10),Z(14.55));lauf(X(8.76),Z(15.7));lauf(X(-3.2),Z(15.7));blick(s>0?0:Math.PI,.05);tick(5)');
    await schritt('05-ruf','lauf(X(-3.2),Z(2.42));blick(s>0?0:Math.PI,.025);taste("KeyC");bis(()=>{const a=d.aufzuege()[s===1?0:1];return a.etage===1&&a.offen>.99},240)');
    const lift=await schritt('06-lift','lauf(X(-3.2),Z(0));blick(s>0?0:Math.PI,.025);taste("Digit2");tick(59)');
    assert.ok(lift.lift);
    await schritt('07-bahnsteig','bis(()=>p.kabine?.etage===2&&p.kabine.offen>.99,200);lauf(X(0),Z(0));lauf(X(.3),Z(-2.77));blick(-s*Math.PI/2,.09);tick(8)');
    await schritt('08-warten','lauf(X(4.6),Z(-2.77));blick(s>0?0:Math.PI,.08);tick(6)');
    await schritt('09-tuer','bis(()=>t.haelt&&t.x===-150&&t.tuer>.97&&t.warten>3,2550);tick(8)');
    const einstieg=await schritt('10-wagen','lauf(X(4.6),t.z);blick(-Math.PI/2,.015);tick(8)');
    assert.ok(einstieg.zug);
    const fahrt=await schritt('11-fahrt','bis(()=>!t.haelt,220);taste("KeyE");taste("KeyQ");taste("Space");tick(60);blick(s>0?Math.PI:0,.025);tick(19)');
    assert.ok(fahrt.zug && fahrt.netz===0 && fahrt.anzeige.join(" ").includes("Riverside"));
    await schritt('11-tunnel','bis(()=>t.x>-103,110);blick(s>0?Math.PI:0,.08);tick(3)');
    const an=await schritt('12-ankunft','bis(()=>t.haelt&&t.tuer>.94,245);tick(15)');
    assert.ok(an.zug && an.fahrt[0]===-50);
    const aus=await schritt('13-ausgang','lauf(-50+4.6*s,Z(-2.9));blick(s*Math.PI/2);tick(6)');
    assert.ok(!aus.zug && Math.abs(aus.ort[1]+9)<.02);
    const ende=await schritt('14-strasse','lauf(-50+.8*s,Z(-2.9));lauf(-50+.8*s,Z(0));lauf(-50+18.7*s,Z(0));tick(7)');
    console.log(JSON.stringify(ende));
    assert.ok(ende.ort[1]>=0 && ende.maxGast<.89 && ende.abstand>.64);
    assert.deepEqual(fehler,[]);
    console.log('City Transit OK');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
