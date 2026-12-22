"""An old machine hall with tall windows down one side, for the floor of 400 vises.
The sun itself is left out of the baked light, because the page moves things in it."""
from kit import *
fresh(); rnd = np.random.default_rng(11)
X0, X1, Y0, Y1, H = -6.5, 7., -8.5, 8.5, 7.4   # Blender y is the page's -z
B, W = [], []
def b(size, at, m, r=.006, seg=1, rot=(0, 0, 0), to=B): to.append(box(size, at, m, r, seg, rot)); return to[-1]
floor = box((X1 - X0 + .6, Y1 - Y0 + .6, .2), ((X0 + X1) / 2, 0, -.1), 'concrete', 0)
# Left wall: brick below, five steel windows above. Piers between them.
win = [(-5.1 + i * 2.75, 2.35) for i in range(5)]; z0, z1 = .95, 5.6
b((.36, Y1 - Y0, z0), (X0 - .18, 0, z0 / 2), 'concrete'); b((.36, Y1 - Y0, H - z1), (X0 - .18, 0, (z1 + H) / 2), 'concrete'); b((.5, Y1 - Y0, .07), (X0 - .12, 0, z0 + .02), 'concrete', .01)
edges = [Y0] + [v for c, w in win for v in (c - w / 2, c + w / 2)] + [Y1]
for a, c in zip(edges[::2], edges[1::2]): b((.36, c - a, z1 - z0), (X0 - .18, (a + c) / 2, (z0 + z1) / 2), 'concrete'); b((.14, .34, H), (X0 + .07, (a + c) / 2, H / 2), 'charcoal', .01)
for c, w in win:
    for i in range(6): b((.05, .035 if i in (0, 3, 5) else .022, z1 - z0), (X0 - .12, c - w / 2 + w * i / 5, (z0 + z1) / 2), 'charcoal', .003)
    for i in range(8): b((.05, w, .035 if i in (0, 5, 7) else .022), (X0 - .12, c, z0 + (z1 - z0) * i / 7), 'charcoal', .003)
    b((.012, .03, .5), (X0 - .06, c + .06, z0 + 1.1), 'steel', .003); b((.16, w * .8, .5), (X0 + .13, c, .42), 'paint', .02, 2)
    for i in range(14): b((.17, .012, .44), (X0 + .13, c - w * .37 + i * w * .74 / 13, .42), 'paint', .004)
# Back wall with columns, a sliding door, pipes, a bench and shelves.
b((X1 - X0, .36, H), ((X0 + X1) / 2, Y1 + .18, H / 2), 'concrete'); b((X1 - X0, .05, 1.25), ((X0 + X1) / 2, Y1 - .02, .625), 'charcoal', .004)
for x in np.linspace(X0 + .1, X1 - .1, 6): b((.3, .16, H), (x, Y1 - .08, H / 2), 'charcoal', .012); b((.34, .02, H), (x, Y1 - .17, H / 2), 'charcoal', .006)
b((3., .09, 3.6), (1.9, Y1 - .16, 1.8), 'charcoal', .01); b((6.4, .1, .12), (2.6, Y1 - .16, 3.72), 'steel', .01)
for i in range(9): b((.03, .03, 3.5), (.5 + i * .35, Y1 - .215, 1.8), 'charcoal', .004)
for z, r in ((5.2, .07), (4.95, .045), (4.82, .03)): B.append(cyl(r, X1 - X0 - .4, (X0 + .2, Y1 - .34, z), 'paint' if r > .05 else 'steel', .002, 20, (0, 90, 0)))
for x in (-5.2, -2.9, 5.2): # Shelves of crates and bar stock.
    for z in (.12, .72, 1.32, 1.92): b((1.7, .55, .035), (x, Y1 - .55, z), 'steel', .004)
    for sx in (-.84, .84):
        for sy in (-.26, .26): b((.045, .045, 2.2), (x + sx, Y1 - .55 + sy, 1.1), 'blue', .004)
    for z in (.14, .74, 1.34):
        for i in range(4):
            if rnd.random() < .86: b((.3 + rnd.uniform(0, .08), .4, rnd.uniform(.16, .42)), (x - .62 + i * .41, Y1 - .55, z + .15), ['card', 'dark', 'yellow', 'card', 'steel'][rnd.integers(5)], .008, 1, (0, 0, rnd.uniform(-5, 5)))
