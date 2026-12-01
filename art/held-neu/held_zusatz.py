# CITY SWING - finaler Held: Koerper/Anzug "Schatten" (B), Augen "Akrobat" (A), dazu die Verwandlung.
# Wird von build_held.py nach dem Koerperaufbau ausgefuehrt (gleiche Blender-Sitzung, gleiche Variablen).
# Ergebnis: ein Skelett, darauf
#   Held_Koerper   Anzug, Formvariante "Verwandlung" (massiger, organische Wuelste)
#   Augen_Normal   grosse Tropfenlinsen (von A)
#   Augen_Wild     gezackte, leuchtende Augen (Verwandlung)
#   Ranken         Ranken aus Schultern und Ruecken, Formvariante "Wachsen" (0 = eingezogen)
import bpy, bmesh, math
from mathutils import Vector, noise as mnoise

def neues_objekt(name, bm_, mats):
    me_ = bpy.data.meshes.new(name); bm_.to_mesh(me_); bm_.free()
    o = bpy.data.objects.new(name, me_); bpy.context.scene.collection.objects.link(o)
    for m_ in mats: me_.materials.append(m_)
    o.parent = rig
    am = o.modifiers.new("Armature", 'ARMATURE'); am.object = rig
    for p in me_.polygons: p.use_smooth = True
    return o

# ------------------------------------------------------------------ Augen: zwei Saetze als eigene Objekte
FORMEN = {
    # Comic-Look: Linsen 22 % groesser
    "tropfen": [(0.010 * 1.22, -0.010 * 1.22), (0.022 * 1.22, 0.006 * 1.22), (0.044 * 1.22, 0.020 * 1.22), (0.066 * 1.22, 0.024 * 1.22),
                (0.078 * 1.22, 0.014 * 1.22), (0.074 * 1.22, -0.006 * 1.22), (0.052 * 1.22, -0.020 * 1.22), (0.026 * 1.22, -0.022 * 1.22)],
    "zacken":  [(0.008, -0.020), (0.020, 0.010), (0.046, 0.034), (0.074, 0.034), (0.090, 0.010), (0.072, -0.004), (0.084, -0.022), (0.058, -0.018), (0.062, -0.038), (0.034, -0.026)],
}
bmB = bmesh.new(); bmB.from_mesh(me); bmB.transform(body.matrix_world); bvh = BVHTree.FromBMesh(bmB); bmB.free()
KZ = J["Head"].z; KY = J["Head"].y
AZ = ((AUGE_L.z + AUGE_R.z) / 2 if AUGE_L and AUGE_R else KZ + 0.075) + 0.004
def hit(x, dz, lift):
    zz = AZ + dz
    cen = Vector((0.0, KY + 0.02, zz))
    d = (Vector((x * 1.25, KY - 0.12, zz)) - cen).normalized()
    res = bvh.ray_cast(cen + d * 0.3, -d, 0.3)
    loc, nor = (res[0], res[1]) if res[0] is not None else bvh.find_nearest(cen + d * 0.09)[:2]
    return body.matrix_world.inverted() @ (loc + nor * lift)
def dichte(poly, k=4):
    out = []
    for i in range(len(poly)):
        x1, z1 = poly[i]; x2, z2 = poly[(i + 1) % len(poly)]
        for t in range(k): out.append((x1 + (x2 - x1) * t / k, z1 + (z2 - z1) * t / k))
    return out
def wachse(poly, d):
    cx = sum(p[0] for p in poly) / len(poly); cz = sum(p[1] for p in poly) / len(poly)
    return [(cx + (x - cx) * (1 + d / max(1e-6, math.hypot(x - cx, z - cz))), cz + (z - cz) * (1 + d / max(1e-6, math.hypot(x - cx, z - cz)))) for x, z in poly]
