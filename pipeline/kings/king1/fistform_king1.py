"""Round 30 TRIAL E (not installed, no acceptance): King 1's two fists drawn toward one broad form, on a copy of a built glb. Shape only; no map is touched.

    python3 pipeline/kings/king1/fistform_king1.py <glb in> <glb out> [strength 0..1, default 0.8] [breadth mm, default 8] [level, default 0.45] [hold from mm, default 2] [hold to mm, default 14] [buried over, default 0.93; 2 = no point held as buried] [farthest move mm, default 22]

Why (STATED from round 30's clay stills): seen close, each fist reads as a mitt of parallel bars: four fingers as four equal ridges with deep straight
grooves between, and the palm and back as three stepped blocks. Round 29's trial A worked on each finger by itself and left that reading.
What it does (numpy and scipy only, no bpy): for each hand the eight own pieces of the fist, the cuff pieces and the nearest rings of the forearm's skin are
taken together as one solid; that solid is blurred in space (a Gaussian of the given breadth) and the surface where the blur crosses the given level is
the hand's broad form: a groove narrower than the breadth is nearly filled there, a step between blocks becomes a slope, a sharp corner is rounded.
Each point of the fist's own pieces that lies on the outside (not buried in another piece) is moved the given share of its way to that broad form, so
the fingers stay as shallow grooves on one form instead of four bars. Points next to the rod are held (none within 2 mm of its surface moves; full
movement only beyond 14 mm), so the grip on the rod is as it was. The cuff, the arm, the rods and every other piece are not moved.
Normals of the moved points are turned by the change of their faces; tangents are set square to them again; both UV sets stay.
"""
import sys, os, json, hashlib
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from k1lib import load_glb, save_glb, weld, components
from fistgold_king1 import fist_pieces
from fingers_king1 import group_normals, contacts
H, MARGIN, HOLD0, STEP_MAX, FAR_MAX, BURIED, ISO_UNDER = 0.002, 0.03, (0.002, 0.014), 0.003, 0.022, 0.93, 0.68     # voxel (m); grid margin; rod hold from/to (m); largest step; largest move (m)


def samples(P, F, spacing, rs):
    e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; nrm = np.cross(e1, e2); ar = 0.5 * np.linalg.norm(nrm, axis=1); nrm /= np.maximum(2 * ar[:, None], 1e-15)
    n = max(int(ar.sum() / spacing ** 2), 200); t = rs.choice(len(F), n, p=ar / ar.sum()); r1, r2 = np.sqrt(rs.rand(n)), rs.rand(n)
    X = P[F[t, 0]] * (1 - r1)[:, None] + P[F[t, 1]] * (r1 * (1 - r2))[:, None] + P[F[t, 2]] * (r1 * r2)[:, None]
    return np.concatenate([X, P[np.unique(F)]]), np.concatenate([nrm[t], np.zeros((len(np.unique(F)), 3))])


