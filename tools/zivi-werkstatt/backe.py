"""Fertige Figur: ausduennen, UV, backen, GLB schreiben"""
import sys; sys.path.insert(0,'/home/claude/work/zivi')
from haare import *
import bpy,io,json,struct,trimesh,xatlas,pickle,os
from PIL import Image
from scipy.spatial import cKDTree
# ---------- Rauschen im Raum
_G={}
def rauschen(p,f,seed=0,okt=1):
    k=seed; 
    if k not in _G: _G[k]=np.random.default_rng(100+seed).random((64,64,64)).astype(np.float32)
    s=0; a=1; g=0
    for o in range(okt): q=(p*f*2**o+17.3*o+seed*3.1); s=s+a*map_coordinates(_G[k],(q%64).T,order=1,mode='grid-wrap'); g+=a; a*=.5
    return s/g*2-1
def zelle(p,f,seed=0):
    """Punktmuster: Abstand zum naechsten Zufallspunkt im Gitter"""
    q=p*f; i=np.floor(q); best=np.full(len(p),9.)
    for a in(-1,0,1):
        for b in(-1,0,1):
            for c in(-1,0,1):
                z=i+[a,b,c]; h=np.sin(z@np.array([127.1,311.7,74.7])+seed)*43758.5453; r=np.stack([h-np.floor(h),(h*1.7)-np.floor(h*1.7),(h*2.3)-np.floor(h*2.3)],1); best=np.minimum(best,np.linalg.norm(z+r-q,axis=1))
    return best
def blender_netz(V,F,ziel,uv=None,gruppe=None):
    """Blender-Vereinfachung (behaelt UV, wenn angegeben)"""
    me=bpy.data.meshes.new('m'); me.from_pydata(V.tolist(),[],F.tolist()); ob=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob
    if uv is not None: l=me.uv_layers.new(name='u'); l.data.foreach_set('uv',uv.reshape(-1).astype(np.float32))
    m=ob.modifiers.new('d','DECIMATE'); m.ratio=min(1,ziel/len(F)); m.use_collapse_triangulate=True
    if gruppe is not None: g=ob.vertex_groups.new(name='g'); [g.add([int(i)],float(w),'REPLACE') for i,w in enumerate(gruppe) if w>0]; m.vertex_group='g'; m.vertex_group_factor=1.; 
    dg=bpy.context.evaluated_depsgraph_get(); e=ob.evaluated_get(dg).to_mesh(); e.calc_loop_triangles(); V2=np.zeros(len(e.vertices)*3); e.vertices.foreach_get('co',V2); T=np.zeros(len(e.loop_triangles)*3,np.int32); e.loop_triangles.foreach_get('vertices',T); T=T.reshape(-1,3); U=None
    if uv is not None: L_=np.zeros(len(e.loop_triangles)*3,np.int32); e.loop_triangles.foreach_get('loops',L_); q=np.zeros(len(e.loops)*2,np.float32); e.uv_layers[0].data.foreach_get('uv',q); U=q.reshape(-1,2)[L_].reshape(-1,3,2)
    ob.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return V2.reshape(-1,3),T,U
def saumlippe(V,F,tief=.020,ein=.004):
    """offene Raender nach innen umschlagen, damit niemand in leere Kleidung schaut"""
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); s=np.sort(e,1); u,inv,z=np.unique(s,axis=0,return_inverse=True,return_counts=True); r=e[z[inv.ravel()]==1]
    if not len(r): return V,F,np.zeros(len(F),bool)
    N=ecknormal(V,F); n=len(V); k=np.unique(r); im=np.zeros(n,bool); im[k]=True; d=np.zeros((n,3)); w=np.zeros(n)
    for a in range(3):
        for b in range(3):
            if a!=b: q=~im[F[:,b]]; np.add.at(d,F[q,a],nrm(V[F[q,b]]-V[F[q,a]]))
    d=nrm(d-N*(d*N).sum(1)[:,None]); # am Rand entlang glaetten
    tr=np.zeros((n,3)); t_=nrm(V[r[:,1]]-V[r[:,0]]); np.add.at(tr,r[:,0],t_); np.add.at(tr,r[:,1],t_); tr=nrm(tr)
    for _ in range(4): q=d.copy(); np.add.at(q,r[:,0],d[r[:,1]]); np.add.at(q,r[:,1],d[r[:,0]]); q=q-tr*(q*tr).sum(1)[:,None]; d[k]=nrm(q[k])
    neu=np.full(n,-1); neu[k]=np.arange(len(k))+n; W=V[k]+d[k]*tief-N[k]*ein; a,b=r[:,0],r[:,1]; L_=np.concatenate([np.stack([b,a,neu[a]],1),np.stack([b,neu[a],neu[b]],1)]); return np.concatenate([V,W]),np.concatenate([F,L_]),np.r_[np.zeros(len(F),bool),np.ones(len(L_),bool)]
