"""Everything that stands outside on the Moon: the rover that has stopped, the
buried workshop, its dish, radiator and arm, and four real stones (Poly Haven, CC0).
Origins: rover and wheel at the ground / the axle, sail at the foot of its mast,
shed at the base of the part inside it (the ground is 1.05 m lower)."""
from kit import *
fresh(); rnd = np.random.default_rng(8)
SURFACE['foil'] = ((.75, .6, .35), 1, .3); SURFACE['cells'] = ((.01, .015, .05), 0, .1); SURFACE['bag'] = ((.42, .4, .37), 0, .95)
def named(objs, n): return join(objs, n)
def crumple(size, at, m='foil', n=13, amp=.007, rot=(0, 0, 0)):
    """A box wrapped in thin foil: every facet catches the Sun differently."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=n, use_grid_fill=True)
    for v in bm.verts:
        p = v.co.copy(); q = Vector([math.copysign(min(abs(c), .5), c) for c in p]); d = Vector([a * b for a, b in zip(q, size)]); r = .018 # rounded corners
        inner = Vector([max(-s / 2 + r, min(s / 2 - r, c)) for c, s in zip(d, size)]); e = d - inner
        v.co = inner + (e.normalized() * r if e.length > 1e-6 else e) + Vector(rnd.normal(0, amp, 3))
    bmesh.ops.triangulate(bm, faces=bm.faces); o = place(solid(bm, 'foil', m), at, rot); return o
def strap(size, at, rot=(0, 0, 0)): return box(size, at, 'white', .002, rot=rot)
# Wheel: a springy metal band with bars that bite the dust. Axle along X. ----
W = []; Rw = .25
W += [ring(Rw - .012, Rw, .2, (-.1, 0, 0), 'alu', .001, 72, (0, 90, 0)), ring(Rw - .03, Rw - .012, .012, (-.1, 0, 0), 'steel', .001, 72, (0, 90, 0)), ring(Rw - .03, Rw - .012, .012, (.088, 0, 0), 'steel', .001, 72, (0, 90, 0))]
for i in range(24):
    a = i / 24 * 360
    for s in (-1, 1):
        o = box((.1, .008, .016), (0, 0, 0), 'alu', .001, 1); o.matrix_world = Matrix.Rotation(math.radians(a), 4, 'X') @ Matrix.Translation((s * .048, 0, Rw + .005)) @ Matrix.Rotation(math.radians(s * 20), 4, 'Z'); W.append(o)
for i in range(10):
    a = i / 10 * math.tau; pts = [(0.02, .07 * math.cos(a), .07 * math.sin(a)), (0.05, .13 * math.cos(a + .25), .13 * math.sin(a + .25)), (-.01, .19 * math.cos(a + .2), .19 * math.sin(a + .2)), (0.0, .235 * math.cos(a + .05), .235 * math.sin(a + .05))]; W.append(tube(pts, .006, 'steel', 6, smooth=5))
W += [cyl(.078, .1, (-.05, 0, 0), 'charcoal', .008, 40, (0, 90, 0)), cyl(.05, .03, (.05, 0, 0), 'ground', .004, 32, (0, 90, 0))] + [bolt((.082, .034 * math.cos(i * 1.047), .034 * math.sin(i * 1.047)), .005, (0, 90, 0)) for i in range(6)]
named(W, 'wheel')
# Rover. Forward is -Y. -------------------------------------------------------
V = []; g, wb = .62, .66
V += [box((.86, 1.3, .035), (0, 0, .5), 'alu', .006, 3), crumple((.78, 1.12, .2), (0, .02, .62), 'foil', 15, .006), box((.9, 1.34, .02), (0, 0, .735), 'white', .004, 3)]
for x in (-.435, .435): V += [box((.03, 1.3, .045), (x, 0, .72), 'alu', .003)] + [bolt((x + math.copysign(.016, x), y, .72), .006, (0, math.copysign(90, x), 0)) for y in np.arange(-.6, .61, .15)]
for s in (-1, 1): # rocker, steering motors, cables
    V += [cyl(.05, .06, (s * .43, .0, .56), 'charcoal', .004, 36, (0, 90 * s, 0)), box((.05, .74, .07), (s * .5, -.32, .585), 'paint', .012, 3, (-5, 0, 0)), box((.05, .74, .07), (s * .5, .32, .585), 'paint', .012, 3, (5, 0, 0))]
    for y in (-wb, wb):
        V += [cyl(.045, .15, (s * .5, y, .53), 'charcoal', .005, 36), cyl(.036, .06, (s * .5, y, .68), 'ground', .003, 30), box((.045, .06, .3), (s * .5, y, .4), 'alu', .006, 3), cyl(.05, .1, (s * .47, y, .25), 'charcoal', .006, 36, (0, 90 * s, 0))]
        V.append(tube([(s * .4, y * .6, .56), (s * .45, y * .85, .7), (s * .52, y * .97, .74), (s * .54, y * 1.02, .5), (s * .5, y * 1.05, .3)], .008, 'rubber', 8))
# On deck: boxes in foil, a rack of metal, a folded tool, camera mast, small dish.
V += [crumple((.34, .3, .24), (-.2, .42, .87), 'foil', 9, .005), strap((.36, .025, .25), (-.2, .36, .872)), strap((.36, .025, .25), (-.2, .48, .872)), crumple((.26, .22, .16), (.26, .48, .83), 'silver', 8, .005), box((.3, .34, .012), (.24, .12, .752), 'steel', .002)]
V += [box((.1, .098, .036), (.18 + .11 * (i % 2), .05 + .115 * (i // 2 % 3), .778 + .038 * (i // 6)), 'alu', .001, rot=(0, 0, float(rnd.normal(0, 1.5)))) for i in range(10)]
V += [box((.02, .36, .09), (x, .12, .79), 'dark', .003) for x in (.09, .39)]
V += [cyl(.022, .62, (.28, -.5, .74), 'alu', .002, 24), box((.3, .1, .09), (.28, -.51, 1.4), 'white', .012, 4), cyl(.036, .05, (.28, -.5, 1.33), 'charcoal', .004, 24)]
for x in (.2, .36): V += [cyl(.034, .03, (x, -.56, 1.4), 'dark', .004, 32, (90, 0, 0)), cyl(.026, .008, (x, -.588, 1.4), 'lens', .001, 32, (90, 0, 0))]
V += [cyl(.012, .34, (-.32, -.52, .74), 'alu', .002, 16), lathe([(0, 0), (.06, .006), (.12, .026), (.17, .056), (.172, .058), (.168, .06), (.12, .032), (0, .008)], (-.32, -.52, 1.09), 'white', 48, (-50, 20, 0), 'dish'), tube([(-.32, -.52, 1.09), (-.3, -.6, 1.2)], .005, 'dark', 6)]
V += [box((.12, .03, .05), (x, -.665, .64), 'dark', .006, 3) for x in (-.3, .3)] + [box((.1, .004, .034), (x, -.682, .64), 'headlamp', .001) for x in (-.3, .3)]
V += [tube([(-.36, .1, .75), (-.38, -.1, .78), (-.3, -.3, .76), (-.12, -.33, .77), (-.02, -.26, .78)], .007, 'rubber', 8), tube([(-.34, .1, .75), (-.35, -.12, .77), (-.27, -.27, .755), (-.12, -.29, .765), (.02, -.24, .775)], .007, 'orange', 8)]
V += [tube([(-.42, -.58, .75), (-.42, -.58, .92), (-.3, -.64, .92), (-.05, -.64, .92), (.07, -.6, .92), (.07, -.6, .75)], .009, 'alu', 8)]
# The post the sail turns on. Its lower bearing sits in the mount, bolted to this plate.
V += [box((.22, .22, .016), (0, -.12, .753), 'ground', .003), box((.012, .012, .3), (.085, -.045, .9), 'alu', .002), box((.012, .012, .3), (-.085, -.045, .9), 'alu', .002), box((.2, .13, .014), (0, -.1, 1.05), 'ground', .003), ring(.026, .05, .03, (0, -.12, 1.05), 'charcoal', .003, 40)]
named(V, 'rover')
# Sail: 1.25 x 1.15 m of cells on a mast. It turns about Z; its face looks to -Y.
P = [cyl(.01, .1, (0, 0, -.1), 'bright', .001, 32), cyl(.024, .52, (0, 0, -.0), 'alu', .002, 32), cyl(.034, .05, (0, 0, .28), 'charcoal', .003, 32)]
Z0, H, Wd = .5, 1.12, 1.3
P += [box((Wd + .04, .022, .03), (0, 0, z), 'alu', .004) for z in (Z0, Z0 + H)] + [box((.03, .022, H), (x, 0, Z0 + H / 2), 'alu', .004) for x in (-Wd / 2, 0, Wd / 2)] + [box((Wd, .006, H), (0, -.004, Z0 + H / 2), 'white', .001)]
for i in range(10):
    for j in range(8):
        x = -Wd / 2 + .02 + (i + .5) * (Wd - .04) / 10 + (.004 if i > 4 else -.004); z = Z0 + .018 + (j + .5) * (H - .036) / 8; P.append(box(((Wd - .04) / 10 - .005, .002, (H - .036) / 8 - .005), (x, -.0085, z), 'cells', .0005, 1, (float(rnd.normal(0, .18)), 0, float(rnd.normal(0, .18)))))
P += [tube([(0, .02, .3), (x * .5, .03, .42), (x, .02, Z0 + .3)], .009, 'alu', 8) for x in (-.4, .4)] + [box((Wd, .02, .02), (0, .014, Z0 + H * k), 'alu', .002) for k in (.33, .67)]
named(P, 'sail')
# Workshop shell ----------------------------------------------------------------
R, AX, Yf, Yb = 1.2, .16, -1.0, 1.5; FW, BW = (0., .27, .42), (.12, .46, .30); G = -1.05
A = [lathe([(R + .02, 0), (R + .035, 0), (R + .035, Yb - Yf), (R + .02, Yb - Yf)], (0, Yb, AX), 'alu', 96, (90, 0, 0), close=True)]
circle = [(1.235 * math.cos(a), AX + 1.235 * math.sin(a)) for a in np.linspace(0, math.tau, 97)[:-1]]
for y, w in ((Yf, FW), (Yb + .03, BW)):
    A.append(prism(circle, .03, (0, y, 0), 'shell', .0, rot=(90, 0, 0), holes=[(w[0], w[1], w[2] + .002)]))
def face(at, m, prof, n=96): return lathe(prof, at, m, n, (90, 0, 0), smooth=26, close=True)
A += [face((0, Yf + .02, AX), 'alu', [(1.13, 0), (1.29, 0), (1.29, .06), (1.275, .075), (1.145, .075), (1.13, .06)], 128), face((FW[0], Yf - .03, FW[1]), 'steel', [(FW[2] - .02, -.03), (FW[2] + .12, -.03), (FW[2] + .12, .03), (FW[2] + .1, .05), (FW[2] + .01, .05), (FW[2] - .02, .02)], 128), face((FW[0], Yf - .075, FW[1]), 'rubber', [(FW[2] - .012, 0), (FW[2] + .01, 0), (FW[2] + .01, .012), (FW[2] - .012, .012)], 96)]
A += [bolt((1.21 * math.cos(a), Yf - .055, AX + 1.21 * math.sin(a)), .014, (90, 0, 0), 'steel') for a in np.linspace(0, math.tau, 49)[:-1]] + [bolt((FW[0] + .485 * math.cos(a), Yf - .08, FW[1] + .485 * math.sin(a)), .013, (90, 0, 0), 'oxide') for a in np.linspace(0, math.tau, 25)[:-1]]
# A cover that swings over the window, hinged open to its left.
A += [cyl(.45, .03, (-.98, Yf - .3, FW[1]), 'shell', .012, 96, (90, 0, -62), 'cover'), cyl(.02, .3, (-.62, Yf - .09, FW[1] - .15), 'steel', .002, 20), box((.2, .05, .05), (-.68, Yf - .16, FW[1] + .09), 'alu', .006, rot=(0, 0, 40)), box((.2, .05, .05), (-.68, Yf - .16, FW[1] - .09), 'alu', .006, rot=(0, 0, 40))]
# Parts come out through a small hatch under the window.
A += [face((.34, Yf - .03, -.56), 'steel', [(.0, -.03), (.25, -.03), (.25, .03), (.23, .05), (0, .05)], 64), face((.34, Yf - .08, -.56), 'orange', [(0, 0), (.19, 0), (.2, .012), (.2, .03), (.17, .045), (0, .06)], 64), box((.05, .12, .05), (.59, Yf - .07, -.56), 'alu', .006), face((.34, Yf - .17, -.56), 'alu', [(.105, 0), (.125, 0), (.125, .02), (.105, .02)], 48)] + [box((.23, .012, .014), (.34, Yf - .18, -.56), 'alu', .003, rot=(0, r, 0)) for r in (30, 90, 150)] + [cyl(.02, .1, (.34, Yf - .1, -.56), 'steel', .002, 20, (90, 0, 0))]
A += [box((.56, .42, .03), (.34, Yf - .33, -.9), 'steel', .004), *[box((.03, .03, .16), (.34 + x, Yf - .33 + y, -.98), 'alu', .003) for x in (-.24, .24) for y in (-.17, .17)]]
A += [tube([(x, Yf - .06, -.35 + d), (x, Yf - .14, -.33 + d), (x, Yf - .14, .1 + d), (x, Yf - .06, .12 + d)], .012, 'yellow', 10) for x, d in ((.72, .1), (-.5, -.55))]
A += [box((.16, .06, .22), (.86, Yf - .06, .02), 'shell', .01, 3), box((.1, .012, .1), (.86, Yf - .095, .05), 'dark', .003), tube([(.86, Yf - .06, -.09), (.86, Yf - .1, -.4), (.9, Yf - .2, -.85), (1.05, Yf - .3, G + .02), (1.5, Yf - .5, G + .015), (2.2, Yf - .1, G + .015), (3.0, Yf + .3, G + .015)], .014, 'rubber', 10)]
A += [box((.06, .05, .09), (.86, Yf - .1, .78), 'dark', .008, 3), box((.045, .006, .07), (.86, Yf - .128, .78), 'headlamp', .001)]
A += [box((2.3, .16, .07), (0, y, G + .035), 'alu', .01, 3) for y in (-.7, .3, 1.2)] + [prism([(-1.0, 0), (1.0, 0), (.9, .26), (.5, .1), (0, .03), (-.5, .1), (-.9, .26)], .06, (0, y + .03, G + .05), 'alu', .006, rot=(90, 0, 0)) for y in (-.7, .3, 1.2)]
# Bags of dust, stacked over the drum against the cold and the stray rock.
def bag(at, rot, size, seed):
    r = np.random.default_rng(seed); nu, nv = 9, 7; bm = bmesh.new(); g = []; ph = r.uniform(0, 6.28, 6)
    for i in range(nu + 1):
        v = -math.pi / 2 + math.pi * i / nu; row = []
        for j in range(nv * 2):
            u = j / (nv * 2) * math.tau; p = lambda a, k: math.copysign(abs(a) ** k, a); x = p(math.cos(v), .45) * p(math.cos(u), .5); y = p(math.sin(v), .55); z = p(math.cos(v), .7) * p(math.sin(u), .85)
            w = 1 + .05 * math.sin(5 * y + ph[0]) + .04 * math.sin(7 * x + 3 * y + ph[1]) + .03 * math.sin(13 * y + ph[2]) * abs(x); row.append(bm.verts.new((x * size[0] / 2 * w, y * size[1] / 2, z * size[2] / 2 * w * (1 - .25 * abs(y) ** 3))))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for j in range(nv * 2): bm.faces.new((a[j], a[(j + 1) % (nv * 2)], b[(j + 1) % (nv * 2)], b[j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, 'bag', 'bag')
    for p in o.data.polygons: p.use_smooth = True
    o.matrix_world = Matrix.Translation(at) @ rot @ Matrix.Rotation(float(r.normal(0, .06)), 4, 'Z') @ Matrix.Rotation(float(r.normal(0, .05)), 4, 'X'); return o
B, k = [], 0
for lay, (rad, reach) in enumerate(((R + .115, 118), (R + .25, 0))):
    step = 15.0
    for ia, a in enumerate(np.arange(-reach, reach + 1, step)):
        for j in range(5):
            y = Yf + .33 + j * .5 + (.25 if ia % 2 else 0) - .12
            if y > Yb + .1: continue
            t = math.radians(a + rnd.normal(0, .9)); at = (rad * math.sin(t), y + rnd.normal(0, .015), AX + rad * math.cos(t) + .01); B.append(bag(at, Matrix.Rotation(t, 4, 'Y'), (.37, .53, .19), k)); k += 1
for s in (-1, 1): # a second pile round the foot
    for c in range(4):
        for j in range(5): y = Yf + .4 + j * .5 + (.25 if c % 2 else 0) - .1; B.append(bag((s * (1.56 - .1 * c + rnd.normal(0, .02)), y, G + .1 + c * .165), Matrix.Rotation(s * math.radians(4), 4, 'Y'), (.42, .54, .2), k)); k += 1
for i in range(7): B.append(bag((1.95 + .24 * (i % 3), -.3 + .45 * (i // 3), G + .09 + (.16 if i == 6 else 0)), Matrix.Rotation(.3 * i, 4, 'Z'), (.4, .54, .2), 900 + i))
named(A, 'shed'); named(B, 'bags')
# Dish on a tripod, pointing home; a radiator held edge-on to the Sun; an arm. ---
D = [lathe([(0, 0), (.15, .012), (.3, .05), (.42, .105), (.43, .11), (.424, .116), (.3, .06), (.15, .022), (0, .01)], (0, 0, 0), 'white', 72, (96, 0, 0), 'dish')]
D += [tube([(.1 * math.cos(a), .0, .1 * math.sin(a)), (.26 * math.cos(a), -.02, .26 * math.sin(a)), (.4 * math.cos(a), .075, .4 * math.sin(a))], .007, 'alu', 6) for a in np.linspace(0, math.tau, 9)[:-1]] + [tube([(.36 * math.cos(a), .08, .36 * math.sin(a)), (0, .36, .03)], .005, 'alu', 6) for a in (.5, 2.6, 4.7)] + [cyl(.03, .05, (0, .35, .03), 'dark', .004, 24, (90, 0, 0)), box((.1, .1, .12), (0, -.07, -.02), 'charcoal', .01, 3), cyl(.03, .5, (0, -.06, -.58), 'alu', .003, 24)]
D += [tube([(0, -.06, -.45), (.62 * math.cos(a), -.06 + .62 * math.sin(a), -1.5)], .016, 'alu', 10) for a in (.4, 2.5, 4.6)] + [cyl(.06, .02, (.62 * math.cos(a), -.06 + .62 * math.sin(a), -1.51), 'steel', .004, 24) for a in (.4, 2.5, 4.6)] + [box((.04, .02, .02), (0, -.135, .02), 'beacon', .003)]
named(D, 'dish')
F = [box((2.4, .035, 1.5), (0, 0, 1.15), 'white', .006, 3)] + [box((.02, .05, 1.52), (x, 0, 1.15), 'alu', .004) for x in np.linspace(-1.2, 1.2, 5)] + [box((2.44, .05, .03), (0, 0, z), 'alu', .004) for z in (.4, 1.9)] + [tube([(x, y, .0), (x * .9, 0, .5)], .018, 'alu', 8) for x in (-1, 1) for y in (-.35, .35)] + [tube([(1.2, 0, .45), (1.35, 0, .25), (1.6, -.1, .03), (2.4, -.4, .02)], .02, 'foil', 10), tube([(1.2, 0, 1.85), (1.4, 0, 1.2), (1.66, -.1, .03), (2.4, -.46, .02)], .02, 'foil', 10)]
named(F, 'radiator')
# A small crane that lifts parts from the hatch to whatever stands beside it.
C = [box((.4, .4, .05), (0, 0, .025), 'alu', .01, 3), cyl(.1, .14, (0, 0, .05), 'charcoal', .01, 48), cyl(.085, .1, (0, 0, .19), 'shell', .01, 48), cyl(.07, .22, (-.11, 0, .36), 'charcoal', .008, 40, (0, 90, 0))]
C += [tube([(.0, 0, .36), (.03, -.02, .75), (.05, -.04, 1.2)], .042, 'shell', 20, smooth=6), cyl(.06, .19, (-.05, -.04, 1.22), 'charcoal', .008, 40, (0, 90, 0)), tube([(.06, -.04, 1.22), (.12, -.4, 1.36), (.18, -.78, 1.44)], .034, 'shell', 18, smooth=6), cyl(.045, .14, (.11, -.8, 1.44), 'charcoal', .006, 32, (0, 90, 0)), cyl(.03, .2, (.18, -.8, 1.24), 'shell', .005, 28), box((.09, .06, .05), (.18, -.8, 1.21), 'dark', .006, 3), box((.014, .04, .09), (.147, -.8, 1.15), 'alu', .002), box((.014, .04, .09), (.213, -.8, 1.15), 'alu', .002), tube([(.06, .05, .2), (.12, .06, .7), (.13, .02, 1.2), (.17, -.35, 1.42), (.24, -.75, 1.5)], .01, 'rubber', 8)]
named(C, 'crane')
with bpy.data.libraries.load('/tmp/forge/moon/work/rocks.blend') as (a, b): b.objects = [n for n in a.objects if n.startswith('rock')]
for o in b.objects:
    bpy.context.collection.objects.link(o); o.data.materials.clear(); o.data.materials.append(mat('stone'))
    # The same stone with a tenth of the faces, for the many that are far away.
    q = o.copy(); q.data = o.data.copy(); q.name = o.name.replace('rock', 'pebble'); bpy.context.collection.objects.link(q); d = q.modifiers.new('d', 'DECIMATE'); d.ratio = .13; apply([q])
for o in meshes(): print(o.name, tris([o]) if not o.modifiers else '')
if 'look' in sys.argv:
    P = bpy.data.objects; P['sail'].location = (0, -.12, 1.08); P['sail'].rotation_euler[2] = .6
    for i, (x, y) in enumerate(((-g, -wb), (g, -wb), (-g, wb), (g, wb))):
        w = bpy.data.objects.new(f'w{i}', P['wheel'].data); bpy.context.collection.objects.link(w); w.location = (x, y, .25)
    for n in ('shed', 'bags'): P[n].location = (-3.4, 2, 1.05)
    P['dish'].location = (-1.2, 3.2, 1.52); P['radiator'].location = (-6, 3.6, 0); P['crane'].location = (-1.6, .4, 0); P['wheel'].hide_render = True
    for i in range(4): P[f'rock{i}'].location = (1.4 + i * .5, -1, 0); P[f'rock{i}'].scale = (.3,) * 3
    box((60, 60, .1), (0, 0, -.05), 'concrete', 0); l = bpy.data.lights.new('sun', 'SUN'); l.energy = 5; l.angle = .009; o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o); o.rotation_euler = Vector((.784, .588, -.199)).to_track_quat('-Z', 'Y').to_euler(); sky(color=(.01, .01, .01))
    s = '/tmp/forge/moon/'; shot(s + 'out1.png', (-.4, -7.2, 1.3), (-1.4, 0, 1.), 40, (1200, 675), 20); shot(s + 'out2.png', (-1.2, -2.4, 1.5), (0, 0, .85), 40, (1000, 640), 20)
else: export(OUT + '/moon-out.glb')
