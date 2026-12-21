#!/usr/bin/env python3
"""Deterministic builder for Area 8 Burial Chamber cornice sand-vent trickles (burial.sand-vents-trickle).

Outputs:
  - public/assets/burial/chamber/burial_sand_vents_trickle.glb   (8 tapered open-ended cones along both Burial walls)
  - public/assets/burial/chamber/burial_sand_vents_trickle.webp  (128x256 lossless RGBA backlit falling-sand veil map)

Replaces the 8 procedural ConeGeometry cones + onBeforeCompile shader in src/world/burial/geometry.ts
and materials.ts at runtime (-1 live shader program, +0 B first download).
Two-run SHA-256 identical. Zero bpy.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "burial" / "chamber"
GLB_PATH = OUT_DIR / "burial_sand_vents_trickle.glb"
WEBP_PATH = OUT_DIR / "burial_sand_vents_trickle.webp"

VENT_ZS = (-106.1, -107.85, -109.6, -111.35)
VENT_X = 3.0
CENTER_Y = -1.92
HEIGHT = 2.8
RADIUS_BOT = 0.06
RADIUS_TOP = 0.004
RADIAL_SEGS = 8
HEIGHT_SEGS = 6

TEX_W = 128
TEX_H = 256


def build_sand_vents_webp(path: Path) -> None:
    """Bake 128x256 lossless RGBA falling-sand veil map matching materials.ts sandVentTrickle."""
    u = (np.arange(TEX_W, dtype=np.float64) + 0.5) / TEX_W
    # v=0 at bottom of cone (y=-3.32), v=1 at top of cone (y=-0.52); flipY=false puts row 0 at v=0
    v = (np.arange(TEX_H, dtype=np.float64) + 0.5) / TEX_H
    uu = u[None, :]
    vv = v[:, None]

    y = (CENTER_Y - HEIGHT * 0.5) + vv * HEIGHT
    s_top = np.clip((-0.52 - y) * 1.8868, 0.0, 1.0)
    s_bot = np.clip((y + 3.32) * 1.2987, 0.0, 1.0)

    # Seamless periodic streaks & fine vertical sand grain in u
    streak_phase = (uu * 6.0 + vv * 5.0) % 1.0
    s_streak = 0.45 + 0.55 * np.abs(streak_phase * 2.0 - 1.0)
    grain_phase = (vv * 72.0 - uu * 4.0) % 1.0
    s_grain = 0.55 + 0.45 * np.abs(grain_phase * 2.0 - 1.0)

    # Subtle warm backlit sandstone variation around 0xd4b584 (212, 181, 132)
    luma_var = 0.92 + 0.08 * s_streak
    r = np.clip(np.rint(212.0 * luma_var), 0, 255).astype(np.uint8)
    g = np.clip(np.rint(181.0 * luma_var), 0, 255).astype(np.uint8)
    b = np.clip(np.rint(132.0 * luma_var), 0, 255).astype(np.uint8)

    alpha = np.clip(s_top * s_bot * s_streak * s_grain * 0.72, 0.0, 1.0)
    a = np.clip(np.rint(alpha * 255.0), 0, 255).astype(np.uint8)

    rgba = np.zeros((TEX_H, TEX_W, 4), dtype=np.uint8)
    rgba[..., 0] = r
    rgba[..., 1] = g
    rgba[..., 2] = b
    rgba[..., 3] = a

    img = Image.fromarray(rgba, mode="RGBA")
    img.save(path, format="WEBP", lossless=True, quality=100, method=6)


def build_sand_vents_glb(path: Path) -> None:
    """Write deterministic GLB containing all 8 tapered open-ended sand-vent cones."""
    positions: list[tuple[float, float, float]] = []
    normals: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []
    indices: list[int] = []

    y_bot = CENTER_Y - HEIGHT * 0.5
    slope = (RADIUS_BOT - RADIUS_TOP) / HEIGHT
    n_len = math.hypot(1.0, slope)
    nr = 1.0 / n_len
    ny = slope / n_len

    for side in (-1.0, 1.0):
        cx = side * VENT_X
        for vz in VENT_ZS:
            base_idx = len(positions)
            for iy in range(HEIGHT_SEGS + 1):
                v = iy / HEIGHT_SEGS
                y = y_bot + v * HEIGHT
                rad = RADIUS_BOT + (RADIUS_TOP - RADIUS_BOT) * v
                for ix in range(RADIAL_SEGS + 1):
                    u = ix / RADIAL_SEGS
                    ang = u * 2.0 * math.pi
                    ca = math.cos(ang)
                    sa = math.sin(ang)
                    positions.append((cx + rad * ca, y, vz + rad * sa))
                    normals.append((nr * ca, ny, nr * sa))
                    uvs.append((u, v))

            stride = RADIAL_SEGS + 1
            for iy in range(HEIGHT_SEGS):
                for ix in range(RADIAL_SEGS):
                    a = base_idx + iy * stride + ix
                    b = a + 1
                    c = a + stride
                    d = c + 1
                    indices.extend((a, b, c, b, d, c))

    pos_bytes = b"".join(struct.pack("<3f", *p) for p in positions)
    nrm_bytes = b"".join(struct.pack("<3f", *n) for n in normals)
    uv_bytes = b"".join(struct.pack("<2f", *t) for t in uvs)
    idx_bytes = b"".join(struct.pack("<H", i) for i in indices)

    xs = [p[0] for p in positions]
    ys = [p[1] for p in positions]
    zs = [p[2] for p in positions]
    pos_minmax = ([min(xs), min(ys), min(zs)], [max(xs), max(ys), max(zs)])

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

    pos_acc = add_chunk(pos_bytes, 34962, 5126, len(positions), "VEC3", pos_minmax)
    nrm_acc = add_chunk(nrm_bytes, 34962, 5126, len(normals), "VEC3")
    uv_acc = add_chunk(uv_bytes, 34962, 5126, len(uvs), "VEC2")
    idx_acc = add_chunk(idx_bytes, 34963, 5123, len(indices), "SCALAR")

    while len(buf) % 4 != 0:
        buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_sand_vents.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_sand_vents_trickle", "mesh": 0}],
        "meshes": [
            {
                "name": "burial_sand_vents_trickle",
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
                "name": "burial_sand_vents_trickle_mat",
                "pbrMetallicRoughness": {"baseColorFactor": [1.0, 1.0, 1.0, 1.0], "metallicFactor": 0.0, "roughnessFactor": 0.96},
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
    build_sand_vents_glb(GLB_PATH)
    build_sand_vents_webp(WEBP_PATH)
    for p in (GLB_PATH, WEBP_PATH):
        data = p.read_bytes()
        print(f"{p.name}: {len(data)} B sha256={hashlib.sha256(data).hexdigest()}")


if __name__ == "__main__":
    main()
