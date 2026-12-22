"""The cell: three small five-axis mills, one robot on a floor rail, a gauge.

python models/cell.py [look]     writes cell.glb (hero) and cell-far.glb (light)

Metres. X runs along the rail, +Y points at the mills, Z is up; in the page that
is x, -z, y. The origin is on the floor under the middle of the rail. Only one
mill is in the file, at MILLS[0]; the page places the other two (night-cell.js).
Every node that moves has its own origin on its axis:
 mill > mill_doorL, mill_doorR (slide in x), mill_glassL/R, mill_head (ram, z) >
        mill_tool / mill_stub (spin), jaw1f jaw1b jaw2f jaw2b, mill_stop, mill_room
 carriage > j0 > j1 > j2 > j3 > j4 > j5 > j6 > grip > fingerA1 A2 B1 B2, wrist_lamp
 rail, link (one link of the cable chain), rack, gauge > gauge_head, gauge_pin
 stand (good tray), red, cart, bin > bin_chips, air > valve, needle
 fence_ends, fence_front, gate_frame > gate_lamp, gate (turns about its hinge)
Loose things, one of each, standing at the origin: block, half, mount, other, curl, snapped.
"""
from kit import *
LOOK = 'look' in sys.argv and __name__ == '__main__'; TMP = '/tmp/forge/night/'
MILLS = [1.0, -2.1, -5.2]; MY = 1.55; PZ = 1.10          # where the part sits in a mill
VISE = .115                                              # half the gap between the two vises
RAIL = (-6.2, 5.9); CAR = .36                            # rail ends, top of the carriage
D1, A1, L2, A3, L4, D6 = .48, .15, .72, .12, .74, .11    # the arm; the same numbers are in sim/arm.js
rnd = np.random.default_rng(11)
def side(pts, x0, x1, m, r=.004, seg=2, name='side'): return prism(pts, x1 - x0, (x0, 0, 0), m, r, seg, (90, 0, 90), name)   # outline in (y, z)
def face(pts, y0, y1, m, r=.003, seg=2, holes=(), name='face'):   # outline in (x, z), from y0 back to y1
    return prism(pts, y1 - y0, (0, y1, 0), m, r, seg, (90, 0, 0), name, holes)
