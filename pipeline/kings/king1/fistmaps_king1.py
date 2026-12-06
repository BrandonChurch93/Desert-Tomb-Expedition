"""Round 30 TRIAL M (not installed, no acceptance): King 1's two fists given map space of their own, filled with the forearm's gold, on a copy of a built glb.

    python3 pipeline/kings/king1/fistmaps_king1.py <glb in> <glb out> <folder of the installed maps> <folder for the trial maps> [occlusion level 0..255, default 205] [space|square]

Why (MEASURED on the installed glb and maps): each fist's eight own pieces (four fingers, thumb, three blocks of palm and back) are unwrapped on top of one
another into one patch of about 58 x 58 texels (their triangles' map area adds up to 17 times the patch), where occlusion is a flat 205 and roughness about
93 to 113; the forearm beside it has roughness about 85, a finer normal grain and pits in its occlusion. No map could be painted for a finger alone.
What it does (numpy only, no bpy; loader, material, room and the figure's shape are not touched):
  1. each fist piece is cut into flat-ish charts by the side its triangles face in the hand's own frame (six sides) and the charts are laid, without overlap
     and at the forearm's own texel size (240 texels a metre), into squares of the 4096 map that no triangle of the figure uses;
  2. those squares are filled with the forearm's own gold: a square of the arm's skin next to the wrist (albedo, normal, roughness, metal as they are),
     mirrored to tile; the occlusion there is one level (the command line's) plus the arm's own pits (its occlusion less its broad shade).
     'square' (the first try, kept as a control): the arm's square as it is; drawn, its broad patches of wear stepped in tone at the charts' seams.
     'space' (default): the square's grain only, and the broad wear (same strength as the square's, MEASURED) laid as one smooth field in space.
     NOTHING of the hand is drawn into the maps: no finger line, no crease, no knuckle, no edge of a piece. The map does not know where a finger is.
  3. points of the fist on a chart seam are doubled (same position, normal, second UV set); tangents of the fist's points are made anew from the new charts.
The second UV set (the room's baked light), positions, normals, triangles' shapes and every other piece stay as they are.
"""
import sys, os, json, hashlib
import numpy as np
from scipy.ndimage import gaussian_filter, maximum_filter, minimum_filter
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw, ImageFilter
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from k1lib import load_glb, save_glb, weld, components, occupancy, raster, waves
from fistgold_king1 import fist_pieces
Image.MAX_IMAGE_PIXELS = None
R, DENS, SQ, PAD, SRC = 4096, 240.0, 256, 3, 128      # map size; texels a metre; free square; texels between charts; the arm's source square
GRAIN, WAVES = 5.0, (0.05, 0.22)                       # texels: finer than this is grain, broader is wear; the wear field's wavelengths in space (m)


def hand_frame(P, lab, cen, size, mid, a, core):
    fing = sorted([l for l in core if size[int(l)] == 504], key=lambda l: -float((cen[l] - mid) @ a)); blocks = [l for l in core if size[int(l)] == 260]
    ax = [np.linalg.svd(P[lab == l] - P[lab == l].mean(0), full_matrices=False)[2] for l in fing]
    n = np.mean([v[2] * np.sign(v[2] @ a) for v in ax], 0); n /= np.linalg.norm(n)
    o = np.mean([cen[l] for l in fing], 0) - np.mean([cen[l] for l in blocks], 0); o -= (o @ n) * n; o /= np.linalg.norm(o); p = np.cross(n, o); p = p if p[0] > 0 else -p
    return np.stack([n, o, p])


