const {test}=require('node:test'),assert=require('node:assert/strict'),T=require('three');
global.window=global;
require('../physik237');
require('../sturz');
const init=import('../vendor/rapier-0.17.3.js').then(async R=>{await R.init();return R});
function start(engine,ko244=true,aktiv246=false,aufprall){
 const root=new T.Group(),bones={};
 function add(name,parent,x,y,z=0){
   const b=new T.Bone();bones[name]=b;(bones[parent]||root).add(b);b.position.set(x,y,z);
 }
 add('hips',null,0,.98);add('spine','hips',0,.1);add('spine1','spine',0,.1);add('spine2','spine1',0,.1);
 add('neck','spine2',0,.2);add('head','neck',0,.11);
 for(const side of ['left','right']){
  const s=side==='left'?-1:1;
  add(side+'shoulder','spine2',s*.06,.155);add(side+'arm',side+'shoulder',s*.135,0);
  add(side+'forearm',side+'arm',s*.056,-.27,-.055);add(side+'hand',side+'forearm',s*.03,-.21,.13);
  add(side+'upleg','hips',s*.109,-.05);add(side+'leg',side+'upleg',0,-.418,.06);add(side+'foot',side+'leg',0,-.422,-.054);
 }
 global.CITY_PHYSIK237.welt=engine;
 const car={};const api=CITY_STURZ(T,{aufprall,boden:()=>0,waende:()=>[{auto276:car,x0:-4,x1:4,y0:0,h:4,z0:2,z1:3}]});
 return [api,api.start(bones,root,{ko244,aktiv246,x:0,z:1,blick:0,art:'brust',vx:1,vy:1,vz:3,stoss:2,hoch:1,dreh:1})];
}
test('K.O. mit 23 Körpern, Gelenken, Wandkontakt und Bodenruhe',async()=>{
 const [api,s]=start(CITY_PHYSIK237.simulation(await init));
 assert.equal(s.rig244.rot.length,23);
 const lengths=s.rig244.links.map(({i})=>s.p[i].distanceTo(s.p[i+1]));
 let impact=0;
 for(let j=0;j<251;j++){
   if(api.schritt(s,1/60)==='auf')impact++;
   assert.ok(s.rapier244);
   for(const p of s.p)assert.ok(Number.isFinite(p.x+p.y+p.z)&&p.y>-.025&&p.z<2.1);
   if(s.rig244)s.rig244.links.forEach(({i},k)=>assert.ok(Math.abs(s.p[i].distanceTo(s.p[i+1])-lengths[k])<.045));
   for(const b of Object.values(s.kn))assert.ok(Math.abs(b.quaternion.length()-1)<.001);
 }
 assert.equal(impact,1);assert.equal(s.still,true);assert.equal(s.rig244,null);
});
test('Zwei Slots, Punktmodell bei Überlauf, Aufstehen und fehlendem WASM',async()=>{
 const engine=CITY_PHYSIK237.simulation(await init),[api,s]=start(engine);
 start(engine);start(engine);
 api.schritt(s,1/60);assert.equal(s.rapier244,false);
 for(const [a,q] of [start(engine,false),start(null)]){
   assert.ok(!q.rig244);assert.ok(a.schritt(q,1/60));
 }
});
test('Nicht tödlicher Sturz aktiviert 18 Gelenkmotoren, bleibt endlich und löst die Welt',async()=>{
 const [api,s]=start(CITY_PHYSIK237.simulation(await init),true,true);
 assert.equal(s.rig244.motoren,18);
 for(let i=0;i<260;i++){
   api.schritt(s,1/60);
   assert.ok(s.rapier244 && s.p.every(p=>Number.isFinite(p.lengthSq())&&p.y>-.2));
 }
 assert.ok(s.still && !s.rig244);
});
test('Gleichzeitige Stürze teilen einen Takt und werden separat abgeräumt',async()=>{
 const engine=CITY_PHYSIK237.simulation(await init);
 const [a,x]=start(engine),[b,y]=start(engine);
 assert.equal(engine.anzahl254(),2);
 for(let i=0;i<12;i++){
   engine.bild254();a.schritt(x,1/60);b.schritt(y,1/60);
   assert.ok(x.rapier244&&y.rapier244&&x.p[0].distanceTo(y.p[0])<3);
 }
 assert.ok(x.p[0].distanceTo(y.p[0])>.05);
 x.rig244.ende();assert.equal(engine.anzahl254(),1);
 engine.bild254();b.schritt(y,1/60);assert.ok(y.rapier244);y.rig244.ende();assert.equal(engine.anzahl254(),0);
});
test('Stützphase reagiert auf Fußkontakt und Hüftgeschwindigkeit',async()=>{
 const [a,x]=start(CITY_PHYSIK237.simulation(await init),true,true);
 for(let i=0;i<45;i++){
   a.schritt(x,1/60);
   const v=x.balance264;
   assert.ok(v.drift>=0&&v.drift<=1&&v.brace>=0&&v.brace<=1);
   assert.ok(!v.stand||v.support);
 }
 x.rig244?.ende();
});
test('Fahrzeug erhält nur einen Stoß pro Sturz trotz mehrerer Körperkontakte',async()=>{
 const hits=[];
 const [api,s]=start(CITY_PHYSIK237.simulation(await init),true,false,(car,q,k)=>hits.push([q,k]));
 for(let i=0;i<120;i++)api.schritt(s,1/60);
 assert.equal(hits.length,1);assert.ok(hits[0][0].z>1.5&&hits[0][1]>0);
 s.rig244?.ende();
});
