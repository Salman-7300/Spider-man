from kleid import *
def klemme(a,b,k):  # weiche Vereinigung
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def fertig(V,F,n=2): return taubin(V,F,n),F
def sinken(K,E,k,unter=None):
    H=np.ascontiguousarray(E,np.float32).copy(); L.haengen(P_(H),*K.n,Fl(K.h),P_(f32(np.broadcast_to(k,(K.n[1],))))); return H
def fein(K,E,s=1.5): return schmoos(E,s)
def hose(K,weit=1.,saum=None,bund=None,eng=0.,falten=1.,stau=.14,glatt=2.5,bundhalt=.6,k_ob=.16,k_un=.10,dick=.003):
    G0=schmoos(K.D,glatt); bund=bund or K.huefte+.115; saum=K.knoechel-.012 if saum is None else saum; kn=K.knoechel
    th=tab(K.y,[0,kn,K.knie-.1,K.knie,K.schritt,K.huefte,bund],np.array([.022,.021,.018,.012,.009,.006,.004])*weit*(1-eng)+.0035*eng)
    E=G0-th[None,:,None].astype(np.float32)+(K.armf*.6); mitte=K.n[0]//2
    if eng<.8:
        fj=int((kn+.075-K.o[1])/K.h); E0=E.copy(); E0[:,:fj,:]=9; j=int((K.schritt-.015-K.o[1])/K.h); kk=np.full(K.n[1],k_ob,np.float32); kk[K.y>K.knie]=k_un; aus=E0.copy()
        for s in(0,1):
            H=E0.copy(); H[:,j+1:,:]=9
            if s==0: H[mitte:]=9
            else: H[:mitte+1]=9
            aus=np.minimum(aus,sinken(K,H,kk))
        E=fein(K,aus)
    else: E=fein(K,E)
    V,F=huelle(K,E); f=np.minimum(bund-V[:,1]+V[:,2]*.10,V[:,1]-saum); f=np.minimum(f,.30-abs(V[:,0])); V,F=schneide(V,F,f); V=entspanne(V,F,K,E); y=V[:,1]
    ach=np.tile([0,1.,0],(len(V),1)); ml=falten*tab(y,[0,kn,kn+.16,K.knie-.08,K.knie,K.knie+.1,K.schritt-.05,K.schritt+.05,bund-.05],[stau,stau*.9,.025,.012,.030,.008,.018,.012,0]); mq=falten*tab(y,[0,K.schritt,bund-.04,bund],[.03,.03,.01,0]); halt=np.where(y>bund-.05,bundhalt,.004); halt=np.maximum(halt,np.where(y<saum+.012,.05,0))
    X=simuliere(V,F,K,K.Dk,ml,mq,ach,halt,dick=dick,biege=6e-7); return fertig(X,F)+(E,dict(bund=bund,saum=saum))
def halslinie(K,E,vorn=.050,hinten=.012,mehr=.016,p=1.25,**_):
    """Hoehe des Ausschnitts je Richtung: seitlich dort, wo die Schulter weit genug vom Hals weg ist"""
    n=96; th=np.linspace(-np.pi,np.pi,n,endpoint=False); c=K.G['Neck']; hw=float(np.linalg.norm((polar(K,K.D,np.array([np.pi/2]),np.array([c[1]+.035]),0.)[0]-c)[[0]])); q=((1+np.cos(th))/2)**p; re=hw+mehr; ys=np.full(n,np.nan)
    for y in np.arange(c[1]+.055,c[1]-.10,-.004):
        P=polar(K,E,th,np.full(n,y),0.); t=(y-c[1])/(K.G['Head'][1]-c[1]); cz=c[2]+(K.G['Head'][2]-c[2])*np.clip(t,-.6,1.2); r=np.hypot(P[:,0]-c[0],P[:,2]-cz); neu=np.isnan(ys)&(r>=re); ys[neu]=y
    ys=np.where(np.isnan(ys),c[1],ys); seite=1-sm(.0,.75,np.cos(th)); hint=sm(.35,.95,-np.cos(th)); yv=c[1]-vorn*np.maximum(q,.0); y=np.where(np.cos(th)>0,ys*seite+yv*(1-seite),ys*(1-hint)+(c[1]+hinten)*hint); y=np.where(np.cos(th)>-.2,np.minimum(y,ys+.012),y); y=gaussian_filter(np.concatenate([y,y,y]),2.6)[n:2*n]; return th,y
