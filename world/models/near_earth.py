"""The Earth for "Make it near", from public NASA pictures.
python near_earth.py <folder with the downloads>   (addresses are in assets/CREDITS-near.md)
Each picture is one layer, stored in grey where grey is enough, so the page can
keep them small on the graphics card as well as on the wire."""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None
D = sys.argv[1] + '/'; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
want = sys.argv[2:]
def save(a, name, q, size=None):
    im = a if isinstance(a, Image.Image) else Image.fromarray(np.clip(a + .5, 0, 255).astype('u1'))
    if size and im.size != size: im = im.resize(size, Image.LANCZOS)
    p = f'{OUT}/near-{name}.webp'; im.save(p, quality=q, method=6); print(name, im.size, os.path.getsize(p) // 1024, 'KB')
def on(n): return not want or n in want

if on('night'):
    # City lights only. The moonlit ground in the picture is blue, the lights are not.
    a = np.asarray(Image.open(D + 'night3km.jpg').convert('RGB')).astype('f4'); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    L = np.clip(np.maximum((r - .6 * b) / .56, (r - 75) * 255 / 180) / 255, 0, 1)
    h = L.shape[0]; L[int(h * (90 + 58) / 180):] = 0                           # ice is not a city
    # The picture stops at white. A big city keeps rising towards its middle.
    im = Image.fromarray((L * 255).astype('u1')).resize((8192, 4096), Image.LANCZOS); wide = np.asarray(im.filter(ImageFilter.GaussianBlur(5))).astype('f4') / 255
    a = np.asarray(im).astype('f4') / 255; save(255 * np.clip(.66 * np.power(a, .72) + .62 * wide * a, 0, 1), 'night', 78)
if on('day') or on('land'):
    d = Image.open(D + 'day21k.jpg').convert('RGB')
if on('day'):
    save(d.resize((4096, 2048), Image.LANCZOS), 'day', 82)
if on('land'):
    # Height of the ground, with water at nought and land from 44 up, so one
    # picture holds both the mountains and the shore.
    d8 = np.asarray(d.resize((10800, 5400), Image.BOX)).astype('f4'); e = np.asarray(Image.open(D + 'elev.jpg').convert('L').resize((10800, 5400), Image.BOX)).astype('f4')
    r, g, b = d8[..., 0], d8[..., 1], d8[..., 2]; sea = (e < 1.5) & (b > r * 1.7 + 4) & (r < 26) | (r < 14) & (g < 24) & (b > r + 7) & (e < 60)
    h = np.where(sea, 0, 44 + 211 * np.power(np.clip(e, 0, 255) / 255, .75)).astype('f4')
    save(h, 'land', 93, (4096, 2048))
if on('cloud'):
    c = np.asarray(Image.open(D + 'clouds8k.jpg').convert('L')).astype('f4'); save(c, 'cloud', 50, (4096, 2048))
if on('sky'):
    # The real sky: every star an eye can see, and the Milky Way behind them.
    # milky.npy is NASA's milkyway_2020_4k.exr as numbers, halved in size.
    m = np.load(D + '../milky.npy').astype('f4'); im = Image.fromarray((255 * np.sqrt(np.clip(m * 1.6, 0, 1))).astype('u1')).filter(ImageFilter.GaussianBlur(1.6)).resize((1024, 512), Image.LANCZOS)
    im.save(OUT + '/near-milky.webp', quality=88, method=6)
    st = []
    for f in json.load(open(D + '../npm/package/data/stars.6.json'))['features']:
        ra, dec = f['geometry']['coordinates']; st.append((float(f['properties']['mag']), round(ra * 50), round(dec * 50), round(float(f['properties']['bv'] or .5) * 20)))
    st.sort(); json.dump([v for m, *r in st for v in (*r, round(m * 20))], open(OUT + '/near-stars.json', 'w'), separators=(',', ':')); print(len(st), 'stars', os.path.getsize(OUT + '/near-stars.json') // 1024, 'KB')
