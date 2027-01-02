"""City Swing, eigener Ausrüstungssatz für die fünf gemeinsamen Bindeposen.
blender -b -t 3 -P tools/blender/werkstatt193.py
Die Y-Achse des Entwurfs zeigt nach oben, Z zum Betrachter. Alle Maße im Rig.
"""
import bpy, math, mathutils, random, json, struct
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector as V, Euler
root=Path(__file__).resolve().parents[2]
src=(root/'assets/hero.glb').read_bytes()
d=json.loads(src[20:20+int.from_bytes(src[12:16],'little')])
bones=[d['nodes'][i]['name'].split(':')[-1] for i in d['skins'][0]['joints']]
rig=json.loads((root/'tools/blender/gelenke.json').read_text())
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
obj=bpy.data.objects.new('Schmiede',None)
# Materialindexe: Stoff, Lack, Metallkante, Leuchte, Basalt, Leder
def rgb(col):return bytes.fromhex(col[:6])
def put(verts,faces,col,bone,b=.004,m=1,seg=2,soft=False):
    if fern:
        # Für den normalen Kameraabstand keine einzeln gerundeten Kanten.
        # Die Primärformen, Maße, Farbfelder und Gelenke bleiben erhalten.
        if 'Hand' in bone:return
        b=0
    mesh=bpy.data.meshes.new('Werkstück')
    mesh.from_pydata(verts,[],faces);mesh.update()
    import bmesh
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if b:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=b,segments=seg,affect='EDGES',clamp_overlap=True,profile=.53)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free();mesh.update()
    known={}
    for f in mesh.polygons:
        for i in f.vertices:
            v=mesh.vertices[i];x,y,z=v.co
            nx,ny,nz=v.normal if soft else f.normal
            key=(i,round(nx*127),round(ny*127),round(nz*127))
            if key not in known:
                known[key]=len(rows)
                rows.append(struct.pack('<hhhbbbB3sB',round(x*10000),round(z*10000),round(-y*10000),round(nx*127),round(nz*127),round(-ny*127),bones.index(bone),rgb(col),m))
            facesOut.append(known[key])
    bpy.data.meshes.remove(mesh)
