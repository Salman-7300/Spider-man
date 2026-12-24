# Heldenbase: Plattform mit Halle und Terrasse, gebaut in Blender, Licht mit Cycles gebacken
import bpy,math,sys,time,random
from mathutils import Vector,Matrix
S=int(sys.argv[1]) if len(sys.argv)>1 else 48; G=int(sys.argv[2]) if len(sys.argv)>2 else 2048
bpy.ops.wm.read_factory_settings(use_empty=True);C=bpy.context;random.seed(7)
M={}
def mat(n,c,ro=.6,me=0,em=0,al=1):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=ro;b.inputs['Metallic'].default_value=me
    if em:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=em
    if al<1:b.inputs['Alpha'].default_value=al;m.surface_render_method='BLENDED' if hasattr(m,'surface_render_method') else None
    M[n]=m
mat('Boden',(.070,.078,.092),.32,.1);mat('Fuge',(.012,.014,.017),.8);mat('Stein',(.40,.40,.385),.8);mat('SteinDunkel',(.17,.175,.18),.8);mat('Paneel',(.60,.615,.63),.55);mat('Dunkel',(.035,.040,.050),.5,.3)
mat('Metall',(.30,.32,.35),.35,.8);mat('Holz',(.29,.165,.085),.6);mat('Stoff',(.075,.125,.155),.95);mat('Blatt',(.075,.20,.060),.9);mat('Leucht',(.10,.95,.88),.5,0,5);mat('Lampe',(1,.93,.82),.5,0,9);mat('Glas',(.45,.62,.70),.08,0,0,.22);mat('Milchglas',(.10,.16,.20),.2,0,0,.55);mat('Rot',(1,.10,.05),.5,0,6)
obs=[]
def P(x,y,z):return Vector((x,-z,y))
def fertig(o,m,bev=0,seg=2):
    o.data.materials.append(M[m])
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='ANGLE';C.view_layer.objects.active=o
        for q in C.selected_objects:q.select_set(False)
        o.select_set(True);bpy.ops.object.modifier_apply(modifier='b')
    obs.append(o);return o
def box(m,x0,x1,y0,y1,z0,z1,bev=0,ry=0):
    bpy.ops.mesh.primitive_cube_add(size=1);o=C.object;o.scale=(x1-x0,z1-z0,y1-y0);o.location=P((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);o.rotation_euler=(0,0,ry);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);return fertig(o,m,bev)
def zyl(m,x,y0,y1,z,r,r2=None,n=40,bev=0):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=y1-y0);o=C.object;o.location=P(x,(y0+y1)/2,z);bpy.ops.object.transform_apply(location=True)
    o=fertig(o,m,bev);
    for f in o.data.polygons:f.use_smooth=abs(f.normal.z)<.7
    return o
def ring(m,x,y,z,r0,r1,h,n=64,a0=0,a1=360):
    # flacher Ring mit rechteckigem Querschnitt; Winkel 0 = Sueden (+z), im Uhrzeigersinn egal
    v=[];f=[];voll=abs(a1-a0)>=360;k=n if voll else n+1
    for i in range(k):
        a=math.radians(a0+(a1-a0)*i/n);s,c=math.sin(a),math.cos(a)
        for r,yy in((r0,y),(r1,y),(r1,y+h),(r0,y+h)):v.append(P(x+s*r,yy,z+c*r))
    for i in range(n):
        j=(i+1)%k
        for q in range(4):p=(q+1)%4;f.append((i*4+q,j*4+q,j*4+p,i*4+p))
    if not voll:f+= [(3,2,1,0),((k-1)*4,(k-1)*4+1,(k-1)*4+2,(k-1)*4+3)]
    me=bpy.data.meshes.new('r');me.from_pydata(v,[],f);o=bpy.data.objects.new('r',me);C.collection.objects.link(o);C.view_layer.objects.active=o
    for q in C.selected_objects:q.select_set(False)
    o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');return fertig(o,m)
