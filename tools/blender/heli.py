"""Eigener Hubschrauber fuer CITY SWING. Alles in Metern, Nase nach +Z, oben +Y (Spielachsen).
   python3 heli.py  -> heli.blend, heli_roh.glb, ao.png"""
import bpy, bmesh, numpy as np, math, sys, json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.interpolate import PchipInterpolator as P
from shapely.geometry import Polygon

bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene
B = lambda p: (p[0], -p[2], p[1])                      # Spiel -> Blender
ZMAX, ZMIN, YMIN, YMAX = 5.45, -10.45, -1.45, 3.35     # Ausschnitt des Lackbilds
MAT = {}
def mat(n, f=(.5, .5, .5)):
    if n not in MAT:
        m = bpy.data.materials.new(n); m.use_nodes = True; m.diffuse_color = (*f, 1); m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*f, 1); MAT[n] = m
    return MAT[n]
def netz(name, V, F, m, farbe=None):
    me = bpy.data.meshes.new(name); me.from_pydata([B(v) for v in V], [], F); me.validate(); me.update()
    o = bpy.data.objects.new(name, me); SC.collection.objects.link(o); me.materials.append(mat(m)); 
    if farbe is not None: faerbe(o, farbe)
    return o
def faerbe(o, f):
    a = o.data.color_attributes.get('Col') or o.data.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    n = len(a.data); a.data.foreach_set('color', np.tile(np.array([*f, 1.], np.float32), n))
