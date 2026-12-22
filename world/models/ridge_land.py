"""The ridge, its valley and fields: heights and ground cover, made from noise.
A long hill with a steep wooded side to the east and a gentle back to the west.
x is east, z is south, metres. Writes ridge-land.bin (heights) and ridge-land.webp (cover)."""
import sys, os, json, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); rng = np.random.default_rng(11)
lattice = rng.random((9, 257, 257))
def noise(x, z, k=0):
    x, z = x + 1000.3 * (k + 1), z + 731.7 * (k + 1); i, j = np.floor(x).astype(int), np.floor(z).astype(int); u, v = x - i, z - j; u, v = u * u * u * (u * (u * 6 - 15) + 10), v * v * v * (v * (v * 6 - 15) + 10); L = lattice[k % 9]
    a, b, c, d = L[j % 257, i % 257], L[j % 257, (i + 1) % 257], L[(j + 1) % 257, i % 257], L[(j + 1) % 257, (i + 1) % 257]; return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v - .5
def fbm(x, z, o=5, k=0, g=.5): return sum(g ** i * noise(x * 2.03 ** i, z * 2.03 ** i, k + i) for i in range(o))
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def crest(z): return 62 * np.sin(z / 640 + .5) - 30 + 90 * noise(z / 700, 0 * z, 3) + 26 * noise(z / 190, 0 * z + 1, 3)
def top(z): return 176 + 26 * noise(z / 700, 0 * z + 9, 4) + 9 * noise(z / 210, 0 * z + 4, 5)
def river(z): return 760 + 120 * np.sin(z / 420) + 160 * noise(z / 600, 0 * z + 2, 6)
def height(x, z):
    d = x - crest(z); wob = 150 * fbm(x / 520, z / 330, 4, 1); H = top(z)
    # West: long back slope, rolling. East: the steep side, cut by small valleys.
    west = H - 2.2 * np.sqrt(1 + (np.minimum(d, 0) / 30) ** 2) - .062 * np.maximum(-d - 60, 0) + 34 * fbm(x / 760, z / 760, 5, 2) * ss(60, 700, -d); west = np.maximum(west, 58 + 30 * fbm(x / 900, z / 900, 5, 2) + 40 * ss(2600, 9000, -d))
    t = np.clip((d + wob * ss(20, 200, d)) / (470 + 150 * noise(z / 460, 0 * z + 6, 2)), 0, 1.6); fall = 1 - np.clip(t, 0, 1); shape = fall ** 1.25 * (1 - .32 * np.sin(np.clip(t, 0, 1) * np.pi)); cut = (1 - np.abs(2 * noise(z / 150 + 1.1 * noise(x / 190, z / 190, 6), x / 900, 7))) ** 2 * 24 * np.sin(np.clip(t * 1.05, 0, 1) * np.pi)
    low = 9 + 7 * fbm(x / 500, z / 500, 4, 0) + 5 * ss(300, 0, np.abs(x - river(z))) * -1; far = 150 * ss(1750, 3600, x + 500 * fbm(x / 1400, z / 1400, 4, 5)) * (1 + 1.1 * fbm(x / 1700, z / 1700, 5, 3)) + 170 * ss(5200, 12000, np.hypot(x, z)) * (.6 + fbm(x / 2600, z / 2600, 5, 4)); east = low + far + (H - low) * shape - cut * (H / 180)
    out = np.where(d < 0, west, east); r = np.abs(x - river(z)); return out - 3.4 * ss(26, 10, r) * (d > 0) + 2.2 * fbm(x / 60, z / 60, 3, 8) * ss(20, 200, np.abs(d))
