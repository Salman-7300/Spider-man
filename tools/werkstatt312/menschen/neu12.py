"""3.12: Person aus freiem Koerper, freien Kleidern/Haaren (MakeHuman, CC0) und eigener Bemalung."""
from stoffe import *
import proxy,leute12,cv2
from leute12 import Q as LEUTE
from scipy.ndimage import gaussian_filter
import figur
for _m in (figur,): _m.packe.__defaults__=(420,5)
ZIEL12='/home/claude/work/zivi/fertig12/'; os.makedirs(ZIEL12,exist_ok=True)
BC='/home/claude/work/mhassets/d/package/public/data/proxies/'
lum=lambda c: c@np.array([.3,.59,.11])
# ---------------------------------------------------------------- Bilder der Stuecke: Stoff grau, Farbiges bleibt
def lies(p,g=1024): i=cv2.imread(p,-1); i=i[...,:3][...,::-1] if i.ndim==3 else np.dstack([i]*3); return cv2.resize(i,(g,g),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
def fuelle(i,R):
    """Aufdruck in den Rechtecken R (512er Mass) durch Stoff ersetzen"""
    for x0,y0,x1,y1 in R:
        s=i[y0*2:y1*2,x0*2:x1*2]; ref=np.median(np.concatenate([s[:3].reshape(-1,3),s[-3:].reshape(-1,3),s[:,:3].reshape(-1,3),s[:,-3:].reshape(-1,3)]),0); m=(np.abs(s-ref).max(-1)>.10).astype(np.uint8); m=cv2.dilate(m,np.ones((7,7),np.uint8)); f=cv2.inpaint(np.uint8(np.clip(s,0,1)*255),m*255,5,cv2.INPAINT_TELEA).astype(np.float32)/255; rng=np.random.default_rng(3); n=cv2.GaussianBlur(rng.normal(size=m.shape).astype(np.float32),(0,0),1.)*.035; i[y0*2:y1*2,x0*2:x1*2]=np.where(m[...,None]>0,f+n[...,None],s)
    return i
def borte(i):
    """bunte Streifen an Naht und Saum in die Stofffarbe holen"""
    m=(i[...,0]>i[...,2]+.05); m=cv2.dilate(m.astype(np.uint8),np.ones((5,5),np.uint8))>0; r=np.array([.155,.34,.60]); n=cv2.GaussianBlur(np.random.default_rng(5).normal(size=m.shape).astype(np.float32),(0,0),1.2)*.05; return np.where(m[...,None],r+n[...,None],i).astype(np.float32)
def grau(i,ref,ziel=.72,kraft=1.,oben=.97):
    l=lum(i); q=ziel*(l/ref)**kraft; return np.repeat(np.clip(q,.05,oben)[...,None],3,-1)
def insel_uv(q):
    """zusammenhaengende Karten im Bild"""
    k=np.round(q['U'].reshape(-1,2)*4096).astype(int); _,i=np.unique(np.c_[q['T'].reshape(-1),k],axis=0,return_inverse=True); i=i.reshape(-1,3); import scipy.sparse as sp,scipy.sparse.csgraph as cg; n=i.max()+1; _,l=cg.connected_components(sp.coo_matrix((np.ones(len(i)*3),(i.ravel(),np.roll(i,1,1).ravel())),(n,n)),False); return l[i[:,0]]
def stueck(name):
    """-> Datei, Auswahl(q,V,l)->Maske, Farbe(Bild)->Bild, Ziel-Dreiecke, Saum"""
    u=lambda q: q['U'].mean(1); karte=lambda q,f: (lambda l: np.isin(l,[c for c in np.unique(l) if f(*u(q)[l==c].mean(0))]))(insel_uv(q)); netz=lambda q,f: (lambda l,V: np.isin(l,[c for c in np.unique(l) if f(V[q['T'][l==c]])]))(proxy.inseln(q['T'],len(q['ref'])),q['V'])
    obenteil=lambda q: netz(q,lambda p: p[...,1].min()>.35*q['h'] and p[...,1].max()>.78*q['h']); hosenteil=lambda q: netz(q,lambda p: p[...,1].max()<.66*q['h'])
    blau=lambda R,glatt=False: (lambda i: grau(borte(fuelle(i,R)) if glatt else fuelle(i,R),.33,.70,.75)); denim=lambda i: grau(i,.42,.62,.85)
    return dict(
     lang=('male_casualsuit02',obenteil,blau([(253,50,320,120)]),2000),tee=('female_casualsuit01',obenteil,blau([(360,70,450,160)]),1500),sport=('female_casualsuit01',obenteil,blau([(360,70,450,160)],True),1500),teeg=('female_casualsuit01',obenteil,blau([(360,70,450,160)],True),1100),
     tee06=('male_casualsuit06',obenteil,lambda i: grau(fuelle(i,[(98,54,182,90),(222,54,328,112),(370,74,392,96)]),.83,.80),1700),tee06b=('male_casualsuit06',obenteil,lambda i: grau(fuelle(i,[(98,54,182,90),(222,54,328,112),(370,74,392,96)]),.83,.80),1700),
     hemd=('male_casualsuit01',lambda q: karte(q,lambda a,b: not(.36<a<.72) and not(a<.31 and b<.31) and not(a>.72 and b<.19)),lambda i: grau(i,.32,.70,.9),2300),jeansh=('male_casualsuit01',lambda q: karte(q,lambda a,b: .36<a<.72),lambda i: grau(i,.36,.62,.85),1900),
     jacke=('male_casualsuit05',lambda q: netz(q,lambda p: p[...,1].max()>.78*q['h'] and not(np.abs(p[...,0]).max()<.22 and p[...,1].min()<.62*q['h'])),lambda i: grau(i,.375,.70,1.2),2500),jackei=('male_casualsuit05',lambda q: netz(q,lambda p: np.abs(p[...,0]).max()<.22 and p[...,1].min()<.62*q['h'] and p[...,1].max()>.78*q['h']),lambda i: grau(i,.16,.74,.30),500),
     jackew=('male_casualsuit05',None,lambda i: grau(i,.375,.70,1.2),2500),
     sakko=('male_elegantsuit01',lambda q: netz(q,lambda p: p[...,1].max()>.78*q['h'])&~karte(q,lambda a,b:(.32<a<.395 and .1<b<.47) or (.35<a<.50 and b<.15) or (a>.89 and .39<b<.47)),lambda i: grau(i,.155,.66,1.),2700),hemdi=('male_elegantsuit01',lambda q: netz(q,lambda p: p[...,1].max()>.78*q['h'])&karte(q,lambda a,b:(.32<a<.395 and .1<b<.47) or (.35<a<.50 and b<.15) or (a>.89 and .39<b<.47)),None,500),
     anzugh=('male_elegantsuit01',lambda q: netz(q,lambda p: p[...,1].max()<.66*q['h'] and p[...,1].max()>.3*q['h'])&karte(q,lambda a,b: a<.73),lambda i: grau(i,.15,.66,1.),1300),
     bluse=('female_elegantsuit01',obenteil,lambda i: grau(fuelle(i,[(380,494,496,511)]),.20,.72,.22),2000),rock=('female_elegantsuit01',hosenteil,lambda i: grau(i,.275,.68,1.3),500),
     jeans=('male_casualsuit05',hosenteil,denim,1300),jeansw=('female_casualsuit01',hosenteil,denim,1300),kurz=('female_casualsuit02',lambda q: netz(q,lambda p: p[...,1].max()<.66*q['h'] and np.abs(p[...,0]).max()>.05),denim,1300),leggings=('female_sportsuit01',hosenteil,lambda i: grau(i,.20,.62,.5),1200),
     latz=('male_worksuit01',lambda q: netz(q,lambda p: p[...,1].max()<.79*q['h'] or p[...,1].min()<.2*q['h']),lambda i: np.where((lum(i)<.25)[...,None],i*1.0,grau(i,.52,.66,1.1)),2900),
     leder=('shoes01',None,lambda i: grau(i,.34,.62,.9),900),leder2=('shoes04',None,lambda i: grau(i,.16,.50,.8),900),turn=('shoes02',None,lambda i: grau(i,.36,.66,.8),900))[name]
def hole(K,name):
    if name.startswith('jackew'): d=stueck('jacke'); 
    else: d=stueck(name)
    q=proxy.lade('clothes',d[0]); V,W=proxy.passe(K,q); q['V']=V; q['h']=K.hoehe; w=d[1](q) if d[1] else np.ones(len(q['T']),bool); return q,w,d
def packe_teil(K,name,k,ziel=None):
    q,w,d=hole(K,name); T=q['T'][w]; U=q['U'][w]; V=q['V']
    if k=='Shoes':      # Socken weg (ausser sichtbar), ein Schuh, spaeter gespiegelt
        l=proxy.inseln(q['T'],len(V)); z=np.bincount(l); gross=[c for c in range(len(z)) if z[c]>=900]; s=np.isin(l,gross)&(V[q['T']][...,0].mean(1)>0); s|=np.isin(l,[c for c in range(len(z)) if z[c]<100])&(V[q['T']][...,0].mean(1)>0); T,U=q['T'][s],q['U'][s]
    if name=='latz' or True: pass
    vi,i=np.unique(T,return_inverse=True); T=i.reshape(-1,3); return dict(k=k,name=name,V=V[vi],T=T,U=U,W=q['W'][vi] if 'W' in q else (K.GW[q['ref']]*q['w'][...,None]).sum(1)[vi],weg=q['weg'],diff=q['mapDiffuse'],nor=q['mapNormal'],farbe=d[2],ziel=ziel or d[3])
# ---------------------------------------------------------------- Werkzeuge
def etiketten(q):
    """Kartennummer je Dreieck, ueber das Bild uebertragen (gespiegelte Haelften teilen sich eine Karte)"""
    l=insel_uv(q); M=np.full((1024,1024),-1,np.int32)
    for c in np.argsort(-np.bincount(l)):
        m=np.zeros((1024,1024),np.uint8); cv2.fillPoly(m,np.round(q['U'][l==c]*1023).astype(np.int32),1)
        for u in q['U'][l==c]: pass
        frei=(m>0)&(M<0); M[frei]=c
    return M
def taste(M,U):
    c=np.clip((U.mean(1)*1023).round().astype(int),0,1023); r=M[c[:,1],c[:,0]]
    if (r<0).any():
        yx=np.argwhere(M>=0); t=cKDTree(yx); i=np.where(r<0)[0]; _,j=t.query(c[i][:,::-1]); r[i]=M[tuple(yx[j].T)]
    return r
def lippe12(V,T,Q,tief=.016,ein=.0035):
    """Rand nach innen umschlagen; die Lippe benutzt den Stoff neben der Kante"""
    e=np.concatenate([np.c_[T[:,[a,b]],np.arange(len(T)),np.full(len(T),a)] for a,b in((0,1),(1,2),(2,0))]); s=np.sort(e[:,:2],1); _,inv,z=np.unique(s,axis=0,return_inverse=True,return_counts=True); r=e[z[inv.ravel()]==1]
    if not len(r): return V,T,Q
    N=ecknormal(V,T); n=len(V); k=np.unique(r[:,:2]); d=np.zeros((n,3)); 
    for a,b,f,o in r: c=T[f,(o+2)%3]; m=nrm(V[c]-(V[a]+V[b])/2); d[a]+=m; d[b]+=m
    d=nrm(d-N*(d*N).sum(1)[:,None])
    for _ in range(3): q=d.copy(); np.add.at(q,r[:,0],d[r[:,1]]); np.add.at(q,r[:,1],d[r[:,0]]); d=nrm(q)
    neu=np.full(n,-1); neu[k]=np.arange(len(k))+n; W=V[k]+d[k]*tief-N[k]*ein; a,b,f,o=r.T; ua,ub,uc=Q[f,o],Q[f,(o+1)%3],Q[f,(o+2)%3]; na,nb=ua+(uc-ua)*.3,ub+(uc-ub)*.3
    return np.concatenate([V,W]),np.concatenate([T,np.stack([b,a,neu[a]],1),np.stack([b,neu[a],neu[b]],1)]),np.concatenate([Q,np.stack([ub,ua,na],1),np.stack([ub,na,nb],1)])
def probe(i,uv):
    h,w=i.shape[:2]; c=[uv[:,1]*h-.5,uv[:,0]*w-.5]; return np.stack([map_coordinates(i[...,k],c,order=1,mode='nearest') for k in range(i.shape[2])],1) if i.ndim==3 else map_coordinates(i,c,order=1,mode='nearest')
def aufdruck(K,o,art,C):
    """eigene, erfundene Aufdrucke auf der Brust"""
    if not art: return C
    from PIL import ImageDraw,ImageFont; g=Image.new('RGBA',(720,720),(0,0,0,0)); d=ImageDraw.Draw(g); F=lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
    if art=='hafen':
        d.ellipse((190,60,530,400),fill=(226,118,62,255)); 
        for k in range(5): d.rectangle((150,250+k*34,570,262+k*34+k*2),fill=(0,0,0,0))
        d.polygon([(200,430),(310,300),(390,380),(450,330),(530,430)],fill=(44,62,92,255)); t='NORTH PIER'; w=d.textlength(t,font=F(74)); d.text((360-w/2,452),t,font=F(74),fill=(44,62,92,255)); t='ROWING CLUB'; w=d.textlength(t,font=F(40)); d.text((360-w/2,545),t,font=F(40),fill=(44,62,92,255))
    if art=='werk':
        t='HALLORAN'; w=d.textlength(t,font=F(88)); d.text((360-w/2,250),t,font=F(88),fill=(34,74,116,255)); t='BUILDING SERVICES'; w=d.textlength(t,font=F(36)); d.text((360-w/2,352),t,font=F(36),fill=(200,96,40,255))
    g=np.asarray(g).astype(np.float32)/255; b=.150; u=(o.p[:,0]+b)/(2*b); v=(K.hals-.115-o.p[:,1])/(2*b); m=(u>0)&(u<1)&(v>0)&(v<1)&(o.p[:,2]>K.G['Spine2'][2])&(o.n[:,2]>.2); q=probe(g,np.stack([np.clip(u,0,1),np.clip(v,0,1)],1)); a=(q[:,3]*m)[:,None]; return C*(1-a)+q[:,:3]*a*(.80+.25*C)
def enger(K,V,y0,h,ab=.004):
    """Stoff am Bund an den Koerper legen"""
    t=cKDTree(K.v[mh.GR['body']]); d,i=t.query(V); i=mh.GR['body'][i]; b=K.v[i]+K.N[i]*ab; w=sm(y0+h,y0+.01,V[:,1])[:,None]; return V*(1-w)+b*w
def schulter12(K,V,W):
    """Stoff und Haut zwischen Hals und Schultergelenk heben sich sonst, wenn die Arme haengen"""
    W=W.copy()
    for s in('Left','Right'):
        j=K.G[s+'Arm']; i=[S.KN.index(s+a) for a in('Arm','ForeArm')]; x=(V[:,0]-j[0])*np.sign(j[0]); oben=sm(j[1]-.10,j[1]-.02,V[:,1]); t=sm(-.055,.030,x); f=1-oben*(1-t); weg=W[:,i].sum(1)*(1-f); W[:,i]*=f[:,None]; W[:,S.KN.index(s+'Shoulder')]+=weg
    return W
def schulterform(K,V,um):
    """Aermelkopf in der Bindehaltung flacher, damit haengende Arme keine Polster tragen"""
    V=V.copy()
    for s in('Left','Right'):
        j=K.G[s+'Arm']; d=V-j; x=d[:,0]*np.sign(j[0]); w=sm(-.06,.03,d[:,1])*sm(-.120,-.010,x)*sm(.25,.13,np.linalg.norm(d,axis=1)); V=V-d*(um*w)[:,None]*[.65,1.45,.30]
    return V
def schutz(V,T,extra=None):
    """Gewicht fuers Ausduennen: offene Kanten bleiben fein"""
    e=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1); u,c=np.unique(e,axis=0,return_counts=True); g=np.ones(len(V)); g[np.unique(u[c==1])]=0.
    return g if extra is None else np.minimum(g,extra)