def halsschnitt(K,V,linie,v=0.,vb=.055):
    c=K.G['Neck']; hd=K.G['Head']; t=np.clip((V[:,1]-c[1])/(hd[1]-c[1]),-.6,1); x=V[:,0]-c[0]; z=V[:,2]-(c[2]+(hd[2]-c[2])*t); th=np.arctan2(x,z); f=np.interp(th,np.r_[linie[0],np.pi],np.r_[linie[1],linie[1][0]])-V[:,1]
    if v: f=np.where(z>0,np.minimum(f,np.maximum(np.abs(x)-vb*np.clip((V[:,1]-(c[1]-v))/v,0,3),c[1]-v-V[:,1])),f)
    return f
def oberteil(K,brust=.010,taille=.022,saumw=.026,saum=None,aermel=None,aerw=.012,aere=.014,kh=.10,hals=dict(),unter=None,falten=1.,quer=.05,laengs=.03,glatt=2.8,buend=0.,offen=None,kapuze=0.,halts=.35,rock=None,schritte=160,arm_laengs=.09,dick=.004,saumfest=0.,buendw=.004,steif=2e-6,extra=None,halsfest=.6,form=.003):
    """saum: Hoehe des unteren Rands; aermel: Laenge ab Schulter (m) oder None = bis Handgelenk; unter: Feld der Schicht darunter"""
    al,ag=K.armmasse(); aermel=ag-.004 if aermel is None else aermel; saum=K.huefte-.02 if saum is None else saum; D=K.Dk if unter is None else np.minimum(K.Dk,unter); G0=schmoos(D,glatt); yb=K.schulter-.13
    th=tab(K.y,[0,saum,saum+.05,K.huefte+.13,yb,K.schulter-.02,K.hals],[saumw,buendw if buend else saumw,buendw if buend else saumw,taille,brust,.006,.005]); 
    if buend: th=tab(K.y,[0,saum,saum+buend,saum+buend+.035,K.huefte+.17,yb,K.schulter-.02,K.hals],[buendw,buendw,buendw,saumw,taille,brust,.006,.005])
    T=G0-th[None,:,None].astype(np.float32); arm=np.clip(K.armf*2.4-.12,0,1); R=T+arm*.5
    X,Y,Z=np.meshgrid(K.x,K.y,K.z,indexing='ij',sparse=True)
    kv=np.full(K.n[1],kh,np.float32)
    if rock is not None: kv=np.where(K.y<K.huefte+.02,-rock,kv).astype(np.float32)
    R[:,K.y>K.schulter-.05,:]=np.where(arm[:,K.y>K.schulter-.05,:]>.35,9,T[:,K.y>K.schulter-.05,:]); H=sinken(K,R,kv)
    # Aermel: eigenes Mass laengs des Arms
    ii=np.where((K.armf>.12)&(K.D<.09)); p=np.stack([K.x[ii[0]],K.y[ii[1]],K.z[ii[2]]],1); r,ab,_=K.armlage(p); ta=tab(r,[-.1,0,.10,al,max(al+.05,aermel-.07),aermel,aermel+.05],[.006,.008,aerw,aerw,aere,aere,aere]); 
    if buend: ta=tab(r,[-.1,0,.10,al,aermel-.10,aermel-.065,aermel-.05,aermel],[.006,.008,aerw,aerw+.004,aere+.010,aere+.004,buendw,buendw])
    Am=np.full(K.n,9,np.float32); Am[ii]=G0[ii]-ta; E=klemme(H,Am,.02); E=np.where(arm>.02,E,H)
    if extra is not None: E=extra(K,E,X,Y,Z)
    E=fein(K,E,1.6); V,F=huelle(K,E); r,ab,_=K.armlage(V); wa=map_coordinates(K.armf,((V-K.o)/K.h).T,order=1); anarm=(wa>.45)
    f=np.where(anarm|((ab<.12)&(r>.12)),aermel-r,9)
    if aermel<.06: f=np.where(V[:,1]>K.schulter-.24,K.G['LeftArm'][0]+.004+aermel+.06*sm(K.schulter-.15,K.schulter-.24,V[:,1])-np.abs(V[:,0]),np.where(anarm|((ab<.12)&(r>.12)),-1,9))
    f=f+0; f=np.minimum(f,np.where((ab<.10)&(r>.10),9,V[:,1]-saum)); 
    linie=halslinie(K,E,**hals); halsab=lambda V: halsschnitt(K,V,linie,v=hals.get('v',0),vb=hals.get('vb',.055))
    hn=halsab(V)
    f=np.minimum(f,np.where((anarm&(V[:,1]<K.schulter)),9,hn))
    if offen is not None: f=np.minimum(f,np.where(V[:,2]>np.where(V[:,1]<K.huefte,K.G['LeftUpLeg'][2]-.015,K.G['Spine1'][2]+.02),abs(V[:,0])-offen(V[:,1]),9))
    V,F=schneide(V,F,f); V=entspanne(V,F,K,E); hn=halsab(V); r,ab,_=K.armlage(V); wa=map_coordinates(K.armf,((V-K.o)/K.h).T,order=1); m=sm(.3,.7,wa); y=V[:,1]
    ad=np.where((V[:,0]>0)[:,None],np.where((r<al)[:,None],K.G['LeftForeArm']-K.G['LeftArm'],K.G['LeftHand']-K.G['LeftForeArm']),np.where((r<al)[:,None],K.G['RightForeArm']-K.G['RightArm'],K.G['RightHand']-K.G['RightForeArm'])); ach=nrm(nrm(ad)*m[:,None]+np.array([0,1.,0])*(1-m)[:,None])
    ml_t=laengs*tab(y,[saum,saum+.05,K.huefte+.13,yb,K.schulter],[0,.5,1.4,.7,.2]); ml_a=arm_laengs*tab(r,[0,.08,al-.07,al,al+.07,max(aermel-.12,al+.08),aermel],[.15,.4,.9,1.5,1.0,1.1,1.6]) if aermel>al else arm_laengs*.4*tab(r,[0,aermel-.05,aermel],[1,1,0])
    ml=falten*(ml_t*(1-m)+ml_a*m); mq=falten*(quer*tab(y,[saum,K.huefte+.13,yb,K.schulter],[1.2,1.,.7,.1])*(1-m)+quer*.6*m)
    halt=np.full(len(V),form)*(1-.6*m); hs=np.where(V[:,1]>K.schulter-.02,halts*sm(K.schulter-.04,K.schulter+.02,y)*(1-m),0); halt=np.maximum(halt,hs); hk=np.where((abs(V[:,0])<.16)&(V[:,1]>K.schulter-.35),halsfest*(1-sm(.004,.030,hn)),0); halt=np.maximum(halt,hk)
    halt=np.maximum(halt,np.where((y<saum+.015)&(m<.5),saumfest,0)); halt=np.maximum(halt,np.where((r>aermel-.012)&(m>.5)&(aermel>al),.06,0))
    if aermel<.06: halt=np.maximum(halt,.35*sm(aermel-.045,aermel-.008,r)*(y>K.schulter-.2)*(wa>.12))
    if buend: halt=np.maximum(halt,np.where((y<saum+buend)&(m<.5),.30,0)); halt=np.maximum(halt,np.where((r>aermel-.052)&(m>.5),.30,0)); ml=np.where(((y<saum+buend)&(m<.5))|((r>aermel-.052)&(m>.5)),0,ml); mq=np.where(((y<saum+buend)&(m<.5))|((r>aermel-.052)&(m>.5)),0,mq)
    if offen is not None: d=abs(V[:,0])-offen(y); halt=np.maximum(halt,np.where((V[:,2]>K.G['Spine1'][2]+.02)&(d<.012),.035,0))
    ap=np.array([K.G['LeftArm'][0]+.005,K.schulter-.115,K.G['LeftArm'][2]]); wp=np.exp(-(np.linalg.norm((np.abs(V)*[1,0,0]+V*[0,1,1]-ap)*[1,1,.55],axis=1)/.075)**2); ml=ml*(1-wp); mq=mq*(1-wp); halt=np.maximum(halt,.05*wp)
    X=simuliere(V,F,K,D,ml,mq,ach,halt,dick=dick,schritte=schritte,biege=steif,schwer=3.2*nrm(np.array([0,-1.,0])*(1-m)[:,None]+nrm(ad)*m[:,None]))
    A_=glatt_op(F,len(X)); r_=rand(F,len(X)); w_=(np.clip(wp*1.5,0,1)*(~r_))[:,None]*.6
    for _ in range(14): X=X+(A_@X-X)*w_
    return fertig(X,F)+(E,dict(saum=saum,aermel=aermel,hals=hals,linie=linie,buend=buend))
