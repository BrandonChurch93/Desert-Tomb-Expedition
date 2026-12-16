#!/usr/bin/env python3
"""Deterministic builder for Area 8 (Burial Chamber) oil trough liquid-pool slabs.

Emits:
  - public/assets/burial/chamber/burial_oil_basins.glb
  - public/assets/burial/chamber/burial_oil_basins_albedo.webp

Pure Python + Pillow (zero bpy). Exact dimensions match BURIAL_FIRE_TROUGHS in
src/world/burial/spec.ts (backChannel, leftShort, rightShort).
"""

from __future__ import annotations

import json
import struct
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "burial" / "chamber"
GLB_PATH = OUT_DIR / "burial_oil_basins.glb"
WEBP_PATH = OUT_DIR / "burial_oil_basins_albedo.webp"

# Matches src/world/burial/spec.ts BURIAL_FIRE_TROUGHS and geometry.ts oilParts
OIL_SLABS = (
    # (centre_x, centre_y, centre_z, size_x, size_y, size_z)
    (0.0, -3.312 + 0.08, -112.25, 6.25 - 0.1, 0.05, 0.5 - 0.18),
    (-0.812, -3.312 + 0.08, -106.5, 0.5 - 0.18, 0.05, 2.0 - 0.18),
    (0.812, -3.312 + 0.08, -106.5, 0.5 - 0.18, 0.05, 2.0 - 0.18),
)


def append_box(
    positions: list[float],
    normals: list[float],
    uvs: list[float],
    indices: list[int],
    cx: float,
    cy: float,
    cz: float,
    sx: float,
    sy: float,
    sz: float,
) -> None:
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    faces = (
        # +X
        ((1, 0, 0), ((hx, hy, hz), (hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz))),
        # -X
        ((-1, 0, 0), ((-hx, hy, -hz), (-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz))),
        # +Y
        ((0, 1, 0), ((-hx, hy, -hz), (-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz))),
        # -Y
        ((0, -1, 0), ((-hx, -hy, hz), (-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz))),
        # +Z
        ((0, 0, 1), ((-hx, hy, hz), (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz))),
        # -Z
        ((0, 0, -1), ((hx, hy, -hz), (hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz))),
    )
    face_uvs = ((0.0, 1.0), (0.0, 0.0), (1.0, 0.0), (1.0, 1.0))
    for normal, verts in faces:
        base = len(positions) // 3
        for (vx, vy, vz), (u, v) in zip(verts, face_uvs):
            positions.extend((cx + vx, cy + vy, cz + vz))
            normals.extend(normal)
            uvs.extend((u, v))
        indices.extend((base, base + 1, base + 2, base, base + 2, base + 3))


def build_glb(path: Path) -> None:
    positions: list[float] = []
    normals: list[float] = []
    uvs: list[float] = []
    indices: list[int] = []

    for slab in OIL_SLABS:
        append_box(positions, normals, uvs, indices, *slab)

    pos_bytes = struct.pack(f"<{len(positions)}f", *positions)
    norm_bytes = struct.pack(f"<{len(normals)}f", *normals)
    uv_bytes = struct.pack(f"<{len(uvs)}f", *uvs)
    idx_bytes = struct.pack(f"<{len(indices)}H", *indices)

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    pos_off = 0
    norm_off = len(pos_bytes)
    uv_off = norm_off + len(norm_bytes)
    idx_off = uv_off + len(uv_bytes)
    bin_chunk = pad4(pos_bytes + norm_bytes + uv_bytes + idx_bytes)

    xs = positions[0::3]
    ys = positions[1::3]
    zs = positions[2::3]
    vcount = len(positions) // 3

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_oil_basins.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_oil_basins", "mesh": 0}],
        "meshes": [
            {
                "name": "burial_oil_basins",
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                        "indices": 3,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_chunk)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": pos_off, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": norm_off, "byteLength": len(norm_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": uv_off, "byteLength": len(uv_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": idx_off, "byteLength": len(idx_bytes), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": vcount,
                "type": "VEC3",
                "min": [min(xs), min(ys), min(zs)],
                "max": [max(xs), max(ys), max(zs)],
            },
            {"bufferView": 1, "componentType": 5126, "count": vcount, "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": vcount, "type": "VEC2"},
            {
                "bufferView": 3,
                "componentType": 5123,
                "count": len(indices),
                "type": "SCALAR",
                "min": [min(indices)],
                "max": [max(indices)],
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    rem = len(json_bytes) % 4
    if rem:
        json_bytes += b" " * (4 - rem)

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_chunk)
    header = struct.pack("<4sII", b"glTF", 2, total_len)
    chunk0 = struct.pack("<I4s", len(json_bytes), b"JSON") + json_bytes
    chunk1 = struct.pack("<I4s", len(bin_chunk), b"BIN\x00") + bin_chunk
    path.write_bytes(header + chunk0 + chunk1)


def build_albedo(path: Path) -> None:
    # Neutral white map so oilBasin material color (0x0e0a08) and liquidPool shader stay identical.
    img = Image.new("RGB", (16, 16), (255, 255, 255))
    img.save(path, format="WEBP", lossless=True, quality=100, method=6)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_glb(GLB_PATH)
    build_albedo(WEBP_PATH)
    print(f"Wrote {GLB_PATH} ({GLB_PATH.stat().st_size} B)")
    print(f"Wrote {WEBP_PATH} ({WEBP_PATH.stat().st_size} B)")


if __name__ == "__main__":
    main()
