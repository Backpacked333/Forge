"""Inside the hub of an older wind turbine, where three blades meet.
The hub centre is the origin and the hatch in the nose is towards -Y (+Z on the
page). A blade leaves up to the left, one up to the right and one straight down.
Each sits in a ring with teeth on the inside. A motor turns the ring, and a small
black gear on its own bracket reads it. That bracket is held by the part.
python models/ridge_hub.py [look] [bake]"""
from kit import *
fresh(); rnd = np.random.default_rng(8); SP = '/tmp/forge/rt'
Y = Vector((0, 1, 0)); ST = {}
for n, deg in (('B', 150), ('C', 30), ('A', 270)): # Station frames: x along the ring, y towards the back, z out along the blade.
    b = Vector((math.cos(math.radians(deg)), 0, math.sin(math.radians(deg)))); x = Y.cross(b); ST[n] = Matrix(((x.x, 0, b.x, 0), (x.y, 1, b.y, 0), (x.z, 0, b.z, 0), (0, 0, 0, 1)))
def put(n, objs):
    objs = [o for o in objs if o]
    for o in objs: bpy.context.view_layer.update(); o.matrix_world = ST[n] @ o.matrix_world
    return objs
pol = lambda r, a: (r * math.sin(math.radians(a)), r * math.cos(math.radians(a))) # angle a from the back of the ring
S = [] # everything that stays still
# The casting ---------------------------------------------------------------------
def ball(r, n=(112, 72)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n[0], v_segments=n[1], radius=r); return solid(bm, 'ball', 'ironpaint')
hub = ball(1.56); cut(hub, ball(1.42))
for n in ST: t = cyl(1.1, 1.2, (0, 0, .5), 'ironpaint', .001, 144); t.matrix_world = ST[n] @ t.matrix_world; cut(hub, t)
cut(hub, cyl(.56, 1.4, (0, -.6, 0), 'ironpaint', .001, 96, (90, 0, 0))); cut(hub, cyl(.5, 1.4, (0, .8, 0), 'ironpaint', .001, 96, (-90, 0, 0))); soften(hub, .016, 3, 40); S.append(hub)
def turn(o): return o
S += [lathe([(.56, 0), (.74, 0), (.76, .02), (.76, .06), (.74, .075), (.56, .075)], (0, -1.30, 0), 'ironpaint', 96, (90, 0, 0), close=True), lathe([(.5, 0), (.92, 0), (.94, .02), (.94, .07), (.92, .085), (.5, .085)], (0, 1.12, 0), 'ironpaint', 120, (-90, 0, 0), close=True)]
S += [bolt((.66 * math.cos(a), -1.30, .66 * math.sin(a)), .016, (-90, 0, 0), 'steel') for a in np.linspace(0, math.tau, 28, endpoint=False)]
for a in np.linspace(0, math.tau, 48, endpoint=False): # The bolts that carry the whole rotor.
    p = (.84 * math.cos(a), 1.12, .84 * math.sin(a)); S += [lathe([(0, 0), (.028, 0), (.028, .004), (0, .004)], p, 'steel', 20, (90, 0, 0)), lathe([(0, 0), (.0225, 0), (.0225, .016), (.02, .02), (.0, .02)], (p[0], p[1] - .004, p[2]), 'oxide', 6, (90, rnd.uniform(0, 60), 0), smooth=20), cyl(.0135, .05, p, 'steel', .002, 14, (90, 0, 0))]
