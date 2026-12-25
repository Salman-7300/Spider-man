"""Koerper aus den freien (CC0) Grunddaten: Grundnetz + Formziele -> eigene Person."""
import numpy as np, os, json, functools
W='/home/claude/work/mh/quelle/makehuman/data/'; M='/home/claude/work/mh/mpfb/src/mpfb/data/'
def lade_obj(p=W+'3dobjs/base.obj'):
    v=[];vt=[];f=[];ft=[];fg=[];g='';namen=[]
    for z in open(p):
        t=z.split()
        if not t: continue
        if t[0]=='v': v.append([float(x) for x in t[1:4]])
        elif t[0]=='vt': vt.append([float(x) for x in t[1:3]])
        elif t[0]=='g':
            g=t[1]
            if g not in namen: namen.append(g)
        elif t[0]=='f':
            a=[q.split('/') for q in t[1:]]; i=[int(q[0])-1 for q in a]; u=[int(q[1])-1 if len(q)>1 and q[1] else 0 for q in a]
            if len(i)==3: i.append(i[2]); u.append(u[2])
            f.append(i); ft.append(u); fg.append(namen.index(g))
    return dict(v=np.array(v,np.float32),vt=np.array(vt,np.float32),f=np.array(f,np.int32),ft=np.array(ft,np.int32),fg=np.array(fg),namen=namen)
BASIS=lade_obj()
@functools.lru_cache(None)
def ziel(name):
    I=[];D=[]
    for z in open(W+'targets/'+name+'.target'):
        if z[0]=='#': continue
        t=z.split()
        if len(t)==4: I.append(int(t[0])); D.append([float(x) for x in t[1:]])
    return np.array(I,np.int32),np.array(D,np.float32).reshape(-1,3)
def misch(x,stufen):
    """x auf eine Kette von (wert, name) -> Gewichte der beiden Nachbarn"""
    x=min(max(x,stufen[0][0]),stufen[-1][0])
    for (a,n),(b,m) in zip(stufen,stufen[1:]):
        if x<=b:
            t=(x-a)/(b-a); return {n:1-t,m:t}
def person(frau=0.,alter=30,muskel=.5,gewicht=.5,groesse=.5,herkunft=dict(caucasian=1),brust=.5,straff=.6,propor=.5,fein=None):
    v=BASIS['v'].copy()
    def dazu(n,g):
        if abs(g)<1e-4: return
        p=W+'targets/'+n+'.target'
        if not os.path.exists(p): return
        I,D=ziel(n); v[I]+=D*g
    A=misch(alter,[(12,'child'),(25,'young'),(80,'old')]); G={'female':frau,'male':1-frau}
    Mu=misch(muskel,[(0,'minmuscle'),(.5,'averagemuscle'),(1,'maxmuscle')]); Ge=misch(gewicht,[(0,'minweight'),(.5,'averageweight'),(1,'maxweight')])
    Hö=misch(groesse,[(0,'minheight'),(.5,''),(1,'maxheight')]); s=sum(herkunft.values())
    for g,wg in G.items():
        for a,wa in A.items():
            for h,wh in herkunft.items(): dazu(f'macrodetails/{h}-{g}-{a}',wg*wa*wh/s)
            for m,wm in Mu.items():
                for e,we in Ge.items():
                    w=wg*wa*wm*we; dazu(f'macrodetails/universal-{g}-{a}-{m}-{e}',w)
                    for q,wq in Hö.items():
                        if q: dazu(f'macrodetails/height/{g}-{a}-{m}-{e}-{q}',w*wq)
                    Pr=misch(propor,[(0,'uncommonproportions'),(.5,''),(1,'idealproportions')])
                    for q,wq in Pr.items():
                        if q: dazu(f'macrodetails/proportions/{g}-{a}-{m}-{e}-{q}',w*wq)
                    if g=='female':
                        C=misch(brust,[(0,'mincup'),(.5,'averagecup'),(1,'maxcup')]); F=misch(straff,[(0,'minfirmness'),(.5,'averagefirmness'),(1,'maxfirmness')])
                        for c,wc in C.items():
                            for ff,wf in F.items(): dazu(f'breast/{g}-{a}-{m}-{e}-{c}-{ff}',w*wc*wf)
    for n,g in (fein or {}).items():
        # 'nose/nose-width:.4' -> incr/decr; l-/r- fuer beide Seiten
        ord_,k=n.split('/')
        for s_ in (['l-','r-'] if k.startswith('*') else ['']):
            q=s_+k.lstrip('*'); basis=f'{ord_}/{q}'
            paare=[('incr','decr'),('up','down'),('out','in'),('forward','backward'),('convex','concave'),('1','0')]
            if os.path.exists(W+f'targets/{basis}.target'): dazu(basis,g); continue
            ok=False
            for a,b in paare:
                if os.path.exists(W+f'targets/{basis}-{a}.target') or os.path.exists(W+f'targets/{basis}-{b}.target'):
                    dazu(f'{basis}-{a}' if g>0 else f'{basis}-{b}',abs(g)); ok=True; break
            if not ok: print('fehlt:',basis)
    return v
GR={k:np.unique(BASIS['f'][BASIS['fg']==i]) for i,k in enumerate(BASIS['namen'])}
RIG=json.load(open(M+'rigs/standard/rig.mixamo.json'))['bones']; GEW=json.load(open(M+'rigs/standard/weights.mixamo.json'))['weights']
def gelenke(v):
    P={}
    for k,b in RIG.items():
        for e in ('head','tail'):
            q=b[e]
            if q['strategy']=='CUBE': p=v[GR[q['cube_name']]].mean(0)
            elif q['strategy']=='MEAN': p=v[q['vertex_indices']].mean(0)
            elif q['strategy']=='VERTEX': p=v[q['vertex_index']]
            else: raise Exception(q['strategy'])
            P[k.split(':')[1]+('' if e=='head' else '>')]=p
    return P
if __name__=='__main__':
    b=BASIS; print(b['v'].shape,b['vt'].shape,b['f'].shape,b['namen'][:20]); v=person(); k=GR['body']; print('Hoehe',v[k].min(0),v[k].max(0))
    P=gelenke(v); print({k:np.round(p,2).tolist() for k,p in P.items() if 'Left' in k and 'Hand' not in k or k in('Hips','Spine','Neck','Head')})
