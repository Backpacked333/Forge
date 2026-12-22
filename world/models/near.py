"""Everything small in "Make it near": the robot's hand, nine tiny places lit
from inside, and the things that travel between them.

python near.py look <name>   a quick picture of one place
python near.py               bakes the light, then writes near-raw.glb and near-light.webp
Both land in $WORK (or ../assets). near_pack.py then packs the model for the page:
python near_pack.py near-raw.glb <gltfpack> ../assets/near.glb

Each place is modelled at its real size, then shrunk so that all of them are
about two units across. An empty called p_<place>_<thing> marks where a moving
thing turns."""
from kit import *
WORK = os.environ.get('WORK', OUT); fresh(); rnd = np.random.default_rng(11); U = rnd.uniform
SURFACE.update(
    wheat=((.62, .42, .16), 0, .8), stubble=((.42, .3, .14), 0, .9), soil=((.16, .1, .06), 0, .95), clay=((.42, .24, .13), 0, .95), snow=((.8, .84, .9), 0, .75), sea=((.01, .02, .03), 0, .12),
    tile=((.62, .6, .54), 0, .35), tileDark=((.12, .14, .15), 0, .35), brickN=((.3, .13, .08), 0, .9), plaster=((.62, .56, .46), 0, .9), mint=((.36, .5, .44), 0, .75), leaf=((.05, .1, .03), 0, .8),
    harvest=((.02, .2, .17), 0, .4), jerry=((.85, .52, .02), 0, .45), linen=((.72, .74, .76), 0, .9), quilt=((.1, .24, .34), 0, .95), green81=((.1, .24, .17), 0, .45), hull=((.03, .07, .14), 0, .45), orange=((.8, .2, .02), 0, .5),
    glow=((1, .75, .45), 0, .5), glowCool=((.8, .9, 1), 0, .5), glass=((.1, .13, .14), 0, .08), paper=((.75, .72, .62), 0, .9), newpart=((.86, .87, .88), 1, .2), rust=((.25, .1, .04), .3, .85), black=((.015, .016, .018), 0, .55))
WARM = (1, .64, .34); COOL = (.75, .87, 1)
def B(s, at, m='paint', r=.004, seg=1, rot=(0, 0, 0)): return box(s, at, m, r, seg, rot)
def C(r, h, at, m='steel', n=20, rot=(0, 0, 0), c=.002): return cyl(r, h, at, m, c, n, rot)
def pipe(a, b, r, m='steel', n=12):
    a, b = Vector(a), Vector(b); d = b - a; o = lathe([(0, 0), (r, 0), (r, d.length), (0, d.length)], a, m, n, name='pipe'); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o
def lamp(at, watts, color=WARM, size=.08):
    l = bpy.data.lights.new('l', 'POINT'); l.energy = watts; l.color = color; l.shadow_soft_size = size; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = at; return o
def spot(at, to, watts, angle=70, color=WARM, size=.05, blend=.4):
    l = bpy.data.lights.new('s', 'SPOT'); l.energy = watts; l.color = color; l.shadow_soft_size = size; l.spot_size = math.radians(angle); l.spot_blend = blend; o = bpy.data.objects.new('s', l); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); return o
def beacon(at, h=.5, r=.05):
    """The lamp on a pole that every machine has. The page colours its top."""
    x, y, z = at; return [C(r * .4, h, at, 'steel', 12), C(r * 1.15, r * .8, (x, y, z + h), 'black', 20)], (x, y, z + h + r * 1.6)
def blades(n, area, h, m, w=.05, lean=.15, two=True, where=None):
    """Grass, wheat or stubble as crossed slips."""
    bm = bmesh.new()
    for _ in range(n):
        x, y = U(*area[0]), U(*area[1])
        if where and not where(x, y): continue
        a = U(0, math.pi); H = h * U(.75, 1.15); lx, ly = U(-lean, lean) * H, U(-lean, lean) * H
        for k in range(2 if two else 1):
            c, s = math.cos(a + k * 1.57) * w, math.sin(a + k * 1.57) * w
            v = [bm.verts.new(p) for p in ((x - c * .5, y - s * .5, 0), (x + c * .5, y + s * .5, 0), (x + c + lx, y + s + ly, H), (x - c + lx, y - s + ly, H * U(.85, 1.1)))]; bm.faces.new(v)
    return solid(bm, 'blades', m)
def patch(w, d, n, amp, m, z=0, seed=1, r0=.1):
    """Uneven ground: earth, sand, water or snow, with round corners."""
    c0 = r0 * min(w, d)
    r = np.random.default_rng(seed); ph = r.uniform(0, 6, (6, 2)); bm = bmesh.new(); g = []
    for j in range(n + 1):
        row = []
        for i in range(n + 1):
            x, y = (i / n - .5) * w, (j / n - .5) * d; v = sum(math.sin(x * f * 1.1 + ph[k][0] + math.sin(y * f * .7)) * math.cos(y * f * .9 + ph[k][1]) / f for k, f in enumerate((.5, 1.1, 2.3, 4.1, 7.7, 13)))
            cx, cy = max(-w / 2 + c0, min(w / 2 - c0, x)), max(-d / 2 + c0, min(d / 2 - c0, y)); L = math.hypot(x - cx, y - cy); q = min(1, c0 / L) if L else 1
            row.append(bm.verts.new((cx + (x - cx) * q, cy + (y - cy) * q, z + amp * v)))
        g.append(row)
    for j in range(n):
        for i in range(n): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    o = solid(bm, 'ground', m)
    for p in o.data.polygons: p.use_smooth = True
    return o
def slab(w, d, m='charcoal', h=.25, r=.12): return [prism(rounded(w, d, r * min(w, d), 6), h, (0, 0, -h - .001), m, .02 * w / 4, 2)]
def wheel(r, w, at, m='rubber', hub='paint', lug=0, turn=90, n=40):
    """Tyre and rim. Its axle runs along x, then turns by that many degrees."""
    o = [lathe([(r * .55, -w * .42), (r * .86, -w * .5), (r * .97, -w * .38), (r, -w * .15), (r, w * .15), (r * .97, w * .38), (r * .86, w * .5), (r * .55, w * .42)], (0, 0, 0), m, n, (0, 90, 0), close=True), lathe([(0, -w * .1), (r * .5, -w * .2), (r * .57, -w * .4), (r * .57, w * .4), (r * .5, w * .18), (r * .2, w * .1), (r * .18, w * .3), (0, w * .3)], (0, 0, 0), hub, 28, (0, 90, 0))]
    for i in range(lug):
        b = B((w * .52, r * .07, r * .1), (0, 0, 0), m, 0); k = 1 if i % 2 else -1; b.data.transform(Matrix.Rotation(i / lug * math.tau, 4, 'X') @ Matrix.Translation((k * w * .22, 0, r * .99)) @ Matrix.Rotation(k * .5, 4, 'Z')); o.append(b)
    M = Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
    for q in o: bpy.context.view_layer.update(); q.matrix_world = M @ q.matrix_world
    return o
S = {}
def stage(name, statics, movers, scale, lights=()):
    k = len(S); slot = Vector((k * 7., 0, 0)); M = Matrix.Translation(slot) @ Matrix.Scale(scale, 4)
    o = join(statics, 'set_' + name); o.data.transform(M); mv = []
    for n, (objs, pivot) in movers.items():
        q = join(objs, name + '_' + n); q.data.transform(M); e = bpy.data.objects.new('p_' + name + '_' + n, None); bpy.context.collection.objects.link(e); e.location = M @ Vector(pivot); mv.append(q)
    for l in lights: l.location = M @ l.location; l.data.energy *= scale ** 2; l.data.shadow_soft_size *= scale
    S[name] = (o, mv, slot, scale, list(lights)); print(name, tris([o] + mv), 'triangles')

only = sys.argv[2] if len(sys.argv) > 2 else ''
def on(n): return not only or n in only.split(',')

# 1 ---------------------------------------------------------------- A kitchen, and a washing machine that isn't thrown out
if on('washer'):
    s = slab(3.5, 2.9)
    for i in range(9):
        for j in range(7): s.append(B((.36, .36, .03), (-1.48 + i * .37, -1.14 + j * .37, .0), 'tile' if (i + j) % 2 else 'tileDark', .006))
    s += [B((3.4, .1, 2.3), (0, 1.36, 1.13), 'plaster', .012, 2), B((.1, 2.75, 2.3), (-1.7, .0, 1.13), 'plaster', .012, 2), B((3.3, .03, .1), (0, 1.3, .06), 'white', .006), B((.03, 2.6, .1), (-1.64, 0, .06), 'white', .006)]
    # Units either side of the gap the machine came out of.
    for x, w in ((-1.33, .6), (-.7, .62), (1.32, .66)):
        s += [B((w - .01, .56, .74), (x, 1.03, .47), 'mint', .008), B((w - .05, .02, .68), (x, .74, .47), 'mint', .012, 2), B((.14, .025, .014), (x, .715, .73), 'brass', .005), B((w, .5, .1), (x, 1.06, .05), 'black', .004)]
    s += [B((3.32, .64, .045), (0, 1.0, .875), 'wood', .01, 2)]
    s += [B((.6, .44, .02), (-.75, 1.02, .9), 'steel', .006), B((.5, .34, .012), (-.75, 1.0, .912), 'black', .004), tube([(-.75, 1.2, .9), (-.75, 1.2, 1.16), (-.75, 1.12, 1.24), (-.75, 1.0, 1.2), (-.75, .99, 1.12)], .013, 'bright', 10)]
    for i in range(9):
        for j in range(3): s.append(B((.355, .012, .13), (-1.48 + i * .37 + (j % 2) * .06, 1.305, .97 + j * .138), 'tile', .004))
    s += [B((.95, .06, .8), (.55, 1.32, 1.72), 'white', .012, 2), B((.4, .02, .68), (.33, 1.295, 1.72), 'glass', .002), B((.4, .02, .68), (.77, 1.295, 1.72), 'glass', .002), B((1.05, .14, .03), (.55, 1.27, 1.3), 'white', .008)]
    s += [B((.9, .24, .03), (-1.05, 1.2, 1.75), 'wood', .006)] + [lathe([(0, 0), (.05, 0), (.055, .02), (.055, .1), (.045, .1), (.045, .02), (0, .02)], (-1.38 + i * .15, 1.18, 1.766), ('white', 'teal', 'yellow', 'white', 'red')[i], 20) for i in range(5)]
    s += [lathe([(0, 0), (.08, 0), (.09, .03), (.075, .16), (.05, .19), (0, .2)], (1.2, 1.05, .9), 'red', 24), tube([(1.12, 1.05, 1.02), (1.08, 1.05, 1.13), (1.2, 1.05, 1.18), (1.3, 1.05, 1.1)], .009, 'black', 8), C(.055, .19, (-.2, 1.1, .9), 'wood', 20), pipe((-.21, 1.1, 1.05), (-.23, 1.12, 1.3), .008, 'steel', 8), pipe((-.19, 1.09, 1.05), (-.16, 1.12, 1.27), .008, 'wood', 8)]
    # Pulled out and turned, with its back off and its hoses still on.
    T = Matrix.Translation((.32, -.12, 0)) @ Matrix.Rotation(math.radians(20), 4, 'Z'); w = [B((.6, .58, .84), (0, 0, .45), 'white', .02, 3), B((.6, .6, .02), (0, 0, .875), 'white', .008, 2), B((.585, .012, .115), (0, -.291, .79), 'paint', .005), B((.15, .012, .07), (-.2, -.297, .79), 'linen', .004), B((.12, .006, .045), (.16, -.299, .79), 'screen', .003)]
    w += [ring(.19, .235, .035, (0, -.285, .44), 'bright', .01, 48, (90, 0, 0)), ring(.165, .19, .05, (0, -.27, .44), 'black', .004, 48, (90, 0, 0)), C(.028, .02, (.03, -.297, .79), 'bright', 24, (90, 0, 0)), B((.03, .02, .1), (.225, -.32, .44), 'steel', .006, 2), B((.5, .5, .06), (0, 0, .03), 'black', .004)]
    hole = lathe([(0, 0), (.19, 0), (.19, .5), (0, .5)], (0, -.32, .44), 'steel', 48, (-90, 0, 0)); w[0] = cut(w[0], hole)
    for q in w: q.matrix_world = T @ q.matrix_world
    s += w; drum = [lathe([(.18, 0), (.182, .3), (.17, .34), (0, .35)], (0, -.27, .44), 'steel', 40, (-90, 0, 0))]
    for i in range(3): a = i / 3 * math.tau; drum.append(B((.03, .28, .045), (.16 * math.cos(a), -.12, .44 + .16 * math.sin(a)), 'bright', .008, 2, (0, -math.degrees(a) + 90, 0)))
    for i in range(9):
        a = U(3.6, 5.8); r = U(.05, .13); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.06)
        for v in bm.verts: v.co *= 1 + .5 * math.sin(v.co.x * 60 + i) * math.cos(v.co.y * 50 + i * 2)
        q = solid(bm, 'cloth', ('quilt', 'red', 'linen', 'yellow', 'teal')[i % 5]); q.location = (r * math.cos(a), U(-.2, -.06), .44 + r * math.sin(a)); [setattr(p, 'use_smooth', True) for p in q.data.polygons]; drum.append(q)
    for q in drum: q.matrix_world = T @ q.matrix_world
    s += [tube([(.45, .16, .6), (.6, .45, .5), (.45, .75, .25), (.52, 1.05, .4)], .014, 'linen', 8), tube([(.35, .15, .2), (.3, .5, .03), (.55, .7, .03), (.5, 1.1, .2)], .016, 'black', 8)]
    s += [B((.55, .02, .7), (1.15, .62, .38), 'steel', .004, 1, (-14, 0, 6))]
    s += [B((.42, .2, .15), (-.62, -.52, .1), 'red', .012, 2, (0, 0, 20)), B((.4, .03, .02), (-.62, -.52, .24), 'black', .008, 2, (0, 0, 20)), pipe((-.3, -.7, .03), (-.12, -.82, .03), .012, 'bright', 8), pipe((-.36, -.86, .03), (-.18, -.92, .03), .012, 'yellow', 8)]
    s += [lathe([(0, 0), (.2, 0), (.25, .28), (.24, .28), (.19, .02), (0, .02)], (1.12, -.62, .02), 'linen', 28)]
    for i in range(12):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.11)
        for v in bm.verts: v.co *= 1 + .4 * math.sin(v.co.x * 40 + i * 3) * math.cos(v.co.y * 34 + i); v.co.z *= .6
        q = solid(bm, 'cloth', ('quilt', 'red', 'linen', 'yellow', 'mint')[i % 5]); q.location = (1.12 + U(-.12, .12), -.62 + U(-.12, .12), .22 + U(0, .12)); [setattr(p, 'use_smooth', True) for p in q.data.polygons]; s.append(q)
    s += [pipe((.2, .2, 2.75), (.2, .2, 2.12), .006, 'black', 8), lathe([(.03, .14), (.05, .13), (.2, .0), (.195, .0), (.045, .12), (.03, .125)], (.2, .2, 1.98), 'teal', 36, close=True), C(.05, .06, (.2, .2, 2.0), 'glow', 16)]
    b, top = beacon(tuple(T @ Vector((.2, .2, .89))), .16, .035); s += b
    stage('washer', s, dict(drum=(drum, T @ Vector((0, -.1, .44))), beacon=([C(.035, .07, (top[0], top[1], top[2] - .03), 'glow', 20, c=.012)], top)), .6, [spot((.2, .2, 1.97), (.2, .1, 0), 90, 130), lamp((.2, .2, 1.9), 12), lamp((1.2, -1.2, 2.2), 5, COOL, .5)])