def polar(K,D,th,y,off,c=None):
    """Punkt auf dem Feld D=off um die Halsachse, Richtung th (0 = vorn)"""
    c=K.G['Neck'] if c is None else c; hd=K.G['Head']; t=(y-c[1])/(hd[1]-c[1]); cx=c[0]+(hd[0]-c[0])*t; cz=c[2]+(hd[2]-c[2])*np.clip(t,-.6,1.2); R=np.linspace(.02,.20,181); P=np.stack([np.asarray(cx)[...,None]+np.sin(th)[...,None]*R,np.broadcast_to(y[...,None],th.shape+(181,)),np.asarray(cz)[...,None]+np.cos(th)[...,None]*R],-1); q=f32(P.reshape(-1,3)); d=np.zeros(len(q),np.float32); L.probe(P_(D),P_(K.o),Fl(K.h),P_(i32(K.n)),P_(q),len(q),P_(d),None); d=d.reshape(P.shape[:-1]); o=off[...,None] if np.ndim(off) else off
    i=np.argmax(d>o,-1); i=np.where((d>o).any(-1),i,180); r=R[i]; return np.stack([cx+np.sin(th)*r,y,cz+np.cos(th)*r],-1)
def gitter(P,zu=False):
    a,b=P.shape[:2]; I=np.arange(a*b).reshape(a,b); 
    if zu: I=np.concatenate([I,I[:,:1]],1)
    q=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4); return P.reshape(-1,3),np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
