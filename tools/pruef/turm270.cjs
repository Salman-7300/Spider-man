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
 const save=(k,i)=>save244(k+String(i).padStart(3,'0'),r.domElement.toDataURL('image/jpeg',.94));
 const mute=()=>{d.heroVisual.root.visible=false;for(const c of d.cars)if(c.mesh)c.mesh.visible=false;for(const c of d.civilians)if(c.visual?.root)c.visual.root.visible=false};
 const D=d.dynamik224(),h=d.hausKisten().find(h=>h.h>38&&h.h<68&&h.w<27&&h.d<27&&h.w>8&&h.d>8&& Math.abs(h.z+h.d/2+17-25-Math.round((h.z+h.d/2+17-25)/51)*51)<4&&h.modell?.startsWith("Turm"));
 console.log("TEST Hauswerte",h.x,h.z,h.h,h.visual,h.modell,h.w,h.d);
 const x=h.x,z=h.z+h.d/2,q=p.pos.clone().set(x,2,z);
 d.setzePos(x+3,.25,z+6);tick(12);
 for(let i=0;i<89;i++){
 if([3,5,7,9,13,16,19,22,25,28].includes(i)){const s=D.stadt.treffer(q);console.log('TEST Haus',i,s?.stufe,s?.lager?.join(','))}
 tick(6);d.heroVisual.root.visible=false;
 d.aufnahme(x-58,26,z+9,x,h.h*.48,z-3);await save('turm',i);
 }
 console.log('TEST Rest',D.stadt.stuerze.length,d.colliders.filter(c=>c.x0<x&&c.x1>x&&c.z0<h.z&&c.z1>h.z&&c.h>4).map(c=>c.h));console.log('TEST fertig',gl.getError(),D.ems.map(r=>r.art).join(','));
 },process.argv[3]||'all');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
