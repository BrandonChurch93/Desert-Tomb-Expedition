"""lit33.py <glb on fist charts> <its plain shape, for the fists' points> <out glb>: round 33 TEST ONLY, never a candidate and never installed. Writes a copy of the glb in which each triangle of the far (z-) fist reads the BAKED
torch light of the near fist's triangle at the mirrored place (mirror plane through the midpoint of the two fists' centres, across the line joining them): the far fist's triangles get
their own three points (copies, every attribute equal) whose second UV is that near triangle's second-UV centre. Positions, normals, tangents, first UVs, every other point and piece stay
equal. It answers one question by a still: how the far hand's FORM reads in gold when it holds the light the near hand holds. Prints what differs."""
import sys, json, hashlib, numpy as np
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, save_glb
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1')
import seen33
src, plain, out = sys.argv[1:4]; j, pb = load_glb(src); d = pb[0]
P = d['POSITION'].astype(np.float64); I = d['I']; cls = seen33.classes(plain, P); far = cls == 2; near = cls == 1
tf = far[I].all(1); tn = near[I].all(1); cf = P[far].mean(0); cn = P[near].mean(0); n = (cn - cf) / np.linalg.norm(cn - cf); m = (cn + cf) / 2
C = P[I[tf]].mean(1); Cm = C - 2 * ((C - m) @ n)[:, None] * n[None, :]; NC = P[I[tn]].mean(1); dist, k = cKDTree(NC).query(Cm); uvn = d['TEXCOORD_1'][I[tn]].mean(1)[k]
d2 = {}; base = len(P); sel = I[tf].reshape(-1)
for key in d:
    if key == 'I': continue
    d2[key] = np.concatenate([d[key], d[key][sel]], 0)
d2['TEXCOORD_1'][base:] = np.repeat(uvn, 3, 0); I2 = I.copy(); I2[tf] = base + np.arange(tf.sum() * 3).reshape(-1, 3); d2['I'] = I2
save_glb(out, j, [d2] + pb[1:]); j3, p3 = load_glb(out); o = p3[0]
r = {'what': 'TEST ONLY: far fist reads the near fist\'s baked light at the mirrored place', 'src': src, 'src_sha256': hashlib.sha256(open(src, 'rb').read()).hexdigest(), 'out': out, 'out_sha256': hashlib.sha256(open(out, 'rb').read()).hexdigest(), 'out_bytes': len(open(out, 'rb').read()),
     'points_before': int(base), 'points_after': int(len(o['POSITION'])), 'far_fist_triangles_relit': int(tf.sum()), 'near_fist_triangles': int(tn.sum()), 'mirror_normal': [round(float(v), 3) for v in n], 'mirror_through': [round(float(v), 3) for v in m],
     'distance_to_matched_near_triangle_mm_q50_q90_max': [round(float(v) * 1e3, 1) for v in (np.percentile(dist, 50), np.percentile(dist, 90), dist.max())],
     'first_points_equal_bytes_every_attribute': bool(all(np.array_equal(o[key][:base], d[key].astype(o[key].dtype)) for key in d if key != 'I')),
     'triangle_corners_equal_but_second_uv': bool(all(np.array_equal(o[key][o['I']], d[key][I]) for key in d if key not in ('I', 'TEXCOORD_1'))),
     'triangles_outside_far_fist_equal': bool(np.array_equal(o['I'][~tf], I[~tf])), 'second_uv_equal_outside_far_fist': bool(np.array_equal(o['TEXCOORD_1'][o['I'][~tf]], d['TEXCOORD_1'][I[~tf]])),
     'other_pieces_equal': bool(all(all(np.array_equal(x[key], y[key]) for key in x) for x, y in zip(pb[1:], p3[1:])))}
print(json.dumps(r, indent=1))
