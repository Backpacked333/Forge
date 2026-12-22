"""The old shop again, coarse and grey: one mesh for each of shell, gear and bench.
It throws the shadows and stops the dusty light, where nobody can see its corners.
python weeks_cast.py shop.glb out.glb"""
from kit import *
fresh(); bpy.ops.import_scene.gltf(filepath=sys.argv[1]); KEEP = dict(shell=.3, gear=.16, bench=.2); out = []
for n, k in KEEP.items():
    root = bpy.data.objects[n]; ms = [o for o in [root, *root.children_recursive] if o.type == 'MESH']
    for o in ms:
        M = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(M); o.matrix_world = Matrix.Identity(4)
        o.data.materials.clear(); [o.data.uv_layers.remove(u) for u in list(o.data.uv_layers)]
        for a in ('custom_normal', 'sharp_edge', 'sharp_face'):
            if a in o.data.attributes: o.data.attributes.remove(o.data.attributes[a])
    o = join(ms, 'cast_' + n) if len(ms) > 1 else ms[0]; o.name = o.data.name = 'cast_' + n
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(o.data); bm.free(); o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool))
    d = o.modifiers.new('less', 'DECIMATE'); d.ratio = k; d.use_collapse_triangulate = True; apply([o]); o.data.materials.clear(); o.data.materials.append(mat('dark')); out.append(o)
print({o.name: tris([o]) for o in out}); 
for o in bpy.context.selected_objects: o.select_set(False)
for o in out: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=sys.argv[2], export_format='GLB', use_selection=True, export_yup=True, export_normals=False, export_texcoords=False, export_materials='NONE')
