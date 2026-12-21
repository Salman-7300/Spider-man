'use strict';
// Echte Skelett- und Fingerknochen aus dem Spiel. Die Tests im Browser
// prüfen zusätzlich, wo das gezeichnete Netz an diesem Rig endet.
const test=require('node:test');
const assert=require('node:assert/strict');
const {runtime, THREE}=require('./animation-test-runtime.cjs');

const varianten=['vorwaerts','rueckwaerts','seitlich','schraube'];
function laden(){
  const r=runtime();
  const v=r.makeVisual(['idle','fall','land','schwungbogen','schwung2','jump']);
  const p=r.env.player;
  const ort=name=>v.knochen[name].getWorldPosition(new THREE.Vector3());
  for(const [anfang,ende] of [['schwungGriff','startSwing'],['schwungKunst','stopSwing']]){
    const a=r.source.indexOf('function '+anfang+'('), b=r.source.indexOf('function '+ende+'(',a);
    assert.ok(a>0 && b>a);
    r.run(r.source.slice(a,b));
  }
  return {r,v,p,ort};
}

test('Vier verschiedene Saltos, kein Verbrauch einer Variante bei zu geringer Höhe',()=>{
  const {r,p,v}=laden();
  Object.assign(r.env,{heroVisual:v,groundY:()=>0,megaOberkante:()=>0});
  r.env.CFG.gravity=30;
  p.vel.set(0,5,20);
  for(const art of [...varianten,varianten[0]]){
    Object.assign(p,{luftDreh:null,luftSalto:0,saltoCd:0,kurveGlatt:-.8});
    p.pos.y=2;
    assert.equal(r.env.schwungKunst(7,'L'),0);
    p.pos.y=25;
    assert.ok(r.env.schwungKunst(7,'L')>.8);
    assert.equal(p.luftDreh.art,art);
    assert.equal(p.luftDreh.seite,-1);
    assert.equal(r.env.schwungKunst(7,'L'),0);
  }
});

test('Saltoachsen unterscheiden sich am Körper und enden offen in Flugrichtung',()=>{
  const {v,p,ort}=laden();
  p.pos.set(8,21,-4);
  p.vel.set(0,3,20);
  const anfang=p.pos.clone(),tempo=p.vel.clone();
  for(const hz of [30,60,120])for(const art of varianten){
    let vorher,weg=0,alt;
    const seite=hz===60?-1:1;
    for(let i=0;i<=hz;i++){
      v.play('air',{speed:10},1/hz);
      v.poseFreiflug({seite,dauer:1,art},1-i/hz,0,20);
      const q=v.knochen.hips.getWorldQuaternion(new THREE.Quaternion());
      const rumpf=ort('head').sub(ort('hips')).normalize();
      const quer=ort('leftarm').sub(ort('rightarm')).normalize();
      const glieder=['lefthand','righthand','leftfoot','rightfoot'].map(ort);
      if(i){
        const winkel=q.angleTo(vorher);
        assert.ok(winkel*hz<16,art+' dreht zu schnell');
        weg+=winkel;
        glieder.forEach((g,j)=>assert.ok(g.distanceTo(alt[j])*hz<13,art+' ruckt'));
      }
      if(i===Math.round(hz/4)){
        if(art==='vorwaerts')assert.ok(rumpf.z>.8);
        if(art==='rueckwaerts')assert.ok(rumpf.z<-.28);
        if(art==='seitlich')assert.ok(rumpf.x*seite<-.6);
      }
      if(i===hz/2){
        assert.ok(rumpf.y<-.6);
        if(art==='schraube')assert.ok(Math.abs(quer.z)>.65);
      }
      vorher=q;alt=glieder;
      if(i===hz)assert.ok(rumpf.y>.85 && quer.x>.94);
    }
    assert.ok(weg>5.85 && weg<(art==='schraube'?10:7.3));
    assert.ok(p.pos.equals(anfang) && p.vel.equals(tempo));
  }
});