for z in (.0, .18, .36): # A stack of bar on trestles by the right wall.
    for i in range(7): b((.08, 5., .08), (X1 - .5 - i * .12, 3.2 + rnd.uniform(-.1, .1), .5 + z), 'alu', .002)
for y in (1.4, 3.2, 5.): b((1.1, .1, .45), (X1 - .85, y, .22), 'wood', .006)
b((.36, Y1 - Y0, H), (X1 + .18, 0, H / 2), 'concrete'); b((.05, Y1 - Y0, 1.25), (X1 - .02, 0, .625), 'charcoal', .004)
for y in edges[::2]: b((.14, .3, H), (X1 - .07, y, H / 2), 'charcoal', .01)
b((X1 - X0, .36, H), ((X0 + X1) / 2, Y0 - .18, H / 2), 'concrete')
# Roof: trusses and boards.
b((X1 - X0 + .6, Y1 - Y0 + .6, .1), ((X0 + X1) / 2, 0, H + .75), 'wood', 0)
for y in np.linspace(Y0 + 1, Y1 - .6, 6):
    b((X1 - X0, .12, .16), (.25, y, H - .5), 'charcoal', .008); b((X1 - X0, .12, .16), (.25, y, H + .55), 'charcoal', .008)
    for i in range(10): b((.06, .06, 1.6), (X0 + .7 + i * 1.38, y, H + .02), 'charcoal', .004, 1, (0, 48 * (1 if i % 2 else -1), 0))
hall = join(B + [floor], 'hall')
day = join([box((.01, w + .1, z1 - z0 + .1), (X0 - .5, c, (z0 + z1) / 2), 'day', 0) for c, w in win], 'day')
day.visible_shadow = False; day.visible_diffuse = False
SURFACE['day'] = ((.6, .6, .6), 0, 1); glow('day', 7, (1, .9, .78)); sky(color=(.004, .005, .006))
for c, w in win: area((z1 - z0 - .1, w - .1), (X0 + .02, c, (z0 + z1) / 2), (0, -90, 0), 70, (.8, .9, 1))
s = bpy.data.lights.new('sun', 'SUN'); s.energy = 9; s.angle = math.radians(1.2); s.color = (1, .82, .62); sun = bpy.data.objects.new('sun', s); bpy.context.collection.objects.link(sun)
to = Vector((-.86, .36, .36)).normalized(); sun.rotation_euler = to.to_track_quat('Z', 'Y').to_euler()
# Dark lumps stand in for the vises, so the light that bounces off the floor is right.
lumps = join([box((.12, .22, .09), ((i - 9.5) * .26, (j - 9.5) * .34, .045), 'steel', 0) for i in range(20) for j in range(20)], 'lumps')
if 'look' in sys.argv:
    shot('/tmp/forge/hold/hall1.png', (.4, -7.2, 5.4), (.2, .2, .2), 26, (1000, 560), 24, exposure=.6); shot('/tmp/forge/hold/hall2.png', (1.5, -3.9, .35), (-.8, 4, .8), 24, (1000, 560), 24, exposure=.6)
else:
    size = 2048 if 'final' in sys.argv else 1024
    panorama(OUT + '/holdfloor.hdr', (.2, 0, .5), 512, 128)
    full = lightmap(hall, OUT + '/holdfloor-light.webp', size, 192)
    for o in bpy.context.scene.objects:
        if o.type == 'LIGHT' and o.name != 'sun': o.hide_render = True
    img = bpy.data.images.new('sunonly', size, size, float_buffer=True, alpha=False)
    for sl in hall.material_slots: nt = sl.material.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n
    k = bpy.context.scene.render.bake; k.use_pass_direct = True; k.use_pass_indirect = False; k.use_pass_color = False; bpy.context.scene.cycles.samples = 64
    for q in bpy.context.selected_objects: q.select_set(False)
    hall.select_set(True); bpy.context.view_layer.objects.active = hall; bpy.ops.object.bake(type='DIFFUSE')
    px = np.empty(size * size * 4, 'f4'); img.pixels.foreach_get(px); px = px.reshape(size, size, 4)[::-1, :, :3]
    left = np.clip(full - px, 0, None); print('light', full.mean(), px.mean(), left.mean(), np.percentile(left, 99)); save_light(left, OUT + '/holdfloor-light.webp')
    bpy.data.objects.remove(lumps); export(OUT + '/holdfloor.glb')
