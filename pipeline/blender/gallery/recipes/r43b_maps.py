#!/usr/bin/env python3
"""
Round 43B texture & material pass for Gallery of Kings:
  1. pillar_*        - Vivid high-value Egyptian polychrome zigzag bands (red, lapis blue,
                       malachite green, bright gold) on flared capital (v=0.02..0.18),
                       tall upper third (v=0.18..0.34), and foot (v=0.80..0.96), raised
                       bright enough to read clearly under low upper light in JOIN;
                       deep hammered dented burnished gold shaft (v=0.34..0.80) with
                       dark reflections and varied roughness instead of flat orange-gold.
  2. beam_*          - Warm ochre-red carved stone with subtle recessed coffer relief on
                       soffits (v=0.00..0.50) and dark terracotta-brown carved stone on
                       inner beam faces (v=0.50..1.00); ZERO high-contrast stripes.
  3. floor_* & sand_*- Pixel-exact alignment with floor.glb's 3D slab grid (5 cols x 6 rows/v):
                       rounded bevel normals catching firelight, deep sandy joints, chipped
                       corners, foot-polished specular roughness glints (0.38..0.54 on worn
                       slab tops vs 0.91..0.97 in sandy joints), sand banked at sides.
  4. plinth_*        - Cool dark grey-brown worn stone (NO pale sandy tan, NO speckles):
                       lit top face (v=0.00..0.36) and darker front/side faces (v=0.36..1.00)
                       with broad stone strata & chipped edges.
  5. wall_side_albedo- Preserves mural structure/figures 100%; pushes ONLY the blue ground
                       pixels toward LOOK's darker, greyer blue.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

MAPS = Path("public/assets/gallery/architecture/maps")


def fbm2(h, w, freqs, seed=0, tileable=True):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), dtype=np.float32)
    amp_sum = 0.0
    for f, amp in freqs:
        gh = max(2, int(f * h / max(h, w)))
        gw = max(2, int(f * w / max(h, w)))
        if tileable:
            gh = max(2, int(round(f)))
            gw = max(2, int(round(f)))
        g = rng.random((gh, gw), dtype=np.float32)
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC)
        out += (np.asarray(im, dtype=np.float32) / 255.0) * amp
        amp_sum += amp
    return out / max(amp_sum, 1e-6)


def height_to_normal(height, strength=3.0, tile_x=True, tile_y=True):
    h = height.astype(np.float32)
    if tile_x:
        dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5
    else:
        dx = np.gradient(h, axis=1)
    if tile_y:
        dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5
    else:
        dy = np.gradient(h, axis=0)
    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(h)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    r = np.clip((nx * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    g = np.clip((ny * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    b = np.clip((nz * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    return np.stack([r, g, b], axis=-1)


def save_rgb(path: Path, arr):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGB").save(path, optimize=True)
    print(f"Wrote {path.name}: {arr.shape[1]}x{arr.shape[0]}, {path.stat().st_size/1024:.1f} KiB")


# =============================================================================
# 1. PILLARS (1024x2048)
# =============================================================================
def build_pillar_maps():
    W, H = 1024, 2048
    u = np.linspace(0.0, 1.0, W, endpoint=False)[None, :]  # (1, W)
    v = np.linspace(0.0, 1.0, H, endpoint=False)[:, None]  # (H, 1)

    n_coarse = fbm2(H, W, [(8, 0.5), (20, 0.3), (48, 0.2)], seed=101)
    n_fine = fbm2(H, W, [(32, 0.5), (96, 0.35), (200, 0.15)], seed=102)
    # Hammered repousse dents on shaft (cellular-like multi-frequency dimples)
    rng = np.random.default_rng(103)
    dents = np.zeros((H, W), dtype=np.float32)
    # Fast periodic hammered dent field using rotated sinusoidal interference + soft Voronoi-like peaks
    ang_u = u * 2.0 * np.pi
    ang_v = v * 2.0 * np.pi
    for k in range(18):
        fu = rng.integers(5, 19)
        fv = rng.integers(12, 42)
        ph = rng.uniform(0, 2 * np.pi)
        wgt = rng.uniform(0.6, 1.2)
        wave = np.sin(fu * ang_u + fv * ang_v + ph) * np.cos((fu - 2) * ang_u - (fv + 3) * ang_v + ph * 0.7)
        dents += wgt * np.maximum(0.0, wave) ** 2
    dents = (dents - dents.min()) / (dents.max() - dents.min() + 1e-6)
    # Invert so dents are concave dimples
    dent_h = 1.0 - 0.65 * (dents ** 1.2)

    # Vertical burnished/tarnished reflection streaks on the gold shaft
    streak = 0.5 + 0.5 * np.sin(ang_u * 7.0 + 0.6 * np.sin(ang_v * 3.0)) * np.cos(ang_u * 13.0 - 0.4 * np.sin(ang_v * 5.0))
    tarnish_band = np.clip(0.5 + 0.5 * np.sin(v * 26.0 + n_coarse * 4.5), 0.0, 1.0)

    # Base deep polished hammered gold shaft (v in [0.34, 0.80]):
    # Darker oxidized gold in dents/streaks [88, 52, 18] up to rich burnished gold [212, 146, 54]
    gold_val = np.clip(0.32 + 0.52 * dent_h + 0.24 * (streak - 0.5) - 0.22 * tarnish_band * (1.0 - n_fine), 0.14, 1.0)
    albedo = np.zeros((H, W, 3), dtype=np.float32)
    albedo[..., 0] = 68.0 + 148.0 * gold_val + 14.0 * (n_fine - 0.5)
    albedo[..., 1] = 38.0 + 108.0 * (gold_val ** 1.08) + 10.0 * (n_fine - 0.5)
    albedo[..., 2] = 14.0 + 42.0 * (gold_val ** 1.25) + 6.0 * (n_fine - 0.5)

    height = 0.55 + 0.30 * dent_h + 0.06 * (n_fine - 0.5)
    ao = np.clip(150.0 + 95.0 * dent_h - 32.0 * tarnish_band, 110.0, 255.0)
    # High-contrast roughness on hammered gold: polished peaks (36..68) vs dented/tarnished hollows (108..162)
    rough = np.clip(40.0 + 98.0 * (1.0 - dent_h) + 34.0 * tarnish_band + 18.0 * (n_fine - 0.5), 34.0, 175.0)
    metal = np.clip(228.0 - 38.0 * tarnish_band - 20.0 * (1.0 - dent_h), 175.0, 250.0)

    # Vivid high-value Egyptian polychrome palette (bright enough to read under low upper light!)
    C_RED = np.array([236.0, 62.0, 42.0], dtype=np.float32)
    C_BLUE = np.array([50.0, 126.0, 242.0], dtype=np.float32)
    C_GREEN = np.array([44.0, 196.0, 134.0], dtype=np.float32)
    C_GOLD = np.array([248.0, 198.0, 74.0], dtype=np.float32)
    C_CREAM = np.array([240.0, 218.0, 168.0], dtype=np.float32)
    C_LINE = np.array([58.0, 42.0, 32.0], dtype=np.float32)

    def paint_band(mask, col, is_gold=False, h_lift=0.0):
        nonlocal albedo, height, ao, rough, metal
        m = mask.astype(np.float32)
        if not np.any(m > 0):
            return
        wear = 0.88 + 0.22 * n_fine
        for c in range(3):
            albedo[..., c] = albedo[..., c] * (1.0 - m) + np.clip(col[c] * wear, 0, 255) * m
        height = height * (1.0 - m) + (0.62 + h_lift + 0.05 * (n_fine - 0.5)) * m
        ao = ao * (1.0 - m) + (242.0 if not is_gold else 250.0) * m
        # Semi-glossy painted lacquer (rough 104..128) catches upward torchlight; gold trim gleaming (46)
        rough = rough * (1.0 - m) + ((48.0 + 18.0 * n_fine) if is_gold else (106.0 + 24.0 * n_fine)) * m
        metal = metal * (1.0 - m) + (236.0 if is_gold else 28.0) * m

    def paint_zigzag_zone(v0, v1, n_zig_u=16, n_stripes=5, colors=(C_RED, C_GOLD, C_BLUE, C_GREEN, C_RED)):
        # Triangle wave along u
        tri = np.abs(((u * n_zig_u) % 1.0) * 2.0 - 1.0)  # 0..1 sawtooth/triangle
        band_h = (v1 - v0)
        # Displace v by zigzag amplitude
        amp = band_h * 0.24
        v_rel = (v - v0 + (tri - 0.5) * amp) / band_h
        in_zone = (v >= v0) & (v <= v1)
        stripe_f = v_rel * n_stripes
        stripe_i = np.floor(stripe_f).astype(np.int32) % len(colors)
        stripe_frac = stripe_f - np.floor(stripe_f)
        # Crisp thin dark/gold outline between chevrons
        border = (stripe_frac < 0.07) | (stripe_frac > 0.93)
        for ci, col in enumerate(colors):
            m = in_zone & (stripe_i == ci) & (~border)
            paint_band(m, col, is_gold=(col is C_GOLD), h_lift=0.05 if col is C_GOLD else 0.02)
        paint_band(in_zone & border, C_LINE, is_gold=False, h_lift=-0.04)

    # A. FLARED BELL CAPITAL (v = 0.00..0.185): tall lotus petals + painted zigzag crown!
    # Boosted high-value pigments on the flared bell to overcome 3x lower upper light
    C_CAP_RED = np.array([255.0, 78.0, 52.0], dtype=np.float32)
    C_CAP_BLUE = np.array([68.0, 148.0, 255.0], dtype=np.float32)
    C_CAP_GREEN = np.array([58.0, 224.0, 152.0], dtype=np.float32)
    C_CAP_GOLD = np.array([255.0, 214.0, 92.0], dtype=np.float32)
    # Vertical painted lotus/papyrus petals around the flaring bell (16 petals)
    petal_u = (u * 16.0) % 1.0
    petal_dist = np.abs(petal_u - 0.5) * 2.0  # 0 at petal center, 1 at rib
    cap_zone = (v >= 0.015) & (v <= 0.175)
    # Alternating petal colours: red, lapis blue, malachite green, red
    petal_idx = np.floor(u * 16.0).astype(np.int32) % 4
    petal_cols = [C_CAP_RED, C_CAP_BLUE, C_CAP_GREEN, C_CAP_RED]
    # Rounded lotus petal top arch
    petal_v = (v - 0.015) / 0.160
    arch = petal_dist < (0.82 - 0.18 * np.maximum(0.0, 0.30 - petal_v) / 0.30)
    # Gold rib & inner chevron inside each petal
    paint_band(cap_zone & (~arch), C_CAP_GOLD, is_gold=True, h_lift=0.10)
    for pi in range(4):
        m = cap_zone & arch & (petal_idx == pi)
        # Inner gold/cream lotus heart
        heart = m & (petal_dist < 0.34) & (petal_v > 0.25) & (petal_v < 0.82)
        paint_band(m & (~heart), petal_cols[pi], is_gold=False, h_lift=0.03)
        paint_band(heart, C_CAP_GOLD if pi != 1 else C_CREAM, is_gold=(pi != 1), h_lift=0.06)

    # Top abacus gold rim
    paint_band(v < 0.018, C_GOLD, is_gold=True, h_lift=0.12)

    # B. TALL UPPER-THIRD ZIGZAG COLLAR (v = 0.185..0.355): reads vividly in upper third!
    paint_band((v >= 0.175) & (v < 0.192), C_GOLD, is_gold=True, h_lift=0.14)
    paint_zigzag_zone(0.192, 0.340, n_zig_u=14, n_stripes=6,
                      colors=(C_BLUE, C_GOLD, C_RED, C_GREEN, C_GOLD, C_BLUE))
    paint_band((v >= 0.340) & (v < 0.358), C_GOLD, is_gold=True, h_lift=0.14)

    # C. FOOT PAINTED ZIGZAG BAND (v = 0.805..0.975): matching bright zigzags at the foot!
    paint_band((v >= 0.790) & (v < 0.808), C_GOLD, is_gold=True, h_lift=0.14)
    paint_zigzag_zone(0.808, 0.955, n_zig_u=14, n_stripes=5,
                      colors=(C_RED, C_GOLD, C_BLUE, C_GREEN, C_RED))
    paint_band(v >= 0.955, C_GOLD, is_gold=True, h_lift=0.10)

    # Subtle overall ancient dust & scratch micro-detail
    save_rgb(MAPS / "pillar_albedo.png", albedo)
    save_rgb(MAPS / "pillar_normal.png", height_to_normal(height, strength=5.5, tile_x=True, tile_y=False))
    save_rgb(MAPS / "pillar_orm.png", np.stack([ao, rough, metal], axis=-1))


# =============================================================================
# 2. BEAMS & SOFFITS (1024x1024)
#    v in [0.00, 0.50] = SOFFIT (warm ochre-red carved stone, subtle coffer relief, NO stripes)
#    v in [0.50, 1.00] = INNER BEAM FACE (dark terracotta-brown carved stone, NO stripes)
# =============================================================================
def build_beam_maps():
    W, H = 1024, 1024
    u = np.linspace(0.0, 1.0, W, endpoint=False)[None, :]  # 1 repeat = 3.5 m pillar bay
    v = np.linspace(0.0, 1.0, H, endpoint=False)[:, None]

    n_macro = fbm2(H, W, [(4, 0.5), (12, 0.35), (28, 0.15)], seed=201)
    n_grain = fbm2(H, W, [(24, 0.45), (64, 0.35), (160, 0.20)], seed=202)
    # Subtle horizontal carved stone strata (very low contrast, NO stripes!)
    strata = 0.5 + 0.5 * np.sin(v * 38.0 + n_macro * 3.5)

    albedo = np.zeros((H, W, 3), dtype=np.float32)
    height = 0.50 + 0.08 * (n_grain - 0.5) + 0.04 * (n_macro - 0.5)
    ao = np.full((H, W), 225.0, dtype=np.float32)
    rough = np.clip(214.0 + 24.0 * n_grain, 198.0, 246.0)
    metal = np.zeros((H, W), dtype=np.float32)

    # --- SOFFIT (v in [0.00, 0.50]): warm ochre-red carved stone with subtle recessed coffer ---
    soffit = v < 0.50
    vs = np.clip(v / 0.50, 0.0, 1.0)
    # Coffer panel centered at u=0.5, vs=0.5 (matches beam.glb 3D coffer per 3.5 m bay!)
    du = np.abs(u - 0.5)
    dv = np.abs(vs - 0.5)
    # Outer stepped molding frame (|du| < 0.39, |dv| < 0.37) & inner recessed panel (|du| < 0.30, |dv| < 0.27)
    s1 = np.clip((0.40 - du) / 0.035, 0.0, 1.0) * np.clip((0.38 - dv) / 0.035, 0.0, 1.0)
    s2 = np.clip((0.30 - du) / 0.035, 0.0, 1.0) * np.clip((0.27 - dv) / 0.035, 0.0, 1.0)
    # Subtle bevel shadow along the coffer step edges (subtle carved relief, NOT high-contrast stripes)
    step_edge = np.clip(np.abs(s1 * (1.0 - s1)) * 4.0 + np.abs(s2 * (1.0 - s2)) * 4.0, 0.0, 1.0)

    # Deep warm ochre-red carved sandstone base: [88, 32, 17] -> lands on LOOK L~25-27, h~44-45 under bright soffit light!
    sof_var = 0.90 + 0.16 * n_macro + 0.07 * (n_grain - 0.5) + 0.04 * (strata - 0.5)
    sof_shade = 1.0 - 0.16 * s1 - 0.10 * s2 - 0.22 * step_edge
    sof_r = 88.0 * sof_var * sof_shade
    sof_g = 32.0 * sof_var * sof_shade
    sof_b = 17.0 * sof_var * sof_shade

    # --- INNER BEAM FACE (v in [0.50, 1.00]): dark terracotta-brown carved stone ---
    vi = np.clip((v - 0.50) / 0.50, 0.0, 1.0)
    # Matches beam.glb inner face stepped architrave: lower fascia (vi < 0.15), frieze (0.15..0.82), cornice (> 0.82)
    frieze_m = np.clip((vi - 0.13) / 0.04, 0.0, 1.0) * np.clip((0.83 - vi) / 0.04, 0.0, 1.0)
    frieze_edge = np.clip(np.abs(frieze_m * (1.0 - frieze_m)) * 4.0, 0.0, 1.0)
    # Subtle stone block vertical joints at u=0.0 and u=0.5
    vjoint = np.exp(-((np.minimum(np.abs(u - 0.0), np.minimum(np.abs(u - 0.5), np.abs(u - 1.0))) / 0.008) ** 2))

    # Deep dark terracotta-brown stone: [50, 17, 15] -> lands on LOOK L~16-18, h~20-35!
    inn_var = 0.90 + 0.16 * n_macro + 0.08 * (n_grain - 0.5)
    inn_shade = 1.0 - 0.14 * frieze_m - 0.18 * frieze_edge - 0.24 * vjoint
    inn_r = 50.0 * inn_var * inn_shade
    inn_g = 17.0 * inn_var * inn_shade
    inn_b = 15.0 * inn_var * inn_shade

    albedo[..., 0] = np.where(soffit, sof_r, inn_r)
    albedo[..., 1] = np.where(soffit, sof_g, inn_g)
    albedo[..., 2] = np.where(soffit, sof_b, inn_b)

    height = np.where(
        soffit,
        0.72 - 0.16 * s1 - 0.14 * s2 + 0.06 * (n_grain - 0.5),
        0.68 - 0.16 * frieze_m - 0.12 * vjoint + 0.06 * (n_grain - 0.5),
    )
    ao = np.where(
        soffit,
        np.clip(236.0 - 24.0 * s1 - 20.0 * s2 - 48.0 * step_edge, 130.0, 255.0),
        np.clip(226.0 - 22.0 * frieze_m - 44.0 * frieze_edge - 55.0 * vjoint, 120.0, 255.0),
    )

    save_rgb(MAPS / "beam_albedo.png", albedo)
    save_rgb(MAPS / "beam_normal.png", height_to_normal(height, strength=4.2, tile_x=True, tile_y=False))
    save_rgb(MAPS / "beam_orm.png", np.stack([ao, rough, metal], axis=-1))


# =============================================================================
# 3. FLOOR & SAND (floor 2048x2048, sand 1024x1024)
#    Exact alignment with floor.glb's 3D slab grid (5 cols x 6 rows per uv0_v)!
# =============================================================================
def build_floor_and_sand_maps():
    W, H = 2048, 2048
    u = np.linspace(0.0, 1.0, W, endpoint=False)[None, :]
    v = np.linspace(0.0, 1.0, H, endpoint=False)[:, None]

    # Exact same slab grid formula as r43b_geom.py!
    n_cols = 5.0
    n_rows = 6.0
    row_f = v * n_rows
    row_i = np.floor(row_f)
    row_hash = np.sin(row_i * 12.9898 + 4.1414) * 43758.5453
    row_hash = row_hash - np.floor(row_hash)
    stagger = 0.5 * (row_i % 2) + 0.14 * (row_hash - 0.5)
    col_f = u * n_cols + stagger
    col_i = np.floor(col_f)
    fu = col_f - col_i
    fv = row_f - row_i

    slab_w = 8.80 / n_cols
    slab_l = 34.30 / (2.5 * n_rows)
    du_m = np.minimum(fu, 1.0 - fu) * slab_w
    dv_m = np.minimum(fv, 1.0 - fv) * slab_l
    d_edge = np.minimum(du_m, dv_m)

    # Per-slab deterministic variation
    h1 = np.sin(col_i * 78.233 + row_i * 37.719) * 43758.5453
    h1 = h1 - np.floor(h1)
    h2 = np.sin(col_i * 19.193 + row_i * 91.137) * 24634.6345
    h2 = h2 - np.floor(h2)

    n_macro = fbm2(H, W, [(6, 0.45), (18, 0.35), (44, 0.20)], seed=301)
    n_mid = fbm2(H, W, [(32, 0.50), (88, 0.35), (180, 0.15)], seed=302)
    n_fine = fbm2(H, W, [(96, 0.50), (240, 0.50)], seed=303)

    # Organic worn edge perturbation (hand-dressed, chipped ancient stone edges!)
    edge_jagged = (n_mid - 0.5) * 0.038 + (n_fine - 0.5) * 0.016
    d_eff = np.maximum(0.0, d_edge + edge_jagged)

    # Joint trough & wide rounded bevel shoulder (catches firelight!)
    joint_half = 0.024
    bevel_w = 0.105
    t_bev = np.clip((d_eff - joint_half) / bevel_w, 0.0, 1.0)
    shoulder = np.power(t_bev, 0.55)  # rounded convex lip into joint

    # Chipped corners near intersections
    corner_d = np.hypot(du_m, dv_m) + (n_mid - 0.5) * 0.055
    chip_zone = np.clip(1.0 - corner_d / (0.17 + 0.09 * h2), 0.0, 1.0) * (h1 > 0.30)
    chip_h = (chip_zone ** 1.4) * (0.45 + 0.55 * n_fine)

    # Subtle internal stone cracks across some slabs
    crack_field = np.abs(n_macro - 0.5) + 0.18 * np.abs(n_mid - 0.5)
    crack = np.clip(1.0 - crack_field / 0.016, 0.0, 1.0) * (h2 > 0.55) * np.clip(t_bev, 0.0, 1.0)

    # Height field for strong bevel & stone relief normals!
    height = 0.10 + 0.72 * shoulder - 0.24 * chip_h - 0.14 * crack
    height += (0.065 * (n_mid - 0.5) + 0.032 * (n_fine - 0.5)) * np.clip(t_bev, 0.0, 1.0)
    # Subtle sand ripples inside the joints
    sand_rip = 0.025 * np.sin(u * 140.0 + v * 90.0 + n_macro * 8.0) * (1.0 - shoulder)
    height = np.clip(height + sand_rip, 0.0, 1.0)

    # Warm orange-tan sandstone palette (approved R42B tone) with rich slab variation & worn lighter bevels
    slab_tone = 0.87 + 0.24 * h1
    stone_var = slab_tone * (0.86 + 0.22 * n_macro + 0.12 * (n_mid - 0.5) + 0.06 * (n_fine - 0.5))
    # Subtle worn highlight along the rounded bevel shoulder where feet & abrasion polish the lip
    bev_wear = np.sin(t_bev * np.pi) * 0.08
    stone_r = np.clip((178.0 + 18.0 * bev_wear) * stone_var, 40, 240)
    stone_g = np.clip((134.0 + 15.0 * bev_wear) * stone_var, 30, 215)
    stone_b = np.clip((88.0 + 12.0 * bev_wear) * stone_var, 20, 185)

    # Darken chipped scars & cracks slightly
    chip_dark = 1.0 - 0.26 * chip_h - 0.34 * crack
    stone_r *= chip_dark
    stone_g *= chip_dark
    stone_b *= chip_dark

    # SAND IN THE JOINTS & BANKED AT BOTH SIDES (u < 0.24 or u > 0.76)
    in_joint = np.clip(1.0 - d_eff / 0.048, 0.0, 1.0) ** 1.35
    # Deep joint shadow trough right along the seam, with warm fine desert sand filling the joint!
    sand_col_r = 166.0 * (0.90 + 0.20 * n_fine)
    sand_col_g = 126.0 * (0.90 + 0.20 * n_fine)
    sand_col_b = 84.0 * (0.90 + 0.20 * n_fine)
    # Darken deep seam center slightly so joints read clearly as deep sandy trenches
    trough_dark = 1.0 - 0.42 * np.clip(1.0 - d_eff / 0.022, 0.0, 1.0)

    # Wind-blown sand spilling slightly onto slab edges & banking along both sides (near walls/plinths)
    side_dist = np.minimum(u, 1.0 - u)
    side_sand = np.clip((0.23 - side_dist + 0.06 * (n_macro - 0.5)) / 0.14, 0.0, 1.0) ** 1.5
    joint_sand = np.clip(in_joint * 0.92 + chip_zone * 0.35 + side_sand * 0.85, 0.0, 1.0)

    albedo = np.zeros((H, W, 3), dtype=np.float32)
    albedo[..., 0] = (stone_r * (1.0 - joint_sand) + sand_col_r * joint_sand) * trough_dark
    albedo[..., 1] = (stone_g * (1.0 - joint_sand) + sand_col_g * joint_sand) * trough_dark
    albedo[..., 2] = (stone_b * (1.0 - joint_sand) + sand_col_b * joint_sand) * trough_dark

    # ORM: foot-polished specular glints on central worn slab tops & rounded shoulders!
    # Center walkway (|u - 0.5| < 0.34) gets crisp foot-polished glints (rough 68..112 = 0.27..0.44)!
    center_polish = np.exp(-(((u - 0.5) / 0.35) ** 2))
    # Smooth worn patches inside each slab + polished bevel shoulders catching firelight
    wear_patch = np.clip(0.42 + 0.58 * (1.0 - n_mid) + 0.32 * np.sin(t_bev * np.pi), 0.0, 1.0)
    stone_rough = 176.0 - 104.0 * center_polish * wear_patch + 24.0 * (n_fine - 0.5) + 48.0 * chip_h
    # Sandy joints & side sand banks are completely matte (rough 234..248)
    rough = np.clip(stone_rough * (1.0 - joint_sand) + (236.0 + 10.0 * n_fine) * joint_sand, 68.0, 250.0)
    ao = np.clip(245.0 - 115.0 * in_joint - 55.0 * chip_h - 65.0 * crack - 18.0 * (1.0 - n_macro), 95.0, 255.0)
    metal = np.zeros((H, W), dtype=np.float32)

    save_rgb(MAPS / "floor_albedo.png", albedo)
    save_rgb(MAPS / "floor_normal.png", height_to_normal(height, strength=7.5, tile_x=True, tile_y=True))
    save_rgb(MAPS / "floor_orm.png", np.stack([ao, rough, metal], axis=-1))

    # --- SAND MAPS (1024x1024): matching warm desert sand with crisp wind ripples ---
    SW, SH = 1024, 1024
    su = np.linspace(0.0, 1.0, SW, endpoint=False)[None, :]
    sv = np.linspace(0.0, 1.0, SH, endpoint=False)[:, None]
    sn1 = fbm2(SH, SW, [(6, 0.5), (18, 0.35), (48, 0.15)], seed=311)
    sn2 = fbm2(SH, SW, [(64, 0.5), (180, 0.5)], seed=312)
    ripples = 0.5 + 0.5 * np.sin(sv * 2.0 * np.pi * 18.0 + su * 2.0 * np.pi * 2.0 + sn1 * 4.5)
    # Asymmetric wind-dune ripple profile
    rip_h = 0.55 * (ripples ** 0.75) + 0.25 * sn1 + 0.20 * sn2
    s_var = 0.90 + 0.14 * ripples + 0.10 * (sn2 - 0.5)
    sand_alb = np.stack([168.0 * s_var, 128.0 * s_var, 86.0 * s_var], axis=-1)
    sand_ao = np.clip(218.0 + 30.0 * ripples, 185.0, 255.0)
    sand_rough = np.clip(234.0 + 14.0 * sn2, 226.0, 250.0)
    sand_metal = np.zeros((SH, SW), dtype=np.float32)

    save_rgb(MAPS / "sand_albedo.png", sand_alb)
    save_rgb(MAPS / "sand_normal.png", height_to_normal(rip_h, strength=4.5, tile_x=True, tile_y=True))
    save_rgb(MAPS / "sand_orm.png", np.stack([sand_ao, sand_rough, sand_metal], axis=-1))


# =============================================================================
# 4. PLINTHS (512x512) - cool dark grey-brown worn stone, NO sandy tan, NO speckles!
#    v in [0.00, 0.36] = TOP FACE (lit grey-brown worn stone, chipped rim)
#    v in [0.36, 1.00] = SIDE/FRONT FACES (darker cool slate-grey stone that shifts
#                        to LOOK's dark grey-brown under warm orange torchlight!)
# =============================================================================
def build_plinth_maps():
    W, H = 512, 512
    u = np.linspace(0.0, 1.0, W, endpoint=False)[None, :]
    v = np.linspace(0.0, 1.0, H, endpoint=False)[:, None]

    for prefix, seed in [("plinth", 401), ("plinth_broken", 411)]:
        # Broad limestone strata & weathered patches — ZERO high-frequency speckle!
        n_broad = fbm2(H, W, [(4, 0.55), (10, 0.30), (22, 0.15)], seed=seed)
        n_med = fbm2(H, W, [(14, 0.55), (32, 0.45)], seed=seed + 1)
        strata = 0.5 + 0.5 * np.sin(v * 26.0 + n_broad * 4.0)

        is_top = v < 0.36
        # Top face: lit cool-neutral stone [140, 144, 152] with worn smoother center & chipped rim
        vt = np.clip(v / 0.36, 0.0, 1.0)
        rim_d = np.minimum(np.minimum(u, 1.0 - u), np.minimum(vt, 1.0 - vt))
        top_chip = np.clip(1.0 - (rim_d + 0.06 * (n_med - 0.5)) / 0.12, 0.0, 1.0)

        top_var = 0.88 + 0.18 * n_broad + 0.08 * (n_med - 0.5)
        # Lit cool-neutral worn stone top [218, 224, 236] -> hits LOOK's lit grey-brown top (L~22-25) under torchlight!
        top_r = (214.0 + 22.0 * top_chip) * top_var
        top_g = (220.0 + 22.0 * top_chip) * top_var
        top_b = (234.0 + 20.0 * top_chip) * top_var

        # Side/front faces: cool slate-grey stone [148, 154, 170] -> shifts to LOOK's grey-brown worn stone (L~20-25, C~16-20), NOT sandy tan!
        vs = np.clip((v - 0.36) / 0.64, 0.0, 1.0)  # 0 at top lip, 1 at base
        # Subtle darkening toward base + subtle darker weathering near bottom & vertical corner chips
        base_grad = 1.0 - 0.24 * (vs ** 1.3)
        edge_u = np.minimum(u, 1.0 - u)
        corner_chip = np.clip(1.0 - (edge_u + 0.05 * (n_med - 0.5)) / 0.09, 0.0, 1.0)
        top_lip_chip = np.clip(1.0 - (vs + 0.04 * (n_med - 0.5)) / 0.08, 0.0, 1.0)
        side_var = (0.86 + 0.20 * n_broad + 0.08 * (strata - 0.5)) * base_grad

        side_r = (146.0 + 24.0 * top_lip_chip - 24.0 * corner_chip) * side_var
        side_g = (154.0 + 24.0 * top_lip_chip - 24.0 * corner_chip) * side_var
        side_b = (172.0 + 24.0 * top_lip_chip - 24.0 * corner_chip) * side_var

        albedo = np.zeros((H, W, 3), dtype=np.float32)
        albedo[..., 0] = np.where(is_top, top_r, side_r)
        albedo[..., 1] = np.where(is_top, top_g, side_g)
        albedo[..., 2] = np.where(is_top, top_b, side_b)

        # Height for chipped edges & carved limestone texture
        height = np.where(
            is_top,
            0.70 - 0.22 * top_chip + 0.08 * (n_broad - 0.5) + 0.05 * (n_med - 0.5),
            0.66 - 0.26 * corner_chip - 0.16 * top_lip_chip + 0.09 * (strata - 0.5) + 0.07 * (n_med - 0.5),
        )
        ao = np.where(
            is_top,
            np.clip(236.0 - 42.0 * top_chip, 150.0, 255.0),
            np.clip(228.0 - 48.0 * base_grad * (1.0 - base_grad) - 56.0 * corner_chip - 35.0 * (vs ** 2), 120.0, 255.0),
        )
        # Top face slightly smoother worn stone (154..186) so it catches light; sides matte weathered stone (206..236)
        rough = np.where(
            is_top,
            np.clip(162.0 + 28.0 * n_med + 35.0 * top_chip, 145.0, 232.0),
            np.clip(208.0 + 28.0 * n_med, 194.0, 246.0),
        )
        metal = np.zeros((H, W), dtype=np.float32)

        save_rgb(MAPS / f"{prefix}_albedo.png", albedo)
        save_rgb(MAPS / f"{prefix}_normal.png", height_to_normal(height, strength=5.0, tile_x=True, tile_y=False))
        save_rgb(MAPS / f"{prefix}_orm.png", np.stack([ao, rough, metal], axis=-1))


# =============================================================================
# 5. WALLS' BLUE (wall_side_albedo.png, 1024x2048)
#    Preserves mural composition/figures 100%; pushes ONLY the blue ground
#    toward LOOK's darker, greyer blue (lower L, lower a*!).
# =============================================================================
def adjust_wall_blue():
    path = MAPS / "wall_side_albedo.png"
    arr = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    # Identify blue-ground pixels cleanly: B > R + 6 and B > G - 6 (and not near-black cracks)
    blue_excess = np.clip((b - r - 4.0) / 28.0, 0.0, 1.0)
    not_bright_white = np.clip((210.0 - r) / 60.0, 0.0, 1.0)
    mask = blue_excess * not_bright_white

    # Push toward LOOK's darker, greyer cool blue (L~10-12, a*~+6.5..+8.8, b*<0):
    # Cut red strongly, keep green muted, preserve/boost blue slightly to counter warm torchlight shift
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    target_r = (r * 0.70 + lum * 0.30) * 0.54
    target_g = (g * 0.78 + lum * 0.22) * 0.78
    target_b = (b * 0.85 + lum * 0.15) * 1.12

    out = arr.copy()
    out[..., 0] = r * (1.0 - mask) + target_r * mask
    out[..., 1] = g * (1.0 - mask) + target_g * mask
    out[..., 2] = b * (1.0 - mask) + target_b * mask
    save_rgb(path, out)


if __name__ == "__main__":
    build_pillar_maps()
    build_beam_maps()
    build_floor_and_sand_maps()
    build_plinth_maps()
    adjust_wall_blue()
    print("Done R43B maps pass.")
