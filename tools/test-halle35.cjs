const test=require('node:test'),assert=require('node:assert/strict'),T=require('three'),{CITY_DYNAMIK:D}=require('../dynamik224.js');
const V=(...a)=>new T.Vector3(...a);
function welt(){
 const szene=new T.Scene(),coll=new Set(),m=new T.Group(),teile=[];
 const box=(x,y,z,w,h,d)=>{const a=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial());a.position.set(x,y,z);m.add(a)};
 box(0,15,0,9,16,8);
 for(const x of [-4,4,-1.44,1.44])for(const z of Math.abs(x)>2?[-2.6,-1.32,1.22,3.46]:[1.22,3.46]){
   box(x,3.5,z,.4,7,.35);
   teile.push({komp:teile.length,x0:x-.2,x1:x+.2,z0:z-.175,z1:z+.175,h:7,y0:-1});
 }
 const koll={x0:-4.5,x1:4.5,z0:-4,z1:4,h:23,boden:{raster:{},teile,yDecke:7}};
 const h={x:0,z:0,w:9,h:23,d:8,koll,m};
 szene.add(m);coll.add(koll);
 const d=D.stadt(T,{szene,seed:42,haeuser:[h],modell:h=>h.m,frei(){},details(){},alarm(){},sicht(){},spar:()=>true,add:c=>coll.add(c),entferne:c=>coll.delete(c),einsturz(){},trifft:()=>1,boden:()=>0});
 return {d,h,coll,szene};
}
test('Offener Gang, keine Laserkulisse, reale Säule und Kollision fallen gemeinsam weg',()=>{
 const {d,h,coll}=welt();
 assert.equal(d.strahl(V(0,2,4),50),undefined);assert.equal(d.flecken.size,0);
 const q=V(4,2,3.46);
 d.strahl(q,4);assert.equal(h.koll.boden.teile.length,12);
 d.strahl(q,6);assert.equal(h.koll.boden.teile.length,11);assert.ok(coll.has(h.koll));
 h.m.updateMatrixWorld(true);assert.equal(new T.Raycaster(V(4,2,5),V(0,0,-1),0,2).intersectObject(h.m,true).length,0);
});
for(const a of [-1,1])test('Fallrichtung '+a,()=>{
 const {d,h}=welt();
 for(const z of [3.46,1.22,-1.32])d.treffer(V(a*4,.4,z),3);
 const stand=d.liste.get(0);
 assert.equal(stand?.stufe,5,JSON.stringify(d.bilanz(h)));assert.ok(stand.richtung.x*a>.7);
 const oben=stand.gruppe.children.filter(m=>m.isGroup&&m.name==='Etage').at(-1);
 for(let i=0;i<210;i++)d.takt(1/60);
 assert.ok(oben.position.x*a>1);assert.ok(oben.rotation.z*a<0);
});
test('Laden bewahrt echte Bruchstellen und ignoriert alte Raumkästen',()=>{
 let data;global.localStorage={getItem:()=>data,setItem:(_,s)=>data=s};
 try{const {d}=welt();d.treffer(V(4,.3,1.22),3);
 const x=JSON.parse(data);x.stellen=[{i:0,seite:'z1',mid:2,stufe:3}];data=JSON.stringify(x);
 const n=welt();n.d.laden();assert.equal(n.h.koll.boden.teile.length,11);assert.equal(n.d.liste.size,0)
 }finally{delete global.localStorage}
});
test('Ein zerstörtes Möbelset kann nicht mehr getroffen werden',()=>{
 const {d,h}=welt();delete h.koll.boden;
 const r=d.treffer(V(0,1,4),2);
 assert.ok(r.moebel.length>0);
 const m=r.moebel[0],p=m.position.clone(),nr=m.userData.satz;
 assert.equal(d.moebelStrahl(p,p,1,()=>.2),.2);
 const geprueft=()=>{const l=new Set();d.moebelStrahl(p,p,1,(a,b,k)=>(l.add(k),1));return r.moebel.filter(x=>l.has(x.userData.kasten35))};
 assert.ok(geprueft().includes(m));
 for(let k=0;k<6&&m.visible;k++)d.strahl(p,1);
 assert.ok(!m.visible);
 // Das ganze Möbel ist weg, die anderen im Raum stehen noch
 assert.ok(geprueft().every(x=>x.userData.satz!==nr));assert.ok(geprueft().length>0);
});
test('Gegenüberliegende Beschädigungen halten die Mitte zunächst stabil',()=>{
 const {d,h}=welt();
 for(const x of [-4,4])d.treffer(V(x,1,3.46),3);
 assert.equal(d.liste.size,0);assert.ok(Math.abs(d.bilanz(h).richtung.x)<1e-5);
 assert.equal(h.koll.boden.teile.length,10);
});
test('Haus mit geschlossener Fassade kippt zum beschädigten Feld, Trümmer lösen Kontakte aus',()=>{
 for(const a of [-1,1]){
 const {h,szene}=welt();delete h.koll.boden;
 const kontakt=[];
 const d=D.stadt(T,{szene,seed:42,haeuser:[h],modell:h=>h.m,frei(){},details(){},alarm(){},sicht(){},spar:()=>true,add(){},entferne(){},einsturz(){},trifft:()=>1,boden:()=>0,platte35:p=>kontakt.push(p)});
 for(let j=0;j<7;j++)d.treffer(V(a*4.5,1,0));
 assert.ok(d.liste.get(0)?.richtung.x*a>.9);
 for(let j=0;j<240;j++)d.takt(1/60);
 assert.ok(kontakt.length>0&&kontakt.every(v=>v.y<1.3));
 }
});
