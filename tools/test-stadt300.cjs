const test=require('node:test'),assert=require('node:assert/strict'),T=require('three'),{CITY_DYNAMIK:D}=require('../dynamik224.js');
require('../bergung300.js');
const V=(...a)=>new T.Vector3(...a);
function welt(){
 const szene=new T.Scene(),coll=new Set(),haeuser=[0,16.3,70].map(x=>{
 const m=new T.Mesh(new T.BoxGeometry(16,21,12),new T.MeshStandardMaterial({name:'Glas'}));m.position.set(x,10.5,0);szene.add(m);
 const koll={x0:x-8,x1:x+8,z0:-6,z1:6,h:21};coll.add(koll);return {x,z:0,w:16,d:12,h:21,koll,m};
 });
 const d=D.stadt(T,{szene,seed:42,haeuser,modell:h=>h.m,frei(){},details(){},alarm(){},sicht(){},spar:()=>true,add:c=>coll.add(c),entferne:c=>coll.delete(c),einsturz(){},trifft:()=>1,boden:()=>0});
 return {d,coll,szene};
}
test('Zwei unabhängige Eingänge, feste Mitte, zweite Seite, Wiederaufbau',()=>{
 let data;global.localStorage={getItem:()=>data,setItem:(_,s)=>data=s};
 try{
 const {d,coll}=welt();
 d.treffer(V(-5,1,6));d.treffer(V(5,1,6));d.treffer(V(-8,1,0));
 assert.equal(d.zonen(0).length,3);
 const innen=x=>[...coll].some(c=>c.x0<x&&c.x1>x&&c.z1>5&&c.y0<1&&c.h>1);
 assert.ok(innen(0)&&!innen(-5)&&!innen(5));
 d.strahl(V(0,10,6),3);
 const nach=welt();nach.d.laden();assert.equal(nach.d.zonen(0).length,3);assert.equal(nach.d.flecken.size,1);
 nach.szene.updateMatrixWorld(true);
 assert.ok(new T.Raycaster(V(0,10,8),V(0,0,-1),0,5).intersectObjects(nach.szene.children,true).length>0);
 }finally{delete global.localStorage}
});
test('Nachbar nimmt zeitversetzt Schaden, entferntes Haus bleibt stehen',()=>{
 const {d}=welt();for(let i=0;i<4;i++)d.treffer(V(6,1,6));
 assert.equal(d.liste.has(1),false);
 for(let j=0;j<90;j++)d.takt(1/60);
 assert.equal(d.liste.get(1)?.stufe,1);assert.equal(d.liste.has(2),false);
});
test('Elektrik, Stillstand, Einsatz, Löschende und Abtransport',()=>{
 let zug=0,weg=0,knall=0;
 const u={liste:[]},szene=new T.Scene(),c={mesh:new T.Group(),typ:{laenge:4.4}},w={schaden:0};
 const s=global.CITY_BERGUNG300(T,{masse:()=>1,funken(){},unfall:()=>u,schreck(){},rufen(){zug++;return {}},explosion(){knall++},imAuto:()=>false,abholen(){weg++},szene});
 const hit=()=>s.profil(c,w,V(0,1,0),1,'speer');
 hit();assert.equal(w.schaden,21);assert.ok(w.strom>0&&!c.kaputt);hit();hit();hit();assert.ok(c.kaputt&&w.schaden<85);
 hit();s.brand(c,w,V());s.brand(c,w,V());assert.equal(u.liste.length,1);s.takt(.1);assert.equal(zug,1);
 hit();w.brand300.t=5;w.brand300.brand=.8;s.takt(.1);s.takt(.1);assert.equal(knall,1);
 w.brand300.aus=true;for(let i=0;i<200;i++)s.takt(.1);
 assert.equal(weg,1);assert.equal(s.einsatz.size,0);assert.equal(szene.children.length,0);
});
