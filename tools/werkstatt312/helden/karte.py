"""Gebrauchsspuren fuer die Heldenanzuege: R Wolken (Russ, Schmutz), G Kratzer, B Risse. Nahtlos kachelbar."""
import numpy as np,cv2
from PIL import Image
n=512; rng=np.random.default_rng(312); ff=np.fft.fft2(rng.normal(size=(n,n))); fx=np.fft.fftfreq(n)[:,None]*n; fy=np.fft.fftfreq(n)[None]*n; r=np.hypot(fx,fy); r[0,0]=1
def wolke(e,lo,hi): a=np.real(np.fft.ifft2(np.fft.fft2(rng.normal(size=(n,n)))*r**-e*(r>=lo)*(r<=hi))); a=(a-a.mean())/a.std(); return a
R=wolke(1.35,2,200); R=np.clip(.5+R*.19,0,1)
# Kratzer: gerade und leicht gebogene Linien verschiedener Tiefe, doppelt so gross gezeichnet
G=np.zeros((n*2,n*2),np.float32)
def linie(x,y,w,l,t,b,kr):
    P=[]; 
    for i in range(18): P.append((x,y)); x+=np.cos(w)*l/17; y+=np.sin(w)*l/17; w+=kr
    P=np.array(P)
    for dx in(-2*n,0,2*n):
        for dy in(-2*n,0,2*n):
            L=np.zeros_like(G); q=np.round((P+[dx,dy])*16).astype(np.int32)
            if (q[:,0].max()<0) or (q[:,1].max()<0) or q[:,0].min()>32*n or q[:,1].min()>32*n: continue
            cv2.polylines(L,[q.reshape(-1,1,2)],False,1.,b,cv2.LINE_AA,4); np.maximum(G,L*t,out=G)
haupt=.55
for i in range(150): linie(*rng.uniform(0,2*n,2),haupt+rng.normal()*.55 if rng.random()<.6 else rng.uniform(0,3.14),rng.uniform(40,300),rng.uniform(.25,1),1 if rng.random()<.75 else 2,rng.normal()*.012)
for i in range(16):      # Buendel: schweres Entlangschrammen
    x,y=rng.uniform(0,2*n,2); w=rng.uniform(0,3.14)
    for k in range(rng.integers(5,11)): linie(x+rng.normal()*11,y+rng.normal()*11,w+rng.normal()*.05,rng.uniform(70,190),rng.uniform(.5,1),rng.integers(1,4),rng.normal()*.004)
G=cv2.resize(G,(n,n),interpolation=cv2.INTER_AREA); G=np.clip(G*1.25,0,1)
# Risse: Zellgrenzen mit verbogenem Gitter
yy,xx=np.mgrid[0:n,0:n]/n; wx,wy=wolke(1.6,3,60)*.016,wolke(1.6,3,60)*.016; X,Y=(xx+wx)%1,(yy+wy)%1; k=7; P=(np.stack(np.mgrid[0:k,0:k],-1).reshape(-1,2)+rng.uniform(.1,.9,(k*k,2)))/k; d=np.full((3,n,n),9.)
for px,py in P:
    dx=np.abs(X-px); dx=np.minimum(dx,1-dx); dy=np.abs(Y-py); dy=np.minimum(dy,1-dy); q=np.hypot(dx,dy); d=np.sort(np.concatenate([d,q[None]]),0)[:3]
B=1-np.clip((d[1]-d[0])*k*2.4,0,1); B=B**3
im=np.uint8(np.stack([R,G,B],-1)*255); Image.fromarray(im).save('/home/claude/v35/neu/assets/held312.webp',quality=88,method=6); cv2.imwrite('/home/claude/work/out/w_x.jpg',np.hstack([im[...,i] for i in range(3)])); import os; print(os.path.getsize('/home/claude/v35/neu/assets/held312.webp'))
