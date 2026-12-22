"""The bench where it ends: a plain room at night, one lamp, the desk kit the
visitor drives the Moon with, five small models of the places the story went,
and what lies at the three open places. Real sizes in metres. The part sits at
the origin on the bench top; -Y is towards the visitor.
Writes moon-bench.glb, moon-bench-light.webp, moon-bench.hdr, moon-<model>-light.webp."""
from kit import *
fresh(); rnd = np.random.default_rng(4); step = [a for a in sys.argv[1:] if a in ('look', 'set', 'models', 'export')] or ['set', 'models', 'export']
SURFACE.update(felt=((.1, .105, .11), 0, .95), linen=((.45, .4, .32), 0, .95), paper=((.8, .76, .66), 0, .8), oak=((.3, .17, .08), 0, .6), enamel=((.1, .13, .12), 0, .3), pcb=((.02, .1, .06), 0, .4), plaster=((.42, .4, .36), 0, .9))
P = {}
def keep(objs, name): P[name] = join(objs, name); return P[name]
def moved(objs, at=(0, 0, 0), rot=(0, 0, 0)):
    M = Matrix.Translation(at) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
    for o in objs: bpy.context.view_layer.update(); o.matrix_world = M @ o.matrix_world
    return objs
def knurl(r, h, at, n=60, m='ground', rot=(0, 0, 0), deep=.0004):
    bm = bmesh.new(); a = [[bm.verts.new(((r - (deep if i % 2 else 0)) * math.cos(i / n / 2 * math.tau), (r - (deep if i % 2 else 0)) * math.sin(i / n / 2 * math.tau), z)) for i in range(n * 2)] for z in (0, h)]
    for i in range(n * 2): bm.faces.new((a[0][i], a[0][(i + 1) % (n * 2)], a[1][(i + 1) % (n * 2)], a[1][i]))
    bm.faces.new(a[0][::-1]); bm.faces.new(a[1]); return place(solid(bm, 'knurl', m), at, rot)

# The room -------------------------------------------------------------------
L, Rr, F, Bk = -1.3, 1.62, -.34, .44; S = []
for i in range(6): # thick planks, never quite level
    w = (Bk - F) / 6; S.append(box((Rr - L, w - .0012, .052), ((L + Rr) / 2, F + w * (i + .5), -.026 + float(rnd.normal(0, .0003))), 'bench', .0022, 3))
top = keep(S, 'top')
S = [box((Rr - L - .1, .05, .1), ((L + Rr) / 2, y, -.105), 'oak', .004) for y in (F + .06, Bk - .05)] + [box((.09, .09, .84), (x, y, -.48), 'oak', .006) for x in (L + .1, Rr - .1) for y in (F + .08, Bk - .07)]
S += [box((5.4, 4.4, .04), (.1, .4, -.92), 'concrete', 0)]
Wx, Wz0, Wz1, Ww, Wy = -.12, .1, 1.35, 1.5, 1.75
S += [box((3.0, .2, 3.4), (Wx - Ww / 2 - 1.5, Wy + .1, .75), 'plaster', .004), box((3.0, .2, 3.4), (Wx + Ww / 2 + 1.5, Wy + .1, .75), 'plaster', .004), box((Ww + .02, .2, 1.2), (Wx, Wy + .1, Wz0 - .6), 'plaster', .004), box((Ww + .02, .2, 1.2), (Wx, Wy + .1, Wz1 + .6), 'plaster', .004)]
S += [box((Ww, .06, .05), (Wx, Wy + .1, z), 'enamel', .006) for z in (Wz0 + .025, Wz1 - .025)] + [box((.03, .035, Wz1 - Wz0), (Wx + (i - 2) * Ww / 4, Wy + .1, (Wz0 + Wz1) / 2), 'enamel', .005) for i in range(5)] + [box((Ww, .035, .026), (Wx, Wy + .1, Wz0 + (Wz1 - Wz0) * k), 'enamel', .005) for k in (.34, .67)] + [box((Ww + .16, .16, .035), (Wx, Wy - .02, Wz0 - .015), 'oak', .006, 3)]
for x, y in ((1.32, 1.6), (1.95, 1.6)): S += [box((.03, .3, .9), (x, y, .2), 'dark', .003)]
for z in (.05, .38): S += [box((.95, .3, .025), (1.62, 1.6, z), 'oak', .003)] + [box((float(rnd.uniform(.08, .2)), .18, float(rnd.uniform(.08, .2))), (1.28 + i * .22, 1.6, z + .09), ('card', 'charcoal', 'steel', 'card')[i], .006, rot=(0, 0, float(rnd.normal(0, 5)))) for i in range(4)]
def stool(x, turn): # a plain work chair with a low back, pulled up to the bench: three of them, nobody in them
    q = [lathe([(0, 0), (.165, 0), (.178, .008), (.178, .022), (.165, .03), (0, .024)], (0, 0, -.2), 'oak', 48), ring(.13, .15, .02, (0, 0, -.225), 'dark', .003, 40)]
    for a in (45, 135, 225, 315):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); q.append(tube([(.12 * c, .12 * s, -.22), (.16 * c, .16 * s, -.55), (.2 * c, .2 * s, -.9)], .011, 'dark', 10))
    q += [tube([(.18 * math.cos(a), .18 * math.sin(a), -.66) for a in np.linspace(0, math.tau, 13)], .007, 'dark', 8)] + [tube([(s * .1, .14, -.2), (s * .13, .2, -.05), (s * .13, .215, .16)], .009, 'dark', 10) for s in (-1, 1)]
    b = box((.34, .016, .11), (0, .215, .12), 'oak', .007, 4); m = b.modifiers.new('b', 'SIMPLE_DEFORM'); m.deform_method = 'BEND'; m.deform_axis = 'Z'; m.angle = -.5
    return moved(q + [b], (x, -.62, 0), (0, 0, 180 + turn))
