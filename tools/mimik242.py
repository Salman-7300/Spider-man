"""Generate sparse facial blend shapes, preserving the existing bind pose and materials."""
import json,struct,sys
from pathlib import Path
import numpy as np

def build(f):
    b=f.read_bytes()
    h=struct.unpack_from('<I',b,12)[0]
    doc=json.loads(b[20:20+h])
    buf=bytearray(b[28+h:])
    def read(mesh):
        m=next(m for m in doc['meshes'] if m['name']==mesh)
        a=doc['accessors'][m['primitives'][0]['attributes']['POSITION']]
        v=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and v.get('byteStride',12)==12
        return m,np.frombuffer(buf,dtype='<f4',count=a['count']*3,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).copy()
    m,p=read('Body')
    if m['primitives'][0].get('targets'): return
    _,eyes=read('Eyes')
    x,y,z=p.T
    h=y-(eyes[:,1].min()+eyes[:,1].max())*.5
    a=abs(x)
    front=np.clip((z-.061)/.041,0,1)
    def g(cx,cy,sx,sy):
        return front*np.exp(-((a-cx)/sx)**2-((h-cy)/sy)**2)
    mouth=g(.024,-.065,.016,.011)
    cheek=g(.048,-.038,.021,.022)
    brow=g(.029,.023,.023,.011)
    lip=g(.007,-.068,.022,.009)
    jaw=g(.016,-.087,.036,.023)
    sign=np.sign(x)
    targets={
        'Smile':(.004*sign*mouth,.006*mouth+.003*cheek,.004*cheek-.002*mouth),
        'Concern':(-.003*sign*brow,.005*brow*(1-a/.035)-.005*mouth,-.002*cheek),
        'Speak':(-.004*sign*mouth,-.007*jaw-.003*lip,.0045*lip-.002*jaw),
        'BrowRaise':(.001*sign*brow,.006*brow+.001*cheek,.002*brow)
    }
    def view(array):
        buf.extend(bytes(-len(buf)%4))
        doc['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=array.nbytes))
        buf.extend(array.tobytes())
        return len(doc['bufferViews'])-1
    m.setdefault('extras',{})['targetNames']=list(targets)
    m['weights']=[0]*4
    pr=m['primitives'][0];pr['targets']=[]
    for name,d in targets.items():
        delta=np.stack(d,axis=1).astype('<f4')
        idx=np.where(np.max(abs(delta),axis=1)>.00014)[0].astype('<u2')
        assert len(idx)>5 and np.isfinite(delta).all()
        delta=delta[idx]
        sparse=dict(count=len(idx),indices=dict(bufferView=view(idx),componentType=5123),values=dict(bufferView=view(delta)))
        pr['targets'].append({'POSITION':len(doc['accessors'])})
        doc['accessors'].append(dict(type='VEC3',componentType=5126,count=len(p),min=np.minimum(0,delta.min(0)).tolist(),max=np.maximum(0,delta.max(0)).tolist(),sparse=sparse))
    buf.extend(bytes(-len(buf)%4))
    doc['buffers'][0]['byteLength']=len(buf)
    head=json.dumps(doc,separators=(',',':')).encode();head+=b' '*(-len(head)%4)
    data=struct.pack('<4s4I',b'glTF',2,len(head)+len(buf)+28,len(head),0x4e4f534a)+head+struct.pack('<2I',len(buf),0x004e4942)+buf
    print(f,len(data))
    assert len(data)<1800000
    f.write_bytes(data)
if __name__=='__main__':
    for i in range(1,9):build(Path('assets')/('civilian'+(str(i) if i>1 else '')+'.glb'))
