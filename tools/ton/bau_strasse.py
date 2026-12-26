"""Strassenbett (stereo), Strassenmusiker (Gitarre, Eimer) und die kurzen epischen Einsaetze. Quellen CC0."""
import numpy as np, subprocess, sys, os, json
from scipy.signal import butter, sosfilt
SR=44100; Z=sys.argv[1]; os.makedirs(Z,exist_ok=True); rng=np.random.default_rng(11)
def lade(p,ch=1):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout,np.float32).astype(np.float64); return a if ch==1 else a.reshape(-1,ch)
def gib(n,x,q):
    x=np.clip(x,-1,1).astype(np.float32); ch=1 if x.ndim==1 else x.shape[1]; subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-c:a','libvorbis','-q:a',str(q),f'{Z}/{n}.ogg'],input=x.tobytes(),check=True); print(n,round(len(x)/SR,1),'s',round(os.path.getsize(f'{Z}/{n}.ogg')/1e6,2),'MB')
f=lambda x,a,h,o=2: sosfilt(butter(o,h,a,fs=SR,output='sos'),x,axis=0)
def schleife(x,u):
    u=int(u*SR); y=x[:-u].copy(); w=np.linspace(0,np.pi/2,u); w=w if x.ndim==1 else w[:,None]; y[:u]=x[:u]*np.sin(w)+x[-u:]*np.cos(w); return y
def rms(x,db): return x*(10**(db/20)/np.sqrt(np.mean(x**2)))
# Strasse: New Yorker Aufnahme links und zeitversetzt rechts, dazu Paris leise fuer Leute auf dem Gehweg
a=f(lade('fsd/212186.wav'),'high',60); b=f(lade('fsd/263523.wav'),'high',90); a=a[int(1.2*SR):int(27.6*SR)]; n=len(a); r=np.roll(a,int(11.3*SR)); b=np.resize(b[int(.8*SR):int(24.8*SR)],n)
a/=np.sqrt(np.mean(a**2)); r/=np.sqrt(np.mean(r**2)); b/=np.sqrt(np.mean(b**2)); st=np.stack([a+.25*r+.45*b,r+.25*a+.45*np.roll(b,int(7.7*SR))],1); st=np.tanh(rms(schleife(st,1.8),-20)*1.6)/1.6; gib('strasse',st,3)
# Gitarre: ruhiges Stueck auf Nylonsaiten und eine Schrammelfolge
g=lade('mus/Etirwer (Looped)_0.ogg'); g=rms(f(g,'high',70),-19); u=int(.02*SR); g[:u]*=np.linspace(0,1,u); g[-SR:]*=np.linspace(1,0,SR); gib('gitarre1',g,1.5)
g=lade('fsd/127336.wav'); g=rms(f(g,'high',80),-19); g=np.concatenate([g,g]); g[-2*SR:]*=np.linspace(1,0,2*SR); gib('gitarre2',np.tanh(g*1.2)/1.2,1.5)
# Eimer: ein Strassentrommler, 104 Schlaege, mit Geisterschlaegen und kleinen Ungenauigkeiten
def kurz(p,d,hz=None):
    x=lade(p); i=np.argmax(abs(x)>.12*abs(x).max()); x=x[max(0,i-60):][:int(d*SR)].copy(); x*=np.exp(-np.arange(len(x))/SR/(d*.42)); return x/abs(x).max()
tief=[kurz('oga/sfx_breaking_and_falling/bfh1_hit_02.ogg',.34),kurz('oga/sfx_100_v2/sfx100v2_wood_hit_01.ogg',.3)]; mitte=[kurz('oga/sfx_100_v2/sfx100v2_wood_hit_02.ogg',.24),kurz('oga/sfx_breaking_and_falling/bfh1_wood_hit_02.ogg',.22)]; rand=[kurz('oga/100-CC0-SFX_0/hit_02.ogg',.12),kurz('oga/100-CC0-SFX_0/metal_02.ogg',.10)]; topf=[kurz('oga/100-CC0-wood-metal-SFX/wood_hit_03.ogg',.26)]
A='T.r.mr.rT.T.mrrr'; B='T.rTmr.rT.rTmrmr'; C='T.r.mrTr..T.mrpr'; D='TTmrTTmrTmrmmmmp'; folge=[A,B,A,C,A,B,C,D]*2; s=60/104/4; y=np.zeros(int((len(folge)*16*s+1)*SR))
for t,m in enumerate(folge):
    for i,z in enumerate(m):
        if z=='.': 
            if rng.random()<.35: z='g'
            else: continue
        x={'T':tief,'m':mitte,'r':rand,'p':topf,'g':rand}[z]; x=x[rng.integers(len(x))]; v={'T':1,'m':.78,'r':.40,'p':.62,'g':.14}[z]*(1.12 if i%4==0 else 1)*rng.uniform(.85,1.08); rt=rng.uniform(.97,1.03)*(1.0 if z!='m' else 1.12); x=np.interp(np.arange(int(len(x)/rt))*rt,np.arange(len(x)),x); k=int(((t*16+i+(.16 if i%2 else 0))*s+rng.normal(0,.005)+.01)*SR); y[k:k+len(x)]+=x*v
h=rng.standard_normal(int(.35*SR))*np.exp(-np.arange(int(.35*SR))/SR*18); h=f(f(h,'low',4200),'high',250); h/=np.sqrt((h**2).sum()); k=len(y)+len(h); y=y+.20*np.fft.irfft(np.fft.rfft(y,k)*np.fft.rfft(h,k),k)[:len(y)]; gib('eimer',np.tanh(rms(y,-17)*1.7)/1.7,2)
# Epische Einsaetze: genau auf dem Schlag geschnitten, mit Wucht darunter
import librosa
w=lade('fsd/430977.wav',2)[:int(2.6*SR)]; w=w/abs(w).max(); teile=[]; karte=[]; pos=0
for p,t0,d in (('mus/a_dispirited_epic.wav',21.25,5.2),('mus/corrupted_minds_2.mp3',42.25,5.6),('mus/A Legend Will Rise.mp3',45.75,5.6),('mus/corrupted_minds_2.mp3',119.0,5.4)):
    x=lade(p,2); m=x.mean(1); on=librosa.onset.onset_strength(y=m[int((t0-.5)*SR):int((t0+.7)*SR)].astype(np.float32),sr=SR,hop_length=128); t=t0-.5+int(on.argmax())*128/SR; x=x[int((t-.012)*SR):int((t+d)*SR)].copy(); x*=10**(-13/20)/np.sqrt(np.mean(x[:2*SR]**2)); k=len(x); a=int(2.4*SR); x[-a:]*=(np.cos(np.linspace(0,np.pi/2,a))**1.5)[:,None]; x[:200]*=np.linspace(0,1,200)[:,None]; x[:len(w)]+=w*.55; x=np.tanh(x*1.1)/1.1; teile+=[x,np.zeros((int(.1*SR),2))]; karte.append([round(pos/SR,4),round(k/SR,4)]); pos+=k+int(.1*SR); print('epos',p.split('/')[-1],round(t,2))
gib('epos',np.concatenate(teile),3.5); json.dump(karte,open(Z+'/epos.json','w')); print(karte)
s=lade('mus/Heavy_ConceptB.wav',2); s=s*(10**(-16/20)/np.sqrt(np.mean(s**2))); gib('sieg',np.tanh(s),3)
