"""The front mill of the cell, opened for a close look in "A factory that makes factories".

python models/copy_hero.py [fast]      fast leaves out the baked crevice shade

The outside is the same mill as models/cell.py. The inside is modelled the way such a
machine is really built: a ribbed bed, a column that travels on it, a cross slide and a
spindle head on linear rails and ball screws, a cut-open spindle, a tilting table on
large bearings, a tool wheel, and a cabinet of drives. Writes copy-hero.glb (core: every
face kept, skin: simplified) and copy-hero.json, one row per piece as in copy_cell.py:
key, middle, half size, way out, turn. Each point carries its piece number in UV 0 and
its own crevice shade in UV 1."""
import sys, json, subprocess, time
ARGS = sys.argv[1:]; FAST = 'fast' in ARGS; sys.argv = ['hero']; import cell as C
from kit import *
from copy_parts import *
from mathutils.bvhtree import BVHTree
TMP = '/tmp/claude-0/s/183803141104/scratchpad/copy/'; rnd = np.random.default_rng(3); P = []
class Piece: pass
def put(objs, key, d, t, skin=0, at=(0, 0, 0)):
    q = Piece(); q.objs = [o for o in (objs if isinstance(objs, (list, tuple)) else [objs]) if o]; q.key, q.d, q.t, q.skin, q.at = key, Vector(d), t, skin, Vector(at); P.append(q); return q
part = lambda key, d, t, *objs: put([o for a in objs for o in (a if isinstance(a, (list, tuple)) else [a])], key, d, t)
def moved(objs, at): 
    for o in objs: o.matrix_world = Matrix.Translation(Vector(at)) @ o.matrix_basis
    return objs
SP = -C.VISE                                       # the spindle stands over the first vise

# Bed: a deep box casting on six feet, open windows in its sides, ribs inside. ---------
SKY = 3.5                                          # sheet metal is lifted off like a car body
bed = [prism([(-.50, .15), (1.74, .15), (1.74, .50), (.58, .50), (.50, .46), (-.42, .46), (-.50, .40)], .05, (s*.80 - .025, 0, 0), 'cast', .008, 2, (90, 0, 90), 'bedside', [rounded(.36, .17, .05, 4, -.18, .30), rounded(.36, .17, .05, 4, .30, .30), rounded(.36, .19, .05, 4, .80, .32), rounded(.36, .19, .05, 4, 1.30, .32)]) for s in (-1, 1)]
bed += [box((1.6, .05, h), (0, y, .15 + h/2), 'cast', .008, 3) for y, h in ((-.475, .27), (.54, .33), (1.715, .35))]
bed += [prism(rounded(1.60, .98, .05, 5), .035, (0, .04, .425), 'cast', .006, 2, name='deck', holes=[rounded(.40, .52, .06, 6, x, 0) for x in (-.0,)]), prism(rounded(1.60, 1.16, .05, 5), .05, (0, 1.14, .45), 'cast', .006, 2, name='deck', holes=[rounded(.24, .40, .05, 4, x, y) for x in (-.24, .24) for y in (-.26, .26)] + [rounded(.10, .40, .04, 3, x, y) for x in (-.70, .70) for y in (-.26, .26)])]
for x in (-.42, .0, .42): bed.append(box((.03, 1.14, .29), (x, 1.13, .31), 'cast', .006, 2))
for y in (.85, 1.14, 1.43): bed.append(box((1.56, .03, .27), (0, y, .30), 'cast', .006, 2))
for a in (-1, 1): bed.append(box((.03, 1.22, .22), (a*.40, .03, .28), 'cast', .006, 2, (0, 0, a*38)))
bed += [box((.115, 1.12, .014), (x, 1.14, .505), 'ground', .002, 2) for x in (-.5, .5)] + [box((.24, .40, .016), (s*.46, 0, .464), 'ground', .002, 2) for s in (-1, 1)]
for x in (-.74, 0, .74):
    for y in (-.36, .62, 1.55): bed += [cyl(.07, .05, (x, y, .11), 'cast', .006, 16)]
bed += [lathe([(0, 0), (.020, 0), (.020, .012), (.012, .016), (.012, .03), (0, .03)], (s*.826, y, .22), 'oxide', 6, XP if s > 0 else XN, smooth=20) for s in (-1, 1) for y in (-.40, .06, .55, 1.05, 1.62)]
part('cast', (0, 0, .10), .97, bed)
for x in (-.74, 0, .74):
    for y in (-.36, .62, 1.55): part('bracket', (0, 0, 0), .99, cyl(.022, .09, (x, y, .02), 'steel', .003, 12), lathe([(0, 0), (.055, 0), (.06, .006), (.05, .022), (0, .022)], (x, y, 0), 'cast', 16), lathe([(.024, 0), (.036, 0), (.036, .014), (.024, .014)], (x, y, .064), 'steel', 6, close=True, smooth=20))
# Along the bed: two rails, four trucks, the screw between them, its motor.
Z0 = .512
for x in (-.5, .5):
    part('rail', (0, 0, .26), .90, frame(linrail(1.08), (x, .60, Z0), (0, 1, 0), (-1, 0, 0)))
    for y in (.72, 1.36): part('rail', (0, 0, .43), .86, frame(truck(), (x, y, Z0), (0, 1, 0), (-1, 0, 0)))
part('rail', (0, -.16, .30), .88, frame(screwbar(1.04), (0, .60, .60), (0, 1, 0))); part('rail', (0, -.16, .30), .87, frame(nut(), (0, .98, .60), (0, 1, 0)))
for y, d in ((.63, -.30), (1.55, .05)): part('bracket', (0, d, .30), .875, frame(pillow(), (0, y, .60), (0, 1, 0), (-1, 0, 0))); part('bearing', (0, d - .10, .30), .87, frame(bearing(.018, .034, .014, 11, .6, u=8), (0, y - .02, .60), (0, 1, 0)))
part('motor', (0, .34, .30), .85, frame(servo(.20), (0, 1.90, .60), (0, -1, 0))); part('bracket', (0, .20, .30), .855, frame([lathe([(.012, 0), (.026, 0), (.026, .018), (.022, .02), (.022, .024), (.026, .026), (.026, .044), (.012, .044)], m='alu', n=32, close=True)], (0, 1.64, .60), (0, 1, 0)))

