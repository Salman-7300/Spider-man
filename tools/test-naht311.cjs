/* Löcher eines Hauses übereck und nebeneinander verbinden (3.11) */
const test=require('node:test'),assert=require('node:assert/strict'),T=require('three'),D=require('../dynamik224.js').CITY_DYNAMIK;
const V=(...a)=>new T.Vector3(...a);
function stadt(){
 const h={x:0,z:0,w:20,d:20,h:30,koll:{x0:-10,x1:10,z0:-10,z1:10,h:30}},m=new T.Mesh(new T.BoxGeometry(20,30,20,20,30,20),new T.MeshStandardMaterial());m.position.y=15;m.updateMatrixWorld(true);m.userData.bauten=[0];
 global.localStorage={getItem:()=>null,setItem(){}};const koll=[h.koll];
 const S=D.stadt(T,{szene:new T.Scene(),seed:1,haeuser:[h],fassaden:[m],modell:()=>null,frei(){},add:c=>koll.push(c),entferne:c=>{const i=koll.indexOf(c);if(i>=0)koll.splice(i,1)},boden:()=>0,trifft:()=>1,sicht(){},details(){},spar:()=>false,alarm(){},klirr(){}});
 return {S,h,koll};
}
/* Sichtlinie gegen alle aufrechten Flächen der Räume */
function frei(S,von,nach){
 const g=new T.Group();for(const z of S.zonen(0))g.add(z.gruppe);g.updateMatrixWorld(true);const d=nach.clone().sub(von),l=d.length();let n=0;const M=new T.Matrix4(),p=V(),q=new T.Quaternion(),s=V(),b=new T.Box3(),R=new T.Ray(von,d.normalize()),hit=V();
 g.traverse(m=>{if(!m.isInstancedMesh||m.geometry.type!=='BoxGeometry')return;for(let j=0;j<m.count;j++){m.getMatrixAt(j,M);M.decompose(p,q,s);if(Math.abs(q.w)<.9999||s.y<1.1||Math.min(s.x,s.z)>.36||Math.max(s.x,s.z)<.9)continue;b.setFromCenterAndSize(p,s);if(R.intersectBox(b,hit)&&hit.distanceTo(von)<l)n++}});
 for(const z of S.zonen(0))g.remove(z.gruppe);return n;
}
const brich=(S,x,z,n=3)=>{let r;for(let k=0;k<n;k++)r=S.treffer(V(x,1.4,z),1);return r};
test('Vorne und an der Seite aufgebrochen: Man sieht durch die Hausecke hindurch',()=>{
 const {S}=stadt();brich(S,6.6,10);const quer=()=>frei(S,V(6.2,1.3,13),V(13,1.3,6.2));assert.ok(quer()>0,'ohne Seitenloch steht die Wand');
 brich(S,10,6.6);assert.equal(S.zonen(0).length,2);assert.equal(quer(),0,'Wand steht noch in der Sicht');
 /* der Rest des Raums bleibt geschlossen */
 assert.ok(frei(S,V(6.2,1.3,8),V(-9,1.3,8))>0);assert.ok(frei(S,V(8,1.3,6),V(8,1.3,-9))>0);
});
test('Auch wenn erst die eine und später die andere Seite größer wird',()=>{
 const {S}=stadt();brich(S,10,6.6,1);brich(S,6.6,10,2);brich(S,10,6.6,2);brich(S,6.6,10,1);assert.ok(S.zonen(0).every(z=>z.stufe===3));assert.equal(frei(S,V(6.2,1.3,13),V(13,1.3,6.2)),0);
});
test('Zwei Löcher nebeneinander auf derselben Seite werden ein Raum',()=>{
 const {S}=stadt();brich(S,4,10);brich(S,-.8,10);assert.equal(S.zonen(0).length,2);assert.equal(frei(S,V(4,1.3,8),V(-1,1.3,8)),0);
});
test('Löcher weit auseinander bleiben getrennte Räume',()=>{
 const {S}=stadt();brich(S,-6,10);const n=S.zonen(0)[0].gruppe.children.length;brich(S,10,-6);assert.equal(S.zonen(0).length,2);assert.equal(S.zonen(0).find(z=>z.seite==='z1').gruppe.children.length,n);
});
test('An der Hausecke bleibt genau ein Pfeiler, auch nach weiteren Treffern',()=>{
 const {S}=stadt();brich(S,6.6,10,2);brich(S,10,6.6,2);brich(S,6.6,10,1);brich(S,10,6.6,1);let n=0;for(const z of S.zonen(0))for(const g of z.gruppe.children)if(/^Eckpfeiler/.test(g.name))n++;assert.equal(n,1);
});
test('Alle Maße bleiben gültig, nichts wird doppelt oder unendlich',()=>{
 const {S}=stadt();brich(S,6.6,10);brich(S,10,6.6);brich(S,2,-10);brich(S,-10,3);const M=new T.Matrix4();let n=0;for(const z of S.zonen(0))z.gruppe.traverse(m=>{if(!m.isInstancedMesh)return;for(let j=0;j<m.count;j++){m.getMatrixAt(j,M);assert.ok(M.elements.every(Number.isFinite));n++}});assert.ok(n>200&&n<4000,n);
});
test('Ein Haus hat auf allen Seiten dieselben Geschosse',()=>{const {S}=stadt();brich(S,6.6,10);brich(S,10,6.6);const [a,b]=S.zonen(0);assert.deepEqual(a.boeden,b.boeden)});
