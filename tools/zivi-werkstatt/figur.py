from backe import *
LAGER='/home/claude/work/zivi/lager/'; ZIEL='/home/claude/work/zivi/fertig/'; os.makedirs(ZIEL,exist_ok=True)
# Haut: Grundton, Rote, Haarfarbe, Bartschatten, Alter
AUSS=dict(
 mika=dict(haut=(118,74,52),rot=.6,haar=(28,20,16),bart=.30,alt=.05,iris=(58,36,22)),
 lena=dict(haut=(226,180,156),rot=1.,haar=(100,72,52),bart=0,alt=.10,iris=(84,108,96),mund=(196,104,100)),
 otto=dict(haut=(220,172,148),rot=1.25,haar=(176,174,170),bart=.35,alt=1.,iris=(92,118,140)),
 yuna=dict(haut=(228,186,156),rot=.8,haar=(24,20,20),bart=0,alt=0,iris=(52,34,24),mund=(200,104,102)),
 viktor=dict(haut=(208,162,136),rot=.9,haar=(52,38,28),bart=.75,alt=.35,iris=(70,58,40)),
 rosa=dict(haut=(190,140,112),rot=.9,haar=(168,160,152),bart=0,alt=.8,iris=(64,44,30),mund=(166,82,80)),
 bruno=dict(haut=(206,156,128),rot=1.15,haar=(96,58,34),bart=1.6,alt=.20,iris=(80,100,110)),
 amara=dict(haut=(104,64,46),rot=.55,haar=(26,18,14),bart=0,alt=0,iris=(50,30,20),mund=(122,58,54)))
FARBE=dict(mika=dict(oben=(150,58,48),hose=(70,74,82),schuh=(235,235,230)),lena=dict(oben=(196,176,150),hose=(52,58,72),innen=(240,238,232),schuh=(70,44,34)),otto=dict(oben=(84,104,96),hose=(150,132,104),innen=(196,208,222),schuh=(84,54,36)),yuna=dict(oben=(232,196,84),hose=(92,122,160),schuh=(238,238,234)),viktor=dict(oben=(58,66,84),hose=(58,66,84),innen=(238,240,244),schuh=(40,30,26)),rosa=dict(oben=(146,70,66),hose=(56,54,60),innen=(226,214,196),schuh=(60,42,34)),bruno=dict(oben=(168,64,50),hose=(74,94,126),innen=(226,226,222),schuh=(120,82,50)),amara=dict(oben=(66,130,138),schuh=(214,190,160)))
def packe(karten,B,H,g=420,luecke=2):
    """Karten (Punkte (n,3,2) in Metern) nach ihrem Umriss in B x H stapeln: groesster Massstab. -> Massstab, je Karte (Drehung, Versatz)"""
    def profil(q,s):   # Unter-/Oberkante je Spalte
        p=q*s*g; w=int(np.ceil(p[...,0].max()))+1; lo=np.full(w,1e9); hi=np.full(w,-1.)
        for a in range(3):
            A,C=p[:,a],p[:,(a+1)%3]
            for t in np.linspace(0,1,5): x=(A*(1-t)+C*t); i=x[:,0].astype(int); np.minimum.at(lo,i,x[:,1]); np.maximum.at(hi,i,x[:,1])
        l=hi<0; 
        if l.any() and (~l).any(): j=np.where(~l)[0]; lo[l]=np.interp(np.where(l)[0],j,lo[j]); hi[l]=np.interp(np.where(l)[0],j,hi[j])
        return lo,hi
    best=[]
    for q in karten:   # schmalste Lage suchen, dann vier Drehungen anbieten
        p=q.reshape(-1,2); W=[(lambda r:(np.prod(r.max(0)-r.min(0)),w))(p@np.array([[np.cos(w),-np.sin(w)],[np.sin(w),np.cos(w)]]).T) for w in np.linspace(0,np.pi/2,19)[:-1]]; w0=min(W)[1]; L_=[]
        for k in range(4): w=w0+k*np.pi/2; R=np.array([[np.cos(w),-np.sin(w)],[np.sin(w),np.cos(w)]]); r=q@R.T; o=r.reshape(-1,2).min(0); L_.append((r-o,R,o))
        best.append(L_)
    o=np.argsort([-np.sqrt(np.prod(l[0][0].reshape(-1,2).max(0)))-l[0][0].max() for l in best]); BG=int(B*g); HG=H*g
    def geht(s):
        sky=np.zeros(BG); aus=[None]*len(best)
        for i in o:
            wahl=None
            for k in range(4):
                q=best[i][k][0]
                if q[...,0].max()*s*g+2*luecke+1>BG or q[...,1].max()*s*g>HG: continue
                lo,hi=profil(q,s); lo=np.r_[[lo[0]]*luecke,lo,[lo[-1]]*luecke]; hi=np.r_[[hi[0]]*luecke,hi,[hi[-1]]*luecke]; w=len(lo)
                if w>BG: continue
                win=np.lib.stride_tricks.sliding_window_view(sky,w); y=(win-lo).max(1); y=np.maximum(y,-lo.min()); x=int(np.argmin(y+hi.max()*0+np.arange(len(y))*1e-4)); top=y[x]+hi.max(); verlust=((y[x]+lo)-win[x]).sum()/w; note=top+verlust*.6
                if wahl is None or note<wahl[0]: wahl=(note,k,x,y[x],hi,w,top)
            if wahl is None or wahl[6]+luecke>HG: return None
            _,k,x,y,hi,w,_t=wahl; sky[x:x+w]=y+hi+luecke; aus[i]=(k,(x+luecke)/g,y/g)
        return aus
    x2=lambda a,b: a[:,0]*b[:,1]-a[:,1]*b[:,0]; fl=sum(np.abs(x2(q[:,1]-q[:,0],q[:,2]-q[:,0])).sum()/2 for q in karten); a=np.sqrt(B*H/fl)*.45; b=np.sqrt(B*H/fl); r=geht(a)
    while r is None: a*=.85; r=geht(a)
    for _ in range(8):
        c=(a+b)/2; z=geht(c)
        if z: a,r=c,z
        else: b=c
    print('   Bildflaeche genutzt %.0f %%'%(100*fl*a*a/B/H)); return a,[(best[i][k][1],best[i][k][2],x,y) for i,(k,x,y) in enumerate(r)]
