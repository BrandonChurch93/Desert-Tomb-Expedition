"""pass P, point 2: the face's depth by code, from the clay's own vertices (<tag>_verts.npz of clay.py; no picture).
Forward = toward the figure's front (-x). All as shares of the head's height (chin's lower edge to the cap's crown, T-E's frame: 0.1499 H).
- brow's overhang past the eyes: the brow's front (the most forward point, 0.883 to 0.897 H, over each eye) minus the eye's surface
  (the front surface in the eye's opening, median over cells).
- lips' stand before the chin: the lips' front (mid line, 0.822 to 0.8325 H, under the nose) minus the chin's front (mid line, 0.803 to 0.815 H).
- nose: breadth of the bridge (0.868 H) and of the wings (0.846 H): where the front surface stands 0.0015 H or more before the cheek's.
- cheek's hollow: the cheekbone's front (0.858 to 0.866 H, 0.040 to 0.050 H aside) minus the cheek's under it (0.830 to 0.842 H, 0.034 to 0.042 H aside).
usage: faceprof.py <verts.npz> [...]"""
import sys, numpy as np
H, Z0 = 3.5, -2.8
def run(p):
    z = np.load(p); v = z['v'].astype(float)
    h = (v[:, 2] - Z0) / H
    head = v[h > 0.80]
    cy = float(np.median(v[h > 0.90, 1])); cx = float(np.median(v[h > 0.90, 0]))
    lat = (head[:, 1] - cy) / H; hh = (head[:, 2] - Z0) / H; fw = -(head[:, 0] - cx) / H
    HEADH = 0.1499
    def front(l0, l1, z0, z1, both=True):
        m = (hh >= z0) & (hh <= z1) & ((np.abs(lat) >= l0) & (np.abs(lat) <= l1) if both else (lat >= l0) & (lat <= l1))
        return float(fw[m].max()) if m.any() else float('nan')
    def surf(l0, l1, z0, z1, n=6):
        # the front surface over a field: cells, the most forward vertex in each, the median of the cells
        out = []
        for a in np.linspace(l0, l1, n + 1)[:-1]:
            for b in np.linspace(z0, z1, n + 1)[:-1]:
                for s in (1, -1):
                    m = (s * lat >= a) & (s * lat < a + (l1 - l0) / n) & (hh >= b) & (hh < b + (z1 - z0) / n)
                    if m.any(): out.append(fw[m].max())
        return float(np.median(out)) if out else float('nan')
    brow = front(0.016, 0.036, 0.883, 0.897); eye = surf(0.020, 0.032, 0.873, 0.880)
    lips = front(0.0, 0.006, 0.822, 0.8325); chin = front(0.0, 0.006, 0.803, 0.815); nose = front(0.0, 0.006, 0.840, 0.856)
    def breadth(zc):
        cheek = surf(0.024, 0.030, zc - 0.002, zc + 0.002, 2)
        w = []
        for s in (1, -1):
            best = 0.0
            for a in np.arange(0.0, 0.024, 0.001):
                m = (s * lat >= a) & (s * lat < a + 0.001) & (hh >= zc - 0.002) & (hh <= zc + 0.002)
                if m.any() and fw[m].max() >= cheek + 0.0015: best = a + 0.001
            w.append(best)
        return w[0] + w[1]
    chb = front(0.040, 0.050, 0.858, 0.866); hol = surf(0.034, 0.042, 0.830, 0.842, 3)
    print(p.split('/')[-1])
    print('  brow overhang past the eyes: %.4f H = %.3f of the head (brow front %.4f, eye surface %.4f)' % (brow - eye, (brow - eye) / HEADH, brow, eye))
    print('  lips stand before the chin:  %.4f H = %.3f of the head (lips %.4f, chin %.4f; nose tip %.4f = %.3f of the head before the lips)' % (lips - chin, (lips - chin) / HEADH, lips, chin, nose, (nose - lips) / HEADH))
    print('  nose breadth: bridge %.4f H = %.3f of the head; wings %.4f H = %.3f of the head' % (breadth(0.868), breadth(0.868) / HEADH, breadth(0.846), breadth(0.846) / HEADH))
    print('  cheekbone before the cheek under it: %.4f H = %.3f of the head' % (chb - hol, (chb - hol) / HEADH))
    print('  mid line, front by height: ' + ' '.join('%.3f:%.4f' % (b, front(0.0, 0.005, b - 0.0025, b + 0.0025)) for b in np.arange(0.800, 0.905, 0.005)))
for a in sys.argv[1:]: run(a)
