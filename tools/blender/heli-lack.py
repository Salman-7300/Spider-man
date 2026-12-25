"""Lackbilder: python3 lack.py -> lack_polizei.webp, lack_news.webp, lack_rettung.webp"""
import cairocffi as C, numpy as np, cv2, math, random
from PIL import Image
W,H=2048,1280;ZMAX,ZMIN,YMIN,YMAX=5.45,-10.45,-1.45,3.35;S=W/(ZMAX-ZMIN);SY=640/(YMAX-YMIN)
ao=cv2.imread('ao.png',0).astype(np.float32)/255
# Loecher im Himmelslicht (Kanten) weich fuellen, damit keine schwarzen Saeume bleiben
m=(ao<.02).astype(np.uint8);ao8=cv2.inpaint((ao*255).astype(np.uint8),cv2.dilate(m,np.ones((3,3),np.uint8))&(cv2.boxFilter(m.astype(np.float32),-1,(41,41))<.8).astype(np.uint8),3,cv2.INPAINT_TELEA).astype(np.float32)/255
ao8=cv2.GaussianBlur(ao8,(0,0),1.1);ao8[cv2.erode(m,np.ones((9,9),np.uint8))>0]=1
def f(h):return tuple(int(h[i:i+2],16)/255 for i in(0,2,4))
class Seite:
    def __init__(s,c,a):s.c=c;s.a=a
    def x(s,z):return (ZMAX-z)*S if s.a else (z-ZMIN)*S
    def y(s,y):return (0 if s.a else 640)+(YMAX-y)*SY
    def weg(s,p,zu=True):
        s.c.new_path()
        for z,y in p:s.c.line_to(s.x(z),s.y(y))
        if zu:s.c.close_path()
    def flaeche(s,p,farbe,al=1):s.weg(p);s.c.set_source_rgba(*f(farbe),al);s.c.fill()
    def kurve(s,o,u,farbe,n=60,al=1):
        """Band zwischen zwei Funktionen z->y als Punktlisten"""
        from scipy.interpolate import PchipInterpolator as P
        o=sorted(o);u=sorted(u);a=P(*zip(*o));b=P(*zip(*u));z=np.linspace(o[0][0],o[-1][0],n);s.flaeche([(q,float(a(q))) for q in z]+[(q,float(b(q))) for q in z[::-1]],farbe,al)
    def linie(s,p,b,farbe,al=1,zu=False,runde=True):
        s.weg(p,zu);s.c.set_line_width(b*S);s.c.set_line_cap(C.LINE_CAP_ROUND if runde else C.LINE_CAP_BUTT);s.c.set_line_join(C.LINE_JOIN_ROUND);s.c.set_source_rgba(*f(farbe),al);s.c.stroke()
    def text(s,t,z,y,h,farbe,font='Inter Display',stil=C.FONT_SLANT_ITALIC,dick=C.FONT_WEIGHT_BOLD,mitte=True,weit=0,rand=None,dreh=0):
        c=s.c;c.save();c.translate(s.x(z),s.y(y));c.rotate(math.radians(dreh)*(1 if s.a else -1));c.select_font_face(font,stil,dick);c.set_font_size(h*SY/.72);b=[c.text_extents(q)[4]+weit*S for q in t];g=sum(b)-weit*S;x=-g/2 if mitte else 0
        for q,w in zip(t,b):
            c.move_to(x,0);c.text_path(q)
            if rand:c.set_line_width(rand[1]*S);c.set_line_join(C.LINE_JOIN_ROUND);c.set_source_rgb(*f(rand[0]));c.stroke_preserve()
            c.set_source_rgb(*f(farbe));c.fill();x+=w
        c.restore()
