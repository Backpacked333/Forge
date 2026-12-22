# Cleans the four baked light maps after doors.py: takes the grain out of the dim rooms
# without softening the edges between charts, and lifts the darkest corners a little, as an eye would.
# Run: python models/doors_clean.py <folder with the raw maps>
import sys, os
import numpy as np
from PIL import Image
from scipy.ndimage import median_filter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
LIFT = dict(shop=4.5, plant=1.2, hall=.35, street=0)  # how much more light the black end gets
for name, lift in LIFT.items():
    a = np.asarray(Image.open(f'{sys.argv[1]}/doors-{name}.webp').convert('RGB'), 'f4') / 255  # sqrt(light / 4)
    m = np.stack([median_filter(a[..., c], 3) for c in range(3)], -1)
    for _ in range(3):  # a small edge-keeping blur, three times
        g = m.mean(-1); top = np.zeros_like(m); w = np.zeros_like(g)
        for y in range(-3, 4):
            for x in range(-3, 4):
                s = np.roll(m, (y, x), (0, 1)); d = np.roll(g, (y, x), (0, 1)) - g
                k = np.exp(-(x * x + y * y) / 6 - (d / (.022 + .05 * g)) ** 2); top += s * k[..., None]; w += k
        m = top / w[..., None]
    L = m * m * 4; v = L.mean(-1, keepdims=True)
    L = L * (1 + lift * np.exp(-v / .09))
    Image.fromarray((np.sqrt(np.clip(L / 4, 0, 1)) * 255 + .5).astype('u1')).save(f'{OUT}/doors-{name}.webp', quality=90, method=6)
    print(name, 'grain was', float(np.abs(a - m).mean()))