def inseln(V,T):
    """xatlas: Karten -> UV je Dreieckecke in Metern, Kartennummer"""
    at=xatlas.Atlas(); at.add_mesh(f32(V),T.astype(np.uint32)); co=xatlas.ChartOptions(); co.max_cost=8.; co.normal_seam_weight=1.; at.generate(co,xatlas.PackOptions()); vm,ix,uv=at[0]; import scipy.sparse as sp,scipy.sparse.csgraph as cg; n=len(uv); A=sp.coo_matrix((np.ones(len(ix)*3),(ix.ravel(),np.roll(ix,1,1).ravel())),(n,n)); _,l=cg.connected_components(A,False); return vm[ix],uv[ix].astype(float),l[ix[:,0]]
def lege(V,T,U,l,B,H,x0=0,y0=0,dichte=None):
    """Karten auf Metermass bringen und packen"""
    k=np.unique(l); box=[]; Q=U.copy()
    for c in k:
        i=l==c; q=Q[i]; e=V[T[i]]; fa=np.linalg.norm(np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0]),axis=1).sum(); d1=q[:,1]-q[:,0]; d2=q[:,2]-q[:,0]; fu=np.abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]).sum(); q=(q-q.reshape(-1,2).min(0))*np.sqrt(fa/max(fu,1e-12))*(dichte[i].mean() if dichte is not None else 1); Q[i]=q; box.append(q)
    s,p=packe(box,B,H)
    for c,(R,o,x,y) in zip(k,p): i=l==c; Q[i]=((Q[i]@R.T)-o)*s+[x0+x,y0+y]
    return Q,s
def kopf_uv(uv):
    """Kopfinsel der freien UV (u,v nach unten) -> gespreizt auf das Gesicht, 0..1"""
    a=(uv[...,0]-.640)/.357; b=(uv[...,1]-.178)/.677; g=np.linspace(-.02,1.02,400); w=1+2.6*np.exp(-((g-.70)/.17)**2); c=np.cumsum(w); c=(c-c[0])/(c[-1]-c[0]); a2=np.interp(a,g,c); t=np.clip(2*b-1,-1.05,1.05); k=2.2; return np.stack([a2,.5+.5*t*(1+k)/(1+k*np.abs(t))],-1)