def kragen(K,D,linie,D2=None,steg=.025,blatt=.032,spitze=.030,spalt=.13,offen=0.,n=72,ab=.004):
    """Hemdkragen: Steg um den Hals, umgelegtes Blatt mit zwei Spitzen. offen: oberster Knopf auf"""
    th=np.linspace(-np.pi+1e-3,np.pi-1e-3,n); th=np.sign(th)*np.abs(th); w=np.linspace(spalt,2*np.pi-spalt,n); th=np.where(w>np.pi,w-2*np.pi,w); vorn=np.clip(np.cos(th),0,1)**3; z0=K.G['Neck'][2]
    y0=np.interp(th,np.r_[linie[0],np.pi],np.r_[linie[1],linie[1][0]])-.004; y0=np.minimum(y0,K.G['Neck'][1]+.006-.0*th); R=[]
    for t in np.linspace(0,1,5): R.append(polar(K,D,th,y0+steg*t*(1-.25*vorn*(1 if not offen else 1.6)),ab+.002*t+offen*vorn*.02*t))
    top=R[-1]; aus=nrm(top-np.stack([np.zeros(n)+K.G['Neck'][0],top[:,1],np.zeros(n)+K.G['Neck'][2]],1))
    R.append(top+aus*.0025+[0,.002,0]); R.append(top+aus*.0050+[0,.0005,0]); s=np.exp(-((np.abs(th)-spalt)/.42)**2)
    for t in np.linspace(.2,1,6):
        l=blatt+spitze*s; y=top[:,1]-l*t; q=polar(K,D if D2 is None else D2,th,y,ab+.0035+.001*t); q2=top+aus*(.0050+.014*t)-np.array([0,1,0])*(l*t)[:,None]; r1=np.linalg.norm((q-K.G['Neck'])[:,[0,2]],axis=1); r2=np.linalg.norm((q2-K.G['Neck'])[:,[0,2]],axis=1); R.append(np.where((r2>r1)[:,None],q2*.6+q*.4,q)); 
        R[-1][:,0]+=np.sign(np.sin(th))*s*t*(.004+.016*offen)
    P=np.stack(R); V,F=gitter(P); return aussen(K,V,F,np.arange(len(V))>8*n)