def augen(name, form, mat_linse, mat_rahmen, lift=0.006):
    bm_ = bmesh.new(); dl_ = bm_.verts.layers.deform.verify()
    def vert(p):
        v = bm_.verts.new(p); v[dl_][0] = 1.0; return v
    for s in (1, -1):
        poly = [(s * x, z) for x, z in FORMEN[form]]
        if s < 0: poly = poly[::-1]
        dp = dichte(poly)
        cx = sum(p[0] for p in dp) / len(dp); cz = sum(p[1] for p in dp) / len(dp)
        ringe = 5
        R_ = [[vert(hit(cx + (x - cx) * (1 - r / ringe), cz + (z - cz) * (1 - r / ringe), lift)) for x, z in dp] for r in range(ringe)]
        vc = vert(hit(cx, cz, lift)); n = len(dp)
        for r in range(ringe - 1):
            for i in range(n):
                j = (i + 1) % n; bm_.faces.new((R_[r][i], R_[r][j], R_[r + 1][j], R_[r + 1][i])).material_index = 0
        for i in range(n): bm_.faces.new((vc, R_[-1][i], R_[-1][(i + 1) % n])).material_index = 0
        a = [vert(hit(x, z, lift + 0.0002)) for x, z in dp]; b_ = [vert(hit(x, z, lift + 0.0002)) for x, z in wachse(dp, 0.006)]
        for i in range(n):
            j = (i + 1) % n; bm_.faces.new((a[i], a[j], b_[j], b_[i])).material_index = 1
    bm_.normal_update()
    for f in bm_.faces:
        if f.normal.dot(Vector((0, -1, 0))) < 0: f.normal_flip()
    o = neues_objekt(name, bm_, [mat_linse, mat_rahmen])
    o.vertex_groups.new(name="mixamorig:Head")
    return o
