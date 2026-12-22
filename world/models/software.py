"""Things on the bench in Sell the thinking: a machine vise in four pieces, a
laser grate and its nozzle, the thin-walled housing, the thin plate, a mandrel
that holds from inside, a brass tag, key 1, a scrap bin and a small clay mill.

Metres, Z up. The vise opens along Y: the fixed jaw is at the back (+Y).
python software.py look out | export out.glb kerf.json"""
from kit import *
import json
import weeks_shop as W
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, '..', '..')
RX = os.environ.get('RX5', '/tmp/claude-0/s/183803141104/scratchpad/weeks/rx5b.json')
SURFACE.update(enamel=((.05, .12, .1), 0, .3), putty=((.5, .52, .47), 0, .5), iron=((.12, .12, .125), .3, .6), stainless=((.6, .6, .6), 1, .3), coffee=((.04, .02, .01), 0, .2), grey=((.3, .34, .32), 0, .45), towerG=((.02, .3, .15), 0, .3))
fresh()
JAW = .152                                         # jaw width
def ways(): return prism([(-.047, 0), (.047, 0), (.047, .016), (.055, .016), (.055, .024), (-.055, .024), (-.055, .016), (-.047, .016)], .30, (0, .02, .058), 'ground', .0008, 1, (90, 0, 0))
def vise():
    """A six inch machine vise. Bed top z = .082, jaw top z = .127."""
    B = [prism(rounded(.2, .4, .02), .016, (0, 0, .0), 'iron', .002), box((.15, .37, .03), (0, 0, .029), 'iron', .006, 3), box((.056, .34, .026), (0, .0, .052), 'dark', .002), ways()]
    B += [box((.016, .32, .04), (s * .067, .01, .056), 'iron', .004, 3) for s in (-1, 1)]
    # Fixed jaw: a ribbed casting with a ground, stepped jaw plate screwed on.
    B += [prism([(0, 0), (.062, 0), (.062, .02), (.03, .046), (0, .046)], JAW, (0, .085, .081), 'iron', .003, 3, (90, 0, 90))] + [box((.012, .05, .03), (x, .118, .094), 'iron', .003) for x in (-.06, -.02, .02, .06)]
    B += [box((JAW, .013, .045), (0, .0785, .1045), 'ground', .0006, 1)] + [bolt((x, .0715, .1), .0055, (90, 0, 0), 'oxide') for x in (-.05, .05)]
    # Clamps, T bolts and washers that hold it to the bench plate.
    for s in (-1, 1):
        for y in (-.115, .13): B += [box((.045, .03, .012), (s * .108, y, .022), 'oxide', .002), cyl(.011, .003, (s * .115, y, .028), 'steel', n=24), cyl(.009, .009, (s * .115, y, .031), 'oxide', .0008, 6), cyl(.005, .018, (s * .115, y, .031), 'steel', n=16)]
    # Raised numbers on the casting, a maker's plate with no maker, an oil cup.
    B += [box((.05, .0016, .014), (-.0, -.1865, .03), 'brass', .0005)] + [cyl(.0016, .001, (x, -.1872, .03), 'steel', rot=(90, 0, 0), n=10) for x in (-.021, .021)] + [box((.0012, .008, .0006), (.047 + .0, .02 - i * .01, .0824), 'dark', 0) for i in range(14)]
    B += [box((.24, .44, .012), (0, 0, -.006), 'steel', .0015)]
    # The moving jaw, its plate and the block the screw pushes. Origin: jaw face at y = 0.
    M = [prism([(0, 0), (-.1, 0), (-.1, .012), (-.082, .018), (-.044, .036), (-.03, .0475), (0, .0475)], .062, (0, -.013, .082), 'iron', .0035, 3, (90, 0, 90)), prism([(0, 0), (-.034, 0), (-.034, .02), (-.022, .045), (0, .045)], JAW, (0, -.013, .082), 'iron', .003, 3, (90, 0, 90))]
    M += [prism([(0, 0), (-.062, 0), (-.062, .008), (-.026, .036), (0, .036)], .009, (x, -.013, .082), 'iron', .002, 2, (90, 0, 90)) for x in (-.066, -.044, .044, .066)] + [box((JAW, .013, .045), (0, -.0065, .1045), 'ground', .0006, 1), box((.05, .06, .03), (0, -.05, .066), 'iron', .003)] + [bolt((x, .0005, .1), .0055, (-90, 0, 0), 'oxide') for x in (-.05, .05)]
    M += [box((.146, .034, .006), (0, -.09, .085), 'ground', .0006, 1)] + [bolt((x, -.09, .088), .0045) for x in (-.056, .056)] + [cyl(.0062, .004, (0, -.083, .0985), 'brass', .0008, 24, (24, 0, 0)), cyl(.0024, .004, (0, -.0846, .102), 'brass', .0004, 16, (24, 0, 0))]
    S = [cyl(.0125, .3, (0, -.33, .05), 'steel', .001, 32, (-90, 0, 0))] + [lathe([(.0122, 0), (.0136, .0011), (.0136, .0021), (.0122, .0032)], (0, -.3 + i * .004, .05), 'steel', 32, (-90, 0, 0)) for i in range(0)] + [thread()] + [cyl(.021, .03, (0, -.215, .05), 'iron', .003, 32, (-90, 0, 0)), box((.075, .022, .06), (0, -.196, .048), 'iron', .006, 3)]
    # Crank handle. Origin: the end of the screw.
    H = [cyl(.017, .03, (0, -.03, 0), 'iron', .003, 32, (-90, 0, 0)), prism(rounded(.022, .15, .0105), .012, (0, -.018, .06), 'iron', .003, 3, (90, 0, 0)), cyl(.007, .012, (0, -.03, .122), 'steel', rot=(90, 0, 0), n=16), lathe([(0, 0), (.009, 0), (.011, .012), (.0115, .04), (.009, .062), (.006, .068), (0, .069)], (0, -.034, .122), 'wood', 28, (90, 0, 0)), cyl(.007, .004, (0, -.032, 0), 'steel', rot=(90, 0, 0), n=6)]
    P = [box((.13, .008, .02), (0, y, .01), 'ground', .0004, 1) for y in (-.026, .026)]
    return [join(B, 'viseBody'), join(M, 'viseJaw'), join(S, 'viseScrew'), join(H, 'viseHandle'), join(P, 'parallels')]

