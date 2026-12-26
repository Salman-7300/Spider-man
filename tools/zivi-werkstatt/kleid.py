import ctypes,numpy as np,time,sys
from scipy.ndimage import gaussian_filter,map_coordinates
from skimage.measure import marching_cubes
import mh,leute8,skelett as S
L=ctypes.CDLL('/home/claude/work/zivi/zivi.so'); P_=lambda a:a.ctypes.data_as(ctypes.c_void_p); Fl=ctypes.c_float
f32=lambda a:np.ascontiguousarray(a,np.float32); i32=lambda a:np.ascontiguousarray(a,np.int32)
def nrm(x): return x/(np.linalg.norm(x,axis=-1,keepdims=True)+1e-12)
def drei(q): 
    a=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); return a[(a[:,0]!=a[:,1])&(a[:,1]!=a[:,2])&(a[:,0]!=a[:,2])]
def ecknormal(V,T):
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); N=np.zeros_like(V,dtype=np.float64)
    for a in range(3): np.add.at(N,T[:,a],n)
    return nrm(N).astype(np.float32)
sm=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
class Koerper:
    h=.004
    def __init__(k,name):
        t0=time.time(); v=mh.person(**leute8.P[name])*.1; g=mh.GR['body']; v[:,1]-=v[g][:,1].min(); k.name=name; k.v=f32(v); k.G={a:np.array(b,float) for a,b in mh.gelenke(v).items()}; k.B=S.binde(k.G)
        GW=np.zeros((len(v),len(S.KN)),np.float32)
        for b,l in mh.GEW.items():
            i=S.KN.index(b.split(':')[1])
            for a,w in l: GW[a,i]+=w
        k.GW=GW/np.maximum(GW.sum(1,keepdims=True),1e-6); B=mh.BASIS; k.fq=B['f'][B['fg']==0]; k.ftq=B['ft'][B['fg']==0]; k.T=i32(drei(k.fq)); k.N=ecknormal(k.v,k.T)
        k.hoehe=float(v[g][:,1].max()); w=lambda *n: k.GW[:,[S.KN.index(a) for a in n]].sum(1)
        k.arm=w(*[a for a in S.KN if ('Arm' in a or 'Hand' in a)]); k.kopf=w('Head'); k.bein=w(*[a for a in S.KN if 'Leg' in a or 'Foot' in a or 'Toe' in a])
        k.o=f32([-.70,-.06,-.34]); k.n=[int(1.40/k.h)+1,int((k.hoehe+.1)/k.h)+1,int(.80/k.h)+1]
        k.D=np.zeros(k.n,np.float32); k.tri=np.zeros(k.n,np.int32); L.feld(P_(k.v),P_(k.T),len(k.T),P_(k.o),Fl(k.h),*k.n,Fl(.0105),Fl(.16),P_(k.D),P_(k.tri)); 
        k.y=k.o[1]+np.arange(k.n[1])*k.h; k.x=k.o[0]+np.arange(k.n[0])*k.h; k.z=k.o[2]+np.arange(k.n[2])*k.h
        fr=leute8.P[name]['frau']>.5; k.Dk=gaussian_filter(k.D,5.5 if fr else 3.2)-(.0030 if fr else .0010)      # glatter Koerper als Unterlage fuer Stoff
        a=np.where(k.tri>=0,k.arm[k.T[np.maximum(k.tri,0),0]],0).astype(np.float32); k.armf=gaussian_filter(a,4)
        # Marken
        k.schritt=float(k.v[g][(abs(k.v[g][:,0])<.004)][:,1].min()) if False else None
        m=k.D[k.n[0]//2,:,:]; innen=(m<0).any(1); k.schritt=float(k.y[np.where(innen&(k.y>k.hoehe*.3))[0][0]]); G=k.G
        k.knie=G['LeftLeg'][1]; k.knoechel=G['LeftFoot'][1]; k.huefte=G['LeftUpLeg'][1]; k.taille=G['Spine1'][1]; k.hals=G['Neck'][1]; k.schulter=G['LeftArm'][1]
        print(name,'Hoehe %.2f Schritt %.2f Taille %.2f Hals %.2f'%(k.hoehe,k.schritt,k.taille,k.hals),'%.1fs'%(time.time()-t0),flush=True)
    def armlage(k,p):
        """Strecke laengs des Arms ab Schulter (m), Abstand zur Armachse, Seite"""
        s=np.where(p[:,0]>0,1,-1); r=np.zeros(len(p)); ab=np.full(len(p),9.)
        for q,n in((1,'Left'),(-1,'Right')):
            i=s==q; A,B,C,H=[k.G[n+a] for a in('Arm','ForeArm','Hand','HandMiddle1')]; o=0
            for a,b,letzt in((A,B,0),(B,C,0),(C,H,1)):
                d=b-a; l=np.linalg.norm(d); u=(p[i]-a)@d/l; uu=np.clip(u,-9 if a is A else 0,9 if letzt else l); e=np.linalg.norm(p[i]-a-np.clip(u,0,l)[:,None]*d/l,axis=1); j=e<ab[i]-1e-6; t=r[i]; t[j]=(o+uu)[j]; r[i]=t; t=ab[i]; t[j]=e[j]; ab[i]=t; o+=l
        return r,ab,s
    def armmasse(k): A,B,C=[k.G['Left'+a] for a in('Arm','ForeArm','Hand')]; a=np.linalg.norm(B-A); return a,a+np.linalg.norm(C-B)
def huelle(K,E,schritt=2):
    V,F,_,_=marching_cubes(E,0,step_size=schritt,spacing=(K.h,)*3); V=V+K.o; return V.astype(np.float64),F[:,::-1].copy()
def schneide(V,F,f,attr=None):
    """behaelt f>0, trennt Dreiecke sauber an der Linie"""
    f=np.asarray(f,float).copy(); V=np.asarray(V,float).copy()
    # Ecken dicht an der Schnittlinie auf die Linie ziehen: keine Splitter-Dreiecke am Rand
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]]); a,b=e[:,0],e[:,1]; q=(f[a]*f[b]<0); a,b=a[q],b[q]; t=f[a]/(f[a]-f[b]); q=t<.38; a,b,t=a[q],b[q],t[q]; o=np.argsort(t); a,b,t=a[o],b[o],t[o]; _,i=np.unique(a,return_index=True); a,b,t=a[i],b[i],t[i]; V[a]=V[a]*(1-t[:,None])+V[b]*t[:,None]; f[a]=0; f[abs(f)<1e-9]=1e-12; p=f>0; z=p[F].sum(1); ganz=F[z==3]; neu=[]; kante={}; Vn=[V]; n=len(V)
    def teil(lone,q):
        # lone: Dreiecke mit genau einer Ecke auf der einen Seite; q True: diese Ecke bleibt
        i=np.argmax(p[lone]==q,1); r=np.arange(len(lone)); a,b,c=lone[r,i],lone[r,(i+1)%3],lone[r,(i+2)%3]; return a,b,c
    K_=[]
    A1=teil(F[z==1],True); A2=teil(F[z==2],False)
    e=np.concatenate([np.stack([A1[0],A1[1]],1),np.stack([A1[0],A1[2]],1),np.stack([A2[0],A2[1]],1),np.stack([A2[0],A2[2]],1)]); es=np.sort(e,1); u,inv=np.unique(es,axis=0,return_inverse=True); inv=inv.ravel(); t=f[u[:,0]]/(f[u[:,0]]-f[u[:,1]]); W=V[u[:,0]]*(1-t[:,None])+V[u[:,1]]*t[:,None]; m1,m2=len(A1[0]),len(A2[0]); x=inv+n
    ab,ac,cb,cc=x[:m1],x[m1:2*m1],x[2*m1:2*m1+m2],x[2*m1+m2:]
    T=[ganz,np.stack([A1[0],ab,ac],1),np.stack([A2[1],A2[2],cb],1),np.stack([A2[2],cc,cb],1)]; F2=np.concatenate(T); V2=np.concatenate([V,W]); return putz(V2,F2)
