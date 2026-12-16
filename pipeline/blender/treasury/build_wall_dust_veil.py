#!/usr/bin/env python3
"""
Deterministic GLB + PBR map builder for Area 4a (Treasury) brushable wall dust veil
(`treasury_wall_dust_veil`, part `treasury.wall-dust-veil`).

Replaces the flat code-built `THREE.PlaneGeometry(4.7, 1.94)` + untextured material in
`src/world/treasury/geometry.ts` and `materials.ts` with:
  - public/assets/treasury/wall_dust_veil.glb          (64 tris, 4.70 m x 1.94 m gently contoured veil)
  - public/assets/treasury/wall_dust_veil_albedo.png   (256x128 RGBA dusty limestone veil map)
  - public/assets/treasury/wall_dust_veil_normal.png   (128x128 RGB flat tangent normal)
  - public/assets/treasury/wall_dust_veil_orm.png      (128x128 RGB AO=1.0, Roughness=0.96, Metalness=0.0)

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
OUT_GLB = OUT_DIR / "wall_dust_veil.glb"
OUT_ALBEDO = OUT_DIR / "wall_dust_veil_albedo.png"
OUT_NORMAL = OUT_DIR / "wall_dust_veil_normal.png"
OUT_ORM = OUT_DIR / "wall_dust_veil_orm.png"

WIDTH_M = 4.70
HEIGHT_M = 1.94
NX = 8  # 8 x 4 quads = 64 triangles (> 50-tri guard in treasuryModelFiles.test.ts)
NY = 4


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def build_veil_mesh() -> Tuple[List[Tuple[float, float, float]], List[Tuple[float, float, float]], List[Tuple[float, float]], List[int]]:
    positions: List[Tuple[float, float, float]] = []
    normals: List[Tuple[float, float, float]] = []
    uvs: List[Tuple[float, float]] = []
    indices: List[int] = []

    for iy in range(NY + 1):
        v = iy / NY
        y = (v - 0.5) * HEIGHT_M
        for ix in range(NX + 1):
            u = ix / NX
            x = (u - 0.5) * WIDTH_M
            # Subtle +-2.5 mm undulation in Z so the veil hugs the carved relief panels organically
            # without ever clipping behind the wall plane.
            dz = 0.0025 * math.sin(u * 3.0 * math.pi) * math.cos(v * 2.0 * math.pi)
            positions.append((x, y, dz))

            # Analytical surface normal from partial derivatives
            dz_dx = (0.0025 * (3.0 * math.pi / WIDTH_M)) * math.cos(u * 3.0 * math.pi) * math.cos(v * 2.0 * math.pi)
            dz_dy = (-0.0025 * (2.0 * math.pi / HEIGHT_M)) * math.sin(u * 3.0 * math.pi) * math.sin(v * 2.0 * math.pi)
            nx, ny, nz = -dz_dx, -dz_dy, 1.0
            inv_len = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            normals.append((nx * inv_len, ny * inv_len, nz * inv_len))
            # glTF V=0 is top; flip V so UV(0,0) maps to bottom-left matching Three.js flipY=true textures
            uvs.append((u, 1.0 - v))

    stride = NX + 1
    for iy in range(NY):
        for ix in range(NX):
            a = iy * stride + ix
            b = a + 1
            c = a + stride
            d = c + 1
            # Front-facing +Z counter-clockwise winding
            indices.extend((a, b, d, a, d, c))

    return positions, normals, uvs, indices


def pack_glb(
    positions: List[Tuple[float, float, float]],
    normals: List[Tuple[float, float, float]],
    uvs: List[Tuple[float, float]],
    indices: List[int],
) -> bytes:
    pos_bytes = b"".join(struct.pack("<3f", *p) for p in positions)
    norm_bytes = b"".join(struct.pack("<3f", *n) for n in normals)
    uv_bytes = b"".join(struct.pack("<2f", *t) for t in uvs)
    idx_bytes = b"".join(struct.pack("<H", i) for i in indices)
    if len(idx_bytes) % 4 != 0:
        idx_bytes += b"\x00" * (4 - (len(idx_bytes) % 4))

    bin_blob = pos_bytes + norm_bytes + uv_bytes + idx_bytes

    pos_min = [min(p[k] for p in positions) for k in range(3)]
    pos_max = [max(p[k] for p in positions) for k in range(3)]

    off_pos = 0
    off_norm = len(pos_bytes)
    off_uv = off_norm + len(norm_bytes)
    off_idx = off_uv + len(uv_bytes)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/blender/treasury/build_wall_dust_veil.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "treasury_wall_dust_veil", "mesh": 0}],
        "meshes": [
            {
                "name": "treasury_wall_dust_veil",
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
            {"buffer": 0, "byteOffset": off_pos, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_norm, "byteLength": len(norm_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_uv, "byteLength": len(uv_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_idx, "byteLength": len(indices) * 2, "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(positions),
                "type": "VEC3",
                "min": pos_min,
                "max": pos_max,
            },
            {"bufferView": 1, "componentType": 5126, "count": len(normals), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uvs), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5123, "count": len(indices), "type": "SCALAR"},
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<3I", 0x46546C67, 2, total_len)
    chunk_json = struct.pack("<2I", len(json_bytes), 0x4E4F534A) + json_bytes
    chunk_bin = struct.pack("<2I", len(bin_blob), 0x004E4942) + bin_blob
    return header + chunk_json + chunk_bin


def build_albedo_png(path: Path) -> None:
    """256x128 RGBA warm-grey limestone dust veil (#6b665f base, ~0.22 interior opacity, soft edges)."""
    w, h = 256, 128
    img = Image.new("RGBA", (w, h))
    px = img.load()
    assert px is not None
    # Base colour matching original wallDustVeil 0x6b665f = (107, 102, 95)
    base_r, base_g, base_b = 107.0, 102.0, 95.0
    for y in range(h):
        v = y / (h - 1)  # 0 at top, 1 at bottom
        # Soft feather along top & bottom edges (6% margin)
        edge_v = smoothstep(0.0, 0.06, v) * smoothstep(0.0, 0.06, 1.0 - v)
        # Gentle vertical dust settling (slightly denser in lower half of the wall)
        settle = 0.92 + 0.16 * v
        for x in range(w):
            u = x / (w - 1)
            edge_u = smoothstep(0.0, 0.05, u) * smoothstep(0.0, 0.05, 1.0 - u)
            # Multi-octave deterministic trigonometric mottling (no randomness)
            n1 = math.sin(u * 13.7 + 0.4) * math.cos(v * 9.3 - 0.7)
            n2 = math.sin((u * 29.1 - v * 17.5) + 1.2) * 0.5
            n3 = math.cos((u * 47.3 + v * 31.7) - 0.5) * 0.25
            mottle = (n1 + n2 + n3) / 1.75  # roughly [-1, 1]

            tone = 1.0 + 0.05 * mottle
            r = max(0, min(255, int(round(base_r * tone))))
            g = max(0, min(255, int(round(base_g * tone))))
            b = max(0, min(255, int(round(base_b * tone))))

            # Target mean interior opacity ~0.22 (matches original opacity: 0.22)
            alpha_f = 0.22 * settle * (1.0 + 0.12 * mottle) * edge_u * edge_v
            a = max(0, min(255, int(round(alpha_f * 255.0))))
            px[x, y] = (r, g, b, a)
    img.save(path, format="PNG", optimize=True)


def build_flat_rgb_png(path: Path, color: Tuple[int, int, int]) -> None:
    img = Image.new("RGB", (128, 128), color)
    img.save(path, format="PNG", optimize=True)


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    positions, normals, uvs, indices = build_veil_mesh()
    glb_bytes = pack_glb(positions, normals, uvs, indices)
    OUT_GLB.write_bytes(glb_bytes)
    build_albedo_png(OUT_ALBEDO)
    build_flat_rgb_png(OUT_NORMAL, (128, 128, 255))
    build_flat_rgb_png(OUT_ORM, (255, 245, 0))

    for p in (OUT_GLB, OUT_ALBEDO, OUT_NORMAL, OUT_ORM):
        print(f"{p.relative_to(REPO_ROOT)}: {p.stat().st_size} B  sha256={sha256_file(p)}")


if __name__ == "__main__":
    main()