# Column: a gate-shaped casting, cored inside, ribbed at the back. ----------------------
CD = Vector((0, .72, .50)); cy0, cy1 = 1.20, 1.54
col = [prism(rounded(1.60, 1.62, .05, 5, 0, 1.40), .05, (0, cy0 + .05, 0), 'cast', .010, 3, (90, 0, 0), 'column', [rounded(.78, .84, .10, 8, 0, 1.42)])]
for s in (-1, 1):
    col += [prism([(cy0, .62), (cy1 + .16, .62), (cy1 + .16, .74), (cy1 + .02, 1.05), (cy1 - .06, 2.20), (cy0, 2.20)], .04, (s*.78 - .02, 0, 0), 'cast', .010, 2, (90, 0, 90), 'colside', [rounded(.17, .26, .07, 8, 1.40, .98), rounded(.15, .26, .065, 8, 1.375, 1.38), rounded(.13, .24, .055, 8, 1.36, 1.78)]), box((.035, .26, 1.5), (s*.41, 1.36, 1.38), 'cast', .008, 2)]
    col += [box((.36, .24, .03), (s*.595, 1.36, z), 'cast', .006, 2) for z in (.86, 1.18, 1.58, 1.98)] + [box((.10, .02, 1.40), (s*.60, 1.49, 1.42), 'cast', .006, 2, (0, s*14, 0))]
col += [box((1.56, .34, .045), (0, 1.36, 2.18), 'cast', .010, 3), box((1.60, .56, .05), (0, 1.44, .645), 'cast', .010, 3), box((.80, .30, .04), (0, 1.36, .99), 'cast', .008, 2), box((.80, .28, .04), (0, 1.35, 1.86), 'cast', .008, 2)]
col += [box((1.56, .014, .115), (0, cy0 - .005, z), 'ground', .002, 2) for z in (.80, 2.06)] + [box((.13, .52, .012), (x, 1.42, .617), 'ground', .002, 2) for x in (-.5, .5)]
col += [lathe([(.016, 0), (.034, 0), (.036, .006), (.034, .012), (.016, .012), (.014, .006)], (x, 1.36, 2.235), 'steel', 24, XP, close=True) for x in (-.60, .60)]
part('cast', CD, .80, col)
for z in (.80, 2.06):
    part('rail', CD + Vector((0, -.30, 0)), .74, frame(linrail(1.52), (-.76, cy0 - .012, z), (1, 0, 0), (0, 0, -1)))
    for x in (-.30, .16): part('rail', CD + Vector((0, -.47, 0)), .70, frame(truck(), (x, cy0 - .012, z), (1, 0, 0), (0, 0, -1)))
part('rail', CD + Vector((0, -.36, 0)), .72, frame(screwbar(1.40), (-.70, 1.125, 1.62), (1, 0, 0))); part('rail', CD + Vector((0, -.36, 0)), .71, frame(nut(), (-.02, 1.125, 1.62), (1, 0, 0), (0, 0, 1)))
for x, d in ((-.68, -.10), (.60, .10)): part('bracket', CD + Vector((d, -.36, 0)), .715, frame(pillow(), (x, 1.125, 1.62), (1, 0, 0), (0, 0, 1))); part('bearing', CD + Vector((d*2.1, -.36, 0)), .71, frame(bearing(.018, .034, .014, 11, .6, u=8), (x + (.05 if d > 0 else -.02), 1.125, 1.62), (1, 0, 0)))
part('motor', CD + Vector((.42, -.36, 0)), .69, frame(servo(.19), (.90, 1.125, 1.62), (-1, 0, 0), (0, 0, 1)))

# Cross slide and what runs up and down on it. ------------------------------------------
SD = Vector((0, .24, .50)); sad = [prism(rounded(.62, 1.46, .05, 5, 0, 1.43), .045, (0, 1.10, 0), 'cast', .010, 3, (90, 0, 0), 'saddle', [rounded(.20, .34, .05, 6, 0, 1.18), rounded(.20, .34, .05, 6, 0, 1.72)])]
sad += [box((.03, .075, 1.42), (x, 1.03, 1.43), 'cast', .006, 2) for x in (-.295, -.13, .13, .295)] + [box((.60, .07, .03), (0, 1.03, z), 'cast', .006, 2) for z in (.73, .94, 1.42, 1.95, 2.14)] + [box((.10, .012, 1.40), (x, .994, 1.43), 'ground', .002, 2) for x in (-.21, .21)]
part('cast', SD, .64, sad)
for x in (-.21, .21):
    for z in (1.10, 1.62): part('rail', SD + Vector((0, -.17, 0)), .61, frame(truck(), (x, .986, z), (0, 0, 1), (1, 0, 0) if False else (-1, 0, 0)))
    part('rail', SD + Vector((0, -.33, 0)), .58, frame(linrail(1.30), (x, .905, .78), (0, 0, 1), (1, 0, 0)))
part('rail', SD + Vector((0, -.24, 0)), .60, frame(screwbar(1.22), (0, .945, .84), (0, 0, 1))); part('rail', SD + Vector((0, -.24, 0)), .595, frame(nut(), (0, .945, 1.48), (0, 0, 1), (-1, 0, 0)))
for z, d in ((.86, -.07), (2.00, .06)): part('bracket', SD + Vector((0, -.24, d)), .59, frame(pillow(), (0, .945, z), (0, 0, 1), (-1, 0, 0)))
part('motor', SD + Vector((0, -.24, .30)), .56, frame(servo(.20), (0, .945, 2.30), (0, 0, -1), (-1, 0, 0)))

