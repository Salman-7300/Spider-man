const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
for(let i=1;i<=8;i++)test('Zivilist '+i+' – 52 lokale Gesichtsposen',()=>{
 const raw=fs.readFileSync(path.resolve(__dirname,'../assets/civilian'+(i===1?'':i)+'.glb')),n=raw.readUInt32LE(12);
 const j=JSON.parse(raw.subarray(20,20+n)),m=j.meshes.find(m=>m.name==='Body'),pr=m.primitives[0];
 assert.deepEqual(m.extras.targetNames.slice(0,4),['Smile','Concern','Speak','BrowRaise']);
 assert.equal(new Set(m.extras.targetNames).size,52);assert.equal(pr.targets.length,52);assert.deepEqual(m.weights,Array(52).fill(0));
 const get=(i,K,n)=>new K(raw.buffer,raw.byteOffset+28+j.bufferViews[i].byteOffset+raw.readUInt32LE(12),n);
 for(const t of pr.targets){
   const a=j.accessors[t.POSITION], s=a.sparse;
   assert.equal(a.count,j.accessors[pr.attributes.POSITION].count);
   const id=get(s.indices.bufferView,Uint16Array,s.count),val=get(s.values.bufferView,Float32Array,s.count*3);
   assert.ok(id.every((v,k)=>v<a.count&&(!k||id[k-1]<v)));
   assert.ok(val.every(x=>Number.isFinite(x)&&Math.abs(x)<.012));
   assert.ok(s.count>5&&s.count<a.count*.32);
 }
});