S += [cyl(.5, .02, (0, 1.2, 0), 'dark', .002, 64, (-90, 0, 0)), cyl(.2, .1, (0, 1.2, 0), 'cast', .01, 48, (90, 0, 0)), cyl(.1, .22, (0, 1.12, 0), 'steel', .006, 40, (90, 0, 0))]
# Nose: the way in. A round hatch, hinged to one side.
S += [lathe([(.98, -1.5), (.94, -1.72), (.8, -2.0), (.6, -2.26), (.40, -2.40), (.36, -2.42), (.36, -2.46)], m='glassfibre', n=96, rot=(0, 0, 0), name='nose')]
S[-1].data.transform(Matrix.Rotation(math.radians(-90), 4, 'X') @ Matrix.Identity(4)); 
for v in S[-1].data.vertices: pass
S += [lathe([(.352, 0), (.40, 0), (.40, .03), (.352, .03)], (0, -2.36, 0), 'alu', 72, (90, 0, 0), close=True), lathe([(.345, 0), (.362, 0), (.362, .018), (.345, .018)], (0, -2.355, 0), 'rubber', 72, (90, 0, 0), close=True)]
S += [box((.05, .85, .012), (.62 * math.cos(a), -1.86, .62 * math.sin(a)), 'glassfibre', .01, 3, (0, -math.degrees(a) + 90, 0)) for a in ()]
S += [tube([(-.17, -2.30, -.36), (-.17, -2.18, -.33), (.17, -2.18, -.33), (.17, -2.30, -.36)], .012, 'yellow', 10)]
# One station: rings, bolts, motor, reader, cables -------------------------------------
def gear_outline(teeth, m, inside, n=1):
    out = []
    for i in range(teeth):
        for t, r in ((-.30, 0), (-.235, .28), (-.17, .72), (-.115, 1), (.115, 1), (.17, .72), (.235, .28), (.30, 0)):
            a = (i + t) / teeth * math.tau; rp = teeth * m / 2; h = (-1.25 + 2.25 * r) * m; rr = rp - h if inside else rp + h; out.append((rr * math.sin(a), rr * math.cos(a)))
    return out[::-1]
def big_ring(seg=1):
    """The part that turns with the blade: 150 teeth, 1.8 m across, and the bolts into the blade root."""
    o = [prism([(.976 * math.sin(a), .976 * math.cos(a)) for a in np.linspace(0, math.tau, 180, endpoint=False)], .15, (0, 0, .985), 'gearsteel', .0025, seg, holes=[gear_outline(150, .012, True)], name='teeth')]
    for a in np.linspace(0, 360, 60, endpoint=False): x, y = pol(.946, a + 3); o += [cyl(.0135, .003, (x, y, .982), 'steel', .0006, 14, (0, 0, 0)), lathe([(0, 0), (.0115, 0), (.0115, .009), (.0098, .011), (0, .011)], (x, y, .982), 'oxide', 6, (180, 0, rnd.uniform(0, 60)), smooth=20)]
    o += [lathe([(.9, 0), (.96, 0), (.97, .12), (.97, 1.5), (.9, 1.5)], (0, 0, 1.14), 'glassfibre', 96, close=True), lathe([(.3, 0), (.9, 0), (.9, .03), (.3, .03)], (0, 0, 1.62), 'glassfibre', 96, close=True), lathe([(.28, 0), (.32, 0), (.32, .05), (.28, .05)], (0, 0, 1.6), 'alu', 64, close=True)]
    o += [box((.16, .0016, .03), (0, 0, 0), 'paintwhite', 0, 1)] # placed below
    x, y = pol(.961, 8.4); place(o[-1], (x, y, .9843), (90, 0, -8.4)); o[-1].scale = (.02, 1, 1); return o
def still_ring():
    o = [lathe([(.986, 0), (1.092, 0), (1.095, .003), (1.095, .15), (.986, .15)], (0, 0, .98), 'gearsteel', 180, close=True), lathe([(.972, 0), (.978, -.005), (.985, -.006), (.99, 0), (.985, .01), (.976, .01)], (0, 0, .982), 'rubber', 180, close=True)]
    for a in np.linspace(0, 360, 60, endpoint=False): x, y = pol(1.042, a); o += [cyl(.0165, .003, (x, y, .977), 'steel', .0006, 16), lathe([(0, 0), (.0145, 0), (.0145, .013), (.0125, .0155), (0, .0155)], (x, y, .977), 'oxide', 6, (180, 0, rnd.uniform(0, 60)), smooth=20)]
    for a in range(9, 360, 60): x, y = pol(1.072, a); o += [cyl(.006, .02, (x, y, .962), 'brass', .001, 10), tube([(x, y, .965), (x * 1.01, y * 1.01, .92), (x * 1.06, y * 1.06, .87), (*pol(1.17, a + 6), .82)], .004, 'plastic', 6, smooth=4)]
    return o
