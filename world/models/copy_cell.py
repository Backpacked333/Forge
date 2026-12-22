"""The cell in pieces, for "A factory that makes factories".

The outside is the very same cell as models/cell.py: its builders run here with
node() swapped out, so every primitive stays a piece of its own. What is inside a
closed machine (beds, columns, rails, screws, motors, bearings, drives) is added here.
Writes copy-cell.glb: two meshes, `mill` (stands three times) and `rest`; each point
carries its piece number in the first UV. copy-cell.json lists, for every piece: what it
is made of, its row in src/sim/copy.js, its box, its own way out and when it leaves."""
import sys, json, subprocess
sys.argv = ['copy']; import cell as C
from kit import *
TMP = '/tmp/claude-0/s/183803141104/scratchpad/copy/'; P = []; rnd = np.random.default_rng(3)
XP, XN, YP, YN = C.XP, C.XN, C.YP, C.YN; O0 = Vector((0, 0, 0))
class Piece: pass
def put(o, grp, key=None, d=None, t=None, at=O0):
    if o is None: return
    q = Piece(); q.o, q.grp, q.key, q.d, q.t, q.at = o, grp, key, d, t, Vector(at); P.append(q); return q
def node(name, objs, pivot=(0, 0, 0), parent=None):
    o = bpy.data.objects.new('N' + name, None); bpy.context.collection.objects.link(o); C.nodes[name] = o; C.world[name] = Vector(pivot)
    if name in ('mill_chips', 'snapped', 'mill_stub', 'link', 'bin_chips', 'needle'): return o
    off = Vector((-C.VISE, 0, 1.50)) if name in ('mill_head', 'mill_tool') else O0
    for q in objs or []: put(q, name, at=off)
    return o
C.node = node
for f in (C.mill, C.robot, C.rail, C.station, C.air, C.fence): f()
P = [q for q in P if not (q.grp == 'rail' and q.o.dimensions.x > 11 and q.o.data.materials[0].name.startswith(('bright',)))]
for q in P: # the ring main comes in lengths
    if q.grp == 'air' and q.o.dimensions.x > 11: q.key = 'skip'
P = [q for q in P if q.key != 'skip']

# What nobody sees ----------------------------------------------------------------
Z = Vector((0, 0, 1)); mill = lambda o, key, d, t: put(o, 'in', key, Vector(d), t)
def plate(pts, h, at, rot, m='alu', holes=()): return prism(pts, h, at, m, .0015, 2, rot, 'plate', holes)
hole = lambda x, y, r, n=16: [(x + r*math.cos(a), y + r*math.sin(a)) for a in np.linspace(0, math.tau, n, endpoint=False)]
def motor(at, axis, L=.2, r=.055, d=(0, 0, 0), t=.5, key='motor'):
    """A motor in the two halves you would see on a shelf, with a plug."""
    a = Vector(axis); rot = a.to_track_quat('Z', 'Y').to_euler(); rot = [math.degrees(v) for v in rot]; at = Vector(at)
    mill(cyl(r, L, at, 'dark', .005, 32, rot), key, Vector(d) + a*.0, t); mill(cyl(r*1.02, .045, at + a*L, 'charcoal', .006, 32, rot), key, Vector(d) + a*.14, t - .03)
    mill(ring(.4*r, r*.8, .012, at - a*.013, 'copper', .002, 32, rot), key, Vector(d) - a*.10, t + .03)
def rail(a, b, up, d, t, blocks=2):
    a, b = Vector(a), Vector(b); v = b - a; L = v.length; m = (a + b)/2; s = [.03, .03, .03]; i = max(range(3), key=lambda k: abs(v[k])); s[i] = L; up = Vector(up)
    mill(box(s, m, 'bright', .003, 2), 'rail', d, t)
    for k in range(blocks):
        s2 = [.085, .085, .085]; s2[i] = .13; j = max(range(3), key=lambda q: abs(up[q])); s2[j] = .05
        mill(box(s2, a + v*(.3 + .4*k) + up*.022, 'steel', .005, 3), 'rail', Vector(d) + up*.13, t - .02)
def screwbar(a, b, d, t):
    a, b = Vector(a), Vector(b); v = b - a; L = v.length; rot = [math.degrees(q) for q in v.to_track_quat('Z', 'Y').to_euler()]; n = int(L/.02)
    prof = [(0, 0), (.011, 0), (.011, .04)] + [p for i in range(n - 5) for p in ((.0125, .05 + i*.02), (.0165, .056 + i*.02), (.0165, .062 + i*.02), (.0125, .068 + i*.02))] + [(.011, L - .03), (.011, L), (0, L)]
    mill(lathe(prof, a, 'bright', 18, rot, smooth=30), 'rail', d, t); mill(cyl(.034, .09, a + v*.45, 'steel', .003, 28, rot), 'rail', Vector(d) + Vector((0, 0, .0)) + v.normalized()*.18, t - .02)
    for e, s in ((a + v*.03, -1), (a + v*.94, 1)): mill(ring(.013, .036, .022, e, 'gold', .002, 32, rot), 'bearing', Vector(d) + v.normalized()*s*.16, t - .03)
