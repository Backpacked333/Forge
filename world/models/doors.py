"""One street after rain: an old brick machine shop, a customer's plant, an empty hall.

python models/doors.py [look | bake]
Metres. X runs along the street, the fronts stand on y = 0 and the road is at -y,
so in the page x, z = -y. The shop's middle is x = 0, the plant's 23, the hall's 56.
The sun is low behind the van. `shade` stands between it and the street with three
gaps in it, cut to fit what we would own: one computer, one cell, one whole hall.
Nodes: shop, plant, hall, street (baked light), panes, shade, shaftA, shaftB,
leafA/B/C (shutters), and loose things at the origin: plate, board, bell, crate,
padlock, shackle, link, eyebolt, van, pole, lampost, skip, truck, computer.
"""
from kit import *
TMP = '/tmp/claude-0/s/183803141104/scratchpad/doors/'
SHOP, PLANT, HALL = 0., 23., 56.
SUN = Vector((-.330, -.908, .259)).normalized()          # towards the sun
CELL = (25.4, 5.4)                                        # where the cell's origin stands: x, y
PC = Vector((2.85, 4.1, 1.62))                           # the grey computer on the old mill
SURFACE.update(clad=((.2, .25, .28), .0, .5), cladlight=((.5, .52, .52), .0, .5), render=((.62, .6, .55), .0, .85), slab=((.42, .41, .39), .0, .7), asphalt=((.08, .08, .085), .0, .8),
               pc=((.55, .56, .55), .0, .5), shutter=((.12, .2, .17), .0, .5), shutterB=((.5, .52, .53), .0, .45), shutterC=((.42, .42, .4), .3, .5), kerb=((.4, .39, .37), .0, .8), tube=((1, 1, 1), 0, .5), bulb=((1, 1, 1), 0, .5))
fresh(); rnd = np.random.default_rng(4)
A = []; to = A
def b(size, at, m, r=.008, seg=1, rot=(0, 0, 0), name='box'): o = box(size, at, m, r, seg, rot, name); to.append(o); return o
def c(r, h, at, m, rot=(0, 0, 0), n=20, ch=.004): o = cyl(r, h, at, m, ch, n, rot); to.append(o); return o
def hose(pts, r, m, n=8): o = tube(pts, r, m, n, smooth=6); to.append(o); return o
def wall(x0, x1, h, t, m, holes=(), y=0., top=None):
    """A wall standing on y..y+t, seen from the street. Holes are (x0, z0, x1, z1)."""
    pts = [(x0, 0), (x1, 0)] + (top or [(x1, h), (x0, h)])
    edge = [q for q in holes if q[1] <= 0]
    for a, _, d, z in sorted(edge, key=lambda q: q[0]): i = pts.index((x1, 0)); pts[i:i] = [(a, 0), (a, z), (d, z), (d, 0)]
    o = prism(pts, t, (0, y + t, 0), m, 0, 1, (90, 0, 0), 'wall', [[(a, z0), (d, z0), (d, z1), (a, z1)] for a, z0, d, z1 in holes if z0 > 0]); to.append(o); return o
def window(x0, z0, x1, z1, nx, nz, y, m='charcoal', deep=.06, open_=None):
    w, h = x1 - x0, z1 - z0
    for i in range(nx + 1): b((.05 if i in (0, nx) else .026, deep, h), (x0 + w * i / nx, y, z0 + h / 2), m, .004)
    for i in range(nz + 1): b((w, deep, .05 if i in (0, nz) else .026), (x0 + w / 2, y, z0 + h * i / nz), m, .004)
    glass.append(box((w, .006, h), (x0 + w / 2, y, z0 + h / 2), 'pane', 0))
glass = []
def leaf(name, w, h, m, pitch=.095):
    """A roller shutter: curved slats, a bottom bar with a rubber lip."""
    bm = bmesh.new(); n = int(h / pitch); prof = []
    for i in range(n):
        for k, (dy, dz) in enumerate(((0, 0), (-.012, .012), (-.02, .035), (-.02, .062), (-.012, .084), (0, .094))): prof.append((dy, .09 + i * pitch + dz))
    rows = [[bm.verts.new((sx * w / 2, y, z)) for sx in (-1, 1)] for y, z in prof]
    for p, q in zip(rows, rows[1:]): bm.faces.new((p[0], p[1], q[1], q[0]))
    for v in list(bm.verts): pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, name, m)
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(50))
    return join([o, box((w, .05, .1), (0, -.005, .05), 'steel', .006), box((w, .03, .02), (0, -.005, .0), 'rubber', .004), box((.2, .02, .05), (0, -.045, .12), 'charcoal', .006)], name)

