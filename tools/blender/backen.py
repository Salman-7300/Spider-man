# Texturen backen und GLB auf dem Heldenskelett schreiben
import ctypes,numpy as np,json,struct,sys,io,time
from PIL import Image
name,aus,titel=sys.argv[1:4];B=int(sys.argv[4]) if len(sys.argv)>4 else 2048
L=ctypes.CDLL(f'./{name}.so');vp=ctypes.c_void_p;P_=lambda a:a.ctypes.data_as(vp);t0=time.time()
z=np.load(name+'_netz.npz');V,T,U,W=z['V'].astype(np.float32),z['T'],z['U'].astype(np.float32),z['W'];K=list(z['K'])
U=U.copy();U[...,1]=1-U[...,1]
def feld(p):
    p=np.ascontiguousarray(p,np.float32);r=np.zeros(len(p),np.float32);L.felder(P_(p),len(p),P_(r),0);return r
e=.004;N=np.stack([feld(V+np.float32(e)*np.eye(3,dtype=np.float32)[k])-feld(V-np.float32(e)*np.eye(3,dtype=np.float32)[k]) for k in range(3)],1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
# geometrische Normale dort, wo das Feld nichts taugt
fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);G=np.zeros_like(V)
for a in range(3):np.add.at(G,T[:,a],fn)
G/=np.linalg.norm(G,axis=1,keepdims=True)+1e-12;bad=np.einsum('ij,ij->i',N,G)<.35;N[bad]=G[bad];N=N.astype(np.float32);print('schlechte Normalen',bad.sum())
nd=len(T);pos=np.ascontiguousarray(V[T].reshape(nd,9),np.float32);nor=np.ascontiguousarray(N[T].reshape(nd,9),np.float32);uv=np.ascontiguousarray(U.reshape(nd,6),np.float32)
P=np.zeros((B*B,3),np.float32);Q=np.zeros((B*B,3),np.float32);I=np.full(B*B,-1,np.int32);L.karte(P_(uv),P_(pos),P_(nor),nd,B,P_(P),P_(Q),P_(I));I=np.where(I<-1,-2-I,I);m=np.where(I>=0)[0];print('belegt',len(m)/B/B,time.time()-t0)
p=np.ascontiguousarray(P[m]);q=np.ascontiguousarray(Q[m]/(np.linalg.norm(Q[m],axis=1,keepdims=True)+1e-9));n=len(m);fa=np.zeros((n,3),np.float32);li=np.zeros(n,np.float32);rm=np.zeros((n,2),np.float32);no=np.zeros((n,3),np.float32)
L.malen(P_(p),P_(q),n,P_(fa),P_(li),P_(rm),P_(no));print('gemalt',time.time()-t0)
# Normale in die Karte: Achsen wie im Shader aus UV-Ableitungen
e1=V[T[:,1]]-V[T[:,0]];e2=V[T[:,2]]-V[T[:,0]];d1=U[:,1]-U[:,0];d2=U[:,2]-U[:,0];k=I[m];det=(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0])
det=np.where(abs(det)<1e-12,1e-12,det);dPu=(e1*d2[:,1:]-e2*d1[:,1:])/det[:,None];dPv=(e2*d1[:,:1]-e1*d2[:,:1])/det[:,None]
Tn=dPu[k];Bt=dPv[k];Tn=Tn-q*np.einsum('ij,ij->i',Tn,q)[:,None];Bt=Bt-q*np.einsum('ij,ij->i',Bt,q)[:,None];hand=np.sign(np.einsum('ij,ij->i',np.cross(Tn,Bt),q));Tn/=np.linalg.norm(Tn,axis=1,keepdims=True)+1e-12;Bt=np.cross(q,Tn)*hand[:,None]
no=np.where((np.einsum('ij,ij->i',no,q)<.05)[:,None],q,no);x=np.einsum('ij,ij->i',no,Tn);y=np.einsum('ij,ij->i',no,Bt);w=np.maximum(np.einsum('ij,ij->i',no,q),.2)
def bild(d,fuell):
    o=np.zeros((B*B,d.shape[1]),np.uint8);o[:]=fuell;o[m]=np.clip(d*255+.5,0,255).astype(np.uint8);return o.reshape(B,B,-1)
def rand(o,k=6):
    import cv2
    ma=np.zeros((B,B),np.uint8);ma[(I>=0).reshape(B,B)]=1;o=o.copy()
    for _ in range(k):
        g=cv2.dilate(o*ma[...,None],np.ones((3,3),np.uint8));g=g.reshape(o.shape);n2=cv2.dilate(ma,np.ones((3,3),np.uint8));neu=(n2==1)&(ma==0);o[neu]=g[neu];ma=n2
    return o
srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055)
licht=json.loads(sys.argv[5]) if len(sys.argv)>5 else [.10,.95,.90]
fb=rand(bild(srgb(fa),30));nb=rand(bild(np.stack([x,-y,w],1)/np.sqrt(x*x+y*y+w*w)[:,None]*.5+.5,(128,128,255)));rb=rand(bild(np.stack([np.zeros(n),rm[:,0],rm[:,1]],1),(0,200,0)));lb=rand(bild(srgb(li[:,None]*np.array(licht,np.float32)),0))
def jpg(a,q=88,sub=0,g=None):
    i=Image.fromarray(a);i=i.resize((g,g),Image.LANCZOS) if g else i;f=io.BytesIO();i.save(f,'JPEG',quality=q,subsampling=sub);return f.getvalue()
