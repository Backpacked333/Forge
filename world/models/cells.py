"""A customer's building as an architect's model on a workbench, and the eight things
that stop a cell.   python models/cells.py [look view ... | bake sheet ...]

Everything called their_* and mini_* is in the building's own metres (x along it, z
from the back wall to the open side, floor at 0) and the page shows it at 1:50. The
rest is life size. Baked light comes in two sheets of three lamps, one lamp in each
colour channel, so the page can turn each up or down:
 a: red the workshop window behind, green what the work lamp throws back, blue the hall's own lamps
 b: red the cell, green the street lamps, blue the thirty windows
"""
import cell
from cell import *
from clean import clean
nodes = cell.nodes; rnd = np.random.default_rng(5); TMP = os.environ.get('CELLS_TMP', '/tmp/claude-0/s/183803141104/scratchpad/cx/'); LOOK = 'look' in sys.argv
P = lambda x, z, y=0: (x, -z, y)                       # building place to Blender place
W, D, H = 32, 18, 6.2; BASE = 2.1                      # the hall, and how thick its base is
BAY0, BAY = 1.7, 3.1; bay = lambda i: BAY0 + i * BAY    # ten parking bays
# What the model is made of: colour, metal, roughness, and which way it has a grain.
# (0 none, 1 wood along x, 2 along y, 3 along z, 4 fine grit, 5 brushed, 6 fibre, 9 painted by the page)
MADE = dict(card=((.76, .75, .72), 0, .82, 6), cut=((.34, .028, .016), 0, .55, 0), bassx=((.63, .47, .30), 0, .58, 1), bassy=((.63, .47, .30), 0, .58, 2), bassz=((.63, .47, .30), 0, .58, 3), burnt=((.085, .045, .024), 0, .8, 0),
    ebony=((.020, .017, .016), 0, .34, 1), slab=((.47, .465, .445), 0, .36, 0), joint=((.16, .155, .145), 0, .8, 0), grit=((.026, .027, .030), 0, .86, 4), kerb=((.40, .39, .37), 0, .75, 4), yard=((.17, .17, .165), 0, .8, 4), line=((.72, .72, .69), 0, .6, 0), yellowline=((.68, .37, .02), 0, .55, 0), passline=((.015, .30, .15), 0, .5, 0),
    brassy=((.76, .52, .22), 1, .27, 5), flock=((.045, .075, .030), 0, 1, 6), foam=((.075, .125, .052), 0, .95, 6), wire=((.30, .17, .09), 1, .4, 0), oldgreen=((.075, .165, .125), 0, .42, 0), oldgrey=((.23, .25, .25), 0, .45, 0), oldblue=((.045, .10, .20), 0, .42, 0), box=((.44, .29, .155), 0, .85, 6), box2=((.54, .40, .25), 0, .85, 6), binblue=((.02, .085, .27), 0, .4, 0), binred=((.42, .03, .018), 0, .4, 0),
    forklift=((.62, .30, .015), 0, .4, 0), door=((.0, .20, .16), 0, .42, 0), column=((.055, .062, .068), 0, .42, 0), sprinkler=((.38, .025, .015), 0, .4, 0), truck=((.62, .63, .64), 0, .35, 0), coat=((1, 1, 1), 0, .8, 9), body=((1, 1, 1), 0, .22, 9), glassy=((.012, .014, .017), 0, .06, 0), legs=((.045, .05, .06), 0, .85, 0), face=((.55, .33, .22), 0, .6, 0), hair=((.05, .03, .02), 0, .8, 0), shoe=((.02, .02, .02), 0, .6, 0), chrome=((.75, .76, .78), 1, .12, 0), tyre=((.012, .012, .013), 0, .8, 0), rim=((.42, .43, .45), 1, .28, 0), plateW=((.7, .7, .66), 0, .5, 0), roof=((.10, .055, .045), 0, .75, 6), slate=((.030, .033, .038), 0, .5, 0))
for k, (c, m, r, g) in MADE.items(): SURFACE[k] = (c, m, r)
S = []
def b(s, at, m='card', r=.0, rot=(0, 0, 0), seg=1): S.append(box(s, at, m, r, seg, rot)); return S[-1]
def bar(a, c, w, m, h=None):
    a, c = Vector(a), Vector(c); v = c - a; q = box((w, h or w, v.length), (a + c) / 2, m, 0); q.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); S.append(q); return q
def rod(a, c, r, m, n=8):
    a, c = Vector(a), Vector(c); v = c - a; q = cyl(r, v.length, a, m, 0, n); q.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); S.append(q); return q
def done(name, **k): o = node(name, S[:], **k); S.clear(); return o

# The building ---------------------------------------------------------------------
def ground():
    """The slab, the road, the bays: big flat things, so their light needs few points."""
    b((W + .5, D + .3, .16), P(W / 2, D / 2, -.02), 'slab', .02)
    for x in range(4, W, 4): b((.035, D + .2, .01), P(x, D / 2, .058), 'joint')
    for z in (4.5, 9, 13.5): b((W + .4, .035, .01), P(W / 2, z, .058), 'joint')
    b((47, 10.1, .06), P(15.6, 23.45, -.07), 'grit'); b((7.1, 22.7, .06), P(-4.35, 7.1, -.07), 'grit'); b((6.4, 22.7, .06), P(35.9, 7.1, -.07), 'yard'); b((33.3, 3.2, .06), P(16, -2.65, -.07), 'flock')
    # Kerbs, the path along the front, the verge by the road.
    b((33.6, .55, .14), P(16.1, 18.42, -.02), 'kerb', .02); b((47, .5, .14), P(15.6, 28.35, -.02), 'kerb', .02); b((.4, 18.6, .12), P(-.62, 9, -.02), 'kerb', .02)
    # Bays: ten, and a green pair that is the pass mark.
    for i in range(11): b((.13, 4.6, .02), P(bay(i) - BAY / 2, 21.05, -.035), 'line')
    b((BAY * 10 + .13, .13, .02), P(bay(4.5), 18.80, -.035), 'line')
    for i in range(2): b((BAY - .34, 4.3, .015), P(bay(i), 21.05, -.0365), 'passline')
    for x in np.arange(-6.6, 39, 4.1): b((2.3, .17, .02), P(x, 25.95, -.035), 'line')
    b((.17, 3.6, .02), P(-1.35, 12.6, -.035), 'line')
    # The fire lane, the dock lane.
    for s in (-1, 1): b((.13, 14.4, .02), P(20 + s, 7.2, .057), 'yellowline')
    b((12.8, .13, .02), P(25.6, 14.4, .057), 'yellowline'); b((.13, 3.6, .02), P(19.2, 16.2, .057), 'yellowline')
    for z in np.arange(.9, 14.2, .95): b((1.96, .12, .015), P(20, z, .056), 'yellowline', 0, (0, 0, 32))
    for x in np.arange(20, 31.8, .95): b((.12, 3.5, .015), P(x, 16.2, .056), 'yellowline', 0, (0, 0, -30))
    for x0, x1, z0, z1 in ((.7, 6.8, 5.5, 12.4), (9, 13.6, .5, 3.4), (9, 15.2, 14.0, 17.2)):   # their machines stand in white lines
        for a, c, w, d in ((x0, z0, x1 - x0, 0), (x0, z1, x1 - x0, 0), (x0, z0, 0, z1 - z0), (x1, z0, 0, z1 - z0)): b((w or .08, d or .08, .012), P(a + w / 2, c + d / 2, .057), 'line')
    for x, z in ((4.5, 23.9), (29.5, 23.9), (-6.9, 20)): b((.62, .4, .02), P(x, z, -.034), 'joint'); [b((.05, .36, .02), P(x - .22 + i * .11, z, -.030), 'kerb') for i in range(5)]
    S.append(cyl(.34, .02, P(12.5, 26.9, -.045), 'joint', 0, 24)); S.append(cyl(.29, .02, P(12.5, 26.9, -.040), 'kerb', 0, 24)); done('their_ground')

def shell():
    """Walls of card with their cut faces painted, thirty windows, the base."""
    w = -.2
    b((W + .8, .4, 2.62), P(W / 2, w, 1.31), 'card'); b((W + .8, .4, .92), P(W / 2, w, 5.71), 'card')
    for i in range(31): b((.24, .4, 2.63), P(1 + i, w, 3.935), 'card')
    for s in (.44, W - .44): b((.88, .4, 2.63), P(s, w, 3.935), 'card')
    for i in range(30):   # basswood frames, cut by laser
        x = 1.5 + i; [b((.05, .16, 2.6), P(x + s * .355, -.12, 3.935), 'bassz') for s in (-1, 1)]; [b((.76, .16, .05), P(x, -.12, z), 'bassx') for z in (2.65, 5.22)]; b((.76, .09, .04), P(x, -.12, 4.35), 'bassx'); b((.84, .56, .07), P(x, -.2, 2.63), 'bassx', .01)
    b((30.4, .05, .34), P(16, .02, 2.36), 'steel', .008); b((W + .4, .06, .22), P(W / 2, .01, .17), 'joint')   # the strip that numbers the nights
    for x in (8, 16, 24): b((.05, .012, 6), P(x, .004, 3.1), 'joint')
    # End walls stop short so the eye can get in. The right one has the dock door.
    b((.4, 4.6, H), P(-.2, 2.1, H / 2), 'card'); b((.4, 3.0, 3.4), P(-.2, 5.9, 1.7), 'card'); b((.4, 7.0, 1.1), P(-.2, 10.9, .55), 'card')
    b((.4, 14.4, 3.2), P(W + .2, 7.2, 1.6), 'card'); b((.4, 6.4, 3.0), P(W + .2, 3.0, 4.7), 'card'); b((.4, .5, 3.2), P(W + .2, 18.15, 1.6), 'card')
    # Where the knife went through: red.
    b((W + .84, .43, .05), P(W / 2, w, H - .015), 'cut'); b((.43, 4.64, .05), P(-.2, 2.1, H - .015), 'cut'); b((.43, .05, 2.8), P(-.2, 4.40, 4.8), 'cut'); b((.43, 3.0, .05), P(-.2, 5.9, 3.40), 'cut'); b((.43, .05, 2.3), P(-.2, 7.41, 2.25), 'cut'); b((.43, 7.0, .05), P(-.2, 10.9, 1.1), 'cut'); b((.43, .05, 1.1), P(-.2, 14.41, .55), 'cut')
    b((.43, 6.44, .05), P(W + .2, 3.0, H - .015), 'cut'); b((.43, .05, 3.0), P(W + .2, 6.21, 4.7), 'cut'); b((.43, 8.2, .05), P(W + .2, 10.3, 3.2), 'cut'); b((.43, .54, .05), P(W + .2, 18.15, 3.2), 'cut'); b((.43, .05, 3.2), P(W + .2, 18.41, 1.6), 'cut')
    b((W + .5, .05, .16), P(W / 2, D + .165, -.02), 'cut')
    b((.5, 3.5, .30), P(W + .2, 16.1, 3.72), 'column', .04); [b((.08, 3.3, .12), P(W + .1, 16.1, 3.5 - i * .125), 'steel', .02) for i in range(5)]; [b((.10, .12, 3.4), P(W + .02, z, 1.7), 'yellowline') for z in (14.45, 17.85)]
    # Fire door and its sign.
    b((1.75, .12, 2.55), P(20, .02, 1.27), 'column', .02); b((1.5, .14, 2.35), P(20, .04, 1.2), 'door', .02); b((1.1, .10, .10), P(20, .14, 1.12), 'steel', .02); b((.30, .03, .55), P(20.4, .125, 1.75), 'glassy'); b((1.0, .10, .36), P(20, .08, 2.88), 'door', .02)
    # The base: ebony with a brass line let into it, and a sheet of card under the town.
    x0, x1, z0, z1 = -7.95, 39.15, -4.3, 28.65; b((x1 - x0, z1 - z0, .10), P((x0 + x1) / 2, (z0 + z1) / 2, -.15), 'card'); b((x1 - x0 + .3, z1 - z0 + .3, BASE - .2), P((x0 + x1) / 2, (z0 + z1) / 2, -.2 - (BASE - .2) / 2), 'ebony', .10, seg=3); b((x1 - x0 + .5, z1 - z0 + .5, .10), P((x0 + x1) / 2, (z0 + z1) / 2, -.30), 'brassy', .03); b((x1 - x0 - .8, z1 - z0 - .8, .2), P((x0 + x1) / 2, (z0 + z1) / 2, -BASE - .02), 'joint'); done('their_shell')

