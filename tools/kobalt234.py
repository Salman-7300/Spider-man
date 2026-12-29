"""Falke 2.34. Run from game root with Python and NumPy.
Only bind matrices, skeleton, normal texture and loader layout are reused.
Build independent closed hulls in bind pose. Z = height before export.
"""
import json, struct, zlib
from pathlib import Path
import numpy as np

def load(file):
    raw=Path(file).read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size])
    b=raw[28+size:]
    views=[b[v['byteOffset']:v['byteOffset']+v['byteLength']]for v in doc['bufferViews']]
    return doc,views

plain='assets/held-kobalt.glb'
packed='assets/pack/held-kobalt.glb'
doc,views=load(plain)
inv=np.frombuffer(views[7],'<f').reshape(-1,4,4).transpose(0,2,1)
bones=np.linalg.inv(inv)[:,:3,3]*[1,1,-1]
# swatches: rubber, edge steel, enamel, deep blue, porcelain, brass, electric, glass
D,S,B,N,W,G,C,V=range(8)
colors=['111a2b','445770','1356bf','0a2865','d1e4ee','f49a37','97eafa','072744']
light=['010208','020305','021840','020621','050607','5d2001','39ceff','00668e']
pbr=['00da05','0074dc','006db9','007998','00627b','0044fb','003e80','0024ef']
def palette(tones):
    # GLB lookup texture with a 32-pixel gutter to neighbouring swatches.
    def chunk(tag,body):
        return struct.pack('>I',len(body))+tag+body+struct.pack('>I',zlib.crc32(tag+body))
    row=b'\x00'+b''.join(bytes.fromhex(c)*64 for c in tones)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',512,64,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(row*64,9))+chunk(b'IEND',b'')

P=[];NORM=[];UV=[];J=[];index=[[],[]]
def shell(j,rings,tones,cap=None):
    """Loft consecutive convex cross sections. Hard normals on chamfers."""
    n=len(rings[0])
    direction=rings[-1].mean(0)-rings[0].mean(0)
    if np.cross(rings[0],np.roll(rings[0],-1,axis=0)).sum(0)@direction<0:
        rings=[q[::-1] for q in rings]
    def face(r,c):
        q=np.array(r)
        nn=np.cross(q[1]-q[0],q[2]-q[0])
        length=np.linalg.norm(nn)
        assert length>1e-10
        base=len(P)
        P.extend(q);NORM.extend([nn/length]*len(q));J.extend([[j,0,0,0]]*len(q))
        # Face-local nondegenerate UVs keep the normal tangent well-defined.
        t=np.arange(len(q))*2*np.pi/len(q)
        UV.extend(np.stack(((c+.5+.22*np.cos(t))/8,.5+.22*np.sin(t)),1))
        for i in range(1,len(q)-1):index[int(c==V)].extend([base,base+i,base+i+1])
    for a,b,col in zip(rings,rings[1:],tones):
        for i in range(n):face([a[i-1],a[i],b[i],b[i-1]],col)
    # Folded chest panels use a centred fan to preserve winding on both slopes.
    for q,c in [(rings[0][::-1],tones[0]),(rings[-1],tones[-1] if cap is None else cap)]:
        if n==6:
            for i in range(n):face([q.mean(0),q[i-1],q[i]],c)
        else:face(q,c)

def unit(x):return x/np.linalg.norm(x)
def tube(j,start,end,profile,tones,n=10,square=1,cap=None):
    start=np.array(start);axis=np.array(end)-start
    u=unit(np.cross(axis,[0,1,0] if abs(unit(axis)[1])<.9 else [0,0,1]))
    v=unit(np.cross(axis,u))
    t=(np.arange(n)+.5)*2*np.pi/n
    def shape(a):return (np.sign(a)*abs(a)**square)[:,None]
    rings=[]
    for h,w,d in profile:
        rings.append(start+axis*h+shape(np.cos(t))*w*u+shape(np.sin(t))*d*v)
    shell(j,rings,tones,cap)
