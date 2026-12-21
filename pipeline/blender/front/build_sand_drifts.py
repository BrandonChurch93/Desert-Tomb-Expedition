#!/usr/bin/env python3
"""
Rule 56 committed generator for Area 2 Tomb Front court sand drifts, plinth banks,
and inset weathered sandstone flagstone paving (`front.sand-drifts-heaps-and-cones`).

Outputs under public/assets/front/:
  - sand_drifts.glb           (sculpted court & corridor sand drifts + plinth corner banks + 20 weathered flagstones)
  - sand_drifts_albedo.png    (256x256 sRGB: top half seamless wind-rippled golden desert sand, bottom half weathered sandstone slabs)
  - sand_drifts_normal.png    (256x256 linear tangent-space normal map)
  - sand_drifts_orm.png       (256x256 linear ORM: R=AO, G=Roughness, B=Metallic)

Deterministic: fixed seeds, zero external data dependencies.
"""

from __future__ import annotations

import json
import math
import os
import struct
from pathlib import Path
from typing import List, Tuple

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "front"


def clamp01(v: float) -> float:
    return 0.0 if v < 0.0 else (1.0 if v > 1.0 else v)


def hash1(n: float) -> float:
    s = math.sin(n * 127.1 + 311.7) * 43758.5453123
    return s - math.floor(s)


