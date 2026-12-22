"""One old machine shop: tall steel windows, a long bench, three machines and an
enclosed mill. Used by Three weeks and Sell the thinking. Metres, Y towards the windows.

The light is baked three states at a time. Every material is made grey, each
light gets one pure colour, and so one picture holds the sky, the ceiling lamps
and the mill's own lamp, and two more hold the bounce of five suns and the desk
lamp. The page mixes them by the hour, so the room is right at any time of day.
python weeks_shop.py look out.png | bake [size] | env | export"""
from kit import *
import importlib.util
HERE_PH = os.environ.get('PH', '/tmp/claude-0/s/183803141104/scratchpad/weeks/ph/m/')
# The window wall. src/scenes/weeks-shop.js works out the sunbeams from these.
PITCH, HALF, SILL, SPRING, RISE, WALL, GLASS, BAYS, COLS, ROWS = 3.2, 1.2, 1.05, 3.9, .35, 5.2, 5.5, 5, 6, 7
FACING = 165                                      # compass direction the windows look
XW, YB, TOP = 8., -4.4, 5.3
SURFACE.update(brickwall=((.62, .58, .5), 0, .8), floor=((.2, .19, .18), 0, .5), planks=((.3, .23, .17), 0, .8), benchtop=((.2, .13, .08), 0, .6), props=((.22, .2, .18), .2, .6), enamel=((.05, .12, .1), 0, .3), putty=((.5, .52, .47), 0, .5), grey=((.3, .34, .32), 0, .45), glassy=((.03, .04, .04), 0, .1), exit=((.1, .5, .25), 0, .5), iron=((.16, .16, .165), .3, .6))
fresh(); rnd = np.random.default_rng(5)
arch = lambda x: SPRING + math.sqrt(((HALF ** 2 + RISE ** 2) / (2 * RISE)) ** 2 - x * x) - ((HALF ** 2 + RISE ** 2) / (2 * RISE) - RISE)
def put(parts, at, turn=0, name='x'):
    o = join(parts, name); o.data.transform(Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, 'Z')); return o
def bar(size, at, m='iron', rot=(0, 0, 0)): return box(size, at, m, 0, rot=rot)

