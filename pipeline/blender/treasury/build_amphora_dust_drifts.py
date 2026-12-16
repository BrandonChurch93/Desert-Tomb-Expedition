#!/usr/bin/env python3
"""
Deterministic GLB + PBR map builder for Area 4a (Treasury) amphora dust-drift collars
(`treasury_amphora_dust_drifts`, part `treasury.amphora-dust-drifts`).

Replaces the code-built `THREE.LatheGeometry` + untextured `jarDustDrift` material in
`src/world/treasury/clayJars.ts` / `geometry.ts` / `materials.ts` with:
  - public/assets/treasury/amphora_dust_drifts.glb          (672 tris, 3 wind-drifted collars)
  - public/assets/treasury/amphora_dust_drifts_albedo.png   (128x128 RGB baked contact-shadow dust map)
  - public/assets/treasury/amphora_dust_drifts_normal.png   (128x128 RGB fine wind-rippled sand normal)
  - public/assets/treasury/amphora_dust_drifts_orm.png      (128x128 RGB radial AO, Roughness 0.94-0.99, Metal 0)

Deterministic: pure analytic math, zero randomness, two-run SHA-256 identical.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path
from typing import List, Tuple

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "treasury"
OUT_GLB = OUT_DIR / "amphora_dust_drifts.glb"
OUT_ALBEDO = OUT_DIR / "amphora_dust_drifts_albedo.png"
OUT_NORMAL = OUT_DIR / "amphora_dust_drifts_normal.png"
OUT_ORM = OUT_DIR / "amphora_dust_drifts_orm.png"

FLOOR_LEVEL = -3.50
RADIAL_SEGS = 28

# Exact world-space centres and foot radii matching TREASURY_AMPHORAE + buildClayOfferingJars
COLLAR_SPECS: List[Tuple[str, float, float, float, int]] = [
    ("amphora_fg", 8.894, -38.575, 0.14553, 0),
    ("amphora_mid", 9.394, -38.025, 0.14108, 1),
    ("amphora_rear", 9.994, -37.875, 0.15147, 2),
]

# Ascending-Y profile from outer floor apron (u=1) inward to jar foot crease (u=0)
# Each entry: (radius_multiplier, y_offset_m, uv_u)
PROFILE_RINGS: List[Tuple[float, float, float]] = [
    (2.05, 0.0005, 1.00),
    (1.68, 0.0065, 0.72),
    (1.36, 0.0170, 0.44),
    (1.06, 0.0290, 0.18),
    (0.84, 0.0240, 0.00),
]


def _clamp(v: float, lo: float, hi: float) -> float:
    return lo if v < lo else hi if v > hi else v


def _hash2(ix: int, iy: int) -> float:
    n = (ix * 374761393 + iy * 668265263) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return n / 4294967295.0


def _vnoise(x: float, y: float, period_y: int) -> float:
    ix = math.floor(x)
    iy = math.floor(y)
    fx = x - ix
    fy = y - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    y0 = iy % period_y
    y1 = (iy + 1) % period_y
    a = _hash2(ix, y0)
    b = _hash2(ix + 1, y0)
    c = _hash2(ix, y1)
    d = _hash2(ix + 1, y1)
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy


def _fbm(x: float, y: float, period_y: int) -> float:
    v = 0.0
    amp = 0.55
    freq = 1.0
    for _ in range(3):
        v += amp * _vnoise(x * freq, y * freq, max(1, int(period_y * freq)))
        freq *= 2.0
        amp *= 0.45
    return v


def build_geometry() -> Tuple[
    List[Tuple[float, float, float]],
    List[Tuple[float, float, float]],
    List[Tuple[float, float]],
    List[int],
]:
    positions: List[Tuple[float, float, float]] = []
    uvs: List[Tuple[float, float]] = []
    indices: List[int] = []

    n_rings = len(PROFILE_RINGS)
    n_cols = RADIAL_SEGS + 1

    for _cid, cx, cz, foot_r, spec_idx in COLLAR_SPECS:
        base_vert = len(positions)
        for r_idx, (r_mul, y_off, uv_u) in enumerate(PROFILE_RINGS):
            base_r = foot_r * r_mul
            for s in range(n_cols):
                s_wrap = s % RADIAL_SEGS
                ang = (2.0 * math.pi * s_wrap) / RADIAL_SEGS
                drift = (
                    1.0
                    + 0.07 * math.sin(ang * 3.0 + spec_idx * 2.1)
                    + 0.04 * math.cos(ang * 5.0 - spec_idx * 1.3)
                )
                r = base_r * drift
                px = cx + math.cos(ang) * r
                pz = cz + math.sin(ang) * r
                # Subtle organic ripple in collar height away from the floor edge
                y_ripple = 0.0012 * math.sin(ang * 4.0 + spec_idx * 1.7) if r_idx in (1, 2, 3) else 0.0
                py = FLOOR_LEVEL + y_off + y_ripple
                positions.append((px, py, pz))
                uvs.append((uv_u, s / RADIAL_SEGS))

        for r_idx in range(n_rings - 1):
            row0 = base_vert + r_idx * n_cols
            row1 = base_vert + (r_idx + 1) * n_cols
            for s in range(RADIAL_SEGS):
                a = row0 + s
                b = row0 + s + 1
                c = row1 + s
                d = row1 + s + 1
                # Upward-facing CCW winding (+Y) for radially inward profile rings (r1 < r0)
                indices.extend([a, d, b, a, c, d])

    # Compute smooth vertex normals
    nx = [0.0] * len(positions)
    ny = [0.0] * len(positions)
    nz = [0.0] * len(positions)

    for i in range(0, len(indices), 3):
        ia, ib, ic = indices[i], indices[i + 1], indices[i + 2]
        ax, ay, az = positions[ia]
        bx, by, bz = positions[ib]
        cx, cy, cz = positions[ic]
        ux, uy, uz = bx - ax, by - ay, bz - az
        vx, vy, vz = cx - ax, cy - ay, cz - az
        fnx = uy * vz - uz * vy
        fny = uz * vx - ux * vz
        fnz = ux * vy - uy * vx
        if fny <= 0.0:
            raise ValueError(f"Inverted triangle winding at index {i}: fny={fny}")
        for idx in (ia, ib, ic):
            nx[idx] += fnx
            ny[idx] += fny
            nz[idx] += fnz

    normals: List[Tuple[float, float, float]] = []
    for i in range(len(positions)):
        l = math.sqrt(nx[i] * nx[i] + ny[i] * ny[i] + nz[i] * nz[i])
        if l < 1e-8:
            normals.append((0.0, 1.0, 0.0))
        else:
            normals.append((nx[i] / l, ny[i] / l, nz[i] / l))

    return positions, normals, uvs, indices


def write_glb(
    path: Path,
    positions: List[Tuple[float, float, float]],
    normals: List[Tuple[float, float, float]],
    uvs: List[Tuple[float, float]],
    indices: List[int],
) -> None:
    pos_bytes = bytearray()
    for p in positions:
        pos_bytes.extend(struct.pack("<3f", *p))
    nrm_bytes = bytearray()
    for n in normals:
        nrm_bytes.extend(struct.pack("<3f", *n))
    uv_bytes = bytearray()
    for uv in uvs:
        uv_bytes.extend(struct.pack("<2f", *uv))
    idx_bytes = bytearray()
    for ix in indices:
        idx_bytes.extend(struct.pack("<H", ix))
    while len(idx_bytes) % 4 != 0:
        idx_bytes.append(0)

    p_off = 0
    n_off = len(pos_bytes)
    u_off = n_off + len(nrm_bytes)
    i_off = u_off + len(uv_bytes)
    bin_blob = bytes(pos_bytes + nrm_bytes + uv_bytes + idx_bytes)

    p_min = [min(p[k] for p in positions) for k in range(3)]
    p_max = [max(p[k] for p in positions) for k in range(3)]

    gltf = {
        "asset": {"version": "2.0", "generator": "build_amphora_dust_drifts.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "treasury_amphora_dust_drifts"}],
        "meshes": [
            {
                "name": "treasury_amphora_dust_drifts",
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
            {"buffer": 0, "byteOffset": p_off, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": n_off, "byteLength": len(nrm_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": u_off, "byteLength": len(uv_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": i_off, "byteLength": len(indices) * 2, "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(positions),
                "type": "VEC3",
                "min": p_min,
                "max": p_max,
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
                "min": [0],
                "max": [len(positions) - 1],
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<3I", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<2I", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<2I", len(bin_blob), 0x004E4942) + bin_blob
    path.write_bytes(header + json_chunk + bin_chunk)


def build_maps() -> None:
    size = 128
    albedo = Image.new("RGBA", (size, size))
    normal = Image.new("RGB", (size, size))
    orm = Image.new("RGB", (size, size))

    apx = albedo.load()
    npx = normal.load()
    opx = orm.load()

    # Precompute height field for wind-rippled fine sand micro-relief
    heights = [[0.0] * size for _ in range(size)]
    for y in range(size):
        v = y / size
        ang = v * 2.0 * math.pi
        for x in range(size):
            u = x / (size - 1)
            n_coarse = _fbm(u * 5.0, v * 12.0, 12)
            n_fine = _vnoise(u * 22.0 + 3.1, v * 36.0, 36)
            ripple = 0.5 + 0.5 * math.sin(u * 14.0 + math.sin(ang * 3.0) * 1.4)
            heights[y][x] = 0.50 * n_coarse + 0.30 * ripple + 0.20 * n_fine

    for y in range(size):
        v = y / size
        ang = v * 2.0 * math.pi
        y_prev = (y - 1) % size
        y_next = (y + 1) % size
        for x in range(size):
            u = x / (size - 1)
            x_prev = max(0, x - 1)
            x_next = min(size - 1, x + 1)

            # Baked contact-shadow & warm weathered desert sand-dust gradient matching Treasury flagstones:
            # inner jar foot crease (u=0) -> deep warm umber grounding shadow;
            # mid drift mound (u=0.25..0.75) -> warm wind-drifted desert sand-dust;
            # outer apron (u=0.56..1.00) -> organically feathered alpha melting into the stone floor.
            crease = u ** 0.72
            grain = 0.88 + 0.24 * heights[y][x]
            angular_var = 0.95 + 0.05 * math.sin(ang * 7.0 + u * 4.0)
            mod = grain * angular_var

            r = int(_clamp(round((62.0 + 102.0 * crease) * mod), 38, 198))
            g = int(_clamp(round((53.0 + 91.0 * crease) * mod), 32, 178))
            b = int(_clamp(round((41.0 + 73.0 * crease) * mod), 24, 146))

            # Organic feathered alpha along the outer rim so there is zero hard polygonal floor edge
            edge_u = u + 0.07 * (heights[y][x] - 0.5)
            if edge_u <= 0.52:
                alpha_f = 1.0
            elif edge_u >= 0.98:
                alpha_f = 0.0
            else:
                t = (edge_u - 0.52) / (0.98 - 0.52)
                alpha_f = 1.0 - (t * t * (3.0 - 2.0 * t))
            if x >= size - 2:
                alpha_f = 0.0
            a = int(_clamp(round(alpha_f * 255.0), 0, 255))
            apx[x, y] = (r, g, b, a)

            # Tangent-space normal from fine sand height gradient (subtle tilt <= 10 deg)
            dh_du = (heights[y][x_next] - heights[y][x_prev]) * 0.42
            dh_dv = (heights[y_next][x] - heights[y_prev][x]) * 0.42
            nx_t = -dh_du
            ny_t = -dh_dv
            nz_t = 1.0
            nl = math.sqrt(nx_t * nx_t + ny_t * ny_t + nz_t * nz_t)
            npx[x, y] = (
                int(_clamp(round((nx_t / nl * 0.5 + 0.5) * 255.0), 0, 255)),
                int(_clamp(round((ny_t / nl * 0.5 + 0.5) * 255.0), 0, 255)),
                int(_clamp(round((nz_t / nl * 0.5 + 0.5) * 255.0), 0, 255)),
            )

            # ORM: R=baked radial AO, G=matte dusty sand roughness (0.93..0.99), B=0 metalness
            ao = _clamp(0.48 + 0.50 * (u ** 0.95) + 0.04 * (heights[y][x] - 0.5), 0.42, 0.99)
            rough = _clamp(0.94 + 0.04 * (1.0 - heights[y][x]), 0.92, 0.99)
            opx[x, y] = (int(round(ao * 255.0)), int(round(rough * 255.0)), 0)

    albedo.save(OUT_ALBEDO, optimize=True)
    normal.save(OUT_NORMAL, optimize=True)
    orm.save(OUT_ORM, optimize=True)


def sha256_file(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    positions, normals, uvs, indices = build_geometry()
    write_glb(OUT_GLB, positions, normals, uvs, indices)
    build_maps()
    print(f"Built {len(positions)} verts, {len(indices) // 3} tris")
    for p in (OUT_GLB, OUT_ALBEDO, OUT_NORMAL, OUT_ORM):
        print(f"  {p.name:36s}  {p.stat().st_size:7d} B  sha256={sha256_file(p)}")


if __name__ == "__main__":
    main()