# Spindle head: the casting that carries the spindle, bored right through. --------------
HD = Vector((0, .12, .52)); out = [(-.155, -.115), (.155, -.115), (.155, .20), (.26, .56), (.26, .62), (-.26, .62), (-.26, .56), (-.155, .20)]
head = [prism([(x, y) for x, y in out], .54, (SP, 0, 1.74), 'cast', .012, 3, name='head', holes=[[(.0885*math.cos(a), .0885*math.sin(a)) for a in np.linspace(0, math.tau, 48, endpoint=False)], rounded(.15, .20, .04, 5, 0, .30)])]
head += [ring(.0885, .122, .008, (SP, 0, 1.734), 'ground', .001, 56), ring(.0885, .122, .008, (SP, 0, 2.279), 'ground', .001, 56)] + [moved(frame([box((.05, .016, .40), (0, 0, 0), 'cast', .005, 2)], (0, 0, 0), (0, 0, 1)), (SP + s*.17, .36, 2.0))[0] for s in (-1, 1)] + [bolt((SP + .106*math.cos(a), .106*math.sin(a), 2.286), .006) for a in np.linspace(0, math.tau, 8, endpoint=False)]
head += [box((.09, .012, .5), (SP + s*.155 - (SP + s*.155) + s*.21, .626, 2.0), 'ground', .002, 2) for s in (-1, 1)]
part('cast', HD, .54, head)

# The spindle, cut open on the side that faces us. ---------------------------------------
XS = Vector((1.22, -1.12, -.36)); A0, A1 = -78, 42                               # the slice left out, in degrees round the axis
sp = lambda z: Vector((SP, 0, z)); cutr = lambda prof, z, m, n=44: place(wedge(prof, A1, A0 + 360, m, n), (SP, 0, z))
def at(objs, z): return moved(objs if isinstance(objs, list) else [objs], (SP, 0, z))
front = [cutr(sq(.0605, .0865, 0, .10), 1.655, 'steel'), cutr([(.0605, 0), (.083, 0), (.0865, .003), (.0865, .150), (.079, .152), (.079, .158), (.0865, .160), (.0865, .30), (.0775, .30), (.0775, .02), (.0605, .02)], 1.757, 'steel'), cutr(sq(.0605, .0865, 0, .085), 2.06, 'steel')]
front += [cutr(sq(.0868, .0878, z, z + .006, .0002), 0, 'rubber') for z in (1.70, 1.95, 2.02, 2.11)]
front += [cutr([(.0475, 0)] + [(.0765, 0), (.0765, .15), (.0475, .15)], 1.83, 'oxide', 48)]                          # stator iron
def coil(z, up):                                   # copper end turns, one loop beside the next
    o = []
    for i in range(24):
        a = math.radians(A1 + 8 + (360 - (A1 - A0) - 16)*i/23); c, s = math.cos(a), math.sin(a); o.append(tube([((.052 + .001*k)*math.cos(a + e), (.052 + .001*k)*math.sin(a + e), z + up*h) if k < 2 else (.070*math.cos(a + e), .070*math.sin(a + e), z + up*h) for k, e, h in ((0, 0, -.004), (1, .03, .016), (2, .10, .022), (3, .13, -.004))], .0046, 'copper', 4, smooth=2))
    return o
front += moved(coil(1.98, 1) + coil(1.83, -1), (SP, 0, 0))
shaft = [lathe([(.0225, 0), (.0415, 0), (.043, .002), (.043, .022), (.0385, .024), (.0385, .034), (.032, .036), (.032, .150), (.034, .152), (.034, .392), (.030, .394), (.030, .52), (.026, .522), (.026, .56), (.013, .56), (.013, .06), (.0165, .055)], (SP, 0, 1.608), 'bright', 64, smooth=26, close=True), ring(.0342, .0455, .146, (SP, 0, 1.832), 'steel', .001, 48), ring(.0322, .046, .012, (SP, 0, 1.742), 'ground', .001, 48)]
shaft += [box((.016, .010, .012), (SP + s*.0325, 0, 1.604), 'ground', .001, 2) for s in (-1, 1)]
for z in (1.662, 1.704, 2.075, 2.117): shaft += at(bearing(.0322, .0602, .021 if z < 1.9 else .019, 15, .75, open_=(A0, A1), u=10), z)
part('spindle', XS + Vector((0, 0, .06)), .44, front, shaft)
part('spindle', XS + Vector((0, 0, -.03)), .47, lathe([(.045, 0), (.062, 0), (.066, .004), (.066, .012), (.084, .016), (.0865, .019), (.0865, .032), (.045, .032)], (SP, 0, 1.622), 'ground', 64, close=True, smooth=26), [bolt((0, 0, 0), .0042, (180, 0, 0)) for _ in ()] or [place(bolt((0, 0, 0), .0042), (SP + .075*math.cos(a), .075*math.sin(a), 1.637), (180, 0, 0)) for a in np.linspace(0, math.tau, 8, endpoint=False)])
part('bearing', XS + Vector((0, 0, .27)), .42, at(bearing(.0322, .0602, .021, 15, .9, u=10), 2.075))
part('bearing', XS + Vector((0, 0, .33)), .415, at(bearing(.0322, .0602, .021, 15, .9, u=10), 2.075))
def discs(n, z):                                   # cup springs, stacked face to face
    o = []
    for i in range(n): f = 1 if i % 2 else -1; o.append(lathe([(.0095, .0035*(f < 0)), (.0200, .0035*(f > 0)), (.0200, .0035*(f > 0) + .0018), (.0095, .0035*(f < 0) + .0018)], (SP, 0, z + i*.0056), 'oxide', 18, close=True, smooth=30))
    return o
part('spindle', XS + Vector((0, 0, .50)), .40, lathe([(0, 0), (.0062, 0), (.0062, .012), (.0092, .014), (.0092, .50), (.0125, .502), (.0125, .52), (0, .52)], (SP, 0, 1.68), 'bright', 24), discs(44, 1.92))
part('spindle', XS + Vector((0, 0, .60)), .38, ring(.030, .078, .055, (SP, 0, 2.18), 'alu', .003, 56), ring(.079, .0815, .008, (SP, 0, 2.19), 'rubber', .0008, 40), ring(.079, .0815, .008, (SP, 0, 2.215), 'rubber', .0008, 40), [place(bolt((0, 0, 0), .0045), (SP + .062*math.cos(a), .062*math.sin(a), 2.235)) for a in np.linspace(0, math.tau, 6, endpoint=False)])
part('fluid', XS + Vector((0, 0, .68)), .36, lathe([(0, 0), (.032, 0), (.032, .02), (.022, .024), (.022, .05), (.014, .054), (.014, .066), (0, .066)], (SP, 0, 2.245), 'brass', 32), tube([(SP + .02, 0, 2.28), (SP + .045, 0, 2.28), (SP + .055, 0, 2.30), (SP + .055, 0, 2.36)], .007, 'steel', 10), tube([(SP - .02, 0, 2.28), (SP - .045, 0, 2.28), (SP - .055, 0, 2.30), (SP - .055, 0, 2.36)], .007, 'steel', 10))

