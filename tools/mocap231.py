"""CMU BVH to body-relative, rig-independent motion channels for City Swing."""
import sys, json, io, hashlib
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks
def read(file):
    header,motion=file.read_text().split('MOTION')
    lines=motion.strip().splitlines()
    data=np.loadtxt(io.StringIO('\n'.join(lines[2:])))
    assert len(data)==int(lines[0].split()[-1]) and np.isfinite(data).all()
    assert abs(float(lines[1].split()[-1])-1/120)<1e-6
    pos={};rot={}; stack=[]; col=0
    for line in header.splitlines():
        p=line.split()
        if not p: continue
        if p[0] in ('ROOT','JOINT','End'): node=p[1]
        elif p[0]=='{': stack.append(node)
        elif p[0]=='}': stack.pop()
        elif p[0]=='OFFSET': off=np.array(p[1:],float)
        elif p[0]=='CHANNELS':
            channels=p[2:]
            assert channels[-3:]==['Zrotation','Yrotation','Xrotation']
            col+=len(channels)
            r=Rotation.from_euler('ZYX',data[:,col-3:col],degrees=True)
            if len(stack)==1:
                pos[node]=data[:,:3];rot[node]=r
            else:
                parent=stack[-2]
                pos[node]=pos[parent]+rot[parent].apply(off)
                rot[node]=rot[parent]*r
    assert col==data.shape[1]
    return pos
def unit(a):return a/np.linalg.norm(a,axis=-1,keepdims=True)
def body(p):
    def flat(v):
        a=v.copy();a[:,1]=0;return unit(a)
    x=flat(p['LeftUpLeg']-p['RightUpLeg'])
    z=np.cross(x,[0,1,0])
    def delta(a,b):
        d=p[a]-p[b]
        return np.stack([(d*x).sum(1),d[:,1],(d*z).sum(1)],axis=1)
    shoulder=delta('LeftArm','RightArm')
    spine=unit(delta('Neck','Hips'))
    height=p['Hips'][:,1]
    out=[np.arctan2(shoulder[:,2],shoulder[:,0]),spine[:,2],spine[:,0],height]
    for s in ('Left','Right'):
        u=delta(s+'ForeArm',s+'Arm');l=delta(s+'Hand',s+'ForeArm')
        length=np.linalg.norm(u[0])+np.linalg.norm(l[0])
        out.extend(((u+l)/length).T);out.extend((u/length).T)
        foot=delta(s+'Foot',s+'UpLeg')
        out.extend(foot.T)
    return gaussian_filter1d(np.array(out).T,1.9,axis=0)

if __name__ == '__main__':
    source = Path(sys.argv[1])
    takes = {}
    for key, file, a, b in [
        ('walk','02_01',134,266), ('run','02_03',49,141),
        ('jump','02_04',75,211), ('jab0','02_05',124,220),
        ('jab1','02_05',294,390), ('jab2','02_05',469,565),
        ('kick','74_03',186,266)]:
        q = body(read(source/(file+'.bvh')))[a:b+1:4].copy()
        assert len(q)==1+(b-a)//4 and np.isfinite(q).all()
        q[:,10:13]/=15
        q[:,19:22]/=15
        q[:,3]=(q[:,3]-q[:,3].mean())/15
        if key in ['walk','run']:
            diff=(q[-1]-q[0])/2
            for i,k in enumerate([1,.65,.25,.04]):
                q[i]+=diff*k
                q[-1-i]-=diff*k
        takes[key]=q.round(4).tolist()
    Path('mocap231.js').write_text('// CMU motion capture, NSF EIA-0196217. See docs/MOCAP231.md\nglobalThis.CITY_TAKES231='+json.dumps(takes,separators=(',',':'))+';\n')
