"""pass W (numeric preview only; reads saved meshes, writes two text files, makes no scene, no sculpt, no picture; the saved
meshes stay untouched): what the eye of a clay take would measure if some faces of the ball-sized piece at each eye (the
connected piece that holds vertex 1092 or 5852) were left out of the take's pressing, i.e. kept where the comparison take U18 has
them. "Away" is judged on U18's places: the face's normal points away from the front (the viewer of view G). Variants:
  base          the take as saved
  away_faces    every vertex of the ball piece that belongs to at least one away face stays at U18's place
  away_strict   only vertices of the ball piece all of whose faces are away faces stay at U18's place
  ball_whole    every vertex of the ball piece stays at U18's place
  faces_out     the take's places, the away faces taken out of the mesh instead (as the build takes out never-seen faces)
  out3          the take's places; taken out: every face of the ball piece that, at the take's places, shows its back to a viewer on
                the eye's own temple side at 0, 45 or 90 degrees off the front
  strict_out3   away_strict's places; taken out: every face of the ball piece that shows its back to one of those three viewers there
Measured per variant, view (front G, three-quarter q, profile p; parallel rays, 0.175 mm) and eye, over the eye's whole height
band (0.8730 to 0.8890 H) and breadth: back-showing area (front-most face shows its back) by third, open area (no face nearer
than 0.06 H behind the nose tip is met), and against base: the area whose front-most depth changes by more than 0.5 mm, with the
largest change. usage: eyelid_whatifW.py <take> [list out] ; prints the table"""
import sys, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
H = 3.5; tag = sys.argv[1]; EA, EL, EZ = 0.0125, 0.0215, 0.8755
d = np.load(f'out/work/king7_J/{tag}_verts.npz'); vt = d['v'].astype(float); f = d['f']; vu = np.load('out/work/king7_J/U18_verts.npz')['v'].astype(float)
z0 = vt[:, 2].min(); zf0 = (vt[:, 2] - z0) / H
hm = (zf0 > 0.80) & (zf0 < 0.915); med = np.median(vt[hm, 1]); m2 = hm & (np.abs(vt[:, 1] - med) < 0.08 * H); cy = 0.5 * (np.percentile(vt[m2, 1], 0.2) + np.percentile(vt[m2, 1], 99.8))
row = (np.abs(zf0 - 0.8475) < 0.012) & (np.abs((vt[:, 1] - cy) / H) < 0.004); tip = vt[row, 0].min()
r_ = np.concatenate([f[:, 0], f[:, 1]]); c_ = np.concatenate([f[:, 1], f[:, 2]])
lab = connected_components(coo_matrix((np.ones(len(r_)), (r_, c_)), shape=(len(vt), len(vt))), directed=False)[1]
inB = np.isin(lab[f[:, 0]], [lab[1092], lab[5852]])
nU = np.cross(vu[f[:, 1]] - vu[f[:, 0]], vu[f[:, 2]] - vu[f[:, 0]]); away = inB & (nU[:, 0] > 0)
vB = np.zeros(len(vt), bool); vB[f[inB].ravel()] = True
vAny = np.zeros(len(vt), bool); vAny[f[away].ravel()] = True
vNot = np.zeros(len(vt), bool); vNot[f[inB & ~away].ravel()] = True; vStrict = vAny & ~vNot
def hybrid(mask):
    v = vt.copy(); v[mask] = vu[mask]; return v
sideB = np.where(lab[f[:, 0]] == lab[1092], 1.0, -1.0)
def away3(v):
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); m = np.zeros(len(f), bool)
    for th in (0.0, 45.0, 90.0): m |= (n[:, 0] * np.cos(np.radians(th)) - sideB * n[:, 1] * np.sin(np.radians(th))) > 0
    return inB & m
