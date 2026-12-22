"""Inside a small five-axis mill. The part's base sits at the origin.
Writes inside.glb, its baked light, and what the part sees around it."""
from kit import *
fresh(); rnd = np.random.default_rng(3)
# Vise ----------------------------------------------------------------------
def jaw(side):
    W = .1; prof = [(0, -.0035), (0, -.008), (-.0035, -.008), (-.0035, -.021), (-.012, -.021), (-.012, -.034), (.052, -.034), (.052, -.016), (.044, -.012), (.02, -.012), (.011, -.0035)]
    o = prism([(y, z) for y, z in prof], W, m='ground', r=.0006, seg=2, name='jaw')
    o.data.transform(Matrix(((0, 0, 1, -W / 2), (side, 0, 0, side * .046), (0, 1, 0, 0), (0, 0, 0, 1))))
    if side < 0: o.data.flip_normals()
    parts = [o]
    for i in range(24): # Teeth that bite the spare strip.
        parts.append(box((.0024, .0011, .0034), (-.0475 + i * .00413, side * .0461, -.0058), 'steel', .0002, 1, name='tooth'))
    for x in (-.034, .034): parts.append(bolt((x, side * .078, -.0135), .0042))
    parts.append(box((.05, .0006, .004), (0, side * .0985, -.024), 'dark', 0, name='mark'))
    return join(parts, 'jawL' if side > 0 else 'jawR')
jaw(1); jaw(-1)
S = []
S += [box((.118, .216, .034), (0, 0, -.053), 'ground', .003, 3), box((.104, .21, .012), (0, 0, -.031), 'steel', .001)]
S += [cyl(.0075, .23, (0, -.115, -.05), 'bright', rot=(-90, 0, 0)), lathe([(0, 0), (.011, 0), (.012, .001), (.012, .009), (0, .009)], (0, -.108, -.05), 'oxide', 6, (90, 0, 0), smooth=20)]
S += [box((.004, .19, .008), (x, 0, -.0335), 'oxide', .0005) for x in (-.03, .03)]
S += [bolt((x, y, -.036), .0045) for x in (-.05, .05) for y in (-.094, .094)]
S += [lathe([(0, 0), (.0035, 0), (.0035, .0012), (0, .0012)], (.0592, y, -.053), 'dark', 20, (0, 90, 0)) for y in (-.07, 0, .07)]
# Pallet and rotary table ---------------------------------------------------
S += [cyl(.088, .02, (0, 0, -.09), 'ground', .0015, 128), cyl(.094, .012, (0, 0, -.102), 'oxide', .001, 128)]
top = lathe([(0, 0), (.146, 0), (.1505, .0045), (.1505, .024), (.149, .0255), (0, .0255)], (0, 0, -.1275), 'ground', 160, smooth=24, name='table')
for i in range(8):
    a = i / 8 * math.tau; s = box((.062, .0095, .013), (.128 * math.cos(a), .128 * math.sin(a), -.1035), 'ground', 0, rot=(0, 0, math.degrees(a))); cut(top, s)
S += [top, lathe([(.1505, 0), (.1535, 0), (.1535, .005), (.1505, .005)], (0, 0, -.121), 'oxide', 160, close=True)]
for i in range(72): S.append(box((.0006, .0009, .0052 if i % 6 else .0085), (.1512 * math.cos(i / 72 * math.tau), .1512 * math.sin(i / 72 * math.tau), -.108), 'dark', 0, rot=(0, 0, i * 5)))
S += [bolt((.108 * math.cos(math.radians(a)), .108 * math.sin(math.radians(a)), -.1025), .0055) for a in range(22, 360, 45)]
# Cradle that tips the table.
S += [lathe([(0, 0), (.16, 0), (.17, .012), (.17, .07), (.158, .082), (0, .082)], (0, 0, -.212), 'cast', 128, smooth=26)]
for s in (-1, 1):
    S += [prism([(-.075, -.21), (.075, -.21), (.082, -.12), (.07, .02), (.035, .055), (-.035, .055), (-.07, .02), (-.082, -.12)], .05, (s * .23 - .025, 0, 0), 'paint', .008, 4, (90, 0, 90), name='arm')]
    S += [cyl(.066, .02, (s * .262, 0, -.035), 'cast', .003, 96, (0, 90 * s, 0)), cyl(.05, .008, (s * .28, 0, -.035), 'ground', .001, 96, (0, 90 * s, 0))]
    S += [bolt((s * .283, .04 * math.cos(math.radians(a)), -.035 + .04 * math.sin(math.radians(a))), .0045, (0, 90 * s, 0)) for a in range(0, 360, 45)]
    S += [box((.075, .15, .055), (s * .2, 0, -.185), 'paint', .008, 4)]
    S += [box((.12, .3, .6), (s * .36, 0, -.3), 'paint', .01, 3)]
