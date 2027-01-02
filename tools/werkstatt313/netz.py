import os; HIER=os.path.dirname(os.path.abspath(__file__))
"""Aus den Blender-Raeumen werden leichte Netze fuer das Spiel (3.13).
Grosse Dinge behalten ihre Form, Kleinkram (Buecher, Obst, Blueten) wird zu Buendeln. Die Farbe kommt im Spiel aus dem Bild des Raums,
hier nur der Ersatz fuer alles, was das Bild nicht zeigt."""
import sys,math,json,struct,collections
import numpy as np
from PIL import Image
from scipy.spatial import ConvexHull
import teile as TL
W,D,H=8.,6.,3.2
def srgb(c): return np.clip(np.array(c),0,1)**(1/2.2)
def bilder(n):
    a=np.asarray(Image.open(HIER+f'/../werkstatt312/raeume/out/{n}.png').convert('RGB')).astype(float)/255
    t=np.asarray(Image.open(HIER+f'/../werkstatt312/raeume/out/{n}-t.png')).astype(float); t=t[...,0] if t.ndim>2 else t
    return a,t/65535
def proj(P):  # Punkte (x,y,z Blender) -> uv, Tiefe
    X=P[:,0]/W; Z=P[:,1]/D; Y=P[:,2]/H; k=1/(1+np.clip(Z,0,1)); return .5+(X-.5)*k,.5+(Y-.5)*k,Z
def blick(P,a,t,eps=.016):
    u,v,z=proj(P); h,w=t.shape; i=np.clip((u*w).astype(int),0,w-1); j=np.clip(((1-v)*h).astype(int),0,h-1); ok=(np.abs(t[j,i]-z)<eps)&(z>=0); return ok,a[j,i]
def huell(P,raster):
    Q=np.unique(np.round(P/raster).astype(int),axis=0)*raster
    try: h=ConvexHull(Q)
    except Exception:
        lo,hi=P.min(0),P.max(0); return kasten(lo,hi)
    idx=h.vertices; mp={v:i for i,v in enumerate(idx)}; c=Q.mean(0); F=[]
    for s,e in zip(h.simplices,h.equations):
        A,B_,C=Q[s]; n=np.cross(B_-A,C-A); F.append([mp[s[0]],mp[s[1]],mp[s[2]]] if n@e[:3]>0 else [mp[s[0]],mp[s[2]],mp[s[1]]])
    return Q[idx],F
def kasten(lo,hi):
    x0,y0,z0=lo; x1,y1,z1=hi; V=np.array([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]); F=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]; return V,[t for f in F for t in ((f[0],f[1],f[2]),(f[0],f[2],f[3]))]
class UF:
    def __init__(s,n): s.p=list(range(n))
    def f(s,a):
        while s.p[a]!=a: s.p[a]=s.p[s.p[a]]; a=s.p[a]
        return a
    def u(s,a,b): a,b=s.f(a),s.f(b); s.p[a]=b
def nachbarn(lo,hi,e,ok=lambda a,b:True):
    """Paare ueberlappender Kaesten"""
    n=len(lo); o=np.argsort(lo[:,0]); x0=lo[o,0]-e; out=[]
    for a in range(n):
        i=o[a]; k=np.searchsorted(x0,hi[i,0]+1e-9); c=o[a+1:k]
        if len(c):
            m=np.all((lo[c]-e<=hi[i])&(hi[c]+e>=lo[i]),1)
            for j in c[m]:
                if ok(i,j): out.append((i,j))
    return out