def thread():
    """The screw's square thread, wound as one strip."""
    bm = bmesh.new(); n, turns, p = 16, 58, .004; Q = [(.0122, 0), (.0138, .0009), (.0138, .0022), (.0122, .0031)]; last = None
    for i in range(n * turns + 1):
        a = math.tau * i / n; row = [bm.verts.new((r * math.cos(a), -.3 + p * i / n + y, .05 + r * math.sin(a))) for r, y in Q]
        if last: [bm.faces.new((last[k], row[k], row[k + 1], last[k + 1])) for k in range(3)]
        last = row
    o = solid(bm, 'thread', 'steel'); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    for q in o.data.polygons: q.use_smooth = True
    o.data.set_sharp_from_angle(angle=.6); return o

def grate():
    """The bed of a laser cutter in small: slats with worn points."""
    G = [box((.36, .012, .06), (0, s * .125, .03), 'iron', .002) for s in (-1, 1)] + [box((.012, .262, .06), (s * .18, 0, .03), 'iron', .002) for s in (-1, 1)] + [box((.36, .25, .003), (0, 0, .002), 'dark', 0)]
    r = np.random.default_rng(4)
    for i in range(13):
        pts = [(-.119, 0), (.119, 0)]; n = 14
        for k in range(n, -1, -1):
            y = -.119 + .238 * k / n; pts.append((y, .044 + r.uniform(-.0012, .0008)))
            if k: pts += [(y - .0045, .036), (y - .0125, .036)]
        G.append(prism(pts, .0022, (-.156 + i * .026, 0, .012), 'steel', 0, 1, (90, 0, 90)))
    N = [lathe([(.0006, 0), (.003, 0), (.0085, .012), (.0115, .024), (.0115, .03), (.0006, .03)], (0, 0, 0), 'copper', 40), cyl(.0135, .012, (0, 0, .03), 'steel', .001, 40), lathe([(.0132, 0), (.017, .004), (.017, .05), (.0215, .058), (.0215, .15), (0, .15)], (0, 0, .042), 'iron', 40), cyl(.0035, .12, (.027, 0, .05), 'dark', n=12), tube([(-.021, 0, .11), (-.05, 0, .12), (-.07, .0, .2), (-.08, 0, .34)], .004, 'rubber', 10), box((.05, .05, .13), (0, .03, .16), 'putty', .004), tube([(.027, 0, .17), (.04, 0, .24), (.02, .02, .34)], .0045, 'rubber', 10)]
    return [join(G, 'grate'), join(N, 'nozzle')]

