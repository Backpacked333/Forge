"""People for Three weeks: a hand that carries the block, four figures seen from
behind or from the side, and the jackets on the hook. No faces.

The bare bodies and the hand are from a CC0 base mesh pack (see
assets/CREDITS-weeks.md), read from two small files that scratch scripts make.
Clothes are cut from the body, let out, creased and smoothed; the jackets are
cloth that has been dropped on a hook. Metres, figures face -Y, feet on z = 0.
python weeks_people.py look out | export"""
from kit import *
import pickle
from mathutils import noise as mn
HUM = os.environ.get('HUM', '/tmp/claude-0/s/183803141104/scratchpad/weeks/hum/')
SURFACE.update(denim=((.07, .09, .13), 0, .9), shirt=((.2, .23, .25), 0, .9), hair=((.03, .02, .015), 0, .6), boots=((.05, .04, .03), 0, .5), coat=((.1, .12, .16), 0, .9), canvas=((.3, .2, .1), 0, .9), sleeve=((.12, .15, .2), 0, .9), lining=((.2, .1, .08), 0, .9))
fresh()
load = lambda n: (lambda d: (np.array(d[0], 'f8'), d[1]))(pickle.load(open(HUM + n + '.pkl', 'rb')))
def rot(ax, deg): return np.array(Matrix.Rotation(math.radians(deg), 3, ax))
# Bones: parent, start, end. L is the figure's left, on +X.
def skeleton(s):
    B = {'hips': (None, (0, .0, .95), (0, .01, 1.05)), 'chest': ('hips', (0, .01, 1.08), (0, .03, 1.36)), 'neck': ('chest', (0, .025, 1.41), (0, -.01, 1.5)), 'head': ('neck', (0, -.01, 1.52), (0, -.03, 1.68))}
    for k, x in (('L', 1), ('R', -1)):
        B.update({'arm' + k: ('chest', (x * .175, .03, 1.36), (x * .295, .015, 1.10)), 'fore' + k: ('arm' + k, (x * .295, .015, 1.10), (x * .378, -.05, .87)), 'hand' + k: ('fore' + k, (x * .378, -.05, .87), (x * .425, -.1, .76)), 'thigh' + k: ('hips', (x * .1, -.01, .87), (x * .145, .005, .48)), 'shin' + k: ('thigh' + k, (x * .145, .005, .48), (x * .172, .06, .1)), 'foot' + k: ('shin' + k, (x * .172, .055, .08), (x * .21, -.1, .02))})
    return {k: (p, np.array(a) * s, np.array(b) * s) for k, (p, a, b) in B.items()}
def weights(V, B):
    """Each point follows its nearest bones, never one from the other side of a gap."""
    names = list(B); D = []
    for n in names:
        p, a, b = B[n]; t = np.clip((V - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); D.append(np.linalg.norm(V - (a + t[:, None] * (b - a)), axis=1) - {'chest': .09, 'hips': .1, 'head': .05}.get(n, .03))
    D = np.stack(D, 1); W = 1 / np.maximum(D, .012) ** 4
    side = np.array([1 if n[-1] == 'L' else -1 if n[-1] == 'R' else 0 for n in names]); W[(np.sign(V[:, :1]) * side[None]) < 0] = 0
    s = V[:, 2].max() / 1.684; arm = np.array([n[:3] in ('arm', 'for', 'han') for n in names]); leg = np.array([n[:3] in ('thi', 'shi', 'foo') for n in names])
    line = np.abs(V[:, 0]) - (.185 + np.maximum(0, 1.24 - V[:, 2] / s) * .40) * s; isarm = (line > 0) & (V[:, 2] > .7 * s) & (V[:, 2] < 1.3 * s); W[np.ix_(isarm, ~arm)] = 0; W[np.ix_(~isarm & (V[:, 2] < 1.22 * s), arm)] = 0; W[np.ix_(V[:, 2] > 1.02 * s, leg)] = 0
    return W / W.sum(1, keepdims=True), isarm
def near(F, n):
    from collections import defaultdict
    a = defaultdict(set)
    for q in F:
        for i in range(len(q)): a[q[i]].add(q[i - 1]); a[q[i - 1]].add(q[i])
    k = max(len(a[i]) for i in range(n)); T = np.array([(list(a[i]) + [i] * k)[:k] for i in range(n)]); return T
def relax(V, T, k, amount=.6, where=None):
    for _ in range(k): U = V[T].mean(1); V = V + (U - V) * (amount if where is None else amount * where[:, None])
    return V
def normals(V, F):
    N = np.zeros_like(V)
    for q in F: n = np.cross(V[q[2]] - V[q[0]], V[q[3 % len(q)]] - V[q[1]]); N[list(q)] += n
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def mesh(V, F, m, name, thin=1., smooth=True):
    used = sorted({i for q in F for i in q}); k = {i: j for j, i in enumerate(used)}
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(V[i]) for i in used], [], [[k[i] for i in q] for q in F]); me.materials.append(mat(m)); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    if thin < 1: d = o.modifiers.new('less', 'DECIMATE'); d.ratio = thin
    return o