N, S, C = 576, 8., (250., -350.); FN, FS = 288, 128.
ax = (np.arange(N) - (N - 1) / 2) * S; X, Z = np.meshgrid(ax + C[0], ax + C[1]); Y = height(X, Z)
fx = (np.arange(FN) - (FN - 1) / 2) * FS; FX, FZ = np.meshgrid(fx + C[0], fx + C[1]); FY = height(FX, FZ)
# Water and wind have had their way: a little of the steepness slides down each pass.
for _ in range(14):
    P = np.pad(Y, 1, mode='edge'); L = P[1:-1, :-2] + P[1:-1, 2:] + P[:-2, 1:-1] + P[2:, 1:-1] - 4 * Y; Y = Y + .11 * np.where(L > 0, L, L * .35)
turbines = [(float(crest(np.array(float(z)))) - 14, z) for z in (330, 0, -330, -650, -980, -1300)]
def at(x, z): i, j = (x - C[0]) / S + (N - 1) / 2, (z - C[1]) / S + (N - 1) / 2; a, b = int(i), int(j); u, v = i - a, j - b; return (Y[b, a] * (1 - u) + Y[b, a + 1] * u) * (1 - v) + (Y[b + 1, a] * (1 - u) + Y[b + 1, a + 1] * u) * v
for x, z in turbines: # A level pad for each crane.
    r = np.hypot(X - x, Z - z); k = ss(46, 20, r); Y = Y * (1 - k) + at(x, z) * k
village = (345., 95.)
r = np.hypot((X - village[0]) / 1.2, Z - village[1]); k = ss(230, 90, r); Y = Y * (1 - .75 * k) + (11 + (X - village[0]) * -.02) * .75 * k
# Cover -----------------------------------------------------------------------
M = 1152; mx = (np.arange(M) + .5) / M * N * S - N * S / 2; CX, CZ = np.meshgrid(mx + C[0], mx + C[1]); up = lambda a: np.asarray(Image.fromarray(a.astype('f4')).resize((M, M), Image.BICUBIC)); H = up(Y); gy, gx = np.gradient(H, N * S / M); slope = np.hypot(gx, gy); d = CX - crest(CZ)
# Fields: a skewed patchwork. Each has one crop, and a hedge along some of its sides.
wx, wz = CX + 60 * fbm(CX / 420, CZ / 420, 3, 2), CZ + 60 * fbm(CX / 420, CZ / 420, 3, 6); a = .3; u, v = (wx * np.cos(a) + wz * np.sin(a)) / 210, (-wx * np.sin(a) + wz * np.cos(a)) / 150; row = np.floor(v); wide = .45 + .75 * (np.sin(row * 12.9898 + 4) * 43758.5453 % 1); u = u * wide + 7.7 * (row % 5); col = np.floor(u); ident = ((col * 73856093).astype('i8') ^ (row * 19349663).astype('i8')) % 1009 / 1009.
edge = np.minimum(np.minimum(u % 1, 1 - u % 1) * 210 / wide, np.minimum(v % 1, 1 - v % 1) * 150); crop = np.array([.62, .8, .3, .7, .12, .9, .55, .42])[(ident * 7.99).astype(int)]
wood = ss(.2, .3, slope) * ss(30, 80, d) * ss(-.22, -.05, fbm(CX / 210, CZ / 210, 4, 4)); wood = np.maximum(wood, ss(.17, .27, fbm(CX / 520, CZ / 520, 4, 7)) * ss(300, 500, np.abs(d))); wood *= ss(150, 210, np.hypot((CX - village[0]) / 1.2, CZ - village[1])); hedge = ss(5, 2.5, edge) * (np.sin(ident * 40 + np.where(np.minimum(u % 1, 1 - u % 1) * 210 / wide < np.minimum(v % 1, 1 - v % 1) * 150, 1, 3)) > -.1) * (np.abs(d) > 120)
r = np.abs(CX - river(CZ)); bank = ss(34, 22, r) * ss(12, 16, r); open_top = ss(150, 60, np.abs(d + 20)); wood *= 1 - open_top; hedge *= 1 - open_top; crop = crop * (1 - open_top) + .66 * open_top; crop = np.where(d < 0, crop * .8 + .14, crop)
def line(pts, w):
    out = np.zeros_like(CX) + 1e9; p = np.array(pts, float); t = np.linspace(0, 1, 14)[:, None]; q = [p[0]]
    for i in range(len(p) - 1): a, b, c, e = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]; q += list(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t ** 2 + (3 * b - a - 3 * c + e) * t ** 3))
    for a, b in zip(q, q[1:]):
        ab = b - a; L = max(1e-6, ab @ ab); s = np.clip(((CX - a[0]) * ab[0] + (CZ - a[1]) * ab[1]) / L, 0, 1); out = np.minimum(out, np.hypot(CX - a[0] - s * ab[0], CZ - a[1] - s * ab[1]))
    return ss(w + 2.2, w - 1.4, out)
