const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
global.THREE=require('three');global.window=global;global.self=global;
require('../lib/GLTFLoader.js');
test('Alle acht Köpfe mit dem GLTFLoader des Spiels und 24 Mimikformen laden',async()=>{
 for(let i=1;i<=8;i++){
  const l=new THREE.GLTFLoader();
  l.register(()=>({name:'ohneBilddecoder',loadTexture(){return Promise.resolve(new THREE.Texture())}}));
  const b=fs.readFileSync(path.join(__dirname,'../assets/civilian'+(i===1?'':i)+'.glb'));
  const model=await new Promise((ok,fail)=>l.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'',ok,fail));
  const m=model.scene.getObjectByName('Body');assert.equal(m.morphTargetInfluences.length,24);
  for(const a of m.geometry.morphAttributes.position)assert.ok(a.array.every(Number.isFinite));
 }
});