def hexf(h):
    c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def glatt(o, w=35):
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); 
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(w)); o.select_set(False)
def richtig(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()

# ---------------- Schalen: Querschnitte als Superellipsen entlang z ----------------
def huelle(st, zz, nring, dicke=0., name='x', m='Lack'):
    st = np.array(sorted(st)); f = [P(st[:, 0], st[:, k]) for k in range(1, st.shape[1])]
    V = []; F = []; th = np.linspace(0, 2 * np.pi, nring, endpoint=False) + np.pi / 2
    for z in zz:
        w, b, t, n = [float(g(z)) for g in f]; w = max(w - dicke, .004); b += dicke; t -= dicke; c = (b + t) / 2; h = max((t - b) / 2, .004)
        for a in th:
            ca, sa = math.cos(a), math.sin(a); V.append((np.sign(ca) * abs(ca) ** (2 / n) * w if abs(ca) > 1e-6 else 0., c + np.sign(sa) * abs(sa) ** (2 / n) * h, z))
    R = len(zz)
    for i in range(R - 1):
        for j in range(nring):
            k = (j + 1) % nring; F.append((i * nring + j, i * nring + k, (i + 1) * nring + k, (i + 1) * nring + j))
    F.append(tuple(range(nring))); F.append(tuple((R - 1) * nring + j for j in range(nring))[::-1])
    o = netz(name, V, F, m); richtig(o); return o
RUMPF = [(5.25, .05, -.46, -.30, 2.1), (5.12, .40, -.70, -.02, 2.2), (4.85, .72, -.87, .20, 2.3), (4.35, .98, -1.00, .46, 2.4), (3.8, 1.14, -1.07, .86, 2.5), (3.15, 1.26, -1.10, 1.17, 2.7), (2.4, 1.32, -1.12, 1.31, 2.9),
         (0, 1.36, -1.12, 1.35, 3.1), (-1.8, 1.33, -1.08, 1.35, 3.1), (-2.8, 1.16, -.82, 1.34, 2.8), (-3.6, .88, -.36, 1.30, 2.5), (-4.4, .60, .12, 1.26, 2.3), (-5.2, .42, .40, 1.21, 2.1), (-7.0, .31, .58, 1.14, 2.0), (-9.1, .24, .70, 1.10, 2.0)]
zz = np.concatenate([np.linspace(5.25, 4.3, 15)[:-1], np.linspace(4.3, -3.2, 58)[:-1], np.linspace(-3.2, -8.80, 22)]); zg = np.concatenate([np.linspace(5.25, 4.3, 7)[:-1], np.linspace(4.3, 1.8, 14)[:-1], np.linspace(1.8, -3.2, 12)[:-1], np.linspace(-3.2, -8.80, 8)])
rumpf = huelle(RUMPF, zz, 64, 0, 'rumpf'); innen = huelle(RUMPF, zg, 32, .05, 'innen', 'Innen'); glasa = huelle(RUMPF, zz, 64, .016, 'glasa', 'Glas'); glasi = huelle(RUMPF, zz, 64, .024, 'glasi', 'Glas'); gummia = huelle(RUMPF, zz, 64, -.007, 'gummia', 'Gummi')
HAUBE = [(2.35, .10, 1.10, 1.30, 2.2), (1.95, .40, 1.05, 1.44, 2.4), (1.4, .64, 1.0, 1.64, 2.6), (.7, .82, 1.0, 1.83, 2.8), (-.2, .90, 1.0, 1.90, 3.0), (-1.6, .88, 1.0, 1.90, 3.0), (-2.6, .76, 1.0, 1.84, 2.8), (-3.5, .54, 1.0, 1.66, 2.5), (-4.3, .34, 1.0, 1.42, 2.3), (-4.9, .12, 1.0, 1.23, 2.2)]
haube = huelle(HAUBE, np.linspace(2.35, -4.9, 58), 56, 0, 'haube')

# ---------------- Fensterschnitte ----------------
def rund(poly, r, n=6):
    q = Polygon(poly).buffer(-r, join_style=2).buffer(r, quad_segs=n); return q
def aussen(q, d): return q.buffer(d, quad_segs=6)
def prisma(q, achse, a, b, name):
    p = np.array(q.simplify(.004).exterior.coords)[:-1]; n = len(p); V = []
    for t in (a, b):
        for u, v in p: V.append({'x': (t, v, u), 'z': (u, v, t), 'y': (u, t, v)}[achse])
    F = [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    o = netz(name, V, F, 'Lack'); richtig(o); return o
FENSTER = []
def fenster(poly, r, achse, bereiche): FENSTER.append((rund(poly, r), achse, bereiche))
S = [(-3, -.2), (.2, 3)]
fenster([(3.92, -.42), (3.98, .22), (3.20, .98), (2.42, 1.03), (2.42, -.42)], .13, 'x', S)          # Cockpittuer
fenster([(2.02, -.10), (2.02, 1.00), (.78, 1.00), (.78, -.10)], .20, 'x', S)                         # Kabine vorn
fenster([(.44, -.10), (.44, 1.00), (-.80, 1.00), (-.80, -.10)], .20, 'x', S)                         # Kabine hinten
fenster([(-1.18, .04), (-1.18, .92), (-1.86, .86), (-1.98, .10)], .16, 'x', S)                       # Heckfenster
for s in (-1, 1):
    fenster([(s * .055, .40), (s * .055, 1.17), (s * .74, 1.13), (s * .985, .70), (s * .90, .30)], .09, 'z', [(2.55, 6)])   # Frontscheibe
    fenster([(s * .20, -.66), (s * .16, -.28), (s * .66, -.22), (s * .74, -.62)], .08, 'z', [(4.0, 6)])                      # Kinnfenster
    fenster([(s * .18, 2.16), (s * .18, 2.92), (s * .80, 2.78), (s * .84, 2.16)], .10, 'y', [(.8, 2)])                       # Dachfenster
def schnitte(d):
    R = []
    for i, (q, a, be) in enumerate(FENSTER):
        for k, (x, y) in enumerate(be): R.append(prisma(aussen(q, d) if d else q, a, x, y, f'schnitt{i}_{k}_{d}'))
    return R
def verbinden(L, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; 
    if len(L) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.select_set(False); return o
def kopie(o, name):
    q = o.copy(); q.data = o.data.copy(); q.name = name; SC.collection.objects.link(q); return q
def bool_(o, w, art):
    m = o.modifiers.new('b', 'BOOLEAN'); m.operation = art; m.object = w; m.solver = 'EXACT'; m.use_self = True
    try: m.material_mode = 'TRANSFER'
    except Exception: pass
    bpy.context.view_layer.objects.active = o; n0 = len(o.data.vertices); bpy.ops.object.modifier_apply(modifier='b'); bm = bmesh.new(); bm.from_mesh(o.data); print('bool', o.name, art, w.name, len(w.data.vertices), n0, '->', len(o.data.vertices), 'offen', sum(1 for e in bm.edges if not e.is_manifold), 'vol', round(bm.calc_volume(signed=True), 3)); bm.free()
def weg(*L):
    for o in L: bpy.data.objects.remove(o, do_unlink=True)
glattR, glattH = kopie(rumpf, 'glattR'), kopie(haube, 'glattH')                                       # fuer saubere Normalen
for q in (rumpf, innen, glasa, glasi, gummia):
    bm = bmesh.new(); bm.from_mesh(q.data); print(q.name, 'offen', sum(1 for e in bm.edges if not e.is_manifold), 'vol', bm.calc_volume(signed=True)); bm.free()
C0 = verbinden(schnitte(0), 'C0'); C1 = verbinden(schnitte(.045), 'C1')
gummi = kopie(gummia, 'gummi'); bool_(gummi, glasi, 'DIFFERENCE'); bool_(gummi, C1, 'INTERSECT'); bool_(gummi, C0, 'DIFFERENCE')
glas = kopie(glasa, 'glas'); bool_(glas, glasi, 'DIFFERENCE'); bool_(glas, C0, 'INTERSECT')
# nur die Aussenhaut des Glases
def nur(o, test):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not test(f)], context='FACES'); bm.to_mesh(o.data); bm.free()
baumA = BVHTree.FromObject(kopie(glasa, 'tmpA'), bpy.context.evaluated_depsgraph_get()); weg(bpy.data.objects['tmpA'])
nur(glas, lambda f: baumA.find_nearest(f.calc_center_median())[3] < .003)
baumI = BVHTree.FromObject(kopie(glasi, 'tmpI'), bpy.context.evaluated_depsgraph_get()); weg(bpy.data.objects['tmpI'])
nur(gummi, lambda f: baumI.find_nearest(f.calc_center_median())[3] > .003)
weg(glasa, glasi, gummia, C1)
for o in (glas, gummi): o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
glas.data.materials.clear(); glas.data.materials.append(mat('Glas')); gummi.data.materials.clear(); gummi.data.materials.append(mat('Gummi')); faerbe(gummi, hexf('101317'))

# ---------------- Heck: Leitwerk mit Mantelschraube ----------------
def ring(name, m, R0, R1, d, n=48, c=(0, 1.12, -9.55)):
    """Kranz um die x-Achse; d = halbe Dicke aussen/innen als Profil"""
    prof = [(R1, d * .55), (R1 - .05, d * .85), ((R0 + R1) / 2, d), (R0 + .05, d * .92), (R0, d * .70), (R0, -d * .70), (R0 + .05, -d * .92), ((R0 + R1) / 2, -d), (R1 - .05, -d * .85), (R1, -d * .55)]; V = []; F = []; k = len(prof)
    for i in range(n):
        a = i / n * 2 * np.pi
        for r, x in prof: V.append((c[0] + x, c[1] + math.sin(a) * r, c[2] + math.cos(a) * r))
    for i in range(n):
        for j in range(k): F.append((i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k))
    o = netz(name, V, F, m); richtig(o); return o
def fluegel(name, m, st, n=14, flach='x'):
    """Tragflaechenprofil; st: (hoehe, z_vorn, z_hinten, dicke) - flach 'x': steht senkrecht, 'y': liegt"""
    V = []; F = []; u = (1 - np.cos(np.linspace(0, np.pi, n))) / 2; pr = lambda t: 2.6 * (.2969 * np.sqrt(t) - .126 * t - .3516 * t * t + .2843 * t ** 3 - .1036 * t ** 4)
    prof = [(t, pr(t)) for t in u] + [(t, -pr(t)) for t in u[-2:0:-1]]; k = len(prof)
    for h, a, b, d, *x in st:
        x0 = x[0] if x else 0
        for t, y in prof: z = a + (b - a) * t; V.append((x0 + y * d, h, z) if flach == 'x' else (h, x0 + y * d, z))
    for i in range(len(st) - 1):
        for j in range(k): F.append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))
    F += [tuple(range(k)), tuple((len(st) - 1) * k + j for j in range(k))[::-1]]; o = netz(name, V, F, m); richtig(o); return o
