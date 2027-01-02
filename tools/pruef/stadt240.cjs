const {starte}=require('./basis'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const {page,b}=await starte(720,405,4711,{frierSofort:true,sichtAktiv:true,salto22:true});
 const fehler=[];page.on('pageerror',e=>fehler.push(String(e)));page.on('console',m=>{if(/ERROR|^TEST/.test(m.text()))console.log(m.text().slice(0,320))});
 try{
 await page.exposeFunction('foto224',(n,s)=>fs.writeFileSync((process.argv[2]||'/tmp/')+n+'.jpg',Buffer.from(s.split(',')[1],'base64')));
 const r=await page.evaluate(async()=>{ const phys=await CITY_PHYSIK237.bereit;if(!phys)throw Error("Rapier fehlt");
 const d=__dbg,D=d.dynamik224(),V=(x,y,z)=>d.player.pos.clone().set(x,y,z);
 d.frier(true);d.setzeGrafik('niedrig');d.evAlleBeenden();d.mega.blockiere(true);d.setzeMissionCd(1e8);d.setzeRegen(0);
 window.__setzeZeit(.55);
 const haus=d.hausKisten().filter(h=>h.w>10&&h.d>10&&h.h>10).sort((a,b)=>Math.hypot(a.x-25,a.z-22)-Math.hypot(b.x-25,b.z-22));
 const test=[];
 for(const typ of ['model','merged']){
  const h=haus.find(h=>h.visual===typ && d.groundYAt(h.x,h.z+h.d/2+6,3)<1.5);
  console.log('TEST',JSON.stringify(h),!!D.stadt);if(!h)continue;
  const x=h.x,z=h.z+h.d/2,p=V(x,2.1,z),v=V(x,1.3,z+2),w=V(x,1.3,z-1.25);
  d.setzePos(x+3,.25,z+6);d.schritt(1/60,10);
  const bild=async n=>{d.aufnahme(x+1.3,2.35,z+10,x,2.1,z);await foto224(typ+n,d.renderer.domElement.toDataURL('image/jpeg',.91))};
  await bild(0);const vor=D.trifft(v,w);
  for(let j=1;j<=3;j++){const s=D.stadt.treffer(p);console.log('TEST Schritt',j,s?.anzahl,s?.stufe);if(!s)break;d.schritt(1/60,8);await bild(j)}
  const nach=D.trifft(v,w);d.setzePos(x,.26,z-1.1);d.schritt(1/60,15);
  test.push({typ,vor,nach,z,spieler:d.player.pos.toArray(),innen:D.innen(x,z-1.1),drin:D.drin(x,z-1.1)});
  console.log('TEST',JSON.stringify(test.at(-1)));
 }
 d.setzePos(25,.25,22);d.schritt(1/60,12);
 const c=d.civilians.find(c=>c.state==='walk'&&!c.eventId&&!c.imWagen&&!c.getragen&&!c.auf);
 if(!c)throw Error('kein Passant');
 c.pos.copy(d.player.pos);const ruf=d.ruf;
 const n=D.schaden(V(25,1.2,22),.5,1,true);
 console.log('TEST EMS',n,c.state,ruf,d.ruf,D.ems.length);
 const ems=D.ems.some(e=>e.ziele.includes(c)),delta=d.ruf-ruf;
 const P=d.player;P.facing=0;const g=d.spawnGang(25,23.5,1,'event',['schlaeger']).enemies[0];
 g.pos.set(25,P.pos.y,23.42);g.attackCd=99;g.hp=g.hpMax=220;g.target='player';
 d.tryAttack('punch');d.schritt(1/60,28);
 console.log('TEST Kampf',g.hp,P.state);
 g.staggerT=.65;g.geworfen=.52;g.vel.set(6,2,1);
 d.schritt(1/60,6);
 if(!phys.stats.wuerfe||!Number.isFinite(g.pos.x))throw Error("Wurf fehlgeschlagen");
 const F=d.selbstFahren(),auto=d.cars.find(c=>c.typ.art==='pkw'&&!c.held&&!c.aus&&!c.eventId&&!c.notfall);
 auto.mesh.position.set(25,.25,35);F.nimm(auto,0);
 auto.ki=()=>({gas:1,brems:0,lenk:.4,hand:false});
 for(let j=0;j<90;j++)F.schritt(1/60);
 const w=auto.held;
 console.log('TEST Fahren',w.v,w.roll,w.nick,w.gier);
 auto.ki=null;
 F.ein({c:auto},"normal"); for(let i=0;i<115;i++)F.schritt(1/60);
 d.taste("KeyW",true);d.taste("KeyD",true);
 for(let i=0;i<10;i++)F.schritt(1/60);
 const links=w.lenk;
 d.taste("KeyD",false);d.taste("KeyA",true);
 for(let i=0;i<15;i++)F.schritt(1/60);
 console.log("TEST Lenkrichtung",links,w.lenk);
 if(!(links*w.lenk<0))throw Error("Richtungswechsel");
 d.taste("KeyA",false);d.taste("KeyW",false);
 F.aus(false);auto.vx=auto.vz=w.v=0;
 const q=auto.mesh.position.clone(),foto=async i=>{d.aufnahme(q.x+4,q.y+2.6,q.z+5,q.x,q.y+1,q.z);await foto224('auto'+i,d.renderer.domElement.toDataURL('image/jpeg',.91))};
 d.schritt(1/60,2);await foto(0);
 for(let j=1;j<=4;j++){F.treffer224(auto,q,1.3);d.schritt(1/60,14);await foto(j)}
 d.schritt(1/60,90);await foto(5);
 console.log('TEST Brand',w.schaden,auto.kaputt,!!w.brand);
 console.log("TEST Rapier",JSON.stringify(phys.stats),phys.anzahl());if(!phys.stats.splitter||phys.anzahl())throw Error("Trümmer");return {test,n,ems,ruf:delta,schaden:w.schaden,brand:!!w.brand,hp:g.hp,gier:w.gier};
 });
 console.log(JSON.stringify(r),fehler);assert.equal(r.test.length,2);for(const t of r.test){assert.ok(t.vor<1);assert.equal(t.nach,1);assert.equal(t.drin,false);assert.ok(t.spieler[2]<t.z-.55)}
 assert.ok(r.n>0&&r.ems&&r.ruf<0);assert.ok(r.hp<220&&r.brand&&r.schaden===100&&Math.abs(r.gier)>.01);assert.deepEqual(fehler,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