# Tilting table: two stands, big bearings and a ring motor on the same axis, a cradle, the turning table. --
AX = C.PZ - .035; side = lambda s: (0, 90 if s > 0 else -90, 0)
def onx(s, x, objs): return [q for q in objs if (setattr(q, 'matrix_world', Matrix.Translation((s*x, 0, AX)) @ Euler((0, math.radians(90*s), 0)).to_matrix().to_4x4() @ q.matrix_basis) or True)]
for s in (-1, 1):
    o = [prism([(-.21, .474), (.21, .474), (.21, .52), (.13, .80), (.155, AX - .06), (.155, AX + .06), (.09, AX + .15), (-.09, AX + .15), (-.155, AX + .06), (-.155, AX - .06), (-.13, .80), (-.21, .52)], .085, (s*.455 - .0425, 0, 0), 'cast', .010, 3, (90, 0, 90), 'stand', [[(.105*math.cos(a), AX + .105*math.sin(a)) for a in np.linspace(0, math.tau, 40, endpoint=False)], rounded(.13, .20, .04, 6, 0, .68)])]
    o += [box((.20, .44, .035), (s*.47, 0, .49), 'cast', .008, 2), box((.05, .035, .30), (s*.54, .10, .65), 'cast', .006, 2, (0, s*12, 0)), box((.05, .035, .30), (s*.54, -.10, .65), 'cast', .006, 2, (0, s*12, 0))] + [bolt((s*(.47 + a), b, .508), .010) for a in (-.07, .07) for b in (-.18, .18)] + onx(s, .4985, [ring(.105, .15, .006, m='ground', c=.001, n=56)])
    part('table', (s*.30, 0, .25), .66, o)
    part('bearing', (s*.41, 0, .25), .60, onx(s, .43, bearing(.066, .104, .030, 20, .95, u=9)))
    if s > 0:
        rot = [ring(.074, .096, .05, m='steel', c=.001, n=56)] + [place(box((.004, .018, .046), (0, 0, 0), 'bright', .0006, 1), (.0975*math.cos(a), .0975*math.sin(a), .025), (0, 0, math.degrees(a))) for a in np.linspace(0, math.tau, 24, endpoint=False)]
        st = [ring(.120, .142, .044, (0, 0, .003), 'oxide', .001, 64)] + [place(box((.022, .017, .056), (0, 0, 0), 'copper', .005, 2), (.112*math.cos(a), .112*math.sin(a), .025), (0, 0, math.degrees(a))) for a in np.linspace(0, math.tau, 24, endpoint=False)]
        part('motor', (.62, 0, .25), .57, onx(s, .50, rot)); part('motor', (.78, 0, .25), .54, onx(s, .50, st))
        cap = [lathe([(.04, 0), (.142, 0), (.150, .006), (.150, .040), (.142, .046), (.118, .046), (.112, .040), (.06, .040), (.055, .046), (.04, .046)], m='alu', n=72, close=True, smooth=26)] + [place(bolt((0, 0, 0), .005), (.130*math.cos(a), .130*math.sin(a), .046)) for a in np.linspace(0, math.tau, 12, endpoint=False)] + [ring(.022, .040, .016, (0, 0, .030), 'brass', .001, 32)]
        part('table', (.95, 0, .25), .51, onx(s, .553, cap))
    else: part('table', (-.62, 0, .25), .57, onx(s, .50, [lathe([(0, 0), (.14, 0), (.148, .006), (.148, .03), (.14, .036), (0, .036)], m='alu', n=56, smooth=26)] + [place(bolt((0, 0, 0), .005), (.125*math.cos(a), .125*math.sin(a), .036)) for a in np.linspace(0, math.tau, 8, endpoint=False)]))
c = C.PZ; cr = [prism([(-.085, c - .235), (.085, c - .235), (.10, c - .13), (.085, c + .02), (.045, c + .065), (-.045, c + .065), (-.085, c + .02), (-.10, c - .13)], .055, (s*.285 - .0275, 0, 0), 'cast', .009, 3, (90, 0, 90), 'arm') for s in (-1, 1)]
cr += [prism(rounded(.60, .30, .06, 6), .05, (0, 0, c - .262), 'cast', .010, 3, holes=[[(.085*math.cos(a), .085*math.sin(a)) for a in np.linspace(0, math.tau, 40, endpoint=False)]]), ring(.085, .150, .016, (0, 0, c - .214), 'ground', .001, 64)] + [cyl(.064, .125, (s*.31, 0, AX), 'ground', .002, 48, side(s)) for s in (-1, 1)] + [box((.50, .02, .06), (0, y, c - .285), 'cast', .006, 2) for y in (-.09, .09)] + [bolt((s*.300, y, c - .212), .007) for s in (-1, 1) for y in (-.1, .1)]
part('table', (0, 0, .34), .63, cr)
part('motor', (0, 0, .40), .55, ring(.058, .074, .055, (0, 0, c - .20), 'oxide', .001, 48), [place(box((.012, .013, .068), (0, 0, 0), 'copper', .004, 2), (.0785*math.cos(a), .0785*math.sin(a), c - .172), (0, 0, math.degrees(a))) for a in np.linspace(0, math.tau, 18, endpoint=False)])
part('bearing', (0, 0, .50), .53, moved(bearing(.080, .122, .024, 26, .95, u=8), (0, 0, c - .175)))
plat = [lathe([(.03, 0), (.146, 0), (.1505, .0045), (.1505, .028), (.147, .0315), (.06, .0315), (.058, .029), (.030, .029)], (0, 0, c - .137), 'ground', 96, close=True, smooth=24)] + [lathe([(0, .0002), (.0055, .0002), (.0075, .0022), (.0082, .0024)], (r*math.cos(a), r*math.sin(a), c - .1072), 'dark', 14) for r, n, f in ((.085, 8, 0), (.122, 12, .26)) for a in np.linspace(f, math.tau + f, n, endpoint=False)]
part('table', (0, 0, .62), .50, plat)
part('bracket', (0, 0, .74), .48, box((.46, .27, .022), (0, 0, c - .08), 'machined', .003, 2), [bolt((x, y, c - .069), .006) for x in (-.215, 0, .215) for y in (-.115, .115)])