def body(V, F, name, m, sharp=.5):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in V], [], [tuple(int(i) for i in q) for q in F]); me.materials.append(mat(m)); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-6); bm.to_mesh(me); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=sharp); return o
def housing():
    d = json.load(open(RX)); V = np.array(d['v'], 'f8') / 1000; V[:, 2] += .026; o = body(V, d['f'], 'housing', 'machined', .4); q = o.modifiers.new('less', 'DECIMATE'); q.decimate_type = 'DISSOLVE'; q.angle_limit = .006; apply([o]); t = o.modifiers.new('tri', 'TRIANGULATE'); apply([o]); q = o.modifiers.new('fewer', 'DECIMATE'); q.ratio = .46; apply([o]); return o
def plate():
    """The 3 mm plate, and the loops a laser follows round it."""
    b = open(os.path.join(REPO, 'src/assets/examples/LP-240.stl'), 'rb').read(); n = int(np.frombuffer(b, '<u4', 1, 80)[0]); a = np.frombuffer(b, np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]), n, 84)
    V = a['v'].reshape(-1, 3).astype('f8') / 1000; o = body(V, np.arange(n * 3).reshape(-1, 3), 'plate', 'stainless', .5); q = o.modifiers.new('less', 'DECIMATE'); q.decimate_type = 'DISSOLVE'; q.angle_limit = .01; apply([o]); t = o.modifiers.new('tri', 'TRIANGULATE'); apply([o])
    top = np.abs(a['v'][:, :, 2] - 3).max(1) < 1e-3; E = {}; key = lambda p: (round(float(p[0]), 3), round(float(p[1]), 3))
    for t in a['v'][top]:
        for i in range(3): p, q = key(t[i]), key(t[(i + 1) % 3]); E[(p, q)] = 1
    out = {p: q for p, q in E if (q, p) not in E}; loops = []
    while out:
        p0 = next(iter(out)); L = [p0]; p = out.pop(p0)
        while p != p0 and p in out: L.append(p); p = out.pop(p)
        loops.append(L)
    loops.sort(key=lambda L: -len(L) if False else np.ptp(np.array(L)[:, 0])); json.dump([[round(c, 2) for p in L for c in p] for L in loops], open(sys.argv[3], 'w'), separators=(',', ':')) if len(sys.argv) > 3 else None
    print('loops', [(len(L), round(float(np.ptp(np.array(L)[:, 0])), 1)) for L in loops]); return o
def mandrel():
    """Three segments pushed outwards by a cone: it holds a ring from inside. Sits on the vise bed."""
    M = [prism(rounded(.13, .13, .012), .014, (0, 0, 0), 'ground', .001), cyl(.062, .012, (0, 0, .014), 'steel', .0015, 96), cyl(.012, .01, (0, 0, .054), 'oxide', .001, 6), lathe([(0, 0), (.02, 0), (.014, .028), (0, .028)], (0, 0, .026), 'ground', 48)]
    for k in range(3):
        a = np.radians(np.linspace(-56, 56, 25)); pts = [(.0478 * math.cos(t), .0478 * math.sin(t)) for t in a] + [(.021 * math.cos(t), .021 * math.sin(t)) for t in a[::-1]]; M.append(prism(pts, .025, (0, 0, .026), 'oxide', .0008, 1, (0, 0, 120 * k + 30)))
        t = math.radians(120 * k + 30); M.append(bolt((.035 * math.cos(t), .035 * math.sin(t), .051), .004))
    return join(M, 'mandrel')