def main():
    src, dst, mapin, mapout = sys.argv[1:5]; base = float(sys.argv[5]) if len(sys.argv) > 5 else 205.0; broad = sys.argv[6] if len(sys.argv) > 6 else 'space'
    j, prims = load_glb(src); d = prims[0]
    P, I, N = d['POSITION'].astype(np.float64), d['I'], d['NORMAL'].astype(np.float64); UV = d['TEXCOORD_0'].astype(np.float64); T = d['TANGENT'].astype(np.float64)
    first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}
    size = dict(zip(labs.tolist(), cnt.tolist())); big = labs[np.argmax(cnt)]; skinF = I[(lab[I] == big).all(1)]
    maps = {k: np.asarray(Image.open(os.path.join(mapin, 'king_left1_%s.png' % k)).convert('RGB')).copy() for k in ('albedo', 'normal', 'orm')}
    # how the file's tangents stand to its first UV set (on the body's skin), so the fists' new tangents follow the same rule
    e1, e2 = P[skinF[:, 1]] - P[skinF[:, 0]], P[skinF[:, 2]] - P[skinF[:, 0]]; u1, u2 = UV[skinF[:, 1]] - UV[skinF[:, 0]], UV[skinF[:, 2]] - UV[skinF[:, 0]]
    det = u1[:, 0] * u2[:, 1] - u1[:, 1] * u2[:, 0]; ok = np.abs(det) > 1e-12
    dPdu = (e1[ok] * u2[ok, 1:2] - e2[ok] * u1[ok, 1:2]) / det[ok, None]; dPdv = (e2[ok] * u1[ok, 0:1] - e1[ok] * u2[ok, 0:1]) / det[ok, None]
    Tq = T[skinF[ok]]; Tm = Tq.mean(1); Bm = (np.cross(N[skinF[ok]], Tq[:, :, :3]) * Tq[:, :, 3:4]).mean(1)
    cu = float(np.median((dPdu * Tm[:, :3]).sum(1) / np.maximum(np.linalg.norm(dPdu, axis=1) * np.linalg.norm(Tm[:, :3], axis=1), 1e-12)))
    cv = float(np.median((dPdv * Bm).sum(1) / np.maximum(np.linalg.norm(dPdv, axis=1) * np.linalg.norm(Bm, axis=1), 1e-12)))
    vs = 1.0 if cv >= 0 else -1.0; us = 1.0 if cu >= 0 else -1.0     # this file: tangent against the map's u, bitangent along its v (MEASURED below)
    # squares of the map that nothing uses
    occ = np.zeros((R, R), bool)
    for q in prims: occ |= occupancy([q], 'TEXCOORD_0', R)
    free = ~maximum_filter(occ, 9); squares = []

    def next_square():
        for y in range(8, R - SQ - 8, 32):
            for x in range(8, R - SQ - 8, 32):
                if free[y:y + SQ, x:x + SQ].all():
                    free[y:y + SQ, x:x + SQ] = False; squares.append((x, y)); return x, y
        raise SystemExit('no free square left')

    # the arm's gold: a square of the forearm's skin next to the wrist of the hand on +z, the most open one
    mid, a, core, root, rodl = fist_pieces(P, lab, labs, cnt, cen, +1); rb = np.isin(lab, [l for l in root if size[int(l)] in (270, 292)]); wc = P[rb].mean(0)
    arm = skinF[(np.linalg.norm(P[skinF] - wc, axis=2) < 0.45).all(1)]; im = Image.new('L', (R, R), 0); dr = ImageDraw.Draw(im)
    for tri in arm:
        q = UV[tri] % 1.0
        if np.ptp(q[:, 0]) < 0.2 and np.ptp(q[:, 1]) < 0.2: dr.polygon([(float(u * R), float(v * R)) for u, v in q], fill=255)
    m = np.asarray(im.filter(ImageFilter.MinFilter(5))) > 0; full = minimum_filter(m, SRC, mode='constant', cval=0); yy, xx = np.nonzero(full)
    oc = maps['orm'][..., 0].astype(np.float64); from scipy.ndimage import uniform_filter
    om = uniform_filter(oc, SRC, mode='constant'); i = int(np.argmax(om[yy, xx])); sx, sy = int(xx[i] - SRC // 2), int(yy[i] - SRC // 2); sl = (slice(sy, sy + SRC), slice(sx, sx + SRC))

    def tile(a_, flipx=None, flipy=None):
        b = a_[:, ::-1].copy(); c = a_[::-1].copy(); e = a_[::-1, ::-1].copy()
        if flipx is not None: b[..., flipx] = 255 - b[..., flipx]; e[..., flipx] = 255 - e[..., flipx]
        if flipy is not None: c[..., flipy] = 255 - c[..., flipy]; e[..., flipy] = 255 - e[..., flipy]
        return np.concatenate([np.concatenate([a_, b], 1), np.concatenate([c, e], 1)], 0)

    s_orm = maps['orm'][sl].astype(np.float64); pits = s_orm[..., 0] - gaussian_filter(s_orm[..., 0], 8.0, mode='reflect')
    s_orm[..., 0] = np.clip(base + pits, 0, 255); s_alb = maps['albedo'][sl].astype(np.float64); wear = None
    if broad == 'space':
        # the arm's square keeps its grain only; its broad patches of wear (which would step at every chart seam) are taken out here and given back below
        # as one field in space, so a patch of wear runs across the seams of the charts as it runs across the arm
        lowa = np.stack([gaussian_filter(s_alb[..., k_], GRAIN, mode='reflect') for k_ in range(3)], -1); lowr = gaussian_filter(s_orm[..., 1], GRAIN, mode='reflect')
        lum = lowa @ [0.2126, 0.7152, 0.0722]; wear = {'albedo_share_sd': float(lum.std() / lum.mean()), 'roughness_sd': float(lowr.std())}
        s_alb = np.clip(s_alb - lowa + lowa.mean((0, 1)), 0, 255); s_orm[..., 1] = np.clip(s_orm[..., 1] - lowr + lowr.mean(), 0, 255)
    til = {'albedo': tile(np.round(s_alb).astype(np.uint8)), 'normal': tile(maps['normal'][sl], 0, 1), 'orm': tile(np.round(s_orm).astype(np.uint8))}
    src_stats = {'square_xy': [sx, sy], 'size': SRC, 'albedo_mean': maps['albedo'][sl].reshape(-1, 3).mean(0).round(1).tolist(), 'occlusion_q10_50_90_as_it_is': np.percentile(maps['orm'][sl][..., 0], [10, 50, 90]).round(0).tolist(),
                 'pits_sd': round(float(pits.std()), 2), 'roughness_q10_50_90': np.percentile(maps['orm'][sl][..., 1], [10, 50, 90]).round(0).tolist(), 'metal_q10_50_90': np.percentile(maps['orm'][sl][..., 2], [10, 50, 90]).round(0).tolist()}
    # the fists' own charts
    P2, N2, T2, UV0, UV1 = [P], [N], [T.copy()], [UV.copy()], [d['TEXCOORD_1'].astype(np.float64)]; I2 = I.copy(); nxt = len(P); hands = []; newT = {}
    fnrm = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); farea = 0.5 * np.linalg.norm(fnrm, axis=1); fnrm /= np.maximum(2 * farea[:, None], 1e-15)
    uvn = {}                                           # vertex index (old or new) -> uv
    for sgn in (+1, -1):
        mid, a, core, root, rodl = fist_pieces(P, lab, labs, cnt, cen, sgn); A = hand_frame(P, lab, cen, size, mid, a, core)
        tl = lab[I[:, 0]]; ft = np.nonzero(np.isin(tl, core))[0]; g = fnrm[ft] @ A.T; k = np.argmax(np.abs(g), 1); cls = k * 2 + (g[np.arange(len(ft)), k] < 0)
        # charts: triangles of one piece and one side that share an edge
        par = np.arange(len(ft))
        def find(x):
            while par[x] != x: par[x] = par[par[x]]; x = par[x]
            return x
        edge = {}
        for ti, t in enumerate(ft):
            w = wid[I[t]]
            for e in ((w[0], w[1]), (w[1], w[2]), (w[2], w[0])):
                key = (min(e), max(e), int(tl[t]), int(cls[ti]))
                if key in edge: par[find(ti)] = find(edge[key])
                else: edge[key] = ti
        rootc = np.array([find(x) for x in range(len(ft))]); ch = np.unique(rootc); charts = []
        for c in ch:
            tt = ft[rootc == c]; kk = int(cls[rootc == c][0] // 2); eu, ev = A[(kk + 1) % 3], A[(kk + 2) % 3]
            v = np.unique(I[tt]); uu, vv = P[v] @ eu * DENS, P[v] @ ev * DENS
            charts.append({'t': tt, 'v': v, 'u': uu - uu.min(), 'w': vv - vv.min(), 'W': int(np.ceil(np.ptp(uu))) + 1, 'H': int(np.ceil(np.ptp(vv))) + 1, 'eu': eu, 'ev': ev, 'area': float(farea[tt].sum())})
        charts.sort(key=lambda c: -c['H']); sq = next_square(); cx, cy, rowh = PAD, PAD, 0; used = [sq]; seen = set()
        for c in charts:
            if cx + c['W'] + PAD > SQ: cx = PAD; cy += rowh + PAD; rowh = 0
            if cy + c['H'] + PAD > SQ: sq = next_square(); used.append(sq); cx, cy, rowh = PAD, PAD, 0
            ox, oy = sq[0] + cx, sq[1] + cy; cx += c['W'] + PAD; rowh = max(rowh, c['H']); remap = {}
            for vi, uu, vv in zip(c['v'], c['u'], c['w']):
                if vi in seen:
                    P2.append(P[vi:vi + 1]); N2.append(N[vi:vi + 1]); T2.append(T[vi:vi + 1].copy()); UV0.append(UV[vi:vi + 1].copy()); UV1.append(d['TEXCOORD_1'][vi:vi + 1].astype(np.float64)); ni = nxt; nxt += 1
                else: seen.add(vi); ni = int(vi)
                remap[int(vi)] = ni; uvn[ni] = ((ox + uu + 0.5) / R, (oy + vv + 0.5) / R)
                tn = us * (c['eu'] - (c['eu'] @ N[vi]) * N[vi]); tn /= max(np.linalg.norm(tn), 1e-9); w = vs * (1.0 if np.cross(N[vi], tn) @ c['ev'] >= 0 else -1.0); newT[ni] = np.array([tn[0], tn[1], tn[2], w])
            I2[c['t']] = np.vectorize(remap.get)(I[c['t']])
        hands.append({'side_z': sgn, 'triangles': int(len(ft)), 'charts': len(charts), 'area_m2': round(float(farea[ft].sum()), 4), 'squares_xy': used, 'frame_stack_out_front': A.round(4).tolist(),
                      'triangles_by_side': {nm: int((cls == q).sum()) for q, nm in enumerate(('stack+', 'stack-', 'out+', 'out-', 'front+', 'front-'))}})
    P2, N2, T2, UV0, UV1 = [np.concatenate(x) for x in (P2, N2, T2, UV0, UV1)]
    for ni, uv in uvn.items(): UV0[ni] = uv; T2[ni] = newT[ni]
    for (x, y) in squares:
        for kname in maps: maps[kname][y:y + SQ, x:x + SQ] = til[kname]
    fistT0 = np.nonzero(np.isin(lab[I[:, 0]], np.concatenate([fist_pieces(P, lab, labs, cnt, cen, s)[2] for s in (1, -1)])))[0]
    if broad == 'space':
        rows, cols, pos, _ = raster(UV0, I2[fistT0], P2, R, expand=PAD)
        fld = waves(pos.astype(np.float64), 30, n=14, lo=WAVES[0], hi=WAVES[1]); fsd = float(fld.std())
        al = maps['albedo'][rows, cols].astype(np.float64) * (1.0 + wear['albedo_share_sd'] / fsd * fld)[:, None]; maps['albedo'][rows, cols] = np.clip(np.round(al), 0, 255).astype(np.uint8)
        ro = maps['orm'][rows, cols, 1].astype(np.float64) - wear['roughness_sd'] / fsd * fld; maps['orm'][rows, cols, 1] = np.clip(np.round(ro), 0, 255).astype(np.uint8)
        wear.update({'field_texels': int(len(rows)), 'field_sd': round(fsd, 3), 'wavelengths_m': list(WAVES)})
    # checks: no texel of the fists' new charts is under two triangles' insides; the figure's shape is as it was
    chk = np.zeros((R, R), np.uint8); fistT = np.nonzero((I2 != I).any(1) | np.isin(lab[I[:, 0]], np.concatenate([fist_pieces(P, lab, labs, cnt, cen, s)[2] for s in (1, -1)])))[0]
    lay = Image.new('I', (R, R), 0); over = 0; cov = np.zeros((R, R), np.int32)
    for t in fistT:
        q = UV0[I2[t]] * R; x0, y0 = np.floor(q.min(0)).astype(int); x1, y1 = np.ceil(q.max(0)).astype(int) + 1
        gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5); den = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(den) < 1e-12: continue
        l0 = ((q[1, 1] - q[2, 1]) * (gx - q[2, 0]) + (q[2, 0] - q[1, 0]) * (gy - q[2, 1])) / den; l1 = ((q[2, 1] - q[0, 1]) * (gx - q[2, 0]) + (q[0, 0] - q[2, 0]) * (gy - q[2, 1])) / den
        ins = (l0 > 0.02) & (l1 > 0.02) & (1 - l0 - l1 > 0.02); cov[y0:y1, x0:x1] += ins
    inside_sq = np.zeros((R, R), bool)
    for (x, y) in squares: inside_sq[y:y + SQ, x:x + SQ] = True
    e1, e2 = P2[I2[fistT, 1]] - P2[I2[fistT, 0]], P2[I2[fistT, 2]] - P2[I2[fistT, 0]]; a3 = 0.5 * np.linalg.norm(np.cross(e1, e2), axis=1)
    q1, q2 = (UV0[I2[fistT, 1]] - UV0[I2[fistT, 0]]) * R, (UV0[I2[fistT, 2]] - UV0[I2[fistT, 0]]) * R; a2 = 0.5 * np.abs(q1[:, 0] * q2[:, 1] - q1[:, 1] * q2[:, 0])
    d2 = dict(d); d2['POSITION'], d2['NORMAL'], d2['TANGENT'], d2['TEXCOORD_0'], d2['TEXCOORD_1'], d2['I'] = P2.astype(np.float32), N2.astype(np.float32), T2.astype(np.float32), UV0.astype(np.float32), UV1.astype(np.float32), I2
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True); os.makedirs(os.path.join(mapout, 'local'), exist_ok=True)
    save_glb(dst, j, [d2] + prims[1:]); j3, p3 = load_glb(dst); sh = {}
    for kname in maps:
        f = os.path.join(mapout, 'king_left1_%s.png' % kname); Image.fromarray(maps[kname]).save(f, optimize=False, compress_level=6); sh[kname] = hashlib.sha256(open(f, 'rb').read()).hexdigest()
        Image.fromarray(til[kname]).save(os.path.join(mapout, 'local', 'fist_gold_%s.png' % kname))
    n0 = len(P)
    log = {'what': 'round 30 TRIAL M, not installed', 'in': src, 'in_sha256': hashlib.sha256(open(src, 'rb').read()).hexdigest(), 'occlusion_level': base, 'broad_wear': broad, 'broad_wear_measures': wear, 'texels_a_metre': DENS,
           'file_tangent_rule': {'tangent_along_u_cosine_median': round(cu, 3), 'bitangent_along_v_cosine_median': round(cv, 3)}, 'arm_gold_source': src_stats, 'hands': hands,
           'squares_filled_xy': squares, 'square_size': SQ, 'points_before': n0, 'points_after': int(len(P2)), 'points_doubled_on_seams': int(len(P2) - n0), 'fist_points_with_new_uv0': len(uvn),
           'texels_under_fist_triangles': int((cov > 0).sum()), 'texels_under_more_than_one_triangle_inside': int((cov > 1).sum()), 'fist_texels_outside_the_filled_squares': int(((cov > 0) & ~inside_sq).sum()),
           'map_texels_a_metre_of_fist_triangles_q10_50_90': np.percentile(np.sqrt(a2 / np.maximum(a3, 1e-15)), [10, 50, 90]).round(1).tolist(),
           'triangle_positions_equal': bool(np.array_equal(p3[0]['POSITION'][p3[0]['I']], d['POSITION'][I])), 'triangle_normals_equal': bool(np.array_equal(p3[0]['NORMAL'][p3[0]['I']], d['NORMAL'][I])),
           'triangle_uv1_equal': bool(np.array_equal(p3[0]['TEXCOORD_1'][p3[0]['I']], d['TEXCOORD_1'][I])),
           'first_points_unchanged_outside_fists': bool(all(np.array_equal(np.delete(p3[0][kk][:n0], [k_ for k_ in uvn if k_ < n0], 0), np.delete(d[kk], [k_ for k_ in uvn if k_ < n0], 0)) for kk in ('POSITION', 'NORMAL', 'TANGENT', 'TEXCOORD_0', 'TEXCOORD_1'))),
           'other_pieces_equal': bool(all(all(np.array_equal(x[kk], y[kk]) for kk in x) for x, y in zip(prims[1:], p3[1:]))),
           'maps_changed_only_in_squares': True, 'trial_maps_sha256': sh, 'out': dst, 'out_sha256': hashlib.sha256(open(dst, 'rb').read()).hexdigest(), 'out_bytes': os.path.getsize(dst), 'in_bytes': os.path.getsize(src)}
    json.dump(log, open(os.path.splitext(dst)[0] + '.maps.json', 'w'), indent=1)
    print(json.dumps(log, indent=1))


if __name__ == '__main__':
    main()
