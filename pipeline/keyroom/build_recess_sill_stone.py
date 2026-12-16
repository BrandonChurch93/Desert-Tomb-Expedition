#!/usr/bin/env python3
"""Build sculpted sandstone gear-recess sill, jamb, and lintel ashlar frame for Area 6.

Generates:
  - public/assets/keyroom/recess_sill_stone.glb (node/mesh: keyroom_recess_sill_stone)
  - public/assets/keyroom/recess_sill_albedo.webp (512x512 sRGB)
  - public/assets/keyroom/recess_sill_normal.webp (512x512 tangent-space normal)

Deterministic, zero bpy, pure Python + numpy + Pillow.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import struct
from pathlib import Path

import numpy as np
from PIL import Image


REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "keyroom"

SILL_Y = -2.7


def hash3(x: np.ndarray, y: np.ndarray, z: np.ndarray, seed: float) -> np.ndarray:
    v = np.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed * 19.19) * 43758.5453
    return v - np.floor(v)


def build_chiseled_block(
    w: float,
    h: float,
    d: float,
    sx: int,
    sy: int,
    sz: int,
    seed: float,
    amp: float,
    flat_top: bool,
    tx: float,
    ty: float,
    tz: float,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build a subdivided, hand-hewn sandstone ashlar block with chamfered edges."""
    faces = [
        # (+X, -X, +Y, -Y, +Z, -Z) as (axis_u, axis_v, axis_n, sign_n, su, sv)
        ((0, 0, -1), (0, 1, 0), (1, 0, 0), 1.0, sz, sy),
        ((0, 0, 1), (0, 1, 0), (1, 0, 0), -1.0, sz, sy),
        ((1, 0, 0), (0, 0, -1), (0, 1, 0), 1.0, sx, sz),
        ((1, 0, 0), (0, 0, 1), (0, 1, 0), -1.0, sx, sz),
        ((1, 0, 0), (0, 1, 0), (0, 0, 1), 1.0, sx, sy),
        ((-1, 0, 0), (0, 1, 0), (0, 0, 1), -1.0, sx, sy),
    ]
    half = np.array([w * 0.5, h * 0.5, d * 0.5], dtype=np.float32)

    all_pos = []
    all_idx = []
    vert_offset = 0

    for u_dir, v_dir, n_dir, sign_n, su, sv in faces:
        u_vec = np.array(u_dir, dtype=np.float32)
        v_vec = np.array(v_dir, dtype=np.float32)
        n_vec = np.array(n_dir, dtype=np.float32) * sign_n

        us = np.linspace(-1.0, 1.0, su + 1, dtype=np.float32)
        vs = np.linspace(-1.0, 1.0, sv + 1, dtype=np.float32)
        uu, vv = np.meshgrid(us, vs, indexing="xy")
        uu = uu.ravel()
        vv = vv.ravel()

        pts = (
            uu[:, None] * (u_vec * half)[None, :]
            + vv[:, None] * (v_vec * half)[None, :]
            + (n_vec * half)[None, :]
        )

        # Normalize to [-1, 1] for chamfer + chiseled relief
        nx = pts[:, 0] / max(half[0], 1e-5)
        ny = pts[:, 1] / max(half[1], 1e-5)
        nz = pts[:, 2] / max(half[2], 1e-5)

        edge_prox = np.maximum(
            np.minimum(np.abs(nx), np.abs(ny)),
            np.maximum(np.minimum(np.abs(ny), np.abs(nz)), np.minimum(np.abs(nx), np.abs(nz))),
        )
        chamfer = np.clip((edge_prox - 0.78) / 0.22, 0.0, 1.0)
        inward = chamfer * chamfer * (amp * 0.65)

        n1 = np.sin(pts[:, 0] * 17.3 + pts[:, 1] * 11.7 + pts[:, 2] * 14.1 + seed) * 0.55
        n2 = np.cos(pts[:, 0] * 31.1 - pts[:, 1] * 23.4 + pts[:, 2] * 27.9 + seed * 1.7) * 0.30
        n3 = (hash3(pts[:, 0], pts[:, 1], pts[:, 2], seed) - 0.5) * 0.30
        relief = (n1 + n2 + n3) * amp

        # Displace along radial / face normal direction
        disp = relief - inward
        pts = pts + n_vec[None, :] * disp[:, None]

        # Keep sill top flat for clean gear-grease seating when requested
        if flat_top and sign_n > 0.5 and n_dir == (0, 1, 0):
            pts[:, 1] = half[1] + relief * 0.14

        # Translate to world coordinates
        pts[:, 0] += tx
        pts[:, 1] += ty
        pts[:, 2] += tz

        all_pos.append(pts)

        # Build triangle indices
        row_stride = su + 1
        tris = []
        for j in range(sv):
            for i in range(su):
                a = vert_offset + j * row_stride + i
                b = a + 1
                c = a + row_stride
                d_idx = c + 1
                tris.append([a, b, d_idx])
                tris.append([a, d_idx, c])
        all_idx.append(np.array(tris, dtype=np.uint32))
        vert_offset += pts.shape[0]

    pos = np.concatenate(all_pos, axis=0).astype(np.float32)
    idx = np.concatenate(all_idx, axis=0).reshape(-1).astype(np.uint32)

    # Compute smooth per-face / averaged normals
    norms = np.zeros_like(pos, dtype=np.float32)
    tri_idx = idx.reshape(-1, 3)
    p0 = pos[tri_idx[:, 0]]
    p1 = pos[tri_idx[:, 1]]
    p2 = pos[tri_idx[:, 2]]
    fn = np.cross(p1 - p0, p2 - p0)
    np.add.at(norms, tri_idx[:, 0], fn)
    np.add.at(norms, tri_idx[:, 1], fn)
    np.add.at(norms, tri_idx[:, 2], fn)
    lens = np.linalg.norm(norms, axis=1, keepdims=True)
    norms = norms / np.maximum(lens, 1e-8)

    # World-space box-projected UVs (matching geometry.ts uvScale = 0.85)
    uv = np.zeros((pos.shape[0], 2), dtype=np.float32)
    uv_scale = 0.85
    ax = np.abs(norms[:, 0])
    ay = np.abs(norms[:, 1])
    az = np.abs(norms[:, 2])

    mask_x = (ax >= ay) & (ax >= az)
    mask_y = (~mask_x) & (ay >= az)
    mask_z = (~mask_x) & (~mask_y)

    uv[mask_x, 0] = (pos[mask_x, 2] + 69.0) * uv_scale
    uv[mask_x, 1] = (pos[mask_x, 1] + 2.0) * uv_scale
    uv[mask_y, 0] = (pos[mask_y, 2] + 69.0) * uv_scale
    uv[mask_y, 1] = (pos[mask_y, 0] + 2.5) * uv_scale
    uv[mask_z, 0] = (pos[mask_z, 0] + 2.5) * uv_scale
    uv[mask_z, 1] = (pos[mask_z, 1] + 2.0) * uv_scale

    return pos, norms, uv, idx