def small():
    # The brass tag a reason is stamped on. Its letters are pressed in by the page.
    t = prism(rounded(.088, .052, .0065), .0018, (0, 0, 0), 'brass', .00045, 2, holes=[[(.0030 * math.cos(a), .0195 + .0030 * math.sin(a)) for a in np.linspace(0, math.tau, 25)[:-1]]]); r = lathe([(.0085 + .0008 * math.cos(a), .0008 * math.sin(a)) for a in np.linspace(0, math.tau, 9)[:-1]], (0, 0, 0), 'steel', 28, close=True); r.data.transform(Matrix.Translation((0, .0195 + .0078, .0009)) @ Matrix.Rotation(math.radians(72), 4, 'Y')); tag = join([t, r], 'tag')
    # Key 1 of 2. The same brass key as models/cells.py makes for the other lock.
    XP = (0, 90, 0); K = [ring(.0095, .0150, .0034, (0, 0, 0), 'brass', .0007, 48), ring(.003, .0062, .0040, (.0165, 0, -.0003), 'brass', .0005, 28), cyl(.0033, .050, (.0195, 0, .0017), 'brass', .0006, 24, XP), box((.013, .012, .0024), (.0615, -.0075, .0017), 'brass', .0004, 2), box((.003, .013, .0026), (.0585, -.009, .0017), 'dark', 0), cyl(.0042, .003, (.028, 0, .0017), 'brass', .0005, 24, XP)]
    key = join(K, 'key')
    # Scrap bin with old mistakes in it.
    b = [box((.3, .004, .16), (0, s * .1, .08), 'enamel', .001, 1) for s in (-1, 1)] + [box((.004, .2, .16), (s * .15, 0, .08), 'enamel', .001, 1) for s in (-1, 1)] + [box((.3, .2, .004), (0, 0, .002), 'enamel', .001, 1)] + [cyl(.0045, .3, (-.15, s * .1, .16), 'steel', rot=(0, 90, 0), n=10) for s in (-1, 1)] + [cyl(.0045, .2, (s * .15, .1, .16), 'steel', rot=(90, 0, 0), n=10) for s in (-1, 1)]; q = np.random.default_rng(8)
    for i in range(22): x, y, z = q.uniform(-.11, .11), q.uniform(-.065, .065), .02 + .0035 * i; b.append(ring(q.uniform(.012, .02), q.uniform(.026, .042), q.uniform(.008, .02), (x, y, z), str(q.choice(['alu', 'steel', 'bright', 'cast'])), .0008, 24, tuple(q.uniform(-70, 70, 3))) if i % 2 else box(tuple(q.uniform(.02, .07, 3)), (x, y, z), str(q.choice(['alu', 'steel', 'cast'])), .001, 1, tuple(q.uniform(-60, 60, 3))))
    return [tag, key, join(b, 'scrap')]