# ---------------------------------------------------------------- Haut
def haut_netz12(K,szene,weg,ziel,um=.2,saum=None):
    b=mh.BASIS; g=b['fg']==0; fq=b['f'][g]; tq=b['ft'][g]; vt=b['vt'][tq].copy(); vt[...,1]=1-vt[...,1]; mu=vt.mean(1); innen=(mu[:,0]>.755)&(mu[:,1]>.858); V=K.v.astype(float); vi=np.unique(fq); rng=np.random.default_rng(4); tr=np.zeros(len(vi)); n=20
    for i in range(n): d=nrm(K.N[vi]+nrm(rng.normal(size=(len(vi),3)))*.97); tr+=szene.ray.intersects_any(V[vi]-K.N[vi]*.004,d)
    zu=np.bincount(vi,tr/n,len(V)); Ag=glatt_op(np.concatenate([fq[:,[0,1,2]],fq[:,[0,2,3]]]),len(V)); zu=Ag@(Ag@(Ag@zu)); kopf=V[:,1]>K.hals+.05; V=schulterform(K,V,um+.06); V=V-K.N*((.014*sm(saum-.020,saum+.012,V[:,1])*(V[:,1]<K.huefte))[:,None] if saum else 0); V=V-K.N*(.009*sm(.55,.95,zu)*~kopf)[:,None]; da=~weg|kopf; w=da[fq].any(1)&~innen; fq,vt=fq[w],vt[w]
    ist=(vt.mean(1)[:,0]>.640)&(vt.mean(1)[:,1]>.17)&(vt.mean(1)[:,1]<.857); T=np.concatenate([fq[:,[0,1,2]],fq[:,[0,2,3]]]); U=np.concatenate([vt[:,[0,1,2]],vt[:,[0,2,3]]]); ist=np.r_[ist,ist]; UK=kopf_uv(U)*[.655,.996]+[.002,.002]; nk=min(ist.sum(),2500)
    u,i=np.unique(T[ist],return_inverse=True); mu_=marken(K); P_k=V[u]; au_=np.minimum(np.linalg.norm(P_k-K.v[mh.GR['joint-l-eye']].mean(0),axis=1),np.linalg.norm(P_k-K.v[mh.GR['joint-r-eye']].mean(0),axis=1)); li_=np.linalg.norm((P_k-mu_['mund'])*[.75,1.2,.8],axis=1); fein_=np.minimum(.10+.9*sm(.016,.030,li_),.16+.84*sm(.020,.034,au_)); naht_=np.zeros(len(V),bool); naht_[np.intersect1d(np.unique(T[ist]),np.unique(T[~ist]))]=True; fein_=np.where(naht_[u],0,fein_); a=blender_netz(P_k,i.reshape(-1,3),nk,uv=UK[ist],gruppe=fein_); u,i=np.unique(T[~ist],return_inverse=True); rest=blender_netz(V[u],i.reshape(-1,3),min(ziel-nk,(~ist).sum()),gruppe=np.where(naht_[u],0.,1.)); vm,q,l=inseln(rest[0],rest[1]); q,s=lege(rest[0],vm,q,l,.335,.90,.663,.002); return np.concatenate([a[0],rest[0]]),np.concatenate([a[1],vm+len(a[0])]),np.concatenate([a[2],q]),len(a[1])
