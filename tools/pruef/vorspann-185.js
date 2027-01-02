'use strict';
// Im lokalen Browser alle neuen Takes decodieren und den Vorspann bis zur Rückkehr spielen.
// Das ist ein Funktionstest mit festen Schritten, keine Messung der Bildrate.
const assert=require('node:assert/strict');
const fs=require('fs'),{starte}=require('./basis');
const s=fs.readFileSync(require('node:path').resolve(__dirname,'../../stimmen.js'),'utf8');
const read=k=>JSON.parse(s.match(new RegExp('const '+k+' = (.*?);','s'))[1]);
const group=[['bahn164.bin',Object.values(read('bahnText')).flat()],['ensemble162.bin',Object.values(read('texte')).flatMap(a=>a.slice(-5))]];
(async()=>{
const {page,b}=await starte(640,360,4711,{frierSofort:true});
try{
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 const audio=await page.evaluate(async group=>{
 const d=window.__dbg;
 d.frier(true);d.setSchatten(false);
 const st=window.__STIMMEN;window.__SFX.init();
 const ctx=window.__SFX.kontext();let valid=0,delta=0;
 for(const [file,clips] of group){
 const bytes=await fetch('assets/ton/'+file+'?v=185').then(r=>r.arrayBuffer());
 for(const [pos,count,len] of clips){
 const a=await ctx.decodeAudioData(bytes.slice(pos,pos+count));
 if(Math.abs(len-a.duration)<.003&&a.getChannelData(0).some(x=>Math.abs(x)>.045))valid++;
 delta=Math.max(delta,Math.abs(len-a.duration));}}
 await st.lade();
 const ton=await st.vorspann(),i=d.intro();await i.laden();if(!i.start())throw Error('kein Start');
 return {valid,delta,da:st.da,ton,fehler:st.fehler,bahn:st.bahn,ensemble:st.ensemble,ctx:ctx.state};
 },group);
 assert.equal(audio.valid,40);
 assert.ok(audio.da && audio.ton && !audio.fehler);
 assert.equal(audio.bahn,15);
 assert.ok(audio.ensemble>=327);
 const film=await page.evaluate(async()=>{
  const d=__dbg, i=d.intro(),A=i.an, st=__STIMMEN, V=THREE.Vector3;
  const bad=[],dist=[],fps=30, ende=A.B.dauer;
  let total=0,n=0;
  let t=0;
  for(let j=0;j<Math.ceil(fps*(ende+.8));j++){
    if(!i.an)break;
    d.schritt(1/fps);
    if(!i.an)break;
    t=A.t;
    const v=A.figs.mira;
    if(v?.root.visible&&(t>=5.12&&t<=7.5||t>=29&&t<=30.39)){
      const ease=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
      const w=.123*ease(5.45,6.04,t)+.81*ease(28.17,28.76,t)-.114*ease(28.76,28.94,t)+.109*ease(28.96,29.21,t);
      v.root.updateMatrixWorld(true);
      const q=v.netzGriff('L',new V()).sub(new V(A.B.route(t).a-1.024-.219*Math.sin(w),A.B.hoehe+.811+.219*Math.cos(w),-1.694));
      dist.push([Number(q.length().toFixed(4)),Number(t.toFixed(3)),...q.toArray().map(x=>Number(x.toFixed(4)))]);
    }
    for (const [id,q] of Object.entries(A.figs)){
      if(!q?.root.visible||!q.knochen)continue;
      total++;
      for(const bone of ['head','hips','lefthand','righthand','leftfoot','rightfoot']){
        const b=q.knochen[bone];if(!b)continue;
        if(!b.getWorldPosition(new V()).toArray().every(Number.isFinite))bad.push([id,bone,t]);
      }
    }
    if(j%30===0)await new Promise(r=>setTimeout(r,0));
    n++;
  }
  return {t,ende,n,total,done:!i.an,ton:st.zaehler,bad:bad.slice(0,4),dist:[dist.length,...dist.sort((a,b)=>a[0]-b[0]).filter((a,i)=>[0,Math.floor(dist.length/2),dist.length-1].includes(i))]};
 });
 assert.deepEqual(errors,[]);
 assert.equal(film.done,true);
 assert.ok(Math.abs(film.t-film.ende)<.04);
 assert.equal(film.ton.film,15);
 assert.equal(film.ton.fehlt,0);
 assert.deepEqual(film.bad,[]);
 assert.ok(film.total>5000);
 assert.ok(film.dist[0]>100 && film.dist.at(-1)[0]<.002);
 console.log({audio,film});
}finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)});