bilder=[jpg(fb,86,2),jpg(nb,84),jpg(rb,82,2,B//2),jpg(lb,86,2)];print([len(b)//1024 for b in bilder])
# Ecken entlang der UV-Naehte teilen
if name=='nacht22' or name.startswith('ensemble'):
    from naht22 import sauber
    T,U=sauber(T,U);nd=len(T)
sch=np.concatenate([T.reshape(-1,1).astype(np.float64),np.round(U.reshape(-1,2),6)],1);u,ix,inv=np.unique(sch,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1,3);vi=T.reshape(-1)[ix];uvv=U.reshape(-1,2)[ix].astype(np.float32)
raus=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1).astype(np.float32)
hero=open('../../assets/hero.glb','rb').read();n_=struct.unpack('<I',hero[12:16])[0];J=json.loads(hero[20:20+n_]);bn=hero[20+n_+8:]
sk=J['skins'][0];gel=[J['nodes'][q]['name'].replace('mixamorig:','') for q in sk['joints']];ki=np.array([gel.index(k) for k in K])
top=np.argsort(-W,1)[:,:4];tw=np.take_along_axis(W,top,1);tw=np.where(tw<.02,0,tw);tw/=tw.sum(1,keepdims=True);jo=ki[top];jo=np.where(tw>0,jo,0);wq=np.round(tw*255).astype(int);wq[:,0]+=255-wq.sum(1)
a=J['accessors'][sk['inverseBindMatrices']];bv=J['bufferViews'][a['bufferView']];o=bv.get('byteOffset',0)+a.get('byteOffset',0);ibm=bn[o:o+66*64]
# Visier als eigenes Material, damit die Verwandlung die Augen kennt
mitte=V[T].mean(1);vis=np.zeros(nd,bool)
if hasattr(L,'ist_visier'):
    r=np.zeros(nd,np.int32);c=np.ascontiguousarray(mitte,np.float32);L.ist_visier(P_(c),nd,P_(r));vis=r>0
teile=[inv[~vis],inv[vis]] if vis.any() else [inv]
bin_=b'';views=[];acc=[]
def dazu(b,**k):
    global bin_
    bin_+=b'\0'*(-len(bin_)%4);views.append(dict(buffer=0,byteOffset=len(bin_),byteLength=len(b),**k));bin_+=b;return len(views)-1
def feldA(arr,ct,ty,**k):
    v=dazu(arr.tobytes(),target=k.pop('target',34962));acc.append(dict(bufferView=v,componentType=ct,count=len(arr),type=ty,**k));return len(acc)-1
xv=raus(V[vi]);at=dict(POSITION=feldA(xv,5126,'VEC3',min=xv.min(0).tolist(),max=xv.max(0).tolist()),NORMAL=feldA(raus(N[vi]),5126,'VEC3'),TEXCOORD_0=feldA(uvv,5126,'VEC2'),JOINTS_0=feldA(jo[vi].astype(np.uint8),5121,'VEC4'),WEIGHTS_0=feldA(wq[vi].astype(np.uint8),5121,'VEC4',normalized=True))
pr=[]
for i,te in enumerate(teile):
    f=te.reshape(-1).astype(np.uint16 if len(vi)<65536 else np.uint32);pr.append(dict(attributes=at,indices=feldA(f,5123 if f.dtype==np.uint16 else 5125,'SCALAR',target=34963),material=i))
v=dazu(ibm);acc.append(dict(bufferView=v,componentType=5126,count=66,type='MAT4'))
im=[dict(bufferView=dazu(b),mimeType='image/jpeg') for b in bilder]
nodes=[{k:v for k,v in q.items() if k not in('mesh','skin')} for q in J['nodes']];erst=True
for i,q in enumerate(J['nodes']):
    if 'mesh' in q and erst:nodes[i]['mesh']=0;nodes[i]['skin']=0;nodes[i]['name']='Anzug';erst=False
weg={i for i,q in enumerate(J['nodes']) if 'mesh' in q and 'mesh' not in nodes[i]}
for q in nodes:
    if 'children' in q:q['children']=[c for c in q['children'] if c not in weg]
namen=['Model001_Material001.eigen','Model001_Material005.eigen'] if name=='nacht22' else ['Anzug_Stoff','Anzug_Visier']
def mat(nm):return dict(name=nm,pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicRoughnessTexture=dict(index=2),metallicFactor=1,roughnessFactor=1),normalTexture=dict(index=1),emissiveTexture=dict(index=3),emissiveFactor=[1,1,1])
aus_=dict(asset=dict(version='2.0',generator='CITY SWING Werkzeug',extras=dict(title=titel,author='Salman-7300',hinweis='Eigenes Modell, eigener Entwurf')),scene=0,scenes=J['scenes'],nodes=nodes,skins=[dict(joints=sk['joints'],skeleton=sk['skeleton'],inverseBindMatrices=len(acc)-1)],meshes=[dict(name='Anzug',primitives=pr)],materials=[mat(nm) for nm in namen][:len(pr)],textures=[dict(source=i,sampler=0) for i in range(4)],images=im,samplers=[dict(magFilter=9729,minFilter=9987,wrapS=33071,wrapT=33071)],accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(bin_)+(-len(bin_)%4))])
j=json.dumps(aus_,separators=(',',':')).encode();j+=b' '*(-len(j)%4);bin_+=b'\0'*(-len(bin_)%4)
open(aus,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(bin_))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(bin_),0x4E4942)+bin_)
print(aus,(28+len(j)+len(bin_))//1024,'KB',len(vi),'Ecken',nd,'Dreiecke, Visier',vis.sum(),time.time()-t0)
