"""The bench where the file is read, at dusk. The part's base is the origin and
the bench top is 8 mm below it, where the raw block's underside will be.
Writes read-bench.glb (room + lamp in joints), its baked light, and what shiny things
on the bench see around them. PH is a folder of Poly Haven models (see CREDITS-read)."""
from kit import *
PH = '/tmp/forge/read/ph/'; look = 'look' in sys.argv
fresh(); rnd = np.random.default_rng(11); T = -.008
SURFACE.update(benchtop=((.09, .045, .028), .0, .5), drawers=((.24, .12, .055), .0, .55), vice=((.11, .1, .09), .5, .6), oilcan=((.3, .03, .025), .1, .4), peg=((.12, .085, .055), .0, .8), plaster=((.13, .135, .13), .0, .9),
               duskHigh=((0, 0, 0), .0, 1), duskLow=((0, 0, 0), .0, 1), bulb=((0, 0, 0), .0, 1), paper=((.72, .69, .6), .0, .9), enamel=((.02, .028, .03), .0, .25), inner=((.85, .83, .78), .0, .5), rag=((.16, .19, .23), .0, .95), rose=((.23, .1, .055), .0, .45))
S = []
def lay(o, at, turn=0, tip=(0, 0)): o.location = at; o.rotation_euler = Euler((math.radians(tip[0]), math.radians(tip[1]), math.radians(turn))); return o
# The room ---------------------------------------------------------------------
S += [box((2.1, .8, .055), (0, .1, T - .0275), 'benchtop', .006, 4, name='top')]
Y = .52
S += [box((2.6, .03, .2), (0, Y, T + .06), 'rose', .004), box((2.6, .035, .02), (0, Y - .005, T + .165), 'rose', .004)]
# Wall with a window on the left.
wx0, wx1, wz0, wz1 = -.86, -.2, .2, .86
S += [box((2.6 - (wx1 + 1.3), .04, 1.5), ((wx1 + 1.3) / 2, Y + .035, .75), 'plaster', 0), box((wx0 + 1.3, .04, 1.5), ((wx0 - 1.3) / 2, Y + .035, .75), 'plaster', 0), box((wx1 - wx0, .04, wz0 + .02), ((wx0 + wx1) / 2, Y + .035, wz0 / 2), 'plaster', 0), box((wx1 - wx0, .04, 1.5 - wz1), ((wx0 + wx1) / 2, Y + .035, (1.5 + wz1) / 2), 'plaster', 0)]
fr = lambda sx, sz, x, z: S.append(box((sx, .05, sz), (x, Y + .025, z), 'enamel', .004))
for x in (wx0, (wx0 + wx1) / 2, wx1): fr(.026 if x not in (wx0, wx1) else .036, wz1 - wz0, x, (wz0 + wz1) / 2)
for z in (wz0, wz0 + .22, wz0 + .44, wz1): fr(wx1 - wx0, .02 if wz0 < z < wz1 else .036, (wx0 + wx1) / 2, z)
S += [box((.74, .07, .022), ((wx0 + wx1) / 2, Y - .015, wz0 - .02), 'rose', .004)]
S += [box((.8, .002, .42), ((wx0 + wx1) / 2, Y + .13, wz0 + .46), 'duskHigh', 0), box((.8, .002, .26), ((wx0 + wx1) / 2, Y + .13, wz0 + .12), 'duskLow', 0)]
# Pegboard with hand tools, right of the window.
S += [box((1.2, .008, .62), (.5, Y + .005, .62), 'peg', .002)]
bm = bmesh.new()
for i in range(46):
    for j in range(23):
        c = Vector((-.075 + i * .0255, Y + .0005, .33 + j * .0255)); v = [bm.verts.new(c + Vector((.0032 * math.cos(a), 0, .0032 * math.sin(a)))) for a in np.arange(0, math.tau, math.tau / 6)]; bm.faces.new(v[::-1])
S.append(solid(bm, 'holes', 'rubber'))
def spanner(x, z, L, rot):
    o = [box((L * .09, .005, L * .78), (0, 0, 0), 'steel', .002)]
    for s in (-1, 1): o.append(ring(L * .062, L * .12, .008, (0, .004, s * L * .43), 'steel', rot=(90, 0, 0), n=28))
    q = join(o, 'sp'); q.rotation_euler = (0, math.radians(rot), 0); q.location = (x, Y - .008, z); return q
