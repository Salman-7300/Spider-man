"""Mitschnitte (json aus aufnahme.js) beschneiden und zu assets/intro.bin packen: packe_intro.py ORDNER ZIEL"""
import sys,json,base64,struct,re,numpy as np
FINGER=re.compile('thumb|index|middle|ring|pinky',re.I)     # bei den Ganoven bleiben die Finger stehen
Q,Z=sys.argv[1:3]; BEREICH={'T1':(0,12.4),'T3':(0,12.6),'T4':(0,8.0),'T6':(0,9.1)}; KLANG={'sfx.kick','sfx.punch','sfx.web','sfx.thwip','sfx.swoosh','sfx.wucht','sfx.ton','sfx.koTreffer'}; WAS={'treff','staub','bruch','faden','strahl'}
K={'nimm':{}}; roh=b''
for n,(a,b) in BEREICH.items():
    D=json.load(open(f'{Q}/{n}.json')); k=D['kopf']; r=base64.b64decode(D['roh']); N=k['n']; m=min(N,int(b*30)+2); ab=len(roh); t=bytearray()
    def leg(o,g):
        s=len(t); t.extend(r[o:o+m*g]); 
        while len(t)%4: t.append(0)
        return s
    F={}
    for fn,f in k['figs'].items():
        if fn not in('salto','kobalt'):
            for x,p in [q for q in f['q'] if FINGER.search(q[0])]: f['fest'][x]=[round(v/32767,4) for v in struct.unpack('<4h',r[p+8*20:p+8*20+8])]
            f['q']=[q for q in f['q'] if not FINGER.search(q[0])]
        F[fn]={'ort':leg(f['ort'],12),'dreh':leg(f['dreh'],8),'huefte':leg(f['huefte'],12),'fest':f['fest'],'q':[[x,leg(p,8)] for x,p in f['q']],'da':f['da'][:m] if f['da'] else 0}
    ev=[e for e in k['ev'] if e[0]<=b and (e[1] in WAS or e[1] in KLANG)]
    st=k['strang'][:m] if k['strang'] else 0
    K['nimm'][n]={'fps':30,'n':m,'ab':ab,'figs':F,'ev':ev,'strang':st}; roh+=bytes(t); print(n,m,'Bilder',len(t)//1024,'KB',len(ev),'Ereignisse',{e[1] for e in ev})
j=json.dumps(K,separators=(',',':'),ensure_ascii=False).encode(); p=(4-(4+len(j))%4)%4
open(Z,'wb').write(struct.pack('<I',len(j))+j+b'\0'*p+roh); print('gesamt',(len(j)+len(roh))//1024,'KB, Kopf',len(j)//1024,'KB')
