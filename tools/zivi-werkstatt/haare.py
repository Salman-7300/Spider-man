from kleider import *
import cv2
def maske(n,_c={}):
    """freie Hautmasken (Lippen, Ohren, Lider, Naegel) als Wert je Flaechenecke/UV"""
    if n not in _c:
        from PIL import Image
        _c[n]=np.asarray(Image.open(mh.M+f'textures/mpfb_{n}.jpg').convert('L')).astype(np.float32)/255
    return _c[n]
def maskenecken(n):
    b=mh.BASIS; m=maske(n); h,w=m.shape; q=b['f'][b['fg']==0].reshape(-1); t=b['vt'][b['ft'][b['fg']==0].reshape(-1)]; return np.unique(q[m[np.clip(((1-t[:,1])*h).astype(int),0,h-1),np.clip((t[:,0]*w).astype(int),0,w-1)]>.5])
LIPPEN=maskenecken('lips')
def marken(K):
    e=(K.v[mh.GR['joint-l-eye']].mean(0)+K.v[mh.GR['joint-r-eye']].mean(0))/2; g=mh.GR['body']; v=K.v[g]; k=v[(abs(v[:,1]-e[1])<.035)&(abs(v[:,0])<.13)&(abs(v[:,0])>.05)&(v[:,2]<e[2]-.04)]; ohr=k[np.argmax(k[:,0])]; kopf=v[(v[:,1]>e[1])]; top=kopf[:,1].max(); hint=v[(v[:,1]>e[1]-.01)&(v[:,1]<e[1]+.05)][:,2].min(); lp=K.v[LIPPEN]; mund=np.array([0,(lp[:,1].min()+lp[:,1].max())/2,lp[:,2].max()]); kinn=v[(abs(v[:,0])<.012)&(v[:,1]>mund[1]-.075)&(v[:,2]>e[2]-.06)][:,1].min(); stirn=v[(abs(v[:,1]-e[1]-.045)<.006)&(abs(v[:,0])<.012)][:,2].max()
    return dict(auge=e,ohr=ohr,top=top,hint=hint,mund=mund,kinn=kinn,stirn=stirn,mitte=np.array([0,e[1]+.035,(stirn+hint)/2]))
def haaransatz(K,m,stirn=.062,schlaefe=.35,geheim=0.,nacken=-.070,kotelett=-.02):
    """1 = Haar, 0 = Haut; je Punkt. geheim: Geheimratsecken/Glatze 0..1"""
    def f(p):
        e,o,c=m['auge'],m['ohr'],m['mitte']; x=np.abs(p[:,0]); y=p[:,1]-e[1]; z=p[:,2]; b=.075
        vorn=stirn+geheim*.055*np.exp(-((x-.042)/.018)**2)+geheim*.012-.010*(x/.05)**2*(1-geheim)      # Hoehe der Stirnlinie ueber den Augen
        zs=o[2]+.030        # Vorderkante vor dem Ohr
        f1=(y-vorn)+np.clip((zs+.012-z),0,.2)*2.2*(y>kotelett)      # Stirn oder weiter hinten
        seite=np.where(z<zs,np.minimum((zs-z)*1.0+.0,y-kotelett),-1); 
        hinterohr=np.where(z<o[2]-.012,np.minimum((o[2]-.012-z)*1.2,y-(nacken+.035*np.clip((z-m['hint'])/(o[2]-m['hint']),0,1))),-1)
        q=np.maximum(np.maximum(np.where(z>zs-.004,y-vorn,-1),np.minimum(seite,.02)),hinterohr); q=np.where((z>zs-.004)&(z<zs+.05),np.maximum(q,np.minimum((y-vorn),(z-zs)*0+9)),q); q=np.where(y>stirn+.03+geheim*.06,np.maximum(q,.02),q); return sm(-.004,.010,q)
    return f
