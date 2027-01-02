import json,numpy as np,glob,struct,os
def read(f):
 buf=open(f,'rb').read()
 a=struct.unpack_from('<I',buf,12)[0]
 j=json.loads(buf[20:20+a])
 bin=bytearray(buf[28+a:])
 def arr(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];return np.frombuffer(bin,offset=a.get('byteOffset',0)+v.get('byteOffset',0),dtype={5126:'f',5121:'B',5123:'H',5125:'I',5122:'h',5120:'b'}[a['componentType']],count=a['count']*{'VEC3':3,'VEC4':4,'VEC2':2,'SCALAR':1}[a['type']]).reshape(a['count'],-1)
 return j,bin,arr
# Rebuild from unmodified 2.25 assets. Run from game root with input root as argument.
import sys,io,copy
from PIL import Image
from scipy.spatial.transform import Rotation
from scipy.spatial import cKDTree
def save(f,j,data):
 b=bytearray()
 for i,v in enumerate(j['bufferViews']):
  v.update(byteOffset=len(b),byteLength=len(data[i]))
  b.extend(data[i]);b.extend(bytes(-len(b)%4))
 j['buffers']=[dict(byteLength=len(b))]
 t=json.dumps(j,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
 open(f,'wb').write(struct.pack('<4s4I',b'glTF',2,len(t)+len(b)+28,len(t),0x4e4f534a)+t+struct.pack('<2I',len(b),0x004e4942)+b)
def norm(x):return x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-10)
def bake(f):
 src=sys.argv[1]+'/'+f
 j,b,A=read(src);data=[b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]for v in j['bufferViews']]
 def put(i,x):
  a=j['accessors'][i];x=x.astype(A(i).dtype)
  if a.get('byteOffset',0):
   j['bufferViews'].append(dict(buffer=0,target=34963));data.append(b'');a.update(bufferView=len(data)-1,byteOffset=0)
  data[a['bufferView']]=x.tobytes();a['count']=len(x)
  if 'min' in a:a.update(min=x.min(0).tolist(),max=x.max(0).tolist())
 name=f.split('/')[-1][:-4].split('-')[-1];civ='civilian' in f;hero='held-' in f;boss='boss-' in f
 if civ:
  num=int(name[8:] or 1)-1
  eyes=A(j['meshes'][1]['primitives'][0]['attributes']['POSITION']).mean(0)
  # Sculpt brow, nose, cheeks and hair separately in bind coordinates.
  for mesh in j['meshes']:
   tag=mesh['name'].lower()
   if tag not in ('body','hair'):continue
   attr=mesh['primitives'][0]['attributes']
   i=attr['POSITION'];p=A(i).copy()
   def sculpt(v):
    x,y,z=v.T;a=abs(x);h=y-eyes[1]
    if tag=='hair':
     top=np.clip((h-.019)/.088,0,1)**2
     wave=np.sin(x*92+z*37+num)*np.cos(z*62)
     return np.stack([x+top*((num%3-1)*.024+.004*wave),y+top*(.008+.004*(num%4)+.003*wave),z+top*.011*np.sin(num*4)],1)
    def g(c,d,u,w):return np.exp(-((a-c)/u)**2-((h-d)/w)**2)*np.clip((z-.018)/.071,0,1)
    X=x*(1+.085*np.cos(num*3)*g(.045,-.081,.047,.03)+.14*np.sin(num*4)*g(.012,-.036,.016,.018))
    Y=y+(.002+.003*np.sin(num*2))*g(.032,.024,.027,.014)-.002*g(.019,-.098,.041,.016)
    Z=z+.005*g(.057,-.029,.026,.023)+.003*g(.014,-.067,.024,.009)+(.002+.005*np.cos(num*2))*g(.004,-.037,.016,.018)
    return np.stack([X,Y,Z],1)
   q=sculpt(p);k=attr['NORMAL']
   D=np.stack([(sculpt(p+d)-sculpt(p-d))/.0002 for d in np.eye(3)*.0001],1)
   put(k,norm(np.linalg.solve(D,A(k)[...,None])[...,0]));put(i,q)
 else:
  P,N,U,J,W,I=[A(i).copy() for i in range(6)]
  def tex(i):
   z=np.array(Image.open(io.BytesIO(data[j['images'][i]['bufferView']])).convert('RGB'))
   u=U%1;return z[(u[:,1]*len(z)).astype(int),(u[:,0]*z.shape[1]).astype(int)].astype(float)
  rgb=tex(0);light=tex(3).max(1)
  sw=[U[np.argmin(np.linalg.norm(rgb-c,axis=1)+light*2)] for c in [25,75,154,229]]+[U[np.argmax(light+.25*rgb.mean(1))]]
  verts=[];ns=[];uv=[];bones=[]
  def plate(points,d,th,bone,tone,scale=.77):
   # Taper front and back edges. Each facet has a hard normal and a palette swatch.
   poly=np.array(points);n=len(poly);x,y=poly.T
   if x@np.roll(y,-1)<y@np.roll(x,-1):poly=poly[::-1]
   center=poly.mean(0)
   rings=[]
   for r,t in [(.85,-th),(1,-th*.32),(scale,0)]:
    X,H=(center+(poly-center)*r).T
    rings.extend(zip(X,d+t-.18*(abs(X)-abs(center[0])),-H))
   def tri(a,b,c,k):
    pt=np.array([rings[a],rings[b],rings[c]])
    nn=np.cross(pt[1]-pt[0],pt[2]-pt[0])
    verts.extend(pt);ns.extend([nn/np.linalg.norm(nn)]*3);bones.extend([bone]*3)
    uv.extend(sw[k]+np.array([[0,0],[.0002,0],[0,.0002]]))
   for i in range(n):
    for o,k in [(0,0),(n,2 if tone in (0,1,3) else 1)]:
     a=i+o;l=(i+1)%n+o
     tri(a,l,l+n,k);tri(a,l+n,a+n,k)
   for i in range(1,n-1):
    tri(0,i+1,i,0);tri(2*n,2*n+i,2*n+i+1,tone)
  # Each profile defines shoulder span, elevation, louvre count, surface and visor.
  span,h,count,c,v={
   'abriss':(.71,2.38,4,2,.087),'enforcer':(.665,2.245,3,1,.047),
   'schatten':(.465,2.315,2,0,.022),'reflex':(.565,2.24,3,3,.04),
   'brecher':(.646,2.23,3,2,.064),'duellant':(.52,2.19,2,3,.025),
   'werfer':(.49,2.165,3,1,.04),'flink':(.48,2.22,1,0,.019),
   'waechter':(.61,2.28,3,1,.056),'schlaeger':(.51,2.12,2,1,.036),
   'stuermer':(.586,2.21,2,2,.033)}[name]
  for s in (-1,1):
   def shield(points,*args):plate([(s*x,h)for x,h in points],*args)
   arm=9 if s>0 else 33
   slim=name in ('schatten','flink','duellant')
   angled=name in ('stuermer','reflex','werfer')
   scale=.78 if s<0 and name in ('duellant','werfer','schlaeger') else 1
   top=h-.15*(1-scale)
   end=span*scale
   if slim:
    shield([(.165,1.97),(.154,top),(.245,top-.047),(.381,2.02),(.29,1.91)],.155,.315,4,c)
   else:
    shield([(.246,2.05),(.316,top-.052),(end-.065,top),(end,top-.105),(end-.021,1.916),(.364,1.874)],.216,.412,arm,c)
   for k in range(count):
    y=2.108-k*.063; x=end-.084
    shield([(.31,y-.039),(x,y+.01),(x+.046,y+.006),(.341,y-.076)],.251,.062,arm,4 if k==0 else 0)
   # Split faceplate, illuminated slit and jaw baffles
   d=P[J[:,0]==6,1].max()+.016
   shield([(.002,2.376),(.108,2.414 if angled else 2.393),(.124,2.337),(.013,2.322)],d,.098,6,0)
   shield([(.009,2.355),(.101,2.385 if angled else 2.367),(.103,2.351),(.012,2.338)],d+.009,.019,6,4)
   shield([(.013,2.311),(.113,2.329),(.093,2.235),(.032,2.199)],d-.009,.128,6,c)
   # Bracers taper towards the wrist.
   shield([(.51,1.753),(.64,1.81),(.79,1.652),(.694,1.548),(.562,1.635)],.202+v,.198+v,arm+1,c)
   for k in range(count):
    x=.568+.032*k
    shield([(x,1.714),(x+.03,1.739),(x+.072,1.642),(x+.042,1.622)],.221+v,.051,arm+1,4 if k==0 else 0)
   if name=='abriss':
    for k in range(3):
     x=.336+k*.094
     shield([(x,2.185),(x+.026,2.378),(x+.075,2.401),(x+.079,2.19)],.247,.389,arm,1)
   if name=='reflex':
    shield([(.092,2.411),(.196,2.543),(.163,2.308),(.111,2.281)],.095,.148,6,3)
  m=len(verts)
  for i,q in enumerate([verts,ns,uv,[[k,0,0,0] for k in bones],[[255,0,0,0]]*m,np.arange(len(P),len(P)+m)[:,None]]):
   put(i,np.vstack((A(i),q)))
 j['asset'].setdefault('extras',{})['atelier235']=name
 save(f,j,data)

for pattern in ('boss-*','gegner-*','civilian','civilian[2-8]'):
 for path in sorted(glob.glob(sys.argv[1]+'/assets/'+pattern+'.glb')):
  bake('assets/'+os.path.basename(path))
