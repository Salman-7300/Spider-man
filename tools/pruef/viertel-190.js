'use strict';
// Wiederholbarer Stadtversuch mit echten Spielobjekten im Browser. Keine Daten aus einem Spielstand.
const {starte}=require('./basis');
const assert=require('node:assert/strict');

(async()=>{
  const {page,b}=await starte(720,405,4711,{touch:true,sichtAktiv:true,frierSofort:true});
  const fehler=[];
  try {
    page.on('pageerror',e=>fehler.push(e.message));
    const a=await page.evaluate(async()=>{
      const d=window.__dbg,p=d.player,H=d.helden();
      const schritt=n=>d.schritt(1/60,n);
      d.frier(true);d.setSchatten(false);d.evAlleBeenden();d.mega.blockiere(true);
      d.setzeRegen(0);d.setzeMissionCd(1e8);window.__setzeZeit(.742);
      for(const e of d.enemies){e.liegt=true;e.dead=true;e.deadT=.01}
      d.setzePos(24,d.groundYAt(24,16.75,2),16.75);d.kamStart(Math.PI,.12);schritt(30);
      const c=d.cars.find(c=>c.typ.art==='pkw'&&!c.held&&!c.ki&&!c.aus&&!c.notfall);
      c.mesh.position.set(25,.05,25);c.mesh.visible=true;d.selbstFahren().nimm(c,.09);
      c.held.schaden=100;c.held.heiss=.38;c.leer=true;
      const leute=d.civilians.filter(v=>!v.geisel&&!v.imWagen&&!v.metro&&!v.vorhaben&&!v.saAnker&&
        v.state==='walk'&&!v.mitfahrt&&v.bahnsteig===undefined).slice(0,4);
      leute.forEach((v,i)=>{
        v.pos.set(29.5+i%2*1.67,.02,25+Math.floor(i/2)*2.6);
        v.visual.root.visible=true;v.mut=.67;v.facing=3.14;
      });
      schritt(6);
      for(let j=0;j<30;j++){
        schritt(5);
        if(j===6||j===16||j===29)d.zeichne();
      }
      const brand={...d.viertel190().statistik,fliehende:leute.filter(v=>v.state==='flee').length,
        feuer:d.fest190().daten.feuer,rauch:d.fest190().daten.wirbel};
      H.offen=H.fertig=()=>true;
      await H.waehle('orkan');
      d.setzePos(25,d.groundYAt(25,62,2),62);d.kamStart(Math.PI,.12);p.vel.set(0,0,0);
      schritt(38);
      const e=d.spawnGang(25,69,1,'event').enemies[0];e.pos.set(25,p.pos.y,69);
      Object.assign(e,{typ:d.mega.ganoven().find(o=>o.art==='schlaeger'),hp:600,hpMax:600,state:'chase',attackCd:99,elite:false,anfuehrer:false});
      p.facing=0;
      const ok=d.heldKraft('orkan').modul('auge');
      schritt(12);d.zeichne();
      const boegen=d.fest190().daten.boegen;
      schritt(100);d.zeichne();
      return {coarse:matchMedia('(pointer: coarse)').matches,touch:navigator.maxTouchPoints>0,
        brand,ok,boegen,nachher:d.fest190().daten.boegen,gezeichnet:d.renderer.info.render.calls};
    });
    console.log(JSON.stringify(a));
    assert.deepEqual(fehler,[]);
    assert.ok(a.touch && a.coarse && a.gezeichnet>0);
    assert.ok(a.brand.feuer>0 && a.brand.rauch>0 && a.brand.bremsen>0);
    assert.equal(a.brand.fliehende,4);
    assert.ok(a.ok);assert.equal(a.boegen,3);assert.equal(a.nachher,0);
  } finally {await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