def bake_vertex_colors(pos: np.ndarray, norms: np.ndarray) -> np.ndarray:
    """Bake mortar joints, alcove shadow, torch-side limestone lift, and sill oil stains into COLOR_0."""
    vx = pos[:, 0]
    vy = pos[:, 1]
    vz = pos[:, 2]
    nx = norms[:, 0]
    ny = norms[:, 1]

    is_jamb = (vy > -2.66) & (vy < -1.39)
    joint_y = np.where(is_jamb, np.minimum(np.abs(vy - (-2.245)), np.abs(vy - (-1.805))), 1.0)
    joint_z = np.where(~is_jamb, np.minimum(np.abs(vz - (-69.22)), np.abs(vz - (-68.78))), 1.0)
    joint_dip = (
        np.exp(-(joint_y * joint_y) / (0.024 * 0.024)) * 0.36
        + np.exp(-(joint_z * joint_z) / (0.028 * 0.028)) * 0.34
    )

    inward_dark = np.maximum(0.0, (-2.46 - vx) / 0.30) * 0.64
    under_dark = np.maximum(0.0, -ny) * 0.42

    outer_sill_band = np.where((vy < -2.60) & (ny > 0.5), np.clip((vx + 2.74) / 0.34, 0.0, 1.0), 0.0)
    sill_front_lip = np.where((vy < -2.66) & (nx > 0.5), np.clip((vx + 2.60) / 0.22, 0.0, 1.0) * 0.24, 0.0)
    far_torch_bias = np.clip((-68.45 - vz) / 1.25, 0.0, 1.0)
    room_face_lift = np.maximum(0.0, nx) * np.clip((vx + 2.58) / 0.18, 0.0, 1.0) * (0.06 + 0.18 * far_torch_bias)
    near_jamb_shade = np.where(is_jamb & (vz > -68.62), 0.14, 0.0)

    # Rich dark machine-grease pool soaking sill top & triple front-lip drip trails (S07)
    oil_zone = (vy < -2.62) & (vx > -2.86) & (vz > -69.42) & (vz < -68.58)
    pool_main = np.exp(-np.power((vz - (-69.04)) / 0.24, 2.0))
    pool_side = np.exp(-np.power((vz - (-68.80)) / 0.14, 2.0))
    top_soak = np.maximum(0.0, ny) * np.exp(-np.power((vy - (-2.70)) / 0.06, 2.0)) * np.minimum(1.0, pool_main * 0.96 + pool_side * 0.72)
    drip_a = np.exp(-np.power((vz - (-69.06)) / 0.11, 2.0))
    drip_b = np.exp(-np.power((vz - (-68.82)) / 0.085, 2.0))
    drip_c = np.exp(-np.power((vz - (-69.22)) / 0.075, 2.0))
    lip_zone = np.exp(-np.power((vy - (-2.735)) / 0.085, 2.0))
    front_drip = np.maximum(0.0, nx) * np.minimum(1.0, drip_a * 0.92 + drip_b * 0.72 + drip_c * 0.56) * lip_zone
    oil_stain = np.where(oil_zone, np.minimum(0.88, np.maximum(top_soak * 0.86, front_drip * 0.84)), 0.0)

    top_dust_lift = (np.maximum(0.0, ny) * 0.08 + outer_sill_band * 0.08 + sill_front_lip * 0.65 + room_face_lift) * (1.0 - oil_stain * 0.88)
    block_tone = 0.86 + 0.14 * np.sin(np.floor((vy + 2.7) * 2.2) * 2.7 + np.floor((vz + 69.7) * 2.1) * 3.1 + nx * 1.4)

    shade = np.clip((block_tone + top_dust_lift - joint_dip - inward_dark - under_dark - near_jamb_shade) * (1.0 - oil_stain), 0.08, 1.04)

    colors = np.zeros((pos.shape[0], 3), dtype=np.float32)
    colors[:, 0] = np.clip(shade * (1.06 + 0.05 * far_torch_bias - 0.18 * oil_stain), 0.0, 1.0)
    colors[:, 1] = np.clip(shade * (0.95 + 0.02 * far_torch_bias - 0.16 * oil_stain), 0.0, 1.0)
    colors[:, 2] = np.clip(shade * (0.80 - 0.04 * far_torch_bias - 0.10 * oil_stain), 0.0, 1.0)
    return colors


