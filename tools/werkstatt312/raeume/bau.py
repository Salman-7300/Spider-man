"""Werkzeuge fuer die Raeume hinter den Scheiben (City Swing 3.12).
x nach rechts (von aussen gesehen), y in den Raum hinein, z nach oben, Meter."""
import bpy, math, random
from mathutils import Vector, Matrix

MAT={}
def rgb(h): return tuple(((int(h[i:i+2],16)/255)**2.2) for i in (1,3,5)) if isinstance(h,str) else h
def mat(farbe, rau=.55, metall=0., leucht=0., glanz=None, name=None, glas=False, bild=None, struktur=None, skala=1., farbe2=None):
    k=(farbe,rau,metall,leucht,glas,bild,struktur,skala,farbe2)
    if k in MAT: return MAT[k]
    m=bpy.data.materials.new('m%d'%len(MAT)); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=n.get('Principled BSDF'); c=rgb(farbe)+(1,)
    b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rau; b.inputs['Metallic'].default_value=metall
    if leucht: b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=leucht
    if glas: b.inputs['Transmission Weight'].default_value=.92; b.inputs['Roughness'].default_value=.04; b.inputs['IOR'].default_value=1.45
    if struktur:
        co=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); l.new(co.outputs['Object'],mp.inputs['Vector']); ra=n.new('ShaderNodeValToRGB')
        f2=rgb(farbe2 or '#000000')
        if struktur=='holz':
            mp.inputs['Scale'].default_value=(skala*1.2,skala*1.2,skala*9); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=2.2; t.inputs['Detail'].default_value=7; t.inputs['Distortion'].default_value=.8; l.new(mp.outputs[0],t.inputs['Vector']); aus=t.outputs[0]
        elif struktur=='holzx':
            mp.inputs['Scale'].default_value=(skala*1.,skala*9,skala*9); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=2.2; t.inputs['Detail'].default_value=7; t.inputs['Distortion'].default_value=.8; l.new(mp.outputs[0],t.inputs['Vector']); aus=t.outputs[0]
        elif struktur=='stein':
            mp.inputs['Scale'].default_value=(skala,)*3; t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=3; t.inputs['Detail'].default_value=9; l.new(mp.outputs[0],t.inputs['Vector']); aus=t.outputs[0]
        elif struktur=='schach':
            mp.inputs['Scale'].default_value=(skala,)*3; t=n.new('ShaderNodeTexChecker'); t.inputs['Scale'].default_value=1; l.new(mp.outputs[0],t.inputs['Vector']); t.inputs['Color1'].default_value=c; t.inputs['Color2'].default_value=f2+(1,); l.new(t.outputs[0],b.inputs['Base Color']); aus=None
        elif struktur=='ziegel' or struktur=='fliese' or struktur=='dielen':
            # Ebene aus Objektkoordinaten: x+y quer, z hoch (Waende) bzw. x,y (Boden)
            t=n.new('ShaderNodeTexBrick'); sx=n.new('ShaderNodeSeparateXYZ'); cb=n.new('ShaderNodeCombineXYZ'); l.new(co.outputs['Object'],sx.inputs[0])
            if struktur=='dielen': l.new(sx.outputs[1],cb.inputs[0]); l.new(sx.outputs[0],cb.inputs[1])
            else:
                ad=n.new('ShaderNodeMath'); l.new(sx.outputs[0],ad.inputs[0]); l.new(sx.outputs[1],ad.inputs[1]); l.new(ad.outputs[0],cb.inputs[0]); l.new(sx.outputs[2],cb.inputs[1])
            l.new(cb.outputs[0],t.inputs['Vector']); t.inputs['Scale'].default_value=1/skala
            t.inputs['Color1'].default_value=c; t.inputs['Color2'].default_value=f2+(1,); mo=tuple(x*.45 for x in f2)+(1,)
            if struktur=='ziegel': t.inputs['Brick Width'].default_value=1.; t.inputs['Row Height'].default_value=.36; t.inputs['Mortar Size'].default_value=.03; t.inputs['Mortar'].default_value=tuple(.5*x+.18 for x in c[:3])+(1,)
            elif struktur=='dielen': t.inputs['Brick Width'].default_value=12.; t.inputs['Row Height'].default_value=1.; t.inputs['Mortar Size'].default_value=.012; t.inputs['Mortar'].default_value=mo
            else: t.offset=0; t.inputs['Brick Width'].default_value=1.; t.inputs['Row Height'].default_value=1.; t.inputs['Mortar Size'].default_value=.02; t.inputs['Mortar'].default_value=tuple(x*.7 for x in c[:3])+(1,)
            l.new(t.outputs[0],b.inputs['Base Color']); aus=None
        if aus is not None:
            l.new(aus,ra.inputs[0]); ra.color_ramp.elements[0].position=.34; ra.color_ramp.elements[1].position=.68; ra.color_ramp.elements[0].color=f2+(1,); ra.color_ramp.elements[1].color=c; l.new(ra.outputs[0],b.inputs['Base Color'])
    if bild:
        t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(bild,check_existing=True); l.new(t.outputs[0],b.inputs['Base Color'])
        if leucht: l.new(t.outputs[0],b.inputs['Emission Color'])
    MAT[k]=m; return m

