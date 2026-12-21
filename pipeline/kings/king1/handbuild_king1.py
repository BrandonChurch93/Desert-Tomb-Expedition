"""Round 31 TRIAL H (not installed, no acceptance): King 1's fists re-laid as hands with their own structure, on a copy of a built glb. Shape only; no map is touched.

    python3 pipeline/kings/king1/handbuild_king1.py <glb in> <glb out> [hands: both | zm | zp, default both] [key=value ...]

Why (MEASURED on the trial W, in each hand's own frame: e away from the wrist, n out of the hand's back, b along the row of fingers toward the disc):
each finger is a closed tube of 36 rings of 14 points, 56 to 60 mm thick in the plane it curls in and about 47 mm wide along the row, laid as one even
loop of about 100 mm round the rod; the four loops are set off against one another along the row like stairs (20 to 52 mm from first to last); the thumb
is one arch 86 to 114 mm thick, twice a finger; the back of the hand is a slab that stands 15 to 20 mm over the fingers where they leave it. Seen from
the walker's side and from the front that reads as four rolls and an arch, not a hand.
What it does (numpy only, no bpy; one structural variation, no line is drawn and nothing is sharpened or darkened):
 fingers  every finger keeps its tube, its triangles and its place along the row, and is laid anew as three straight joints: it leaves the far edge of
          the hand's back at a knuckle that stands level with the back, runs forward and down over the rod (first joint), turns at a second knuckle,
          comes down and back under the rod (second joint) and its end joint lies back along the underside to the heel of the palm. The four knuckles
          lie on one soft arc (no stairs); the fingers differ in length (the little finger the shortest); each is as thick as it is wide and tapers.
 thumb    a slim thumb (half the old thickness) from the heel of the hand along the first finger's outer side, crossing before the rod where the rod
          leaves the fist, its end joint turned down on the first finger.
 palm     the block inside the closed fingers is laid as the palm: it fills the hollow the fingers close on, stands back from the outer fingers' sides
          (so the first and the little finger show their whole turn from the side) and runs on under the finger ends as the heel of the hand.
 back     (third take only, back_slab=1) the block of the hand's back is laid as one broad slab, flat on top and level with the knuckles, from the wrist to
          the knuckle row and as wide as the four fingers, so the back reads as one plane that ends in the knuckles and the fingers turn away from its edge.
Kept as they are: the block at the wrist, the block of the hand's back (but in the third take), the wrists, cuffs, rods and discs, arms, body, face, crown, every other piece,
all triangles, both UV sets, the one material, the maps. Normals of the points moved are made anew from their own faces; tangents are set square to them.
The log gives each hand's outer sizes before and after (so a change that only enlarges can be told), and what touches what and the rod, before and after.
"""
import sys, os, json, hashlib
import numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from k1lib import load_glb, save_glb, weld, components
from lipchin_king1 import ss, group_normals
from fistgold_king1 import fist_pieces
from fingers_king1 import contacts

# all lengths in metres, in the hand's own frame (e, n, b); the origin is the middle of the second finger's old loop
PRM = {
    'knuckle_back': 0.020,      # the knuckles' middles stand this far inside the far edge of the hand's back (along e)
    'knuckle_n': 0.070,         # and this high (n); with the finger's thickness the knuckle stands level with the back
    'arc_e': (-0.005, 0.0, -0.004, -0.014), 'arc_n': (-0.002, 0.0, -0.002, -0.008),       # the knuckles' arc, first finger to little finger
    'long': (0.94, 1.0, 0.95, 0.80), 'thick': (0.97, 1.0, 0.96, 0.86),                  # each finger's length and thickness
    'joints': ((-47.0, 0.066), (-112.0, 0.054), (-177.0, 0.042)),                        # each joint: its direction (degrees from e toward n) and length
    'root': (-0.042, -0.014),   # where the tube starts inside the hand's back, from the knuckle
    'r_in': 0.021, 'wide': 1.04, 'square': 2.3, 'smooth': 3,
    'thumb': ((-0.150, 0.000, -0.045), (-0.100, 0.028, -0.012), (-0.050, 0.046, 0.008), (0.000, 0.052, 0.012), (0.040, 0.040, 0.008), (0.062, 0.022, 0.002)),   # (e, n, b from the first finger's outer side)
    'thumb_r': (0.029, 0.020), 'thumb_square': 2.4,
    'palm_e': (-0.100, 0.030), 'palm_n': (-0.052, 0.048), 'palm_in': 0.008, 'palm_taper_n': 0.35,
    # third take (H3), off unless back_slab=1: the block of the hand's back laid anew as one broad slab, flat on top, from the wrist to the knuckle row
    'back_slab': 0, 'back_n': (-0.030, 0.089), 'back_far': 0.0, 'back_round': (0.30, 0.40), 'back_narrow_at_wrist': 0.10,
    # round 33 (far hand only, off at 0): the slab of the hand's back made thicker toward the knuckles and thinner toward the wrist by this share, so the back rises from the wrist to the knuckle row
    'back_rise': 0.0,
    # round 33 (far hand only; these defaults are H3e's own numbers): how much each finger swells at its knuckle, and how much thinner the tube is where it starts under the hand's back
    # (growing to full thickness at the knuckle), so a finger carried back over the hand reads as a knuckle with a low ridge behind it, not as a longer finger
    'knuckle_bulge': 0.14, 'root_thin': 0.0,
}


