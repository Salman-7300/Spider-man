"""Spricht alle Zeilen aus texte.py mit den erfundenen Stimmen aus casting.py (Qwen3-TTS 1.7B Base, Apache 2.0).
Aufruf im Ordner der Stimmenwerkstatt (dort liegen neu/ref_*.wav und neu/besetzung.json): python3 sprich.py [stimme ...]
Jede Stimme hat zwei Vorlagen, ruhig und gerufen. Jede Aufnahme wird mitgeschrieben und bei Versprechern neu gesprochen.
Macht nach einer Unterbrechung dort weiter, wo es aufgehoert hat."""
import sys, os, zlib, re, json, time, difflib, numpy as np, soundfile as sf, librosa, pyworld as pw
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,os.getcwd())
from texte import liste, laut; from qw import Q, SR
from faster_whisper import WhisperModel
Z='roh3/stand.json'; os.makedirs('roh3',exist_ok=True); stand=json.load(open(Z)) if os.path.exists(Z) else {}; B=json.load(open('neu/besetzung.json')); nur=set(sys.argv[1:]); M=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2); q=Q('sprich'); R={}; t0=time.time()
glatt=lambda t: re.sub(r'\s+',' ',re.sub(r'[^a-zäöüß ]','',t.lower().replace('-',' ').replace('100%','hundert prozent').replace('100 %','hundert prozent').replace('82%','zweiundachtzig prozent').replace('82 %','zweiundachtzig prozent').replace('80','achtzig').replace('300','dreihundert').replace(' 6 ',' sechs ').replace('6 ','sechs ',1))).strip()
def f0(w): f,_=pw.harvest(w.astype(float),SR,f0_floor=50,f0_ceil=520); v=f[f>0]; return float(np.median(v)) if len(v)>8 else 0
def vorlage(v,l):
    if (v,l) not in R: w,_=sf.read(f"neu/ref_{v}_{'laut' if l else 'ruhig'}.wav",dtype='float32'); R[v,l]=(q.merke(w,B[v]['laut' if l else 'ruhig']),f0(w))
    return R[v,l]
def putzen(w):
    """Stille weg, leise Anlaute und Auslaute behalten"""
    e=librosa.feature.rms(y=w,frame_length=480,hop_length=120)[0]; k=np.where(e>max(.008,e.max()*.10))[0]
    if not len(k): return w
    boden=np.percentile(e,8); leise=e>max(.0016,boden*2.2,e.max()*.006); a,b=k[0],k[-1]; l=0
    while a>0 and l<8: a-=1; l=0 if leise[a] else l+1
    l=0
    while b<len(e)-1 and l<14: b+=1; l=0 if leise[b] else l+1
    a=max(a,k[0]-70); b=min(b,k[-1]+80); return w[max(0,a*120-240):min(len(w),b*120+480)]
def hoer(w): s,_=M.transcribe(np.concatenate([np.zeros(3200,np.float32),librosa.resample(w,orig_sr=SR,target_sr=16000),np.zeros(3200,np.float32)]),language='de',beam_size=4); return ' '.join(x.text.strip() for x in s)
L=[z for z in liste() if z[0] in B and (not nur or z[0] in nur)]; n=0
for i,(v,x,a) in enumerate(L):
    k=v+'|'+x; alt=stand.get(k)
    if alt and (alt[1]>=.90 or alt[4]>=4): continue
    l=laut(v,a,x)
    for versuch in range((alt[4] if alt else 0)+1,5):
        ref,h0=vorlage(v,l); w=putzen(q.sprich(x,ref,keim=versuch*101+zlib.crc32(x.encode())%97,T=.75+.05*versuch,mehr=int(30+len(x)*1.9))); d=len(w)/SR; h=hoer(w); soll=.35+len(x)*.072; h1=f0(w)
        g=difflib.SequenceMatcher(None,glatt(x),glatt(h)).ratio()-max(0,d/soll-1.6)*.4-max(0,.45-d/soll)*.8-(0 if not h0 or not h1 else max(0,abs(np.log2(h1/h0))-.42)*.6); alt=stand.get(k)
        if alt is None or g>alt[1]: p=f'roh3/{v}_{zlib.crc32(x.encode()):08x}.wav'; sf.write(p,w,SR); stand[k]=[p,round(float(g),2),h,round(d,2),versuch]
        else: alt[4]=versuch
        print(f"{len(stand)}/{len(L)} {time.time()-t0:.0f}s {v} {'laut' if l else 'ruhig'} {g:.2f} ({versuch}) {d:.1f}s F0 {h1:.0f}/{h0:.0f} | {x} | {h}",flush=True); json.dump(stand,open(Z+'.neu','w'),ensure_ascii=False,indent=0); os.replace(Z+'.neu',Z)
        if stand[k][1]>=.90: break
print('FERTIG',flush=True)