vS = hybrid(vStrict); o3 = away3(vt); o3s = away3(vS)
variants = [('base', vt, None), ('away_faces', hybrid(vAny), None), ('away_strict', vS, None), ('ball_whole', hybrid(vB), None), ('faces_out', vt, ~away), ('out3', vt, ~o3), ('strict_out3', vS, ~o3s)]
print(f'{tag}: faces of the ball pieces showing their back to a temple-side viewer at 0, 45 or 90 degrees: {int(o3.sum())} at the take\'s places, {int(o3s.sum())} at away_strict\'s places')
print(f'{tag}: ball pieces: {int(inB.sum())} triangles, {int(vB.sum())} vertices; away faces (judged on U18) {int(away.sum())} triangles; their vertices {int(vAny.sum())}, of them on away faces only {int(vStrict.sum())}')
print(f'{tag}: how far the take moved them from U18, mm: away-face vertices {np.linalg.norm(vt - vu, axis=1)[vAny].min() * 1000:.1f} to {np.linalg.norm(vt - vu, axis=1)[vAny].max() * 1000:.1f} (median {np.median(np.linalg.norm(vt - vu, axis=1)[vAny]) * 1000:.1f}); all ball vertices median {np.median(np.linalg.norm(vt - vu, axis=1)[vB]) * 1000:.1f}')
S = 0.00005; mm = S * H * 1000.0; Z0, Z1 = 0.8730, 0.8890; nz = int((Z1 - Z0) / S); jz = int((EZ - Z0) / S)
def frame(v): return (v[:, 1] - cy) / H, (v[:, 0] - tip) / H, (v[:, 2] - z0) / H
lat_b, dep_b, zf_b = frame(vt); czb = zf_b[f].mean(1); clb = lat_b[f].mean(1); cdb = dep_b[f].mean(1)
def raster(v, keep, dv, wv, a0, nl):
    lat0, dep0, zf = frame(v); cz = zf[f].mean(1); cd0 = dep0[f].mean(1); cl0 = lat0[f].mean(1)
    acr = dep0 * wv[0] + lat0 * wv[1]; dep = dep0 * dv[0] + lat0 * dv[1]
    nrm = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); nu = nrm / np.maximum(np.linalg.norm(nrm, axis=1), 1e-20)[:, None]; tw = -(nu[:, 0] * dv[0] + nu[:, 1] * dv[1])
    occ = np.where((cz > Z0 - 0.004) & (cz < Z1 + 0.004) & (keep if keep is not None else True))[0]
    A = acr[f[occ]]; occ = occ[(A.max(1) >= a0) & (A.min(1) <= a0 + nl * S)]
    zb = np.full((nl, nz), 9.0); fid = np.full((nl, nz), -1, int)
    for i in occ:
        a, b, c = f[i]; P = np.array([[acr[a], zf[a], dep[a]], [acr[b], zf[b], dep[b]], [acr[c], zf[c], dep[c]]])
        i0, i1 = max(0, int((P[:, 0].min() - a0) / S)), min(nl - 1, int((P[:, 0].max() - a0) / S) + 1)
        j0, j1 = max(0, int((P[:, 1].min() - Z0) / S)), min(nz - 1, int((P[:, 1].max() - Z0) / S) + 1)
        if i1 < i0 or j1 < j0: continue
        gx, gy = np.meshgrid(a0 + (np.arange(i0, i1 + 1) + 0.5) * S, Z0 + (np.arange(j0, j1 + 1) + 0.5) * S, indexing='ij')
        den = (P[1, 1] - P[2, 1]) * (P[0, 0] - P[2, 0]) + (P[2, 0] - P[1, 0]) * (P[0, 1] - P[2, 1])
        if abs(den) < 1e-16: continue
        w0 = ((P[1, 1] - P[2, 1]) * (gx - P[2, 0]) + (P[2, 0] - P[1, 0]) * (gy - P[2, 1])) / den
        w1 = ((P[2, 1] - P[0, 1]) * (gx - P[2, 0]) + (P[0, 0] - P[2, 0]) * (gy - P[2, 1])) / den
        w2 = 1 - w0 - w1; dd = w0 * P[0, 2] + w1 * P[1, 2] + w2 * P[2, 2]
        sub = zb[i0:i1 + 1, j0:j1 + 1]; sf = fid[i0:i1 + 1, j0:j1 + 1]; up = (w0 >= 0) & (w1 >= 0) & (w2 >= 0) & (dd < sub)
        sub[up] = dd[up]; sf[up] = i
    ok = fid >= 0
    return zb, fid, ok & np.where(ok, cd0[fid] < 0.06, False), np.where(ok, tw[fid], 1.0), np.where(ok, cl0[fid], 0.0), acr
