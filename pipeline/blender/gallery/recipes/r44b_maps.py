#!/usr/bin/env python3
"""
Round 44B texture & material pass for Gallery of Kings:
  1. pillar_* - Upgrades flared bell capital (v = 0.015..0.185) from striped flower-pot
                verticals to BROAD OVERLAPPING FLAME-SHAPED PAINTED PETALS matching LOOK
                (two staggered overlapping tiers of pointed lotus/flame petals in deep
                crimson-red, lapis blue, turquoise-green, and burnished gold with dark/gold
                outlines). Preserves the upper/lower painted bands and deep hammered gold
                shaft between bands without brightening the whole picture.
  2. beam_*   - Keeps carved architectural stone grain & stepped soffit/cornice relief,
                removes bright orange-red glow and large repeated panel outlines so the
                ceiling retreats into shadow like LOOK.
  3. floor_*  - Pixel-exact match to r44b_geom.py's varied per-edge flagstones:
                flatter broad stone faces (no uniform molded rolls, no straight top
                incisions), ~35% nearly flush hairline joints, ~40% crisp hand-hewn worn
                edges, ~25% locally chipped/broken edge pockets, compact pale sand tucked
                into dark joints, foot wear and restrained honed-stone glints (roughness
                118..152 on worn aisle flats vs 236..248 in matte sandy joints).
  4. sand_*   - Fine irregular granular desert sand with soft non-repeating wind swells
                (ZERO equal parallel sinusoidal grooves!).
"""
from pathlib import Path
import numpy as np
from PIL import Image

MAPS = Path("public/assets/gallery/architecture/maps")


def fbm2(h, w, freqs, seed=0, tileable=True):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), dtype=np.float32)
    amp_sum = 0.0
    for f, amp in freqs:
        gh = max(2, int(round(f))) if tileable else max(2, int(f * h / max(h, w)))
        gw = max(2, int(round(f))) if tileable else max(2, int(f * w / max(h, w)))
        g = rng.random((gh, gw), dtype=np.float32)
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC)
        out += (np.asarray(im, dtype=np.float32) / 255.0) * amp
        amp_sum += amp
    return out / max(amp_sum, 1e-6)


