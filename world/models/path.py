"""The tool path for BM-110, worked out from the part's own height map.

Each pocket or step is a region that must come down to a depth. The cutter's
centre may go anywhere that keeps its edge inside the region, so the passes are
contours of the distance to the region's wall, from the middle outward.
Then the same path is machined on paper and compared with the CAD part.
Units are millimetres; z = 0 is the bottom of the finished part."""
import json, math, sys
import numpy as np
from scipy import ndimage as nd
from skimage import measure
src, out = sys.argv[1], sys.argv[2]
P = .1; Z = np.load(src); H0, W0 = Z.shape
# Pad the CAD map out to the blank: 116 x 92, 1 mm to face off, a strip below to hold.
mx, my = 30 + 90, 30 + 90; big = np.full((H0 + 2 * my, W0 + 2 * mx), -9.); big[my:-my, mx:-mx] = Z
ny, nx = big.shape; X = (np.arange(nx) + .5) * P - 55 - mx * P; Y = (np.arange(ny) + .5) * P - 43 - my * P; XX, YY = np.meshgrid(X, Y)
FLOOR = -.4                                     # the skin left between part and strip
want = np.where(big < 0, FLOOR, big); inside_part = nd.binary_fill_holes(big > -.5)
blank = (abs(XX) <= 58) & (abs(YY) <= 46); RR = np.hypot(XX, YY)
ops = []
TOOLS = {'face': dict(r=24.5), 'rough': dict(r=5), 'fine': dict(r=2), 'drill8': dict(r=4.2), 'drill5': dict(r=2.5), 'groove': dict(r=.7), 'chamfer': dict(r=1.5, tip=.2), 'corner': dict(r=5, tip=4.3)}

def loops(region, r, step, stock=0., inward=True):
    """Centre lines that clear a region with a cutter of radius r."""
    d = nd.distance_transform_edt(region) * P - .5 * P; lines = []
    top = d.max(); lev = r + stock
    if top < lev - .06: return []
    levels = [lev]
    while levels[-1] + step < top - .02: levels.append(levels[-1] + step)
    for L in (levels[::-1] if inward else levels):
        L = min(L, top - .03)
        for c in measure.find_contours(d, L):
            if len(c) < 8: continue
            q = np.c_[np.interp(c[:, 1], np.arange(nx), X), np.interp(c[:, 0], np.arange(ny), Y)]
            keep = measure.approximate_polygon(q, .006); lines.append(keep)
    return lines

def add(op, tool, note, lines, z, feed, rpm, top=None):
    ops.append(dict(op=op, tool=tool, note=note, z=z, feed=feed, rpm=rpm, lines=[np.round(l, 3) for l in lines], top=top))

# 1. Face the top.
add('Face the top', 'face', '49 mm face mill', [np.array([[-86, y], [86, y]]) if i % 2 == 0 else np.array([[86, y], [-86, y]]) for i, y in enumerate((-27, 0, 27))], 28., 2600, 9000)
# 2. Bring the plate down around the boss, in steps, wide passes then close ones.
def around(r_in, step=3.2, stock=0.):
    # Rings around the boss, coming in from outside the blank.
    lines = []; R = 76.
    rads = []
    while R > r_in + 5 + stock + 1e-6: rads.append(R); R -= step
    rads.append(r_in + 5 + stock)
    for R in rads:
        a = np.linspace(0, math.tau, max(60, int(R * 5)) + 1); q = np.c_[R * np.cos(a), R * np.sin(a)]; ok = (abs(q[:, 0]) < 63.5) & (abs(q[:, 1]) < 51.5)
        if ok.all(): lines.append(q); continue
        k = np.flatnonzero(np.diff(ok.astype(int))); seg = np.split(np.arange(len(q)), k + 1); seg = [s for s in seg if ok[s[0]]]
        if len(seg) > 1 and ok[0] and ok[-1]: seg = [np.r_[seg[-1], seg[0][1:]]] + seg[1:-1]
        lines += [q[s] for s in seg if len(s) > 4]
    return lines
add('Clear around the boss', 'rough', '10 mm cutter, 7 mm deep', around(30), 21., 3200, 11400)
add('Clear around the boss', 'rough', '10 mm cutter, 7 mm deep', around(30), 14., 3200, 11400)
# 3. Steps on the boss and its outside wall.
circ = lambda r, n=260, a0=0: np.c_[r * np.cos(np.linspace(a0, a0 + math.tau, n + 1)), r * np.sin(np.linspace(a0, a0 + math.tau, n + 1))]
add('Shape the boss', 'corner', '10 mm cutter, 0.7 mm corner', [circ(27 + 5)], 18., 2400, 11400)
# 4. The middle: through bore, then the seat, left 0.2 mm small.
spiral = lambda rmax, r0=1., st=2.6: [np.concatenate([np.array([[(r0 + st * a / math.tau) * math.cos(a), (r0 + st * a / math.tau) * math.sin(a)] for a in np.linspace(0, (rmax - r0) / st * math.tau, int((rmax - r0) / st * 90) + 2)])]), circ(rmax, 220, (rmax - r0) / st * math.tau)]
for z in (21., 16.): add('Open the middle', 'rough', 'Spiral out', spiral(21 - 5 - .2), z, 3000, 11400)
for z in (8., FLOOR): add('Open the middle', 'rough', 'Spiral out', spiral(17 - 5), z, 3000, 11400)
# 5. Outside profile, in two steps down to the strip.
d_out = nd.distance_transform_edt(~inside_part) * P - .5 * P
def outline(r):
    c = max(measure.find_contours(d_out, r), key=len); return measure.approximate_polygon(np.c_[np.interp(c[:, 1], np.arange(nx), X), np.interp(c[:, 0], np.arange(ny), Y)], .006)