# Shell ----------------------------------------------------------------------
def shell():
    S = []; hole = lambda c, g=0: [(c - HALF - g, SILL - g), (c + HALF + g, SILL - g)] + [(c + x, arch(max(-HALF, min(HALF, x))) + g) for x in np.linspace(HALF + g, -HALF - g, 17)]
    S.append(prism([(-XW, 0), (XW, 0), (XW, TOP + .4), (-XW, TOP + .4)], .45, (0, WALL + .45, 0), 'brickwall', 0, rot=(90, 0, 0), holes=[hole(PITCH * (b - 2)) for b in range(BAYS)]))
    for b in range(BAYS):
        c = PITCH * (b - 2)
        S.append(box((2 * HALF + .16, .52, .07), (c, WALL + .19, SILL - .035), 'concrete', .012))
        for k in range(COLS + 1):                 # upright bars, two of them heavy
            x = c - HALF + 2 * HALF * k / COLS; w = .046 if k in (2, 4) else .06 if k in (0, COLS) else .024; h = arch(max(-HALF, min(HALF, x - c))) - SILL
            S.append(bar((w, .036, h), (x, GLASS, SILL + h / 2)))
        for j in range(ROWS + 1):
            z = SILL + (SPRING - SILL) * j / ROWS; S.append(bar((2 * HALF, .032, .046 if j in (3, 5) else .05 if not j else .024), (c, GLASS, z)))
        for x0, x1 in zip(np.linspace(-HALF, HALF, 15), np.linspace(-HALF, HALF, 15)[1:]):
            a, d = (x0, arch(x0) - .02), (x1, arch(x1) - .02); S.append(bar((math.hypot(d[0] - a[0], d[1] - a[1]) + .01, .05, .05), (c + (a[0] + d[0]) / 2, GLASS, (a[1] + d[1]) / 2), rot=(0, -math.degrees(math.atan2(d[1] - a[1], d[0] - a[0])), 0)))
        # The part that opens, its frame, stay and handle.
        x0, x1, z0, z1 = c - .4, c + .4, SILL + (SPRING - SILL) * 3 / ROWS, SILL + (SPRING - SILL) * 5 / ROWS
        S += [bar((.03, .03, z1 - z0), (x, GLASS - .03, (z0 + z1) / 2)) for x in (x0 + .03, x1 - .03)] + [bar((.8, .03, .03), (c, GLASS - .03, z)) for z in (z0 + .03, z1 - .03)]
        S += [box((.012, .2, .006), (c, GLASS - .13, z0 + .035), 'brass', .001), tube([(c + .1, GLASS - .05, z1 - .05), (c + .11, GLASS - .1, z0), (c + .1, GLASS - .07, SILL + .3)], .003, 'iron', 6)]
        # Cast iron radiator under each window, with its pipes.
        for i in range(19): S.append(box((.062, .15, .62), (c - .95 + i * .105, WALL - .15, .5), 'putty', .028, 2))
        S += [cyl(.022, 2.0, (c - 1.0, WALL - .15, .24), 'putty', rot=(0, 90, 0), n=12), cyl(.022, 2.0, (c - 1.0, WALL - .15, .76), 'putty', rot=(0, 90, 0), n=12), cyl(.03, .07, (c + 1.02, WALL - .15, .24), 'brass', rot=(0, 90, 0), n=12), cyl(.02, .24, (c + 1.08, WALL - .15, 0), 'putty', n=12)]
    S += [box((.2, 9.6, TOP), (s * (XW + .1), (WALL + YB) / 2, TOP / 2), 'brickwall', 0) for s in (-1, 1)] + [box((16.4, .2, TOP), (0, YB - .1, TOP / 2), 'brickwall', 0)]
    S += [box((16.4, 9.9, .1), (0, .45, -.05), 'floor', 0), box((16.4, 9.9, .06), (0, .45, TOP + .03), 'planks', 0)]
    for y in np.arange(-3.6, 5.2, .8): S.append(bar((16, .07, .16), (0, y, TOP - .08), 'planks'))
    for x in (-4.8, -1.6, 1.6, 4.8):              # roof trusses, angle iron and plates
        S += [bar((.11, 9.6, .014), (x, .4, z)) for z in (4.62, 5.1)] + [bar((.012, 9.6, .1), (x, .4, z)) for z in (4.67, 5.05)]
        for i in range(12):
            y0 = -4.4 + i * .8; a = math.atan2(.42, .8 if i % 2 else -.8); S.append(bar((.05, .91, .05), (x, y0 + .4, 4.86), rot=(math.degrees(math.atan2(.42, .8)) * (1 if i % 2 else -1), 0, 0)))
            S.append(box((.02, .2, .16), (x, y0, 4.66 if i % 2 else 5.04), 'iron', .004))
        S += [box((.3, .12, .3), (x, WALL - .06, 4.5), 'concrete', .02)]
    # Pipes, conduit and switch boxes along the window wall.
    for z, r, m in ((4.42, .045, 'putty'), (4.28, .03, 'red'), (4.2, .014, 'steel')): S.append(cyl(r, 16, (-8, WALL - .11 - r, z), m, n=16, rot=(0, 90, 0)))
    for x in np.arange(-7.2, 8, 1.6): S += [box((.03, .02, .34), (x, WALL - .02, 4.32), 'iron', .003), box((.03, .14, .012), (x, WALL - .1, 4.36), 'iron', .002)]
    for x in (-4.8, -1.6, 1.6, 4.8): S += [cyl(.011, 2.9, (x + .28, WALL - .016, 1.3), 'steel', n=10), box((.11, .07, .16), (x + .28, WALL - .035, 1.35), 'grey', .008), box((.02, .012, .03), (x + .28, WALL - .075, 1.35), 'dark', .003)] + [box((.04, .016, .02), (x + .28, WALL - .008, z), 'steel', .003) for z in (1.9, 2.7, 3.5)]
    S += [box((.34, .05, .17), (1.6, WALL - .03, 2.62), 'putty', .008), box((.3, .004, .13), (1.6, WALL - .056, 2.62), 'exit', 0)]
    # Coat hooks on the pier.
    S += [box((.52, .022, .09), (1.6, WALL - .011, 1.86), 'planks', .006)] + [tube([(x, WALL - .02, 1.87), (x, WALL - .06, 1.85), (x, WALL - .085, 1.87), (x, WALL - .09, 1.9)], .006, 'iron', 8) for x in (1.42, 1.6, 1.78)]
    # Enamel lamps on conduit, one over each working place.
    for x, y in ((-3.2, .3), (0, .3), (3.2, .3), (-3.2, 3.1), (0, 3.1), (3.2, 3.1)):
        S += [cyl(.009, 1.35, (x, y, 3.85), 'iron', n=8), lathe([(0, .19), (.04, .19), (.05, .13), (.075, .11), (.2, .02), (.232, .005), (.236, 0), (.23, -.003), (.196, .012), (.07, .1), (0, .102)], (x, y, 3.68), 'enamel', 40), lathe([(0, -.03), (.03, -.02), (.042, .01), (.036, .05), (.02, .08), (0, .08)], (x, y, 3.7), 'bulb', 16)]
    # Back of the room: a steel door and frame. Seen only in reflections.
    S += [box((1.9, .06, 2.4), (-3, YB + .03, 1.2), 'grey', .01), box((.05, .1, 2.45), (-3, YB + .05, 1.2), 'iron', .004), box((3.2, .06, 2.6), (3.4, YB + .03, 1.3), 'putty', .01)]
    return S

# Machines -------------------------------------------------------------------
def wheel(r, at, rot, spokes=3, m='bright'):
    """A handwheel with a rolled rim, spokes and a black grip."""
    P = [lathe([(r + .011 * math.cos(a), .011 * math.sin(a)) for a in np.linspace(0, math.tau, 13)[:-1]], m=m, n=40, close=True), lathe([(0, -.03), (.026, -.03), (.028, .014), (.02, .022), (0, .022)], m='steel', n=24)]
    P += [box((r, .016, .01), (r / 2 * math.cos(a), r / 2 * math.sin(a), 0), m, .003, rot=(0, 0, math.degrees(a))) for a in np.arange(spokes) * math.tau / spokes + .5]
    P += [cyl(.008, .025, (r, 0, 0), 'steel', n=12), lathe([(0, .02), (.013, .02), (.016, .045), (.012, .085), (0, .088)], (r, 0, 0), 'dark', 16)]
    o = join(P, 'wheel'); o.data.transform(Matrix.Translation(at) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()); return o