def kappe(K,m,f,off,frei=.02):
    """anliegende Haarschicht auf der Kopfhaut"""
    V=K.v; T=K.T; k=f(V)*(V[:,1]>m['auge'][1]-.12)*(np.abs(V[:,0])<.12); ohr=np.linalg.norm((V*[0,1,1]+np.abs(V)*[1,0,0]-m['ohr'])*[1.0,.60,.72],axis=1)<.0255; k=np.where(ohr,0,k); g=(k[T]>frei).any(1); u,i=np.unique(T[g],return_inverse=True); W=V[u].astype(float); N=K.N[u]; kk=k[u]; o=off(W) if callable(off) else off; return W+N*(np.asarray(o)*(.25+.75*kk)+.0008)[:,None],i.reshape(-1,3),kk
def strahnen(K,m,D,wurzel,richt,laenge,seg=5,breite=.016,schwer=6.,abstand=.004,steif=1.,welle=0.,wfreq=60.,rng=None,streu=.25,verj=.45,anlieg=1.,kante=0.,haft=0.,haft_bis=None,gesicht=None):
    """D: Feld aus Kopf (+Kleidung). wurzel (n,3), richt (n,3), laenge (n,), abstand (n,)"""
    n=len(wurzel); sub=6; P=[wurzel.copy()]; p=wurzel.copy(); d=nrm(richt+rng.normal(size=(n,3))*streu*.5); ds=(laenge/(seg*sub)); g=np.zeros((n,3),np.float32); q=np.zeros(n,np.float32); ph=rng.uniform(0,6.28,n); quer0=nrm(np.cross(d,p-m['mitte']))
    ab=np.broadcast_to(abstand,n)
    for s in range(seg*sub):
        t=(s+1)/(seg*sub); d=nrm(d+np.array([0,-1,0])*(schwer*ds)[:,None]/steif); 
        if welle: d2=nrm(d+quer0*(welle*np.sin(ph+t*laenge*wfreq))[:,None])
        else: d2=d
        p=p+d2*ds[:,None]; a=f32(p); L.probe(P_(D),P_(K.o),Fl(K.h),P_(i32(K.n)),P_(a),n,P_(q),P_(g)); gn=nrm(g); fehl=ab*min(1,t*2.4+.12)-q; i=fehl>0; p[i]+=gn[i]*fehl[i][:,None]; dn=(d*gn).sum(1); j=i&(dn<0); d[j]=nrm(d[j]-gn[j]*dn[j][:,None]*anlieg); 
        if haft:
            L.probe(P_(D),P_(K.o),Fl(K.h),P_(i32(K.n)),P_(f32(p)),n,P_(q),P_(g)); gn=nrm(g); w=haft*sm(haft_bis-.035,haft_bis+.02,p[:,1]) if haft_bis is not None else haft; w=np.broadcast_to(w,(n,)); u=np.maximum(q-ab*min(1,t*2.4+.12),0)*w; p=p-gn*u[:,None]; dn=(d*gn).sum(1); d=nrm(d-gn*(np.maximum(dn,0)*w)[:,None])
        if gesicht is not None:      # Gesicht frei halten: seitlich vorbei
            zs,yo,bx=gesicht; j=(p[:,2]>zs)&(p[:,1]<yo); sx=np.where(np.abs(d[:,0])>.05,np.sign(d[:,0]),np.sign(p[:,0]+1e-6)); r=(bx-(p[:,2]-zs)*.12)*sm(yo+.012,yo-.045,p[:,1]); p[:,0]=np.where(j&(np.abs(p[:,0])<r),np.sign(p[:,0]+1e-6*sx)*(np.abs(p[:,0])*.62+r*.38),p[:,0])
        if (s+1)%sub==0: P.append(p.copy())
    P=np.stack(P,1)  # n,seg+1,3
    if seg>3:
        for _ in range(2):
            P[:,1:-1]=.25*P[:,:-2]+.5*P[:,1:-1]+.25*P[:,2:]; a=f32(P[:,1:-1].reshape(-1,3)); q3=np.zeros(len(a),np.float32); g3=np.zeros((len(a),3),np.float32); L.probe(P_(D),P_(K.o),Fl(K.h),P_(i32(K.n)),P_(a),len(a),P_(q3),P_(g3)); w=np.maximum(np.repeat(ab,seg-1)*.8-q3,0); P[:,1:-1]+=(nrm(g3)*w[:,None]).reshape(n,seg-1,3)
    tg=nrm(np.gradient(P,axis=1)); a=f32(P.reshape(-1,3)); g2=np.zeros((len(a),3),np.float32); q2=np.zeros(len(a),np.float32); L.probe(P_(D),P_(K.o),Fl(K.h),P_(i32(K.n)),P_(a),len(a),P_(q2),P_(g2)); r=P-m['mitte']; fern=sm(.03,.07,q2.reshape(n,-1))[...,None]; aus=nrm(nrm(g2.reshape(P.shape))*(1-fern)+nrm(r*[1,.3,1])*fern)
    qr=nrm(np.cross(tg,aus)); 
    if kante: # Baender leicht verdrehen
        w=rng.uniform(-kante,kante,(n,1,1)); qr=nrm(qr*np.cos(w)+aus*np.sin(w))
    t=np.linspace(0,1,seg+1)[None,:,None]; b=np.broadcast_to(breite,n)[:,None,None]*(1-verj*t**1.6)*np.minimum(1,.55+t*3); A=P-qr*b/2; B=P+qr*b/2; V=np.stack([A,B],2).reshape(-1,3); i=np.arange(n*(seg+1)*2).reshape(n,seg+1,2); Fq=np.stack([i[:,:-1,0],i[:,:-1,1],i[:,1:,1],i[:,1:,0]],-1).reshape(-1,4); F=np.concatenate([Fq[:,[0,1,2]],Fq[:,[0,2,3]]]); Nn=np.repeat(aus.reshape(-1,3),2,0); u=np.zeros((n,seg+1,2,2)); u[:,:,1,0]=1; u[...,1]=t; return V,F,Nn,u.reshape(-1,2),np.repeat(np.arange(n),(seg+1)*2)
