#!/usr/bin/env python3
"""Deterministic builder for Area 8 Burial Chamber doorway haze (burial.doorway-haze).

Outputs:
  - public/assets/burial/chamber/burial_doorway_haze.glb   (2.16 x 2.54 m vertical plane facing +Z)
  - public/assets/burial/chamber/burial_doorway_haze.webp  (256x256 RGBA linear doorway amber mist map)

Matches the original DOORWAY_HAZE_FRAG look in src/world/burial/chamber/fire.ts with zero custom shader at runtime.
Two-run SHA-256 identical.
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
GLB_PATH = OUT_DIR / "burial_doorway_haze.glb"
WEBP_PATH = OUT_DIR / "burial_doorway_haze.webp"

WIDTH_M = 2.16
HEIGHT_M = 2.54
TEX_W = 256
TEX_H = 256
STRENGTH = 0.30


def smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def fract(x: np.ndarray) -> np.ndarray:
    return x - np.floor(x)


def hash21(px: np.ndarray, py: np.ndarray) -> np.ndarray:
    qx = fract(px * 127.1)
    qy = fract(py * 311.7)
    d = qx * (qx + 34.5) + qy * (qy + 34.5)
    qx = qx + d
    qy = qy + d
    return fract(qx * qy)


def vnoise(px: np.ndarray, py: np.ndarray) -> np.ndarray:
    ix = np.floor(px)
    iy = np.floor(py)
    fx = px - ix
    fy = py - iy
    fx = fx * fx * (3.0 - 2.0 * fx)
    fy = fy * fy * (3.0 - 2.0 * fy)
    a = hash21(ix, iy)
    b = hash21(ix + 1.0, iy)
    c = hash21(ix, iy + 1.0)
    d = hash21(ix + 1.0, iy + 1.0)
    return (a * (1.0 - fx) + b * fx) * (1.0 - fy) + (c * (1.0 - fx) + d * fx) * fy


def build_doorway_haze_webp(path: Path) -> None:
    """Bake 256x256 RGBA linear haze map matching DOORWAY_HAZE_FRAG at uPhase=0, uStrength=0.30."""
    u = np.linspace(0.0, 1.0, TEX_W, dtype=np.float64)[None, :]
    # flipY = false in Three.js TextureLoader -> row 0 is v=0, row H-1 is v=1
    v = np.linspace(0.0, 1.0, TEX_H, dtype=np.float64)[:, None]

    ex = smoothstep(0.0, 0.16, u) * smoothstep(1.0, 0.84, u)
    ey = smoothstep(0.0, 0.10, v) * smoothstep(1.0, 0.86, v)
    edge = ex * ey

    px = u * 2.4
    py = v * 2.1
    n1 = vnoise(px * 1.8 + 2.1, py * 1.8 - 1.3)
    n2 = vnoise(px * 3.9 + n1 * 0.8, py * 3.9 - n1 * 0.7)
    wisp = 0.58 + 0.42 * (n1 * 0.62 + n2 * 0.38)

    jamb_spill = 0.62 + 0.38 * np.abs(u * 2.0 - 1.0)
    low_spill = 1.0 * (1.0 - v) + 0.46 * v

    col_r = 0.42 * (1.0 - v) + 0.22 * v
    col_g = 0.21 * (1.0 - v) + 0.13 * v
    col_b = 0.072 * (1.0 - v) + 0.062 * v

    alpha = edge * wisp * jamb_spill * low_spill * STRENGTH
    alpha = np.where((edge < 0.008) | (alpha < 0.008), 0.0, np.clip(alpha, 0.0, 0.34))

    rgba = np.zeros((TEX_H, TEX_W, 4), dtype=np.uint8)
    rgba[..., 0] = np.clip(np.rint(col_r * 255.0), 0, 255).astype(np.uint8)
    rgba[..., 1] = np.clip(np.rint(col_g * 255.0), 0, 255).astype(np.uint8)
    rgba[..., 2] = np.clip(np.rint(col_b * 255.0), 0, 255).astype(np.uint8)
    rgba[..., 3] = np.clip(np.rint(alpha * 255.0), 0, 255).astype(np.uint8)

    img = Image.fromarray(rgba, mode="RGBA")
    img.save(path, format="WEBP", lossless=True, quality=100, method=6)


def build_doorway_haze_glb(path: Path) -> None:
    """Write minimal deterministic GLB for 2.16 x 2.54 m vertical plane facing +Z (matches PlaneGeometry(2.16, 2.54))."""
    half_w = WIDTH_M * 0.5
    half_h = HEIGHT_M * 0.5

    # Match Three.js PlaneGeometry(2.16, 2.54):
    # v0=(-hw, +hh, 0) uv=(0,1), v1=(+hw, +hh, 0) uv=(1,1), v2=(-hw, -hh, 0) uv=(0,0), v3=(+hw, -hh, 0) uv=(1,0)
    positions = [
        (-half_w, half_h, 0.0),
        (half_w, half_h, 0.0),
        (-half_w, -half_h, 0.0),
        (half_w, -half_h, 0.0),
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

    pos_acc = add_chunk(pos_bytes, 34962, 5126, len(positions), "VEC3", ([-half_w, -half_h, 0.0], [half_w, half_h, 0.0]))
    nrm_acc = add_chunk(nrm_bytes, 34962, 5126, len(normals), "VEC3")
    uv_acc = add_chunk(uv_bytes, 34962, 5126, len(uvs), "VEC2")
    idx_acc = add_chunk(idx_bytes, 34963, 5123, len(indices), "SCALAR")

    while len(buf) % 4 != 0:
        buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_doorway_haze.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_chamber_doorway_haze", "mesh": 0}],
        "meshes": [
            {
                "name": "burial_chamber_doorway_haze",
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
                "name": "burial_doorway_haze_mat",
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
    build_doorway_haze_glb(GLB_PATH)
    build_doorway_haze_webp(WEBP_PATH)
    for p in (GLB_PATH, WEBP_PATH):
        data = p.read_bytes()
        print(f"{p.name}: {len(data)} B sha256={hashlib.sha256(data).hexdigest()}")


if __name__ == "__main__":
    main()