def grease(seed, dense, fine=1):
    r = np.random.default_rng(seed); bm = bmesh.new()
    for i in range(dense):
        a = r.normal(8, 34) if i % 3 else r.uniform(0, 360); t = round(a / 2.4) * 2.4 + 1.2; x, y = pol(.905 + r.uniform(-.004, .006), t + r.normal(0, .25)); k = bmesh.ops.create_icosphere(bm, subdivisions=fine, radius=1)
        for v in k['verts']:
            n = 1 + .22 * math.sin(v.co.x * 5 + i) * math.cos(v.co.z * 4 + i * .7); s = (r.uniform(.0055, .0085), .0065, .012 + .02 * ((i * 37) % 10) / 10); q = Vector((v.co.x * s[0] * n, v.co.y * s[1] * n, v.co.z * s[2] * n)); c, d = math.cos(math.radians(-t)), math.sin(math.radians(-t)); v.co = Vector((x + q.x * c - q.y * d, y + q.x * d + q.y * c, q.z + 1.055 + .045 * math.sin(i * 2.4)))
    g = solid(bm, 'grease', 'grease')
    for p in g.data.polygons: p.use_smooth = True
    return g
MA = 24.5
def motor():
    x, y = pol(.814, MA); o = [prism([pol(1.17, a) for a in np.linspace(12, 62, 26)] + [pol(.66, a) for a in np.linspace(56, 14, 16)], .07, (0, 0, .82), 'ironpaint', .014, 3, holes=[(x, y, .118)])]
    o += [prism([(0, 0), (.16, 0), (0, .26)], .035, (*pol(1.06, a), .82), 'ironpaint', .008, 2, (-90, 0, 90 - a)) for a in (16, 57)]
    Z = lambda prof, m, n=72, **k: lathe(prof, (x, y, 0), m, n, close=False, **k)
    o += [Z([(0, .905), (.116, .905), (.116, .80), (.152, .80), (.155, .797), (.155, .778), (.152, .775), (.118, .772), (.116, .765), (.116, .70), (.122, .695), (.122, .675), (.116, .67), (.112, .61), (.128, .605), (.131, .602), (.131, .585), (.128, .582), (.1, .578), (0, .578)], 'motorgrey')]
    o += [bolt((x + .137 * math.cos(a), y + .137 * math.sin(a), .775), .0095, (180, 0, 0)) for a in np.linspace(0, math.tau, 12, endpoint=False)] + [bolt((x + .12 * math.cos(a), y + .12 * math.sin(a), .582), .007, (180, 0, 0)) for a in np.linspace(.2, math.tau + .2, 8, endpoint=False)]
    fin = []
    for i in range(44): a = i / 44 * math.tau; fin.append((.088 if i % 2 else .1, a)); 
    pts = [(r * math.cos(a + e), r * math.sin(a + e)) for r, a in fin for e in (-.045, .045)]; o += [prism([(p + x, q + y) for p, q in pts], .2, (0, 0, .36), 'motorgrey', .0015, 1), Z([(0, .578), (.1, .578), (.1, .56), (0, .56)], 'motorgrey'), Z([(0, .362), (.1, .362), (.103, .355), (.103, .33), (.09, .318), (.05, .312), (.05, .25), (.045, .244), (0, .244)], 'dark')]
    o += [box((.1, .11, .07), (x - .12, y - .02, .45), 'motorgrey', .008, 3), cyl(.014, .03, (x - .175, y - .02, .45), 'brass', .002, 6, (0, -90, 0)), tube([(x - .2, y - .02, .45), (x - .29, y - .02, .46), (x - .36, y + .12, .6), (x - .34, y + .34, .74), (x - .2, y + .5, .7), (x - .1, 1.24, .5)], .0125, 'rubber', 14)]
    o += [lathe([(0, 0), (.05, 0), (.05, .15), (0, .15)], (x, y, .9), 'steel', 32)]; return o