def tube(cen, r_in, r_b, helper, ns, square, flip):
    """shape_king1's tube with rounded ends, the same rings and points in the same order; r_in across the helper's line, r_b along it."""
    cen, r_in, r_b = np.asarray(cen, float), np.asarray(r_in, float), np.asarray(r_b, float)
    tg = np.gradient(cen, axis=0); tg /= np.maximum(np.linalg.norm(tg, axis=1, keepdims=True), 1e-12); q = (0.55, 0.85, 0.999)
    c2 = [cen[0] - tg[0] * r_in[0] * q_ for q_ in q[::-1]] + list(cen) + [cen[-1] + tg[-1] * r_in[-1] * q_ for q_ in q]
    k2 = [np.sqrt(1 - q_ * q_) for q_ in q[::-1]] + [1.0] * len(cen) + [np.sqrt(1 - q_ * q_) for q_ in q]
    ri = [r_in[0]] * 3 + list(r_in) + [r_in[-1]] * 3; rb = [r_b[0]] * 3 + list(r_b) + [r_b[-1]] * 3; t2 = [tg[0]] * 3 + list(tg) + [tg[-1]] * 3
    an = np.arange(ns) / ns * 2 * np.pi * (-1 if flip else 1); X = []
    ca, sa = np.sign(np.cos(an)) * np.abs(np.cos(an)) ** (2.0 / square), np.sign(np.sin(an)) * np.abs(np.sin(an)) ** (2.0 / square)
    for c_, k_, i_, b_, t_ in zip(c2, k2, ri, rb, t2):
        b1 = helper - (helper @ t_) * t_; b1 /= np.linalg.norm(b1); b2 = np.cross(t_, b1)
        X.append(c_ + k_ * (b_ * ca[:, None] * b1 + i_ * sa[:, None] * b2))
    return np.concatenate(X)


def block(mid, axes, half, e1, e2, nu=20, nv=12, taper=(0.0, 0.0)):
    """shape_king1's rounded block, the same points in the same order."""
    th = np.linspace(-np.pi / 2, np.pi / 2, nv + 1)[:, None]; ph = (np.arange(nu) / nu * 2 * np.pi)[None, :]; f = lambda v, e: np.sign(v) * np.abs(v) ** e
    L = np.stack([f(np.cos(th), e1) * f(np.cos(ph), e2), f(np.cos(th), e1) * f(np.sin(ph), e2), f(np.sin(th), e1) * np.ones_like(ph)], -1).reshape(-1, 3)
    L[:, 1] *= 1 - taper[0] * L[:, 0]; L[:, 2] *= 1 - taper[1] * L[:, 0]
    return mid + (L * np.asarray(half)) @ np.asarray(axes)


def resample(pts, n, passes):
    pts = np.asarray(pts, float); cl = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); tt = np.linspace(0, cl[-1], n)
    path = np.stack([np.interp(tt, cl, pts[:, k]) for k in range(pts.shape[1])], 1)
    for _ in range(passes): path[1:-1] = 0.25 * path[:-2] + 0.5 * path[1:-1] + 0.25 * path[2:]
    return path, tt / cl[-1], cl / cl[-1]


def volume(X, F):
    return float((np.cross(X[F[:, 0]], X[F[:, 1]]) * X[F[:, 2]]).sum() / 6)