def lathe_old(x, z, m):
    """A centre lathe of about 1960, seen from its own front (+z)."""
    q = lambda s, a, mm, r=.03, rot=(0, 0, 0), seg=1: b(s, P(x + a[0], z + a[1], a[2]), mm, r, rot, seg); r = lambda a, c, rr, mm, n=10: rod(P(x + a[0], z + a[1], a[2]), P(x + c[0], z + c[1], c[2]), rr, mm, n)
    q((1.02, .74, .66), (-1.15, 0, .37), m, .05, seg=2); q((.66, .62, .66), (1.2, 0, .37), m, .05, seg=2); q((3.3, .96, .05), (.05, .04, .72), 'oldgrey', .02)
    q((3.05, .16, .30), (.12, -.17, .90), m, .02); q((3.05, .16, .30), (.12, .17, .90), m, .02); [q((.09, .34, .16), (a, 0, .86), m, 0) for a in np.arange(-.9, 1.7, .5)]; [q((2.55, .05, .05), (.36, a, 1.075), 'steel', .01) for a in (-.2, -.1, .1, .2)]
    q((1.0, .70, .62), (-1.12, 0, 1.36), m, .06, seg=2); q((.24, .78, 1.05), (-1.70, 0, 1.18), m, .06, seg=2); q((.90, .60, .05), (-1.10, 0, 1.69), 'oldgrey', .02); q((.62, .02, .30), (-1.12, .355, 1.42), 'oldgrey', .01)
    for i, a in enumerate((-1.36, -1.12, -.88)): S.append(disc(.055, .05, P(x + a, z + .36, 1.38 + .05 * (i % 2)), YN, 'steel', .01, 12)); r((a, .41, 1.38 + .05 * (i % 2)), (a + .05 * (i - 1), .46, 1.60), .014, 'steel', 6); S.append(cyl(.03, .05, P(x + a + .05 * (i - 1), z + .46, 1.60), 'shoe', .01, 8))
    S.append(disc(.10, .10, P(x - .62, z, 1.38), XP, 'steel', .01, 20)); S.append(disc(.25, .17, P(x - .52, z, 1.38), XP, 'steel', .015, 28)); [b((.13, .07, .13), P(x - .30, z + .15 * math.sin(a), 1.38 + .15 * math.cos(a)), 'steel', .01, (math.degrees(a), 0, 0)) for a in (0, 2.09, 4.19)]; r((-.35, 0, 1.38), (.95, 0, 1.38), .062, 'chrome', 16)
    q((.52, .80, .10), (.30, .02, 1.15), 'oldgrey', .02); q((.46, .16, .34), (.30, .40, 1.0), m, .04, seg=2); q((.30, .42, .10), (.30, .06, 1.25), 'steel', .01); q((.15, .15, .15), (.30, .16, 1.37), 'steel', .015); r((.30, .10, 1.39), (.22, -.0, 1.385), .02, 'joint', 6)
    for a, rr in ((.16, .13), (.45, .07)): S.append(ring(rr - .022, rr, .03, P(x + a, z + .50, .98), 'chrome', .004, 20, YN)); r((a, .48, .98), (a, .54, .98), .018, 'steel', 8)
    q((.42, .34, .34), (1.30, 0, 1.24), m, .05, seg=2); r((1.08, 0, 1.38), (.90, 0, 1.38), .05, 'chrome', 12); S.append(ring(.10, .13, .035, P(x + 1.55, z, 1.38), 'chrome', .005, 18, XP))
    r((-.6, .30, .92), (1.55, .30, .92), .022, 'chrome', 8); r((-.6, .33, .84), (1.55, .33, .84), .014, 'chrome', 6); q((3.1, .03, 1.0), (.1, -.46, 1.22), m, .01); q((.36, .10, .30), (1.0, -.40, 1.95), 'oldgrey', .02); r((.7, -.44, 1.7), (.55, -.05, 2.05), .015, 'steel', 6); S.append(lathe([(.03, .07), (.09, 0), (.08, 0), (.02, .06)], P(x + .55, z - .03, 1.98), 'oldgrey', 14, close=True))

