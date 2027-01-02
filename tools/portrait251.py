"""Aus spiel/ mit python tools/portrait251.py PFAD_ZUR_VERSION_250 ausführen.
Benötigt numpy, opencv-python und Pillow. Ziel sind die acht GLBs in assets/.
"""
import sys
from pathlib import Path
import numpy as np, struct, json, cv2, io
from PIL import Image

for i in range(1, 9):
    f = "assets/civilian" + (str(i) if i > 1 else "") + ".glb"
    b = Path(sys.argv[1], f).read_bytes()
    l = int.from_bytes(b[12:16], "little")
    g = json.loads(b[20 : 20 + l])
    B = b[28 + l :]

    def get(a):
        t = g["accessors"][a]
        return np.frombuffer(
            B,
            offset=g["bufferViews"][t["bufferView"]]["byteOffset"],
            dtype={5126: "<f", 5123: "<H"}[t["componentType"]],
            count=t["count"] * {"VEC3": 3, "VEC2": 2, "SCALAR": 1}[t["type"]],
        ).reshape(t["count"], -1)

    m = g["meshes"][0]["primitives"][0]
    a = m["attributes"]
    pos = get(a["POSITION"])
    uv = get(a["TEXCOORD_0"])
    iy = get(g["meshes"][1]["primitives"][0]["attributes"]["POSITION"])[:, 1].mean()
    v = g["bufferViews"][
        g["images"][
            g["textures"][
                g["materials"][0]["pbrMetallicRoughness"]["baseColorTexture"]["index"]
            ]["source"]
        ]["bufferView"]
    ]
    o = v["byteOffset"]
    n = v["byteLength"]
    im = Image.open(io.BytesIO(B[o : o + n]))
    # Rasterize the bind pose in texture space. Distances below are in metres.
    w, h = im.size
    xyz = np.zeros((h, w, 3), np.float32)
    for tri in get(m["indices"]).reshape(-1, 3):
        P = pos[tri]
        if max(P[:, 1]) < iy - 0.19:
            continue
        A = uv[tri] * [w, h] - 0.5
        lo = np.maximum(0, np.floor(A.min(0)).astype(int))
        hi = np.minimum([w, h], np.ceil(A.max(0)).astype(int) + 1)
        if min(hi - lo) < 1:
            continue
        M = np.c_[A, np.ones(3)]
        if abs(np.linalg.det(M)) < 0.00001:
            continue
        yy, xx = np.mgrid[lo[1] : hi[1], lo[0] : hi[0]]
        weights = np.stack((xx, yy, np.ones_like(xx)), 2) @ np.linalg.inv(M)
        ok = weights.min(2) >= -0.0001
        xyz[yy[ok], xx[ok]] = weights[ok] @ P
    x, y, z = xyz.transpose(2, 0, 1)
    y = y - iy
    X = np.abs(x)

    def soft(t):
        t = np.clip(t, 0, 1)
        return t * t * (3 - 2 * t)

    def patch(cx, cy, rx, ry):
        return np.exp(-(((X - cx) / rx) ** 2) - ((y - cy) / ry) ** 2)

    face = soft((z - 0.045) / 0.056) * soft((y + 0.14) / 0.05)
    cheek = patch(0.049, -0.034, 0.027, 0.023)
    nose = patch(0, -0.029, 0.014, 0.014)
    lid = patch(0.031, 0.004, 0.024, 0.013)
    brow = patch(0.032, 0.022 - 0.25 * (X - 0.032), 0.024, 0.006)
    lips = patch(0, -0.062, 0.026, 0.008)
    chin = patch(0, -0.089, 0.027, 0.015)
    rgb = np.array(im, dtype=np.float32)
    rng = np.random.default_rng(i * 129)
    noise = rng.normal(size=x.shape).astype("f")

    def grain(s):
        return cv2.GaussianBlur(noise, (0, 0), s) * s * 3.54

    # Reduce baked-in blush, retain the lip line and add local colour variation.
    skin = rgb.copy()
    skin += (rgb - cv2.GaussianBlur(rgb, (0, 0), 2.3)) * 0.37
    skin += (skin.mean(2)[..., None] - skin) * (0.27 * cheek[..., None])
    skin += np.array([6, 1, -1]) * (cheek + 0.7 * nose)[..., None]
    skin += (0.7 * noise + 1.25 * grain(1.6) + 1.2 * grain(6))[..., None]
    skin -= (
        (0.09 * lid + 0.24 * brow + 0.055 * patch(0.032, -0.011, 0.023, 0.007))[
            ..., None
        ]
    ) * rgb
    skin += (
        np.array([4, -6, -3]) * lips[..., None] + np.array([6, 5, 4]) * chin[..., None]
    )
    skin *= np.array(
        [
            [1.05, 1.08, 1.1],
            [0.99, 0.99, 1],
            [1, 0.98, 0.95],
            [1.02, 1.01, 0.99],
            [0.97, 0.94, 0.92],
            [1.015, 0.99, 1],
            [1.02, 0.99, 0.96],
            [1.09, 1.11, 1.09],
        ]
    )[i - 1]
    # Individual freckles, beard shadow, expression lines and natural brow strokes.
    dots = np.zeros_like(x)
    for j in range([68, 260, 90, 35, 18, 170, 25, 100][i - 1]):
        cx = rng.uniform(-0.073, 0.073)
        cy = rng.normal(-0.029, 0.012)
        radius = rng.uniform(0.00055, 0.00185)
        dots += np.where(
            abs(x - cx) < 0.004, np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / radius**2), 0
        ) * rng.uniform(0.09, 0.33)
    skin *= 1 - np.clip(dots, 0, 0.33)[..., None]
    if i in (3, 5, 6, 7):
        lines = 0
        for j in range(3):
            lines += patch(
                0.058,
                -0.004 + j * 0.004 - (X - 0.055) * (0.45 - j * 0.27),
                0.011,
                0.0011,
            )
            lines += patch(
                0, 0.044 + 0.009 * j + 0.003 * np.sin(x * 63 + i), 0.042, 0.0011
            )
        skin *= 1 - (0.105 * lines)[..., None]
    if i in (1, 3, 5, 7):
        beard = soft((-y - 0.03 + 0.023 * soft((X - 0.03) / 0.035)) / 0.042) * (
            1 - lips
        )
        skin *= 1 - (beard * (0.12 + 0.05 * grain(1)))[..., None]
    skin -= (
        brow[..., None] * np.clip(8 + 9 * np.sin(x * 1440 - y * 300), 0, 17)[..., None]
    )
    rgb += (skin - rgb) * face[..., None]
    # New cheek planes, jaw outline, nasal bridge and chin. Keep the eye ring in place.
    P = pos.copy()
    x, y, z = P.T
    y = y - iy
    X = np.abs(x)
    face = soft((z - 0.038) / 0.048) * soft((y + 0.136) / 0.036)
    cheek = patch(0.048, -0.034, 0.025, 0.02)
    tip = patch(0, -0.029, 0.013, 0.014)
    jaw = patch(0.045, -0.073, 0.031, 0.029)
    P[:, 0] += (
        face
        * np.sign(x)
        * (
            cheek * [0.004, 0.003, -0.002, 0.005, -0.003, 0.003, 0.004, 0.005][i - 1]
            + jaw * [0.005, -0.004, 0.003, -0.005, 0.006, 0.003, 0.004, -0.004][i - 1]
        )
    )
    P[:, 2] += face * (
        tip * [0.003, -0.002, 0.005, -0.002, 0.004, 0.002, 0.003, 0.001][i - 1]
        + 0.0035 * cheek
        + 0.003 * patch(0, -0.094, 0.029, 0.018)
        + 0.002 * patch(0.033, 0.019, 0.02, 0.012)
    )
    normals = get(a["NORMAL"])

    def normal(Q):
        t = get(m["indices"]).reshape(-1, 3)
        a0, a1, a2 = Q[t].transpose(1, 0, 2)
        N = np.zeros_like(Q)
        np.add.at(N, t.ravel(), np.repeat(np.cross(a1 - a0, a2 - a0), 3, axis=0))
        return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-8)

    N = normals + normal(P) - normal(pos)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-8)
    base = bytearray(B)
    for key, Q in [("POSITION", P), ("NORMAL", N)]:
        av = g["accessors"][a[key]]
        start = g["bufferViews"][av["bufferView"]]["byteOffset"]
        base[start : start + Q.nbytes] = Q.tobytes()
        if key == "POSITION":
            av.update(min=Q.min(0).tolist(), max=Q.max(0).tolist())
    # Repack the GLB with four-byte aligned views.
    dest = bytearray()
    for view in g["bufferViews"]:
        before = view["byteOffset"]
        data = base[before : before + view["byteLength"]]
        if view is v:
            buf = io.BytesIO()
            Image.fromarray(np.uint8(rgb.clip(0, 255))).save(
                buf, "JPEG", quality=93, optimize=True, subsampling=0
            )
            data = buf.getvalue()
        view.update(byteOffset=len(dest), byteLength=len(data))
        dest += data
        dest += bytes(-len(dest) % 4)
    g["buffers"][0]["byteLength"] = len(dest)
    g["asset"]["generator"] = "City Swing Ensemble 2.5.1"
    js = json.dumps(g, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    out = (
        struct.pack("<4sIII4s", b"glTF", 2, 28 + len(js) + len(dest), len(js), b"JSON")
        + js
        + struct.pack("<I4s", len(dest), b"BIN\0")
        + dest
    )
    print(f, len(out))
    Path(f).write_bytes(out)
