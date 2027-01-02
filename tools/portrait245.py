"""Remodel the eight faces from a 2.44 checkout passed as argument."""
import numpy as np
from pathlib import Path
import io,json,struct,sys
from PIL import Image

def unit(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1.e-20)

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
    def put(i,x):
        a=doc['accessors'][i]
        val=np.asarray(x,dtype=arr(i).dtype)
        assert np.isfinite(val).all() and not a.get('byteOffset',0)
        data[a['bufferView']]=val.tobytes()
        a['count']=len(val)
        if 'min' in a:a.update(min=val.min(0).tolist(),max=val.max(0).tolist())
    parts={m['name']:m['primitives'][0] for m in doc['meshes']}
    eye=arr(parts['Eyes']['attributes']['POSITION']).mean(0)
    # Add a smooth patch centre per facial triangle, leaving UV boundaries intact.
    body=parts['Body'];attr=body['attributes']
    P=arr(attr['POSITION']); N=arr(attr['NORMAL']);I=arr(body['indices']).reshape(-1,3)
    centre=P[I].mean(1)
    mask=(abs(centre[:,1]-eye[1])<.115)&(centre[:,2]>.066)
    # Spend the available vertex budget on broad triangles near the cheeks and lips.
    budget=max(0,(16980-sum(len(arr(m['indices']))//3 for m in parts.values()))//2)
    if mask.sum()>budget:
        ids=np.where(mask)[0];a,b,c=P[I[ids]].transpose(1,0,2)
        score=np.linalg.norm(np.cross(a-b,a-c),axis=1)
        mask[ids[np.argsort(score)[:len(ids)-budget]]]=False
    tris=I[mask]
    k=np.arange(len(tris))+len(P)
    put(body['indices'],np.vstack([I[~mask]]+[np.column_stack([tris[:,i],tris[:,(i+1)%3],k]) for i in range(3)]).reshape(-1,1))
    C=centre[mask]
    pts=P[tris];norm=N[tris]
    C-=.55*(norm*((C[:,None]-pts)*norm).sum(2,keepdims=True)).mean(1)
    J=arr(attr['JOINTS_0'])[tris];W=arr(attr['WEIGHTS_0'])[tris]
    weights=np.zeros((len(k),256))
    np.add.at(weights,(np.arange(len(k))[:,None,None],J),W)
    joints=np.argsort(-weights)[:,:4];ww=np.take_along_axis(weights,joints,axis=1)
    ww=np.rint(255*ww/np.maximum(ww.sum(1,keepdims=True),1));ww[:,0]+=255-ww.sum(1)
    for name,i in attr.items():
        a=arr(i);extra={'POSITION':C,'JOINTS_0':joints,'WEIGHTS_0':ww}.get(name,a[tris].mean(1))
        put(i,np.vstack([a,extra]))
    for target in body['targets']:
        ac=doc['accessors'][target['POSITION']];s=ac['sparse']
        vi=s['indices']['bufferView'];vv=s['values']['bufferView']
        D=np.zeros((len(P),3),dtype='<f4')
        D[np.frombuffer(data[vi],'<u2')]=np.frombuffer(data[vv],'<f4').reshape(-1,3)
        D=np.vstack([D,D[tris].mean(1)])
        ids=np.where(abs(D).max(1)>.00014)[0].astype('<u2')
        data[vi]=ids.tobytes();data[vv]=D[ids].tobytes();s['count']=len(ids);ac['count']=len(D)
    jaw,nose,chin,cheek=[(-5,5,4,3),(-4,-2,-2,4),(8,3,2,6),(-6,2,0,1),(5,7,5,-2),(2,-2,1,6),(7,-3,3,1),(-3,4,-3,5)][no-1]
    def shape(p):
        x,y,z=p.T;a=abs(x);u=y-eye[1]
        def g(X,Y,w,h):
            return np.exp(-((a-X)/w)**2-((u-Y)/h)**2)*np.clip((z-.045)/.048,0,1)
        return p+.001*np.stack([np.sign(x)*(jaw*g(.054,-.074,.029,.03)+cheek*g(.059,-.031,.02,.018)),
            -chin*g(.014,-.098,.034,.02),nose*g(.003,-.032,.014,.017)+chin*g(.008,-.094,.034,.024)+cheek*g(.044,-.035,.021,.017)+2.5*g(.03,.022,.021,.012)-2*g(.028,-.013,.018,.006)],1)
    p=arr(attr['POSITION'])
    A=np.stack([(shape(p+d)-shape(p-d))/.0002 for d in np.eye(3)*.0001],1)
    put(attr['NORMAL'],unit(np.linalg.solve(A,arr(attr['NORMAL'])[...,None])[...,0]))
    put(attr['POSITION'],shape(p))
    doc['asset']['extras']['portrait245']=no
    b=bytearray()
    for v,d in zip(views,data):
        v.update(byteOffset=len(b),byteLength=len(d));b.extend(d);b.extend(bytes(-len(b)%4))
    doc['buffers']=[dict(byteLength=len(b))]
    t=json.dumps(doc,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
    file.write_bytes(struct.pack('<4s4I',b'glTF',2,len(t)+len(b)+28,len(t),0x4e4f534a)+t+struct.pack('<2I',len(b),0x004e4942)+b)
    print(file,len(I)//3,len(b))
for no in range(1,9):build(no)