test('Beide Greifrichtungen bei 30, 60 und 120 Hz, ohne loszulassen oder die Fäuste zu verschmelzen',()=>{
  const {r,v,p,ort}=laden();
  const punkt=h=>v.netzGriff(h,new THREE.Vector3());
  for(const hz of [30,60,120])for(const hand of ['L','R']){
    const s=p.swing={t:0,hand,spannung:1,anchor:new THREE.Vector3(1,23,1)};
    let gemeinsam=0,wechsel=0;
    for(let i=0;i<1.45*hz;i++){
      s.t=i/hz;
      const vor=s.hand;
      const plan=r.env.schwungGriff(s,23,.1);
      assert.equal(Math.max(plan.links,plan.rechts),1);
      v.play('swing',{speed:23,bogen:.1},1/hz);
      v.poseSchwung(s.anchor,s.hand,s.t,.1,0,!!plan.unten,1,1,23,0,1,plan);
      v.root.updateMatrixWorld(true);
      if(s.hand!==vor)wechsel++;
      if(plan.unten){
        gemeinsam++;
        const oben=punkt(plan.oben),unten=punkt(plan.unten);
        const tau=s.anchor.clone().sub(unten).normalize();
        const diff=oben.sub(unten),hoch=diff.dot(tau);
        assert.ok(hoch>.08 && hoch<.225);
        assert.ok(diff.addScaledVector(tau,-hoch).length()<.07);
      }
      if(s.t>.25){
        const k=(s.hand==='L'?'left':'right')+'hand';
        assert.ok(ort(k+'middle3').distanceTo(ort(k))<.13,'Finger um das Netz schließen');
        assert.ok(punkt(s.hand).distanceTo(ort(k))>.075,'Griff zu nah am Handgelenk');
      }
    }
    assert.ok(gemeinsam/hz>.08);
    assert.equal(wechsel,1);
    assert.notEqual(s.hand,hand);
  }
});

test('Bei ausbleibendem Kontakt kehrt der freie Arm zurück, ohne das Netz umzuhängen',()=>{
  const {r}=laden();
  const s={hand:'R',spannung:1};
  for(let i=0;i<180;i++){
    s.t=i/60;
    const g=r.env.schwungGriff(s,23,0);
    assert.equal(g.oben,'R');
    assert.equal(g.unten,null);
  }
  assert.equal(s.griff.links,0);
});

test('Bei schrägem Zug bleiben die Hände getrennt und beide Arme vor dem Kopf frei',()=>{
  const {r,v,p,ort}=laden();
  const abstand=(a,b,c)=>new THREE.Line3(a,b).closestPointToPoint(c,true,new THREE.Vector3()).distanceTo(c);
  for(const hz of [30,60,120])for(const x of [-18,0,18])
    for(const y of [10,33])for(const z of [-20,0,20])for(const hand of ['L','R']){
      const s=p.swing={t:0,spannung:1,hand,anchor:new THREE.Vector3(x,y,z)};
      const tilt=Math.atan2(z,y)*.66;
      v.root.rotation.set(tilt,0,x*.007);
      for(let i=0;i<1.6*hz;i++){
        s.t=i/hz;
        const b=.25*Math.sin(s.t*4.3);
        const plan=r.env.schwungGriff(s,23,b);
        v.play('swing',{speed:25,bogen:b},1/hz);
        v.poseSchwung(s.anchor,s.hand,s.t,b,tilt,!!plan.unten,1,1,23,x/20,1,plan);
        v.root.updateMatrixWorld(true);
        const links=v.netzGriff('L',new THREE.Vector3());
        const rechts=v.netzGriff('R',new THREE.Vector3());
        assert.ok(links.distanceTo(rechts)>.075,'Griffabstand bei '+[hz,x,y,z,hand,i]);
        // Am sichtbaren Kopf gemessene Mitte. Auch die Teilstücke
        // zwischen den Gelenken prüfen, insbesondere die Unterarme.
        const mitte=new THREE.Vector3(0,.08,.04).applyQuaternion(
          v.knochen.head.getWorldQuaternion(new THREE.Quaternion())).add(ort('head'));
        for(const arm of ['left','right']){
          const ell=ort(arm+'forearm'),wrist=ort(arm+'hand');
          const frei=Math.min(abstand(ort(arm+'arm'),ell,mitte),abstand(ell,wrist,mitte),
            abstand(wrist,arm==='left'?links:rechts,mitte));
          assert.ok(frei>.14,'Kopfkontakt bei '+[hz,x,y,z,hand,i,arm,frei]);
        }
      }
      assert.notEqual(s.hand,hand,'Übergabe fehlt bei '+[hz,x,y,z,hand]);
    }
});
