"""blender -b -t 2 -P tools/spannung-blender.py
Die drei Bézier-Spuren der Belastung als stückweise kubische Kurven exportieren.
Einheiten in Sekunden und normierter Kraft. Der Browser wertet sie zur
Filmzeit aus. Die Hand- und Fußkontakte löst anschließend das jeweilige Rig.
"""
import bpy
import json
from pathlib import Path

spuren = {
    # Trägheit, Aufprall, Abfedern und zweiter Schub
    "anprall": [(20.48,0),(20.94,.04),(21.105,1),(21.3,.46),(21.46,.60),
                (21.79,.16),(21.99,.41),(22.33,.06),(22.7,.26),(26,.1),
                (31.7,.24),(33,.49),(39,.18),(46,.12),(49.87,.53),
                (50.36,.19),(51.2,.6),(51.86,.13),(52.52,.38),(53.6,.02)],
    # Abstützen vor dem nächsten Schuss. Der Faden zieht erst am Anker.
    "seilzug": [(23.7,0),(24.43,0),(24.59,.23),(24.71,.11),(25.08,.44),
                (25.38,.13),(25.83,.41),(25.96,.29),(26.33,.66),(26.64,.21),
                (27.06,.54),(27.17,.38),(27.55,1),(27.82,.70),(28.18,.88),
                (28.86,.54),(29.29,.97),(29.63,.69),(30.21,.84),(31.6,.61),
                (35,.75),(38.4,.51),(44,.70),(49.77,.57),(51.24,.92),
                (52.22,.55),(52.68,.78),(53.12,0)],
    # Knie beugen sich unter der ersten Last. Zweiter Kraftakt trägt den Träger.
    "stemmen": [(42.3,.2),(43.32,.53),(43.69,.67),(43.96,.14),(44.17,.26),
                (44.43,.04),(44.74,.56),(45.06,.75),(45.39,.51),(45.52,.41),
                (46.02,.79),(46.23,.74),(46.89,1),(47.08,.86),(47.44,.98),
                (50.12,.97),(50.5,.67),(51.05,.94),(51.4,.72),(52.34,.98),(54,.94)]
}

def export(name, keys):
    action = bpy.data.actions.new(name)
    curve = action.fcurves.new(data_path='["last"]')
    for t, w in keys:
        k = curve.keyframe_points.insert(t*60, w, options={'FAST'})
        k.interpolation = 'BEZIER'
        k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
    curve.update()
    # Gleiche zeitliche Drittel garantieren eine lineare Zeitachse der Kurve.
    pts = curve.keyframe_points
    handles = [(k.handle_left.copy(), k.handle_right.copy()) for k in pts]
    result = []
    for i, (t, w) in enumerate(keys):
        left, right = handles[i]
        m = (right.y - left.y) / (right.x - left.x)
        k = pts[i]
        k.handle_left_type = k.handle_right_type = 'FREE'
        u = 20 * (t - keys[max(i-1, 0)][0])
        v = 20 * (keys[min(i+1, len(keys)-1)][0] - t)
        k.handle_left = (60*t-u, w-m*u)
        k.handle_right = (60*t+v, w+m*v)
        result.append([t, w, round(w-m*u, 5), round(w+m*v, 5)])
    curve.update()
    return result

path = Path(__file__).resolve().parents[1] / 'introbuch.js'
s = path.read_text()
a, b = '// BEGINN KRAFTKURVEN', '// ENDE KRAFTKURVEN'
assert s.count(a) == s.count(b) == 1
rows = [f"    const {name} = kraftSpur(" + json.dumps(export(name, keys),separators=(',',':')) + ");" for name, keys in spuren.items()]
path.write_text(s.split(a)[0] + a + '\n' + '\n'.join(rows) + '\n    ' + b + s.split(b)[1])