_hb={}
def hautbild(p):
    if p not in _hb: i=cv2.imread(p)[...,::-1]; _hb[p]=cv2.GaussianBlur(cv2.resize(i,(1536,1536),interpolation=cv2.INTER_CUBIC),(0,0),.8).astype(np.float32)/255
    return _hb[p]
def haut12(K,o,m,name,ao,mhuv,haar_nah):
    A=LEUTE[name]; p=o.p; e=m['auge']; n=len(p); grund=np.array(A['haut'],float)/255; dunkel=1-grund.mean(); frau=leute8.P[name]['frau']>.5; alt=np.clip((leute8.P[name]['alter']-35)/35,0,1); I=hautbild(A['bild']); S_=probe(I,mhuv)
    kopf=p[:,1]>K.hals+.03; x=np.abs(p[:,0]); y=p[:,1]-e[1]; z=p[:,2]; ex=abs(K.v[mh.GR['joint-l-eye']].mean(0)[0]); mu=m['mund']; my=p[:,1]-mu[1]; vorn=(z>e[2]-.055); g=lambda a,b,s: np.exp(-(a*a+b*b)/(s*s)); ms=lambda k: probe(maske(k),mhuv)
    wange=(x>.022)&(x<.055)&(y<-.02)&(y>-.05)&vorn; ref=np.median(S_[wange],0); R=np.clip(S_/ref,.05,1.6); hell=lum(R); 
    # Haende und Koerper der Vorlage sind heller oder dunkler als das Gesicht: nur die feinen Unterschiede uebernehmen
    koerper=p[:,1]<K.hals-.01; ref2=np.median(R[koerper],0) if koerper.any() else np.ones(3); wk=sm(K.hals-.03,K.hals+.075,p[:,1])[:,None]; R=R*wk+(1+(R/ref2-1)*.55)*(1-wk); C=grund*R**(.92 if kopf.any() else 1)
    r1=rauschen(p,22,1,3); r2=rauschen(p,110,2,2); r3=rauschen(p,520,3,2); C*=(1+.018*r1+.016*r2+.014*r3)[:,None]
    rot=(.045 if dunkel<.5 else .02); w=.75*g(x-.045,y+.038,.017)*vorn+.55*g(x,y+.040,.011)*vorn+.5*ms('ears')+.25*np.clip(r1,0,1)*kopf; C=C*(1-np.clip(w,0,1)[:,None]*rot*np.array([-.2,1.3,1.1]))
    hf=np.array(A['haar'][1],float)/255
    # Rand der Lider und Wimpernansatz
    au=trimesh.Trimesh(*auge_uv(K,m)[:2],process=False); nah=np.where(kopf&vorn&(np.abs(y)<.03)&(x<.06))[0]; d=np.full(n,9.); d[nah]=cKDTree(au.sample(30000,seed=1)).query(p[nah])[0]; ob=y>-.0025; rand=sm(.0022,.0007,d)*(x>ex-.0175)*(x<ex+.019); C=C*(1-rand[:,None]*np.where(ob,.50 if frau else .32,.14)[:,None])
    # Brauen aus der freien Vorlage
    q=proxy.lade('eyebrows','eyebrow%03d'%A['brau'][0]); bV,_=proxy.passe(K,q); bi=cv2.imread(q['mapDiffuse'],-1)[...,3].astype(np.float32)/255; bi=cv2.resize(bi,(1024,1024),interpolation=cv2.INTER_CUBIC); nb=np.where(kopf&vorn&(y>-.005)&(y<.05)&(x<.075))[0]; FN=nrm(np.cross(bV[q['T'][:,1]]-bV[q['T'][:,0]],bV[q['T'][:,2]]-bV[q['T'][:,0]])); rt=np.zeros(len(nb),np.int32); rb=np.zeros((len(nb),3),np.float32); L.nahe(P_(f32(bV)),P_(i32(q['T'])),len(q['T']),P_(f32(FN)),P_(f32(p[nb])),None,len(nb),Fl(.006),Fl(.010),P_(rt),P_(rb)); ok=rt>=0; uv=(q['U'][np.maximum(rt,0)]*rb[...,None]).sum(1); br=np.zeros(n); br[nb]=np.where(ok,probe(bi,uv),0); br=np.clip((br-.14)*1.45,0,1)*A['brau'][1]*(.80 if frau else .88)*(1-.35*alt); bf_=hf*.62 if hf.mean()<.5 else hf*.60; C=C*(1-br[:,None])+bf_*br[:,None]
    # Lippen
    lp=ms('lips'); 
    if A.get('mund'): mf=np.array(A['mund'],float)/255; C=C*(1-lp[:,None]*.50)+mf*(1+.07*r3)[:,None]*lp[:,None]*.50
    # Bart: feine Haare statt Punkte
    B=A['bart']; bf=bartfeld(K,m,p) if B else 0
    if B:
        s_=rauschen(np.stack([p[:,0]*1500+p[:,2]*300,p[:,1]*420,p[:,2]*1500],1),1.,5); s2=rauschen(np.stack([p[:,0]*700,p[:,1]*260,p[:,2]*700],1),1.,6); dicht=np.clip(bf*B*(.62+.45*s_+.25*s2),0,1)*(.86 if B>.8 else .55); C=C*(1-dicht[:,None])+np.clip(hf*(.70+.35*s_)[:,None],0,1)*dicht[:,None]
    # Kopfhaut unter dem Haar
    if haar_nah is not None: C=C*(1-.80*haar_nah[:,None])+hf*.55*(1+.3*r3)[:,None]*.80*haar_nah[:,None]
    r,ab,_=K.armlage(p); ha=r>K.armmasse()[1]-.01; na=ms('fingernails')*ha; C=C*(1-na[:,None]*.45)+np.clip(grund*np.array([1.10,.98,.96]),0,1)*na[:,None]*.45
    C*=(.74+.26*np.clip(ao,0,1))[:,None]
    H=-.000045*sm(.55,.15,zelle(p,620,5))*kopf+.00003*r3; H-=lp*.00006*np.abs(np.sin(p[:,0]*1500+r2*2)); H+=br*.00018
    if B: H+=bf*.00010*s_*(1+B)
    if alt>.2: li=np.sin((y-.045)/.0085*np.pi+1.3*rauschen(p,30,8)); H-=alt*.00024*np.clip(li-.55,0,1)/.45*sm(.03,.04,y)*sm(.082,.070,y)*sm(.055,.03,x)*vorn; kr=np.abs(np.sin(np.arctan2(y+.002,x-ex-.020)*6.5)); H-=alt*.00024*sm(.30,.0,kr)*g(x-ex-.027,y+.002,.010)*vorn
    H+=na*.0003; H-=.00003*np.clip(np.sin(p@np.array([420.,300,420])),0,1)*ha; return np.clip(C,0,1),H
