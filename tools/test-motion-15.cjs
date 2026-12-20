'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { runtime, THREE } = require('./animation-test-runtime.cjs');
const { viertel } = require('../midtown.js');
const V = THREE.Vector3;
function load(r, start, end) {
  const i = r.source.indexOf(start), j = r.source.indexOf(end, i + 1);
  assert.ok(i >= 0 && j > i, start);
  r.run(r.source.slice(i, j));
}

for (const hz of [30, 60, 120]) {
  test('Schlag aus dem Sprint stoppt vor dem Treffer bei ' + hz + ' Hz', () => {
    const r = runtime(), { player } = r.env;
    load(r, 'function schlagSchritt(', 'function updateAnlauf(');
    const a = { t:0, art:'punch', dauer:.4, tritt:{
      vor:new V(0,0,1), start:player.pos.clone(), schwung:.52, vorlauf:0
    }};
    player.vel.z=11;
    for (let i=0; i<hz*.4; i++) {
      a.t = i/(hz*a.dauer);
      r.env.schlagSchritt(a,1/hz);
      player.pos.addScaledVector(player.vel,1/hz);
      if (a.t >= .5) assert.equal(player.vel.length(),0);
    }
    assert.ok(Math.abs(player.pos.z-.52)<.001);
  });
}
test('Verlorene Nahkampfziele lösen keinen zweiten Schritt aus', () => {
  const r=runtime(), { player }=r.env;
  load(r,'function schlagSchritt(', 'function updateAnlauf(');
  const a={ t:.1, art:'punch', dauer:.4, tritt:{
    vor:new V(0,0,1), start:player.pos.clone(), schwung:.52, vorlauf:0, ziel:{dead:true}
  }};
  for(let i=0;i<5;i++) r.env.schlagSchritt(a,1/60);
  assert.equal(player.vel.length(),0);
});
test('Ein gespanntes Netz bleibt gerade, der Durchhang lässt beide Enden fest', () => {
  const r=runtime();
  Object.assign(r.env,{scene:new THREE.Scene(),fadenTex:new THREE.Texture()});
  load(r,'const FADEN_RING =','const swingStrand =');
  r.run(r.source.slice(r.source.lastIndexOf('const _fa = new THREE.Vector3()',r.source.indexOf('function placeStrand(')),r.source.indexOf('const klatscherPool =')));
  const strand=r.env.makeWebStrand(), p=strand.geometry.attributes.position;
  const a=new V(2,4,0),b=new V(20,4,0);
  const n=r.run('FADEN_RING'), count=r.run('FADEN_LANG');
  function center(j){
    const c=new V();
    for(let i=0;i<n;i++) c.add(new V().fromBufferAttribute(p,j*(n+1)+i));
    return c.divideScalar(n);
  }
  for(const slack of [0,.03]){
    r.env.placeStrand(strand,a,b,slack,1);
    assert.ok(center(0).distanceTo(b)<1e-5);
    assert.ok(center(count).distanceTo(a)<1e-5);
    if(!slack) assert.ok(center(count/2).distanceTo(new V(11,4,0))<1e-5);
    else assert.ok(center(count/2).y < 3.6);
  }
  r.env.placeStrand(strand,a,a,0,1);
  assert.equal(strand.visible,false);
});
test('Wandlauf, Klettern und Wechsel der Griffhand erhalten die Gliedlängen', () => {
  const r=runtime(), v=r.makeVisual(['idle']), b=v.knochen;
  const pos=k=>b[k].getWorldPosition(new V());
  const pairs=[['leftarm','leftforearm'],['rightforearm','righthand'],['leftleg','leftfoot'],['rightupleg','rightleg']];
  const lengths=()=>pairs.map(([s,t])=>pos(s).distanceTo(pos(t)));
  const base=lengths();
  for(let i=0;i<90;i++){
    if(i<30) v.wandLaufschritt({nx:0,nz:-1,fl:.39},new V(0,9,0),1/60,1);
    else if(i<60) v.poseWandKontakt(0,-1,.39,new V(.25,2,0),1/60,1);
    else v.poseSchwung(new V(2,17,5),i<75?'L':'R',i/60,Math.sin(i*.06),0,i>67,1);
    lengths().forEach((l,j)=>assert.ok(Number.isFinite(l) && Math.abs(l-base[j])<.001));
    assert.ok(pos('head').y>pos('hips').y);
  }
});
test('Niedrige Bank im Sprint überqueren, hohe Hindernisse und Dächer respektieren',()=>{
  const r=runtime(),p=r.env.player;
  const bank={x0:-.8,x1:.8,z0:2,z1:2.48,h:.72,klein:true};
  Object.assign(p,{state:'ground',radius:.36,onGround:true});
  p.pos.y=.25;p.vel.z=11;r.env.CFG.gravity=30;
  r.env.collidersNear=()=>[bank];
  load(r,'function sprintUeberTritt(', 'function updatePlayer(');
  bank.dachProp=true; r.env.sprintUeberTritt(); assert.ok(p.onGround);
  bank.dachProp=false;bank.h=1.5;r.env.sprintUeberTritt();assert.ok(p.onGround);
  bank.h=.72;r.env.sprintUeberTritt();
  assert.equal(p.state,'air');
  for(const t of [(2-p.radius)/11,(2.48+p.radius)/11])
    assert.ok(p.pos.y+p.vel.y*t-15*t*t>bank.h);
});
test('Minikarte trennt Brücke, Fluss und gegenüberliegendes Ufer',()=>{
  assert.equal(viertel(25,25,192,330),'Midtown');
  assert.equal(viertel(231,-25,192,330),'East Bridge');
  assert.equal(viertel(219,70,192,330),'East River');
  assert.equal(viertel(339,8,192,330),'East Bank');
});
