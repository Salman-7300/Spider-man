'use strict';
// Die Spielfigur mit den normalen Bodenclips und der echten Wandpose.
// Die bisherigen Tests mit einem Minimalmodell prüfen weiterhin den
// Ersatzlauf, der auch vor dem Laden von sprint_lang möglich ist.
const test=require('node:test');
const assert=require('node:assert/strict');
const {runtime,THREE}=require('./animation-test-runtime.cjs');
const V=(...a)=>new THREE.Vector3(...a);
const seiten=['left','right'];

function fassade(hz,n) {
  const r=runtime(), v=r.makeVisual(['idle','run','kriechen','sprint_lang']);
  const p=r.env.player, dt=1/hz, richtung=V(0,1,0).cross(n);
  const aussen=47;
  p.pos.copy(n).multiplyScalar(aussen+.23).add(V(0,16,0));
  const k={nx:n.x,nz:n.z,fl:aussen*(n.x||n.z)};
  const ort=b=>v.knochen[b].getWorldPosition(V());
  const tiefe=b=>ort(b).dot(n)-aussen;
  v.root.rotation.y=Math.atan2(-n.x,-n.z);
  function frame(zustand,hoch=0,quer=0) {
    const an=zustand!=='griff',lauf=zustand==='lauf';
    const vel=V(0,hoch,0).addScaledVector(richtung,quer);
    p.pos.addScaledVector(vel,dt);
    v.root.position.copy(p.pos);
    v.play('climb',{wandKontakt:true,wandKriechen:true,wandBoden:an ? zustand : null,
      wandModus:an ? zustand : 'kriechen',speed:0,tempo:1.55},dt);
    v.wandKriechen(1,.3,0,lauf,true,dt,lauf);
    v.root.position.addScaledVector(n,(lauf?.455:.23)-tiefe('hips'));
    if(an){
      v.kletternEnde(lauf);
      v.wandBodengang(k,vel,dt,!lauf);
    }else{
      v.laufWand=v.bodenWand=null;
      v.poseWandKontakt(n.x,n.z,k.fl,vel,dt,1,{luft:16});
    }
  }
  return {v,p,ort,tiefe,frame};
}

for (const hz of [24,30,60,120]) {
  test('Freier Stand auf beiden Sohlen an vier Fassaden, '+hz+' Hz',()=>{
    for(const n of [V(1,0,0),V(-1,0,0),V(0,0,1),V(0,0,-1)]){
      const {frame,tiefe,ort,v}=fassade(hz,n);
      for(let i=0;i<.7*hz;i++)frame('griff',2.6);
      const fix={};
      for(let i=0;i<1.6*hz;i++){
        frame('stand');
        if(i<.52*hz)continue;
        assert.ok(tiefe('head')>1.36,'Kopf zu dicht am Glas');
        assert.ok(ort('head').sub(ort('hips')).normalize().dot(n)>.96,'Körperachse im Stand');
        for(const s of seiten){
          assert.ok(!v.kletterAnker(s+'hand') && tiefe(s+'hand')>.67,'Hand noch am Glas');
          const f=ort(s+'foot');
          if(!fix[s])fix[s]=f;
          assert.ok(f.distanceTo(fix[s])<.006,'Standfuß wandert');
          assert.ok(Math.abs(tiefe(s+'foot')-.104)<.009,'Ferse');
          assert.ok(Math.abs(tiefe(s+'toebase')-.043)<.012,'Ballen');
        }
      }
      for(let i=0;i<.9*hz;i++)frame('griff');
      assert.ok(seiten.every(s=>v.kletterAnker(s+'hand')),'beide Hände greifen wieder');
    }
  });
  test('Schritte aufwärts und quer, erneuter Stand und Rückkehr zum Griff, '+hz+' Hz',()=>{
    for (const [hoch,quer] of [[10.4,0],[0,10.4],[0,-10.4],[7,7]]) {
      const {frame,v,tiefe,ort,p}=fassade(hz,V(0,0,1));
      const F=V(quer,hoch,0).normalize(),kontakte={},zahl={left:0,right:0};
      let max=-Infinity,min=Infinity;
      for(let i=0;i<hz*.6;i++)frame('stand');
      for(let i=0;i<hz*1.9;i++){
        frame('lauf',hoch,quer);
        if(i<.5*hz) continue;
        assert.equal(v.laufStand().clip,'sprint_lang');
        const rumpf=ort('head').sub(ort('hips'));
        assert.ok(rumpf.z>.27 && rumpf.dot(F)>.14,'Kopf zeigt aus der Wand in Laufrichtung');
        const diff=ort('lefthand').sub(ort('righthand')).dot(F);
        max=Math.max(max,diff);min=Math.min(min,diff);
        for(const s of seiten){
          assert.ok(tiefe(s+'hand')>.35,'Hand an der Fassade');
          const fuss=ort(s+'foot');
          const winkel=ort(s+'leg').sub(fuss).angleTo(ort(s+'toebase').sub(fuss));
          assert.ok(winkel>75*Math.PI/180,'Fuß klappt an das Schienbein');
          if(!v.bodenWand[s]){kontakte[s]=null;continue;}
          if(!kontakte[s]){kontakte[s]=fuss;zahl[s]++;}
          assert.ok(fuss.distanceTo(kontakte[s])<.016,'Fuß rutscht beim Abdruck');
        }
      }
      assert.ok(zahl.left>=3 && zahl.right>=3,'beide Beine tragen');
      assert.ok(max>.36 && min<-.36,'Arme schwingen nicht mit');
      const halt=p.pos.clone();
      for(let i=0;i<hz*.6;i++)frame('stand');
      assert.ok(p.pos.equals(halt) && tiefe('head')>1.35,'Wandstand nach Sprint');
      for(let i=0;i<hz*.8;i++)frame('griff',2.6);
      assert.ok(tiefe('head')<.55 && !v.wandWechsel.von,'zurück zum Klettern');
    }
  });
}

test('Kopf und Griffe führen seitlich und schräg an allen vier Häuserseiten',()=>{
  for(const n of [V(1,0,0),V(-1,0,0),V(0,0,1),V(0,0,-1)]){
    const {frame,ort,tiefe}=fassade(60,n);
    const rechts=V(0,1,0).cross(n);
    for(let i=0;i<45;i++)frame('griff',2.6);
    for(const [hoch,quer] of [[0,2.6],[0,-2.6],[1.84,1.84],[1.84,-1.84]]){
      const vor=V(0,hoch,0).addScaledVector(rechts,quer).normalize();
      for(let i=0;i<67;i++){
        frame('griff',hoch,quer);
        if(i<39)continue;
        const abstand=k=>ort(k).sub(ort('hips')).dot(vor);
        assert.ok(abstand('head')>.42,'Kopf in Bewegungsrichtung');
        for(const s of seiten){
          // Beim Aufstieg zieht der Kletterer die Knie näher an die Brust.
          assert.ok(abstand(s+'hand')>(hoch ? .29 : .49),'Hand nicht vor der Hüfte');
          assert.ok(abstand(s+'foot')<(hoch ? -.18 : -.36),'Fuß nicht hinter der Hüfte');
        }
      }
    }
    for(const dir of [-1,1]){
      for(let i=0;i<39;i++)frame('lauf',0,10.4*dir);
      const rumpf=ort('head').sub(ort('hips'));
      assert.ok(dir*rumpf.dot(rechts)>.34 && rumpf.dot(n)>.27,'Sprint in Laufrichtung');
      assert.ok(seiten.every(s=>tiefe(s+'hand')>.35),'Freie Hände im Sprint');
    }
  }
});