def vise(w=.16, m='iron'):
    """A single acting machine vise, jaws along X, fixed jaw at the back. Base on z = 0."""
    P = [box((w, .4, .045), (0, 0, .0225), m, .006, 3), box((w - .02, .3, .045), (0, .03, .06), m, .006, 3), box((w, .085, .075), (0, .115, .1), m, .008, 3), box((w, .1, .06), (0, -.06, .1), m, .012, 3)]
    P += [box((w, .018, .05), (0, .066, .113), 'ground', .001), box((w, .018, .05), (0, .002, .113), 'ground', .001), cyl(.015, .2, (0, -.29, .055), 'steel', rot=(-90, 0, 0), n=20), cyl(.022, .03, (0, -.215, .055), 'steel', rot=(-90, 0, 0), n=6)]
    P += [bolt((x, y, .045), .008) for x in (-.06, .06) for y in (-.17, .18)] + [bolt((x, .056, .113), .0055, (90, 0, 0)) for x in (-.05, .05)]
    return P

def mill():
    """A knee mill, seen from the front. Its operator stands at -Y."""
    g = 'grey'; P = [box((.62, 1.0, .16), (0, .1, .08), g, .03, 4), prism([(-.2, 0), (.2, 0), (.17, .75), (.15, 1.35), (-.15, 1.35), (-.17, .75)], .42, (0, .55, .14), g, .05, 5, (90, 0, 0)), box((.3, .1, 1.05), (0, .1, .75), 'steel', .004)]
    P += [box((.36, .42, .34), (0, -.12, .78), g, .04, 4), box((.3, .05, .3), (0, -.34, .8), g, .03, 4), cyl(.035, .5, (0, -.12, .14), 'bright', n=24), cyl(.055, .3, (0, -.12, .16), g, n=32), box((.34, .34, .09), (0, -.12, .995), 'steel', .006)]
    P += [box((1.28, .26, .085), (0, -.12, 1.085), 'steel', .005, 2)] + [bar((1.28, .012, .02), (0, -.12 + y, 1.128), 'dark') for y in (-.075, 0, .075)] + [box((.1, .27, .07), (s * .69, -.12, 1.08), g, .015, 3) for s in (-1, 1)]
    P += [wheel(.12, (s * .8, -.12, 1.08), (0, 90 * s, 0)) for s in (-1, 1)] + [wheel(.1, (.02, -.42, .98), (90, 0, 0)), wheel(.1, (.17, -.44, .8), (90, 0, 0), 1)] + [cyl(.045, .04, (s * .745, -.12, 1.08), 'bright', rot=(0, 90 * s, 0), n=32) for s in (-1, 1)]
    P += [cyl(.17, .1, (0, .3, 1.49), g, .01, 64), cyl(.16, .02, (0, .3, 1.59), 'steel', .002, 64), box((.24, .95, .2), (0, .12, 1.7), g, .035, 4), box((.13, .95, .03), (0, .12, 1.61), 'steel', .003), box((.27, .3, .3), (0, .5, 1.74), g, .04, 4)]
    # Head, quill, motor and the belt cover.
    P += [box((.22, .22, .5), (0, -.38, 1.72), g, .05, 5), cyl(.075, .2, (0, -.4, 1.32), 'steel', .004, 48), cyl(.05, .14, (0, -.4, 1.19), 'bright', .003, 40), cyl(.022, .07, (0, -.4, 1.135), 'oxide', .002, 24), box((.26, .42, .13), (0, -.33, 2.02), g, .05, 5), cyl(.095, .3, (0, -.22, 2.08), 'charcoal', .012, 48), cyl(.099, .02, (0, -.22, 2.36), 'dark', .004, 48), cyl(.018, .09, (0, -.4, 2.08), 'steel', n=12)]
    P += [bar((.004, .012, .24), (.1 * math.cos(a), -.22 + .1 * math.sin(a), 2.22), 'charcoal', (0, 0, math.degrees(a))) for a in np.arange(24) * math.tau / 24]
    P += [cyl(.012, .1, (.11, -.42, 1.62), 'steel', rot=(0, 90, 0), n=12)] + [cyl(.008, .2, (.2, -.42, 1.62), 'bright', rot=(a, 0, 0), n=10) for a in (20, 140, 260)] + [lathe([(0, 0), (.016, .004), (.018, .018), (0, .034)], (.2, -.42 - .2 * math.sin(math.radians(a)), 1.62 + .2 * math.cos(math.radians(a))), 'dark', 14) for a in (20, 140, 260)]
    P += [box((.1, .02, .12), (.115, -.4, 1.82), 'steel', .003, rot=(0, 0, 90)), box((.012, .1, .03), (-.12, -.42, 1.72), 'bright', .004)] + [put(vise(), (.1, -.12, 1.128))]
    # Electrics, a read-out on an arm, a work lamp, oil pump and flexible pipes.
    P += [box((.1, .28, .4), (.23, .45, 1.2), 'putty', .01), cyl(.016, .012, (.285, .4, 1.3), 'red', rot=(0, 90, 0), n=20), cyl(.016, .012, (.285, .5, 1.3), 'teal', rot=(0, 90, 0), n=20)]
    P += [cyl(.012, .5, (-.14, .3, 1.75), 'steel', rot=(0, -62, 0), n=12), box((.3, .07, .2), (-.62, .28, 2.03), 'putty', .012, 3, (8, 0, -12)), box((.24, .004, .12), (-.628, .243, 2.035), 'screen', 0, rot=(8, 0, -12))]
    P += [tube([(.12, -.1, 1.75), (.3, -.2, 1.85), (.36, -.38, 1.7), (.25, -.42, 1.5)], .009, 'dark', 10), lathe([(0, .06), (.02, .06), (.03, .04), (.055, 0), (.05, 0), (.02, .035), (0, .035)], (.25, -.42, 1.45), 'dark', 24, (20, -30, 0)), box((.08, .1, .16), (-.2, .3, .85), 'yellow', .01), tube([(.2, .55, 1.9), (.32, .6, 1.5), (.3, .52, 1.4)], .014, 'dark', 10), tube([(-.2, .3, .93), (-.25, .1, 1.0), (-.16, -.05, .95)], .005, 'copper', 8)]
    P += [box((.9, .5, .012), (0, -.72, .05), 'planks', .004)] + [box((.9, .09, .035), (0, -.95 + i * .115, .07), 'planks', .006) for i in range(5)]
    return P