def small_gear(teeth, m, at, name, mt, w=.1, bore=.012):
    return prism(gear_outline(teeth, m, False), w, at, mt, .0016, 2, holes=[(0, 0, bore)] if bore else (), name=name)
def bracket(): # Comes in from the side, so the place where the small gear meets the ring stays in plain sight.
    ex, ey = -.50, 1.045; o = [box((.17, .15, .10), (ex - .03, ey + .03, .885), 'ironpaint', .014, 3, (0, 0, -27)), prism([(.052, .758), (.068, .774), (.068, .852), (.052, .868), (-.088, .868), (-.43, 1.05), (-.50, 1.075), (-.545, 1.055), (-.56, 1.0), (-.52, .965), (-.10, .762), (-.085, .758)], .012, (0, 0, .90), 'steel', .0014, 2, holes=[(0, .814, .0215)] + [(sx * .041, .814 + sy * .029, .004) for sx in (-1, 1) for sy in (-1, 1)]), box((.36, .012, .05), (-.30, .93, .936), 'steel', .002, 2, (0, 0, -27))]
    o += [q for d in (-1, 1) for q in (lathe([(0, 0), (.011, 0), (.011, .009), (.0095, .011), (0, .011)], (ex + d * .024, ey - .012 + d * .045, .8975), 'oxide', 6, (180, 0, 12), smooth=20), cyl(.0135, .0025, (ex + d * .024, ey - .012 + d * .045, .8965), 'steel', .0005, 18))]
    o += [prism([(-.045, 0), (.045, 0), (.035, .3), (-.035, .3)], .008, (0, .772, .910), 'steel', .0014, 2, (90, 0, 0)), box((.08, .13, .009), (0, .80, 1.206), 'steel', .0014)] # the arm that holds the sensor behind the gear
    o += [bolt((sx * .026, .764, .93), .005, (90, 0, 0)) for sx in (-1, 1)]; return o
def sensor():
    return [lathe([(0, 0), (.029, 0), (.03, .001), (.03, .062), (.0285, .064), (.0285, .067), (.03, .069), (.03, .1), (.028, .102), (0, .102)], (0, 0, 1.21), 'alu', 64), cyl(.012, .022, (.02, -.028, 1.28), 'brass', .001, 6, (90, 0, 0)), cyl(.0098, .33, (0, 0, .884), 'bright', .001, 40), lathe([(.0095, 0), (.0135, 0), (.0135, .0012), (.0095, .0012)], (0, 0, .8875), 'oxide', 32, close=True)]
def lead(): return [tube([(.02, .764, 1.28), (.01, .70, 1.285), (-.05, .645, 1.23), (-.115, .665, 1.06), (-.17, .76, .955), (-.27, .885, .945), (-.40, .965, .95), (-.50, 1.10, .93), (-.56, 1.16, .87), (-.52, 1.24, .78)], .0042, 'rubber', 10)]
def star(): return [small_gear(15, .012, (0, 0, 1.02), 'star', 'plastic', .07, .012), cyl(.03, .1, (0, 0, 1.005), 'plastic', .002, 40), *[cyl(.011, .072, (.056 * math.cos(a), .056 * math.sin(a), 1.019), 'dark', .001, 20) for a in np.linspace(0, math.tau, 5, endpoint=False)], bolt((.0, .02, 1.055), .004, (-90, 0, 0))]
# A reader stands on local (0, .814). Its pieces keep their own origin on that axis.
def shift(objs, y=.814):
    for o in objs: o.location.y += y
    return objs
def zero_mark(): x, y = pol(1.012, 8.4); return [box((.0035, .034, .001), (x, y, .9735), 'paintwhite', 0, 1, (0, 0, -8.4))]
def boxes(n): # Control box, battery box, conduit
    o = []
    if n == 'A': return o
    s = 1 if n == 'C' else -1
    return o
