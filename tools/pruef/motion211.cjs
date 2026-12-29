const fs = require("fs"),
  { starte } = require(process.cwd() + "/tools/pruef/basis");
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
(async () => {
  const { page, b } = await starte(640, 360, 4711, {
    frierSofort: true,
    sichtAktiv: true,
  });
  try {
    page.on("pageerror", (e) => console.log("ERROR", e.message));
    page.on("console", (m) => {
      if (/shader error|VALIDATE_STATUS|GL_INVALID/i.test(m.text()))
        console.log("ERROR", m.text().slice(-300));
    });
    await page.exposeFunction("saveShot", (n, s) => {
      fs.writeFileSync(
        out + "/" + n + ".jpg",
        Buffer.from(s.split(",")[1], "base64"),
      );
      if (n.endsWith("0")) console.log(n);
    });
    await page.evaluate(async () => {
      const d = window.__dbg,
        p = d.player,
        v = d.heroVisual,
        V = THREE.Vector3;
      d.frier(true);
      d.setSchatten(false);
      d.setzeRegen(0);
      d.evAlleBeenden();
      d.mega.blockiere(true);
      d.setzeMissionCd(1e8);
      const tick = (n = 1) => d.schritt(1 / 60, n),
        shot = (n) =>
          saveShot(n, d.renderer.domElement.toDataURL("image/jpeg", 0.95));
      for (const e of d.enemies) {
        e.liegt = true;
        e.dead = true;
        e.deadT = 0.01;
      }
      tick(20);
      d.setzePos(25, d.groundYAt(25, 22.3, 2), 22.3);
      d.kamStart(Math.PI, 0.12);
      tick(30);
      window.__setzeZeit(0.59);
      const c =
        d.civilians.find(
          (c) =>
            c.visual?.mimik &&
            c.visual.modell === "civilian4" &&
            c.visual.root.visible &&
            !c.imWagen,
        ) ||
        d.civilians.find(
          (c) => c.visual?.mimik && c.visual.root.visible && !c.imWagen,
        );
      if (c) {
        const r = c.visual.root,
          pos = r.position.clone(),
          q = r.quaternion.clone();
        const o = p.pos.clone();
        o.z += 4;
        for (let j = 0; j < 20; j++) {
          tick(4);
          r.position.copy(o);
          r.rotation.set(0, 0, 0);
          r.visible = true;
          r.updateMatrixWorld(true);
          const y = new THREE.Box3()
            .setFromObject(r.getObjectByName("Eyes") || r)
            .getCenter(new V()).y;
          const a = (j - 10) * 0.024;
          d.aufnahme(
            o.x + Math.sin(a) * 0.5,
            y + 0.01,
            o.z + Math.cos(a) * 0.5,
            o.x,
            y - 0.04,
            o.z,
          );
          await shot("z" + j);
        }
        r.position.copy(pos);
        r.quaternion.copy(q);
      }
      for (const liste of [d.enemies, d.cars, d.civilians]) {
        for (const e of liste)
          if (e.visual?.root) e.visual.root.visible = false;
        liste.length = 0;
      }
      function paar(werte = {}) {
        for (const e of d.enemies) {
          e.liegt = true;
          e.dead = true;
          e.deadT = 0.01;
        }
        tick(20);
        d.setzePos(25, d.groundYAt(25, 22.3, 2), 22.3);
        d.kamStart(Math.PI, 0.12);
        p.vel.set(0, 0, 0);
        Object.assign(p, {
          state: "ground",
          onGround: true,
          facing: 0,
          attack: null,
          attackCd: 0,
          rollT: 0,
          dodgeT: 0,
          combo: 0,
          comboTimer: 0,
          stufe: 0,
          konterT: 0,
          konterZiel: null,
          attackBuffer: null,
          ziel: null,
          anlaufT: 0,
          hitT: 0,
          landT: 0,
          hartLandung: 0,
          aufprall: null,
          gleiten: false,
          dead: false,
        });
        tick(28);
        const g = d.spawnGang(25, 24.26, 1, "event").enemies[0];
        g.pos.set(25, d.groundYAt(25, 24.26, 2), 24.26);
        Object.assign(g, {
          typ: d.mega.ganoven().find((o) => o.art === "schlaeger"),
          hp: 600,
          hpMax: 600,
          state: "chase",
          target: "player",
          anfuehrer: false,
          elite: false,
          antwortBis: 1e9,
          blockT: 0,
          blockCd: 99,
          paradeCd: 99,
          ausweichCd: 99,
          attackCd: 99,
          ...werte,
        });
        return g;
      }
      const e = paar();
      tick(9);
      for (let j = 0; j < 42; j++) {
        if ([3, 15, 29].includes(j)) d.tryAttack("punch");
        tick(2);
        const m = p.pos.clone().lerp(e.pos, 0.45);
        d.aufnahme(m.x + 3.1, m.y + 1.23, m.z - 0.44, m.x, m.y + 1.08, m.z);
        await shot("k" + j);
      }
      e.dead = true;
      e.deadT = 0.01;
      tick(50);
      d.setzePos(25, d.groundYAt(25, 22.3, 2), 22.3);
      d.kamStart(Math.PI, 0.12);
      tick(12);
      for (let j = 0; j < 32; j++) {
        d.taste("KeyW", j < 23);
        d.taste("ShiftLeft", j >= 9 && j < 22);
        d.setzeKamYaw(Math.PI);
        tick(3);
        const m = p.pos;
        d.aufnahme(m.x + 2.7, m.y + 1.12, m.z + 1.75, m.x, m.y + 0.96, m.z);
        await shot("r" + j);
      }
      const i = d.intro();
      await i.laden();
      if (!i.start()) throw Error("Intro");
      for (let j = 0; j < 65; j++) {
        d.schritt(1 / 30, j === 0 ? 12 : j === 25 ? 95 : 2);
        d.zeichne();
        await shot("i" + j);
      }
    });
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