def cutter():
    """A 10 mm end mill in its holder, light enough to hang in the air. Origin: the tip."""
    R, H, N, S = .005, .024, 36, 26; bm = bmesh.new(); rows = []
    for j in range(S + 1):
        z = H * j / S; row = []
        for i in range(N):
            t = math.tau * i / N; u = (t * 4 / math.tau) % 1; r = R * (1 - .42 * math.sin(math.pi * min(1, u / .72)) ** 1.4 * (1 - .9 * max(0, (z - H * .82) / (H * .18)))) if u < .72 else R; a = t + z * math.tan(math.radians(36)) / R; row.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(N): bm.faces.new((a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]))
    bm.faces.new(rows[0][::-1]); m = solid(bm, 'mill', 'carbide')
    for p in m.data.polygons: p.use_smooth = True
    m.data.set_sharp_from_angle(angle=.7)
    C = [m, cyl(R, .014, (0, 0, H), 'bright', 0, 24), lathe([(R, .037), (.0118, .0375), (.0135, .040), (.0135, .054), (R, .054)], m='oxide', n=36), lathe([(0, .054), (.0125, .054), (.0125, .060), (.0165, .068), (.0165, .094), (.0225, .096), (.0225, .104), (.0205, .106), (.0205, .109), (.0225, .111), (.0225, .118), (0, .118)], m='ground', n=48)] + [box((.0035, .0022, .010), (.0136 * math.cos(a), .0136 * math.sin(a), .047), 'dark', 0, rot=(0, 0, math.degrees(a) + 90)) for a in np.arange(6) * math.tau / 6]
    P = [q.copy() for q in C[:3]]
    for q in P: q.data = q.data.copy(); bpy.context.collection.objects.link(q)
    P += [lathe([(0, .054), (.0125, .054), (.0125, .058), (.0145, .062), (.0145, .070), (.0135, .071), (0, .071)], m='ground', n=40)]
    return [join(C, 'cutter'), join(P, 'tip')]

# Four real mills, sixteen times too small ------------------------------------
def slots(L, W, z, n=4): return [box((L, .016, .02), (0, (i - (n - 1) / 2) * W / n, z), 'dark', 0) for i in range(n)]
def bridge():
    """A bridge mill: the long table runs under a beam on two legs."""
    b, w = 'blue', 'white'; P = [box((3.1, 1.25, .34), (0, 0, .17), 'charcoal', .03, 2), box((2.8, .95, .14), (0, 0, .52), 'steel', .01, 1), *slots(2.8, .9, .585, 5), box((2.9, 1.05, .12), (0, 0, .4), 'steel', .01, 1)]
    P += [box((.4, .62, 1.75), (s * 1.42, .18, .87), b, .05, 3) for s in (-1, 1)] + [box((.42, .5, .1), (s * 1.42, .18, 1.72), w, .03, 2) for s in (-1, 1)] + [box((3.3, .46, .5), (0, .2, 1.98), b, .05, 3), box((2.7, .02, .05), (0, -.04, 2.1), 'bright', .004, 1), box((2.7, .02, .05), (0, -.04, 1.86), 'bright', .004, 1), box((3.0, .4, .06), (0, .2, 2.25), w, .02, 2)]
    P += [box((.62, .16, .74), (.32, -.12, 1.98), w, .04, 3), box((.36, .34, 1.12), (.32, -.34, 1.92), b, .04, 3), box((.38, .36, .05), (.32, -.34, 1.42), w, .01, 1), cyl(.12, .18, (.32, -.34, 1.2), 'steel', .01, 28), cyl(.05, .09, (.32, -.34, 1.11), 'ground', .004, 18), cyl(.028, .16, (.32, -.34, .97), 'carbide', .002, 12)]
    P += [box((1.25, .56, .3), (.3, -.05, .74), 'alu', .015, 2)] + [box((.3, .34, .012), (.3 + x, -.05, .888), 'ground', .004, 1) for x in (-.38, .02, .42)] + [box((.07, .16, .1), (.3 + x, -.4, .64), 'oxide', .01, 1) for x in (-.5, 0, .5)]
    P += [box((.16, .06, .9), (-1.75, -.3, .5), 'charcoal', .02, 2), box((.4, .08, .34), (-1.75, -.36, 1.12), w, .03, 2), box((.3, .01, .2), (-1.75, -.402, 1.14), 'screen', 0), tube([(1.5, .3, 2.2), (1.2, .4, 2.7), (.6, .2, 2.7), (.4, .05, 2.4)], .045, 'dark', 8)] + [box((.02, 1.0, .03), (-1.4 + i * .045, 0, .47), 'dark', 0) for i in range(4)]
    return P
