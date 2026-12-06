"""Round 29 TRIAL B (not installed, no acceptance): King 1's two fists given the gold values of the arm they end, with an occlusion of their own, on a copy of a built glb.

    python3 pipeline/kings/king1/fistgold_king1.py <glb in> <glb out> [occlusion on open faces 0..255, default 175]

Why (MEASURED on the installed glb and its maps): every one of a fist's eight own pieces is unwrapped into one patch of about 57 x 57 texels of the 4096 map,
where the occlusion channel is a flat 205 of 255 (so the finish treats the whole fist, creases and all, as open high ground) and the roughness about 100.
The arm beside it carries a baked occlusion (75 to 90 where it lies against the chest, 220 at its open end), roughness 80 to 90.
A first try (kept beside the work as fistgold_first_try.py, glb WB1) laid the fist on a square of the forearm with the wrist's own median values (occlusion 75):
drawn, the fists came out far darker than the wrist (L* 12 and 22 against 60), because the wrist is bright by the torch's direct gleam and the fist is lit
mostly by the baked light, which occlusion cuts. So the values are not copied flat; the fist gets an occlusion that follows its own shape.
What it does (numpy only, no bpy; the maps, the loader, the material and the room are not touched): in the arm's own part of the map a straight run of
texels is found along which the occlusion rises evenly from the arm's dark to its open value while colour, roughness and metal stay the arm's gold.
Each point of the fist's own pieces is given a place on that run by how open it lies: in a crease between fingers, under the thumb or against the other
pieces it takes the dark end; on an open face it takes the value given on the command line. Only the first UV set (TEXCOORD_0) of those points changes.
The second UV set (the room's baked light), positions, normals, tangents, triangles and every other piece stay as they are.
"""
import sys, os, json, hashlib
import numpy as np
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw, ImageFilter
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from k1lib import load_glb, save_glb, weld, components
from lipchin_king1 import CZ

CORE_SIZES, ROOT_SIZES = (504, 260, 392), (336, 270, 292, 24, 10)
GRID, ARM_M = 2048, 0.9             # grid for the search in the map; the arm's skin: within this of the wrist (m)
NEAR = (0.008, 0.0015, 0.014)       # a point lifted 8 mm off the surface: fully in a crease if another piece is within 1.5 mm, open beyond 14 mm
FAR = (0.030, 0.004, 0.040)         # the same 30 mm off, for what lies under the thumb or against the other pieces
FAR_SHARE, SPACING = 0.65, 0.003    # how much the far reading counts; spacing of the points sampled on the other pieces (m)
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


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def surface_points(P, N, F, spacing, rs):
    """points spread evenly over triangles, with the triangles' own normals"""
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); ar = 0.5 * np.linalg.norm(fn, axis=1)
    n = np.maximum(1, np.ceil(ar / spacing ** 2).astype(int)); t = np.repeat(np.arange(len(F)), n)
    r1, r2 = np.sqrt(rs.rand(len(t))), rs.rand(len(t)); b = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)
    return (P[F[t]] * b[:, :, None]).sum(1), (fn / np.maximum(2 * ar, 1e-20)[:, None])[t]


def openness(P, N, I, lab, wid, nw, core, around):
    """for each point of a fist's own pieces, 0 (in a crease, under or against another piece) to 1 (open)"""
    rs = np.random.RandomState(29); e = np.zeros(len(P))
    for l in core:
        m = lab == l; oth = around & ~m; F = I[oth[I].all(1)]
        S, SN = surface_points(P, N, F, SPACING, rs); tree = cKDTree(S); out = []
        for off, lo, hi in (NEAR, FAR):
            X = P[m] + off * N[m]; d, i = tree.query(X); ins = ((X - S[i]) * SN[i]).sum(1) < 0
            out.append(np.where(ins & (d < 0.03), 0.0, ss(lo, hi, d)))
        e[m] = out[0] * (1.0 - FAR_SHARE + FAR_SHARE * out[1])
    cm = np.isin(lab, core); F = I[cm[I].all(1)]
    for _ in range(2):                                                   # evened over each point's neighbours, the same at a welded place
        acc = np.zeros(nw); c = np.zeros(nw)
        for a_, b_ in ((0, 1), (1, 2), (2, 0)):
            np.add.at(acc, wid[F[:, a_]], e[F[:, b_]]); np.add.at(c, wid[F[:, a_]], 1); np.add.at(acc, wid[F[:, b_]], e[F[:, a_]]); np.add.at(c, wid[F[:, b_]], 1)
        sm = (acc / np.maximum(c, 1))[wid]; e = np.where(cm, 0.5 * e + 0.5 * sm, e)
    return e