# 2 ---------------------------------------------------------------- A combine, stopped, with rain on the way
if on('farm'):
    s = slab(19, 13, 'soil', 1.1, .1) + [patch(18.6, 12.6, 40, .05, 'soil', .02, 3)]
    def standing(x, y): return y > 1.9 + .2 * math.sin(x) or (x > 4.4 and y > -2.6) and not (y < 1.9 and x < 4.4)
    s += [blades(6200, ((-9.1, 9.1), (-6.1, 6.1)), .95, 'wheat', .08, .2, where=standing), blades(3400, ((-9.1, 9.1), (-6.1, 6.1)), .2, 'stubble', .06, .1, False, lambda x, y: not standing(x, y))]
    c = [B((3.4, 1.5, 1.5), (-.6, -.4, 2.0), 'harvest', .1, 3), B((2.5, 1.46, .7), (-.7, -.4, 3.05), 'harvest', .14, 3), B((1.1, 1.5, 1.1), (-2.7, -.4, 2.0), 'harvest', .2, 3), B((.9, 1.4, .8), (-3.3, -.4, 1.35), 'black', .1, 2, (0, 18, 0))]
    c += [B((1.35, 1.44, 1.5), (1.7, -.4, 2.75), 'glass', .1, 3), B((1.6, 1.62, .1), (1.75, -.4, 3.55), 'paint', .05, 2), B((.06, .06, 1.5), (2.32, -1.08, 2.75), 'black', .01), B((.06, .06, 1.5), (2.32, .28, 2.75), 'black', .01), B((1.1, 1.4, .3), (1.55, -.4, 1.95), 'harvest', .06, 2), B((.4, .5, .5), (1.4, -.4, 2.3), 'black', .06, 2), B((.1, .5, .5), (1.2, -.4, 2.75), 'black', .04, 2)]
    c += [B((3.42, .02, .16), (-.6, -1.16, 2.25), 'yellow', .004), B((.5, .1, .9), (1.6, -1.25, 1.4), 'black', .02)] + [B((.5, .12, .03), (1.6, -1.3, 1.0 + i * .27), 'steel', .004) for i in range(4)]
    c += wheel(.98, .62, (1.25, -1.35, .98), hub='paint', lug=26) + wheel(.98, .62, (1.25, .55, .98), hub='paint', lug=26) + wheel(.6, .4, (-2.55, -1.2, .6), hub='paint', lug=18, n=32) + wheel(.6, .4, (-2.55, .4, .6), hub='paint', lug=18, n=32)
    c += [pipe((-1.6, .3, 3.3), (-1.2, .3, 3.75), .14, 'harvest', 16), pipe((-1.2, .3, 3.75), (-4.2, .5, 3.95), .13, 'harvest', 16), pipe((-4.2, .5, 3.95), (-4.5, .5, 3.7), .15, 'black', 16)]
    # The header: a wide table with a screw, a knife and a reel.
    c += [B((1.1, 1.0, .5), (2.7, -.4, 1.05), 'black', .05, 2, (0, 26, 0)), B((.12, 5.4, .75), (3.25, -.4, .72), 'harvest', .03, 2), B((1.0, 5.4, .06), (3.75, -.4, .32), 'steel', .01), B((1.25, .1, .8), (3.85, -3.1, .65), 'harvest', .04, 2), B((1.25, .1, .8), (3.85, 2.3, .65), 'harvest', .04, 2), pipe((3.6, -3.05, .62), (3.6, 2.25, .62), .18, 'steel', 18)]
    c += [B((.12, .03, .03), (4.3, -3.0 + i * .13, .31), 'steel', 0) for i in range(41)] + [B((.05, .16, .09), (2.42, y, 3.5), 'glowCool', .01) for y in (-.95, -.65, -.15, .15)] + [B((.05, .22, .14), (2.35, y, 1.75), 'glowCool', .01) for y in (-.95, .15)]
    c += [B((.9, .06, .1), (3.6, y, 1.25), 'black', .01, 1, (0, -8, 0)) for y in (-3.1, 2.3)]
    reel = [pipe((4.05, -3.0, 1.2), (4.05, 2.2, 1.2), .05, 'black', 12)]
    for i in range(6):
        a = i / 6 * math.tau; x, z = 4.05 + .52 * math.cos(a), 1.2 + .52 * math.sin(a); reel.append(pipe((x, -3.0, z), (x, 2.2, z), .025, 'yellow', 6))
        reel += [pipe((4.05, y, 1.2), (x, y, z), .018, 'black', 6) for y in (-2.9, -.4, 2.1)] + [pipe((x, -2.9 + j * .3, z), (x - .02, -2.9 + j * .3, z - .2), .007, 'steel', 4) for j in range(17)]
    s += [pipe((-6.6, -3.6, 0), (-6.6, -3.6, 6.6), .09, 'wood', 12), pipe((-6.6, -3.6, 6.3), (-5.4, -3.2, 6.6), .035, 'steel', 8), lathe([(.04, .16), (.1, .14), (.34, 0), (.33, -.01), (.09, .12), (.04, .13)], (-5.35, -3.18, 6.4), 'steel', 28, close=True), C(.11, .14, (-5.35, -3.18, 6.38), 'glow', 16)]
    s += [B((2.2, 1.0, .5), (-6.4, -1.2, .75), 'red', .06, 2, (0, 0, 14)), pipe((-5.2, -.9, .6), (-4.5, -.7, .4), .04, 'steel', 8), B((.5, .3, .28), (3.2, -5.0, .18), 'red', .03, 2, (0, 0, 24)), B((.9, .9, .04), (2.2, -4.7, .05), 'quilt', .01, 1, (0, 0, 8))]
    for q in wheel(.42, .22, (-6.9, -1.95, .42), hub='white', turn=104) + wheel(.42, .22, (-5.9, -1.7, .42), hub='white', turn=104): s.append(q)
    s += [pipe((-9 + i * 3, 6.05, 0), (-9 + i * 3, 6.05, 1.2), .05, 'wood', 8) for i in range(7)] + [pipe((-9, 6.05, h), (9, 6.05, h), .012, 'steel', 4) for h in (.5, .85, 1.1)]
    b, top = beacon((-.6, -.4, 3.4), .35, .1); c += b
    for q in c + reel: q.location.z += .02
    fix = c
    stage('farm', s, dict(combine=(fix, (0, -.4, 0)), reel=(reel, (4.05, -.4, 1.22)), beacon=([C(.1, .2, (top[0], top[1], top[2] - .08), 'glow', 20, c=.03)], top)), .105, [spot((-5.35, -3.18, 6.35), (-1.6, -1.4, 0), 5200, 128, size=.1), lamp((-5.35, -3.18, 6.0), 260, size=.15), lamp((9, -9, 7), 500, COOL, 2)])

