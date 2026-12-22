"""Two skies for the ridge, dusk and dawn, from CC0 photographs.
A sky has more range than a picture file holds, so each is split in two: a tiny
high-range base with the smooth glow, and a sharp picture of everything finer.
sky = base x detail. The rows are packed closer together near the horizon.
python models/ridge_sky.py <folder with <name>.hdr>"""
import sys, os, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
def hdr(path):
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
def blur(a, s):
    k = np.exp(-.5 * (np.arange(-3 * s, 3 * s + 1) / s) ** 2); k /= k.sum(); n = len(k) // 2
    w = np.concatenate([a[:, -n:], a, a[:, :n]], 1); w = np.stack([np.apply_along_axis(lambda r: np.convolve(r, k, 'valid'), 1, w[..., c]) for c in range(3)], -1)
    h = np.concatenate([a[:0]] + [np.repeat(w[:1], n, 0), w, np.repeat(w[-1:], n, 0)], 0); return np.stack([np.apply_along_axis(lambda r: np.convolve(r, k, 'valid'), 0, h[..., c]) for c in range(3)], -1)
def bil(a, y, x):
    H, W = a.shape[:2]; y = np.clip(y, 0, H - 1.001); y0 = y.astype(int); x0 = np.floor(x).astype(int); fy = (y - y0)[..., None]; fx = (x - x0)[..., None]; x1 = (x0 + 1) % W; x0 %= W
    return (a[y0, x0] * (1 - fx) + a[y0, x1] * fx) * (1 - fy) + (a[y0 + 1, x0] * (1 - fx) + a[y0 + 1, x1] * fx) * fy
W, H, BW, BH = 4096, 1024, 128, 64
for src, name in (('belfast_sunset_puresky', 'dusk'), ('kloppenheim_06_puresky', 'dawn')):
    im = hdr(f'{sys.argv[1]}/{src}.hdr'); h, w = im.shape[:2]
    # Row t from 0 (horizon) to 1 (overhead): height above the horizon is 90 t^1.6 degrees, less a little below it.
    t = (np.arange(H) + .5) / H; el = -2 + 92 * t ** 1.6; y = np.repeat((h / 2 - el / 180 * h)[:, None], W, 1); x = np.repeat(np.arange(W)[None] * w / W, H, 0); a = bil(im, y, x)
    q = blur(np.log(np.maximum(a[::4, ::8], 1e-3)), 14); base = np.exp(q[2::4, 2::4][:BH, :BW]) # smooth glow
    yy, xx = np.mgrid[0:H, 0:W]; up = bil(base, (yy + .5) / H * BH - .5, (xx + .5) / W * BW - .5); d = np.log2(np.maximum(a, 1e-4) / up) / 5 + .42 # 0 to 1 covers a range of 32
    print(name, base.shape, base.max(), 'clipped', float((d > 1).mean()), float((d < 0).mean()), np.percentile(d, [1, 50, 99])); Image.fromarray((np.clip(d, 0, 1) * 255 + .5).astype('u1')).save(f'{OUT}/ridge-{name}.webp', quality=86, method=6)
    np.save(f'{sys.argv[1]}/{name}.npy', base.astype('f4'))
    # The base as text-free bytes: half floats, red green blue.
    base.astype('<f2').tofile(f'{OUT}/ridge-{name}.bin'); print(os.path.getsize(f'{OUT}/ridge-{name}.webp') // 1024, 'KB', os.path.getsize(f'{OUT}/ridge-{name}.bin') // 1024, 'KB')
    lum = a @ np.array([.21, .72, .07]); k = np.unravel_index(lum.argmax(), lum.shape); print('brightest at', 90 * 0 + el[k[0]], 'deg up,', k[1] / W * 360, 'deg round')
