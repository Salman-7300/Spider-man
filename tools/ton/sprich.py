"""Spricht alle Zeilen aus texte.py (Chatterbox, MIT) mit erfundenen Stimmen, die aus den CC0-Stimmen Thorsten und Kerstin
verformt sind. Jede Aufnahme wird mitgeschrieben und bei Versprechern neu gesprochen. Macht nach einer Unterbrechung weiter."""
import sys, os, zlib, re, json, time, difflib, numpy as np, soundfile as sf, librosa
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,os.getcwd())
from texte import liste
os.makedirs('refs',exist_ok=True); os.makedirs('roh',exist_ok=True)
REF={'haupt':('thorsten_emotional-medium',0,.88,1.05,1.15),'kobalt':('thorsten-high',None,.96,.98,.95),'orkan':('thorsten_emotional-medium',4,.70,.86,1.05),'sehne':('kerstin-medium',None,.92,.97,1.0),'enforcer':('thorsten_emotional-medium',1,.50,.80,.95),'schatten':('thorsten_emotional-medium',2,.66,.92,.9),
 'zm1':('thorsten-high',None,1.06,1.02,1.1),'zm2':('thorsten_emotional-medium',4,.95,1.08,1.15),'zm3':('thorsten_emotional-medium',5,.80,.95,1.0),'zf1':('kerstin-medium',None,1.05,1.02,1.1),'zf2':('kerstin-medium',None,1.22,1.09,1.15),'zf3':('kerstin-medium',None,.90,.94,1.05),
 'basalt':('thorsten-high',None,.60,.83,1.0),'abriss':('thorsten_emotional-medium',1,.44,.79,.95),
 'g1':('thorsten_emotional-medium',1,.62,.93,1.0),'g2':('thorsten_emotional-medium',2,.86,.97,1.05)}
SATZ='Die ganze Stadt schaut heute Abend zu mir hoch, und ich habe nicht vor, sie zu enttäuschen. Also los, bringen wir es zu Ende. Wer mich sucht, findet mich oben auf dem Dach.'
offen=[k for k in REF if not os.path.exists(f'refs/v_{k}.wav')]
if offen:
    from piper import PiperVoice, SynthesisConfig; import pyworld as pw
    for k in offen:
        n,sp,ton,ko,leb=REF[k]; V=PiperVoice.load(f'piper/de_DE-{n}.onnx'); a=np.concatenate([c.audio_float_array for c in V.synthesize(SATZ,SynthesisConfig(speaker_id=sp,length_scale=1.02,noise_scale=.6,noise_w_scale=.7))]).astype(np.float64); r=V.config.sample_rate
        f,t=pw.harvest(a,r,f0_floor=55,f0_ceil=500); s=pw.cheaptrick(a,f,t,r); ap=pw.d4c(a,f,t,r); m=np.exp(np.mean(np.log(f[f>0]))); f2=np.where(f>0,m*ton*(np.maximum(f,1)/m)**leb,0); q=np.clip(np.arange(s.shape[1])/ko,0,s.shape[1]-1); i=q.astype(int); j=np.minimum(i+1,s.shape[1]-1); w=q-i; b=pw.synthesize(f2,np.ascontiguousarray(s[:,i]*(1-w)+s[:,j]*w),ap,r); sf.write(f'refs/v_{k}.wav',b/abs(b).max()*.8,r); print('Stimme',k,round(m*ton),'Hz',flush=True)
from cb import Stimme; import hoer
glatt=lambda t: re.sub(r'[^a-zäöüß ]','',t.lower().replace('-',' ')).strip()
def putzen(w,sr=24000):
    """Stille weg, aber leise Anlaute (f, z, r) und Auslaute behalten: nach dem lauten Kern so weit nach aussen, wie noch etwas klingt"""
    e=librosa.feature.rms(y=w,frame_length=480,hop_length=120)[0]; k=np.where(e>max(.012,e.max()*.10))[0]; boden=np.percentile(e,8); leise=e>max(.0022,boden*2.2,e.max()*.006); a,b=k[0],k[-1]; l=0
    while a>0 and l<8: a-=1; l=0 if leise[a] else l+1            # hoert nach 40 ms Ruhe auf
    l=0
    while b<len(e)-1 and l<14: b+=1; l=0 if leise[b] else l+1
    a=max(a,k[0]-70); b=min(b,k[-1]+80); return w[max(0,a*120-240):min(len(w),b*120+480)]
Z='roh/stand.json'; stand=json.load(open(Z)) if os.path.exists(Z) else {}; L=liste(); t0=time.time(); S={}; besser={}
def gut(e): return e[1]>=(.90 if (e[4] if len(e)>4 else 1)<3 else .84)
def runde(auswahl,versuch):
    """Zeilen einer Stimme buendeln: das Formen des Klangs kostet am meisten und teilt sich so auf"""
    gruppen={}
    for nr,(v,x,g) in auswahl: gruppen.setdefault(v,[]).append((nr,x,g))
    for v,z in gruppen.items():
        if v not in S: S[v]=Stimme(f'refs/v_{v}.wav')
        while z:
            b=[]; T=[]
            while z and sum(map(len,T))<230 and len(b)<6:
                nr,x,g=z.pop(0); T.append(S[v].zeichen(x,gefuehl=g,temp=.60+.08*versuch,saat=versuch*7+nr,maxi=int(30+len(x)*2.6))); b.append((nr,x))
            for (nr,x),w in zip(b,S[v].klang(T)):
                k=v+'|'+x; roh=w; w=putzen(w); d=len(w)/24000; h=hoer.text(np.concatenate([np.zeros(4800,np.float32),w.astype(np.float32),np.zeros(4800,np.float32)]),24000); soll=.28+len(x)*.068
                q=difflib.SequenceMatcher(None,glatt(x),glatt(h)).ratio()-max(0,d/soll-1.55)*.5; alt=stand.get(k)
                if alt is None or q>alt[1]: p=f'roh/{v}_{zlib.crc32(x.encode()):08x}.wav'; sf.write(p,w,24000); stand[k]=[p,round(q,2),h,round(d,2),versuch]
                else: alt[4:]=[versuch]
                print(f'{len(stand)}/{len(L)} {time.time()-t0:.0f}s {v} {q:.2f} ({versuch}) {d:.1f}s | {x} | {h}',flush=True)
            json.dump(stand,open(Z,'w'),ensure_ascii=False,indent=0)
for a in range(0,len(L),60):          # das Wichtige zuerst ganz fertig machen
    for versuch in range(1,5):
        A=[(i,L[i]) for i in range(a,min(len(L),a+60)) if (lambda e: e is None or (not gut(e) and (e[4] if len(e)>4 else 1)<versuch))(stand.get(L[i][0]+'|'+L[i][1]))]
        if A: runde(A,versuch)
print('FERTIG',flush=True)
