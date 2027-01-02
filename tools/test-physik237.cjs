const {test}=require('node:test'),assert=require('node:assert/strict'),T=require('three');
require('../physik237');
const init=import('../vendor/rapier-0.17.3.js').then(async R=>{await R.init();return R});
const v=(...a)=>new T.Vector3(...a);
test('Rapier überträgt den Impuls des Wurfs auf die zweite Kapsel',async()=>{
 const p=CITY_PHYSIK237.simulation(await init);
 const a={pos:v(),vel:v(10,0,0)},b={pos:v(.72,0,0),vel:v()};
 for(let i=0;i<4;i++)p.wurf(a,1/60,[a,b]);
 assert.ok(a.vel.x<10&&b.vel.x>0&&b.vel.x<=8);
 assert.ok(a.pos.x<b.pos.x);
});
test('Trümmer drehen sich, treffen den Boden und werden abgeräumt',async()=>{
 const p=CITY_PHYSIK237.simulation(await init);
 const f={r:.18,t:0,m:new T.Object3D(),v:v(.8,0,0)};
 f.m.position.set(0,2,0);
 for(let i=0;i<125;i++){p.takt(1/60,[f],{boden:()=>0,trifft:()=>1},[]);f.t+=1/60}
 assert.ok(f.m.position.y>.03&&f.m.position.y<.3);
 assert.ok(Math.abs(f.m.quaternion.w)<.9999);
 assert.equal(p.anzahl(),1);p.entfernen(f);assert.equal(p.anzahl(),0);
});
