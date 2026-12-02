# CITY SWING - neuer Held: drei Konzepte auf MPFB-Koerper (MakeHuman, CC0) mit Mixamo-Skelett.
# Aufruf: blender -b --python build_konzept.py -- akrobat|schatten|tech [export]
import bpy, bmesh, math, os, sys, json
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService

ARGS = ["schatten"]
KONZEPT = "schatten"   # Koerper und Anzug von Entwurf B
EXPORT = "export" in ARGS
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
os.makedirs(OUT, exist_ok=True)
RES, FINAL = 2048, 1024

# ------------------------------------------------------------------ Koerper je Konzept
KOERPER = {
    "akrobat":  dict(macro=dict(gender=1.0, age=0.45, muscle=0.72, weight=0.35, proportions=0.95, height=0.55),
                     targets={"torso/torso-muscle-dorsi-incr": 0.4, "torso/measure-waist-circ-decr": 0.5}),
    # 2. Fassung (Salma: Schulter "nicht menschlich"): weniger Nacken-/Rueckenwulst, laengerer Hals,
    # runde Schulterkappen, V-Form statt breitem Latissimus.
    "schatten": dict(macro=dict(gender=1.0, age=0.4, muscle=0.8, weight=0.35, proportions=1.0, height=0.68),
                     # 4. Fassung: Comic-Athlet - lange Beine, schmale Huefte und Taille, breite Brust, kraeftiger Hals,
                     # Kopf eher klein (Heldenproportion ~8 Kopflaengen)
                     targets={"torso/torso-muscle-pectoral-incr": 0.5, "torso/torso-muscle-dorsi-incr": 0.25,
                              "torso/measure-shoulder-dist-incr": 0.45, "torso/measure-waist-circ-decr": 0.6,
                              "torso/torso-vshape-incr": 0.6, "neck/measure-neck-circ-incr": 0.25,
                              "neck/measure-neck-height-incr": 0.2, "torso/measure-hips-circ-decr": 0.35,
                              "arms/l-upperarm-shoulder-muscle-incr": 0.5, "arms/r-upperarm-shoulder-muscle-incr": 0.5,
                              "arms/measure-upperarm-length-decr": 0.2, "arms/measure-lowerarm-length-decr": 0.1,
                              "legs/upperlegs-height-incr": 0.35, "legs/lowerlegs-height-incr": 0.2,
                              "legs/measure-thigh-circ-incr": 0.3, "legs/measure-calf-circ-incr": 0.25,
                              "head/head-scale-horiz-decr": 0.05, "head/head-scale-vert-decr": 0.03,
                              "feet/l-foot-scale-incr": 0.15, "feet/r-foot-scale-incr": 0.15}),
    "tech":     dict(macro=dict(gender=1.0, age=0.5, muscle=0.85, weight=0.45, proportions=0.92, height=0.58),
                     targets={"torso/torso-muscle-dorsi-incr": 0.5, "torso/measure-shoulder-dist-incr": 0.3}),
}[KONZEPT]

bpy.ops.wm.read_factory_settings(use_empty=True)
macro = TargetService.get_default_macro_info_dict()
macro.update(KOERPER["macro"]); macro["race"] = {"asian": 0.3, "caucasian": 0.4, "african": 0.3}
body = HumanService.create_human(scale=0.1, macro_detail_dict=macro)
TDIR = os.path.join(os.path.dirname(TargetService.__module__.replace('.', '/')), "")
for name, val in KOERPER["targets"].items():
    try:
        TargetService.set_target_value(body, name.split('/')[-1], val)
    except Exception as e:
        try:
            from bl_ext.blender_org.mpfb.services.locationservice import LocationService
            path = os.path.join(LocationService.get_mpfb_data("targets"), name + ".target.gz")
            TargetService.load_target(body, path, weight=val, name=name.split('/')[-1])
        except Exception as e2:
            print("TARGET fehlt", name, e2)
TargetService.bake_targets(body)
# ---- Gewichte: die Mixamo-Gewichte von MPFB sind fehlerhaft (Fuss/Hand max. 0,2). Deshalb die sauberen
# Gewichte des MPFB-Standardskeletts nehmen und auf die Mixamo-Knochen zusammenfassen.
def mix_name(n):
    s_ = n.split('.')[-1] if '.' in n else ''
    seite = 'Left' if s_ == 'L' else 'Right' if s_ == 'R' else ''
    b_ = n.split('.')[0]
    if b_ in ('root', 'pelvis', 'spine05'): return 'Hips'
    if b_ == 'spine04': return 'Spine'
    if b_ == 'spine03': return 'Spine1'
    if b_ in ('spine02', 'spine01', 'breast'): return 'Spine2'
    if b_.startswith('neck'): return 'Neck'
    if b_ == 'clavicle': return seite + 'Shoulder'
    if b_.startswith('shoulder01'): return seite + 'ShoulderArm'
    if b_.startswith('upperarm'): return seite + 'Arm'
    if b_.startswith('lowerarm'): return seite + 'ForeArm'
    if b_.startswith(('wrist', 'metacarpal')): return seite + 'Hand'
    if b_.startswith('finger'):
        f, g = b_[6:].split('-')
        return seite + 'Hand' + {'1': 'Thumb', '2': 'Index', '3': 'Middle', '4': 'Ring', '5': 'Pinky'}[f] + g
    if b_.startswith('upperleg'): return seite + 'UpLeg'
    if b_.startswith('lowerleg'): return seite + 'Leg'
    if b_ == 'foot': return seite + 'Foot'
    if b_.startswith('toe'): return seite + 'ToeBase'
    return 'Head'      # Kopf, Kiefer, Augen, Gesichtsmuskeln, Zunge
