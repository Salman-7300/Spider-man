/* Dynamische Stadt. Die Szene und die Kollisionswelt teilen dieselbe Schnittbox. */
(function(root){
'use strict';
const axes=['x','y','z'];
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
function schneide(T,m,b,innen=false){
 const g=m.geometry,attr=g.attributes,idx=g.index?.array,P=attr.position;
 if(!P||m.isInstancedMesh||m.isSkinnedMesh)return false;
 m.updateWorldMatrix(true,false);
 const inv=m.matrixWorld.clone().invert();
 const min=new T.Vector3(b.x0,b.y0,b.z0),max=new T.Vector3(b.x1,b.y1,b.z1);
 if(!g.boundingBox)g.computeBoundingBox();
 const nah=new T.Box3(min,max).applyMatrix4(inv);
 if(!g.boundingBox.intersectsBox(nah))return false;
 // Originalindizes bleiben für alle vollständig intakten Dreiecke erhalten.
 const neu=[],zusatz=[],gruppen=[],v=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 let anders=false;
 const emit=(poly)=>{
  if(poly.length<3)return;
  const start=P.count+zusatz.length;
  zusatz.push(...poly);
  for(let i=2;i<poly.length;i++)neu.push(start,start+i-1,start+i);
 };
 // Additional oblique clipping planes in facade coordinates. Keep UV interpolation.
 const ebenen=Array.from({length:6},(_,k)=>{
   const a=k>>1,grenze=b[axes[a]+(k%2)],sign=k%2?-1:1;
   return p=>(p[a]-grenze)*sign;
 });
 if(b.form){
   const {t,mitte,y,w,h}=b.form,ix=t==='x'?0:2;
   for(let j=0;j<11;j++){
     const winkel=j*Math.PI*2/11+.17,nx=Math.cos(winkel)/w,ny=Math.sin(winkel)/h;
     const rand=.88+.09*Math.sin(j*39+mitte);
     ebenen.push(p=>rand-(p[ix]-mitte)*nx-(p[1]-y)*ny);
   }
 }
 const lerp=(a,c,u)=>a.map((n,i)=>n+(c[i]-n)*u);
 // Fast alle Dreiecke liegen weit weg vom Schnitt. Sie scheiden vorab an der lokalen Kiste
 // aus, ohne Vektoren und Matrizen. Der genaue Test unten bleibt unverändert.
 const A=nah.expandByScalar(.002).min,B=nah.max;
 const roh=!P.isInterleavedBufferAttribute&&!P.normalized&&P.itemSize===3?P.array:null;
 const fern=(i,k,l,o,a,b)=>{const p=roh[i*3+o],q=roh[k*3+o],r=roh[l*3+o];return p<a&&q<a&&r<a||p>b&&q>b&&r>b};
 for(const gr of g.groups.length?g.groups:[{start:0,count:idx?.length??P.count,materialIndex:0}]){
  const start=neu.length;
  for(let j=gr.start;j<gr.start+gr.count;j+=3){
   const ia=idx?idx[j]:j,ib=idx?idx[j+1]:j+1,ic=idx?idx[j+2]:j+2;
   if(roh&&(fern(ia,ib,ic,0,A.x,B.x)||fern(ia,ib,ic,2,A.z,B.z)||fern(ia,ib,ic,1,A.y,B.y))){if(!innen)neu.push(ia,ib,ic);continue}
   v[0].fromBufferAttribute(P,ia).applyMatrix4(m.matrixWorld);
   v[1].fromBufferAttribute(P,ib).applyMatrix4(m.matrixWorld);
   v[2].fromBufferAttribute(P,ic).applyMatrix4(m.matrixWorld);
   let frei=false;
   for(const a of axes)if(Math.max(v[0][a],v[1][a],v[2][a])<=b[a+'0']||Math.min(v[0][a],v[1][a],v[2][a])>=b[a+'1']){frei=true;break}
   if(frei){if(!innen)neu.push(ia,ib,ic);continue}
   anders=true;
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
  if(g.groups.length)gruppen.push({start,count:neu.length-start,materialIndex:gr.materialIndex});
 }
 if(!anders)return false;
 const h=new T.BufferGeometry(),ids=[],map=new Int32Array(P.count+zusatz.length);
 // Kacheln teilen oft große Attribute. Nur die benutzten Punkte übernehmen.
 for(let j=0;j<neu.length;j++){
  const id=neu[j];if(!map[id])map[id]=ids.push(id);
  neu[j]=map[id]-1;
 }
 for(const [name,A] of Object.entries(attr)){
  const s=A.itemSize,src=A.array,buf=new src.constructor(ids.length*s);
  const weite=A.isInterleavedBufferAttribute?A.data.stride:s,ab=A.isInterleavedBufferAttribute?A.offset:0;
  let o=0;
  for(const id of ids){
   if(id<P.count){for(let j=0,q=id*weite+ab;j<s;j++)buf[o++]=src[q++];continue}
   const w=zusatz[id-P.count],x=w[3]*weite+ab,y=w[4]*weite+ab,z=w[5]*weite+ab;
   for(let j=0;j<s;j++)buf[o++]=src[x+j]*w[6]+src[y+j]*w[7]+src[z+j]*w[8];
  }
  h.setAttribute(name,new T.BufferAttribute(buf,s,A.normalized));
 }
 h.setIndex(neu);h.groups=gruppen;h.computeBoundingSphere();h.userData.schnitt=true;
 m.geometry=h;if(!innen&&g.userData.schnitt)g.dispose();return true;
}
function stadt(T,o){
 const V=(...a)=>new T.Vector3(...a),trupp=new T.Group(),liste=new Map(),flugteile=[],stuerze=[];
 trupp.name='Einsatzstellen';o.szene.add(trupp);
 const stein=new T.DodecahedronGeometry(1),beton=new T.MeshStandardMaterial({color:0x80766b,roughness:.97});
 const kasten=new T.BoxGeometry(),innen=new T.MeshStandardMaterial({color:0x504943,roughness:.96});
 const stahl=new T.MeshStandardMaterial({color:0x49382f,metalness:.6,roughness:.56});
 const schluessel='city_swing_bauschaeden_v1';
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
   const schnitt={x0:v.x0-.04,x1:v.x1+.04,z0:v.z0-.04,z1:v.z1+.04,y0:.37,y1:v.h-.07};
   if(stufe===2){
     const a=Math.abs(q.x-v.x)>Math.abs(q.z-v.z)?'x':'z';
     schnitt[a+(q[a]>=v[a]?'0':'1')]=v[a];schnitt.y0=y-.37;schnitt.y1=y+.36;
   }
   if(stufe>=2){
     for(const m of haut(h,i))if(schneide(T,m,schnitt))o.frei(m);
     o.sicht(c);
   }
   if(stufe===3)b.teile=b.teile.filter(t=>t.komp!==v.id);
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
   if(!alt)speichern();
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
 function haut(h,i){
   const obj=o.modell(h),arr=[];
   if(obj)obj.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh)arr.push(m)});
   else for(const m of o.fassaden||[])if(m.visible&&m.userData.bauten?.includes(i))arr.push(m);
   return arr;
 }
 // Build a small closed office only behind a broken pane. Batch by material.
 const licht=new T.MeshBasicMaterial({color:0xffe6af}),putz=new T.MeshStandardMaterial({color:0xa79c88,roughness:.94});
 const balken=new T.MeshStandardMaterial({color:0x705038,roughness:.85});
 function raum(f,r,gl){
   if(f.grund){trupp.remove(f.grund);f.grund.traverse(m=>m.dispose?.())}
   const group=f.grund=new T.Group();trupp.add(group);group.name='Schnitt · '+f.stoff;
   group.position.copy(f.pos);group.rotation.y=f.s[0]==='x'?(f.s[1]==='1'?1:-1)*Math.PI/2:f.s[1]==='1'?0:Math.PI;
   const obj=new T.Object3D(),listen=new Map();
   function box(x,y,z,w,h,d,mat,roll=0){
     if(!listen.has(mat))listen.set(mat,[]);
     obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.z=roll;obj.updateMatrix();listen.get(mat).push(obj.matrix.clone());
   }
   const w=r*1.35,h=r*1.48,d=gl?2.16:.42+r*.73;
   box(0,0,-d,w*2,h*2,.14,gl?putz:kohle);
   for(const sign of [-1,1]){
     box(sign*w,0,-d/2,.12,h*2,d,gl?innen:beton);
     box(0,h*sign,-d/2,w*2,.09,d,gl?innen:beton);
   }
   if(gl){
     box(-w*.54,-h*.19,-d+.17,w*.38,h*1.58,.26,stahl);
     box(.15,-h*.42,-1.34,w*1.29,.10,.53,balken);
     box(.18,-h*.42+.24,-1.39,.54,.39,.09,kohle);
     box(.06,h*.79,-1.42,.84,.075,.63,licht);
     for(const sign of [-1,1])box(.15+sign*w*.53,-h*.72,-1.32,.08,h*.57,.39,balken);
   }else{
     for(let j=0;j<7;j++)box(Math.sin(8*j)*r*.8,Math.cos(j*2.7)*r*.92,-d*.82,r*.51,r*.54,d*.26,f.stoff==='holz'?balken:f.stoff==='ziegel'?ziegel:beton,j);
     if(f.stoff==='beton'||f.stoff==='stahl')for(const sign of [-1,1])box(sign*r*.4,0,-.28,.034,2*h,.035,stahl,sign*.15);
   }
   for(const [mat,ls] of listen){const batch=new T.InstancedMesh(kasten,mat,ls.length);ls.forEach((v,i)=>batch.setMatrixAt(i,v));batch.frustumCulled=false;group.add(batch)}
 }
 // Furniture stays separate from the batched walls so a second shot can hit it.
 const stoff35=new T.MeshStandardMaterial({color:0x357787,roughness:.92}),email35=new T.MeshStandardMaterial({color:0xe8dbc4});
 function moebelStrahl(von,nach,bis,test){
   for(const z of liste.values())for(const w of zonen(z.i)){
     if(!w.moebel?.length||w.ort.distanceToSquared(von)>14400)continue;
     for(const m of w.moebel)if(m.visible)bis=Math.min(bis,test(von,nach,m.userData.kasten35,0));
   }
   return bis;
 }
 function inventar(q,strahl){
   for(const z of liste.values())for(const w of zonen(z.i)){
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
       m.visible=false;splitter(m.position,w.seite[0],w.seite[1]==='1'?1:-1,m.material,.12,nr);
     }
     w.defekt.push(nr);speichern();return true;
   }
 }
 function strahl(q,energie=1,zeit=0){
   if(!Number.isFinite(q.x+q.y+q.z+energie)||energie<=0||q.y<.2)return;
   if(!zeit&&inventar(q,true))return;
   const ziel=suche(q,.78);
   if(ziel?.v)return zeit?null:saeule(ziel.h,naechste(ziel.h,q,.13),q,energie*.34);
   if(!ziel)return;
   const {h,seite:s}=ziel,c=h.koll,i=o.haeuser.indexOf(h);
   if(c.boden&&q.y<c.boden.yDecke+1.5||q.y>c.h||liste.get(i)?.stufe===5)return;
   const a=s[0],t=a==='x'?'z':'x',n=s[1]==='1'?1:-1;
   let f;
   for(const z of flecken.values())if(z.h===h&&z.s===s&&z.q.distanceToSquared(q)<.55){f=z;break}
   if(!f){
     if(flecken.size>=72)return;
     const meshes=haut(h,i),dir=V();dir[a]=-n;
     const start=q.clone();start[a]=c[s]+n*1.6;
     for(const m of meshes)m.updateWorldMatrix(true,false);
     const hit=new T.Raycaster(start,dir,0,3.8).intersectObjects(meshes,false)[0];
     const mat=hit?.object.material,material=Array.isArray(mat)?mat[hit.face.materialIndex]:mat;
     const name=(material?.name||'')+' '+(hit?.object.name||'');
     const stoff=/glass|glas|window|fenster|interior|innenraum/i.test(name)||material?.transparent&&material.opacity<.85?'glas':
       /brick|ziegel/i.test(name)?'ziegel':/metal|stahl/i.test(name)?'stahl':/wood|holz/i.test(name)?'holz':
       /concrete|beton/i.test(name)?'beton':(q.y%3.55>.85&&q.y%3.55<3.19?'glas':'beton');
     const pos=hit?.point.clone()||q.clone();pos[a]+=n*.05;
     const rand=new T.Mesh(ring,glut);rand.position.copy(pos);rand.rotation.y=a==='x'?n*Math.PI/2:n===1?0:Math.PI;
     trupp.add(rand);
     f={h,s,q:q.clone(),pos,stoff,rand,energie:0,stufe:0,zeit:zeit||Date.now(),i};flecken.set(rand,f);
   }
   f.energie+=energie;
   const gl=f.stoff==='glas',limit={glas:1,ziegel:3,holz:2,beton:5,stahl:9}[f.stoff];
   const level=Math.min(3,Math.floor(f.energie/limit));
   if(!f.stufe)f.rand.scale.setScalar(.095+.043*Math.min(f.energie,5));
   if(level<=f.stufe)return f;
   f.stufe=level;
   const r=(gl?.53:.23)*Math.sqrt(level),b={y0:Math.max(.15,f.q.y-r*1.22),y1:f.q.y+r*1.22};
   b[t+'0']=f.q[t]-r;b[t+'1']=f.q[t]+r;b[s]=c[s]+n*1.7;b[a+(n>0?'0':'1')]=c[s]-n*(gl?1.8:.36+level*.24);
   b.form={t,mitte:f.q[t],y:f.q.y,w:r,h:r*1.22};
   for(const m of haut(h,i))if(schneide(T,m,b))o.frei(m);
   o.details(b);o.sicht(c);
   trupp.remove(f.rand);
   if(f.risse){trupp.remove(f.risse);f.risse.geometry.dispose()}
   const linien=[];
   for(let j=0;j<12;j++){
     const winkel=j*2.39996;let p=f.pos.clone();
     for(let k=0;k<5;k++){
       const q=f.pos.clone(),d=r*(.76+k*(.14+.09*Math.sin(j*13)));
       q[t]+=Math.cos(winkel+.064*Math.sin(k*21+j))*d;q.y+=Math.sin(winkel)*d*1.18;
       if(k)linien.push(p,q);p=q;
     }
   }
   f.risse=new T.LineSegments(new T.BufferGeometry().setFromPoints(linien),gl?rissGlas:rissStein);trupp.add(f.risse);
   raum(f,r,gl);
   if(zeit)return f;
   f.zeit=Date.now();speichern();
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
 function treffer(q,k=1,alt=null,sekundaer=false,fallziel=null,nachbar=null){
  if(!Number.isFinite(q.x+q.y+q.z+k)||q.y<-.1)return null;
  if(!alt&&!fallziel&&!sekundaer&&k>0)inventar(q,false);
  const ziel=nachbar?{h:o.haeuser[nachbar.i],seite:nachbar.seite,v:naechste(o.haeuser[nachbar.i],q,2.8)}:fallziel|| (alt?{h:o.haeuser[alt.i],seite:alt.seite}:suche(q));
  if(ziel?.v)return saeule(ziel.h,ziel.v,q,k,null,sekundaer);
  if(!fallziel&&ziel?.h?.koll?.boden&&alt?.stufe!==5)return null;
  if(!ziel?.h||!Number.isFinite(q.x+q.z+q.y)||q.y<-.1||(!fallziel&&q.y>8))return null;
  const {h,seite}=ziel,i=o.haeuser.indexOf(h);
  const alle=zonen(i),quer=seite[0]==='x'?'z':'x';
  if(alle[0]?.stufe===5)return alle[0];
  const zuvor=alle.find(v=>v.seite===seite&&Math.abs(q[quer]-v.mid)<Math.max(3,Math.min(4.5,(v.b[quer+'1']-v.b[quer+'0'])/2+.5)));
  if(!zuvor&&alle.length>=5)return null;
  if(!zuvor&&liste.size>=32&&!fallziel)return null;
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
  const turm=!!fallziel||!h.basis268&&(!h.aufstockung||h.aufsatz268)&&h.h>28&&h.h<=78&&h.d<=26&&h.w<=26&&/^Turm_/.test(h.modell||'');
  const reserve=turm?Math.ceil(h.h/18):0;
  let kern=alt?.kern??zuvor?.kern??reserve;
  const neigung=alt?.neigung??Math.max(-1,Math.min(1,(zuvor?.neigung||0)+offset*.09+moment*.18));
  if(turm&&!alt&&zuvor?.stufe===4&&last<.7)kern=Math.max(0,kern-k*(1+Math.max(0,rest)*.16)*Math.max(.25,1-Math.abs(offset)*.12));
  if(turm&&zuvor?.stufe===4){zuvor.kern=kern;zuvor.neigung=neigung}
  const ganz=!!zuvor&&zuvor.stufe===4&&((turm&&kern<=0)||(h.h<=28&&h.h>10&&h.w<=22&&h.d<=22))&&last<.31;
  const stufe=fallziel?5:alt?alt.stufe:ganz?5:zuvor?.stufe===3 && last<1.6 && k>0 && h.h>10 ? 4 : Math.min(3,(zuvor?.stufe||0)+k);
  if(zuvor?.stufe>=stufe){zuvor.lager=lager;zuvor.druck=druck;zuvor.rest=rest;zuvor.zeit279=Date.now();if(!alt)speichern();return zuvor;}
  const s=zuvor?.seite||seite,a=s[0],t=a==='x'?'z':'x',n=s[1]==='1'?1:-1;
  const c=h.koll,rand=c[s],r=Math.min([0,1.55,2.38,3.15,4.35,5][stufe],(c[t+'1']-c[t+'0'])/2-.55);
  const mid=zuvor?.mid??Math.max(c[t+'0']+r+.35,Math.min(c[t+'1']-r-.35,q[t]));
  const l=Math.max(c[t+'0']+.18,mid-r),u=Math.min(c[t+'1']-.18,mid+r);
  const tiefe=Math.min([0,1.6,3.2,5.6,7.2,9][stufe],c[a+'1']-c[a+'0']-.5);
  const b={y0:-1.1,y1:[0,3.35,4.55,6.65,Math.min(16.2,c.h-.7),c.h+1][stufe]};
  b[t+'0']=l;b[t+'1']=u;b[s]=rand+2.6*n;b[a+(n>0?'0':'1')]=rand-tiefe*n;
  if(stufe===5)Object.assign(b,{x0:c.x0-.15,x1:c.x1+.15,z0:c.z0-.15,z1:c.z1+.15,y1:c.h+7});
  if(stufe<5)b.form={t,mitte:(l+u)/2,y:b.y1*.29,w:(u-l)*.55,h:b.y1*.83};
  for(const [key,f] of flecken)if(f.h===h&&(stufe===5||(f.s===s&&f.q.y<b.y1&&f.q[t]>l&&f.q[t]<u))){
    trupp.remove(f.rand);if(f.risse){trupp.remove(f.risse);f.risse.geometry.dispose()}if(f.grund){trupp.remove(f.grund);f.grund.traverse(m=>m.dispose?.())}flecken.delete(key);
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
  // Capture the real facade in horizontal sections before removing its collision box.
  const etagen=[];
  if(stufe===5&&!alt){
    const count=turm?Math.min(o.spar()?7:12,Math.ceil(h.h/5)):o.spar()?4:7;
    for(let j=0;j<count;j++){
      const H=turm?(h.aufstockung||c.h):c.h,lo=H*j/count,hi=j===count-1?b.y1:H*(j+1)/count;
      const segment=new T.Group();
      segment.position.set(h.x,(lo+hi)/2,h.z);
      const sectionCount=turm?2:1;
      for(let side=0;side<sectionCount;side++){
        const part=new T.Group(),clip={...b,y0:lo-.001,y1:hi+.001};
        if(turm){
          const spalt=h[t]+Math.sin(j*13.72+i)*h[t==='x'?'w':'d']*.145;
          clip[t+(side===0?'1':'0')]=spalt;
        }
        part.userData.seite=side===0?-1:1;
        for(const m of meshe){
          m.updateWorldMatrix(true,false);
          const copy=new T.Mesh(m.geometry,m.material);
          copy.applyMatrix4(m.matrixWorld);
          if(!schneide(T,copy,clip,true))continue;
          copy.position.sub(segment.position);part.add(copy);
        }
        segment.add(part);
      }
      etagen.push({segment,y:segment.position.y,h:hi-lo,v:0,pos:segment.position.y});
    }
  }
  let anzahl=0;
  for(const m of meshe)if(schneide(T,m,b)){o.frei(m);anzahl++}
  if(obj&&stufe===5)for(const m of meshe){
    o.frei(m);
    m.visible=false;
    if(m.geometry.userData.schnitt)m.geometry.setDrawRange(0,0);
  }
  if(!anzahl&&!zuvor)return null;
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
  if(stufe===5){
    for(const v of tragwerk(h)||[])if(v.gruppe)trupp.remove(v.gruppe);
    o.abbau257?.(h);h.licht268?.()}
  o.details(b);
  const original={x0:c.x0,x1:c.x1,z0:c.z0,z1:c.z1,y0:-1,y1:c.h};
  const teileAlt=alle[0]?.teile||[c];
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
  o.sicht(c);
  const vorigeGruppe=zuvor?.gruppe;
  for(const zuvor of (stufe===5?alle:alle.filter(z=>z.gruppe===vorigeGruppe))){const idx=stuerze.findIndex(f=>f.gruppe===zuvor.gruppe);if(idx>=0)stuerze.splice(idx,1)[0].phys?.ende();trupp.remove(zuvor.gruppe);for(const m of zuvor.gruppe.children)m.dispose?.()}
  const moebel=[],defekt=Array.isArray(alt?.defekt)?alt.defekt:zuvor?.defekt||[];
  const gruppe=new T.Group();trupp.add(gruppe);
  const punkt=(f,y,d)=>a==='x'?V(rand+n*d,y,f):V(f,y,rand+n*d);
  const block=(f,y,d,breit,hoch,tief,mat)=>{
   const m=new T.Mesh(kasten,mat);m.position.copy(punkt(f,y,d));m.scale.set(a==='x'?tief:breit,hoch,a==='x'?breit:tief);
   m.receiveShadow=true;gruppe.add(m);return m;
  };
  if(stufe!==5){
  block((l+u)/2,b.y1+.05,-tiefe/2,u-l,.12,tiefe,innen);
  block((l+u)/2,b.y1/2,-tiefe-.03,u-l,b.y1,.09,innen);
  for(const k of [-1,1]){
   const f=k<0?l:u;
   block(f+k*.04,b.y1/2,-tiefe/2,.12,b.y1,tiefe,innen);
   for(let j=0;j<5;j++)block(f-k*.12,.7+j*(b.y1-.9)/5,-.22,.55,.036,.034,stahl).rotation[a]=k*(j-2)*.14;
  }
  block((l+u)/2,.23,-tiefe/2,u-l,.05,tiefe,beton);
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
      const beam=block((f+f2)*.5,(y+y2)*.5,-.4,Math.hypot(f-f2,y-y2)+.18,r*.98,.85,j%6?innen:beton);
      beam.rotation[a]=Math.atan2(y2-y,f2-f)*(a==='x'?-1:1);
    }
    rubble(f,y,-.11,r,j,j%3?beton:innen);
    if(j%4===0)block(f,y-.14,-.27,.039,r*3.5,.04,stahl).rotation[a]=Math.sin(j*14)*.9;
    rubble(l+(u-l)*(j*.618%1),.29+.12*Math.sin(j),.24+Math.sin(j*6.7)*1.17,r*1.41,j,beton);
  }
  // Closed rear wall with doors, partitions and staggered office furniture.
  for(let Y=0;Y<b.y1-1.6;Y+=3.55){
     const dir=Y%7.1<1?1:-1,span=u-l;
     block(mid,Y+1.67,-tiefe+.09,span,3.37,.1,putz);
     block(mid-dir*span*.27,Y+1.14,-tiefe+.19,.92,2.25,.12,stahl);
     const typ=(i+Math.round(Y/3.55))%6;
     const x=mid+dir*span*.24, D=-tiefe*.69, W=Math.min(1.95,span*.39);
     const teil=(dx,y,d,w,h,b,m)=>{
       const obj=block(x+dir*dx,Y+y,D+d,w,h,b,m);
       obj.userData.satz=Math.round(Y/3.55);obj.visible=!defekt.includes(obj.userData.satz);
       const p=obj.position,r=obj.scale;
       obj.userData.kasten35={x0:p.x-r.x/2,x1:p.x+r.x/2,z0:p.z-r.z/2,z1:p.z+r.z/2,y0:p.y-r.y/2,h:p.y+r.y/2};
       moebel.push(obj);
     };
     const tisch=()=>{teil(0,.98,0,W,.09,.59,balken);
       for(const k of [-1,1])teil(k*W*.42,.61,0,.065,.72,.44,stahl)};
     if(typ===0){ // living room
       teil(0,.57,0,W,.35,.65,stoff35);teil(0,.96,-.27,W,.55,.13,stoff35);
       for(const k of [-1,1])teil(k*W*.42,.76,0,.17,.41,.69,stoff35);
       teil(.1,1.96,-.22,.84,.59,.08,balken);teil(.1,1.96,-.16,.71,.46,.05,email35);
     }else if(typ===1){ // office
       tisch();teil(0,1.16,0,.08,.28,.09,stahl);teil(0,1.44,0,.69,.4,.08,stahl);
       teil(0,1.44,.05,.6,.32,.025,stoff35);teil(.1,1.05,.19,.45,.04,.14,email35);
     }else if(typ===2){ // shop
       for(let j=0;j<4;j++){
         teil(0,.4+j*.48,0,W,.06,.42,balken);
         for(let k=-1;k<=1;k++)teil(k*W*.28,.56+j*.48,0,W*.2,.26,.25,[email35,stoff35,ziegel][(j+k+1)%3]);
       }
     }else if(typ===3){ // café
       tisch();teil(0,1.13,0,.16,.23,.16,email35);
       for(const k of [-1,1]){teil(k*.31,.66,.42,.38,.09,.37,stoff35);teil(k*.31,.92,.59,.38,.6,.07,balken);teil(k*.31,.47,.42,.08,.41,.08,stahl)}
     }else if(typ===4){ // hotel
       teil(0,.45,0,W,.35,.89,balken);teil(0,.73,0,W,.22,.89,email35);
       teil(.12,.87,0,W*.63,.11,.88,stoff35);teil(-W*.37,.9,0,W*.22,.15,.55,email35);
     }else{ // workshop
       teil(0,.65,0,W,.81,.56,stahl);teil(0,1.08,0,W,.08,.64,beton);
       for(let j=0;j<3;j++)teil(0,.44+.22*j,.29,W*.9,.16,.06,ziegel);
       teil(.14,1.25,0,.47,.25,.25,balken);
     }
     block(mid+dir*.52,Y+2.96,-tiefe*.65,1.08,.06,.47,licht);
     block(mid+dir*span*.39,Y+1.53,-tiefe*.65,.21,3.1,.28,beton).rotation[a]=dir*.04;
     if(Y>0){
       block(mid,Y,-tiefe*.69,span,.22,tiefe*.61,beton);
       block(mid+dir*span*.24,Y-.24,-tiefe*.26,span*.43,.21,tiefe*.24,beton).rotation[a]=dir*.28;
     }
  }
  if(!alt)for(let j=0;j<8;j++)splitter(punkt(l+(u-l)*(j+.5)/8,b.y1*.62,.18),a,n,glas,.12,j);
  }
  if(stufe===5){
   for(const e of etagen)gruppe.add(e.segment);
   if(turm){
    // Retain a fractured core, steel reinforcement and leaning fragments.

    for(let i=0;i<34;i++){
      const mat=i%3?beton:stahl, m=new T.Mesh(kasten,mat);
      const r=Math.sqrt((i+.5)/34),phi=i*2.39996;
      m.position.set(h.x+Math.sin(phi)*h.w*.28*r,1.3+1.6*(1-r),h.z+Math.cos(phi)*h.d*.28*r);
      m.scale.set(i%3?1.7:.16,i%3?.55:2.9,i%3?2.3:.17);
      m.rotation.set(Math.sin(phi)*.81,phi,Math.cos(phi)*.68);gruppe.add(m);
    }
   }
   // Debris fan. Fragments are batched by material below.
   for(let j=0;j<(o.spar()?86:170);j++){
     const rho=Math.sqrt((j+.5)/(o.spar()?86:170)),angle=j*2.39996+i;
     const radius=(.5+.55*Math.abs(Math.sin(j*17)))*Math.min(1.7,h.w*.13);
     const m=new T.Mesh(j%4?stein:kasten,j%5===0?innen:j%7===0?stahl:beton);
     m.position.set(h.x+Math.cos(angle)*h.w*.43*rho,.31+1.52*(1-rho),h.z+Math.sin(angle)*h.d*.43*rho);
     if(richtung){m.position.x+=richtung.x*rho*3;m.position.z+=richtung.z*rho*3}
     m.rotation.set(Math.sin(7*j)*.6,angle,.62*Math.cos(3*j));
     m.scale.set(radius*1.48,j%4?radius*.63:.19,radius);gruppe.add(m);
   }
   const k={x0:c.x0+h.w*.14,x1:c.x1-h.w*.14,z0:c.z0+h.d*.13,z1:c.z1-h.d*.13,y0:0,h:2,bau:c,bruch224:true};
   o.add(k);neu.push(k);
  }
  if(stufe===3){
   // Die beiden restlichen Stützen tragen die Decken über der Öffnung.
   for(const f of [l+.48,u-.48])block(f,b.y1/2,-.68,.37,b.y1,.43,beton);
  }
  if(stufe>=4){
   // Offene Etagen und abgestürzte Geschossplatten. Die Mitte bleibt begehbar.
   for(let y=3.45;stufe===4&&y<b.y1-.4;y+=3.45){
    block(mid,y,-tiefe+.57,u-l,.28,1.14,beton);
    for(const f of [l+.26,u-.26])block(f,y,-tiefe*.56,.33,.23,tiefe*.82,stahl);
   }
   for(const f of [l+.62,u-.62]){
    const pos=punkt(f,0,-1.28);
    const teil={x0:pos.x-.55,x1:pos.x+.55,z0:pos.z-.55,z1:pos.z+.55,y0:0,h:.84,bau:c,bruch224:true};
    neu.push(teil);o.add(teil);
   }
   const menge=o.spar()?12:24, batch=new T.InstancedMesh(kasten,beton,menge);
   gruppe.add(batch);batch.frustumCulled=false;
   const tmp=new T.Object3D();
   // Höchstens zwei Einstürze rechnen mit Rapier. Jeder weitere fällt über den festen Ablauf.
   const phys=stuerze.length<2?globalThis.CITY_PHYSIK237?.welt?.platten257?.(menge,u-l,b.y1):null;
   const hoch=turm&&stufe===5;
   const ende=fallziel?Math.max(3.5,Math.sqrt(b.y1/7)+1.4):hoch?6.6:stufe===5?3.6:2.9;
   let wolken=0;
   // At most one road impact per spatial cell. Use the falling plate's actual position.
   const bodenkontakte=new Set();
   function aufschlag(pos,j){
     if(alt||!richtung||pos.y>1.28||bodenkontakte.has(j))return;
     bodenkontakte.add(j);
     const zelle=Math.floor(pos.x/3)+','+Math.floor(pos.z/3);
     if(bodenkontakte.has(zelle))return;
     bodenkontakte.add(zelle);
     o.platte35?.(pos.clone());
   }
   const basis=new T.Quaternion().setFromAxisAngle(V(0,1,0),a==='x'?n*Math.PI/2:n===1?0:Math.PI);
   const rot=new T.Quaternion();
   if(stufe===4)for(let j=0;j<Math.floor(b.y1/1.35);j++){
     const side=j%2?1:-1;
     const slab=block(side<0?l+.32:u-.32,1.1+j*1.33,-1.35,.9+.68*Math.abs(Math.sin(j*12)),.27,2.9,beton);
     slab.rotation[a]=side*(.21+.38*Math.cos(j));
   }
   let schritte=0;
   const fall=(zeit)=>{
    // Ausbreitung der Bruchfront, Impulsaustausch und Bodenanschlag in festen Schritten.
    const ziel=Math.floor(Math.min(zeit,ende)*120);
    while(etagen.length&&schritte<ziel){
      const sek=++schritte/120;
      for(let j=0;j<etagen.length;j++){
        const e=etagen[j],unten=etagen[j-1];
        if(e.pos<=.35||sek<j*.095/(1+Math.abs(neigung)+rest*.28))continue;
        e.v+=(17.5-(j===0&&e.pos>e.h*.26?6:0))/120;
        e.pos=Math.max(.35,e.pos-e.v/120);
        if(unten&&unten.pos>.35&&e.pos-unten.pos<(e.h+unten.h)*.49&&e.v>unten.v){
          const v=(e.h*e.v+unten.h*unten.v)/(e.h+unten.h);
          e.v=unten.v=v;
        }
        if(e.pos<=.35)e.v=0;
      }
    }
    for(let j=0;j<etagen.length;j++){
      const {segment,y,pos}=etagen[j];
      const drop=zeit>=ende?1:Math.min(1,(y-pos)/(y-.35));
      segment.position.y=y*(1-drop)+.35*drop;
      segment.position.x=h.x+Math.sin(j*3.1+1)*drop*.88;
      segment.rotation.z=.14*Math.sin(j+1)*drop;
      segment.rotation.y=.095*Math.cos(j*2.7)*drop;
      segment.scale.y=Math.max(.035,1-drop*drop);
      if(hoch){
        // Keep the floor plates rigid until the falling stack reaches ground.
        const tilt=Math.sin(drop*Math.PI),dir=neigung||.28;
        const bruch=Math.sin(i*17+j*31)*tilt;
        segment.position[a]=h[a]+n*(tilt*y*.085+drop*.36+bruch*.68);
        segment.position[t]=h[t]+dir*tilt*y*.123+bruch*.85;
        segment.rotation.x=(a==='z'?n:dir)*tilt*.165+bruch*.071;
        segment.rotation.z=-(a==='x'?n:dir)*tilt*.165+bruch*.071;
        segment.rotation.y+=bruch*.16;
        // The unsupported side peels away first. Split pieces keep their original UVs.
        for(const part of segment.children){
          const side=part.userData.seite;
          const loss=tilt*(1+.35*side*dir+.26*Math.cos(j*11+side));
          part.position[t]=side*loss*Math.min(3.2,h.w*.24);
          part.position.y=-loss*(1.1+side*.92);
          part.rotation[a]=side*loss*(a==='z'?-.41:.41);
          part.rotation.y=side*loss*.24;
        }
        segment.scale.y=Math.max(.026,Math.min(1,(1-drop)*y/(h.h/etagen.length*.5)));
        if(drop>.65&&wolken<=j){
          for(let k=0;k<6;k++)splitter(punkt(l+(u-l)*(k+.5)/6,1.1+Math.sin(j+k),.45),a,n,k%2?beton:glas,k%2?.28:.14,j+k);
          wolken=j+1;o.staub268?.(punkt(mid,1.3,1.1),j);o.staub268?.(punkt(j%2?l:u,1.2,-h.d*.47),j)}
      }
      if(richtung){
        const winkel=Math.min(.38,zeit*zeit*.24)*Math.min(1,(1-drop)*3);
        const hebel=Math.sin(winkel)*y;
        segment.position.x=h.x+richtung.x*hebel;
        segment.position.z=h.z+richtung.z*hebel;
        segment.rotation.x=richtung.z*winkel;
        segment.rotation.z=-richtung.x*winkel;
        for(const part of segment.children){
           part.position.y=-Math.sin(drop*Math.PI)*(.7+part.userData.seite*richtung[t]*.45);
        }
      }
      if(drop===1&&segment.parent){
        gruppe.remove(segment);
        segment.traverse(m=>m.geometry?.dispose());
      }
    }
    phys?.schritt(zeit);
    for(let j=0;j<menge;j++){
     if(phys){
      const body=phys.teile[j].body,pos=body.translation(),r=body.rotation();
      tmp.position.copy(punkt(mid+pos.x*(a==='x'?-n:n),pos.y,pos.z));
      aufschlag(tmp.position,j);
      tmp.quaternion.copy(basis).multiply(rot.set(r.x,r.y,r.z,r.w));
      tmp.scale.set((u-l)*.41,.29,1.82);
      tmp.updateMatrix();batch.setMatrixAt(j,tmp.matrix);continue;
     }
     const y0=4.5+(b.y1-5)*(j%6)/5,seit=j%2?1:-1;
     const t0=Math.max(0,zeit-.055*(j%6)),u0=Math.min(1,10*t0*t0/y0);
     const f=mid+seit*((u-l)*.5-.67)*(.22+.78*u0);
     tmp.position.copy(punkt(f,y0*(1-u0)+.38+.10*(j%5),-.7-(j%4)*.52+u0*.33));
     aufschlag(tmp.position,j);
     tmp.scale.set(a==='x'?1.34:1.75,.28+.06*(j%3),a==='x'?1.75:1.34);
     tmp.rotation.set(.44*Math.cos(j)*u0,j*.06*u0,.63*Math.sin(j+1)*u0);
     tmp.updateMatrix();batch.setMatrixAt(j,tmp.matrix);
    }
    batch.instanceMatrix.needsUpdate=true;
    if(zeit>=ende&&batch.computeBoundingSphere){batch.computeBoundingSphere();batch.frustumCulled=true}
   };
   fall(alt?ende:0);if(alt)phys?.ende();
   if(!alt){stuerze.push({fall,t:0,ende,phys,gruppe});o.einsturz?.(punkt(mid,1.2,1.6),hoch,h,stufe===5,richtung)}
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
  const stand={moebel,defekt,richtung,zeit279:alt?.zeit279??Date.now(),druck,rest,kern,neigung,lager,i,seite:s,stufe,mid,teile:neu,gruppe,b,anzahl,ort:punkt((l+u)/2,1.45,0)};
  const neuZonen=stufe===5?[stand]:[...alle.filter(x=>x!==zuvor),stand].sort((a,b)=>b.stufe-a.stufe);
  for(const z of neuZonen)z.teile=neu;
  liste.set(i,neuZonen[0]);weitere.set(i,neuZonen.slice(1));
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
   speichern();
  }
  return stand;
 }
 function speichern(){
   try{localStorage.setItem(schluessel,JSON.stringify({seed:o.seed,saeulen:[...hallen].flatMap(([h,vs])=>{
     const i=o.haeuser.indexOf(h);
     return liste.get(i)?.stufe===5?[]:vs.filter(v=>v.energie).map(v=>[i,v.id,v.y,v.energie,v.zeit])
   }),laser:[...flecken.values()].filter(f=>f.stufe).map(f=>[f.q.x,f.q.y,f.q.z,f.energie,f.zeit]),stellen:[...liste.keys()].flatMap(zonen).map(({i,seite,stufe,mid,lager,kern,neigung,zeit279,richtung,defekt})=>({i,seite,stufe,mid,lager,kern,neigung,zeit279,richtung,defekt}))}))}catch{}
 }
 function laden(){
  let data;try{data=JSON.parse(localStorage.getItem(schluessel))}catch{return}
  if(data?.seed!==o.seed||!Array.isArray(data.stellen))return;
  for(const a of data.stellen.slice(0,160)){
   const h=o.haeuser[a?.i];if(!h||!Number.isInteger(a.i)||!['x0','x1','z0','z1'].includes(a.seite)||![1,2,3,4,5].includes(a.stufe)||!Number.isFinite(a.mid))continue;
   // Nur beim Laden umbauen, damit keine Figur in neuer Geometrie steckt.
   if(Number.isFinite(a.zeit279)){
     const tage=(Date.now()-a.zeit279)/86400000;
     if(tage>=2)continue;
     if(tage>=1){a.stufe=Math.min(2,a.stufe);a.aufbau=true;a.lager=[.8,.7,.7,.8];delete a.kern;a.neigung=0}
   }
   const q=V(h.x,2,h.z);q[a.seite[0]==='x'?'z':'x']=a.mid;treffer(q,0,a);
  }
  if(Array.isArray(data.saeulen))for(const hit of data.saeulen.slice(0,480)){
    if(!Array.isArray(hit)||hit.length!==5||!hit.every(Number.isFinite))continue;
    const [i,id,y,e,zeit]=hit,h=o.haeuser[i];if(!h?.koll||Date.now()-zeit>86400000)continue;
    const v=tragwerk(h)?.find(p=>p.id===id);if(v)saeule(h,v,V(v.x,y,v.z),e,{zeit});
  }
  if(Array.isArray(data.laser))for(const hit of data.laser.slice(0,72)){
    if(!Array.isArray(hit)||hit.length!==5||!hit.every(Number.isFinite)||Date.now()-hit[4]>86400000)continue;
    strahl(V(...hit.slice(0,3)),hit[3],hit[4]);
  }
 }
 function takt(dt){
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
   if(f.t>=f.ende){f.phys?.ende();stuerze.splice(i,1);}
  }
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
 return {moebelStrahl,tragwerk,bilanz,liste,zonen,folgen,treffer,takt,suche,laden,stuerze,flugteile,strahl,flecken};
}
root.CITY_DYNAMIK={teile,flug,schneide,stadt};
})(typeof window==='undefined'?module.exports:window);
