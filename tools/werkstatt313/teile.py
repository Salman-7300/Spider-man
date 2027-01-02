"""Holt die Teile der Raeume als einfache Geometrie, ohne zu rechnen. Nutzt raeume.py/bau.py, aber mit sparsamen Grundformen."""
import sys,math; import os; HIER=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HIER+'/../werkstatt312/raeume')
import bau as B
ORI={k:getattr(B,k) for k in ('rohr','dreher','kugel','kiste')}
TEILE=[]
class M:
    def __init__(s,farbe,glas,leucht): s.farbe=farbe; s.glas=glas; s.leucht=leucht
MATS={}
def mat(farbe,rau=.55,metall=0.,leucht=0.,glanz=None,name=None,glas=False,bild=None,struktur=None,skala=1.,farbe2=None):
    k=(farbe,glas,leucht,struktur,farbe2)
    if k not in MATS: MATS[k]=M(B.rgb(farbe),glas,leucht)
    return MATS[k]
class S2(B.Sammler):
    def add(s,V,F,m,glatt=False): TEILE.append(([tuple(v) for v in V],[tuple(f) for f in F],m,''))
def rohr(a,b,r,m,n=12,r2=None,glatt=True):
    # ohne Deckel, wenn duenn
    return ORI['rohr'](a,b,r,m,3 if r<.012 else 4 if r<.025 else 5 if r<.05 else 9,r2,glatt)
def dreher(x,y,z,profil,m,n=20,skx=1,sky=1):
    R=max(p[0] for p in profil); n=5 if R<.045 else 7 if R<.13 else 12 if R<.5 else 16
    P=[profil[0]]
    for i in range(1,len(profil)-1):
        a=P[-1];b=profil[i];c=profil[i+1]; d=abs((c[0]-a[0])*(b[1]-a[1])-(b[0]-a[0])*(c[1]-a[1]))/(math.hypot(c[0]-a[0],c[1]-a[1])+1e-6)
        if d>max(.006,R*.07): P.append(b)
    P.append(profil[-1]); return ORI['dreher'](x,y,z,P,m,n,skx,sky)
def kugel(x,y,z,r,m,sz=1,n=14,sx=1,sy=1):
    k=3 if r<.06 else 5; p=[(math.sin(a/k*math.pi)*r+1e-4,-math.cos(a/k*math.pi)*r*sz) for a in range(k+1)]; ORI['dreher'](x,y,z,p,m,5 if r<.06 else 9,sx,sy)
def kiste(x0,y0,z0,x1,y1,z1,m,f=0.,w=0,um=None,kipp=0):
    g=max(abs(x1-x0),abs(y1-y0),abs(z1-z0)); return ORI['kiste'](x0,y0,z0,x1,y1,z1,m,f if f>=.045 and g>.35 else 0.,w,um,kipp)
HUELLE={}
def huelle(W,D,H,wand,boden,decke,seite=None): HUELLE.update(W=W,D=D,H=H,wand=wand,boden=boden,decke=decke,seite=seite or wand)
B.rohr,B.dreher,B.kugel,B.kiste,B.mat,B.huelle=rohr,dreher,kugel,kiste,mat,huelle; B.Sammler=S2
def schrift(t,x,y,z,h,m,tief=.02,mitte=True,rot=(math.pi/2,0,0),font=None,breit=None):
    if abs(rot[0]-math.pi/2)>.05 or abs(rot[2])>.05: return
    w=min(len(t)*h*.95,breit or 1e9); x0=x-w/2 if mitte else x-.02; q=y-tief-.001; TEILE.append(([(x0,q,z-h*.9),(x0+w,q,z-h*.9),(x0+w,q,z+h*.9),(x0,q,z+h*.9)],[(0,1,2,3)],m,'schrift'))
B.schrift=schrift; B.licht=lambda *a,**k: None
B.bpy.ops.wm.read_factory_settings(use_empty=True)
import raeume as Q
def hole(name):
    i=[a[0] for a in Q.ALLE].index(name); n,f,masse=Q.ALLE[i]; TEILE.clear(); Q.R.seed(5+i); B.S=S2(); f(); return list(TEILE),masse,dict(HUELLE)
