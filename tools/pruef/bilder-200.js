'use strict';
// Dieselben Messpunkte für den Vergleich mit 1.93. Start im Hauptordner
// mit node tools/pruef/bilder-200.js /tmp/city-swing-aufnahmen
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
if(!process.argv[2])throw Error('Zielordner angeben');
const out=path.resolve(process.argv[2]); fs.mkdirSync(out,{recursive:true});
const {starte}=require('./basis');
(async()=>{
 const {page,b}=await starte(672,378,4711,{frierSofort:true,sichtAktiv:true});
 try {
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});
 page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader/i.test(m.text())){console.log(m.text().slice(-800));errors.push(m.text())}});
 await page.exposeFunction('bildSpeichern',(n,data,info)=>{
   fs.writeFileSync(path.join(out,n+'.jpg'),Buffer.from(data.split(',')[1],'base64'));console.log(n,JSON.stringify(info).slice(0,480));
 });
 const res=await page.evaluate(async()=>{
  const d=window.__dbg,H=d.helden(),v=d.heroVisual,p=d.player,cam=d.camera,r=d.renderer,T=THREE;
  d.frier(true);d.setSchatten(false);d.evAlleBeenden();d.mega.blockiere(true);d.setzeMissionCd(1e8);d.setzeRegen(0);H.offen=H.fertig=()=>true;
  for(const e of d.enemies){e.liegt=true;e.dead=true;e.deadT=.01}
  const tick=n=>d.schritt(1/60,n),zeit=t=>window.__setzeZeit(t);
  const neu=(x=25,y=d.groundYAt(25,22.3,2),z=22.3,air=false)=>{
   for(const k of ['Space','KeyW','KeyD','KeyZ','KeyA','ShiftLeft'])d.taste(k,false);
   d.mausRechts(false);d.setzePos(x,y,z);d.kamStart(Math.PI,.12);
   Object.assign(p,{state:air?'air':'ground',onGround:!air,facing:0,attack:null,wallInfo:null,zip:null,
   wandSteuerung:null,wandSchwung:0,wandSperre:0,swing:null,wall:null,kante:null,wandlauf:false,rollT:0,landT:0,gleiten:false,flug:false,
   eckBogen:null,eckT:0,jumps:0,aufprall:null,hartLandung:0,luftDreh:null,aktivGesprungen:false,hockeT:0,
   luftSalto:0,saltoCd:0,warSchwung:0,fangPause:0,swingLock:false,gleitAus:0,dreiPunktT:0,kettenPause:0,kettenNr:0});
   p.vel.set(0,0,0);
  };
  const bild=async(n,a,info={})=>{
   if(a)d.aufnahme(...a);else d.zeichne();
   const dat=r.domElement.toDataURL('image/jpeg',.94);
   await bildSpeichern(n,dat,{h:H.jetzt,t:r.info.render.triangles,c:r.info.render.calls,z:p.state,...info});
  };
  const nah=async(n,x,y,z,offset=.98,info={})=>{const a=p.pos;await bild(n,[x+a.x,y+a.y,z+a.z,a.x,a.y+offset,a.z],info)};
  neu();tick(39);
  for(const [name,t] of [['tag',.5],['gold',.738],['nacht',.025]]){
   zeit(t);tick(3);
   await bild(name,[35,56,12,-99,47,-70]);
  }
  zeit(.63);tick(6);
  // Hier wird nur die übermittelte Geometrie gezählt. Zeit misst leistung-193.js separat.
  const stat={};
  const rc=r.renderBufferDirect;
  r.renderBufferDirect=function(c,s,g,m,o,group){
   const count=group?.count||g.drawRange.count;
   const tr=Math.min(count,g.index?.count||g.attributes.position?.count||0)*(o.count??1)/3;
   const id=(o.name||o.parent?.name||m.name||o.type)+' '+m.type;
   stat[id]=(stat[id]||0)+tr;return rc.apply(this,arguments);
  };
  await bild('strasse',null);r.renderBufferDirect=rc;
  await bildSpeichern('profil',r.domElement.toDataURL('image/jpeg'),Object.entries(stat).sort((a,b)=>b[1]-a[1]).slice(0,12));
  const leute=d.civilians.filter(c=>c.visual?.mimik?.reaktion&&!c.bahnsteig&&!c.geisel&&c.state==='walk'&&c.pos.y>=0&&!c.vorhaben&&!c.saAnker);
  const ort=d.aufenthalt().anker.filter(a=>a.art==='paar').sort((a,b)=>Math.hypot(a.x-25,a.z-25)-Math.hypot(b.x-25,b.z-25))[0];
  const paar=leute.slice(0,2);
  if(paar.length===2&&ort){
   ort.belegt=paar;neu(ort.x+5,d.groundYAt(ort.x+5,ort.z,2),ort.z);
   paar.forEach((c,i)=>{
    const pl=ort.plaetze[i];
    Object.assign(c,{sozialPartner:paar[1-i],gehZustand:'sozial',sozialT:1.75,saAnker:ort,saPlatz:i,saPhase:'paar',
    saArt:'reden',saT:2,sozialDauer:15,sozialArt:'reden',facing:pl.blick,handyLaeufer:true,neugier:1});
    c.pos.set(pl.x,d.groundYAt(pl.x,pl.z,2),pl.z);
   });
   for(let j=0;j<3;j++){
    tick(j?43:48);const a=paar[0].pos,dir=paar[1].pos.clone().sub(a),m=a.clone().addScaledVector(dir,.5);dir.normalize();
    await bild('paar'+j,[m.x+dir.z*2.35,m.y+1.53,m.z-dir.x*2.35,m.x,m.y+1.33,m.z],paar.map(c=>[c.ruhePose,c.geste198?.gewicht,c.visual.modell]));
   }
  }
  for(const l of [d.cars,d.civilians,d.enemies]){for(const c of l){if(c.visual?.root)c.visual.root.visible=false;if(c.mesh)c.mesh.visible=false}l.length=0}
  const h=d.colliders.filter(c=>c.h>=40&&!c.klein&&!c.keinKlettern&&c.x1-c.x0>=12&&c.z1-c.z0>=12).sort((a,b)=>b.h-a.h)[0];
  const X=(h.x0+h.x1)/2,Z=h.z0-.48;
  neu(X,d.groundYAt(X,Z,2),Z);tick(7);d.taste('KeyW',true);d.taste('KeyZ',true);tick(100);
  await nah('wand',1.25,1.4,-3.0,.95);
  d.taste('KeyW',false);d.taste('KeyD',true);tick(48);await nah('quer',.58,1.3,-2.64,.95);
  neu(25,15,-68,true);p.vel.set(0,-3,19);d.mausRechts(true);d.taste('KeyW',true);
  for(let i=0;i<5;i++){tick(i?12:17);await nah('schwung'+i,2.4,1.28,1.68,1,{griff:p.swing?.griff?.oben})}
  for(const id of ['haupt','sehne','basalt','kobalt','orkan']){
   neu();tick(35);if(id!==H.jetzt)await H.waehle(id);await v.form193;tick(18);
   d.taste('KeyW',true);tick(36);await nah('lauf'+id,1.9,1.16,1.99,1,{tempo:p.vel.length(),an:v.motion194?.lauf});
   if(id==='haupt')continue;
   const flug=['kobalt','orkan'].includes(id);neu(25,flug?82:21,-68,true);p.vel.set(0,-2,flug?16:2);
   if(flug){d.taste('KeyW',true);d.mausRechts(true)}
   let aktiv=0;
   for(let j=0;j<165;j++){
    if(flug&&j===40)d.taste('KeyD',true);tick(1);if(flug?p.flug:p.aufprall)aktiv++;
    if(aktiv===(flug?36:9))break;
   }
   await nah(id,2,1.25,2.27,flug?1:.7,{aktiv})
  }
  neu();tick(35);await H.waehle('haupt');await v.form193;tick(35);neu();tick(22);
  d.setzeTempo('maxEnemies',14);
  const e=d.spawnGang(25,24.26,1,'event').enemies[0];e.pos.set(25,d.groundYAt(25,24.26,2),24.26);
  Object.assign(e,{typ:d.mega.ganoven().find(o=>o.art==='schlaeger'),hp:600,hpMax:600,state:'chase',target:'player',
   anfuehrer:false,elite:false,antwortBis:1e9,blockT:0,blockCd:99,paradeCd:99,ausweichCd:99,attackCd:99});
  tick(9);p.pulsReihen={haupt:0};
  for(let j=0;j<82;j++){
   if([6,30,58].includes(j))d.tryAttack('punch');tick(1);
   if([3,14,20,34,41,49,62,70,78].includes(j))await bild('kampf'+j,[28.35,1.45,23.1,25,1,23.54],{hp:e.hp,akt:p.attack?.art,typ:e.visual.modell});
  }
  return document.title;
 });
 console.log(res);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
