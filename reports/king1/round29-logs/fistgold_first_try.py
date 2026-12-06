"""Round 29 TRIAL B (not installed, no acceptance): King 1's two fists made to answer the torch as the gold of the adjoining wrist does, on a copy of a built glb.

    python3 pipeline/kings/king1/fistgold_king1.py <glb in> <glb out>

Why (MEASURED on the installed glb and its maps): every one of a fist's eight own pieces is unwrapped into one patch of about 57 x 57 texels of the 4096 map,
where the occlusion channel is a flat 205 of 255, the roughness about 100 and the normal map nearly flat. The skin of the forearm next to it reads about
90 in occlusion with its own grain. The loader gives one material and one set of maps to the whole king, so the fist is paler by its place in the maps alone.
What it does (numpy only, no bpy; the maps, the loader, the material and the room are not touched): for each fist, the first UV set (TEXCOORD_0: colour,
occlusion, roughness, metal, normal map) of its own pieces is laid anew inside a square of the map that the forearm's skin at that wrist already uses, at
the forearm's own texel density. Of all such squares the one is taken whose mean colour, occlusion, roughness and metal read nearest the median of the
skin in the five rings of triangles next to the wrist. The second UV set (the room's baked light) is not changed.
Tangents of those points are re-made for the new UVs. Positions, normals, triangles and every other piece stay as they are.
"""
import sys, os, json, hashlib
import numpy as np
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from k1lib import load_glb, save_glb, weld, components
from lipchin_king1 import CZ

CORE_SIZES, ROOT_SIZES = (504, 260, 392), (336, 270, 292, 24, 10)
RINGS, GRID, R0 = 8, 2048, 0.07     # rings of skin triangles grown from the wrist; grid for the search in the map; nominal radius for the lay (m)
WRIST_RINGS, SIDE_M = 5, 0.27      # the rings that count as the wrist's skin; the side of the square on the fist's surface (m): no fold is needed within it
MAPS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'assets', 'gallery', 'bay1', 'maps', 'king_left1_%s.png')


def fist_pieces(P, lab, labs, cnt, cen, sgn):
    hl = [l for l, c in zip(labs, cnt) if c == 56 and np.sign(cen[l][2] - CZ) == sgn and np.ptp(P[lab == l, 1]) > 0.3]
    assert len(hl) == 1, hl
    H = P[lab == hl[0]]; mid = H.mean(0); a = np.linalg.svd(H - mid)[2][0]; a = a if a[1] > 0 else -a

    def off(l):
        v = cen[l] - mid; return float(np.linalg.norm(v - (v @ a) * a)), float(v @ a)
    near = lambda l, r: off(l)[0] < r and -0.45 < off(l)[1] < 0.15 and np.sign(cen[l][2] - CZ) == sgn and cen[l][1] < -0.45
    core = [l for l, c in zip(labs, cnt) if c in CORE_SIZES and near(l, 0.13)]
    root = [l for l, c in zip(labs, cnt) if c in ROOT_SIZES and near(l, 0.22)]
    assert len(core) == 8, (sgn, len(core))
    return mid, a, core, root, hl[0]


def square_sizes(mask):
    """for every cell of the mask, the side of the largest square of set cells that ends (right, bottom) at it"""
    h, w = mask.shape; dp = np.zeros((h, w), np.int32)
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys.tolist(), xs.tolist()):
        dp[y, x] = 1 if (x == 0 or y == 0) else 1 + min(dp[y - 1, x], dp[y, x - 1], dp[y - 1, x - 1])
    return dp


def fold(x, L):
    m = np.mod(x, 2 * L); return L - np.abs(m - L)


def tangents(P, N, UV, F):
    e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]
    d1, d2 = UV[F[:, 1]] - UV[F[:, 0]], UV[F[:, 2]] - UV[F[:, 0]]
    det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; ok = np.abs(det) > 1e-14; r = np.where(ok, 1.0 / np.where(ok, det, 1.0), 0.0)
    t = (e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) * r[:, None]; b = (e2 * d1[:, 0:1] - e1 * d2[:, 0:1]) * r[:, None]
    ar = np.linalg.norm(np.cross(e1, e2), axis=1)[:, None]
    tn = np.linalg.norm(t, axis=1, keepdims=True); bn = np.linalg.norm(b, axis=1, keepdims=True)
    t = t / np.maximum(tn, 1e-20) * ar; b = b / np.maximum(bn, 1e-20) * ar
    Tv, Bv = np.zeros_like(P), np.zeros_like(P)
    for k in range(3): np.add.at(Tv, F[:, k], t); np.add.at(Bv, F[:, k], b)
    Tv = Tv - N * (Tv * N).sum(1, keepdims=True); ln = np.linalg.norm(Tv, axis=1, keepdims=True)
    w = np.where((np.cross(N, Tv) * Bv).sum(1) < 0, -1.0, 1.0)
    return Tv / np.maximum(ln, 1e-20), w, ln[:, 0] > 1e-12


