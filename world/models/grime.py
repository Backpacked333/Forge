"""One tiling texture for all wear. R: smudges, G: fine scratches, B: brushing."""
import numpy as np, sys
from PIL import Image
N = 512; r = np.random.default_rng(11); f = np.fft.fftfreq(N) * N; fx, fy = np.meshgrid(f, f); k = np.hypot(fx, fy); k[0, 0] = 1
def field(p, lo=1, hi=300, sx=1, sy=1):
    q = np.hypot(fx * sx, fy * sy); q[0, 0] = 1; a = np.where((q > lo) & (q < hi), q ** -p, 0) * np.exp(1j * r.uniform(0, 6.283, (N, N))); v = np.fft.ifft2(a).real; v -= v.min(); return v / v.max()
eq = lambda v: np.argsort(np.argsort(v.ravel())).reshape(v.shape) / v.size
smudge = .65 * eq(field(1.7)) + .35 * eq(field(1.1, 6))
s = np.zeros((N, N))
for i in range(420):
    x, y, a, L = r.uniform(0, N), r.uniform(0, N), r.normal(0, .5) + (r.random() < .3) * 1.4, r.exponential(38) + 6; c = r.uniform(-.004, .004); w = r.uniform(.25, 1)
    for t in np.arange(0, L, .5): q = a + c * t; i0, j0 = int(x + t * np.cos(q)) % N, int(y + t * np.sin(q)) % N; s[j0, i0] = max(s[j0, i0], w)
s = np.maximum(s, .5 * (np.roll(s, 1, 0) + np.roll(s, 1, 1)) / 2)
brush = .7 * eq(field(.35, 2, 256, .03, 1)) + .3 * eq(field(.6, 2, 256, .02, 1))
Image.fromarray((np.dstack([smudge, s, brush]) * 255).astype('u1')).save(sys.argv[1], quality=88, method=6)