def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / np.maximum(edge1 - edge0, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def hash2(a, b, seed=0.0):
    h = np.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453123
    return h - np.floor(h)


def height_to_normal(height, strength=3.0, tile_x=True, tile_y=True):
    h = height.astype(np.float32)
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5 if tile_x else np.gradient(h, axis=1)
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5 if tile_y else np.gradient(h, axis=0)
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
# 1. PILLARS (1024x2048): broad overlapping flame-shaped painted petals on cap
#    + preserved upper/lower painted bands + deep hammered gold shaft!
# =============================================================================
def build_pillar_maps():
    W, H = 1024, 2048
    u = np.linspace(0.0, 1.0, W, endpoint=False)[None, :]
    v = np.linspace(0.0, 1.0, H, endpoint=False)[:, None]

    n_coarse = fbm2(H, W, [(8, 0.5), (20, 0.3), (48, 0.2)], seed=101)
    n_fine = fbm2(H, W, [(32, 0.5), (96, 0.35), (200, 0.15)], seed=102)

    # Hammered repousse dents on deep gold shaft (preserved from 43B!)
    rng = np.random.default_rng(103)
    dents = np.zeros((H, W), dtype=np.float32)
    ang_u = u * 2.0 * np.pi
    ang_v = v * 2.0 * np.pi
    for _ in range(18):
        fu = rng.integers(5, 19)
        fv = rng.integers(12, 42)
        ph = rng.uniform(0, 2 * np.pi)
        wgt = rng.uniform(0.6, 1.2)
        wave = np.sin(fu * ang_u + fv * ang_v + ph) * np.cos((fu - 2) * ang_u - (fv + 3) * ang_v + ph * 0.7)
        dents += wgt * np.maximum(0.0, wave) ** 2
    dents = (dents - dents.min()) / (dents.max() - dents.min() + 1e-6)
    dent_h = 1.0 - 0.65 * (dents ** 1.2)

    streak = 0.5 + 0.5 * np.sin(ang_u * 7.0 + 0.6 * np.sin(ang_v * 3.0)) * np.cos(ang_u * 13.0 - 0.4 * np.sin(ang_v * 5.0))
    tarnish_band = np.clip(0.5 + 0.5 * np.sin(v * 26.0 + n_coarse * 4.5), 0.0, 1.0)

    gold_val = np.clip(0.32 + 0.52 * dent_h + 0.24 * (streak - 0.5) - 0.22 * tarnish_band * (1.0 - n_fine), 0.14, 1.0)
    albedo = np.zeros((H, W, 3), dtype=np.float32)
    albedo[..., 0] = 68.0 + 148.0 * gold_val + 14.0 * (n_fine - 0.5)
    albedo[..., 1] = 38.0 + 108.0 * (gold_val ** 1.08) + 10.0 * (n_fine - 0.5)
    albedo[..., 2] = 14.0 + 42.0 * (gold_val ** 1.25) + 6.0 * (n_fine - 0.5)

    height = 0.55 + 0.30 * dent_h + 0.06 * (n_fine - 0.5)
    ao = np.clip(150.0 + 95.0 * dent_h - 32.0 * tarnish_band, 110.0, 255.0)
    rough = np.clip(40.0 + 98.0 * (1.0 - dent_h) + 34.0 * tarnish_band + 18.0 * (n_fine - 0.5), 34.0, 175.0)
    metal = np.clip(228.0 - 38.0 * tarnish_band - 20.0 * (1.0 - dent_h), 175.0, 250.0)

    # Egyptian polychrome palette (preserved richness, not overly neon)
    C_RED = np.array([228.0, 56.0, 38.0], dtype=np.float32)
    C_BLUE = np.array([46.0, 118.0, 232.0], dtype=np.float32)
    C_GREEN = np.array([40.0, 186.0, 128.0], dtype=np.float32)
    C_GOLD = np.array([244.0, 192.0, 68.0], dtype=np.float32)
    C_LINE = np.array([42.0, 30.0, 22.0], dtype=np.float32)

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
        rough = rough * (1.0 - m) + ((48.0 + 18.0 * n_fine) if is_gold else (106.0 + 24.0 * n_fine)) * m
        metal = metal * (1.0 - m) + (236.0 if is_gold else 28.0) * m

    def paint_zigzag_zone(v0, v1, n_zig_u=14, n_stripes=5, colors=(C_RED, C_GOLD, C_BLUE, C_GREEN, C_RED)):
        tri = np.abs(((u * n_zig_u) % 1.0) * 2.0 - 1.0)
        band_h = v1 - v0
        amp = band_h * 0.24
        v_rel = (v - v0 + (tri - 0.5) * amp) / band_h
        in_zone = (v >= v0) & (v <= v1)
        stripe_f = v_rel * n_stripes
        stripe_i = np.floor(stripe_f).astype(np.int32) % len(colors)
        stripe_frac = stripe_f - np.floor(stripe_f)
        border = (stripe_frac < 0.07) | (stripe_frac > 0.93)
        for ci, col in enumerate(colors):
            m = in_zone & (stripe_i == ci) & (~border)
            paint_band(m, col, is_gold=(col is C_GOLD), h_lift=0.05 if col is C_GOLD else 0.02)
        paint_band(in_zone & border, C_LINE, is_gold=False, h_lift=-0.04)

    # =========================================================================
    # A. FLARED BELL CAPITAL (v = 0.015..0.175):
    #    BROAD OVERLAPPING FLAME-SHAPED PAINTED PETALS OF LOOK (R2 1B)!
    #    - 8 broad overlapping main flame petals + 8 offset back flame petals
    #      peeking between them, with layered pointed lotus/flame color hearts
    #      and crisp dark/gold outlines (NO striped flower-pot verticals!).
    # =========================================================================
    C_CAP_RED = np.array([242.0, 66.0, 44.0], dtype=np.float32)
    C_CAP_BLUE = np.array([56.0, 134.0, 245.0], dtype=np.float32)
    C_CAP_GREEN = np.array([48.0, 206.0, 140.0], dtype=np.float32)
    C_CAP_GOLD = np.array([250.0, 202.0, 78.0], dtype=np.float32)
    C_CAP_DARK = np.array([48.0, 32.0, 22.0], dtype=np.float32)

    cap_v0, cap_v1 = 0.015, 0.175
    cap_zone = (v >= cap_v0) & (v <= cap_v1)
    # t_up = 0 at neck bottom (v = 0.175), 1 at flaring top rim (v = 0.015)
    t_up = np.clip((cap_v1 - v) / (cap_v1 - cap_v0), 0.0, 1.0)

    # Dark shadowed recess background behind the overlapping petals
    paint_band(cap_zone, C_CAP_DARK, is_gold=False, h_lift=-0.08)

    def flame_half_width(t, peak_w=0.64):
        """
        Broad lotus/flame petal silhouette:
          - Rounded broad belly from t = 0.0..0.48
          - Graceful inward flame-tip taper to a sharp pointed cusp at t = 0.98!
        """
        belly = np.sin(np.clip(t / 0.55, 0.0, 1.0) * (np.pi * 0.5)) ** 0.55
        taper = np.clip((1.0 - t) / 0.62, 0.0, 1.0) ** 0.78
        # Blend broad base into pointed flame cusp
        return peak_w * np.where(t < 0.38, 0.76 + 0.24 * belly, taper * (1.0 + 0.18 * np.sin(t * np.pi)))

    n_petals = 8.0

    # --- TIER 1 (BACK OVERLAPPED FLAME PETALS, offset by +0.5 petal) ---
    u_back = (u * n_petals + 0.5) % 1.0
    d_back = np.abs(u_back - 0.5) * 2.0  # 0 at petal centerline, 1 at midpoint
    idx_back = np.floor((u * n_petals + 0.5) % n_petals).astype(np.int32)
    # Back petals rise slightly higher right to the flaring rim
    w_back = flame_half_width(np.clip(t_up * 0.96, 0.0, 1.0), peak_w=0.82)
    in_back = cap_zone & (d_back <= w_back)
    back_outer_edge = in_back & (d_back > w_back - 0.08)
    back_gold_rib = in_back & (d_back > w_back - 0.15) & (~back_outer_edge)
    back_inner_heart = in_back & (d_back <= w_back * 0.54) & (t_up > 0.16) & (t_up < 0.84)

    # Alternate back petals between lapis blue and turquoise-green with warm gold inner flame
    back_is_blue = (idx_back % 2) == 0
    paint_band(in_back & back_is_blue, C_CAP_BLUE, is_gold=False, h_lift=0.01)
    paint_band(in_back & (~back_is_blue), C_CAP_GREEN, is_gold=False, h_lift=0.01)
    paint_band(back_inner_heart, C_CAP_GOLD, is_gold=True, h_lift=0.03)
    paint_band(back_gold_rib, C_CAP_GOLD, is_gold=True, h_lift=0.04)
    paint_band(back_outer_edge, C_CAP_DARK, is_gold=False, h_lift=-0.03)

    # --- TIER 2 (FOREGROUND BROAD OVERLAPPING FLAME PETALS!) ---
    u_front = (u * n_petals) % 1.0
    d_front = np.abs(u_front - 0.5) * 2.0
    idx_front = np.floor((u * n_petals) % n_petals).astype(np.int32)
    # Broad foreground flame petals spanning ~0.92 of each bay at belly, overlapping Tier 1!
    w_front = flame_half_width(np.clip(t_up * 1.04, 0.0, 1.0), peak_w=0.92)
    in_front = cap_zone & (d_front <= w_front) & (t_up <= 0.96)
    # Subtle drop-shadow just outside the overlapping foreground petal edge onto Tier 1
    front_shadow = cap_zone & (~in_front) & (d_front <= w_front + 0.07) & (t_up <= 0.97)
    paint_band(front_shadow, C_CAP_DARK, is_gold=False, h_lift=-0.04)

    front_dark_outline = in_front & (d_front > w_front - 0.07)
    front_gold_border = in_front & (d_front > w_front - 0.16) & (~front_dark_outline)
    # Layered concentric flame-shaped inner bands (red -> gold -> lapis/green heart like LOOK!)
    front_mid_band = in_front & (d_front <= w_front * 0.66) & (t_up > 0.06) & (t_up < 0.86)
    front_core = in_front & (d_front <= w_front * 0.36) & (t_up > 0.14) & (t_up < 0.72)

    # Alternate foreground petals: Crimson-Red outer / Gold-Blue flame heart vs Lapis-Blue outer / Red-Gold flame heart
    front_is_red = (idx_front % 2) == 0
    paint_band(in_front & front_is_red, C_CAP_RED, is_gold=False, h_lift=0.07)
    paint_band(in_front & (~front_is_red), C_CAP_BLUE, is_gold=False, h_lift=0.07)
    paint_band(front_mid_band & front_is_red, C_CAP_GOLD, is_gold=True, h_lift=0.09)
    paint_band(front_mid_band & (~front_is_red), C_CAP_RED, is_gold=False, h_lift=0.09)
    paint_band(front_core & front_is_red, C_CAP_BLUE, is_gold=False, h_lift=0.10)
    paint_band(front_core & (~front_is_red), C_CAP_GOLD, is_gold=True, h_lift=0.10)
    paint_band(front_gold_border, C_CAP_GOLD, is_gold=True, h_lift=0.11)
    paint_band(front_dark_outline, C_CAP_DARK, is_gold=False, h_lift=0.03)

    # Top abacus gold rim
    paint_band(v < 0.018, C_GOLD, is_gold=True, h_lift=0.13)

    # B. TALL UPPER-THIRD ZIGZAG COLLAR (v = 0.175..0.358) - preserved from 43B!
    paint_band((v >= 0.175) & (v < 0.192), C_GOLD, is_gold=True, h_lift=0.14)
    paint_zigzag_zone(0.192, 0.340, n_zig_u=14, n_stripes=6,
                      colors=(C_BLUE, C_GOLD, C_RED, C_GREEN, C_GOLD, C_BLUE))
    paint_band((v >= 0.340) & (v < 0.358), C_GOLD, is_gold=True, h_lift=0.14)

    # C. FOOT PAINTED ZIGZAG BAND (v = 0.790..0.975) - preserved from 43B!
    paint_band((v >= 0.790) & (v < 0.808), C_GOLD, is_gold=True, h_lift=0.14)
    paint_zigzag_zone(0.808, 0.955, n_zig_u=14, n_stripes=5,
                      colors=(C_RED, C_GOLD, C_BLUE, C_GREEN, C_RED))
    paint_band(v >= 0.955, C_GOLD, is_gold=True, h_lift=0.10)

    save_rgb(MAPS / "pillar_albedo.png", albedo)
    save_rgb(MAPS / "pillar_normal.png", height_to_normal(height, strength=5.5, tile_x=True, tile_y=False))
    save_rgb(MAPS / "pillar_orm.png", np.stack([ao, rough, metal], axis=-1))


# =============================================================================
# 2. BEAMS & SOFFITS (1024x1024):
#    Dark shadowed carved stone retreating into shadow like LOOK (R2 1B)!
#    NO bright orange-red glow, NO large repeated rectangular panel outlines!
# =============================================================================
def build_beam_maps():
    W, H = 1024, 1024
    u = np.linspace(0.0, 1.0, W, endpoint=False)[None, :]
    v = np.linspace(0.0, 1.0, H, endpoint=False)[:, None]

    n_macro = fbm2(H, W, [(4, 0.5), (12, 0.35), (28, 0.15)], seed=201)
    n_grain = fbm2(H, W, [(24, 0.45), (64, 0.35), (160, 0.20)], seed=202)

    albedo = np.zeros((H, W, 3), dtype=np.float32)
    rough = np.clip(226.0 + 20.0 * n_grain, 210.0, 248.0)
    metal = np.zeros((H, W), dtype=np.float32)

    # --- SOFFIT (v in [0.00, 0.50]): continuous stepped carved dark stone (NO repeated boxes!) ---
    soffit = v < 0.50
    vs = np.clip(v / 0.50, 0.0, 1.0)
    dv = np.abs(vs - 0.5)
    # Matches r44b_geom.py continuous stepped soffit recess (no rectangular bay box edges!)
    s1 = smoothstep(0.42, 0.34, dv)
    s2 = smoothstep(0.28, 0.21, dv)
    # Subtle transverse stone lintel joint at u = 0.0 (above pillar)
    vjoint_s = np.exp(-((np.minimum(u, 1.0 - u) / 0.009) ** 2))

    # Deep muted dark shadowed stone-umber [34, 24, 18] — retreats into shadow like LOOK!
    sof_var = 0.88 + 0.18 * n_macro + 0.08 * (n_grain - 0.5)
    sof_shade = 1.0 - 0.14 * s1 - 0.10 * s2 - 0.22 * vjoint_s
    sof_r = 34.0 * sof_var * sof_shade
    sof_g = 24.0 * sof_var * sof_shade
    sof_b = 18.0 * sof_var * sof_shade

    # --- INNER BEAM FACE (v in [0.50, 1.00]): deep shadowed carved architrave/cornice ---
    vi = np.clip((v - 0.50) / 0.50, 0.0, 1.0)
    frieze_m = smoothstep(0.11, 0.17, vi) * smoothstep(0.86, 0.79, vi)
    reveal = np.exp(-(((vi - 0.77) / 0.025) ** 2)) + np.exp(-(((vi - 0.17) / 0.025) ** 2))
    vjoint_i = np.exp(-((np.minimum(np.abs(u - 0.0), np.minimum(np.abs(u - 0.5), np.abs(u - 1.0))) / 0.008) ** 2))

    # Deep dark shadowed stone [24, 18, 15] — NO bright orange-red glow!
    inn_var = 0.88 + 0.18 * n_macro + 0.08 * (n_grain - 0.5)
    inn_shade = 1.0 - 0.15 * frieze_m - 0.22 * reveal - 0.24 * vjoint_i
    inn_r = 24.0 * inn_var * inn_shade
    inn_g = 18.0 * inn_var * inn_shade
    inn_b = 15.0 * inn_var * inn_shade

    albedo[..., 0] = np.where(soffit, sof_r, inn_r)
    albedo[..., 1] = np.where(soffit, sof_g, inn_g)
    albedo[..., 2] = np.where(soffit, sof_b, inn_b)

    height = np.where(
        soffit,
        0.68 - 0.14 * s1 - 0.10 * s2 - 0.12 * vjoint_s + 0.07 * (n_grain - 0.5),
        0.66 - 0.16 * frieze_m - 0.10 * reveal - 0.12 * vjoint_i + 0.07 * (n_grain - 0.5),
    )
    ao = np.where(
        soffit,
        np.clip(220.0 - 26.0 * s1 - 20.0 * s2 - 48.0 * vjoint_s, 110.0, 245.0),
        np.clip(212.0 - 24.0 * frieze_m - 42.0 * reveal - 52.0 * vjoint_i, 105.0, 245.0),
    )

    save_rgb(MAPS / "beam_albedo.png", albedo)
    save_rgb(MAPS / "beam_normal.png", height_to_normal(height, strength=3.8, tile_x=True, tile_y=False))
    save_rgb(MAPS / "beam_orm.png", np.stack([ao, rough, metal], axis=-1))


# =============================================================================
# 3. FLOOR & SAND (floor 2048x2048, sand 1024x1024):
#    Pixel-exact match to r44b_geom.py:
#      - Flatter broad stone slab faces (NO uniform molded rolls, NO straight incisions!)
#      - Varied per-edge joints (~35% nearly flush, ~40% hand-hewn worn, ~25% broken/chipped)
#      - Compact pale sand tucked inside dark joints & chipped pockets
#      - Foot wear & restrained glints (roughness 118..152 on worn aisle flats)
#      - Sand maps with ZERO equal parallel sinusoidal grooves!
# =============================================================================
def build_floor_and_sand_maps():
    W, H = 2048, 2048
    u = np.linspace(0.0, 1.0, W, endpoint=False)[None, :]
    v = np.linspace(0.0, 1.0, H, endpoint=False)[:, None]

    # Exact same slab grid & hashes as r44b_geom.py! (5 cols x 9 rows/v -> 1.52 m course length like LOOK!)
    n_cols = 5.0
    n_rows = 9.0
    row_f = v * n_rows
    row_i = np.floor(row_f)
    row_hash = hash2(row_i, np.zeros_like(row_i), 1.3)
    stagger = 0.5 * (row_i % 2) + 0.18 * (row_hash - 0.5)
    col_f = u * n_cols + stagger
    col_i = np.floor(col_f)
    fu = col_f - col_i
    fv = row_f - row_i

    slab_w = 8.80 / n_cols                # 1.760 m
    slab_l = 34.30 / (2.5 * n_rows)       # 1.524 m
    du_m = np.minimum(fu, 1.0 - fu) * slab_w
    dv_m = np.minimum(fv, 1.0 - fv) * slab_l

    near_col_edge = np.where(fu < 0.5, col_i, col_i + 1.0)
    near_row_edge = np.where(fv < 0.5, row_i, row_i + 1.0)

    h_edge_u = hash2(near_col_edge, row_i, 11.7)
    h_edge_v = hash2(near_row_edge, np.floor((u * n_cols + stagger) * 0.5), 23.1)

    n_macro = fbm2(H, W, [(6, 0.45), (18, 0.35), (44, 0.20)], seed=301)
    n_mid = fbm2(H, W, [(36, 0.50), (96, 0.35), (210, 0.15)], seed=302)
    n_fine = fbm2(H, W, [(140, 0.45), (340, 0.35), (680, 0.20)], seed=303)

    # Organic hand-dressed edge wobble (crisp irregular stone junctions!)
    wob_u = (n_mid - 0.5) * 0.026 + (n_fine - 0.5) * 0.012
    wob_v = (np.roll(n_mid, 173, axis=0) - 0.5) * 0.026 + (n_fine - 0.5) * 0.012
    du_eff = np.maximum(0.0, du_m + wob_u)
    dv_eff = np.maximum(0.0, dv_m + wob_v)

    def edge_map_profile(d_eff, edge_h, along_n):
        is_flush = edge_h < 0.30
        is_broken = edge_h > 0.70

        j_half = np.where(is_flush, 0.006, np.where(is_broken, 0.016, 0.011))
        bevel = np.where(is_flush, 0.012, np.where(is_broken, 0.028, 0.020))
        depth = np.where(is_flush, 0.26, np.where(is_broken, 0.80, 0.54))

        # Flat-topped slab plateau right up to the crisp arris (NO broad uniform molded roll!)
        t = smoothstep(j_half, j_half + bevel, d_eff)
        drop = depth * (1.0 - t)

        # Real localized jagged chips/breaks along broken & selected worn edges
        chip_spot = np.clip((along_n - 0.52) / 0.34, 0.0, 1.0)
        chip_w = 0.075 + 0.070 * chip_spot
        chip_reach = smoothstep(chip_w, 0.008, d_eff)
        chip_amp = np.where(is_broken, 0.62, np.where(is_flush, 0.05, 0.22))
        chip_drop = chip_amp * chip_spot * chip_reach

        # Crisp dark crevice shadow strictly inside the joint seam + compact pale sand inside wider/broken pockets
        joint_core = smoothstep(j_half * 1.55, j_half * 0.30, d_eff)
        sand_pack = np.clip(
            smoothstep(j_half * 2.2, j_half * 0.55, d_eff) * np.where(is_flush, 0.28, 0.88)
            + chip_spot * chip_reach * np.where(is_broken, 0.88, 0.42),
            0.0, 1.0,
        )
        return drop + chip_drop, t, joint_core, sand_pack

    drop_u, t_u, core_u, sand_u = edge_map_profile(du_eff, h_edge_u, n_mid)
    drop_v, t_v, core_v, sand_v = edge_map_profile(dv_eff, h_edge_v, np.roll(n_mid, 311, axis=1))

    edge_drop = np.maximum(drop_u, drop_v)
    t_flat = np.minimum(t_u, t_v)
    joint_core = np.maximum(core_u, core_v)
    joint_sand = np.maximum(sand_u, sand_v)

    # Per-slab variation
    h1 = hash2(col_i, row_i, 3.1)
    h2 = hash2(col_i, row_i, 7.7)
    h3 = hash2(col_i, row_i, 19.3)

    # Real chipped slab corners at ~45% of T-junctions
    corner_d = np.hypot(du_m, dv_m) + (n_mid - 0.5) * 0.042
    chip_zone = smoothstep(0.14 + 0.08 * h2, 0.012, corner_d) * (h1 > 0.55)
    chip_h = chip_zone * (0.50 + 0.50 * n_fine)

    # Height field: FLATTER BROAD FACES + crisp varied joints + real hand-hewn sandstone micro-pitting!
    # ZERO straight incisions across slab tops!
    height = 0.86 - 0.68 * np.clip(edge_drop, 0.0, 1.0) - 0.26 * chip_h
    height += (0.045 * (n_mid - 0.5) + 0.036 * (n_fine - 0.5)) * t_flat
    height = np.clip(height, 0.0, 1.0)

    # Warm ancient hand-hewn sandstone/limestone slab palette with cool-warm per-slab shifts like LOOK!
    slab_tone = 0.82 + 0.30 * h1
    cool_shift = (h3 - 0.5) * 0.12
    stone_var = slab_tone * (0.86 + 0.20 * n_macro + 0.14 * (n_mid - 0.5) + 0.10 * (n_fine - 0.5))
    # Subtle crisp light edge-catch on the upper arris of worn slabs
    arris_wear = smoothstep(0.008, 0.025, np.minimum(du_eff, dv_eff)) * smoothstep(0.055, 0.025, np.minimum(du_eff, dv_eff))
    aisle_wear = np.exp(-(((u - 0.5) / 0.34) ** 2))
    stone_r = np.clip((172.0 + 12.0 * aisle_wear + 14.0 * arris_wear) * stone_var * (1.0 - cool_shift * 0.3), 42, 235)
    stone_g = np.clip((132.0 + 10.0 * aisle_wear + 11.0 * arris_wear) * stone_var * (1.0 + cool_shift * 0.1), 32, 210)
    stone_b = np.clip((90.0 + 8.0 * aisle_wear + 8.0 * arris_wear) * stone_var * (1.0 + cool_shift * 0.6), 22, 180)

    # Darken local chipped pockets slightly
    chip_dark = 1.0 - 0.28 * chip_h
    stone_r *= chip_dark
    stone_g *= chip_dark
    stone_b *= chip_dark

    # COMPACT PALE SAND PACKED INSIDE DARK JOINTS (exact LOOK contrast!)
    pale_sand_r = 204.0 * (0.90 + 0.18 * n_fine)
    pale_sand_g = 164.0 * (0.90 + 0.18 * n_fine)
    pale_sand_b = 114.0 * (0.90 + 0.18 * n_fine)

    # Crisp dark shadow crevice right at the slab edge (like LOOK's dark mortar/shadow lines!)
    rim_shadow = 1.0 - 0.68 * np.clip(joint_core * 0.85 + (1.0 - t_flat) * 0.45, 0.0, 1.0)
    # Compact pale sand fills the recessed wider/broken joint pockets while hairline seams stay crisp dark!
    sand_mix = np.clip(joint_sand * (0.55 + 0.45 * n_mid) + chip_zone * 0.58, 0.0, 0.90)
    side_dist = np.minimum(u, 1.0 - u)
    side_sand = smoothstep(0.24 + 0.07 * (n_macro - 0.5), 0.10, side_dist) * 0.78
    total_sand = np.clip(np.maximum(sand_mix, side_sand), 0.0, 0.94)

    sand_shade = 1.0 - 0.42 * joint_core * (1.0 - 0.55 * sand_mix)
    albedo = np.zeros((H, W, 3), dtype=np.float32)
    albedo[..., 0] = stone_r * rim_shadow * (1.0 - total_sand) + pale_sand_r * sand_shade * total_sand
    albedo[..., 1] = stone_g * rim_shadow * (1.0 - total_sand) + pale_sand_g * sand_shade * total_sand
    albedo[..., 2] = stone_b * rim_shadow * (1.0 - total_sand) + pale_sand_b * sand_shade * total_sand

    # ORM: RESTRAINED GLINTS & FOOT WEAR (honed stone rough 114..154 on worn aisle flats; matte 238..250 in sand)
    wear_patch = np.clip(0.35 + 0.65 * (1.0 - n_mid), 0.0, 1.0)
    stone_rough = 194.0 - 76.0 * aisle_wear * wear_patch + 24.0 * (n_fine - 0.5) + 40.0 * chip_h
    rough = np.clip(stone_rough * (1.0 - total_sand) + (238.0 + 10.0 * n_fine) * total_sand, 114.0, 250.0)
    ao = np.clip(248.0 - 128.0 * joint_core - 52.0 * (1.0 - t_flat) - 58.0 * chip_h - 16.0 * (1.0 - n_macro), 86.0, 255.0)
    metal = np.zeros((H, W), dtype=np.float32)

    save_rgb(MAPS / "floor_albedo.png", albedo)
    save_rgb(MAPS / "floor_normal.png", height_to_normal(height, strength=4.6, tile_x=True, tile_y=True))
    save_rgb(MAPS / "floor_orm.png", np.stack([ao, rough, metal], axis=-1))

    # --- SAND MAPS (1024x1024): fine irregular granular sand, ZERO parallel sinusoidal grooves! ---
    SW, SH = 1024, 1024
    sn_macro = fbm2(SH, SW, [(3, 0.50), (8, 0.35), (20, 0.15)], seed=411)
    sn_mid = fbm2(SH, SW, [(18, 0.45), (48, 0.35), (110, 0.20)], seed=412)
    sn_grain = fbm2(SH, SW, [(96, 0.50), (220, 0.50)], seed=413)

    # Gentle organic wind-drifted micro-swells (non-repeating isotropic fbm, NO regular parallel stripes!)
    sand_h = 0.50 + 0.26 * (sn_macro - 0.5) + 0.14 * (sn_mid - 0.5) + 0.08 * (sn_grain - 0.5)
    sand_h = np.clip(sand_h, 0.0, 1.0)

    sand_var = 0.88 + 0.18 * sn_macro + 0.09 * (sn_mid - 0.5) + 0.06 * (sn_grain - 0.5)
    s_alb = np.zeros((SH, SW, 3), dtype=np.float32)
    s_alb[..., 0] = np.clip(174.0 * sand_var, 40, 232)
    s_alb[..., 1] = np.clip(134.0 * sand_var, 30, 198)
    s_alb[..., 2] = np.clip(90.0 * sand_var, 20, 152)

    s_ao = np.clip(236.0 - 24.0 * (1.0 - sn_macro), 192.0, 255.0)
    s_rough = np.clip(238.0 + 12.0 * sn_grain, 228.0, 252.0)
    s_metal = np.zeros((SH, SW), dtype=np.float32)

    save_rgb(MAPS / "sand_albedo.png", s_alb)
    save_rgb(MAPS / "sand_normal.png", height_to_normal(sand_h, strength=2.2, tile_x=True, tile_y=True))
    save_rgb(MAPS / "sand_orm.png", np.stack([s_ao, s_rough, s_metal], axis=-1))


if __name__ == "__main__":
    build_pillar_maps()
    build_beam_maps()
    build_floor_and_sand_maps()
    print("Done R44B texture & material pass.")
