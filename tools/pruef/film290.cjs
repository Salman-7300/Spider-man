const fs=require('fs'),{starte}=require(process.cwd()+'/tools/pruef/basis'),out=process.argv[2];
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const {page,b}=await starte(512,320,4711,{frierSofort:true,sichtAktiv:true});
 try {
 page.on('pageerror',e=>console.log('ERROR',e.message));
 page.on('console',m=>{if(/TEST|shader error/i.test(m.text()))console.log(m.text().slice(-340))});
 await page.exposeFunction('save244',(id,s)=>fs.writeFileSync(out+'/'+id+'.jpg',Buffer.from(s.split(',')[1],'base64')));
 await page.evaluate(async mode=>{
 const d=__dbg,p=d.player,r=d.renderer,gl=r.getContext(),pixel=new Uint8Array(4),tick=n=>d.schritt(1/60,n);
 await CITY_PHYSIK237.bereit;
 d.frier(true);d.setzeGrafik('niedrig');d.setSchatten(false);d.evAlleBeenden();d.mega.blockiere(true);d.setzeMissionCd(1e8);d.setzeRegen(0);
 d.setzePos(25,d.groundYAt(25,22.3,2),22.3);d.kamStart(Math.PI,.12);tick(38);window.__setzeZeit(.59);
 const bench=mode==='bench',zeiten=[];
 const save=(k,i)=>bench?null:save244(k+String(i).padStart(3,'0'),r.domElement.toDataURL('image/jpeg',.94));
 function messung(id){
   gl.readPixels(220,130,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   const ms=performance.now()-start;
   if(id)zeiten.push(ms);
 }
 let start;
 function statistik(id){
   console.log('TEST FPS',id,zeiten.length,1000*zeiten.length/zeiten.reduce((x,y)=>x+y,0),Math.max(...zeiten),gl.getError());
   zeiten.length=0;
 }
 const mute=()=>{d.heroVisual.root.visible=false;for(const c of d.cars)if(c.mesh)c.mesh.visible=false;for(const c of d.civilians)if(c.visual?.root)c.visual.root.visible=false};
 const H=d.helden();H.offen=H.fertig=()=>true;
 const D=d.dynamik224(),h=d.hausKisten().find(h=>Math.abs(h.x-42.94)<.05&&Math.abs(h.z+40.84)<.05);
 const x=h.x,z=h.z+h.d/2;
 for(const id of ['kobalt','basalt']){
 if(!bench&&mode!=='all'&&mode!==id)continue;
 if(!await H.waehle(id))throw Error(id);
 const k=d.kraft()[id],laser=id==='kobalt';
 const X=x+(laser?0:1.55),Z=z+(laser?6:1.82);
 d.setzePos(X,d.groundYAt(X,Z,2),Z);d.kamStart(0,0);tick(55);
 console.log('TEST',id,p.pos.toArray(),h.modell,x,z);
 for(let i=0;i<60;i++){
 if(bench)start=performance.now();
 if(!laser&&[3,25,45].includes(i)){p.facing=Math.PI;k.aktion('welle')}
 d.tasten.KeyQ=laser&&i>=4&&i<47;
 for(let j=0;j<4;j++){
 d.camera.position.set(X,1.52,Z+3);d.camera.lookAt(x+(i<24?-.8:1.3),i<24?2:5.6,z);d.camera.updateMatrixWorld(true);
 tick(1);
 }
 mute();d.heroVisual.root.visible=true;
 if(i%8===0)console.log('TEST',i,k.arm?.ort?.toArray(),k.zaehler.strahl,D.stadt.liste.size,D.stadt.flecken?.size,Array.from(D.stadt.flecken?.values()||[],f=>f.stoff+'-'+f.stufe).join(','));
 if(bench&&i%3!==0)continue;
 if(laser)d.aufnahme(x+3.9-i*.034,2.7,z+9,x,2.9,z+1);
 else d.aufnahme(x+5.9-i*.075,3.8,z+10,x+1,2.6,z+1);
 if(bench)messung(i>=6);
 await save(laser?'laser':'fels',i);
 }
 if(bench)statistik(id);
 d.tasten.KeyQ=false;console.log('TEST GL',gl.getError());
 }
 if(bench){
 const h=d.hausKisten().find(h=>h.h>38&&h.h<68&&h.w<27&&h.d<27&&h.w>8&&h.d>8&& Math.abs(h.z+h.d/2+17-25-Math.round((h.z+h.d/2+17-25)/51)*51)<4&&h.modell?.startsWith("Turm"));
 console.log("TEST Hauswerte",h.x,h.z,h.h,h.visual,h.modell,h.w,h.d);
 const x=h.x,z=h.z+h.d/2,q=p.pos.clone().set(x,2,z);
 d.setzePos(x+3,.25,z+6);tick(12);
 for(let i=0;i<89;i++){
 start=performance.now();
 if([3,5,7,9,13,16,19,22,25,28].includes(i)){const s=D.stadt.treffer(q);console.log('TEST Haus',i,s?.stufe,s?.lager?.join(','))}
 tick(6);d.heroVisual.root.visible=false;
 if(i%3!==0&&i!==22)continue;
 d.aufnahme(x-58,26,z+9,x,h.h*.48,z-3);messung(i>=6);
 }
 statistik('turm');}
 },process.argv[3]||'all');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
