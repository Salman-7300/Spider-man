'use strict';
// node tools/pruef/luftduell.js --touch · Luftketten, Kontakt und Abbruch im Spiel.
// Die Bewegungen und der Schaden laufen über die Eingaben des Spiels.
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
          netzSchuss:null,dodgeT:0,luftKombo:0,luftFenster:0,zip:null,duell:null,gleiten:false,schmetter:null,luftDreh:null});
        t(Math.ceil(.22*hz));
      }
      function gegner(z,x=0,art='schlaeger',cd=99) {
        const e=d.spawnGang(25+x,21+z,1,'event').enemies[0];
        e.pos.set(25+x,d.groundYAt(25+x,21+z,2),21+z);
        Object.assign(e,{typ:d.mega.ganoven().find(o=>o.art===art),hp:600,hpMax:600,state:'chase',
          target:'player',anfuehrer:false,blockT:0,blockCd:99,paradeCd:99,ausweichCd:99,
          attackCd:cd,mut:1,facing:Math.PI});
        return e;
      }
      const taste=code=>{
        for(const type of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(type,{bubbles:true,code}));
      };
      const klick=()=>document.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}));
      const hinweis=()=>document.querySelector('#kampfHinweis:not([hidden])')?.dataset.aktion;
      const pruefe=(ok,was)=>{if(!ok)throw Error(was+' bei '+hz+' Hz');};
      const r={serie:[],abschluss:[],sym:[],abbruch:[],kontakte:[]};
      function aktion(e,code) {
        bis(()=>p.attackCd<=0);
        const hp=e.hp;
        if(code==='M')klick();else taste('Key'+code);
        const a=p.attack;
        pruefe(a && !a.hitDone && e.hp===hp,'Vorzeitiger Kontakt '+code);
        bis(()=>e.hp<hp || p.attack!==a);
        pruefe(e.hp<hp && a.hitDone,'Fehlender Kontakt '+code+' '+a.art+' '+a.kunst?.name);
        if(a.kunst && !a.kunst.netz){
          const teil=(a.arm==='L'?'left':'right')+(a.kunst.bein?'foot':'hand');
          const punkt=(v,k)=>v.knochen[k].getWorldPosition(new THREE.Vector3());
          const hand=punkt(d.heroVisual,teil);
          const ab=Math.min(...['spine','spine1','spine2'].map(k=>hand.distanceTo(punkt(e.visual,k))));
          r.kontakte.push([a.kunst.name,+ab.toFixed(3)]);
          pruefe(Number.isFinite(ab)&&ab<.445,'Abstand '+a.kunst.name+' '+ab);
        }
        return a.kunst?.name||a.schatten?.name||a.art;
      }
      const folge=(e,codes)=>[...codes].map(k=>aktion(e,k));
      const zaehler=()=>d.mega.kampf().luftFinish;
      for(hz of [30,60,120]){
        neu();const e=gegner(1.9);const vorher=zaehler();
        const namen=folge(e,'RMRMMF');
        const n=p.combo;
        bis(()=>!e.luftFinish);
        pruefe(n===6 && zaehler()===vorher+1 && !p.duell && !p.luftKombo,'Kettenende');
        r.serie.push([hz,n,namen]);
      }
      hz=60;
      neu();let e=gegner(1.9);
      r.haken=folge(e,'RRRRRR');
      pruefe(r.haken.filter(name=>name==='Nachstoß').length===1 && !p.duell,'Kein Endlosflug');
      neu();e=gegner(1.9);
      e.hp=e.hpMax=e.typ.hp;
      const o=gegner(2.44,2.1);o.staggerT=4;
      r.abschluss.push(folge(e,'RMMMM').at(-1));
      bis(()=>!e.luftFinish);
      pruefe(e.dead && o.hp<600,'Druckwelle bei K.O.');
      neu();e=gegner(1.9);
      r.abschluss.push(folge(e,'RF').at(-1));
      neu();e=gegner(1.9);
      r.abschluss.push(folge(e,'RMQ').at(-1));
      // Eine Eingabe im Wind-up, dann das Ziel verlieren. Auch ein zweiter
      // Gegner in Schlagweite darf den ausstehenden Treffer nicht übernehmen.
      for(const art of ['ausser Reichweite','unverwundbar','unterbrochen','ausgewichen']){
        neu();e=gegner(1.9);aktion(e,'R');klick();
        bis(()=>!!p.attack?.kunst);
        const hp=e.hp,z=zaehler(),anderer=gegner(1,1);
        if(art==='ausser Reichweite')e.pos.x+=6;
        if(art==='unverwundbar')e.iFrames=2;
        if(art==='unterbrochen')d.damagePlayer(2,e.pos);
        if(art==='ausgewichen')d.dodge();
        t(22);
        pruefe(hp===e.hp && anderer.hp===600 && z===zaehler() && !p.duell,art);
        r.abbruch.push(art);
      }
      neu();e=gegner(1.9);aktion(e,'R');t(175);
      pruefe(!p.duell && p.onGround && e.pos.y<.1,'Beide landen auch ohne Folgeeingabe');
      neu();e=gegner(3.1,0,'flink',0);
      r.gegner=[];
      for(let i=0;i<195;i++){
        const hp=p.hp;t();
        if(p.hp<hp && e.attack){
          const a=e.attack;
          const ziel=p.pos.clone().add(new THREE.Vector3(0,1.22,0));
          const ab=Math.min(...['lefthand','righthand','rightfoot','rightleg'].map(
            k=>e.visual.knochen[k].getWorldPosition(new THREE.Vector3()).distanceTo(ziel)));
          r.gegner.push([a.art,a.folge,+ab.toFixed(3)]);
          pruefe(a.hitDone && !!a.kontakt && ab<.54,'Gegnerkontakt '+JSON.stringify(r.gegner));
        }
      }
      pruefe(r.gegner.length>0,'Gegner greift an');
      neu();p.symEnergie=1;taste('KeyT');t(42);
      pruefe(p.symAn,'Verwandlung');
      e=gegner(1.9);let nachbar=gegner(3.2,1.3);nachbar.staggerT=4;
      r.sym.push(folge(e,'MMMM'));
      pruefe(nachbar.hp<600 && !p.stufe,'Doppelpranke '+JSON.stringify([p.pos,p.stufe,e.pos,nachbar.pos,nachbar.hp,r.sym]));
      // Nicht nur mit dem langlebigen Prüfkörper spielen. Ein Brecher
      // soll auf hoher Stufe genau bis zur Doppelpranke durchhalten.
      neu();e=gegner(1.9,0,'brecher');
      e.hp=e.hpMax=e.typ.hp;
      folge(e,'MMM');
      pruefe(!e.dead && e.hp>0 && e.hp<10 && hinweis()==='pranke','Brecher vor dem Abschluss '+e.hp);
      pruefe(aktion(e,'M')==='Doppelpranke' && e.dead,'Doppelpranke beim Brecher');
      neu();e=gegner(1.9);
      e.hp=e.hpMax=e.typ.hp;
      pruefe(folge(e,'RMMMQ').at(-1)==='Schwarzes Loch' && e.dead,'Luftserie gegen normalen Gegner');
      bis(()=>!e.luftFinish);
      neu();e=gegner(1.9);
      r.sym.push(folge(e,'MFMMMF'));
      neu();e=gegner(1.9);nachbar=gegner(1.5,2.9);nachbar.staggerT=4;
      r.sym.push(folge(e,'RMQ'));
      bis(()=>!e.luftFinish);
      pruefe(nachbar.hp<600 && nachbar.vel.x<0,'Sog');
      taste('KeyT');t(46);
      neu();e=gegner(1.9);
      const gp={connected:true,axes:[],buttons:[]};
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
      try{
        const pad=n=>{gp.buttons[n]=1;t();gp.buttons[n]=0;t();};
        pad(6);bis(()=>!!p.duell);pad(2);bis(()=>p.duell?.n===1);
        bis(()=>p.attackCd<=0);pad(3);
        r.pad=[p.attack?.kunst?.name,!p.attackBuffer];
        bis(()=>p.combo===3);
      }finally{delete navigator.getGamepads;}
      if(touch){
        neu();e=gegner(1.9);
        const tipp=id=>{
          for(const art of ['touchstart','touchend']){
            document.getElementById(id).dispatchEvent(new Event(art,{bubbles:true,cancelable:true}));
          }
        };
        tipp('tHaken');bis(()=>!!p.duell);
        tipp('tSchlag');bis(()=>p.duell?.n===1);
        tipp('tNetz');bis(()=>p.combo===3);
        r.touch=p.attack.kunst.name;
      }
      return r;
    },touch);
    console.log(JSON.stringify(daten));
    for(const [hz,n,namen] of daten.serie){
      assert.deepEqual(namen,['uppercut','Flugfaust','Nachstoß','Wechselkick','Querhaken','Wirbeltritt'],hz+' Hz');
      assert.equal(n,6);
    }
    assert.deepEqual(daten.abschluss,['Wirbeltritt','Fallbeil','Netzhammer']);
    assert.deepEqual(daten.sym,[
      ['Klaue','Gegenriss','Speer','Doppelpranke'],
      ['Klaue','Schattenriss','Sichel','Scherenhieb','Fersenschlag','Meteor'],
      ['uppercut','Sichel','Schwarzes Loch']
    ]);
    assert.deepEqual(daten.pad,['Fallbeil',true]);
    if(touch)assert.equal(daten.touch,'Netzhammer');
    assert.deepEqual(fehler,[]);
    console.log('Luftduell OK');
  }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