def bracket(at, rot, d, t, k=0):
    sh = [[(-.05, -.035), (.05, -.035), (.05, .035), (-.05, .035)], [(-.05, -.05), (.05, -.05), (.05, -.012), (-.012, .05), (-.05, .05)], [(-.07, -.022), (.07, -.022), (.07, .022), (.03, .03), (-.03, .03), (-.07, .022)]][k % 3]
    hs = [[hole(-.032, 0, .007), hole(.032, 0, .007), hole(0, 0, .014, 24)], [hole(-.032, .03, .006), hole(.03, -.032, .006), hole(-.03, -.03, .006), hole(-.012, -.012, .009, 20)], [hole(-.052, 0, .007), hole(.052, 0, .007), hole(0, .004, .012, 24)]][k % 3]
    mill(plate(sh, .014, at, rot, 'machined', hs), 'bracket', d, t)
# Bed: a ribbed casting. Column: a gate-shaped one. Saddle between them.
for q in [box((1.72, 1.86, .10), (0, .66, .43), 'cast', .012, 3)]: mill(q, 'cast', (0, .0, .42), .93)
for i, x in enumerate((-.7, -.35, 0, .35, .7)): mill(box((.05, 1.7, .22), (x, .66, .27), 'cast', .01, 2), 'cast', (0, 0, .30), .97)
mill(face_ := prism(rounded(1.62, 1.75, .05, 4, 0, 1.36), .30, (0, 1.50, 0), 'cast', .014, 3, (90, 0, 0), 'column', [rounded(.86, .98, .09, 6, 0, 1.36)]), 'cast', (0, 1.05, .62), .86)
mill(prism(rounded(.60, .95, .04, 4, 0, 1.55), .13, (0, .98, 0), 'cast', .01, 3, (90, 0, 0), 'saddle', [rounded(.3, .36, .05, 5, 0, 1.62)]), 'cast', (0, .52, .86), .66)
mill(box((.36, .16, .7), (0, .73, 1.72), 'cast', .012, 3), 'cast', (0, .22, 1.02), .58)
for z in (1.02, 1.98): rail((-.74, 1.17, z), (.74, 1.17, z), (0, -1, 0), (0, .86, .74), .78)
screwbar((-.7, 1.14, 1.5), (.7, 1.14, 1.5), (0, .78, .74), .72); motor((.72, 1.14, 1.5), (1, 0, 0), .16, .05, (.34, .78, .74), .68)
for x in (-.2, .2): rail((x, .84, 1.12), (x, .84, 1.98), (0, -1, 0), (0, .40, .92), .62)
screwbar((0, .82, 1.1), (0, .82, 1.95), (0, .36, .92), .60); motor((0, .82, 1.98), (0, 0, 1), .2, .055, (0, .36, 1.22), .52)
for x in (-.5, .5): rail((x, -.1, .497), (x, 1.05, .497), (0, 0, 1), (0, 0, .52), .90)
screwbar((0, -.1, .5), (0, 1.0, .5), (0, 0, .52), .88); motor((0, 1.06, .5), (0, 1, 0), .18, .05, (0, .24, .52), .84)
# Table drive, spindle inside, drawbar.
mill(ring(.07, .125, .03, (0, 0, .93), 'bright', .003, 56), 'bearing', (0, 0, .44), .67); mill(ring(.04, .10, .05, (0, 0, .90), 'copper', .003, 48), 'motor', (0, 0, .30), .70)
for s in (-1, 1): mill(ring(.03, .058, .022, (s*.30, 0, 1.065), 'gold', .002, 40, XP), 'bearing', (s*.40, 0, .35), .62)
motor((-.36, 0, .72), (-1, 0, 0), .12, .06, (-.42, 0, .22), .60)
for i, z in enumerate((1.60, 1.645, 1.74, 1.80)): mill(ring(.030, .056, .020, (-.115, 0, z), 'gold', .002, 48), 'bearing', (0, -.0, 1.12 + i*.085), .47 - i*.01)
mill(ring(.045, .07, .09, (-.115, 0, 1.83), 'copper', .003, 48), 'motor', (0, 0, 1.46), .43); mill(cyl(.014, .3, (-.115, 0, 1.62), 'bright', .003, 24), 'spindle', (.0, -.16, 1.40), .44)
# Belts and pulleys, scales, pumps, valve block.
for x, r in ((.30, .05), (.52, .03)): mill(lathe([(.012, 0), (r, 0), (r, .004), (r - .004, .006), (r - .004, .026), (r, .028), (r, .032), (.012, .032)], (x, 1.56, .72), 'alu', 36, YP, close=True), 'bracket', (0, 1.22, .28), .55)
b = tube([(.30 + .05*math.cos(a), 1.576, .72 + .05*math.sin(a)) for a in np.linspace(math.pi/2, 1.5*math.pi, 9)] + [(.52 + .03*math.cos(a), 1.576, .72 + .03*math.sin(a)) for a in np.linspace(-math.pi/2, math.pi/2, 9)] + [(.30, 1.576, .77)], .005, 'rubber', 6, smooth=2); mill(b, 'bearing', (0, 1.42, .28), .5)
for a, s in (((-.34, .86, 1.55), (.02, .012, .8)), ((0, 1.17, 1.24), (1.2, .012, .02)), ((.62, .5, .50), (.02, 1.0, .012))): mill(box(s, a, 'gold', .002, 1), 'sensor', (0, .5, .82) if a[2] > .6 else (.12, 0, .62), .56); mill(box((.05, .03, .06), Vector(a) + Vector((0, -.03, .1)), 'dark', .004, 2), 'sensor', (0, .40, .88) if a[2] > .6 else (.12, 0, .74), .54)
for x in (-.35, .12):
    mill(cyl(.07, .22, (x, 1.95, .45), 'charcoal', .008, 32), 'fluid', (0, 1.45, .42), .36); mill(cyl(.06, .2, (x, 1.95, .67), 'dark', .008, 32), 'motor', (0, 1.45, .62), .33); mill(ring(.02, .034, .05, (x + .09, 1.95, .5), 'brass', .002, 24, XP), 'fluid', (.12, 1.45, .42), .34)