# 3 ---------------------------------------------------------------- The island ferry at its slip
if on('ship'):
    s = [prism(rounded(22, 13, 1.6, 6), 1.2, (0, 0, -1.25), 'black', .12, 2), patch(21.6, 12.6, 46, .05, 'sea', .0, 9)]
    s += [prism([(4.0, -3.4), (10.6, -3.4), (10.6, 6.1), (4.6, 6.1), (4.6, 2.6), (4.0, 2.6)], 1.3, (0, 0, -.1), 'concrete', .08, 2), prism([(2.0, -.35), (4.4, 1.2), (4.4, -.35)], 5.0, (0, 2.1, 0), 'concrete', .02, 1, (90, 0, 0))]
    s += [B((6.2, .2, .22), (7.4, -3.2, 1.32), 'yellow', .03, 2)] + [C(.16, .5, (5.0 + i * 1.7, -2.6, 1.2), 'black', 16) for i in range(4)] + [lathe([(0, .5), (.24, .5), (.24, .6), (0, .62)], (5.0 + i * 1.7, -2.6, 1.2), 'black', 16) for i in range(4)]
    for i in range(6): s.append(lathe([(.18, -.1), (.34, -.12), (.4, 0), (.34, .12), (.18, .1)], (5.0 + i * 1.0, -3.52, .55), 'rubber', 20, (90, 0, 0), close=True))
    # Ticket hut and a lamp.
    s += [B((2.4, 2.2, 2.3), (8.6, 4.2, 2.35), 'white', .04, 2), prism([(-1.4, 0), (1.4, 0), (0, .9)], 2.6, (8.6, 5.5, 3.5), 'red', .03, 1, (90, 0, 0)), B((.06, .8, .8), (7.38, 4.4, 2.6), 'glow', .01), B((.9, .06, 1.8), (8.6, 3.08, 2.1), 'teal', .02, 2), B((.1, .95, .95), (7.37, 4.4, 2.6), 'wood', .01)]
    s += [pipe((5.2, 3.4, 1.2), (5.2, 3.4, 6.2), .07, 'steel', 12), pipe((5.2, 3.4, 6.1), (4.2, 2.6, 6.35), .04, 'steel', 8), lathe([(.04, .16), (.1, .14), (.34, 0), (.33, -.01), (.09, .12), (.04, .13)], (4.15, 2.55, 6.15), 'steel', 28, close=True), C(.12, .14, (4.15, 2.55, 6.12), 'glow', 16)]
    s += [B((1.2, .9, .8), (9.6, -.6, 1.6), 'wood', .03, 1, (0, 0, 10)), B((.9, .9, .7), (9.4, -1.7, 1.55), 'card', .03, 1, (0, 0, -8))]
    X = -3.6
    hull = [(-6.0, -1.5), (-5.2, -2.3), (4.0, -2.4), (4.6, -1.9), (4.6, 1.9), (4.0, 2.4), (-5.2, 2.3), (-6.0, 1.5)]
    f = [prism([(x + X, y) for x, y in hull], 1.5, (0, 0, -.55), 'hull', .1, 2), prism([(x * 1.01 + X, y * 1.02) for x, y in hull], .18, (0, 0, .86), 'white', .04, 2), B((9.6, 3.9, .06), (X - .4, 0, 1.05), 'teal', .01)]
    for sd in (-1, 1):
        f += [B((9.2, .12, .8), (X - .6, sd * 2.2, 1.4), 'white', .03, 2)] + [pipe((X - 5 + i * 1.1, sd * 2.2, 1.7), (X - 5 + i * 1.1, sd * 2.2, 2.3), .03, 'white', 8) for i in range(9)] + [pipe((X - 5, sd * 2.2, h), (X + 3.8, sd * 2.2, h), .025, 'white', 8) for h in (2.0, 2.3)]
        f += [lathe([(.2, -.05), (.32, -.05), (.32, .05), (.2, .05)], (X - 1 + i * 2, sd * 2.29, 1.5), 'orange', 20, (90, 0, 0), close=True) for i in range(2)]
    f += [B((2.6, 1.5, 2.2), (X - 3.4, 1.2, 2.2), 'white', .06, 2), B((2.3, 1.9, 1.3), (X - 3.3, 1.0, 3.95), 'white', .06, 2), B((2.36, 1.96, .55), (X - 3.3, 1.0, 4.05), 'glow', .02), B((2.6, 2.2, .1), (X - 3.3, 1.0, 4.68), 'white', .03, 2)] + [B((.07, 2.0, .6), (X - 4.4 + i * .56, 1.0, 4.05), 'white', .01) for i in range(5)] + [B((2.4, .07, .6), (X - 3.3, .02 + i * .65, 4.05), 'white', .01) for i in range(4)]
    f += [B((.02, .5, .5), (X - 2.09, 1.2, 2.5), 'glow', .01), pipe((X - 3.6, 1.0, 4.7), (X - 3.6, 1.0, 7.0), .05, 'white', 10), pipe((X - 3.6, .4, 6.0), (X - 3.6, 1.6, 6.0), .025, 'white', 6), B((.1, .8, .1), (X - 3.6, 1.0, 6.4), 'white', .02), C(.35, 1.2, (X - 5.0, 1.2, 3.3), 'red', 20)]
    # The ramp that would not come down, and the car that waits for it.
    ramp = [B((2.9, 3.4, .12), (X + 6.05, 0, 1.0), 'steel', .02, 2)] + [B((2.7, .05, .06), (X + 6.05, -1.4 + i * .7, 1.08), 'black', .01) for i in range(5)] + [B((2.9, .1, .35), (X + 6.05, sd * 1.7, 1.15), 'yellow', .02, 2) for sd in (-1, 1)]
    f += [B((.25, .3, 1.7), (X + 4.5, sd * 1.95, 1.9), 'yellow', .04, 2) for sd in (-1, 1)] + [C(.14, .3, (X + 4.35, sd * 1.95, 2.8), 'black', 16, (0, 90, 0)) for sd in (-1, 1)]
    def car(x, y, z, m):
        o = [B((3.6, 1.55, .5), (x, y, z + .55), m, .14, 3), B((2.0, 1.4, .5), (x - .15, y, z + .98), 'glass', .16, 3), B((1.7, 1.42, .06), (x - .15, y, z + 1.25), m, .03, 2), B((.04, .3, .14), (x + 1.8, y - .5, z + .62), 'red', .02), B((.04, .3, .14), (x + 1.8, y + .5, z + .62), 'red', .02), B((.04, .3, .16), (x - 1.8, y - .5, z + .6), 'glowCool', .02), B((.04, .3, .16), (x - 1.8, y + .5, z + .6), 'glowCool', .02)]
        for dx in (-1.1, 1.1):
            for sd in (-1, 1): o += wheel(.32, .2, (x + dx, y + sd * .74, z + .32), hub='steel', n=24)
        return o
    b, top = beacon((X - 2.5, 1.7, 4.73), .4, .1); f += b
    stage('ship', s, dict(ferry=(f, (X, 0, .3)), ramp=(ramp, (X + 4.65, 0, 1.0)), car=(car(7.2, -.4, 1.2, 'blue'), (7.2, -.4, 1.2)), beacon=([C(.1, .2, (top[0], top[1], top[2] - .08), 'glow', 20, c=.03)], top)), .092, [spot((4.15, 2.55, 6.1), (2.2, -.8, 0), 5200, 130, size=.1), lamp((4.15, 2.5, 5.8), 200, size=.15), lamp((X - 2.6, .4, 3.0), 200), lamp((7.0, 4.4, 2.6), 160), lamp((8, -10, 7), 420, COOL, 2)])

# 4 ---------------------------------------------------------------- The village pump and the queue of cans
if on('camp'):
    s = [prism(rounded(7.4, 5.6, .9, 6), .5, (0, 0, -.55), 'clay', .06, 2), patch(7.3, 5.5, 40, .03, 'clay', .0, 5)]
    s += [lathe([(0, 0), (1.15, 0), (1.2, .03), (1.2, .2), (1.08, .2), (1.06, .13), (0, .1)], (.1, .3, -.02), 'concrete', 48), prism([(0, -.14), (2.2, -.16), (2.2, .16), (0, .14)], .1, (1.15, .3, 0), 'concrete', .015, 1)]
    # A deep-well hand pump: pedestal, tank, head, spout and long handle.
    s += [C(.085, .75, (.1, .3, .1), 'steel', 24), C(.17, .03, (.1, .3, .1), 'steel', 24), C(.17, .03, (.1, .3, .82), 'steel', 24), B((.26, .24, .34), (.1, .3, 1.02), 'blue', .02, 2), C(.17, .025, (.1, .3, 1.19), 'steel', 24), B((.3, .2, .24), (.1, .3, 1.33), 'blue', .02, 2), B((.36, .24, .03), (.1, .3, 1.46), 'steel', .006), tube([(.2, .3, .98), (.42, .3, .98), (.52, .3, .93), (.55, .3, .82)], .035, 'steel', 14)] + [bolt((.1 + .14 * math.cos(a), .3 + .14 * math.sin(a), .85), .014) for a in np.arange(.4, 6.3, 1.05)]
    handle = [pipe((.1, .3, 1.33), (-1.15, .3, 1.42), .022, 'steel', 12), pipe((-1.15, .3, 1.42), (-1.3, .3, 1.43), .03, 'black', 12), B((.24, .05, .09), (.02, .3, 1.33), 'steel', .01, 2), C(.03, .26, (.1, .43, 1.33), 'newpart', 18, (90, 0, 0))]
    def can(x, y, a, z=.03):
        o = [B((.24, .36, .42), (0, 0, .21), 'jerry', .04, 3), B((.2, .02, .2), (0, -.18, .2), 'jerry', .02, 2), B((.03, .22, .03), (0, .02, .5), 'jerry', .012, 2), B((.03, .03, .09), (0, .12, .46), 'jerry', .01), B((.03, .03, .09), (0, -.08, .46), 'jerry', .01), C(.035, .06, (0, -.14, .41), 'black', 16)]
        T = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(a), 4, 'Z')
        for q in o: q.matrix_world = T @ q.matrix_world
        return o
    s += can(.55, .3, 0, .11)
    for i, (x, y) in enumerate(((1.35, -.45), (1.72, -.72), (2.1, -.92), (2.5, -1.02), (2.92, -1.0), (1.45, -.95), (3.1, -.55))): s += can(x, y, U(-25, 25))
    s += [B((2.7, .28, 1.05), (-1.9, 2.05, .5), 'clay', .06, 3, (0, 0, 6)), B((1.6, .3, .7), (.3, 2.3, .34), 'clay', .07, 3, (0, 0, -4))]
    s += [B((1.5, 1.3, 1.9), (2.6, 1.8, .95), 'plaster', .06, 3), B((1.9, 1.7, .05), (2.6, 1.75, 2.0), 'steel', .01, 1, (6, 0, 0)), B((.6, .05, 1.5), (2.5, 1.13, .78), 'teal', .02, 2), B((.4, .04, .34), (3.05, 1.135, 1.3), 'glow', .01)] + [B((.05, 1.7, .03), (1.75 + i * .19, 1.75, 2.04), 'steel', .01, 1, (6, 0, 0)) for i in range(10)]
    s += [pipe((-1.0, 1.35, 0), (-1.0, 1.35, 2.6), .045, 'wood', 10), pipe((-1.0, 1.35, 2.5), (-.35, .95, 2.62), .02, 'steel', 8), lathe([(.02, .11), (.06, .1), (.2, 0), (.19, -.01), (.05, .08), (.02, .09)], (-.33, .93, 2.5), 'steel', 24, close=True), C(.065, .09, (-.33, .93, 2.47), 'glow', 16), tube([(-1.0, 1.35, 2.55), (.6, 1.7, 2.3), (1.9, 1.3, 2.05)], .008, 'black', 6)]
    s += [B((1.1, .28, .06), (-2.3, -.9, .42), 'wood', .012, 2, (0, 0, 20))] + [pipe((-2.3 + dx, -.9 + dx * .36, 0), (-2.3 + dx, -.9 + dx * .36, .4), .035, 'wood', 8) for dx in (-.42, .42)] + [B((.34, .2, .16), (-1.2, -.55, .1), 'red', .015, 2, (0, 0, -25)), pipe((-.75, -.75, .04), (-.45, -.95, .04), .018, 'bright', 8)]
    for i in range(16): bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=U(.03, .09)); q = solid(bm, 'stone', 'clay'); q.location = (U(-3.4, 3.4), U(-2.5, 2.4), .02); s.append(q)
    s.append(blades(260, ((-3.5, 3.5), (-2.6, 2.6)), .16, 'stubble', .03, .4, True, lambda x, y: abs(x - .1) > 1.5 or abs(y - .3) > 1.5))
    water = [lathe([(0, 0), (.02, 0), (.026, .2), (.03, .36), (0, .36)], (.55, .3, .45), 'glowCool', 12)]
    b, top = beacon((.1, .3, 1.47), .14, .035); s += b
    stage('camp', s, dict(handle=(handle, (.1, .3, 1.33)), water=(water, (.55, .3, .81)), beacon=([C(.035, .07, (top[0], top[1], top[2] - .03), 'glow', 20, c=.012)], top)), .285, [spot((-.33, .93, 2.46), (.4, .1, 0), 330, 135), lamp((-.33, .93, 2.3), 26), lamp((3.0, .9, 1.3), 8), lamp((3, -4, 3), 24, COOL, 1)])

