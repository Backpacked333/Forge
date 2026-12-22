"""Trees for the ridge, as flat cards that still take light.
Each tree is a scanned CC0 model seen from the side: one picture holds its
colour and outline, a second the way each leaf faces.
python models/ridge_trees.py <folder with the downloaded .blend files>"""
from kit import *
from PIL import Image
src = sys.argv[1]; CELL = 384; cells = []; tmp = os.path.join(src, 'cards'); os.makedirs(tmp, exist_ok=True)
WANT = [('fir_sapling_medium', 'fir_sapling_medium_a_LOD0', 0), ('fir_sapling_medium', 'fir_sapling_medium_b_LOD0', 40), ('fir_sapling_medium', 'fir_sapling_medium_c_LOD0', 0), ('fir_sapling_medium', 'fir_sapling_medium_a_LOD0', 90),
        ('tree_small_02', 'tree_small_02_LOD0', 0), ('tree_small_02', 'tree_small_02_LOD0', 90), ('jacaranda_tree', 'jacaranda_tree_LOD1', 0), ('jacaranda_tree', 'jacaranda_tree_LOD1', 90)]
def flat(m, what):
    nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output)
    if not b: return
    e = nt.nodes.new('ShaderNodeEmission'); t = nt.nodes.new('ShaderNodeBsdfTransparent'); mix = nt.nodes.new('ShaderNodeMixShader')
    al = b.inputs['Alpha']; mix.inputs[0].default_value = al.default_value
    if al.links: nt.links.new(al.links[0].from_socket, mix.inputs[0])
    if what == 'colour':
        c = b.inputs['Base Color']; e.inputs[0].default_value = c.default_value
        if c.links: nt.links.new(c.links[0].from_socket, e.inputs[0])
    else:
        g = nt.nodes.new('ShaderNodeNewGeometry'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Normal'], s.inputs[0]); j = nt.nodes.new('ShaderNodeCombineXYZ')
        for i, (k, sg) in enumerate(((0, 1), (2, 1), (1, -1))):
            q = nt.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = .5 * sg; q.inputs[2].default_value = .5; nt.links.new(s.outputs[k], q.inputs[0]); nt.links.new(q.outputs[0], j.inputs[i])
        nt.links.new(j.outputs[0], e.inputs[0])
    nt.links.new(t.outputs[0], mix.inputs[1]); nt.links.new(e.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], out.inputs['Surface'])
for i, (f, name, turn) in enumerate(WANT):
    for what in ('colour', 'normal'):
        path = f'{tmp}/{i}-{what}.png'
        if os.path.exists(path): continue
        bpy.ops.wm.open_mainfile(filepath=f'{src}/{f}/{f}.blend')
        for o in bpy.data.objects: o.hide_render = o.name != name
        o = bpy.data.objects[name]; o.hide_render = False; o.location = (0, 0, 0); o.rotation_euler = (0, 0, math.radians(turn))
        if o.name not in bpy.context.scene.objects: bpy.context.scene.collection.objects.link(o)
        for c in bpy.data.collections: c.hide_render = False
        def walk(l):
            l.exclude = False; l.hide_viewport = False
            for k in l.children: walk(k)
        walk(bpy.context.view_layer.layer_collection)
        for sl in o.material_slots: flat(sl.material, what)
        bpy.context.view_layer.update(); bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; H = max(v.z for v in bb) * 1.03; w = max(max(abs(v.x) for v in bb) * 2.05, H)
        if what == 'colour': cells.append((name, round(H, 2), round(w, 2)))
        s = cycles(48, 2); s.cycles.use_denoising = False; s.cycles.transparent_max_bounces = 24; s.render.film_transparent = True
        cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(w, H); q = bpy.data.objects.new('c', cam); s.collection.objects.link(q); q.location = (0, -60, max(w, H) / 2); q.rotation_euler = (math.pi / 2, 0, 0); s.camera = q
        s.render.resolution_x = s.render.resolution_y = CELL; s.render.resolution_percentage = 100; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard' if what == 'colour' else 'Raw'; s.view_settings.look = 'None'; s.view_settings.exposure = 0; s.view_settings.gamma = 1; s.render.filepath = path
        bpy.ops.render.render(write_still=True); print('card', i, what, H, w, flush=True)
def spread(a, k=24):
    """Push colour out past the edge of each leaf, so mipmaps don't pick up black."""
    c, m = a[..., :3].astype('f4'), (a[..., 3:] > 40).astype('f4'); c = c * m
    for _ in range(k):
        n = sum(np.roll(m, s, ax) for s, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1))); q = sum(np.roll(c * m, s, ax) for s, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)))
        new = (m == 0) & (n > 0); c = np.where(new, q / np.maximum(n, 1), c); m = np.where(new, 1, m)
    return np.where(m > 0, c, (c * m).sum((0, 1)) / max(1, m.sum()))
sheet, face = Image.new('RGBA', (CELL * 4, CELL * 2)), Image.new('RGB', (CELL * 4, CELL * 2), (128, 160, 255))
for i in range(8):
    a, n = np.array(Image.open(f'{tmp}/{i}-colour.png').convert('RGBA')), np.array(Image.open(f'{tmp}/{i}-normal.png').convert('RGBA')); at = (i % 4 * CELL, i // 4 * CELL)
    q = a[..., :3].astype('f4'); v = q.max(-1)
    if i > 5: # These leaves lost their colour on the way in. Give them back an olive green, lit by the way they face.
        leaf = v < 46; q[leaf] = (np.array([74, 88, 34]) * (.62 + .5 * (n[..., 1:2] / 255.) + .25 * np.random.default_rng(i).random(v.shape)[..., None]))[leaf]
    q *= np.minimum(1, 150 / np.maximum(q.max(-1), 1))[..., None]; a = np.dstack([q, a[..., 3:]])
    rgb = np.dstack([spread(a), a[..., 3:]]).clip(0, 255).astype('u1'); sheet.paste(Image.fromarray(rgb, 'RGBA'), at); face.paste(Image.fromarray(spread(np.dstack([n[..., :3], a[..., 3:]])).clip(0, 255).astype('u1')), at)
sheet.save(OUT + '/ridge-trees.webp', quality=82, method=6, exact=True); face.resize((CELL * 2, CELL)).save(OUT + '/ridge-trees-face.webp', quality=80, method=6); print(cells)
