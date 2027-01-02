/* Abschleppwagen: Weg am Wrack vorbei und kippende Ladeflaeche (3.13) */
const test=require('node:test'),assert=require('node:assert/strict');const E=require('../einsatz313.js'),F=E.CITY_EINSATZ313||E,{PR,plan}=F;
test('Die Pritsche kippt bis auf die Strasse und liegt sonst flach',()=>{
 const a=PR.stand(0),b=PR.stand(1);assert.equal(a.a,0);assert.equal(a.s,0);assert.ok(Math.abs(b.fussY)<.12,'Kante am Boden: '+b.fussY);assert.ok(b.fuss<a.fuss-2);let vor=-1;for(let k=0;k<=1.0001;k+=.05){const s=PR.stand(Math.min(1,k));assert.ok(s.a>=vor-1e-9);vor=s.a}
});
test('Auf der Pritsche ist es hoeher als auf der Strasse, der Uebergang springt nicht',()=>{
 const S=PR.stand(1);assert.equal(PR.hoehe(S.fuss-.2,S),0);let vor=PR.hoehe(S.fuss,S);for(let z=S.fuss;z<4;z+=.1){const h=PR.hoehe(z,S);assert.ok(h>=vor-1e-9&&h-vor<.12);vor=h}assert.ok(PR.hoehe(3,S)>.6);
});
test('Der Abschlepper faehrt neben dem Wrack vorbei und steht danach davor in der Spur',()=>{
 for(const seite of [-1,1]){const w={s:40,q:2,halb:2.3},P=plan(5,2,w,seite);assert.ok(P.vor);assert.ok(P.ziel>w.s+w.halb);assert.ok(P.ende>=P.ziel);for(let s=w.s-w.halb-4;s<w.s+w.halb+4;s+=.5)assert.ok(Math.abs(P.q(s)-w.q)>2.4,'zu dicht bei '+s);assert.ok(Math.abs(P.q(5)-2)<.01);assert.ok(Math.abs(P.q(P.ende)-w.q)<.3);
  let vor=P.q(5);for(let s=5;s<P.ende;s+=.25){const q=P.q(s);assert.ok(Math.abs(q-vor)<.35,'Sprung bei '+s);vor=q}}
});
test('Zu dicht hinter dem Wrack gibt es keinen Weg, mit wartender Schlange schert er frueher aus',()=>{
 const w={s:40,q:2,halb:2.3};assert.equal(plan(38,2,w,1),null);const P=plan(0,2,w,1,4.2,28);assert.ok(Math.abs(P.q(27)-2)>2.4,'an der Schlange vorbei');
});
test('Die wartende Schlange hinter dem Unfall haelt den Abschlepper nicht auf, Gegenverkehr schon',()=>{
 const T=require('three'),V=(x,y,z)=>new T.Vector3(x,y,z),leer=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:leer,apply:()=>leer});
 const S=(F.CITY_EINSATZ313||global.CITY_EINSATZ313||(typeof F==='function'?F:null))(T,new Proxy({szene:new T.Scene(),optik:f=>f(),zeit:()=>0},{get:(t,k)=>k in t?t[k]:leer}));
 const R={zu:p=>({s:p.z,q:p.x})},W=plan(0,0,{s:24,q:0,halb:2.3},1,4.2,14),auto=(s,q,tempo)=>({ort:V(q,0,s),tempo,halb:2.2});const neben=W.q(20);assert.ok(Math.abs(neben)>2.4);
 assert.equal(S.bahnFrei(R,W,0,[auto(16,0,0),auto(-9,0,0)]),true,'Schlange in der eigenen Spur');assert.equal(S.bahnFrei(R,W,0,[auto(20,neben,0)]),false,'steht im Weg');assert.equal(S.bahnFrei(R,W,0,[auto(W.ende+26,neben,7)]),true);assert.equal(S.bahnFrei(R,W,0,[auto(30,neben,-7)]),false,'kommt entgegen');assert.equal(S.bahnFrei(R,W,0,[auto(20,-neben-3,8)]),true,'andere Strassenseite');
});
test('3.14: Ein wartender Abschlepper wird eingelassen: wer davor ist, haelt, wer daneben ist, faehrt weiter',()=>{
 const T=require('three'),V=(x,y,z)=>new T.Vector3(x,y,z),leer=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:leer,apply:()=>leer});
 const S=(F.CITY_EINSATZ313||global.CITY_EINSATZ313||(typeof F==='function'?F:null))(T,new Proxy({szene:new T.Scene(),optik:f=>f(),zeit:()=>0},{get:(t,k)=>k in t?t[k]:leer}));
 const R={u:V(0,0,1),zu:p=>({s:p.z,q:p.x})},W=plan(0,0,{s:24,q:0,halb:2.3},1,4.2,14),J={da:true,zustand:'frei',t:9,R,W,s:0};S.auftraege.push(J);const neben=W.q(20);
 const hinten=S.linie(V(neben,0,-20),0,1,2.2);assert.ok(hinten>4&&hinten<26,'Folgeverkehr haelt vor der Luecke: '+hinten);assert.equal(S.linie(V(neben,0,18),0,1,2.2),null,'ist schon vorbei');
 const gegen=S.linie(V(neben,0,W.ende+20),0,-1,2.2);assert.ok(gegen>0&&gegen<26,'Gegenverkehr haelt: '+gegen);assert.equal(S.linie(V(neben+4,0,-20),0,1,2.2),null,'andere Spur frei');assert.equal(S.linie(V(neben,0,-20),1,0,2.2),null,'Querverkehr frei');
 J.t=1;assert.equal(S.linie(V(neben,0,-20),0,1,2.2),null,'erst nach kurzem Warten');J.zustand='zug';J.t=9;assert.equal(S.linie(V(neben,0,-20),0,1,2.2),null,'waehrend des Verladens wieder frei');
});