mill(box((.26, .07, .09), (.42, 1.45, 1.6), 'alu', .004, 2), 'bracket', (.12, 1.35, .72), .42)
for i in range(5): mill(cyl(.017, .07, (.32 + i*.05, 1.45, 1.645), 'dark', .003, 20), 'fluid', (.12, 1.35, .90), .38); mill(lathe([(0, 0), (.011, 0), (.011, .012), (.007, .014), (.007, .03), (0, .03)], (.32 + i*.05, 1.414, 1.6), 'brass', 12, YN), 'fluid', (.12, 1.18, .72), .39)
# The cabinet's insides: a plate, six drives, a supply, boards, plugs.
CD = Vector((0, 1.55, .38)); mill(box((1.04, .006, 1.7), (-.38, 1.95, 1.2), 'steel', .002, 1), 'bracket', CD + Vector((0, .0, 0)), .44)
for i in range(6):
    x = -.80 + i*.125; mill(box((.10, .16, .34), (x, 1.86, 1.72), 'dark', .005, 2), 'control', CD - Vector((0, .30, 0)), .37 + i*.006); mill(box((.09, .006, .3), (x, 1.777, 1.72), 'charcoal', .003, 1), 'control', CD - Vector((0, .46, 0)), .34 + i*.006)
    mill(box((.03, .008, .05), (x + .02, 1.771, 1.83), 'teal', .002, 1), 'control', CD - Vector((0, .54, 0)), .33 + i*.006); mill(box((.07, .03, .03), (x, 1.77, 1.58), 'teal', .002, 1), 'control', CD - Vector((0, .52, .05)), .33 + i*.006)
mill(box((.26, .16, .2), (-.72, 1.86, 1.34), 'copper', .02, 3), 'control', CD - Vector((0, .30, 0)), .4); mill(box((.27, .18, .05), (-.72, 1.86, 1.34), 'charcoal', .004, 2), 'control', CD - Vector((0, .30, -.2)), .39)
for i in range(3):
    z = 1.02 - i*.19; mill(box((.34, .008, .16), (-.62, 1.90, z), 'teal', .001, 1), 'control', CD - Vector((0, .24, 0)), .40 + i*.01)
    for k in range(4): mill(box((.05 - .008*k, .012, .05 - .006*k), (-.74 + k*.085, 1.889, z + .02*(k % 2)), 'dark', .001, 1), 'control', CD - Vector((0, .40, 0)), .38 + i*.01)
for i in range(8): mill(box((.028, .07, .08), (-.26 + i*.034, 1.89, 1.34), ('white', 'charcoal')[i % 2], .002, 1), 'control', CD - Vector((0, .26 + .02*i, 0)), .39)
mill(box((.5, .05, .04), (-.12, 1.91, .95), 'charcoal', .003, 1), 'control', CD - Vector((0, .22, 0)), .42)
for i in range(3): mill(cyl(.035, .10, (-.24 + i*.09, 1.88, .62), 'blue', .006, 24), 'control', CD - Vector((0, .24, 0)), .4)
mill(ring(.05, .085, .03, (-.05, 1.72, 1.9), 'dark', .003, 40, YN), 'motor', CD - Vector((0, .36, -.1)), .34)
# Brackets: the pieces a cell like this makes best.
for i, (at, rot, d) in enumerate((((.60, 1.10, 1.62), (90, 0, 0), (.24, .70, .80)), ((.60, 1.10, 1.36), (90, 0, 0), (.24, .70, .66)), ((-.60, 1.10, 1.5), (90, 0, 0), (-.24, .70, .74)), ((.14, .80, 2.02), (0, 0, 0), (.16, .36, 1.10)), ((-.14, .80, 2.02), (0, 0, 0), (-.16, .36, 1.10)), ((.12, 1.04, .56), (0, 0, 0), (.14, .16, .62)), ((-.12, 1.04, .56), (0, 0, 0), (-.14, .16, .62)), ((-.36, 1.0, 1.9), (90, 0, 0), (-.2, .30, .96)), ((.36, 1.0, 1.9), (90, 0, 0), (.2, .30, .96)), ((-.36, 1.0, 1.24), (90, 0, 0), (-.2, .30, .80)), ((.36, 1.0, 1.24), (90, 0, 0), (.2, .30, .80)), ((.78, 1.62, 1.9), (90, 0, 0), (.18, 1.3, .7)), ((.78, 1.62, 1.3), (90, 0, 0), (.18, 1.3, .5)), ((-.78, 1.62, .9), (90, 0, 0), (-.18, 1.2, .4)))): bracket(at, rot, d, .5 + .012*i, i)

# Beside the mills: guide rails in lengths, the ring main in lengths, the robot's cabinet, air.
rest = lambda o, g, key, d, t: put(o, g, key, Vector(d), t)
for y in (-.24, .24):
    for i in range(3): rest(box((4.02, .034, .030), (-6.2 + 2.02 + i*4.03, y, .235), 'bright', .004, 2), 'rail', 'track', (0, .0, .34), .44 + .02*i)
