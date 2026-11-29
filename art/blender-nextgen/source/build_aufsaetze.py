# CITY SWING 2.0 - Dachaufsaetze fuer die Premium-Limousine: Taxischild und Polizei-Lichtbalken.
# Eigene Modelle. Gleiche Koordinaten wie premium-sedan.glb (Aufsatz sitzt direkt auf dem Dach).
# Aufruf: blender -b --factory-startup --python build_aufsaetze.py
import bpy, bmesh, os, json, math
from mathutils import Vector

S = r"C:\Users\Salma\Projects\City-Swing-Blender\art\blender-nextgen"
G = r"C:\Users\Salma\Projects\City-Swing-Integration\assets"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---- Dachhoehe der Limousine messen (Import, hoechster Punkt im mittleren Drittel)
bpy.ops.import_scene.gltf(filepath=os.path.join(G, "premium-sedan.glb"))
dg = bpy.context.evaluated_depsgraph_get()
top, zs = -1e9, []
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    e = o.evaluated_get(dg); m = e.to_mesh()
    for v in m.vertices:
        w = e.matrix_world @ v.co
        zs.append(w.y)  # Blender-Z = oben; nach glTF-Import liegt oben auf Z
        if abs(w.x) < 0.3 and abs(w.y) < 0.4: top = max(top, w.z)
    e.to_mesh_clear()
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
DACH = top
print("DACH", DACH)

def mat(name, col, emis=0.0, rough=0.4, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emis:
        b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = emis
    return m

def box(name, sx, sy, sz, loc, m, bevel=0.012):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object; o.name = name; o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        md = o.modifiers.new("b", 'BEVEL'); md.width = bevel; md.segments = 3
        bpy.ops.object.modifier_apply(modifier="b")
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o

def text(name, s, size, loc, rot, m, depth=0.004):
    bpy.ops.object.text_add(location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name
    o.data.body = s; o.data.size = size; o.data.extrude = depth; o.data.align_x = 'CENTER'; o.data.align_y = 'CENTER'
    bpy.ops.object.convert(target='MESH'); o.data.materials.append(m)
    return o

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join(); o = bpy.context.active_object; o.name = name
    return o

# ---- Taxischild: gelbes Leuchtschild mit schwarzem Schriftzug, kurzer Sockel
M_GELB = mat("TaxiSignLight", (1.0, 0.78, 0.12), emis=1.2, rough=0.35)
M_SCHW = mat("TaxiSignDark", (0.03, 0.03, 0.035), rough=0.5)
z0 = DACH
sock = box("TaxiFuss", 0.30, 0.10, 0.03, (0, 0, z0 + 0.015), M_SCHW, 0.006)
schild = box("TaxiKoerper", 0.46, 0.12, 0.15, (0, 0, z0 + 0.03 + 0.075), M_GELB, 0.02)
tv = text("TaxiTextV", "TAXI", 0.085, (0, -0.062, z0 + 0.105), (math.radians(90), 0, 0), M_SCHW)
th = text("TaxiTextH", "TAXI", 0.085, (0, 0.062, z0 + 0.105), (math.radians(90), 0, math.radians(180)), M_SCHW)
taxi = join([schild, sock, tv, th], "TaxiSign")

# ---- Polizei-Lichtbalken: dunkler Traeger, zwei blaue Lichtkoerper (einzeln schaltbar), Mittelteil mit Schrift
M_TRAEGER = mat("LightbarBase", (0.06, 0.065, 0.07), rough=0.45, metal=0.3)
M_BL = mat("LightBlueL", (0.1, 0.35, 1.0), emis=0.3, rough=0.15)
M_BR = mat("LightBlueR", (0.1, 0.35, 1.0), emis=0.3, rough=0.15)
M_WEISS = mat("LightbarSign", (0.92, 0.94, 0.96), emis=0.4, rough=0.3)
tr = box("LbTraeger", 1.05, 0.26, 0.04, (0, 0, z0 + 0.02), M_TRAEGER, 0.01)
mitte = box("LbMitte", 0.36, 0.20, 0.07, (0, 0, z0 + 0.075), M_WEISS, 0.015)
pv = text("LbText", "POLIZEI", 0.05, (0, -0.101, z0 + 0.075), (math.radians(90), 0, 0), M_SCHW)
lb = join([tr, mitte, pv], "Lightbar")
l = box("LightL", 0.30, 0.22, 0.085, (-0.36, 0, z0 + 0.082), M_BL, 0.03); l.parent = lb
r = box("LightR", 0.30, 0.22, 0.085, (0.36, 0, z0 + 0.082), M_BR, 0.03); r.parent = lb

# ---- Export (glTF: Y oben, wie die Limousine)
out = os.path.join(S, "exports", "premium-aufsaetze.glb")
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True,
                          export_apply=True, export_materials='EXPORT', export_animations=False)
tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
# Vorschau
bpy.ops.object.camera_add(location=(1.6, -1.9, z0 + 0.9)); cam = bpy.context.active_object
cam.rotation_euler = (Vector((0, 0, z0 + 0.05)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.camera = cam
bpy.ops.object.light_add(type='SUN', location=(2, -2, 5)); bpy.context.active_object.data.energy = 3
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.35, 0.37, 0.4, 1)
taxi.location.x = -0.9
sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = 1000; sc.render.resolution_y = 600
sc.render.filepath = os.path.join(S, "renders", "aufsaetze.jpg"); sc.render.image_settings.file_format = 'JPEG'
bpy.ops.render.render(write_still=True)
json.dump({"dach": DACH, "faces": tris, "bytes": os.path.getsize(out)}, open(os.path.join(S, "reports", "aufsaetze.json"), "w"))
print("RESULT", DACH, tris, os.path.getsize(out))