def find_run(maps, mask, target_alb, lo_max=86, hi_min=205):
    """a straight run of cells (of the 2048 grid) inside the mask along which the occlusion rises evenly from <= lo_max to >= hi_min; the smoothest, nearest the arm's colour"""
    k = 4096 // GRID
    pool = lambda a: a.reshape(GRID, k, GRID, k, -1).mean((1, 3))
    occ = pool(maps['orm'][..., :1])[..., 0]; rough = pool(maps['orm'][..., 1:2])[..., 0]; alb = pool(maps['albedo'])
    best = None
    for axis in (0, 1):
        O, M, R, A = (occ, mask, rough, alb) if axis == 1 else (occ.T, mask.T, rough.T, alb.transpose(1, 0, 2))
        cs = np.concatenate([np.zeros((GRID, 1)), np.cumsum(M, 1)], 1)
        for n in (28, 36, 48, 64, 80):
            inside = (cs[:, n + 1:] - cs[:, :-n - 1]) == n + 1
            a_, b_ = O[:, :-n], O[:, n:]
            for rev in (0, 1):
                ok = inside & ((a_ <= lo_max) & (b_ >= hi_min) if not rev else (b_ <= lo_max) & (a_ >= hi_min))
                ys, xs = np.nonzero(ok)
                if len(ys) > 4000: pick = np.random.RandomState(1).choice(len(ys), 4000, replace=False); ys, xs = ys[pick], xs[pick]
                for y, x in zip(ys.tolist(), xs.tolist()):
                    pr = O[y, x:x + n + 1]; pr = pr[::-1] if rev else pr
                    if y < 1 or y > GRID - 2 or not (M[y - 1, x:x + n + 1].all() and M[y + 1, x:x + n + 1].all()): continue
                    sm = np.convolve(np.pad(pr, 2, mode='edge'), np.ones(5) / 5, 'valid'); back = float(np.maximum(0, -np.diff(sm)).max())
                    if back > 2.0: continue
                    side = float(np.abs(O[y - 1, x:x + n + 1] - O[y, x:x + n + 1]).mean() + np.abs(O[y + 1, x:x + n + 1] - O[y, x:x + n + 1]).mean())
                    al = A[y, x:x + n + 1]; cost = float(np.abs(pr - sm).mean()) + 0.5 * side + 0.25 * float(np.abs(al - target_alb).mean()) + 0.2 * float(R[y, x:x + n + 1].std()) + 0.02 * abs(n - 48) \
                        + 0.3 * float(np.abs(np.diff(sm) - (sm[-1] - sm[0]) / n).mean())
                    if best is None or cost < best[0]: best = (cost, axis, y, x, n, rev)
    assert best is not None, 'no run found'
    cost, axis, y, x, n, rev = best; c = np.arange(n + 1); c = c[::-1] if rev else c
    cells = np.stack([x + c, np.full(n + 1, y)], 1) if axis == 1 else np.stack([np.full(n + 1, y), x + c], 1)        # (column, row) of the 2048 grid, dark end first
    return cells, cost


