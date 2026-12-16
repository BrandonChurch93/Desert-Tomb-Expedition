#!/usr/bin/env python3
"""Deterministic builder for the Burial Chamber treasure chests GLB + albedo WebP.

Replaces the code-drawn ``burial_chests_wood`` mesh (8 tiered dark-wood treasure
chests with arched domed lids along the left and right Burial Chamber walls)
with a standalone glTF 2.0 binary asset and matching weathered cedar plank
albedo texture.

Zero bpy dependency — pure Python stdlib + Pillow.
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "burial" / "chamber"
GLB_PATH = OUT_DIR / "burial_chests.glb"
ALBEDO_PATH = OUT_DIR / "burial_chests_albedo.webp"

# Exact placements from src/world/burial/spec.ts (BURIAL_CHESTS)
BURIAL_CHESTS = [
    # Left wall foreground stack
    ((-2.68, -3.27, -107.18), (0.58, 0.46, 0.86), 6.0),
    ((-2.70, -2.86, -107.20), (0.48, 0.36, 0.72), -4.0),
    # Left wall rear-flank 2-tier stack
    ((-2.68, -3.28, -110.05), (0.60, 0.44, 0.88), 10.0),
    ((-2.71, -2.89, -110.08), (0.48, 0.34, 0.70), 4.0),
    # Right wall foreground stack
    ((2.68, -3.27, -107.22), (0.58, 0.46, 0.86), -6.0),
    ((2.70, -2.86, -107.24), (0.48, 0.36, 0.72), 4.0),
    # Right wall rear-flank 2-tier stack
    ((2.68, -3.28, -110.10), (0.60, 0.44, 0.88), -10.0),
    ((2.71, -2.89, -110.06), (0.48, 0.34, 0.70), -4.0),
]

LID_SEGMENTS = 10
LID_Y_SCALE = 0.42


def rot_y(v: tuple[float, float, float], yaw_rad: float) -> tuple[float, float, float]:
    c = math.cos(yaw_rad)
    s = math.sin(yaw_rad)
    x, y, z = v
    return (c * x + s * z, y, -s * x + c * z)


def norm3(v: tuple[float, float, float]) -> tuple[float, float, float]:
    x, y, z = v
    length = math.hypot(x, y, z)
    if length < 1e-12:
        return (0.0, 1.0, 0.0)
    return (x / length, y / length, z / length)


def add_quad(
    positions: list[tuple[float, float, float]],
    normals: list[tuple[float, float, float]],
    uvs: list[tuple[float, float]],
    indices: list[int],
    p0: tuple[float, float, float],
    p1: tuple[float, float, float],
    p2: tuple[float, float, float],
    p3: tuple[float, float, float],
    n: tuple[float, float, float],
    uv0: tuple[float, float],
    uv1: tuple[float, float],
    uv2: tuple[float, float],
    uv3: tuple[float, float],
) -> None:
    base = len(positions)
    positions.extend([p0, p1, p2, p3])
    normals.extend([n, n, n, n])
    uvs.extend([uv0, uv1, uv2, uv3])
    indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])


def append_box(
    positions: list[tuple[float, float, float]],
    normals: list[tuple[float, float, float]],
    uvs: list[tuple[float, float]],
    indices: list[int],
    pos: tuple[float, float, float],
    size: tuple[float, float, float],
    yaw_rad: float,
) -> None:
    hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
    px, py, pz = pos

    def xform(lx: float, ly: float, lz: float) -> tuple[float, float, float]:
        rx, ry, rz = rot_y((lx, ly, lz), yaw_rad)
        return (px + rx, py + ry, pz + rz)

    faces = [
        # +X
        ((hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz), (1.0, 0.0, 0.0)),
        # -X
        ((-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz), (-1.0, 0.0, 0.0)),
        # +Y
        ((-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz), (0.0, 1.0, 0.0)),
        # -Y
        ((-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz), (0.0, -1.0, 0.0)),
        # +Z
        ((-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz), (0.0, 0.0, 1.0)),
        # -Z
        ((hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz), (0.0, 0.0, -1.0)),
    ]
    for c0, c1, c2, c3, ln in faces:
        n = norm3(rot_y(ln, yaw_rad))
        add_quad(
            positions,
            normals,
            uvs,
            indices,
            xform(*c0),
            xform(*c1),
            xform(*c2),
            xform(*c3),
            n,
            (0.0, 0.0),
            (1.0, 0.0),
            (1.0, 1.0),
            (0.0, 1.0),
        )


def append_domed_lid(
    positions: list[tuple[float, float, float]],
    normals: list[tuple[float, float, float]],
    uvs: list[tuple[float, float]],
    indices: list[int],
    pos: tuple[float, float, float],
    size: tuple[float, float, float],
    yaw_rad: float,
) -> None:
    """Matches THREE.CylinderGeometry(w/2, w/2, l, 10, 1, false, -pi/2, pi)
    followed by rotateX(-pi/2), scale(1, 0.42, 1), translate(0, h/2, 0)."""
    r = size[0] * 0.5
    hy = size[1] * 0.5
    hz = size[2] * 0.5
    px, py, pz = pos

    def xform(lx: float, ly: float, lz: float) -> tuple[float, float, float]:
        rx, ry, rz = rot_y((lx, ly + hy, lz), yaw_rad)
        return (px + rx, py + ry, pz + rz)

    # Barrel surface along Z from -hz to +hz, arching over +Y
    base_barrel = len(positions)
    for row, lz in enumerate((-hz, hz)):
        v_coord = 1.0 if row == 0 else 0.0
        for i in range(LID_SEGMENTS + 1):
            u_coord = i / LID_SEGMENTS
            theta = -math.pi * 0.5 + u_coord * math.pi
            lx = r * math.sin(theta)
            ly = r * math.cos(theta) * LID_Y_SCALE
            # Inverse-transpose of scale(1, LID_Y_SCALE, 1) on cylinder normal (sin, cos, 0)
            ln = norm3((math.sin(theta), math.cos(theta) / LID_Y_SCALE, 0.0))
            positions.append(xform(lx, ly, lz))
            normals.append(norm3(rot_y(ln, yaw_rad)))
            uvs.append((u_coord, v_coord))

    stride = LID_SEGMENTS + 1
    for i in range(LID_SEGMENTS):
        a = base_barrel + i
        b = base_barrel + i + 1
        c = base_barrel + stride + i + 1
        d = base_barrel + stride + i
        # Outward CCW winding when viewed from outside (+Y)
        indices.extend([a, d, b, b, d, c])

    # Semicircular endcaps at lz = -hz (normal -Z) and lz = +hz (normal +Z)
    for cap_z, nz in ((-hz, -1.0), (hz, 1.0)):
        n = norm3(rot_y((0.0, 0.0, nz), yaw_rad))
        center_idx = len(positions)
        positions.append(xform(0.0, 0.0, cap_z))
        normals.append(n)
        uvs.append((0.5, 0.5))

        rim_start = len(positions)
        for i in range(LID_SEGMENTS + 1):
            u_coord = i / LID_SEGMENTS
            theta = -math.pi * 0.5 + u_coord * math.pi
            lx = r * math.sin(theta)
            ly = r * math.cos(theta) * LID_Y_SCALE
            positions.append(xform(lx, ly, cap_z))
            normals.append(n)
            uvs.append((0.5 + 0.5 * math.sin(theta), 0.5 + 0.5 * math.cos(theta)))

        for i in range(LID_SEGMENTS):
            if nz < 0.0:
                indices.extend([center_idx, rim_start + i, rim_start + i + 1])
            else:
                indices.extend([center_idx, rim_start + i + 1, rim_start + i])


def build_glb() -> bytes:
    positions: list[tuple[float, float, float]] = []
    normals: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []
    indices: list[int] = []

    for pos, size, yaw_deg in BURIAL_CHESTS:
        yaw_rad = math.radians(yaw_deg)
        append_box(positions, normals, uvs, indices, pos, size, yaw_rad)
        append_domed_lid(positions, normals, uvs, indices, pos, size, yaw_rad)

    pos_bytes = b"".join(struct.pack("<3f", *p) for p in positions)
    nrm_bytes = b"".join(struct.pack("<3f", *n) for n in normals)
    uv_bytes = b"".join(struct.pack("<2f", *t) for t in uvs)
    idx_bytes = b"".join(struct.pack("<H", i) for i in indices)

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    pos_off = 0
    nrm_off = len(pos_bytes)
    uv_off = nrm_off + len(nrm_bytes)
    idx_off = uv_off + len(uv_bytes)
    bin_blob = pad4(pos_bytes + nrm_bytes + uv_bytes + idx_bytes)

    xs = [p[0] for p in positions]
    ys = [p[1] for p in positions]
    zs = [p[2] for p in positions]

    gltf = {
        "asset": {
            "version": "2.0",
            "generator": "pipeline/burial/build_chests.py",
        },
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "burial_chests_wood", "mesh": 0}],
        "meshes": [
            {
                "name": "burial_chests_wood",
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
    rem = len(json_bytes) % 4
    if rem:
        json_bytes += b" " * (4 - rem)

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<3I", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<2I", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<2I", len(bin_blob), 0x004E4942) + bin_blob
    return header + json_chunk + bin_chunk


def _hash2(ix: int, iy: int, seed: int) -> float:
    n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFF) / float(0x1000000)


def _value_noise_tiled(u: float, v: float, period_x: int, period_y: int, seed: int) -> float:
    fx = (u % 1.0) * period_x
    fy = (v % 1.0) * period_y
    ix = int(math.floor(fx))
    iy = int(math.floor(fy))
    tx = fx - ix
    ty = fy - iy
    sx = tx * tx * (3.0 - 2.0 * tx)
    sy = ty * ty * (3.0 - 2.0 * ty)
    x0 = ix % period_x
    x1 = (ix + 1) % period_x
    y0 = iy % period_y
    y1 = (iy + 1) % period_y
    v00 = _hash2(x0, y0, seed)
    v10 = _hash2(x1, y0, seed)
    v01 = _hash2(x0, y1, seed)
    v11 = _hash2(x1, y1, seed)
    a = v00 + (v10 - v00) * sx
    b = v01 + (v11 - v01) * sx
    return a + (b - a) * sy


def build_albedo_webp(size: int = 256) -> None:
    """Deterministic tiled aged cedar plank albedo matching burial agedWood."""
    img = Image.new("RGB", (size, size))
    px = img.load()
    assert px is not None
    for y in range(size):
        v = y / float(size)
        plank = 1.0 if ((v * 5.0) % 1.0) < 0.04 else 0.0
        for x in range(size):
            u = x / float(size)
            # Horizontal wood grain fbm (matches agedWood frequency ratio u*0.5, v*4.5)
            g0 = _value_noise_tiled(u, v, 4, 36, 101)
            g1 = _value_noise_tiled(u, v, 8, 72, 202)
            g2 = _value_noise_tiled(u, v, 16, 144, 303)
            grain = 0.58 * g0 + 0.28 * g1 + 0.14 * g2
            shade = 0.75 + grain * 0.40
            seam = 1.0 - plank * 0.45
            r = max(0, min(255, int(round(74.0 * shade * seam))))
            g = max(0, min(255, int(round(56.0 * shade * seam))))
            b = max(0, min(255, int(round(40.0 * shade * seam))))
            px[x, y] = (r, g, b)
    img.save(ALBEDO_PATH, format="WEBP", quality=88, method=6)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    glb = build_glb()
    GLB_PATH.write_bytes(glb)
    build_albedo_webp(256)
    print(f"Wrote {GLB_PATH} ({len(glb)} bytes)")
    print(f"Wrote {ALBEDO_PATH} ({ALBEDO_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
