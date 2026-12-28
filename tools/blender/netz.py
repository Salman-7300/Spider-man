# Netz aus dem Abstandsfeld, vereinfacht, mit UV und Knochengewichten (Blender)
import ctypes,numpy as np,sys,time,json,struct
name=sys.argv[1]; ziel=int(sys.argv[2]) if len(sys.argv)>2 else 26000
L=ctypes.CDLL(f'./{name}.so');F=ctypes.c_float;vp=ctypes.c_void_p
t=time.time();s=.0058;o=np.array([-.98,-.03,-.42]);n=[int(1.96/s)+1,int(2.62/s)+1,int(.86/s)+1]
if 'bpy' not in sys.modules:
    from skimage.measure import marching_cubes
    g=np.zeros(n,np.float32);L.gitter(F(o[0]),F(o[1]),F(o[2]),F(s),*n,g.ctypes.data_as(vp));print('feld',time.time()-t)
    v,f,_,_=marching_cubes(g,0,spacing=(s,s,s));v=v+o
    def feld(p,a=0):
        p=np.ascontiguousarray(p,np.float32);r=np.zeros(len(p),np.float32);L.felder(p.ctypes.data_as(vp),len(p),r.ctypes.data_as(vp),a);return r
    def grad(p,e=.0015):
        return np.stack([feld(p+e*np.eye(3)[k])-feld(p-e*np.eye(3)[k]) for k in range(3)],1)
    def nrm(x): return x/(np.linalg.norm(x,axis=1,keepdims=True)+1e-12)
    N=nrm(grad(v));
    # Auflagen als echte Hoehe
    rg=np.random.default_rng(1);h=0
    for _ in range(14):
        q=v+rg.normal(size=v.shape)*.0055;h=h+(feld(q)-feld(q,1))/14
    v=v+N*np.clip(h,-.004,.02)[:,None]
    a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]
    if (np.einsum('ij,ij->i',np.cross(b-a,c-a),N[f[:,0]])).mean()<0:f=f[:,::-1]
    print('dreiecke',len(f),time.time()-t)
    np.savez(name+'_roh.npz',v=v,f=f);sys.exit(0)
z=np.load(name+'_roh.npz');v,f=z['v'],z['f']
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
me=bpy.data.meshes.new('leib');me.from_pydata(np.stack([v[:,0],-v[:,2],v[:,1]],1),[],f);ob=bpy.data.objects.new('leib',me);bpy.context.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob;ob.select_set(True)
# lose Kleinteile weg
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0004);bpy.ops.object.mode_set(mode='OBJECT')
m=ob.modifiers.new('d','DECIMATE');m.ratio=ziel/len(me.polygons);m.use_symmetry=False;bpy.ops.object.modifier_apply(modifier='d')
print('vereinfacht',len(ob.data.polygons),time.time()-t)
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.quads_convert_to_tris();bpy.ops.uv.smart_project(angle_limit=np.radians(70),island_margin=.0015,area_weight=.3);bpy.ops.object.mode_set(mode='OBJECT')
# Knochen aus der Ruhehaltung
G=json.load(open('gelenke.json'));ende={k:None for k in G}
kind={'Hips':'Spine','Spine':'Spine1','Spine1':'Spine2','Spine2':'Neck','Neck':'Head'}
for S in('Left','Right'):
    kind.update({S+'Shoulder':S+'Arm',S+'Arm':S+'ForeArm',S+'ForeArm':S+'Hand',S+'Hand':S+'HandMiddle1',S+'UpLeg':S+'Leg',S+'Leg':S+'Foot',S+'Foot':S+'ToeBase'})
    for q in('Thumb','Index','Middle','Ring','Pinky'):
        for i in(1,2):kind[f'{S}Hand{q}{i}']=f'{S}Hand{q}{i+1}'
import scipy.sparse as sp,scipy.sparse.linalg as sl

