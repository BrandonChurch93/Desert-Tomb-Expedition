"""seen32.py <plain glb> <charted glb> <orm before> <orm after> : by geometry and UV alone (no render), what share of each fist's SEEN surface, from the
walk, pass and front cameras at their native frame sizes, lies on map texels the treatment lowered, and how deep ("cavity" as surface.ts reads the channel:
1 - smoothstep(0.05, 0.6, occlusion)). Depth is resolved against the whole king at 8 x 8 samples a frame pixel in a window about each fist. Nothing is drawn."""
import sys, os, json, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, weld, components
from fistgold_king1 import fist_pieces
Image.MAX_IMAGE_PIXELS = None
L = np.array([-3.55, -1.0, -75.40]); Pp = np.array([0, -1.85, -71.277])
CAMS = {'walk': (Pp, L, 61.84, 765), 'pass': (np.array([0, -1.85, -75.40 + 0.6]), L, 61.84, 765), 'past': (np.array([0, -1.85, -78.6]), L, 61.84, 765),
        'front': (np.array([1.50, -1.035, -75.40]), np.array([-3.85, -1.035, -75.40]), 42.3, 1530)}
SS = 8
plain, charted, o0, o1 = sys.argv[1:5]
ja, pa = load_glb(plain); PA, IA = pa[0]['POSITION'], pa[0]['I']; first, wid = weld(PA); nw = int(wid.max()) + 1; lab = components(wid[IA], nw)[wid]
labs, cnt = np.unique(lab, return_counts=True); cen = {l: PA[lab == l].mean(0) for l in labs}
jb, pb = load_glb(charted); P, I, UV = pb[0]['POSITION'], pb[0]['I'], pb[0]['TEXCOORD_0']; labB = lab[cKDTree(PA).query(P)[1]]
A0 = np.asarray(Image.open(o0))[..., 0].astype(np.float64); A1 = np.asarray(Image.open(o1))[..., 0].astype(np.float64); R = A0.shape[0]
cav = lambda o: 1 - (lambda t: t * t * (3 - 2 * t))(np.clip((o / 255 - 0.05) / 0.55, 0, 1))
res = {}
for sgn, name in ((+1, 'chest side z+'), (-1, 'far side z-')):
    mid, a, core, root, rodl = fist_pieces(PA, lab, labs, cnt, cen, sgn); own = np.isin(labB, core); ownF = own[I].all(1); c3 = P[own].mean(0); rad = np.linalg.norm(P[own] - c3, axis=1).max()
    for view, (eye, look, fov, Ht) in CAMS.items():
        Wd = Ht * 16 / 9; fw = look - eye; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (Ht / 2) / np.tan(np.radians(fov) / 2)
        Q = P - eye; z = Q @ fw; sx = (Wd / 2 + f * (Q @ rt) / np.maximum(z, 1e-6)) * SS; sy = (Ht / 2 - f * (Q @ up) / np.maximum(z, 1e-6)) * SS
        x0, x1, y0, y1 = int(sx[own].min()) - 2, int(sx[own].max()) + 3, int(sy[own].min()) - 2, int(sy[own].max()) + 3; w, h = x1 - x0, y1 - y0
        zb = np.full((h, w), np.inf); tid = np.full((h, w), -1); bu = np.zeros((h, w, 2))
        tri = np.nonzero((z[I] > 0.1).all(1) & (sx[I].max(1) >= x0) & (sx[I].min(1) <= x1) & (sy[I].max(1) >= y0) & (sy[I].min(1) <= y1))[0]
        for t in tri:
            v = I[t]; px, py, pz = sx[v] - x0, sy[v] - y0, z[v]
            d = (px[1] - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (py[1] - py[0])
            if abs(d) < 1e-9: continue
            a0, a1, b0, b1 = max(int(np.floor(px.min())), 0), min(int(np.ceil(px.max())), w - 1), max(int(np.floor(py.min())), 0), min(int(np.ceil(py.max())), h - 1)
            if a1 < a0 or b1 < b0: continue
            xs, ys = np.meshgrid(np.arange(a0, a1 + 1) + 0.5, np.arange(b0, b1 + 1) + 0.5)
            w1 = ((xs - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (ys - py[0])) / d; w2 = ((px[1] - px[0]) * (ys - py[0]) - (xs - px[0]) * (py[1] - py[0])) / d; w0 = 1 - w1 - w2
            ins = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
            if not ins.any(): continue
            iz = w0 / pz[0] + w1 / pz[1] + w2 / pz[2]; zz = 1 / np.maximum(iz, 1e-9)                       # perspective-true depth and UV
            sub = zb[b0:b1 + 1, a0:a1 + 1]; take = ins & (zz < sub); sub[take] = zz[take]; tid[b0:b1 + 1, a0:a1 + 1][take] = t
            uu = (w0[..., None] * UV[v[0]] / pz[0] + w1[..., None] * UV[v[1]] / pz[1] + w2[..., None] * UV[v[2]] / pz[2]) * zz[..., None]
            bu[b0:b1 + 1, a0:a1 + 1][take] = uu[take]
        seen = (tid >= 0) & ownF[np.maximum(tid, 0)]; u = bu[seen]; c = np.clip((u[:, 0] * R).astype(int), 0, R - 1); r = np.clip((u[:, 1] * R).astype(int), 0, R - 1)
        k0, k1 = cav(A0[r, c]), cav(A1[r, c]); n = seen.sum() / SS ** 2
        cols = np.any(seen, 0); rows = np.any(seen, 1); pl = labB[I[tid[seen], 0]]; size = dict(zip(labs.tolist(), cnt.tolist()))
        bp = {'%d points, piece %d' % (size[int(l)], int(l)): [round(float((pl == l).sum() / SS ** 2), 1), round(float(((pl == l) & (k1 > 0.5)).sum() / SS ** 2), 1)] for l in core}
        res['%s, %s' % (name, view)] = {'seen_fist_area_frame_px': round(float(n), 1), 'box_frame_px_w_h': [round(float(cols.sum() / SS), 1), round(float(rows.sum() / SS), 1)],
                                       'mean_cavity_before': round(float(k0.mean()), 4), 'mean_cavity_after': round(float(k1.mean()), 4),
                                       'share_of_seen_area_with_cavity_over_0.25_after': round(float((k1 > 0.25).mean()), 4), 'share_over_0.5_after': round(float((k1 > 0.5).mean()), 4),
                                       'that_area_frame_px_over_0.5': round(float((k1 > 0.5).sum() / SS ** 2), 1), 'mean_occlusion_before_after': [round(float(A0[r, c].mean()), 1), round(float(A1[r, c].mean()), 1)], 'by_piece_seen_px_and_px_with_cavity_over_0.5': bp}
print(json.dumps(res, indent=1))
