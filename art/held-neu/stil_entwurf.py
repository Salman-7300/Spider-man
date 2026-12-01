# CITY SWING - Stil-Entwuerfe "Comic" fuer den Helden: Cel-Shading + kraeftiger Umriss.
# Aufruf: blender -b out/held-final.blend --python stil_entwurf.py
# Ergebnis: out/stil_<variante>_<ansicht>.png
import bpy, os, math
from mathutils import Vector, Matrix

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
sc.view_settings.view_transform = 'Standard'
sc.render.resolution_x, sc.render.resolution_y = 800, 1100
sc.render.film_transparent = False
w = sc.world or bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes.get("Background"); bg.inputs[0].default_value = (0.62, 0.72, 0.86, 1); bg.inputs[1].default_value = 1.0

rig = bpy.data.objects["Human.rig"]; body = bpy.data.objects["Human"]
for n in ("Augen_Wild", "Ranken"): bpy.data.objects[n].hide_render = True
if "Plane" in bpy.data.objects:
    pm = bpy.data.objects["Plane"].data.materials[0]; pb = pm.node_tree.nodes.get("Principled BSDF")
    pb.inputs["Base Color"].default_value = (0.5, 0.52, 0.56, 1)

# ---------------- Pose: heroischer Stand ----------------
def richte(name, d):
    pb = rig.pose.bones["mixamorig:" + name]
    bpy.context.view_layer.update()
    W = rig.matrix_world @ pb.matrix
    y = (W.to_3x3() @ Vector((0, 1, 0))).normalized()
    R = y.rotation_difference(Vector(d).normalized()).to_matrix().to_4x4()
    T = Matrix.Translation(W.to_translation())
    neu = T @ R @ Matrix.Translation(-W.to_translation()) @ W
    pb.matrix = rig.matrix_world.inverted() @ neu
    bpy.context.view_layer.update()
for s, g in (("Left", 1), ("Right", -1)):
    richte(s + "Arm", (0.42 * g, 0.08, -0.9))
    richte(s + "ForeArm", (0.22 * g, -0.25, -0.94))
    richte(s + "UpLeg", (0.16 * g, 0.0, -0.99))
    richte(s + "Leg", (0.12 * g, 0.05, -0.99))
# Faeuste andeutungsweise
for s in ("Left", "Right"):
    for f in ("Index", "Middle", "Ring", "Pinky"):
        for gl in (1, 2, 3):
            n = f"mixamorig:{s}Hand{f}{gl}"
            if n in rig.pose.bones:
                pb = rig.pose.bones[n]; pb.rotation_mode = 'XYZ'; pb.rotation_euler = (math.radians(70), 0, 0)
bpy.context.view_layer.update()

# ---------------- Toon-Material ----------------
anzug = bpy.data.materials["Held_schatten"]
nt = anzug.node_tree; N = nt.nodes; L = nt.links
tex = [n for n in N if n.bl_idname == 'ShaderNodeTexImage' and n.image and 'base' in n.image.name.lower()]
tex = tex[0] if tex else [n for n in N if n.bl_idname == 'ShaderNodeTexImage'][0]
out = [n for n in N if n.bl_idname == 'ShaderNodeOutputMaterial'][0]

