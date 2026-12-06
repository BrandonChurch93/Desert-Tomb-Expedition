"""pass W (diagnostic only; reads saved vertices, changes nothing, no Blender, no picture): where the upper lid's edge of a clay
take is jagged, by face index. The eye is sampled 0.175 mm apart as three of the clay cameras see it (parallel rays): 'front' (view G,
along the front axis), 'three-quarter' (view q, 45 degrees off the front from the minus y side) and 'profile' (view p, 90 degrees,
from the minus y side). Every face of the head at the eye's height can hide another one; at each sample the front-most face is
kept with its index. Read from that, for the part above the eye's middle height:
  gap     at a back-showing sample, how far behind it the first face turned to the viewer lies (mm);
  back    samples whose front-most face shows its back to the viewer (they stand dark and ragged in clay), and those faces;
  edge-on samples whose front-most face is turned less than 0.15 toward the viewer (their shade flips with the smallest change);
  step    front view only: down each column the height where the depth steps back most (lid to eye plane, over 0.7 mm); a tooth is
          a column whose step height leaves the median of its neighbours (4 mm to either side) by more than TOOTH mm.
A face is named by its row in the triangle list `f` of out/work/king7_J/<tag>_verts.npz (Blender's loop triangles of the shaped
mesh, as clay.py dumped it) and by its three vertex indices (the shaped mesh's own vertices; they find the polygon in the scene).
  open    samples of the sampled window where no face of the face (nearer than 0.06 H behind the nose tip) is met at all.
What-if, by code only (no scene, no sculpt, no picture): with DROP=B_away in the environment the faces of the ball-sized piece at
each eye (the connected piece that holds vertex 1092 or 5852) that look away from the front are left out before sampling.
usage: [DROP=B_away] eyelidW.py <tag> [TOOTH mm, default 1.5] [json out]"""
import sys, os, json, numpy as np
H = 3.5; tag = sys.argv[1]; TOOTH = float(sys.argv[2]) if len(sys.argv) > 2 else 1.5
EA, EL, EZ = 0.0125, 0.0215, 0.8755            # the eye's half breadth, its middle beside the mid line, its middle height (shares of H)
d = np.load(f'out/work/king7_J/{tag}_verts.npz'); v = d['v'].astype(float); f = d['f']
z0 = v[:, 2].min(); zf = (v[:, 2] - z0) / H
hm = (zf > 0.80) & (zf < 0.915); med = np.median(v[hm, 1]); m2 = hm & (np.abs(v[:, 1] - med) < 0.08 * H); cy = 0.5 * (np.percentile(v[m2, 1], 0.2) + np.percentile(v[m2, 1], 99.8))
lat0 = (v[:, 1] - cy) / H
row = (np.abs(zf - 0.8475) < 0.012) & (np.abs(lat0) < 0.004); tip = v[row, 0].min(); dep0 = (v[:, 0] - tip) / H
nrm = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); area = 0.5 * np.linalg.norm(nrm, axis=1); nu = nrm / np.maximum(np.linalg.norm(nrm, axis=1), 1e-20)[:, None]
S = 0.00005; mm = S * H * 1000.0; Z0, Z1 = 0.8730, 0.8890; nz = int((Z1 - Z0) / S); jz = int((EZ - Z0) / S)
cz = zf[f].mean(1); cl0 = lat0[f].mean(1); cd0 = dep0[f].mean(1)
def face(q, side): return {'tri': int(q), 'verts': [int(x) for x in f[q]], 'beside_H': round(float(side * cl0[q]), 5), 'height_H': round(float(cz[q]), 5),
                           'depth_H': round(float(cd0[q]), 5), 'area_mm2': round(float(area[q]) * 1e6, 2), 'normal_front_side_up': [round(float(-nu[q, 0]), 2), round(float(side * nu[q, 1]), 2), round(float(nu[q, 2]), 2)]}
out = {'tag': tag, 'tooth_mm': TOOTH, 'sample_mm': mm, 'eyes': {}}
# edges that belong to one face only (an open rim) or to more than two, among the faces of the eye region
reg = np.where((cz > Z0 - 0.003) & (cz < Z1 + 0.003) & (np.abs(cl0) > 0.002) & (np.abs(cl0) < 0.043) & (cd0 < 0.06))[0]
ed = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1); key = ed[:, 0].astype(np.int64) * 1000003 + ed[:, 1]
uq, cnt = np.unique(key, return_counts=True); cmap = dict(zip(uq.tolist(), cnt.tolist()))
kr = key.reshape(3, -1)[:, reg]; c1 = sum(1 for k in np.unique(kr) if cmap[int(k)] == 1); c3 = sum(1 for k in np.unique(kr) if cmap[int(k)] > 2)
print(f'{tag}: eye regions, both sides: faces {len(reg)}, edges on one face only (open rim) {c1}, edges on more than two faces {c3}')
out['open_rim_edges'] = c1; out['edges_on_more_than_two_faces'] = c3
occ = np.where((cz > Z0 - 0.004) & (cz < Z1 + 0.004))[0]
DROP = os.environ.get('DROP', '')
if DROP:
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    r_ = np.concatenate([f[:, 0], f[:, 1]]); c_ = np.concatenate([f[:, 1], f[:, 2]])
    lab = connected_components(coo_matrix((np.ones(len(r_)), (r_, c_)), shape=(len(v), len(v))), directed=False)[1]
    inB = np.isin(lab[f[:, 0]], [lab[1092], lab[5852]])
    gone = inB & (nu[:, 0] > 0) if DROP == 'B_away' else inB
    keep = ~gone; occ = occ[keep[occ]]
    print(f'{tag} what-if {DROP}: faces of the ball-sized pieces {int(inB.sum())}, left out {int(gone.sum())} (area {area[gone].sum() * 1e6:.0f} mm2)')
    out['what_if'] = {'drop': DROP, 'faces_left_out': int(gone.sum())}
