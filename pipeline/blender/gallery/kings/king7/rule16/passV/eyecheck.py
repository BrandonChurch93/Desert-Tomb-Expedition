"""pass V: the eye's opening by code from a clay tag's mesh (no picture). Front is -x. For the eye on the +y side:
faces near the eye whose normal turns away from the front (they show as dark slivers in clay), where they lie; and the eye
plane's depth behind the nose's tip along three rows (upper third, middle, lower third of the opening) and on the lids.
usage: eyecheck.py <tag> [...]"""
import sys, numpy as np
H = 3.5
for tag in sys.argv[1:]:
    d = np.load(f'out/work/king7_J/{tag}_verts.npz'); v = d['v'].astype(float); f = d['f']
    z0 = v[:, 2].min(); zf = (v[:, 2] - z0) / H
    hm = (zf > 0.80) & (zf < 0.915); med = np.median(v[hm, 1]); m2 = hm & (np.abs(v[:, 1] - med) < 0.08 * H); cy = 0.5 * (np.percentile(v[m2, 1], 0.2) + np.percentile(v[m2, 1], 99.8))
    lat = np.abs(v[:, 1] - cy) / H
    row = (np.abs(zf - 0.8475) < 0.012) & (lat < 0.004); tip = v[row, 0].min(); dep = (v[:, 0] - tip) / H
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; n = np.cross(b - a, c - a); ar = np.linalg.norm(n, axis=1); n = n / np.maximum(ar[:, None], 1e-12)
    cz = zf[f].mean(1); cl = lat[f].mean(1); cd = dep[f].mean(1); side = v[f][:, :, 1].mean(1) > cy
    m = (cz > 0.862) & (cz < 0.890) & (cl > 0.005) & (cl < 0.045) & (cd < 0.05) & side
    bad = m & (n[:, 0] > 0.0)
    print(f'{tag}: faces near the eye {m.sum()}, turned away from the front {bad.sum()}, their area {0.5 * ar[bad].sum() / H / H * 1e6:.1f} (1e-6 H^2)')
    if bad.sum():
        hh, xe, ye = np.histogram2d(cl[bad], cz[bad], bins=[8, 7], range=[[0.005, 0.045], [0.862, 0.890]])
        print('  count by (beside the mid line 0.005..0.045 in 8 steps, down) x (height 0.862..0.890 in 7 steps, across):'); print(hh.astype(int))
        print('  their depth behind the tip: min %.4f median %.4f max %.4f' % (cd[bad].min(), np.median(cd[bad]), cd[bad].max()))
    mv = (dep < 0.06) & (v[:, 1] > cy)
    for name, z in (('brow fold 0.886', 0.886), ('upper lid 0.882', 0.882), ('opening upper 0.878', 0.878), ('opening mid 0.8755', 0.8755), ('opening lower 0.873', 0.873), ('lower lid 0.869', 0.869), ('cheek 0.864', 0.864)):
        r = []
        for l in (0.010, 0.014, 0.018, 0.0215, 0.025, 0.029, 0.033, 0.037):
            mm = mv & (np.abs(zf - z) < 0.0012) & (np.abs(lat - l) < 0.0015)
            r.append('%5.1f/%5.1f' % (dep[mm].min() * 1000, dep[mm].max() * 1000) if mm.any() else '   -   ')
        print('  %-20s front/back depth (1/1000 H) at 0.010..0.037 beside: %s' % (name, ' '.join(r)))
