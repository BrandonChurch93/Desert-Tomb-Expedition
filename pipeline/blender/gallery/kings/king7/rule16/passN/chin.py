# pass N: the chin's lower edge from the mesh (clay npz: z up, soles -2.8, H 3.5, lateral y mid 75.4, faces -x): on the mid strip
# (within 0.010 H of the mid line) the front profile per 0.002 H; the chin's front is the foremost point in 0.795-0.830 H, its
# lower edge the first row under it that lies 0.012 H behind it. Prints the chin's lower edge, the figure's top and their gap.
import sys, numpy as np
d = np.load(sys.argv[1]); v = d['v']; H = 3.5
zz = (v[:, 2] + 2.8) / H; lat = np.abs(v[:, 1] - 75.4) / H
m = (lat < 0.010) & (zz > 0.78) & (zz < 0.84)
rows = np.arange(0.84, 0.78, -0.002); prof = []
for r in rows:
    k = m & (zz >= r - 0.002) & (zz < r)
    prof.append(v[k, 0].min() if k.any() else np.nan)
prof = np.array(prof)
sel = (rows <= 0.830) & (rows >= 0.795)
i0 = np.nanargmin(np.where(sel, prof, np.nan)); edge = None
for i in range(i0, len(rows)):
    if not np.isnan(prof[i]) and prof[i] - prof[i0] > 0.012 * H:
        edge = rows[i]; break
print('chin front at %.3f H; chin lower edge %.3f H; top %.3f; head (lower edge to top) %.3f H' % (rows[i0], edge if edge else -1, zz.max(), zz.max() - (edge if edge else 0)))