# ---------------------------------------------------------------- Haare
def haare12(K,m,name,ziel=1500):
    f,_,ma=LEUTE[name]['haar']; q=proxy.lade('hair',f); V,_W=proxy.passe(K,q); kop=np.isin(np.arange(len(K.v)),mh.GR['body']); 
    if ma!=1:      # Frisur staerker oder knapper um den Kopf legen
        t=cKDTree(K.v[mh.GR['body']]); d,i=t.query(V); i=mh.GR['body'][i]; V=K.v[i]+(V-K.v[i])*ma+K.N[i]*(.002 if ma<1 else 0)
    if LEUTE[name].get('laenge'): yk=(m['kinn'] if np.isscalar(m['kinn']) else m['kinn'][1])+.02; V[:,1]=np.where(V[:,1]<yk,yk+(V[:,1]-yk)*LEUTE[name]['laenge'],V[:,1])
    if LEUTE[name].get('pony'): yp=m['auge'][1]+LEUTE[name]['pony']; w_=sm(m['auge'][2]-.045,m['auge'][2]-.005,V[:,2])*(V[:,1]<yp); V[:,1]=V[:,1]*(1-w_)+(yp+(V[:,1]-yp)*.22)*w_
    i=cv2.imread(q['mapDiffuse'],-1).astype(np.float32)/255; a=i[...,3]; l=lum(i[...,2::-1]); ref=np.median(l[a>.8]); gr=np.clip(.60*(np.maximum(l,.004)/max(ref,.012))**.75,.06,1); gr=np.where(a>.02,gr,.35); a=np.clip((a-.06)*1.35,0,1)
    l_=insel_uv(q); T,U=q['T'],q['U']; n0=len(T); z=min(ziel,n0); V2,T2,U2=blender_netz(V,T,z,uv=U) if n0>z else (V,T,U); N=ecknormal(V2,T2); c=m['mitte']; rad=nrm((V2-c)*[1,.8,1]); s=np.sign((N*rad).sum(1)); N=nrm(N*np.where(s==0,1,s)[:,None]*.55+rad*.75)
    # Wimpern
    w=proxy.lade('eyelashes','Eyelashes01' if os.path.exists(BC+'eyelashes/Eyelashes01/Eyelashes01.json') else 'eyelashes02'); wV,_=proxy.passe(K,w); wi=cv2.imread(w['mapDiffuse'],-1).astype(np.float32)/255; wa=wi[...,3] if wi.shape[2]==4 else 1-lum(wi[...,:3]); oben_=wV[w['T']][...,1].mean(1)>m['auge'][1]-.0015; w['T'],w['U']=w['T'][oben_],w['U'][oben_]; wv_,wi_=np.unique(w['T'],return_inverse=True); wV=wV[wv_]; w['T']=wi_.reshape(-1,3); uu=w['U']; lo,hi=uu.reshape(-1,2).min(0),uu.reshape(-1,2).max(0)
    B=np.zeros((512,512,4),np.float32); B[...,:3]=.35; B[:448,:,0]=B[:448,:,1]=B[:448,:,2]=cv2.resize(gr,(512,448),interpolation=cv2.INTER_AREA); B[:448,:,3]=cv2.resize(a,(512,448),interpolation=cv2.INTER_AREA); x0,y0,x1,y1=[int(v*wa.shape[0]) for v in(lo[0],lo[1],hi[0],hi[1])]; kl=cv2.resize(wa[max(y0,0):y1+1,max(x0,0):x1+1],(512,60),interpolation=cv2.INTER_AREA); frau=leute8.P[name]['frau']>.5; kl=np.clip(cv2.GaussianBlur(kl,(0,0),sigmaX=9 if not frau else 5,sigmaY=.8)*1.9,0,1); B[450:510,:,:3]=.10; B[450:510,:,3]=np.clip(kl*(1.5 if frau else .9),0,1)
    U2=U2*[1,.875]; U3=(uu-lo)/(hi-lo)*[1,58/512]+[0,451/512]; eN=nrm(np.tile([0,.35,1.],(len(wV),1))); nV=len(V2); wn=len(w['T'])
    return dict(V=np.concatenate([V2,wV]),T=np.concatenate([T2,w['T']+nV]),U=np.concatenate([U2,U3]),N=np.concatenate([N,eN]),bild=np.uint8(np.clip(B*255,0,255)),voll=(V,T,U,a),nhaar=nV)
