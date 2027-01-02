import os; HIER=os.path.dirname(os.path.abspath(__file__))
"""Leere Raeume an die Helligkeit der vollen angleichen und zu einem Bild 2048 x 768 legen"""
import os,numpy as np
from PIL import Image
n=['deli','pizza','jazz','markt','kaffee','diner','platten','buecher','blumen','friseur','mode','technik']
W=Image.new('RGB',(2048,768)); R=HIER+'/../werkstatt312/raeume/out/'
for i,a in enumerate(n):
    p=HIER+f'/aus/leer/{a}.png'; v=Image.open(R+a+'.png').convert('RGB').resize((512,256),Image.LANCZOS)
    if not os.path.exists(p): print('fehlt',a); W.paste(v,(i%4*512,i//4*256)); continue
    l=np.asarray(Image.open(p).convert('RGB').resize((512,256),Image.LANCZOS)).astype(float); f=np.asarray(v).astype(float)
    t=np.asarray(Image.open(R+a+'-t.png').resize((512,256),Image.NEAREST)).astype(float); t=t if t.ndim==2 else t[...,0]; tl=np.asarray(Image.open(p.replace('.png','-t.png')).resize((512,256),Image.NEAREST)).astype(float); tl=tl if tl.ndim==2 else tl[...,0]
    m=np.abs(t-tl)<250
    # je Flaeche ein Faktor: Rueckwand, links, rechts, Boden, Decke
    y,x=np.mgrid[0:256,0:512]; u=(x+.5)/512-.5; h=.5-(y+.5)/256; r=np.maximum(np.abs(u),np.abs(h)); z=.25
    fl=np.where(r<z,0,np.where(np.abs(u)>np.abs(h),np.where(u<0,1,2),np.where(h<0,3,4))); aus=l.copy(); k=[]
    for q in range(5):
        s=m&(fl==q)
        if s.sum()>200: g=np.clip((np.median(f[s],0)+2)/(np.median(l[s],0)+2),.4,1.8)
        else: g=np.ones(3)
        k.append(g.round(2).tolist())
        aus[fl==q]=l[fl==q]*g
    print(a,int(m.mean()*100),'%',k); W.paste(Image.fromarray(np.clip(aus,0,255).astype(np.uint8)),(i%4*512,i//4*256))
W.save(HIER+'/../../assets/laeden313-leer.webp',quality=82,method=6); print(os.path.getsize(HIER+'/../../assets/laeden313-leer.webp'))
