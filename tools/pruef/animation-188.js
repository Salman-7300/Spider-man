'use strict';
// Feste Karte, feste Zeitschritte, echte Eingaben und das geladene Spielmodell.
// Von der Projektwurzel aus mit node tools/pruef/animation-188.js starten.
const {starte}=require('./basis');
const assert=require('node:assert/strict');

(async()=>{
  const {page,b}=await starte(548,344,4711,{frierSofort:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  try {
    const daten=await page.evaluate(()=>{
      const d=window.__dbg,p=d.player,v=d.heroVisual;
      d.frier(true);
      document.getElementById('clickmsg').click();
      document.getElementById('thilfeZu')?.click();
      d.setzeRegen(0);
      d.evAlleBeenden();
      d.mega.blockiere(true);
      for(const l of [d.enemies,d.cars,d.civilians])l.length=0;
      const w='KeyW';
      const tasten=(...codes)=>{
        d.taste(w,codes.includes(w));
        d.mausRechts(codes.includes('netz'));
      };
      const tick=(n=1)=>d.schritt(1/60,n);
      function start(x,z,h,vy=0,vz=0,winkel=0,boden=false){
        tasten();
        d.setzePos(x,h,z);
        Object.assign(p,{state:boden?'ground':'air',onGround:boden,facing:winkel,attack:null,
          swing:null,wallInfo:null,zip:null,wall:null,kante:null,wandlauf:false,wandSchwung:0,
          wandSperre:0,jumps:0,landT:0,gleiten:false,wandSteuerung:null,eckBogen:null,eckT:0,
          luftSalto:0,saltoCd:0,warSchwung:0,rollT:0,hartLandung:0,fangPause:0,swingLock:false,
          luftDreh:null,aufprall:null,gleitAus:0,dreiPunktT:0,aktivGesprungen:false,hockeT:0});
        p.vel.set(0,vy,vz);
        d.kamStart(Math.PI+winkel,.12);
      }
      const pruefe=(ok,info)=>{if(!ok)throw Error(info+' ('+p.state+')');};
      const codes=['KeyW','KeyS','KeyA','KeyD'];
      function bewegen(wahl){
        for(const key of codes)d.taste(key,wahl.includes(key.slice(-1)));
      }
      const result=[];
      const pfeile=[
        ['W','vorwaerts'], ['S','rueckwaerts'],
        ['A','seitlich',-1], ['D','seitlich',1],
        ['WA','schraube',-1], ['SD','schraube',1],
        ['WD','schraube',1], ['SA','schraube',-1],
        ['','vorwaerts'], ['','rueckwaerts'], ['','seitlich'], ['','schraube']
      ];
      for(const [index,[wahl,art,seite]] of pfeile.entries()){
        bewegen('');start(25,-68,15,-3,19);
        const leer=index%2===1;
        d.taste('Space',leer);d.mausRechts(!leer);
        bewegen('W');tick(67);
        pruefe(p.state==='swing','Kein Seil');
        bewegen(wahl);
        const loesen=leer
          ? new KeyboardEvent('keyup',{code:'Space',bubbles:true})
          : new MouseEvent('mouseup',{button:2,bubbles:true});
        document.dispatchEvent(loesen);
        // Bereits vor dem nächsten Bild in eine andere Richtung lenken.
        bewegen(wahl==='A'?'D':'A');
        tick();
        const dreh=p.luftDreh;
        pruefe(dreh?.art===art,'Wahl '+wahl+' ergibt '+dreh?.art);
        if(seite)pruefe(dreh.seite===seite,'Falsche Seite '+wahl);
        if(wahl.length===2)pruefe(dreh.rueckwaerts===wahl.includes('S'),'Drehsinn '+wahl);
        bewegen('');tick(12);
        pruefe(p.luftDreh===dreh,'Wahl im Flug verloren');
        result.push(wahl+' '+art);
        d.taste('Space',false);
      }
      return result;
    });
    assert.deepEqual(errors,[]);
    console.log('Richtungswahl und Automatik bei Maus und Leertaste bestanden',daten);
  }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
