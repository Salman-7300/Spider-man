import json,struct,numpy as np,sys
b=open('base.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bn=b[28+n:]
CT={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8}
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(bn,CT[a['componentType']],a['count']*k,o).reshape(-1,k)
print(j['nodes'],[k for k in j['meshes'][0]['primitives'][0]['attributes']])
bin_=b'';V=[];A=[];P=[];S=20/32767
def add(x,ct,ty,t,**k):
    global bin_
    d=x.tobytes();bin_+=b'\0'*(-len(bin_)%4);V.append(dict(buffer=0,byteOffset=len(bin_),byteLength=len(d),target=t,**({'byteStride':x.shape[1]*x.itemsize} if t==34962 else {})));bin_+=d;A.append(dict(bufferView=len(V)-1,componentType=ct,count=len(x),type=ty,**k));return len(A)-1
for p in j['meshes'][0]['primitives']:
    at=p['attributes'];uv=[k for k in at if k.startswith('TEX')];po,no,u=acc(at['POSITION']),acc(at['NORMAL']),acc(at[sorted(uv)[-1]]);ix=acc(p['indices']).reshape(-1)
    q=np.zeros((len(po),4),np.int16);q[:,:3]=np.round(po/S);nn=np.zeros((len(po),4),np.int8);nn[:,:3]=np.round(no*127);uu=np.round(np.clip(u,0,1)*65535).astype(np.uint16)
    z=np.concatenate([q,nn.astype(np.int32),uu.astype(np.int32)],1);z,fi,inv=np.unique(z,axis=0,return_index=True,return_inverse=True);q,nn,uu=q[fi],nn[fi],uu[fi];ix=inv.reshape(-1)[ix].astype(np.uint16 if len(q)<65536 else np.uint32)
    P.append(dict(attributes=dict(POSITION=add(q,5122,'VEC3',34962,min=q[:,:3].min(0).tolist(),max=q[:,:3].max(0).tolist()),NORMAL=add(nn,5120,'VEC3',34962,normalized=True),TEXCOORD_1=add(uu,5123,'VEC2',34962,normalized=True)),indices=add(ix.reshape(-1,1),5123 if ix.dtype==np.uint16 else 5125,'SCALAR',34963),material=p['material']))
M=[]
for m in j['materials']:m={k:v for k,v in m.items() if k in('name','pbrMetallicRoughness')};M.append(m)
o=dict(asset=dict(version='2.0',generator='CITY SWING Werkzeug',extras=dict(title='Heldenbase',author='Salman-7300')),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name='Base',mesh=0,scale=[S]*3)],meshes=[dict(name='Base',primitives=P)],materials=M,accessors=A,bufferViews=V,buffers=[dict(byteLength=len(bin_)+(-len(bin_)%4))])
s=json.dumps(o,separators=(',',':')).encode();s+=b' '*(-len(s)%4);bin_+=b'\0'*(-len(bin_)%4);f=sys.argv[1];open(f,'wb').write(struct.pack('<III',0x46546C67,2,28+len(s)+len(bin_))+struct.pack('<II',len(s),0x4E4F534A)+s+struct.pack('<II',len(bin_),0x4E4942)+bin_);print((28+len(s)+len(bin_))//1024,'KB',[m['name'] for m in M])
