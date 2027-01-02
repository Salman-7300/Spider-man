"""Add 28 asymmetric expression targets to the City Swing 2.70 source meshes."""
import numpy as np
from pathlib import Path
import json,struct,sys

def build(no):
    file=Path('assets')/('civilian'+(str(no) if no>1 else '')+'.glb')
    raw=(Path(sys.argv[1])/file).read_bytes()
    n=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+n]);buf=raw[28+n:]
    views=doc['bufferViews']
    data=[buf[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in views]
    def arr(i):
        a=doc['accessors'][i]
        return np.frombuffer(data[a['bufferView']],dtype={5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']],offset=a.get('byteOffset',0),count=a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]).reshape(a['count'],-1)
    parts={m['name']:m['primitives'][0] for m in doc['meshes']}
    eye=arr(parts['Eyes']['attributes']['POSITION']).mean(0)
    body=parts['Body'];mesh=next(m for m in doc['meshes'] if m['name']=='Body')
    P=arr(body['attributes']['POSITION'])
    x,y,z=P.T;u=y-eye[1];a=abs(x)
    # Local displacements in the rest pose, with separate left and right channels.
    def target(name,dx,dy,dz,X,Y,w,h,side=0):
        v=np.exp(-((a-X)/w)**2-((u-Y)/h)**2)*np.clip((z-.075)/.042,0,1)
        if side:v*=x*side>0
        delta=np.stack([np.sign(x)*dx*v,dy*v,dz*v],1).astype('<f4')*.001
        ids=np.where(abs(delta).max(1)>.00017)[0].astype('<u2')
        assert len(ids)>5,(no,name,len(ids))
        def add(d):
            views.append({'buffer':0,'byteLength':d.nbytes});data.append(d.tobytes());return len(views)-1
        sparse=dict(count=len(ids),indices=dict(bufferView=add(ids),componentType=5123),values=dict(bufferView=add(delta[ids])))
        body['targets'].append({'POSITION':len(doc['accessors'])})
        doc['accessors'].append(dict(type='VEC3',componentType=5126,count=len(P),min=np.minimum(0,delta.min(0)).tolist(),max=np.maximum(0,delta.max(0)).tolist(),sparse=sparse))
        mesh['extras']['targetNames'].append(name);mesh['weights'].append(0)
    for side,suffix in [(-1,'L'),(1,'R')]:
        for name,params in [
            ('LidDown',(0,-6,1,.032,.006,.017,.007)),
            ('LidUp',(0,3,-1,.032,-.006,.018,.008)),
            ('WideEye',(0,3,1,.031,.011,.021,.009)),
            ('InnerBrow',(1,5,0,.016,.022,.015,.013)),
            ('Temple',(2,1,-1,.056,.018,.019,.016)),
            ('CheekHollow',(-2,-1,-4,.049,-.047,.023,.02)),
            ('NoseWing',(2,1,1,.012,-.038,.009,.008)),
            ('LipPull',(3,3,1,.022,-.062,.014,.01)),
            ('LipDrop',(1,-4,-1,.022,-.066,.015,.012)),
            ('LowerStretch',(1,-3,1,.012,-.074,.015,.009)),
            ('LipRaise',(1,3,2,.011,-.056,.014,.009)),
            ('Press',(-1,1,-3,.014,-.066,.023,.012)),
            ('JawSide',(3,-1,0,.038,-.083,.032,.021)),
            ('Crease',(-1,2,-2,.028,-.046,.012,.014))]:
            target(name+suffix,*params,side)
    doc['asset']['extras']['mimik273']=52
    b=bytearray()
    for v,d in zip(views,data):
        v.update(byteOffset=len(b),byteLength=len(d));b.extend(d);b.extend(bytes(-len(b)%4))
    doc['buffers']=[dict(byteLength=len(b))]
    t=json.dumps(doc,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
    file.write_bytes(struct.pack('<4s4I',b'glTF',2,len(t)+len(b)+28,len(t),0x4e4f534a)+t+struct.pack('<2I',len(b),0x004e4942)+b)
    print(file,sum(doc["accessors"][p["indices"]]["count"]//3 for p in parts.values()),len(b))
for no in range(1,9):build(no)