class Sammler:
    """Viele kleine Teile in einem Netz, das spart Zeit beim Rechnen"""
    def __init__(s): s.v=[]; s.f=[]; s.m=[]; s.g=[]; s.mats=[]
    def mi(s,m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def add(s,V,F,m,glatt=False):
        o=len(s.v); s.v+=[tuple(v) for v in V]; i=s.mi(m)
        for f in F: s.f.append([o+k for k in f]); s.m.append(i); s.g.append(glatt)
    def bauen(s,name='netz'):
        me=bpy.data.meshes.new(name); me.from_pydata(s.v,[],s.f); 
        for m in s.mats: me.materials.append(m)
        me.polygons.foreach_set('material_index',s.m); me.polygons.foreach_set('use_smooth',s.g); me.update(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
S=None
def neu():
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True); MAT.clear(); S=Sammler()
def dreh(V,w=0,um=None,kipp=0):
    M=Matrix.Translation(um or (0,0,0))@Matrix.Rotation(w,4,'Z')@Matrix.Rotation(kipp,4,'X')@Matrix.Translation(-Vector(um or (0,0,0))); return [M@Vector(v) for v in V]
def kiste(x0,y0,z0,x1,y1,z1,m,f=0.,w=0,um=None,kipp=0):
    """f: Fase"""
    if x1<x0:x0,x1=x1,x0
    if y1<y0:y0,y1=y1,y0
    if z1<z0:z0,z1=z1,z0
    f=min(f,(x1-x0)*.45,(y1-y0)*.45,(z1-z0)*.45)
    if um is None: um=((x0+x1)/2,(y0+y1)/2,z0)
    if f<=0:
        V=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]; F=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    else:
        V=[];F=[]
        def ring(z,a): i=len(V); V.extend([(x0+a+f,y0+a,z),(x1-a-f,y0+a,z),(x1-a,y0+a+f,z),(x1-a,y1-a-f,z),(x1-a-f,y1-a,z),(x0+a+f,y1-a,z),(x0+a,y1-a-f,z),(x0+a,y0+a+f,z)]); return i
        r=[ring(z0,f*.7),ring(z0+f,0),ring(z1-f,0),ring(z1,f*.7)]
        for a,b in zip(r,r[1:]):
            for i in range(8): j=(i+1)%8; F.append((a+i,a+j,b+j,b+i))
        F.append(tuple(r[0]+i for i in range(7,-1,-1))); F.append(tuple(r[3]+i for i in range(8)))
    if w or kipp: V=dreh(V,w,um,kipp)
    S.add(V,F,m)
def rohr(a,b,r,m,n=12,r2=None,glatt=True):
    a=Vector(a);b=Vector(b);d=(b-a).normalized(); q=d.to_track_quat('Z','Y'); r2=r if r2 is None else r2; V=[];F=[]
    for p,R in ((a,r),(b,r2)):
        for i in range(n): w=i/n*math.tau; V.append(p+q@Vector((math.cos(w)*R,math.sin(w)*R,0)))
    for i in range(n): j=(i+1)%n; F.append((i,j,n+j,n+i))
    S.add(V,F,m,glatt); S.add(V[:n],[tuple(range(n-1,-1,-1))],m); S.add(V[n:],[tuple(range(n))],m)
def dreher(x,y,z,profil,m,n=20,skx=1,sky=1):
    """Drehkoerper: profil [(r,z)...]"""
    V=[];F=[]
    for r,h in profil:
        for i in range(n): w=i/n*math.tau; V.append((x+math.cos(w)*r*skx,y+math.sin(w)*r*sky,z+h))
    for k in range(len(profil)-1):
        for i in range(n): j=(i+1)%n; a=k*n; F.append((a+i,a+j,a+n+j,a+n+i))
    F.append(tuple(range(n-1,-1,-1))); k=(len(profil)-1)*n; F.append(tuple(k+i for i in range(n))); S.add(V,F,m,True)
def kugel(x,y,z,r,m,sz=1,n=14,sx=1,sy=1):
    p=[(math.sin(a/8*math.pi)*r+1e-4,-math.cos(a/8*math.pi)*r*sz) for a in range(9)]; dreher(x,y,z,p,m,n,sx,sy)
def flaeche(V,m): S.add(V,[tuple(range(len(V)))],m)
def schrift(t,x,y,z,h,m,tief=.02,mitte=True,rot=(math.pi/2,0,0),font=None,breit=None):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=h*1.38; c.extrude=tief; c.align_x='CENTER' if mitte else 'LEFT'; c.align_y='CENTER'
    if font: c.font=bpy.data.fonts.load(font,check_existing=True)
    o=bpy.data.objects.new('t',c); o.location=(x,y,z); o.rotation_euler=rot; c.materials.append(m); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    if breit and o.dimensions.x>breit: o.scale=(breit/o.dimensions.x,)*3
    return o