def fit():
    """Steel columns, their machines, racks, an office, the crane."""
    for x in (8, 16, 24):
        for z in (5, 13):
            h = 5.12 if z == 5 else 5.12; [b((.36, .05, h), P(x, z + s * .155, h / 2 + .06), 'column', .008) for s in (-1, 1)]; b((.05, .28, h), P(x, z, h / 2 + .06), 'column'); b((.62, .62, .05), P(x, z, .085), 'steel', .01); [S.append(cyl(.032, .07, P(x + a, z + c, .10), 'chrome', .008, 8)) for a in (-.23, .23) for c in (-.23, .23)]; b((.40, .37, 1.1), P(x, z, .62), 'yellowline', .01); [b((.41, .38, .14), P(x, z, .3 + i * .3), 'joint') for i in range(3)]
    # The board the power comes from, its warning plate and its pipes.
    b((.62, 1.95, 2.2), P(W - .34, 2.2, 1.16), 'oldgrey', .03); [b((.03, .60, 1.95), P(W - .665, 1.56 + i * .64, 1.16), 'oldgrey', .02) for i in range(3)]; [b((.03, .04, .22), P(W - .69, 1.78 + i * .64, 1.2), 'chrome', .01) for i in range(3)]; b((.02, .26, .26), P(W - .69, 2.2, 1.72), 'yellowline', 0, (45, 0, 0)); [b((.02, .3, .02), P(W - .69, 2.84, 1.5 + i * .07), 'joint') for i in range(6)]
    for i in range(3): S.append(tube([P(W - .22, 1.7 + i * .16, 2.2), P(W - .10, 1.7 + i * .16, 2.6), P(W - .08, 1.7 + i * .16, 5.4), P(W - .08, 1.9 + i * .3, 5.65), P(W - .08, 5.6, 5.65 + i * .09)], .05, 'steel', 8, smooth=3))
    for i, m in enumerate(('oldgreen', 'oldgreen', 'oldgrey')): lathe_old(3.75, 6.85 + i * 2.25, m)
    # A row by the open side: a bench with a vise, a band saw, a pillar drill.
    x = 10.4; b((2.0, .85, .09), P(x, 15.7, .93), 'bassx', .01); [b((.10, .10, .88), P(x + a, 15.7 + c, .5), 'column') for a in (-.88, .88) for c in (-.32, .32)]; b((1.8, .7, .04), P(x, 15.7, .35), 'steel'); b((.5, .6, .62), P(x - .55, 15.7, .6), 'binred', .02); [b((.44, .02, .16), P(x - .55, 16.01, .42 + i * .19), 'steel', .01) for i in range(3)]
    b((.30, .22, .18), P(x + .6, 16.0, 1.08), 'oldblue', .03); b((.26, .06, .10), P(x + .6, 16.15, 1.20), 'steel', .01); b((.26, .06, .10), P(x + .6, 16.0, 1.20), 'steel', .01); rod(P(x + .6, 16.15, 1.12), P(x + .6, 16.42, 1.12), .022, 'chrome', 8); b((1.9, .05, 1.0), P(x, 15.28, 1.5), 'bassx'); [b((.05 + .04 * (i % 3), .03, .28 + .1 * (i % 2)), P(x - .8 + i * .2, 15.33, 1.55), 'steel', .005) for i in range(9)]
    x = 12.55; b((1.75, .62, .55), P(x, 15.8, .33), 'oldblue', .04, seg=2); b((1.9, .72, .06), P(x, 15.8, .64), 'steel', .01); b((.10, .42, .24), P(x - .1, 15.8, .79), 'oldgrey', .02); b((.10, .42, .24), P(x + .28, 15.8, .79), 'oldgrey', .02); [rod(P(x - 1.15, 15.68 + i * .12, .74), P(x + 1.05, 15.68 + i * .12, .74), .055, 'steel', 10) for i in range(2)]
    tilt = -17; c, s = math.cos(math.radians(tilt)), math.sin(math.radians(tilt)); at = lambda u, v, z=15.8: P(x + u * c + v * s, z, 1.32 - u * s + v * c)   # the bow of the saw, half way up
    for u in (-.62, .62): S.append(cyl(.34, .20, P(x + u * c, 15.7, 1.32 - u * s), 'oldblue', .03, 28, YP)); S.append(cyl(.08, .06, P(x + u * c, 15.94, 1.32 - u * s), 'chrome', .01, 12, YN))
    b((1.2, .18, .26), at(0, .20), 'oldblue', .04, (0, tilt * -1, 0), 2); b((.95, .02, .04), at(0, -.32), 'chrome', 0, (0, -tilt, 0)); b((.34, .3, .3), at(.62, .42), 'oldgrey', .03)
    x = 14.3; b((.78, .62, .12), P(x, 15.8, .12), 'oldgreen', .02); S.append(cyl(.075, 1.95, P(x, 15.62, .15), 'chrome', .01, 16)); b((.52, .46, .07), P(x, 15.88, .98), 'steel', .01); b((.22, .3, .16), P(x, 15.68, .94), 'oldgreen', .02); b((.36, .86, .42), P(x, 15.78, 1.98), 'oldgreen', .06, seg=2); b((.30, .34, .34), P(x, 15.42, 2.0), 'oldgrey', .04); S.append(cyl(.05, .42, P(x, 16.02, 1.38), 'chrome', .01, 12)); rod(P(x + .18, 15.95, 1.86), P(x + .42, 16.05, 1.66), .014, 'chrome', 6); rod(P(x + .18, 15.95, 1.86), P(x + .30, 16.02, 2.12), .014, 'chrome', 6)
    # Racks, and what a shop keeps on them.
    for x in (9.35, 11.3, 13.25):
        for z in (.85, 1.95): b((.09, .09, 3.7), P(x, z, 1.9), 'oldblue')
        [bar(P(x, .85, .3 + i * .85), P(x, 1.95, .75 + i * .85), .035, 'oldblue') for i in range(4)]
    for k, z0 in enumerate((.32, 1.5, 2.68)):
        [b((3.95, .06, .13), P(11.3, z, z0), 'forklift') for z in (.85, 1.95)]
        for j in range(4):
            x = 9.9 + j * .97; kind = int(rnd.integers(5)); w = rnd.uniform(.66, .84); h = rnd.uniform(.34, .78); b((.86, 1.05, .10), P(x, 1.4, z0 + .12), 'bassx'); [b((.10, 1.0, .06), P(x + a, 1.4, z0 + .16), 'bassz') for a in ()]
            if kind < 2: b((w, .92, h), P(x, 1.4, z0 + .17 + h / 2), 'box', .01); b((w + .006, .10, .006), P(x, 1.4, z0 + .17 + h), 'box2'); b((.24, .01, .16), P(x + .1, 1.865, z0 + .3 + h * .3), 'plateW')
            elif kind == 2: [b((.36, .42, .22), P(x + a, 1.4 + c, z0 + .30 + e), m, .02) for a, c, e, m in ((-.2, .25, 0, 'binblue'), (.2, .25, 0, 'binblue'), (-.2, .25, .24, 'binred'), (.2, -.2, 0, 'binblue'), (.2, .25, .24, 'binblue'), (-.2, -.2, 0, 'binred'))]
            elif kind == 3: [b((.74, .30, .05), P(x, 1.0 + i * .19, z0 + .21 + j2 * .06), 'steel', .004) for i in range(4) for j2 in range(3)]
            else: b((.40, .5, .66), P(x - .2, 1.55, z0 + .5), 'box2', .01); b((.36, .8, .40), P(x + .2, 1.45, z0 + .37), 'box', .01); b((.36, .5, .3), P(x + .2, 1.5, z0 + .73), 'box2', .01)
    # A forklift on its way.
    fx, fz = 17.35, 10.8; b((1.0, 1.5, .42), P(fx, fz + .05, .50), 'forklift', .08, seg=2); b((.98, .55, .62), P(fx, fz + .92, .82), 'column', .12, seg=3); b((.9, .7, .30), P(fx, fz + .35, .84), 'forklift', .06, seg=2); b((.46, .46, .12), P(fx, fz + .30, 1.04), 'shoe', .04, seg=2); b((.46, .12, .46), P(fx, fz + .56, 1.28), 'shoe', .04, seg=2); [rod(P(fx + a, fz + c, .7), P(fx + a * .86, fz + c * .82, 2.12), .028, 'column', 6) for a in (-.44, .44) for c in (-.55, .95)]; b((.86, 1.2, .05), P(fx, fz + .16, 2.14), 'column', .01); [b((.05, 1.1, .03), P(fx - .3 + i * .15, fz + .16, 2.18), 'column') for i in range(5)]
    [b((.10, .14, 2.25), P(fx + a, fz - .82, 1.2), 'column', .01) for a in (-.34, .34)]; [b((.05, .12, 2.0), P(fx + a, fz - .92, 1.3), 'steel') for a in (-.24, .24)]; [b((.86, .08, .10), P(fx, fz - .96, z), 'column') for z in (.28, .72)]; [b((.13, 1.15, .045), P(fx + a, fz - 1.55, .20), 'steel') for a in (-.25, .25)]; [S.append(disc(rr, .2, P(fx + a - .1, fz + c, rr), XP, 'tyre', .03, 20)) for a in (-.43, .43) for c, rr in ((-.55, .27), (.75, .23))]; [S.append(disc(rr * .5, .215, P(fx + a - .107, fz + c, rr), XP, 'rim', .01, 12)) for a in (-.43, .43) for c, rr in ((-.55, .27), (.75, .23))]
    b((1.0, 1.1, .12), P(fx, fz - 1.75, .30), 'bassx'); b((.84, .9, .62), P(fx, fz - 1.75, .68), 'box', .01); b((.85, .1, .006), P(fx, fz - 1.75, .995), 'box2'); S.append(tube([P(fx - .05, fz - .15, .9), P(fx, fz - .3, 1.2)], .02, 'shoe', 6, smooth=1)); S.append(ring(.13, .155, .02, P(fx, fz - .3, 1.2), 'shoe', .004, 18, (30, 0, 0)))
    # The office: a glazed corner with desks and two screens still on.
    for x0, z0, x1, z1 in ((.05, 4.1, 5.9, 4.1), (5.9, 4.1, 5.9, .05)):
        n = 4 if z0 == z1 else 3
        for i in range(n + 1): t = i / n; b((.09, .09, 2.7), P(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 1.4), 'bassz')
        L = math.hypot(x1 - x0, z1 - z0); cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        for y, h in ((.12, .10), (1.05, .06), (2.72, .10)): b((L if z0 == z1 else .10, .10 if z0 == z1 else L, h), P(cx, cz, y), 'bassx')
        b((L if z0 == z1 else .04, .04 if z0 == z1 else L, .86), P(cx, cz, .6), 'card')
    for x, z in ((1.7, 1.6), (4.1, 1.6)): b((1.6, .75, .05), P(x, z, .76), 'bassx', .01); [b((.05, .7, .7), P(x + a, z, .40), 'column') for a in (-.72, .72)]; b((.62, .04, .38), P(x, z - .18, 1.14), 'column', .01); b((.06, .06, .2), P(x, z - .18, .88), 'column'); b((.44, .44, .08), P(x, z + .75, .52), 'binblue', .03); b((.42, .06, .44), P(x, z + .97, .80), 'binblue', .03); S.append(cyl(.03, .4, P(x, z + .75, .1), 'chrome', 0, 8)); S.append(cyl(.24, .03, P(x, z + .75, .08), 'column', .01, 5)); b((.24, .3, .02), P(x + .5, z + .05, .80), 'plateW')
    b((2.2, .05, 1.1), P(2.9, .12, 1.75), 'plateW', .01); b((.5, 1.4, 1.5), P(.4, 2.9, .82), 'oldgrey', .02); [b((.02, 1.3, .02), P(.66, 2.9, .5 + i * .36), 'joint') for i in range(4)]
    # A one tonne crane on its own beams, over the racks.
    for z in (.42, 4.55): b((15.2, .22, .07), P(8.2, z, 5.02), 'brassy', .01); b((15.2, .22, .07), P(8.2, z, 4.66), 'brassy', .01); b((15.2, .05, .32), P(8.2, z, 4.84), 'brassy'); [b((.30, .34, .10), P(x, z + (-.18 if z < 1 else .2), 4.60), 'column', .01) for x in (8.0, 15.4, 1.2)]
    for x in (6.55, 7.15): b((.07, 4.4, .36), P(x, 2.48, 5.26), 'forklift', .01)
    [b((1.0, .22, .16), P(6.85, z, 5.14), 'column', .02) for z in (.42, 4.55)]; b((.75, .46, .36), P(6.85, 3.2, 5.0), 'forklift', .04, seg=2); S.append(disc(.13, .5, P(6.6, 3.2, 4.82), XP, 'column', .01, 16)); [rod(P(6.85 + a, 3.2, 4.75), P(6.85 + a, 3.2, 3.35), .012, 'chrome', 5) for a in (-.05, .05)]; b((.15, .10, .22), P(6.85, 3.2, 3.26), 'forklift', .02); S.append(tube([P(6.85, 3.2, 3.16), P(6.93, 3.2, 3.05), P(6.86, 3.2, 2.95), P(6.77, 3.2, 3.02)], .024, 'chrome', 8, smooth=3))
    # Bins, drums, a pallet of bar by the dock wall.
    [S.append(lathe([(0, 0), (.28, 0), (.285, .28), (.30, .29), (.285, .30), (.285, .58), (.30, .59), (.285, .6), (.28, .86), (.25, .86), (.25, .84), (0, .84)], P(x, z, .06), m, 20)) for x, z, m in ((.75, 13.2, 'oldblue'), (1.4, 13.35, 'oldblue'), (.95, 13.95, 'binred'))]
    b((1.2, 1.0, .13), P(18.0, 1.1, .13), 'bassx'); [rod(P(17.45, .75 + i * .11, .25 + (i % 2) * .10), P(18.6, .75 + i * .11, .25 + (i % 2) * .10), .05, 'steel', 8) for i in range(7)]
    done('their_fit')

def thin():
    """Roof trusses of basswood with brass plates and pins, pipes, lamps. Too fine to bake."""
    zt, zb = 6.05, 5.22
    for x in (0.02, 8, 16, 24):
        L = 13.2 if x else 4.3; [b((.055, L, .12), P(x + s * .075, L / 2, z), 'bassz') for s in (-1, 1) for z in (zt, zb)]; n = 10 if x else 3; d = L / n
        for i in range(n):
            a, c, e = i * d, (i + .5) * d, (i + 1) * d; bar(P(x, a + .06, zb), P(x, c, zt), .07, 'bassz'); bar(P(x, c, zt), P(x, e - .06, zb), .07, 'bassz')
            for z, y in ((c, zt), (e if i < n - 1 else e - .2, zb)): b((.215, .34, .22), P(x, z, y), 'brassy', .006); [S.append(cyl(.018, .235, P(x - .1175, z + p, y + q), 'chrome', 0, 6, XP)) for p, q in ((-.11, .05), (.11, .05), (0, -.05))]
        b((.24, .05, .95), P(x, L + .02, 5.63), 'cut') if x else None
    for z in (.7, 2.9, 5.1, 7.3, 9.5, 11.7): b((16.4, .07, .15), P(8.2, z, 6.20), 'bassx'); b((.03, .09, .17), P(16.42, z, 6.20), 'cut')
    # Water for a fire, along the building with a head every two metres.
    for z in (3.6, 10.2): rod(P(.3, z, 5.06), P(W - .4, z, 5.06), .055, 'sprinkler', 8); [(rod(P(x, z, 5.06), P(x, z, 4.86), .022, 'sprinkler', 6), S.append(cyl(.05, .015, P(x, z, 4.84), 'brassy', 0, 8))) for x in np.arange(1.5, W, 2.6)]
    rod(P(W - .35, 3.6, 5.06), P(W - .35, 10.2, 5.06), .055, 'sprinkler', 8)
    for x in LAMPS_X:
        for z in LAMPS_Z: rod(P(x, z, 4.42), P(x, z, 6.0), .012, 'joint', 5); S.append(lathe([(.03, .30), (.06, .28), (.10, .16), (.30, .02), (.31, 0), (.29, 0), (.09, .13), (.03, .15)], P(x, z, 4.16), 'column', 20, close=True))
    # Street lamps, gutters, two bollards by the dock.
    for x in STREET: S.append(lathe([(0, 0), (.14, 0), (.14, .06), (.07, .5), (.05, 4.6), (0, 4.6)], P(x, 23.72, -.04), 'column', 10)); S.append(tube([P(x, 23.72, 4.4), P(x, 23.72, 4.85), P(x, 23.45, 5.0), P(x, 22.9, 5.0)], .038, 'column', 8, smooth=3)); b((.20, .62, .09), P(x, 22.72, 5.0), 'column', .03)
    rod(P(-.1, -.48, 6.0), P(W + .1, -.48, 6.0), .09, 'steel', 8); [rod(P(x, -.48, 0), P(x, -.48, 6), .05, 'steel', 8) for x in (.3, 16, W - .3)]; [S.append(cyl(.09, 1.0, P(33.1, z, -.03), 'yellowline', .02, 12)) for z in (14.2, 18.1)]
    # A bench to sit on and a bicycle stand by the door, for anyone who looks.
    b((1.6, .4, .05), P(17.2, 18.35, .42), 'bassx', .01); [b((.06, .36, .4), P(17.2 + a, 18.35, .22), 'column') for a in (-.65, .65)]; [S.append(tube([P(26.2 + i * .5, 18.2, .05), P(26.2 + i * .5, 18.2, .75), P(26.2 + i * .5, 18.6, .75), P(26.2 + i * .5, 18.6, .05)], .025, 'chrome', 6, smooth=3)) for i in range(4)]
    done('their_thin')
