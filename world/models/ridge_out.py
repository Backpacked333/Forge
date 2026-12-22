"""Everything that stands outdoors in It stopped and Turning again: one older
two megawatt turbine (90 m rotor, 80 m hub), a plain copy for the far ones, the
transformer box with its meter, and the houses of the village.
Metres. The nose of a turbine points along -Y here, which is +Z on the page."""
from kit import *
fresh(); rnd = np.random.default_rng(5)
G = lambda n: bpy.data.objects[n]
# Blade ----------------------------------------------------------------------
R = [1.25, 1.6, 2.5, 3.6, 5, 6.6, 8.5, 12, 18, 26, 34, 40, 43, 44.4, 45]
CH = [1.88, 1.88, 1.9, 2.12, 2.62, 3.16, 3.46, 3.2, 2.62, 1.98, 1.42, 1.0, .68, .36, .06]
TH = [1, 1, .98, .82, .62, .5, .41, .31, .25, .215, .185, .175, .17, .165, .16]
TW = [13, 13, 13, 13, 13, 13, 12.6, 9.8, 6, 3, 1.1, .2, -.3, -.4, -.5]
RO = [1, 1, .98, .8, .5, .22, 0, 0, 0, 0, 0, 0, 0, 0, 0] # how round the section still is
def section(r, n):
    c, t, w, o = (np.interp(r, R, v) for v in (CH, TH, TW, RO)); a = np.linspace(0, math.tau, n, endpoint=False); x = .5 * (1 + np.cos(a)); s = np.sign(np.sin(a))
    yt = 5 * t * (.2969 * np.sqrt(x) - .126 * x - .3516 * x ** 2 + .2843 * x ** 3 - .1015 * x ** 4) * .98; cam = .035 * (1 - o) * 4 * x * (1 - x) * np.sin(np.pi * np.clip(x * .9 + .05, 0, 1)); y = s * yt + cam + s * .0016 * (1 - o) * x
    y = y * (1 - o) + o * .5 * np.sin(a) * t; ax = np.interp(o, [0, 1], [.32, .5]); u, v = (ax - x) * c, y * c # u towards the front edge, v towards the suction side (downwind)
    q = math.radians(w); return u * math.cos(q) + v * math.sin(q), -u * math.sin(q) + v * math.cos(q) - 1.6 * (max(0, r - 6) / 39) ** 2
def blade(rs, n, name):
    bm = bmesh.new(); rows = []
    for r in rs: x, y = section(r, n); rows.append([bm.verts.new((float(p), float(q), r)) for p, q in zip(x, y)])
    for a, b in zip(rows, rows[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, name, 'shellwhite')
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(50)); return o
rs = np.concatenate([np.linspace(1.25, 9, 26), np.linspace(9.6, 40, 34), np.linspace(40.6, 45, 12)]); main = blade(rs, 56, 'skin')
B = [main, lathe([(.955, 1.34), (.985, 1.36), (.985, 1.42), (.955, 1.44)], m='dark', n=96, close=True, name='seal'), lathe([(.94, 1.9), (1.0, 1.915), (1.04, 1.96), (1.04, 1.985), (.94, 2.0)], m='rubber', n=96, close=True, name='rain collar')]
for r in np.arange(10, 24, .62): # Small fins that keep the air attached near the root.
    x, y = section(r, 56); k = 16
    for s in (-1, 1): B.append(box((.11, .035, .012), (float(x[k]) + .0, float(y[k]) + .016, r + s * .13), 'white', .002, 1, rot=(0, s * 14, 0), name='fin'))
for r in (24., 43.6):
    for k in (14, 42):
        x, y = section(r, 56); B.append(cyl(.03, .008, (float(x[k]), float(y[k]) - (.002 if k > 28 else .006), r), 'steel', .001, 20, rot=(90, 0, 0)))
join(B, 'blade'); blade([1.25, 2.5, 5, 8.5, 14, 24, 34, 41, 45], 12, 'farBlade')
# Spinner, hub and nose hatch ---------------------------------------------------
prof = [(.36, -2.62), (.40, -2.60), (.62, -2.52), (.9, -2.36), (1.18, -2.1), (1.42, -1.74), (1.6, -1.3), (1.7, -.8), (1.74, -.2), (1.74, .55), (1.74, 1.12), (1.7, 1.3), (1.6, 1.38), (1.48, 1.38), (1.46, 1.3)]
sp = lathe([(r, z) for r, z in prof], m='shellwhite', n=128, name='spin', smooth=40, close=False); sp.data.transform(Matrix.Rotation(math.radians(-90), 4, 'X')); sp.data.update() # z becomes y
for v in sp.data.vertices: pass
sol = sp.modifiers.new('t', 'SOLIDIFY'); sol.thickness = .028; sol.offset = -1; apply([sp])
for k in range(3):
    a = k * 120; t = cyl(1.03, 2.4, (0, 0, 0), 'shellwhite', .001, 96, rot=(0, a, 0)); cut(sp, t)