class Ofen:
    def __init__(s,V,T,U,B,Vh=None,Fh=None,Nl=None):
        """U (nT,3,2) mit v nach unten"""
        s.B=B; s.V,s.T,s.U=V,T,U; I=np.zeros(B*B,np.int32); W=np.zeros((B*B,3),np.float32); u=f32(U.reshape(-1,6)); L.karte(P_(u),len(T),B,P_(I),P_(W)); s.m=np.where(I>=0)[0]; s.I=I[s.m]; s.W=W[s.m]; s.N=ecknormal(V,T) if Nl is None else Nl; i=T[s.I]; s.p=(V[i]*s.W[...,None]).sum(1); s.n=nrm((s.N[i]*s.W[...,None]).sum(1)).astype(np.float32); s.hoch=s.n.copy(); s.treffer=np.zeros(len(s.m),bool)
        if Vh is not None:
            Nh=ecknormal(Vh,Fh); FN=nrm(np.cross(Vh[Fh[:,1]]-Vh[Fh[:,0]],Vh[Fh[:,2]]-Vh[Fh[:,0]])); rt=np.zeros(len(s.m),np.int32); rb=np.zeros((len(s.m),3),np.float32); L.nahe(P_(f32(Vh)),P_(i32(Fh)),len(Fh),P_(f32(FN)),P_(f32(s.p)),P_(f32(s.n)),len(s.m),Fl(.012),Fl(.035),P_(rt),P_(rb)); j=rt>=0; s.treffer=j; k=Fh[rt[j]]; s.hoch[j]=nrm((Nh[k]*rb[j][...,None]).sum(1)); s.p[j]=(Vh[k]*rb[j][...,None]).sum(1); s.ht,s.hb=rt,rb
    def tangenten(s):
        e1=s.V[s.T[:,1]]-s.V[s.T[:,0]]; e2=s.V[s.T[:,2]]-s.V[s.T[:,0]]; d1=s.U[:,1]-s.U[:,0]; d2=s.U[:,2]-s.U[:,0]; k=s.I; det=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]; det=np.where(abs(det)<1e-12,1e-12,det); a=((e1*d2[:,1:]-e2*d1[:,1:])/det[:,None])[k]; b=((e2*d1[:,:1]-e1*d2[:,:1])/det[:,None])[k]; q=s.n; a=nrm(a-q*(a*q).sum(1)[:,None]); b=b-q*(b*q).sum(1)[:,None]; h=np.sign((np.cross(a,b)*q).sum(1)); return a,np.cross(q,a)*h[:,None]
    def normalkarte(s,hoehe=None,staerke=1.):
        """hoehe: Zusatzrelief in Metern je Bildpunkt"""
        T,Bt=s.tangenten(); x=(s.hoch*T).sum(1); y=(s.hoch*Bt).sum(1); z=np.maximum((s.hoch*s.n).sum(1),.25); x=x/z*staerke; y=y/z*staerke
        if hoehe is not None:
            B=s.B; H=np.zeros(B*B,np.float32); H[s.m]=hoehe; H=H.reshape(B,B); M=np.zeros(B*B,np.uint8); M[s.m]=1; M=M.reshape(B,B); gx=np.zeros((B,B),np.float32); gy=np.zeros((B,B),np.float32); gx[:,1:-1]=(H[:,2:]-H[:,:-2])/2*(M[:,2:]*M[:,:-2]); gy[1:-1]=(H[2:]-H[:-2])/2*(M[2:]*M[:-2])
            e1=s.V[s.T[:,1]]-s.V[s.T[:,0]]; e2=s.V[s.T[:,2]]-s.V[s.T[:,0]]; fa=np.linalg.norm(np.cross(e1,e2),axis=1); d1=s.U[:,1]-s.U[:,0]; d2=s.U[:,2]-s.U[:,0]; fu=np.abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]); px=np.sqrt(np.maximum(fa/np.maximum(fu,1e-12),1e-10))/B; px=np.clip(px,2e-4,.01)[s.I]; x=x-np.clip(gx.reshape(-1)[s.m]/px,-1.2,1.2); y=y-np.clip(gy.reshape(-1)[s.m]/px,-1.2,1.2)
        w=1/np.sqrt(x*x+y*y+1); return s.bild(np.stack([x*w,-y*w,w],1)*.5+.5,(128,128,255))
    def bild(s,d,fuell=(0,0,0)):
        o=np.zeros((s.B*s.B,3),np.uint8); o[:]=fuell; o[s.m]=np.clip(d*255+.5,0,255).astype(np.uint8); o=o.reshape(s.B,s.B,3); ma=np.zeros(s.B*s.B,np.uint8); ma[s.m]=1; ma=ma.reshape(s.B,s.B)
        for _ in range(6):
            g=cv2.dilate(o*ma[...,None],np.ones((3,3),np.uint8)); m2=cv2.dilate(ma,np.ones((3,3),np.uint8)); j=(m2==1)&(ma==0); o[j]=g[j]; ma=m2
        return o
    def verdeckung(s,szene,strahlen=24,weit=.22,halb=2,seed=1,ab=.0025,n=None,glatt=1.1):
        """Umgebungsverdeckung mit Strahlen; nur jeder halb-te Punkt, dann geglaettet"""
        rng=np.random.default_rng(seed); B=s.B; yy,xx=np.divmod(s.m,B); w=(yy%halb==0)&(xx%halb==0); p=s.p[w]; n=(s.hoch if n is None else n)[w]; a=np.zeros(len(p)); 
        for i in range(strahlen):
            d=nrm(n+nrm(rng.normal(size=n.shape))*.98); t=szene.ray.intersects_first(p+n*ab,d) if False else None
            loc=szene.ray.intersects_location(p+n*ab,d,multiple_hits=False); h=np.full(len(p),9.); h[loc[1]]=np.linalg.norm(loc[0]-(p+n*ab)[loc[1]],axis=1); a+=np.clip(h/weit,0,1)**.6
        a/=strahlen; b=B//halb; A=np.zeros((b,b),np.float32); G=np.zeros((b,b),np.float32); A[yy[w]//halb,xx[w]//halb]=a; G[yy[w]//halb,xx[w]//halb]=1; A=cv2.GaussianBlur(A,(0,0),glatt); G=cv2.GaussianBlur(G,(0,0),glatt); A=np.where(G>1e-3,A/np.maximum(G,1e-3),1); return cv2.resize(A,(B,B),interpolation=cv2.INTER_LINEAR).reshape(-1)[s.m]
