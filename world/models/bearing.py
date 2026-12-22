"""A 6004 deep-groove bearing, good enough to fill the screen: 20 x 42 x 12 mm,
nine 6.35 mm balls, and the pressed, riveted steel cage a plain one really has.
Writes bearing.glb: outer, inner, cage, ball (one, at the middle) and mini, the
whole thing in a few thousand triangles for rows of them."""
from kit import *
fresh(); R, B, W = 15.5, 3.175, 12.; k = .001

def corner(r, z, c, a0, n=5):   # a round corner, centre inside the metal
    return [(r + c * math.cos(math.radians(a0 + 90 * i / n)), z + c * math.sin(math.radians(a0 + 90 * i / n))) for i in range(n + 1)]

def race(sign, half, n):
    g = 3.31; e = R - sign * .045      # the groove is a touch bigger than the ball
    return [(e + sign * math.sqrt(max(0, g * g - (z - W / 2) ** 2)), z) for z in np.linspace(W / 2 - half, W / 2 + half, n)]

def rings(n, q, m='ground'):
    s = 17.95; t = 13.05                # shoulders beside the groove
    out = corner(21 - .6, .6, .6, -90, q) + corner(21 - .6, W - .6, .6, 0, q) + corner(s + .3, W - .3, .3, 90, max(1, q // 2)) + race(1, 2.18, 4 * q + 1)[::-1] + corner(s + .3, .3, .3, 180, max(1, q // 2))
    inn = corner(t - .3, .3, .3, -90, max(1, q // 2)) + race(-1, 2.18, 4 * q + 1) + corner(t - .3, W - .3, .3, 0, max(1, q // 2)) + corner(10.6, W - .6, .6, 90, q) + corner(10.6, .6, .6, 180, q)
    o = [lathe([(r * k, z * k) for r, z in p], m=m, n=n, name=nm, close=True, smooth=40) for p, nm in ((out, 'outer'), (inn, 'inner'))]
    for a in o: w = a.modifiers.new('flat', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 80   # flat faces stay flat, corners stay round
    return o

def balls(u, v, only=False):
    o = []
    for i in range(1 if only else 9):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=B * k); b = solid(bm, 'ball', 'bright')
        if not only: t = i / 9 * math.tau; place(b, (R * k * math.cos(t), R * k * math.sin(t), W / 2 * k))
        for p in b.data.polygons: p.use_smooth = True
        o.append(b)
    return o

def cage(ns, nw):
    """Two thin halves that cup each ball and meet, riveted, between them."""
    th, wide, rad = .5, 1.55, B + .14; bm = bmesh.new(); pitch = math.tau / 9; rows = 9 * ns; rho = rad + th / 2
    def height(s, w):
        h = math.sqrt(max(0, rho * rho - s * s - w * w * .8)); flat = th / 2 + .01
        # A small round where the cup meets the flat.
        d = h - flat; return flat + (d + math.sqrt(d * d + .12)) / 2 - .06 if abs(s) < rho + 1 else flat
    for side in (1, -1):
        g = []
        for i in range(rows):
            t = i / ns; t = (t - round(t)); s = t * pitch * R; a = i / rows * math.tau; col = []
            for skin in (1, -1):
                for j in range(nw + 1):
                    w = (-1 + 2 * j / nw) * wide * skin; h = height(s, w) + skin * th / 2; col.append(bm.verts.new(((R + w) * k * math.cos(a), (R + w) * k * math.sin(a), (W / 2 + side * h) * k)))
            g.append(col)
        m = len(g[0])
        for i in range(rows):
            for j in range(m):
                q = (g[i][j], g[(i + 1) % rows][j], g[(i + 1) % rows][(j + 1) % m], g[i][(j + 1) % m]); bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = [solid(bm, 'cage', 'steel')]
    for p in o[0].data.polygons: p.use_smooth = True
    o[0].data.set_sharp_from_angle(angle=math.radians(40))
    for i in range(9):
        a = (i + .5) * pitch
        for s in (1, -1): o.append(lathe([(0, .42), (.35, .4), (.62, .27), (.74, .0)], (R * k * math.cos(a), R * k * math.sin(a), (W / 2 + s * (th + .01)) * k), 'steel', 14, (0 if s > 0 else 180, 0, 0), 'rivet'))
        for v in range(len(o) - 2, len(o)): o[v].data.transform(Matrix.Scale(k, 4))
    return o

rings(128, 3); balls(32, 20, True); join(cage(20, 5), 'cage')
hold = [o for o in meshes()]; small = rings(40, 1) + balls(10, 7); c = cage(6, 1); small.append(c[0])
for o in c[1:]: bpy.data.objects.remove(o)
join(small, 'mini')
for o in meshes(): o.name = o.name.split('.')[0]
for o in meshes():
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
for o in meshes(): print(o.name, tris([o]))
if 'look' in sys.argv:
    b = bpy.data.objects['ball']; bpy.data.objects['mini'].location.x = .05
    for i in range(9):
        q = b.copy(); bpy.context.collection.objects.link(q); t = i / 9 * math.tau; q.location = (R * k * math.cos(t), R * k * math.sin(t), W / 2 * k)
    b.hide_render = True; box((.4, .4, .002), (0, 0, -.001), 'wood', 0); sky('/tmp/forge/ph/shop.hdr', .8)
    shot('/tmp/forge/shots/read/m-bearing.png', (.022, -.05, .085), (.003, 0, .004), 58, (1000, 640), 40, exposure=.4)
else: export(OUT + '/bearing.glb')