LAMPS_X, LAMPS_Z, STREET = (4, 12, 20, 28), (3.4, 9, 14.6), (5.0, 17.3, 29.6)

def town():
    """The house of whoever is on call, a lorry at the dock, the garden."""
    x, z = -4.75, 7.6; w, d, e, r = 3.7, 4.8, 2.75, 4.75
    S.append(prism([(-w / 2, 0), (w / 2, 0), (w / 2, e), (0, r), (-w / 2, e)], d, P(x, z + d / 2), 'card', 0, 1, (90, 0, 0)))
    for s in (-1, 1): q = b((math.hypot(w / 2 + .25, r - e) + .12, d + .5, .13), P(x + s * (w / 4 + .06), z, (e + r) / 2 + .10), 'roof', .01); q.rotation_euler = (0, s * math.atan2(r - e, w / 2 + .08), 0)
    b((.6, .55, 1.5), P(x + .75, z - 1.0, 4.5), 'binred', .01); b((.66, .6, .10), P(x + .75, z - 1.0, 5.25), 'joint'); [S.append(cyl(.10, .3, P(x + .62 + i * .26, z - 1.0, 5.28), 'binred', .01, 10)) for i in range(2)]
    f = z + d / 2; b((.86, .08, 1.9), P(x + .9, f + .02, .98), 'door', .01); b((1.0, .06, 2.04), P(x + .9, f, 1.03), 'plateW'); b((1.3, .8, .08), P(x + .9, f + .4, 2.18), 'bassx', .01); b((1.3, .7, .12), P(x + .9, f + .38, .03), 'kerb', .01)
    for a, y in ((-.75, 1.25), (0, 3.15)): [b((.07, .09, 1.05), P(x + a + s * .52, f + .03, y), 'plateW') for s in (-1, 1)]; [b((1.12, .09, .07), P(x + a, f + .03, y + s * .52), 'plateW') for s in (-1, 1)]; b((.05, .07, 1.0), P(x + a, f + .03, y), 'plateW'); b((1.26, .18, .06), P(x + a, f + .06, y - .58), 'kerb')
    for k in (-1.2, .9): b((.07, 1.0, 1.0), P(x + w / 2 + .01, z + k, 1.4), 'plateW'); b((.08, .84, .84), P(x + w / 2 + .012, z + k, 1.4), 'glassy')
    b((5.2, 8.6, .07), P(-5.2, 7.6, -.055), 'flock'); b((1.0, 3.4, .05), P(x + .9, 11.7, -.03), 'kerb')
    for i in range(12): b((.05, .06, .8), P(-7.75, 3.5 + i * .74, .36), 'bassy')
    [b((.04, 8.5, .08), P(-7.75, 7.6, y), 'bassz') for y in (.3, .6)]
    # The lorry backs up to the door.
    lx = 36.0; b((5.1, 2.35, 2.45), P(lx - .5, 16.1, 2.02), 'truck', .04, seg=2); [b((.05, 2.38, 2.4), P(lx - 2.6 + i * .7, 16.1, 2.02), 'plateW', .01) for i in range(7)]; b((6.1, .9, .18), P(lx + .3, 16.1, .72), 'joint')
    b((1.45, 2.2, 1.05), P(lx + 2.35, 16.1, 1.1), 'truck', .10, seg=3); b((1.15, 2.1, .95), P(lx + 2.18, 16.1, 1.95), 'truck', .14, seg=3); b((.04, 1.8, .7), P(lx + 2.80, 16.1, 1.98), 'glassy', .01, (0, -10, 0)); [b((.62, .03, .55), P(lx + 2.32, 16.1 + s * 1.055, 1.95), 'glassy', .01) for s in (-1, 1)]
    for a in (-1.7, 2.3): [S.append(disc(.42, .3, P(lx + a, 16.1 + s * 1.12, .42), YN if s > 0 else YP, 'tyre', .04, 24)) for s in (-1, 1)]; [S.append(disc(.2, .32, P(lx + a, 16.1 + s * 1.12, .42), YN if s > 0 else YP, 'rim', .02, 14)) for s in (-1, 1)]
    done('their_town'); node('house_window', [box((.98, .02, .98), P(x, f + .03, 3.15), 'lampLow', 0)]); node('house_window2', [box((.98, .02, .98), P(x - .75, f + .03, 1.25), 'lampLow', 0)])

def foam(at, r, seed, squash=.8, n=2):
    """A clump of model maker's sponge."""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1); g = np.random.default_rng(seed); k = g.normal(0, 1, (9, 3)) * 3.2; ph = g.uniform(0, 6.28, 9)
    for v in bm.verts: c = v.co.copy(); h = 1 + .10 * sum(math.sin(Vector(k[i]).dot(c) + ph[i]) for i in range(5)) / 2 + g.uniform(-.13, .13); v.co = Vector((c.x * h * r, c.y * h * r, c.z * h * r * squash)) + Vector(at)
    o = solid(bm, 'foam', 'foam')
    for p in o.data.polygons: p.use_smooth = False
    return o
def trees():
    for k, (h, clumps) in enumerate(((5.4, 11), (7.4, 15))):
        g = np.random.default_rng(40 + k); T = []; top = []
        for i in range(5):   # five wires, twisted together, then let go
            a = i * 1.257 + k; pts = [(.07 * math.cos(a + q * 5), .07 * math.sin(a + q * 5), q * h * .40) for q in np.linspace(0, 1, 6)]; out = Vector((math.cos(a) * h * .20, math.sin(a) * h * .20, h * (.58 + .12 * (i % 3)))); pts += [((pts[-1][0] + out.x) / 2.4, (pts[-1][1] + out.y) / 2.4, h * .52), tuple(out)]; T.append(tube(pts, .045, 'wire', 5, smooth=2)); top.append(out)
            for j in range(2): e = out + Vector((g.normal(0, .5), g.normal(0, .5), g.uniform(.3, .9))); T.append(tube([tuple(out * .8 + Vector((0, 0, h * .1))), tuple(out), tuple(e)], .022, 'wire', 4, smooth=2)); top.append(e)
        for i in range(clumps): t = top[i % len(top)]; T.append(foam((t.x * 1.05 + g.normal(0, .16), t.y * 1.05 + g.normal(0, .16), t.z + g.uniform(-.15, .35)), g.uniform(.52, .92) * h / 6.5, 60 + i + k * 50))
        node('their_tree%d' % k, T)
    node('their_hedge', [foam((i * .52, rnd.normal(0, .05), .42), rnd.uniform(.44, .54), 200 + i, .9) for i in range(10)])

def person(step=0, bag=None, phone=False, cap=False, z=0):
    """Cast in white metal, then painted: legs, a coat, a head with hair."""
    T = []; hip = .86; st = .26 * step
    for s in (-1, 1): foot = Vector((s * .09, -st * s, .05)); knee = Vector((s * .095, -st * s * .35 - (.05 if step else 0), .46)); T.append(tube([(s * .085, 0, hip), tuple(knee), tuple(foot)], .062, 'legs', 8, smooth=3)); T.append(box((.09, .24, .07), foot + Vector((0, -.05, -.015)), 'shoe', .02, 1))
    q = lathe([(0, .80), (.155, .80), (.165, .95), (.150, 1.10), (.185, 1.34), (.165, 1.45), (.07, 1.50), (.055, 1.56), (0, 1.56)], (0, 0, 0), 'coat', 12); q.scale = (1.12, .78, 1); T.append(q)
    for s in (-1, 1):
        up = phone and s > 0; elbow = (s * .27, (.06 if not up else -.10) + st * s * .4, 1.12); hand = (s * .27, st * s * .9 - .05, .84) if not up else (.13, -.17, 1.52); T.append(tube([(s * .175, 0, 1.41), elbow, hand], .050, 'coat', 7, smooth=3)); T.append(box((.06, .07, .09), hand, 'face', .02, 1))
    head = lathe([(.105 * math.cos(a), .125 * math.sin(a)) for a in np.linspace(-1.57, 1.57, 8)], (0, -.01, 1.665), 'face', 12); T.append(head); T.append(lathe([(.114 * math.cos(a), .130 * math.sin(a)) for a in np.linspace(.12, 1.57, 5)], (0, .012, 1.672), 'binblue' if cap else 'hair', 12))
    if cap: T.append(box((.15, .12, .02), (0, -.13, 1.70), 'binblue', .005, 1))
    if bag: T.append(box((.10, .36, .27), (-.31, .02, .66), bag, .03, 1)); T.append(tube([(-.31, -.08, .78), (-.30, .02, .86), (-.31, .10, .78)], .014, 'shoe', 5, smooth=2))
    return T
def folk():
    node('folk0', person(1, 'box')); node('folk1', person(-1, None, cap=True)); node('folk2', person(0, 'binred')); node('folk3', person(0, None, True)); node('folk_phone', [box((.07, .012, .13), (.155, -.225, 1.56), 'lampLow', 0)])

