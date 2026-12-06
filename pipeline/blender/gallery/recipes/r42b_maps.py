#!/usr/bin/env python3
"""Round 42B Texture Maps (beam_* strictly UNTOUCHED per brief Item 5!):
1. floor_* & sand_*: Unified worn warm orange-tan flagstones (spread ~13-15 L*, NO chequerboard!),
   narrower softened sandy joints (~6.5% share, joint_L ~33-35 L*), rounded worn slab edges, warm hue ~53-59 deg.
2. pillar_*: Deeper antique bronze-gold shaft (lower chroma & hue, broken smooth sheen with dents/scratches/
   tarnished worn bands) + taller LOOK-proportioned painted bands (upper flared bell + neck 27.7%, lower
   12-peak aged zigzag dado 17.9%, gold shaft 54.5%).
3. wall_side_albedo.png: Preserves 4d211026 mural structure, shifts blue ground from violet cobalt (a=+23)
   to darker, greyer non-violet slate-blue (RGB ~[18, 44, 78], Lab a~0) so OWN & JOIN hit LOOK's a=+6.5..+8.8, b=-9.5..-7.9.
4. plinth_* & plinth_broken_*: Rough grey stone blocks with brighter weathered top faces & chipped corners/arrises.
"""
import subprocess
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image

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


