"""Skelett angleichen: VEKTOR bekommt die Gelenk-AUSRICHTUNG des bisherigen Spielhelden.

Warum: Alle Bewegungsdateien des Spiels (assets/hero@*.glb) speichern lokale Gelenkdrehungen,
abgestimmt auf die Ruhehaltung des alten Helden (A-Pose, Arme ~33 Grad tiefer als die T-Pose
des Mixamo-Vanguard-Skeletts). Mit einer anderen Ruhehaltung zeigen dieselben Zahlen in andere
Richtungen - Klettern, Wandlauf und Hocke stimmen dann nicht mehr (11 Animationstests rot).

Was passiert: Je Gelenk wird die lokale Ruhedrehung des alten Skeletts uebernommen, die
Knochenlaenge bleibt die von VEKTOR (Richtung alt, Laenge neu). Der Koerper wird per
Linear-Blend-Skinning in diese neue Ruhehaltung gebracht und neu gebunden. Uebernommen werden
nur Zahlen (Drehwinkel je Gelenk) - kein Netz, keine Textur, keine Form des alten Modells.

Aufruf: python skelett_angleichen.py vektor-in.glb alt-hero.glb vektor-out.glb
"""
import json, struct, sys, re
import numpy as np

def lade(p):
    b = open(p, 'rb').read()
    jl = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + jl]); off = 20 + jl
    bl = struct.unpack_from('<I', b, off)[0]
    return j, bytearray(b[off + 8: off + 8 + bl])

def speichere(p, j, bin_):
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    bin_ = bytes(bin_) + b'\x00' * ((4 - len(bin_) % 4) % 4)
    with open(p, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(bin_)))
        f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
        f.write(struct.pack('<I4s', len(bin_), b'BIN\x00')); f.write(bin_)

