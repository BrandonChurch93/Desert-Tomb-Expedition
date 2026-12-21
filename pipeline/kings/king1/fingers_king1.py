"""Round 29 TRIAL A (not installed, no acceptance): the fingers and thumb of King 1's two fists given a hand's own unevenness, on a copy of a built glb.

    python3 pipeline/kings/king1/fingers_king1.py <glb in> <glb out> [strength, default 1.0]

Why (MEASURED on the trial W): each fist's four fingers are four equal closed bars of 504 points, 58 mm thick, stacked along the rod in equal steps of
37 mm with their long sides parallel; the thumb is one even arch. From the walker's side they read as four equal straight ridges.
What it does (numpy only, no bpy; only the four finger pieces and the thumb piece of each fist move, each as one closed piece, so nothing is torn):
 fingers  unequal thickness along the stack (the little finger the thinnest), restacked from the index finger's upper edge with the share of overlap
          they had, so each still sits into its neighbour; a small fan (each turned a little about the line toward the viewer, so the grooves between
          them are not parallel); the outer ends set on an arc (the part of a finger that lies on its rod keeps its place); on the side that shows, a knuckle swelling, a crease behind it and a pad toward the
          palm, each at its own place per finger; the visible side thinner than the buried side, so the grooves are deeper.
 thumb    a taper toward the tip, a knuckle, two shallow joints, and a bend downward across the fingers from its base.
Kept as they are: the three blocks of palm and back of each hand, the wrists, cuffs, rods and discs, arms, body, face, crown, every other piece, all
triangles, all UVs, the one material, the maps. Normals and tangents are re-made as fists_king1.py re-makes them, only for the points moved.
The log gives, for every pair of pieces of a fist and for the rod, whether they touched before and touch after (points of one inside the other).
"""
import sys, os, json, hashlib
import numpy as np
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from k1lib import load_glb, save_glb, weld, components
from lipchin_king1 import ss, group_normals
from fistgold_king1 import fist_pieces

THICK = (1.00, 1.07, 0.96, 0.78)             # each finger's thickness along the stack, index to little, as a share of what it was
FAN_DEG = (3.0, 1.0, -1.0, -4.0)             # turn of each finger about the line toward the viewer
ARC_OUT_MM = (-5.0, 3.0, 0.0, -13.0)         # outer end of each finger, along the line away from the palm
ARC_FRONT_MM = (0.0, 5.0, 2.0, -6.0)         # each finger toward the viewer
KNUCKLE_AT = (0.70, 0.86, 0.78, 0.60)        # where round the finger the knuckle sits (radians from the outer end toward the viewer)
KNUCKLE_MM, CREASE_MM, PAD_MM = 8.0, 4.0, 5.0
HOLD_MM = (12.0, 40.0)                        # within the first of the rod's line a finger keeps its place; beyond the second it takes the whole arc
THIN_SHOWN = 0.12                             # the visible side of a finger thinner by this share
THUMB_TAPER, THUMB_KNUCKLE_MM, THUMB_JOINT, THUMB_BEND_DEG = 0.24, 7.0, 0.07, 8.0


def rot(axis, ang):
    a = axis / np.linalg.norm(axis); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * (K @ K)


def gauss(x, c, w):
    return np.exp(-((x - c) / w) ** 2)


def inside(X, Pb, Nb):
    """for points X: are they inside the closed piece with points Pb and normals Nb (side of the nearest point's own face), and how deep (m)"""
    dist, i = cKDTree(Pb).query(X)
    sd = ((X - Pb[i]) * Nb[i]).sum(1)
    return sd < 0, np.where(sd < 0, -sd, 0.0), dist