for i in range(4): rest(tube([(-6.9 + i*3.125, 1.28, 3.02), (-6.9 + i*3.125 + 1.5, 1.28, 3.02), (-6.9 + (i + 1)*3.125 - .03, 1.28, 3.02)], .021, 'alu', 14), 'air', 'air', ((i - 1.5)*.25, 0, 0), .1 + .01*i)
for i in range(3): rest(ring(.021, .03, .06, (-6.9 + (i + 1)*3.125 - .045, 1.28, 3.02), 'charcoal', .003, 24, XP), 'air', 'air', ((i - 1)*.25, 0, .16), .08)
cx, cy = 3.9, 2.3; rest(box((.7, .02, 1.3), (cx, cy - .24, .82), 'charcoal', .006, 2), 'ctl', 'skin', (0, -.55, 0), .14); rest(box((.7, .02, 1.3), (cx, cy + .24, .82), 'charcoal', .006, 2), 'ctl', 'skin', (0, .35, 0), .16)
for s in (-1, 1): rest(box((.02, .46, 1.3), (cx + s*.34, cy, .82), 'charcoal', .006, 2), 'ctl', 'skin', (s*.4, 0, 0), .18)
rest(box((.7, .5, .02), (cx, cy, 1.48), 'charcoal', .006, 2), 'ctl', 'skin', (0, 0, .42), .12); rest(box((.7, .5, .1), (cx, cy, .12), 'cast', .006, 2), 'ctl', 'skin', (0, 0, 0), .3)
for i in range(6): rest(box((.085, .22, .3), (cx - .26 + i*.103, cy + .05, 1.2), 'dark', .005, 2), 'ctl', 'drive', (0, -.05, .12), .22 + i*.01); rest(box((.03, .006, .05), (cx - .26 + i*.103, cy - .063, 1.28), 'teal', .001, 1), 'ctl', 'drive', (0, -.22, .12), .2 + i*.01)
for i in range(2): rest(box((.5, .3, .008), (cx, cy, .62 + i*.16), 'teal', .001, 1), 'ctl', 'drive', (0, -.0, .06*i), .28); [rest(box((.06, .06, .014), (cx - .18 + k*.12, cy - .05 + .08*(k % 2), .632 + i*.16), 'dark', .001, 1), 'ctl', 'drive', (0, 0, .07 + .06*i), .26) for k in range(4)]
rest(box((.24, .2, .2), (cx - .12, cy, .32), 'copper', .02, 3), 'ctl', 'drive', (0, -.0, -.02), .28); rest(box((.12, .10, .18), (cx + .16, cy, .32), 'charcoal', .006, 2), 'ctl', 'safety', (0, -.1, -.02), .27); rest(box((.09, .02, .13), (cx + .2, cy - .262, 1.2), 'yellow', .004, 2), 'ctl', 'safety', (0, -.75, 0), .1); rest(lathe([(0, 0), (.02, 0), (.022, .01), (.018, .024), (0, .026)], (cx + .2, cy - .272, 1.22), 'red', 28, YN), 'ctl', 'safety', (0, -.92, 0), .08)
ax, ay = 5.4, 2.5; rest(lathe([(0, 0), (.12, .015), (.2, .07), (.21, .12), (.21, .98), (.2, 1.03), (.12, 1.085), (0, 1.1)], (ax - .55, ay, .44), 'blue', 48, XP), 'comp', 'air', (0, 0, .16), .3)
for s in (-1, 1): rest(box((.04, .3, .24), (ax + s*.38, ay, .13), 'charcoal', .004, 2), 'comp', 'fence', (0, 0, 0), .34)
rest(box((.7, .3, .02), (ax, ay, .67), 'charcoal', .004, 2), 'comp', 'fence', (0, 0, .30), .26); rest(cyl(.11, .3, (ax - .33, ay, .80), 'blue', .01, 36, XP), 'comp', 'motor', (-.1, 0, .46), .2); rest(cyl(.09, .04, (ax - .37, ay, .80), 'dark', .006, 32, XP), 'comp', 'motor', (-.26, 0, .46), .18)
rest(box((.2, .22, .26), (ax + .2, ay, .81), 'cast', .02, 3), 'comp', 'air', (.1, 0, .46), .2); rest(cyl(.05, .16, (ax + .2, ay, .94), 'cast', .006, 28), 'comp', 'air', (.1, 0, .66), .17); rest(ring(.03, .08, .03, (ax + .0, ay, .80), 'rubber', .004, 32, XP), 'comp', 'bearing', (.0, 0, .46), .19)
for i in range(6): rest(ring(.05, .07, .006, (ax + .2, ay, .96 + i*.02), 'alu', .001, 32), 'comp', 'air', (.1, 0, .70 + i*.03), .15)