S += stool(-.52, 8) + stool(.03, -4) + stool(.56, -11)
keep(S, 'set')

# Desk kit: a screen, a rail that is the way to the Moon, a stop button ------
SX, SY, SZ = .43, .242, .205
q = [prism(rounded(SX + .05, SY + .05, .012, 5), .035, (0, 0, 0), 'charcoal', .003, 3, (90, 0, 0), holes=[rounded(SX, SY, .004, 3)]), box((SX + .04, .035, SY + .04), (0, .02, 0), 'dark', .008, 3), box((SX - .1, .03, SY - .1), (0, .045, 0), 'charcoal', .008, 3)]
q += [bolt((x, -.0352, z), .0034, (90, 0, 0)) for x in (-SX / 2 - .013, 0, SX / 2 + .013) for z in (-SY / 2 - .013, SY / 2 + .013)] + [knurl(.0065, .012, (SX / 2 - .02 - i * .024, -.035, -SY / 2 - .0125), 24, 'dark', (90, 0, 0)) for i in range(0)]
q += [tube([(s * (SX / 2 + .025), -.01, -.07), (s * (SX / 2 + .05), -.012, -.06), (s * (SX / 2 + .05), -.012, .06), (s * (SX / 2 + .025), -.01, .07)], .006, 'alu', 10) for s in (-1, 1)]
q += [box((.03, .02, .2), (s * .1, .05, -.08), 'dark', .004, rot=(-14, 0, 0)) for s in (-1, 1)] + [box((.3, .16, .012), (0, .035, -SZ + .006), 'dark', .004, 3)]
q += [tube([(.12, .06, -.04), (.2, .13, -.14), (.3, .15, -.196), (.5, .12, -.2)], .005, 'rubber', 10)]
keep(q, 'monitor')
keep([box((SX, .001, SY), (0, -.008, 0), 'screen', 0)], 'picture')
gap, bE, bM, H = .3844, .006371, .0017375, .036 # one billionth: 384.4 mm, a 12.7 mm bead, a 3.5 mm bead
q = [box((gap + .09, .034, .012), (0, 0, .006), 'charcoal', .002, 3), box((gap + .07, .022, .004), (0, 0, .014), 'brass', .0008)]
for x in (-gap / 2, gap / 2): q += [cyl(.0045, .014, (x, 0, .014), 'brass', .0008, 24), cyl(.0016, H - .02, (x, 0, .02), 'brass', .0002, 12)]
q += [bolt((x, 0, .0125), .003) for x in (-gap / 2 - .036, gap / 2 + .036)]
keep(q, 'rail')
q = [prism(rounded(.104, .15, .012, 6), .052, (0, 0, 0), 'paint', .004, 4), prism(rounded(.094, .14, .009, 6), .003, (0, 0, .0515), 'dark', .0008), cyl(.0335, .003, (0, .024, .054), 'yellow', .0008, 64), ring(.021, .027, .008, (0, .024, .057), 'dark', .001, 48)]
q += [bolt((x, y, .0535), .0026) for x in (-.041, .041) for y in (-.064, .064)] + [ring(.012, .0165, .004, (0, -.036, .054), 'ground', .0008, 48)]
q += [cyl(.0075, .014, (.0, .074, .026), 'dark', .001, 24, (-90, 0, 0)), tube([(0, .088, .026), (0, .13, .024), (-.03, .2, .006), (-.1, .24, .005), (-.2, .25, .005)], .0034, 'rubber', 10)]
keep(q, 'box')
keep([lathe([(0, .021), (.012, .0205), (.021, .017), (.0252, .011), (.026, .006), (.024, .002), (.018, 0), (.0125, 0), (.0125, -.012), (0, -.012)], m='red', n=64, smooth=50)], 'stop')
keep([cyl(.0112, .009, (0, 0, 0), 'dark', .001, 40), box((.0062, .024, .013), (0, 0, .0105), 'dark', .0016, 3), box((.0012, .009, .0006), (0, .0065, .0171), 'white', 0)], 'knob')

# The lamp: weighted foot, two sprung arms, a deep shade ---------------------
keep([lathe([(0, 0), (.082, 0), (.086, .004), (.085, .014), (.06, .024), (.02, .03), (.016, .04), (0, .04)], m='enamel', n=80, smooth=40), cyl(.009, .03, (0, 0, .038), 'steel', .001, 24), tube([(-.06, .05, .008), (-.1, .09, .005), (-.2, .12, .005), (-.36, .1, .005)], .0032, 'rubber', 8)], 'lampFoot')
def arm(a, b, spring=True):
    a, b = Vector(a), Vector(b); d = (b - a); n = d.normalized(); side = Vector((0, 1, 0)); up = n.cross(side); o = []
    for s in (-1, 1): o.append(tube([a + side * .009 * s, a.lerp(b, .5) + side * .009 * s, b + side * .009 * s], .0036, 'enamel', 10, smooth=2))
    o.append(tube([a + up * .02, a.lerp(b, .5) + up * .02, b + up * .02], .0024, 'steel', 8, smooth=2))
    if spring:
        for s in (-1, 1):
            c0 = a + side * .0155 * s; L0 = .09; turns = 22; o.append(tube([c0 + n * (.03 + L0 * t / (turns * 6)) + (side * math.cos(t / 6 * math.tau) + up * math.sin(t / 6 * math.tau)) * .0046 for t in range(turns * 6 + 1)], .0008, 'steel', 6, smooth=1)); o.append(tube([c0 + n * (.03 + L0), c0 + n * (.05 + L0), c0 + n * d.length * .75], .0011, 'steel', 6, smooth=1))
    for p in (a, b): o += [cyl(.012, .026, tuple(p - side * .013), 'steel', .0015, 28, (-90, 0, 0)), cyl(.0075, .034, tuple(p - side * .017), 'dark', .001, 20, (-90, 0, 0))]
    return o
