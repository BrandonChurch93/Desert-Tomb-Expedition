"""creases25.py <glb>: round 25, the shape under each mark, by code from the mesh as shipped (no picture read or drawn on).
Per region (the same world boxes as marks25.py, front of the head only): how sharply the surface turns.
 - own normals across shared edges (deg): the triangles' real fold
 - shading normals along edges (deg per mm): what the light sees
 - edge length (mm): the size of the facets"""
import sys, json, numpy as np
sys.path.insert(0, '.')
import glbio
j, prims = glbio.load(sys.argv[1]); d = prims[0]
P, N, I = d['POSITION'].astype(np.float64), d['NORMAL'].astype(np.float64), d['I']; CZ = -75.4
key = np.round(P * 20000).astype(np.int64); _, w = np.unique(key, axis=0, return_inverse=True); w = w.reshape(-1)
fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); area = 0.5 * np.linalg.norm(fn, axis=1); fnu = fn / np.maximum(2 * area, 1e-18)[:, None]
c = P[I].mean(1); a = c[:, 2] - CZ
front = float(np.percentile(P[(np.abs(P[:, 2] - CZ) < 0.03) & (P[:, 1] > -0.16) & (P[:, 1] < -0.08), 0], 99))
def reg(y0, y1, a0, a1): return (c[:, 1] > y0) & (c[:, 1] < y1) & (a > a0) & (a < a1) & (c[:, 0] > front - 0.20) & (fnu[:, 0] > 0)
REG = {'between the brows': reg(0.060, 0.110, -0.022, 0.022), 'along the nose': reg(-0.050, 0.085, -0.030, 0.030), 'under the mouth': reg(-0.180, -0.128, -0.055, 0.055),
       'forehead': reg(0.110, 0.150, -0.085, 0.085), 'lips': reg(-0.128, -0.095, -0.062, 0.062), 'cheek to jaw': reg(-0.21, -0.04, 0.05, 0.13) | reg(-0.21, -0.04, -0.13, -0.05)}
Ei = np.stack([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]], 1).reshape(-1, 2); E = np.sort(w[Ei], 1); ET = np.repeat(np.arange(len(I)), 3)
o = np.lexsort((E[:, 1], E[:, 0])); Es, ETs = E[o], ET[o]; same = (Es[1:] == Es[:-1]).all(1); pairs = np.stack([ETs[:-1][same], ETs[1:][same]], 1)
def ang(x, y): return np.degrees(np.arccos(np.clip((x * y).sum(-1), -1, 1)))
out = {}
print('%-18s %9s | own normals across edges, deg: median p90 max | over 20 deg | shading turn, deg/mm: median p90 | edge mm median' % ('region', 'triangles'))
for n, m in REG.items():
    pm = m[pairs[:, 0]] & m[pairs[:, 1]] & (area[pairs[:, 0]] > 1e-10) & (area[pairs[:, 1]] > 1e-10); dh = ang(fnu[pairs[pm, 0]], fnu[pairs[pm, 1]])
    em = np.repeat(m, 3); e = Ei[em]; ln = np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1) * 1000; ok = ln > 0.05
    tr = ang(N[e[ok, 0]], N[e[ok, 1]]) / ln[ok]
    out[n] = dict(triangles=int(m.sum()), dihedral_median=round(float(np.median(dh)), 1), dihedral_p90=round(float(np.percentile(dh, 90)), 1), dihedral_max=round(float(dh.max()), 1), edges_over_20=int((dh > 20).sum()), edges=int(len(dh)),
                  turn_median=round(float(np.median(tr)), 2), turn_p90=round(float(np.percentile(tr, 90)), 2), edge_mm=round(float(np.median(ln[ok])), 1))
    v = out[n]; print('%-18s %9d | %6.1f %6.1f %6.1f | %4d of %5d | %5.2f %5.2f | %5.1f' % (n, v['triangles'], v['dihedral_median'], v['dihedral_p90'], v['dihedral_max'], v['edges_over_20'], v['edges'], v['turn_median'], v['turn_p90'], v['edge_mm']))
json.dump(out, open('r24/creases25.json', 'w'), indent=1)
