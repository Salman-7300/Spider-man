'use strict';
// Sichtweite und Figurenfilter wie im Spiel. Fünf Bilder zum Aufwärmen,
// zwanzig mit GPU-Synchronisation, danach getrennt die reine Simulation.
const {starte}=require('./basis');
const assert=require('node:assert/strict');

function median(a) {
  const b=a.slice().sort((x,y)=>x-y);
  return (b[(b.length-1)>>1]+b[b.length>>1])/2;
}
async function lauf() {
  const {page,b}=await starte(480,270,4711,{frierSofort:true,sichtAktiv:true});
  const fehler=[];
  try {
    page.on('pageerror',e=>fehler.push(e.message));
    const daten=await page.evaluate(async()=>{
      const d=window.__dbg,H=d.helden(),r=d.renderer;
      if (!d.sicht || !window.__WEBHERO_SPAREN) throw Error('Sichtprüfung ist ausgeschaltet');
      d.frier(true);d.setSchatten(false);d.evAlleBeenden();d.mega.blockiere(true);
      d.setzeRegen(0);d.setzeMissionCd(1e8);H.offen=H.fertig=()=>true;
      d.setzePos(25,d.groundYAt(25,22.3,2),22.3);d.kamStart(Math.PI,.12);
      await H.waehle('orkan');d.schritt(1/60,40);
      const gl=r.getContext(),pixel=new Uint8Array(4),bilder=[];
      for(let i=0;i<25;i++){
        const a=performance.now();d.schritt(1/60,1);
        d.zeichne();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        if(i>=5)bilder.push({ms:Math.round(performance.now()-a),aufrufe:r.info.render.calls,dreiecke:r.info.render.triangles});
      }
      const sim=[];
      for(let j=0;j<180;j++){
        const a=performance.now();d.schritt(1/60);sim.push(performance.now()-a);
      }
      const dbg=gl.getExtension('WEBGL_debug_renderer_info');
      return {version:document.title,w:r.domElement.width,h:r.domElement.height,bilder,sim,
        gpu:dbg&&gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)};
    });
    assert.deepEqual(fehler,[]);
    const {bilder,sim,...infos}=daten;
    assert.ok(bilder.every(x=>x.aufrufe>0&&x.dreiecke>0));
    const messung={...infos,anzahl:bilder.length,simulationMs:+median(sim).toFixed(2)};
    for(const k of ['ms','aufrufe','dreiecke'])messung[k]=median(bilder.map(x=>x[k]));
    console.log(JSON.stringify({messung,bilder}));
  } finally {await b.close()}
}
lauf().catch(e=>{console.error(e);process.exitCode=1});
