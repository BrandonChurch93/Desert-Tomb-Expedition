#!/usr/bin/env python3
"""Build sculpted floor sand mound and wall/pedestal dust drifts for Area 6 (`keyroom.right-sand-mound`).

Generates:
  - public/assets/keyroom/right_sand_mound.glb (node/mesh: keyroom_right_sand_mound)
  - public/assets/keyroom/right_sand_mound_albedo.webp (512x512 RGBA feathered desert sand)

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

FLOOR_Y = -3.5 + 0.002
PED_CX, PED_CZ = -0.6, -68.0
PED_SX, PED_SZ = 0.8, 0.8


def build_sand_drift(
    rx: float,
    rz: float,
    peak_h: float,
    phase_a: float,
    phase_b: float,
    rings: int,
    segs: int,
    tx: float,
    ty: float,
    tz: float,
    rot_y: float,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build a wind-rippled feathered sand drift dome in world space."""
    positions = [[0.0, peak_h, 0.0]]
    uvs = [[0.5, 0.5]]

    for r in range(1, rings + 1):
        t = r / rings
        profile = math.pow(math.cos(t * math.pi * 0.5), 2.1)
        for s in range(segs):
            theta = (s / segs) * math.pi * 2.0
            lobe = (
                1.0
                + 0.14 * math.sin(theta * 2.0 + phase_a)
                + 0.09 * math.cos(theta * 3.0 + phase_b)
            )
            rad_scale = t * (0.88 + 0.12 * lobe)
            px = math.cos(theta) * rx * rad_scale
            pz = math.sin(theta) * rz * rad_scale
            ripple = (
                math.sin(t * 14.0 + theta * 2.0 + phase_a) * 0.0025 * (1.0 - t)
                if t < 0.85
                else 0.0
            )
            py = max(0.001, peak_h * profile * (0.90 + 0.10 * lobe) + ripple)
            positions.append([px, py, pz])
            uvs.append([0.5 + (px / (rx * 1.05)) * 0.5, 0.5 + (pz / (rz * 1.05)) * 0.5])

    indices = []
    for s in range(segs):
        nxt = (s + 1) % segs
        indices.extend([0, 1 + nxt, 1 + s])
    for r in range(1, rings):
        row_a = 1 + (r - 1) * segs
        row_b = 1 + r * segs
        for s in range(segs):
            nxt = (s + 1) % segs
            a0 = row_a + s
            a1 = row_a + nxt
            b0 = row_b + s
            b1 = row_b + nxt
            indices.extend([a0, a1, b1, a0, b1, b0])

    pos = np.array(positions, dtype=np.float32)
    uv = np.array(uvs, dtype=np.float32)
    idx = np.array(indices, dtype=np.uint32)

    # Rotate around Y and translate to world coordinates
    cy = math.cos(rot_y)
    sy = math.sin(rot_y)
    wx = pos[:, 0] * cy + pos[:, 2] * sy + tx
    wy = pos[:, 1] + ty
    wz = -pos[:, 0] * sy + pos[:, 2] * cy + tz
    wpos = np.stack([wx, wy, wz], axis=-1).astype(np.float32)

    # Smooth vertex normals
    norms = np.zeros_like(wpos, dtype=np.float32)
    tri_idx = idx.reshape(-1, 3)
    p0 = wpos[tri_idx[:, 0]]
    p1 = wpos[tri_idx[:, 1]]
    p2 = wpos[tri_idx[:, 2]]
    fn = np.cross(p1 - p0, p2 - p0)
    np.add.at(norms, tri_idx[:, 0], fn)
    np.add.at(norms, tri_idx[:, 1], fn)
    np.add.at(norms, tri_idx[:, 2], fn)
    lens = np.linalg.norm(norms, axis=1, keepdims=True)
    norms = norms / np.maximum(lens, 1e-8)

    return wpos, norms, uv, idx


def _smooth_noise_2d(x: np.ndarray, y: np.ndarray, seed: int) -> np.ndarray:
    """Deterministic quintic-interpolated 2D value noise on continuous coordinates."""
    ix = np.floor(x).astype(np.int64)
    iy = np.floor(y).astype(np.int64)
    fx = (x - ix).astype(np.float32)
    fy = (y - iy).astype(np.float32)
    ux = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0)
    uy = fy * fy * fy * (fy * (fy * 6.0 - 15.0) + 10.0)

    def h2(gx: np.ndarray, gy: np.ndarray) -> np.ndarray:
        n = (gx * 374761393 + gy * 668265263 + seed * 1442695041) & 0xFFFFFFFF
        n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
        n = (n ^ (n >> 16)) & 0xFFFFFFFF
        return (n.astype(np.float32)) / 4294967295.0

    v00 = h2(ix, iy)
    v10 = h2(ix + 1, iy)
    v01 = h2(ix, iy + 1)
    v11 = h2(ix + 1, iy + 1)
    vx0 = v00 + (v10 - v00) * ux
    vx1 = v01 + (v11 - v01) * ux
    return vx0 + (vx1 - vx0) * uy