def lathe_m():
    """An engine lathe, 2.2 m long, operator at -Y."""
    g = 'grey'; P = [box((.55, .5, .62), (-.82, 0, .31), g, .03, 3), box((.4, .46, .62), (.85, 0, .31), g, .03, 3), box((1.6, .4, .06), (0, 0, .64), 'steel', .01), box((2.1, .3, .16), (.05, 0, .77), g, .02, 3)]
    P += [prism([(-.045, 0), (.045, 0), (0, .045)], 1.6, (.2 - .8 + .1, y, .85), 'bright', .002, 1, (90, 0, 90)) for y in (-.1, .1)] + [box((1.6, .05, .012), (.3, y, .856), 'steel', .001) for y in (-.05, .05)]
    P += [box((.52, .42, .44), (-.78, .02, 1.07), g, .035, 4), box((.5, .3, .04), (-.78, .02, 1.31), 'dark', .01), box((.36, .012, .24), (-.78, -.2, 1.1), 'putty', .006)] + [cyl(.028, .02, (-.9 + i * .12, -.205, 1.14), 'dark', rot=(90, 0, 0), n=20) for i in range(3)] + [box((.012, .02, .1), (-.9 + i * .12, -.225, 1.12), 'bright', .004, rot=(0, 25 * (i - 1), 0)) for i in range(3)]
    P += [cyl(.04, .04, (-.52, 0, 1.06), 'steel', rot=(0, 90, 0)), cyl(.105, .075, (-.48, 0, 1.06), 'steel', .004, 64, (0, 90, 0)), cyl(.02, .24, (-.4, 0, 1.06), 'alu', rot=(0, 90, 0))]
    for a in (0, 120, 240): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); P.append(box((.05, .03, .06), (-.385, .055 * s, 1.06 + .055 * c), 'ground', .003, rot=(-a, 0, 0)))
    P += [box((.32, .44, .06), (.15, 0, .9), 'steel', .008), box((.3, .06, .22), (.15, -.23, .78), g, .015, 3), box((.14, .3, .05), (.13, -.02, .955), 'steel', .005), box((.1, .1, .07), (.13, -.03, 1.03), 'oxide', .005), box((.09, .016, .016), (.07, -.03, 1.055), 'steel', .001), wheel(.09, (.06, -.28, .8), (90, 0, 0)), wheel(.05, (.13, -.24, .96), (90, 0, 0), 2)]
    P += [box((.2, .16, .2), (.84, 0, .98), g, .03, 4), cyl(.045, .3, (.68, 0, 1.06), g, .008, 40, (0, 90, 0)), cyl(.028, .1, (.6, 0, 1.06), 'bright', rot=(0, 90, 0)), lathe([(0, .07), (.014, .04), (.014, 0), (0, 0)], (.6, 0, 1.06), 'ground', 24, (0, -90, 0)), wheel(.09, (1.02, 0, 1.06), (0, 90, 0))]
    P += [cyl(.012, 1.5, (-.5, -.19, .8), 'bright', rot=(0, 90, 0), n=12), cyl(.01, 1.5, (-.5, -.19, .73), 'bright', rot=(0, 90, 0), n=12), box((2.0, .02, .7), (.05, .27, 1.2), g, .006), box((1.5, .4, .04), (.1, -.02, .58), 'steel', .01), tube([(.3, .22, 1.2), (.3, .1, 1.5), (.16, -.05, 1.35), (.12, -.06, 1.2)], .008, 'dark', 10)]
    return P

