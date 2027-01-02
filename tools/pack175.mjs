import {NodeIO} from '@gltf-transform/core';
import {EXTMeshoptCompression,KHRTextureBasisu} from '@gltf-transform/extensions';
import {MeshoptEncoder} from 'meshoptimizer';
import {execFileSync as run} from 'node:child_process';
import fs from 'node:fs';
await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions([EXTMeshoptCompression,KHRTextureBasisu]).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const tmp=fs.mkdtempSync('/tmp/pack-');
try{
for(const id of ['orkan','kobalt','sehne','basalt','basaltberg','bollwerk']){
 const f='held-'+id+'.glb',doc=await io.read('assets/'+f);
 doc.createExtension(EXTMeshoptCompression).setRequired(true);
 doc.createExtension(KHRTextureBasisu).setRequired(true);
 // Index order and all joint weights must survive the stone hand split.
 const tex=doc.getRoot().listMaterials()[0].getNormalTexture();
 fs.writeFileSync(tmp+'/n.jpg',tex.getImage());
 run('convert',[tmp+'/n.jpg',tmp+'/n.png']);
 run(process.env.BASISU||'basisu',['-ktx2','-linear','-mipmap','-q','240','-file',tmp+'/n.png','-output_file',tmp+'/n.ktx2']);
 tex.setImage(fs.readFileSync(tmp+'/n.ktx2')).setMimeType('image/ktx2');
 await io.write('assets/pack/'+f,doc);
 console.log(f,fs.statSync('assets/'+f).size,fs.statSync('assets/pack/'+f).size);
}
}finally{fs.rmSync(tmp,{recursive:true})}