def _rotated_fbm(
    u: np.ndarray,
    v: np.ndarray,
    octaves: list[tuple[float, float, float, int]],
) -> np.ndarray:
    """Multi-octave rotated value-noise fBM with zero axis-aligned grid artifacts."""
    acc = np.zeros_like(u, dtype=np.float32)
    w_sum = 0.0
    for freq, amp, angle_deg, seed in octaves:
        rad = math.radians(angle_deg)
        ca, sa = math.cos(rad), math.sin(rad)
        rx = (u * ca - v * sa) * freq
        ry = (u * sa + v * ca) * freq
        acc += amp * _smooth_noise_2d(rx, ry, seed)
        w_sum += amp
    return acc / max(w_sum, 1e-6)


def build_sand_texture(out_dir: Path) -> Path:
    """Generate deterministic 512x512 RGBA feathered desert limestone sand texture matching S07."""
    size = 512
    rng = np.random.default_rng(5285)
    y_grid, x_grid = np.mgrid[0:size, 0:size].astype(np.float32)
    nx = (x_grid + 0.5) / size * 2.0 - 1.0
    ny = (y_grid + 0.5) / size * 2.0 - 1.0
    r = np.hypot(nx, ny)
    theta = np.arctan2(ny, nx)

    # Organic wind-sifted skirt lobes so the outer dust apron has no geometric rim
    lobe = (
        0.13 * np.sin(theta * 2.0 + 0.5)
        + 0.09 * np.cos(theta * 3.0 - 0.8)
        + 0.06 * np.sin(theta * 5.0 + 1.3)
    )
    u = x_grid / size
    v = y_grid / size
    # Domain-warped multi-octave rotated fBM (replaces 2-wave sine checkerboard; 8381)
    warp_x = _rotated_fbm(u, v, [(3.7, 0.65, 23.0, 5286), (7.3, 0.35, 79.0, 5287)]) - 0.5
    warp_y = _rotated_fbm(u, v, [(4.1, 0.65, 53.0, 5288), (8.1, 0.35, 131.0, 5289)]) - 0.5
    uw = u + warp_x * 0.085
    vw = v + warp_y * 0.085

    low_noise = _rotated_fbm(
        uw,
        vw,
        [
            (3.2, 0.60, 17.0, 5290),
            (6.7, 0.40, 61.0, 5291),
        ],
    )
    mid_noise = _rotated_fbm(
        uw,
        vw,
        [
            (6.5, 0.42, 11.0, 5292),
            (13.3, 0.28, 43.0, 5293),
            (25.7, 0.19, 89.0, 5294),
            (49.1, 0.11, 137.0, 5295),
        ],
    )
    fine_grain = rng.uniform(0.0, 1.0, (size, size)).astype(np.float32)

    r_eff = r / np.maximum(0.55, 0.86 + lobe + (low_noise - 0.5) * 0.16)
    base_feather = np.where(r_eff < 1.0, np.power(np.clip(1.0 - r_eff, 0.0, 1.0), 1.65), 0.0)
    grain_dust = np.where((r_eff < 1.0) & (fine_grain > 0.72) & (r_eff > 0.55), 0.14 * (1.0 - r_eff), 0.0)
    alpha = np.clip(base_feather * (0.82 + 0.24 * mid_noise) + grain_dust, 0.0, 0.92)

    # Pale chalky desert limestone sand grains + fine golden quartz catchlights + dark pebble specks
    is_pebble = (fine_grain > 0.965) & (r_eff < 0.82)
    is_sparkle = (fine_grain < 0.06) & (r_eff < 0.88)
    is_bright = fine_grain < 0.20
    tone = np.where(
        is_pebble,
        0.54,
        np.where(
            is_sparkle,
            1.32,
            np.where(is_bright, 1.18, 0.88 + mid_noise * 0.20 + (fine_grain - 0.5) * 0.12),
        ),
    )

    r_ch = np.clip((208.0 * tone) / 255.0, 0.0, 1.0)
    g_ch = np.clip((192.0 * tone) / 255.0, 0.0, 1.0)
    b_ch = np.clip((164.0 * tone) / 255.0, 0.0, 1.0)

    rgba = np.stack([r_ch, g_ch, b_ch, alpha], axis=-1)
    img = Image.fromarray((rgba * 255.0).astype(np.uint8), mode="RGBA")
    out_path = out_dir / "right_sand_mound_albedo.webp"
    img.save(out_path, format="WEBP", quality=82, method=6)
    return out_path