# Pose: the foot's pivot at the origin, the arms leaning towards +X.
E1, E2 = (-.12, 0, .32), (.34, 0, .5)
keep(arm((0, 0, .02), E1) + arm(E1, E2) + [tube([(0, .016, .03), (-.065, .02, .18), (-.12, .024, .32), (.1, .022, .42), (.33, .016, .5)], .0026, 'rubber', 8)], 'lampArm')
keep([lathe([(.02, .0), (.026, -.004), (.034, -.03), (.066, -.088), (.07, -.096), (.0675, -.096), (.032, -.032), (.02, -.012)], m='enamel', n=80, smooth=30, close=True), lathe([(0, .03), (.013, .03), (.02, .022), (.021, 0), (.0, 0)], m='enamel', n=48), cyl(.008, .03, (0, -.015, .02), 'steel', .001, 20, (-90, 0, 0)), lathe([(0, -.0805), (.012, -.079), (.0215, -.07), (.0235, -.058), (.018, -.042), (.011, -.03), (.011, -.012), (0, -.012)], m='bulb', n=40, smooth=60)], 'lampHead')

# Robots ----------------------------------------------------------------------
def mat_cloth(w, d, m='felt'): return box((w, d, .003), (0, 0, .0015), m, .0012, 2, name='cloth')
q = [lathe([(0, 0), (.0315, 0), (.0325, .001), (.0325, .012), (.0315, .013), (0, .013)], m='ground', n=96), *[bolt((.025 * math.cos(a), .025 * math.sin(a), .013), .003) for a in np.arange(4) * math.pi / 2 + .785], cyl(.029, .018, (0, 0, .013), 'charcoal', .0015, 72)]
q += [prism(rounded(.094, .058, .009, 6), .072, (0, 0, .031), 'charcoal', .003, 4), prism(rounded(.098, .062, .01, 6), .004, (0, 0, .055), 'alu', .001), box((.086, .0012, .03), (0, -.0295, .08), 'dark', .0005), box((.1, .034, .012), (0, 0, .107), 'ground', .0015, 3), box((.098, .0085, .006), (0, -.009, .115), 'bright', .0008), box((.098, .0085, .006), (0, .009, .115), 'bright', .0008)]
q += [bolt((x, -.0292, z), .0021, (90, 0, 0)) for x in (-.038, .038) for z in (.041, .094)] + [cyl(.0055, .013, (.047, .012, .05), 'brass', .0008, 20, (0, 90, 0)), knurl(.0068, .014, (.058, .012, .05), 22, 'ground', (0, 90, 0)), tube([(.071, .012, .05), (.095, .012, .046), (.125, .03, .02), (.13, .07, .0065), (.09, .11, .006), (.03, .115, .006), (-.02, .1, .006), (-.03, .07, .0065), (.0, .055, .008)], .0033, 'rubber', 12)]
keep(q, 'gripper')
def finger(s): # origin on the rail, so the page can slide it
    prof = [(0, 0), (.013, 0), (.013, .012), (.0085, .02), (.0085, .066), (.006, .071), (.0015, .071), (.0015, .024), (0, .02)]
    o = [prism([(x * s, z) for x, z in (prof if s > 0 else prof[::-1])], .021, (0, .0105, 0), 'alu', .0007, 3, (90, 0, 0)), box((.0016, .017, .026), (.0008 * s, 0, .055), 'rubber', .0004)] + [bolt((.0132 * s, y, .006), .002, (0, 90 * s, 0)) for y in (-.005, .005)] + [box((.0004, .0172, .0008), (-.0002 * s, 0, .046 + i * .0036), 'dark', 0) for i in range(6)]
    return keep(o, 'fingerR' if s > 0 else 'fingerL')
