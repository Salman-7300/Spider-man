'use strict';
// In der jeweiligen Spielkopie ausführen. Kein Live-Server erforderlich.
// node tools/pruef/leistung-193.js             Maus, Sichtbarkeit und Figurensparmodus aktiv
// node tools/pruef/leistung-193.js --touch     Touch und Figurensparmodus
const touch=process.argv.includes('--touch');
const {starte}=require('./basis');

function statistik(werte){
  const n=werte.length,a=werte.slice().sort((x,y)=>x-y);
  return {n,median:(a[(n-1)>>1]+a[n>>1])/2,p95:a[Math.ceil(.95*n)-1]};
}
(async()=>{
  const {page,b}=await starte(480,270,4711,{frierSofort:true,touch,sichtAktiv:true});
  try {
    const fehler=[];
    page.on('pageerror',e=>fehler.push(e.message));
    const daten=await page.evaluate(async touch=>{
      const d=window.__dbg,H=d.helden(),r=d.renderer;
      d.frier(true);d.setSchatten(false);d.evAlleBeenden();d.mega.blockiere(true);
      d.setzeRegen(0);d.setzeMissionCd(1e8);H.offen=H.fertig=()=>true;
      d.setzePos(25,d.groundYAt(25,22.3,2),22.3);d.kamStart(Math.PI,.12);
      await H.waehle('orkan');await d.heroVisual.form193;d.schritt(1/60,40);
      const gl=r.getContext(),pixel=new Uint8Array(4),bild=[],aufrufe=[],dreiecke=[],sim=[];
      const rund=x=>Math.round(x*100)/100;
      const warm=touch?9:5,n=touch?24:20;
      for(let j=0;j<n+warm;j++){
        const a=performance.now();d.schritt(1/60);d.zeichne();
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        if(j>=warm){bild.push(rund(performance.now()-a));aufrufe.push(r.info.render.calls);dreiecke.push(r.info.render.triangles);}
      }
      for(let j=0;j<180;j++){
        const a=performance.now();d.schritt(1/60);sim.push(rund(performance.now()-a));
      }
      const info=gl.getExtension('WEBGL_debug_renderer_info');
      return {version:document.title,touch:navigator.maxTouchPoints,breite:r.domElement.width,hoehe:r.domElement.height,
        grafik:info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL),bild,aufrufe,dreiecke,sim};
    },touch);
    if(fehler.length)throw Error(fehler.join(' / '));
    for(const k of ['bild','aufrufe','dreiecke','sim'])daten[k]=statistik(daten[k]);
    console.log(JSON.stringify(daten,null,2));
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