# Sort every piece: its row, its way out, its turn. ------------------------------------
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
MILL = {'mill', 'mill_stop', 'mill_sign', 'mill_doorL', 'mill_doorR', 'mill_glassL', 'mill_glassR', 'mill_room', 'mill_lamp', 'mill_head', 'mill_tool', 'jaw1f', 'jaw1b', 'jaw2f', 'jaw2b', 'in'}
for q in P:
    e = q.o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(e); M = Matrix.Translation(q.at) @ q.o.matrix_world; me.transform(M); q.me = me; q.m = q.o.data.materials[0].name.split('.')[0]; q.name = q.o.name.split('.')[0]
    v = np.empty(len(me.vertices)*3, 'f4'); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); q.lo, q.hi = v.min(0), v.max(0); q.c = Vector((q.lo + q.hi)/2); q.s = Vector(q.hi - q.lo); q.ax = (M.to_3x3() @ Z).normalized(); q.part = 0 if q.grp in MILL else 1; q.vol = max(q.s[0], .002)*max(q.s[1], .002)*max(q.s[2], .002); q.glue = None
V = lambda *a: Vector(a); sg = lambda x: 1 if x > 0 else -1
def sort_mill(q):
    c, s, m, n, g = q.c, q.s, q.m, q.name, q.grp; x, y, z = c; e = sg(x)
    if g == 'in': return q.key, q.d, q.t
    if g == 'mill_stop': return 'safety', V(.45, -2.0, 0), .05
    if g in ('mill_sign',): return 'glass', V(0, -1.35, .12), .14
    if g.startswith('mill_glass'): return 'glass', V(e*.25, -1.28, 0), .20
    if g.startswith('mill_door'):
        if n == 'screw': return 'screw', V(e*.25, -2.15, 0), .10
        if m == 'rubber': return 'bearing', V(e*.25, -1.42 if y > -.70 else -1.78, 0), .16
        if m == 'steel': return 'skin' if n == 'box' else 'bracket', V(e*.25, -1.98, 0), .12
        return 'skin', V(e*.25, -1.60, 0), .18
    if g == 'mill_lamp': return 'glass', V(0, -.42, .95) if s.x > .3 else V(e*.12, -.72, .1), .36
    if g == 'mill_tool': return 'cutter', V(0, 0, 1.0 if m == 'ground' else .84), .5 if m == 'ground' else .48
    if g == 'mill_head':
        if n == 'screw': return 'screw', V(0, -.5, 1.38), .38
        if m == 'brass': return 'fluid', V(x*1.2 + .14, y*2, 1.06), .46
        if m == 'rubber': return 'fluid', V(.22, .42, 1.36), .42
        if m == 'ground': return 'spindle', V(0, 0, 1.08), .49
        if m == 'charcoal': return 'skin', V(0, -.32, 1.38), .40
        return 'skin', V(0, .30, 1.36), .42
    if g.startswith('jaw'):
        e = sg(y); 
        if n == 'screw': return 'screw', V(0, e*.13, 1.22), .52
        return 'jaw', V(0, e*.13, 1.05), .54
    if g == 'mill_room':
        if n == 'screw':
            if abs(x) > .56: return 'screw', V(e*.10, .16, .0), .40
            if abs(x) > .33: return 'screw', V(e*.74, 0, .35), .58
            return 'screw', V(0, 0, 1.12 if z > 1.045 else .98), .55
        if z > 2.0: return 'skin', V(0, -.2 if s.x < .8 else 0, 1.0), .35
        if m == 'carbide': return 'cutter', V(.28, -.1, .95), .40
        if m == 'ground' and x < -.45: return 'cutter', V(.12, -.1, .95), .42
        if x < -.5 and s.x < .04 and 1.4 < z < 2 and .0 < y < .4: return 'bracket', V(.02 if m == 'steel' else -.12, -.1, .95), .45
        if m == 'rubber': return 'fluid', V(e*.05, -.34, .25), .38
        if x < -.29 and .1 < y < .25 and z < 1.3: return 'sensor' if m in ('bright', 'dark') else 'bracket', V(-.16, .06, .62 + (z - 1)*.6), .47
        if n == 'pad': return 'jaw', V(0, 0, 1.24), .53
        if abs(x) < .24 and z > 1.03: return ('screw' if m == 'oxide' else 'jaw'), V(0, -.2 if m == 'bright' else 0, .92 if m != 'steel' or s.z > .011 else .99), .56
        if m == 'ground' and abs(x) < .1 and z > 1.0 : return 'jaw', V(0, 0, .76), .59
        if m == 'oxide': return 'bracket', V(0, 0, .66), .61
        if m == 'ground' and abs(x) < .1: return 'bearing', V(0, 0, .55), .63
        if m == 'cast' and abs(x) < .1: return 'table', V(0, 0, .36), .69
        if n == 'cyl' and abs(x) > .28: return 'bearing', V(e*(.42 if m == 'cast' else .56), 0, .35), .60
        if m == 'paint' and abs(x) > .15: return 'table', V(e*(.20 if abs(x) < .4 else .30), 0, .35 if z > .95 else .22), .72
        if m == 'steel' and s.x > .8 and y > .4 or m == 'bright' and y > .4: k = (z - .58)/.152; return 'skin', V(0, .16 + .018*k, .18 + .05*k), .44 - .008*k
        if abs(x) > .5 and s.y > .8: return 'skin', V(e*.20, 0, 0), .46
        if abs(x) > .5 and s.x < .02: return 'bracket', V(e*.13, 0, 0), .43
        if y < -.4: return 'skin', V(e*.12 if abs(x) > .3 else 0, -.70, .0), .33
        if s.y > .8: return 'skin', V(e*.06 if abs(x) > .3 else 0, 0, .05), .48
        return 'skin', V(e*.05, .20, 0), .45
    # The body.
    if y < -.77 and x > .5: # pendant
        if n == 'tube' or n == 'cyl': return 'bracket', V(.45, -1.0, .30), .12
        if n == 'face' and s.z > .5: return 'skin', V(.45, -1.45, 0), .10
        if m == 'screen': return 'glass', V(.45, -1.85, 0), .06
        return 'control', V(.45, -1.66 if n == 'face' else -1.80, 0), .08 if n == 'face' else .065 + rnd.random()*.02
    if n == 'tube' and m == 'charcoal': return 'bracket', V(.45, -.95, .45), .13
    if y < -.45 and z < 2.42 and abs(x) < 1.0 and not (s.y > .9):
        if n == 'screw': return 'screw', V(0, -1.42, .06), .17
        if n == 'side': return 'skin', V(e*.34 if abs(x) > .4 else 0, -.95, .30 if z > 2.2 and abs(x) < .4 else 0), .27
        if s.z > 1: return 'skin', V(e*.34, -1.12, 0), .24
        return ('bracket' if m == 'steel' else 'skin'), V(0, -1.26 if m != 'steel' else -1.40, 0), .20
    if z > 2.36:
        if n == 'lathe' and m == 'steel' and s.x < .06 and abs(x) > .8: return 'bracket', V(0, 0, 1.92), .17
        if s.y > 1.5: return 'skin', V(0, 0, 1.62), .32
        if abs(x) < .3: return 'skin', V(0, -.0 if y > 0 else (-.34 if m == 'charcoal' else -.5), 1.95), .22 if y > 0 else .18
        if x < -.4:
            if s.z > .3 and n == 'lathe': return 'skin', V(0, 0, 1.95), .24
            if n == 'tube': return 'skin', V(0, .25, 2.45), .13
            if n == 'ring': return 'bracket', V(0, .25 + (y - 1.2)*.5, 2.75), .10
            return 'bracket', V(0, -.0, 2.12), .16
        if x > .4 and s.z > .2: return 'motor', V(0, 0, 1.92), .24
        if n == 'ring': return 'motor', V(0, 0, 2.16), .16
        if n == 'box': return 'bracket', V(0, 0, 2.28), .14
        return 'skin', V(0, 0, 2.0), .2
    if y > 1.68 and s.z > .3 and abs(x) < .9:
        if s.z > 1.5: return 'skin', V(0, 1.95, .38), .30
        if m == 'charcoal': return 'fluid', V(.55, 1.55, .10), .32
        return 'skin', V(0, 1.45, .10), .5
    if n == 'tube' and abs(x) > .85: return 'control', V(e*1.05, .1, .1), .15
    if abs(x) > .95:
        if n in ('cyl', 'screw'): return 'screw', V(e*1.0, 0, 0), .14
        if m == 'dark' and s.y > 1.5: return 'skin', V(e*.38, 0, 0), .34
        if m == 'charcoal' and s.z < .1: return 'skin', V(e*.92, 0, 0), .19
        if m == 'charcoal' or m == 'dark': return 'skin', V(e*.80, 0, 0), .21
        return 'skin', V(e*.62, 0, 0), .26
    if z < .2:
        if s.y > 1.5: return 'cast', V(0, 0, .16), .985
        return 'bracket', V(0, 0, 0), .995
    return 'skin', V(0, 0, .5), .5
