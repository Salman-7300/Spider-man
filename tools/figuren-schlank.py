#!/usr/bin/env python3
"""Macht die Figurendateien in assets/ kleiner, ohne dass man es sieht.

Bilder: hoechstens 1024 Pixel, als WebP (Durchsichtigkeit bleibt).
Netze:  Teile ueber --dreiecke werden mit tools/netz-schlank.mjs vereinfacht
        (nur die Dreiecksliste, Ecken und Knochengewichte bleiben).

    python3 tools/figuren-schlank.py assets/civilian2.glb [...]
"""
import io, json, struct, sys
from PIL import Image

def lies(p):
    d = open(p, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]
    return json.loads(d[20:20 + n]), d[28 + n:]

def schreibe(p, j, teile):
    b = b''; v = j['bufferViews']
    for i, t in enumerate(teile):
        b += b'\0' * (-len(b) % 4); v[i]['byteOffset'] = len(b); v[i]['byteLength'] = len(t); b += t
    b += b'\0' * (-len(b) % 4); j['buffers'] = [{'byteLength': len(b)}]
    s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
    open(p, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(b)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(b), 0x004E4942) + b)

for p in sys.argv[1:]:
    j, b = lies(p); alt = len(b)
    teile = [b[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
    normal = {j['textures'][m['normalTexture']['index']]['source'] for m in j.get('materials', []) if 'normalTexture' in m}
    for i, im in enumerate(j.get('images', [])):
        roh = teile[im['bufferView']]; q = Image.open(io.BytesIO(roh))
        if q.format == 'WEBP' and max(q.size) <= 1024: continue
        durch = q.mode in ('RGBA', 'LA') or 'transparency' in q.info
        q = q.convert('RGBA' if durch else 'RGB')
        if durch and q.getchannel('A').getextrema()[0] == 255: q = q.convert('RGB')
        if max(q.size) > 1024: q.thumbnail((1024, 1024), Image.LANCZOS)
        o = io.BytesIO(); q.save(o, 'WEBP', quality=92 if i in normal else 86, method=6, exact=True)
        if len(o.getvalue()) < len(roh): teile[im['bufferView']] = o.getvalue(); im['mimeType'] = 'image/webp'
    schreibe(p, j, teile); print(p, alt // 1024, '->', len(open(p, 'rb').read()) // 1024, 'KB')
