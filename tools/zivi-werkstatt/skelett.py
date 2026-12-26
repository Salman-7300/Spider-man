"""Neue Koerper an das Mixamo-Skelett der vorhandenen Bewegungen binden.
Das Netz bleibt in seiner natuerlichen Haltung mit haengenden Armen; die
Bindematrizen tragen den Unterschied zur T-Haltung der Bewegungen."""
import numpy as np, json, struct, re
A='/home/claude/work/proto/assets/'
def glb(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]),b[28+n:]
def quat(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def nach_quat(R):
    t=np.trace(R)
    if t>0: s=np.sqrt(t+1)*2; q=[(R[2,1]-R[1,2])/s,(R[0,2]-R[2,0])/s,(R[1,0]-R[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(R))); j,k=(i+1)%3,(i+2)%3; s=np.sqrt(1+R[i,i]-R[j,j]-R[k,k])*2; q=[0,0,0,0]; q[i]=s/4; q[j]=(R[j,i]+R[i,j])/s; q[k]=(R[k,i]+R[i,k])/s; q[3]=(R[k,j]-R[j,k])/s
    q=np.array(q); return q/np.linalg.norm(q)
kurz=lambda n: re.sub(r'_\d+$','',re.sub(r'^mixamorig\d*:?','',n))
J0,_=glb(A+'civilian.glb'); NAME=[kurz(q.get('name','')) for q in J0['nodes']]; PAR={NAME[c]:NAME[i] for i,q in enumerate(J0['nodes']) for c in q.get('children',[])}
ROT={n:quat(q.get('rotation',[0,0,0,1])) for n,q in zip(NAME,J0['nodes'])}; TR={n:np.array(q.get('translation',[0,0,0]),float) for n,q in zip(NAME,J0['nodes'])}
# Reihenfolge Eltern zuerst
KN=[]
def _lauf(n):
    if n in ROT and 'mixamorig' in J0['nodes'][NAME.index(n)].get('name',''): KN.append(n)
    for c in [k for k in NAME if PAR.get(k)==n]: _lauf(c)
_lauf('RootNode'); KN=[k for k in KN if not k.endswith('Eye')]
WR={}; WP={}
for k in KN:
    p=PAR.get(k); R0=WR[p] if p in WR else np.eye(3); WR[k]=R0@ROT[k]; WP[k]=(WP[p] if p in WP else np.zeros(3))+R0@TR[k]
def bogen(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def rahmen(vor,quer):
    vor=vor/np.linalg.norm(vor); quer=quer-vor*(quer@vor); quer/=np.linalg.norm(quer); return np.stack([vor,quer,np.cross(vor,quer)],1)
def binde(G):
    """G: Gelenkorte des neuen Koerpers (haengende Arme, Meter). -> AL (Drehung eigen->Ruhe), lokale Versaetze, Bindematrizen"""
    Z=dict(G); 
    for s in ('Left','Right'):
        for f in ('Thumb','Index','Middle','Ring','Pinky'):
            if f'{s}Hand{f}4' not in Z: Z[f'{s}Hand{f}4']=G[f'{s}Hand{f}3>']
        Z[s+'Toe_End']=G[s+'ToeBase>']
    Z['HeadTop_End']=G['Head>']
    AL={k:np.eye(3) for k in KN}
    def kette(L,R=np.eye(3)):
        for a,b in zip(L,L[1:]): R=bogen(R@(Z[b]-Z[a]),WP[b]-WP[a])@R; AL[a]=R
        return R
    for s in ('Left','Right'):
        kette([s+k for k in ('Shoulder','Arm','ForeArm','Hand')]); kette([s+k for k in ('UpLeg','Leg','Foot')]); 
        # Fuss: nur um die Hochachse/Querachse wie im Vorbild, die Sohle bleibt eben
        AL[s+'Foot']=np.eye(3); AL[s+'ToeBase']=np.eye(3)
        f=lambda P: rahmen(P[s+'HandMiddle1']-P[s+'Hand'],P[s+'HandPinky1']-P[s+'HandIndex1']); AL[s+'Hand']=f(WP)@f(Z).T
        for q in ('Thumb','Index','Middle','Ring','Pinky'):
            R=kette([f'{s}Hand{q}{i}' for i in (1,2,3,4)],AL[s+'Hand']); AL[f'{s}Hand{q}4']=R
        # Verdrehung von Ober- und Unterarm anteilig aus der Hand
        def achse(v,w): v=v/np.linalg.norm(v); K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+np.sin(w)*K+(1-np.cos(w))*K@K
        d=(WP[s+'Hand']-WP[s+'ForeArm']); d/=np.linalg.norm(d); D=AL[s+'Hand']@AL[s+'ForeArm'].T; x=np.cross(d,[0,0,1.]); x/=np.linalg.norm(x); y=D@x; y-=d*(y@d); y/=np.linalg.norm(y); w=np.arctan2(np.cross(x,y)@d,x@y)
        AL[s+'_drall']=np.degrees(w); AL[s+'Arm']=achse(d,w*.45)@AL[s+'Arm']; AL[s+'ForeArm']=achse(d,w*.72)@AL[s+'ForeArm']
    lok={}; inv={}
    for k in KN:
        p=PAR[k]; 
        lok[k]=(WR[p].T@AL[p]@(Z[k]-Z[p])) if p in Z else Z[k].copy()      # Versatz im Ruhesystem des Elternknochens
        M=np.eye(4); M[:3,:3]=AL[k].T@WR[k]; M[:3,3]=Z[k]; inv[k]=np.linalg.inv(M)
    return dict(AL=AL,lok=lok,inv=inv,Z=Z)
def pose(b,rot=None):
    """Weltmatrizen aus lokalen Drehungen (rot: Name -> 3x3), sonst Ruhehaltung"""
    W={}
    for k in KN:
        p=PAR[k]; M=np.eye(4); M[:3,:3]=(rot or {}).get(k,ROT[k]); M[:3,3]=b['lok'][k]; W[k]=(W[p] if p in W else np.eye(4))@M
    return W
def haeute(b,v,GW,W):
    """v (n,3), GW (n,len(KN))"""
    M=np.stack([W[k]@b['inv'][k] for k in KN]); h=np.concatenate([v,np.ones((len(v),1))],1); return np.einsum('nk,kij,nj->ni',GW,M,h)[:,:3]
def clip(f,anteil):
    j,bn=glb(A+f+'.glb'); a=j['animations'][0]; R={}
    def les(i):
        c=j['accessors'][i]; bv=j['bufferViews'][c['bufferView']]; n={'SCALAR':1,'VEC3':3,'VEC4':4}[c['type']]; return np.frombuffer(bn,np.float32,c['count']*n,bv.get('byteOffset',0)+c.get('byteOffset',0)).reshape(-1,n)
    ende=max(les(s['input'])[-1,0] for s in a['samplers']); t=ende*anteil
    for ch in a['channels']:
        if ch['target']['path']!='rotation': continue
        s=a['samplers'][ch['sampler']]; T=les(s['input'])[:,0]; Q=les(s['output']); i=int(np.clip(np.searchsorted(T,t),0,len(T)-1)); R[kurz(j['nodes'][ch['target']['node']]['name'])]=quat(Q[i]/np.linalg.norm(Q[i]))
    return R
