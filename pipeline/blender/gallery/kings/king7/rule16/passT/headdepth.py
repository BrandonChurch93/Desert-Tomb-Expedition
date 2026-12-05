"""pass T: the head's planes by code: depth as well as width, row by row. From a clay tag's vertices (world metres; the front is -x,
across is y, up is z). For each height: how far the surface lies behind the nose's tip at the mid line and at set distances beside
it (mean of both sides), and the half breadth (ears included). All in shares of H. No picture is made.
usage: headdepth.py <tag> [tag2 ...]"""
import sys, numpy as np
ROWS = [(0.905, 'forehead'), (0.895, 'brow'), (0.887, 'under the brow'), (0.881, 'eye'), (0.875, 'under the eye'), (0.868, 'cheekbone'), (0.861, 'nose, low'), (0.855, "nose's tip"),
        (0.848, 'under the nose'), (0.841, 'upper lip'), (0.836, 'mouth'), (0.831, 'lower lip'), (0.825, "chin's groove"), (0.818, 'chin'), (0.810, 'under the chin')]
OFF = [0.0, 0.008, 0.016, 0.024, 0.032, 0.040, 0.046]
def read(tag):
    d = np.load(f'out/work/king7_J/{tag}_verts.npz'); v = d['v'].astype(float)
    z0 = v[:, 2].min(); H = v[:, 2].max() - z0
    # the figure's height: the claws' tips stand at 0.999 H in T-E's frame; the builder's H is 3.5 m
    H = 3.5
    hd = v[(v[:, 2] > z0 + 0.80 * H) & (v[:, 2] < z0 + 0.915 * H)]
    cy = 0.5 * (hd[:, 1].min() + hd[:, 1].max())
    hd = hd[np.abs(hd[:, 1] - cy) < 0.08 * H]
    cy = 0.5 * (np.percentile(hd[:, 1], 0.2) + np.percentile(hd[:, 1], 99.8))
    return hd, z0, H, cy
def front(hd, z0, H, cy, zf, off, hw=0.0025):
    m = (np.abs(hd[:, 2] - (z0 + zf * H)) < hw * H)
    out = []
    for s in ((-1, 1) if off > 0 else (1,)):
        mm = m & (np.abs(hd[:, 1] - (cy + s * off * H)) < hw * H)
        if mm.any(): out.append(hd[mm, 0].min())
    return float(np.mean(out)) if out else float('nan')
for tag in sys.argv[1:]:
    hd, z0, H, cy = read(tag)
    tip = min(front(hd, z0, H, cy, zf, 0.0) for zf in np.arange(0.846, 0.866, 0.002))
    print(f'{tag}: depth behind the nose\'s tip (share of H x 1000) at distances beside the mid line; half breadth; head\'s depth front to back')
    print('  height  part              ' + ' '.join('%5.3f' % o for o in OFF) + ' | half breadth | front to back')
    for zf, name in ROWS:
        m = (np.abs(hd[:, 2] - (z0 + zf * H)) < 0.0025 * H)
        hb = 0.5 * (hd[m, 1].max() - hd[m, 1].min()) / H if m.any() else float('nan')
        fb = (hd[m, 0].max() - hd[m, 0].min()) / H if m.any() else float('nan')
        print('  %5.3f   %-17s ' % (zf, name) + ' '.join('%5.1f' % ((front(hd, z0, H, cy, zf, o) - tip) / H * 1000) for o in OFF) + ' |  %5.3f       | %5.3f' % (hb, fb))
    # the ears: the vertices that stand farther out than the skull's breadth above them (at 0.905 H)
    m = (np.abs(hd[:, 2] - (z0 + 0.905 * H)) < 0.003 * H); sk = 0.5 * (hd[m, 1].max() - hd[m, 1].min())
    for zf in np.arange(0.900, 0.838, -0.004):
        m = (np.abs(hd[:, 2] - (z0 + zf * H)) < 0.002 * H)
        if not m.any(): continue
        hb = 0.5 * (hd[m, 1].max() - hd[m, 1].min())
        # the cheek's breadth where it faces the front: the widest point not farther back than 0.035 H behind the tip
        mf = m & (hd[:, 0] < tip + 0.035 * H)
        fbw = 0.5 * (hd[mf, 1].max() - hd[mf, 1].min()) if mf.any() else float('nan')
        print('  ear rows %5.3f: half breadth %5.3f H; of the face\'s front part (to 0.035 H behind the tip) %5.3f H' % (zf, hb / H, fbw / H))
