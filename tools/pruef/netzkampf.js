'use strict';
// node tools/pruef/netzkampf.js — echter Spieler, Gegner, Eingabepuffer und HUD.
// Nur Ausgangspositionen und Lebenspunkte werden im Prüfstand gesetzt.
const assert = require('node:assert/strict');
const {starte} = require('./basis');

(async()=>{
  const touch=process.argv.includes('--touch');
  const {b,page}=await starte(800,450,4711,{frierSofort:true,touch});
  const fehler=[];
  page.on('pageerror',e=>fehler.push(e.message));
  try {
    const daten=await page.evaluate(touch=>{
      const d=window.__dbg,p=d.player;
      d.frier(true);
      document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();
      d.evAlleBeenden(); d.mega.blockiere(true);
      for(const a of [d.enemies,d.cars,d.civilians])a.length=0;
      if(d.stufe<3)d.addScore(60000);
      let hz=60;
      const t=(n=1)=>d.schritt(1/hz,n);
      const bis=(test,max=2.5)=>{
        for(let i=0;i<max*hz && !test();i++)t();
        if (!test()) throw Error('Zeitlimit '+test+' '+JSON.stringify([p.state,p.attack?.art,p.combo,p.hp]));
      };
      function neu() {
        for(const e of d.enemies){e.dead=true;e.deadT=.01;e.liegt=true;}
        t(Math.ceil(hz*.65));
        d.setzePos(25,d.groundYAt(25,21,2),21);d.kamStart(Math.PI,.12);p.vel.set(0,0,0);
        Object.assign(p,{dead:false,onGround:true,state:'ground',attack:null,attackCd:0,attackBuffer:null,
          facing:0,combo:0,comboTimer:0,landT:0,anlaufT:0,stufe:0,rollT:0,hartLandung:0,
          hp:100,regenCd:9,iFrames:0,ziel:null,hitT:0,konterT:0,konterZiel:null,netzChance:null,
          netzSchuss:null,dodgeT:0,luftKombo:0,luftFenster:0,zip:null});
        t(5);
      }
      function gegner(z,x=0,art='schlaeger',cd=99) {
        const e=d.spawnGang(25+x,21+z,1,'event').enemies[0];
        e.pos.set(25+x,d.groundYAt(25+x,21+z,2),21+z);
        Object.assign(e,{elite:false,anfuehrer:false,typ:d.mega.ganoven().find(o=>o.art===art),hp:600,hpMax:600,state:'chase',
          target:'player',anfuehrer:false,blockT:0,blockCd:99,paradeCd:99,ausweichCd:99,
          attackCd:cd,mut:1,facing:Math.PI});
        return e;
      }
      const taste=code=>{
        for(const type of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(type,{bubbles:true,code}));
      };
      const klick=()=>document.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}));
      const hinweis=()=>document.querySelector('#kampfHinweis:not([hidden])')?.dataset.aktion;
      const r={zug:[]};
      for (hz of [30,60,120]) {
        neu();const e=gegner(9);
        taste('KeyQ');t();
        const vorher=e.hp;
        klick(); // sogar vor dem Einschlag angenommen
        bis(()=>!!p.netzChance);
        const schuss=e.hp; t();
        const tipp=hinweis();
        bis(()=>p.combo>0);
        r.zug.push({hz,vorher,schuss,tipp,dist:+e.pos.distanceTo(p.pos).toFixed(3),
          haken:p.attack?.netzHaken,treffer:e.hp<schuss,kette:p.combo});
      }
      hz=60;
      neu();let e=gegner(6),o=gegner(5.25,-2.95);
      taste('KeyQ');t(6);taste('KeyF');t(65);
      r.wurf=[e.hp<580,o.hp<600,p.combo];
      neu();e=gegner(8);o=gegner(8.35,2.4);
      taste('KeyQ');t(3);taste('KeyE');
      bis(()=>!!p.netzChance);
      const hp=e.hp;
      let vorzeitig=false;
      bis(()=>{ if(p.combo && e.hp===hp)vorzeitig=true; return e.hp<hp; });
      r.ramme=[vorzeitig,p.combo,o.webStufe,p.attack?.zipZiel===e];
      neu();e=gegner(6);
      taste('KeyQ');t(8);taste('KeyR');
      bis(()=>p.luftKombo>0);
      r.luft=[e.inDerLuft>0,!p.onGround,p.combo];
      neu();e=gegner(1.95);
      klick();bis(()=>p.combo===1);
      r.tipp=hinweis();taste('KeyF');bis(()=>p.combo===2);
      const fuss=d.heroVisual.knochen.rightfoot.getWorldPosition(new THREE.Vector3());
      r.feger=[p.attack.feger,e.staggerT>.9,+(fuss.y-p.pos.y).toFixed(3)];
      neu();e=gegner(1.92);
      const gruppe=[e,gegner(3,-2.1),gegner(3,2.1),gegner(4.5,2.75),gegner(-3)];
      klick();bis(()=>p.combo===1);klick();bis(()=>p.combo===2);
      r.salveTipp=hinweis();taste('KeyQ');t(28);
      r.salve=[gruppe.filter(o=>o.webStufe>0).length,gruppe[4].hp,p.stufe];
      neu();e=gegner(8);taste('KeyQ');t(33);
      const hpVor=e.hp;
      d.dodge();t(44);
      r.abbruch=[!p.netzChance,e.hp===hpVor];
      neu();e=gegner(12);taste('KeyQ');t(110);
      const abgelaufen=!p.netzChance;klick();
      r.frist=[abgelaufen,!p.attack?.zug];
      neu();e=gegner(7);taste('KeyQ');t(24);klick();t(4);
      const amZug=!!p.attack?.zug;
      d.damagePlayer(2,e.pos);t(1);
      r.unterbrochen=[amZug,!p.attack?.zug,p.combo];
      neu();e=gegner(7);taste('KeyQ');t(8);taste('KeyE');bis(()=>!!p.attack?.zipZiel);
      e.iFrames=2;t(30);
      r.verfehlt=p.combo;
      neu();e=gegner(4,0,'stuermer',0);
      bis(()=>e.warnT>0);
      r.sturm=[hinweis(),+e.pos.distanceTo(p.pos).toFixed(2)];
      bis(()=>!!e.attack);
      const blick=e.attack.blick;
      // Kurz vor dem Kontakt seitlich neben den Stürmer, ohne Unverwundbarkeit.
      bis(()=>e.attack.t>e.attack.treff*.66);
      p.pos.set(e.pos.x+1,e.pos.y,e.pos.z);
      bis(()=>e.attack.hitDone);
      r.seite=[p.hp,blick===e.attack.blick,e.komboRest];
      neu();e=gegner(3.9,0,'stuermer',0);
      bis(()=>e.warnT>0);taste('KeyQ');t(9);
      r.stopp=[e.warnT<=0,!e.attack,!e.schlagPlan,e.webStufe];
      neu();e=gegner(3,0,'flink',0);
      const folge=[];
      let alt=null;
      for(let i=0;i<230;i++){
        t();
        if(e.attack && alt!==e.attack) {
          if(folge.length && !e.attack.folge)break;
          folge.push(e.attack.art);
        }
        alt=e.attack;
      }
      r.folge=folge;
      // Ein Fahrzeug zwischen Schütze und Ziel bei der Zielsuche.
      neu();e=gegner(8);
      const mesh=new THREE.Group();mesh.position.set(25,0,25);mesh.rotation.y=Math.PI/2;
      d.cars.push({mesh});
      try { taste('KeyQ');r.sicht=!p.netzSchuss; } finally { d.cars.pop(); }
      neu();e=gegner(8);
      for(let i=0;i<3;i++){taste('KeyQ');t(23);}
      r.kokon=[e.webStufe,!p.netzChance];
      // Y startet außerhalb des Nahkampfs normalerweise das Katapult.
      // Ein bestätigter Netztreffer muss aber auch auf 10 Metern Vorrang haben.
      neu();e=gegner(10);
      const gp={connected:true,axes:[],buttons:[]};
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
      try {
        gp.buttons[4]=1;t();gp.buttons[4]=0;t(6);gp.buttons[3]=1;t();gp.buttons[3]=0;
        bis(()=>!!p.attack?.zug);
        r.pad=[p.attack.zug.e===e,p.attack.zug.wurf];
        bis(()=>p.combo===1);
      } finally {delete navigator.getGamepads;}
      if (touch) {
        neu();e=gegner(8);
        const tipp=id=>{
          for(const art of ['touchstart','touchend']){
            document.getElementById(id).dispatchEvent(new Event(art,{bubbles:true,cancelable:true}));
          }
        };
        tipp('tNetz');t(6);tipp('tSchlag');bis(()=>p.combo===1);
        r.touch=[p.attack?.netzHaken,p.attack?.tritt?.ziel===e];
      }
      return r;
    },touch);
    console.log(JSON.stringify(daten));
    for (const z of daten.zug) {
      assert.equal(z.vorher,600);
      assert.ok(z.schuss<600 && z.treffer && z.haken && z.dist<1 && z.kette===1);
      assert.equal(z.tipp,'netz');
    }
    assert.deepEqual(daten.wurf,[true,true,1]);
    assert.deepEqual(daten.ramme,[false,1,1,true]);
    assert.deepEqual(daten.luft,[true,true,1]);
    assert.equal(daten.tipp,'feger');
    assert.ok(daten.feger[0] && daten.feger[1] && daten.feger[2]<.61);
    assert.equal(daten.salveTipp,'salve');
    assert.deepEqual(daten.salve,[3,600,0]);
    assert.deepEqual(daten.abbruch,[true,true]);
    assert.deepEqual(daten.frist,[true,true]);
    assert.deepEqual(daten.unterbrochen,[true,true,0]);
    assert.equal(daten.verfehlt,0);
    assert.equal(daten.sturm[0],'ansturm');
    assert.ok(daten.sturm[1]>2.5);
    assert.deepEqual(daten.seite,[100,true,0]);
    assert.deepEqual(daten.stopp,[true,true,true,1]);
    assert.ok(daten.folge.length>=2 && daten.folge.length<=3 && new Set(daten.folge).size>=2);
    assert.equal(daten.sicht,true);
    assert.deepEqual(daten.kokon,[3,true]);
    assert.deepEqual(daten.pad,[true,true]);
    if(touch)assert.deepEqual(daten.touch,[true,true]);
    assert.deepEqual(fehler,[]);
    console.log('Netzkampf, Zeitfenster und Gegner OK');
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
