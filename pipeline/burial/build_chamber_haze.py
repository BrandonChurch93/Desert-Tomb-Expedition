#!/usr/bin/env python3
"""Deterministic builder for Area 8 Burial Chamber ceiling haze (burial.chamber-haze).

Outputs:
  - public/assets/burial/chamber/burial_chamber_haze.glb   (5.2 x 5.8 m, 4x4 subdivided horizontal plane facing -Y)
  - public/assets/burial/chamber/burial_chamber_haze.webp  (256x256 RGBA linear radial billow ceiling haze map)

Matches the original HAZE_FRAG look in src/world/burial/chamber/fire.ts with zero custom shader at runtime.
Two-run SHA-256 identical.
"""

from __future__ import annotations

import json
import math
import os
import struct
from pathlib import Path

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "burial" / "chamber"
GLB_PATH = OUT_DIR / "burial_chamber_haze.glb"
WEBP_PATH = OUT_DIR / "burial_chamber_haze.webp"

WIDTH_M = 5.2
DEPTH_M = 5.8
SEG_X = 4
SEG_Z = 4
TEX_W = 256
TEX_H = 256
STRENGTH = 0.14
BASE_COLOR = (0.16, 0.14, 0.13)
COOL_COLOR = (0.20, 0.22, 0.26)


def smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def fract(x: np.ndarray) -> np.ndarray:
    return x - np.floor(x)


def build_haze_webp(path: Path) -> None:
    """Bake 256x256 RGBA linear haze map matching HAZE_FRAG at uPhase=0, uStrength=0.14."""
    u = np.linspace(0.0, 1.0, TEX_W, dtype=np.float64)[None, :]  # (1, W)
    # flipY = false in Three.js TextureLoader -> row 0 is v=0, row H-1 is v=1
    v = np.linspace(0.0, 1.0, TEX_H, dtype=np.float64)[:, None]  # (H, 1)

    cx = (u - 0.5) * 2.0
    cy = (v - 0.5) * 2.0
    r = np.hypot(cx, cy)

    fall = 1.0 - smoothstep(0.32, 0.96, r)
    w1 = (np.abs(fract((cx * 4.2) * 0.15915494) * 2.0 - 1.0) * 2.0 - 1.0) * (
        np.abs(fract((cy * 3.5) * 0.15915494 + 0.25) * 2.0 - 1.0) * 2.0 - 1.0
    )
    w2 = (np.abs(fract((cx * 8.4 - cy * 6.2) * 0.15915494) * 2.0 - 1.0) * 2.0 - 1.0) * 0.52
    billow = np.clip((0.72 + 0.42 * w1 + 0.32 * w2) * 0.80, 0.0, 1.0)

    zenith = 1.0 - np.clip((r - 0.10) * 1.282, 0.0, 1.0)
    mix_t = zenith * 0.28

    col_r = BASE_COLOR[0] * (1.0 - mix_t) + COOL_COLOR[0] * mix_t
    col_g = BASE_COLOR[1] * (1.0 - mix_t) + COOL_COLOR[1] * mix_t
    col_b = BASE_COLOR[2] * (1.0 - mix_t) + COOL_COLOR[2] * mix_t

    alpha = fall * billow * STRENGTH
    alpha = np.where((fall < 0.006) | (alpha < 0.005), 0.0, alpha)

    rgba = np.zeros((TEX_H, TEX_W, 4), dtype=np.uint8)
    rgba[..., 0] = np.clip(np.rint(col_r * 255.0), 0, 255).astype(np.uint8)
    rgba[..., 1] = np.clip(np.rint(col_g * 255.0), 0, 255).astype(np.uint8)
    rgba[..., 2] = np.clip(np.rint(col_b * 255.0), 0, 255).astype(np.uint8)
    rgba[..., 3] = np.clip(np.rint(alpha * 255.0), 0, 255).astype(np.uint8)

    img = Image.fromarray(rgba, mode="RGBA")
    img.save(path, format="WEBP", lossless=True, quality=100, method=6)


