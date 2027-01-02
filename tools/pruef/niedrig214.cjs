const fs = require("fs"),
  { starte } = require(process.cwd() + "/tools/pruef/basis"),
  out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
(async () => {
  const { page, b } = await starte(576, 324, 4711, {
    frierSofort: true,
    sichtAktiv: true,
  });
  try {
    const fehler = [];
    page.on("pageerror", (e) => fehler.push(e.message));
    page.on("console", (m) => {
      if (/ERROR|shader error|^TEST/i.test(m.text()))
        console.log(m.text().slice(-300));
    });
    await page.exposeFunction("saveShot", (n, s) =>
      fs.writeFileSync(
        out + "/" + n + ".jpg",
        Buffer.from(s.split(",")[1], "base64"),
      ),
    );
    await page.evaluate(async (menu) => {
      const d = __dbg,
        H = d.helden(),
        p = d.player;
      d.frier(true);
      if (menu) {
        d.setzeGrafik("hoch");
        d.zeichne();
        d.wechsleGrafik("niedrig");
        for (let i = 0; i < 800 && d.schattenAn(); i++)
          await new Promise((r) => setTimeout(r, 50));
        if (d.schattenAn()) throw Error("Grafikwechsel");
      } else d.setzeGrafik("niedrig");
      d.setzeRegen(0);
      d.evAlleBeenden();
      d.mega.blockiere(true);
      d.setzeMissionCd(1e8);
      H.offen = H.fertig = () => true;
      d.setzePos(25, d.groundYAt(25, 22.3, 2), 22.3);
      d.kamStart(Math.PI, 0.12);
      window.__setzeZeit(0.59);
      for (const e of d.enemies) {
        e.liegt = true;
        e.dead = true;
        e.deadT = 0.01;
      }
      d.schritt(1 / 60, 45);
      const S = d.wechsel();
      for (let j = 0; j < 5 && S.partner() !== "orkan"; j++) S.naechster();
      d.schritt(1 / 60, 50);
      d.zeichne();
      window.shot = async (n) =>
        saveShot(n, d.renderer.domElement.toDataURL("image/jpeg", 0.95));
      await new Promise((r) => setTimeout(r, 1100));
      d.schritt(1 / 60, 32);
      d.zeichne();
      await shot("x0");
    }, process.argv.includes("--menu"));
    await page.keyboard.press("x");
    await page.waitForFunction(() => __dbg.helden().jetzt === "orkan");
    await page.evaluate(async () => {
      const d = __dbg,
        p = d.player,
        cam = d.camera;
      for (let i = 1; i <= 30; i++) {
        d.schritt(1 / 60, 2);
        d.zeichne();
        await shot("x" + i);
      }
      d.schritt(1 / 60, 90);
      const g = d.szene.getObjectByName("Kraft_Orkan"),
        sp = g?.children.find((x) => x.isGroup && x.children.length === 17);
      console.log(
        "TEST",
        g?.visible,
        g?.children.map((x) => x.children.length).join(","),
        sp?.visible,
      );
      const e = d.spawnGang(25, 25.9, 1, "event").enemies[0];
      Object.assign(e, { attackCd: 99, hp: 500 });
      d.schritt(1 / 60, 5);
      if (window.__HELI?.da && (!window.__HELI.fertig || !window.__HELI.platz))
        throw Error("Landeplatz fehlt nach dem Wechsel");
      console.log("TEST Heli",!!window.__HELI?.platz);
      const a = p.pos.clone();
      for (let i = 0; i < 96; i++) {
        const w = ((i<48 ? i : 48-i) * Math.PI) / 24;
        const radius = i<48 ? 4 : 7 + 3 * Math.sin(w*2);
        d.schritt(1 / 60, 2);
        d.aufnahme(
          a.x + radius * Math.sin(w),
          a.y + (i<48 ? 1.65 : 3.2 + 2.4 * Math.cos(w)),
          a.z - radius * Math.cos(w),
          a.x,
          a.y + 1.02,
          a.z,
        );
        console.log(
          "TEST",
          i,
          d.heroVisual.root.visible,
          sp?.visible,
          e.visual.root.visible,
          d.renderer.info.render.calls,
        );
        if (
          !d.heroVisual.root.visible ||
          !sp?.visible || !g.visible || !sp.children.every(m=>m.visible) ||
          !e.visual.root.visible ||
          d.schattenAn()
        )
          throw Error("Sichtbarkeit oder Grafikstufe " + i);
        await shot("a" + i);
      }
    });
    if (fehler.length) throw Error(fehler.join(" / "));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
