'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {runtime, THREE}=require('./animation-test-runtime.cjs');
const V=(...xyz)=>new THREE.Vector3(...xyz);

// Misst die Weltpositionen an der Figur. Eine konstante Zielkoordinate
// allein schützt weder gegen unerreichbare Griffe noch gegen Rutschen.
function kletterer(hz) {
  const r=runtime(), v=r.makeVisual(['idle','kriechen','run']);
  const dt=1/hz, plane=-63, center=V(0,20,plane+.23);
  v.root.rotation.y=Math.PI;
  const pos=name=>v.knochen[name].getWorldPosition(V());
  function step(x,y) {
    const vel=V(x,y,0);
    center.addScaledVector(vel,dt);
    v.root.position.copy(center);
    r.env.player.pos.copy(center);
    v.play('climb',{wandModus:'kriechen',wandKriechen:true,wandKontakt:true,tempo:vel.length(),speed:0},dt);
    v.wandKriechen(1,.30,0,false,true,dt);
    v.root.position.z+=plane+.23-pos('hips').z;
    v.poseWandKontakt(0,1,plane,vel,dt,1,{luft:18});
  }
  return {v,pos,step,plane};
}
for(const hz of [30,60,120]) {
  test('Belastete Hände und Füße bleiben auf der Fassade, '+hz+' Hz',()=>{
    const {v,pos,step,plane}=kletterer(hz);
    for(const [x,y] of [[0,2.6],[2.6,0],[-2.6,0],[1.84,1.84],[-1.84,1.84]]) {
      const kontakt=new Map(), haltephasen={hand:0,foot:0};
      let maxTiefe=0,minTiefe=1;
      for(let i=0;i<2*hz;i++) {
        step(x,y);
        if(i<hz*.35) continue;
        const tiefe=pos('hips').z-plane;
        maxTiefe=Math.max(maxTiefe,tiefe);minTiefe=Math.min(minTiefe,tiefe);
        for (const seite of ['left','right']) for(const art of ['hand','foot']){
          const name=seite+art, ziel=v.kletterAnker(name);
          if(!ziel){ kontakt.delete(name); continue; }
          const gelenk=pos(name), spitze=pos(seite+(art==='foot'?'toebase':'handmiddle4'));
          assert.ok(gelenk.distanceTo(ziel)<.02,name+' erreicht das Ziel');
          if(!kontakt.has(name))kontakt.set(name,{gelenk,spitze,n:0});
          const start=kontakt.get(name);
          assert.ok(gelenk.distanceTo(start.gelenk)<.02,name+' rutscht');
          assert.ok(spitze.distanceTo(start.spitze)<.02,name+' verdreht sich');
          if(++start.n===Math.ceil(.105*hz))haltephasen[art]++;
        }
      }
      // Der Test muss auch scheitern, wenn der Anker einfach pro Bild
      // freigegeben wird oder der ganze Körper in einer Pose erstarrt.
      assert.ok(haltephasen.hand>=4 && haltephasen.foot>=4,'zu wenige längere Stützphasen');
      assert.ok(maxTiefe-minTiefe>.025 && maxTiefe<.26,'Gewicht verlagern');
    }
    for(let i=0;i<hz;i++)step(0,0);
    for(const n of ['lefthand','righthand','leftfoot','rightfoot'])assert.ok(v.kletterAnker(n),n);
    v.kletternEnde(true);
    assert.ok(v.laufWand.left || v.laufWand.right);
    assert.equal(v.kletterAnker('lefthand'),null);
  });
}
