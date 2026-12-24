'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {runtime, THREE}=require('./animation-test-runtime.cjs');
const source=fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8').replace(/\r\n/g,'\n');
const V=(...xyz)=>new THREE.Vector3(...xyz);
function part(a,b){
  const i=source.indexOf(a), j=source.indexOf(b,i+1);
  assert.ok(i>=0 && j>i,a);
  return source.slice(i,j);
}

// Gleicher Aufbau wie beim Fehler in 1.6. Nur der Beobachter für das
// Stützsignal wird injiziert. Die Berechnung der Kontakte bleibt unverändert.
function wall(hz) {
  const r=runtime(source.replace('climbMotion.aktiv = true;','climbMotion.aktiv = true; this.inspectClimb=climbMotion;'));
  const v=r.makeVisual(['idle','kriechen','run']),plane=-63,dt=1/hz;
  const center=V(0,20,plane+.282);
  v.root.rotation.y=Math.PI;
  const pos=name=>v.knochen[name].getWorldPosition(V());
  function step(x,y,luft=18){
    const vel=V(x,y,0);
    center.addScaledVector(vel,dt);
    v.root.position.copy(center);r.env.player.pos.copy(center);
    v.play('climb',{wandModus:'kriechen',wandKriechen:true,wandKontakt:true,tempo:vel.length(),speed:0},dt);
    v.wandKriechen(1,.30,0,false,true,dt);
    v.root.position.z+=plane+.282-pos('hips').z;
    v.poseWandKontakt(0,1,plane,vel,dt,1,{luft});
    return v.inspectClimb;
  }
  return {step,pos};
}

for(const hz of [30,60,120]){
  test('Durchgehend ein Stützpunkt beim Queren und Aufstieg mit '+hz+' Hz',()=>{
    for(const dir of [-1,0,1]){
      const {step}=wall(hz);
      for(let i=0;i<11*hz;i++){
        const m=step(dir*2.6,dir===0?2.6:0);
        if(i<hz)continue;
        assert.equal(m.kontakte.size,4);
        assert.ok([...m.kontakte.values()].some(g=>g.traegt),'fehlender Halt bei '+dir+' in Schritt '+i);
      }
    }
  });
  test('Beim seitlichen Stopp bleiben die Kontakte in Körperrichtung versetzt, '+hz+' Hz',()=>{
    const {step,pos}=wall(hz);
    for(let i=0;i<8;i++){
      for(let n=0;n<hz*(.6+.05*i);n++)step(i%2?-2.6:2.6,0);
      for(let n=0;n<hz*.95;n++)step(0,0);
      const hip=pos('hips'),lh=pos('lefthand'),rh=pos('righthand');
      const lf=pos('leftfoot'),rf=pos('rightfoot');
      // Die Längsachse verläuft jetzt parallel zur gewählten Laufrichtung.
      const dir=i%2 ? -1 : 1;
      assert.ok((pos('head').x-hip.x)*dir>.38);
      assert.ok((lh.y-hip.y)*(rh.y-hip.y)<0);
      assert.ok(Math.abs(lh.x-rh.x)>.21);
      assert.ok(Math.abs(lf.y-rf.y)>.3 && Math.abs(lf.y-rf.y)<.61);
      assert.ok(Math.abs(lf.x-rf.x)>.19);
      step(0,0);assert.ok(lh.distanceTo(pos('lefthand'))<.009);
    }
  });
  test('Kurzes Abwärts, hoher Abstieg, Rückkehr und Bodennähe bei '+hz+' Hz',()=>{
    const {step,pos}=wall(hz);
    const hoch=()=>pos('head').y-pos('hips').y;
    const move=(t,v,h)=>{for(let i=0;i<t*hz;i++)step(0,v,h);};
    move(.15,-2.6,10);assert.ok(hoch()>.25);
    move(.94,-2.6,10);assert.ok(hoch()<-.34);
    move(.85,2.6,7);assert.ok(hoch()>.34);
    move(1,-2.6,3);assert.ok(hoch()>.34);
  });
}

test('Beide Seilenden, Pylone und tiefster Punkt stimmen mit der Brückengeometrie überein',()=>{
  const env={BR_X0:181,BR_X1:334,BR_HOCH:.3,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),lerp:(x,y,t)=>x+(y-x)*t};
  vm.runInNewContext(part('const PYL_X =','const PYL_LUECKE'),env);
  for(const [x,y] of [[181,1.2],[225,39],[255,11],[285,39],[334,1.2]]){
    assert.ok(Math.abs(env.tragseilHoehe(x)-y)<.00001);
  }
});

test('Licht, Himmel und Dunst sind im Tageslauf bei Sonne und Regen stetig, auch über Mitternacht',()=>{
  const light=()=>({color:new THREE.Color(),groundColor:new THREE.Color(),position:V()});
  const env={THREE,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),lerp:(x,y,t)=>x+(y-x)*t,
    player:{pos:V(0,20,0)},sun:light(),himmel:light(),untenLicht:light(),imKitHaus:()=>false,biLichtSetzen:()=>{},
    scene:{background:new THREE.Color(),fog:light()},CITY_LOOK:null,FOG_FERN_MAX:550,REGEN:{staerke:0},window:{},metropole:null,GLANZ:null,glanzTakt:()=>{}};
  vm.runInNewContext(part('const SAUM_NACHT=', 'if (typeof window !== "undefined") window.__setzeZeit')+
    part('function updateTagNacht(dt)', 'function canvasTex(')+
    'this.tag=TAG;this.sonne=SONNENSCHEIBE;',env);
  const c=()=>[...env.scene.background.toArray(),...env.scene.fog.color.toArray(),...env.sonne.toArray(),env.sun.intensity,env.himmel.intensity,env.tag.fenster,env.tag.laternen];
  for(const rain of [0,.9]){
    env.REGEN.staerke=rain;env.tag.zeit=0;env.updateTagNacht(0);
    const start=c();let prev=start;
    for(let i=1;i<=3600;i++){
      env.updateTagNacht(env.tag.dauer/3600);
      const frame=c();
      for(let j=0;j<frame.length;j++)assert.ok(Math.abs(frame[j]-prev[j])<.025,'Zeitschritt '+i+', Kanal '+j);
      if(i===1800)assert.ok(env.sonne.y>.9 && env.tag.laternen<.001);
      prev=frame;
    }
    assert.ok(start.every((v,i)=>Math.abs(v-prev[i])<1e-8));
  }
});
