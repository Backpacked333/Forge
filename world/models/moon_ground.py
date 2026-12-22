"""The Moon's ground, with the Sun already worked out.

The Sun never moves in this scene, so each patch stores three things: how
squarely the light lands, how far above or below the edge of a shadow the dust
sits (which keeps shadow edges sharp at any distance), and how open it is to the
sky. Real scanned prints and dust come from Poly Haven (CC0), see
CREDITS-moon.md. python moon_ground.py <folder with the scans>
Metres; x right, z towards the camera, y up."""
import sys, json, math, os
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
Image.MAX_IMAGE_PIXELS = None
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); rng = np.random.default_rng(11)
quick = 'quick' in sys.argv
EL = math.radians(11.5); AZ = (-.80, .60)                     # the Sun: height, and where it stands (x, z)
TAN = math.tan(EL); SUN = np.array([AZ[0] * math.cos(EL), math.sin(EL), AZ[1] * math.cos(EL)])
R0, R1, SPAN = 6.5, 9000., math.radians(120)

def scan(name, cut=None):
    a = np.asarray(Image.open(f'{SRC}/{name}.png')).astype('f4') / 65535
    return a if cut is None else a[cut]
def tile(a, x, z, size, rot=0., off=(0, 0)):
    c, s = math.cos(rot), math.sin(rot); u = (c * x - s * z) / size + off[0]; v = (s * x + c * z) / size + off[1]
    return map_coordinates(a, [(v % 1) * a.shape[0], (u % 1) * a.shape[1]], order=1, mode='grid-wrap')
def spectrum(n, beta, seed):
    r = np.random.default_rng(seed); f = np.fft.fftfreq(n); k = np.hypot(*np.meshgrid(f, f)); k[0, 0] = 1
    a = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) * k ** (-beta / 2)).real; a -= a.mean(); return (a / a.std()).astype('f4')
soft, rough = spectrum(1024, 3.4, 1), spectrum(1024, 2.6, 2)
d03 = scan('moon_03'); d03 = (gaussian_filter(d03, 4.5, mode='wrap') - gaussian_filter(d03, 260, mode='wrap')); d03 /= d03.std()

# Craters: many small, few large, most of them old and worn down. -----------
def craters(n, lo, hi, reach, seed, inner=0.):
    r = np.random.default_rng(seed); D = lo * (1 - r.random(n) * (1 - (lo / hi) ** 1.9)) ** (-1 / 1.9)
    q = np.sqrt(inner ** 2 + r.random(n) * (reach ** 2 - inner ** 2)); a = r.random(n) * math.tau
    return np.stack([q * np.cos(a), q * np.sin(a), D / 2, r.random(n) ** .42], 1)
def bowl(q, age):       # q: distance over radius, age 0 fresh to 1 worn
    deep = .36 * (1 - .8 * age); w = 1 + age * .5
    return np.where(q < 1, deep * (q ** 2 - 1) + .07 * (1 - .75 * age) * q ** 4, .07 * (1 - .75 * age) * np.maximum(q, 1e-3) ** (-3.2 / w)) * np.clip((2.4 - q) / 1.2, 0, 1)
pits = np.concatenate([craters(420, .12, 1.0, 9, 3), craters(1300, .5, 6, 60, 4), craters(1500, 3, 60, 500, 5, 9), craters(1100, 24, 420, 4200, 6, 130), craters(260, 150, 1500, 9000, 7, 900)])
BASE = [(-2.35, -1.7, 2.3), (1.5, .35, 1.5), (-.2, 1.2, 1.2)]       # keep the work area flat
pits = np.array([p for p in pits if p[2] < .3 and all(math.hypot(p[0] - a, p[1] - b) > r * .8 + p[2] * 1.5 for a, b, r in BASE) or all(math.hypot(p[0] - a, p[1] - b) > r + p[2] * 2.2 for a, b, r in BASE)])
# Hills: direction from the camera (degrees, 0 is straight ahead), distance, height, width.
hills = [(-34, 5200, 640, 1500), (-19, 7000, 900, 1700), (-52, 4600, 520, 1300), (-6, 7900, 520, 1500), (9, 7600, 400, 1700), (24, 5600, 560, 1500), (38, 6700, 830, 1900), (58, 4700, 470, 1200), (75, 6000, 700, 1500), (-75, 6000, 700, 1600), (95, 5200, 520, 1500), (-98, 5200, 520, 1500), (16, 2600, 110, 700), (-27, 2300, 120, 600), (2, 3400, 120, 900)]
hills = [(r * math.sin(math.radians(a)), -r * math.cos(math.radians(a)), h, w) for a, r, h, w in hills]
def big(x, z):
    r2 = x * x + z * z; r = np.sqrt(r2); y = -r2 / 2 / 1737400                          # the Moon itself
    y = y - 5.5 * (1 - np.exp(-(r / 85) ** 2)) + 1.1 * tile(soft, x, z, 700) * np.clip(r / 220, 0, 1) + 9 * tile(soft, x, z, 5200, .7) * np.clip(r / 1500, 0, 1) ** 1.3
    for a, b, h, w in hills:
        q = np.hypot(x - a, z - b) / w; y = y + h * np.exp(-q ** 2 * 1.4) * (1 + .13 * tile(soft, x, z, 3100, .3) + .012 * tile(rough, x, z, 1900))
    return y
