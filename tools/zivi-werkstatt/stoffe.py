from figur import *
ART=dict(mika=dict(oben='hoodie',hose='jeans',schuh='sneaker'),lena=dict(oben='sakko',innen='shirt',hose='chino',schuh='halb'),otto=dict(oben='strick',innen='hemd',hose='chino',schuh='halb'),yuna=dict(oben='shirt',hose='jeans',schuh='sneaker'),viktor=dict(oben='sakko',innen='hemd',hose='anzug',schuh='halb'),rosa=dict(oben='mantel',innen='strick',hose='chino',schuh='stiefel'),bruno=dict(oben='karo',innen='shirt',hose='jeans',schuh='stiefel'),amara=dict(oben='kleid',schuh='flach'))
gl=lambda d,s: np.exp(-(d/s)**2)
def rippe(t,b): return .5+.5*np.cos(t/b*2*np.pi)
def raender(K,s):
    """Randpunkte des Kleidungsstuecks, sortiert: aermel, saum, hals/vorn -> Abstandssucher"""
    F,V=s['Fh'],s['Vh']; e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,c=np.unique(e,axis=0,return_counts=True); u=u[c==1]; P=(V[u[:,0]]+V[u[:,1]])/2; t=nrm(V[u[:,1]]-V[u[:,0]]); r,ab,_=K.armlage(P); arm=(map_coordinates(K.armf,((P-K.o)/K.h).T,order=1)>.5)&(r>.06); wa=np.abs(t[:,1])<.75; tief=(P[:,1]<K.huefte+.10)&~arm&wa; rest=~arm&~tief
    def f(m): return (lambda p: cKDTree(P[m]).query(p)[0]) if m.sum()>3 else (lambda p: np.full(len(p),9.))
    return dict(arm=f(arm),saum=f(tief),vorn=f(rest),alle=f(np.ones(len(P),bool)))
class Mal:
    """sammelt Helligkeit (n,3) und Relief (n) fuer ein Kleidungsstueck"""
    def __init__(s,K,o,grund): s.K=K; s.p=o.p; s.C=np.full((len(o.p),3),grund,float); s.H=np.zeros(len(o.p))
    def mal(s,f): s.C*=np.asarray(f)[:,None]
    def naht(s,d,gilt,stich=.0042,tief=.0006,stiche=True):
        g=np.asarray(gilt,float); a=gl(d,.0011)*g; s.H-=tief*a; s.mal(1-.30*a); 
        if stiche:
            for q in(-stich,stich) if stich else (): t=gl(d-q,.0008)*g; s.H+=.00016*t; s.mal(1+.10*t)
    def linie(s,d,gilt,tief=.0005,dunkel=.25,b=.0012): a=gl(d,b)*np.asarray(gilt,float); s.H-=tief*a; s.mal(1-dunkel*a)
    def farbe(s,c,g): g=np.clip(np.asarray(g,float),0,1)[:,None]; s.C=s.C*(1-g)+np.asarray(c,float)*g
