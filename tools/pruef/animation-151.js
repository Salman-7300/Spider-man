'use strict';
// Die Eingaben aus dem Handyvideo im vollständigen Spiel nachstellen.
// Aufruf aus dem Repository mit node tools/pruef/animation-151.js
const { starte } = require('./basis');
const assert = require('node:assert/strict');

async function pruefen() {
  const { b, page } = await starte(880, 340, 4711, { touch: true, frierSofort: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    const ergebnis = await page.evaluate(() => {
      const d = window.__dbg, p = d.player, v = d.heroVisual;
      d.frier(true);
      document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();
      const check = (ok, text) => { if (!ok) throw Error(text); };
      check(d.istTouch && d.stufe === 0, 'Frischer Spielstand mit Touch erwartet');
      d.evAlleBeenden();
      d.mega.blockiere(true);
      for (const a of [d.cars, d.civilians, d.enemies]) a.length = 0;
      const haus = d.colliders.filter(c => c.h >= 40 && !c.klein && !c.keinKlettern &&
        c.x1 - c.x0 >= 12 && c.z1 - c.z0 >= 12).sort((a,b) => b.h - a.h)[0];
      const finger = new Map();
      function touch(id, art, x = 0, z = 0) {
        const el = document.getElementById(id), r = el.getBoundingClientRect();
        const punkt = new Touch({ target: el, identifier: id === 'tstick' ? 1 : 2,
          clientX: r.left + r.width * (1 + x) / 2, clientY: r.top + r.height * (1 - z) / 2 });
        if (art === 'end' || art === 'cancel') finger.delete(id);
        else finger.set(id, punkt);
        el.dispatchEvent(new TouchEvent('touch' + art, { bubbles: true, cancelable: true,
          touches: [...finger.values()], changedTouches: [punkt] }));
      }
      const pos = n => v.knochen[n].getWorldPosition(new THREE.Vector3());
      function anfang(x,z,y) {
        d.setzePos(x, y ?? d.groundYAt(x,z,2), z);
        Object.assign(p,{ state: y == null ? 'ground' : 'air', onGround: y == null,
          facing: Math.PI / 2, swing: null, zip: null, wall: null, wallInfo: null,
          wandSchwung: 0, eckBogen: null, eckSperre: 0, eckT: 0, wandSperre: 0,
          kante: null, gleiten: false, rollT: 0, luftSalto: 0, hartLandung: 0, landT: 0 });
        d.kamStart(1.5 * Math.PI, 0.18);
      }
      const log = [];
      for (const hz of [30,60]) {
        const t = (n = 1) => d.schritt(1/hz,n);
        const info = { hz };
        anfang((haus.x0 + haus.x1)/2, haus.z0 - 0.48);
        p.facing = 0;
        d.kamStart(Math.PI, 0.15);
        touch('tstick','start',0,1);
        t(hz);
        const y0 = p.pos.y;
        for (let i=0; i<hz*2; i++) {
          t();
          check(p.state === 'climb' && p.wandlauf && p.vel.y > 8, 'Wandlauf abgebrochen bei ' + i);
        }
        info.wandlauf = (p.pos.y - y0)/2;
        touch('tstick','move',-1,-0.08);
        t(Math.round(0.3*hz));
        const start = p.pos.clone(), spuren = [], spreizung = [];
        for (let i=0;i<hz*2;i++) {
          const vorher = p.pos.clone();
          t();
          check(!p.wandlauf && p.state === 'climb', 'Ungewollter seitlicher Sprint');
          spuren.push((p.pos.x - vorher.x) * hz);
          spreizung.push(pos('leftfoot').distanceTo(pos('rightfoot')));
        }
        info.seitlich = [Math.min(...spuren),Math.max(...spuren)];
        info.drift = Math.abs(p.pos.y - start.y);
        info.fussabstand = Math.max(...spreizung);
        check(info.seitlich[0] > 2.3 && info.seitlich[1] < 2.9 && info.drift < 0.02,
          'Stocken, Temposprung oder Höhenverlust ' + JSON.stringify(info));
        check(info.fussabstand < 1.05, 'Beine beim Queren zu weit auseinander');
        check(pos('head').x-pos('hips').x>.42,'Kopf beim Queren nach links');
        const vorher = p.pos.x;
        touch('tstick','move',1,0.06);
        t(hz);
        check(p.pos.x < vorher - 2 && !p.wandlauf, 'Richtungswechsel nach rechts');
        check(pos('hips').x-pos('head').x>.42,'Kopf beim Queren nach rechts');
        touch('tSprint','start');
        t(Math.round(hz * 0.4));
        check(p.wandlauf && p.vel.x < -8, 'Bewusster Wandlauf nach rechts');
        touch('tSprint','end');
        touch('tstick','move',1,0);
        const seite = p.wallInfo.nz;
        let ecken = 0, alt = seite;
        for (let i=0;i<hz*3;i++) {
          t();
          check(p.state === 'climb','Wand an der Ecke verloren');
          // An der Ecke liegen Hände und Füße an verschiedenen Seiten.
          // Den Abstand zum Gebäude statt zur verlängerten Wand messen.
          for(const name of ['lefthand','righthand','leftfoot','rightfoot']){
            const ort=pos(name);
            const dx=Math.max(0,haus.x0-ort.x,ort.x-haus.x1);
            const dz=Math.max(0,haus.z0-ort.z,ort.z-haus.z1);
            const tiefe=Math.hypot(dx,dz);
            const aufFuss=p.wandlauf || v.wandWechsel?.von;
            const minimum=name.endsWith('hand') ? .048 : (aufFuss ? .085 : .14);
            check(tiefe>minimum,
              name+' zu dicht am Gebäude bei '+hz+' Hz, Schritt '+i+', Abstand '+tiefe);
          }
          if (p.wallInfo.nz !== alt) { ecken++; alt = p.wallInfo.nz; }
        }
        check(ecken === 1 && p.wallInfo.nx !== 0,'Ecke ' + ecken + ' mal gewechselt');
        touch('tstick','end');
        t(hz);
        check(!p.wandlauf && p.vel.length() < 0.01,'Beim Loslassen nicht angehalten');

        anfang(0,0);
        t(hz/2);
        check(p.onGround && p.vel.length() < 0.1,'Kein Standstart');
        touch('tSchwung','start');
        t();
        check(p.swing && p.state === 'swing' && !p.onGround,'Kein Netz aus dem Stand');
        const a = p.swing.anchor;
        check(d.colliders.some(c => !c.klein && a.x >= c.x0-0.01 && a.x <= c.x1+0.01 &&
          a.z >= c.z0-0.01 && a.z <= c.z1+0.01 && Math.abs(a.y - c.h + 0.35) < 0.01),
          'Anker sitzt nicht an einem Gebäude');
        touch('tstick','start',0,1);
        for (let i=1;i<hz;i++) {
          t();
          check(p.state === 'swing' && !p.onGround, 'Bodenberührung beim ersten Bogen');
        }
        info.schwung = p.pos.y - d.groundYAt(p.pos.x,p.pos.z,p.pos.y);
        check(info.schwung > 2, 'Erster Bogen zu tief');
        touch('tSchwung','cancel');
        touch('tstick','end');
        t();
        check(!d.swingHeld && !p.swing && p.state !== 'swing','Netz nach Loslassen noch aktiv');

        anfang(0,0,50);
        p.vel.set(15,-3,0);
        touch('tGleiten','start');
        t(hz);
        let knick = 0;
        for (let i=0; i<hz/2; i++) {
          t();
          check(p.gleiten, 'Gleitflug abgebrochen');
          for (const s of ['left','right']) {
            const schulter = pos(s+'arm'), ellbogen = pos(s+'forearm'), hand = pos(s+'hand');
            const streckung = hand.distanceTo(schulter) /
              (ellbogen.distanceTo(schulter) + hand.distanceTo(ellbogen));
            check(streckung > 0.94 && streckung < 0.999, 'Armreichweite ' + streckung);
            knick = Math.max(knick,Math.abs(ellbogen.y - (schulter.y + hand.y)/2));
          }
        }
        check(knick < 0.05, 'Ellbogen hängt im Gleitflug ' + knick);
        info.ellbogen = knick;
        touch('tGleiten','end');
        t();
        log.push(info);
      }
      // Modell mit Fensterrahmen. Die Projektion auf die Schräge kam
      // bei 9,13 m knapp vor die Wand und wurde als Öffnung behandelt.
      const glas = d.colliders.find(c => c.id === 1704);
      check(glas?.fassade, 'Testfassade im festen Stadtplan fehlt');
      const z = (glas.z0 + glas.z1) / 2;
      check(d.hautFlaecheAn(glas,-1,0,9.5,z).r >= 0,'Vorsprung als Loch erkannt');
      check(d.hautFlaecheAn(glas,-1,0,7,z).r < 0,'Öffnung unter dem Vorsprung überdeckt');
      anfang(glas.x0-18,z);
      d.setzeKamPitch(0.42);
      d.schritt(1/60,10);
      d.taste('KeyW',true);
      d.webZip();
      let griff = false, oben = false;
      for (let i=0;i<360;i++) {
        d.schritt(1/60);
        if (p.state === 'climb' && p.wallInfo.col === glas) griff = true;
        if (griff && p.state === 'ground' && Math.abs(p.pos.y - glas.h) < 0.1) { oben = true; break; }
      }
      d.taste('KeyW',false);
      check(griff && oben,'Beim Aufstieg an der Glasfassade hängen geblieben, Höhe ' + p.pos.y);
      return log;
    });
    assert.deepEqual(errors,[]);
    console.table(ergebnis);
  } finally { await b.close(); }
}
pruefen().catch(e => { console.error(e); process.exitCode = 1; });