def car():
    """A small family car: thirteen ribs, skinned, with glass where glass goes. It faces -y."""
    R = [(-2.07, .60, .34, .58, .66, .56), (-2.01, .75, .25, .62, .75, .68), (-1.82, .82, .20, .68, .84, .75), (-1.35, .85, .19, .75, .93, .79), (-.86, .855, .19, .81, 1.00, .80), (-.24, .855, .19, .86, 1.41, .63), (.02, .855, .19, .87, 1.46, .62), (.46, .855, .19, .88, 1.475, .615), (.55, .855, .19, .88, 1.475, .615), (1.18, .85, .19, .90, 1.42, .605), (1.40, .845, .19, .90, 1.37, .60), (1.92, .81, .22, .88, 1.02, .67), (2.04, .75, .27, .82, .92, .66), (2.08, .62, .36, .72, .82, .56)]
    def rib(q): y, w, z0, zb, zr, wr = q; return [(0, z0), (w * .90, z0), (w, z0 + .10), (w * 1.005, .50), (w * .99, zb - .03), (w * .965, zb), (wr + (w * .965 - wr) * .10, zr - .09), (wr * .97, zr - .03), (wr * .80, zr), (0, zr + .022)]
    bm = bmesh.new(); G = [[[bm.verts.new((s * x, q[0], z)) for x, z in rib(q)] for s in (1, -1)] for q in R]; face_kind = []
    for i in range(len(R) - 1):
        for k, s in enumerate((1, -1)):
            for j in range(9):
                a = [G[i][k][j], G[i + 1][k][j], G[i + 1][k][j + 1], G[i][k][j + 1]]; f = bm.faces.new(a if s > 0 else a[::-1]); y = (R[i][0] + R[i + 1][0]) / 2
                glass = j == 5 and (-.3 < y < .4 or .56 < y < 1.2) or j in (7, 8) and (-.86 < y < -.24 or 1.4 < y < 1.9); f.material_index = 1 if glass else 0
    for i in (0, -1):
        for k in (0, 1): vs = G[i][k]; bm.faces.new(vs if (i == 0) == (k == 0) else vs[::-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, 'body', 'body'); o.data.materials.append(mat('glassy'))
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(40)); C = [o]; q = lambda s, a, m, r=.01, rot=(0, 0, 0): C.append(box(s, a, m, r, 1, rot))
    for s in (-1, 1):
        for y in (-1.32, 1.34):
            C += [cyl(.375, .02, (s * .853 - .01, y, .34), 'tyre', 0, 24, XP), cyl(.31, .19, (s * .78 - .095, y, .31), 'tyre', .04, 24, XP), cyl(.205, .20, (s * .785 - .10, y, .31), 'rim', .02, 18, XP), cyl(.05, .215, (s * .79 - .1075, y, .31), 'joint', 0, 8, XP)]
            C += [box((.02, .045, .15), (s * .888, y + .115 * math.sin(a), .31 + .115 * math.cos(a)), 'joint', 0, 1, (math.degrees(-a), 0, 0)) for a in np.arange(0, 6.28, math.tau / 5)]
        q((.10, .16, .11), (s * .93, -.62, .98), 'body', .03); q((.012, .012, .62), (s * .861, -.72, .55), 'joint', 0); q((.012, .012, .62), (s * .861, .50, .55), 'joint', 0); q((.012, .012, .58), (s * .855, 1.24, .58), 'joint', 0); [q((.02, .15, .03), (s * .858, y, .80), 'chrome') for y in (.28, 1.02)]; q((.02, 1.9, .07), (s * .862, 0, .27), 'joint'); q((.24, .10, .13), (s * .58, -1.985, .70), 'chrome', .03); q((.05, .12, .22), (s * .74, 1.99, .76), 'binred', .02)
    q((.96, .05, .10), (0, -2.045, .60), 'joint'); q((1.10, .05, .13), (0, -2.035, .38), 'joint', .02); q((.46, .02, .10), (0, -2.075, .47), 'plateW'); q((.46, .02, .10), (0, 2.083, .56), 'yellowline'); q((1.2, .05, .10), (0, 2.05, .34), 'joint', .02)
    node('their_car', C); node('their_beams', [box((.20, .05, .10), (s * .58, -2.02, .70), 'lampLow', .02, 1) for s in (-1, 1)]); node('their_tails', [box((.05, .05, .20), (s * .74, 2.035, .76), 'lampLow', .01, 1) for s in (-1, 1)]); node('their_shade', [box((1.62, 3.9, .005), (0, 0, .0), 'joint', 0)])

# Our cell, small. The same script that builds the real one, told to leave out the screws.
def mini():
    import kit
    keep = {n: getattr(cell, n) for n in ('box', 'lathe', 'cyl', 'ring', 'tube', 'prism', 'screw', 'bolt', 'chip', 'disc')}; none = lambda *a, **k: solid(bmesh.new(), 'none', 'steel')
    cell.box = lambda s, at=(0, 0, 0), m='paint', r=.002, seg=2, rot=(0, 0, 0), **k: kit.box(s, at, m, max(r, .008) if max(s) > .45 and min(s) > .03 else 0, 1, rot) if max(s) > .035 else none()
    cell.lathe = lambda p, at=(0, 0, 0), m='steel', n=64, rot=(0, 0, 0), name='lathe', **k: kit.lathe(p, at, m, 16 if max(q[0] for q in p) > .06 else 8, rot, name, **k) if max(q[0] for q in p) > .012 else none()
    cell.cyl = lambda r, h, at=(0, 0, 0), m='steel', c=.0008, n=48, rot=(0, 0, 0), **k: kit.cyl(r, h, at, m, c if r > .06 else 0, 16 if r > .05 else 7, rot) if max(r, h) > .03 else none()
    cell.disc = lambda r, h, at, rot, m, c=.002, n=48: cell.cyl(r, h, at, m, c, n, rot); cell.ring = lambda r0, r1, h, at=(0, 0, 0), m='steel', c=.0006, n=64, rot=(0, 0, 0), **k: kit.ring(r0, r1, h, at, m, c, 14, rot) if r1 > .03 else none()
    cell.tube = lambda p, r, m='rubber', n=12, name='tube', smooth=8, **k: kit.tube(p, r, m, 4 if r < .03 else 8, name, min(smooth, 3)) if r > .004 else none(); cell.prism = lambda p, h, at=(0, 0, 0), m='paint', r=.002, seg=2, rot=(0, 0, 0), name='prism', holes=(), **k: kit.prism(p, h, at, m, r if r > .004 and not holes else 0, 1, rot, name, holes)
    cell.screw = cell.bolt = none; cell.chip = lambda *a, **k: None
    old = dict(nodes); nodes.clear(); cell.world.clear(); cell.mill(); cell.robot(); cell.rail(); cell.station(); cell.air(); cell.fence()
    for n, f in keep.items(): setattr(cell, n, f)
    made = dict(nodes); nodes.clear()
    for n, o in made.items(): o.name = 'm_' + n; nodes['m_' + n] = o
    nodes.update(old); print({n: tris([o]) for n, o in made.items() if o.type == 'MESH'})

# The eight things, life size -------------------------------------------------------
MM = .001
def helix_chip(R0, R1, pitch, turns, w, t, n=150, seed=1, m='curlskin'):
    """An aluminium chip as a lathe or a mill really throws it: shiny and smooth outside
    where it slid over the tool, crumpled like a pleated skirt inside, with a torn edge."""
    g = np.random.default_rng(seed); bm = bmesh.new(); rows = []; ph = g.uniform(0, 6, 4)
    for i in range(n + 1):
        u = i / n; a = u * turns * math.tau; r = R0 + (R1 - R0) * u; c, s = math.cos(a), math.sin(a); z = pitch * turns * u; ww = w * (.35 + .65 * min(1, u * 9, (1 - u) * 6)); pleat = t * (.55 if i % 2 else 0); tear = [w * .05 * math.sin(i * 1.9 + p) + g.uniform(-.03, .03) * w for p in ph[:2]]
        # five points round the ribbon: flat outer face, pleated inner face, knife edges
        rows.append([bm.verts.new((rr * c, rr * s, z + zz)) for rr, zz in ((r, -ww / 2 - tear[0]), (r + t * .25, 0), (r, ww / 2 + tear[1]), (r - t - pleat, ww * .32), (r - t - pleat * 1.3, -ww * .32))])
    for A, B in zip(rows, rows[1:]):
        for k in range(5): f = bm.faces.new((A[k], B[k], B[(k + 1) % 5], A[(k + 1) % 5])); f.smooth = k < 2; f.material_index = 0 if k < 2 else 1
    bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, 'chip', m); o.data.materials.append(mat('curlin')); o.data.set_sharp_from_angle(angle=math.radians(50)); return o
def ribbon(path, w, m='curlskin'):
    """A long thin chip that never broke: a strip that twists about the line it follows."""
    bm = bmesh.new(); rows = []; up = Vector((0, 0, 1)); P0 = [Vector(p) for p in path]
    for i, p in enumerate(P0):
        d = (P0[min(i + 1, len(P0) - 1)] - P0[max(0, i - 1)]).normalized(); s = d.cross(up); s = s.normalized() if s.length > .01 else Vector((1, 0, 0)); q = (s * math.cos(i * .21) + d.cross(s) * math.sin(i * .21)) * w / 2; rows.append((bm.verts.new(p - q), bm.verts.new(p + q)))
    for a, b in zip(rows, rows[1:]): bm.faces.new((a[0], a[1], b[1], b[0])).smooth = True
    return solid(bm, 'ribbon', m)
