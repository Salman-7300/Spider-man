"""Generate City Swing 2.41 from a 2.40 worktree. Usage: python tools/modelle241.py ../base244"""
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
    # Shared warp fields keep seams between skin, jacket, shirt and trouser intact.
    shoulders,waist,legs,depth,fold=[(.12,.03,.06,.09,.003),(-.035,-.095,-.06,-.02,.002),(.065,.19,.09,.21,.003),(-.04,-.10,.08,.05,.005),(.045,.07,-.04,.08,.002),(-.03,.15,.11,.08,.003),(.145,-.05,.03,.14,.006),(.035,-.08,.14,.04,.004)][no-1]
    for name,m in parts.items():
        if name in ('Eyes','Hair'):continue
        attr=m['attributes'];pos=arr(attr['POSITION']).astype(float)
        def shape(p):
            x,y,z=p.T;a=np.abs(x);ratio=y/eye[1]
            middle=np.exp(-(a/.286)**6)
            chest=np.exp(-((ratio-.82)/.075)**2)*middle
            belly=np.exp(-((ratio-.684)/.107)**2)*middle
            thigh=np.exp(-((ratio-.404)/.127)**2)*middle
            leg=np.exp(-((ratio-.211)/.103)**2)*middle
            cloth=fold*np.sin(87*y+np.sin(16*x)*2+z*13+no)*(belly+.55*leg)
            X=x*(1+shoulders*chest+waist*belly)+(x-np.sign(x)*.135)*legs*(thigh+leg)+cloth*x*3
            Z=z+(z-.026)*(depth*(.87*chest+belly)+legs*thigh)+cloth
            Y=y+.008*chest*np.cos(12*x)+.004*belly*np.sin(21*x)
            return np.stack((X,Y,Z),1)
        p=shape(pos)
        jac=np.stack([(shape(pos+d)-shape(pos-d))/.0002 for d in np.eye(3)*.0001],1)
        put(attr['NORMAL'],unit(np.linalg.solve(jac,arr(attr['NORMAL'])[...,None])[...,0]))
        put(attr['POSITION'],p)
        # Model raised fabric seams around the sleeve panels using existing edge loops.
        if name=='Tops':
            idx=arr(m['indices']).reshape(-1,3)
            x,y,z=p.T
            band=(y/eye[1]-.67)+np.abs(x)*.083
            mask=(np.abs(band)<.036)&(np.abs(x)<.245)
            selected=mask[idx].all(1)
            if selected.any():
                tri=idx[selected];used,remap=np.unique(tri.ravel(),return_inverse=True)
                outer=remap.reshape(-1,3)+len(p)
                pairs=np.concatenate([tri[:,[i,(i+1)%3]] for i in range(3)])
                _,first,counts=np.unique(np.sort(pairs,1),axis=0,return_index=True,return_counts=True)
                a,b=pairs[first[counts==1]].T
                c,d=np.searchsorted(used,[a,b])+len(p)
                new=np.vstack([idx[~selected],outer,np.stack([a,b,d],1),np.stack([a,d,c],1)])
                for key,i in attr.items():
                    old=arr(i);extra=old[used]
                    if key=='POSITION':extra=extra+arr(attr['NORMAL'])[used]*.004
                    put(i,np.vstack([old,extra]))
                put(m['indices'],new.reshape(-1,1))
    # Hair cap, swept locks and coils in head bind space. Local Y origin is eye line.
    rng=np.random.default_rng(900+no)
    hair=parts['Hair'];attr=hair['attributes']
    P=[];N=[];U=[];I=[]
    def mesh(point,cols,rows,flip=False):
        base=len(P)
        for j in range(rows+1):
            t=j/rows
            for i in range(cols+1):
                u=i/cols
                p=np.array(point(u,t))
                dx=np.subtract(point(u+.0001,t),point(u-.0001,t))
                dy=np.subtract(point(u,t+.0001),point(u,t-.0001))
                n=unit(np.cross(dx,dy))*(-1 if flip else 1)
                P.append(p);N.append(n);U.append((u,t))
                if i<cols and j<rows:
                    a=base+j*(cols+1)+i;b=a+1;c=a+cols+1;d=c+1
                    I.extend([a,c,b,b,c,d] if flip else [a,b,c,b,d,c])
    tau=np.pi*2
    rx=[.103,.104,.099,.098,.101,.106,.102,.107][no-1]
    vol=[.025,.018,.006,.02,.014,.025,.023,.039][no-1]
    def cap(u,t):
        a=u*tau;f=np.cos(a)
        edge=1.84-.735*f-.09*np.cos(2*a)+.035*np.sin(5*a+no)
        h=.009+t*edge
        r=np.sin(h)*(1+.018*np.sin(15*a+h*3))
        return (rx*np.sin(a)*r,.004+(.12+vol)*np.cos(h),.048+.112*f*r)
    mesh(cap,26,10,True)
    def curl(x,y,z,sx,sy,sz):
        def ball(u,t):
            a=u*tau;h=.02+t*(np.pi-.04)
            return (x+sx*np.sin(a)*np.sin(h),y+sy*np.cos(h),z+sz*np.cos(a)*np.sin(h))
        mesh(ball,7,5,True)
    def lock(start,mid,end,width,depth,side=0):
        a,b,c=np.array([start,mid,end])
        def curve(u,t):
            r=.026+.974*(1-t*t)**2
            q=a*(1-t)**2+2*b*t*(1-t)+c*t*t
            return q+np.array((np.sin(tau*u)*width*r,np.cos(tau*u)*depth*r*side,np.cos(tau*u)*depth*r*(1-side)))
        mesh(curve,6,6,not side)
    if no in (1,8):
        for j in range(29 if no==8 else 21):
            x,y,z=cap((j*.618)%1,.15+.68*np.sqrt((j+.25)/29))
            r=rng.uniform(.028,.049) if no==8 else rng.uniform(.017,.026)
            curl(x,y,z,r,.93*r,.97*r)
    if no in (2,4,6,8):
        length={2:.144,4:.094,6:.058,8:.045}[no]
        for j in range(19):
            a=1.01+j*(tau-2.02)/18
            s=np.sin(a);f=np.cos(a)
            lock((.07*s,.09,.04+.09*f),(.165*s,-.013,.044+.175*f),(.116*s,-length+rng.uniform(-.041,.014),.027+.124*f),.029,.035)
        if no==4:curl(0,.085,-.067,.071,.068,.071)
    if no in (2,3,4,5,6,7):
        for j in range(12):
            x=(j-5.5)*.014;z=.127-.047*(x/.085)**2
            side=1 if no in (3,5,6) else -1
            q=.06 if no in (2,4,6) else .08
            lock((x,.081,z-.014),(x+.043*side,.17+vol,z+.031),(x+.035*side,q+rng.uniform(-.02,.023),z+.025),.018,.024)
    a=np.asarray(P);a[:,0]*=eye[2]/.131;a[:,1]+=eye[1];a[:,2]+=eye[2]-.132
    for k,q in [('POSITION',a),('NORMAL',N),('TEXCOORD_0',U),('JOINTS_0',[[5,0,0,0]]*len(a)),('WEIGHTS_0',[[255,0,0,0]]*len(a))]:put(attr[k],q)
    put(hair['indices'],np.array(I).reshape(-1,1))
    mat=doc['materials'][hair['material']];mat.update(alphaMode='OPAQUE',doubleSided=True);mat.pop('alphaCutoff',None)
    uv=mat['pbrMetallicRoughness']['baseColorTexture']['index']
    image=doc['images'][doc['textures'][uv]['source']]
    y,x=np.mgrid[0:128,0:256]
    tone=np.clip(142+30*np.sin(x*.81+y*.062)+24*np.sin(1.28*x-.113*y)+rng.normal(0,12,(1,256))+16*np.sin(y*.049),36,236).astype('uint8')
    img=io.BytesIO();Image.fromarray(tone).convert('RGB').save(img,'PNG')
    image['mimeType']='image/png';data[image['bufferView']]=img.getvalue()
    doc['asset'].setdefault('extras',{})['modelle241']=no
    b=bytearray()
    for v,d in zip(views,data):
        v.update(byteOffset=len(b),byteLength=len(d));b.extend(d);b.extend(bytes(-len(b)%4))
    doc['buffers']=[dict(byteLength=len(b))]
    t=json.dumps(doc,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
    file.write_bytes(struct.pack('<4s4I',b'glTF',2,len(t)+len(b)+28,len(t),0x4e4f534a)+t+struct.pack('<2I',len(b),0x004e4942)+b)
    print(file,len(I)//3,len(b))
for no in range(1,9):build(no)