def haut_netz(K,D,m,ziel,M_):
    b=mh.BASIS; g=b['fg']==0; fq=b['f'][g]; tq=b['ft'][g]; vt=b['vt'][tq].copy(); vt[...,1]=1-vt[...,1]; mu=vt.mean(1); innen=(mu[:,0]>.755)&(mu[:,1]>.858); V=K.v.astype(float)
    # verdeckt durch Kleidung?
    huell=trimesh.Trimesh(*zusammen([D[k] for k in D if k in('oben','hose','schuh','_innen','kragen')]),process=False); vi=np.unique(fq); rng=np.random.default_rng(4); tr=np.zeros(len(vi)); n=24
    for i in range(n): d=nrm(K.N[vi]+nrm(rng.normal(size=(len(vi),3)))*.97); h=huell.ray.intersects_any(V[vi]-K.N[vi]*.004,d); tr+=h
    sicht=np.zeros(len(V),bool); sicht[vi]=tr<n*.80; V=V-K.N*(.011*sm(.55,.95,np.bincount(vi,tr/n,len(V))))[:,None]
    # hoch sitzende Stellen, die durch den Stoff ragen, zaehlen nicht
    fs=sicht[fq].sum(1)>=2
    import scipy.sparse as sp,scipy.sparse.csgraph as cg
    kn=np.zeros(len(V),bool); kn[fq[fs]]=True
    A=sp.coo_matrix((np.ones(len(fq)*4),(fq.ravel(),np.roll(fq,1,1).ravel())),(len(V),len(V)))
    r,ab,_=K.armlage(V); hand=r>K.armmasse()[1]-.03; kopf=(V[:,1]>K.hals+.03); fuss=V[:,1]<K.knoechel*.75; erl=~fuss
    # Rumpf und Beine unter der Kleidung gibt es nicht: nur Ausschnitt, Arme, Haende und was unter dem Saum herausschaut
    tief=min(M_[k]['linie'][1].min() for k in('oben','innen') if k in M_)-(M_['oben']['hals'].get('v',0)*0)-.045; unten=(M_['hose']['saum']+.075) if 'hose' in M_ else M_['oben']['saum']+.05; rumpf=(K.arm<.40)&(V[:,1]<tief)&(V[:,1]>unten); erl&=~rumpf; kn|=hand|kopf; kn&=erl
    for _ in range(1): kn|=np.asarray((A+A.T)@kn.astype(float)).ravel()>0
    kn&=erl; w=kn[fq].all(1)&~innen; fq,vt=fq[w],vt[w]; ist=(vt.mean(1)[:,0]>.640)&(vt.mean(1)[:,1]>.17)&(vt.mean(1)[:,1]<.857); T=np.concatenate([fq[:,[0,1,2]],fq[:,[0,2,3]]]); U=np.concatenate([vt[:,[0,1,2]],vt[:,[0,2,3]]]); ist=np.r_[ist,ist]; aus=[]; UK=kopf_uv(U)*[.655,.996]+[.002,.002]; 
    u,i=np.unique(T[ist],return_inverse=True); nk=min(ist.sum(),int(ziel*.70)); a=blender_netz(V[u],i.reshape(-1,3),nk,uv=UK[ist]); u,i=np.unique(T[~ist],return_inverse=True); rest=blender_netz(V[u],i.reshape(-1,3),ziel-nk); vm,q,l=inseln(rest[0],rest[1]); q,s=lege(rest[0],vm,q,l,.335,.90,.663,.002); 
    V2=np.concatenate([a[0],rest[0]]); return V2,np.concatenate([a[1],vm+len(a[0])]),np.concatenate([a[2],q]),len(a[1])
def auge_uv(K,m):
    b=mh.BASIS; L_=[]
    for s in('l','r'):
        i=b['namen'].index(f'helper-{s}-eye'); f=drei(b['f'][b['fg']==i]); u,q=np.unique(f,return_inverse=True); V=K.v[u].astype(float); q=q.reshape(-1,3); c=(V.min(0)+V.max(0))/2; r=(V[:,1].max()-V[:,1].min())/2; d=nrm(V-c); w=np.arccos(np.clip(d[:,2],-1,1))/np.pi; ph=np.arctan2(d[:,1],d[:,0]); R=.5*np.minimum(w*2.0,1.)*.98; uv=np.stack([.5+R*np.cos(ph),.5-R*np.sin(ph)],1); L_.append((V,q,uv))
    n=len(L_[0][0]); return np.concatenate([L_[0][0],L_[1][0]]),np.concatenate([L_[0][1],L_[1][1]+n]),np.concatenate([L_[0][2],L_[1][2]])
