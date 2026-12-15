#!/usr/bin/env python3
"""
Deterministic GLB builder for Area 2 (Tomb Front) falling sand curtain wisps (`front_sand_wisp_1`).

Replaces the 4 flat code-built PlaneGeometry cards in `src/world/front/geometry.ts` with sculpted,
gently S-curved and wind-cupped falling sand ribbons matching the 4 S02 sunlit plume lanes off the
cliff lip. Reuses the existing shared Blender-rendered `public/assets/shared/falling_sand/` maps
(`+0` draw calls, `+0` shader programs, `+0` new textures).

Outputs:
  - public/assets/front/sand_wisps.glb  (single merged mesh `front_sand_wisps`, 144 tris)

Deterministic: fixed geometry math, zero randomness, two-run sha256 identical.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import struct
from pathlib import Path
from typing import List, Tuple

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_GLB = REPO_ROOT / "public" / "assets" / "front" / "sand_wisps.glb"

# 4 sunlit falling-sand plume lanes matching S02 / geometry.ts anchor positions:
# (anchor_x, anchor_y, anchor_z, tilt_z_rad, width, height, sway_phase, cup_depth)
LANES: Tuple[Tuple[float, float, float, float, float, float, float, float], ...] = (
    (-1.34, 0.06, 0.12, 0.16, 0.64, 2.58, 0.3, 0.095),
    (-0.40, 0.29, 0.00, 0.06, 0.62, 2.55, 1.7, 0.085),
    (0.55, 0.32, -0.04, -0.05, 0.63, 2.56, 3.1, 0.090),
    (1.28, 0.11, 0.06, -0.10, 0.64, 2.54, 4.4, 0.095),
)

NX = 3  # horizontal quads per ribbon
NY = 6  # vertical quads per ribbon -> 4 * 3 * 6 * 2 = 144 tris total


def normalize3(x: float, y: float, z: float) -> Tuple[float, float, float]:
    n = math.sqrt(x * x + y * y + z * z)
    if n < 1e-9:
        return (0.0, 0.0, 1.0)
    return (x / n, y / n, z / n)


def build_ribbons() -> Tuple[List[Tuple[float, float, float]], List[Tuple[float, float, float]], List[Tuple[float, float]], List[int]]:
    positions: List[Tuple[float, float, float]] = []
    normals: List[Tuple[float, float, float]] = []
    uvs: List[Tuple[float, float]] = []
    indices: List[int] = []

    for ax, ay, az, tilt_z, width, height, phase, cup_depth in LANES:
        base_idx = len(positions)
        ct = math.cos(tilt_z)
        st = math.sin(tilt_z)

        # Build (NY+1) x (NX+1) curved grid
        grid_pos: List[List[Tuple[float, float, float]]] = []
        for iy in range(NY + 1):
            v = iy / NY  # 0 = bottom, 1 = top (cliff lip)
            # Taper gently narrower at the cliff lip (v=1), billow slightly wider as sand disperses downward (v=0)
            width_scale = 1.14 - 0.30 * (v ** 1.25)
            # Gentle wind-driven horizontal S-drift and forward/back S-wave along fall
            s_drift_x = math.sin(v * math.pi * 1.35 + phase) * 0.055 * (1.0 - 0.45 * v)
            s_wave_z = math.sin(v * math.pi * 1.10 + phase * 0.7) * 0.075 * (1.0 - 0.35 * v)
            local_y = (v - 0.5) * height

            row: List[Tuple[float, float, float]] = []
            for ix in range(NX + 1):
                u = ix / NX
                # Across-ribbon signed coordinate in [-1, 1]
                s = (u - 0.5) * 2.0
                local_x = s * (width * 0.5) * width_scale + s_drift_x
                # Parabolic cupping in Z so each plume has soft 3D volume instead of a flat card
                cup_z = (1.0 - s * s) * cup_depth * (0.65 + 0.35 * math.sin(v * math.pi))
                local_z = s_wave_z + cup_z

                # Apply lane Z-tilt and anchor offset
                wx = ax + local_x * ct - local_y * st
                wy = ay + local_x * st + local_y * ct
                wz = az + local_z
                row.append((wx, wy, wz))
            grid_pos.append(row)

        # Compute smooth vertex normals from finite differences on the grid
        for iy in range(NY + 1):
            v = iy / NY
            for ix in range(NX + 1):
                u = ix / NX
                p = grid_pos[iy][ix]
                p_l = grid_pos[iy][max(0, ix - 1)]
                p_r = grid_pos[iy][min(NX, ix + 1)]
                p_d = grid_pos[max(0, iy - 1)][ix]
                p_u = grid_pos[min(NY, iy + 1)][ix]

                tx = (p_r[0] - p_l[0], p_r[1] - p_l[1], p_r[2] - p_l[2])
                ty = (p_u[0] - p_d[0], p_u[1] - p_d[1], p_u[2] - p_d[2])
                # Cross product tx x ty -> +Z facing camera
                nx = tx[1] * ty[2] - tx[2] * ty[1]
                ny = tx[2] * ty[0] - tx[0] * ty[2]
                nz = tx[0] * ty[1] - tx[1] * ty[0]
                positions.append(p)
                normals.append(normalize3(nx, ny, nz))
                # GLTF V=0 is top, V=1 is bottom; flip V so Three.js flipY=false matches PlaneGeometry UV orientation
                uvs.append((u, 1.0 - v))

        stride = NX + 1
        for iy in range(NY):
            for ix in range(NX):
                i0 = base_idx + iy * stride + ix
                i1 = i0 + 1
                i2 = i0 + stride
                i3 = i2 + 1
                indices.extend([i0, i1, i3, i0, i3, i2])

    return positions, normals, uvs, indices


def write_glb(
    out_path: Path,
    positions: List[Tuple[float, float, float]],
    normals: List[Tuple[float, float, float]],
    uvs: List[Tuple[float, float]],
    indices: List[int],
) -> None:
    pos_bytes = b"".join(struct.pack("<3f", *p) for p in positions)
    nrm_bytes = b"".join(struct.pack("<3f", *n) for n in normals)
    uv_bytes = b"".join(struct.pack("<2f", *t) for t in uvs)
    idx_bytes = b"".join(struct.pack("<H", i) for i in indices)

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    pos_off = 0
    nrm_off = len(pad4(pos_bytes))
    uv_off = nrm_off + len(pad4(nrm_bytes))
    idx_off = uv_off + len(pad4(uv_bytes))
    bin_blob = pad4(pos_bytes) + pad4(nrm_bytes) + pad4(uv_bytes) + pad4(idx_bytes)

    xs = [p[0] for p in positions]
    ys = [p[1] for p in positions]
    zs = [p[2] for p in positions]

    gltf = {
        "asset": {
            "version": "2.0",
            "generator": "pipeline/blender/front/build_sand_wisps.py",
        },
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "front_sand_wisps", "mesh": 0}],
        "meshes": [
            {
                "name": "front_sand_wisps",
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
            {"buffer": 0, "byteOffset": pos_off, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": nrm_off, "byteLength": len(nrm_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": uv_off, "byteLength": len(uv_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": idx_off, "byteLength": len(idx_bytes), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(positions),
                "type": "VEC3",
                "min": [min(xs), min(ys), min(zs)],
                "max": [max(xs), max(ys), max(zs)],
            },
            {
                "bufferView": 1,
                "componentType": 5126,
                "count": len(normals),
                "type": "VEC3",
            },
            {
                "bufferView": 2,
                "componentType": 5126,
                "count": len(uvs),
                "type": "VEC2",
            },
            {
                "bufferView": 3,
                "componentType": 5123,
                "count": len(indices),
                "type": "SCALAR",
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<4sII", b"glTF", 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(header + json_chunk + bin_chunk)


def main() -> None:
    positions, normals, uvs, indices = build_ribbons()
    write_glb(OUT_GLB, positions, normals, uvs, indices)
    data = OUT_GLB.read_bytes()
    sha = hashlib.sha256(data).hexdigest()
    print(
        f"wrote {OUT_GLB.relative_to(REPO_ROOT)} | {len(data)} B | "
        f"{len(positions)} verts | {len(indices) // 3} tris | sha256={sha}"
    )


if __name__ == "__main__":
    main()
