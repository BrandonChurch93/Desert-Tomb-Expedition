"""graft33.py <base glb (H3e)> <glb with the far hand laid anew> <out>: copies POSITION, NORMAL and TANGENT of the far (z-) fist's own eight pieces from the second into a copy of the
first; every other point, both UV sets, triangles and every other piece stay the base's. Prints what differs from the base, piece class by piece class."""
import sys, json, hashlib, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, save_glb, weld, components
from fistgold_king1 import fist_pieces
base, new, out = sys.argv[1:4]; j, pb = load_glb(base); j2, pn = load_glb(new); d, n = pb[0], pn[0]
P = d['POSITION'].astype(np.float64); I = d['I']; first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}
far = np.isin(lab, fist_pieces(P, lab, labs, cnt, cen, -1)[2]); near = np.isin(lab, fist_pieces(P, lab, labs, cnt, cen, +1)[2])
assert np.array_equal(d['I'], n['I']) and len(P) == len(n['POSITION'])
d2 = dict(d)
for k in ('POSITION', 'NORMAL', 'TANGENT'): a = d[k].copy(); a[far] = n[k][far]; d2[k] = a
save_glb(out, j, [d2] + pb[1:]); j3, p3 = load_glb(out); o = p3[0]
r = {'base': base, 'base_sha256': hashlib.sha256(open(base, 'rb').read()).hexdigest(), 'out': out, 'out_sha256': hashlib.sha256(open(out, 'rb').read()).hexdigest(), 'points': int(len(P)), 'far_hand_points': int(far.sum()),
     'far_hand_points_moved': int((np.linalg.norm(o['POSITION'].astype(np.float64) - P, axis=1) > 0)[far].sum()), 'most_moved_mm': round(float(np.linalg.norm(o['POSITION'].astype(np.float64) - P, axis=1).max() * 1e3), 1),
     'near_hand_points': int(near.sum()), 'near_hand_equal_bytes': bool(all(np.array_equal(o[k][near], d[k][near]) for k in d if k != 'I')),
     'every_point_outside_the_far_hand_equal_bytes': bool(all(np.array_equal(o[k][~far], d[k][~far]) for k in d if k != 'I')),
     'uv_sets_and_triangles_equal': bool(all(np.array_equal(o[k], d[k]) for k in ('TEXCOORD_0', 'TEXCOORD_1', 'I'))), 'other_pieces_equal': bool(all(all(np.array_equal(x[k], y[k]) for k in x) for x, y in zip(pb[1:], p3[1:])))}
print(json.dumps(r, indent=1))