S += [spanner(.0 + i * .05, .62 - i * .012, .25 - i * .022, 0) for i in range(6)]
S += [prism([(0, 0), (.17, 0), (.17, .022), (.022, .022), (.022, .12), (0, .12)], .004, (.36, Y - .002, .5), 'steel', .0006, rot=(90, 0, 0)), prism([(0, 0), (.022, 0), (.022, .1), (0, .1)], .014, (.36, Y - .002, .5), 'oxide', .001, rot=(90, 0, 0))]
S += [box((.018, .006, .3), (.6, Y - .006, .62), 'steel', .001), box((.05, .008, .018), (.616, Y - .008, .755), 'steel', .001), box((.05, .008, .018), (.616, Y - .008, .69), 'steel', .001)]
for i, x in enumerate((.7, .75, .8, .85)): S += [cyl(.012, .1, (x, Y - .02, .63), ('red', 'yellow', 'dark', 'blue')[i], .003, 20), cyl(.0035, .12, (x, Y - .02, .51), 'steel', .0004, 12)]
# Scanned things ------------------------------------------------------------------
def scan(name, m, at, turn, size, keep=1.):
    bpy.ops.object.select_all(action='DESELECT'); bpy.ops.import_scene.gltf(filepath=f'{PH}{name}/{name}.gltf'); new = [o for o in bpy.context.selected_objects]; ms = [o for o in new if o.type == 'MESH']
    for o in ms: o.data.materials.clear(); o.data.materials.append(mat(m)); [setattr(l, 'name', 'UVMap') for l in o.data.uv_layers[:1]]
    spare = [q for q in new if q.type != 'MESH']; o = join(ms, name)
    for q in spare: bpy.data.objects.remove(q)
    v = np.array([p.co for p in o.data.vertices]); lo, hi = v.min(0), v.max(0); k = size / max(hi - lo)
    o.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation(Vector((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))); lay(o, at, turn)
    if keep < 1: d = o.modifiers.new('less', 'DECIMATE'); d.ratio = keep
    return o
chest = scan('vintage_wooden_drawer_01', 'drawers', (.4, .375, T), -4, .54); S.append(chest)
S += [scan('bench_vice_01', 'vice', (.62, .06, T), 62, .36), scan('small_oil_can_01', 'oilcan', (-.27, .4, T), 148, .2, .35)]
# On the drawers: a height gauge, a few boxes, a jar of pencils.
cz = T + .345
S += [cyl(.04, .018, (.24, .36, cz), 'cast', .003), cyl(.007, .24, (.24, .36, cz + .015), 'bright', .001), box((.03, .03, .035), (.24, .36, cz + .16), 'dark', .003), ring(.018, .028, .018, (.24, .318, cz + .175), 'steel', rot=(90, 0, 0)), cyl(.0265, .002, (.24, .318, cz + .175), 'white', rot=(90, 0, 0))]
S += [box((.17, .11, .05), (.45, .37, cz + .025), 'card', .002, rot=(0, 0, 9)), box((.12, .09, .04), (.46, .37, cz + .071), 'white', .002, rot=(0, 0, -7))]
# On the bench --------------------------------------------------------------------
# A tray of twelve bearings. The page puts the bearings in it.
def tray(cx, cy, turn):
    p, nx, ny, w, d, h = .049, 4, 3, .204, .155, .012
    o = [prism(rounded(w, d, .006), h, (0, 0, 0), 'rose', .0012, holes=[(x, y, .0222) for x in [(i - 1.5) * p for i in range(nx)] for y in [(j - 1) * p for j in range(ny)]]), box((w - .002, d - .002, .003), (0, 0, .0008), 'rose', .0008)]
    for s in (-1, 1): o += [box((w + .012, .007, .021), (0, s * (d / 2 + .003), .0105), 'rose', .0015), box((.007, d + .012, .021), (s * (w / 2 + .003), 0, .0105), 'rose', .0015)]
    return lay(join(o, 'tray'), (cx, cy, T), turn)
