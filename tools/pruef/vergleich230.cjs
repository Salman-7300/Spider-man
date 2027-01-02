const fs = require("fs"),
  { starte } = require(process.cwd() + "/tools/pruef/basis");
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
(async () => {
  const { page, b } = await starte(512, 320, 4711, {
    frierSofort: true,
    sichtAktiv: true,
  });
  try {
    page.on("pageerror", console.error);
    page.on("console", (m) => {
      if (/shader error|^TEST/i.test(m.text()))
        console.log(m.text().slice(-400));
    });
    await page.exposeFunction("foto230", (f, data) =>
      fs.writeFileSync(
        out + "/" + f + ".jpg",
        Buffer.from(data.split(",")[1], "base64"),
      ),
    );
    await page.evaluate(
      async (bench) => {
        const d = window.__dbg,
          p = d.player,
          H = d.helden(),
          r = d.renderer,
          gl = r.getContext(),
          pixel = new Uint8Array(4);
        d.frier(true);
        d.setzeGrafik("niedrig");
        d.setSchatten(false);
        d.evAlleBeenden();
        d.mega.blockiere(true);
        d.setzeMissionCd(1e8);
        d.setzeRegen(0);
        H.offen = H.fertig = () => true;
        const tick = (n) => d.schritt(1 / 60, n),
          set = () => {
            d.setzePos(25, d.groundYAt(25, 22.3, 2), 22.3);
            p.vel.set(0, 0, 0);
            d.kamStart(Math.PI, 0.12);
            p.facing = 0;
          };
        set();
        tick(38);
        window.__setzeZeit(0.59);
        const frame = async (id, i, x, y, z, a, h, c) => {
          d.aufnahme(x, y, z, a, h, c);
          if (bench !== true)
            await foto230(
              id + String(i).padStart(3, "0"),
              r.domElement.toDataURL("image/jpeg", 0.94),
            );
        };
        if (bench === "extra") {
          const walls = d.colliders.filter(
            (c) =>
              c &&
              !c.klein &&
              !c.parkAuto &&
              !c.innen &&
              c.h >= 22 &&
              Math.abs(c.x0) < 240 &&
              Math.abs(c.z0) < 240 &&
              c.z1 - c.z0 > 10,
          );
          const w = walls[0];
          d.setzePos(w.x0 - 70, 46, (w.z0 + w.z1) / 2);
          p.state = "air";
          p.onGround = false;
          p.vel.set(26, -2, 0);
          p.facing = Math.PI / 2;
          d.setzeKamYaw(1.5 * Math.PI);
          d.setzeKamPitch(0.05);
          let swings = 0;
          for (let i = 0; i < 48; i++) {
            if (i === 1 || i === 30) d.taste("Space", true);
            if (i === 21 || i === 45) d.taste("Space", false);
            tick(2);
            if (p.state === "swing") swings++;
            const q = p.pos;
            await frame(
              "netz",
              i,
              q.x - 1.6,
              q.y + 1.3,
              q.z + 2.9,
              q.x,
              q.y + 0.97,
              q.z,
            );
            if (i % 8 === 0) console.log("TEST", i, p.state, q.x, q.y, q.z);
          }
          console.log("TEST swing", swings);
          d.taste("Space", false);
          p.state = "ground";
          p.swing = null;
          p.onGround = true;
          set();
          d.setzeGrafik("mittel");
          d.setzeRegen(0.87);
          window.__setzeZeit(0.759);
          tick(10);
          for (let i = 0; i < 24; i++) {
            tick(3);
            await frame(
              "regen",
              i,
              23 + i * 0.15,
              0.78,
              24 + i * 0.22,
              25,
              2.1,
              50,
            );
          }
          if (
            d.schritt &&
            window.__dbg &&
            document.querySelector('option[value="spar"]')
          ) {
            for (const profile of [
              "spar",
              "niedrig",
              "auto",
              "hoch",
              "ultra",
              "mittel",
              "niedrig",
            ]) {
              d.setzeGrafik(profile);
              tick(2);
              d.aufnahme(26, 2, 24, 25, 1, 22);
              console.log(
                "TEST",
                profile,
                gl.drawingBufferWidth,
                gl.getError(),
                d.schattenAn(),
              );
            }
          }
          return;
        }
        if (bench) {
          for (let trial = 0; trial < 2; trial++) {
            let times = [],
              sim = [],
              calls = [],
              tris = [];
            for (let i = -6; i < 30; i++) {
              const a = performance.now();
              tick(1);
              const t = performance.now();
              d.aufnahme(
                25 + 3 * Math.sin(i * 0.05),
                2.1,
                22.3 + 3 * Math.cos(i * 0.05),
                25,
                1.1,
                22.3,
              );
              gl.readPixels(240, 130, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
              if (i >= 0) {
                times.push(performance.now() - a);
                sim.push(t - a);
                calls.push(r.info.render.calls);
                tris.push(r.info.render.triangles);
              }
            }
            const avg = (v) => v.reduce((a, b) => a + b) / v.length;
            console.log(
              "TEST",
              JSON.stringify({
                trial,
                fps: 1000 / avg(times),
                sim: avg(sim),
                med: times.sort((a, b) => a - b)[15],
                p95: times[28],
                calls: avg(calls),
                tris: avg(tris),
                error: gl.getError(),
                width: gl.drawingBufferWidth,
              }),
            );
          }
          return;
        }
        for (const e of d.enemies) {
          e.dead = true;
          e.deadT = 0.01;
        }
        tick(6);
        for (const id of ["kobalt", "basalt"]) {
          if (!(await H.waehle(id))) throw Error(id);
          set();
          tick(35);
          for (let i = 0; i < 32; i++) {
            if (i === 9) d.taste("KeyW", true);
            if (i === 25) d.taste("KeyW", false);
            tick(3);
            const q = p.pos,
              u = i / 31,
              l = 1.44 + 1.82 * Math.min(1, u * 2.7),
              ang = -0.68 + u * 1.78;
            await frame(
              id,
              i,
              q.x + Math.sin(ang) * l,
              q.y + 1.17,
              q.z + Math.cos(ang) * l,
              q.x,
              q.y + 1.28 - 0.37 * Math.min(1, u * 3),
              q.z,
            );
            if (i % 10 === 0) console.log("TEST", id, i, p.anim, q.x, q.z);
          }
        }
        await H.waehle("haupt");
        set();
        tick(25);
        const g = d.spawnGang(25, 24, 1, "event", ["schlaeger"]).enemies[0];
        g.pos.copy(p.pos);
        g.pos.z += 1.55;
        g.hp = g.hpMax = 500;
        g.blockCd = g.ausweichCd = g.paradeCd = 99;
        g.state = "chase";
        g.target = "player";
        tick(4);
        for (let i = 0; i < 52; i++) {
          if (i % 8 === 0) d.tryAttack(i === 16 || i === 40 ? "kick" : "punch");
          tick(3);
          const q = p.pos.clone().lerp(g.pos, 0.5);
          await frame(
            "kampf",
            i,
            q.x + 3.4,
            1.19,
            q.z - 1.6 + i * 0.047,
            q.x,
            1,
            q.z,
          );
          if (i % 8 === 0)
            console.log("TEST", i, p.anim, g.hp, p.pos.distanceTo(g.pos));
        }
        for (let i = 0; i < 48; i++) {
          window.__setzeZeit(0.68 + i * 0.0026);
          tick(3);
          let u = i / 47;
          await frame(
            "stadt",
            i,
            23 + u * 12,
            43 + u * 9,
            22 + u * 25,
            58,
            33,
            105,
          );
        }
        console.log("TEST fertig", gl.getError());
      },
      process.argv.includes("--extra")
        ? "extra"
        : process.argv.includes("--bench"),
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