def jpg(a,q=88,sub=0): f=io.BytesIO(); Image.fromarray(a).save(f,'JPEG',quality=q,subsampling=sub); return f.getvalue()
def png(a): f=io.BytesIO(); Image.fromarray(a).save(f,'PNG'); return f.getvalue()
# ---------- GLB
def schreibe(aus,K,teile,mats,bilder,titel):
    """teile: Liste dict(name,V,N,U (Ecken-UV),T,W,mat)"""
    b=K.B; KN=S.KN; bin_=bytearray(); views=[]; acc=[]
    def dazu(x,**k):
        while len(bin_)%4: bin_.append(0)
        views.append(dict(buffer=0,byteOffset=len(bin_),byteLength=len(x),**k)); bin_.extend(x); return len(views)-1
    def feldA(a,ct,ty,target=34962,**k): v=dazu(a.tobytes(),target=target); acc.append(dict(bufferView=v,componentType=ct,count=len(a),type=ty,**k)); return len(acc)-1
    nodes=[dict(name='RootNode',children=[1])]; idx={}
    for k in KN:
        idx[k]=len(nodes); q=S.nach_quat(S.ROT[k]); nodes.append(dict(name='mixamorig:'+k,translation=[round(float(x),6) for x in b['lok'][k]],rotation=[round(float(x),7) for x in q]))
    for k in KN:
        p=S.PAR[k]
        if p in idx: nodes[idx[p]].setdefault('children',[]).append(idx[k])
    ibm=np.stack([b['inv'][k].T for k in KN]).astype(np.float32).reshape(-1,16); ib=dazu(ibm.tobytes()); acc.append(dict(bufferView=ib,componentType=5126,count=len(KN),type='MAT4')); ia=len(acc)-1; meshes=[]
    for t in teile:
        W=t['W'].copy(); top=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,top,1); w=np.where(w<.02,0,w); w/=w.sum(1,keepdims=True); top=np.where(w>0,top,0); q=np.round(w*255).astype(int); q[:,0]+=255-q.sum(1); V=f32(t['V']); n8=np.round(np.clip(np.c_[t['N'],np.zeros(len(V))],-1,1)*127).astype(np.int8)
        at=dict(POSITION=feldA(V,5126,'VEC3',min=[float(x) for x in V.min(0)],max=[float(x) for x in V.max(0)]),NORMAL=feldA(f32(t['N']),5126,'VEC3'),TEXCOORD_0=feldA(f32(t['U']),5126,'VEC2'),JOINTS_0=feldA(top.astype(np.uint8),5121,'VEC4'),WEIGHTS_0=feldA(q.astype(np.uint8),5121,'VEC4',normalized=True)); f=t['T'].reshape(-1); f=f.astype(np.uint16 if len(V)<65536 else np.uint32); meshes.append(dict(name=t['name'],primitives=[dict(attributes=at,indices=feldA(f,5123 if f.dtype==np.uint16 else 5125,'SCALAR',target=34963),material=t['mat'])])); nodes.append(dict(name=t['name'],mesh=len(meshes)-1,skin=0)); nodes[0]['children'].append(len(nodes)-1)
    im=[dict(bufferView=dazu(x),mimeType='image/png' if x[:4]==b'\x89PNG' else 'image/jpeg') for x in bilder]
    J=dict(asset=dict(version='2.0',generator='CITY SWING Werkzeug',extras=dict(title=titel,author='Salman-7300',hinweis='Eigene Figur; Grundkoerper aus MakeHuman-Daten (CC0)')),scene=0,scenes=[dict(nodes=[0])],nodes=nodes,skins=[dict(joints=[idx[k] for k in KN],skeleton=1,inverseBindMatrices=ia)],meshes=meshes,materials=mats,textures=[dict(source=i,sampler=0) for i in range(len(im))],images=im,samplers=[dict(magFilter=9729,minFilter=9987,wrapS=33071,wrapT=33071)],accessors=acc,bufferViews=views)
    while len(bin_)%4: bin_.append(0)
    J['buffers']=[dict(byteLength=len(bin_))]; j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(aus,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(bin_))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(bin_),0x4E4942)+bytes(bin_)); return (28+len(j)+len(bin_))//1024
