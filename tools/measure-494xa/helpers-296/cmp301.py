import sys, numpy as np
from PIL import Image
# Order 301: same-named stills of two walks set side by side in numbers (no picture is drawn). Usage: cmp301.py <picsA> <picsB> name...
a, b = sys.argv[1], sys.argv[2]
for n in sys.argv[3:]:
    try:
        x = np.asarray(Image.open(f'{a}/still-296-{n}.png').convert('RGB')).astype(float); y = np.asarray(Image.open(f'{b}/still-296-{n}.png').convert('RGB')).astype(float)
    except Exception as e:
        print(n, 'missing', e); continue
    d = np.abs(x - y).mean(axis=2)
    lum = lambda z: (0.2126 * z[..., 0] + 0.7152 * z[..., 1] + 0.0722 * z[..., 2]).mean()
    print(f'{n}: mean light {lum(x):.1f} -> {lum(y):.1f} of 255 | mean RGB {x.mean(axis=(0,1)).round(1).tolist()} -> {y.mean(axis=(0,1)).round(1).tolist()} | mean pixel change {d.mean()/2.55:.2f} % | pixels changed over 10 %: {100*(d>25.5).mean():.2f} %')