kranz = ring('kranz', 'Lack', .66, .88, .19)
fin = fluegel('fin', 'Lack', [(1.70, -8.55, -10.10, .13), (2.1, -8.95, -10.16, .12), (2.7, -9.42, -10.28, .10), (3.10, -9.74, -10.36, .08), (3.17, -9.86, -10.38, .04)])
kiel = fluegel('kiel', 'Lack', [(.52, -9.05, -10.05, .12), (.12, -9.42, -10.02, .09), (-.08, -9.60, -10.0, .05)])
hoehe = fluegel('hoehe', 'Lack', [(-1.72, -7.42, -8.02, .05, .90), (-1.66, -7.36, -8.04, .075, .90), (0, -7.22, -8.08, .10, .90), (1.66, -7.36, -8.04, .075, .90), (1.72, -7.42, -8.02, .05, .90)], flach='y')
E = [fluegel(f'end{s}', 'Lack', [(.46, -7.62, -8.18, .035, s * 1.72), (.90, -7.34, -8.12, .05, s * 1.72), (1.46, -7.72, -8.30, .035, s * 1.72)]) for s in (-1, 1)]
# Uebergang Ausleger -> Kranz
hals = huelle([(-8.2, .26, .62, 1.12, 2.0), (-8.6, .23, .50, 1.40, 2.0), (-8.88, .15, .52, 1.66, 2.0)], np.linspace(-8.2, -8.88, 10), 24, 0, 'hals')

# ---------------- Mast und Kleinteile ----------------
T_ = []                                                   # alles Technische, ein Netz
def quader(b, h, l, x, y, z, f, m='Technik', dreh=None, fase=.012):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * b, v.co.y * h, v.co.z * l))
    if fase: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(fase, min(b, h, l) * .3), segments=1, affect='EDGES')
    V = []; 
    for v in bm.verts:
        p = np.array(v.co); 
        if dreh is not None: p = dreh @ p
        V.append((p[0] + x, p[1] + y, p[2] + z))
    F = [[v.index for v in fa.verts] for fa in bm.faces]; bm.free(); o = netz('q', V, F, m); richtig(o); faerbe(o, hexf(f)); 
    (T_ if m == 'Technik' else X_[m]).append(o); return o