def cuff(j,a,b,w,d,col,edge=S,n=10,sq=.67,cap=None):
    tube(j,a,b,[(0,w*.81,d*.81),(.14,w,d),(.83,w,d),(1,w*.83,d*.83)],[edge,col,edge],n,sq,cap)
def tower(j,x,y,a,b,w,d,col,edge=S,n=10,sq=.67,cap=None):
    cuff(j,(x,y,a),(x,y,b),w,d,col,edge,n,sq,cap)
def panel(j,outline,front,thick,c,edge=S,scale=.84):
    pts=np.array(outline);center=pts.mean(0);rings=[]
    for f,depth in [(.92,-thick),(1,-thick*.19),(scale,0)]:
        q=center+f*(pts-center)
        rings.append(np.array([(x,(front(x,h) if callable(front) else front)+depth,h)for x,h in q]))
    shell(j,rings,[D,edge],c)
def disk(j,center,r,thick,c,edge=S,n=12):
    x,y,h=center
    cuff(j,[x,y-thick,h],[x,y,h],r,r,c,edge,n,1,c)
# Body and articulated spinal seals.
tower(1,0,-.01,1.235,1.512,.226,.155,N,S,12)
tower(1,0,0,1.406,1.516,.249,.174,D,S,12)
tower(2,0,-.012,1.418,1.735,.183,.134,D,N,12)
tower(3,0,-.014,1.585,1.933,.195,.162,D,N,12)
tube(4,[0,-.023,1.716],[0,-.023,2.117],
     [(0,.186,.158),(.29,.259,.195),(.66,.302,.219),(.91,.268,.185),(1,.151,.13)],
     [N,B,B,N],14,.82)
tower(4,0,-.021,2.03,2.161,.164,.134,D,S,14)
tower(5,0,-.008,2.081,2.273,.093,.092,D,N,12)
for h in [2.146,2.186]:tower(5,0,0,h,h+.021,.098,.091,S,D)
for i in range(3):
    h=1.487+i*.091;w=.177+i*.013
    panel(2 if i==0 else 3,[(-w,h+.108),(0,h+.075),(w,h+.108),(w*.8,h+.013),(0,h-.039),(-w*.8,h+.013)],lambda x,y:.173+.018*i-.36*abs(x),.094,N if i==0 else B,S)
panel(1,[(-.102,1.49),(.102,1.49),(.075,1.388),(0,1.326),(-.075,1.388)],.184,.08,S,D)
panel(1,[(-.06,1.467),(.06,1.467),(0,1.403)],.19,.022,G)
# Helmet: continuous flying visor, swept brow, cheek hinges and fluted jaw.
tube(6,[0,.008,2.154],[0,.008,2.505],
     [(0,.064,.08),(.24,.119,.124),(.62,.136,.147),(.86,.119,.119),(1,.069,.083)],[D,N,B,B],14,.73)
panel(6,[(-.086,2.30),(.086,2.30),(.055,2.206),(0,2.178),(-.055,2.206)],.158,.085,N,S)
for t in range(3):
    h=2.215+t*.021
    panel(6,[(-.035,h),(.035,h),(.041,h+.01),(-.041,h+.01)],.164,.012,D,S)
panel(6,[(-.069,2.487),(.069,2.487),(.05,2.415),(0,2.39),(-.05,2.415)],lambda x,h:.165-(h-2.389)*.72,.091,B,N)
# Chest and back cores.
for y,r,c,e in [(.236,.137,N,S),(.253,.097,G,D),(.261,.078,N,W),(.27,.055,C,B)]:
    disk(4,[0,y,1.909],r,.056,c,e,8)
tower(4,0,-.207,1.69,2.087,.169,.085,N,S)
for y,r,c in [(-.289,.124,D),(-.299,.09,S),(-.311,.069,C)]:
    cuff(4,[0,y+.045,1.926],[0,y,1.926],r,r,N,N,8,1,c)

