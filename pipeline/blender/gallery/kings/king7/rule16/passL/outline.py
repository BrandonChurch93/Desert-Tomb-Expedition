"""pass L: the lower outline by code, no marks: T-E's outer breadth and edges against the mesh's in T-E's frame, rows 0.01 to 0.50 H.
usage: outline.py <verts.npz> ..."""
import sys, numpy as np
sys.path.insert(0, '/home/user/workspace/dte/out/work/king7_I')
_a, sys.argv = sys.argv[1:], sys.argv[:1]
import silh, silh2
hs = [0.48, 0.44, 0.40, 0.36, 0.32, 0.28, 0.24, 0.20, 0.17, 0.14, 0.12, 0.10, 0.09, 0.08, 0.07, 0.06, 0.05, 0.04, 0.03, 0.02, 0.01]
ps = [('T-E', silh2.runs(silh.mask_te(silh.TE), 367))] + [(a.split('/')[-1], silh2.runs(silh2.mesh_mask(a), 365)) for a in _a]
print('rows (H):              ' + ' '.join('%6.2f' % x for x in hs))
for name, p in ps:
    print('%-22s ' % name[:22] + ' '.join('%6.3f' % float(np.nanmedian(p['O'][int(1350 - x * 1210) - 2:int(1350 - x * 1210) + 3])) for x in hs))