def fine(x, z):
    r = np.hypot(x, z); k = np.exp(-(r / 60) ** 2); flat = np.ones_like(x)
    for a, b, q in BASE: flat *= 1 - .75 * np.exp(-((x - a) ** 2 + (z - b) ** 2) / q ** 2)
    return k * (.0052 * flat * tile(d03, x, z, 3.2, .35) + .012 * flat * tile(soft, x, z, 9)) + .02 * np.clip(r / 25, 0, 1) * tile(rough, x, z, 26)

# Where the rover came from, and where people walked before they left. ------
def path(pts, n=1400):
    P = np.array(pts, float); t = np.linspace(0, len(P) - 1, n); i = np.clip(t.astype(int), 0, len(P) - 2); f = (t - i)[:, None]; g = lambda k: P[np.clip(k, 0, len(P) - 1)]
    a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
came = path([(60, -150), (34, -70), (17, -30), (9.2, -13), (5.4, -5.6), (3.4, -1.9), (2.15, -.35), (1.5, .35)])
older = path([(-40, -120), (-16, -52), (-4.6, -21), (.6, -9.5), (1.0, -4.2), (.35, -1.6), (-.9, .9), (-3.6, 3.4), (-8, 6)])
def wheels(x, z, line, depth, gauge=.62, w=.105, pitch=.052):
    """Two wheel marks: a pressed groove, bars across it, a soft lip each side."""
    y = np.zeros_like(x); seg = np.hypot(*np.diff(line, axis=0).T); run = np.concatenate([[0], np.cumsum(seg)]); near = (x > line[:, 0].min() - 2) & (x < line[:, 0].max() + 2) & (z > line[:, 1].min() - 2) & (z < line[:, 1].max() + 2)
    idx = np.nonzero(near.ravel())[0]; X, Z = x.ravel()[idx], z.ravel()[idx]
    from scipy.spatial import cKDTree
    _, k = cKDTree(line).query(np.stack([X, Z], 1), workers=2); k = np.clip(k, 1, len(line) - 2); d = line[k + 1] - line[k - 1]; d /= np.hypot(*d.T)[:, None]; e = np.stack([X, Z], 1) - line[k]
    s = run[k] + (e * d).sum(1); t = d[:, 0] * e[:, 1] - d[:, 1] * e[:, 0]; out = np.zeros(len(X)); end = np.clip((run[-1] + .06 - s) / .05, 0, 1) * (s > .05)
    for side in (-1, 1):
        o = t - side * gauge; q = np.abs(o); inside = np.clip((w - q) / .012, 0, 1); bars = map_coordinates(tread, [(s / w * 215) % tread.shape[0], 1123 + o / w * 215], order=1, mode='grid-wrap')
        out += end * (inside * (-depth + bars * depth * .5) + depth * .45 * np.exp(-((q - w - .018) / .022) ** 2) * (1 + .4 * np.sin(s * 23 + side)))
    y.ravel()[idx] = out; return y
