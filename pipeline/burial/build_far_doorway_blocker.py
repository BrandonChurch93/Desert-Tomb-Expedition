#!/usr/bin/env python3
"""Deterministic builder for Area 8 Burial-escape far-doorway light blocker (burial.far-doorway-blocker).

Outputs:
  - public/assets/burial/chamber/burial_far_doorway_blocker.glb   (1.6 x 2.6 m opaque quad facing +Z; rotated Y=pi at z=-70.2)
  - public/assets/burial/chamber/burial_far_doorway_blocker.webp  (64x64 lossless opaque sRGB dark tomb-void map #0a0908)

Replaces the code-drawn PlaneGeometry(1.6, 2.6) + untextured MeshBasicMaterial in src/scenes/blockoutCore.ts
at runtime (Ruling 538mu / Ruling 538gl; +0 B first download).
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
GLB_PATH = OUT_DIR / "burial_far_doorway_blocker.glb"
WEBP_PATH = OUT_DIR / "burial_far_doorway_blocker.webp"

WIDTH_M = 1.6
HEIGHT_M = 2.6
TEX_W = 64
TEX_H = 64
# Matches HEADSET_FAR_ROOM_BLOCKER_HEX = 0x0a0908
VOID_RGB = (0x0A, 0x09, 0x08)


def build_blocker_webp(path: Path) -> None:
    """Write 64x64 lossless opaque sRGB dark tomb-void WebP (#0a0908)."""
    rgb = np.zeros((TEX_H, TEX_W, 3), dtype=np.uint8)
    rgb[..., 0] = VOID_RGB[0]
    rgb[..., 1] = VOID_RGB[1]
    rgb[..., 2] = VOID_RGB[2]
    img = Image.fromarray(rgb, mode="RGB")
    img.save(path, format="WEBP", lossless=True, quality=100, method=6)


def build_blocker_glb(path: Path) -> None:
    """Write minimal deterministic GLB for 1.6 x 2.6 m vertical quad facing +Z."""
    hw = WIDTH_M * 0.5
    hh = HEIGHT_M * 0.5

    positions = [
        (-hw, hh, 0.0),
        (hw, hh, 0.0),
        (-hw, -hh, 0.0),
        (hw, -hh, 0.0),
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

    pos_acc = add_chunk(pos_bytes, 34962, 5126, len(positions), "VEC3", ([-hw, -hh, 0.0], [hw, hh, 0.0]))
    nrm_acc = add_chunk(nrm_bytes, 34962, 5126, len(normals), "VEC3")
    uv_acc = add_chunk(uv_bytes, 34962, 5126, len(uvs), "VEC2")
    idx_acc = add_chunk(idx_bytes, 34963, 5123, len(indices), "SCALAR")

    while len(buf) % 4 != 0:
        buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_far_doorway_blocker.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_far_doorway_blocker", "mesh": 0}],
        "meshes": [
            {
                "name": "burial_far_doorway_blocker",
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
                "name": "burial_far_doorway_blocker_mat",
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
    build_blocker_glb(GLB_PATH)
    build_blocker_webp(WEBP_PATH)
    for p in (GLB_PATH, WEBP_PATH):
        data = p.read_bytes()
        print(f"{p.name}: {len(data)} B sha256={hashlib.sha256(data).hexdigest()}")


if __name__ == "__main__":
    main()