# The shop ------------------------------------------------------------------------
shop = to = []
D0, D1, DH = .3, 4.3, 3.45
up = [(-4.7, 4.35, -3.1, 5.75), (-.8, 4.35, .8, 5.75), (3.1, 4.35, 4.7, 5.75)]
wall(-6.5, 6.5, 6.5, .34, 'brick', [(D0, 0, D1, DH), (-5.4, 1.05, -1.0, 3.45)] + up, top=[(6.5, 6.5), (4.4, 6.5), (4.4, 7.1), (2.2, 7.1), (2.2, 7.75), (-2.2, 7.75), (-2.2, 7.1), (-4.4, 7.1), (-4.4, 6.5), (-6.5, 6.5)])
for x0, x1, z in ((-6.6, -4.3, 6.5), (-4.45, -2.1, 7.1), (-2.3, 2.3, 7.75), (2.1, 4.45, 7.1), (4.3, 6.6, 6.5)): b((x1 - x0, .46, .11), ((x0 + x1) / 2, .17, z + .055), 'stone', .015, 2)
for z in (3.95, 6.12): b((13.04, .09, .1), (0, -.03, z), 'brick', .012); b((13.02, .05, .07), (0, -.015, z - .08), 'brick', .01)
for i in range(44): b((.12, .06, .12), (-6.4 + i * .298, -.03, 6.0), 'brick', .008)
b((4.4, .16, .3), (2.3, -.02, DH + .15), 'charcoal', .012); b((4.8, .12, .2), (-3.2, -.02, 3.55), 'stone', .015); b((4.8, .2, .1), (-3.2, -.05, 1.0), 'stone', .015, 2)
for a, z0, d, z1 in up: b((d - a + .3, .1, .2), ((a + d) / 2, -.02, z1 + .1), 'stone', .015); b((d - a + .3, .18, .09), ((a + d) / 2, -.05, z0 - .04), 'stone', .012, 2); window(a, z0, d, z1, 4, 4, .14)
window(-5.4, 1.05, -1.0, 3.45, 8, 5, .14)
b((5.6, .07, .62), (2.3, -.06, 4.62 - .62), 'timber', .01) if False else None
for x in (-6.35, 6.3): c(.05, 6.2, (x, -.09, .1), 'charcoal'); [b((.16, .06, .05), (x, -.07, z), 'charcoal', .006) for z in (.8, 2.4, 4.0, 5.6)]; b((.26, .2, .24), (x, -.1, 6.25), 'charcoal', .02)
for x in (D0 + .03, D1 - .03): b((.09, .12, DH), (x, .1, DH / 2), 'steel', .008)
b((D1 - D0, .36, .4), ((D0 + D1) / 2, .56, DH + .22), 'charcoal', .03)
b((D1 - D0 + .1, .5, .05), ((D0 + D1) / 2, .1, .02), 'steel', .01)                                                             # step plate
b((.02, 10, 6.4), (-6.17, 5.1, 3.2), 'plaster', 0); b((.02, 10, 6.4), (6.17, 5.1, 3.2), 'plaster', 0); b((.34, 10, 6.5), (-6.33, 5.3, 3.25), 'brick', 0); b((.34, 10, 6.5), (6.33, 5.3, 3.25), 'brick', 0)
b((13, .3, 6.5), (0, 10.4, 3.25), 'plaster', 0); b((12.6, .08, 1.15), (0, 10.22, .57), 'boxgreen', .004); b((13, 10.4, .2), (0, 5.2, -.1), 'slab', 0); b((13, 10.4, .1), (0, 5.2, 4.0), 'timber', 0); b((13.2, 10.6, .12), (0, 5.4, 6.5), 'charcoal', 0)
for i in range(13): b((.09, 10.2, .22), (-6. + i, 5.3, 3.84), 'timber', .01)
b((.2, 10, .28), (-1.3, 5.2, 3.6), 'charcoal', .01); [b((.16, .16, 3.5), (-1.3, y, 1.75), 'charcoal', .012) for y in (3.2, 7.4)]
def tubes(x, y, z, l=1.5):
    b((.1, l, .06), (x, y, z), 'white', .01); [c(.013, l - .06, (x + s, y - l / 2 + .03, z - .045), 'tube', (-90, 0, 0), 10, .001) for s in (-.03, .03)]
tubes(2.9, 5.2, 3.42); tubes(-3.8, 5.4, 3.42); tubes(-3.8, 8.4, 3.42)
def mill(x, y):
    """The old mill they already own: knee, table, ram, belt head."""
    b((.62, 1.0, .14), (x, y, .07), 'boxgreen', .03, 2); b((.42, .5, 1.5), (x, y + .22, .85), 'boxgreen', .05, 3); b((.34, .52, .34), (x, y - .2, .82), 'boxgreen', .03, 2); b((.3, .34, .1), (x, y - .22, 1.03), 'steel', .01)
    b((1.25, .24, .09), (x, y - .22, 1.12), 'ground', .006); [b((1.25, .02, .012), (x, y - .22 + k * .06, 1.162), 'dark', .002) for k in (-1, 0, 1)]
    for s in (-1, 1): c(.085, .025, (x + s * .67, y - .22, 1.12), 'steel', (0, 90 * s, 0), 24); c(.011, .07, (x + s * .7, y - .28, 1.12), 'rubber', (0, 90 * s, 0), 10)
    c(.03, .62, (x, y - .3, .16), 'steel'); b((.26, .85, .2), (x, y - .05, 1.68), 'boxgreen', .03, 2); b((.3, .34, .46), (x, y - .4, 1.72), 'boxgreen', .05, 3); c(.12, .3, (x, y - .4, 1.94), 'motorgrey', n=28); c(.05, .22, (x, y - .4, 1.3), 'steel'); c(.012, .1, (x, y - .4, 1.21), 'bright')
    b((.18, .13, .1), (x, y - .22, 1.21), 'charcoal', .008); b((.1, .06, .05), (x, y - .22, 1.27), 'alu', .002)
mill(2.05, 4.7)
hose([(2.2, 4.9, 1.6), (2.5, 4.9, 1.95), (2.85, 4.6, 1.95), (PC.x, PC.y + .06, PC.z + .1)], .02, 'charcoal')
b((2.6, .75, .06), (-3.2, 1.55, .92), 'wood', .01); [b((.07, .07, .9), (x, y, .45), 'charcoal', .006) for x in (-4.4, -2.) for y in (1.25, 1.85)]; b((2.5, .7, .04), (-3.2, 1.55, .3), 'timber', .006)  # bench by the window
for i in range(9): b((rnd.uniform(.06, .22), rnd.uniform(.08, .2), rnd.uniform(.04, .2)), (-4.3 + i * .27, 1.5 + rnd.uniform(-.15, .2), 1.02), ['steel', 'red', 'charcoal', 'alu', 'card', 'boxgreen'][rnd.integers(6)], .008)
b((3.2, .03, 1.2), (-3.4, 10.2, 1.95), 'timber', .004)
for i in range(26): b((.03, .03, rnd.uniform(.16, .42)), (-4.8 + i * .115, 10.16, 2.2 + rnd.uniform(-.25, .2)), ['steel', 'wood', 'charcoal', 'red'][rnd.integers(4)], .006)
def rack(x, y, w, zs, dx=0, fill=('card', 'steel', 'boxgreen', 'charcoal', 'blue')):
    for z in zs: b((w, .5, .03), (x, y, z), 'steel', .004)
    for sx in (-1, 1): [b((.04, .04, zs[-1] + .4), (x + sx * w / 2, y + sy, (zs[-1] + .4) / 2), 'charcoal', .004) for sy in (-.23, .23)]
    for z in zs:
        u = -w / 2 + .06
        while u < w / 2 - .2:
            s = rnd.uniform(.14, .36); h = rnd.uniform(.1, .34)
            if rnd.random() < .85: b((s, .36, h), (x + u + s / 2, y + rnd.uniform(-.04, .04), z + .015 + h / 2), fill[rnd.integers(len(fill))], .008, 1, (0, 0, rnd.uniform(-4, 4)))
            u += s + .03
