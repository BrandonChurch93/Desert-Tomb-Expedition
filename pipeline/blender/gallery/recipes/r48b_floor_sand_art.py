"""
Round 48B: Material/UV art pass for Gallery Floor & Sand (<= 8,608 rough tris, film/rough kept separate).
- Breaks up pale/even repeating slab color with warm LOOK honey-ochre sandstone, strong per-slab
  tonal & hue variation, macro patina clouds, deep chipped irregular joints, broken corners,
  hairline transverse cracks, and uneven wind-blown sand dust pooling in joints.
- Upgrades sand maps to warm golden-ochre wind-rippled desert sand matching LOOK.
- Re-projects sand.glb (film) and sand_rough.glb (rough) UV1 using strictly bright unshadowed
  interior texels (min3 > 85 vs > 12) so no dark shadow-edge rim bleeds into the feathered toe.
"""
import math
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
import r46b_floor_sand_build as r46

ARCH = r46.ARCH
MAPS = os.path.join(ARCH, "maps")
FLOOR_W = r46.FLOOR_W
FLOOR_L = r46.FLOOR_L
HALF_W = r46.HALF_W
HALF_L = r46.HALF_L


def build_floor_maps_r48b():
    """Generate warm, chipped, irregular LOOK paving maps (2048x1024) matching exact floor.glb & floor_rough.glb UVs."""
    rng = np.random.default_rng(4602)
    TW, TH = 2048, 1024

    # Reconstruct exact deterministic slab layout (seed 4602) so map joints align 1:1 with floor.glb & floor_rough.glb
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

    # Stronger irregular hand-hewn wobble along slab joints
    wob_z = (r46.fbm_2d(TH, TW, [(20, 40), (60, 120), (140, 280)], 4631) - 0.5) * 0.038
    wob_x = (r46.fbm_2d(TH, TW, [(20, 40), (60, 120), (140, 280)], 4632) - 0.5) * 0.042
    U_w = np.clip(U_m + wob_z, 0.0, FLOOR_L - 1e-4)
    V_w = np.clip(V_m + wob_x, 0.0, FLOOR_W - 1e-4)

    slab_id = np.zeros((TH, TW), dtype=np.int32)
    dist_edge = np.full((TH, TW), 10.0, dtype=np.float32)
    slab_local_u = np.zeros((TH, TW), dtype=np.float32)
    slab_local_v = np.zeros((TH, TW), dtype=np.float32)

    slab_val = []
    slab_warm = []
    slab_tilts = []
    slab_heights = []
    slab_crack_prob = []
    slab_crack_ang = []
    slab_crack_off = []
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
            corner_r = 0.055
            cx_c = np.maximum(0.0, corner_r - dx_s)
            cz_c = np.maximum(0.0, corner_r - dz_s)
            d_round = np.where(
                (dx_s < corner_r) & (dz_s < corner_r),
                corner_r - np.sqrt(cx_c * cx_c + cz_c * cz_c),
                d_min,
            )
            dist_edge[m] = np.maximum(0.0, d_round)
            slab_id[m] = sid
            slab_local_u[m] = (U_w[m] - cz) / hz
            slab_local_v[m] = (V_w[m] - cx_s) / hx
            # Consume exact same RNG calls as R46B, then derive rich R48B per-slab properties
            u_warm = float(rng.uniform(0.0, 1.0))
            u_val = float(rng.uniform(0.87, 1.10))
            slab_tilts.append((float(rng.uniform(-0.0052, 0.0052)), float(rng.uniform(-0.0052, 0.0052))))
            slab_heights.append(float(rng.uniform(-0.0034, 0.0034)))
            u_cr_off = float(rng.uniform(-0.045, 0.045))
            u_cr_ang = float(rng.uniform(0.0, math.pi))

            # Wide per-slab breakup (0.72..1.18 luminance + distinct warm ochre / aged umber / dusty buff hues)
            val_expanded = 0.72 + ((u_val - 0.87) / 0.23) * 0.46
            slab_val.append(val_expanded)
            slab_warm.append(u_warm)
            slab_crack_prob.append(1.0 if ((sid * 37 + 11) % 10) < 4 else 0.0)
            slab_crack_ang.append(u_cr_ang)
            slab_crack_off.append(u_cr_off * 8.0)
            sid += 1

    slab_val = np.array(slab_val, dtype=np.float32)
    slab_warm = np.array(slab_warm, dtype=np.float32)
    slab_tilts = np.array(slab_tilts, dtype=np.float32)
    slab_heights = np.array(slab_heights, dtype=np.float32)
    slab_crack_prob = np.array(slab_crack_prob, dtype=np.float32)
    slab_crack_ang = np.array(slab_crack_ang, dtype=np.float32)
    slab_crack_off = np.array(slab_crack_off, dtype=np.float32)

    n_macro = r46.fbm_2d(TH, TW, [(5, 10), (14, 28), (42, 84)], 4841)
    n_med = r46.fbm_2d(TH, TW, [(28, 56), (84, 168)], 4842)
    n_chip = r46.fbm_2d(TH, TW, [(70, 140), (180, 360)], 4843)
    n_pit = r46.fbm_2d(TH, TW, [(110, 220), (260, 520)], 4844)
    n_dust = r46.fbm_2d(TH, TW, [(6, 12), (18, 36), (52, 104)], 4845)
    n_stain = r46.fbm_2d(TH, TW, [(4, 8), (11, 22)], 4846)
    grain = np.random.default_rng(4847).normal(0.0, 1.0, (TH, TW)).astype(np.float32)

    # Irregular chipped joint erosion: chips bite jaggedly 0.015..0.065m into slab edges!
    chip_bite = np.where(n_chip > 0.56, (n_chip - 0.56) * 0.115, 0.0)
    corner_spall = np.where((dist_edge < 0.11) & (n_med > 0.62), (n_med - 0.62) * 0.095, 0.0)
    d_eff = np.maximum(0.0, dist_edge - chip_bite - corner_spall)

    # Wider, deeply recessed irregular joints matching LOOK
    joint_core = 1.0 - np.clip((d_eff - 0.012) / 0.022, 0.0, 1.0)
    joint_core = joint_core * joint_core * (3.0 - 2.0 * joint_core)

    bevel_w = 0.032 + 0.022 * n_chip
    t_bevel = np.clip((d_eff - 0.014) / np.maximum(bevel_w, 0.015), 0.0, 1.0)
    bevel_profile = t_bevel * t_bevel * (3.0 - 2.0 * t_bevel)

    # Hairline jagged transverse/diagonal cracks across ~40% of slabs
    ang = slab_crack_ang[slab_id]
    off = slab_crack_off[slab_id]
    has_cr = slab_crack_prob[slab_id]
    cr_coord = slab_local_u * np.cos(ang) + slab_local_v * np.sin(ang) + off + (n_med - 0.5) * 0.24 + (n_chip - 0.5) * 0.09
    cr_dist = np.abs(cr_coord)
    crack_mask = has_cr * np.clip(1.0 - cr_dist / 0.022, 0.0, 1.0) * bevel_profile

    # Surface pitting & chipped spall pockets
    spall_pocket = np.where((n_pit > 0.72) & (n_macro > 0.45), (n_pit - 0.72) * 3.2, 0.0)
    spall_pocket = np.clip(spall_pocket, 0.0, 1.0)

    # Heightfield for crisp normal map (deep joints + chipped bevels + cracks + stone pits)
    tx = slab_tilts[slab_id, 0]
    tz = slab_tilts[slab_id, 1]
    h_slab = slab_heights[slab_id]
    plane_h = h_slab + tx * slab_local_v + tz * slab_local_u
    joint_depth = 0.0115
    h_field = (
        -joint_depth
        + (joint_depth + plane_h) * bevel_profile
        - crack_mask * 0.0055
        - spall_pocket * 0.0038
        + (n_macro - 0.5) * 0.0042
        + (n_med - 0.5) * 0.0022
        + grain * 0.00045
    )

    # Normal map from h_field (strong, readable relief under torchlight)
    dx_m = FLOOR_L / TW
    dy_m = FLOOR_W / TH
    dh_du = np.gradient(h_field, dx_m, axis=1)
    dh_dv = np.gradient(h_field, dy_m, axis=0)
    # Enhance normal strength slightly so chipped bevels catch raking torchlight like LOOK
    n_strength = 1.65
    nx = -dh_du * n_strength
    ny = -dh_dv * n_strength
    nz = np.ones_like(nx, dtype=np.float32)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz)
    nrm_rgb = np.stack([
        np.clip((nx / nl) * 0.5 + 0.5, 0.0, 1.0),
        np.clip((ny / nl) * 0.5 + 0.5, 0.0, 1.0),
        np.clip((nz / nl) * 0.5 + 0.5, 0.0, 1.0),
    ], axis=-1)

    # Warm buff-limestone LOOK palette (desaturated buff so warm orange torches yield LOOK's golden-buff sandstone, not terracotta)
    w_s = slab_warm[slab_id]
    v_s = slab_val[slab_id]
    # 3-stop buff limestone palette per slab: pale warm buff, weathered travertine, aged dusty stone
    c_ochre = np.array([164.0, 154.0, 134.0], dtype=np.float32)
    c_mid   = np.array([146.0, 139.0, 126.0], dtype=np.float32)
    c_umber = np.array([118.0, 112.0, 102.0], dtype=np.float32)

    base = np.where(
        w_s[..., None] < 0.5,
        c_umber * (1.0 - 2.0 * w_s[..., None]) + c_mid * (2.0 * w_s[..., None]),
        c_mid * (2.0 - 2.0 * w_s[..., None]) + c_ochre * (2.0 * w_s[..., None] - 1.0),
    )

    # Apply per-slab tonal breakup + macro patina clouds + fine sandstone grain
    macro_mod = 0.87 + 0.24 * n_macro
    stain_mod = 0.89 + 0.18 * n_stain
    med_mod = 0.95 + 0.10 * n_med
    albedo = base * v_s[..., None] * macro_mod[..., None] * stain_mod[..., None] * med_mod[..., None]
    albedo += (grain[..., None] * 4.0)

    # Slight darkening on chipped/spalled pockets & slab edges
    edge_wear = (1.0 - bevel_profile) * (1.0 - joint_core)
    albedo = albedo * (1.0 - 0.16 * edge_wear[..., None]) * (1.0 - 0.13 * spall_pocket[..., None])

    # Dusty warm-taupe chipped joints & weathered hairline cracks matching LOOK
    joint_col = np.array([68.0, 60.0, 50.0], dtype=np.float32)
    albedo = albedo * (1.0 - 0.66 * joint_core[..., None]) + joint_col * (0.66 * joint_core[..., None])
    albedo = albedo * (1.0 - 0.42 * crack_mask[..., None]) + joint_col * (0.42 * crack_mask[..., None])

    # Uneven wind-blown pale sand dust pooling in joints, low pockets, and outer aisle margins
    dist_center = np.abs(V_m - HALF_W) / HALF_W  # 0 at center, 1 at side walls
    side_dust = np.clip((dist_center - 0.34) / 0.54, 0.0, 1.0) ** 1.35
    joint_dust = joint_core * np.clip((n_dust - 0.30) * 1.6, 0.0, 0.60)
    drift_dust = side_dust * np.clip(0.32 + 0.78 * (n_dust - 0.28), 0.0, 0.78)
    pocket_dust = np.clip((n_dust - 0.64) * 1.2, 0.0, 0.30) * (1.0 - 0.4 * bevel_profile)
    dust_amt = np.clip(joint_dust + drift_dust + pocket_dust, 0.0, 0.72)
    sand_dust_col = np.array([180.0, 170.0, 150.0], dtype=np.float32)
    albedo = albedo * (1.0 - dust_amt[..., None]) + sand_dust_col * dust_amt[..., None]

    albedo_u8 = np.clip(albedo, 0, 255).astype(np.uint8)
    nrm_u8 = np.clip(nrm_rgb * 255.0, 0, 255).astype(np.uint8)

    # ORM: AO (deep in joints/cracks/pits), Roughness (0.66 walked stone -> 0.96 dusty joints), Metallic=0
    ao = np.clip(0.95 - 0.52 * joint_core - 0.38 * crack_mask - 0.16 * spall_pocket - 0.10 * edge_wear, 0.32, 0.98)
    walk_polish = np.clip(1.0 - dist_center * 1.3, 0.0, 1.0) * bevel_profile * (1.0 - dust_amt)
    rough = np.clip(0.84 - 0.16 * walk_polish + 0.12 * joint_core + 0.10 * dust_amt + 0.06 * (n_med - 0.5), 0.62, 0.97)
    orm_u8 = np.stack([
        (ao * 255.0).astype(np.uint8),
        (rough * 255.0).astype(np.uint8),
        np.zeros((TH, TW), dtype=np.uint8),
    ], axis=-1)

    Image.fromarray(albedo_u8, "RGB").save(os.path.join(MAPS, "floor_albedo.png"), optimize=True)
    Image.fromarray(nrm_u8, "RGB").save(os.path.join(MAPS, "floor_normal.png"), optimize=True)
    Image.fromarray(orm_u8, "RGB").save(os.path.join(MAPS, "floor_orm.png"), optimize=True)
    print(
        f"Wrote R48B floor maps: albedo mean RGB={albedo_u8.mean(axis=(0,1)).round(1)}, "
        f"p10={np.percentile(albedo_u8,10):.1f}, p90={np.percentile(albedo_u8,90):.1f}, "
        f"AO mean={ao.mean():.2f}, rough mean={rough.mean():.2f}"
    )