def mat_einfach(name, farbe, emis, rough=0.1, coat=0.8, emis_farbe=None):
    m, _, b = material(name)
    b.inputs["Base Color"].default_value = (*farbe, 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Emission Color"].default_value = (*(emis_farbe or farbe), 1); b.inputs["Emission Strength"].default_value = emis
    b.inputs["Coat Weight"].default_value = coat
    return m
M_LN = mat_einfach("Linse_Normal", (0.95, 0.96, 0.98), 0.6)
M_RN = mat_einfach("Rahmen_Normal", (0.02, 0.02, 0.025), 0.0, 0.35, 0.0)
M_LW = mat_einfach("Linse_Wild", (0.96, 0.94, 1.0), 2.2, emis_farbe=(0.85, 0.7, 1.0))
M_RW = mat_einfach("Rahmen_Wild", (0.22, 0.06, 0.4), 1.2, 0.3, 0.0, emis_farbe=(0.55, 0.2, 1.0))
AUG_N = augen("Augen_Normal", "tropfen", M_LN, M_RN)
AUG_W = augen("Augen_Wild", "zacken", M_LW, M_RW, lift=0.009)

# ------------------------------------------------------------------ Verwandlung: Formvariante am Koerper
me.calc_loop_triangles()
ZONE_DICKE = {0: 0.004, 1: 0.014, 2: 0.024, 3: 0.022, 4: 0.016, 5: 0.004, 6: 0.02, 7: 0.013, 8: 0.004}
body.shape_key_add(name="Basis", from_mix=False)
sk = body.shape_key_add(name="Verwandlung", from_mix=False)
gruppen = [zone_of(g.name) for g in body.vertex_groups]
for v in me.vertices:
    zw = {}
    for g in v.groups:
        z_ = gruppen[g.group]; zw[z_] = zw.get(z_, 0) + g.weight
    s_ = sum(zw.values()) or 1
    dicke = sum(ZONE_DICKE[z_] * w for z_, w in zw.items()) / s_
    wp = body.matrix_world @ v.co
    wulst = 0.65 + 0.7 * max(0.0, mnoise.noise(wp * 9.0))          # organische Wuelste
    sk.data[v.index].co = v.co + v.normal * dicke * wulst
print("VERWANDLUNG Formvariante gesetzt")

# ------------------------------------------------------------------ Ranken aus Schultern und Ruecken
def koerper_punkt(nahe):
    loc, nor, *_ = bvh.find_nearest(nahe)
    return loc, nor
RANKEN = [  # Ansatz (ungefaehr), Wuchsrichtung, Laenge, Dicke, Einrollen
    ((0.10, 0.10, H_SCHULTER + 0.02), (0.6, 0.6, 0.5), 0.42, 0.024, 1.6),
    ((-0.10, 0.10, H_SCHULTER + 0.02), (-0.6, 0.6, 0.5), 0.42, 0.024, -1.6),
    ((0.06, 0.12, H_BRUST), (0.5, 0.9, 0.1), 0.36, 0.02, 2.0),
    ((-0.06, 0.12, H_BRUST), (-0.5, 0.9, 0.1), 0.36, 0.02, -2.0),
    ((0.17, 0.0, H_SCHULTER + 0.04), (0.9, 0.2, 0.6), 0.30, 0.018, 1.2),
    ((-0.17, 0.0, H_SCHULTER + 0.04), (-0.9, 0.2, 0.6), 0.30, 0.018, -1.2),
    ((0.0, 0.13, H_BRUST - 0.12), (0.15, 1.0, -0.3), 0.28, 0.018, 1.8),
]
bmR = bmesh.new(); dlR = bmR.verts.layers.deform.verify()
voll, zu = [], []
GI = {"Spine2": 0, "LeftShoulder": 1, "RightShoulder": 2}
SEG, SEITEN = 12, 8
for (ans, rich, laenge, dicke, roll) in RANKEN:
    p0, n0 = koerper_punkt(Vector(ans))
    rich = (Vector(rich).normalized() + n0 * 0.6).normalized()
    seite_ = rich.cross(Vector((0, 0, 1))).normalized()
    if seite_.length < 0.1: seite_ = Vector((1, 0, 0))
    gruppe = 1 if ans[0] > 0.12 else 2 if ans[0] < -0.12 else 0
    pfad = []
    for i in range(SEG + 1):
        t = i / SEG
        # Einrollen: die Richtung dreht sich zur Spitze hin
        winkel = roll * t * t
        d = (rich * math.cos(winkel) + Vector((0, 0, 1)) * math.sin(winkel) * 0.8).normalized()
        if i == 0: pfad.append(p0.copy())
        else: pfad.append(pfad[-1] + d * laenge / SEG)
    ringe = []
    for i, p in enumerate(pfad):
        t = i / SEG
        r = dicke * (1 - t) ** 1.3 + 0.0015
        tang = (pfad[min(i + 1, SEG)] - pfad[max(i - 1, 0)]).normalized()
        a = tang.cross(Vector((0, 0, 1)))
        if a.length < 0.1: a = tang.cross(Vector((1, 0, 0)))
        a.normalize(); b = tang.cross(a).normalized()
        ring_ = []
        for k in range(SEITEN):
            w = 2 * math.pi * k / SEITEN
            co = body.matrix_world.inverted() @ (p + (a * math.cos(w) + b * math.sin(w)) * r)
            v = bmR.verts.new(co); v[dlR][gruppe] = 1.0
            ring_.append(v); voll.append(co.copy())
            zu.append(body.matrix_world.inverted() @ p0)       # eingezogen: alles im Ansatzpunkt
        ringe.append(ring_)
    for i in range(SEG):
        for k in range(SEITEN):
            k2 = (k + 1) % SEITEN
            bmR.faces.new((ringe[i][k], ringe[i][k2], ringe[i + 1][k2], ringe[i + 1][k]))
    spitze = bmR.verts.new(body.matrix_world.inverted() @ (pfad[-1] + (pfad[-1] - pfad[-2]).normalized() * 0.01))
    spitze[dlR][gruppe] = 1.0; voll.append(spitze.co.copy()); zu.append(body.matrix_world.inverted() @ p0)
    for k in range(SEITEN): bmR.faces.new((ringe[-1][k], ringe[-1][(k + 1) % SEITEN], spitze))
M_RK, ntR, bR = material("Ranken")
bR.inputs["Base Color"].default_value = (0.02, 0.018, 0.03, 1); bR.inputs["Roughness"].default_value = 0.22
bR.inputs["Emission Color"].default_value = (0.5, 0.2, 1.0, 1); bR.inputs["Emission Strength"].default_value = 0.6
bR.inputs["Coat Weight"].default_value = 0.6
RANK = neues_objekt("Ranken", bmR, [M_RK])
for n in ("mixamorig:Spine2", "mixamorig:LeftShoulder", "mixamorig:RightShoulder"): RANK.vertex_groups.new(name=n)
# Grundform = eingezogen, Formvariante "Wachsen" = voll ausgefahren
for v, co in zip(RANK.data.vertices, zu): v.co = co
RANK.shape_key_add(name="Basis", from_mix=False)
kw = RANK.shape_key_add(name="Wachsen", from_mix=False)
for i, co in enumerate(voll): kw.data[i].co = co
print("RANKEN", len(RANKEN), "Punkte", len(RANK.data.vertices))

def zustand(verwandelt):
    body.data.shape_keys.key_blocks["Verwandlung"].value = 1.0 if verwandelt else 0.0
    RANK.data.shape_keys.key_blocks["Wachsen"].value = 1.0 if verwandelt else 0.0
    AUG_N.hide_render = verwandelt; AUG_W.hide_render = not verwandelt
    bsdf = M.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Emission Strength"].default_value = 3.0 if verwandelt else 0.35
    RANK.hide_render = not verwandelt
