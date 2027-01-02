"""Rebuild facial patches from a 2.60 checkout. Keep neckline, skeleton and UV seams."""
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
        return np.frombuffer(data[a['bufferView']],dtype={5121:"u1",5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']],offset=a.get('byteOffset',0),count=a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]).reshape(a['count'],-1)
    def put(i,x):
        a=doc['accessors'][i]
        val=np.asarray(x,dtype=arr(i).dtype)
        assert np.isfinite(val).all() and not a.get('byteOffset',0)
        data[a['bufferView']]=val.tobytes()
        a['count']=len(val)
        if 'min' in a:a.update(min=val.min(0).tolist(),max=val.max(0).tolist())
    parts={m['name']:m['primitives'][0] for m in doc['meshes']}
    eye=arr(parts['Eyes']['attributes']['POSITION']).mean(0)
    # Reshape the cranial vault and lower face with continuity at neck and eye rims.
    m=parts['Body'];at=m['attributes'];p=arr(at['POSITION']).copy()
    x,y,z=p.T; u=y-eye[1]; a=abs(x)
    mask=np.clip((u+.138)/.041,0,1)*np.clip((.125-a)/.02,0,1)
    front=mask*np.clip((z-.045)/.05,0,1)
    jaw,brow,nose,width=[(9,4,4,4),(-4,1,-2,1),(8,3,7,-4),(-6,-3,-5,3),(-4,5,5,-3),(3,0,-1,6),(7,6,3,-2),(-2,1,-4,-1)][no-1]
    def g(X,Y,r,s):return np.exp(-((a-X)/r)**2-((u-Y)/s)**2)
    P=p+.001*np.stack([np.sign(x)*(jaw*g(.05,-.076,.038,.03)*front+width*g(.075,.013,.028,.09)*mask),
        front*((no%3-1)*6*g(.02,-.098,.041,.018)+brow*g(.032,.024,.021,.014)),
        front*(nose*g(.007,-.036,.016,.02)+brow*g(.034,.024,.024,.012)+4*g(.01,-.092,.027,.014)-3*g(.048,-.055,.019,.016))-mask*width*g(.025,.038,.065,.07)*np.clip(-z/.03,0,1)],1)
    # Split long triangles on the skull, retaining boundaries and UV seams.
    I=arr(m['indices']).reshape(-1,3)
    sel=(mask[I].min(1)>.9)&((u[I].mean(1)>.04)|(z[I].mean(1)<.056))
    f=I[sel][::4];ix=np.arange(len(f))+len(P)
    tris=np.concatenate([I[np.setdiff1d(np.arange(len(I)),np.where(sel)[0][::4])]]+[np.stack([f[:,j],f[:,(j+1)%3],ix],1) for j in range(3)])
    put(m['indices'],tris.reshape(-1,1))
    for k,i in at.items():
        v=P if k=='POSITION' else arr(i)
        b=v[f].mean(1) if k in ['POSITION','TEXCOORD_0','NORMAL'] else v[f[:,0]]
        if k=='POSITION':b+=unit(arr(at['NORMAL'])[f].mean(1))*.0005
        if k=='NORMAL':b=unit(b)
        put(i,np.concatenate([v,b]))
    for t in m['targets']:doc['accessors'][t['POSITION']]['count']=len(P)+len(f)
    # Fitted scalp, tapered swept locks, plaits and curls. Coordinates in metres.
    hair=parts['Hair'];ha=hair['attributes'];V=[];F=[];N=[];UV=[]
    head=int(arr(ha['JOINTS_0'])[0,0]);rng=np.random.default_rng(no)
    r=(P[mask>.8,1].max()-eye[1])/.114
    center=np.array([0,eye[1]+.018,.044])
    R=np.array([.094*r+width*.0006,.111*r,.111*r])
    def grid(n,l,fn):
        off=len(V)
        for i in range(l+1):
            for j in range(n+1):
                q,b=fn(i/l,j/n*2*np.pi);V.append(q);N.append(b);UV.append([j/n,i/l])
                if i<l and j<n:
                    w=off+i*(n+1)+j;F.extend([[w,w+1,w+n+1],[w+1,w+n+2,w+n+1]])
    def cap(t,b):
        ang=.015+t*(1.84-.68*np.cos(b)+.065*np.sin(5*b+no))
        v=np.array([np.sin(ang)*np.sin(b),np.cos(ang),np.sin(ang)*np.cos(b)])
        return center+R*v,v
    grid(18,7,cap)
    def lock(A,B,C,rad):
        def fn(t,b):
            tangent=unit((1-t)*(B-A)+t*(C-B));e=unit(np.cross(tangent,[.1,.2,1.]));n=e*np.cos(b)+np.cross(tangent,e)*np.sin(b)
            return (1-t)**2*A+2*t*(1-t)*B+t*t*C+n*rad*(.09+.91*np.sin(np.pi*t)**.54),n
        grid(4,4,fn)
    for j in range(14):
        a=(j-6.5)*.012*r
        lift=[.022,.008,.003,.022,.038,.012,.024,.047][no-1]
        A=center+[a,(.050+.009*np.sin(j*.7+no))*r,.097*r*np.sqrt(max(.02,1-(a/.095/r)**2))]
        B=center+[a*.61+(.045 if no%2 else -.036),(.147+lift)*r-6*a*a,.038]
        C=center+[a*.87,.043,-.092*r]
        lock(A,B,C,.018+rng.random()*.009)
    for j in range(14):
        b=1.1+j*.31
        A,_=cap(.42,b);B,n=cap(.86,b);B=B+n*.032
        C,_=cap(1,b)
        C=C+[0,-(.11 if no in (2,6) else .045 if no==4 else .005),-.015]
        lock(A,B,C,.018)
    if no in (1,8,4):
        for j in range(6):
            b=j*2.4;A=center+[.052*np.cos(b),.078,-.045+.043*np.sin(b)]
            lock(A,A+[.04,.103,-.012],A+[-.018,.018,-.044],.026)
    for k,v in zip(['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0'],[V,N,UV,[[head,0,0,0]]*len(V),[[255,0,0,0]]*len(V)]):put(ha[k],np.array(v))
    put(hair['indices'],np.array(F)[:,::-1].reshape(-1,1))
    mat=doc['materials'][hair['material']]['pbrMetallicRoughness']
    mat['baseColorFactor']=[.085,.054,.041,1] if no!=6 else [.42,.36,.33,1]
    doc['asset']['extras']['schnitt261']=no
    b=bytearray()
    for v,d in zip(views,data):
        v.update(byteOffset=len(b),byteLength=len(d));b.extend(d);b.extend(bytes(-len(b)%4))
    doc['buffers']=[dict(byteLength=len(b))]
    t=json.dumps(doc,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
    file.write_bytes(struct.pack('<4s4I',b'glTF',2,len(t)+len(b)+28,len(t),0x4e4f534a)+t+struct.pack('<2I',len(b),0x004e4942)+b)
    print(file,sum(doc["accessors"][p["indices"]]["count"]//3 for p in parts.values()),len(b))
for no in range(1,9):build(no)