def build_haze_glb(path: Path) -> None:
    """Write minimal deterministic GLB for 5.2 x 5.8 m 4x4 subdivided level plane facing -Y."""
    positions: list[tuple[float, float, float]] = []
    normals: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []

    half_w = WIDTH_M * 0.5
    half_d = DEPTH_M * 0.5

    # Match Three.js PlaneGeometry(5.2, 5.8, 4, 4).rotateX(Math.PI / 2):
    # Before rotateX: x in [-half_w, +half_w], y in [+half_d, -half_d] (iy=0 top -> iy=SEG_Z bottom), z=0,
    # u = ix/SEG_X, v = 1 - iy/SEG_Z.
    # After rotateX(+pi/2): (x, y, z) -> (x, -z, +y) = (x, 0, y), normal = (0, -1, 0).
    for iy in range(SEG_Z + 1):
        v = 1.0 - iy / SEG_Z
        z = half_d - (iy / SEG_Z) * DEPTH_M
        for ix in range(SEG_X + 1):
            u = ix / SEG_X
            x = -half_w + u * WIDTH_M
            positions.append((x, 0.0, z))
            normals.append((0.0, -1.0, 0.0))
            uvs.append((u, v))

    indices: list[int] = []
    stride = SEG_X + 1
    for iy in range(SEG_Z):
        for ix in range(SEG_X):
            a = ix + stride * iy
            b = ix + stride * (iy + 1)
            c = (ix + 1) + stride * (iy + 1)
            d = (ix + 1) + stride * iy
            # Exact PlaneGeometry winding (a, b, d) and (b, c, d):
            # (b-a) = (0, 0, -dz), (d-a) = (+dx, 0, 0) => (b-a) x (d-a) = (0, -dx*dz, 0) -> (0, -1, 0)!
            indices.extend([a, b, d, b, c, d])

    pos_bytes = b"".join(struct.pack("<3f", *p) for p in positions)
    nrm_bytes = b"".join(struct.pack("<3f", *n) for n in normals)
    uv_bytes = b"".join(struct.pack("<2f", *uv) for uv in uvs)
    idx_bytes = b"".join(struct.pack("<H", i) for i in indices)

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    off_pos = 0
    off_nrm = off_pos + len(pos_bytes)
    off_uv = off_nrm + len(nrm_bytes)
    off_idx = off_uv + len(uv_bytes)
    bin_blob = pad4(pos_bytes + nrm_bytes + uv_bytes + idx_bytes)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_chamber_haze.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_chamber_haze", "mesh": 0}],
        "meshes": [
            {
                "name": "burial_chamber_haze",
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                        "indices": 3,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": off_pos, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_nrm, "byteLength": len(nrm_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_uv, "byteLength": len(uv_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_idx, "byteLength": len(idx_bytes), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(positions),
                "type": "VEC3",
                "min": [-half_w, 0.0, -half_d],
                "max": [half_w, 0.0, half_d],
            },
            {
                "bufferView": 1,
                "componentType": 5126,
                "count": len(normals),
                "type": "VEC3",
                "min": [0.0, -1.0, 0.0],
                "max": [0.0, -1.0, 0.0],
            },
            {
                "bufferView": 2,
                "componentType": 5126,
                "count": len(uvs),
                "type": "VEC2",
                "min": [0.0, 0.0],
                "max": [1.0, 1.0],
            },
            {
                "bufferView": 3,
                "componentType": 5123,
                "count": len(indices),
                "type": "SCALAR",
                "min": [0],
                "max": [len(positions) - 1],
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    if len(json_bytes) % 4 != 0:
        json_bytes += b" " * (4 - (len(json_bytes) % 4))

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<3I", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<2I", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<2I", len(bin_blob), 0x004E4942) + bin_blob

    path.write_bytes(header + json_chunk + bin_chunk)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_haze_glb(GLB_PATH)
    build_haze_webp(WEBP_PATH)
    print(f"wrote {GLB_PATH} ({GLB_PATH.stat().st_size} B)")
    print(f"wrote {WEBP_PATH} ({WEBP_PATH.stat().st_size} B)")


if __name__ == "__main__":
    main()
