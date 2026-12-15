#!/usr/bin/env python3
"""Deterministic pure-Python generator for Entry Ramp corner cobwebs (C1 ramp.cobwebs).

Generates public/assets/ramp/cobwebs.glb (KHR_mesh_quantization: INT16 positions,
INT8 normals, UINT16 UVs, UINT16 indices) with curved 3D catenary corner-draped
cobweb meshes tucked into the four upper wall-to-ceiling corbel corners of Area 3.
Reuses the existing hosted corner-anchored cobweb map
public/assets/pillars_treasury/hall_cobweb_albedo.png (UV corner anchor at (0, 1)).

Zero bpy, 100% deterministic (two-run byte-identical SHA-256).
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_GLB = ROOT / "public" / "assets" / "ramp" / "cobwebs.glb"

# Exact Area 3 Entry Ramp constants from src/world/ramp/spec.ts
RAMP_HALF_WIDTH = 2.25
RAMP_LENGTH = 28.0
RAMP_DROP_Y = 3.5
RAMP_TILT_X_DEG = -7.125
RAMP_TILT_X_RAD = math.radians(RAMP_TILT_X_DEG)
RAMP_SLOPE_COS = math.cos(abs(RAMP_TILT_X_RAD))
RAMP_SLOPE_SIN = math.sin(abs(RAMP_TILT_X_RAD))


def ramp_floor_y(z: float) -> float:
    return (z / RAMP_LENGTH) * RAMP_DROP_Y


def ramp_surface_point(x: float, z: float, normal_offset: float) -> tuple[float, float, float]:
    base_y = ramp_floor_y(z)
    return (
        x,
        base_y + normal_offset * RAMP_SLOPE_COS,
        z - normal_offset * RAMP_SLOPE_SIN,
    )


def euler_yxz_matrix(rx: float, ry: float, rz: float) -> tuple[tuple[float, float, float], ...]:
    """3x3 rotation matrix matching Three.js Euler(rx, ry, rz, 'YXZ')."""
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    # R = Ry * Rx * Rz
    return (
        (cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx),
        (cx * sz, cx * cz, -sx),
        (-sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx),
    )


def mat_mul_vec(m: tuple[tuple[float, float, float], ...], v: tuple[float, float, float]) -> tuple[float, float, float]:
    return (
        m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
        m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
        m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
    )


def build_curved_web_sheet(
    side: int,
    z_pos: float,
    width: float,
    height: float,
    seg_u: int,
    seg_v: int,
    sag_depth: float,
    yaw_offset: float,
    z_offset: float,
    positions: list[tuple[float, float, float]],
    normals: list[tuple[float, float, float]],
    uvs: list[tuple[float, float]],
    indices: list[int],
) -> None:
    """Append one curved 3D corner-anchored cobweb sheet to the merged buffers."""
    wx, wy, wz = ramp_surface_point(
        side * (RAMP_HALF_WIDTH - width * 0.48),
        z_pos + z_offset,
        4.18 - height * 0.48,
    )
    rot = euler_yxz_matrix(RAMP_TILT_X_RAD, -side * 0.10 + yaw_offset, 0.0)

    base_idx = len(positions)
    local_pts: list[list[tuple[float, float, float]]] = []

    for iv in range(seg_v + 1):
        v_frac = iv / seg_v  # 0 = bottom, 1 = top (ceiling)
        row: list[tuple[float, float, float]] = []
        for iu in range(seg_u + 1):
            u_frac = iu / seg_u  # 0 = -X, 1 = +X
            # Corner anchor is at (cx=0, cy=0) -> u=0 (left) or u=1 (right), v=1 (top)
            cx = u_frac if side == -1 else (1.0 - u_frac)
            cy = 1.0 - v_frac

            lx = (u_frac - 0.5) * width
            ly = (v_frac - 0.5) * height

            # Organic catenary belly sag away from the corner + gentle scalloped ripple
            r = math.hypot(cx, cy)
            corner_pin = math.sin(min(1.0, cx) * math.pi) * math.sin(min(1.0, cy) * math.pi)
            ripple = 0.012 * math.sin(cx * 5.2 + cy * 3.7) * min(1.0, r * 1.4)
            lz = sag_depth * corner_pin + ripple

            # Subtle downward gravity droop on the outer free corner
            ly -= 0.035 * (cx * cy) * height

            rx, ry, rz = mat_mul_vec(rot, (lx, ly, lz))
            row.append((wx + rx, wy + ry, wz + rz))
        local_pts.append(row)

    # Compute smooth vertex normals from grid neighbors
    for iv in range(seg_v + 1):
        v_frac = iv / seg_v
        for iu in range(seg_u + 1):
            u_frac = iu / seg_u
            p = local_pts[iv][iu]
            p_l = local_pts[iv][max(0, iu - 1)]
            p_r = local_pts[iv][min(seg_u, iu + 1)]
            p_d = local_pts[max(0, iv - 1)][iu]
            p_u = local_pts[min(seg_v, iv + 1)][iu]

            tu = (p_r[0] - p_l[0], p_r[1] - p_l[1], p_r[2] - p_l[2])
            tv = (p_u[0] - p_d[0], p_u[1] - p_d[1], p_u[2] - p_d[2])
            nx = tu[1] * tv[2] - tu[2] * tv[1]
            ny = tu[2] * tv[0] - tu[0] * tv[2]
            nz = tu[0] * tv[1] - tu[1] * tv[0]
            nlen = math.hypot(nx, ny, nz) or 1.0

            positions.append(p)
            normals.append((nx / nlen, ny / nlen, nz / nlen))
            # glTF V=0 is top of image; Three.js Texture flipY=true maps UV (0,1) to top-left corner.
            # When loaded via GLTFLoader, glTF flipY=false, so we store glTF V = 1 - threeV = 1 - v_frac
            # so UV (0, 0) in glTF == top-left corner of hall_cobweb_albedo.png!
            tex_u = u_frac if side == -1 else (1.0 - u_frac)
            tex_v = 1.0 - v_frac
            uvs.append((tex_u, tex_v))

    stride = seg_u + 1
    for iv in range(seg_v):
        for iu in range(seg_u):
            a = base_idx + iv * stride + iu
            b = a + 1
            c = a + stride
            d = c + 1
            indices.extend((a, b, d, a, d, c))


def pack_quantized_glb(
    positions: list[tuple[float, float, float]],
    normals: list[tuple[float, float, float]],
    uvs: list[tuple[float, float]],
    indices: list[int],
    out_path: Path,
) -> tuple[int, str]:
    """Write a KHR_mesh_quantization GLB (INT16 pos, INT8 norm, UINT16 uv, UINT16 idx)."""
    xs = [p[0] for p in positions]
    ys = [p[1] for p in positions]
    zs = [p[2] for p in positions]
    bmin = (min(xs), min(ys), min(zs))
    bmax = (max(xs), max(ys), max(zs))
    center = tuple((bmin[i] + bmax[i]) * 0.5 for i in range(3))
    half = tuple(max((bmax[i] - bmin[i]) * 0.5, 1e-6) for i in range(3))

    # Quantize positions to normalized INT16 [-32767, 32767] with node translation + scale
    pos_buf = bytearray()
    q_min = [32767, 32767, 32767]
    q_max = [-32767, -32767, -32767]
    for p in positions:
        q = [
            max(-32767, min(32767, round(((p[i] - center[i]) / half[i]) * 32767.0)))
            for i in range(3)
        ]
        for i in range(3):
            q_min[i] = min(q_min[i], q[i])
            q_max[i] = max(q_max[i], q[i])
        pos_buf.extend(struct.pack("<hhhh", q[0], q[1], q[2], 0))  # 8-byte aligned VEC3 SHORT

    norm_buf = bytearray()
    for n in normals:
        qn = [max(-127, min(127, round(n[i] * 127.0))) for i in range(3)]
        norm_buf.extend(struct.pack("<bbbb", qn[0], qn[1], qn[2], 0))  # 4-byte aligned VEC3 BYTE

    uv_buf = bytearray()
    for u, v in uvs:
        qu = max(0, min(65535, round(u * 65535.0)))
        qv = max(0, min(65535, round(v * 65535.0)))
        uv_buf.extend(struct.pack("<HH", qu, qv))

    idx_buf = bytearray()
    for idx in indices:
        idx_buf.extend(struct.pack("<H", idx))
    while len(idx_buf) % 4 != 0:
        idx_buf.append(0)

    def pad4(b: bytearray) -> bytes:
        rem = len(b) % 4
        if rem:
            b.extend(b"\x00" * (4 - rem))
        return bytes(b)

    b_pos = pad4(pos_buf)
    b_norm = pad4(norm_buf)
    b_uv = pad4(uv_buf)
    b_idx = pad4(idx_buf)

    off_pos = 0
    off_norm = off_pos + len(b_pos)
    off_uv = off_norm + len(b_norm)
    off_idx = off_uv + len(b_uv)
    bin_blob = b_pos + b_norm + b_uv + b_idx

    gltf = {
        "asset": {
            "version": "2.0",
            "generator": "Desert-Tomb-Expedition pipeline/ramp/build_cobwebs.py",
        },
        "extensionsUsed": ["KHR_mesh_quantization"],
        "extensionsRequired": ["KHR_mesh_quantization"],
        "scene": 0,
        "scenes": [{"name": "ramp_cobwebs_scene", "nodes": [0]}],
        "nodes": [
            {
                "name": "ramp_corner_cobwebs_merged",
                "mesh": 0,
                "translation": [round(center[0], 6), round(center[1], 6), round(center[2], 6)],
                "scale": [round(half[0], 6), round(half[1], 6), round(half[2], 6)],
            }
        ],
        "materials": [
            {
                "name": "ramp_cobwebs_mat",
                "doubleSided": True,
                "alphaMode": "BLEND",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [0.85, 0.76, 0.60, 0.55],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.95,
                },
            }
        ],
        "meshes": [
            {
                "name": "ramp_corner_cobwebs_merged",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 0,
                            "NORMAL": 1,
                            "TEXCOORD_0": 2,
                        },
                        "indices": 3,
                        "material": 0,
                    }
                ],
            }
        ],
        "bufferViews": [
            {"buffer": 0, "byteOffset": off_pos, "byteLength": len(b_pos), "byteStride": 8, "target": 34962},
            {"buffer": 0, "byteOffset": off_norm, "byteLength": len(b_norm), "byteStride": 4, "target": 34962},
            {"buffer": 0, "byteOffset": off_uv, "byteLength": len(b_uv), "byteStride": 4, "target": 34962},
            {"buffer": 0, "byteOffset": off_idx, "byteLength": len(b_idx), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5122,
                "normalized": True,
                "count": len(positions),
                "type": "VEC3",
                "min": [q_min[0] / 32767.0, q_min[1] / 32767.0, q_min[2] / 32767.0],
                "max": [q_max[0] / 32767.0, q_max[1] / 32767.0, q_max[2] / 32767.0],
            },
            {
                "bufferView": 1,
                "componentType": 5120,
                "normalized": True,
                "count": len(normals),
                "type": "VEC3",
            },
            {
                "bufferView": 2,
                "componentType": 5123,
                "normalized": True,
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
        "buffers": [{"byteLength": len(bin_blob)}],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":"), sort_keys=True).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    chunk_json = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    chunk_bin = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob

    out_path.parent.mkdir(parents=True, exist_ok=True)
    blob = header + chunk_json + chunk_bin
    out_path.write_bytes(blob)
    return len(blob), hashlib.sha256(blob).hexdigest()


def main(out_path: Path = OUT_GLB) -> None:
    placements = [
        {"side": -1, "z": -8.56, "w": 0.90, "h": 0.80, "sag": 0.085},
        {"side": -1, "z": -12.06, "w": 0.78, "h": 0.70, "sag": 0.070},
        {"side": 1, "z": -8.56, "w": 0.84, "h": 0.74, "sag": 0.075},
        {"side": 1, "z": -15.56, "w": 0.74, "h": 0.66, "sag": 0.065},
    ]

    positions: list[tuple[float, float, float]] = []
    normals: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []
    indices: list[int] = []

    for p in placements:
        # Primary curved corner-draped cobweb sheet (6x6 = 72 tris)
        build_curved_web_sheet(
            side=p["side"],
            z_pos=p["z"],
            width=p["w"],
            height=p["h"],
            seg_u=6,
            seg_v=6,
            sag_depth=p["sag"],
            yaw_offset=0.0,
            z_offset=0.0,
            positions=positions,
            normals=normals,
            uvs=uvs,
            indices=indices,
        )
        # Secondary angled gossamer back-veil for 3D corner depth (4x4 = 32 tris)
        build_curved_web_sheet(
            side=p["side"],
            z_pos=p["z"],
            width=p["w"] * 0.82,
            height=p["h"] * 0.84,
            seg_u=4,
            seg_v=4,
            sag_depth=p["sag"] * 0.65,
            yaw_offset=p["side"] * 0.24,
            z_offset=-0.06,
            positions=positions,
            normals=normals,
            uvs=uvs,
            indices=indices,
        )

    size_b, digest = pack_quantized_glb(positions, normals, uvs, indices, out_path)
    print(f"Wrote {out_path}: {size_b} B, {len(positions)} verts, {len(indices) // 3} tris, sha256={digest}")


if __name__ == "__main__":
    main()
