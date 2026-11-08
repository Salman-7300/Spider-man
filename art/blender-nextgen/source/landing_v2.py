# Hero Landing Pose v2 - auf dem v2-Skelett (Mixamo, ohne _rootJoint), Faust per IK auf dem Boden.
# Laeuft nach build_hero_v2.py + build_hero_v2_suit.py in derselben Sitzung (Szene "Hero2").
# Nur Knochen-Rotationen werden gebacken; keine Positionsspur (das Spiel verwirft sie ohnehin).
import bpy, math, os, json
from mathutils import Vector, Quaternion, Matrix
S = r"C:\Users\Salma\Projects\City-Swing-Blender\art\blender-nextgen"
R = r"C:\Users\Salma\Projects\City-Swing-Blender"
exec(open(S + r"\source\gltf_pose.py").read())
exec(open(S + r"\source\export_tools.py").read())
win = bpy.context.window
sc = bpy.data.scenes["Hero2"]; win.scene = sc; VL = sc.view_layers[0]
rig = bpy.data.objects["WebHero2_Rig"]; body = bpy.data.objects["WebHero2_Body"]
REST = node_rest(os.path.join(R, "assets", "thug.glb")); AX = axis_corrections(rig, REST)
A = lambda n: os.path.join(R, "assets", "hero@" + n + ".glb")
P = lambda n: rig.pose.bones["mixamorig:" + n]
BODY = [pb.name for pb in rig.pose.bones if not any(k in pb.name for k in ("Thumb", "Index", "Middle", "Ring", "Pinky", "_End", "Eye"))]

def upd(): bpy.context.view_layer.update()
VG = {g.index: g.name for g in body.vertex_groups}
LOW_TEIL = {}
GUARD = []
RH_V = None
def faust_netz():
    global RH_V
    if RH_V is None:
        gi = {g.index for g in body.vertex_groups if g.name.replace("mixamorig:", "").startswith("RightHand")}
        RH_V = [v.index for v in body.data.vertices if v.groups and max(v.groups, key=lambda g: g.weight).group in gi]
    upd(); dg = bpy.context.evaluated_depsgraph_get(); e = body.evaluated_get(dg); m = e.to_mesh()
    z = min((e.matrix_world @ m.vertices[i].co).z for i in RH_V); e.to_mesh_clear(); return z
def lowest():
    upd(); dg = bpy.context.evaluated_depsgraph_get(); e = body.evaluated_get(dg); m = e.to_mesh()
    z, i = min(((e.matrix_world @ v.co).z, v.index) for v in m.vertices); e.to_mesh_clear()
    gs = body.data.vertices[i].groups
    LOW_TEIL['teil'] = VG[max(gs, key=lambda g: g.weight).group].replace("mixamorig:", "") if len(gs) else "?"
    return z
def ground():
    # wie das Spiel: tiefster Zehenballen-Knochen auf Bodenhoehe (nicht das tiefste Netzteil)
    rig.location.z = 0; upd()
    z0 = min((rig.matrix_world @ P(n).head).z for n in ("LeftToeBase", "RightToeBase"))
    rig.location.z = -(z0 - 0.004); upd()
def wpos(n, tail=False):
    pb = P(n); return rig.matrix_world @ (pb.tail if tail else pb.head)
def apply(L):
    apply_locals(rig, REST, AX, L); upd()
def rot_about_head(pb, q):
    h = pb.matrix.translation.copy()
    pb.matrix = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ pb.matrix; upd()

L_fall, _ = clip_locals(A("fall"), frac=0.5)
L_idle, _ = clip_locals(A("idle"), t=0.0)
# tiefste Hocke im echten Lande-Clip: Huefte am naechsten ueber den Zehen
best = None
# v2: Basis ist der tiefste Moment des Knie-Clips (ein Knie fast am Boden = klassische Heldenlandung);
# aus der flachen Lande-Hocke (Huefte 0,57 m) reicht der Arm nicht bis zum Boden.
for i in range(0, 51):
    Li, _ = clip_locals(A("knie"), frac=i / 50); apply(Li)
    h = wpos("Hips").z - min(wpos("LeftToeBase").z, wpos("RightToeBase").z)
    if best is None or h < best[0]: best = (h, i / 50, Li)
LAND_FRAC, L_land = best[1], best[2]

# IK fuer den rechten Arm (Faust zum Boden), Pol hinter dem Ellbogen
tgt = bpy.data.objects.get("H2_IK_Ziel") or bpy.data.objects.new("H2_IK_Ziel", None)
pole = bpy.data.objects.get("H2_IK_Pol") or bpy.data.objects.new("H2_IK_Pol", None)
for o in (tgt, pole):
    if o.name not in sc.collection.objects: sc.collection.objects.link(o)