def sort_rest(q):
    c, s, m, n, g = q.c, q.s, q.m, q.name, q.grp; x, y, z = c; a = q.ax
    if q.key: return q.key, q.d, q.t
    if g in ('j0', 'j1', 'j2', 'j3', 'j4', 'j5', 'j6', 'grip', 'wrist_lamp') or g.startswith('finger'):
        L = dict(j0=V(0, 0, .12), j1=V(0, 0, .42), j2=V(.42, 0, .62), j3=V(0, 0, 1.02), j4=V(0, .26, 1.16), j5=V(0, .42, 1.16), j6=V(0, .58, 1.16), grip=V(0, .80, 1.16), wrist_lamp=V(-.05, .80, .92)); T = dict(j0=.62, j1=.55, j2=.48, j3=.42, j4=.36, j5=.32, j6=.28, grip=.22, wrist_lamp=.15)
        b, t = L.get(g, V(sg(x)*.20, .95, 1.16)), T.get(g, .16)
        if g.startswith('finger'):
            b = V(sg(x)*.16, .92 if 'B' in g else .80, 1.16 if 'B' in g else 1.36)
            if n == 'screw': return 'screw', b + V(sg(x)*.14, 0, 0), .10
            return 'finger', b + V(-sg(x)*(.07 if m == 'rubber' else .0), .05 if m == 'alu' else 0, 0), .14
        k = c - {'j0': V(0, 0, .44), 'j1': V(-.02, .05, .76), 'j2': V(.14, .15, 1.19), 'j3': V(-.02, .14, 1.61)}.get(g, c)
        if n == 'screw':
            if g == 'j0': return 'screw', b + V(0, 0, .2), t - .06
            if g == 'j6': return 'screw', b + V(0, .1, 0), t - .03
            if g == 'grip': return 'screw', b + V(0, 0, -.16), t - .03
            return 'screw', b + V(sg(k.x if abs(k.x) > .01 else x)*.42, 0, 0), t - .08
        if m == 'arm':
            if n == 'cyl' and g != 'j5': return 'arm', b + V(sg(k.x)*.16, 0, 0), t - .02
            return 'arm', b, t
        if g == 'wrist_lamp': return 'camera', b, t
        if g == 'grip':
            if m == 'alu': return 'finger', b + V(0, -.10 if n == 'lathe' else 0, 0), t
            if m in ('brass', 'rubber', 'teal'): return 'valve', b + V(sg(x)*.24, 0, .05 if n == 'tube' else 0), t - .07
            if m == 'charcoal' and n == 'box': return 'valve', b + (V(0, .10, 0) if y > 1.1 else V(0, 0, .14)), t - .03
            if m == 'steel': return 'finger', b + (V(0, .20, 0) if y > 1.1 else V(0, 0, .24)), t - .05
            return 'camera', b + V(0, .06 if m == 'dark' else 0, -.24), t - .08
        if m in ('dark', 'charcoal') and n == 'cyl': d = V(sg(k.x)*.30, 0, 0) if abs(a.x) > .8 else V(0, sg(k.y)*.22, 0) if abs(a.y) > .8 else V(0, 0, .24); return 'drive', b + d*(1.35 if m == 'charcoal' else 1), t - .05
        if n == 'side': return 'skin', b + V(sg(k.x)*.24, 0, 0), t - .06
        return 'drive', b + V(0, -.24, 0) if abs(k.y) > .1 else b + V(0, 0, .1), t - .05
    if g == 'carriage':
        if n == 'screw': return 'screw', V(0, 0, .30), .50
        if z > .37: return ('motor' if x < 0 else 'plate'), V(-.35 if x < 0 else .38, 0, .34 + (z - .4)*.8), .5
        if m == 'cast': return 'plate', V(0, 0, .10), .66
        if m == 'charcoal': return 'plate', V(0, 0, -.02), .70
        return 'track' if m == 'steel' and abs(x) > .2 else 'clip', V(0, -.12 if y < -.4 else 0, -.06), .72
    if g == 'rail':
        if n == 'screw': return 'screw', V(0, 0, .54 if z > .2 else .10), .40 if z > .2 else .52
        if n == 'teeth' or (m == 'steel' and .15 < y < .18): return 'track', V(0, .34, .16), .46
        if m == 'steel' and y < -.38: return 'beam', V(0, -.32, 0) if n == 'box' and s.y > .1 else V(0, -.32 + (y + .47)*1.6, .1), .42
        if m == 'cast' and y < -.4: return 'clip', V(0, -.32, -.0), .5
        if m == 'cast': return 'clip', V(0, sg(y)*.22, 0), .6
        if m == 'steel': return 'beam', V(0, 0, .16), .54
        if m == 'yellow': return 'beam', V(0, sg(y)*.16, .05) if s.x > 1 else V(sg(x)*.4, 0, 0), .45
        if m == 'rubber': return 'bearing', V(sg(x)*.6, 0, 0), .4
        return 'beam', V(0, sg(y)*.06, 0) if s.x > 1 else V(0, 0, -.0), .74
    if g == 'rack':
        if m == 'cast': return 'clip', V(0, 0, 0), .4
        if s.z > 1: return 'fence', V(sg(x - 4.27)*.28, sg(y - 1.2)*.2, 0), .34
        lift = (z - .6)*.42 + .1
        if n == 'box' and s.x < .01 and s.z > .02: return 'clip', V(0, 0, lift + .12), .16 + (1.7 - z)*.06 + (x - 3.4)*.02
        if m == 'card': return 'clip', V(0, -.3, lift), .14
        return 'fence', V(0, sg(y - 1.2)*(.12 if s.y < .05 else 0), lift), .28 - z*.04
    if g in ('gauge', 'gauge_head', 'gauge_pin'):
        if g == 'gauge_pin': return 'camera', V(0, -.45, .55 + (z - 1.3)*.6), .12
        if g == 'gauge_head': return ('holder' if m == 'charcoal' else 'skin'), V(0, -.25 if m == 'charcoal' else -.36, .55), .16
        if m == 'granite': return 'granite', V(sg(x - 2.74)*.16 if s.z > .4 else 0, 0, .10 if z < 1 else (.28 if s.z > .4 else .50)), .3 if z > 1 else .38
        if m in ('gold',): return 'camera', V(0, -.18, .50), .22
        if m == 'bright' and n == 'box': return 'track', V(0, -.12, .50), .24
        if m == 'bright': return 'holder', V(0, -.12, .34), .2
        if m == 'steel': return 'holder', V(0, -.12 if y < 1.3 else 0, .20), .26
        if m == 'rubber': return ('camera' if n == 'tube' else 'bearing'), V(.2, .1, .3) if n == 'tube' else V(0, 0, 0), .2
        return 'granite', V(0, 0, 0), .42
    if g in ('stand', 'red', 'cart', 'bin'):
        if m == 'rubber' and n == 'cyl': return 'bearing', V(0, 0, 0), .4
        if m == 'fabric' or m == 'rubber': return 'holder', V(0, 0, .52), .14
        if m == 'wood': return 'holder', V(0, 0, .30), .18
        return ('fence' if g != 'stand' or s.z > .3 else 'clip'), V(0, 0, .12 if z > .3 else .05), .3
    if g in ('air', 'valve'):
        if x > 1.8 and m in ('alu', 'charcoal', 'cast') and n in ('box',) or x > 1.8 and n == 'tube': return ('fence' if n == 'box' else 'air'), V(0, .0 if n == 'box' else -.2, 0), .16
        if x > 1.8: return ('clip' if m == 'steel' and n == 'box' else 'air'), V(0, -.42 - (.9 - y)*1.6, (z - 1.5)*1.2), .1
        return 'air', V(0, 0, -.1), .12
    # Fence: each panel is lifted off its posts, then filed away by the wall.
    if g == 'gate_lamp': return 'glass', V(0, 0, .7), .02
    k = 0
    if n == 'mesh' or n == 'box' and m == 'charcoal': return 'fence', V(0, 0, 2.35), .04
    if m == 'cast': return 'clip', V(0, 0, 0), .10
    if n in ('lathe',) or m == 'dark' or (g == 'gate_frame' and s.z < .3 and s.y < .3): return 'safety', V(0, 0, 2.6), .02
    if m == 'steel': return 'clip', V(0, 0, 2.35), .03
    return 'fence', V(0, 0, .5), .08
