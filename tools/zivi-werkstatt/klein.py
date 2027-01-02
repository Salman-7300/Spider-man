"""Bild Nr. 1 (Relief der Haut) auf die Haelfte: python3 klein.py datei.glb"""
import sys,json,struct,io
from PIL import Image
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[28+n:]; v=J['images'][1]['bufferView']; q=J['bufferViews']; x=B[q[v]['byteOffset']:q[v]['byteOffset']+q[v]['byteLength']]; im=Image.open(io.BytesIO(x))
    if im.width<=512: continue
    o=io.BytesIO(); im.resize((512,512),Image.LANCZOS).save(o,'JPEG',quality=88,subsampling=0); neu=bytearray()
    for i,w in enumerate(q):
        while len(neu)%4: neu.append(0)
        d=o.getvalue() if i==v else B[w['byteOffset']:w['byteOffset']+w['byteLength']]; w['byteOffset']=len(neu); w['byteLength']=len(d); neu.extend(d)
    while len(neu)%4: neu.append(0)
    J['buffers'][0]['byteLength']=len(neu); j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(f,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(neu))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(neu),0x4E4942)+bytes(neu)); print(f.split('/')[-1],len(b)//1024,'->',(28+len(j)+len(neu))//1024)
