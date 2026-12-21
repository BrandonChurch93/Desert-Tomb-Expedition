"""cause25.py: the two causes kept apart, by numbers only (no picture is drawn on, none is shown).
The same camera and the same gallery light, once in clay (plain grey maps, the shared default finish) and once in gold (the installed maps and left_1).
Regions are boxes in the world (height, metres off the middle line), laid into the picture through the still's own camera record; no region is picked by eye.
Per region: lightness L* (mean, and its spread from the 5th to the 95th percentile), edge strength (the L* step per pixel: mean, and the share of pixels over 6 per pixel),
and how far the gold's edges lie where the clay's lie (Pearson r of the two edge maps; 1 = the same places, 0 = unrelated)."""
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage
S = '/home/user/workspace/dte/out/work/stills/'
def lstar(name):
    a = np.asarray(Image.open(S + name + '.png').convert('RGB'), float) / 255
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4); Y = lin @ np.array([0.2126, 0.7152, 0.0722])
    return np.where(Y > 0.008856, 116 * np.cbrt(Y) - 16, 903.3 * Y)
def box(name, y0, y1, a0, a1, side, x=-3.62):
    c = json.load(open(S + name + '.json'))['camera']; p = c['pos']; f = 765 / np.tan(np.radians(c['vfovDeg'] / 2)); d = p[0] - x
    py = sorted([765 - (y1 - p[1]) / d * f, 765 - (y0 - p[1]) / d * f])
    zs = [side * a0, side * a1]; px = sorted([1360 + (-(z)) / d * f for z in zs])      # the camera looks along -x: the picture's right is -z; z here is off the middle line (-75.4)
    return int(round(py[0])), int(round(py[1])), int(round(px[0])), int(round(px[1]))
def stats(L, G, b):
    l, g = L[b[0]:b[1], b[2]:b[3]], G[b[0]:b[1], b[2]:b[3]]
    return l, g
def edges(L):
    return np.hypot(ndimage.sobel(L, 0) / 8, ndimage.sobel(L, 1) / 8)
REG = {'forehead': [(0.110, 0.150, -0.085, 0.085, 1)], 'eyes and brow': [(0.02, 0.105, -0.11, 0.11, 1)], 'nose': [(-0.065, 0.085, -0.03, 0.03, 1)], 'mouth': [(-0.155, -0.085, -0.065, 0.065, 1)],
       'cheek to jaw': [(-0.21, -0.04, 0.05, 0.13, 1), (-0.21, -0.04, 0.05, 0.13, -1)]}
def run(tag, view='head', reg=REG, x=-3.62):
    out = {}
    Lc, Lg = lstar('k1_%s_clay_%s' % (tag, view)), lstar('k1_%s_%s' % (tag, view)); Ec, Eg = edges(Lc), edges(Lg)
    for n, bs in reg.items():
        lc = np.concatenate([Lc[b[0]:b[1], b[2]:b[3]].ravel() for b in [box('k1_%s_%s' % (tag, view), *r, x=x) for r in bs]])
        lg = np.concatenate([Lg[b[0]:b[1], b[2]:b[3]].ravel() for b in [box('k1_%s_%s' % (tag, view), *r, x=x) for r in bs]])
        ec = np.concatenate([Ec[b[0]:b[1], b[2]:b[3]].ravel() for b in [box('k1_%s_%s' % (tag, view), *r, x=x) for r in bs]])
        eg = np.concatenate([Eg[b[0]:b[1], b[2]:b[3]].ravel() for b in [box('k1_%s_%s' % (tag, view), *r, x=x) for r in bs]])
        out[n] = dict(pixels=int(len(lc)), clay_L=round(float(lc.mean()), 1), clay_spread=round(float(np.percentile(lc, 95) - np.percentile(lc, 5)), 1), clay_edge=round(float(ec.mean()), 2), clay_hard=round(float((ec > 6).mean() * 100), 2),
                      gold_L=round(float(lg.mean()), 1), gold_spread=round(float(np.percentile(lg, 95) - np.percentile(lg, 5)), 1), gold_edge=round(float(eg.mean()), 2), gold_hard=round(float((eg > 6).mean() * 100), 2),
                      edge_ratio=round(float(eg.mean() / max(ec.mean(), 1e-9)), 2), r=round(float(np.corrcoef(ec, eg)[0, 1]), 2))
    return out
def show(title, o):
    print(title); print('  %-13s %7s | clay: L* spread edge hard%% | gold: L* spread edge hard%% | gold/clay edge | r' % ('region', 'pixels'))
    for n, v in o.items(): print('  %-13s %7d | %5.1f %5.1f %5.2f %5.2f | %5.1f %5.1f %5.2f %5.2f | %5.2f | %5.2f' % (n, v['pixels'], v['clay_L'], v['clay_spread'], v['clay_edge'], v['clay_hard'], v['gold_L'], v['gold_spread'], v['gold_edge'], v['gold_hard'], v['edge_ratio'], v['r']))
if __name__ == '__main__':
    res = {}
    for tag, title in [(t.split('=')[0], t.split('=')[1]) for t in sys.argv[1:]]:
        res[tag] = run(tag); show('%s, the head straight ahead (2720x1530, 0.91 mm of the face per pixel)' % title, res[tag])
    json.dump(res, open('r24/cause25.json', 'w'), indent=1)
