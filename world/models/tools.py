"""Cutters, holder and touch probe. Tip at the origin, pointing down."""
from kit import *
fresh()
def flute(dia, flutes, cutl, total, name, tip=.0):
    """An end mill whose section twists as it rises, so light runs up real flutes."""
    R = dia / 2; per = 40; n = flutes * per; rows = 90; bm = bmesh.new(); g = []
    def section(t):   # 0..1 across one tooth: land, then the flute's hollow
        if t < .1: return 1 - .006 * t / .1
        if t < .2: return .994 - .05 * (t - .1) / .1
        q = (t - .2) / .8; return .944 - .36 * math.sin(math.pi * min(1, q * .92 + .02)) ** .72 * (1 - .15 * q) if q < .96 else .97 + .03 * (q - .96) / .04
    helix = math.tan(math.radians(42)) / R
    for i in range(rows + 1):
        z = cutl * 1.12 * i / rows; fade = max(0, min(1, (z - cutl) / (cutl * .12)))
        g.append([bm.verts.new((R * (section(j % per / per) * (1 - fade) + fade) * math.cos(-(j / n * math.tau) - z * helix), R * (section(j % per / per) * (1 - fade) + fade) * math.sin(-(j / n * math.tau) - z * helix), z + (.018 * R * (1 - section(j % per / per)) if not i else 0))) for j in range(n)])
    for a, b in zip(g, g[1:]):
        for j in range(n): bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    c = bm.verts.new((0, 0, R * .05))
    for j in range(n): bm.faces.new((c, g[0][(j + 1) % n], g[0][j]))
    top = [bm.verts.new((R * math.cos(-(j / n * math.tau) - g_off), R * math.sin(-(j / n * math.tau) - g_off), total)) for g_off in [cutl * 1.12 * helix] for j in range(n)]
    for j in range(n): bm.faces.new((g[-1][j], g[-1][(j + 1) % n], top[(j + 1) % n], top[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, name, 'carbide')
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(38)); return o
flute(.010, 3, .032, .06, 'mill10'); flute(.004, 3, .014, .034, 'mill4')
# Face mill: a body with five polished inserts.
b = lathe([(0, .004), (.0225, .004), (.0245, .008), (.0245, .02), (.021, .03), (.016, .045), (0, .045)], m='oxide', n=96, name='face')
for i in range(5):
    t = i / 5 * math.tau; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(.0032, .0085, .0095), verts=bm.verts)
    q = soften(solid(bm, 'insert', 'gold'), .0006, 2); place(q, (.0221 * math.cos(t), .0221 * math.sin(t), .0052), (8, 0, math.degrees(t)))
    bolt((.0245 * math.cos(t), .0245 * math.sin(t), .006), .0012, (0, 90, math.degrees(t)), 'steel')
join([o for o in meshes() if o.name.split('.')[0] in ('face', 'insert', 'bolt')], 'facemill')
# Drill.
flute(.0084, 2, .034, .052, 'drill')
# Shrink-fit holder and spindle nose, sitting 32 mm above the tip.
z = .034
lathe([(.0051, z), (.0095, z), (.0105, z + .001), (.0145, z + .045), (.0205, z + .046), (.0205, z + .052), (.0315, z + .0525), (.0315, z + .0565), (.028, z + .0585), (.028, z + .0635), (.0315, z + .0655), (.0315, z + .0705), (.022, z + .071), (.022, z + .09), (0, z + .09)], m='ground', n=96, name='holder', smooth=24)
for s in (0, 180): box((.0105, .0165, .012), (.0268 * math.cos(math.radians(s)), .0268 * math.sin(math.radians(s)), z + .0645), 'oxide', .0008, name='key')
join([o for o in meshes() if o.name.split('.')[0] in ('holder', 'key')], 'holder')
z += .0715
lathe([(.0225, z), (.0415, z), (.043, z + .0015), (.043, z + .012), (.049, z + .0125), (.049, z + .03), (.0505, z + .0315), (.062, z + .032), (.064, z + .034), (.064, z + .1), (.075, z + .112), (.075, z + .26), (0, z + .26)], m='ground', n=128, name='nose', smooth=24)
for i in range(8):
    t = (i + .5) / 8 * 360; bolt((.0555 * math.cos(math.radians(t)), .0555 * math.sin(math.radians(t)), z + .0322), .0034, (180, 0, 0), 'oxide')
for i in range(4):
    t = math.radians(i * 90 + 45); q = lathe([(.0018, 0), (.0042, 0), (.0052, .002), (.0052, .011), (.0018, .011)], (.0575 * math.cos(t), .0575 * math.sin(t), z + .029), 'brass', 24, (180 + 0, 0, 0), 'jet', close=True); q.rotation_euler = (Vector((-math.cos(t) * .36, -math.sin(t) * .36, -1))).to_track_quat('Z', 'Y').to_euler()
box((.0159, .0205, .0085), (.031, 0, z + .001), 'steel', .0006, name='dog'); box((.0159, .0205, .0085), (-.031, 0, z + .001), 'steel', .0006, name='dog')
join([o for o in meshes() if o.name.split('.')[0] in ('nose', 'bolt', 'jet', 'dog')], 'spindle')
# Touch probe: ruby on a ceramic stem, a turned body with lamps behind windows.
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=26, radius=.0015); q = solid(bm, 'tip', 'ruby'); place(q, (0, 0, .0015))
for p in q.data.polygons: p.use_smooth = True
lathe([(0, .0026), (.0006, .0026), (.0006, .036), (.0022, .038), (.0022, .044), (.0046, .046), (.0046, .049), (0, .049)], m='ceramic', n=32, name='stem')
lathe([(0, .049), (.008, .049), (.013, .0535), (.0205, .056), (.0205, .0635), (.0205, .0636), (0, .0636)], m='ground', n=96, name='body')
lathe([(0, .0636), (.0198, .0637), (.0198, .0735), (0, .0736)], m='lens', n=96, name='lens')
lathe([(0, .0736), (.0205, .0737), (.0205, .098), (.018, .1), (.018, .106), (0, .106)], m='oxide', n=96, name='top')
join([o for o in meshes() if o.name.split('.')[0] in ('tip', 'stem', 'body', 'lens', 'top')], 'probe')
export(OUT + '/tools.glb')
if len(sys.argv) > 1:
    mat('gold').node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.8, .55, .2, 1)
    for i, n in enumerate(('mill10', 'facemill', 'probe', 'drill', 'mill4')): bpy.data.objects[n].location.x = (i - 1) * .07
    c = bpy.data.objects['holder']; bpy.data.objects['holder'].location.x = -.07; bpy.data.objects['spindle'].location.x = -.07
    sky(sys.argv[1]); shot('/tmp/claude-0/s/183803141104/scratchpad/w3/tools.png', (.02, -.42, .09), (.0, 0, .045), 50, (1000, 620), 32)
