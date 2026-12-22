#!/usr/bin/env python3
"""Deterministic builder for Area 8 Burial Chamber drifting dust motes (burial.dust-motes).

Outputs:
  - public/assets/burial/chamber/burial_dust_motes.glb   (4.8 x 4.8 unit mote quad matching createSoftMoteGeometry(1.0))
  - public/assets/burial/chamber/burial_dust_motes.webp  (64x64 lossless linear RGBA radial Gaussian mote sprite)

Matches the original softMotes.ts fragment falloff mathematically:
  r2 = (2u - 1)^2 + (2v - 1)^2
  rgb = (1.0 + 0.6 * exp(-16.0 * r2)) / 1.6  (combined with material color = 0xe8be78 * 1.6)
  alpha = exp(-4.5 * r2) * (1.0 - smoothstep(0.55, 1.0, r2))
Two-run SHA-256 identical. Zero bpy.
"""

from __future__ import annotations

import hashlib
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "burial" / "chamber"
GLB_PATH = OUT_DIR / "burial_dust_motes.glb"
WEBP_PATH = OUT_DIR / "burial_dust_motes.webp"

SOFT_MOTE_SPREAD = 2.4
CARD_SIZE = 2.0 * SOFT_MOTE_SPREAD  # 4.8, matching createSoftMoteGeometry(1.0)
TEX_W = 64
TEX_H = 64
CORE_PEAK = 1.6


def smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def build_dust_motes_webp(path: Path) -> None:
    """Bake 64x64 lossless linear RGBA radial Gaussian mote sprite matching softMotes.ts."""
    # Sample pixel centers so UV=(0.5, 0.5) is symmetric across all four quadrants.
    u = (np.arange(TEX_W, dtype=np.float64) + 0.5) / TEX_W
    v = (np.arange(TEX_H, dtype=np.float64) + 0.5) / TEX_H
    mu = (u * 2.0 - 1.0)[None, :]
    mv = (v * 2.0 - 1.0)[:, None]
    r2 = mu * mu + mv * mv

    alpha = np.exp(-r2 * 4.5) * (1.0 - smoothstep(0.55, 1.0, r2))
    alpha = np.where(r2 >= 1.0, 0.0, np.clip(alpha, 0.0, 1.0))

    rgb_boost = (1.0 + 0.6 * np.exp(-r2 * 16.0)) / CORE_PEAK
    rgb_val = np.clip(np.rint(rgb_boost * 255.0), 0, 255).astype(np.uint8)
    a_val = np.clip(np.rint(alpha * 255.0), 0, 255).astype(np.uint8)

    rgba = np.zeros((TEX_H, TEX_W, 4), dtype=np.uint8)
    rgba[..., 0] = rgb_val
    rgba[..., 1] = rgb_val
    rgba[..., 2] = rgb_val
    rgba[..., 3] = a_val

    img = Image.fromarray(rgba, mode="RGBA")
    img.save(path, format="WEBP", lossless=True, quality=100, method=6)


def build_dust_motes_glb(path: Path) -> None:
    """Write minimal deterministic GLB for 4.8 x 4.8 quad facing +Z (matches createSoftMoteGeometry(1.0))."""
    half = CARD_SIZE * 0.5

    positions = [
        (-half, half, 0.0),
        (half, half, 0.0),
        (-half, -half, 0.0),
        (half, -half, 0.0),
    ]
    normals = [(0.0, 0.0, 1.0)] * 4
    uvs = [(0.0, 1.0), (1.0, 1.0), (0.0, 0.0), (1.0, 0.0)]
    indices = [0, 2, 1, 2, 3, 1]

    pos_bytes = b"".join(struct.pack("<3f", *p) for p in positions)
    nrm_bytes = b"".join(struct.pack("<3f", *n) for n in normals)
    uv_bytes = b"".join(struct.pack("<2f", *t) for t in uvs)
    idx_bytes = b"".join(struct.pack("<H", i) for i in indices)

    buf = bytearray()
    views = []
    accessors = []

    def add_chunk(raw: bytes, target: int, comp_type: int, count: int, acc_type: str, minmax=None) -> int:
        while len(buf) % 4 != 0:
            buf.append(0)
        offset = len(buf)
        buf.extend(raw)
        bv = len(views)
        views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(raw), "target": target})
        acc = {"bufferView": bv, "componentType": comp_type, "count": count, "type": acc_type}
        if minmax is not None:
            acc["min"], acc["max"] = minmax
        ai = len(accessors)
        accessors.append(acc)
        return ai

    pos_acc = add_chunk(pos_bytes, 34962, 5126, len(positions), "VEC3", ([-half, -half, 0.0], [half, half, 0.0]))
    nrm_acc = add_chunk(nrm_bytes, 34962, 5126, len(normals), "VEC3")
    uv_acc = add_chunk(uv_bytes, 34962, 5126, len(uvs), "VEC2")
    idx_acc = add_chunk(idx_bytes, 34963, 5123, len(indices), "SCALAR")

    while len(buf) % 4 != 0:
        buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_dust_motes.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_dust_motes", "mesh": 0}],
        "meshes": [
            {
                "name": "burial_dust_motes",
                "primitives": [
                    {
                        "attributes": {"POSITION": pos_acc, "NORMAL": nrm_acc, "TEXCOORD_0": uv_acc},
                        "indices": idx_acc,
                        "material": 0,
                    }
                ],
            }
        ],
        "materials": [
            {
                "name": "burial_dust_motes_mat",
                "pbrMetallicRoughness": {"baseColorFactor": [1.0, 1.0, 1.0, 1.0], "metallicFactor": 0.0, "roughnessFactor": 1.0},
            }
        ],
        "buffers": [{"byteLength": len(buf)}],
        "bufferViews": views,
        "accessors": accessors,
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(buf)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(buf), 0x004E4942) + bytes(buf)
    path.write_bytes(header + json_chunk + bin_chunk)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_dust_motes_glb(GLB_PATH)
    build_dust_motes_webp(WEBP_PATH)
    for p in (GLB_PATH, WEBP_PATH):
        data = p.read_bytes()
        print(f"{p.name}: {len(data)} B sha256={hashlib.sha256(data).hexdigest()}")


if __name__ == "__main__":
    main()