def figure(name, body, moves, shirt='shirt', cap=True, lap=.80, size=(1, 1, 1)):
    V, F = load(body); s = V[:, 2].max() / 1.684; B = skeleton(s); W, isarm = weights(V, B); T = near(F, len(V)); Wa = relax(W, T, 5)
    # Smooth away the face and the muscles: these are clothes and a shape.
    R = V / s; face = ((R[:, 2] > 1.44) & (R[:, 1] < -.045)).astype(float); V = relax(V, T, 26, .6, face); r = normals(V, F)
    # The front of the head becomes a plain egg.
    c0 = np.array([0, -.035, 1.56]) * s; rad = np.array([.074, .098, .118]) * s; f = np.clip((R[:, 2] - 1.45) / .03, 0, 1) * np.clip((-.02 - R[:, 1]) / .03, 0, 1); d = (V - c0) / rad; egg = c0 + d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9) * rad; V = V + (egg - V) * (.88 * f)[:, None]; r = normals(V, F)
    # How far down the arm a point lies: 0 at the elbow, 1 at the wrist.
    down = np.zeros(len(V))
    for x in (1, -1): e, w = np.array([x * .295, .015, 1.1]) * s, np.array([x * .378, -.05, .87]) * s; q = V[:, 0] * x > 0; down[q] = ((V[q] - e) @ (w - e)) / ((w - e) @ (w - e))
    foot = R[:, 2] < .105; hand = isarm & (down > .9); U = relax(V, T, 14, .6, ((R[:, 2] < 1.41) & ~hand).astype(float)); n = normals(U, F)
    def crease(P, amp, k=17., stretch=.45):
        return np.array([amp * (abs(mn.noise(Vector((p[0] * k, p[1] * k, p[2] * k / stretch + 3 * math.sin(p[0] * 9))))) - .22 + .5 * mn.noise(Vector((p[0] * k * 2.3, p[1] * k * 2.3, p[2] * k * 1.2)))) for p in P])
    knee = np.exp(-((R[:, 2] - .47) / .09) ** 2) + np.exp(-((R[:, 2] - .16) / .07) ** 2) + .8 * np.exp(-((R[:, 2] - .8) / .06) ** 2); el = np.exp(-(np.linalg.norm(R - np.where(R[:, :1] > 0, 1, -1) * np.array([[.295, 0, 0]]) - np.array([[0, .015, 1.1]]), axis=1) / .1) ** 2) + .7 * np.exp(-((R[:, 2] - 1.0) / .12) ** 2)
    legs = U + n * (.017 + .026 * np.clip((.85 - R[:, 2]) / .6, 0, 1) + crease(R, .024) * (.45 + knee))[:, None]; top = U + n * (.026 + .022 * np.clip((1.16 - R[:, 2]) / .25, 0, 1) * ~isarm + crease(R + 5, .026) * (.45 + el))[:, None]; 
    legs = relax(legs, T, 1, .4); top = relax(top, T, 1, .4)
    # Move everything with the bones.
    M = {}
    for k, (p, a, b) in B.items():
        Q = np.eye(3)
        for ax, deg in moves.get(k, []): Q = Q @ rot(ax, deg)
        if p is None: M[k] = (Q, a - Q @ a + np.array(moves.get('at', (0, 0, 0))))
        else: Rp, t = M[p]; RR = Rp @ Q; M[k] = (RR, Rp @ a + t - RR @ a)
    go = lambda P: sum(Wa[:, i:i + 1] * (P @ M[k][0].T + M[k][1]) for i, k in enumerate(B))
    A = lambda q, f: all(f[i] for i in q)
    def even(P, f, at, ax=2):
        """Give a hem a straight edge."""
        got = np.zeros(len(P), bool); cut = np.zeros(len(P), bool)
        for q in F: (got if A(q, f) else cut)[list(q)] = True
        e = got & cut & (np.abs(R[:, ax] - at) < .05); P = P.copy(); P[e, ax] = at * s; return P
    low = R[:, 2]; ft = (low > lap) & (low < 1.425) & ~isarm; fl = (low < 1.0) & (low > .06) & ~isarm; top = even(top, ft, lap); legs = even(legs, fl, .055); O = [mesh(go(V), [q for q in F if A(q, (isarm & (down > .8)) | (low > 1.36))], 'skin', name, .4), mesh(go(legs), [q for q in F if A(q, fl)], 'denim', name, .55), mesh(go(top), [q for q in F if A(q, ft | (isarm & (down < 1.0)))], shirt, name, .55)]
    for k, x in (('L', 1), ('R', -1)):               # work boots
        t = [prism(rounded(.098, .285, .046), .026, (0, -.045, 0), 'boots', .003), lathe([(0, .02), (.047, .02), (.05, .05), (.044, .1), (.046, .17), (0, .17)], (0, .035, 0), 'boots', 24)]; u = lathe([(0, 0)] + [(math.cos(q), math.sin(q)) for q in np.linspace(0, math.pi / 2, 9)], (0, 0, 0), 'boots', 24); u.data.transform(Matrix.Translation((0, -.05, .02)) @ Matrix.Diagonal((.048, .135, .066, 1)))
        h = join(t + [u], 'boot'); Mk = Matrix([[*M['foot' + k][0][i], M['foot' + k][1][i]] for i in range(3)] + [[0, 0, 0, 1]]); h.data.transform(Mk @ Matrix.Translation((x * .178 * s, .03 * s, 0)) @ Matrix.Rotation(math.radians(x * 14), 4, 'Z') @ Matrix.Scale(s, 4)); O.append(h)
    # Hair, or a cap with a peak.
    H = Matrix([[*M['head'][0][i], M['head'][1][i]] for i in range(3)] + [[0, 0, 0, 1]]); c = np.array([0, -.016, 1.595]) * s; ball = lambda r0, at, m, sq=(1, 1, 1): lathe([(0, -r0 * .25)] + [(r0 * math.cos(t), r0 * math.sin(t)) for t in np.linspace(-.25, math.pi / 2, 12)], at, m, 28)
    h = ball(.1, (0, 0, 0), 'hair'); h.data.transform(H @ Matrix.Translation(c + (0, .012, -.02)) @ Matrix.Rotation(math.radians(-34), 4, 'X') @ Matrix.Diagonal((.89, 1.1, 1.12, 1))); O.append(h)
    if cap:
        h = lathe([(.103, -.012), (.104, 0), (.1, .035), (.08, .07), (.045, .088), (0, .092)], (0, 0, 0), 'canvas', 28); h.data.transform(H @ Matrix.Translation(c + (0, -.004, .018)) @ Matrix.Rotation(math.radians(9), 4, 'X') @ Matrix.Diagonal((.87, 1.09, .9, 1))); O.append(h)
        h = prism(rounded(.14, .1, .045), .003, (0, 0, 0), 'canvas', .001); h.data.transform(H @ Matrix.Translation(c + (0, -.128, .012)) @ Matrix.Rotation(math.radians(14), 4, 'X')); O.append(h)
    else: h = ball(.042, (0, 0, 0), 'hair'); h.data.transform(H @ Matrix.Translation(c + (0, .098, .03))); O.append(h)
    o = join(O, name); o.data.transform(Matrix.Diagonal((*size, 1))); z = np.array([p.co.z for p in o.data.vertices]).min(); o.data.transform(Matrix.Translation((0, 0, -z))); return o
