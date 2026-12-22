"""Last step for the Moon scene: make its files small enough to send.
python models/moon_pack.py <gltfpack cli.js>   (gltfpack is an npm package, MIT)

Run it once after moon_ground, moon_out, moon_mill and moon_bench. Dust maps
carry light only, so they lose a little size and quality; the grain on top of
them is a separate small tile and stays sharp. Shadow edges keep their size."""
import os, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); at = lambda n: f'{OUT}/moon-{n}'
kb = lambda p: os.path.getsize(p) // 1024
for name, w, q in (('near-sun', 1536, 40), ('far-sun', 3072, 40), ('grit-sun', 768, 52), ('near-edge', 2048, 45), ('far-edge', 4096, 45), ('grit-edge', 1024, 45), ('near-open', 512, 45)):
    p = at(name + '.webp'); im = Image.open(p); was = kb(p)
    if was < {'near-sun': 600, 'far-sun': 600, 'grit-sun': 300, 'near-edge': 150, 'far-edge': 110, 'grit-edge': 145, 'near-open': 50}[name]: continue # done before
    im.resize((w, w * im.height // im.width), Image.LANCZOS).save(p, quality=q, method=6); print(name, was, '->', kb(p), 'KB')
# Few samples leave specks in the small models' light. A median takes them out.
for n in ('hall', 'cell', 'shop', 'turbine', 'globe'):
    p = at(n + '-light.webp'); was = kb(p)
    if was < {'hall': 40, 'cell': 25, 'shop': 50, 'turbine': 5, 'globe': 2}[n]: continue
    Image.open(p).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.6)).save(p, quality=82, method=6); print(n, was, '->', kb(p), 'KB')
p = at('ground.bin')
if os.path.getsize(p) > 3e5: np.fromfile(p, '<f4').astype('<f2').tofile(p); print('ground', kb(p), 'KB')
# The surroundings are only ever seen in curved metal: soften the specks and
# round the numbers, so the simple packing inside the format has runs to work on.
def read(p):
    b = open(p, 'rb').read(); i = b.index(b'\n-Y') + 1; e = b.index(b'\n', i); h, w = int(b[i:e].split()[1]), int(b[i:e].split()[3]); k = e + 1; o = np.zeros((h, 4, w), 'u1')
    for y in range(h):
        k += 4
        for c in range(4):
            x = 0
            while x < w:
                n = b[k]; k += 1
                if n > 128: o[y, c, x:x + n - 128] = b[k]; k += 1; x += n - 128
                else: o[y, c, x:x + n] = np.frombuffer(b, 'u1', n, k); k += n; x += n
    o = o.transpose(0, 2, 1).astype('f4'); return o[..., :3] * np.ldexp(1., o[..., 3:].astype(int) - 136)
def write(p, a, step):
    h, w, _ = a.shape; _, e = np.frexp(np.maximum(a.max(-1), 1e-9)); m = np.minimum(255, np.round(a * np.ldexp(1., 8 - e)[..., None] / step) * step).astype('u1')
    o = np.concatenate([m, np.clip(e + 128, 0, 255).astype('u1')[..., None]], -1); out = [b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n' % (h, w)]
    for y in range(h):
        out.append(bytes([2, 2, w >> 8, w & 255]))
        for c in range(4):
            l = o[y, :, c].tolist(); x = 0; odd = []
            def flush():
                while odd: n = odd[:128]; del odd[:128]; out.append(bytes([len(n)] + n))
            while x < w:
                n = 1
                while x + n < w and n < 127 and l[x + n] == l[x]: n += 1
                if n > 2: flush(); out.append(bytes([128 + n, l[x]]))
                else: odd.extend(l[x:x + n])
                x += n
            flush()
    open(p, 'wb').write(b''.join(out))
for n, most in (('mill', 380), ('bench', 150)):
    p = at(n + '.hdr'); was = kb(p)
    if was < most: continue
    write(p, np.stack([gaussian_filter(c, .7, mode=['nearest', 'wrap']) for c in np.moveaxis(read(p), -1, 0)], -1), 4); print(n + '.hdr', was, '->', kb(p), 'KB')
if len(sys.argv) > 1:
    for n in ('bench', 'mill', 'out'):
        p = at(n + '.glb'); was = kb(p)
        if b'EXT_meshopt_compression' in open(p, 'rb').read(4000000): continue
        subprocess.run(['node', sys.argv[1], '-i', p, '-o', p + '.new.glb', '-cc', '-kn', '-km', '-kv', '-vpf', '-vp', '14', '-vtf', '-vt', '12', '-vn', '8', '-si', '0.5', '-se', '0.001'], check=True); os.replace(p + '.new.glb', p); print(n, was, '->', kb(p), 'KB')
