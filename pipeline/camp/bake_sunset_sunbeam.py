#!/usr/bin/env python3
"""Bake Dig Camp sunset solar bloom + diagonal crepuscular sunbeams texture (`camp.sunset-sunbeams`).

Generates:
  - public/assets/camp/camp_sunset_sunbeam.webp (256x128 RGBA, flipY=false orientation)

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
OUT_PATH = REPO_ROOT / "public" / "assets" / "camp" / "camp_sunset_sunbeam.webp"


def main() -> None:
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    w, h = 256, 128
    y_idx, x_idx = np.mgrid[0:h, 0:w].astype(np.float32)
    # flipY = false orientation: y=0 -> v=0 (far tip/bottom), y=h-1 -> v=1 (sun origin/top)
    u = x_idx / (w - 1)
    v = y_idx / (h - 1)

    tip_fade = np.power(v, 1.42)
    top_cap = np.where(v > 0.70, np.power(np.clip((1.0 - v) / 0.30, 0.0, 1.0), 0.75), 1.0)
    len_fade = tip_fade * (0.18 + 0.82 * top_cap)

    rgba = np.zeros((h, w, 4), dtype=np.uint8)

    # Left half (u < 0.48): blazing golden-white upper-right sunset bloom
    left = u < 0.48
    bx = (u / 0.48) * 2.0 - 1.0
    by = v * 2.0 - 1.0
    r = np.hypot(bx, by)
    edge_fade = np.power(np.clip(1.0 - r * r, 0.0, 1.0), 1.45)
    core = np.exp(-r * r * 6.5)
    corona = np.exp(-r * 1.95) * 0.78
    a_left = np.clip((core * 0.78 + corona) * edge_fade, 0.0, 1.0)

    # Right half (u > 0.52): crisp, feathered multi-shaft golden-cream crepuscular sunbeams
    right = u > 0.52
    nx = ((u - 0.52) / 0.48) * 2.0 - 1.0
    edge_feather = np.power(np.clip(1.0 - nx * nx, 0.0, 1.0), 2.0)
    envelope = np.exp(-nx * nx * 1.75) * edge_feather
    ray_mod = (
        0.58
        + 0.24 * np.cos(nx * math.pi * 2.2)
        + 0.14 * np.sin(nx * math.pi * 4.6 + 0.5)
        + 0.08 * np.cos(nx * math.pi * 7.4 - 0.8)
    )
    ray_mod = np.clip(ray_mod, 0.14, 1.0)
    a_right = np.clip(envelope * ray_mod * len_fade * 1.15, 0.0, 1.0)

    # Guard gutter [0.48..0.52] stays alpha=0 with luminous warm cream-gold RGB
    r_ch = np.full((h, w), 255.0, dtype=np.float32)
    g_ch = np.where(
        left,
        np.minimum(248.0, 224.0 + core * 24.0),
        np.where(right, 222.0 + v * 22.0, 228.0),
    )
    b_ch = np.where(
        left,
        np.minimum(222.0, 166.0 + core * 54.0),
        np.where(right, 158.0 + v * 46.0, 174.0),
    )
    a_ch = np.where(left, a_left, np.where(right, a_right, 0.0))

    rgba[..., 0] = np.round(np.clip(r_ch, 0, 255)).astype(np.uint8)
    rgba[..., 1] = np.round(np.clip(g_ch, 0, 255)).astype(np.uint8)
    rgba[..., 2] = np.round(np.clip(b_ch, 0, 255)).astype(np.uint8)
    rgba[..., 3] = np.round(np.clip(a_ch * 255.0, 0, 255)).astype(np.uint8)

    img = Image.fromarray(rgba, mode="RGBA")
    img.save(OUT_PATH, format="WEBP", quality=92, method=6)
    sz = os.path.getsize(OUT_PATH)
    sha = hashlib.sha256(OUT_PATH.read_bytes()).hexdigest()
    print(f"{OUT_PATH.relative_to(REPO_ROOT)}  bytes={sz}  sha256={sha}")


if __name__ == "__main__":
    main()