FEN=[[(4.10,-.55),(4.16,.28),(3.30,1.10),(2.30,1.14),(2.30,-.86),(3.86,-.86)]]       # Cockpittuer
def fugen(s,hell):
    d,l=('000000',.62),('ffffff',.16)
    def fuge(p,zu=True,b=.012):
        s.linie(p,b,d[0],d[1],zu);s.linie([(z-.010,y-.012) for z,y in p],.006,l[0],l[1],zu)
    def niet(p,ab=.075,zu=True):
        q=p+[p[0]] if zu else p
        for a,b in zip(q,q[1:]):
            L=math.hypot(b[0]-a[0],b[1]-a[1]);n=max(1,int(L/ab))
            for i in range(n):
                t=(i+.5)/n;x,y=s.x(a[0]+(b[0]-a[0])*t),s.y(a[1]+(b[1]-a[1])*t);s.c.arc(x,y,1.05,0,7);s.c.set_source_rgba(0,0,0,.34);s.c.fill();s.c.arc(x-.35,y-.45,.55,0,7);s.c.set_source_rgba(1,1,1,.30);s.c.fill()
    def rahmen(p,d):
        from shapely.geometry import Polygon
        return [tuple(q) for q in Polygon(p).buffer(d,join_style=2).exterior.coords][:-1]
    fuge(FEN[0]);niet(rahmen(FEN[0],.055))
    tuer=[(2.20,-.88),(2.20,1.14),(-.98,1.14),(-.98,-.88)];fuge(tuer);niet(rahmen(tuer,.055));fuge([(.61,-.88),(.61,1.14)],False,.009)
    # Spanten und Laengsstoesse
    for z in(-2.35,-3.15,-4.0):niet([(z,-.9),(z,1.3)],.07,False);fuge([(z,-.9),(z,1.3)],False,.007)
    for z in(-5.0,-5.8,-6.6,-7.1,-8.25):niet([(z,.35),(z,1.25)],.055,False);fuge([(z,.35),(z,1.25)],False,.007)
    niet([(-2.4,.92),(-8.8,.92)],.07,False)
    # Klappen an Triebwerk und Heck
    for p in([(1.05,1.42),(1.05,1.78),(-.45,1.86),(-.45,1.42)],[(-.55,1.42),(-.55,1.86),(-2.0,1.86),(-2.0,1.42)],[(-2.12,1.42),(-2.12,1.80),(-2.9,1.72),(-2.9,1.42)],[(-1.3,-.80),(-1.3,-.34),(-2.05,-.34),(-2.05,-.72)],[(-2.62,-.42),(-2.62,.52),(-3.02,.52),(-3.02,-.30)],[(4.62,-.34),(4.62,.08),(4.3,.2),(4.3,-.34)],[(-5.15,.66),(-5.15,.86),(-5.6,.86),(-5.6,.66)],[(.35,2.0),(.35,2.42),(-.75,2.42),(-.95,2.0)]):
        fuge(p);niet(rahmen(p,-.045))
        z0=min(q[0] for q in p);y0=(min(q[1] for q in p)+max(q[1] for q in p))/2;s.flaeche([(z0+.10,y0-.03),(z0+.10,y0+.03),(z0+.045,y0+.03),(z0+.045,y0-.03)],'15181c',.8)
    # Tankdeckel, Hinweise
    s.c.arc(s.x(-1.72),s.y(1.10),.075*S,0,7);s.c.set_line_width(1.6);s.c.set_source_rgba(0,0,0,.6);s.c.stroke();s.text('FUEL',-1.72,1.24,.035,'d8202a',stil=C.FONT_SLANT_NORMAL)
    s.text('RESCUE  >' if not s.a else '<  RESCUE',2.75,-.70,.032,hell,stil=C.FONT_SLANT_NORMAL);s.text('NO STEP',-.1,1.90-.03,.03,hell,stil=C.FONT_SLANT_NORMAL)
    s.linie([(-8.42,.40),(-8.42,1.40)],.045,'d8202a',.95,runde=False);s.text('DANGER',-8.64,1.22,.040,'d8202a',stil=C.FONT_SLANT_NORMAL)
def polizei(s):
    s.flaeche([(6,-2),(6,4),(-11,4),(-11,-2)],'12264a')
    s.kurve([(-10.45,1.9),(-9,1.02),(-6,.80),(-3,.30),(0,-.28),(3,-.46),(5.45,-.30)],[(-10.45,-2),(-9,.30),(-6,.20),(-3,-.9),(0,-1.5),(3,-1.5),(5.45,-1.5)],'e9edf1')
    s.kurve([(-10.45,2.06),(-9,1.12),(-6,.89),(-3,.41),(0,-.17),(3,-.36),(5.45,-.20)],[(-10.45,1.94),(-9,1.05),(-6,.83),(-3,.33),(0,-.25),(3,-.43),(5.45,-.27)],'f0b323')
    s.text('POLICE',.50,-.80,.34,'12264a',weit=.06);s.text('CITY POLICE',-6.05,.955,.13,'ffffff',weit=.02);s.text('N704CS',-4.32,.44,.10,'12264a',weit=.02)
    s.flaeche([(-8.4,3.4),(-10.5,3.4),(-10.5,2.62),(-9.1,2.62)],'e9edf1');s.linie([(-8.9,2.58),(-10.5,2.58)],.05,'f0b323',runde=False);s.text('7',-9.88,2.72,.30,'12264a');s.text('AIR UNIT',-.24,2.15,.125,'ffffff',weit=.02)