def wurzeln(K,m,f,n,rng,gew=None,oben=.11,ohrfrei=True):
    V=K.v.astype(float); T=K.T; c=V[T].mean(1); k=f(c)*(c[:,1]>m['auge'][1]-oben)*(np.abs(c[:,0])<.115); k*=1 if not ohrfrei else np.linalg.norm((c-m['ohr']*np.where(c[:,:1]>0,1,[[-1,1,1]]))*[1,.62,.8],axis=1)>.030; fl=np.linalg.norm(np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),axis=1); w=fl*k; w=w*gew(c) if gew is not None else w; w/=w.sum()
    # gleichmaessig: viele ziehen, zu nahe verwerfen
    i=rng.choice(len(T),n*12,p=w); a=rng.dirichlet([1,1,1],len(i)); P=(V[T[i]]*a[...,None]).sum(1); N=nrm((K.N[T[i]]*a[...,None]).sum(1)); from scipy.spatial import cKDTree
    r=.030
    while True:
        sel=[]; frei=np.ones(len(P),bool); t=cKDTree(P)
        for j in range(len(P)):
            if frei[j]: sel.append(j); frei[t.query_ball_point(P[j],r)]=False
        if len(sel)>=n or r<.002: break
        r*=.86
    sel=np.array(sel[:n]) if len(sel)>n*1.3 else np.array(sel); return P[sel],N[sel]
