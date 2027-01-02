"""Rebuild facial patches from a 2.50 checkout. Keep neckline, skeleton and UV seams."""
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
    # Recover the original boundary rings from 2.45 and retessellate each patch.
    end=I[-1,-1]; n=1
    while n<len(I)//3 and int(I[-1-n,-1])==end-n:n+=1
    assert n>100 and end==len(P)-1
    start=len(P)-n
    tri=np.stack([I[-3*n:-2*n,0],I[-2*n:-n,0],I[-n:,0]],1)
    assert (tri<start).all()
    # Bias the new spokes towards eyelid, nose, jaw and lip ridges.
    pts=P[tri];y=pts[:,:,1]-eye[1]
    weight=1+1.6*np.exp(-((y+.065)/.006)**2)+1.2*np.exp(-(y/.008)**2)
    weight/=weight.sum(1,keepdims=True)
    for name in ['POSITION','TEXCOORD_0','NORMAL']:
        A=arr(attr[name]).copy()
        A[start:]=(A[tri]*weight[:,:,None]).sum(1)
        put(attr[name],A)
    jaw,chin,nose,cheek,arch=[(4,-2,-10,1,1),(3,2,2,3,2),(-5,3,-7,-4,4),(6,2,4,0,1),(-7,-3,-9,4,3),(-4,-3,4,-3,4),(-4,3,-5,-4,1),(3,3,2,3,4)][no-1]
    def shape(p):
        x,y,z=p.T;a=abs(x);u=y-eye[1]
        def g(X,Y,w,h):
            return np.exp(-((a-X)/w)**2-((u-Y)/h)**2)*np.clip((z-.045)/.05,0,1)
        J=g(.052,-.072,.034,.034);C=g(.046,-.032,.023,.02)
        return p+.001*np.stack([np.sign(x)*(jaw*J+cheek*C+1.2*g(.009,-.036,.007,.008)),
            -chin*g(.012,-.094,.04,.022)+arch*g(.036,.024,.024,.014),
            nose*g(.006,-.03,.016,.022)+cheek*C+arch*g(.031,.021,.022,.013)+
            2*g(.016,-.065,.024,.008)-2*g(.024,-.053,.009,.014)-
            (8 if no%2 else 1)*g(.02,-.08,.055,.048)],1)
    P=arr(attr['POSITION'])
    A=np.stack([(shape(P+d)-shape(P-d))/.0002 for d in np.eye(3)*.0001],1)
    put(attr['NORMAL'],unit(np.linalg.solve(A,arr(attr['NORMAL'])[...,None])[...,0]))
    put(attr['POSITION'],shape(P))
    x,y,z=shape(P).T;u=y-eye[1];a=abs(x)
    mesh=next(m for m in doc['meshes'] if m['name']=='Body')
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
        for name,params in [('BrowDown',(-2,-4,1,.028,.022,.023,.012)),('BrowOuter',(1,5,0,.048,.023,.016,.012)),('Cheek',(1,4,3,.046,-.026,.018,.016)),('Squint',(0,3,1,.032,-.01,.016,.008)),('Dimple',(2,1,-3,.027,-.063,.014,.013)),('Sneer',(0,4,2,.014,-.049,.011,.014))]:
            target(name+suffix,*params,side)
    for name,params in [('Round',(-4,0,4,.02,-.065,.018,.012)),('Wide',(5,0,0,.022,-.065,.016,.011)),('LowerLip',(0,-4,2,.009,-.075,.02,.009)),('UpperLip',(0,3,2,.009,-.059,.019,.008)),('Puff',(4,0,4,.05,-.049,.018,.025)),('Chin',(0,3,3,.012,-.089,.024,.012)),('Nostril',(2,1,1,.014,-.036,.011,.008)),('JawOpen',(0,-9,-3,.017,-.089,.04,.019))]:
        target(name,*params)
    doc['asset']['extras']['kopf251']=no
    b=bytearray()
    for v,d in zip(views,data):
        v.update(byteOffset=len(b),byteLength=len(d));b.extend(d);b.extend(bytes(-len(b)%4))
    doc['buffers']=[dict(byteLength=len(b))]
    t=json.dumps(doc,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
    file.write_bytes(struct.pack('<4s4I',b'glTF',2,len(t)+len(b)+28,len(t),0x4e4f534a)+t+struct.pack('<2I',len(b),0x004e4942)+b)
    print(file,len(I)//3,len(b))
for no in range(1,9):build(no)
