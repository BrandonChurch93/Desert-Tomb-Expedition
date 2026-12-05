"""pass L: the lower outline by code, no marks: T-E's outer breadth and edges against the mesh's in T-E's frame, rows 0.01 to 0.50 H.
usage: outline.py <verts.npz> ..."""
import sys, numpy as np
sys.path.insert(0, '/home/user/workspace/dte/out/work/king7_I')
_a, sys.argv = sys.argv[1:], sys.argv[:1]
import silh, silh2
hs = [0.90,0.89,0.88,0.87,0.86,0.855,0.85,0.845,0.84,0.835,0.83,0.825,0.82,0.815,0.81,0.805,0.80]
ps = [('T-E', silh2.runs(silh.mask_te(silh.TE), 367))] + [(a.split('/')[-1], silh2.runs(silh2.mesh_mask(a), 365)) for a in _a]
print('rows (H):              ' + ' '.join('%6.3f' % x for x in hs))
for name, p in ps:
    print('%-22s ' % name[:22] + ' '.join('%6.3f' % float(np.nanmedian(p['O'][int(1350 - x * 1210) - 2:int(1350 - x * 1210) + 3])) for x in hs))