class Haar:
    """sammelt Kappe und Baender. uv in Atlas-Spalten: 0 dicht, 1 mittel, 2 duenn, 3 lockig, Zeile unten: Kappe"""
    def __init__(s): s.V=[];s.F=[];s.N=[];s.U=[];s.n=0
    def dazu(s,V,F,N,U): s.V.append(V);s.F.append(F+s.n);s.N.append(N);s.U.append(U);s.n+=len(V)
    def baender(s,r,spalten,rng):
        V,F,N,U,i=r; z=rng.choice(spalten,i.max()+1); sp=rng.random(i.max()+1)<.5; u=np.where(sp[i],1-U[:,0],U[:,0]); s.dazu(V,F,N,np.stack([(z[i]+.03+.94*u)/4,.0+.745*U[:,1]],1))
    def decke(s,V,F,k,N,m,dicht=5.):
        r=V-m['mitte']; th=np.arctan2(r[:,0],r[:,2]); el=np.arctan2(r[:,1],np.hypot(r[:,0],r[:,2])); s.dazu(V,F,N,np.stack([.5+r[:,0]*1.9*0+th/np.pi*.49,.765+.225*np.clip(1-k,0,1)],1))
    def ende(s): return np.concatenate(s.V),np.concatenate(s.F),np.concatenate(s.N),np.concatenate(s.U)