def baue(name):
    T,ma,hu=TL.hole(name); a,t=bilder(name); nt=[]
    for V,F,m,x in T: nt.append((np.array(V,float),F,m))
    text=np.array([x=='schrift' for _,_,_,x in T]); T=nt; lo=np.array([v.min(0) for v,_,_ in T]); hi=np.array([v.max(0) for v,_,_ in T]); g=(hi-lo).max(1)
    hell=np.array([(m.leucht or 0)>0 for _,_,m in T])|text
    # Farbe je Teil
    fa=np.zeros((len(T),3)); da=np.zeros(len(T),bool); alb=np.array([srgb(m.farbe) for _,_,m in T])
    for i,(V,F,m) in enumerate(T):
        P=np.array([V[list(f)].mean(0) for f in F]); P=np.vstack([P,V*.9+P.mean(0)*.1]); ok,c=blick(P,a,t)
        if ok.sum()>=1: fa[i]=np.median(c[ok],0); da[i]=True
    k=np.median((fa[da].mean(1)+.01)/(alb[da].mean(1)+.01)) if da.any() else .6; k=min(.9,max(.18,k)); fa[~da]=np.clip(alb[~da]*k,0,1); fa[hell&~da]=np.clip(alb[hell&~da]*.9+.1,0,1)
    klein=(g<.36)&~hell; idx=np.where(klein)[0]; netze=[]  # (V,F,farbe,teile)
    uf=UF(len(idx)); 
    for i,j in nachbarn(lo[idx],hi[idx],.032): uf.u(i,j)
    gr=collections.defaultdict(list)
    for q,i in enumerate(idx): gr[uf.f(q)].append(i)
    roh=sum(len(f)-2 for _,F,_ in T for f in F)
    def direkt(i):
        V,F,m=T[i]
        if g[i]>.5 and len(F)<=40 and not hell[i]:
            # Grosse Flaechen bekommen ihre Ersatzfarbe stellenweise aus der sichtbaren Umgebung, grosse Vierecke werden dafuer geteilt
            NV=[];NF=[];NC=[]
            for f in F:
                P=V[list(f)]
                if len(f)==4:
                    l1=max(np.linalg.norm(P[1]-P[0]),np.linalg.norm(P[2]-P[3])); l2=max(np.linalg.norm(P[3]-P[0]),np.linalg.norm(P[2]-P[1])); nu=min(14,max(1,int(round(l1/.5)))); nv=min(6,max(1,int(round(l2/.5))))
                    e=lambda u,v:(P[0]*(1-u)+P[1]*u)*(1-v)+(P[3]*(1-u)+P[2]*u)*v
                    if l1*l2<.03: nu=nv=1
                    E=np.array([e(a_/nu,b_/nv) for b_ in range(nv+1) for a_ in range(nu+1)]); su,sv=max(4,nu*4),max(4,nv*4); pr=np.array([e((a_+.5)/su,(b_+.5)/sv) for b_ in range(sv) for a_ in range(su)])
                    FF=[t for b_ in range(nv) for a_ in range(nu) for q in [b_*(nu+1)+a_] for t in ((q,q+1,q+nu+2),(q,q+nu+2,q+nu+1))]
                else: E=P; pr=np.vstack([P*.8+P.mean(0)*.2,P.mean(0)[None]]); FF=[(0,k,k+1) for k in range(1,len(f)-1)]
                n=np.cross(P[1]-P[0],P[2]-P[0]); n=n/(np.linalg.norm(n)+1e-9); blickr=np.array([4,-6,1.6])-P.mean(0); blickr/=np.linalg.norm(blickr)
                ok,c=blick(pr,a,t,.012)
                if ok.sum()>=3 and abs(n@blickr)>.06:
                    d=((E[:,None]-pr[ok][None])**2).sum(2)+.01; w=1/d**1.5; C_=(w[...,None]*c[ok][None]).sum(1)/w.sum(1)[:,None]; grund=np.median(c[ok],0); C_=.8*C_+.2*grund
                else:
                    E=P; FF=[(0,k,k+1) for k in range(1,len(f)-1)]
                    C_=np.repeat((fa[i]*(.94 if n[2]>.5 else .72 if n[2]<-.5 else .82))[None],len(E),0)
                o=len(NV); NV.extend(E.tolist()); NC.extend(C_.tolist()); NF.extend([tuple(o+q for q in t) for t in FF])
            netze.append((np.array(NV),NF,np.array(NC),lo[i],hi[i],0)); return
        FF=[(f[0],f[k],f[k+1]) for f in F for k in range(1,len(f)-1)]
        netze.append((V,FF,fa[i]*(1 if hell[i] else .9),lo[i],hi[i],2 if text[i] else 0))
    for i in np.where(~klein)[0]: direkt(i)
    for L in gr.values():
        tri=sum(len(f)-2 for i in L for f in T[i][1])
        if tri<=72 and len(L)<=5: [direkt(i) for i in L]; continue
        # lange Reihen in Stuecke teilen, damit Farbe und Form folgen
        l0=lo[L].min(0); h0=hi[L].max(0); ax=0 if h0[0]-l0[0]>=h0[1]-l0[1] else 1; n=max(1,int(round((h0[ax]-l0[ax])/.30))); m=(lo[L]+hi[L])/2
        S=np.minimum(n-1,((m[:,ax]-l0[ax])/max(1e-6,h0[ax]-l0[ax])*n).astype(int))
        for s in range(n):
            LL=[L[q] for q in np.where(S==s)[0]]
            if not LL: continue
            P=np.vstack([T[i][0] for i in LL]); d=(P.max(0)-P.min(0)).max(); V,F=huell(P,max(.022,d*.09)); netze.append((V,F,np.median(fa[LL],0),P.min(0),P.max(0),1))
    # Moebel: was sich beruehrt, gehoert zusammen; Waende, Decke, Boden nicht
    lo2=np.array([n[3] for n in netze]); hi2=np.array([n[4] for n in netze]); uf=UF(len(netze))
    for i,j in nachbarn(lo2,hi2,.012): uf.u(i,j)
    gr=collections.defaultdict(list)
    for i in range(len(netze)): gr[uf.f(i)].append(i)
    saetze=[];V=[];F=[];C=[];Z=[];AR=[]
    def satz(L,fest):
        nr=len(saetze); l=lo2[L].min(0); h=hi2[L].max(0); saetze.append([*(l.round(3).tolist()),*(h.round(3).tolist()),int(fest)])
        for i in L:
            v,f,c,_,_,ar=netze[i]; AR.extend([ar]*len(v)); o=len(V); V.extend(v.tolist()); F.extend([(o+a,o+b,o+c_) for a,b,c_ in f]); C.extend(c.tolist() if getattr(c,'ndim',1)==2 else [c]*len(v)); Z.extend([nr]*len(v))
    for L in gr.values():
        l=lo2[L].min(0); h=hi2[L].max(0); e=h-l
        if max(e[0],e[1])<2.0 and l[2]<.3: satz(L,0); continue
        if l[2]>1.9: satz(L,1); continue            # Lampen, Schilder
        # grosses Moebel: Koerper bleibt, die Waren darauf einzeln
        body=[i for i in L if (hi2[i]-lo2[i]).max()>=.36]; ware=[i for i in L if (hi2[i]-lo2[i]).max()<.36]
        if body: satz(body,1)
        zelle=collections.defaultdict(list)
        for i in ware: c=(lo2[i]+hi2[i])/2; zelle[(int(c[0]/.9),int(c[1]/.9),int(c[2]/.7))].append(i)
        for LL in zelle.values(): satz(LL,0)
    # Huelle
    def ebene(P,m):
        P=np.array(P,float); gx=np.linspace(.03,.97,9); pts=np.array([(P[0]*(1-u)+P[1]*u)*(1-v)+(P[3]*(1-u)+P[2]*u)*v for u in gx for v in gx]); ok,c=blick(pts,a,t); return np.median(c[ok],0) if ok.sum()>3 else srgb(m.farbe)*k
    HF=[([(0,D,0),(W,D,0),(W,D,H),(0,D,H)],hu['wand']),([(0,0,0),(0,D,0),(0,D,H),(0,0,H)],hu['seite']),([(W,D,0),(W,0,0),(W,0,H),(W,D,H)],hu['seite']),([(0,0,0),(W,0,0),(W,D,0),(0,D,0)],hu['boden']),([(0,0,H),(0,D,H),(W,D,H),(W,0,H)],hu['decke'])]
    hc=[ebene(p,m).round(3).tolist() for p,m in HF]
    V=np.array(V); F=np.array(F); C=np.clip(np.array(C),0,1); Z=np.array(Z)
    return dict(name=name,AR=np.array(AR),V=V,F=F,C=C,Z=Z,saetze=saetze,huelle=hc,roh=roh)
