"""
Round 47B: Generate cheaper rough-only floor_rough.glb (4,096 tris) and sand_rough.glb (4,512 tris)
preserving Trial 5's exact stone courses, sand toes, walked height, and loader.ts:126 lit-interior UV1.
Leaves Trial 5's full film floor.glb (32,768 tris), sand.glb (29,568 tris), and all PBR maps untouched.
"""
import math
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import r46b_floor_sand_build as r46

ARCH = r46.ARCH
FLOOR_W = r46.FLOOR_W
FLOOR_L = r46.FLOOR_L
HALF_W = r46.HALF_W
HALF_L = r46.HALF_L


def build_floor_rough():
    """Build 4,096-tri floor_rough.glb (NX=32, NZ=64) sampling Trial 5's exact walked heightfield."""
    rng = np.random.default_rng(4602)
    TW, TH = 2048, 1024

    # Reconstruct Trial 5's exact deterministic heightfield (same seed 4602 & noises)
    z_edges = [0.0]
    cur = 0.0
    while cur < FLOOR_L - 1.15:
        step = float(rng.uniform(0.96, 1.58))
        if FLOOR_L - (cur + step) < 0.80:
            break
        cur += step
        z_edges.append(cur)
    z_edges.append(FLOOR_L)
    n_courses = len(z_edges) - 1

    u_m = (np.arange(TW, dtype=np.float32) + 0.5) * (FLOOR_L / TW)
    v_m = (np.arange(TH, dtype=np.float32) + 0.5) * (FLOOR_W / TH)
    V_m, U_m = np.meshgrid(v_m, u_m, indexing="ij")

    wob_z = (r46.fbm_2d(TH, TW, [(20, 40), (60, 120)], 4631) - 0.5) * 0.026
    wob_x = (r46.fbm_2d(TH, TW, [(20, 40), (60, 120)], 4632) - 0.5) * 0.028
    U_w = np.clip(U_m + wob_z, 0.0, FLOOR_L - 1e-4)
    V_w = np.clip(V_m + wob_x, 0.0, FLOOR_W - 1e-4)

    slab_id = np.zeros((TH, TW), dtype=np.int32)
    dist_edge = np.full((TH, TW), 10.0, dtype=np.float32)
    slab_local_u = np.zeros((TH, TW), dtype=np.float32)
    slab_local_v = np.zeros((TH, TW), dtype=np.float32)

    slab_tilts, slab_heights = [], []
    sid = 0
    prev_splits = []
    for i in range(n_courses):
        z0, z1 = z_edges[i], z_edges[i + 1]
        cz = 0.5 * (z0 + z1)
        hz = max(0.2, 0.5 * (z1 - z0))
        for _ in range(14):
            xs = [0.0]
            cx = float(rng.uniform(-0.40, 0.45))
            if cx > 0.55:
                xs.append(cx)
            xcur = max(0.0, cx)
            while xcur < FLOOR_W - 1.30:
                w_step = float(rng.uniform(1.28, 2.05))
                if FLOOR_W - (xcur + w_step) < 0.88:
                    break
                xcur += w_step
                if xcur > 0.55:
                    xs.append(xcur)
            xs.append(FLOOR_W)
            if all(all(abs(s - ps) >= 0.30 for ps in prev_splits) for s in xs[1:-1]):
                break
        prev_splits = xs[1:-1]
        c_mask = (U_w >= z0) & (U_w < z1)
        dz_course = np.minimum(U_w - z0, z1 - U_w)
        for j in range(len(xs) - 1):
            x0, x1 = xs[j], xs[j + 1]
            cx_s = 0.5 * (x0 + x1)
            hx = max(0.2, 0.5 * (x1 - x0))
            m = c_mask & (V_w >= x0) & (V_w < x1)
            if not np.any(m):
                continue
            dx_s = np.minimum(V_w[m] - x0, x1 - V_w[m])
            dz_s = dz_course[m]
            d_min = np.minimum(dx_s, dz_s)
            corner_r = 0.045
            cx_c = np.maximum(0.0, corner_r - dx_s)
            cz_c = np.maximum(0.0, corner_r - dz_s)
            d_round = np.where((dx_s < corner_r) & (dz_s < corner_r),
                               corner_r - np.sqrt(cx_c * cx_c + cz_c * cz_c),
                               d_min)
            dist_edge[m] = np.maximum(0.0, d_round)
            slab_id[m] = sid
            slab_local_u[m] = (U_w[m] - cz) / hz
            slab_local_v[m] = (V_w[m] - cx_s) / hx
            _ = float(rng.uniform(0.0, 1.0))
            _ = float(rng.uniform(0.87, 1.10))
            slab_tilts.append((float(rng.uniform(-0.0052, 0.0052)),
                               float(rng.uniform(-0.0052, 0.0052))))
            slab_heights.append(float(rng.uniform(-0.0034, 0.0034)))
            _ = float(rng.uniform(-0.045, 0.045))
            _ = float(rng.uniform(0.0, math.pi))
            sid += 1

    slab_tilts = np.array(slab_tilts, dtype=np.float32)
    slab_heights = np.array(slab_heights, dtype=np.float32)
    n_macro = r46.fbm_2d(TH, TW, [(8, 16), (24, 48), (64, 128)], 4641)
    n_med = r46.fbm_2d(TH, TW, [(32, 64), (96, 192)], 4642)
    n_chip = r46.fbm_2d(TH, TW, [(80, 160), (220, 440)], 4643)
    grain = rng.normal(0.0, 1.0, (TH, TW)).astype(np.float32)

    bevel_w = 0.025 + 0.013 * n_chip
    t_bevel = np.clip((dist_edge - 0.011) / np.maximum(bevel_w, 0.012), 0.0, 1.0)
    bevel_profile = t_bevel * t_bevel * (3.0 - 2.0 * t_bevel)
    chip_dip = np.where((t_bevel > 0.12) & (t_bevel < 0.88) & (n_chip > 0.70),
                        (n_chip - 0.70) * 0.0075, 0.0)
    tx = slab_tilts[slab_id, 0]
    tz = slab_tilts[slab_id, 1]
    h_slab = slab_heights[slab_id]
    plane_h = h_slab + tx * slab_local_v + tz * slab_local_u
    r2_center = np.clip(slab_local_u ** 2 + slab_local_v ** 2, 0.0, 1.5)
    crown = 0.0014 * (1.0 - 0.6 * r2_center)
    joint_depth = 0.0068
    h_field = (
        -joint_depth
        + (joint_depth + plane_h + crown) * bevel_profile
        - chip_dip
        + (n_macro - 0.5) * 0.0032
        + (n_med - 0.5) * 0.0014
        + grain * 0.00028
    )
    h_field = h_field - float(np.median(h_field))

    # Rough-tier mesh: NX=32, NZ=64 -> 4,096 tris (8x cheaper than film's 32,768 tris)
    NX, NZ = 32, 64
    xs_g = np.linspace(-HALF_W, HALF_W, NX + 1, dtype=np.float32)
    zs_g = np.linspace(HALF_L, -HALF_L, NZ + 1, dtype=np.float32)
    ZZ, XX = np.meshgrid(zs_g, xs_g, indexing="ij")
    u0 = (HALF_L - ZZ) / FLOOR_L
    v0 = (HALF_W - XX) / FLOOR_W
    u1 = 0.002 + 0.996 * u0
    v1 = 0.002 + 0.996 * v0

    py = np.clip(v0 * (TH - 1), 0, TH - 1)
    px = np.clip(u0 * (TW - 1), 0, TW - 1)
    iy0 = np.floor(py).astype(np.int32)
    ix0 = np.floor(px).astype(np.int32)
    iy1 = np.minimum(iy0 + 1, TH - 1)
    ix1 = np.minimum(ix0 + 1, TW - 1)
    fy = py - iy0
    fx = px - ix0
    YY = (
        h_field[iy0, ix0] * (1 - fy) * (1 - fx)
        + h_field[iy0, ix1] * (1 - fy) * fx
        + h_field[iy1, ix0] * fy * (1 - fx)
        + h_field[iy1, ix1] * fy * fx
    ).astype(np.float32)

    pos = np.stack([XX.ravel(), YY.ravel(), ZZ.ravel()], axis=-1)
    uv0_arr = np.stack([u0.ravel(), v0.ravel()], axis=-1).astype(np.float32)
    uv1_arr = np.stack([u1.ravel(), v1.ravel()], axis=-1).astype(np.float32)

    rr = np.arange(NZ, dtype=np.int32)
    cc = np.arange(NX, dtype=np.int32)
    R, C = np.meshgrid(rr, cc, indexing="ij")
    i00 = R * (NX + 1) + C
    i10 = i00 + 1
    i01 = i00 + (NX + 1)
    i11 = i01 + 1
    t1 = np.stack([i00, i10, i11], axis=-1)
    t2 = np.stack([i00, i11, i01], axis=-1)
    idx = np.concatenate([t1.reshape(-1, 3), t2.reshape(-1, 3)], axis=0).ravel()

    nrm = r46.compute_normals(pos, idx)
    assert nrm[:, 1].mean() > 0.98
    nv, nt, nb = r46.write_glb(os.path.join(ARCH, "floor_rough.glb"), pos, nrm, uv0_arr, uv1_arr, idx, "GalleryFloorRough")
    print(f"Wrote floor_rough.glb: {nv:,} verts, {nt:,} tris, {nb:,} B (Y min={YY.min():.4f}, med={np.median(YY):.4f}, max={YY.max():.4f}, mean nrm Y={nrm[:,1].mean():.4f})")