def swing(x, side): return [('Y', x * (1 if side == 'L' else -1))]
down = lambda k, fwd=0, out=20: swing(out, k) + [('X', -fwd)]
def figures():
    a = figure('atPanel', 'male', {'hips': [('Z', 6), ('Y', 2)], 'chest': [('X', 7), ('Z', -8)], 'neck': [('X', 10)], 'head': [('X', 8)], 'armR': down('R', 42, 16), 'foreR': [('X', -72), ('Z', 14)], 'handR': [('X', 12)], 'armL': down('L', 4, 17), 'foreL': [('X', -26)], 'thighL': [('Y', 4), ('X', -5)], 'shinL': [('X', 9)], 'thighR': [('Y', -2)]}, 'coat', False, .76, (.9, .93, .955))
    b = figure('atMill', 'male', {'hips': [('X', 4)], 'chest': [('X', 15), ('Z', 10)], 'neck': [('X', 12)], 'head': [('X', 12)], 'armR': down('R', 92, 26), 'foreR': [('X', -34)], 'armL': down('L', 38, 12), 'foreL': [('X', -50), ('Z', -10)], 'thighL': [('X', -13)], 'shinL': [('X', 12)], 'thighR': [('X', 10), ('Y', -3)], 'shinR': [('X', 6)]}, 'shirt')
    walk = lambda f, g: {'hips': [('X', 3), ('Z', f * 6)], 'chest': [('X', 3), ('Z', -f * 11)], 'thighL': [('X', -27 * f), ('Y', 3)], 'shinL': [('X', 6 if f > 0 else 34)], 'footL': [('X', -8 if f > 0 else 16)], 'thighR': [('X', 22 * f), ('Y', -3)], 'shinR': [('X', 26 if f > 0 else 5)], 'footR': [('X', 18 if f > 0 else -8)], 'armL': down('L', -24 * f, 17), 'foreL': [('X', -16 - g)], 'armR': down('R', 26 * f, 17), 'foreR': [('X', -26 - g)]}
    c = figure('walkA', 'male', walk(1, 0), 'canvas'); d = figure('walkB', 'male', walk(-.8, 14), 'shirt', False, .78, (.91, .94, .965))
    return [a, b, c, d]

