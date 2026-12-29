const { starte } = require(process.cwd() + "/tools/pruef/basis");
const fs = require("node:fs");
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
(async () => {
  const { page, b } = await starte(640, 360, 4711, {
    frierSofort: true,
    sichtAktiv: true,
  });
  try {
    await page.exposeFunction("saveShot", (n, s) =>
      fs.writeFileSync(
        out + "/s" + n + ".jpg",
        Buffer.from(s.split(",")[1], "base64"),
      ),
    );
    await page.evaluate(async () => {
      const d = window.__dbg,
        p = d.player;
      d.frier(true);
      d.setSchatten(false);
      d.setzeRegen(0);
      d.evAlleBeenden();
      d.mega.blockiere(true);
      d.setzeMissionCd(1e8);
      for (const liste of [d.enemies, d.cars, d.civilians]) {
        for (const e of liste)
          if (e.visual?.root) e.visual.root.visible = false;
        liste.length = 0;
      }
      d.setzePos(25, d.groundYAt(25, 22.3, 2), 22.3);
      d.kamStart(Math.PI, 0.12);
      window.__setzeZeit(0.59);
      for (const k of ["KeyW", "KeyX", "AltLeft"]) d.taste(k, true);
      for (let j = 0; j < 44; j++) {
        d.setzeKamYaw(Math.PI);
        d.schritt(1 / 60, j === 0 ? 55 : 3);
        const m = p.pos;
        if (p.gang !== "schleichen") throw Error("Gangart " + p.gang);
        if (!j) console.log(d.heroVisual.laufStand());
        d.aufnahme(27.4, m.y + 0.58, 25.15, 25, m.y + 0.66, 25.15);
        await saveShot(j, d.renderer.domElement.toDataURL("image/jpeg", 0.95));
      }
    });
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