for vname, ang in (('front', 0.0), ('three-quarter', 45.0), ('profile', 90.0)):
    for side, sname in ((1.0, 'plus y eye'), (-1.0, 'minus y eye')):
        th = np.radians(ang); dv = np.array([np.cos(th), np.sin(th), 0.0])      # the way the viewer looks (three-quarter: from minus x, minus y)
        wv = np.array([-np.sin(th), np.cos(th), 0.0])
        lat = side * lat0                                                         # the eye's own measure beside the mid line (for the thirds)
        acr = (v[:, 0] - tip) / H * wv[0] + (v[:, 1] - cy) / H * wv[1]            # across the picture
        dep = (v[:, 0] - tip) / H * dv[0] + (v[:, 1] - cy) / H * dv[1]            # away from the viewer
        fi = np.where((cz > Z0 - 0.003) & (cz < Z1 + 0.003) & (side * cl0 > 0.002) & (side * cl0 < 0.043) & (cd0 < 0.06))[0]
        if DROP: fi = fi[keep[fi]]
        a0, a1 = acr[f[fi]].min(), acr[f[fi]].max(); nl = int((a1 - a0) / S) + 1
        zb = np.full((nl, nz), 9.0); fid = np.full((nl, nz), -1, int); zt = np.full((nl, nz), 9.0)
        twd = -(nu[:, 0] * dv[0] + nu[:, 1] * dv[1])
        oc = occ[(acr[f[occ]].max(1) >= a0) & (acr[f[occ]].min(1) <= a1)]
        for i in oc:
            a, b, c = f[i]; P = np.array([[acr[a], zf[a], dep[a]], [acr[b], zf[b], dep[b]], [acr[c], zf[c], dep[c]]])
            i0, i1 = max(0, int((P[:, 0].min() - a0) / S)), min(nl - 1, int((P[:, 0].max() - a0) / S) + 1)
            j0, j1 = max(0, int((P[:, 1].min() - Z0) / S)), min(nz - 1, int((P[:, 1].max() - Z0) / S) + 1)
            if i1 < i0 or j1 < j0: continue
            gx, gy = np.meshgrid(a0 + (np.arange(i0, i1 + 1) + 0.5) * S, Z0 + (np.arange(j0, j1 + 1) + 0.5) * S, indexing='ij')
            den = (P[1, 1] - P[2, 1]) * (P[0, 0] - P[2, 0]) + (P[2, 0] - P[1, 0]) * (P[0, 1] - P[2, 1])
            if abs(den) < 1e-16: continue
            w0 = ((P[1, 1] - P[2, 1]) * (gx - P[2, 0]) + (P[2, 0] - P[1, 0]) * (gy - P[2, 1])) / den
            w1 = ((P[2, 1] - P[0, 1]) * (gx - P[2, 0]) + (P[0, 0] - P[2, 0]) * (gy - P[2, 1])) / den
            w2 = 1 - w0 - w1; ins = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
            dd = w0 * P[0, 2] + w1 * P[1, 2] + w2 * P[2, 2]
            sub = zb[i0:i1 + 1, j0:j1 + 1]; sf = fid[i0:i1 + 1, j0:j1 + 1]; up = ins & (dd < sub)
            sub[up] = dd[up]; sf[up] = i
            if twd[i] > 0:
                s2 = zt[i0:i1 + 1, j0:j1 + 1]; u2 = ins & (dd < s2); s2[u2] = dd[u2]
        ok = fid >= 0; toward = -(nu[:, 0] * dv[0] + nu[:, 1] * dv[1])            # 1 = the face looks straight at the viewer
        tw = np.where(ok, toward[fid], 1.0); sl = np.where(ok, side * cl0[fid], 0.0)   # the visible face's place beside the mid line
        upper = np.zeros_like(ok); upper[:, jz:] = True
        ineye = ok & upper & (sl > EL - EA - 0.002) & (sl < EL + EA + 0.002) & np.where(ok, cd0[fid] < 0.06, False)
        E = {}
        near_ = ok & np.where(ok, cd0[fid] < 0.06, False)
        E['open_samples_above_middle'] = int((~near_ & upper).sum()); E['open_samples_below_middle'] = int((~near_ & ~upper).sum())
        line = f'{tag} {vname}, {sname}: samples above the eye\'s middle height {int(ineye.sum())}'
        for third, (b0, b1) in (('inner', (EL - EA - 0.002, EL - EA / 3)), ('middle', (EL - EA / 3, EL + EA / 3)), ('outer', (EL + EA / 3, EL + EA + 0.002))):
            m = ineye & (sl >= b0) & (sl < b1)
            bk = m & (tw < 0); eo = m & (tw >= 0) & (tw < 0.15)
            fb = np.unique(fid[bk]); fe = np.unique(fid[eo])
            gp = (zt[bk] - zb[bk]) * H * 1000.0; gp = gp[gp < 1000]
            gtxt = f', gap behind median {np.median(gp):.1f} largest {gp.max():.1f} mm' if len(gp) else ''
            line += f' | {third} third: back {int(bk.sum())} samples ({bk.sum() * mm * mm:.1f} mm2) on {len(fb)} faces{gtxt}, edge-on {int(eo.sum())} ({eo.sum() * mm * mm:.1f} mm2) on {len(fe)}'
            E[third] = {'back_samples': int(bk.sum()), 'back_mm2': round(float(bk.sum() * mm * mm), 2), 'gap_behind_mm': [round(float(np.median(gp)), 2), round(float(gp.max()), 2)] if len(gp) else None, 'back_faces': [dict(face(q, side), samples=int((fid[bk] == q).sum())) for q in fb],
                        'edge_on_samples': int(eo.sum()), 'edge_on_faces': [dict(face(q, side), samples=int((fid[eo] == q).sum())) for q in fe]}
        print(line + f" | open samples above the middle {E['open_samples_above_middle']}, below {E['open_samples_below_middle']}")
        if vname == 'front':
            k = 4; top = int((EZ + 0.0085 - Z0) / S); lo = jz + int(0.0005 / S)
            e = np.full(nl, np.nan); st = np.full(nl, np.nan); ef = np.full(nl, -1, int)
            for i in range(nl):
                col = zb[i, lo:top]
                if (col > 8).any(): continue
                g = col[:-k] - col[k:]                      # depth lower minus depth higher: the step back going down
                j = int(np.argmax(g)); e[i] = Z0 + (lo + j + k / 2.0) * S; st[i] = g[j]; ef[i] = fid[i, lo + j + k // 2]
            w = int(round(4.0 / mm)); cols = a0 + (np.arange(nl) + 0.5) * S
            line = '    step (lid to eye plane):'
            for third, (b0, b1) in (('inner', (EL - EA, EL - EA / 3)), ('middle', (EL - EA / 3, EL + EA / 3)), ('outer', (EL + EA / 3, EL + EA))):
                ii = [i for i in range(nl) if b0 <= side * cols[i] < b1 and not np.isnan(e[i])]
                teeth = []
                for i in ii:
                    nb = e[max(0, i - w):i + w + 1]; nb = nb[~np.isnan(nb)]; r = (e[i] - np.median(nb)) * H * 1000.0
                    if abs(r) > TOOTH: teeth.append((i, r, int(ef[i])))
                runs = 0; last = -99
                for x in sorted(t[0] for t in teeth):
                    if x - last > 2: runs += 1
                    last = x
                fs = sorted(set(t[2] for t in teeth if t[2] >= 0))
                hh = np.array([e[i] for i in ii]); ss = np.array([st[i] for i in ii]) * 1000.0
                rough = float(np.sqrt(np.mean(np.diff(hh, 2) ** 2))) * H * 1000.0 if len(hh) > 3 else 0.0
                line += f' {third}: height {hh.min():.4f} to {hh.max():.4f} H, step {ss.min():.1f} to {ss.max():.1f} (median {np.median(ss):.1f}) thousandths of H, tooth columns {len(teeth)} of {len(ii)} in {runs} runs, largest {max([abs(t[1]) for t in teeth], default=0):.1f} mm, faces {len(fs)}, roughness {rough:.2f} mm;'
                E[third]['step'] = {'height_H': [round(float(hh.min()), 5), round(float(hh.max()), 5)], 'step_thousandths': [round(float(ss.min()), 2), round(float(np.median(ss)), 2), round(float(ss.max()), 2)],
                                    'tooth_columns': len(teeth), 'columns': len(ii), 'runs': runs, 'largest_mm': round(max([abs(t[1]) for t in teeth], default=0), 2), 'roughness_mm': round(rough, 3),
                                    'tooth_faces': [dict(face(q, side), columns=sum(1 for t in teeth if t[2] == q)) for q in fs]}
            print(line)
        out['eyes'][vname + ', ' + sname] = E
if len(sys.argv) > 3: json.dump(out, open(sys.argv[3], 'w'), indent=1)
