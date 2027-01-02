// node tools/pruef/portraet251.cjs AUSGABE [--studio] aus dem jeweiligen Spielordner.
// --studio isoliert das Porträt von der Sichtlinienmaske. Die Nahfahrt nutzt die Spielmaske.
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
        H = d.helden();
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
      for (const e of d.enemies) {
        e.liegt = true;
        e.dead = true;
        e.deadT = 0.01;
      }
      const S = d.wechsel();
      for (let i = 0; i < 5 && S.partner() !== "kobalt"; i++) S.naechster();
      tick(40);
      d.zeichne();
      await new Promise((r) => setTimeout(r, 850));
    });
    await page.keyboard.press("x");
    await page.waitForFunction(() => window.__dbg.helden().jetzt === "kobalt");
    await page.evaluate(async (studio) => {
      const d = window.__dbg,
        r = d.renderer,
        p = d.player,
        cam = d.camera,
        v = d.heroVisual,
        S = d.wechsel();
      const shot = async (n) =>
        bildSpeichern(n, r.domElement.toDataURL("image/jpeg", 0.96));
      for (let j = 0; j < 24; j++) {
        d.schritt(1 / 60, 2);
        if (studio) continue;
        d.zeichne();
        if (!v.root.visible) throw Error("Held unsichtbar");
        console.log(
          "RESULT",
          j,
          v.root.visible,
          cam.position.distanceTo(v.root.position),
        );
        await shot("x" + j);
      }
      d.schritt(1 / 60, 165);
      let loc = p.pos.clone();
      loc.z += 4;
      if (studio && window.CITY_KLAR) {
        const fn = window.CITY_KLAR.vorBild;
        window.CITY_KLAR.vorBild = (k, z, p) => fn(k, z, p, false);
      }
      for (let i = 1; i <= 8; i++) {
        let key = "civilian" + (i === 1 ? "" : i),
          c =
            d.civilians.find(
              (c) =>
                c.visual?.modell === key &&
                !c.imWagen &&
                c.pos.y >= 0 &&
                c.visual.root.visible,
            ) || d.civilians.find((c) => c.visual?.modell === key);
        let root = c.visual.root,
          rot = root.rotation.clone(),
          pos = root.position.clone();
        d.schritt(1 / 60, 3);
        root.position.copy(loc);
        root.rotation.set(0, 0, 0);
        root.visible = true;
        const eye = root.getObjectByName("Eyes");
        root.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(eye || root),
          ctr = bb.getCenter(new THREE.Vector3());
        const y = eye ? ctr.y : loc.y + 1.58;
        console.log("RESULT", key, y, loc.y);
        for (let j = 0; j < 8; j++) {
          let a = (j - 3.5) * 0.135,
            L = studio ? 0.54 : 0.43;
          d.aufnahme(
            loc.x + Math.sin(a) * L,
            y + 0.036,
            loc.z + Math.cos(a) * L,
            loc.x,
            y - 0.04,
            loc.z + 0.025,
          );
          await shot((studio ? "f" : "z") + i + "_" + j);
        }
        root.position.copy(pos);
        root.rotation.copy(rot);
      }
    }, process.argv.includes("--studio"));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