# The electrics: a sheet cabinet, a plate, six drives (one with its cover off), plugs, ducts. -----
ED = Vector((.86, 1.40, .24)); cx, cy, cz = -.38, 1.85, 1.2; W, D, Hh = 1.15, .32, 1.85; CAB = 'charcoal'
part('skin', ED + Vector((0, .20, 0)), .30, box((W, .012, Hh), (cx, cy + D/2, cz), CAB, .003, 2), [box((.012, D, Hh), (cx + s*W/2, cy, cz), CAB, .003, 2) for s in (-1, 1)], [box((W, D, .012), (cx, cy, cz + s*Hh/2), CAB, .003, 2) for s in (-1, 1)], [box((.04, .012, Hh - .04), (cx + s*(W/2 - .02), cy - D/2 + .006, cz), CAB, .002, 1) for s in (-1, 1)], [box((W - .04, .012, .04), (cx, cy - D/2 + .006, cz + s*(Hh/2 - .02)), CAB, .002, 1) for s in (-1, 1)])
part('bracket', ED + Vector((0, 0, 0)), .31, prism(rounded(W - .1, Hh - .12, .01, 3), .004, (cx, cy + .11, cz), 'steel', .0008, 1, (90, 0, 0)), [box((W - .14, .012, .035), (cx, cy + .098, z), 'steel', .001, 1) for z in (1.30, 1.02, .62)])
for i in range(6): part('control', ED + Vector((0, -.17 - .012*i, 0)), .28 - i*.008, moved(drive(cover=i != 4, k=i), (cx - .43 + i*.128, cy + .104, 1.52)))
part('control', ED + Vector((0, -.50, .10)), .235, moved([box((.0965, .085, .335), (0, 0, .17), 'charcoal', .006, 3), box((.061, .002, .044), (0, -.043, .292), 'screen', .0006, 1), box((.078, .0016, .11), (0, -.0428, .197), 'dark', .0004, 1)] + [box((.0088, .003, .004), (-.027 + i*.0137, -.044, .257), ('teal', 'teal', 'yellow', 'white', 'red')[i], .0006, 1) for i in range(5)], (cx - .43 + 4*.128, cy - .02, 1.52)))
duct = lambda x0, x1, z: [box((x1 - x0, .055, .045), ((x0 + x1)/2, cy + .075, z), 'charcoal', .001, 1)] + [box((.004, .058, .047), (x, cy + .074, z), 'dark', 0) for x in np.arange(x0 + .01, x1, .016)]
part('control', ED + Vector((0, -.08, 0)), .30, duct(cx - .5, cx + .5, 1.44), duct(cx - .5, cx + .5, 1.14), duct(cx - .5, cx + .5, .80))
part('control', ED + Vector((0, -.14, 0)), .29, [box((.030, .075, .085), (cx - .46 + i*.034, cy + .06, 1.30), ('white', 'charcoal')[i % 3 > 1], .002, 2) for i in range(12)], [box((.010, .006, .016), (cx - .46 + i*.034, cy + .020, 1.305), 'dark', .001, 1) for i in range(12)])
part('control', ED + Vector((0, -.16, 0)), .285, [box((.052, .085, .075), (cx + .03 + i*.058, cy + .055, 1.30), 'charcoal', .003, 2) for i in range(7)], [cyl(.004, .003, (cx + .03 + i*.058 + a, cy + .0125, 1.30 + b), 'brass', 0, 6, YN) for i in range(7) for a in (-.014, 0, .014) for b in (-.03, .03)])
part('control', ED + Vector((0, -.12, 0)), .295, [box((.0065, .045, .05), (cx - .46 + i*.0078, cy + .075, 1.02), ('alu', 'alu', 'alu', 'blue', 'teal', 'alu', 'alu', 'yellow')[i % 8], 0) for i in range(112)])
part('control', ED + Vector((0, -.20, 0)), .30, [box((.12, .11, .10), (cx - .34, cy + .035, .66), 'copper', .02, 3), box((.18, .10, .028), (cx - .34, cy + .035, .725), 'oxide', .003, 1), box((.18, .10, .028), (cx - .34, cy + .035, .595), 'oxide', .003, 1)], [box((.12, .11, .10), (cx - .12, cy + .035, .66), 'copper', .02, 3), box((.18, .10, .028), (cx - .12, cy + .035, .725), 'oxide', .003, 1), box((.18, .10, .028), (cx - .12, cy + .035, .595), 'oxide', .003, 1)])
part('control', ED + Vector((0, -.22, 0)), .29, [cyl(.036, .11, (cx + .10 + i*.085, cy + .05, .60), 'blue', .005, 24) for i in range(4)], [cyl(.030, .004, (cx + .10 + i*.085, cy + .05, .71), 'dark', .001, 20) for i in range(4)])
for i in range(6):                                 # from each drive down into the duct, and a motor cable with its plug
    x = cx - .43 + i*.128; part('control', ED + Vector((0, -.19 - .012*i, 0)), .27 - i*.008, tube([(x - .02, cy - .075, 1.575), (x - .02, cy - .105, 1.56), (x - .02, cy - .10, 1.50), (x - .015, cy - .01, 1.46)], .0075, ('charcoal', 'dark')[i % 2], 10), tube([(x + .02, cy - .075, 1.61), (x + .02, cy - .115, 1.60), (x + .02, cy - .11, 1.50), (x + .02, cy - .01, 1.45)], .005, 'yellow', 8))
