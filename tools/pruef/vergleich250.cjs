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
 const e=d.spawnGang(25,23.5,1,'event',['schlaeger']).enemies[0];
 e.pos.set(25,0,23.7);e.attackCd=99;e.hp=e.hpMax=220;e.target='player';tick(6);
 let fiel=false,aktiv=false,auf=false;
 for(let i=0;i<60;i++){
 if(i===3){e.staggerT=.6;e.flugT=.36;e.pos.y=.26;e.vel.set(.8,-6,5.8)}
 tick(3);mute();
 if(e.nieder){fiel=true;aktiv||=!!e.nieder.S.rapier244;auf||=e.nieder.ph===2}
 if(i%10===0)console.log('TEST Sturz',i,e.nieder?.ph,aktiv,e.pos.toArray().join(','));
 d.aufnahme(28.7,1.32,24.5,25,.89,25);if(mode!=='bau')await save('fall',i);
 }
 const imFilm=!e.nieder;console.log('TEST Filmende',imFilm);console.log('TEST Aufstehen',fiel,aktiv,auf,!e.nieder);
 const D=d.dynamik224(),h=d.hausKisten().find(h=>Math.abs(h.x-42.94)<.05&&Math.abs(h.z+40.84)<.05);
 const x=h.x,z=h.z+h.d/2,V=(y,d)=>p.pos.clone().set(x,y,z+d),q=V(2,0);
 d.setzePos(x+3,.25,z+6);tick(12);
 for(let i=0;i<50;i++){
 if([3,8,13,19].includes(i)){const s=D.stadt.treffer(q);console.log('TEST Bau',i,s?.stufe,s?.b.y1)}
 tick(3);d.heroVisual.root.visible=false;
 d.aufnahme(x+3.4,4.35,z+16,x,5,z);await save('bau',i);
 }
 console.log('TEST Durchgang',D.trifft(V(8,2),V(8,-1)),gl.getError(),D.ems.map(r=>r.art).join(','));
 },process.argv[3]||'all');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