def frisur(K,name,E=None,seed=5):
    m=marken(K); rng=np.random.default_rng(seed); D=K.D if E is None else np.minimum(K.D,E); H=Haar(); e=m['auge']; c=m['mitte']; scheitel=np.array([0,m['top'],m['hint']+.055]); 
    def lage(p): r=p-c; return r[:,0],p[:,1]-e[1],r[:,2]
    tang=lambda d,n: nrm(d-n*(d*n).sum(1)[:,None])
    def decke(f,off): 
        V,F,k=kappe(K,m,f,off); H.decke(V,F,k,ecknormal(V,F),m); 
    ohry=m['ohr'][1]
    if name=='lena':      # schulterlang, Seitenscheitel
        f=haaransatz(K,m,stirn=.060); decke(f,.0035); sx=.026; ge=(m['ohr'][2]+.018,e[1]+.082,.088)
        for lagen,n,ab,br,ln in((0,80,.006,.028,.27),(1,95,.011,.026,.285),(2,55,.016,.020,.28)):
            P,N=wurzeln(K,m,f,n,rng); x,y,z=lage(P); s=np.where(P[:,0]>sx,1.,-1.); oben=sm(.05,.11,y); vorn=sm(.0,.05,z); d=np.stack([s*(.95*oben+.25),-.25-.5*(1-oben),-.30-.35*vorn-.25*(z<0)],1); d=nrm(tang(d,N)+N*.12*oben[:,None]); l=np.maximum(P[:,1]-(K.G['Neck'][1]-.02),.06)*1.10+.045*oben+.025*rng.random(len(P)); H.baender(strahnen(K,m,D,P-N*.001,d,l,seg=7,breite=br,abstand=ab+rng.random(len(P))*.004,schwer=11,welle=.20,wfreq=46,rng=rng,streu=.08,kante=.2,haft=.8,haft_bis=ohry,gesicht=ge,verj=.35),[0,0,1] if lagen<2 else [1,2],rng)
    if name=='yuna':      # Bob mit Pony
        f=haaransatz(K,m,stirn=.058); decke(f,.0035); ge=(m['ohr'][2]+.030,e[1]+.040,.074)
        for lagen,n,ab,br in((0,80,.006,.030),(1,90,.011,.027),(2,40,.015,.020)):
            P,N=wurzeln(K,m,f,n,rng); x,y,z=lage(P); s=np.sign(P[:,0]+1e-6); oben=sm(.05,.11,y); pony=(z>.022)&(np.abs(x)<.050); d=np.stack([s*(.9*oben+.12),-.2-.6*(1-oben),-.10-.35*(z<-.03)],1); d=np.where(pony[:,None],np.stack([x*4.,np.full(len(P),-.1),np.full(len(P),1.)],1),d); d=nrm(tang(d,N)+N*.10*oben[:,None]); ziel=np.where(pony,e[1]+.020,m['kinn']+.006+.014*(z<0)); l=np.maximum(P[:,1]-ziel,.03)*np.where(pony,1.16,1.10)+.018*oben+np.where(~pony,np.abs(.075-np.abs(x))*.40*oben,0)
            for q,g_ in((pony,None),(~pony,ge)): H.baender(strahnen(K,m,D,(P-N*.001)[q],d[q],l[q],seg=5 if g_ else 4,breite=br*(1 if g_ else .85),abstand=(ab+rng.random(len(P))*.003)[q],schwer=14,rng=rng,streu=.04,verj=.10,kante=.12,haft=.9,haft_bis=ohry if g_ else e[1]+.05,gesicht=g_),[0,0,1] if lagen<2 else [1,2],rng)
    if name=='viktor':    # kurz, seitlich gescheitelt, oben laenger nach hinten gekaemmt
        f=haaransatz(K,m,stirn=.064,geheim=.35); decke(f,.0035); sx=-.030
        for lagen,n,ab,br in((0,100,.004,.022),(1,130,.008,.020),(2,60,.012,.016)):
            P,N=wurzeln(K,m,f,n,rng); x,y,z=lage(P); oben=sm(.045,.085,y); s=np.where(P[:,0]>sx,1.,-1.); d=np.stack([s*.55*oben,-.02*oben-.75*(1-oben),-.85*np.ones(len(P))],1); d=nrm(tang(d,N)+N*(.30*oben*sm(-.02,.05,z)+.05)[:,None]); l=.020+.040*oben+.012*rng.random(len(P)); H.baender(strahnen(K,m,D,P-N*.001,d,l,seg=3,breite=br,abstand=(.0025+ab*(.25+oben)),schwer=3,rng=rng,streu=.10,verj=.5,kante=.2,haft=.6),[1,2] if lagen else [0,1],rng)
    if name=='otto':      # licht: Kranz, oben kaum
        f=haaransatz(K,m,stirn=.066,geheim=1.); fo=lambda p: f(p)*(1-sm(.040,.056,p[:,1]-e[1])*sm(-.062,-.040,p[:,2]-c[2])); decke(fo,.003)
        for lagen,n,ab,br in((0,90,.004,.018),(1,90,.007,.016)):
            P,N=wurzeln(K,m,fo,n,rng); x,y,z=lage(P); d=np.stack([0*x,-.7*np.ones(len(P)),-.8*np.ones(len(P))],1); d=nrm(tang(d,N)+N*.06); l=.018+.012*rng.random(len(P)); H.baender(strahnen(K,m,D,P-N*.001,d,l,seg=3,breite=br,abstand=.002+ab*.5,schwer=4,rng=rng,streu=.12,kante=.2,haft=.7),[1,2],rng)
    if name=='bruno':     # kurzer Schnitt, nach vorn
        f=haaransatz(K,m,stirn=.056,geheim=.12); decke(f,.0035)
        for lagen,n,ab,br in((0,110,.004,.018),(1,130,.008,.015)):
            P,N=wurzeln(K,m,f,n,rng); x,y,z=lage(P); oben=sm(.05,.09,y); a=P-scheitel; d=tang(a*[1,.6,1],N); d=nrm(d+N*(.45*oben+.08)[:,None]); l=.010+.018*oben+.008*rng.random(len(P)); H.baender(strahnen(K,m,D,P-N*.001,d,l,seg=2,breite=br,abstand=.003+ab*oben*.6,schwer=1,rng=rng,streu=.22,kante=.35,haft=.35),[1,2],rng)
    if name=='mika':   # kurze Locken, Seiten kuerzer
        f=haaransatz(K,m,stirn=.052,nacken=-.055); r0=lambda p:.004+.017*sm(.02,.085,p[:,1]-e[1]); decke(f,lambda p:r0(p)*.72)
        for lagen in(0,1):
            P,N=wurzeln(K,m,f,170,rng); h=r0(P); Q=P+N*(h*(.45 if lagen==0 else .60))[:,None]; d=nrm(tang(rng.normal(size=P.shape),N)*.85+N*.55); l=.018*(.65+.6*rng.random(len(P)))*(.5+.5*np.clip(h/.021,0,1)); H.baender(strahnen(K,m,D,Q,d,l,seg=2,breite=.015,abstand=h*.6,schwer=0,rng=rng,streu=.5,verj=.1,kante=.9),[3],rng)
    if name=='amara':  # volle Locken als viele schmale Ringel
        f=haaransatz(K,m,stirn=.057,nacken=-.066); r0=lambda p:.016+.026*sm(-.05,.07,p[:,1]-e[1])+.010*sm(.02,-.06,p[:,2]-c[2]); decke(f,lambda p:r0(p)*.80)
        for lagen,n in((0,260),(1,320)):
            P,N=wurzeln(K,m,f,n,rng); h=r0(P); Q=P+N*(h*(.55 if lagen==0 else .75))[:,None]; d=nrm(tang(rng.normal(size=P.shape),N)*.45+N*.75+np.array([0,-.35,0])); l=.052*(.7+.5*rng.random(len(P))); H.baender(strahnen(K,m,D,Q,d,l,seg=3,breite=.0128,abstand=h*.85,schwer=16,rng=rng,streu=.35,verj=.25,welle=.55,wfreq=150,kante=.6),[3],rng)
    if name=='rosa':   # kurze, wellige Frisur mit Fuelle
        f=haaransatz(K,m,stirn=.060,nacken=-.062); r0=lambda p:.006+.014*sm(-.02,.08,p[:,1]-e[1]); decke(f,lambda p:r0(p)*.8); ge=(m['ohr'][2]+.030,e[1]+.050,.076); sx=-.022
        for lagen,n,ab,br in((0,90,.55,.024),(1,130,.9,.021),(2,90,1.3,.017)):
            P,N=wurzeln(K,m,f,n,rng); x,y,z=lage(P); oben=sm(.04,.10,y); s=np.where(P[:,0]>sx,1.,-1.); h=r0(P); d=np.stack([s*(.8*oben+.1),-.15-.6*(1-oben),-.25+.35*sm(.0,.05,z)*oben-.3*(z<0)],1); d=nrm(tang(d,N)+N*(.22*oben+.05)[:,None]); l=.036+.048*oben+.014*rng.random(len(P)); H.baender(strahnen(K,m,D,P+N*(h*.3)[:,None],d,l,seg=4,breite=br,abstand=h*ab,schwer=7,rng=rng,streu=.14,verj=.35,welle=.55,wfreq=95,kante=.3,haft=.45,gesicht=ge),[0,1] if lagen<2 else [1,2],rng)
    if name=='bruno':     # Vollbart
        mu=m['mund']; fb=lambda p: bartfeld(K,m,p); pass
        P,N=wurzeln(K,m,lambda p: fb(p)*(1-(np.abs(p[:,0])<.034)*(p[:,1]>mu[1]-.013)),320,rng,oben=.13,ohrfrei=False); d=nrm(tang(np.stack([P[:,0]*3,-np.ones(len(P)),.2*np.ones(len(P))],1),N)+N*.35); l=.012+.014*sm(mu[1],m['kinn'],P[:,1])+.004*rng.random(len(P)); H.baender(strahnen(K,m,D,P-N*.001,d,l,seg=2,breite=.0075,abstand=.0036,schwer=6,rng=rng,streu=.25,kante=.4,haft=.5),[1,2],rng)
    return H.ende(),m
