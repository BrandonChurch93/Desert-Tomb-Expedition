#!/usr/bin/env python3
"""Round 41B Texture Maps (strictly ordered per brief; beam_* UNTOUCHED per Ruled):
1. floor_* & sand_*: Smaller mixed-size dusty grey-tan worn flagstones (24 courses, 10-12 across),
   strong lightness spread (p10..p90), front-to-back darkening, dark joints partly filled with sand
   (matching LOOK's -15 L* joint contrast), and dusty golden-tan outer sand tongues.
2. plinth_* & plinth_broken_*: Dark cool-grey rough stone with chipped edges (NO pale cream blocks!).
3. pillar_*: Deep polished cracked antique gold shaft (61% of height, high metal 0.89, low rough 0.20-0.29)
   + smaller aged painted bands (upper vertical polychrome flutes 16% + lower 14-peak compact zigzags 13%).
4. cobweb_albedo.png: Fine, torn, lacy gossamer corner strands only (zero bunting span in center).
5. wall_side_albedo.png: Preserves 4d211026 shifted mural, cools blue ground (lower R, cleaner slate-blue)
   to push rendered b* closer to LOOK's -9.8/-8.0 under warm torch spill.
"""
import subprocess
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

import sys
sys.path.insert(0, str(Path("out/work").resolve()))
from r33b_geom import fbm2
from r34b_pass1 import update_manifest
from r41b_geom import get_slab_layout_r41, eval_slab_field_r41

MAPS = Path("public/assets/gallery/architecture/maps")


def save_rgb(path: Path, arr: np.ndarray):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGB").save(path, optimize=True)


def height_to_normal(h: np.ndarray, strength: float = 1.0) -> np.ndarray:
    gy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5 * strength
    gx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5 * strength
    nx, ny, nz = -gx, -gy, np.ones_like(h)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-8
    return np.stack([
        (nx / ln * 0.5 + 0.5) * 255.0,
        (ny / ln * 0.5 + 0.5) * 255.0,
        (nz / ln * 0.5 + 0.5) * 255.0,
    ], axis=-1)


