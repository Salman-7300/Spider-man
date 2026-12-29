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

      for (const e of d.enemies) {
        e.dead = true;
        e.deadT = 0.01;
      }
      tick(10);
      let loc = p.pos.clone();
      loc.z += 4;
      for (const c of d.cars) {
        if (c.mesh) c.mesh.visible = false;
      }
      // Gleiche Kamera auf beiden Ständen. In der Modellansicht keinen Ausschnitt für den Spieler ausstanzen.
      const klar = window.CITY_KLAR;
      if (klar) {
        const vor = klar.vorBild;
        klar.vorBild = (k, z, p) => vor(k, z, p, false);
      }
      v.root.visible = false;
      for (let [prefix, keys] of [
        [
          "g",
          [
            "schlaeger",
            "waechter",
            "werfer",
            "flink",
            "brecher",
            "duellant",
            "stuermer",
          ],
        ],
        ["b", ["SCHATTEN", "ENFORCER", "ABRISS", "REFLEX"]],
        [
          "z",
          [
            "civilian",
            "civilian2",
            "civilian3",
            "civilian4",
            "civilian5",
            "civilian6",
            "civilian7",
            "civilian8",
          ],
        ],
      ]) {
        for (let [i, key] of keys.entries()) {
          let e;
          if (prefix === "z") {
            e = d.civilians.find(
              (c) =>
                c.visual?.modell === key &&
                !c.imWagen &&
                c.pos.y >= 0 &&
                c.visual.root.visible,
            );
            if (!e) e = d.civilians.find((c) => c.visual?.modell === key);
            if (!e) {
              console.log("RESULT fehlt", key, d.civilians[0].visual.modell);
              continue;
            }
          } else {
            e = d.spawnGang(loc.x, loc.z, 1, "story", [
              prefix === "g" ? key : "flink",
            ]).enemies[0];
            e.pos.copy(loc);
            if (prefix === "b") {
              e = d.spawnBoss(key);
              for (let n = 0; n < 150 && e.koerper !== key; n++)
                await new Promise((r) => setTimeout(r, 20));
            }
          }
          const root = e.visual.root;
          e.visual.play?.(prefix === "z" ? "walk" : "idle", 0.12);
          tick(10);
          console.log(
            "RESULT",
            key,
            e.visual.modell,
            e.koerper,
            e.visual.eigenerKoerper,
          );
          for (let j = 0; j < 8; j++) {
            tick(3);
            for (const c of d.cars) {
              if (c.mesh) c.mesh.visible = false;
            }
            v.root.visible = false;
            root.visible = true;
            const rot = root.rotation.clone(),
              pos = root.position.clone();
            root.position.copy(loc);
            root.rotation.set(0, 0, 0);
            let a = (j - 3.5) * 0.119,
              scale = prefix === "b" ? root.scale.y : 1;
            await nah(
              prefix + i + "_" + j,
              loc,
              Math.sin(a) * 1.45 * scale,
              1.43 * scale,
              Math.cos(a) * 1.45 * scale,
              1.31 * scale,
            );
            root.position.copy(pos);
            root.rotation.copy(rot);
          }
          if (prefix !== "z") {
            e.dead = true;
            e.deadT = 0.01;
            root.visible = false;
            tick(8);
          }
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