def oberteil_malen(K,o,art,M,linie,name,ra):
    m=Mal(K,o,.74); p=o.p; x,y,z=p.T; ax=np.abs(x); r,ab,_=K.armlage(p); da,ds,dv=ra['arm'](p),ra['saum'](p),ra['vorn'](p); wa=map_coordinates(K.armf,((p-K.o)/K.h).T,order=1); arm=wa>.5; c=K.G['Neck']; th=np.arctan2(x,z-c[2]); hl=np.interp(th,np.r_[linie[0],np.pi],np.r_[linie[1],linie[1][0]])-y if linie is not None else np.full(len(p),9.); sz=K.G['LeftArm'][2]; vorn=z>K.G['Spine1'][2]+.01; rumpf=~arm; zm=K.G['Spine'][2]+.01; ach=K.schulter-.115; saum=y-ds; ael=r+da; hl=np.where((hl<.09)&(dv<.09),dv,hl); n1=rauschen(p,60,1,3); n2=rauschen(p,260,2,2); m.mal(1+.014*n1+.03*n2)
    um=np.arctan2(x,z-zm)*.16; armw=np.arctan2(z-sz,(p@np.array([0,1.,0])*0+y)-(K.schulter-r*.70))*.045
    m.naht(z-sz-.004,rumpf&(y>K.schulter-.035)&(ax>.055),stich=.004)
    m.naht(z-zm,rumpf&(y<ach)&(ax>.08),stich=0,stiche=False)
    m.naht(ax-K.G['LeftArm'][0]-.006,(y>ach-.012),stich=.004 if art in('shirt','hoodie','karo','kleid') else 0,stiche=art in('shirt','hoodie','karo','kleid'))
    if art in('shirt','kleid'):
        m.linie(hl-.016,rumpf&(y>ach),dunkel=.22); m.linie(hl-.020,rumpf&(y>ach),dunkel=.10,tief=.0002)
        for d in(.017,.021): m.linie(y-saum-d,rumpf,dunkel=.14,tief=.0003); m.linie(ael-r-d,arm,dunkel=.14,tief=.0003)
    if art=='shirt' and name=='yuna':    # eigener Aufdruck: Kreis mit Wellen
        cx,cy=0,K.G['Spine2'][1]+.015; q=np.hypot(x-cx,y-cy); k=vorn&rumpf&(q<.062); w=np.sin((y-cy)*150+np.sin(x*60)*1.1); f=vorn*rumpf*sm(.063,.0605,q)*np.maximum(sm(-.10,.10,w),sm(.0545,.0565,q)); m.farbe([.20,.22,.30],f*.88)
    if art=='kleid':
        z1=zelle(p,38,3); m.farbe([1.,1.,.98],sm(.19,.155,z1)*.95); m.farbe([.72,.72,.70],sm(.055,.035,z1)*.6); tb=K.huefte+.155; m.linie(y-tb,rumpf,dunkel=.3,tief=.0008); m.linie(y-tb+.022,rumpf,dunkel=.2,tief=.0005)
    if art=='hoodie':
        bd=rumpf&(y<saum+.052); cu=arm&(r>ael-.055); m.H+=.0009*rippe(um,.0065)*bd+.0008*rippe(armw,.0060)*cu; m.mal(1-.16*(1-rippe(um,.0065))*bd-.16*(1-rippe(armw,.006))*cu); m.naht(y-saum-.054,rumpf); m.naht(r-ael+.057,arm)
        ty=saum+.075; tw=.128-.030*np.clip((y-ty-.05)/.10,0,1); ta=vorn&rumpf&(y>ty-.02); d=np.minimum(np.minimum(y-ty,ty+.165-y),tw-ax); m.H+=.0022*sm(-.002,.002,d)*ta; m.linie(d,ta,dunkel=.35,tief=.0008); m.linie(d-.006,ta,dunkel=.10,tief=.0002); m.mal(1-.16*gl(d+.004,.006)*ta)
        for s in(-1,1): k=vorn&(y<K.hals-.055)&(y>K.hals-.20); d=np.abs(x-s*(.030+.004*np.sin(y*40))); m.farbe([.95,.92,.80],sm(.0042,.0028,d)*k); m.H+=.0024*np.sqrt(np.clip(1-(d/.0042)**2,0,1))*k; m.mal(1-.25*gl(d-.006,.003)*k); e=np.hypot(x-s*.030,y-K.hals+.052); m.farbe([.70,.68,.60],sm(.0065,.005,e)*vorn)
    if art=='strick':
        zo=um if True else 0; zz=((y+np.abs(((zo/.0075)%1)-.5)*.0075)/.0055)%1; bd=rumpf&(y<saum+.048); k=~bd; m.H+=.0007*np.sin(zz*np.pi)*k; m.mal(1-.24*(1-np.sin(zz*np.pi))*k); st=np.abs(((zo/.0075)%1)-.5)*2; m.mal(1-.20*sm(.72,1,st)*k); m.H+=.0010*rippe(um,.0068)*bd; m.mal(1-.22*(1-rippe(um,.0068))*bd); b=(hl<.024)&rumpf&(y>ach-.1) if name!='rosa' else (hl<.05); vd=np.where(vorn,ax-.070*np.clip((y-(c[1]-.17))/.17,0,3),9); kr=((vd<.022)&vorn&(y>c[1]-.20))|b if name=='otto' else b; m.H+=.0008*rippe(np.where(vorn,vd,hl),.006)*kr; m.mal(1-.14*kr)
        for s in(-1,1): d=np.abs(ax-.075); k=vorn&k&(d<.016)&(name=='otto'); m.H+=.0022*np.abs(np.sin(y*150+np.sign(x-s*.075)*1.2))*sm(.016,.010,d)*k; m.mal(1-.18*(1-np.abs(np.sin(y*150)))*k)
    if art in('sakko','mantel'):
        m.mal(1+.05*rauschen(p*[1,.25,1],420,6,1)); m.linie(x,(~vorn)&rumpf&(y<K.schulter),dunkel=.22); 
        for s in(1,): d=ax-(.075+.012*np.sin((y-K.huefte)*8)); m.linie(d,vorn&rumpf&(y<K.G['Spine2'][1]-.02)&(y>K.huefte+.05),dunkel=.20)
        ty=K.huefte+(.045 if art=='sakko' else .02); d=np.minimum(np.minimum(y-ty,ty+.048-y),np.minimum(ax-.062,.185-ax)); k=vorn&rumpf&(ax>.05); m.H+=.0020*sm(-.0015,.0015,d)*k; m.linie(d,k,dunkel=.30,tief=.0006); m.mal(1-.22*gl(y-ty+.004,.005)*k*(ax>.062)*(ax<.185)); m.linie(ty+.0505-y,k&(ax>.060)&(ax<.187),dunkel=.4,tief=.0008)
        if name=='viktor': by=K.G['Spine2'][1]-.005; d=np.minimum(np.minimum(y-by-(x-.10)*.12,by+.018+(x-.10)*.12-y),np.minimum(x-.062,.150-x)); m.H+=.0012*sm(-.001,.001,d)*(vorn&(x>0)); m.linie(d,vorn&(x>0),dunkel=.3); m.farbe([.95,.95,.97],sm(.0,.0015,np.minimum(np.minimum(y-by-.014,by+.030-y+(x-.10)*.25),np.minimum(x-.072,.140-x)))*(vorn&(x>0)))
        m.linie(ael-r-.022,arm,dunkel=.10,tief=.0002)
        for i in range(4): q=np.hypot(r-ael+.018+i*.014,z-(sz-.043+.012*0)); m.farbe([.16,.13,.11],sm(.0058,.0045,q)*arm*(z<sz)); m.H+=.0012*sm(.006,.004,q)*arm*(z<sz)
        m.linie(y-saum-.030,rumpf,dunkel=.08,tief=.0002)
    if art=='hemd':
        d=np.abs(x-.0); m.linie(d-.016,vorn&rumpf,dunkel=.18); m.linie(d-.013,vorn&rumpf,dunkel=.08,tief=.0002); yb=(y-(K.hals-.055))/.085; q=np.hypot(x,(yb-np.round(yb))*.085); k=vorn&rumpf&(yb<.2); m.farbe([.93,.92,.90],sm(.0058,.0050,q)*k); m.H+=.0010*sm(.0062,.0045,q)*k; m.mal(1-.30*gl(q-.0066,.0012)*k); m.farbe([.45,.43,.42],sm(.0014,.0008,q)*k); cu=arm&(r>ael-.062); m.naht(r-ael+.062,arm); m.linie(ael-r-.006,arm,dunkel=.10,tief=.0002); st=np.abs(np.sin(um/.006*np.pi)); m.mal(1-.10*sm(.90,1,st)*rumpf*(name=='otto')-.10*sm(.9,1,np.abs(np.sin(armw/.006*np.pi)))*arm*(name=='otto'))
    if art=='karo':
        u=np.where(arm,armw,um); v=np.where(arm,r,y); ba=lambda t,b,w: sm(w,w-.0012,np.abs(((t/b+.5)%1)-.5)*b); k1=ba(u,.052,.0125); k2=ba(v,.052,.0125); f=1-.42*k1-.42*k2+.10*k1*k2; f*=1-.16*ba(u+.026,.052,.0018)-.16*ba(v+.026,.052,.0018); m.C*=f[:,None]; m.farbe([.93,.88,.70],.55*np.maximum(ba(u+.018,.052,.0016),ba(v+.018,.052,.0016)))
        by=K.G['Spine2'][1]-.02; d=np.minimum(np.minimum(y-by+.055,by+.060-y),np.minimum(ax-.075,.170-ax)); k=vorn&rumpf&(ax>.06); m.H+=.0014*sm(-.0015,.0015,d)*k; m.linie(d,k,dunkel=.30); m.linie(by+.038-y,k&(d>0),dunkel=.22); q=np.hypot(ax-.1225,y-by-.046); m.farbe([.90,.88,.84],sm(.0058,.0048,q)*vorn); cu=arm&(r>ael-.058); m.naht(r-ael+.058,arm); m.linie(y-saum-.012,rumpf,dunkel=.15)
        m.linie(np.abs(ax-(OFFN[name](K)(y))-.030),vorn&rumpf&(y<K.hals-.06),dunkel=.18)
    return m