for n in ST:
    S += put(n, still_ring() + motor() + bracket() + lead() + zero_mark() + [grease(ord(n), 150)])
S += put('C', big_ring() + shift(star()) + shift(sensor())) + put('A', big_ring() + shift(star()) + shift(sensor()))
for n in 'CA': S += put(n, [small_gear(14, .012, (*pol(.816, MA), .99), 'pinion', 'gearsteel', .13, 0)])
# Cabinets on the back wall and by the hatch -------------------------------------------------
def cabinet(w, d, h, at, rot, m='paint', name='cab'):
    P = Matrix.Translation(at) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4(); o = [box((w, d, h), m=m, r=.008, seg=3), box((w - .02, .014, h - .02), (0, -d / 2 - .006, 0), m, .006, 3), cyl(.014, .012, (w / 2 - .05, -d / 2 - .012, .04), 'steel', .002, 20, (90, 0, 0)), box((.018, .004, .003), (w / 2 - .05, -d / 2 - .025, .04), 'dark', .0005, 1)]
    o += [cyl(.006, .05, (-w / 2 + .012, -d / 2 - .012, z), 'steel', .001, 12) for z in (-h * .36, h * .3)] + [cyl(.013, .028, (x, 0, -h / 2 - .02), 'brass', .002, 6) for x in np.linspace(-w * .32, w * .32, 4)] + [box((.05, .001, .05), (-w * .22, -d / 2 - .0135, h * .24), 'yellow', 0, 1)]
    for q in o: bpy.context.view_layer.update(); q.matrix_world = P @ q.matrix_world
    return o
S += cabinet(.46, .2, .56, (-.02, .98, .52), (14, 0, 0)) + cabinet(.36, .2, .3, (.02, .98, -.06), (0, 0, 0), 'motorgrey')
S += cabinet(.34, .24, .42, (-.86, -.62, -.36), (0, 0, 126), 'motorgrey') + cabinet(.34, .24, .42, (.86, -.62, -.36), (0, 0, -126), 'motorgrey') + cabinet(.22, .13, .3, (.72, -.92, .42), (0, 0, -142))
S += [lathe([(0, 0), (.021, 0), (.021, .02), (.026, .022), (.028, .03), (.024, .04), (0, .042)], (.60, -.99, .46), 'red', 32, (90, 0, 38)), lathe([(.024, 0), (.032, 0), (.032, .006), (.024, .006)], (.607, -.985, .46), 'yellow', 32, (90, 0, 38), close=True)]
# Floor over the lowest blade: chequer plate on angle iron, with a gap to climb round.
S += [box((1.5, .72, .006), (0, .28, -.86), 'plate', .001, 1), box((1.5, .035, .035), (0, -.08, -.88), 'steel', .003), box((1.5, .035, .035), (0, .62, -.88), 'steel', .003), box((.035, .72, .035), (-.6, .28, -.88), 'steel', .003), box((.035, .72, .035), (.6, .28, -.88), 'steel', .003)]
S += [bolt((x, y, -.857), .006, m='steel') for x in (-.7, 0, .7) for y in (-.06, .6)]
# Cable runs, clips, grease pipes and pots.
def run(pts, r, m='rubber', clip=.16):
    o = [tube(pts, r, m, 12)]; L = 0; prev = Vector(pts[0])
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b); k = int((b - a).length / clip)
        for i in range(k): c = a.lerp(b, (i + .5) / k); d = (b - a).to_track_quat('Z', 'Y').to_euler(); o.append(lathe([(r * .98, -.004), (r * 1.18, -.004), (r * 1.18, .004), (r * .98, .004)], tuple(c), 'dark', 12, tuple(math.degrees(e) for e in d), close=True))
    return o
