"""Builds the Area 2 slot canyon model and surface maps (front.slot-canyon).

Usage:
  Standalone Python (numpy + Pillow):
    python3 pipeline/blender/front/build_slot_canyon.py [OUT_DIR]

  Blender headless (uses bpy mesh creation + glTF exporter when bpy is available):
    blender --background --python pipeline/blender/front/build_slot_canyon.py -- [OUT_DIR]

Outputs (default OUT_DIR = public/assets/front):
  slot_canyon.glb          (3,862 verts, 5,850 tris, POSITION/NORMAL/TEXCOORD_0/COLOR_0 with baked canyon bounce/shadow/cheek lighting)
  slot_canyon_albedo.png   (1024x1024 RGB sRGB stratified umber/sandstone/ochre sedimentary strata + crevice AO + spall grain)
  slot_canyon_normal.png   (1024x1024 RGB linear tangent-space normal)
  slot_canyon_orm.png      (1024x1024 RGB linear R=AO, G=Roughness, B=Metalness=0)

Geometry matches Area 2 world seed 1922 (config/showcase.json) exactly:
  - Upper back cliff massif above the tomb front (y = 3.75..5.35, x = -16..16)
  - Left & right battered sandstone cliff cheeks framing the portal (y = -1.8..4.5)
  - Continuous left & right court cliffs + straight slot canyon walls (z = 0.2..23.0)
  - Bent canyon leg walls (35 deg turn about +Y centred at [2.065, 0, 24.949])
"""

from __future__ import annotations

import json
import math
import os
import struct
import sys
from pathlib import Path
from typing import Callable

import numpy as np
from PIL import Image

# Canonical world-seed 1922 phase constants from SeededRandom(1922).stream('front.cliff')
P_LEFT = 2.671875029725357
P_RIGHT = 0.8779939377316914
P_BACK = 4.2353714538214335

BENT_CENTRE_X = 2.065
BENT_CENTRE_Z = 24.949
BENT_TURN_DEG = 35.0
DEG2RAD = math.pi / 180.0


def rock_strata_noise(x: float, y: float, z: float, seed_phase: float) -> float:
    s1 = math.sin(y * 1.15 + x * 0.25 + z * 0.35 + seed_phase)
    s2 = math.sin(y * 2.9 - z * 0.65 + seed_phase * 1.7) * 0.45
    v_rib = math.sin(z * 1.45 + x * 0.8 + seed_phase * 0.6) * math.cos(y * 0.45 + seed_phase)
    crag = math.sin(z * 3.1 + y * 1.7 + seed_phase * 2.3) * 0.22
    return s1 * 0.35 + s2 * 0.3 + v_rib * 0.55 + crag


def compute_vertex_normals(positions: np.ndarray, indices: np.ndarray) -> np.ndarray:
    normals = np.zeros_like(positions, dtype=np.float64)
    tris = indices.reshape(-1, 3)
    p0 = positions[tris[:, 0]].astype(np.float64)
    p1 = positions[tris[:, 1]].astype(np.float64)
    p2 = positions[tris[:, 2]].astype(np.float64)
    fn = np.cross(p1 - p0, p2 - p0)
    np.add.at(normals, tris[:, 0], fn)
    np.add.at(normals, tris[:, 1], fn)
    np.add.at(normals, tris[:, 2], fn)
    lens = np.linalg.norm(normals, axis=1, keepdims=True)
    lens = np.where(lens > 1e-12, lens, 1.0)
    return (normals / lens).astype(np.float32)


