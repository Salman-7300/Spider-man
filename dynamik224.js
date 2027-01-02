/* Dynamische Stadt. Die Szene und die Kollisionswelt teilen dieselbe Schnittbox. */
(function(root){
'use strict';
const axes=['x','y','z'];
const B39=(typeof window!=='undefined'&&window.CITY_BRUCH39)||(typeof require==='function'?require('./bruch39.js'):null);
const F314=(typeof window!=='undefined'&&window.CITY_EINSTURZ314)||(typeof require==='function'?require('./einsturz314.js'):null);
const N311=(typeof window!=='undefined'&&window.CITY_NAHT311)||(typeof require==='function'?require('./naht311.js').CITY_NAHT311:null);
function teile(c,b){
 const rest={...c}, out=[];
 for(const a of axes){
  const lo=a+'0',hi=a+'1';
  if(c[lo]>=b[hi]||b[lo]>=c[hi])return [c];
  if(rest[lo]<b[lo]){out.push({...rest,[hi]:b[lo]});rest[lo]=b[lo]}
  if(rest[hi]>b[hi]){out.push({...rest,[lo]:b[hi]});rest[hi]=b[hi]}
 }
 return out;
}
// Segment statt Punkt. Auch schnelle Splitter können schmale Wände treffen.
function flug(p,v,dt,r,treffer,boden){
 v.y-=19*dt;
 const ziel=p.clone().addScaledVector(v,dt);
 let t=treffer(p,ziel), y=boden(ziel.x,ziel.z,p.y+.1)+r;
 if(ziel.y<=y && v.y<0){
  const u=Math.max(0,(p.y-y)/(p.y-ziel.y));
  if(u<=t){p.lerp(ziel,u);p.y=y;v.y*=-.27;v.x*=.61;v.z*=.61;return Math.abs(v.y)>.68}
 }
 if(t<1){p.lerp(ziel,Math.max(0,t-.02));v.x*=-.25;v.z*=-.25;v.y*=.62;return t>.001}
 p.copy(ziel);return true;
}
/* Welche Punkte sind schon übernommen? Ein Feld für alle Netze: 23 Kacheln je 330 000 Punkte wären sonst 30 MB Abfall je Treffer */
let SCHON=new Int32Array(0);
function schneide(T,m,b,innen=false){
 const g=m.geometry,attr=g.attributes,idx=g.index?.array,P=attr.position;
 if(!P||m.isInstancedMesh||m.isSkinnedMesh)return false;
 m.updateWorldMatrix(true,false);
 const inv=m.matrixWorld.clone().invert();
 const min=new T.Vector3(b.x0,b.y0,b.z0),max=new T.Vector3(b.x1,b.y1,b.z1);
 if(!g.boundingBox)g.computeBoundingBox();
 const nah=new T.Box3(min,max).applyMatrix4(inv);
 if(!g.boundingBox.intersectsBox(nah))return false;
 // Fast alle Dreiecke liegen weit weg vom Schnitt. Sie scheiden vorab an der lokalen Kiste
 // aus, ohne Vektoren und Matrizen. Der genaue Test unten bleibt unverändert.
 const A=nah.expandByScalar(.002).min,B=nah.max;
 const roh=!P.isInterleavedBufferAttribute&&!P.normalized&&P.itemSize===3?P.array:null;
 const alle=g.groups.length?g.groups:[{start:0,count:idx?.length??P.count,materialIndex:0}];
 /* Ein Durchgang sucht die nahen Dreiecke. Alles dazwischen wird unten am Stück kopiert (große Kacheln, viele Schnitte:
    vorher ging jedes Dreieck einzeln durch zwei Prüfungen, der erste Treffer an einem Haus kostete so bis zu 300 ms). */
 let nahe=null;
 if(roh){
  nahe=alle.map(()=>[]);let da=false;const x0=A.x,x1=B.x,y0=A.y,y1=B.y,z0=A.z,z1=B.z;
  for(let w=0;w<alle.length;w++){
   const gr=alle[w],N=nahe[w];
   for(let j=gr.start,e=gr.start+gr.count;j<e;j+=3){
    let i=j,k=j+1,l=j+2;if(idx){i=idx[i];k=idx[k];l=idx[l]}i*=3;k*=3;l*=3;
    let p=roh[i],q=roh[k],r=roh[l];if(p<x0&&q<x0&&r<x0||p>x1&&q>x1&&r>x1)continue;
    p=roh[i+2];q=roh[k+2];r=roh[l+2];if(p<z0&&q<z0&&r<z0||p>z1&&q>z1&&r>z1)continue;
    p=roh[i+1];q=roh[k+1];r=roh[l+1];if(p<y0&&q<y0&&r<y0||p>y1&&q>y1&&r>y1)continue;
    N.push(j);
   }
   if(N.length)da=true;
  }
  if(!da)return false;
 }
 // Originalindizes bleiben für alle vollständig intakten Dreiecke erhalten.
 let neu=new Uint32Array(alle.reduce((n,gr)=>n+gr.count,0)+1024),n=0;
 const drei=(a,b,c)=>{if(n+3>neu.length){const x=new Uint32Array(neu.length*2);x.set(neu);neu=x}neu[n++]=a;neu[n++]=b;neu[n++]=c};
 /* Unberührte Dreiecke von a bis b am Stück übernehmen */
 const strecke=(a,b)=>{const l=b-a;if(l<=0)return;if(n+l>neu.length){const x=new Uint32Array(Math.max(neu.length*2,n+l));x.set(neu);neu=x}if(idx)neu.set(idx.subarray(a,b),n);else for(let i=0;i<l;i++)neu[n+i]=a+i;n+=l};
 let gNr=0;
 const zusatz=[],gruppen=[],v=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 let anders=false;
 const emit=(poly)=>{
  if(poly.length<3)return;
  const start=P.count+zusatz.length;
  zusatz.push(...poly);
  for(let i=2;i<poly.length;i++)drei(start,start+i-1,start+i);
 };
 // Additional oblique clipping planes in facade coordinates. Keep UV interpolation.
 const glatt=[];for(let k=0;k<6;k++){const a=k>>1,w=k%2?-1:1;glatt.push(a===0?w:0,a===1?w:0,a===2?w:0,-b[axes[a]+(k%2)]*w)}
 const ebenen=Array.from({length:6},(_,k)=>{
   const a=k>>1,grenze=b[axes[a]+(k%2)],sign=k%2?-1:1;
   return p=>(p[a]-grenze)*sign;
 });
 if(b.form){
   const {t,mitte,y,w,h}=b.form,ix=t==='x'?0:2;
   for(let j=0;j<11;j++){
     const winkel=j*Math.PI*2/11+.17,nx=Math.cos(winkel)/w,ny=Math.sin(winkel)/h;
     const rand=.88+.09*Math.sin(j*39+mitte);
     ebenen.push(p=>rand-(p[ix]-mitte)*nx-(p[1]-y)*ny);glatt.push(ix?0:-nx,-ny,ix?-nx:0,rand+mitte*nx+y*ny);
   }
 }
 /* Ganz außerhalb einer Ebene (1), ganz innerhalb aller (-1) oder wirklich durchgeschnitten (0)? Die meisten kleinen
    Teile (Fensterrahmen, Gitter) sind eines der ersten beiden und brauchen gar keinen Schnitt. */
 const lage=()=>{
  let drin=true;const p=v[0],q=v[1],r=v[2];
  for(let k=0;k<glatt.length;k+=4){
   const x=glatt[k],y=glatt[k+1],z=glatt[k+2],c=glatt[k+3],d=x*p.x+y*p.y+z*p.z+c,e=x*q.x+y*q.y+z*q.z+c,f=x*r.x+y*r.y+z*r.z+c;
   if(d<=0&&e<=0&&f<=0)return 1;if(d<0||e<0||f<0)drin=false;
  }
  return drin?-1:0;
 };
 const lerp=(a,c,u)=>a.map((n,i)=>n+(c[i]-n)*u);
 for(const gr of alle){
  const start=n,N=nahe?nahe[gNr++]:null,ende=gr.start+gr.count;let ab0=gr.start;
  for(let u=0,j=N?N[0]:gr.start;N?u<N.length:j<ende;j=N?N[++u]:j+3){
   if(N){if(!innen)strecke(ab0,j);ab0=j+3}
   const ia=idx?idx[j]:j,ib=idx?idx[j+1]:j+1,ic=idx?idx[j+2]:j+2;
   v[0].fromBufferAttribute(P,ia).applyMatrix4(m.matrixWorld);
   v[1].fromBufferAttribute(P,ib).applyMatrix4(m.matrixWorld);
   v[2].fromBufferAttribute(P,ic).applyMatrix4(m.matrixWorld);
   let frei=false;
   for(const a of axes)if(Math.max(v[0][a],v[1][a],v[2][a])<=b[a+'0']||Math.min(v[0][a],v[1][a],v[2][a])>=b[a+'1']){frei=true;break}
   if(frei){if(!innen)drei(ia,ib,ic);continue}
   const wo=lage();if(wo>0){if(!innen)drei(ia,ib,ic);continue}
   anders=true;if(wo<0){if(innen)drei(ia,ib,ic);continue}
   // Weltposition und baryzentrische Gewichte auch für Texturen und Farben.
   let poly=v.map((q,i)=>[q.x,q.y,q.z,ia,ib,ic,+(i===0),+(i===1),+(i===2)]);
   for(const abstand of ebenen){
    if(!poly.length)break;
    const drin=[],draussen=[];
    let h=poly.at(-1),d=abstand(h);
    for(const f of poly){
     const e=abstand(f);
     if((d<0)!==(e<0)){const schnitt=lerp(h,f,d/(d-e));drin.push(schnitt);draussen.push(schnitt)}
     (e<0?draussen:drin).push(f);d=e;h=f;
    }
    if(!innen)emit(draussen);poly=drin;
   }
   if(innen)emit(poly);
  }
  if(N&&!innen)strecke(ab0,ende);
  if(g.groups.length)gruppen.push({start,count:n-start,materialIndex:gr.materialIndex});
 }
 if(!anders)return false;
 const h=new T.BufferGeometry();
 /* Gehören fast alle Punkte ohnehin zu diesem Netz, bleiben sie stehen, wo sie sind: kopieren am Stück, neue Ecken hinten dran */
 const dicht=!innen&&P.count<=n*1.2&&Object.values(attr).every(A=>!A.isInterleavedBufferAttribute);
 if(dicht){
  const ges=P.count+zusatz.length;
  for(const [name,A] of Object.entries(attr)){
   const s=A.itemSize,src=A.array,buf=new src.constructor(ges*s);buf.set(src.length>P.count*s?src.subarray(0,P.count*s):src);let o=P.count*s;
   for(const w of zusatz){const x=w[3]*s,y=w[4]*s,z=w[5]*s;for(let j=0;j<s;j++)buf[o++]=src[x+j]*w[6]+src[y+j]*w[7]+src[z+j]*w[8]}
   h.setAttribute(name,new T.BufferAttribute(buf,s,A.normalized));
  }
  h.setIndex(new T.BufferAttribute(ges>65535?neu.slice(0,n):new Uint16Array(neu.subarray(0,n)),1));h.groups=gruppen;
  if(g.boundingSphere){h.boundingSphere=g.boundingSphere.clone();h.boundingBox=g.boundingBox.clone()}else h.computeBoundingSphere();
  h.userData.schnitt=true;schneide.merke?.(m,g,b);m.geometry=h;if(g.userData.schnitt)g.dispose();return true;
 }
 const liste=new Uint32Array(Math.min(n,P.count+zusatz.length));
 if(SCHON.length<P.count+zusatz.length)SCHON=new Int32Array(P.count+zusatz.length+4096);const map=SCHON;
 // Kacheln teilen oft große Attribute. Nur die benutzten Punkte übernehmen.
 let menge=0;
 for(let j=0;j<n;j++){
  const id=neu[j];if(!map[id]){liste[menge++]=id;map[id]=menge}
  neu[j]=map[id]-1;
 }
 const ids=liste.subarray(0,menge);for(let e=0;e<menge;e++)map[ids[e]]=0;      // leer fürs nächste Netz
 for(const [name,A] of Object.entries(attr)){
  const s=A.itemSize,src=A.array,buf=new src.constructor(ids.length*s);
  const weite=A.isInterleavedBufferAttribute?A.data.stride:s,ab=A.isInterleavedBufferAttribute?A.offset:0;
  let o=0;
  for(let e=0;e<menge;e++){
   const id=ids[e];
   if(id<P.count){
    /* Zusammenhängende Punkte am Stück kopieren */
    if(weite===s){let f=e;while(f+1<menge&&ids[f+1]===ids[f]+1&&ids[f+1]<P.count)f++;if(f-e>15){buf.set(src.subarray(id*s,(id+f-e+1)*s),o);o+=(f-e+1)*s;e=f;continue}}
    for(let j=0,q=id*weite+ab;j<s;j++)buf[o++]=src[q++];continue;
   }
   const w=zusatz[id-P.count],x=w[3]*weite+ab,y=w[4]*weite+ab,z=w[5]*weite+ab;
   for(let j=0;j<s;j++)buf[o++]=src[x+j]*w[6]+src[y+j]*w[7]+src[z+j]*w[8];
  }
  h.setAttribute(name,new T.BufferAttribute(buf,s,A.normalized));
 }
 h.setIndex(new T.BufferAttribute(menge>65535?neu.slice(0,n):new Uint16Array(neu.subarray(0,n)),1));h.groups=gruppen;
 /* Beim Wegschneiden wird nichts größer: Hüllen eines schon einmal geschnittenen Netzes gelten weiter */
 if(!innen&&g.userData.schnitt&&g.boundingSphere){h.boundingSphere=g.boundingSphere.clone();h.boundingBox=g.boundingBox.clone()}else h.computeBoundingSphere();
 h.userData.schnitt=true;
 if(!innen)schneide.merke?.(m,g,b);
 m.geometry=h;if(!innen&&g.userData.schnitt)g.dispose();return true;
}
function stadt(T,o){
 const V=(...a)=>new T.Vector3(...a),trupp=new T.Group(),liste=new Map(),flugteile=[],stuerze=[],raeumung314=[];
 trupp.name='Einsatzstellen';o.szene.add(trupp);
 const stein=new T.DodecahedronGeometry(1),beton=new T.MeshStandardMaterial({color:0x80766b,roughness:.97});
 const kasten=new T.BoxGeometry(),innen=new T.MeshStandardMaterial({color:0x504943,roughness:.96});
 const stahl=new T.MeshStandardMaterial({color:0x49382f,metalness:.6,roughness:.56});
 const schluessel='city_swing_bauschaeden_v1',NAHT=N311?.(T,{teile,kasten,stein,get raum(){return matRaum},spar:()=>o.spar?.()});
 /* Echte Läden hinter den Schaufenstern (laden313.js) */
 const offenTeile=new Map();
 /* Wiederaufbau (bauhof313.js): Zu jedem Netz merken, wie es heil aussah und welches Haus welchen Schnitt hineingemacht hat.
    Viele Netze gehören mehreren Häusern. Beim Reparieren wird das heile Netz genommen und nur neu geschnitten, was noch kaputt ist. */
 let arbeit=-1;const heil=new Map();
 schneide.merke=(m,g,b)=>{
   if(arbeit<0)return;let e=heil.get(m);
   if(!e){const u=m.userData;heil.set(m,e={g,voll:u.voll,marken:u.marken,L:u.L,l:[]})}
   e.l.push({i:arbeit,b:{...b,form:b.form&&{...b.form}}});
 };
 const fuer=(i,f)=>{const vor=arbeit;arbeit=i;try{return f()}finally{arbeit=vor}};
 const schnitt=(i,m,b)=>fuer(i,()=>schneide(T,m,b));
 /* 3.14: Fensterrahmen, Gitter, Schilder und Markisen hängen in bis zu dreißig Stadtkacheln. Alle im selben Bild zu schneiden
    gab beim ersten Treffer einen Ruck. Die Scheibe und die Wand gehen sofort auf, der Rest folgt in den nächsten Bildern
    unter dem Staub: je Bild rund 7 ms. Wer ein Haus heilt oder einstürzen lässt, arbeitet den Rest vorher ab. */
 const nachschnitt=[];
 const details=(i,b,sofort=false)=>{
   const l=sofort?null:o.detailListe?.(b);if(!l){fuer(i,()=>o.details(b));return}
   fuer(i,()=>l.shift()());for(const f of l)nachschnitt.push({i,f});
 };
 const schneideNach=(ms=1e9,i=-1)=>{
   if(!nachschnitt.length)return;const t=performance.now();
   if(i>=0){for(let j=0;j<nachschnitt.length;)if(nachschnitt[j].i===i){const [q]=nachschnitt.splice(j,1);fuer(q.i,q.f)}else j++;return}
   if(nachschnitt.length>90)ms=Math.max(ms,12);
   do{const q=nachschnitt.shift();fuer(q.i,q.f)}while(nachschnitt.length&&performance.now()-t<ms);
 };
 const LAD=o.laden313?.(T,{haeuser:o.haeuser,szene:trupp,schneide:(m,b)=>schneide(T,m,b),moebelStoff:f=>moebelStoff(f),zerstoert:i=>liste.get(i)?.stufe===5,
   scheibeWeg:(b,L)=>fuer(L.i,()=>o.laeden313?.(b)),
   raumFrei:(b,L,einzeln)=>{const h=o.haeuser[L.i],l=haut(h,L.i).map(m=>()=>{if(schnitt(L.i,m,b))o.frei(m)});
     /* Beim Öffnen muss alles weg sein, bevor das Bild von der Scheibe kommt, sonst steht dahinter eine Wand: eigene Schritte statt Nachschnitt */
     const d=o.detailListe?.(b);if(d)while(d.length){const q=d.splice(0,3);l.push(()=>fuer(L.i,()=>{for(const f of q)f()}))}else l.push(()=>details(L.i,b));
     if(einzeln)return l;for(const f of l)f()},
   tuerArt:q=>o.tuerArt314?.(q)||{t:1,f:[.12,.12,.12],s:[.7,.6,.35]},klingel:(p,L)=>o.klingel314?.(p,L),
   /* Der Besuch ist vorbei: Ist sonst nichts kaputt, wird aus dem Laden wieder ein Bild */
   zumachen:L=>{const i=L.i;if(brueche(i).art||LAD.zu(i).some(q=>LAD.offen.has(q.nr)&&!LAD.unversehrt(q))){L.bleibt=true;return}if(!schliess314.some(e=>e.i===i)){const l=heile(i,true);if(l)schliess314.push({i,l})}},
   begehbar:(L,boxen)=>begehbar(L.i,boxen),bruch:(L,alt)=>ladenBruch(L,null,1,alt),
   hallenkasten:(L,r)=>o.haeuser[L.i].koll.boden.teile.push({...r,offen:[true,true,true,true],fass:[false,false,false,false],laden313:true}),
   koerper:L=>{const c=o.haeuser[L.i].koll;if(liste.get(L.i)?.stufe!==5)for(const k of L.koerper)o.add({...k,bau:c,bruch224:true})}})||null;
 /** Schneidet Kästen aus der Kollision eines Hauses, ohne dass es dafür eine Bruchstelle braucht */
 function begehbar(i,boxen){
   const c=o.haeuser[i].koll;if(liste.get(i)?.stufe===5)return;
   /* Häuser auf Säulen und mit Arkaden prüfen unten eigene Quader */
   if(c.boden){
     c.boden.heil313=c.boden.heil313||c.boden.teile.slice();
     for(const b of boxen)c.boden.teile=c.boden.teile.flatMap(p=>{const {h:y1,...w}=p,r=teile({...w,y1},b);return r.length===1&&r[0].x0===p.x0&&r[0].x1===p.x1&&r[0].z0===p.z0&&r[0].z1===p.z1&&r[0].y0===p.y0&&r[0].y1===p.h?[p]:r.map(({y1,...q})=>({...q,h:y1,offen:[true,true,true,true],fass:[false,false,false,false]}))});
     o.sicht(c);return;
   }
   const alt=offenTeile.get(i)||liste.get(i)?.teile||[c];
   for(const q of alt)o.entferne(q);
   let reste=alt.map(q=>({x0:q.x0,x1:q.x1,z0:q.z0,z1:q.z1,y0:q.y0??-1,y1:q.h}));for(const b of boxen)reste=reste.flatMap(r=>teile(r,b));
   const neu=reste.map(({y1,...p})=>({...p,h:y1,bau:c,bruch224:true}));for(const q of neu)o.add(q);
   offenTeile.set(i,neu);for(const z of zonen(i))z.teile=neu;o.sicht(c);
 }
 /* Bruch in einer Ladenfront unter einem Haus auf Säulen: Front, Schild und Steine, das Haus selbst bleibt heil */
 function ladenBruch(L,q,k,alt){
   const e=LAD.bruch(L,q,k,alt);if(!e)return null;
   const {a,t,n}=L,{b,l,u,stufe}=e,h=o.haeuser[L.i],S=stoffe(h),bo=h.koll.boden,y1=b.y1,F=b.form;details(L.i,b);
   if(!L.halle)for(const m of haut(h,L.i))if(schnitt(L.i,m,{...b,y1:Math.min(y1,bo.yDecke-.06)}))o.frei(m);
   if(L.schutt)trupp.remove(L.schutt);
   const g=L.schutt=new T.Group();g.name='Ladenbruch';trupp.add(g);const je=new Map();
   const stueck=(geo,f,y,d,sx,sy,sz,mat,rot)=>{_o.position.set(0,y,0);_o.position[t]=f;_o.position[a]=L.rand+n*d;_o.scale.set(a==='x'?sz:sx,sy,a==='x'?sx:sz);_o.rotation.set(...rot);_o.updateMatrix();const key=geo.uuid+mat.uuid;if(!je.has(key))je.set(key,{geo,mat,m:[]});je.get(key).m.push(_o.matrix.clone())};
   const N=22+stufe*4;
   L.holz=L.holz||o.laden313Farben?.(L.q.laden,L.q)?.map(c=>new T.MeshStandardMaterial({color:c,roughness:.7}))||[S.beton,S.innen];
   for(let j=0;j<N;j++){
     const phi=-.29+(Math.PI+.58)*j/(N-1),dx=Math.cos(phi)*F.w,dy=Math.sin(phi)*F.h;let w=Math.min((u-l)*.5/Math.max(.001,Math.abs(dx)),dy>0?(y1-F.y)/dy:(F.y-.15)/-dy);
     for(let i=0;i<11;i++){const c=Math.cos(phi-(i*Math.PI*2/11+.17));if(c>0)w=Math.min(w,(.88+.09*Math.sin(i*39+F.mitte))/c)}
     const r=(.08+.10*Math.abs(Math.sin(j*13)))*Math.sqrt(stufe),f=F.mitte+dx*w,y=F.y+dy*w,roll=Math.sin(j*5.1)*1.3;
     /* Die Front ist aus Holz und Blech: gesplitterte Bretter statt Mauersteine. Ueber dem Schild ist nichts mehr, woran sie haengen koennten. */
     if(y<L.y+L.m.H-.12)stueck(kasten,f,y,-.03,.07+r*.5,.22+r*1.5,.045,j%3?L.holz[0]:L.holz[1],a==='x'?[roll,0,0]:[0,0,roll]);
     const v=r*1.25;stueck(stein,l+(u-l)*(j*.618%1),.26+.06*Math.sin(j),.35+Math.sin(j*6.7)*.95,v,v*.62,v,j%3?S.beton:L.holz[0],[j,j*.7,j*.13]);
   }
   for(const {geo,mat,m} of je.values()){const x=new T.InstancedMesh(geo,mat,m.length);m.forEach((M,j)=>x.setMatrixAt(j,M));x.receiveShadow=true;x.frustumCulled=false;g.add(x)}
   if(alt)return e;
   const ort=V(0,1.4,0);ort[a]=L.rand;ort[t]=(l+u)/2;
   for(let j=0;j<16;j++){const p=ort.clone();p[t]=l+(u-l)*(j+.5)/16;p.y=L.y+.5+2*((j*.37)%1);splitter(p,a,n,j%2?glas:S.beton,.08+.08*Math.abs(Math.sin(j)),j)}
   o.staub268?.(ort,stufe);o.klirr?.(ort);o.alarm(ort);o.bruch313?.(L.i);speichern();return {...e,ort,laden:L};
 }
 const schliess314=[];
 /** Je Bild: Ladentüren, Besuche, und einer der Schritte beim Zumachen */
 function laeden314(dt,p,leute,ruhig){if(!LAD)return;const e=schliess314[0];if(e){e.l.shift()?.();if(!e.l.length)schliess314.shift()}else LAD.besuch(p,dt,ruhig);LAD.takt(dt,leute)}
 /* Alle Stellen mit einzelnen Möbeln: Räume hinter Brüchen und offene Läden */
 const moebelOrte=()=>[...[...liste.values()].flatMap(z=>zonen(z.i)),...(LAD?LAD.offen.values():[])];
 /* Alle offenen Räume eines Hauses zu einem vereinigen (naht311.js) */
 function verbinde(i){
   if(!NAHT)return;const h=o.haeuser[i];if(!h)return;const S=stoffe(h);
   const E=[...ecken313.values()].filter(e=>e.i===i),R=[...zonen(i).filter(z=>z.stufe<5&&z.vol),...[...flecken.values()].filter(f=>f.i===i&&f.raum311).map(f=>f.raum311)];
   NAHT.verbinde(R,S.beton,S.stahl,E.length?new Set(E.map(e=>e.sx+e.sz)):null);
   for(const e of E)for(const Z of R)NAHT.oeffne(Z,e.vol,S.beton,e.sx+e.sz);
   zimmerwaende(i,R);
 }
 /* Zimmerwände halten auf. Bis 3.12 waren sie nur gemalt: Man lief in den Ruinen durch Wände. */
 const waende313=new Map();
 function zimmerwaende(i,raeume){
   for(const k of waende313.get(i)||[])o.entferne(k);const c=o.haeuser[i].koll,rest=offenTeile.get(i)||liste.get(i)?.teile||[c],l=[];
   const drin=(x,z)=>rest.some(k=>!k.innen313&&x>k.x0-.02&&x<k.x1+.02&&z>k.z0-.02&&z<k.z1+.02&&(k.y0??-1)<1&&k.h>1.5);
   for(const Z of raeume)for(const w of NAHT.waende(Z)){
     const t=w.x1-w.x0>w.z1-w.z0?'x':'z',a=t==='x'?'z':'x',m=(w[a+'0']+w[a+'1'])/2;if(w[t+'1']-w[t+'0']<.45)continue;
     /* Steht sie schon im festen Rest des Hauses, braucht sie keine eigene Kiste */
     const p=f=>t==='x'?[w.x0+(w.x1-w.x0)*f,m]:[m,w.z0+(w.z1-w.z0)*f];if([.08,.5,.92].every(f=>drin(...p(f))))continue;
     const k={...w,y0:w.y0<.6?-1:w.y0,h:w.y1};delete k.y1;k[a+'0']=m-.13;k[a+'1']=m+.13;
     const da=l.find(q=>q.t313===t&&Math.abs((q[a+'0']+q[a+'1'])/2-m)<.3&&q[t+'0']<k[t+'1']+.1&&q[t+'1']>k[t+'0']-.1);
     if(da){da[t+'0']=Math.min(da[t+'0'],k[t+'0']);da[t+'1']=Math.max(da[t+'1'],k[t+'1']);da.h=Math.max(da.h,k.h);continue}
     l.push({...k,t313:t,bau:c,bruch224:true,innen313:true,keinKlettern:true});
   }
   for(const k of l)o.add(k);waende313.set(i,l);
 }
 /* ---------- Hausecken 3.13 ----------
    Bis 3.12 endete jedes Loch kurz vor der Ecke, und der Eckpfeiler blieb immer stehen. Jetzt bricht er,
    wenn beide Seiten daneben offen sind oder wenn man die Ecke selbst oft genug trifft. */
 const ecken313=new Map(),ecktreffer=new Map();
 const eckName=(i,sx,sz)=>i+sx+sz;
 /* Abstand des nächsten offenen Lochs dieser Seite zur Ecke, und wie hoch es ist */
 function nebenEcke(i,seite,t,ende){
   const c=o.haeuser[i].koll;let best=null;
   for(const z of zonen(i)){if(z.seite!==seite||z.stufe<2||z.stufe>4)continue;const d=ende==='0'?z.b[t+'0']-c[t+'0']:c[t+'1']-z.b[t+'1'],rest=z.lager[ende==='0'?0:3];if(!best||d<best.d)best={z,d,rest,hoch:z.b.y1}}
   return best;
 }
 function eckBruch(i,sx,sz,alt){
   const key=eckName(i,sx,sz);if(ecken313.has(key)||liste.get(i)?.stufe===5)return null;
   const h=o.haeuser[i],c=h.koll;if(c.boden)return null;
   /* Steht dort Wand an Wand ein Nachbar, gibt es keine freie Ecke */
   const ax=c[sx]+(sx==='x1'?.5:-.5),az=c[sz]+(sz==='z1'?.5:-.5);if(o.haeuser.some(b=>b!==h&&b.koll&&(ax>b.koll.x0&&ax<b.koll.x1&&c[sz]>b.koll.z0-.3&&c[sz]<b.koll.z1+.3||az>b.koll.z0&&az<b.koll.z1&&c[sx]>b.koll.x0-.3&&c[sx]<b.koll.x1+.3)))return null;
   const S=stoffe(h),nx=sx==='x1'?1:-1,nz=sz==='z1'?1:-1,X=c[sx],Z=c[sz];
   const A=nebenEcke(i,sx,'z',sz[1]),B=nebenEcke(i,sz,'x',sx[1]);
   const hoch=alt?.hoch||Math.min(c.h-1.2,Math.max(3.4,Math.min(7.2,Math.min(A?.hoch??4.6,B?.hoch??4.6)*.72)));
   /* So weit reicht der Bruch an jeder Wand: bis ins nächste Loch hinein, sonst gut einen Meter */
   const wz=Math.max(1.25,Math.min(2.7,(A?A.d:0)+.55)),wx=Math.max(1.25,Math.min(2.7,(B?B.d:0)+.55));
   const kasten_=(fx,fz,y0,y1)=>({x0:nx>0?X-wx*fx:X-2.4,x1:nx>0?X+2.4:X+wx*fx,z0:nz>0?Z-wz*fz:Z-2.4,z1:nz>0?Z+2.4:Z+wz*fz,y0,y1});
   const zk=j=>{const v=Math.sin(i*12.7+j*7.3+(nx>0?3:0)+(nz>0?5:0))*.5+.5;return v};
   const lagen=[[1,1,-1.1,hoch*.46],[.84+.1*zk(1),.80+.12*zk(2),hoch*.46,hoch*.72],[.52+.14*zk(3),.55+.12*zk(4),hoch*.72,hoch*.90],[.26+.1*zk(5),.24+.1*zk(6),hoch*.90,hoch]].map(l=>kasten_(...l));
   const netze=haut(h,i);for(const b of lagen){for(const m of netze)if(schnitt(i,m,b))o.frei(m);details(i,b);o.schnitt39?.(h,b)}
   begehbar(i,lagen.map(b=>({...b})));
   const g=new T.Group();g.name='Eckbruch';trupp.add(g);const je=new Map();
   const stueck=(geo,x,y,z,sx_,sy,sz_,mat,rot)=>{_o.position.set(x,y,z);_o.scale.set(sx_,sy,sz_);_o.rotation.set(...rot);_o.updateMatrix();const k=geo.uuid+mat.uuid;if(!je.has(k))je.set(k,{geo,mat,m:[]});je.get(k).m.push(_o.matrix.clone())};
   const spar=o.spar(),dicht=spar?.62:.36;
   /* Wo das Nachbarloch in dieser Höhe schon bis hierher reicht, ist keine Wand mehr, an der Steine hängen könnten */
   const frei=(N,t,rand,y)=>{if(!N)return 99;const F=N.z.b.form,d=(y-F.y)/F.h;if(Math.abs(d)>=1||y>N.z.b.y1)return 99;const w=Math.min((N.z.b[t+'1']-N.z.b[t+'0'])/2,F.w*.92*Math.sqrt(1-d*d));return Math.abs(rand-F.mitte)-w};
   const wandZ=(y,w)=>frei(A,'z',Z,y)>w+.12,wandX=(y,w)=>frei(B,'x',X,y)>w+.12;
   /* Bruchkanten: an beiden Wänden die Treppe hinauf, unter der Decke der Lage waagerecht */
   lagen.forEach((b,j)=>{const ix=nx>0?b.x0:b.x1,iz=nz>0?b.z0:b.z1,y0=Math.max(.12,b.y0),N=lagen[j+1],jx=N?(nx>0?N.x0:N.x1):X,jz=N?(nz>0?N.z0:N.z1):Z;
     for(let y=y0,k=j*31;y<b.y1;y+=dicht,k++){const r=.15+.17*zk(k);if(wandX(y,Math.abs(X-ix)))stueck(stein,ix+nx*.05*Math.sin(k),y,Z-nz*(.10+.14*zk(k+9)),r*1.15,r*.85,r,k%3?S.beton:S.innen,[k,k*.7,k*.3]);if(wandZ(y,Math.abs(Z-iz)))stueck(stein,X-nx*(.10+.14*zk(k+4)),y+.12,iz+nz*.05*Math.cos(k),r,r*.8,r*1.2,k%4?S.beton:S.innen,[k*.4,k,k*.2])}
     for(let f=0,k=j*17+60;f<1;f+=dicht/Math.max(.4,Math.abs(jx-ix)),k++){const r=.14+.15*zk(k);if(wandX(b.y1+.2,Math.abs(X-ix-(jx-ix)*f)))stueck(stein,ix+(jx-ix)*f,b.y1+.02,Z-nz*.16,r,r*.7,r,S.beton,[k,k*.3,k])}
     for(let f=0,k=j*19+90;f<1;f+=dicht/Math.max(.4,Math.abs(jz-iz)),k++){const r=.14+.15*zk(k);if(wandZ(b.y1+.2,Math.abs(Z-iz-(jz-iz)*f)))stueck(stein,X-nx*.16,b.y1+.02,iz+(jz-iz)*f,r,r*.7,r,S.beton,[k,k*.3,k])}});
   /* Der abgerissene Pfeiler: Bewehrung hängt von oben, am Boden liegen seine Brocken */
   const ex=X-nx*.34,ez=Z-nz*.34;stueck(kasten,ex,hoch+.28,ez,.52,.62,.52,S.beton,[.08,.3,.06]);
   for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const k=u+v*2+9;stueck(kasten,ex+u*.19,hoch-.42,ez+v*.19,.036,1.3+.5*zk(k),.036,S.stahl,[.25*Math.sin(k*3),0,.25*Math.cos(k*5)]);stueck(kasten,ex+u*.17,.42,ez+v*.17,.036,.8+.4*zk(k+3),.036,S.stahl,[.5*Math.sin(k*2),0,.5*Math.cos(k)])}
   for(let j=0;j<(spar?12:26);j++){const w=j*2.4,d=.3+2.3*Math.sqrt((j+.5)/26),r=.14+.34*zk(j+200)*(1.3-d/3);stueck(stein,ex+Math.cos(w)*d+nx*.5,.10+r*.38,ez+Math.sin(w)*d+nz*.5,r*1.2,r*.75,r,j%4?S.beton:S.innen,[j,j*.7,j*.13])}
   for(let j=0;j<3;j++)stueck(kasten,ex+nx*(.5+j*.45),.30+.1*j,ez+nz*(1.0-j*.55),.5,.46,.9+.3*j,S.beton,[.35*Math.sin(j+1),j*1.3,.3*Math.cos(j*2)]);
   for(const {geo,mat,m} of je.values()){const x=new T.InstancedMesh(geo,mat,m.length);m.forEach((M,j)=>x.setMatrixAt(j,M));x.receiveShadow=true;x.castShadow=!spar&&geo===stein;x.matrixAutoUpdate=false;x.computeBoundingSphere?.();x.frustumCulled=false;g.add(x)}
   const e={i,sx,sz,hoch,gruppe:g,zeit:alt?.zeit||Date.now(),vol:{x0:Math.min(X-nx*wx,X+nx*1),x1:Math.max(X-nx*wx,X+nx*1),z0:Math.min(Z-nz*wz,Z+nz*1),z1:Math.max(Z-nz*wz,Z+nz*1),y0:-.2,y1:hoch*.9}};
   ecken313.set(key,e);verbinde(i);
   if(!alt){const p=V(X,1.6,Z);for(let j=0;j<12;j++)splitter(V(X-nx*.2,.6+hoch*.8*zk(j+70),Z-nz*.2),j%2?'x':'z',j%2?nx:nz,S.beton,.12+.1*zk(j+80),j);o.staub268?.(p,3);o.klang39?.('bruch',1.1,p);o.platte35?.(V(X+nx*1.3,.4,Z+nz*1.3));o.alarm(p);speichern()}
   return e;
 }
 /* Nach jedem Treffer: Ist neben einer Ecke schon alles offen? */
 function eckenPruefen(i,q,k){
   const c=o.haeuser[i].koll;if(c.boden||liste.get(i)?.stufe===5)return;
   for(const sx of ['x0','x1'])for(const sz of ['z0','z1']){
     const key=eckName(i,sx,sz);if(ecken313.has(key))continue;const d=Math.hypot(q.x-c[sx],q.z-c[sz]);if(d<2.1)ecktreffer.set(key,(ecktreffer.get(key)||0)+k);
     const A=nebenEcke(i,sx,'z',sz[1]),B=nebenEcke(i,sz,'x',sx[1]),e=ecktreffer.get(key)||0,offen=z=>z&&z.d<1.9&&z.z.stufe>=3&&z.rest<.35;
     if(offen(A)&&offen(B)||e>=4&&(A||B)||e>=3&&(offen(A)||offen(B)))eckBruch(i,sx,sz);
   }
 }
 /* ---------- Standfestigkeit 3.13 ----------
    Bis 3.12 stürzte ein Haus nur ein, wenn man immer wieder dieselbe Stelle traf. Wer es rundum aufriss, konnte es
    nicht umlegen. Jetzt zählt, wie viel vom Umfang noch trägt und ob der Rest einseitig steht.
    anteil 1 = heil, 0 = nichts trägt mehr. schub zeigt zur Seite, auf der nichts mehr steht. */
 const kannFallen=h=>!h.basis268&&(!h.aufstockung||h.aufsatz268)&&h.h>=8&&h.h<=100&&h.d<=34&&h.w<=34&&!h.koll?.boden;
 function standfest(i){
   const h=o.haeuser[i],c=h.koll,Z=zonen(i);if(Z[0]?.stufe===5)return {anteil:0,exz:0,schub:{x:0,z:0}};
   let ganz=0,traegt=0,mx=0,mz=0;const dazu=(x,z,g,w)=>{ganz+=g;traegt+=g*w;mx+=(x-h.x)*g*w;mz+=(z-h.z)*g*w};
   const wert=(s,t,p)=>{let w=1;for(const z of Z){if(z.seite!==s||p<z.b[t+'0']||p>z.b[t+'1'])continue;const k=Math.max(0,Math.min(3,Math.round((p-z.mid)/1.6+1.5)));w=Math.min(w,[1,.85,.62,.34,.06][z.stufe]*.6+.4*z.lager[k]*[1,.9,.7,.5,.2][z.stufe])}return w};
   for(const s of ['x0','x1','z0','z1']){const a=s[0],t=a==='x'?'z':'x',L=c[t+'1']-c[t+'0'],n=Math.max(4,Math.round(L/.6));for(let j=0;j<n;j++){const p=c[t+'0']+L*(j+.5)/n,w=wert(s,t,p);a==='x'?dazu(c[s],p,L/n,w):dazu(p,c[s],L/n,w)}}
   for(const sx of ['x0','x1'])for(const sz of ['z0','z1'])dazu(c[sx],c[sz],1.7,ecken313.has(eckName(i,sx,sz))?0:1);
   /* Große Löcher weiter oben schwächen das Haus ebenfalls */
   let oben=0;for(const f of flecken.values())if(f.i===i&&f.gross)oben+=Math.PI*Math.min(f.gross,4.3)**2;
   const anteil=Math.max(0,traegt/ganz-.8*oben/((h.w+h.d)*2*h.h)),sx=traegt?-mx/traegt/(h.w/2):0,sz=traegt?-mz/traegt/(h.d/2):0;
   return {anteil,exz:Math.hypot(sx,sz),schub:{x:sx,z:sz}};
 }
 const faellt=(h,s)=>s.anteil<(h.h>28?.47:.42)||s.exz>.52&&s.anteil<.72;
 /* Häuser, die gleich nachgeben: kurze Warnung, dann Einsturz */
 const wanken=[];
 function wankt(i,sekundaer){
   const h=o.haeuser[i];if(!kannFallen(h)||wanken.some(w=>w.i===i)||vorbereitung.some(v=>v.i===i)||liste.get(i)?.stufe===5)return;const s=standfest(i);
   if(!faellt(h,s)){if(s.anteil<.66)o.warnung313?.(h,s,false);return}
   wanken.push({i,h,s,t:.85+Math.min(.8,h.h/70),sekundaer,knirsch:0});o.warnung313?.(h,s,true);
 }
 /* Bruchkanten und Schutt in den Farben des Hauses, je Bauart ein Materialsatz */
 const baustoffe=new Map();
 function stoffe(h){
   const B=B39.bauart(h);
   if(!baustoffe.has(B.name)){
     const m=(c,r=.96)=>new T.MeshStandardMaterial({color:c,roughness:r});
     baustoffe.set(B.name,{B,beton:m(new T.Color(B.farben[0]).lerp(new T.Color(0x99948b),B.traeger==='holz'?.25:.6).getHex()),innen:m(new T.Color(B.farben[1]).lerp(new T.Color(0x857f76),.3).multiplyScalar(.6).getHex()),putz:m(B.putz,.94),stahl:B.traeger==='holz'?m(0x6b4a2e,.85):stahl});
   }
   return baustoffe.get(B.name);
 }
 const matRaum=new T.MeshLambertMaterial({color:0xa8a5a0}),matHell=new T.MeshBasicMaterial({color:0xffffff}),_o=new T.Object3D(),_f=new T.Color(),_q=new T.Quaternion(),NULL=new T.Matrix4().makeScale(0,0,0);
 /* Drinnen kommt nur wenig direkte Sonne an */
 matRaum.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>','reflectedLight.directDiffuse *= .34;\n#include <aomap_fragment>')};
 /* Sammelt die Kästen eines Raums und macht daraus ein bis zwei Zeichenaufrufe.
    Möbel bleiben einzeln ansprechbar: Wer sie trifft, schaltet ihre Instanz ab. */
 function einrichten(gruppe,liste39,defekt,moebel,a){
   for(const hell of [false,true]){
     const l=liste39.filter(k=>k.hell===hell);if(!l.length)continue;
     const m=new T.InstancedMesh(kasten,hell?matHell:matRaum,l.length);m.name=hell?'Raum · Licht':'Raum';m.receiveShadow=!hell;m.matrixAutoUpdate=false;
     l.forEach((k,j)=>{
       _o.position.copy(k.p);_o.scale.copy(k.s);_o.quaternion.copy(k.q||_q.identity());_o.updateMatrix();const M=_o.matrix.clone();
       let da=!k.satz||!defekt.includes(k.satz);m.setMatrixAt(j,da?M:NULL);m.setColorAt(j,_f.set(k.farbe));
       if(!k.satz)return;
       const p=k.p,r=k.s,obj={position:p,scale:r,material:hell?licht:moebelStoff(k.farbe),userData:{satz:k.satz,kasten35:{x0:p.x-r.x/2,x1:p.x+r.x/2,z0:p.z-r.z/2,z1:p.z+r.z/2,y0:p.y-r.y/2,h:p.y+r.y/2}},
         get visible(){return da},set visible(v){da=v;m.setMatrixAt(j,v?M:NULL);m.instanceMatrix.needsUpdate=true}};
       moebel.push(obj);
     });
     m.userData.saetze311=l.map(k=>k.satz||0);
     m.computeBoundingSphere?.();m.frustumCulled=false;gruppe.add(m);
   }
 }
 /* Geschosse ohne eigene Fensterdaten: alle 3,55 m */
 const STANDARD39=Array.from({length:32},(_,j)=>j*3.55);
 const moebelFarben=new Map();
 function moebelStoff(f){const k=f&0xe0e0c0;if(!moebelFarben.has(k))moebelFarben.set(k,new T.MeshStandardMaterial({color:f,roughness:.9}));return moebelFarben.get(k)}
 /* Räume eines Bruchs, Geschoss für Geschoss. ort(x,y,d) liefert die Weltstelle, tausch heißt: Breite liegt auf z. */
 function raeume39(h,i,{ort,tausch,mitte,breit,tiefe,y0,y1,satz0=0,a='x',wild=0,boeden,ab=-1}){
   const l=[],B=boeden||STANDARD39;
   for(let etage=0;etage<B.length-1&&B[etage]<y1-1.1;etage++){
     if(B[etage+1]<=y0+.02||B[etage]<ab)continue;
     const Y=B[etage],H=Math.max(2.5,Math.min(4.4,B[etage+1]-Y-(etage?.23:.35))),felder=breit>6.2?2:1,W=breit/felder;
     for(let feld=0;feld<felder;feld++){
       const cx=mitte+(feld-(felder-1)/2)*W,art=B39.raumArt(h,i,etage,feld),saetze=new Map(),unten=Y+(etage?.10:.22);
       B39.zimmer((x,y,z,w,hh,t,farbe,opt)=>{
         const e=opt||{};let d=z;
         /* Obere Decken sind vorn abgebrochen */
         if(!e.satz&&y<0&&etage&&tiefe>2.4){t*=.70;d=-tiefe+t/2}
         if(!e.satz&&y>H-.3&&tiefe>2.4){if(t>tiefe*.9){t*=.74;d=-tiefe+t/2}else if(-z<tiefe*.3)return}
         const k={p:ort(cx+x,unten+y,d),s:tausch?V(t,hh,w):V(w,hh,t),farbe,hell:!!e.hell,satz:e.satz?satz0+etage*200+feld*100+e.satz:0};
         if(k.satz){if(!saetze.has(k.satz))saetze.set(k.satz,[]);saetze.get(k.satz).push(k)}
         l.push(k);
       },art,W-.06,tiefe,H,i*13+etage*7+feld);
       /* Die Wucht hat einiges umgeworfen: ganze Möbel kippen um ihre Unterkante */
       if(wild)for(const [nr,ks] of saetze){
         const z=Math.abs(Math.sin(nr*12.9+i*3.7));if(z>wild)continue;
         const t=a==='x'?'z':'x',mitteT=ks.reduce((q,k)=>q+k.p[t],0)/ks.length,vz=Math.sin(nr*5.3)>0?1:-1,rand=Math.max(...ks.map(k=>vz*(k.p[t]-mitteT)+(t==='x'?k.s.x:k.s.z)/2)),w=vz*(.16+1.1*z/wild*(z<wild*.4?1.1:.3)),pivot=V(0,unten,0);pivot[t]=mitteT+vz*rand;
         const q=new T.Quaternion().setFromAxisAngle(V(a==='x'?1:0,0,a==='x'?0:1),t==='x'?-w:w);
         for(const k of ks){const v=k.p.clone();for(const ax of ['x','z'])if(ax!==t)pivot[ax]=v[ax];k.p=v.sub(pivot).applyQuaternion(q).add(pivot);k.q=q}
       }
     }
   }
   return l;
 }
 // World-space supports from the same connected components as body and camera collision.
 const hallen=new Map();
 function tragwerk(h){
   const b=h.koll.boden;
   if(!b?.raster)return null;
   if(hallen.has(h))return hallen.get(h);
   const p=new Map();
   for(const box of b.teile){
     if(!Number.isInteger(box.komp))continue;
     const v=p.get(box.komp)||{id:box.komp,x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity,h:0,y0:Infinity,energie:0};
     for(const a of ['x','z']){v[a+'0']=Math.min(v[a+'0'],box[a+'0']);v[a+'1']=Math.max(v[a+'1'],box[a+'1'])}
     v.h=Math.max(v.h,box.h);v.y0=Math.min(v.y0,box.y0);p.set(v.id,v);
   }
   const pfosten=[...p.values()].filter(v=>v.h>=b.yDecke-.2&&v.y0<.6&&v.x1-v.x0<h.w*.14&&v.z1-v.z0<h.d*.14);
   for(const v of pfosten){
     v.x=(v.x0+v.x1)/2;v.z=(v.z0+v.z1)/2;
     v.kapazitaet=Math.min(4.5,Math.max(3,14*(v.x1-v.x0)*(v.z1-v.z0)));
   }
   hallen.set(h,pfosten);return pfosten;
 }
 function naechste(h,q,max){
   let best;
   for(const v of tragwerk(h)||[]){
     if(v.stufe===3)continue;
     const d=Math.hypot(Math.max(0,v.x0-q.x,q.x-v.x1),Math.max(0,v.z0-q.z,q.z-v.z1));
     if(d<max){best=v;max=d}
   }
   return best;
 }
 // Approximate redistributable slab load. Failed columns transfer most to nearby columns.
 function bilanz(h){
   const alle=tragwerk(h),aus=alle.filter(v=>v.stufe===3);
   let dx=0,dz=0,spitze=0;
   for(const v of alle){
     v.last=.46+Math.min(.12,h.h/400);
     if(v.stufe===3){dx+=(v.x-h.x)/h.w;dz+=(v.z-h.z)/h.d}
   }
   for(const v of aus){
     const frei=alle.filter(w=>w.stufe!==3);
     const gew=frei.map(w=>1/(.4+(w.x-v.x)**2+(w.z-v.z)**2));
     const sum=gew.reduce((a,b)=>a+b,0);
     frei.forEach((w,j)=>w.last+=v.last*gew[j]/sum);
   }
   for(const w of alle)if(w.stufe!==3)spitze=Math.max(spitze,w.last/(1-.36*w.energie/w.kapazitaet));
   const len=Math.hypot(dx,dz),richtung=V(dx,0,dz).multiplyScalar(1/Math.max(.5,len));
   // A concentrated loss of edge supports tips the slab. Symmetric failure settles vertically.
   return {richtung,spitze,bruch:aus.length>=Math.ceil(alle.length*.5)||
     (aus.length>=3&&len>=.92&&spitze>=.81)};
 }
 function saeule(h,v,q,k,alt,sekundaer){
   const i=o.haeuser.indexOf(h),c=h.koll,b=c.boden;
   if(liste.get(i)?.stufe===5||!v||v.stufe===3||!(k>0))return null;
   v.energie=Math.min(v.kapazitaet,v.energie+k);v.zeit=alt?.zeit||Date.now();
   const stufe=v.energie>=v.kapazitaet?3:v.energie>=v.kapazitaet*.6?2:1;
   if(stufe===v.stufe){if(!alt)speichern();return v}
   v.stufe=stufe;
   const y=Math.max(1,Math.min(v.h-.85,q.y)),ort=V(v.x,y,v.z);
   v.y=y;
   if(v.gruppe)trupp.remove(v.gruppe);
   const gruppe=v.gruppe=new T.Group();trupp.add(gruppe);gruppe.name='Betonbruch';
   const breite=v.x1-v.x0,tiefe=v.z1-v.z0;
   const kerbe={x0:v.x0-.04,x1:v.x1+.04,z0:v.z0-.04,z1:v.z1+.04,y0:.37,y1:v.h-.07};
   if(stufe===2){
     const a=Math.abs(q.x-v.x)>Math.abs(q.z-v.z)?'x':'z';
     kerbe[a+(q[a]>=v[a]?'0':'1')]=v[a];kerbe.y0=y-.37;kerbe.y1=y+.36;
   }
   if(stufe>=2){
     for(const m of haut(h,i))if(fuer(i,()=>schneide(T,m,kerbe)))o.frei(m);
     o.sicht(c);
   }
   if(stufe===3){b.heil313=b.heil313||b.teile.slice();b.teile=b.teile.filter(t=>t.komp!==v.id)}
   for(let j=0;j<(stufe===3?10:5);j++){
     const a=j*2.4,r=stufe===3?.17+j*.067:.42*Math.min(breite,tiefe);
     const m=new T.Mesh(stein,beton);
     m.position.set(v.x+r*Math.sin(a),stufe===3?.32+.08*Math.sin(j):y-.31+.14*j,v.z+r*Math.cos(a));
     m.scale.setScalar(stufe===3?.19:.084);m.rotation.set(j,a,j*.2);gruppe.add(m);
   }
   for(let j=0;j<4;j++){
     const m=new T.Mesh(kasten,stufe===1?kohle:stahl);
     const rad=stufe===1?.49:.27;
     m.position.set(v.x+Math.round(Math.sin(j*Math.PI/2))*breite*rad,stufe===3?.55:y,v.z+Math.round(Math.cos(j*Math.PI/2))*tiefe*rad);
     m.scale.set(.026,stufe===3?.58:.76,.026);m.rotation[j%2?'z':'x']=stufe===1?.19:Math.sin(j*4)*.43;gruppe.add(m);
   }
   if(!alt){
     for(let j=0;j<stufe*4;j++)splitter(ort,'x',j%2?1:-1,beton,.09+j*.009,j);
     o.staub268?.(ort,stufe);o.alarm(ort);
   }
   const last=bilanz(h);
   if(last.bruch&&!alt){
     const r=last.richtung,a=Math.abs(r.x)>Math.abs(r.z)?'x':'z';
     return treffer(ort,1,null,sekundaer,{h,seite:a+(r[a]>0?'1':'0'),richtung:r});
   }
   if(!alt){o.bruch313?.(i);speichern()}
   return v;
 }
 const suche=(q,grenze=2.8)=>{
  let w=null;
  for(const h of o.haeuser){
   const c=h.koll;if(!c||h.d<6||h.w<6||h.h<8||Math.abs(q.x-h.x)>h.w/2+grenze||Math.abs(q.z-h.z)>h.d/2+grenze)continue;
   if(c.boden&&q.y<c.boden.yDecke){
     if(liste.get(o.haeuser.indexOf(h))?.stufe===5)continue;
     const v=naechste(h,q,grenze);
     if(v){
       const d=Math.hypot(Math.max(0,v.x0-q.x,q.x-v.x1),Math.max(0,v.z0-q.z,q.z-v.z1));
       grenze=d;w={h,v};
     }
     continue;
   }
   for(const seite of ['x0','x1','z0','z1']){
    const a=seite[0],t=a==='x'?'z':'x',ab=Math.abs(q[a]-c[seite])+Math.max(0,c[t+'0']-q[t],q[t]-c[t+'1']);
    if(ab<grenze){grenze=ab;w={h,seite}}
   }
  }return w;
 };
 // A beam deposits heat at the actual hit, independently of foundation damage.
 const rissGlas=new T.LineBasicMaterial({color:0xb5e7f2,transparent:true,opacity:.67}),rissStein=new T.LineBasicMaterial({color:0x231e1a});
 const flecken=new Map(),glas=new T.MeshStandardMaterial({color:0x9fe5fa,metalness:.3,roughness:.16,side:T.DoubleSide});
 const glut=new T.MeshBasicMaterial({color:0xff7830,side:T.DoubleSide}),kohle=new T.MeshStandardMaterial({color:0x241914,side:T.DoubleSide});
 const scherbe=new T.TetrahedronGeometry(1),ring=new T.RingGeometry(.78,1,13);
 const ziegel=new T.MeshStandardMaterial({color:0x9a5341,roughness:1});
 function splitter(q,a,n,material,r,j){
   if(flugteile.length>=(o.spar()?18:48))return;
   const m=new T.Mesh(material===glas?scherbe:stein,material);
   m.position.copy(q);m.position[a]+=n*.33;m.scale.set(r,material===glas?r*.13:r*.67,r*.66);
   m.rotation.set(j*7,j,j*.23);trupp.add(m);
   const v=V(3*Math.sin(j*23),.6+Math.abs(Math.cos(j))*3.6,3*Math.cos(j*11));v[a]=n*(1+j%4);
   flugteile.push({m,v,r:r*.48,t:0});
 }
 /* Welche Scheibe wurde getroffen? Die Fensterflächen tragen Breite, Höhe und Lage je Ecke. */
 const _w=V();
 function scheibeAn(hit,t,a){
   const g=hit?.object.geometry,M=g?.attributes.aIrMass,R=g?.attributes.aIrRaum,L=g?.attributes.aIrLokal;if(!M||!R||!L||!hit.face||R.getW(hit.face.a)<.5)return null;
   const P=g.attributes.position,e=[hit.face.a,hit.face.b,hit.face.c].map(i=>{_w.fromBufferAttribute(P,i).applyMatrix4(hit.object.matrixWorld);return{t:_w[t],y:_w.y,u:L.getX(i),v:L.getY(i)}});
   let kt=0,ky=0;for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){const du=e[i].u-e[j].u,dv=e[i].v-e[j].v;if(Math.abs(du)>.05&&!kt)kt=(e[i].t-e[j].t)/du;if(Math.abs(dv)>.05&&!ky)ky=(e[i].y-e[j].y)/dv}
   if(!kt||!(ky>0))return null;
   const t0=e[0].t-kt*e[0].u,t1=t0+kt*M.getX(hit.face.a),y0=e[0].y-ky*e[0].v,y1=y0+ky*M.getY(hit.face.a),s={t0:Math.min(t0,t1)+.01,t1:Math.max(t0,t1)-.01,y0:y0+.01,y1:y1-.01};
   if(!(s.t1-s.t0>.25)||!(s.y1-s.y0>.25))return null;
   const m=hit.point[t],h=hit.point.y;if(s.t1-s.t0>4.4){s.t0=Math.max(s.t0,m-2.2);s.t1=Math.min(s.t1,m+2.2)}if(s.y1-s.y0>4.2){s.y0=Math.max(s.y0,h-2.1);s.y1=Math.min(s.y1,h+2.1)}
   return s;
 }
 /* Fassade um eine Stelle als flache Dreiecksliste: liefert je Punkt den vordersten Treffer.
    Viele Häuser haben ihre Fenster nur im Bild der Fassade. Dunkle, kühle Stellen sind dort Glas. */
 const bilder39=new Map();
 function bild39(map){
   if(bilder39.has(map))return bilder39.get(map);let r=null;
   try{if(typeof document!=='undefined'&&map?.image){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(map.image,0,0,256,256);r=g.getImageData(0,0,256,256).data}}catch{}
   bilder39.set(map,r);return r;
 }
 function dunkel39(material,u,v){
   const m=Array.isArray(material)?material[0]:material,r=bild39(m?.map);if(!r)return null;
   u-=Math.floor(u);v-=Math.floor(v);if(m.map.flipY)v=1-v;const i=(Math.min(255,Math.floor(v*256))*256+Math.min(255,Math.floor(u*256)))*4,L=(r[i]*.3+r[i+1]*.59+r[i+2]*.11)/255,b=r[i+2]/Math.max(1,r[i]);
   return L<.22&&b>.8||L<.36&&b>.9;
 }
 function fassade39(h,i,s,q,r){
   const a=s[0],t=a==='x'?'z':'x',n=s[1]==='1'?1:-1,l=[],A=V(),B=V(),C=V(),N=V(),E=V(),K=new T.Sphere();
   for(const m of haut(h,i)){
     const g=m.geometry,P=g?.attributes.position;if(!P)continue;m.updateWorldMatrix(true,false);if(!g.boundingSphere)g.computeBoundingSphere();K.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);if(K.center.distanceTo(q)>K.radius+r*1.5)continue;
     const x=g.index,ende=Math.min(x?x.count:P.count,g.drawRange.count===Infinity?1e9:g.drawRange.start+g.drawRange.count);
     for(let k=g.drawRange.start;k+2<ende;k+=3){
       const ia=x?x.getX(k):k,ib=x?x.getX(k+1):k+1,ic=x?x.getX(k+2):k+2;A.fromBufferAttribute(P,ia).applyMatrix4(m.matrixWorld);B.fromBufferAttribute(P,ib).applyMatrix4(m.matrixWorld);C.fromBufferAttribute(P,ic).applyMatrix4(m.matrixWorld);
       if(Math.min(A.y,B.y,C.y)>q.y+r||Math.max(A.y,B.y,C.y)<q.y-r||Math.min(A[t],B[t],C[t])>q[t]+r||Math.max(A[t],B[t],C[t])<q[t]-r)continue;
       const d=(A[a]+B[a]+C[a])/3-h.koll[s];if(d*n<-1.8||d*n>1.8)continue;N.subVectors(B,A).cross(E.subVectors(C,A));const f=N.length();if(f<1e-8||Math.abs(N[a])/f<.4)continue;
       l.push({m,ia,ib,ic,p:[A[t],A.y,B[t],B.y,C[t],C.y],d:[A[a],B[a],C[a]]});
     }
   }
   return (tt,y)=>{
     let best=null,bd=-1e9;
     for(const e of l){const [x0,y0,x1,y1,x2,y2]=e.p,D=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0),u=((tt-x0)*(y2-y0)-(x2-x0)*(y-y0))/D,v=((x1-x0)*(y-y0)-(tt-x0)*(y1-y0))/D;if(!(u>=-.0005&&v>=-.0005&&u+v<=1.0005))continue;
       const d=(e.d[0]*(1-u-v)+e.d[1]*u+e.d[2]*v)*n;if(d>bd){bd=d;best={e,u,v}}}
     if(!best)return null;const {e,u,v}=best,g=e.m.geometry,U=g.attributes.uv,R=g.attributes.aIrRaum,p=V(0,y,0);p[t]=tt;p[a]=bd*n;
     const hit={object:e.m,face:{a:e.ia,b:e.ib,c:e.ic},point:p};
     hit.glas=R?R.getW(e.ia)>=.5:U?dunkel39(e.m.material,U.getX(e.ia)*(1-u-v)+U.getX(e.ib)*u+U.getX(e.ic)*v,U.getY(e.ia)*(1-u-v)+U.getY(e.ib)*u+U.getY(e.ic)*v):null;
     return hit;
   };
 }
 /** Ist dieses Dreieck der Fassade Glas? */
 function glasDreieck(m,a,b,c){
   const g=m.geometry,R=g.attributes.aIrRaum,U=g.attributes.uv;if(R)return R.getW(a)>=.5;if(!U)return false;
   return !!dunkel39(m.material,(U.getX(a)+U.getX(b)+U.getX(c))/3,(U.getY(a)+U.getY(b)+U.getY(c))/3);
 }
 /** Wie weit liegt die Fassade hinter der Hauskante zurück? Räume müssen dahinter beginnen. */
 function rueck39(h,i,s,q,b,hh){
   if(typeof document==='undefined')return 0;
   const a=s[0],t=a==='x'?'z':'x',n=s[1]==='1'?1:-1,F=fassade39(h,i,s,q,Math.max(b,hh)),l=[];
   for(let y=-2;y<=2;y++)for(let x=-3;x<=3;x++){const p=F(q[t]+x/3*b,q.y+y/2*hh);if(p)l.push((h.koll[s]-p.point[a])*n)}
   l.sort((x,y)=>x-y);return l.length?Math.max(0,Math.min(1.4,l[Math.floor((l.length-1)*.92)])):0;
 }
 /** Wie weit liegt jede der vier Fassaden hinter der Hauskiste? Einmal je Haus gemessen, solange noch alles steht.
     Manche Häuser haben Erker und Lisenen, ihre Wand liegt dort über einen Meter tiefer. Bis 3.12 nahm ein Loch an der
     Nachbarseite diese Wand mit weg und stellte seine eigene Zimmerwand vor das Haus. */
 const tiefen313=new Map();
 function tiefen(h,i){
   if(tiefen313.has(i))return tiefen313.get(i);const c=h.koll,r={x0:0,x1:0,z0:0,z1:0};
   if(typeof document!=='undefined'&&o.modell(h))for(const s in r){const a=s[0],t=a==='x'?'z':'x',q=V(0,6,0);q[a]=c[s];q[t]=(c[t+'0']+c[t+'1'])/2;r[s]=rueck39(h,i,s,q,(c[t+'1']-c[t+'0'])*.36,4.6)}
   tiefen313.set(i,r);return r;
 }
 /** Wo liegen die Geschossböden dieses Hauses? Aus den echten Fensterreihen, damit kein Boden mitten durch ein Fenster läuft. */
 const boeden39=new Map();
 function geschosse39(h,i,s,q){
   const key=i+s;if(boeden39.has(key))return boeden39.get(key);let r=null;
   if(typeof document!=='undefined'&&haut(h,i).some(m=>m.geometry?.attributes.aIrMass)){
     const a=s[0],t=a==='x'?'z':'x',p=q.clone();p.y=10;const F=fassade39(h,i,s,p,10.5),l=[];
     for(let y=.6;y<Math.min(h.koll.h-.5,20);y+=.4)for(const d of [0,1,-1,2.1,-2.1]){const hit=F(q[t]+d,y);if(!hit?.glas)continue;const e=scheibeAn(hit,t,a);if(!e||l.some(o=>Math.abs(o.y0-e.y0)<.3))break;l.push(e);break}
     const f=l.map(e=>e.y1-e.y0>2.3?e.y0-.08:e.y0-.9).filter(y=>y>1.8).sort((x,y)=>x-y).filter((y,j,o)=>!j||y-o[j-1]>1.6),w=f.slice(1).map((y,j)=>y-f[j]).filter(d=>d>2.5&&d<5.6).sort((x,y)=>x-y);
     if(f.length>1&&w.length){const dh=w[w.length>>1];r=[0,...f];if(r[1]>dh*1.7)r.splice(1,0,r[1]-dh);while(r[r.length-1]<h.koll.h+dh)r.push(r[r.length-1]+dh)}
   }
   boeden39.set(key,r);return r;
 }
 /** Fensterscheibe an einer Stelle: aus den Fensterdaten oder durch Abtasten des Fassadenbilds. */
 function scheibe39(F,t,a,tt,y){
   const hit=F(tt,y);if(!hit?.glas)return null;const s=scheibeAn(hit,t,a);if(s)return s;if(hit.object.geometry.attributes.aIrMass)return null;
   const weit=(dx,dy,max)=>{let w=0;while(w<max&&F(tt+dx*(w+.11),y+dy*(w+.11))?.glas)w+=.11;return w};
   const l=weit(-1,0,1.4),r=weit(1,0,1.4),o_=weit(0,1,1.9),u=weit(0,-1,1.9),e={t0:tt-l-.03,t1:tt+r+.03,y0:y-u-.03,y1:y+o_+.03};return e.t1-e.t0>.3&&e.y1-e.y0>.45?e:null;
 }
 /** Alle Scheiben im Umkreis, die nächsten zuerst. */
 function scheiben39(h,s,q,r,n){
   const i=o.haeuser.indexOf(h),a=s[0],t=a==='x'?'z':'x',c=h.koll,F=fassade39(h,i,s,q,r+.5),l=[];
   for(const e of LAD?LAD.felder(i,s):[]){e.q=V(0,(e.y0+e.y1)/2,0);e.q[a]=c[s];e.q[t]=(e.t0+e.t1)/2;e.weg=Math.hypot(e.q[t]-q[t],e.q.y-q.y);if(e.weg<r)l.push(e)}
   const laeden=LAD?LAD.zu(i).filter(L=>L.seite===s):[];
   for(let y=Math.max(.8,q.y-r);y<Math.min(c.h-.4,q.y+r)&&l.length<n*4;y+=.7)for(let x=Math.max(c[t+'0']+.3,q[t]-r);x<Math.min(c[t+'1']-.3,q[t]+r);x+=.55){
     if(l.some(e=>x>e.t0-.05&&x<e.t1+.05&&y>e.y0-.05&&y<e.y1+.05)||laeden.some(L=>x>L.l-.3&&x<L.u+.3&&y<L.y+L.m.H)||(x-q[t])**2+(y-q.y)**2>r*r)continue;
     if([...flecken.values()].some(f=>f.h===h&&f.s===s&&(f.scheibe&&f.stufe?x>f.scheibe.t0&&x<f.scheibe.t1&&y>f.scheibe.y0&&y<f.scheibe.y1:f.gross&&Math.hypot(x-f.q[t],y-f.q.y)<f.gross)))continue;
     const e=scheibe39(F,t,a,x,y);if(e){e.q=V(0,(e.y0+e.y1)/2,0);e.q[a]=c[s];e.q[t]=(e.t0+e.t1)/2;e.weg=Math.hypot(e.q[t]-q[t],e.q.y-q.y);l.push(e)}
   }
   return l.sort((x,y)=>x.weg-y.weg).slice(0,n);
 }
 /* Glaszacken, die im Rahmen stecken bleiben */
 function zacken(f,s,a,t,n){
   const W=s.t1-s.t0,H=s.y1-s.y0,l=[],um=2*(W+H),N=Math.round(Math.min(22,um*2.2)),z=j=>{const x=Math.sin(j*91.7+s.t0*13+s.y0*7)*4375.5;return x-Math.floor(x)};
   const rand=d=>{d=(d+um)%um;return d<W?[d,0]:d<W+H?[W,d-W]:d<2*W+H?[2*W+H-d,H]:[0,um-d]};
   for(let j=0;j<N;j++){if(z(j)<.22)continue;const d=um*j/N,b=um/N*(.45+.7*z(j+50)),p=rand(d-b/2),q=rand(d+b/2),m=rand(d),k=(.10+.30*z(j+90))*Math.min(1,Math.min(W,H)*.6),x=(m[0]-W/2)/W,y=(m[1]-H/2)/H,g=Math.hypot(x,y)||1;
     for(const [u,v] of [p,q,[m[0]-x/g*k*1.2,m[1]-y/g*k*1.2]]){const o=V(0,s.y0+v,0);o[t]=s.t0+u;o[a]=f.pos[a]-n*.02;l.push(o)}}
   const g=new T.BufferGeometry().setFromPoints(l);g.computeVertexNormals();return new T.Mesh(g,glasZacken);
 }
 const glasZacken=new T.MeshStandardMaterial({color:0xbfe4ee,metalness:.35,roughness:.12,transparent:true,opacity:.62,side:T.DoubleSide});
 function haut(h,i){
   const obj=o.modell(h),arr=[];
   if(obj)obj.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh)arr.push(m)});
   else for(const m of o.fassaden||[])if(m.visible&&m.userData.bauten?.includes(i))arr.push(m);
   return arr;
 }
 /* Hinter einer zersprungenen Scheibe oder einem Loch weiter oben: der Raum, der zu diesem Haus gehört.
    Kleine Krater in Mauern zeigen nur Mauerwerk und Bewehrung. */
 const licht=new T.MeshBasicMaterial({color:0xffe6af});
 const balken=new T.MeshStandardMaterial({color:0x705038,roughness:.85});
 function raum(f,r,gl){
   if(f.grund){trupp.remove(f.grund);f.grund.traverse(m=>m.dispose?.())}
   f.raum311=null;const group=f.grund=new T.Group();trupp.add(group);group.name='Schnitt · '+f.stoff;
   const S=stoffe(f.h),a=f.s[0],n=f.s[1]==='1'?1:-1,t=a==='x'?'z':'x',rand=f.h.koll[f.s]-n*(f.rueck||0);
   if(gl||f.gross){
     const breit=Math.min((f.h.koll[t+'1']-f.h.koll[t+'0'])-.8,Math.max(2.5,r*2+1.1)),mitte=Math.max(f.h.koll[t+'0']+breit/2+.35,Math.min(f.h.koll[t+'1']-breit/2-.35,f.q[t])),platz=LAD&&f.q.y-r<3.3?LAD.nebenan(f.i,f.s,mitte-breit/2,mitte+breit/2)[0]:null;let tiefe=Math.min(f.gross?4.2:2.3,(a==='x'?f.h.w:f.h.d)-1);
     /* Liegt gleich dahinter ein Laden, geht der Blick in den Laden */
     const inLaden=platz&&platz.luecke<1.5;if(inLaden){const w={[t+'0']:f.q[t]-r,[t+'1']:f.q[t]+r,y0:f.q.y-r*1.2,y1:f.q.y+r*1.2};LAD.seite(platz.L,f.s,w,1)}else if(platz)tiefe=Math.min(tiefe,platz.luecke-.1);
     const ort=(x,y,d)=>a==='x'?V(rand+n*(d-.16),y,x):V(x,y,rand+n*(d-.16)),m=[];
     const L311=raeume39(f.h,f.i,{ort,tausch:a==='x',mitte,breit,tiefe,y0:f.q.y-r*1.15,y1:Math.min(f.h.koll.h-.4,f.q.y+r*1.15)+1,a,wild:f.gross?.45:.12,boeden:f.boeden,ab:inLaden?3:-1});
     einrichten(group,L311,[],m,a);
     if(L311.length){const v={[t+'0']:mitte-breit/2,[t+'1']:mitte+breit/2,[a+'0']:Math.min(rand,rand-n*(tiefe+.16)),[a+'1']:Math.max(rand,rand-n*(tiefe+.16)),y0:Infinity,y1:-Infinity};for(const k of L311)if(!k.q){v.y0=Math.min(v.y0,k.p.y-k.s.y/2);v.y1=Math.max(v.y1,k.p.y+k.s.y/2)}f.raum311={gruppe:group,vol:v,seite:f.s,key:'~'+f.s+mitte.toFixed(2)+'/'+f.q.y.toFixed(2),moebel:m}}
     if(f.gross){
       const teil=(x,y,d,b,hh,tt,mat,roll)=>{const q=new T.Mesh(kasten,mat);q.position.copy(ort(x,y,d));q.scale.set(a==='x'?tt:b,hh,a==='x'?b:tt);q.rotation[a]=roll||0;q.receiveShadow=true;group.add(q)};
       /* gezackte Bruchkante, hängende Träger */
       const N=Math.round(9+r*7);for(let j=0;j<N;j++){const w=j/N*6.283+.2,k=.93+.12*Math.sin(j*9),g=(.18+.20*Math.abs(Math.sin(j*5)))*Math.min(1.5,.6+r*.4);teil(f.q[t]+Math.cos(w)*r*k,f.q.y+Math.sin(w)*r*1.16*k,-.10-.2*Math.abs(Math.sin(j*3)),g*1.5,g,.55,j%3?S.beton:S.innen,j)}
       for(let j=0;j<3+r;j++)teil(f.q[t]+(j%2?1:-1)*r*(.5+.4*Math.sin(j*4)),f.q.y+r*(.8-.5*j/3),.12,.07,.7+r*.5,.07,S.stahl,.7*Math.sin(j*6));
     }
     verbinde(f.i);return;
   }
   group.position.copy(f.pos);group.rotation.y=a==='x'?n*Math.PI/2:n===1?0:Math.PI;
   const obj=new T.Object3D(),listen=new Map();
   function box(x,y,z,w,h,d,mat,roll=0){
     if(!listen.has(mat))listen.set(mat,[]);
     obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.z=roll;obj.updateMatrix();listen.get(mat).push(obj.matrix.clone());
   }
   const w=r*1.35,h=r*1.48,d=.42+r*.73;
   box(0,0,-d,w*2,h*2,.14,kohle);
   for(const sign of [-1,1]){box(sign*w,0,-d/2,.12,h*2,d,S.beton);box(0,h*sign,-d/2,w*2,.09,d,S.beton)}
   for(let j=0;j<7;j++)box(Math.sin(8*j)*r*.8,Math.cos(j*2.7)*r*.92,-d*.82,r*.51,r*.54,d*.26,f.stoff==='holz'?balken:j%3?S.beton:S.innen,j);
   if(S.B.traeger==='stahl')for(const sign of [-1,1])box(sign*r*.4,0,-.28,.034,2*h,.035,stahl,sign*.15);
   for(const [mat,ls] of listen){const batch=new T.InstancedMesh(kasten,mat,ls.length);ls.forEach((v,i)=>batch.setMatrixAt(i,v));batch.frustumCulled=false;group.add(batch)}
 }
 function moebelStrahl(von,nach,bis,test){
   for(const w of moebelOrte()){
     if(!w.moebel?.length||w.ort.distanceToSquared(von)>14400)continue;
     for(const m of w.moebel)if(m.visible)bis=Math.min(bis,test(von,nach,m.userData.kasten35,0));
   }
   return bis;
 }
 let zahl39=0;
 function inventar(q,strahl){
   for(const w of moebelOrte()){
     if(!w.moebel?.length||w.ort.distanceToSquared(q)>500)continue;
     let item,dist=strahl ? .09 : 1.55;
     for(const m of w.moebel){
       if(!m.visible)continue;
       const d=Math.hypot(...axes.map(a=>Math.max(0,Math.abs(m.position[a]-q[a])-m.scale[a]/2)));
       if(d<dist){dist=d;item=m}
     }
     if(!item)continue;
     const nr=item.userData.satz;
     for(const m of w.moebel)if(m.userData.satz===nr){
       m.visible=false;if((zahl39=(zahl39||0)+1)%2)splitter(m.position,w.seite[0],w.seite[1]==='1'?1:-1,m.material,.12,nr);
     }
     w.defekt.push(nr);speichern();return true;
   }
 }
 function strahl(q,energie=1,zeit=0,gross=0,nurGlas=false){
   if(!Number.isFinite(q.x+q.y+q.z+energie)||energie<=0||q.y<.2)return;
   if(!zeit&&!gross&&!nurGlas&&inventar(q,true))return;
   let ziel=suche(q,.78);
   /* Die Front eines Ladens unter einem Haus auf Säulen steht frei, die Haussuche kennt dort nur die Säulen */
   if(LAD&&q.y<4.5&&(!ziel||ziel.v))for(const h of o.haeuser){if(!h.koll?.boden||Math.abs(q.x-h.x)>h.w/2+1||Math.abs(q.z-h.z)>h.d/2+1)continue;const L=LAD.front(o.haeuser.indexOf(h),q,.78);if(L){ziel={h,seite:L.seite};break}}
   if(ziel?.v)return zeit||gross?null:saeule(ziel.h,naechste(ziel.h,q,.13),q,energie*.34);
   if(!ziel)return;
   const {h,seite:s}=ziel,c=h.koll,i=o.haeuser.indexOf(h);
   if(c.boden&&q.y<c.boden.yDecke+1.5&&!LAD?.trifft(i,s,q)||q.y>c.h||liste.get(i)?.stufe===5)return;
   if(c.boden&&gross&&LAD?.trifft(i,s,q))return zeit?null:ladenBruch(LAD.trifft(i,s,q).L,q,gross>2?2:1);
   const a=s[0],t=a==='x'?'z':'x',n=s[1]==='1'?1:-1;
   const sf=LAD?.trifft(i,s,q);
   if(sf&&!(c.boden&&gross)){
     if(gross)return zeit?null:treffer(q,gross>2?2:1);
     if(zeit||!sf.k||!sf.heil)return null;
     const L=sf.L;L.energie=L.energie||{};if((L.energie[sf.k]=(L.energie[sf.k]||0)+energie)<1)return null;
     if(!LAD.scheibe(L,sf.k))return null;
     const pos=q.clone();pos[a]=c[s]+n*.05;const z=L.zacken[sf.k]=zacken({pos},sf,a,t,n);L.gruppe.add(z);
     for(let j=0;j<16;j++){const p=pos.clone();p[t]=sf.t0+(sf.t1-sf.t0)*((j*.618)%1);p.y=sf.y0+(sf.y1-sf.y0)*((j*.37+.2)%1);splitter(p,a,n,glas,.06+.10*Math.abs(Math.sin(j)),j)}
     o.staub268?.(pos,0);o.klirr?.(pos);o.bruch313?.(i);speichern();return {laden:L,q:pos,stufe:3};
   }
   let f;
   for(const z of flecken.values())if(z.h===h&&z.s===s&&z.q.distanceToSquared(q)<Math.max(.55,(z.gross||0)**2*.8,gross**2*.6)){f=z;break}
   if(!f){
     if(flecken.size>=(gross?96:72))return;
     const meshes=haut(h,i),dir=V();dir[a]=-n;
     const start=q.clone();start[a]=c[s]+n*1.6;
     for(const m of meshes)m.updateWorldMatrix(true,false);
     const hit=new T.Raycaster(start,dir,0,3.8).intersectObjects(meshes,false)[0];
     const mat=hit?.object.material,material=Array.isArray(mat)?mat[hit.face.materialIndex]:mat;
     const name=(material?.name||'')+' '+(hit?.object.name||'');
     const F39=hit&&typeof document!=='undefined'?fassade39(h,i,s,q,2.3):null,probe=F39?.(q[t],q.y),scheibe=F39?scheibe39(F39,t,a,q[t],q.y):scheibeAn(hit,t,a),fenster=probe?probe.glas!==null:meshes.some(m=>m.geometry?.attributes.aIrMass);
     const stoff=scheibe||!fenster&&(/glass|glas|window|fenster|interior|innenraum/i.test(name)||material?.transparent&&material.opacity<.85)?'glas':
       /brick|ziegel/i.test(name)?'ziegel':/metal|stahl/i.test(name)?'stahl':/wood|holz/i.test(name)?'holz':
       /concrete|beton/i.test(name)?'beton':!fenster&&q.y%3.55>.85&&q.y%3.55<3.19?'glas':fenster&&B39.bauart(h).ziegel>.3?'ziegel':'beton';
     if(nurGlas&&stoff!=='glas')return;
     const pos=hit?.point.clone()||q.clone();pos[a]+=n*.05;
     const rand=new T.Mesh(ring,glut);rand.position.copy(pos);rand.rotation.y=a==='x'?n*Math.PI/2:n===1?0:Math.PI;
     trupp.add(rand);
     f={h,s,q:q.clone(),pos,stoff,scheibe,boeden:zonen(i).find(z=>z.boeden)?.boeden||geschosse39(h,i,s,q),rand,energie:0,stufe:0,zeit:zeit||Date.now(),i};flecken.set(rand,f);
   }
   if(gross){
     /* Rakete, Fels oder Spreng­pfeil weiter oben: ein echtes Loch mit Räumen dahinter */
     if(f.gross>=4.3)return f;
     f.gross=Math.min(4.4,Math.hypot(f.gross||0,gross));const r=Math.min(f.gross,(c[t+'1']-c[t+'0'])/2-.5);if(!(r>.4))return f;
     f.q[t]=Math.max(c[t+'0']+r+.35,Math.min(c[t+'1']-r-.35,f.q[t]));f.q.y=Math.max(Math.min(f.q.y,c.h-r*.7),r*1.15+.25);f.stufe=0;
     const b={y0:Math.max(.2,f.q.y-r*1.16),y1:Math.min(c.h+1.5,f.q.y+r*1.16)};b[t+'0']=f.q[t]-r;b[t+'1']=f.q[t]+r;b[s]=c[s]+n*2.2;b[a+(n>0?'0':'1')]=c[s]-n*Math.min(3.2,c[a+'1']-c[a+'0']-1);b.form={t,mitte:f.q[t],y:f.q.y,w:r,h:r*1.16};
     const rueck=rueck39(h,i,s,f.q,r+.6,r+.6);b[a+(n>0?'0':'1')]-=n*rueck;
     let da=0;for(const m of haut(h,i))if(schnitt(i,m,b)){o.frei(m);da++}details(i,b);o.sicht(c);trupp.remove(f.rand);if(f.risse){trupp.remove(f.risse);f.risse.geometry.dispose();f.risse=null}
     for(const [key,z] of flecken)if(z!==f&&z.h===h&&z.s===s&&Math.hypot(z.q.y-f.q.y,z.q[t]-f.q[t])<r*1.1){for(const m of [z.rand,z.risse,z.grund])if(m)trupp.remove(m);flecken.delete(key)}
     o.schnitt39?.(h,b);f.rueck=rueck;raum(f,r,false);f.ort=f.q.clone();f.ort[a]=c[s];f.zeit=zeit||Date.now();if(!zeit){wankt(i,false);o.bruch313?.(i);speichern()}return f;
   }
   if(f.gross)return f;
   f.energie+=energie;
   const gl=f.stoff==='glas',limit={glas:1,ziegel:3,holz:2,beton:5,stahl:9}[f.stoff];
   const level=Math.min(3,Math.floor(f.energie/limit));
   if(!f.stufe)f.rand.scale.setScalar(.095+.043*Math.min(f.energie,5));
   if(level<=f.stufe)return f;
   f.stufe=level;
   const r=(gl?.53:.23)*Math.sqrt(level),b={y0:Math.max(.15,f.q.y-r*1.22),y1:f.q.y+r*1.22};
   b[t+'0']=f.q[t]-r;b[t+'1']=f.q[t]+r;b[s]=c[s]+n*1.7;b[a+(n>0?'0':'1')]=c[s]-n*(gl?1.8:.36+level*.24);
   b.form={t,mitte:f.q[t],y:f.q.y,w:r,h:r*1.22};
   /* Eine Fensterscheibe springt als Ganzes heraus, der Rahmen bleibt */
   const sch=gl&&f.scheibe;if(sch){f.stufe=3;delete b.form;b[t+'0']=sch.t0;b[t+'1']=sch.t1;b.y0=sch.y0;b.y1=sch.y1;f.q[t]=(sch.t0+sch.t1)/2;f.q.y=(sch.y0+sch.y1)/2}
   if(gl)f.rueck=Math.max(0,(c[s]-f.pos[a])*n+.05);
   for(const m of haut(h,i))if(schnitt(i,m,b))o.frei(m);
   details(i,b);o.sicht(c);o.schnitt39?.(h,b);
   trupp.remove(f.rand);
   if(f.risse){trupp.remove(f.risse);f.risse.geometry.dispose()}
   const linien=[];
   if(sch)f.risse=zacken(f,sch,a,t,n);
   else for(let j=0;j<12;j++){
     const winkel=j*2.39996;let p=f.pos.clone();
     for(let k=0;k<5;k++){
       const q=f.pos.clone(),d=r*(.76+k*(.14+.09*Math.sin(j*13)));
       q[t]+=Math.cos(winkel+.064*Math.sin(k*21+j))*d;q.y+=Math.sin(winkel)*d*1.18;
       if(k)linien.push(p,q);p=q;
     }
   }
   if(!sch)f.risse=new T.LineSegments(new T.BufferGeometry().setFromPoints(linien),gl?rissGlas:rissStein);
   trupp.add(f.risse);
   raum(f,sch?Math.max(sch.t1-sch.t0-.6,sch.y1-sch.y0-.3)/2:r,gl);
   if(zeit)return f;
   f.zeit=Date.now();o.bruch313?.(i);speichern();
   for(let j=0;j<(gl?15:7);j++)splitter(f.pos,a,n,gl?glas:f.stoff==='ziegel'?ziegel:beton,.055+.09*Math.abs(Math.sin(j)),j);
   o.staub268?.(f.pos,0);if(gl&&level===1)o.klirr?.(f.pos);
   return f;
 }
 // A building shares its collision hull. Each impacted bay retains its own loads.
 const weitere=new Map(),folgen=[];
 const zonen=i=>[liste.get(i),...(weitere.get(i)||[])].filter(Boolean);
 function folgeschaden(h,s,mid,stufe,richtung){
   const a=s[0],t=a==='x'?'z':'x',c=h.koll,reich=stufe===5?Math.min(11,h.h*.32):4.8;
   const treff=[];
   for(const b of o.haeuser){
     if(h===b||!b.koll||b.w<6||b.d<6||b.h<8)continue;
     const r=b.koll,dx=Math.max(0,c.x0-r.x1,r.x0-c.x1),dz=Math.max(0,c.z0-r.z1,r.z0-c.z1);
     if(Math.hypot(dx,dz)>reich)continue;
     if(richtung){
       const fx=b.x-h.x,fz=b.z-h.z;
       const vor=richtung.x*fx+richtung.z*fz;
       const quer=Math.abs(richtung.z*fx-richtung.x*fz);
       if(vor<-.1||quer>(Math.abs(richtung.z)*(h.w+b.w)+Math.abs(richtung.x)*(h.d+b.d))*.5+1.6)continue;
     }
     const dist=Math.max(0,r[t+'0']-mid,mid-r[t+'1']);
     if(stufe===4&&(dist>reich||Math.abs(r[s]-c[s])>3))continue;
     const q=V(b.x,1.8,b.z);
     q[a]=r[s];q[t]=Math.max(r[t+'0']+1.65,Math.min(r[t+'1']-1.65,mid));
     if(richtung){
       q.x=Math.max(r.x0,Math.min(r.x1,h.x));
       q.z=Math.max(r.z0,Math.min(r.z1,h.z));
     }
     treff.push({b,q,t,dist:dist+Math.abs(r[s]-c[s]),zeit:(richtung?1.12:.32)+Math.hypot(dx,dz)/10,stufe});
   }
   folgen.push(...treff.sort((x,y)=>x.dist-y.dist).slice(0,stufe===5?3:1));
 }
 /* Wie weit ist es von dieser Hausseite bis zum nächsten Haus? */
 function platz314(h,L){
   const a=L.x?'x':'z',t=L.x?'z':'x',n=L[a],c=h.koll,rand=c[a+(n>0?'1':'0')],l=c[t+'0']+.4,u=c[t+'1']-.4;let weit=60,wer=null;
   for(const b of o.haeuser){const k=b.koll;if(b===h||!k||k.h<4||k[t+'1']<l||k[t+'0']>u||liste.get(o.haeuser.indexOf(b))?.stufe===5)continue;const d=n>0?k[a+'0']-rand:rand-k[a+'1'];if(d>-1.5&&d<weit){weit=Math.max(0,d);wer=b}}
   return {weit:wer?weit:200,wer};
 }
 /* Ein kippendes Haus schlägt gegen das gegenüber: Löcher in der Höhe, in der es anliegt */
 function anlehnen(h,w,L,y){
   const b=w.wer;if(!b)return;const k=b.koll,a=L.x?'x':'z',t=L.x?'z':'x',p=V(0,0,0);p[a]=L[a]>0?k[a+'0']:k[a+'1'];
   for(let j=-1;j<=1;j++){p[t]=Math.max(k[t+'0']+1.4,Math.min(k[t+'1']-1.4,h[t]+j*2.8));p.y=Math.max(4.6,Math.min(b.h-1.6,y-Math.abs(j)*1.5));if(p.y<b.h-1)strahl(p.clone(),j?2:3)}
   o.staub268?.(p,4);
 }
 /* Ein Haus für den Einsturz in Geschosse zu zerlegen kostet Zeit. Im Spiel geschieht das ein Geschoss je Bild, während es schon knirscht. */
 const vorbereitung=[];
 function treffer(q,k=1,alt=null,sekundaer=false,fallziel=null,nachbar=null,fertig39=null){
  if(!Number.isFinite(q.x+q.y+q.z+k)||q.y<-.1)return null;
  if(!alt&&!fallziel&&!sekundaer&&k>0)inventar(q,false);
  if(LAD&&!alt&&!fallziel&&!nachbar&&k>0&&q.y<5)for(const h of o.haeuser){if(!h.koll?.boden||Math.abs(q.x-h.x)>h.w/2+1.6||Math.abs(q.z-h.z)>h.d/2+1.6)continue;const i=o.haeuser.indexOf(h),L=LAD.front(i,q,1.5);if(L&&liste.get(i)?.stufe!==5)return ladenBruch(L,q,k)}
  const ziel=nachbar?{h:o.haeuser[nachbar.i],seite:nachbar.seite,v:naechste(o.haeuser[nachbar.i],q,2.8)}:fallziel|| (alt?{h:o.haeuser[alt.i],seite:alt.seite}:suche(q));
  if(ziel?.v)return saeule(ziel.h,ziel.v,q,k,null,sekundaer);
  if(!fallziel&&ziel?.h?.koll?.boden&&alt?.stufe!==5)return null;
  if(!ziel?.h||!Number.isFinite(q.x+q.z+q.y)||q.y<-.1||(!fallziel&&q.y>8))return null;
  if(!alt&&k>0)k=Math.max(1,Math.round(k));      // Stufen sind ganze Zahlen: mit 1,3 wurde die Lochmitte NaN und die ganze Hauswand verschwand
  const {h,seite}=ziel,i=o.haeuser.indexOf(h),q0=q.clone();
  const alle=zonen(i),quer=seite[0]==='x'?'z':'x',{beton,innen,putz,stahl}=stoffe(h);
  if(alle[0]?.stufe===5)return alle[0];
  if(!fertig39&&vorbereitung.some(v=>v.i===i))return alle[0]||null;
  if(!alt&&!fallziel&&wanken.some(w=>w.i===i))return alle[0]||null;
  let zuvor=alle.find(v=>v.seite===seite&&Math.abs(q[quer]-v.mid)<Math.max(3,Math.min(4.5,(v.b[quer+'1']-v.b[quer+'0'])/2+.5)));
  if(!zuvor&&!alt&&alle.length>=8){const n=alle.filter(v=>v.seite===seite).sort((v,w)=>Math.abs(v.mid-q[quer])-Math.abs(w.mid-q[quer]))[0];if(!n)return null;zuvor=n}
  if(!zuvor&&liste.size>=32&&!fallziel&&!liste.has(i)&&!o.platz313?.(h,q))return null;
  // Vier Auflager. Ein mittiger Treffer verteilt sich auf beide Innenstützen.
  const achse=(zuvor?.seite||seite)[0]==='x'?'z':'x';
  const offset=q[achse]-(zuvor?.mid??q[achse]);
  const lager=alt?.lager?.length===4?alt.lager.slice():zuvor?.lager.slice()||[1,1,1,1];
  if(!alt)for(let j=0;j<4;j++){
    const dx=Math.abs(offset-(j-1.5)*1.6);
    lager[j]=Math.max(0,lager[j]-k*Math.max(.065,.48-.13*dx));
  }
  // Vier Felder geben nicht mehr getragene Last an ihre nächsten Nachbarn ab.
  const druck=[0,0,0,0],gewicht=.14+Math.min(.10,h.h/780);
  let rest=0;
  for(let j=0;j<4;j++){
    const anteil=Math.min(gewicht,lager[j]);
    druck[j]=anteil;rest+=gewicht-anteil;
  }
  for(let r=1;r<4;r++)for(let j=0;j<4;j++){
    let frei=gewicht-Math.min(gewicht,lager[j]);
    for(let d=1;d<r;d++)if(lager[j-d]>gewicht||lager[j+d]>gewicht)frei=0;
    const nachbarn=[j-r,j+r].filter(k=>lager[k]>gewicht);
    for(const k of nachbarn){druck[k]+=frei/nachbarn.length;rest-=frei/nachbarn.length}
  }
  if(!alt)for(let j=0;j<4;j++){
    const ueber=Math.max(0,druck[j]-lager[j]);
    rest+=ueber;lager[j]=Math.max(0,lager[j]-ueber*.34);
  }
  const moment=lager.reduce((m,v,j)=>m+(1-v)*(j-1.5),0)/2;
  const fremd=alle.filter(z=>z!==zuvor).reduce((sum,z)=>sum+Math.max(0,4-z.lager.reduce((v,n)=>v+n,0)),0);
  const last=Math.max(0,lager.reduce((a,b)=>a+b,0)-Math.min(.6,fremd*.092));
  // A separate core takes load only after a breach. Eccentric blows
  // break the perimeter first, central blows reach the service core.
  const turm=!!fallziel||!h.basis268&&(!h.aufstockung||h.aufsatz268)&&h.h>28&&h.h<=100&&h.d<=34&&h.w<=34;
  const reserve=turm?Math.ceil(h.h/18):0;
  let kern=alt?.kern??zuvor?.kern??reserve;
  const neigung=alt?.neigung??Math.max(-1,Math.min(1,(zuvor?.neigung||0)+offset*.09+moment*.18));
  if(turm&&!alt&&zuvor?.stufe===4&&last<.7)kern=Math.max(0,kern-k*(1+Math.max(0,rest)*.16)*Math.max(.25,1-Math.abs(offset)*.12));
  if(turm&&zuvor?.stufe===4){zuvor.kern=kern;zuvor.neigung=neigung}
  const ganz=!!zuvor&&zuvor.stufe===4&&((turm&&kern<=0)||(h.h<=28&&h.h>10&&h.w<=22&&h.d<=22))&&last<.31;
  const stufe=fallziel?5:alt?alt.stufe:ganz?5:zuvor?.stufe===3 && last<1.6 && k>0 && h.h>10 ? 4 : Math.min(3,(zuvor?.stufe||0)+k);
  if(zuvor?.stufe>=stufe){zuvor.lager=lager;zuvor.druck=druck;zuvor.rest=rest;zuvor.zeit279=Date.now();if(!alt){eckenPruefen(i,q,k);wankt(i,sekundaer);o.bruch313?.(i);speichern()}return zuvor;}
  const s=zuvor?.seite||seite,a=s[0],t=a==='x'?'z':'x',n=s[1]==='1'?1:-1;
  const c=h.koll,rand=c[s],r=Math.min([0,1.55,2.38,3.15,4.35,5][stufe],(c[t+'1']-c[t+'0'])/2-.55);
  let mid=zuvor?.mid??Math.max(c[t+'0']+r+.35,Math.min(c[t+'1']-r-.35,q[t]));
  /* Liegt hier ein Laden, bleibt der Bruch in seiner Front: Dahinter ist ein echter Raum mit eigenen Wänden */
  const la=stufe<5&&LAD?LAD.an(i,s,mid-r*.6,mid+r*.6):null;
  if(la&&!zuvor){const R=Math.min(r,(la.u-la.l)/2+.1);mid=Math.max(la.l-.1+R,Math.min(la.u+.1-R,mid))}
  const eck=stufe<5?tiefen(h,i):{x0:0,x1:0,z0:0,z1:0};
  const l=Math.max(c[t+'0']+Math.max(.18,eck[t+'0']+.14),mid-r,la?la.l-.1:-1e9),u=Math.min(c[t+'1']-Math.max(.18,eck[t+'1']+.14),mid+r,la?la.u+.1:1e9);
  /* Nahe der Hausecke ist das Loch nicht mehr um mid herum: l und u enden an der Ecke. Räume und Decken gehören in die Mitte des Lochs,
     sonst stehen ihre Wände draußen vor der Fassade (bis 3.12: bunte Wände ohne Kollision). */
  const mitte=(l+u)/2;
  const tiefe=Math.min([0,1.6,3.2,5.6,7.2,9][stufe],c[a+'1']-c[a+'0']-.5-eck[a+(n>0?'0':'1')]);
  const b={y0:-1.1,y1:[0,3.35,4.55,6.65,Math.min(16.2,c.h-.7),c.h+1][stufe]};
  b[t+'0']=l;b[t+'1']=u;b[s]=rand+2.6*n;b[a+(n>0?'0':'1')]=rand-tiefe*n;
  if(stufe===5)Object.assign(b,{x0:c.x0-.15,x1:c.x1+.15,z0:c.z0-.15,z1:c.z1+.15,y1:c.h+7});
  if(stufe<5)b.form={t,mitte:(l+u)/2,y:b.y1*.29,w:(u-l)*.55,h:b.y1*.83};
  const spaeter39=stufe===5&&!alt&&!fertig39&&!!o.verteilt39;
  /* 3.13: Raeume und Bruchkanten bleiben stehen, solange das Haus nur bebt. Vorher verschwanden sie eine Sekunde
     vor dem Staub, und man sah quer durch das Haus hindurch. */
  const bleibt313=[],abbau313=(m,weg)=>{if(!m)return;if(fertig39&&!alt){/* ein Stueck nach innen: der Turm neigt sich schon beim Beben, sonst stiesse eine Zimmerwand durch die Fassade */const e=.94;m.scale.x*=e;m.scale.z*=e;m.position.x=h.x+(m.position.x-h.x)*e;m.position.z=h.z+(m.position.z-h.z)*e;bleibt313.push([m,weg])}else{trupp.remove(m);weg?.(m)}};
  if(!spaeter39)for(const [key,f] of flecken)if(f.h===h&&(stufe===5||(f.s===s&&f.q.y<b.y1&&f.q[t]>l&&f.q[t]<u))){
    abbau313(f.rand);abbau313(f.risse,m=>m.geometry.dispose());abbau313(f.grund,g=>g.traverse(m=>m.dispose?.()));flecken.delete(key);
  }
  const obj=o.modell(h);
  const meshe=[];
  if(obj)obj.traverse(m=>{if(m.isMesh)meshe.push(m)});
  else for(const m of o.fassaden)if(m.visible&&m.userData.bauten?.includes(i))meshe.push(m);
  if(turm&&stufe===5&&h.aufsatz268){
    h.aufsatz268.traverse(m=>{if(m.isMesh)meshe.push(m)});
    b.y1=Math.max(b.y1,h.aufstockung+.3);
  }
  if(obj&&stufe===5){
    const box=new T.Box3().setFromObject(obj);
    if(!box.isEmpty()){
      b.y1=Math.max(b.y1,box.max.y+.1);
      for(const ax of ['x','z']){
        b[ax+'0']=Math.min(b[ax+'0'],box.min[ax]-.01);
        b[ax+'1']=Math.max(b[ax+'1'],box.max[ax]+.01);
      }
    }
  }
  /* Wohin das Haus fällt, und auf welcher Achse es kippt (einsturz314.js) */
  let richtung=fallziel?.richtung||alt?.richtung;
  if(stufe===5&&!richtung){
    const moment=V();
    for(const z of alle){
      const gewicht=z.stufe/4;
      const normal=z.seite[0],quer=normal==='x'?'z':'x';
      moment[normal]+=gewicht*(z.seite[1]==='1'?1:-1);
      moment[quer]+=gewicht*(z.mid-h[quer])*2/(quer==='x'?h.w:h.d);
    }
    richtung=moment.multiplyScalar(1/Math.max(1,moment.length()));
  }
  let achse314=null,weg314=null;
  if(stufe===5){
    const r=V(0,0,0);if(richtung)r.copy(richtung);else{r[a]=n;r[t]=neigung}
    achse314=fertig39?.achse314||F314.achseWahl(r,(x,z)=>platz314(h,{x,z}).weit);weg314=platz314(h,achse314);
  }
  // Capture the real facade in horizontal sections before removing its collision box.
  const etagen=fertig39||[];
  if(stufe===5&&!alt&&!fertig39){
    const etagenzahl=turm?Math.min(o.spar()?7:13,Math.ceil(h.h/4.4)):o.spar()?3:Math.max(3,Math.min(6,Math.round(h.h/3.6)));
    const schnittplan=F314.plan(h,b,c,achse314,{count:etagenzahl,hoch:turm?(h.aufstockung||c.h):c.h,spar:o.spar()}),count=schnittplan.length;
    const geschoss=j=>{
      const p=schnittplan[j],{lo,hi}=p;
      const segment=new T.Group();segment.name='Etage';
      segment.position.set(p.x,(lo+hi)/2,p.z);
      const part=new T.Group(),clip=p.box;
      /* Erdgeschossfront und Läden gehören zu gemeinsamen Netzen der Straße. Unten fallen sie als Kopie mit, sonst klaffte dort ein Loch. */
      for(const m of lo<(h.halle314?h.halle314.decke+1:5.5)?meshe.concat(o.anbau314?.(b)||[]):meshe){
        m.updateWorldMatrix(true,false);
        const copy=new T.Mesh(m.geometry,m.material);
        copy.applyMatrix4(m.matrixWorld);
        if(m.geometry.boundingBox===null&&m.userData.kiste){const k=m.userData.kiste;m.geometry.boundingBox=new T.Box3(new T.Vector3(k[0],k[1],k[2]),new T.Vector3(k[3],k[4],k[5]))}
        if(!schneide(T,copy,clip,true))continue;
        copy.position.sub(segment.position);part.add(copy);
      }
      segment.add(part);
      const e={segment,y:segment.position.y,h:hi-lo,teil:p.rolle?p:null};if(!p.rolle)F314.vermesse(T,e);
      /* Dachplatte und Gesimse hängen in einem gemeinsamen Netz der Stadt, hier fallen sie als Kopie mit */
      if(!p.rolle||p.rolle==='dach'){const deko=F314.aufbauten(T,(h.dach257||[]).filter(q=>q.w&&q.h&&q.d&&(j===count-1?q.y>=lo:q.y>=lo&&q.y<hi)),segment.position);if(deko)segment.add(deko)}
      return e;
    };
    if(spaeter39&&etagen.length<count){
      vorbereitung.push({i,h,count,geschoss,etagen:Object.assign([],{achse314}),fertig:e=>treffer(q0,k,null,sekundaer,fallziel,nachbar,e),t:0});
      return zuvor||null;
    }
    for(let j=0;j<count;j++)etagen.push(geschoss(j));
  }
  /* Mauerecken, die stehen bleiben, werden vor dem Schnitt aus der echten Fassade kopiert. */
  const ecken39=[];
  /* Auf der Seite, zu der es fällt, bleibt nichts stehen. Glastürme hinterlassen ihr Stahlgerippe. */
  if(stufe===5&&F314.art(h)!=='glas')for(const k of B39.mauerreste(h,i,c)){
    if(((k.x0+k.x1)/2-h.x)*achse314.x+((k.z0+k.z1)/2-h.z)*achse314.z>0)continue;
    const g=new T.Group();let da=0;
    for(const m of meshe){m.updateWorldMatrix(true,false);const copy=new T.Mesh(m.geometry,m.material);copy.applyMatrix4(m.matrixWorld);if(!schneide(T,copy,{...k,form:{t,mitte:(k[t+'0']+k[t+'1'])/2,y:k.y1*.18,w:(k[t+'1']-k[t+'0'])*.62,h:k.y1*.92}},true))continue;copy.castShadow=true;g.add(copy);da++}
    if(da)ecken39.push({g,k});
  }
  /* Ein Haus hat auf allen Seiten dieselben Geschosse, sonst passen die Böden übereck nicht zusammen */
  const boeden=zuvor?zuvor.boeden:alle.find(z=>z.boeden)?.boeden||(stufe<5?geschosse39(h,i,s,q):null);
  const rueck=zuvor?.rueck??(stufe<5?rueck39(h,i,s,Object.assign(V(0,b.y1*.45,0),{[t]:(l+u)/2,[a]:rand}),(u-l)/2,b.y1*.42):0);
  let anzahl=0;
  const neben=stufe<5&&LAD&&!la?LAD.nebenan(i,s,l,u).filter(e=>e.luecke<tiefe-.2):[];
  if(la){LAD.loch(la,b,stufe);anzahl++}
  for(const e of neben)LAD.seite(e.L,s,b,stufe);
  if(stufe===5){LAD?.schliessen(i);for(const k of waende313.get(i)||[])o.entferne(k);waende313.delete(i);for(const [key,e] of ecken313)if(e.i===i){abbau313(e.gruppe);ecken313.delete(key)}}
  for(const m of meshe)if(schnitt(i,m,b)){o.frei(m);anzahl++}
  if(obj&&stufe===5)for(const m of meshe){
    o.frei(m);
    m.visible=false;
    if(m.geometry.userData.schnitt)m.geometry.setDrawRange(0,0);
  }
  if(!anzahl&&!zuvor)return null;
  o.schnitt39?.(h,stufe===5?null:b);
  if(stufe===5){
    for(const v of tragwerk(h)||[])if(v.gruppe)trupp.remove(v.gruppe);
    o.abbau257?.(h);h.licht268?.()}
  details(i,b,stufe===5);
  /* Schild, Markise und Front der Läden ragen weiter vor als die Hauswand, sonst bleiben sie vor den Trümmern stehen */
  if(stufe===5)for(const L of LAD?LAD.zu(i):[]){
    const f={[L.t+'0']:L.l-.3,[L.t+'1']:L.u+.3,y0:-1,y1:L.y+L.m.H+1.2},v=L.rand-L.n*.1,d=L.rand+L.n*1.6;
    f[L.a+'0']=Math.min(v,d);f[L.a+'1']=Math.max(v,d);details(i,f,true);
  }
  const original={x0:c.x0,x1:c.x1,z0:c.z0,z1:c.z1,y0:-1,y1:c.h};
  const teileAlt=offenTeile.get(i)||alle[0]?.teile||[c];
  for(const teil of teileAlt)o.entferne(teil);
  // Stair-step collision approximates the damaged curved boundary.
  let reste=stufe===5?[original]:teileAlt.map(c=>({x0:c.x0,x1:c.x1,z0:c.z0,z1:c.z1,y0:c.y0??-1,y1:c.h}));
  if(b.form){
    for(let j=0;j<5;j++){
      const lo=b.y0+j*(b.y1-b.y0)/5,hi=b.y0+(j+1)*(b.y1-b.y0)/5;
      const rand=Math.min(.99,Math.sqrt(Math.max(.04,1-((hi-b.form.y)/b.form.h)**2))+.06);
      const feld={...b,y0:lo,y1:hi,[t+'0']:b.form.mitte-(u-l)*.5*rand,[t+'1']:b.form.mitte+(u-l)*.5*rand};
      reste=reste.flatMap(r=>teile(r,feld));
    }
  }else reste=teile(original,b);
  const neu=reste.map(({y1,...p})=>({...p,h:y1,bau:c,bruch224:true}));
  for(const teil of neu)o.add(teil);
  if(stufe===5)offenTeile.delete(i);else offenTeile.set(i,neu);
  o.sicht(c);
  const vorigeGruppe=zuvor?.gruppe;
  for(const zuvor of (stufe===5?alle:alle.filter(z=>z.gruppe===vorigeGruppe))){const idx=stuerze.findIndex(f=>f.gruppe===zuvor.gruppe);if(idx>=0)stuerze.splice(idx,1)[0].phys?.ende();abbau313(zuvor.gruppe,g=>{for(const m of g.children)m.dispose?.()})}
  const moebel=[],defekt=Array.isArray(alt?.defekt)?alt.defekt:zuvor?.defekt||[];
  const gruppe=new T.Group();trupp.add(gruppe);
  const punkt=(f,y,d)=>a==='x'?V(rand+n*d,y,f):V(f,y,rand+n*d);
  const block=(f,y,d,breit,hoch,tief,mat)=>{
   const m=new T.Mesh(kasten,mat);m.position.copy(punkt(f,y,d));m.scale.set(a==='x'?tief:breit,hoch,a==='x'?breit:tief);
   m.receiveShadow=true;gruppe.add(m);return m;
  };
  const unten=la||neben.length?(la||neben[0].L).vol.y1+.06:0,voll=b.y1-unten>.6;
  if(stufe!==5){
  /* Rahmen beginnt erst hinter der zurückliegenden Fassade, sonst steht er als Kasten davor */
  const rt=Math.max(.5,tiefe-rueck-.12),rm=-tiefe+rt/2;
  /* Über einem Laden beginnt der eigene Raum erst in der nächsten Etage */
  const hoch=b.y1-unten;
  if(voll){block((l+u)/2,b.y1+.05,rm,u-l,.12,rt,innen);
  block((l+u)/2,unten+hoch/2,-tiefe-.03,u-l,hoch,.09,innen)}
  for(const k of [-1,1]){
   const f=k<0?l:u;
   /* An der Hausecke steht diese Wand gleich hinter der Nachbarseite. Deren Scheiben sitzen seit 3.12 tiefer (15 cm), die Wand bleibt dahinter. */
   const wandF=k<0?Math.max(f-.04,c[t+'0']+.27):Math.min(f+.04,c[t+'1']-.27);
   if(voll)block(wandF,unten+hoch/2,rm,.12,hoch,rt,innen);
   for(let j=0;j<5;j++)block(f-k*.12,.7+j*(b.y1-.9)/5,-.22-rueck,.55,.036,.034,stahl).rotation[a]=k*(j-2)*.14;
  }
  if(!unten)block((l+u)/2,.23,rm,u-l,.05,rt,beton);
  /* Neben dem Laden: der Streifen bis zu seiner Wand, daneben ein gewöhnlicher Raum */
  if(neben.length){
   const felder=neben.map(e=>({l:e.l,u:e.u,tiefe:Math.max(.05,e.luecke-.02)}));let frei=l;
   for(const e of [...neben].sort((x,y)=>x.l-y.l)){if(e.l-frei>.3)felder.push({l:frei,u:e.l,tiefe,wand:true});frei=Math.max(frei,e.u)}
   if(u-frei>.3)felder.push({l:frei,u,tiefe,wand:true});
   for(const f of felder){
    const m=(f.l+f.u)/2,w=f.u-f.l,d=-f.tiefe/2;block(m,.23,d,w,.05,f.tiefe,beton);block(m,unten-.03,d,w,.08,f.tiefe,innen);
    for(const k of [f.l,f.u])if(Math.abs(k-l)<.02||Math.abs(k-u)<.02)block(Math.max(c[t+'0']+.27,Math.min(c[t+'1']-.27,k)),unten/2,d,.12,unten,f.tiefe,innen);
    if(f.wand)block(m,unten/2,-f.tiefe-.03,w,unten,.09,innen);
    if(w>1.7&&f.tiefe>1.7)einrichten(gruppe,raeume39(h,i,{ort:(x,y,d)=>punkt(x,y,d-.10),tausch:a==='x',mitte:m,breit:w-.2,tiefe:f.tiefe-.2,y0:0,y1:2.4,a,satz0:5000+Math.round(f.l*10)%900*1000,wild:.3,boeden}),defekt,moebel,a);
   }
  }
  for(let j=0;j<10+stufe*4;j++){
   const m=new T.Mesh(stein,beton),v=.10+.19*Math.abs(Math.sin(j*3.79));
   m.position.copy(punkt(j%2?l+v:u-v,.24+v*.48,(j%5)*.34-.63+stufe*.08));
   m.scale.set(v,v*.6,v*1.35);m.rotation.set(j,j*.7,j*.13);gruppe.add(m);
  }
  // Exposed masonry, broken edge beams and fragments on the floor.
  const rubble=(f,y,d,v,j,mat)=>{
    const m=new T.Mesh(stein,mat);m.position.copy(punkt(f,y,d));
    m.scale.set(v,v*(.38+.25*Math.abs(Math.cos(j))),v*.72);m.rotation.set(j*.43,j*.84,j*.19);
    gruppe.add(m);
  };
  // Intersect each edge sample with exactly the same planes as the mesh.
  const contour=phi=>{
    const dx=Math.cos(phi)*b.form.w,dy=Math.sin(phi)*b.form.h;
    let dist=Math.min((u-l)*.5/Math.max(.001,Math.abs(dx)),dy>0?(b.y1-b.form.y)/dy:(b.form.y-.15)/-dy);
    for(let k=0;k<11;k++){
      const norm=Math.cos(phi-(k*Math.PI*2/11+.17));
      if(norm>0)dist=Math.min(dist,(.88+.09*Math.sin(k*39+b.form.mitte))/norm);
    }
    return [b.form.mitte+dx*dist,b.form.y+dy*dist];
  };
  for(let j=0;j<42;j++){
    const phi=-.29+(Math.PI+.58)*j/41;
    const [f,y]=contour(phi);
    const r=(.1+.15*Math.abs(Math.sin(j*13)))*Math.sqrt(stufe);
    if(j%2===0){
      const [f2,y2]=contour(phi+(Math.PI+.58)*2/41);
      const beam=block((f+f2)*.5,(y+y2)*.5,la?-.16:-.4,Math.hypot(f-f2,y-y2)+.18,r*.98,la?.36:.85,j%6?innen:beton);
      beam.rotation[a]=Math.atan2(y2-y,f2-f)*(a==='x'?-1:1);
    }
    rubble(f,y,-.11,r,j,j%3?beton:innen);
    if(j%4===0)block(f,y-.14,-.27,.039,r*3.5,.04,stahl).rotation[a]=Math.sin(j*14)*.9;
    rubble(l+(u-l)*(j*.618%1),.29+.12*Math.sin(j),.24+Math.sin(j*6.7)*1.17,r*1.41,j,beton);
  }
  /* Räume nach Nutzung des Hauses, Geschoss für Geschoss */
  if(voll)block((l+u)/2,unten+hoch/2,-tiefe-.02,u-l,hoch,.1,putz);
  if(voll)einrichten(gruppe,raeume39(h,i,{ort:(x,y,d)=>punkt(x,y,d-.10-rueck),tausch:a==='x',mitte,breit:u-l-.22,tiefe:Math.max(1.3,tiefe-.12-rueck),y0:0,y1:b.y1,a,wild:stufe>=3?.42:stufe===2?.22:.08,boeden,ab:unten?unten-.35:-1}),defekt,moebel,a);
  for(const [j39,Y] of (boeden||STANDARD39).entries()){
    if(!j39||Y>=b.y1-1.6||Y<unten-.2)continue;
    const dir=j39%2?1:-1,span=u-l;
    /* abgebrochene Decke: Kante, herabhängendes Stück, Bewehrung */
    block(mitte,Y-.04,-tiefe*.70,span,.24,tiefe*.58,beton);
    block(mitte+dir*span*.24,Y-.24,-tiefe*.26,span*.43,.21,tiefe*.24,beton).rotation[a]=dir*.28;
    for(let j=0;j<5;j++)block(l+span*(j+.5)/5,Y-.06,-tiefe*.36,.04,.04,tiefe*.18,stahl).rotation[a]=Math.sin(j*5)*.3;
  }
  if(!alt)for(let j=0;j<8;j++)splitter(punkt(l+(u-l)*(j+.5)/8,b.y1*.62,.18),a,n,glas,.12,j);
  }
  let sturz39=null;
  if(stufe===5){
    for(const e of etagen)gruppe.add(e.segment);
    /* Wassertürme und Klimageräte stehen als Instanzen auf dem Dach. Sie fallen als Kopie mit. */
    if(etagen.length&&!alt){const oben=etagen.find(e=>e.teil?.rolle==='dach')||etagen[etagen.length-1],M=new T.Matrix4();
      for(const [m,,W] of (h.abbau313?.inst||[]).slice(0,10)){if(!m.geometry)continue;const q=new T.Mesh(m.geometry,m.material);q.userData.geteilt=true;q.name='Dachaufbau';q.castShadow=true;M.makeTranslation(-oben.segment.position.x,-oben.segment.position.y,-oben.segment.position.z).multiply(m.matrixWorld).multiply(W);M.decompose(q.position,q.quaternion,q.scale);oben.segment.add(q)}}
    for(const e of ecken39){
      gruppe.add(e.g);const {k}=e,d=.75,hoch=k.y1*.72;
      for(const q of [k.x0<h.x-h.w*.25?{...k,x1:k.x0+d+.3}:{...k,x0:k.x1-d-.3},k.z0<h.z-h.d*.25?{...k,z1:k.z0+d+.3}:{...k,z0:k.z1-d-.3}]){const {y1,...w}=q;const teil={...w,y0:-1,h:hoch,bau:c,bruch224:true};o.add(teil);neu.push(teil)}
    }
    const lehne=V(0,0,0);if(richtung)lehne.copy(richtung);else{lehne[a]=n;lehne[t]=neigung}
    const optik={h,i,spar:o.spar(),richtung,lehne,kipp:richtung?.42:turm?.11+.10*Math.abs(neigung):.16,rauch:o.rauch39?.(),klang:o.klang39?(art,k)=>o.klang39(art,k,V(h.x,1.5,h.z)):null,treffer:q=>o.platte35?.(q),wackel:o.wackel39?k=>o.wackel39(k,V(h.x,0,h.z)):null,stoss:!!fallziel||sekundaer,
      nachher:S=>o.nachsturz39?.(V(h.x,S.hoehe,h.z),h,S.hoehe)};
    Object.assign(optik,{achse:achse314,platz:weg314.weit,fahrbahn:o.fahrbahn314,schlag:o.schlag314,sperre:o.sperre314,alt:!!alt||!etagen.length,nachbar:y=>anlehnen(h,weg314,achse314,y)});
    if(alt||!etagen.length){const S=F314.reste(T,h,i,optik);S.wachse(1);S.zeige(true);sturz39={gruppe:S.gruppe,kisten:S.kisten,ende:0,fall(){}}}
    else sturz39=F314.sturz(T,etagen,optik);
    gruppe.add(sturz39.gruppe);
    for(const k of sturz39.kisten){const teil={...k,bau:c,bruch224:true};o.add(teil);neu.push(teil)}
    const mit313=z=>{ sturz39.fall(z);if(!bleibt313.length)return;const A=sturz39.ablauf,los=z-A.vor;
      if(los>.16||z>=sturz39.ende)for(const [m,weg] of bleibt313.splice(0)){trupp.remove(m);weg?.(m)}
      else if(los>0)for(const [m] of bleibt313)m.position.y=(m.userData.y313??=m.position.y)-A.weg(z); };
    if(!alt){stuerze.push({fall:mit313,t:0,ende:sturz39.ende,phys:null,gruppe,nach314:sturz39.nach});sturz39.fall(0);o.einsturz?.(punkt(mid,1.2,1.6),turm,h,true,richtung)}
  }
  if(stufe===3){
   // Die beiden restlichen Stützen tragen die Decken über der Öffnung.
   for(const f of [l+.48,u-.48])block(f,b.y1/2,-.68,.37,b.y1,.43,beton);
  }
  if(stufe===4){
   // Offene Etagen und abgestürzte Geschossplatten. Die Mitte bleibt begehbar.
   for(const y of (boeden||STANDARD39).slice(1)){
    if(y>=b.y1-.4)break;
    block(mitte,y,-tiefe+.57,u-l,.28,1.14,beton);
    for(const f of [l+.26,u-.26])block(f,y,-tiefe*.56,.33,.23,tiefe*.82,stahl);
   }
   for(const f of [l+.62,u-.62]){
    const pos=punkt(f,0,-1.28);
    const teil={x0:pos.x-.55,x1:pos.x+.55,z0:pos.z-.55,z1:pos.z+.55,y0:0,h:.84,bau:c,bruch224:true};
    neu.push(teil);o.add(teil);
   }
   const menge=o.spar()?12:24, batch=new T.InstancedMesh(kasten,beton,menge);
   gruppe.add(batch);batch.frustumCulled=false;batch.userData.faellt311=true;
   const tmp=new T.Object3D();
   // Höchstens zwei Einstürze rechnen mit Rapier. Jeder weitere fällt über den festen Ablauf.
   const phys=stuerze.length<2?globalThis.CITY_PHYSIK237?.welt?.platten257?.(menge,u-l,b.y1):null;
   const ende=2.9;
   const basis=new T.Quaternion().setFromAxisAngle(V(0,1,0),a==='x'?n*Math.PI/2:n===1?0:Math.PI);
   const rot=new T.Quaternion();
   for(let j=0;j<Math.floor(b.y1/1.35);j++){
     const side=j%2?1:-1;
     const slab=block(side<0?l+.32:u-.32,1.1+j*1.33,-1.35,.9+.68*Math.abs(Math.sin(j*12)),.27,2.9,beton);
     slab.rotation[a]=side*(.21+.38*Math.cos(j));
   }
   const fall=(zeit)=>{
    phys?.schritt(zeit);
    for(let j=0;j<menge;j++){
     if(phys){
      const body=phys.teile[j].body,pos=body.translation(),r=body.rotation();
      tmp.position.copy(punkt(mitte+pos.x*(a==='x'?-n:n),pos.y,pos.z));
      tmp.quaternion.copy(basis).multiply(rot.set(r.x,r.y,r.z,r.w));
      tmp.scale.set((u-l)*.41,.29,1.82);
      tmp.updateMatrix();batch.setMatrixAt(j,tmp.matrix);continue;
     }
     const y0=4.5+(b.y1-5)*(j%6)/5,seit=j%2?1:-1;
     const t0=Math.max(0,zeit-.055*(j%6)),u0=Math.min(1,10*t0*t0/y0);
     const f=mitte+seit*((u-l)*.5-.67)*(.22+.78*u0);
     tmp.position.copy(punkt(f,y0*(1-u0)+.38+.10*(j%5),-.7-(j%4)*.52+u0*.33));
     tmp.scale.set(a==='x'?1.34:1.75,.28+.06*(j%3),a==='x'?1.75:1.34);
     tmp.rotation.set(.44*Math.cos(j)*u0,j*.06*u0,.63*Math.sin(j+1)*u0);
     tmp.updateMatrix();batch.setMatrixAt(j,tmp.matrix);
    }
    batch.instanceMatrix.needsUpdate=true;
    if(zeit>=ende&&batch.computeBoundingSphere){batch.computeBoundingSphere();batch.frustumCulled=true}
   };
   fall(alt?ende:0);if(alt)phys?.ende();
   if(!alt){stuerze.push({fall,t:0,ende,phys,gruppe});o.einsturz?.(punkt(mid,1.2,1.6),false,h,false,richtung)}
  }
  for(const mat of [innen,stahl,beton,putz,balken,licht]){
   for(const geo of [kasten,stein]){
    const arr=gruppe.children.filter(m=>m.userData.satz===undefined&&!m.isInstancedMesh&&m.material===mat&&m.geometry===geo);
    if(!arr.length)continue;
    const batch=new T.InstancedMesh(geo,mat,arr.length);
    arr.forEach((m,j)=>{m.updateMatrix();batch.setMatrixAt(j,m.matrix);gruppe.remove(m)});
    batch.receiveShadow=true;batch.computeBoundingSphere?.();batch.matrixAutoUpdate=false;gruppe.add(batch);
   }
  }
  if(alt?.aufbau){
    for(let j=0;j<=4;j++)block(l+(u-l)*j/4,4,.72,.095,8,.095,stahl);
    for(let j=0;j<4;j++)block(mid,1.8+j*2,.72,u-l+.36,.12,.92,beton);
  }
  const stand={rueck,boeden,moebel,defekt,richtung,zeit279:alt?.zeit279??Date.now(),druck,rest,kern,neigung,lager,i,seite:s,stufe,mid,teile:neu,gruppe,b,anzahl,ort:punkt((l+u)/2,1.45,0),
   key:s+mid.toFixed(2),vol:stufe<5&&voll?{y0:unten?unten-.1:0,y1:b.y1,[t+'0']:l,[t+'1']:u,[a+'0']:Math.min(rand,rand-tiefe*n),[a+'1']:Math.max(rand,rand-tiefe*n)}:null};
  const neuZonen=stufe===5?[stand]:[...alle.filter(x=>x!==zuvor),stand].sort((a,b)=>b.stufe-a.stufe);
  for(const z of neuZonen)z.teile=neu;
  liste.set(i,neuZonen[0]);weitere.set(i,neuZonen.slice(1));
  if(stufe<5)verbinde(i);
  if(!alt&&!sekundaer&&stufe>=4)folgeschaden(h,s,mid,stufe,richtung);
  if(!alt){
   const grob=o.spar();
   for(let j=0;j<(grob?7:16)&&flugteile.length<(grob?18:48);j++){
    const m=new T.Mesh(stein,beton);m.position.copy(punkt(l+(u-l)*(j+.5)/(grob?7:16),1.1+Math.abs(Math.sin(j))*2,.42));
    const r=.075+(j%4)*.045;m.scale.set(r,r*.8,r*1.36);trupp.add(m);
    const v=V(0,1.8+j%5,0);v[a]=n*(2+j%6);v[t]=Math.cos(j*7)*3;
    flugteile.push({m,v,r,t:0});
   }
   o.alarm(stand.ort);
   if(stufe<5){eckenPruefen(i,q,k);wankt(i,sekundaer)}
   o.bruch313?.(i);
   speichern();
  }
  return stand;
 }
 /* ---------- Wiederaufbau 3.13 ----------
    Was an einem Haus kaputt ist: 0 nichts, 1 nur Scheiben und Kratzer, 2 Löcher, 3 eingestürzt. */
 const ALT313=1200000;
 function brueche(i){
   const h=o.haeuser[i],Z=zonen(i),r={art:0,hoch:0,seiten:{},zeit:0};const seite=(s,t0,t1,y)=>{const q=r.seiten[s]||(r.seiten[s]={t0:1e9,t1:-1e9,y:0});q.t0=Math.min(q.t0,t0);q.t1=Math.max(q.t1,t1);q.y=Math.max(q.y,y);r.hoch=Math.max(r.hoch,y)};
   for(const z of Z){r.zeit=Math.max(r.zeit,z.zeit279||0);if(z.stufe===5){r.art=3;r.hoch=h.h;continue}r.art=Math.max(r.art,2);const t=z.seite[0]==='x'?'z':'x';seite(z.seite,z.b[t+'0'],z.b[t+'1'],z.b.y1)}
   for(const e of ecken313.values())if(e.i===i){r.art=Math.max(r.art,2);const c=h.koll;for(const [s,t,w] of [[e.sx,'z',e.sz],[e.sz,'x',e.sx]])seite(s,w[1]==='0'?c[t+'0']:c[t+'1']-3,w[1]==='0'?c[t+'0']+3:c[t+'1'],e.hoch)}
   for(const f of flecken.values()){if(f.i!==i||!f.gross&&!f.stufe)continue;r.zeit=Math.max(r.zeit,f.zeit||0);if(!f.gross){r.art=Math.max(r.art,1);continue}r.art=Math.max(r.art,2);const t=f.s[0]==='x'?'z':'x';seite(f.s,f.q[t]-f.gross,f.q[t]+f.gross,f.q.y+f.gross*1.2)}
   for(const v of hallen.get(h)||[])if(v.stufe){r.zeit=Math.max(r.zeit,v.zeit||0);r.art=Math.max(r.art,v.stufe>1?2:1);if(v.stufe>1)for(const s of ['x0','x1','z0','z1']){const a=s[0];if(Math.abs(v[a]-h.koll[s])<2.5)seite(s,h.koll[(a==='x'?'z':'x')+'0'],h.koll[(a==='x'?'z':'x')+'1'],h.koll.boden.yDecke+.5)}}
   for(const L of LAD?LAD.offen.values():[])if(L.i===i&&!LAD.unversehrt(L)){r.zeit=Math.max(r.zeit,L.zeit||0);r.art=Math.max(r.art,L.bruch?2:1);if(L.bruch)seite(L.seite,L.l,L.u,L.y+L.m.H+.3)}
   return r;
 }
 /* Setzt ein Haus in den heilen Zustand zurück. schritte: statt alles in einem Bild zu tun, liefert es eine Liste von Arbeiten. */
 function heile(i,schritte){
   const h=o.haeuser[i],c=h?.koll;if(!c||vorbereitung.some(v=>v.i===i)||wanken.some(w=>w.i===i)||stuerze.some(s=>zonen(i).some(z=>z.gruppe===s.gruppe)))return false;
   schneideNach(0,i);const arbeiten=[],Z=zonen(i),fiel=Z[0]?.stufe===5;
   const fort=g=>{if(!g)return;trupp.remove(g);g.traverse?.(m=>{if(m.isInstancedMesh)m.dispose?.();else if(m.geometry&&m.geometry!==kasten&&m.geometry!==stein&&m.geometry!==ring)m.geometry.dispose()})};
   for(const z of Z)fort(z.gruppe);
   for(const [key,f] of flecken)if(f.i===i){for(const m of [f.rand,f.risse,f.grund])fort(m);flecken.delete(key)}
   for(const [key,e] of ecken313)if(e.i===i){fort(e.gruppe);ecken313.delete(key)}
   for(const key of [...ecktreffer.keys()])if(/^(\d+)x/.exec(key)?.[1]===String(i))ecktreffer.delete(key);
   for(let j=folgen.length-1;j>=0;j--)if(folgen[j].b===h)folgen.splice(j,1);
   for(const v of hallen.get(h)||[]){if(v.gruppe){fort(v.gruppe);v.gruppe=null}v.energie=0;v.stufe=undefined}
   for(const L of LAD?LAD.zu(i):[])if(L.schutt){fort(L.schutt);L.schutt=null}
   LAD?.heile?.(i);
   if(c.boden?.heil313){c.boden.teile=c.boden.heil313;c.boden.heil313=null}
   o.bruchRaus313?.(c);o.rein313?.(c);
   liste.delete(i);weitere.delete(i);offenTeile.delete(i);waende313.delete(i);
   for(const [m,e] of heil){
     if(!e.l.some(q=>q.i===i))continue;
     arbeiten.push(()=>{
       e.l=e.l.filter(q=>q.i!==i);const u=m.userData,war=m.geometry;
       m.geometry=e.g;if(war!==e.g&&war.userData.schnitt)war.dispose();
       if(u.voll!==undefined||e.voll!==undefined){u.voll=e.voll;u.marken=e.marken;u.L=e.L;if(!e.marken)e.g.drawRange.count=Infinity;u.bruch224=false}
       const rest=e.l;e.l=[];heil.delete(m);
       /* Was an Nachbarhäusern noch offen ist, kommt wieder hinein */
       if(rest.length){if(u.voll)m.geometry=u.voll;for(const q of rest)schnitt(q.i,m,q.b);if(u.voll!==undefined||e.voll!==undefined){u.marken=null;u.voll=u.L=null;u.bruch224=true}const n=heil.get(m);if(n){n.voll=e.voll;n.marken=e.marken;n.L=e.L}}
     });
   }
   arbeiten.push(()=>{
     const obj=o.modell(h);if(fiel&&obj)obj.traverse(m=>{if(m.isMesh)m.visible=true});
     if(fiel){o.aufbau313?.(h);h.lichtAn313?.()}
     o.schnitt39?.(h,null);o.sicht(c);o.schatten313?.();speichern();
   });
   if(schritte)return arbeiten;for(const f of arbeiten)f();return true;
 }
 function speichern(){
   try{localStorage.setItem(schluessel,JSON.stringify({seed:o.seed,saeulen:[...hallen].flatMap(([h,vs])=>{
     const i=o.haeuser.indexOf(h);
     return liste.get(i)?.stufe===5?[]:vs.filter(v=>v.energie).map(v=>[i,v.id,v.y,v.energie,v.zeit])
   }),loecher:[...flecken.values()].filter(f=>f.gross).map(f=>[f.q.x,f.q.y,f.q.z,f.gross,f.zeit]),laser:[...flecken.values()].filter(f=>f.stufe).map(f=>[f.q.x,f.q.y,f.q.z,f.energie,f.zeit]),stellen:[...liste.keys()].flatMap(zonen).map(({i,seite,stufe,mid,lager,kern,neigung,zeit279,richtung,defekt})=>({i,seite,stufe,mid,lager,kern,neigung,zeit279,richtung,defekt})),ecken:[...ecken313.values()].map(e=>[e.i,e.sx,e.sz,+e.hoch.toFixed(2),e.zeit]),laeden:LAD?LAD.sichern():[]}))}catch{}
 }
 function laden(){
  let data;try{data=JSON.parse(localStorage.getItem(schluessel))}catch{return}
  if(data?.seed!==o.seed||!Array.isArray(data.stellen))return;
  for(const a of data.stellen.slice(0,160)){
   const h=o.haeuser[a?.i];if(!h||!Number.isInteger(a.i)||!['x0','x1','z0','z1'].includes(a.seite)||![1,2,3,4,5].includes(a.stufe)||!Number.isFinite(a.mid))continue;
   /* Während der Pause hat die Stadt weitergebaut: Was älter ist, steht wieder (bauhof313.js) */
   if(Number.isFinite(a.zeit279)&&Date.now()-a.zeit279>ALT313)continue;
   const q=V(h.x,2,h.z);q[a.seite[0]==='x'?'z':'x']=a.mid;treffer(q,0,a);
  }
  if(Array.isArray(data.ecken))for(const e of data.ecken.slice(0,64)){
    if(!Array.isArray(e)||!Number.isInteger(e[0])||!o.haeuser[e[0]]?.koll||!/^x[01]$/.test(e[1])||!/^z[01]$/.test(e[2])||!(e[3]>2&&e[3]<9)||!Number.isFinite(e[4])||Date.now()-e[4]>ALT313)continue;
    eckBruch(e[0],e[1],e[2],{hoch:e[3],zeit:e[4]});
  }
  LAD?.laden(data.laeden);
  if(Array.isArray(data.saeulen))for(const hit of data.saeulen.slice(0,480)){
    if(!Array.isArray(hit)||hit.length!==5||!hit.every(Number.isFinite))continue;
    const [i,id,y,e,zeit]=hit,h=o.haeuser[i];if(!h?.koll||Date.now()-zeit>ALT313)continue;
    const v=tragwerk(h)?.find(p=>p.id===id);if(v)saeule(h,v,V(v.x,y,v.z),e,{zeit});
  }
  if(Array.isArray(data.laser))for(const hit of data.laser.slice(0,72)){
    if(!Array.isArray(hit)||hit.length!==5||!hit.every(Number.isFinite)||Date.now()-hit[4]>ALT313)continue;
    strahl(V(...hit.slice(0,3)),hit[3],hit[4]);
  }
  if(Array.isArray(data.loecher))for(const hit of data.loecher.slice(0,40)){
    if(!Array.isArray(hit)||hit.length!==5||!hit.every(Number.isFinite)||!(hit[3]>0&&hit[3]<5)||Date.now()-hit[4]>ALT313)continue;
    strahl(V(...hit.slice(0,3)),1,hit[4],hit[3]);
  }
  schneideNach();      // beim Laden gleich fertig, es sieht noch niemand hin
 }
 function takt(dt){
  schneideNach(7);
  if(vorbereitung.length){
   const v=vorbereitung[0];v.t-=dt;
   if(v.etagen.length<v.count){
    v.etagen.push(v.geschoss(v.etagen.length));
    if(v.t<=0){v.t=.07;const R=o.rauch39?.(),w=v.etagen.length*2.4,B=B39.bauart(v.h);R?.rieseln({x:v.h.x+Math.cos(w)*v.h.w*.52,y:v.h.h*(.2+.6*Math.abs(Math.sin(w))),z:v.h.z+Math.sin(w)*v.h.d*.52},3,{ziegel:B.ziegel});o.klang39?.('knirsch',.6,V(v.h.x,2,v.h.z))}
   }else{vorbereitung.shift();v.fertig(v.etagen)}
  }
  for(let j=wanken.length-1;j>=0;j--){
    const w=wanken[j],B=B39.bauart(w.h);w.t-=dt;
    if((w.knirsch-=dt)<=0){w.knirsch=.16;const v=Math.random()*6.283;o.rauch39?.()?.rieseln({x:w.h.x+Math.cos(v)*w.h.w*.52,y:2+Math.random()*w.h.h*.6,z:w.h.z+Math.sin(v)*w.h.d*.52},3,{ziegel:B.ziegel});if(Math.random()<.5)o.klang39?.('knirsch',.7,V(w.h.x,2,w.h.z))}
    if(w.t>0)continue;wanken.splice(j,1);if(liste.get(w.i)?.stufe===5)continue;
    const S=w.s,l=Math.hypot(S.schub.x,S.schub.z),a=Math.abs(S.schub.x)>Math.abs(S.schub.z)?'x':'z',r=l>.22?V(S.schub.x/l,0,S.schub.z/l):undefined;
    treffer(V(w.h.x+(r?r.x*w.h.w/2:0),1.5,w.h.z+(r?r.z*w.h.d/2:0)),1,null,w.sekundaer,{h:w.h,seite:a+(S.schub[a]>0?'1':'0'),richtung:r});
  }
  for(let j=folgen.length-1;j>=0;j--){
    const f=folgen[j];if((f.zeit-=dt)>0)continue;
    folgen.splice(j,1);
    const marke={i:o.haeuser.indexOf(f.b),seite:['x0','x1','z0','z1'].sort((a,b)=>Math.abs(f.q[a[0]]-f.b.koll[a])-Math.abs(f.q[b[0]]-f.b.koll[b]))[0]};
    treffer(f.q,f.stufe===5?2:1,null,true,null,marke);
    for(let n=0;n<3;n++){
      const p=f.q.clone();p.y=5.1+n*3.55;p[f.t]+=n*.52;
      if(p.y<f.b.h-.6)strahl(p,3);
    }
    o.staub268?.(f.q,1);
  }
  for(let i=stuerze.length-1;i>=0;i--){
   const f=stuerze[i];f.t+=dt;f.fall(f.t);
   if(f.t>=f.ende){f.phys?.ende();stuerze.splice(i,1);if(f.nach314)raeumung314.push({t:0,f:f.nach314})}
  }
  /* Nach dem Einsturz wird die Fahrbahn geräumt */
  for(let i=raeumung314.length-1;i>=0;i--){const f=raeumung314[i];f.t+=dt;if(f.f(f.t)===false)raeumung314.splice(i,1)}
  const phys=globalThis.CITY_PHYSIK237?.welt;
  if(phys)phys.takt(dt,flugteile,o,o.gegner?.()||[]);
  for(let j=flugteile.length-1;j>=0;j--){
   const f=flugteile[j];f.t+=dt;
   if(f.t>2.6){phys?.entfernen(f);trupp.remove(f.m);flugteile.splice(j,1);continue}
   if(f.ruht||phys?.hat(f))continue;
   const n=Math.max(1,Math.ceil(dt*90));
   for(let i=0;i<n;i++)if(!flug(f.m.position,f.v,dt/n,f.r,o.trifft,o.boden)){f.ruht=true;break}
   f.m.rotation.x+=dt*4;f.m.rotation.z+=dt*f.v.x;
  }
 }
 /** Beim Laden: Fassadenbilder abtasten und je Material ein unsichtbares Netz anlegen, damit der erste Treffer nicht ruckelt. */
 function bereit39(){
   const g=new T.Group(),F=new T.Color(1,1,1),inst=(geo,m,farbe)=>{const q=new T.InstancedMesh(geo,m,1);if(farbe)q.setColorAt(0,F);g.add(q)};g.visible=false;g.name='Vorrat Zerstörung';
   inst(kasten,matRaum,true);inst(kasten,matHell,true);g.add(new T.Mesh(scherbe,glasZacken));
   const v=scherbe.clone();v.setAttribute('color',new T.BufferAttribute(new Float32Array(v.attributes.position.count*3).fill(1),3));g.add(new T.Mesh(v,new T.MeshStandardMaterial({vertexColors:true,roughness:1})));inst(stein,new T.MeshStandardMaterial({roughness:.97}),true);
   if(LAD)g.add(LAD.vorrat());trupp.add(g);LAD?.bereit();const da=new Set();let n=0;
   for(const h of o.haeuser){const m=o.modell(h);if(!m||da.has(h.modell))continue;da.add(h.modell);m.traverse(q=>{if(q.isMesh&&!q.geometry.attributes.aIrMass)for(const x of [].concat(q.material))if(x?.map&&!bilder39.has(x.map)){bild39(x.map);n++}})}
   return n;
 }
 return {nachschnitt,schneideNach,laeden314,platz314,bereit39,standfest,kannFallen,wanken,ecken313,eckBruch,heile,brueche,laeden:LAD,begehbar,vorbereitung,moebelStrahl,tragwerk,bilanz,liste,zonen,folgen,treffer,takt,suche,laden,stuerze,flugteile,strahl,flecken,haut,scheiben39,glasDreieck};
}
root.CITY_DYNAMIK={teile,flug,schneide,stadt};
})(typeof window==='undefined'?module.exports:window);
