#!/usr/bin/env python3
"""Deterministic builder for `escape.debris-sparks` (Area 9 airborne debris sparks).

Produces:
  - public/assets/escape/debris_spark.glb (billboard card matching createSoftMoteGeometry(0.032))
  - public/assets/escape/maps/debris_spark_albedo.webp (128x128 lossless RGBA warm ember spark sprite)

Zero bpy dependency; byte-identical across runs.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import struct
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
GLB_PATH = REPO_ROOT / "public/assets/escape/debris_spark.glb"
MAP_PATH = REPO_ROOT / "public/assets/escape/maps/debris_spark_albedo.webp"

# Matches createSoftMoteGeometry(0.032) in src/world/shared/softMotes.ts:
# size = 0.032 * 2 * SOFT_MOTE_SPREAD (2.4) = 0.1536, half = 0.0768.
SPARK_RADIUS = 0.032
SOFT_MOTE_SPREAD = 2.4
HALF_SIZE = SPARK_RADIUS * SOFT_MOTE_SPREAD  # 0.0768


def build_glb(out_path: Path) -> bytes:
    h = HALF_SIZE
    # Matches Three.js PlaneGeometry(size, size) vertex positions, normals, UVs, and winding:
    # (-h, +h, 0), (+h, +h, 0), (-h, -h, 0), (+h, -h, 0)
    positions = [
        (-h,  h, 0.0),
        ( h,  h, 0.0),
        (-h, -h, 0.0),
        ( h, -h, 0.0),
    ]
    normals = [
        (0.0, 0.0, 1.0),
        (0.0, 0.0, 1.0),
        (0.0, 0.0, 1.0),
        (0.0, 0.0, 1.0),
    ]
    uvs = [
        (0.0, 1.0),
        (1.0, 1.0),
        (0.0, 0.0),
        (1.0, 0.0),
    ]
    indices = [0, 2, 1, 2, 3, 1]

    pos_bytes = b"".join(struct.pack("<3f", *p) for p in positions)
    nrm_bytes = b"".join(struct.pack("<3f", *n) for n in normals)
    uv_bytes = b"".join(struct.pack("<2f", *u) for u in uvs)
    idx_bytes = b"".join(struct.pack("<H", i) for i in indices)

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    bin_chunks = []
    offsets = {}
    cursor = 0
    for key, raw in [("pos", pos_bytes), ("nrm", nrm_bytes), ("uv", uv_bytes), ("idx", idx_bytes)]:
        offsets[key] = (cursor, len(raw))
        padded = pad4(raw)
        bin_chunks.append(padded)
        cursor += len(padded)
    bin_blob = b"".join(bin_chunks)

    gltf = {
        "asset": {
            "version": "2.0",
            "generator": "pipeline/escape/build_debris_sparks.py",
        },
        "scene": 0,
        "scenes": [{"name": "EscapeDebrisSparks", "nodes": [0]}],
        "nodes": [{"name": "escape_debris_spark_card", "mesh": 0}],
        "meshes": [
            {
                "name": "escape_debris_spark_card",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 0,
                            "NORMAL": 1,
                            "TEXCOORD_0": 2,
                        },
                        "indices": 3,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets["pos"][0], "byteLength": offsets["pos"][1], "target": 34962},
            {"buffer": 0, "byteOffset": offsets["nrm"][0], "byteLength": offsets["nrm"][1], "target": 34962},
            {"buffer": 0, "byteOffset": offsets["uv"][0], "byteLength": offsets["uv"][1], "target": 34962},
            {"buffer": 0, "byteOffset": offsets["idx"][0], "byteLength": offsets["idx"][1], "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": 4,
                "type": "VEC3",
                "min": [-h, -h, 0.0],
                "max": [h, h, 0.0],
            },
            {
                "bufferView": 1,
                "componentType": 5126,
                "count": 4,
                "type": "VEC3",
                "min": [0.0, 0.0, 1.0],
                "max": [0.0, 0.0, 1.0],
            },
            {
                "bufferView": 2,
                "componentType": 5126,
                "count": 4,
                "type": "VEC2",
                "min": [0.0, 0.0],
                "max": [1.0, 1.0],
            },
            {
                "bufferView": 3,
                "componentType": 5123,
                "count": 6,
                "type": "SCALAR",
                "min": [0],
                "max": [3],
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":"), sort_keys=False).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_length = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_length)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob
    glb = header + json_chunk + bin_chunk

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(glb)
    return glb


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def build_spark_map(out_path: Path, size: int = 128) -> bytes:
    """Paints a deterministic 128x128 warm ember-spark sprite (lossless RGBA WebP).

    Keeps the incandescent core at full white (255,255,255,255) so softenMoteMaterial's
    0xffc66e tint and Gaussian falloff preserve the judged Escape spark brightness, while
    warming the outer halo into soft ember amber and tapering alpha cleanly to 0 before the edge.
    """
    img = Image.new("RGBA", (size, size))
    px = img.load()
    half = (size - 1) * 0.5

    for y in range(size):
        ny = (y - half) / half
        for x in range(size):
            nx = (x - half) / half
            r = math.hypot(nx, ny)
            ang = math.atan2(ny, nx)

            # Subtle deterministic angular ember micro-texture in the mid-halo
            shimmer = 0.04 * math.sin(ang * 5.0 + 0.7) + 0.025 * math.cos(ang * 9.0 - 1.1)
            eff_r = max(0.0, r + shimmer * smoothstep(0.25, 0.75, r))

            # Color stays pure white in the incandescent core (r <= 0.35), then warms to golden amber
            halo_t = smoothstep(0.32, 0.92, eff_r)
            cr = 255
            cg = int(round(255.0 - 20.0 * halo_t))
            cb = int(round(255.0 - 58.0 * halo_t))

            # Alpha stays 1.0 across the core & inner halo, tapering smoothly to 0 before edge
            alpha_f = 1.0 - smoothstep(0.70, 0.98, eff_r)
            ca = int(round(255.0 * max(0.0, min(1.0, alpha_f))))

            px[x, y] = (cr, cg, cb, ca)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path, format="WEBP", lossless=True, quality=100, method=6)
    return out_path.read_bytes()


def main() -> None:
    glb = build_glb(GLB_PATH)
    wmap = build_spark_map(MAP_PATH)
    print(f"Wrote {GLB_PATH.relative_to(REPO_ROOT)}: {len(glb)} B  sha256={hashlib.sha256(glb).hexdigest()}")
    print(f"Wrote {MAP_PATH.relative_to(REPO_ROOT)}: {len(wmap)} B  sha256={hashlib.sha256(wmap).hexdigest()}")


if __name__ == "__main__":
    main()