def hand():
    """The right hand on a 116 x 92 mm block. Origin: the middle of the block's underside."""
    V, F = load('grip'); V = V.astype('f8'); T = near(F, len(V)); keep = V[:, 2] < .139; F = [q for q in F if all(keep[i] for i in q)]
    P = np.stack([V[:, 0], -V[:, 2], V[:, 1] + .0185], 1); a = mesh(P, F, 'skin', 'hand')
    # A work shirt sleeve, pushed up a little, running back to the elbow.
    A, B = np.array([.017, -.105, .078]), np.array([.10, -.60, .16]); ax = (B - A) / np.linalg.norm(B - A); u = np.cross(ax, (0, 0, 1)); u /= np.linalg.norm(u); w = np.cross(u, ax); rows, n = 74, 56; vs = []
    for i in range(rows):
        t = i / (rows - 1); r = .039 + .024 * t ** .8; cuff = 1 if t < .085 else 0
        for j in range(n):
            th = math.tau * j / n; c = A + ax * (t * .5) + np.array([0, 0, -.012 * math.sin(math.pi * t)]); k = .0062 * (abs(mn.noise(Vector((math.cos(th) * 1.3, math.sin(th) * 1.3, t * 15 + .8 * math.sin(th))))) * 2 - .5) * min(1, max(0, t - .07) * 14) + .003 * mn.noise(Vector((math.cos(th) * 3, math.sin(th) * 3, t * 34)))
            vs.append(c + (u * math.cos(th) * 1.08 + w * math.sin(th) * .95) * (r + k + cuff * .0032))
    b = mesh(np.array(vs), [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(rows - 1) for j in range(n)], 'sleeve', 'sleeve')
    s = b.modifiers.new('thick', 'SOLIDIFY'); s.thickness = .0022; s.offset = -1
    return join([a, b], 'hand')

