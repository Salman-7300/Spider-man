'use strict';
// Über den Menüknopf starten und die echte Physik bis zum Gleitflug prüfen.
// Die Uferroute und der Pylon sind Teil der festgelegten Stadt mit Seed 4711.
const { starte } = require('./basis');
const assert = require('node:assert/strict');

(async () => {
  const { b, page } = await starte(480, 270, 4711, { frierSofort: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    const report = await page.evaluate(() => {
      const d = window.__dbg, p = d.player;
      d.frier(true);
      d.setSchatten(false);
      const button = document.getElementById('eastBank');
      if (!button || button.hidden) throw Error('Dachstart fehlt');
      button.click();
      document.querySelector('#thilfeZu')?.click();
      d.setzeRegen(0);
      d.evAlleBeenden();
      d.mega.blockiere(true);
      d.enemies.length = 0;
      d.schritt(1/60, 6);
      const start = p.pos.clone(), yaw = p.facing, view = d.kamWinkel(), runs = [];
      const cars = [];
      d.szene.traverse(k => {
        if (k.name.startsWith('Fernverkehr ')) {
          cars.push([k.name,k.count,k.instanceColor?.count,k.instanceMatrix.count]);
        }
      });
      const reset = () => {
        d.mausRechts(false);
        for (const k of ['ShiftLeft','KeyW','Space']) d.taste(k, false);
        d.setzePos(start.x, start.y, start.z);
        p.vel.set(0,0,0);
        d.kamStart(view.gier, view.neig);
        Object.assign(p, { state:'ground', onGround:true, facing:yaw, attack:null, swing:null,
          wallInfo:null, zip:null, wall:null, kante:null, wandlauf:false, wandSchwung:0,
          wandSperre:0, jumps:0, landT:0, gleiten:false, swingLock:false, fangPause:0,
          warSchwung:0, luftSalto:0, rollT:0, hartLandung:0 });
        d.schritt(1/60,13);
      };
      for (const hz of [30,60,120]) for (const forward of [false,true]) {
        reset();
        d.mausRechts(true);
        d.taste('KeyW', forward);
        let anchor, low = start.y;
        for (let i=1; i<=hz*1.5; i++) {
          d.schritt(1/hz,1);
          if (i===3) anchor = p.swing?.anchor?.toArray();
          low = Math.min(low, p.pos.y);
        }
        const swinging = p.state === 'swing';
        d.mausRechts(false);
        d.taste('ShiftLeft', true);
        d.schritt(1/hz, Math.round(hz*.45));
        runs.push({hz, forward, anchor, low, swinging, glide:p.gleiten,
          height:p.pos.y, distance:start.x-p.pos.x});
      }
      d.zeichne();
      return {start:start.toArray(), cars, runs};
    });
    console.log(JSON.stringify(report));
    assert.ok(report.start[0] > 330 && report.start[1] > 10, 'Dach am Ostufer');
    assert.equal(report.cars.length, 2);
    for (const [name, count, colors, limit] of report.cars) {
      assert.equal(colors, limit, name+' Farbpuffer ist so groß wie der Instanzpuffer');
      assert.ok(count <= limit);
    }
    assert.ok(report.cars.some(c => c[1] > 0), 'Verkehr aus der Ferne sichtbar');
    for (const r of report.runs) {
      const tag = r.hz+' Hz, W '+r.forward;
      assert.ok(r.anchor && Math.hypot(r.anchor[0]-286.5,r.anchor[1]-43.65,r.anchor[2]+13)<1, 'Pylon '+tag);
      assert.ok(r.swinging && r.low > 3, 'Schwung über dem Wasser '+tag);
      assert.ok(r.glide && r.height > 2 && r.distance > 35, 'Übergang in den Gleitflug '+tag);
    }
    assert.deepEqual(errors, []);
    console.log('City Swing 1.7 – East Bank, Pylon, Gleiten und Fernverkehr bestanden.');
  } finally { await b.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
