#!/usr/bin/env python3
"""
Deterministic pure-Python builder for Area 8 Burial Chamber hammered-gold walls,
star vault/frieze maps, flanking rayed sun discs, and arched star vault cove
(part id: burial.gold-sheet-walls-of-the-burial-chamber).

Reproduces the existing build-of-record parameters and texel densities (Ruling 490aq):
  - public/assets/burial/chamber/burial_gold_{albedo,normal,orm}.png  (1024x1024, 617.5 texels/m)
  - public/assets/burial/chamber/burial_star_{albedo,normal,orm}.png  (1024x1024, 409.6 texels/m)
  - public/assets/burial/chamber/burial_trim_{albedo,normal,orm}.png  (512x256,   914.1 texels/m)
  - public/assets/burial/chamber/burial_side_sun_disks.glb            (2 flanking 28-ray sun discs)
  - public/assets/burial/chamber/burial_star_vault_cove.glb           (192-tri arched star vault)
  - Updates public/assets/burial/chamber/manifest.json bytes & sha256 for the regenerated maps.

Zero bpy imports; requires only numpy and Pillow. Two consecutive runs produce
byte-identical sha256 hashes on every output file.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path
from typing import List, Optional, Tuple

import numpy as np
from PIL import Image, ImageDraw

REPO_ROOT = Path(__file__).resolve().parents[2]
CHAMBER_DIR = REPO_ROOT / "public" / "assets" / "burial" / "chamber"
MANIFEST_PATH = CHAMBER_DIR / "manifest.json"


def save_png(img: Image.Image, path: Path) -> None:
    img.save(path, format="PNG", optimize=True, compress_level=9)


def tileable_value_noise(h: int, w: int, fy: int, fx: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    grid = rng.random((fy, fx), dtype=np.float64)
    y = np.linspace(0.0, fy, h, endpoint=False)
    x = np.linspace(0.0, fx, w, endpoint=False)
    xi = np.floor(x).astype(np.int32)
    yi = np.floor(y).astype(np.int32)
    xf = x - xi
    yf = y - yi
    u = xf * xf * (3.0 - 2.0 * xf)
    v = yf * yf * (3.0 - 2.0 * yf)
    x0 = xi % fx
    x1 = (xi + 1) % fx
    y0 = yi % fy
    y1 = (yi + 1) % fy
    v00 = grid[np.ix_(y0, x0)]
    v10 = grid[np.ix_(y0, x1)]
    v01 = grid[np.ix_(y1, x0)]
    v11 = grid[np.ix_(y1, x1)]
    top = v00 * (1.0 - u[None, :]) + v10 * u[None, :]
    bot = v01 * (1.0 - u[None, :]) + v11 * u[None, :]
    return top * (1.0 - v[:, None]) + bot * v[:, None]


def tileable_hammer_cells(size: int, cells: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    pts_x = (np.arange(cells)[None, :] + 0.16 + 0.68 * rng.random((cells, cells))) / cells
    pts_y = (np.arange(cells)[:, None] + 0.16 + 0.68 * rng.random((cells, cells))) / cells
    u = np.linspace(0.0, 1.0, size, endpoint=False)[None, :]
    v = np.linspace(0.0, 1.0, size, endpoint=False)[:, None]
    cx = np.floor(u * cells).astype(np.int32) % cells
    cy = np.floor(v * cells).astype(np.int32) % cells
    dmin = np.full((size, size), 1e9, dtype=np.float64)
    for dy in (-1, 0, 1):
        ny = (cy + dy) % cells
        for dx in (-1, 0, 1):
            nx = (cx + dx) % cells
            ddx = u - pts_x[ny, nx]
            ddx -= np.round(ddx)
            ddy = v - pts_y[ny, nx]
            ddy -= np.round(ddy)
            dmin = np.minimum(dmin, ddx * ddx + ddy * ddy)
    d = np.sqrt(dmin) * cells
    return np.clip(d * d * 0.78, 0.0, 1.0)


def height_to_normal(height: np.ndarray, strength: float) -> Image.Image:
    dh_dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5
    dh_dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5
    nx = -dh_dx * strength
    ny = dh_dy * strength  # Y-up tangent space
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    rgb = np.stack([nx * inv_len * 0.5 + 0.5, ny * inv_len * 0.5 + 0.5, nz * inv_len * 0.5 + 0.5], axis=-1)
    return Image.fromarray(np.clip(rgb * 255.0 + 0.5, 0, 255).astype(np.uint8), mode="RGB")


def bake_gold_maps(size: int = 1024) -> None:
    """Reproduce burial_gold_{albedo,normal,orm}.png (1024x1024, 617.5 texels/m)."""
    u = np.linspace(0.0, 1.0, size, endpoint=False)[None, :]
    v = np.linspace(0.0, 1.0, size, endpoint=False)[:, None]

    # Broad warm sheet mottling + full-spectrum hand-hammered foil micro-relief (4..512 cycles/tile)
    n_broad = tileable_value_noise(size, size, 4, 4, seed=8101)
    n_med = tileable_value_noise(size, size, 12, 12, seed=8102)
    n_mid = tileable_value_noise(size, size, 32, 32, seed=8107)
    n_fine = tileable_value_noise(size, size, 64, 64, seed=8103)
    n_micro = tileable_value_noise(size, size, 128, 128, seed=8104)
    n_ultra = tileable_value_noise(size, size, 256, 256, seed=8108)
    n_grain = tileable_value_noise(size, size, 512, 512, seed=8109)
    peen_l = tileable_hammer_cells(size, 18, seed=8105)
    peen_s = tileable_hammer_cells(size, 48, seed=8106)

    # Crisp perimeter foil seam groove (~1.1% width, matching existing 1024px burial_gold_albedo)
    edge = np.minimum(np.minimum(u, 1.0 - u), np.minimum(v, 1.0 - v))
    seam = np.clip((0.011 - edge) / 0.011, 0.0, 1.0)
    seam_s = seam * seam * (3.0 - 2.0 * seam)

    # Albedo: match build-of-record mean [220.5, 170.7, 81.0], std [14.5, 11.3, 5.4], seam min [111, 86, 41]
    mottle = 0.68 * n_broad + 0.22 * n_med + 0.10 * n_fine
    sheet_var = (mottle - 0.5) * 0.19
    base_scale = (1.0 + sheet_var) * (1.0 - 0.48 * seam_s)
    r = np.clip(224.0 * base_scale, 0.0, 255.0)
    g = np.clip(173.5 * base_scale, 0.0, 255.0)
    b = np.clip(82.5 * base_scale, 0.0, 255.0)
    alb = Image.fromarray(np.stack([r, g, b], axis=-1).astype(np.uint8), mode="RGB")
    save_png(alb, CHAMBER_DIR / "burial_gold_albedo.png")

    # Normal: full-spectrum hammered foil relief + micro-grain + bevelled foil seam
    # Matches build-of-record std ~[23.9, 23.9, 7.0], p10 ~98, p90 ~157, hf ~24.2
    height = (
        0.30 * peen_l
        + 0.22 * peen_s
        + 0.18 * n_med
        + 0.18 * n_mid
        + 0.18 * n_fine
        + 0.18 * n_micro
        + 0.19 * n_ultra
        + 0.145 * n_grain
        - 0.30 * seam_s
    )
    save_png(height_to_normal(height, strength=8.8), CHAMBER_DIR / "burial_gold_normal.png")

    # ORM: R=255 (AO=1), G=roughness mean ~92.8 (0.364) std ~21.3 p10 ~64 p90 ~120 hf ~4.2, B=metalness ~255
    rough_hf = (n_fine - 0.5) * 42.0 + (n_micro - 0.5) * 52.0 + (n_ultra - 0.5) * 48.0 + (n_grain - 0.5) * 32.0
    rough = np.clip(
        82.0 + (0.5 - mottle) * 80.0 + (0.5 - peen_l) * 18.0 + rough_hf + 95.0 * seam_s,
        42.0,
        221.0,
    )
    metal = np.clip(255.0 - 38.0 * seam_s, 217.0, 255.0)
    ao = np.full((size, size), 255.0, dtype=np.float64)
    orm = Image.fromarray(np.stack([ao, rough, metal], axis=-1).astype(np.uint8), mode="RGB")
    save_png(orm, CHAMBER_DIR / "burial_gold_orm.png")


def star_polygon(cx: float, cy: float, r_outer: float, r_inner: float, rot: float) -> List[Tuple[float, float]]:
    pts: List[Tuple[float, float]] = []
    for k in range(10):
        ang = rot + k * math.pi / 5.0 - math.pi / 2.0
        rad = r_outer if (k % 2 == 0) else r_inner
        pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
    return pts


def bake_star_maps(size: int = 1024) -> None:
    """Reproduce burial_star_{albedo,normal,orm}.png (1024x1024, 409.6 texels/m)."""
    n_broad = tileable_value_noise(size, size, 4, 4, seed=8201)
    n_fine = tileable_value_noise(size, size, 24, 24, seed=8202)
    plaster = 0.72 * n_broad + 0.28 * n_fine

    # Deep midnight lapis-indigo plaster matching build-of-record [15..22, 21..30, 43..56]
    r = np.clip(16.0 + plaster * 10.0, 0.0, 255.0)
    g = np.clip(23.0 + plaster * 12.0, 0.0, 255.0)
    b = np.clip(47.0 + plaster * 16.0, 0.0, 255.0)

    # 38 deterministic scattered 5-point gold-leaf stars (tileable across edges)
    mask_img = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask_img)
    rng = np.random.default_rng(8209)
    # Stratified 6x6 + 2 jittered grid for even distribution without clumping
    stars: List[Tuple[float, float, float, float]] = []
    for gy in range(6):
        for gx in range(6):
            cx = (gx + 0.18 + 0.64 * float(rng.random())) / 6.0 * size
            cy = (gy + 0.18 + 0.64 * float(rng.random())) / 6.0 * size
            rad = float(rng.uniform(13.0, 23.0))
            rot = float(rng.uniform(-0.35, 0.35))
            stars.append((cx, cy, rad, rot))
    for _ in range(2):
        stars.append((float(rng.uniform(0.1, 0.9)) * size, float(rng.uniform(0.1, 0.9)) * size, 17.0, 0.12))

    for cx, cy, rad, rot in stars:
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                px, py = cx + ox, cy + oy
                if -rad <= px <= size + rad and -rad <= py <= size + rad:
                    draw.polygon(star_polygon(px, py, rad, rad * 0.42, rot), fill=255)

    star_mask = np.array(mask_img, dtype=np.float64) / 255.0
    # Soft 1px anti-alias via box blur
    star_soft = (
        star_mask
        + np.roll(star_mask, 1, axis=0)
        + np.roll(star_mask, -1, axis=0)
        + np.roll(star_mask, 1, axis=1)
        + np.roll(star_mask, -1, axis=1)
    ) / 5.0

    # Gold-leaf star tint [212, 168, 78]
    r_out = r * (1.0 - star_soft) + (208.0 + 10.0 * n_fine) * star_soft
    g_out = g * (1.0 - star_soft) + (164.0 + 10.0 * n_fine) * star_soft
    b_out = b * (1.0 - star_soft) + (76.0 + 6.0 * n_fine) * star_soft
    alb = Image.fromarray(np.clip(np.stack([r_out, g_out, b_out], axis=-1), 0, 255).astype(np.uint8), mode="RGB")
    save_png(alb, CHAMBER_DIR / "burial_star_albedo.png")

    # Normal: subtle plaster grain + raised gold-leaf star edges
    h_map = 0.08 * n_fine + 0.55 * star_soft
    save_png(height_to_normal(h_map, strength=3.2), CHAMBER_DIR / "burial_star_normal.png")

    # ORM: R=255, G=217 (plaster) -> 102 (gold star), B=0 (plaster) -> 255 (gold star)
    ao = np.full((size, size), 255.0, dtype=np.float64)
    rough = 217.0 * (1.0 - star_soft) + 102.0 * star_soft
    metal = 255.0 * star_soft
    orm = Image.fromarray(np.clip(np.stack([ao, rough, metal], axis=-1), 0, 255).astype(np.uint8), mode="RGB")
    save_png(orm, CHAMBER_DIR / "burial_star_orm.png")


def bake_trim_maps(w: int = 512, h: int = 256) -> None:
    """Reproduce burial_trim_{albedo,normal,orm}.png (512x256, 914.1 texels/m)."""
    n_var = tileable_value_noise(h, w, 4, 8, seed=8301)
    n_fine = tileable_value_noise(h, w, 16, 32, seed=8302)

    y = np.linspace(0.0, 1.0, h, endpoint=False)[:, None]
    x = np.linspace(0.0, 1.0, w, endpoint=False)[None, :]

    # Top half (y < 0.50): gold top border (0..0.055), midnight indigo star frieze (0.055..0.445), gold mid border (0.445..0.545)
    # Bottom half (y >= 0.545): dark basalt band (0.545..0.945) with double gold zigzag, gold bottom border (0.945..1.0)
    is_top_indigo = (y >= 0.055) & (y < 0.445)
    is_bot_basalt = (y >= 0.545) & (y < 0.945)
    gold_border = (~is_top_indigo) & (~is_bot_basalt)

    # Two crisp 5-point gold stars in top indigo frieze (x=0.25 and x=0.75, y=0.25)
    star_img = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(star_img)
    for sx in (w * 0.25, w * 0.75):
        draw.polygon(star_polygon(sx, h * 0.25, 36.0, 14.5, 0.0), fill=255)
    star_mask = np.array(star_img, dtype=np.float64) / 255.0

    # Double gold zigzag chevron across bottom dark basalt band (8 cycles across width)
    phase = (x * 8.0) % 1.0
    tri = 1.0 - np.abs(phase * 2.0 - 1.0)  # 0..1 sawtooth
    y_zig1 = 0.605 + tri * 0.225
    y_zig2 = 0.670 + tri * 0.225
    d1 = np.abs(y - y_zig1)
    d2 = np.abs(y - y_zig2)
    zig_mask = np.clip(1.0 - np.minimum(d1, d2) / 0.011, 0.0, 1.0) * is_bot_basalt.astype(np.float64)

    gold_mask = np.clip(gold_border.astype(np.float64) + star_mask + zig_mask, 0.0, 1.0)

    # Background colors: indigo [20, 28, 56], dark basalt [28, 28, 28]
    bg_r = np.where(is_top_indigo, 20.0 + 4.0 * n_var, 28.0 + 5.0 * n_fine)
    bg_g = np.where(is_top_indigo, 28.0 + 5.0 * n_var, 28.0 + 5.0 * n_fine)
    bg_b = np.where(is_top_indigo, 56.0 + 6.0 * n_var, 28.0 + 5.0 * n_fine)

    # Gold trim color matching record [228, 178, 84]
    gm = 0.90 + 0.14 * n_var
    g_r = np.clip(226.0 * gm, 0.0, 255.0)
    g_g = np.clip(176.0 * gm, 0.0, 255.0)
    g_b = np.clip(83.0 * gm, 0.0, 255.0)

    r_out = bg_r * (1.0 - gold_mask) + g_r * gold_mask
    g_out = bg_g * (1.0 - gold_mask) + g_g * gold_mask
    b_out = bg_b * (1.0 - gold_mask) + g_b * gold_mask
    alb = Image.fromarray(np.clip(np.stack([r_out, g_out, b_out], axis=-1), 0, 255).astype(np.uint8), mode="RGB")
    save_png(alb, CHAMBER_DIR / "burial_trim_albedo.png")

    h_map = 0.06 * n_fine + 0.65 * gold_mask
    save_png(height_to_normal(h_map, strength=4.5), CHAMBER_DIR / "burial_trim_normal.png")

    ao = np.full((h, w), 255.0, dtype=np.float64)
    bg_rough = np.where(is_top_indigo, 217.0, 105.0)
    rough = bg_rough * (1.0 - gold_mask) + 92.0 * gold_mask
    metal = 255.0 * gold_mask
    orm = Image.fromarray(np.clip(np.stack([ao, rough, metal], axis=-1), 0, 255).astype(np.uint8), mode="RGB")
    save_png(orm, CHAMBER_DIR / "burial_trim_orm.png")


def write_simple_glb(
    out_path: Path,
    mesh_name: str,
    mat_name: str,
    pos: np.ndarray,
    nrm: np.ndarray,
    uv0: np.ndarray,
    idx: np.ndarray,
    col0: Optional[np.ndarray] = None,
) -> None:
    pos = np.ascontiguousarray(pos, dtype=np.float32)
    nrm = np.ascontiguousarray(nrm, dtype=np.float32)
    uv0 = np.ascontiguousarray(uv0, dtype=np.float32)
    idx = np.ascontiguousarray(idx, dtype=np.uint32)

    chunks = [pos.tobytes(), nrm.tobytes(), uv0.tobytes()]
    attrs = {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}
    if col0 is not None:
        col0 = np.ascontiguousarray(col0, dtype=np.float32)
        chunks.append(col0.tobytes())
        attrs["COLOR_0"] = 3
    idx_acc = len(chunks)
    chunks.append(idx.tobytes())

    offsets = []
    cur = 0
    for c in chunks:
        offsets.append((cur, len(c)))
        cur += len(c)
    bin_blob = b"".join(chunks)
    bin_blob += b"\x00" * ((4 - (len(bin_blob) % 4)) % 4)

    buffer_views = []
    for k, (off, ln) in enumerate(offsets):
        target = 34963 if k == idx_acc else 34962
        buffer_views.append({"buffer": 0, "byteOffset": off, "byteLength": ln, "target": target})

    accessors = [
        {
            "bufferView": 0,
            "componentType": 5126,
            "count": len(pos),
            "type": "VEC3",
            "min": [float(v) for v in pos.min(axis=0)],
            "max": [float(v) for v in pos.max(axis=0)],
        },
        {"bufferView": 1, "componentType": 5126, "count": len(nrm), "type": "VEC3"},
        {"bufferView": 2, "componentType": 5126, "count": len(uv0), "type": "VEC2"},
    ]
    if col0 is not None:
        accessors.append({"bufferView": 3, "componentType": 5126, "count": len(col0), "type": "VEC3"})
    accessors.append({"bufferView": idx_acc, "componentType": 5125, "count": len(idx), "type": "SCALAR"})

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_gold_walls.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": mesh_name, "mesh": 0}],
        "materials": [
            {
                "name": mat_name,
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "metallicFactor": 1.0,
                    "roughnessFactor": 1.0,
                },
                "emissiveFactor": [0.0, 0.0, 0.0],
            }
        ],
        "meshes": [{"name": mesh_name, "primitives": [{"attributes": attrs, "indices": idx_acc, "material": 0}]}],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_bytes += b" " * ((4 - (len(json_bytes) % 4)) % 4)
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    glb = (
        struct.pack("<4sII", b"glTF", 2, total_len)
        + struct.pack("<II", len(json_bytes), 0x4E4F534A)
        + json_bytes
        + struct.pack("<II", len(bin_blob), 0x004E4942)
        + bin_blob
    )
    out_path.write_bytes(glb)


def build_star_vault_cove_glb() -> int:
    """Reproduce burial_vault_coves (192 tris, 1 draw call) from loader.ts parameters."""
    segs, z_segs = 16, 6
    z_min, z_max = -112.46, -105.04
    positions, uvs, colors = [], [], []
    for i in range(segs + 1):
        t = i / segs
        theta = t * math.pi
        x = -math.cos(theta) * 3.10
        sin_t = math.sin(theta)
        y = -0.18 + (sin_t ** 0.72) * 0.84
        shade = 0.36 + 0.94 * (sin_t ** 1.45)
        for j in range(z_segs + 1):
            tz = j / z_segs
            z = z_min + (z_max - z_min) * tz
            positions.append((x, y, z))
            uvs.append((t * 2.4, tz * 3.2))
            colors.append((shade * 0.88, shade * 1.00, shade * 1.24))

    indices = []
    stride = z_segs + 1
    for i in range(segs):
        for j in range(z_segs):
            a = i * stride + j
            b = a + 1
            c = (i + 1) * stride + j
            d = c + 1
            indices.extend((a, c, b, b, c, d))

    pos = np.array(positions, dtype=np.float32)
    idx = np.array(indices, dtype=np.uint32)
    # Compute smooth vertex normals
    nrm = np.zeros_like(pos)
    tris = idx.reshape(-1, 3)
    e1 = pos[tris[:, 1]] - pos[tris[:, 0]]
    e2 = pos[tris[:, 2]] - pos[tris[:, 0]]
    fn = np.cross(e1, e2)
    for k in range(3):
        np.add.at(nrm, tris[:, k], fn)
    ln = np.linalg.norm(nrm, axis=1, keepdims=True)
    nrm = np.divide(nrm, np.maximum(ln, 1e-8))

    write_simple_glb(
        CHAMBER_DIR / "burial_star_vault_cove.glb",
        mesh_name="burial_vault_coves",
        mat_name="burial_star_vault_cove",
        pos=pos,
        nrm=nrm,
        uv0=np.array(uvs, dtype=np.float32),
        idx=idx,
        col0=np.array(colors, dtype=np.float32),
    )
    return len(indices) // 3


def build_side_sun_disks_glb() -> int:
    """Reproduce burial_side_sun_disks (2 flanking 28-ray sun discs at x=+-3.035, y=-1.68, z=-110.65)."""
    all_pos: List[Tuple[float, float, float]] = []
    all_nrm: List[Tuple[float, float, float]] = []
    all_uv0: List[Tuple[float, float]] = []
    all_idx: List[int] = []

    def add_mesh(verts_l: np.ndarray, nrms_l: np.ndarray, uvs_l: np.ndarray, tris_l: np.ndarray, side: int) -> None:
        rot_y = math.pi / 2.0 if side < 0 else -math.pi / 2.0
        cy, sy = math.cos(rot_y), math.sin(rot_y)
        tx, ty, tz = side * 3.035, -1.68, -110.65
        base = len(all_pos)
        for v, n, u in zip(verts_l, nrms_l, uvs_l):
            wx = v[0] * cy + v[2] * sy + tx
            wy = v[1] + ty
            wz = -v[0] * sy + v[2] * cy + tz
            nx = n[0] * cy + n[2] * sy
            ny = n[1]
            nz = -n[0] * sy + n[2] * cy
            ln = math.sqrt(nx * nx + ny * ny + nz * nz)
            if ln > 1e-8:
                nx, ny, nz = nx / ln, ny / ln, nz / ln
            all_pos.append((wx, wy, wz))
            all_nrm.append((nx, ny, nz))
            all_uv0.append((float(u[0]), float(u[1])))
        for t in tris_l:
            all_idx.extend((base + int(t[0]), base + int(t[1]), base + int(t[2])))

    def make_dome(radius: float, z_scale: float, z_off: float, w_seg: int = 20, h_seg: int = 10):
        verts, nrms, uvs, tris = [], [], [], []
        for iy in range(h_seg + 1):
            phi = (iy / h_seg) * (math.pi * 0.5)
            sp, cp = math.sin(phi), math.cos(phi)
            for ix in range(w_seg + 1):
                th = (ix / w_seg) * 2.0 * math.pi
                ct, st = math.cos(th), math.sin(th)
                x = radius * sp * ct
                y = radius * sp * st
                z = radius * cp * z_scale + z_off
                verts.append((x, y, z))
                nrms.append((sp * ct, sp * st, cp / max(z_scale, 0.1)))
                uvs.append((0.5 + 0.32 * sp * ct, 0.5 + 0.32 * sp * st))
        stride = w_seg + 1
        for iy in range(h_seg):
            for ix in range(w_seg):
                a = iy * stride + ix
                b = a + 1
                c = (iy + 1) * stride + ix
                d = c + 1
                tris.append((a, c, b))
                tris.append((b, c, d))
        return np.array(verts), np.array(nrms), np.array(uvs), np.array(tris)

    def make_torus(R: float, r: float, z_off: float, rad_seg: int, tub_seg: int):
        verts, nrms, uvs, tris = [], [], [], []
        for j in range(rad_seg + 1):
            v_ang = (j / rad_seg) * 2.0 * math.pi
            cv, sv = math.cos(v_ang), math.sin(v_ang)
            for i in range(tub_seg + 1):
                u_ang = (i / tub_seg) * 2.0 * math.pi
                cu, su = math.cos(u_ang), math.sin(u_ang)
                x = (R + r * cv) * cu
                y = (R + r * cv) * su
                z = r * sv + z_off
                verts.append((x, y, z))
                nrms.append((cv * cu, cv * su, sv))
                uvs.append((0.2 + 0.6 * (i / tub_seg), 0.2 + 0.6 * (j / rad_seg)))
        stride = tub_seg + 1
        for j in range(rad_seg):
            for i in range(tub_seg):
                a = j * stride + i
                b = a + 1
                c = (j + 1) * stride + i
                d = c + 1
                tris.append((a, b, c))
                tris.append((b, d, c))
        return np.array(verts), np.array(nrms), np.array(uvs), np.array(tris)

    def make_ray(ang: float, is_long: bool):
        length = 0.40 if is_long else 0.28
        rad = 0.032 if is_long else 0.026
        r_base = 0.26
        r_tip = r_base + length
        z_mid = 0.02
        z_h = rad * 0.35
        ca, sa = math.cos(ang), math.sin(ang)
        tx, ty = -sa, ca
        p_l = (r_base * ca - rad * tx, r_base * sa - rad * ty, z_mid)
        p_r = (r_base * ca + rad * tx, r_base * sa + rad * ty, z_mid)
        p_f = (r_base * ca, r_base * sa, z_mid + z_h)
        p_b = (r_base * ca, r_base * sa, z_mid - z_h)
        p_t = (r_tip * ca, r_tip * sa, z_mid)
        verts = np.array([p_l, p_f, p_r, p_b, p_t], dtype=np.float64)
        tris = np.array([(0, 4, 1), (1, 4, 2), (2, 4, 3), (3, 4, 0), (0, 1, 2), (0, 2, 3)])
        # Flat facet normals
        fv, fn, fu, ft = [], [], [], []
        for fi, t in enumerate(tris):
            a, b, c = verts[t[0]], verts[t[1]], verts[t[2]]
            n = np.cross(b - a, c - a)
            base = fi * 3
            fv.extend([a, b, c])
            fn.extend([n, n, n])
            fu.extend([(0.3, 0.3), (0.5, 0.7), (0.7, 0.3)])
            ft.append((base, base + 1, base + 2))
        return np.array(fv), np.array(fn), np.array(fu), np.array(ft)

    dome = make_dome(0.24, 0.34, 0.016, 20, 10)
    outer_ring = make_torus(0.255, 0.024, 0.028, 10, 24)
    inner_ring = make_torus(0.215, 0.012, 0.036, 8, 22)

    for side in (-1, 1):
        add_mesh(*dome, side)
        add_mesh(*outer_ring, side)
        add_mesh(*inner_ring, side)
        for i in range(28):
            ang = (i / 28.0) * 2.0 * math.pi
            add_mesh(*make_ray(ang, i % 2 == 0), side)

    write_simple_glb(
        CHAMBER_DIR / "burial_side_sun_disks.glb",
        mesh_name="burial_side_sun_disks",
        mat_name="burial_side_sun_disk_gold",
        pos=np.array(all_pos, dtype=np.float32),
        nrm=np.array(all_nrm, dtype=np.float32),
        uv0=np.array(all_uv0, dtype=np.float32),
        idx=np.array(all_idx, dtype=np.uint32),
    )
    return len(all_idx) // 3


def update_manifest() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    total_bytes = 0
    for f in manifest["files"]:
        p = REPO_ROOT / f["path"]
        data = p.read_bytes()
        f["bytes"] = len(data)
        f["sha256"] = hashlib.sha256(data).hexdigest()
        total_bytes += len(data)
    manifest["totals"]["bytes"] = total_bytes
    manifest["totals"]["megabytes"] = round(total_bytes / (1024 * 1024), 3)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    bake_gold_maps(1024)
    bake_star_maps(1024)
    bake_trim_maps(512, 256)
    vault_tris = build_star_vault_cove_glb()
    disks_tris = build_side_sun_disks_glb()
    update_manifest()

    out_files = [
        CHAMBER_DIR / "burial_gold_albedo.png",
        CHAMBER_DIR / "burial_gold_normal.png",
        CHAMBER_DIR / "burial_gold_orm.png",
        CHAMBER_DIR / "burial_star_albedo.png",
        CHAMBER_DIR / "burial_star_normal.png",
        CHAMBER_DIR / "burial_star_orm.png",
        CHAMBER_DIR / "burial_trim_albedo.png",
        CHAMBER_DIR / "burial_trim_normal.png",
        CHAMBER_DIR / "burial_trim_orm.png",
        CHAMBER_DIR / "burial_side_sun_disks.glb",
        CHAMBER_DIR / "burial_star_vault_cove.glb",
        MANIFEST_PATH,
    ]
    print(f"GLB tris: burial_side_sun_disks={disks_tris}, burial_star_vault_cove={vault_tris}")
    tot = 0
    for p in out_files:
        data = p.read_bytes()
        tot += len(data)
        print(f"  {p.relative_to(REPO_ROOT)}  {len(data):>9d} B  sha256={hashlib.sha256(data).hexdigest()}")
    print(f"Regenerated subset total: {tot:,} B ({tot/1024/1024:.2f} MB)")


if __name__ == "__main__":
    main()