def build_floor_and_sand_r41():
    """Item 1: Smaller uneven dusty grey-tan flagstones + dark joints partly filled with sand + front darkening."""
    S = 2048
    u = np.linspace(0, 1, S, endpoint=False)
    v = np.linspace(0, 1, S, endpoint=False)
    uu, vv = np.meshgrid(u, v)
    rng = np.random.default_rng(4166)

    courses = get_slab_layout_r41()
    dm_m, corner_m, stone_h, _, stone_tone, stone_warm, stone_stain, stone_crack, j_scale = eval_slab_field_r41(uu, vv, courses)

    ax = np.abs(uu - 0.5) * 8.80
    # Front-to-back darkening: darker at front of hall (vv < 0.24), lifts near the fires (vv ~ 0.35..0.75)
    front_lift = 0.78 + 0.22 * np.clip((vv - 0.02) / 0.24, 0.0, 1.0)
    mid_fires = np.clip((vv - 0.24) / 0.28, 0.0, 1.0) * (1.0 - np.clip((vv - 0.80) / 0.20, 0.0, 1.0))
    aisle_mid = np.clip(1.0 - (ax / 2.35) ** 2, 0.0, 1.0)

    n_cloud = fbm2(uu * 8.5, vv * 12.0, octaves=4, seed=4161)
    n_mottle = fbm2(uu * 22.0, vv * 30.0, octaves=4, seed=4162)
    n_pit = fbm2(uu * 68.0, vv * 90.0, octaves=4, seed=4163)
    n_chip = fbm2(uu * 80.0, vv * 105.0, octaves=3, seed=4164)
    n_jvar = fbm2(uu * 26.0, vv * 36.0, octaves=3, seed=4165)
    n_drift1 = fbm2(uu * 4.5 + 1.3, vv * 7.5 + 0.8, octaves=4, seed=4167)
    n_drift2 = fbm2(uu * 12.0 + 2.9, vv * 15.0 + 1.9, octaves=3, seed=4169)
    n_grain = fbm2(uu * 195.0, vv * 240.0, octaves=2, seed=4168)
    speck = rng.normal(0.0, 1.0, size=(S, S))

    # Crisp dark recessed joints partly filled with sand (matches LOOK's -15.9 L* joint contrast!)
    jw = 0.0115 * j_scale * (0.72 + 0.65 * n_jvar) + 0.0075 * np.clip((n_chip - 0.48) / 0.34, 0.0, 1.0)
    j_core = np.clip((jw - dm_m) / np.maximum(0.0045, jw * 0.65), 0.0, 1.0)
    j_shoulder = np.clip((0.036 * (0.70 + 0.60 * n_jvar) - dm_m) / 0.032, 0.0, 1.0) ** 1.6 * (1.0 - j_core)
    bevel_rim = np.exp(-((dm_m - 0.024) / 0.014) ** 2) * (0.45 + 0.55 * n_chip) * (1.0 - j_core)
    corner_break = np.clip((0.070 - corner_m) / 0.070, 0.0, 1.0) * np.clip((n_chip - 0.34) / 0.38, 0.0, 1.0) * (1.0 - j_core)

    pits = np.clip((0.40 - n_pit) / 0.22, 0.0, 1.0) ** 1.25
    clouds = (n_cloud - 0.5) * 2.0
    mottles = (n_mottle - 0.5) * 2.0
    stains = np.clip((n_mottle - 0.42) / 0.34, 0.0, 1.0) * (0.45 + 0.55 * stone_stain)

    # Dusty grey-tan uneven flagstones (strong stone-to-stone spread, cooler/less orange than R40B!)
    sunk_dark = np.clip(-stone_h / 0.006, 0.0, 1.0) * 17.0
    slab_v = np.clip(
        (148.0 + 20.0 * mid_fires + 38.0 * stone_tone + 26.0 * clouds + 20.0 * mottles - sunk_dark) * front_lift,
        66.0,
        208.0,
    )
    # Neutral-warm dusty grey-tan (keeps rendered hue ~52-58 deg under orange torchlight, NOT 68-71 deg!)
    base_r = slab_v + 4.5 + 4.5 * stone_warm - 19.0 * pits - 32.0 * stains + 15.0 * (n_grain - 0.5) + 8.0 * speck
    base_g = slab_v + 1.0 + 3.0 * stone_warm - 18.0 * pits - 30.0 * stains + 14.0 * (n_grain - 0.5) + 7.5 * speck
    base_b = slab_v - 6.5 - 1.5 * stone_warm - 15.0 * pits - 24.0 * stains + 11.5 * (n_grain - 0.5) + 6.0 * speck

    # Worn pale dusty chip highlights on arrises
    base_r += 10.0 * bevel_rim
    base_g += 9.5 * bevel_rim
    base_b += 8.0 * bevel_rim

    # Chipped corners & cracks darken cleanly
    darken = 1.0 - 0.26 * corner_break - 0.28 * stone_crack
    base_r *= darken
    base_g *= darken
    base_b *= darken

    # Dusty golden-tan sand (less orange-saturated than R40B so it blends with grey-tan flagstones)
    sand_r = (176.0 + 22.0 * (n_drift2 - 0.5) + 10.0 * (n_grain - 0.5) + 6.0 * speck) * (0.84 + 0.16 * front_lift)
    sand_g = (152.0 + 20.0 * (n_drift2 - 0.5) + 9.0 * (n_grain - 0.5) + 5.5 * speck) * (0.84 + 0.16 * front_lift)
    sand_b = (106.0 + 16.0 * (n_drift2 - 0.5) + 7.5 * (n_grain - 0.5) + 4.5 * speck) * (0.84 + 0.16 * front_lift)

    # Dark joints PARTLY filled with sand (~40% patchy sand fill, ~60% deep dusty umber-grey crevice!)
    j_sand_fill = np.clip((n_drift1 * 0.55 + n_jvar * 0.45 - 0.43) / 0.34, 0.0, 1.0) * 0.58
    # More sand in joints toward the sides (near sand banks), darker open crevices down the center walk
    j_sand_fill = np.clip(j_sand_fill + 0.36 * np.clip((ax - 1.30) / 1.10, 0.0, 1.0), 0.0, 0.80)
    jr = 34.0 * (1.0 - j_sand_fill) + sand_r * j_sand_fill
    jg = 30.0 * (1.0 - j_sand_fill) + sand_g * j_sand_fill
    jb = 26.0 * (1.0 - j_sand_fill) + sand_b * j_sand_fill

    r = base_r * (1.0 - j_core) + jr * j_core
    g = base_g * (1.0 - j_core) + jg * j_core
    b = base_b * (1.0 - j_core) + jb * j_core

    # Subtle dusty sand halo only where joints are sand-filled
    halo_amt = 0.34 * j_shoulder * j_sand_fill
    r = r * (1.0 - halo_amt) + sand_r * halo_amt
    g = g * (1.0 - halo_amt) + sand_g * halo_amt
    b = b * (1.0 - halo_amt) + sand_b * halo_amt

    # Drifted sand tongues along outer edges & light dusty patches in mid depressions
    tongue_reach = 1.25 + 1.05 * n_drift1 + 0.38 * (n_drift2 - 0.5)
    side_tongue = np.clip((ax - tongue_reach) / 0.80, 0.0, 1.0) ** 1.20
    mid_dust = np.clip((n_drift1 * 0.60 + n_drift2 * 0.40 - 0.58) / 0.25, 0.0, 1.0) * 0.42
    drift_amt = np.clip(np.maximum(side_tongue * 0.86, mid_dust) + 0.20 * pits, 0.0, 0.90)
    r = r * (1.0 - drift_amt) + sand_r * drift_amt
    g = g * (1.0 - drift_amt) + sand_g * drift_amt
    b = b * (1.0 - drift_amt) + sand_b * drift_amt

    save_rgb(MAPS / "floor_albedo.png", np.stack([r, g, b], axis=-1))

    stone_relief = (
        -0.055 * j_core
        - 0.022 * j_shoulder
        - 0.036 * corner_break
        - 0.024 * stone_crack
        - 0.032 * pits
        + 0.016 * n_mottle
        + 0.012 * n_grain
        + 0.004 * np.clip(speck, -2.0, 2.0)
    )
    sand_relief = 0.007 * n_drift2 + 0.005 * n_grain + 0.003 * np.clip(speck, -2.0, 2.0)
    h = stone_relief * (1.0 - 0.72 * drift_amt) + sand_relief * (0.72 * drift_amt)
    save_rgb(MAPS / "floor_normal.png", height_to_normal(h, strength=10.5))

    # Deeper AO in dark joints & rough matte dusty flagstones (NO polished tile sheen!)
    ao = np.clip(246.0 - 115.0 * j_core * (1.0 - 0.55 * j_sand_fill) - 34.0 * pits - 34.0 * corner_break, 78, 255)
    base_rough = 204.0 - 16.0 * mid_fires * aisle_mid + 24.0 * (n_cloud - 0.5) - 10.0 * bevel_rim
    rough = np.clip(base_rough * (1.0 - drift_amt) + 242.0 * drift_amt + 32.0 * j_core + 24.0 * pits, 168, 252)
    metal = np.zeros_like(ao)
    save_rgb(MAPS / "floor_orm.png", np.stack([ao, rough, metal], axis=-1))
    print(f"1a: floor 2048x2048 maps R41B built (grey-tan mixed flagstones + dark joints, drift={drift_amt.mean():.2f})")

    # Matching sand_albedo.png (dusty warm desert sand matching floor_albedo sand tongues)
    SS = 1024
    su = np.linspace(0, 1, SS, endpoint=False)
    sv = np.linspace(0, 1, SS, endpoint=False)
    suu, svv = np.meshgrid(su, sv)
    srng = np.random.default_rng(4177)
    sn1 = fbm2(suu * 8.0, svv * 14.0, octaves=4, seed=4171)
    sn2 = fbm2(suu * 32.0, svv * 48.0, octaves=3, seed=4172)
    sgr = fbm2(suu * 140.0, svv * 160.0, octaves=2, seed=4173)
    srip = np.sin(svv * 42.0 * np.pi + sn1 * 5.0) * 0.5 + 0.5
    ssp = srng.normal(0.0, 1.0, size=(SS, SS))
    sr = 186.0 + 18.0 * (sn1 - 0.5) + 10.0 * (srip - 0.5) + 9.0 * (sgr - 0.5) + 5.0 * ssp
    sg = 160.0 + 16.0 * (sn1 - 0.5) + 9.0 * (srip - 0.5) + 8.0 * (sgr - 0.5) + 4.5 * ssp
    sb = 112.0 + 13.0 * (sn1 - 0.5) + 7.0 * (srip - 0.5) + 6.5 * (sgr - 0.5) + 3.5 * ssp
    save_rgb(MAPS / "sand_albedo.png", np.stack([sr, sg, sb], axis=-1))
    sh = 0.012 * srip + 0.008 * sn2 + 0.005 * sgr + 0.002 * np.clip(ssp, -2, 2)
    save_rgb(MAPS / "sand_normal.png", height_to_normal(sh, strength=6.0))
    sao = np.clip(242.0 - 18.0 * (1.0 - srip), 200, 255)
    srough = np.clip(238.0 + 10.0 * (sn2 - 0.5), 220, 252)
    save_rgb(MAPS / "sand_orm.png", np.stack([sao, srough, np.zeros_like(sao)], axis=-1))
    print(f"1b: sand maps R41B built (mean RGB={[sr.mean().round(1), sg.mean().round(1), sb.mean().round(1)]})")


