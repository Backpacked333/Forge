"""The small Earth in the Moon's sky and on the desk: the day map and the clouds
that "Make it near" already carries (see CREDITS-near.md), laid over each other."""
import os
import numpy as np
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); S = (1024, 512)
load = lambda n: np.asarray(Image.open(f'{A}/{n}.webp').convert('RGB').resize(S, Image.LANCZOS)).astype('f4') / 255
day, cloud = load('near-day'), load('near-cloud').mean(-1, keepdims=True)
sea = np.clip((day[..., 2:] - day[..., :1]) * 9, 0, 1) * np.clip(1 - day.sum(-1, keepdims=True) * 1.4, 0, 1) # the map's sea is almost black
day = np.clip(day + sea * np.array([.03, .13, .30], 'f4'), 0, 1); k = np.clip(cloud * 1.35 - .08, 0, 1) ** .9
Image.fromarray((np.clip(day * (1 - k) + np.array([.95, .96, .98], 'f4') * k, 0, 1) * 255).astype('u1')).save(f'{A}/moon-earth.webp', quality=66, method=6)
