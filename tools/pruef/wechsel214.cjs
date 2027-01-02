"use strict";
// Auf beiden Ständen aus dem jeweiligen Projektordner mit derselben Chromium-Version ausführen.
const { starte } = require(process.cwd() + "/tools/pruef/basis");
const assert = require("node:assert/strict");
(async () => {
  const { page, b } = await starte(512, 288, 4711, {
    frierSofort: true,
    sichtAktiv: true,
    salto22: process.argv.includes("--salto22"),
  });
  try {
    const fehler = [];
    page.on("pageerror", (err) => fehler.push(String(err)));
    await page.evaluate(() => {
      const d = window.__dbg,
        H = d.helden();
      d.frier(true);
      d.setzeGrafik("niedrig");
      d.evAlleBeenden();
      d.mega.blockiere(true);
      d.setzeMissionCd(1e8);
      d.setzeRegen(0);
      H.offen = H.fertig = () => true;
      for (const e of d.enemies) {
        e.liegt = true;
        e.dead = true;
        e.deadT = 0.01;
      }
      d.setzePos(25, d.groundYAt(25, 22.3, 2), 22.3);
      d.kamStart(Math.PI, 0.12);
      d.schritt(1 / 60, 40);
      d.zeichne();
      // Zeitspanne von der X-Freigabe bis zur Logik der Übergabe, ohne Bildausgabe.
      const S = d.wechsel(),
        alt = S.wechsle;
      window.proben = [];
      S.wechsle = function () {
        const start = performance.now(),
          von = H.jetzt;
        if (!alt.call(S)) return false;
        const ende = () => {
          if (S.laeuft) {
            setTimeout(ende, 0);
            return;
          }
          window.proben.push({
            von,
            nach: H.jetzt,
            ms: performance.now() - start,
          });
        };
        setTimeout(ende, 0);
        return true;
      };
    });
    for (let i = 0; i < 10; i++) {
      const ziel = await page.evaluate((i) => {
        const d = window.__dbg,
          S = d.wechsel();
        if (i) d.schritt(1 / 60, 160);
        if (i % 2 === 0)
          for (
            let k = 0;
            k < 4 &&
            S.partner() !==
              ["kobalt", "orkan", "sehne", "basalt", "kobalt"][i / 2];
            k++
          )
            S.naechster();
        d.schritt(1 / 60, 12);
        return S.partner();
      }, i);
      await page.waitForTimeout(500);
      await page.keyboard.press("x");
      await page.waitForFunction((i) => window.proben.length > i, i, {
        timeout: 15000,
      });
      const p = await page.evaluate(() => {
        const d = window.__dbg;
        const q = window.proben.at(-1);
        q.bilder = [];
        q.simulation = [];
        for (let j = 0; j < 4; j++) {
          const n = j === 0 ? 2 : 17;
          for (let l = 0; l < n; l++) {
            const start = performance.now();
            d.schritt(1 / 60, 1);
            q.simulation.push(performance.now() - start);
          }
          d.zeichne();
          const r = d.heroVisual.root;
          q.bilder.push([r.visible, ...r.position.toArray()]);
        }
        q.simulation.sort((a, b) => a - b);
        q.p95 = q.simulation[Math.floor(0.95 * q.simulation.length)];
        q.max = q.simulation.at(-1);
        delete q.simulation;
        return q;
      });
      console.log(JSON.stringify(p));
      assert.equal(p.nach, ziel);
      assert.notEqual(p.von, p.nach);
      assert.ok(
        p.bilder.every(
          ([sichtbar, ...pos]) => sichtbar && pos.every(Number.isFinite),
        ),
      );
    }
    assert.deepEqual(fehler, []);
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