rack(3.9, 9.8, 3.6, (.15, .75, 1.35, 1.95)); rack(-.2, 9.85, 1.8, (.15, .75, 1.35))
c(.17, .32, (4.9, 6.9, 0), 'boxgreen', n=28); c(.04, 1.7, (4.9, 6.9, .3), 'steel'); b((.24, .5, .3), (4.9, 6.8, 1.75), 'boxgreen', .04, 2); b((.3, .3, .03), (4.9, 6.7, 1.0), 'ground', .004)      # drill press
b((1.7, .6, .9), (-3.6, 6.2, .45), 'boxgreen', .03, 2); b((1.5, .3, .28), (-3.6, 6.1, 1.05), 'motorgrey', .04, 2); c(.13, .22, (-4.1, 6.1, 1.16), 'steel', (0, 90, 0), 28); b((.3, .4, .5), (-4.4, 6.15, 1.2), 'boxgreen', .04, 2)   # lathe
c(.012, .5, (2.3, -.06, 3.98), 'charcoal', (70, 0, 0)); o = lathe([(.02, 0), (.05, -.02), (.16, -.12), (.17, -.13), (.15, -.12), (.03, -.01)], (2.3, -.55, 4.14), 'charcoal', 28); to.append(o); c(.035, .05, (2.3, -.55, 4.02), 'bulb', n=14)
b((.6, .34, .42), (-1.75, -.3, .21), 'wood', .01); c(.04, .09, (-1.85, -.3, .42), 'white', n=16); c(.04, .09, (-1.62, -.34, .42), 'blue', n=16)                                   # crate, two mugs
to_ = to
skip = to = []
o = prism([(-1.5, 0), (1.5, 0), (1.85, 1.15), (-1.85, 1.15)], 1.55, (0, .775, 0), 'yellow', .01, 1, (90, 0, 0), 'skip'); to.append(o)
for s in (-1, 1): b((3.85, .07, .09), (0, s * .79, 1.16), 'yellow', .01); [b((.07, .05, 1.1), (x, s * .8, .58), 'yellow', .008, 1, (0, 12 * (1 if x > 0 else -1) * (abs(x) > 1), 0)) for x in (-1.35, -.5, .5, 1.35)]
for x in (-1.72, 1.72): b((.09, 1.62, .09), (x * 1.075, 0, 1.16), 'yellow', .01); [c(.05, .16, (x, s * .82, .95), 'steel', (90 * s, 0, 0)) for s in (-1, 1)]

# The plant -----------------------------------------------------------------------
plant = to = []; P0, P1, PH = PLANT - 5.4, PLANT + 5.4, 5.1; L, R = PLANT - 11.5, PLANT + 11.5
wall(L, R, 1.25, .3, 'concrete', [(P0, 0, P1, 1.25)], top=[(R, 1.25), (P1, 1.25)] + [(P0, 1.25), (L, 1.25)]) if False else None
b((P0 - L, .32, 1.25), ((L + P0) / 2, .16, .625), 'concrete', .012); b((R - P1, .32, 1.25), ((R + P1) / 2, .16, .625), 'concrete', .012)
b((P0 - L, .12, 7.4), ((L + P0) / 2, .2, 4.93), 'clad', 0); b((R - P1, .12, 7.4), ((R + P1) / 2, .2, 4.93), 'clad', 0); b((P1 - P0, .12, 8.63 - PH), (PLANT, .2, (8.63 + PH) / 2), 'clad', 0)
b((23.2, .2, .34), (PLANT, .17, 8.7), 'cladlight', .015); b((23.1, .05, .7), (PLANT, .12, 7.55), 'cladlight', .004); [b((d - a, .1, .06), ((a + d) / 2, .1, 1.29), 'cladlight', .008) for a, d in ((L, P0), (P1, R))]
for x in (P0, P1): b((.34, .34, PH + .1), (x, .1, PH / 2), 'yellow', .012); b((.09, .2, PH), (x + (.2 if x < PLANT else -.2), .3, PH / 2), 'steel', .008)
b((11.3, .36, .4), (PLANT, .1, PH + .2), 'charcoal', .015); b((11.6, 1.3, .1), (PLANT, -.6, PH + .55), 'charcoal', .015); [b((.05, 1.2, .05), (x, -.6, PH + .85), 'charcoal', .006, 1, (18, 0, 0)) for x in (P0 - .1, PLANT, P1 + .1)]
for x in (L + .25, PLANT - 8.2, PLANT + 8.2, R - .25): c(.07, 8.4, (x, .02, .1), 'cladlight', n=16)
b((1.1, .1, 2.2), (PLANT + 6.9, .02, 1.12), 'blue', .01); b((1.26, .07, 2.3), (PLANT + 6.9, .05, 1.16), 'charcoal', .01); b((.3, .02, .5), (PLANT + 7.05, -.04, 1.65), 'pane', .004); b((.03, .06, .16), (PLANT + 6.5, -.06, 1.1), 'bright', .006)
for x in (PLANT - 9.6, PLANT + 9.4):
    b((1.7, .1, 1.1), (x, .1, 6.1), 'charcoal', .01); [b((1.6, .05, .06), (x, .03, 5.65 + i * .1), 'cladlight', .004, 1, (35, 0, 0)) for i in range(10)]
