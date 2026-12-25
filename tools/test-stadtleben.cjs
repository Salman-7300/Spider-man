'use strict';
// node --test tools/test-stadtleben.cjs
// Test the production IK on the shipped skeletons. Visual checks use the
// in-game cameras on the West End platform, the train and the three cockpits.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {runtime,model,loadClip,THREE}=require('./animation-test-runtime.cjs');
const {cityRuntime}=require('./city-test-runtime.cjs');
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const bone=(v,n)=>v.knochen[n].getWorldPosition(V());
const slots=['civilian','civilian2','civilian3','civilian4','civilian5','civilian6','civilian7','civilian8'];
const rig=(r,slot)=>r.env.makeGlbVisual(model([loadClip('idle','civilian'),loadClip('sitzen','civilian')],slot));

test('Stand über die Atemphase mit waagerechten Schultern und ortsfesten Füßen',()=>{
  const v=runtime().makeVisual(['idle']);
  let start;
  for(let n=0;n<75;n++){
    v.laborClip('idle',n/75);
    v.poseBereit(1,n/12);
    const l=bone(v,'leftfoot'),r=bone(v,'rightfoot');
    assert.ok(l.x-r.x>.32);
    assert.ok(Math.abs(bone(v,'leftarm').y-bone(v,'rightarm').y)<.023);
    assert.ok(Math.abs(bone(v,'head').z-bone(v,'hips').z)<.092);
    if(start)assert.ok(l.distanceTo(start[0])<.008 && r.distanceTo(start[1])<.008);
    else start=[l,r];
  }
});

test('Änderung der Handyhaltung bewegt weder Becken noch Beine',()=>{
  const r=runtime();
  for(const slot of slots){
    const v=rig(r,slot);
    v.laborClip('idle',.3);
    const vorher=['hips','leftfoot','rightfoot'].map(k=>bone(v,k));
    for(let i=0;i<=18;i++){
      v.laborClip('idle',.3);
      v.poseAlltag(i/60,4,1,i/18,false);
      for(const [j,key] of ['hips','leftfoot','rightfoot'].entries())
        assert.ok(bone(v,key).distanceTo(vorher[j])<.001,slot);
    }
    const hand=bone(v,'righthand').sub(bone(v,'hips'));
    assert.ok(hand.x<-.045 && hand.y>.2 && hand.y<.3 && hand.z>.18,slot);      // vor der Brust, nicht vor dem Mund
  }
});

test('Alle acht Sitzfiguren auf der Bank mit unterschiedlicher Sohlenhöhe',()=>{
  const r=runtime();
  for(const [i,slot] of slots.entries()){
    const v=rig(r,slot);
    v.laborClip('sitzen',.3);
    v.root.rotation.y=Math.PI;
    const hip=V(20,-8.365,23);
    v.sitzKontakt(hip,-9+v.sohlenHoehe(),.5,i,null);
    assert.ok(bone(v,'hips').distanceTo(hip)<.002,slot);
    for(const s of ['left','right']){
      const fuss=bone(v,s+'foot'),zehe=bone(v,s+'toebase');
      assert.ok(Math.abs(fuss.y+9-v.sohlenHoehe())<.015,slot);
      assert.ok(zehe.y<fuss.y-.034 && zehe.y>-9.026,slot);
      assert.ok(fuss.z<hip.z-.36,slot);
    }
  }
});

test('Drei Premiumkarosserien mit korrektem Dach, Knieraum und beidseitigem Lenkradgriff',()=>{
  const r=runtime(),stadt=cityRuntime(),namen=new Set();
  for(const i of [3,4,5]){
    const auto=stadt.look.createCar(0x254972,i), s=auto.userData.cockpit;
    namen.add(s.name);
    assert.ok(s.premium && auto.userData.cityMotion.wheels.length===4);
    assert.ok(Math.abs(new THREE.Box3().setFromObject(auto).max.y-auto.userData.collisionHull.roof)<.01);
    auto.position.set(17,.5,-9);auto.rotation.y=i*.91;auto.updateMatrixWorld(true);
    const hip=auto.localToWorld(V(s.seat.x,s.seat.y,s.seat.z));
    for(const slot of slots){
      const v=rig(r,slot);
      v.laborClip('sitzen',.4);
      v.root.rotation.y=auto.rotation.y;
      v.sitzKontakt(hip,.912+v.sohlenHoehe(),1,i,s);
      assert.ok(bone(v,'hips').distanceTo(hip)<.002);
      const ort=key=>auto.worldToLocal(bone(v,key));
      assert.ok(ort('head').y+.195<s.roof-.066,slot);
      for(const seite of ['left','right']){
        const hand=ort(seite+'hand'),fuss=ort(seite+'foot'),w=s.wheel;
        const rand=V(w.x+(seite==='left'?1:-1)*w.r,w.y,w.z);
        assert.ok(hand.distanceTo(rand)<.078,slot+' '+s.name+' Griff');
        assert.ok(fuss.y>.43 && fuss.z>s.seat.z+.48,slot+' Pedale');
        assert.ok(ort(seite+'leg').y<s.belt+.04,slot+' Knie');
      }
    }
  }
  assert.equal(namen.size,3);
});