# Chamber -------------------------------------------------------------------
X, Yb, Yf, Z0, Z1 = .62, .5, -.56, -.6, .82
for i in range(9): # Telescopic covers on the back wall, one lapping the next.
    z = -.5 + i * .125; S.append(box((.86, .012, .127), (0, Yb - i * .0045, z), 'steel', .002, rot=(1.2, 0, 0), name='cover')); S.append(box((.86, .02, .006), (0, Yb - .012 - i * .0045, z + .061), 'bright', .001, name='lip'))
for s in (-1, 1):
    S += [box((.19, .02, Z1 - Z0), (s * .525, Yb - .03, (Z0 + Z1) / 2), 'charcoal', .004), box((.02, .03, Z1 - Z0), (s * .432, Yb - .045, (Z0 + Z1) / 2), 'steel', .003)]
    for z in np.arange(Z0 + .1, Z1, .16): S += [bolt((s * .6, Yb - .042, z), .005, (90, 0, 0)), bolt((s * .45, Yb - .062, z), .004, (90, 0, 0))]
    S += [box((.016, Yb - Yf, Z1 - Z0), (s * X, (Yb + Yf) / 2, (Z0 + Z1) / 2), 'charcoal', .002)]
    # Folded seams, a gutter and a sloped floor for chips.
    for y in np.arange(Yf + .14, Yb, .2): S += [box((.012, .02, Z1 - Z0), (s * (X - .012), y, (Z0 + Z1) / 2), 'charcoal', .004, 3)]
    S += [box((.34, Yb - Yf, .008), (s * .47, (Yb + Yf) / 2, -.5), 'steel', .002, rot=(0, -s * 38, 0))]
S += [box((1.3, Yb - Yf, .02), (0, (Yb + Yf) / 2, Z0), 'steel', .002), box((1.3, Yb - Yf, .02), (0, (Yb + Yf) / 2, Z1), 'charcoal', .002)]
# Doors at the front with a large window, a wiper rail and a handle.
for s in (-1, 1):
    S += [box((.07, .03, 1.4), (s * .585, Yf, .11), 'dark', .006, 3), box((.05, .035, 1.4), (s * .025, Yf, .11), 'dark', .006, 3)]
    S += [box((.56, .03, .09), (s * .3, Yf, .765), 'dark', .006, 3), box((.56, .03, .26), (s * .3, Yf, -.45), 'dark', .006, 3), box((.018, .012, 1.02), (s * .552, Yf + .018, .2), 'rubber', .003)]
    S += [box((.5, .003, 1.02), (s * .3, Yf - .02, .2), 'day', 0, name='outside')]
