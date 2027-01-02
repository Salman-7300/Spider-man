const fs = require("fs"),
  path = require("path");
const out = path.resolve(process.argv[2]);
fs.mkdirSync(out, { recursive: true });
const { starte } = require(process.cwd() + "/tools/pruef/basis");
(async () => {
  const { page, b } = await starte(540, 420, 4711, {
    frierSofort: true,
    sichtAktiv: true, vergleich225:process.argv[3]==="-"?undefined:process.argv[3],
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
    await page.evaluate(async detail => {
      const d = window.__dbg,
        H = d.helden(),
        v = d.heroVisual,
        p = d.player,
        cam = d.camera,
        r = d.renderer,
        T = THREE;
      d.frier(true);
      d.setzeGrafik("niedrig");d.setSchatten(false);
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
      for (let id of ["kobalt", "orkan", "sehne", "basalt","basaltberg","bollwerk"]) {
        if(detail&&!['basalt','basaltberg'].includes(id))continue;
        if(id==='basaltberg'){
          const R=d.kraft().basalt.riese;
          await R.bereite();R.heiz(1);R.zuletzt=1e8;R.ruf();
          await new Promise(resolve=>setTimeout(resolve,30));
          for(let n=0;n<490&&!R.an;n++)tick(1);
          if(!R.an)throw Error('Bergform nicht aktiv');
          console.log('RESULT Bergform aktiv');
        }
        else if(id==='bollwerk')await H.waehle('kobalt',id);
        else if(!(await H.waehle(id)))throw Error(id);
        console.log('RESULT HELD',id,H.getragen);
        if (v.form193) await v.form193;
        p.facing = 0;
        tick(30);
        if(detail&&id==="basalt")continue;
        for(let j=0;j<5;j++){
          tick(3);
          let angle=(j-2)*.24,l=(1.33+.21*Math.cos(angle*5))*(id==="basaltberg"?1.17:1);
          await nah(id+j,p.pos,Math.sin(angle)*l,1.31,Math.cos(angle)*l,id==='basaltberg'?1.56:1.34);
        }
        if(id==='basaltberg')d.kraft().basalt.riese.weg(true);
      }
      await H.waehle('haupt');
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
          if(detail&&prefix!=="z")continue;
          let e;
          if (prefix === "z") {
            e={visual:d.figur225(key,1004+i*17)};
            d.szene.add(e.visual.root);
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
          if(prefix==="z")for(const q of d.civilians)if(q!==e&&q.visual?.root)q.visual.root.visible=false;
          if(prefix==='z')for(let t=0;t<45;t++)e.visual.play('idle',{t:t/60,speed:0},1/60);
          else e.visual.play?.('idle',{t:.12,speed:0},.016);
          tick(10);
          console.log(
            "RESULT",
            key,
            e.visual.modell,
            e.koerper,
            e.visual.eigenerKoerper,
          );
          for (let j = 0; j < 3; j++) {
            tick(3);
            for (const c of d.cars) {
              if (c.mesh) c.mesh.visible = false;
            }
            v.root.visible = false;
            if(prefix==='z')for(const q of d.civilians)if(q.visual?.root)q.visual.root.visible=false;
            root.visible = true;
            const rot = root.rotation.clone(),
              pos = root.position.clone();
            root.position.copy(loc);if(prefix==='z')root.position.y+=13;
            root.rotation.set(0, 0, 0);
            let a = (j - 1) * 0.36,
              scale = prefix === "b" ? root.scale.y : 1;
            if(prefix==='z'){
              const eye=e.visual.knochen.head.getWorldPosition(new THREE.Vector3());
              eye.y+=.035;
              await nah(prefix+i+"_"+j,eye,Math.sin(a)*.56,0.03,Math.cos(a)*.56,0);
            }else await nah(
              prefix + i + "_" + j,
              loc,
              Math.sin(a) * (prefix==="z"?1.5:1.74) * scale,
              1.43 * scale,
              Math.cos(a) * (prefix==="z"?1.5:1.74) * scale,
              (prefix==="z"?1.29:1.23) * scale,
            );
            root.position.copy(pos);
            root.rotation.copy(rot);
          }
          if(prefix==='z')d.szene.remove(root);
          if (prefix !== "z") {
            e.dead = true;
            e.deadT = 0.01;
            root.visible = false;
            tick(8);
          }
        }
      }
    },process.argv[4]);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