# 5 ---------------------------------------------------------------- A clinic bed
if on('clinic'):
    s = slab(3.9, 3.1) + [B((3.8, 3.0, .04), (0, 0, .0), 'mint', .01, 1)] + [B((.006, 3.0, .043), (-1.2 + i * 1.2, 0, 0), 'black', 0) for i in range(3)]
    s += [B((3.8, .1, 2.45), (0, 1.5, 1.2), 'plaster', .012, 2), B((.1, 3.0, 2.45), (-1.9, 0, 1.2), 'plaster', .012, 2), B((3.7, .02, .9), (0, 1.44, .47), 'mint', .006), B((3.7, .03, .04), (0, 1.43, .94), 'white', .006), B((.02, 2.9, .9), (-1.84, 0, .47), 'mint', .006), B((.03, 2.9, .04), (-1.83, 0, .94), 'white', .006)]
    s += [B((1.1, .06, 1.0), (.95, 1.45, 1.7), 'white', .012, 2), B((.48, .02, .88), (.7, 1.42, 1.7), 'glass', .002), B((.48, .02, .88), (1.21, 1.42, 1.7), 'glass', .002), B((1.2, .16, .04), (.95, 1.38, 1.18), 'white', .01)]
    s += [B((1.9, .1, .09), (-.7, 1.4, 1.35), 'white', .015, 2), B((.1, .02, .06), (-1.3, 1.34, 1.35), 'red', .006), B((.1, .02, .06), (-1.1, 1.34, 1.35), 'teal', .006), B((.5, .12, .05), (-.7, 1.38, 1.62), 'glow', .01), B((.56, .14, .03), (-.7, 1.38, 1.66), 'white', .008)]
    # Curtain on a rail.
    n = 60; bm = bmesh.new(); rows = [[bm.verts.new((-1.62 + .05 * math.sin(i * .9) + .012 * z * math.sin(i * 2.1), 1.3 - i * .016, .35 + z * 1.75)) for i in range(n)] for z in (0, .5, 1)]
    for a, b_ in zip(rows, rows[1:]):
        for i in range(n - 1): bm.faces.new((a[i], a[i + 1], b_[i + 1], b_[i]))
    q = solid(bm, 'curtain', 'linen'); [setattr(p, 'use_smooth', True) for p in q.data.polygons]; s += [q, pipe((-1.62, 1.45, 2.12), (-1.62, -1.3, 2.12), .012, 'bright', 8)]
    # The bed: base on castors, two lifting arms, a frame in three hinged parts. Head towards +y.
    x0 = -.35
    s += [B((.62, 1.5, .08), (x0, .1, .22), 'steel', .02, 2)] + [B((.1, .1, .1), (x0 + sx * .36, .1 + sy * .78, .19), 'paint', .02, 2) for sx in (-1, 1) for sy in (-1, 1)] + [q for sx in (-1, 1) for sy in (-1, 1) for q in wheel(.075, .04, (x0 + sx * .36, .1 + sy * .78, .095), hub='steel', turn=0, n=20)]
    lift = [pipe((x0 + sx * .2, .1 + sy * .5, .24), (x0 + sx * .2, .1 + sy * .22, .5), .03, 'bright', 12) for sx in (-1, 1) for sy in (-1, 1)]; s += lift
    top_ = [B((.92, 2.05, .05), (x0, .1, .52), 'paint', .015, 2), B((.86, .72, .13), (x0, -.56, .63), 'linen', .045, 3), B((.86, .46, .13), (x0, .06, .63), 'linen', .045, 3), B((.9, .8, .06), (x0, -.6, .72), 'quilt', .03, 3), B((.9, .5, .06), (x0, .02, .72), 'quilt', .03, 3)]
    top_ += [B((.96, .05, .5), (x0, -.95, .7), 'paint', .03, 3), B((.7, .055, .3), (x0, -.95, .72), 'wood', .02, 2)]
    for sx in (-1, 1): top_ += [pipe((x0 + sx * .5, -.65, h), (x0 + sx * .5, .25, h), .014, 'bright', 8) for h in (.8, .92)] + [pipe((x0 + sx * .5, y, .55), (x0 + sx * .5, y, .92), .014, 'bright', 8) for y in (-.65, -.2, .25)]
    back = [B((.86, .8, .13), (x0, .69, .63), 'linen', .045, 3), B((.6, .38, .12), (x0, .86, .75), 'linen', .055, 3), B((.88, .82, .03), (x0, .7, .555), 'steel', .008)]
    head = [B((.96, .05, .62), (x0, 1.15, .78), 'paint', .03, 3), B((.7, .055, .34), (x0, 1.15, .84), 'wood', .02, 2)]; top_ += head
    s += [B((.45, .42, .7), (.45, 1.05, .38), 'white', .02, 2), B((.4, .01, .2), (.45, .835, .55), 'paint', .006), B((.4, .01, .28), (.45, .835, .26), 'paint', .006), B((.1, .02, .015), (.45, .82, .62), 'steel', .004), lathe([(0, 0), (.035, 0), (.04, .1), (.036, .1), (.032, .008), (0, .008)], (.36, 1.0, .73), 'glass', 20), lathe([(0, 0), (.05, 0), (.06, .02), (.02, .05), (.05, .17), (0, .17)], (.56, 1.1, .73), 'red', 20), B((.16, .12, .02), (.42, 1.14, .745), 'blue', .004, 1, (0, 0, 20))]
    s += [B((.03, .03, 1.8), (.98, .8, 1.0), 'bright', .006, 2)] + [pipe((.98, .8, .08), (.98 + .28 * math.cos(a), .8 + .28 * math.sin(a), .06), .013, 'steel', 8) for a in np.arange(.3, 6.4, 1.257)] + [pipe((.86, .8, 1.88), (1.1, .8, 1.88), .008, 'bright', 8), B((.11, .03, .2), (.87, .8, 1.74), 'linen', .02, 2), tube([(.87, .8, 1.62), (.85, .75, 1.3), (.5, .5, .95), (.15, .4, .8)], .005, 'glass', 6)]
    s += [B((.36, .05, .27), (-1.35, 1.36, 1.62), 'black', .015, 2), B((.32, .01, .22), (-1.35, 1.33, 1.62), 'screen', .004), B((.5, .5, .05), (1.35, -.4, .45), 'teal', .02, 3), B((.5, .05, .45), (1.35, -.17, .75), 'teal', .02, 3)] + [pipe((1.35 + sx * .2, -.4 + sy * .2, .02), (1.35 + sx * .2, -.4 + sy * .2, .45), .014, 'bright', 8) for sx in (-1, 1) for sy in (-1, 1)]
    s += [B((.36, .2, .16), (.75, -.95, .1), 'red', .015, 2, (0, 0, 15)), B((.34, .03, .02), (.75, -.95, .24), 'black', .008, 2, (0, 0, 15)), pipe((.42, -1.15, .035), (.62, -1.25, .035), .012, 'bright', 8)]
    b, top = beacon((x0 + .42, 1.15, 1.08), .12, .033); top_ += b
    stage('clinic', s, dict(top=(top_, (x0, .1, .52)), back=(back, (x0, .3, .58)), beacon=([C(.033, .066, (top[0], top[1], top[2] - .03), 'glow', 20, c=.012)], top)), .53, [spot((-.55, 1.1, 2.1), (x0, .2, 0), 60, 120), lamp((-.7, 1.2, 1.6), 9), lamp((.8, -.3, 2.3), 22, (1, .8, .6), .25), lamp((1.8, -2, 2.2), 6, COOL, .6)])

# 6 ---------------------------------------------------------------- An inventor's bench: four rough brackets and a good one
if on('bench'):
    s = slab(3.6, 2.7) + [B((.29, 2.6, .03), (-1.6 + i * .3, 0, 0), 'wood', .006) for i in range(12)]
    s += [B((3.5, .1, 2.2), (0, 1.3, 1.08), 'brickN', .012, 2), B((.1, 2.6, 2.2), (-1.75, 0, 1.08), 'plaster', .012, 2)]
    for j in range(17):
        for i in range(15 if j % 2 else 14):
            if U(0, 1) < .93: s.append(B((.215, .03, .108), (-1.64 + i * .234 - (.0 if j % 2 else -.117), 1.245 + U(0, .006), .1 + j * .125), 'brickN', .008))
    s += [B((2.4, .85, .07), (.1, .55, .86), 'wood', .012, 2), B((2.3, .05, .16), (.1, .16, .74), 'wood', .008)] + [B((.09, .09, .84), (.1 + sx * 1.1, .55 + sy * .34, .42), 'wood', .008) for sx in (-1, 1) for sy in (-1, 1)] + [B((2.1, .6, .04), (.1, .56, .22), 'wood', .008)] + [B((.4, .34, .26), (-.6 + i * .5, .56, .38), ('card', 'steel', 'card')[i], .015, 2) for i in range(3)]
    s += [B((1.5, .03, .75), (.25, 1.22, 1.55), 'wood', .008)] + [pipe((-.35 + i * .16, 1.18, 1.8), (-.35 + i * .16, 1.18, 1.8 - U(.18, .4)), .012, ('steel', 'red', 'yellow', 'bright')[i % 4], 8) for i in range(8)] + [B((.05, .02, .12), (-.35 + i * .16, 1.18, 1.78), ('wood', 'black')[i % 2], .006) for i in range(8)]
    # A bench vise.
    s += [B((.2, .24, .07), (-.75, .34, .93), 'blue', .02, 2), B((.24, .1, .13), (-.75, .4, 1.0), 'blue', .02, 2), B((.24, .08, .13), (-.75, .22, 1.0), 'blue', .02, 2), B((.24, .02, .04), (-.75, .345, 1.045), 'steel', .004), B((.24, .02, .04), (-.75, .265, 1.045), 'steel', .004), pipe((-.75, .2, .97), (-.75, .0, .97), .018, 'steel', 12), pipe((-.86, .02, .97), (-.64, .02, .97), .009, 'bright', 8)]
    # A flat drawing, a pencil, a cup, and an arm lamp.
    s += [B((.6, .42, .004), (.05, .42, .9), 'paper', 0, 1, (0, 0, 7)), B((.42, .3, .004), (.24, .5, .905), 'paper', 0, 1, (0, 0, -12)), pipe((.12, .3, .908), (.26, .36, .908), .005, 'yellow', 6), lathe([(0, 0), (.04, 0), (.043, .1), (.038, .1), (.036, .01), (0, .01)], (-.28, .72, .9), 'red', 24)] + [B((.12, .003, .003), (-.1, .34 + i * .05, .9035), 'blue', 0, 1, (0, 0, 7)) for i in range(4)]
    s += [C(.09, .025, (-1.0, .75, .9), 'black', 24), pipe((-1.0, .75, .92), (-.92, .72, 1.42), .012, 'bright', 8), pipe((-.92, .72, 1.42), (-.35, .52, 1.72), .012, 'bright', 8), lathe([(.02, .12), (.045, .11), (.11, 0), (.105, 0), (.04, .1), (.02, .105)], (-.3, .5, 1.62), 'teal', 28, (0, 14, 0), close=True), C(.035, .045, (-.31, .5, 1.63), 'glow', 16)]
    def bracket(x, y, a, good, k=0):
        m = 'newpart' if good else 'cast'; o = [B((.11, .086, .012), (0, 0, .006), m, .003, 2), ring(.021, .029, .016, (0, 0, .012), m, .001, 32), B((.012, .07, .026), (-.045, 0, .022), m, .003, 2), B((.012, .07, .026), (.045, 0, .022), m, .003, 2)]
        if not good: o += [B((.05, .012, .02), (.02 * (k % 2), .03, .02), m, .001, 1, (0, 0, 30 * k)), B((.03, .05, .02), (-.03, -.02 * k * .4, .024), m, .001, 1, (0, 12 * k, 14 * k))]
        T = Matrix.Translation((x, y, .9)) @ Matrix.Rotation(math.radians(a), 4, 'Z') @ Matrix.Scale(1.5, 4)
        for q in o: q.matrix_world = T @ q.matrix_world
        return o
    for i in range(4): s += bracket(.42 + i * .19, .3 + (i % 2) * .05, U(-20, 20), False, i)
    # What it is all for: a small three-blade water-pumping wind rotor on a stand.
    px, py = .95, .74
    s += [B((.3, .26, .03), (px, py, .91), 'steel', .006), pipe((px, py, .92), (px, py, 1.5), .02, 'steel', 14), B((.12, .2, .1), (px, py, 1.54), 'teal', .02, 3), B((.012, .22, .16), (px, py + .24, 1.55), 'orange', .01, 2)]
    rotor = [C(.045, .06, (px, py - .1, 1.54), 'newpart', 28, (90, 0, 0)), lathe([(0, .05), (.02, .045), (.034, .02), (.036, 0), (0, 0)], (px, py - .155, 1.54), 'orange', 24, (90, 0, 0))]
    for i in range(3):
        a = i / 3 * math.tau; q = prism([(.02, -.02), (.1, -.045), (.42, -.018), (.43, 0), (.1, .03), (.02, .02)], .008, (0, 0, 0), 'white', .003, 1); q.matrix_world = Matrix.Translation((px, py - .13, 1.54)) @ Matrix.Rotation(-a, 4, 'Y') @ Matrix.Rotation(math.radians(90), 4, 'X') @ Matrix.Rotation(math.radians(12), 4, 'X'); rotor.append(q)
    good = bracket(-.02, .36, 6, True)
    s += [C(.17, .035, (.35, -.45, .56), 'wood', 28)] + [pipe((.35 + .1 * math.cos(a), -.45 + .1 * math.sin(a), .56), (.35 + .19 * math.cos(a), -.45 + .19 * math.sin(a), .02), .014, 'steel', 8) for a in np.arange(.5, 6, 1.57)] + [ring(.15, .165, .015, (.35, -.45, .24), 'steel', .003, 28)]
    s += [B((.5, .4, .36), (-1.2, -.35, .2), 'card', .015, 2, (0, 0, 12)), B((.4, .3, .28), (-1.15, -.3, .52), 'card', .012, 2, (0, 0, -6)), tube([(1.2, .9, .9), (1.4, 1.0, .5), (1.35, 1.1, .1), (.9, 1.2, .05)], .008, 'black', 8)]
    b, top = beacon((px, py, 1.59), .1, .028); s += b
    stage('bench', s, dict(rotor=(rotor, (px, py - .13, 1.54)), good=(good, (-.02, .36, .9)), beacon=([C(.028, .056, (top[0], top[1], top[2] - .025), 'glow', 20, c=.01)], top)), .58, [spot((-.3, .5, 1.6), (.1, .3, .85), 42, 120), lamp((-.3, .48, 1.55), 4), lamp((.9, -.4, 2.3), 14, (1, .75, .5), .3), lamp((1.6, -2, 2), 5, COOL, .6)])