def build_plinth_maps_r41():
    """Item 2: Dark cool-grey rough stone with chipped edges (NO pale cream blocks, NO light tops!)."""
    for prefix, seed_base in [("plinth", 4151), ("plinth_broken", 4159)]:
        S = 512
        u = np.linspace(0, 1, S, endpoint=False)
        v = np.linspace(0, 1, S, endpoint=False)
        uu, vv = np.meshgrid(u, v)
        rng = np.random.default_rng(seed_base)

        n_cloud = fbm2(uu * 6.5, vv * 6.5, octaves=4, seed=seed_base + 1)
        n_grime = fbm2(uu * 12.0 + 1.8, vv * 12.0 + 0.7, octaves=4, seed=seed_base + 2)
        n_grain = fbm2(uu * 72.0, vv * 72.0, octaves=3, seed=seed_base + 3)
        n_chip = fbm2(uu * 36.0, vv * 36.0, octaves=3, seed=seed_base + 4)
        speck = rng.normal(0.0, 1.0, size=(S, S))

        du_e = np.minimum(uu, 1.0 - uu)
        dv_e = np.minimum(vv, 1.0 - vv)
        d_edge = np.minimum(du_e, dv_e)
        edge_wear = np.exp(-(d_edge / 0.045) ** 2) * (0.55 + 0.45 * n_chip)
        chip_notch = np.clip((0.040 - d_edge) / 0.040, 0.0, 1.0) * np.clip((n_chip - 0.48) / 0.32, 0.0, 1.0)
        grime = np.clip((0.46 - n_grime) / 0.30, 0.0, 1.0) * (0.50 + 0.50 * n_cloud)

        # Dark cool-grey rough stone (mean ~66-70 with chipped edges; hits LOOK's 7-23 L* without pale cream!)
        base = 66.0 + 18.0 * (n_cloud - 0.5) + 14.0 * (n_grain - 0.5) + 6.0 * speck + 28.0 * edge_wear
        base = base * (1.0 - 0.34 * grime) - 22.0 * chip_notch
        pr = np.clip(base - 2.5, 22.0, 118.0)
        pg = np.clip(base - 0.5, 24.0, 122.0)
        pb = np.clip(base + 3.0, 26.0, 128.0)

        # Subtle dusty sand ONLY at very bottom foot contact (vv > 0.86)
        foot_sand = np.clip((vv - (0.86 - 0.06 * n_cloud)) / 0.14, 0.0, 1.0) ** 1.4 * (0.55 + 0.45 * n_grain)
        pr = pr * (1.0 - 0.55 * foot_sand) + 116.0 * (0.55 * foot_sand)
        pg = pg * (1.0 - 0.55 * foot_sand) + 100.0 * (0.55 * foot_sand)
        pb = pb * (1.0 - 0.55 * foot_sand) + 74.0 * (0.55 * foot_sand)

        save_rgb(MAPS / f"{prefix}_albedo.png", np.stack([pr, pg, pb], axis=-1))

        ao = np.clip(236.0 - 52.0 * grime - 62.0 * chip_notch + 8.0 * edge_wear, 108, 255)
        rough = np.clip(238.0 - 18.0 * edge_wear + 14.0 * grime + 12.0 * (n_grain - 0.5), 210, 253)
        metal = np.zeros_like(ao)
        save_rgb(MAPS / f"{prefix}_orm.png", np.stack([ao, rough, metal], axis=-1))

        h_p = 0.016 * n_cloud + 0.014 * n_grain + 0.006 * np.clip(speck, -2, 2) - 0.044 * chip_notch
        save_rgb(MAPS / f"{prefix}_normal.png", height_to_normal(h_p, strength=12.0))
        print(f"2: {prefix} maps R41B built (dark grey rough chipped stone, mean RGB={[pr.mean().round(1), pg.mean().round(1), pb.mean().round(1)]})")