H = [sp]
for k in range(3):
    a = math.radians(k * 120); rot = (0, k * 120, 0)
    def turned(o): o.data.transform(Matrix.Rotation(a, 4, 'Y')); return o
    H += [turned(lathe([(1.03, 1.30), (1.075, 1.28), (1.085, 1.36), (1.085, 1.5), (1.06, 1.53), (1.03, 1.53)], m='shellwhite', n=96, close=True)), turned(lathe([(.9, 1.0), (1.0, 1.0), (1.0, 1.34), (.9, 1.34)], m='cast', n=72, close=True)), turned(lathe([(.55, 1.2), (1.0, 1.2), (1.0, 1.24), (.55, 1.24)], m='dark', n=48, close=True))]
    H += [turned(bolt((1.052 * math.cos(b), 1.052 * math.sin(b), 1.5), .013, rot=(0, 0, 0))) for b in np.linspace(0, math.tau, 24, endpoint=False)]
    s = a + math.radians(60) # Seams between the panels of the nose, with their screws.
    for i, ((r0, y0), (r1, y1)) in enumerate(zip(prof[2:10], prof[3:11])):
        L = math.hypot(r1 - r0, y1 - y0); m = ((r0 + r1) / 2 + .004, (y0 + y1) / 2); H.append(box((.05, L, .008), (m[0] * math.sin(s), m[1], m[0] * math.cos(s)), 'white', .002, 1, rot=(math.degrees(math.atan2(r1 - r0, y1 - y0)), math.degrees(s), 0), name='seam'))
        if i > 1:
            for e in (-.017, .017): H.append(cyl(.007, .004, ((m[0] + .003) * math.sin(s) + e * math.cos(s), m[1], (m[0] + .003) * math.cos(s) - e * math.sin(s)), 'steel', .001, 10, rot=(0, math.degrees(s), 0)))
