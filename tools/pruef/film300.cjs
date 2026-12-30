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
const set=(x,z)=>{d.setzePos(x,d.groundYAt(x,z,2),z);d.kamStart(0,0);tick(38)};
if(mode.includes('k')){
 await H.waehle('kobalt');set(42.94,-29.6);
 await film('k',42,i=>{
 let [x,y]=i<12?[40.9,2]:i<24?[43.9,5.6]:[41.1,9];
 d.tasten.KeyQ=i>=3&&i<35;
 for(let j=0;j<5;j++){cam(42.94,1.52,-26.6,x,y,-35.595);tick(1)}
 if(i%10===0)console.log('TEST K',D.stadt.flecken.size);
 return [46-i*.11,4.1,-24.4,42.6,4.9,-35.6]});
 d.tasten.KeyQ=false;
}
if(mode.includes('b')){
 await H.waehle('basalt');set(45,34.9);
 const k=d.kraft().basalt;
 await film('b',54,i=>{
 if([2,10,18,26,34].includes(i)){p.facing=0;k.aktion('welle')}
 tick(7);if(i%6===0)console.log('TEST B',i,...Array.from(D.stadt.liste.values(),s=>s.i+'-'+s.stufe),D.stadt.flecken.size);
 return [46-i*.09,5.1,20.8,46,6,37]});
}
if(mode.includes('o')||mode.includes('f')){
 await H.waehle('orkan');set(52.8,-27.1);
 const k=d.kraft().orkan,car=d.cars.find(c=>c.nr===52),aim=(x,z)=>{cam(x,1.65,z-10,x,.88,z);p.facing=0;k.aktion('netz')};
 if(mode.includes('o'))await film('o',48,i=>{
 if(i===24){set(52.8,-32);car.axis='x';car.dir=-1;car.lane=-27.8;car.s=56;car.speed=2;car.tempoJetzt=2;car.kreuzung=car.bogen=null;car.mesh.position.set(56,0,-27.8);car.mesh.rotation.y=-Math.PI/2}
 const m=car.mesh.position;
 if(i%6===1)aim(i<24?52.8:m.x,i<24?-20.017:m.z);
 tick(6);
 if(i%6===5)console.log('TEST O',i,k.speer.wo,k.zaehler.wurf,m.toArray(),car.kaputt,car.schaden300?.schaden,d.cars.find(c=>c.park300)?.schaden300?.schaden);
 return i<24?[56,2.1,-28.9,52.8,1,-21]:[m.x+4,2.3,m.z-8,m.x,1,m.z]});
 if(mode.includes('f')){
 set(52.8,-27.1);
 await film('f',79,i=>{
 if(i<14&&i%2===0)aim(52.8,-20.017);
 if(i>=14)d.schritt(1/30,22);if(i===14)d.setzePos(46,.3,-31);
 tick(i<14?14:15);
 let c=d.cars.find(c=>c.park300),w=c?.schaden300;
 if(i%2===0)console.log('TEST F',i,k.zaehler.wurf,w?.schaden,w?.brand300?.brand,w?.brand300?.wasser,w?.tow?.t,D.ems.map(e=>e.art+'-'+e.zustand+' '+e.wagen?.mesh.position.toArray().map(Math.round)+' '+e.halt.x+','+e.halt.z).join(','));
 return i<14?[56,2.1,-28.9,52.8,1,-21]:[48,6.35,-36,54,1.35,-23.5]});
 }
}
 },process.argv[3]||'kbof');}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
