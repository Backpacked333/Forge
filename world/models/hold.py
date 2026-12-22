"""The vise you can turn by hand, and the simple one that stands on the floor 400 times.
Part zero is the origin and the jaw tops end 2.5 mm below it: a bite of 6.5 mm on a 9 mm strip.
python models/hold.py [look]"""
from kit import *
fresh()
TOP = -.0025
def text(s, size, at, rot, m='dark', depth=.00012):
    cu = bpy.data.curves.new('text', 'FONT'); cu.body = s; cu.size = size; cu.extrude = depth; cu.align_x = 'LEFT'; cu.align_y = 'CENTER'; cu.resolution_u = 3
    o = bpy.data.objects.new('text', cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    o = bpy.data.objects.new('text', me); bpy.context.collection.objects.link(o); me.materials.clear(); me.materials.append(mat(m)); return place(o, at, rot)

# One jaw, its face on y = 0 and its body towards +y. The page turns a copy round for the other.
def jaw(name, notch=False):
    W = .125; P = [(0, TOP - .0006), (.0006, TOP), (.0145, TOP), (.015, TOP - .0005), (.015, -.034), (0, -.034)]
    plate = prism(P, W, m='ground', r=.0004, seg=2, name='plate'); plate.data.transform(Matrix(((0, 0, 1, -W / 2), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    if notch: # Where a cutter ran into it: a bright slot with a round end.
        apply([plate]); t = prism([(x, y) for x, y in rounded(.042, .0104, .00519, 14, .004, .002)], .02, (0, 0, TOP - .0017), 'bright', 0); apply([t])
        b = plate.modifiers.new('cut', 'BOOLEAN'); b.object = t; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; b.material_mode = 'TRANSFER'; apply([plate]); bpy.data.objects.remove(t)
        w = plate.modifiers.new('flat', 'WEIGHTED_NORMAL'); w.keep_sharp = True; plate.data.set_sharp_from_angle(angle=math.radians(30))
    C = [(.0155, -.0085), (.0165, -.0075), (.043, -.0075), (.056, -.0165), (.057, -.018), (.057, -.034), (.0155, -.034)]
    body = prism(C, .118, m='cast', r=.0009, seg=2, name='carrier'); body.data.transform(Matrix(((0, 0, 1, -.059), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    S = [plate, body]
    # Millimetres down from the top, on both ends. The block's lower edge is the pointer.
    for s in (-1, 1):
        for k in range(1, 13): S.append(box((.00016, .0068 if k % 5 == 0 else .0036, .00022), (s * W / 2, .0068 / 2 + .0006 if k % 5 == 0 else .0036 / 2 + .0006, TOP - k * .001), 'dark', 0, name='mm'))
        for k in (5, 10): S.append(text(str(k), .0032, (s * (W / 2 + .00002), .0082 if s > 0 else .0082 + .0036, TOP - k * .001), (90, 0, 90 * s)))
    for x in (-.045, -.015, .015, .045): S.append(bolt((x, .0252, -.0098), .0042)); S.append(ring(.0044, .0052, .0004, (x, .0252, -.0078), 'oxide', .0001, 32))
    for x in (-.0592, .0592): S.append(lathe([(0, 0), (.003, 0), (.003, .0006), (0, .0006)], (x, .036, -.024), 'dark', 20, (0, 90 if x > 0 else -90, 0)))
    return join(S, name)
jaw('jaw'); jaw('jawCut', True)
join([box((.108, .006, .02), (0, 0, -.01), 'ground', .0004, 2)] + [ring(.0022, .0028, .0062, (x, .0031, -.01), 'oxide', .0001, 24, (90, 0, 0)) for x in (-.03, 0, .03)], 'parallel')
# Crank, turning about the screw's own axis. y = 0 is where it meets the vise.
K = [cyl(.0095, .012, (0, 0, 0), 'oxide', .001, 32, (90, 0, 0)), cyl(.0085, .062, (0, -.01, 0), 'ground', .0006, 40, (90, 0, 0)), ring(.0085, .0125, .007, (0, -.05, 0), 'oxide', .0008, 40, (90, 0, 0))]
arm = prism([(.0125 * math.cos(a), .0125 * math.sin(a)) for a in np.linspace(math.pi, math.tau, 14)] + [(.0085 * math.cos(a) , .072 + .0085 * math.sin(a)) for a in np.linspace(0, math.pi, 14)], .0095, m='steel', r=.0014, seg=3, name='arm'); place(arm, (0, -.0585, 0), (90, 0, 0)); K.append(arm)
K += [bolt((0, -.068, 0), .0055, (90, 0, 0)), lathe([(0, 0), (.0042, 0), (.0042, .004), (.0085, .0055), (.0098, .012), (.0092, .026), (.0106, .036), (.0098, .041), (.006, .0435), (0, .044)], (0, -.0665, .072), 'plastic', 40, (90, 0, 0), 'knob', 50), cyl(.0042, .002, (0, -.1102, .072), 'steel', .0004, 24, (90, 0, 0))]
join(K, 'crank')
# The collar that shows the force, and the arrow it turns past.
join([ring(.0125, .0215, .0025, (0, -.0148, 0), 'oxide', .0006, 96, (90, 0, 0)), ring(.0125, .0215, .0025, (0, -.0397, 0), 'oxide', .0006, 96, (90, 0, 0))] + [box((.0012, .0016, .0016), (.0215 * math.cos(a), -.0411, .0215 * math.sin(a)), 'oxide', .0003, 1, (0, 0, 0)) for a in np.linspace(0, math.tau, 37)[:-1]], 'collar')
join([box((.02, .006, .012), (0, -.006, .0275), 'cast', .001), box((.009, .03, .003), (0, -.02, .0265), 'cast', .0008), prism([(-.0026, 0), (.0026, 0), (0, -.0062)], .0009, (0, -.0165, .0238), 'red', .0002)], 'arrow')

# The floor of 400 ---------------------------------------------------------
def light_box(size, at, m, r=.0015): return box(size, at, m, r, 1)
join([light_box((.118, .216, .036), (0, 0, -.054), 'ground', .0022), light_box((.1, .21, .012), (0, 0, -.031), 'steel', .001), light_box((.125, .015, .0305), (0, .0535, -.0178), 'ground', .0008), light_box((.125, .015, .0305), (0, -.0535, -.0178), 'ground', .0008)], 'viseA')
join([light_box((.118, .04, .026), (0, .082, -.0205), 'cast', .0035), light_box((.118, .04, .026), (0, -.082, -.0205), 'cast', .0035), lathe([(.0215, 0), (.0215, .028), (.0085, .028), (.0085, .05), (0, .05)], (0, -.108, -.05), 'cast', 12, (90, 0, 0)), light_box((.016, .01, .085), (0, -.161, -.02), 'cast', .002), lathe([(0, 0), (.009, 0), (.0105, .036), (0, .036)], (0, -.165, .02), 'cast', 8, (90, 0, 0))], 'viseB')
box((.116, .092, .038), (0, 0, .01), 'alu', .0008, 1, name='raw'); join([o for o in meshes() if o.name == 'raw'], 'raw')
holes = [(0, 0, .017)] + [(x, y, .0042) for x in (-.043, .043) for y in (-.031, .031)]
base = prism(rounded(.11, .086, .012, 3), .014, m='alu', r=0, holes=[[(q[0] + q[2] * math.cos(a), q[1] + q[2] * math.sin(a)) for a in np.linspace(0, math.tau, 21 if i == 0 else 7)[:-1]] for i, q in enumerate(holes)])
join([base, light_box((.116, .092, .0078), (0, 0, -.0051), 'alu', .0006), lathe([(.03, .0142), (.03, .018), (.027, .0182), (.027, .028), (.021, .028), (.021, .016), (.017, .0158)], (0, 0, 0), 'alu', 20, smooth=26)], 'done')
# A gantry rail with room for twenty small spindles, and one spindle.
L = 20 * .34 + .5
join([light_box((L, .05, .07), (0, 0, .035), 'charcoal', .003)] + [light_box((L, .004, .012), (0, s * .026, z), 'steel', .0008) for s in (-1, 1) for z in (.018, .052)] + [light_box((L - .1, .034, .03), (0, 0, .087), 'dark', .003)] + [light_box((.09, .12, .11), (s * (L / 2 - .03), 0, .035), 'paint', .006) for s in (-1, 1)], 'rail')
join([lathe([(0, .03), (.0095, .031), (.014, .062), (.02, .064), (.02, .078), (.024, .08), (.024, .1), (0, .1)], (0, 0, 0), 'ground', 10), lathe([(.027, .098), (.029, .1), (.029, .235), (.02, .245), (0, .245)], (0, 0, 0), 'cast', 10), light_box((.05, .03, .06), (0, .034, .19), 'cast', .003)], 'head')
lathe([(0, 0), (.005, 0), (.005, .031), (0, .031)], (0, 0, 0), 'carbide', 8, name='stub')
if 'look' in sys.argv:
    show = ('jaw', 'crank', 'collar', 'arrow', 'parallel', 'raw'); D = bpy.data.objects
    for o in list(meshes()):
        o.hide_render = o.name not in show
    D['jaw'].location.y = .046; q = D['jawCut']; q.hide_render = False; q.rotation_euler[2] = math.pi; q.location.y = -.046
    for n in ('crank', 'collar', 'arrow'): D[n].location = (0, -.108, -.05)
    D['parallel'].location = (0, .03, -.009); box((.118, .216, .034), (0, 0, -.053), 'ground', .003, 3); box((2, 2, .01), (0, 0, -.1), 'charcoal')
    sky('/tmp/forge/w3/shop.hdr'); d = '/tmp/forge/hold/'
    shot(d + 'vise.png', (-.24, -.3, .13), (0, -.03, -.02), 50, (1000, 640), 24)
    for o in meshes(): o.hide_render = o.name not in ('viseA', 'viseB', 'done', 'rail', 'head', 'box')
    D['head'].location.z = .03; D['rail'].location = (0, .05, .2); shot(d + 'floor.png', (-.3, -.4, .3), (0, -.03, .02), 45, (1000, 640), 24)
print({o.name: tris([o]) for o in meshes()})
if 'look' not in sys.argv: export(OUT + '/hold.glb')