def rect(x0, z0, x1, z1, r=0, n=4): return rounded(x1 - x0, z1 - z0, r, n, (x0 + x1) / 2, (z0 + z1) / 2) if r else [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
def screw(at, r=.005, rot=(0, 0, 0), m='oxide'): return lathe([(0, r * .45), (r * .5, r * .45), (r * .56, r * .95), (r * .88, r * .95), (r, r * .7), (r, 0)], at, m, 10, rot, 'screw', smooth=40)
def disc(r, h, at, rot, m, c=.002, n=48): return cyl(r, h, at, m, c, n, rot)
XP, XN, YP, YN = (0, 90, 0), (0, -90, 0), (-90, 0, 0), (90, 0, 0)      # turn a part made along Z to point along an axis
nodes = {}; world = {}
def node(name, objs, pivot=(0, 0, 0), parent=None):
    """One named piece, with its origin on its own axis."""
    p = Vector(pivot); o = join([q for q in objs if q], name) if objs else bpy.data.objects.new(name, None)
    if not objs: bpy.context.collection.objects.link(o)
    else: o.data.transform(Matrix.Translation(-p))
    if parent: o.parent = nodes[parent]; o.location = p - world[parent]
    else: o.location = p
    nodes[name] = o; world[name] = p; return o
def moved(objs, d):
    for o in objs: o.location += Vector(d)
    return objs

# Mill ------------------------------------------------------------------------
def mill():
    F, H = -.66, 2.40; S = []
    def pillar(x0, x1):
        S.append(side([(-.30, .12), (-.585, .12), (-.625, .30), (F, .80), (F, 2.08), (-.60, 2.33), (-.52, H), (-.30, H)], x0, x1, 'paint', .018, 4))
    pillar(-1.0, -.505); pillar(.505, 1.0)
    S.append(side([(-.30, 2.09), (F + .004, 2.09), (-.597, 2.33), (-.52, H), (-.30, H)], -.5, .5, 'paint', .016, 4))
    S.append(side([(-.30, .12), (-.585, .12), (-.625, .30), (F + .004, .765), (-.30, .765)], -.5, .5, 'paint', .016, 4))
    # Dark band behind the doors, so the front reads as one machine.
    for x0, x1 in ((-.985, -.512), (.512, .985)): S.append(box((x1 - x0, .012, 1.27), ((x0 + x1) / 2, F - .002, 1.43), 'charcoal', .005, 2))
    # Chip drawer, its handle, and a lip that catches drips.
    S += [face(rect(-.42, .2, .42, .52, .02), -.655, -.61, 'charcoal', .004), tube([(-.12, -.655, .45), (-.12, -.69, .45), (-.1, -.7, .45), (.1, -.7, .45), (.12, -.69, .45), (.12, -.655, .45)], .008, 'steel', 12)]
    S += [box((1.06, .07, .012), (0, -.69, .772), 'steel', .003, 2, (8, 0, 0)), box((1.9, .035, .02), (0, -.675, 2.098), 'dark', .004), box((1.9, .03, .026), (0, -.675, .748), 'dark', .004)]
    for x in np.linspace(-.9, .9, 7): S += [screw((x, -.694, 2.098), .004, YN)]
    # Sides: two skins each with a shadow gap, vents, quarter-turn locks.
    for s in (-1, 1):
        S.append(box((.02, 1.98, 2.2), (s * .975, .70, 1.24), 'dark', .004))
        for y0, y1 in ((-.292, .70), (.71, 1.69)):
            S.append(box((.014, y1 - y0, 2.22), (s * .993, (y0 + y1) / 2, 1.26), 'paint', .006, 3))
            for z in (.24, 2.28):
                for y in (y0 + .05, y1 - .05): S.append(disc(.011, .006, (s * .999, y, z), XP if s > 0 else XN, 'steel', .001, 16))
        for i in range(12): S.append(box((.012, .42, .012), (s * 1.0, 1.2, .5 + i * .032), 'charcoal', .003, 1, (0, s * 28, 0)))
        S.append(box((.008, .46, .42), (s * .9995, 1.2, .676), 'dark', .003))
        S.append(box((.012, .30, .20), (s * 1.0, 1.25, 1.72), 'charcoal', .006, 3))                 # cable plate
        S += [tube([(s * 1.0, 1.15 + i * .06, 1.72), (s * 1.05, 1.15 + i * .06, 1.74), (s * 1.06, 1.15 + i * .06, 1.95), (s * 1.0, 1.15 + i * .06, 2.3), (s * .9, 1.15 + i * .05, 2.46)], .013, 'rubber', 10) for i in range(3)]
    # Roof: mist collector, ram cover, cable tray, lifting eyes.
    S += [box((1.96, 1.98, .02), (0, .70, H - .03), 'charcoal', .005), box((.52, .62, .34), (0, .12, H + .13), 'paint', .03, 4), box((.46, .02, .24), (0, -.195, H + .14), 'charcoal', .006, 2)]
    S += [box((.4, .006, .008), (0, -.207, H + .06 + i * .022), 'dark', .002, 1) for i in range(8)]
    S += [lathe([(0, 0), (.19, 0), (.2, .01), (.2, .34), (.185, .37), (.10, .39), (.10, .47), (.092, .48), (0, .48)], (-.62, .95, H - .02), 'paint', 56), lathe([(.201, 0), (.206, .003), (.206, .02), (.201, .023)], (-.62, .95, H + .06), 'steel', 56), lathe([(.201, 0), (.206, .003), (.206, .02), (.201, .023)], (-.62, .95, H + .24), 'steel', 56)]
    S += [box((.06, .05, .04), (-.62, .742, H + .07 + dz), 'steel', .004) for dz in (0, .18)]
    S += [tube([(-.62, .95, H + .46), (-.62, .95, H + .62), (-.62, 1.1, H + .72), (-.62, 1.5, H + .72), (-.62, 1.8, H + .72)], .078, 'steel', 24)] + [ring(.079, .086, .02, (-.62, 1.2 + i * .12, H + .72), 'steel', .002, 32, YP) for i in range(5)]
    S += [box((.30, .5, .26), (.6, 1.0, H + .12), 'charcoal', .01, 3), ring(.05, .085, .012, (.6, 1.0, H + .25), 'dark', .002, 36)] + [box((.16, .01, .01), (.6, 1.0, H + .262), 'steel', .002, 1, (0, 0, a)) for a in (0, 60, 120)]
    for x in (-.85, .85):
        for y in (-.2, 1.55): S += [lathe([(.012, -.006), (.024, -.006), (.026, 0), (.024, .006), (.012, .006), (.01, 0)], (x, y, H + .02), 'steel', 20, YP, close=True)]
    # Back: electrics cabinet, chiller, coolant tank on wheels.
    S += [box((1.15, .3, 1.85), (-.38, 1.85, 1.2), 'paint', .012, 3), box((.55, .42, 1.1), (.62, 1.92, .7), 'charcoal', .012, 3), box((1.5, .5, .36), (0, 1.95, .24), 'steel', .01, 2)]
    # Plinth, levelling feet with their pads.
    S += [box((1.86, 2.05, .09), (0, .62, .105), 'cast', .01, 2)]
    for x in (-.86, 0, .86):
        for y in (-.36, .62, 1.55): S += [cyl(.03, .05, (x, y, .02), 'steel', .003, 20), lathe([(0, 0), (.055, 0), (.06, .006), (.05, .022), (0, .022)], (x, y, 0), 'cast', 28)]
    # Pendant on a swing arm at the right-hand pillar.
    px, py = .78, -.835
    S += [tube([(.93, -.60, 2.36), (.93, -.70, 2.36), (.93, -.80, 2.33), (.93, py, 2.24), (.93, py, 1.95)], .022, 'charcoal', 16), cyl(.032, .05, (.93, py, 1.92), 'dark', .003, 24)]
    q = [face(rect(px - .20, 1.24, px + .20, 1.92, .025, 6), py - .035, py + .035, 'charcoal', .008, 3)]
    q += [face(rect(px - .165, 1.60, px + .165, 1.87, .01), py - .038, py - .03, 'dark', .002), box((.306, .003, .236), (px, py - .0385, 1.737), 'screen', .001, 1)]
    for r in range(4):
        for c in range(9): q.append(box((.022, .007, .018), (px - .148 + c * .029, py - .037, 1.56 - r * .026), 'white' if (r + c) % 5 else 'plastic', .003, 2))
    q += [lathe([(0, 0), (.026, 0), (.026, .01), (.018, .014), (.018, .022), (0, .022)], (px + .125, py - .034, 1.40), 'plastic', 32, YN), lathe([(.03, 0), (.036, 0), (.036, .003), (.03, .003)], (px + .125, py - .034, 1.40), 'white', 32, YN, close=True)]
    q += [lathe([(0, 0), (.014, 0), (.014, .012), (.012, .014), (0, .014)], (px + x, py - .034, 1.31), m, 24, YN) for x, m in ((-.15, 'teal'), (-.105, 'white'), (-.06, 'white'))]
    q += [face(rect(px - .165, 1.27, px + .165, 1.365, .01), py - .0372, py - .03, 'dark', .002), lathe([(0, 0), (.03, 0), (.03, .004), (0, .004)], (px + .13, py - .035, 1.315), 'yellow', 36, YN)]
    S += q
    body = node('mill', S, (0, 0, 0))
    # The red button: the one thing here a hand is meant to hit.
    node('mill_stop', [lathe([(0, 0), (.012, 0), (.012, .016), (.021, .018), (.0225, .024), (.021, .03), (.012, .034), (0, .035)], (px + .13, py - .038, 1.315), 'red', 40, YN)], (px + .13, py - .038, 1.315), 'mill')
    node('mill_sign', [box((.62, .004, .014), (0, F + .002, 2.135), 'lampLow', .001, 1)], (0, F, 2.135), 'mill')
    # Doors: a frame, a rubber seal, a deep window, a handle.
    for s, n in ((-1, 'L'), (1, 'R')):
        x0, x1 = (-.518, -.002) if s < 0 else (.002, .518); y = F - .012
        hole = rect(x0 + .062, .90, x1 - .062, 1.98, .035, 6); lip = rect(x0 + .046, .884, x1 - .046, 1.996, .045, 6)
        D = [face(rect(x0, .775, x1, 2.085, .012), y - .045, y, 'dark', .006, 3, [hole]), face(lip, y - .049, y - .04, 'rubber', .002, 2, [hole]), face(lip, y - .004, y + .003, 'rubber', .001, 1, [hole])]
        hx = -s * .036 + (x0 if s > 0 else x1) + s * .064
        D += [tube([(hx, y - .045, 1.62), (hx, y - .085, 1.62), (hx, y - .095, 1.6), (hx, y - .095, 1.26), (hx, y - .085, 1.24), (hx, y - .045, 1.24)], .011, 'steel', 14)] + [disc(.018, .006, (hx, y - .044, z), YN, 'steel', .001, 24) for z in (1.62, 1.24)]
        D += [screw((x, y - .045, z), .0045, YN) for x in (x0 + .025, x1 - .025) for z in (.8, 1.1, 1.75, 2.06)]
        # The strip that wipes the glass and the drip rail under it.
        D += [box((x1 - x0 - .13, .012, .008), ((x0 + x1) / 2, y - .05, .893), 'steel', .002, 1)]
        node('mill_door' + n, D, (0, y, 0), 'mill')
        node('mill_glass' + n, [box((x1 - x0 - .1, .006, 1.11), ((x0 + x1) / 2, y - .022, 1.44), 'glass', 0, name='glass')], (0, y, 0), 'mill_door' + n)
    room(); ram()

def vise(x, soft):
    """A small vise. The second one has jaws cut to the part, and pads with an air hole."""
    z = PZ; S = [box((.118, .216, .034), (x, 0, z - .053), 'ground', .003, 3), box((.104, .21, .012), (x, 0, z - .031), 'steel', .001), cyl(.0075, .23, (x, -.115, z - .05), 'bright', rot=YP, n=24)]
    S += [lathe([(0, 0), (.011, 0), (.012, .001), (.012, .009), (0, .009)], (x, -.108, z - .05), 'oxide', 6, YN, smooth=20)] + [screw((x + a, b, z - .036), .0045) for a in (-.05, .05) for b in (-.094, .094)]
    prof = [(0, -.0035), (0, -.008), (-.0035, -.008), (-.0035, -.021), (-.012, -.021), (-.012, -.034), (.052, -.034), (.052, -.016), (.044, -.012), (.02, -.012), (.011, -.0035)]
    if soft: prof = [(0, .010), (0, -.0045), (-.006, -.0045), (-.006, -.021), (-.012, -.021), (-.012, -.034), (.052, -.034), (.052, -.016), (.044, -.012), (.022, -.012), (.016, .010)]
    n = '2' if soft else '1'
    for s in (1, -1):
        o = prism(prof, .1, (0, 0, 0), 'alu' if soft else 'ground', .0006, 2, name='jaw'); g = .0432 if soft else .0462
        o.data.transform(Matrix(((0, 0, 1, x - .05), (s, 0, 0, s * g), (0, 1, 0, z), (0, 0, 0, 1))))
        if s < 0: o.data.flip_normals()
        J = [o] + [screw((x + a, s * (g + .032), z - .0135), .0042) for a in (-.034, .034)]
        if not soft: J += [box((.0024, .0011, .0034), (x - .0475 + i * .00594, s * (g - .0002), z - .0058), 'steel', 0, name='tooth') for i in range(17)]
        node('jaw' + n + ('b' if s > 0 else 'f'), J, (x, 0, z), 'mill')
    if soft:   # Three pads the turned part rests on. Air leaves through the hole in each.
        for a in (90, 210, 330): S.append(lathe([(.0009, -.006), (.0009, 0), (.0062, 0), (.007, -.0008), (.007, -.027), (0, -.027)], (x + .0245 * math.cos(math.radians(a)), .0245 * math.sin(math.radians(a)), z), 'bright', 24, name='pad'))
    return S

def room():
    """Inside the mill: the same place as inside.glb, with fewer triangles and two vises."""
    X, Yb, Yf, Z0, Z1 = .62, .5, -.56, .52, 2.07; c = PZ; S = vise(-VISE, False) + vise(VISE, True)
    S += [box((.46, .27, .022), (0, 0, c - .08), 'ground', .003, 2)] + [screw((x, y, c - .069), .006) for x in (-.215, 0, .215) for y in (-.115, .115)]
    S += [cyl(.094, .02, (0, 0, c - .11), 'oxide', .001, 64), lathe([(0, 0), (.146, 0), (.1505, .0045), (.1505, .024), (.149, .0255), (0, .0255)], (0, 0, c - .135), 'ground', 72, smooth=24)]
    S += [lathe([(0, 0), (.16, 0), (.17, .012), (.17, .07), (.158, .082), (0, .082)], (0, 0, c - .218), 'cast', 64, smooth=26)]
    for s in (-1, 1):
        S += [prism([(-.075, c - .21), (.075, c - .21), (.082, c - .12), (.07, c + .02), (.035, c + .055), (-.035, c + .055), (-.07, c + .02), (-.082, c - .12)], .05, (s * .285 - .025, 0, 0), 'paint', .008, 3, (90, 0, 90))]
        S += [disc(.066, .02, (s * .317, 0, c - .035), XP if s > 0 else XN, 'cast', .003, 48), disc(.05, .008, (s * .335, 0, c - .035), XP if s > 0 else XN, 'ground', .001, 48)]
        S += [screw((s * .34, .04 * math.cos(math.radians(a)), c - .035 + .04 * math.sin(math.radians(a))), .0045, XP if s > 0 else XN) for a in range(0, 360, 45)]
        S += [box((.13, .15, .055), (s * .225, 0, c - .19), 'paint', .008, 3), box((.12, .3, .62), (s * .43, 0, c - .32), 'paint', .01, 3)]
    # Telescopic covers, one lapping the next.
    for i in range(10):
        z = Z0 + .06 + i * .152; S += [box((.86, .012, .154), (0, Yb - i * .0045, z), 'steel', .002, 1, (1.2, 0, 0)), box((.86, .02, .006), (0, Yb - .012 - i * .0045, z + .074), 'bright', .001, 1)]
    for s in (-1, 1):
        S += [box((.19, .02, Z1 - Z0), (s * .525, Yb - .03, (Z0 + Z1) / 2), 'charcoal', .004), box((.02, .03, Z1 - Z0), (s * .432, Yb - .045, (Z0 + Z1) / 2), 'steel', .003), box((.016, Yb - Yf, Z1 - Z0), (s * X, (Yb + Yf) / 2, (Z0 + Z1) / 2), 'charcoal', .002, 1)]
        S += [box((.012, .02, Z1 - Z0), (s * (X - .012), y, (Z0 + Z1) / 2), 'charcoal', .004, 2) for y in np.arange(Yf + .14, Yb, .2)] + [screw((s * .6, Yb - .042, z), .005, YN) for z in np.arange(Z0 + .1, Z1, .2)]
        S += [box((.34, Yb - Yf, .008), (s * .47, (Yb + Yf) / 2, Z0 + .11), 'steel', .002, 1, (0, -s * 38, 0))]
        S += [box((.05, .03, .74), (s * .55, Yf + .06, 1.42), 'dark', .006, 2, (0, 0, s * 38))]
        S += [box((.13, .02, Z1 - Z0), (s * .56, Yf - .01, (Z0 + Z1) / 2), 'charcoal', .003, 1)]
    S += [box((1.24, Yb - Yf, .02), (0, (Yb + Yf) / 2, Z0), 'steel', .002, 1), box((1.24, Yb - Yf, .02), (0, (Yb + Yf) / 2, Z1), 'charcoal', .002, 1), box((.72, .06, .03), (0, -.34, Z1 - .03), 'dark', .006, 2, (24, 0, 0)), box((1.1, .02, .26), (0, Yf - .01, .65), 'charcoal', .003, 1)]
    # Length sensor on a bracket, coolant hoses, a wash gun on its hook.
    S += [box((.05, .07, .16), (-.36, .17, c - .10), 'paint', .004), box((.03, .05, .1), (-.33, .17, c + .02), 'dark', .004, 2), lathe([(0, 0), (.017, 0), (.017, .022), (.010, .026), (.010, .034), (0, .035)], (-.30, .17, c + .05), 'bright', 28), box((.07, .03, .012), (-.32, .17, c + .044), 'steel', .002)]
    S += [tube([(-.6, .34, 1.7), (-.55, .36, 1.6), (-.54, .38, 1.35), (-.52, .33, 1.15), (-.44, .24, 1.02), (-.38, .19, 1.03)], .006, 'rubber', 10), tube([(.6, .2, 1.8), (.55, .22, 1.7), (.54, .24, 1.35), (.56, .22, .95), (.6, .2, .8)], .010, 'rubber', 12), tube([(.6, .26, 1.8), (.56, .28, 1.7), (.55, .29, 1.35), (.57, .27, .95), (.6, .26, .8)], .006, 'rubber', 10)]
    # Tool magazine on the left wall: every cutter has a twin.
    mc = Vector((-.545, .17, 1.72)); S += [disc(.045, .03, mc, XP, 'cast', .003, 32), disc(.20, .012, mc + Vector((.004, 0, 0)), XP, 'charcoal', .002, 48)]
    for i in range(14):
        a = i / 14 * math.tau; p = mc + Vector((.02, .175 * math.cos(a), .175 * math.sin(a))); r = (.0045, .003, .008, .0021)[(i // 2) % 4]; L = (.05, .036, .05, .03)[(i // 2) % 4]
        S += [box((.03, .05, .012), p, 'steel', .002, 1, (math.degrees(a), 0, 0)), lathe([(0, -.012), (.0315, -.012), (.0315, -.006), (.026, -.004), (.026, .004), (.0315, .006), (.0315, .012), (.02, .014), (.014, .055), (0, .055)], p + Vector((.012, 0, 0)), 'ground', 20, XP), cyl(r * 1.6, L, p + Vector((.066, 0, 0)), 'carbide', .001, 10, XP)]
    node('mill_room', S, (0, 0, 0), 'mill')
    L = [box((.026, .006, .68), (s * .5415, Yf + .0745, 1.42), 'lamp', .001, 1, (0, 0, s * 38)) for s in (-1, 1)] + [box((.66, .034, .006), (0, -.333, Z1 - .046), 'lamp', .001, 1, (24, 0, 0))]
    node('mill_lamp', L, (0, 0, 0), 'mill')
    # Curls left over from the parts before, in the corners and on the pallet.
    C = []; bm = bmesh.new()
    for i in range(420):
        x = .36 + .23 * float(rnd.beta(1.2, 2.4)); s = float(rnd.choice([-1, 1])); chip(bm, (s * x, float(rnd.uniform(-.42, .4)), Z0 + .118 + (x - .47) * .781 + rnd.uniform(0, .008)), rnd.uniform(.006, .015), 7)
    for i in range(70): chip(bm, (float(rnd.uniform(-.21, .21)), float(rnd.choice([-1, 1])) * rnd.uniform(.105, .13), c - .064), rnd.uniform(.004, .009), 7)
    o = solid(bm, 'chips', 'swarf')
    for p in o.data.polygons: p.use_smooth = True
    node('mill_chips', [o], (0, 0, 0), 'mill')

def chip(bm, at, size, n=9, turn=None):
    tw = rnd.uniform(1.8, 4.4); w = size * .36; R = size * rnd.uniform(.26, .42); q = Euler(turn or rnd.uniform(0, 6.28, 3)).to_matrix(); rows = []
    for i in range(n):
        a = i / (n - 1) * tw; p = Vector((R * math.cos(a) * (1 - .25 * i / n), R * math.sin(a) * (1 - .25 * i / n), size * .3 * i / n)); rows.append([bm.verts.new(Vector(at) + q @ (p + Vector((0, 0, s * w / 2)))) for s in (-1, 1)])
    for a, b in zip(rows, rows[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))

def ram():
    """Spindle nose and head. The origin is the cutter's tip."""
    h = [lathe([(.0225, .105), (.0415, .105), (.043, .107), (.043, .117), (.049, .118), (.049, .135), (.0505, .137), (.062, .1375), (.064, .14), (.064, .205), (.085, .218), (.085, .30), (0, .30)], (0, 0, 0), 'ground', 72, smooth=24)]
    h += [box((.24, .30, .34), (0, .07, .47), 'paint', .02, 4), box((.19, .02, .20), (0, -.082, .47), 'charcoal', .006, 2), box((.20, .5, .9), (0, .27, .78), 'paint', .02, 3)]
    h += [screw((x, -.093, z), .005, YN) for x in (-.08, .08) for z in (.39, .55)]
    for a in range(0, 360, 60):
        p = Vector((.066 * math.cos(math.radians(a + 30)), .066 * math.sin(math.radians(a + 30)), .17)); h += [lathe([(0, 0), (.004, 0), (.0062, .012), (.0062, .03), (0, .03)], p, 'brass', 12, (0, 0, 0)), ]
    h += [tube([(.085, .1, .3), (.13, .1, .33), (.15, .13, .5), (.13, .2, .7)], .010, 'rubber', 12), tube([(-.085, .1, .3), (-.12, .1, .34), (-.14, .14, .5), (-.12, .2, .7)], .007, 'rubber', 10)]
    node('mill_head', h, (0, 0, 0), 'mill'); nodes['mill_head'].location = (-VISE, 0, 1.50); world['mill_head'] = Vector((0, 0, 0))
    def holder(): return lathe([(.0051, .034), (.0095, .034), (.0105, .035), (.0145, .079), (.0205, .08), (.0205, .086), (.0315, .0865), (.0315, .0905), (.028, .0925), (.028, .0975), (.0315, .0995), (.0315, .1045), (.0225, .105), (0, .105)], (0, 0, 0), 'ground', 48, smooth=24)
    def fluted(z0, z1, jag=False):
        bm = bmesh.new(); g = []; R = .005; N = 36; rows = 16
        for i in range(rows + 1):
            z = z0 + (z1 - z0) * i / rows; fade = max(0, min(1, (z - .024) / .004)); row = []
            for j in range(N):
                t = (j / N * 3) % 1; k = 1 if t < .16 else .95 - .34 * math.sin(math.pi * (t - .16) / .84) ** .8; k = k * (1 - fade) + fade; a = -j / N * math.tau - z * 180
                row.append(bm.verts.new((R * k * math.cos(a), R * k * math.sin(a), z + (.0035 * math.sin(a * 2 + 1) + rnd.uniform(-.0008, .0008) if jag and not i else 0))))
            g.append(row)
        for a, b in zip(g, g[1:]):
            for j in range(N): bm.faces.new((a[j], a[(j + 1) % N], b[(j + 1) % N], b[j]))
        bm.faces.new(g[0][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, 'flute', 'carbide')
        for p in o.data.polygons: p.use_smooth = True
        o.data.set_sharp_from_angle(angle=math.radians(36)); return o
    node('mill_tool', [holder(), fluted(0, .036)], (0, 0, 0), 'mill_head'); node('mill_stub', [holder(), fluted(.014, .036, True)], (0, 0, 0), 'mill_head')
    q = fluted(0, .0145); node('snapped', [q], (0, 0, 0))

# Robot ------------------------------------------------------------------------
def robot():
    z = CAR; node('carriage', [box((.80, .74, .045), (0, 0, z - .0225), 'cast', .006, 3), box((.60, .52, .05), (0, 0, z - .065), 'charcoal', .004)]
        + [box((.10, .07, .045), (x, y, z - .062), 'steel', .004) for x in (-.32, .32) for y in (-.24, .24)] + [screw((x, y, z), .008) for x in (-.36, -.12, .12, .36) for y in (-.33, .33)]
        # Drive motor and its gearbox, a small tray for a part on its way, the chain bracket.
        + [box((.13, .13, .10), (-.31, -.29, z + .05), 'charcoal', .008, 3), cyl(.05, .17, (-.31, -.29, z + .10), 'dark', .004, 32), cyl(.052, .02, (-.31, -.29, z + .27), 'charcoal', .003, 32)]
        + [box((.24, .20, .012), (.27, .245, z + .10), 'steel', .003), box((.24, .008, .035), (.27, .145, z + .115), 'steel', .002), box((.24, .008, .035), (.27, .345, z + .115), 'steel', .002), box((.008, .20, .035), (.15, .245, z + .115), 'steel', .002), box((.008, .20, .035), (.39, .245, z + .115), 'steel', .002), box((.22, .18, .006), (.27, .245, z + .109), 'rubber', .001, 1), box((.05, .05, .10), (.27, .245, z + .05), 'cast', .004)]
        + [box((.16, .10, .04), (.0, -.41, z - .03), 'steel', .004), box((.10, .06, .03), (.0, -.44, z - .06), 'dark', .003)], (0, 0, 0))
    A = 'arm'; o = Vector((0, 0, z))
    B = [lathe([(0, 0), (.20, 0), (.205, .004), (.205, .022), (.175, .034), (.160, .05), (.155, .10), (.172, .125), (.176, .15), (.170, .165), (0, .165)], o, A, 72, smooth=30)] + [screw(o + Vector((.187 * math.cos(a), .187 * math.sin(a), .026)), .0075) for a in np.arange(0, 6.28, math.tau / 8)]
    B += [box((.17, .09, .11), o + Vector((0, -.175, .075)), 'charcoal', .01, 3)] + [cyl(.02, .025, o + Vector((x, -.22, .08)), 'steel', .002, 20, YN) for x in (-.05, 0, .05)]
    node('j0', B, o, 'carriage')
    # Turret: a casting that leans forward to the shoulder.
    p = o + Vector((0, 0, .165)); q = o + Vector((0, A1, D1))
    T = [lathe([(0, 0), (.168, 0), (.170, .003), (.170, .035), (.150, .052), (0, .052)], p, A, 72, smooth=30)]
    T += moved([side([(-.165, .20), (.13, .20), (.22, .30), (.272, .42), (.274, .53), (.225, .598), (.13, .603), (.045, .56), (-.02, .45), (-.12, .40), (-.172, .34)], -.105, .062, A, .022, 4)], o)
    T += moved([side([(-.13, .235), (.10, .235), (.165, .31), (.12, .36), (-.09, .345), (-.135, .31)], .055, .068, 'charcoal', .006, 2), side([(-.13, .235), (.10, .235), (.165, .31), (.12, .36), (-.09, .345), (-.135, .31)], -.112, -.098, 'charcoal', .006, 2)], o)
    T += [disc(.128, .035, q + Vector((.062, 0, 0)), XP, A, .006, 64), disc(.122, .03, q + Vector((-.105, 0, 0)), XN, A, .006, 64), disc(.075, .05, q + Vector((-.13, 0, 0)), XN, 'charcoal', .004, 48), disc(.058, .16, q + Vector((-.175, 0, 0)), XN, 'dark', .004, 40), disc(.061, .03, q + Vector((-.335, 0, 0)), XN, 'charcoal', .004, 40)]
    T += [screw(q + Vector((-.135, .105 * math.cos(a), .105 * math.sin(a))), .006, XN) for a in np.arange(0, 6.28, math.tau / 10)]
    T += [cyl(.055, .20, o + Vector((-.01, -.09, .38)), 'dark', .004, 40), cyl(.058, .03, o + Vector((-.01, -.09, .575)), 'charcoal', .004, 40), box((.05, .04, .04), o + Vector((-.01, -.15, .53)), 'steel', .004), box((.05, .04, .04), q + Vector((-.30, 0, .065)), 'steel', .004)]
    node('j1', T, p, 'j0')
    # Upper arm, off to one side so the forearm can fold past it.
    def arc(c, r, a0, a1, n=12): return [(c[0] + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), c[1] + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
    out = arc((0, 0), .118, 180, 360, 18) + [(.098, .16), (.082, .36), (.080, L2 - .12)] + arc((0, L2), .100, -5, 185, 18) + [(-.080, L2 - .12), (-.082, .36), (-.098, .16)]
    U = [side(out, .098, .172, A, .012, 3), side([(-.055, .20), (.055, .20), (.05, L2 - .19), (-.05, L2 - .19)], .166, .176, 'charcoal', .012, 3)]
    U += [disc(.090, .020, (.172, 0, 0), XP, A, .005, 56), disc(.075, .022, (.172, 0, L2), XP, A, .005, 56), disc(.055, .008, (.192, 0, 0), XP, 'charcoal', .003, 40), disc(.045, .008, (.194, 0, L2), XP, 'charcoal', .003, 40)]
    U += [screw((.192, .072 * math.cos(a), .072 * math.sin(a)), .0055, XP) for a in np.arange(.2, 6.28, math.tau / 8)] + [screw((.194, .06 * math.cos(a), L2 + .06 * math.sin(a)), .0048, XP) for a in np.arange(.2, 6.28, math.tau / 8)]
    U += [box((.05, .03, .02), (.135, -.10, .17), 'dark', .004), box((.05, .03, .02), (.135, -.093, .50), 'dark', .004)]
    node('j2', moved(U, q), q, 'j1')
    # Elbow housing with the three wrist motors at the back.
    e = q + Vector((0, 0, L2)); E = [disc(.098, .032, (.066, 0, 0), XP, A, .005, 56), disc(.090, .03, (-.105, 0, 0), XN, A, .005, 56), disc(.055, .13, (-.13, 0, 0), XN, 'dark', .004, 40), disc(.058, .028, (-.255, 0, 0), XN, 'charcoal', .004, 40)]
    E += [side(arc((0, 0), .098, 200, 330, 12) + [(.15, .035), (.158, .06), (.158, .185), (.14, .205), (-.15, .205), (-.175, .185), (-.175, .05), (-.13, -.01)], -.108, .068, A, .016, 3)]
    E += [box((.13, .012, .13), (-.02, -.178, .122), 'charcoal', .004)] + [disc(.034, .12, (x, -.182, z0), YN, 'dark', .003, 32) for x, z0 in ((-.062, .155), (.022, .155), (-.02, .085))] + [disc(.036, .02, (x, -.30, z0), YN, 'charcoal', .003, 32) for x, z0 in ((-.062, .155), (.022, .155), (-.02, .085))]
    E += [side([(-.10, .06), (.10, .06), (.12, .10), (.11, .175), (-.11, .175), (-.13, .13)], .064, .074, 'charcoal', .006, 2)] + [screw((-.135, .074 * math.cos(a), .074 * math.sin(a)), .005, XN) for a in np.arange(.2, 6.28, math.tau / 8)]
    E += [disc(.085, .016, (0, .150, A3), YP, 'charcoal', .003, 56)]
    node('j3', moved(E, e), e, 'j2')
    # Forearm and fork.
    f = e + Vector((0, .166, A3)); c = e + Vector((0, L4, A3)); W = L4 - .166
    F = [lathe([(0, 0), (.082, 0), (.084, .003), (.080, .05), (.066, .12), (.060, W - .27), (.066, W - .20), (.070, W - .15), (0, W - .15)], (0, 0, 0), A, 64, YP, smooth=30)]
    for s in (-1, 1): F += [side(rounded(.19, .10, .046, 10, W - .045, 0), *(sorted((s * .050, s * .076))), A, .008, 3), disc(.040, .010, (s * .076, W, 0), XP if s > 0 else XN, 'charcoal', .003, 40)] + [screw((s * .084, W + .03 * math.cos(a), .03 * math.sin(a)), .0035, XP if s > 0 else XN) for a in np.arange(.5, 6.28, math.tau / 6)]
    F += [box((.09, .07, .012), (0, .08, .076), 'charcoal', .004), ring(.0605, .066, .022, (0, .22, 0), 'dark', .002, 40, YP)]
    node('j4', moved(F, f), f, 'j3')
    G = [disc(.046, .096, (-.048, 0, 0), XP, A, .006, 48), lathe([(.036, 0), (.041, .02), (.042, .062), (.038, .072), (0, .072)], (0, 0, 0), A, 48, YP)]
    node('j5', moved(G, c), c, 'j4')
    k = c + Vector((0, .072, 0)); node('j6', moved([lathe([(0, 0), (.036, 0), (.0385, .003), (.0385, .030), (.0315, .031), (.0315, .038), (0, .038)], (0, 0, 0), 'steel', 56, YP)] + [screw((.029 * math.cos(a), .0345, .029 * math.sin(a)), .003, YP) for a in np.arange(0, 6.28, math.tau / 6)], k), k, 'j5')
    # Double gripper: one hand along the flange, one at right angles to it.
    g = c + Vector((0, D6, 0)); H = [lathe([(0, 0), (.046, 0), (.048, .002), (.048, .014), (0, .014)], (0, 0, 0), 'alu', 48, YP), box((.10, .105, .085), (0, .066, .012), 'alu', .005, 3), box((.128, .062, .062), (0, .144, 0), 'charcoal', .005, 3), box((.128, .062, .062), (0, .07, .084), 'charcoal', .005, 3)]
    H += [box((.118, .012, .030), (0, .176, 0), 'steel', .002), box((.118, .030, .012), (0, .07, .116), 'steel', .002)] + [screw((x, .066 + y, -.031), .0035, (180, 0, 0)) for x in (-.035, .035) for y in (-.035, .035)]
    H += [cyl(.006, .014, (s * .064, y, z0), 'brass', .001, 12, XP if s > 0 else XN) for s in (-1, 1) for y, z0 in ((.135, .015), (.155, .015), (.06, .09), (.08, .09))]
    H += [tube([(s * .076, .135, .015), (s * .10, .13, .02), (s * .105, .08, .03), (s * .085, .02, .02), (s * .055, -.02, .035)], .0035, 'teal' if s < 0 else 'rubber', 8) for s in (-1, 1)] + [tube([(s * .076, .06, .09), (s * .10, .05, .085), (s * .10, .0, .06), (s * .06, -.03, .045)], .0035, 'rubber', 8) for s in (-1, 1)]
    # The lamp and the camera it lights for, on one bracket under the hand.
    H += [box((.12, .05, .006), (0, .045, -.036), 'dark', .002), lathe([(0, 0), (.024, 0), (.026, .003), (.026, .042), (.022, .046), (.022, .043), (0, .043)], (-.034, .028, -.066), 'charcoal', 40, YP), box((.038, .05, .038), (.036, .05, -.060), 'dark', .004), lathe([(0, 0), (.013, 0), (.013, .012), (.011, .012), (.010, .008), (0, .008)], (.036, .075, -.060), 'lens', 28, YP)]
    H += [lathe([(.027, 0), (.029, .001), (.029, .004), (.027, .005)], (-.034, .036 + i * .008, -.066), 'dark', 32, YP, close=True) for i in range(3)]
    node('grip', moved(H, g), g, 'j6')
    node('wrist_lamp', [cyl(.0215, .001, g + Vector((-.034, .0716, -.066)), 'lamp', 0, 32, YP)], g + Vector((-.034, .072, -.066)), 'grip')
    for s, n in ((-1, '1'), (1, '2')):
        jb = [box((.016, .042, .030), (s * .064, .196, 0), 'steel', .003), box((.013, .062, .030), (s * .0625, .236, 0), 'alu', .003, 3), box((.004, .052, .022), (s * .0565, .238, 0), 'rubber', .0008, 1)] + [screw((s * .072, .196, z0), .003, XP if s > 0 else XN) for z0 in (-.008, .008)]
        ja = [box((.016, .030, .042), (s * .064, .07, .136), 'steel', .003), box((.013, .030, .062), (s * .0625, .07, .176), 'alu', .003, 3), box((.004, .022, .052), (s * .0565, .07, .178), 'rubber', .0008, 1)] + [screw((s * .072, y, .136), .003, XP if s > 0 else XN) for y in (.062, .078)]
        node('fingerB' + n, moved(jb, g), g, 'grip'); node('fingerA' + n, moved(ja, g), g, 'grip')

def rail():
    x0, x1 = RAIL; L = x1 - x0; m = (x0 + x1) / 2; S = []
    for y in (-.24, .24):
        S += [box((L, .13, .19), (m, y, .125), 'charcoal', .008, 2), box((L, .034, .030), (m, y, .235), 'bright', .004, 2), box((L, .05, .010), (m, y, .2235), 'steel', .002, 1), box((L, .02, .02), (m, y + (.075 if y > 0 else -.075), .20), 'yellow', .003, 1)]
        S += [screw((x, y, .250), .0045, m='steel') for x in np.arange(x0 + .1, x1, .24)]
        for x in np.arange(x0 + .25, x1, 1.0): S += [box((.14, .22, .018), (x, y + (.03 if y > 0 else -.03), .009), 'cast', .004), screw((x - .045, y + (.115 if y > 0 else -.115), .018), .009), screw((x + .045, y + (.115 if y > 0 else -.115), .018), .009)]
    S += [box((.10, .40, .12), (x, 0, .11), 'charcoal', .006) for x in np.arange(x0 + .25, x1, 1.0)] + [box((.03, .60, .20), (x, 0, .19), 'yellow', .008, 2) for x in (x0 + .015, x1 - .015)] + [disc(.03, .05, (x, y, .30), r, 'rubber', .006, 24) for x, r in ((x0 + .03, XP), (x1 - .03, XN)) for y in (-.12, .12)]
    # Rack teeth along the inside of one beam.
    bm = bmesh.new(); t = .02; n = int((L - .1) / t)
    for i in range(n):
        x = x0 + .05 + i * t; v = [bm.verts.new((x + a, b, c)) for b in (.150, .175) for a, c in ((0, .185), (.004, .200), (.011, .200), (.015, .185))]
        for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3)): bm.faces.new([v[k] for k in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); S += [solid(bm, 'teeth', 'steel'), box((L - .1, .025, .03), (m, .1625, .170), 'steel', .002, 1)]
    # Trough for the cable chain, on the side the camera sees.
    S += [box((L, .15, .006), (m, -.47, .035), 'steel', .002, 1), box((L, .005, .07), (m, -.395, .065), 'steel', .001, 1), box((L, .005, .07), (m, -.545, .065), 'steel', .001, 1)] + [box((.05, .17, .03), (x, -.47, .018), 'cast', .003, 1) for x in np.arange(x0 + .3, x1, 1.5)]
    node('rail', S)
    k = [side(rounded(.060, .040, .012, 2), *p, 'plastic', 0) for p in ((-.045, -.039), (.039, .045))] + [box((.078, .010, .004), (0, y, z), 'plastic', 0) for y in (-.015, .015) for z in (-.0175, .0175)] + [disc(.007, .003, (s * .045, .02, 0), XP if s > 0 else XN, 'dark', 0, 8) for s in (-1, 1)]
    k += [cyl(r, .052, (x, -.026, z), m, 0, 6, YP) for x, z, r, m in ((-.02, -.004, .010, 'rubber'), (.004, -.006, .008, 'rubber'), (.022, .002, .007, 'teal'))]
    node('link', k)

# Where parts come from and go to ------------------------------------------------
def station():
    x0, x1, y0, y1 = 3.42, 5.12, 1.03, 1.40; S = []
    for x in (x0, x1):
        for y in (y0 + .02, y1): S += [box((.045, .045, 1.88), (x, y, .97), 'charcoal', .004), lathe([(0, 0), (.035, 0), (.04, .006), (.02, .03), (0, .03)], (x, y, 0), 'cast', 20)]
    for i in range(6):
        z = .62 + i * .20
        S += [box((x1 - x0, .03, .028), ((x0 + x1) / 2, y, z - .02), 'steel', .003) for y in (y0 + .03, y1 - .03)] + [box((x1 - x0 - .05, .34, .003), ((x0 + x1) / 2, (y0 + y1) / 2, z - .004), 'steel', 0)]
        S += [box((.004, .30, .034), (x0 + .085 + j * .17, (y0 + y1) / 2 + .02, z + .013), 'steel', .001, 1) for j in range(10)] + [box((x1 - x0 - .06, .003, .024), ((x0 + x1) / 2, y0 + .012, z - .018), 'card', 0)]
    S += [box((x1 - x0 + .045, .02, .10), ((x0 + x1) / 2, y1, 1.86), 'charcoal', .004), box((.01, .4, .01), (x0, y0 + .19, .4), 'steel', .002, 1), box((.01, .4, .01), (x1, y0 + .19, .4), 'steel', .002, 1)]
    node('rack', S)
    # Gauge: black granite on a steel frame, a bridge, a probe that comes down.
    gx, gy = 2.74, 1.33; G = [box((.86, .62, .13), (gx, gy, .855), 'granite', .006, 3), box((.78, .54, .03), (gx, gy, .775), 'cast', .004)]
    for x in (-.35, .35):
        for y in (-.23, .23): G += [box((.07, .07, .70), (gx + x, gy + y, .40), 'charcoal', .006), cyl(.035, .03, (gx + x, gy + y, .02), 'rubber', .004, 24)]
    G += [box((.70, .05, .05), (gx, gy + y, .16), 'charcoal', .005) for y in (-.23, .23)]
    for x in (-.34, .34): G += [box((.10, .15, .50), (gx + x, gy + .10, 1.17), 'granite', .006, 3), box((.115, .17, .03), (gx + x, gy + .10, .935), 'steel', .003)]
    G += [box((.86, .13, .13), (gx, gy + .10, 1.485), 'granite', .006, 3), box((.80, .012, .03), (gx, gy + .03, 1.51), 'bright', .002), box((.80, .012, .03), (gx, gy + .03, 1.455), 'bright', .002), box((.78, .008, .006), (gx, gy + .028, 1.4825), 'gold', .001, 1)]
    G += [box((.17, .13, .015), (gx, gy - .13, .9275), 'steel', .002), lathe([(0, 0), (.016, 0), (.016, .02), (.0095, .022), (.0095, .027), (0, .028)], (gx - .036, gy - .13, .935), 'bright', 28), lathe([(0, 0), (.016, 0), (.016, .02), (.0095, .022), (.0095, .027), (0, .028)], (gx + .036, gy - .13, .935), 'bright', 28), lathe([(0, 0), (.021, 0), (.021, .05), (.0, .05)], (gx + .22, gy - .15, .92), 'bright', 40)]
    G += [tube([(gx + .43, gy + .2, 1.42), (gx + .5, gy + .24, 1.3), (gx + .48, gy + .26, .9), (gx + .4, gy + .2, .55)], .010, 'rubber', 10)]
    node('gauge', G)
    p = (gx, gy - .035, 1.4825); node('gauge_head', [box((.13, .07, .19), (gx, gy - .01, 1.4825), 'charcoal', .008, 3), box((.10, .012, .13), (gx, gy - .05, 1.4825), 'paint', .004)], p, 'gauge')
    node('gauge_pin', [box((.03, .03, .34), (gx, gy - .13, 1.47), 'bright', .003), cyl(.014, .05, (gx, gy - .13, 1.25), 'oxide', .002, 28), cyl(.002, .055, (gx, gy - .13, 1.197), 'ceramic', 0, 12), lathe([(3 * .001 * math.cos(a), 3 * .001 * math.sin(a)) for a in np.linspace(-1.57, 1.57, 9)], (gx, gy - .13, 1.195), 'ruby', 16), box((.036, .06, .06), (gx, gy - .09, 1.4825), 'steel', .003)], (gx, gy - .13, 1.195), 'gauge_head')
    # Good tray: a stepped stand, so that every finished part can be seen.
    tx, ty = 3.10, -1.16; R = [box((.045, .045, .70), (tx + x, ty + y, .37), 'charcoal', .004) for x in (-.44, .44) for y in (-.18, .20)] + [box((.94, .46, .03), (tx, ty + .01, .735), 'charcoal', .006), box((.88, .04, .04), (tx, ty - .18, .16), 'charcoal', .004), box((.88, .04, .04), (tx, ty + .20, .16), 'charcoal', .004)]
    for r in range(4):
        h = .012 + r * .046; y = ty - .135 + r * .092; R += [box((.86, .088, h), (tx, y, .75 + h / 2), 'wood', .003, 2)]
        for c in range(5):
            for dy in (-.0185, .0185): R.append(box((.10, .006, .020), (tx - .328 + c * .164, y + dy, .75 + h + .009), 'fabric', .002, 1))
    R += [box((.90, .010, .05), (tx, ty - .215, .765), 'wood', .003, 2)] + [cyl(.025, .02, (tx + x, ty + y, .0), 'rubber', .003, 20) for x in (-.44, .44) for y in (-.18, .20)]
    node('stand', R)
    def tub(x, y, w, d, z0, z1, m, legs=True, t=.006):
        q = [box((w, d, t), (x, y, z0), m, .002, 1)] + [box((w, t, z1 - z0), (x, y + s * d / 2, (z0 + z1) / 2), m, .002, 1) for s in (-1, 1)] + [box((t, d, z1 - z0), (x + s * w / 2, y, (z0 + z1) / 2), m, .002, 1) for s in (-1, 1)] + [box((w + .02, .018, .012), (x, y + s * d / 2, z1), m, .004) for s in (-1, 1)] + [box((.018, d + .02, .012), (x + s * w / 2, y, z1), m, .004) for s in (-1, 1)]
        if legs: q += [box((.035, .035, z0 - .02), (x + a * (w / 2 - .03), y + b * (d / 2 - .03), z0 / 2 + .01), 'charcoal', .003) for a in (-1, 1) for b in (-1, 1)] + [box((w - .06, .03, .03), (x, y + b * (d / 2 - .03), .2), 'charcoal', .003) for b in (-1, 1)]
        return q
    node('red', tub(4.22, -1.13, .44, .40, .68, .84, 'red') + [box((.42, .38, .008), (4.22, -1.13, .688), 'rubber', .002, 1)])
    cx, cy = 5.05, -1.13; node('cart', tub(cx, cy, .72, .50, .60, .66, 'steel', False) + [box((.03, .03, .95), (cx + a * .34, cy + b * .23, .55), 'steel', .004) for a in (-1, 1) for b in (-1, 1)] + [box((.70, .48, .012), (cx, cy, .25), 'steel', .003), tube([(cx + .34, cy - .23, 1.02), (cx + .44, cy - .23, 1.04), (cx + .46, cy, 1.04), (cx + .44, cy + .23, 1.04), (cx + .34, cy + .23, 1.02)], .013, 'steel', 12)]
        + [q for a in (-1, 1) for b in (-1, 1) for q in (cyl(.05, .028, (cx + a * .32 - .014, cy + b * .21, .05), 'rubber', .006, 28, XP), box((.05, .03, .05), (cx + a * .32, cy + b * .21, .10), 'steel', .004))])
    # A small steel skip of chips from the day.
    bx, by = 1.75, -1.42; K = []; bm = bmesh.new(); T0 = [(-.24, -.17, .14), (.24, -.17, .14), (.24, .17, .14), (-.24, .17, .14)]; T1 = [(-.34, -.25, .50), (.34, -.25, .50), (.34, .25, .50), (-.34, .25, .50)]
    a = [bm.verts.new(p) for p in T0]; b = [bm.verts.new(p) for p in T1]; bm.faces.new(a[::-1])
    for i in range(4): bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
    w = solid(bm, 'skip', 'blue'); w.modifiers.new('wall', 'SOLIDIFY').thickness = -.004; soften(w, .0015, 1); K.append(place(w, (bx, by, 0)))
    K += [box((.70, .024, .024), (bx, by + s * .25, .50), 'blue', .005) for s in (-1, 1)] + [box((.024, .52, .024), (bx + s * .34, by, .50), 'blue', .005) for s in (-1, 1)] + [box((.05, .40, .05), (bx + s * .17, by, .115), 'blue', .004) for s in (-1, 1)]
    K += [q for s in (-1, 1) for t in (-1, 1) for q in (cyl(.045, .03, (bx + s * .17 - .015, by + t * .15, .045), 'rubber', .005, 24, XP),)] + [tube([(bx + .34, by - .15, .48), (bx + .44, by - .15, .56), (bx + .46, by, .60), (bx + .44, by + .15, .56), (bx + .34, by + .15, .48)], .012, 'steel', 12)]
    bm = bmesh.new()
    for i in range(1500):
        u, v = rnd.uniform(-1, 1, 2); chip(bm, (bx + u * .31, by + v * .225, .40 + .13 * (1 - u * u) * (1 - v * v) + rnd.uniform(-.02, .012)), rnd.uniform(.012, .034), 7)
    o = solid(bm, 'heap', 'swarf')
    for p in o.data.polygons: p.use_smooth = True
    node('bin', K); node('bin_chips', [o], (0, 0, 0), 'bin')

def air():
    """Air for the jaws, doors and hands: a ring main, a drop to each mill, one valve."""
    y, z = 1.28, 3.02; S = [tube([(-6.9, y, z), (-3, y, z), (0, y, z), (5.6, y, z)], .021, 'alu', 14)]
    for x in MILLS: S += [tube([(x + .35, y, z), (x + .35, y - .0, z - .1), (x + .35, y, 2.42)], .012, 'alu', 12), cyl(.03, .05, (x + .35, y, z - .025), 'charcoal', .004, 24)]
    vx, vy = 2.12, .92; S += [tube([(vx, y, z), (vx, y - .10, z), (vx, vy + .06, z), (vx, vy, z - .06), (vx, vy, 2.4), (vx, vy, 1.62)], .021, 'alu', 16)]
    S += [box((.06, .06, 1.9), (vx, vy + .07, .95), 'charcoal', .004), box((.14, .14, .012), (vx, vy + .07, .006), 'cast', .003)] + [box((.03, .06, .02), (vx, vy + .03, h), 'steel', .003) for h in (1.75, 2.2)] + [box((.05, .05, 1.2), (vx, vy + .07, 2.5), 'charcoal', .004)]
    # Valve body, then filter and regulator bowls, a dial, and the hose to the cell.
    S += [lathe([(0, 0), (.026, 0), (.028, .004), (.028, .02), (.022, .022), (.022, .058), (.028, .06), (.028, .076), (.026, .08), (0, .08)], (vx, vy, 1.545), 'brass', 8, smooth=20), cyl(.010, .028, (vx, vy - .02, 1.585), 'steel', .001, 16, YN)]
    S += [box((.075, .075, .07), (vx, vy, 1.50), 'charcoal', .006, 3), lathe([(0, 0), (.026, .004), (.030, .012), (.030, .10), (0, .10)], (vx, vy, 1.365), 'lens', 32), lathe([(.0305, 0), (.034, 0), (.034, .02), (.0305, .02)], (vx, vy, 1.445), 'dark', 32, close=True)]
    S += [box((.075, .075, .07), (vx + .085, vy, 1.50), 'charcoal', .006, 3), lathe([(0, 0), (.030, 0), (.033, .006), (.030, .05), (0, .05)], (vx + .085, vy, 1.535), 'dark', 24)]
    S += [disc(.052, .024, (vx + .085, vy - .038, 1.50), YN, 'steel', .003, 48), disc(.046, .001, (vx + .085, vy - .0612, 1.50), YN, 'white', 0, 48)] + [box((.0022, .0012, .009), (vx + .085 + .038 * math.cos(math.radians(a)), vy - .0628, 1.50 + .038 * math.sin(math.radians(a))), 'plastic', 0, rot=(0, 90 - a, 0)) for a in range(-45, 226, 27)]
    S += [tube([(vx + .12, vy, 1.50), (vx + .2, vy, 1.49), (vx + .24, vy + .02, 1.3), (vx + .2, vy + .05, .6), (vx + .12, vy + .06, .12), (vx - .1, vy - .2, .06), (vx - .2, vy - .55, .05)], .012, 'blue', 14)]
    node('air', S)
    node('valve', [box((.030, .010, .19), (vx, vy - .050, 1.665), 'yellow', .004, 3), disc(.017, .012, (vx, vy - .045, 1.585), YN, 'yellow', .002, 24), screw((vx, vy - .057, 1.585), .007, YN)], (vx, vy - .05, 1.585), 'air')
    node('needle', [box((.0028, .001, .040), (vx + .085, vy - .0640, 1.514), 'red', 0), disc(.005, .002, (vx + .085, vy - .0632, 1.50), YN, 'plastic', 0, 16)], (vx + .085, vy - .0640, 1.50), 'air')

def fence():
    """Mesh panels on posts. The front run is its own node so a camera can stand there."""
    H = 2.05
    def run(a, b, skip=()):
        a, b = Vector((*a, 0)), Vector((*b, 0)); L = (b - a).length; d = (b - a) / L; n = max(1, round(L / 1.35)); w = L / n; ang = math.degrees(math.atan2(d.y, d.x)); q = []
        for i in range(n + 1): p = a + d * w * i; q += [box((.05, .05, H + .05), (p.x, p.y, (H + .05) / 2), 'yellow', .004, 2, (0, 0, ang)), box((.13, .10, .01), (p.x, p.y, .005), 'cast', .003, 1, (0, 0, ang)), box((.052, .052, .012), (p.x, p.y, H + .056), 'dark', .003, 1, (0, 0, ang))]
        for i in range(n):
            if i not in skip: q += panel(a + d * (w * i + .035), d, w - .07, H, ang)
        return q
    def panel(o, d, w, H, ang, z0=.16):
        q = [box((w, .022, .022), (*(o + d * w / 2).xy, z), 'charcoal', .003, 1, (0, 0, ang)) for z in (z0, H - .02)] + [box((.022, .022, H - .02 - z0), (*(o + d * t).xy, (H - .02 + z0) / 2), 'charcoal', .003, 1, (0, 0, ang)) for t in (.011, w - .011)]
        bm = bmesh.new()
        def wire(p, u, r=.0016):
            s = u.normalized(); t = Vector((0, 0, 1)) if abs(s.z) < .5 else d; b = s.cross(t).normalized(); t = b.cross(s); ring = [bm.verts.new(p + (u if e else Vector()) + (t * math.cos(k * 2.0944) + b * math.sin(k * 2.0944)) * r) for e in (0, 1) for k in range(3)]
            for k in range(3): bm.faces.new((ring[k], ring[(k + 1) % 3], ring[3 + (k + 1) % 3], ring[3 + k]))
        for i in range(1, int(w / .05)): wire(o + d * (i * w / int(w / .05)) + Vector((0, 0, z0)), Vector((0, 0, H - .02 - z0)))
        for i in range(1, int((H - z0) / .10)): wire(o + Vector((0, 0, z0 + i * .10)), d * w)
        q.append(solid(bm, 'mesh', 'oxide')); return q
    xl, xr, yf, yb = -7.35, 6.55, -2.35, 1.05
    node('fence_ends', run((xl, yb), (xl, -.12)) + run((xl, -1.16), (xl, yf)) + run((xr, yf), (xr, yb)))
    node('fence_front', run((xl, yf), (xr, yf)))
    # The gate, its frame, the switch with a tongue that proves it shut, and the lamp.
    G = [box((.05, .05, 2.35), (xl, y, 1.175), 'yellow', .004) for y in (-.12, -1.16)] + [box((.05, 1.09, .06), (xl, -.64, 2.36), 'yellow', .004), box((.06, .07, .16), (xl + .02, -1.16, 1.1), 'yellow', .006, 3), box((.05, .04, .05), (xl + .05, -1.13, 1.13), 'dark', .004)]
    G += [box((.05, .10, .06), (xl, -.64, 2.42), 'dark', .005), box((.10, .20, .05), (xl + .06, -.64, 2.47), 'dark', .012, 3)] + [box((.10, .008, .12), (xl + .07, -.64 + y, 2.42), 'dark', .002, 1) for y in (-.1, .1)]
    G += [box((.05, .10, .17), (xl - .03, -1.27, 1.25), 'yellow', .006, 3), lathe([(0, 0), (.018, 0), (.018, .012), (.015, .014), (0, .014)], (xl - .055, -1.27, 1.28), 'blue', 24, XN)]
    node('gate_frame', G); node('gate_lamp', [box((.085, .17, .012), (xl + .07, -.64, 2.44), 'lamp', .003, 1)], (xl + .07, -.64, 2.44), 'gate_frame')
    d = Vector((0, -1, 0)); q = panel(Vector((xl, -.155, 0)), d, .965, 2.28, 90) + [cyl(.012, .07, (xl, -.145, z), 'steel', .002, 16) for z in (.4, 1.9)]
    q += [tube([(xl + .012, -1.06, 1.18), (xl + .06, -1.06, 1.18), (xl + .06, -1.06, 1.02), (xl + .012, -1.06, 1.02)], .009, 'steel', 12), box((.03, .05, .22), (xl + .0, -1.06, 1.10), 'charcoal', .004), box((.012, .06, .03), (xl + .045, -1.10, 1.13), 'steel', .003)]
    node('gate', q, (xl, -.13, 0))

# Loose things -------------------------------------------------------------------
def loose():
    b = [box((.116, .092, .037), (0, 0, .0185), 'alu', .0007, 1)]
    node('block', b)
    bpy.ops.import_scene.gltf(filepath=OUT + '/part.glb'); keep = bpy.data.objects['mount']
    for o in [o for o in bpy.context.selected_objects if o != keep]: bpy.data.objects.remove(o)
    keep.parent = None; bpy.context.view_layer.objects.active = keep; keep.rotation_mode = 'XYZ'; keep.data.transform(keep.matrix_world); keep.matrix_world = Matrix(); keep.data.materials.clear(); keep.data.materials.append(mat('machined'))
    bm = bmesh.new(); bm.from_mesh(keep.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-6)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(5), verts=bm.verts, edges=bm.edges); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(keep.data); bm.free()
    if keep.data.has_custom_normals: 
        with bpy.context.temp_override(object=keep, active_object=keep, selected_objects=[keep]): bpy.ops.mesh.customdata_custom_splitnormals_clear()
    m = keep.modifiers.new('few', 'DECIMATE'); m.ratio = min(1, 3200 / max(1, len(keep.data.polygons)))
    apply([keep]); keep.name = 'mount_src'
    for p in keep.data.polygons: p.use_smooth = True
    keep.data.set_sharp_from_angle(angle=math.radians(28))
    half = keep.copy(); half.data = keep.data.copy(); bpy.context.collection.objects.link(half)
    node('mount', [keep]); node('half', [half, box((.116, .092, .008), (0, 0, -.004), 'alu', .0006, 1)])
    # What the other two mills are making tonight: a valve plate for somebody else.
    o = prism(rounded(.10, .07, .012, 3), .012, (0, 0, 0), 'machined', .0008, 1, holes=[(-.036, -.022, .0045), (.036, -.022, .0045), (-.036, .022, .0045), (.036, .022, .0045), (.014, 0, .0085)])
    q = [o, ring(.0085, .016, .012, (.014, 0, .012), 'machined', .0008, 16), box((.034, .044, .016), (-.026, 0, .019), 'machined', .002, 2)] + [ring(.004, .0065, .003, (-.026, y, .0268), 'machined', 0, 10) for y in (-.012, .012)]
    node('other', q)
    bm = bmesh.new(); s = rnd.bit_generator.state; chip(bm, (0, 0, 0), .03, 16, (0, 0, 0)); o = solid(bm, 'curl', 'swarf')
    for p in o.data.polygons: p.use_smooth = True
    node('curl', [o])

def far():
    """The whole cell as a handful of boxes and tubes, for rows of cells and small models."""
    S = []; b = lambda size, at, m, r=.0, rot=(0, 0, 0): S.append(box(size, at, m, r, 1, rot)); W = []
    for x in MILLS:
        y = MY
        for s in (-1, 1): S.append(side([(-.30, .12), (-.585, .12), (-.625, .30), (-.66, .80), (-.66, 2.08), (-.60, 2.33), (-.52, 2.4), (-.30, 2.4)], *sorted((s * .505, s * 1.0)), 'paint', .012, 1)); place(S[-1], (x + min(s * .505, s), y, 0), (90, 0, 90))
        S.append(side([(-.30, 2.09), (-.656, 2.09), (-.597, 2.33), (-.52, 2.4), (-.30, 2.4)], 0, 1.0, 'paint', .01, 1)); place(S[-1], (x - .5, y, 0), (90, 0, 90))
        S.append(side([(-.30, .12), (-.585, .12), (-.625, .30), (-.656, .765), (-.30, .765)], 0, 1.0, 'paint', .01, 1)); place(S[-1], (x - .5, y, 0), (90, 0, 90))
        for s in (-1, 1): b((.016, 1.98, 2.24), (x + s * .99, y + .70, 1.26), 'paint', .004); b((.47, .012, 1.27), (x + s * .748, y - .662, 1.43), 'charcoal', .003); b((.012, .46, .42), (x + s * 1.0, y + 1.2, .68), 'dark')
        b((1.96, 1.98, .02), (x, y + .70, 2.37), 'charcoal'); b((.52, .62, .34), (x, y + .12, 2.53), 'paint', .02); b((1.86, 2.05, .09), (x, y + .62, .105), 'cast', .006); b((1.15, .3, 1.85), (x - .38, y + 1.85, 1.2), 'paint', .01); b((.55, .42, 1.1), (x + .62, y + 1.92, .7), 'charcoal', .01)
        S.append(lathe([(0, 0), (.2, 0), (.2, .34), (.1, .39), (.1, .5), (0, .5)], (x - .62, y + .95, 2.38), 'paint', 20)); b((.84, .02, .32), (x, y - .645, .36), 'charcoal', .004); b((1.9, .035, .022), (x, y - .675, 2.098), 'dark'); b((1.9, .03, .026), (x, y - .675, .748), 'dark')
        for s in (-1, 1):
            c = x + s * .26; b((.06, .045, 1.31), (c - .228, y - .695, 1.43), 'dark', .004); b((.06, .045, 1.31), (c + .228, y - .695, 1.43), 'dark', .004); b((.42, .045, .125), (c, y - .695, .84), 'dark', .004); b((.42, .045, .10), (c, y - .695, 2.03), 'dark', .004); b((.02, .02, .38), (x + s * .05, y - .765, 1.43), 'steel', .004)
            W.append(box((.40, .004, 1.08), (c, y - .69, 1.44), 'lampLow', 0))
        b((.40, .07, .68), (x + .78, y - .835, 1.58), 'charcoal', .012); b((.306, .003, .236), (x + .78, y - .8715, 1.737), 'screen'); b((.04, .04, .4), (x + .93, y - .8, 2.14), 'charcoal', .006)
        # A dim suggestion of the inside, just behind the glass.
        b((.94, .02, 1.2), (x, y - .30, 1.43), 'dark')
    x0, x1 = RAIL; L = x1 - x0; m = (x0 + x1) / 2
    for y in (-.24, .24): b((L, .13, .19), (m, y, .125), 'charcoal', .006); b((L, .034, .03), (m, y, .235), 'steel')
    b((L, .15, .06), (m, -.47, .05), 'plastic', .004); [b((.03, .6, .2), (x, 0, .19), 'yellow', .004) for x in (x0, x1)]
    for x in np.arange(x0 + .25, x1, 1.0): b((.10, .7, .1), (x, 0, .06), 'charcoal')
    # The arm, reaching for the rack.
    rx = 1.9; b((.8, .74, .045), (rx, 0, .3375), 'cast', .006); S.append(lathe([(0, 0), (.2, 0), (.2, .03), (.16, .05), (.16, .1), (.175, .13), (.17, .21), (0, .21)], (rx, 0, .36), 'arm', 20)); o = Vector((rx, 0, .36))
    j = [o + Vector(p) for p in ((0, 0, .2), (0, .15, .48), (0, -.13, 1.14), (0, .60, 1.33), (0, .73, 1.27))]
    b((.17, .32, .36), o + Vector((0, .06, .38)), 'arm', .03); S.append(disc(.12, .30, j[1] + Vector((-.15, 0, 0)), XP, 'arm', .01, 20)); S.append(disc(.055, .16, j[1] + Vector((-.31, 0, 0)), XP, 'dark', .01, 14))
    def bone(a, c, w, d, m='arm'): v = c - a; q = box((w, d, v.length), (a + c) / 2, m, .02, 1); q.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); S.append(q)
    bone(j[1], j[2], .08, .17); S[-1].location.x += .13; S.append(disc(.10, .20, j[2] + Vector((-.1, 0, 0)), XP, 'arm', .01, 20)); bone(j[2] + Vector((0, -.18, .08)), j[3] + Vector((0, -.1, .03)), .15, .16); bone(j[3] + Vector((0, -.12, .02)), j[4], .10, .10); bone(j[4], j[4] + Vector((0, .13, -.04)), .12, .10, 'alu')
    # Station.
    for x in (3.42, 5.12): [b((.045, .045, 1.88), (x, y, .97), 'charcoal') for y in (1.05, 1.40)]
    for i in range(6): b((1.70, .35, .02), (4.27, 1.215, .61 + i * .2), 'steel'); [b((.116, .092, .037), (3.59 + k * .17, 1.09, .64 + i * .2), 'alu') for k in range(9)]
    b((.86, .62, .13), (2.74, 1.33, .855), 'granite', .006); [b((.07, .07, .78), (2.74 + a, 1.33 + c, .39), 'charcoal') for a in (-.35, .35) for c in (-.23, .23)]; [b((.10, .15, .5), (2.74 + a, 1.43, 1.17), 'granite') for a in (-.34, .34)]; b((.86, .13, .13), (2.74, 1.43, 1.485), 'granite', .006); b((.13, .1, .3), (2.74, 1.30, 1.42), 'charcoal', .006)
    b((.94, .46, .03), (3.1, -1.15, .735), 'charcoal'); [b((.86, .088, .012 + r * .046), (3.1, -1.295 + r * .092, .756 + r * .023), 'wood') for r in range(4)]; [b((.05, .05, .72), (3.1 + a, -1.15 + c, .36), 'charcoal') for a in (-.44, .44) for c in (-.19, .19)]; [b((.105, .026, .08), (2.772 + c * .164, -1.295 + r * .092, .80 + r * .046), 'alu', .002) for r in range(4) for c in range(5)]
    b((.44, .4, .16), (4.22, -1.13, .76), 'red', .006); [b((.035, .035, .68), (4.22 + a, -1.13 + c, .34), 'charcoal') for a in (-.19, .19) for c in (-.17, .17)]; b((.72, .5, .06), (5.05, -1.13, .63), 'steel', .004); b((.7, .48, .02), (5.05, -1.13, .25), 'steel'); [b((.03, .03, .95), (5.05 + a, -1.13 + c, .55), 'steel') for a in (-.34, .34) for c in (-.23, .23)]
    b((.62, .44, .36), (1.75, -1.42, .32), 'blue', .02)
    S.append(tube([(-6.9, 1.28, 3.02), (0, 1.28, 3.02), (5.6, 1.28, 3.02)], .021, 'alu', 6, smooth=2)); b((.06, .06, 3.0), (2.12, .99, 1.5), 'charcoal'); b((.19, .08, .12), (2.16, .92, 1.5), 'charcoal', .006); b((.03, .012, .19), (2.12, .87, 1.665), 'yellow')
    xl, xr, yf, yb, H = -7.35, 6.55, -2.35, 1.05, 2.05
    def run(a, c):
        a, c = Vector((*a, 0)), Vector((*c, 0)); n = max(1, round((c - a).length / 1.35)); ang = math.degrees(math.atan2(c.y - a.y, c.x - a.x)); w = (c - a).length / n
        for i in range(n + 1): p = a.lerp(c, i / n); b((.05, .05, H + .05), (p.x, p.y, 1.05), 'yellow', 0, (0, 0, ang))
        for i in range(n):
            p = a.lerp(c, (i + .5) / n); [b((w - .05, .02, .024), (p.x, p.y, z), 'charcoal', 0, (0, 0, ang)) for z in (.16, H - .02)]
            for k in range(1, 9): q = a.lerp(c, (i + k / 9) / n); b((.007, .007, H - .2), (q.x, q.y, 1.1), 'oxide', 0)
            [b((w - .05, .006, .006), (p.x, p.y, z), 'oxide', 0, (0, 0, ang)) for z in np.arange(.5, 2, .34)]
    run((xl, yb), (xl, yf)); run((xr, yf), (xr, yb)); F = S[:]; S.clear(); run((xl, yf), (xr, yf)); return F, S, W

def unwrap(names, margin=.0022):
    """A second set of UVs, shared by everything in names, for baked light."""
    obs = [nodes[n] for n in names]
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in obs:
        while len(o.data.uv_layers) < 1: o.data.uv_layers.new(name='UVMap')
        o.data.uv_layers.active = o.data.uv_layers.new(name='light'); o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=margin, area_weight=.2, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
# Three sheets of baked light: the outside of a mill, the inside of one, and the station.
SHEETS = dict(mill=['mill'], room=['mill_room'], station=['rail', 'rack', 'gauge', 'stand', 'red', 'cart', 'bin', 'air'])
if __name__ == '__main__':
    fresh()
    if 'far' not in sys.argv:
        mill(); robot(); rail(); station(); air(); fence(); loose()
        nodes['mill'].location = (MILLS[0], MY, 0); print('total', tris())
        if LOOK:
            for k in ('block', 'half', 'mount', 'other', 'curl', 'link', 'snapped'): nodes[k].location.z = -5
            mat('glass').node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .12; glow('lamp', 9, (.95, .98, 1)); glow('lampLow', 2)
            sky(color=(.25, .28, .32), power=.7); area((6, 3), (0, -3, 5), (25, 0, 0), 300); box((30, 30, .02), (0, 0, -.01), 'concrete', 0)
            which = sys.argv[sys.argv.index('look') + 1:] or ['wide', 'mill', 'arm', 'grip']
            views = dict(wide=((6.2, -4.2, 2.6), (.8, .3, .9), 30), mill=((-.5, -2.1, 1.85), (1.05, .95, 1.3), 28), arm=((1.7, -1.9, 1.7), (0, .3, 1.0), 40), grip=((.62, .5, 1.75), (0, 1.15, 1.68), 50), station=((4.4, -2.9, 1.8), (3.2, .2, .9), 28), inside=((.95, .45, 1.55), (1.02, 1.55, 1.12), 28), gate=((-5.6, -2.0, 1.7), (-7.3, -.7, 1.4), 28), back=((2.6, -.3, 1.75), (2.25, .9, 1.5), 50))
            nodes['fence_front'].hide_render = 'wide' not in which
            for w in which: shot(TMP + 'c-' + w + '.png', views[w][0], views[w][1], views[w][2], (1100, 660), 24)
        else:
            for k in SHEETS.values(): unwrap(k)
            export(TMP + 'cell-raw.glb')
    if not LOOK:
        fresh(); nodes.clear(); F, S, W = far(); a = join(F, 'cell_far'); b = join(S, 'cell_far_front'); c = join(W, 'cell_far_windows'); print('far', tris([a]), tris([b]), tris([c])); export(TMP + 'far-raw.glb')