S.append(tray(.232, .058, -14))
# A box of gauge blocks, open.
g = [box((.2, .11, .022), (0, 0, .011), 'rose', .002), box((.186, .096, .003), (0, 0, .0215), 'fabric', .0005), box((.2, .008, .11), (0, .06, .075), 'rose', .002, rot=(-14, 0, 0))]
for r in range(4):
    for i in range(17):
        if rnd.random() < .06: continue
        w = .009 * (.35 + .6 * (i / 17) ** .8); g.append(box((w, .0165, .03), (-.084 + i * .0104, -.036 + r * .0232, .029), 'bright', .0004, 1))
S.append(lay(join(g, 'gauges'), (-.02, .285, T), 7))
# Micrometer, lying near the front.
m = [prism([(.0, -.0), (.0, .012), (-.006, .02), (-.03, .034), (-.052, .02), (-.058, -.004), (-.052, -.03), (-.03, -.044), (.012, -.044), (.012, -.032), (-.024, -.032), (-.039, -.022), (-.044, -.004), (-.04, .01), (-.029, .02), (-.013, .009), (-.012, 0)], .0085, (0, 0, .002), 'enamel', .0016, 3)]
m = [box((.075, .012, .0095), (0, -.03, .008), 'enamel', .003, 4), box((.012, .036, .0095), (-.034, -.014, .008), 'enamel', .003, 4), box((.012, .036, .0095), (.033, -.014, .008), 'enamel', .003, 4), box((.04, .014, .0105), (0, -.03, .008), 'steel', .001)]
m += [cyl(.0033, .012, (-.031, .001, .008), 'bright', .0003, 28, (0, 90, 0)), cyl(.0033, .03, (.003, .001, .008), 'bright', .0003, 28, (0, 90, 0)), cyl(.0052, .02, (.036, .001, .008), 'steel', .0004, 40, (0, 90, 0)), lathe([(0, 0), (.0058, 0), (.0078, .006), (.0078, .03), (.007, .031), (0, .031)], (.052, .001, .008), 'ground', 64, (0, 90, 0)), cyl(.0048, .014, (.083, .001, .008), 'steel', .0008, 30, (0, 90, 0))]
for i in range(40): a = i / 40 * math.tau; m.append(box((.016, .0005, .0005), (.071, .001 + .0079 * math.cos(a), .008 + .0079 * math.sin(a)), 'steel', 0))
S.append(lay(join(m, 'mic'), (-.16, -.105, T + .0006), 24))
# Pencil and steel rule.
S += [lay(join([cyl(.0036, .13, (0, 0, .02), 'yellow', .0002, 6), lathe([(0, 0), (.0008, .003), (.0036, .0205), (0, .0205)], (0, 0, 0), 'white', 6, name='tip'), cyl(.0038, .012, (0, 0, .148), 'brass', .0004, 16)], 'pencil'), (-.205, .04, T + .0045), 38, (90, 0))]
rl = [box((.16, .019, .0009), (0, 0, .0006), 'steel', .0001)] + [box((.00025, .003 if i % 10 else .0075 if i % 5 else .005, .0002), (-.078 + i * .001, .0095 - (.0015 if i % 10 else .0037), .0011), 'dark', 0) for i in range(156)]
S.append(lay(join(rl, 'rule'), (.115, -.145, T), -9))
# A rag with folds. The cracked mount rests on it.
def rag(cx, cy, turn, w=.165, d=.14, n=46):
    bm = bmesh.new(); g = []
    for i in range(n + 1):
        row = []
        for j in range(n + 1):
            x, y = (i / n - .5), (j / n - .5); e = max(abs(x), abs(y)) * 2; q = .0035 * (math.sin(x * 17 + y * 6) * math.sin(y * 13 - x * 4) + .6 * math.sin(x * 31 + 2) * math.sin(y * 27 + 1)); lift = max(0, e - .7) * .009 * (1 + math.sin(x * 21 + y * 17))
            row.append(bm.verts.new((x * w * (1 + .06 * math.sin(y * 9)), y * d * (1 + .07 * math.sin(x * 8 + 1)), .003 + (q + .0025) * smooth(e) + lift)))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for j in range(n): bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
    o = solid(bm, 'rag', 'rag'); so = o.modifiers.new('t', 'SOLIDIFY'); so.thickness = .0014; so.offset = -1
    for p in o.data.polygons: p.use_smooth = True
    return lay(o, (cx, cy, T), turn)