HumanService.add_builtin_rig(body, "default", import_weights=True)
alt_rig = body.parent
gw = {}
gnamen = {g.index: g.name for g in body.vertex_groups}
for v in body.data.vertices:
    d_ = {}
    for g in v.groups:
        n = gnamen[g.group]
        if g.weight <= 0 or n.startswith(('helper', 'joint', 'body', 'Left', 'Right', 'Mid', 'Helper', 'Joint')): continue
        if alt_rig and n not in alt_rig.data.bones: continue
        mn = mix_name(n)
        if mn.endswith('ShoulderArm'):
            # Schulterblatt/Deltamuskel: halb Schlüsselbein, halb Oberarm - sonst zieht der gesenkte Arm
            # den ganzen Nackenmuskel mit nach unten (Schulter sah "nicht menschlich" aus)
            sd = mn[:-len('ShoulderArm')]
            for z_, f_ in (('Shoulder', 0.55), ('Arm', 0.45)):
                k_ = 'mixamorig:' + sd + z_; d_[k_] = d_.get(k_, 0) + g.weight * f_
            continue
        mn = 'mixamorig:' + mn; d_[mn] = d_.get(mn, 0) + g.weight
    if d_: gw[v.index] = d_
mw_body = body.matrix_world.copy()
body.parent = None; body.matrix_world = mw_body
for m in list(body.modifiers):
    if m.type == 'ARMATURE': body.modifiers.remove(m)
for n in set(gnamen.values()):
    if alt_rig and n in alt_rig.data.bones: body.vertex_groups.remove(body.vertex_groups[n])
bpy.data.objects.remove(alt_rig, do_unlink=True)
HumanService.add_builtin_rig(body, "mixamo", import_weights=False)
rig = body.parent
for g in [g for g in body.vertex_groups if g.name.startswith("mixamorig")]: body.vertex_groups.remove(g)
for b_ in rig.data.bones: body.vertex_groups.new(name=b_.name)
for vi, d_ in gw.items():
    summe = sum(d_.values())
    for n, w_ in d_.items():
        if n in body.vertex_groups: body.vertex_groups[n].add([vi], w_ / summe, 'REPLACE')
if not any(m.type == 'ARMATURE' for m in body.modifiers):
    am = body.modifiers.new("Armature", 'ARMATURE'); am.object = rig
print("GEWICHTE uebertragen:", len(gw), "Punkte")
def gruppen_mitte(name):
    g = body.vertex_groups.get(name)
    if not g: return None
    pts = [body.matrix_world @ v.co for v in body.data.vertices if any(gg.group == g.index and gg.weight > 0.5 for gg in v.groups)]
    return sum(pts, Vector()) / len(pts) if pts else None
AUGE_L, AUGE_R = gruppen_mitte("helper-l-eye"), gruppen_mitte("helper-r-eye")
print("AUGEN", AUGE_L, AUGE_R)
# Hilfsgeometrie (Augen, Zaehne, Kleidungshelfer) entfernen - nur der Koerper bleibt
bpy.context.view_layer.objects.active = body
for m in list(body.modifiers):
    if m.type != 'ARMATURE': body.modifiers.remove(m)
gi = body.vertex_groups["body"].index
bm = bmesh.new(); bm.from_mesh(body.data)
dl = bm.verts.layers.deform.active
weg = [v for v in bm.verts if not (dl and gi in v[dl] and v[dl][gi] > 0.5)]
bmesh.ops.delete(bm, geom=weg, context='VERTS')
bm.to_mesh(body.data); bm.free()
for g in [g for g in body.vertex_groups if not g.name.startswith("mixamorig")]:
    body.vertex_groups.remove(g)
me = body.data
# Formvarianten fest ins Netz uebernehmen, sonst wirkt jede Aenderung am Grundnetz nicht
if me.shape_keys:
    bpy.context.view_layer.objects.active = body; body.select_set(True)
    bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
