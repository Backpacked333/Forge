"""The workshop behind the model, as two pictures: one lit by its own lamps, one by the
window alone, so the page can let nights pass outside.   python models/cells_back.py [lamps|window]
Metres; the bench top is z = 0 and y points away. The furniture is from Poly Haven (CC0)."""
from kit import *
from clean import clean
S3 = '/tmp/claude-0/s/183803141104/scratchpad/cx/'; X0, X1, Z0, Z1, BACK = -1.62, 1.62, -.10, 1.18, 1.30; EYE = (-.12, -.95, .44)
def prop(n, at, h, turn=0, tilt=(0, 0)):
    """Fetch a thing, make it h metres tall, stand it at a place."""
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=S3 + 'props/%s/%s.gltf' % (n, n)); new = [o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update()
    P = [o.matrix_world @ Vector(c) for o in new if o.type == 'MESH' for c in o.bound_box]; lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]); e = bpy.data.objects.new(n, None); bpy.context.collection.objects.link(e); k = h / (hi.z - lo.z)
    for o in new:
        if o.parent is None: w = o.matrix_world.copy(); o.parent = e; o.matrix_world = Matrix.Translation(-Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))) @ w
    e.scale = (k,) * 3; e.location = at; e.rotation_euler = (math.radians(tilt[0]), math.radians(tilt[1]), math.radians(turn)); return e
def flat(name, c, r=.6, m=0):
    SURFACE[name] = (c, m, r); return name
def emit(name, color, k):
    m = mat(name); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = k; return name
def room(which):
    fresh(); W = which == 'window'; wall = flat('wallp', (.17, .19, .20), .9); dark = flat('counter', (.055, .040, .030), .45); frame = flat('sash', (.42, .43, .42), .5); steel = 'steel'; wood = flat('shelfw', (.20, .115, .055), .6); peg = flat('peg', (.115, .13, .135), .8)
    wx0, wx1, wz0, wz1 = -.72, .50, .13, 1.45   # the window
    for a, c in (((wx0 + 3) , (-3 + wx0) / 2), (3 - wx1, (3 + wx1) / 2)): box((a, .1, 3), (c, BACK + .05, .6), wall, 0)
    box((wx1 - wx0, .1, 1.1), ((wx0 + wx1) / 2, BACK + .05, wz0 - .55), wall, 0); box((wx1 - wx0 + .14, .16, .035), ((wx0 + wx1) / 2, BACK - .04, wz0 - .01), frame, .004)
    for i in range(5): box((.042 if i in (0, 4) else .020, .05, 1.4), (wx0 + (wx1 - wx0) * i / 4, BACK + .03, wz0 + .68), frame, .003)
    for i in range(4): box((wx1 - wx0, .05, .045 if i == 0 else .020), ((wx0 + wx1) / 2, BACK + .03, wz0 + .02 + i * .34), frame, .003)
    # Outside: sky, roofs across the street, their lamps.
    sk = box((9, .02, 5), (0, 6, 1.9), emit('skyp', (1, 1, 1), .55 if W else 0), 0); nt = mat('skyp').node_tree
    if W: g = nt.nodes.new('ShaderNodeTexGradient'); c = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[1] = math.radians(90); mp.inputs['Location'].default_value[0] = .55; mp.inputs['Scale'].default_value = (1, 1, .45); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = 1.4; r.inputs['To Max'].default_value = .5; nt.links.new(c.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], g.inputs['Vector']); nt.links.new(g.outputs['Color'], r.inputs['Value']); nt.links.new(r.outputs['Result'], nt.nodes['Principled BSDF'].inputs['Emission Strength'])
    roof = flat('roofs', (.012, .013, .015), .9); g = np.random.default_rng(4); x = -4.2
    while x < 4.2: w = g.uniform(.5, 1.2); h = g.uniform(.35, .95); box((w, .3, h + 1), (x + w / 2, 5.4, -.5 + h / 2 + .02), roof, 0); prism([(-w / 2, 0), (w / 2, 0), (0, w * .28)], .3, (x + w / 2, 5.55, h), roof, 0, 1, (90, 0, 0)); x += w * g.uniform(.95, 1.2)
    if not W:
        warm = emit('town', (1, .62, .28), 34)
        for i in range(17): box((.045, .01, .055), (g.uniform(-2.6, 2.2), 5.2, g.uniform(-.05, .75)), warm if i % 4 else emit('townc', (.7, .9, 1), 26), 0)
    # The back counter with what lives on it, and the walls to each side.
    box((4, .62, .05), (0, .98, -.026), dark, .004); box((4, .02, .8), (0, .69, -.45), dark, 0)
    prop('bench_vice_01', (-.98, .86, 0), .21, 24); prop('metal_tool_chest', (.90, 1.02, -.001), .34, -8); prop('industrial_microscope', (-.42, 1.06, 0), .34, 200); prop('small_oil_can_01', (.30, .94, 0), .15, 30); prop('hand_plane_no4', (-.68, .84, 0), .12, 70); prop('potted_plant_04', (.12, 1.13, 0), .22, 0); prop('desk_lamp_arm_01', (.56, 1.02, 0), .50, 205); prop('can_rusted', (.42, 1.10, 0), .12, 0); prop('spray_paint_bottles_02', (-.18, 1.12, 0), .20, 10); prop('plastic_crate_01', (1.42, .98, 0), .17, 12); prop('metal_toolbox', (1.40, .99, .17), .17, 8); prop('drill_press_01', (-1.42, 1.02, 0), .74, 16)
    # Shelves on the right wall, a board of tools on the left one.
    for z in (.50, .80, 1.10):
        box((1.15, .24, .026), (1.12, BACK - .12, z), wood, .003); [box((.02, .2, .05), (x, BACK - .12, z - .035), steel, 0) for x in (.60, 1.62)]
    prop('cardboard_box_01', (.72, BACK - .13, .513), .17, 5); prop('metal_jerrycan', (.97, BACK - .13, .513), .23, 60); prop('wooden_crate_01', (1.24, BACK - .13, .513), .15, 3); prop('vintage_radio_transceiver', (1.52, BACK - .13, .513), .20, 0); prop('plastic_crate_03', (.80, BACK - .13, .813), .14, 0); prop('can_rusted', (1.05, BACK - .13, .813), .13); prop('wall_clock', (1.40, BACK - .11, .813), .22, 0)
    for i in range(9): cyl(.018 + .006 * (i % 3), .55, (1.10 + .05 * i, BACK - .02 - .012 * (i % 2), .82 + .0 * i), 'tubew' if 'tubew' in SURFACE else flat('tubew', (.62, .58, .50), .8), .001, 20, (0, 0, 0)) if i > 5 else None
    box((.80, .02, .74), (-1.22, BACK - .012, .64), peg, .004); prop('handsaw_wood', (-1.30, BACK - .04, .62), .17, 0)
    for i in range(7): lathe([(0, 0), (.014, .002), (.016, .05), (.012, .10), (.005, .105), (.0045, .22), (0, .222)], (-1.54 + i * .055, BACK - .035, .56 if i % 2 else .54), ['red', 'yellow', 'blue', 'wood', 'red', 'wood', 'teal'][i], 16, (180, 0, 0))
    for i in range(5): box((.018 + i * .004, .006, .13 + i * .02), (-1.08 + i * .05, BACK - .03, .80), steel, .001)
    # Pendant lamps: shades and bulbs that are really in the picture.
    for x, y, z in ((-1.02, .62, .86), (.98, .60, .90)):
        lathe([(.012, .13), (.03, .12), (.045, .075), (.115, .004), (.118, 0), (.112, 0), (.04, .07), (.012, .11)], (x, y, z), flat('shade', (.012, .05, .04), .35), 40, close=True); cyl(.004, 1, (x, y, z + .12), 'dark', 0, 8); q = lathe([(0, 0), (.020, .008), (.026, .028), (.018, .055), (.010, .07), (0, .07)], (x, y, z - .010), emit('bulb', (1, .62, .30), 0 if W else 85), 20)
        if not W: l = area((.10, .10), (x, y, z - .016), (0, 0, 0), 24, (1, .66, .36)); l.data.shape = 'DISK'
    if not W: l = area((.08, .08), (.50, .90, .40), (0, 24, 0), 7, (1, .70, .42)); area((1.0, .5), (.2, -1.6, 1.4), (62, 0, 0), 12, (1, .82, .62))
    else: area((wx1 - wx0, 1.3), ((wx0 + wx1) / 2, BACK - .02, .82), (-68, 0, 0), 34, (1, 1, 1)); area((1.6, .8), (0, -1.4, 1.5), (60, 0, 0), 3, (1, 1, 1))
    sky(color=(0, 0, 0))