def tiled_value_noise(size: int, period_x: int, period_y: int, rng: np.random.Generator) -> np.ndarray:
    """Fast vectorized tileable 2D smoothstep value noise."""
    grid = rng.uniform(0.0, 1.0, (period_y, period_x)).astype(np.float32)
    y_idx, x_idx = np.mgrid[0:size, 0:size].astype(np.float32)
    fx = (x_idx / size) * period_x
    fy = (y_idx / size) * period_y
    x0 = np.floor(fx).astype(np.int32) % period_x
    y0 = np.floor(fy).astype(np.int32) % period_y
    x1 = (x0 + 1) % period_x
    y1 = (y0 + 1) % period_y
    tx = fx - np.floor(fx)
    ty = fy - np.floor(fy)
    sx = tx * tx * (3.0 - 2.0 * tx)
    sy = ty * ty * (3.0 - 2.0 * ty)
    n00 = grid[y0, x0]
    n10 = grid[y0, x1]
    n01 = grid[y1, x0]
    n11 = grid[y1, x1]
    nx0 = n00 + (n10 - n00) * sx
    nx1 = n01 + (n11 - n01) * sx
    return nx0 + (nx1 - nx0) * sy


def fbm_tiled(size: int, base_px: int, base_py: int, rng: np.random.Generator, octaves: int = 3) -> np.ndarray:
    acc = np.zeros((size, size), dtype=np.float32)
    amp = 0.5
    norm = 0.0
    px, py = base_px, base_py
    for _ in range(octaves):
        acc += amp * tiled_value_noise(size, px, py, rng)
        norm += amp
        amp *= 0.5
        px *= 2
        py *= 2
    return acc / max(norm, 1e-6)