X_ = {'Innen': [], 'Leucht': [], 'Insassen': []}
def rohr(p, r, f, n=10, m='Technik', zu=True):
    """Rohr entlang der Punkte p, r Radius oder Liste"""
    p = np.array(p, float); r = np.broadcast_to(r, len(p)); V = []; F = []; oben = None
    for i in range(len(p)):
        t = p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]; t = t / np.linalg.norm(t)
        if oben is None: oben = np.cross(t, [0, 1, 0] if abs(t[1]) < .9 else [1, 0, 0])
        oben = oben - t * (oben @ t); oben /= np.linalg.norm(oben); q = np.cross(t, oben)
        for j in range(n): a = j / n * 2 * np.pi; V.append(tuple(p[i] + r[i] * (math.cos(a) * oben + math.sin(a) * q)))
    for i in range(len(p) - 1):
        for j in range(n): F.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    if zu: F += [tuple(range(n)), tuple((len(p) - 1) * n + j for j in range(n))[::-1]]
    o = netz('r', V, F, m); richtig(o); faerbe(o, hexf(f)); (T_ if m == 'Technik' else X_[m]).append(o); return o
def kugel(c, r, f, m='Technik', st=1., su=16, sv=10):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=su, v_segments=sv, radius=1); r = np.broadcast_to(r, 3)
    V = [(c[0] + v.co.x * r[0], c[1] + v.co.z * r[1], c[2] - v.co.y * r[2]) for v in bm.verts]; F = [[v.index for v in fa.verts] for fa in bm.faces]; bm.free(); o = netz('k', V, F, m); richtig(o); faerbe(o, hexf(f)); (T_ if m == 'Technik' else X_[m]).append(o); return o
bogen = lambda *p, n=14: [tuple(q) for q in np.array(P(np.arange(len(p)), np.array(p))(np.linspace(0, len(p) - 1, n)))]
# Verkleidung um den Mast
def pylon(st, n=40, e=3.2):
    V = []; 
    for y, a, zv, zh in st:
        for j in range(n):
            t = j / n * 2 * np.pi; c, q = math.cos(t), math.sin(t); V.append((np.sign(c) * abs(c) ** (2 / e) * a, y, (zv + zh) / 2 + np.sign(q) * abs(q) ** (2 / e) * (zv - zh) / 2))
    F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(st) - 1) for j in range(n)] + [tuple((len(st) - 1) * n + j for j in range(n)), tuple(range(n))[::-1]]; o = netz('mastv', V, F, 'Lack'); richtig(o); return o
mastv = pylon([(1.62, .56, 1.42, -2.25), (1.86, .54, 1.18, -2.00), (2.10, .48, .94, -1.62), (2.34, .41, .72, -1.20), (2.52, .34, .54, -.88), (2.62, .28, .42, -.70), (2.655, .20, .30, -.54)])
rohr([(0, 2.6, 0), (0, 3.62, 0)], .085, '5b626b', 14); rohr([(0, 2.6, 0), (0, 2.74, 0)], [.20, .13], '2a2f36', 18); rohr([(0, 2.88, 0), (0, 2.98, 0)], .23, '2a2f36', 18); rohr([(0, 3.03, 0), (0, 3.09, 0)], .20, '878f99', 18)
for k in range(5):
    a = k / 5 * 2 * np.pi + .3; c, s = math.cos(a), math.sin(a); rohr([(c * .20, 3.06, s * .20), (c * .27, 3.58, s * .27)], .016, '9aa2ab', 6); rohr([(c * .22, 2.93, s * .22), (c * .22, 2.60, s * .22)], .020, '5b626b', 6)
# Kufen: vorn hochgebogen, Querrohre als Bogen
for s in (-1, 1):
    rohr(bogen((s * 1.42, -1.18, 3.52), (s * 1.42, -1.46, 3.22), (s * 1.42, -1.56, 2.75), (s * 1.42, -1.57, 1.5), (s * 1.42, -1.57, -2.3), n=22), .055, '2b3036', 12); rohr([(s * 1.42, -1.57, -2.3), (s * 1.42, -1.57, -2.42)], .075, '15181c', 12)
    for z in (1.75, -1.35): rohr([(s * 1.42, -1.57, z - .16), (s * 1.42, -1.57, z + .16)], .078, '15181c', 12)
    # Trittstufe und Halter
    quader(.24, .035, 1.9, s * 1.52, -1.02, 1.55, '30363d'); [rohr([(s * 1.24, -.98, z), (s * 1.5, -1.03, z)], .022, '30363d', 8) for z in (.8, 2.3)]
    for i in range(9): quader(.20, .012, .05, s * 1.52, -.998, .75 + i * .2, '0f1215', fase=0)