def stab(m,a,b,r,n=10):
    a,b=P(*a),P(*b);d=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d.length);o=C.object;o.matrix_world=Matrix.Translation((a+b)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4();bpy.ops.object.transform_apply(location=True,rotation=True);o=fertig(o,m)
    for f in o.data.polygons:f.use_smooth=True
    return o
def busch(x,y,z,r):
    for i in range(5):
        a=i*2.4;bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=r*random.uniform(.55,.8));o=C.object
        for v in o.data.vertices:v.co*=random.uniform(.86,1.12)
        o.location=P(x+math.sin(a)*r*.45,y+r*(.4+.16*i),z+math.cos(a)*r*.45);bpy.ops.object.transform_apply(location=True);fertig(o,'Blatt')
# ---- Plattform
box('SteinDunkel',-11,11,-.50,-.02,-13.5,13.5,.05);box('Metall',-11.12,11.12,-.62,-.50,-13.62,13.62,.03)
for a in((-11.06,11.06,-.34,-.24,13.50,13.56),(-11.06,11.06,-.34,-.24,-13.56,-13.50),(-11.06,-11.0,-.34,-.24,-13.5,13.5),(11.0,11.06,-.34,-.24,-13.5,13.5)):box('Leucht',*a)
box('Dunkel',-7.2,7.2,-1.15,-.62,-9.6,9.6,.05);
for x in(-1,1):
    for z in(-11.2,-6,0,6,11.2):stab('Metall',(x*10.2,-.62,z),(x*6.4,-3.9,max(-8.3,min(8.3,z*.8))),.13);
for z in(-1,1):
    for x in(-6,0,6):stab('Metall',(x,-.62,z*12.8),(x*.8,-3.9,z*8.6),.13)
# Bodenplatten
def platten(m,x0,x1,z0,z1,nx,nz,y,f=.018):
    bx,bz=(x1-x0)/nx,(z1-z0)/nz
    for i in range(nx):
        for j in range(nz):box(m,x0+i*bx+f,x0+(i+1)*bx-f,-.02,y,z0+j*bz+f,z0+(j+1)*bz-f)
box('Fuge',-10.95,10.95,-.03,-.012,-13.45,13.45)
platten('Boden',-10.6,10.6,-13.0,1.6,10,7,0);platten('Stein',-10.95,10.95,1.6,13.4,14,8,0)
box('Metall',-10.95,10.95,-.02,.004,1.52,1.68)
# Landekreis
ring('Leucht',0,-.01,8.0,2.95,3.07,.022);ring('SteinDunkel',0,-.01,8.0,2.05,2.9,.018);ring('Leucht',0,-.01,8.0,.55,.62,.022,40)
for a in range(4):
    w=a*math.pi/2;s,c=math.sin(w),math.cos(w);o=box('Leucht',-.05,.05,-.01,.012,1.15,1.75);o.data.transform(Matrix.Rotation(w,4,'Z'));o.data.transform(Matrix.Translation(P(0,0,8.0)))
# ---- Halle: Dach, Stuetzen, Waende
box('Paneel',-10.9,10.9,5.45,5.95,-13.3,2.6,.12,0);box('Dunkel',-10.3,10.3,5.36,5.46,-12.8,2.1,.02);box('Leucht',-10.6,10.6,5.60,5.72,2.58,2.64)
for x in(-1,1):box('Leucht',min(x*10.88,x*10.94),max(x*10.88,x*10.94),5.60,5.72,-13.1,2.4)
for x in(-10.45,10.45):
    for z in(-12.85,-8.6,-4.4,1.9):box('Metall',x-.13,x+.13,0,5.4,z-.22,z+.22,.03)
for x in(-6.2,-2.1,2.1,6.2):box('Metall',x-.10,x+.10,0,5.4,-13.02,-12.68,.03)
box('Glas',-10.3,10.3,.12,5.36,-12.88,-12.84);box('Metall',-10.4,10.4,0,.12,-12.98,-12.74);box('Metall',-10.4,10.4,2.95,3.02,-12.92,-12.80)
for x in(-1,1):
    a,b=sorted((x*10.43,x*10.47));box('Glas',a,b,.12,5.36,-12.8,-8.6);box('Glas',a,b,.12,5.36,-8.6,-4.4)
    a,b=sorted((x*10.30,x*10.60));box('Paneel',a,b,0,5.4,-4.2,1.7,.02);box('Metall',a,b,0,.12,-12.8,-4.4)
    a,b=sorted((x*10.27,x*10.31));
    for z in(-2.8,-1.4,0):box('Dunkel',a,b,.1,5.3,z-.012,z+.012)
