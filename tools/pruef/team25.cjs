const fs = require("fs"),
  path = require("path");
const out = path.resolve(process.argv[2]);
fs.mkdirSync(out, { recursive: true });
const { starte } = require(process.cwd() + "/tools/pruef/basis");
(async () => {
  const { page, b } = await starte(624, 352, 4711, {
    frierSofort: true,
    sichtAktiv: true,
  });
  try {
    page.on("pageerror", (e) => console.log(e.message));
    page.on("console", (m) => {
      if (/RESULT|shader error/i.test(m.text()))
        console.log(m.text().slice(-500));
    });
    await page.exposeFunction("bildSpeichern", (n, data) => {
      fs.writeFileSync(
        path.join(out, n + ".jpg"),
        Buffer.from(data.split(",")[1], "base64"),
      );
      console.log(n);
    });
    await page.evaluate(async () => {
      const d = window.__dbg,
        H = d.helden(),
        v = d.heroVisual,
        p = d.player,
        cam = d.camera,
        r = d.renderer,
        T = THREE;
      d.frier(true);
      d.setSchatten(false);
      d.evAlleBeenden();
      d.mega.blockiere(true);
      d.setzeMissionCd(1e8);
      d.setzeRegen(0);
      H.offen = H.fertig = () => true;
      const tick = (n) => d.schritt(1 / 60, n);
      d.setzePos(25, d.groundYAt(25, 22.3, 2), 22.3);
      d.kamStart(Math.PI, 0.12);
      tick(38);
      window.__setzeZeit(0.59);
      const nah = async (n, a, x, y, z, offset = 0.98) => {
        d.aufnahme(a.x + x, a.y + y, a.z + z, a.x, a.y + offset, a.z);
        await bildSpeichern(n, r.domElement.toDataURL("image/jpeg", 0.94));
      };
      console.log(
        "RESULT",
        Object.keys(d.glbModels),
        d.enemies.length,
        d.civilians.length,
        JSON.stringify(
          Object.keys(d).filter((x) => /gegner|spawn|figur|visual/i.test(x)),
        ),
      );
      for (let id of ["kobalt", "orkan", "sehne", "basalt"]) {
        await H.waehle(id);
        if (v.form193) await v.form193;
        p.facing = 0;
        tick(30);
        for (let j = 0; j < 20; j++) {
          if (j === 9) d.tryAttack("punch");
          tick(3);
          let angle = (j - 10) * 0.055,
            l = 1.28 + 0.7 * Math.sin((j / 20) * Math.PI);
          await nah(
            id + j,
            p.pos,
            Math.sin(angle) * l,
            1.35,
            Math.cos(angle) * l,
            1.42 - 0.26 * Math.sin((j / 20) * Math.PI),
          );
        }
      }
    });
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
