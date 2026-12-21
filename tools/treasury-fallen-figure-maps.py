#!/usr/bin/env python3
"""Generate external lossless PBR surface maps for the Side Treasury (Area 4a) fallen gold royal statue.

Produces deterministic 256x256 lossless PNGs under public/assets/treasury/:
  - fallen_figure_albedo.png    (sRGB hammered yellow-gold base)
  - fallen_figure_roughness.png (linear micro-roughness map)
  - fallen_figure_bump.png      (linear hammered dimple & micro-scratch height map)

Uses the exact integer hash and tiled fBM math from src/core/random.ts and
src/world/treasury/textures.ts (seed = 1, stream = 'treasury.tex.gold', size = 256)
so film-detail rendering preserves the approved antique-gold look with zero visible loss.
"""

from __future__ import annotations

import math
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "public" / "assets" / "treasury"
SIZE = 256
SEED = 1
MASK32 = 0xFFFFFFFF


def imul32(a: int, b: int) -> int:
    return ((a & MASK32) * (b & MASK32)) & MASK32


def hash_string(name: str) -> int:
    h = 0x811C9DC5
    for ch in name:
        h ^= ord(ch)
        h = imul32(h, 0x01000193)
    return h & MASK32


def mix32(x: int) -> int:
    x &= MASK32
    x = imul32(x ^ (x >> 16), 0x85EBCA6B)
    x = imul32(x ^ (x >> 13), 0xC2B2AE35)
    return (x ^ (x >> 16)) & MASK32


def hash_ints(*values: int) -> int:
    h = 0x9E3779B9
    for i, v in enumerate(values):
        h = mix32(((h ^ (v & MASK32)) + imul32(i + 1, 0x632BE5AB)) & MASK32)
    return h & MASK32


def to_unit(u32: int) -> float:
    return (u32 & MASK32) / 4294967296.0


def clamp_byte(v: float) -> int:
    if v <= 0.0:
        return 0
    if v >= 255.0:
        return 255
    # Match JavaScript Math.round (half towards +inf for positive numbers)
    return int(math.floor(v + 0.5))


def build_lattice(seed: int, stream_hash: int, period: int) -> list[list[float]]:
    return [
        [to_unit(hash_ints(seed, stream_hash, ix, iy)) for ix in range(period)]
        for iy in range(period)
    ]


def tiled_noise_2d(lattice: list[list[float]], u: float, v: float, period: int) -> float:
    x = u * period
    y = v * period
    x0 = math.floor(x)
    y0 = math.floor(y)
    fx = x - x0
    fy = y - y0
    sx = fx * fx * (3.0 - 2.0 * fx)
    sy = fy * fy * (3.0 - 2.0 * fy)

    ix0 = x0 % period
    iy0 = y0 % period
    ix1 = (ix0 + 1) % period
    iy1 = (iy0 + 1) % period

    row0 = lattice[iy0]
    row1 = lattice[iy1]
    n00 = row0[ix0]
    n10 = row0[ix1]
    n01 = row1[ix0]
    n11 = row1[ix1]

    nx0 = n00 + (n10 - n00) * sx
    nx1 = n01 + (n11 - n01) * sx
    return nx0 + (nx1 - nx0) * sy


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    h_gold = hash_string("treasury.tex.gold")

    lat_d1 = build_lattice(SEED, h_gold, 12)
    lat_d2 = build_lattice(SEED, h_gold ^ 0x2F6E2B1, 24)
    lat_d3 = build_lattice(SEED, h_gold ^ 0x517CC1B, 48)
    lat_sc = build_lattice(SEED, h_gold ^ 0x4444, 16)

    albedo_buf = bytearray(SIZE * SIZE * 3)
    rough_buf = bytearray(SIZE * SIZE)
    bump_buf = bytearray(SIZE * SIZE)

    inv = 1.0 / SIZE
    idx3 = 0
    idx1 = 0
    for y in range(SIZE):
        v = y * inv
        for x in range(SIZE):
            u = x * inv
            dimple = (
                tiled_noise_2d(lat_d1, u, v, 12) * 0.58
                + tiled_noise_2d(lat_d2, u, v, 24) * 0.28
                + tiled_noise_2d(lat_d3, u, v, 48) * 0.14
            )
            scratch = tiled_noise_2d(lat_sc, u * 3.0, v, 16)

            albedo_buf[idx3] = clamp_byte(228.0 + dimple * 22.0)
            albedo_buf[idx3 + 1] = clamp_byte(180.0 + dimple * 22.0)
            albedo_buf[idx3 + 2] = clamp_byte(66.0 + dimple * 16.0)
            idx3 += 3

            roughness = 0.18 + dimple * 0.12 + scratch * 0.06
            height = 0.48 + dimple * 0.34 - scratch * 0.06
            rough_buf[idx1] = clamp_byte(roughness * 255.0)
            bump_buf[idx1] = clamp_byte(height * 255.0)
            idx1 += 1

    outputs = [
        ("fallen_figure_albedo.png", Image.frombytes("RGB", (SIZE, SIZE), bytes(albedo_buf))),
        ("fallen_figure_roughness.png", Image.frombytes("L", (SIZE, SIZE), bytes(rough_buf))),
        ("fallen_figure_bump.png", Image.frombytes("L", (SIZE, SIZE), bytes(bump_buf))),
    ]
    total = 0
    for fname, img in outputs:
        path = OUT_DIR / fname
        img.save(path, format="PNG", optimize=True, compress_level=9)
        sz = path.stat().st_size
        total += sz
        print(f"{path.relative_to(REPO_ROOT)}: {sz:,} B ({img.size[0]}x{img.size[1]} {img.mode})")
    print(f"Total lossless film PNGs: {total:,} B")


if __name__ == "__main__":
    main()