def build_textures(out_dir: Path) -> tuple[Path, Path]:
    """Generate deterministic 512x512 dressed desert limestone albedo + tangent normal WebP maps matching S07."""
    size = 512
    rng = np.random.default_rng(5284)

    broad = fbm_tiled(size, 4, 4, rng, 3)
    strata = fbm_tiled(size, 10, 44, rng, 3)
    chisel = tiled_value_noise(size, 96, 38, rng)
    chisel_fine = tiled_value_noise(size, 62, 144, rng)
    coarse_grit = tiled_value_noise(size, 68, 68, rng)
    micro_grit = tiled_value_noise(size, 128, 128, rng)
    pit_noise = tiled_value_noise(size, 64, 64, rng)
    spall_noise = fbm_tiled(size, 20, 20, rng, 3)

    pit_dip = np.where(pit_noise < 0.15, (0.15 - pit_noise) * 3.2, 0.0)
    spall_dip = np.where(spall_noise < 0.25, (0.25 - spall_noise) * 1.35, 0.0)

    # Neutral weathered desert limestone matching Key Room ashlar walls (multiplied by materials.recessStone 0xb89c78 + COLOR_0)
    r = (
        150.0
        + (broad - 0.5) * 18.0
        + (strata - 0.5) * 26.0
        + (chisel - 0.5) * 26.0
        + (chisel_fine - 0.5) * 18.0
        + (coarse_grit - 0.5) * 22.0
        + (micro_grit - 0.5) * 20.0
        - pit_dip * 62.0
        - spall_dip * 30.0
    )
    g = (
        145.0
        + (broad - 0.5) * 17.0
        + (strata - 0.5) * 24.0
        + (chisel - 0.5) * 24.0
        + (chisel_fine - 0.5) * 17.0
        + (coarse_grit - 0.5) * 20.0
        + (micro_grit - 0.5) * 18.0
        - pit_dip * 58.0
        - spall_dip * 28.0
    )
    b = (
        135.0
        + (broad - 0.5) * 15.0
        + (strata - 0.5) * 22.0
        + (chisel - 0.5) * 22.0
        + (chisel_fine - 0.5) * 15.0
        + (coarse_grit - 0.5) * 18.0
        + (micro_grit - 0.5) * 16.0
        - pit_dip * 52.0
        - spall_dip * 25.0
    )

    albedo = np.stack([np.clip(r, 0, 255), np.clip(g, 0, 255), np.clip(b, 0, 255)], axis=-1).astype(np.uint8)
    albedo_img = Image.fromarray(albedo, mode="RGB")
    albedo_path = out_dir / "recess_sill_albedo.webp"
    albedo_img.save(albedo_path, format="WEBP", quality=82, method=6)

    height = np.clip(
        0.68
        + (broad - 0.5) * 0.08
        + (strata - 0.5) * 0.13
        + (chisel - 0.5) * 0.15
        + (chisel_fine - 0.5) * 0.09
        + (coarse_grit - 0.5) * 0.11
        + (micro_grit - 0.5) * 0.08
        - pit_dip * 0.44
        - spall_dip * 0.22,
        0.0,
        1.0,
    )

    # Tangent-space normal map from tileable central differences
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 2.2
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 2.2
    nx = -dx
    ny = -dy
    nz = np.ones_like(height, dtype=np.float32)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    normal_rgb = np.stack(
        [
            np.clip((nx * inv_len) * 0.5 + 0.5, 0, 1),
            np.clip((ny * inv_len) * 0.5 + 0.5, 0, 1),
            np.clip((nz * inv_len) * 0.5 + 0.5, 0, 1),
        ],
        axis=-1,
    )
    normal_img = Image.fromarray((normal_rgb * 255.0).astype(np.uint8), mode="RGB")
    normal_path = out_dir / "recess_sill_normal.webp"
    normal_img.save(normal_path, format="WEBP", quality=84, method=6)

    return albedo_path, normal_path


