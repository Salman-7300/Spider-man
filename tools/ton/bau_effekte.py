"""Baut assets/ton/effekte.ogg (alle kurzen Geraeusche und Schleifen hintereinander) und effekte.json.
Quellen: nur Aufnahmen unter CC0, siehe assets/ton/QUELLEN.md. Aufruf im Ordner mit fsd/ und oga/."""
import numpy as np, subprocess, json, sys, os, glob
from scipy.signal import butter, sosfilt, resample_poly
SR=44100; ZIEL=sys.argv[1] if len(sys.argv)>1 else 'aus'; os.makedirs(ZIEL,exist_ok=True); rng=np.random.default_rng(7)
def lade(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout; return np.frombuffer(r,np.float32).astype(np.float64)
def F(n): return lade(f'fsd/{n}.wav')
def filt(x,art,f,o=2): return sosfilt(butter(o,f,art,fs=SR,output='sos'),x)
def cut(x,a,b): return x[int(a*SR):int(b*SR)].copy()
def blende(x,ein=.002,aus=.03):
    x=x.copy(); n=int(ein*SR); m=min(len(x)-1,int(aus*SR)); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.cos(np.linspace(0,np.pi/2,m))**2; return x
def spitze(x,s=.89): return x*(s/max(1e-9,abs(x).max()))
def rms(x,db): return x*(10**(db/20)/max(1e-9,np.sqrt(np.mean(x**2))))
def weich(x,g=1.0): return np.tanh(x*g)/np.tanh(g)
def tempo(x,f):      # hoeher und kuerzer
    n=int(len(x)/f); return np.interp(np.arange(n)*f,np.arange(len(x)),x)
def anfang(x,s=.12,vor=.003):
    i=np.argmax(abs(x)>s*abs(x).max()); return x[max(0,i-int(vor*SR)):]
def misch(*l):
    n=max(int(b*SR)+len(a) for a,b in l); y=np.zeros(n)
    for a,b in l: i=int(b*SR); y[i:i+len(a)]+=a
    return y
def bauch(f0,f1,d,v):      # tiefer Druck unter dem Schlag
    t=np.arange(int(d*SR))/SR; f=f1+(f0-f1)*np.exp(-t*18); return v*np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*(4.2/d))*np.minimum(1,t/.002)
def raum(x,d=.5,anteil=.16,tp=3800):      # Hall einer Strassenschlucht
    n=int(d*SR); h=rng.standard_normal(n)*np.exp(-np.arange(n)/SR*(6.9/d)); h=filt(filt(h,'low',tp),'high',160); h[:int(.012*SR)]=0
    for t,v in ((.021,.5),(.034,.36),(.052,.3),(.079,.2)): h[int(t*SR)]+=v*6
    k=len(x)+n; w=np.fft.irfft(np.fft.rfft(x,k)*np.fft.rfft(h/np.sqrt((h**2).sum()),k),k); return np.concatenate([x,np.zeros(n)])+w*anteil
def schleife(x,ueber=.35):      # nahtlos: das Ende geht in den Anfang ueber
    u=int(ueber*SR); y=x[:-u].copy(); w=np.linspace(0,np.pi/2,u); y[:u]=x[:u]*np.sin(w)+x[-u:]*np.cos(w); return y
P={}      # Name -> (Signal, ist Schleife)
def tu(n,x,s=False): P[n]=(x,s)