def kapuze(K,E,linie,seed=3):
    """liegende Kapuze: dicker Umschlag um den Nacken, hinten lang, vorn schmal; danach als Stoff simuliert"""
    n=150; th=np.linspace(-np.pi+.0,np.pi,n,endpoint=False); th=np.sort(np.where(th>np.pi,th-2*np.pi,th)); w=np.linspace(.0,2*np.pi,n); th=np.where(w>np.pi,w-2*np.pi,w); hin=((1-np.cos(th))/2); y0=np.interp(th,np.r_[linie[0],np.pi],np.r_[linie[1],linie[1][0]])-.012; c=K.G['Neck']; R=[]
    hoch=.030+.022*hin; br=.016+.034*hin**1.2; lang=.040+.150*hin**2.2
    for t in np.linspace(0,1,8): R.append(polar(K,E,th,y0+hoch*t,.002+.006*t))
    top=R[-1]; aus=nrm(top-np.stack([np.zeros(n)+c[0],top[:,1],np.zeros(n)+c[2]],1))
    for a in np.linspace(0,np.pi,9)[1:]: R.append(top+aus*(br*(1-np.cos(a))/2)[:,None]+np.array([0,1.,0])*(br*.42*np.sin(a))[:,None])
    k=R[-1]
    for t in np.linspace(0,1,17)[1:]:
        y=top[:,1]-lang*t; dick=(.012+.020*hin)*(np.sin(np.pi*min(1,.25+.75*(1-t)**.8))*.8+.2); q=polar(K,E,th,y,dick); rq=np.hypot(q[:,0]-c[0],q[:,2]-c[2]); g=k-np.array([0,1.,0])*(lang*t)[:,None]; rg=np.hypot(g[:,0]-c[0],g[:,2]-c[2]); m=np.clip(t*1.6,0,1); R.append(np.where((rg<rq)[:,None],q,g*(1-m)+q*m))
    P=np.stack(R); rad=np.hypot(P[...,0]-c[0],P[...,2]-c[2])
    for j in range(17,len(P)): z=np.minimum(rad[j],rad[j-1]+.0065); f=z/np.maximum(rad[j],1e-6); P[j,:,0]=c[0]+(P[j,:,0]-c[0])*f; P[j,:,2]=c[2]+(P[j,:,2]-c[2])*f; rad[j]=z
    for _ in range(6): a_=f32(P[8:].reshape(-1,3)); d_=np.zeros(len(a_),np.float32); g_=np.zeros((len(a_),3),np.float32); L.probe(P_(E),P_(K.o),Fl(K.h),P_(i32(K.n)),P_(a_),len(a_),P_(d_),P_(g_)); P[8:]+=(nrm(g_)*np.maximum(.006-d_,0)[:,None]).reshape(P[8:].shape)
    V,F=gitter(P); i=np.repeat(np.arange(len(R))/(len(R)-1),n); hi=np.tile(hin,len(R)); rng=np.random.default_rng(seed); halt=np.where(i<.12,.5,np.where(i>.97,.12,.012)); halt=np.maximum(halt,np.where(hi<.02,.4,0))
    X=simuliere(V,F,K,E,np.full(len(V),.05),.04+.09*hi*(i>.3),np.tile([0,1.,0],(len(V),1)),halt,dick=.004,biege=8e-7,schritte=110); return aussen(K,taubin(X,F,2),F,(np.arange(len(X))>20*n)&(hi>.5))