def haut_malen(K,o,m,name,ao,f_haar,mhuv):
    A=AUSS[name]; p=o.p; e=m['auge']; n=len(p); grund=np.array(A['haut'],float)/255; dunkel=1-grund.mean(); C=np.tile(grund,(n,1)); 
    def ms(k): q=maske(k); h,w=q.shape; return map_coordinates(q,[mhuv[:,1]*h-.5,mhuv[:,0]*w-.5],order=1,mode='nearest')
    r1=rauschen(p,22,1,3); r2=rauschen(p,90,2,2); r3=rauschen(p,420,3,2); C*=(1+.035*r1+.030*r2+.022*r3)[:,None]
    x=np.abs(p[:,0]); y=p[:,1]-e[1]; z=p[:,2]; ex=abs(K.v[mh.GR['joint-l-eye']].mean(0)[0]); mu=m['mund']; my=p[:,1]-mu[1]; kopf=p[:,1]>K.hals+.03; rot=A['rot']*(.10 if dunkel<.45 else .055)
    g=lambda a,b,s: np.exp(-(a*a+b*b)/(s*s)); vorn=(z>e[2]-.055)
    wange=g(x-.043,y+.036,.019)*vorn; nase=g(x,(y+.040),.013)*vorn*(z>e[2]+.004); ohr=ms('ears'); kinn=g(x,my+.034,.014)*vorn; stirn=g(x,y-.055,.03)*vorn; roete=np.clip(.75*wange+.85*nase+.70*ohr+.30*kinn+.15*stirn+.35*np.clip(r1,0,1)*kopf*.4,0,1.2)*rot/.10
    C=C*(1-roete[:,None]*np.array([-.015,.115,.105])*(1. if dunkel<.45 else .7))
    # Augenhoehlen, Lider, Traenensack
    auge=trimesh.Trimesh(*auge_uv(K,m)[:2],process=False); nah=np.where(kopf&vorn&(np.abs(y)<.03)&(x<.06))[0]; d=np.full(n,9.); V=auge.vertices; T=auge.faces; FN=np.asarray(auge.face_normals); rt=np.zeros(len(nah),np.int32); rb=np.zeros((len(nah),3),np.float32); L.nahe(P_(f32(V)),P_(i32(T)),len(T),P_(f32(FN)),P_(f32(p[nah])),None,len(nah),Fl(.006),Fl(.03),P_(rt),P_(rb)); ok=rt>=0; q=(V[T[np.maximum(rt,0)]]*rb[...,None]).sum(1); dd=np.linalg.norm(p[nah]-q,axis=1); d[nah]=np.where(ok,dd,9.); lid=ms('eyelids'); hoehle=g((x-ex)/1.35,(y-.001)/.80,.0165)*vorn; C*=(1-hoehle*(.13+.05*A['alt'])*(1-.0*lid))[:,None]; C=C*(1-(hoehle*(y<-.006)*(.10 if dunkel<.45 else .03)*(1+A['alt']))[:,None]*np.array([.3,1,.7]))
    ob=y>-.0025; rand=sm(.0024,.0008,d)*(x>ex-.0175)*(x<ex+.019); C=C*(1-rand[:,None]*np.where(ob,.66 if A.get('mund') is not None else .46,.18)[:,None]); C=C*(1-(sm(.0045,.002,d)*(~ob)*.10)[:,None]*np.array([-.2,1,1]))
    falte=g((x-ex)/2.4,(y-.0125-.0025*np.cos((x-ex)/.016)),.0016)*vorn; C*=(1-.28*falte*(1 if name!='yuna' else .5))[:,None]
    # Brauen aus einzelnen Haaren
    t=(x-(ex-.0195))/.043; by=(.0205 if A.get('mund') is None else .0222)+.0040*np.sin(np.clip(t,0,1)*2.3)-.0072*np.clip(t-.72,0,1); dick=(.0046 if A.get('mund') is None else .0033)*(1-.62*np.clip(t,0,1)**1.7)*(1.15 if name in('otto','bruno') else 1); w=(y-by)/dick; hu=rauschen(np.stack([x*560+w*1.6*(1-t),w*1.7+x*90,np.sign(p[:,0])*3],1),1.,7); br=sm(1.15,.35,np.abs(w))*sm(-.04,.10,t)*sm(1.03,.86,t)*vorn*np.clip(.86+.55*hu,0,1); hf=np.array(A['haar'],float)/255; hb=hf*.62 if hf.mean()<.5 else hf*.80; C=C*(1-br[:,None]*.90)+hb*br[:,None]*.90
    # Lippen
    lp=ms('lips'); lp=np.clip(gaussian_1(lp),0,1) if False else lp; mf=np.array(A['mund'],float)/255 if A.get('mund') else grund*np.array([.93,.70,.68]) if dunkel<.5 else grund*np.array([.98,.74,.74]); C=C*(1-lp[:,None]*.80)+(mf*(1+.10*r3-.05*np.abs(np.sin(x*2100)))[:,None])*lp[:,None]*.80; spalt=g(np.maximum(x-.018,0)*.6,my+.0004,.0013)*vorn*(x<.026)*(z>e[2]-.0); 
    # Bartschatten
    bf=bartfeld(K,m,p); st=np.clip(1-zelle(p,900,3)*1.55,0,1) if A['bart'] else 0
    if A['bart']: k=np.clip(bf*A['bart']*(.20+.85*st*.55),0,.92 if A['bart']>1 else .5); C=C*(1-k[:,None])+hf*np.array([.9,.92,1.])*.70*k[:,None]
    # Haaransatz unter den Haaren
    if f_haar is not None: h=f_haar(p)*(p[:,1]>e[1]-.10)*(x<.12)*(1-ohr); C=C*(1-.72*h[:,None])+hf*.72*.8*h[:,None]
    # Haende: Knoechel, Naegel, Adern
    r,ab,_=K.armlage(p); ha=r>K.armmasse()[1]-.01; na=ms('fingernails')*ha; C=C*(1-(ha*.05*A['rot'])[:,None]*np.array([0,1,1])); C=C*(1-na[:,None]*.55)+np.clip(grund*np.array([1.10,.98,.96]),0,1)*na[:,None]*.55
    # Alter: Flecken
    if A['alt']>.3: fl=sm(.30,.12,zelle(p,70,9))*sm(.0,.5,rauschen(p,14,5)); C*=(1-.10*A['alt']*fl)[:,None]
    if name in('lena','bruno'): fl=sm(.24,.12,zelle(p,190,4))*np.clip(wange+nase*.8+.25*g(x-.05,y+.02,.05),0,1); C*=1-fl[:,None]*np.array([.08,.16,.20])
    C*=(.50+.50*np.clip(ao,0,1)**1.0)[:,None]*(1-.0)
    # Relief: Poren, Lippenrillen, Falten
    H=-.00006*sm(.55,.15,zelle(p,620,5))*kopf*(1+.6*nase+.5*wange)+.00004*r3; H-=lp*.00010*np.abs(np.sin(p[:,0]*1500+r2*2)); H+=br*.00025*np.clip(hu+.5,0,1); H+=bf*(.00022 if A['bart']>1 else .00005)*(st if A['bart'] else 0)
    if A['alt']>.25:
        a=A['alt']; li=np.sin((y-.045)/.0085*np.pi+1.3*rauschen(p,30,8)); H-=a*.00032*np.clip(li-.55,0,1)/.45*sm(.03,.04,y)*sm(.082,.070,y)*sm(.055,.03,x)*vorn; kr=np.abs(np.sin(np.arctan2(y+.002,x-ex-.020)*6.5)); H-=a*.00030*sm(.30,.0,kr)*g(x-ex-.027,y+.002,.010)*vorn
    H+=na*.0004; kn=np.sin(p@np.array([420.,300,420]))*ha; H-=.00005*np.clip(kn,0,1)
    return np.clip(C,0,1),H