def tileable_value_noise(w: int, h: int, freq_x: int, freq_y: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    grid = rng.random((freq_y, freq_x), dtype=np.float32)
    xs = np.linspace(0.0, freq_x, w, endpoint=False, dtype=np.float32)
    ys = np.linspace(0.0, freq_y, h, endpoint=False, dtype=np.float32)
    x0 = np.floor(xs).astype(np.int32) % freq_x
    x1 = (x0 + 1) % freq_x
    fx = xs - np.floor(xs)
    ux = fx * fx * (3.0 - 2.0 * fx)

    y0 = np.floor(ys).astype(np.int32) % freq_y
    y1 = (y0 + 1) % freq_y
    fy = ys - np.floor(ys)
    uy = fy * fy * (3.0 - 2.0 * fy)

    c00 = grid[y0[:, None], x0[None, :]]
    c10 = grid[y0[:, None], x1[None, :]]
    c01 = grid[y1[:, None], x0[None, :]]
    c11 = grid[y1[:, None], x1[None, :]]
    top = c00 * (1.0 - ux[None, :]) + c10 * ux[None, :]
    bot = c01 * (1.0 - ux[None, :]) + c11 * ux[None, :]
    return top * (1.0 - uy[:, None]) + bot * uy[:, None]


def generate_maps() -> Tuple[Path, Path, Path]:
    """Generates 512x512 two-band PBR atlas (F12 court floor upgrade):
    - Top half (y in 0..255, v in 0.0..0.5): seamless tileable wind-rippled golden desert sand with fine quartz grain.
    - Bottom half (y in 256..511, v in 0.5..1.0): weathered dressed ancient sandstone flagstone surface.
    """
    W, H = 512, 512
    HH = H // 2

    # --- TOP HALF: Wind-rippled golden desert sand (strictly periodic in both X and Y) ---
    u = np.linspace(0.0, 1.0, W, endpoint=False, dtype=np.float32)[None, :]
    v = np.linspace(0.0, 1.0, HH, endpoint=False, dtype=np.float32)[:, None]

    n_macro = tileable_value_noise(W, HH, 4, 2, 101)
    n_mid = tileable_value_noise(W, HH, 12, 6, 202)
    n_fine = tileable_value_noise(W, HH, 48, 24, 303)
    n_grain = tileable_value_noise(W, HH, 128, 64, 404)

    # Asymmetric aeolian desert sand ripples (16 fine wind ripples per strip, natural bifurcations)
    warp = (n_macro - 0.5) * 0.42 + (n_mid - 0.5) * 0.14
    phase1 = (v * 16.0 + u * 3.0 + warp) * (2.0 * math.pi)
    s1 = np.sin(phase1)
    # Asymmetric crest: sharper leeward slip-face, gentler windward ramp
    rip1 = s1 + 0.30 * np.sin(2.0 * phase1 - 0.50) + 0.08 * np.sin(3.0 * phase1 - 0.90)

    # Secondary bifurcating cross-ripple set
    phase2 = (v * 22.0 - u * 2.0 + warp * 1.25 + 0.35) * (2.0 * math.pi)
    rip2 = np.sin(phase2) * (0.35 + 0.65 * n_macro)

    # Micro wind-sorted sand grain relief
    grain_micro = (n_grain - 0.5) * 0.075

    sand_height = (
        0.50
        + 0.22 * rip1
        + 0.08 * rip2
        + (n_mid - 0.5) * 0.09
        + (n_fine - 0.5) * 0.055
        + grain_micro
    )
    sand_height = np.clip(sand_height, 0.0, 1.0)

    # Warm golden-ochre desert sand albedo with fine quartz micro-speckle
    crest = np.clip((sand_height - 0.32) / 0.56, 0.0, 1.0)
    speck = (n_grain - 0.5) * 0.055
    sand_r = 0.78 + 0.14 * crest + speck + (n_macro - 0.5) * 0.035
    sand_g = 0.63 + 0.13 * crest + speck * 0.88 + (n_macro - 0.5) * 0.028
    sand_b = 0.39 + 0.10 * crest + speck * 0.70 - (n_macro - 0.5) * 0.018
    sand_rgb = np.stack([sand_r, sand_g, sand_b], axis=-1)

    sand_ao = np.clip(0.78 + 0.22 * crest - (1.0 - n_fine) * 0.04, 0.58, 1.0)
    sand_rough = np.clip(0.89 + (1.0 - crest) * 0.06 + (n_fine - 0.5) * 0.03, 0.82, 0.98)

    # --- BOTTOM HALF: Weathered dressed ancient sandstone flagstones ---
    st_macro = tileable_value_noise(W, HH, 6, 3, 505)
    st_mid = tileable_value_noise(W, HH, 18, 9, 606)
    st_fine = tileable_value_noise(W, HH, 56, 28, 707)
    st_micro = tileable_value_noise(W, HH, 128, 64, 808)

    # Fine dressed sandstone sedimentary bedding + subtle natural worn stone grain
    strata_warp = (st_macro - 0.5) * 0.38 + (st_mid - 0.5) * 0.14
    strata = (
        0.55 * np.sin((v * 10.0 + strata_warp) * 2.0 * math.pi)
        + 0.30 * np.sin((v * 23.0 - u * 1.0 + strata_warp * 1.6) * 2.0 * math.pi)
        + 0.15 * np.sin((v * 41.0 + strata_warp * 2.1) * 2.0 * math.pi)
    ) * 0.5 + 0.5

    # Subtle natural shallow stone erosion dimples (organic, NOT blocky dots)
    erode_field = st_fine * 0.62 + st_mid * 0.38
    pit_mask = np.clip((0.28 - erode_field) / 0.18, 0.0, 1.0) ** 1.6

    # Soft chamfered stone edge + wind-blown golden sand dust settling at perimeter & shallow pores
    edge_dist = np.minimum(np.minimum(u, 1.0 - u), np.minimum(v, 1.0 - v))
    edge_bevel = np.clip(edge_dist / 0.075, 0.0, 1.0)
    edge_bevel = edge_bevel * edge_bevel * (3.0 - 2.0 * edge_bevel)
    dust_mask = np.clip(
        (1.0 - edge_bevel) * 0.62 + pit_mask * 0.30 + np.clip((st_macro - 0.58) / 0.35, 0.0, 1.0) * 0.22,
        0.0,
        0.82,
    )

    stone_height = (
        0.54 * edge_bevel
        + 0.15 * strata
        + 0.12 * st_mid
        + 0.08 * st_fine
        - 0.14 * pit_mask
        + (st_micro - 0.5) * 0.075
    )
    stone_height = np.clip(stone_height, 0.0, 1.0)

    # Warm dressed weathered ochre-tan sandstone with subtle mineral grain
    min_grain = (st_micro - 0.5) * 0.050
    st_r = 0.69 + 0.075 * st_macro + 0.060 * strata + 0.03 * (st_mid - 0.5) - 0.09 * pit_mask + min_grain
    st_g = 0.55 + 0.062 * st_macro + 0.048 * strata + 0.025 * (st_mid - 0.5) - 0.08 * pit_mask + min_grain * 0.88
    st_b = 0.36 + 0.042 * st_macro + 0.032 * strata + 0.018 * (st_mid - 0.5) - 0.06 * pit_mask + min_grain * 0.72
    # Blend wind-blown golden sand dust into perimeter bevel & weathered recesses
    st_r = st_r * (1.0 - dust_mask * 0.44) + 0.86 * (dust_mask * 0.44)
    st_g = st_g * (1.0 - dust_mask * 0.44) + 0.71 * (dust_mask * 0.44)
    st_b = st_b * (1.0 - dust_mask * 0.44) + 0.46 * (dust_mask * 0.44)
    stone_rgb = np.stack([st_r, st_g, st_b], axis=-1)

    stone_ao = np.clip(0.90 * (0.72 + 0.28 * edge_bevel) - 0.20 * pit_mask, 0.42, 1.0)
    stone_rough = np.clip(0.76 + 0.12 * pit_mask + 0.10 * dust_mask + (st_fine - 0.5) * 0.05, 0.66, 0.96)

    # Stack top (sand) and bottom (stone) into 512x512 maps
    albedo = np.clip(np.concatenate([sand_rgb, stone_rgb], axis=0), 0.0, 1.0)
    ao = np.concatenate([sand_ao, stone_ao], axis=0)
    rough = np.concatenate([sand_rough, stone_rough], axis=0)
    metal = np.zeros_like(ao)

    # Compute tangent-space normals separately for each band so zero seam bleed at y=256
    def height_to_normal(h_band: np.ndarray, strength: float) -> np.ndarray:
        dx = (np.roll(h_band, -1, axis=1) - np.roll(h_band, 1, axis=1)) * 0.5 * strength
        dy = (np.roll(h_band, -1, axis=0) - np.roll(h_band, 1, axis=0)) * 0.5 * strength
        nx = -dx
        ny = -dy
        nz = np.ones_like(nx)
        inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
        return np.stack([nx * inv * 0.5 + 0.5, ny * inv * 0.5 + 0.5, nz * inv * 0.5 + 0.5], axis=-1)

    n_sand = height_to_normal(sand_height, 2.7)
    n_stone = height_to_normal(stone_height, 2.8)
    normal = np.clip(np.concatenate([n_sand, n_stone], axis=0), 0.0, 1.0)

    orm = np.clip(np.stack([ao, rough, metal], axis=-1), 0.0, 1.0)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    albedo_p = OUT_DIR / "sand_drifts_albedo.png"
    normal_p = OUT_DIR / "sand_drifts_normal.png"
    orm_p = OUT_DIR / "sand_drifts_orm.png"

    # Save crisp 512x512 PNGs with clean deterministic median-cut palette (compact hosted-site bytes under Rule SL)
    alb_img = Image.fromarray((albedo * 255.0 + 0.5).astype(np.uint8), mode="RGB").quantize(
        colors=144, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    nrm_img = Image.fromarray((normal * 255.0 + 0.5).astype(np.uint8), mode="RGB").quantize(
        colors=144, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    orm_img = Image.fromarray((orm * 255.0 + 0.5).astype(np.uint8), mode="RGB").quantize(
        colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    alb_img.save(albedo_p, optimize=True, compress_level=9)
    nrm_img.save(normal_p, optimize=True, compress_level=9)
    orm_img.save(orm_p, optimize=True, compress_level=9)
    return albedo_p, normal_p, orm_p


def sample_sand_y(x: float, z: float) -> float:
    """Continuous sculpted elevation field for Tomb Front court & canyon corridor sand drifts.
    Matches Area 2 layout:
    - Higher right-side drift near the tomb threshold (z=0.2..2.5) burying the right colossus's lower legs
    - Sweeping sunlit court dune slope (z=1.5..6.5) banking organically against canyon walls & pylon cheeks
    - Wind-blown banks hugging colossi plinths while keeping central toes clear
    - Canyon corridor floor (z=6.5..18.0) sitting cleanly above front_canyon_court_ground (-1.285)
    """
    abs_x = abs(x)
    # Main longitudinal slope from tomb threshold (z=0.2) down into canyon corridor (z>=7.5)
    t_court = clamp01((z - 0.2) / 6.8)
    # Smooth S-curve slope down from -0.22 at threshold to -1.21 in canyon corridor
    s_court = t_court * t_court * (3.0 - 2.0 * t_court)
    y = -0.24 * (1.0 - s_court) + (-1.225) * s_court

    # Right-side gentle wind-blown sand drift (FRONT_SOLIDS.sandDriftRightHigh: x>0, z=0.2..3.6)
    right_ramp = clamp01((x + 0.35) / 3.25) * math.exp(-((z - 1.15) ** 2) / 5.6)
    y += right_ramp * 0.28

    # Left-side gentler wind-blown bank against outer pylon cheek & left canyon wall
    left_ramp = clamp01((-x - 0.65) / 3.15) * math.exp(-((z - 1.85) ** 2) / 7.2)
    y += left_ramp * 0.14

    # Smooth outer canyon wall flanking drift sweep throughout court (no sharp wing walls)
    wall_sweep = clamp01((abs_x - 1.85) / 2.25) ** 1.6 * clamp01((8.0 - z) / 5.2)
    y += wall_sweep * 0.09

    # Subtle asymmetrical wind-carved court dune undulations (reads crisply in both lit & clay views)
    court_env = clamp01((7.2 - z) / 4.2) * clamp01((z - 0.4) / 1.0)
    dune = (
        math.sin(x * 1.15 + z * 0.85 + 0.4) * 0.045
        + math.sin(z * 2.15 - x * 0.55 + 1.1) * 0.024
    ) * court_env
    y += dune

    # Canyon corridor gentle floor undulations (z >= 7.0), staying cleanly above -1.265,
    # then smoothly tapering to flat y = -1.235 across z = 16.0..17.4 so the tail sits 2.0 cm
    # below Escape's night canyon floor apron (-1.215) and meets straightFloor (-1.235) flush in daylight.
    corridor_env = clamp01((z - 6.5) / 2.5)
    tail_flat = clamp01((z - 16.0) / 1.4)
    tail_flat_s = tail_flat * tail_flat * (3.0 - 2.0 * tail_flat)
    corridor_wall_bank = clamp01((abs_x - 0.85) / 1.85) * 0.075 * corridor_env * (1.0 - tail_flat_s)
    corridor_wave = (math.sin(z * 0.72 + x * 0.9) * 0.022 + math.cos(z * 1.45 - x * 0.6) * 0.012) * corridor_env * (1.0 - tail_flat_s)
    y += corridor_wall_bank + corridor_wave - 0.010 * tail_flat_s

    # Wind-blown sand banking against both colossi throne plinths & lower tomb-door corners
    if 0.24 < z < 3.45 and 0.28 < abs_x < 2.85:
        lift = 0.0
        corner_wrap = 0.0
        if z < 0.92 and abs_x < 0.88:
            dx_d = abs_x - 0.58
            dz_d = z - 0.46
            door_bank = math.exp(-(dx_d * dx_d / 0.055 + dz_d * dz_d / 0.075)) * 0.14
            lift = max(lift, door_bank)
            corner_wrap = max(corner_wrap, min(1.0, door_bank * 5.0))
        for side in (-1.0, 1.0):
            cx = side * 1.40
            dx_r = max(0.0, abs(x - cx) - 0.58)
            dz_r = max(0.0, max(0.55 - z, z - 1.96))
            perim_bank = math.exp(-(dx_r * dx_r + dz_r * dz_r) / 0.26) * 0.15
            dx_out = x - (cx + side * 0.56)
            dz_out = z - 1.88
            outer_bank = math.exp(-(dx_out * dx_out / 0.30 + dz_out * dz_out / 0.40)) * 0.22
            dx_in = x - (cx - side * 0.54)
            dz_in = z - 1.86
            inner_bank = math.exp(-(dx_in * dx_in / 0.20 + dz_in * dz_in / 0.28)) * 0.15
            toe_clear = math.exp(-((x - cx) ** 2) / 0.085) * math.exp(-((z - 1.88) ** 2) / 0.10)
            local_lift = max(0.0, (perim_bank + outer_bank + inner_bank) * (1.0 - 0.72 * toe_clear))
            lift = max(lift, local_lift)
            corner_wrap = max(corner_wrap, min(1.0, (outer_bank * 3.8 + inner_bank * 3.4) * (1.0 - toe_clear)))
        if lift > 0.001:
            ripple_mod = 1.0 + 0.06 * math.sin(x * 5.2 + z * 3.8)
            base_top_y = -0.41 if x < 0.0 else -0.16
            max_y = base_top_y - 0.03 + corner_wrap * 0.11
            y = min(max_y, y + lift * ripple_mod)

    # Keep central door threshold apron neat so tomb door bottom sits cleanly in sand
    if z < 0.85 and abs_x < 0.65:
        y = min(y, -0.18 + abs_x * 0.12)

    return max(-1.262, y)


def sand_vertex_color(x: float, y: float, z: float, nx: float, ny: float, nz: float) -> Tuple[float, float, float]:
    """Baked contact AO & warm court bounce for sand vertices (zero runtime procedural shader)."""
    abs_x = abs(x)
    wall_ao = clamp01((abs_x - 2.25) / 0.95) * clamp01((6.5 - z) / 2.4) * 0.24
    pylon_ao = clamp01((abs_x - 1.85) / 0.55) * clamp01((2.35 - z) / 1.15) * 0.22
    door_ao = clamp01((0.95 - z) / 0.60) * clamp01((0.92 - abs_x) / 0.40) * 0.22

    plinth_ao = 0.0
    for side in (-1.0, 1.0):
        cx = side * 1.40
        dx_r = max(0.0, abs(x - cx) - 0.56)
        dz_r = max(0.0, max(0.55 - z, z - 1.98))
        plinth_ao = max(plinth_ao, clamp01((0.38 - math.hypot(dx_r, dz_r)) / 0.38) * 0.20)

    # Grounding contact AO footprints under foreground framing boulders & canyon-mouth pebbles
    boulder_ao = 0.0
    boulder_footprints = [
        (-1.58, 3.88, 0.44, 0.36, 0.36),
        (-1.62, 4.62, 0.54, 0.42, 0.34),
        (-1.11, 4.77, 0.30, 0.24, 0.32),
        (1.46, 4.35, 0.58, 0.44, 0.36),
        (0.98, 4.52, 0.30, 0.24, 0.30),
        (-1.28, 6.40, 0.34, 0.28, 0.28),
        (1.22, 6.25, 0.34, 0.28, 0.28),
        (-0.90, 10.60, 0.38, 0.32, 0.28),
        (-0.90, 11.20, 0.68, 0.56, 0.32),
        (0.90, 10.80, 0.44, 0.38, 0.28),
        (-1.00, 11.60, 0.34, 0.28, 0.26),
    ]
    for bx, bz, rx, rz, strength in boulder_footprints:
        d2 = ((x - bx) / rx) ** 2 + ((z - bz) / rz) ** 2
        if d2 < 1.8:
            boulder_ao = max(boulder_ao, clamp01((1.35 - d2) / 1.15) * strength)

    sun_slope = clamp01((-nx * 0.55 - nz * 0.45 + ny * 0.35) - 0.28)
    court_mask = clamp01((5.2 - z) / 2.2)
    crest_lit = sun_slope * court_mask * 0.085

    corridor_mask = clamp01((z - 5.6) / 2.2)
    corridor_wall_ao = clamp01((abs_x - 0.72) / 0.88) * corridor_mask * 0.38
    court_bounce = clamp01((13.5 - z) / 6.8) * corridor_mask * clamp01((1.28 - abs_x) / 0.92) * 0.22

    ao = min(0.56, wall_ao + pylon_ao + door_ao + plinth_ao + corridor_wall_ao + boulder_ao)
    shade = (1.0 - ao) * (1.0 + crest_lit + court_bounce)
    r = min(1.12, shade * (1.00 + ao * 0.05 + court_bounce * 0.14))
    g = min(1.06, shade * (0.98 - ao * 0.04 + court_bounce * 0.04))
    b = min(1.00, shade * (0.94 - ao * 0.11 - court_bounce * 0.10))
    return (r, g, b)


def build_geometry() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Builds unified indexed geometry:
    1. Court & canyon sand drift sheet (4 UV-seamless strips along Z, ~120 px/m texel density on top half of 256x256 map)
    2. 4 wind-banked plinth-corner sand pillows
    3. 20 individual chamfered weathered sandstone flagstones in 7 staggered courses
    """
    positions: List[Tuple[float, float, float]] = []
    normals: List[Tuple[float, float, float]] = []
    uvs: List[Tuple[float, float]] = []
    colors: List[Tuple[float, float, float]] = []
    indices: List[int] = []

    def add_vert(
        p: Tuple[float, float, float],
        n: Tuple[float, float, float],
        uv: Tuple[float, float],
        c: Tuple[float, float, float],
    ) -> int:
        idx = len(positions)
        positions.append(p)
        normals.append(n)
        uvs.append(uv)
        colors.append(c)
        return idx

    # 1. Main sculpted sand sheet split into 4 Z strips so V repeats cleanly inside [0.004, 0.492] (top half)
    # Denser Z resolution in the foreground court (0.2..6.2), lighter in the deep corridor (6.2..18.0)
    z_strips = [
        (0.20, 3.20, 10),
        (3.20, 6.20, 9),
        (6.20, 12.10, 6),
        (12.10, 18.00, 4),
    ]
    nx_segs = 24
    xs = [-3.6 + 7.2 * (i / nx_segs) for i in range(nx_segs + 1)]
    eps = 0.04

    for z0, z1, nz_segs in z_strips:
        zs = [z0 + (z1 - z0) * (j / nz_segs) for j in range(nz_segs + 1)]
        base_idx = len(positions)
        for j, z in enumerate(zs):
            v_uv = 0.002 + 0.496 * (j / nz_segs)
            for i, x in enumerate(xs):
                y = sample_sand_y(x, z)
                # Analytic finite-difference smooth surface normal
                dx = (sample_sand_y(x + eps, z) - sample_sand_y(x - eps, z)) / (2.0 * eps)
                dz = (sample_sand_y(x, z + eps) - sample_sand_y(x, z - eps)) / (2.0 * eps)
                nnx, nny, nnz = -dx, 1.0, -dz
                inv = 1.0 / math.hypot(nnx, nny, nnz)
                nnx, nny, nnz = nnx * inv, nny * inv, nnz * inv
                u_uv = (x + 3.6) / 2.4  # 3 seamless repeats across 7.2 m width
                col = sand_vertex_color(x, y, z, nnx, nny, nnz)
                add_vert((x, y, z), (nnx, nny, nnz), (u_uv, v_uv), col)
        stride = nx_segs + 1
        for j in range(nz_segs):
            for i in range(nx_segs):
                a = base_idx + j * stride + i
                b = a + 1
                c = a + stride
                d = c + 1
                # Counter-clockwise when viewed from +Y
                indices.extend([a, c, b, b, c, d])

    # 2. 4 wind-banked plinth-corner sand pillows hugging both colossi plinths
    bank_specs = []
    for side in (-1.0, 1.0):
        cx = side * 1.40
        plinth_top_y = -0.41 if side < 0 else -0.16
        bank_specs.append((cx + side * 0.56, plinth_top_y - 0.035, 1.94, 0.34, 0.135, 0.42, side * 0.32))
        bank_specs.append((cx - side * 0.54, plinth_top_y - 0.045, 1.92, 0.24, 0.105, 0.32, -side * 0.26))

    for bx, by, bz, sx, sy, sz, ry in bank_specs:
        cos_r = math.cos(ry)
        sin_r = math.sin(ry)
        rings = 3
        segs = 8
        base_idx = len(positions)
        # Dome vertices (top pole + 4 rings)
        for r_i in range(rings + 1):
            phi = (r_i / rings) * (math.pi * 0.52)
            sin_p = math.sin(phi)
            cos_p = math.cos(phi)
            for s_i in range(segs + 1):
                theta = (s_i / segs) * (2.0 * math.pi)
                lx = sin_p * math.cos(theta) * sx
                ly = cos_p * sy
                lz = sin_p * math.sin(theta) * sz
                wx = bx + lx * cos_r - lz * sin_r
                wz = bz + lx * sin_r + lz * cos_r
                wy = by + ly
                # Normal
                nlx = sin_p * math.cos(theta) / sx
                nly = cos_p / sy
                nlz = sin_p * math.sin(theta) / sz
                wnx = nlx * cos_r - nlz * sin_r
                wnz = nlx * sin_r + nlz * cos_r
                inv = 1.0 / max(1e-5, math.hypot(wnx, nly, wnz))
                wnx, wny, wnz = wnx * inv, nly * inv, wnz * inv
                u_uv = (wx + 3.6) / 2.4
                v_uv = 0.02 + 0.44 * clamp01((wz - 1.3) / 1.4)
                col = sand_vertex_color(wx, wy, wz, wnx, wny, wnz)
                add_vert((wx, wy, wz), (wnx, wny, wnz), (u_uv, v_uv), col)
        stride = segs + 1
        for r_i in range(rings):
            for s_i in range(segs):
                a = base_idx + r_i * stride + s_i
                b = a + 1
                c = a + stride
                d = c + 1
                indices.extend([a, b, c, b, d, c])

    # 3. 20 individual chamfered weathered sandstone flagstones in 7 staggered running-bond courses
    slabs = [
        # Course 1 (threshold just outside door slab z = 0.30)
        (-0.74, -0.04, 0.46, 0.94, 0.044, 0.15, 11),
        (0.04, 0.74, 0.46, 0.94, 0.042, 0.15, 17),
        # Course 2 (between colossi knees)
        (-0.74, -0.26, 1.02, 1.50, 0.042, 0.25, 23),
        (-0.19, 0.24, 1.02, 1.50, 0.048, 0.05, 29),
        (0.31, 0.74, 1.02, 1.50, 0.040, 0.25, 37),
        # Course 3 (between colossi feet/plinths)
        (-0.75, 0.02, 1.58, 2.06, 0.045, 0.12, 41),
        (0.09, 0.75, 1.58, 2.06, 0.043, 0.15, 47),
        # Course 4 (widening into court just forward of colossi plinths)
        (-1.16, -0.60, 2.15, 2.66, 0.028, 0.85, 53),
        (-0.53, 0.08, 2.15, 2.66, 0.044, 0.08, 59),
        (0.15, 0.72, 2.15, 2.66, 0.042, 0.18, 61),
        (0.79, 1.18, 2.15, 2.66, 0.025, 0.88, 67),
        # Course 5 (main sunlit foreground court paving)
        (-1.18, -0.74, 2.74, 3.26, 0.024, 0.92, 71),
        (-0.67, -0.05, 2.74, 3.26, 0.044, 0.12, 73),
        (0.02, 0.62, 2.74, 3.26, 0.042, 0.15, 79),
        (0.69, 1.12, 2.74, 3.26, 0.022, 0.92, 83),
        # Course 6 (broken weathered edge meeting foreground shadow & drifts)
        (-0.96, -0.39, 3.35, 3.84, 0.028, 0.78, 89),
        (-0.32, 0.28, 3.35, 3.84, 0.036, 0.45, 97),
        (0.35, 0.88, 3.35, 3.84, 0.024, 0.84, 101),
        # Course 7 (partially buried scattered stepping stones dissolving into sand drifts)
        (-0.62, -0.08, 3.92, 4.34, 0.018, 1.00, 103),
        (0.02, 0.54, 3.94, 4.36, 0.016, 1.00, 107),
    ]

    for x0, x1, z0, z1, lift, outer_fade, seed in slabs:
        cx = 0.5 * (x0 + x1)
        cz = 0.5 * (z0 + z1)
        hw = 0.5 * (x1 - x0)
        hd = 0.5 * (z1 - z0)

        tone_jit = (hash1(seed) - 0.5) * 0.12
        base_r = 0.94 + tone_jit
        base_g = 0.88 + tone_jit * 0.88
        base_b = 0.79 + tone_jit * 0.76

        tilt_x = (hash1(seed + 1) - 0.5) * 0.042
        tilt_z = (hash1(seed + 2) - 0.5) * 0.036

        c0 = 0.03 + hash1(seed + 3) * 0.065
        c1 = 0.03 + hash1(seed + 4) * 0.065
        c2 = 0.03 + hash1(seed + 5) * 0.065
        c3 = 0.03 + hash1(seed + 6) * 0.065

        ring_offsets = [
            (-hw + c0, -hd),
            (hw - c1, -hd),
            (hw, -hd + c1),
            (hw, hd - c2),
            (hw - c2, hd),
            (-hw + c3, hd),
            (-hw, hd - c3),
            (-hw, -hd + c0),
        ]

        # Unique UV crop inside bottom sandstone half (v in [0.515, 0.985]) per slab
        uv_u0 = 0.04 + hash1(seed + 11) * 0.24
        uv_v0 = 0.525 + hash1(seed + 13) * 0.10
        uv_du = 0.64
        uv_dv = 0.34

        center_sand_y = sample_sand_y(cx, cz)
        center_top_y = center_sand_y + lift
        center_wear = 1.0 + (1.0 - outer_fade) * 0.055
        dust_tint = outer_fade * 0.045
        cn_inv = 1.0 / math.hypot(tilt_x * 0.6, 1.0, tilt_z * 0.6)
        c_idx = add_vert(
            (cx, center_top_y, cz),
            (tilt_x * 0.6 * cn_inv, 1.0 * cn_inv, tilt_z * 0.6 * cn_inv),
            (uv_u0 + uv_du * 0.5, uv_v0 + uv_dv * 0.5),
            (
                min(1.12, base_r * center_wear + dust_tint),
                min(1.08, base_g * center_wear + dust_tint * 0.85),
                min(1.02, base_b * center_wear + dust_tint * 0.55),
            ),
        )

        top_ring: List[int] = []
        bot_ring: List[int] = []
        n_pts = len(ring_offsets)

        for i, (ox, oz) in enumerate(ring_offsets):
            chip_jit = 0.94 + hash1(seed * 13 + i * 7) * 0.09
            tx = cx + ox * chip_jit
            tz = cz + oz * chip_jit
            sand_edge_y = sample_sand_y(tx, tz)

            outward_x = abs(tx) / 1.15
            outward_z = clamp01((tz - 2.65) / 1.75)
            dip = outer_fade * (0.020 + 0.026 * max(outward_x, outward_z))
            top_y = sand_edge_y + lift * (0.72 - 0.35 * outer_fade) - dip + ox * tilt_x + oz * tilt_z

            out_len = max(1e-5, math.hypot(ox, oz))
            nx_e = (ox / out_len) * 0.34 + tilt_x * 0.5
            ny_e = 0.94
            nz_e = (oz / out_len) * 0.34 + tilt_z * 0.5
            inv_e = 1.0 / math.hypot(nx_e, ny_e, nz_e)
            nx_e, ny_e, nz_e = nx_e * inv_e, ny_e * inv_e, nz_e * inv_e

            # Raking upper-left sun bevel catchlight on sunward edge vs leeward shadow
            bevel_dot = max(-0.22, min(0.22, (-nx_e * 0.65 - nz_e * 0.45) * 0.38))
            edge_shade = 0.90 + bevel_dot

            u_e = uv_u0 + uv_du * (0.5 + 0.48 * (ox / max(0.05, hw)))
            v_e = uv_v0 + uv_dv * (0.5 + 0.48 * (oz / max(0.05, hd)))

            top_ring.append(
                add_vert(
                    (tx, top_y, tz),
                    (nx_e, ny_e, nz_e),
                    (u_e, v_e),
                    (base_r * edge_shade, base_g * edge_shade, base_b * edge_shade),
                )
            )

            # Flared buried stone skirt dipping 6.5 cm below sand with contact crevice AO
            bx = cx + ox * chip_jit * 1.05
            bz = cz + oz * chip_jit * 1.05
            by = sand_edge_y - 0.065
            nx_b = (ox / out_len) * 0.85
            ny_b = 0.52
            nz_b = (oz / out_len) * 0.85
            inv_b = 1.0 / math.hypot(nx_b, ny_b, nz_b)
            bot_ring.append(
                add_vert(
                    (bx, by, bz),
                    (nx_b * inv_b, ny_b * inv_b, nz_b * inv_b),
                    (u_e, v_e),
                    (base_r * 0.62, base_g * 0.58, base_b * 0.52),
                )
            )

        for i in range(n_pts):
            nxt = (i + 1) % n_pts
            # Top face (CCW viewed from +Y -> flip order: c_idx, top_ring[nxt], top_ring[i])
            indices.extend([c_idx, top_ring[nxt], top_ring[i]])
            # Skirt bevel sides facing outward
            indices.extend([top_ring[i], top_ring[nxt], bot_ring[nxt]])
            indices.extend([top_ring[i], bot_ring[nxt], bot_ring[i]])

    pos_arr = np.asarray(positions, dtype=np.float32)
    norm_arr = np.asarray(normals, dtype=np.float32)
    uv_arr = np.asarray(uvs, dtype=np.float32)
    # Clamp vertex colors to [0, 1] for compact UNSIGNED_BYTE normalized COLOR_0 (4 B/vert vs 12 B/vert!)
    col_f = np.clip(np.asarray(colors, dtype=np.float32) / 1.15, 0.0, 1.0)
    col_u8 = np.zeros((len(positions), 4), dtype=np.uint8)
    col_u8[:, :3] = (col_f * 255.0 + 0.5).astype(np.uint8)
    col_u8[:, 3] = 255
    idx_arr = np.asarray(indices, dtype=np.uint16)
    return pos_arr, norm_arr, uv_arr, col_u8, idx_arr


def write_glb(
    out_path: Path,
    pos: np.ndarray,
    norm: np.ndarray,
    uv: np.ndarray,
    col_u8: np.ndarray,
    idx: np.ndarray,
) -> int:
    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    b_pos = pos.tobytes()
    b_norm = norm.tobytes()
    b_uv = uv.tobytes()
    b_col = col_u8.tobytes()
    b_idx = idx.tobytes()

    chunks = [b_pos, b_norm, b_uv, b_col, b_idx]
    offsets = []
    lengths = []
    buf = bytearray()
    for ch in chunks:
        offsets.append(len(buf))
        lengths.append(len(ch))
        buf.extend(pad4(ch))

    p_min = pos.min(axis=0).tolist()
    p_max = pos.max(axis=0).tolist()

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/blender/front/build_sand_drifts.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "front_sand_drifts_hero", "mesh": 0}],
        "meshes": [
            {
                "name": "front_sand_drifts_hero",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 0,
                            "NORMAL": 1,
                            "TEXCOORD_0": 2,
                            "COLOR_0": 3,
                        },
                        "indices": 4,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(buf)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": lengths[0], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": lengths[1], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": lengths[2], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": lengths[3], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[4], "byteLength": lengths[4], "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(pos),
                "type": "VEC3",
                "min": p_min,
                "max": p_max,
            },
            {"bufferView": 1, "componentType": 5126, "count": len(norm), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uv), "type": "VEC2"},
            {
                "bufferView": 3,
                "componentType": 5121,
                "normalized": True,
                "count": len(col_u8),
                "type": "VEC4",
            },
            {"bufferView": 4, "componentType": 5123, "count": len(idx), "type": "SCALAR"},
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(buf)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    chunk0 = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    chunk1 = struct.pack("<II", len(buf), 0x004E4942) + bytes(buf)

    out_path.write_bytes(header + chunk0 + chunk1)
    return out_path.stat().st_size


def main() -> None:
    albedo_p, normal_p, orm_p = generate_maps()
    pos, norm, uv, col_u8, idx = build_geometry()
    glb_p = OUT_DIR / "sand_drifts.glb"
    glb_bytes = write_glb(glb_p, pos, norm, uv, col_u8, idx)
    total = glb_bytes + albedo_p.stat().st_size + normal_p.stat().st_size + orm_p.stat().st_size
    print(f"sand_drifts.glb:        {glb_bytes:>7d} B  ({len(pos)} verts, {len(idx)//3} tris)")
    print(f"sand_drifts_albedo.png: {albedo_p.stat().st_size:>7d} B")
    print(f"sand_drifts_normal.png: {normal_p.stat().st_size:>7d} B")
    print(f"sand_drifts_orm.png:    {orm_p.stat().st_size:>7d} B")
    print(f"TOTAL:                  {total:>7d} B  (budget 185,000 B)")


if __name__ == "__main__":
    main()
