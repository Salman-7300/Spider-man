'use strict';
// Feste Zeitschritte mit den echten Spielfiguren. Aufruf im Projektstamm:
// node tools/pruef/animation-14.js
const { starte } = require('./basis');
const assert = require('node:assert/strict');

async function pruefe(page) {
  return page.evaluate(() => {
    const d = window.__dbg, p = d.player, v = d.heroVisual, kn = v.knochen;
    d.frier(true);
    d.evAlleBeenden();
    d.mega.blockiere(true);
    for (const a of [d.cars, d.enemies, d.civilians]) a.length = 0;
    const schritt = (n = 1) => d.schritt(1 / 60, n);
    const tasten = (...codes) => {
      for (const code of ['KeyW', 'KeyS', 'KeyX', 'AltLeft', 'ShiftLeft', 'Space']) {
        d.taste(code, codes.includes(code));
      }
    };
    const position = (x = -170, z = -25) => {
      tasten();
      d.enemies.length = 0;
      d.setzePos(x, d.groundYAt(x, z, 2), z);
      Object.assign(p, { state: 'ground', onGround: true, swing: null, zip: null, wallInfo: null,
        attack: null, attackCd: 0, attackBuffer: null, hitT: 0, ziel: null, comboTimer: 0,
        combo: 0, stufe: 0, anlaufT: 0, rollT: 0, jumps: 0, swingLock: false,
        landT: 0, hartLandung: 0, hockeT: 0, perchMix: 0, facing: Math.PI / 2 });
      d.kamStart(Math.PI * 1.5, 0.18);
      schritt(35);
    };
    const treffer = [];
    for (const art of ['punch', 'kick']) {
      for (const distanz of [1.35, 2.4, 2.59, 2.61, 3, 3.8]) {
        position(-105);
        const g = d.spawnGang(-105 + distanz, -25, 1, 'event').enemies[0];
        g.typ = d.mega.ganoven().find(o => o.art === 'schlaeger') || g.typ;
        Object.assign(g, { state: 'chase', target: 'player', hp: 400, hpMax: 400, anfuehrer: false,
          blockT: 0, blockCd: 99, paradeCd: 99, ausweichCd: 99, attackCd: 4 });
        g.pos.set(-105 + distanz, p.pos.y, -25);
        g.vel.set(0, 0, 0);
        d.tryAttack(art);
        schritt();
        const boden = p.onGround && p.ziel === g && p.attack?.type === art;
        schritt(42);
        treffer.push({ art, distanz, boden, schaden: 400 - g.hp });
      }
    }
    const schritte = [];
    const links = new THREE.Vector3(), rechts = new THREE.Vector3();
    for (const codes of [['AltLeft'], [], ['ShiftLeft'], ['KeyX'], ['KeyX', 'AltLeft']]) {
      position();
      tasten('KeyW', ...codes);
      schritt(110);
      const start = p.schrittNr;
      let vorher = null, wechsel = 0, doppelt = 0, letzteSeite = null;
      for (let i = 0; i < 240; i++) {
        const n = p.schrittNr;
        schritt();
        kn.leftfoot.getWorldPosition(links);
        kn.rightfoot.getWorldPosition(rechts);
        const seite = links.y < rechts.y ? 'L' : 'R';
        if (vorher && vorher !== seite) wechsel++;
        vorher = seite;
        if (n !== p.schrittNr) {
          if (p.standFuss === letzteSeite || p.standFuss !== seite) doppelt++;
          letzteSeite = p.standFuss;
        }
      }
      schritte.push({ gang: p.gang, wechsel, toene: p.schrittNr - start, doppelt });
    }
    position(-120);
    tasten('KeyW');
    schritt(48);
    d.webShot();
    let abstand = 0, proben = 0;
    for (let i = 0; i < 8; i++) {
      schritt();
      const f = d.schussFaeden.find(s => s.hand === p.schussHand);
      if (!f) continue;
      proben++;
      abstand = Math.max(abstand, f.start.distanceTo(v.handPos(f.hand, links)));
    }
    schritt(18);
    const geloest = d.schussFaeden.length === 0;
    position(0, 0);
    const kat = an => document.dispatchEvent(new KeyboardEvent(an ? 'keydown' : 'keyup',
      { code: 'KeyV', key: 'v', bubbles: true }));
    kat(true);
    tasten('KeyS');
    schritt(156);
    const ladung = d.katStand().ladung, neigung = v.root.rotation.x;
    tasten();
    kat(false);
    const sprung = Math.abs(v.root.rotation.x - neigung), zaehler = p.schrittNr;
    schritt(6);
    const flug = !p.onGround && p.vel.y > 0 && p.schrittNr === zaehler;
    const wahl = document.getElementById('setEffekte');
    wahl.value = 'aus';
    wahl.dispatchEvent(new Event('change'));
    schritt();
    const aus = document.getElementById('fahrtwind')?.style.display === 'none' &&
      JSON.parse(localStorage.getItem('webhero_einst')).effekte === 'aus';
    return { treffer, schritte, proben, abstand, geloest, ladung, neigung, sprung, flug, aus };
  });
}
(async () => {
  const { b, page } = await starte(640, 380, 4711, { frierSofort: true });
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  try {
    const r = await pruefe(page);
    console.log(JSON.stringify(r, null, 2));
    assert.deepEqual(fehler, []);
    assert.equal(r.treffer.length, 12);
    for (const x of r.treffer) assert.ok(x.boden && x.schaden > 0, JSON.stringify(x));
    for (const g of r.schritte) {
      assert.ok(g.toene > 0 && !g.doppelt, JSON.stringify(g));
      if (['run', 'sprint'].includes(g.gang)) assert.ok(Math.abs(g.wechsel - g.toene) <= 1, JSON.stringify(g));
    }
    assert.ok(r.proben === 8 && r.abstand < 0.005 && r.geloest, 'Faden am schießenden Handgelenk');
    assert.ok(r.ladung > 4.5 && r.neigung < -0.15 && r.sprung < 0.03 && r.flug, 'Katapult');
    assert.ok(r.aus, 'Tempoeffekte abschaltbar');
    console.log('City Swing 1.4 – alle Kontaktprüfungen bestanden.');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
