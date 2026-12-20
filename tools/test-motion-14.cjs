'use strict';
// Bewegungsproben am echten Rig, unabhängig von der Bildrate des Rechners.
const test = require('node:test');
const assert = require('node:assert/strict');
const { runtime, THREE } = require('./animation-test-runtime.cjs');

function figur() {
  const r = runtime();
  const a = r.source.indexOf('const schrittLinks =');
  const b = r.source.indexOf('function updateHeroVisual(', a);
  assert.ok(a > 0 && b > a);
  const toene = [];
  Object.assign(r.env, { REGEN: { erlaubt: false }, MEGA_FLUSS_ALT: false,
    SFX: { schritt: () => toene.push(r.env.player.standFuss) } });
  r.run(r.source.slice(a, b));
  const v = r.makeVisual(['idle', 'walk', 'run', 'sprint', 'sprint_lang', 'ducken', 'schleichen']);
  const p = r.env.player;
  Object.assign(p, { anim: 'run', gang: 'run', onGround: true, schrittT: 0,
    standFuss: null, schrittNr: 0, facing: 0, rollT: 0, perchMix: 0 });
  return { v, p, e: r.env, toene };
}

test('Auf dem Dach entsteht der Landestaub auf Höhe des Dachs und bei Regen ein Wasserring', () => {
  const { p, e } = figur();
  const staub = [];
  const ring = () => ({ t: 0.1, mesh: { visible: false, position: new THREE.Vector3() } });
  Object.assign(e, {
    EINST: { effekte: 'dynamisch' }, MISSION_INTERIOR: { active: false },
    imKitHaus: () => false, spritzer: [ring(), ring()],
    staubWolke: (_, kraft, y) => staub.push([kraft, y])
  });
  p.pos.set(12, 31, 9);
  e.bodenImpuls(1.7);
  assert.deepEqual(staub, [[1.7, 31]]);
  e.REGEN.erlaubt = true;
  e.REGEN.staerke = 1;
  e.spritzer[1].t = 0.95;
  e.bodenImpuls(1.7);
  assert.equal(staub.length, 1);
  assert.equal(e.spritzer[0].mesh.visible, false);
  const s = e.spritzer[1];
  assert.equal(s.mesh.visible, true);
  assert.deepEqual(s.mesh.position.toArray(), [12, 31.02, 9]);
  assert.equal(s.radius, 2.7);
  e.EINST.effekte = 'reduziert';
  e.bodenImpuls(1.7);
  assert.equal(e.spritzer[0].radius, 1);
});

test('Keine Kontaktpartikel im Innenraum, auf Fahrzeugen oder bei ausgeschalteten Effekten', () => {
  const { p, e } = figur();
  const innen = { active: false };
  Object.assign(e, {
    EINST: { effekte: 'aus' }, MISSION_INTERIOR: innen,
    imKitHaus: () => false, spritzer: [],
    staubWolke: () => assert.fail('Unerwarteter Staub')
  });
  e.REGEN.erlaubt = true;
  for (const staerke of [0, 1]) {
    e.REGEN.staerke = staerke;
    e.EINST.effekte = 'aus';
    e.bodenImpuls(1.4);
    e.EINST.effekte = 'dynamisch';
    innen.active = true;
    e.bodenImpuls(1.4);
    innen.active = false;
    p.platform = {};
    e.bodenImpuls(1.4);
    p.platform = null;
  }
});

for (const hz of [30, 60, 120]) {
  const dt = 1 / hz;
  test('Schritte wechseln die Seite und verstummen in der Luft bei ' + hz + ' Hz', () => {
    const { v, p, e, toene } = figur();
    const vel = new THREE.Vector3(0, 0, 7);
    for (let i = 0; i < hz * 4; i++) {
      v.root.position.addScaledVector(vel, dt);
      p.pos.copy(v.root.position);
      v.play('run', { speed: 7, gang: p.gang }, dt);
      v.bodenAusgleich(dt * 0.6);
      v.fussIK(() => 0, 0.85, 0, 1);
      v.gangKontakt(vel, dt, () => 0);
      e.schrittKontakt(v, 7, dt);
    }
    assert.ok(toene.length >= 16 && toene.length <= 22, JSON.stringify(toene));
    for (let i = 1; i < toene.length; i++) assert.notEqual(toene[i], toene[i - 1]);
    const n = toene.length;
    p.onGround = false;
    for (let i = 0; i < hz; i++) {
      v.play('run', { speed: 7, gang: p.gang }, dt);
      e.schrittKontakt(v, 7, dt);
    }
    assert.equal(toene.length, n);
  });

  test('Ein Netzzug aus dem Salto übernimmt die letzte Armlage bei ' + hz + ' Hz', () => {
    const { v, p, e } = figur();
    v.play('idle', { speed: 0 }, dt);
    const arm = v.knochen.rightarm;
    const winkel = () => arm.getWorldQuaternion(new THREE.Quaternion());
    const vorher = winkel();
    e.netzUebergang(v, dt);
    p.state = 'zip'; p.onGround = false; p.zip = { armSofort: true };
    arm.rotateZ(1.7);
    const ziel = winkel();
    e.netzUebergang(v, dt);
    assert.ok(vorher.angleTo(winkel()) <= 8 * dt);
    for (let i = 0; i < hz * 0.34; i++) {
      e.bewegungsPose(v).reset();
      e.netzUebergang(v, dt);
    }
    assert.ok(ziel.angleTo(winkel()) < 0.001);
  });

  test('Atem und Blick verdrehen einen angehaltenen Clip nicht dauerhaft bei ' + hz + ' Hz', () => {
    const { v, p, e } = figur();
    p.anim = 'duckstand'; p.gang = 'ducken'; p.duckMisch = 1;
    v.play('duckstand', { speed: 0, gang: p.gang }, dt);
    const k = v.knochen.spine1, start = k.quaternion.clone();
    const m = e.bewegungsPose(v);
    let max = 0;
    for (let i = 0; i < hz * 10; i++) {
      e.elapsed = i * dt;
      e.bodenHaltung(v, 0, dt);
      max = Math.max(max, k.quaternion.angleTo(start));
      m.reset();
    }
    assert.ok(max > 0.01 && max < 0.32);
    assert.ok(start.angleTo(k.quaternion) < 0.0001);
  });
}
