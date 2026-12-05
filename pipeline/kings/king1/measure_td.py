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

# ---- the crown's width against the head's (round 9): his outline by colour classes, the run of each row through the middle ----
from scipy import ndimage as ndi
fl = im.astype(float) / (255.0 if im.max() > 1.5 else 1.0)
r_, g_, b_ = fl[..., 0], fl[..., 1], fl[..., 2]
mx_, mn_ = fl.max(-1), fl.min(-1)
sat_ = (mx_ - mn_) / np.maximum(mx_, 1e-6)
fig = ((sat_ > 0.4) & (r_ > b_ * 1.35) & (mx_ > 0.22)) | ((b_ > r_ * 1.1) & (sat_ > 0.3) & (mx_ > 0.12)) | ((g_ > r_ * 1.15) & (sat_ > 0.3) & (mx_ > 0.2))
fig[:, :150] = False
fig[:, 760:] = False
fig = ndi.binary_fill_holes(ndi.binary_closing(fig, iterations=3))


def width_at(row):
    """The figure's run through the middle column on a row, in px."""
    line = fig[row]
    if not line[XC]:
        return 0
    lo = XC
    while lo > 0 and line[lo - 1]:
        lo -= 1
    hi = XC
    while hi < len(line) - 1 and line[hi + 1]:
        hi += 1
    return hi - lo + 1


crown_h = crown_foot - crown_top
foot_w = np.median([width_at(y) for y in range(crown_foot - int(0.12 * crown_h), crown_foot - int(0.04 * crown_h))])
tips_w = max(width_at(y) for y in range(crown_top + int(0.05 * crown_h), crown_top + int(0.45 * crown_h)))
head_w = np.median([width_at(y) for y in range(crown_foot + int(0.012 * H), crown_foot + int(0.05 * H))])
print('crown width at its foot %d px, across its tips %d px; head width under the band %d px' % (foot_w, tips_w, head_w))
print('crown foot over head %.2f, crown tips over head %.2f' % (foot_w / head_w, tips_w / head_w))