me=ob.data;V=np.array([x.co for x in me.vertices]);V=np.stack([V[:,0],V[:,2],-V[:,1]],1)
T=np.array([p.vertices[:] for p in me.polygons]);U=np.array([d.uv[:] for d in me.uv_layers.active.data]).reshape(-1,3,2);K=list(G)
RAD=dict(Hips=.15,Spine=.13,Spine1=.13,Spine2=.14,Neck=.06,Head=.11,Shoulder=.075,Arm=.062,ForeArm=.047,Hand=.034,UpLeg=.095,Leg=.053,Foot=.05,ToeBase=.05)
RAD.update(json.load(open(name+'_rad.json')) if __import__('os').path.exists(name+'_rad.json') else {})
D=np.zeros((len(V),len(K)))
for i,k in enumerate(K):
    p=np.array(G[k])
    if k in kind:q=np.array(G[kind[k]])
    elif k=='Head':q=p+[0,.2,0]
    elif 'Toe' in k:q=p+[0,.02,.07]
    else:q=p+(p-np.array(G[k[:-1]+'2']))
    if 'Shoulder' in k:q=p+(q-p)*.8
    if k=='Spine2':p=np.array([0,1.77,-.02])
    if k=='Spine1':q=np.array([0,1.75,-.02])
    d=q-p;u=np.clip((V-p)@d/(d@d),0,1);D[:,i]=np.linalg.norm(V-p-u[:,None]*d,axis=1)
    kk=k.replace('Left','').replace('Right','');r=RAD.get(kk,.019);D[:,i]-=r
    if 'Left' in k:D[V[:,0]<-.02,i]=9
    if 'Right' in k:D[V[:,0]>.02,i]=9
kopf=(V[:,1]>2.225)&(abs(V[:,0])<.2);D[kopf]=9;D[kopf,K.index('Head')]=.02
if hasattr(L,'fest'):
    q=np.ascontiguousarray(V,np.float32);r=np.zeros(len(V),np.int32);L.fest(q.ctypes.data_as(vp),len(V),r.ctypes.data_as(vp));D[r==1]=9;D[r==1,K.index('Spine2')]=0
    D[r==2]=9;D[r==2,K.index('LeftArm')]=0
nah=D.argmin(1);dm=np.maximum(D.min(1),0)+np.array([RAD.get(K[i].replace('Left','').replace('Right',''),.019) for i in nah])
# Waermeleitung ueber die Haut
E=[];w=[]
for a in range(3):
    i,j,k=T[:,a],T[:,(a+1)%3],T[:,(a+2)%3];x=V[i]-V[k];y=V[j]-V[k];c=np.einsum('ij,ij->i',x,y)/(np.linalg.norm(np.cross(x,y),axis=1)+1e-9);E+=[(i,j)];w+=[np.clip(c,.02,20)*.5]
I=np.concatenate([e[0] for e in E]);J=np.concatenate([e[1] for e in E]);w=np.concatenate(w);n=len(V)
A=sp.coo_matrix((np.r_[w,w],(np.r_[I,J],np.r_[J,I])),(n,n)).tocsr();Lp=sp.diags(np.asarray(A.sum(1)).ravel())-A
ar=np.zeros(n);fl=np.linalg.norm(np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),axis=1)/6
for a in range(3):np.add.at(ar,T[:,a],fl)
starr=(r>0) if hasattr(L,'fest') else np.zeros(n,bool);H=ar*1.6/np.maximum(dm,.01)**2;H[starr]*=400;S=sl.splu((Lp+sp.diags(H+1e-9)).tocsc());P=np.zeros((n,len(K)));P[np.arange(n),nah]=H;W=np.clip(S.solve(P),0,1).astype(np.float32);print('gewichte',time.time()-t)
leere=W.sum(1)<.01;W[np.where(leere)[0],nah[leere]]=1
np.savez(name+'_netz.npz',V=V,T=T,U=U,W=W,K=np.array(K));print('leer',(W.sum(1)<.01).sum(),len(V),len(T))
