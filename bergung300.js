/* Eigene Schadenszustände, gemeinsamer Löschdienst mit den Verkehrsunfällen. */
(function(root){
function werkstatt(T,o){
 const V=(...a)=>new T.Vector3(...a),einsatz=new Map();
 let nr=0;
 function profil(c,w,ort,k,art){
   const m=c.mesh,dx=ort.x-m.position.x,dz=ort.z-m.position.z,
     cos=Math.cos(m.rotation.y),sin=Math.sin(m.rotation.y),
     x=dx*cos-dz*sin,z=dx*sin+dz*cos;
   const teil=art==='speer'?'elektrik':z>.75?'motor':z<-.85?'heck':
      Math.abs(x)>.52&&ort.y-m.position.y<.64?'reifen':'seite';
   const bauteile=w.teile300 ||= {};
   const schub=Math.min(48,(art==='speer'?21:art==='laser'?35:29)*k/Math.sqrt(Math.max(.64,o.masse(c))));
   bauteile[teil]=Math.min(100,(bauteile[teil]||0)+schub);
   w.schaden=Math.min(100,w.schaden+schub);c.schaden300=w;
   if(art==='speer'){w.strom=1.5;o.funken(ort,1.1,0x71cbff)}
   if(w.schaden>=70||bauteile.motor>=60)c.kaputt=true;
   if(w.brand300&&!w.brand300.aus&&k>.6)w.ueberlast=true;
   return schub;
 }
 function brand(c,w,q){
   if(w.brand300)return;
   const e={id:'motor300-'+(++nr),ort:q.clone(),schwere:3,gegner:[],zivilisten:[],auto:c,zustand:'AKTIV'};
   const s=w.brand300={e,kern:q.clone(),mitte:q.clone(),wracks:[c],t:0,brand:.14,lodert:true,aus:false,held:0,wasser:0,strahlen:[],motor300:true};
   o.unfall().liste.push(s);einsatz.set(c,w);o.schreck(q,18);
 }
 function ruf(s){
   const trupp=o.rufen(s.e);
   if(trupp){trupp.wartet=1.2;s.trupp=trupp}
 }
 function takt(dt){
   for(const [c,w] of einsatz){
     const s=w.brand300;
     if(!s.aus){
       if(!s.trupp||s.trupp.erledigt||s.trupp.zustand==='FERTIG'){s.cd=(s.cd||0)-dt;if(s.cd<=0){ruf(s);s.cd=4}}
       if(!s.knall&&s.t>4&&s.wasser===0&&w.ueberlast&&s.brand>.42){
         s.knall=true;s.brand=1;o.explosion(c,s.kern);
       }
       continue;
     }
     if(!s.kalt){s.kalt=true;w.schaden=100;c.kaputt=true;
       c.mesh.traverse(m=>{if(m.isMesh&&m.material&&!Array.isArray(m.material)&&m.material.color&&!m.material.transparent){
         m.material=m.material.clone();m.material.color.multiplyScalar(.21);m.material.emissive?.set(0);
       }});
     }
     if(o.imAuto(c)||s.nachT>0&&s.trupp&&!s.trupp.erledigt)continue;
     s.warte=(s.warte||0)+dt;
     if(s.warte<3)continue;
     /* Zuerst der richtige Abschleppwagen (einsatz313.js), ohne Halteplatz der einfache wie bisher */
     if(!w.tow&&s.holt===undefined&&o.holen){
       s.holt=o.holen(c,gut=>{s.holt=gut?'weg':null;if(gut){einsatz.delete(c);s.e.zustand='FERTIG';s.wracks=[];s.brand=0}})?'kommt':null;
     }
     if(s.holt)continue;
     if(!w.tow)w.tow=abschlepper(c);
     const a=w.tow,t=a.t+=dt;
     const weg=-1*Math.max(0,1-t/4)**2*19+Math.max(0,t-7)**2*1.35;
     a.m.position.copy(a.start).addScaledVector(a.v,weg);
     if(t>=4){
       const f=Math.min(1,(t-4)/3);
       c.aufgeladen300=true;
       c.mesh.position.copy(a.orig).lerp(a.start,f).addScaledVector(a.v,weg);
       c.mesh.position.y+=f*1.02;c.mesh.rotation.y=a.m.rotation.y;
     }
     if(t>=12){
       o.abholen(c);o.szene.remove(a.m);
       a.m.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
       einsatz.delete(c);s.e.zustand='FERTIG';s.wracks=[];w.tow=null;
     }
   }
 }
 function abschlepper(c){
   const m=new T.Group(),orig=c.mesh.position.clone(),v=V(Math.sin(c.mesh.rotation.y),0,Math.cos(c.mesh.rotation.y));
   const start=orig.clone();m.rotation.y=c.mesh.rotation.y;
   // Load from the kerb, then depart parallel to the adjacent lane.
   if(c.park300){
     const quer=V(v.z,0,-v.x);
     const delta=o.spur?.(orig,c.axis);
     if(delta&&Math.abs(delta)<4)start.addScaledVector(quer,c.axis==='x'?-delta*Math.sign(v.x):delta*Math.sign(v.z));
   }
   const lang=Math.max(2.6,c.typ.laenge*.5+.15);
   function teil(x,y,z,b,h,d,color,rad=false){
     const n=new T.Mesh(rad?new T.CylinderGeometry(.42,.42,.25,14):new T.BoxGeometry(b,h,d),new T.MeshStandardMaterial({color}));
     n.position.set(x,y,z);if(rad)n.rotation.z=Math.PI/2;m.add(n);
   }
   teil(0,.84,0,2.38,.26,lang*2,0x394252);
   teil(0,1.03,lang+.95,2.24,1.15,1.94,0xec9020);
   teil(0,1.97,lang+.95,2.12,.8,1.75,0x254557);
   teil(0,2.42,lang+.95,2.25,.16,1.93,0xffac20);
   teil(0,2.6,lang+.95,1.1,.2,.29,0xff5300);
   for(const d of [-1,1]){
     for(const z of [-lang+.65,lang-.66,lang+1.12])teil(d*1.04,.44,z,0,0,0,0x171922,true);
     teil(d*1.18,.92,0,.06,.12,lang*2,0xffaa11);
     teil(d*.81,1.13,lang+1.94,.39,.2,.06,0xfff1ca);
   }
   o.szene.add(m);return {m,v,orig,start,t:0};
 }
 function entfernen(c){const w=einsatz.get(c);if(!w)return;const s=w.brand300;s.brand=0;s.aus=true;s.wracks=[];s.e.zustand="FERTIG";if(w.tow)o.szene.remove(w.tow.m);einsatz.delete(c)}
 return {profil,brand,takt,einsatz,entfernen};
}
root.CITY_BERGUNG300=werkstatt;
})(typeof window==='undefined'?globalThis:window);