def take(which):
    room(which); k = float(os.environ.get('SMALL', '1')); w, h = int(1536 * k), int(1536 * k * (Z1 - Z0) / (X1 - X0)); s = cycles(int(os.environ.get('RAYS', '220')), 5); s.cycles.use_denoising = False; s.cycles.sample_clamp_indirect = 3; s.cycles.sample_clamp_direct = 60
    cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(o); s.camera = o; o.location = EYE; o.rotation_euler = (math.radians(90), 0, 0); d = BACK - EYE[1]; cam.sensor_width = 36; cam.lens = 36 * d / (X1 - X0); cam.shift_x = ((X0 + X1) / 2 - EYE[0]) / (X1 - X0); cam.shift_y = ((Z0 + Z1) / 2 - EYE[2]) / (X1 - X0); cam.clip_start = .01
    cam.dof.use_dof = True; cam.dof.focus_distance = 1.02; cam.dof.aperture_fstop = cam.lens / 1000 / .046; cam.dof.aperture_blades = 9
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; p = S3 + 'back-%s.exr' % which; s.render.filepath = p; bpy.ops.render.render(write_still=True)
    i = bpy.data.images.load(p); a = np.empty(w * h * 4, 'f4'); i.pixels.foreach_get(a); px = clean(a.reshape(h, w, 4)[::-1, :, :3]); np.save(S3 + 'back-%s.npy' % which, px); print(which, np.percentile(px, (50, 90, 99, 99.9)))
    from PIL import Image
    top = 4. if which == 'lamps' else 2.; Image.fromarray((np.sqrt(np.clip(px / top, 0, 1)) * 255 + .5).astype('u1')).save(OUT + '/cells-back-%s.webp' % which, quality=86, method=6)
if __name__ == '__main__':
    for n in sys.argv[1:] or ('lamps', 'window'): take(n)
