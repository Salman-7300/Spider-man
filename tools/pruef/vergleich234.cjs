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
    await page.evaluate(async (bench) => {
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
      if (bench !== "ufer") {
        if (!(await H.waehle("kobalt"))) throw Error("Kobalt");
        set();
        tick(36);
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
        for (const id of ["kobalt", "haupt"]) {
          if (id !== "kobalt" && !(await H.waehle(id))) throw Error(id);
          set();
          tick(35);
          for (let i = 0; i < 48; i++) {
            if (i === 15) d.taste("KeyW", true);
            if (i === 35) d.taste("KeyW", false);
            tick(3);
            const q = p.pos,
              u = i / 47,
              l = 1.17 + 1.54 * Math.min(1, u * 3.2),
              ang = -0.74 + u * 2.19;
            await frame(
              id,
              i,
              q.x + Math.sin(ang) * l,
              q.y + 1.37 - 0.39 * Math.min(1, u * 3),
              q.z + Math.cos(ang) * l,
              q.x,
              q.y + 1.43 - 0.47 * Math.min(1, u * 3),
              q.z,
            );
            if (i % 10 === 0) console.log("TEST", id, i, p.anim, q.x, q.z);
          }
        }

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
        for (let i = 0; i < 56; i++) {
          if (i % 8 === 0) d.tryAttack(i === 16 || i === 40 ? "kick" : "punch");
          tick(3);
          const q = p.pos.clone().lerp(g.pos, 0.5);
          await frame(
            "kampf",
            i,
            q.x + 2.83,
            1.19,
            q.z - 1.6 + i * 0.047,
            q.x,
            1,
            q.z,
          );
          if (i % 8 === 0)
            console.log("TEST", i, p.anim, g.hp, p.pos.distanceTo(g.pos));
        }
        for (const e of d.enemies) {
          e.dead = true;
          e.deadT = 0.01;
        }
        tick(35);
      }
      const hits={};
      const mc=window.CITY_MOCAP;
      if(mc){
        const sample=mc.sample;
        mc.sample=function(name,u,out){
          hits[name]=(hits[name]||0)+1;
          return sample.call(this,name,u,out);
        };
      }
      d.setzePos(188.5,d.groundYAt(188.5,35,2),35);
      d.kamStart(Math.PI,.12);
      p.facing=0;
      p.vel.set(0,0,0);
      tick(42);
      console.log("TEST Ufer",p.pos.x,p.pos.y,p.pos.z);
      if(!p.onGround) throw Error("Ufer");
      d.taste("AltLeft",true);
      d.taste("KeyW",true);
      tick(26);
      console.log("TEST Gang",p.gang,p.anim);
      d.taste("AltLeft",false);
      d.taste("KeyW", true);
      for (let i = 0; i < 42; i++) {
        if (i === 4) d.tippeSprung();
        if (i === 23) d.taste("KeyW", false);
        tick(3);
        const q = p.pos;
        if (i % 6 === 0) console.log("TEST sprung", i, p.anim, q.y);
        await frame(
          "sprung",
          i,
          q.x + 3.46,
          q.y + 1.12,
          q.z - 0.51,
          q.x,
          q.y + 0.87,
          q.z,
        );
      }
      console.log("TEST Aufnahmen",JSON.stringify(hits));
      console.log("TEST fertig", gl.getError());
    }, process.argv.includes("--ufer")?"ufer":process.argv.includes("--bench"));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