def jackets():
    """Cloth hung by its collar. Hook at the origin, wall on +Y."""
    out = []
    for name, m, hem, turn, seed in (('coatA', 'coat', .72, 8, 1), ('coatB', 'canvas', .82, -20, 2)):
        V, F = load('male'); B = skeleton(1.); W, isarm = weights(V, B); T = near(F, len(V)); W = relax(W, T, 5); U = relax(V, T, 14); n = normals(U, F); U = U + n * .032
        M = {}
        mv = {'armL': down('L', 6, 24), 'armR': down('R', 2, 24)}
        for k, (p, a, b) in B.items():
            Q = np.eye(3)
            for ax, deg in mv.get(k, []): Q = Q @ rot(ax, deg)
            if p is None: M[k] = (Q, a - Q @ a)
            else: Rp, t = M[p]; RR = Rp @ Q; M[k] = (RR, Rp @ a + t - RR @ a)
        P = sum(W[:, i:i + 1] * (U @ M[k][0].T + M[k][1]) for i, k in enumerate(B)); z = V[:, 2]; body = ~isarm & (z > hem) & (z < 1.45); arm = isarm & (z > .905); ok = body | arm
        G = [q for q in F if all(ok[i] for i in q) and not all(abs(V[i, 0]) < .022 and V[i, 1] < -.02 for i in q)]
        P = P - (0, .1, 1.45); P = P @ rot('Z', turn).T
        o = mesh(P, G, m, name); c = np.array([v.co for v in o.data.vertices]); pin = o.vertex_groups.new(name='pin'); top = np.where((c[:, 2] > c[:, 2].max() - .035) & (np.hypot(c[:, 0], c[:, 1] - c[c[:, 2] > c[:, 2].max() - .035][:, 1].max()) < .045))[0]; pin.add([int(i) for i in top], 1, 'REPLACE'); hook = c[top].mean(0)
        wall = box((3, .1, 3), (hook[0], hook[1] + .085, 0), 'dark', 0); wall.modifiers.new('hit', 'COLLISION'); wall.collision.thickness_outer = .004
        cl = o.modifiers.new('cloth', 'CLOTH'); st = cl.settings; st.quality = 7; st.mass = .45; st.tension_stiffness = st.compression_stiffness = 18; st.shear_stiffness = 8; st.bending_stiffness = .9; st.air_damping = 2; st.vertex_group_mass = 'pin'; cl.collision_settings.use_self_collision = True; cl.collision_settings.self_distance_min = .004; cl.collision_settings.distance_min = .004; cl.point_cache.frame_end = 95
        sc = bpy.context.scene; sc.frame_end = 95
        for i in range(1, 96): sc.frame_set(i)
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(q); bpy.data.objects.remove(o); bpy.data.objects.remove(wall)
        q.name = name; q.data.transform(Matrix.Translation(Vector(-hook))); sd = q.modifiers.new('fine', 'SUBSURF'); sd.levels = sd.render_levels = 1; s = q.modifiers.new('thick', 'SOLIDIFY'); s.thickness = .004; s.offset = 1; d = q.modifiers.new('less', 'DECIMATE'); d.ratio = .3; apply([q]); me = q.data; me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); print(name, 'box', [round(x, 2) for x in q.dimensions], len(me.polygons)); out.append(q)
    return out

if __name__ == '__main__' and len(sys.argv) > 1:
    k = sys.argv[1]
    if k == 'export':
        L = figures() + [hand()] + jackets()
        # A light copy of the finished part, for the stack of twenty.
        old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/part.glb')); o = [q for q in bpy.data.objects if q not in old and q.name.startswith('mount')][0]
        me = o.data.copy(); q = bpy.data.objects.new('mountLow', me); bpy.context.collection.objects.link(q); q.data.transform(o.matrix_world); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); d = q.modifiers.new('less', 'DECIMATE'); d.ratio = .085; d.use_collapse_triangulate = True; apply([q]); w = q.modifiers.new('n', 'WEIGHTED_NORMAL'); me = q.data; me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=.6); print('mountLow', len(me.polygons))
        export(sys.argv[2], L + [q]); sys.exit()
    L = figures() if k == 'figures' else [hand()] + jackets(); box((9, 5, .02), (1, 0, -.01), 'concrete', 0); box((9, .1, 3), (1, 1.6, 1.5), 'wall', 0); sky(power=5, color=(.4, .5, .65)); area((2, 2), (3, -1, 3.4), (30, 40, 0), 260, (1, .85, .65))
    for i, o in enumerate(L): o.location = (-1.6 + i * .85, 0, 0) if k == 'figures' else (0, 0, 1) if not i else (.4 + i * .6, 1.4, 1.6)
    if k == 'figures': shot(sys.argv[2] + '1.png', (.0, -5.4, 1.5), (-.3, 0, .95), 45, (900, 560), 12, exposure=-.5); shot(sys.argv[2] + '2.png', (-1.2, 1.4, 1.5), (-.3, 0, .95), 16, (900, 560), 12, exposure=-.5)
    else: box((.116, .092, .037), (0, 0, 1.0185), 'alu', .0008); shot(sys.argv[2] + '3.png', (-.25, -.62, 1.4), (.02, -.05, 1.03), 50, (700, 560), 16, exposure=-.5); shot(sys.argv[2] + '4.png', (1.3, -.6, 1.4), (1.3, 1.4, 1.25), 45, (700, 560), 16, exposure=-.5)