def loft(a,b):
    n=len(a)
    return a+b,[list(range(n)),list(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
def plate(path,c,bone,depth=.023,bevel=.004,m=1):
    a=[V(p) for p in path]
    put(*loft(a,[p-V((0,0,depth)) for p in a]),c,bone,bevel,m)
def oval(p,r,c,bone,rot=(0,0,0),m=1,n=10,s=6,soft=True,rough=0):
    if fern:n,s=min(n,7),min(s,4)
    mat=Euler(rot).to_matrix();a=[];f=[]
    for i in range(s+1):
        lat=pi*(i/s-.5)
        for j in range(n):
            t=2*pi*j/n
            k=1+rand.uniform(-rough,rough) if i not in (0,s) else 1
            q=max(.024,cos(lat))*k
            a.append(mat@V((r[0]*q*cos(t),r[1]*sin(lat)*k,r[2]*q*sin(t)))+V(p))
            if i:
                u=(i-1)*n+j;v=(i-1)*n+(j+1)%n;f.append((u,v,v+n,u+n))
    f.extend([list(range(n)),list(range(n*s,n*s+n))]);put(a,f,c,bone,0,m,soft=soft)
def rod(a,b,r,c,bone,m=2,n=10,top=None,bevel=.0012):
    if fern:n=min(n,5 if r<.022 else 8)
    A=V(a);B=V(b);axis=(B-A).normalized()
    x=axis.orthogonal().normalized();y=axis.cross(x)
    ring=lambda p,w:[p+(x*cos(i*2*pi/n)+y*sin(i*2*pi/n))*w for i in range(n)]
    put(*loft(ring(A,r),ring(B,top if top else r)),c,bone,bevel,m)
def line(a,b,r,col,bone,m=2):
    rod(a,b,r,col,bone,m,7,bevel=0)
def ribbon(points,w,col,bone,m=1,b=.002):
    for p,q in zip(points,points[1:]):
        x=V(p);y=V(q);n=V((y.y-x.y,x.x-y.x,0)).normalized()*w/2
        plate([x+n,x-n,y-n,y+n],col,bone,.009,b,m)
def bolt(p,r,c,bone,m=2):
    rod(p,V(p)+V((0,0,.009)),r,c,bone,m,8,bevel=.001)
def mirrored(path,s):return [(x*s,y,z) for x,y,z in path]
def cuff(s,side):
    f=side+'ForeArm';a=V(rig[f]);h=V(rig[side+'Hand']);d=(h-a).normalized()
    for i in range(3):
        q=a.lerp(h,.21+i*.079);r=(.095 if role=='basalt' else .073)-i*.004
        rod(q-d*.011,q+d*.011,r,trim if i==0 else ink,f,2 if i==0 else 5,12,top=r-.003)
    if role=='haupt':
        # Netzspule mit Keramikring und technischer Düse
        p=h.lerp(a,.20)+V((.042*s,.052,.025))
        q=p+d*.095
        rod(p-d*.093,q,.039,ink,f,1,10,top=.024)
        rod(q-d*.034,q,.031,trim,f,2,12)
        rod(q,q+d*.009,.020,ink,f,1,12)
        rod(q+d*.008,q+d*.012,.013,light,f,3,12)
    # Protektoren auf dem Handrücken. Handfläche und Fingerinnenraum bleiben frei.
    for j,finger in enumerate(['Thumb','Index','Middle','Ring','Pinky']):
        b=side+'Hand'+finger
        n=V((s*.69,.71,-.10)).normalized()
        if not j:n=V((s*.37,.69,.66)).normalized()
        for g in (1,2):
            p=V(rig[b+str(g)]);q=V(rig[b+str(g+1)])
            u=(.022 if role=='basalt' else .014)-.0018*(j==4)
            w=p.lerp(q,.31)+n*(u*.81)
            oval(w,(u*.98,u*.84,u*.99),trim if g==1 else ink,b+str(g),m=2 if g==1 else 1,n=7,s=4,soft=False)
            if role=='basalt':
                rod(p,p.lerp(q,.16),u*1.03,light,b+str(g),3,8,bevel=0)
def kobalt(s,f):
    # Gestufte Brustpanzerung, Lüfterrippen und Kniegelenke
    pl=lambda q,*a:plate(mirrored(q,s),*a)
    pl([(.006,1.996,.153),(.158,2.053,.111),(.248,2.005,.074),(.200,1.885,.106),(.095,1.847,.146),(.009,1.892,.161)],'0d244a',C,.059,.011)
    pl([(.016,1.986,.161),(.164,2.038,.128),(.225,1.998,.094),(.171,1.926,.135),(.048,1.925,.165)],'2772bb',C,.032,.009)
    ribbon(mirrored([(.029,1.983,.169),(.16,2.021,.138),(.212,1.998,.115)],s),.012,'90eaff',C,3)
    for i in range(3):
        line((.115*s,1.89+i*.011,.148),(.175*s,1.907+i*.011,.13),.005,'111f39',C,1)
    for i in range(3):
        y=1.773-i*.087
        pl([(.013,y+.04,.139),(.138,y+.075,.095),(.179,y+.03,.079),(.125,y-.018,.103),(.015,y-.042,.136)],'315386' if i%2 else '476b94','Spine1' if i==0 else 'Spine',.041,.009)
    # Schwenkbarer Schulterköcher im Spiel bleibt frei
    for i in range(2):
        x=.32+i*.063
        oval((x*s,1.946-i*.073,-.04),(.114,.077,.131),['2454a0','112954'][i],f+'Arm',(0,0,-.61*s),1,10,6,False)
        rod(((x-.012)*s,1.939-i*.073,.076),((x-.012)*s,1.939-i*.073,.103),.047,'819bb4',f+'Arm',2,12)
        bolt(((x-.012)*s,1.939-i*.073,.104),.029,ink,f+'Arm')
        bolt(((x-.012)*s,1.939-i*.073,.113),.014,light,f+'Arm',3)
    # Gelenkabdeckung, Filter am Helm, Knie
    q=V((s*.119,2.326,.002))
    rod(q,q+V((s*.052,0,0)),.059,'263d60','Head',1,12)
    rod(q+V((s*.051,0,0)),q+V((s*.058,0,0)),.039,'9fc1db','Head',2,12)
    pl([(.034,2.297,.14),(.126,2.314,.079),(.106,2.238,.087),(.048,2.186,.104)],'294870','Head',.035,.006)
    line((.05*s,2.279,.136),(.103*s,2.294,.112),.006,'59ddff','Head',3)
    pl([(.095,.77,.063),(.199,.79,.06),(.257,.692,.041),(.181,.532,.035),(.105,.607,.035)],'2157a5',f+'Leg',.063,.014)
    line((.111*s,.719,.072),(.22*s,.737,.061),.009,trim,f+'Leg')
def salto(s,f):
    # Taillierte Textilrippen, geteilte Schulterkappen, Wangen und Sohlen.
    for i in range(3):
        y=1.796-i*.086
        plate(mirrored([(.038,y-.022,.106),(.177,y+.064,.082),(.159,y-.002,.09),(.064,y-.082,.103)],s),'18374a' if i==0 else '112535','Spine1' if i<2 else 'Spine',.045,.007,0)
    P=[(.024,1.937,.132),(.128,2.013,.11),(.22,2.022,.076),(.247,1.96,.081),(.168,1.904,.108),(.076,1.888,.124)]
    plate(mirrored(P,s),'1c3547',C,.046,.008,1)
    ribbon(mirrored([(.041,1.922,.141),(.157,1.986,.117),(.225,1.993,.09)],s),.014,light,C,3)
    ribbon(mirrored([(.064,1.895,.13),(.182,1.932,.111),(.234,1.97,.087)],s),.009,trim,C)
    oval((.303*s,2.015,-.041),(.105,.107,.116),'173348',f+'Arm',(0,0,-.49*s),0,14,9)
    for i in range(3):
        x=.287+.035*i
        line((x*s,2.062-.021*i,.061),((x+.026)*s,2.046-.022*i,.07),.006,light if i==0 else trim,f+'Arm',3 if i==0 else 2)
    # Rückseitige Y-Verstrebung mit leuchtender Einlage
    for path in [[(.016,1.883,-.169),(.186,2.037,-.14),(.253,2.047,-.093)],[ (.02,1.878,-.17),(.165,1.745,-.139)]]:
        ribbon(mirrored(path,s),.039,ink,C); ribbon(mirrored([(a,b,c+.004) for a,b,c in path],s),.011,light,C,3)
    plate(mirrored([(.05,2.295,.137),(.121,2.327,.071),(.129,2.277,.037),(.095,2.225,.076),(.057,2.209,.114)],s),'102b3b','Head',.025,.006)
    for i in range(3):
        line((.064*s,2.247+i*.013,.118),(.108*s,2.279+i*.011,.091),.004,'49758b','Head')
    for i in range(2):
        oval((s*.164,.684-.102*i,.023-.044*i),(.084,.099,.042),'204158' if i==0 else ink,f+'Leg',m=0)
    line((s*.098,.681,.06),(s*.232,.696,.06),.005,light,f+'Leg',3)
def sehne(s,f):
    # Schulterriemen und einzeln eingefasste Taschen
    path=[(.139,2.104,.006),(.159,2.002,.077),(.166,1.926,.106),(.157,1.827,.118),(.14,1.743,.087)]
    ribbon(mirrored(path,s),.043,'56392a',C,5)
    for dx in [-.016,.016]:
        ribbon(mirrored([(a+dx,b,c+.004) for a,b,c in path],s),.0035,'cc9b58',C,5,.0007)
    for i in [0,1]:
        y=1.94-.038*i;line((s*.134,y,.118),(s*.194,y,.109),.006,trim,C)
    oval((s*.285,2.011,-.042),(.102,.102,.107),'174635',f+'Arm',(0,0,-.34*s),5,12,8)
    for i in range(3):
        q=mirrored([(.247,2.06-.025*i,.049),(.305,2.019-.025*i,.072),(.365,2.008-.025*i,.044)],s)
        ribbon(q,.011,'b5c87d' if i else 'e6ae5a',f+'Arm',2)
    for i in range(2):
        x=.106+i*.084;y=1.354-.022*i;z=.153-.035*i
        plate(mirrored([(x-.04,y+.075,z),(x+.04,y+.09,z-.012),(x+.041,y-.052,z-.012),(x-.046,y-.071,z)],s),'583c2e','Hips',.079,.009,5)
        plate(mirrored([(x-.04,y+.074,z+.009),(x+.041,y+.089,z),(x+.04,y+.034,z),(x-.008,y+.008,z+.01),(x-.043,y+.018,z+.01)],s),'a46136','Hips',.021,.003,5)
        bolt((x*s,y+.031,z+.013),.011,trim,'Hips')
    if s==1:
        # Pfeilschäfte und gefiederte Nocken am vorhandenen Rückenköcher
        for i in range(5):
            A=V((-.115+i*.037,1.891,-.208))
            B=A+V((-.178+i*.014,.35+.029*(i%3),-.033))
            rod(A,B,.008,'916035',C,5,7)
            for x in [-1,1]:
                a=B.lerp(A,.19)
                plate([B,a+V((x*.019,.022,0)),a+V((x*.018,-.033,0)),a+V((0,-.04,0))],light if i%2 else 'b2bc6e',C,.004,.001,0)
    line((.098*s,.764,.052),(.209*s,.73,.081),.011,trim,f+'Leg')
    oval((s*.16,.698,.036),(.077,.101,.038),'254032',f+'Leg',m=5)
def orkan(s,f):
    # Gefiederte Schuppen und gestaffelte Blitzdiademe
    for i in range(3):
        x=.205+i*.047;y=2.04-i*.037
        plate(mirrored([(x-.054,y+.028,.075),(x+.123,y+.128,.005),(x+.086,y+.003,.061),(x-.002,y-.047,.089)],s),['4b3281','352156','241b43'][i],f+'Arm',.091,.011)
        line(((x-.021)*s,y+.024,.081),((x+.107)*s,y+.115,.019),.008,trim,f+'Arm')
        line(((x+.015)*s,y+.02,.078),((x+.088)*s,y+.067,.051),.004,light,f+'Arm',3)
    path=[(.012,1.828,.137),(.132,1.955,.118),(.092,1.952,.127),(.211,2.051,.077)]
    ribbon(mirrored(path,s),.039,ink,C,1)
    ribbon(mirrored([(x,y,z+.006) for x,y,z in path],s),.019,trim,C,2)
    ribbon(mirrored([(x,y,z+.012) for x,y,z in path],s),.006,light,C,3)
    for i in range(3):
        y=1.765-i*.075
        ribbon(mirrored([(.018,y-.032,.124),(.152,y+.041,.087)],s),.025,'503581','Spine1' if i<2 else 'Spine',1)
    plate(mirrored([(.072,2.331,.103),(.164,2.46,.004),(.149,2.343,.05),(.121,2.302,.067)],s),trim,'Head',.055,.004)
    line((s*.092,2.33,.102),(s*.148,2.428,.032),.007,light,'Head',3)
    path=[(.137,.313,-.011),(.212,.595,.015),(.157,.554,.022),(.182,.762,.084)]
    ribbon(mirrored(path,s),.025,trim,f+'Leg',1)
    ribbon(mirrored([(x,y,z+.007) for x,y,z in path],s),.008,light,f+'Leg',3)
def basalt(s,f):
    # Unterschiedliche Flanken und versetzte Risse um den glühenden Kern
    for a in range(3):
        for j in range(4):
            t=(j-1.6)*.73
            x=.315+.061*a; y=2.023-.069*a
            p=V((x*s+.078*cos(t)*s,y+.123*cos(t),-.042+.167*sin(t)))
            oval(p,(.09-.006*a,.109,.081),rand.choice(['343548','484354','554a4d','3d4050']),f+'Arm',(rand.random(),.51,.21),4,7,5,False,.19)
            if j<2:continue
            u=p+V((s*.008,.009,.058))
            line(u+V((-.04*s,.034,.004)),u,.009,light,f+'Arm',3)
            line(u,u+V((.042*s,-.013,-.012)),.006,'ffbc44',f+'Arm',3)
    for i in range(3):
        y=1.876-i*.116;z=.155-.016*i
        P=[(.055,y+.045,z+.035),(.154,y+.092,z+.042),(.242-.017*i,y+.089,z-.018),(.188,y-.015,z),(.080,y-.045,z+.026)]
        plate(mirrored(P,s),['503e3e','3a3642','433d46'][i],C if not i else 'Spine1',.103,.011,4)
        line((.083*s,y-.043,z+.025),(.188*s,y-.013,z),.008,light,C if not i else 'Spine1',3)
    for i in range(4):
        y=.722-i*.111;z=.103-i*.036
        oval((s*.176,y,z),(.133-i*.012,.113,.067),'454051' if i%2 else '333346',f+'Leg',(0,.13,.416*i),4,8,5,False,.12)
        line((.109*s,y,z+.053),(.19*s,y+.04,z+.05),.007,light,f+'Leg',3)
    for i in range(4):
        x=.060+.046*i
        line((x*s,1.917+.04*(i%2),-.244),((x+.052)*s,1.938+.04*((i+1)%2),-.224),.011,light,C,3)
    for j in range(2):
        bolt((s*(.147+j*.021),1.927+j*.035,.2-j*.009),.013,trim,C)
def center():
    if role=='kobalt':
        for r,z,c,m in [(.069,.162,ink,1),(.054,.171,trim,2),(.045,.182,'102542',1),(.032,.19,light,3),(.019,.198,'fff1be',3)]:bolt((0,1.909,z),r,c,C,m)
    if role=='orkan':
        for s in [1,-1]:
            plate([(0,1.975,.15),(.053*s,1.875,.155),(0,1.785,.15)],ink,C,.051,.003)
            plate([(0,1.939,.169),(.032*s,1.876,.165),(0,1.82,.169)],light,C,.018,.002,3)
    if role=='basalt':
        for r,z,c,m in [(.087,.232,ink,4),(.073,.242,trim,2),(.064,.251,'361923',1),(.052,.26,light,3),(.023,.268,'ffca65',3)]:bolt((0,1.869,z),r,c,C,m)
    if role=='haupt':
        for i in range(3):
            y=2.262-i*.014
            line((-.039,y,.137),(.039,y,.137),.004,'142439','Head')
    if role=='sehne':
        for i in range(3):
            x=.066+i*.024
            line((x-.013,1.802+i*.026,.126),(x+.008,1.853+i*.026,.127),.006,trim,C)
C='Spine2'
for role,fn,ink,trim,light in [
    ('haupt',salto,'0a202e','79a6b9','41effb'),
    ('kobalt',kobalt,'112039','b6cadd','ff8e25'),
    ('sehne',sehne,'102822','cf9742','a4dc38'),
    ('orkan',orkan,'211641','e7b369','92edff'),
    ('basalt',basalt,'282433','c56f35','ff5a0f')]:
  for fern in [False,True]:
    rows=[];facesOut=[];rand=random.Random(193)
    for s,f in [(1,'Left'),(-1,'Right')]:
        fn(s,f);cuff(s,f)
    center()
    assert len(rows)<65536
    payload=struct.pack('<4sII',b'CS93',len(rows),len(facesOut))+b''.join(rows)+struct.pack('<%dH'%len(facesOut),*facesOut)
    suffix='-fern' if fern else ''
    (root/f'assets/form193-{role}{suffix}.bin').write_bytes(payload)
    print(role+suffix,len(rows),len(facesOut)//3,len(payload))