for z in (1.75, -1.35): rohr(bogen((-1.42, -1.57, z), (-1.30, -1.22, z), (-.85, -1.09, z), (0, -1.07, z), (.85, -1.09, z), (1.30, -1.22, z), (1.42, -1.57, z), n=26), .05, '2b3036', 12)
# Auspuffrohre, Lufteinlaesse, Gitter
for s in (-1, 1):
    A = [(s * .52, 1.55, -2.35), (s * .66, 1.63, -2.85), (s * .84, 1.70, -3.22)]; rohr(bogen(*A, n=8), [.17] * 8, '4a4440', 18, zu=False); rohr(bogen(A[0], A[1], (s * .82, 1.692, -3.18), n=8), [.15] * 8, '0a0908', 18); rohr([A[2], (s * .846, 1.703, -3.232)], .178, '6d635b', 18, zu=False)
    # Einlass: dunkle Oeffnung mit Lamellen
    for i in range(7): quader(.03, .022, .62, s * (.862 + .004 * i), 1.24 + i * .062, .72, '0d1013', fase=0, dreh=np.array([[1, 0, 0], [0, 1, 0], [0, 0, 1]]) @ np.array([[math.cos(s * .12), 0, math.sin(s * .12)], [0, 1, 0], [-math.sin(s * .12), 0, math.cos(s * .12)]]))
    # Oelkuehler hinten
    for i in range(5): quader(.02, .02, .5, s * (.905 - .010 * i), 1.30 + i * .055, -1.1, '12161a', fase=0)
    # Tuergriffe, Schiene der Schiebetuer
    quader(.03, .035, .20, s * 1.365, .02 - .30, 2.20 - 1.55, '20252b'); quader(.03, .035, .18, s * 1.335, -.30, 2.62, '20252b'); quader(.022, .04, 3.1, s * 1.345, .60 - .92, -1.0 + .15, '39414a')
    # Positionslichter an den Endscheiben, Landelicht
    kugel((s * 1.80, .92, -7.60), (.035, .03, .07), 'ff2a1c' if s > 0 else '28ff62', 'Leucht', su=10, sv=6)
kugel((0, 3.20, -10.10), (.05, .07, .09), 'ff2418', 'Leucht', su=10, sv=6); kugel((0, -1.155, -.6), (.08, .06, .08), 'ff2418', 'Leucht', su=10, sv=6); kugel((0, -.10, -10.06), (.03, .03, .05), 'ffffff', 'Leucht', su=8, sv=6)
kugel((0, -1.02, 3.95), (.15, .05, .15), 'fff3d2', 'Leucht', su=14, sv=6); rohr([(0, -.98, 3.95), (0, -1.045, 3.95)], .19, '1a1e23', 18)
# Antennen, Staurohre, Kabelschneider, Scheibenwischer
rohr([(.0, 1.33, -2.95), (.0, 1.33, -2.95 - .001)], .001, '101317', 3)
quader(.018, .30, .16, 0, -1.22, -1.9, '20262c', dreh=np.array([[1, 0, 0], [0, 1, .0], [0, .5, 1]])); quader(.018, .26, .14, 0, 1.36, -6.0, '20262c', dreh=np.array([[1, 0, 0], [0, 1, 0], [0, -.5, 1]]))
rohr([(0, 1.16, -7.0), (0, 1.75, -7.35)], .008, '101317', 5); 
quader(.03, .34, .10, 0, 1.40, 2.35, '20262c', dreh=np.array([[1, 0, 0], [0, 1, 0], [0, .9, 1]])); quader(.03, .30, .10, 0, -1.22, 3.2, '20262c', dreh=np.array([[1, 0, 0], [0, 1, 0], [0, -.9, 1]]))
bm_r = BVHTree.FromObject(glattR, bpy.context.evaluated_depsgraph_get())
def auf(x, y, ab=.02):                                      # Punkt auf der Nase von vorn, ab = Abstand davor
    h = bm_r.ray_cast(Vector(B((x, y, 9))), Vector((0, 1, 0)))[0]; return (x, y, -h[1] + ab)
for s in (-1, 1): rohr([auf(s * .22, .36), auf(s * .30, .55), auf(s * .42, .80), auf(s * .50, .94)], .011, '0c0e11', 6); rohr([auf(s * .46, .62, .012), auf(s * .47, .80, .012), auf(s * .49, 1.05, .012)], .009, '0c0e11', 6)
for s in (-1, 1): a = auf(s * .34, -.06, -.02); rohr([a, (a[0] * 1.02, a[1], a[2] + .10), (a[0] * 1.02, a[1], a[2] + .34)], [.02, .017, .014], '9aa2ab', 8)
# Heckrotornabe mit Streben (steht), Rotor kommt extra
rohr([(-.10, 1.12, -9.55), (.10, 1.12, -9.55)], .15, '2b3036', 18)
for k in range(3): a = k / 3 * 2 * np.pi + .5; rohr([(-.10, 1.12, -9.55), (-.10, 1.12 + math.sin(a) * .69, -9.55 + math.cos(a) * .69)], .028, '39414a', 8)