for q in P:
    if q.name == 'tooth': q.glue = 'jaw'; continue
    q.key, q.d, q.t = (sort_mill if q.part == 0 else sort_rest)(q)
# Tiny things ride along with what they are printed on.
def host(q, ok):
    b = [r for r in P if ok(r)]; return min(b, key=lambda r: (r.c - q.c).length)
for q in P:
    if q.glue: q.glue = host(q, lambda r: r.name == 'jaw' and r.grp == q.grp)
    elif q.part == 0 and q.key == 'control' and q.m in ('white', 'plastic', 'dark', 'teal', 'yellow') and q.vol < 2e-5 and q.grp == 'mill': q.glue = host(q, lambda r: r.grp == 'mill' and r.name == 'face' and r.m == 'dark' and r.c.x > .5)
    elif q.part == 1 and q.m in ('plastic', 'white') and q.vol < 3e-5 and q.grp == 'air': q.glue = host(q, lambda r: r.grp == 'air' and r.name == 'cyl' and r.c.x > 2.15 and r.m == 'steel')
R = [q for q in P if not q.glue]; ids = {}
for part in (0, 1):
    for i, q in enumerate([r for r in R if r.part == part]): ids[id(q)] = i
GRP = ['mill', 'arm', 'rail', 'rack', 'gauge', 'front', 'air', 'fence', 'box', 'comp']
def grp(q):
    g = q.grp
    if q.part == 0: return 0
    if g == 'rail': return 2
    if g in ('rack',): return 3
    if g.startswith('gauge'): return 4
    if g in ('stand', 'red', 'cart', 'bin'): return 5
    if g in ('air', 'valve'): return 6
    if g in ('fence_ends', 'fence_front', 'gate', 'gate_frame', 'gate_lamp'): return 7
    if g == 'ctl': return 8
    if g == 'comp': return 9
    return 1
