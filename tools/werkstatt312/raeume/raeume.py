import sys,math,random; sys.path.insert(0,'/home/claude/work/raum')
import bau as B
from bau import *
FB='/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'; FR='/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
import glob
SER=(glob.glob('/usr/share/fonts/**/LiberationSerif-Bold.ttf',recursive=True)+glob.glob('/usr/share/fonts/**/DejaVuSerif-Bold.ttf',recursive=True)+[FB])[0]
R=random.Random(5)
def w(L): return R.choice(L)
SCHWARZ=lambda: mat('#15171a',.5)
STAHL=lambda: mat('#9aa0a5',.28,1.)
MESSING=lambda: mat('#b98a45',.3,1.)
WEISS=lambda: mat('#e9e6df',.6)
def birne(x,y,z,farbe='#ffd9a0',staerke=14,r=.05,watt=14,kabel=3.2):
    rohr((x,y,z+r),(x,y,kabel),.006,SCHWARZ(),6); kugel(x,y,z,r,mat(farbe,.4,0,staerke)); licht(x,y,z-.1,watt,farbe,.09,'POINT')
def pendel(x,y,z,m,r=.17,watt=22,farbe='#ffdcae',H=3.2,hoch=.16):
    rohr((x,y,z+hoch),(x,y,H),.007,SCHWARZ(),6); S_=B.S; dreher(x,y,z,[(r,0),(r*.96,hoch*.35),(r*.62,hoch*.8),(.03,hoch)],m,22); kugel(x,y,z+.02,r*.42,mat(farbe,.4,0,16)); licht(x,y,z-.06,watt,farbe,r*.7,'AREA',rot=(0,0,0))
def schiene(x0,x1,y,z,n,watt=18,farbe='#fff0d6',ziel=None):
    kiste(x0,y-.02,z-.03,x1,y+.02,z,SCHWARZ())
    for i in range(n):
        x=x0+(i+.5)*(x1-x0)/n; rohr((x,y,z-.03),(x,y+.10,z-.20),.045,SCHWARZ(),12); rohr((x,y+.10,z-.20),(x,y+.103,z-.206),.038,mat(farbe,.4,0,22),12); licht(x,y+.14,z-.24,watt,farbe,.06,'SPOT',rot=(.55,0,0))
def downs(W,D,H,nx,ny,watt=16,farbe='#fff0d8',r=.06):
    for i in range(nx):
        for j in range(ny):
            x=(i+.5)*W/nx;y=(j+.5)*D/ny; rohr((x,y,H-.004),(x,y,H-.012),r,mat(farbe,.4,0,18),14); licht(x,y,H-.03,watt,farbe,.10)
def platte(W,D,H,nx,ny,gx=1.2,gy=.3,watt=40,farbe='#f4f7ff'):
    for i in range(nx):
        for j in range(ny):
            x=(i+.5)*W/nx;y=(j+.5)*D/ny; kiste(x-gx/2,y-gy/2,H-.02,x+gx/2,y+gy/2,H-.004,mat(farbe,.5,0,5)); licht(x,y,H-.05,watt,farbe,gx,gr2=gy)
def pflanze(x,y,z,h=.9,topf='#3a3d40',art=0,gr=1.,f=None):
    t=mat(topf,.6); dreher(x,y,z,[(.13*gr,0),(.17*gr,.02),(.20*gr,.34*gr),(.18*gr,.34*gr),(.17*gr,.30*gr)],t,18); m=[mat(c,.5) for c in (f or ('#2f5a33','#3f7038','#24492c','#5a8444'))]
    n=26 if art==0 else 46
    for i in range(n):
        a=R.random()*math.tau; l=(h-.3*gr)*(.55+.5*R.random()); n_=R.uniform(.15,1.05 if art==0 else 1.3); b=.05*gr*(1.5 if art==0 else .55); r=Vector((math.cos(a),math.sin(a),0)); q=Vector((-math.sin(a),math.cos(a),0)); P=[]
        for k in range(6):
            t_=k/5; p=Vector((x,y,z+.32*gr))+r*(l*math.sin(n_)*t_**1.25)+Vector((0,0,l*(math.cos(n_*t_*.9)*t_-.28*n_*t_**3))); br=b*math.sin(math.pi*min(1,.12+.88*t_))**.8+.002; P.append((p-q*br,p+q*br))
        V=[v for pr in P for v in pr]; B.S.add(V,[(2*k,2*k+1,2*k+3,2*k+2) for k in range(5)],w(m),True)
def regal(x0,x1,y,z0,z1,tief,boeden,m,waren,rueck=None,dicht=.94,pfosten=True):
    """Regal an einer Wand hinten: waren(x,y,z,platz) setzt Ware und liefert die Breite"""
    if rueck: kiste(x0,y+tief-.02,z0,x1,y+tief,z1,rueck)
    if pfosten:
        n=max(1,round((x1-x0)/1.0))
        for i in range(n+1): x=x0+i*(x1-x0)/n; kiste(x-.018,y,z0,x+.018,y+tief,z1,m)
    for i in range(boeden):
        z=z0+.06+i*(z1-z0-.06)/boeden; kiste(x0,y,z-.025,x1,y+tief,z,m); x=x0+.05; hoch=(z1-z0-.06)/boeden-.06
        while x<x1-.10:
            if R.random()<dicht: x+=waren(x,y+.03,z,hoch,i)+.008
            else: x+=.10
BUNT=['#c8452f','#e0a13a','#2f6f8f','#3f7f4f','#e8e0cf','#7a2f3a','#284a72','#d9c27a','#8c5a34','#f0f0ea','#4d8a86','#b5532a']
def pack(x,y,z,h,i,farben=BUNT,bmin=.06,bmax=.16,tiefe=.2):
    b=R.uniform(bmin,bmax); hh=min(h,R.uniform(.55,.98)*h); f=w(farben); n=max(1,int(.25/max(b,.05))); gl=w(farben)
    kiste(x,y,z,x+b,y+tiefe,z+hh,mat(f,.5),.004); kiste(x+.008,y-.002,z+hh*.34,x+b-.008,y,z+hh*.68,mat(gl,.5)); return b
def flasche(x,y,z,h,i,farben=('#2d4a2f','#5b3a1e','#8a2f2a','#cfd6c8','#1f3a44')):
    r=R.uniform(.032,.042); hh=min(h*.95,R.uniform(.24,.31)); m=mat(w(farben),.12); dreher(x+r,y+r,z,[(r*.95,0),(r,.01),(r,hh*.58),(r*.38,hh*.76),(r*.34,hh)],m,12); rohr((x+r,y+r,z+hh),(x+r,y+r,z+hh+.015),r*.38,mat(w(BUNT),.4),10); dreher(x+r,y+r,z+hh*.18,[(r*1.02,0),(r*1.02,hh*.28)],mat('#e9e1cd',.7),12); return r*2
def dose(x,y,z,h,i):
    r=.036; n=int(min(3,max(1,h/.12)))
    f=w(BUNT)
    for k in range(R.randint(1,n)): rohr((x+r,y+r,z+k*.115),(x+r,y+r,z+k*.115+.11),r,mat(f,.35),12)
    return 2*r
def buch(x,y,z,h,i):
    b=R.uniform(.018,.05); hh=min(h,R.uniform(.19,.29)); k=R.random()*.10-.02 if R.random()<.12 else 0; kiste(x,y,z,x+b,y+.16,z+hh,mat(w(['#7a2a2a','#23405f','#2f5040','#b8863a','#d8ccb0','#3a2a44','#9c4a28','#1d2226','#61786a','#c9a24a','#8a1f2f','#4a6a8a']),.6)); kiste(x+.003,y-.001,z+hh*.72,x+b-.003,y,z+hh*.80,mat('#d9b866',.4)); return b
def stuhl(x,y,z=0,rot=0,m=None,lehne=True,h=.45):
    m=m or mat('#5b3a22',.5); u=(x,y,0)
    for a in (-.17,.17):
        for b in (-.17,.17): kiste(x+a-.015,y+b-.015,z,x+a+.015,y+b+.015,z+h,m,0,rot,u)
    kiste(x-.21,y-.21,z+h-.03,x+.21,y+.21,z+h+.012,m,.01,rot,u)
    if lehne:
        for a in (-.18,0,.18): kiste(x+a-.014,y+.18,z+h,x+a+.014,y+.205,z+h+.42,m,0,rot,u)
        kiste(x-.21,y+.175,z+h+.36,x+.21,y+.21,z+h+.46,m,.01,rot,u)
def rundtisch(x,y,r=.34,h=.74,m=None,fuss=None):
    fuss=fuss or SCHWARZ(); dreher(x,y,0,[(.22,0),(.22,.012),(.03,.035),(.025,h-.03)],fuss,18); dreher(x,y,h-.03,[(r,0),(r,.03)],m or mat('#6b4426',.35),28)
def hocker(x,y,h=.72,m=None): dreher(x,y,0,[(.20,0),(.20,.012),(.025,.03),(.022,h-.06)],STAHL(),16); dreher(x,y,h-.07,[(.17,0),(.185,.02),(.185,.06),(.16,.075)],m or mat('#a33227',.35),22)
def bild(x0,z0,x1,z1,y,farben,rahmen='#1c1c1c',n=6):
    kiste(x0-.03,y-.03,z0-.03,x1+.03,y,z1+.03,mat(rahmen,.4),.006); kiste(x0,y-.032,z0,x1,y-.03,z1,mat(farben[0],.6))
    for i in range(n):
        a=R.uniform(x0,x1-.1);b=min(x1,a+R.uniform(.15,.6)*(x1-x0)); c=R.uniform(z0,z1-.05); d=min(z1,c+R.uniform(.1,.5)*(z1-z0)); kiste(a,y-.0335-i*.0003,c,b,y-.032,d,mat(w(farben[1:]),.6))
def tasse(x,y,z): dreher(x,y,z,[(.025,0),(.036,.06),(.032,.06),(.022,.01)],WEISS(),12); dreher(x,y,z-.006,[(.06,0),(.065,.006)],WEISS(),14)
def kasse(x,y,z,rot=0):
    kiste(x-.17,y-.14,z,x+.17,y+.14,z+.09,mat('#22262a',.4),.01,rot,(x,y,0)); kiste(x-.15,y-.01,z+.12,x+.15,y+.02,z+.34,mat('#15181b',.3),.008,rot,(x,y,0),.0); kiste(x-.135,y-.014,z+.135,x+.135,y-.011,z+.325,mat('#9fd3ff',.3,0,1.4),0,rot,(x,y,0))