def toon_aufbauen(palette):
    for n in list(N):
        if n.name.startswith("TOON_"): N.remove(n)
    def neu(t, name, x, y):
        n = N.new(t); n.name = "TOON_" + name; n.location = (x, y); return n
    farbe = tex.outputs["Color"]
    if palette == "kontrast":
        sep = neu("ShaderNodeRGBToBW", "lum", -300, 300); L.new(farbe, sep.inputs[0])
        rp = neu("ShaderNodeValToRGB", "pal", -100, 300); rp.color_ramp.interpolation = 'CONSTANT'
        e = rp.color_ramp.elements; e[0].position = 0.0; e[0].color = (0.02, 0.02, 0.025, 1)
        e[1].position = 0.05; e[1].color = (0.86, 0.87, 0.9, 1)
        e3 = e.new(0.5); e3.color = (1.0, 0.45, 0.05, 1)
        L.new(sep.outputs[0], rp.inputs[0]); farbe = rp.outputs["Color"]
    dif = neu("ShaderNodeBsdfDiffuse", "dif", -300, 0)
    s2r = neu("ShaderNodeShaderToRGB", "s2r", -100, 0); L.new(dif.outputs[0], s2r.inputs[0])
    st = neu("ShaderNodeValToRGB", "stufen", 100, 0); st.color_ramp.interpolation = 'CONSTANT'
    e = st.color_ramp.elements; e[0].position = 0.0; e[0].color = (0.42, 0.42, 0.5, 1)
    e[1].position = 0.18; e[1].color = (0.78, 0.78, 0.84, 1)
    e3 = e.new(0.55); e3.color = (1.05, 1.05, 1.05, 1)
    L.new(s2r.outputs["Color"], st.inputs[0])
    mul = neu("ShaderNodeMix", "mul", 320, 100); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1.0
    L.new(farbe, mul.inputs[6]); L.new(st.outputs["Color"], mul.inputs[7])
    # Randlicht (Comic-Glanzkante)
    lw = neu("ShaderNodeLayerWeight", "lw", 100, -250); lw.inputs[0].default_value = 0.25
    rr = neu("ShaderNodeValToRGB", "rand", 300, -250); rr.color_ramp.interpolation = 'CONSTANT'
    rr.color_ramp.elements[0].color = (0, 0, 0, 1); rr.color_ramp.elements[1].position = 0.62; rr.color_ramp.elements[1].color = (0.28, 0.3, 0.36, 1)
    L.new(lw.outputs["Facing"], rr.inputs[0])
    add = neu("ShaderNodeMix", "add", 520, 0); add.data_type = 'RGBA'; add.blend_type = 'ADD'; add.inputs[0].default_value = 1.0
    L.new(mul.outputs[2], add.inputs[6]); L.new(rr.outputs["Color"], add.inputs[7])
    em = neu("ShaderNodeEmission", "em", 720, 0); L.new(add.outputs[2], em.inputs[0])
    L.new(em.outputs[0], out.inputs["Surface"])

# ---------------- Umriss (umgedrehte Huelle) ----------------
um = bpy.data.materials.get("Umriss") or bpy.data.materials.new("Umriss")
um.use_nodes = True; un = um.node_tree.nodes; un.clear()
e_ = un.new("ShaderNodeEmission"); e_.inputs[0].default_value = (0.01, 0.01, 0.015, 1)
o_ = un.new("ShaderNodeOutputMaterial"); um.node_tree.links.new(e_.outputs[0], o_.inputs[0])
um.use_backface_culling = True
for ob in (body, bpy.data.objects["Augen_Normal"]):
    if um.name not in [m.name for m in ob.data.materials]: ob.data.materials.append(um)
    idx = [m.name for m in ob.data.materials].index(um.name)
    sm = ob.modifiers.get("Umriss") or ob.modifiers.new("Umriss", 'SOLIDIFY')
    sm.thickness = 0.011 if ob is body else 0.004; sm.offset = 1.0; sm.use_flip_normals = True
    sm.material_offset = idx; sm.use_rim = False
# Linsen leuchtend weiss, Rahmen schwarz (Comic)
for mn, col, st in (("Linse_Normal", (1, 1, 1, 1), 1.6), ("Rahmen_Normal", (0.01, 0.01, 0.012, 1), 0.0)):
    m = bpy.data.materials[mn]; p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = col; p.inputs["Emission Color"].default_value = col; p.inputs["Emission Strength"].default_value = st

cam = bpy.data.objects["Camera"]; sc.camera = cam
def bild(name, loc, ziel=(0, 0, 0.95), lens=55):
    cam.location = loc; cam.data.lens = lens
    d = Vector(ziel) - Vector(loc); cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(OUT, name + ".png"); bpy.ops.render.render(write_still=True)
    print("BILD", sc.render.filepath)
for pal in ("nacht", "kontrast"):
    toon_aufbauen(pal)
    bild(f"stil_{pal}_vorn", (1.6, -3.4, 1.15))
    bild(f"stil_{pal}_hinten", (-1.4, 3.5, 1.3))