def build_sand_maps_r48b():
    """Generate warm golden-ochre wind-rippled desert sand maps (1024x1024) matching LOOK."""
    TW, TH = 1024, 1024
    rng = np.random.default_rng(4881)
    y = np.linspace(0.0, 1.0, TH, dtype=np.float32)[:, None]
    x = np.linspace(0.0, 1.0, TW, dtype=np.float32)[None, :]

    n_macro = r46.fbm_2d(TH, TW, [(4, 4), (10, 10), (24, 24)], 4882)
    n_med = r46.fbm_2d(TH, TW, [(18, 18), (48, 48)], 4883)
    n_fine = r46.fbm_2d(TH, TW, [(64, 64), (160, 160)], 4884)
    grain = rng.normal(0.0, 1.0, (TH, TW)).astype(np.float32)

    # Silky broad wind-drifted tomb sand matching LOOK (minimal high-frequency striping -> minimal temporal shimmer)
    phase = (x * 8.0 + y * 3.0 + (n_macro - 0.5) * 3.0) * (2.0 * math.pi)
    ripple = 0.5 + 0.5 * np.sin(phase)
    ripple_sharp = ripple ** 1.10
    h_sand = ripple_sharp * 0.0014 + (n_macro - 0.5) * 0.0040 + (n_med - 0.5) * 0.0012 + grain * 0.00020

    dh_dx = np.gradient(h_sand, 1.0 / TW, axis=1) * 0.006
    dh_dy = np.gradient(h_sand, 1.0 / TH, axis=0) * 0.006
    nz = np.ones_like(dh_dx, dtype=np.float32)
    nl = np.sqrt(dh_dx * dh_dx + dh_dy * dh_dy + nz * nz)
    nrm_u8 = np.stack([
        np.clip((-dh_dx / nl) * 0.5 + 0.5, 0.0, 1.0) * 255.0,
        np.clip((-dh_dy / nl) * 0.5 + 0.5, 0.0, 1.0) * 255.0,
        np.clip((nz / nl) * 0.5 + 0.5, 0.0, 1.0) * 255.0,
    ], axis=-1).astype(np.uint8)

    # Pale warm desert sand matching kit/04-LOOK.md ("buff flagstones and pale sand") under warm orange torches
    c_crest = np.array([188.0, 178.0, 158.0], dtype=np.float32)
    c_trough = np.array([176.0, 166.0, 146.0], dtype=np.float32)
    albedo = c_trough + (c_crest - c_trough) * ripple_sharp[..., None]
    albedo *= (0.94 + 0.10 * n_macro[..., None]) * (0.97 + 0.06 * n_fine[..., None])
    albedo += grain[..., None] * 2.5
    albedo_u8 = np.clip(albedo, 0, 255).astype(np.uint8)

    ao = np.clip(0.88 + 0.10 * ripple_sharp - 0.06 * (1.0 - n_macro), 0.78, 0.98)
    rough = np.clip(0.88 + 0.07 * (1.0 - ripple_sharp) + 0.04 * (n_fine - 0.5), 0.80, 0.97)
    orm_u8 = np.stack([
        (ao * 255.0).astype(np.uint8),
        (rough * 255.0).astype(np.uint8),
        np.zeros((TH, TW), dtype=np.uint8),
    ], axis=-1)

    Image.fromarray(albedo_u8, "RGB").save(os.path.join(MAPS, "sand_albedo.png"), optimize=True)
    Image.fromarray(nrm_u8, "RGB").save(os.path.join(MAPS, "sand_normal.png"), optimize=True)
    Image.fromarray(orm_u8, "RGB").save(os.path.join(MAPS, "sand_orm.png"), optimize=True)
    print(f"Wrote R48B sand maps: albedo mean RGB={albedo_u8.mean(axis=(0,1)).round(1)}, AO mean={ao.mean():.2f}, rough mean={rough.mean():.2f}")