# Fence panels: which one, so the page can file them side by side.
def panel(q):
    x, y = q.c.x, q.c.y
    return round((x + 7.35)/1.39*2)/2 if abs(y + 2.35) < .2 else (10.6 + (y + 2.35)/3.4*2.5 if x < 0 else 13.4 + (y + 2.35)/3.4*2.5)
mats = sorted({q.m for q in P}); meshes = []; table = []
bpy.ops.object.select_all(action='DESELECT')
for part, nm in ((0, 'mill'), (1, 'rest')):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('id'); mi = bm.loops.layers.uv.new('mat'); N = []
    for q in [r for r in P if r.part == part]:
        i = ids[id(q.glue or q)]; before = len(bm.faces); me = q.me; cn = [l.vector.copy() for l in me.corner_normals]; bm.from_mesh(me); bm.faces.ensure_lookup_table(); k = 0
        for f in bm.faces[before:]:
            f.smooth = True
            for l in f.loops: l[uv].uv = ((i + .5)/2048, (mats.index(q.m) + .5)/64); N.append(cn[k]); k += 1
    me = bpy.data.meshes.new(nm); bm.to_mesh(me); bm.free(); me.normals_split_custom_set(N); o = bpy.data.objects.new(nm, me); bpy.context.collection.objects.link(o); me.materials.append(mat('paint')); meshes.append(o)
    for l in [l.name for l in me.uv_layers if l.name not in ('id', 'mat')]: me.uv_layers.remove(me.uv_layers[l])
    print(nm, tris([o]), len([r for r in R if r.part == part]))
r3 = lambda v: [round(float(a), 3) for a in v]
for q in R: table.append([q.part, q.key, mats.index(q.m), GRP[grp(q)], *r3(q.c), *r3(q.s/2), *r3(q.d), round(q.t + float(rnd.uniform(0, .012)), 3)] + ([round(float(panel(q)), 2)] if grp(q) == 7 else []))
for part in (0, 1): assert [ids[id(q)] for q in R if q.part == part] == list(range(sum(q.part == part for q in R)))
from collections import Counter; print(Counter(t[1] for t in table))
json.dump(dict(mats=mats, pieces=table), open(OUT + '/copy-cell.json', 'w'), separators=(',', ':'))
export(TMP + 'cell-raw.glb', meshes)
subprocess.run(['/tmp/claude-0/s/183803141104/scratchpad/hall/node_modules/.bin/gltfpack', '-i', TMP + 'cell-raw.glb', '-o', OUT + '/copy-cell.glb', '-cc', '-kn', '-km', '-kv', '-vpf', '-vp', '16', '-vtf', '-vn', '8', '-si', '0.45', '-se', '0.0005'])
