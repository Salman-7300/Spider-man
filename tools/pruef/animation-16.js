'use strict';
// Regression der Spielszenen aus dem Video. In Chromium bei zwei Zeitschritten,
// mit den echten Hausmodellen, Kollisionen und dem animierten Skelett.
const { starte } = require('./basis');
const assert = require('node:assert/strict');

(async () => {
  const { b, page } = await starte(880, 480, 4711, { frierSofort: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    const values = await page.evaluate(() => {
      const d = window.__dbg, p = d.player, v = d.heroVisual;
      d.frier(true);
      document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();
      d.evAlleBeenden();
      d.mega.blockiere(true);
      d.setzeRegen(0);
      d.enemies.length = 0;
      const pos = n => v.knochen[n].getWorldPosition(new THREE.Vector3());
      const set = (...codes) => {
        for (const k of ['KeyW','KeyA','KeyD','ShiftLeft']) d.taste(k, codes.includes(k));
      };
      function start(x, z, y) {
        set();
        d.mausRechts(false);
        d.setzePos(x, y ?? d.groundYAt(x,z,2), z);
        Object.assign(p, { state:y == null ? 'ground' : 'air', onGround:y == null,
          facing:0, attack:null, swing:null, zip:null, wall:null, wallInfo:null,
          wandSchwung:0, wandlauf:false, eckBogen:null, eckSperre:0, wandSperre:0,
          kante:null, gleiten:false, rollT:0, luftSalto:0, hartLandung:0, landT:0,
          fangPause:0, swingLock:false, jumps:0 });
        p.vel.set(0,0,0);
        d.kamStart(Math.PI,.12);
      }
      const haus = d.colliders.filter(c => c.h >= 40 && !c.klein && !c.keinKlettern &&
        c.x1-c.x0 >= 12 && c.z1-c.z0 >= 12).sort((a,b) => b.h-a.h)[0];
      const result = [];
      for (const hz of [30,60]) {
        const t = (n=1) => d.schritt(1/hz,n);
        const info = { hz };
        start(25,-68,1.25);
        p.vel.set(0,-6,9);
        d.mausRechts(true);
        t();
        info.gefangen = !!p.swing?.tiefstart && p.state === 'swing' && p.vel.y > 0;
        info.minY = p.pos.y;
        for (let i=1; i<hz; i++) {
          t();
          info.minY = Math.min(info.minY,p.pos.y);
          if (!p.swing || p.onGround) throw Error('Zu früh am Boden bei ' + i);
        }
        info.hoehe = p.pos.y;
        d.mausRechts(false);
        t();
        start(25,-60,66);
        p.vel.set(0,-2,18);
        set('ShiftLeft');
        t(hz);
        set('ShiftLeft','KeyD');
        t(Math.round(hz/4));
        const wing = d.fluegelObj();
        const areas = [wing.L, wing.R].map(m => {
          if (!m.visible) return 0;
          const g = m.geometry, at = i => new THREE.Vector3()
            .fromBufferAttribute(g.attributes.position, g.index.getX(i));
          let area = 0;
          for (let i=0; i<g.index.count; i+=3)
            area += new THREE.Triangle(at(i),at(i+1),at(i+2)).getArea();
          return area;
        });
        info.flaechen = areas;
        set();
        t(hz/2);
        info.eingezogen = !wing.L.visible && !wing.R.visible;
        start((haus.x0+haus.x1)/2,haus.z0-.48);
        set('KeyW','ShiftLeft');
        for (let i=0; i<hz*9 && !p.kante; i++) t();
        if (!p.kante) throw Error('Kante nicht erreicht');
        const k = p.kante, normal = new THREE.Vector3(k.wand.nx,0,k.wand.nz);
        info.abstand = 10;
        info.haende = 0;
        info.kontakt = 0;
        info.flug = 0;
        for (let i=0; i<hz*2 && p.kante; i++) {
          t();
          if (k.t >= .12 && k.t <= .24) {
            info.abstand = Math.min(info.abstand,pos('hips').dot(normal)-k.griffEbene);
            for (const side of ['left','right']) {
              const hand = pos(side+'hand');
              info.haende = Math.max(info.haende,Math.abs(hand.y-k.hoch),
                Math.abs(hand.dot(normal)-k.griffEbene));
            }
            info.kontakt++;
          }
          const fuss = Math.min(pos('leftfoot').y,pos('rightfoot').y)-k.hoch;
          if (k.t > .78) info.flug = Math.max(info.flug, fuss);
        }
        info.dach = p.onGround && Math.abs(p.pos.y-k.hoch) < .02;
        result.push(info);
      }
      d.zeichne();
      return result;
    });
    console.log(JSON.stringify(values));
    for (const m of values) {
      assert.ok(m.gefangen && m.minY >= 1.25 && m.hoehe > 3, 'Netz fängt Tiefstart auf');
      assert.ok(m.flaechen.every(a => a > .10 && a < 1.3) && m.eingezogen, 'Flügel in der Kurve und beim Loslassen');
      assert.ok(m.kontakt >= 3 && m.abstand > .20 && m.haende < .18, 'Hüfte außen, Hände am Gesims');
      assert.ok(m.dach && m.flug < .155, 'Auf dem Dach mit Bodenkontakt angekommen');
    }
    assert.deepEqual(errors, []);
    console.log('City Swing 1.6 – Tiefstart, Netzflügel und Dachkante bestanden.');
  } finally { await b.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