tread = scan('moon_track_01'); tread = gaussian_filter(tread, 5, mode='wrap'); tread = (tread - tread[:, 940:1300].mean()) / tread[:, 940:1300].std()
fp = scan('moon_footprints_02'); fp = fp - gaussian_filter(fp, 180, mode='wrap'); sc = 3.1 / 4096
prints = []                                                    # cut each print out of the scan with a soft edge
def lift(cx, cy, turn):                                       # centre in scan pixels, its direction in degrees
    n = 560; g = np.arange(n) - n / 2; u, v = np.meshgrid(g, g); c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    a = map_coordinates(fp, [cy + v * c - u * s, cx + u * c + v * s], order=1, mode='grid-wrap'); m = np.clip(1.25 - np.hypot(u / 150, v / 262) ** 4, 0, 1); return (a - np.median(a[m > .9])) * m
if os.path.exists(f'{SRC}/prints.json'):
    for q in json.load(open(f'{SRC}/prints.json')): prints.append(lift(*q))
def walk(x, z, line, stride=.62, start=.1, seed=0):
    r = np.random.default_rng(seed); y = np.zeros_like(x); seg = np.hypot(*np.diff(line, axis=0).T); run = np.concatenate([[0], np.cumsum(seg)]); side = 1
    for s in np.arange(start, run[-1], stride):
        k = min(np.searchsorted(run, s), len(line) - 2); d = line[k + 1] - line[k]; d = d / np.hypot(*d); a = math.atan2(d[0], -d[1]) + r.normal(0, .09) + side * .1; side = -side
        cx, cz = line[k] + side * .12 * np.array([-d[1], d[0]]) + r.normal(0, .025, 2); st = prints[r.integers(len(prints))]; size = 560 * sc
        c, q = math.cos(a), math.sin(a); u = (c * (x - cx) + q * (z - cz)) / size + .5; v = (-q * (x - cx) + c * (z - cz)) / size + .5
        i = (u > 0) & (u < 1) & (v > 0) & (v < 1)
        if side > 0: u = 1 - u
        if i.any(): y[i] += map_coordinates(st, [v[i] * 559, u[i] * 559], order=1) * PRESS
    return y
PRESS = .21
trails = [path([(-1.55, .35), (-.7, 1.1), (.1, 1.7), (.7, 1.75), (1.05, 1.45)]), path([(-1.7, .5), (-1.1, 1.9), (-.2, 3.0), (1.0, 4.3), (2.8, 6.2)]), path([(1.2, 1.5), (.2, 2.4), (-1.1, 2.7), (-2.2, 2.2), (-2.2, .9)]), path([(-1.3, .3), (-.2, .55), (.6, 1.1), (1.9, 1.7), (2.6, 1.0)]), path([(-3.2, .6), (-3.9, 1.9), (-3.2, 3.6), (-1.2, 5.6)])]

# Stones: the shape of real ones, seen from above. --------------------------
rocks = json.load(open(f'{SRC}/rocks.json')) if os.path.exists(f'{SRC}/rocks.json') else []; tops = [np.load(f'{SRC}/rock{i}.npy') for i in range(4)] if rocks else []
def stones(x, z, few):
    y = np.full_like(x, -9.)
    for kind, cx, cz, size, turn, sink in rocks:
        if size < few(math.hypot(cx, cz)): continue
        c, s = math.cos(turn), math.sin(turn); i = np.nonzero((np.abs(x - cx) < size) & (np.abs(z - cz) < size))
        if not len(i[0]): continue
        dx, dz = x[i] - cx, z[i] - cz; u, v = c * dx - s * dz, s * dx + c * dz; t = tops[kind]; n = t.shape[0]
        h = map_coordinates(t, [(v / size / 1.2 + .5) * n, (u / size / 1.2 + .5) * n], order=1, mode='constant', cval=-9.); y[i] = np.maximum(y[i], (h - sink) * size)
    return y