arc = lambda a0, a1, r, y, z, n=9: [(0, y + r*math.cos(a), z + r*math.sin(a)) for a in np.linspace(math.radians(a0), math.radians(a1), n)]
part('control', (.46, .92, .44), .34, moved(chain([(0, 1.62, 1.55)] + [(0, 1.62, z) for z in (1.6, 1.8, 2.0)] + arc(180, 0, .13, 1.75, 2.10) + [(0, 1.88, 2.0), (0, 1.88, 1.75)]), (.52, 0, 0)))
for i in range(3): part('control', (.52, 1.02 + .0*i, .16), .33, tube([(.30 + i*.06, 1.58, 1.62), (.30 + i*.06, 1.66, 1.62), (.32 + i*.06, 1.74, 1.55), (.34 + i*.055, 1.74, 1.1), (.36 + i*.05, 1.76, .82), (.36 + i*.05, 1.84, .74), (.36 + i*.05, 1.95, .74)], (.012, .009, .007)[i], ('charcoal', 'yellow', 'dark')[i], 12), frame([cyl(.018, .05, m='steel', c=.002, n=20), cyl(.021, .02, (0, 0, .03), 'bright', .002, 20)], (.30 + i*.06, 1.54, 1.62), (0, -1, 0)))
# Coolant: tank, two pumps, a filter, and a block of valves.
TD = Vector((.46, 1.05, .10)); part('skin', TD, .36, box((1.5, .5, .30), (0, 1.95, .21), 'steel', .012, 3), box((.5, .3, .012), (.42, 1.95, .366), 'steel', .002, 1), box((.09, .02, .012), (.42, 1.95, .378), 'dark', .003, 1))
for x in (-.40, -.10): part('fluid', TD + Vector((0, 0, .18)), .34, cyl(.055, .10, (x, 1.95, .36), 'charcoal', .008, 32), cyl(.085, .02, (x, 1.95, .44), 'cast', .004, 32), cyl(.066, .20, (x, 1.95, .46), 'blue', .006, 40), [box((.004, .012, .16), (x + .067*math.cos(a), 1.95 + .067*math.sin(a), .56), 'blue', 0, 1, (0, 0, math.degrees(a) + 90)) for a in np.linspace(0, math.tau, 20, endpoint=False)], cyl(.069, .035, (x, 1.95, .66), 'charcoal', .008, 32), lathe([(0, 0), (.02, 0), (.02, .05), (0, .05)], (x + .075, 1.95, .40), 'brass', 6, XP, smooth=20))
part('fluid', TD + Vector((0, -.05, .22)), .33, lathe([(0, 0), (.045, 0), (.055, .01), (.055, .20), (.058, .205), (.058, .23), (.03, .25), (0, .25)], (.20, 1.95, .40), 'alu', 40), tube([(-.10, 1.95, .60), (-.02, 1.86, .62), (.10, 1.90, .63), (.20, 1.95, .63)], .012, 'rubber', 12))
part('fluid', (.62, .95, .62), .42, box((.30, .06, .055), (.42, 1.62, 1.92), 'alu', .003, 2), [box((.022, .10, .05), (.31 + i*.030, 1.62, 1.972), ('charcoal', 'dark')[i % 2], .003, 2) for i in range(8)], [box((.018, .024, .02), (.31 + i*.030, 1.575, 2.005), 'teal', .002, 1) for i in range(8)], [cyl(.008, .016, (.31 + i*.030, 1.59, 1.92), 'brass', .001, 12, YN) for i in range(8)], [tube([(.31 + i*.030, 1.574, 1.92), (.31 + i*.030, 1.53, 1.90), (.33 + i*.028, 1.52, 1.80), (.36 + i*.02, 1.56, 1.66)], .0045, ('blue', 'dark')[i % 2], 4, smooth=3) for i in range(8)])
# Scales that tell it where it is.
part('sensor', SD + Vector((.12, -.26, 0)), .585, box((.022, .014, 1.05), (.29, .94, 1.42), 'alu', .002, 1), box((.008, .004, 1.03), (.29, .9315, 1.42), 'gold', 0), box((.045, .035, .085), (.29, .915, 1.5), 'dark', .004, 2))
part('sensor', (.12, 0, .30), .87, box((.014, .95, .022), (.62, 1.12, .535), 'alu', .002, 1), box((.004, .93, .008), (.6285, 1.12, .535), 'gold', 0), box((.035, .085, .045), (.645, 1.2, .545), 'dark', .004, 2))

# The outside, from the cell itself. -------------------------------------------------------
nodes = C.nodes
def node(name, objs, pivot=(0, 0, 0), parent=None):
    o = bpy.data.objects.new('N' + name, None); bpy.context.collection.objects.link(o); nodes[name] = o; C.world[name] = Vector(pivot)
    if name in ('mill_chips', 'snapped', 'mill_stub', 'link', 'bin_chips', 'needle'): return o
    for q in objs or []: raw.append((name, q, Vector((SP, 0, 1.50)) if name in ('mill_head', 'mill_tool') else Vector((0, 0, 0))))
    return o
raw = []; C.node = node; C.mill(); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
V = lambda *a: Vector(a); sg = lambda x: 1 if x > 0 else -1; UP = lambda x=0, y=0, k=0: V(x, y, SKY + k)
group = {}                                         # things that belong together leave as one piece
def stick(k, key, d, t, o, at):
    if k not in group: group[k] = put([], key, d, t, 1)
    group[k].objs.append(o); o.matrix_world = Matrix.Translation(at) @ o.matrix_world
