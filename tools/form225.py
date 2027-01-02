import json,numpy as np,glob,struct,os
def read(f):
 buf=open(f,'rb').read()
 a=struct.unpack_from('<I',buf,12)[0]
 j=json.loads(buf[20:20+a])
 bin=bytearray(buf[28+a:])
 def arr(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];return np.frombuffer(bin,offset=a.get('byteOffset',0)+v.get('byteOffset',0),dtype={5126:'f',5121:'B',5123:'H',5125:'I',5122:'h',5120:'b'}[a['componentType']],count=a['count']*{'VEC3':3,'VEC4':4,'VEC2':2,'SCALAR':1}[a['type']]).reshape(a['count'],-1)
 return j,bin,arr
# Rebuild from unmodified 2.24 assets. Run from game root with input root as argument.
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
def remesh(v,ix,uv):
 # Re-triangulate convex quads only on continuous UV islands.
 faces=ix.reshape(-1,3).astype(int);n=len(faces)
 ed=np.vstack([np.roll(faces,i,axis=1) for i in range(3)])
 key=np.sort(ed[:,:2],axis=1)@np.array([100000,1])
 order=key.argsort();u=np.where(np.diff(key[order])==0)[0];l,r=order[u],order[u+1]
 a,b,c=ed[l].T;d=ed[r,2]
 def normal(a,b,c):return norm(np.cross(v[b]-v[a],v[c]-v[a]))
 def area(a,b,c):
  x,y=(uv[b]-uv[a]).T;z,w=(uv[c]-uv[a]).T;return x*w-y*z
 ab=normal(a,b,c);cd=normal(b,a,d)
 ok=((ab*cd).sum(1)>.91)&((ab*normal(c,d,b)).sum(1)>.94)&((ab*normal(d,c,a)).sum(1)>.94)&(area(a,b,c)*area(c,d,b)>0)&(area(b,a,d)*area(d,c,a)>0)&((ed[r,0]==b)&(ed[r,1]==a))
 score=np.linalg.norm(v[a]-v[b],axis=1)/(np.linalg.norm(v[c]-v[d],axis=1)+1e-9)
 used=set();other=set()
 for k in np.flatnonzero(ok&(score>.98)):
  i,j=l[k]%n,r[k]%n;pair=tuple(sorted((c[k],d[k])))
  if i in used or j in used or pair in other:continue
  faces[i]=c[k],d[k],b[k];faces[j]=d[k],c[k],a[k];used.update([i,j]);other.add(pair)
 return faces, len(used)
