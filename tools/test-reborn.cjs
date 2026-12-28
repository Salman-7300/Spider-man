'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const R=require('../reborn.js').CITY_REBORN;
const src=fs.readFileSync(require.resolve('../game.js'),'utf8');
const ids=['haupt','kobalt','sehne','basalt','orkan'];
function schlag(p){
  const teil=src.slice(src.indexOf('const pulsFolgen ='),src.indexOf('function tryAttack(type'));
  return new Function('player','heroVisual','KRAFT','REBORN',teil+';return pulsSchlag')(p,{hatClip:()=>true},{},R);
}
test('Jede Seitenfolge hat einen eigenen Auftakt, ein Ende und eine Dauer',()=>{
  const start=new Set();
  for(const id of ids){
    const p={combo:1,comboTimer:2,onGround:true,facing:0},puls=schlag(p);
    for(let i=1;i<=(id==='haupt'?5:4);i++){
      const a=puls(id,'punch',i,{},i===1?{x:-1,z:0}:null);
      assert.equal(a.wechsel196,-1);if(i===1)start.add(a.art);
      assert.equal(a.finisher,i===(id==='haupt'?5:4));assert.ok(a.ziel>0&&a.ziel<1);
    }
    p.comboTimer=0;assert.equal(R.kette(p,id,'punch',1,{x:1,z:0}),undefined);
    assert.equal(p.wechsel196,null);
    p.comboTimer=3;p.onGround=false;assert.equal(R.kette(p,id,'punch',1,{x:1,z:0}),undefined);
    p.onGround=true;assert.equal(R.kette(p,id,'punch',1,{x:0,z:1}),undefined);
  }
  assert.equal(start.size,5);
});
test('Seitlicher Stoß ändert nur die Richtung und respektiert schwere Gegner und Übungsziele',()=>{
  function probe(art,extra={}){
    const e={vel:{x:0,z:0},typ:{art},...extra};
    R.stoss(e,{wechsel196:1,art:'hook2',tritt:{}},0,1,7,93);
    assert.ok(Math.abs(Math.hypot(e.vel.x,e.vel.z)-7)<1e-7);
    return e;
  }
  assert.ok(Math.abs(probe('flink').vel.x)>Math.abs(probe('brecher').vel.x));
  for(const aus of [{boss:true},{training:true}]){
    const e=probe('duellant',aus);assert.equal(e.vel.x,0);assert.ok(!e.reiz196);
  }
});
test('Vorlauf und Nachfedern klingen am Kontakt ab',()=>{
  const k={spine:1,spine2:1,neck:1};
  for(const t of [0,.45,1]){
    let sum=0;
    R.auftakt({knochen:k},{dreh:(_,x,y,z)=>sum+=Math.abs(x)+Math.abs(y)+Math.abs(z)},{wechsel196:-1,stufe:1,t},.45);
    assert.ok(sum<1e-8);
  }
});
test('Der Angreifer orientiert sich am Laufweg, ein angekündigter Hieb bleibt erhalten',()=>{
  const p={vel:{x:4,z:0},onGround:true};
  const e={typ:{art:'flink'},fluegel:1,state:'chase',target:'player',facing:0};
  assert.ok(R.posten(e,p,0,4)>0);
  assert.equal(R.taktik(e,p,2),'rund');
  e.letzterHieb='rund';assert.equal(R.taktik(e,p,2),undefined);
  e.typ.art='waechter';assert.ok(R.posten(e,p,0,4)<0);
  p.attack={};assert.equal(R.taktik(e,p,2),'schild');
  e.training=true;assert.equal(R.taktik(e,p,2),undefined);assert.equal(R.posten(e,p,0,4),0);
});
test('Pendler schauen vor dem Losgehen in beide Richtungen. Handynutzung löst die Pose.',()=>{
  const q={x:0,y:0,z:0,clone(){return {...this}},copy(w){Object.assign(this,w)}};
  const head={quaternion:q,rotateX(x){q.x+=x},rotateY(y){q.y+=y},rotateZ(z){q.z+=z}};
  const c={visual:{knochen:{head}},state:'walk',gehZustand:'warten',pos:{x:1,y:0,z:1},facing:0};
  const p={pos:{x:0,y:0,z:0}};
  const bahn=[];
  for(let n=0;n<348;n++){R.loese(c);R.alltag(c,p,n/60,1/60,7,0,false);bahn.push(q.y)}
  assert.ok(Math.min(...bahn)<-.3&&Math.max(...bahn)>.3);
  c.handy={visible:true};R.loese(c);R.alltag(c,p,5.9,1/60,7,0,false);
  assert.equal(q.y,0);assert.equal(c.geste198.gewicht,0);
});
test('Fünf unterschiedliche Laufposen bei 30, 60 und 120 Hz, keine Zusatzrotation beim Angriff',()=>{
  for(const hz of [30,60,120]){
    const winkel=new Set();
    for(const id of ids){
      const v={knochen:{spine1:'s'},root:{rotation:{y:0}}};
      const p={facing:0,onGround:true,anim:'run',state:'ground'};
      const m={dreh:(b,x)=>{if(b)winkel.add(x.toFixed(5))}};
      R.bewegen(v,p,m,id,1,1/hz,8,.4,false);
      p.attack={};R.bewegen(v,p,{dreh:()=>assert.fail()},id,1,1/hz,8,.4,false);
    }
    assert.equal(winkel.size,5);
  }
});
test('Fahrzeugdetails wechseln mit Abstandspuffer, nach jedem Bild ist der Originalzustand verfügbar',()=>{
  const T=require('three'),scene=new T.Scene(),window={};
  new Function('window',fs.readFileSync(require.resolve('../figuren.js'),'utf8'))(window);
  const F=window.CITY_FIGUREN({THREE:T,scene,lauf:w=>w.updateMatrixWorld(true)});
  const auto=new T.Group(),zier=new T.Mesh(),rad=new T.Mesh();
  auto.add(new T.Group(),zier,rad);scene.add(auto);zier.name='Trim';
  auto.userData.cityMotion={wheels:[{roll:rad}]};
  const voll=zier.geometry,fern=voll.userData.fernForm=new T.BoxGeometry();
  rad.geometry.userData.fernForm=new T.BoxGeometry();
  for(const [d,wenig] of [[9,false],[11,true],[9,true],[8,false],[12,true],[0,false]]){
    F.beginn();F.raeder(auto,d);F.raederFertig();
    assert.equal(zier.geometry,wenig?fern:voll);assert.equal(rad.visible,false);
    const aktiv=scene.getObjectByName('Ferne').children.filter(q=>q.visible&&q.name==='Raeder');
    assert.equal(aktiv.length,1);assert.equal(aktiv[0].geometry,wenig?rad.geometry.userData.fernForm:rad.geometry);
    F.ende();assert.equal(zier.geometry,voll);assert.ok(rad.visible);
  }
});
test('Im Gespräch bewegt nur der Sprecher die Lippen, danach schließen sie sich wieder',()=>{
  const T=require('three');require('../facetten.js');
  const F=globalThis.CITY_FACETTEN(T),m={reaktion:new T.Vector4(),silbe:{value:0}};
  const c={visual:{mimik:m},gehZustand:'sozial',sozialPartner:{},ruhePose:'froh'};
  let max=0;
  for(let n=0;n<100;n++){F.antwort(c,1/60,n/60);max=Math.max(max,m.silbe.value)}
  assert.ok(max>.6);
  c.ruhePose='umschauen';
  for(let n=100;n<125;n++)F.antwort(c,1/60,n/60);
  assert.ok(m.silbe.value<.001);
});
