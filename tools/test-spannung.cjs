'use strict';
// Echte Skelett- und Kontaktlöser. Die Messung erfolgt relativ zum bewegten Zug bzw. Träger.
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {runtime,model,loadClip,THREE:T}=require('./animation-test-runtime.cjs');
const r=runtime(),{V3:V,clamp:klemm}=r.env, env={window:{THREE:T},THREE:T};
const weich=x=>klemm(x,0,1)**2*(3-2*klemm(x,0,1));
r.run(r.source.slice(r.source.indexOf('const bewegungsPosen ='),r.source.indexOf('function netzUebergang(')));
// Die Handformen lädt jetzt die gemeinsame Laufzeit für alle Rig-Tests.
const pose=r.run('bewegungsPose');
const ctx=new Proxy({}, {get:(obj,key)=>obj[key]||(()=>({addColorStop(){}}))});
env.document={createElement:()=>({getContext:()=>ctx})};
for(const f of ['film','introbuch','karosse','wagen','city-visuals','nachtlinie'])
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'..',f+'.js'),'utf8'),env);
const F=env.window.CITY_FILM(T,{player:{pos:V()},enemies:[],SFX:{}});
env.window.CITY_INTROBUCH.setzeHaltung(F.HALTUNG);
const B=env.window.CITY_INTROBUCH(T,{V,klemm,weich}),scene=new T.Scene(), set=B.aufbau({szene:scene});
const hero=id=>r.env.makeGlbVisual(model([loadClip('idle')],id==='haupt'?'hero':'held-'+id));
const ort=(v,n)=>v.knochen[n].getWorldPosition(V());
function bild(n,v,t){
  const Z=B.szenen.find(z=>t<z.bis),A={t,B,Z,figs:{[n]:v}};
  pose(v).reset();Z.stellt[n](v,t-Z.ab,A);
  set.bild(A,new Set([v]));set.nachPose(A);return B.route(t);
}
test('Fünf unterschiedliche Stände. Das Gewicht wechselt bei ruhenden Füßen',()=>{
  const breiten=new Set();
  for(const id of ['haupt','sehne','kobalt','basalt','orkan']){
    const v=hero(id);v.root.position.set(45,15,-18);v.root.rotation.y=1.1;
    const f=[];let bewegung=0,start;
    for(let i=0;i<88;i++){
      pose(v).reset();v.poseBereit(1,i*.069,id);
      const hip=ort(v,'hips');start??=hip;bewegung=Math.max(bewegung,start.distanceTo(hip));
      for(const [j,n] of ['leftfoot','rightfoot'].entries()){
        const q=ort(v,n);f[j]??=q;assert.ok(q.distanceTo(f[j])<.002,id+' '+n);
      }
    }
    assert.ok(bewegung>.008&&bewegung<.05,id);
    breiten.add(f[0].distanceTo(f[1]).toFixed(3));
  }
  assert.equal(breiten.size,5);
});
for(const hz of [30,60,120]){
  test('Anprall, Netzspannung und Brückenhub bei '+hz+' Hz',()=>{
    const k=hero('kobalt'),s=hero('haupt'),b=hero('basalt');
    let schub=0,hub=0,schritt=0;
    for(let i=0;i<1.38*hz;i++){
      const t=21+i/hz, r=bild('kobalt',k,t);
      for(const [n,j] of [['lefthand',-1],['righthand',1]])
        assert.ok(ort(k,n).distanceTo(V(r.b-.152,B.hoehe+1.183,r.z+.283*j))<.007,n+' '+t);
      schub=Math.max(schub,r.stoss);
    }
    for(let i=0;i<4.7*hz;i++){
      const t=24.2+i/hz, r=bild('salto',s,t);
      assert.ok(ort(s,'leftfoot').distanceTo(V(r.a+.294,B.hoehe+.212,-1.144))<.005,'Stützbein '+t);
      if(t>27.76&&t<28.04)schritt=Math.max(schritt,ort(s,'rightfoot').y-B.hoehe-.213);
    }
    for(let i=0;i<3.51*hz;i++){
      const t=43.45+i/hz, r=bild('basalt',b,t);
      for(const [n,j] of [['lefthand',1],['righthand',-1]])
        assert.ok(ort(b,n).distanceTo(V(-5+j*.296,B.hoehe+r.hub-1.789,-7.062))<.006,n+' '+t);
      hub=Math.max(hub,r.druckHoehe);
    }
    assert.ok(schub>.97&&hub>1.75&&schritt>.071);
  });
}
test('Basalt gibt das Gewicht erst an die Stützen ab und sinkt danach in die Knie',()=>{
  const b=hero('basalt');
  bild('basalt',b,52.51);
  const h=ort(b,'hips').y,l=ort(b,'lefthand').y,r=ort(b,'righthand').y;
  bild('basalt',b,52.63);
  assert.ok(ort(b,'lefthand').y<l-.05&&Math.abs(ort(b,'righthand').y-r)<.007);
  bild('basalt',b,53.18);
  assert.ok(ort(b,'hips').y<h-.21&&ort(b,'righthand').y<r-.7);
});
test('Sehne löst nach vollem Auszug aus und greift in der Nahaufnahme keinen zweiten Pfeil',()=>{
  const b=t=>{const z=B.szenen.find(z=>t<z.bis);return z.bogen(t-z.ab)};
  assert.ok(b(40).spann<b(40.9).spann&&b(47.32).spann===1);
  assert.ok(!b(47.32).los&&b(47.37).los&&b(47.44).nachhalten&&!b(47.45).frei&&b(47.52).frei);
});
test('Bremsen und erneuter Antritt mit einer anderen Beinlänge behalten endliche Posen',()=>{
  const L={ph:0,bein:0},p=V(0,0,0);
  for(const id of ['haupt','basalt']){
    const v=hero(id),schritt={},vorher=L.bein;
    if(id==='basalt'){v.root.scale.multiplyScalar(1.05);v.root.updateMatrixWorld(true);}
    for(let i=0;i<66;i++){
      pose(v).reset();v.root.position.copy(p);
      if(i<30){v.laufSchritt(L,p,0,11,1,1,1/60,.1);v.laufArme(11,1/60,.1,id);}
      else v.bremsStand(p,0,(i-30)/35,1,1,0,schritt,id);
      p.z+=11/60*(i<30?1:Math.exp(-(i-30)*.095));
      for(const n of ['hips','leftfoot','rightfoot','righthand','lefthand'])
        assert.ok(ort(v,n).toArray().every(Number.isFinite));
    }
    if(vorher)assert.ok(Math.abs(L.bein-vorher)>.02);
    assert.equal(L.figur,v);assert.ok(schritt.left&&schritt.right);
  }
});

test('Miras linke Hand bleibt auch am bewegten Bremshebel',()=>{
  const mira=r.env.makeGlbVisual(model([loadClip('idle')],'civilian2'));
  mira.modell='civilian2';
  for(const [a,b] of [[5.12,7.52],[29,30.4],[8,9]]){
   for(let t=a;t<b;t+=1/60){
    const z=bild('mira',mira,t);
    mira.root.updateMatrixWorld(true);
    const x=mira.netzGriff('L',V());
    const ease=(a,b,t)=>weich((t-a)/(b-a));
    const w=.123*ease(5.45,6.04,t)+.81*ease(28.17,28.76,t)-.114*ease(28.76,28.94,t)+.109*ease(28.96,29.21,t);
    const target=V(z.a-1.024-.219*Math.sin(w),B.hoehe+.811+.219*Math.cos(w),-1.694);
    assert.ok(x.distanceTo(target)<.002, 'Griff verrutscht bei '+t+' s');
   }
  }
});
