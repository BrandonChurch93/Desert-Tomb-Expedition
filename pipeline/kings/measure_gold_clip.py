"""Share of a still's pixels that are clipped flat yellow (red and green both at the top, blue low).

Flame cores are white (blue high) and are not counted. No marks are drawn; numbers only.
Run:  python3 pipeline/kings/measure_gold_clip.py <still.png> [<still.png> ...]
"""
import sys

import numpy as np
from PIL import Image

for path in sys.argv[1:]:
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.int32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    flat_yellow = (r >= 250) & (g >= 225) & (b < 170)
    hot_red = (r >= 250) & (b < 170)
    bright_yellow = (r >= 235) & (g >= 185) & (b < 130)
    print(f'{path}: flat yellow {flat_yellow.mean() * 100:.3f} % of pixels; '
          f'red channel at the top (warm) {hot_red.mean() * 100:.3f} %; '
          f'bright plain yellow (r>=235, g>=185, b<130) {bright_yellow.mean() * 100:.3f} %')