def hose_malen(K,o,art,M,name,ra):
    m=Mal(K,o,.72); p=o.p; x,y,z=p.T; ds=ra['saum'](p); ax=np.abs(x); G=K.G; B=M['bund']+0*y+z*.10; t=np.clip((G['LeftUpLeg'][1]-y)/(G['LeftUpLeg'][1]-G['LeftLeg'][1]),0,1); t2=np.clip((G['LeftLeg'][1]-y)/(G['LeftLeg'][1]-G['LeftFoot'][1]),0,1); mx=np.where(y>G['LeftLeg'][1],G['LeftUpLeg'][0]*(1-t)+G['LeftLeg'][0]*t,G['LeftLeg'][0]*(1-t2)+G['LeftFoot'][0]*t2); mz=np.where(y>G['LeftLeg'][1],G['LeftUpLeg'][2]*(1-t)+G['LeftLeg'][2]*t,G['LeftLeg'][2]*(1-t2)+G['LeftFoot'][2]*t2); vorn=z>mz; bein=y<K.schritt; aussen=ax>mx; hb=B-y
    n1=rauschen(p,55,1,3); n2=rauschen(p,300,2,2); m.mal(1+.022*n1+.045*n2); jeans=art=='jeans'; ds=np.where(y<K.knie,ds,9.); du=dict(jeans=1.,chino=.6,anzug=.25)[art]
    m.naht(z-mz,(aussen|(~bein&(ax>.07)))&(y<B-.045),stich=.004 if jeans else 0,stiche=jeans); m.naht(z-mz,bein&~aussen,stich=.004 if jeans else 0,stiche=jeans)
    m.naht(x,(y>K.schritt-.05)&(ax<.02)&(hb>.04),stich=.004); m.naht(hb-.042,np.ones(len(x),bool),stich=.0035); m.H+=.0012*sm(.044,.040,hb)
    # Schlitz und Taschen
    k=vorn&(hb>.04)&(hb<.20); fl=np.where(hb<.15,x-.034,np.hypot(np.maximum(x,0)/.034,(hb-.15)/.045)*.034-.034); m.linie(fl,k&(x>0),dunkel=.14*du+.05,tief=.0003); ta=np.hypot((ax-.175)/.095,(hb-.040)/.105)-1; m.linie(ta*.09,vorn&(hb>.04)&(ax<.18)&(hb<.16),dunkel=.35,tief=.0009,b=.0016); 
    if jeans: m.linie(ta*.09+.006,vorn&(hb>.04)&(ax<.18)&(hb<.16),dunkel=.12,tief=.0002)
    hi=~vorn&(y>K.schritt-.02); d=np.minimum(np.minimum(hb-.085,.215-hb-.18*np.abs(ax-.085)),.055-np.abs(ax-.085))
    if jeans: m.H+=.0016*sm(-.0015,.0015,d)*hi; m.linie(d,hi,dunkel=.32,tief=.0007); m.linie(d-.005,hi,dunkel=.12,tief=.0002)
    else: m.linie(hb-.105,hi&(np.abs(ax-.085)<.055),dunkel=.45,tief=.0010,b=.0018)
    if jeans:
        for s in(-.115,-.05,.05,.115): k=(np.abs(x-s)<.0055)&(hb<.048)&(hb>-.01)&vorn; m.H+=.0022*k; m.mal(1-.30*gl(np.abs(x-s)-.006,.0012)*(hb<.048)*vorn)
        aus=np.clip(gl(ax-mx,.045)*vorn*(gl(y-K.knie-.17,.17)+.8*gl(y-K.knie+.01,.055)),0,1.3)+.55*~vorn*gl(y-K.schritt-.07,.07)*gl(ax-.085,.05); m.mal(1+.30*aus*(1+.35*n2)); wh=np.sin((y-K.schritt)*110+(ax-mx)*38*np.sign(1)); m.mal(1+.10*np.clip(wh,0,1)*vorn*gl(y-K.schritt-.02,.055)); m.mal(1-.14*sm(.0,.10,K.knoechel+.05-y)); tw=np.sin((x+z)*1400+y*1400); m.mal(1+.035*tw)
        k=(hb<.030)&(hb>.012)&vorn; q=np.hypot(x-.004,hb-.021); m.farbe([.80,.66,.42],sm(.0085,.0070,q)*vorn); m.H+=.0020*sm(.009,.006,q)*vorn
        for s in(-1,1): q=np.hypot(ax-.128,hb-.062); m.farbe([.78,.62,.40],sm(.0040,.003,q)*vorn)
        for d_ in(.012,.016): m.linie(ds-d_,y<K.knie,dunkel=.12,tief=.0003)
    if art in('anzug','chino'): bf=np.abs(ax-mx); m.H+=.0016*gl(ax-mx,.004)*vorn*(y<K.schritt+.05)*(art=='anzug'); m.mal(1+.08*gl(ax-mx,.003)*vorn*(y<K.schritt)*(art=='anzug'))
    return m
