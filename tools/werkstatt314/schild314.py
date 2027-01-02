"""Ladenschilder 3.14, 2048 x 2048: Die obere Haelfte ist der Atlas aus 3.12 (werkstatt312/schilder), darunter kommt je Laden ein zweiter Name.
Alle Namen sind erfunden. Aufruf: python3 schild314.py <projektordner>"""
import re, sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
P = sys.argv[1]
q = open(os.path.join(P, 'tools/werkstatt312/schilder/schild.py'), encoding='utf8').read()
kopf = q[:q.index("B=Image.new('RGB',(2048,1024)")]; exec(kopf.replace('/mnt/skills/examples/canvas-design/canvas-fonts/', os.environ.get('SCHRIFT', '/mnt/skills/examples/canvas-design/canvas-fonts/')))
L = [('PARKSIDE DELI', 'BAGELS · SOUP · ALL NIGHT', '#1c3a5c', '#f6ecd2', 'brico', '#c9a35a'),
     ('Bella Forno', 'WOOD FIRED PIZZA', '#3c4f2c', '#f6e7bd', 'lora', '#d9b26a'),
     ('Blue Cellar', 'COCKTAILS · PIANO', '#0f2436', '#9fdcff', 'gloock', '#4aa0c9'),
     ('GREEN CORNER', 'VEGETABLES · BREAD · MILK', '#a85a20', '#fff1d4', 'big', '#f0c070'),
     ('Morning Bean', 'ROASTED IN HOUSE', '#21463f', '#f3e3c3', 'young', '#d8b98a'),
     ('ROUTE NINE', 'GRILL & SHAKES', '#8e2c28', '#fff3dc', 'erica', '#f0dfc0'),
     ('LOOP & GROOVE', 'RECORDS · TAPES', '#2a1b30', '#ff7aa6', 'black', '#e85a8a'),
     ('Paper Lantern', 'BOOKS & TEA', '#23382c', '#f0dca8', 'seri', '#c79a4a'),
     ('Wild Stem', 'FLORIST', '#dfe3d4', '#5b3a4e', 'lora', '#8aa386'),
     ('RAZOR & CO', 'BARBERSHOP', '#5a1e1c', '#f2e6cc', 'cond', '#e8d9b8'),
     ('FADEN', 'TAILORED GOODS', '#b9ab95', '#26221e', 'light', '#3a3530'),
     ('BYTE BENCH', 'SCREENS · BATTERIES', '#262a31', '#ffb648', 'tek', '#ffb03a')]
for k, v in list(SC.items()):
    if not os.path.exists(v): print('Schrift fehlt', k, v); SC[k] = SC['black']
exec(q[q.index('def passt('):q.index('for i,(n,u,bg,fg,f,ra)')])
B = Image.new('RGB', (2048, 2048), '#ffffff'); B.paste(Image.open(os.path.join(P, 'assets/laeden312.webp')).convert('RGB'), (0, 0))
s = q[q.index('for i,(n,u,bg,fg,f,ra)'):q.index('# Zeile 7 und 8')].replace('(i//2)*128', '1024+(i//2)*128').replace('RandomState(i)', 'RandomState(i+40)'); exec(s)
z = os.path.join(P, 'assets/laeden314.webp'); B.save(z, quality=88, method=6); print(os.path.getsize(z)); B.crop((0, 1024, 2048, 1792)).resize((1024, 384)).save('/tmp/schild314.jpg')
