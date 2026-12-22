"""Rain clouds moving off, from a CC0 photograph, turned so the bright gap is where
the scene's sun is. Writes doors-sky.hdr (small, for reflections), doors-sky.webp
(the part you see) and the brick and road pictures.
python models/doors_sky.py <folder with the downloads> [preview.png]"""
import sys, os, numpy as np
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
def read(path):
    b = open(path, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); d = b[i:j].split(); H, W = int(d[1]), int(d[3]); p = j + 1; a = np.frombuffer(b, 'u1'); o = np.empty((H, W, 4), 'u1')
    for y in range(H):
        p += 4
        for c in range(4):
            x = 0
            while x < W:
                n = int(a[p]); p += 1
                if n > 128: o[y, x:x + n - 128, c] = a[p]; p += 1; x += n - 128
                else: o[y, x:x + n, c] = a[p:p + n]; p += n; x += n
    return o[..., :3].astype('f4') * np.ldexp(1., o[..., 3].astype('i4') - 136)[..., None].astype('f4')
def write(path, v):
    m = np.maximum(v.max(-1), 1e-9); f, e = np.frexp(m); out = np.zeros(v.shape[:2] + (4,), 'u1'); out[..., :3] = np.clip(v * (f / m * 256)[..., None], 0, 255); out[..., 3] = e + 128
    with open(path, 'wb') as h: h.write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n' % v.shape[:2]); h.write(out.tobytes())
s = read(SRC + '/overcast_soil_puresky_2k.hdr'); H, W = s.shape[:2]
low = s[int(H * .36):H // 2].sum(-1).mean(0); k = np.convolve(np.r_[low, low, low], np.hanning(160), 'same')[W:2 * W]; bright = k.argmax(); print('bright gap at', bright / W, 'mean', s[:H // 2].mean((0, 1)), 'max', s.max())
s = np.roll(s, int(round(.8056 * W)) - bright, 1)
g = s.mean(-1, keepdims=True); s = s * .55 + g * .45                                             # nearly grey, so the sun is the only warm thing
u = (np.arange(W) + .5) / W; v = 1 - (np.arange(H) + .5) / H; el = (v - .5) * np.pi; az = np.abs((u - .8056 + .5) % 1 - .5) * 2 * np.pi
warm = np.exp(-(az[None] / .9) ** 2 - ((el[:, None] - .22) / .35) ** 2)[..., None]; cool = np.array([.86, .97, 1.12]); s = s * (cool * (1 - warm) + np.array([1.3, 1.02, .74]) * warm)
s *= 1 / s[:H // 2].mean(); s = np.clip(s, 0, 14); s[H // 2:] = np.array([.11, .115, .12]) + .5 * s[H // 2 - 6:H // 2].mean(0)[None] * np.exp(-np.arange(H // 2) / 40)[:, None, None]
env = s.reshape(256, 4, 512, 4, 3).mean((1, 3)); write(OUT + '/doors-sky.hdr', env)
up = np.asarray(Image.fromarray((np.sqrt(np.clip(s[: H // 2 + 8] / 4, 0, 1)) * 255 + .5).astype('u1')).resize((2048, 512), 1)); Image.fromarray(up).save(OUT + '/doors-sky.webp', quality=84, method=6)
if len(sys.argv) > 2: Image.fromarray((np.clip(s, 0, None) / (1 + s) * 1.6 * 255).clip(0, 255).astype('u1')).resize((1400, 700)).save(sys.argv[2])
def pic(a, b, size=1024, q=82): Image.open(SRC + '/' + a).convert('RGB').resize((size, size), 1).save(OUT + '/' + b, quality=q, method=6)
pic('red_brick_03_diff_1k.jpg', 'doors-brick.webp', 768); pic('red_brick_03_nor_gl_1k.jpg', 'doors-brick-n.webp', 768); pic('asphalt_02_diff_1k.jpg', 'doors-road.webp', 768); pic('asphalt_02_nor_gl_1k.jpg', 'doors-road-n.webp', 768)
