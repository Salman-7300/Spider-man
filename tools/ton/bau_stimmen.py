"""roh3/*.wav (sprich.py) -> assets/ton/stimmen.bin + stimmen.json. Aufruf im Ordner der Aufnahmen: python3 bau_stimmen.py ZIEL
Jede Zeile wird gesaeubert, auf gleiche Lautheit gebracht, bekommt den Klang ihrer Figur und liegt als eigene Opus-Datei in der Kette."""
import sys, os, re, difflib, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from texte import *
R=24000; ziel=sys.argv[1]; GRENZE=float(os.environ.get('GRENZE','.75')); rng=np.random.default_rng(5)
glatt=lambda t: re.sub(r'\s+',' ',re.sub(r'[^a-zäöüß ]',' ',t.lower())).strip()+('?' if t.strip().endswith('?') else '')   # Frage und Aussage klingen verschieden
hp=lambda x,f: sosfilt(butter(2,f,'hp',fs=R,output='sos'),x); tp=lambda x,f: sosfilt(butter(2,f,'lp',fs=R,output='sos'),x)
def hall(x,lang,an,dumpf=3500):
    n=int(R*lang*3); h=rng.standard_normal(n)*np.exp(-np.arange(n)/(R*lang/2.2)); h[:int(R*.012)]=0; h=tp(h,dumpf); h/=np.sqrt((h**2).sum()); y=fftconvolve(np.concatenate([x,np.zeros(int(R*lang))]),h)[:len(x)+int(R*lang)]; return np.concatenate([x,np.zeros(len(y)-len(x))])+an*y
def spaet(x,ms,g): n=int(R*ms/1000); return np.concatenate([x,np.zeros(n)])+g*np.concatenate([np.zeros(n),x])
def fluestern(x):
    import pyworld as pw; f,t=pw.harvest(x,R); s=pw.cheaptrick(x,f,t,R); y=pw.synthesize(np.zeros_like(f),s,np.ones_like(s),R)[:len(x)]; y=np.pad(y,(0,len(x)-len(y))); return hp(y,700)
def tief(x,ht,koerper):
    """Tonhoehe und Klangkoerper getrennt senken (nur BASALT und ABRISS)"""
    import pyworld as pw; f,t=pw.harvest(x,R,f0_floor=50,f0_ceil=520); s=pw.cheaptrick(x,f,t,R); a=pw.d4c(x,f,t,R); n=s.shape[1]; q=np.clip(np.arange(n)/koerper,0,n-1); i=q.astype(int); j=np.minimum(i+1,n-1); w=q-i
    y=pw.synthesize(f*2**(ht/12),np.ascontiguousarray(s[:,i]*(1-w)+s[:,j]*w),np.ascontiguousarray(a[:,i]*(1-w)+a[:,j]*w),R); return np.pad(y,(0,max(0,len(x)-len(y))))[:len(x)]
TIEF=json.load(open('neu/tief.json')) if os.path.exists('neu/tief.json') else {}
def figur(v,x):
    """Nur ein Hauch: Helm, Halle, Fluestern. Die Stimme selbst soll menschlich bleiben."""
    if v in TIEF: x=tief(x,*TIEF[v])
    if v=='kobalt': y=spaet(hp(tp(x,7200),150),6.5,.5); return .82*np.pad(x,(0,len(y)-len(x)))+.18*y
    if v=='orkan': return hall(x+.22*tp(x,190),.30,.09)
    if v in ('enforcer','abriss'): return hall(x+.25*tp(x,170),.24,.08,2600)
    if v=='basalt': return x+.25*tp(x,170)
    if v=='schatten': w=fluestern(x); n=int(R*.034); y=x+np.concatenate([np.zeros(n),w])[:len(x)]*.30; return hall(y,.42,.12,5200)
    return hp(x,75)
def lautheit(x):
    b=np.lib.stride_tricks.sliding_window_view(np.pad(hp(x,110)**2,(0,960)),960)[::240].mean(1); b=b[b>b.max()*.03]; return np.sqrt(b.mean())
stand=json.load(open('roh3/stand.json')); bin_=b''; J={'stimmen':{},'held':{},'boss':{},'gegner':{}}; weg=[]
for k,e in stand.items():
    v,t=k.split('|',1)
    if re.search(r'\d',e[2]): e[1]=max(e[1],difflib.SequenceMatcher(None,glatt(t),glatt(e[2].replace('100%','hundert Prozent').replace('100 %','hundert Prozent').replace('82%','zweiundachtzig Prozent').replace('82 %','zweiundachtzig Prozent').replace('80','achtzig').replace('300','dreihundert').replace('6','sechs'))).ratio())
    if t in ('Jaaa!','Fester!'): e[1]=1   # gedehnt gesprochen, die Mitschrift kuerzt nur
    if e[1]<GRENZE: weg.append((round(e[1],2),v,t,e[2])); continue
    x,_=sf.read(e[0]); x=x.astype(np.float64); f=int(R*.012); x[:f]*=np.linspace(0,1,f); g=int(R*.03); x[-g:]*=np.linspace(1,0,g); x=x/max(1e-6,lautheit(x))*.1
    y=figur(v,x); y=y/lautheit(y)*.118; m=abs(y).max(); y=np.where(abs(y)>.6,np.sign(y)*(.6+.32*np.tanh((abs(y)-.6)/.32)),y) if m>.6 else y
    film=t in {**HELDEN,**BOSSE}.get(v,{}).get('film',[]); eile=min(1.12,max(1,len(y)/R/2.6)) if film else 1   # im Film muss die Zeile ins Bild passen, sonst bleibt das Tempo der Aufnahme
    p=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-',*(['-af','atempo=%.3f'%eile] if eile>1 else []),'-c:a','libopus','-b:a','30k','-application','audio','-f','ogg','-map_metadata','-1','-fflags','+bitexact','-'],input=y.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
    J['stimmen'].setdefault(v,{})[glatt(t)]=[len(bin_),len(p),round(len(y)/R/eile,2)]; bin_+=p
da=lambda v,t: glatt(t) in J['stimmen'].get(v,{})
for q,n in ((HELDEN,'held'),(BOSSE,'boss')):
    for v,d in q.items(): J[n][v]={a:[t for t in l if da(v,t)] for a,l in d.items() if a!='film'}; J[n][v]={a:l for a,l in J[n][v].items() if l}
for v in ('g1','g2','g3','g4'): J['gegner'][v]=[t for t in GEGNER[v] if da(v,t)]
open(ziel+'/stimmen.bin','wb').write(bin_); json.dump(J,open(ziel+'/stimmen.json','w'),ensure_ascii=False,separators=(',',':'))
print(sum(map(len,J['stimmen'].values())),'Zeilen',len(bin_)//1024,'KB',round(sum(x[2] for s in J['stimmen'].values() for x in s.values())),'s'); print('ausgelassen',len(weg)); [print(*w) for w in weg]
