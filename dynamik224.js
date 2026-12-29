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
 if(!g.boundingBox.intersectsBox(new T.Box3(min,max).applyMatrix4(inv)))return false;
 // Originalindizes bleiben für alle vollständig intakten Dreiecke erhalten.
 const neu=[],zusatz=[],gruppen=[],v=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 let anders=false;
 const emit=(poly)=>{
  if(poly.length<3)return;
  const start=P.count+zusatz.length;
  zusatz.push(...poly);
  for(let i=2;i<poly.length;i++)neu.push(start,start+i-1,start+i);
 };
 const lerp=(a,c,u)=>a.map((n,i)=>n+(c[i]-n)*u);
 for(const gr of g.groups.length?g.groups:[{start:0,count:idx?.length??P.count,materialIndex:0}]){
  const start=neu.length;
  for(let j=gr.start;j<gr.start+gr.count;j+=3){
   const ia=idx?idx[j]:j,ib=idx?idx[j+1]:j+1,ic=idx?idx[j+2]:j+2;
   v[0].fromBufferAttribute(P,ia).applyMatrix4(m.matrixWorld);
   v[1].fromBufferAttribute(P,ib).applyMatrix4(m.matrixWorld);
   v[2].fromBufferAttribute(P,ic).applyMatrix4(m.matrixWorld);
   let frei=false;
   for(const a of axes)if(Math.max(v[0][a],v[1][a],v[2][a])<=b[a+'0']||Math.min(v[0][a],v[1][a],v[2][a])>=b[a+'1']){frei=true;break}
   if(frei){if(!innen)neu.push(ia,ib,ic);continue}
   anders=true;
   // Weltposition und baryzentrische Gewichte auch für Texturen und Farben.
   let poly=v.map((q,i)=>[q.x,q.y,q.z,ia,ib,ic,+(i===0),+(i===1),+(i===2)]);
   for(let k=0;k<6 && poly.length;k++){
    const a=k>>1,grenze=b[axes[a]+(k%2)],sign=k%2?-1:1;
    const drin=[],draussen=[];
    let h=poly.at(-1),d=(h[a]-grenze)*sign;
    for(const f of poly){
     const e=(f[a]-grenze)*sign;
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
 const h=new T.BufferGeometry(),ids=[],map=new Map();
 // Kacheln teilen oft große Attribute. Nur die benutzten Punkte übernehmen.
 for(let j=0;j<neu.length;j++){
  const id=neu[j];if(!map.has(id)){map.set(id,ids.length);ids.push(id)}
  neu[j]=map.get(id);
 }
 for(const [name,A] of Object.entries(attr)){
  const s=A.itemSize,src=A.array,buf=new src.constructor(ids.length*s);
  const read=(i,j)=>A.isInterleavedBufferAttribute?src[i*A.data.stride+A.offset+j]:src[i*s+j];
  let o=0;
  for(const id of ids){
   const w=zusatz[id-P.count];
   for(let j=0;j<s;j++)buf[o++]=w?read(w[3],j)*w[6]+read(w[4],j)*w[7]+read(w[5],j)*w[8]:read(id,j);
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
 const suche=(q,grenze=2.8)=>{
  let w=null;
  for(const h of o.haeuser){
   const c=h.koll;if(!c||h.d<6||h.w<6||h.h<8||Math.abs(q.x-h.x)>h.w/2+grenze||Math.abs(q.z-h.z)>h.d/2+grenze)continue;
   for(const seite of ['x0','x1','z0','z1']){
    const a=seite[0],t=a==='x'?'z':'x',ab=Math.abs(q[a]-c[seite])+Math.max(0,c[t+'0']-q[t],q[t]-c[t+'1']);
    if(ab<grenze){grenze=ab;w={h,seite}}
   }
  }return w;
 };
 function treffer(q,k=1,alt=null){
  const ziel=alt?{h:o.haeuser[alt.i],seite:alt.seite}:suche(q);
  if(!ziel?.h||!Number.isFinite(q.x+q.z+q.y)||q.y<-.1||q.y>8)return null;
  const {h,seite}=ziel,i=o.haeuser.indexOf(h);
  const zuvor=liste.get(i);
  if(!zuvor&&liste.size>=32)return null;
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
  const last=lager.reduce((a,b)=>a+b,0);
  // A separate core takes load only after a breach. Eccentric blows
  // break the perimeter first, central blows reach the service core.
  const turm=!h.basis268&&(!h.aufstockung||h.aufsatz268)&&h.h>28&&h.h<=78&&h.d<=26&&h.w<=26&&/^Turm_/.test(h.modell||'');
  const reserve=turm?Math.ceil(h.h/18):0;
  let kern=alt?.kern??zuvor?.kern??reserve;
  const neigung=alt?.neigung??Math.max(-1,Math.min(1,(zuvor?.neigung||0)+offset*.09+moment*.18));
  if(turm&&!alt&&zuvor?.stufe===4&&last<.7)kern=Math.max(0,kern-k*(1+Math.max(0,rest)*.16)*Math.max(.25,1-Math.abs(offset)*.12));
  if(turm&&zuvor?.stufe===4){zuvor.kern=kern;zuvor.neigung=neigung}
  const ganz=!!zuvor&&zuvor.stufe===4&&((turm&&kern<=0)||(h.h<=28&&h.h>10&&h.w<=22&&h.d<=22))&&last<.31;
  const stufe=alt?alt.stufe:ganz?5:zuvor?.stufe===3 && last<1.6 && k>0 && h.h>10 ? 4 : Math.min(3,(zuvor?.stufe||0)+k);
  if(zuvor?.stufe>=stufe){zuvor.lager=lager;zuvor.druck=druck;zuvor.rest=rest;zuvor.zeit279=Date.now();if(!alt)speichern();return zuvor;}
  const s=zuvor?.seite||seite,a=s[0],t=a==='x'?'z':'x',n=s[1]==='1'?1:-1;
  const c=h.koll,rand=c[s],r=Math.min([0,1.55,2.38,3.15,4.35,5][stufe],(c[t+'1']-c[t+'0'])/2-.55);
  const mid=zuvor?.mid??Math.max(c[t+'0']+r+.35,Math.min(c[t+'1']-r-.35,q[t]));
  const l=Math.max(c[t+'0']+.18,mid-r),u=Math.min(c[t+'1']-.18,mid+r);
  const tiefe=Math.min([0,1.6,3.2,5.6,7.2,9][stufe],c[a+'1']-c[a+'0']-.5);
  const b={y0:-1.1,y1:[0,3.35,4.55,6.65,Math.min(16.2,c.h-.7),c.h+1][stufe]};
  b[t+'0']=l;b[t+'1']=u;b[s]=rand+2.6*n;b[a+(n>0?'0':'1')]=rand-tiefe*n;
  if(stufe===5)Object.assign(b,{x0:c.x0-.15,x1:c.x1+.15,z0:c.z0-.15,z1:c.z1+.15,y1:c.h+7});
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
      for(const m of meshe){
        m.updateWorldMatrix(true,false);
        const copy=new T.Mesh(m.geometry,m.material);
        copy.applyMatrix4(m.matrixWorld);
        if(!schneide(T,copy,{...b,y0:lo-.001,y1:hi+.001},true))continue;
        copy.position.sub(segment.position);segment.add(copy);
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
  if(stufe===5){o.abbau257?.(h);h.licht268?.()}
  o.details(b);
  const original={x0:c.x0,x1:c.x1,z0:c.z0,z1:c.z1,y0:-1,y1:c.h};
  const teileAlt=zuvor?.teile||[c];
  for(const teil of teileAlt)o.entferne(teil);
  const neu=teile(original,b).map(({y1,...p})=>({...p,h:y1,bau:c,bruch224:true}));
  for(const teil of neu)o.add(teil);
  o.sicht(c);
  if(zuvor){const idx=stuerze.findIndex(f=>f.gruppe===zuvor.gruppe);if(idx>=0)stuerze.splice(idx,1)[0].phys?.ende();trupp.remove(zuvor.gruppe);for(const m of zuvor.gruppe.children)m.dispose?.()}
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
  // Bruchkanten und offene Geschossdecken, mit unregelmäßiger Silhouette.
  for(let j=0;j<23;j++){
   const v=.12+.21*Math.abs(Math.sin(j*17)),m=new T.Mesh(stein,beton);
   m.position.copy(punkt(l+(u-l)*j/22,b.y1-.04,-.04));
   m.scale.set(v,v*1.32,v);m.rotation.set(j,j*.7,j*.13);gruppe.add(m);
  }
  if(stufe>1)for(const k of [-1,1])block(k<0?l+.28:u-.28,3.54,-tiefe*.56,.6,.18,tiefe*.82,beton);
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
   for(let j=0;j<6;j++){
    const x=(c.x0+c.x1)/2,z=(c.z0+c.z1)/2;
    const plate=new T.Mesh(kasten,beton);
    plate.scale.set(h.w*.72,.31,h.d*.74);
    plate.position.set(x+Math.sin(j)*.5,.3+j*.31,z+Math.cos(j)*.5);
    plate.rotation.y=.12*Math.sin(j*3);gruppe.add(plate);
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
   const phys=stuerze.length<2&&globalThis.CITY_PHYSIK237?.welt?.platten257?.(menge,u-l,b.y1);
   const hoch=turm&&stufe===5;
   const ende=hoch?6.6:stufe===5?3.6:2.9;
   let wolken=0;
   const basis=new T.Quaternion().setFromAxisAngle(V(0,1,0),a==='x'?n*Math.PI/2:n===1?0:Math.PI);
   const rot=new T.Quaternion();
   if(stufe===4)for(let j=0;j<12;j++){
     const side=j%2?1:-1;
     const slab=block(side<0?l+.32:u-.32,1.1+j*1.22,-1.35,.9+.68*Math.abs(Math.sin(j*12)),.27,2.9,beton);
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
        segment.position[a]=h[a]+n*(tilt*y*.055+drop*.36);
        segment.position[t]=h[t]+dir*tilt*y*.068;
        segment.rotation.x=(a==='z'?n:dir)*tilt*.108;
        segment.rotation.z=-(a==='x'?n:dir)*tilt*.108;
        segment.scale.y=Math.max(.026,Math.min(1,(1-drop)*y/(h.h/etagen.length*.5)));
        if(drop>.8&&wolken<=j){wolken=j+1;o.staub268?.(punkt(mid,1.3,1.1),j)}
      }
      if(drop===1&&segment.parent){
        gruppe.remove(segment);
        for(const m of segment.children)m.geometry.dispose();
      }
    }
    phys?.schritt(zeit);
    for(let j=0;j<menge;j++){
     if(phys){
      const body=phys.teile[j].body,pos=body.translation(),r=body.rotation();
      tmp.position.copy(punkt(mid+pos.x*(a==='x'?-n:n),pos.y,pos.z));
      tmp.quaternion.copy(basis).multiply(rot.set(r.x,r.y,r.z,r.w));
      tmp.scale.set((u-l)*.41,.29,1.82);
      tmp.updateMatrix();batch.setMatrixAt(j,tmp.matrix);continue;
     }
     const y0=4.5+(b.y1-5)*(j%6)/5,seit=j%2?1:-1;
     const t0=Math.max(0,zeit-.055*(j%6)),u0=Math.min(1,10*t0*t0/y0);
     const f=mid+seit*((u-l)*.5-.67)*(.22+.78*u0);
     tmp.position.copy(punkt(f,y0*(1-u0)+.38+.10*(j%5),-.7-(j%4)*.52+u0*.33));
     tmp.scale.set(a==='x'?1.34:1.75,.28+.06*(j%3),a==='x'?1.75:1.34);
     tmp.rotation.set(.44*Math.cos(j)*u0,j*.06*u0,.63*Math.sin(j+1)*u0);
     tmp.updateMatrix();batch.setMatrixAt(j,tmp.matrix);
    }
    batch.instanceMatrix.needsUpdate=true;
    if(zeit>=ende&&batch.computeBoundingSphere){batch.computeBoundingSphere();batch.frustumCulled=true}
   };
   fall(alt?ende:0);if(alt)phys?.ende();
   if(!alt){stuerze.push({fall,t:0,ende,phys,gruppe});o.einsturz?.(punkt(mid,1.2,1.6),hoch,h)}
  }
  for(const mat of [innen,stahl,beton]){
   for(const geo of [kasten,stein]){
    const arr=gruppe.children.filter(m=>!m.isInstancedMesh&&m.material===mat&&m.geometry===geo);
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
  const stand={zeit279:alt?.zeit279??Date.now(),druck,rest,kern,neigung,lager,i,seite:s,stufe,mid,teile:neu,gruppe,b,anzahl,ort:punkt((l+u)/2,1.45,0)};
  liste.set(i,stand);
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
   try{localStorage.setItem(schluessel,JSON.stringify({seed:o.seed,stellen:[...liste.values()].map(({i,seite,stufe,mid,lager,kern,neigung,zeit279})=>({i,seite,stufe,mid,lager,kern,neigung,zeit279}))}))}catch{}
 }
 function laden(){
  let data;try{data=JSON.parse(localStorage.getItem(schluessel))}catch{return}
  if(data?.seed!==o.seed||!Array.isArray(data.stellen))return;
  for(const a of data.stellen.slice(0,32)){
   const h=o.haeuser[a?.i];if(!h||!Number.isInteger(a.i)||!['x0','x1','z0','z1'].includes(a.seite)||![1,2,3,4,5].includes(a.stufe)||!Number.isFinite(a.mid))continue;
   // Nur beim Laden umbauen, damit keine Figur in neuer Geometrie steckt.
   if(Number.isFinite(a.zeit279)){
     const tage=(Date.now()-a.zeit279)/86400000;
     if(tage>=2)continue;
     if(tage>=1){a.stufe=Math.min(2,a.stufe);a.aufbau=true;a.lager=[.8,.7,.7,.8];delete a.kern;a.neigung=0}
   }
   const q=V(h.x,2,h.z);q[a.seite[0]==='x'?'z':'x']=a.mid;treffer(q,0,a);
  }
 }
 function takt(dt){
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
 return {liste,treffer,takt,suche,laden,stuerze,flugteile};
}
root.CITY_DYNAMIK={teile,flug,schneide,stadt};
})(typeof window==='undefined'?module.exports:window);
