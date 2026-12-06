"""handover31.py <glb A> <glb A with the trial hands> <glb B> <glb out>: carries a hand trial made on shape A over to a state B that has A's own points at A's own places
(round 30's M2 states: W with points doubled on chart seams and other UVs), point for point by place. No map is made or touched; B's UVs, triangles and materials are kept.
A moved point takes the trial's place and normal; its tangent is B's own, set square to the new normal. Points of B that are not at a place of A stop the tool."""
import sys, os, json, hashlib, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, save_glb
a, h, b, out = sys.argv[1:5]; ja, pa = load_glb(a); jh, ph = load_glb(h); jb, pb = load_glb(b); A, H, B = pa[0], ph[0], pb[0]
key = {A['POSITION'][i].tobytes(): i for i in range(len(A['POSITION']) - 1, -1, -1)}
idx = np.array([key.get(B['POSITION'][i].tobytes(), -1) for i in range(len(B['POSITION']))]); assert (idx >= 0).all(), 'points of B not at a place of A: %d' % int((idx < 0).sum())
moved = np.any(H['POSITION'][idx] != A['POSITION'][idx], axis=1); d2 = dict(B); P = B['POSITION'].copy(); N = B['NORMAL'].copy(); T = B['TANGENT'].copy()
P[moved] = H['POSITION'][idx[moved]]; N[moved] = H['NORMAL'][idx[moved]]; n = N[moved].astype(np.float64); t = T[moved, :3].astype(np.float64); t = t - n * (t * n).sum(1, keepdims=True)
bad = np.linalg.norm(t, axis=1) < 1e-6
if bad.any(): t[bad] = np.cross(n[bad], [0.0, 1.0, 0.0]) + 1e-9
T[moved, :3] = (t / np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-20)).astype(np.float32); d2['POSITION'], d2['NORMAL'], d2['TANGENT'] = P, N, T
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); save_glb(out, jb, [d2] + pb[1:]); j3, p3 = load_glb(out)
log = {'what': 'round 31: trial hands carried to another state by place, no map made', 'A': a, 'A_with_hands': h, 'B': b, 'out': out, 'points_B': int(len(P)), 'points_moved_B': int(moved.sum()), 'points_moved_A': int(np.any(H['POSITION'] != A['POSITION'], axis=1).sum()),
       'uv_and_triangles_equal_to_B': bool(all(np.array_equal(p3[0][k], B[k]) for k in ('TEXCOORD_0', 'TEXCOORD_1', 'I'))), 'unmoved_equal_to_B': bool(all(np.array_equal(p3[0][k][~moved], B[k][~moved]) for k in ('POSITION', 'NORMAL', 'TANGENT'))),
       'other_pieces_equal': bool(all(all(np.array_equal(x[k], y[k]) for k in x) for x, y in zip(pb[1:], p3[1:]))), 'out_sha256': hashlib.sha256(open(out, 'rb').read()).hexdigest(), 'out_bytes': os.path.getsize(out), 'B_bytes': os.path.getsize(b)}
json.dump(log, open(os.path.splitext(out)[0] + '.handover.json', 'w'), indent=1); print(json.dumps(log, indent=1))