track = [(x + 26, z) for x, z in turbines]; up_road = [(345, 95), (300, 210), (215, 330), (120, 420), (60, 470), (30, 420), track[0]]
road = np.maximum(line([(345, 95), (410, 250), (455, 480), (520, 900), (560, 1900)], 3.4), line([(345, 95), (330, -150), (420, -480), (470, -1100), (430, -2600)], 3.4)); gravel = np.maximum(line(track, 2.6), line(up_road, 2.8))
for x, z in turbines: gravel = np.maximum(gravel, ss(17, 13, np.maximum(np.abs(CX - x - 13), np.abs(CZ - z) * .8)))
way = np.maximum(road, gravel * .72); wood *= way < .1; hedge *= way < .1
cover = np.stack([np.clip(crop + .1 * fbm(CX / 90, CZ / 90, 4, 1), 0, 1), np.clip(np.maximum(wood, np.maximum(hedge * .5, bank * .4)), 0, 1), np.clip(way, 0, 1)], -1)
Image.fromarray((cover * 255 + .5).astype('u1')).save(OUT + '/ridge-land.webp', quality=88, method=6)
# Heights: 16 bits a point, stored as the change from the change before, high bytes then low bytes.
def pack(a, lo, hi):
    q = np.round((a - lo) / (hi - lo) * 65535).astype('i8'); q[1:] -= q[:-1].copy(); q[:, 1:] -= q[:, :-1].copy(); q %= 65536; return np.concatenate([(q >> 8).astype('u1').ravel(), (q & 255).astype('u1').ravel()])
lo, hi = float(min(Y.min(), FY.min())) - 1, float(max(Y.max(), FY.max())) + 1
import gzip
open(OUT + '/ridge-land.bin', 'wb').write(gzip.compress(np.concatenate([pack(Y, lo, hi), pack(FY, lo, hi)]).tobytes(), 9))
json.dump(dict(n=N, step=S, center=C, far=FN, farStep=FS, lo=lo, hi=hi, turbines=[[round(x, 2), z, round(float(at(x, z)), 2)] for x, z in turbines], village=village, river=[[round(float(river(np.array(float(z)))), 1), z] for z in range(-2600, 1950, 50)], road=[[345, 95], [410, 250], [455, 480], [520, 900]]), open(OUT + '/ridge-land.json', 'w'))
print('size', os.path.getsize(OUT + '/ridge-land.bin') // 1024, 'KB', os.path.getsize(OUT + '/ridge-land.webp') // 1024, 'KB', 'range', lo, hi, turbines, [round(float(at(x, z)), 1) for x, z in turbines], 'valley', at(600, 520), at(430, 300), 'west', at(-260, -60))
if len(sys.argv) > 1:
    L = np.array([-.55, .55, .63]); n = np.stack([-gx, np.ones_like(gx), -gy], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); sh = np.clip(n @ L, 0, 1); ramp = np.stack([np.interp(cover[..., 0], [0, .4, 1], v) for v in ((90, 170, 90), (70, 150, 130), (45, 90, 50))], -1); c = ramp * (1 - cover[..., 1:2]) + np.array([28, 48, 24]) * cover[..., 1:2]; c = c * (1 - cover[..., 2:]) + 190 * cover[..., 2:]; Image.fromarray((c * sh[..., None] * 1.15).clip(0, 255).astype('u1')).save(sys.argv[1])