fa = P("RightForeArm")
for c in list(fa.constraints): fa.constraints.remove(c)
ik = fa.constraints.new('IK'); ik.target = tgt; ik.pole_target = pole; ik.chain_count = 2; ik.pole_angle = math.radians(-90)
ik.use_tail = True
hand = P("RightHand")
def impact_pose(w_ik, lean, look):
    """Lande-Hocke, Oberkoerper vorgebeugt, rechte Faust am Boden (IK), linker Arm zur Balance."""
    apply(L_land)
    for n, k in (("Spine", 0.30), ("Spine1", 0.35), ("Spine2", 0.35)):
        rot_about_head(P(n), Quaternion(rig.matrix_world.to_3x3() @ Vector((1, 0, 0)), math.radians(8 * lean * k / 0.35)))   # + = nach vorn; Three.js-Abnahme: 24 Grad rollte den Oberkoerper zur Kugel zusammen (gemessen: - hob die Schulter von 0,52 auf 0,76 m)
    ground()
    # Ziel: vor dem rechten Fuss, etwas zur Mitte, Faustknoechel auf 3 cm
    rf, lf = wpos("RightToeBase"), wpos("LeftToeBase")
    fwd = ((rf + lf) / 2 - (wpos("RightFoot") + wpos("LeftFoot")) / 2); fwd.z = 0; fwd.normalize()
    side = Vector((-fwd.y, fwd.x, 0))
    # Ziel unter der Schulter, leicht nach vorn: in Armreichweite (Arm 0,56 m, gemessen)
    sh = wpos("RightArm")
    t = Vector((sh.x, sh.y, 0)) + fwd * 0.12; t.z = 0.075 + 0.10 * (1 - w_ik)   # gemessen: Netz der Faust reicht ~6 cm unter den Knoechel-Knochen
    tgt.location = t
    pole.location = wpos("RightForeArm") + Vector((0, 0, 0.4)) - fwd * 0.3
    ik.influence = w_ik; upd()
    # sichtbare Lage einfrieren, Bedingung wieder aus
    mats = {n: rig.pose.bones[n].matrix.copy() for n in BODY}
    ik.influence = 0.0; upd()
    for n in BODY:
        rig.pose.bones[n].matrix = mats[n]; upd()
    # linker Arm zur Balance nach hinten-aussen, Blick nach vorn
    la = P("LeftArm"); cur = (la.tail - la.head).normalized()
    want = (-fwd * 0.45 + Vector((0, 0, 0.22)) - side * 0.85).normalized()   # nach hinten-aussen, leicht angehoben
    m3 = rig.matrix_world.to_3x3().normalized()
    q = (m3.inverted() @ cur).rotation_difference(m3.inverted() @ want) if False else cur.rotation_difference(m3.inverted() @ want)
    rot_about_head(la, Quaternion().slerp(q, 0.8 * w_ik))
    # Waechter: die linke Hand darf nicht in den Boden (gemessen: -14 cm in der ersten Fassung)
    LF = [n for n in ("LeftHand", "LeftHandThumb3", "LeftHandIndex3", "LeftHandMiddle3", "LeftHandRing3", "LeftHandPinky3")
          if ("mixamorig:" + n) in rig.pose.bones]
    for _ in range(20):
        hz = min(wpos(n, True).z for n in LF); GUARD.append(round(hz, 3))
        if hz > 0.05: break
        d = (la.tail - la.head).normalized(); ax = d.cross(m3.inverted() @ Vector((0, 0, 1)))
        if ax.length < 1e-6: break
        rot_about_head(la, Quaternion(m3 @ ax.normalized(), math.radians(6)))   # gemessen: -6 Grad senkte die Hand
    rot_about_head(P("Head"), Quaternion(m3 @ Vector((1, 0, 0)), math.radians(-38 * look)))   # Kopf HOCH (gleiche Achse wie die Vorbeuge: + = nach unten)
    ground()
def fist_height():
    return min(wpos("RightHandMiddle1").z, wpos("RightHandIndex1").z, wpos("RightHand", True).z) - 0.0

rig.animation_data_create()
act = bpy.data.actions.new("landing_pose_v2"); rig.animation_data.action = act
for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
KEYS, MESS = [], {}
def key(fr, fn, tag):
    fn()
    MESS[tag] = {"frame": fr, "faustHoehe": round(fist_height(), 3), "hueftHoehe": round(wpos("Hips").z, 3), "netzTiefstes": round(lowest(), 3), "tiefsterTeil": LOW_TEIL.get('teil'), "faustNetz": round(faust_netz(), 3)}
    for n in BODY: rig.pose.bones[n].keyframe_insert("rotation_quaternion", frame=fr)
    KEYS.append(fr)
key(0, lambda: (apply(L_fall), ground()), "fall")
key(7, lambda: impact_pose(1.0, 1.0, 1.0), "aufprall")
key(14, lambda: impact_pose(1.0, 1.0, 1.0), "halten")
key(26, lambda: impact_pose(0.85, 0.8, 0.6), "loesen")
key(44, lambda: impact_pose(0.6, 0.3, 0.0), "aufrichten")   # gemessen: 0,3 liess die Faust 4 cm in den Boden
key(62, lambda: (apply(L_idle), ground()), "idle")
fa.constraints.remove(ik)
rig.location = (0, 0, 0)
sc.frame_start, sc.frame_end = 0, 62; sc.render.fps = 30
out = S + r"\animations\webhero-landing-pose-v2.glb"
deselect_all()
with bpy.context.temp_override(window=win, scene=sc, view_layer=VL):
    rig.select_set(True, view_layer=VL); VL.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, use_active_scene=True,
        export_animations=True, export_animation_mode='ACTIVE_ACTIONS', export_force_sampling=True, export_frame_range=True,
        export_def_bones=False, export_leaf_bone=False, export_skins=False, export_materials='NONE', export_yup=True)
deselect_all()
rig.animation_data.action = None
for pb in rig.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0)
for o in (tgt, pole): bpy.data.objects.remove(o, do_unlink=True)
upd()
rep = {"basis": "hero@knie", "basisFrac": LAND_FRAC, "keys": KEYS, "messung": MESS, "bytes": os.path.getsize(out), "guard": GUARD[:25]}
json.dump(rep, open(S + r"\reports\landing-v2-blender.json", "w"), indent=1)
result = rep
