/* Hausecken, Standfestigkeit und Wiederaufbau (3.13) */
const test=require('node:test'),assert=require('node:assert/strict'),T=require('three'),D=require('../dynamik224.js').CITY_DYNAMIK,B=require('../bauhof313.js');
const V=(...a)=>new T.Vector3(...a);
/* Zwei Haeuser, deren Waende in einem gemeinsamen Netz stecken, wie die Kacheln der Stadt */
function stadt(o={}){
 const H=[{x:0,z:0,w:12,d:12,h:24},{x:60,z:0,w:12,d:12,h:24}];for(const h of H)h.koll={x0:h.x-6,x1:h.x+6,z0:-6,z1:6,h:h.h};
 const teile=H.map(h=>{const g=new T.BoxGeometry(12,24,12,12,24,12).toNonIndexed();g.translate(h.x,12,0);return g}),P=[],N=[],U=[];for(const g of teile){P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);U.push(...g.attributes.uv.array)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
 const m=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide}));m.updateMatrixWorld(true);m.userData.bauten=[0,1];
 const koll=H.map(h=>h.koll);let text=o.text||null;global.localStorage={getItem:()=>text,setItem:(k,v)=>{text=v}};
 const S=D.stadt(T,{szene:new T.Scene(),seed:1,haeuser:H,fassaden:[m],modell:()=>null,frei(){},add:c=>{if(!koll.includes(c))koll.push(c)},entferne:c=>{const i=koll.indexOf(c);if(i>=0)koll.splice(i,1)},boden:()=>0,trifft:()=>1,details(){},sicht(){},alarm(){},spar:()=>false,
  bruchRaus313:c=>{for(const k of koll.slice())if(k!==c&&k.bau===c&&k.bruch224)koll.splice(koll.indexOf(k),1)},rein313:c=>{if(!koll.includes(c))koll.push(c)}});
 return {S,H,m,g,koll,text:()=>text};
}
const brich=(S,x,z,n)=>{for(let k=0;k<n;k++)S.treffer(V(x,1.4,z),1)};
const offen=(m,von,zu)=>{const d=zu.clone().sub(von);return new T.Raycaster(von,d.clone().normalize(),0,d.length()).intersectObject(m,false).length===0};
test('Beide Seiten neben einer Hausecke offen: Die Ecke bricht, mit Kollision',()=>{
 const {S,m,koll}=stadt();brich(S,2.4,6,4);assert.equal(S.ecken313.size,0,'eine Seite allein reicht nicht');assert.equal(offen(m,V(5.9,1.5,9),V(5.9,1.5,5)),false);
 brich(S,6,2.4,4);assert.deepEqual([...S.ecken313.keys()],['0x1z1']);assert.ok(offen(m,V(5.9,1.5,9),V(5.9,1.5,5)));assert.ok(offen(m,V(9,1.5,5.9),V(5,1.5,5.9)));
 assert.equal(koll.some(k=>k!==undefined&&5.7>k.x0&&5.7<k.x1&&5.7>k.z0&&5.7<k.z1&&(k.y0??-1)<1.5&&k.h>1.5),false,'kein unsichtbarer Pfeiler');
 /* weiter oben steht die Ecke noch */assert.equal(offen(m,V(5.9,18,9),V(5.9,18,5)),false);
});
test('Raeume stehen nie vor der Fassade, auch wenn das Loch bis an die Ecke waechst',()=>{
 const {S}=stadt();brich(S,4.1,6,4);const z=S.zonen(0)[0],M=new T.Matrix4(),p=V(),q=new T.Quaternion(),s=V();assert.equal(z.stufe,4);
 z.gruppe.traverse(m=>{if(!m.isInstancedMesh||m.name!=='Raum')return;for(let j=0;j<m.count;j++){m.getMatrixAt(j,M);M.decompose(p,q,s);if(s.y<1.4||Math.abs(q.w)<.999)continue;assert.ok(p.x+s.x/2<6.02&&p.x-s.x/2>-6.02&&p.z+s.z/2<6.2,`Wand bei ${p.x.toFixed(2)} ${p.z.toFixed(2)}`)}});
});
test('Zimmerwaende halten auf',()=>{
 const {S,koll}=stadt();brich(S,0,6,3);const w=koll.filter(k=>k.innen313);S.treffer(V(6,1.4,-2),1);S.treffer(V(6,1.4,-2),1);
 for(const k of koll.filter(k=>k.innen313)){assert.ok(k.x1>k.x0&&k.z1>k.z0&&k.h>1.5);assert.ok(k.x0>-6.3&&k.x1<6.3&&k.z0>-6.3&&k.z1<6.3)}assert.ok(Array.isArray(w));
});
test('Rundum aufgerissen faellt das Haus, auch ohne zehn Treffer auf dieselbe Stelle',()=>{
 const {S}=stadt();assert.equal(S.standfest(0).anteil,1);let vor=1,n=0;
 for(const [x,z] of [[0,6],[6,0],[-6,0],[0,-6]]){for(let k=0;k<4&&!S.wanken.length;k++){brich(S,x,z,1);n++}if(S.wanken.length)break;const s=S.standfest(0);assert.ok(s.anteil<vor,'jede offene Seite schwaecht');vor=s.anteil}
 assert.ok(S.wanken.length===1,'Warnung');assert.ok(n>=7&&n<=16,'Treffer: '+n);assert.notEqual(S.liste.get(0).stufe,5);for(let i=0;i<400;i++)S.takt(1/60);assert.equal(S.liste.get(0).stufe,5);
});
test('Eine offene Seite allein wirft kein Haus um',()=>{
 const {S}=stadt();brich(S,0,6,3);const s=S.standfest(0);assert.ok(s.anteil>.7&&s.exz<.5);assert.equal(S.wanken.length,0);assert.ok(s.schub.z>.05&&Math.abs(s.schub.x)<.02,'schiebt zur offenen Seite');
});
test('Heilen stellt Netz und Kollision genau wieder her, der kaputte Nachbar bleibt kaputt',()=>{
 const {S,H,m,g,koll}=stadt();brich(S,0,6,3);brich(S,60,6,3);S.strahl(V(0,12,6),1,0,2);assert.notEqual(m.geometry,g);assert.equal(offen(m,V(60,1.5,9),V(60,1.5,5)),true);
 assert.equal(S.brueche(0).art,2);assert.ok(S.brueche(0).seiten.z1);assert.equal(S.heile(0),true);
 assert.equal(S.brueche(0).art,0);assert.equal(offen(m,V(0,1.5,9),V(0,1.5,5)),false);assert.equal(offen(m,V(60,1.5,9),V(60,1.5,5)),true,'Nachbar');assert.ok(koll.includes(H[0].koll));assert.ok(!koll.includes(H[1].koll));assert.equal(koll.filter(k=>k.bau===H[0].koll&&k.bruch224).length,0);
 assert.equal(S.heile(1),true);assert.equal(m.geometry,g,'das urspruengliche Netz');assert.deepEqual(koll.map(k=>H.findIndex(h=>h.koll===k)).sort(),[0,1]);
 /* und danach geht es wieder kaputt */brich(S,0,6,2);assert.equal(S.liste.get(0).stufe,2);
});
test('Auch ein eingestuerztes Haus steht wieder',()=>{
 const {S,H,m,g,koll}=stadt();for(const [x,z] of [[0,6],[6,0],[-6,0],[0,-6]])brich(S,x,z,4);assert.equal(S.heile(0),false,'nicht mitten im Einsturz');for(let i=0;i<900;i++)S.takt(1/60);assert.equal(S.brueche(0).art,3);
 const l=S.heile(0,true);assert.ok(Array.isArray(l)&&l.length);for(const f of l)f();for(let i=0;i<200;i++)S.takt(1/60);assert.equal(S.brueche(0).art,0);for(let i=1;i<2;i++)if(S.brueche(i).art)S.heile(i);assert.equal(m.geometry,g);assert.ok(koll.includes(H[0].koll));
});
test('Ecken ueberstehen das Speichern',()=>{
 const a=stadt();brich(a.S,2.4,6,4);brich(a.S,6,2.4,4);assert.equal(a.S.ecken313.size,1);const b=stadt({text:a.text()});b.S.laden();assert.deepEqual([...b.S.ecken313.keys()],['0x1z1']);assert.ok(offen(b.m,V(5.7,1.5,9),V(5.7,1.5,5)));
});
test('Zeitplan: Schutt weg, Geruest hoch, arbeiten, abbauen',()=>{
 const P=B.plan(3,38);assert.deepEqual(['raeumen','auf','arbeit','ab','fertig'],[1,P.raeumen+1,P.raeumen+P.auf+1,P.raeumen+P.auf+P.arbeit+1,P.ganz+1].map(t=>B.phase(P,t).ph));assert.ok(P.ganz<75);assert.equal(B.plan(2,8).raeumen,0);
 const G=B.geruest(0,8,9);assert.ok(G.hoch>=9);assert.ok(G.K.every(k=>k.t>=-.01&&k.t<=8.01&&k.y>0));const f=G.P.reduce((s,p)=>s+p.b*p.h,0);assert.ok(f>=8*9,'Plane deckt alles ab');
});
test('Der Bautrupp wartet Ruhe ab, macht Platz fuer den Helden und baut dann fertig',()=>{
 const {S,H}=stadt(),held=V(0,0,40);let kampf=false;const add=[],A=B(T,{szene:new T.Scene(),stadt:S,haeuser:()=>H,spieler:()=>held,add:k=>add.push(k),raus:k=>{const i=add.indexOf(k);if(i>=0)add.splice(i,1)},kampf:()=>kampf,sichtbar:()=>true});
 brich(S,0,6,3);A.bruch(0);const lauf=(s)=>{for(let t=0;t<s;t+=.1)A.takt(.1)};lauf(100);assert.equal(A.stellen.length,0,'zu frueh');lauf(40);assert.equal(A.stellen.length,1);lauf(12);assert.ok(add.length>0,'Geruest hat Kollision');
 /* ein neuer Treffer wirft das Geruest um */S.treffer(V(0,1.4,6),1);A.bruch(0);assert.equal(A.stellen.length,0);assert.equal(add.length,0);
 kampf=true;lauf(200);assert.equal(A.stellen.length,0,'nicht im Kampf');kampf=false;held.set(0,0,9);lauf(200);assert.equal(A.stellen.length,0,'Held steht davor');held.set(0,0,40);lauf(90);assert.equal(A.stellen.length,0);assert.equal(A.zaehler.gebaut,1);assert.equal(S.brueche(0).art,0);assert.equal(add.length,0);
});
test('Weit weg wird ohne Geruest repariert',()=>{
 const {S,H}=stadt(),A=B(T,{szene:new T.Scene(),stadt:S,haeuser:()=>H,spieler:()=>V(0,0,400),add(){},raus(){},sichtbar:()=>false});brich(S,0,6,3);A.bruch(0);for(let t=0;t<140;t+=.1)A.takt(.1);assert.equal(S.brueche(0).art,0);assert.equal(A.zaehler.still,1);
});
