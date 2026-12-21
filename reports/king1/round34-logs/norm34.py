"""norm34.py <state:glb on charts:plain glb> ...: round 34, by code only: are the far fist's stored normals the true ones of its surface, or wrong (flipped, or smoothed away from the surface)?
Per region (far fist, near fist, far forearm ring): angle between each point's stored normal and the area-weighted mean normal of the triangles that meet at it (from the winding);
share of triangles whose winding normal opposes the mean of their three stored normals (inside-out); and where the normals point: mean direction, median up (y), shares up-tilted."""
import sys, json, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb
out = {}
for a in sys.argv[1:]:
    st, glb, plain = a.split(':'); j, pr = load_glb(glb); d = pr[0]; P = d['POSITION'].astype(np.float64); N = d['NORMAL'].astype(np.float64); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); I = d['I']; cls = seen33.classes(plain, P)
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); acc = np.zeros_like(P)
    for k in range(3): np.add.at(acc, I[:, k], fn)
    # points split along chart seams share a place: gather the triangles of every point at one place
    key = np.round(P * 1e5).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); g = np.zeros((inv.max() + 1, 3)); np.add.at(g, inv, acc); G = g[inv]; G /= np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-12)
    ang = np.degrees(np.arccos(np.clip((G * N).sum(1), -1, 1))); fnu = fn / np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-15); opp = (fnu * N[I].mean(1)).sum(1) < 0
    cf = P[cls == 2].mean(0); cn = P[cls == 1].mean(0); out[st] = {}
    for name, m in (('far fist', cls == 2), ('near fist', cls == 1), ('far forearm ring', (cls == 5) & (np.linalg.norm(P - cf, axis=1) < 0.24) & (np.linalg.norm(P - cn, axis=1) > 0.2))):
        tm = m[I].all(1); r = {'points': int(m.sum()), 'triangles': int(tm.sum()), 'stored_vs_surface_normal_deg_q50_q90_max': [round(float(x), 1) for x in (*np.percentile(ang[m], [50, 90]), ang[m].max())],
             'share_points_over_30deg': round(float((ang[m] > 30).mean()), 3), 'share_triangles_inside_out': round(float(opp[tm].mean()), 4), 'mean_normal_xyz': [round(float(x), 2) for x in N[m].mean(0)],
             'normal_up_q10_50_90': [round(float(x), 2) for x in np.percentile(N[m][:, 1], [10, 50, 90])], 'share_up_over_0.3': round(float((N[m][:, 1] > 0.3).mean()), 2), 'share_toward_aisle_x_over_0.3': round(float((N[m][:, 0] > 0.3).mean()), 2)}
        out[st][name] = r; print(st, '%-17s' % name, r)
json.dump(out, open('/home/user/workspace/dte/out/work/king1/r34_norm.json', 'w'), indent=1)