def schuhe(K,art='sneaker'):
    """Schuh aus der Fussform: Zehen glaetten, Sohle darunter. liefert linke+rechte Seite"""
    h=.0025; an=K.G['LeftFoot']; ze=K.G['LeftToe_End'] if 'LeftToe_End' in K.G else K.G['LeftToeBase>']; g=mh.GR['body']; fu=K.v[g]; fu=fu[(fu[:,0]>0)&(fu[:,1]<.05)]; lo=fu.min(0); hi=fu.max(0); o=f32([lo[0]-.04,-.055,lo[2]-.04]); hoch=dict(sneaker=.115,halb=.085,stiefel=.215,flach=.075,lauf=.10)[art]; n=[int((hi[0]-lo[0]+.08)/h)+1,int((hoch+.09)/h)+1,int((hi[2]-lo[2]+.09)/h)+1]; D=np.zeros(n,np.float32); tr=np.zeros(n,np.int32); L.feld(P_(K.v),P_(K.T),len(K.T),P_(o),Fl(h),*n,Fl(.007),Fl(.06),P_(D),P_(tr)); 
    x=o[0]+np.arange(n[0])*h; y=o[1]+np.arange(n[1])*h; z=o[2]+np.arange(n[2])*h; X,Y,Z=np.meshgrid(x,y,z,indexing='ij',sparse=True); t=(z-lo[2])/(hi[2]-lo[2])
    # Zehen zusammenfassen: stark geglaettet und aufgeweitet (schliessen)
    A=schmoos(D,(4.5,3.5,4.5)); dick=tab(t,[0,.35,.7,1],[.0055,.0055,.0075,.0085]); O=A-dick[None,None,:].astype(np.float32); O=schmoos(np.maximum(schmoos(O-.012,1.5)+.012,O-.002),1.2) if False else O
    # Spitze runder und hoeher
    tief=.0; O=np.where(Y<0,np.maximum(O,-Y-.004),O)
    sohle=dict(sneaker=.026,halb=.020,stiefel=.026,flach=.012,lauf=.030)[art]; ueber=dict(sneaker=.010,halb=.004,stiefel=.006,flach=.003,lauf=.012)[art]
    j=int((.014-o[1])/h); umr=O[:,max(0,int((.004-o[1])/h)):int((.034-o[1])/h),:].min(1); umr=schmoos(umr,2.0)-{'sneaker':.0035,'halb':.003,'stiefel':.004,'flach':.001,'lauf':.005}[art]
    absatz=dict(halb=.008,stiefel=.009).get(art,0); unten=-sohle-0*z; spr=.010*sm(.72,1.02,t)+ (0 if not absatz else .0); unten=unten+spr      # Spitze hebt leicht ab
    if absatz: unten=unten+absatz*sm(.36,.38,t)*(1-sm(.60,.75,t)*.25)
    So=np.maximum(umr[:,None,:],np.maximum(unten[None,None,:]-Y,Y-ueber-(.004*sm(.8,1,t))[None,None,:])); 
    if art=='lauf': So=np.maximum(umr[:,None,:]-.003*np.sin(np.clip((Y+sohle)/(sohle+ueber),0,1)*np.pi),np.maximum(unten[None,None,:]-Y,Y-ueber-(.010*(1-sm(0,.4,t)))[None,None,:]))
    ob=O.copy()
    s0=schmoos(So.astype(np.float32),.8); E=np.minimum(ob,s0); V,F,_,_=marching_cubes(E.astype(np.float32),0,step_size=1,spacing=(h,)*3); V=V+o; F=F[:,::-1].copy(); tt=(V[:,2]-lo[2])/(hi[2]-lo[2])
    ran=dict(sneaker=tab(tt,[0,.12,.30,.48,.6],[.105,.098,.082,.088,.095]),halb=tab(tt,[0,.12,.30,.48,.6],[.078,.070,.060,.074,.085]),stiefel=np.full(len(V),.19),flach=tab(tt,[0,.12,.3,.45,.62,.70,.8],[.066,.060,.046,.036,.030,.030,.05]),lauf=tab(tt,[0,.10,.30,.48,.6],[.098,.088,.072,.082,.09]))[art]
    f=ran-V[:,1]; V,F=schneide(V,F,f); teil=np.where(V[:,1]<ueber+.0005,1,0)*(np.array(True)); V=taubin(V,F,1); V2=V*[-1,1,1]; return np.concatenate([V,V2]),np.concatenate([F,F[:,::-1]+len(V)]),dict(art=art,ueber=ueber,sohle=sohle,lo=lo,hi=hi)
def aussen(K,V,F,w=None):
    """Flaechen so drehen, dass sie vom Koerper weg zeigen; w: nur diese Ecken zaehlen"""
    V=np.asarray(V,float); q=f32(V); g=np.zeros((len(V),3),np.float32); d=np.zeros(len(V),np.float32); L.probe(P_(K.Dk),P_(K.o),Fl(K.h),P_(i32(K.n)),P_(q),len(q),P_(d),P_(g)); x=(nrm(g)*ecknormal(V,F)).sum(1); return V,(F if (x if w is None else x[w]).mean()>0 else np.asarray(F)[:,::-1].copy())
