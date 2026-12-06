# lipdiag25.py <king_left1.glb> [label]: round 25, by code from the mesh as shipped (no picture is read or drawn on).
# Logs the upper lip's triangle orientation and the face's normal continuity, so that a change of material is not taken for a change of shape:
#  - orientation: each triangle's own normal (from its winding) against straight ahead (+x) and against its corners' shading normals
#  - face-normal continuity: the angle between the own normals of two triangles that share an edge (points welded by place)
#  - shading-normal continuity: the angle between each corner's shading normal and its triangle's own normal; and, where two points lie in one place, between their shading normals (a seam)
#  - the lips' parting: the heights of the points along it (teeth), and how the shading normal turns across it
import sys, json, numpy as np, glbio
path = sys.argv[1]; label = sys.argv[2] if len(sys.argv) > 2 else path
j, prims = glbio.load(path); d = prims[0]
P, N, I = d['POSITION'].astype(np.float64), d['NORMAL'].astype(np.float64), d['I']
CZ = -75.4
key = np.round(P * 20000).astype(np.int64)                      # welded to 0.05 mm
_, w = np.unique(key, axis=0, return_inverse=True); w = w.reshape(-1)
fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); area = 0.5 * np.linalg.norm(fn, axis=1)
fnu = fn / np.maximum(2 * area, 1e-18)[:, None]
c = P[I].mean(1)
front = float(np.percentile(P[(np.abs(P[:, 2] - CZ) < 0.03) & (P[:, 1] > -0.16) & (P[:, 1] < -0.08), 0], 99))
out = {'file': label, 'triangles': int(len(I)), 'points': int(len(P)), 'lips_front_x': front}
def ang(a, b): return np.degrees(np.arccos(np.clip((a * b).sum(-1), -1, 1)))
def q(v): v = np.asarray(v); return {'n': int(len(v)), 'median': round(float(np.median(v)), 2), 'p90': round(float(np.percentile(v, 90)), 2), 'p99': round(float(np.percentile(v, 99)), 2), 'max': round(float(v.max()), 2)} if len(v) else {'n': 0}
REG = {
 'upper_lip': (np.abs(c[:, 2] - CZ) < 0.062) & (c[:, 1] > -0.118) & (c[:, 1] < -0.085) & (c[:, 0] > front - 0.035),
 'lower_lip': (np.abs(c[:, 2] - CZ) < 0.062) & (c[:, 1] > -0.150) & (c[:, 1] <= -0.118) & (c[:, 0] > front - 0.035),
 'mouth': (np.abs(c[:, 2] - CZ) < 0.075) & (c[:, 1] > -0.155) & (c[:, 1] < -0.080) & (c[:, 0] > front - 0.045),
 'cheek_to_jaw': (np.abs(c[:, 2] - CZ) > 0.060) & (np.abs(c[:, 2] - CZ) < 0.170) & (c[:, 1] > -0.230) & (c[:, 1] < -0.080) & (c[:, 0] > front - 0.20),
 'face': (np.abs(c[:, 2] - CZ) < 0.165) & (c[:, 1] > -0.225) & (c[:, 1] < 0.125) & (c[:, 0] > front - 0.20),
}
# edges -> the two triangles on each (welded points)
E = np.sort(np.stack([w[I[:, [0, 1]]], w[I[:, [1, 2]]], w[I[:, [2, 0]]]], 1).reshape(-1, 2), 1)
ET = np.repeat(np.arange(len(I)), 3)
o = np.lexsort((E[:, 1], E[:, 0])); E, ET = E[o], ET[o]
same = (E[1:] == E[:-1]).all(1)
pairs = np.stack([ET[:-1][same], ET[1:][same]], 1)
live = area > 1e-10                                            # triangles over 0.0001 mm2
for name, m in REG.items():
    r = {'triangles': int(m.sum())}
    r['area_mm2'] = q(area[m] * 1e6)
    r['slivers_under_0.01mm2'] = int((m & (area < 1e-8)).sum())
    r['face_backward (own normal x < 0)'] = int((m & live & (fnu[:, 0] < 0)).sum())
    vs = (fnu[:, None, :] * N[I]).sum(-1)                       # own normal against each corner's shading normal
    r['wound_against_shading (all 3 corners)'] = int((m & live & (vs < 0).all(1)).sum())
    r['corner_shading_vs_own_normal_deg'] = q(ang(np.repeat(fnu[m & live], 3, 0), N[I[m & live]].reshape(-1, 3)))
    pm = m[pairs[:, 0]] & m[pairs[:, 1]] & live[pairs[:, 0]] & live[pairs[:, 1]]
    dh = ang(fnu[pairs[pm, 0]], fnu[pairs[pm, 1]])
    r['dihedral_deg (own normals across shared edges)'] = q(dh); r['edges_over_30deg'] = int((dh > 30).sum()); r['edges_over_60deg'] = int((dh > 60).sum())
    vi = np.unique(I[m]); ww = w[vi]; o2 = np.argsort(ww); vi, ww = vi[o2], ww[o2]
    s2 = ww[1:] == ww[:-1]
    sa = ang(N[vi[:-1][s2]], N[vi[1:][s2]])
    r['points_sharing_a_place'] = int(s2.sum()); r['seam_shading_normal_deg'] = q(sa); r['seam_pairs_over_5deg'] = int((sa > 5).sum())
    # shading normals along edges: degrees turned per millimetre between an edge's two ends
    ed = np.unique(np.sort(np.concatenate([I[m][:, [0, 1]], I[m][:, [1, 2]], I[m][:, [2, 0]]]), 1), axis=0)
    L = np.linalg.norm(P[ed[:, 0]] - P[ed[:, 1]], axis=1); k = L > 2e-4
    r['shading_normal_turn_deg_per_mm'] = q(ang(N[ed[k, 0]], N[ed[k, 1]]) / (L[k] * 1e3))
    r['edge_mm'] = q(L[k] * 1e3)
    out[name] = r
# the parting: the lowest edge of the upper lip. Points of the mouth whose triangles include slivers, or that lie in the groove
mm = REG['mouth']; vi = np.unique(I[mm & (area < 1e-8)])
if len(vi):
    z = P[vi, 2] - CZ; y = P[vi, 1]; o3 = np.argsort(z)
    fit = np.polyval(np.polyfit(z, y, 4), z)
    out['parting'] = {'points_on_slivers': int(len(vi)), 'span_z_mm': [round(float(z.min() * 1e3), 1), round(float(z.max() * 1e3), 1)], 'height_off_a_smooth_line_mm': q(np.abs(y - fit) * 1e3), 'depth_x_behind_lips_front_mm': q((front - P[vi, 0]) * 1e3),
                      'shading_normals (mean x,y,z)': [round(float(v), 3) for v in N[vi].mean(0)]}
# the middle line under the mouth and on the brow: do the two halves' shading normals meet?
mid = np.where((np.abs(P[:, 2] - CZ) < 0.0006) & (P[:, 1] > -0.30) & (P[:, 1] < 0.13) & (P[:, 0] > front - 0.12))[0]
if len(mid):
    out['middle_line'] = {'points': int(len(mid)), 'mean_abs_normal_z': round(float(np.abs(N[mid, 2]).mean()), 4), 'max_abs_normal_z': round(float(np.abs(N[mid, 2]).max()), 4)}
print(json.dumps(out, indent=1))
