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
 if(mode!=='ko'){
 const vs=Array.from({length:8},(_,i)=>{const v=d.figur225('civilian'+(i?i+1:''),1004+i*17);d.szene.add(v.root);v.root.position.set(25,.25,22.3);v.root.rotation.set(0,0,0);v.root.visible=true;return v});
 const pose=(v,i,j,walk)=>{
   const a=v.mimik,t=i/20;
   if(a){a.reaktion.set(.73*Math.sin(t*5),.44+.4*Math.sin(t*6),.5*Math.sin(t*4),0);a.silbe.value=.3+.3*Math.sin(t*20)}
   v.play(walk?'walk':'idle',{t,speed:walk?1.6:0,phase:t},1/20);
 };
 vs.forEach((v,j)=>{for(let i=0;i<15;i++)pose(v,i,j,false)});
 if(mode==='bench'){
 for(let trial=0;trial<2;trial++){
 const ms=[],calls=[],tris=[];
 for(let i=-6;i<30;i++){
 const t=performance.now();tick(1);mute();
 vs.forEach((v,j)=>{v.root.position.set(23.05+(j%4)*1.25,.25,22-Math.floor(j/4)*1.35);pose(v,i,j,true)});
 d.aufnahme(25+Math.sin(i*.065),1.6,25.9,25,1.18,21.5);
 gl.readPixels(220,130,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 if(i>=0){ms.push(performance.now()-t);calls.push(r.info.render.calls);tris.push(r.info.render.triangles)}
 }
 const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
 console.log('TEST',JSON.stringify({trial,fps:1000/avg(ms),p95:ms.sort((a,b)=>a-b)[28],calls:avg(calls),tris:avg(tris),gl:gl.getError()}));
 }return;
 }
 for(let j=0;j<8;j++){
 const v=vs[j];vs.forEach(w=>w.root.visible=w===v);
 for(let i=0;i<18;i++){
 tick(3);mute();pose(v,i,j,false);
 const q=v.knochen.head.getWorldPosition(new THREE.Vector3());q.y+=.035;
 const a=.49*Math.sin((i-8.5)*.17);
 d.aufnahme(q.x+.52*Math.sin(a),q.y+.02,q.z+.52*Math.cos(a),q.x,q.y,q.z);
 await save('z'+j,i);
 }
 console.log('TEST Gesicht',j,v.modell,v.mimik?.mund244?.morphTargetInfluences?.join(','));
 }
 for(let i=0;i<44;i++){
 tick(3);mute();vs.forEach((v,j)=>{v.root.visible=j<4;v.root.position.set(23.45+j*1.04,.25,21+i*.075);pose(v,i,j,true)});
 d.aufnahme(25+Math.sin(i*.05),1.44,25.55+i*.075,25,1.16,21+i*.075);await save('gang',i);
 }
 vs.forEach(v=>d.szene.remove(v.root));
 }
 if(mode==='faces')return;
 d.setzePos(25,0,22.3);tick(10);
 const e=d.spawnGang(25,23.5,1,'event',['schlaeger']).enemies[0];
 e.pos.set(25,0,23.7);e.attackCd=99;e.hp=e.hpMax=220;e.target='player';tick(6);
 for(let i=0;i<54;i++){
 if(i===4){d.damageEnemy(e,9999,'punch');e.vel.set(1,2.4,3)}
 tick(2);mute();
 const q=e.sturz?.p[0]||e.pos;
 if(i%6===0)console.log('TEST KO',i,!!e.sturz?.rapier244,!!e.sturz?.rohr,e.visual.waffeFuer,q.toArray().join(','),e.visual.root.visible);
 d.aufnahme(28.6,1.18,24.15,25,.76,24.9);await save('ko',i);
 }
 console.log('TEST fertig',gl.getError());
 },process.argv[3]||'all');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