print("SHAPEKEYS nach Uebernahme:", bool(me.shape_keys))
def gewicht(v, name):
    g = body.vertex_groups.get(name)
    if not g: return 0
    for gg in v.groups:
        if gg.group == g.index: return gg.weight
    return 0
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
dl = bm.verts.layers.deform.active
HI = body.vertex_groups["mixamorig:Head"].index
NI = body.vertex_groups["mixamorig:Neck"].index
FUSS = [body.vertex_groups[n].index for n in ("mixamorig:LeftToeBase", "mixamorig:RightToeBase", "mixamorig:LeftFoot", "mixamorig:RightFoot") if n in body.vertex_groups]
kopfv = [v for v in bm.verts if v[dl].get(HI, 0) > 0.55]
# Innenflaechen (Mundhoehle, Augenhoehlen) entfernen und Loecher schliessen: Normale zeigt zur Kopfmitte
bm.normal_update()
kz0 = sum((v.co for v in kopfv), Vector()) / len(kopfv)
innen = [v for v in kopfv if v.normal.dot((v.co - kz0).normalized()) < -0.2 and (v.co - kz0).length < 0.11]
bmesh.ops.delete(bm, geom=innen, context='VERTS')
rand_ = [e for e in bm.edges if e.is_boundary]
bmesh.ops.holes_fill(bm, edges=rand_, sides=0)
bm.verts.ensure_lookup_table()
kopfv = [v for v in bm.verts if v.is_valid and v[dl].get(HI, 0) > 0.55]
print("INNEN entfernt", len(innen), "Raender", len(rand_))
# Maske: Gesicht, Ohren, Lippen glatt (Volumen bleibt erhalten), dann die Ohren eng an den Kopf
vorher_k = [v.co.copy() for v in kopfv]
kz_ = sum((v.co for v in kopfv), Vector()) / len(kopfv)
r_alt = {v: (v.co - kz_).length for v in kopfv}
for _ in range(70):
    bmesh.ops.smooth_vert(bm, verts=kopfv, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
# Volumen zurueck: jeden Punkt so weit nach aussen, dass der mittlere Abstand zur Kopfmitte wieder stimmt
r_neu = sum((v.co - kz_).length for v in kopfv) / len(kopfv); r_vor = sum(r_alt.values()) / len(r_alt)
for v in kopfv:
    w_ = min(1.0, max(0.0, (v[dl].get(HI, 0) - 0.55) / 0.3))     # zum Hals hin weich auslaufen
    v.co = kz_ + (v.co - kz_) * (1 + (r_vor / r_neu - 1) * w_)
print("KOPF verschoben max", max((v.co - a).length for v, a in zip(kopfv, vorher_k)))
print("KOPFV", len(kopfv), "FUSS", FUSS, "MW", [round(x,3) for x in body.matrix_world.to_translation()], body.matrix_world.to_euler(), "minz", min((body.matrix_world @ v.co).z for v in bm.verts), "fussv", sum(1 for v in bm.verts if sum(v[dl].get(i, 0) for i in FUSS) > 0.5))
MW = body.matrix_world.copy()
zehen = [v for v in bm.verts if sum(v[dl].get(i, 0) for i in FUSS) > 0.5 and (MW @ v.co).z < 0.11]
from mathutils.kdtree import KDTree
def umkreis_glatt(verts, radius, runden, boden=None):
    for _ in range(runden):
        kd = KDTree(len(verts))
        for i, v in enumerate(verts): kd.insert(v.co, i)
        kd.balance()
        neu = []
        for v in verts:
            pts = kd.find_range(v.co, radius)
            sw = 0; acc = Vector()
            for co, i, d in pts:
                w = 1 - d / radius; acc += co * w; sw += w
            neu.append(acc / sw if sw else v.co.copy())
        for v, n in zip(verts, neu):
            v.co = n
            if boden is not None: v.co.z = max(v.co.z, boden)
orig_ = {v: v.co.copy() for v in zehen}
umkreis_glatt(zehen, 0.03, 5, boden=0.0)
for _ in range(8):
    bmesh.ops.smooth_vert(bm, verts=zehen, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
# Breite und Hoehe des Fusses je Laengsabschnitt wiederherstellen (Stiefel statt Ballettschuh)
for seite_ in (1, -1):
    vs = [v for v in zehen if v.co.x * seite_ > 0]
    if not vs: continue
    ys = [orig_[v].y for v in vs]; y0, y1 = min(ys), max(ys)
    for k in range(8):
        a_ = y0 + (y1 - y0) * k / 8; b_ = y0 + (y1 - y0) * (k + 1) / 8
        sl = [v for v in vs if a_ <= orig_[v].y <= b_]
        if len(sl) < 4: continue
        cx_o = sum(orig_[v].x for v in sl) / len(sl); cx_n = sum(v.co.x for v in sl) / len(sl)
        bo = sum(abs(orig_[v].x - cx_o) for v in sl) / len(sl); bn = sum(abs(v.co.x - cx_n) for v in sl) / len(sl)
        zo = sum(orig_[v].z for v in sl) / len(sl); zn = sum(v.co.z for v in sl) / len(sl)
        ho = sum(abs(orig_[v].z - zo) for v in sl) / len(sl); hn = sum(abs(v.co.z - zn) for v in sl) / len(sl)
        fb = min(1.6, bo / bn) if bn > 1e-5 else 1; fh = min(1.6, ho / hn) if hn > 1e-5 else 1
        for v in sl:
            v.co.x = cx_o + (v.co.x - cx_n) * fb
            v.co.z = max(0.0, zo + (v.co.z - zn) * fh)
# Mundbereich: letzte Falten weg
mund = [v for v in kopfv if v.is_valid and v.co.y < kz0.y - 0.06 and v.co.z < kz0.z]
umkreis_glatt(mund, 0.02, 3)
print("ZEHEN", len(zehen))
# ---- Stiefel neu formen (Comic): flache Sohle, breiter Ballen, runde Spitze, sauberer Knoechel ----
# Die geglaetteten Zehen ergaben schmale, spitze Pantoffeln mit einem Zacken am Knoechel - in jeder
# Haltung wirkten die Fuesse dadurch schief. Hier wird jeder Fusspunkt auf eine analytische Stiefelform gelegt.
def stiefel():
    def kn(n):
        b = rig.data.bones.get("mixamorig:" + n); return (rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local) if b else (None, None)
    for seite_, pre in ((1, "Left"), (-1, "Right")):
        knoechel, _ = kn(pre + "Foot"); zb, zende = kn(pre + "ToeBase")
        if knoechel is None or zb is None: continue
        spitze = zende if (zende - zb).length > 0.02 else zb + (zb - knoechel).normalized() * 0.07
        f = Vector((spitze.x - knoechel.x, spitze.y - knoechel.y, 0)).normalized()
        quer = Vector((f.y, -f.x, 0))
        ferse = Vector((knoechel.x, knoechel.y, 0)) - f * 0.075
        L = (Vector((spitze.x, spitze.y, 0)) - ferse).dot(f) + 0.015
        hk = knoechel.z + 0.03
        def im_fuss(v):
            if not v.is_valid or v.co.x * seite_ <= 0 or v.co.z > hk + 0.05: return False
            d_ = Vector((v.co.x, v.co.y, 0)) - ferse
            return -0.12 < d_.dot(f) < L + 0.06 and abs(d_.dot(quer)) < 0.11
        vs = [v for v in bm.verts if im_fuss(v)]
        for v in vs:
            p = v.co; d = Vector((p.x, p.y, 0)) - ferse
            sl = max(-0.1, min(1.05, d.dot(f) / L)); x = d.dot(quer)
            s_ = min(1.0, max(0.0, sl))
            breite = 0.040 + 0.014 * math.sin(math.pi * min(1.0, s_ * 1.25)) - 0.006 * max(0.0, s_ - 0.8) / 0.2
            oben = hk - (hk - 0.050) * (0.5 - 0.5 * math.cos(math.pi * min(1.0, max(0.0, (s_ - 0.15) / 0.6))))
            spitz = math.sqrt(max(0.05, 1 - max(0.0, s_ - 0.82) / 0.23)) if s_ > 0.82 else 1.0
            ferseR = math.sqrt(max(0.3, 1 - max(0.0, -sl) / 0.1)) if sl < 0 else 1.0
            w_ = breite * spitz * ferseR; hh = oben / 2 * (0.6 + 0.4 * spitz); zc = hh
            if p.z > oben + 0.005 and s_ < 0.25: continue          # Schaft ueber dem Knoechel bleibt
            a_ = math.atan2((p.z - zc) / max(hh, 1e-4), x / max(w_, 1e-4))
            ziel = ferse + f * (sl * L) + quer * (math.cos(a_) * w_)
            ziel.z = max(0.004, zc + math.sin(a_) * hh)
            mischen = 1.0 if p.z < oben - 0.01 else max(0.0, 1 - (p.z - (oben - 0.01)) / 0.04)
            v.co = v.co.lerp(ziel, mischen)
        # doppelte Kante an der Spitze glaetten, Sohle bleibt flach
        for _ in range(4):
            bmesh.ops.smooth_vert(bm, verts=vs, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            for v in vs: v.co.z = max(0.004, v.co.z)
        print("STIEFEL", pre, len(vs), "Laenge", round(L, 3))
stiefel()
pass  # Sohle bleibt, wo sie ist
bm.to_mesh(me); bm.free()
# glatt + leicht unterteilt fuer die Renderings; fuers Spiel bleibt die Basis (~13k Dreiecke)
for p in me.polygons: p.use_smooth = True

# ------------------------------------------------------------------ Gelenkhoehen (fuer relative Masse)
def kopf(n): return rig.matrix_world @ rig.data.bones["mixamorig:" + n].head_local
J = {n: kopf(n) for n in ["Hips", "Spine", "Spine2", "Neck", "Head", "HeadTop_End", "LeftArm", "LeftForeArm", "LeftHand",
                          "LeftUpLeg", "LeftLeg", "LeftFoot", "LeftShoulder"] if ("mixamorig:" + n) in rig.data.bones}
H_HUEFTE, H_NACKEN, H_KOPF = J["Hips"].z, J["Neck"].z, J["Head"].z
H_SCHULTER, H_KNIE, H_KNOECHEL = J["LeftArm"].z, J["LeftLeg"].z, J["LeftFoot"].z
H_BRUST = J["Spine2"].z
SCHULTER_B = abs(J["LeftArm"].x)
print("MASSE", {k: round(v, 3) for k, v in dict(huefte=H_HUEFTE, brust=H_BRUST, schulter=H_SCHULTER, nacken=H_NACKEN, kopf=H_KOPF, knie=H_KNIE, knoechel=H_KNOECHEL).items()})

# ------------------------------------------------------------------ Rastern (Lage, Normale, Zone je Texel)
ZN = ["HEAD", "NECK", "TORSO", "UPARM", "FOREARM", "HAND", "THIGH", "SHIN", "FOOT"]
def zone_of(n):
    n = n.replace("mixamorig:", "")
    if n.startswith("Head") or "Eye" in n: return 0
    if n == "Neck": return 1
    if n.startswith(("Spine", "Hips")) or "Shoulder" in n: return 2
    if n.endswith("ForeArm"): return 4
    if n.endswith("Arm"): return 3
    if "Hand" in n: return 5
    if n.endswith("UpLeg"): return 6
    if n.endswith("Leg"): return 7
    return 8
gz = [zone_of(g.name) for g in body.vertex_groups]
nv = len(me.vertices)
P = np.array([(body.matrix_world @ v.co)[:] for v in me.vertices], np.float32)
_R3 = body.matrix_world.to_3x3()   # Normalen in Weltlage - vorher Objektlage, dadurch landeten Seitenmuster nur auf einer Seite
Nn = np.array([(_R3 @ v.normal).normalized()[:] for v in me.vertices], np.float32)
Z = np.zeros((nv, len(ZN)), np.float32)
for v in me.vertices:
    for g in v.groups:
        Z[v.index, gz[g.group]] += g.weight
me.calc_loop_triangles()
uvl = me.uv_layers.active.data
Pb = np.zeros((RES, RES, 3), np.float32); Nb = np.zeros((RES, RES, 3), np.float32)
Zb = np.zeros((RES, RES, len(ZN)), np.float32); valid = np.zeros((RES, RES), bool)
for t in me.loop_triangles:
    vi = list(t.vertices)
    uv = np.array([uvl[li].uv[:] for li in t.loops], np.float32) * RES
    x0, y0 = np.floor(uv.min(0)).astype(int); x1, y1 = np.ceil(uv.max(0)).astype(int)
    x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, RES - 1), min(y1, RES - 1)
    if x1 < x0 or y1 < y0: continue
    xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
    (ax, ay), (bx, by), (cx, cy) = uv
    d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(d) < 1e-9: continue
    l0 = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / d
    l1 = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / d
    l2 = 1 - l0 - l1
    m = (l0 >= -0.02) & (l1 >= -0.02) & (l2 >= -0.02)
    if not m.any(): continue
    L = np.stack([l0[m], l1[m], l2[m]], 1)
    yy = ys[m].astype(int); xx = xs[m].astype(int)
    Pb[yy, xx] = L @ P[vi]; Nb[yy, xx] = L @ Nn[vi]; Zb[yy, xx] = L @ Z[vi]; valid[yy, xx] = True
Nb /= np.maximum(np.linalg.norm(Nb, axis=2, keepdims=True), 1e-6)
X, Y, H = Pb[..., 0], Pb[..., 1], Pb[..., 2]
NX, NF, NH = Nb[..., 0], -Nb[..., 1], Nb[..., 2]
AX = np.abs(X)
zone = Zb.argmax(2)
head, neck, torso = zone == 0, zone == 1, zone == 2
uparm, forearm, hand = zone == 3, zone == 4, zone == 5
thigh, shin, foot = zone == 6, zone == 7, zone == 8
arm, bein = uparm | forearm, thigh | shin

def c(*rgb): return np.array(rgb, np.float32) / 255
img = np.zeros((RES, RES, 3), np.float32); rough = np.full((RES, RES), 0.65, np.float32)
metal = np.zeros((RES, RES), np.float32); hgt = np.zeros((RES, RES), np.float32); emis = np.zeros((RES, RES, 3), np.float32)
def paint(mask, col, r=None, mt=None):
    img[mask] = col
    if r is not None: rough[mask] = r
    if mt is not None: metal[mask] = mt
def line(dist, w): return np.clip(1 - np.abs(dist) / w, 0, 1)
def seam(mask, dist, w=0.0028, depth=0.8, darken=0.6):
    m = mask & (np.abs(dist) < w); img[m] *= darken; hgt[...] -= depth * line(dist, w * 1.2) * mask
def pipe(mask, dist, col, w=0.004, k=0.0):
    m = mask & (np.abs(dist) < w); img[m] = col; rough[m] = 0.35
    if k: emis[m] = col * k
    hgt[...] += 0.3 * line(dist, w) * mask
def noise(sx, sy, sz, f):
    return (np.sin(X * f * 1.7 + np.sin(H * f * 1.3) * 2.1) * np.sin(H * f * 1.1 + np.sin(Y * f * 1.9) * 1.7)
            * np.sin(Y * f * 1.3 + np.sin(X * f * 0.9) * 1.3))
hd = head | (neck & (H > H_NACKEN + 0.03))
B_HUEFTE, B_KNIE, B_KNOECHEL = H_HUEFTE, H_KNIE, H_KNOECHEL

if KONZEPT == "akrobat":
    # Graphit-Blau mit hellen Seitenbahnen (diagonal), orange Paspel, feines Wabengewebe
    BASE, HELL, AKZ, SOLE = c(30, 37, 52), c(214, 219, 226), c(255, 122, 30), c(18, 19, 22)
    paint(valid, BASE, 0.62)
    # Seitenbahn: folgt der Koerperseite (nach vorn/hinten weich begrenzt), oben schmaler
    seite = np.abs(NX) - 0.62 - 0.15 * np.clip((H - H_HUEFTE) / (H_SCHULTER - H_HUEFTE), 0, 1)
    sb = torso & (seite > 0) & (H < H_SCHULTER - 0.02)
    paint(sb, HELL, 0.5); pipe(torso & (H < H_SCHULTER - 0.02), seite / 3.0, AKZ, 0.012)
    paint(arm & (NH < -0.4), HELL, 0.5); pipe(arm, NH + 0.4, AKZ, 0.025)
    paint(bein & (np.sign(X) * NX > 0.75), HELL, 0.5); pipe(bein, np.sign(X) * NX - 0.75, AKZ, 0.02)
    paint(hand, BASE * 0.7, 0.6); paint((shin | foot) & (H < B_KNOECHEL + 0.06), BASE * 0.6, 0.55)
    paint(foot & ((NH < -0.55) | (H < 0.02)), SOLE, 0.85)
    paint(hd | neck, BASE, 0.5)
    seam(hd, X, 0.0022)
    # Emblem: stilisierter Vogel/Pfeil aus drei Winkeln in Orange
    def seg(px, py, ax_, ay_, bx_, by_):
        vx, vy = bx_ - ax_, by_ - ay_; t = np.clip(((px - ax_) * vx + (py - ay_) * vy) / (vx * vx + vy * vy), 0, 1)
        return np.hypot(px - (ax_ + t * vx), py - (ay_ + t * vy))
    cz = H_BRUST + 0.07
    dd = np.minimum.reduce([seg(X, H, -0.11, cz + 0.02, 0, cz - 0.05), seg(X, H, 0.11, cz + 0.02, 0, cz - 0.05),
                            seg(X, H, -0.06, cz - 0.03, 0, cz - 0.09), seg(X, H, 0.06, cz - 0.03, 0, cz - 0.09)])
    m = torso & (NF > 0.3) & (dd < 0.0055); paint(m, AKZ, 0.35); emis[m] = AKZ * 0.2
    weave = (np.sin(X * 900) * np.sin(H * 900 + Y * 600)) * 0.5 + 0.5
    hgt += 0.05 * weave * valid
    LINSE = dict(farbe=(0.9, 0.93, 0.96), emis=0.15, rahmen=(0.02, 0.02, 0.025), form="tropfen")
elif KONZEPT == "schatten":
    # 3. Fassung "Schatten-Akrobat": klares, symmetrisches Grafikdesign statt Zufallsadern.
    #  - Grundanzug graphit-blau, feines Gewebe (Normalenkarte)
    #  - glaenzend schwarze Flanken-, Innenarm- und Innenbein-Paneele -> V-Silhouette
    #  - silbernes Emblem: zwei Klingen vom Brustbein ueber die Schultern auf den Ruecken (eigenes Zeichen)
    #  - feine violette Paspel an den Paneelkanten; die Adern liegen NUR in der Leuchtkarte und
    #    erscheinen im Spiel erst bei der Verwandlung
    # 5. Fassung = Salmas Wahl "B Kontrast": fast schwarzer Anzug, leuchtend orange Klingen (Comic-Look im Spiel)
    BASE, PANEL, SILBER, ADER = c(24, 24, 30), c(8, 8, 10), c(255, 128, 24), c(150, 70, 255)
    ORANGE = SILBER
    paint(valid, BASE, 0.62)
    weave = (np.sin(X * 1500 + H * 300) * np.sin(H * 1500 - X * 300)) * 0.5 + 0.5
    hgt += 0.06 * weave * valid
    innen = np.sign(X) * NX              # >0 zeigt nach aussen, <0 zur Koerpermitte
    tq = np.clip((H - H_HUEFTE) / max(H_SCHULTER - H_HUEFTE, 1e-3), 0, 1)
    flanke = torso & (np.abs(NF) < 0.42 - 0.18 * tq) & (H > H_HUEFTE - 0.10) & (H < H_SCHULTER - 0.06)
    innenarm = arm & (innen < -0.25)
    innenbein = bein & (innen < -0.35) & (H > H_KNIE - 0.02)
    stiefel = (shin & (H < H_KNIE - 0.10)) | foot
    handF = hand & (AX > 0.24)   # an der Huefte lag ein Handschuh-Fleck (Hand-Gewichte im Rumpf)
    kopfmaske = (hd | neck) & (H > H_SCHULTER - 0.02)   # Kopf/Hals nur oben - das 'Band' an der Huefte war Kopffarbe
    stiefel = stiefel & (H < H_KNIE)
    for msk in (flanke, innenarm, innenbein, stiefel, handF, kopfmaske):
        paint(msk, PANEL, 0.22)
    # Paspel an den Paneelkanten (violett, leicht leuchtend)
    pan = flanke | innenarm | innenbein | stiefel | handF
    kante = pan & ~(np.roll(pan, 4, 0) & np.roll(pan, -4, 0) & np.roll(pan, 4, 1) & np.roll(pan, -4, 1))
    img[kante & valid] = ORANGE * 0.55; hgt[kante] += 0.4
    # Emblem: zwei Klingen (vorn: Brustbein -> Schulter, hinten: Schulter -> Rueckenmitte)
    def seg(px, py, ax_, ay_, bx_, by_):
        vx, vy = bx_ - ax_, by_ - ay_; t = np.clip(((px - ax_) * vx + (py - ay_) * vy) / (vx * vx + vy * vy), 0, 1)
        return np.hypot(px - (ax_ + t * vx), py - (ay_ + t * vy)), t
    vorn = torso & (NF > 0.15)
    hinten = torso & (NF < -0.15)
    dV, tV = seg(AX, H, 0.012, H_BRUST - 0.10, SCHULTER_B * 0.95, H_SCHULTER + 0.03)
    dH, tH = seg(AX, H, SCHULTER_B * 0.95, H_SCHULTER + 0.03, 0.02, H_BRUST - 0.16)
    breitV = 0.004 + 0.022 * np.sin(np.clip(tV, 0, 1) * np.pi) ** 0.7
    breitH = 0.004 + 0.018 * np.sin(np.clip(tH, 0, 1) * np.pi) ** 0.7
    klinge = (vorn & (dV < breitV)) | (hinten & (dH < breitH)) | (torso & (np.abs(NF) <= 0.15) & (H > H_SCHULTER - 0.04) & (np.minimum(dV, dH) < 0.016))
    paint(klinge, SILBER, 0.18); hgt[klinge] += 0.6
    rand_k = (vorn & (np.abs(dV - breitV) < 0.0025)) | (hinten & (np.abs(dH - breitH) < 0.0025))
    img[rand_k] = PANEL; hgt[rand_k] -= 0.3
    # Maske: silberne Linie von der Stirnmitte ueber den Kopf (Naht), dunkel glaenzend
    seam(hd, X, 0.0022, 0.8, 1.0)
    # Muskel-Paneelnaehte (symmetrisch, dezent): Brustunterkante, Bauchmitte
    seam(vorn & (H < H_BRUST) & (H > H_HUEFTE + 0.02), X, 0.0018, 0.6, 0.7)
    brustK = np.abs(H - (H_BRUST - 0.13 + 0.25 * AX * AX * 4)) 
    seam(vorn & (AX < 0.13), brustK, 0.0018, 0.6, 0.7)
    # Adern NUR leuchtend (Verwandlung)
    n1 = noise(1, 1, 1, 7.0); n2 = noise(1, 1, 1, 17.0); flecken = noise(1, 1, 1, 2.3)
    zone_ = flecken > -0.1
    ader = valid & ((np.abs(n1) < 0.012) | ((np.abs(n2) < 0.007) & zone_)) & zone_ & ~klinge
    emis[ader] = ADER * 1.0
    LINSE = dict(farbe=(0.95, 0.95, 1.0), emis=1.2, rahmen=(0.75, 0.78, 0.85), form="zacken")
else:  # tech
    BASE, PLATTE, LICHT, SOLE = c(14, 15, 18), c(222, 226, 230), c(40, 220, 205), c(10, 10, 12)
    paint(valid, BASE, 0.75, 0.0)
    brust = torso & (NF > 0.25) & (H > H_BRUST - 0.12) & (H < H_NACKEN - 0.02) & (AX < 0.16)
    paint(brust, PLATTE, 0.22, 0.0); seam(torso, np.where(brust, 0, 1) * 0 + (np.maximum(AX - 0.16, H_BRUST - 0.12 - H)), 0.003)
    schulter = (uparm | torso) & (H > H_SCHULTER - 0.06) & (AX > SCHULTER_B - 0.06)
    paint(schulter, PLATTE, 0.22, 0.0)
    schien = shin & (NF > 0.2) & (H > B_KNOECHEL + 0.08) & (H < B_KNIE - 0.04)
    paint(schien, PLATTE, 0.22, 0.0)
    unterarm = forearm & (NH > 0.2)
    paint(unterarm, PLATTE, 0.22, 0.0)
    for msk in (brust, schulter, schien, unterarm):
        rand = msk & ~np.roll(msk, 3, 0) | msk & ~np.roll(msk, -3, 0) | msk & ~np.roll(msk, 3, 1) | msk & ~np.roll(msk, -3, 1)
        hgt[msk] += 0.8; img[rand] *= 0.5
    pipe(torso, H - (H_HUEFTE + 0.07), LICHT, 0.004, 1.5)
    pipe(bein, np.sign(X) * NX - 0.88, LICHT, 0.02, 1.4)
    pipe(arm, NH + 0.85, LICHT, 0.025, 1.4)
    paint(foot & ((NH < -0.55) | (H < 0.02)), SOLE, 0.85)
    paint(hd, PLATTE, 0.2, 0.0); paint(neck & ~hd, BASE, 0.7, 0.0)
    seam(hd, X, 0.0025, 0.8, 0.5)
    LINSE = dict(farbe=(1.0, 0.62, 0.15), emis=2.5, rahmen=(0.03, 0.03, 0.035), form="visier")

def dilate(a, mask, n=8):
    a = a.copy(); m = mask.copy()
    for _ in range(n):
        acc = np.zeros_like(a); cnt = np.zeros(m.shape, np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sh = np.roll(np.roll(a, dy, 0), dx, 1); shm = np.roll(np.roll(m, dy, 0), dx, 1)
            acc[shm] += sh[shm]; cnt[shm] += 1
        grow = (~m) & (cnt > 0)
        a[grow] = (acc[grow] / cnt[grow][..., None]) if a.ndim == 3 else acc[grow] / cnt[grow]
        m |= grow
    return a
if KONZEPT == "schatten":
    img[~valid] = BASE   # nicht gerasterte Texel waren schwarz -> das 'Band' an der Huefte
img = dilate(img, valid); rough = dilate(rough, valid); hgt = dilate(hgt, valid); emis = dilate(emis, valid); metal = dilate(metal, valid)
down = lambda a: a.reshape(FINAL, 2, FINAL, 2, *a.shape[2:]).mean((1, 3))
base, rgh, hh, em, mt = down(img), down(rough), down(hgt), down(emis), down(metal)
gx = np.roll(hh, -1, 1) - np.roll(hh, 1, 1); gy = np.roll(hh, -1, 0) - np.roll(hh, 1, 0)
nrm = np.stack([-gx * 2.0, -gy * 2.0, np.ones_like(hh)], -1); nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True); nrm = nrm * 0.5 + 0.5
def to_image(name, arr, noncolor=False):
    im = bpy.data.images.new(name, FINAL, FINAL, alpha=False)
    if noncolor: im.colorspace_settings.name = 'Non-Color'
    rgba = np.ones((FINAL, FINAL, 4), np.float32); rgba[..., :3] = arr
    im.pixels.foreach_set(rgba.ravel()); im.file_format = 'PNG'; im.pack(); return im
IM = dict(base=to_image(KONZEPT + "_base", base), orm=to_image(KONZEPT + "_orm", np.stack([np.ones_like(rgh), rgh, mt], -1), True),
          nrm=to_image(KONZEPT + "_nrm", nrm, True), em=to_image(KONZEPT + "_em", em))
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]
M, nt, b = material("Held_" + KONZEPT)
tb = nt.nodes.new("ShaderNodeTexImage"); tb.image = IM["base"]; nt.links.new(tb.outputs["Color"], b.inputs["Base Color"])
to = nt.nodes.new("ShaderNodeTexImage"); to.image = IM["orm"]
sp = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(to.outputs["Color"], sp.inputs["Color"])
nt.links.new(sp.outputs["Green"], b.inputs["Roughness"]); nt.links.new(sp.outputs["Blue"], b.inputs["Metallic"])
tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = IM["nrm"]
nm = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(tn.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
te = nt.nodes.new("ShaderNodeTexImage"); te.image = IM["em"]
nt.links.new(te.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 1.0
ML, _, bl = material("Linse_" + KONZEPT)
bl.inputs["Base Color"].default_value = (*LINSE["farbe"], 1); bl.inputs["Roughness"].default_value = 0.1
bl.inputs["Emission Color"].default_value = (*LINSE["farbe"], 1); bl.inputs["Emission Strength"].default_value = LINSE["emis"]
bl.inputs["Coat Weight"].default_value = 0.8
MR, _, br = material("Rahmen_" + KONZEPT)
br.inputs["Base Color"].default_value = (*LINSE["rahmen"], 1); br.inputs["Roughness"].default_value = 0.35
me.materials.clear()
for m_ in (M, ML, MR): me.materials.append(m_)
for p in me.polygons: p.material_index = 0

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "held_zusatz.py"), encoding="utf8").read())