# ---------------- Innenraum und Besatzung ----------------
def innenkasten():
    quader(1.9, .05, 5.0, 0, -.90, .40, '1c2126', 'Innen', fase=0); quader(1.3, .05, .9, 0, -.90, 3.3, '1c2126', 'Innen', fase=0); quader(1.96, 1.56, .06, 0, .10, -2.05, '23292f', 'Innen', fase=0);
    quader(1.75, .46, .26, 0, -.18, 3.86, '14181c', 'Innen', fase=.05); quader(1.72, .05, .52, 0, .07, 3.95, '0d1013', 'Innen', fase=.02); quader(.34, .30, 1.0, 0, -.74, 3.30, '181c21', 'Innen', fase=.03)
    for i, x in enumerate((-.62, -.24, .24, .62)): quader(.30, .22, .012, x, -.13, 3.722, ['3fd6ff', '49e08a', '49e08a', '3fd6ff'][i], 'Leucht', fase=0)
    for s in (-1, 1):
        x = s * .56
        for z, f in ((2.75, '2c333a'), ): quader(.52, .14, .50, x, -.52, z, f, 'Innen', fase=.04); quader(.50, .86, .13, x, -.08, z - .32, f, 'Innen', fase=.04, dreh=np.array([[1, 0, 0], [0, 1, 0], [0, -.14, 1]])); quader(.30, .20, .10, x, .50, z - .40, f, 'Innen', fase=.03); quader(.30, .34, .34, x, -.76, z - .02, '181c20', 'Innen', fase=0)
    for x in (-.78, -.26, .26, .78): quader(.46, .12, .46, x, -.50, -1.62, '39424b', 'Innen', fase=.04); quader(.44, .80, .11, x, -.05, -1.90, '39424b', 'Innen', fase=.04)
innenkasten()
def pilot(x, z, y):
    H, D = '3b4a3a', '14171a'; g = 'Insassen'
    rohr([(x, y - .06, z - .10), (x, y + .12, z - .13), (x, y + .34, z - .15), (x, y + .50, z - .15), (x, y + .58, z - .14)], [.155, .165, .185, .165, .07], H, 14, g)
    kugel((x, y + .33, z - .02), (.155, .17, .09), D, g, su=12, sv=8)                                       # Weste
    kugel((x, y + .76, z - .11), (.135, .150, .155), 'e8ebee', g); kugel((x, y + .755, z - .035), (.112, .062, .092), '0b0e12', g, su=14, sv=8); kugel((x, y + .66, z + .0), (.062, .06, .06), 'c99b7c', g, su=10, sv=6)
    rohr([(x + .10, y + .66, z - .02), (x + .05, y + .645, z + .065)], .009, D, 5, g)
    for s in (-1, 1):
        rohr([(x + s * .19, y + .50, z - .14), (x + s * .25, y + .24, z - .08), (x + s * .17, y + .10, z + .20)], [.064, .052, .040], H, 9, g); kugel((x + s * .15, y + .10, z + .25), (.036, .042, .055), D, g, su=8, sv=6)
        rohr([(x + s * .09, y - .04, z - .06), (x + s * .11, y + .02, z + .34), (x + s * .11, y - .38, z + .52)], [.085, .07, .052], H, 9, g); quader(.09, .08, .24, x + s * .11, y - .42, z + .58, D, g, fase=.02)
    rohr([(x, y - .35, z + .36), (x, y + .02, z + .30), (x, y + .14, z + .27)], .014, D, 6, g)
for s in (-1, 1): pilot(s * .56, 2.72, -.40)

# ---------------- Rotor ----------------
def blaetter(name, n, R, r0, tiefe, farbe, spitze, y0, kegel, dreh=.10):
    L = []
    for k in range(n):
        a = k / n * 2 * np.pi; c, s = math.cos(a), math.sin(a); V = []; F = []; RR = np.array([r0, r0 + .22, .9 * R, R - .12, R]); kk = 9
        Rs = np.concatenate([[r0, r0 + .25, r0 + .6], np.linspace(r0 + 1.2, R - .9, 6), [R - .55, R - .549, R - .3, R - .08, R]])
        for i, r in enumerate(Rs):
            t = tiefe * (.42 if i == 0 else .62 if i == 1 else 1) * (1 if r < R - .5 else 1 - .45 * ((r - R + .5) / .5) ** 2); d = .055 if i < 2 else .026; w = dreh * (1 - r / R) * 1.6; ver = -.22 * max(0, (r - R + .5) / .5) ** 2
            for u, h in ((-.5, 0), (-.30, 1), (.1, .85), (.5, .0), (.1, -.5), (-.30, -.7)):
                q = u * t + ver; hh = h * d; q, hh = q * math.cos(w) + hh * math.sin(w), hh * math.cos(w) - q * math.sin(w); y = y0 + hh + (r / R) ** 2 * kegel; V.append((c * r - s * q, y, s * r + c * q))
        m = 6
        for i in range(len(Rs) - 1):
            for j in range(m): F.append((i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j))
        F += [tuple(range(m)), tuple((len(Rs) - 1) * m + j for j in range(m))[::-1]]; o = netz('bl', V, F, 'Rotor'); richtig(o); f = np.zeros((len(o.data.loops), 4), np.float32); f[:] = (*hexf(farbe), 1)
        rad = np.array([math.hypot(v.co.x, v.co.y) for v in o.data.vertices]); li = np.array([l.vertex_index for l in o.data.loops])
        for p in o.data.polygons:
            if min(rad[li[p.loop_start + q]] for q in range(p.loop_total)) > R - .56: f[p.loop_start:p.loop_start + p.loop_total] = (*hexf(spitze), 1)
        a_ = o.data.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); a_.data.foreach_set('color', f.ravel()); L.append(o)
    return L