# chest, waist, legs, deltoids
profiles={'kobalt':(1.19,.94,1.12,1.22),'bollwerk':(1.28,1.13,1.24,1.38),'orkan':(1.12,.91,1.06,1.12),'sehne':(.95,.88,.94,.9),'basalt':(1.27,1.13,1.27,1.32),'basaltberg':(1.33,1.23,1.38,1.44),'schlaeger':(1.12,1,1.1,1.16),'waechter':(1.2,1.13,1.14,1.21),'brecher':(1.32,1.27,1.32,1.35),'werfer':(.94,.88,.95,.93),'duellant':(1.06,.9,1,1.08),'flink':(.89,.88,1.05,.86),'stuermer':(1.2,.95,1.14,1.24),'abriss':(1.32,1.16,1.25,1.32),'reflex':(1.04,.85,1.04,1.08),'schatten':(.94,.86,.95,1.04),'enforcer':(1.23,1.16,1.2,1.28)}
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
  top=A(1)[:,1].max();wide=[1.17,.92,1.24,1.07,1.08,1.17,.93,.95][num]
 else:
  chest,waist,legs,arm=profiles[name]
  def tex(i):
   z=np.array(Image.open(io.BytesIO(data[j['images'][i]['bufferView']])).convert('RGB'))
   u=A(2)%1;return z[(u[:,1]*len(z)).astype(int),(u[:,0]*z.shape[1]).astype(int)].astype(float)
  light=tex(3).max(1);albedo=tex(0).mean(1)
  # Select coherent cloth swatches away from visor and glowing seams.
  rgb=tex(0);chroma=rgb.max(1)-rgb.min(1)
  samples=[np.argmin(abs(albedo-x)+light*3+chroma*.68) for x in [36,86,158]]+[np.argmax(light*.9+albedo*.1)]
 changed=0
 for m in j['meshes']:
  part=m['name'];pr=m['primitives'][0];attrs=pr['attributes']
  P,N,U,J,W=[A(attrs[k]).copy() for k in ['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0']]
  srcP=P.copy();x,y,z=srcP.T;ax=abs(x);sign=np.sign(x)
  def bell(x,a,s):return np.exp(-((x-a)/s)**2)
  if civ:
   # Sculpt around the eye line. Same deformation field across clothes and skin.
   h=y/top;dy=y-eyes[1];face=bell(dy,0,.15)*bell(x,0,.156)
   jaw=bell(dy,-.075,.046)*face;cheek=bell(dy,-.03,.026)*face
   P[:,0]+=x*(jaw*[.16,-.14,.24,-.1,.08,.19,-.16,.09][num]+cheek*(.04+num%3*.045))
   P[:,2]+=(jaw*(.008 if num%2==0 else -.003)+cheek*.009*bell(ax,.05,.024)+.012*bell(dy,-.025,.018)*bell(x,0,.017))*np.clip((z-eyes[2]+.03)*30,0,1)
   P[:,0]+=x*(wide-1)*bell(h,.74,.15)*bell(ax,0,.31)
   P[:,2]+=(z-.02)*(wide-1)*1.23*bell(h,.714,.14)*bell(ax,0,.35)
   P[:,0]+=(x-sign*.13)*(.09+num%3*.07)*bell(h,.38,.17)*bell(ax,.14,.125)
   if part=='Hair':
    weight=np.clip((dy+.035)/.135,0,1)
    P[:,0]+=weight*(x*(.09+.055*(num%4))+[.0,.036,-.018,.025,0,-.026,.028,-.02][num])
    P[:,1]+=weight*(.013+.009*(num%4)+.007*np.sin(49*x+num)*np.cos(29*z))
    P[:,2]-=weight*(.01+.013*(num%3))
   if part=='Tops':
    P+=N*(.007+.005*np.sin(85*y+16*x)*bell(h,.62,.1))[:,None]
   if part=='Shoes':P[:,2]+=.017*bell(h,.03,.044)*np.clip(z*7,0,1)
   if part=='Bottoms':P+=N*(.006+.004*np.cos(76*y+9*x)*bell(h,.3,.2))[:,None]
  else:
   h=-z
   t=bell(ax,0,.36)*((chest-1)*bell(h,1.9,.185)+(waist-1)*bell(h,1.52,.184))
   shoulder=(arm-1)*bell(ax,.37,.14)*bell(h,1.95,.19)
   leg=(legs-1)*(bell(h,.99,.22)+.73*bell(h,.42,.19))
   P[:,0]+=x*t+(x-sign*.245)*shoulder+(x-sign*.15)*leg
   P[:,1]+=(y+.025)*(1.33*t+shoulder)+(y+.05)*leg
   P[:,2]-=(h-1.85)*shoulder
   P[:,1]+=.024*bell(h,1.88,.09)*bell(ax,.135,.09)*np.clip(12*y,0,1)
   P[:,0]+=(x-sign*.6)*.19*bell(ax,.63,.1)*bell(h,1.72,.13)
   P[:,1]+=.036*bell(h,.065,.09)*np.clip(8*y,0,1)
   P[:,0]+=x*(.1 if chest>1.17 else -.048)*bell(h,2.25,.075)*bell(ax,0,.22)
   if name in ('sehne','schatten','duellant'):P[:,2]-=bell(h,2.5,.1)*(.066-.16*y)
  ix,flips=remesh(P,A(pr['indices']),U);changed+=flips
  def normals(pos,tri):
   n=np.zeros_like(pos);a,b,c=pos[tri].transpose(1,0,2);v=np.cross(b-a,c-a)
   for col in tri.T:np.add.at(n,col,v)
   return norm(n)
  old=normals(srcP,ix);new=normals(P,ix)
  N=norm(N+.78*(new-old))
  # Closed beveled shells formed on the bind pose, no extra runtime node.
  extra=[];verts=[];uv=[];joints=[];weights=[]
  def shell(center,size,joint,color=0,tilt=0,n=6,point=.66):
   base=len(P)+len(verts)
   rot=Rotation.from_euler('y' if civ else 'z',tilt).as_matrix()
   for height,w in [(-1,.58),(-.58,.95),(.45,1),(1,point)]:
    for k in range(n):
     a=(k+.5)*np.pi*2/n
     v=np.array([np.sin(a)*w,np.cos(a)*w,height])*size
     if civ:v=v[[0,2,1]]
     else:v[2]*=-1
     verts.append(rot@v+center)
     joints.append([joint,0,0,0]);weights.append([255,0,0,0]);uv.append(U[color if civ else samples[color]].copy())
     if not civ and color!=3:
      uv[-1]+=np.array([np.sin(a),height])*.002
   for l in range(3):
    for k in range(n):
     a=base+l*n+k;b=base+l*n+(k+1)%n;extra.extend([[a,b,b+n],[a,b+n,a+n]])
   for k in range(1,n-1):extra.extend([[base,base+k+1,base+k],[base+3*n,base+3*n+k,base+3*n+k+1]])
  if not civ:
   for s in [-1,1]:
    armid=9 if s>0 else 33
    if name in ('basalt','basaltberg','abriss','brecher'):
     for k in range(3 if hero or boss else 2):
      shell([s*(.298+.077*k),-.024,-(2.066-.044*k)],[.115,.186-.014*k,.166+.068*(k==0)+.07*(name=='basaltberg')],armid,k%2,.13*s,6,.29)
     shell([s*.651,.071,-1.69],[.123,.133,.132],armid+1,0,0,6,.64)
    elif name in ('kobalt','bollwerk','enforcer','waechter','stuermer'):
     shell([s*.359,-.046,-1.995],[.157,.179,.137+.061*(name=='bollwerk')],armid,0,-.28*s,8,.74)
     shell([s*.385,.118,-2.015],[.101,.022,.022],armid,3,-.25*s,6)
     shell([s*.144,-.205,-1.943],[.104,.111,.272],4,0,0,6)
    elif name in ('orkan','reflex','flink'):
     shell([s*.118,-.031,-2.405],[.039,.064,.175],6,2,s*.32,5,.10)
     shell([s*.317,-.085,-2.038],[.099,.118,.185],armid,1,s*.19,6,.15)
     shell([s*.178,.001,-.417],[.097,.105,.161],57 if s>0 else 62,1,0,6,.42)
    else:
     shell([s*.205,-.085,-2.061],[.098,.131,.128],4,0,0,6,.61)
     shell([s*.185,.045,-1.37],[.082,.098,.099],1,0,.21*s,6,.81)
     if s==1 or name=='schatten':shell([s*.356,-.033,-1.994],[.159,.134,.112],armid,1,.2,6,.53)
    if hero or boss:
     if name in ('kobalt','bollwerk','enforcer'):
      for k in range(3):
       shell([s*(.355+.013*k),-.024,-(2.07-.077*k)],[.167-.006*k,.186,.041],armid,2 if k==0 else 1,-.24*s,8,.89)
     if name in ('basalt','basaltberg','abriss'):
      for k in range(3):
       shell([s*(.59+.046*k),.06,-(1.75-.046*k)],[.116,.122,.052],armid+1,1 if k!=1 else 3,.23*s,6,.47)
     for k in range(3):
      shell([s*(.13+.036*k),-.021,-(1.39-.11*k)],[.094,.143,.08],56 if s>0 else 61,k%2,s*.12,6)
     if name in ('sehne','schatten'):
      shell([s*.158,-.179,-1.32],[.125,.066,.345],1,0,.12*s,7,.41)
     if name in ('orkan','reflex'):
      for k in range(2):shell([s*(.34+.071*k),-.049,-(2.045-.024*k)],[.046,.096,.205-.016*k],armid,2,0,5,.075)
  elif part=='Tops' and num in [1,2,6,7]:
   # Raised twin temple pieces, bridge and frame rims follow head.
   dark=int(np.argmin(P[:,2]))
   if num in [2,6]:
    a,h,d=eyes
    for side in (-1,1):
     for dy in [-.019,.018]:shell([side*.035,h+dy,d+.031],[.034,.003,.003],5,dark,0,4)
     for dx in [.005,.066]:shell([side*dx,h,d+.031],[.003,.003,.021],5,dark,0,4)
     shell([side*.07,h+.01,d-.022],[.003,.064,.003],5,dark,0,4)
    shell([0,h+.006,d+.031],[.012,.003,.003],5,dark,0,4)
   else:
    for s in [-1,1]:
     shell([s*.104,eyes[1]-.01,.047],[.028,.051,.056],5,dark,0,8)
     shell([s*.094,eyes[1]+.052,.044],[.011,.016,.06],5,dark,0,5)
  if extra:
   e=np.array(extra);v=np.array(verts);en=normals(v,e-len(P))
   ix=np.vstack((ix,e));P=np.vstack((P,v));N=np.vstack((N,en));U=np.vstack((U,uv));J=np.vstack((J,joints));W=np.vstack((W,weights))
  for k,x in zip(['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0'],[P,N,U,J,W]):put(attrs[k],x)
  put(pr['indices'],ix.reshape(-1,1))
 j['asset'].setdefault('extras',{})['atelier225']=dict(profile=name,retopology=changed)
 save(f,j,data)
 if hero:
  # KTX2 normal map from the original atlas stays aligned with unchanged UV islands.
  orig,buf,_=read(sys.argv[1]+'/assets/pack/'+os.path.basename(f))
  old=next(i for i in orig['images'] if i['mimeType']=='image/ktx2');v=orig['bufferViews'][old['bufferView']]
  data[ j['images'][1]['bufferView'] ]=buf[v['byteOffset']:v['byteOffset']+v['byteLength']]
  j['images'][1]['mimeType']='image/ktx2';j['textures'][1]={'sampler':0,'extensions':{'KHR_texture_basisu':{'source':1}}}
  j['extensionsUsed']=j['extensionsRequired']=['KHR_texture_basisu']
  save('assets/pack/'+os.path.basename(f),j,data)
 print(name,changed)
for f in sorted(glob.glob('assets/*.glb')):
 if '@' not in f and f.startswith(('assets/held-','assets/boss-','assets/gegner-','assets/civilian')):bake(f)
