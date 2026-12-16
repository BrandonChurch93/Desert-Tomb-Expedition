#!/usr/bin/env python3
"""
Deterministic builder for Treasury gossamer cobwebs (`treasury.cobwebs`):
  - public/assets/treasury/cobwebs.glb         (9 sculpted 3D sagging catenary drapes, 1 merged mesh, COLOR_0 vertex torch tint)
  - public/assets/treasury/cobwebs_albedo.png  (512x512 RGBA ancient tomb cobweb filaments + dusty gauze + feathered edges)

Zero external dependencies beyond numpy + Pillow (no bpy required); 100% deterministic.
"""

from __future__ import annotations

import json
import math
import os
import struct
from pathlib import Path

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "treasury"
GLB_PATH = OUT_DIR / "cobwebs.glb"
ALBEDO_PATH = OUT_DIR / "cobwebs_albedo.png"

CEILING_LEVEL = -0.9

# Exact 9 Treasury cobweb anchor sites matching src/world/treasury/geometry.ts
# [x, y, z, rx, ry, rz, radius]
CORNER_WEBS: list[tuple[float, float, float, float, float, float, float]] = [
    # Upper left (north) wall & ceiling coves above carved reliefs and fallen figure
    (7.45, CEILING_LEVEL - 0.20, -42.06, 0.48, 0.14, 0.12, 0.74),
    (9.40, CEILING_LEVEL - 0.24, -42.02, 0.50, 0.24, 0.16, 0.82),
    (11.24, CEILING_LEVEL - 0.24, -41.92, 0.46, -math.pi / 4.0, -0.14, 0.70),
    # Upper right (south) wall & ceiling arch sweeping into back-right corner
    (11.02, CEILING_LEVEL - 0.34, -37.76, -0.46, math.pi / 4.0 + 0.16, 0.18, 1.16),
    (9.65, CEILING_LEVEL - 0.24, -37.50, -0.46, -0.14, -0.14, 0.94),
    # Chariot wheel spokes & lower-left wall/vessels drapery
    (8.74, -2.86, -41.88, 0.12, 0.10, 0.18, 0.45),
    (7.08, -2.94, -41.88, 0.38, 0.18, 0.16, 0.64),
    # Foreground right amphorae & chest gap veils
    (9.14, -3.08, -38.62, -0.16, -0.52, 0.20, 0.53),
    (9.70, -2.96, -37.94, -0.22, -0.35, 0.18, 0.51),
]


def _euler_xyz_matrix(rx: float, ry: float, rz: float) -> np.ndarray:
    """Three.js default Euler('XYZ') rotation matrix: Rx @ Ry @ Rz."""
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    Rx = np.array([[1.0, 0.0, 0.0], [0.0, cx, -sx], [0.0, sx, cx]], dtype=np.float64)
    Ry = np.array([[cy, 0.0, sy], [0.0, 1.0, 0.0], [-sy, 0.0, cy]], dtype=np.float64)
    Rz = np.array([[cz, -sz, 0.0], [sz, cz, 0.0], [0.0, 0.0, 1.0]], dtype=np.float64)
    return Rx @ Ry @ Rz


def _torch_vertex_tint(wx: float) -> tuple[float, float, float]:
    """Matches the warm sconce-near / cool far-corner tint previously computed in vertex shader."""
    near_sconce = max(0.0, min(1.0, 1.0 - (wx - 6.0) * 0.22))
    far_dim = 1.0 - 0.35 * max(0.0, min(1.0, (wx - 10.2) * 0.7))
    t = near_sconce * 0.65
    r = (0.88 + (1.0 - 0.88) * t * 1.12) * far_dim
    g = (0.90 + (1.0 - 0.90) * t * 0.92) * far_dim
    b = (0.94 + (0.84 - 0.94) * t) * far_dim
    return (max(0.0, min(1.0, r)), max(0.0, min(1.0, g)), max(0.0, min(1.0, b)))