def one(key, d, t, o, at): o.matrix_world = Matrix.Translation(at) @ o.matrix_world; put(o, key, d, t, 1)
DO = lambda x: V(.62 if x > 0 else -.30, -1.30, .0)   # the two doors part like cards
for g, o, at_ in raw:
    e = o.evaluated_get(dg); b = np.array([list(o.matrix_world @ Vector(v)) for v in e.bound_box]) + np.array(at_); lo, hi = b.min(0), b.max(0); c = V(*((lo + hi)/2)); s = V(*(hi - lo)); m = o.data.materials[0].name.split('.')[0]; n = o.name.split('.')[0]; x, y, z = c; r = sg(x); w = 'R' if x > 0 else 'L'
    if g == 'mill_stop': one('safety', V(.75, -2.45, -.10), .05, o, at_); continue
    if g == 'mill_sign': one('glass', UP(0, -.3, 0), .19, o, at_); continue
    if g.startswith('mill_glass'): one('glass', DO(x) + V(0, -.20, 0), .20, o, at_); continue
    if g.startswith('mill_door'):
        if n == 'screw': one('screw', DO(x) + V(0, -.62, 0), .10, o, at_)
        elif m == 'rubber': stick('seal' + w + str(y > -.70), 'bearing', DO(x) + V(0, .14 if y > -.70 else -.34, 0), .16, o, at_)
        elif m == 'steel': stick('handle' + w, 'bracket', DO(x) + V(0, -.50, 0), .12, o, at_)
        else: one('skin', DO(x), .18, o, at_)
        continue
    if g == 'mill_lamp': one('glass', UP(0, 0, 0), .24, o, at_); continue
    if g == 'mill_tool': one('cutter', XS + V(0, 0, -.13 if m == 'ground' else -.19), .5 if m == 'ground' else .48, o, at_); continue
    if g == 'mill_head':
        if n == 'box' and m == 'paint' and s.y > .4: one('skin', V(.0, .55, 1.6), .30, o, at_)
        elif n == 'box': stick('nose', 'skin', V(0, -.05, 1.35), .32, o, at_)
        else: bpy.data.objects.remove(o)
        continue
    if g.startswith('jaw'):
        if n == 'screw': one('screw', V(0, sg(y)*.10, 1.06), .42, o, at_)
        else: stick(g, 'jaw', V(0, sg(y)*.10, .98), .44, o, at_)
        continue
    if g == 'mill_room':
        if abs(x) < .25 and abs(y) < .16 and z > C.PZ - .070 and n != 'screw' or n == 'pad': stick('vise' + w, 'jaw', V(0, 0, .86), .46, o, at_); continue
        if n == 'screw' and abs(x) < .23 and z > C.PZ - .06: one('screw', V(0, 0, .97), .45, o, at_); continue
        if x < -.42 and y > -.1 and y < .45 and z > 1.45 and z < 2.0 and s.z < .5 and m in ('cast', 'charcoal', 'steel', 'ground', 'carbide'):          # the tool wheel, swung out to face us
            D0 = V(.40, .02, .72)
            if s.y > .3 or m == 'cast': stick('wheel', 'bracket', D0, .43, o, at_)
            elif m == 'steel': stick('grips', 'bracket', D0 + V(.05, 0, 0), .42, o, at_)
            elif m == 'ground': one('cutter', D0 + V(.14, 0, 0), .40, o, at_)
            else: one('cutter', D0 + V(.18, 0, 0), .38, o, at_)
            continue
        if x < -.28 and .1 < y < .25 and z < 1.25 and n in ('box', 'lathe'): stick('probe', 'sensor', V(-.25, -.30, .35), .47, o, at_); continue
        if n in ('screw', 'disc', 'cyl') and abs(x) < .4 or m in ('cast', 'paint', 'oxide') and abs(x) < .5 or m == 'ground' and abs(x) < .35: bpy.data.objects.remove(o); continue      # the simple table: ours takes its place
        if n == 'screw': one('screw', UP(r*.2, .2, .1), .34, o, at_); continue
        if m == 'rubber': one('fluid', UP(r*.1, 0, -.1), .30, o, at_); continue
        if s.x > .8 and y > .4 and s.z < .2: k = (z - .58)/.152; stick('cover%d' % round(k), 'skin', UP(0, .05 + .05*k, -.3 + .05*k), .36 - .008*k, o, at_); continue
        one('skin', UP(r*.10 if abs(x) > .3 else 0, 0, .1), .33, o, at_); continue
    # The body.
    if y < -.77 and x > .5:
        PD = V(.75, -1.75, -.10)
        if n in ('tube', 'cyl'): one('bracket', PD + V(0, .30, .22), .12, o, at_)
        elif n == 'face' and s.z > .5: one('skin', PD, .10, o, at_)
        elif m == 'screen' or s.x > .3 and z > 1.55: stick('screen', 'glass', PD + V(0, -.34, 0), .06, o, at_)
        elif m == 'yellow' or z < 1.38 and s.x > .3: stick('stopplate', 'control', PD + V(0, -.42, 0), .065, o, at_)
        else: stick('keys', 'control', PD + V(0, -.20, 0), .07, o, at_)
        continue
    if n == 'tube' and m == 'charcoal': one('bracket', UP(.3, -.5, 0), .13, o, at_); continue
    if y < -.45 and z < 2.42 and abs(x) < 1.0 and not s.y > .9:
        if n == 'screw': one('screw', UP(0, -.9, .02), .17, o, at_)
        elif n == 'side': one('skin', UP(0, -.5, .0), .27, o, at_)
        elif s.z > 1: one('skin', UP(0, -.66, 0), .24, o, at_)
        else: one('bracket' if m == 'steel' else 'skin', UP(0, -.8 if m != 'steel' else -.88, 0), .20, o, at_)
        continue
    if z > 2.36: k = 'coll' if x < -.4 and abs(y - .95) < .3 and s.z > .01 and n in ('lathe', 'box') and s.x < .5 else 'elec' if x > .4 and .7 < y < 1.3 else 'duct' if n in ('tube', 'ring') and x < -.4 else 'ramcap' if abs(x) < .3 and s.y < 1 else None
    if z > 2.36:
        if k: stick(k, {'coll': 'skin', 'elec': 'motor', 'duct': 'skin', 'ramcap': 'skin'}[k], UP(0, 0, {'coll': .5, 'elec': .5, 'duct': .8, 'ramcap': .55}[k]), .22, o, at_)
        elif s.y > 1.5: one('skin', UP(0, 0, .25), .30, o, at_)
        else: one('bracket', UP(0, 0, .5), .17, o, at_)
        continue
    if y > 1.68 and s.z > .3 and abs(x) < .9:
        if m == 'charcoal': one('fluid', V(1.2, 2.2, .1), .34, o, at_)
        else: bpy.data.objects.remove(o)
        continue
    if z < .2: bpy.data.objects.remove(o); continue
    if n == 'tube' and abs(x) > .85: one('control', UP(r*.55, .1, .1), .15, o, at_); continue
    if abs(x) > .95:
        if n in ('cyl', 'screw'): one('screw', UP(r*1.0, 0, .02), .14, o, at_); continue
        k = m + n + w; d = r*(.38 if m == 'dark' and s.y > 1.5 else .92 if m == 'charcoal' and s.z < .1 else .80 if m in ('charcoal', 'dark') else .62)
        stick(('vents' + w) if m == 'charcoal' and s.z < .1 else 'skin%d' % len(P), 'skin', UP(d, 0, .05), .23 + .03*(m == 'dark'), o, at_); continue
    one('skin', UP(0, 0, .1), .3, o, at_)