def endmill(r, z0, z1, flutes=3, twist=5.2, m='carbide', cap='fracture', ragged=0, n=44):
    """A cutter with real flutes, from z0 up to z1."""
    prof = []
    for f in range(flutes):
        for q in range(12): a = (f + q / 12) * math.tau / flutes; k = q / 12; rr = r if k < .10 else r * .93 if k < .40 else r * (.93 - .42 * math.sin((k - .40) / .60 * math.pi) ** .8); prof.append((a, rr))
    g = np.random.default_rng(3); bm = bmesh.new(); rows = []; N = len(prof)
    for i in range(n + 1): u = i / n; z = z0 + (z1 - z0) * u; tw = (z - z0) / r / twist * math.tau / 1.6; rows.append([bm.verts.new((rr * math.cos(a + tw), rr * math.sin(a + tw), z + (ragged * (.6 * math.cos(a - .6) + g.uniform(-.25, .25)) if i == n else 0))) for a, rr in prof])
    for A, B in zip(rows, rows[1:]):
        for k in range(N): bm.faces.new((A[k], A[(k + 1) % N], B[(k + 1) % N], B[k])).smooth = True
    bm.faces.new(rows[0][::-1])
    if ragged:   # A broken face is bright and grainy, and it is never flat.
        rings = [rows[-1]]
        for f in (.72, .42, .16): rings.append([bm.verts.new((v.co.x * f, v.co.y * f, z1 + (v.co.z - z1) * f + g.uniform(-1, 1) * ragged * .30)) for v in rows[-1]])
        c = bm.verts.new((0, 0, z1 + ragged * .2)); fs = [bm.faces.new((A[k], A[(k + 1) % N], B[(k + 1) % N], B[k])) for A, B in zip(rings, rings[1:]) for k in range(N)] + [bm.faces.new((rings[-1][k], rings[-1][(k + 1) % N], c)) for k in range(N)]
        for f in fs: f.material_index = 1
    else: bm.faces.new(rows[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, 'mill', m); o.data.materials.append(mat(cap)); o.data.set_sharp_from_angle(angle=math.radians(34)); return o
def holder(top=.046):
    """Tool holder standing on its flange: taper down, collet nut up."""
    H = [lathe([(0, 0), (.0135, 0), (.0145, .001), (.0185, .0135), (.0225, .0140), (.0235, .0150), (.0235, .0195), (.0205, .0205), (.0205, .0245), (.0235, .0255), (.0235, .0300), (.0225, .0310), (.0165, .0320), (.0155, .0335), (.0155, .0385), (.0165, .0392), (.0165, .0490), (.0150, .0508), (.0085, .0512), (.0085, .0500), (0, .0500)], (0, 0, 0), 'ground', 56, smooth=24)]
    H += [box((.0045, .0075, .017), (.0215 * math.cos(a), .0215 * math.sin(a), .0225), 'dark', .0004, 1, (0, 0, math.degrees(a))) for a in (0, math.pi)] + [box((.0022, .0040, .0068), (.0162 * math.cos(a), .0162 * math.sin(a), .0442), 'dark', .0003, 1, (0, 0, math.degrees(a))) for a in np.arange(0, 6.2, math.tau / 6)]
    return H
def lying(objs, at, z=0., r=0.):
    """Lay a standing thing on its side, pointing along the angle z."""
    e = Matrix.Translation(at) @ Euler((0, math.radians(90), math.radians(z))).to_matrix().to_4x4() @ Matrix.Rotation(math.radians(r), 4, 'Z')
    for o in objs: o.matrix_world = e @ o.matrix_basis
    bpy.context.view_layer.update(); return objs
def things():
    # 1. A chip. Three of them; the big one shows its edge.
    c1 = helix_chip(.0135, .0185, .0150, 2.35, .0125, .0007, 230, 1); c1.matrix_basis = Matrix.Translation((-.020, .004, .0185)) @ Euler((0, math.radians(82), math.radians(16))).to_matrix().to_4x4()
    c2 = helix_chip(.0060, .0095, .0068, 1.6, .0062, .0005, 90, 2); c2.matrix_basis = Matrix.Translation((.025, -.022, .0098)) @ Euler((0, math.radians(94), math.radians(-38))).to_matrix().to_4x4()
    c3 = helix_chip(.0042, .0060, .004, .85, .0042, .0004, 40, 4); c3.matrix_basis = Matrix.Translation((-.034, -.026, .0042)) @ Euler((math.radians(80), 0, math.radians(40))).to_matrix().to_4x4()
    node('thing_chip', [c1, c2, c3])
    # Its cure: a pad with a jet in it and the nozzle that feeds it.
    node('fix_chip', [cyl(.0135, .010, (0, 0, 0), 'ground', .0010, 40), ring(.0052, .0080, .0012, (0, 0, .0098), 'dark', .0002, 28), tube([(.0135, 0, .004), (.022, 0, .004), (.030, .006, .010), (.032, .010, .026), (.024, .010, .040), (.013, .006, .0415)], .0032, 'blue', 10), lathe([(0, 0), (.0042, 0), (.0042, .007), (.0052, .0075), (.0052, .0125), (.0030, .014), (.0014, .0215), (.0008, .0215), (.0008, .015), (0, .015)], (.0135, .0062, .0415), 'brass', 24, (0, -128, -8))])
    # 2. A tangle: ribbons wound round a tool that is still good.
    N = holder() + [endmill(.0052, .050, .094, cap='carbide')]; g = np.random.default_rng(8)
    for i in range(30):
        a0, z, r = g.uniform(0, 6.28), .062 + abs(g.normal(0, .010)), .0085 + abs(g.normal(0, .0050)); L = int(g.integers(70, 150)); cr = g.uniform(.0014, .0034); tilt = g.normal(0, .34, 2); pts = []
        for k in range(L): a = a0 + k * .052 * (1 if i % 2 else -1); c = k * .56; rr = r + .0045 * math.sin(k * .031 + i) + cr * math.cos(c); q = Vector((rr * math.cos(a), rr * math.sin(a), z + .004 * math.sin(k * .043 + i * 2) + cr * math.sin(c))); pts.append(q + Vector((0, 0, (q.x * tilt[0] + q.y * tilt[1]))))
        N.append(ribbon(pts, g.uniform(.0011, .0021)))
    for i in range(7):   # Ends that hang loose.
        a = g.uniform(0, 6.28); pts = []
        for k in range(80): u = k / 80; rr = .012 + .021 * u; pts.append(((rr * math.cos(a + u * 1.4) + .0030 * math.cos(k * .5)), (rr * math.sin(a + u * 1.4) + .0030 * math.sin(k * .5)), .066 - .044 * u * u + .010 * math.sin(u * 3)))
        N.append(ribbon(pts, .0016))
    node('thing_nest', N)
    cam = [box((.030, .026, .026), (0, 0, .046), 'charcoal', .0028, 3), lathe([(0, 0), (.0110, 0), (.0110, .012), (.0125, .013), (.0125, .022), (.0112, .023), (.0095, .0215), (.0088, .015), (0, .015)], (0, -.012, .046), 'dark', 36, (90, 0, 0)), cyl(.0086, .0010, (0, -.0278, .046), 'glassy', .0002, 32, (90, 0, 0)), box((.006, .010, .034), (0, .006, .018), 'steel', .001, 1), cyl(.0135, .0045, (0, .006, 0), 'ground', .0008, 32), tube([(0, .013, .046), (0, .022, .046), (.006, .028, .034), (.010, .030, .010), (.022, .032, .004)], .0024, 'rubber', 8), ring(.0128, .0152, .0040, (0, -.0290, .046), 'ceramic', .0005, 36, (90, 0, 0))]
    node('fix_nest', cam)
    # 3. A cutter that snapped, and the end it lost.
    node('thing_cutter', holder() + [endmill(.0060, .050, .068, ragged=.0036)] + lying([endmill(.0060, 0, .026, ragged=.0034, n=30)], (-.0165, -.034, .0060), 24, 40) + [box((.0032, .0024, .0016), (.022, -.034, .0008), 'fracture', 0, 1, (10, 4, 30)), box((.0018, .0022, .0012), (.014, -.041, .0006), 'fracture', 0, 1, (0, 9, 70))])
    node('fix_cutter', holder() + [endmill(.0060, .050, .096, cap='carbide', n=60)])
    # 4. A block that was dropped: one corner crushed, a long scratch.
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(.064, .046, .040), verts=bm.verts); bmesh.ops.bevel(bm, geom=list(bm.edges), offset=.0012, segments=2, affect='EDGES', profile=.5); bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=9, use_grid_fill=True); c = Vector((.032, -.023, .020)); g = np.random.default_rng(6)
    for v in bm.verts:
        d = (v.co - c).length
        if d < .0165: k = (1 - d / .0165); v.co += Vector((-1, .8, -.75)) * (.0052 * k ** 1.3) + Vector(g.normal(0, 1, 3)) * .00050 * k
    blk = solid(bm, 'blk', 'alublock'); [setattr(p, 'use_smooth', True) for p in blk.data.polygons]; blk.data.set_sharp_from_angle(angle=math.radians(24)); T = [blk]
    for x in (-.018, .010): T += [cyl(.0058, .0008, (x, .004, .0196), 'dark', 0, 24), ring(.0055, .0075, .0007, (x, .004, .0198), 'bright', .0002, 28)]
    T += [box((.0005, .030, .0003), (.018, -.004, .0201), 'fracture', 0, 1, (0, 0, 24)), box((.0005, .018, .0003), (.0215, -.006, .0201), 'fracture', 0, 1, (0, 0, 21))]
    e = Matrix.Translation((0, 0, .0315)) @ Euler((math.radians(24), math.radians(27), math.radians(-24))).to_matrix().to_4x4()
    bpy.context.view_layer.update()
    for o in T: o.matrix_world = e @ o.matrix_world
    bpy.context.view_layer.update(); low = min((o.matrix_world @ v.co).z for o in T for v in o.data.vertices)
    for o in T: o.location.z -= low
    node('thing_drop', T + [box((.0030, .0022, .0010), (.034, -.030, .0005), 'fracture', 0, 1, (0, 0, 20)), box((.0016, .0020, .0008), (.028, -.036, .0004), 'fracture', 0, 1, (0, 0, 70))])
    fing = []
    for s in (-1, 1): fing += [box((.0085, .016, .044), (s * .0115, 0, .034), 'alu', .0010, 2), box((.0035, .016, .012), (s * .0060, 0, .0175), 'rubber', .0006, 1), box((.0008, .009, .013), (s * .0160, 0, .036), 'goldfoil', .0001, 1), box((.0010, .0055, .0085), (s * .0163, 0, .036), 'carbide', 0), tube([(s * .0162, .003, .042), (s * .018, .004, .052), (s * .010, .006, .060), (0, .008, .064)], .0008, 'red', 6)]
    node('fix_drop', fing + [box((.042, .024, .012), (0, 0, .060), 'charcoal', .0020, 2), cyl(.0125, .010, (0, 0, .066), 'ground', .001, 36)])
    # 5. The switch on the gate, with its key half out.
    def switch(): return [box((.034, .034, .054), (0, 0, .027), 'yellow', .0035, 3), box((.034, .034, .019), (0, 0, .064), 'charcoal', .0035, 3), box((.0345, .0345, .0012), (0, 0, .0542), 'dark', 0), box((.013, .0030, .0045), (-.004, -.0168, .064), 'dark', .0004, 1), box((.024, .0012, .013), (0, -.0172, .030), 'plateW', .0004, 1), cyl(.0030, .0014, (.010, -.0165, .046), 'emerald', .0003, 16, YN), box((.024, .0010, .0036), (0, -.0174, .0205), 'red', .0002, 1), lathe([(0, 0), (.0085, 0), (.0085, .006), (.0072, .007), (.0072, .013), (.0050, .015), (0, .015)], (0, .017, .012), 'dark', 6, (-90, 0, 0)), tube([(0, .030, .012), (0, .040, .012), (-.008, .047, .006), (-.030, .046, .0042), (-.044, .040, .0042)], .0042, 'rubber', 12)] + [lathe([(0, .0008), (.0010, .0008), (.0012, .0018), (.0026, .0018), (.0030, .0010), (.0030, 0)], (x, -.0170, z), 'steel', 14, YN) for x in (-.0125, .0125) for z in (.007, .0725)]
    node('thing_gate', switch() + [box((.0035, .030, .026), (.044, 0, .064), 'steel', .0010, 2), box((.026, .0125, .0032), (.030, 0, .064), 'steel', .0008, 2), box((.004, .0075, .0036), (.021, 0, .064), 'dark', 0)] + [cyl(.0028, .0018, (.0458, y, .064), 'oxide', .0004, 14, XP) for y in (-.010, .010)]); node('fix_gate', switch())
    # 6. The air: a regulator with its dial and its bowl, and a blue hose.
    A = [box((.030, .028, .030), (0, 0, .050), 'charcoal', .0030, 3), lathe([(0, 0), (.0125, 0), (.0140, .0015), (.0140, .012), (.0125, .0145), (.0095, .0150), (.0095, .017), (0, .017)], (0, 0, .065), 'dark', 28), lathe([(0, 0), (.0040, .0), (.0045, .004), (.0120, .008), (.0135, .012), (.0135, .034), (.0155, .035), (.0155, .038), (0, .038)], (0, 0, -.001), 'bowl', 36), cyl(.0118, .0110, (0, 0, .0085), 'water', .001, 32)]
    A += [cyl(.0165, .0070, (0, -.0145, .053), 'steel', .0008, 44, YN), cyl(.0150, .0006, (0, -.0216, .053), 'ceramic', 0, 40, YN), box((.0011, .0005, .0125), (.0036, -.0227, .0560), 'red', 0, 1, (0, 40, 0)), cyl(.0016, .0014, (0, -.0222, .053), 'dark', .0002, 12, YN), ring(.0148, .0170, .0028, (0, -.0206, .053), 'bright', .0006, 44, YN)] + [box((.0006, .0005, .0026), (.0125 * math.sin(a), -.0224, .053 + .0125 * math.cos(a)), 'dark', 0, 1, (0, math.degrees(a), 0)) for a in np.linspace(-2.3, 2.3, 11)]
    A += [lathe([(0, 0), (.0070, 0), (.0070, .006), (.0088, .0068), (.0088, .0150), (.0070, .0158), (.0062, .022), (0, .022)], (s * .014, 0, .050), 'brass', 6 if s > 0 else 24, XP if s > 0 else XN) for s in (-1, 1)]
    A += [tube([(.036, 0, .050), (.046, 0, .049), (.052, -.006, .038), (.048, -.018, .016), (.030, -.030, .0052), (.004, -.036, .0052), (-.026, -.032, .0052), (-.040, -.016, .0052), (-.034, .010, .0052), (-.012, .026, .0052), (.016, .028, .0062), (.036, .016, .0130)], .0050, 'blue', 14, smooth=6)]; node('thing_air', A)
    node('fix_air', [lathe([(0, 0), (.010, .0005), (.019, .005), (.0225, .013), (.0225, .058), (.019, .066), (.010, .0705), (.006, .071), (.006, .077), (0, .077)], (0, 0, .004), 'teal', 44), ring(.0120, .0165, .010, (0, 0, 0), 'dark', .0006, 36), ring(.0228, .0234, .006, (0, 0, .034), 'plateW', .0001, 44), lathe([(0, 0), (.0052, 0), (.0052, .006), (.0036, .007), (.0036, .012), (0, .012)], (0, 0, .080), 'brass', 6)])
    # 7. The probe and the two cells that ran flat.
    Pp = lying([lathe([(0, 0), (.0100, 0), (.0170, .006), (.0190, .010), (.0190, .024), (.0182, .0245), (.0182, .0315), (.0190, .032), (.0190, .054), (.0170, .058), (.0125, .0585), (.0125, .066), (.0150, .0665), (.0150, .073), (0, .073)], (0, 0, 0), 'ground', 56), ring(.0183, .0186, .0062, (0, 0, .0250), 'glassy', .0001, 56), lathe([(0, 0), (.0032, 0), (.0032, -.004), (.0016, -.006), (.0010, -.020), (.0010, -.026), (0, -.026)], (0, 0, 0), 'ceramic', 16), cyl(.0001, .0001, (0, 0, 0), 'ruby', 0, 4), box((.0145, .0010, .0300), (0, -.0186, .043), 'dark', .0004, 1), box((.010, .0008, .005), (0, -.0192, .046), 'plateW', .0002, 1)], (.034, .010, .0192), 168, 38)
    ball = lathe([(.0028 * math.cos(a), .0028 * math.sin(a)) for a in np.linspace(-1.57, 1.57, 10)], (0, 0, 0), 'ruby', 20); e = Matrix.Translation((.034, .010, .0192)) @ Euler((0, math.radians(90), math.radians(168))).to_matrix().to_4x4(); ball.matrix_basis = e @ Matrix.Translation((0, 0, -.028))
    def batt(x, y, a, m='boxgold'): q = lambda d: (x + d * math.cos(math.radians(a)), y + d * math.sin(math.radians(a)), .0073); return [cyl(.0072, .0170, q(-.0125), m, .0003, 32, (0, 90, a)), cyl(.0073, .0062, q(.0045), 'dark', .0004, 32, (0, 90, a)), cyl(.0027, .0018, q(.0107), 'bright', .0003, 16, (0, 90, a)), cyl(.0068, .0006, q(-.0129), 'steel', .0001, 28, (0, 90, a))]
    node('thing_probe', Pp + [ball] + batt(-.020, -.026, 14) + batt(.014, -.030, -22))
    node('fix_probe', [cyl(.0088, .036, (0, 0, .002), 'teal', .0008, 36), cyl(.0090, .006, (0, 0, 0), 'dark', .0006, 36), cyl(.0033, .0024, (0, 0, .038), 'bright', .0004, 18)] + [box((.0042, .0008, .0040), (0, -.0088, .011 + i * .0058), 'emerald' if i < 4 else 'dark', .0002, 1) for i in range(5)])
    # Risers and plates -----------------------------------------------------------
    node('plate', [box((.118, .0022, .034), (0, 0, 0), 'steelplate', .0006, 2)] + [lathe([(0, .0004), (.0006, .0004), (.0007, .0011), (.0015, .0011), (.0017, .0006), (.0017, 0)], (s * .0555, -.0011, z * .0135), 'steel', 12, YN) for s in (-1, 1) for z in (-1, 1)])
    node('riser_front', [box((.560, .110, .040), (0, 0, .020), 'ebony', .0022, 3)]); node('riser_back', [box((.560, .110, .112), (0, 0, .056), 'ebony', .0022, 3)]); node('riser_two', [box((.268, .104, .040), (0, 0, .020), 'ebony', .0022, 3)])
    node('jewel', [lathe([(.0022, 0), (.0040, 0), (.0040, .0010), (.0032, .0016), (.0026, .0016)], (0, 0, 0), 'brass', 20, YN, close=True)]); node('jewel_glass', [lathe([(.0027, .0006), (.0024, .0016), (.0014, .0024), (0, .0027)], (0, 0, 0), 'lampLow', 16, YN)])
    # The counter window in the base, its wheels, the price ticket, the plate that says who buys.
    node('window', [box((.0640, .0030, .0040), (0, 0, z * .0205), 'brass', .0008, 2) for z in (-1, 1)] + [box((.0040, .0030, .0450), (s * .0300, 0, 0), 'brass', .0008, 2) for s in (-1, 1)] + [box((.0020, .0024, .038), (0, .0002, 0), 'brass', .0004, 1), box((.060, .0010, .041), (0, .022, 0), 'dark', 0)]); node('wheel', [cyl(.0215, .0250, (-.0125, 0, 0), 'dark', .0004, 56, XP)])
    node('stand', [box((.300, .0030, .118), (0, 0, .059), 'steelplate', .0010, 2)] + [lathe([(0, .0005), (.0012, .0005), (.0014, .0016), (.0028, .0016), (.0034, .0008), (.0034, 0)], (s * .142, -.0015, z), 'steel', 14, YN) for s in (-1, 1) for z in (.008, .110)] + [box((.030, .050, .0030), (s * .10, .025, .0015), 'steel', .0008, 1) for s in (-1, 1)])
    # The key.
    K = [ring(.0092, .0150, .0034, (0, 0, 0), 'keybrass', .0007, 48), ring(.0030, .0062, .0044, (.0165, 0, -.0005), 'keybrass', .0006, 28), cyl(.0033, .050, (.0195, 0, .0017), 'keybrass', .0006, 24, XP), prism([(-.0065, 0), (.0065, 0), (.0065, -.0135), (.0035, -.0135), (.0035, -.0095), (.0012, -.0095), (.0012, -.0145), (-.0018, -.0145), (-.0018, -.0085), (-.0040, -.0085), (-.0040, -.0135), (-.0065, -.0135)], .0026, (.0600, -.0020, .0004), 'keybrass', .0003, 1), cyl(.0044, .0030, (.0275, 0, .0017), 'keybrass', .0005, 24, XP), cyl(.0042, .0022, (.0330, 0, .0017), 'keybrass', .0005, 24, XP), tube([(.0100 * math.cos(a) - .024, .0100 * math.sin(a), .0024 + .0010 * math.sin(a * 2)) for a in np.linspace(0, 6.28, 14)], .0007, 'steel', 6)]
    node('key', K)
    # A few of a model maker's own tools, for the edge of the picture.
    rule = [box((.310, .026, .0011), (0, 0, .0006), 'bright', .0002, 1)] + [box((.0003, .0085 if i % 10 == 0 else .0062 if i % 5 == 0 else .0042, .0002), (-.150 + i * .002, .013 - (.0043 if i % 10 == 0 else .0031 if i % 5 == 0 else .0021), .0012), 'dark', 0) for i in range(151)]; node('rule', rule)
    node('knife', [lathe([(0, 0), (.0034, .0002), (.0040, .002), (.0040, .060), (.0044, .062), (.0044, .092), (.0030, .098), (.0026, .108), (0, .108)], (0, 0, 0), 'alu', 24, XP), box((.030, .0005, .0070), (.120, 0, 0), 'bright', 0, 1, (0, 6, 0))]); [setattr(nodes['knife'], 'rotation_euler', (0, 0, 0))]
    tw = []; [tw.append(prism([(0, 0), (.115, .0006), (.115, .0014), (.055, .0052), (.004, .0040)], .0080, (0, s * .0002, 0), 'steel', .0002, 1, (90 if s > 0 else 90, 0, 0))) for s in (1,)]; node('tweezers', tw)