# Deckenlicht: Bogen ueber den Podesten und zwei Bahnen
for r in(5.9,):ring('Lampe',0,5.30,-3.2,r,r+.16,.06,60,95,265)
for x in(-3.4,3.4):box('Lampe',x-.07,x+.07,5.30,5.36,-3.0,1.5)
ring('Metall',0,5.05,-2.6,1.45,1.6,.12,48);ring('Leucht',0,5.03,-2.6,1.49,1.56,.02,48)
for a in range(4):w=a*math.pi/2+.78;stab('Metall',(math.sin(w)*1.52,5.15,-2.6+math.cos(w)*1.52),(math.sin(w)*1.52,5.38,-2.6+math.cos(w)*1.52),.02,6)
# ---- Fuenf Podeste
POD=[]
for w in(-76,-38,0,38,76):
    a=math.radians(w);x=6.9*math.sin(a);z=-3.4-6.3*math.cos(a);POD.append((x,z,w))
    zyl('Dunkel',x,0,.14,z,1.16,1.12,48);zyl('Metall',x,.14,.26,z,1.06,1.02,48,.015);ring('Leucht',x,.12,z,1.03,1.10,.05,56);zyl('Dunkel',x,.26,.275,z,.93,.93,48)
    # Rueckwand zeigt vom Mittelpunkt weg
    ru=180-w
    ring('Milchglas',x,.30,z,1.40,1.44,2.75,20,ru-46,ru+46);ring('Metall',x,3.05,z,1.36,1.48,.07,20,ru-48,ru+48);ring('Metall',x,.0,z,1.34,1.50,.30,20,ru-48,ru+48)
    for q in(-48,48):
        b=math.radians(ru+q);stab('Metall',(x+math.sin(b)*1.42,.0,z+math.cos(b)*1.42),(x+math.sin(b)*1.42,3.12,z+math.cos(b)*1.42),.045)
    zyl('Metall',x,5.18,5.37,z,.42,.42,28);zyl('Lampe',x,5.165,5.185,z,.34,.34,28)
# ---- Tisch mit Stadtmodell (Hologramm kommt im Spiel dazu)
zyl('Dunkel',0,0,.10,-2.6,1.05,1.05,48);zyl('Metall',0,.10,.72,-2.6,.62,.95,48);zyl('Dunkel',0,.72,.88,-2.6,1.34,1.40,56,.02);ring('Leucht',0,.86,-2.6,1.28,1.34,.035,64)
# ---- Westen: Aufzug und Werkbank
box('Metall',-10.32,-10.12,0,2.95,-1.35,.95,.03);box('Dunkel',-10.14,-10.08,.0,2.62,-1.10,.70);box('Metall',-10.10,-10.05,.03,2.58,-1.07,-.215);box('Metall',-10.10,-10.05,.03,2.58,-.185,.67);box('Leucht',-10.13,-10.06,2.70,2.78,-.95,.55);box('Leucht',-10.13,-10.08,1.10,1.22,.80,.86)
box('Holz',-10.25,-9.35,.86,.93,-4.3,-1.75,.01);
for z in(-4.2,-1.9):box('Metall',-10.2,-9.45,0,.86,z-.03,z+.03)
box('Dunkel',-10.2,-9.5,.12,.80,-4.1,-3.2,.02)
for i in range(3):
    z=-3.9+.9*i;box('Dunkel',-10.22,-10.17,1.12,1.72,z-.42,z+.42,.01);box('Dunkel',-9.72,-9.52,.93,.95,z-.22,z+.22)
