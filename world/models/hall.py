"""The great hall: a plain steel shed, 84 x 28 m, used by "Sell the part" and "A factory that makes factories".
X runs down the hall, +Y is the wall with the loading door, Z is up. The page's z is -Y.
Light is baked as three separate groups in one go, one to a colour channel: red is daylight,
green the lamps by the door, blue the lamps over the bays. The page switches them.
  hall.py look   quick pictures      hall.py   bake and write hall.glb, hall-light.webp, hall-floor.webp, hall.hdr"""
from kit import *
fresh(); rnd = np.random.default_rng(11)
X0, X1, W, EAVE, RIDGE, BAY = -20., 64., 14., 10.3, 12.5, 6.
DOOR = (-12.7, -8.1, 4.6)          # loading door: from x, to x, height
S = []; add = S.append

def beam(a, b, prof, m='steel', up=(0, 0, 1), name='beam'):
    """Any steel section run from a to b. prof is (across, up) points."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); s = d.cross(Vector(up)).normalized(); u = s.cross(d); bm = bmesh.new()
    rings = [[bm.verts.new(p + s * x + u * y) for x, y in prof] for p in (a, b)]; n = len(prof)
    for i in range(n): bm.faces.new((rings[0][i], rings[0][(i + 1) % n], rings[1][(i + 1) % n], rings[1][i]))
    for r in (rings[0], rings[1]):
        f = bm.faces.new(r)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = solid(bm, name, m); add(o); return o
def I(h, b, w, f): return [(-b/2, -h/2), (b/2, -h/2), (b/2, -h/2+f), (w/2, -h/2+f), (w/2, h/2-f), (b/2, h/2-f), (b/2, h/2), (-b/2, h/2), (-b/2, h/2-f), (-w/2, h/2-f), (-w/2, -h/2+f), (-b/2, -h/2+f)]
def C(h, b, t): return [(0, -h/2), (b, -h/2), (b, -h/2+t), (t, -h/2+t), (t, h/2-t), (b, h/2-t), (b, h/2), (0, h/2)]
def R(w, h): return [(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)]
def O(r, n=8): return [(r*math.cos(i/n*math.tau), r*math.sin(i/n*math.tau)) for i in range(n)]
def quad(pts, m, name='quad'):
    bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in pts]); o = solid(bm, name, m); add(o); return o
def B(size, at, m, r=.004, rot=(0, 0, 0), seg=1): o = box(size, at, m, r, seg, rot); add(o); return o
def words(text, at, size, m='white', rot=(0, 0, 0), align='CENTER', t=0.):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = text; cu.size = size; cu.align_x = align; cu.extrude = t; cu.resolution_u = 3
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); me.materials.clear(); me.materials.append(mat(m)); place(o, at, rot); return o
def roofZ(y): return RIDGE - abs(y) / W * (RIDGE - EAVE)

# Steel frame ---------------------------------------------------------------
NB = 14; frames = [X0 + BAY * i for i in range(NB + 1)]; col = I(.45, .2, .012, .018); raf = I(.4, .18, .011, .016)
for x in frames:
    for s in (-1, 1):
        beam((x, s*(W-.28), 0), (x, s*(W-.28), EAVE - .25), col, 'steelwork', (0, 1, 0))
        beam((x, s*(W-.25), roofZ(W-.25) - .42), (x, 0, RIDGE - .42), raf, 'steelwork')
        # The deep corner where a rafter meets a column.
        bm = bmesh.new(); p = [(W-.5, 9.0), (W-.5, roofZ(W-.5) - .6), (W-2.6, roofZ(W-2.6) - .6)]
        for dx in (-.006, .006): bm.faces.new([bm.verts.new((x + dx, s*y, z)) for y, z in p])
        add(solid(bm, 'haunch', 'steelwork')); beam((x, s*(W-.5), 8.98), (x, s*(W-2.62), roofZ(W-2.62) - .6), R(.18, .016), 'steelwork')
        B((.36, .62, .03), (x, s*(W-.28), .015), 'steelwork', .003)
        for dx in (-.13, .13):
            for dy in (-.25, .25): add(cyl(.014, .07, (x + dx, s*(W-.28) + dy, .03), 'steel', n=8)); add(lathe([(0, 0), (.026, 0), (.026, .022), (0, .022)], (x + dx, s*(W-.28) + dy, .03), 'steel', 6, smooth=20))
        # Bracket and stiffeners that carry the crane rail.
        beam((x, s*(W-.5), 7.28), (x, s*(W-1.1), 7.28), I(.4, .2, .012, .018), 'steelwork')
        B((.18, .43, .012), (x, s*(W-.28), 7.1), 'steelwork', 0); B((.18, .43, .012), (x, s*(W-.28), 7.46), 'steelwork', 0)
        # A yellow and black sleeve where trucks pass.
        for k in range(6): B((.22, .47, .149), (x, s*(W-.28), .11 + k*.15), 'yellow' if k % 2 == 0 else 'dark', .002)
    B((.2, .02, .5), (x, 0, RIDGE - .42), 'steelwork', 0)
for s in (-1, 1):
    beam((X0, s*(W-.95), 7.73), (X1, s*(W-.95), 7.73), I(.5, .24, .014, .022), 'steelwork'); beam((X0, s*(W-.95), 8.01), (X1, s*(W-.95), 8.01), R(.055, .06), 'bright')
    beam((X0, s*(W-.28), EAVE - .35), (X1, s*(W-.28), EAVE - .35), O(.07), 'steelwork')
    for z in (3.4, 5.0, 6.6, 8.6): beam((X0, s*(W-.1), z), (X1, s*(W-.1), z), C(.17, .06, .006), 'zinc', (0, 0, 1))
    for i in range(9):
        y = .6 + i * 1.62; beam((X0, s*y, roofZ(y) - .12), (X1, s*y, roofZ(y) - .12), C(.18, .06, .006), 'zinc', (0, -s*.16, 1))
    # Bracing in two bays: thin rods, tightened in the middle.
    for a in (1, 6, 12):
        x, y = frames[a], frames[a] + BAY
        for p, q in (((x, s*(W-.2), .4), (y, s*(W-.2), 6.9)), ((y, s*(W-.2), .4), (x, s*(W-.2), 6.9))):
            if a == 1 and s == 1: continue
            beam(p, q, O(.014, 6), 'steelwork'); c = (Vector(p) + Vector(q)) / 2; add(ring(.05, .075, .02, c - Vector((0, .01*s, 0)), 'steelwork', n=16, rot=(90, 0, 0)))
        for p, q in (((x, s*(W-.6), roofZ(W-.6) - .3), (y, s*1, roofZ(1) - .3)), ((y, s*(W-.6), roofZ(W-.6) - .3), (x, s*1, roofZ(1) - .3))): beam(p, q, O(.012, 6), 'steelwork')
# Walls ---------------------------------------------------------------------
for s in (-1, 1):
    for i in range(NB):
        x = frames[i]
        if s > 0 and i == 1: # The bay with the door in it.
            B((DOOR[0] - x - .12, .18, 2.42), ((x + .02 + DOOR[0]) / 2, W, 1.21), 'precast', .02); B((x + BAY - DOOR[1] - .12, .18, 2.42), ((DOOR[1] + x + BAY) / 2, W, 1.21), 'precast', .02); continue
        for j in range(2): B((2.97, .18, 2.42), (x + 1.5 + j*3, W*s, 1.21), 'precast', .02)
    y = s * (W + .02); x0, x1, h = DOOR
    if s > 0:
        quad([(X0, y, 2.4), (x0, y, 2.4), (x0, y, 10.4), (X0, y, 10.4)], 'sheet'); quad([(x1, y, 2.4), (X1, y, 2.4), (X1, y, 10.4), (x1, y, 10.4)], 'sheet'); quad([(x0, y, h), (x1, y, h), (x1, y, 10.4), (x0, y, 10.4)], 'sheet')
    else: quad([(X0, y, 10.4), (X1, y, 10.4), (X1, y, 2.4), (X0, y, 2.4)], 'sheet')   # faces the room
for x, s in ((X0, -1), (X1, 1)):
    q = (lambda p: quad(p if x < 0 else p[::-1], 'sheet')); q([(x, -W, 0), (x, W, 0), (x, W, 5.9), (x, -W, 5.9)]); q([(x, -W, 8.6), (x, W, 8.6), (x, W, 10.4), (x, 0, RIDGE + .1), (x, -W, 10.4)])
    quad([(x + .02*s, -W, 5.9), (x + .02*s, W, 5.9), (x + .02*s, W, 8.6), (x + .02*s, -W, 8.6)], 'skylight')
    for y in np.arange(-W, W + .1, 1.4): B((.06, .05, 2.7), (x - .03*s, y, 7.25), 'steelwork', 0)
    for z in (5.9, 7.25, 8.6): B((.09, 2*W, .07), (x - .04*s, 0, z), 'steelwork', 0)
    for y in (-9.4, -4.7, 4.7, 9.4): beam((x - .16*s, y, 0), (x - .16*s, y, roofZ(y) - .3), I(.25, .15, .01, .012), 'steelwork', (1, 0, 0))
    B((.12, 2*W, 1.1), (x - .03*s, 0, .55), 'precast', .02)
# A big shut door in the far end, with a row of panes, and a small one beside it.
for k in range(9): B((.05, 5.2, .56), (X1 - .1, 0, .3 + k*.57), 'paint' if k != 5 else 'skylight', .006)
for y in (-2.68, 2.68): B((.14, .14, 5.4), (X1 - .12, y, 2.7), 'yellow', .006)
B((.06, 1., 2.1), (X1 - .1, 6.1, 1.05), 'teal', .01); B((.02, .4, .5), (X1 - .15, 6.1, 1.55), 'dark', .004); B((.05, .5, .2), (X1 - .14, 6.1, 2.4), 'exit', .01)
# Roof: sheets with clear strips let in, two in every bay.
for s in (-1, 1):
    for i in range(NB):
        x = frames[i]; c = x + BAY/2; Q = lambda x0, x1, y0, y1, m: quad([(x0, s*y0, roofZ(y0)), (x1, s*y0, roofZ(y0)), (x1, s*y1, roofZ(y1)), (x0, s*y1, roofZ(y1))], m)
        Q(x, c - .65, 0, W, 'sheet'); Q(c + .65, x + BAY, 0, W, 'sheet'); Q(c - .65, c + .65, 0, 1.6, 'sheet'); Q(c - .65, c + .65, 11.6, W, 'sheet'); Q(c - .65, c + .65, 1.6, 11.6, 'skylight')
# Loading door: rolled up under the roof on its tracks, a steel ramp, rubber, bollards.
x0, x1, h = DOOR; mx = (x0 + x1) / 2
for x, s in ((x0, -1), (x1, 1)):
    B((.16, .2, h + .2), (x + s*.06, W - .02, h/2 + .1), 'steelwork', .004); B((.05, .07, h), (x + s*.02, W - .16, h/2), 'zinc', .003); B((.05, 4.9, .07), (x + s*.02, W - 2.7, h + .42), 'zinc', .003)
    add(tube([(x + s*.02, W - .16, h - .1), (x + s*.02, W - .18, h + .2), (x + s*.02, W - .3, h + .4), (x + s*.02, W - .6, h + .42)], .035, 'zinc', 8))
    for k in range(5): B((.012, .012, 1.05), (x + s*.02, W - .8 - k*1., h + .9), 'zinc', 0)
    add(lathe([(0, 0), (.1, 0), (.1, 1.0), (.075, 1.06), (.03, 1.09), (0, 1.09)], (x - s*-.55, W - .75, 0), 'yellow', 24, smooth=40)); add(cyl(.102, .1, (x - s*-.55, W - .75, .62), 'dark', n=24)); add(cyl(.17, .02, (x - s*-.55, W - .75, 0), 'steel', n=24))
B((x1 - x0 + .5, .22, .3), (mx, W, h + .15), 'steelwork', .004); add(cyl(.045, x1 - x0, (x0, W - .3, h + .42), 'zinc', n=16, rot=(0, 90, 0)))
for k in range(8): B((x1 - x0 - .04, .55, .045), (mx, W - .8 - k*.57, h + .42), 'paint', .008)
B((2.1, 2.6, .025), (mx, W - 1.2, .008), 'steel', .004)
for s in (-1, 1): B((.05, 2.6, .012), (mx + s*1.09, W - 1.2, .006), 'yellow', 0)
for k in range(9): add(tube([(x0 + .3 + k*.5, W + .1, h - .02), (x0 + .3 + k*.5, W + .1, h - .3)], .004, 'dark', 6))
words('1', (x1 + .95, W - .13, 2.55), 1.15, 'dark', (90, 0, 0)); add(S and bpy.context.scene.objects[-1])
# Services ------------------------------------------------------------------
for s in (-1, 1):
    y = s*(W-.8)
    for dy in (-.2, .2): beam((X0, y + dy, 5.62), (X1, y + dy, 5.62), R(.012, .09), 'zinc')
    n = int((X1 - X0) / .75); bm = bmesh.new()
    for i in range(n):
        x = X0 + .4 + i*.75; v = [bm.verts.new((x + a, y + b, 5.585)) for a, b in ((-.02, -.2), (.02, -.2), (.02, .2), (-.02, .2))]; bm.faces.new(v)
    add(solid(bm, 'rungs', 'zinc'))
    for k, (r, m) in enumerate(((.022, 'rubber'), (.022, 'rubber'), (.016, 'rubber'), (.03, 'rubber'), (.014, 'cableblue'), (.018, 'rubber'))):
        pts = [(X0 + i*4.5, y - .14 + k*.055 + rnd.uniform(-.018, .018), 5.6 + r) for i in range(20)]; add(tube(pts, r, m, 6, smooth=2))
    for x in frames:
        B((.05, .5, .05), (x, s*(W-.7), 5.54), 'zinc', 0)
    beam((X0, s*(W-.65), 5.2), (X1, s*(W-.65), 5.2), O(.045, 10), 'pipeblue')
    for i in range(1, NB + 1, 2):
        x = frames[i] + .3; y = s*(W-.6)
        beam((x, y, 5.2), (x, y, 1.35), O(.017, 8), 'pipeblue'); B((.09, .09, .14), (x, y, 1.3), 'pipeblue', .01); add(cyl(.012, .1, (x, y - s*.05, 1.36), 'yellow', n=8, rot=(s*90, 0, 0)))
        x += .32; beam((x, s*(W-.8), 5.6), (x, s*(W-.58), 1.75), O(.013, 6), 'zinc'); B((.26, .16, .36), (x, s*(W-.58), 1.55), 'charcoal', .012, seg=2); B((.09, .03, .09), (x, s*(W-.67), 1.55), 'yellow', .004); B((.03, .04, .07), (x, s*(W-.69), 1.55), 'red', .004)
    beam((X0, s*6.2, roofZ(6.2) - .72), (X1, s*6.2, roofZ(6.2) - .72), O(.055, 10), 'pipered')
    for i in range(28):
        x = X0 + 1.5 + i*3; beam((x, s*6.2, roofZ(6.2) - .72), (x, s*2.4, roofZ(2.4) - .72), O(.022, 6), 'pipered'); beam((x, s*2.4, roofZ(2.4) - .72), (x, s*2.4, roofZ(2.4) - .9), O(.012, 6), 'brass'); beam((x, s*6.2, roofZ(6.2) - .72), (x, s*12, roofZ(12) - .72), O(.022, 6), 'pipered')
    # Fire points.
    for i in (2, 4, 8, 12):
        x = frames[i] - .42; add(lathe([(0, 0), (.07, 0), (.078, .015), (.078, .42), (.06, .5), (.025, .53), (.025, .57), (0, .57)], (x, s*(W-.25), .75), 'red', 24, smooth=40)); B((.12, .04, .05), (x, s*(W-.28), 1.34), 'dark', .006); B((.3, .012, .3), (x, s*(W-.14), 1.9), 'red', .002); add(tube([(x + .05, s*(W-.3), 1.33), (x + .13, s*(W-.32), 1.2), (x + .1, s*(W-.32), .9)], .012, 'rubber', 6))
# Lamps: long lines of them, on wires, under a white reflector.
for y in (-10.2, -4.6, 4.6, 10.2):
    beam((X0, y, 9.72), (X1, y, 9.72), R(.05, .04), 'zinc')
    for i in range(28):
        x = X0 + 1.5 + i*3; m = 'lampA' if x < 4.4 else 'lampB'
        quad([(x - .72, y - .05, 9.622), (x + .72, y - .05, 9.622), (x + .72, y + .05, 9.622), (x - .72, y + .05, 9.622)][::-1], m); B((1.5, .16, .07), (x, y, 9.665), 'white', .006)
        for dx in (-.6, .6): beam((x + dx, y, 9.72), (x + dx, y, roofZ(y) - .15), O(.003, 4), 'zinc')
# Stock racks against the wall behind the bays, with bars and blocks on them.
def rack(x, y, face, seed):
    r = np.random.default_rng(seed)
    for dx in (-1.35, 1.35):
        for dy in (-.4, .4): B((.08, .06, 3.3), (x + dx, y + dy, 1.65), 'blue', .004); B((.14, .12, .01), (x + dx, y + dy, .005), 'blue', 0)
        for z in (.5, 1.2, 1.9, 2.6): beam((x + dx, y - .4, z), (x + dx, y + .4, z + (.5 if z != 1.2 else .3)), R(.03, .02), 'blue')
    for z in (.42, 1.45, 2.45):
        for dy in (-.4, .4): B((2.62, .045, .11), (x, y + dy, z), 'orange', .004)
        B((2.6, .84, .02), (x, y, z + .065), 'zinc', 0)
        cx = x - 1.2
        while cx < x + .95:
            k = r.integers(0, 4)
            if k == 0: # A neat stack of sawn blocks.
                w = .6; nx, ny, nz = 5, 4, int(r.integers(2, 6))
                for a in range(nx):
                    for b in range(ny):
                        h = nz - int(r.integers(0, 2)) if a > 2 else nz
                        if h > 0: B((.112, .156, .038*h), (cx + .06 + a*.118, y - .28 + b*.17, z + .08 + .019*h), 'alu', .002)
            elif k == 1:
                w = .62
                for a in range(int(r.integers(2, 6))): B((.6, .5, .05), (cx + .3 + r.uniform(-.01, .01), y + r.uniform(-.02, .02), z + .1 + a*.052), 'alu', .002)
            elif k == 2: w = .55; B((.5, .6, .36), (cx + .27, y, z + .255), 'card', .008, (0, 0, r.uniform(-4, 4)), 2)
            else: w = .45; B((.4, .6, .28), (cx + .2, y, z + .215), 'bluebin', .02, seg=2); B((.34, .54, .01), (cx + .2, y, z + .33), 'steel', 0)
            cx += w + r.uniform(.05, .16)
for i, x in enumerate((9.5, 12.4, 23.4, 26.3, 38.2, 41.1, 53.4)): rack(x, 12.5, -1, i)
for i, x in enumerate((9.5, 12.4, 23.4, 26.3, 38.2, 53.4)): rack(x, -12.5, 1, 20 + i)
hall = join(S, 'hall'); print('hall', tris([hall]))

# The place where first parts are watched, and the shelf for the first 50 orders. -----------
S = []; add = S.append
def prop(name, at, rot=0, scale=1, m=None):
    """A scanned prop from Poly Haven, shape only."""
    before = set(bpy.context.scene.objects); bpy.ops.import_scene.gltf(filepath=f'/tmp/claude-0/s/183803141104/scratchpad/hall/ph/{name}/a.gltf'); new = [o for o in bpy.context.scene.objects if o not in before]
    ms = [o for o in new if o.type == 'MESH']; out = []
    for o in ms:
        w = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(w); o.matrix_world = Matrix.LocRotScale(Vector(at), Euler((0, 0, math.radians(rot))), Vector((scale,)*3))
        names = [s.material.name for s in o.material_slots]; o.data.materials.clear()
        for n in names: o.data.materials.append(mat((m or {}).get(n, (m or {}).get('*', 'dark'))))
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        out.append(o); add(o)
    for o in new:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    return out
def bench(x, y):
    B((1.7, .75, .05), (x, y, .9), 'wood', .006, seg=2)
    for dx in (-.78, .78):
        for dy in (-.3, .3): B((.06, .06, .87), (x + dx, y + dy, .44), 'charcoal', .004)
        B((.05, .6, .05), (x + dx, y, .2), 'charcoal', .003)
    B((1.5, .5, .03), (x, y, .22), 'steel', .003); B((1.7, .03, .8), (x, y + .36, 1.35), 'charcoal', .004)
    for i in range(9): B((.02 + .012*(i % 3), .02, .16 + .05*((i*7) % 4)), (x - .66 + i*.1, y + .335, 1.5 - .02*(i % 2)), ('steel', 'red', 'bright', 'yellow')[i % 4], .003)
    B((.36, .3, .09), (x - .5, y - .02, .97), 'granite', .004); add(cyl(.012, .34, (x - .62, y + .04, 1.0), 'bright', n=12)); B((.12, .05, .06), (x - .57, y + .02, 1.22), 'charcoal', .006); add(cyl(.004, .1, (x - .52, y + .02, 1.1), 'bright', n=8))
    B((.24, .32, .012), (x + .1, y - .06, .932), 'wood', .003, (0, 0, 12)); B((.21, .29, .004), (x + .1, y - .06, .941), 'white', 0, (0, 0, 13)); B((.08, .02, .012), (x + .13, y + .08, .945), 'steel', .003, (0, 0, 12))
    add(lathe([(0, 0), (.038, 0), (.041, .004), (.041, .095), (.037, .095), (.036, .01), (0, .01)], (x + .62, y + .1, .925), 'white', 24)); add(tube([(x + .66, y + .1, 1.0), (x + .69, y + .1, .99), (x + .69, y + .1, .955), (x + .66, y + .1, .945)], .006, 'white', 6))
bench(-4.5, 8.7)
prop('metal_stool_01', (-4.6, 7.8, 0), 20, m={'*': 'steel'}); prop('tool_cart', (-6.2, 11.6, 0), 95, m={'*': 'red'}); prop('hand_truck', (-13.6, 12.6, 0), 195, m={'*': 'blue'})
prop('industrial_storage_cart', (-15.6, 11.8, 0), 80, m={'*': 'steelwork'}); prop('ladder_sectioned_01', (4.6, 13.3, 0), 0, 1.35, m={'*': 'alu'})
# A post with a clock and a hi-vis coat on a hook.
B((.09, .09, 3.), (-3.3, 8.95, 1.5), 'charcoal', .008); B((.3, .3, .02), (-3.3, 8.95, .01), 'charcoal', .004)
add(lathe([(0, 0), (.21, 0), (.225, .01), (.225, .06), (.21, .07), (.2, .055), (0, .055)], (-3.3, 8.9, 2.7), 'dark', 48, (90, 0, 0), smooth=40)); add(cyl(.198, .002, (-3.3, 8.845, 2.7), 'white', n=48, rot=(90, 0, 0)))
for k in range(12):
    a = k/12*math.tau; B((.012, .003, .04 if k % 3 == 0 else .022), (-3.3 + .17*math.sin(a), 8.842, 2.7 + .17*math.cos(a)), 'dark', 0, (0, math.degrees(a), 0))
bm = bmesh.new(); n, k = 22, 16; g = [] # The coat: a folded sheet that hangs.
for j in range(k):
    t = j/(k - 1); row = []
    for i in range(n):
        u = i/(n - 1)*math.tau; w = .05 + .2*min(1, t*3.2)**.7 + .03*t; d = .03 + .07*t; f = .016*t*math.sin(u*5 + 1.3) + .01*t*math.sin(u*9)
        row.append(bm.verts.new((-3.3 + (w + f)*math.cos(u), 8.75 + (d + f)*math.sin(u), 1.95 - .82*t)))
    g.append(row)
for a, b in zip(g, g[1:]):
    for i in range(n): bm.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i]))
o = solid(bm, 'coat', 'hivis'); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; add(o)
bm = bmesh.new() # Its two reflecting bands.
for z in (1.62, 1.4):
    t = (1.95 - z)/.82; r = []
    for i in range(44):
        u = i/44*math.tau; w = .055 + .2*min(1, t*3.2)**.7 + .03*t; d = .035 + .07*t; f = .016*t*math.sin(u*5 + 1.3) + .01*t*math.sin(u*9)
        r.append([bm.verts.new((-3.3 + (w + f)*math.cos(u), 8.75 + (d + f)*math.sin(u), z + q)) for q in (-.025, .025)])
    for i in range(44): bm.faces.new((r[i][0], r[(i+1) % 44][0], r[(i+1) % 44][1], r[i][1]))
add(solid(bm, 'band', 'bright'))
# Fifty pigeonholes, five high and ten along. The 45th has a brass edge.
SHX, SHY = -16.6, 13.5
B((3.3, .42, .03), (SHX, SHY, .55), 'charcoal', .004)
for i in range(11): B((.018, .4, 1.6), (SHX - 1.6 + i*.32, SHY, 1.36), 'charcoal', .002)
for j in range(6): B((3.22, .4, .018), (SHX, SHY, .565 + j*.32), 'charcoal', .002)
B((3.22, .01, 1.6), (SHX, SHY + .2, 1.36), 'charcoal', 0)
for i in range(4): B((.06, .06, .54), (SHX + (-1.5 if i % 2 else 1.5), SHY + (-.15 if i < 2 else .15), .27), 'charcoal', .004)
for j in range(5):
    for i in range(10): B((.1, .004, .035), (SHX - 1.44 + i*.32, SHY - .202, .59 + j*.32), 'brass' if (j, i) == (0, 4) else 'white', .001)
# Yellow rails round the crane's waiting place.
station = join(S, 'station'); print('station', tris([station]))

floor = quad([(X0, -W, 0), (X1, -W, 0), (X1, W, 0), (X0, W, 0)], 'concrete', 'floor')
uv = floor.data.uv_layers.new(name='light')
for l in floor.data.loops: v = floor.data.vertices[l.vertex_index].co; uv.data[l.index].uv = ((v.x - X0)/(X1 - X0), (v.y + W)/(2*W))
yard = quad([(X0 - 20, W + .1, -.15), (X1 - 20, W + .1, -.15), (X1 - 20, 60, -.15), (X0 - 20, 60, -.15)], 'yard', 'yard'); bpy.context.view_layer.update()

# Light ---------------------------------------------------------------------
GREY = ('steelwork', 'zinc', 'sheet', 'precast', 'paint', 'steel', 'yellow', 'dark', 'red', 'blue', 'orange', 'bluebin', 'pipeblue', 'pipered', 'cableblue', 'card', 'wood', 'white', 'charcoal', 'alu', 'bright', 'brass', 'teal', 'concrete', 'hivis', 'granite', 'rubber', 'yard')
ALB = dict(steelwork=.3, zinc=.42, sheet=.52, precast=.42, paint=.6, steel=.35, yellow=.4, dark=.05, red=.12, blue=.12, orange=.25, bluebin=.15, pipeblue=.2, pipered=.12, cableblue=.15, card=.35, wood=.3, white=.75, charcoal=.09, alu=.6, bright=.6, brass=.4, teal=.12, concrete=.33, hivis=.4, granite=.08, rubber=.02, yard=.3)
def lights(split):
    """split: one colour channel to each group of lamps, everything else grey."""
    for n in GREY:
        b = mat(n).node_tree.nodes['Principled BSDF'].inputs; a = ALB[n]; b['Base Color'].default_value = (a, a, a, 1) if split else b['Base Color'].default_value; b['Metallic'].default_value = 0; b['Roughness'].default_value = .7
    tone = lambda c, g: g if split else c
    glow('skylight', 2.6, tone((.86, .94, 1), (1, 0, 0))); glow('lampA', 60, tone((1, .93, .82), (0, 1, 0))); glow('lampB', 60, tone((1, .93, .82), (0, 0, 1))); glow('exit', 1.5, (.1, .9, .3) if not split else (0, .4, 0))
    sky(color=(1., 1.1, 1.25) if not split else (1.1, 0, 0), power=3.2)
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 26 if not split else 0; l.angle = .01; l.color = (1, .86, .68); o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o)
    o.rotation_euler = Vector(SUN).to_track_quat('-Z', 'Y').to_euler()
SUN = (.34, -1, -.42)              # the way sunlight travels
if __name__ == '__main__' and 'look' in sys.argv:
    out = '/tmp/claude-0/s/183803141104/scratchpad/hall/'
    lights(False)
    bpy.ops.import_scene.gltf(filepath=OUT + '/cell-far.glb') if False else None
    for x, y in ((12, 6.85), (26.6, 6.85), (12, -6.85), (26.6, -6.85)): # stand-ins
        for dx in (1, -2.1, -5.2): box((2., 2.9, 2.4), (x + dx, y + (2.2 if y > 0 else -2.2), 1.2), 'paint', .03)
        for k in range(11): box((.05, .05, 2.05), (x - 7.35 + k*1.39, y - 2.35 if y > 0 else y + 2.35, 1.02), 'yellow', 0)
    for x in (-2., 1.2): box((2., 2.4, 2.4), (x, 9.8, 1.2), 'paint', .03)
    for i in range(110): box((.46, .34, .22), (-12.4 + (i % 9)*.5, 9.6 - (i//9 % 5)*.4, .11 + (i//45)*.23), 'card', .005)
    for x in (-6.5, -1., 4.5): box((4.6, 2.5, 2.6), (x, -4.2, 1.4), 'fabric', .03)
    for i, (a, b, l) in enumerate((((-14, -9.4, 5.2), (1.0, 5.6, 1.6), 30), ((-18, 0, 7), (20, 0, 1), 26))): shot(out + f'look{i}.png', a, b, l, (640, 360), 10, exposure=-.6)
elif __name__ == '__main__':
    lights(True); final = 'final' in sys.argv; pano = 'pano' in sys.argv; geo = 'geo' in sys.argv or pano; n = 160 if final else 32; T0 = 6.
    s = cycles(n, 5)
    def bake_group(o, w, h, samples, planar=False):
        me = o.data; lm = me.uv_layers.get('light') or me.uv_layers.new(name='light'); me.uv_layers.active = lm; s = cycles(samples, 5)
        for q in bpy.context.selected_objects: q.select_set(False)
        o.select_set(True); bpy.context.view_layer.objects.active = o
        if not planar:
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0008, area_weight=0., correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
        if geo: return np.ones((h, w, 3), 'f4')*(.12, .16, .16)
        img = bpy.data.images.new('bake', w, h, float_buffer=True, alpha=False)
        for sl in o.material_slots: nt = sl.material.node_tree; k = nt.nodes.new('ShaderNodeTexImage'); k.image = img; nt.nodes.active = k
        b = s.render.bake; b.margin = 4; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False; bpy.ops.object.bake(type='DIFFUSE')
        px = np.empty(w*h*4, 'f4'); img.pixels.foreach_get(px); return px.reshape(h, w, 4)[::-1, :, :3].copy()
    raw = os.environ.get('RAW', '/tmp/claude-0/s/183803141104/scratchpad/hall/'); os.makedirs(raw, exist_ok=True)
    if geo: os.makedirs(raw + 'geo', exist_ok=True)
    for o, w, h, planar in ((floor, 1536, 512, True), (hall, 2048 if final else 1024, 2048 if final else 1024, False), (station, 512, 512, False)): np.save(raw + ('geo/' if geo else '') + 'raw-' + o.name + '.npy', bake_group(o, w, h, n, planar)); print('baked', o.name, flush=True)
    # The sun itself is live on the page. Only what it throws around the room is baked.
    glow('skylight', 0, (0, 0, 0)); glow('lampA', 0, (0, 0, 0)); glow('lampB', 0, (0, 0, 0)); bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0; bpy.data.lights['sun'].energy = 26; bpy.data.lights['sun'].color = (1, 0, 0)
    for o, w, h, planar in () if geo else ((floor, 768, 256, True), (hall, 1024, 1024, False), (station, 256, 256, False)):
        lm = o.data.uv_layers.get('light'); me = o.data; me.uv_layers.active = lm; s = cycles(n, 4)
        for q in bpy.context.selected_objects: q.select_set(False)
        o.select_set(True); bpy.context.view_layer.objects.active = o; img = bpy.data.images.new('sunbake', w, h, float_buffer=True, alpha=False)
        for sl in o.material_slots: nt = sl.material.node_tree; k = nt.nodes.new('ShaderNodeTexImage'); k.image = img; nt.nodes.active = k
        b = s.render.bake; b.use_pass_direct = False; b.use_pass_indirect = True; b.use_pass_color = False; bpy.ops.object.bake(type='DIFFUSE'); px = np.empty(w*h*4, 'f4'); img.pixels.foreach_get(px); np.save(raw + 'sun-' + o.name + '.npy', px.reshape(h, w, 4)[::-1, :, :3].copy()); print('sun', o.name, flush=True)
    if geo: raw += 'geo/'
    glow('skylight', 2.6, (1, 0, 0)); glow('lampA', 60, (0, 1, 0)); glow('lampB', 60, (0, 0, 1)); bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 3.2; bpy.data.lights['sun'].energy = 0
    # Hall, floor and station share one picture: the hall on top, the floor and the station below it.
    PW, PH = (2048, 2560) if final else (1024, 1280)
    for o, f in ((hall, lambda u, v: (u, v*.8 + .2)), (station, lambda u, v: (.75 + u*.25, v*.2))):
        for d in o.data.uv_layers['light'].data: d.uv = f(*d.uv)
    if pano: panorama(raw + 'hall-raw.hdr', (8, 0, 2.6), 512, 96); sys.exit()
    bpy.data.objects.remove(yard); export(raw + 'hall-raw.glb', [hall, station, floor])
