#!/usr/bin/env python3
"""Bake sunset solar bloom + striated crepuscular sunbeams atlas for Dig Camp.

Matches the UV split used in src/world/camp/geometry.ts:
  - u in [0.00, 0.48]: radiant warm ivory-gold upper-right solar bloom with
    subtle organic radial diffraction streaks and feathered zero-alpha border.
  - u in [0.48, 0.52]: zero-alpha guard gutter.
  - u in [0.52, 1.00]: finely striated multi-ray crepuscular sunbeam cluster
    with gentle fan divergence, subtle sunlit desert-dust FBM modulation,
    and smooth root/tip feathering (v = 1 at top = sun origin, v = 0 at
    bottom = far tip, matching Three.js TextureLoader flipY = true).

Writes:
  - public/assets/camp/camp_sunset_sunbeams.png          (film / preview detail)
  - public/assets/camp/camp_sunset_sunbeams_playable.webp (playable rough detail)

Deterministic, zero external assets.
"""

from __future__ import annotations

import hashlib
import math
from pathlib import Path
import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
CAMP_ASSETS = REPO_ROOT / "public" / "assets" / "camp"

WIDTH = 384
HEIGHT = 192
SEED = 17


def value_noise_2d(
    u: np.ndarray, v: np.ndarray, freq_x: int, freq_y: int, rng: np.random.Generator
) -> np.ndarray:
    grid = rng.random((freq_y + 1, freq_x + 1), dtype=np.float32)
    gx = np.clip(u * freq_x, 0.0, freq_x - 1e-5)
    gy = np.clip(v * freq_y, 0.0, freq_y - 1e-5)
    x0 = np.floor(gx).astype(np.int32)
    y0 = np.floor(gy).astype(np.int32)
    tx = gx - x0
    ty = gy - y0
    sx = tx * tx * (3.0 - 2.0 * tx)
    sy = ty * ty * (3.0 - 2.0 * ty)

    n00 = grid[y0, x0]
    n10 = grid[y0, x0 + 1]
    n01 = grid[y0 + 1, x0]
    n11 = grid[y0 + 1, x0 + 1]
    nx0 = n00 * (1.0 - sx) + n10 * sx
    nx1 = n01 * (1.0 - sx) + n11 * sx
    return nx0 * (1.0 - sy) + nx1 * sy


