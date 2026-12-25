from stoffe import *
import outfits; OFFN.update(outfits.OFF)
ZT=dict(oben=2500,hose=1500,schuh=1100,innen=520,kragen=380,revers=460,kapuze=760,krawatte=130,knopf=999)
def baue(name,B=1024,BH=512,vorschau=True):
    t0=time.time(); K=Koerper(name); D,M=pickle.load(open(LAGER+name+'.pkl','rb')); 
    if 'linie' not in M.get('oben',{}): raise Exception('Kleidung neu bauen')
    huelle_=np.minimum(K.D,9) ; bpy.ops.wm.read_factory_settings(use_empty=True)
    # Haare: auf Schultern und Kleidung liegend
    sf=np.zeros(K.n,np.float32); tr=np.zeros(K.n,np.int32); V,F=zusammen([D[k] for k in('oben','kapuze','kragen','revers') if k in D]); T=i32(F); L.feld(P_(f32(V)),P_(T),len(T),P_(K.o),Fl(K.h),*K.n,Fl(.0105),Fl(.05),P_(sf),P_(tr)); (hV,hF,hN,hU),m=frisur(K,name,E=np.abs(sf)-.003); print('Haare',len(hF),'%.0fs'%(time.time()-t0),flush=True)
    A=ART[name]; ag=K.armmasse()[1]
    # ---- Kleidung: ausduennen, Saum, UV gemeinsam
    st=[]; 
    for k in('oben','revers','kapuze','knopf','innen','kragen','krawatte','hose','schuh'):
        if k not in D: continue
        Vh,Fh=np.asarray(D[k][0],float),np.asarray(D[k][1]); z=ZT[k]*(1.12 if name in('rosa','amara') and k=='oben' else 1); 
        if k=='hose':   # unter dem Oberteil verschwindet der Bund
            so=M['oben']['saum']; w=Vh[Fh][:,:,1].min(1)<so+.045 if name not in('lena','viktor','rosa','bruno') else Vh[Fh][:,:,1].min(1)<99; u,i=np.unique(Fh[w],return_inverse=True); Vh,Fh=Vh[u],i.reshape(-1,3)
        Vl,Fl_,_=blender_netz(Vh,Fh,z) if len(Fh)>z else (Vh,Fh,None); lippe=np.zeros(len(Fl_),bool)
        if k in('oben','hose','innen'): Vl,Fl_,lippe=saumlippe(Vl,Fl_,.022 if k!='innen' else .012)
        if k=='schuh': Vl,Fl_,lippe=saumlippe(Vl,Fl_,.016,.002)
        vm,q,l=inseln(Vl,Fl_); st.append(dict(k=k,Vh=Vh,Fh=Fh,V=Vl,T=vm,U=q,l=l,lippe=lippe))
    n=0; ll=[]; VV=[]; TT=[]; UU=[]; di=[]
    for s in st: d={'schuh':1.35,'kragen':1.25,'krawatte':1.2,'knopf':.8,'revers':1.1,'innen':.9}.get(s['k'],1.); VV.append(s['V']); TT.append(s['T']+n); UU.append(s['U']); ll.append(s['l']+(max(x.max() for x in ll)+1 if ll else 0)); di.append(np.where(s['lippe'],d*.5,d)); n+=len(s['V'])
    Q,ms=lege(np.concatenate(VV),np.concatenate(TT),np.concatenate(UU),np.concatenate(ll),.996,.996,.002,.002,np.concatenate(di)); i=0
    for s in st: s['U']=Q[i:i+len(s['T'])]; i+=len(s['T'])
    print('Kleidung UV: %.2f mm je Punkt'%(1000/ms/B),[(s['k'],len(s['T'])) for s in st],'%.0fs'%(time.time()-t0),flush=True)
    stile=dict(mika=dict(stirn=.052,nacken=-.055),lena=dict(stirn=.060),otto=dict(stirn=.066,geheim=1.),yuna=dict(stirn=.058),viktor=dict(stirn=.064,geheim=.35),rosa=dict(stirn=.060,nacken=-.062),bruno=dict(stirn=.056,geheim=.12),amara=dict(stirn=.057,nacken=-.066))[name]; fh=haaransatz(K,m,**stile); 
    if name=='otto': f0=fh; fh=lambda p: f0(p)*(1-1.*sm(.040,.056,p[:,1]-m['auge'][1])*sm(-.062,-.040,p[:,2]-m['mitte'][2]))
    kap=kappe(K,m,fh,.006); szene=trimesh.Trimesh(*zusammen([(s['Vh'],s['Fh']) for s in st]+[(K.v-K.N*.014*(np.arange(len(K.v))<len(K.v))[:,None],K.T)]),process=False); szH=trimesh.Trimesh(*zusammen([(s['Vh'],s['Fh']) for s in st]+[(K.v,K.T),kap[:2]]),process=False)
    CK=np.full((B,B,3),110,np.uint8); NK=np.full((B,B,3),(128,128,255),np.uint8); maske_=np.zeros((B,B),bool); teile=[]; wq={}
    for s in st:
        k=s['k']; Nl=ecknormal(s['V'],s['T']); o=Ofen(s['V'],s['T'],s['U'],B,s['Vh'],s['Fh'],Nl); li=s['lippe'][o.I]; ao=o.verdeckung(szene,44 if k in('oben','hose') else 28,weit=.16,ab=.0035,glatt=1.8); ao=np.where(li,.80,ao); lin=M['oben'].get('linie')
        if k in('oben','revers','kapuze'): art=A['oben']; mm=oberteil_malen(K,o,art if k=='oben' else ('strick0' if art=='strick' else art+'0'),M['oben'],lin if k=='oben' else None,name,raender(K,s)) if k=='oben' else None
        if k=='revers': mm=Mal(K,o,.74); mm.mal(1+.014*rauschen(o.p,60,1,3)+.03*rauschen(o.p,260,2,2))
        if k=='kapuze': mm=Mal(K,o,.74); mm.mal(1+.014*rauschen(o.p,60,1,3)+.03*rauschen(o.p,260,2,2))
        if k=='knopf': mm=Mal(K,o,.7); mm.farbe([.17,.13,.10] if name=='viktor' else [.24,.14,.08],np.ones(len(o.p)))
        if k=='innen': mm=oberteil_malen(K,o,A['innen'],M['innen'],M['innen']['linie'],name,raender(K,s))
        if k=='kragen': mm=Mal(K,o,.76); mm.mal(1+.03*rauschen(o.p,60,1,3)); r_=np.arange(len(o.m))
        if k=='krawatte': mm=Mal(K,o,.7); q=(o.p[:,0]+o.p[:,1])/.022; mm.farbe([.50,.10,.12],np.ones(len(o.p))); mm.farbe([.80,.66,.45],sm(.10,.07,np.abs((q%1)-.5))*.9)
        if k=='hose': mm=hose_malen(K,o,A['hose'],M['hose'],name,raender(K,s))
        if k=='schuh': mm=schuh_malen(K,o,M['schuh'],name)
        # Rand des Kragens/Revers: feine Steppnaht ueber die Kantennaehe
        if k in('kragen','revers'):
            e=np.sort(np.concatenate([s['Fh'][:,[0,1]],s['Fh'][:,[1,2]],s['Fh'][:,[2,0]]]),1); u,c_=np.unique(e,axis=0,return_counts=True); rv=np.unique(u[c_==1]); d,_=cKDTree(s['Vh'][rv]).query(o.p); mm.linie(d-.006,np.ones(len(d),bool),dunkel=.12,tief=.0003,b=.001)
        falte=np.clip((o.hoch*o.n).sum(1),0,1); licht=1+.10*(o.hoch[:,1]-o.n[:,1]); C=np.clip(mm.C*((.42+.58*np.clip(ao,0,1)**1.1)*(.70+.30*falte**4)*licht)[:,None],0,1); C[li]*=.80
        b=o.bild(C); nb=o.normalkarte(np.where(li,0,mm.H)); g=np.zeros(B*B,np.uint8); g[o.m]=1; g=cv2.dilate(g.reshape(B,B),np.ones((13,13),np.uint8))>0; frei=g&~maske_; ex=np.zeros(B*B,bool); ex[o.m]=True; ex=ex.reshape(B,B); w=ex|frei; CK[w]=b[w]; NK[w]=nb[w]; maske_|=ex
        W=gewichte(K,s['V'],s['T'],dict(oben=3,hose=2,revers=2,kapuze=3).get(k,1)); 
        if k in('oben','revers') and name in('rosa','amara'): W2=gewichte(K,s['V'],s['T'],26); u=sm(K.schritt+.12,K.schritt-.04,s['V'][:,1])[:,None]; W=W*(1-u)+W2*u
        vi,uv,T=trenne(s['V'],s['T'],s['U'],Nl); s.update(aus=dict(V=s['V'][vi],N=Nl[vi],U=uv,T=T,W=W[vi])); 
    print('Kleidung gebacken %.0fs'%(time.time()-t0),flush=True)
    # ---- Haut
    HB=B; hv,ht,hu,nk=haut_netz(K,D,m,4300 if name!='amara' else 4900,M); Nl=np.zeros_like(hv,dtype=np.float32); t=np.zeros(len(hv),np.int32); b=np.zeros((len(hv),3),np.float32); FN=nrm(np.cross(K.v[K.T[:,1]]-K.v[K.T[:,0]],K.v[K.T[:,2]]-K.v[K.T[:,0]])); L.nahe(P_(K.v),P_(K.T),len(K.T),P_(f32(FN)),P_(f32(hv)),None,len(hv),Fl(.02),Fl(.05),P_(t),P_(b)); Nl=nrm((K.N[K.T[t]]*b[...,None]).sum(1)).astype(np.float32)
    eV,eT,eU=auge_uv(K,m); q0=np.array([.664,.925]); qs=.073; o=Ofen(hv,ht,hu,HB,K.v,K.T,Nl); ao=o.verdeckung(szH,40,weit=.10,ab=.0012,glatt=1.4); bas=mh.BASIS; g_=bas['fg']==0; tq=bas['ft'][g_]; Tuv=np.concatenate([tq[:,[0,1,2]],tq[:,[0,2,3]]]); Tq=np.concatenate([K.fq[:,[0,1,2]],K.fq[:,[0,2,3]]]); keep=(Tq[:,0]!=Tq[:,1])&(Tq[:,1]!=Tq[:,2])&(Tq[:,0]!=Tq[:,2]); uvT=bas['vt'][Tuv[keep]].copy(); uvT[...,1]=1-uvT[...,1]; rt=np.maximum(o.ht,0); mhuv=(uvT[rt]*o.hb[...,None]).sum(1)
    C,H=haut_malen(K,o,m,name,ao,fh,mhuv); SK=o.bild(C,tuple(int(x*.8) for x in AUSS[name]['haut'])); SN=o.normalkarte(H); e=int(qs*HB); y0,x0=int(q0[1]*HB),int(q0[0]*HB); SK[y0:y0+e,x0:x0+e]=augenbild(e,AUSS[name]['iris']); SN[y0-2:y0+e+2,x0-2:x0+e+2]=(128,128,255)
    vi,uv,T=trenne(hv,ht,hu,Nl); W=gewichte(K,hv); body=dict(name='Body',V=hv[vi],N=Nl[vi],U=uv,T=T,W=W[vi],mat=0); eW=np.zeros((len(eV),len(S.KN))); eW[:,S.KN.index('Head')]=1; eN=ecknormal(eV,eT); eyes=dict(name='Eyes',V=eV,N=eN,U=q0+eU*qs,T=eT,W=eW,mat=1)
    print('Haut gebacken',len(ht),'%.0fs'%(time.time()-t0),flush=True)
    # ---- Haare: Lage faerben (innen dunkler) steckt in der Textur; Gewichte: Kopf, lange Spitzen folgen Hals und Schultern
    hW=np.zeros((len(hV),len(S.KN))); hW[:,S.KN.index('Head')]=1; tief=sm(m['kinn']+.005,K.G['Neck'][1]-.03,hV[:,1])[:,None]*.75
    if tief.max()>.01: hW=hW*(1-tief)+gewichte(K,hV)*tief
    hair=dict(name='Hair',V=hV,N=nrm(hN),U=hU,T=hF,W=hW,mat=2); g,Ah=atlas(1024); ha=cv2.resize(np.dstack([g,g,g,Ah]),(BH,BH),interpolation=cv2.INTER_AREA); ha=np.uint8(np.clip(ha*255,0,255))
    grp={}; 
    for s in st: grp.setdefault(dict(oben='Tops',revers='Tops',kapuze='Tops',knopf='Tops',innen='Innen',kragen='Innen',krawatte='Innen',hose='Bottoms',schuh='Shoes')[s['k']],[]).append(s['aus'])
    fa=FARBE[name]; nr=dict(Tops=3,Innen=4,Bottoms=5,Shoes=6); teile=[body,eyes,hair]
    lin=lambda c: [round(float(x)/255,4) for x in c]+[1]
    mats=[dict(name='Haut',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.56),normalTexture=dict(index=1)),dict(name='Auge',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.16)),dict(name='Hairmat',pbrMetallicRoughness=dict(baseColorTexture=dict(index=2),baseColorFactor=[min(1,x/255*1.35) for x in AUSS[name]['haar']]+[1],metallicFactor=0,roughnessFactor=.55),alphaMode='MASK',alphaCutoff=.38,doubleSided=True)]
    fe=dict(Tops='oben',Innen='innen',Bottoms='hose',Shoes='schuh'); mn=dict(Tops='Topmat',Innen='Innenmat',Bottoms='Bottommat',Shoes='Shoesmat')
    for a in('Tops','Innen','Bottoms','Shoes'):
        if a not in grp: continue
        z=[]; n=0; acc=dict(V=[],N=[],U=[],T=[],W=[])
        for q in grp[a]: 
            for c in('V','N','U','W'): acc[c].append(q[c])
            acc['T'].append(q['T']+n); n+=len(q['V'])
        teile.append(dict(name=a,mat=len(mats),**{c:np.concatenate(v) for c,v in acc.items()})); mats.append(dict(name=mn[a],pbrMetallicRoughness=dict(baseColorTexture=dict(index=3),baseColorFactor=[round(min(1,x/255*1.22),4) for x in fa[fe[a]]]+[1],metallicFactor=0,roughnessFactor=.86 if a!='Shoes' else .55),normalTexture=dict(index=4),**(dict(doubleSided=True) if a in('Tops','Innen') else {})))
    kb=schreibe(ZIEL+f'zivi-{name}.glb',K,teile,mats,[jpg(SK,90),jpg(SN,86),png(ha),jpg(CK,89),jpg(NK,86)],name.capitalize()); Image.fromarray(np.concatenate([SK,CK,NK],1)).save(f'/home/claude/work/out/tex_{name}.jpg',quality=85)
    print(name,'fertig',kb,'KB, Dreiecke',sum(len(t['T']) for t in teile),{t['name']:len(t['T']) for t in teile},'%.0fs'%(time.time()-t0),flush=True)
if __name__=='__main__':
    for n in sys.argv[1].split(','): baue(n)
