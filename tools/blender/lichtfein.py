import numpy as np,cv2
a=np.load('licht.npy').astype(np.float32);leer=(a.sum(2)<=0).astype(np.uint8)
# Luecken zwischen den Inseln fuellen, damit der Filter nicht ins Schwarze greift
f=a.copy();m=1-leer
for k in range(12):
    n=cv2.blur(f*m[...,None],(3,3));w=cv2.blur(m.astype(np.float32),(3,3));neu=(m==0)&(w>0);f[neu]=(n/np.maximum(w,1e-6)[...,None])[neu];m=m|neu.astype(np.uint8)
b=np.clip(np.log1p(f*16)/5,0,1);b=cv2.medianBlur(b.astype(np.float32),3)
q=(b*255).astype(np.uint8);q=cv2.fastNlMeansDenoisingColored(q,None,9,9,5,15);b=q.astype(np.float32)/255;b=cv2.bilateralFilter(b,7,.05,3);f=np.expm1(b*5)/16
c=f*.8;c=c/(1+c*.35);s=np.where(c<.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055)
cv2.imwrite('/home/claude/work/proto/assets/base-licht.jpg',(np.clip(s,0,1)*255).astype(np.uint8)[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,84])
d=np.load('ao.npy').astype(np.float32);d=cv2.fastNlMeansDenoising((np.clip(d,0,1)*255).astype(np.uint8),None,10,5,15).astype(np.float32)/255;d=.30+.70*d;d=cv2.resize(d,(1024,1024),interpolation=cv2.INTER_AREA);cv2.imwrite('/home/claude/work/proto/assets/base-ao.jpg',(d*255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,84])