def build_sand_rough():
    """Build 4,512-tri sand_rough.glb preserving Trial 5's exact sand toes, envelope, and lit UV1."""
    orig_pos, orig_uv1, lm_tot, lit_interior = r46.load_main_sand_uv1()
    orig_left = (orig_pos[:, 0] < -1.8) & lit_interior
    orig_right = (orig_pos[:, 0] > 1.8) & lit_interior
    orig_center = (orig_pos[:, 0] >= -1.8) & (orig_pos[:, 0] <= 1.8) & lit_interior

    all_pos, all_uv0, all_uv1, all_idx = [], [], [], []
    v_offset = 0

    def smooth_1d(z_arr, freqs_amps_phases):
        out = np.zeros_like(z_arr, dtype=np.float32)
        for f, a, ph in freqs_amps_phases:
            out += a * np.sin(z_arr * f + ph)
        return out

    def build_ribbon(side):
        # Rough-tier: NX=14, NZ=72 -> 2,016 tris per side (6.8x cheaper than film's 13,824 per side)
        NX, NZ = 14, 72
        zs = np.linspace(HALF_L, -HALF_L, NZ + 1, dtype=np.float32)
        side_orig_all = orig_pos[orig_pos[:, 0] < -1.8] if side < 0 else orig_pos[orig_pos[:, 0] > 1.8]
        orig_inner_z = np.empty_like(zs)
        for k, zv in enumerate(zs):
            near_z = np.abs(side_orig_all[:, 2] - zv) < 1.2
            orig_inner_z[k] = float(np.percentile(np.abs(side_orig_all[near_z, 0]), 5)) if np.any(near_z) else 2.15

        if side < 0:
            inward_tongue = 0.08 + 0.16 * np.clip(0.5 + 0.5 * smooth_1d(zs, [
                (0.23, 0.55, 0.7), (0.57, 0.30, 2.4), (1.03, 0.15, 4.1),
            ]), 0.0, 1.0)
            reach_z = np.minimum(orig_inner_z - 0.06, orig_inner_z - inward_tongue)
            wall_h_z = 0.39 + smooth_1d(zs, [(0.19, 0.10, 1.1), (0.47, 0.06, 3.6), (0.89, 0.03, 0.5)])
            crest_skew = 0.35
            isl_mask = orig_left
        else:
            inward_tongue = 0.07 + 0.19 * np.clip(0.5 + 0.5 * smooth_1d(zs, [
                (0.29, 0.55, 3.1), (0.63, 0.30, 0.6), (1.13, 0.15, 5.0),
            ]), 0.0, 1.0)
            reach_z = np.minimum(orig_inner_z - 0.06, orig_inner_z - inward_tongue)
            wall_h_z = 0.34 + smooth_1d(zs, [(0.23, 0.11, 4.4), (0.59, 0.07, 1.7), (0.97, 0.03, 2.9)])
            crest_skew = -0.25
            isl_mask = orig_right

        reach_z = np.clip(reach_z, 1.55, 2.60)
        wall_h_z = np.clip(wall_h_z, 0.22, 0.52)

        t_x = np.linspace(0.0, 1.0, NX + 1, dtype=np.float32)
        ZZ = np.repeat(zs[:, None], NX + 1, axis=1)
        x_inner = reach_z[:, None] - 0.12
        abs_x = HALF_W * (1.0 - t_x[None, :]) + x_inner * t_x[None, :]
        XX = side * abs_x

        slope = (1.0 - t_x[None, :]) ** 1.45
        swell = (
            0.026 * np.sin(ZZ * (0.39 if side < 0 else 0.44) + t_x[None, :] * 3.5 + (0.8 if side < 0 else 3.9))
            + 0.014 * np.cos(ZZ * (0.71 if side < 0 else 0.67) - t_x[None, :] * 2.7 + crest_skew)
        ) * (np.maximum(0.0, np.sin(t_x[None, :] * math.pi)) ** 1.5)
        YY = wall_h_z[:, None] * slope + swell
        toe_fade = np.clip((1.0 - t_x[None, :]) / 0.14, 0.0, 1.0)
        toe_fade = toe_fade * toe_fade * (3.0 - 2.0 * toe_fade)
        YY = np.maximum(YY * toe_fade, 0.0) - 0.008 * (1.0 - toe_fade)

        u0 = (XX + HALF_W) / 2.6
        v0 = (ZZ + HALF_L) / 3.4
        pos = np.stack([XX.ravel(), YY.ravel(), ZZ.ravel()], axis=-1).astype(np.float32)
        uv0 = np.stack([u0.ravel(), v0.ravel()], axis=-1).astype(np.float32)
        uv1 = r46.project_uv1_from_island(pos[:, [0, 2]], orig_pos[isl_mask][:, [0, 2]], orig_uv1[isl_mask])

        rr = np.arange(NZ, dtype=np.int32)
        cc = np.arange(NX, dtype=np.int32)
        R, C = np.meshgrid(rr, cc, indexing="ij")
        i00 = R * (NX + 1) + C
        i10 = i00 + 1
        i01 = i00 + (NX + 1)
        i11 = i01 + 1
        if side < 0:
            t1 = np.stack([i00, i10, i11], axis=-1)
            t2 = np.stack([i00, i11, i01], axis=-1)
        else:
            t1 = np.stack([i00, i11, i10], axis=-1)
            t2 = np.stack([i00, i01, i11], axis=-1)
        idx = np.concatenate([t1.reshape(-1, 3), t2.reshape(-1, 3)], axis=0).ravel()
        return pos, uv0, uv1, idx

    for s in (-1, 1):
        p, u0, u1, ix = build_ribbon(s)
        all_pos.append(p)
        all_uv0.append(u0)
        all_uv1.append(u1)
        all_idx.append(ix + v_offset)
        v_offset += len(p)

    # Central sand cone: NR=10, NA=24 -> 480 tris
    NR, NA = 10, 24
    rs = np.linspace(0.015, 1.32, NR + 1, dtype=np.float32)
    angs = np.linspace(0.0, 2.0 * math.pi, NA + 1, dtype=np.float32)
    RR, AA = np.meshgrid(rs, angs, indexing="ij")
    rad_wob = 1.0 + 0.06 * np.sin(AA * 3.0 + 0.7) + 0.035 * np.cos(AA * 5.0 - 1.2)
    R_eff = RR * rad_wob
    XX = R_eff * np.cos(AA)
    ZZ = 2.35 + R_eff * np.sin(AA)
    t_r = np.clip(RR / 1.32, 0.0, 1.0)
    YY = 0.205 * ((1.0 - t_r) ** 1.75) * (1.0 + 0.03 * np.sin(AA * 4.0 + RR * 3.0)) - 0.014 * (t_r ** 3)
    u0 = XX / 1.8 + 0.5
    v0 = (ZZ - 2.35) / 1.8 + 0.5
    c_pos = np.stack([XX.ravel(), YY.ravel(), ZZ.ravel()], axis=-1).astype(np.float32)
    c_uv0 = np.stack([u0.ravel(), v0.ravel()], axis=-1).astype(np.float32)
    c_uv1 = r46.project_uv1_from_island(c_pos[:, [0, 2]], orig_pos[orig_center][:, [0, 2]], orig_uv1[orig_center])

    rr = np.arange(NR, dtype=np.int32)
    aa = np.arange(NA, dtype=np.int32)
    R, A = np.meshgrid(rr, aa, indexing="ij")
    i00 = R * (NA + 1) + A
    i10 = i00 + 1
    i01 = i00 + (NA + 1)
    i11 = i01 + 1
    t1 = np.stack([i00, i10, i11], axis=-1)
    t2 = np.stack([i00, i11, i01], axis=-1)
    c_idx = np.concatenate([t1.reshape(-1, 3), t2.reshape(-1, 3)], axis=0).ravel()

    all_pos.append(c_pos)
    all_uv0.append(c_uv0)
    all_uv1.append(c_uv1)
    all_idx.append(c_idx + v_offset)

    pos = np.concatenate(all_pos, axis=0)
    uv0 = np.concatenate(all_uv0, axis=0)
    uv1 = np.concatenate(all_uv1, axis=0)
    idx = np.concatenate(all_idx, axis=0)
    nrm = r46.compute_normals(pos, idx)
    assert nrm[:, 1].mean() > 0.90
    nv, nt, nb = r46.write_glb(os.path.join(ARCH, "sand_rough.glb"), pos, nrm, uv0, uv1, idx, "GallerySandRough")
    print(f"Wrote sand_rough.glb: {nv:,} verts, {nt:,} tris, {nb:,} B (mean nrm Y={nrm[:,1].mean():.4f})")


if __name__ == "__main__":
    build_floor_rough()
    build_sand_rough()