def news(s):
    s.flaeche([(6,-2),(6,4),(-11,4),(-11,-2)],'eef0f2')
    s.kurve([(-10.45,3.4),(-9.2,1.95),(-7,1.08),(-4,.62),(-1,-.10),(2,-.52),(5.45,-.55)],[(-10.45,-1.2),(-9.2,.2),(-7,.42),(-4,-.5),(-1,-1.5),(2,-1.6),(5.45,-1.6)],'bd262e')
    s.kurve([(-10.45,3.6),(-9.2,2.12),(-7,1.22),(-4,.78),(-1,.06),(2,-.40),(5.45,-.44)],[(-10.45,3.44),(-9.2,2.0),(-7,1.13),(-4,.68),(-1,-.04),(2,-.47),(5.45,-.50)],'1b2a41')
    s.text('SKYLINE',.75,-.84,.25,'ffffff',weit=.04);s.text('NEWS LIVE',-1.90,-.66,.17,'ffffff',weit=.02);s.text('N118SN',-4.75,.98,.12,'1b2a41',weit=.02)
    s.c.arc(s.x(-9.86),s.y(2.50),.30*S,0,7);s.c.set_source_rgb(*f('ffffff'));s.c.fill();s.text('SN',-9.86,2.40,.21,'bd262e');s.text('AIRCAM',-.24,2.14,.14,'1b2a41',weit=.02)
def rettung(s):
    s.flaeche([(6,-2),(6,4),(-11,4),(-11,-2)],'ecc92a')
    s.kurve([(-10.45,.9),(-8,.88),(-5,.80),(-3,.35),(-1,-.20),(2,-.26),(5.45,-.05)],[(-10.45,-2),(-8,-2),(-5,-1.6),(-3,-1.6),(-1,-1.6),(2,-1.6),(5.45,-1.6)],'b0232c')
    s.kurve([(-10.45,.98),(-8,.96),(-5,.88),(-3,.44),(-1,-.12),(2,-.18),(5.45,.04)],[(-10.45,.90),(-8,.88),(-5,.80),(-3,.35),(-1,-.20),(2,-.26),(5.45,-.05)],'ffffff')
    for i in range(9):s.flaeche([(-2.3-.36*i,-.78+.115*i),(-2.12-.36*i,-.78+.105*i),(-2.42-.36*i,.10+.055*i),(-2.60-.36*i,.10+.065*i)],'ffffff',.96 if i<7 else 0)
    s.text('RESCUE',.62,-.78,.34,'ffffff',weit=.05);s.text('AIR MEDICAL',-6.0,.62,.12,'ffffff',weit=.02);s.text('N511AR',-6.0,1.0,.09,'7a1118',weit=.02)
    for i in range(6):s.flaeche([(-9.0-.02*i,3.35-.22*i),(-10.5,3.35-.22*i),(-10.5,3.24-.22*i),(-9.0,3.24-.22*i)],'b0232c')
    s.text('MEDIC 1',-.24,2.14,.14,'b0232c',weit=.02)
ALLE={'polizei':(polizei,'e9edf1'),'news':(news,'1b2a41'),'rettung':(rettung,'7a1118')}
rng=np.random.default_rng(5);rau=cv2.GaussianBlur(rng.random((H//4,W//4)).astype(np.float32),(0,0),6);rau=cv2.resize((rau-rau.mean())/rau.std(),(W,H))
fein=cv2.GaussianBlur(rng.random((H,W)).astype(np.float32),(0,0),.8);fein=(fein-.5)
for n,(mal,hell) in ALLE.items():
    sf=C.ImageSurface(C.FORMAT_ARGB32,W,H);c=C.Context(sf);c.set_antialias(C.ANTIALIAS_BEST)
    for a in(True,False):
        c.save();c.rectangle(0,0 if a else 640,W,640);c.clip();s=Seite(c,a);mal(s);fugen(s,hell);c.restore()
    b=np.frombuffer(bytes(sf.get_data()),np.uint8).reshape(H,sf.get_stride()//4,4)[:,:W,:3].astype(np.float32)/255
    b*= (1-.62*(1-ao8))[...,None]*(1+.012*rau+.05*fein)[...,None]
    # Russ hinter dem Auspuff, Staub unten
    for a in(True,False):
        s=Seite(None,a);yy,xx=np.mgrid[0:640,0:W];z=(ZMAX-xx/S) if a else (ZMIN+xx/S);y=YMAX-yy/SY;t=np.clip((-3.1-z)/3.2,0,1);k=np.exp(-((y-(1.62-.28*t))/(.10+.22*t))**2)*np.where(z<-3.05,(1-t)**1.5,0)*.55;d=np.clip((-.75-y)/.5,0,1)*.13
        q=b[(0 if a else 640):(640 if a else 1280)];q*=(1-k)[...,None];q[:]=q*(1-d[...,None])+np.array([.30,.36,.42])*d[...,None]
    b=np.clip(b*255,0,255).astype(np.uint8);Image.fromarray(b[...,::-1]).save(f'lack_{n}.webp',quality=88,method=6);Image.fromarray(b[...,::-1]).save(f'lack_{n}.png')
