'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {runtime, THREE}=require('./animation-test-runtime.cjs');

function figur(){
  const r=runtime();
  const v=r.makeVisual(['idle','fall','land','schwungbogen','schwung2','jump']);
  const p=r.env.player,keys={},stick={x:0,z:0};
  Object.assign(r.env,{heroVisual:v,keys,stick,groundY:()=>0,megaOberkante:()=>0,swingHeld:false});
  r.env.CFG.gravity=30;
  for(const [a,b] of [['saltoRichtung','inputDir'],['schwungKunst','stopSwing']]){
    const i=r.source.indexOf('function '+a+'('),j=r.source.indexOf('function '+b+'(',i);
    assert.ok(i>0 && j>i);r.run(r.source.slice(i,j));
  }
  p.pos.set(0,27,0);p.vel.set(0,5,20);
  const wahl=()=>r.env.saltoRichtung();
  const los=()=>{
    Object.assign(p,{luftDreh:null,luftSalto:0,saltoCd:0});
    r.env.schwungKunst(7,'R',wahl());
    return p.luftDreh;
  };
  return {r,p,v,keys,stick,wahl,los};
}

test('Manuelle Wiederholung, Automatik ohne direkte Wiederholung und geschützte Dachkante',()=>{
  const {p,keys,los}=figur();
  keys.KeyW=true;
  assert.equal(los().art,'vorwaerts');
  assert.equal(los().art,'vorwaerts');
  keys.KeyW=false;
  p.pos.y=2;
  assert.equal(los(),null);
  p.pos.y=27;
  assert.deepEqual(Array.from({length:4},()=>los().art),['rueckwaerts','seitlich','schraube','vorwaerts']);
  keys.KeyS=true;
  assert.equal(los().art,'rueckwaerts');
  keys.KeyS=false;
  assert.equal(los().art,'seitlich');
});

test('Links und rechts spiegeln den Oberkörper. Die Diagonalen drehen auch um die Längsachse',()=>{
  const {p,v,keys,los}=figur(),start=p.pos.clone(),tempo=p.vel.clone();
  const ort=n=>v.knochen[n].getWorldPosition(new THREE.Vector3());
  for(const x of [-1,1])for(const z of [-1,0,1]){
    Object.assign(keys,{KeyA:x<0,KeyD:x>0,KeyW:z>0,KeyS:z<0});
    const d=los();
    assert.equal(d.art,z?'schraube':'seitlich');
    assert.equal(d.seite,x);
    assert.equal(d.rueckwaerts,z<0);
    let alt;
    for(let i=0;i<=60;i++){
      v.play('air',{speed:10},1/60);
      v.poseFreiflug(d,(1-i/60)*d.dauer,0,20);
      const rumpf=ort('head').sub(ort('hips')).normalize();
      const rot=v.knochen.hips.getWorldQuaternion(new THREE.Quaternion());
      if(alt)assert.ok(alt.angleTo(rot)<.28);
      alt=rot;
      if(i===15){
        if(!z)assert.ok(rumpf.x*x<-.6,'Seitwärts aus Sicht der Figur');
        else assert.ok(rumpf.z*z>.35,'Drehrichtung der Schraube');
      }
      if(i===30 && z)assert.ok(Math.abs(ort('leftarm').sub(ort('rightarm')).normalize().z)>.63);
      if(i===60)assert.ok(rumpf.y>.85);
      assert.ok(p.pos.equals(start) && p.vel.equals(tempo));
    }
  }
});

test('Neutral bleibt neutral, auch bei Stickdrift oder Richtungswechsel nach dem Loslassen',()=>{
  const {r,p,keys,stick,wahl}=figur();
  Object.assign(stick,{x:.12,z:-.13});
  assert.deepEqual({...wahl()},{x:0,z:0});
  Object.assign(stick,{x:-.83,z:.35});
  assert.deepEqual({...wahl()},{x:-1,z:0});
  stick.z=.7;
  assert.deepEqual({...wahl()},{x:-1,z:1});
  keys.KeyD=true;
  assert.deepEqual({...wahl()},{x:1,z:0});
  p.state='swing';p.swing={};keys.Space=true;
  r.env.netzLoslassen();
  assert.equal(p.swing.loswahl,undefined);
  Object.assign(stick,{x:0,z:0});
  keys.KeyD=keys.Space=false;
  r.env.netzLoslassen();
  keys.KeyA=true;
  assert.deepEqual({...p.swing.loswahl},{x:0,z:0});
});