def build_floor_and_sand_r42():
    """Item 1: Unified worn warm orange-tan flagstones (no chequerboard!), softer narrower sandy joints, worn round edges."""
    S = 2048
    u = np.linspace(0, 1, S, endpoint=False)
    v = np.linspace(0, 1, S, endpoint=False)
    uu, vv = np.meshgrid(u, v)
    rng = np.random.default_rng(4266)

    courses = get_slab_layout_r41()
    dm_m, corner_m, stone_h, _, stone_tone, stone_warm, stone_stain, stone_crack, j_scale = eval_slab_field_r41(uu, vv, courses)

    ax = np.abs(uu - 0.5) * 8.80
    # Gentle natural lift near fires, no artificial front darkening (LOOK front row is bright!)
    mid_fires = np.clip((vv - 0.18) / 0.30, 0.0, 1.0) * (1.0 - np.clip((vv - 0.82) / 0.18, 0.0, 1.0))
    aisle_mid = np.clip(1.0 - (ax / 2.40) ** 2, 0.0, 1.0)

    n_cloud = fbm2(uu * 8.5, vv * 12.0, octaves=4, seed=4261)
    n_mottle = fbm2(uu * 22.0, vv * 30.0, octaves=4, seed=4262)
    n_pit = fbm2(uu * 68.0, vv * 90.0, octaves=4, seed=4263)
    n_chip = fbm2(uu * 76.0, vv * 98.0, octaves=3, seed=4264)
    n_jvar = fbm2(uu * 26.0, vv * 36.0, octaves=3, seed=4265)
    n_drift1 = fbm2(uu * 4.5 + 1.3, vv * 7.5 + 0.8, octaves=4, seed=4267)
    n_drift2 = fbm2(uu * 12.0 + 2.9, vv * 15.0 + 1.9, octaves=3, seed=4269)
    n_grain = fbm2(uu * 195.0, vv * 240.0, octaves=2, seed=4268)
    speck = rng.normal(0.0, 1.0, size=(S, S))

    # Narrower, softened joints partly filled with sand (target ~6.5% share, joint_L ~33-35 vs slab_L ~49)
    jw = 0.0074 * j_scale * (0.76 + 0.55 * n_jvar) + 0.0042 * np.clip((n_chip - 0.52) / 0.34, 0.0, 1.0)
    j_core = np.clip((jw - dm_m) / np.maximum(0.0042, jw * 0.72), 0.0, 1.0) ** 1.15
    # Broad softly worn rounded edge shoulder
    j_shoulder = np.clip((0.044 * (0.75 + 0.50 * n_jvar) - dm_m) / 0.040, 0.0, 1.0) ** 1.45 * (1.0 - j_core)
    bevel_rim = np.exp(-((dm_m - 0.026) / 0.018) ** 2) * (0.45 + 0.55 * n_chip) * (1.0 - j_core)
    corner_break = np.clip((0.064 - corner_m) / 0.064, 0.0, 1.0) * np.clip((n_chip - 0.42) / 0.36, 0.0, 1.0) * (1.0 - j_core)

    pits = np.clip((0.38 - n_pit) / 0.22, 0.0, 1.0) ** 1.35
    clouds = (n_cloud - 0.5) * 2.0
    mottles = (n_mottle - 0.5) * 2.0
    stains = np.clip((n_mottle - 0.46) / 0.34, 0.0, 1.0) * (0.35 + 0.45 * stone_stain)

    # ONE UNIFIED WORN ORANGE-TAN TONE (slashed stone_tone 38->11, clouds 26->11, mottles 20->9 -> kills chequerboard!)
    sunk_dark = np.clip(-stone_h / 0.006, 0.0, 1.0) * 5.5
    slab_v = np.clip(
        150.0 + 10.0 * mid_fires + 11.0 * stone_tone + 11.0 * clouds + 9.0 * mottles - sunk_dark,
        110.0,
        186.0,
    )
    # Warm worn orange-tan limestone (more R relative to G brings hue from yellow 65-70 down to LOOK's 52-59!)
    base_r = slab_v + 18.0 + 4.0 * stone_warm - 11.0 * pits - 16.0 * stains + 10.0 * (n_grain - 0.5) + 5.0 * speck
    base_g = slab_v + 1.0 + 2.0 * stone_warm - 10.5 * pits - 15.0 * stains + 9.0 * (n_grain - 0.5) + 4.5 * speck
    base_b = slab_v - 20.0 - 2.0 * stone_warm - 8.5 * pits - 12.0 * stains + 7.5 * (n_grain - 0.5) + 3.5 * speck

    # Softly worn rounded slab edges
    base_r += 7.0 * bevel_rim
    base_g += 5.5 * bevel_rim
    base_b += 4.0 * bevel_rim

    # Gentle corner chips & hairline cracks (not harsh black)
    darken = 1.0 - 0.16 * corner_break - 0.16 * stone_crack
    base_r *= darken
    base_g *= darken
    base_b *= darken

    # Warm dusty desert sand matching the unified orange-tan floor
    sand_r = 186.0 + 16.0 * (n_drift2 - 0.5) + 8.0 * (n_grain - 0.5) + 4.5 * speck
    sand_g = 152.0 + 14.0 * (n_drift2 - 0.5) + 7.0 * (n_grain - 0.5) + 4.0 * speck
    sand_b = 104.0 + 11.0 * (n_drift2 - 0.5) + 6.0 * (n_grain - 0.5) + 3.0 * speck

    # Softened joints LIFTED & partly filled with sand (~68% warm sandy fill, ~32% dusty umber crevice -> joint_L ~33-35!)
    j_sand_fill = np.clip((n_drift1 * 0.55 + n_jvar * 0.45 - 0.34) / 0.38, 0.0, 1.0) * 0.72
    j_sand_fill = np.clip(j_sand_fill + 0.32 * np.clip((ax - 1.25) / 1.15, 0.0, 1.0), 0.18, 0.88)
    jr = 72.0 * (1.0 - j_sand_fill) + sand_r * j_sand_fill
    jg = 55.0 * (1.0 - j_sand_fill) + sand_g * j_sand_fill
    jb = 39.0 * (1.0 - j_sand_fill) + sand_b * j_sand_fill

    r = base_r * (1.0 - j_core) + jr * j_core
    g = base_g * (1.0 - j_core) + jg * j_core
    b = base_b * (1.0 - j_core) + jb * j_core

    # Soft dusty sand feathering over rounded slab edges
    halo_amt = 0.42 * j_shoulder * (0.45 + 0.55 * j_sand_fill)
    r = r * (1.0 - halo_amt) + sand_r * halo_amt
    g = g * (1.0 - halo_amt) + sand_g * halo_amt
    b = b * (1.0 - halo_amt) + sand_b * halo_amt

    # Drifted sand tongues along outer edges & light dusty veil across slabs
    tongue_reach = 1.30 + 1.00 * n_drift1 + 0.35 * (n_drift2 - 0.5)
    side_tongue = np.clip((ax - tongue_reach) / 0.80, 0.0, 1.0) ** 1.20
    mid_dust = np.clip((n_drift1 * 0.60 + n_drift2 * 0.40 - 0.52) / 0.28, 0.0, 1.0) * 0.36
    drift_amt = np.clip(np.maximum(side_tongue * 0.86, mid_dust) + 0.16 * pits, 0.0, 0.88)
    r = r * (1.0 - drift_amt) + sand_r * drift_amt
    g = g * (1.0 - drift_amt) + sand_g * drift_amt
    b = b * (1.0 - drift_amt) + sand_b * drift_amt

    save_rgb(MAPS / "floor_albedo.png", np.stack([r, g, b], axis=-1))

    # Softer worn rounded edge relief (no harsh knife-cut tile edges)
    stone_relief = (
        -0.028 * j_core
        - 0.018 * j_shoulder
        - 0.022 * corner_break
        - 0.014 * stone_crack
        - 0.020 * pits
        + 0.012 * n_mottle
        + 0.009 * n_grain
        + 0.003 * np.clip(speck, -2.0, 2.0)
    )
    sand_relief = 0.007 * n_drift2 + 0.005 * n_grain + 0.002 * np.clip(speck, -2.0, 2.0)
    h = stone_relief * (1.0 - 0.72 * drift_amt) + sand_relief * (0.72 * drift_amt)
    save_rgb(MAPS / "floor_normal.png", height_to_normal(h, strength=8.5))

    # Gentle joint AO (no black ink grooves) + worn matte dusty limestone roughness
    ao = np.clip(248.0 - 54.0 * j_core * (1.0 - 0.50 * j_sand_fill) - 20.0 * pits - 20.0 * corner_break, 145, 255)
    base_rough = 212.0 - 14.0 * mid_fires * aisle_mid + 18.0 * (n_cloud - 0.5) - 8.0 * bevel_rim
    rough = np.clip(base_rough * (1.0 - drift_amt) + 244.0 * drift_amt + 18.0 * j_core + 16.0 * pits, 180, 252)
    metal = np.zeros_like(ao)
    save_rgb(MAPS / "floor_orm.png", np.stack([ao, rough, metal], axis=-1))
    print(f"1a: floor 2048x2048 maps R42B built (unified warm orange-tan RGB={[r.mean().round(1), g.mean().round(1), b.mean().round(1)]}, drift={drift_amt.mean():.2f})")

    # Matching warm dusty sand_albedo.png
    SS = 1024
    su = np.linspace(0, 1, SS, endpoint=False)
    sv = np.linspace(0, 1, SS, endpoint=False)
    suu, svv = np.meshgrid(su, sv)
    srng = np.random.default_rng(4277)
    sn1 = fbm2(suu * 8.0, svv * 14.0, octaves=4, seed=4271)
    sn2 = fbm2(suu * 32.0, svv * 48.0, octaves=3, seed=4272)
    sgr = fbm2(suu * 140.0, svv * 160.0, octaves=2, seed=4273)
    srip = np.sin(svv * 42.0 * np.pi + sn1 * 5.0) * 0.5 + 0.5
    ssp = srng.normal(0.0, 1.0, size=(SS, SS))
    sr = 224.0 + 16.0 * (sn1 - 0.5) + 9.0 * (srip - 0.5) + 8.0 * (sgr - 0.5) + 4.5 * ssp
    sg = 186.0 + 14.0 * (sn1 - 0.5) + 8.0 * (srip - 0.5) + 7.0 * (sgr - 0.5) + 4.0 * ssp
    sb = 132.0 + 11.0 * (sn1 - 0.5) + 6.5 * (srip - 0.5) + 5.5 * (sgr - 0.5) + 3.0 * ssp
    save_rgb(MAPS / "sand_albedo.png", np.stack([sr, sg, sb], axis=-1))
    sh = 0.012 * srip + 0.008 * sn2 + 0.005 * sgr + 0.002 * np.clip(ssp, -2, 2)
    save_rgb(MAPS / "sand_normal.png", height_to_normal(sh, strength=6.0))
    sao = np.clip(242.0 - 18.0 * (1.0 - srip), 200, 255)
    srough = np.clip(240.0 + 10.0 * (sn2 - 0.5), 222, 252)
    save_rgb(MAPS / "sand_orm.png", np.stack([sao, srough, np.zeros_like(sao)], axis=-1))
    print(f"1b: sand maps R42B built (mean RGB={[sr.mean().round(1), sg.mean().round(1), sb.mean().round(1)]})")


