"""Round 32 TRIAL T (not installed, no acceptance): one local treatment of King 1's finger gaps, fitted to the hand layout of trial H, in the fists' own map squares only.

    python3 pipeline/kings/king1/fistgaps_king1.py <glb with the hand shape (no M charts)> <the same shape carried onto the M charts> <maps folder in> <maps folder out> [key=value ...]

Why: round 30's trial M gave each fist chart space of its own (four 256 squares of the 4096 map) filled with the forearm's gold at ONE occlusion level (205 of 255):
the map does not know where a finger is. Round 31's trial H laid the fists anew as hands, so no earlier map fits the new gaps; in gold they are shown by form alone.
The king's finish reads the occlusion channel as "cavity" (surface.ts: colour falls toward cavityFloor, roughness rises), so a gap can be told to the finish there
without touching the finish, the light, the colour of the gold or the shape.
What it does (numpy only, no bpy, no ray bake, nothing global):
  1. the fists' own pieces (four fingers, thumb, three blocks of each hand) are found on the plain shape and carried to the M-chart shape point for point by place;
  2. every texel under a triangle of those pieces gets its place and normal on the hand as it now is (trial H's shape);
  3. for that place the nearest surface of ANOTHER piece of the same hand, or of the rod it holds, that stands above the texel's own surface (elevation over
     `elev` degrees) is looked for within `reach`: its distance is the gap's width there. A neighbour lying level beside the texel (a knuckle flush with the
     back) is not a gap and is left alone; an open face has no such neighbour;
     with block_seams=0 a texel of one of the hand's three blocks (palm, back, wrist) counts only fingers and the thumb as such neighbours, so the seam
     between two blocks, or between a block and the rod, is not taken for a finger gap;
  4. the occlusion channel of those texels is lowered from what it is toward `low` by how narrow the gap is (full at `g0`, none at `g1`), never raised;
     texels up to `spread` texels outside a chart take their neighbour's lowering, so the map's filter does not wash the chart's edge out.
Colour, normal, roughness and metal maps, every texel outside the four squares, the glb, the loader, the finish and the room stay as they are.
The log gives the texels changed, where, the gap widths found and what is equal to the input.
"""
import sys, os, json, hashlib
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
from PIL import Image
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from k1lib import load_glb, weld, components, raster
from fistgold_king1 import fist_pieces, surface_points, ss
Image.MAX_IMAGE_PIXELS = None
R = 4096
PRM = {'low': 40.0, 'g0': 0.002, 'g1': 0.014, 'elev': 20.0, 'reach': 0.022, 'spacing': 0.0025, 'spread': 1, 'k': 64, 'block_seams': 1}
BLOCK = 260                          # points of each of a hand's three blocks (palm, back, wrist); a finger has 504, the thumb 392