def on(r, el, az): e, a = math.radians(el), math.radians(az); return (r * math.cos(e) * math.sin(a), r * math.cos(e) * math.cos(a), r * math.sin(e)) # az from the back, el up
for k, off in enumerate((0, .035, .07, .1)):
    S += run([on(1.36 - off * .4, e, a) for e, a in ((-30, 8 + k * 2.2), (-14, 13 + k * 2), (4, 15 + k * 2), (22, 13 + k * 2), (40, 9 + k * 2), (58, 5 + k * 2))], (.014, .011, .014, .009)[k]) + run([on(1.36 - off * .4, e, -a) for e, a in ((-30, 9 + k * 2.2), (-12, 15 + k * 2), (6, 16 + k * 2), (24, 13 + k * 2), (44, 8 + k * 2))], (.011, .014, .009, .012)[k])
S += run([on(1.35, 63, a) for a in (-170, -120, -70, -20, 20)], .014) + run([on(1.33, 60, a) for a in (-170, -120, -70, -20, 20)], .009)
S += run([(-.5, -1.25, .28), (-.56, -1.05, .5), (-.5, -.9, .82), (-.3, -.7, 1.12), (-.1, -.3, 1.32), (0, .2, 1.36), (0, .7, 1.16)], .012) + run([(.5, -1.25, -.1), (.66, -1.1, .1), (.74, -1.0, .24)], .01)
for s in (-1, 1): # Grease pots
    S += [cyl(.045, .13, (s * .34, -1.02, .74), 'pot', .006, 36, (0, 0, 0)), cyl(.047, .03, (s * .34, -1.02, .85), 'dark', .004, 36), cyl(.02, .04, (s * .34, -1.02, .705), 'brass', .002, 6), box((.14, .02, .2), (s * .34, -.965, .79), 'steel', .003, 2, (0, 0, 0)), tube([(s * .34, -1.02, .705), (s * .36, -1.0, .6), (s * .5, -.86, .62), (s * .72, -.6, .7)], .005, 'plastic', 8)]
# The warning light by the reader on blade B, and the box with the relay under it.
x0 = [box((.1, .09, .16), (-.2, 1.2, .8), 'paint', .008, 3), cyl(.012, .02, (-.2, 1.2, .72), 'brass', .002, 6, (180, 0, 0)), cyl(.03, .02, (-.2, 1.13, .82), 'dark', .003, 32, (90, 0, 0))]
S += put('B', x0)
# A torch, left hanging where the last person worked, and their tools on the plate.
S += [box((.2, .012, .014), (.22, .1, -.848), 'bright', .003, 2, (0, 0, 24)), cyl(.017, .03, (.31, .14, -.857), 'bright', .002, 6), box((.16, .02, .012), (.38, .3, -.85), 'red', .005, 3, (0, 0, -40)), box((.12, .014, .01), (.28, .4, -.85), 'steel', .003, 2, (0, 0, -40)), tube([(-.42, .02, -.852), (-.3, .1, -.85), (-.2, .02, -.85), (-.28, -.04, -.85), (-.38, .06, -.846), (-.24, .16, -.848)], .006, 'yellow', 8)]
S += [box((.26, .18, .1), (-.38, .4, -.80), 'fabric', .03, 4, (0, 0, 14)), tube([(-.48, .36, -.76), (-.44, .38, -.66), (-.32, .41, -.66), (-.28, .43, -.76)], .008, 'fabric', 8)]
room = join(S, 'room')
# Pieces that move, each at its own origin ------------------------------------------------------
gear = join(put('B', big_ring(2) + [grease(77, 170, 2)]), 'ring'); pin = join([small_gear(14, .012, (0, 0, .99), 'pinion', 'gearsteel', .13, 0)], 'pinion')
join(star(), 'star'); join(sensor(), 'reader'); join([lathe([(0, .03), (.018, .028), (.027, .018), (.029, 0), (0, 0)], m='alarm', n=36)], 'alarm')
join([cyl(.0045, .014, m='oxide', c=.0004, n=16), bolt((0, 0, .014), .0072)], 'screw')
join([box((.134, .024, .07), (0, .012, 0), 'dark', .006, 4), box((.118, .004, .052), (0, -.001, 0), 'plastic', .002, 2), box((.05, .012, .05), (0, .03, 0), 'steel', .003), cyl(.006, .02, (.05, .012, -.05), 'brass', .001, 6), *[bolt((sx * .061, -.0005, sz * .029), .0022, (90, 0, 0), 'steel') for sx in (-1, 1) for sz in (-1, 1)]], 'readout')
bm = bmesh.new(); vs = [bm.verts.new((sx * .053, -.0035, sz * .021)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f = bm.faces.new(vs); uv = bm.loops.layers.uv.new('UVMap')
for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = c
solid(bm, 'glass', 'screen')
join([lathe([(0, 0), (.33, 0), (.345, .012), (.35, .03), (.33, .045), (0, .05)], m='glassfibre', n=72, rot=(90, 0, 0)), tube([(-.1, .0, .1), (-.1, .06, .1), (-.1, .06, -.1), (-.1, .0, -.1)], .01, 'steel', 10), box((.04, .04, .3), (-.2, .012, 0), 'glassfibre', .008), box((.04, .04, .3), (.2, .012, 0), 'glassfibre', .008)], 'door')
bpy.data.objects['door'].location = (.352, -2.40, 0); bpy.data.objects['door'].rotation_euler = (0, 0, math.radians(-112)); apply([]); bpy.context.view_layer.update()
print({o.name: tris([o]) for o in meshes()})
for n, m, r in (('ironpaint', 0, .5), ('gearsteel', 1, .35)): b = mat(n).node_tree.nodes['Principled BSDF'].inputs; b['Metallic'].default_value = m; b['Roughness'].default_value = r
W = lambda n, p: tuple(ST[n] @ Vector(p))
def torch(watts, at=(.30, -.62, .62), to=None, size=60, color=(1, .95, .88)):
    l = bpy.data.lights.new('torch', 'SPOT'); l.energy = watts; l.color = color; l.spot_size = math.radians(size); l.spot_blend = .6; l.shadow_soft_size = .03; o = bpy.data.objects.new('torch', l); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to or W('B', (0, .7, 1))) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); return o