MADE_THINGS = dict(curlskin=((.86, .865, .87), 1, .13, 0), curlin=((.62, .63, .64), 1, .42, 0), fracture=((.80, .81, .82), .9, .45, 4), alublock=((.80, .805, .81), 1, .26, 5), goldfoil=((.80, .52, .16), 1, .30, 0), bowl=((.55, .60, .62), 0, .08, 7), water=((.05, .16, .22), 0, .1, 0), boxgold=((.62, .42, .12), 1, .32, 0), steelplate=((.66, .665, .67), 1, .36, 5), keybrass=((.83, .57, .23), 1, .20, 5), emerald=((.02, .55, .22), 0, .3, 8))
MADE.update(MADE_THINGS)
for k, (c, m, r, g) in MADE_THINGS.items(): SURFACE[k] = (c, m, r)


# Light ----------------------------------------------------------------------------
KB, OFF = .02, Vector((-.312, .425, .0535))       # the building on the bench: 1:50, and where its corner stands
SHEETS = dict(ground=(['their_ground'], 1024, 1024, 128), shell=(['their_shell'], 1024, 1024, 96), fit=(['their_fit'], 1024, 1024, 96), town=(['their_town'], 512, 512, 96), bench=(['bench'], 1024, 768, 128))
def unwrap(o, w, h, margin=.003):
    me = o.data
    while len(me.uv_layers) < 1: me.uv_layers.new(name='UVMap')
    me.uv_layers.active = me.uv_layers.get('light') or me.uv_layers.new(name='light')
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margin, area_weight=.3, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
def bench():
    """Two slabs of honed slate with a hairline between them, and a rounded front edge."""
    node('bench', [box((1.795, .94, .05), (s * .9, .30, -.025), 'slate', .003, 3) for s in (-1, 1)] + [box((3.4, .02, .07), (0, -.150, -.045), 'ebony', .002, 1)])