def main():
    src, dst = sys.argv[1], sys.argv[2]; which = sys.argv[3] if len(sys.argv) > 3 else 'both'; prm = dict(PRM)
    for kv in sys.argv[4:]:
        k, v = kv.split('='); prm[k] = json.loads(v)
    g = lambda x, s: np.exp(-(x / s) ** 2)
    j, prims = load_glb(src); d = prims[0]
    P, I, N, T = d['POSITION'].astype(np.float64), d['I'], d['NORMAL'].astype(np.float64), d['TANGENT'].astype(np.float64)
    first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}
    size = dict(zip(labs.tolist(), cnt.tolist())); big = labs[np.argmax(cnt)]; tl = lab[I[:, 0]]
    FN0 = group_normals(P, I, wid, nw)[wid]; P2 = P.copy(); hands = []; frames = []
    for sgn in (+1, -1):
        mid, a, core, root, rodl = fist_pieces(P, lab, labs, cnt, cen, sgn)
        fing = sorted([l for l in core if size[int(l)] == 504], key=lambda l: -float((cen[l] - mid) @ a)); thumb = [l for l in core if size[int(l)] == 392][0]
        blocks = sorted([l for l in core if size[int(l)] == 260], key=lambda l: int(np.nonzero(lab == l)[0][0]))        # in the builder's order: wrist, back, palm
        frames.append((sgn, mid, a, fing, thumb, blocks, rodl))
        if (which == 'zm' and sgn > 0) or (which == 'zp' and sgn < 0): continue
        ix = {l: np.nonzero(lab == l)[0] for l in core}
        for l in core: assert (np.diff(ix[l]) == 1).all()
        RC = [P[ix[l]].reshape(36, 14, 3).mean(1) for l in fing]; nr = []
        for C in RC:
            v = np.linalg.svd(C - C.mean(0))[2][2]; nr.append(v if v @ a > 0 else -v)
        b = np.mean(nr, 0); b /= np.linalg.norm(b)
        Xb = P[ix[blocks[1]]].reshape(13, 20, 3); nn = Xb[12].mean(0) - Xb[0].mean(0); n = nn - (nn @ b) * b; n /= np.linalg.norm(n); e = np.cross(b, n)
        if (RC[1][18] - RC[1][0]) @ e < 0: e = -e
        Fr = np.stack([e, n, b]); O = RC[1].mean(0); to = lambda X: (X - O) @ Fr.T; back = lambda q: O + np.asarray(q) @ Fr
        bi = [float(to(C)[:, 2].mean()) for C in RC]; p = float(np.mean(-np.diff(bi)))
        q_back = to(P[ix[blocks[1]]]); e_edge = float(q_back[:, 0].max()); n_top = float(q_back[:, 1].max())
        allq = to(P[np.concatenate([ix[l] for l in core])]); box0 = [allq.min(0), allq.max(0)]; fq = to(P[np.concatenate([ix[l] for l in fing])]); tq = to(P[ix[thumb]])
        h = {'hand': 'z+' if sgn > 0 else 'z-', 'frame': {'e': e.round(4).tolist(), 'n': n.round(4).tolist(), 'b': b.round(4).tolist(), 'origin': O.round(4).tolist()}, 'pitch_mm': round(p * 1e3, 1),
             'rod_to_row_deg': round(float(np.degrees(np.arccos(a @ b))), 1), 'back_far_edge_e_mm': round(e_edge * 1e3, 1), 'back_top_n_mm': round(n_top * 1e3, 1),
             'before_mm': {'fist_box_e_n_b': [(box0[0] * 1e3).round(0).tolist(), (box0[1] * 1e3).round(0).tolist()], 'fingers_e': [round(float(fq[:, 0].min() * 1e3)), round(float(fq[:, 0].max() * 1e3))],
                           'fingers_n': [round(float(fq[:, 1].min() * 1e3)), round(float(fq[:, 1].max() * 1e3))], 'thumb_n': [round(float(tq[:, 1].min() * 1e3)), round(float(tq[:, 1].max() * 1e3))],
                           'thumb_b': [round(float(tq[:, 2].min() * 1e3)), round(float(tq[:, 2].max() * 1e3))],
                           'loop_middles_e': [round(float(to(C)[:, 0].mean() * 1e3), 1) for C in RC]}}
        rod_at = lambda bc: to(mid + ((bc - (mid - O) @ b) / (a @ b)) * a); h['rod_crosses_fingers_e_n_mm'] = [(rod_at(x)[:2] * 1e3).round(1).tolist() for x in bi]
        eK, nK = e_edge - prm['knuckle_back'], prm['knuckle_n']; kn = []

        def lay(l, X):
            F = I[tl == l] - ix[l][0]; old = P[ix[l]]
            if volume(X - X.mean(0), F) * volume(old - old.mean(0), F) < 0: return None
            return X
        for i, l in enumerate(fing):
            K = np.array([eK + prm['arc_e'][i], nK + prm['arc_n'][i]]); pts = [K + np.array(prm['root']), K]
            for ang, ln in prm['joints']:
                pts.append(pts[-1] + prm['long'][i] * ln * np.array([np.cos(np.radians(ang)), np.sin(np.radians(ang))]))
            path, f, fj = resample(pts, 30, prm['smooth']); kn.append((np.array(pts[1:]) * 1e3).round(1).tolist())
            r_in = prm['r_in'] * prm['thick'][i] * (1 - 0.22 * ss(fj[1], 1.0, f)) * (1 + prm['knuckle_bulge'] * g(f - fj[1], 0.05) + 0.10 * g(f - fj[2], 0.045) + 0.05 * g(f - fj[3], 0.04))
            if prm['root_thin']: r_in = r_in * (1 - prm['root_thin'] * (1 - ss(0.0, fj[1], f)))
            r_b = 0.5 * p * prm['wide'] * (1 - 0.14 * ss(fj[2], 1.0, f)) * (1.0 if i < 3 else 0.94)
            c3 = back(np.concatenate([path, np.full((30, 1), bi[i])], 1))
            X = lay(l, tube(c3, r_in, r_b, b, 14, prm['square'], False))
            if X is None: X = lay(l, tube(c3, r_in, r_b, b, 14, prm['square'], True))
            assert X is not None; P2[ix[l]] = X
        b_top = bi[0] + 0.5 * p * prm['wide']
        tp = np.array(prm['thumb']) + np.array([eK - 0.005, 0.0, b_top]); path, f, fj = resample(tp, 22, 2)
        r_t = prm['thumb_r'][0] + (prm['thumb_r'][1] - prm['thumb_r'][0]) * f + 0.003 * g(f - 0.45, 0.07) + 0.0025 * g(f - 0.75, 0.06) - 0.005 * ss(0.88, 1.0, f)
        X = lay(thumb, tube(back(path), r_t, r_t, b, 14, prm['thumb_square'], False))
        if X is None: X = lay(thumb, tube(back(path), r_t, r_t, b, 14, prm['thumb_square'], True))
        assert X is not None; P2[ix[thumb]] = X
        # the palm: the third block, laid in the hollow and under the finger ends
        pe = (prm['palm_e'][0] + eK - 0.005, prm['palm_e'][1] + eK - 0.005); pn = prm['palm_n']; bc = 0.5 * (bi[0] + bi[3]); hb = 0.5 * (bi[0] - bi[3]) + 0.5 * p * prm['wide'] - prm['palm_in']
        l = blocks[2]; old = P[ix[l]]; F = I[tl == l] - ix[l][0]; best = None
        for axes in ([e, b, n], [e, -b, n], [e, b, -n], [-e, b, n]):
            tap = (0.0, prm['palm_taper_n'] * (1 if axes[0] @ e > 0 else -1))
            X = block(back([0.5 * (pe[0] + pe[1]), 0.5 * (pn[0] + pn[1]), bc]), axes, [0.5 * (pe[1] - pe[0]), hb, 0.5 * (pn[1] - pn[0])], 0.45, 0.45, taper=tap)
            if volume(X - X.mean(0), F) * volume(old - old.mean(0), F) > 0:
                dd = float(np.abs(X - old).mean())
                if best is None or dd < best[0]: best = (dd, X)
        assert best is not None; P2[ix[l]] = best[1]
        if prm['back_slab']:
            # the hand's back: one broad slab, flat on top and level with the knuckles, from where the old block began at the wrist to the knuckle row, as wide as the four fingers
            l = blocks[1]; old = P[ix[l]]; F = I[tl == l] - ix[l][0]; best = None; be = (float(q_back[:, 0].min()), e_edge + prm['back_far']); bn = prm['back_n']; hw = 0.5 * (bi[0] - bi[3]) + 0.5 * p * prm['wide']
            for axes in ([e, b, n], [e, -b, n], [e, b, -n], [-e, b, n]):
                sg = 1 if axes[0] @ e > 0 else -1; tap = (-prm['back_narrow_at_wrist'] * sg, -prm['back_rise'] * sg)
                X = block(back([0.5 * (be[0] + be[1]), 0.5 * (bn[0] + bn[1]), bc]), axes, [0.5 * (be[1] - be[0]), hw / (1 + prm['back_narrow_at_wrist']), 0.5 * (bn[1] - bn[0])], prm['back_round'][0], prm['back_round'][1], taper=tap)
                if volume(X - X.mean(0), F) * volume(old - old.mean(0), F) > 0:
                    dd = float(np.abs(X - old).mean())
                    if best is None or dd < best[0]: best = (dd, X)
            assert best is not None; P2[ix[l]] = best[1]; qb = to(best[1]); h['back_slab_box_mm'] = [(qb.min(0) * 1e3).round(0).tolist(), (qb.max(0) * 1e3).round(0).tolist()]
        allq = to(P2[np.concatenate([ix[l] for l in core])]); box1 = [allq.min(0), allq.max(0)]; fq = to(P2[np.concatenate([ix[l] for l in fing])]); tq = to(P2[ix[thumb]])
        h['knuckle_row_e_n_mm'] = [round(eK * 1e3, 1), round(nK * 1e3, 1)]; h['finger_joint_points_e_n_mm'] = kn
        h['after_mm'] = {'fist_box_e_n_b': [(box1[0] * 1e3).round(0).tolist(), (box1[1] * 1e3).round(0).tolist()], 'fingers_e': [round(float(fq[:, 0].min() * 1e3)), round(float(fq[:, 0].max() * 1e3))],
                         'fingers_n': [round(float(fq[:, 1].min() * 1e3)), round(float(fq[:, 1].max() * 1e3))], 'thumb_n': [round(float(tq[:, 1].min() * 1e3)), round(float(tq[:, 1].max() * 1e3))],
                         'thumb_b': [round(float(tq[:, 2].min() * 1e3)), round(float(tq[:, 2].max() * 1e3))]}
        h['box_grew_mm_low_high'] = [((box0[0] - box1[0]) * 1e3).round(1).tolist(), ((box1[1] - box0[1]) * 1e3).round(1).tolist()]
        hands.append(h)
    moved = np.linalg.norm(P2 - P, axis=1); touch = moved > 0
    G1 = group_normals(P2, I, wid, nw)[wid]; N2 = N.copy(); N2[touch] = G1[touch]; N2[touch] /= np.maximum(np.linalg.norm(N2[touch], axis=1, keepdims=True), 1e-20)
    T2 = T.copy(); tt = T[touch, :3] - N2[touch] * (T[touch, :3] * N2[touch]).sum(1, keepdims=True)
    bad = np.linalg.norm(tt, axis=1) < 1e-6
    if bad.any(): tt[bad] = np.cross(N2[touch][bad], [0.0, 1.0, 0.0]) + 1e-9
    T2[touch, :3] = tt / np.maximum(np.linalg.norm(tt, axis=1, keepdims=True), 1e-20)
    FN1 = group_normals(P2, I, wid, nw)[wid]; done = {h['hand'] for h in hands}
    for sgn, mid, a, fing, thumb, blocks, rodl in frames:
        nm = 'z+' if sgn > 0 else 'z-'
        if nm not in done: continue
        h = [x for x in hands if x['hand'] == nm][0]
        pieces = list(fing) + [thumb] + list(blocks); names = ['index', 'middle', 'ring', 'little', 'thumb', 'wrist block', 'back block', 'palm block']
        R = P[lab == rodl] - mid; rr = float(np.median(np.linalg.norm(R - (R @ a)[:, None] * a, axis=1)))
        b0, af = contacts(P, FN0, lab, pieces, names, mid, a, rr), contacts(P2, FN1, lab, pieces, names, mid, a, rr); h['rod_radius_mm'] = round(rr * 1e3, 1)
        h['pairs_touching_before'] = int(sum(v['points_inside'] > 0 for k, v in b0.items() if not k.startswith('rod')))
        h['pairs_touching_after'] = int(sum(v['points_inside'] > 0 for k, v in af.items() if not k.startswith('rod')))
        h['pairs_lost'] = [k for k in b0 if not k.startswith('rod') and b0[k]['points_inside'] > 0 and af[k]['points_inside'] == 0]
        h['rod_surface_points_inside_pieces_before_after'] = {k: [b0[k]['points_inside'], af[k]['points_inside']] for k in b0 if k.startswith('rod surface')}
    log = {'what': 'round 31 TRIAL H, not installed', 'in': src, 'in_sha256': hashlib.sha256(open(src, 'rb').read()).hexdigest(), 'hands_laid': which, 'parameters': prm, 'hands': hands,
           'points_moved': int(touch.sum()), 'move_mm': {'max': float(moved.max() * 1e3), 'mean_of_moved': float(moved[touch].mean() * 1e3)}, 'body_skin_points_moved': int(touch[lab == big].sum()),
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
    json.dump(log, open(os.path.splitext(dst)[0] + '.hand.json', 'w'), indent=1); print(json.dumps(log, indent=1))


if __name__ == '__main__':
    main()