def trunnion():
    """A five axis mill: the part sits in a cradle that tips under the spindle."""
    d, w, r = 'charcoal', 'paintwhite', 'red'; P = [box((2.0, 1.75, .62), (0, 0, .31), d, .05, 3), box((2.0, .5, 2.35), (0, .66, 1.18), w, .06, 3), box((.09, 1.3, 1.5), (-.98, -.2, 1.35), w, .03, 2), box((.09, 1.3, .5), (.98, -.2, .85), w, .03, 2), box((2.0, 1.2, .1), (0, -.1, 2.3), w, .04, 3), box((2.02, .03, .08), (0, -.88, .6), r, .01, 1), box((2.02, .03, .08), (0, -.7, 2.3), r, .01, 1)]
    P += [cyl(.3, .26, (s * .86 - (.13 if s > 0 else .13), -.12, 1.12), 'grey', .03, 40, (0, 90, 0)) for s in (-1, 1)] + [cyl(.2, .02, (s * .72 - .01, -.12, 1.12), 'bright', .004, 32, (0, 90, 0)) for s in (-1, 1)]
    C = [box((1.25, .3, .1), (0, 0, -.24), 'steel', .02, 2), box((.1, .3, .34), (-.6, 0, -.1), 'steel', .02, 2), box((.1, .3, .34), (.6, 0, -.1), 'steel', .02, 2), cyl(.32, .1, (0, 0, -.2), 'steel', .008, 48), cyl(.3, .02, (0, 0, -.1), 'ground', .003, 48), *[box((.6, .02, .006), (0, 0, -.079), 'dark', 0, rot=(0, 0, a)) for a in (0, 60, 120)], cyl(.13, .16, (0, 0, -.08), 'alu', .006, 32)] + [box((.05, .16, .012), (.15 * math.cos(a), .15 * math.sin(a), .04), 'alu', .003, 1, (25, 0, math.degrees(a))) for a in np.arange(9) * math.tau / 9]
    c = join(C, 'cradle'); c.data.transform(Matrix.Translation((0, -.12, 1.12)) @ Matrix.Rotation(math.radians(24), 4, 'X')); P.append(c)
    P += [box((.62, .5, .62), (0, .2, 2.0), d, .05, 3), cyl(.15, .26, (0, -.02, 1.66), 'steel', .01, 32), cyl(.075, .1, (0, -.02, 1.58), 'ground', .004, 24), cyl(.024, .14, (0, -.02, 1.45), 'carbide', .002, 12), box((1.7, .02, 1.3), (0, .4, 1.45), 'steel', .004, 1)] + [box((1.0, .012, .14), (0, .385, 1.0 + i * .14), 'steel', .003, 1) for i in range(5)]
    P += [box((.36, .12, .6), (1.16, -.72, 1.45), d, .03, 2, (0, 0, -18)), box((.28, .01, .22), (1.14, -.785, 1.56), 'screen', 0, rot=(0, 0, -18)), cyl(.03, .1, (.75, .5, 2.35), 'steel', n=10), cyl(.05, .09, (.75, .5, 2.45), 'yellow', .005, 14), cyl(.05, .09, (.75, .5, 2.55), r, .005, 14)]
    return P
def mills():
    out = []
    for name, P, k, share in (('millA', W.mill(), 1 / 15, .42), ('millB', [o for o in W.cell() if max(v.co.z for v in o.data.vertices) < 3], 1 / 18, .4), ('millC', bridge(), 1 / 20, .75), ('millD', trunnion(), 1 / 17, .7)):
        o = join(P, name); d = o.modifiers.new('less', 'DECIMATE'); d.ratio = share; d.use_collapse_triangulate = True; apply([o]); o.data.transform(Matrix.Scale(k, 4)); out.append(o)
    return out
def dial():
    """A big dial on a foot. The page draws its face. Centre of the face at the origin, facing -Y."""
    P = [lathe([(.0515, -.006), (.0545, -.008), (.057, -.004), (.057, .008), (.053, .012), (.0515, .012), (.0515, -.006)], m='bright', n=72, rot=(-90, 0, 0)), cyl(.0525, .006, (0, .003, 0), 'charcoal', .001, 48, (-90, 0, 0)), cyl(.006, .012, (0, 0, .055), 'steel', .001, 16), cyl(.0085, .007, (0, 0, .066), 'bright', .0012, 20), box((.014, .010, .05), (0, .012, -.045), 'oxide', .002, 2), box((.07, .040, .010), (0, .012, -.0655), 'oxide', .003, 2)]
    return join(P, 'dial')