def monitor(x,y,z,b=.56,h=.33,rot=0,an='#8fc4ff',k=1.2):
    kiste(x-.1,y-.07,z,x+.1,y+.07,z+.012,SCHWARZ(),.004,rot,(x,y,0)); kiste(x-.02,y+.01,z,x+.02,y+.03,z+.2,SCHWARZ(),0,rot,(x,y,0)); kiste(x-b/2,y-.02,z+.12,x+b/2,y+.01,z+.12+h,SCHWARZ(),.006,rot,(x,y,0)); kiste(x-b/2+.01,y-.023,z+.13,x+b/2-.01,y-.02,z+.11+h,mat(an,.3,0,k),0,rot,(x,y,0))
    for i in range(5):
        kiste(x-b/2+.04,y-.0245,z+.12+h*(.82-.15*i),x-b/2+.04+b*R.uniform(.25,.8),y-.023,z+.12+h*(.87-.15*i),mat(w(['#ffffff','#2b5c88','#1e3a52']),.3,0,.9),0,rot,(x,y,0))
def drehstuhl(x,y,rot=0,m=None):
    m=m or mat('#23272c',.7); u=(x,y,0)
    for i in range(5): a=i*math.tau/5+rot; rohr((x,y,.07),(x+.28*math.cos(a),y+.28*math.sin(a),.05),.018,SCHWARZ(),8); kugel(x+.28*math.cos(a),y+.28*math.sin(a),.03,.03,SCHWARZ())
    rohr((x,y,.07),(x,y,.44),.025,STAHL(),10); kiste(x-.24,y-.23,.44,x+.24,y+.23,.52,m,.03,rot,u); kiste(x-.22,y+.19,.60,x+.22,y+.25,1.12,m,.03,rot,u); kiste(x-.03,y+.22,.48,x+.03,y+.26,.7,SCHWARZ(),0,rot,u)
    for s in (-1,1): kiste(x+s*.27-.025,y-.12,.66,x+s*.27+.025,y+.12,.69,SCHWARZ(),.01,rot,u); kiste(x+s*.27-.012,y-.01,.47,x+s*.27+.012,y+.02,.66,SCHWARZ(),0,rot,u)
def schreibtisch(x,y,b=1.6,t=.8,rot=0,platte='#d8c6a6',mon=1,voll=True):
    u=(x,y,0); kiste(x-b/2,y-t/2,.70,x+b/2,y+t/2,.735,mat(platte,.45),.006,rot,u)
    for s in (-1,1): kiste(x+s*(b/2-.05)-.025,y-t/2+.05,0,x+s*(b/2-.05)+.025,y+t/2-.05,.70,mat('#d5d8da',.4,.6),0,rot,u)
    q=lambda a,c: tuple((Matrix.Rotation(rot,3,'Z')@Vector((a,c,0))+Vector(u))[:2])
    for i in range(mon): X,Y=q((i-(mon-1)/2)*.60,-.16); monitor(X,Y,.735,rot=rot+math.pi if False else rot+math.pi)
    if voll:
        X,Y=q(0,.16); kiste(X-.21,Y-.07,.735,X+.21,Y+.07,.752,mat('#2c3034',.5),.004,rot,(X,Y,0)); X,Y=q(.55,.1); dreher(X,Y,.735,[(.035,0),(.04,.09),(.035,.09)],mat(w(BUNT),.4),14)
        for k in range(3): X,Y=q(-.5+R.uniform(-.1,.1),.05+R.uniform(-.1,.15)); kiste(X-.105,Y-.148,.736+k*.004,X+.105,Y+.148,.74+k*.004,mat('#f4f2ec',.8),0,rot+R.uniform(-.2,.2),(X,Y,0))