R1 = blaetter('b', 5, 6.9, .34, .40, '1b1e22', 'e8b21c', 0, .36)
tmp = T_; T_ = []
rohr([(0, -.11, 0), (0, .10, 0)], .24, '343a41', 20); rohr([(0, .10, 0), (0, .20, 0), (0, .235, 0)], [.17, .15, .05], '5b626b', 18)
for k in range(5): a = k / 5 * 2 * np.pi; c, s = math.cos(a), math.sin(a); rohr([(c * .2, 0, s * .2), (c * .52, .008, s * .52)], [.075, .055], '6b737c', 10)
rotor = verbinden(R1, 'Rotor'); nabe = verbinden(T_, 'Nabe'); glatt(nabe, 40); T_ = []
def faecher(n, r0, R, t):
    V = []; F = []
    for k in range(n):
        a = k / n * 2 * np.pi; c, s = math.cos(a), math.sin(a); g = len(V)
        for r, w in ((r0, .75), ((r0 + R) / 2, .5), (R, .32)):
            for q, h in ((-.5, 0), (-.1, .10), (.5, 0), (-.1, -.05)): u = q * t * math.cos(w) - h * t * math.sin(w); y = q * t * math.sin(w) + h * t * math.cos(w); V.append((c * r - s * u, y, s * r + c * u))
        for i in range(2):
            for j in range(4): F.append((g + i * 4 + j, g + i * 4 + (j + 1) % 4, g + i * 4 + 4 + (j + 1) % 4, g + i * 4 + 4 + j))
        F.append((g + 8, g + 9, g + 10, g + 11))
    o = netz('fa', V, F, 'Rotor'); richtig(o); faerbe(o, hexf('353c44')); return o
H1 = [faecher(10, .11, .64, .13)]; rohr([(0, -.07, 0), (0, .07, 0)], .13, '4a525b', 16)
hr = verbinden(H1 + T_, 'Heckrotor'); T_ = tmp                                                        # Achse y, im Spiel auf x gedreht

# ---------------- Zusammenfassen ----------------
bpy.context.view_layer.update()
for q in (haube, mastv, hals, kranz, fin, kiel, hoehe, *E): bool_(rumpf, q, 'UNION'); weg(q)
bool_(rumpf, innen, 'DIFFERENCE'); bool_(rumpf, C0, 'DIFFERENCE'); weg(innen, C0); lack = rumpf; lack.name = 'Lack'
technik = verbinden(T_, 'Technik'); inn = verbinden(X_['Innen'], 'Innen'); leucht = verbinden(X_['Leucht'], 'Leucht'); insassen = verbinden(X_['Insassen'], 'Insassen')
for o in (technik, inn, insassen, rotor, hr, gummi): glatt(o, 40)
glatt(lack, 42); glatt(glas, 60)
# Material je Flaeche: Innenseite der Huelle zaehlt zum Innenraum
me = lack.data; me.materials.clear(); me.materials.append(mat('Lack')); me.materials.append(mat('Huelle'))
dg = bpy.context.evaluated_depsgraph_get(); bR, bH = BVHTree.FromObject(glattR, dg), BVHTree.FromObject(glattH, dg)
uv = me.uv_layers.new(name='UV'); nz = [None] * len(me.loops); cn = [Vector(c.vector) for c in me.corner_normals]
def weich(o):
    m = o.data; m.calc_loop_triangles(); return m, [Vector(v.normal) for v in m.vertices]
mR, nR = weich(glattR); mH, nH = weich(glattH)
def normal(m, N, b, p):
    ort, _, i, d = b.find_nearest(p); f = m.polygons[i]; vs = f.vertices
    if len(vs) > 8: return None, d
    g = [1 / max(1e-5, (m.vertices[v].co - ort).length) ** 2 for v in vs]; n = Vector((0, 0, 0))
    for v, w in zip(vs, g): n += N[v] * w
    return n.normalized(), d
