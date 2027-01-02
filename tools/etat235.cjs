// Reduce original surfaces, protect joints, UV boundaries and new hard edges.
const fs=require('node:fs');
const S=new Function(fs.readFileSync('lib/meshopt_simplifier.js','utf8')+';return MeshoptSimplifier')();
S.ready.then(()=>{
 for(const file of fs.readdirSync('assets').filter(x=>/^gegner-.*glb$/.test(x))){
  const path='assets/'+file,raw=fs.readFileSync(path),n=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+n));
  const read=(i,K)=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView];return new K(raw.buffer,raw.byteOffset+28+n+(v.byteOffset||0)+(a.byteOffset||0),a.count*({VEC3:3,VEC2:2,SCALAR:1}[a.type]))};
  const I=read(5,j.accessors[5].componentType===5125?Uint32Array:Uint16Array),P=read(0,Float32Array),N=read(1,Float32Array);
  if(I.length<=15100*3)continue;
  const [out,err]=S.simplifyWithAttributes(new Uint32Array(I),P,3,N,3,[.15,.15,.15],null,14700*3,.012,[]);
  console.log(file,out.length/3,err);
  if(out.length>15100*3||out.length<12000*3)throw Error('budget');
  I.set(out);j.accessors[5].count=out.length;
  const head=Buffer.from(JSON.stringify(j)),size=(head.length+3)&~3;
  const result=Buffer.concat([raw.subarray(0,20),head,Buffer.alloc(size-head.length,32),raw.subarray(20+n)]);
  result.writeUInt32LE(size,12);result.writeUInt32LE(result.length,8);fs.writeFileSync(path,result);
 }
});
