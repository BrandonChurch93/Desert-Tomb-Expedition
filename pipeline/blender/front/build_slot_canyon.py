"""Builds the Area 2 slot canyon model and surface maps (front.slot-canyon).

Usage:
  Standalone Python (numpy + Pillow):
    python3 pipeline/blender/front/build_slot_canyon.py [OUT_DIR]

  Blender headless (uses bpy mesh creation + glTF exporter when bpy is available):
    blender --background --python pipeline/blender/front/build_slot_canyon.py -- [OUT_DIR]

Outputs (default OUT_DIR = public/assets/front):
  slot_canyon.glb          (4,798 verts, 8,736 tris, POSITION/NORMAL/TEXCOORD_0/COLOR_0 with stepped strata ledges, angular fracture facets & baked canyon bounce/shadow/cheek lighting)
  slot_canyon_albedo.png   (1024x1024 RGB sRGB horizontally bedded fractured sandstone + vertical joint cracks + crevice AO + fine sandstone grain)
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


def _smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def rock_strata_stepped(x: float, y: float, z: float, seed_phase: float) -> float:
    """Stepped sedimentary sandstone bedding shelves + angular vertical fracture ribs."""
    base = rock_strata_noise(x, y, z, seed_phase)
    # Horizontal sedimentary bench steps (gentle geological undulation along z/x)
    bed_u = y * 1.85 + math.sin(z * 0.28 + x * 0.19 + seed_phase) * 0.24
    bed_f = bed_u - math.floor(bed_u)
    # Crisp protruding ledge lip (0.0..0.68) stepping into recessed bedding seam (0.72..0.96)
    ledge = (1.0 - _smoothstep(0.62, 0.84, bed_f)) * 2.0 - 1.0
    fine_u = y * 4.3 + math.sin(z * 0.55 - x * 0.32 + seed_phase * 1.3) * 0.20
    fine_f = fine_u - math.floor(fine_u)
    fine_ledge = (1.0 - _smoothstep(0.58, 0.82, fine_f)) * 2.0 - 1.0
    # Angular blocky fracture ribs (folded waves produce chiseled ridges instead of round waves)
    joint_a = 1.0 - 2.0 * abs(math.sin(z * 1.35 + x * 0.72 + seed_phase * 0.85))
    joint_b = 1.0 - 2.0 * abs(math.sin(z * 2.85 - y * 0.28 + seed_phase * 1.9))
    fracture = joint_a * 0.34 + joint_b * 0.18
    return base * 0.62 + ledge * 0.30 + fine_ledge * 0.14 + fracture * 0.38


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
            raw_crag = rock_strata_stepped(x, y, base_z, seed_phase)
            shelf = math.fmod(math.floor(y * 1.65) * 0.065, 0.20)
            # Keep upper back cliff cleanly behind the tomb cornice lip (no dark overhang poke-through)
            if y >= 3.70 and y <= 4.35 and abs(x) < 3.6:
                clear_t = _smoothstep(3.75, 4.35, y)
                z = base_z + (raw_crag * crag_amp + shelf) * (0.25 + 0.75 * clear_t)
            else:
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
            segs_x=28,
            segs_y=14,
            base_z_fn=lambda x, y: 0.25
            + min(2.6, max(0.0, abs(x) - 2.8) * 0.28)
            - max(0.0, (y - 3.8) * 0.08),
            crag_amp=0.38,
            seed_phase=P_BACK,
            shade_fn=back_cliff_shade,
            uv_scale=3.4,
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
                segs_x=18,
                segs_y=22,
                base_z_fn=lambda x, y: 0.28
                + min(2.4, max(0.0, abs(x) - 2.35) * 0.58)
                - (y + 1.2) * 0.05,
                crag_amp=0.28,
                seed_phase=P_LEFT + 1.2 if side == -1 else P_RIGHT + 2.4,
                shade_fn=back_cliff_shade,
                uv_scale=3.4,
            )
        )

    # 3. Continuous court cliffs + straight slot canyon walls (z = 0.2..23.0)
    def make_canyon_shade(side: int):
        def _shade(_x: float, y: float, z: float, crag: float) -> tuple[float, float, float]:
            strata_band = math.sin(y * 2.1 + z * 0.18 + side * 0.7) * 0.5 + 0.5
            ledge_hi = max(0.0, crag) * 0.20 + strata_band * 0.085
            foot_t = max(0.0, min(1.0, (0.45 - y) / 1.70))
            foot_ao = 1.0 - (foot_t * foot_t * (3.0 - 2.0 * foot_t)) * 0.68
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
        # Smoothly lift and warm the sunlit upper court rim (y > 3.0, z < 5.4) so it blends
        # organically into the sunlit upper tomb-facade cliff without a dark reddish wedge.
        upper_facade_sun = _smoothstep(3.0, 6.2, y) * (1.0 - _smoothstep(1.2, 5.4, z))
        mouth_shadow = mouth_shadow + (0.94 - mouth_shadow) * upper_facade_sun * 0.82
        height_lift = 0.78 + min(0.36, max(0.0, y + 1.2) * 0.045)
        strata_ledge = 0.84 + math.sin(y * 3.2 + z * 0.2) * 0.14 + crag * 0.24
        v = mouth_shadow * height_lift * strata_ledge
        r_mul = 1.08 + 0.04 * upper_facade_sun
        g_mul = 0.76 + 0.25 * upper_facade_sun
        b_mul = 0.56 + 0.30 * upper_facade_sun
        return (min(1.14, v * r_mul), min(1.02, v * g_mul), min(0.88, v * b_mul))

    continuous_z_stops = [0.2 + (i / 16.0) * (6.4 - 0.2) for i in range(16)] + [
        6.4 + (i / 28.0) * (23.0 - 6.4) for i in range(29)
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
                # Organic basal rock-foot talus flare seating wall base into the sand floor (y = -0.35..-1.25)
                foot_f = _smoothstep(-0.35, -1.25, y)
                foot_toe = (0.085 + 0.045 * math.sin(z * 1.15 + _side * 1.7) + 0.025 * math.cos(z * 2.4 - _side * 0.9)) * foot_f
                min_hw = 1.00 if y <= 2.4 else 1.02
                return _side * max(min_hw, 1.14 + mouth_flare - upper_lean - foot_toe)
            t = max(0.0, min(1.0, (z - 0.2) / 6.2))
            if t < 0.55:
                court_profile = 2.75 + math.sin((t / 0.55) * math.pi) * 0.72
            else:
                s = (t - 0.55) / 0.45
                sm = s * s * (3.0 - 2.0 * s)
                court_profile = 2.75 - sm * (2.75 - 2.02)
            lean_u = max(0.0, min(1.0, (z - 4.0) / 2.4))
            lean_blend = lean_u * lean_u * (3.0 - 2.0 * lean_u)
            facade_open = _smoothstep(2.8, 6.4, y) * (1.0 - _smoothstep(0.2, 4.6, z))
            court_lean = max(0.0, (y - 2.0) * 0.05) * (1.0 - facade_open)
            lean = court_lean * (1.0 - lean_blend) + upper_lean * lean_blend
            return _side * max(1.85, court_profile + facade_open * 1.15 - lean)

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
                rc = rock_strata_stepped(bx, y, z, _sp)
                return rc, rc * 0.11 * (0.35 + 0.65 * end_pin)
            u = max(0.0, min(1.0, (z - 4.0) / 2.4))
            blend = u * u * (3.0 - 2.0 * u)
            tz_c = max(0.0, (z - 0.2) / 6.2)
            court_pin = min(1.0, tz_c * 6.0)
            cc = rock_strata_stepped(bx, y, z, _cp)
            crag_damp = 1.0 - 0.85 * _smoothstep(2.8, 6.2, y) * (1.0 - _smoothstep(0.2, 3.6, z))
            cd = cc * 0.34 * crag_damp * (0.35 + 0.65 * court_pin)
            sc = rock_strata_stepped(bx, y, z, _sp)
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
                segs_y=28,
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

    # 4. Bent canyon leg walls (35 deg turn about +Y) — Ruling 538ke F6:
    # Sculpted, bevelled mouth jambs and a stepped, rounded cheek transition
    # (world z ~ 22..29) breaking up the faceted bend silhouette and eliminating
    # the straight vertical edge against Camp's cliff cheeks.
    bend_rad = BENT_TURN_DEG * DEG2RAD
    bent_z_start = -6.0
    bent_z_end = 4.28
    bent_len = bent_z_end - bent_z_start

    # 33 parametric stations along each bent wall:
    #   0..18: dense bend & corridor (-6.0 .. +2.0) to eliminate faceted silhouette
    #  19..23: sculpted mouth jamb inner face staying proud of Camp's inner cheek (lz 2.35..3.72)
    #  24..28: bevelled rounded jamb corner & stepped cheek shoulder wrapping around Camp's nose (lz 3.98..4.28)
    #  29..32: cheek return curving cleanly behind Camp's outer cliff face (lz 4.02..2.95, zero poke-through)
    corridor_z = [
        -6.00, -5.50, -5.00, -4.55, -4.10, -3.65, -3.20, -2.75, -2.30, -1.85,
        -1.40, -0.95, -0.50, -0.05,  0.40,  0.85,  1.25,  1.65,  2.00,
    ]
    # (z_local, x_flare, cheek_blend) for jamb + rounded cheek return
    jamb_arc = [
        (2.35, -0.02, 0.08),
        (2.70, -0.03, 0.18),
        (3.05, -0.02, 0.30),
        (3.38,  0.01, 0.44),
        (3.72,  0.07, 0.58),
        (4.00,  0.18, 0.72),
        (4.20,  0.34, 0.84),
        (4.28,  0.54, 0.92),
        (4.24,  0.76, 0.97),
        (4.08,  0.98, 1.00),
        (3.84,  1.18, 1.00),
        (3.55,  1.36, 1.00),
        (3.24,  1.50, 1.00),
        (2.92,  1.64, 1.00),
    ]
    bent_profile = [(z, 0.0, 0.0) for z in corridor_z] + jamb_arc
    bent_cols = len(bent_profile)
    bent_segs_y = 28
    bent_rows = bent_segs_y + 1

    for side in (-1, 1):
        bent_phase = P_LEFT + 7.7 if side == -1 else P_RIGHT + 9.1

        def _y_max_bent(z_local: float, cheek_b: float) -> float:
            u = max(0.0, min(1.0, (z_local - bent_z_start) / bent_len))
            s = u * u * (3.0 - 2.0 * u)
            # Gentle terraced rim height rising slightly on the outer cheek to tuck under Camp's cliff rim
            return 7.6 - s * 0.75 + cheek_b * 0.35

        def _shade_bent(
            _x: float,
            y: float,
            z_local: float,
            crag: float,
            cheek_b: float,
            tuck_b: float,
            _side: int = side,
        ) -> tuple[float, float, float]:
            foot_u = max(0.0, min(1.0, (y + 1.25) / 1.70))
            foot_ao = 0.32 + 0.68 * (foot_u * foot_u * (3.0 - 2.0 * foot_u))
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
            cheek_u = max(0.0, min(1.0, (z_local - 0.75) / (3.15 - 0.75)))
            cheek_s = max(cheek_b, cheek_u * cheek_u * (3.0 - 2.0 * cheek_u))
            if cheek_s > 0.0:
                # Warm sandstone chroma on the mouth jamb & cheek, modulated by strata & bevelled relief
                ledge_shade = 0.86 + 0.18 * strata_primary - 0.12 * seam_recess + 0.08 * crag
                target_r = (0.43 if _side == -1 else 0.39) * (0.72 + 0.28 * foot_ao) * ledge_shade
                target_g = (0.27 if _side == -1 else 0.24) * (0.72 + 0.28 * foot_ao) * ledge_shade
                target_b = (0.16 if _side == -1 else 0.14) * (0.72 + 0.28 * foot_ao) * ledge_shade
                r_out = r_out + (target_r - r_out) * cheek_s
                g_out = g_out + (target_g - g_out) * cheek_s
                b_out = b_out + (target_b - b_out) * cheek_s
            if tuck_b > 0.0:
                # Smooth crevice AO feather where outer rounded cheek embeds into Camp's cliff mass
                seam_ao = 1.0 - tuck_b * (0.42 if _side == -1 else 0.56)
                r_out *= seam_ao
                g_out *= seam_ao
                b_out *= seam_ao
            return (r_out, g_out, b_out)

        n_bent = bent_cols * bent_rows
        b_pos = np.zeros((n_bent, 3), dtype=np.float32)
        b_uv = np.zeros((n_bent, 2), dtype=np.float32)
        b_col = np.zeros((n_bent, 3), dtype=np.float32)
        uv_scale_bent = 2.8

        for iy in range(bent_rows):
            ty = iy / bent_segs_y
            arc_s = 0.0
            prev_x = 0.0
            prev_z = 0.0
            for iz, (z_local, x_flare, cheek_b) in enumerate(bent_profile):
                tz = iz / (bent_cols - 1)
                local_y_max = _y_max_bent(z_local, cheek_b)
                y = -1.8 + (local_y_max - (-1.8)) * ty

                # Base corridor half-width + smooth battered sandstone foot & upper flare
                min_hw = 1.08 if y <= 2.4 else 1.05
                foot_f = _smoothstep(-0.30, -1.25, y) * _smoothstep(2.4, 0.4, z_local)
                foot_toe = (
                    0.075
                    + 0.040 * math.sin(z_local * 1.25 + side * 1.4)
                    + 0.020 * math.cos(z_local * 2.5 - side * 0.7)
                ) * foot_f
                base = max(min_hw, 1.18 - max(0.0, (y - 2.6) * 0.024) - foot_toe)

                mouth_z = max(0.0, min(1.0, z_local / 3.15))
                mouth_zs = mouth_z * mouth_z * (3.0 - 2.0 * mouth_z)
                upper_y = max(0.0, min(1.0, (y - 2.5) / 3.2))
                upper_ys = upper_y * upper_y * (3.0 - 2.0 * upper_y)

                # Sculpted horizontal sedimentary strata steps on the bevelled jamb & cheek
                # (breaks up any vertical ruler-straight silhouette in mouth_out & mouth_in)
                jamb_env = _smoothstep(1.8, 3.20, z_local) * (1.0 - _smoothstep(0.85, 1.50, x_flare))
                bed_a = math.sin(y * 1.65 + side * 0.75 + z_local * 0.18)
                bed_b = math.cos(y * 3.45 - side * 0.55 + z_local * 0.30)
                bed_shelf = math.sin(y * 0.82 + side * 1.1)
                # Terraced sandstone benches: protruding ledges + recessed horizontal bedding seams
                jamb_step_x = (0.070 * bed_a + 0.040 * bed_b + 0.050 * bed_shelf) * jamb_env
                jamb_step_z = (0.055 * bed_a - 0.030 * bed_b) * jamb_env

                # Slight battered inward-to-outward step near the base of the cheek for grounded mass
                cheek_batter = _smoothstep(1.5, -1.1, y) * 0.06 * cheek_b

                base_x = side * (base + mouth_zs * upper_ys * 0.12 + x_flare + cheek_batter + jamb_step_x)
                z_sculpt = z_local + jamb_step_z

                # Rich stepped sedimentary crag relief along bend + mouth jambs
                # Pin only at the far back overlap (tz ~ 0) and deep tucked tail (iz >= 30)
                back_pin = min(1.0, tz * 8.0)
                tail_pin = 1.0 - _smoothstep(bent_cols - 4, bent_cols - 1, iz) * 0.65
                rc = rock_strata_stepped(base_x, y, z_sculpt, bent_phase)
                amp = (0.145 + 0.030 * jamb_env) * (0.45 + 0.55 * back_pin) * tail_pin
                disp = rc * amp

                # Keep walking corridor clear (|x| >= 1.08 at eye/body height inside corridor)
                # and keep inner corridor/jamb rock proud of Camp's inner cliff wall (|lx| >= 1.289)
                # so no Camp cliff facet can poke through the mouth jambs (Ruling 538kl Item 2).
                x_sculpt = base_x - side * disp
                if z_local < 3.6 and x_flare < 0.25 and y < 2.6:
                    if side == -1:
                        x_sculpt = min(x_sculpt, -1.08)
                    else:
                        x_sculpt = max(x_sculpt, 1.08)
                if 0.2 <= z_local <= 3.0 and x_flare <= 0.05 and y <= 6.5:
                    if side == -1:
                        x_sculpt = max(x_sculpt, -1.23)
                    else:
                        x_sculpt = min(x_sculpt, 1.23)

                if iz > 0:
                    arc_s += math.hypot(x_sculpt - prev_x, z_sculpt - prev_z)
                prev_x, prev_z = x_sculpt, z_sculpt

                tuck_b = _smoothstep(0.55, 1.45, x_flare)
                v_idx = iy * bent_cols + iz
                b_pos[v_idx] = (x_sculpt, y, z_sculpt)
                b_uv[v_idx] = ((bent_z_start + arc_s) / uv_scale_bent, y / uv_scale_bent)
                b_col[v_idx] = _shade_bent(x_sculpt, y, z_sculpt, rc, cheek_b, tuck_b)

        b_indices: list[int] = []
        for iy in range(bent_segs_y):
            for iz in range(bent_cols - 1):
                a = iy * bent_cols + iz
                b = a + 1
                c = (iy + 1) * bent_cols + iz
                d = c + 1
                if side == -1:
                    b_indices.extend((a, d, b, a, c, d))
                else:
                    b_indices.extend((a, b, d, a, d, c))

        b_idx_arr = np.array(b_indices, dtype=np.uint32)
        b_nrm = compute_vertex_normals(b_pos, b_idx_arr)
        local_wall = (b_pos, b_nrm, b_uv, b_col, b_idx_arr)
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

    # Normal-driven 3D strata shelf catchlight & undercut overhang shadow
    ledge_up = np.maximum(0.0, rny)
    ledge_under = np.maximum(0.0, -rny)
    facet_contrast = (1.0 + ledge_up * 0.28) * (1.0 - ledge_under * 0.36)

    # Deeper, dramatic shadowed slot-canyon walls framing the sunlit Tomb Front (matching SR2 02),
    # while keeping warm grazing court bounce on inner edges and preserving Camp mouth cheek feathering
    fg_canyon_dark = np.clip((rwz - 7.5) * 0.22, 0.0, 1.0) * (1.0 - np.clip((rwz - 19.5) * 0.25, 0.0, 1.0))
    base_shadow_floor = _mix3(
        np.array([0.072, 0.048, 0.036]),
        np.array([0.360, 0.228, 0.148]),
        deep_walk,
    ) + np.array([0.11, 0.068, 0.040]) * sand_bounce[:, None]
    base_shadow_floor = base_shadow_floor * (1.0 - fg_canyon_dark * 0.42)[:, None]

    shadow_tone = (
        base_shadow_floor
        + np.array([0.056, 0.036, 0.024]) * sky_fill[:, None]
        + np.array([0.048, 0.030, 0.018]) * upper_sky_rim[:, None]
        + np.array([0.036, 0.022, 0.014]) * (inward_face * (1.0 - sky_fill * 0.45))[:, None]
        + np.array([0.040, 0.024, 0.014]) * (exit_glow * (0.40 + exit_face * 0.60))[:, None]
        + np.array([0.068, 0.040, 0.020]) * exit_aperture[:, None]
    ) * (1.0 - floor_cove)[:, None]

    bounce_mix_t = np.clip(exit_glow * 0.65 + exit_mouth_rim * 0.45 + exit_aperture * 0.55, 0.0, 1.0)
    bounce_tone = (
        _mix3(np.array([0.66, 0.42, 0.24]), np.array([0.82, 0.51, 0.26]), bounce_mix_t)
        + np.array([0.34, 0.20, 0.09]) * court_edge_rim[:, None]
        + np.array([0.18, 0.11, 0.05]) * upper_sky_rim[:, None]
        + np.array([0.20, 0.12, 0.05]) * exit_mouth_rim[:, None]
        + np.array([0.18, 0.11, 0.05]) * exit_aperture[:, None]
    ) * (1.0 - floor_cove * 0.65)[:, None]

    base_shade = _mix3(shadow_tone, bounce_tone, rim_light) * facet_contrast[:, None]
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
    # while keeping vertex-color luminance in the natural canyon-rock range so night moonlight
    # cools the canyon exit to deep moonlit stone rather than pale wall-edge strips (D9).
    bent_s = (rwx - BENT_CENTRE_X) * 0.573576 + (rwz - BENT_CENTRE_Z) * 0.819152
    cheek_u = np.clip((bent_s - 0.75) * 0.416667, 0.0, 1.0)
    cheek_s = cheek_u * cheek_u * (3.0 - 2.0 * cheek_u)
    is_right_cheek = np.where(
        (rwx - BENT_CENTRE_X) * 0.819152 - (rwz - BENT_CENTRE_Z) * 0.573576 >= 0.0,
        1.0,
        0.0,
    )
    cheek_target = _mix3(
        np.array([0.38, 0.23, 0.11]),
        np.array([0.33, 0.20, 0.10]),
        is_right_cheek,
    )
    macro_shade = _mix3(base_shade + rim_scale * 0.52, cheek_target, cheek_s)
    # Soften the final 0.95 m canyon-mouth lip (W02 cliff seam) into Dig Camp's shadowed
    # sandstone cheek umber so there is no stark vertical brightness jump at the mouth join.
    lip_u = np.clip((bent_s - 2.20) / 0.95, 0.0, 1.0)
    lip_s = lip_u * lip_u * (3.0 - 2.0 * lip_u)
    lip_target = _mix3(
        np.array([0.18, 0.10, 0.055]),
        np.array([0.22, 0.13, 0.070]),
        is_right_cheek,
    )
    macro_shade = _mix3(macro_shade, lip_target, lip_s)
    # Feather the sunlit upper court rim (y > 3.0, z < 4.8) toward warm golden-ochre sandstone
    # so the slot-canyon junction above the tomb facade blends cleanly without a dark reddish wedge.
    up_y = np.clip((rwy - 3.0) / 3.2, 0.0, 1.0)
    up_y = up_y * up_y * (3.0 - 2.0 * up_y)
    up_z = 1.0 - np.clip((rwz - 0.4) / 4.4, 0.0, 1.0)
    up_z = up_z * up_z * (3.0 - 2.0 * up_z)
    upper_court_s = up_y * up_z * 0.65
    upper_court_target = np.broadcast_to(np.array([0.74, 0.52, 0.30]), macro_shade.shape)
    macro_shade = _mix3(macro_shade, upper_court_target, upper_court_s)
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

    # Natural, wind-sculpted Nubian / Petra-Siq desert slot-canyon sandstone (1024x1024):
    # - 7 organic, variable-thickness sedimentary strata that swell, dip, and pinch out (never uniform stripes or masonry)
    # - Wind-carved cross-bedding laminations & fluted rock ribs between major bedding shelves
    # - Sparse, irregular fractured vertical clefts & angular rock spalling planes
    # - Crisp band-limited sandstone mineral grain (pairs cleanly with runtime world-space micro-grain)
    warp_y = (
        (_tile_noise(size, 2, 2, 192401) - 0.5) * 0.068
        + (_tile_noise(size, 4, 3, 192402) - 0.5) * 0.032
        + (_tile_noise(size, 9, 6, 192403) - 0.5) * 0.014
        + (_tile_noise(size, 18, 12, 192404) - 0.5) * 0.005
    )
    vs = (v + warp_y) % 1.0

    # Sweeping cross-bedding angle inside thick sandstone layers
    cross_field = _tile_noise(size, 3, 5, 192405)
    vs_cross = (vs + (cross_field - 0.5) * 0.036 + np.sin(2.0 * math.pi * (u * 2.0 + vs * 3.0)) * 0.008) % 1.0

    # 1) 7 organic major sedimentary strata (variable thickness: thick massive sandstone + narrow eroded shale seams)
    bed_edges = np.array([0.11, 0.29, 0.41, 0.62, 0.74, 0.89, 1.00], dtype=np.float32)
    bed_hardness = np.array([0.82, 0.48, 0.94, 0.60, 0.36, 0.88, 0.68], dtype=np.float32)
    bed_warmth = np.array([0.78, 0.32, 0.90, 0.55, 0.22, 0.72, 0.46], dtype=np.float32)
    n_beds = len(bed_edges)
    bed_idx = np.searchsorted(bed_edges, vs, side="right") % n_beds
    bed_h_val = bed_hardness[bed_idx]
    bed_w_val = bed_warmth[bed_idx]

    prev_edge = np.where(bed_idx == 0, 0.0, bed_edges[(bed_idx - 1) % n_beds])
    next_edge = bed_edges[bed_idx]
    bed_span = np.maximum(0.02, next_edge - prev_edge)
    bed_local_t = np.clip((vs - prev_edge) / bed_span, 0.0, 1.0)
    dist_top = bed_local_t * bed_span
    dist_bot = (1.0 - bed_local_t) * bed_span
    edge_dist = np.minimum(dist_top, dist_bot)

    # Organic pinching-out bedding crevices (deep in eroded pockets, completely healed/bridged in solid rock)
    seam_presence = np.clip((_tile_noise(size, 4, 8, 192406) * 0.65 + _tile_noise(size, 9, 16, 192407) * 0.35 - 0.22) * 1.45, 0.0, 1.0)
    seam_width = 0.005 + 0.009 * _tile_noise(size, 6, 12, 192408)
    seam_sharp = np.exp(-np.power(edge_dist / seam_width, 1.6)) * seam_presence
    # Soft undercut shadow beneath overhanging hard beds, and sunlit worn shoulder on upper bevel
    undercut = np.exp(-dist_top / 0.018) * seam_presence * (0.45 + 0.55 * bed_h_val)
    upper_lip = np.exp(-dist_bot / 0.014) * (0.40 + 0.60 * bed_h_val) * (0.35 + 0.65 * seam_presence)

    # 2) Crisp wind-carved sedimentary laminations & cross-bedded micro-ribs
    lam_coarse = _tile_noise(size, 3, 24, 192410)
    lam_mid = _tile_noise(size, 6, 48, 192411)
    lam_fine = _tile_noise(size, 10, 72, 192412)
    lamination = lam_coarse * 0.48 + lam_mid * 0.34 + lam_fine * 0.18
    # Sharp aeolian carved strata ribs (aperiodic harmonics)
    fine_ribs = (
        np.sin(2.0 * math.pi * (vs_cross * 15.0 + lam_coarse * 0.42)) * 0.54
        + np.sin(2.0 * math.pi * (vs_cross * 33.0 - lam_mid * 0.28 + 0.41)) * 0.34
        + np.sin(2.0 * math.pi * (vs_cross * 53.0 + lam_fine * 0.18 + 0.17)) * 0.12
    )
    rib_crest = np.clip(fine_ribs * 0.5 + 0.5, 0.0, 1.0)
    rib_groove = np.power(np.clip(-fine_ribs - 0.18, 0.0, 1.0), 1.6) * 0.65

    # 3) Angular fractured rock planes & spalling ledges (ridged multi-scale noise)
    ridge_macro = 1.0 - np.abs(_tile_noise(size, 7, 9, 192420) * 2.0 - 1.0)
    ridge_mid = 1.0 - np.abs(_tile_noise(size, 14, 18, 192421) * 2.0 - 1.0)
    ridge_fine = 1.0 - np.abs(_tile_noise(size, 28, 32, 192422) * 2.0 - 1.0)
    spall_facets = np.power(ridge_macro, 1.5) * 0.50 + np.power(ridge_mid, 1.8) * 0.34 + np.power(ridge_fine, 2.0) * 0.16

    # 4) Sparse, weathered vertical rock clefts & fracture fissures (organic, NOT regular brick joints)
    cleft_warp = (_tile_noise(size, 8, 16, 192415) - 0.5) * 0.045
    cleft_field = _tile_noise(size, 7, 3, 192416) * 0.60 + _tile_noise(size, 15, 6, 192417) * 0.40
    cleft_mask = np.clip((_tile_noise(size, 4, 5, 192418) - 0.44) * 2.6, 0.0, 1.0)
    v_clefts = np.power(np.clip((0.26 - cleft_field + cleft_warp * 0.5) * 4.4, 0.0, 1.0), 2.1) * cleft_mask * 0.72

    # 5) Mineral mottle, desert-varnish streaks & band-limited crisp sandstone grain (PNG/WebP compact)
    rock_mottle = _tile_noise(size, 4, 4, 192425) * 0.55 + _tile_noise(size, 11, 9, 192426) * 0.45
    varnish_streak = _tile_noise(size, 14, 3, 192427)
    grain_24 = _tile_noise(size, 24, 24, 192430)
    grain_48 = _tile_noise(size, 48, 48, 192431)
    grain = grain_24 * 0.55 + grain_48 * 0.45

    # Unified geological height field (zero blister bumps; pure carved sedimentary strata & fractured shelves)
    height = (
        bed_h_val * 0.25
        + upper_lip * 0.14
        + spall_facets * 0.25
        + lamination * 0.15
        + rib_crest * 0.12
        + rock_mottle * 0.10
        + grain * 0.10
        - seam_sharp * 0.52
        - undercut * 0.18
        - rib_groove * 0.18
        - v_clefts * 0.42
    )
    height = (height - height.min()) / max(1e-6, height.max() - height.min())

    # Two-scale directional top-down sun & oblique raking slope (for crisp 3D relief on unlit MeshBasicMaterial)
    dy_h1 = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5
    dx_h1 = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5
    dy_h3 = (np.roll(height, -3, axis=0) - np.roll(height, 3, axis=0)) * 0.5
    dx_h3 = (np.roll(height, -3, axis=1) - np.roll(height, 3, axis=1)) * 0.5
    bump_slope = np.clip(-dy_h1 * 20.0 + dx_h1 * 7.0 - dy_h3 * 14.0 + dx_h3 * 5.0, -0.60, 0.76)

    # Rich sun-baked Egyptian desert sandstone palette (matching SR2 02 warm terracotta/ochre balance):
    # deep burnt-umber shale crevices -> warm terracotta-red sandstone beds -> sunlit golden-ochre ledges
    umber_r, umber_g, umber_b = 0.40, 0.25, 0.16
    terra_r, terra_g, terra_b = 0.76, 0.50, 0.33
    sand_r, sand_g, sand_b = 0.84, 0.61, 0.41
    ochre_r, ochre_g, ochre_b = 1.04, 0.79, 0.54

    t_bed = np.clip(bed_w_val * 0.42 + rock_mottle * 0.36 + lamination * 0.22, 0.0, 1.0)
    t_shelf = np.clip(bed_h_val * 0.38 + spall_facets * 0.34 + rib_crest * 0.28, 0.0, 1.0)

    base_r = terra_r + (sand_r - terra_r) * t_bed
    base_g = terra_g + (sand_g - terra_g) * t_bed
    base_b = terra_b + (sand_b - terra_b) * t_bed

    hue_r = umber_r + (base_r - umber_r) * (0.42 + 0.58 * t_shelf)
    hue_g = umber_g + (base_g - umber_g) * (0.42 + 0.58 * t_shelf)
    hue_b = umber_b + (base_b - umber_b) * (0.42 + 0.58 * t_shelf)

    lip_boost = np.clip(upper_lip * 0.50 + np.maximum(bump_slope, 0.0) * 0.48, 0.0, 1.0)
    hue_r = hue_r + (ochre_r - hue_r) * lip_boost * 0.52
    hue_g = hue_g + (ochre_g - hue_g) * lip_boost * 0.52
    hue_b = hue_b + (ochre_b - hue_b) * lip_boost * 0.52

    varnish_mod = 1.0 - np.clip((varnish_streak - 0.56) * 1.5, 0.0, 1.0) * 0.18
    crevice_ao = 1.0 - np.clip(seam_sharp * 0.64 + undercut * 0.20 + rib_groove * 0.22 + v_clefts * 0.60, 0.0, 0.78)
    ledge_light = np.clip(0.91 + bump_slope * 0.44 + upper_lip * 0.14 - undercut * 0.10, 0.34, 1.35)
    grit_mod = np.clip(0.93 + (grain - 0.5) * 0.28 + (lamination - 0.5) * 0.14, 0.72, 1.22)
    detail_mod = np.clip(ledge_light * crevice_ao * grit_mod * varnish_mod, 0.17, 1.35)

    lin_r = np.clip(hue_r * detail_mod, 0.030, 0.98)
    lin_g = np.clip(hue_g * detail_mod, 0.020, 0.95)
    lin_b = np.clip(hue_b * detail_mod, 0.014, 0.89)
    # Encode linear albedo to sRGB PNG (Three.js decodes sRGB -> linear on upload)
    albedo = np.stack(
        [np.power(lin_r, 1.0 / 2.2), np.power(lin_g, 1.0 / 2.2), np.power(lin_b, 1.0 / 2.2)],
        axis=-1,
    )
    Image.fromarray((albedo * 255.0 + 0.5).astype(np.uint8), mode="RGB").save(
        out_dir / "slot_canyon_albedo.png", optimize=True
    )

    # Tangent-space normal map from wrapped finite differences (unused at runtime on unlit canyonRock; kept compact)
    strength = 3.8
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5 * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5 * strength
    nx = -dx
    ny = -dy
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    normal = np.stack([nx * inv_len * 0.5 + 0.5, ny * inv_len * 0.5 + 0.5, nz * inv_len * 0.5 + 0.5], axis=-1)
    normal_u8 = (((np.clip(normal, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8) + 4) // 8 * 8).clip(0, 255).astype(np.uint8)
    Image.fromarray(normal_u8, mode="RGB").save(
        out_dir / "slot_canyon_normal.png", optimize=True
    )

    # ORM map: R = AO (crevices darkened in bedding seams & clefts), G = Roughness (matte sandstone), B = Metalness (0)
    ao = np.clip(0.88 + height * 0.12 - seam_sharp * 0.50 - v_clefts * 0.44 - rib_groove * 0.16, 0.20, 1.0)
    rough = np.clip(0.86 + (1.0 - upper_lip) * 0.05 + grain_24 * 0.04 + seam_sharp * 0.04, 0.80, 0.98)
    metal = np.zeros_like(ao)
    orm = np.stack([ao, rough, metal], axis=-1)
    orm_u8 = (((orm * 255.0 + 0.5).astype(np.uint8) + 2) // 4 * 4).clip(0, 255).astype(np.uint8)
    Image.fromarray(orm_u8, mode="RGB").save(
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
    geometry_only = "--geometry-only" in argv
    positional = [a for a in argv if not a.startswith("--")]
    out_dir = Path(positional[0]) if positional else Path("public/assets/front")
    out_dir.mkdir(parents=True, exist_ok=True)

    pos, nrm, uv, col, idx = build_slot_canyon_geometry()
    if not geometry_only:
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
