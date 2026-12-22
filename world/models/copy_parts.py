"""Machine parts drawn the way a mechanic knows them, in metres, for the opened mill
(copy_hero.py) and for the pieces you can take in your hand (copy_hold.py).
Linear rails and their trucks, ball screws and nuts, bearings with balls and cages,
servo motors, drives with a board behind the cover, ribbed castings."""
from kit import *
def bolt(at, r=.004, rot=(0, 0, 0), m='oxide', n=12):
    h = r*1.15; return lathe([(0, h*.35), (r*.52, h*.35), (r*.52, h), (r*.9, h), (r, h*.86), (r, 0)], at, m, n, rot, 'bolt')
XP, XN, YP, YN = (0, 90, 0), (0, -90, 0), (-90, 0, 0), (90, 0, 0)
def frame(o, at, z, x=None):
    """Stand something made along Z along the axis z instead, with its X near x."""
    z = Vector(z).normalized(); x = Vector(x) if x else (Vector((1, 0, 0)) if abs(z.x) < .9 else Vector((0, 1, 0))); y = z.cross(x).normalized(); x = y.cross(z).normalized()
    M = Matrix((x, y, z)).transposed().to_4x4(); M.translation = Vector(at)
    for q in (o if isinstance(o, (list, tuple)) else [o]): q.matrix_world = M @ q.matrix_basis
    return o
def smooth(o, a=34):
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(a)); return o
def wedge(prof, a0, a1, m, n=40, name='wedge', a=30):
    """A turned part with a slice left out: (radius, height) outline, closed, spun from a0 to a1 with flat cut faces."""
    bm = bmesh.new(); rows = []
    for i in range(n + 1): t = math.radians(a0 + (a1 - a0)*i/n); rows.append([bm.verts.new((r*math.cos(t), r*math.sin(t), z)) for r, z in prof])
    for p, q in zip(rows, rows[1:]):
        for j in range(len(prof)): k = (j + 1) % len(prof); bm.faces.new((p[j], p[k], q[k], q[j]))
    ends = [bm.faces.new(rows[0]), bm.faces.new(rows[-1][::-1])]; bmesh.ops.triangulate(bm, faces=ends); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return smooth(solid(bm, name, m), a)
def sq(r0, r1, z0, z1, c=.0012): return [(r0 + c, z0), (r1 - c, z0), (r1, z0 + c), (r1, z1 - c), (r1 - c, z1), (r0 + c, z1), (r0, z1 - c), (r0, z0 + c)]
def ball(r, at, m='bright', u=12, v=8):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r); o = solid(bm, 'ball', m); o.location = at
    for p in o.data.polygons: p.use_smooth = True
    return o