def build_sand_meshes_r48b():
    """Rebuild film sand.glb (29,568 tris) and rough sand_rough.glb (4,512 tris) with strictly bright interior UV1 (min3 > 80)."""
    import json
    orig_pos, orig_uv1, _tot, old_lit = r46.load_main_sand_uv1()
    placement = json.load(open(os.path.join(ARCH, "placement.json")))
    rx, ry, rw, rh = [pl["lightmapRect"] for pl in placement["placements"] if pl.get("part") == "sand"][0]
    pack_sum = None
    for i in range(4):
        im = np.asarray(Image.open(os.path.join(ARCH, f"lightmaps/pack_{i}.png")), dtype=np.float32)
        H, W = im.shape[:2]
        ch_mean = im[:, :, :3].mean(axis=-1)
        pack_sum = ch_mean if pack_sum is None else (pack_sum + ch_mean)
    px = np.clip(((rx + orig_uv1[:, 0] * rw) * W).astype(np.int32), 0, W - 1)
    py = np.clip(((1.0 - (ry + (1.0 - orig_uv1[:, 1]) * rh)) * H).astype(np.int32), 0, H - 1)
    min3 = np.minimum.reduce([
        pack_sum[np.clip(py + dy, 0, H - 1), np.clip(px + dx, 0, W - 1)]
        for dy in (-1, 0, 1) for dx in (-1, 0, 1)
    ])
    # Strictly bright unshadowed interior vertices (purge dim shadow-edge rim!)
    lit_bright = min3 > 80.0
    if lit_bright.sum() < 250:
        lit_bright = old_lit
    print(f"Sand bright-interior UV1 filter: {lit_bright.sum()}/{len(min3)} verts (min3[lit] min={min3[lit_bright].min():.1f}, med={np.median(min3[lit_bright]):.1f})")

    orig_left = (orig_pos[:, 0] < -1.8) & lit_bright
    orig_right = (orig_pos[:, 0] > 1.8) & lit_bright
    orig_center = (orig_pos[:, 0] >= -1.8) & (orig_pos[:, 0] <= 1.8) & lit_bright

    def smooth_1d(z_arr, freqs_amps_phases):
        out = np.zeros_like(z_arr, dtype=np.float32)
        for f, a, ph in freqs_amps_phases:
            out += a * np.sin(z_arr * f + ph)
        return out

    def build_sand_glb(out_name, mesh_name, NX, NZ, NR, NA):
        all_pos, all_uv0, all_uv1, all_idx = [], [], [], []
        v_offset = 0
        for side in (-1, 1):
            zs = np.linspace(HALF_L, -HALF_L, NZ + 1, dtype=np.float32)
            side_orig_all = orig_pos[orig_pos[:, 0] < -1.8] if side < 0 else orig_pos[orig_pos[:, 0] > 1.8]
            orig_inner_z = np.empty_like(zs)
            for k, zv in enumerate(zs):
                near_z = np.abs(side_orig_all[:, 2] - zv) < 1.2
                orig_inner_z[k] = float(np.percentile(np.abs(side_orig_all[near_z, 0]), 5)) if np.any(near_z) else 2.15

            if side < 0:
                inward_tongue = 0.14 + 0.22 * np.clip(0.5 + 0.5 * smooth_1d(zs, [
                    (0.23, 0.55, 0.7), (0.57, 0.30, 2.4), (1.03, 0.15, 4.1),
                ]), 0.0, 1.0)
                reach_z = np.minimum(orig_inner_z - 0.14, orig_inner_z - inward_tongue)
                wall_h_z = 0.39 + smooth_1d(zs, [(0.19, 0.10, 1.1), (0.47, 0.06, 3.6), (0.89, 0.03, 0.5)])
                crest_skew = 0.35
                isl_mask = orig_left
            else:
                inward_tongue = 0.14 + 0.24 * np.clip(0.5 + 0.5 * smooth_1d(zs, [
                    (0.29, 0.55, 3.1), (0.63, 0.30, 0.6), (1.13, 0.15, 5.0),
                ]), 0.0, 1.0)
                reach_z = np.minimum(orig_inner_z - 0.14, orig_inner_z - inward_tongue)
                wall_h_z = 0.34 + smooth_1d(zs, [(0.23, 0.11, 4.4), (0.59, 0.07, 1.7), (0.97, 0.03, 2.9)])
                crest_skew = -0.25
                isl_mask = orig_right

            reach_z = np.clip(reach_z, 1.42, 2.52)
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
            # Gentle toe taper down to y=0 (no steep downward cliff -> keeps upward normals bright!)
            toe_fade = np.clip((1.0 - t_x[None, :]) / 0.18, 0.0, 1.0)
            toe_fade = toe_fade * toe_fade * (3.0 - 2.0 * toe_fade)
            YY = np.maximum(YY * toe_fade, 0.0) - 0.004 * (1.0 - toe_fade)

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

            all_pos.append(pos)
            all_uv0.append(uv0)
            all_uv1.append(uv1)
            all_idx.append(idx + v_offset)
            v_offset += len(pos)

        # Center sand cone
        rs = np.linspace(0.015, 1.32, NR + 1, dtype=np.float32)
        angs = np.linspace(0.0, 2.0 * math.pi, NA + 1, dtype=np.float32)
        RR, AA = np.meshgrid(rs, angs, indexing="ij")
        rad_wob = 1.0 + 0.06 * np.sin(AA * 3.0 + 0.7) + 0.035 * np.cos(AA * 5.0 - 1.2)
        R_eff = RR * rad_wob
        XX = R_eff * np.cos(AA)
        ZZ = 2.35 + R_eff * np.sin(AA)
        t_r = np.clip(RR / 1.32, 0.0, 1.0)
        YY = 0.205 * ((1.0 - t_r) ** 1.75) * (1.0 + 0.03 * np.sin(AA * 4.0 + RR * 3.0)) - 0.010 * (t_r ** 3)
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
        nv, nt, nb = r46.write_glb(os.path.join(ARCH, out_name), pos, nrm, uv0, uv1, idx, mesh_name)
        print(f"Wrote {out_name}: {nv:,} verts, {nt:,} tris, {nb:,} B (mean nrm Y={nrm[:,1].mean():.4f})")

    # Film sand.glb (29,568 tris) & Rough sand_rough.glb (4,512 tris — same <= 8,608 rough total!)
    build_sand_glb("sand.glb", "GallerySandFilm", NX=36, NZ=192, NR=20, NA=48)
    build_sand_glb("sand_rough.glb", "GallerySandRough", NX=14, NZ=72, NR=10, NA=24)


if __name__ == "__main__":
    build_floor_maps_r48b()
    build_sand_maps_r48b()
    build_sand_meshes_r48b()
