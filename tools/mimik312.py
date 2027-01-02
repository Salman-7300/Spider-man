"""3.12: dieselben 52 Gesichtsposen wie bisher (Namen, Reihenfolge, Staerke) fuer neu gebaute Passanten.
Aufruf: python3 tools/mimik312.py assets/civilian.glb [weitere ...]  - Dateien mit Posen bleiben unveraendert."""
import json,struct,sys
from pathlib import Path
import numpy as np
STAERKE=.58

def build(f):
    b=f.read_bytes(); h=struct.unpack_from('<I',b,12)[0]; doc=json.loads(b[20:20+h]); buf=bytearray(b[28+h:])
    def read(mesh):
        m=next(m for m in doc['meshes'] if m['name']==mesh); a=doc['accessors'][m['primitives'][0]['attributes']['POSITION']]; v=doc['bufferViews'][a['bufferView']]
        return m,np.frombuffer(bytes(buf),dtype='<f4',count=a['count']*3,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).copy()
    m,p=read('Body'); pr=m['primitives'][0]
    if pr.get('targets'): print(f.name,'hat schon Posen'); return
    eyes=read('Eyes')[1]; x,y,z=p.T; u=y-(eyes[:,1].min()+eyes[:,1].max())*.5; a=abs(x); sign=np.sign(x); L=[]
    # vier Grundposen
    front=np.clip((z-.061)/.041,0,1); g=lambda cx,cy,sx,sy: front*np.exp(-((a-cx)/sx)**2-((u-cy)/sy)**2)
    mouth,cheek,brow,lip,jaw=g(.024,-.065,.016,.011),g(.048,-.038,.021,.022),g(.029,.023,.023,.011),g(.007,-.068,.022,.009),g(.016,-.087,.036,.023)
    L+=[('Smile',(.004*sign*mouth,.006*mouth+.003*cheek,.004*cheek-.002*mouth)),('Concern',(-.003*sign*brow,.005*brow*(1-a/.035)-.005*mouth,-.002*cheek)),
        ('Speak',(-.004*sign*mouth,-.007*jaw-.003*lip,.0045*lip-.002*jaw)),('BrowRaise',(.001*sign*brow,.006*brow+.001*cheek,.002*brow))]
    def form(name,q,side=0):
        dx,dy,dz,X,Y,w,hh=q; v=np.exp(-((a-X)/w)**2-((u-Y)/hh)**2)*np.clip((z-.075)/.042,0,1)*.001
        if side: v=v*(x*side>0)
        L.append((name,(sign*dx*v,dy*v,dz*v)))
    S1=[('BrowDown',(-2,-4,1,.028,.022,.023,.012)),('BrowOuter',(1,5,0,.048,.023,.016,.012)),('Cheek',(1,4,3,.046,-.026,.018,.016)),('Squint',(0,3,1,.032,-.01,.016,.008)),('Dimple',(2,1,-3,.027,-.063,.014,.013)),('Sneer',(0,4,2,.014,-.049,.011,.014))]
    S2=[('Round',(-4,0,4,.02,-.065,.018,.012)),('Wide',(5,0,0,.022,-.065,.016,.011)),('LowerLip',(0,-4,2,.009,-.075,.02,.009)),('UpperLip',(0,3,2,.009,-.059,.019,.008)),('Puff',(4,0,4,.05,-.049,.018,.025)),('Chin',(0,3,3,.012,-.089,.024,.012)),('Nostril',(2,1,1,.014,-.036,.011,.008)),('JawOpen',(0,-9,-3,.017,-.089,.04,.019))]
    S3=[('LidDown',(0,-6,1,.032,.006,.017,.007)),('LidUp',(0,3,-1,.032,-.006,.018,.008)),('WideEye',(0,3,1,.031,.011,.021,.009)),('InnerBrow',(1,5,0,.016,.022,.015,.013)),('Temple',(2,1,-1,.056,.018,.019,.016)),
        ('CheekHollow',(-2,-1,-4,.049,-.047,.023,.02)),('NoseWing',(2,1,1,.012,-.038,.009,.008)),('LipPull',(3,3,1,.022,-.062,.014,.01)),('LipDrop',(1,-4,-1,.022,-.066,.015,.012)),('LowerStretch',(1,-3,1,.012,-.074,.015,.009)),
        ('LipRaise',(1,3,2,.011,-.056,.014,.009)),('Press',(-1,1,-3,.014,-.066,.023,.012)),('JawSide',(3,-1,0,.038,-.083,.032,.021)),('Crease',(-1,2,-2,.028,-.046,.012,.014))]
    for side,s in((-1,'L'),(1,'R')):
        for n,q in S1: form(n+s,q,side)
    for n,q in S2: form(n,q)
    for side,s in((-1,'L'),(1,'R')):
        for n,q in S3: form(n+s,q,side)
    def view(arr):
        buf.extend(bytes(-len(buf)%4)); doc['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=arr.nbytes)); buf.extend(arr.tobytes()); return len(doc['bufferViews'])-1
    m.setdefault('extras',{})['targetNames']=[n for n,_ in L]; m['weights']=[0]*len(L); pr['targets']=[]
    for name,d in L:
        d=np.stack(d,1).astype('<f4')*STAERKE; q=abs(d).max(1); i=np.where(q>.00010)[0]; i=np.sort(np.argsort(-q)[:8]) if len(i)<8 else i; i=i.astype('<u2'); assert q[i].min()>0,(f.name,name); d=d[i]
        pr['targets'].append({'POSITION':len(doc['accessors'])}); doc['accessors'].append(dict(type='VEC3',componentType=5126,count=len(p),min=np.minimum(0,d.min(0)).tolist(),max=np.maximum(0,d.max(0)).tolist(),
            sparse=dict(count=len(i),indices=dict(bufferView=view(i),componentType=5123),values=dict(bufferView=view(d)))))
    doc['asset'].setdefault('extras',{})['mimik312']=len(L); buf.extend(bytes(-len(buf)%4)); doc['buffers'][0]['byteLength']=len(buf); k=json.dumps(doc,separators=(',',':')).encode(); k+=b' '*(-len(k)%4)
    f.write_bytes(struct.pack('<4s4I',b'glTF',2,len(k)+len(buf)+28,len(k),0x4e4f534a)+k+struct.pack('<2I',len(buf),0x004e4942)+bytes(buf)); print(f.name,len(L),'Posen',f.stat().st_size//1024,'KB')
if __name__=='__main__':
    for n in sys.argv[1:]: build(Path(n))
