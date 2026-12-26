'use strict';
// node tools/pruef/kampf-19.js  (echtes Spiel, WebGL, fester Stadt-Seed)
const {starte} = require('./basis');
const assert = require('node:assert/strict');

(async () => {
  const {page,b} = await starte(548,344,4711,{frierSofort:true});
  const fehler = [];
  page.on('pageerror',e=>fehler.push(e.message));
  try {
    const daten = await page.evaluate(()=>{
      const d = window.__dbg, p = d.player, v = d.heroVisual;
      d.frier(true);
      document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();
      d.evAlleBeenden();
      d.mega.blockiere(true);
      if (d.stufe < 3) d.addScore(60000);
      for (const l of [d.enemies,d.cars,d.civilians]) l.length = 0;
      const t = (n=1) => d.schritt(1/60,n);
      const warte = bedingung => {
        for(let i=0;i<130 && !bedingung();i++) t();
        if (!bedingung()) throw Error('Zeitüberschreitung '+bedingung);
      };
      const hud = document.getElementById('kampfHinweis');
      const hinweis = () => hud.hidden ? '' : hud.dataset.aktion;
      const neu = () => {
        for (const g of d.enemies) { g.dead = true; g.deadT = .01; g.liegt = true; }
        t(20);
        d.setzePos(25,d.groundYAt(25,22.3,2),22.3);
        d.kamStart(Math.PI,.12);
        p.vel.set(0,0,0);
        Object.assign(p,{state:'ground',dead:false,onGround:true,facing:0,attack:null,
          attackCd:0,rollT:0,dodgeT:0,combo:0,comboTimer:0,stufe:0,konterT:0,konterZiel:null,
          attackBuffer:null,ziel:null,anlaufT:0,hitT:0,landT:0,hartLandung:0});
      };
      const gegner = (x,z,werte) => {
        const g = d.spawnGang(x,z,1,'event').enemies[0];
        g.pos.set(x,d.groundYAt(x,z,2),z);
        Object.assign(g,{typ:d.mega.ganoven().find(t=>t.art==='schlaeger'),
          hp:600,hpMax:600,state:'chase',target:'player',anfuehrer:false,elite:false,antwortBis:1e9,blockT:0,
          blockCd:99,paradeCd:99,ausweichCd:99,attackCd:99,...werte});
        return g;
      };
      const punkt = (fig,name) => fig.knochen[name].getWorldPosition(new THREE.Vector3());
      const treffer = () => warte(()=>p.attack?.hitDone);
      const bereit = () => warte(()=>p.attackCd<=0);
      const r = {folge:[],abstand:[],fuss:[],stand:[]};
      neu();
      let g = gegner(25,25); t(8);
      for (let i=0;i<6;i++) {
        bereit(); d.tryAttack('punch'); treffer();
        const a = p.attack;
        r.folge.push([a.art,p.combo]);
        if (i===2) r.tipp = hinweis();
        if (i<5) {
          const hand = (a.arm==='L'?'left':'right')+'hand';
          r.abstand.push(+punkt(v,hand).distanceTo(punkt(g.visual,'spine2')).toFixed(3));
          r.stand.push(+Math.min(...['leftfoot','rightfoot'].map(k=>punkt(g.visual,k).y-g.pos.y)).toFixed(3));
        }
        const fuss = punkt(v,'leftfoot'); t(2);
        r.fuss.push(+fuss.distanceTo(punkt(v,'leftfoot')).toFixed(3));
      }
      neu();
      let a = gegner(25,24.1,{staggerT:1});
      let b = gegner(22.7,23.1,{staggerT:1});
      t(2); d.tryAttack('punch');
      d.taste('KeyD',true); d.tryAttack('punch'); d.taste('KeyD',false);
      warte(()=>p.combo===2 || (p.attackCd<=0&&!p.attackBuffer));
      r.wechsel = [a.hp<600,b.hp<600,p.ziel===b,p.combo];
      bereit(); d.tryAttack('punch'); treffer();
      d.tryAttack('kick');
      warte(()=>p.attack?.type==='kick');
      r.frueh = p.attack.finisher;
      treffer();
      r.ende = [p.combo,p.stufe];
      neu();
      g = gegner(25,24.1,{blockT:2,guard:55});
      d.tryAttack('punch'); treffer();
      r.block = [p.combo,g.guard>0,g.staggerT<=0,hinweis()];
      bereit(); d.tryAttack('kick'); treffer();
      r.bruch = [p.combo,g.guard,g.blockT,g.staggerT>0];
      neu();
      g = gegner(25,24.2,{warnMax:.9,warnT:.29,warnKeinKonter:false});
      t(); r.warnung = hinweis();
      d.dodge(); d.tryAttack('punch'); t();
      r.ausweg = [p.konterZiel===g,p.iFrames>.55,hinweis()];
      warte(()=>p.attack?.hitDone && p.rollT<=0);
      r.konter = [p.konterT<=0,p.combo,g.hp<570];
      neu();
      g = gegner(25,24.4,{staggerT:.7});
      d.tryAttack('punch'); t(2);
      g.pos.x += 3;
      const ersatz = gegner(25,23.4,{staggerT:.6});
      treffer(); r.daneben = [g.hp,ersatz.hp,p.combo,p.stufe];
      return r;
    });
    console.log(JSON.stringify(daten));
    assert.deepEqual(fehler,[]);
    assert.deepEqual(daten.folge,[['punch',1],['hook',2],['punch3',3],['punch2',4],['hook2',5],['kick',6]]);
    assert.ok(Math.max(...daten.abstand)<.55, 'Handgelenk zu weit vom Brustbein');
    assert.ok(Math.max(...daten.fuss)<.045,'Standfuß rutscht beim Treffer');
    assert.ok(Math.max(...daten.stand)<.21,'Gegner schwebt während der Schlagfolge');
    assert.equal(daten.tipp,'abschluss');
    assert.deepEqual(daten.wechsel,[true,true,true,2]);
    assert.equal(daten.frueh,true);
    assert.deepEqual(daten.ende,[4,0]);
    assert.deepEqual(daten.block,[0,true,true,'deckung']);
    assert.deepEqual(daten.bruch,[1,0,0,true]);
    assert.equal(daten.warnung,'ausweg');
    assert.deepEqual(daten.ausweg,[true,true,'konter']);
    assert.deepEqual(daten.konter,[true,1,true]);
    assert.deepEqual(daten.daneben,[600,600,0,0]);
  } finally { await b.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