def contacts(P, N, lab, pieces, names, rod_mid, rod_a, rod_r):
    out = {}
    for i in range(len(pieces)):
        for k in range(i + 1, len(pieces)):
            A, B = lab == pieces[i], lab == pieces[k]
            ia, da, d1 = inside(P[A], P[B], N[B]); ib, db, d2 = inside(P[B], P[A], N[A])
            out[names[i] + '|' + names[k]] = {'points_inside': int(ia.sum() + ib.sum()), 'deepest_mm': round(float(max(da.max(), db.max()) * 1e3), 1),
                                              'nearest_points_mm': round(float(min(d1.min(), d2.min()) * 1e3), 1)}
    al = (P - rod_mid) @ rod_a
    for i, l in enumerate(pieces):
        A = lab == l; t = np.linspace(al[A].min(), al[A].max(), 24)[2:-2]
        e1 = np.cross(rod_a, [1.0, 0, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(rod_a, e1)
        X = np.concatenate([rod_mid + t[:, None] * rod_a + rod_r * (np.cos(w) * e1 + np.sin(w) * e2) for w in np.arange(8) * np.pi / 4])   # on the rod's own surface
        ia, da, d1 = inside(X, P[A], N[A])
        out['rod surface|' + names[i]] = {'points_inside': int(ia.sum()), 'of': int(len(X)), 'deepest_mm': round(float(da.max() * 1e3), 1)}
    return out


def main():
    src, dst = sys.argv[1], sys.argv[2]; K = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
    j, prims = load_glb(src); d = prims[0]
    P, I, N, T = d['POSITION'].astype(np.float64), d['I'], d['NORMAL'].astype(np.float64), d['TANGENT'].astype(np.float64)
    first, wid = weld(P); nw = int(wid.max()) + 1
    lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}
    size = dict(zip(labs.tolist(), cnt.tolist()))
    P2 = P.copy(); hands = []; frames = []
    for sgn in (+1, -1):
        mid, a, core, root, rodl = fist_pieces(P, lab, labs, cnt, cen, sgn)
        fing = sorted([l for l in core if size[int(l)] == 504], key=lambda l: -float((cen[l] - mid) @ a))        # index (upper) to little (lower)
        thumb = [l for l in core if size[int(l)] == 392][0]; blocks = [l for l in core if size[int(l)] == 260]
        bc = np.mean([cen[l] for l in blocks], 0); wc = np.mean([cen[l] for l in root if size[int(l)] > 100], 0)
        ax = []
        for l in fing:
            Q = P[lab == l]; ax.append(np.linalg.svd(Q - Q.mean(0), full_matrices=False)[2])
        n = np.mean([v[2] * np.sign(v[2] @ a) for v in ax], 0); n /= np.linalg.norm(n)                              # across the fingers (the stack)
        fc = np.mean([cen[l] for l in fing], 0)
        o = fc - bc; o -= (o @ n) * n; o /= np.linalg.norm(o)                                                       # away from the palm, in the fingers' plane
        p = np.cross(n, o); p = p if p[0] > 0 else -p                                                               # toward the viewer (he faces +x)
        # the stack: each finger's thickness and place along n, from the index finger's upper edge, with the share of overlap they had
        c0 = np.array([(cen[l] - mid) @ n for l in fing]); th0 = np.array([np.ptp(P[lab == l] @ n) for l in fing])
        share = float(np.mean((c0[:-1] - c0[1:]) / ((th0[:-1] + th0[1:]) / 2)))
        f = 1.0 + K * (np.array(THICK) - 1.0); th1 = th0 * f
        c1 = np.zeros(4); c1[0] = c0[0] + th0[0] / 2 - th1[0] / 2
        for i in range(1, 4): c1[i] = c1[i - 1] - share * (th1[i - 1] + th1[i]) / 2
        for i, l in enumerate(fing):
            m = lab == l; c = cen[l]; X = P[m] - c
            xn, xo, xp = X @ n, X @ o, X @ p
            ph = np.arctan2(xp, xo)                                                    # round the finger: 0 at the outer end, a quarter turn toward the viewer
            shown = ss(-0.020, 0.030, xo * 0.5 + xp * 0.87)                            # 1 on the side that shows, 0 where it lies against the palm
            kn, cr, pd = gauss(ph, KNUCKLE_AT[i], 0.34), gauss(ph, KNUCKLE_AT[i] + 0.85, 0.26), gauss(ph, KNUCKLE_AT[i] + 1.45, 0.36)
            g = f[i] * (1.0 - K * THIN_SHOWN * shown) * (1.0 + K * shown * (0.08 * kn - 0.10 * cr + 0.04 * pd))
            rad = K * shown * (KNUCKLE_MM * kn - CREASE_MM * cr + PAD_MM * pd) * 1e-3
            dr = P[m] - mid; dr = np.linalg.norm(dr - (dr @ a)[:, None] * a, axis=1); hold = ss(HOLD_MM[0] * 1e-3, HOLD_MM[1] * 1e-3, dr)   # 0 where the finger lies on its rod: that part keeps its place
            rad = rad * hold
            r = np.maximum(np.hypot(xo, xp), 1e-9)
            X2 = (xn * g)[:, None] * n + (xo * (1 + rad / r))[:, None] * o + (xp * (1 + rad / r))[:, None] * p
            X2 = X2 @ rot(p, np.radians(K * FAN_DEG[i]) * sgn).T
            P2[m] = c + X2 + (c1[i] - c0[i]) * n + (K * 1e-3 * hold)[:, None] * (ARC_OUT_MM[i] * o + ARC_FRONT_MM[i] * p)
        # the thumb
        m = lab == thumb; Q = P[m]; c = Q.mean(0); L = np.linalg.svd(Q - c, full_matrices=False)[2][0]
        x1 = (Q - c) @ L
        far = lambda sign: np.linalg.norm(c + sign * np.abs(x1).max() * L - wc)
        L = L if far(1) > far(-1) else -L; x1 = (Q - c) @ L                             # L runs from the base to the tip (the end farther from the wrist)
        u = (x1 - x1.min()) / np.ptp(x1)
        out_t = c - np.mean([cen[l] for l in core], 0); out_t -= (out_t @ L) * L; out_t /= np.linalg.norm(out_t)   # away from the fist, across the thumb
        R = (Q - c) - x1[:, None] * L; rr = np.maximum(np.linalg.norm(R, axis=1), 1e-9)
        sc = (1.0 - K * THUMB_TAPER * ss(0.40, 1.0, u)) * (1.0 - K * THUMB_JOINT * (gauss(u, 0.34, 0.07) + gauss(u, 0.70, 0.06)))
        face = np.clip((R / rr[:, None]) @ out_t, 0, 1)
        Q2 = x1[:, None] * L + R * sc[:, None] + (K * THUMB_KNUCKLE_MM * 1e-3 * gauss(u, 0.52, 0.11) * face)[:, None] * out_t
        vt = np.array([1.0, 0, 0]); vt -= (vt @ L) * L; vt /= np.linalg.norm(vt)       # toward the viewer, across the thumb
        piv = (x1.min() + 0.12 * np.ptp(x1)) * L
        down = -a - ((-a) @ L) * L                                                      # the tip is to go down the rod, across the fingers
        sg = 1.0 if (np.cross(vt, L) @ down) > 0 else -1.0
        ang = np.radians(K * THUMB_BEND_DEG) * sg * ss(0.12, 0.75, u)
        Q3 = np.empty_like(Q2)
        for an in np.unique(ang):
            k = ang == an; Q3[k] = (Q2[k] - piv) @ rot(vt, an).T + piv
        P2[m] = c + Q3
        frames.append((sgn, mid, a, fing, thumb, blocks, rodl))
        al = lambda X: (X - mid) @ a
        cm = np.isin(lab, core)
        hands.append({'side_z': sgn, 'stack_line': n.round(4).tolist(), 'away_from_palm': o.round(4).tolist(), 'toward_viewer': p.round(4).tolist(),
                      'overlap_share_kept': round(share, 4), 'finger_thickness_mm': [(th0 * 1e3).round(1).tolist(), [round(float(np.ptp(P2[lab == l] @ n) * 1e3), 1) for l in fing]],
                      'finger_steps_mm': [((c0[:-1] - c0[1:]) * 1e3).round(1).tolist(), ((c1[:-1] - c1[1:]) * 1e3).round(1).tolist()],
                      'fist_along_rod_m': [round(float(np.ptp(al(P[cm]))), 4), round(float(np.ptp(al(P2[cm]))), 4)],
                      'fist_top_along_rod_m': [round(float(al(P[cm]).max()), 4), round(float(al(P2[cm]).max()), 4)],
                      'fist_box_m': {'before': [P[cm].min(0).round(4).tolist(), P[cm].max(0).round(4).tolist()], 'after': [P2[cm].min(0).round(4).tolist(), P2[cm].max(0).round(4).tolist()]},
                      'thumb_length_m': [round(float(np.ptp(x1)), 4), round(float(np.ptp((P2[m] - c) @ L)), 4)]})
    moved = np.linalg.norm(P2 - P, axis=1)
    q = np.round(N * 500).astype(np.int64)
    _, key = np.unique(np.concatenate([wid[:, None], q], 1), axis=0, return_inverse=True); key = key.ravel(); ng = int(key.max()) + 1
    G0, G1 = group_normals(P, I, key, ng), group_normals(P2, I, key, ng)
    touch = moved > 0
    N2 = N.copy(); N2[touch] = N[touch] + G1[key[touch]] - G0[key[touch]]
    N2[touch] /= np.maximum(np.linalg.norm(N2[touch], axis=1, keepdims=True), 1e-20)
    T2 = T.copy(); tt = T[touch, :3] - N2[touch] * (T[touch, :3] * N2[touch]).sum(1, keepdims=True)
    T2[touch, :3] = tt / np.maximum(np.linalg.norm(tt, axis=1, keepdims=True), 1e-20)
    turn = np.degrees(np.arccos(np.clip((N[touch] * N2[touch]).sum(1), -1, 1)))
    # contact before and after, by the faces' own normals
    FN0, FN1 = group_normals(P, I, wid, nw)[wid], group_normals(P2, I, wid, nw)[wid]
    for h, (sgn, mid, a, fing, thumb, blocks, rodl) in zip(hands, frames):
        pieces = list(fing) + [thumb] + list(blocks); names = ['index', 'middle', 'ring', 'little', 'thumb', 'block1', 'block2', 'block3']
        R = P[lab == rodl] - mid; rr = float(np.median(np.linalg.norm(R - (R @ a)[:, None] * a, axis=1)))
        b, af = contacts(P, FN0, lab, pieces, names, mid, a, rr), contacts(P2, FN1, lab, pieces, names, mid, a, rr); h['rod_radius_mm'] = round(rr * 1e3, 1)
        h['contact'] = {k: {'before': b[k], 'after': af[k]} for k in b}
        h['pairs_touching_before'] = int(sum(v['points_inside'] > 0 for v in b.values()))
        h['pairs_touching_before_and_after'] = int(sum(b[k]['points_inside'] > 0 and af[k]['points_inside'] > 0 for k in b))
        h['pairs_lost'] = [k for k in b if b[k]['points_inside'] > 0 and af[k]['points_inside'] == 0]
    big = labs[np.argmax(cnt)]
    log = {'what': 'round 29 TRIAL A, not installed', 'in': src, 'in_sha256': hashlib.sha256(open(src, 'rb').read()).hexdigest(), 'strength': K,
           'settings': {'thickness': THICK, 'fan_deg': FAN_DEG, 'arc_out_mm': ARC_OUT_MM, 'arc_front_mm': ARC_FRONT_MM, 'knuckle_at_rad': KNUCKLE_AT, 'knuckle_crease_pad_mm': [KNUCKLE_MM, CREASE_MM, PAD_MM],
                        'thin_shown': THIN_SHOWN, 'hold_mm': HOLD_MM, 'thumb_taper_knuckle_mm_joint_bend_deg': [THUMB_TAPER, THUMB_KNUCKLE_MM, THUMB_JOINT, THUMB_BEND_DEG]},
           'hands': hands, 'points_moved': int(touch.sum()), 'move_mm': {'max': float(moved.max() * 1e3), 'mean_of_moved': float(moved[touch].mean() * 1e3)},
           'normal_turn_deg': {'max': float(turn.max()), 'mean': float(turn.mean())}, 'body_skin_points_moved': int(touch[lab == big].sum()),
           'pieces_moved': sorted(set(int(size[int(l)]) for l in np.unique(lab[touch]))), 'pieces_moved_count': int(len(np.unique(lab[touch]))),
           'whole_model_box_m': {'before': [P.min(0).round(4).tolist(), P.max(0).round(4).tolist()], 'after': [P2.min(0).round(4).tolist(), P2.max(0).round(4).tolist()]},
           'triangles': int(len(I)), 'points': int(len(P))}
    d2 = dict(d); d2['POSITION'] = P2.astype(np.float32); d2['NORMAL'] = N2.astype(np.float32); d2['TANGENT'] = T2.astype(np.float32)
    for kk in ('POSITION', 'NORMAL', 'TANGENT'): d2[kk][~touch] = d[kk][~touch]
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    save_glb(dst, j, [d2] + prims[1:])
    j3, p3 = load_glb(dst)
    log['other_pieces_equal'] = bool(all(all(np.array_equal(x[kk], y[kk]) for kk in x) for x, y in zip(prims[1:], p3[1:])))
    log['uv_and_triangles_equal'] = bool(all(np.array_equal(d[kk], p3[0][kk]) for kk in ('I', 'TEXCOORD_0', 'TEXCOORD_1')))
    log['all_points_not_moved_equal'] = bool(all(np.array_equal(d[kk][~touch], p3[0][kk][~touch]) for kk in ('POSITION', 'NORMAL', 'TANGENT')))
    head = P[:, 1] > -0.30
    log['head_and_crown_equal'] = bool(not touch[head].any())
    log['out'] = dst; log['out_sha256'] = hashlib.sha256(open(dst, 'rb').read()).hexdigest(); log['out_bytes'] = os.path.getsize(dst); log['in_bytes'] = os.path.getsize(src)
    json.dump(log, open(os.path.splitext(dst)[0] + '.fingers.json', 'w'), indent=1)
    print(json.dumps({k: v for k, v in log.items() if k != 'hands'}, indent=1))
    for h in hands:
        print(h['side_z'], 'thickness', h['finger_thickness_mm'], 'steps', h['finger_steps_mm'], 'along rod', h['fist_along_rod_m'], 'top', h['fist_top_along_rod_m'], 'thumb', h['thumb_length_m'],
              'pairs touching before', h['pairs_touching_before'], 'kept', h['pairs_touching_before_and_after'], 'lost', h['pairs_lost'])


if __name__ == '__main__':
    main()