CORNERS = [[sx * 60, sy * 36, sx * 60, sy * 48, sx * 48, sy * 48] for sx in (-1, 1) for sy in (-1, 1)]  # square corners the round path leaves behind
for z in (7., FLOOR): add('Cut the outside', 'rough', 'All the way round', [outline(5.)] + CORNERS, z, 2800, 11400)
# 6. Pockets with the smaller cutter.
lab, n = nd.label((abs(want - 4) < .01)); 
pockets = sorted([lab == i for i in range(1, n + 1) if (lab == i).sum() > 400], key=lambda m: (YY[m].mean() > 5, XX[m].mean()))
for m in pockets:
    for z in (10.6, 7.3, 4.): add('Clear the pockets', 'fine', '4 mm cutter', loops(m, 2., 1.5), z, 1500, 16000)
# 7. Holes.
for tool, r, pts in (('drill8', 4.2, [(41, 29), (41, -29), (-41, -29), (-41, 29)]), ('drill5', 2.5, [(49, 0), (-49, 0)])):
    for x, y in pts: ops.append(dict(op='Drill the holes', tool=tool, note='', z=FLOOR, feed=900, rpm=7000, plunge=1, lines=[np.array([[x, y], [x, y]])], top=None))
for x, y in [(41, 29), (41, -29), (-41, -29), (-41, 29)]: add('Sink the bolt heads', 'fine', '4 mm cutter', [np.c_[circ(3.2, 60) + (x, y)], np.c_[circ(5.2, 90) + (x, y)]], 6., 1500, 16000)
# 8. Groove, edges, and last the seat, because everything before it can move the part.
add('Cut the groove', 'groove', '1.4 mm cutter', [circ(24., 300)], 26.9, 500, 18000)
def edge(line, top, size, side): ops.append(dict(op='Break the edges', tool='chamfer', note='45 degrees', z=top - size - .3, feed=2000, rpm=14000, lines=[np.round(line, 3)], top=None))
edge(outline(.2 - .55 + .55 + .3), 14, .55, 1)
for r, top, s in ((30., 18, .7), (27., 28, .7)): edge(circ(r - s + s + .3 + .2), top, s, 1)
edge(circ(21 - .3 - .2), 28, .7, -1)
for m in pockets:
    l = loops(m, .5, 99); 
    for q in l[:1]: edge(q, 14, .55, -1)
for x, y in [(41, 29), (41, -29), (-41, -29), (-41, 29)]: edge(circ(7.25 - .5, 90) + (x, y), 14, .55, -1)
for x, y in [(49, 0), (-49, 0)]: edge(circ(2.5 - .5, 60) + (x, y), 14, .5, -1)
add('Finish the seat', 'rough', 'The cut that matters', [circ(16., 300)], 16., 900, 11400)

# Machine it on paper and compare.
stock = np.where(blank, 29., -9.)
def sweep(line, z, tool, plunge=False):
    t = TOOLS[tool]; r = t['r']; tip = t.get('tip', r)
    for (x0, y0), (x1, y1) in zip(line, line[1:]):
        i0, i1 = np.searchsorted(X, [min(x0, x1) - r - .2, max(x0, x1) + r + .2]); j0, j1 = np.searchsorted(Y, [min(y0, y1) - r - .2, max(y0, y1) + r + .2])
        if i0 >= i1 or j0 >= j1: continue
        xx, yy = XX[j0:j1, i0:i1], YY[j0:j1, i0:i1]; dx, dy = x1 - x0, y1 - y0; L = dx * dx + dy * dy
        u = np.clip(((xx - x0) * dx + (yy - y0) * dy) / L, 0, 1) if L > 1e-12 else 0; dd = np.hypot(xx - x0 - u * dx, yy - y0 - u * dy)
        h = np.where(dd <= r + 1e-6, z + np.maximum(0, dd - tip), 99.); s = stock[j0:j1, i0:i1]; np.minimum(s, np.where(s > -8, h, 99.), out=s)
for o in ops:
    for l in o['lines']: sweep(l, o['z'], o['tool'])
part = inside_part; err = stock - want
flat = part & (nd.maximum_filter(big, 7) - nd.minimum_filter(big, 7) < .05)
print('ops', len(ops), 'points', sum(len(l) for o in ops for l in o['lines']))
print('flats within', np.abs(err[flat]).max().round(3), 'mm;', 'left over 0.1 mm on', round(100 * (err[part] > .1).mean(), 2), '%, gouged on', round(100 * (err[part] < -.1).mean(), 2), '% of the part')
length = sum(np.hypot(*np.diff(l, axis=0).T).sum() / o['feed'] for o in ops for l in o['lines']); print('cutting minutes', round(length, 1))
json.dump([dict(op=o['op'], tool=o['tool'], note=o['note'], z=o['z'], feed=o['feed'], rpm=o['rpm'], lines=[[round(float(v), 2) for p in l for v in p] for l in o['lines']]) for o in ops], open(out, 'w'), separators=(',', ':'))
if len(sys.argv) > 3:
    from PIL import Image
    e = np.zeros((ny, nx, 3), 'u1'); e[..., 1] = np.clip((stock + 1) / 29 * 200, 0, 255); e[..., 0] = np.clip(err * 255 * part, 0, 255); e[..., 2] = np.clip(-err * 255 * part, 0, 255); Image.fromarray(e[::-1]).save(sys.argv[3])