def build_pillar_maps_r41():
    """Item 3: Deep polished cracked antique gold shaft (61% height, metal 0.89, rough 0.20-0.29)
    + smaller aged painted bands matching LOOK (upper vertical polychrome stripes 16%, lower 14-peak zigzags 13%).
    """
    W, H = 1024, 2048
    u = np.linspace(0, 1, W, endpoint=False)
    v = np.linspace(0, 1, H, endpoint=False)
    uu, vv = np.meshgrid(u, v)
    rng = np.random.default_rng(4181)

    n_pat = fbm2(uu * 8.0, vv * 14.0, octaves=4, seed=4182)
    n_hammer = fbm2(uu * 36.0, vv * 64.0, octaves=3, seed=4183)
    n_grain = fbm2(uu * 110.0, vv * 180.0, octaves=2, seed=4184)
    # Fine vertical & crazed age cracks across the gold shaft (crisper & more visible in Pass 2)
    crk_v1 = np.abs(np.sin((uu * 14.0 + (n_pat - 0.5) * 0.45) * np.pi))
    crk_v2 = np.abs(np.sin((uu * 27.0 + vv * 2.5 + (n_hammer - 0.5) * 0.60) * np.pi))
    n_crk_mask = fbm2(uu * 10.0 + 3.1, vv * 16.0 + 1.7, octaves=3, seed=4185)
    crack = np.clip((0.048 - crk_v1) / 0.048, 0.0, 1.0) * np.clip((n_crk_mask - 0.30) / 0.28, 0.0, 1.0)
    crack = np.maximum(crack, np.clip((0.030 - crk_v2) / 0.030, 0.0, 1.0) * np.clip((n_crk_mask - 0.40) / 0.28, 0.0, 1.0) * 0.85)
    speck = rng.normal(0.0, 1.0, size=(H, W))

    # Base: Deep rich polished antique bronze-gold (warmer/deeper hue ~58 deg, lower chroma matching LOOK!)
    tarnish = np.clip((0.46 - n_pat) / 0.34, 0.0, 1.0) * 0.40
    gr = (166.0 + 16.0 * (n_hammer - 0.5) + 7.0 * (n_grain - 0.5) + 4.0 * speck) * (1.0 - tarnish)
    gg = (108.0 + 12.0 * (n_hammer - 0.5) + 5.5 * (n_grain - 0.5) + 3.0 * speck) * (1.0 - tarnish * 1.06)
    gb = (36.0 + 7.0 * (n_hammer - 0.5) + 3.5 * (n_grain - 0.5) + 2.0 * speck) * (1.0 - tarnish * 1.12)

    r, g, b = gr.copy(), gg.copy(), gb.copy()
    metal = np.full((H, W), 228.0, dtype=np.float32)  # 0.894 metalness -> deep polished gold!
    rough = np.clip(56.0 + 26.0 * tarnish + 14.0 * (n_hammer - 0.5) + 8.0 * (n_grain - 0.5), 42.0, 98.0)
    ao = np.clip(246.0 - 28.0 * tarnish, 180.0, 255.0)
    height = 0.006 * n_hammer + 0.003 * n_grain

    # Aged cracks into the gold shaft (v in 0.21..0.82)
    in_shaft = (vv >= 0.205) & (vv <= 0.825)
    c_sh = crack * in_shaft
    r = r * (1.0 - 0.88 * c_sh) + 18.0 * (0.88 * c_sh)
    g = g * (1.0 - 0.88 * c_sh) + 12.0 * (0.88 * c_sh)
    b = b * (1.0 - 0.88 * c_sh) + 6.0 * (0.88 * c_sh)
    metal = metal * (1.0 - 0.88 * c_sh) + 24.0 * (0.88 * c_sh)
    rough = rough * (1.0 - 0.90 * c_sh) + 236.0 * (0.90 * c_sh)
    ao = ao * (1.0 - 0.65 * c_sh)
    height -= 0.056 * c_sh

    # Aged polychrome palette (muted, jewel-like, NOT loud neon!)
    RED = (118.0, 32.0, 22.0)
    BLUE = (24.0, 48.0, 92.0)
    GREEN = (24.0, 76.0, 52.0)
    GOLD_TRIM = (176.0, 126.0, 40.0)
    DARK_LINE = (22.0, 18.0, 14.0)
    wear = 0.82 + 0.30 * n_pat + 0.08 * (n_grain - 0.5)

    # --- UPPER PAINTED BAND (v = 0.055..0.205, 15.0% of height): fine vertical polychrome flutes + collar rings ---
    in_upper_flutes = (vv >= 0.058) & (vv <= 0.175)
    n_flutes = 36
    flute_pos = (uu * n_flutes) % 1.0
    flute_idx = np.floor(uu * n_flutes).astype(int) % 4
    flute_cols = [RED, BLUE, GREEN, GOLD_TRIM]
    is_fborder = (flute_pos < 0.09) | (flute_pos > 0.91)
    for fi, col in enumerate(flute_cols):
        m = in_upper_flutes & (flute_idx == fi) & (~is_fborder)
        r = np.where(m, col[0] * wear, r)
        g = np.where(m, col[1] * wear, g)
        b = np.where(m, col[2] * wear, b)
        if fi != 3:
            metal = np.where(m, 16.0, metal)
            rough = np.where(m, 198.0 + 18.0 * (n_pat - 0.5), rough)
    m_fb = in_upper_flutes & is_fborder
    r = np.where(m_fb, DARK_LINE[0], r)
    g = np.where(m_fb, DARK_LINE[1], g)
    b = np.where(m_fb, DARK_LINE[2], b)
    metal = np.where(m_fb, 18.0, metal)
    rough = np.where(m_fb, 220.0, rough)
    height = np.where(m_fb, height - 0.014, height)

    # Narrow horizontal collar rings below upper flutes (v = 0.175..0.205)
    for (v0, v1, col, is_gold) in [
        (0.175, 0.181, GOLD_TRIM, True),
        (0.181, 0.189, RED, False),
        (0.189, 0.197, GREEN, False),
        (0.197, 0.205, BLUE, False),
    ]:
        m = (vv >= v0) & (vv < v1)
        r = np.where(m, col[0] * wear, r)
        g = np.where(m, col[1] * wear, g)
        b = np.where(m, col[2] * wear, b)
        if not is_gold:
            metal = np.where(m, 16.0, metal)
            rough = np.where(m, 202.0, rough)

    # --- LOWER PAINTED BAND (v = 0.825..0.955, 13.0% of height): compact 14-peak aged zigzag dado ---
    # Thin horizontal collar rings at top of dado (v = 0.825..0.848)
    for (v0, v1, col, is_gold) in [
        (0.825, 0.831, BLUE, False),
        (0.831, 0.838, RED, False),
        (0.838, 0.844, GREEN, False),
        (0.844, 0.850, GOLD_TRIM, True),
    ]:
        m = (vv >= v0) & (vv < v1)
        r = np.where(m, col[0] * wear, r)
        g = np.where(m, col[1] * wear, g)
        b = np.where(m, col[2] * wear, b)
        if not is_gold:
            metal = np.where(m, 16.0, metal)
            rough = np.where(m, 204.0, rough)

    # 12-peak compact aged zigzags (v = 0.850..0.952, 10.2% of height — matches LOOK's ~6 peaks across front face!)
    in_zz = (vv >= 0.850) & (vv <= 0.952)
    n_peaks = 12
    tri = np.abs(((uu * n_peaks) % 1.0) * 2.0 - 1.0)  # 0..1 triangle wave, 12 peaks round pillar
    z_phase = (vv - 0.850) / (0.952 - 0.850) * 3.2 + tri * 1.15
    z_band = np.floor(z_phase).astype(int) % 4
    z_frac = z_phase % 1.0
    z_edge = (z_frac < 0.08) | (z_frac > 0.92)
    OCHRE_MUTED = (132.0, 88.0, 32.0)
    zz_cols = [RED, GREEN, BLUE, OCHRE_MUTED]
    for zi, col in enumerate(zz_cols):
        m = in_zz & (z_band == zi) & (~z_edge)
        r = np.where(m, col[0] * wear, r)
        g = np.where(m, col[1] * wear, g)
        b = np.where(m, col[2] * wear, b)
        if zi != 3:
            metal = np.where(m, 16.0, metal)
            rough = np.where(m, 206.0 + 16.0 * (n_pat - 0.5), rough)
    m_ze = in_zz & z_edge
    r = np.where(m_ze, DARK_LINE[0], r)
    g = np.where(m_ze, DARK_LINE[1], g)
    b = np.where(m_ze, DARK_LINE[2], b)
    metal = np.where(m_ze, 18.0, metal)
    rough = np.where(m_ze, 224.0, rough)
    height = np.where(m_ze, height - 0.012, height)

    # Dusty sand wear at the very base of the pillar (v > 0.945)
    base_dust = np.clip((vv - 0.945) / 0.055, 0.0, 1.0) * (0.50 + 0.40 * n_pat)
    r = r * (1.0 - 0.65 * base_dust) + 128.0 * (0.65 * base_dust)
    g = g * (1.0 - 0.65 * base_dust) + 110.0 * (0.65 * base_dust)
    b = b * (1.0 - 0.65 * base_dust) + 78.0 * (0.65 * base_dust)
    metal = metal * (1.0 - 0.85 * base_dust)
    rough = rough * (1.0 - 0.85 * base_dust) + 240.0 * (0.85 * base_dust)

    save_rgb(MAPS / "pillar_albedo.png", np.stack([r, g, b], axis=-1))
    save_rgb(MAPS / "pillar_orm.png", np.stack([ao, rough, metal], axis=-1))
    save_rgb(MAPS / "pillar_normal.png", height_to_normal(height, strength=8.5))
    sh_m = in_shaft
    print(f"3: pillar maps R41B built (shaft 61.5% height, gold RGB={[r[sh_m].mean().round(1), g[sh_m].mean().round(1), b[sh_m].mean().round(1)]}, rough={rough[sh_m].mean():.1f}, metal={metal[sh_m].mean():.1f}; 14-peak compact dado)")