finger(1); finger(-1)
def hexkey(l, r, at, turn): return tube([(0, 0, 0), (l * .5, 0, 0), (l - r * 3, 0, 0), (l, 0, 0), (l, r * 3, 0), (l, l * .34, 0)], r, 'oxide', 6, smooth=6) and moved([bpy.context.scene.objects[-1]], at, (0, 0, turn))
q = []
for i, (l, r) in enumerate(((.112, .003), (.098, .0025), (.086, .002), (.076, .0015))): q += hexkey(l, r, (0, -.012 * i, r + .003), -4 + 2.5 * i)
keep(q, 'keys')
# A joint's gear, opened: a ring with fine inner teeth and the thin cup that turns in it.
def teeth(r, h, n, deep, outer, m):
    bm = bmesh.new(); prof = []
    for i in range(n):
        for f, k in ((0, 0), (.25, 0), (.42, 1), (.75, 1), (.92, 0)): a = (i + f) / n * math.tau; prof.append((a, r + deep * k))
    v = [[bm.verts.new((q2 * math.cos(a), q2 * math.sin(a), z)) for a, q2 in prof] for z in (0, h)] + [[bm.verts.new((outer * math.cos(a), outer * math.sin(a), z)) for a, _ in prof] for z in (h, 0)]
    for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)):
        for i in range(len(prof)): j = (i + 1) % len(prof); bm.faces.new((v[a][i], v[a][j], v[b][j], v[b][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, 'teeth', m); return o
keep([teeth(.0265, .012, 100, .0009, .036, 'ground'), *[cyl(.0021, .0004, (.0325 * math.cos(a), .0325 * math.sin(a), .0121), 'dark', 0, 20) for a in np.arange(8) * math.pi / 4], *moved([teeth(.0262, .009, 100, -.0008, .0235, 'bright'), lathe([(.0245, .009), (.0258, .009), (.0252, .02), (.0246, .034), (.02, .0375), (.008, .038), (.008, .0365), (.0195, .036), (.0236, .033), (.0242, .02)], m='bright', n=96, close=True)], (.052, .03, .003), (0, 0, 0))], 'gear')

# Machining ---------------------------------------------------------------------
# An outside micrometer closed on 42 mm. It lies flat, its spindle along X.
c = [(-.034 + .006, -.002), (-.034, .006)] ; arc = lambda r, a0, a1, n, cx=0, cy=0: [(cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))) for a in np.linspace(a0, a1, n)]
fr = [(-.0375, .0065), (-.0375, -.004)] + arc(.0395, 188, 352, 36) + [(.0375, -.004), (.0375, .0065), (.0265, .0065), (.0265, -.002)] + arc(.0272, 354, 186, 36) + [(-.0265, -.002), (-.0265, .0065)]
q = [prism(fr, .0085, (0, 0, .003), 'enamel', .0012, 3), box((.024, .012, .0012), (0, -.0335, .0116), 'steel', .0004), cyl(.00325, .0085, (-.0295, 0, .0072), 'bright', .0002, 32, (0, 90, 0)), cyl(.00325, .018, (.021, 0, .0072), 'bright', .0002, 32, (0, 90, 0)), cyl(.0052, .008, (.0335, 0, .0072), 'ground', .0006, 40, (0, 90, 0)), cyl(.0058, .03, (.041, 0, .0072), 'white', .0002, 48, (0, 90, 0)), lathe([(.006, 0), (.0066, 0), (.0074, .0035), (.0074, .012), (.006, .012)], (.058, 0, .0072), 'ground', 64, (0, 90, 0), close=True), knurl(.0078, .016, (.07, 0, .0072), 40, 'ground', (0, 90, 0)), cyl(.0074, .005, (.086, 0, .0072), 'ground', .0008, 48, (0, 90, 0)), cyl(.0035, .003, (.091, 0, .0072), 'bright', .0003, 24, (0, 90, 0)), knurl(.0046, .011, (.094, 0, .0072), 24, 'ground', (0, 90, 0))]
q += [box((.0002, .0012 if i % 5 else .0022, .00001), (.0425 + i * .001, -.0008 if i % 5 else -.0011, .01305), 'dark', 0) for i in range(16)] + [box((.0035, .00012, .0008), (.0598, .0072 * math.sin(a), .0072 + .0072 * math.cos(a)), 'dark', 0, rot=(-math.degrees(a), 0, 0)) for a in np.arange(-10, 11) * math.tau / 50]
q += [knurl(.0042, .005, (.0375, -.0075, .0072), 22, 'ground', (90, 0, 0))]
keep(q, 'micrometer')
q = [lathe([(0, 0), (.0265, 0), (.028, .002), (.028, .014), (.0265, .016), (0, .016)], m='charcoal', n=96), lathe([(.0245, .015), (.0285, .015), (.029, .016), (.029, .021), (.0275, .023), (.0245, .0225)], m='ground', n=96, close=True), knurl(.0293, .0035, (0, 0, .0165), 90, 'ground'), cyl(.004, .02, (0, -.046, .008), 'ground', .0004, 32, (-90, 0, 0)), cyl(.0021, .016, (0, -.06, .008), 'bright', .0003, 24, (-90, 0, 0)), cyl(.0028, .007, (0, -.066, .008), 'steel', .0006, 24, (-90, 0, 0)), cyl(.004, .008, (0, .027, .008), 'ground', .0006, 24, (-90, 0, 0)), box((.012, .01, .009), (0, 0, -.003), 'charcoal', .002)]
keep(q, 'dial'); keep([cyl(.0246, .0002, (0, 0, .0178), 'face', 0, 72)], 'dialFace'); keep([box((.0007, .021, .0003), (0, .007, .0192), 'dark', 0), cyl(.002, .0008, (0, 0, .0189), 'dark', .0002, 20)], 'needle')
q = [prism(rounded(.15, .044, .004, 5), .034, (0, 0, 0), 'oak', .0018, 3, holes=[(-.052, 0, .0052), (-.018, 0, .0052), (.018, 0, .0043), (.052, 0, .0043)])]
keep(q, 'block')
keep([box((.155, .0195, .0009), (0, 0, .00045), 'steel', .0003)], 'rule')
q = [cyl(.0055, .1, (0, 0, .0085), 'oak', .0015, 20, (0, 90, 0)), cyl(.0068, .01, (-.004, 0, .0085), 'brass', .0008, 24, (0, 90, 0)), cyl(.0014, .06, (-.062, 0, .0085), 'bright', .0002, 14, (0, 90, 0)), tube([(-.062, 0, .0085), (-.07, 0, .0085), (-.0735, .004, .0085), (-.0735, .008, .0085)], .0013, 'bright', 8)]
keep(q, 'scraper')

