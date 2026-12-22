#!/usr/bin/env python3
"""Deterministic builder for the headset Burial-escape far-doorway light blocker quad (burial.far-doorway-blocker).

Outputs:
  - public/assets/burial/chamber/burial_far_doorway_blocker.glb   (1.6 x 2.6 m, 2-tri vertical quad facing +Z)
  - public/assets/burial/chamber/burial_far_doorway_blocker.webp  (4x4 lossless opaque sRGB white tint map)

Matches THREE.PlaneGeometry(1.6, 2.6) used on `burial_far_doorway_blocker` in src/scenes/blockoutCore.ts
(rotated by Math.PI around Y at z = -70.2 to face -Z toward Burial Chamber while keyroom is cut in headset mode).
Two-run SHA-256 identical.
"""

from __future__ import annotations

import json
import struct
from pathlib import Path

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "burial" / "chamber"
GLB_PATH = OUT_DIR / "burial_far_doorway_blocker.glb"
WEBP_PATH = OUT_DIR / "burial_far_doorway_blocker.webp"

WIDTH_M = 1.6
HEIGHT_M = 2.6


def build_blocker_webp(path: Path) -> None:
    """Write a 4x4 lossless opaque white map so material color 0x0a0908 renders verbatim."""
    img = Image.new("RGB", (4, 4), (255, 255, 255))
    img.save(path, format="WEBP", lossless=True, quality=100, method=6)


def build_blocker_glb(path: Path) -> None:
    """Write minimal deterministic GLB for a 1.6 x 2.6 m vertical quad facing +Z."""
    half_w = WIDTH_M * 0.5
    half_h = HEIGHT_M * 0.5

    # Exact Three.js PlaneGeometry(1.6, 2.6) vertex layout and CCW +Z winding:
    # 0: top-left, 1: top-right, 2: bottom-left, 3: bottom-right
    positions = [
        (-half_w, +half_h, 0.0),
        (+half_w, +half_h, 0.0),
        (-half_w, -half_h, 0.0),
        (+half_w, -half_h, 0.0),
    ]
    normals = [(0.0, 0.0, 1.0)] * 4
    uvs = [
        (0.0, 1.0),
        (1.0, 1.0),
        (0.0, 0.0),
        (1.0, 0.0),
    ]
    indices = [0, 2, 1, 2, 3, 1]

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
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_far_doorway_blocker.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_far_doorway_blocker", "mesh": 0}],
        "meshes": [
            {
                "name": "burial_far_doorway_blocker",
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
                "min": [-half_w, -half_h, 0.0],
                "max": [half_w, half_h, 0.0],
            },
            {
                "bufferView": 1,
                "componentType": 5126,
                "count": len(normals),
                "type": "VEC3",
                "min": [0.0, 0.0, 1.0],
                "max": [0.0, 0.0, 1.0],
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
    build_blocker_glb(GLB_PATH)
    build_blocker_webp(WEBP_PATH)
    print(f"wrote {GLB_PATH} ({GLB_PATH.stat().st_size} B)")
    print(f"wrote {WEBP_PATH} ({WEBP_PATH.stat().st_size} B)")


if __name__ == "__main__":
    main()