def level(mu): return np.clip(mu / .8, 0, 1) ** .5              # square root, so dim ground keeps its steps
def save(a, name, q=82): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')).save(f'{OUT}/{name}.webp', quality=q, method=6); print(name, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
def sweep(h, cell, wrap=False, extra=None):
    """Height of the shadow over each point: walk away from the Sun, column by column."""
    # The Sun is mostly along x, so step in x and slide in z.
    n = h.shape[1]; top = h if extra is None else np.maximum(h, h + extra); sh = np.full_like(h, -1e3); slope = -AZ[1] / -AZ[0]; d = cell / abs(AZ[0]); shift = slope * 1.; rows = np.arange(h.shape[0], dtype='f4')
    order = range(1, n * (2 if wrap else 1))
    prev = np.full(h.shape[0], -1e3, 'f4')
    for i in order:
        a = np.maximum(prev, top[:, (i - 1) % n]); q = rows - AZ[1] / AZ[0] * 1.; j = np.floor(q).astype(int); f = q - j
        g = a[(j % len(a)) if wrap else np.clip(j, 0, len(a) - 1)] * (1 - f) + a[((j + 1) % len(a)) if wrap else np.clip(j + 1, 0, len(a) - 1)] * f
        prev = g - d * TAN; sh[:, i % n] = prev
    return sh
def slopes(h, cell, wrap=False):
    if wrap: gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 / cell; gz = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 / cell
    else: gz, gx = np.gradient(h, cell)
    n = 1 / np.sqrt(1 + gx * gx + gz * gz); return gx, gz, n
def facing(gx, gz, n): return np.clip((-gx * SUN[0] + SUN[1] - gz * SUN[2]) * n, 0, 1)

