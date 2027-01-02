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
if(window.__PARKEN)window.__PARKEN.takt=()=>{};
const H=d.helden(),D=d.dynamik224(); H.offen=H.fertig=()=>true;
const cam=(...a)=>{d.camera.position.set(...a.slice(0,3));d.camera.lookAt(...a.slice(3));d.camera.updateMatrixWorld(true)};
async function film(id,n,step){
 const times=[];
 for(let i=0;i<n;i++){
 const a=step(i);
 const t=performance.now();tick(1);d.aufnahme(...a);
 gl.readPixels(220,130,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 if(i>=4)times.push(performance.now()-t);
 await save244(id+String(i).padStart(3,'0'),r.domElement.toDataURL('image/jpeg',.94));
 }
 console.log('TEST FPS',id,1000*times.length/times.reduce((a,b)=>a+b),gl.getError(),JSON.stringify(times.map(Math.round)));
}
await H.waehle('basalt');
const x=-290.84,z=-239.47,S=D.stadt,V=(a,y,b)=>p.pos.clone().set(x+a,y,z+b);
d.setzePos(x,.26,z+6);d.kamStart(0,0);tick(38);
const sign=mode==='l'?-1:1;
await film(mode,42,i=>{
 if([3,5,7,9,11,13,15,17,19].includes(i)){
 const a=[[4.03,3.46],[4.03,1.22],[4.03,-1.32]][Math.floor((i-3)/6)];
 let t=S.treffer(V(sign*a[0],.4,a[1]),1);
 console.log('TEST',i,t?.stufe,t?.seite,S.liste.get(3)?.stufe,JSON.stringify(S.liste.get(3)?.richtung),S.stuerze.length)}
 tick(10);
 const k=Math.min(1,Math.max(0,(i-11)/9));
 return [x+2+14*k,3+12*k,z+10+2*k,x,3+6*k,z]});
 },process.argv[3]||'l');}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