def putz(V,F,tol=.0012):
    """kurze Kanten zusammenlegen, unbenutzte Ecken weg, nur grosse Stuecke"""
    import scipy.sparse as sp,scipy.sparse.csgraph as cg
    k=np.round(V/tol).astype(np.int64); _,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); V=V[ix]; F=inv[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    n=len(V); A=sp.coo_matrix((np.ones(len(F)*3),(F.ravel(),np.roll(F,1,1).ravel())),(n,n)); c,l=cg.connected_components(A,False); z=np.bincount(l[F[:,0]],minlength=c); gut=z>z.max()*.08; F=F[gut[l[F[:,0]]]]; u,inv=np.unique(F,return_inverse=True); return V[u],inv.reshape(-1,3)
def kanten(F):
    e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,inv,z=np.unique(e,axis=0,return_inverse=True,return_counts=True); return u,inv.ravel(),z
def rand(F,n):
    u,_,z=kanten(F); r=np.zeros(n,bool); r[u[z==1].ravel()]=True; return r
def glatt_op(F,n):
    import scipy.sparse as sp
    u,_,_=kanten(F); A=sp.coo_matrix((np.ones(len(u)*2),(np.r_[u[:,0],u[:,1]],np.r_[u[:,1],u[:,0]])),(n,n)).tocsr(); return sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
def entspanne(V,F,K,E,runden=6):
    """gleichmaessige Dreiecke: seitlich glaetten, zurueck auf die Flaeche"""
    A=glatt_op(F,len(V)); r=rand(F,len(V)); g=np.zeros((len(V),3),np.float32); d=np.zeros(len(V),np.float32)
    for _ in range(runden):
        W=A@V; W[r]=V[r]; V=V+(W-V)*.6; p=f32(V); L.probe(P_(E),P_(K.o),Fl(K.h),P_(i32(K.n)),P_(p),len(p),P_(d),P_(g)); q=np.maximum((g**2).sum(1),.05); s=(d/q)[:,None]*g; s[r]=0; V=V-np.clip(s,-.006,.006)
    return V
def biegung(F):
    """gegenueberliegende Ecken je Innenkante"""
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); g=np.concatenate([F[:,2],F[:,0],F[:,1]]); s=np.sort(e,1); o=np.lexsort((s[:,1],s[:,0])); s=s[o]; g=g[o]; m=(s[1:]==s[:-1]).all(1); return np.stack([g[:-1][m],g[1:][m]],1)
def misch_kanten(E,rng): return E[rng.permutation(len(E))]
def simuliere(V,F,K,D,mehr_l,mehr_q,achse,halt,dick=.003,weich=1e-7,biege=2e-6,biegl=.985,schritte=150,iter=12,dt=1/60,schwer=(0,-3.2,0),daempf=.93,reib=.35,seed=1,selbst=0,anlauf=None):
    """mehr_l/mehr_q: Stoffueberschuss laengs/quer zur Achse je Ecke, halt: Festhalten je Ecke 0..1"""
    rng=np.random.default_rng(seed); u,_,_=kanten(F); u=misch_kanten(u,rng); X=f32(V+rng.normal(size=V.shape)*.0004); d=V[u[:,0]]-V[u[:,1]]; a=nrm(achse[u].mean(1)); ml=mehr_l[u].mean(1); mq=mehr_q[u].mean(1); l=(d*a).sum(1); q2=np.maximum((d*d).sum(1)-l*l,0); L0=np.sqrt((l*(1+ml))**2+q2*(1+mq)**2)
    b=misch_kanten(biegung(F),rng); bl=np.linalg.norm(V[b[:,0]]-V[b[:,1]],axis=1); fak=np.sqrt((1+ml.mean())*(1+mq.mean())); BL=bl*biegl*(1+.5*(mehr_l[b].mean(1)+mehr_q[b].mean(1)))
    dk=np.full(len(V),dick,np.float32) if np.isscalar(dick) else f32(dick)
    L.stoff(P_(X),len(X),P_(i32(u)),P_(f32(L0)),P_(f32(np.full(len(u),weich))),len(u),P_(i32(b)),P_(f32(BL)),P_(f32(np.full(len(b),biege))),len(b),P_(f32(V)),P_(f32(halt)),P_(D),P_(K.o),Fl(K.h),P_(i32(K.n)),P_(dk),schritte,iter,Fl(dt),P_(f32(np.broadcast_to(np.asarray(schwer,float),(len(X),3)))),Fl(daempf),Fl(reib),selbst,Fl(.006))
    return X.astype(np.float64)
def taubin(V,F,n=2,a=.5,b=-.53):
    A=glatt_op(F,len(V)); r=rand(F,len(V)); u,_,z=kanten(F); u=u[z==1]
    for _ in range(4):      # Rand als Linie glaetten
        W=np.zeros_like(V); c=np.zeros(len(V)); np.add.at(W,u[:,0],V[u[:,1]]); np.add.at(W,u[:,1],V[u[:,0]]); np.add.at(c,u.ravel(),1); j=c==2; V=V.copy(); V[j]=V[j]*.5+W[j]/2*.5
    for _ in range(n):
        for s in(a,b): W=V+(A@V-V)*s; W[r]=V[r]; V=W
    return V
tab=lambda y,xs,ys: np.interp(y,xs,ys)
def schmoos(a,s): return gaussian_filter(a,s)