def an_netz(V,F,P,off,maxd=.06,richt=None):
    """Punkte auf die Netzflaeche legen, off Meter darueber"""
    N=ecknormal(V,F); FN=nrm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])); s=P.shape; q=f32(P.reshape(-1,3)); t=np.zeros(len(q),np.int32); b=np.zeros((len(q),3),np.float32); L.nahe(P_(f32(V)),P_(i32(F)),len(F),P_(f32(FN)),P_(q),P_(f32(richt.reshape(-1,3))) if richt is not None else None,len(q),Fl(.012),Fl(maxd),P_(t),P_(b)); ok=t>=0; i=F[np.maximum(t,0)]; x=(V[i]*b[...,None]).sum(1); n=nrm((N[i]*b[...,None]).sum(1)); o=np.broadcast_to(off,s[:-1]).reshape(-1)[:,None]; return np.where(ok[:,None],x+n*o,q).reshape(s),np.where(ok[:,None],n,0).reshape(s)
def ueberziehen(K,V,F,C,d,w,off,reihen=7,rollen=.004,dick=.0035):
    """Streifen, der an der Linie C umschlaegt und mit Breite w in Richtung d auf dem Stoff liegt (Revers, Kragen)"""
    R=[]; n=len(C); 
    for t in np.linspace(0,1,reihen): R.append(C+d*(w*t)[:,None])
    P=np.stack(R); Q,N=an_netz(V,F,P,off); t=np.linspace(0,1,reihen)[:,None,None]; Q=Q+N*(rollen*np.exp(-((t-.10)/.16)**2)); rnd=Q[0]-N[0]*(off+.002); A=np.concatenate([rnd[None],Q,(Q[-1]-N[-1]*(off+.001))[None]]); return gitter(A)