for f in me.polygons:
    c = f.center; hb = bR.find_nearest(c); hm = bH.find_nearest(c); aussenR = hb[3] < .004; aussenH = hm[3] < .004
    drin = not aussenR and not aussenH and hb[3] < .08 and -c.y < 5.3 and -c.y > -8.9 and c.z < 1.36 and (Vector(hb[0]) - c).dot(hb[1]) > 0
    f.material_index = 1 if drin else 0; s = 1 if c.x >= 0 else -1
    for l in f.loop_indices:
        p = me.vertices[me.loops[l].vertex_index].co; z, y = -p.y, p.z
        u = (ZMAX - z) / (ZMAX - ZMIN) if s > 0 else (z - ZMIN) / (ZMAX - ZMIN); v = (y - YMIN) / (YMAX - YMIN); uv.data[l].uv = (0, 0) if drin else (u, .5 + v * .5 if s > 0 else v * .5)
        n = None
        if aussenR and not drin and -9.0 < -c.y < 5.2: n, _ = normal(mR, nR, bR, p)
        elif aussenH: n, _ = normal(mH, nH, bH, p)
        nz[l] = n if n is not None and n.dot(cn[l]) > .5 else cn[l]
me.normals_split_custom_set([tuple(n) for n in nz])
weg(glattR, glattH)
# ---------------- Himmelslicht einbacken ----------------
for o in (rotor, hr, nabe): o.location = (0, 0, -900)
img = bpy.data.images.new('ao', 2048, 1280, alpha=False, float_buffer=False); img.generated_color = (1, 1, 1, 1)
nt = MAT['Lack'].node_tree; tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img; nt.nodes.active = tn
leer = bpy.data.images.new('leer', 8, 8); nh = MAT['Huelle'].node_tree; th = nh.nodes.new('ShaderNodeTexImage'); th.image = leer; nh.nodes.active = th
SC.render.engine = 'CYCLES'; SC.cycles.samples = 48; SC.world = bpy.data.worlds.new('w'); SC.world.light_settings.distance = 2.2; SC.render.bake.margin = 6; glas.hide_render = True
bpy.ops.object.select_all(action='DESELECT'); lack.select_set(True); bpy.context.view_layer.objects.active = lack; bpy.ops.object.bake(type='AO'); img.filepath_raw = '/home/claude/work/heli/ao.png'; img.file_format = 'PNG'; img.save(); glas.hide_render = False
for o in (rotor, hr, nabe): o.location = (0, 0, 0)
# Himmelslicht auch auf Technik, Innenraum und Besatzung (je Ecke)
# ---------------- Aufteilen: Lack | Rest (Eckenfarben) | Glas | Leucht | Rotor ----------------
bm = bmesh.new(); bm.from_mesh(lack.data); bm.free(); hull = kopie(lack, 'Huelle')
def material_nur(o, n):
    i = [m.name for m in o.data.materials].index(n); nor = {}; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index != i], context='FACES'); bm.to_mesh(o.data); bm.free()
material_nur(lack, 'Lack'); material_nur(hull, 'Huelle'); hull.data.uv_layers.remove(hull.data.uv_layers[0]); faerbe(hull, hexf('20262c'))
for o in (technik, gummi, inn, hull, insassen): o.data.materials.clear(); o.data.materials.append(mat('Rest')); o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
draussen = verbinden([technik, gummi], 'Rest'); drinnen = verbinden([inn, hull, insassen], 'Innenraum'); leucht.name = 'Leucht'; glas.name = 'Glas'
nabe.data.materials.clear(); nabe.data.materials.append(mat('Rest')); nabe.data.polygons.foreach_set('material_index', [0] * len(nabe.data.polygons))
for o in (rotor, hr): o.data.materials.clear(); o.data.materials.append(mat('Rotor')); o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
# Fernstufe
def grob(o, name, n):
    q = kopie(o, name); bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.triangulate(bm, faces=bm.faces); k = len(bm.faces); bm.to_mesh(q.data); bm.free(); m = q.modifiers.new('d', 'DECIMATE'); m.ratio = n / k; bpy.context.view_layer.objects.active = q; bpy.ops.object.modifier_apply(modifier='d'); glatt(q, 60); return q
grob(lack, 'LackFern', 3200); g2 = grob(draussen, 'r2', 1500); g3 = kopie(glas, 'g3'); 
g3 = grob(g3, 'g4', 500); weg(bpy.data.objects['g3']); g3.data.materials.clear(); g3.data.materials.append(mat('Rest')); faerbe(g3, hexf('0c1319')); verbinden([g2, g3], 'RestFern')
for o in SC.objects: print(o.name, len(o.data.vertices), sum(len(p.vertices) - 2 for p in o.data.polygons), [m.name for m in o.data.materials])
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/work/heli/heli.blend')

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/work/heli/heli_roh.glb', export_yup=True, export_apply=True, export_normals=True, export_texcoords=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_image_format='NONE', export_animations=False)
