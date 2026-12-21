#!/usr/bin/env python3
"""Bake the 512x256 2-tile foot contact AO & plinth-top wear/sand atlas.

Replaces the former run-time THREE.DataTexture (createFootContactAoTexture) with
a committed offline PNG asset (Rule 56). Output pixels match the deterministic
formula in src/world/gallery/kings/loader.ts.
"""

from __future__ import annotations

import argparse
import hashlib
from pathlib import Path

import numpy as np
from PIL import Image

W = 512
H = 256


def plinth_hash2(ix: np.ndarray, iy: np.ndarray) -> np.ndarray:
    n = np.sin(ix * 127.1 + iy * 311.7) * 43758.5453123
    return n - np.floor(n)


def plinth_noise2(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    ix = np.floor(x)
    iy = np.floor(y)
    fx = x - ix
    fy = y - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    a = plinth_hash2(ix, iy)
    b = plinth_hash2(ix + 1.0, iy)
    c = plinth_hash2(ix, iy + 1.0)
    d = plinth_hash2(ix + 1.0, iy + 1.0)
    return (a * (1.0 - ux) + b * ux) * (1.0 - uy) + (c * (1.0 - ux) + d * ux) * uy


def js_round_u8(val: np.ndarray) -> np.ndarray:
    return np.clip(np.floor(val + 0.5), 0, 255).astype(np.uint8)


def bake(out_path: Path) -> None:
    ys, xs = np.mgrid[0:H, 0:H].astype(np.float64)
    u = ((xs + 0.5) / H) * 2.0 - 1.0
    v = ((ys + 0.5) / H) * 2.0 - 1.0

    rgba = np.zeros((H, W, 4), dtype=np.uint8)

    # Left tile (x in [0, 256)): foot-sole & pedestal-lip contact occlusion
    r = np.power(np.power(np.abs(u), 2.6) + np.power(np.abs(v), 2.6), 1.0 / 2.6)
    contact_core = np.exp(-5.4 * r * r) * 0.96
    inner_ring = np.exp(-2.6 * r * r) * 0.28
    penumbra = np.exp(-1.55 * r * r) * 0.16
    t = np.clip((1.0 - r) / 0.24, 0.0, 1.0)
    edge = t * t * (3.0 - 2.0 * t)
    a = np.where(r < 1.0, np.minimum(0.96, (contact_core + inner_ring + penumbra) * edge), 0.0)

    rgba[:, :H, 0] = 6
    rgba[:, :H, 1] = 4
    rgba[:, :H, 2] = 2
    rgba[:, :H, 3] = js_round_u8(a * 255.0)

    # Right tile (x in [256, 512)): plinth-top weathered edge-wear & drifted tomb sand
    edge_dist = np.minimum(1.0 - np.abs(u), 1.0 - np.abs(v))
    outer_fade = np.clip(edge_dist / 0.065, 0.0, 1.0)
    smooth_outer = outer_fade * outer_fade * (3.0 - 2.0 * outer_fade)

    n1 = plinth_noise2(u * 3.4 + 5.1, v * 3.4 + 2.7)
    n2 = plinth_noise2(u * 9.2 + 11.3, v * 9.2 + 7.9)
    n3 = plinth_noise2(u * 26.0 + 19.7, v * 26.0 + 31.3)
    fbm = n1 * 0.56 + n2 * 0.30 + n3 * 0.14

    rim_band = np.exp(-np.power((edge_dist - 0.11) / 0.10, 2.0)) * (0.48 + 0.52 * fbm)
    wear_a = rim_band * 0.44 * smooth_outer

    corner_factor = np.power(np.minimum(1.0, np.hypot(u, v) / 1.12), 1.45)
    sand_patch = np.maximum(0.0, fbm - 0.34) / 0.66
    grain_spark = np.maximum(0.0, n3 - 0.65) / 0.35
    sand_a = np.minimum(
        0.46,
        ((0.12 + corner_factor * 0.38) * sand_patch + grain_spark * (0.05 + corner_factor * 0.08))
        * smooth_outer,
    )

    total_a = np.minimum(0.60, wear_a + sand_a * (1.0 - wear_a))
    mask = total_a > 1e-4
    safe_total = np.where(mask, total_a, 1.0)
    w_sand = np.where(mask, (sand_a * (1.0 - wear_a)) / safe_total, 0.0)
    w_wear = np.where(mask, wear_a / safe_total, 0.0)
    g_lift = grain_spark * 12.0

    sr = np.where(mask, js_round_u8(w_wear * 28.0 + w_sand * (126.0 + g_lift)), 36).astype(np.uint8)
    sg = np.where(mask, js_round_u8(w_wear * 19.0 + w_sand * (94.0 + g_lift * 0.78)), 24).astype(np.uint8)
    sb = np.where(mask, js_round_u8(w_wear * 12.0 + w_sand * (58.0 + g_lift * 0.52)), 15).astype(np.uint8)

    rgba[:, H:, 0] = sr
    rgba[:, H:, 1] = sg
    rgba[:, H:, 2] = sb
    rgba[:, H:, 3] = js_round_u8(total_a * 255.0)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, mode="RGBA").save(out_path, format="PNG", optimize=True)
    digest = hashlib.sha256(out_path.read_bytes()).hexdigest()
    print(f"Wrote {out_path} ({out_path.stat().st_size} B, sha256={digest})")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--out",
        type=Path,
        default=Path("public/assets/gallery/kings/shared/foot_contact_ao.png"),
    )
    args = parser.parse_args()
    bake(args.out)


if __name__ == "__main__":
    main()