def main():
    src, dst = sys.argv[1], sys.argv[2]; top = float(sys.argv[3]) if len(sys.argv) > 3 else 175.0
    j, prims = load_glb(src); d = prims[0]
    P, I, N = d['POSITION'].astype(np.float64), d['I'], d['NORMAL'].astype(np.float64)
    UV = d['TEXCOORD_0'].astype(np.float64); UV2 = UV.copy()
    first, wid = weld(P); nw = int(wid.max()) + 1
    lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}
    big = labs[np.argmax(cnt)]
    Image.MAX_IMAGE_PIXELS = None
    maps = {k: np.asarray(Image.open(MAPS % k).convert('RGB')).astype(np.float64) for k in ('albedo', 'orm')}

    def samp(img, uv):
        h, w = img.shape[:2]; return img[np.clip((uv[:, 1] % 1.0) * h, 0, h - 1).astype(int), np.clip((uv[:, 0] % 1.0) * w, 0, w - 1).astype(int)]
    skinF = I[(lab[I] == big).all(1)]
    changed = np.zeros(len(P), bool); hands = []; rs = np.random.RandomState(7)
    for sgn in (+1, -1):
        mid, a, core, root, rodl = fist_pieces(P, lab, labs, cnt, cen, sgn)
        cm = np.isin(lab, core); fc = P[cm].mean(0)
        rb = np.isin(lab, [l for l in root if cnt[list(labs).index(l)] in (270, 292)]); wc = P[rb].mean(0)
        arm = skinF[(np.linalg.norm(P[skinF] - wc, axis=2) < ARM_M).all(1)]
        im = Image.new('L', (GRID, GRID), 0); dr = ImageDraw.Draw(im)
        for tri in arm:
            q = UV[tri] % 1.0
            if np.ptp(q[:, 0]) < 0.2 and np.ptp(q[:, 1]) < 0.2: dr.polygon([(float(u * GRID), float(v * GRID)) for u, v in q], fill=255)
        mask = np.asarray(im.filter(ImageFilter.MinFilter(3))) > 0
        near = skinF[(np.linalg.norm(P[skinF] - wc, axis=2) < 0.35).all(1)]
        target = np.median(samp(maps['albedo'], UV[np.unique(near)]), 0)
        cells, cost = find_run(maps, mask, target)
        k = 4096 // GRID; px = cells * k + (k - 1) / 2.0                                   # texel centres along the run, dark end first
        prof = np.array([maps['orm'][int(round(y)) - 1:int(round(y)) + 2, int(round(x)) - 1:int(round(x)) + 2, 0].mean() for x, y in px])
        sm = np.maximum.accumulate(np.convolve(np.pad(prof, 2, mode='edge'), np.ones(5) / 5, 'valid')); sm = sm + np.arange(len(sm)) * 1e-6
        around = (np.linalg.norm(P - fc, axis=1) < 0.6)
        e = openness(P, N, I, lab, wid, nw, core, around)
        want = sm[0] + (min(top, sm[-1]) - sm[0]) * e[cm]
        pos = np.interp(want, sm, np.arange(len(sm)))
        i0 = np.clip(np.floor(pos).astype(int), 0, len(px) - 2); f = pos - i0
        q = px[i0] * (1 - f)[:, None] + px[i0 + 1] * f[:, None]
        UV2[cm] = (q + 0.5) / 4096.0
        changed |= cm
        F = I[cm[I].all(1)]; ar = 0.5 * np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1)
        t = rs.choice(len(F), 30000, p=ar / ar.sum()); r1, r2 = np.sqrt(rs.rand(len(t))), rs.rand(len(t)); b = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)
        before, after = (UV[F[t]] * b[:, :, None]).sum(1), (UV2[F[t]] * b[:, :, None]).sum(1)
        ob, oa = samp(maps['orm'], before), samp(maps['orm'], after)
        hands.append({'side_z': sgn, 'arm_triangles': int(len(arm)), 'arm_median_albedo': target.round(1).tolist(),
                      'run_in_map_uv': [((px[0] + 0.5) / 4096).round(5).tolist(), ((px[-1] + 0.5) / 4096).round(5).tolist()], 'run_texels': int(len(px) * k), 'run_cost': round(cost, 2),
                      'run_occlusion_dark_to_open': [round(float(sm[0]), 1), round(float(sm[-1]), 1)], 'run_albedo_mean': samp(maps['albedo'], (px + 0.5) / 4096).mean(0).round(1).tolist(),
                      'run_roughness_metal_mean': samp(maps['orm'], (px + 0.5) / 4096)[:, 1:].mean(0).round(1).tolist(),
                      'openness_q10_50_90': np.percentile(e[cm], [10, 50, 90]).round(3).tolist(), 'points_in_crease_share': round(float((e[cm] < 0.25).mean()), 3),
                      'fist_by_area_before': {'albedo': samp(maps['albedo'], before).mean(0).round(1).tolist(), 'occlusion_q10_50_90': np.percentile(ob[:, 0], [10, 50, 90]).round(0).tolist(), 'roughness': round(float(ob[:, 1].mean()), 1), 'metal': round(float(ob[:, 2].mean()), 1)},
                      'fist_by_area_after': {'albedo': samp(maps['albedo'], after).mean(0).round(1).tolist(), 'occlusion_q10_50_90': np.percentile(oa[:, 0], [10, 50, 90]).round(0).tolist(), 'occlusion_mean': round(float(oa[:, 0].mean()), 1), 'roughness': round(float(oa[:, 1].mean()), 1), 'metal': round(float(oa[:, 2].mean()), 1)}})
    d2 = dict(d); u = d['TEXCOORD_0'].copy(); u[changed] = UV2[changed].astype(np.float32); d2['TEXCOORD_0'] = u
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    save_glb(dst, j, [d2] + prims[1:])
    j3, p3 = load_glb(dst)
    log = {'what': 'round 29 TRIAL B, not installed', 'in': src, 'in_sha256': hashlib.sha256(open(src, 'rb').read()).hexdigest(), 'occlusion_on_open_faces': top,
           'settings': {'near_m': NEAR, 'far_m': FAR, 'far_share': FAR_SHARE, 'spacing_m': SPACING, 'arm_m': ARM_M}, 'hands': hands,
           'points_with_new_uv0': int(changed.sum()),
           'positions_normals_tangents_triangles_uv1_equal': bool(all(np.array_equal(d[kk], p3[0][kk]) for kk in ('POSITION', 'NORMAL', 'TANGENT', 'I', 'TEXCOORD_1'))),
           'uv0_elsewhere_equal': bool(np.array_equal(d['TEXCOORD_0'][~changed], p3[0]['TEXCOORD_0'][~changed])),
           'other_pieces_equal': bool(all(all(np.array_equal(x[kk], y[kk]) for kk in x) for x, y in zip(prims[1:], p3[1:]))),
           'body_skin_points_changed': int(changed[lab == big].sum()), 'triangles': int(len(I)), 'points': int(len(P)),
           'out': dst, 'out_sha256': hashlib.sha256(open(dst, 'rb').read()).hexdigest(), 'out_bytes': os.path.getsize(dst), 'in_bytes': os.path.getsize(src)}
    json.dump(log, open(os.path.splitext(dst)[0] + '.gold.json', 'w'), indent=1)
    print(json.dumps(log, indent=1))


if __name__ == '__main__':
    main()