# One mesh for the core, one for the skins. ------------------------------------------------
P = [q for q in P if q.objs]; mats = sorted({o.data.materials[0].name.split('.')[0] for q in P for o in q.objs}); table = []; out_ = []; t0 = time.time()
def shade(me, rays=28, far=.16):
    """How open each corner of a piece is to the light, seen from the piece alone."""
    me.calc_loop_triangles(); co = [v.co.copy() for v in me.vertices]; tree = BVHTree.FromPolygons(co, [tuple(t.vertices) for t in me.loop_triangles]); seen = {}; res = np.ones(len(me.loops), 'f4'); k = (np.arange(rays) + .5)/rays; ph = np.arange(rays)*2.39996; dirs = [(math.sqrt(a)*math.cos(p), math.sqrt(a)*math.sin(p), math.sqrt(1 - a)) for a, p in zip(k, ph)]
    for i, l in enumerate(me.loops):
        n = me.corner_normals[i].vector; key = (l.vertex_index, round(n.x, 1), round(n.y, 1), round(n.z, 1))
        if key not in seen:
            u = n.orthogonal().normalized(); w = n.cross(u); p = co[l.vertex_index] + n*.0012; o = 0.
            for a, b, c in dirs:
                h = tree.ray_cast(p, u*a + w*b + n*c, far)
                if h[0] is not None: o += 1 - (h[3]/far)**.7
            seen[key] = 1 - o/rays
        res[i] = seen[key]
    return res
for skin, nm in ((0, 'core'), (1, 'skin')):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('id'); uo = bm.loops.layers.uv.new('open'); N = []
    for i, q in enumerate(P):
        if q.skin != skin:
            if skin == 0 and 0: pass
            continue
        lo, hi = np.full(3, 9e9), np.full(3, -9e9); q0 = len(bm.faces); tally = {}
        for o in q.objs:
            bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = bpy.data.meshes.new_from_object(e); me.transform(o.matrix_world)
            if o.matrix_world.determinant() < 0: me.flip_normals()
            v = np.empty(len(me.vertices)*3, 'f4'); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); lo = np.minimum(lo, v.min(0)); hi = np.maximum(hi, v.max(0)); mi = mats.index(o.data.materials[0].name.split('.')[0])
            ao = np.ones(len(me.loops), 'f4') if FAST or len(me.vertices) < 40 or skin else shade(me); before = len(bm.faces); cn = [l.vector.copy() for l in me.corner_normals]; bm.from_mesh(me); bm.faces.ensure_lookup_table(); k = 0; nm_ = o.name.split('.')[0]; tally[nm_] = tally.get(nm_, 0) + sum(len(f.verts) - 2 for f in bm.faces[before:])
            for f in bm.faces[before:]:
                f.smooth = True
                for l in f.loops: l[uv].uv = ((i + .5)/2048, (mi + .5)/64); l[uo].uv = (float(ao[k]), 0); N.append(cn[k]); k += 1
        q.lo, q.hi = lo, hi
        if 'count' in ARGS: print(i, q.key, sum(len(p.verts) - 2 for p in bm.faces[q0:]) if not bm.faces.ensure_lookup_table() else 0, dict(sorted(tally.items(), key=lambda a: -a[1])[:4]))
    me = bpy.data.meshes.new(nm); bm.to_mesh(me); bm.free(); me.normals_split_custom_set(N); o = bpy.data.objects.new(nm, me); bpy.context.collection.objects.link(o); me.materials.append(mat('paint')); out_.append(o)
    for l in [l.name for l in me.uv_layers if l.name not in ('id', 'open')]: me.uv_layers.remove(me.uv_layers[l])
    print(nm, tris([o]), 'triangles', sum(q.skin == skin for q in P), 'pieces', round(time.time() - t0), 's')
r3 = lambda v: [round(float(a), 3) for a in v]
for q in P: table.append([q.key, *r3((q.lo + q.hi)/2), *r3((q.hi - q.lo)/2), *r3(q.d), round(q.t + float(rnd.uniform(0, .008)), 3)])
from collections import Counter; print(len(P), Counter(t[0] for t in table))
json.dump(dict(mats=mats, pieces=table), open(OUT + '/copy-hero.json', 'w'), separators=(',', ':'))
PACK = '/tmp/claude-0/s/183803141104/scratchpad/hall/node_modules/.bin/gltfpack'
for o, sis in zip(out_, ((.52, .10), (.5, .2))):      # each twice: to look at, and a light one for shadows and the floor's mirror
    raw_ = TMP + 'hero-%s-raw.glb' % o.name; export(raw_, [o])
    for si, end in zip(sis, ('', '-low')): subprocess.run([PACK, '-i', raw_, '-o', OUT + '/copy-hero-%s%s.glb' % (o.name, end), '-cc', '-kn', '-km', '-kv', '-vpf', '-vp', '16', '-vtf', '-vn', '8' if end else '10', '-si', str(si), '-se', '0.004' if end else '0.0004'] + (['-sa'] if end else []))