smooth = lambda e: min(1, max(0, (e - .3) / .4))
S.append(rag(-.205, .172, 17))
# Lamp flex across the bench.
S += [tube([(-.37, .26, T + .012), (-.41, .29, T + .004), (-.47, .27, T + .004), (-.52, .3, T + .004), (-.6, .44, T + .004), (-.62, .5, T + .02)], .003, 'rubber', 10)]
room = join(S, 'room')
# The lamp, in joints. Each arm turns at its own origin and runs up Z -----------------
A1, A2 = .27, .25
join([lathe([(0, 0), (.078, 0), (.08, .002), (.08, .012), (.074, .018), (.02, .024), (.0125, .027), (.0125, .052), (.0145, .054), (.0145, .066), (0, .068)], m='enamel', n=96, name='b'), cyl(.007, .034, (0, .017, .062), 'brass', .001, 28, (90, 0, 0)), lathe([(0, 0), (.011, 0), (.012, .002), (.012, .009), (.004, .012), (0, .012)], (0, .017, .062), 'brass', 12, (-90, 0, 0), smooth=20)], 'lampBase')
def arm(L, name):
    o = []
    for s in (-1, 1): o += [box((.0075, .0055, L), (0, s * .0115, L / 2), 'enamel', .0012), cyl(.0085, .006, (0, s * .0115 + .003, 0), 'steel', .0008, 28, (90, 0, 0)), cyl(.0085, .006, (0, s * .0115 + .003, L), 'steel', .0008, 28, (90, 0, 0))]
    o += [cyl(.0032, .036, (0, .018, z), 'brass', .0004, 18, (90, 0, 0)) for z in (0, L)] + [cyl(.0022, .023, (0, .0115, L * .5), 'steel', .0003, 12, (90, 0, 0))]
    pts = [(.0042 * math.cos(a), .0042 * math.sin(a), L * .16 + (L * .3) * a / (math.tau * 26)) for a in np.arange(0, math.tau * 26, .55)]
    o += [tube(pts, .0008, 'steel', 5, smooth=1), cyl(.001, L * .14, (0, 0, L * .03), 'steel', .0001, 8), cyl(.001, L * .06, (0, 0, L * .455), 'steel', .0001, 8), tube([(.006, .0115, L * .02), (.0075, .0125, L * .3), (.0062, .012, L * .7), (.006, .0115, L * .98)], .0021, 'rubber', 8)]
    return join(o, name)
arm(A1, 'lampArm1'); arm(A2, 'lampArm2')
def flow(q, n=7):   # a smooth run through a few points, for spun metal
    q = [Vector(a) for a in q]; e = [2 * q[0] - q[1]] + q + [2 * q[-1] - q[-2]]; o = []
    for i in range(1, len(e) - 2):
        a, b, c, d = e[i - 1:i + 3]
        for k in range(n): t = k / n; o.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return o + [tuple(q[-1])]
shade = [(.0, -.012), (.0215, -.012), (.0225, -.014), (.0225, -.056)] + flow([(.025, -.06), (.034, -.066), (.052, -.084), (.066, -.108), (.0745, -.136)]) + [(.0752, -.1375)]
ins = [(.0738, -.1372)] + flow([(.0728, -.135), (.0645, -.108), (.0505, -.085), (.033, -.0675), (.02, -.062)]) + [(0, -.0615)]
h = [lathe(shade, m='enamel', n=96, name='shade', smooth=40), lathe(ins, m='inner', n=96, name='inside', smooth=60), lathe([(.0752, -.1375), (.0764, -.1385), (.0752, -.1398), (.0738, -.1372)], m='steel', n=96, name='lip')]
h += [lathe([(0, -.062), (.011, -.063), (.0125, -.074), (.0125, -.078), (.0215, -.092), (.0245, -.104), (.0215, -.117), (.012, -.1245), (0, -.1265)], m='bulb', n=40, name='glass', smooth=80), lathe([(.013, -.0625), (.0135, -.078), (.0125, -.0785)], m='brass', n=32, name='socket')]
h += [cyl(.009, .034, (0, .017, 0), 'brass', .001, 24, (90, 0, 0)), box((.014, .012, .02), (0, 0, -.006), 'enamel', .002)] + [box((.0035, .002, .022), (.0226 * math.cos(a), .0226 * math.sin(a), -.036), 'rubber', .0004, 1, (0, 0, math.degrees(a) + 90)) for a in np.arange(0, math.tau, math.tau / 10)]
join(h, 'lampHead')
lamp = [bpy.data.objects[n] for n in ('lampBase', 'lampArm1', 'lampArm2', 'lampHead')]
# Light -----------------------------------------------------------------------------
glow('duskHigh', 1.9, (.2, .36, .82)); glow('duskLow', 2.6, (.86, .52, .4)); glow('bulb', 0, (1, .72, .44))
sky(color=(.004, .005, .008))
def pose(q):   # stand the lamp the way the page does
    base = Vector((-.355, .235, T)); sh = base + Vector((0, 0, .062)); H = Vector(q); d = H - sh; flat = Vector((d.x, d.y, 0)); r = flat.length; L = min(d.length, A1 + A2 - .004); u = flat.normalized()
    e = math.atan2(d.z, r); a = math.acos((A1 * A1 + L * L - A2 * A2) / (2 * A1 * L)); el = e + a; elbow = sh + u * (A1 * math.cos(el)) + Vector((0, 0, A1 * math.sin(el)))
    for o, p, to in ((lamp[1], sh, elbow), (lamp[2], elbow, H)): o.matrix_world = Matrix.Translation(p) @ (to - p).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    lamp[0].location = base; lamp[3].matrix_world = Matrix.Translation(H) @ (H - Vector((0, 0, .01))).to_track_quat('Z', 'Y').to_matrix().to_4x4(); return H