# ------------------------------------------------------------------ Haltung fuer die Bilder (Arme locker herab)
for pb in rig.pose.bones: pb.rotation_mode = 'XYZ'
def drehe(n, x=0, y=0, z=0):
    pb = rig.pose.bones.get("mixamorig:" + n)
    if pb: pb.rotation_euler = (math.radians(x), math.radians(y), math.radians(z))
bpy.context.view_layer.update()
blend_out = os.path.join(OUT, "held-" + KONZEPT + ".blend")

# ------------------------------------------------------------------ Bühne und Renderings
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x = 900; sc.render.resolution_y = 1300
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 92
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.045, 0.05, 0.06, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.6
bpy.ops.mesh.primitive_plane_add(size=20); boden = bpy.context.active_object
mb, _, bb = material("Boden"); bb.inputs["Base Color"].default_value = (0.09, 0.095, 0.11, 1); bb.inputs["Roughness"].default_value = 0.6; boden.data.materials.append(mb)
def licht(name, loc, energy, size, col=(1, 1, 1)):
    bpy.ops.object.light_add(type='AREA', location=loc); L = bpy.context.active_object; L.name = name
    L.data.energy = energy; L.data.size = size; L.data.color = col
    L.rotation_euler = (Vector((0, 0, 1.1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
licht("Key", (2.2, -2.6, 3.0), 900, 2.0)
licht("Fill", (-2.8, -1.6, 1.8), 260, 3.0, (0.8, 0.88, 1.0))
licht("Rim", (0.5, 3.0, 2.6), 900, 1.5, (0.9, 0.95, 1.0))
bpy.ops.object.camera_add(); cam = bpy.context.active_object; sc.camera = cam; cam.data.lens = 55
def bild(name, loc, ziel=(0, 0, 0.95)):
    cam.location = loc; cam.rotation_euler = (Vector(ziel) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(OUT, KONZEPT + "_" + name + ".jpg"); bpy.ops.render.render(write_still=True)
# A-Haltung: Oberarme ~58 Grad herab (Mixamo-Ruhe ist T-Pose), im Armature-Raum um den Schulterpunkt
def drehe_welt(name, winkel_grad, achse='Y'):
    pb = rig.pose.bones.get("mixamorig:" + name)
    if not pb: return
    bpy.context.view_layer.update()
    W = rig.matrix_world @ pb.matrix; kopf_ = W.translation.copy()
    R = Matrix.Translation(kopf_) @ Matrix.Rotation(math.radians(winkel_grad), 4, achse) @ Matrix.Translation(-kopf_)
    pb.matrix = rig.matrix_world.inverted() @ R @ W
    bpy.context.view_layer.update()
rig.data.pose_position = 'POSE'
def richte(name, ziel):
    pb = rig.pose.bones.get("mixamorig:" + name)
    if not pb: return
    bpy.context.view_layer.update()
    W = rig.matrix_world @ pb.matrix; jetzt = (W.to_3x3() @ Vector((0, 1, 0))).normalized()
    q = jetzt.rotation_difference(Vector(ziel).normalized())
    kopf_ = W.translation.copy()
    R = Matrix.Translation(kopf_) @ q.to_matrix().to_4x4() @ Matrix.Translation(-kopf_)
    pb.matrix = rig.matrix_world.inverted() @ R @ W
    bpy.context.view_layer.update()
for side, sgn in (("Left", 1), ("Right", -1)):
    richte(side + "Arm", (0.5 * sgn, 0.06, -0.86))
    richte(side + "ForeArm", (0.36 * sgn, -0.12, -0.92))
for n_ in ("LeftArm", "LeftForeArm"):
    pb_ = rig.pose.bones["mixamorig:" + n_]; w_ = rig.matrix_world @ pb_.matrix
    print("POSE", n_, [round(x, 2) for x in (w_.to_3x3() @ Vector((0, 1, 0)))])
for verw, tag in ((False, "normal"), (True, "verwandelt")):
    zustand(verw)
    KONZEPT = "held_" + tag
    bild("vorn", (0.0, -4.2, 1.05))
    bild("dreiviertel", (2.6, -3.3, 1.4))
    bild("kopf", (0.35, -1.1, J["Head"].z + 0.12), ziel=(0, 0, J["Head"].z + 0.07))
    bild("hinten", (0.0, 4.2, 1.05))
zustand(False)
# Ruhehaltung fuer den Export
for pb in rig.pose.bones:
    pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
bpy.context.view_layer.update()
blend_out = os.path.join(OUT, "held-final.blend")
glb = os.path.join(OUT, "held-final.glb")
bpy.ops.object.select_all(action='DESELECT')
for o in (rig, body, AUG_N, AUG_W, RANK): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_animations=False, export_skins=True,
    export_morph=True, export_morph_normal=True, export_yup=True, export_apply=False, export_materials='EXPORT',
    export_image_format='JPEG', export_image_quality=90, export_def_bones=False, export_leaf_bone=False)
print("GLB", glb, os.path.getsize(glb))
bpy.ops.wm.save_as_mainfile(filepath=blend_out, compress=True)
print("FERTIG", KONZEPT)
