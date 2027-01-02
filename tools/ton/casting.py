"""casting.py [stimmen]: je Stimme zwei bis drei Fassungen erfinden, messen, die beste behalten -> neu/ref_<stimme>_ruhig|laut.wav + besetzung.json"""
import sys,os,json,difflib,re,time,numpy as np; from qw import *; from besetzung import *; import librosa,pyworld as pw; from faster_whisper import WhisperModel
q=Q('design'); m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2); J=json.load(open('neu/besetzung.json')) if os.path.exists('neu/besetzung.json') else {}; gl=lambda t: re.sub(r'[^a-zäöüß ]','',t.lower())
def misst(w,a,b):
    y=librosa.resample(w,orig_sr=SR,target_sr=16000); s,_=m.transcribe(y,language='de',beam_size=5,word_timestamps=True); W=[x for z in s for x in z.words]; tx=' '.join(x.word.strip() for x in W); r=difflib.SequenceMatcher(None,gl(a+' '+b),gl(tx)).ratio(); n=len(a.split()); f0,_=pw.harvest(w.astype(float),SR,f0_floor=50,f0_ceil=520); v=f0[f0>0]
    if len(W)<=n: return r,tx,0,0,None,0
    a0,b0=W[n-1].end,W[n].start; i,j=int((a0-.08)*SR),int((b0+.12)*SR); z=w[i:max(j,i+2400)]; e=np.convolve(z**2,np.ones(480)/480,'same'); c=(i+int(np.argmin(e)))/SR; k=int(c*SR); v2=f0[:max(20,int(c*200))]; v2=v2[v2>0]; med=float(np.median(v2)) if len(v2) else 0; la=20*np.log10((np.sqrt((w[k:]**2).mean())+1e-6)/(np.sqrt((w[:k]**2).mean())+1e-6)); return r,tx,med,float(np.percentile(12*np.log2(v/np.median(v)),95)-np.percentile(12*np.log2(v/np.median(v)),5)),c,float(la)
for n in (sys.argv[1:] or B):
    if n in J and not sys.argv[1:]: continue
    was,a,b,(lo,hi)=B[n]; best=None
    for k in range(int(os.environ.get('VIEL','3'))):
        t=time.time(); w=q.entwirf(a+' '+b,was+L+N,11+k*7+int(os.environ.get('AB','0'))); r=misst(w,a,b); f=0 if lo<=r[2]<=hi else min(abs(r[2]-lo),abs(r[2]-hi))/40; p=r[0]*3-f+min(r[3],16)/40+min(max(r[5],0),6)/20-(9 if r[4] is None else 0); print(f'{n:9s} {k} {len(w)/SR:4.1f}s in {time.time()-t:4.0f}s  gut {r[0]:.2f} F0 {r[2]:.0f} Spanne {r[3]:.1f} laut +{r[5]:.1f} dB  Punkte {p:.2f} | {r[1]}',flush=True)
        if best is None or p>best[0]: best=(p,w,r,11+k*7+int(os.environ.get('AB','0')))
        if r[0]>.96 and f==0 and k>=1: break
    p,w,r,s=best; c=int((r[4] or len(w)/SR*.6)*SR); schreib(f'neu/ref_{n}_ruhig.wav',w[:c]); schreib(f'neu/ref_{n}_laut.wav',w[c:]); schreib(f'neu/ref_{n}.wav',w); J[n]={'keim':s,'F0':round(r[2]),'gut':round(r[0],2),'ruhig':a,'laut':b}; json.dump(J,open('neu/besetzung.json','w'),ensure_ascii=False,indent=1)
