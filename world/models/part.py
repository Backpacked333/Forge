"""BM-110, a 6004 bearing and the cracked mount, from the CAD file the page reads.
python part.py mesh.json   (tessellated STEP: {"v": [[x, y, z]], "f": [[a, b, c]]} in mm)"""
from kit import *
d = json.load(open(sys.argv[1])); fresh()

def mount(name='mount'):
    bm = bmesh.new(); vs = [bm.verts.new((x / 1000, y / 1000, z / 1000)) for x, y, z in d['v']]
    for f in d['f']:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return solid(bm, name, 'machined')

def finish(o, angle=24):
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(angle)); return o
part = finish(mount())

# 6004: 20 x 42 x 12 mm, nine 6.35 mm balls. Modelled standing on z = 0.
def bearing():
    g, R = 3.45, 15.5
    def race(r, face, out):
        return [(math.sqrt(max(0, g * g - (z - 6) ** 2)) * out + R, z) for z in np.linspace(6 - 2.4, 6 + 2.4, 13)]
    k = .001
    outer = [(21 - .6, 0), (21, .6), (21, 11.4), (21 - .6, 12), (17.9, 12), (17.6, 11.7)] + [(r, z) for r, z in race(R, 0, 1)][::-1] + [(17.6, .3), (17.9, 0)]
    inner = [(10.6, 0), (13.1, 0), (13.4, .3)] + race(R, 0, -1) + [(13.4, 11.7), (13.1, 12), (10.6, 12), (10, 11.4), (10, .6)]
    a = lathe([(r * k, z * k) for r, z in outer], m='ground', n=128, name='outer', close=True, smooth=28)
    b = lathe([(r * k, z * k) for r, z in inner], m='ground', n=128, name='inner', close=True, smooth=28)
    for i in range(9):
        t = i / 9 * math.tau; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=22, radius=.003175)
        o = solid(bm, f'ball{i}', 'bright'); place(o, (R * k * math.cos(t), R * k * math.sin(t), 6 * k))
        for p in o.data.polygons: p.use_smooth = True
    # A pressed steel cage that dips between the balls.
    n, m = 180, 10; bm = bmesh.new(); rows = []
    for i in range(n):
        t = i / n * math.tau; c = .5 + .5 * math.cos(9 * t); lift = 2.95 * c ** .6 + .35; rows.append((t, lift))
    for s in (1, -1):
        grid = [[bm.verts.new(((R + w) * k * math.cos(t), (R + w) * k * math.sin(t), (6 + s * (l + e)) * k)) for w, e in ((-1.05, 0), (1.05, 0), (1.05, .32), (-1.05, .32))] for t, l in rows]
        for i in range(n):
            for j in range(4): bm.faces.new((grid[i][j], grid[(i + 1) % n][j], grid[(i + 1) % n][(j + 1) % 4], grid[i][(j + 1) % 4]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); finish(solid(bm, 'cage', 'brass'), 40)
bearing()

# The old mount: a fatigue crack from the seat out through a bolt hole. Two
# halves share one rough surface, so they fit back together exactly.
def rough_wall(side):
    rng = np.random.default_rng(7); n = 220; bm = bmesh.new()
    xs = np.linspace(-.002, .075, n); wob = np.zeros(n)
    for f, a in ((3, .0011), (8, .0006), (21, .00028), (55, .00012)): wob += a * np.sin(xs / .077 * math.tau * f + rng.uniform(0, 6))
    wob += rng.normal(0, .00005, n); g = []; h = 15
    t = math.radians(33); u = Vector((math.cos(t), math.sin(t), 0)); w = Vector((-math.sin(t), math.cos(t), 0))
    grain = rng.normal(0, .00016, (n, h))
    for i in range(n):
        g.append([bm.verts.new(u * float(xs[i]) + w * float(wob[i] + grain[i, j] + .0006 * math.sin(j / (h - 1) * 5 + xs[i] * 90)) + Vector((0, 0, -.004 + .036 * j / (h - 1)))) for j in range(h)])
    far = [[bm.verts.new(v.co + w * .12 * side) for v in (r[0], r[-1])] for r in (g[0], g[-1])]
    for i in range(n - 1):
        for j in range(h - 1): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    (a0, a1), (b0, b1) = far
    bm.faces.new([a0, a1, b1, b0]); bm.faces.new([g[i][0] for i in range(n)][::-1] + [a0, b0]) ; bm.faces.new([g[i][-1] for i in range(n)] + [b1, a1])
    bm.faces.new([g[0][j] for j in range(h)] + [a1, a0]); bm.faces.new([g[-1][j] for j in range(h)][::-1] + [b0, b1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return solid(bm, 'wall', 'fracture')
old = mount('cracked')
# The crack is a thin wedge taken out of the ring and the plate behind it.
wedge = rough_wall(1); wedge2 = rough_wall(1); place(wedge2, (-.00034 * math.sin(math.radians(33)), .00034 * math.cos(math.radians(33)), 0)); apply([wedge, wedge2])
gap = wedge; b = gap.modifiers.new('thin', 'BOOLEAN'); b.object = wedge2; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; apply([gap]); bpy.data.objects.remove(wedge2)
cut(old, gap); finish(old)
export(OUT + '/part.glb')
if len(sys.argv) > 2:
    for o in meshes(): o.hide_render = o.name != 'cracked'
    mat('machined').node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.75, .76, .77, 1); mat('machined').node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1; mat('machined').node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .3
    sky(sys.argv[2]); shot('/tmp/claude-0/s/183803141104/scratchpad/w3/old.png', (.1, -.16, .14), (.01, .0, .012), 60, (900, 560), 32)
    for o in meshes(): o.hide_render = o.name in ('cracked',)
    for o in meshes():
        if o.name not in ('mount', 'cracked'): o.location.z += .016
    shot('/tmp/claude-0/s/183803141104/scratchpad/w3/new.png', (.1, -.16, .14), (.0, .0, .012), 60, (900, 560), 32)
