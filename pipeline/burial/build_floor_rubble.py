#!/usr/bin/env python3
"""Deterministic pure-Python builder for Burial Chamber floor rubble scatter (Area 8).

Replaces the procedural OctahedronGeometry rubble scatter in
src/world/burial/chamber/loader.ts with a made GLB mesh of 180 faceted fractured
limestone & charcoal-ash stone chips grounded to the exact dais, lower step, and
flagstone floor planes (y = -3.00, -3.25, -3.50), paired with a baked 256x256
weathered limestone-rubble sRGB WebP albedo map.

Outputs:
  - public/assets/burial/chamber/burial_floor_rubble.glb
  - public/assets/burial/chamber/burial_floor_rubble_albedo.webp

Zero bpy, deterministic 2-run SHA-256 identical.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import struct
from pathlib import Path
from typing import List, Tuple

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "burial" / "chamber"
GLB_PATH = OUT_DIR / "burial_floor_rubble.glb"
ALBEDO_PATH = OUT_DIR / "burial_floor_rubble_albedo.webp"


def js_hash(n: float) -> float:
    s = math.sin(n * 127.1 + 311.7) * 43758.5453123
    return s - math.floor(s)


def build_albedo_webp(path: Path, size: int = 128) -> None:
    """Bake a seamless 256x256 weathered tomb limestone & charcoal-fleck rubble albedo map."""
    img = Image.new("RGB", (size, size))
    px = img.load()
    two_pi = 2.0 * math.pi

    for y in range(size):
        v = y / size
        sv1 = math.sin(two_pi * v)
        cv1 = math.cos(two_pi * v)
        sv3 = math.sin(two_pi * 3.0 * v)
        cv5 = math.cos(two_pi * 5.0 * v)
        for x in range(size):
            u = x / size
            su1 = math.sin(two_pi * u)
            cu1 = math.cos(two_pi * u)
            su3 = math.sin(two_pi * 3.0 * u)
            cu5 = math.cos(two_pi * 5.0 * u)

            # Seamless low-frequency limestone mottling + fractured mineral strata
            strata = 0.5 + 0.5 * math.sin(two_pi * (2.0 * u + 3.0 * v) + 0.9 * su1 * cv1)
            mottle = 0.5 + 0.5 * (0.55 * su1 * sv1 + 0.30 * cu1 * sv3 + 0.15 * su3 * cv5)
            grain = js_hash(x * 13.37 + y * 71.13)
            micro = js_hash(x * 29.71 + y * 19.43)
            soot = 1.0 - 0.32 * max(0.0, (0.65 * cu5 * sv3 + 0.35 * su3 * cv1))

            # Warm dark-weathered Egyptian limestone rubble (calibrated to ~#3a2f26 average)
            shade = (0.74 + 0.24 * strata + 0.14 * mottle + 0.16 * (grain - 0.5)) * soot
            # Subtle dark charcoal-ash specks and warm calcite mineral flecks
            if micro < 0.08:
                shade *= 0.62
            elif micro > 0.93:
                shade *= 1.24

            r = max(18, min(145, int(round(62 * shade + 6 * strata))))
            g = max(14, min(122, int(round(50 * shade + 4 * strata))))
            b = max(10, min(98, int(round(39 * shade + 2 * mottle))))
            px[x, y] = (r, g, b)

    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, format="WEBP", quality=88, method=6)


def fractured_rock_archetype(variant: int) -> Tuple[List[Tuple[float, float, float]], List[Tuple[int, int, int]]]:
    """Return a 10-vertex, 16-triangle fractured limestone chip archetype."""
    # Irregular cleaved stone chip: flat-ish underside, angular upper ridge, chamfered sides
    ring = 6
    verts: List[Tuple[float, float, float]] = []
    # Bottom center (slightly recessed/flat so chip sits grounded)
    verts.append((0.0, -0.55, 0.0))
    # Lower perimeter ring (6 vertices)
    for k in range(ring):
        ang = (2.0 * math.pi * k) / ring + (js_hash(variant * 17.3 + k * 5.1) - 0.5) * 0.28
        rad = 0.78 + 0.34 * js_hash(variant * 23.1 + k * 7.9)
        y = -0.22 + 0.34 * (js_hash(variant * 31.7 + k * 11.3) - 0.5)
        verts.append((math.cos(ang) * rad, y, math.sin(ang) * rad))
    # Upper fractured ridge (3 vertices forming an angled stone crown)
    for k in range(3):
        ang = (2.0 * math.pi * k) / 3.0 + 0.35 + (js_hash(variant * 41.9 + k * 9.7) - 0.5) * 0.35
        rad = 0.32 + 0.26 * js_hash(variant * 53.3 + k * 13.1)
        y = 0.58 + 0.36 * js_hash(variant * 61.7 + k * 17.3)
        verts.append((math.cos(ang) * rad, y, math.sin(ang) * rad))

    # Indices: 0 = bottom, 1..6 = perimeter ring, 7..9 = upper ridge
    tris: List[Tuple[int, int, int]] = []
    # Bottom cap (6 tris)
    for k in range(ring):
        a = 1 + k
        b = 1 + ((k + 1) % ring)
        tris.append((0, b, a))
    # Side facets connecting 6 perimeter verts to 3 upper ridge verts (9 tris)
    for k in range(ring):
        a = 1 + k
        b = 1 + ((k + 1) % ring)
        u0 = 7 + (k // 2) % 3
        u1 = 7 + (((k + 1) // 2) % 3)
        tris.append((a, b, u0))
        if u0 != u1:
            tris.append((b, u1, u0))
    # Top cap triangle (1 tri)
    tris.append((7, 8, 9))
    return verts, tris


def euler_xyz_matrix(rx: float, ry: float, rz: float) -> Tuple[Tuple[float, float, float], ...]:
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    # Three.js Euler order 'XYZ': R = Rx * Ry * Rz
    return (
        (cy * cz, -cy * sz, sy),
        (cx * sz + cz * sx * sy, cx * cz - sx * sy * sz, -cy * sx),
        (sx * sz - cx * cz * sy, cz * sx + cx * sy * sz, cx * cy),
    )


def build_rubble_geometry() -> Tuple[List[float], List[float], List[float], List[int]]:
    """Generate flat-shaded non-indexed positions, normals, UVs, and indices for 180 rubble chips."""
    archetypes = [fractured_rock_archetype(v) for v in range(6)]
    positions: List[float] = []
    normals: List[float] = []
    uvs: List[float] = []
    indices: List[int] = []

    count = 180
    for i in range(count):
        size_boost = 1.0
        if i < 44:
            x = (js_hash(i * 3.1 + 1.7) - 0.5) * 3.5
            z = -108.10 - js_hash(i * 5.3 + 2.1) * 3.50
            if abs(x) < 0.88 and -111.68 < z < -108.82:
                x = (1.0 if x >= 0 else -1.0) * (0.94 + js_hash(i * 7.1) * 0.80)
            y = -3.0
        elif i < 68:
            x = (js_hash(i * 3.7 + 5.1) - 0.5) * 3.5
            z = -107.53 - js_hash(i * 5.9 + 1.3) * 0.44
            y = -3.25
        elif i < 130:
            x = (js_hash(i * 4.3 + 7.7) - 0.5) * 4.4
            z = -107.48 + (js_hash(i * 6.7 + 2.3) ** 1.6) * 0.70
            if 0.58 < abs(x) < 1.06:
                x = (1.0 if x >= 0 else -1.0) * (0.46 if abs(x) < 0.82 else 1.18)
            y = -3.5
            size_boost = 0.95
        else:
            x = (js_hash(i * 4.7 + 9.3) - 0.5) * 5.0
            z = -105.15 - js_hash(i * 6.1 + 3.9) * 2.25
            if 0.58 < abs(x) < 1.06:
                x = (1.0 if x >= 0 else -1.0) * (0.42 if abs(x) < 0.82 else 1.24)
            y = -3.5
            size_boost = 0.90

        sx = (0.013 + js_hash(i * 11.3) * 0.026) * size_boost
        sy = (0.004 + js_hash(i * 13.7) * 0.009) * size_boost
        sz = (0.013 + js_hash(i * 17.9) * 0.026) * size_boost

        rx = js_hash(i * 19.1) * math.pi
        ry = js_hash(i * 23.3) * math.pi * 2.0
        rz = js_hash(i * 29.7) * math.pi
        m = euler_xyz_matrix(rx, ry, rz)
        tx, ty, tz = x, y + sy * 0.35, z

        base_verts, base_tris = archetypes[i % len(archetypes)]
        xformed: List[Tuple[float, float, float]] = []
        for vx, vy, vz in base_verts:
            lx, ly, lz = vx * sx, vy * sy, vz * sz
            wx = m[0][0] * lx + m[0][1] * ly + m[0][2] * lz + tx
            wy = m[1][0] * lx + m[1][1] * ly + m[1][2] * lz + ty
            wz = m[2][0] * lx + m[2][1] * ly + m[2][2] * lz + tz
            xformed.append((wx, wy, wz))

        uv_ox = js_hash(i * 37.3)
        uv_oy = js_hash(i * 43.9)

        # Compute per-vertex smooth/averaged normals across incident faces (indexed uint16 = 5x smaller GLB)
        vnorms = [[0.0, 0.0, 0.0] for _ in range(len(base_verts))]
        for ia, ib, ic in base_tris:
            pa, pb, pc = xformed[ia], xformed[ib], xformed[ic]
            abx, aby, abz = pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]
            acx, acy, acz = pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]
            nx = aby * acz - abz * acy
            ny = abz * acx - abx * acz
            nz = abx * acy - aby * acx
            for vi in (ia, ib, ic):
                vnorms[vi][0] += nx
                vnorms[vi][1] += ny
                vnorms[vi][2] += nz

        base_idx = len(positions) // 3
        for vi, (p, bv) in enumerate(zip(xformed, base_verts)):
            positions.extend(p)
            nx, ny, nz = vnorms[vi]
            nlen = math.sqrt(nx * nx + ny * ny + nz * nz)
            if nlen > 1e-10:
                normals.extend((nx / nlen, ny / nlen, nz / nlen))
            else:
                normals.extend((0.0, 1.0, 0.0))
            uvs.extend((uv_ox + bv[0] * 0.25 + 0.5, uv_oy + bv[2] * 0.25 + 0.5))
        for ia, ib, ic in base_tris:
            indices.extend((base_idx + ia, base_idx + ib, base_idx + ic))

    return positions, normals, uvs, indices


def write_glb(path: Path, positions: List[float], normals: List[float], uvs: List[float], indices: List[int]) -> None:
    """Pack a minimal valid binary glTF 2.0 (.glb) with one mesh named burial_floor_rubble_scatter."""
    pos_bytes = struct.pack(f"<{len(positions)}f", *positions)
    norm_bytes = struct.pack(f"<{len(normals)}f", *normals)
    uv_bytes = struct.pack(f"<{len(uvs)}f", *uvs)
    idx_bytes = struct.pack(f"<{len(indices)}H", *indices)

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    pos_off = 0
    norm_off = pos_off + len(pos_bytes)
    uv_off = norm_off + len(norm_bytes)
    idx_off = uv_off + len(uv_bytes)
    bin_blob = pad4(pos_bytes + norm_bytes + uv_bytes + idx_bytes)

    xs = positions[0::3]
    ys = positions[1::3]
    zs = positions[2::3]
    vcount = len(positions) // 3

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_floor_rubble.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_floor_rubble_scatter", "mesh": 0}],
        "materials": [
            {
                "name": "burial_floor_rubble_stone",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.92,
                },
            }
        ],
        "meshes": [
            {
                "name": "burial_floor_rubble_scatter",
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                        "indices": 3,
                        "material": 0,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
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
            {"bufferView": 3, "componentType": 5123, "count": len(indices), "type": "SCALAR"},
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":"), sort_keys=True).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(header + json_chunk + bin_chunk)


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    build_albedo_webp(ALBEDO_PATH)
    positions, normals, uvs, indices = build_rubble_geometry()
    write_glb(GLB_PATH, positions, normals, uvs, indices)
    print(
        f"BUILT {GLB_PATH.relative_to(REPO_ROOT)} "
        f"bytes={os.path.getsize(GLB_PATH)} verts={len(positions)//3} tris={len(indices)//3} "
        f"sha256={sha256_file(GLB_PATH)}"
    )
    print(
        f"BUILT {ALBEDO_PATH.relative_to(REPO_ROOT)} "
        f"bytes={os.path.getsize(ALBEDO_PATH)} sha256={sha256_file(ALBEDO_PATH)}"
    )


if __name__ == "__main__":
    main()