# Software -----------------------------------------------------------------------
w, d = .304, .212
q = [prism(rounded(w, d, .012, 6), .0125, (0, 0, .001), 'grey', .002, 3), prism(rounded(w - .03, .098, .003, 3), .0006, (0, .032, .0133), 'dark', .0002), prism(rounded(.105, .066, .004, 4), .0004, (0, -.062, .0134), 'charcoal', .0002)]
for r in range(5):
    n = 14 - (r % 2); kw = (w - .036) / 14.4
    for i in range(n):
        if r == 4 and 3 <= i <= 8: continue
        q.append(box((kw - .0024, .0155, .0018), (-(w - .036) / 2 + kw * (i + .55 + .22 * (r % 2)), .069 - r * .0186, .0146), 'key', .0005, 2))
q.append(box((kw * 6 - .003, .0155, .0018), (-(w - .036) / 2 + kw * 6.0, .069 - 4 * .0186, .0146), 'key', .0005, 2))
lid = [prism(rounded(w, d - .004, .012, 6), .006, (0, 0, 0), 'grey', .0016, 3), prism(rounded(w - .006, d - .01, .009, 5), .0004, (0, 0, .006), 'dark', .0002)]
q += moved(lid, (0, d / 2 - .002 + .025, .0135 + .1), (74, 0, 0)) + [cyl(.0045, w - .08, (-(w - .08) / 2, d / 2 - .003, .0128), 'dark', .0008, 20, (0, 90, 0))]
keep(q, 'laptop')
o = box((w - .022, d - .03, .0002), (0, .003, .00665), 'screen', 0); moved([o], (0, d / 2 - .002 + .025, .0135 + .1), (74, 0, 0)); keep([o], 'laptopFace')
q = []
for s in (-1, 1):
    bm = bmesh.new(); n = 14; g = []
    for i in range(n + 1): u = i / n; g.append([bm.verts.new((s * (.002 + u * .102), y, .0035 + .0065 * math.sin(math.pi * min(1, u * 1.25)) * (1 - u * .55) + (.0008 if s > 0 else 0))) for y in (-.074, .074)])
    for a, b in zip(g, g[1:]): bm.faces.new((a[0], b[0], b[1], a[1]) if s > 0 else (a[1], b[1], b[0], a[0]))
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        for lo in f.loops: x, y = lo.vert.co.x, lo.vert.co.y; lo[uv].uv = ((x + .104) / .208, (y + .074) / .148)
    o = solid(bm, 'page', 'page')
    for p in o.data.polygons: p.use_smooth = True
    q.append(o)
