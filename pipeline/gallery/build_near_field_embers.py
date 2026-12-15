#!/usr/bin/env python3
"""
Deterministic generator for Gallery Hall near-field embers GLB point cloud
(`public/assets/gallery/air/near_field_embers.glb`) for row `gallery.near-field-embers`.

Pure Python (stdlib only; zero bpy, zero external dependencies).
Matches the exact deterministic seeded distribution (`seed = 1922` from
`config/showcase.json`, `NEAR_EMBER_COUNT = 230`, `FLOOR_Y = -3.5`) previously
computed inline in `src/world/gallery/fire/litAir.ts`, exporting a single
glTF 2.0 POINTS primitive (`mode = 0`) with:
  - `POSITION`   (VEC3,   FLOAT32): world-space base position `(bx, by, bz)`
  - `_A_SPEED`   (SCALAR, FLOAT32): upward drift speed factor
  - `_A_PHASE`   (SCALAR, FLOAT32): initial cycle phase
  - `_A_SIZE`    (SCALAR, FLOAT32): point size scale
  - `_A_DRIFT_AMP` (SCALAR, FLOAT32): lateral sway amplitude
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path

SEED = 1922
NEAR_EMBER_COUNT = 230
FLOOR_Y = -3.5
ROOT = Path(__file__).resolve().parents[2]
OUT_GLB = ROOT / "public" / "assets" / "gallery" / "air" / "near_field_embers.glb"


def imul32(a: int, b: int) -> int:
    """Exact 32-bit signed integer multiplication matching JavaScript Math.imul."""
    v = ((a & 0xFFFFFFFF) * (b & 0xFFFFFFFF)) & 0xFFFFFFFF
    return v - 0x100000000 if v >= 0x80000000 else v


def i32(x: int) -> int:
    v = x & 0xFFFFFFFF
    return v - 0x100000000 if v >= 0x80000000 else v


def u32(x: int) -> int:
    return x & 0xFFFFFFFF


def hash01(a: int, b: int, c: int) -> float:
    """Exact match to hash01() in src/world/gallery/fire/flicker.ts."""
    h = i32(imul32(i32(a), 374761393) + imul32(i32(b), 668265263) + imul32(i32(c), 2147483647))
    h = imul32(h ^ (u32(h) >> 13), 1274126177)
    h = h ^ (u32(h) >> 16)
    return u32(h) / 4294967296.0


def build_points() -> tuple[list[float], list[float], list[float], list[float], list[float]]:
    positions: list[float] = []
    speeds: list[float] = []
    phases: list[float] = []
    sizes: list[float] = []
    drift_amps: list[float] = []

    for ei in range(NEAR_EMBER_COUNT):
        h0 = hash01(SEED, ei * 97 + 13, 101)
        h1 = hash01(SEED, ei * 97 + 29, 103)
        h2 = hash01(SEED, ei * 97 + 43, 107)
        h3 = hash01(SEED, ei * 97 + 61, 109)
        h4 = hash01(SEED, ei * 97 + 79, 113)
        bx = (h0 * 2.0 - 1.0) * 3.75
        by = FLOOR_Y + 0.08 + h1 * 1.20
        bz = -71.2 - math.pow(h2, 1.10) * 12.8
        speed = h3
        phase = h4
        size = 0.042 + 0.068 * hash01(SEED, ei * 53 + 7, 127)
        drift_amp = 0.14 + 0.24 * hash01(SEED, ei * 71 + 11, 131)

        positions.extend([bx, by, bz])
        speeds.append(speed)
        phases.append(phase)
        sizes.append(size)
        drift_amps.append(drift_amp)

    return positions, speeds, phases, sizes, drift_amps


def pack_glb(
    positions: list[float],
    speeds: list[float],
    phases: list[float],
    sizes: list[float],
    drift_amps: list[float],
) -> bytes:
    n = NEAR_EMBER_COUNT
    pos_bytes = struct.pack(f"<{n * 3}f", *positions)
    spd_bytes = struct.pack(f"<{n}f", *speeds)
    phs_bytes = struct.pack(f"<{n}f", *phases)
    siz_bytes = struct.pack(f"<{n}f", *sizes)
    drf_bytes = struct.pack(f"<{n}f", *drift_amps)

    chunks = [pos_bytes, spd_bytes, phs_bytes, siz_bytes, drf_bytes]
    offsets: list[int] = []
    cur = 0
    for c in chunks:
        offsets.append(cur)
        cur += len(c)
    bin_blob = b"".join(chunks)
    bin_pad = (4 - (len(bin_blob) % 4)) % 4
    bin_blob += b"\x00" * bin_pad

    xs = positions[0::3]
    ys = positions[1::3]
    zs = positions[2::3]
    pos_min = [float(min(xs)), float(min(ys)), float(min(zs))]
    pos_max = [float(max(xs)), float(max(ys)), float(max(zs))]

    gltf = {
        "asset": {
            "version": "2.0",
            "generator": "pipeline/gallery/build_near_field_embers.py",
        },
        "scene": 0,
        "scenes": [{"name": "GalleryNearFieldEmbers", "nodes": [0]}],
        "nodes": [{"name": "gallery_near_field_embers", "mesh": 0}],
        "meshes": [
            {
                "name": "gallery_near_field_embers",
                "primitives": [
                    {
                        "mode": 0,
                        "attributes": {
                            "POSITION": 0,
                            "_A_SPEED": 1,
                            "_A_PHASE": 2,
                            "_A_SIZE": 3,
                            "_A_DRIFT_AMP": 4,
                        },
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": len(spd_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": len(phs_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": len(siz_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[4], "byteLength": len(drf_bytes), "target": 34962},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": n,
                "type": "VEC3",
                "min": pos_min,
                "max": pos_max,
            },
            {
                "bufferView": 1,
                "componentType": 5126,
                "count": n,
                "type": "SCALAR",
                "min": [float(min(speeds))],
                "max": [float(max(speeds))],
            },
            {
                "bufferView": 2,
                "componentType": 5126,
                "count": n,
                "type": "SCALAR",
                "min": [float(min(phases))],
                "max": [float(max(phases))],
            },
            {
                "bufferView": 3,
                "componentType": 5126,
                "count": n,
                "type": "SCALAR",
                "min": [float(min(sizes))],
                "max": [float(max(sizes))],
            },
            {
                "bufferView": 4,
                "componentType": 5126,
                "count": n,
                "type": "SCALAR",
                "min": [float(min(drift_amps))],
                "max": [float(max(drift_amps))],
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_bytes += b" " * json_pad

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob
    return header + json_chunk + bin_chunk


def main() -> None:
    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    glb = pack_glb(*build_points())
    OUT_GLB.write_bytes(glb)
    digest = hashlib.sha256(glb).hexdigest()
    print(f"wrote {OUT_GLB.relative_to(ROOT)} ({len(glb)} bytes, sha256={digest})")


if __name__ == "__main__":
    main()
