#!/usr/bin/env python3
"""
Rule 56 / Ruling 538ak committed generator for Area 2 Tomb Front canyon & court sand floor
(`front_canyon_court_ground`, registered under `front.sand-drifts-heaps-and-cones`).

Outputs under public/assets/front/:
  - canyon_court_ground.glb  (sculpted continuous wind-rippled straight + 35-deg bent canyon sand floor)

Reuses the already-loaded `sand_drifts` baked PBR sand atlas (`sand_drifts_albedo/normal/orm`,
top half v in [0.006, 0.490]) with zero extra textures and zero new shader programs.
Preserves the exact layout footprint (straight z in [0, 22.0], bent z in [17.5, 28.6] with
exact canyon-mouth edge at z_local = 4.40 / [4.589, 28.553]) and Escape night-apron clearances.

Deterministic: zero randomness, pure analytical sculpting.
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path
from typing import Tuple

import numpy as np

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "front"

# Exact layout constants from src/world/front/spec.ts (FRONT_SOLIDS)
STRAIGHT_CENTRE = (0.0, -1.35, 11.0)
STRAIGHT_SIZE = (7.0, 0.3, 22.0)

BENT_CENTRE = (2.065, -1.35, 24.949)
BENT_SIZE = (2.5, 0.3, 9.6)
BENT_TURN_DEG = 35.0
BENT_MAX_Z_LOCAL = 5.45


def clamp(v: float, lo: float, hi: float) -> float:
    return lo if v < lo else (hi if v > hi else v)


def smoothstep(e0: float, e1: float, v: float) -> float:
    t = clamp((v - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def mouth_feather_rgb(wz: float, wall_ao: float) -> Tuple[float, float, float]:
    """Matches src/world/front/index.ts canyon-throat -> Dig Camp sunlit mouth color feather."""
    u = clamp((wz - 23.2) / 5.4, 0.0, 1.0)
    m = u * u * (3.0 - 2.0 * u)
    r = (0.90 + (0.75 - 0.90) * m) * wall_ao
    g = (0.86 + (0.85 - 0.86) * m) * wall_ao
    b = (0.82 + (1.48 - 0.82) * m) * wall_ao
    return (r, g, b)


def build_straight_grid() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Sculpted straight court & inner canyon floor (x in [-3.5, 3.5], z in [0.0, 22.0])."""
    nx = 15
    nz = 33
    sx, sy, sz = STRAIGHT_SIZE
    cx, cy, cz = STRAIGHT_CENTRE

    xs = np.linspace(-sx * 0.5, sx * 0.5, nx, dtype=np.float64)
    # Non-uniform Z spacing: coarser under front_sand_drifts_hero (z <= 17.0), denser in visible corridor (17.0..22.0)
    z_a = np.linspace(0.0, 17.0, 13, endpoint=False, dtype=np.float64)
    z_b = np.linspace(17.0, 22.0, nz - 13, dtype=np.float64)
    wzs = np.concatenate([z_a, z_b])

    verts = np.zeros((nx * nz, 3), dtype=np.float32)
    uvs = np.zeros((nx * nz, 2), dtype=np.float32)
    cols = np.zeros((nx * nz, 3), dtype=np.float32)

    for iz, wz in enumerate(wzs):
        tail_t = clamp((wz - 16.8) / 1.0, 0.0, 1.0)
        bend_tuck = clamp((wz - 20.6) / 1.1, 0.0, 1.0)
        # Base world y: -1.285 under front_sand_drifts_hero -> -1.235 in back canyon -> -1.243 under bent overlap
        base_y = (cy + 0.065) + tail_t * 0.050 - bend_tuck * 0.008
        # Sculpted ripple envelope: active in visible corridor (z = 17.6..20.2), damped cleanly before bend join
        ripple_env = smoothstep(17.5, 18.3, wz) * (1.0 - smoothstep(19.2, 20.3, wz))

        for ix, wx in enumerate(xs):
            idx = iz * nx + ix
            # Gentle 3D wind-blown sand ripples (strictly <= -1.224 so >= 9 mm below Escape's -1.215 night apron)
            ripple = (
                math.sin(wz * 10.5 + math.sin(wx * 1.9) * 0.55) * 0.0065
                + math.sin(wz * 4.8 - wx * 1.3) * 0.0040
            ) * ripple_env
            # Subtle wind-drifted talus rise right against slot-canyon wall bases (|x| > 0.95)
            wall_bank = smoothstep(0.95, 1.45, abs(wx)) * 0.011 * ripple_env
            wy = min(base_y + ripple + wall_bank, -1.224) if wz >= 17.4 else base_y

            verts[idx] = (wx, wy, wz)
            # Fold-free UVs: U repeats seamlessly along Z (wrapS = RepeatWrapping), V spans top sand atlas half cleanly
            u = wz / 2.6
            v = clamp(0.015 + 0.465 * ((wx + 1.8) / 3.6), 0.008, 0.488)
            uvs[idx] = (u, v)

            # Subtle wall-base grounding AO
            wall_ao = 1.0 - 0.14 * smoothstep(0.75, 1.45, abs(wx))
            cols[idx] = mouth_feather_rgb(wz, wall_ao)

    # CCW triangles viewed from +Y: (a, b, d), (a, d, c) where a=(ix,iz), b=(ix,iz+1), c=(ix+1,iz), d=(ix+1,iz+1)
    indices = []
    for iz in range(nz - 1):
        for ix in range(nx - 1):
            a = iz * nx + ix
            b = (iz + 1) * nx + ix
            c = iz * nx + (ix + 1)
            d = (iz + 1) * nx + (ix + 1)
            indices.extend((a, b, d, a, d, c))

    return verts, uvs, cols, np.array(indices, dtype=np.uint16)