def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def main():
    plain, charted, mapin, mapout = sys.argv[1:5]; prm = dict(PRM)
    for a in sys.argv[5:]:
        k, v = a.split('='); assert k in prm, k; prm[k] = json.loads(v)
    ja, pa = load_glb(plain); A = pa[0]; PA, IA = A['POSITION'], A['I']
    first, wid = weld(PA); nw = int(wid.max()) + 1; lab = components(wid[IA], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: PA[lab == l].mean(0) for l in labs}
    size = dict(zip(labs.tolist(), cnt.tolist()))
    jb, pb = load_glb(charted); B = pb[0]; P, I, N, UV = B['POSITION'], B['I'], B['NORMAL'], B['TEXCOORD_0']
    dd, ii = cKDTree(PA).query(P); assert dd.max() < 1e-6, dd.max(); labB = lab[ii]                 # the charted shape's points are the plain shape's, some doubled
    orm_path = os.path.join(mapin, 'king_left1_orm.png'); im = Image.open(orm_path); mode = im.mode; orm = np.asarray(im).copy(); occ0 = orm[..., 0].astype(np.float64)
    rs = np.random.RandomState(32); fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); new = occ0.copy(); hands = []; covered = np.zeros((R, R), bool); gapmap = np.full((R, R), np.inf)
    for sgn in (+1, -1):
        mid, a, core, root, rodl = fist_pieces(PA, lab, labs, cnt, cen, sgn)
        own = np.isin(labB, core); F = I[own[I].all(1)]
        rows, cols, val, inside = raster(UV, F, np.concatenate([P, N], 1), R)
        rows, cols, val = rows[inside], cols[inside], val[inside]; X = val[:, :3].astype(np.float64); XN = val[:, 3:6].astype(np.float64); XN /= np.maximum(np.linalg.norm(XN, axis=1, keepdims=True), 1e-12)
        # which piece a texel lies on: from a raster of the pieces' own numbers (every triangle of a piece carries one number, so nothing is blended)
        r2, c2, lv, in2 = raster(UV, F, labB[:, None].astype(np.float64), R); lm = np.full((R, R), -1.0); lm[r2[in2], c2[in2]] = lv[in2, 0]; tl = np.rint(lm[rows, cols]).astype(int)
        g = np.full(len(X), np.inf); sin_e = np.sin(np.radians(prm['elev']))
        for l in core:
            m = tl == l
            if not m.any(): continue
            oth = (np.isin(labB, core) & (labB != l)) | (labB == rodl)
            if not prm['block_seams'] and size[int(l)] == BLOCK:          # a block's texels: only a finger or the thumb standing over them makes a finger gap,
                oth = np.isin(labB, [q for q in core if size[int(q)] != BLOCK])   # not the seam to another block or to the rod
            Fo = I[oth[I].all(1)]
            S, SN = surface_points(P, N, Fo, prm['spacing'], rs); tree = cKDTree(S)
            d, i = tree.query(X[m], k=prm['k'], distance_upper_bound=prm['reach']); ok = np.isfinite(d); i = np.where(ok, i, 0)
            v = S[i] - X[m][:, None, :]; up = (v * XN[m][:, None, :]).sum(2) / np.maximum(d, 1e-9)
            d = np.where(ok & (up >= sin_e), d, np.inf); g[m] = d.min(1)
        f = ss(prm['g0'], prm['g1'], g); f = np.where(np.isfinite(g), f, 1.0)
        tgt = prm['low'] + (occ0[rows, cols] - prm['low']) * f; new[rows, cols] = np.minimum(occ0[rows, cols], tgt); covered[rows, cols] = True; gapmap[rows, cols] = g
        fin = np.isfinite(g)
        hands.append({'side_z': sgn, 'texels': int(len(g)), 'texels_with_a_gap_in_reach': int(fin.sum()),
                      'gap_mm_q10_50_90_of_those': [round(float(q) * 1000, 2) for q in np.percentile(g[fin], [10, 50, 90])] if fin.any() else None,
                      'share_of_texels_gap_under_mm': {str(t): round(float((g < t / 1000).mean()), 4) for t in (2, 4, 6, 8, 10, 14)},
                      'texels_by_piece': {str(int(l)): int((tl == l).sum()) for l in core},
                      'mean_gap_share_by_piece_under_8mm': {str(int(l)): round(float((g[tl == l] < 0.008).mean()), 4) for l in core if (tl == l).any()},
                      'occlusion_q10_50_90_before': [float(q) for q in np.percentile(occ0[rows, cols], [10, 50, 90])],
                      'occlusion_q10_50_90_after': [float(q) for q in np.percentile(new[rows, cols], [10, 50, 90])],
                      'texel_box_xy': [int(cols.min()), int(rows.min()), int(cols.max()), int(rows.max())]})
    if prm['spread'] > 0:                                              # a chart's edge texels lend their lowering to the texels just outside it
        dist, (iy, ix) = distance_transform_edt(~covered, return_indices=True); near = (~covered) & (dist <= prm['spread'] + 1e-6)
        fac = new[iy[near], ix[near]] / np.maximum(occ0[iy[near], ix[near]], 1.0); new[near] = np.minimum(occ0[near], occ0[near] * fac)
    out = orm.copy(); out[..., 0] = np.clip(np.rint(new), 0, 255).astype(np.uint8); changed = out[..., 0] != orm[..., 0]
    sq = None                                                          # the four squares trial M filled, from its own log, to check nothing outside them changed
    for cand in (os.path.join(os.path.dirname(charted), 'king_left1.maps.json'), 'out/work/king1/shape30/WM2/king_left1.maps.json'):
        if os.path.exists(cand): sq = json.load(open(cand))['squares_filled_xy']; break
    insq = np.zeros((R, R), bool)
    for x, y in (sq or []): insq[y:y + 256, x:x + 256] = True
    need = out.nbytes; free = os.statvfs(os.path.dirname(os.path.abspath(mapout)) or '.'); free_b = free.f_bavail * free.f_frsize
    os.makedirs(mapout, exist_ok=True); dst = os.path.join(mapout, 'king_left1_orm.png'); Image.fromarray(out, mode).save(dst)
    for k in ('albedo', 'normal'):                                     # the other two maps are the input's own files (links, no copy)
        q = os.path.join(mapout, 'king_left1_%s.png' % k)
        if os.path.lexists(q): os.remove(q)
        os.symlink(os.path.abspath(os.path.join(mapin, 'king_left1_%s.png' % k)), q)
    log = {'what': 'round 32 TRIAL T, not installed: finger gaps of trial H told to the occlusion channel in the fists\' own map squares', 'parameters': prm,
           'plain_shape': plain, 'plain_sha256': sha(plain), 'charted_shape': charted, 'charted_sha256': sha(charted), 'orm_in': orm_path, 'orm_in_sha256': sha(orm_path), 'orm_out': dst, 'orm_out_sha256': sha(dst),
           'orm_out_bytes': os.path.getsize(dst), 'free_bytes_before_write': int(free_b), 'raw_bytes_of_the_sheet': int(need), 'image_mode': mode,
           'texels_changed': int(changed.sum()), 'texels_changed_outside_the_four_squares': int((changed & ~insq).sum()) if sq else None, 'texels_raised': int((out[..., 0] > orm[..., 0]).sum()),
           'other_channels_equal': bool((out[..., 1:] == orm[..., 1:]).all()), 'albedo_and_normal': 'links to the input folder\'s files, not copied, not changed', 'squares_xy': sq,
           'occlusion_of_changed_texels_before_q10_50_90': [float(q) for q in np.percentile(orm[..., 0][changed], [10, 50, 90])] if changed.any() else None,
           'occlusion_of_changed_texels_after_q10_50_90': [float(q) for q in np.percentile(out[..., 0][changed], [10, 50, 90])] if changed.any() else None, 'hands': hands}
    json.dump(log, open(os.path.join(mapout, 'fistgaps.json'), 'w'), indent=1); np.save(os.path.join(mapout, 'gap_m.npy'), np.where(np.isfinite(gapmap), gapmap, -1).astype(np.float16)[np.ix_(np.any(covered, 1), np.any(covered, 0))])
    print(json.dumps(log, indent=1))


if __name__ == '__main__':
    main()
