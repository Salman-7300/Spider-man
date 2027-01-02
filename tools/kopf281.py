"""Rebuild from the 2.80 tree (argv1) and the original 2.11 MakeHuman assets (argv2)."""
import numpy as np
from pathlib import Path
import json,struct,sys

def unit(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1.e-20)

def build(no):
    file=Path('assets')/('civilian'+(str(no) if no>1 else '')+'.glb')
    raw=(Path(sys.argv[1])/file).read_bytes()
    n=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+n]);buf=raw[28+n:]
    views=doc['bufferViews']
    data=[buf[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in views]
    def arr(i):
        a=doc['accessors'][i]
        return np.frombuffer(data[a['bufferView']],dtype={5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']],offset=a.get('byteOffset',0),count=a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]).reshape(a['count'],-1)
    def put(i,x):
        a=doc['accessors'][i]
        val=np.asarray(x,dtype=arr(i).dtype)
        assert np.isfinite(val).all() and not a.get('byteOffset',0)
        data[a['bufferView']]=val.tobytes()
        a['count']=len(val)
        if 'min' in a:a.update(min=val.min(0).tolist(),max=val.max(0).tolist())
    parts={m['name']:m['primitives'][0] for m in doc['meshes']}
    orig=(Path(sys.argv[2])/file).read_bytes()
    size=struct.unpack_from('<I',orig,12)[0]
    base=json.loads(orig[20:20+size])
    def source(i):
        d=base['bufferViews'][i]
        j=28+size+d.get('byteOffset',0)
        return orig[j:j+d['byteLength']]
    def read(a):
        return np.frombuffer(source(a['bufferView']),dtype='<f4' if a['componentType']==5126 else '<u2',offset=a.get('byteOffset',0),count=a['count']*(1 if a['type']=='SCALAR' else 3))
    for name in ['Body' ,'Eyes']:
        now=parts[name];old=next(m for m in base['meshes'] if m['name']==name)['primitives'][0]
        for k,id in {**now['attributes'],'ix':now['indices']}.items():
            src=base['accessors'][old['indices'] if k=='ix' else old['attributes'][k]]
            a=doc['accessors'][id]
            if k not in ['POSITION','NORMAL','ix']:
                put(id,arr(id)[:src['count']]);continue
            val=read(src).reshape(-1,3 if k!='ix' else 1)
            assert len(val)==src['count']
            P=val.copy()
            if k=='POSITION' and name=='Body':
                eye=next(m for m in base['meshes'] if m['name']=='Eyes')['primitives'][0]
                h=read(base['accessors'][eye['attributes']['POSITION']]).reshape(-1,3)[:,1].mean()
                x,y,z=P.T
                w=np.clip((y-h+.16)/.053,0,1)*np.clip((.14-abs(x))/.032,0,1)
                P=arr(id)[:len(P)]*(1-w[:,None])+P*w[:,None]
                # Smooth the malar surface without moving lip seams, nostrils or eyelids.
                faces=read(base['accessors'][old['indices']]).reshape(-1,3)
                A,B=faces.flatten(),np.roll(faces,1,1).flatten()
                u=y-h
                mask=w*np.exp(-((abs(x)-.051)/.025)**2-((u+.038)/.031)**2)*np.clip((z-.047)/.042,0,1)
                for _ in range(4):
                    avg=np.zeros_like(P);np.add.at(avg,A,P[B]);avg/=np.maximum(1,np.bincount(A,minlength=len(P)))[:,None]
                    P+=(avg-P)*(.48*mask[:,None])
                body=P
            if k=='NORMAL' and name=='Body':
                a0,b0,c0=body[faces].transpose(1,0,2)
                norm=np.zeros_like(P)
                for ids in faces.T:np.add.at(norm,ids,np.cross(b0-a0,c0-a0))
                P=unit(P*(1-mask[:,None]) +unit(norm)*mask[:,None])
            put(id,P)
        if name=='Body':
            for t in now['targets']:
                acc=doc['accessors'][t['POSITION']];acc['count']=len(body)
                sp=acc['sparse'];vi=sp['indices']['bufferView'];vv=sp['values']['bufferView']
                ix=np.frombuffer(data[vi],'<u2');keep=ix<len(body)
                val=np.frombuffer(data[vv],'<f4').reshape(-1,3)[keep]*.58
                sp['count']=int(keep.sum());data[vi]=ix[keep].tobytes();data[vv]=val.tobytes()
                acc.update(min=np.minimum(0,val.min(0)).tolist(),max=np.maximum(0,val.max(0)).tolist())
    doc['asset']['extras']['profil281']='MakeHuman CC0, original contours and softened malar region'
    b=bytearray()
    for v,d in zip(views,data):
        v.update(byteOffset=len(b),byteLength=len(d));b.extend(d);b.extend(bytes(-len(b)%4))
    doc['buffers']=[dict(byteLength=len(b))]
    t=json.dumps(doc,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
    file.write_bytes(struct.pack('<4s4I',b'glTF',2,len(t)+len(b)+28,len(t),0x4e4f534a)+t+struct.pack('<2I',len(b),0x004e4942)+b)
    print(file,sum(doc["accessors"][p["indices"]]["count"]//3 for p in parts.values()),len(b))
for no in range(1,9):build(no)