def bartfeld(K,m,p):
    e,mu,o=m['auge'],m['mund'],m['ohr']; x=np.abs(p[:,0]); y=p[:,1]; z=p[:,2]; wange=mu[1]+.004+.048*sm(.026,.074,x); kinn=m['kinn']
    v=sm(-.004,.005,wange-y)*sm(-.006,.008,y-(kinn-.004+.012*sm(.02,.07,x)))*sm(-.004,.010,z-(o[2]+.014)); lip=np.sqrt((x/.030)**2+((y-mu[1])/.0120)**2); lippe=sm(1.0,1.25,lip); schnauz=sm(.0,.005,mu[1]+.022-y)*sm(-.004,.003,y-mu[1])*sm(.036,.028,x)*(z>e[2]-.03); return np.maximum(v,schnauz)*lippe
def atlas(B=1024,seed=2):
    """Straehnenbild: 4 Spalten (dicht, mittel, duenn, Locken), unten Haaransatz-Decke. Grau + Deckkraft"""
    rng=np.random.default_rng(seed); G=np.zeros((B,B),np.float32); A=np.zeros((B,B),np.float32); s=B//4; h=int(B*.745)
    def strich(pts,w,hell,deck=1.): 
        p=np.int32(np.round(pts*16)); a=np.zeros((B,B),np.uint8) if False else None
        cv2.polylines(G,[p],False,float(hell),w,cv2.LINE_AA,4); cv2.polylines(A,[p],False,float(deck),w,cv2.LINE_AA,4)
    for sp,(n,aus) in enumerate(((190,.06),(120,.12),(60,.20))):
        o=np.linspace(0,1,24)
        for i in range(n):
            x0=rng.beta(1.2,1.2) if sp<2 else rng.random(); x0=.06+.88*x0; bis=rng.uniform(.80,1.0) if sp==0 else rng.uniform(.62,1.0); y=o*h*bis; x=x0+(.5-x0)*o**1.8*(.18+.22*sp)+aus*.18*np.sin(o*rng.uniform(2,6)+rng.uniform(0,6))*o; strich(np.stack([sp*s+np.clip(x,.03,.97)*s,y],1),int(rng.choice([2,3,3,4])) if sp<2 else int(rng.choice([2,3])),rng.uniform(.52,1.0))
    o=np.linspace(0,1,60)
    for i in range(110):      # Locken
        x0=rng.uniform(.16,.84); r=rng.uniform(.05,.13); fr=rng.uniform(2.2,4.6); ph=rng.uniform(0,6.28); a,b=sorted(rng.uniform(0,1,2)); b=max(b,a+.35); t=a+(b-a)*o; x=x0+r*np.sin(ph+o*fr*6.28); y=(t+.030*np.cos(ph+o*fr*6.28))*h; strich(np.stack([3*s+np.clip(x,.03,.97)*s,np.clip(y,3,h-5)],1),int(rng.choice([3,4,5])),rng.uniform(.32,1.))
    # Decke: deckend, zum Ansatz hin einzelne Haare
    y0=int(B*.765); y1=int(B*.990); H=y1-y0; G[y0-6:]=.58; A[y0-6:y0+int(H*.50)]=1
    for i in range(2600):
        x=rng.uniform(0,B); l=rng.uniform(.35,1.02)*H; a=rng.uniform(-.25,.25); y=y0-4+rng.uniform(0,.35)*H*0; t=np.linspace(0,1,6); strich(np.stack([x+a*l*t+3*np.sin(t*4+i),y+l*t],1),int(rng.choice([1,2,2])),rng.uniform(.50,.88))
    G=np.clip(G,0,1); A=np.clip(A,0,1); wo=A>.02; 
    # Farbe unter durchsichtige Stellen ziehen
    g=np.where(wo,G,0).astype(np.float32); w=wo.astype(np.float32)
    for k in(3,7,15,31,63): gb=cv2.blur(g,(k,k)); wb=cv2.blur(w,(k,k)); f=(w<.01)&(wb>1e-4); g[f]=(gb/np.maximum(wb,1e-6))[f]; w[f]=1
    return g,A