def revers(K,V,F,linie,offen,yk,breite=.080,hinten=.055,kerbe=True,off=.0045,m=64,stehend=0.):
    """Revers + Kragen eines Sakkos/Mantels, beide Seiten"""
    c=K.G['Neck']; hd=K.G['Head']; yn=np.interp(.62,np.r_[linie[0],np.pi],np.r_[linie[1],linie[1][0]]); aus=[]
    for s in(1,-1):
        y=np.linspace(yk,yn+.004,m//2); zf=np.full(len(y),c[2]+.22); Pf=np.stack([s*(offen(y)+.001),y,zf],1); 
        # vorn von vorne auf den Stoff werfen
        Pf=strahl(V,F,Pf,[0,0,-1.]); th=np.linspace(.55,np.pi,m//2)*s; yl=np.interp(th,np.r_[linie[0],np.pi],np.r_[linie[1],linie[1][0]]); P0=np.stack([c[0]+np.sin(th)*.085,yl-.002,c[2]-.0+np.cos(th)*.085],1); Pn,_=an_netz(V,F,P0,0.,maxd=.12)
        C=np.concatenate([Pf[:-3],Pn[3:]]); C[1:-1]=(C[:-2]+C[1:-1]*2+C[2:])/4; C[1:-1]=(C[:-2]+C[1:-1]*2+C[2:])/4; l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; lv=l[len(Pf)-3]; u=np.linspace(0,l[-1],m); C=np.stack([np.interp(u,l,C[:,q]) for q in range(3)],1); f=u/lv
        rausw=np.array([s*1.,0,0]); vorn=np.clip(1.25-f,0,1); r=nrm(C-np.array([c[0],0,c[2]])*[1,0,1]-np.stack([np.zeros(m),C[:,1],np.zeros(m)],1)); d=nrm(np.where((f<1)[:,None],rausw+np.array([0,.32,0])*sm(.2,.8,f)[:,None],r*.75+np.array([0,-.65,0])))
        d=np.stack([gaussian_filter(d[:,q],2.5,mode='nearest') for q in range(3)],1); d=nrm(d)
        w=np.where(f<.72,breite*np.clip(f/.72,0,1)**.62,0); 
        if kerbe: w=np.where((f>=.72)&(f<.78),breite*.52,w); w=np.where(f>=.78,breite*.80+(hinten-breite*.80)*sm(.78,1.5,f),w)
        else: w=np.where(f>=.72,breite+(hinten-breite)*sm(.72,1.6,f),w)
        a=ueberziehen(K,V,F,C,d,np.maximum(w,.006),off); aus.append(aussen(K,a[0],a[1],np.arange(len(a[0]))>2*m))
    return zusammen(aus)
def strahl(V,F,P,r):
    import trimesh; m=trimesh.Trimesh(V,F,process=False); r=np.broadcast_to(np.asarray(r,float),P.shape); loc,ir,_=m.ray.intersects_location(P,r,multiple_hits=False); Q=P.copy(); Q[ir]=loc; fehl=np.ones(len(P),bool); fehl[ir]=False
    if fehl.any():
        g=np.where(~fehl)[0]
        for i in np.where(fehl)[0]: Q[i,2]=Q[g[np.argmin(abs(g-i))],2]
    return Q
def zusammen(L_):
    V=[];F=[];n=0
    for v,f in L_: V.append(np.asarray(v,float)); F.append(np.asarray(f)+n); n+=len(v)
    return np.concatenate(V),np.concatenate(F)
def krawatte(K,V,F,linie,unten,breit=.040):
    c=K.G['Neck']; y0=float(np.interp(0,linie[0],linie[1])); n=26; y=np.linspace(y0+.012,unten,n); w=np.interp(np.arange(n),[0,3,4,n-1],[.019,.013,.012,breit]); m=9; u=np.linspace(-1,1,m); P=np.stack([np.stack([u*w[i],np.full(m,y[i]),np.full(m,c[2]+.25)],1) for i in range(n)]); Q=strahl(V,F,P.reshape(-1,3),[0,0,-1.]).reshape(P.shape); z=gaussian_filter(Q[...,2].max(1),1.2); dick=np.interp(np.arange(n),[0,2,3.5,5,n-1],[.012,.014,.012,.006,.006]); Q[...,2]=z[:,None]+dick[:,None]*(1-.55*np.abs(u)**2.5)[None]+.0; Q[...,2]=np.maximum(Q[...,2],P[...,2]*0+z[:,None]-.004); V2,F2=gitter(Q[::-1]); return V2,F2
def knopf(orte,normalen,r=.0095,d=.0035,n=10):
    L_=[]
    for p,a in zip(orte,normalen):
        a=a/np.linalg.norm(a); x=nrm(np.cross([0,1,0.],a)); y=np.cross(a,x); w=np.linspace(0,2*np.pi,n,endpoint=False); k=np.cos(w)[:,None]*x+np.sin(w)[:,None]*y; V=np.concatenate([p+k*r,p+k*r*.86+a*d,[p+a*d*.7]]); i=np.arange(n); j=(i+1)%n; F=np.concatenate([np.stack([i,j,j+n],1),np.stack([i,j+n,i+n],1),np.stack([i+n,j+n,np.full(n,2*n)],1)]); L_.append((V,F))
    return zusammen(L_)
def ausduennen(V,F,behalt):
    F=F[behalt[F].any(1)]; u,i=np.unique(F,return_inverse=True); return V[u],i.reshape(-1,3)
def innen_sichtbar(K,V,offen,linie,saum_ob,aermel_ob,rand=.040,hals_ab=.06,ganz_arm=False):
    y=V[:,1]; r,ab,_=K.armlage(V); wa=map_coordinates(K.armf,((V-K.o)/K.h).T,order=1); arm=(wa>.5)|((ab<.09)&(r>.12)); vorn=(V[:,2]>K.G['Spine1'][2])&(np.abs(V[:,0])<(offen(y) if offen is not None else 0)+rand) if offen is not None else np.zeros(len(V),bool); c=K.G['Neck']; hals=(np.interp(np.arctan2(V[:,0],V[:,2]-c[2]),np.r_[linie[0],np.pi],np.r_[linie[1],linie[1][0]])-y<hals_ab)&(np.hypot(V[:,0],V[:,2]-c[2])<.17); return np.where(arm,(r>aermel_ob-.05) if not ganz_arm else r>aermel_ob-.045,vorn|hals|(y<saum_ob+.05))