# Where the planning is done ---------------------------------------------------
def corner():
    """The programmer's end of the bench: a board, a clock, a screen and a chair."""
    L, H = .96, .50; F = [box((L, .012, H), (0, 0, H / 2), 'putty', .002, 1)] + [box((L + .024, .022, .022), (0, 0, z), 'steel', .003, 2) for z in (0, H)] + [box((.022, .022, H), (s * L / 2, 0, H / 2), 'steel', .003, 2) for s in (-1, 1)] + [box((.03, .05, .012), (s * .36, .01, -.004), 'iron', .003, 1) for s in (-1, 1)] + [bolt((s * (L / 2), -.011, z), .004, (90, 0, 0)) for s in (-1, 1) for z in (.03, H - .03)]
    F += [cyl(.0022, .0012, (x * .03, -.0062, z * .03 + .035), 'dark', 0, 6, (90, 0, 0)) for x in range(6, 16) for z in range(0, 5)]
    C = [lathe([(0, -.012), (.074, -.012), (.080, -.006), (.082, .010), (.078, .020), (.0725, .020), (.0715, .010), (0, .010)], m='charcoal', n=64, rot=(90, 0, 0)), lathe([(.0715, .014), (.0725, .0205), (.0775, .0205), (.079, .016)], m='bright', n=64, rot=(90, 0, 0))]
    M = [box((.44, .018, .27), (0, 0, .245), 'dark', .006, 3), box((.422, .002, .243), (0, -.0088, .249), 'screen', 0), box((.05, .012, .14), (0, .018, .13), 'charcoal', .004, 2), box((.22, .16, .010), (0, .01, .005), 'charcoal', .004, 2), cyl(.018, .03, (0, .012, .2), 'charcoal', .002, 20, (-90, 0, 0)), box((.006, .002, .003), (.2, -.0095, .1175), 'towerG', 0)]
    K = [box((.36, .125, .012), (0, 0, .009), 'charcoal', .004, 2, (4, 0, 0))] + [box((.019, .019, .007), (-.156 + c * .024 + (r % 2) * .004, .042 - r * .024, .019 - r * .0017), 'dark', .0025, 1, (4, 0, 0)) for r in range(4) for c in range(14 if r < 3 else 0)] + [box((.13, .019, .007), (-.02, -.03, .0135), 'dark', .0025, 1, (4, 0, 0))]; mo = lathe([(0, .026), (.014, .024), (.024, .014), (.027, .004), (.027, 0), (0, 0)], m='charcoal', n=28); mo.data.transform(Matrix.Translation((.25, .0, 0)) @ Matrix.Diagonal((1, 1.7, 1, 1))); K.append(mo)
    U = [lathe([(0, 0), (.034, 0), (.037, .004), (.038, .09), (.0365, .092), (.035, .09), (.034, .008), (0, .006)], m='white', n=36), tube([(.037, 0, .074), (.058, 0, .072), (.062, 0, .048), (.054, 0, .024), (.037, 0, .02)], .0048, 'white', 8), cyl(.0338, .001, (0, 0, .074), 'coffee', 0, 28)]; mug = join(U, 'mug')
    # A high workshop chair on five wheels. It faces the bench (+Y). Origin: the floor.
    S = [cyl(.028, .34, (0, 0, .12), 'steel', .002, 24), cyl(.045, .16, (0, 0, .1), 'charcoal', .006, 24), lathe([(.19 + .008 * math.cos(a), .27 + .008 * math.sin(a)) for a in np.linspace(0, math.tau, 9)[:-1]], m='steel', n=40, close=True)] + [cyl(.005, .19, (0, 0, .27), 'steel', 0, 8, (0, 90, a)) for a in (0, 120, 240)]
    for i in range(5):
        a = math.tau * i / 5 + .3; c, s = math.cos(a), math.sin(a); S += [prism([(0, -.022), (.27, -.014), (.27, .014), (0, .022)], .028, (.03 * c, .03 * s, .085), 'charcoal', .006, 2, (0, 5, math.degrees(a))), cyl(.03, .022, (.285 * c - .011 * s, .285 * s + .011 * c, .03), 'rubber', .006, 20, (90, 0, math.degrees(a))), cyl(.007, .05, (.285 * c, .285 * s, .045), 'steel', 0, 8)]
    top = [box((.09, .26, .03), (0, -.05, .455), 'charcoal', .008, 2), box((.46, .44, .075), (0, 0, .505), 'fabric', .034, 5), box((.05, .014, .34), (0, -.225, .62), 'charcoal', .005, 2, (6, 0, 0)), tube([(0, -.1, .45), (0, -.2, .455), (0, -.235, .5)], .014, 'charcoal', 10)]
    bk = box((.42, .06, .34), (0, 0, 0), 'fabric', .028, 5)
    for v in bk.data.vertices: pass
    apply([bk]); [setattr(v, 'co', Vector((v.co.x, v.co.y + .9 * v.co.x ** 2, v.co.z))) for v in bk.data.vertices]; bk.data.transform(Matrix.Translation((0, -.262, .83)) @ Matrix.Rotation(math.radians(7), 4, 'X')); top.append(bk)
    for s in (-1, 1): top += [tube([(s * .2, -.02, .47), (s * .265, -.02, .5), (s * .27, -.02, .66), (s * .27, .0, .675)], .011, 'charcoal', 10), box((.055, .24, .028), (s * .27, .03, .69), 'dark', .011, 3)]
    return [join(F, 'board5'), join(C, 'clock'), join(M, 'monitor'), join(K, 'keyboard'), mug, join(S, 'chairFoot'), join(top, 'chairTop')]