# 7 ---------------------------------------------------------------- A pump from 1981 with one new piece
if on('plant'):
    s = slab(5.2, 3.8, 'concrete', .35) + [B((5.1, 3.7, .06), (0, 0, .0), 'concrete', .015, 1), B((5.1, .2, 2.7), (0, 1.8, 1.33), 'brickN', .015, 2), B((.2, 3.6, 2.7), (-2.5, 0, 1.33), 'plaster', .015, 2), B((5.0, .03, 1.0), (0, 1.69, .53), 'green81', .008), B((.03, 3.5, 1.0), (-2.39, 0, .53), 'green81', .008)]
    for j in range(12):
        for i in range(20): s.append(B((.228, .03, .108), (-2.3 + i * .245 + (j % 2) * .1, 1.695 + U(0, .008), 1.12 + j * .126), 'brickN', .008))
    s += [B((2.9, .9, .25), (.1, -.05, .14), 'concrete', .03, 2), B((2.7, .7, .08), (.1, -.05, .3), 'steel', .01, 2)]
    # Volute, casing, suction and discharge.
    cx, cy, cz = .95, -.05, .85
    s += [lathe([(0, -.16), (.3, -.16), (.42, -.1), (.46, 0), (.42, .1), (.3, .16), (0, .16)], (cx, cy, cz), 'green81', 48, (0, 90, 0)), lathe([(.13, 0), (.2, 0), (.2, .06), (.13, .06)], (cx + .42, cy, cz), 'green81', 32, (0, 90, 0), close=True), pipe((cx + .15, cy, cz), (cx + .46, cy, cz), .14, 'green81', 24), B((.34, .5, .4), (cx, cy, .5), 'green81', .04, 2)]
    s += [pipe((cx + .02, cy + .3, cz + .1), (cx + .02, cy + .3, 2.0), .11, 'green81', 24), pipe((cx + .02, cy + .3, 2.0), (cx + .02, 1.75, 2.0), .11, 'green81', 24), pipe((cx + .46, cy, cz), (2.6, cy, cz), .13, 'steel', 24)] + [lathe([(.1, 0), (.19, 0), (.19, .05), (.1, .05)], at, 'steel', 28, rot, close=True) for at, rot in (((cx + .02, cy + .3, 1.3), (0, 0, 0)), ((cx + .02, cy + .3, 1.36), (0, 0, 0)), ((cx + .02, .9, 2.0), (90, 0, 0)), ((cx + .5, cy, cz), (0, 90, 0)), ((cx + 1.0, cy, cz), (0, 90, 0)))]
    s += [bolt((cx + .02 + .155 * math.cos(a), cy + .3 + .155 * math.sin(a), 1.41), .013) for a in np.arange(0, 6.2, .785)]
    # The one new thing in the room.
    new = [lathe([(.05, 0), (.27, 0), (.28, .01), (.28, .05), (.2, .06), (.13, .1), (.09, .16), (.05, .16)], (cx - .15, cy, cz), 'newpart', 64, (0, -90, 0), close=True)] + [bolt((cx - .2, cy + .24 * math.cos(a), cz + .24 * math.sin(a)), .013, (0, -90, 0), 'brass') for a in np.arange(.2, 6.4, .785)]; s += new
    s += [pipe((cx - .3, cy, cz), (.05, cy, cz), .04, 'bright', 16), B((.24, .26, .3), (.3, cy, .76), 'green81', .06, 3), B((.2, .2, .4), (.3, cy, .5), 'green81', .02, 2), lathe([(.04, 0), (.13, .02), (.13, .08), (.04, .1)], (.22, cy, cz), 'green81', 24, (0, -90, 0), close=True)]
    # The motor, with fins and a fan cover.
    mx = -.85; s += [lathe([(0, 0), (.3, 0), (.3, .8), (0, .8)], (mx - .4, cy, cz), 'charcoal', 40, (0, 90, 0))] + [B((.78, .02, .05), (mx, cy + .32 * math.cos(a), cz + .32 * math.sin(a)), 'charcoal', .003, 1, (math.degrees(a) - 90, 0, 0)) for a in np.linspace(-.6, 3.74, 22)] + [lathe([(0, 0), (.28, 0), (.33, .04), (.33, .2), (0, .2)], (mx - .4, cy, cz), 'charcoal', 40, (0, -90, 0)), lathe([(.06, 0), (.31, 0), (.31, .05), (.06, .08)], (mx + .4, cy, cz), 'charcoal', 40, (0, 90, 0), close=True), B((.26, .2, .16), (mx, cy - .02, cz + .4), 'charcoal', .02, 2), B((.7, .5, .3), (mx, cy, .47), 'charcoal', .03, 2), tube([(mx, cy + .05, cz + .45), (mx, .6, 1.5), (mx, 1.5, 1.7), (mx, 1.7, 2.4)], .02, 'black', 10)]
    shaft = [lathe([(0, 0), (.13, 0), (.14, .01), (.14, .06), (0, .06)], (-.18, cy, cz), 'steel', 28, (0, 90, 0)), lathe([(0, 0), (.13, 0), (.14, .01), (.14, .06), (0, .06)], (-.1, cy, cz), 'steel', 28, (0, 90, 0)), pipe((-.42, cy, cz), (.05, cy, cz), .038, 'bright', 16)] + [B((.17, .03, .03), (-.11, cy + .105 * math.cos(a), cz + .105 * math.sin(a)), 'orange', .004) for a in np.arange(0, 6.2, 1.047)]
    s += [tube([(-.35, cy - .22, .34), (-.35, cy - .22, .9), (-.35, cy, 1.1), (-.35, cy + .22, .9), (-.35, cy + .22, .34)], .012, 'yellow', 8), tube([(.12, cy - .22, .34), (.12, cy - .22, .9), (.12, cy, 1.1), (.12, cy + .22, .9), (.12, cy + .22, .34)], .012, 'yellow', 8)] + [tube([(-.35, cy + dy, z), (.12, cy + dy, z)], .008, 'yellow', 6) for dy, z in ((-.2, .8), (-.12, .98), (.0, 1.05), (.12, .98), (.2, .8))]
    # Gauge, valve wheel, board with a date on it.
    gx, gy, gz = cx + .02, cy + .1, 1.62
    s += [pipe((gx, cy + .3, 1.55), (gx, gy, 1.62), .015, 'brass', 8), lathe([(0, 0), (.12, 0), (.13, .01), (.13, .05), (.118, .055), (.115, .045), (0, .045)], (gx, gy, gz), 'brass', 36, (90, 0, 0)), lathe([(0, .046), (.112, .046)], (gx, gy, gz), 'paper', 32, (90, 0, 0))] + [B((.006, .002, .02), (gx + .092 * math.sin(a), gy - .048, gz + .092 * math.cos(a)), 'black', 0, 1, (0, math.degrees(a), 0)) for a in np.linspace(-2.2, 2.2, 12)]
    needle = [B((.009, .003, .1), (gx, gy - .051, gz + .035), 'red', .001), C(.012, .006, (gx, gy - .049, gz), 'black', 12, (90, 0, 0))]
    s += [ring(.17, .195, .025, (cx + 1.25, cy, cz + .42), 'red', .008, 32)] + [pipe((cx + 1.25, cy, cz + .43), (cx + 1.25 + .18 * math.cos(a), cy + .18 * math.sin(a), cz + .43), .01, 'red', 6) for a in np.arange(0, 6.2, 1.57)] + [pipe((cx + 1.25, cy, cz), (cx + 1.25, cy, cz + .43), .02, 'bright', 10), B((.24, .3, .3), (cx + 1.25, cy, cz), 'green81', .05, 3)]
    s += [B((.9, .22, 1.3), (-1.7, 1.55, 1.35), 'paint', .02, 2), B((.8, .02, 1.2), (-1.7, 1.43, 1.35), 'paint', .01, 2)] + [C(.05, .02, (-1.95 + i * .25, 1.42, 1.7), ('red', 'yellow', 'teal')[i], 20, (90, 0, 0)) for i in range(3)] + [ring(.07, .09, .02, (-1.95 + i * .25, 1.42, 1.4), 'black', .004, 24, (90, 0, 0)) for i in range(3)] + [B((.5, .02, .2), (-1.7, 1.42, 1.1), 'brass', .006)]
    s += [B((.44, .22, .2), (-.2, -1.15, .13), 'red', .015, 2, (0, 0, -14)), B((.42, .03, .02), (-.2, -1.15, .3), 'black', .008, 2, (0, 0, -14)), pipe((.3, -1.05, .05), (.62, -1.15, .05), .016, 'bright', 8), lathe([(.05, 0), (.27, 0), (.28, .01), (.28, .05), (.2, .06), (.13, .1), (.09, .16), (.05, .16)], (1.4, -1.2, .05), 'rust', 48, close=True), B((.7, .7, .015), (1.4, -1.2, .04), 'card', .002, 1, (0, 0, 8))]
    s += [B((.28, .14, .14), (.3, 1.6, 2.42), 'black', .03, 2), B((.2, .1, .08), (.3, 1.55, 2.33), 'glow', .02, 2), tube([(.44, 1.62, 2.42), (1.2, 1.66, 2.5), (2.3, 1.66, 2.5)], .015, 'steel', 8)]
    b, top = beacon((mx + .02, cy - .02, cz + .48), .18, .055); s += b
    stage('plant', s, dict(shaft=(shaft, (-.11, cy, cz)), needle=(needle, (gx, gy - .05, gz)), beacon=([C(.045, .09, (top[0], top[1], top[2] - .04), 'glow', 20, c=.014)], top)), .4, [spot((.3, 1.3, 2.3), (.3, -.3, .3), 260, 140), lamp((.3, 1.35, 2.2), 30), lamp((-1.4, -1.1, 2.5), 50, (1, .75, .5), .3), lamp((2.4, -3, 2.6), 14, COOL, .8)])