def build_pillar_maps_r42():
    """Item 2: Deeper antique bronze-gold shaft with dents, scratches & darker worn bands (lower C & h!)
    + taller LOOK-proportioned painted bands (upper flared bell + neck 27.7%, lower 12-peak zigzags 17.9%).
    """
    W, H = 1024, 2048
    u = np.linspace(0, 1, W, endpoint=False)
    v = np.linspace(0, 1, H, endpoint=False)
    uu, vv = np.meshgrid(u, v)
    rng = np.random.default_rng(4281)

    n_pat = fbm2(uu * 8.0, vv * 14.0, octaves=4, seed=4282)
    n_hammer = fbm2(uu * 28.0, vv * 48.0, octaves=4, seed=4283)
    n_dent = fbm2(uu * 14.0 + 2.1, vv * 24.0 + 0.9, octaves=3, seed=4286)
    n_scratch = fbm2(uu * 90.0, vv * 16.0, octaves=3, seed=4287)  # horizontal/diagonal wear scratches
    n_grain = fbm2(uu * 120.0, vv * 200.0, octaves=2, seed=4284)
    speck = rng.normal(0.0, 1.0, size=(H, W))

    # Darker horizontal worn/tarnished bands across the gold shaft (matches LOOK's aged banded gold!)
    band_wave = (
        0.50 * np.sin(vv * 26.0 * np.pi + (n_pat - 0.5) * 3.5)
        + 0.30 * np.sin(vv * 58.0 * np.pi + (n_dent - 0.5) * 4.0)
        + 0.20 * np.cos(vv * 110.0 * np.pi)
    )
    worn_band = np.clip((-band_wave - 0.10) / 0.75, 0.0, 1.0) * (0.45 + 0.55 * (1.0 - n_pat))

    # Fine scratches & hammered dents breaking up the smooth tube sheen
    scratches = np.clip((n_scratch - 0.68) / 0.16, 0.0, 1.0) * (0.40 + 0.60 * n_grain)
    dents = np.clip((0.40 - n_dent) / 0.28, 0.0, 1.0)

    # Vertical & crazed age cracks across the gold shaft
    crk_v1 = np.abs(np.sin((uu * 14.0 + (n_pat - 0.5) * 0.45) * np.pi))
    crk_v2 = np.abs(np.sin((uu * 27.0 + vv * 2.5 + (n_hammer - 0.5) * 0.60) * np.pi))
    n_crk_mask = fbm2(uu * 10.0 + 3.1, vv * 16.0 + 1.7, octaves=3, seed=4285)
    crack = np.clip((0.048 - crk_v1) / 0.048, 0.0, 1.0) * np.clip((n_crk_mask - 0.30) / 0.28, 0.0, 1.0)
    crack = np.maximum(crack, np.clip((0.030 - crk_v2) / 0.030, 0.0, 1.0) * np.clip((n_crk_mask - 0.40) / 0.28, 0.0, 1.0) * 0.85)

    # Deeper, less-saturated antique bronze-gold (lower C & redder hue ~57-60 deg matching LOOK, lifted L* to ~44-48!)
    tarnish = np.clip(0.38 * np.clip((0.46 - n_pat) / 0.34, 0.0, 1.0) + 0.32 * worn_band + 0.18 * dents, 0.0, 0.64)
    gr = (176.0 + 18.0 * (n_hammer - 0.5) - 24.0 * scratches + 7.0 * (n_grain - 0.5) + 4.0 * speck) * (1.0 - tarnish * 0.72)
    gg = (114.0 + 12.0 * (n_hammer - 0.5) - 18.0 * scratches + 5.0 * (n_grain - 0.5) + 3.0 * speck) * (1.0 - tarnish * 0.78)
    gb = (50.0 + 7.0 * (n_hammer - 0.5) - 9.0 * scratches + 3.0 * (n_grain - 0.5) + 2.0 * speck) * (1.0 - tarnish * 0.84)

    r, g, b = gr.copy(), gg.copy(), gb.copy()
    # Broken sheen: metal varies 0.70..0.90, roughness varies widely 0.19..0.60 across dents/worn bands/scratches!
    metal = np.clip(226.0 - 50.0 * tarnish - 36.0 * scratches, 152.0, 232.0)
    rough = np.clip(54.0 + 66.0 * tarnish + 42.0 * scratches + 20.0 * dents + 16.0 * (n_hammer - 0.5), 48.0, 154.0)
    ao = np.clip(246.0 - 44.0 * tarnish - 26.0 * dents, 158.0, 255.0)
    height = 0.012 * n_hammer - 0.018 * dents - 0.014 * scratches + 0.004 * n_grain

    # Gold shaft occupies v = 0.285..0.822 (53.7% of pillar height, matching LOOK's 54.5%!)
    in_shaft = (vv >= 0.285) & (vv <= 0.822)
    c_sh = crack * in_shaft
    r = r * (1.0 - 0.86 * c_sh) + 20.0 * (0.86 * c_sh)
    g = g * (1.0 - 0.86 * c_sh) + 14.0 * (0.86 * c_sh)
    b = b * (1.0 - 0.86 * c_sh) + 8.0 * (0.86 * c_sh)
    metal = metal * (1.0 - 0.88 * c_sh) + 24.0 * (0.88 * c_sh)
    rough = rough * (1.0 - 0.90 * c_sh) + 236.0 * (0.90 * c_sh)
    ao = ao * (1.0 - 0.65 * c_sh)
    height -= 0.056 * c_sh

    # Aged jewel-like Egyptian polychrome pigments (muted, weathered)
    RED = (114.0, 32.0, 22.0)
    BLUE = (24.0, 48.0, 82.0)
    GREEN = (24.0, 74.0, 52.0)
    OCHRE = (138.0, 92.0, 36.0)
    DARK_LINE = (22.0, 18.0, 14.0)
    wear = 0.80 + 0.30 * n_pat + 0.08 * (n_grain - 0.5)

    # --- UPPER PAINTED BELL CAPITAL & NECK BANDS (v = 0.015..0.285, 27.0% of height -> matches LOOK 27.7%!) ---
    # Top abacus & lip rim (v = 0.000..0.045): aged dark gold/red rim
    in_lip = (vv >= 0.020) & (vv < 0.050)
    r = np.where(in_lip, RED[0] * wear, r)
    g = np.where(in_lip, RED[1] * wear, g)
    b = np.where(in_lip, RED[2] * wear, b)
    metal = np.where(in_lip, 24.0, metal)
    rough = np.where(in_lip, 200.0, rough)

    # Flared bell capital lotus petals (v = 0.050..0.238, 24 petals matching pillar.glb sculpted fluting!)
    in_bell = (vv >= 0.050) & (vv <= 0.238)
    n_petals = 24
    p_pos = (uu * n_petals) % 1.0
    p_idx = np.floor(uu * n_petals).astype(int) % 4
    # Pointed lotus petal tips near upper rim
    bell_v = (vv - 0.050) / (0.238 - 0.050)
    petal_cols = [RED, BLUE, GREEN, OCHRE]
    is_pborder = (p_pos < 0.09) | (p_pos > 0.91)
    for fi, col in enumerate(petal_cols):
        m = in_bell & (p_idx == fi) & (~is_pborder)
        r = np.where(m, col[0] * wear, r)
        g = np.where(m, col[1] * wear, g)
        b = np.where(m, col[2] * wear, b)
        if fi != 3:
            metal = np.where(m, 18.0, metal)
            rough = np.where(m, 196.0 + 18.0 * (n_pat - 0.5), rough)
    # Decorative gold chevron band across upper bell (bell_v in 0.05..0.22)
    tri_bell = np.abs(p_pos * 2.0 - 1.0)
    in_bell_arch = in_bell & (np.abs(bell_v - (0.10 + 0.14 * tri_bell)) < 0.045)
    r = np.where(in_bell_arch, OCHRE[0] * 1.15 * wear, r)
    g = np.where(in_bell_arch, OCHRE[1] * 1.15 * wear, g)
    b = np.where(in_bell_arch, OCHRE[2] * 1.15 * wear, b)
    metal = np.where(in_bell_arch, 160.0, metal)
    rough = np.where(in_bell_arch, 110.0, rough)

    m_pb = in_bell & is_pborder
    r = np.where(m_pb, DARK_LINE[0], r)
    g = np.where(m_pb, DARK_LINE[1], g)
    b = np.where(m_pb, DARK_LINE[2], b)
    metal = np.where(m_pb, 18.0, metal)
    rough = np.where(m_pb, 222.0, rough)
    height = np.where(m_pb, height - 0.016, height)

    # Molded neck collar rings below bell (v = 0.238..0.285, matches sculpted neck rings at y=3.92..4.18m!)
    for (v0, v1, col, is_gold) in [
        (0.238, 0.246, DARK_LINE, False),
        (0.246, 0.256, OCHRE, True),
        (0.256, 0.266, RED, False),
        (0.266, 0.276, GREEN, False),
        (0.276, 0.285, BLUE, False),
    ]:
        m = (vv >= v0) & (vv < v1)
        r = np.where(m, col[0] * wear, r)
        g = np.where(m, col[1] * wear, g)
        b = np.where(m, col[2] * wear, b)
        if not is_gold:
            metal = np.where(m, 16.0, metal)
            rough = np.where(m, 204.0, rough)

    # --- LOWER PAINTED ZIGZAG DADO (v = 0.822..0.995, 17.3% of height -> matches LOOK 17.9%!) ---
    # Collar rings at top of dado (v = 0.822..0.852)
    for (v0, v1, col, is_gold) in [
        (0.822, 0.829, BLUE, False),
        (0.829, 0.837, RED, False),
        (0.837, 0.845, GREEN, False),
        (0.845, 0.852, OCHRE, True),
    ]:
        m = (vv >= v0) & (vv < v1)
        r = np.where(m, col[0] * wear, r)
        g = np.where(m, col[1] * wear, g)
        b = np.where(m, col[2] * wear, b)
        if not is_gold:
            metal = np.where(m, 16.0, metal)
            rough = np.where(m, 204.0, rough)

    # 12-peak aged polychrome zigzags (v = 0.852..0.985, 13.3% zigzag height -> matches LOOK's 13.4% zigzag zone!)
    in_zz = (vv >= 0.852) & (vv <= 0.985)
    n_peaks = 12
    tri = np.abs(((uu * n_peaks) % 1.0) * 2.0 - 1.0)
    z_phase = (vv - 0.852) / (0.985 - 0.852) * 3.6 + tri * 1.15
    z_band = np.floor(z_phase).astype(int) % 4
    z_frac = z_phase % 1.0
    z_edge = (z_frac < 0.08) | (z_frac > 0.92)
    zz_cols = [RED, GREEN, BLUE, OCHRE]
    for zi, col in enumerate(zz_cols):
        m = in_zz & (z_band == zi) & (~z_edge)
        r = np.where(m, col[0] * wear, r)
        g = np.where(m, col[1] * wear, g)
        b = np.where(m, col[2] * wear, b)
        if zi != 3:
            metal = np.where(m, 16.0, metal)
            rough = np.where(m, 208.0 + 16.0 * (n_pat - 0.5), rough)
    m_ze = in_zz & z_edge
    r = np.where(m_ze, DARK_LINE[0], r)
    g = np.where(m_ze, DARK_LINE[1], g)
    b = np.where(m_ze, DARK_LINE[2], b)
    metal = np.where(m_ze, 18.0, metal)
    rough = np.where(m_ze, 224.0, rough)
    height = np.where(m_ze, height - 0.012, height)

    # Dusty sand wear at very bottom foot torus (v > 0.960)
    base_dust = np.clip((vv - 0.960) / 0.040, 0.0, 1.0) * (0.45 + 0.40 * n_pat)
    r = r * (1.0 - 0.62 * base_dust) + 132.0 * (0.62 * base_dust)
    g = g * (1.0 - 0.62 * base_dust) + 108.0 * (0.62 * base_dust)
    b = b * (1.0 - 0.62 * base_dust) + 74.0 * (0.62 * base_dust)
    metal = metal * (1.0 - 0.85 * base_dust)
    rough = rough * (1.0 - 0.85 * base_dust) + 240.0 * (0.85 * base_dust)

    save_rgb(MAPS / "pillar_albedo.png", np.stack([r, g, b], axis=-1))
    save_rgb(MAPS / "pillar_orm.png", np.stack([ao, rough, metal], axis=-1))
    save_rgb(MAPS / "pillar_normal.png", height_to_normal(height, strength=11.0))
    print(f"2: pillar maps R42B built (upper=27.0%, shaft=53.7%, lower=17.3%; gold RGB={[r[in_shaft].mean().round(1), g[in_shaft].mean().round(1), b[in_shaft].mean().round(1)]}, rough={rough[in_shaft].mean():.1f}, metal={metal[in_shaft].mean():.1f})")


