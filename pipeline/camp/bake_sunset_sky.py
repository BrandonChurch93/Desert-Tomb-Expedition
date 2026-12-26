#!/usr/bin/env python3
"""Bake Dig Camp sunset sky backdrop texture (`camp.sunset-sky-backdrop`).

Generates:
  - public/assets/camp/camp_sunset_sky.webp (512x256 RGBA, flipY=false orientation)

Deterministic, zero bpy, pure Python + numpy + Pillow.
"""

from __future__ import annotations

import hashlib
import math
import os
from pathlib import Path

import numpy as np
from PIL import Image


REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_PATH = REPO_ROOT / "public" / "assets" / "camp" / "camp_sunset_sky.webp"


def hash2(ix: np.ndarray, iy: np.ndarray) -> np.ndarray:
    h = np.sin(ix * 127.1 + iy * 311.7) * 43758.5453123
    return h - np.floor(h)


def vnoise2(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    ix = np.floor(x)
    iy = np.floor(y)
    fx = x - ix
    fy = y - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    a = hash2(ix, iy)
    b = hash2(ix + 1.0, iy)
    c = hash2(ix, iy + 1.0)
    d = hash2(ix + 1.0, iy + 1.0)
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy


def fbm_sky(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    return (
        vnoise2(x, y) * 0.54
        + vnoise2(x * 2.07 + 13.4, y * 2.03 + 7.1) * 0.30
        + vnoise2(x * 4.31 + 5.2, y * 4.19 + 19.8) * 0.16
    )


def smoothstep(e0: float, e1: float, t: np.ndarray) -> np.ndarray:
    c = np.clip((t - e0) / (e1 - e0), 0.0, 1.0)
    return c * c * (3.0 - 2.0 * c)


def lerp(a: np.ndarray | float, b: np.ndarray | float, t: np.ndarray) -> np.ndarray:
    return a + (b - a) * t


def main() -> None:
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    w, h = 512, 256
    y_idx, x_idx = np.mgrid[0:h, 0:w].astype(np.float64)
    # flipY = false orientation: y=0 -> v=0 (bottom -8m), y=h-1 -> v=1 (top +44m)
    u = x_idx / (w - 1)
    v = y_idx / (h - 1)

    t_low = smoothstep(0.22, 0.40, v)
    t_mid = smoothstep(0.38, 0.58, v)
    t_high = smoothstep(0.56, 0.80, v)

    # Warm dusty golden-cream desert horizon matching approved Dig Camp reference
    r = lerp(248.0, 234.0, t_low)
    g = lerp(212.0, 192.0, t_low)
    b = lerp(166.0, 154.0, t_low)

    r = lerp(r, 212.0, t_mid)
    g = lerp(g, 178.0, t_mid)
    b = lerp(b, 154.0, t_mid)

    r = lerp(r, 154.0, t_high)
    g = lerp(g, 148.0, t_high)
    b = lerp(b, 162.0, t_high)

    # Blazing golden-white upper-right sunset bloom behind the right canyon rim
    dx = (u - 0.62) * 1.65
    dy = (v - 0.31) * 1.85
    d = np.hypot(dx, dy)
    sun_core = np.exp(-d * d * 10.5)
    sun_halo = np.exp(-d * 1.95) * 0.82
    r = r + sun_halo * 64.0 + sun_core * 88.0
    g = g + sun_halo * 58.0 + sun_core * 96.0
    b = b + sun_halo * 42.0 + sun_core * 92.0

    # Thin high-altitude cirrus cloud wisps
    cloud_band = smoothstep(0.30, 0.36, v) * (1.0 - smoothstep(0.82, 0.94, v))
    tilt_v = v + (u - 0.55) * 0.095
    warp = (vnoise2(u * 4.5 + 2.1, v * 10.0 + 1.3) - 0.5) * 0.030
    tv = tilt_v + warp

    band1 = np.exp(-np.power((tv - 0.395) / 0.018, 2.0))
    band2 = np.exp(-np.power((tv - 0.465) / 0.021, 2.0))
    band3 = np.exp(-np.power((tv - 0.555) / 0.024, 2.0))
    band4 = np.exp(-np.power((tv - 0.675) / 0.028, 2.0))
    band5 = np.exp(-np.power((tv - 0.775) / 0.026, 2.0))
    ribbon = np.minimum(1.0, band1 * 0.92 + band2 * 1.0 + band3 * 0.90 + band4 * 0.95 + band5 * 0.85)

    fbm_a = fbm_sky(u * 6.8 + tv * 3.2, tv * 34.0 + 4.1)
    fbm_b = fbm_sky(u * 13.5 - tv * 2.4 + 9.2, tv * 56.0 + 1.7)
    breakup = smoothstep(0.32, 0.64, fbm_a * 0.68 + fbm_b * 0.32)
    filament = smoothstep(0.42, 0.76, 1.0 - np.abs(fbm_b - 0.52) * 3.8)
    wisp_density = cloud_band * ribbon * (breakup * 0.82 + breakup * filament * 0.40) * (1.0 - sun_core * 0.85)

    sun_lit = np.exp(-d * 1.65)
    under_glow = smoothstep(0.76, 0.36, v)
    wr = 234.0 + sun_lit * 21.0 + under_glow * 12.0
    wg = 176.0 + sun_lit * 38.0 + under_glow * 14.0
    wb = 152.0 + sun_lit * 26.0 - under_glow * 10.0
    wisp_alpha = np.where(wisp_density > 0.004, np.minimum(0.78, wisp_density * 0.82), 0.0)
    r = r * (1.0 - wisp_alpha) + wr * wisp_alpha
    g = g * (1.0 - wisp_alpha) + wg * wisp_alpha
    b = b * (1.0 - wisp_alpha) + wb * wisp_alpha

    # Soft far-horizon layered mesa silhouettes in cool dusty rose-lavender mist
    far_ridge_h = (
        0.275
        + 0.032 * np.sin(u * math.pi * 3.4 + 0.7)
        + 0.016 * np.sin(u * math.pi * 8.2 - 0.4)
        + 0.008 * np.cos(u * math.pi * 15.0)
    )
    ridge_mask = np.clip((far_ridge_h - v) / 0.022, 0.0, 1.0) * (1.0 - sun_core * 0.92) * (1.0 - sun_halo * 0.45)
    ridge_weight = np.where(ridge_mask > 0.001, ridge_mask * 0.28, 0.0)
    r = r * (1.0 - ridge_weight) + 162.0 * ridge_weight
    g = g * (1.0 - ridge_weight) + 126.0 * ridge_weight
    b = b * (1.0 - ridge_weight) + 118.0 * ridge_weight

    # Feather horizontal and top edges smoothly
    edge_u = np.clip(np.minimum(u / 0.28, (1.0 - u) / 0.28), 0.0, 1.0)
    edge_u_smooth = np.power(edge_u * edge_u * (3.0 - 2.0 * edge_u), 1.25)
    edge_top = np.clip((0.98 - v) / 0.34, 0.0, 1.0)
    edge_top_smooth = np.power(edge_top * edge_top * (3.0 - 2.0 * edge_top), 1.35)
    sky_alpha = edge_u_smooth * edge_top_smooth

    rgba = np.empty((h, w, 4), dtype=np.uint8)
    rgba[..., 0] = np.round(np.clip(r, 0.0, 255.0)).astype(np.uint8)
    rgba[..., 1] = np.round(np.clip(g, 0.0, 255.0)).astype(np.uint8)
    rgba[..., 2] = np.round(np.clip(b, 0.0, 255.0)).astype(np.uint8)
    rgba[..., 3] = np.round(np.clip(sky_alpha * 255.0, 0.0, 255.0)).astype(np.uint8)

    img = Image.fromarray(rgba, mode="RGBA")
    img.save(OUT_PATH, format="WEBP", quality=92, method=6)
    sz = os.path.getsize(OUT_PATH)
    sha = hashlib.sha256(OUT_PATH.read_bytes()).hexdigest()
    print(f"{OUT_PATH.relative_to(REPO_ROOT)}  bytes={sz}  sha256={sha}")


if __name__ == "__main__":
    main()