if __name__ == '__main__':
    what = [a for a in sys.argv[2:] if a != 'quick'] or ['near', 'far', 'grit', 'mesh']
    if 'near' in what:
        n = 2048 if quick else 4096; half = 6.6; g = (np.arange(n) + .5) / n * 2 * half - half; x, z = np.meshgrid(g, g); x, z = x.astype('f4'), z.astype('f4'); cell = 2 * half / n
        h = big(x, z) + fine(x, z) + wheels(x, z, came, .013) + wheels(x, z, older, .010)
        for a, b, r, age in pits:
            if math.hypot(a, b) > 9 + 2.4 * r: continue
            i = np.nonzero((np.abs(g - a) < 2.4 * r))[0]; j = np.nonzero((np.abs(g - b) < 2.4 * r))[0]
            if len(i) and len(j): s = np.s_[j[0]:j[-1] + 1, i[0]:i[-1] + 1]; h[s] += r * bowl(np.hypot(x[s] - a, z[s] - b) / r, age)
        # Loose dust carries its own small lumps, less where something has pressed it.
        for k, t in enumerate(trails): h += walk(x, z, t, seed=k)
        rock = stones(x, z, lambda r: 0); up = np.where(rock > -5, np.maximum(rock, 0), 0)
        gx, gz, nn = slopes(h, cell); mu = facing(gx, gz, nn); sh = sweep(h, cell, extra=up); D = (h - sh) / (cell * 2.2)
        cav = np.clip(.5 + (h - gaussian_filter(h, .035 / cell)) / .02 + .6 * (h - gaussian_filter(h, .12 / cell)) / .05 - .55 * np.clip(gaussian_filter(up, .05 / cell) / .05, 0, 1), 0, 1)
        dn = lambda a: a.reshape(a.shape[0] // 2, 2, -1, 2).mean((1, 3)) if not quick else a
        save(level(dn(mu)), 'moon-near-sun', 62); save(dn(np.clip(D / 2 * .5 + .5, 0, 1)), 'moon-near-edge', 64); save(gaussian_filter(cav, 4)[::8, ::8], 'moon-near-open', 70)
    if 'far' in what:
        nu, nv = (2048, 512) if quick else (4096, 1024); lr = math.log(R1 / R0); full = nu * 3 // 2                  # 360 degrees, so shadows can come from outside the picture
        az = (np.arange(full) + .5) / full * math.tau - SPAN; rr = R0 * np.exp((np.arange(nv) + .5) / nv * lr); a, r = np.meshgrid(az, rr); x, z = (r * np.sin(a)).astype('f4'), (-r * np.cos(a)).astype('f4')
        h = big(x, z) + fine(x, z) + wheels(x, z, came, .02) + wheels(x, z, older, .018)
        for cx, cz, q, age in pits:
            d = math.hypot(cx, cz); R = 2.4 * q
            if d + R < R0 or q / max(d, R0) < .004: continue
            lo = max(R0, d - R); j0, j1 = int(math.log(lo / R0) / lr * nv), min(nv, int(math.log(max(R0, d + R) / R0) / lr * nv) + 2); wide = math.pi if d < R * 1.02 else math.asin(min(1, R / d)); c0 = (math.atan2(cx, -cz) + SPAN) / math.tau * full; w = int(wide / math.tau * full) + 2; i = np.arange(int(c0) - w, int(c0) + w + 1) % full if w < full // 2 else np.arange(full)
            s = np.ix_(np.arange(j0, j1), i); h[s] += q * bowl(np.hypot(x[s] - cx, z[s] - cz) / q, age)
        up = np.maximum(stones(x, z, lambda r: r * .004), 0); top = h + up
        # Slopes in the round: along the ground outwards, and across.
        dr = np.gradient(h, axis=0) / (np.gradient(rr)[:, None]); da = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 / (r * math.tau / full); gx = dr * np.sin(a) + da * np.cos(a); gz = -dr * np.cos(a) + da * np.sin(a); nn = 1 / np.sqrt(1 + gx * gx + gz * gz); mu = facing(gx, gz, nn)
        sh = np.full_like(h, -1e5); t = r * .004 + .01
        for k in range(110):
            px, pz = x + AZ[0] * t, z + AZ[1] * t; q = np.hypot(px, pz); u = (np.arctan2(px, -pz) + SPAN) / math.tau * full - .5; v = np.log(np.maximum(q, R0) / R0) / lr * nv - .5
            s = map_coordinates(top, [np.clip(v, 0, nv - 1), u % full], order=1, mode='grid-wrap'); np.maximum(sh, s - t * TAN, out=sh); t = t * 1.09 + r * .0015
        D = (h - sh) / (r * .0035)
        c = np.s_[:, :nu]; save(level(mu[c]), 'moon-far-sun', 60); save(np.clip(D[c] / 2 * .5 + .5, 0, 1), 'moon-far-edge', 62)
    if 'grit' in what:
        n = 1024; a = scan('moon_dusted_05'); a = a.reshape(1024, 2, 1024, 2).mean((1, 3)); a = a - gaussian_filter(a, 90, mode='wrap'); a /= a.std(); cell = 1 / n; h = a * .00088     # a patch one unit wide
        gx, gz, nn = slopes(h, cell, True); mu = facing(gx, gz, nn); D = (h - sweep(h, cell, True)) / (cell * 1.6); print('grit in shadow', (D < 0).mean(), 'mu', mu.mean(), math.sin(EL))
        save(level(mu), 'moon-grit-sun', 64); save(np.clip(D / 2 * .5 + .5, 0, 1), 'moon-grit-edge', 60)
    if 'mesh' in what:
        # Heights only: the page knows where each point stands. Near: rings by spokes. Far: rows by columns.
        rings, spokes = 80, 256; q = R0 * np.linspace(0, 1, rings); a = np.arange(spokes) / spokes * math.tau; A, Q = np.meshgrid(a, q); x, z = Q * np.sin(A), -Q * np.cos(A)
        def low(x, z, keep):
            h = big(x, z) + fine(x, z)
            for cx, cz, r, age in pits:
                if r < keep(math.hypot(cx, cz)): continue
                i = np.hypot(x - cx, z - cz) < 2.4 * r; h[i] += r * bowl(np.hypot(x[i] - cx, z[i] - cz) / r, age)
            return h
        near = low(x, z, lambda d: .12); rows, cols = 110, 720; a = np.linspace(-SPAN, SPAN, cols); r = R0 * np.exp(np.linspace(0, 1, rows) * math.log(R1 / R0)); A, Q = np.meshgrid(a, r); far = low(Q * np.sin(A), -Q * np.cos(A), lambda d: max(.12, d * .012))
        np.concatenate([near.ravel(), far.ravel()]).astype('<f4').tofile(f'{OUT}/moon-ground.bin')
        json.dump(dict(R0=R0, R1=R1, span=SPAN, rings=rings, spokes=spokes, rows=rows, cols=cols, half=6.6, sun=[float(v) for v in SUN], rocks=[[k, round(x, 3), round(z, 3), round(s, 3), round(t, 2), round(q, 2), round(float(big(np.array([x]), np.array([z]))[0] + fine(np.array([x]), np.array([z]))[0]), 3)] for k, x, z, s, t, q in rocks]), open(f'{OUT}/moon-ground.json', 'w'), separators=(',', ':'))