def build_wall_murals_r42():
    """Item 3: Preserves 4d211026 shifted mural, shifts blue ground from violet-cobalt (a=+23)
    to darker, greyer non-violet slate-blue (RGB ~[22, 48, 78], Lab a~0) so OWN & JOIN match LOOK!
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

    # Darker, greyer, non-violet Egyptian slate-blue: keep R very low (5-13) so a* lands on LOOK's +6.5..+8.8
    # (ZERO violet!), moderate G (46-78), and rich B (148-198) so b* stays negative blue (-4..-10) under warm torchlight!
    bg_lum = lum * 0.74
    bg_r = np.clip(bg_lum * 0.10 + r * 0.04, 5.0, 13.0)
    bg_g = np.clip(bg_lum * 0.88 + g * 0.36, 46.0, 78.0)
    bg_b = np.clip(bg_lum * 2.28 + b * 0.72, 148.0, 198.0)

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
    orm_arr[:, :, 1] = np.clip(orm_arr[:, :, 1], 220, 250)
    orm_arr[:, :, 2] = 0
    save_rgb(MAPS / "wall_side_orm.png", orm_arr)
    print(f"3: wall_side maps R42B built (darker greyer slate-blue bg RGB={[r[is_blue_bg].mean().round(1), g[is_blue_bg].mean().round(1), b[is_blue_bg].mean().round(1)]})")


def build_plinth_maps_r42():
    """Item 4: Grey rough stone blocks with brighter weathered top faces & chipped corners/arrises."""
    for prefix, seed_base in [("plinth", 4251), ("plinth_broken", 4259)]:
        S = 512
        u = np.linspace(0, 1, S, endpoint=False)
        v = np.linspace(0, 1, S, endpoint=False)
        uu, vv = np.meshgrid(u, v)
        rng = np.random.default_rng(seed_base)

        n_cloud = fbm2(uu * 6.5, vv * 6.5, octaves=4, seed=seed_base + 1)
        n_grime = fbm2(uu * 12.0 + 1.8, vv * 12.0 + 0.7, octaves=4, seed=seed_base + 2)
        n_grain = fbm2(uu * 72.0, vv * 72.0, octaves=3, seed=seed_base + 3)
        n_chip = fbm2(uu * 32.0, vv * 32.0, octaves=3, seed=seed_base + 4)
        speck = rng.normal(0.0, 1.0, size=(S, S))

        du_e = np.minimum(uu, 1.0 - uu)
        dv_e = np.minimum(vv, 1.0 - vv)
        d_edge = np.minimum(du_e, dv_e)
        d_corner = np.hypot(du_e, dv_e)

        # Brighter worn/chipped stone bevels & corners (catches firelight on top arris & corners!)
        edge_wear = np.exp(-(d_edge / 0.065) ** 2) * (0.55 + 0.45 * n_chip)
        chip_notch = np.clip((0.068 - d_edge) / 0.068, 0.0, 1.0) * np.clip((n_chip - 0.42) / 0.34, 0.0, 1.0)
        corner_chip = np.clip((0.12 - d_corner) / 0.12, 0.0, 1.0) * np.clip((n_chip - 0.35) / 0.35, 0.0, 1.0)
        grime = np.clip((0.44 - n_grime) / 0.30, 0.0, 1.0) * (0.45 + 0.55 * n_cloud)

        # Weathered grey stone blocks with lit rough top faces (~17-22 L* matching LOOK) and chipped corners
        base = 160.0 + 28.0 * (n_cloud - 0.5) + 22.0 * (n_grain - 0.5) + 9.0 * speck + 46.0 * edge_wear
        base = base * (1.0 - 0.32 * grime) - 36.0 * chip_notch - 40.0 * corner_chip
        pr = np.clip(base - 3.0, 48.0, 212.0)
        pg = np.clip(base - 1.0, 50.0, 214.0)
        pb = np.clip(base + 3.0, 54.0, 218.0)

        # Dusty sand at very bottom foot contact (vv > 0.86)
        foot_sand = np.clip((vv - (0.86 - 0.06 * n_cloud)) / 0.14, 0.0, 1.0) ** 1.4 * (0.55 + 0.45 * n_grain)
        pr = pr * (1.0 - 0.45 * foot_sand) + 146.0 * (0.45 * foot_sand)
        pg = pg * (1.0 - 0.45 * foot_sand) + 118.0 * (0.45 * foot_sand)
        pb = pb * (1.0 - 0.45 * foot_sand) + 84.0 * (0.45 * foot_sand)

        save_rgb(MAPS / f"{prefix}_albedo.png", np.stack([pr, pg, pb], axis=-1))

        ao = np.clip(244.0 - 44.0 * grime - 74.0 * chip_notch - 78.0 * corner_chip + 10.0 * edge_wear, 108, 255)
        rough = np.clip(212.0 - 34.0 * edge_wear + 20.0 * grime + 22.0 * (n_grain - 0.5), 166, 250)
        metal = np.zeros_like(ao)
        save_rgb(MAPS / f"{prefix}_orm.png", np.stack([ao, rough, metal], axis=-1))

        h_p = 0.020 * n_cloud + 0.018 * n_grain + 0.008 * np.clip(speck, -2, 2) - 0.056 * chip_notch - 0.064 * corner_chip
        save_rgb(MAPS / f"{prefix}_normal.png", height_to_normal(h_p, strength=13.5))
        print(f"4: {prefix} maps R42B built (rough grey chipped stone, mean RGB={[pr.mean().round(1), pg.mean().round(1), pb.mean().round(1)]})")


if __name__ == "__main__":
    build_floor_and_sand_r42()
    build_pillar_maps_r42()
    build_wall_murals_r42()
    build_plinth_maps_r42()
    update_manifest()
