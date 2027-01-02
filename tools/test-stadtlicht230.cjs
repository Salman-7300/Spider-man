const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const R = require("../reborn.js").CITY_REBORN;
const src = fs.readFileSync(require.resolve("../game.js"), "utf8");
test("Treffer frei für IK bei fünf Helden, beiden Seiten und mehreren Kontaktzeiten", () => {
  for (const id of ["haupt", "kobalt", "basalt", "sehne", "orkan"])
    for (const arm of ["L", "R"])
      for (const treff of [0.24, 0.46, 0.74]) {
        let active = false;
        for (const t of [0, treff * 0.62, treff, 1]) {
          let sum = 0;
          R.auftakt(
            { knochen: {} },
            {
              dreh(b, ...xyz) {
                for (let val of xyz) {
                  assert.ok(Number.isFinite(val));
                  sum += Math.abs(val);
                }
              },
            },
            { type: "punch", arm, t, stufe: 2 },
            treff,
            id,
          );
          if (t === treff * 0.62) active = sum > 0.01;
          else assert.ok(sum < 1e-7);
        }
        assert.ok(active);
      }
});
test("Die Kurvenneigung nimmt den kurzen Weg über die Winkelgrenze", () => {
  const v = { root: { rotation: { y: Math.PI } }, knochen: { spine1: 1 } },
    p = {
      anim: "run",
      onGround: true,
      state: "ground",
      facing: Math.PI - 0.001,
    };
  for (let i = 0; i < 60; i++)
    R.bewegen(v, p, { dreh() {} }, "kobalt", i / 60, 1 / 60, 8, 0.35, false);
  p.facing = -Math.PI + 0.001;
  R.bewegen(v, p, { dreh() {} }, "kobalt", 1, 1 / 60, 8, 0.35, false);
  assert.ok(v.motion194.neigung > 0 && v.motion194.neigung < 0.01);
});
test("Automatik und Sparprofil behalten die vier bestehenden Shaderstufen", () => {
  const f = src.slice(
    src.indexOf("function profil227("),
    src.indexOf("if(EINST.profil227"),
  );
  for (const [w, t, low, expected] of [
    ["auto", true, false, "mittel"],
    ["auto", false, false, "hoch"],
    ["auto", false, true, "niedrig"],
    ["spar", false, false, "niedrig"],
    ["ultra", false, false, "ultra"],
  ]) {
    const s = {};
    new Function("EINST", "TEMPO", "istTouch", "wahl", f + ";profil227(wahl)")(
      s,
      { schwach: low },
      t,
      w,
    );
    assert.equal(s.grafik, expected);
    assert.equal(s.profil227, w === "ultra" ? null : w);
  }
});
test("FPS-Anzeige zählt reale Intervalle und verwirft Pausen", () => {
  const f = src.slice(
    src.indexOf("const fps230="),
    src.indexOf("const settingsEl ="),
  );
  const el = {},
    tick = new Function("document", "EINST", f + ";return bildrate230")(
      { getElementById: () => el },
      { fps230: true },
    );
  for (let i = 1; i <= 51; i++) tick(i * 20);
  assert.equal(el.textContent, "50 FPS · 20,0 ms");
  tick(8000);
  assert.ok(el.hidden);
});