for s in [-1,1]:
    def plate(j,shape,y,d,c,e=S):
        panel(j,[(s*x,z)for x,z in shape],y,d,c,e)
    def side(j,x1,x2,y,h,r,c,e):
        cuff(j,[s*x1,y,h],[s*x2,y,h],r,r,c,e,12,1,c)
    # Wing strips climb from the energy cell up over the collarbone.
    plate(4,[(.038,1.995),(.237,2.09),(.315,2.05),(.268,1.895),(.112,1.822)],lambda x,h:.259-.31*abs(x),.103,B,N)
    plate(4,[(.072,2.003),(.235,2.087),(.302,2.051),(.105,1.955)],lambda x,h:.275-.31*abs(x),.057,W,S)
    plate(4,[(.102,1.928),(.277,2.016),(.258,1.986),(.108,1.905)],lambda x,h:.277-.31*abs(x),.034,C,N)
    plate(4,[(.085,1.81),(.245,1.886),(.224,1.804),(.064,1.725)],lambda x,h:.239-.317*abs(x),.12,N,S)
    # Helmet with gold temple crown and inset ice-blue eye slit.
    face=lambda x,h:.177-abs(x)*.40
    plate(6,[(0,2.389),(.129,2.421),(.122,2.32),(.03,2.287),(0,2.296)],face,.058,V,D)
    plate(6,[(.004,2.355),(.115,2.385),(.083,2.348),(.019,2.328)],lambda x,h:face(x,h)+.008,.016,C,N)
    plate(6,[(.001,2.394),(.121,2.461),(.149,2.425),(.015,2.377)],lambda x,h:face(x,h)+.009,.055,W,B)
    plate(6,[(.051,2.292),(.137,2.354),(.114,2.254),(.046,2.198)],lambda x,h:.194-.64*abs(x),.075,W,S)
    side(6,.097,.149,-.005,2.326,.067,D,B)
    side(6,.145,.154,-.005,2.326,.043,G,S)
    side(6,.153,.159,-.005,2.326,.022,C,D)
    plate(6,[(.106,2.382),(.152,2.514),(.156,2.389),(.133,2.331)],.039,.109,G,N)
    # Paired rear turbines with split exhaust shroud.
    x=.193*s
    tower(4,x,-.186,1.689,2.129,.085,.112,B,N,10)
    tower(4,x,-.2,1.665,1.786,.097,.108,S,D)
    tower(4,x,-.2,1.648,1.677,.078,.084,C,B)
    for h in [1.874,1.922,1.97]:
        cuff(4,[x-.052,-.288,h],[x+.052,-.288,h],.012,.013,C,S,6)
    # Upper arm, bearing and chamfered bracer oriented down the actual bone.
    arm=9 if s>0 else 33
    hip=56 if s>0 else 61
    def sleeve(j,u,v,w,d,c,e=S,n=10,sq=.68):
        a,b=bones[j:j+2]
        cuff(j,a+u*(b-a),a+v*(b-a),w,d,c,e,n,sq)
    sleeve(arm,-.18,1.13,.098,.097,D,N)
    sleeve(arm,.29,.85,.117,.11,B,N)
    sleeve(arm,.63,.74,.121,.113,W,S)
    tower(arm,.313*s,-.038,1.832,2.115,.159,.165,B,N,12)
    plate(arm,[(.225,2.018),(.316,2.14),(.474,2.12),(.502,1.983),(.355,1.905)],.138,.284,B,N)
    plate(arm,[(.232,2.02),(.318,2.134),(.462,2.112),(.315,2.028)],.152,.061,W,S)
    plate(arm,[(.295,2.015),(.451,2.068),(.472,2.022),(.342,1.973)],.156,.067,G,N)
    side(arm,.415,.509,-.029,2.011,.108,B,S)
    side(arm,.5,.518,-.029,2.011,.069,N,D)
    side(arm,.515,.525,-.029,2.011,.044,C,S)
    sleeve(arm+1,-.19,1.12,.076,.073,D,N)
    sleeve(arm+1,.136,.84,.111,.099,B,S)
    sleeve(arm+1,.227,.357,.113,.103,W,N)
    sleeve(arm+1,.723,.791,.112,.102,C,N)
    sleeve(arm+1,.83,.979,.081,.078,G,S)
    # Mechanical palm and separate phalanges.
    hand=arm+2
    a=bones[hand];b=bones[hand+9];axis=b-a
    cuff(hand,a-.18*axis,b+.09*axis,.053,.079,N,S,10)
    for f in [1,5,9,13,17]:
        j=hand+f
        cuff(hand,a+.32*axis,bones[j],.029,.025,N,N,7)
        for k in range(j,j+3):
            base=bones[k];tip=bones[k+1] if k<j+2 else base+.82*(base-bones[k-1])
            r=(.021 if f==1 else .018)*(1-(k-j)*.104)
            cuff(k,base-.17*(tip-base),tip+.12*(tip-base),r,r,B if k==j else D,S,7)
    # Femur, kneepads, shin and boot jets.
    sleeve(hip,-.11,1.082,.106,.114,D,N)
    sleeve(hip,.087,.799,.13,.144,B,N,12)
    sleeve(hip,.192,.232,.134,.148,G,N)
    plate(hip,[(.073,1.212),(.237,1.172),(.239,.921),(.161,.823),(.108,.963)],.127,.084,N,S)
    plate(hip,[(.092,1.178),(.197,1.155),(.13,1.078)],.137,.034,W,B)
    sleeve(hip+1,-.104,1.061,.079,.084,D,D)
    sleeve(hip+1,.071,.826,.104,.121,B,N)
    side(hip+1,.184,.259,-.044,.693,.079,S,D)
    side(hip+1,.251,.264,-.044,.693,.056,B,N)
    plate(hip+1,[(.067,.744),(.16,.797),(.254,.744),(.232,.608),(.157,.562),(.09,.616)],.109,.16,W,N)
    plate(hip+1,[(.079,.544),(.241,.549),(.208,.259),(.161,.198),(.113,.276)],lambda x,h:.035+.132*(h-.2),.088,B,S)
    plate(hip+1,[(.125,.522),(.193,.522),(.167,.303)],lambda x,h:.047+.132*(h-.2),.041,C,N)
    sleeve(hip+1,.819,.936,.093,.106,G,N)
    tower(hip+2,.179*s,-.041,.014,.194,.099,.149,N,S)
    tower(hip+2,.179*s,-.039,.003,.049,.103,.155,D,N)
    tower(hip+3,.185*s,.152,.004,.106,.089,.092,B,N)
    tower(hip+3,.185*s,.152,.002,.033,.091,.097,D,S)