H = pose((-.15, .1, .26))
def warm(w):   # the lamp's own light, for the bounce it leaves in the room
    l = bpy.data.lights.new('spot', 'SPOT'); l.energy = w; l.color = (1, .66, .36); l.spot_size = math.radians(104); l.spot_blend = .5; l.shadow_soft_size = .03; o = bpy.data.objects.new('spot', l); bpy.context.collection.objects.link(o); a = (Vector((0, 0, .01)) - H).normalized(); o.location = H + a * .12; o.rotation_euler = a.to_track_quat('-Z', 'Y').to_euler(); return o
# Stand-ins that throw and catch light in the bake: the sheet and the block.
sheet = box((.297, .21, .0004), (-.06, .045, T + .0004), 'paper', 0, rot=(0, 0, 11), name='sheetx')
if look:
    b = box((.116, .092, .037), (0, 0, .0105), 'alu', .0006); warm(5); glow('bulb', 12, (1, .72, .44))
    bpy.ops.import_scene.gltf(filepath=OUT + '/bearing.glb')
    for i in range(12):
        q = bpy.data.objects['mini'].copy(); bpy.context.collection.objects.link(q); c = Matrix.Rotation(math.radians(-14), 3, 'Z') @ Vector(((i % 4 - 1.5) * .049, (i // 4 - 1) * .049, .0035)); q.location = Vector((.232, .058, T)) + c
    for n in ('outer', 'inner', 'cage', 'ball', 'mini'): bpy.data.objects[n].hide_render = True
    out = '/tmp/forge/shots/read/'
    shot(out + 'm-low.png', (.1, -.62, .2), (0, .05, .05), 50, (1120, 630), 24, exposure=.2); shot(out + 'm-high.png', (.1, -.42, .4), (.02, .03, 0), 50, (1120, 630), 24, exposure=.2)
else:
    quick = 'quick' in sys.argv; px, n = (256, 6) if quick else (1024, 160)
    b = box((.116, .092, .037), (0, 0, .0105), 'alu', .0006); b.hide_render = True
    for o in lamp: o.hide_render = True
    tmp = '/tmp/forge/read/'
    a = lightmap(room, tmp + 'a.webp', px, n, True).copy()
    b.hide_render = False; w = warm(6); glow('duskHigh', 0); glow('duskLow', 0); c = lightmap(room, tmp + 'b.webp', px, n, False)
    save_light(a + c, OUT + '/read-bench-light.webp', 4.)
    glow('duskHigh', 1.9, (.2, .36, .82)); glow('duskLow', 2.6, (.86, .52, .4)); glow('bulb', 14, (1, .72, .44)); b.hide_render = True
    for o in lamp: o.hide_render = False
    panorama(OUT + '/read-bench.hdr', (.02, -.02, .06), 256 if quick else 768, 12 if quick else 160)
    for o in lamp: o.location = (0, 0, 0); o.rotation_euler = (0, 0, 0)
    export(OUT + '/read-bench.glb', [room] + lamp)