def cell():
    """An enclosed mill from about 2005. Front at -Y, doors with real windows, a lit inside."""
    W, D, H = 2.3, 1.9, 2.25; P = []; a, b, t = 'putty', 'enamel', .04; f = -D / 2
    P += [box((W, .05, .62), (0, f, .39), b, .012, 3), box((W, D, .1), (0, 0, .05), 'dark', .01), box((.05, D, H - .1), (-W / 2, 0, H / 2 + .05), a, .012, 3), box((.05, D, H - .1), (W / 2, 0, H / 2 + .05), a, .012, 3), box((W, .05, H), (0, D / 2, H / 2), a, .01), box((W, D, .05), (0, 0, H), a, .015, 3), box((W, .06, .34), (0, f, H - .17), a, .012, 3)]
    P += [box((.42, .06, 1.24), (-W / 2 + .21, f, 1.3), a, .012, 3), box((.5, .06, 1.24), (W / 2 - .25, f, 1.3), a, .012, 3), box((W, .02, .05), (0, f - .035, .7), 'steel', .003), box((W - .9, .03, .04), (-.04, f - .04, 1.93), 'steel', .003)]
    for s in (-1, 1):                              # two sliding doors
        c = -.04 + s * .34; P += [box((.68, .035, .3), (c, f - .03, .86), a, .01), box((.68, .035, .18), (c, f - .03, 1.83), a, .01), box((.13, .035, .8), (c - .275, f - .03, 1.36), a, .01), box((.13, .035, .8), (c + .275, f - .03, 1.36), a, .01)]
        P += [bar((.016, .012, .76), (c + q * .213, f - .05, 1.375), 'rubber') for q in (-1, 1)] + [bar((.44, .012, .016), (c, f - .05, 1.375 + q * .37), 'rubber') for q in (-1, 1)]
        P += [tube([(c - s * .28, f - .05, 1.15), (c - s * .28, f - .1, 1.16), (c - s * .28, f - .1, 1.5), (c - s * .28, f - .05, 1.51)], .011, 'steel', 10)]
    P += [box((.02, .03, 1.2), (-.04, f - .04, 1.33), 'rubber', .004)]
    # Pendant with a screen, keys, a wheel and a stop button.
    c = W / 2 - .25; P += [box((.4, .1, .62), (c, f - .1, 1.42), 'dark', .015, 3, (-8, 0, 0)), box((.3, .004, .22), (c, f - .158, 1.56), 'screen', 0, rot=(-8, 0, 0)), box((.34, .006, .26), (c, f - .148, 1.27), 'putty', .004, rot=(-8, 0, 0)), cyl(.02, .03, (c - .13, f - .165, 1.2), 'red', rot=(90, 0, 0), n=20), cyl(.03, .02, (c + .1, f - .165, 1.21), 'bright', rot=(90, 0, 0), n=24)]
    P += [box((.02, .008, .014), (c - .14 + (i % 9) * .026, f - .155 + (i // 9) * -.0035, 1.37 - (i // 9) * .026), 'dark' if i % 5 else 'yellow', .002, 1, (-8, 0, 0)) for i in range(45)]
    # Inside: table, vise, column covers, spindle, lamp.
    P += [box((1.3, .5, .09), (-.1, -.12, .92), 'steel', .005)] + [bar((1.3, .014, .02), (-.1, -.12 + y, .962), 'dark') for y in (-.14, -.05, .04, .13)] + [put(vise(), (-.05, -.12, .965)), box((1.9, .03, 1.5), (0, .55, 1.4), 'steel', .004)] + [box((1.3, .012, .16), (-.1, .53 - i * .004, .9 + i * .17), 'steel', .003) for i in range(7)]
    P += [box((.42, .5, .6), (-.05, .2, 1.95), a, .02, 3), cyl(.075, .16, (-.05, -.12, 1.53), 'steel', .004, 48), cyl(.05, .08, (-.05, -.12, 1.45), 'ground', .003, 40), cyl(.006, .07, (-.05, -.12, 1.385), 'carbide', n=14), box((.9, .05, .02), (-.05, f + .16, 2.06), 'glow', 0)] + [tube([(-.05 + s * .1, 0, 1.7), (-.05 + s * .13, -.08, 1.5), (-.05 + s * .07, -.11, 1.42)], .01, 'dark', 10) for s in (-1, 1)]
    # Lamp tower, vents, coolant tank, chip bin, cabinet, pipes, plates.
    P += [cyl(.012, .16, (.8, f + .2, H), 'steel', n=12)] + [cyl(.03, .055, (.8, f + .2, H + .15 + i * .057), m, .003, 24) for i, m in enumerate(('towerG', 'yellow', 'red'))] + [cyl(.032, .012, (.8, f + .2, H + .322), 'dark', n=24)]
    P += [bar((.34, .012, .02), (-.75, f - .028, .2 + i * .045), 'dark', (35, 0, 0)) for i in range(8)] + [box((.7, .55, .34), (-W / 2 - .3, .2, .19), b, .012), cyl(.075, .34, (-W / 2 - .3, .1, .36), 'charcoal', .01, 32), cyl(.05, .1, (-W / 2 - .3, .32, .36), 'steel', n=24), tube([(-W / 2 - .3, .1, .68), (-W / 2 - .34, .1, .95), (-W / 2 - .02, .15, 1.05)], .016, 'rubber', 10), tube([(-W / 2 - .3, .32, .45), (-W / 2 - .36, .4, .8), (-W / 2 - .02, .4, .85)], .02, 'rubber', 10)]
    P += [box((.5, .26, 1.5), (W / 2 + .15, .4, 1.15), a, .012, 3), box((.02, .012, .1), (W / 2 + .3, .262, 1.2), 'dark', .004), box((.12, .003, .05), (-W / 2 + .21, f - .032, 1.8), 'dark', 0), box((.16, .003, .11), (-W / 2 + .21, f - .032, 1.62), 'yellow', 0), tube([(W / 2, .5, 2.0), (W / 2 + .2, .6, 2.6), (W / 2 + .3, 1.2, 3.4), (W / 2 + .3, 1.6, 4.3)], .025, 'dark', 12)]
    P += [bolt((-W / 2 + .03, f - .028, z), .006, (90, 0, 0)) for z in (.75, 1.2, 1.65, 2.1)] + [bolt((W / 2 - .03, f - .028, z), .006, (90, 0, 0)) for z in (.75, 1.2, 1.65, 2.1)]
    return P

def rack():
    """Bar stock lying on brackets, sawn ends towards us."""
    P = [box((.07, .07, 1.9), (x, y, .95), 'enamel', .006) for x in (-.5, .5) for y in (-.7, .7)] + [box((.05, 1.5, .05), (x, 0, z), 'enamel', .004) for x in (-.5, .5) for z in (.35, .8, 1.25, 1.7)] + [box((1.1, .05, .05), (0, y, z), 'enamel', .004) for y in (-.7, .7) for z in (.3, .75, 1.2, 1.65)]
    for z in (.33, .78, 1.23, 1.68):
        x = -.44
        while x < .42:
            w = float(rnd.choice([.05, .08, .1, .12])); h = float(rnd.choice([.036, .05, .08])); L = 2.2 + rnd.uniform(-.5, .3); m = str(rnd.choice(['alu', 'alu', 'steel', 'brass', 'iron'])); y = rnd.uniform(-.1, .1)
            if rnd.random() < .45: P.append(cyl(w / 2, L, (x + w / 2, y - L / 2, z + .05 + w / 2 - .02), m, .001, 24, (-90, 0, 0)))
            else: P.append(box((w, L, h), (x + w / 2, y, z + .025 + h / 2), m, .001, 1))
            x += w + rnd.uniform(.004, .03)
    return P

# Bench ----------------------------------------------------------------------
BENCH = dict(x0=-1.75, x1=1.85, front=-.38, back=.37, z=.92)
def bench():
    P = []; b = BENCH; L = b['x1'] - b['x0']; c = (b['x0'] + b['x1']) / 2; y = b['front']
    for i in range(5): P.append(box((L, .147, .07), (c, y + .075 + i * .15, b['z'] - .035), 'benchtop', .0035, 2))
    P += [box((L + .012, .008, .075), (c, y - .004, b['z'] - .036), 'steel', .0015), box((L, .03, .008), (c, y - .011 + .02, b['z'] - .076), 'steel', .001)] + [bolt((x, y - .008, b['z'] - .036), .005, (90, 0, 0), 'steel') for x in np.arange(b['x0'] + .1, b['x1'], .4)]
    for x in (b['x0'] + .15, c, b['x1'] - .15): P += [box((.08, .08, .85), (x, yy, .425), 'enamel', .006) for yy in (y + .08, b['back'] - .08)] + [box((.06, .6, .06), (x, 0, .8), 'enamel', .004), box((.06, .6, .06), (x, 0, .2), 'enamel', .004)]
    P += [box((L - .2, .6, .03), (c, 0, .245), 'planks', .004)]
    # Back rail with a lip, so nothing rolls off.
    P += [box((L, .025, .09), (c, b['back'] + .005, b['z'] + .02), 'benchtop', .004)]
    for i in range(3): P += [box((.42, .5, .14), (b['x0'] + .5 + i * 1.2, y + .27, .77), 'enamel', .006), box((.4, .02, .12), (b['x0'] + .5 + i * 1.2, y + .012, .77), 'enamel', .006), box((.1, .02, .014), (b['x0'] + .5 + i * 1.2, y - .006, .79), 'steel', .004)]
    return P

# Things other people made and gave away: see assets/CREDITS-weeks.md.
ATLAS = {}
def prop(name, at, turn=0, scale=1., tilt=(0, 0), keep=.5, only=None):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{HERE_PH}{name}/{name}.gltf'); new = [o for o in bpy.data.objects if o not in before]
    ms = [o for o in new if o.type == 'MESH' and (not only or any(q in o.name for q in only))]
    if keep < 1:
        for o in ms: d = o.modifiers.new('less', 'DECIMATE'); d.ratio = keep
    bpy.context.view_layer.update(); o = join(ms, name)
    for q in new:
        try:
            if q != o: bpy.data.objects.remove(q)
        except ReferenceError: pass
    v = np.array([p.co for p in o.data.vertices]); low = v[:, 2].min(); mid = (v.min(0) + v.max(0)) / 2
    o.data.transform(Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Euler((math.radians(tilt[0]), math.radians(tilt[1]), 0)).to_matrix().to_4x4() @ Matrix.Scale(scale, 4) @ Matrix.Translation((-mid[0], -mid[1], -low)))
    k = ATLAS.setdefault(name, len(ATLAS)); uv = o.data.uv_layers[0]; uv.name = 'UVMap'; n = np.empty(len(uv.data) * 2, 'f4'); uv.data.foreach_get('uv', n); n = np.clip(n.reshape(-1, 2) % 1.000001, .002, .998)
    n = (n + [k % 4, 3 - k // 4]) / 4; uv.data.foreach_set('uv', n.ravel().astype('f4'))
    for extra in list(o.data.uv_layers)[1:]: o.data.uv_layers.remove(extra)
    o.data.materials.clear(); o.data.materials.append(mat('props')); o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), 'i4')); return o

def gear():
    G = [put(mill(), (-1.0, 3.5, 0), 6), put(lathe_m(), (-4.9, 3.3, 0), 4), put(cell(), (4.35, 3.05, 0), -30), put(rack(), (-3.55, .55, 0), 8)]
    G += [prop('old_drill_press', (1.62, 4.55, .62), 172, 1.25, keep=.5), box((.6, .55, .62), (1.62, 4.55, .31), 'enamel', .01), box((.5, .02, .2), (1.62, 4.27, .45), 'grey', .008), box((.5, .02, .2), (1.62, 4.27, .2), 'grey', .008)]
    G += [prop('tool_cart', (1.75, 2.25, 0), 68, 1, keep=.4), prop('metal_stool_02', (-.05, 1.35, 0), 20, 1, keep=.6), prop('metal_stool_02', (2.75, .95, 0), 70, 1, keep=.5), prop('barrel_03', (2.75, 4.6, 0), 30, 1, keep=1), prop('barrel_03', (-2.55, 4.55, 0), 110, 1, keep=1), prop('wooden_broom', (.72, 4.98, 0), 0, 1, (-11, 0), keep=.3), prop('worn_metal_rack', (-2.35, 2.5, 0), 88, 1, keep=1), prop('cardboard_box_01', (-2.35, 2.75, .92), 30, .8, keep=.12), prop('cardboard_box_01', (-2.3, 2.25, .48), 100, .8, keep=.12), prop('oil_tin', (1.68, 2.0, .9), 15, 1, keep=.6), prop('metal_toolbox', (1.74, 2.4, .9), 80, .9, keep=.4)]
    for i in range(14): G.append(cyl(rnd.uniform(.03, .07), rnd.uniform(.05, .16), (-2.35 + rnd.uniform(-.2, .2), 2.05 + i * .06, 1.42 if i % 2 else 1.42), str(rnd.choice(['steel', 'cast', 'alu', 'iron'])), .002, 24))
    # A bin of chips from the mill.
    G += [prism([(-.22, -.3), (.22, -.3), (.26, .3), (-.26, .3)], .45, (2.95, 2.6, .12), 'enamel', .008, 2, (0, 0, -30))] + [cyl(.05, .03, (2.95 + x, 2.6 + y, .05), 'rubber', rot=(90, 0, 30), n=20) for x in (-.18, .18) for y in (-.2, .2)]
    return G
def tops():
    B = bench(); z = BENCH['z']
    B += [prop('bench_vice_01', (-1.42, -.1, z), 95, .85, keep=.8), prop('small_oil_can_01', (-1.13, .22, z), 200, 1, keep=.5), prop('combination_wrench', (-1.12, -.02, z), 72, 1, keep=1), prop('cross_pein_hammer', (-1.02, .12, z), 205, 1, (90, 0), keep=1), prop('boombox', (1.66, .2, z), 12, .75, keep=.6), prop('adjustable_wrench', (1.5, -.2, z), -65, 1, (90, 0), keep=.7)]
    B += [cyl(.045, .1, (1.4, .27, z), 'enamel', .002, 32)] + [cyl(.004, .17, (1.4 + rnd.uniform(-.025, .025), .27 + rnd.uniform(-.025, .025), z + .01), str(rnd.choice(['yellow', 'red', 'dark', 'steel'])), n=6, rot=(rnd.uniform(-9, 9), rnd.uniform(-9, 9), 0)) for _ in range(7)]
    # Blocks for later jobs on the shelf below.
    for i in range(15): B.append(box((.116, .092, .037), (-.55 + (i % 5) * .125, .02 + .003 * (i % 3), .28 + (i // 5) * .0385), 'alu', .0006, 1, (0, 0, rnd.uniform(-3, 3))))
    return B

def loose():
    """What the page moves. Each one has its own origin."""
    # FORGE: one work lamp. The head turns about its swivel; it looks along -Z.
    a = join([box((.07, .07, .012), (0, 0, .006), 'iron', .003), box((.05, .05, .06), (0, 0, .04), 'iron', .006), cyl(.008, .05, (0, -.055, .035), 'steel', rot=(90, 0, 0), n=12), box((.05, .012, .008), (0, -.1, .035), 'steel', .003), cyl(.011, .5, (0, 0, .06), 'steel', n=16), cyl(.018, .05, (0, 0, .55), 'iron', .003, 20)], 'lampPost')
    b = join([cyl(.009, .46, (0, 0, 0), 'steel', rot=(0, 90, 0), n=14), cyl(.018, .04, (0, .02, 0), 'iron', .003, 20, (90, 0, 0)), cyl(.016, .036, (.46, .018, 0), 'iron', .003, 20, (90, 0, 0)), tube([(.02, .012, .01), (.2, .02, .03), (.44, .012, .012)], .0035, 'dark', 8)], 'lampArm')
    c = join([cyl(.012, .03, (0, 0, -.01), 'steel', n=16), lathe([(0, .004), (.022, .004), (.03, -.008), (.034, -.05), (.04, -.06), (.088, -.135), (.092, -.14), (.09, -.143), (.085, -.137), (.036, -.062), (.03, -.05), (0, -.046)], (0, 0, 0), 'yellow', 56), lathe([(.0365, -.0625), (.0855, -.138)], (0, 0, 0), 'white', 56)] + [box((.002, .03, .016), (.031 * math.cos(t), .031 * math.sin(t), -.03), 'dark', 0, rot=(0, 0, math.degrees(t) + 90)) for t in np.arange(6) * math.tau / 6], 'lampHead')
    d = join([lathe([(0, -.05), (.012, -.055), (.014, -.07), (.026, -.09), (.03, -.108), (.022, -.127), (0, -.135)], (0, 0, 0), 'bulbWarm', 24)], 'lampBulb')
    # The traveller: the sheet of paper that goes round the shop with the job.
    e = join([box((.232, .325, .0035), (0, 0, .00175), 'wood', .0015), box((.09, .03, .012), (0, .145, .0085), 'steel', .003), tube([(-.04, .15, .013), (-.03, .165, .02), (.03, .165, .02), (.04, .15, .013)], .0022, 'bright', 8)], 'board')
    # A tray, a box lined with paper, the crate twenty parts leave in.
    f = join([box((.44, .32, .012), (0, 0, .006), 'planks', .002)] + [box((.44, .012, .06), (0, s * .16, .03), 'planks', .002) for s in (-1, 1)] + [box((.012, .32, .06), (s * .22, 0, .03), 'planks', .002) for s in (-1, 1)], 'tray')
    return [a, b, c, d, e, f]

GREY = True
def greys():
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        b = m.node_tree.nodes['Principled BSDF'].inputs['Base Color']; c = b.default_value; l = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; b.default_value = (l, l, l, 1)
def outside(color, up=1., down=.16):
    """Sky above, ground below, one colour channel."""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n = w.node_tree; bg = n.nodes['Background']
    tc = n.nodes.new('ShaderNodeTexCoord'); sp = n.nodes.new('ShaderNodeSeparateXYZ'); mr = n.nodes.new('ShaderNodeMapRange'); mx = n.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
    n.links.new(tc.outputs['Generated'], sp.inputs[0]); n.links.new(sp.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = -.02; mr.inputs[2].default_value = .02
    n.links.new(mr.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = (*[k * down for k in color], 1); mx.inputs[7].default_value = (*[k * up for k in color], 1); n.links.new(mx.outputs[2], bg.inputs[0])
def sun_at(hour):
    r = math.radians; H, a, d = r(15 * (hour - 12.08)), r(50), r(-18.5); s = math.sin(a) * math.sin(d) + math.cos(a) * math.cos(d) * math.cos(H); el = math.asin(s)
    az = math.degrees(math.atan2(math.sin(H), math.cos(H) * math.sin(a) - math.tan(d) * math.cos(a))) + 180 - FACING
    return Vector((math.sin(r(az)) * math.cos(el), math.cos(r(az)) * math.cos(el), math.sin(el)))
def sunlight(hour, color, power=1.):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.color = color; l.angle = math.radians(1.2); o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o); o.rotation_euler = sun_at(hour).to_track_quat('Z', 'Y').to_euler(); return o
def lamps(color, strength=26):
    b = mat('bulb').node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = strength
def glowing(color, strength=9):
    b = mat('glow').node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = strength
def desk(color, at=(.62, .3, 1.5), look=(.35, -.12, .92), power=6.):
    l = bpy.data.lights.new('desk', 'SPOT'); l.energy = power; l.color = color; l.spot_size = math.radians(70); l.spot_blend = .5; l.shadow_soft_size = .03; o = bpy.data.objects.new('desk', l); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); return o
SUNS = (8.25, 9.5, 11, 12.75, 14.75)
def indoors(o):
    """Throw away the outside of the walls and roof. Nobody sees it, and it would
    take most of the light picture."""
    bm = bmesh.new(); bm.from_mesh(o.data); gone = []
    for f in bm.faces:
        p = f.calc_center_median() + f.normal * .02
        if abs(p.x) > XW + .02 and f.normal.x * p.x > 0 or p.y > WALL + .45 or p.y < YB - .02 and f.normal.y < 0 or p.z < -.005 or p.z > TOP + .005 and f.normal.z >= 0 or (abs(p.x) > XW + .02 or p.y < YB - .02 or p.z > TOP + .005): gone.append(f)
    bmesh.ops.delete(bm, geom=gone, context='FACES'); bm.to_mesh(o.data); bm.free(); print('outside faces gone', len(gone))
def lights_off():
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    lamps((0, 0, 0), 0); glowing((0, 0, 0), 0)
def state(k):
    """Three lights at once, one in each channel."""
    lights_off(); R, G, B = (1, 0, 0), (0, 1, 0), (0, 0, 1)
    if k == 'a': outside(R); lamps(G); glowing(B)
    elif k == 'b': outside(R, 0, 0); [sunlight(h, c) for h, c in zip(SUNS[:3], (R, G, B))]
    elif k == 'c': outside(R, 0, 0); [sunlight(h, c) for h, c in zip(SUNS[3:], (R, G))]; desk(B)
    elif k == 'e': outside(R); [sunlight(h, G, .34) for h in SUNS[1:4]]; lamps(B); glowing(B)

if __name__ == '__main__' and len(sys.argv) > 1:
    todo = sys.argv[1]; T = '/tmp/claude-0/s/183803141104/scratchpad/weeks/'
    if todo == 'export':
        L = loose(); export(T + 'loose.glb', L)
        sys.exit()
    A = join(shell(), 'shell'); indoors(A); B = join(gear(), 'gear'); C = join(tops(), 'bench')
    json.dump(ATLAS, open(T + 'atlas.json', 'w')); print('triangles', {o.name: tris([o]) for o in (A, B, C)})
    if todo == 'look':
        for o in list(bpy.data.objects):
            if o.type == 'EMPTY': bpy.data.objects.remove(o)
        h = float(sys.argv[3]) if len(sys.argv) > 3 else 14.5
        outside((.75, .88, 1.05), 1.6, .3); sunlight(h, (1, .82, .6), 9)
        shot(sys.argv[2] + 'a.png', (.3, -1.5, 1.62), (1.65, 3, 1.15), 32, (960, 540), 24, exposure=1.2)
        shot(sys.argv[2] + 'b.png', (-1.2, -3.6, 1.9), (.4, 3, 1.5), 24, (960, 540), 24, exposure=1.2)
        shot(sys.argv[2] + 'c.png', (-1.3, 1.3, 1.6), (-1.0, 3.2, 1.35), 35, (700, 700), 24, exposure=1.8)
        shot(sys.argv[2] + 'd.png', (3.0, .3, 1.6), (4.1, 2.6, 1.3), 28, (700, 700), 24, exposure=1.8)
    elif todo == 'build': export(T + 'draft.glb', [A, B, C])
    elif todo in ('bake', 'env'):
        greys()
        if todo == 'env': state('e'); panorama(T + 'env.hdr', (.2, 0, 1.12), 1024, int(sys.argv[2]) if len(sys.argv) > 2 else 96)
        else:
            size = int(sys.argv[2]); n = int(sys.argv[3])
            skip = sys.argv[4].split(',') if len(sys.argv) > 4 else []   # already baked: only lay out the light picture again
            for o, s in ((A, size), (B, size * 3 // 4), (C, size // 2)):
                if o.name in skip: lightmap(o, T + 't/skip.webp', 8, 1); continue
                for k in 'abc': state(k); px = lightmap(o, T + f'{o.name}-{k}.webp', s, n, direct=k == 'a', top=1.5); np.save(T + f'{o.name}-{k}.npy', px.astype('f2')); print('baked', o.name, k, float(px.mean()), flush=True)
            export(T + 'shop.glb', [A, B, C])
