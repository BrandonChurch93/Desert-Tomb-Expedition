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

# ---- round 11: the head's height, the discs, the shoulders and the hem, each by the picture's own pixels ----
lum = fl @ np.array([0.2126, 0.7152, 0.0722])
band_rows = [s for c, s, n in col if c == 'G' and n > 100]
# the bead band: the rows under the crown's foot that hold turquoise beads; its foot lies as far under the last of them as its top lies over the first
turq = (g_ > r_ * 1.15) & (b_ > r_ * 1.05) & (sat_ > 0.3) & (mx_ > 0.2)
tq = [y for y in range(crown_foot - int(0.01 * H), crown_foot + int(0.06 * H)) if turq[y, XC - 60:XC + 61].mean() > 0.12]
band_foot = tq[-1] + max(tq[0] - crown_foot, 0) + 1
# the chin: its front takes the light and under it the neck lies in its shadow; down the face's middle, between 0.09 and 0.135 of the height under the band's
# foot (the nose's and the lips' own shadows lie above that), the chin's edge is the row where the light has fallen halfway from the chin's brightest row
# to the shadow's darkest
xs = slice(XC - 22, XC + 23)
prof = ndi.gaussian_filter1d(np.median(lum[:, xs], axis=1), 1.5)
lo_, hi_ = band_foot + int(0.09 * H), band_foot + int(0.135 * H)
pk = lo_ + int(np.argmax(prof[lo_:hi_]))
tr = pk + int(np.argmin(prof[pk:hi_]))
chin = next(y for y in range(pk, tr + 1) if prof[y] < 0.5 * (prof[pk] + prof[tr]))
print('beads rows %d to %d' % (tq[0], tq[-1]))
print('band foot row %d, chin row %d (the fall of the light under the chin, halfway)' % (band_foot, chin))
print('head, the band\'s top to the chin, over height %.3f; face, the band\'s foot to the chin %.3f; crown over head (with its band) %.2f, over the face %.2f'
      % ((chin - crown_foot) / H, (chin - band_foot) / H, crown_h / (chin - crown_foot), crown_h / (chin - band_foot)))


def segs(line):
    d = np.diff(np.concatenate([[0], line.astype(int), [0]]))
    return list(zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]))


gold_m = (sat_ > 0.4) & (r_ > b_ * 1.35) & (mx_ > 0.22)
gold_m = ndi.binary_opening(ndi.binary_closing(gold_m, iterations=2), iterations=2)
disc = {}
for name, side in (('left', -1), ('right', 1)):
    found = []
    for y in range(chin - int(0.045 * H), chin + int(0.03 * H)):
        for a_, b_2 in segs(gold_m[y, 150:760]):
            a_, b_2 = a_ + 150, b_2 + 150
            if ((side < 0 and b_2 < XC - 0.55 * head_w) or (side > 0 and a_ > XC + 0.55 * head_w)) and b_2 - a_ < 0.6 * head_w:
                found.append((b_2 - a_, y, (a_ + b_2) / 2))
    best = max(found) if found else (0, 0, XC)
    disc[name] = best
    print('disc %s: %d px across at row %d (%.3f of the height down), its middle %.0f px from his middle line (%.3f of the height)' % (name, best[0], best[1], (best[1] - crown_top) / H, abs(best[2] - XC), abs(best[2] - XC) / H))
dw = np.mean([disc['left'][0], disc['right'][0]])
print('disc over height %.3f; head with the ears %.3f of the height; disc over head with the ears %.2f' % (dw / H, head_w / H, dw / head_w))
# the shoulders and upper arms: on the picture's left the warm glow on the wall joins the figure's colours, so the outline is read on the right
# side only (his left arm), from his middle line outward
def half_right(row):
    hi = XC
    while hi < fig.shape[1] - 1 and fig[row, hi + 1]:
        hi += 1
    return hi - XC


sh = [half_right(y) for y in range(crown_top + int(0.32 * H), crown_top + int(0.40 * H))]
print('shoulders and upper arms, 0.32 to 0.40 of the height down, from the middle line to the outline on the right (the left joins the wall\'s glow): %d to %d px, over height %.3f to %.3f each side (across, twice that: %.3f to %.3f)'
      % (min(sh), max(sh), min(sh) / H, max(sh) / H, 2 * min(sh) / H, 2 * max(sh) / H))
last_blue = max(s + n for c, s, n in col if c == 'B' and s > crown_top + 0.5 * H)
hem_band = next((s, n) for c, s, n in col if c == 'G' and s >= last_blue - 2)      # the hem's own gold band; under it a line of shadow, then the feet
hem = hem_band[0] + hem_band[1]
print("hem: the robe's last lapis row down the middle %d; the hem's gold band ends at row %d; soles %d; hem over the soles, of the height %.3f" % (last_blue, hem, sole, (sole - hem) / H))
