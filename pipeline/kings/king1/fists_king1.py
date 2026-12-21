"""Round 28 TRIAL (not installed, no acceptance): King 1's two fists made shorter along the rods they hold, on a copy of a built glb.

    python3 pipeline/kings/king1/fists_king1.py <glb in> <glb out> [share 0..1, default 0.66]

Why (MEASURED on the installed glb): a fist's own pieces run 0.38 m along its rod (0.10 of his 3.5 m seen upright); on the approved sheet T-D a hand
stands about 0.05 of the figure's height along its rod (STATED: read from the unmarked sheet by eye, about 65 of 1294 rows). Across, the two agree.
What it does (numpy only, no bpy): each fist's own separate pieces (four fingers, the three blocks of the palm and back, the thumb) are scaled along
their rod's own line, about the point on that line at the lowest finger's lower edge (the wrist's side), by <share>. The pieces at the wrist (the root
block in the sleeve, the cuff, two small caps) follow only where they lie within 60 mm of the fist and stay where they are farther off.
Kept as they are: the rods and discs, both arms and sleeves, the body, face, crown, collar, robe, every other piece of the model, all triangles, all UVs,
the one material, the maps. Normals and tangents are re-made as lipchin_king1.py re-makes them, only for the points moved.
"""
import sys, os, json, hashlib
import numpy as np
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from k1lib import load_glb, save_glb, weld, components
from lipchin_king1 import ss, group_normals, CZ

CORE_SIZES, ROOT_SIZES = (504, 260, 392), (336, 270, 292, 24, 10)   # points in a fist's own pieces; in the pieces at its wrist
FOLLOW_M = 0.060                                                     # a wrist piece follows the fist fully where it touches it, not at all this far off


