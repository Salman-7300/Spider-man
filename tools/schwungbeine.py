"""City Swing 2.0: Beine der Schwunghaltung (hero@schwungbogen.glb) neu setzen.

Die beiden Haltungen des Schwungbogens (t=0 Tiefpunkt, t=1 Scheitel) bekommen klare Gelenkwinkel
fuer Oberschenkel, Knie und Fuss - statt der weichen, "knochenlosen" Beine. Gerechnet wird im
Skelett des Spiels: je Knochen die kleinste Drehung, die seine Richtung auf die Zielrichtung bringt.
Aufruf: python tools/schwungbeine.py <schwungbogen.glb> <skelett.glb> <ausgabe.glb>
Richtungen im Figurenraum (glTF): +X links, +Y oben, +Z vorn."""
import json, struct, sys, re
import numpy as np

def lade(p):
    b = open(p, 'rb').read(); jl = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + jl]); off = 20 + jl; bl = struct.unpack_from('<I', b, off)[0]
    return j, bytearray(b[off + 8: off + 8 + bl])
def speichere(p, j, bin_):
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    bin_ = bytes(bin_) + b'\x00' * ((4 - len(bin_) % 4) % 4)
    with open(p, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(bin_)))
        f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js); f.write(struct.pack('<I4s', len(bin_), b'BIN\x00')); f.write(bin_)
NC = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}
def acc(j, bin_, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; n = NC[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(bytes(bin_[off: off + a['count'] * n * 4]), np.float32).reshape(a['count'], n).copy(), off
norm = lambda s: re.sub(r'^mixamorig\d*:?', '', s or '')

def qmul(a, b):
    x1, y1, z1, w1 = a; x2, y2, z2, w2 = b
    return np.array([w1*x2 + x1*w2 + y1*z2 - z1*y2, w1*y2 - x1*z2 + y1*w2 + z1*x2, w1*z2 + x1*y2 - y1*x2 + z1*w2, w1*w2 - x1*x2 - y1*y2 - z1*z2])
def qinv(q): return np.array([-q[0], -q[1], -q[2], q[3]]) / np.dot(q, q)
def qrot(q, v): return qmul(qmul(q, np.array([*v, 0.0])), qinv(q))[:3]
def zwischen(u, v):
    u = u / np.linalg.norm(u); v = v / np.linalg.norm(v); d = np.dot(u, v)
    if d < -0.9999:
        ax = np.cross(u, [1, 0, 0]); ax = ax if np.linalg.norm(ax) > 1e-3 else np.cross(u, [0, 1, 0])
        ax /= np.linalg.norm(ax); return np.array([*ax, 0.0])
    c = np.cross(u, v); q = np.array([c[0], c[1], c[2], 1 + d]); return q / np.linalg.norm(q)

# Zielrichtungen: Oberschenkel, Unterschenkel, Fuss  (je Seite, je Haltung)
ZIEL = {
    0: {  # Tiefpunkt: Beine angezogen, Knie ~100 Grad, linkes Bein etwas hoeher (Schere)
        'Left':  {'UpLeg': (0.10, -0.22, 0.97), 'Leg': (0.05, -0.92, -0.38), 'Foot': (0.02, -0.55, 0.83)},
        'Right': {'UpLeg': (-0.09, -0.55, 0.83), 'Leg': (-0.05, -0.98, -0.18), 'Foot': (-0.02, -0.65, 0.76)},
    },
    1: {  # Scheitel: Beine nach vorn gestreckt, leicht gebeugt, gegen-geschert
        'Left':  {'UpLeg': (0.12, -0.80, 0.59), 'Leg': (0.08, -0.93, 0.36), 'Foot': (0.03, -0.35, 0.94)},
        'Right': {'UpLeg': (-0.12, -0.70, 0.70), 'Leg': (-0.08, -0.82, 0.57), 'Foot': (-0.03, -0.25, 0.97)},
    },
}

def main(clip_p, skel_p, out_p):
    j, bin_ = lade(clip_p); js, _ = lade(skel_p)
    t_kind = {}       # lokale Kindverschiebung je Knochen (Richtung entlang des Knochens) aus dem Spielskelett
    namen_s = {i: norm(n.get('name')) for i, n in enumerate(js['nodes'])}
    for i, n in enumerate(js['nodes']):
        for c in n.get('children', []):
            t = np.array(js['nodes'][c].get('translation', [0, 0, 0]), float)
            if np.linalg.norm(t) > 1e-9 and namen_s[c] in ('LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'):
                t_kind[namen_s[i]] = t / np.linalg.norm(t)
    an = j['animations'][0]
    kanal = {}
    for ch in an['channels']:
        if ch['target']['path'] != 'rotation': continue
        kanal[norm(j['nodes'][ch['target']['node']].get('name'))] = an['samplers'][ch['sampler']]['output']
    werte = {n: acc(j, bin_, i) for n, i in kanal.items()}
    zeiten, _ = acc(j, bin_, an['samplers'][an['channels'][0]['sampler']]['input'])
    print('Schluesselbilder', zeiten.ravel().tolist())
    hips = werte['Hips'][0]
    for k in range(len(zeiten)):
        haltung = ZIEL[0] if zeiten[k, 0] < 0.5 else ZIEL[1]
        Rh = hips[k] / np.linalg.norm(hips[k])
        for seite, ziele in haltung.items():
            Rp = Rh
            for teil in ('UpLeg', 'Leg', 'Foot'):
                name = seite + teil
                if name not in werte or name not in t_kind: break
                q = werte[name][0][k] / np.linalg.norm(werte[name][0][k])
                u = qrot(qmul(Rp, q), t_kind[name])
                d = np.array(ziele[teil], float)
                delta = zwischen(u, d)
                q_neu = qmul(qinv(Rp), qmul(delta, qmul(Rp, q)))
                q_neu /= np.linalg.norm(q_neu)
                werte[name][0][k] = q_neu
                Rp = qmul(Rp, q_neu)
    for name, (arr, off) in werte.items():
        bin_[off: off + arr.size * 4] = arr.astype(np.float32).tobytes()
    speichere(out_p, j, bin_)
    print('geschrieben', out_p)

if __name__ == '__main__':
    main(*sys.argv[1:4])
