"""groove30.py <glb> ...: how deep the grooves of each fist are, measured from the shape itself (no picture, no light).

For each hand the fist's eight own pieces are seen from the walker's eye (the walk's nearest look at the king) as a height field: every triangle is
sampled every 0.4 mm and the nearest sample to the eye is kept in each 1 mm cell. A groove is where that field lies under its own closing by a
disc 60 mm wide, about one finger of this statue's fist (the fist is about 210 by 280 mm), the same disc for every shape. Printed for each hand:
the share of the fist's seen area that lies more than 1 mm and more than 3 mm under, and the depth's median over the grooved cells, 90th centile and deepest (mm).
"""
import sys, os, json
import numpy as np
from scipy.ndimage import grey_closing, binary_erosion
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, weld, components
from fistgold_king1 import fist_pieces
EYE = np.array([0, -1.85, -71.277]); CELL = 0.001


def main():
    for g in sys.argv[1:]:
        j, prims = load_glb(g); d = prims[0]; P, I = d['POSITION'].astype(np.float64), d['I']
        first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}
        size = dict(zip(labs.tolist(), cnt.tolist())); tl = lab[I[:, 0]]; rs = np.random.RandomState(30); out = {}
        for sgn in (+1, -1):
            mid, a, core, root, rodl = fist_pieces(P, lab, labs, cnt, cen, sgn); F = I[np.isin(tl, core)]
            fw = EYE - mid; dist = float(np.linalg.norm(fw)); fw /= dist; rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
            e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; ar = 0.5 * np.linalg.norm(np.cross(e1, e2), axis=1)
            n = int(ar.sum() / 0.0004 ** 2); t = rs.choice(len(F), n, p=ar / ar.sum()); r1, r2 = np.sqrt(rs.rand(n)), rs.rand(n)
            X = P[F[t, 0]] * (1 - r1)[:, None] + P[F[t, 1]] * (r1 * (1 - r2))[:, None] + P[F[t, 2]] * (r1 * r2)[:, None] - mid
            u, v, h = X @ rt, X @ up, X @ fw                                   # h: toward the eye
            iu, iv = ((u - u.min()) / CELL).astype(int), ((v - v.min()) / CELL).astype(int); W_, H_ = iu.max() + 1, iv.max() + 1
            Z = np.full(W_ * H_, -np.inf); np.maximum.at(Z, iv * W_ + iu, h); Z = Z.reshape(H_, W_); seen = np.isfinite(Z)
            fwid = 0.06; k = int(round(fwid / CELL)) | 1; yy, xx = np.mgrid[:k, :k] - k // 2; disc = (yy ** 2 + xx ** 2) <= (k // 2) ** 2
            Zf = np.where(seen, Z, Z[seen].min()); C = grey_closing(Zf, footprint=disc); inner = binary_erosion(seen, iterations=3); dep = (C - Zf)[inner] * 1e3
            gr = dep > 1.0
            out['z+' if sgn > 0 else 'z-'] = {'seen_cells': int(inner.sum()), 'disc_mm': round(fwid * 1e3, 1), 'share_over_1mm': round(float(gr.mean()), 3), 'share_over_3mm': round(float((dep > 3).mean()), 3),
                                               'depth_mm_median_of_grooved': round(float(np.median(dep[gr])), 2) if gr.any() else 0.0, 'q90': round(float(np.percentile(dep, 90)), 2), 'deepest': round(float(dep.max()), 2),
                                               'eye_distance_m': round(dist, 2)}
        print(g); [print('  ', k_, json.dumps(v_)) for k_, v_ in out.items()]


if __name__ == '__main__':
    main()