def main():
    src, dst = sys.argv[1], sys.argv[2]
    k = float(sys.argv[3]) if len(sys.argv) > 3 else 0.66
    j, prims = load_glb(src)
    d = prims[0]
    P, I, N, T = d['POSITION'].astype(np.float64), d['I'], d['NORMAL'].astype(np.float64), d['TANGENT'].astype(np.float64)
    first, wid = weld(P); nw = int(wid.max()) + 1
    lab = components(wid[I], nw)[wid]
    labs, cnt = np.unique(lab, return_counts=True)
    cen = {l: P[lab == l].mean(0) for l in labs}
    P2 = P.copy(); hands = []
    for sgn in (+1, -1):
        hl = [l for l, c in zip(labs, cnt) if c == 56 and np.sign(cen[l][2] - CZ) == sgn and np.ptp(P[lab == l, 1]) > 0.3]
        assert len(hl) == 1, hl
        H = P[lab == hl[0]]; mid = H.mean(0); a = np.linalg.svd(H - mid)[2][0]; a = a if a[1] > 0 else -a

        def off(l):
            v = cen[l] - mid; return float(np.linalg.norm(v - (v @ a) * a)), float(v @ a)
        near = lambda l, r: off(l)[0] < r and -0.45 < off(l)[1] < 0.15 and np.sign(cen[l][2] - CZ) == sgn and cen[l][1] < -0.45
        core = [l for l, c in zip(labs, cnt) if c in CORE_SIZES and near(l, 0.13)]
        root = [l for l, c in zip(labs, cnt) if c in ROOT_SIZES and near(l, 0.22)]
        fing = [l for l in core if cnt[list(labs).index(l)] == 504]
        assert len(fing) == 4 and len(core) == 8, (sgn, len(fing), len(core))
        cm = np.isin(lab, core); rm = np.isin(lab, root)
        al = (P - mid) @ a
        c0 = float(al[np.isin(lab, fing)].min())
        w = np.zeros(len(P)); w[cm] = 1.0
        dist = cKDTree(P[cm]).query(P[rm])[0]
        w[rm] = 1.0 - ss(0.0, FOLLOW_M, dist)
        ww = np.zeros(nw); cc = np.zeros(nw); np.add.at(ww, wid, w); np.add.at(cc, wid, 1); w = (ww / cc)[wid] * (cm | rm)   # one weight at a welded place
        P2 += ((k - 1.0) * w * (al - c0))[:, None] * a
        al2 = (P2 - mid) @ a
        hands.append({'side_z': sgn, 'rod_line': [round(float(v), 4) for v in a], 'scaled_about_m_along_rod': round(c0, 4), 'own_pieces': len(core), 'wrist_pieces': len(root),
                      'points_own': int(cm.sum()), 'points_wrist': int(rm.sum()), 'points_wrist_moved': int((w[rm] > 0).sum()),
                      'fist_along_rod_m': [round(float(np.ptp(al[cm])), 4), round(float(np.ptp(al2[cm])), 4)],
                      'fingers_along_rod_m': [round(float(np.ptp(al[np.isin(lab, fing)])), 4), round(float(np.ptp(al2[np.isin(lab, fing)])), 4)],
                      'fist_upright_m': [round(float(np.ptp(P[cm, 1])), 4), round(float(np.ptp(P2[cm, 1])), 4)],
                      'fist_across_m': [round(float(np.ptp(P[cm, 2])), 4), round(float(np.ptp(P2[cm, 2])), 4)],
                      'fist_front_x_m': [round(float(P[cm, 0].max()), 4), round(float(P2[cm, 0].max()), 4)],
                      'rod_foot_under_fist_m': [round(float(al[cm].min() - al[lab == hl[0]].min()), 4), round(float(al2[cm].min() - al[lab == hl[0]].min()), 4)]})
    moved = np.linalg.norm(P2 - P, axis=1)
    q = np.round(N * 500).astype(np.int64)
    _, key = np.unique(np.concatenate([wid[:, None], q], 1), axis=0, return_inverse=True); key = key.ravel(); ng = int(key.max()) + 1
    G0, G1 = group_normals(P, I, key, ng), group_normals(P2, I, key, ng)
    touch = np.zeros(len(P), bool)
    fm = (moved[I] > 0).any(1); touch[I[fm].ravel()] = True
    wt = np.zeros(nw, bool); wt[wid[touch]] = True; touch = wt[wid]
    N2 = N.copy()
    N2[touch] = N[touch] + G1[key[touch]] - G0[key[touch]]
    N2[touch] /= np.maximum(np.linalg.norm(N2[touch], axis=1, keepdims=True), 1e-20)
    T2 = T.copy()
    tt = T[touch, :3] - N2[touch] * (T[touch, :3] * N2[touch]).sum(1, keepdims=True)
    T2[touch, :3] = tt / np.maximum(np.linalg.norm(tt, axis=1, keepdims=True), 1e-20)
    turn = np.degrees(np.arccos(np.clip((N[touch] * N2[touch]).sum(1), -1, 1)))
    big = labs[np.argmax(cnt)]
    log = {'what': 'round 28 TRIAL, not installed', 'in': src, 'in_sha256': hashlib.sha256(open(src, 'rb').read()).hexdigest(), 'share_along_rod': k, 'follow_m': FOLLOW_M,
           'hands': hands, 'points_moved': int((moved > 0).sum()), 'move_mm': {'max': float(moved.max() * 1e3), 'mean_of_moved': float(moved[moved > 0].mean() * 1e3)},
           'normals_remade': int(touch.sum()), 'normal_turn_deg': {'max': float(turn.max()), 'mean': float(turn.mean())},
           'body_skin_points_moved': int((moved[lab == big] > 0).sum()), 'body_skin_normals_remade': int(touch[lab == big].sum()),
           'whole_model_box_m': {'before': [P.min(0).round(4).tolist(), P.max(0).round(4).tolist()], 'after': [P2.min(0).round(4).tolist(), P2.max(0).round(4).tolist()]},
           'triangles': int(len(I)), 'points': int(len(P))}
    d2 = dict(d); d2['POSITION'] = P2.astype(np.float32); d2['NORMAL'] = N2.astype(np.float32); d2['TANGENT'] = T2.astype(np.float32)
    for kk in ('POSITION', 'NORMAL', 'TANGENT'):
        keep = ~touch if kk != 'POSITION' else moved == 0
        d2[kk][keep] = d[kk][keep]
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    save_glb(dst, j, [d2] + prims[1:])
    j3, p3 = load_glb(dst)
    log['other_pieces_equal'] = bool(all(all(np.array_equal(x[kk], y[kk]) for kk in x) for x, y in zip(prims[1:], p3[1:])))
    log['uv_and_triangles_equal'] = bool(all(np.array_equal(d[kk], p3[0][kk]) for kk in ('I', 'TEXCOORD_0', 'TEXCOORD_1')))
    log['all_points_not_moved_equal'] = bool(all(np.array_equal(d[kk][~touch], p3[0][kk][~touch]) for kk in ('POSITION', 'NORMAL', 'TANGENT')))
    head = P[:, 1] > -0.30
    log['head_and_crown_equal'] = bool(not touch[head].any() and all(np.array_equal(d[kk][head], p3[0][kk][head]) for kk in ('POSITION', 'NORMAL', 'TANGENT')))
    log['materials'] = [mm.get('name') for mm in j3.get('materials', [])]
    log['out'] = dst; log['out_sha256'] = hashlib.sha256(open(dst, 'rb').read()).hexdigest(); log['out_bytes'] = os.path.getsize(dst); log['in_bytes'] = os.path.getsize(src)
    json.dump(log, open(os.path.splitext(dst)[0] + '.shape.json', 'w'), indent=1)
    print(json.dumps(log, indent=1))


if __name__ == '__main__':
    main()
