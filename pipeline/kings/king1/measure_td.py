"""King 1 on the design sheet T-D: the ratios read by code from the picture's own pixels (nothing is drawn on it).

  python3 pipeline/kings/king1/measure_td.py

Reads the column through the middle of King 1 (the first figure from the left) and classes each pixel as gold, lapis or
other by its colour; the runs give the crown's height, the figure's height and the robe's bands.
"""
import numpy as np
from PIL import Image

SHEET = 'references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png'
im = np.asarray(Image.open(SHEET).convert('RGB')).astype(float) / 255


def classes(px):
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    mx, mn = px.max(-1), px.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-6)
    out = np.full(px.shape[:-1], 'w', dtype='<U1')
    out[(sat > 0.4) & (r > b * 1.35) & (mx > 0.22)] = 'G'
    out[(b > r * 1.1) & (sat > 0.3) & (mx > 0.12)] = 'B'
    return out


def runs(s, least):
    o, st = [], 0
    for i in range(1, len(s) + 1):
        if i == len(s) or s[i] != s[st]:
            if i - st >= least:
                o.append((str(s[st]), st, i - st))
            st = i
    return o


XC = 458                                             # the middle of his crown's foot, from the crown's own gold rows
col = runs(classes(np.median(im[:, XC - 4:XC + 5], axis=1)), 4)
crown_top = next(s for c, s, n in col if c == 'G')
crown_foot = next(s + n for c, s, n in col if c == 'G' and n > 100)
sole = max(s + n for c, s, n in col if c == 'G' and s < 1400)
H = sole - crown_top
blue = [(s, n) for c, s, n in col if c == 'B' and 680 < s < 1250]
pitch = (blue[-1][0] - blue[0][0]) / (len(blue) - 1)
print('crown top row', crown_top, 'crown foot row', crown_foot, 'sole row', sole, 'height px', H)
print('crown over height %.3f' % ((crown_foot - crown_top) / H))
print('lapis bands down the middle', len(blue), 'pitch px %.1f' % pitch, 'pitch over height %.4f' % (pitch / H))
print('lapis share of the pitch %.2f' % (np.mean([n for s, n in blue]) / pitch))
ref = blue[2][0]
for dx in (35, 70):
    rise = []
    for sgn in (-1, 1):
        c2 = [(s, n) for c, s, n in runs(classes(np.median(im[:, XC + sgn * dx - 3:XC + sgn * dx + 4], axis=1)), 6) if c == 'B' and 680 < s < 1250]
        rise.append(ref - min((abs(s - ref + 0.4 * dx), s) for s, n in c2)[1])
    print('the V: %d px to the side the band stands %.1f px higher (left %d, right %d)' % (dx, np.mean(rise), rise[0], rise[1]))
