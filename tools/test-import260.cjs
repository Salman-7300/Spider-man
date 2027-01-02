const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
global.THREE=require('three');global.window=global;global.self=global;
require('../lib/GLTFLoader.js');
require("../facetten.js");
test('Alle zwölf Köpfe mit dem GLTFLoader des Spiels und 52 Mimikformen laden',async()=>{
 for(let i=1;i<=12;i++){
  const l=new THREE.GLTFLoader();
  l.register(()=>({name:'ohneBilddecoder',loadTexture(){return Promise.resolve(new THREE.Texture())}}));
  const b=fs.readFileSync(path.join(__dirname,'../assets/civilian'+(i===1?'':i)+'.glb'));
  const model=await new Promise((ok,fail)=>l.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'',ok,fail));
  const m=model.scene.getObjectByName('Body');assert.equal(m.morphTargetInfluences.length,52);
  const F=CITY_FACETTEN(THREE),heads=new Set(),styles=new Set();
  for(let n=0;n<16;n++){
    const root=model.scene.clone(true);
    F.passant({root,modell:'civilian'+(i===1?'':i)},n);
    heads.add(root.getObjectByName('Body').geometry);
    styles.add(root.getObjectByName('Hair').geometry);
  }
  /* Seit 3.12 hat jede Figur eine eigene, gebaute Frisur. Sie wird nicht mehr zu drei Varianten verbogen. */
  for(const [set,count] of [[heads,2],[styles,1]]){
    assert.equal(set.size,count);
    const arrays=[...set].map(g=>g.attributes.position.array);
    for(let i=0;i<count;i++){
      assert.ok(arrays[i].every(Number.isFinite));
      for(let j=0;j<i;j++)assert.ok(arrays[i].some((x,k)=>Math.abs(x-arrays[j][k])>.004));
    }
  }
  for(const a of m.geometry.morphAttributes.position)assert.ok(a.array.every(Number.isFinite));
 }
});
