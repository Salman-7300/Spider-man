"""Alle 32 leeren Raeume (256 x 128) an die Helligkeit der vollen angleichen: assets/raeume314-leer.webp, 1024 x 1024, Reihenfolge wie im Raum-Atlas.
Aufruf: python3 leeratlas314.py <volle raeume> <leere raeume> <projektordner>"""
import sys, os, numpy as np
from PIL import Image
V, L, P = sys.argv[1:4]
n = ['deli','pizza','jazz','markt','kaffee','diner','platten','buecher','blumen','friseur','mode','technik','bar'] + ['empfang%d' % i for i in range(3)] + ['buero%d' % i for i in range(8)] + ['wohn%d' % i for i in range(8)]
alt = Image.open(os.path.join(P, 'assets/laeden313-leer.webp')).convert('RGB'); W = Image.new('RGB', (1024, 1024)); g = (256, 128)
lies = lambda p, f: np.asarray(Image.open(p).resize(g, f)).astype(float)
for i, a in enumerate(n):
    ort = (i % 4 * 256, i // 4 * 128)
    if i < 12: W.paste(alt.crop((i % 4 * 512, i // 4 * 256, i % 4 * 512 + 512, i // 4 * 256 + 256)).resize(g, Image.LANCZOS), ort); continue
    f = np.asarray(Image.open(f'{V}/{a}.png').convert('RGB').resize(g, Image.LANCZOS)).astype(float); l = np.asarray(Image.open(f'{L}/{a}.png').convert('RGB').resize(g, Image.LANCZOS)).astype(float)
    t, tl = lies(f'{V}/{a}-t.png', Image.NEAREST), lies(f'{L}/{a}-t.png', Image.NEAREST); t = t if t.ndim == 2 else t[..., 0]; tl = tl if tl.ndim == 2 else tl[..., 0]; m = np.abs(t - tl) < 400
    y, x = np.mgrid[0:128, 0:256]; u = (x + .5) / 256 - .5; h = .5 - (y + .5) / 128; fl = np.where(tl >= tl.max() - 300, 0, np.where(np.abs(u) > np.abs(h), np.where(u < 0, 1, 2), np.where(h < 0, 3, 4))); aus = l.copy(); k = []
    for q in range(5):
        s = m & (fl == q); w = np.clip((np.median(f[s], 0) + 2) / (np.median(l[s], 0) + 2), .4, 1.8) if s.sum() > 90 else np.ones(3); aus[fl == q] = l[fl == q] * w; k.append(round(float(w.mean()), 2))
    print(a, int(m.mean() * 100), '%', k); W.paste(Image.fromarray(np.clip(aus, 0, 255).astype(np.uint8)), ort)
z = os.path.join(P, 'assets/raeume314-leer.webp'); W.save(z, quality=84, method=6); print(os.path.getsize(z)); W.save('/tmp/leer314.jpg')
