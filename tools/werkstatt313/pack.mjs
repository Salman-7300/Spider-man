import fs from 'fs'; import {MeshoptEncoder as E} from 'meshoptimizer'; await E.ready;
const K=JSON.parse(fs.readFileSync('/tmp/r_kopf.json')),teile=[];let o=0;
for(const k of K){const v=new Uint8Array(fs.readFileSync(`/tmp/r_${k.n}.v`)),ib=fs.readFileSync(`/tmp/r_${k.n}.i`),i=new Uint32Array(ib.buffer.slice(ib.byteOffset,ib.byteOffset+ib.length));
 const [remap,unique]=E.reorderMesh(i,true,true);const w=new Uint8Array(unique*12);for(let q=0;q<remap.length;q++)if(remap[q]!==0xffffffff)w.set(v.subarray(q*12,q*12+12),remap[q]*12);
 const a=E.encodeVertexBuffer(w,unique,12),b=E.encodeIndexBuffer(new Uint8Array(i.buffer),i.length,4);k.v=unique;k.va=[o,a.length];o+=a.length;k.ia=[o,b.length];o+=b.length;teile.push(a,b);console.log(k.n,a.length,b.length)}
const kopf=Buffer.from(JSON.stringify(K));const len=Buffer.alloc(8);len.write('R313');len.writeUInt32LE(kopf.length,4);const aus=Buffer.concat([len,kopf,...teile]);fs.writeFileSync(process.argv[2],aus);console.log('zusammen',aus.length,'Kopf',kopf.length);