def main():
    src, dst = sys.argv[1], sys.argv[2]
    j, prims = load_glb(src); d = prims[0]
    P, I, N, T = d['POSITION'].astype(np.float64), d['I'], d['NORMAL'].astype(np.float64), d['TANGENT'].astype(np.float64)
    UV = d['TEXCOORD_0'].astype(np.float64); UV2 = UV.copy()
    first, wid = weld(P); nw = int(wid.max()) + 1
    lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}
    big = labs[np.argmax(cnt)]
    Image.MAX_IMAGE_PIXELS = None
    maps = {k: np.asarray(Image.open(MAPS % k).convert('RGB')).astype(np.float64) for k in ('albedo', 'orm', 'normal')}

    def samp(img, uv):
        h, w = img.shape[:2]; return img[np.clip((uv[:, 1] % 1.0) * h, 0, h - 1).astype(int), np.clip((uv[:, 0] % 1.0) * w, 0, w - 1).astype(int)]
    skinF = I[(lab[I] == big).all(1)]
    changed = np.zeros(len(P), bool); hands = []
    for sgn in (+1, -1):
        mid, a, core, root, rodl = fist_pieces(P, lab, labs, cnt, cen, sgn)
        cm = np.isin(lab, core)
        rootblock = [l for l in root if cnt[list(labs).index(l)] in (270, 292)]
        rb = np.isin(lab, rootblock)
        skin = np.nonzero(lab == big)[0]
        near = skin[cKDTree(P[skin]).query(P[rb])[1]]
        sel = np.zeros(nw, bool); sel[wid[near]] = True; ring = np.full(nw, -1); ring[sel] = 0
        for r in range(1, RINGS + 1):
            f = sel[wid[skinF]].any(1); new = np.zeros(nw, bool); new[wid[skinF[f]].ravel()] = True; new &= ~sel; ring[new] = r; sel |= new
        F = skinF[sel[wid[skinF]].all(1)]
        # the forearm's patch in the map: all its triangles there, the largest square that lies wholly inside them
        im = Image.new('L', (GRID, GRID), 0); dr = ImageDraw.Draw(im)
        for tri in F:
            q = UV[tri] % 1.0
            if np.ptp(q[:, 0]) < 0.2 and np.ptp(q[:, 1]) < 0.2: dr.polygon([(float(u * GRID), float(v * GRID)) for u, v in q], fill=255)
        a3 = 0.5 * np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1)
        q0, q1, q2 = UV[F[:, 0]], UV[F[:, 1]], UV[F[:, 2]]
        a2 = 0.5 * np.abs((q1[:, 0] - q0[:, 0]) * (q2[:, 1] - q0[:, 1]) - (q2[:, 0] - q0[:, 0]) * (q1[:, 1] - q0[:, 1]))
        okt = (np.ptp(np.stack([q0[:, 0], q1[:, 0], q2[:, 0]]), 0) < 0.2) & (a3 > 0)
        dens = float(np.sqrt(a2[okt].sum() / a3[okt].sum()))                # UV units a metre on the forearm
        # what the wrist's skin reads in the maps: the median over the rings next to the wrist (1 to WRIST_RINGS)
        wv = (ring[wid] >= 1) & (ring[wid] <= WRIST_RINGS) & (lab == big)
        target = np.concatenate([np.median(samp(maps['albedo'], UV[wv]), 0), np.median(samp(maps['orm'], UV[wv]), 0)])
        # every square of SIDE_M of surface that lies wholly inside the forearm's own triangles in the map; the one whose mean reads nearest the wrist's
        dp = square_sizes(np.asarray(im) > 0); S = int(np.ceil(SIDE_M * dens * GRID)) + 4
        ys, xs = np.nonzero(dp >= S); assert len(ys), ('no square of that size in the forearm', int(dp.max()), S)
        small = np.concatenate([maps['albedo'], maps['orm']], 2).reshape(GRID, 4096 // GRID, GRID, 4096 // GRID, 6).mean((1, 3))
        ii = np.zeros((GRID + 1, GRID + 1, 6)); ii[1:, 1:] = small.cumsum(0).cumsum(1)
        mean = (ii[ys + 1, xs + 1] - ii[ys + 1 - S, xs + 1] - ii[ys + 1, xs + 1 - S] + ii[ys + 1 - S, xs + 1 - S]) / (S * S)
        cost = (((mean - target) / np.array([10, 10, 10, 10, 10, 10.0])) ** 2).sum(1); b = int(np.argmin(cost))
        x0, y0, s = int(xs[b]) - S + 1, int(ys[b]) - S + 1, S
        m = 2                                                              # a margin of two grid cells inside the square
        u0, v0, L = (x0 + m) / GRID, (y0 + m) / GRID, (s - 2 * m) / GRID
        a3 = 0.5 * np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1)
        q0, q1, q2 = UV[F[:, 0]], UV[F[:, 1]], UV[F[:, 2]]
        a2 = 0.5 * np.abs((q1[:, 0] - q0[:, 0]) * (q2[:, 1] - q0[:, 1]) - (q2[:, 0] - q0[:, 0]) * (q1[:, 1] - q0[:, 1]))
        okt = (np.ptp(np.stack([q0[:, 0], q1[:, 0], q2[:, 0]]), 0) < 0.2) & (a3 > 0)
        dens = float(np.sqrt(a2[okt].sum() / a3[okt].sum()))                # UV units a metre on the forearm
        x = np.array([1.0, 0, 0]); e1 = x - (x @ a) * a; e1 /= np.linalg.norm(e1); e2 = np.cross(a, e1)
        Q = P[cm] - mid; th = np.arctan2(Q @ e2, Q @ e1)
        sm, tm = R0 * np.abs(th), Q @ a - (Q @ a).min()
        UV2[cm, 0] = u0 + fold(sm * dens, L); UV2[cm, 1] = v0 + fold(tm * dens, L)
        changed |= cm
        armv = np.unique(F.ravel())
        st = lambda uv: {k: [round(float(v), 1) for v in samp(maps[k], uv).mean(0)] for k in ('albedo', 'orm')}
        hands.append({'side_z': sgn, 'forearm_triangles': int(len(F)), 'forearm_points': int(len(armv)), 'forearm_uv_per_m': round(dens, 4), 'wrist_skin_points': int(wv.sum()), 'wrist_skin_median_albedo_orm': target.round(1).tolist(), 'square_mean_albedo_orm': mean[b].round(1).tolist(), 'squares_tried': int(len(ys)),
                      'square_in_map_uv': [round(u0, 4), round(v0, 4), round(L, 4)], 'square_texels': int(round(L * 4096)), 'square_side_on_fist_m': round(L / dens, 4),
                      'fist_points': int(cm.sum()), 'fist_uv_before_box': [UV[cm].min(0).round(4).tolist(), UV[cm].max(0).round(4).tolist()],
                      'fist_uv_after_box': [UV2[cm].min(0).round(4).tolist(), UV2[cm].max(0).round(4).tolist()],
                      'maps_at_fist_before': st(UV[cm]), 'maps_at_fist_after': st(UV2[cm]), 'maps_at_forearm': st(UV[armv]),
                      'occlusion_sd_fist_before_after_forearm': [round(float(samp(maps['orm'], uv)[:, 0].std()), 1) for uv in (UV[cm], UV2[cm], UV[armv])]})
    Fc = I[changed[I].all(1)]
    Tn, w, okv = tangents(P, N, UV2, Fc)
    T2 = T.copy(); mm = changed & okv
    T2[mm, :3] = Tn[mm]; T2[mm, 3] = w[mm]
    d2 = dict(d); d2['TEXCOORD_0'] = UV2.astype(np.float32); d2['TANGENT'] = T2.astype(np.float32)
    d2['TEXCOORD_0'][~changed] = d['TEXCOORD_0'][~changed]; d2['TANGENT'][~mm] = d['TANGENT'][~mm]
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    save_glb(dst, j, [d2] + prims[1:])
    j3, p3 = load_glb(dst)
    log = {'what': 'round 29 TRIAL B, not installed', 'in': src, 'in_sha256': hashlib.sha256(open(src, 'rb').read()).hexdigest(), 'hands': hands,
           'points_with_new_uv0': int(changed.sum()), 'tangents_remade': int(mm.sum()),
           'positions_normals_triangles_uv1_equal': bool(all(np.array_equal(d[k], p3[0][k]) for k in ('POSITION', 'NORMAL', 'I', 'TEXCOORD_1'))),
           'uv0_and_tangents_elsewhere_equal': bool(np.array_equal(d['TEXCOORD_0'][~changed], p3[0]['TEXCOORD_0'][~changed]) and np.array_equal(d['TANGENT'][~changed], p3[0]['TANGENT'][~changed])),
           'other_pieces_equal': bool(all(all(np.array_equal(x[k], y[k]) for k in x) for x, y in zip(prims[1:], p3[1:]))),
           'body_skin_points_changed': int(changed[lab == big].sum()), 'triangles': int(len(I)), 'points': int(len(P)),
           'out': dst, 'out_sha256': hashlib.sha256(open(dst, 'rb').read()).hexdigest(), 'out_bytes': os.path.getsize(dst), 'in_bytes': os.path.getsize(src)}
    json.dump(log, open(os.path.splitext(dst)[0] + '.gold.json', 'w'), indent=1)
    print(json.dumps(log, indent=1))


if __name__ == '__main__':
    main()