box('Dunkel',-10.28,-10.22,2.2,4.1,-4.05,-1.65,.02)
# ---- Osten: Sofa, Tisch, Regal
box('Stoff',9.0,10.1,.12,.46,-3.6,.6,.08);box('Stoff',9.85,10.2,.40,.92,-3.6,.6,.08);box('Stoff',7.6,9.0,.12,.46,-.35,.6,.08);box('Stoff',7.6,9.9,.40,.92,.45,.78,.08)
for z in(-2.7,-1.5):box('Stoff',9.62,9.92,.46,.80,z-.5,z+.5,.08)
box('Dunkel',7.7,10.1,.0,.12,-3.5,.5);zyl('Holz',7.95,.34,.40,-1.75,.52,.52,40,.01);zyl('Metall',7.95,.02,.34,-1.75,.05,.05,14);zyl('Metall',7.95,0,.03,-1.75,.30,.30,28)
box('Holz',10.0,10.26,1.75,1.80,-3.9,1.2);box('Holz',10.0,10.26,2.55,2.60,-3.9,1.2);
for z in(-3.88,-1.35,1.18):box('Metall',10.0,10.26,1.70,3.0,z-.015,z+.015)
box('Leucht',10.24,10.27,1.80,1.825,-3.85,1.15);box('Leucht',10.24,10.27,2.60,2.625,-3.85,1.15)
# ---- Pflanzen, Terrasse
def kuebel(x,z,b,t,h=.62):box('SteinDunkel',x-b/2,x+b/2,0,h,z-t/2,z+t/2,.03);box('Fuge',x-b/2+.05,x+b/2-.05,h-.02,h+.004,z-t/2+.05,z+t/2-.05)
for x in(-9.7,9.7):
    zyl('SteinDunkel',x,0,.62,-11.9,.40,.50,28,.02);busch(x,.55,-11.9,.72)
for x in(-1,1):
    kuebel(x*10.25,4.9,1.0,3.2);kuebel(x*10.25,11.6,1.0,2.6)
    for z in(3.8,4.9,6.0,10.8,12.2):busch(x*10.25,.5,z,.52)
    a,b=sorted((x*10.86,x*10.90));box('Glas',a,b,.1,1.05,6.7,10.1);box('Metall',a-.02,b+.02,1.05,1.10,6.7,10.1);box('Metall',a-.02,b+.02,0,.10,6.7,10.1)
    for z in(6.75,8.4,10.05):box('Metall',a-.03,b+.03,0,1.05,z-.03,z+.03)
    box('Holz',min(x*8.2,x*9.4),max(x*8.2,x*9.4),.40,.47,4.0,6.0,.015);
    for z in(4.25,5.75):box('Metall',min(x*8.3,x*9.3),max(x*8.3,x*9.3),0,.40,z-.04,z+.04)
for x in(-9,-6,-3,0,3,6,9):zyl('Metall',x,0,.10,13.2,.09,.08,18);zyl('Leucht',x,.10,.125,13.2,.07,.07,18)
# Fernrohr
for a in(0,120,240):w=math.radians(a);stab('Metall',(6.6+math.sin(w)*.42,0,11.6+math.cos(w)*.42),(6.6,1.22,11.6),.022,8)
stab('Paneel',(6.42,1.14,11.25),(6.92,1.44,12.2),.085,20);stab('Dunkel',(6.88,1.415,12.12),(6.96,1.463,12.28),.10,20);stab('Dunkel',(6.36,1.105,11.13),(6.44,1.152,11.28),.045,14)
# Dach: Mast, Schuessel, Geraete
zyl('Metall',7.2,5.95,6.25,-9.5,.55,.50,28);stab('Metall',(7.2,6.2,-9.5),(7.2,15.5,-9.5),.085,14);stab('Metall',(7.2,15.4,-9.5),(7.2,18.6,-9.5),.035,8);zyl('Rot',7.2,18.55,18.80,-9.5,.10,.10,14)
for y in(9,12):ring('Metall',7.2,y,-9.5,.36,.42,.05,24);[stab('Metall',(7.2,y+.02,-9.5),(7.2+math.sin(q)*.4,y+.02,-9.5+math.cos(q)*.4),.018,6) for q in(0,2.1,4.2)]
box('SteinDunkel',-8.6,-5.2,5.95,6.9,-11.4,-9.2,.05);box('Metall',-4.6,-3.0,5.95,6.6,-11.2,-9.6,.04)
zyl('Metall',1.4,5.95,6.9,-10.2,.08,.08,14)
v=[];f=[];n=28
for i in range(6):
    r=1.15*i/5
    for j in range(n):a=2*math.pi*j/n;v.append((r*math.cos(a),r*math.sin(a),.42*(r/1.15)**2))
