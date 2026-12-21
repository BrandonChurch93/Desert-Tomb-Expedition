#!/usr/bin/env python3
"""
Deterministic GLB builder for Area 2 (Tomb Front) falling sand streams (`front_sand_wisp_1`).

Replaces wide single-card oval plumes with 6 organically clustered, wind-swept, crossed 2-vane
falling sand trickles pouring off the rock-cut brow cornice lip (world y ~ 4.30..4.36, z ~ 0.80..0.88).
Each trickle offsets its two crossed vanes slightly to avoid a sharp center spine, curves naturally
in the desert breeze, and carries smooth RGBA vertex alpha (`COLOR_0`, VEC4) fading to 0 at both the
top lip and bottom dissolution tail so it reads as thin falling sand from every walkable position,
day and night, with zero oval card silhouettes or hard edges.

Reuses the existing shared Blender-rendered `public/assets/shared/falling_sand/curtain_rgba.png`
(`+0` draw calls, `+0` shader programs, `+0` new textures).

Outputs:
  - public/assets/front/sand_wisps.glb  (single merged mesh `front_sand_wisps`, 384 tris)

Deterministic: fixed geometry math, zero randomness, two-run sha256 identical.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path
from typing import List, Tuple

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_GLB = REPO_ROOT / "public" / "assets" / "front" / "sand_wisps.glb"

# 6 organically clustered falling-sand trickles along the brow cornice lip (world y ~ 4.32..4.36, z ~ 0.81..0.86)
# Mesh origin in geometry.ts is (baseX=0.0, baseY=4.68, baseZ=1.18), so local_y = world_y - 4.68, local_z = world_z - 1.18.
# (anchor_x, top_y_local, top_z_local, width, height, sway_phase, wind_drift_x, arc_z, alpha_scale)
STREAMS: Tuple[Tuple[float, float, float, float, float, float, float, float, float], ...] = (
    (-1.68, -0.34, -0.35, 0.145, 1.90, 0.4, 0.11, 0.10, 0.78),
    (-1.40, -0.33, -0.34, 0.085, 1.48, 1.9, 0.08, 0.08, 0.56),
    (-0.34, -0.32, -0.35, 0.155, 2.18, 2.7, 0.13, 0.12, 0.74),
    ( 0.60, -0.33, -0.35, 0.140, 2.02, 4.1, 0.12, 0.11, 0.76),
    ( 0.88, -0.34, -0.34, 0.090, 1.56, 5.2, 0.09, 0.09, 0.54),
    ( 1.72, -0.35, -0.35, 0.130, 1.72, 1.1, 0.10, 0.09, 0.66),
)

# Crossed 2-vane angles (radians around Y) so every stream has 3D thickness from all walkable angles
VANE_ANGLES: Tuple[float, float] = (-0.8203047484373349, 0.8203047484373349)  # +/- 47 deg

NX = 2  # horizontal quads per vane
NY = 8  # vertical quads per vane -> 6 * 2 * 2 * 8 * 2 = 384 tris total


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge0 == edge1:
        return 0.0
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def normalize3(x: float, y: float, z: float) -> Tuple[float, float, float]:
    n = math.sqrt(x * x + y * y + z * z)
    if n < 1e-9:
        return (0.0, 0.0, 1.0)
    return (x / n, y / n, z / n)


def build_streams() -> Tuple[
    List[Tuple[float, float, float]],
    List[Tuple[float, float, float]],
    List[Tuple[float, float]],
    List[Tuple[float, float, float, float]],
    List[int],
]:
    positions: List[Tuple[float, float, float]] = []
    normals: List[Tuple[float, float, float]] = []
    uvs: List[Tuple[float, float]] = []
    colors: List[Tuple[float, float, float, float]] = []
    indices: List[int] = []

    for ax, top_y, top_z, width, height, phase, wind_drift_x, arc_z, alpha_scale in STREAMS:
        for vane_idx, yaw in enumerate(VANE_ANGLES):
            base_idx = len(positions)
            cy = math.cos(yaw)
            sy = math.sin(yaw)
            vane_sign = -1.0 if vane_idx == 0 else 1.0
            vane_phase = phase + vane_idx * 1.15

            grid_pos: List[List[Tuple[float, float, float]]] = []
            for iy in range(NY + 1):
                # iy=0 -> bottom (t_fall=1), iy=NY -> top lip (t_fall=0)
                v = iy / NY
                t_fall = 1.0 - v

                # Pinched at brow lip, fanning softly into fine dispersed veil as sand falls
                width_scale = 0.62 + 1.05 * (t_fall ** 0.85)
                half_w = (width * 0.5) * width_scale

                # Offset the two crossed vanes gently so they form an intertwined soft veil with zero center spine
                vane_sep = vane_sign * 0.024 * (0.35 + 0.65 * t_fall)
                center_x = (
                    ax
                    + vane_sep
                    + wind_drift_x * (t_fall ** 1.35)
                    + math.sin(t_fall * math.pi * 1.35 + vane_phase) * 0.032 * t_fall
                )
                center_y = top_y - t_fall * height
                center_z = (
                    top_z
                    + arc_z * (1.0 - (1.0 - t_fall) ** 2)
                    + math.cos(t_fall * math.pi * 1.1 + vane_phase) * 0.015 * t_fall
                )

                row: List[Tuple[float, float, float]] = []
                for ix in range(NX + 1):
                    u = ix / NX
                    s = (u - 0.5) * 2.0  # [-1, 1]
                    lx = s * half_w
                    lz = (1.0 - s * s) * 0.010 * vane_sign
                    wx = center_x + lx * cy + lz * sy
                    wy = center_y
                    wz = center_z - lx * sy + lz * cy
                    row.append((wx, wy, wz))
                grid_pos.append(row)

            # Smooth vertex normals, UVs, and RGBA vertex alpha fade
            for iy in range(NY + 1):
                v = iy / NY
                t_fall = 1.0 - v
                # Smooth fade to 0 at top lip and long silky dissolve across lower half
                top_fade = smoothstep(0.0, 0.16, t_fall)
                bot_fade = smoothstep(1.0, 0.36, t_fall)
                alpha = top_fade * bot_fade * alpha_scale

                r = 1.00
                g = 0.96 - 0.03 * t_fall
                b = 0.88 - 0.04 * t_fall

                for ix in range(NX + 1):
                    u = ix / NX
                    p = grid_pos[iy][ix]
                    p_l = grid_pos[iy][max(0, ix - 1)]
                    p_r = grid_pos[iy][min(NX, ix + 1)]
                    p_d = grid_pos[max(0, iy - 1)][ix]
                    p_u = grid_pos[min(NY, iy + 1)][ix]

                    tx = (p_r[0] - p_l[0], p_r[1] - p_l[1], p_r[2] - p_l[2])
                    ty = (p_u[0] - p_d[0], p_u[1] - p_d[1], p_u[2] - p_d[2])
                    nx = tx[1] * ty[2] - tx[2] * ty[1]
                    ny = tx[2] * ty[0] - tx[0] * ty[2]
                    nz = tx[0] * ty[1] - tx[1] * ty[0]
                    nrm = normalize3(nx * 0.40, ny * 0.40 + 0.38, nz * 0.40 + 0.84)

                    positions.append(p)
                    normals.append(nrm)
                    v_uv = (1.0 - v) * (height / 1.75) + phase * 0.19 + vane_idx * 0.37
                    uvs.append((u, v_uv))
                    colors.append((r, g, b, alpha))

            stride = NX + 1
            for iy in range(NY):
                for ix in range(NX):
                    i0 = base_idx + iy * stride + ix
                    i1 = i0 + 1
                    i2 = i0 + stride
                    i3 = i2 + 1
                    indices.extend([i0, i1, i3, i0, i3, i2])

    return positions, normals, uvs, colors, indices


def write_glb(
    out_path: Path,
    positions: List[Tuple[float, float, float]],
    normals: List[Tuple[float, float, float]],
    uvs: List[Tuple[float, float]],
    colors: List[Tuple[float, float, float, float]],
    indices: List[int],
) -> None:
    pos_bytes = b"".join(struct.pack("<3f", *p) for p in positions)
    nrm_bytes = b"".join(struct.pack("<3f", *n) for n in normals)
    uv_bytes = b"".join(struct.pack("<2f", *t) for t in uvs)
    col_bytes = b"".join(struct.pack("<4f", *c) for c in colors)
    idx_bytes = b"".join(struct.pack("<H", i) for i in indices)

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    pos_off = 0
    nrm_off = len(pad4(pos_bytes))
    uv_off = nrm_off + len(pad4(nrm_bytes))
    col_off = uv_off + len(pad4(uv_bytes))
    idx_off = col_off + len(pad4(col_bytes))
    bin_blob = (
        pad4(pos_bytes)
        + pad4(nrm_bytes)
        + pad4(uv_bytes)
        + pad4(col_bytes)
        + pad4(idx_bytes)
    )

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
                            "COLOR_0": 3,
                        },
                        "indices": 4,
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
            {"buffer": 0, "byteOffset": col_off, "byteLength": len(col_bytes), "target": 34962},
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
                "componentType": 5126,
                "count": len(colors),
                "type": "VEC4",
            },
            {
                "bufferView": 4,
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
    positions, normals, uvs, colors, indices = build_streams()
    write_glb(OUT_GLB, positions, normals, uvs, colors, indices)
    data = OUT_GLB.read_bytes()
    sha = hashlib.sha256(data).hexdigest()
    print(
        f"wrote {OUT_GLB.relative_to(REPO_ROOT)} | {len(data)} B | "
        f"{len(positions)} verts | {len(indices) // 3} tris | sha256={sha}"
    )


if __name__ == "__main__":
    main()