def build_cobweb_geometry() -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build 9 sculpted 3D sagging gossamer cobweb drapes merged into one indexed mesh."""
    positions: list[tuple[float, float, float]] = []
    normals: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []
    colors: list[tuple[float, float, float]] = []
    indices: list[int] = []

    arc_span = math.pi * 0.88
    n_radial = 8   # 9 angular vertices
    n_rings = 4    # 5 radial vertices (0..4) -> 64 tris/drape, 576 tris total

    for idx, (cx, cy, cz, rx, ry, rz, radius) in enumerate(CORNER_WEBS):
        rot = _euler_xyz_matrix(rx, ry, rz)
        base_vert = len(positions)
        flip_u = (idx % 2 == 1)
        phase = idx * 1.37

        # Build ring grid of local vertices with subtle 3D catenary sag and organic flutter
        grid_world = np.zeros((n_rings + 1, n_radial + 1, 3), dtype=np.float64)
        for ri in range(n_rings + 1):
            frac_r = ri / n_rings
            r_local = frac_r * radius
            for ai in range(n_radial + 1):
                frac_a = ai / n_radial
                theta = frac_a * arc_span
                lx = r_local * math.cos(theta)
                ly = r_local * math.sin(theta)
                # Gentle 3D sagging catenary bow in local Z (strongest mid-veil, pinned at edges)
                edge_pin = math.sin(frac_a * math.pi)
                sag_z = (
                    -0.085 * radius * (frac_r ** 1.4) * (0.45 + 0.55 * edge_pin)
                    + 0.022 * radius * frac_r * math.sin(frac_a * 3.0 * math.pi + phase)
                )
                local_v = np.array([lx, ly, sag_z], dtype=np.float64)
                world_v = rot @ local_v + np.array([cx, cy, cz], dtype=np.float64)
                # Slight world-downward gravity drape in middle of each web
                world_v[1] -= 0.032 * radius * (frac_r ** 1.6) * edge_pin
                grid_world[ri, ai] = world_v

        # Compute smooth normals per grid vertex
        grid_norm = np.zeros_like(grid_world)
        for ri in range(n_rings + 1):
            r0 = max(0, ri - 1)
            r1 = min(n_rings, ri + 1)
            for ai in range(n_radial + 1):
                a0 = max(0, ai - 1)
                a1 = min(n_radial, ai + 1)
                dr = grid_world[r1, ai] - grid_world[r0, ai]
                da = grid_world[ri, a1] - grid_world[ri, a0]
                n = np.cross(dr, da)
                n_len = float(np.linalg.norm(n))
                if n_len < 1e-8:
                    n = rot @ np.array([0.0, 0.0, 1.0], dtype=np.float64)
                    n_len = float(np.linalg.norm(n)) or 1.0
                grid_norm[ri, ai] = n / n_len

        for ri in range(n_rings + 1):
            frac_r = ri / n_rings
            for ai in range(n_radial + 1):
                frac_a = ai / n_radial
                theta = frac_a * arc_span
                wv = grid_world[ri, ai]
                wn = grid_norm[ri, ai]
                positions.append((float(wv[0]), float(wv[1]), float(wv[2])))
                normals.append((float(wn[0]), float(wn[1]), float(wn[2])))

                # Polar-to-cartesian UV mapping inside [0.04, 0.96] so outer edges stay feathered
                u = 0.5 + 0.45 * frac_r * math.cos(theta)
                v = 0.05 + 0.88 * frac_r * math.sin(theta)
                if flip_u:
                    u = 1.0 - u
                uvs.append((float(u), float(v)))
                colors.append(_torch_vertex_tint(float(wv[0])))

        stride = n_radial + 1
        for ri in range(n_rings):
            for ai in range(n_radial):
                v00 = base_vert + ri * stride + ai
                v10 = base_vert + (ri + 1) * stride + ai
                v11 = base_vert + (ri + 1) * stride + (ai + 1)
                v01 = base_vert + ri * stride + (ai + 1)
                indices.extend([v00, v10, v11, v00, v11, v01])

    return (
        np.array(positions, dtype=np.float32),
        np.array(normals, dtype=np.float32),
        np.array(uvs, dtype=np.float32),
        np.array(colors, dtype=np.float32),
        np.array(indices, dtype=np.uint16),
    )


def write_glb(
    path: Path,
    positions: np.ndarray,
    normals: np.ndarray,
    uvs: np.ndarray,
    colors: np.ndarray,
    indices: np.ndarray,
) -> None:
    """Write a minimal, valid, deterministic glTF 2.0 binary (.glb) file."""
    chunks: list[bytes] = []
    buffer_views: list[dict] = []
    accessors: list[dict] = []
    offset = 0

    def add_buffer(data: bytes, target: int) -> int:
        nonlocal offset
        pad = (-len(data)) % 4
        padded = data + b"\x00" * pad
        bv_idx = len(buffer_views)
        buffer_views.append(
            {
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(data),
                "target": target,
            }
        )
        chunks.append(padded)
        offset += len(padded)
        return bv_idx

    pos_bv = add_buffer(positions.tobytes(), 34962)
    norm_bv = add_buffer(normals.tobytes(), 34962)
    uv_bv = add_buffer(uvs.tobytes(), 34962)
    col_bv = add_buffer(colors.tobytes(), 34962)
    idx_bv = add_buffer(indices.tobytes(), 34963)

    pos_min = positions.min(axis=0).tolist()
    pos_max = positions.max(axis=0).tolist()

    accessors.append(
        {
            "bufferView": pos_bv,
            "componentType": 5126,
            "count": len(positions),
            "type": "VEC3",
            "min": pos_min,
            "max": pos_max,
        }
    )
    accessors.append(
        {
            "bufferView": norm_bv,
            "componentType": 5126,
            "count": len(normals),
            "type": "VEC3",
        }
    )
    accessors.append(
        {
            "bufferView": uv_bv,
            "componentType": 5126,
            "count": len(uvs),
            "type": "VEC2",
        }
    )
    accessors.append(
        {
            "bufferView": col_bv,
            "componentType": 5126,
            "count": len(colors),
            "type": "VEC3",
        }
    )
    accessors.append(
        {
            "bufferView": idx_bv,
            "componentType": 5123,
            "count": len(indices),
            "type": "SCALAR",
        }
    )

    bin_blob = b"".join(chunks)
    gltf = {
        "asset": {"version": "2.0", "generator": "treasury-cobwebs-builder-v1"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "treasury_cobwebs_built", "mesh": 0}],
        "meshes": [
            {
                "name": "treasury_cobwebs_built",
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
        "bufferViews": buffer_views,
        "accessors": accessors,
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (-len(json_bytes)) % 4
    json_bytes += b" " * json_pad

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_hdr = struct.pack("<II", len(json_bytes), 0x4E4F534A)
    bin_hdr = struct.pack("<II", len(bin_blob), 0x004E4942)

    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "wb") as f:
        f.write(header)
        f.write(json_hdr)
        f.write(json_bytes)
        f.write(bin_hdr)
        f.write(bin_blob)


def _value_noise(x: np.ndarray, y: np.ndarray, freq: float, seed: int) -> np.ndarray:
    """Fast deterministic 2D smooth value noise in [0, 1]."""
    gx = x * freq
    gy = y * freq
    ix = np.floor(gx).astype(np.int32)
    iy = np.floor(gy).astype(np.int32)
    fx = gx - ix
    fy = gy - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)

    def h(px: np.ndarray, py: np.ndarray) -> np.ndarray:
        n = (
            px.astype(np.uint64) * np.uint64(374761393)
            + py.astype(np.uint64) * np.uint64(668265263)
            + np.uint64(seed) * np.uint64(1442695041)
        ) & np.uint64(0xFFFFFFFF)
        n = ((n ^ (n >> np.uint64(13))) * np.uint64(1274126177)) & np.uint64(0xFFFFFFFF)
        n = n ^ (n >> np.uint64(16))
        return (n.astype(np.float64) / 4294967295.0)

    v00 = h(ix, iy)
    v10 = h(ix + 1, iy)
    v01 = h(ix, iy + 1)
    v11 = h(ix + 1, iy + 1)
    return (v00 * (1.0 - ux) + v10 * ux) * (1.0 - uy) + (v01 * (1.0 - ux) + v11 * ux) * uy


def _fbm(x: np.ndarray, y: np.ndarray, seed: int = 41) -> np.ndarray:
    acc = np.zeros_like(x)
    amp = 0.5
    freq = 3.5
    for i in range(4):
        acc += amp * _value_noise(x, y, freq, seed + i * 19)
        freq *= 2.05
        amp *= 0.5
    return acc


def build_cobweb_texture(size: int = 512) -> Image.Image:
    """
    Generate a 512x512 RGBA ancient tomb cobweb veil texture:
      - Organic irregular tension anchor threads + sagging torn catenary cross-strands
      - Soft wispy dusty gauze patches + tiny caught limestone dust specks
      - Feathered alpha fading cleanly to 0 well before all borders and fan cut edges
    """
    lin = (np.arange(size, dtype=np.float64) + 0.5) / size
    u, v = np.meshgrid(lin, lin)  # u in [0,1] left->right, v in [0,1] bottom->top (flipY=false)

    # Polar coordinates around bottom-center anchor (0.5, 0.05)
    dx = (u - 0.5) / 0.45
    dy = (v - 0.05) / 0.88
    r = np.sqrt(dx * dx + dy * dy)
    theta = np.arctan2(dy, dx)  # 0 .. pi

    # Domain warp for organic irregularity (never mechanical radial spokes or grids)
    wx = _fbm(u, v, seed=101) - 0.5
    wy = _fbm(u + 3.7, v + 1.9, seed=211) - 0.5
    wu = u + wx * 0.075
    wv = v + wy * 0.075

    # Patch mask: natural torn holes & dense dusty pockets
    patch_fbm = _fbm(wu * 1.4, wv * 1.4, seed=307)
    patch_mask = np.clip((patch_fbm - 0.24) / 0.52, 0.0, 1.0)
    tear_mask = np.clip((_fbm(wu * 2.6 + 5.1, wv * 2.6 + 2.3, seed=409) - 0.28) / 0.40, 0.0, 1.0)

    # 1. Irregular organic tangled tomb gossamer filaments (zero cartoon radial wheel)
    f1 = 1.0 - np.abs(np.sin(wv * 30.0 + wu * 11.5 + np.sin(wu * 16.0) * 1.45))
    f2 = 1.0 - np.abs(np.sin(wu * 36.0 - wv * 23.0 + np.cos(wv * 17.5) * 1.50))
    f3 = 1.0 - np.abs(np.sin((wu * 0.8 + wv * 1.1) * 24.0 + np.sin((wu - wv) * 14.0) * 1.35))
    f4 = 1.0 - np.abs(np.sin((wu * 1.2 - wv * 0.6) * 44.0 + np.cos(wu * 21.0) * 1.15))
    f1 = np.power(np.clip(f1, 0.0, 1.0), 16.0)
    f2 = np.power(np.clip(f2, 0.0, 1.0), 16.0)
    f3 = np.power(np.clip(f3, 0.0, 1.0), 20.0)
    f4 = np.power(np.clip(f4, 0.0, 1.0), 24.0)

    # 2. A few loose asymmetric sagging drapery strands (like ancient hanging dust-laden cobweb tassels)
    drapery = np.zeros_like(u)
    drape_specs = [
        (0.26, 0.42, 0.16, 0.0070, 0.65),
        (0.58, 0.56, 0.22, 0.0080, 0.58),
        (0.42, 0.72, 0.18, 0.0065, 0.52),
        (0.71, 0.34, 0.14, 0.0060, 0.48),
    ]
    for u0, v0, sag_amp, width, weight in drape_specs:
        # Gently sagging catenary curve across the veil
        curve_v = v0 + sag_amp * np.cosh((u - u0) * 3.2) - sag_amp + wy * 0.06
        d_c = np.abs(v - curve_v)
        strand = np.exp(-((d_c / width) ** 2))
        break_mask = np.clip((_fbm(u * 4.5 + u0 * 9.0, v * 4.5, seed=601) - 0.22) / 0.48, 0.0, 1.0)
        drapery = np.maximum(drapery, strand * break_mask * weight)

    # 3. Soft dusty gauze wisps & tiny caught limestone dust specks
    gauze = 0.20 * patch_mask * (0.42 + 0.58 * _fbm(wu * 2.8, wv * 2.8, seed=523)) * (0.4 + 0.6 * tear_mask)
    speck_noise = _value_noise(u, v, 64.0, seed=617)
    specks = np.where(speck_noise > 0.93, (speck_noise - 0.93) / 0.07, 0.0) * (f1 + f2 + drapery + gauze) * 0.90

    silk = (f1 * 0.42 + f2 * 0.36 + f3 * 0.26 + f4 * 0.18) * (0.30 + 0.70 * patch_mask)
    raw_alpha = np.clip(silk + drapery * 0.68 + gauze + specks, 0.0, 1.0)

    # 4. Smooth feathered edge masks: radial outer fade, anchor fade, and both fan side edges
    radial_fade = np.clip((0.96 - r) / 0.36, 0.0, 1.0)
    radial_fade = radial_fade * radial_fade * (3.0 - 2.0 * radial_fade)
    inner_fade = np.clip((r - 0.04) / 0.14, 0.0, 1.0)
    side_lo = np.clip((theta - 0.06) / 0.26, 0.0, 1.0)
    side_hi = np.clip((math.pi * 0.88 - 0.06 - theta) / 0.26, 0.0, 1.0)
    border_u = np.clip(np.minimum(u, 1.0 - u) / 0.05, 0.0, 1.0)
    border_v = np.clip(np.minimum(v, 1.0 - v) / 0.05, 0.0, 1.0)

    edge_mask = radial_fade * inner_fade * side_lo * side_hi * border_u * border_v
    # Calibrate final opacity to match subtle, wispy tomb atmosphere (~0.52 peak alpha)
    alpha = np.clip(raw_alpha * edge_mask * 0.56, 0.0, 1.0)

    # Color: warm dusty ancient tomb silk (parchment-limestone grey-beige with brighter caught dust flecks)
    dust_var = _fbm(u * 3.5, v * 3.5, seed=733)
    bright = 0.74 + 0.20 * dust_var + 0.16 * np.clip(drapery + specks, 0.0, 1.0)
    a_ch = np.clip(alpha * 255.0, 0.0, 255.0).astype(np.uint8)
    # Zero RGB on fully transparent pixels for clean lossless PNG compression
    vis = a_ch > 0
    r_ch = np.where(vis, np.clip(bright * 204.0, 0.0, 255.0), 0.0).astype(np.uint8)
    g_ch = np.where(vis, np.clip(bright * 195.0, 0.0, 255.0), 0.0).astype(np.uint8)
    b_ch = np.where(vis, np.clip(bright * 180.0, 0.0, 255.0), 0.0).astype(np.uint8)

    rgba = np.stack([r_ch, g_ch, b_ch, a_ch], axis=-1)
    # Pillow row 0 is top; with flipY=false in Three.js, UV v=0 is top row in image memory
    return Image.fromarray(rgba, mode="RGBA")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pos, norm, uv, col, idx = build_cobweb_geometry()
    write_glb(GLB_PATH, pos, norm, uv, col, idx)
    img = build_cobweb_texture(320)
    img.save(ALBEDO_PATH, format="PNG", optimize=True, compress_level=9)

    normal_path = OUT_DIR / "cobwebs_normal.png"
    orm_path = OUT_DIR / "cobwebs_orm.png"
    Image.new("RGB", (128, 128), (128, 128, 255)).save(
        normal_path, format="PNG", optimize=True, compress_level=9
    )
    Image.new("RGB", (128, 128), (255, 245, 0)).save(
        orm_path, format="PNG", optimize=True, compress_level=9
    )

    print(f"Wrote {GLB_PATH.relative_to(REPO_ROOT)}: {GLB_PATH.stat().st_size:,} B ({len(idx)//3} tris, {len(pos)} verts)")
    print(f"Wrote {ALBEDO_PATH.relative_to(REPO_ROOT)}: {ALBEDO_PATH.stat().st_size:,} B ({img.size[0]}x{img.size[1]} RGBA)")
    print(f"Wrote {normal_path.relative_to(REPO_ROOT)}: {normal_path.stat().st_size:,} B (128x128 RGB)")
    print(f"Wrote {orm_path.relative_to(REPO_ROOT)}: {orm_path.stat().st_size:,} B (128x128 RGB)")


if __name__ == "__main__":
    main()