if __name__=='__main__':
    namen=sys.argv[1:] or ['deli','pizza','jazz','markt','kaffee','diner','platten','buecher','blumen','friseur','mode','technik']
    kopf=[];puffer=[]
    for n in namen:
        R=baue(n); V=R['V']; q=np.zeros((len(V),12),np.uint8); p=np.stack([np.clip(V[:,0]/W,-.02,1.02),np.clip(V[:,2]/H,-.02,1.02),np.clip(V[:,1]/D,-.02,1.02)],1); p=np.round((p+.05)/1.1*65535).astype('<u2')
        q[:,:6]=p.view(np.uint8).reshape(-1,6); q[:,6:8]=R['Z'].astype('<u2').view(np.uint8).reshape(-1,2); q[:,8:11]=np.minimum(255,np.round(R['C']*63.75)*4); q[:,11]=R['AR']; ix=R['F'].astype('<u4')
        open(f'/tmp/r_{n}.v','wb').write(q.tobytes()); open(f'/tmp/r_{n}.i','wb').write(ix.tobytes())
        kopf.append(dict(n=n,v=len(V),i=int(ix.size),saetze=R['saetze'],huelle=R['huelle'])); print(f"{n:9s} Dreiecke {len(R['F']):6d} (roh {R['roh']}), Punkte {len(V)}, Saetze {len(R['saetze'])}, davon beweglich {sum(1 for s in R['saetze'] if not s[6])}",flush=True)
    json.dump(kopf,open('/tmp/r_kopf.json','w'))