# 8 ---------------------------------------------------------------- A wheelchair and one fitting made for one hand
if on('chair'):
    s = slab(4.4, 3.2, 'soil', .3) + [B((4.2, 3.0, .04), (0, 0, .0), 'concrete', .015, 1)]
    s += [cut(B((4.2, .18, 2.6), (0, 1.45, 1.3), 'plaster', .015, 2), B((1.0, .6, 2.05), (.85, 1.45, 1.27), 'plaster', 0))]
    s += [B((.07, .26, 2.15), (.85 + sx * .53, 1.42, 1.3), 'white', .01, 2) for sx in (-1, 1)] + [B((1.13, .26, .08), (.85, 1.42, 2.36), 'white', .01, 2), B((.95, .05, 2.0), (1.42, 1.02, 1.28), 'teal', .015, 2, (0, 0, 62)), C(.03, .06, (1.17, .66, 1.25), 'brass', 16, (0, 90, 0))]
    s += [B((1.0, .02, 2.05), (.85, 1.55, 1.27), 'glow', 0)]
    # Threshold, ramp with a rail.
    s += [B((1.5, .6, .24), (.85, 1.1, .12), 'concrete', .02, 2), prism([(0, 0), (1.9, 0), (0, .24)], 1.25, (.12, .13, 0), 'concrete', .012, 1, (90, 0, 180))]
    s += [pipe((x, .14, 0), (x, .14, .95 + z), .018, 'black', 10) for x, z in ((.1, .24), (-.75, .13), (-1.7, .0))] + [pipe((.1, .14, 1.19), (-1.7, .14, .95), .02, 'black', 10)]
    s += [B((.9, .06, 1.0), (-1.0, 1.36, 1.5), 'white', .012, 2), B((.4, .03, .88), (-1.22, 1.34, 1.5), 'glow', .002), B((.4, .03, .88), (-.78, 1.34, 1.5), 'glow', .002), B((1.0, .16, .04), (-1.0, 1.3, .98), 'white', .01), B((.95, .2, .16), (-1.0, 1.27, .9), 'wood', .012, 2), blades(170, ((-1.42, -.58), (1.19, 1.35)), .22, 'leaf', .05, .5)]
    s[-1].location.z = .98
    s += [lathe([(0, 0), (.14, 0), (.19, .3), (.17, .3), (.13, .02), (0, .02)], (1.85, .75, .02), 'brickN', 28), blades(120, ((1.7, 2.0), (.6, .9)), .55, 'leaf', .06, .6), B((.8, .5, .02), (.85, .95, .25), 'quilt', .004), pipe((.2, 1.32, 2.2), (.2, 1.14, 2.24), .015, 'black', 8), lathe([(.02, .12), (.06, .11), (.11, 0), (.1, 0), (.05, .1), (.02, .1)], (.2, 1.1, 2.1), 'black', 24, close=True), C(.04, .06, (.2, 1.1, 2.1), 'glow', 16)]
    s[-6].location.z = .3
    # The chair, facing -x, ready to go up the ramp backwards or roll out to the street.
    hx, hy = -.55, -.75; W = .28
    c = [B((.42, .42, .06), (hx, hy, .5), 'black', .025, 3), B((.05, .4, .42), (hx + .24, hy, .74), 'black', .02, 3, (0, 10, 0))]
    for sy in (-1, 1):
        y = hy + sy * .22
        c += [tube([(hx + .34, y, .95), (hx + .27, y, .9), (hx + .22, y, .5), (hx + .2, y, .28)], .013, 'teal', 10), pipe((hx + .22, y, .47), (hx - .25, y, .47), .013, 'teal', 10), tube([(hx - .25, y, .47), (hx - .34, y, .4), (hx - .38, y, .16)], .013, 'teal', 10), pipe((hx + .2, y, .28), (hx - .22, y, .26), .013, 'teal', 10), pipe((hx + .34, y, .95), (hx + .43, y, .95), .017, 'black', 10), B((.28, .04, .03), (hx, hy + sy * .235, .7), 'black', .01, 2), pipe((hx + .1, y, .47), (hx + .1, y, .7), .01, 'teal', 8), B((.16, .13, .015), (hx - .42, hy + sy * .11, .13), 'black', .005)]
        c += [pipe((hx - .24, y, .26), (hx - .24, y, .16), .012, 'bright', 8)] + wheel(.07, .03, (hx - .22, y, .07), hub='steel', n=20)
    c += [pipe((hx, hy - .22, .3), (hx, hy + .22, .3), .012, 'bright', 8), pipe((hx + .12, hy - W, .3), (hx + .12, hy + W, .3), .014, 'bright', 10)]
    wh = {}
    for k, sy in (('left', -1), ('right', 1)):
        y = hy + sy * .31; at = (hx + .12, y, .3); o = [lathe([(.27, -.012), (.3, -.008), (.3, .008), (.27, .012)], at, 'rubber', 48, (90, 0, 0), close=True), lathe([(.262, -.01), (.274, -.01), (.274, .01), (.262, .01)], at, 'bright', 48, (90, 0, 0), close=True), lathe([(.236, -.006), (.248, -.006), (.248, .006), (.236, .006)], (at[0], y + sy * .045, at[2]), 'bright', 48, (90, 0, 0), close=True), lathe([(0, -.03), (.022, -.03), (.022, .03), (0, .03)], at, 'steel', 20, (90, 0, 0))]
        for i in range(24): a = i / 24 * math.tau; o.append(pipe((at[0] + .018 * math.cos(a + .9), y - sy * .02 * (-1) ** i, at[2] + .018 * math.sin(a + .9)), (at[0] + .265 * math.cos(a), y, at[2] + .265 * math.sin(a)), .0018, 'bright', 4))
        for i in range(6): a = i / 6 * math.tau; o.append(pipe((at[0] + .242 * math.cos(a), y + sy * .045, at[2] + .242 * math.sin(a)), (at[0] + .266 * math.cos(a), y, at[2] + .266 * math.sin(a)), .004, 'bright', 6))
        if sy < 0: o += [lathe([(0, 0), (.014, 0), (.012, .02), (.02, .035), (.026, .06), (.022, .085), (0, .092)], (at[0] + .242 * math.cos(a), y - .045, at[2] + .242 * math.sin(a)), 'newpart', 24, (90, 0, 0)) for a in np.arange(.5, 6.4, 1.047)]
        wh[k] = (o, at)
    b, top = beacon((hx + .24, hy + .19, .92), .14, .03); c += b
    s += [B((.36, .2, .16), (-1.55, -.35, .1), 'red', .015, 2, (0, 0, 35)), pipe((-1.3, -.9, .035), (-1.12, -1.05, .035), .01, 'bright', 8)]
    stage('chair', s, dict(chair=(c, (hx, hy, 0)), left=wh['left'], right=wh['right'], beacon=([C(.03, .06, (top[0], top[1], top[2] - .026), 'glow', 20, c=.01)], top)), .47, [spot((.2, 1.08, 2.08), (-.3, -.2, 0), 120, 140), lamp((.2, 1.0, 2.0), 9), lamp((.85, 1.25, 1.6), 34, WARM, .3), lamp((-1.0, 1.15, 1.5), 10, WARM, .2), lamp((1.5, -2.6, 2.2), 8, COOL, .8)])