def build_cobweb_map_r41():
    """Item 4: Few, fine, torn cobweb strands tucked in the two corner pockets (zero center bunting!)."""
    W, H = 1024, 512
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    rng = np.random.default_rng(4191)

    # Two small torn corner pockets only (x in 0..270 and x in 754..1024); center 270..754 is EMPTY!
    for side_x0, side_x1 in [(12, 260), (764, 1012)]:
        # Fine catenary sag strands (1 px wide, subtle low alpha 16..34)
        for _ in range(9):
            x_a = int(rng.integers(side_x0, side_x1 - 40))
            x_b = int(rng.integers(x_a + 35, min(side_x1, x_a + 180)))
            y_top = int(rng.integers(4, 90))
            sag = int(rng.integers(24, 120))
            pts = []
            for t in np.linspace(0, 1, 18):
                px = x_a + (x_b - x_a) * t
                py = y_top + sag * 4.0 * t * (1.0 - t)
                pts.append((px, py))
            a = int(rng.integers(14, 32))
            draw.line(pts, fill=(22, 24, 28, a), width=1)
        # Fine vertical/diagonal anchor threads
        for _ in range(11):
            x_a = int(rng.integers(side_x0, side_x1))
            y_a = int(rng.integers(0, 40))
            x_b = x_a + int(rng.integers(-35, 36))
            y_b = y_a + int(rng.integers(45, 160))
            a = int(rng.integers(12, 28))
            draw.line([(x_a, y_a), (x_b, y_b)], fill=(20, 22, 26, a), width=1)

    # Tear irregular holes so nothing reads as a solid sheet
    arr = np.asarray(img, dtype=np.float32)
    uu, vv = np.meshgrid(np.linspace(0, 1, W), np.linspace(0, 1, H))
    tear = fbm2(uu * 14.0, vv * 8.0, octaves=3, seed=4192)
    arr[..., 3] = np.where(tear < 0.44, 0.0, arr[..., 3])
    # Fade softly toward bottom & center edges
    arr[..., 3] *= np.clip((0.55 - vv) / 0.35, 0.0, 1.0)
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGBA").save(MAPS / "cobweb_albedo.png", optimize=True)
    print(f"4: cobweb_albedo.png R41B built (alpha>10: {(arr[...,3]>10).mean()*100:.2f}%, max_a={arr[...,3].max():.0f})")