for x in (PLANT - 6.4, PLANT + 6.1): b((.3, .22, .2), (x, -.06, 4.5), 'charcoal', .02, 2); b((.24, .12, .02), (x, -.1, 4.39), 'bulb', .002)
hose([(PLANT + 8.8, .02, 1.3), (PLANT + 8.8, .02, 4.9), (PLANT + 8.8, .02, 5.4), (PLANT + 6.6, .02, 5.4)], .03, 'steel'); b((.5, .25, .8), (PLANT + 8.8, -.08, 1.5), 'paint', .015, 2); b((.7, .5, .9), (PLANT + 10.3, -.35, .5), 'paint', .02, 2)
for i in range(9): b((.6, .02, .035), (PLANT + 10.3, -.61, .16 + i * .085), 'charcoal', .004)
b((.02, 18, 8.6), (L + .3, 9, 4.3), 'cladlight', 0); b((.02, 18, 8.6), (R - .3, 9, 4.3), 'cladlight', 0); b((.12, 18, 8.6), (L + .06, 9.1, 4.3), 'clad', 0); b((.12, 18, 8.6), (R - .06, 9.1, 4.3), 'clad', 0); b((23, .1, 8.6), (PLANT, 18.1, 4.3), 'cladlight', 0)
b((23, 18.2, .2), (PLANT, 9.1, -.1), 'slab', 0); b((23.2, 18.4, .12), (PLANT, 9.1, 8.9), 'cladlight', 0); b((22.4, .03, 1.2), (PLANT, 18.02, .6), 'boxgreen', .004)
for y in (2.2, 7.4, 12.6, 17.4):
    for x in (L + .55, R - .55): b((.3, .36, 8.4), (x, y, 4.2), 'charcoal', .012)
    b((22.4, .24, .5), (PLANT, y, 8.25), 'charcoal', .012)
for x in (L + .95, R - .95): b((.3, 17.6, .5), (x, 9, 6.7), 'yellow', .012)
b((21, .7, .6), (PLANT, 13.6, 7.2), 'yellow', .02); b((1.3, 1.1, .5), (PLANT + 3, 13.6, 6.75), 'charcoal', .02); c(.012, 2.4, (PLANT + 3, 13.6, 4.2), 'steel', n=8); b((.3, .2, .34), (PLANT + 3, 13.6, 4.1), 'yellow', .03, 2)
for x in (PLANT - 7, PLANT, PLANT + 7):
    for y in (5, 10.4, 15.4): b((.3, 1.4, .12), (x, y, 7.6), 'charcoal', .02); b((.24, 1.3, .02), (x, y, 7.53), 'tube', .002)
