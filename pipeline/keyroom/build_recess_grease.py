#!/usr/bin/env python3
"""Deterministic builder for Area 6 Key Room gear-recess grease decal GLB + WebP.

Generates:
  - public/assets/keyroom/recess_grease.glb (4 tris, exact 2 sill + lip planes)
  - public/assets/keyroom/recess_grease_albedo.webp (128x128 RGBA feathered oil/grease spill)

Zero bpy dependency — pure Python stdlib + Pillow.
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "keyroom"
GLB_PATH = OUT_DIR / "recess_grease.glb"
ALBEDO_PATH = OUT_DIR / "recess_grease_albedo.webp"

SILL_Y = -2.7


def build_glb() -> bytes:
    positions: list[tuple[float, float, float]] = []
    normals: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []
    indices: list[int] = []

    def add_quad(
        p0: tuple[float, float, float],
        p1: tuple[float, float, float],
        p2: tuple[float, float, float],
        p3: tuple[float, float, float],
        n: tuple[float, float, float],
    ) -> None:
        base = len(positions)
        positions.extend([p0, p1, p2, p3])
        normals.extend([n, n, n, n])
        uvs.extend([(0.0, 1.0), (1.0, 1.0), (1.0, 0.0), (0.0, 0.0)])
        indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])

    # Plane 1: PlaneGeometry(0.38, 0.86) rotated X by -pi/2 at (-2.68, SILL_Y + 0.016, -69.0)
    # Local (lx, ly, 0) -> rotX(-pi/2) -> (lx, 0, -ly); normal (0, 1, 0)
    # Top-left (-hx, +hy) -> (-hx, 0, -hy), Top-right (+hx, +hy) -> (+hx, 0, -hy),
    # Bottom-right (+hx, -hy) -> (+hx, 0, +hy), Bottom-left (-hx, -hy) -> (-hx, 0, +hy)
    cx1, cy1, cz1 = -2.68, SILL_Y + 0.016, -69.0
    hx1, hz1 = 0.38 * 0.5, 0.86 * 0.5
    add_quad(
        (cx1 - hx1, cy1, cz1 - hz1),
        (cx1 + hx1, cy1, cz1 - hz1),
        (cx1 + hx1, cy1, cz1 + hz1),
        (cx1 - hx1, cy1, cz1 + hz1),
        (0.0, 1.0, 0.0),
    )

    # Plane 2: PlaneGeometry(0.50, 0.13) rotated Y by +pi/2 at (-2.398, SILL_Y - 0.055, -69.0)
    # Local (lx, ly, 0) -> rotY(+pi/2) -> (0, ly, -lx); normal (+1, 0, 0)
    cx2, cy2, cz2 = -2.398, SILL_Y - 0.055, -69.0
    hz2, hy2 = 0.50 * 0.5, 0.13 * 0.5
    add_quad(
        (cx2, cy2 + hy2, cz2 + hz2),
        (cx2, cy2 + hy2, cz2 - hz2),
        (cx2, cy2 - hy2, cz2 - hz2),
        (cx2, cy2 - hy2, cz2 + hz2),
        (1.0, 0.0, 0.0),
    )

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
        "asset": {"version": "2.0", "generator": "pipeline/keyroom/build_recess_grease.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "keyroom_recess_grease", "mesh": 0}],
        "meshes": [
            {
                "name": "keyroom_recess_grease",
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
            {"bufferView": 1, "componentType": 5126, "count": len(normals), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uvs), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5123, "count": len(indices), "type": "SCALAR"},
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


def _vnoise(u: float, v: float, period: int, seed: int) -> float:
    fx = (u % 1.0) * period
    fy = (v % 1.0) * period
    ix = int(math.floor(fx))
    iy = int(math.floor(fy))
    tx = fx - ix
    ty = fy - iy
    sx = tx * tx * (3.0 - 2.0 * tx)
    sy = ty * ty * (3.0 - 2.0 * ty)
    x0 = ix % period
    x1 = (ix + 1) % period
    y0 = iy % period
    y1 = (iy + 1) % period
    a = _hash2(x0, y0, seed) + (_hash2(x1, y0, seed) - _hash2(x0, y0, seed)) * sx
    b = _hash2(x0, y1, seed) + (_hash2(x1, y1, seed) - _hash2(x0, y1, seed)) * sx
    return a + (b - a) * sy


def _fbm(u: float, v: float, base_period: int, seed: int) -> float:
    return (
        0.55 * _vnoise(u, v, base_period, seed)
        + 0.30 * _vnoise(u, v, base_period * 2, seed + 17)
        + 0.15 * _vnoise(u, v, base_period * 4, seed + 31)
    )


def clamp_byte(v: float) -> int:
    return max(0, min(255, int(round(v))))


def build_albedo_webp(size: int = 128) -> None:
    """Feathered smeared glossy pitch-black oil/grease spill matching keyroom oilStain."""
    img = Image.new("RGBA", (size, size))
    px = img.load()
    assert px is not None
    for y in range(size):
        v = y / float(size)
        for x in range(size):
            u = x / float(size)
            dx = (u - 0.5) * 2.0
            dy = (v - 0.5) * 2.0
            n1 = _fbm(u, v, 5, 601)
            n2 = _fbm(u, v, 11, 907)
            dist = math.hypot(dx * 1.04, dy * 0.98) + (n1 - 0.5) * 0.62 + (n2 - 0.5) * 0.28
            body = max(0.0, min(1.0, (0.90 - dist) / 0.36))
            core_pool = max(0.0, min(1.0, (0.62 - dist) / 0.26))
            splatter = max(0.0, (n2 - 0.60) * 2.6) * max(0.0, 1.0 - math.hypot(dx, dy) * 0.86)
            alpha = min(0.92, (body ** 1.32) * 0.66 + core_pool * 0.34 + splatter * 0.42)
            ripple_ridge = max(0.0, math.sin(u * 26.0 + n1 * 7.5) * math.cos(v * 22.0 - n2 * 6.5))
            glint_spot = (max(0.0, ripple_ridge * 0.74 + (n2 - 0.48) * 0.98) ** 3.6) * core_pool
            edge_meniscus = (max(0.0, 1.0 - abs(body - 0.68) / 0.16) ** 2.8) * max(0.0, n1 - 0.38) * 0.85
            wet_glint = min(1.0, glint_spot * 2.5 + edge_meniscus * 0.75)
            soak = (1.0 - core_pool) * 11.0 + n2 * 8.0
            r = clamp_byte(7.0 + soak * 1.10 + wet_glint * 172.0)
            g = clamp_byte(5.0 + soak * 0.82 + wet_glint * 144.0)
            b = clamp_byte(4.0 + soak * 0.58 + wet_glint * 108.0)
            a = clamp_byte(alpha * 255.0)
            px[x, y] = (r, g, b, a)
    img.save(ALBEDO_PATH, format="WEBP", quality=90, method=6)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    glb = build_glb()
    GLB_PATH.write_bytes(glb)
    build_albedo_webp(128)
    print(f"Wrote {GLB_PATH} ({len(glb)} bytes)")
    print(f"Wrote {ALBEDO_PATH} ({ALBEDO_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