def trenne(V,T,U,N,W=None):
    """Ecken entlang der UV-Naehte teilen -> V,N,U je Ecke, T"""
    s=np.concatenate([T.reshape(-1,1).astype(float),np.round(U.reshape(-1,2),6)],1); u,ix,inv=np.unique(s,axis=0,return_index=True,return_inverse=True); vi=T.reshape(-1)[ix]; return vi,U.reshape(-1,2)[ix],inv.reshape(-1,3)
def gewichte(K,V,F=None,runden=0,fest=None):
    """Knochengewichte vom naechsten Hautpunkt, ueber den Stoff geglaettet"""
    t=np.zeros(len(V),np.int32); b=np.zeros((len(V),3),np.float32); FN=nrm(np.cross(K.v[K.T[:,1]]-K.v[K.T[:,0]],K.v[K.T[:,2]]-K.v[K.T[:,0]])); L.nahe(P_(K.v),P_(K.T),len(K.T),P_(f32(FN)),P_(f32(V)),None,len(V),Fl(.03),Fl(.40),P_(t),P_(b)); t=np.maximum(t,0); W=(K.GW[K.T[t]]*b[...,None]).sum(1)
    if runden and F is not None:
        A=glatt_op(F,len(V))
        for _ in range(runden): W=.5*W+.5*(A@W)
    return W/W.sum(1,keepdims=True)
