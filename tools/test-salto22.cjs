const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const glb=name=>{
 const b=fs.readFileSync(__dirname+'/../assets/'+name+'.glb'),n=b.readUInt32LE(12);
 return [JSON.parse(b.subarray(20,20+n)),b.subarray(n+28)];
};
test('Nachtfaden – alle 30 Fingerglieder tragen die Haut, dieselbe Bindepose',()=>{
 const [g,b]=glb('salto22'),[old,orig]=glb('hero');
 const bones=g=>g.skins[0].joints.map(i=>g.nodes[i].name);
 assert.deepEqual(bones(g),bones(old));
 const data=(g,b,i)=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView];return b.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)};
 assert.deepEqual(data(g,b,g.skins[0].inverseBindMatrices),data(old,orig,old.skins[0].inverseBindMatrices));
 const at=g.meshes[0].primitives[0].attributes,j=data(g,b,at.JOINTS_0),w=data(g,b,at.WEIGHTS_0);
 const max=new Array(66).fill(0);
 for(let i=0;i<j.length;i+=4){
   assert.equal(w[i]+w[i+1]+w[i+2]+w[i+3],255);
   for(let k=i;k<i+4;k++){assert.ok(j[k]<66);max[j[k]]=Math.max(max[j[k]],w[k]);}
 }
 const finger=bones(g).filter((name,i)=>/Hand.+[123]$/.test(name)&&max[i]>90);
 assert.equal(finger.length,30);
 assert.ok(g.meshes[0].primitives.reduce((n,p)=>n+g.accessors[p.indices].count/3,0)<35000);
});
test('Stadtanimation verteilt Arbeit gleichmäßig und behält die vergangene Zeit',()=>{
 const source=fs.readFileSync(__dirname+'/../game.js','utf8');
 const step=require('node:vm').runInNewContext(source.slice(source.indexOf('const stadtZeit22='),source.indexOf('function simuliere(dt)'))+'; (dt,an)=>{stadtPhase22=(stadtPhase22+1)%4;return [0,1,2,3].map(i=>stadtIntervall22(i,dt,an))}');
 const sum=[0,0,0,0];let total=0;
 for(let j=0;j<93;j++){
   const dt=j%2?1/30:1/60;total+=dt;
   const a=step(dt,j<92);
   if(j<92)assert.equal(a.filter(x=>x>0).length,1);
   a.forEach((v,i)=>sum[i]+=v);
 }
 for(const v of sum)assert.ok(Math.abs(v-total)<1e-8);
});
