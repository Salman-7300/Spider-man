const test=require('node:test'),assert=require('node:assert/strict'),T=require('three'),{CITY_DYNAMIK:D}=require('../dynamik224.js');
const V=(...a)=>new T.Vector3(...a);
test('Durchbruch schneidet Geometrie, UVs und Kollision und bleibt im selben Stadtplan erhalten',()=>{
 const alt=global.localStorage;
 try{
 let saved;
 global.localStorage={getItem:()=>saved,setItem:(_,s)=>saved=s};
 function ort(seed){
  const szene=new T.Scene(),m=new T.Mesh(new T.BoxGeometry(10,12,10),new T.MeshBasicMaterial({side:T.DoubleSide}));
  m.position.y=6;szene.add(m);
  const koll={x0:-5,x1:5,z0:-5,z1:5,h:12},teile=new Set([koll]);
  const stadt=D.stadt(T,{szene,seed,haeuser:[{x:0,z:0,w:10,d:10,h:12,koll}],modell:()=>m,
   frei(){},details(){},alarm(){},sicht(){},spar:()=>true,add:c=>teile.add(c),entferne:c=>teile.delete(c)});
  stadt.laden();m.updateMatrixWorld();
  const ray=x=>new T.Raycaster(V(x,1,7),V(0,0,-1),0,4).intersectObject(m).length;
  return {stadt,teile,m,ray};
 }
 const a=ort(1);assert.ok(a.ray(0));for(let i=1;i<=3;i++)assert.equal(a.stadt.treffer(V(0,1,5)).stufe,i);
 for(const q of [a,ort(1)]){
  assert.equal(q.ray(0),0);assert.ok(q.ray(4));assert.ok(q.m.geometry.attributes.uv.array.every(Number.isFinite));
  assert.equal([...q.teile].some(c=>c.x0<0&&c.x1>0&&c.z1>4&&c.y0<2),false);
  assert.ok(q.stadt.flugteile.length<=18);
 }
 assert.equal(ort(2).stadt.liste.size,0);
 const stand=JSON.parse(saved);
 const ort1=stand.stellen[0];
 assert.ok(Number.isFinite(ort1.zeit279));
 /* 3.13: Die Stadt baut wieder auf. Nach zehn Minuten Pause ist das Loch noch da, nach zwanzig nicht mehr. */
 ort1.zeit279-=600000;saved=JSON.stringify(stand);
 assert.equal(ort(1).stadt.liste.get(0).stufe,3);
 ort1.zeit279-=601000;saved=JSON.stringify(stand);
 assert.ok(ort(1).ray(0));assert.equal(ort(1).stadt.liste.size,0);

 }finally{global.localStorage=alt}
});
test('Schneller Splitter bleibt vor einer dünnen Wand',()=>{
 const p=V(0,2,0),v=V(100,0,0);D.flug(p,v,.04,.05,()=>.25,()=>0);assert.ok(p.x<1&&v.x<0);
});
test('Abriss – Nachbeben lässt sich überspringen, durch Deckung abfangen oder mit dem Netz abbrechen',()=>{
 const window={};require('node:vm').runInNewContext(require('fs').readFileSync(require.resolve('../abriss.js'),'utf8'),{window});
 const player={pos:V(4,0,0),onGround:true,vel:V()};let sum=0,frei=1;
 const S=window.CITY_ABRISS(T,{player,szene:new T.Scene(),ring(){},ruck(){},klang(){},popupWelt(){},trifft:()=>frei,verletze:d=>sum+=d});
 const e={pos:V(),facing:0};S.beginne(e);
 function welle(){e.kran.beben={t:.01,ort:V(),r:6};S.fuehrt(e,.02)}
 welle();assert.equal(sum,9);player.onGround=false;welle();player.onGround=true;frei=.2;welle();assert.equal(sum,9);
 e.kran.z='steckt';e.kran.dauer=1;e.kran.beben={};assert.ok(S.netz(e));assert.equal(e.kran.beben,null);
});
test('Stützenbruch öffnet Obergeschoss, lässt Trümmer zur Ruhe kommen und alarmiert nur einmal',()=>{
 const scene=new T.Scene(),m=new T.Mesh(new T.BoxGeometry(12,21,12),new T.MeshBasicMaterial());
 m.position.y=10.5;scene.add(m);
 const koll={x0:-6,x1:6,z0:-6,z1:6,h:21},world=new Set([koll]);let alarms=0;
 const d=D.stadt(T,{szene:scene,seed:7,haeuser:[{x:0,z:0,w:12,d:12,h:21,koll}],modell:()=>m,
   frei(){},details(){},alarm(){},sicht(){},spar:()=>true,add:c=>world.add(c),entferne:c=>world.delete(c),
   einsturz:()=>alarms++,trifft:()=>1,boden:()=>0});
 const hit=()=>d.treffer(V(0,1,6)),solid=()=>[...world].some(c=>c.x0<0&&c.x1>0&&c.z1>5&&c.y0<8&&c.h>8);
 hit();hit();hit();assert.ok(solid());assert.equal(hit().stufe,4);assert.ok(!solid());hit();
 assert.ok([...d.liste.values()][0].gruppe.children.some(m=>m.isInstancedMesh&&m.count===12));assert.equal(alarms,1);assert.equal(d.stuerze.length,1);
 for(let i=0;i<180;i++)d.takt(1/60);
 assert.equal(d.stuerze.length,0);assert.equal(d.flugteile.length,0);
});
test('Abriss kündigt den letzten Schlag einmal an und kann noch unterbrochen werden',()=>{
 const window={};require('node:vm').runInNewContext(require('fs').readFileSync(require.resolve('../abriss.js'),'utf8'),{window});
 const player={pos:V(4,0,0),onGround:true,vel:V()};let rings=0;
 const S=window.CITY_ABRISS(T,{player,szene:new T.Scene(),ring(){rings++},ruck(){},klang(){},leiste(){},zeit:()=>1,popupWelt(){}});
 const e={pos:V(),facing:0,vel:V(),visual:{root:new T.Group(),play(){}}};S.beginne(e);
 S.wand={x:1,y:2,z:0,a:0};Object.assign(e.kran,{z:'hausHolt',noch:1,stoer:0});
 for(let i=0;i<5;i++)S.fuehrt(e,.02);
 assert.equal(rings,1);e.kran.stoer=4;S.fuehrt(e,.02);assert.equal(e.kran.z,'schwindel');
});
test('Stadthaus verliert Dach und Kollision, Schaden übersteht einen Neustart',()=>{
 const original=global.localStorage;
 let speicher,alarme=0;
 global.localStorage={getItem:()=>speicher,setItem:(k,v)=>speicher=v};
 function haus(){
  const szene=new T.Scene(),m=new T.Mesh(new T.BoxGeometry(12,21,12),new T.MeshBasicMaterial());
  m.position.y=10.5;szene.add(m);
  const koll={x0:-6,x1:6,z0:-6,z1:6,h:21},world=new Set([koll]);
  const d=D.stadt(T,{szene,seed:10,haeuser:[{x:0,z:0,w:12,d:12,h:21,koll}],modell:()=>m,
    frei(){},details(){},alarm(){},sicht(){},spar:()=>true,add:c=>world.add(c),entferne:c=>world.delete(c),
    einsturz:()=>alarme++,trifft:()=>1,boden:()=>0});
  d.laden();return {d,world,m};
 }
 try{
  const a=haus();for(let i=0;i<6;i++)a.d.treffer(V(0,1,6));
  for(let i=0;i<250;i++)a.d.takt(1/60);
  for(const {d,world,m} of [a,haus()]){
   assert.equal(d.liste.get(0).stufe,5);assert.equal(d.stuerze.length,0);
   // Schuttberg nach Hausgröße, höchstens Mauerecken ragen höher heraus
   assert.ok([...world].every(c=>c.h<=4.2));assert.ok([...world].some(c=>c.h>1&&c.x0<0&&c.x1>0));
   assert.equal(m.geometry.index.count,0);
  }
  assert.equal(alarme,2);
 }finally{global.localStorage=original}
});
test('Turmkern trägt länger als die Außenstützen, Basis bleibt stehen',()=>{
 for(const basis268 of [true,false]){
  const szene=new T.Scene(),m=new T.Mesh(new T.BoxGeometry(12,65,12),new T.MeshBasicMaterial());
  m.position.y=32.5;szene.add(m);
  const koll={x0:-6,x1:6,z0:-6,z1:6,h:65},world=new Set([koll]);
  const d=D.stadt(T,{szene,seed:10,haeuser:[{x:0,z:0,w:12,d:12,h:65,modell:'Turm_1',basis268,koll}],modell:()=>m,
    frei(){},details(){},alarm(){},sicht(){},spar:()=>true,add:c=>world.add(c),entferne:c=>world.delete(c),
    einsturz(){},trifft:()=>1,boden:()=>0});
  for(let i=0;i<6;i++)d.treffer(V(0,1,6));
  assert.equal(d.liste.get(0).stufe,4);
  for(let i=0;i<5;i++)d.treffer(V(0,1,6));
  assert.equal(d.liste.get(0).stufe,basis268?4:5);
  /* Seit 3.14 kippt ein Hochhaus als Block, das dauert etwas länger */
  for(let i=0;i<600;i++)d.takt(1/60);
  assert.equal(d.stuerze.length,0);
  assert.equal([...world].some(c=>c.h>9),basis268);
 }
});
for(const [material,limit] of [['Glas',1],['Ziegel',3],['Beton',5],['Stahl',9],['Holz',2]]){
 test('Kobalt trifft '+material+' im vierten Stock ohne Fundamentschaden',()=>{
   const scene=new T.Scene(),wall=new T.Mesh(new T.BoxGeometry(12,21,12),new T.MeshStandardMaterial({name:material}));
   wall.position.y=10.5;scene.add(wall);wall.updateMatrixWorld();
   const koll={x0:-6,x1:6,z0:-6,z1:6,h:21};
   const stadt=D.stadt(T,{szene:scene,haeuser:[{x:0,z:0,w:12,d:12,h:21,koll}],modell:()=>wall,
     frei(){},details(){},sicht(){},spar:()=>true,trifft:()=>1,boden:()=>0});
   const fest=(x,y)=>new T.Raycaster(V(x,y,7),V(0,0,-1),0,3).intersectObject(wall).length>0;
   assert.ok(fest(0,13));
   for(let j=1;j<limit;j++)assert.equal(stadt.strahl(V(0,13,6)).stufe,0);
   assert.ok(fest(0,13));
   assert.equal(stadt.strahl(V(0,13,6)).stufe,1);
   assert.ok(!fest(0,13)&&fest(1.7,13)&&fest(0,2));
   for(let j=0;j<35;j++)stadt.strahl(V(0,13,6));
   assert.equal(stadt.liste.size,0);assert.equal(stadt.flecken.size,1);
   assert.ok(stadt.flugteile.length<=18);
   assert.ok(wall.geometry.attributes.uv.array.every(Number.isFinite));
   assert.equal(stadt.strahl(V(0,30,6)),undefined);
   for(let j=0;j<170;j++)stadt.takt(1/60);
   assert.equal(stadt.flugteile.length,0);
 });
}
test('3.14: Der schnelle Schnitt nimmt genau so viel weg wie vorher, ob am Stück kopiert oder verdichtet',()=>{
 const T=require('three'),{schneide}=require('../dynamik224.js').CITY_DYNAMIK;let s=11;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 const flaeche=g=>{const A=g.attributes.position,I=g.index?g.index.array:null,n=I?I.length:A.count;let F=0;const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();for(let i=0;i<n;i+=3){const q=j=>I?I[i+j]:i+j;a.fromBufferAttribute(A,q(0));b.fromBufferAttribute(A,q(1));c.fromBufferAttribute(A,q(2));F+=b.sub(a).cross(c.sub(a)).length()/2}return F};
 for(let r=0;r<12;r++){const n=300,P=new Float32Array(n*9).map((v,i)=>rnd()*20),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));
  if(r%2){/* große gemeinsame Punktliste, davon nur ein Zehntel benutzt */g.setIndex(Array.from({length:90},(_,i)=>i*3))}
  const b={x0:4,x1:13,y0:3,y1:12,z0:5,z1:14},ganz=flaeche(g),a=new T.Mesh(g.clone()),i=new T.Mesh(g.clone());a.updateMatrixWorld();i.updateMatrixWorld();assert.equal(schneide(T,a,b),true);assert.equal(schneide(T,i,b,true),true);
  assert.ok(Math.abs(flaeche(a.geometry)+flaeche(i.geometry)-ganz)<ganz*1e-4,'außen + innen = ganz');const V=new T.Vector3(),A=i.geometry.attributes.position,I=i.geometry.index.array;for(const q of I){V.fromBufferAttribute(A,q);assert.ok(V.x>3.99&&V.x<13.01&&V.y>2.99&&V.y<12.01&&V.z>4.99&&V.z<14.01)}}
});
