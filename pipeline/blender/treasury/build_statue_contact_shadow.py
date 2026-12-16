#!/usr/bin/env python3
"""
Deterministic GLB + baked RGBA map builder for the Area 4a (Treasury) toppled gold
statue contact shadow (`treasury_fallen_figure_contact_shadow`, part
`treasury.small-gold-statue-with-a-rayed-crown-toppled-aga`, Ruling 538bl).

Replaces the code-built Float32Array 2-quad mesh and code-generated 32x32 DataTexture
in `src/world/treasury/fallenFigureAsset.ts` with made assets:
  - public/assets/treasury/statue_contact_shadow.glb        (8 verts, 4 tris)
  - public/assets/treasury/statue_contact_shadow_albedo.png (64x64 RGBA soft radial shadow)

Run twice from repo root and compare SHA-256 to verify bit-for-bit determinism:
  python3 pipeline/blender/treasury/build_statue_contact_shadow.py
"""

from __future__ import annotations

import hashlib
import json
import struct
from pathlib import Path
from typing import List, Tuple

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "treasury"
OUT_GLB = OUT_DIR / "statue_contact_shadow.glb"
OUT_ALBEDO = OUT_DIR / "statue_contact_shadow_albedo.png"


def build_geometry() -> Tuple[
    List[Tuple[float, float, float]],
    List[Tuple[float, float, float]],
    List[Tuple[float, float]],
    List[int],
]:
    # Quad 1: floor contact under heels/ankles & cast toward north-west base (y = -3.495, +Y)
    # Quad 2: north-wall contact along leaning spine/shoulders (z = -42.244, +Z)
    positions: List[Tuple[float, float, float]] = [
        (9.26, -3.495, -42.24),
        (10.14, -3.495, -42.24),
        (10.14, -3.495, -41.48),
        (9.26, -3.495, -41.48),
        (9.38, -3.12, -42.244),
        (9.98, -3.12, -42.244),
        (9.62, -1.96, -42.244),
        (9.02, -1.96, -42.244),
    ]
    normals: List[Tuple[float, float, float]] = [
        (0.0, 1.0, 0.0),
        (0.0, 1.0, 0.0),
        (0.0, 1.0, 0.0),
        (0.0, 1.0, 0.0),
        (0.0, 0.0, 1.0),
        (0.0, 0.0, 1.0),
        (0.0, 0.0, 1.0),
        (0.0, 0.0, 1.0),
    ]
    uvs: List[Tuple[float, float]] = [
        (0.0, 0.0),
        (1.0, 0.0),
        (1.0, 1.0),
        (0.0, 1.0),
        (0.0, 0.0),
        (1.0, 0.0),
        (1.0, 1.0),
        (0.0, 1.0),
    ]
    # True CCW winding: floor quad faces +Y, wall quad faces +Z
    indices: List[int] = [0, 3, 2, 0, 2, 1, 4, 5, 6, 4, 6, 7]

    # Verify outward geometric winding for every triangle
    for t_idx in range(0, len(indices), 3):
        ia, ib, ic = indices[t_idx], indices[t_idx + 1], indices[t_idx + 2]
        ax, ay, az = positions[ia]
        bx, by, bz = positions[ib]
        cx, cy, cz = positions[ic]
        ux, uy, uz = bx - ax, by - ay, bz - az
        vx, vy, vz = cx - ax, cy - ay, cz - az
        fnx = uy * vz - uz * vy
        fny = uz * vx - ux * vz
        fnz = ux * vy - uy * vx
        enx, eny, enz = normals[ia]
        if fnx * enx + fny * eny + fnz * enz <= 0.0:
            raise ValueError(f"Inverted winding on triangle {t_idx // 3}")

    return positions, normals, uvs, indices


def _pad4(b: bytes) -> bytes:
    rem = len(b) % 4
    return b if rem == 0 else b + b"\x00" * (4 - rem)


def write_glb(
    path: Path,
    positions: List[Tuple[float, float, float]],
    normals: List[Tuple[float, float, float]],
    uvs: List[Tuple[float, float]],
    indices: List[int],
) -> None:
    pos_bytes = b"".join(struct.pack("<3f", *p) for p in positions)
    nrm_bytes = b"".join(struct.pack("<3f", *n) for n in normals)
    uv_bytes = b"".join(struct.pack("<2f", *u) for u in uvs)
    idx_bytes = b"".join(struct.pack("<H", i) for i in indices)

    pos_off = 0
    nrm_off = len(pos_bytes)
    uv_off = nrm_off + len(nrm_bytes)
    idx_off = uv_off + len(uv_bytes)
    bin_blob = _pad4(pos_bytes + nrm_bytes + uv_bytes + idx_bytes)

    pmin = [min(p[i] for p in positions) for i in range(3)]
    pmax = [max(p[i] for p in positions) for i in range(3)]

    gltf = {
        "asset": {"version": "2.0", "generator": "build_statue_contact_shadow.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "treasury_fallen_figure_contact_shadow"}],
        "meshes": [
            {
                "name": "treasury_fallen_figure_contact_shadow",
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
                "min": pmin,
                "max": pmax,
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

    json_bytes = json.dumps(gltf, separators=(",", ":"), sort_keys=False).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<3I", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<2I", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<2I", len(bin_blob), 0x004E4942) + bin_blob
    path.write_bytes(header + json_chunk + bin_chunk)


def build_albedo() -> None:
    size = 64
    img = Image.new("RGBA", (size, size))
    px = img.load()
    for y in range(size):
        v = ((y + 0.5) / size) * 2.0 - 1.0
        for x in range(size):
            u = ((x + 0.5) / size) * 2.0 - 1.0
            r2 = u * u + v * v
            falloff = max(0.0, 1.0 - r2)
            # Matches prior 0x090603 contact shadow at opacity 0.72 with smooth radial falloff
            alpha = int(round(0.72 * (falloff * falloff) * 255.0))
            if x == 0 or y == 0 or x == size - 1 or y == size - 1:
                alpha = 0
            px[x, y] = (9, 6, 3, alpha)
    img.save(OUT_ALBEDO, optimize=True)


def sha256_file(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    positions, normals, uvs, indices = build_geometry()
    write_glb(OUT_GLB, positions, normals, uvs, indices)
    build_albedo()
    print(f"Built {len(positions)} verts, {len(indices) // 3} tris")
    for p in (OUT_GLB, OUT_ALBEDO):
        print(f"  {p.name:36s}  {p.stat().st_size:7d} B  sha256={sha256_file(p)}")


if __name__ == "__main__":
    main()
