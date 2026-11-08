// Echte Spielbilder: Premium-Limousine nah (LOD0) und fern (LOD1), Tag und Nacht. Leinwand direkt gelesen.
const { starte } = require(process.cwd() + '/tools/pruef/basis.js');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2];
(async () => {
  const { b, page } = await starte(1280, 720, 4711, { autos: 60 });
  const info = [];
  for (const [name, zeit, abst, hoehe] of [['tag-nah', 0.45, 6.5, 1.6], ['tag-fern', 0.45, 45, 6], ['nacht-nah', 0.92, 6.5, 1.6], ['tag-seite', 0.45, 5, 1.1]]) {
    const r = await page.evaluate(({ zeit, abst, hoehe, name }) => {
      const d = __dbg; d.frier(true); d.setzeRegen(0); window.__setzeZeit(zeit);
      for (let i = 0; i < 90; i++) d.schritt(1 / 30);
      window.__setzeZeit(zeit); d.schritt(1 / 60, 1);
      const pool = d.premiumPool(); const s = pool.find((q) => q.auto && !q.fern) || pool.find((q) => q.auto);
      if (!s) return null;
      const c = s.auto.mesh, ry = c.rotation.y, p = c.position;
      const seit = name === 'tag-seite';
      const vx = seit ? Math.cos(ry) : Math.sin(ry) * 0.7 + Math.cos(ry) * 0.7, vz = seit ? -Math.sin(ry) : Math.cos(ry) * 0.7 - Math.sin(ry) * 0.7;
      d.aufnahme(p.x + vx * abst, p.y + hoehe, p.z + vz * abst, p.x, p.y + 0.7, p.z);
      const cv = [...document.querySelectorAll('canvas')].sort((a, e) => e.width * e.height - a.width * a.height)[0];
      return { bild: cv.toDataURL('image/jpeg', 0.9), fern: s.fern, g0: s.g0.visible, g1: s.g1 && s.g1.visible };
    }, { zeit, abst, hoehe, name });
    if (!r) { info.push({ name, fehlt: true }); continue; }
    fs.writeFileSync(path.join(OUT, 'sedan-' + name + '.jpg'), Buffer.from(r.bild.split(',')[1], 'base64'));
    info.push({ name, fern: r.fern, lod0: r.g0, lod1: r.g1 });
  }
  await b.close(); console.log(JSON.stringify(info));
})();