for k in range(6):                                                                                                          # their steel, their pallets, all in shade
    x, y = PLANT - 10 + (k % 2) * 1.5, 3.4 + (k // 2) * 2.1; o = lathe([(.27, 0), (.62, 0), (.62, .95), (.27, .95)], (x - .47, y, .7), 'steel', 32, (0, 90, 0), 'coil', close=True); to.append(o); b((1.1, 1.0, .1), (x, y, .05), 'wood', .008)
rack(PLANT + 8.8, 12.6, 3.4, (.2, 1.4, 2.6)); rack(PLANT - 5, 17.3, 5.6, (.2, 1.3, 2.4)); rack(PLANT + 3.4, 17.3, 6., (.2, 1.3, 2.4))
for i in range(5): b((1.2, .1, .12), (PLANT + 9 , 3 + i * .9, .06), 'wood', .008); [b((.1, 4.2, .1), (PLANT + 8.5 + j * .13, 4.8, .17 + (i * .1)), 'steel', .004) for j in range(8)]
for x in (P0 - .75, P1 + .75): c(.09, 1.05, (x, -.7, 0), 'yellow', n=24, ch=.02); c(.16, .02, (x, -.7, 0), 'steel', n=24)
b((4, 1.5, .1), (PLANT, 16.4, 8.95), 'charcoal'); [b((1.5, 1.5, .9), (PLANT + x, 6, 9.3), 'cladlight', .03) for x in (-7, 0, 7)]; [c(.2, 1.7, (PLANT + x, 3.4, 8.9), 'steel', n=24) for x in (4.2, 5.1)]
# Their truck, waiting for steel.
truck = to = []
b((2.2, 2.3, 2.1), (-2.75, 0, 1.75), 'white', .14, 3); b((.06, 2.0, .85), (-3.86, 0, 2.15), 'pane', .02); [b((.95, .03, .75), (-2.9, s * 1.145, 2.15), 'pane', .02) for s in (-1, 1)]; b((2.3, 2.36, .3), (-2.75, 0, .72), 'charcoal', .03); b((.2, 2.3, .3), (-3.86, 0, .72), 'charcoal', .03)
[b((.03, .3, .16), (-3.96, s * .85, .78), 'white', .01) for s in (-1, 1)]; [b((.02, .02, 1.7), (-2.35, s * 1.155, 1.75), 'charcoal', .001) for s in (-1, 1)]; [b((.1, .03, .03), (-2.5, s * 1.16, 1.65), 'charcoal', .004) for s in (-1, 1)]; [b((.12, .2, .42), (-3.6, s * 1.32, 2.2), 'charcoal', .03, 2) for s in (-1, 1)]
[b((7.9, .12, .22), (0.2, s * .42, .85), 'charcoal', .01) for s in (-1, 1)]; b((5.6, 2.45, .16), (1.45, 0, 1.12), 'charcoal', .012); b((5.6, 2.35, .04), (1.45, 0, 1.21), 'wood', .004); b((.1, 2.45, 1.5), (-1.42, 0, 1.9), 'charcoal', .012)
for x in (-2.75, 2.3, 3.4):
    for s in (-1, 1):
        o = lathe([(.17, .0), (.3, .0), (.32, .05), (.45, .03), (.5, .06), (.5, .24), (.46, .28), (.3, .26)], (x, s * .9, .5), 'rubber', 36, (90 * s, 0, 0), 'tyre'); to.append(o); o = lathe([(0, .1), (.1, .1), (.12, .04), (.26, .06), (.3, .01), (.3, .2), (0, .2)], (x, s * .92, .5), 'steel', 28, (90 * s, 0, 0), 'rim'); to.append(o)
for i in range(3): o = lathe([(.25, 0), (.58, 0), (.58, .9), (.25, .9)], (.1 + i * 1.5, .45, 1.81), 'steel', 36, (90, 0, 0), 'coil', close=True); to.append(o); [b((.1, 1.1, .12), (.1 + i * 1.5 + s * .42, 0, 1.29), 'wood', .008) for s in (-1, 1)]
[b((.05, .1, .1), (4.25, s * 1., 1.05), 'red', .01) for s in (-1, 1)]

# The hall ------------------------------------------------------------------------
hall = to = []; H0, H1, HH = HALL - 3.7, HALL + 3.7, 4.9; L, R = HALL - 14, HALL + 14
hw = [(HALL + x, 1.3, HALL + x + 2.9, 5.6) for x in (-13., -9.6, 6.7, 10.1)]
wall(L, R, 7.2, .4, 'render', [(H0, 0, H1, HH)] + hw, top=[(R, 7.2), (HALL, 9.1), (L, 7.2)])
b((27.9, .06, 1.0), (HALL, -.01, .5), 'brick', .004) if False else None
for a, d in ((L, H0), (H1, R)): b((d - a, .06, .95), ((a + d) / 2, -.03, .475), 'brick', .006); b((d - a, .1, .08), ((a + d) / 2, -.05, .98), 'stone', .012)
for x in (L + .25, HALL - 6.35, H0 - .25, H1 + .25, HALL + 6.35, R - .25): b((.42, .16, 7.1 if abs(x - HALL) > 5 else 7.9), (x, -.07, 3.55 if abs(x - HALL) > 5 else 3.95), 'render', .02)
for s in (-1, 1): b((14.4, .62, .16), (HALL + s * 7.05, .12, 8.22), 'stone', .015, 1, (0, s * 7.73, 0))
for a, z0, d, z1 in hw: window(a, z0, d, z1, 6, 8, .2, 'white'); b((d - a + .3, .2, .1), ((a + d) / 2, -.06, z0 - .05), 'stone', .012, 2); b((d - a + .2, .08, .22), ((a + d) / 2, -.02, z1 + .12), 'stone', .012)
b((8.2, .14, .46), (HALL, -.05, HH + .25), 'charcoal', .015); c(.55, .1, (HALL, -.02, 7.35), 'render', (90, 0, 0), 48, .02); c(.44, .02, (HALL, -.115, 7.35), 'charcoal', (90, 0, 0), 48)
for x in (H0 + .04, H1 - .04): b((.1, .14, HH), (x, .14, HH / 2), 'steel', .008)
b((7.5, .42, .46), (HALL, .7, HH + .25), 'charcoal', .03); b((7.6, .6, .05), (HALL, .1, .02), 'steel', .01)
for x in (L + .7, R - .7): c(.06, 7.0, (x, -.1, .1), 'charcoal', n=16)
b((.3, 24, 7.2), (L + .15, 12.4, 3.6), 'render', 0); b((.3, 24, 7.2), (R - .15, 12.4, 3.6), 'render', 0); wall(L, R, 7.2, .3, 'render', [(HALL + x, 3.2, HALL + x + 3.4, 6.2) for x in (-12, -7.2, 3.8, 8.6)], 24.2, [(R, 7.2), (HALL, 9.1), (L, 7.2)])
for x in (-12, -7.2, 3.8, 8.6): window(HALL + x, 3.2, HALL + x + 3.4, 6.2, 6, 5, 24.3, 'white')
b((28, 24.4, .2), (HALL, 12.2, -.1), 'slab', 0)
for s in (-1, 1): # Roof in strips, with glass between them.
    for k, y in enumerate((1.6, 6.8, 12, 17.2, 22.4)): b((14.3, 3.6 if k else 3.2, .1), (HALL + s * 7.05, y, 8.2), 'cladlight', 0, 1, (0, s * 7.73, 0))
    for y in (4.2, 9.4, 14.6, 19.8): glass.append(box((14.2, 1.62, .02), (HALL + s * 7.05, y, 8.2), 'pane', 0, 1, (0, s * 7.73, 0))); [b((.05, 1.7, .08), (HALL + s * (1 + i * 2.1), y, 8.98 - (1 + i * 2.1) * .1357), 'white', .004) for i in range(7)]
for y in (3., 8.2, 13.4, 18.6, 23.4):
    for x in (L + .55, R - .55): b((.26, .3, 7.), (x, y, 3.5), 'white', .012)
    for s in (-1, 1): b((14, .16, .16), (HALL + s * 6.9, y, 7.98), 'white', .008, 1, (0, s * 7.73, 0))
    b((27, .14, .14), (HALL, y, 6.6), 'white', .008); [b((.08, .08, 1.0 + (6 - abs(i)) * .23), (HALL + i * 2.1, y, 6.6 + (1.0 + (6 - abs(i)) * .23) / 2), 'white', .004) for i in range(-6, 7)]
b((.5, .3, .9), (L + 1.1, 20, 1.6), 'paint', .015, 2); hose([(L + .5, 20, 2), (L + .5, 20, 6.4), (L + .5, 14, 6.4)], .03, 'steel')
c(.012, 1.45, (HALL + 1.7, 6.4, .02), 'wood', (-14, 8, 0), 10); b((.42, .07, .1), (HALL + 1.7, 6.42, .06), 'timber', .012); c(.15, .3, (HALL + 2.4, 6.7, 0), 'blue', n=28)                       # a broom and a bucket

# The street ----------------------------------------------------------------------
street = to = []
for i in range(74): x = -28 + i * 1.5; b((1.488, .16, .3), (x, -6.6, -.142), 'kerb', .02, 2); b((1.488, .16, .3), (x, -19.4, -.142), 'kerb', .02, 2)
b((112, 6.5, .2), (27, -3.26, -.1), 'slab', 0)
for x0, x1, h in ((6.7, 11.4, 2.1), (34.6, 41.9, 1.9)):                                                                         # railings close the gaps between buildings
    for i in range(int((x1 - x0) / .13)): b((.022, .022, h), (x0 + .06 + i * .13, .5, h / 2 + .1), 'charcoal', .003)
    for z in (.25, h - .1): b((x1 - x0, .05, .05), ((x0 + x1) / 2, .5, z), 'charcoal', .006)
b((4.6, 12, .1), (9.05, 6.5, -.06), 'slab', 0); b((7.2, 14, .1), (38.2, 7.5, -.06), 'slab', 0)
for x in (9.8, 10.5): c(.26, .95, (x, 1.6, 0), 'boxgreen', n=28); o = lathe([(0, 1.06), (.1, 1.05), (.28, .97), (.28, .93)], (x, 1.6, 0), 'boxgreen', 28); to.append(o)
b((1.1, .7, 1.0), (36.3, 1.9, .5), 'motorgrey', .04, 2); b((1.16, .76, .08), (36.3, 1.86, 1.06), 'charcoal', .03, 2)

# Loose things ---------------------------------------------------------------------
def loose(name, fn):
    global to
    to = []; fn(); return join(to, name)
def f(): b((.30, .20, .0155), (0, 0, .008), 'alu', .0012, 1)
plate = loose('plate', f)
def f():
    for s in (-1, 1):
        [b((.045, .025, 1.2), (x, s * .2, .59), 'timber', .004, 1, (s * 16, 0, 0)) for x in (-.36, .36)]; [b((.76, .022, .05), (0, s * (.2 + (.59 - z) * .287), z), 'timber', .004, 1, (s * 16, 0, 0)) for z in (.12, 1.13)]
    b((.68, .012, .95), (0, -.187, .635), 'screen', .002, 1, (-16, 0, 0)) ; b((.012, .36, .012), (-.37, 0, .4), 'steel', .002); b((.012, .36, .012), (.37, 0, .4), 'steel', .002)
board = loose('board', f)
def f():
    b((.24, .02, .34), (0, -.01, 0), 'brass', .006, 2); [to.append(bolt((x, -.02, z), .006, (90, 0, 0), 'brass')) for x in (-.1, .1) for z in (-.15, .15)]
    for z in (.075, -.075): o = ring(.02, .03, .01, (.078, -.02, z), 'bright', .002, 32, (90, 0, 0)); to.append(o); c(.017, .012, (.078, -.02, z), 'ceramic', (90, 0, 0), 28, .004); b((.145, .006, .1), (-.035, -.022, z), 'charcoal', .002)
bell = loose('bell', f)
def f():
    for z in (.06, .19, .32): [b((.62, .016, .09), (0, s * .2, z), 'wood', .004) for s in (-1, 1)]; [b((.016, .4, .09), (s * .302, 0, z), 'wood', .004) for s in (-1, 1)]
    [b((.62, .1, .018), (0, -.16 + i * .107, .375), 'wood', .004) for i in range(4)]
crate = loose('crate', f)
def f():
    o = prism(rounded(.058, .052, .008), .026, (0, .013, -.026), 'brass', .003, 3, (90, 0, 0)); to.append(o); [c(.0075, .004, (s * .017, 0, 0), 'steel', n=16, ch=.001) for s in (-1, 1)]; o = ring(.0045, .008, .001, (0, -.0145, -.038), 'charcoal', .0002, 24, (90, 0, 0)); to.append(o)
padlock = loose('padlock', f)
def f(): to.append(tube([(-.017, 0, -.004), (-.017, 0, .012), (-.017, 0, .03), (-.0145, 0, .044), (0, 0, .052), (.0145, 0, .044), (.017, 0, .03), (.017, 0, .012), (.017, 0, -.004)], .0048, 'bright', 12, smooth=5))
shackle = loose('shackle', f)
def f():
    n = 20; bm = bmesh.new(); rings = []
    for i in range(n):
        a = i / n * math.tau; x = .013 * math.cos(a); z = .013 * math.sin(a) + (.016 if math.sin(a) >= 0 else -.016); nx, nz = math.cos(a), math.sin(a); rings.append([bm.verts.new((x + nx * .0062 * math.cos(q * math.tau / 8), .0062 * math.sin(q * math.tau / 8), z + nz * .0062 * math.cos(q * math.tau / 8))) for q in range(8)])
    for i in range(n): [bm.faces.new((rings[i][q], rings[(i + 1) % n][q], rings[(i + 1) % n][(q + 1) % 8], rings[i][(q + 1) % 8])) for q in range(8)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, 'link', 'steel'); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; to.append(o)
link = loose('link', f)
def f(): to.append(ring(.022, .034, .012, (0, -.05, -.0), 'steel', .003, 28, (0, 90, 0))); c(.007, .04, (.006, -.018, 0), 'steel', (-90, 0, 0), 12); b((.09, .008, .09), (.006, 0, 0), 'steel', .004)
eyebolt = loose('eyebolt', f)
def f():
    b((.30, .1, .24), (0, 0, 0), 'pc', .012, 3); b((.24, .008, .16), (0, -.05, .025), 'screen', .004, 2); b((.24, .02, .035), (0, -.05, -.09), 'charcoal', .004); [c(.006, .008, (-.09 + i * .03, -.058, -.09), 'white' if i < 6 else 'red', (90, 0, 0), 12, .001) for i in range(7)]
    [b((.01, .02, .012), (x, .05, z), 'charcoal', .002) for x in (-.1, .1) for z in (-.09, .09)]; [b((.004, .06, .2), (.151, .01, 0), 'charcoal', .001) for i in range(1)]
computer = loose('computer', f)
def f(): c(.11, 7.6, (0, 0, 0), 'timber', n=14, ch=.02); b((1.7, .09, .1), (0, -.1, 7.1), 'timber', .01); [(c(.012, .1, (x, -.1, 7.14), 'steel', n=8), c(.035, .09, (x, -.1, 7.22), 'ceramic', n=14, ch=.01)) for x in (-.75, -.25, .25, .75)]; [b((.02, .16, .02), (0, s * .12, 1.8 + k * .35), 'steel', .002) for k in range(3) for s in (-1, 1)]; c(.17, .6, (.24, -.05, 6.0), 'motorgrey', n=24)
pole = loose('pole', f)
def f(): c(.07, 6.4, (0, 0, 0), 'charcoal', n=18); c(.1, 1.1, (0, 0, 0), 'charcoal', n=18, ch=.02); hose([(0, 0, 6.3), (0, -.05, 6.9), (0, -.6, 7.2), (0, -1.3, 7.2)], .035, 'charcoal'); b((.24, .62, .1), (0, -1.6, 7.18), 'charcoal', .03, 2); b((.18, .46, .02), (0, -1.6, 7.125), 'pane', .004)
lampost = loose('lampost', f)
# The van: we only ever see the window edge. Origin at the eye, street at -y... so +y here is the street.
def f():
    b((2.4, .075, .05), (0, .74, -.33), 'motorgrey', .02, 4); b((2.4, .02, .024), (0, .787, -.306), 'rubber', .008, 2); b((2.4, .016, .02), (0, .7, -.303), 'rubber', .007, 2); b((2.4, .1, .5), (0, .7, -.6), 'charcoal', .03, 3); b((2.4, .05, .012), (0, .742, -.302), 'motorgrey', .004, 2)
    b((.09, .12, 1.4), (-.86, .76, .1), 'charcoal', .035, 4, (0, -14, 0)); b((.016, .03, 1.4), (-.815, .8, .1), 'rubber', .006, 2, (0, -14, 0)); b((2.4, .12, .09), (0, .74, .47), 'charcoal', .035, 4); b((2.4, .03, .02), (0, .79, .42), 'rubber', .006, 2)
    for i in range(3): b((.19 - i * .006, .058, .005), (.0 + i * .002, .742, -.2935 + i * .0052), 'fabric', .002, 2, (0, 0, 2 * i - 2))
van = loose('van', f)

# Shade: what stands between the sun and the street ---------------------------------
U = Vector((0, 0, 1)).cross(SUN).normalized(); V = SUN.cross(U).normalized()
def uv(p): p = Vector(p); return (p.dot(U), p.dot(V))
def hull(pts):
    pts = sorted(set((round(x, 4), round(y, 4)) for x, y in pts)); out = []
    for seq in (pts, pts[::-1]):
        h = []
        for p in seq:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0: h.pop()
            h.append(p)
        out += h[:-1]
    return out
def corners(lo, hi): return [(x, y, z) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
gapA = hull([uv(p) for p in corners(PC - Vector((.2, .1, .17)), PC + Vector((.2, .08, .17)))])
gapB = hull([uv(p) for p in corners((CELL[0] - 7.4, CELL[1] - 2.4, 0), (CELL[0] + 6.6, CELL[1] + 3.7, 2.9))])
def clip(P, C):
    """What two outlines share, both convex and both anticlockwise."""
    for (ax, ay), (bx, by) in zip(C, C[1:] + C[:1]):
        side = lambda p: (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax); out = []
        for p, q in zip(P, P[1:] + P[:1]):
            a, d = side(p), side(q)
            if a >= 0: out.append(p)
            if a * d < 0: k = a / (a - d); out.append((p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k))
        P = out
    return P
gapB = clip(gapB, hull([uv((x, y, z)) for x in (P0 + .2, P1 - .2) for y in (-.3, .3) for z in (0, PH - .05)]))
FAR = 60.; edge = uv((40.2, 0, 0))[0]
u0 = uv((-60, 0, 0))[0]; frame = [(u0, -40), (edge, -40), (edge, 60), (u0, 60)]
def sheet(pts, holes, d, name, m='dark'):
    o = prism(pts, .05, (0, 0, 0), m, 0, 1, (0, 0, 0), name, holes); M = Matrix((U, V, SUN)).transposed().to_4x4(); M.translation = SUN * d; o.data.transform(M); return o
shade = sheet(frame, [gapA, gapB], FAR, 'shade')
def shaft(name, pts, s0, s1):
    bm = bmesh.new(); a, z = [[bm.verts.new(U * p + V * q + SUN * s) for p, q in pts] for s in (s0, s1)]
    for i in range(len(pts)): j = (i + 1) % len(pts); bm.faces.new((a[i], a[j], z[j], z[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = solid(bm, name, 'lampLow'); return o
shaftA = shaft('shaftA', gapA, PC.dot(SUN) + .02, PC.dot(SUN) + 9); shaftB = shaft('shaftB', gapB, Vector((CELL[0], CELL[1] + 1, 0)).dot(SUN), Vector((CELL[0], CELL[1], 0)).dot(SUN) + 9)
def flat(o, scale=1.):
    """Brick and slab pictures are laid on in real metres, by the way each face looks."""
    me = o.data; l = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap'); me.uv_layers.active = l; n = len(me.loops); co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vi = np.empty(n, 'i4'); me.loops.foreach_get('vertex_index', vi)
    nm = np.empty(len(me.polygons) * 3, 'f4'); me.polygons.foreach_get('normal', nm); nm = np.abs(nm.reshape(-1, 3)); tot = np.empty(len(me.polygons), 'i4'); me.polygons.foreach_get('loop_total', tot); k = np.repeat(nm.argmax(1), tot); p = co[vi]
    q = np.where((k == 0)[:, None], p[:, [1, 2]], np.where((k == 1)[:, None], p[:, [0, 2]], p[:, [0, 1]])); l.data.foreach_set('uv', (q * scale).astype('f4').ravel())
SHOPo, PLANTo, HALLo, STREETo = join(shop, 'shop'), join(plant, 'plant'), join(hall, 'hall'), join(street, 'street')
SKIP, TRUCK = join(skip, 'skip'), join(truck, 'truck'); PANES = join(glass, 'panes')
leafA = leaf('leafA', D1 - D0 + .04, DH + .1, 'shutter'); leafB = leaf('leafB', 10.7, PH + .1, 'shutterB', .14); leafC = leaf('leafC', 7.36, HH + .1, 'shutterC', .12)
fixed = [SHOPo, PLANTo, HALLo, STREETo]
[flat(o) for o in fixed]
loosebits = [plate, board, bell, crate, padlock, shackle, link, eyebolt, computer, pole, lampost, van, SKIP, TRUCK, leafA, leafB, leafC]
if __name__ == '__main__':
    sky(TMP + 'sky.hdr' if os.path.exists(TMP + 'sky.hdr') else None, 1., 0, (.42, .47, .54)) if 'look' in sys.argv or 'bake' in sys.argv else None
    if 'look' in sys.argv or 'bake' in sys.argv:
        road = box((130, 14, .2), (27, -13.6, -.22), 'asphalt', 0); ground = box((300, 200, .1), (27, 60, -.3), 'boxgreen', 0)
        glow('tube', 6, (1, .95, .85)); glow('bulb', 14, (1, .72, .42))
        s = bpy.data.lights.new('sun', 'SUN'); s.energy = 9; s.angle = math.radians(.8); s.color = (1, .74, .5); sun = bpy.data.objects.new('sun', s); bpy.context.collection.objects.link(sun); sun.rotation_euler = SUN.to_track_quat('Z', 'Y').to_euler()
        shade.visible_camera = False; shade.visible_diffuse = False; shade.visible_glossy = False
        for o in (shaftA, shaftB): o.hide_render = True
        PANES.visible_shadow = False; PANES.visible_diffuse = False
        to = []                                                                                                  # plain stand-ins for the cell while the light is worked out
        [b((2.4, 1.9, 2.3), (CELL[0] + x, CELL[1] + 2.4, 1.15), 'white', .05) for x in (1., -2.1, -5.2)]; b((12.4, .5, .2), (CELL[0], CELL[1], .1), 'yellow'); b((.3, .3, 1.6), (CELL[0] + .4, CELL[1], .9), 'yellow'); b((1.1, .9, 1.7), (CELL[0] + 5, CELL[1] + 1.8, .85), 'white')
        join(to, 'cellproxy')
        def put(o, at, rz=0):
            q = o.copy(); bpy.context.collection.objects.link(q); q.location = at; q.rotation_euler.z = math.radians(rz); return q
        cam = [put(computer, PC), put(SKIP, (-4.4, -2.3, 0), 4), put(TRUCK, (12.1, -3.4, 0), 0), put(crate, (4.9, -1.2, 0), 12), put(board, (6.0, -1.5, 0), -10)]
        [put(pole, (x, -7.2, 0)) for x in (-9, 9.5, 40)]; [put(lampost, (x, -7.3, 0)) for x in (-15, 31, 69)]
        for o in loosebits: o.hide_render = True
        for q in cam: q.hide_render = False
        for q in bpy.context.scene.objects:
            if q.name.startswith(('pole.', 'lampost.')): q.hide_render = False
    if 'look' in sys.argv:
        for i, (at, look, lens) in enumerate((((1.4, -19, 1.7), (1.4, 0, 3.), 28), ((23.6, -19, 1.7), (23.6, 0, 3.), 28), ((56.6, -19, 1.7), (56.6, 0, 3.), 28), ((26, -52, 26), (28, 0, 0), 28))): shot(TMP + f'look{i}.png', at, look, lens, (960, 540), 20, exposure=-.3)
    elif 'bake' in sys.argv:
        px = {}
        for o in fixed: px[o.name] = lightmap(o, OUT + f'/doors-{o.name}.webp', 1024, int(os.environ.get('SAMPLES', '96')), margin=4); print('baked', o.name, flush=True)
        for o in bpy.context.scene.objects:
            if o.type == 'LIGHT': continue
        w = bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength']; w.default_value = 0; glow('tube', 0); glow('bulb', 0)
        for o in fixed: # The sun's own light is left out, because the page moves shutters in it.
            img = bpy.data.images.new('sunonly', 1024, 1024, float_buffer=True, alpha=False)
            for sl in o.material_slots: nt = sl.material.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n
            k = bpy.context.scene.render.bake; k.use_pass_direct = True; k.use_pass_indirect = False; bpy.context.scene.cycles.samples = 24
            for q in bpy.context.selected_objects: q.select_set(False)
            o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='DIFFUSE')
            d = np.empty(1024 * 1024 * 4, 'f4'); img.pixels.foreach_get(d); left = np.clip(px[o.name] - d.reshape(1024, 1024, 4)[::-1, :, :3], 0, None); print('light', o.name, left.mean(), np.percentile(left, 99), flush=True); save_light(left, OUT + f'/doors-{o.name}.webp')
    if 'look' not in sys.argv:
        for o in loosebits: o.hide_render = False
        if 'bake' not in sys.argv: [o.data.uv_layers.new(name='light') for o in fixed]
        export(OUT + '/doors.glb', fixed + [PANES, shade, shaftA, shaftB] + loosebits)
        if os.environ.get('GLTFPACK'): # A quarter of the size, same shapes: npm i gltfpack
            import subprocess; g = OUT + '/doors.glb'; os.replace(g, g + '.raw'); os.replace(g + '.raw', TMP + 'raw.glb'); subprocess.run([os.environ['GLTFPACK'], '-i', TMP + 'raw.glb', '-o', g, '-cc', '-kn', '-km', '-kv', '-vpf', '-vtf'], check=True)