def naehe_haar(H,p,weit=.016):
    """wie dicht liegt Haar ueber diesem Hautpunkt (0..1), mit Deckkraft"""
    V,T,U,a=H['voll']; rng=np.random.default_rng(2); fl=np.linalg.norm(np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),axis=1); i=rng.choice(len(T),90000,p=fl/fl.sum()); b=rng.dirichlet([1,1,1],len(i)); P=(V[T[i]]*b[...,None]).sum(1); u=(U[i]*b[...,None]).sum(1); k=probe(a,u%1)>.45; d,_=cKDTree(P[k]).query(p); return sm(weit,weit*.35,d)
# ---------------------------------------------------------------- alles zusammen
DRUCK=dict(kenji='hafen')
OHNE_LIPPE=('tee','teeg','sport','tee06','tee06b','lang')
def auge12(n,iris):
    i=augenbild(n,iris).astype(np.float32)/255; yy=(np.mgrid[0:n,0:n][0]+.5)/n*2-1; s_=.50+.50*sm(-.42,.02,yy); return np.uint8(np.clip(i*np.array([.90,.885,.87])*s_[...,None],0,1)*255)
def baue12(name,B=1024,haut_tri=3900):
    t0=time.time(); A=LEUTE[name]; K=Koerper(name); bpy.ops.wm.read_factory_settings(use_empty=True); m=marken(K); teile=[]; frau=leute8.P[name]['frau']>.5
    if A['oben'][0]=='kleid':
        a=packe_teil(K,'teeg','Tops',1100); b=packe_teil(K,'rock','Tops',560); y1=b['V'][:,1].max(); w=a['V'][a['T']][...,1].min(1)>y1-.045; u,i=np.unique(a['T'][w],return_inverse=True); a.update(V=enger(K,a['V'][u],y1-.025,.10,-.003),T=i.reshape(-1,3),U=a['U'][w],W=a['W'][u]); b['kurz']=True; teile=[a,b]
    else: teile.append(packe_teil(K,A['oben'][0] if A['oben'][0]!='anzug' else 'sakko','Tops'))
    if A['oben'][0] in('sakko','anzug'): teile.append(packe_teil(K,'hemdi','Innen'))
    if A['oben'][0] in('jacke','jackew'): teile.append(packe_teil(K,'jackei','Innen'))
    if 'hose' in A: teile.append(packe_teil(K,A['hose'][0],'Bottoms'))
    teile.append(packe_teil(K,A['schuh'][0],'Shoes'))
    # was die Kleidung verdeckt, gibt es nicht
    oben,unt=teile[0]['weg'],(teile[1]['weg'] if A['oben'][0]=='kleid' else [t for t in teile if t['k']=='Bottoms'][0]['weg']); y=K.v[:,1]; grenze=K.huefte+.06; weg=np.where(y>grenze,oben,unt)|(teile[-1]['weg']&(y<K.knoechel*.62 if A.get('hose',('rock',))[0] in('rock','kurz') else teile[-1]['weg']))
    for t in teile:
        if t['k'] in('Tops','Innen') or t['name']=='latz': t['V']=schulterform(K,t['V'],.30 if t['name'] in('sakko','jacke') else .38 if t['k']=='Innen' else .20)
    if A.get('hose',('',))[0]=='latz':      # Hemd unter die Latzhose
        b_=[t for t in teile if t['name']=='latz'][0]; a_=teile[0]; X=trimesh.Trimesh(b_['V'],b_['T'],process=False)
        for _ in range(3):
            N_=ecknormal(a_['V'],a_['T']).astype(float); P0=a_['V']; weg_=np.zeros(len(P0))
            for sg in(1,-1):
                loc,ir,_t=X.ray.intersects_location(P0,N_*sg,multiple_hits=False); d_=np.linalg.norm(loc-P0[ir],axis=1)
                if sg>0: g_=d_<.05; weg_[ir[g_]]=np.maximum(weg_[ir[g_]],np.clip(.013-d_[g_],0,.02))
                else: g_=d_<.030; weg_[ir[g_]]=np.maximum(weg_[ir[g_]],d_[g_]+.013)
            A_=glatt_op(a_['T'],len(P0)); w2=np.maximum(weg_,A_@weg_); a_['V']=P0-N_*w2[:,None]
        N_=ecknormal(a_['V'],a_['T']).astype(float); loc,ir,_t=X.ray.intersects_location(a_['V'],N_,multiple_hits=False); d_=np.full(len(N_),9.); d_[ir]=np.linalg.norm(loc-a_['V'][ir],axis=1); P0=a_['V']; Nr=nrm((P0-np.array([0,0,K.G['Spine2'][2]]))*[1,0,1]); loc,ir,_t=X.ray.intersects_location(P0-Nr*.04,Nr,multiple_hits=False); zu_=np.zeros(len(P0),bool); zu_[ir]=True; zu_=(zu_|(d_<.06))&(P0[:,1]<K.hals-.20); zu_|=a_['V'][:,1]<K.huefte+.09; w=zu_[a_['T']].sum(1)<2; u,i=np.unique(a_['T'][w],return_inverse=True); a_.update(V=a_['V'][u],T=i.reshape(-1,3),U=a_['U'][w],W=a_['W'][u])
    if A['oben'][0] not in('hemd','kleid') and A.get('hose',('',))[0]!='latz':      # Bund, den das Oberteil ganz verdeckt, faellt weg
        b_=[t for t in teile if t['k']=='Bottoms'][0]; a_=teile[0]; X=trimesh.Trimesh(a_['V'],a_['T'],process=False); P0=b_['V']; zu_=np.zeros(len(P0),bool); N_=nrm((P0-np.array([0,0,K.G['Hips'][2]]))*[1,0,1]); loc,ir,_t=X.ray.intersects_location(P0-N_*.02,N_,multiple_hits=False); zu_[ir]=True; tief_=P0-[0,.025,0]; loc,ir,_t=X.ray.intersects_location(tief_-N_*.02,N_,multiple_hits=False); z2=np.zeros(len(P0),bool); z2[ir]=True; w=~(zu_&z2)[b_['T']].all(1); print('Bund',(~w).sum(),'von',len(w)); u,i=np.unique(b_['T'][w],return_inverse=True); b_.update(V=b_['V'][u],T=i.reshape(-1,3),U=b_['U'][w],W=b_['W'][u])
    rk=[t for t in teile if t['name']=='rock']
    if rk: weg=weg|((y>rk[0]['V'][:,1].min()+.030)&(y<K.huefte+.05)&(K.arm<.3))
    # ausduennen, Karten packen
    n=0; VV=[];TT=[];UU=[];ll=[];di=[]; lmax=0
    for t in teile:
        q=dict(T=t['T'],U=t['U']); M=etiketten(q); t['Vh'],t['Th'],t['Uh']=t['V'],t['T'],t['U']; z=t['ziel']//(2 if t['k']=='Shoes' else 1); t['Vl'],t['Tl'],t['Ul']=blender_netz(t['V'],t['T'],z,uv=t['U'],gruppe=schutz(t['V'],t['T'])) if len(t['T'])>z else (t['V'],t['T'],t['U']); t['l']=taste(M,t['Ul']); VV.append(t['Vl']); TT.append(t['Tl']+n); n+=len(t['Vl']); UU.append(t['Ul']); ll.append(t['l']+lmax); lmax+=M.max()+1; di.append(np.full(len(t['Tl']),{'Shoes':1.5,'Innen':1.15}.get(t['k'],1.)))
    Q,ms_=lege(np.concatenate(VV),np.concatenate(TT),np.concatenate(UU),np.concatenate(ll),.996,.996,.002,.002,np.concatenate(di)); i=0
    for t in teile: t['Q']=Q[i:i+len(t['Tl'])]; i+=len(t['Tl'])
    print('Stoff: %.2f mm je Punkt'%(1000/ms_/B),[(t['name'],len(t['Tl'])) for t in teile],'%.0fs'%(time.time()-t0),flush=True)
    sz=[(t['Vh'],t['Th']) for t in teile]; sh=teile[-1]; sz.append((sh['Vh']*[-1,1,1],sh['Th'][:,::-1])); szene=trimesh.Trimesh(*zusammen(sz+[(K.v-K.N*.010,K.T)]),process=False); huell=trimesh.Trimesh(*zusammen(sz),process=False)
    CK=np.full((B,B,3),110,np.uint8); NK=np.full((B,B,3),(128,128,255),np.uint8); voll=np.zeros((B,B),bool)
    for t in teile:
        Nl=ecknormal(t['Vl'],t['Tl']); o=Ofen(t['Vl'],t['Tl'],t['Q'],B,t['Vh'],t['Th'],Nl); suv=(t['Ul'][o.I]*o.W[...,None]).sum(1); I=lies(t['diff']); roh=probe(I,suv); D=t['farbe'](I.copy()) if t['farbe'] else None
        C=probe(D,suv) if D is not None else None
        if t['name']=='hemdi':     # Hemd hell, Schlips farbig; beim offenen Sakko ohne Schlips
            l=lum(roh); sch=(suv[:,1]<.19)&(np.abs(o.p[:,0])<.045)&(l<.56)|((roh[:,2]-roh[:,0]>.035)&(suv[:,1]<.2)); C=np.repeat(np.clip(.80+.5*(l-.85),.60,.95)[:,None],3,1); k=np.zeros(B*B,np.float32); k[o.m]=sch; k=cv2.morphologyEx(k.reshape(B,B),cv2.MORPH_CLOSE,np.ones((15,15))).reshape(-1)[o.m]
            if A['oben'][0]!='anzug': C[k>.3]=.86+.03*rauschen(o.p[k>.3],90,1)[:,None]
            if A['oben'][0]=='anzug': f=(o.p[:,0]+o.p[:,1])/.020; st=sm(.16,.10,np.abs((f%1)-.5))[:,None]; C=C*(1-k[:,None])+(np.array([.47,.10,.13])*(1-st)+np.array([.74,.62,.44])*st)*k[:,None]
        # Bunte Kleinteile behalten ihre Farbe (Guertel, Flicken, Schnallen)
        if t['name']=='jeansh': gu=(lum(roh)<.17)&(o.p[:,1]>o.p[:,1].max()-.075); C[gu]=np.array([.20,.13,.09])*(.7+2.0*lum(roh[gu]))[:,None]
        h0=o.hoch.copy()
        if t['nor']:
            Nq=lies(t['nor'],512); nn=probe(cv2.GaussianBlur(Nq,(0,0),.6),suv)*2-1; s_=dict(hemd=1.0,jeansh=1.1,jeans=1.15,jeansw=.85,leggings=.8).get(t['name'],1.15); hold=o.U; o.U=t['Ul']; Ta,Ba=o.tangenten(); o.U=hold; o.hoch=nrm(Ta*(nn[:,:1]*s_)-Ba*(nn[:,1:2]*s_)+o.hoch*np.maximum(nn[:,2:],.35)).astype(np.float32)
        ao=o.verdeckung(szene,36,weit=.15,ab=.0035,glatt=1.8,n=h0); C=aufdruck(K,o,DRUCK.get(name) if t['k']=='Tops' else None,C); fa=1+.55*(o.hoch[:,1]-h0[:,1])-.10*(1-np.clip((o.hoch*h0).sum(1),0,1)); C=np.clip(C*((.50+.50*np.clip(ao,0,1)**1.1)*np.clip(fa,.70,1.25))[:,None],0,1)
        r=rauschen(o.p,900,3,1); H=.00005*r if t['k']!='Shoes' else None; C=np.clip(C*(1+.025*r)[:,None],0,1); b_=o.bild(C); nb=o.normalkarte(H); gm=np.zeros(B*B,np.uint8); gm[o.m]=1; ex=gm.reshape(B,B)>0; frei=(cv2.dilate(gm.reshape(B,B),np.ones((13,13),np.uint8))>0)&~voll; w=ex|frei; CK[w]=b_[w]; NK[w]=nb[w]; voll|=ex
        V2,T2,Q2=lippe12(t['Vl'],t['Tl'],t['Q'],.014 if t['k']!='Shoes' else .006,.003 if t['k']!='Shoes' else .001) if t['name'] not in OHNE_LIPPE else (t['Vl'],t['Tl'],t['Q']); d,i=cKDTree(t['Vh']).query(V2,k=3); g_=1/(d+1e-4); g_/=g_.sum(1,keepdims=True); W=(t['W'][i]*g_[...,None]).sum(1)
        if t['k']=='Shoes': V2=np.concatenate([V2,V2*[-1,1,1]]); n=len(V2)//2; T2=np.concatenate([T2,T2[:,::-1]+n]); Q2=np.concatenate([Q2,Q2[:,::-1]]); sp=[S.KN.index(a.replace('Left','#').replace('Right','Left').replace('#','Right')) for a in S.KN]; W=np.concatenate([W,W[:,sp]])
        if t.get('kurz') or t['name']=='rock': W2=gewichte(K,V2,T2,22); W=W*.80+W2*.20 if t['name']=='rock' else W*.35+W2*.65
        if t['k'] in('Tops','Innen') or t['name']=='latz': W=schulter12(K,V2,W)
        Nx=ecknormal(V2,T2); vi,uv,T=trenne(V2,T2,Q2,Nx); t['aus']=dict(V=V2[vi],N=Nx[vi],U=uv,T=T,W=W[vi])
    print('Stoff gebacken %.0fs'%(time.time()-t0),flush=True)
    H=haare12(K,m,name); hv,ht,hu,nk=haut_netz12(K,huell,weg,haut_tri,.30 if teile[0]['name'] in('sakko','jacke') else .20,rk[0]['V'][:,1].min() if rk else None); Nl=np.zeros_like(hv,dtype=np.float32); tt=np.zeros(len(hv),np.int32); b=np.zeros((len(hv),3),np.float32); FN=nrm(np.cross(K.v[K.T[:,1]]-K.v[K.T[:,0]],K.v[K.T[:,2]]-K.v[K.T[:,0]])); L.nahe(P_(K.v),P_(K.T),len(K.T),P_(f32(FN)),P_(f32(hv)),None,len(hv),Fl(.02),Fl(.05),P_(tt),P_(b)); Nl=nrm((K.N[K.T[np.maximum(tt,0)]]*b[...,None]).sum(1)).astype(np.float32)
    eV,eT,eU=auge_uv(K,m); q0=np.array([.664,.925]); qs=.073; o=Ofen(hv,ht,hu,B,K.v,K.T,Nl); szH=trimesh.Trimesh(*zusammen(sz+[(K.v,K.T)]),process=False); ao=o.verdeckung(szH,56,weit=.07,ab=.0012,glatt=.75); bas=mh.BASIS; g_=bas['fg']==0; tq=bas['ft'][g_]; Tuv=np.concatenate([tq[:,[0,1,2]],tq[:,[0,2,3]]]); Tq=np.concatenate([K.fq[:,[0,1,2]],K.fq[:,[0,2,3]]]); keep=(Tq[:,0]!=Tq[:,1])&(Tq[:,1]!=Tq[:,2])&(Tq[:,0]!=Tq[:,2]); uvT=bas['vt'][Tuv[keep]].copy(); uvT[...,1]=1-uvT[...,1]; mhuv=(uvT[np.maximum(o.ht,0)]*o.hb[...,None]).sum(1)
    hn=naehe_haar(H,o.p); hn=hn*(1-probe(maske('ears'),mhuv))*haaransatz(K,m,**dict(dict(stirn=.060,nacken=-.075),**A.get('ansatz',{})))(o.p)
    C,Hh=haut12(K,o,m,name,ao,mhuv,hn); SK=o.bild(C,tuple(int(x*.8) for x in A['haut'])); SN=o.normalkarte(Hh); e=int(qs*B); y0,x0=int(q0[1]*B),int(q0[0]*B); SK[y0:y0+e,x0:x0+e]=auge12(e,A['iris']); SN[y0-2:y0+e+2,x0-2:x0+e+2]=(128,128,255)
    vi,uv,T=trenne(hv,ht,hu,Nl); W=schulter12(K,hv,gewichte(K,hv)); body=dict(name='Body',V=hv[vi],N=Nl[vi],U=uv,T=T,W=W[vi],mat=0); eW=np.zeros((len(eV),len(S.KN))); eW[:,S.KN.index('Head')]=1; eyes=dict(name='Eyes',V=eV,N=ecknormal(eV,eT),U=q0+eU*qs,T=eT,W=eW,mat=1)
    hW=np.zeros((len(H['V']),len(S.KN))); hW[:,S.KN.index('Head')]=1; tief=sm(m['kinn']+.005 if np.isscalar(m['kinn']) else m['kinn'][1]+.005,K.G['Neck'][1]-.03,H['V'][:,1])[:,None]*.75
    if tief.max()>.01: hW=hW*(1-tief)+gewichte(K,H['V'])*tief
    vi,uv,T=trenne(H['V'],H['T'],H['U'],H['N']); hair=dict(name='Hair',V=H['V'][vi],N=H['N'][vi],U=uv,T=T,W=hW[vi],mat=2); liste=[body,eyes,hair]; lin=lambda c: [round(min(1,x/255*1.35),4) for x in c]+[1]
    mats=[dict(name='Haut',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.56),normalTexture=dict(index=1)),dict(name='Auge',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.16)),dict(name='Hairmat',pbrMetallicRoughness=dict(baseColorTexture=dict(index=2),baseColorFactor=lin(A['haar'][1]),metallicFactor=0,roughnessFactor=.55),alphaMode='MASK',alphaCutoff=.38,doubleSided=True)]
    fa=dict(Tops=A['oben'][1],Innen=A.get('innen'),Bottoms=A.get('hose',(0,0))[1],Shoes=A['schuh'][1]); mn=dict(Tops='Topmat',Innen='Innenmat',Bottoms='Bottommat',Shoes='Shoesmat')
    for a in('Tops','Innen','Bottoms','Shoes'):
        g_=[t['aus'] for t in teile if t['k']==a]
        if not g_: continue
        n=0; TT=[]
        for q in g_: TT.append(q['T']+n); n+=len(q['V'])
        liste.append(dict(name=a,mat=len(mats),T=np.concatenate(TT),**{c:np.concatenate([q[c] for q in g_]) for c in 'VNUW'})); mats.append(dict(name=mn[a],pbrMetallicRoughness=dict(baseColorTexture=dict(index=3),baseColorFactor=lin(fa[a]),metallicFactor=0,roughnessFactor=.86 if a!='Shoes' else .55),normalTexture=dict(index=4),**(dict(doubleSided=True) if a in('Tops','Innen') or (a=='Bottoms' and A['hose'][0] in('rock','kurz')) else {})))
    kb=schreibe(ZIEL12+f'zivi-{name}.glb',K,liste,mats,[jpg(SK,90),jpg(cv2.resize(SN,(512,512),interpolation=cv2.INTER_AREA),88),png(H['bild']),jpg(CK,90),jpg(cv2.resize(NK,(512,512),interpolation=cv2.INTER_AREA),90)],name.capitalize()); Image.fromarray(np.concatenate([SK,CK,NK],1)).save(f'/home/claude/work/out/tex12_{name}.jpg',quality=85); cv2.imwrite(f'/home/claude/work/out/haar12_{name}.png',H['bild'])
    LIN=float(m['mund'][1]); print(name,'fertig',kb,'KB, Dreiecke',sum(len(t['T']) for t in liste),{t['name']:len(t['T']) for t in liste},'Hoehe %.3f Auge %.4f Mund %.4f'%(K.hoehe,m['auge'][1],LIN),'%.0fs'%(time.time()-t0),flush=True)
if __name__=='__main__':
    import traceback
    for n in (sys.argv[1].split(',') if len(sys.argv)>1 else LEUTE):
        try: baue12(n)
        except Exception: traceback.print_exc(); print(n,'FEHLER')
