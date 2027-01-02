'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../lib/three.min.js'), w={};
const root=path.join(__dirname,'..');
const orig=id=>Uint8Array.from(fs.readFileSync(path.join(root,'assets','form193-'+id+'.bin'))).buffer;
const rollen=['haupt','kobalt','sehne','orkan','basalt'];
vm.runInNewContext(fs.readFileSync(path.join(root,'werkstatt193.js'),'utf8'),{window:w,console});
const {lese,bau}=w.CITY_WERKSTATT;
for(const id of rollen)test('Bindepose und Detailbudget für '+id,()=>{
  const b=orig(id),g=lese(T,b);
  assert.ok(b.byteLength<510000);
  assert.ok(g.index.count / 3 < 13000);
  assert.ok(g.boundingSphere.radius>0 && g.boundingSphere.radius<2);
  const a=g.attributes;
  const joints=new Set();
  for(let i=0;i<a.position.count;i++){
    assert.equal(a.skinWeight.getX(i),1);
    joints.add(a.skinIndex.getX(i));
    assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(a.normal,i).length()-1)<.02);
  }
  assert.ok(joints.size>=12);
});
test('Keine ungültigen Dreiecke oder Knochen an die GPU',()=>{
  const b=orig('haupt');
  assert.throws(()=>lese(T,b.slice(0,100)),/Länge/);
  const d=new DataView(b);
  d.setUint16(b.byteLength-2,65535,true);
  assert.throws(()=>lese(T,b),/Index/);
  d.setUint8(21,77);
  assert.throws(()=>lese(T,b),/Bindung/);
});
function figur(){
  const root=new T.Group(),m=new T.MeshStandardMaterial({map:new T.Texture()});
  m.name='Model001_Material001.eigen';
  const o=new T.SkinnedMesh(new T.BoxGeometry(.4,.2,.3),m);
  const bones=Array.from({length:66},()=>new T.Bone());bones[9].name='mixamorigLeftArm';
  root.visible=false;root.add(o);o.bind(new T.Skeleton(bones));
  return {root,o};
}
test('Wechsel während des Ladens, Cache und ausgeblendete Filmfigur',async()=>{
  let fertig,aufrufe=0;w.fetch=async url=>{
    aufrufe++;const id=url.match(/form193-(\w+)/)[1];
    if(id==='haupt'&&!url.includes('-fern'))await new Promise(r=>fertig=r);
    return {ok:true,arrayBuffer:()=>orig(id)};
  };
  const f=figur(),b=bau(T),v=f.o,original=v.geometry;
  b.anlegen(f,'haupt');const zuerst=f.form193;b.anlegen(f,'haupt');
  const zweites=figur();v.visible=false;f.root.add(zweites.o);
  b.anlegen(f,'kobalt');assert.equal(await f.form193,true);
  fertig();assert.equal(await zuerst,true);f.root.visible=true;
  const sichtbar=[];f.root.traverseVisible(o=>{if(o.userData.lose)sichtbar.push(o.name)});
  assert.deepEqual(sichtbar,['Detail193_kobalt']);
  assert.notEqual(original,v.geometry);
  assert.equal(v.children.length,1);assert.equal(v.children[0].skeleton,v.skeleton);
  const film=figur();b.anlegen(film,'haupt');assert.ok(await film.form193);
  assert.equal(film.o.children[0].geometry,v.children[0].geometry);
  assert.equal(aufrufe,4);
});
test('Fehlende Details lassen das Grundmodell spielbar',async()=>{
  w.fetch=async()=>({ok:false,status:404});
  const f=figur();bau(T).anlegen(f,'orkan');assert.equal(await f.form193,false);
  assert.ok(f.o.visible);assert.equal(f.o.children.length,0);
});
test('Finger schließen zeitversetzt und spiegeln den Daumen',()=>{
  const {runtime,model,loadClip}=require('./animation-test-runtime.cjs');
  const r=runtime();
  function hand(form,w){
    const figur=r.env.makeGlbVisual(model([loadClip('idle')],'hero'));
    for(const s of ['L','R'])figur.handForm(s,form,null,null,w);
    return figur.knochen;
  }
  for(const form of ['seil','zug','bogen','faust']){
    const offen=hand(form,0),mitte=hand(form,.5),zu=hand(form,1);
    const anteil=key=>{
      const dist=b=>offen[key].quaternion.angleTo(b[key].quaternion);
      return dist(mitte)/dist(zu);
    };
    for(const s of ['left','right']){
      const f=anteil(s+'handindex2'),d=anteil(s+'handthumb1');
      assert.ok(d>0 && d<f && f<1);
      assert.ok(Math.abs(anteil(s+'handmiddle2')-f)>.019);
    }
    const l=zu.lefthandthumb1.quaternion,h=zu.righthandthumb1.quaternion;
    assert.ok(l.z*h.z<0);
  }
});

test('Kameraabstand mit Hysterese, Detailbudget und Rückkehr zur Nahaufnahme',async()=>{
  w.fetch=async url=>({ok:true,arrayBuffer:()=>orig(url.match(/form193-([a-z-]+)/)[1])});
  for(const id of rollen){
    const f=figur(),b=bau(T);b.anlegen(f,id);
    assert.ok(await f.form193);const l=f.detail193;
    assert.ok(l.fern.index.count/l.nah.index.count<.34);
    const schritt=(z,film=false)=>{b.abstand(f,new T.Vector3(0,0,z),'hoch',film);return l.mesh.geometry;};
    assert.equal(schritt(1),l.nah);
    assert.equal(schritt(5),l.fern);
    assert.equal(schritt(4.1),l.fern);
    assert.equal(schritt(3.85),l.nah);
    assert.equal(schritt(4.1),l.nah);
    assert.equal(schritt(8,true),l.nah);
    assert.equal(f.o.children.length,1);
  }
});
test('Salto 2.2 bleibt optional und beide Detailstufen binden am selben Rig',async()=>{
  const opt={location:{search:'?salto=22'},fetch:async url=>{
    assert.match(url,/^assets\/salto22(-fern)?\.bin\?/);
    return {ok:true,arrayBuffer:async()=>Uint8Array.from(fs.readFileSync(path.join(root,url.split('?')[0]))).buffer};
  }};
  vm.runInNewContext(fs.readFileSync(path.join(root,'werkstatt193.js'),'utf8'),{window:opt,console,URLSearchParams});
  const w22=opt.CITY_WERKSTATT.bau(T);
  for(const fern of [false,true]){
    const g=await w22.lade('haupt',fern);
    assert.ok(g && g.index.count/3 < (fern?2000:17000));
    assert.ok(g.boundingSphere.radius>0 && g.boundingSphere.radius<2);
    for(const i of g.attributes.skinIndex.array) assert.ok(i<66);
  }
});