def licht(x,y,z,w,farbe='#fff1dc',gr=.5,art='AREA',gr2=None,rot=None,schatten=True):
    d=bpy.data.lights.new('l',art); d.energy=w; d.color=rgb(farbe)
    if art=='AREA': d.size=gr; 
    if art=='AREA' and gr2: d.shape='RECTANGLE'; d.size_y=gr2
    if art in('POINT','SPOT'): d.shadow_soft_size=gr
    if art=='SPOT': d.spot_size=1.5; d.spot_blend=.8
    o=bpy.data.objects.new('l',d); o.location=(x,y,z); bpy.context.collection.objects.link(o)
    if rot: o.rotation_euler=rot
    return o
def huelle(W,D,H,wand,boden,decke,seite=None):
    """Raum: Rueckwand, Seiten, Boden, Decke (Innenseiten), vorn offen"""
    flaeche([(0,D,0),(W,D,0),(W,D,H),(0,D,H)],wand); flaeche([(0,0,0),(0,D,0),(0,D,H),(0,0,H)],seite or wand); flaeche([(W,D,0),(W,0,0),(W,0,H),(W,D,H)],seite or wand)
    flaeche([(0,0,0),(W,0,0),(W,D,0),(0,D,0)],boden); flaeche([(0,0,H),(0,D,H),(W,D,H),(W,0,H)],decke)
def rechne(W,H,D,c,datei,px=1024,py=512,proben=96,umwelt=.35,himmel='#cfe2ff',belichtung=0.,ansicht='AgX',look='AgX - Medium High Contrast'):
    if S.v: S.bauen()
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=proben; sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'; sc.cycles.max_bounces=5; sc.cycles.diffuse_bounces=3; sc.cycles.glossy_bounces=3; sc.cycles.transmission_bounces=4; sc.cycles.sample_clamp_indirect=4; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.03; sc.render.threads_mode='FIXED'; sc.render.threads=2; sc.render.use_persistent_data=False
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=rgb(himmel)+(1,); bg.inputs[1].default_value=umwelt
    k=bpy.data.cameras.new('k'); o=bpy.data.objects.new('k',k); o.location=(W/2,-c,H/2); o.rotation_euler=(math.pi/2,0,0); bpy.context.collection.objects.link(o); sc.camera=o
    # Fenster W x H im Abstand c fuellt das Bild; Bildseiten duerfen verzerrt sein
    k.sensor_fit='HORIZONTAL'; k.lens_unit='FOV'; k.angle=2*math.atan(W/2/c); k.clip_start=.01; k.clip_end=60
    sc.render.resolution_x=px; sc.render.resolution_y=py; sc.render.resolution_percentage=100; ra=(W/px)/(H/py)   # Breite je Punkt / Hoehe je Punkt
    if ra>=1: sc.render.pixel_aspect_x=ra; sc.render.pixel_aspect_y=1
    else: sc.render.pixel_aspect_x=1; sc.render.pixel_aspect_y=1/ra
    sc.view_settings.view_transform=ansicht
    try: sc.view_settings.look=look
    except Exception: pass
    sc.view_settings.exposure=belichtung
    vl=sc.view_layers[0]; vl.use_pass_z=True; sc.render.image_settings.file_format='OPEN_EXR_MULTILAYER' if False else 'PNG'
    sc.render.image_settings.color_mode='RGB'; sc.render.filepath=datei+'.png'
    # Tiefe: zweiter Durchgang mit einer Probe ueber ein Material, das die Entfernung ausgibt
    bpy.ops.render.render(write_still=True)
    z=bpy.data.materials.new('tiefe'); z.use_nodes=True; n=z.node_tree.nodes; l=z.node_tree.links; n.clear(); g=n.new('ShaderNodeNewGeometry'); sx=n.new('ShaderNodeSeparateXYZ'); dv=n.new('ShaderNodeMath'); dv.operation='DIVIDE'; dv.inputs[1].default_value=D; em=n.new('ShaderNodeEmission'); au=n.new('ShaderNodeOutputMaterial'); l.new(g.outputs['Position'],sx.inputs[0]); l.new(sx.outputs[1],dv.inputs[0]); l.new(dv.outputs[0],em.inputs[0]); l.new(em.outputs[0],au.inputs[0])
    vl.material_override=z; sc.cycles.samples=1; sc.cycles.use_denoising=False; sc.cycles.pixel_filter_type='BOX'; sc.cycles.filter_width=.01; bg.inputs[1].default_value=0; sc.view_settings.view_transform='Raw'; sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.render.image_settings.color_mode='BW'; sc.render.image_settings.color_depth='16'; sc.render.filepath=datei+'-t.png'; bpy.ops.render.render(write_still=True)