# Lamps: two bars beside the door, one across the top.
for s in (-1, 1): S += [box((.05, .03, .74), (s * .53, Yf + .09, .3), 'dark', .006, 3, (0, 0, s * 38)), box((.026, .006, .68), (s * .5215, Yf + .1035, .3), 'lamp' if s < 0 else 'lampLow', .001, rot=(0, 0, s * 38))]
S += [box((.72, .06, .03), (0, -.3, Z1 - .03), 'dark', .006, 3, (24, 0, 0)), box((.66, .034, .006), (0, -.293, Z1 - .046), 'lamp', .001, rot=(24, 0, 0))]
# Tool setter on a bracket, wash-down hose, junction box, cable runs.
S += [box((.05, .07, .16), (-.4, .1, -.13), 'paint', .004), box((.03, .05, .1), (-.36, .1, -.02), 'dark', .004, 3), box((.032, .012, .05), (-.325, .078, .0), 'steel', .002), box((.032, .012, .05), (-.325, .122, .0), 'steel', .002), cyl(.004, .003, (-.325, .084, .006), 'ruby', rot=(-90, 0, 0))]
S += [tube([(-.6, .3, .5), (-.55, .33, .42), (-.52, .36, .2), (-.5, .3, 0), (-.42, .2, -.1), (-.4, .12, -.08)], .006, 'rubber', 12), tube([(.6, .2, .6), (.55, .22, .5), (.54, .24, .2), (.56, .22, -.2), (.6, .2, -.3)], .009, 'rubber', 14), tube([(.6, .23, .6), (.56, .25, .5), (.55, .27, .2), (.57, .25, -.2), (.6, .23, -.3)], .005, 'rubber', 12)]
S += [box((.05, .16, .2), (.595, .1, .45), 'dark', .006, 3), box((.004, .1, .06), (.568, .1, .47), 'steel', .001)] + [lathe([(0, 0), (.012, 0), (.012, .02), (0, .02)], (.595, .06 + i * .04, .35), 'brass', 6, (180, 0, 0), smooth=20) for i in range(3)]
room = join(S, 'room')
# Chips already on the floor and in the corners, from the parts before this one.
bm = bmesh.new()
def chip(at, size, seed):
    r = np.random.default_rng(seed); n = 9; tw = r.uniform(1.6, 3.6); w = size * .42; R = size * r.uniform(.28, .5); q = Euler(r.uniform(0, 6.28, 3)).to_matrix(); rows = []
    for i in range(n):
        a = i / (n - 1) * tw; p = Vector((R * math.cos(a) * (1 - .25 * i / n), R * math.sin(a) * (1 - .25 * i / n), size * .3 * i / n)); rows.append([bm.verts.new(Vector(at) + q @ (p + Vector((0, 0, s * w / 2)))) for s in (-1, 1)])
    for a, b in zip(rows, rows[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
for i in range(700): # The sloped floors, thicker towards the bottom.
    x = .34 + .24 * float(rnd.beta(1.2, 2.6)); side = float(rnd.choice([-1, 1])); chip((side * x, float(rnd.uniform(-.4, .4)), -.494 + (x - .47) * .781 + rnd.uniform(0, .006)), rnd.uniform(.004, .01), i)
for i in range(90):
    a = rnd.uniform(0, 6.28); r = rnd.uniform(.1, .145); chip((r * math.cos(a), r * math.sin(a), -.1), rnd.uniform(.003, .006), 5000 + i)
chips = solid(bm, 'chips', 'swarf')
for p in chips.data.polygons: p.use_smooth = True
SURFACE['lampLow'] = SURFACE['lamp']; glow('lampLow', 2, (.93, .97, 1)); SURFACE['day'] = ((.5, .5, .5), 0, .5); glow('lamp', 11, (.95, .98, 1)); glow('day', .7, (1, .84, .68)); mat('swarf').node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1; mat('swarf').node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.8, .81, .82, 1)
sky(color=(.004, .005, .006))
if 'look' in sys.argv:
    bpy.ops.import_scene.gltf(filepath=OUT + '/part.glb')
    for o in list(meshes()):
        if o.name in ('cracked', 'outer', 'inner', 'cage') or o.name.startswith('ball'): o.hide_render = True
    m = mat('machined').node_tree.nodes['Principled BSDF'].inputs; m['Base Color'].default_value = (.8, .81, .82, 1); m['Metallic'].default_value = 1; m['Roughness'].default_value = .28
    b = box((.116, .092, .006), (0, 0, -.0052), 'alu', .0003)
    shot('/tmp/claude-0/s/183803141104/scratchpad/w3/in1.png', (.2, -.34, .2), (0, 0, -.01), 42, (900, 540), 20, exposure=.3); shot('/tmp/claude-0/s/183803141104/scratchpad/w3/in2.png', (-.05, -.5, .42), (.0, .1, -.05), 20, (900, 540), 20, exposure=.3)
else:
    size = 2048 if 'final' in sys.argv else 1024
    panorama(OUT + '/inside.hdr', (0, 0, .05), 1024, 96); lightmap(room, OUT + '/inside-light.webp', size, 256)
    export(OUT + '/inside.glb')