def write(file):
    j,data=load(file)
    for i,arr in enumerate([np.asarray(P)*[1,1,-1],np.asarray(NORM)*[1,1,-1],UV,J,[[255,0,0,0]]*len(P),*[np.asarray(a).reshape(-1,3)[:,::-1].reshape(-1,1) for a in index]]):
        attr=j['accessors'][i]
        arr=np.array(arr,dtype={5121:'B',5123:'<u2',5126:'<f'}[attr['componentType']])
        assert np.isfinite(arr).all() and len(P)<65535
        attr['count']=len(arr)
        if 'min' in attr:attr.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
        data[attr['bufferView']]=arr.tobytes()
    for i,tones in [(0,colors),(2,pbr),(3,light)]:
        im=j['images'][i];im['mimeType']='image/png'
        data[im['bufferView']]=palette(tones)
    j['asset']['extras']={'title':'Kobalt / Falke 2.34','author':'Salman-7300','source':'tools/kobalt234.py'}
    b=bytearray()
    for v,d in zip(j['bufferViews'],data):
        v.update(byteOffset=len(b),byteLength=len(d))
        b.extend(d);b.extend(bytes(-len(b)%4))
    j['buffers']=[dict(byteLength=len(b))]
    t=json.dumps(j,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
    Path(file).write_bytes(struct.pack('<4s4I',b'glTF',2,len(t)+len(b)+28,len(t),0x4e4f534a)+t+struct.pack('<2I',len(b),0x004e4942)+b)
for f in [plain,packed]:write(f)
print(len(P),sum(map(len,index))//3)