def write_glb(
    out_path: Path,
    pos: np.ndarray,
    norms: np.ndarray,
    uv: np.ndarray,
    idx: np.ndarray,
) -> None:
    """Write a minimal valid glTF 2.0 binary (.glb) with POSITION, NORMAL, TEXCOORD_0."""
    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    pos_b = pad4(pos.astype("<f4").tobytes())
    norm_b = pad4(norms.astype("<f4").tobytes())
    uv_b = pad4(uv.astype("<f4").tobytes())
    idx_u16 = idx.astype("<u2")
    assert int(idx.max()) < 65535
    idx_b = pad4(idx_u16.tobytes())

    chunks = [pos_b, norm_b, uv_b, idx_b]
    offsets = []
    cur = 0
    for c in chunks:
        offsets.append(cur)
        cur += len(c)
    bin_blob = b"".join(chunks)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/keyroom/build_right_sand_mound.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "keyroom_right_sand_mound"}],
        "materials": [
            {
                "name": "keyroom_sand_mound",
                "alphaMode": "BLEND",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [0.902, 0.867, 0.816, 1.0],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.96,
                },
            }
        ],
        "meshes": [
            {
                "name": "keyroom_right_sand_mound",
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
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": len(pos_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": len(norm_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": len(uv_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": len(idx_b), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": int(pos.shape[0]),
                "type": "VEC3",
                "min": pos.min(axis=0).astype(float).tolist(),
                "max": pos.max(axis=0).astype(float).tolist(),
            },
            {"bufferView": 1, "componentType": 5126, "count": int(norms.shape[0]), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": int(uv.shape[0]), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5123, "count": int(idx_u16.shape[0]), "type": "SCALAR"},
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

    drift_specs = [
        # Right-corner sifted sand mound grounding the right falling sand curtain
        (0.56, 0.48, 0.072, 0.6, -0.9, 5, 18, 0.95, FLOOR_Y, -69.58, -0.26),
        # Back-left corner & left-wall base dust line under the gear recess
        (0.46, 0.42, 0.052, 1.4, 0.7, 5, 16, -2.26, FLOOR_Y, -69.66, 0.34),
        (0.26, 0.96, 0.036, 2.1, -1.3, 4, 14, -2.42, FLOOR_Y, -68.75, 0.04),
        # Far-wall base dust drift to the left of the exit doorway
        (0.68, 0.25, 0.034, -0.8, 1.9, 4, 14, -1.46, FLOOR_Y, -69.80, -0.05),
        # Right-wall base dust drift extending forward from the right corner mound
        (0.24, 0.88, 0.032, 0.9, -2.2, 4, 14, 1.24, FLOOR_Y, -68.58, -0.04),
        # Fine-sand drift wedge tucked along the right-side apron near the entry wall
        (0.46, 0.28, 0.030, -0.6, 2.3, 4, 14, 0.92, FLOOR_Y, -66.22, -0.10),
        # 4 delicate windblown dust-drift featherings tucked around the pedestal plinth corners
        (0.46, 0.38, 0.032, 0.8, 1.1, 4, 12, PED_CX - PED_SX * 0.50 - 0.16, FLOOR_Y, PED_CZ + PED_SZ * 0.50 + 0.08, 0.62),
        (0.46, 0.38, 0.030, -1.3, 0.5, 4, 12, PED_CX + PED_SX * 0.50 + 0.16, FLOOR_Y, PED_CZ + PED_SZ * 0.50 + 0.08, -0.58),
        (0.50, 0.40, 0.034, 1.9, -0.7, 4, 12, PED_CX - PED_SX * 0.50 - 0.18, FLOOR_Y, PED_CZ - PED_SZ * 0.50 - 0.10, -0.66),
        (0.50, 0.40, 0.032, -0.4, -1.8, 4, 12, PED_CX + PED_SX * 0.50 + 0.18, FLOOR_Y, PED_CZ - PED_SZ * 0.50 - 0.10, 0.68),
    ]

    all_pos, all_norms, all_uv, all_idx = [], [], [], []
    offset = 0
    for spec in drift_specs:
        p, n, u, ix = build_sand_drift(*spec)
        all_pos.append(p)
        all_norms.append(n)
        all_uv.append(u)
        all_idx.append(ix + offset)
        offset += p.shape[0]

    pos = np.concatenate(all_pos, axis=0)
    norms = np.concatenate(all_norms, axis=0)
    uv = np.concatenate(all_uv, axis=0)
    idx = np.concatenate(all_idx, axis=0)

    glb_path = OUT_DIR / "right_sand_mound.glb"
    write_glb(glb_path, pos, norms, uv, idx)
    albedo_path = build_sand_texture(OUT_DIR)

    total = 0
    for p in (glb_path, albedo_path):
        sz = os.path.getsize(p)
        total += sz
        print(f"{p.relative_to(REPO_ROOT)}  bytes={sz}  sha256={sha256_file(p)}")
    print(f"verts={pos.shape[0]} tris={idx.shape[0] // 3} total_bytes={total}")


if __name__ == "__main__":
    main()