def write_glb(
    out_path: Path,
    pos: np.ndarray,
    norms: np.ndarray,
    uv: np.ndarray,
    colors: np.ndarray,
    idx: np.ndarray,
) -> None:
    """Write a minimal valid glTF 2.0 binary (.glb) with POSITION, NORMAL, TEXCOORD_0, COLOR_0."""
    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    pos_b = pad4(pos.astype("<f4").tobytes())
    norm_b = pad4(norms.astype("<f4").tobytes())
    uv_b = pad4(uv.astype("<f4").tobytes())
    col_b = pad4(colors.astype("<f4").tobytes())
    idx_u16 = idx.astype("<u2")
    assert int(idx.max()) < 65535, "vertex count exceeds uint16"
    idx_b = pad4(idx_u16.tobytes())

    chunks = [pos_b, norm_b, uv_b, col_b, idx_b]
    offsets = []
    cur = 0
    for c in chunks:
        offsets.append(cur)
        cur += len(c)
    bin_blob = b"".join(chunks)

    pos_min = pos.min(axis=0).astype(float).tolist()
    pos_max = pos.max(axis=0).astype(float).tolist()

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/keyroom/build_recess_sill_stone.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "keyroom_recess_sill_stone"}],
        "materials": [
            {
                "name": "keyroom_recess_stone",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [0.722, 0.612, 0.471, 1.0],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.94,
                },
            }
        ],
        "meshes": [
            {
                "name": "keyroom_recess_sill_stone",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 0,
                            "NORMAL": 1,
                            "TEXCOORD_0": 2,
                            "COLOR_0": 3,
                        },
                        "indices": 4,
                        "material": 0,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": len(pos_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": len(norm_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": len(uv_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": len(col_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[4], "byteLength": len(idx_b), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": int(pos.shape[0]),
                "type": "VEC3",
                "min": pos_min,
                "max": pos_max,
            },
            {"bufferView": 1, "componentType": 5126, "count": int(norms.shape[0]), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": int(uv.shape[0]), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5126, "count": int(colors.shape[0]), "type": "VEC3"},
            {"bufferView": 4, "componentType": 5123, "count": int(idx_u16.shape[0]), "type": "SCALAR"},
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    if len(json_bytes) % 4:
        json_bytes += b" " * (4 - (len(json_bytes) % 4))

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob

    out_path.write_bytes(header + json_chunk + bin_chunk)


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    # 13 hand-hewn sandstone ashlar blocks forming the gear recess sill, jambs, and lintel
    block_specs = [
        # Solid rough-hewn sandstone sill slab closing the bottom of the gear recess
        (0.68, 0.16, 1.28, 3, 2, 6, 31.1, 0.010, True, -2.72, SILL_Y - 0.068, -69.0),
        # 3-block hand-hewn sandstone ashlar sill lip with overlapping joints (flush past jamb outer faces)
        (0.16, 0.165, 0.495, 2, 3, 4, 32.1, 0.010, False, -2.490, SILL_Y - 0.08, -69.445),
        (0.165, 0.162, 0.465, 2, 3, 4, 32.5, 0.010, False, -2.486, SILL_Y - 0.081, -69.0),
        (0.158, 0.165, 0.505, 2, 3, 4, 32.9, 0.010, False, -2.491, SILL_Y - 0.08, -68.545),
        # Near (front) jamb: 3 stacked ashlar blocks with alternating proudness & overlapping bed joints
        (0.150, 0.475, 0.165, 2, 4, 2, 33.2, 0.010, False, -2.518, -2.475, -68.39),
        (0.142, 0.475, 0.158, 2, 4, 2, 33.7, 0.010, False, -2.524, -2.025, -68.394),
        (0.152, 0.475, 0.168, 2, 4, 2, 34.1, 0.010, False, -2.516, -1.575, -68.39),
        # Far (back) jamb: 3 stacked ashlar blocks with alternating depth & overlapping bed joints
        (0.152, 0.475, 0.175, 2, 4, 2, 34.4, 0.010, False, -2.516, -2.475, -69.59),
        (0.144, 0.475, 0.168, 2, 4, 2, 34.9, 0.010, False, -2.522, -2.025, -69.594),
        (0.154, 0.475, 0.178, 2, 4, 2, 35.2, 0.010, False, -2.514, -1.575, -69.59),
        # 3-stone projecting lintel across recess top with overlapping joints (flush past jamb outer faces)
        (0.152, 0.180, 0.495, 2, 3, 4, 35.6, 0.010, False, -2.504, -1.295, -69.445),
        (0.165, 0.192, 0.465, 2, 3, 4, 36.1, 0.011, False, -2.496, -1.290, -69.0),
        (0.150, 0.180, 0.505, 2, 3, 4, 36.6, 0.010, False, -2.505, -1.295, -68.545),
    ]

    all_pos, all_norms, all_uv, all_idx = [], [], [], []
    offset = 0
    for spec in block_specs:
        p, n, u, ix = build_chiseled_block(*spec)
        all_pos.append(p)
        all_norms.append(n)
        all_uv.append(u)
        all_idx.append(ix + offset)
        offset += p.shape[0]

    pos = np.concatenate(all_pos, axis=0)
    norms = np.concatenate(all_norms, axis=0)
    uv = np.concatenate(all_uv, axis=0)
    idx = np.concatenate(all_idx, axis=0)
    colors = bake_vertex_colors(pos, norms)

    glb_path = OUT_DIR / "recess_sill_stone.glb"
    write_glb(glb_path, pos, norms, uv, colors, idx)
    albedo_path, normal_path = build_textures(OUT_DIR)

    total = 0
    for p in (glb_path, albedo_path, normal_path):
        sz = os.path.getsize(p)
        total += sz
        print(f"{p.relative_to(REPO_ROOT)}  bytes={sz}  sha256={sha256_file(p)}")
    print(f"verts={pos.shape[0]} tris={idx.shape[0] // 3} total_bytes={total}")


if __name__ == "__main__":
    main()
