'use strict';
// Warmstart. Die Messung schließt die Wartezeit für das Auslesen eines Pixels ein.
// Bei Orts- und Versionsvergleichen die Browserläufe einzeln ausführen.
const {starte}=require('./basis');
(async()=>{let {page,b}=await starte(544,306,4711,{frierSofort:true});
try{page.on('pageerror',e=>console.error(e));console.log(await page.evaluate(async()=>{
const d=window.__dbg,H=d.helden(),r=d.renderer;
d.frier(true);d.setSchatten(false);d.evAlleBeenden();d.mega.blockiere(true);d.setzeRegen(0);d.setzeMissionCd(1e8);H.offen=H.fertig=()=>true;
d.setzePos(25,d.groundYAt(25,22.3,2),22.3);d.kamStart(Math.PI,.12);await H.waehle('orkan');d.schritt(1/60,40);
const gl=r.getContext(),pixel=new Uint8Array(4),array=[];
for(let i=0;i<29;i++){
const a=performance.now();d.schritt(1/60,1);const b=performance.now();
r.render(d.szene,d.camera);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
if(i>=5)array.push([Math.round((b-a)*10)/10,Math.round(performance.now()-a),r.info.render.calls,r.info.render.triangles]);}
const sim=[];const simStart=performance.now();
for(let j=0;j<180;j++){const a=performance.now();d.schritt(1/60);sim.push(Math.round(100*(performance.now()-a))/100);}
const dbg=gl.getExtension('WEBGL_debug_renderer_info');
return JSON.stringify({v:document.title,w:r.domElement.width,h:r.domElement.height,array,sim,elapsed:performance.now()-simStart,gpu:dbg&&gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)})}))
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