rows = []
for vname, ang in (('front', 0.0), ('three-quarter', 45.0), ('profile', 90.0)):
    th = np.radians(ang); dv = np.array([np.cos(th), np.sin(th), 0.0]); wv = np.array([-np.sin(th), np.cos(th), 0.0])
    for side, sname in ((1.0, 'plus y'), (-1.0, 'minus y')):
        if vname == 'profile' and side > 0: continue                      # the far eye is hidden in profile
        fi = np.where((czb > Z0 - 0.003) & (czb < Z1 + 0.003) & (side * clb > 0.002) & (side * clb < 0.043) & (cdb < 0.06))[0]
        acr_b = dep_b * wv[0] + lat_b * wv[1]; a0, a1 = acr_b[f[fi]].min(), acr_b[f[fi]].max(); nl = int((a1 - a0) / S) + 1
        base = None
        for name, v, keep in variants:
            zb, fid, near, tw, cl, acr = raster(v, keep, dv, wv, a0, nl); sl = side * cl
            eye = near & (sl > EL - EA - 0.002) & (sl < EL + EA + 0.002); bk = eye & (tw < 0)
            th3 = [int((bk & (sl >= b0) & (sl < b1)).sum()) for b0, b1 in ((EL - EA - 0.002, EL - EA / 3), (EL - EA / 3, EL + EA / 3), (EL + EA / 3, EL + EA + 0.002))]
            if base is None: base = (zb.copy(), near.copy(), eye.copy())
            both = near & base[1] & (eye | base[2]); ch = np.abs(zb - base[0]) * H * 1000.0; chg = both & (ch > 0.5)
            opened = int((base[1] & ~near).sum())                          # met a near face in base, none now
            rows.append((vname, sname, name, [x * mm * mm for x in th3], int((~near).sum()) * mm * mm, opened * mm * mm, int(chg.sum()) * mm * mm, float(ch[chg].max()) if chg.any() else 0.0, int(bk.sum())))
print(f'{tag}: back-showing area by third (inner, middle, outer), whole height of the eye band, mm2 | open area in the window | newly open against base | area changed by more than 0.5 mm in depth against base (largest change)')
for vname, sname, name, th3, op, opened, chg, chm, nb in rows:
    print(f'   {vname:13s} {sname:7s} {name:11s} back {th3[0]:6.1f} {th3[1]:6.1f} {th3[2]:6.1f} (sum {sum(th3):6.1f}) | open {op:7.1f} | newly open {opened:6.1f} | changed {chg:7.1f} mm2 (largest {chm:5.1f} mm)')
tot = {}
for vname, sname, name, th3, op, opened, chg, chm, nb in rows:
    t = tot.setdefault(name, [0.0, 0.0, 0.0]); t[0] += sum(th3); t[1] += opened; t[2] += chg
for name, t in tot.items(): print(f'{tag} TOTAL over the five view-eye pairs, {name:11s}: back-showing {t[0]:6.1f} mm2, newly open {t[1]:6.1f} mm2, changed in depth {t[2]:7.1f} mm2')
if len(sys.argv) > 2:
    with open(sys.argv[2], 'w') as o:
        o.write(f'# {tag}: the away faces of the two ball-sized pieces (judged on U18 places: normal away from the front). tri = row of f in out/work/king7_J/{tag}_verts.npz; three vertex numbers; side; on away faces only = all three vertices belong to away faces only\n')
        for q in np.where(away)[0]:
            o.write(f"{q} {f[q, 0]} {f[q, 1]} {f[q, 2]} {'plus_y' if clb[q] > 0 else 'minus_y'} {int(vStrict[f[q]].all())}\n")
        o.write('# vertices that belong to at least one away face (number, 1 if on away faces only)\n')
        for i in np.where(vAny)[0]: o.write(f'v {i} {int(vStrict[i])}\n')
