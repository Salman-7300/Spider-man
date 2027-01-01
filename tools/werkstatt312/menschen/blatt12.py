import json,subprocess,sys
A=sys.argv[1].split(','); art=sys.argv[2]; f=lambda x:f'zivi/fertig12/zivi-{x}.glb'; H=dict(mika=1.722,lena=1.560,otto=1.614,yuna=1.4845,viktor=1.695,rosa=1.471,bruno=1.7425,amara=1.608,timo=1.636,nele=1.642,kenji=1.518,ines=1.5385)
L=[]
for n in A:
    if art=='kopf': o=dict(b=540,h=520,abstand=.42,breit=2.6,fov=14,modelle=[dict(datei=f(n),clip='civilian@idle',dreh=d) for d in(6,-48)],cam=[.21,H[n]+.02,3.6],ziel=[.21,H[n]-.035,0])
    if art=='ganz': o=dict(b=540,h=620,abstand=.85,breit=5,fov=16,modelle=[dict(datei=f(n),clip='civilian@idle',dreh=d) for d in(0,160)],cam=[.42,1.05,7.0],ziel=[.42,.90,0])
    if art=='gang': o=dict(b=540,h=620,abstand=.95,breit=5,fov=16,modelle=[dict(datei=f(n),clip=c,t=t,dreh=d) for c,t,d in(('civilian@walk',.3,30),('civilian@sit',.6,40))],cam=[.42,1.05,7.0],ziel=[.42,.80,0])
    L.append(o)
subprocess.run(['node','/home/claude/work/zivi/schau.js','/tmp/bl.jpg',json.dumps(L)],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL)
import cv2,numpy as np
B=[cv2.imread(f'/tmp/bl_{i}.jpg' if len(L)>1 else '/tmp/bl.jpg') for i in range(len(L))]
k=int(sys.argv[4]) if len(sys.argv)>4 else 3
while len(B)%k: B.append(B[0]*0)
cv2.imwrite(sys.argv[3],np.vstack([np.hstack(B[i:i+k]) for i in range(0,len(B),k)]),[1,90])