def build_sculpted_back_cliff_sheet(
    *,
    x_min: float,
    x_max: float,
    y_min: float,
    y_max: float,
    segs_x: int,
    segs_y: int,
    base_z_fn: Callable[[float, float], float],
    crag_amp: float,
    seed_phase: float,
    shade_fn: Callable[[float, float, float, float], tuple[float, float, float]],
    uv_scale: float = 3.4,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    cols = segs_x + 1
    rows = segs_y + 1
    n = cols * rows
    pos = np.zeros((n, 3), dtype=np.float32)
    uv = np.zeros((n, 2), dtype=np.float32)
    col = np.zeros((n, 3), dtype=np.float32)

    for iy in range(rows):
        ty = iy / segs_y
        y = y_min + (y_max - y_min) * ty
        for ix in range(cols):
            tx = ix / segs_x
            x = x_min + (x_max - x_min) * tx
            base_z = base_z_fn(x, y)
            raw_crag = rock_strata_noise(x, y, base_z, seed_phase)
            shelf = math.fmod(math.floor(y * 1.35) * 0.08, 0.24)
            z = base_z + raw_crag * crag_amp + shelf
            idx = iy * cols + ix
            pos[idx] = (x, y, z)
            uv[idx] = (x / uv_scale, y / uv_scale)
            col[idx] = shade_fn(x, y, z, raw_crag)

    indices: list[int] = []
    for iy in range(segs_y):
        for ix in range(segs_x):
            a = iy * cols + ix
            b = a + 1
            c = (iy + 1) * cols + ix
            d = c + 1
            indices.extend((a, b, d, a, d, c))

    idx_arr = np.array(indices, dtype=np.uint32)
    nrm = compute_vertex_normals(pos, idx_arr)
    return pos, nrm, uv, col, idx_arr


def build_sculpted_wall_sheet(
    *,
    z_start: float,
    z_end: float,
    y_min: float,
    y_max: float,
    segs_z: int,
    segs_y: int,
    side: int,
    base_x_fn: Callable[[float, float], float],
    crag_amp: float,
    seed_phase: float,
    shade_fn: Callable[[float, float, float, float], tuple[float, float, float]],
    uv_scale: float = 3.2,
    y_max_fn: Callable[[float], float] | None = None,
    z_stops: list[float] | None = None,
    crag_disp_fn: Callable[[float, float, float, float], tuple[float, float]] | None = None,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    if z_stops is not None:
        segs_z = len(z_stops) - 1
    cols = segs_z + 1
    rows = segs_y + 1
    n = cols * rows
    pos = np.zeros((n, 3), dtype=np.float32)
    uv = np.zeros((n, 2), dtype=np.float32)
    col = np.zeros((n, 3), dtype=np.float32)

    for iy in range(rows):
        ty = iy / segs_y
        for iz in range(cols):
            tz = iz / segs_z
            z = z_stops[iz] if z_stops is not None else z_start + (z_end - z_start) * tz
            local_y_max = y_max_fn(z) if y_max_fn is not None else y_max
            y = y_min + (local_y_max - y_min) * ty
            base_x = base_x_fn(z, y)
            if crag_disp_fn is not None:
                raw_crag, disp = crag_disp_fn(base_x, y, z, tz)
            else:
                raw_crag = rock_strata_noise(base_x, y, z, seed_phase)
                end_pin = min(1.0, min(tz * 6.0, (1.0 - tz) * 6.0))
                disp = raw_crag * crag_amp * (0.35 + 0.65 * end_pin)
            x = base_x - side * disp
            idx = iy * cols + iz
            pos[idx] = (x, y, z)
            uv[idx] = (z / uv_scale, y / uv_scale)
            col[idx] = shade_fn(x, y, z, raw_crag)

    indices: list[int] = []
    for iy in range(segs_y):
        for iz in range(segs_z):
            a = iy * cols + iz
            b = a + 1
            c = (iy + 1) * cols + iz
            d = c + 1
            if side == -1:
                indices.extend((a, d, b, a, c, d))
            else:
                indices.extend((a, b, d, a, d, c))

    idx_arr = np.array(indices, dtype=np.uint32)
    nrm = compute_vertex_normals(pos, idx_arr)
    return pos, nrm, uv, col, idx_arr


def transform_part_y_rot_translate(
    part: tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray],
    tx: float,
    ty: float,
    tz: float,
    rot_y_rad: float,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    pos, nrm, uv, col, idx = part
    c = math.cos(rot_y_rad)
    s = math.sin(rot_y_rad)
    rot = np.array([[c, 0.0, s], [0.0, 1.0, 0.0], [-s, 0.0, c]], dtype=np.float64)
    new_pos = (pos.astype(np.float64) @ rot.T + np.array([tx, ty, tz])).astype(np.float32)
    new_nrm = (nrm.astype(np.float64) @ rot.T).astype(np.float32)
    lens = np.linalg.norm(new_nrm, axis=1, keepdims=True)
    new_nrm = new_nrm / np.where(lens > 1e-12, lens, 1.0)
    return new_pos, new_nrm, uv, col, idx


def build_slot_canyon_geometry() -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    parts: list[tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]] = []

    def back_cliff_shade(x: float, y: float, _z: float, crag: float) -> tuple[float, float, float]:
        diag = (y - 0.5) + x * 0.85
        sun_factor = max(0.0, min(1.0, (diag - 1.2) / 2.2))
        flank_dark = max(0.28, 1.0 - max(0.0, abs(x) - 3.6) * 0.08)
        strata_tint = 0.88 + crag * 0.16
        base = (0.34 + 0.72 * sun_factor) * flank_dark * strata_tint
        return (min(1.15, base * 1.12), min(1.0, base * 0.82), min(0.85, base * 0.62))

    # 1. Upper back cliff massif above the tomb front
    parts.append(
        build_sculpted_back_cliff_sheet(
            x_min=-16.0,
            x_max=16.0,
            y_min=3.75,
            y_max=5.35,
            segs_x=14,
            segs_y=5,
            base_z_fn=lambda x, y: 0.25
            + min(2.6, max(0.0, abs(x) - 2.8) * 0.28)
            - max(0.0, (y - 3.8) * 0.08),
            crag_amp=0.36,
            seed_phase=P_BACK,
            shade_fn=back_cliff_shade,
            uv_scale=3.8,
        )
    )

    # 2. Left & right battered sandstone cliff cheeks framing the portal
    for side in (-1, 1):
        parts.append(
            build_sculpted_back_cliff_sheet(
                x_min=-16.0 if side == -1 else 2.35,
                x_max=-2.35 if side == -1 else 16.0,
                y_min=-1.8,
                y_max=4.5,
                segs_x=10,
                segs_y=10,
                base_z_fn=lambda x, y: 0.28
                + min(2.4, max(0.0, abs(x) - 2.35) * 0.58)
                - (y + 1.2) * 0.05,
                crag_amp=0.26,
                seed_phase=P_LEFT + 1.2 if side == -1 else P_RIGHT + 2.4,
                shade_fn=back_cliff_shade,
                uv_scale=3.8,
            )
        )

    # 3. Continuous court cliffs + straight slot canyon walls (z = 0.2..23.0)
    def make_canyon_shade(side: int):
        def _shade(_x: float, y: float, z: float, crag: float) -> tuple[float, float, float]:
            strata_band = math.sin(y * 2.1 + z * 0.18 + side * 0.7) * 0.5 + 0.5
            ledge_hi = max(0.0, crag) * 0.20 + strata_band * 0.085
            foot_t = max(0.0, min(1.0, (0.55 - y) / 1.45))
            foot_ao = 1.0 - foot_t * 0.46
            court_prox = max(0.0, 1.0 - abs(z - 6.8) / 3.9)
            court_h = max(0.25, min(1.0, (y + 0.6) / 2.2)) * max(0.35, min(1.0, (7.5 - y) / 3.5))
            court_bounce = court_prox * court_h * (0.20 + max(0.0, crag) * 0.30)
            rim_sun = max(0.0, (y - 3.2) / 6.8) * 0.28
            sky_cool = max(0.0, (y - 3.6) / 6.5) * (1.0 - court_prox * 0.6) * 0.06
            side_warm = 1.12 if side == -1 else 0.91
            base = (0.13 + (crag * 0.5 + 0.5) * 0.16 + ledge_hi + court_bounce + rim_sun) * foot_ao
            return (
                min(0.92, base * (1.05 + court_bounce * 0.34) * side_warm),
                min(0.76, base * (0.79 + court_bounce * 0.22) * side_warm + sky_cool * 0.25),
                min(0.62, base * (0.60 + court_bounce * 0.06) * side_warm + sky_cool),
            )

        return _shade

    def court_shade(_x: float, y: float, z: float, crag: float) -> tuple[float, float, float]:
        mouth_shadow = max(0.28, 0.86 - max(0.0, (z - 1.2) / 5.8) * 0.54)
        height_lift = 0.78 + min(0.36, max(0.0, y + 1.2) * 0.045)
        strata_ledge = 0.84 + math.sin(y * 3.2 + z * 0.2) * 0.14 + crag * 0.24
        v = mouth_shadow * height_lift * strata_ledge
        return (min(1.12, v * 1.08), min(0.88, v * 0.76), min(0.68, v * 0.56))

    continuous_z_stops = [0.2 + (i / 12.0) * (6.4 - 0.2) for i in range(12)] + [
        6.4 + (i / 18.0) * (23.0 - 6.4) for i in range(19)
    ]

    for side in (-1, 1):
        court_phase = P_LEFT if side == -1 else P_RIGHT
        straight_phase = P_LEFT + 3.1 if side == -1 else P_RIGHT + 5.3
        straight_shade = make_canyon_shade(side)

        def _y_max_straight(z: float) -> float:
            u = max(0.0, min(1.0, (z - 15.0) / (23.0 - 15.0)))
            s = u * u * (3.0 - 2.0 * u)
            return 11.5 - s * 3.9

        def _base_x_straight(z: float, y: float, _side: int = side) -> float:
            upper_lean = max(0.0, (y - 2.4) * 0.032)
            if z >= 6.4:
                u = max(0.0, min(1.0, (10.0 - z) / 3.6)) if z < 10.0 else 0.0
                mouth_flare = u * u * (3.0 - 2.0 * u) * 0.88
                min_hw = 1.11 if y <= 2.4 else 1.02
                return _side * max(min_hw, 1.14 + mouth_flare - upper_lean)
            t = max(0.0, min(1.0, (z - 0.2) / 6.2))
            if t < 0.55:
                court_profile = 2.75 + math.sin((t / 0.55) * math.pi) * 0.72
            else:
                s = (t - 0.55) / 0.45
                sm = s * s * (3.0 - 2.0 * s)
                court_profile = 2.75 - sm * (2.75 - 2.02)
            lean_u = max(0.0, min(1.0, (z - 4.0) / 2.4))
            lean_blend = lean_u * lean_u * (3.0 - 2.0 * lean_u)
            court_lean = max(0.0, (y - 2.0) * 0.05)
            lean = court_lean * (1.0 - lean_blend) + upper_lean * lean_blend
            return _side * max(1.85, court_profile - lean)

        def _crag_disp_straight(
            bx: float,
            y: float,
            z: float,
            _tz: float,
            _cp: float = court_phase,
            _sp: float = straight_phase,
        ) -> tuple[float, float]:
            if z >= 6.4:
                tz_s = (z - 6.4) / (23.0 - 6.4)
                end_pin = min(1.0, min(tz_s * 6.0, (1.0 - tz_s) * 6.0))
                rc = rock_strata_noise(bx, y, z, _sp)
                return rc, rc * 0.11 * (0.35 + 0.65 * end_pin)
            u = max(0.0, min(1.0, (z - 4.0) / 2.4))
            blend = u * u * (3.0 - 2.0 * u)
            tz_c = max(0.0, (z - 0.2) / 6.2)
            court_pin = min(1.0, tz_c * 6.0)
            cc = rock_strata_noise(bx, y, z, _cp)
            cd = cc * 0.34 * (0.35 + 0.65 * court_pin)
            sc = rock_strata_noise(bx, y, z, _sp)
            sd = sc * 0.11 * 0.35
            return cc * (1.0 - blend) + sc * blend, cd * (1.0 - blend) + sd * blend

        def _shade_straight(
            x: float,
            y: float,
            z: float,
            crag: float,
            _ss=straight_shade,
        ) -> tuple[float, float, float]:
            if z >= 6.4:
                return _ss(x, y, z, crag)
            u = max(0.0, min(1.0, (z - 4.0) / 2.4))
            blend = u * u * (3.0 - 2.0 * u)
            c0 = court_shade(x, y, z, crag)
            c1 = _ss(x, y, z, crag)
            return (
                c0[0] * (1.0 - blend) + c1[0] * blend,
                c0[1] * (1.0 - blend) + c1[1] * blend,
                c0[2] * (1.0 - blend) + c1[2] * blend,
            )

        parts.append(
            build_sculpted_wall_sheet(
                z_start=0.2,
                z_end=23.0,
                y_min=-1.8,
                y_max=11.5,
                y_max_fn=_y_max_straight,
                segs_z=len(continuous_z_stops) - 1,
                segs_y=14,
                z_stops=continuous_z_stops,
                side=side,
                base_x_fn=_base_x_straight,
                crag_amp=0.11,
                seed_phase=straight_phase,
                crag_disp_fn=_crag_disp_straight,
                shade_fn=_shade_straight,
                uv_scale=2.8,
            )
        )

    # 4. Bent canyon leg walls (35 deg turn about +Y)
    bend_rad = BENT_TURN_DEG * DEG2RAD
    bent_z_start = -6.0
    bent_z_end = 3.15
    bent_len = bent_z_end - bent_z_start

    for side in (-1, 1):
        def _y_max_bent(z_local: float) -> float:
            u = max(0.0, min(1.0, (z_local - bent_z_start) / bent_len))
            s = u * u * (3.0 - 2.0 * u)
            return 7.6 - s * 0.8

        def _base_x_bent(z_local: float, y: float, _side: int = side) -> float:
            min_hw = 1.1 if y <= 2.4 else 1.0
            base = max(min_hw, 1.16 - max(0.0, (y - 2.6) * 0.028))
            mouth_z = max(0.0, min(1.0, z_local / bent_z_end))
            mouth_zs = mouth_z * mouth_z * (3.0 - 2.0 * mouth_z)
            upper_y = max(0.0, min(1.0, (y - 2.6) / 3.0))
            upper_ys = upper_y * upper_y * (3.0 - 2.0 * upper_y)
            tip_z = max(0.0, min(1.0, (z_local - 1.8) / (bent_z_end - 1.8)))
            tip_zs = tip_z * tip_z * (3.0 - 2.0 * tip_z)
            tuck_out = mouth_zs * upper_ys * 0.34 + tip_zs * 0.12
            return _side * (base + tuck_out)

        def _shade_bent(
            _x: float,
            y: float,
            z_local: float,
            crag: float,
            _side: int = side,
        ) -> tuple[float, float, float]:
            foot_u = max(0.0, min(1.0, (y + 1.25) / 1.45))
            foot_ao = 0.56 + 0.44 * (foot_u * foot_u * (3.0 - 2.0 * foot_u))
            strata_primary = math.sin(y * 2.15 + z_local * 0.14) * 0.5 + 0.5
            strata_fine = math.sin(y * 5.8 - z_local * 0.32) * 0.5 + 0.5
            seam_recess = pow(max(0.0, -math.sin(y * 3.1 + z_local * 0.18)), 3.0)
            strata_val = strata_primary * 0.15 + strata_fine * 0.06 - seam_recess * 0.11
            mouth_u = max(0.0, min(1.0, (z_local - bent_z_start) / bent_len))
            mouth_spill = mouth_u * mouth_u * (3.0 - 2.0 * mouth_u)
            top_u = max(0.0, min(1.0, (y - 2.0) / 6.8))
            top_light = top_u * top_u * (3.0 - 2.0 * top_u) * 0.28
            crag_relief = (crag * 0.5 + 0.5) * 0.20 + max(0.0, crag) * mouth_spill * 0.12
            base = (0.22 + crag_relief + strata_val + mouth_spill * 0.34 + top_light) * foot_ao
            r_mul = (1.18 if _side == -1 else 0.98) + mouth_spill * (0.08 if _side == -1 else 0.06)
            g_mul = (0.90 if _side == -1 else 0.74) + mouth_spill * (0.08 if _side == -1 else 0.06)
            b_mul = (0.66 if _side == -1 else 0.54) + mouth_spill * (0.06 if _side == -1 else 0.05)
            r_out = min(0.92, max(0.08, base * r_mul))
            g_out = min(0.76, max(0.06, base * g_mul))
            b_out = min(0.60, max(0.04, base * b_mul))
            cheek_u = max(0.0, min(1.0, (z_local - 0.75) / (bent_z_end - 0.75)))
            cheek_s = cheek_u * cheek_u * (3.0 - 2.0 * cheek_u)
            if cheek_s > 0.0:
                target_r = 1.08 if _side == -1 else 0.96
                target_g = 0.76 if _side == -1 else 0.68
                target_b = 0.48 if _side == -1 else 0.43
                r_out = r_out + (target_r - r_out) * cheek_s
                g_out = g_out + (target_g - g_out) * cheek_s
                b_out = b_out + (target_b - b_out) * cheek_s
            return (r_out, g_out, b_out)

        local_wall = build_sculpted_wall_sheet(
            z_start=bent_z_start,
            z_end=bent_z_end,
            y_min=-1.8,
            y_max=11.5,
            y_max_fn=_y_max_bent,
            segs_z=14,
            segs_y=12,
            side=side,
            base_x_fn=_base_x_bent,
            crag_amp=0.14,
            seed_phase=P_LEFT + 7.7 if side == -1 else P_RIGHT + 9.1,
            shade_fn=_shade_bent,
            uv_scale=2.8,
        )
        parts.append(
            transform_part_y_rot_translate(local_wall, BENT_CENTRE_X, 0.0, BENT_CENTRE_Z, bend_rad)
        )

    # Merge all 7 sculpted sheets into 1 indexed mesh
    all_pos = np.concatenate([p[0] for p in parts], axis=0)
    all_nrm = np.concatenate([p[1] for p in parts], axis=0)
    all_uv = np.concatenate([p[2] for p in parts], axis=0)
    all_col = np.concatenate([p[3] for p in parts], axis=0)
    all_idx_list: list[np.ndarray] = []
    v_off = 0
    for p in parts:
        all_idx_list.append(p[4] + v_off)
        v_off += p[0].shape[0]
    all_idx = np.concatenate(all_idx_list, axis=0).astype(np.uint16)
    all_col = bake_macro_canyon_lighting(all_pos, all_nrm, all_col)
    return all_pos, all_nrm, all_uv, all_col, all_idx


def bake_macro_canyon_lighting(
    pos: np.ndarray,
    nrm: np.ndarray,
    base_col: np.ndarray,
) -> np.ndarray:
    """Bake directional court bounce, canyon shadow depth, zenith sky-slit lift,
    exit aperture spill, and Camp terracotta-ochre mouth cheek feathering directly into
    linear vertex colors (COLOR_0), eliminating any run-time surface pass (Rule 56(iv))."""
    rwx = pos[:, 0].astype(np.float64)
    rwy = pos[:, 1].astype(np.float64)
    rwz = pos[:, 2].astype(np.float64)
    rn = nrm.astype(np.float64)
    r_len = np.linalg.norm(rn, axis=1, keepdims=True)
    rn = rn / np.where(r_len > 1e-12, r_len, 1.0)
    rnx, rny, rnz = rn[:, 0], rn[:, 1], rn[:, 2]

    r_side = np.where(rwx >= 0.0, 1.0, -1.0)
    court_prox = np.clip((13.5 - rwz) * 0.107527, 0.0, 1.0)
    exit_glow = np.clip((rwz - 7.0) * 0.238095, 0.0, 1.0) * (
        1.0 - np.clip((rwz - 11.6) * 0.384615, 0.0, 1.0) * 0.72
    )
    court_face = np.maximum(0.0, -rnz)
    exit_face = np.maximum(0.0, rnz)
    inward_face = np.clip(-rnx * r_side * 0.55 + court_face * 0.45, 0.0, 1.0)
    sky_fill = np.clip(
        np.maximum(0.0, rny) * 0.62 + np.clip((rwy + 0.6) * 0.172414, 0.0, 1.0) * 0.38,
        0.0,
        1.0,
    )
    rim_angle = np.clip(court_face * 0.88 + np.maximum(0.0, rny) * 0.20 + inward_face * 0.18, 0.0, 1.0)
    mouth_rim = np.clip((9.4 - rwz) * 0.21, 0.0, 1.0) * np.clip(court_face * 0.92 + 0.14, 0.0, 1.0)
    court_edge_rim = np.clip((8.2 - rwz) * 0.34, 0.0, 1.0) * np.clip(
        court_face * 0.86 + inward_face * 0.42 + np.maximum(0.0, rny) * 0.22,
        0.0,
        1.0,
    )
    exit_mouth_rim = (
        np.clip((rwz - 8.2) * 0.38, 0.0, 1.0)
        * (1.0 - np.clip((rwz - 11.6) * 0.42, 0.0, 1.0))
        * np.clip(exit_face * 0.86 + inward_face * 0.32, 0.0, 1.0)
    )
    exit_aperture = np.clip((rwz - 11.2) * 0.30, 0.0, 1.0) * np.clip(
        inward_face * 0.75 + exit_face * 0.35 + np.maximum(0.0, rny) * 0.25,
        0.0,
        1.0,
    )
    floor_cove = np.clip((0.75 - rwy) * 0.85, 0.0, 1.0) * np.clip((rwz - 4.2) * 0.35, 0.0, 1.0) * 0.06
    deep_walk = np.clip((rwz - 7.2) * 0.36, 0.0, 1.0)
    sand_bounce = np.clip((1.8 - rwy) * 0.58, 0.0, 1.0) * deep_walk
    upper_sky_rim = np.clip((rwy - 2.6) * 0.38, 0.0, 1.0) * np.clip(
        np.maximum(0.0, rny) * 0.85 + inward_face * 0.25,
        0.0,
        1.0,
    )
    rim_light = np.clip(
        court_prox * (0.09 + rim_angle * 0.80)
        + mouth_rim * 0.56
        + court_edge_rim * 0.44
        + upper_sky_rim * 0.16
        + exit_glow * (0.08 + exit_face * 0.26 + np.maximum(0.0, rny) * 0.10)
        + exit_mouth_rim * 0.34
        + exit_aperture * 0.26,
        0.0,
        1.0,
    )

    def _mix3(a: np.ndarray, b: np.ndarray, t: np.ndarray) -> np.ndarray:
        return a + (b - a) * t[:, None]

    base_shadow_floor = _mix3(
        np.array([0.118, 0.080, 0.064]),
        np.array([0.460, 0.295, 0.195]),
        deep_walk,
    ) + np.array([0.16, 0.10, 0.06]) * sand_bounce[:, None]

    shadow_tone = (
        base_shadow_floor
        + np.array([0.068, 0.046, 0.033]) * sky_fill[:, None]
        + np.array([0.052, 0.034, 0.022]) * upper_sky_rim[:, None]
        + np.array([0.046, 0.030, 0.020]) * (inward_face * (1.0 - sky_fill * 0.45))[:, None]
        + np.array([0.044, 0.028, 0.016]) * (exit_glow * (0.40 + exit_face * 0.60))[:, None]
        + np.array([0.072, 0.044, 0.022]) * exit_aperture[:, None]
    ) * (1.0 - floor_cove)[:, None]

    bounce_mix_t = np.clip(exit_glow * 0.65 + exit_mouth_rim * 0.45 + exit_aperture * 0.55, 0.0, 1.0)
    bounce_tone = (
        _mix3(np.array([0.62, 0.40, 0.24]), np.array([0.78, 0.49, 0.26]), bounce_mix_t)
        + np.array([0.30, 0.18, 0.08]) * court_edge_rim[:, None]
        + np.array([0.16, 0.10, 0.05]) * upper_sky_rim[:, None]
        + np.array([0.20, 0.12, 0.05]) * exit_mouth_rim[:, None]
        + np.array([0.18, 0.11, 0.05]) * exit_aperture[:, None]
    ) * (1.0 - floor_cove * 0.65)[:, None]

    base_shade = _mix3(shadow_tone, bounce_tone, rim_light)
    rim_weight = (
        rim_light * rim_light
        + 0.10
        + sky_fill * 0.055
        + court_edge_rim * 0.34
        + upper_sky_rim * 0.16
        + exit_mouth_rim * 0.22
        + exit_aperture * 0.20
    ) * 0.46
    rim_scale = np.array([1.52, 1.04, 0.62]) * rim_weight[:, None]

    # Feather last 2.40 m of bent canyon walls into Camp's warm terracotta-ochre mouth cheeks
    bent_s = (rwx - BENT_CENTRE_X) * 0.573576 + (rwz - BENT_CENTRE_Z) * 0.819152
    cheek_u = np.clip((bent_s - 0.75) * 0.416667, 0.0, 1.0)
    cheek_s = cheek_u * cheek_u * (3.0 - 2.0 * cheek_u)
    is_right_cheek = np.where(
        (rwx - BENT_CENTRE_X) * 0.819152 - (rwz - BENT_CENTRE_Z) * 0.573576 >= 0.0,
        1.0,
        0.0,
    )
    cheek_target = _mix3(
        np.array([1.55, 0.92, 0.36]),
        np.array([0.92, 0.55, 0.26]),
        is_right_cheek,
    )
    macro_shade = _mix3(base_shade + rim_scale * 0.52, cheek_target, cheek_s)
    # Apply to base vertex color; keep linear float32 values calibrated for MeshBasicMaterial + sRGB albedo
    out = base_col.astype(np.float64) * macro_shade * 1.18
    return np.clip(out, 0.03, 1.35).astype(np.float32)


def write_glb(
    out_path: Path,
    pos: np.ndarray,
    nrm: np.ndarray,
    uv: np.ndarray,
    col: np.ndarray,
    idx: np.ndarray,
) -> None:
    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    # glTF UV origin is top-left (V flipped relative to Three.js flipY=true texture upload)
    uv_gltf = uv.copy()
    uv_gltf[:, 1] = 1.0 - uv_gltf[:, 1]

    chunks = [
        ("POSITION", pos.astype("<f4").tobytes(), 5126, "VEC3", len(pos), pos.min(axis=0).tolist(), pos.max(axis=0).tolist()),
        ("NORMAL", nrm.astype("<f4").tobytes(), 5126, "VEC3", len(nrm), None, None),
        ("TEXCOORD_0", uv_gltf.astype("<f4").tobytes(), 5126, "VEC2", len(uv_gltf), None, None),
        ("COLOR_0", col.astype("<f4").tobytes(), 5126, "VEC3", len(col), None, None),
        ("INDICES", idx.astype("<u2").tobytes(), 5123, "SCALAR", len(idx), None, None),
    ]

    bin_blob = bytearray()
    buffer_views = []
    accessors = []
    for i, (name, raw, comp_type, acc_type, count, mn, mx) in enumerate(chunks):
        offset = len(bin_blob)
        bin_blob.extend(pad4(raw))
        bv = {"buffer": 0, "byteOffset": offset, "byteLength": len(raw)}
        if name == "INDICES":
            bv["target"] = 34963
        else:
            bv["target"] = 34962
        buffer_views.append(bv)
        acc = {
            "bufferView": i,
            "componentType": comp_type,
            "count": count,
            "type": acc_type,
        }
        if mn is not None and mx is not None:
            acc["min"] = [float(v) for v in mn]
            acc["max"] = [float(v) for v in mx]
        accessors.append(acc)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/blender/front/build_slot_canyon.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "front_slot_canyon_walls", "mesh": 0}],
        "meshes": [
            {
                "name": "front_slot_canyon_walls",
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
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bytes(bin_blob)
    out_path.write_bytes(header + json_chunk + bin_chunk)


def _tile_noise(size: int, freq_x: int, freq_y: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    grid = rng.random((freq_y, freq_x), dtype=np.float64)
    y = np.linspace(0.0, freq_y, size, endpoint=False)
    x = np.linspace(0.0, freq_x, size, endpoint=False)
    yi = np.floor(y).astype(int)
    xi = np.floor(x).astype(int)
    fy = y - yi
    fx = x - xi
    fy = fy * fy * (3.0 - 2.0 * fy)
    fx = fx * fx * (3.0 - 2.0 * fx)
    y0 = yi % freq_y
    y1 = (yi + 1) % freq_y
    x0 = xi % freq_x
    x1 = (xi + 1) % freq_x
    c00 = grid[np.ix_(y0, x0)]
    c10 = grid[np.ix_(y0, x1)]
    c01 = grid[np.ix_(y1, x0)]
    c11 = grid[np.ix_(y1, x1)]
    top = c00 * (1.0 - fx[None, :]) + c10 * fx[None, :]
    bot = c01 * (1.0 - fx[None, :]) + c11 * fx[None, :]
    return top * (1.0 - fy[:, None]) + bot * fy[:, None]


def build_sandstone_maps(out_dir: Path, size: int = 1024) -> None:
    u = np.linspace(0.0, 1.0, size, endpoint=False)[None, :]
    v = np.linspace(0.0, 1.0, size, endpoint=False)[:, None]

    # Multi-octave tileable sedimentary strata (~9 deg geological dip), angular shelves,
    # recessed dark iron-oxide shale seams, water-worn flutes, and fine sandstone spall grain
    warp = (
        _tile_noise(size, 4, 4, 192201) * 0.065
        + _tile_noise(size, 8, 8, 192202) * 0.028
        + _tile_noise(size, 16, 16, 192203) * 0.012
    )
    # Tileable diagonal bedding (~1 cycle vertical per 6 cycles horizontal -> ~9.5 deg dip)
    vs = v + u * (1.0 / 6.0) + warp
    n_beds = _tile_noise(size, 6, 14, 192208)
    n_ledge = _tile_noise(size, 12, 24, 192209)
    strata_broad = 0.5 + 0.5 * np.sin(2.0 * math.pi * (vs * 6.0 + n_beds * 0.30))
    strata_mid = 0.5 + 0.5 * np.sin(2.0 * math.pi * (vs * 14.0 - n_ledge * 0.22))
    strata_fine = 0.5 + 0.5 * np.sin(2.0 * math.pi * (vs * 34.0 + n_beds * 0.45))

    # Recessed dark iron-oxide shale bedding seams + undercut crevices
    bed_wave = np.sin(2.0 * math.pi * (vs * 6.0 + 0.08 + n_beds * 0.25))
    seam_raw = np.maximum(0.0, -bed_wave)
    seam = np.power(seam_raw, 4.0)
    shelf_a = np.clip((n_beds - 0.26) * 2.94, 0.0, 1.0)
    shelf_b = np.clip((n_ledge - 0.30) * 2.78, 0.0, 1.0)
    undercut = (
        np.clip((0.36 - n_beds) * 4.55, 0.0, 1.0) * 0.45
        + np.clip((0.30 - n_ledge) * 5.0, 0.0, 1.0) * 0.20
        + seam * 0.50
    )
    shelf_lip = (
        np.clip((n_beds - 0.45) * 6.67, 0.0, 1.0) * (1.0 - np.clip((n_beds - 0.60) * 6.25, 0.0, 1.0))
        + np.clip(bed_wave - 0.30, 0.0, 1.0) * 0.42
    )

    # Fine sandstone grain + vertical wind/water erosion streaks
    grain = (
        _tile_noise(size, 32, 32, 192204) * 0.50
        + _tile_noise(size, 64, 64, 192205) * 0.32
        + _tile_noise(size, 128, 128, 192206) * 0.18
    )
    flutes = _tile_noise(size, 24, 4, 192207)
    micro_grain = (strata_fine * 2.0 - 1.0) * 0.55 + (grain * 2.0 - 1.0) * 0.45

    # Height field for normal, ledge derivative, & AO
    height = (
        strata_broad * 0.34
        + strata_mid * 0.20
        + shelf_a * 0.16
        + shelf_b * 0.12
        + grain * 0.14
        + flutes * 0.08
        + micro_grain * 0.05
        - undercut * 0.36
    )
    height = (height - height.min()) / max(1e-6, height.max() - height.min())

    # Vertical strata derivative (highlights upper sandstone ledges, shadows undercuts)
    dy_h = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5
    bump_slope = np.clip(-dy_h * 18.0, -0.55, 0.72)

    # Rich stratified sandstone hues: umber beds -> terracotta sandstone -> warm ochre crests
    umber_r, umber_g, umber_b = 0.44, 0.33, 0.29
    sand_r, sand_g, sand_b = 0.76, 0.59, 0.47
    ochre_r, ochre_g, ochre_b = 1.04, 0.86, 0.66
    t_mid = np.clip(strata_broad * 0.55 + shelf_a * 0.45, 0.0, 1.0)
    t_top = np.clip(shelf_b * (0.40 + shelf_a * 0.56) * 0.75 + strata_mid * 0.25, 0.0, 1.0)
    hue_r = (umber_r + (sand_r - umber_r) * t_mid)
    hue_g = (umber_g + (sand_g - umber_g) * t_mid)
    hue_b = (umber_b + (sand_b - umber_b) * t_mid)
    hue_r = hue_r + (ochre_r - hue_r) * t_top
    hue_g = hue_g + (ochre_g - hue_g) * t_top
    hue_b = hue_b + (ochre_b - hue_b) * t_top

    crevice_ao = 1.0 - np.minimum(0.62, undercut * 0.48)
    ledge_light = np.clip(0.86 + bump_slope * 0.45 + shelf_lip * 0.28, 0.32, 1.38)
    grit_pit = np.clip((0.26 - grain) * 4.8, 0.0, 1.0) * (0.28 + seam * 0.16)
    grit_mod = (0.92 + (grain - 0.5) * 0.36 + micro_grain * 0.12) * (1.0 - grit_pit)
    detail_mod = np.clip(ledge_light * crevice_ao * grit_mod, 0.22, 1.35)

    lin_r = np.clip(hue_r * detail_mod, 0.04, 0.99)
    lin_g = np.clip(hue_g * detail_mod, 0.03, 0.97)
    lin_b = np.clip(hue_b * detail_mod, 0.025, 0.94)
    # Encode linear albedo to sRGB PNG (Three.js decodes sRGB -> linear on upload)
    albedo = np.stack(
        [np.power(lin_r, 1.0 / 2.2), np.power(lin_g, 1.0 / 2.2), np.power(lin_b, 1.0 / 2.2)],
        axis=-1,
    )
    Image.fromarray((albedo * 255.0 + 0.5).astype(np.uint8), mode="RGB").save(
        out_dir / "slot_canyon_albedo.png", optimize=True
    )

    # Tangent-space normal map from wrapped finite differences
    strength = 3.2
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5 * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5 * strength
    nx = -dx
    ny = -dy
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    normal = np.stack([nx * inv_len * 0.5 + 0.5, ny * inv_len * 0.5 + 0.5, nz * inv_len * 0.5 + 0.5], axis=-1)
    Image.fromarray((np.clip(normal, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8), mode="RGB").save(
        out_dir / "slot_canyon_normal.png", optimize=True
    )

    # ORM map: R = AO (crevices darkened in seams/undercuts), G = Roughness (0.80..0.98 matte sandstone), B = Metalness (0)
    ao = np.clip(0.84 + height * 0.16 - undercut * 0.42, 0.28, 1.0)
    rough = np.clip(0.84 + (1.0 - strata_broad) * 0.07 + grain * 0.05 + seam * 0.04, 0.78, 0.98)
    metal = np.zeros_like(ao)
    orm = np.stack([ao, rough, metal], axis=-1)
    Image.fromarray((orm * 255.0 + 0.5).astype(np.uint8), mode="RGB").save(
        out_dir / "slot_canyon_orm.png", optimize=True
    )


def export_with_bpy(out_dir: Path, pos: np.ndarray, uv: np.ndarray, col: np.ndarray, idx: np.ndarray) -> None:
    import bpy  # type: ignore

    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new("front_slot_canyon_walls")
    tris = idx.reshape(-1, 3).tolist()
    mesh.from_pydata(pos.tolist(), [], tris)
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            vi = mesh.loops[loop_idx].vertex_index
            uv_layer.data[loop_idx].uv = (float(uv[vi, 0]), float(uv[vi, 1]))
    color_attr = mesh.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="POINT")
    for vi in range(len(col)):
        color_attr.data[vi].color = (float(col[vi, 0]), float(col[vi, 1]), float(col[vi, 2]), 1.0)
    mesh.update()
    obj = bpy.data.objects.new("front_slot_canyon_walls", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.ops.export_scene.gltf(
        filepath=str(out_dir / "slot_canyon.glb"),
        export_format="GLB",
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_colors=True,
    )


def main() -> None:
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = argv[1:]
    out_dir = Path(argv[0]) if argv else Path("public/assets/front")
    out_dir.mkdir(parents=True, exist_ok=True)

    pos, nrm, uv, col, idx = build_slot_canyon_geometry()
    build_sandstone_maps(out_dir)

    try:
        import bpy  # noqa: F401

        export_with_bpy(out_dir, pos, uv, col, idx)
    except ImportError:
        write_glb(out_dir / "slot_canyon.glb", pos, nrm, uv, col, idx)

    total_bytes = sum(
        (out_dir / name).stat().st_size
        for name in (
            "slot_canyon.glb",
            "slot_canyon_albedo.png",
            "slot_canyon_normal.png",
            "slot_canyon_orm.png",
        )
    )
    print(
        f"built front.slot-canyon -> {out_dir} "
        f"({len(pos)} verts, {len(idx) // 3} tris, {total_bytes / (1024 * 1024):.3f} MB)"
    )


if __name__ == "__main__":
    main()
