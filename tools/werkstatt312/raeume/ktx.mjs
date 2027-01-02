import {encodeToKTX2} from 'ktx2-encoder'; import fs from 'fs'; import sharp from 'sharp';
const [,,ein,aus,q]=process.argv; const b=fs.readFileSync(ein);
const r=await encodeToKTX2(b,{isUASTC:false,qualityLevel:+(q||200),compressionLevel:2,generateMipmap:true,isPerceptual:true,isSetKTX2SRGBTransferFunc:true,imageDecoder:async(u)=>{const {data,info}=await sharp(u,{limitInputPixels:false}).ensureAlpha().raw().toBuffer({resolveWithObject:true});return{data:new Uint8Array(data),width:info.width,height:info.height}}});
fs.writeFileSync(aus,r); console.log(aus,r.length);
