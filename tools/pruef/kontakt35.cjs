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
const x=-290.84,z=-239.47,S=D.stadt,V=(a,y,b)=>p.pos.clone().set(x+a,y,z+b);
await H.waehle('kobalt');
d.setzePos(x-1.44,.26,z+6.6);d.kamStart(0,0);tick(38);
const a=V(-1.44,1.5,5),b=V(-1.44,1.5,2.5);
console.log('TEST vorher',D.trifft(a,b));
await film('k',16,i=>{
 d.tasten.KeyQ=i>0&&i<14;
 for(let j=0;j<6;j++){cam(x-1.44,1.65,z+9,x-1.44,1.55,z+3.46);tick(1)}
 return [x+1,2.5,z+8,x-1.44,1.6,z+3.46]});
d.tasten.KeyQ=false;
console.log('TEST danach',D.trifft(a,b),S.liste.size,S.flecken.size);
await H.waehle('basalt');
d.setzePos(45,.26,34.9);d.kamStart(0,0);tick(38);
await film('m',17,i=>{
 if([1,7,13].includes(i)){p.facing=0;d.kraft().basalt.aktion('welle')}
 tick(9);
 return [44,2,32,45,1.55,38]});
console.log('TEST Raum',S.liste.get(440)?.moebel?.length,S.liste.get(440)?.stufe);
 },process.argv[3]||'k');}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