def main():
    src, dst = sys.argv[1], sys.argv[2]; K = float(sys.argv[3]) if len(sys.argv) > 3 else 0.8; SIG = (float(sys.argv[4]) if len(sys.argv) > 4 else 8.0) * 1e-3; ISO = float(sys.argv[5]) if len(sys.argv) > 5 else 0.45
    HOLD = (float(sys.argv[6]) * 1e-3, float(sys.argv[7]) * 1e-3) if len(sys.argv) > 7 else HOLD0
    BUR = float(sys.argv[8]) if len(sys.argv) > 8 else BURIED
    FAR = float(sys.argv[9]) * 1e-3 if len(sys.argv) > 9 else FAR_MAX
    j, prims = load_glb(src); d = prims[0]
    P, I, N, T = d['POSITION'].astype(np.float64), d['I'], d['NORMAL'].astype(np.float64), d['TANGENT'].astype(np.float64)
    first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}
    size = dict(zip(labs.tolist(), cnt.tolist())); big = labs[np.argmax(cnt)]; skinF = I[(lab[I] == big).all(1)]; tl = lab[I[:, 0]]
    FN0 = group_normals(P, I, wid, nw)[wid]; P2 = P.copy(); hands = []; frames = []; rs = np.random.RandomState(30)
    for sgn in (+1, -1):
        mid, a, core, root, rodl = fist_pieces(P, lab, labs, cnt, cen, sgn); cm = np.isin(lab, core); ci = np.nonzero(cm)[0]
        fing = sorted([l for l in core if size[int(l)] == 504], key=lambda l: -float((cen[l] - mid) @ a)); thumb = [l for l in core if size[int(l)] == 392][0]; blocks = [l for l in core if size[int(l)] == 260]
        # the forearm's skin next to the wrist (rings 0 to 6 of triangles)
        rb = np.isin(lab, [l for l in root if size[int(l)] in (270, 292)]); skin = np.nonzero(lab == big)[0]
        near = skin[cKDTree(P[skin]).query(P[rb])[1]]; sel = np.zeros(nw, bool); sel[wid[near]] = True
        for r in range(6):
            f = sel[wid[skinF]].any(1); sel[wid[skinF[f]].ravel()] = True
        armF = skinF[sel[wid[skinF]].all(1)]
        lo, hi = P[cm].min(0) - MARGIN, P[cm].max(0) + MARGIN; shape = np.ceil((hi - lo) / H).astype(int) + 1
        gx = [lo[k] + H * np.arange(shape[k]) for k in range(3)]; X = np.stack(np.meshgrid(*gx, indexing='ij'), -1).reshape(-1, 3); occ = np.zeros(len(X), bool)
        depth = np.zeros(len(ci))                                   # how deep (m) each point of the fist lies inside another of its pieces
        for l in list(core) + list(root):
            F = I[tl == l]
            if len(F) < 4: continue
            S, Sn = samples(P, F, 0.002, rs); keep = np.linalg.norm(Sn, axis=1) > 0.5; S, Sn = S[keep], Sn[keep]
            if l in core:
                oth = lab[ci] != l; dd_, ii_ = cKDTree(S).query(P[ci[oth]]); sd_ = ((P[ci[oth]] - S[ii_]) * Sn[ii_]).sum(1); depth[oth] = np.maximum(depth[oth], np.where(sd_ < 0, -sd_, 0.0))
            bl, bh = S.min(0) - 1e-3, S.max(0) + 1e-3; inb = ((X >= bl) & (X <= bh)).all(1); idx = np.nonzero(inb)[0]
            dist, i = cKDTree(S).query(X[idx]); occ[idx[((X[idx] - S[i]) * Sn[i]).sum(1) < 0]] = True
        if len(armF):
            S, Sn = samples(P, armF, 0.002, rs); keep = np.linalg.norm(Sn, axis=1) > 0.5; S, Sn = S[keep], Sn[keep]
            dist, i = cKDTree(S).query(X, distance_upper_bound=0.03); ok = np.isfinite(dist); occ[np.nonzero(ok)[0][((X[ok] - S[i[ok]]) * Sn[i[ok]]).sum(1) < 0]] = True
        f = gaussian_filter(occ.reshape(shape).astype(np.float32), SIG / H, mode='nearest'); g = np.gradient(f, H)

        def at(Q):
            c = ((Q - lo) / H).T; return map_coordinates(f, c, order=1, mode='nearest'), np.stack([map_coordinates(gk, c, order=1, mode='nearest') for gk in g], 1)
        iso = ISO + (ISO_UNDER - ISO) * np.clip(depth / 0.003, 0, 1)      # a point that lay inside a neighbouring piece goes to a level a few mm under the broad form, so it stays under
        Q = P[ci].copy()
        for it in range(int(np.ceil(FAR / STEP_MAX)) + 8):
            fv, gv = at(Q); g2 = np.maximum((gv ** 2).sum(1), 1e-6); st = -(fv - iso)[:, None] * gv / g2[:, None]
            ln = np.linalg.norm(st, axis=1, keepdims=True); st *= np.minimum(1.0, STEP_MAX / np.maximum(ln, 1e-12)); Q += st
        fv, gv = at(Q); move = Q - P[ci]; dist = np.linalg.norm(move, axis=1)
        # which points may move: on the outside (not buried in the solid), landed on the broad form, not too far, and away from the rod
        f3 = gaussian_filter(occ.reshape(shape).astype(np.float32), 0.003 / H, mode='nearest')      # a point of the open surface has about half of its 3 mm neighbourhood solid, a groove's bottom up to 0.9, a buried point all of it
        buried = map_coordinates(f3, ((P[ci] - lo) / H).T, order=1, mode='nearest') > BUR
        R = P[lab == rodl] - mid; rr = float(np.median(np.linalg.norm(R - (R @ a)[:, None] * a, axis=1)))
        V = P[ci] - mid; al = V @ a; dr = np.linalg.norm(V - al[:, None] * a, axis=1) - rr; ra = (P[lab == rodl] - mid) @ a; onrod = (al > ra.min()) & (al < ra.max())
        t = np.clip((dr - HOLD[0]) / (HOLD[1] - HOLD[0]), 0, 1); wr = np.where(onrod, t * t * (3 - 2 * t), 1.0)
        okm = (~buried) & (np.abs(fv - iso) < 0.05) & (dist < FAR); w = K * wr * okm
        P2[ci] = P[ci] + move * w[:, None]
        frames.append((sgn, mid, a, fing, thumb, blocks, rodl))
        out_ = (move * FN0[ci]).sum(1) * w
        hands.append({'side_z': sgn, 'grid': shape.tolist(), 'voxel_mm': H * 1e3, 'solid_share_of_grid': round(float(occ.mean()), 4), 'fist_points': int(len(ci)), 'buried_points_held': int(buried.sum()), 'points_inside_a_neighbour_sent_under': int((depth > 0.001).sum()),
                      'points_not_landed_or_too_far_held': int(((~buried) & ~okm).sum()), 'points_held_at_the_rod': int(((wr < 1e-6) & okm).sum()), 'points_moved': int((np.linalg.norm(move * w[:, None], axis=1) > 1e-6).sum()),
                      'move_mm_q50_90_max': (np.percentile(np.linalg.norm(move * w[:, None], axis=1)[w > 0], [50, 90, 100]) * 1e3).round(2).tolist() if (w > 0).any() else None,
                      'moved_outward_share': round(float((out_[w > 0] > 0).mean()), 3), 'outward_mm_q10_50_90': (np.percentile(out_[w > 0], [10, 50, 90]) * 1e3).round(2).tolist(),
                      'fist_box_m': {'before': [P[cm].min(0).round(4).tolist(), P[cm].max(0).round(4).tolist()], 'after': [P2[cm].min(0).round(4).tolist(), P2[cm].max(0).round(4).tolist()]}})
    moved = np.linalg.norm(P2 - P, axis=1); touch = moved > 0
    q = np.round(N * 500).astype(np.int64); _, key = np.unique(np.concatenate([wid[:, None], q], 1), axis=0, return_inverse=True); key = key.ravel(); ng = int(key.max()) + 1
    G0, G1 = group_normals(P, I, key, ng), group_normals(P2, I, key, ng)
    N2 = N.copy(); N2[touch] = N[touch] + G1[key[touch]] - G0[key[touch]]; N2[touch] /= np.maximum(np.linalg.norm(N2[touch], axis=1, keepdims=True), 1e-20)
    T2 = T.copy(); tt = T[touch, :3] - N2[touch] * (T[touch, :3] * N2[touch]).sum(1, keepdims=True); T2[touch, :3] = tt / np.maximum(np.linalg.norm(tt, axis=1, keepdims=True), 1e-20)
    turn = np.degrees(np.arccos(np.clip((N[touch] * N2[touch]).sum(1), -1, 1)))
    FN1 = group_normals(P2, I, wid, nw)[wid]
    for h, (sgn, mid, a, fing, thumb, blocks, rodl) in zip(hands, frames):
        pieces = list(fing) + [thumb] + list(blocks); names = ['index', 'middle', 'ring', 'little', 'thumb', 'block1', 'block2', 'block3']
        R = P[lab == rodl] - mid; rr = float(np.median(np.linalg.norm(R - (R @ a)[:, None] * a, axis=1)))
        b, af = contacts(P, FN0, lab, pieces, names, mid, a, rr), contacts(P2, FN1, lab, pieces, names, mid, a, rr); h['rod_radius_mm'] = round(rr * 1e3, 1)
        h['pairs_touching_before'] = int(sum(v['points_inside'] > 0 for v in b.values())); h['pairs_touching_before_and_after'] = int(sum(b[k]['points_inside'] > 0 and af[k]['points_inside'] > 0 for k in b))
        h['pairs_lost'] = [k for k in b if b[k]['points_inside'] > 0 and af[k]['points_inside'] == 0]
        h['rod_surface_points_inside_pieces'] = {k: [b[k]['points_inside'], af[k]['points_inside']] for k in b if k.startswith('rod surface')}
    log = {'what': 'round 30 TRIAL E, not installed', 'in': src, 'in_sha256': hashlib.sha256(open(src, 'rb').read()).hexdigest(), 'strength': K, 'breadth_mm': SIG * 1e3, 'level': ISO, 'rod_hold_mm': [HOLD[0] * 1e3, HOLD[1] * 1e3], 'buried_over': BUR, 'farthest_move_mm': FAR * 1e3,
           'hands': hands, 'points_moved': int(touch.sum()), 'move_mm': {'max': float(moved.max() * 1e3), 'mean_of_moved': float(moved[touch].mean() * 1e3)},
           'normal_turn_deg': {'max': float(turn.max()), 'mean': float(turn.mean())}, 'body_skin_points_moved': int(touch[lab == big].sum()),
           'pieces_moved': sorted(set(int(size[int(l)]) for l in np.unique(lab[touch]))), 'pieces_moved_count': int(len(np.unique(lab[touch]))),
           'whole_model_box_m': {'before': [P.min(0).round(4).tolist(), P.max(0).round(4).tolist()], 'after': [P2.min(0).round(4).tolist(), P2.max(0).round(4).tolist()]},
           'triangles': int(len(I)), 'points': int(len(P))}
    d2 = dict(d); d2['POSITION'] = P2.astype(np.float32); d2['NORMAL'] = N2.astype(np.float32); d2['TANGENT'] = T2.astype(np.float32)
    for kk in ('POSITION', 'NORMAL', 'TANGENT'): d2[kk][~touch] = d[kk][~touch]
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True); save_glb(dst, j, [d2] + prims[1:]); j3, p3 = load_glb(dst)
    log['other_pieces_equal'] = bool(all(all(np.array_equal(x[kk], y[kk]) for kk in x) for x, y in zip(prims[1:], p3[1:])))
    log['unmoved_points_equal'] = bool(all(np.array_equal(p3[0][kk][~touch], d[kk][~touch]) for kk in ('POSITION', 'NORMAL', 'TANGENT', 'TEXCOORD_0', 'TEXCOORD_1')))
    log['uv_sets_and_triangles_equal'] = bool(all(np.array_equal(p3[0][kk], d[kk]) for kk in ('TEXCOORD_0', 'TEXCOORD_1', 'I')))
    log.update({'out': dst, 'out_sha256': hashlib.sha256(open(dst, 'rb').read()).hexdigest(), 'out_bytes': os.path.getsize(dst), 'in_bytes': os.path.getsize(src)})
    json.dump(log, open(os.path.splitext(dst)[0] + '.form.json', 'w'), indent=1); print(json.dumps(log, indent=1))


if __name__ == '__main__':
    main()
