'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { runtime, model, loadClip, THREE } = require('./animation-test-runtime.cjs');
const V = (...xyz) => new THREE.Vector3(...xyz);
const sides = ['left', 'right'];

// Das echte Spiel-Skelett auf einer verschobenen Fassade. Eine Änderung am
// normalen Kriechen darf nicht die neue Pose an der Wand ermöglichen.
function wand(hz, crawl = loadClip('kriechen')) {
  const r = runtime(), clips = [loadClip('idle'), loadClip('run')];
  if (crawl) clips.push(crawl);
  const v = r.env.makeGlbVisual(model(clips));
  const plane = -63, dt = 1/hz, center = V(0,20,plane+.23);
  const at = name => v.knochen[name].getWorldPosition(V());
  v.root.rotation.y = Math.PI;
  function step(x, y, run = false, extra = {}) {
    const vel = V(x,y,0);
    center.addScaledVector(vel,dt);
    v.root.position.copy(center);
    r.env.player.pos.copy(center);
    v.play('climb', { wandModus: run ? 'lauf' : 'kriechen', wandKriechen:true,
      wandKontakt:true, tempo: run ? 1.4 : vel.length(), speed:0 },dt);
    v.wandKriechen(1,.30,0,run,true,dt,run);
    v.root.position.z += plane + (run ? .455 : .23) - at('hips').z;
    if (run) v.wandLaufschritt({nx:0,nz:1,fl:plane},vel,dt,1);
    else v.poseWandKontakt(0,1,plane,vel,dt,1,{luft:18,...extra});
  }
  return { v, at, step, plane };
}

test('Die Wand nutzt eine eigene Kopie der Hüftspur. Ohne Kriechdatei bleiben Griffe möglich', () => {
  const crawl = loadClip('kriechen');
  const hip = crawl.tracks.find(t => /hips\.quaternion$/i.test(t.name));
  const samples = hip.values.slice();
  for (const clip of [crawl,null]) {
    const {v,step,at} = wand(60,clip);
    for (let i=0;i<80;i++) step(0,2.6);
    assert.equal(v.aktuellerClip,clip ? 'wandzug' : 'idle');
    assert.ok(at('head').y > at('hips').y+.3);
    assert.ok(['lefthand','righthand','leftfoot','rightfoot'].some(n=>v.kletterAnker(n)));
  }
  assert.deepEqual(hip.values,samples);
});

for (const hz of [24,30,60,120]) {
  test('Kriechbewegung mit wechselnder Schulter und angezogenem Knie, '+hz+' Hz', () => {
    const { step, at, plane } = wand(hz);
    const hoch = {left:-1,right:-1}, tief = {left:1,right:1};
    let links = 0, rechts = 0;
    for (let i=0;i<2*hz;i++) {
      step(0,2.6);
      if (i<hz*.4) continue;
      const hip = at('hips'), diff = at('leftarm').y-at('rightarm').y;
      links = Math.max(links,diff);
      rechts = Math.max(rechts,-diff);
      assert.ok(at('head').z-plane>.15);
      for (const side of sides) {
        const knee = at(side+'leg');
        hoch[side] = Math.max(hoch[side],knee.y-hip.y);
        tief[side] = Math.min(tief[side],knee.y-hip.y);
        assert.ok(knee.z>plane+.075 && knee.z<hip.z+.04,'Beugung zur Wand');
        assert.ok(knee.distanceTo(at(side+'hand'))>.17,'Platz zum Umgreifen');
      }
    }
    assert.ok(links>.085 && rechts>.085,'beide Schultern führen abwechselnd');
    for (const side of sides) assert.ok(hoch[side]>.05 && tief[side]<-.27,side);
  });

  test('Hoch- und Quersprint mit Abdruck und Armwechsel, '+hz+' Hz', () => {
    for (const dir of [-1,0,1]) {
      const {v,step,at,plane} = wand(hz);
      const weg = V(dir,dir ? 0 : 1,0);
      const count = {left:0,right:0}, start = {}, len = {};
      let vor = 0, zurueck = 0, prev = {};
      for (let i=0;i<2*hz;i++) {
        step(weg.x*10.25,weg.y*10.25,true);
        if (i<hz*.4) continue;
        const hip = at('hips'), kopf = at('head');
        assert.ok(kopf.sub(hip).dot(weg)>.39,'Körper zeigt in Laufrichtung');
        const diff = at('lefthand').sub(at('righthand')).dot(weg);
        vor = Math.max(vor,diff);
        zurueck = Math.max(zurueck,-diff);
        for (const side of sides) {
          const foot = at(side+'foot'), rel = foot.clone().sub(hip);
          if (prev[side]) assert.ok(rel.distanceTo(prev[side])*hz<14,'Ruck beim Abheben');
          prev[side] = rel;
          assert.ok(at(side+'hand').z>plane+.125,'Hand vor dem Glas');
          if (!v.laufWand[side]) { len[side]=0; continue; }
          if (!len[side]) { start[side]=foot; len[side]=0; }
          assert.ok(foot.distanceTo(start[side])<.012,'tragender Fuß rutscht');
          assert.ok(Math.abs(foot.z-plane-.11)<.012);
          if (++len[side]===Math.ceil(.06*hz)) count[side]++;
        }
      }
      assert.ok(count.left>=3 && count.right>=3,'beide Füße tragen');
      assert.ok(vor>.4 && zurueck>.4,'beide Arme schwingen');
    }
  });
}

test('Beim Queren nach links und rechts sind die Griffe höhenversetzt und vor dem Gesicht frei', () => {
  for (const hz of [30,60,120]) {
    const {at,step,v} = wand(hz);
    for (const dir of [1,-1]) {
      const phasen = {left:0,right:0}, dauer = {left:0,right:0};
      for (let i=0;i<2.5*hz;i++) {
        step(dir*2.6,0);
        if (i<.4*hz) continue;
        assert.ok(at('lefthand').distanceTo(at('righthand'))>.17,'Hände überlagern sich');
        for (const side of sides) {
          const hand = side+'hand';
          assert.ok(at(hand).distanceTo(at('head'))>.17,'Griff am Kopf');
          if (!v.kletterAnker(hand)) dauer[side]=0;
          else if (++dauer[side]===Math.ceil(.105*hz)) phasen[side]++;
        }
      }
      assert.ok(phasen.left>=2 && phasen.right>=2,'beide Hände belasten');
    }
  }
});
