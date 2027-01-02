'use strict';
// Physik und Skelett getrennt prüfen. Der integrierte Weg vom Klettergriff
// bis zur Landung läuft zusätzlich in tools/pruef/animation-186.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const {runtime, THREE} = require('./animation-test-runtime.cjs');

function figur() {
  const r = runtime();
  r.run(r.source.slice(r.source.indexOf('const standStile='),r.source.indexOf('function bewegungsPose(')));
  const v = r.makeVisual(['idle','fall','land','schwungbogen','jump']);
  const p = r.env.player;
  const ort = k => v.knochen[k].getWorldPosition(new THREE.Vector3());
  return {r, v, p, ort};
}

test('Netzsalto braucht Höhe, Flugzeit und eine freie Bahn einschließlich des nächsten Dachs', () => {
  const {r, v, p} = figur();
  const a = r.source.indexOf('function schwungKunst(');
  const b = r.source.indexOf('function stopSwing(',a);
  assert.ok(a>0 && b>a);
  Object.assign(r.env, {heroVisual:v, groundY:()=>0, megaOberkante:()=>0});
  r.env.CFG.gravity = 30;
  r.run(r.source.slice(a,b));
  const salto = () => r.run("schwungKunst(7,'R')");
  p.vel.set(0,15,20);
  p.pos.set(0,4,0);
  assert.equal(salto(),0);
  p.pos.y=22;
  p.vel.y=-22;
  assert.equal(salto(),0);
  p.vel.y=4;
  r.env.megaOberkante = (x,z) => z>12 ? 21 : 0;
  assert.equal(salto(),0);
  r.env.megaOberkante = (x,z) => z<5 ? 13 : 0;
  p.vel.y=-1;
  const ab=salto();
  assert.ok(ab>=.81 && ab<=1.1);
  assert.equal(p.luftDreh.dauer,ab);
  assert.equal(p.luftDreh.seite,-1);
  assert.equal(salto(),0,'kein zweiter Salto während der Drehung');
});

test('Salto dreht einmal durch, zieht die Knie an und öffnet rechtzeitig bei 30, 60 und 120 Hz', () => {
  for (const hz of [30,60,120]) {
    const {v,p,ort}=figur();
    p.pos.set(8,21,-4);
    p.vel.set(0,3,20);
    const start=p.pos.clone(), dt=1/hz;
    let alt, summe=0;
    for (let i=0;i<=hz;i++) {
      v.play('air',{speed:10},dt);
      v.poseFreiflug({seite:hz===60?-1:1,dauer:1},1-i*dt,0,20);
      const h=ort('head').sub(ort('hips'));
      const winkel=Math.atan2(h.z,h.y);
      if (i>0) {
        const d=Math.atan2(Math.sin(winkel-alt),Math.cos(winkel-alt));
        assert.ok(Math.abs(d)<12*dt,'keine sprunghafte Drehung');
        summe+=d;
      }
      alt=winkel;
      const knie=ort('leftleg').distanceTo(ort('head'));
      if (i===hz/2) assert.ok(knie>.21 && knie<.4);
      if (i===hz) assert.ok(knie>.78);
      assert.ok(p.pos.equals(start),'keine Verschiebung der Physik');
    }
    assert.ok(summe>Math.PI*2-.08 && summe<Math.PI*2+.92);
  }
});

test('Drei-Punkt-Landung hält Faust, Knie und Fuß am Aufsetzpunkt, auch auf einem gedrehten Dach', () => {
  const {v,p,ort}=figur();
  const a={dauer:.84,kraft:.91,gross:true,winkel:1.26,ort:p.pos.set(-13,24,7).clone()};
  let faust,fuss;
  for(let i=0;i<51;i++){
    a.t=i/60;
    v.play('land',{speed:0},1/60);
    v.poseAufprall(a);
    for(const k of ['lefttoe_end','righttoe_end','rightleg','righthand'])
      assert.ok(ort(k).y>=a.ort.y,k+' unter dem Boden');
    if(i>=11 && i<=21) {
      faust ||= ort('righthand');
      fuss ||= ort('leftfoot');
      assert.ok(faust.y-a.ort.y<.15 && ort('rightleg').y-a.ort.y<.14);
      assert.ok(ort('righthand').distanceTo(faust)<.006);
      assert.ok(ort('leftfoot').distanceTo(fuss)<.006);
      assert.ok(ort('hips').y-a.ort.y<.46);
    }
    assert.ok(p.pos.equals(a.ort));
  }
  assert.ok(ort('hips').y-a.ort.y>.83);
  a.t=.22; a.gross=false; a.kraft=.12;
  v.poseAufprall(a);
  assert.ok(ort('righthand').y-a.ort.y>.4);
  assert.ok(ort('hips').y-a.ort.y>.56);
});

test('Fünf individuelle Landungen auf derselben Fläche ohne Versatz der Spielfigur',()=>{
  const posen=new Set();
  for(const id of ['haupt','sehne','basalt','kobalt','orkan']){
    const {v,p,ort}=figur();
    const a={dauer:.84,kraft:.91,gross:true,winkel:-.73,ort:p.pos.set(15,26,-8).clone()};
    for(let i=0;i<=50;i++){
      a.t=i/60;
      v.play('land',{speed:0},1/60);
      v.poseAufprall(a,id);
      for(const k of ['lefttoe_end','righttoe_end','rightleg','righthand']){
        const hoehe=ort(k).y-a.ort.y;
        assert.ok(hoehe>=0,id+' '+k+' / '+hoehe);
      }
      if(i===14)posen.add(ort('hips').toArray().map(x=>x.toFixed(3)).join(','));
      assert.ok(p.pos.equals(a.ort));
    }
  }
  assert.equal(posen.size,5);
});