def build_bent_grid() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Sculpted 35-deg bent canyon floor & feathered canyon-mouth sand tongue."""
    nx = 19
    nz = 37
    sx, sy, sz = BENT_SIZE
    cx, cy, cz = BENT_CENTRE
    rad = math.radians(BENT_TURN_DEG)
    bf_sin = math.sin(rad)
    bf_cos = math.cos(rad)

    x_norm = np.linspace(-1.0, 1.0, nx, dtype=np.float64)
    u_zs = np.linspace(0.0, 1.0, nz, dtype=np.float64)

    verts = np.zeros((nx * nz, 3), dtype=np.float32)
    uvs = np.zeros((nx * nz, 2), dtype=np.float32)
    cols = np.zeros((nx * nz, 3), dtype=np.float32)

    for iz, uz in enumerate(u_zs):
        # Match non-uniform z_local distribution from geometry.ts (-4.8 to +5.45)
        z_loc = -4.8 + (BENT_MAX_Z_LOCAL + 4.8) * (1.0 - math.pow(1.0 - uz, 1.45))
        inner_flare = smoothstep(0.0, 1.0, (-0.5 - z_loc) / 2.5)
        mouth_flare = smoothstep(1.2, 4.35, z_loc)
        flare_mult = 1.0 + inner_flare * 0.52 + mouth_flare * 0.55

        # Inner night-apron clearance (z_loc <= 1.5 stays at -1.235, rises to -1.200 across z_loc = 1.5..3.2)
        inner_night_drop = 1.0 - smoothstep(1.5, 3.2, z_loc)
        lip_t = smoothstep(-3.6, -4.8, z_loc)

        # Sculpted ripple envelope: full inside bent canyon, damped cleanly to 0 at mouth seam (z_loc = 3.85) & -z lip
        ripple_env = smoothstep(-3.6, -2.3, z_loc) * (1.0 - smoothstep(3.15, 3.85, z_loc))
        # Subtle talus banking against canyon wall bases (active in corridor, damped at open mouth & inner join)
        bank_env = smoothstep(-3.0, -1.5, z_loc) * (1.0 - smoothstep(2.9, 3.8, z_loc))

        for ix, xn in enumerate(x_norm):
            idx = iz * nx + ix
            x_loc = xn * (sx * 0.5) * flare_mult

            # Organic rippled mouth dive past z_loc ~ 4.45 so the canyon floor stays flush across
            # Dig Camp's mouth edge (z_loc = 4.40) and then tucks cleanly underneath open sand.
            dive_start = 4.55 + 0.24 * math.sin(x_loc * 3.1 + 0.7)
            dive_t = smoothstep(dive_start, dive_start + 0.85, z_loc)
            mouth_dive = 0.003 * (1.0 - dive_t) - dive_t * 0.038

            # Base top height (exact match to geometry.ts: cy + sy*0.5 = -1.200)
            y_base = (cy + sy * 0.5) - inner_night_drop * 0.035 + mouth_dive

            # Tuck outer side wings under the canyon-mouth cliff cheeks (|x_loc| > 1.55) so
            # no pale edge tabs protrude beside the walls while the full mouth width blends seamlessly.
            side_tuck = 0.0
            if z_loc > 3.0 and abs(x_loc) > 1.55:
                side_tuck = smoothstep(1.55, 2.05, abs(x_loc)) * smoothstep(3.0, 4.2, z_loc) * 0.085

            # Sculpted 3D wind-blown sand ripples + organic cross-corridor dune undulation
            ripple = (
                math.sin(z_loc * 11.2 + math.sin(x_loc * 2.0) * 0.60) * 0.0075
                + math.sin(z_loc * 5.1 - x_loc * 1.45) * 0.0045
                + math.cos(z_loc * 2.3 + x_loc * 0.85) * 0.0030
            ) * ripple_env

            # Gentle wind-drifted sand banking against both canyon walls (outside central walkable track |x| > 0.78)
            wall_bank = smoothstep(0.78, 1.32, abs(x_loc)) * 0.022 * bank_env

            wy = y_base - side_tuck + ripple + wall_bank
            # Hard night-escape ceiling in inner bent corridor (z_loc <= 1.55): strictly <= -1.224 (< -1.215 night apron)
            if z_loc <= 1.55:
                wy = min(wy, -1.224)
            # Keep mouth edge flush with Camp apron (<= -1.198)
            if z_loc >= 4.10:
                wy = min(wy, -1.198)

            # Rotate by +35 deg around Y around BENT_CENTRE (matches Three.js makeTransform turnYDeg = 35)
            wx = cx + x_loc * bf_cos + z_loc * bf_sin
            wz = cz - x_loc * bf_sin + z_loc * bf_cos

            verts[idx] = (wx, wy, wz)

            # Continuous world-aligned fold-free UVs matching straightFloor seamlessly across the bend join
            u = wz / 2.6
            v = clamp(0.015 + 0.465 * ((x_loc + 1.8) / 3.6), 0.008, 0.488)
            uvs[idx] = (u, v)

            # Subtle wall-base grounding contact AO (eased out at open mouth z_loc >= 3.8)
            open_ease = 1.0 - smoothstep(3.6, 4.7, z_loc) * 0.85
            wall_ao = 1.0 - 0.16 * smoothstep(0.70, 1.35, abs(x_loc)) * open_ease
            cols[idx] = mouth_feather_rgb(wz, wall_ao)

    indices = []
    for iz in range(nz - 1):
        for ix in range(nx - 1):
            a = iz * nx + ix
            b = (iz + 1) * nx + ix
            c = iz * nx + (ix + 1)
            d = (iz + 1) * nx + (ix + 1)
            indices.extend((a, b, d, a, d, c))

    return verts, uvs, cols, np.array(indices, dtype=np.uint16)


def compute_smooth_normals(pos: np.ndarray, idx: np.ndarray) -> np.ndarray:
    norm = np.zeros_like(pos, dtype=np.float64)
    tris = idx.reshape(-1, 3)
    p0 = pos[tris[:, 0]].astype(np.float64)
    p1 = pos[tris[:, 1]].astype(np.float64)
    p2 = pos[tris[:, 2]].astype(np.float64)
    fn = np.cross(p1 - p0, p2 - p0)
    for k in range(3):
        np.add.at(norm, tris[:, k], fn)
    lens = np.linalg.norm(norm, axis=1, keepdims=True)
    lens = np.where(lens < 1e-12, 1.0, lens)
    return (norm / lens).astype(np.float32)


def write_glb(
    out_path: Path,
    pos: np.ndarray,
    norm: np.ndarray,
    uv: np.ndarray,
    col_f32: np.ndarray,
    idx: np.ndarray,
) -> int:
    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    chunks = [pos.tobytes(), norm.tobytes(), uv.tobytes(), col_f32.tobytes(), idx.tobytes()]
    offsets = []
    lengths = []
    buf = bytearray()
    for ch in chunks:
        offsets.append(len(buf))
        lengths.append(len(ch))
        buf.extend(pad4(ch))

    p_min = pos.min(axis=0).tolist()
    p_max = pos.max(axis=0).tolist()

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/blender/front/build_canyon_court_ground.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "front_canyon_court_ground", "mesh": 0}],
        "meshes": [
            {
                "name": "front_canyon_court_ground",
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
        "buffers": [{"byteLength": len(buf)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": lengths[0], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": lengths[1], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": lengths[2], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": lengths[3], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[4], "byteLength": lengths[4], "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(pos),
                "type": "VEC3",
                "min": p_min,
                "max": p_max,
            },
            {"bufferView": 1, "componentType": 5126, "count": len(norm), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uv), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5126, "count": len(col_f32), "type": "VEC3"},
            {"bufferView": 4, "componentType": 5123, "count": len(idx), "type": "SCALAR"},
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(buf)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    chunk0 = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    chunk1 = struct.pack("<II", len(buf), 0x004E4942) + bytes(buf)

    out_path.write_bytes(header + chunk0 + chunk1)
    return out_path.stat().st_size


def main() -> None:
    p1, uv1, c1, i1 = build_straight_grid()
    p2, uv2, c2, i2 = build_bent_grid()

    n1 = compute_smooth_normals(p1, i1)
    n2 = compute_smooth_normals(p2, i2)

    pos = np.vstack([p1, p2])
    norm = np.vstack([n1, n2])
    uv = np.vstack([uv1, uv2])
    col = np.vstack([c1, c2])
    idx = np.concatenate([i1, (i2.astype(np.uint32) + len(p1)).astype(np.uint16)])

    glb_p = OUT_DIR / "canyon_court_ground.glb"
    glb_bytes = write_glb(glb_p, pos, norm, uv, col, idx)
    print(f"canyon_court_ground.glb: {glb_bytes} B ({len(pos)} verts, {len(idx)//3} tris)")
    print(f"  bounds min: {pos.min(axis=0).round(4).tolist()}")
    print(f"  bounds max: {pos.max(axis=0).round(4).tolist()}")


if __name__ == "__main__":
    main()