if __name__ == '__main__' and len(sys.argv) > 1:
    fresh(); L = vise() + grate() + [housing(), plate(), mandrel(), dial()] + cutter() + small() + mills() + corner()
    print({o.name: tris([o]) for o in L}, tris(L))
    if sys.argv[1] == 'export': export(sys.argv[2], L)
    else:
        by = {o.name: o for o in L}; by['viseJaw'].location = (0, -.02, 0); by['viseHandle'].location = (0, -.33, .05); by['parallels'].location = (0, .02, .082)
        spot = dict(grate=(.42, 0, 0), nozzle=(.45, 0, .09), housing=(-.32, .05, 0), plate=(.42, 0, .058), mandrel=(-.32, -.14, 0), tag=(-.2, -.25, 0), key=(.18, -.28, .005), scrap=(.75, .05, 0), cutter=(-.16, -.2, 0), tip=(-.2, -.14, 0), dial=(.3, -.25, .07), millA=(1.2, 0, 0), millB=(1.4, 0, 0), millC=(1.62, 0, 0), millD=(1.84, 0, 0), board5=(-1.4, .3, 0), clock=(-1.08, .28, .38), monitor=(-1.5, .15, 0), keyboard=(-1.5, -.02, 0), mug=(-1.15, 0, 0), chairFoot=(-1.4, -.6, -.62), chairTop=(-1.4, -.6, -.62))
        for n, p in spot.items(): by[n].location = p
        box((6, .75, .02), (0, .05, -.022), 'wood', 0); sky(power=5, color=(.5, .6, .75)); area((.8, .8), (-1, .8, 1.2), (-50, -35, 0), 60, (1, .8, .55)); area((1, 1), (1.4, -1, 1.2), (50, 0, 0), 30, (1, .9, .8)); area((1, 1), (-1.2, -1.4, 1.4), (50, 0, 0), 40, (1, .9, .8))
        for k, a, b, l in (('1', (-.35, -.85, .55), (.05, -.02, .05), 42), ('2', (1.52, -.75, .35), (1.52, 0, .06), 40), ('3', (-1.1, -1.9, .5), (-1.35, 0, .12), 32), ('4', (.02, -.62, .25), (.03, -.2, .03), 40)): shot(sys.argv[2] + k + '.png', a, b, l, (1000, 640), 20, exposure=-.3)
