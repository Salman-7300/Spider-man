"""Raeume zu einem Atlas: 4 x 8 Zellen. atlas.py <ordner> """
import sys,cv2,numpy as np,os,subprocess
O=sys.argv[1]; Z='/home/claude/v35/neu/assets/'
n=['deli','pizza','jazz','markt','kaffee','diner','platten','buecher','blumen','friseur','mode','technik','bar']+['empfang%d'%i for i in range(3)]+['buero%d'%i for i in range(8)]+['wohn%d'%i for i in range(8)]
A=np.zeros((4096,4096,3),np.uint8); T=np.full((1024,2048),255,np.uint8)
for i,x in enumerate(n):
    if not os.path.exists(f'{O}/{x}.png'): x='wohn3'
    b=cv2.imread(f'{O}/{x}.png'); t=cv2.imread(f'{O}/{x}-t.png',-1); r,c=divmod(i,4); b=cv2.resize(b,(1024,512),interpolation=cv2.INTER_CUBIC)
    l=cv2.cvtColor(b,cv2.COLOR_BGR2GRAY).astype(float)/255; print(x,round(l.mean(),3),round(np.median(l),3))
    A[r*512:r*512+512,c*1024:c*1024+1024]=b; T[r*128:r*128+128,c*512:c*512+512]=(cv2.resize(t,(512,128),interpolation=cv2.INTER_NEAREST)/257).astype(np.uint8)
cv2.imwrite('/home/claude/work/raum/atlas.png',A); cv2.imwrite('/home/claude/work/raum/atlas1.png',A[:2048][::-1]); cv2.imwrite('/home/claude/work/raum/atlas2.png',A[2048:][::-1]); [cv2.imwrite(Z+'raeume%d.webp'%(k+1),cv2.resize(A[k*2048:k*2048+2048],(2048,1024),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84]) for k in (0,1)]; cv2.imwrite(Z+'raeume-t.webp',T,[cv2.IMWRITE_WEBP_QUALITY,101])