def schuh_malen(K,o,M,name):
    m=Mal(K,o,.76); p=o.p; x,y,z=p.T; ax=np.abs(x); lo,hi=M['lo'],M['hi']; t=(z-lo[2])/(hi[2]-lo[2]); mx=(lo[0]+hi[0])/2-.004+.0*t; u=M['ueber']; so=y<u+.001; art=M['art']; n1=rauschen(p,80,1,3); m.mal(1+.02*n1); auf=~so; mitte=np.abs(ax-mx-.006*(1-t))
    if art in('sneaker','lauf'):
        m.farbe([.93,.90,.80],so); m.linie(y-u,np.ones(len(x),bool),dunkel=.45,tief=.0010,b=.0016); m.linie(y+M['sohle']*.45,so,dunkel=.10,tief=.0004); m.mal(1-.22*(so&(y<-M['sohle']+.006)))
        zk=auf&(t>.80); m.linie(t-.80-.25*mitte,auf,dunkel=.30,tief=.0007,b=.004); m.H+=.0008*(t>.80+.25*mitte)*auf
        la=auf&(t>.42)&(t<.76)&(mitte<.026); lz=(z/.0135)%1; k=sm(.17,.26,lz)*sm(.83,.74,lz)*sm(.024,.021,mitte); m.farbe([.95,.93,.81],la*k); m.H+=.0022*la*k; m.mal(1-.35*(la&~(k>.4))); m.linie(mitte-.028,auf&(t>.38)&(t<.78),dunkel=.30); s=auf&(t>.18)&(t<.62)&(mitte>.024); d=(y-.018)-(t-.18)*.10; m.farbe([.30,.31,.34],sm(.0085,.0070,np.abs(d-.012))*s*.85); m.linie(t-.20,auf&(y>.03),dunkel=.25,tief=.0006,b=.006); m.linie(y-.082,auf&(t<.4),dunkel=.2)
        qq=zelle(p,260,2); m.mal(1-.18*sm(.22,.12,qq)*(auf&(t>.84)&(mitte<.022)))
    elif art=='halb':
        m.farbe([.18,.13,.10],so); m.linie(y-u,np.ones(len(x),bool),dunkel=.5,tief=.0010,b=.0016); m.mal(1+.30*gl(t-.88,.10)*auf); m.linie(t-.74-.9*mitte**1.*0-.6*mitte,auf,dunkel=.35,tief=.0006,b=.005); 
        la=auf&(t>.50)&(t<.70)&(mitte<.017); lz=(z/.0125)%1; k=sm(.25,.35,lz)*sm(.75,.65,lz); m.farbe([.10,.08,.07],la*k*.9); m.H+=.0016*la*k; m.linie(mitte-.020,auf&(t>.46)&(t<.72),dunkel=.35)
    elif art=='stiefel':
        m.farbe([.16,.12,.09],so); m.linie(y-u,np.ones(len(x),bool),dunkel=.5,tief=.0010,b=.0016); la=auf&(mitte<.020)&(((t>.42)&(t<.74)&(y<.10))|((y>.08)&(z>lo[2]+.075))); lz=((z+y*1.2)/.018)%1; k=sm(.28,.40,lz)*sm(.72,.60,lz); m.farbe([.72,.60,.38],la*k*.9); m.H+=.0020*la*k; m.linie(mitte-.023,auf&(t>.40),dunkel=.30); m.linie(t-.78-.4*mitte,auf&(y<.09),dunkel=.32,tief=.0006,b=.005); m.mal(1+.14*n1*auf); m.linie(y-.172,auf,dunkel=.25)
    else:
        m.farbe([.20,.15,.11],so); m.linie(y-u,np.ones(len(x),bool),dunkel=.4,b=.0016); q=np.hypot(ax-mx,(z-(lo[2]+(hi[2]-lo[2])*.80))); m.farbe([.92,.80,.45],sm(.011,.009,q)*(q>.006)*auf); 
    return m
OFFN={}
