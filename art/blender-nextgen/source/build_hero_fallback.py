# Eigener, vereinfachter Ersatz fuer den Helden (Visual-Update 1.1, Lizenz-Schritt).
# Ersetzt im Integrationszweig den bisherigen Rueckfall assets/hero.glb (Herkunft: Sketchfab-Fanmodell,
# Lizenz ungeklaert). Grundlage ist ausschliesslich das eigene Web-Hero-v2-Netz: dasselbe Skelett
# (WebHero2_Rig, Mixamo-Knochennamen), reduziert auf ~5k Dreiecke, Texturen auf 512 px.
# Laeuft in derselben Sitzung nach build_hero_v2*.py (Szene "Hero2").
import bpy, os, json
S = r"C:\Users\Salma\Projects\City-Swing-Blender\art\blender-nextgen"
exec(open(S + r"\source\export_tools.py").read())
win = bpy.context.window
sc = bpy.data.scenes["Hero2"]; win.scene = sc; VL = sc.view_layers[0]
rig = bpy.data.objects["WebHero2_Rig"]; body = bpy.data.objects["WebHero2_Body"]
for o in list(bpy.data.objects):
    if o.name.startswith("WebHero2_Ersatz"): bpy.data.objects.remove(o, do_unlink=True)
for pb in rig.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
rig.animation_data_create(); rig.animation_data.action = None
lo = body.copy(); lo.data = body.data.copy(); lo.name = "WebHero2_Ersatz"; lo.data.name = "WebHero2_Ersatz"
sc.collection.objects.link(lo)
# Decimate VOR dem Armature-Modifier (Gewichte werden mit reduziert)
arm = [m for m in lo.modifiers if m.type == 'ARMATURE']
dec = lo.modifiers.new("Ersatz_Decimate", 'DECIMATE')
tris0 = sum(len(p.vertices) - 2 for p in lo.data.polygons)
ZIEL = 5000
dec.ratio = min(1.0, ZIEL / max(1, tris0)); dec.use_collapse_triangulate = True
while lo.modifiers[0] != dec:
    with bpy.context.temp_override(object=lo):
        bpy.ops.object.modifier_move_up(modifier=dec.name)
# eigene Materialkopien mit 512-px-Texturen
kopien = {}
for i, m in enumerate(lo.data.materials):
    if m is None: continue
    mk = m.copy(); mk.name = m.name + "_Ersatz"
    if mk.node_tree:
        for n in mk.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image:
                key = n.image.name
                if key not in kopien:
                    im = n.image.copy(); im.name = key + "_512"
                    if max(im.size) > 512: im.scale(512, 512)
                    kopien[key] = im
                n.image = kopien[key]
    lo.data.materials[i] = mk
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get(); e = lo.evaluated_get(dg); me = e.to_mesh()
me.calc_loop_triangles(); tris = len(me.loop_triangles); e.to_mesh_clear()
out = S + r"\exports\webhero-ersatz.glb"
deselect_all()
body.hide_set(True); body.hide_render = True
try:
    with bpy.context.temp_override(window=win, scene=sc, view_layer=VL):
        for o in (rig, lo): o.select_set(True, view_layer=VL)
        bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, use_active_scene=True,
            export_animations=False, export_def_bones=False, export_leaf_bone=False, export_skins=True,
            export_influence_nb=4, export_yup=True, export_apply=True, export_materials='EXPORT',
            export_image_format='JPEG', export_image_quality=80)
finally:
    body.hide_set(False); body.hide_render = False
    deselect_all()
rep = {"quelle": "WebHero2_Body (eigenes Netz), Skelett WebHero2_Rig", "dreieckeVorher": tris0, "dreiecke": tris,
       "ratio": round(dec.ratio, 4), "materialien": [m.name for m in lo.data.materials if m],
       "texturen": {k: list(v.size) for k, v in kopien.items()}, "bytes": os.path.getsize(out)}
bpy.data.objects.remove(lo, do_unlink=True)
json.dump(rep, open(S + r"\reports\hero-ersatz-blender.json", "w"), indent=1)
result = rep
