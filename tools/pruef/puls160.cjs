/* Mit node tools/pruef/puls160.cjs aus dem Projektordner starten.
 * Benutzt wie die anderen Spielproben einen eigenen Browser ohne Spielstand.
 * Nur Vorbereitung & Zeitsteuerung laufen über __dbg. C und F gehen durch
 * den normalen Tastenhandler, damit Doppelbelegungen den Test rot machen.
 */
'use strict';
const { starte } = require('./basis.js');
const assert = require('node:assert/strict');

async function probe(page) {
  const fehler = [];
  page.on('pageerror', err => fehler.push(err.message));
  const result = await page.evaluate(async () => {
    const d = window.__dbg, p = d.player, rad = d.leih(), u = d.uebung(), H = d.helden();
    const t = n => d.schritt(1 / 60, n);
    function tap(code) {
      for (const type of ['keydown', 'keyup']) {
        document.dispatchEvent(new KeyboardEvent(type, {code, bubbles:true}));
      }
    }
    function stelle(x, y, z) {
      d.setzePos(x, y, z);
      p.vel.set(0, 0, 0);
      p.state = 'ground'; p.onGround = true; p.facing = Math.PI / 2;
      p.combo = p.stufe = p.comboTimer = p.attackCd = 0;
      p.attack = p.attackBuffer = p.platform = p.swing = p.zip = null;
      d.kamStart(-Math.PI / 2, .12);
      t(8);
    }
    d.frier(true);
    d.evAlleBeenden(); d.mega?.blockiere?.(true);
    d.setzeMissionCd(1e8); d.setzeTempo('maxEnemies',0);
    stelle(25, 0, 25); t(45);
    const wege = {};
    for (const art of ['rad','roller']) {
      const r = rad.leih().filter(q => q.art === art && q.da)
        .sort((a,b) => a.ort.distanceTo(p.pos) - b.ort.distanceTo(p.pos))[0];
      if (!r) throw Error('Keine Station für ' + art);
      const {x,y,z} = r.ort;
      stelle(x,y,z); tap('KeyC');
      if (rad.fahrt?.art !== art) throw Error('Aufsteigen ' + art);
      d.taste('KeyW',true); t(44); d.taste('KeyW',false);
      wege[art] = p.pos.distanceTo(r.ort);
      tap('KeyC'); t(8);
      if (rad.fahrt) throw Error('Absteigen ' + art);
    }
    const original = [H.offen,H.fertig];
    let serie;
    try {
      H.offen = H.fertig = () => true;
      if (!(await H.waehle('sehne'))) throw Error('Figur nicht geladen');
      stelle(-363,.25,-48);
      if (!u.start()) throw Error('Training startet nicht');
      u.waehle(0); t(15);
      serie = [];
      for (let j=0; j<4; j++) {
        if (j === 3) tap('KeyF'); else d.tryAttack('punch');
        t(26); serie.push([u.i,u.sauber]);
      }
    } finally {
      if (u.an) u.ende(true);
      [H.offen,H.fertig] = original;
    }
    return {wege,serie};
  });
  assert.deepEqual(fehler,[]);
  for (const [art,m] of Object.entries(result.wege)) assert.ok(m>.35,art+' bewegt sich nicht');
  assert.deepEqual(result.serie,[[1,0],[2,0],[3,0],[4,1]]);
  return result;
}
module.exports = probe;
if (require.main === module) (async () => {
  const {b,page} = await starte(944,536,4711,{frierSofort:true});
  try { console.log(await probe(page)); } finally { await b.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});