keep(q, 'pages')
keep([box((.214, .154, .0028), (0, 0, .0014), 'cover', .001, 3)] + [box((.1, .147, .004), (s * .053, 0, .0046), 'paper', .0008) for s in (-1, 1)], 'notebook')
q = [lathe([(0, 0), (.0037, 0), (.0037, .13), (.0012, .1415), (0, .143)], m='yellow', n=6, smooth=20), lathe([(.0038, .0), (.0039, -.008), (.0035, -.017), (0, -.018)], m='red', n=20), lathe([(.004, .001), (.0042, .001), (.0042, -.008), (.004, -.008)], m='brass', n=20, close=True), lathe([(.0013, .1412), (.0, .1445)], m='dark', n=10)]
keep(moved(q, (0, 0, .004), (0, 90, 0)), 'pencil')
q = [lathe([(0, .004), (.03, .004), (.036, 0), (.038, .002), (.0405, .03), (.041, .086), (.0405, .089), (.039, .088), (.037, .03), (.034, .009), (0, .008)], m='cup', n=80, smooth=40), tube([(.039, 0, .073), (.057, 0, .077), (.068, 0, .06), (.066, 0, .034), (.053, 0, .02), (.0385, 0, .024)], .0052, 'cup', 14), cyl(.0372, .0004, (0, 0, .073), 'coffee', 0, 64)]
keep(q, 'cup')
q = [prism(rounded(.1, .08, .004, 4), .0016, (0, 0, .005), 'pcb', .0002, holes=[(x, y, .0016) for x in (-.045, .045) for y in (-.035, .035)]), box((.044, .044, .003), (-.012, .004, .0082), 'dark', .0004)] + [box((.0014, .044, .017), (-.012 + (i - 7) * .003, .004, .018), 'alu', .0003, 1) for i in range(15)] + [box((.046, .046, .003), (-.012, .004, .0107), 'alu', .0004)]
q += [box((float(a), float(b), float(c2)), (x, y, .0066 + c2 / 2), m, .0003) for a, b, c2, x, y, m in ((.016, .022, .013, .041, .02, 'steel'), (.015, .015, .015, .041, -.012, 'steel'), (.012, .009, .0016, .02, .03, 'dark'), (.009, .009, .0014, .021, .012, 'dark'), (.03, .005, .008, -.02, -.034, 'dark'), (.014, .008, .005, .012, -.034, 'steel'), (.006, .006, .0012, .024, -.004, 'dark'))]
q += [box((.0016, .0008, .0007), (float(rnd.uniform(-.044, .044)), float(rnd.uniform(-.033, .034)), .0069), ('brass', 'dark', 'steel')[i % 3], 0) for i in range(60)] + [cyl(.0022, .006, (x, y, 0), 'brass', .0003, 6) for x in (-.045, .045) for y in (-.035, .035)]
q += [box((.025, .024, .0016), (.095, -.01, .009), 'pcb', .0002, rot=(0, 0, 14)), box((.013, .013, .008), (.095, -.01, .0135), 'dark', .0008, rot=(0, 0, 14)), cyl(.0062, .009, (.095, -.01, .017), 'dark', .0006, 32), cyl(.0045, .0006, (.095, -.01, .026), 'lens', .0002, 28), tube([(.05, -.03, .0085), (.065, -.036, .018), (.08, -.03, .012), (.09, -.024, .0098)], .0011, 'ribbon', 6)]
keep(q, 'board')
for n, (cw, cd, m) in dict(clothR=(.29, .23, 'felt'), clothM=(.29, .23, 'linen')).items(): keep([mat_cloth(cw, cd, m)], n)
bm = bmesh.new(); g = [[bm.verts.new((x, y, z)) for x in (-.05, .05)] for y, z in ((-.034, .0), (-.0006, .039), (.0006, .039), (.034, 0))]
for a, b in zip(g, g[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
uv = bm.loops.layers.uv.new('UVMap')
for f in bm.faces:
    for lo in f.loops: lo[uv].uv = (lo.vert.co.x / .1 + .5, lo.vert.co.z / .039)
o = solid(bm, 'card', 'placecard'); o.data.materials[0].use_backface_culling = False; keep([o], 'place')
keep([box((.21, .148, .0006), (0, 0, .0003), 'sheet', 0)], 'plan')

# Small models of the places the story went -------------------------------------
models = {}
def base(w, d, h=.012): return [box((w, d, h), (0, 0, h / 2), 'plinth', .002, 3)]
q = base(.1, .1, .01) + [cyl(.028, .006, (0, 0, .01), 'brass', .001, 48), cyl(.003, .03, (0, 0, .014), 'brass', .0004, 16)] + [tube([(.062 * math.sin(a), 0, .1 - .062 * math.cos(a)) for a in np.linspace(-.1, math.pi * .87, 16)], .0022, 'brass', 8), cyl(.0014, .128, (0, 0, .036), 'brass', .0002, 10)]
models['globe'] = keep(q, 'globe')
# Hall: a long building with its roof lifted away, rows of cells at work.
q = base(.3, .17) + [box((.29, .003, .038), (0, .08, .031), 'white', .0005), box((.003, .16, .038), (-.1435, 0, .031), 'white', .0005), box((.003, .16, .038), (.1435, 0, .031), 'white', .0005), box((.284, .156, .0012), (0, 0, .0126), 'concrete', 0)]
for i in range(6):
    for j in (-1, 1):
        x = -.115 + i * .046
        for k in (-1, 0, 1): q += [box((.011, .013, .017), (x + k * .0125, j * .054, .0212), 'white', .0012, 2), box((.0065, .0006, .0065), (x + k * .0125, j * .054 - j * .0067, .0225), 'winCold', 0)]
        q += [box((.038, .003, .0015), (x, j * .037, .0136), 'steel', .0003), cyl(.0024, .006, (x + .004, j * .037, .0138), 'orange', .0004, 12), tube([(x + .004, j * .037, .0195), (x + .002, j * .037, .028), (x - .004, j * .042, .03), (x - .008, j * .046, .024)], .0013, 'orange', 6)]
q += [box((.27, .0025, .0016), (0, y, .049), 'winWarm', 0) for y in (-.045, .045)] + [box((.003, .158, .003), (-.11 + i * .044, 0, .0505), 'white', .0003) for i in range(6)]
models['hall'] = keep(q, 'hall')
# The night: one cell, three lit windows, one arm.
q = base(.2, .13)
for k in range(3):
    x = -.06 + k * .06; q += [box((.05, .052, .07), (x, .028, .048), 'paint', .004, 4), box((.03, .002, .034), (x - .004, .0012, .052), 'dark', .002), box((.026, .0012, .03), (x - .004, .0, .052), 'winCold', .0), box((.007, .002, .02), (x + .018, .0012, .055), 'dark', .0005), cyl(.0016, .014, (x + .02, .04, .083), 'winWarm', .0003, 10), box((.004, .004, .012), (x - .004, .0035, .062), 'charcoal', .0004), box((.016, .004, .005), (x - .004, .0035, .041), 'charcoal', .0004)]
q += [box((.18, .008, .003), (0, -.035, .0135), 'steel', .0005), box((.016, .016, .006), (.012, -.035, .018), 'dark', .001), cyl(.006, .008, (.012, -.035, .02), 'orange', .001, 24), tube([(.012, -.035, .028), (.006, -.034, .046), (.0, -.033, .06)], .0036, 'orange', 12, smooth=3), cyl(.0045, .009, (0, -.0375, .061), 'charcoal', .0006, 20, (-90, 0, 0)), tube([(0, -.033, .061), (.01, -.024, .063), (.022, -.014, .058)], .0028, 'orange', 10, smooth=3), box((.007, .005, .004), (.024, -.012, .055), 'dark', .0005)] + [box((.0008, .12, .022), (s * .096, 0, .023), 'steel', 0) for s in (-1, 1)]
models['cell'] = keep(q, 'cell')
# The shop: a brick corner, a tall window with low Sun behind it, a vise on a bench.
q = base(.17, .12)
def bricks(n, m, at, axis):
    o = []
    for j in range(m):
        for i in range(n + (j % 2)):
            L0 = .0125; x = (i - (.5 if j % 2 else 0)) * L0; w1 = L0 - .0012
            if j % 2 and i in (0, n): w1 = L0 / 2 - .0012; x += L0 / 4 * (1 if i == 0 else -1)
            p = (at[0] + (x if axis == 'x' else 0), at[1] + (x if axis == 'y' else 0), at[2] + j * .0052); s = (w1, .005, .0043) if axis == 'x' else (.005, w1, .0043)
            if axis == 'x' and -.03 < p[0] < .038 and .026 < p[2] < .098: continue
            o.append(box(s, p, 'brick', .0004, 1))
    return o
q += [box((.156, .004, .11), (0, .0525, .067), 'plaster', 0)][:0] + bricks(13, 20, (-.075, .048, .0145), 'x') + bricks(8, 20, (-.0785, -.045, .0145), 'y') + [box((.07, .002, .074), (.004, .0505, .0625), 'winSun', 0)] + [box((.0018, .003, .074), (.004 + (i - 1.5) * .0233, .0475, .0625), 'dark', .0002) for i in range(4)] + [box((.072, .003, .0018), (.004, .0475, z), 'dark', .0002) for z in (.0262, .05, .074, .099)]
q += [box((.09, .036, .005), (.012, .008, .044), 'oak', .0008)] + [box((.005, .005, .03), (.012 + sx * .04, .008 + sy * .013, .027), 'oak', .0006) for sx in (-1, 1) for sy in (-1, 1)]
q += [box((.012, .016, .004), (.03, .0, .0485), 'dark', .0008), box((.011, .008, .011), (.03, .006, .0555), 'dark', .001), box((.011, .006, .009), (.03, -.0075, .0545), 'dark', .001), cyl(.0014, .02, (.03, -.03, .053), 'steel', .0002, 10, (-90, 0, 0)), cyl(.0008, .016, (.022, -.0285, .053), 'steel', .0002, 8, (0, 90, 0)), box((.009, .007, .005), (.03, -.0012, .0605), 'alu', .0004)]
q += [cyl(.0065, .02, (-.045, -.02, .012), 'enamel', .001, 20), box((.022, .02, .024), (-.05, .025, .024), 'card', .0008), box((.018, .017, .015), (-.05, .025, .0435), 'card', .0008, rot=(0, 0, 14)), tube([(.012, .02, .115), (.012, .012, .108), (.012, .0, .098)], .0006, 'dark', 6), lathe([(.001, .006), (.008, 0), (.0085, 0), (.002, .0072)], (.012, 0, .09), 'enamel', 24, close=True)]
models['shop'] = keep(q, 'shop')
q = base(.13, .1, .01); bm = bmesh.new(); n = 26; g = []
for i in range(n + 1):
    row = []
    for j in range(n + 1): u, v = i / n * 2 - 1, j / n * 2 - 1; e = max(0, 1 - max(abs(u), abs(v)) ** 6); row.append(bm.verts.new((u * .062, v * .047, .01 + e * (.012 + .012 * math.exp(-(u * 1.1) ** 2 - (v * 1.6) ** 2) + .0025 * math.sin(u * 7 + 1) * math.cos(v * 5)))))
    g.append(row)
for i in range(n):
    for j in range(n): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
o = solid(bm, 'hill', 'grass'); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
q += [o, lathe([(.0052, .02), (.0028, .24), (0, .24)], m='white', n=32), prism(rounded(.0085, .024, .003, 4), .0085, (0, .003, .2385), 'white', .0015, 3), box((.0016, .0016, .002), (0, .011, .248), 'winRed', 0), box((.0022, .0005, .0045), (0, -.0053, .0255), 'dark', 0)]
models['turbine'] = keep(q, 'turbine')
q = [lathe([(0, -.0065), (.0028, -.006), (.0044, -.003), (.0046, .001), (0, .001)], m='white', n=24, rot=(90, 0, 0))]
q[0].data.transform(Matrix.Scale(-1, 4, (0, 0, 1))) if False else None
for i in range(3):
    bm = bmesh.new(); g = []
    for t in np.linspace(0, 1, 12):
        c1 = .0036 + .0078 * math.sin(min(1, t * 4.4) * math.pi / 2) * (1 - t) ** .75; th = .0032 * (1 - t) ** 1.3 + .0004; tw = math.radians(16 * (1 - t) ** 2 + 2); z = .003 + t * .13; g.append([bm.verts.new((x * math.cos(tw) - y * math.sin(tw), x * math.sin(tw) + y * math.cos(tw) - .001, z)) for x, y in [(-c1 * .3 + c1 * (.5 - .5 * math.cos(a)), th * math.sin(a) * (.6 if a > math.pi else 1)) for a in np.linspace(0, math.tau, 13)[:-1]]])
    for a, b in zip(g, g[1:]):
        for j in range(12): bm.faces.new((a[j], a[(j + 1) % 12], b[(j + 1) % 12], b[j]))
    bm.faces.new(g[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, 'blade', 'white'); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; o.matrix_world = Matrix.Rotation(i * math.tau / 3, 4, 'Y'); q.append(o)
keep(q, 'rotor')
# A tray that holds the piece of the Moon. Its top edge is where the dust ends.
R0 = 6.5 / 24; keep([lathe([(R0 - .02, -.036), (R0 + .012, -.036), (R0 + .0135, -.0345), (R0 + .0135, -.002), (R0 + .012, .0005), (R0 + .002, .0005), (R0 + .0005, -.001), (R0 - .001, -.012), (R0 - .02, -.03)], m='plinth', n=160, smooth=30, close=True), cyl(R0 - .015, .002, (0, 0, -.036), 'dark', 0, 96)], 'tray')
for n, o in P.items(): print(n, tris([o]))

at = dict(globe=(.62, .2), hall=(.31, .27), cell=(.02, .24), shop=(-.26, .25), turbine=(-.52, .26), rotor=(-.52, .243)) # for looks only
if 'look' in step:
    s = '/tmp/forge/moon/'; show = lambda **k: [setattr(o, 'hide_render', n not in k and n not in ('top', 'set')) or (n in k and setattr(o, 'location', k[n])) for n, o in P.items()]
    glow('bulb', 30, (1, .7, .42)); glow('winCold', 6, (.8, .9, 1)); glow('winWarm', 6, (1, .7, .4)); glow('winSun', 5, (1, .6, .25)); area((1.4, 1.2), (-.12, 2.1, .75), (-90, 0, 0), 14, (.35, .5, 1)); sky(color=(.002, .002, .003))
    area((.1, .1), (-.02, .06, .43), (0, 0, 0), 5, (1, .72, .42))
    show(lampFoot=(-.24, .34, 0), lampArm=(-.24, .34, .02), lampHead=(-.04, .34, .52), clothR=(-.47, .04, 0), gripper=(-.5, .06, .003), fingerR=(-.47, .06, .121), fingerL=(-.53, .06, .121), keys=(-.4, 0, .003), gear=(-.42, .09, .003), clothM=(.47, .04, 0), micrometer=(.44, .06, .003), dial=(.56, .08, .006), dialFace=(.56, .08, .006), needle=(.56, .08, .006), block=(.45, .13, .003), rule=(.46, -.04, .003), scraper=(.52, -.01, .003), laptop=(.02, .26, 0), laptopFace=(.02, .26, 0), notebook=(.26, .24, 0), pages=(.26, .24, 0), pencil=(.24, .17, .003), cup=(-.18, .2, 0), board=(.2, .37, 0), place=(0, .1, 0), plan=(.13, -.08, 0))
    shot(s + 'b1.png', (0, -1.3, .46), (0, .1, .05), 34, (1120, 630), 28, exposure=.6)
    show(monitor=(0, .12, .205), picture=(0, .12, .205), rail=(0, -.12, 0), box=(.26, -.1, 0), stop=(.26, -.076, .068), knob=(.26, -.136, .054)); shot(s + 'b2.png', (.1, -.85, .36), (.03, .02, .1), 32, (1120, 630), 24, exposure=.6)
    show(**{n: (*p, .0 if n != 'rotor' else .2425) for n, p in at.items()}, tray=(1.05, .06, .036)); shot(s + 'b3.png', (.1, -.6, .3), (.1, .3, .08), 26, (1120, 630), 24, exposure=.9); sys.exit()
hide = lambda *names: [setattr(o, 'hide_render', n not in names) for n, o in P.items()]
if 'set' in step:
    # The night in the window, and what the lamp throws back into the room, baked apart and added.
    w = area((1.5, 1.25), (-.12, 2.2, .73), (-90, 0, 0), 9, (.33, .5, 1)); d = area((.12, .12), (-.118, .044, .42), (0, 0, 0), 6, (1, .7, .4)); sky(color=(.0015, .0018, .0025)); hide('top', 'set'); out = {}
    for n in ('top', 'set'):
        d.hide_render = True; a = lightmap(P[n], '/tmp/forge/moon/work/x.webp', 1024 if n == 'set' else 512, 96); d.hide_render = False; w.hide_render = True; b = lightmap(P[n], '/tmp/forge/moon/work/x.webp', 1024 if n == 'set' else 512, 96, direct=False); w.hide_render = False
        save_light(a + b, f'{OUT}/moon-{n}-light.webp', 1.)
    glow('bulb', 26, (1, .7, .42)); hide('top', 'set', 'lampFoot', 'lampArm', 'lampHead'); P['lampFoot'].location = (-.38, .26, 0); P['lampArm'].location = (-.38, .26, .02); P['lampArm'].rotation_euler = (0, 0, -.69); P['lampHead'].location = (-.118, .044, .52); P['lampHead'].rotation_euler = (math.radians(-5), math.radians(-14), 0); panorama(OUT + '/moon-bench.hdr', (0, -.03, .06), 512, 128)
    for n in ('lampFoot', 'lampArm', 'lampHead'): P[n].location = (0, 0, 0); P[n].rotation_euler = (0, 0, 0)
    bpy.data.objects.remove(w); bpy.data.objects.remove(d)
if 'models' in step:
    sky(color=(.01, .013, .02)); glow('winCold', 5, (.8, .9, 1)); glow('winWarm', 7, (1, .72, .42)); glow('winSun', 3, (1, .62, .28)); glow('winRed', 3, (1, .1, .05))
    for n, o in models.items():
        hide(n); extra = []
        if n == 'shop': extra = [area((.03, .08), (-.01, .12, .13), (-62, 0, 14), .035, (1, .62, .3))]; 
        if n == 'turbine': extra = [area((.3, .3), (-.4, -.25, .2), (60, 0, -58), .55, (1, .74, .5)), area((.4, .4), (.4, .3, .4), (-50, 30, 0), .18, (.4, .55, 1))]
        if n == 'globe': extra = [area((.2, .2), (-.3, -.2, .3), (45, 0, -50), .3, (.7, .8, 1))]
        lightmap(o, f'{OUT}/moon-{n}-light.webp', 512, 96, top=2.)
        for e in extra: bpy.data.objects.remove(e)
if 'export' in step: export(OUT + '/moon-bench.glb')