# ------------------------------------------------ Laeden 8 x 3.2 x 6
L=(8.,3.2,6.,6.)
def tuerhinten(x,D=6.,f='#3d3a36'): kiste(x-.45,D-.05,0,x+.45,D,2.1,mat(f,.5),.01); kiste(x-.5,D-.03,0,x+.5,D,2.16,mat('#1d1f22',.5)); kugel(x+.34,D-.08,1.02,.03,MESSING())
def deli():
    huelle(8,6,3.2,mat('#e7ddc6',.7,struktur='fliese',farbe2='#dfd3b8',skala=.15),mat('#d9cfba',.35,struktur='schach',farbe2='#2c4038',skala=2.2),mat('#efe9dc',.8))
    regal(.15,3.1,5.45,0,2.5,.5,6,mat('#7a5535',.5),lambda x,y,z,h,i: dose(x,y,z,h,i) if i%2 else pack(x,y,z,h,i))
    regal(4.1,6.9,5.45,.0,2.5,.5,6,mat('#7a5535',.5),lambda x,y,z,h,i: flasche(x,y,z,h,i) if i in(2,3,5) else pack(x,y,z,h,i)); tuerhinten(7.45)
    kiste(0.0,5.3,2.55,8,5.9,3.2,mat('#146451',.5)); schrift('SANDWICHES   ·   SOUPS   ·   PICKLES',4,5.28,2.86,.20,mat('#fff3cf',.4,0,1.6),breit=6.8,font=FB)
    # Kuehltheke
    kiste(1.2,2.5,0,6.6,3.5,.55,mat('#146451',.35),.02); kiste(1.15,2.45,.05,6.65,2.5,.16,STAHL()); kiste(1.2,2.55,.55,6.6,3.45,.60,STAHL())
    for k in range(13):
        x=1.45+k*.40; kiste(x-.17,2.62,.60,x+.17,2.98,.64,STAHL(),.01); f=w(['#c9624a','#e6c06a','#7fa34a','#d98a7a','#f0e0b8','#a84a38','#e8d9a0'])
        for q in range(9): kugel(x+R.uniform(-.12,.12),2.8+R.uniform(-.13,.13),.66,R.uniform(.03,.055),mat(f,.5),.7,10)
        kiste(x-.17,3.05,.78,x+.17,3.35,.81,STAHL(),.01); g=w(['#8a2f28','#d9a05a','#e9d6b0','#b4503c'])
        rohr((x-.13,3.2,.87),(x+.13,3.2,.87),.06,mat(g,.45),14)
    kiste(1.2,2.50,.60,6.6,2.515,1.12,mat('#dff0f0',.05,glas=True)); kiste(1.2,2.5,1.12,6.6,3.5,1.16,mat('#e7e2d6',.3),.01); licht(3.9,2.75,1.09,26,'#fff4dd',5,gr2=.06)
    kasse(5.9,3.05,1.16); 
    for k in range(5): dreher(1.5+k*.17,2.9,1.16,[(.06,0),(.065,.16),(.045,.19),(.05,.22)],mat(w(['#c7a24a','#8fa04a','#b5532a']),.15),14)
    for k in range(8): rohr((5.0+k*.16,4.9,2.45),(5.0+k*.16,4.9,2.05-.1*R.random()),.035,mat(w(['#7a2f26','#93422f','#5f2420']),.5),12)
    rohr((4.9,4.9,2.47),(6.3,4.9,2.47),.012,STAHL())
    # vorn: Kiste mit Obst und Aufsteller
    for k in range(3):
        kiste(.2+k*.02,.7+k*.5,.25+k*.16,1.0,1.2+k*.5,.40+k*.16,mat('#8b6238',.7),.01); f=w(['#d8722a','#b8322a','#8cae3a','#e9c63a'])
        for q in range(16): kugel(.3+.1*(q%6)+.02,.78+k*.5+.12*(q//6),.43+k*.16,.05,mat(f,.4),1,10)
    for x in (1.6,3.2,4.8,6.4): pendel(x,2.9,2.25,mat('#146451',.35),.19,30)
    downs(8,6,3.2,4,2,18)
def pizza():
    huelle(8,6,3.2,mat('#a54a35',.8,struktur='ziegel',farbe2='#7d3323',skala=.24),mat('#c9c0ae',.3,struktur='schach',farbe2='#8c2a20',skala=2.4),mat('#2b2522',.8))
    # Ofen
    dreher(2.0,5.2,1.0,[(1.0,0),(1.0,.35),(.86,.75),(.5,1.0),(.12,1.08)],mat('#d9cbb2',.7,struktur='stein',farbe2='#b9a98e',skala=3),36); kiste(1.0,4.3,0,3.0,6,1.0,mat('#7d3323',.8,struktur='ziegel',farbe2='#62281b',skala=.24))
    kiste(1.62,4.15,1.02,2.38,4.5,1.46,mat('#1a0f0a',.9)); kiste(1.66,4.13,1.04,2.34,4.14,1.20,mat('#ff7a1e',.5,0,9)); licht(2.0,4.0,1.3,30,'#ff8a30',.3,'POINT'); rohr((2,5.3,2.0),(2,5.3,3.2),.16,mat('#2a2a2a',.5,.7),16)
    for k in range(18): rohr((3.3+.13*(k%6),5.3,.1+.13*(k//6)),(3.3+.13*(k%6),5.95,.1+.13*(k//6)),.06,mat(w(['#8b6238','#6f4b2a','#9a7246']),.8),9)
    # Tafel
    for k,(a,b_) in enumerate((('SLICES',3.6),('WHOLE PIES',5.1),('DRINKS',6.6))):
        kiste(b_-.68,5.93,1.65,b_+.68,5.97,2.75,mat('#1b1f1d',.7),.01); schrift(a,b_,5.92,2.6,.12,mat('#ffcf6a',.5,0,.8),font=FB)
        for i in range(6): kiste(b_-.55,5.925,2.38-i*.12,b_-.55+R.uniform(.4,.8),5.93,2.41-i*.12,mat('#eee6d2',.7)); kiste(b_+.38,5.925,2.38-i*.12,b_+.55,5.93,2.41-i*.12,mat('#e0a13a',.7))
    # Theke mit Pizzen
    kiste(1.0,2.7,0,7.0,3.5,.98,mat('#b8322a',.35),.02); kiste(.95,2.62,.98,7.05,3.55,1.03,mat('#ece4d3',.25),.01)
    for k in range(6):
        x=1.6+k*.92; dreher(x,3.05,1.10,[(.02,0),(.30,.0),(.30,.012)],STAHL(),30); dreher(x,3.05,1.112,[(.27,0),(.285,.02),(.25,.028)],mat('#d59a4a',.7),30); dreher(x,3.05,1.139,[(.245,0),(.24,.004)],mat('#e9b64a' if k%2 else '#c8402a',.5),30)
        for q in range(14): a=R.random()*6.28; r=R.random()**.5*.21; dreher(x+math.cos(a)*r,3.05+math.sin(a)*r,1.143,[(.028,0),(.026,.006)],mat(w(['#a82a20','#3e6a30','#f2e6c0','#2a2420']),.5),10)
        rohr((x,3.05,1.03),(x,3.05,1.10),.05,STAHL())
    kiste(1.1,2.68,1.03,6.9,2.69,1.45,mat('#e8f2f2',.04,glas=True)); kasse(6.6,3.1,1.03)
    for k in range(7): kiste(7.3,4.8,1.0+k*.05,7.9,5.4,1.045+k*.05,mat('#e9e0cc',.8),.004)
    for x,y in ((1.3,1.3),(4.0,1.0),(6.7,1.35)):
        rundtisch(x,y,.38,.75,mat('#e7ddc9',.25)); stuhl(x-.55,y,rot=math.pi/2,m=mat('#22262a',.4)); stuhl(x+.55,y,rot=-math.pi/2,m=mat('#22262a',.4)); dreher(x,y,.75,[(.03,0),(.03,.13),(.012,.17)],mat('#b8322a',.3),12)
    for x in (1.3,4.0,6.7): pendel(x,1.2,2.05,mat('#b8322a',.3),.2,30,'#ffd08a')
    for x in (2.4,4.0,5.6): pendel(x,3.0,2.3,mat('#22262a',.4),.16,24,'#ffd9a0')
    schrift('P I Z Z A',5.1,5.9,2.98,.2,mat('#ff5a3a',.4,0,6),font=FB); downs(8,6,3.2,3,1,16,'#ffdcae')
def jazz():
    huelle(8,6,3.2,mat('#3a2a5a',.7),mat('#4a3222',.35,struktur='dielen',farbe2='#35221a',skala=.13),mat('#17141f',.9),mat('#2c2146',.7))
    kiste(1.2,4.2,0,6.8,6,.32,mat('#2a1c14',.4),.01)     # Buehne
    for i in range(22): kiste(1.0+i*.275,5.85,0.3,1.0+i*.275+.15,5.98,3.2,mat('#7a1f33' if i%2 else '#671a2b',.9),.05)
    # Schlagzeug
    x,y=4.0,5.1; rohr((x,y-.22,.62),(x,y+.22,.62),.28,mat('#b98a45',.25,.5),28); rohr((x,y-.225,.62),(x,y-.222,.62),.26,mat('#efe9d8',.5),28)
    for a,b_,h,r in ((-.42,.0,1.0,.15),(.32,.05,1.02,.16),(.62,.15,.72,.2),(-.68,.1,.8,.18)): rohr((x+a,y+b_,h-.18),(x+a,y+b_,h),r,mat('#b98a45',.25,.5),22); rohr((x+a,y+b_,h),(x+a,y+b_,h+.004),r*.97,mat('#efe9d8',.5),22); rohr((x+a,y+b_,.32),(x+a,y+b_,h-.18),.012,STAHL())
    for a,b_,h in ((-.9,.2,1.45),(.95,.25,1.5),(-.75,-.1,1.15)): rohr((x+a,y+b_,.32),(x+a,y+b_,h),.012,STAHL()); dreher(x+a,y+b_,h,[(.24,0),(.05,.03),(.02,.05)],mat('#d8a93f',.22,1.),26)
    # Klavier
    kiste(5.5,4.6,.32,6.7,5.2,1.5,mat('#101114',.12),.03); kiste(5.5,4.35,.95,6.7,4.65,1.05,mat('#101114',.12),.02); kiste(5.6,4.36,1.05,6.6,4.52,1.07,mat('#f1ece0',.3))
    for i in range(20): kiste(5.63+i*.049,4.43,1.07,5.65+i*.049,4.52,1.085,mat('#0c0c0e',.3))
    kiste(5.85,3.95,.45,6.35,4.25,.55,mat('#3a1f24',.5),.03)
    # Kontrabass
    dreher(2.2,5.2,.45,[(.05,0),(.24,.12),(.27,.3),(.17,.52),(.2,.72),(.12,.92),(.03,.98)],mat('#8a4a20',.25),22,1,.45); rohr((2.2,5.1,1.3),(2.2,5.2,2.2),.022,mat('#22150e',.4)); rohr((2.2,5.2,.32),(2.2,5.2,.5),.01,STAHL())
    for x_,y_ in ((3.1,4.6),(4.9,4.5)): rohr((x_,y_,.32),(x_,y_,1.75),.01,STAHL()); kugel(x_,y_-.05,1.78,.04,SCHWARZ()); dreher(x_,y_,.32,[(.15,0),(.14,.02)],SCHWARZ(),16)
    for x_ in (2.0,3.2,4.0,4.8,6.0): licht(x_,3.4,3.0,90,w(['#ff9a50','#b070ff','#ffb060','#ff6a90']),.12,'SPOT',rot=(.72,0,0)); rohr((x_,3.4,3.2),(x_,3.5,3.0),.06,SCHWARZ()); rohr((x_,3.5,3.0),(x_,3.503,2.995),.05,mat('#ffd9a0',.4,0,20))
    for x_,y_ in ((1.1,2.4),(2.9,2.0),(5.0,2.1),(6.9,2.5),(1.9,.9),(4.0,.8),(6.2,.95)):
        rundtisch(x_,y_,.3,.72,mat('#1b1420',.2)); dreher(x_,y_,.72,[(.04,0),(.04,.07)],mat('#ffb050',.3,0,7),14); licht(x_,y_,.86,4,'#ffb060',.05,'POINT')
        for s in (-1,1): stuhl(x_+s*.48,y_-.1,rot=-s*.9,m=mat('#4a1f2a',.6))
    for i,x_ in enumerate((.5,7.5)): bild(x_-.35,1.3,x_+.35,2.2,5.97,['#171226','#ffbf62','#b070ff','#e0503a','#f4e6c8'])
    schrift('JAZZ',4.0,5.8,2.55,.5,mat('#ffbf62',.4,0,9),font=SER)
def markt():
    huelle(8,6,3.2,mat('#dfe8dc',.7),mat('#b9b2a3',.35,struktur='stein',farbe2='#a29b8c',skala=2),mat('#2c3a33',.8),mat('#cfdccb',.7))
    regal(.1,7.9,5.45,0,2.35,.5,5,mat('#f1efe8',.5),lambda x,y,z,h,i: pack(x,y,z,h,i,bmin=.09,bmax=.2) if i!=2 else flasche(x,y,z,h,i,('#d8772a','#e9c63a','#7fae3a','#c23a3a','#f2efe2')),rueck=mat('#e6ece2',.6)); licht(4,5.3,2.38,50,'#fff8ea',7.6,gr2=.05)
    kiste(0,5.35,2.4,8,5.95,3.2,mat('#176150',.5)); schrift('FRESH  EVERY  DAY',4,5.33,2.8,.26,mat('#eaffdf',.4,0,1.8),font=FB)
    OB=[('#d23a2a',.045),('#e88a2a',.05),('#f0cf3a',.05),('#7fae3a',.05),('#5a2a5a',.035),('#3f7a35',.06),('#e4e0c8',.05),('#b8452a',.05),('#e7a03a',.04),('#8cc050',.055)]
    for rei,(y0,n) in enumerate(((3.1,8),(.9,7))):
        for k in range(n):
            x=.45+k*(7.2/n); b=7.2/n-.06; kiste(x,y0,0,x+b,y0+1.3,.62,mat('#7d5a38',.7,struktur='holzx',farbe2='#5f4228'),.01)
            for s in range(2):
                za=.62+.22*s; ya=y0+.62*s; V=[(x,ya,za-.02),(x+b,ya,za-.02),(x+b,ya+.60,za+.20),(x,ya+.60,za+.20)]; flaeche(V,mat('#8f6a42',.7)); kiste(x,ya-.02,za-.05,x+b,ya,za+.06,mat('#8f6a42',.7)); f,r=OB[(k*3+rei*2+s*5)%len(OB)]; nx=int(b/(r*1.9)); ny=int(.56/(r*1.75))
                for i in range(nx):
                    for j in range(ny): kugel(x+r+i*r*1.9+R.uniform(-.006,.006),ya+r+j*r*1.75,za+r*.8+(j*r*1.75)*.36+R.uniform(0,.012),r,mat(f,.35),R.uniform(.9,1.05),9)
            kiste(x+b*.3,y0-.03,.66,x+b*.7,y0-.015,.80,mat('#1b1f1d',.7)); schrift('$'+w(['1.99','2.49','0.99','3.29','1.49']),x+b*.5,y0-.032,.73,.07,mat('#f4ecd4',.6,0,.4),.002,font=FR)
    for x in (1.2,2.8,4.4,6.0,7.4): pendel(x,2.1,2.35,mat('#22302a',.4),.2,34,'#fff0cf')
    schiene(.5,7.5,4.2,3.1,7,30)
    for x in (1.,4.,7.): pflanze(x,5.55,2.36,.55,'#c8b59a',1,.7)
def kaffee():
    huelle(8,6,3.2,mat('#e9dfcf',.7),mat('#8a6238',.35,struktur='dielen',farbe2='#6a4726',skala=.16),mat('#2a2420',.85),mat('#3b2a22',.7))
    kiste(0,5.9,0,8,6,1.25,mat('#2f4a44',.25,struktur='fliese',farbe2='#274039',skala=.12))
    for z in (1.55,2.05): kiste(1.0,5.62,z,5.0,5.95,z+.04,mat('#7a5232',.5,struktur='holzx',farbe2='#5d3c22')); 
    for z in (1.59,2.09):
        x=1.1
        while x<4.9: x+=.04+(dose(x,5.7,z,.13,0) if R.random()<.4 else (tasse(x+.06,5.78,z+.006) or .13))
    for k,b_ in enumerate((5.9,7.1)):
        kiste(b_-.52,5.95,1.5,b_+.52,5.99,2.75,mat('#1b1f1d',.7),.01); schrift('COFFEE' if k==0 else 'BAKERY',b_,5.94,2.6,.11,mat('#ffdbb6',.5,0,.8),font=FB)
        for i in range(7): kiste(b_-.42,5.945,2.38-i*.11,b_-.42+R.uniform(.3,.6),5.95,2.405-i*.11,mat('#eee6d2',.7)); kiste(b_+.3,5.945,2.38-i*.11,b_+.42,5.95,2.405-i*.11,mat('#e0a13a',.7))
    kiste(1.0,3.3,0,7.2,4.1,1.02,mat('#6a4428',.5,struktur='holz',farbe2='#4a2e1a'),.01); kiste(.95,3.22,1.02,7.25,4.15,1.07,mat('#efeae0',.18,struktur='stein',farbe2='#d5cec0',skala=1.5),.01)
    for i in range(30): kiste(1.05+i*.205,3.28,.1,1.05+i*.205+.16,3.3,.96,mat('#7d5232',.5))
    # Maschine
    kiste(1.6,3.45,1.07,2.7,3.95,1.52,mat('#c9ced2',.18,1.),.03); kiste(1.62,3.43,1.38,2.68,3.46,1.50,mat('#8c2a22',.3),.01)
    for x in (1.85,2.15,2.45): rohr((x,3.38,1.33),(x,3.38,1.39),.035,STAHL()); rohr((x,3.38,1.33),(x,3.2,1.30),.012,SCHWARZ()); tasse(x,3.38,1.12)
    for k in range(6): dreher(1.7+k*.17,3.7,1.52,[(.03,0),(.04,.07)],WEISS(),12)
    for x in (3.0,3.25): dreher(x,3.75,1.07,[(.09,0),(.09,.2),(.11,.24),(.11,.42),(.09,.44)],mat('#5b3a22',.15),18)
    # Vitrine
    kiste(3.8,3.3,1.07,5.8,3.95,1.10,STAHL()); kiste(3.8,3.28,1.10,5.8,3.29,1.55,mat('#eaf3f3',.04,glas=True)); kiste(3.8,3.28,1.55,5.8,3.95,1.57,mat('#eaf3f3',.04,glas=True)); kiste(3.85,3.35,1.30,5.75,3.9,1.315,mat('#eaf3f3',.05,glas=True)); licht(4.8,3.6,1.54,10,'#ffe2b0',1.8,gr2=.1)
    for z in (1.10,1.32):
        for k in range(10):
            x=3.98+k*.18; f=w(['#c98a45','#8a5228','#e0b878','#5a2f1a','#d8a0a0','#f2e2c0'])
            if R.random()<.5: dreher(x,3.6,z,[(.06,0),(.07,.03),(.055,.06),(.02,.075)],mat(f,.55),14)
            else: kiste(x-.06,3.5,z,x+.06,3.7,z+.07,mat(f,.55),.02)
    kasse(6.5,3.7,1.07)
    for x,y in ((1.2,1.5),(2.9,1.1),(6.6,1.5)):
        rundtisch(x,y,.33,.74,mat('#efeae0',.2)); stuhl(x-.5,y+.05,rot=math.pi/2,m=mat('#2b2622',.4)); stuhl(x+.5,y-.05,rot=-math.pi/2,m=mat('#2b2622',.4)); tasse(x-.1,y-.05,.75); tasse(x+.13,y+.08,.75)
    # Sessel
    for x,r_ in ((4.3,.5),(5.3,-.5)):
        u=(x,1.4,0); m=mat('#3f6660',.85); kiste(x-.36,1.05,.12,x+.36,1.75,.44,m,.07,r_,u); kiste(x-.36,1.6,.3,x+.36,1.82,.9,m,.08,r_,u)
        for s in (-1,1): kiste(x+s*.36-.08,1.05,.15,x+s*.36+.08,1.78,.62,m,.06,r_,u)
    for x in (1.2,2.9,4.8,6.6): birne(x,1.3,2.2,staerke=20,watt=20)
    for x in (1.8,3.2,4.8,6.2): pendel(x,3.6,2.25,mat('#20201e',.35),.17,26,'#ffd9a0')
    pflanze(7.4,.9,0,1.5,'#d9cdb8',0,1.3); pflanze(.45,4.6,0,1.3,'#2f3336',1,1.1); downs(8,6,3.2,3,2,11,'#ffdcae')
def diner():
    huelle(8,6,3.2,mat('#d7ece8',.6),mat('#e6e2d8',.25,struktur='schach',farbe2='#1b1e22',skala=3),mat('#e9f0ee',.7),mat('#9fd0cc',.6))
    kiste(0,5.94,0,8,6,1.1,mat('#c9ced2',.25,1.)); kiste(0,5.92,1.1,8,6,1.16,mat('#c8322a',.3))
    for i in range(36): kiste(.05+i*.222,5.925,.05,.05+i*.222+.10,5.94,1.05,STAHL())
    kiste(0,5.6,2.35,8,6,2.95,mat('#127088',.3),.02); schrift('BURGERS · SHAKES · PIE',4,5.58,2.65,.26,mat('#fff8dc',.4,0,3),font=FB)
    kiste(0,5.57,2.30,8,5.6,2.34,mat('#ff5a8a',.4,0,8)); kiste(0,5.57,2.96,8,5.6,3.0,mat('#5ae0ff',.4,0,8)); licht(4,5.3,2.3,30,'#ff7aa0',7.5,gr2=.05); licht(4,5.3,3.0,20,'#7ae0ff',7.5,gr2=.05)
    for z in (1.5,1.9):
        kiste(.6,5.7,z,7.4,5.95,z+.02,STAHL()); x=.7
        while x<7.3: dreher(x+.05,5.82,z+.02,[(.028,0),(.05,.13),(.048,.13)],mat('#e6f2f5',.06),12); x+=.13
    kiste(.7,3.4,0,7.3,4.0,.98,mat('#c8322a',.3),.02); kiste(.62,3.1,.98,7.38,4.05,1.04,mat('#f2efe6',.15),.015); kiste(.62,3.085,.985,7.38,3.10,1.035,STAHL())
    for i in range(8): hocker(1.05+i*.85,2.75,.76)
    for i in range(8):
        x=1.05+i*.85
        if i%2: dreher(x,3.35,1.04,[(.11,0),(.13,.015)],WEISS(),22); kugel(x,3.35,1.085,.06,mat('#c98a45',.5),.7); kugel(x,3.35,1.07,.065,mat('#5a2f1a',.5),.35)
        else: dreher(x,3.35,1.04,[(.035,0),(.05,.16)],mat(w(['#f2c0c8','#e9dcc0','#6a4028']),.3),14); kugel(x,3.35,1.215,.05,WEISS(),.8)
        rohr((x+.25,3.4,1.04),(x+.25,3.4,1.17),.025,mat('#c8322a',.3)); rohr((x+.31,3.4,1.04),(x+.31,3.4,1.16),.022,mat('#e9c23a',.3))
    for x,s in ((.95,1),(3.4,1),(5.9,1)):
        for d in (-.62,.62): kiste(x-.62 if d<0 else x+.50,.5,.0,x-.50 if d<0 else x+.62,1.75,1.12,mat('#c8322a',.35),.04); kiste(x+d*(.82) -.2,.5,0,x+d*.82+.2 if False else x+d*.58+.2*(1 if d<0 else -1)*-1,1.75,.45,mat('#c8322a',.35),.04)
        kiste(x-.3,.55,.72,x+.3,1.7,.76,mat('#f2efe6',.15),.01); rohr((x,1.1,0),(x,1.1,.72),.04,STAHL()); dreher(x,1.5,.76,[(.03,0),(.03,.14)],mat('#c8322a',.3))
    for x in (1.0,3.5,6.0): pendel(x,1.1,2.05,mat('#127088',.25),.2,30,'#fff0d0')
    for x in (1.6,3.2,4.8,6.4): pendel(x,3.5,2.3,STAHL(),.15,24,'#fff0d0')
    downs(8,6,3.2,4,2,14,'#fff4e0'); dreher(7.5,4.9,1.0,[(.25,0),(.25,.25),(.18,.3),(.18,.9),(.02,1.0)],mat('#e64a3a',.2),20)
def platten():
    huelle(8,6,3.2,mat('#3a2f52',.7),mat('#6a4a30',.35,struktur='dielen',farbe2='#4f3522',skala=.14),mat('#1d1a26',.85),mat('#2e2347',.7))
    def cover(x,y,z,g,kipp=0):
        f=[w(BUNT+['#ffab36','#7a3a9a','#101014']) for _ in range(3)]; V=[(x,y,z),(x+g,y,z),(x+g,y+kipp,z+g),(x,y+kipp,z+g)]; flaeche(V,mat(f[0],.5)); a=.18+.3*R.random(); flaeche([(x+g*a,y-.002+kipp*.2,z+g*.2),(x+g*(1-a*.6),y-.002+kipp*.2,z+g*.2),(x+g*(1-a*.6),y-.002+kipp*.75,z+g*.75),(x+g*a,y-.002+kipp*.75,z+g*.75)],mat(f[1],.5))
    for z in (1.25,1.75,2.25):
        kiste(.3,5.78,z-.03,7.7,5.95,z,mat('#191622',.5))
        for i in range(20): cover(.36+i*.368,5.86,z,.32,.05)
    for y0 in (3.3,1.3):
        for k in range(4):
            x=.5+k*1.85; kiste(x,y0,.5,x+1.6,y0+.95,.92,mat('#a9743f',.5,struktur='holzx',farbe2='#85582c'),.01); 
            for a in (.05,1.5): kiste(x+a,y0+.05,0,x+a+.06,y0+.11,.5,SCHWARZ()); kiste(x+a,y0+.84,0,x+a+.06,y0+.9,.5,SCHWARZ())
            for s in range(4):
                for j in range(14): yy=y0+.06+j*.062; cover(x+.05+s*.385,yy,.66,.34,.10)
            kiste(x+.02,y0-.012,.55,x+1.58,y0,.86,mat('#a9743f',.5)); schrift(w(['SOUL','FUNK','JAZZ','ROCK','HIP HOP','DISCO','BLUES','HOUSE']),x+.8,y0-.02,.70,.13,mat('#1d1a26',.6),.003,font=FB)
    for i,x in enumerate((1.0,2.6,4.2,5.8,7.2)):
        rohr((x,5.72,2.86),(x,5.70,2.86),.16,mat('#0c0c0e',.12),30); rohr((x,5.70,2.86),(x,5.695,2.86),.055,mat(BUNT[i],.4),20)
    kiste(5.6,4.45,0,7.6,5.1,1.0,mat('#22202c',.5),.01); kiste(6.0,4.6,1.0,6.5,4.95,1.08,mat('#15151a',.3),.01); rohr((6.22,4.78,1.08),(6.22,4.78,1.10),.14,mat('#0c0c0e',.1),28); kasse(7.1,4.8,1.0)
    schrift('RECORDS',3.6,5.7,.95,.0001,mat('#ffab36'),font=FB); kiste(.3,5.62,3.02,7.7,5.66,3.06,mat('#ff8a3a',.4,0,9)); licht(4,5.5,3.0,40,'#ff9a50',7.2,gr2=.05); schiene(.6,7.4,4.5,3.15,8,30,'#ffe6c0'); schiene(.6,7.4,2.3,3.15,7,26,'#ffe6c0')
def buecher():
    huelle(8,6,3.2,mat('#5a2f2a',.7),mat('#7a5232',.35,struktur='dielen',farbe2='#5d3c22',skala=.14),mat('#ece2cd',.8),mat('#5a2f2a',.7))
    h=mat('#5d3a20',.45,struktur='holz',farbe2='#452a16'); regal(.1,7.9,5.55,0,2.9,.4,8,h,buch,rueck=mat('#3f2614',.6)); 
    for s in (0,1):
        x0=0 if s==0 else 7.65
        for i in range(8):
            z=.06+i*.355; kiste(x0,2.0,z-.025,x0+.35,5.5,z,h); y=2.05
            while y<5.4: b_=R.uniform(.02,.05); hh=R.uniform(.2,.29); kiste(x0+(.12 if s==0 else .05),y,z,x0+(.30 if s==0 else .23),y+b_,z+hh,mat(w(['#7a2a2a','#23405f','#2f5040','#b8863a','#d8ccb0','#3a2a44','#9c4a28']),.6)); y+=b_+.002
        for y in (2.0,3.15,4.3,5.45): kiste(x0,y,0,x0+.35,y+.04,2.9,h)
    for x0,y0 in ((1.5,2.9),(4.6,2.9),(2.6,.9),(5.2,.95)):
        kiste(x0,y0,0,x0+1.5,y0+.8,.55,h,.01); kiste(x0-.05,y0-.05,.55,x0+1.55,y0+.85,.60,h,.01)
        for i in range(5):
            for j in range(2):
                x=x0+.08+i*.29;y=y0+.08+j*.38; n=R.randint(2,7); f=w(['#992d38','#23405f','#2f5040','#d8a43a','#e8e0cf','#3a2a44','#c4622d'])
                for k in range(n): kiste(x+R.uniform(0,.01),y+R.uniform(0,.01),.60+k*.034,x+.2,y+.28,.632+k*.034,mat(f,.5)); kiste(x+.198,y+.01,.604+k*.034,x+.201,y+.27,.628+k*.034,mat('#f0e8d4',.8))
                kiste(x+.03,y+.06,.60+n*.034,x+.17,y+.13,.601+n*.034,mat('#f6eed8',.6))
    u=(6.9,1.9,0); m=mat('#2f5040',.85); kiste(6.5,1.55,.12,7.3,2.3,.45,m,.07,-.6,u); kiste(6.5,2.15,.3,7.3,2.4,1.0,m,.08,-.6,u); rohr((7.55,2.3,0),(7.55,2.3,1.6),.015,MESSING()); dreher(7.55,2.3,1.5,[(.2,0),(.12,.25)],mat('#ffe2b0',.6,0,3),20); licht(7.55,2.3,1.5,20,'#ffd9a0',.1,'POINT')
    for x in (1.5,3.2,4.9,6.5): pendel(x,3.2,2.35,mat('#2f5040',.3),.2,32,'#ffdcae'); pendel(x,1.2,2.35,mat('#2f5040',.3),.2,26,'#ffdcae')
    licht(4,5.2,3.1,70,'#ffe6c0',7.4,gr2=.1); schrift('READ  MORE',4,5.52,3.04,.15,mat('#d9a84a',.3,1.),font=SER)
def blumen():
    huelle(8,6,3.2,mat('#eef0e8',.7),mat('#b8ad98',.4,struktur='stein',farbe2='#9f947f',skala=1.6),mat('#f2f2ec',.8),mat('#dfe6d8',.7))
    BL=['#e8506a','#f2a0b8','#f4c23a','#ffffff','#9a5ac8','#e8742a','#c8203a','#f6e0e6','#7a8ae0']
    def strauss(x,y,z,r=.16,n=26,f=None,eimer='#5f6f74'):
        dreher(x,y,z,[(r*.6,0),(r*.85,.28),(r*.8,.28)],mat(eimer,.35,.6),16); f=f or w(BL)
        for i in range(n):
            a=R.random()*6.28;q=R.random()**.5*r*1.15; X=x+math.cos(a)*q;Y=y+math.sin(a)*q;Z=z+.42+.12*R.random()+(r*1.1-q)*.5; rohr((x+math.cos(a)*q*.4,y+math.sin(a)*q*.4,z+.25),(X,Y,Z),.004,mat('#4a7a3a',.6),5); kugel(X,Y,Z,R.uniform(.028,.045),mat(f,.6),.75,9)
        for i in range(10):
            a=R.random()*6.28; X=x+math.cos(a)*r*1.1;Y=y+math.sin(a)*r*1.1;Z=z+.36+.1*R.random(); flaeche([(x,y,z+.28),(X-.03,Y,Z),(X,Y,Z+.10),(X+.03,Y,Z)],mat('#3f7038',.6))
    for st,(y,z) in enumerate(((5.5,1.35),(5.1,.75),(4.65,.15))):
        kiste(.3,y-.25,z-.05,5.4,y+.3,z,mat('#8f6a42',.6,struktur='holzx',farbe2='#6d4c2b'),.01)
        for i in range(12): strauss(.6+i*.42,y,z)
    for x in (.35,2.8,5.3): kiste(x,4.45,0,x+.05,5.85,1.35,mat('#6d4c2b',.6))
    kiste(5.9,4.2,0,7.7,4.9,.95,mat('#dfe6d8',.5),.01); kiste(5.85,4.12,.95,7.75,4.95,1.0,mat('#8f6a42',.5,struktur='holzx',farbe2='#6d4c2b'),.01); kasse(7.2,4.5,1.0); strauss(6.3,4.5,1.0,.14,24,'#e8506a','#e9e2d2')
    for i in range(7): rohr((5.95+i*.25,5.9,1.5),(5.95+i*.25,5.75,1.5),.05,mat(w(BL),.6),14)
    kiste(5.8,5.7,1.4,7.8,5.95,1.43,mat('#6d4c2b',.6))
    for x,y in ((.8,1.5),(2.0,1.0),(3.3,1.6),(4.6,1.0),(5.9,1.7),(7.1,1.1)):
        for k in range(3): strauss(x+.34*(k-1),y+.18*(k%2),.02 if k%2 else .25,.17,30); 
        kiste(x-.1,y-.14,0,x+.1,y+.1,.25,mat('#8f6a42',.6))
    for x in (1.0,2.4,3.8,5.2,6.6): pflanze(x,3.2,2.45,.6,'#c8b59a',1,.6); [rohr((x+a,3.2,2.65),(x,3.2,3.2),.003,SCHWARZ(),5) for a in (-.12,.12)]
    for x in (1.7,3.1,4.5,5.9): birne(x,2.4,2.3,staerke=18,watt=22)
    downs(8,6,3.2,5,3,20,'#fff6e6'); schrift('bloom',6.85,5.95,2.4,.42,mat('#e8506a',.4,0,5),font=SER); pflanze(7.55,2.9,0,1.9,'#d9cdb8',0,1.5)
def friseur():
    huelle(8,6,3.2,mat('#23282b',.6),mat('#e4e0d6',.3,struktur='schach',farbe2='#2a2d30',skala=2.6),mat('#1f2224',.85),mat('#e9e5da',.5,struktur='fliese',farbe2='#dcd7ca',skala=.16))
    for i in range(4):
        x=1.0+i*2.0; kiste(x-.62,5.75,.85,x+.62,6,.90,mat('#7a5232',.4,struktur='holzx',farbe2='#5d3c22'),.01); kiste(x-.5,5.93,1.05,x+.5,5.97,2.35,mat('#c9a04a',.3,1.),.02); kiste(x-.46,5.925,1.09,x+.46,5.93,2.31,mat('#d9e4ea',.02,1.))
        for s in (-1,1):
            for z in (1.3,1.7,2.1): kugel(x+s*.58,5.86,z,.045,mat('#fff0d0',.4,0,14)); 
        licht(x,5.6,2.5,26,'#fff0d8',.9,gr2=.1)
        for k in range(6): dreher(x-.5+k*.12,5.85,.90,[(.025,0),(.025,.12+.06*R.random()),(.01,.2)],mat(w(['#2f6f8f','#c8452f','#e9e1cd','#3f7f4f','#b98a45']),.2),10)
        # Stuhl
        y=4.4; dreher(x,y,0,[(.32,0),(.32,.03),(.08,.08),(.07,.42)],STAHL(),22); m=mat('#8a2a24',.3); kiste(x-.29,y-.3,.44,x+.29,y+.28,.58,m,.04); kiste(x-.27,y-.38,.6,x+.27,y-.26,1.2,m,.05,kipp=0); kiste(x-.14,y-.4,1.22,x+.14,y-.3,1.42,m,.03)
        for s in (-1,1): kiste(x+s*.32-.04,y-.25,.72,x+s*.32+.04,y+.2,.78,m,.02); kiste(x+s*.32-.015,y-.05,.5,x+s*.32+.015,y,.72,STAHL())
        kiste(x-.2,y+.45,.2,x+.2,y+.62,.24,STAHL(),.01)
    for k in range(3): x=1.2+k*.75; kiste(x-.3,1.1,.40,x+.3,1.7,.50,mat('#2a2d30',.5),.03); kiste(x-.3,1.0,.5,x+.3,1.1,.95,mat('#2a2d30',.5),.03); [kiste(x+a,1.15+b_,0,x+a+.03,1.18+b_,.4,STAHL()) for a in (-.27,.24) for b_ in (0,.45)]
    kiste(5.4,1.9,0,7.2,2.5,1.05,mat('#7a5232',.45,struktur='holz',farbe2='#5d3c22'),.01); kiste(5.35,1.85,1.05,7.25,2.55,1.10,mat('#efeae0',.2),.01); kasse(6.7,2.2,1.1); pflanze(5.7,2.2,1.1,.5,'#d9cdb8',1,.6)
    rohr((7.7,.9,.5),(7.7,.9,2.0),.13,WEISS(),24); 
    for k in range(9):
        z=.55+k*.16; dreher(7.7,.9,z,[(.133,0),(.133,.05)],mat('#c8322a' if k%2 else '#254a8a',.3,0,.6),24)
    for x in (1.5,3.2,4.9,6.6): pendel(x,2.2,2.3,mat('#b98a45',.3,1.),.16,30,'#ffe2b8')
    schrift('CUTS & SHAVES',4,5.9,2.75,.26,mat('#ffcf8a',.4,0,5),font=SER); downs(8,6,3.2,4,2,16)
def mode():
    huelle(8,6,3.2,mat('#efece6',.7),mat('#cfc8bc',.25,struktur='stein',farbe2='#bdb5a7',skala=1.1),mat('#f4f2ee',.8),mat('#e4dfd6',.7))
    kiste(2.4,5.85,0,5.6,6,3.2,mat('#a87f54',.5,struktur='holz',farbe2='#86603a')); schrift('NORDEN',4,5.82,2.55,.36,mat('#f8f4ea',.3,0,3.5),font=FB)
    def stange(x0,x1,y,z=1.55):
        for x in (x0,x1): rohr((x,y,0),(x,y,z),.014,SCHWARZ())
        rohr((x0,y,z),(x1,y,z),.014,SCHWARZ()); x=x0+.06
        while x<x1-.05:
            f=w(['#2b3038','#5b6a72','#b8a68a','#7a2f2a','#e6e1d6','#31463c','#9a8f7e','#c0784a','#1c2024','#d8c8b0']); l=R.uniform(.65,1.05); b_=.22; V=[(x,y-b_,z-.10),(x+.035,y-b_,z-.10),(x+.045,y-b_*.95,z-l),(x-.008,y-b_*.95,z-l),(x,y+b_,z-.10),(x+.035,y+b_,z-.10),(x+.045,y+b_*.95,z-l),(x-.008,y+b_*.95,z-l),(x+.005,y,z-.03),(x+.03,y,z-.03)]
            B.S.add(V,[(0,1,2,3),(5,4,7,6),(1,5,6,2),(4,0,3,7),(0,8,9,1),(4,5,9,8),(3,2,6,7),(0,4,8),(1,9,5)],mat(f,.85)); x+=R.uniform(.045,.075)
    stange(.4,2.1,5.3); stange(5.9,7.6,5.3); stange(.5,2.2,3.4,1.4); stange(5.7,7.4,3.4,1.4)
    def puppe(x,y,oben,unten,z=.12,rot=0,kleid=False):
        h=mat('#e8e2d8',.35); dreher(x,y,0,[(.26,0),(.26,z)],mat('#d9d2c4',.4),28); u=mat(unten,.85); o=mat(oben,.85)
        for s in (-1,1):
            dreher(x+s*.085,y,z,[(.045,0),(.05,.08),(.065,.35),(.085,.62),(.095,.82)],u,14); kiste(x+s*.085-.045,y-.16,z,x+s*.085+.045,y+.07,z+.07,mat('#22262a',.4),.02)
            rohr((x+s*.20,y,z+1.38),(x+s*.25,y-.02,z+1.08),.045,o,12,.038); rohr((x+s*.25,y-.02,z+1.08),(x+s*.235,y-.06,z+.82),.036,o,12,.028); kugel(x+s*.235,y-.07,z+.78,.035,h)
        if kleid: dreher(x,y,z+.5,[(.25,0),(.19,.3),(.13,.52),(.17,.78),(.15,.9),(.06,.95)],o,22,1,.72)
        else: dreher(x,y,z+.78,[(.155,0),(.15,.12),(.14,.28),(.19,.52),(.18,.62),(.07,.68)],o,22,1,.66)
        dreher(x,y,z+1.44,[(.05,0),(.045,.1),(.075,.15),(.092,.24),(.085,.32),(.04,.37)],h,16,1,1.15)
    puppe(1.2,1.1,'#7a2f2a','#2b3038'); puppe(2.1,1.4,'#b8a68a','#e6e1d6'); puppe(5.9,1.3,'#31463c','#31463c',kleid=True); puppe(6.8,1.0,'#5b6a72','#1c2024')
    for x0,y0 in ((3.1,3.3),(3.3,1.2)):
        kiste(x0,y0,.0,x0+1.6,y0+.8,.06,mat('#a87f54',.5)); kiste(x0+.03,y0+.03,.06,x0+1.57,y0+.77,.72,mat('#f2efe8',.5),.01); kiste(x0,y0,.72,x0+1.6,y0+.8,.76,mat('#a87f54',.5,struktur='holzx',farbe2='#86603a'),.006)
        for i in range(5):
            f=w(['#2b3038','#b8a68a','#7a2f2a','#e6e1d6','#31463c','#c0784a'])
            for k in range(R.randint(3,6)): kiste(x0+.08+i*.3,y0+.15+R.uniform(0,.01),.76+k*.03,x0+.32+i*.3,y0+.55,.786+k*.03,mat(f,.9),.01)
    for i in range(5):
        for k in range(3): z=.5+k*.5; kiste(2.6+i*.62,5.6,z,2.6+i*.62+.5,5.85,z+.02,mat('#f2efe8',.4)); [kiste(2.72+i*.62+s*.1-.04,5.63,z+.02,2.72+i*.62+s*.1+.04,5.83,z+.10,mat(w(['#e9e6df','#22262a','#c8452f','#2f6f8f']),.5),.02) for s in (0,1.4)]
    for y in (1.6,3.6,5.0): schiene(.5,7.5,y-.6,3.15,8,26,'#fff3e0')
    for i in range(3): kiste(1.2+i*2.2,2.2,3.17,2.6+i*2.2,2.3,3.19,mat('#ffffff',.5,0,7)); licht(1.9+i*2.2,2.25,3.15,40,'#fff8f0',1.4,gr2=.1)
    pflanze(7.55,2.3,0,1.7,'#22262a',0,1.3)
def technik():
    huelle(8,6,3.2,mat('#20303a',.6),mat('#8f969a',.3,struktur='stein',farbe2='#7d8488',skala=1.3),mat('#15191c',.85),mat('#1a262e',.6))
    kiste(.3,5.9,1.05,5.4,6,2.4,mat('#3a4750',.5)); 
    for i in range(24):
        for k in range(6): rohr((.45+i*.205,5.9,1.15+k*.22),(.45+i*.205,5.895,1.15+k*.22),.012,SCHWARZ(),6)
    for i in range(22):
        x=.5+i*.22; z=w([1.2,1.5,1.8,2.1]); kiste(x,5.84,z,x+.05,5.88,z+.24,mat(w(['#e0a13a','#c8452f','#9aa0a5','#2f6f8f']),.4),.01); kiste(x+.01,5.84,z+.24,x+.04,5.87,z+.32,STAHL())
    kiste(.3,5.1,.86,5.4,5.85,.92,mat('#a87f54',.5,struktur='holzx',farbe2='#86603a'),.01); [kiste(x,5.15,0,x+.06,5.8,.86,SCHWARZ()) for x in (.35,2.8,5.3)]
    for x in (1.0,2.3,3.6,4.8): kiste(x-.22,5.25,.92,x+.22,5.6,.95,mat('#2b2f33',.5),.006); kiste(x-.17,5.3,.95,x+.17,5.55,.962,mat('#1f5a3a',.5)); [kiste(x-.15+.06*k,5.33+.05*(k%3),.962,x-.12+.06*k,5.37+.05*(k%3),.975,SCHWARZ()) for k in range(5)]; rohr((x+.3,5.6,.92),(x+.3,5.5,1.5),.012,SCHWARZ()); rohr((x+.3,5.5,1.5),(x+.05,5.4,1.55),.012,SCHWARZ()); dreher(x+.05,5.4,1.5,[(.07,0),(.03,.06)],mat('#ffffff',.5,0,6),16); licht(x+.05,5.4,1.48,10,'#eaf4ff',.07)
    for x in (1.6,3.0,4.3): monitor(x,5.5,.92,.5,.3)
    regal(5.7,7.8,5.5,0,2.5,.45,5,SCHWARZ(),lambda x,y,z,h,i: pack(x,y,z,h,i,['#e9e6df','#1d2226','#2f6f8f','#c8452f','#d8d2c4'],.14,.3,.3))
    for x0 in (.5,3.0,5.5):
        kiste(x0,3.0,0,x0+2.0,3.6,.82,mat('#22282c',.4),.01); kiste(x0+.02,3.02,.82,x0+1.98,3.58,1.02,mat('#e6f0f4',.05,glas=True)); kiste(x0,2.98,1.02,x0+2.0,3.62,1.05,mat('#c9ced2',.25,1.),.005)
        for i in range(6): kiste(x0+.15+i*.3,3.15,.83,x0+.27+i*.3,3.4,.84,mat('#0f1113',.15),.01); kiste(x0+.157+i*.3,3.157,.841,x0+.263+i*.3,3.393,.842,mat(w(['#5aa0ff','#ff8a5a','#6ae0b0','#c07aff']),.3,0,2))
        for i in range(3): X=x0+.35+i*.65; kiste(X-.17,3.15,1.05,X+.17,3.42,1.07,mat('#9aa0a5',.3,1.),.006); kiste(X-.17,3.42,1.06,X+.17,3.44,1.30,mat('#15181b',.3),.006,0,None,-.15); kiste(X-.155,3.415,1.08,X+.155,3.42,1.285,mat(w(['#7ac0ff','#9a8aff','#ffb070']),.3,0,2.2),0,0,None,-.15)
        licht(x0+1,3.3,1.0,8,'#eaf4ff',1.8,gr2=.1)
    for x0 in (1.0,5.0):
        kiste(x0,1.0,.0,x0+2.0,1.7,.75,mat('#a87f54',.5,struktur='holz',farbe2='#86603a'),.01); kiste(x0-.04,.96,.75,x0+2.04,1.74,.79,mat('#e9e6df',.3),.006)
        for i in range(3): kiste(x0+.2+i*.62,1.15,.79,x0+.62+i*.62,1.5,1.18,mat('#15181b',.35),.02); kiste(x0+.22+i*.62,1.14,.86,x0+.60+i*.62,1.15,1.15,mat('#6ae0ff' if i%2 else '#ff6a9a',.3,0,2))
    schrift('REPAIR',2.85,5.88,2.72,.36,mat('#5ae0ff',.4,0,7),font=FB); kiste(.2,5.85,2.48,5.5,5.9,2.51,mat('#5ae0ff',.4,0,8)); licht(2.8,5.5,2.6,26,'#7ae0ff',5,gr2=.06)
    for y in (1.3,3.1,4.6): kiste(.8,y,3.16,7.2,y+.05,3.19,mat('#f4fbff',.5,0,10)); licht(4,y,3.14,70,'#eef7ff',6.4,gr2=.06)

LAEDEN=[deli,pizza,jazz,markt,kaffee,diner,platten,buecher,blumen,friseur,mode,technik]

# ------------------------------------------------ Bueros 7.5 x 2.75 x 7
O=(7.5,2.75,7.,6.)
def decke_raster(W,D,H,m): 
    for i in range(1,int(W/.6)+1): kiste(i*.6-.01,0,H-.006,i*.6+.01,D,H,m)
    for i in range(1,int(D/.6)+1): kiste(0,i*.6-.01,H-.006,W,i*.6+.01,H,m)
def buero(nr):
    W,H,D,c=O; R.seed(100+nr); tep=['#4d5560','#5d5248','#3f4a52','#6a6258','#39424a','#575f58','#4a4250','#5c6670'][nr]; wa=['#e9e7e1','#dfe3e4','#e8e0d2','#d9dcd6','#ece8e0','#cfd8dc','#e6dccb','#e4e6e8'][nr]; ak=['#2f6f8f','#c0784a','#3f7f6a','#b5483a','#d0a040','#5a6aa0','#7a4a6a','#4d8a86'][nr]
    huelle(W,D,H,mat(wa,.7),mat(tep,.95,struktur='stein',farbe2=tep,skala=6),mat('#f0f0ec',.85),mat(wa,.7)); decke_raster(W,D,H,mat('#c9c9c4',.7)); hell='#fff6e8' if nr%3 else '#eef5ff'
    if nr in (0,3,6):      # Grossraum
        for j in range(3):
            for i in range(2):
                x=1.9+i*3.7;y=1.5+j*2.0; schreibtisch(x,y-.42,1.6,.8,math.pi,mon=1+R.randint(0,1)); schreibtisch(x,y+.42,1.6,.8,0,mon=1+R.randint(0,1)); kiste(x-.8,y-.015,.74,x+.8,y+.015,1.12,mat(ak,.8),.005); drehstuhl(x+R.uniform(-.2,.2),y-1.0,math.pi+R.uniform(-.5,.5)); drehstuhl(x+R.uniform(-.2,.2),y+1.0,R.uniform(-.5,.5))
        platte(W,D,H,3,4,1.2,.3,26,hell)
    elif nr in (1,5):      # Besprechung
        kiste(1.3,2.2,.70,6.2,3.7,.75,mat('#6a4428' if nr==1 else '#d9d4c8',.3,struktur='holzx',farbe2='#4a2e1a' if nr==1 else '#c4beb0'),.02); [kiste(x,2.7,0,x+.5,3.2,.70,SCHWARZ(),.02) for x in (1.9,5.1)]
        for i in range(6): drehstuhl(1.75+i*.8,1.85,math.pi+R.uniform(-.2,.2),mat(ak,.7)); drehstuhl(1.75+i*.8,4.05,R.uniform(-.2,.2),mat(ak,.7))
        for i in range(5): X=1.8+i*.95; kiste(X-.15,2.4,.75,X+.15,2.62,.757,mat('#f4f2ec',.8)); dreher(X+.24,2.5,.75,[(.03,0),(.035,.1)],mat('#dfeef2',.1),12)
        kiste(2.4,6.92,1.0,5.1,6.98,2.3,SCHWARZ(),.01); kiste(2.44,6.915,1.04,5.06,6.92,2.26,mat('#2f6f9f',.3,0,1.6)); [kiste(2.8+i*.45,6.91,1.15,3.05+i*.45,6.915,1.3+.14*(i*7%5),mat('#ffffff',.3,0,2.)) for i in range(5)]
        for x in (2.2,3.75,5.3): pendel(x,2.95,2.0,mat('#22262a',.4),.24,38,'#fff0d8',H)
        downs(W,D,H,4,3,15,hell); pflanze(6.9,6.3,0,1.6,'#d9cdb8',0,1.3); pflanze(.6,6.3,0,1.4,'#22262a',1,1.2)
    elif nr in (2,7):      # Chefbuero
        kiste(.6,2.2,0,6.9,5.2,.012,mat('#7a2f2a' if nr==2 else '#3a4a5a',.95)); schreibtisch(3.9,3.4,2.2,.95,0,'#5a3820',1); drehstuhl(3.9,4.35,.2,mat('#2a1a12',.4)); stuhl(3.1,2.3,rot=math.pi,m=mat('#3a2a20',.5)); stuhl(4.6,2.3,rot=math.pi,m=mat('#3a2a20',.5))
        h=mat('#5d3a20',.45,struktur='holz',farbe2='#452a16'); regal(.5,7.0,6.55,0,2.3,.4,6,h,lambda x,y,z,hh,i: buch(x,y,z,hh,i) if R.random()<.85 else pack(x,y,z,hh,i,bmin=.1,bmax=.2),rueck=mat('#3f2614',.6),dicht=.8)
        u=(1.1,2.0,0); m=mat('#3a2a24',.5); kiste(.4,1.2,.12,1.15,3.0,.44,m,.06); kiste(.3,1.2,.3,.55,3.0,.85,m,.06); rohr((6.8,2.0,0),(6.8,2.0,1.6),.015,MESSING()); dreher(6.8,2.0,1.5,[(.22,0),(.14,.28)],mat('#ffe2b0',.6,0,3),20); licht(6.8,2,1.5,24,'#ffd9a0',.12,'POINT'); downs(W,D,H,4,3,16,'#ffeed2'); pflanze(6.7,5.9,0,1.7,'#22262a',0,1.3)
    else:                  # 4: Pausenraum mit Kueche
        kiste(.3,6.4,0,5.2,7,.9,mat('#f2efe8',.4),.01); kiste(.25,6.35,.9,5.25,7,.94,mat('#6a4428',.3,struktur='holzx',farbe2='#4a2e1a'),.005); kiste(.3,6.65,1.5,4.0,7,2.3,mat(ak,.45),.01); kiste(5.4,6.3,0,6.3,7,2.0,STAHL(),.02); kiste(1.0,6.5,.94,1.4,6.85,1.3,SCHWARZ(),.02); [tasse(1.8+k*.2,6.6,.95) for k in range(6)]
        for x,y in ((1.7,2.2),(5.4,2.4),(3.6,4.1)): rundtisch(x,y,.5,.74,mat('#f2efe8',.25)); [stuhl(x+.72*math.cos(a),y+.72*math.sin(a),rot=a-math.pi/2,m=mat(w([ak,'#22262a','#e9e6df']),.5)) for a in (0.3,1.9,3.4,5.)]; tasse(x,y,.75)
        for x,y in ((1.7,2.2),(5.4,2.4),(3.6,4.1)): pendel(x,y,1.85,mat(ak,.35),.24,36,'#ffe6c0',H)
        downs(W,D,H,4,3,13,hell); pflanze(6.9,4.6,0,1.8,'#d9cdb8',0,1.4); pflanze(.5,4.6,0,1.3,'#22262a',1,1.1)
    if nr in (0,3,6):
        bild(1.0,1.1,2.4,1.9,D-.01,[ak,'#f2efe8','#22262a','#e0a13a'],n=5); kiste(3.2,D-.5,0,6.2,D,1.1,mat('#d8d6d0',.45),.01); [kiste(3.25+k*.5,D-.51,.08+q*.34,3.7+k*.5,D-.5,.38+q*.34,mat('#c9c7c0',.45),.004) for k in range(6) for q in range(3)]; pflanze(3.5,D-.25,1.1,.6,'#22262a',1,.6); pflanze(5.6,D-.25,1.1,.55,'#d9cdb8',0,.6); pflanze(6.9,D-.6,0,1.7,'#22262a',0,1.3); tuerhinten(.5,D)
# ------------------------------------------------ Wohnungen 4.2 x 2.7 x 4.5
A_=(4.2,2.7,4.5,4.)
def wohnung(nr):
    W,H,D,c=A_; R.seed(200+nr); wa=['#d9c8a8','#a9b8a4','#c98f78','#e6dccb','#8fa3b4','#c9b98f','#e9e2d6','#b9a4b4'][nr]; so=['#5b6a72','#8a4a34','#31584e','#b88a4a','#7a2f3a','#3f4a62','#c0784a','#4a5a7a'][nr]; h=mat('#7a5232',.4,struktur='holz',farbe2='#5d3c22')
    huelle(W,D,H,mat(wa,.8),mat('#8a6238',.35,struktur='dielen',farbe2='#6a4726',skala=.13),mat('#f2ece0',.85),mat(wa,.8)); kiste(0,D-.02,0,W,D,.12,mat('#f2ece0',.5))
    if nr in (0,2,4,6):
        kiste(.5,1.2,0,3.7,3.9,.012,mat(w(['#8a3a2a','#3a4a5a','#b8a890']),.95)); m=mat(so,.9); y=3.55
        kiste(.7,y-.45,.14,3.3,y+.4,.42,m,.06); kiste(.7,y+.2,.3,3.3,y+.48,.88,m,.08); [kiste(x,y-.45,.16,x+.22,y+.45,.62,m,.07) for x in (.55,3.25)]; [kiste(.95+k*.78,y-.42,.42,1.68+k*.78,y+.2,.54,m,.05) for k in range(3)]
        for k,x in enumerate((.95,1.35,2.95)): kiste(x-.2,y-.02,.52,x+.2,y+.14,.90,mat(w(['#e0a13a','#e9e1cd','#c0543a','#3f6660']),.9),.06,R.uniform(-.3,.3),None,-.25)
        kiste(1.3,2.1,.34,2.7,2.7,.38,h,.01); [kiste(x,y2,0,x+.04,y2+.04,.34,SCHWARZ()) for x in (1.35,2.6) for y2 in (2.15,2.6)]; [kiste(1.6,2.3,.38+k*.03,1.9,2.5,.408+k*.03,mat(w(BUNT),.6)) for k in range(3)]; tasse(2.3,2.4,.386)
        rohr((3.75,3.6,0),(3.75,3.6,1.5),.015,MESSING()); dreher(3.75,3.6,1.42,[(.22,0),(.13,.28)],mat('#ffdca0',.6,0,4),22); licht(3.75,3.5,1.45,34,'#ffc98a',.12,'POINT'); bild(1.2,1.35,2.2,2.05,D,['#e9e1cd',so,'#22262a','#c8862f',wa]); bild(2.5,1.45,3.0,2.0,D,['#22262a','#e0a13a','#c8452f','#e9e1cd']); pflanze(.35,3.9,0,1.5,'#d9cdb8',0,1.1)
    elif nr in (1,5):
        y=D-.65; regal(.2,1.7,D-.38,0,2.2,.36,6,h,lambda x,yy,z,hh,i: buch(x,yy,z,hh,i) if R.random()<.8 else pack(x,yy,z,hh,i,bmin=.1,bmax=.2),dicht=.85); kiste(1.95,D-.45,0,3.95,D,.55,h,.01); kiste(2.2,D-.12,.75,3.7,D-.06,1.6,SCHWARZ(),.01); kiste(2.23,D-.125,.78,3.67,D-.12,1.57,mat('#4a90c8',.3,0,2.2)); licht(2.95,D-.5,1.2,14,'#7ab8ff',1.2,gr2=.7,rot=(math.pi/2,0,0)); [kiste(2.3+k*.4,D-.127,.9,2.6+k*.4,D-.125,1.2+.1*(k%3),mat(w(['#ffd9a0','#c8452f','#ffffff']),.3,0,2)) for k in range(3)]
        rundtisch(2.0,2.2,.5,.74,h); [stuhl(2.0+.7*math.cos(a),2.2+.7*math.sin(a),rot=a-math.pi/2,m=mat('#e9e6df' if nr==1 else '#22262a',.5)) for a in (.4,2.0,3.5,5.2)]; pendel(2.0,2.2,1.65,mat(so,.4),.24,46,'#ffd9a0',H); dreher(2.0,2.2,.74,[(.05,0),(.09,.08),(.04,.18)],mat('#e9e1cd',.3),16); pflanze(3.7,2.9,0,1.5,'#22262a',0,1.1); licht(2,3.4,2.6,24,'#ffe2b8',1.)
    else:
        kiste(.5,1.9,.0,3.1,4.3,.3,h,.02); kiste(.55,1.95,.3,3.05,4.25,.52,mat('#f2ece0',.9),.06); kiste(.52,1.9,.34,3.08,3.4,.58,mat(so,.95),.06); kiste(.5,4.25,.0,3.1,4.35,1.2,mat('#6a4428',.5,struktur='holzx',farbe2='#4a2e1a'),.02); [kiste(x,3.65,.52,x+.75,4.15,.72,mat('#ffffff',.9),.08) for x in (.8,2.0)]
        kiste(3.3,3.8,0,3.85,4.35,.5,h,.01); dreher(3.57,4.05,.5,[(.06,0),(.08,.14),(.02,.22)],mat('#3f6660',.3),16); dreher(3.57,4.05,.72,[(.17,0),(.11,.2)],mat('#ffdca0',.6,0,4),20); licht(3.57,4.0,.8,30,'#ffc98a',.1,'POINT'); bild(1.1,1.45,2.5,2.15,D,['#22262a','#e0a13a','#c8452f','#3f6660','#e9e1cd']); licht(2,2.5,2.6,22,'#ffe2b8',1.1); pflanze(3.75,2.6,0,1.2,'#d9cdb8',1,1.)
    licht(2.1,1.0,2.6,14,'#ffe6c8',1.2)
# ------------------------------------------------ Empfang 7.5 x 4 x 6, zwei Cafes wie Laden
E_=(7.5,4.,6.,6.)
def empfang(nr):
    W,H,D,c=E_; R.seed(300+nr); st=['#d9d2c4','#3a3d40','#b99a78'][nr]; s2=['#c4bcab','#2c2f32','#a3835f'][nr]
    huelle(W,D,H,mat(st,.3,struktur='stein',farbe2=s2,skala=.9),mat(['#8d8578','#c9c2b4','#5a4a3c'][nr],.12,struktur='stein',farbe2=['#7a7266','#b9b1a1','#4a3c30'][nr],skala=.8),mat('#f0ece4',.8),mat(st,.35,struktur='stein',farbe2=s2,skala=.9))
    for i in range(26):
        x=.2+i*.28; 
        if 1.6<x<5.8: continue
        kiste(x,D-.09,.0,x+.12,D,H,mat('#7a5232',.4,struktur='holz',farbe2='#5d3c22'),.01)
    kiste(1.7,D-.06,.3,5.8,D-.02,3.4,mat(['#2b2f33','#a87f54','#e9e3d6'][nr],.35),.02); schrift(['41  EAST','MERIDIAN','THE  LYRIC'][nr],3.75,D-.09,2.55,.34,mat('#ffdf9a',.3,0,3.5),font=[FB,FR,SER][nr]); kiste(1.7,D-.10,3.42,5.8,D-.02,3.46,mat('#ffe6b8',.4,0,10)); licht(3.75,D-.5,3.4,60,'#ffe2b0',4,gr2=.08)
    kiste(2.3,3.7,0,5.2,4.4,1.1,mat(['#e9e3d6','#a87f54','#2b2f33'][nr],.2,struktur='stein',farbe2=['#d5cebf','#86603a','#22262a'][nr],skala=1.2),.02); kiste(2.2,3.6,1.1,5.3,4.45,1.15,mat('#1c1f22',.15),.01); monitor(3.2,4.1,1.15,.5,.3,math.pi); monitor(4.3,4.1,1.15,.5,.3,math.pi); dreher(5.0,3.95,1.15,[(.05,0),(.08,.12),(.04,.22)],WEISS(),16); [kugel(5.0+R.uniform(-.1,.1),3.95+R.uniform(-.1,.1),1.45+R.uniform(-.06,.1),.045,mat('#e8a0b0',.6)) for _ in range(14)]
    for s in (0,1):
        x=1.2 if s==0 else 6.3; m=mat(['#5b6a72','#8a4a34','#31584e'][nr],.8); kiste(x-.75,1.5,.14,x+.75,2.2,.42,m,.06); kiste(x-.75,2.05,.3,x+.75,2.3,.85,m,.07); rundtisch(x,1.1,.3,.42,mat('#1c1f22',.15)); pflanze(x+(-.9 if s==0 else .9),2.9,0,2.0,'#22262a',0,1.6)
    for i in range(3): x=1.9+i*1.85; rohr((x,2.9,3.1),(x,2.9,4),.006,SCHWARZ(),6); dreher(x,2.9,2.75,[(.34,0),(.36,.03),(.36,.12),(.34,.15)],mat('#ffe9c4',.5,0,5),30); licht(x,2.9,2.7,70,'#ffe6bf',.6)
    downs(W,D,H,4,3,26,'#ffeed2',.07)
def bar(): 
    R.seed(77); huelle(8,6,3.2,mat('#2c3a3a',.7),mat('#4a3222',.3,struktur='dielen',farbe2='#35221a',skala=.13),mat('#1b1a1a',.85),mat('#6a2f26',.8,struktur='ziegel',farbe2='#53241d',skala=.24)); kiste(1,5.6,0,7,6,1.0,mat('#4a2e1a',.3,struktur='holzx',farbe2='#35200f'),.01)
    for z in (1.25,1.7,2.15): kiste(1.2,5.72,z,6.8,5.95,z+.025,mat('#ffcf8a',.4,0,2.5)); x=1.25; 
    for z in (1.275,1.725,2.175):
        x=1.25
        while x<6.7: x+=flasche(x,5.78,z,.4,0)+.012
    licht(4,5.5,2.6,40,'#ffc070',5.5,gr2=.1); kiste(.9,3.5,0,7.1,4.1,1.05,mat('#5d3a20',.3,struktur='holz',farbe2='#3f2614'),.01); kiste(.8,3.35,1.05,7.2,4.15,1.11,mat('#2a1a10',.12),.015); rohr((.9,3.3,.2),(7.1,3.3,.2),.025,MESSING()); [hocker(1.3+i*.78,3.0,.78,mat('#3a2018',.4)) for i in range(8)]
    for x,y in ((1.2,1.3),(3.1,1.0),(4.9,1.35),(6.8,1.0)): rundtisch(x,y,.33,.74,mat('#5d3a20',.3)); [stuhl(x+s*.55,y,rot=-s*math.pi/2,m=mat('#2a1a10',.4)) for s in (-1,1)]; birne(x,y,1.95,staerke=18,watt=20,farbe='#ffc98a')
    [pendel(x,3.7,2.2,mat('#b98a45',.3,1.),.15,24,'#ffcf90') for x in (1.6,2.8,4.,5.2,6.4)]; schrift('TAP ROOM',4,5.68,2.82,.3,mat('#ffb050',.4,0,7),font=SER)
ALLE=[(f.__name__,f,L) for f in LAEDEN]+[('bar',bar,L)]+[('buero%d'%i,(lambda i=i: buero(i)),O) for i in range(8)]+[('wohn%d'%i,(lambda i=i: wohnung(i)),A_) for i in range(8)]+[('empfang%d'%i,(lambda i=i: empfang(i)),E_) for i in range(3)]
HELL={'jazz':1.9,'platten':1.5,'bar':1.25,'kaffee':.85,'buecher':.75,'pizza':.35,'technik':.45,'friseur':.2,'wohn':.75,'empf':.1,'bloom':-.1,'mode':-.1}
UMW={'jazz':.5,'platten':.6,'bar':.5}
if __name__=='__main__':
    import time,os
    nur=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='alle' else None; px,py,pr=(int(v) for v in (sys.argv[2] if len(sys.argv)>2 else '1024,512,96').split(','))
    for i,(n,f,(W,H,D,c)) in enumerate(ALLE):
        if nur and n not in nur: continue
        z=f'/home/claude/work/raum/out/{n}'
        if len(sys.argv)>3 and os.path.exists(z+'-t.png'): continue
        t=time.time(); R.seed(5+i); neu()
        try: f(); rechne(W,H,D,c,z,px,py,pr,belichtung=HELL.get(n,HELL.get(n[:4],0)),umwelt=UMW.get(n,.35)); print(n,round(time.time()-t,1),'s',flush=True)
        except Exception as e: import traceback; traceback.print_exc(); print('FEHLER',n,e,flush=True)