def fbm_2d(u: np.ndarray, v: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    acc = np.zeros_like(u, dtype=np.float32)
    amp = 0.55
    for fx, fy in ((4, 3), (8, 5), (16, 10), (32, 18)):
        acc += amp * value_noise_2d(u, v, fx, fy, rng)
        amp *= 0.5
    return acc / (0.55 + 0.275 + 0.1375 + 0.06875)


def bake_sunbeams() -> Image.Image:
    rng = np.random.default_rng(SEED)

    # Pixel coordinates: row 0 = top of PNG = v=1 (sun origin) under Three.js flipY=true
    x = np.linspace(0.0, 1.0, WIDTH, dtype=np.float32)
    y = np.linspace(1.0, 0.0, HEIGHT, dtype=np.float32)
    u, v = np.meshgrid(x, y)

    rgba = np.zeros((HEIGHT, WIDTH, 4), dtype=np.float32)
    # Warm golden RGB fill everywhere so bilinear filtering across alpha=0 never darkens
    rgba[..., 0] = 255.0
    rgba[..., 1] = 205.0
    rgba[..., 2] = 122.0
    rgba[..., 3] = 0.0

    # --- Left half: u in [0.00, 0.48] -> Radiant Golden-Ivory Solar Bloom ---
    bloom_mask = u < 0.48
    bx = (u / 0.48) * 2.0 - 1.0
    by = v * 2.0 - 1.0
    r = np.hypot(bx, by)
    theta = np.arctan2(by, bx)

    # Subtle radial crepuscular diffraction rays in the outer corona only (smooth pure core)
    halo_weight = np.clip((r - 0.18) / 0.35, 0.0, 1.0)
    diffraction = 1.0 + halo_weight * (
        0.10 * np.cos(theta * 6.0 + 0.4)
        + 0.07 * np.sin(theta * 11.0 - 0.7)
        + 0.04 * np.cos(theta * 17.0 + 1.2)
    )
    edge_fade = np.power(np.clip(1.0 - (r / 0.96) ** 2, 0.0, 1.0), 1.85)
    core = np.exp(-(r * r) * 10.5)
    inner_corona = np.exp(-r * 2.55) * 0.70 * diffraction
    outer_halo = np.exp(-r * 1.45) * 0.30 * diffraction

    bloom_alpha = np.clip((core * 0.80 + inner_corona + outer_halo) * edge_fade, 0.0, 1.0)
    # Color: luminous warm ivory-gold core -> rich golden honey -> warm apricot halo
    warm_core = np.clip(core * 1.30 + inner_corona * 0.25, 0.0, 1.0)
    bloom_r = np.full_like(r, 255.0)
    bloom_g = np.clip(182.0 + warm_core * 68.0, 0.0, 252.0)
    bloom_b = np.clip(90.0 + np.power(warm_core, 1.30) * 134.0, 0.0, 228.0)

    rgba[..., 0] = np.where(bloom_mask, bloom_r, rgba[..., 0])
    rgba[..., 1] = np.where(bloom_mask, bloom_g, rgba[..., 1])
    rgba[..., 2] = np.where(bloom_mask, bloom_b, rgba[..., 2])
    rgba[..., 3] = np.where(bloom_mask, bloom_alpha * 255.0, rgba[..., 3])

    # --- Right half: u in [0.52, 1.00] -> Finely Striated Crepuscular Shafts ---
    shaft_mask = u > 0.52
    nx = ((u - 0.52) / 0.48) * 2.0 - 1.0

    # Gentle radial fan spread as beams travel away from sun origin (v=1 -> v=0)
    spread = 0.84 + 0.28 * (1.0 - v)
    nx_fan = nx / spread

    # Outer envelope so adjacent shaft quads overlap silkily with zero hard edge
    edge_feather = np.power(np.clip(1.0 - nx * nx, 0.0, 1.0), 2.15)
    envelope = np.exp(-(nx * nx) * 1.75) * edge_feather

    # Varied crepuscular sub-rays (mixing wider silky shafts with thinner crisp rays,
    # matching the Dig Camp reference picture's sunbeams filtering past the canyon rim)
    sub_rays = (
        (-0.58, 0.085, 0.56),
        (-0.34, 0.052, 0.92),
        (-0.14, 0.110, 0.98),
        (0.08, 0.048, 0.86),
        (0.24, 0.095, 1.00),
        (0.47, 0.058, 0.80),
        (0.65, 0.075, 0.46),
    )
    striation = np.full_like(nx, 0.26, dtype=np.float32)
    for center, width, strength in sub_rays:
        dist = (nx_fan - center) / width
        striation += strength * np.exp(-0.5 * dist * dist)
    striation = np.clip(striation / 1.28, 0.0, 1.0)

    # Subtle wind-blown desert dust scattering along the shafts
    dust_fbm = fbm_2d(np.clip((u - 0.52) / 0.48, 0.0, 1.0), v, rng)
    dust_mod = 0.88 + 0.24 * dust_fbm

    # Longitudinal attenuation: bright near upper cliff notch, soft zero-taper at very
    # top edge (v -> 1) so no quad seam ever shows, long silky fade down to camp sand
    tip_fade = np.power(np.clip(v, 0.0, 1.0), 1.30)
    top_cap = np.where(
        v > 0.72,
        np.power(np.clip((1.0 - v) / 0.28, 0.0, 1.0), 0.75),
        1.0,
    )
    len_fade = tip_fade * (0.04 + 0.96 * top_cap)

    shaft_alpha = np.clip(envelope * striation * dust_mod * len_fade * 1.18, 0.0, 1.0)

    # Warm ivory-gold in bright upper ray cores -> sunset gold -> apricot tips
    core_heat = np.clip(striation * (0.38 + 0.62 * v), 0.0, 1.0)
    shaft_r = np.full_like(nx, 255.0)
    shaft_g = np.clip(186.0 + core_heat * 56.0, 0.0, 246.0)
    shaft_b = np.clip(92.0 + np.power(core_heat, 1.25) * 108.0, 0.0, 206.0)

    rgba[..., 0] = np.where(shaft_mask, shaft_r, rgba[..., 0])
    rgba[..., 1] = np.where(shaft_mask, shaft_g, rgba[..., 1])
    rgba[..., 2] = np.where(shaft_mask, shaft_b, rgba[..., 2])
    rgba[..., 3] = np.where(shaft_mask, shaft_alpha * 255.0, rgba[..., 3])

    out = np.clip(np.rint(rgba), 0, 255).astype(np.uint8)
    return Image.fromarray(out, mode="RGBA")


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    CAMP_ASSETS.mkdir(parents=True, exist_ok=True)
    img = bake_sunbeams()

    png_path = CAMP_ASSETS / "camp_sunset_sunbeams.png"
    webp_path = CAMP_ASSETS / "camp_sunset_sunbeams_playable.webp"

    img.save(png_path, format="PNG", optimize=True, compress_level=9)
    img.save(webp_path, format="WEBP", quality=86, method=6)

    for p in (png_path, webp_path):
        size = p.stat().st_size
        print(f"{p.relative_to(REPO_ROOT)}: {size:,} B  sha256={sha256_file(p)}")


if __name__ == "__main__":
    main()