def build_wall_murals_r41():
    """Item 5: Preserves 4d211026 shifted mural, cools blue ground (lower R, cleaner dusty slate-blue)
    to push rendered b* closer to LOOK's -9.8/-8.0 under warm torch spill.
    """
    raw_alb = subprocess.check_output(["git", "show", "4d211026:public/assets/gallery/architecture/maps/wall_side_albedo.png"])
    raw_nrm = subprocess.check_output(["git", "show", "4d211026:public/assets/gallery/architecture/maps/wall_side_normal.png"])
    raw_orm = subprocess.check_output(["git", "show", "4d211026:public/assets/gallery/architecture/maps/wall_side_orm.png"])

    img = np.asarray(Image.open(BytesIO(raw_alb)).convert("RGB"), dtype=np.float32)
    nrm_arr = np.asarray(Image.open(BytesIO(raw_nrm)).convert("RGB"), dtype=np.uint8)
    orm_arr = np.asarray(Image.open(BytesIO(raw_orm)).convert("RGB"), dtype=np.float32)

    H, W, _ = img.shape
    shift_x = W // 4
    img = np.roll(img, shift=-shift_x, axis=1)
    nrm_arr = np.roll(nrm_arr, shift=-shift_x, axis=1)
    orm_arr = np.roll(orm_arr, shift=-shift_x, axis=1)

    v = np.linspace(0, 1, H, endpoint=False)[:, None]
    r, g, b = img[:, :, 0].copy(), img[:, :, 1].copy(), img[:, :, 2].copy()
    lum = 0.299 * r + 0.587 * g + 0.114 * b

    in_mural = (v >= 0.19) & (v <= 0.715)
    blue_excess = b - np.maximum(r, g)
    is_blue_bg = in_mural & (blue_excess > 12.0)

    # Cooler, purer cobalt/slate-blue: suppress bg_r to ~3-5 while lifting pure blue so warm orange torchlight
    # cannot pull the blue ground to positive b*, while keeping dark aged lightness (L* ~ 8-11)!
    bg_lum = lum * 0.72
    bg_r = np.clip(bg_lum * 0.04 + r * 0.02, 1.0, 8.0)
    bg_g = np.clip(bg_lum * 0.96 + g * 0.40, 28.0, 86.0)
    bg_b = np.clip(bg_lum * 2.20 + b * 1.18, 112.0, 232.0)

    r = np.where(is_blue_bg, bg_r, r)
    g = np.where(is_blue_bg, bg_g, g)
    b = np.where(is_blue_bg, bg_b, b)

    # Preserve 4d211026 standing ochre/red/green figures, red foot band, and striped top border (Ruled!)
    is_mural_art = in_mural & (~is_blue_bg) & (lum > 18.0)
    is_warm_art = is_mural_art & (r > b + 6.0)
    r = np.where(is_warm_art, np.clip(r * 1.36 + 14.0, 0, 212), r)
    g = np.where(is_warm_art, np.clip(g * 1.22 + 9.0, 0, 182), g)
    b = np.where(is_warm_art, np.clip(b * 0.88 + 2.0, 0, 120), b)

    in_collar_band = (v >= 0.385) & (v <= 0.445) & is_mural_art & (b > r - 12.0)
    r = np.where(in_collar_band, np.clip(r * 0.72, 0, 140), r)
    g = np.where(in_collar_band, np.clip(g * 1.42 + 22.0, 0, 180), g)
    b = np.where(in_collar_band, np.clip(b * 0.88 + 8.0, 0, 130), b)

    is_kilt = is_mural_art & (~is_warm_art) & (lum > 70.0)
    r = np.where(is_kilt, np.clip(r * 1.12 + 10.0, 0, 190), r)
    g = np.where(is_kilt, np.clip(g * 1.04 + 6.0, 0, 174), g)
    b = np.where(is_kilt, np.clip(b * 0.76, 0, 122), b)

    in_dado = v > 0.745
    r = np.where(in_dado, np.clip(r * 1.32 + 12.0, 16, 144), r)
    g = np.where(in_dado, np.clip(g * 0.78, 10, 74), g)
    b = np.where(in_dado, np.clip(b * 0.64, 10, 62), b)

    in_top = v < 0.19
    r = np.where(in_top, np.clip(r * 0.84, 10, 120), r)
    g = np.where(in_top, np.clip(g * 0.84, 10, 120), g)
    b = np.where(in_top, np.clip(b * 0.90, 12, 136), b)

    save_rgb(MAPS / "wall_side_albedo.png", np.stack([r, g, b], axis=-1))
    Image.fromarray(nrm_arr, mode="RGB").save(MAPS / "wall_side_normal.png", optimize=True)
    orm_arr[:, :, 1] = np.clip(orm_arr[:, :, 1], 218, 250)
    orm_arr[:, :, 2] = 0
    save_rgb(MAPS / "wall_side_orm.png", orm_arr)
    print(f"5: wall_side maps R41B built (cooler dusty slate-blue bg RGB={[r[is_blue_bg].mean().round(1), g[is_blue_bg].mean().round(1), b[is_blue_bg].mean().round(1)]})")


if __name__ == "__main__":
    build_floor_and_sand_r41()
    build_plinth_maps_r41()
    build_pillar_maps_r41()
    build_cobweb_map_r41()
    build_wall_murals_r41()
    update_manifest()
