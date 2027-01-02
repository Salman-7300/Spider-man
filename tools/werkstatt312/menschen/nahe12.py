import json,subprocess,sys
n,y,w,d=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),[float(x) for x in sys.argv[4].split(',')]
o=dict(b=1500,h=760,abstand=w,breit=5,fov=10,modelle=[dict(datei=f'zivi/fertig12/zivi-{n}.glb',clip=sys.argv[6] if len(sys.argv)>6 else 'civilian@idle',t=.3,dreh=x) for x in d]); m=len(d); o['cam']=[(m-1)*w/2,y,w*m/2/.0875/(1500/760)]; o['ziel']=[(m-1)*w/2,y,0]
subprocess.run(['node','/home/claude/work/zivi/schau.js',sys.argv[5],json.dumps(o)],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL)