def bearing(r0, r1, w, n=16, fine=1, seal=None, open_=None, cage='gold', at=0, u=12):
    """An angular contact bearing round Z from height at: two ground rings with a groove, balls, a cage. open_ = (a0, a1) cuts the outer ring there."""
    R, b = (r0 + r1)/2, (r1 - r0)*.27; N = int(36*fine) + 12; q = max(3, int(5*fine)); c = min(.0012, w*.08); h = w/2
    def groove(sign, half): e = R - sign*b*.03; g = b*1.04; return [(e + sign*math.sqrt(max(0, g*g - z*z)), at + h + z) for z in np.linspace(-half, half, 2*q + 1)]
    s = b*.62; o = []
    outer = [(r1 - c, at), (r1, at + c), (r1, at + w - c), (r1 - c, at + w), (R + s + c, at + w), (R + s, at + w - c)] + groove(1, b*.78)[::-1] + [(R + s, at + c), (R + s + c, at)]
    inner = [(r0 + c, at + w), (r0, at + w - c), (r0, at + c), (r0 + c, at), (R - s - c, at), (R - s, at + c)] + groove(-1, b*.78) + [(R - s, at + w - c), (R - s - c, at + w)]
    o.append(wedge(outer, open_[1], open_[0] + 360, 'ground', N, 'ring', 30) if open_ else lathe(outer, m='ground', n=N, close=True, smooth=30)); o.append(lathe(inner, m='ground', n=N, close=True, smooth=30))
    for i in range(n): t = (i + .5)/n*math.tau; o.append(ball(b, (R*math.cos(t), R*math.sin(t), at + h), 'bright', u, max(6, u*2//3)))
    # Cage: a thin band with a round window at each ball.
    bm = bmesh.new(); per = 14 if fine > 2 else 8 if fine > .9 else 6; rows = []; half = min(h*.86, b*1.25); th = b*.16
    for i in range(n*per):
        t = i/(n*per)*math.tau; x = ((i + 0.0)/per - .5 - round((i + 0.0)/per - .5))*math.tau/n*R; gap = math.sqrt(max(0, (b*1.06)**2 - x*x)); rows.append((t, gap))
    for side in (1, -1):
        g = []
        for t, gap in rows: g.append([bm.verts.new((rr*math.cos(t), rr*math.sin(t), at + h + side*zz)) for rr, zz in ((R - th, max(gap, .0004)), (R + th, max(gap, .0004)), (R + th, half), (R - th, half))])
        for i in range(len(g)):
            p, k = g[i], g[(i + 1) % len(g)]
            for j in range(4): bm.faces.new((p[j], p[(j + 1) % 4], k[(j + 1) % 4], k[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o.append(smooth(solid(bm, 'cage', cage), 40)); return o

def linrail(L, k=1., holes=True):
    """A ground guide rail along +Z, its foot at y = 0, top at y = .038 k. Waisted sides, plugged screw holes."""
    p = [(-.0225, 0), (.0225, 0), (.0225, .011), (.0168, .0165), (.0168, .0225), (.0225, .028), (.0225, .0362), (.0205, .038), (-.0205, .038), (-.0225, .0362), (-.0225, .028), (-.0168, .0225), (-.0168, .0165), (-.0225, .011)]
    o = [prism([(x*k, y*k) for x, y in p], L, m='bright', r=.0006*k, seg=1, name='linrail')]
    if holes:
        n = max(2, round(L/.105)); o += [lathe([(0, .0004), (.0076*k, .0004), (.0098*k, .0), (.0102*k, -.001)], (0, .0381*k, L*(i + .5)/n), 'dark', 10, YN) for i in range(n)]
        for q in o[1:]: q.rotation_euler = Euler((-math.pi/2, 0, 0))
    return o
def truck(L=.14, k=1., fine=False):
    """The runner block that rides it: steel body with a flange, a plastic end cap and seal at each end, a grease nipple."""
    h = [(.0245, .009), (.0415, .009), (.043, .0105), (.043, .036), (.0585, .040), (.060, .0415), (.060, .0585), (.0585, .060)]; inn = [(.0245, .0405), (.0245, .029), (.0192, .0238), (.0192, .0158), (.0245, .012)]
    p = [(x, y) for x, y in h] + [(-x, y) for x, y in h[::-1]] + [(-x, y) for x, y in inn[::-1]] + [(x, y) for x, y in inn]; f = lambda pts, s=1.: [(x*k*s, y*k) for x, y in pts]
    cap = [(.0245, .010), (.0405, .010), (.042, .0115), (.042, .053), (.040, .055)]; capp = cap + [(-x, y) for x, y in cap[::-1]] + [(-x, y) for x, y in inn[::-1]] + inn; e = .016*k
    o = [prism(f(p), L - 2*e, (0, 0, e), 'steel', .0012*k, 2 if fine else 1, name='truck')] + [prism(f(capp), e - .0035*k, (0, 0, z), 'dark', .002*k, 2 if fine else 1, name='cap') for z in (.0035*k, L - e)] + [prism(f(capp, .97), .0034*k, (0, 0, z), 'blue', .0006*k if fine else 0, 1, name='seal') for z in (0, L - .0034*k)]
    for x in (-.048, .048):
        for z in (.27, .73): o.append(lathe([(0, -.0042), (.0046, -.004), (.0046, -.0002), (.0058, .0006), (.0066, .0002)], (x*k, .0602*k, L*z), 'dark', 14 if fine else 8, YP if False else (-90, 0, 0)))
    o.append(lathe([(0, 0), (.004, 0), (.004, .005), (.0024, .007), (.0032, .010), (.0022, .013), (0, .0135)], (0, .046*k, 0), 'brass', 12 if fine else 6, (180, 0, 0)))
    if fine:
        for x in (-.030, .030):
            for y in (.018, .047): o += [lathe([(0, .0012), (.0016, .0012), (.0016, .0032), (.003, .0032), (.0034, .0026), (.0034, 0)], (x*k, y*k, L if z else 0), 'oxide', 18, (0, 0, 0) if z else (180, 0, 0)) for z in (0, 1)]
    return o

def thread(L, R=.020, lead=.025, depth=.0042, per=16, m='bright', starts=1):
    """The rolled part of a ball screw along +Z: a round groove running up a bar."""
    bm = bmesh.new(); prof = [(-.27, 0), (-.20, .62), (-.07, 1.), (.07, 1.), (.20, .62), (.27, 0)] if per < 20 else [(-.5, 0), (-.27, 0), (-.22, .55), (-.10, .95), (.0, 1.), (.10, .95), (.22, .55), (.27, 0)]; turns = L/lead; steps = int(turns*per); rows = []
    for i in range(-per, steps + per + 1):
        t = i/per; a = t*math.tau; row = []
        for p, d in prof: z = min(L, max(0, (t + p)*lead)); r = R - depth*d; row.append(bm.verts.new((r*math.cos(a), r*math.sin(a), z)))
        rows.append(row)
    J = len(prof)
    for i in range(len(rows) - 1):
        for j in range(J - 1): bm.faces.new((rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]))
        if i + per + 1 < len(rows): bm.faces.new((rows[i][J - 1], rows[i + 1][J - 1], rows[i + 1 + per][0], rows[i + per][0]))
    bmesh.ops.dissolve_degenerate(bm, dist=1e-6, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = smooth(solid(bm, 'thread', m), 38); return o
def screwbar(L, R=.020, per=11, lead=.025, end=.07):
    """A whole ball screw along +Z: the thread, and the turned ends that sit in bearings."""
    s = R*.82
    return [thread(L - 2*end, R, lead, R*.2, per)] + [] if False else [place(thread(L - 2*end, R, lead, R*.2, per), (0, 0, end)), lathe([(0, 0), (s*.55, 0), (s*.6, .001), (s*.6, end*.35), (s*.8, end*.36), (s*.8, end*.8), (s, end*.81), (s, end + .001)], m='ground', n=24), lathe([(s, L - end - .001), (s, L - end*.81), (s*.8, L - end*.8), (s*.8, L - end*.36), (s*.6, L - end*.35), (s*.6, L - .001), (s*.55, L), (0, L)], m='ground', n=24)]
def nut(R=.020, L=.10, n=6, fine=18):
    """Flanged ball nut along +Z, with its return tubes and wiper."""
    r1, r2 = R*1.72, R*2.35; b = lathe([(R*1.03, 0), (r1 - .002, 0), (r1, .002), (r1, L - .016), (r2 - .001, L - .016), (r2, L - .015), (r2, L - .001), (r2 - .001, L), (R*1.03, L)], m='ground', n=fine*2, close=True, smooth=30); o = [b, ring(R*.99, R*1.5, .003, (0, 0, -.0028), 'white', .0006, fine)]
    for i in range(n): a = (i + .5)/n*math.tau; o.append(place(bolt((0, 0, 0), .0042*R/.02), (R*2.02*math.cos(a), R*2.02*math.sin(a), L)))
    for z in (.022, .05): z *= L/.1; o.append(tube([(-R*1.2, r1*.86, z), (-R*1.05, r1*1.06, z + .001), (0, r1*1.2, z + .006), (R*1.05, r1*1.06, z + .012), (R*1.2, r1*.86, z + .013)], R*.17, 'steel', 12 if fine > 20 else 8, smooth=8 if fine > 20 else 3))
    o.append(box((R*1.5, .003, L*.52), (0, r1*1.1, L*.42), 'steel', .001, 1)); return o
def pillow(R=.020, m='cast'):
    """The block that holds a screw's end."""
    return [prism([(-.062, -.05), (.062, -.05), (.062, -.03), (.047, -.022), (.047, .034), (.034, .047), (-.034, .047), (-.047, .034), (-.047, -.022), (-.062, -.03)], .045, m=m, r=.003, seg=2, holes=[(0, 0, R*1.5)]), ring(R*1.05, R*1.62, .006, (0, 0, .042), 'ground', .001, 32)]
def servo(L=.17, w=.12, plug=True, fine=.6):
    """A servo motor along +Z, shaft first: square flange, black body, encoder cap, two round plugs."""
    h = w/2; n = int(28*fine); q = 6 if fine > .9 else 3; o = [cyl(.011*w/.12, .045, (0, 0, -.045), 'bright', .001, n), prism(rounded(w, w, w*.12, q), .014, m='ground', r=.0012, seg=1, holes=[(s*h*.8, t*h*.8, w*.045) for s in (-1, 1) for t in (-1, 1)] if fine > .9 else []), cyl(h*.8, .006, (0, 0, -.006), 'ground', .001, n + 12)]
    o += [prism(rounded(w*.96, w*.96, w*.2, q), L - .058, (0, 0, .0145), 'dark', .003, 1 + (fine > .9)), prism(rounded(w*.9, w*.9, w*.2, q), .004, (0, 0, L - .0435), 'steel', .0006, 1), prism(rounded(w*.94, w*.94, w*.2, q), .04, (0, 0, L - .0395), 'charcoal', .005, 1 + 2*(fine > .9))]
    o += [box((w*.62, .0012, L*.34), (0, -h*.965, L*.42), 'white', .0004, 1), box((w*.5, .0004, .006), (0, -h*.976, L*.5), 'dark', 0)] + [box((w*.36, .0004, .0025), (-w*.05, -h*.976, L*.42 - i*.007), 'dark', 0) for i in range(3)]
    if plug:
        for z, r in ((L*.52, .014), (L - .022, .0105)): o += [cyl(r*1.25, .010, (0, h*.93, z), 'charcoal', .002, 12 if fine < .9 else 20, YP), cyl(r, .030, (0, h*.93 + .010, z), 'steel', .002, 12 if fine < .9 else 20, YP), cyl(r*1.14, .013, (0, h*.93 + .022, z), 'bright', .0015, 12 if fine < .9 else 20, YP)]
    return o
def drive(w=.098, h=.34, d=.17, cover=True, k=0):
    """A servo drive standing on Z with its back at y = 0 and its face towards -y. Without the cover its board shows."""
    o = [box((w, .012, h + .05), (0, -.006, h/2), 'steel', .001, 1), box((w*.97, d*.5, h), (0, -d*.27, h/2), 'dark', .003, 2)]
    for i in range(9): o.append(box((.0022, d*.42, h*.96), (w*(-.42 + i*.105), -d*.29, h/2 + .0), 'alu', .0004, 1)) if k < 0 else None
    o = [q for q in o if q]
    for x in (-.35, .35): o += [bolt((x*w, -.012, z), .004, YN) for z in (-.014, h + .014)]
    if cover:
        o += [box((w*.985, d*.5, h*.985), (0, -d*.75, h/2), 'charcoal', .006, 3), box((w*.62, .002, h*.13), (0, -d*1.003, h*.86), 'screen', .0006, 1), box((w*.8, .0016, h*.32), (0, -d*1.001, h*.58), 'dark', .0004, 1)]
        o += [box((w*.09, .003, .004), (w*(-.28 + i*.14), -d*1.005, h*.755), ('teal', 'teal', 'yellow', 'white', 'red')[i], .0006, 1) for i in range(5)]
        o += [box((w*.72, .02, .026), (0, -d*1.02, h*(.34 - i*.12)), ('teal', 'dark', 'yellow')[i], .002, 1) for i in range(3)] + [cyl(.0032, .003, (w*(-.27 + j*.18), -d*1.02 - .0095, h*(.34 - i*.12)), 'steel', 0, 6, YN) for i in range(3) for j in range(4)]
        for i in range(12): o.append(box((w*.86, .003, .0035), (0, -d*.72, h + .0005), 'dark', .0004, 1)) if i < 1 else None
        o += [box((.0016, d*.36, .006), (s*w*.4935, -d*.76, h*(.16 + i*.06)), 'dark', .0004, 1) for s in (1,) for i in range(12)]
        o = [q for q in o if q]
    else: o += board(w*.94, h*.95, (0, -d*.56, h/2), k)
    return o
def board(w, h, at, k=0, m='teal'):
    """A circuit board facing -y with the things a drive really has: power modules, a chip, tall capacitors, a choke, plugs."""
    x, y, z = at; r = np.random.default_rng(5 + k); o = [box((w, .0018, h), at, m, .0004, 1)]; f = lambda s, u, v, c, dy, e=.0006, sg=1: o.append(box((s[0], dy, s[1]), (x + u*w, y - .0009 - dy/2, z + v*h), c, e, sg))
    f((w*.34, w*.34), .08, .10, 'dark', .003); f((w*.14, w*.14), -.27, .20, 'dark', .002); f((w*.8, h*.13), 0, -.12, 'charcoal', .011, .001, 2)
    for i in range(4): f((w*.11, .012), -.33 + i*.2, -.235, 'dark', .003)
    for i in range(26): u, v = r.uniform(-.44, .44), r.uniform(.24, .47); f((.0032, .0018), u, v, ('dark', 'white', 'copper')[i % 3], .0012, 0, 1)
    for i in range(3): o.append(cyl(w*.105, .034, (x + w*(-.30 + i*.23), y - .001, z - h*.345), 'blue', .002, 20, YN)); o.append(cyl(w*.10, .0006, (x + w*(-.30 + i*.23), y - .035, z - h*.345), 'steel', 0, 20, YN))
    o.append(ring(w*.05, w*.115, .014, (x + w*.36, y - .001, z - h*.33), 'copper', .003, 20, YN))
    for i in range(3): f((w*.24, .013), -.3 + i*.3, .475, ('teal', 'white', 'teal')[i], .012, .0008)
    f((w*.72, .015), 0, -.475, 'teal', .014, .001); return o
def ribbed(out, th, m='cast', r=.006, holes=(), at=(0, 0, 0), rot=(0, 0, 0), seg=2): return prism(out, th, at, m, r, seg, rot, 'rib', holes)
def chain(points, w=.05, h=.034, pitch=.034, m='dark', side=(1, 0, 0)):
    """An energy chain: link after link along a path."""
    P = [Vector(p) for p in points]; seg = []; o = []; carry = 0.
    for a, b in zip(P, P[1:]): seg.append((a, b, (b - a).length))
    s = 0; total = sum(q[2] for q in seg); n = int(total/pitch); sd = Vector(side)
    for i in range(n):
        t = (i + .5)*pitch; j = 0
        while j < len(seg) - 1 and t > seg[j][2]: t -= seg[j][2]; j += 1
        a, b, L = seg[j]; at = a + (b - a)*min(1, t/L); d = (b - a).normalized(); q = [box((w*.1, h, pitch*.86), (e*w*.45, 0, 0), m, 0) for e in (-1, 1)] + [box((w*.86, h*.14, pitch*.42), (0, e*h*.42, 0), m, 0) for e in (-1, 1)]; frame(q, at, d, sd); o += q
    return o