def sun(power, color): # low morning light, straight in through the nose
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.color = color; l.angle = math.radians(.6); o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o); d = Vector((-.30, 1, .02)); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); return o
def dome(name, power): # The sky outside, by its smooth base, turned so the glow stands in front of the nose.
    b = np.fromfile(f'{OUT}/ridge-{name}.bin', '<f2').reshape(64, 128, 3).astype('f4'); H = 128; img = bpy.data.images.new('sky' + name, 256, H, float_buffer=True); px = np.zeros((H, 256, 4), 'f4'); px[..., 3] = 1
    for j in range(H):
        el = 90 - (j + .5) / H * 180; t = (max(0, el + 2) / 92) ** (1 / 1.6); r = b[min(63, int(t * 64))]; g = r if el > -1 else r * .12 * np.array([1, .95, .8]); px[H - 1 - j, :, :3] = np.repeat(g, 2, 0)
    img.pixels.foreach_set(px.ravel()); img.pack(); w = bpy.data.worlds.new('w' + name); w.use_nodes = True; bpy.context.scene.world = w; nt = w.node_tree; bg = nt.nodes['Background']; t = nt.nodes.new('ShaderNodeTexEnvironment'); t.image = img; mp = nt.nodes.new('ShaderNodeMapping'); co = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = math.radians(TURN[name])
    nt.links.new(co.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], t.inputs['Vector']); nt.links.new(t.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = power; return w
TURN = dict(dusk=-128, dawn=-131)
if 'raw' in sys.argv: export(SP + '/ridge-hub-raw.glb')
elif 'look' in sys.argv:
    bpy.ops.import_scene.gltf(filepath=OUT + '/part.glb'); keep = ('cracked', 'outer', 'inner', 'cage') + tuple(f'ball{i}' for i in range(9))
    m = mat('machined').node_tree.nodes['Principled BSDF'].inputs; m['Base Color'].default_value = (.8, .81, .82, 1); m['Metallic'].default_value = 1; m['Roughness'].default_value = .3
    B = ST['B'] @ Matrix.Translation((0, .814, 0)); flip = Matrix.Rotation(math.pi, 4, 'X')
    for o in list(meshes()):
        if o.name == 'mount': o.hide_render = True
        elif o.name in keep: up = .016 if o.name != 'cracked' else 0; o.matrix_world = B @ Matrix.Translation((0, 0, .90)) @ flip @ Matrix.Translation((0, 0, up)) @ o.matrix_world
    G = bpy.data.objects; G['star'].matrix_world = B; G['reader'].matrix_world = B; G['pinion'].matrix_world = ST['B'] @ Matrix.Translation((*pol(.816, MA), 0)); G['alarm'].matrix_world = ST['B'] @ Matrix.Translation((-.2, 1.112, .82)) @ Matrix.Rotation(math.radians(90), 4, 'X')
    for n in ('screw', 'glass', 'readout'): G[n].hide_render = True
    dome('dusk', .5); torch(60); q = sys.argv[sys.argv.index('look') + 1] if len(sys.argv) > 2 else 'abc'
    if 'a' in q: shot(SP + '/h1.png', (.12, -1.55, .1), (-.12, 1, .22), 17, (960, 540), 40, exposure=1.2)
    if 'b' in q: s = Vector(W('B', (0, .814, .9))); v = Vector((.763, -.608, -.219)); shot(SP + '/h2.png', tuple(s + v * 1.1), tuple(s), 34, (960, 540), 40, exposure=1.2)
    if 'c' in q: shot(SP + '/h3.png', (-.1, .35, .25), (0, -2.4, .0), 24, (960, 540), 40, exposure=1.2)
else:
    for o in meshes():
        if o.name in ('star', 'reader', 'pinion', 'alarm', 'screw', 'readout', 'glass'): o.hide_render = True
    # The ring that turns shares one light picture with the room. Tag its faces, bake as one, then part them again.
    for o in (room, gear): a = o.data.attributes.new('ring', 'INT', 'FACE'); a.data.foreach_set('value', np.full(len(o.data.polygons), int(o is gear), 'i4'))
    for q in bpy.context.selected_objects: q.select_set(False)
    gear.select_set(True); room.select_set(True); bpy.context.view_layer.objects.active = room; bpy.ops.object.join(); size = 2048 if 'final' in sys.argv else 1024; n = int(sys.argv[sys.argv.index('bake') + 1]) if 'bake' in sys.argv else 32
    import time
    def part(direct): t = time.time(); px = lightmap(room, SP + '/tmp.webp', size, n, direct, 5); print('baked', time.time() - t, float(px.mean()), flush=True); return px.copy()
    dome('dusk', .5); a = part(True); k = torch(60); bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0; b = part(False); bpy.data.objects.remove(k); np.save(SP + '/dusk.npy', np.stack([a, b])); save_light(a + b, SP + '/ridge-hub-dusk.webp', 1.)
    dome('dawn', 1.4); c = part(True); k = sun(9, (1, .66, .36)); bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0; d = part(False); np.save(SP + '/dawnl.npy', np.stack([c, d])); save_light(c + d + b * .25, SP + '/ridge-hub-dawn.webp', 1.); print('levels', a.mean(), b.mean(), c.mean(), d.mean(), (a + b).max(), np.percentile(a + b, 99), np.percentile(c + d, 99))
    bpy.context.view_layer.objects.active = room; v = np.empty(len(room.data.polygons), 'i4'); room.data.attributes['ring'].data.foreach_get('value', v); room.data.polygons.foreach_set('select', v.astype(bool)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT'); room.data.polygons.foreach_set('select', v.astype(bool)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
    for o in meshes():
        if o.name.startswith('room.'): o.name = 'ring'
        for s in ('ring',):
            if s in o.data.attributes: o.data.attributes.remove(o.data.attributes[s])
    export(SP + '/ridge-hub.glb') # then ridge_pack.py