# ---- Schlaege: Koerpertreffer aus dem Archiv, darunter Druck, oben ein Knacken ----
H=lambda n:anfang(lade(f'oga/independent_nu_ljudbank-hits_and_punches/hits/hit{n:02d}.mp3.flac')); C=lambda n:anfang(lade(f'oga/independent_nu_ljudbank-break_crunch_impact/impcrunch/impactcrunch{n:02d}.mp3.flac'))
T=lambda n:anfang(lade(f'oga/wet_towel_on_body/wet_towel_on_body-{n:02d}.flac')) if os.path.exists(f'oga/wet_towel_on_body/wet_towel_on_body-{n:02d}.flac') else anfang(lade(glob.glob(f'oga/wet_towel_on_body/**/*-{n:02d}.flac',recursive=True)[0]))
for i,n in enumerate((3,13,17,14,32,30,23,18)): tu(f'schlag_l{i}',blende(spitze(weich(spitze(misch((spitze(filt(H(n)[:int(.30*SR)],'high',70)),0),(bauch(150,75,.10,.35),0)),1),1.3),.80),.001,.10))
for i,n in enumerate((36,35,37,25,33,20,22,21)): tu(f'schlag_m{i}',blende(spitze(weich(spitze(misch((spitze(H(n)[:int(.46*SR)]),0),(bauch(120,56,.17,.55),0),(filt(spitze(T(5+i*3)[:int(.16*SR)]),'high',900)*.22,.002)),1),1.6),.90),.001,.16))
for i,(n,k) in enumerate(((36,4),(8,1),(37,3),(7,2),(35,4))): tu(f'schlag_s{i}',blende(spitze(weich(spitze(misch((spitze(H(n)[:int(.6*SR)]),0),(spitze(anfang(F(395361)))*.6,0),(bauch(98,41,.34,.95),.004),(spitze(C(k)[:int(.35*SR)])*.34,.006)),1),2.0),.96),.001,.22))
for i,(n,k) in enumerate(((36,3),(8,1),(35,2))): tu(f'schlag_f{i}',blende(spitze(weich(spitze(raum(misch((spitze(H(n)[:int(.6*SR)]),0),(spitze(anfang(F(348243)))*.7,0),(bauch(92,33,.62,1.2),.005),(spitze(C(k)[:int(.5*SR)])*.42,.008),(spitze(filt(anfang(F(430977))[:int(1.3*SR)],'low',1400))*.42,.012)),.7,.22),1),2.2),.98),.001,.4))
for i,n in enumerate((7,28,2)): tu(f'koerper{i}',blende(spitze(misch((spitze(filt(H(n)[:int(.5*SR)],'low',1500)),0),(bauch(85,48,.2,.5),0),(filt(spitze(T(8+i)[:int(.2*SR)]),'low',2600)*.4,.05))),.8,.001) if False else spitze(blende(misch((spitze(filt(H(n)[:int(.5*SR)],'low',1500)),0),(bauch(85,48,.2,.5),0),(filt(spitze(T(8+i)[:int(.2*SR)]),'low',2600)*.4,.05)),.001,.2),.8))
# ---- Luft: Fausthiebe und grosse Boegen ----
for i,n in enumerate((395342,395341,395336,395339,395353,395352,395368)): tu(f'wusch{i}',spitze(blende(filt(F(n),'high',110),.01,.06),.6))
tu('wuschgross0',spitze(blende(cut(filt(F(402238),'high',90),.2,1.5),.03,.3),.6)); tu('wuschgross1',spitze(blende(cut(filt(F(402204),'high',90),.05,1.1),.03,.3),.6))
# ---- Schritte auf Beton: jeder Fuss einzeln ausgeschnitten ----
def schritte(x,n,abst=.2,d=.16):
    e=np.convolve(abs(filt(x,'high',120)),np.ones(300)/300,'same'); r=[]; e=e.copy()
    while len(r)<n and e.max()>0: i=int(e.argmax()); r.append(i); e[max(0,i-int(abst*SR)):i+int(abst*SR)]=0
    return [x[max(0,i-int(.022*SR)):i+int(d*SR)] for i in sorted(r)]
