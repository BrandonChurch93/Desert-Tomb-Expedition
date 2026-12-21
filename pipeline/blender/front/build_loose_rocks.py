#!/usr/bin/env python3
"""
Rule 56 committed generator for Area 2 Tomb Front loose desert sandstone boulders
(`front.loose-rocks-and-boulders`).

Outputs under public/assets/front/:
  - loose_rocks.glb   (17 fractured, cleaved desert sandstone boulders: 8 canyon-mouth rocks
                       from world/layout.json Area 2 + 9 foreground court framing boulders)

Reuses committed public/assets/front/slot_canyon_{albedo,normal,orm}.png maps (0 B extra textures,
0 extra draw calls when merged with slot_canyon onto front_slot_canyon_walls).
Every boulder has unique UV scale/offset/rotation so adjacent rocks never read as texture repeats.
Deterministic: fixed seeds, zero external data dependencies.
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path
from typing import List, Tuple

import numpy as np

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "front"


def clamp01(v: float) -> float:
    return 0.0 if v < 0.0 else (1.0 if v > 1.0 else v)


def unit_sphere_mesh(u_segs: int, v_segs: int) -> Tuple[List[Tuple[float, float, float]], List[Tuple[int, int, int]]]:
    verts: List[Tuple[float, float, float]] = []
    # Top pole
    verts.append((0.0, 1.0, 0.0))
    for iv in range(1, v_segs):
        phi = math.pi * (iv / v_segs)
        sp = math.sin(phi)
        cp = math.cos(phi)
        for iu in range(u_segs):
            th = 2.0 * math.pi * (iu / u_segs)
            verts.append((sp * math.cos(th), cp, sp * math.sin(th)))
    # Bottom pole
    verts.append((0.0, -1.0, 0.0))

    tris: List[Tuple[int, int, int]] = []
    # Top cap
    for iu in range(u_segs):
        nxt = (iu + 1) % u_segs
        tris.append((0, 1 + nxt, 1 + iu))
    # Middle bands
    for iv in range(v_segs - 2):
        r0 = 1 + iv * u_segs
        r1 = r0 + u_segs
        for iu in range(u_segs):
            nxt = (iu + 1) % u_segs
            a, b = r0 + iu, r0 + nxt
            c, d = r1 + iu, r1 + nxt
            tris.append((a, b, d))
            tris.append((a, d, c))
    # Bottom cap
    bot = len(verts) - 1
    last_ring = 1 + (v_segs - 2) * u_segs
    for iu in range(u_segs):
        nxt = (iu + 1) % u_segs
        tris.append((bot, last_ring + iu, last_ring + nxt))
    return verts, tris


def build_boulders() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    # 8 FRONT_LOOSE_ROCKS from world/layout.json Area 2 + 9 foreground court framing boulders
    # Format: (cx, cy, cz, sx, sy, sz, sunlit, hero_detail)
    specs = [
        # 8 layout canyon-mouth rocks
        (-2.60, -0.93, 9.00, 0.90, 0.54, 0.72, False, False),
        (-1.90, -1.11, 7.40, 0.50, 0.30, 0.40, False, False),
        (2.90, -0.84, 8.60, 1.20, 0.72, 0.96, False, False),
        (2.00, -1.02, 9.40, 0.60, 0.36, 0.48, False, False),
        (-0.90, -1.16, 10.60, 0.40, 0.24, 0.32, False, False),
        (-0.90, -1.08, 11.20, 1.00, 0.60, 0.80, False, False),
        (0.90, -1.14, 10.80, 0.50, 0.30, 0.40, False, False),
        (-1.00, -1.16, 11.60, 0.30, 0.18, 0.24, False, False),
        # 9 foreground court/canyon-mouth framing boulders (margins |x| >= 0.98, clear of walking route)
        (-1.52, -0.68, 3.82, 0.68, 0.42, 0.56, False, True),
        (-1.62, -0.78, 4.62, 0.88, 0.50, 0.68, False, True),
        (-1.08, -1.04, 4.72, 0.42, 0.24, 0.34, False, True),
        (-1.86, -1.04, 5.75, 0.92, 0.56, 0.74, False, False),
        (-1.24, -1.13, 6.35, 0.48, 0.26, 0.38, False, False),
        (1.46, -0.70, 4.35, 0.98, 0.54, 0.74, False, True),
        (0.98, -0.88, 4.52, 0.44, 0.24, 0.36, False, True),
        (1.72, -0.86, 5.55, 0.98, 0.56, 0.76, False, False),
        (1.26, -1.11, 6.20, 0.48, 0.26, 0.38, False, False),
    ]

    rng = np.random.default_rng(48702)
    sun_dir = np.array([-0.46, 0.78, -0.42], dtype=np.float64)
    sun_dir /= np.linalg.norm(sun_dir)

    all_pos: List[Tuple[float, float, float]] = []
    all_norm: List[Tuple[float, float, float]] = []
    all_uv: List[Tuple[float, float]] = []
    all_col: List[Tuple[float, float, float]] = []
    all_idx: List[int] = []

    for r_i, (cx, cy, cz, sx, sy, sz, sunlit, hero_detail) in enumerate(specs):
        u_segs, v_segs = (8, 5) if hero_detail else (6, 4)
        base_verts, base_tris = unit_sphere_mesh(u_segs, v_segs)

        pA = float(rng.uniform(0.0, 2.0 * math.pi))
        pB = float(rng.uniform(0.0, 2.0 * math.pi))
        pC = float(rng.uniform(0.0, 2.0 * math.pi))
        skew_x = float(rng.uniform(-0.22, 0.22))
        skew_z = float(rng.uniform(-0.22, 0.22))
        yaw = float(rng.uniform(0.0, 2.0 * math.pi))
        pitch = float(rng.uniform(-0.07, 0.07))
        roll = float(rng.uniform(-0.07, 0.07))

        # Unique per-rock UV transform so adjacent boulders sample completely different regions of slot_canyon_albedo.png
        uv_off_u = float(rng.uniform(0.0, 1.0))
        uv_off_v = float(rng.uniform(0.0, 1.0))
        uv_scale = float(rng.uniform(1.6, 2.6))
        uv_ang = float(rng.uniform(0.0, 2.0 * math.pi))
        c_ua, s_ua = math.cos(uv_ang), math.sin(uv_ang)

        # Five planar sandstone cleavage half-spaces
        raw_planes = [
            ((math.cos(pA), 0.36, math.sin(pA)), 0.29),
            ((math.cos(pB), -0.10, math.sin(pB)), 0.31),
            ((math.cos(pC), 0.78, math.sin(pC)), 0.26),
            ((-math.sin(pA + 1.05), 0.24, math.cos(pB - 0.85)), 0.30),
            ((math.cos(pB + 2.10), 0.08, math.sin(pC - 1.40)), 0.32),
        ]
        planes = []
        for (pnx, pny, pnz), pd in raw_planes:
            inv = 1.0 / math.hypot(pnx, pny, pnz)
            planes.append(((pnx * inv, pny * inv, pnz * inv), pd))

        # Rotation matrix (Z * Y * X)
        cyw, syw = math.cos(yaw), math.sin(yaw)
        cp, sp = math.cos(pitch), math.sin(pitch)
        cr, sr = math.cos(roll), math.sin(roll)

        def rot_pt(x: float, y: float, z: float) -> Tuple[float, float, float]:
            # Pitch X
            y1 = y * cp - z * sp
            z1 = y * sp + z * cp
            # Yaw Y
            x2 = x * cyw + z1 * syw
            z2 = -x * syw + z1 * cyw
            # Roll Z
            x3 = x2 * cr - y1 * sr
            y3 = x2 * sr + y1 * cr
            return (x3, y3, z2)

        local_pts: List[Tuple[float, float, float]] = []
        local_uvs: List[Tuple[float, float]] = []
        for nx, ny, nz in base_verts:
            lobe = (
                math.sin(nx * 2.8 + pA) * math.cos(nz * 2.5 - pB) * 0.085
                + math.sin(nz * 3.6 - nx * 2.3 + pC) * 0.05
            )
            strata = (
                math.tanh(math.sin(ny * 10.4 + pA) * 3.1) * 0.075
                + math.tanh(math.sin(ny * 19.5 + nx * 2.4 + pC) * 2.4) * 0.032
            )
            crag = math.sin(nx * 5.0 + nz * 4.5 + pB) * math.cos(ny * 5.6 - nx * 3.5 + pC) * 0.055
            base_flare = (-0.15 - ny) * 0.16 if ny < -0.15 else 0.0
            scale_r = max(0.56, 1.0 + lobe + strata + crag + base_flare)

            px = nx * 0.5 * scale_r
            py = ny * 0.5 * scale_r
            pz = nz * 0.5 * scale_r
            for (pnx, pny, pnz), pd in planes:
                over = px * pnx + py * pny + pz * pnz - pd
                if over > 0.0:
                    cut = over * 0.96
                    px -= pnx * cut
                    py -= pny * cut
                    pz -= pnz * cut

            vx = (px + ny * 0.5 * skew_x) * sx
            vy = py * sy
            vz = (pz + ny * 0.5 * skew_z) * sz
            if vy > sy * 0.21:
                vy = sy * 0.21 + (vy - sy * 0.21) * 0.14
            if vy < -sy * 0.48:
                vy = -sy * 0.48

            rx, ry, rz = rot_pt(vx, vy, vz)
            local_pts.append((rx, ry, rz))

            # Unique rotated & offset UVs across slot_canyon_albedo.png
            u0 = (rx + rz * 0.65) * uv_scale
            v0 = (ry + rz * 0.35) * uv_scale
            local_uvs.append((uv_off_u + u0 * c_ua - v0 * s_ua, uv_off_v + u0 * s_ua + v0 * c_ua))

        # Compute smooth area-weighted vertex normals
        n_accum = np.zeros((len(local_pts), 3), dtype=np.float64)
        pts_np = np.asarray(local_pts, dtype=np.float64)
        for ia, ib, ic in base_tris:
            e1 = pts_np[ib] - pts_np[ia]
            e2 = pts_np[ic] - pts_np[ia]
            fn = np.cross(e1, e2)
            n_accum[ia] += fn
            n_accum[ib] += fn
            n_accum[ic] += fn
        lens = np.linalg.norm(n_accum, axis=1, keepdims=True)
        n_accum = np.where(lens > 1e-8, n_accum / np.maximum(lens, 1e-8), np.array([0.0, 1.0, 0.0]))

        is_silhouetted = (not sunlit) and (cz > 3.15 - cx * 0.46)
        corridor_depth = clamp01((cz - 4.8) / 5.5)
        rock_y = cy - sy * 0.14

        base_idx = len(all_pos)
        for vi, (lx, ly, lz) in enumerate(local_pts):
            fnx, fny, fnz = float(n_accum[vi, 0]), float(n_accum[vi, 1]), float(n_accum[vi, 2])
            sun_dot = max(0.0, fnx * float(sun_dir[0]) + fny * float(sun_dir[1]) + fnz * float(sun_dir[2]))
            rim_dot = max(0.0, fny * 0.68 - fnz * 0.56 - fnx * 0.22)
            base_t = clamp01((-ly / max(0.08, sy) - 0.02) / 0.40)
            base_ao = 1.0 - base_t * 0.76
            bed_step = math.tanh(math.sin(ly * 28.0 + pA + lx * 1.6) * 3.1)
            fracture = math.sin(lx * 9.2 - lz * 7.4 + pB) * 0.11
            strata_band = 0.78 + 0.25 * bed_step + fracture
            ridge_catch = (1.0 - abs(fny - 0.60) / 0.26) * 0.34 if 0.34 < fny < 0.86 else 0.0
            top_dust = clamp01((fny - 0.54) / 0.42) * (0.72 + 0.28 * math.sin(lx * 7.0 + lz * 5.5 + pC))

            if is_silhouetted:
                att = 1.0 - corridor_depth * 0.34
                r = (0.14 + (sun_dot * 0.18 + rim_dot * 0.28 + ridge_catch * 0.24) * att + top_dust * 0.12) * base_ao * strata_band
                g = (0.09 + (sun_dot * 0.12 + rim_dot * 0.18 + ridge_catch * 0.16) * att + top_dust * 0.09) * base_ao * strata_band
                b = (0.05 + (sun_dot * 0.06 + rim_dot * 0.09 + ridge_catch * 0.08) * att + top_dust * 0.04) * base_ao * strata_band
            else:
                r = (0.76 + sun_dot * 0.52 + rim_dot * 0.22 + ridge_catch * 0.34 + top_dust * 0.22) * base_ao * strata_band
                g = (0.52 + sun_dot * 0.40 + rim_dot * 0.15 + ridge_catch * 0.24 + top_dust * 0.18) * base_ao * strata_band
                b = (0.28 + sun_dot * 0.22 + rim_dot * 0.08 + ridge_catch * 0.12 + top_dust * 0.10) * base_ao * strata_band

            all_pos.append((cx + lx, rock_y + ly, cz + lz))
            all_norm.append((fnx, fny, fnz))
            all_uv.append(local_uvs[vi])
            all_col.append((min(1.0, max(0.0, r)), min(1.0, max(0.0, g)), min(1.0, max(0.0, b))))

        for ia, ib, ic in base_tris:
            all_idx.extend([base_idx + ia, base_idx + ib, base_idx + ic])

    pos_arr = np.asarray(all_pos, dtype=np.float32)
    norm_arr = np.asarray(all_norm, dtype=np.float32)
    uv_arr = np.asarray(all_uv, dtype=np.float32)
    col_u8 = np.zeros((len(all_pos), 4), dtype=np.uint8)
    col_u8[:, :3] = (np.clip(np.asarray(all_col, dtype=np.float32), 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8)
    col_u8[:, 3] = 255
    idx_arr = np.asarray(all_idx, dtype=np.uint16)
    return pos_arr, norm_arr, uv_arr, col_u8, idx_arr


def write_glb(
    out_path: Path,
    pos: np.ndarray,
    norm: np.ndarray,
    uv: np.ndarray,
    col_u8: np.ndarray,
    idx: np.ndarray,
) -> int:
    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    chunks = [pos.tobytes(), norm.tobytes(), uv.tobytes(), col_u8.tobytes(), idx.tobytes()]
    offsets, lengths = [], []
    buf = bytearray()
    for ch in chunks:
        offsets.append(len(buf))
        lengths.append(len(ch))
        buf.extend(pad4(ch))

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/blender/front/build_loose_rocks.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "front_loose_rocks_hero", "mesh": 0}],
        "meshes": [
            {
                "name": "front_loose_rocks_hero",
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
                "min": pos.min(axis=0).tolist(),
                "max": pos.max(axis=0).tolist(),
            },
            {"bufferView": 1, "componentType": 5126, "count": len(norm), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uv), "type": "VEC2"},
            {
                "bufferView": 3,
                "componentType": 5121,
                "normalized": True,
                "count": len(col_u8),
                "type": "VEC4",
            },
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

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(header + chunk0 + chunk1)
    return out_path.stat().st_size


def main() -> None:
    pos, norm, uv, col_u8, idx = build_boulders()
    glb_p = OUT_DIR / "loose_rocks.glb"
    glb_bytes = write_glb(glb_p, pos, norm, uv, col_u8, idx)
    print(f"loose_rocks.glb: {glb_bytes:>7d} B  ({len(pos)} verts, {len(idx)//3} tris; budget 25,000 B)")


if __name__ == "__main__":
    main()