def build():
    ground(); shell(); fit(); thin(); town(); trees(); folk(); car(); things(); bench(); mini()
    for n, (o, w, h, sm) in SHEETS.items(): unwrap(nodes[o[0]], w, h, .0045 if n == 'fit' else .003)
TREES = [(-6.9, 17.2, 1, .8), (-2.2, 2.2, 0, .9), (-6.6, -1.9, 1, 1), (3.2, -2.7, 0, .9), (10.6, -2.8, 1, .85), (18.4, -2.7, 0, 1), (27.0, -2.7, 1, .9), (37.6, -2.6, 0, 1), (37.7, 23.9, 1, .78), (-2.35, 16.4, 0, .75)]
HEDGE = [(-7.4, 12.4, 90), (-3.0, 27.9, 0), (3.0, 27.9, 0), (33.5, 27.9, 0)]
SPOT = (28.1, 7.25)
def stand_in():
    """The town at bench size, with trees, a parked look and our cell where it will stand."""
    root = bpy.data.objects.new('root', None); bpy.context.collection.objects.link(root); root.scale = (KB,) * 3; root.location = OFF; ob = nodes
    def put(src, x, z, turn, k=1): q = ob[src].copy(); bpy.context.collection.objects.link(q); q.parent = root; q.location = P(x, z, -.04); q.rotation_euler = (0, 0, math.radians(turn)); q.scale = (k,) * 3; return q
    for n, o in list(ob.items()):
        if n.startswith('their') and not n.startswith(('their_tree', 'their_hedge', 'their_car', 'their_beams', 'their_tails', 'their_shade')): o.parent = root
        elif n.startswith('house_'): o.parent = root
        elif n != 'bench' and not n.startswith('m_'): o.hide_render = True
    for i, (x, z, k, s) in enumerate(TREES): put('their_tree%d' % k, x, z, i * 77, s)
    for x, z, a in HEDGE: put('their_hedge', x, z, a)
    c = bpy.data.objects.new('cellroot', None); bpy.context.collection.objects.link(c); c.parent = root; c.location = P(*SPOT, .07); c.rotation_euler = (0, 0, math.radians(-90)); b = bpy.data.objects.new('cellbody', None); bpy.context.collection.objects.link(b); b.parent = c; b.location = (.4, -.65, 0); mills = []
    for n, o in ob.items():
        if n.startswith('m_') and o.parent is None: o.parent = b
    def kids(o): return [o] + [k for q in o.children for k in kids(q)]
    parts = kids(ob['m_mill'])
    for x in cell.MILLS[1:]:
        m = {}
        for o in parts: q = o.copy(); bpy.context.collection.objects.link(q); m[o] = q
        for o, q in m.items(): q.parent = m.get(o.parent) or o.parent
        m[ob['m_mill']].location.x = x
    bpy.context.view_layer.update(); return root
def lit(size, at, rot, watts, color=(1, 1, 1), parent=None):
    l = area(size, at, rot, watts, color); l.parent = parent; l.data.use_shadow = True; return l
def lamps(root):
    """Six sets of lights, one for each colour channel."""
    G = {}; c = bpy.data.objects['cellbody']; e = lambda v: v * KB * KB
    G['window'] = [lit((1.2, 1.0), (-.10, 1.28, .62), (-78, 0, 0), 10)]
    G['key'] = [lit((.10, .10), (.62, -.42, .98), (0, 0, 0), 14)]; G['key'][0].rotation_euler = (Vector((0, .06, 0)) - Vector((.62, -.42, .98))).to_track_quat('-Z', 'Y').to_euler(); G['key'][0].data.spread = math.radians(80)
    G['hall'] = [lit((.5, .5), P(x, z, 4.14), (0, 0, 0), e(46), parent=root) for x in LAMPS_X for z in LAMPS_Z] + [lit((1.2, .8), P(x, 1.6, 2.6), (0, 0, 0), e(26), parent=root) for x in (1.7, 4.1)]
    G['cell'] = [lit((.84, 1.0), (x, cell.MY - .74, 1.44), (-90, 0, 0), e(16), parent=c) for x in cell.MILLS] + [lit((7.5, .16), (-1.9, .30, 2.55), (0, 0, 0), e(60), parent=c)]
    G['street'] = [lit((.2, .5), P(x, 22.72, 4.93), (0, 0, 0), e(120), parent=root) for x in STREET]
    G['panes'] = [lit((.72, 2.5), P(1.5 + i, .02, 3.93), (90, 0, 0), e(5.5), parent=root) for i in range(30)] + [lit((.72, 2.5), P(1.5 + i, -.42, 3.93), (-90, 0, 0), e(4), parent=root) for i in range(30)]
    for l in sum(G.values(), []): l.hide_render = True
    return G
def bake(which):
    o6 = [n for n in which if n in SHEETS] or list(SHEETS); root = stand_in(); G = lamps(root); sky(color=(0, 0, 0)); path = OUT + '/cells-light.json'; J = json.load(open(path)) if os.path.exists(path) else {}
    for m in bpy.data.materials:
        if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes: c = SURFACE.get(m.name.split('.')[0], ((.5, .5, .5), 0, .5))[0]; g = min(.8, sum(c) / 3); i = m.node_tree.nodes['Principled BSDF'].inputs; i['Base Color'].default_value = (g, g, g, 1); i['Metallic'].default_value = 0; i['Roughness'].default_value = .7; i['Emission Strength'].default_value = 0
    k = float(os.environ.get('SMALL', '1')); rays = float(os.environ.get('RAYS', '1')); from PIL import Image
    for n in o6:
        (name,), w, h, sm = SHEETS[n]; o = nodes[name]; w, h = int(w * k), int(h * k); sheet = {}
        for ch, lamps_ in G.items():
            if ch in ('street', 'panes', 'cell', 'hall') and n == 'bench' and ch != 'panes' and ch != 'street': sheet[ch] = np.zeros((h, w), 'f4'); continue
            for q in sum(G.values(), []): q.hide_render = q not in lamps_
            for q in nodes['house_window'], nodes['house_window2']: q.hide_render = True
            s = cycles(max(8, int(sm * rays)), 4); s.cycles.use_denoising = False; s.cycles.use_adaptive_sampling = False; s.cycles.sample_clamp_indirect = 4; o.data.uv_layers.active = o.data.uv_layers['light']
            for q in bpy.context.selected_objects: q.select_set(False)
            o.select_set(True); bpy.context.view_layer.objects.active = o; img = bpy.data.images.new('bake', w, h, float_buffer=True, alpha=False); made = []
            for sl in o.material_slots: nt = sl.material.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.nodes.active = t; made.append((nt, t))
            b = s.render.bake; b.margin = 10; b.use_pass_direct = ch != 'key'; b.use_pass_indirect = True; b.use_pass_color = False; bpy.ops.object.bake(type='DIFFUSE')
            a = np.empty(w * h * 4, 'f4'); img.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1, :, :3]; sheet[ch] = clean(a.copy()).mean(-1)
            for nt, t in made: nt.nodes.remove(t)
            bpy.data.images.remove(img)
        for tag, chs in (('a', ('window', 'key', 'hall')), ('b', ('cell', 'street', 'panes'))):
            px = np.stack([sheet[c] for c in chs], -1); top = [max(.001, float(np.percentile(px[..., c], 99.85)) * 1.1) for c in range(3)]; J = json.load(open(path)) if os.path.exists(path) else {}; J['%s-%s' % (n, tag)] = [round(t, 4) for t in top]; json.dump(J, open(path, 'w')); Image.fromarray((np.sqrt(np.clip(px / np.array(top), 0, 1)) * 255 + .5).astype('u1')).save(OUT + '/cells-%s-%s.webp' % (n, tag), quality=88, method=6); print('baked', n, tag, J['%s-%s' % (n, tag)], flush=True)

if __name__ == '__main__':
    fresh(); nodes.clear(); cell.world.clear()
    if LOOK:
        things(); G = {n: o for n, o in nodes.items()}; order = ['chip', 'nest', 'cutter', 'drop', 'gate', 'air', 'probe']; print({n: tris([o]) for n, o in G.items()})
        for i, n in enumerate(order): G['thing_' + n].location = (-.15 + (i % 4) * .10, .05 - (i // 4) * .11, 0); G['fix_' + n].location = (-.15 + (i % 4) * .10 + .045, .08 - (i // 4) * .11, 0)
        for n in ('plate', 'riser_front', 'riser_back', 'riser_two', 'jewel', 'jewel_glass', 'window', 'wheel', 'stand', 'rule', 'knife', 'tweezers'): G[n].location.z -= 5
        G['key'].location = (.13, -.06, 0); box((2, 2, .02), (0, 0, -.01), 'slate', 0); sky(color=(.25, .3, .36), power=.5); area((.3, .3), (.35, -.1, .5), (0, 40, 0), 9, (1, .85, .68)); area((.6, .3), (-.4, .4, .4), (0, -60, 0), 5, (.7, .85, 1)); shot(TMP + 'things.png', (.0, -.46, .30), (0, -.008, .02), 45, (1600, 900), 32)
    elif 'bake' in sys.argv: build(); bake(sys.argv[sys.argv.index('bake') + 1:])
    elif 'town' in sys.argv:   # a quick picture of the whole model
        build(); r = stand_in(); G = lamps(r); [setattr(q, 'hide_render', n in ('window',) and False) for n in ('window', 'key', 'hall') for q in G[n]]; G['key'][0].data.energy = 26; sky(color=(0, 0, 0)); v = sys.argv[-1]; cams = dict(wide=((-.17, -.95, .46), (.0, .06, .05), 60), near=((.02, -.52, .24), (.12, .12, .05), 60), left=((-.42, -.36, .16), (-.18, .10, .05), 50)); a = cams.get(v, cams['wide']); shot(TMP + 'town.png', a[0], a[1], a[2], (1280, 720), 40, exposure=.6)
    else:
        build(); [o.data.uv_layers.active for o in meshes() if o.data.uv_layers]; print({n: tris([o]) for n, o in nodes.items() if o.type == 'MESH' and n in SHEETS or n.startswith(('their', 'thing'))}); export(TMP + 'cells-raw.glb'); json.dump(dict(look={k: [*v[0], *v[1:]] for k, v in MADE.items()}, bay=[BAY0, BAY], trees=TREES, hedge=HEDGE, street=STREET, lampsX=LAMPS_X, lampsZ=LAMPS_Z), open(OUT + '/cells-set.json', 'w'))
