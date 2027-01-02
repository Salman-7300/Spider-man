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
  jaw,cheek,bridge,chin,brow=[(-.11,.065,.008,.004,.004),(.25,-.05,.001,.006,.003),(-.12,-.07,-.008,.009,.006),(.26,-.04,.003,.002,.003),(-.08,-.04,-.006,.008,.005),(-.09,-.055,.006,.004,.002),(.13,-.04,.002,.009,.004),(.22,.08,.006,.005,.004)][num]
  for m in j['meshes']:
   pr=m['primitives'][0];attr=pr['attributes']
   i=attr['POSITION'];p=A(i).copy()
   def sculpt(v):
    x,y,z=v.T;a=abs(x);h=y-eyes[1]
    def g(c,d,u,w):return np.exp(-((a-c)/u)**2-((h-d)/w)**2)*np.clip((z-.011)/.076,0,1)
    X=x*(1+jaw*g(.054,-.082,.054,.037)+cheek*g(.067,-.026,.041,.028)+.103*g(.031,0,.026,.015))
    Y=y+.24*h*g(.031,0,.025,.014)-.004*g(.023,-.094,.045,.02)
    Z=z+bridge*g(0,-.035,.019,.027)+chin*g(0,-.096,.044,.022)+brow*g(.032,.025,.036,.014)+.005*g(.058,-.024,.027,.014)-.005*g(.066,-.056,.022,.021)
    return np.stack([X,Y,Z],1)
   # Inverse-transpose of local sculpt gradient preserves original UV seam normals.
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
  stone=name.startswith('basalt');heavy=stone or name in ('abriss','brecher','enforcer','bollwerk','waechter')
  swift=name in ('orkan','schatten','reflex','flink','duellant')
  bow=name=='sehne';big=hero or boss
  for s in [-1,1]:
   def shield(points,*args):plate([(s*x,h)for x,h in points],*args)
   arm=9 if s==1 else 33
   chest=(abs(P[:,2]+1.91)<.105)&(abs(P[:,0])<.245)
   d=np.percentile(P[chest,1],98)+.029
   tip=2.28 if swift else 2.18 if heavy else 2.11
   span=.622 if heavy else .575 if swift else .517
   if bow and s==1:span=.48
   shield([(.226,2.026),(.358,tip-.032),(span,tip-.08 if heavy else tip),(span-.04,1.94),(.355,1.895)],.162,.319,arm,0 if stone or bow else 2 if swift or name=='kobalt' else 1)
   shield([(.022,1.94),(.25,2.058),(.302,1.937),(.16,1.782),(.015,1.816)],d,.115,4,0 if swift or stone else 2)
   shield([(.025,1.895),(.248,2.008),(.216,1.941),(.032,1.852)],d+.021,.037,4,4)
   if not big:continue
   for k in range(3):
    h=1.84-k*.099
    shield([(.009,h-.065),(.182,h+.032),(.166,h-.059),(.014,h-.145)],d-.047-.031*k,.1,3,1 if k!=1 else 0)
    h=2.061-k*.076
    shield([(.318,h), (span-.033,h+.051), (span-.049,h-.021),(.361,h-.069)],.202-k*.018,.14,arm,4 if k==0 else 0 if stone else 1)
   shield([(.02,1.98),(.286,2.047),(.24,1.79),(.03,1.674)],-.149,.103,4,1)
   shield([(.073,2.334),(.142,2.417),(.137,2.254),(.053,2.19)],.124,.126,6,2 if not stone else 0)
   if swift:
    for k in range(3):
     h=2.31+.041*k
     shield([(.092,h),(.238-.02*k,h+.141),(.121,h+.019)],.067,.095,6,3 if k!=1 else 4)
   elif stone:
    for k in range(3):
     x=.315+.104*k;h=2.35-.054*k
     shield([(x-.067,2.003),(x-.043,h-.064),(x+.019,h),(x+.094,2.137),(x+.04,2.012)],.087,.268,arm,1 if k!=1 else 0,.67)
     shield([(x,2.113),(x+.009,h-.042),(x+.028,h-.103)],.102,.045,arm,4)
   elif bow:
    for k in range(4 if s<0 else 2):
     x=.283+.056*k
     shield([(x,2.07),(x+.103,2.12),(x+.125,1.715+.05*k),(x+.041,1.83)],.215-k*.009,.091,arm,k%2)
   else:
    for k in range(3):
     x=.304+k*.062
     shield([(x,2.029),(x+.016,2.15),(x+.069,2.164),(x+.056,2.045)],.203,.251,arm,4 if k==1 else 2)
    shield([(.007,2.425),(.112,2.477),(.126,2.402),(.035,2.358)],.151,.092,6,3 if name=='kobalt' else 1)
  if big:
   for r,t,c in [(.114,d+.004,0),(.085,d+.023,3),(.059,d+.036,4)]:
    plate([(0,1.91+r),(-r,1.913),(0,1.91-r*1.52),(r,1.913)],t,.056,4,c)
  m=len(verts)
  for i,q in enumerate([verts,ns,uv,[[k,0,0,0] for k in bones],[[255,0,0,0]]*m,np.arange(len(P),len(P)+m)[:,None]]):
   put(i,np.vstack((A(i),q)))
 j['asset'].setdefault('extras',{})['atelier226']=name
 save(f,j,data)
 if hero:
  # KTX2 normal map from the original atlas stays aligned with unchanged UV islands.
  orig,buf,_=read(sys.argv[1]+'/assets/pack/'+os.path.basename(f))
  old=next(i for i in orig['images'] if i['mimeType']=='image/ktx2');v=orig['bufferViews'][old['bufferView']]
  data[ j['images'][1]['bufferView'] ]=buf[v['byteOffset']:v['byteOffset']+v['byteLength']]
  j['images'][1]['mimeType']='image/ktx2';j['textures'][1]={'sampler':0,'extensions':{'KHR_texture_basisu':{'source':1}}}
  j['extensionsUsed']=j['extensionsRequired']=['KHR_texture_basisu']
  save('assets/pack/'+os.path.basename(f),j,data)
for path in sorted(glob.glob(sys.argv[1]+'/assets/*.glb')):
 bake('assets/'+os.path.basename(path))