H.append(lathe([(.33, -2.6), (.42, -2.6), (.42, -2.66), (.40, -2.675), (.33, -2.675)], m='alu', n=72, close=True, rot=(-90, 0, 0))) # rim the hatch closes on
H += [bolt((.385 * math.cos(b), -2.675, .385 * math.sin(b)), .008, rot=(90, 0, 0), m='steel') for b in np.linspace(0, math.tau, 16, endpoint=False)]
for q in H[-17:]: pass
join(H, 'spinner')
D = [lathe([(0, 0), (.33, 0), (.37, .012), (.375, .03), (.36, .046), (.2, .075), (0, .085)], m='shellwhite', n=72, rot=(90, 0, 0)), box((.05, .02, .16), (.36, -.03, 0), 'steel', .004), tube([(-.12, -.07, .1), (-.12, -.15, .1), (-.12, -.15, -.1), (-.12, -.07, -.1)], .011, 'steel', 10), box((.09, .012, .055), (.12, -.082, 0), 'yellow', .004)]
join(D, 'hatch')
# Nacelle ---------------------------------------------------------------------
def tunnel(sections, name, m='shellwhite', n=9):
    bm = bmesh.new(); rows = []
    for y, w, h, r, z in sections: rows.append([bm.verts.new((p, y, q + z)) for p, q in rounded(w, h, r, n)])
    for a, b in zip(rows, rows[1:]):
        for i in range(len(a)): bm.faces.new((a[i], a[(i + 1) % len(a)], b[(i + 1) % len(a)], b[i]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return soften(solid(bm, name, m), .02, 3, 50)
hy = -4.5; N = [tunnel([(-2.85, 2.7, 2.7, 1.1, 1.9), (-2.7, 3.0, 3.0, 1.1, 1.9), (-1.6, 3.4, 3.5, .8, 1.95), (0, 3.5, 3.9, .5, 1.95), (4.6, 3.5, 3.9, .5, 1.95), (5.9, 3.3, 3.5, .55, 2.05), (6.4, 2.9, 2.9, .6, 2.15)], 'body')]
N += [lathe([(1.36, 0), (1.36, .5), (1.28, .5), (1.28, 0)], (0, -3.0, 1.9), 'dark', 96, (90, 0, 0), close=True), cyl(1.12, .5, (0, -2.7, 1.9), 'cast', .02, 72, (90, 0, 0)), lathe([(1.2, -.35), (1.32, -.3), (1.32, .05), (1.2, .1)], m='dark', n=96, close=True)]
for s in (-1, 1): # Seams, louvres and a grab rail.
    N += [box((.012, 6.4, .035), (s * 1.755, 1.6, 1.62), 'white', .004, 1), *[box((.012, .03, 3.2), (s * 1.755, y, 1.95), 'white', .004, 1) for y in (-.2, 2.2, 4.4)]]
    for i in range(9): N.append(box((.05, 1.3, .045), (s * 1.75, 3.3, 2.3 + i * .085), 'dark', .006, 1, rot=(0, s * 28, 0)))
    N.append(tube([(s * 1.15, -1.0, 3.88), (s * 1.15, -1.0, 4.32), (s * 1.15, 4.4, 4.32), (s * 1.15, 4.4, 3.88)], .02, 'steel', 8, smooth=3)); N += [cyl(.016, .42, (s * 1.15, y, 3.88), 'steel', .002, 10) for y in (.3, 1.6, 2.9)]
N += [box((.95, .95, .06), (0, .4, 3.92), 'white', .02, 3), box((.2, .06, .05), (0, -.02, 3.96), 'steel', .01)]
N += [box((2.5, .16, 1.0), (0, 5.2, 4.35), 'dark', .02, 2), *[box((2.34, .03, .012), (0, 5.11, 3.93 + i * .055), 'steel', .003, 1) for i in range(16)], box((.1, .3, .5), (-1.1, 5.2, 4.0), 'steel', .01), box((.1, .3, .5), (1.1, 5.2, 4.0), 'steel', .01)]
N += [cyl(.03, 1.25, (.7, 4.5, 3.85), 'steel', .004, 14), cyl(.018, .9, (.25, 4.5, 4.85), 'steel', .003, 12, (0, 90, 0)), cyl(.014, .16, (.28, 4.5, 4.85), 'steel', .002, 10), cyl(.014, .16, (1.1, 4.5, 4.85), 'steel', .002, 10), cyl(.09, .06, (-.7, 4.45, 3.86), 'dark', .01, 24)]
join(N, 'nacelle'); lathe([(0, .19), (.05, .185), (.085, .14), (.09, 0), (0, 0)], m='red', n=28, name='beacon')
V = [box((.012, .3, .13), (0, .17, .07), 'dark', .003), cyl(.012, .16, m='dark', c=.001, n=10), cyl(.008, .22, (0, .03, .1), 'dark', .001, 8, (90, 0, 0))]; join(V, 'vane')
U = [cyl(.02, .1, m='dark', c=.002, n=12)] + [box((.15, .01, .01), (.09 * math.cos(a), .09 * math.sin(a), .08), 'dark', .002, 1, rot=(0, 0, math.degrees(a))) for a in (0, 2.094, 4.189)] + [lathe([(0, -.05), (.03, -.04), (.05, 0), (.045, 0), (0, -.045)], (.17 * math.cos(a), .17 * math.sin(a), .08), 'dark', 14, (90, 0, math.degrees(a))) for a in (0, 2.094, 4.189)]; join(U, 'cups')
# Tower -------------------------------------------------------------------------
top = 77.4; wide = lambda z: 2.05 - .87 * z / top; T = [lathe([(wide(z), z) for z in np.linspace(.35, top, 28)] + [(wide(top) + .1, top), (wide(top) + .1, top + .16), (0, top + .16)], m='shellwhite', n=96, name='tube', smooth=40)]
for z in np.arange(3.0, top, 2.86): T.append(lathe([(wide(z), z - .02), (wide(z) + .006, z), (wide(z), z + .02)], m='white', n=96))
for z in (14.6, 41.2): T.append(lathe([(wide(z), z - .16), (wide(z) + .05, z - .14), (wide(z) + .05, z + .14), (wide(z), z + .16)], m='shellwhite', n=96)); T.append(lathe([(wide(z) + .051, z - .006), (wide(z) + .052, z), (wide(z) + .051, z + .006)], m='dark', n=96))
join(T, 'tower')
F = [lathe([(0, -1.2), (3.3, -1.2), (3.3, .02), (3.1, .16), (2.32, .3), (0, .3)], m='concrete', n=96, smooth=20), lathe([(2.04, .3), (2.28, .3), (2.28, .38), (2.04, .38)], m='steel', n=96, close=True)] + [cyl(.028, .13, (2.2 * math.cos(a), 2.2 * math.sin(a), .36), 'steel', .003, 8) for a in np.linspace(0, math.tau, 72, endpoint=False)]
dz = 1.55; F += [box((.95, .14, 2.15), (0, -wide(2.6) - .0, dz + 1.05), 'white', .05, 4), box((.84, .05, 2.0), (0, -wide(2.6) - .06, dz + 1.05), 'shellwhite', .03, 3), box((.05, .06, .2), (.32, -wide(2.6) - .11, dz + 1.0), 'dark', .01), *[box((.5, .012, .018), (0, -wide(2.6) - .09, dz + 1.62 + i * .035), 'dark', .003, 1) for i in range(8)]]
F += [box((1.4, 1.1, .05), (0, -2.55, dz - .06), 'steel', .006), box((.34, .16, .14), (0, -wide(4.4) - .1, dz + 2.62), 'dark', .02), box((.28, .1, .02), (0, -wide(4.4) - .13, dz + 2.54), 'lamp', .002)]
for i in range(6): F.append(box((1.1, .28, .035), (0, -3.2 - i * .27, dz - .28 - i * .24), 'steel', .005))
for s in (-1, 1): F += [tube([(s * .6, -4.75, .1), (s * .6, -4.75, 1.0), (s * .6, -3.15, dz + .95), (s * .6, -2.05, dz + .95)], .022, 'steel', 8, smooth=3), box((.05, 1.75, .2), (s * .56, -3.9, .82), 'steel', .004, rot=(41, 0, 0)), cyl(.018, 1.0, (s * .6, -3.1, dz - .05), 'steel', .002, 8)]
join(F, 'base')
# Plain copies for the far ones.
join([lathe([(wide(z), z) for z in (-1, 20, 50, top)], m='shellwhite', n=20), lathe([(2.6, -1), (2.5, .3), (0, .3)], m='concrete', n=16)], 'farTower')
join([box((3.5, 9.0, 3.9), (0, 1.6, 1.95), 'shellwhite', .5, 2), box((2.5, .3, 1.0), (0, 5.2, 4.35), 'dark', .02, 1), cyl(1.3, 1.0, (0, -2.2, 1.9), 'dark', .02, 20, (90, 0, 0))], 'farBody')
fs = lathe([(0, -2.65), (.5, -2.58), (1.1, -2.2), (1.55, -1.45), (1.74, -.2), (1.72, 1.3), (0, 1.38)], m='shellwhite', n=24, rot=(-90, 0, 0)); join([fs] + [cyl(1.05, 1.5, (0, 0, 0), 'shellwhite', .02, 16, (0, a, 0)) for a in (0, 120, 240)], 'farHub')
# The transformer box beside the road, with the meter in its door --------------------
K = [box((2.6, 1.9, .3), (0, 0, .02), 'concrete', .03, 3), box((2.3, 1.6, 1.62), (0, 0, .98), 'boxgreen', .02, 3), box((2.52, 1.84, .1), (0, 0, 1.86), 'boxgreen', .03, 3), prism([(-1.24, 1.9), (1.24, 1.9), (1.24, 1.93), (0, 2.1), (-1.24, 1.93)], 1.8, (0, .9, 0), 'boxgreen', .01, 2, (90, 0, 0))]
for x in (-.57, .57):
    K += [box((1.09, .04, 1.5), (x, -.81, .98), 'boxgreen', .012, 3), box((.03, .05, .22), (x + (-.44 if x > 0 else .44), -.845, 1.0), 'steel', .008), *[cyl(.016, .1, (x + (.53 if x > 0 else -.53), -.84, z), 'steel', .002, 12) for z in (.4, .9, 1.45)]]
    K += [box((.8, .022, .03), (x, -.835, .36 + i * .05), 'boxgreen', .006, 1, rot=(24, 0, 0)) for i in range(5)]
K += [box((.19, .008, .17), (.57, -.834, 1.42), 'yellow', .004), box((.6, .05, .34), (-.57, -.85, 1.36), 'dark', .012, 3), box((.66, .02, .4), (-.57, -.838, 1.36), 'steel', .008, 2)] + [bolt((-.57 + a * .31, -.849, 1.36 + b * .18), .007, (90, 0, 0), 'steel') for a in (-1, 1) for b in (-1, 1)]
K += [cyl(.045, .5, (1.0, .3, -.1), 'plastic', .003, 16), cyl(.045, .5, (.86, .3, -.1), 'plastic', .003, 16)]
join(K, 'kiosk')
# Houses: walls, roof, windows with frames, chimney, gutters --------------------------
def house(name, w, d, h, pitch, wall, rows, cols, ell=False, chimney=(.3,), door=True, big=False):
    S, W = [], []; rise = math.tan(math.radians(pitch)) * d / 2; S.append(prism([(-d / 2, 0), (d / 2, 0), (d / 2, h), (0, h + rise), (-d / 2, h)], w, (-w / 2, 0, 0), wall, .02, 1, (90, 0, 90)))
    L = math.hypot(d / 2 + .45, rise * (1 + .9 / d)); ang = math.degrees(math.atan2(rise, d / 2))
    for s in (-1, 1):
        S.append(box((w + .7, L, .13), (0, s * (d / 4 + .225), h + rise / 2 - .1 + .09), 'tiles', .02, 1, (-s * ang, 0, 0))); S.append(tube([(-w / 2 - .35, s * (d / 2 + .5), h - .28), (w / 2 + .35, s * (d / 2 + .5), h - .28)], .06, 'dark', 8, smooth=1)); S.append(cyl(.045, h - .3, (w / 2 - .2, s * (d / 2 + .07), 0), 'dark', .002, 8))
    S.append(box((w + .7, .3, .1), (0, 0, h + rise + .02), 'tiles', .04, 2))
    for c in chimney: S += [box((.62, .5, 1.5), (w * (c - .5) * .9, 0, h + rise + .15), 'brick', .02, 1), box((.72, .6, .1), (w * (c - .5) * .9, 0, h + rise + .9), 'concrete', .02, 1), cyl(.1, .3, (w * (c - .5) * .9, 0, h + rise + .92), 'tiles', .01, 10)]
    def window(x, y, z, a, ww=1.0, wh=1.25):
        r = Matrix.Rotation(a, 4, 'Z'); p = lambda dx, dy, dz: tuple(r @ Vector((dx, dy, 0)) + Vector((x, y, z + dz)))
        W.append(box((ww, .03, wh), p(0, -.0, 0), 'pane', 0, 1, (0, 0, math.degrees(a))))
        S.extend([box((ww + .2, .1, .1), p(0, -.03, wh / 2 + .05), 'white', .01, 1, (0, 0, math.degrees(a))), box((ww + .3, .18, .08), p(0, -.07, -wh / 2 - .06), 'concrete', .01, 1, (0, 0, math.degrees(a))), box((.07, .06, wh), p(0, -.03, 0), 'white', .005, 1, (0, 0, math.degrees(a))), box((ww, .06, .06), p(0, -.03, wh * .18), 'white', .005, 1, (0, 0, math.degrees(a)))] + [box((.1, .1, wh + .1), p(s * (ww / 2 + .03), -.03, 0), 'white', .01, 1, (0, 0, math.degrees(a))) for s in (-1, 1)])
    for j in range(rows):
        for i in range(cols):
            x = (i + .5) / cols * w - w / 2
            for s, a in ((-1, 0), (1, math.pi)):
                if j == 0 and s < 0 and i == cols // 2 and door: S.append(box((1.05, .08, 2.1), (x, -d / 2 - .02, 1.05), 'dark', .02, 1)); S.append(box((1.6, .7, .1), (x, -d / 2 - .35, 2.35), 'tiles', .02, 1, (12, 0, 0))); continue
                window(x, s * (d / 2 + .01), 1.55 + j * 2.75, a)
        for s, a in ((1, math.pi / 2), (-1, -math.pi / 2)):
            for k in (-1, 1): window(s * (w / 2 + .01), k * d * .22, 1.55 + j * 2.75, a)
    for s, a in ((1, math.pi / 2), (-1, -math.pi / 2)):
        if rise > 2: window(s * (w / 2 + .01), 0, h + rise * .35, a, .8, 1.0)
    if big: W.clear()
    join(S, name)
    if W: join(W, name + 'Panes')
house('house0', 11, 7.6, 5.6, 44, 'plaster', 2, 4, chimney=(.12, .9)); house('house1', 8.4, 7, 3.1, 48, 'plaster', 1, 3); house('house2', 15, 8, 5.6, 42, 'brick', 2, 5, chimney=(.08, .5, .95)); house('house3', 9, 8, 5.7, 40, 'stone', 2, 3)
house('barn', 22, 11, 4.4, 34, 'timber', 0, 1, chimney=(), door=False, big=True)
C = [prism([(-4.2, 0), (4.2, 0), (4.2, 7), (0, 12.6), (-4.2, 7)], 19, (0, 0, 0), 'stone', .03, 1, (90, 0, 90)), box((5, 5, 17), (-2.4, 0, 8.5), 'stone', .06, 1), lathe([(3.75, 0), (3.2, .5), (0, 15)], (-2.4, 0, 17), 'tiles', 4, (0, 0, 45), smooth=10), cyl(.04, 1.8, (-2.4, 0, 31.6), 'gold', .002, 8), cyl(.34, .02, (-2.4, 0, 32.2), 'gold', .002, 12)]
for s in (-1, 1): C.append(box((20, 8.0, .16), (9.6, s * 2.25, 9.75), 'tiles', .02, 1, (-s * 53.1, 0, 0)))
CP = [box((1.1, .06, 3.6), (3.4 + i * 4, s * 4.22, 3.8), 'pane', .001, 1) for i in range(4) for s in (-1, 1)] + [box((.06, .9, 1.8), (-4.92, 0, 13.6), 'pane', .001, 1)]; join(C, 'church'); join(CP, 'churchPanes')
join([cyl(.05, 5.2, m='dark', c=.004, n=8), tube([(0, 0, 5.1), (0, -.3, 5.4), (0, -.8, 5.45)], .035, 'dark', 6, smooth=4), box((.2, .5, .1), (0, -.95, 5.42), 'dark', .02, 1), box((.14, .36, .02), (0, -.95, 5.36), 'lamp', .001, 1)], 'streetlamp')
print({o.name: tris([o]) for o in meshes()})
if 'look' in sys.argv:
    SP = '/tmp/forge/rt'; mat('shellwhite').node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.72, .74, .74, 1); mat('shellwhite').node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .35; mat('boxgreen').node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.1, .2, .15, 1); mat('tiles').node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.3, .12, .08, 1)
    for o in meshes(): o.hide_render = o.name not in ('blade', 'spinner', 'hatch', 'nacelle', 'tower', 'base', 'beacon', 'vane', 'cups')
    for n, z in (('nacelle', top), ('beacon', top)): G(n).location.z += z
    G('spinner').location = (0, hy, top + 1.9); G('hatch').location = (-.3, hy - 2.7, top + 1.9)
    for k in range(3):
        b = G('blade') if k == 0 else G('blade').copy()
        if k: bpy.context.collection.objects.link(b)
        b.matrix_world = Matrix.Translation((0, hy, top + 1.9)) @ Matrix.Rotation(math.radians(k * 120 + 180), 4, 'Y') @ Matrix.Rotation(math.radians(-60 if k else -90), 4, 'Z')
    G('beacon').location = (-.7, 4.45, top + 3.9); G('vane').location = (.29, 4.5, top + 5); G('cups').location = (1.1, 4.5, top + 5)
    sky(sys.argv[-1], 1., 60); shot(SP + '/o1.png', (9, -19, top + 1), (0, -2, top + 1), 35, (960, 600), 24); shot(SP + '/o2.png', (4.5, -13, 2.2), (0, 0, 3.2), 35, (700, 520), 24)
    for o in meshes(): o.hide_render = not (o.name.startswith(('house', 'barn', 'church', 'kiosk', 'streetlamp')))
    for i, n in enumerate(('house0', 'house1', 'house2', 'house3', 'barn', 'church')):
        for q in (n, n + 'Panes'):
            if q in bpy.data.objects: G(q).location = (i * 17 - 30, 20 + i % 2 * 4, 0)
    G('kiosk').location = (-9, 0, 0); shot(SP + '/o3.png', (-9, -9, 5), (4, 20, 5), 28, (960, 520), 24); G('kiosk').rotation_euler = (0, 0, 0); shot(SP + '/o4.png', (-8.4, -3.6, 1.6), (-9, 0, 1.1), 35, (700, 520), 24)
else: # then: python models/ridge_pack.py ridge-out.glb assets/ridge-out.bin
    export(sys.argv[-1])
