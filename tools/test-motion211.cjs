const { test } = require("node:test");
const assert = require("node:assert/strict");
const T = require("three"),
  R = require("../reborn.js").CITY_REBORN;
require("../facetten.js");
test("Blick folgt dem Handy, der Stoff setzt sich nach dem Stopp", () => {
  for (const hz of [30, 60, 120]) {
    const f = globalThis.CITY_FACETTEN(T),
      m = {
        reaktion: new T.Vector4(),
        silbe: { value: 0 },
        impuls: new T.Vector4(),
      };
    const c = {
      visual: { mimik: m },
      vel: { x: 4, z: 0 },
      handy: { visible: true },
    };
    for (let n = 0; n < hz; n++) f.antwort(c, 1 / hz, n / hz);
    assert.ok(m.impuls.x < -0.95);
    c.vel.x = 0;
    c.handy.visible = false;
    for (let n = 0; n < hz; n++) f.antwort(c, 1 / hz, 1 + n / hz);
    assert.ok(Math.abs(m.impuls.z) < 0.001);
    assert.ok(m.impuls.toArray().every(Number.isFinite));
  }
});
test("Fünf Laufprofile bremsen ab und kommen zur Ruhe", () => {
  for (const id of ["haupt", "sehne", "kobalt", "orkan", "basalt"]) {
    const v = { knochen: { spine1: "s" }, root: { rotation: { y: 0 } } };
    const p = { facing: 0, onGround: true, anim: "run", state: "ground" };
    const m = {
      dreh: (b, ...werte) => assert.ok(werte.every(Number.isFinite)),
    };
    for (let i = 0; i < 60; i++)
      R.bewegen(v, p, m, id, i / 60, 1 / 60, 9, i / 30, false);
    p.anim = "idle";
    for (let i = 0; i < 6; i++)
      R.bewegen(v, p, m, id, 1 + i / 60, 1 / 60, 0, 0, false);
    assert.ok(v.motion194.nachlauf > 0.05);
    for (let i = 6; i < 180; i++)
      R.bewegen(v, p, m, id, 1 + i / 60, 1 / 60, 0, 0, false);
    assert.ok(Math.abs(v.motion194.nachlauf) < 0.001);
  }
});
test("Schleichtempo und kurze Schritte bleiben gekoppelt", () => {
  const r = require("./animation-test-runtime.cjs").runtime();
  const v = r.makeVisual(["idle", "walk", "ducken", "schleichen"]);
  for (let i = 0; i < 75; i++)
    v.play("run", { speed: 1.4, gang: "schleichen" }, 1 / 60);
  const s = v.laufStand();
  assert.equal(s.clip, "ducken");
  assert.ok(Math.abs(s.ts - 1.4 / 1.15) < 0.02);
});