for i,q in enumerate(schritte(F(418545),8)): tu(f'lauf{i}',spitze(blende(filt(q,'high',60),.004,.07),.7))
for i,q in enumerate((schritte(F(52285),5)+schritte(F(431902),3))): tu(f'geh{i}',spitze(blende(filt(q,'high',90),.004,.07),.6))
# ---- Autos ----
tu('motorleer',rms(schleife(cut(F(386792),.2,5.2)),-19),True); tu('motorfahrt',rms(schleife(cut(F(385930),.2,6.2)),-18),True); tu('motorhoch',rms(schleife(cut(F(385932),.2,6.2)),-17),True); tu('diesel',rms(schleife(cut(F(186935),.2,5.9)),-18),True)
q=cut(F(426021),.16,1.24); tu('quietsch',spitze(blende(filt(q,'high',350),.03,.12),.7)); tu('quietschdauer',rms(schleife(filt(cut(F(426021),.30,1.16),'high',350),.22),-18),True)
A,B=F(331540),F(331542)
for n,x,a,b in (('hupekurz0',A,1.86,2.34),('hupekurz1',B,1.42,1.86),('hupekurz2',F(164626),.82,1.45),('hupekurz3',B,2.68,3.20),('hupekurz4',B,5.86,7.10),('hupekurz5',A,7.32,7.72),('hupelang0',A,10.86,12.95),('hupelang1',B,13.38,14.55),('hupelang2',B,15.84,17.70),('hupelang3',A,4.16,5.10)): tu(n,spitze(blende(raum(cut(x,a,b),.6,.14),.004,.12),.62))
tu('luftbremse0',spitze(blende(filt(cut(F(393663),.48,1.75),'high',300),.01,.3),.6)); tu('luftbremse1',spitze(blende(filt(cut(F(263116),2.20,3.0),'high',300),.004,.3),.6))
tu('tuerauf',spitze(blende(cut(lade('oga/door_opening.wav'),.06,.62),.004,.1),.7)); tu('tuerzu0',spitze(blende(anfang(F(369051))[:int(.6*SR)],.001,.2),.85)); tu('tuerzu1',spitze(blende(cut(F(387983),2.77,3.2),.004,.1),.85))
tu('krach0',spitze(weich(spitze(blende(raum(misch((spitze(cut(F(426021),1.38,2.6)),0),(bauch(80,36,.4,.7),0)),.7,.18),.001,.4),1),1.6),.95)); tu('krach1',spitze(weich(spitze(blende(raum(misch((spitze(anfang(F(420356))[:int(1.9*SR)]),0),(bauch(74,34,.4,.7),0)),.7,.18),.001,.5),1),1.6),.95))
for i,p in enumerate(sorted(glob.glob('oga/sfx_breaking*/**/bfh1_metal_hit_0*.ogg',recursive=True))[:5]): tu(f'blech{i}',spitze(blende(anfang(lade(p))[:int(.9*SR)],.001,.25),.7))
for i,(x,a,b) in enumerate(((F(389804),.29,.75),(F(389793),.11,.62),(F(389793),.76,1.28),(F(245410),0,2.1),(F(173601),0,2.2),(lade('oga/glass_breaking.wav'),.03,1.0))): tu(f'glas{i}',spitze(blende(cut(x,a,b),.001,.18),.75))
# ---- Sirenen: zwei echte Tonfolgen, sauber geschnitten ----
tu('sirenelang',rms(schleife(cut(F(159753),4.62,14.42),.35),-17),True); tu('sireneschnell',rms(schleife(cut(F(159743),1.62,6.72),.20),-17),True)
# ---- Hubschrauber: Blattschlag und Turbine getrennt ----
tu('rotor',rms(schleife(cut(F(187681),1.5,6.2),.3),-18),True); tu('turbine',rms(schleife(filt(cut(F(184412),.1,5.9),'high',260),.3),-19),True)
# ---- Wucht aus der Ferne: Knall, Einschlag, Donner ----
for i,(n,b) in enumerate(((435414,1.8),(434430,2.6),(434431,2.2))): tu(f'knall{i}',spitze(weich(spitze(blende(misch((spitze(F(n)[:int(b*SR)]),0),(bauch(88,30,.6,.6),0)),.001,.5),1),1.5),.95))
tu('knallgross',spitze(blende(F(418970)[:int(4.6*SR)],.001,1.4),.97)); tu('donner0',spitze(blende(filt(cut(F(394071),2.0,7.0),'low',5200),.05,1.6),.95)); tu('donner1',spitze(blende(filt(cut(F(240791),.75,4.6),'low',5200),.02,1.2),.95)); tu('wucht',spitze(blende(F(430977)[:int(3.0*SR)],.001,1.2),.95))
# ---- Leute ----
tu('beifall0',rms(blende(cut(F(432329),.3,6.2),.2,1.3),-20)); tu('beifall1',rms(blende(cut(F(432332),.5,5.2),.05,1.2),-20)); tu('jubel',rms(blende(cut(F(397434),2.0,7.0),.15,1.6),-19)); tu('hurra',rms(blende(cut(F(333420),.1,3.1),.05,.4),-18)); tu('raunen',rms(blende(cut(F(333412),.05,2.7),.08,.6),-19)); tu('menge',rms(schleife(cut(F(424866),.5,11.7),.8),-22),True)

aus=[]; karte={}; z=int(.06*SR); pos=z; aus.append(np.zeros(z))
for n,(x,s) in P.items():
    x=np.clip(x,-1,1)
    if s: x=np.concatenate([x[-int(.04*SR):],x,x[:int(.04*SR)]]); karte[n]=[round((pos+int(.04*SR))/SR,4),round((len(x)-2*int(.04*SR))/SR,4),1]
    else: karte[n]=[round(pos/SR,4),round(len(x)/SR,4)]
    aus+=[x,np.zeros(z)]; pos+=len(x)+z
y=np.concatenate(aus).astype(np.float32); print(len(P),'Klaenge',round(len(y)/SR,1),'s'); y.tofile('/tmp/e.f32')
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','/tmp/e.f32','-c:a','libvorbis','-q:a','4.5',ZIEL+'/effekte.ogg'],check=True); json.dump(karte,open(ZIEL+'/effekte.json','w'),separators=(',',':')); print(os.path.getsize(ZIEL+'/effekte.ogg')/1e6,'MB')
if '--einzeln' in sys.argv:
    os.makedirs(ZIEL+'/einzeln',exist_ok=True)
    import soundfile as sf
    for n,(x,s) in P.items(): sf.write(f'{ZIEL}/einzeln/{n}.wav',np.clip(x,-1,1),SR)