for i in range(5):
    for j in range(n):k=(j+1)%n;f.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j))
me=bpy.data.meshes.new('s');me.from_pydata(v,[],f);o=bpy.data.objects.new('s',me);C.collection.objects.link(o);so=o.modifiers.new('d','SOLIDIFY');so.thickness=.04;C.view_layer.objects.active=o
for q in C.selected_objects:q.select_set(False)
o.select_set(True);bpy.ops.object.modifier_apply(modifier='d');o.data.transform(Matrix.Translation(P(1.4,7.15,-10.2))@Matrix.Rotation(.7,4,'X'));[setattr(p,'use_smooth',True) for p in o.data.polygons];fertig(o,'Paneel')
# ---- zusammenfassen
for q in C.selected_objects:q.select_set(False)
for o in obs:o.select_set(True)
C.view_layer.objects.active=obs[0];bpy.ops.object.join();B=C.object;B.name='Base';me=B.data
print('Dreiecke',sum(len(p.vertices)-2 for p in me.polygons),'Materialien',len(me.materials))
import json;json.dump(POD,open('podeste.json','w'))
# ---- Licht backen
me.uv_layers.new(name='UVMap');me.uv_layers.new(name='Licht');me.uv_layers.active=me.uv_layers['Licht'];me.uv_layers['Licht'].active_render=True
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(50),island_margin=.0012,area_weight=0,scale_to_bounds=False);bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(margin=.0012,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
sc=C.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=S;sc.cycles.use_denoising=False;sc.cycles.max_bounces=5
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[1].default_value=0
def lampe(x,y,z,g,e,c=(1,.93,.82),ziel=None,typ='AREA'):
    l=bpy.data.lights.new('l',typ);l.energy=e;l.color=c
    if typ=='AREA':l.size=g
    else:l.spot_size=g;l.spot_blend=.6;l.shadow_soft_size=.15
    o=bpy.data.objects.new('l',l);o.location=P(x,y,z);C.collection.objects.link(o)
for x,z,_ in POD:lampe(x,5.1,z,math.radians(48),420,typ='SPOT')
lampe(0,5.0,-2.6,5,210);lampe(-6.5,5.0,-1,3,95);lampe(6.5,5.0,-1,3,95);lampe(0,4.6,3.6,6,55,(.8,.92,1))
def backen(typ,name,**k):
    t=time.time();im=bpy.data.images.new(name,G,G,float_buffer=typ!='AO');im.colorspace_settings.name='Non-Color' if typ=='AO' else 'Linear Rec.709'
    for m in me.materials:
        n=m.node_tree.nodes.get('B') or m.node_tree.nodes.new('ShaderNodeTexImage');n.name='B';n.image=im;m.node_tree.nodes.active=n
    for q in C.selected_objects:q.select_set(False)
    B.select_set(True);C.view_layer.objects.active=B;bpy.ops.object.bake(type=typ,margin=5,use_clear=True,**k);print(typ,time.time()-t);return im
import numpy as np
from PIL import Image
import cv2
im=backen('DIFFUSE','licht',pass_filter={'DIRECT','INDIRECT'});a=np.empty(G*G*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(G,G,4)[::-1,:,:3];np.save('licht.npy',a.astype(np.float16))
sc.world.light_settings.distance=2.2 if hasattr(w,'light_settings') else 0
im=backen('AO','ao');a=np.empty(G*G*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(G,G,4)[::-1,:,0];np.save('ao.npy',a.astype(np.float16))
for m in me.materials:m.node_tree.nodes.remove(m.node_tree.nodes['B'])
for q in C.selected_objects:q.select_set(False)
B.select_set(True);bpy.ops.export_scene.gltf(filepath='base.glb',export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_animations=False,export_texcoords=True,export_normals=True)
import os;print('GLB',os.path.getsize('base.glb')//1024)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('base.blend'))
