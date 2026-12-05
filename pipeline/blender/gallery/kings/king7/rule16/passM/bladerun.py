"""pass M, point 3: a blade's breadth in the picture by code, no marks. Above the shoulders each blade stands free against the
ground behind it (T-E: grey; ours: the blue wall). For each side the tip is the highest gold-coloured pixel in a column range
off the mid line; under it, at given steps, the level run of gold-coloured pixels through the blade is counted (share of H).
A level run across a blade that leans by an angle a is its true breadth / cos(a); the lean is taken from the runs' middles.
argv: picture, soles row, px per H, mid column"""
import sys, numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float); soles, H, mid = float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
c = im / 255.0; c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]); xyz = c @ M.T / np.array([0.9505, 1.0, 1.089])
f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
L = 116 * f[..., 1] - 16; a = 500 * (f[..., 0] - f[..., 1]); b = 200 * (f[..., 1] - f[..., 2]); C = np.hypot(a, b); h = np.degrees(np.arctan2(b, a)) % 360
g = (C > 20) & (h > 35) & (h < 105) & (L > 25)
for name, lo, hi in (("viewer's left", -0.17, -0.085), ("viewer's right", 0.085, 0.17)):
    x0, x1 = int(mid + lo * H), int(mid + hi * H); r0, r1 = int(soles - 0.86 * H), int(soles - 0.70 * H)
    sub = g[r0:r1, x0:x1]; rows = np.nonzero(sub.sum(1) >= 2)[0]; tip = r0 + rows[0]; xt = x0 + int(np.median(np.nonzero(sub[rows[0]])[0]))
    out = []; mids = []; x_prev = xt
    for st in (0.010, 0.015, 0.020, 0.025, 0.030, 0.035, 0.040):
        r = tip + int(round(st * H)); row = g[r]
        if not row[x_prev]:
            near = np.nonzero(row[x_prev - 12:x_prev + 13])[0]
            if not len(near): break
            x_prev = x_prev - 12 + int(near[len(near) // 2])
        l = x_prev
        while row[l - 1]: l -= 1
        rr = x_prev
        while row[rr + 1]: rr += 1
        out.append((st, (rr - l + 1) / H)); mids.append((r, (l + rr) / 2)); x_prev = int((l + rr) / 2)
    lean = np.degrees(np.arctan(abs(np.polyfit([m[0] for m in mids], [m[1] for m in mids], 1)[0]))) if len(mids) > 2 else float('nan')
    print("%s blade: tip at %.4f H, %+.4f H off the mid line; lean %.1f deg; level runs under the tip: " % (name, (soles - tip) / H, (xt - mid) / H, lean) + ", ".join("%.3f: %.4f (true %.4f)" % (s, w, w * np.cos(np.radians(lean))) for s, w in out))
