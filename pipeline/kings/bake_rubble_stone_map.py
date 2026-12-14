#!/usr/bin/env python3
"""Bake the 512x512 weathered limestone/sandstone map for King 3's broken plinth rubble.

Replaces the former run-time THREE.DataTexture (createRubbleStoneTexture) with a
committed offline PNG asset (Rule 56). Output pixels are bit-identical to the
deterministic seed-30803 formula in src/world/gallery/kings/loader.ts.
"""

from __future__ import annotations

import argparse
import hashlib
import math
from pathlib import Path

import numpy as np
from PIL import Image

SEED = 30803
SIZE = 512


def rubble_hash_grid(a: np.ndarray, b: np.ndarray, c: int, seed: int) -> np.ndarray:
    """Vectorized exact match of JS Math.imul-based rubbleHash(a, b, c, seed)."""
    with np.errstate(over="ignore"):
        a32 = a.astype(np.uint32)
        b32 = b.astype(np.uint32)
        c32 = np.uint32(c)
        s32 = np.uint32(seed)
        h = (
            (a32 * np.uint32(374761393))
            ^ (b32 * np.uint32(668265263))
            ^ (c32 * np.uint32(2147483647))
            ^ (s32 * np.uint32(1274126177))
        )
        h = (h ^ (h >> np.uint32(13))) * np.uint32(1274126177)
        h = h ^ (h >> np.uint32(16))
    return h.astype(np.float64) / 4294967296.0


def periodic_noise(x: np.ndarray, y: np.ndarray, freq: int, salt: int, seed: int) -> np.ndarray:
    fx = (x / SIZE) * freq
    fy = (y / SIZE) * freq
    fx_floor = np.floor(fx)
    fy_floor = np.floor(fy)
    x0 = (fx_floor.astype(np.int64)) % freq
    y0 = (fy_floor.astype(np.int64)) % freq
    x1 = (x0 + 1) % freq
    y1 = (y0 + 1) % freq
    tx = fx - fx_floor
    ty = fy - fy_floor
    ux = tx * tx * (3.0 - 2.0 * tx)
    uy = ty * ty * (3.0 - 2.0 * ty)
    a = rubble_hash_grid(x0, y0, salt, seed)
    b = rubble_hash_grid(x1, y0, salt, seed)
    c = rubble_hash_grid(x0, y1, salt, seed)
    d = rubble_hash_grid(x1, y1, salt, seed)
    return (a * (1.0 - ux) + b * ux) * (1.0 - uy) + (c * (1.0 - ux) + d * ux) * uy


def js_round_u8(val: np.ndarray) -> np.ndarray:
    # JS Math.round(x) for x >= 0 is floor(x + 0.5)
    return np.clip(np.floor(val * 255.0 + 0.5), 0, 255).astype(np.uint8)


def bake(out_path: Path, seed: int = SEED) -> None:
    ys, xs = np.mgrid[0:SIZE, 0:SIZE].astype(np.float64)

    n1 = periodic_noise(xs, ys, 8, 1, seed)
    n2 = periodic_noise(xs, ys, 16, 2, seed)
    n3 = periodic_noise(xs, ys, 32, 3, seed)
    n4 = periodic_noise(xs, ys, 64, 4, seed)
    n5 = periodic_noise(xs, ys, 128, 5, seed)
    grain = 0.24 * n1 + 0.26 * n2 + 0.22 * n3 + 0.16 * n4 + 0.12 * n5

    strata_phase = ((ys / SIZE) * 7.0 + (n1 - 0.5) * 1.4 + (n2 - 0.5) * 0.5) * (math.pi * 2.0)
    strata = 0.5 + 0.5 * np.sin(strata_phase)

    f1 = (periodic_noise(xs, ys, 10, 11, seed) - 0.5) + 0.32 * (n2 - 0.5) + 0.14 * (n3 - 0.5)
    f2 = (periodic_noise(xs, ys, 18, 17, seed) - 0.5) + 0.28 * (n3 - 0.5)
    crack1 = np.maximum(0.0, 1.0 - np.abs(f1) / 0.022)
    crack2 = np.maximum(0.0, 1.0 - np.abs(f2) / 0.017) * 0.72
    crack = np.minimum(1.0, np.maximum(crack1 * crack1, crack2 * crack2))

    pit = np.where(n5 < 0.22, (0.22 - n5) * 2.1, 0.0)
    fleck = np.where(n5 > 0.88, (n5 - 0.88) * 1.1, 0.0)

    base = 0.76 + 0.24 * grain + 0.07 * (strata - 0.5) - 0.34 * pit + 0.09 * fleck
    base = base * (1.0 - 0.56 * crack)

    r = np.clip(base * 1.03, 0.28, 1.0)
    g = np.clip(base * 0.99, 0.25, 1.0)
    b = np.clip(base * 0.93, 0.21, 1.0)

    rgba = np.empty((SIZE, SIZE, 4), dtype=np.uint8)
    rgba[..., 0] = js_round_u8(r)
    rgba[..., 1] = js_round_u8(g)
    rgba[..., 2] = js_round_u8(b)
    rgba[..., 3] = 255

    out_path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, mode="RGBA").save(out_path, format="PNG", optimize=True)
    digest = hashlib.sha256(out_path.read_bytes()).hexdigest()
    print(f"Wrote {out_path} ({out_path.stat().st_size} B, sha256={digest})")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--out",
        type=Path,
        default=Path("public/assets/gallery/kings/shared/rubble_stone_albedo.png"),
    )
    parser.add_argument("--seed", type=int, default=SEED)
    args = parser.parse_args()
    bake(args.out, args.seed)


if __name__ == "__main__":
    main()
