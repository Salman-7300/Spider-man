'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const T=require('../lib/three.min.js');
const lies=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const env={window:{}};
vm.runInNewContext(lies('facetten.js'),env);
const werk=()=>env.window.CITY_FACETTEN(T);

function leib(name,material) {
  const mesh=new T.SkinnedMesh(new T.BoxGeometry(.15,.16,.17),material);
  mesh.name=name; mesh.geometry.translate(0,1.58,0);
  return mesh;
}
function figur(m) {
  const root=new T.Group(), knochen={head:new T.Bone(),neck:new T.Bone(),spine2:new T.Bone()};
  root.add(leib('Body',m),leib('Hair',m),leib('Eyes',m),knochen.head);
  return {root,knochen,modell:'civilian2'};
}

test('Gesicht und Haar gehören der einzelnen Person. Der Stoffshader bleibt erhalten',()=>{
  const F=werk(), m=new T.MeshStandardMaterial(), a=figur(m), b=figur(m);
  m.onBeforeCompile=sh=>{sh.alteFarbe=true;};
  F.passant(a,0); F.passant(b,1);
  assert.notEqual(a.mimik.versatz,b.mimik.versatz);
  const x=a.root.children[1], y=b.root.children[1], orig=x.material;
  assert.notEqual(x.material,m);
  assert.notEqual(x.material,y.material);
  assert.equal(x.material.customProgramCacheKey(),y.material.customProgramCacheKey());
  F.passant(a,9);
  assert.equal(x.material,orig);
  const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
  x.material.onBeforeCompile(shader);
  F.bild(7.5,'mittel',[]);
  assert.equal(shader.alteFarbe,true); assert.equal(shader.uniforms.csZeit.value,7.5);
  assert.ok(Math.abs(shader.uniforms.csGesicht.value.x-1.58)<1e-5);
});

test('Keine doppelte Kopfdrehung bei Standbild. Ein nachfolgender Blick aufs Handy bleibt erhalten',()=>{
  const F=werk(),v=figur(new T.MeshStandardMaterial()),q=v.knochen.head.quaternion;
  F.passant(v,13);
  const alt=q.clone();
  for(let i=0;i<600;i++){
    F.alltag(v,4,'idle');
    assert.ok(q.angleTo(alt)>.00001);
    F.zurueck(v);
    assert.ok(q.equals(alt));
  }
  F.alltag(v,4,'walk');
  v.knochen.head.rotation.x=.65;
  const handy=q.clone(); F.zurueck(v); F.alltag(v,6,'telefon');
  assert.ok(q.equals(handy));
});

test('Kampfspuren folgen dem jeweiligen Schaden und verschwinden nach Heilung',()=>{
  const F=werk(), m=new T.MeshStandardMaterial();
  function bauen() {
    const v={eigenerKoerper:'rolle',modell:'g_brecher',root:new T.Group()};
    v.root.add(leib('Anzug',m)); F.gegner(v,{}); return {visual:v,hp:100,hpMax:100};
  }
  const a=bauen(),b=bauen();
  a.hp=25; F.bild(1,'mittel',[a,b]);
  assert.equal(a.visual.profil.daten.w,.75);assert.equal(b.visual.profil.daten.w,0);
  assert.notEqual(a.visual.profil.daten.x,b.visual.profil.daten.x);
  assert.notEqual(a.visual.root.children[0].material,b.visual.root.children[0].material);
  a.hp=-40; F.bild(2,'hoch',[a,b]); assert.equal(a.visual.profil.daten.w,1);
  a.hp=150; F.bild(3,'hoch',[a,b]); assert.equal(a.visual.profil.daten.w,0);
  assert.equal(a.hp,150);
});

test('Ohne passende Kopfteile bleibt die Maske vollständig',()=>{
  const F=werk(), m=new T.MeshStandardMaterial(), v=figur(m);
  v.modell='g_schlaeger';v.eigenerKoerper='rolle';
  const mantel=leib('Anzug',m);
  mantel.bind(new T.Skeleton([v.knochen.head]));
  const geo=mantel.geometry;
  v.root.add(mantel);F.gegner(v,{});
  assert.equal(v.profil.frei,false);assert.equal(mantel.geometry,geo);
  assert.equal(v.knochen.head.children.length,0);
});

test('Zwei Fußkontakte auf Dachhöhe. An der Kante und im Sprung lösen sie sich einzeln',()=>{
  const g=lies('game.js'),start=g.indexOf('const FLECK_MAX ='),end=g.indexOf('function baueFlecken()',start);
  const a=g.indexOf('function updateFlecken()'),b=g.indexOf('\n}',a)+2;
  const root=new T.Group(),knochen={};
  root.position.set(0,28.031,0);
  for(const s of ['left','right']){
    const fuss=knochen[s+'foot']=new T.Bone(),zeh=knochen[s+'toebase']=new T.Bone();
    root.add(fuss);fuss.add(zeh);
    fuss.position.set(s==='left'?.17:-.17,.109,0); zeh.position.set(0,-.059,.13);
  }
  const fleckMesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(),96);
  fleckMesh.geometry.setAttribute('csDeckung',new T.InstancedBufferAttribute(new Float32Array(96),1));
  const e={THREE:T,heroVisual:{root,knochen},renderer:{shadowMap:{enabled:false}},player:{pos:root.position},
    fleckMesh,updateWagenFlecken(){},clamp:T.MathUtils.clamp,lerp:T.MathUtils.lerp,
    wechselBoden:()=>28.05,civilians:[],enemies:[]};
  vm.runInNewContext(g.slice(start,end)+g.slice(a,b),e);
  e.updateFlecken();assert.equal(fleckMesh.count,3);
  const mm=new T.Matrix4();fleckMesh.getMatrixAt(1,mm);
  assert.ok(Math.abs(mm.elements[13]-28.071)<.001);assert.ok(mm.elements[12]>.16);
  e.wechselBoden=x=>x<0 ? 0 : 28.05;e.updateFlecken();assert.equal(fleckMesh.count,2);
  knochen.leftfoot.position.y=.57;e.updateFlecken();assert.equal(fleckMesh.count,1);
  root.position.y+=13;e.updateFlecken();assert.equal(fleckMesh.count,0);
});