CT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc_lesen(j, bin_, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride', 0) or dt.itemsize * n
    raw = np.frombuffer(bytes(bin_), dtype=np.uint8, count=stride * (a['count'] - 1) + dt.itemsize * n, offset=off)
    out = np.lib.stride_tricks.as_strided(raw, shape=(a['count'], dt.itemsize * n), strides=(stride, 1)).copy()
    arr = out.view(dt).reshape(a['count'], n).astype(np.float64 if dt == np.float32 else np.int64)
    if a.get('normalized'):
        arr = arr / np.iinfo(dt).max
    return arr
def acc_schreiben(j, bin_, i, arr):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
    assert dt == np.float32
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride', 0) or dt.itemsize * n
    data = arr.astype(np.float32).reshape(a['count'], n)
    for k in range(a['count']):
        bin_[off + k * stride: off + k * stride + dt.itemsize * n] = data[k].tobytes()
    if 'min' in a: a['min'] = data.min(0).tolist(); a['max'] = data.max(0).tolist()

def q2m(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def lokal(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4, 4).T
    M = np.eye(4); s = np.array(n.get('scale', [1, 1, 1]))
    M[:3, :3] = q2m(n.get('rotation', [0, 0, 0, 1])) * s; M[:3, 3] = n.get('translation', [0, 0, 0])
    return M
norm = lambda s: re.sub(r'_\d+$', '', re.sub(r'^mixamorig\d*:?', '', s or ''))

def main(inp, altp, outp):
    j, bin_ = lade(inp); ja, _ = lade(altp)
    joints_alt = set(ja['skins'][0]['joints'])
    alt = {norm(ja['nodes'][i]['name']): ja['nodes'][i] for i in joints_alt}
    par = {}
    for i, n in enumerate(j['nodes']):
        for c in n.get('children', []): par[c] = i
    def welt(i, nodes):
        M = lokal(nodes[i])
        while i in par: i = par[i]; M = lokal(nodes[i]) @ M
        return M
    skin = j['skins'][0]; joints = skin['joints']
    ibm = acc_lesen(j, bin_, skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    W_alt = [welt(i, j['nodes']) for i in joints]
    abw = max(np.abs(W_alt[k] @ ibm[k] - np.eye(4)).max() for k in range(len(joints)))
    print('Ruhe = Bindung? max. Abweichung', round(float(abw), 6))
    # Neue Ruhehaltung: Drehung alt, Laenge neu
    geaendert = 0
    for i in joints:
        n = j['nodes'][i]; k = norm(n['name'])
        if k not in alt or k == 'Hips':
            if k == 'Hips' and k in alt: n['rotation'] = list(alt[k].get('rotation', [0, 0, 0, 1]))
            continue
        a = alt[k]
        n['rotation'] = list(a.get('rotation', [0, 0, 0, 1]))
        ta = np.array(a.get('translation', [0, 0, 0])); tv = np.array(n.get('translation', [0, 0, 0]))
        if np.linalg.norm(ta) > 1e-9 and np.linalg.norm(tv) > 1e-9:
            n['translation'] = (ta / np.linalg.norm(ta) * np.linalg.norm(tv)).tolist()
        geaendert += 1
    W_neu = np.array([welt(i, j['nodes']) for i in joints])
    S = W_neu @ ibm                                   # je Gelenk: alte Bindung -> neue Ruhe
    # Export-Versatz entfernen: der Rig-Knoten trug eine Verschiebung (-0,405 m), die Netzgrenzen
    # nicht - die Figur wurde dadurch beim Vermessen 40 cm zu hoch gesetzt. Rig-Knoten auf Null,
    # Knochen und Netz bleiben in der Welt, wo sie sind.
    wurzel = par.get(joints[0]) if joints[0] in par else None
    for i in joints:
        if par.get(i) is not None and par[i] not in joints: wurzel = par[i]
    R = np.eye(4)
    if wurzel is not None:
        R = welt(wurzel, j['nodes'])
        for k in ('translation', 'rotation', 'scale', 'matrix'): j['nodes'][wurzel].pop(k, None)
        print('Rig-Versatz entfernt:', np.round(R[:3, 3], 3).tolist())
    Ri = np.linalg.inv(R)   # alte Welt (mit Rig-Versatz) -> neue Welt (ohne): Netz und Knochen gemeinsam verschieben
    S = Ri @ S
    W_neu = np.array([welt(i, j['nodes']) for i in joints])
    # Koerper umformen (Linear-Blend-Skinning) und neu binden
    for m in j['meshes']:
        for pr in m['primitives']:
            at = pr['attributes']
            P = acc_lesen(j, bin_, at['POSITION']); N = acc_lesen(j, bin_, at['NORMAL'])
            J = acc_lesen(j, bin_, at['JOINTS_0']).astype(int); Wt = acc_lesen(j, bin_, at['WEIGHTS_0'])
            Wt = Wt / np.maximum(Wt.sum(1, keepdims=True), 1e-9)
            M = np.einsum('vk,vkab->vab', Wt, S[J])
            P2 = np.einsum('vab,vb->va', M[:, :3, :3], P) + M[:, :3, 3]
            N2 = np.einsum('vab,vb->va', M[:, :3, :3], N); N2 /= np.maximum(np.linalg.norm(N2, axis=1, keepdims=True), 1e-9)
            acc_schreiben(j, bin_, at['POSITION'], P2); acc_schreiben(j, bin_, at['NORMAL'], N2)
            # Formvarianten (Morph-Ziele) sind Verschiebungen im Bindungsraum: mitdrehen
            for tg in pr.get('targets', []):
                for k_ in ('POSITION', 'NORMAL', 'TANGENT'):
                    if k_ in tg:
                        Dl = acc_lesen(j, bin_, tg[k_])[:, :3]
                        acc_schreiben(j, bin_, tg[k_], np.einsum('vab,vb->va', M[:, :3, :3], Dl))
            print('  Netz', m['name'], len(P), 'Punkte, max. Verschiebung', round(float(np.linalg.norm(P2 - P, axis=1).max()), 3), 'm')
    ibm_neu = np.linalg.inv(W_neu).transpose(0, 2, 1).reshape(-1, 16)
    acc_schreiben(j, bin_, skin['inverseBindMatrices'], ibm_neu)
    speichere(outp, j, bin_)
    print('Gelenke angeglichen:', geaendert, '->', outp)

if __name__ == '__main__':
    main(*sys.argv[1:4])