# 9 ---------------------------------------------------------------- A station on the ice, and the machine that has to be there already
if on('pole'):
    s = [prism(rounded(26, 18, 3.5, 8), 1.2, (0, 0, -1.3), 'snow', .3, 3), patch(25.6, 17.6, 60, .15, 'snow', .16, 21, .19)]
    s += [B((13, 4.4, 3.4), (-2.5, 3.0, 4.6), 'charcoal', .5, 3), B((13.1, 3.6, .3), (-2.5, 3.0, 6.35), 'paint', .1, 2), B((12.6, 4.0, .4), (-2.5, 3.0, 2.8), 'steel', .1, 2)] + [B((.12, 4.44, 3.2), (-8.5 + i * 1.5, 3.0, 4.6), 'black', .03) for i in range(9)]
    s += [B((.75, .1, .8), (-7.75 + i * 1.5, .78, 5.0), 'glow' if i in (1, 2, 4, 5, 7) else 'glass', .04, 2) for i in range(8)] + [B((.95, .06, 1.0), (-7.75 + i * 1.5, .8, 5.0), 'black', .05, 2) for i in range(8)]
    for x in (-8, -4.4, -.6, 3.2):
        for y in (1.6, 4.4): s += [pipe((x, y, -.2), (x, y, 2.7), .2, 'steel', 14), pipe((x, y, 2.6), (x + .9, y, 1.2), .07, 'steel', 8), lathe([(0, 0), (.55, 0), (.5, .15), (0, .18)], (x, y, .1), 'steel', 20)]
    s += [B((3.0, 3.6, 3.0), (5.6, 3.0, 1.45), 'orange', .12, 2), B((1.9, .1, 2.2), (5.6, 1.17, 1.3), 'black', .05, 2), B((1.6, .1, 1.9), (5.6, 1.13, 1.2), 'glow', .02), B((3.3, 3.9, .15), (5.6, 3.0, 3.02), 'paint', .05, 2)]
    s += [B((1.2, .3, .07), (4.25, .6 - i * .3, 2.75 - i * .27), 'steel', .01) for i in range(10)] + [pipe((x, .7, 3.9), (x, -2.2, 1.2), .035, 'steel', 8) for x in (3.65, 4.85)] + [pipe((x, .7, 2.8), (x, -2.3, .1), .06, 'steel', 8) for x in (3.65, 4.85)] + [B((1.3, 1.5, .1), (4.25, 1.3, 2.8), 'steel', .01)]
    s += [lathe([(0, 1.6), (.7, 1.45), (1.2, 1.0), (1.4, .4), (1.3, 0), (0, 0)], (-7.2, 3.6, 6.45), 'white', 32), pipe((.8, 4.2, 6.4), (.8, 4.2, 11.5), .06, 'steel', 10), pipe((.2, 4.2, 10.4), (1.4, 4.2, 10.4), .03, 'steel', 6), pipe((.35, 4.2, 9.6), (1.25, 4.2, 9.6), .03, 'steel', 6)] + [pipe((.8, 4.2, 10.8), (.8 + dx, 4.2 + dy, 6.4), .012, 'steel', 4) for dx, dy in ((3, 0), (-3, 0), (0, 1.5))]
    s += [pipe((-10 + i * 2.2, -6.8, 0), (-10 + i * 2.2, -6.8, 1.6), .035, 'wood', 6) for i in range(9)] + [B((.5, .02, .34), (-9.72 + i * 2.2, -6.8, 1.4), 'red', .004) for i in range(9)]
    # A snow tractor under its cover of drift, a sled, drums.
    s += [B((3.6, 1.8, 1.0), (-7.6, -3.4, .9), 'red', .15, 3, (0, 0, 12)), B((1.7, 1.7, 1.1), (-7.0, -3.3, 1.9), 'glass', .2, 3, (0, 0, 12)), B((4.0, .55, .7), (-7.4, -4.45, .4), 'black', .25, 3, (0, 0, 12)), B((4.0, .55, .7), (-7.8, -2.35, .4), 'black', .25, 3, (0, 0, 12)), B((1.5, 1.6, .1), (-7.0, -3.3, 2.48), 'red', .04, 2, (0, 0, 12))] + [lathe([(0, 0), (.3, 0), (.31, .04), (.3, .08), (.3, .8), (.31, .84), (0, .86)], (8.5 + (i % 3) * .66, 5.4 - (i // 3) * .66, .05), ('blue', 'red', 'blue', 'yellow', 'blue', 'red')[i], 20) for i in range(6)]
    b, top = beacon((5.6, 3.0, 3.1), .9, .2); s += b
    stage('pole', s, dict(beacon=([C(.2, .4, (top[0], top[1], top[2] - .16), 'glow', 20, c=.06)], top)), .077, [spot((5.6, .9, 2.9), (5.4, -2.5, 0), 3600, 130), lamp((5.6, .4, 1.6), 500, size=.3), lamp((-2.5, -.4, 4.8), 900, WARM, 1.5), lamp((9, -9, 9), 700, COOL, 3)])

# The hand ------------------------------------------------------------------- the part hangs at the origin, its face towards -y
LOOSE = []
def loose(objs, name, pivot=(0, 0, 0)):
    q = join(objs, name); q.data.transform(Matrix.Translation(-Vector(pivot))); q.location = pivot; LOOSE.append(q); return q
if on('hand'):
    def finger(k):
        o = [prism([(0, -.02), (.011, -.02), (.013, .03), (.02, .042), (.02, .078), (0, .078)], .02, (0, .0, 0), 'alu', .0012, 2)]
        o[0].data.transform(Matrix(((k, 0, 0, k * .0555), (0, 0, 1, -.004), (0, 1, 0, 0), (0, 0, 0, 1))))
        if k < 0: o[0].data.flip_normals()
        o += [B((.0022, .021, .044), (k * .0545, .006, .002), 'rubber', .0006, 2)] + [B((.0012, .021, .0012), (k * .0533, .006, -.016 + i * .0052), 'black', 0) for i in range(8)]
        o += [B((.034, .034, .016), (k * .062, .006, .087), 'steel', .0015, 2), bolt((k * .069, -.0045, .05), .0028, (90, 0, 0)), bolt((k * .069, -.0045, .066), .0028, (90, 0, 0)), bolt((k * .052, -.012, .087), .0024, (90, 0, 0)), bolt((k * .072, -.012, .087), .0024, (90, 0, 0))]
        return o
    loose(finger(1), 'fingerR'); loose(finger(-1), 'fingerL')
    h = [B((.176, .058, .052), (0, .006, .124), 'charcoal', .006, 4), B((.18, .05, .008), (0, .006, .098), 'steel', .0012, 2), B((.17, .012, .006), (0, -.004, .094), 'bright', .001), B((.17, .012, .006), (0, .016, .094), 'bright', .001)]
    h += [B((.06, .0025, .022), (-.044, -.0235, .126), 'paint', .001, 1), B((.018, .003, .006), (.03, -.0238, .134), 'teal', .0008), B((.006, .003, .006), (.046, -.0238, .134), 'glowCool', .0008)] + [bolt((x, -.0232, z), .0026, (90, 0, 0)) for x in (-.08, .08) for z in (.107, .142)]
    h += [B((.004, .06, .054), (x, .006, .124), 'black', .0008) for x in (-.058, .058)]
    h += [C(.036, .012, (0, .006, .15), 'steel', 48), C(.041, .016, (0, .006, .162), 'alu', 64), ring(.0405, .0425, .0025, (0, .006, .169), 'black', .0004, 64), C(.041, .014, (0, .006, .179), 'charcoal', 64), C(.037, .012, (0, .006, .193), 'alu', 64)] + [bolt((.033 * math.cos(a), .006 + .033 * math.sin(a), .205), .0026) for a in np.arange(.2, 6.4, .785)]
    h += [B((.02, .016, .014), (.045, .006, .17), 'charcoal', .002, 2), C(.0045, .012, (.053, .006, .17), 'brass', 12, (0, 90, 0))]
    # Wrist: two joints in smooth covers, then the forearm going up and away.
    h += [lathe([(0, 0), (.036, 0), (.04, .004), (.042, .03), (.047, .05), (.049, .085), (.046, .1), (0, .102)], (0, .006, .203), 'paint', 72), ring(.0425, .0438, .003, (0, .006, .232), 'black', .0004, 72)]
    h += [lathe([(0, -.078), (.03, -.078), (.044, -.07), (.05, -.05), (.0515, 0), (.05, .05), (.044, .07), (.03, .078), (0, .078)], (0, .012, .325), 'paint', 72, (0, 90, 0)), lathe([(0, .078), (.029, .078), (.027, .082), (0, .083)], (0, .012, .325), 'teal', 48, (0, 90, 0)), lathe([(0, .078), (.029, .078), (.027, .082), (0, .083)], (0, .012, .325), 'teal', 48, (0, -90, 0)), ring(.0505, .0525, .003, (-.04, .012, .325), 'black', .0004, 72, (0, 90, 0)), ring(.0505, .0525, .003, (.037, .012, .325), 'black', .0004, 72, (0, 90, 0))]
    a0, a1 = Vector((0, .03, .345)), Vector((.05, .5, 1.05)); q = lathe([(0, 0), (.05, .01), (.0545, .05), (.0555, .22), (.062, .3), (.066, .6), (.075, .84), (0, .84)], a0, 'paint', 64); q.rotation_euler = (a1 - a0).to_track_quat('Z', 'Y').to_euler(); h.append(q)
    for t in (.1, .235, .62): q = ring(.054 + t * .017, .0575 + t * .017, .004, tuple(a0 + (a1 - a0).normalized() * t), 'black', .0006, 64); q.rotation_euler = (a1 - a0).to_track_quat('Z', 'Y').to_euler(); h.append(q)
    h += [tube([(.09, .02, .135), (.115, .03, .16), (.12, .06, .23), (.1, .08, .33), (.085, .13, .42), (.075, .2, .52), (.09, .32, .7), (.12, .45, .95)], .0055, 'rubber', 12), tube([(-.09, .02, .13), (-.112, .03, .15), (-.118, .05, .22), (-.1, .075, .32), (-.07, .13, .43), (-.05, .22, .55), (-.03, .4, .85)], .0036, 'black', 10), tube([(-.09, .01, .12), (-.118, .02, .14), (-.126, .045, .22), (-.106, .07, .33), (-.075, .13, .44), (-.055, .22, .56), (-.035, .4, .86)], .0036, 'teal', 10)]
    h += [C(.0055, .014, (.087, .018, .133), 'brass', 12, (0, 60, 0)), C(.0045, .012, (-.088, .018, .128), 'brass', 12, (0, -60, 0)), C(.0045, .012, (-.088, .01, .118), 'brass', 12, (0, -60, 0))]
    # An eye and a lamp on a bent plate, looking at what the hand holds.
    h += [B((.03, .003, .07), (.106, .0, .152), 'steel', .001, 1), B((.036, .034, .04), (.106, -.018, .172), 'black', .003, 3), lathe([(0, 0), (.011, 0), (.011, .012), (.0085, .013), (.0085, .006), (0, .006)], (.106, -.026, .152), 'steel', 32, (180, 0, 0)), C(.0084, .001, (.106, -.026, .146), 'screen', 32), tube([(.12, -.015, .19), (.13, 0, .21), (.115, .03, .27), (.09, .07, .33)], .003, 'black', 8)]
    h += [B((.03, .022, .006), (-.1, -.016, .148), 'steel', .001), B((.044, .02, .016), (-.108, -.028, .138), 'black', .003, 3, (0, 26, 0)), B((.036, .013, .003), (-.1038, -.028, .1305), 'glow', .0006, 1, (0, 26, 0))]
    loose(h, 'hand')
if on('things'):
    # Things that travel. x is forward.
    f = [lathe([(0, 0), (.6, .15), (1.4, .9), (1.95, 2.3), (2.05, 4), (2.05, 21), (1.8, 25), (1.1, 29), (.35, 32), (0, 32.2)], (16, 0, 0), 'white', 28, (0, -90, 0))]
    def wing(root, tip, y1, x0, x1, z0, z1, m='white'):
        o = []
        for k in (-1, 1):
            bm = bmesh.new(); v = [bm.verts.new(p) for p in ((x0, 0, z0), (x0 - root, 0, z0), (x1 - tip, k * y1, z1), (x1, k * y1, z1), (x0, 0, z0 + root * .1), (x0 - root, 0, z0 + root * .03), (x1 - tip, k * y1, z1 + tip * .06), (x1, k * y1, z1 + tip * .08))]
            for q in ((0, 1, 2, 3), (4, 5, 6, 7), (0, 3, 7, 4), (1, 2, 6, 5), (2, 3, 7, 6), (0, 1, 5, 4)): bm.faces.new([v[i] for i in q])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o.append(solid(bm, 'wing', m))
        return o
    f += wing(7.5, 2.0, 16.5, 5.0, -4.5, -1.2, .9) + wing(3.6, 1.4, 6.2, -10.5, -14, .8, 1.3)
    bm = bmesh.new(); v = [bm.verts.new((x, y, z)) for y in (-.2, .2) for x, z in ((-8.5, 1.7), (-14.5, 1.6), (-16.5, 7.4), (-14.2, 7.4))]
    for q in ((0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): bm.faces.new([v[i] for i in q])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); f.append(solid(bm, 'fin', 'teal'))
    for k in (-1, 1): f += [lathe([(.7, 0), (1.05, .3), (1.1, 2.0), (.7, 3.6), (0, 3.7)], (3.6, k * 5.6, -1.9), 'steel', 24, (0, -90, 0)), B((2.6, .2, 1.2), (1.6, k * 5.6, -1.0), 'white', .05)]
    f += [B((1.3, 2.5, .5), (13.9, 0, 1.25), 'glass', .15, 2)]; loose(f, 'plane')
    v_ = [B((3.4, 1.9, 1.9), (-.6, 0, 1.35), 'white', .1, 3), B((1.9, 1.85, 1.0), (1.7, 0, .9), 'white', .14, 3), B((1.2, 1.7, .85), (1.35, 0, 1.75), 'glass', .2, 3), B((3.42, 1.92, .14), (-.6, 0, 1.2), 'teal', .02), B((.05, 1.5, .16), (2.66, 0, .5), 'black', .01)] + [B((.05, .3, .2), (2.65, k * .7, .85), 'glowCool', .03) for k in (-1, 1)] + [B((.05, .16, .3), (-2.31, k * .8, .95), 'red', .02) for k in (-1, 1)]
    for x in (1.6, -1.3):
        for k in (-1, 1): v_ += wheel(.36, .24, (x, k * .85, .36), hub='steel', n=20)
    loose(v_, 'van')
    # An imagined place: a small hall, its door open, a mill lit inside.
    p_ = [B((11, 8, .3), (0, 0, .15), 'concrete', .05), B((.3, 7.4, 4), (-5, 0, 2.2), 'charcoal', .04), B((.3, 7.4, 4), (5, 0, 2.2), 'charcoal', .04), B((10.2, .3, 4), (0, 3.6, 2.2), 'charcoal', .04), B((2.6, .3, 4), (-3.8, -3.6, 2.2), 'charcoal', .04), B((2.6, .3, 4), (3.8, -3.6, 2.2), 'charcoal', .04), B((5.2, .3, .8), (0, -3.6, 3.8), 'charcoal', .04), B((10.6, 7.8, .25), (0, 0, 4.3), 'steel', .05), B((6.4, 3.0, .5), (0, 0, 4.6), 'glow', .05), B((.08, 3.1, .56), (0, 0, 4.62), 'black', 0), B((.08, 3.1, .56), (-2, 0, 4.62), 'black', 0), B((.08, 3.1, .56), (2, 0, 4.62), 'black', 0), B((3.4, 2.4, 2.6), (.2, 1.0, 1.6), 'paint', .12, 2), B((1.7, .1, 1.2), (-.2, -.22, 1.75), 'glow', .04), B((1.8, .06, .08), (-.2, -.26, 1.75), 'black', 0), B((.5, .12, .9), (1.4, -.24, 1.8), 'black', .03), B((9.8, 7, .06), (0, 0, .32), 'concrete', 0)]
    loose(p_, 'shop')
    # The maker on the far side: an old works with a saw-tooth roof.
    m_ = [B((22, 14, .3), (0, 0, .15), 'concrete', .05), B((20, 12, 5), (0, 0, 2.8), 'brickN', .05), C(.8, 14, (-7.6, 3.6, .3), 'brickN', 20), C(.95, .5, (-7.6, 3.6, 13.8), 'black', 20)]
    for i in range(4): m_ += [prism([(0, 0), (4.9, 0), (0, 2.4)], 12.1, (-9.9 + i * 5, 6.05, 5.3), 'steel', .03, 1, (90, 0, 0)), B((.1, 11.4, 1.8), (-9.96 + i * 5, 0, 6.4), 'glow', 0)] + [B((.16, .12, 1.9), (-9.98 + i * 5, y, 6.4), 'black', 0) for y in np.linspace(-5.4, 5.4, 9)]
    m_ += [B((1.4, .1, 1.8), (-8 + i * 2.66, -6.03, 3.2), 'glow', 0) for i in range(7)] + [B((1.6, .16, .1), (-8 + i * 2.66, -6.06, 3.2), 'black', 0) for i in range(7)] + [B((.1, .16, 1.9), (-8 + i * 2.66, -6.06, 3.2), 'black', 0) for i in range(7)]
    loose(m_, 'works')
    # A storekeeper's shelf, with one bay where the spare would be.
    h_ = [B((.05, .05, 2.2), (x, y, 1.1), 'blue', .006) for x in (-1.1, 0, 1.1) for y in (-.28, .28)] + [B((2.24, .62, .05), (0, 0, z), 'steel', .008) for z in (.16, .82, 1.5, 2.15)] + [B((2.2, .02, .07), (0, -.3, z - .01), 'orange', .004) for z in (.16, .82, 1.5, 2.15)] + [B((2.5, .9, .06), (0, 0, .03), 'concrete', .02, 2)]
    for x, z, w, d_, h2, m in ((-.75, .19, .5, .44, .42, 'card'), (-.3, .19, .34, .4, .3, 'card'), (.45, .19, .7, .5, .5, 'wood'), (-.8, 1.53, .4, .4, .34, 'card'), (-.4, 1.53, .3, .4, .26, 'blue'), (.3, 1.53, .3, .42, .4, 'card'), (.72, 1.53, .42, .4, .3, 'card'), (-.7, .85, .52, .44, .4, 'card'), (-.7, 1.26, .36, .36, .2, 'card'), (.86, .85, .3, .4, .44, 'red')): h_ += [B((w, d_, h2), (x, U(-.03, .03), z + h2 / 2), m, .012, 2, (0, 0, U(-5, 5))), B((w * 1.01, .06, h2 * .02 + .004), (x, 0, z + h2), 'paper', 0)]
    h_ += [B((.44, .4, .006), (.3, 0, .849), 'paper', 0), B((.14, .012, .06), (.3, -.316, .81), 'paper', .002)]
    loose(h_, 'shelf'); loose([B((.4, .36, .3), (0, 0, .15), 'card', .012, 2), B((.408, .07, .302), (0, 0, .152), 'paper', .001), B((.14, .004, .1), (.09, -.182, .17), 'white', 0)], 'box')
    # The machine that has to go ahead of the ice: a small mill, lashed to a sledge.
    k_ = [B((2.3, 1.7, 1.9), (0, 0, 1.3), 'paint', .1, 4), B((1.2, .06, 1.1), (-.35, -.86, 1.4), 'black', .04, 3), B((1.04, .04, .94), (-.35, -.885, 1.4), 'glow', .02, 2), B((.05, .06, .9), (.24, -.92, 1.4), 'steel', .01, 2), B((.5, .1, .8), (.78, -.88, 1.5), 'charcoal', .03, 3), B((.4, .02, .3), (.78, -.94, 1.66), 'screen', .01), B((2.32, 1.72, .1), (0, 0, .5), 'teal', .02, 2), B((1.0, .9, .35), (.4, .2, 2.4), 'charcoal', .05, 3), B((2.5, 1.9, .14), (0, 0, .3), 'wood', .02)]
    k_ += [tube([(-1.7, y, .42), (-1.45, y, .16), (-1.1, y, .07), (0, y, .06), (1.4, y, .06)], .05, 'steel', 10) for y in (-.75, .75)] + [B((.12, 1.7, .12), (x, 0, .17), 'wood', .01) for x in (-.8, 0, .8)] + [tube([(x, -.93, .34), (x, -.9, 2.2), (x, -.7, 2.29), (x, .7, 2.29), (x, .9, 2.2), (x, .93, .34)], .02, 'orange', 6) for x in (-1.0, 1.06)]
    b, top = beacon((-.7, .3, 2.24), .3, .08); k_ += b
    loose(k_, 'mill'); loose([C(.08, .16, (top[0], top[1], top[2] - .07), 'glow', 20, c=.03)], 'mill_beacon', top)
if on('hall'):
    # The hall the hand rises out of. The way out is a roof light two metres by three.
    h = [B((40, 60, .2), (0, 20, -.1), 'concrete', 0), B((40, .3, 9), (0, 42, 4.5), 'charcoal', 0)] + [B((.3, 60, 9), (x, 15, 4.5), 'charcoal', 0) for x in (-20, 20)]
    ox, oy0, oy1, z = 1.7, -2.4, 2.2, 8.6
    h += [B((20 - ox, 60, .18), (k * (ox + (20 - ox) / 2), 15, z), 'paint', 0) for k in (-1, 1)] + [B((ox * 2, 45 - oy1, .18), (0, oy1 + (45 - oy1) / 2, z), 'paint', 0), B((ox * 2, 15 + oy0, .18), (0, (oy0 - 15) / 2, z), 'paint', 0)]
    h += [B((.07, 60, .07), (-19.6 + i * .7, 15, z - .12), 'paint', 0) for i in range(57) if abs(-19.6 + i * .7) > ox]
    for y in np.arange(-4.2, 44, 5.4):
        h += [B((39, .16, .18), (0, y, z - .3), 'steel', .01), B((39, .14, .14), (0, y, z - 1.5), 'steel', .01)] + [pipe((-19.5 + i * 1.5, y, z - .35 - 1.1 * (i % 2)), (-18.0 + i * 1.5, y, z - .35 - 1.1 * ((i + 1) % 2)), .045, 'steel', 6) for i in range(26)] + [B((.36, .36, z - .4), (x, y, (z - .4) / 2), 'steel', .02) for x in (-13, 13)]
        for x in (-16, -10, -5, 5, 10, 16): h += [lathe([(.05, .3), (.1, .28), (.3, 0), (.28, 0), (.08, .25), (.05, .26)], (x, y + 2.7, z - 2.1), 'black', 20, close=True), C(.25, .02, (x, y + 2.7, z - 2.1), 'lamp', 20), pipe((x, y + 2.7, z - 1.85), (x, y + 2.7, z - .2), .012, 'black', 4)]
    # Painted lanes. The cells themselves are the ones from the night, stood here by the page.
    h += [B((.1, 48, .012), (x, 18, .0), 'yellow', 0) for x in (-2.7, 2.7)] + [B((16.4, .1, .012), (k * 10.9, 4.6 + j * 6.2, .0), 'yellow', 0) for j in range(7) for k in (-1, 1)]
    # Above: the kerb round the opening, a rail, vents, and the edge of the roof.
    t = z + .09
    h += [B((.16, oy1 - oy0 + .3, .5), (k * (ox + .05), (oy0 + oy1) / 2, t + .2), 'steel', .02, 2) for k in (-1, 1)] + [B((ox * 2 + .3, .16, .5), (0, y, t + .2), 'steel', .02, 2) for y in (oy0 - .05, oy1 + .05)] + [B((.1, oy1 - oy0 + .4, .06), (k * (ox + .9), (oy0 + oy1) / 2, t + .12), 'steel', .01) for k in (-1, 1)]
    h += [B((40.6, .5, .7), (0, y, t + .2), 'concrete', .03) for y in (-15.2, 45.2)] + [B((.5, 60.6, .7), (x, 15, t + .2), 'concrete', .03) for x in (-20.2, 20.2)]
    for x, y in ((-9, 6), (8, 12), (-12, 24), (11, 30), (0, 21), (-6, 36)): h += [B((2.6, 1.8, 1.4), (x, y, t + .85), 'paint', .06, 2), C(.6, .12, (x - .5, y, t + 1.55), 'black', 24), C(.6, .12, (x + .7, y, t + 1.55), 'black', 24), B((2.8, 2.0, .16), (x, y, t + .1), 'steel', .01)]
    h += [B((3.2, 5.2, .5), (x, y, t + .3), 'lampLow', .04) for x in (-14, -5.6, 5.6, 14) for y in (17.5, 33)] + [B((3.4, .1, .6), (x, y + d_, t + .32), 'steel', 0) for x in (-14, -5.6, 5.6, 14) for y in (17.5, 33) for d_ in (-2.6, -.9, .9, 2.6)]
    loose(h, 'hall')
    for k, n in ((-1, 'leafL'), (1, 'leafR')):
        l = [B((ox + .06, .1, .1), (k * (ox / 2 + .02), y, t + .52), 'steel', .01) for y in (oy0 - .1, (oy0 + oy1) / 2, oy1 + .1)] + [B((.1, oy1 - oy0 + .3, .1), (k * x, (oy0 + oy1) / 2, t + .52), 'steel', .01) for x in (.05, ox + .02)] + [B((ox, oy1 - oy0, .02), (k * ox / 2, (oy0 + oy1) / 2, t + .53), 'glass', 0)]
        loose(l, n)

# Finish -------------------------------------------------------------------------
sky(color=(.012, .017, .03)); glow('glow', 7, WARM); glow('glowCool', 5, COOL); glow('screen', .8, (.4, .9, .8))
if 'look' in sys.argv:
    for n, (o, mv, slot, k, L) in S.items():
        shot(f'{WORK}/set-{n}.png', slot + Vector((1.5, -3.1, 1.75)), slot + Vector((0, 0, .32)), 40, (720, 450), 14, exposure=1.1)
    if LOOSE:
        area((2, 2), (1.2, -1.4, 1.4), (50, 0, 40), 30, (1, .8, .6)) if on('hand') and only else area((40, 40), (30, -40, 50), (40, 0, 35), 60000)
        r = dict(hand=((.28, -.75, .2), (0, .02, .1), 50), plane=((22, -34, 14), (0, 0, 0), 40), van=((6, -7, 3), (0, 0, 1), 40), shop=((10, -20, 12), (0, 0, 2), 40), works=((20, -36, 20), (0, 0, 4), 40), shelf=((1.6, -4, 1.9), (0, 0, 1.1), 40), mill=((3, -5, 2.6), (0, 0, 1.2), 40), hall=((0, -9, 5), (0, 8, 7.4), 24))
        for o in LOOSE: o.hide_render = True
        for n, (at, to, lens) in r.items():
            if bpy.data.objects.get(n) is None: continue
            for o in LOOSE: o.hide_render = not (o.name.startswith(n) or n == 'hand' and 'finger' in o.name or n == 'hall' and 'leaf' in o.name)
            shot(f'{WORK}/set-{n}.png', at, to, lens, (720, 450), 14, exposure=.6)
else:
    def dust(v):
        # A spot far brighter than nearly everything round it is a stray ray, not light.
        near = np.stack([np.roll(v, (i, j), (0, 1)) for i in range(-2, 3) for j in range(-2, 3) if i or j]); L = v.mean(2); N = near.mean(3)
        lone = (N > .8 * L).sum(0) <= 3; mid = np.median(near, 0); hit = lone & (L > 1.06 * mid.mean(2) + .01); out = v.copy(); out[hit] = mid[hit]; return out
    def clean(a, rounds=3):
        # Average each spot with neighbours that are about as bright: grain goes, shadow edges stay.
        v = dust(dust(np.sqrt(np.clip(a, 0, 8))))
        for k in range(rounds):
            d = 2 ** k; top = np.zeros_like(v); low = np.zeros(v.shape[:2] + (1,), 'f4')
            for i in (-d, 0, d):
                for j in (-d, 0, d):
                    q = np.roll(v, (i, j), (0, 1)); w = np.exp(-((q - v) ** 2).sum(2, keepdims=True) / (.0036 + .02 * v.mean(2, keepdims=True) ** 2)) * (1 if i or j else 1.4); top += q * w; low += w
            v = top / low
        return v * v
    # Each place gets its own square of one picture, three by three. Things that
    # stay near where they stand throw their shadow into it; things that drive off don't.
    size = int(os.environ.get('LIGHT', '704')); n_ = int(os.environ.get('SAMPLES', '144')); sheet = np.zeros((size * 3, size * 3, 3), 'f4'); s_ = cycles(n_); s_.render.bake.margin = 4
    roams = {'farm_combine', 'farm_reel', 'ship_ferry', 'ship_ramp', 'ship_car', 'chair_chair', 'chair_left', 'chair_right'}
    for m in bpy.data.materials: # Light that falls on metal is worth keeping too.
        q = m.node_tree.nodes['Principled BSDF'].inputs['Metallic'] if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes else None
        if q: q.default_value = min(q.default_value, .2)
    for o in LOOSE: o.hide_render = True
    for i, (n, (o, mv, *r)) in enumerate(S.items()):
        for k, (o2, mv2, slot2, sc2, L2) in S.items():
            for q in L2: q.hide_render = k != n
        img = bpy.data.images.new('bake', size, size, float_buffer=True, alpha=False); all_ = [o] + mv
        for q in all_:
            while len(q.data.uv_layers) < 1: q.data.uv_layers.new(name='UVMap')
            q.data.uv_layers.active = q.data.uv_layers.get('light') or q.data.uv_layers.new(name='light')
        def pick(objs):
            for q in bpy.context.selected_objects: q.select_set(False)
            for q in objs: q.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
        pick(all_); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.002, area_weight=.2, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
        for sl in [sl for q in all_ for sl in q.material_slots]:
            nt = sl.material.node_tree; t = nt.nodes.get('bake') or nt.nodes.new('ShaderNodeTexImage'); t.name = 'bake'; t.image = img; nt.nodes.active = t
        b_ = s_.render.bake; b_.use_pass_direct = b_.use_pass_indirect = True; b_.use_pass_color = False
        go = [q for q in mv if q.name in roams]; stay = [q for q in all_ if q not in go]
        for q in go: q.hide_render = True
        pick(stay); bpy.ops.object.bake(type='DIFFUSE', use_clear=True)
        if go:
            for q in go: q.hide_render = False
            pick(go); bpy.ops.object.bake(type='DIFFUSE', use_clear=False)
        px = np.empty(size * size * 4, 'f4'); img.pixels.foreach_get(px); px = px.reshape(size, size, 4)[::-1, :, :3]; cx, cy = i % 3, i // 3; sheet[cy * size:(cy + 1) * size, cx * size:(cx + 1) * size] = px
        for q in all_:
            uv = q.data.uv_layers['light'].data; a = np.empty(len(uv) * 2, 'f4'); uv.foreach_get('uv', a); a = a.reshape(-1, 2); a[:, 0] = (a[:, 0] + cx) / 3; a[:, 1] = (a[:, 1] + 2 - cy) / 3; uv.foreach_set('uv', a.ravel())
        print('baked', n, float(px.mean()), float(np.percentile(px, 99)), flush=True); bpy.data.images.remove(img)
    save_light(clean(sheet), WORK + '/near-light.webp')
    for o in meshes(): # The page reads its colours from the material, so only the light needs coordinates.
        for u in [u for u in o.data.uv_layers if u.name != 'light']: o.data.uv_layers.remove(u)
    export(WORK + '/near-raw.glb')