def augenbild(n,iris):
    yy,xx=np.mgrid[0:n,0:n]; x=(xx+.5)/n*2-1; y=(yy+.5)/n*2-1; r=np.hypot(x,y); w=np.arctan2(y,x); rng=np.random.default_rng(1); f=sum(rng.uniform(.3,1)*np.sin(w*k+rng.uniform(0,6)) for k in(17,23,31,41,57))/5; ir=np.array(iris)/255.; R=.315; C=np.tile(np.array([.97,.95,.93]),(n,n,1)); C*=(1-.20*np.clip((r-.45)/.5,0,1))[...,None]; ad=sm(.25,0,np.abs(np.sin(w*9+4*np.sin(r*9))))*np.clip(r-.45,0,1); C-=ad[...,None]*np.array([.02,.16,.16]); i=sm(R+.02,R-.02,r)[...,None]; I=ir[None,None]*(.72+.75*np.clip(r/R,0,1)+.35*f)[...,None]; I*=(1-.60*sm(R*.80,R,r))[...,None]; C=C*(1-i)+I*i; p=sm(.140,.120,r)[...,None]; C=C*(1-p)+.02*p; gl=np.exp(-(((x+.09)/.045)**2+((y+.11)/.045)**2))[...,None]; C=C*(1-gl*.92)+gl*.92; return np.uint8(np.clip(C,0,1)*255)
