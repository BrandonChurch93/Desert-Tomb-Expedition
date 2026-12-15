#!/usr/bin/env python3
"""Deterministic builder for Area 6 Key Room pedestal (`keyroom.pedestal`).

Outputs:
  - public/assets/keyroom/pedestal.glb (meshes: keyroom_pedestal_stone, keyroom_pedestal_mechanism)
  - public/assets/keyroom/pedestal_albedo.webp (512x512 rough-hewn chiseled sandstone)
  - public/assets/keyroom/pedestal_normal.webp (512x512 tangent-space normal map)
"""

from __future__ import annotations

import json
import math
import os
import struct
from pathlib import Path
from typing import List, Tuple

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "assets" / "keyroom"


def fract(x: float) -> float:
    return x - math.floor(x)


def build_box_mesh(
    w: float,
    h: float,
    d: float,
    sx: int,
    sy: int,
    sz: int,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Build a subdivided box matching Three.js BoxGeometry(w, h, d, sx, sy, sz)."""
    positions: List[Tuple[float, float, float]] = []
    uvs: List[Tuple[float, float]] = []
    indices: List[int] = []

    def add_plane(
        u_idx: int,
        v_idx: int,
        w_idx: int,
        udir: float,
        vdir: float,
        width: float,
        height: float,
        depth: float,
        grid_x: int,
        grid_y: int,
    ) -> None:
        base = len(positions)
        seg_w = width / grid_x
        seg_h = height / grid_y
        hw = width * 0.5
        hh = height * 0.5
        hd = depth * 0.5
        gx1 = grid_x + 1
        for iy in range(grid_y + 1):
            y = iy * seg_h - hh
            for ix in range(grid_x + 1):
                x = ix * seg_w - hw
                vec = [0.0, 0.0, 0.0]
                vec[u_idx] = x * udir
                vec[v_idx] = y * vdir
                vec[w_idx] = hd
                positions.append((vec[0], vec[1], vec[2]))
                uvs.append((ix / grid_x, 1.0 - (iy / grid_y)))
        for iy in range(grid_y):
            for ix in range(grid_x):
                a = base + ix + gx1 * iy
                b = base + ix + gx1 * (iy + 1)
                c = base + (ix + 1) + gx1 * (iy + 1)
                d_i = base + (ix + 1) + gx1 * iy
                indices.extend([a, b, d_i, b, c, d_i])

    # +X, -X, +Y, -Y, +Z, -Z (exact Three.js BoxGeometry face order & winding)
    add_plane(2, 1, 0, -1.0, -1.0, d, h, w, sz, sy)
    add_plane(2, 1, 0, 1.0, -1.0, d, h, -w, sz, sy)
    add_plane(0, 2, 1, 1.0, 1.0, w, d, h, sx, sz)
    add_plane(0, 2, 1, 1.0, -1.0, w, d, -h, sx, sz)
    add_plane(0, 1, 2, 1.0, -1.0, w, h, d, sx, sy)
    add_plane(0, 1, 2, -1.0, -1.0, w, h, -d, sx, sy)

    return (
        np.asarray(positions, dtype=np.float32),
        np.asarray(uvs, dtype=np.float32),
        np.asarray(indices, dtype=np.uint32),
    )


def compute_vertex_normals(pos: np.ndarray, indices: np.ndarray) -> np.ndarray:
    normals = np.zeros_like(pos, dtype=np.float64)
    tris = indices.reshape(-1, 3)
    v0 = pos[tris[:, 0]].astype(np.float64)
    v1 = pos[tris[:, 1]].astype(np.float64)
    v2 = pos[tris[:, 2]].astype(np.float64)
    fn = np.cross(v1 - v0, v2 - v0)
    for k in range(3):
        np.add.at(normals, tris[:, k], fn)
    lens = np.linalg.norm(normals, axis=1, keepdims=True)
    lens = np.where(lens > 1e-12, lens, 1.0)
    return (normals / lens).astype(np.float32)


def build_dodecahedron(radius: float = 0.5) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Build a crisp flat-faceted icosphere-like spall chip (12-face dodecahedron hull)."""
    t = (1.0 + math.sqrt(5.0)) / 2.0
    r = 1.0 / t
    raw = [
        (-1, -1, -1), (-1, -1, 1), (-1, 1, -1), (-1, 1, 1),
        (1, -1, -1), (1, -1, 1), (1, 1, -1), (1, 1, 1),
        (0, -r, -t), (0, -r, t), (0, r, -t), (0, r, t),
        (-r, -t, 0), (-r, t, 0), (r, -t, 0), (r, t, 0),
        (-t, 0, -r), (t, 0, -r), (-t, 0, r), (t, 0, r),
    ]
    verts = np.asarray(raw, dtype=np.float64)
    verts = verts / np.linalg.norm(verts, axis=1, keepdims=True) * radius
    faces = [
        (3, 11, 7), (3, 7, 15), (3, 15, 13),
        (7, 19, 17), (7, 17, 6), (7, 6, 15),
        (17, 4, 8), (17, 8, 10), (17, 10, 6),
        (8, 0, 16), (8, 16, 2), (8, 2, 10),
        (0, 12, 1), (0, 1, 18), (0, 18, 16),
        (6, 10, 2), (6, 2, 13), (6, 13, 15),
        (2, 16, 18), (2, 18, 3), (2, 3, 13),
        (18, 1, 9), (18, 9, 11), (18, 11, 3),
        (4, 14, 12), (4, 12, 0), (4, 0, 8),
        (11, 9, 5), (11, 5, 19), (11, 19, 7),
        (19, 5, 14), (19, 14, 4), (19, 4, 17),
        (1, 12, 14), (1, 14, 5), (1, 5, 9),
    ]
    pos_out: List[Tuple[float, float, float]] = []
    uv_out: List[Tuple[float, float]] = []
    idx_out: List[int] = []
    for a, b, c in faces:
        base = len(pos_out)
        for vi in (a, b, c):
            vx, vy, vz = verts[vi]
            pos_out.append((float(vx), float(vy), float(vz)))
            uv_out.append((0.5 + math.atan2(vz, vx) / (2 * math.pi), 0.5 + vy / max(radius, 1e-6) * 0.5))
        idx_out.extend([base, base + 1, base + 2])
    return (
        np.asarray(pos_out, dtype=np.float32),
        np.asarray(uv_out, dtype=np.float32),
        np.asarray(idx_out, dtype=np.uint32),
    )


def euler_xyz_matrix(rx: float, ry: float, rz: float) -> np.ndarray:
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    mx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], dtype=np.float64)
    my = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], dtype=np.float64)
    mz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], dtype=np.float64)
    return mx @ my @ mz


def build_pedestal_stone() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build sculpted rough-hewn sandstone pedestal matching geometry.ts dimensions & S07 look."""
    w, h, d = 0.78, 1.0, 0.78
    hw, hh, hd = w * 0.5, h * 0.5, d * 0.5
    tag_seed = 17.3
    amp = 0.012
    pos, uv, indices = build_box_mesh(w, h, d, 12, 18, 12)

    # Pass 1: organic chiseled block displacement (identical to buildChiseledBlockGeo)
    for i in range(len(pos)):
        x, y, z = float(pos[i, 0]), float(pos[i, 1]), float(pos[i, 2])
        qx = round(x * 100.0)
        qy = round(y * 100.0)
        qz = round(z * 100.0)
        n1 = fract(math.sin(qx * 12.9898 + qy * 78.233 + qz * 37.719 + tag_seed) * 43758.5453) * 2.0 - 1.0
        n2 = fract(math.sin(qx * 39.346 + qy * 11.135 + qz * 83.155 + tag_seed * 1.7) * 24634.6345) * 2.0 - 1.0
        n3 = fract(math.sin(qx * 73.156 + qy * 52.235 + qz * 19.832 + tag_seed * 2.3) * 18423.3127) * 2.0 - 1.0

        ax = abs(x) / hw
        ay = abs(y) / hh
        az = abs(z) / hd
        corner_edge = max(0.0, (ax + az - 1.52) * 0.24)
        top_bot_edge = max(0.0, (ay + max(ax, az) - 1.62) * 0.18)
        chip_jagged = 0.72 + 0.56 * abs(n2)
        edge_factor = (corner_edge + top_bot_edge) * chip_jagged
        flat_top = (y > hh - 0.015) and (ax < 0.78) and (az < 0.78)
        if edge_factor > 0.0:
            x *= 1.0 - min(0.11, edge_factor * 0.34)
            z *= 1.0 - min(0.11, edge_factor * 0.34)
            if not flat_top:
                y *= 1.0 - min(0.06, edge_factor * 0.18)
        x += n1 * amp * (1.0 if ax > 0.2 else 0.45)
        z += n3 * amp * (1.0 if az > 0.2 else 0.45)
        if not flat_top:
            y += n2 * amp * 0.72
        pos[i, 0] = max(-hw, min(hw, x))
        pos[i, 1] = max(-hh, min(hh, y))
        pos[i, 2] = max(-hd, min(hd, z))

    # Pass 2: dressed-stone ashlar courses, foot flare, waist taper, corner chamfers, flutes
    for i in range(len(pos)):
        bx, by, bz = float(pos[i, 0]), float(pos[i, 1]), float(pos[i, 2])
        ax = abs(bx) / 0.39
        az = abs(bz) / 0.39
        v_mask = max(0.0, min(1.0, (0.46 - abs(by)) / 0.09))

        foot_flare = max(0.0, (-0.34 - by) / 0.16)
        waist_pinch = math.exp(-((by - 0.04) / 0.28) ** 2) * 0.009
        scale_xz = 1.0 + foot_flare * 0.042 - waist_pinch
        bx *= scale_xz
        bz *= scale_xz

        upper_groove = math.exp(-((by - 0.34) / 0.020) ** 2) * 0.016
        lower_groove = math.exp(-((by + 0.34) / 0.020) ** 2) * 0.015
        mid_course_1 = math.exp(-((by - 0.16) / 0.015) ** 2) * 0.012
        mid_course_2 = math.exp(-((by + 0.15) / 0.015) ** 2) * 0.012
        in_mid_band = 1.0 if (-0.15 < by < 0.16) else 0.0
        vert_joint_z = in_mid_band * math.exp(-((bx + 0.06) / 0.016) ** 2) * 0.010
        vert_joint_x = in_mid_band * math.exp(-((bz - 0.05) / 0.016) ** 2) * 0.010
        groove_inset = (upper_groove + lower_groove + mid_course_1 + mid_course_2) * (
            1.0 - max(0.0, (by - 0.45) / 0.05)
        )
        if (groove_inset > 0.0005 or vert_joint_z > 0.0005 or vert_joint_x > 0.0005) and (ax > 0.65 or az > 0.65):
            edge_chip = 0.84 + 0.16 * math.sin(bx * 23.0 - bz * 19.0 + by * 11.0)
            if az >= ax and bz != 0.0:
                bz -= math.copysign(1.0, bz) * (groove_inset + vert_joint_z) * edge_chip
            if ax >= az and bx != 0.0:
                bx -= math.copysign(1.0, bx) * (groove_inset + vert_joint_x) * edge_chip

        if v_mask > 0.0 and abs(by) < 0.47:
            strata_ledge = math.sin(by * 28.0 + math.sin(bx * 5.4 - bz * 4.9) * 0.45) * 0.0038 * v_mask
            wear = 0.72 + 0.28 * math.sin(by * 13.7 + bx * 9.1 - bz * 11.3)
            if az > ax and az > 0.70 and bz != 0.0:
                edge_fade = max(0.0, min(1.0, (0.88 - ax) / 0.18))
                flute = math.sin(bx * 38.0 + math.sin(by * 4.8) * 0.35) * 0.0028 * v_mask * edge_fade * wear
                bz += math.copysign(1.0, bz) * (flute + strata_ledge)
            elif ax >= az and ax > 0.70 and bx != 0.0:
                edge_fade = max(0.0, min(1.0, (0.88 - az) / 0.18))
                flute = math.sin(bz * 38.0 + math.sin(by * 4.8 + 1.1) * 0.35) * 0.0028 * v_mask * edge_fade * wear
                bx += math.copysign(1.0, bx) * (flute + strata_ledge)
            corner_chamfer = max(0.0, (ax + az - 1.54) / 0.46)
            if corner_chamfer > 0.0:
                chip_mod = 0.72 + 0.28 * math.sin(by * 15.3 + bx * 11.7 - bz * 9.3)
                inset = (corner_chamfer ** 1.35) * 0.032 * chip_mod * v_mask
                if bx != 0.0:
                    bx -= math.copysign(1.0, bx) * inset
                if bz != 0.0:
                    bz -= math.copysign(1.0, bz) * inset

        pos[i, 0] = max(-0.415, min(0.415, bx))
        pos[i, 1] = by + 0.5  # Base sits at y = 0.0, top at y = 1.0
        pos[i, 2] = max(-0.415, min(0.415, bz))
        if abs(by) < 0.495:
            uv[i, 0] *= 1.55
            uv[i, 1] *= 1.65

    # Append 10 deterministic tiny angular limestone spall chips along top rim
    rim_chips = [
        (-0.29, 0.27, 0.032, 0.011, 0.024, 0.4),
        (-0.22, 0.30, 0.020, 0.008, 0.018, 1.3),
        (-0.31, -0.22, 0.028, 0.010, 0.022, 2.1),
        (-0.14, -0.31, 0.024, 0.009, 0.019, 0.9),
        (0.08, 0.30, 0.026, 0.009, 0.021, 1.8),
        (0.25, 0.27, 0.034, 0.012, 0.026, 2.6),
        (0.30, 0.16, 0.021, 0.008, 0.017, 0.5),
        (0.29, -0.24, 0.030, 0.011, 0.024, 1.5),
        (0.18, -0.30, 0.019, 0.008, 0.016, 2.9),
        (-0.04, 0.31, 0.018, 0.007, 0.016, 0.7),
    ]
    chip_p, chip_uv, chip_i = build_dodecahedron(0.5)
    pos_list = [pos]
    uv_list = [uv]
    idx_list = [indices]
    v_offset = len(pos)
    for cx, cz, sx, sy, sz, rot in rim_chips:
        rot_m = euler_xyz_matrix(rot * 0.4, rot, rot * 0.25)
        scaled = chip_p.astype(np.float64) * np.array([sx, sy, sz], dtype=np.float64)
        world = (scaled @ rot_m.T) + np.array([cx, 1.001 + sy * 0.32, cz], dtype=np.float64)
        pos_list.append(world.astype(np.float32))
        uv_list.append(chip_uv.copy())
        idx_list.append(chip_i + v_offset)
        v_offset += len(chip_p)

    all_pos = np.concatenate(pos_list, axis=0)
    all_uv = np.concatenate(uv_list, axis=0)
    all_idx = np.concatenate(idx_list, axis=0)
    all_norm = compute_vertex_normals(all_pos, all_idx)

    # Bake weathered stone foot AO, course joints, key contact AO, verdigris stain, and S07 chiaroscuro
    colors = np.zeros((len(all_pos), 3), dtype=np.float32)
    for i in range(len(all_pos)):
        px, py, pz = float(all_pos[i, 0]), float(all_pos[i, 1]), float(all_pos[i, 2])
        nx, ny = float(all_norm[i, 0]), float(all_norm[i, 1])
        base_dark = min(1.0, max(0.0, py / 0.56))
        foot_ao = min(
            0.78,
            (max(0.0, 1.0 - py / 0.42) ** 1.45) * 0.56 + (max(0.0, 1.0 - py / 0.18) ** 1.8) * 0.28,
        )
        ax = abs(px) / 0.39
        az = abs(pz) / 0.39
        top_face = max(0.0, min(1.0, (ny - 0.45) / 0.45))
        side_mask = (
            (1.0 - top_face)
            * max(0.0, min(1.0, (0.94 - py) / 0.10))
            * max(0.0, min(1.0, (py - 0.04) / 0.08))
        )
        corner_sum = ax + az
        bevel_prox = max(0.0, (corner_sum - 1.58) / 0.42)
        bevel_chip = 0.62 + 0.38 * math.sin(py * 17.3 + px * 11.1 - pz * 9.7)
        corner_bevel_wear = (bevel_prox ** 1.15) * bevel_chip * 0.26 * side_mask
        corner_shadow = math.exp(-((corner_sum - 1.48) / 0.14) ** 2) * 0.24 * side_mask

        top_lip_under_ao = math.exp(-((py - 0.94) / 0.036) ** 2) * 0.24 * (1.0 - top_face)
        upper_groove_ao = math.exp(-((py - 0.84) / 0.024) ** 2) * 0.38 * (1.0 - top_face) + top_lip_under_ao
        lower_groove_ao = math.exp(-((py - 0.16) / 0.024) ** 2) * 0.34 * (1.0 - top_face)
        mid_course_1_ao = math.exp(-((py - 0.66) / 0.018) ** 2) * 0.36 * (1.0 - top_face)
        mid_course_2_ao = math.exp(-((py - 0.35) / 0.018) ** 2) * 0.36 * (1.0 - top_face)
        in_mid_course = 1.0 if (0.35 < py < 0.66) else 0.0
        vert_joint_coord = (px + 0.06) if az >= ax else (pz - 0.05)
        vert_joint_ao = in_mid_course * math.exp(-((vert_joint_coord / 0.018) ** 2)) * 0.30 * (1.0 - top_face)
        course_bevel_lift = (
            math.exp(-((py - 0.812) / 0.016) ** 2)
            + math.exp(-((py - 0.634) / 0.015) ** 2)
            + math.exp(-((py - 0.324) / 0.015) ** 2)
        ) * 0.16 * (1.0 - top_face)
        block_tone = (1.0 - top_face) * (
            0.04 if py > 0.66 else ((-0.04 if vert_joint_coord > 0 else 0.035) if py > 0.35 else -0.02)
        )
        course_joint_ao = upper_groove_ao + lower_groove_ao + mid_course_1_ao + mid_course_2_ao + vert_joint_ao

        strata = side_mask * math.sin(py * 28.0 + math.sin(px * 5.4 - pz * 4.9) * 0.45) * 0.055
        crack_wave = abs(math.sin(px * 9.7 - py * 6.4 + pz * 8.3 + math.sin(py * 14.2) * 0.6))
        crack_ao = side_mask * ((1.0 - crack_wave / 0.085) * 0.24 if crack_wave < 0.085 else 0.0)
        flute_coord = px if az > ax else pz
        flute_wave = math.sin(flute_coord * 38.0 + math.sin((py - 0.5) * 4.8) * 0.35)
        flute_edge_fade = max(0.0, min(1.0, (0.88 - min(ax, az)) / 0.18))
        flute_shade = side_mask * flute_edge_fade * flute_wave * 0.045

        right_grad = max(0.0, min(1.0, (px + 0.39) / 0.78))
        upper_right_catch = (right_grad ** 1.85) * max(0.0, min(1.0, (py - 0.28) / 0.70)) * 0.44
        right_face_boost = (1.0 - top_face) * (max(0.0, nx) * 0.62 + (right_grad ** 1.9) * 0.32 + upper_right_catch)
        front_shade = (1.0 - top_face) * ((1.0 - right_grad * 0.82) ** 1.15) * 0.78

        rim_band = max(0.0, min(1.0, (max(abs(px), abs(pz)) - 0.16) / 0.21))
        right_edge_rim = (right_grad ** 1.75) * (0.42 + 0.58 * rim_band)
        top_lift = top_face * (0.31 + rim_band * 0.26 * (0.22 + 0.78 * right_grad) + right_edge_rim * 0.74)

        key_dx = (px - 0.01) / 0.21
        key_dz = (pz - 0.005) / 0.058
        shaft_d2 = key_dx * key_dx + key_dz * key_dz
        bow_d2 = ((px + 0.14) / 0.105) ** 2 + ((pz - 0.005) / 0.095) ** 2
        bit_d2 = ((px - 0.16) / 0.068) ** 2 + ((pz + 0.01) / 0.065) ** 2
        key_footprint = min(
            1.0,
            math.exp(-shaft_d2 * 1.95) * 0.92 + math.exp(-bow_d2 * 1.65) * 0.88 + math.exp(-bit_d2 * 1.75) * 0.76,
        )
        key_contact_ao = top_face * (key_footprint * 0.66 if py > 0.99 else 0.0)
        dust_wave = 0.5 + 0.5 * math.sin(px * 15.7 + pz * 19.3) * math.cos(px * 11.2 - pz * 13.8)
        key_mineral_stain = (
            top_face
            * min(1.0, math.exp(-shaft_d2 * 0.68) + math.exp(-bow_d2 * 0.72) * 0.85)
            * (0.68 + 0.32 * dust_wave)
            if py > 0.99
            else 0.0
        )
        is_chip = py > 1.0015
        rim_dust = 0.22 if is_chip else top_face * rim_band * max(0.0, dust_wave - 0.32) * 0.26
        grit = (fract(math.sin(px * 27.1 + py * 19.3 + pz * 31.7) * 43758.5453) - 0.5) * 0.14

        raw_shade = (
            (0.36 + 0.54 * base_dark) * (1.0 - corner_shadow)
            - front_shade
            - course_joint_ao
            - crack_ao
            + course_bevel_lift
            + block_tone
            + right_face_boost
            + flute_shade
            + strata
            + corner_bevel_wear * 0.85
            + top_lift
            + rim_dust
            + grit
        ) * (1.0 - foot_ao) * (1.0 - key_contact_ao) * (1.0 - key_mineral_stain * 0.12)
        shade = max(0.10, min(1.46 + top_face * 0.22, raw_shade))

        side_warmth = 1.0 - top_face
        r = shade * (0.94 + side_warmth * 0.04 + right_face_boost * 0.14 + top_face * 0.02 + rim_dust * 0.05 - key_mineral_stain * 0.16)
        g = shade * (0.95 - side_warmth * 0.01 + top_face * 0.09 + right_face_boost * 0.08 + rim_dust * 0.06 + key_mineral_stain * 0.03)
        b = shade * (0.87 - side_warmth * 0.06 - right_face_boost * 0.04 + top_face * 0.25 + rim_dust * 0.10 + key_mineral_stain * 0.05)
        # glTF COLOR_0 is clamped to [0, 1] for normalized or float; keep float32 HDR-preserving values >= 0
        colors[i, 0] = max(0.0, r)
        colors[i, 1] = max(0.0, g)
        colors[i, 2] = max(0.0, b)

    return all_pos, all_norm, all_uv, colors, all_idx


def build_pedestal_mechanism() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Build flush recessed bronze trigger pin hidden inside pedestal top."""
    pos, uv, idx = build_box_mesh(0.10, 0.004, 0.04, 1, 1, 1)
    pos[:, 1] += 0.994
    norm = compute_vertex_normals(pos, idx)
    return pos, norm, uv, idx


def write_glb(
    out_path: Path,
    stone: Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray],
    mech: Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray],
) -> None:
    buf = bytearray()
    buffer_views = []
    accessors = []

    def append_bytes(data: bytes, target: int) -> int:
        while len(buf) % 4 != 0:
            buf.append(0)
        offset = len(buf)
        buf.extend(data)
        bv_idx = len(buffer_views)
        buffer_views.append(
            {
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(data),
                "target": target,
            }
        )
        return bv_idx

    def add_vec_accessor(arr: np.ndarray, acc_type: str, with_minmax: bool = False) -> int:
        arr32 = np.ascontiguousarray(arr, dtype=np.float32)
        bv = append_bytes(arr32.tobytes(), 34962)
        acc = {
            "bufferView": bv,
            "componentType": 5126,
            "count": int(arr32.shape[0]),
            "type": acc_type,
        }
        if with_minmax:
            acc["min"] = [float(x) for x in arr32.min(axis=0)]
            acc["max"] = [float(x) for x in arr32.max(axis=0)]
        idx = len(accessors)
        accessors.append(acc)
        return idx

    def add_idx_accessor(arr: np.ndarray) -> int:
        if int(arr.max()) < 65536:
            arr_c = np.ascontiguousarray(arr, dtype=np.uint16)
            comp = 5123
        else:
            arr_c = np.ascontiguousarray(arr, dtype=np.uint32)
            comp = 5125
        bv = append_bytes(arr_c.tobytes(), 34963)
        idx = len(accessors)
        accessors.append(
            {
                "bufferView": bv,
                "componentType": comp,
                "count": int(arr_c.shape[0]),
                "type": "SCALAR",
            }
        )
        return idx

    s_pos, s_norm, s_uv, s_col, s_idx = stone
    m_pos, m_norm, m_uv, m_idx = mech

    stone_attrs = {
        "POSITION": add_vec_accessor(s_pos, "VEC3", with_minmax=True),
        "NORMAL": add_vec_accessor(s_norm, "VEC3"),
        "TEXCOORD_0": add_vec_accessor(s_uv, "VEC2"),
        "COLOR_0": add_vec_accessor(s_col, "VEC3"),
    }
    stone_indices = add_idx_accessor(s_idx)

    mech_attrs = {
        "POSITION": add_vec_accessor(m_pos, "VEC3", with_minmax=True),
        "NORMAL": add_vec_accessor(m_norm, "VEC3"),
        "TEXCOORD_0": add_vec_accessor(m_uv, "VEC2"),
    }
    mech_indices = add_idx_accessor(m_idx)

    while len(buf) % 4 != 0:
        buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "keyroom-pedestal-builder"},
        "scene": 0,
        "scenes": [{"name": "keyroom_pedestal_scene", "nodes": [0, 1]}],
        "nodes": [
            {"name": "keyroom_pedestal_stone", "mesh": 0},
            {"name": "keyroom_pedestal_mechanism", "mesh": 1},
        ],
        "meshes": [
            {
                "name": "keyroom_pedestal_stone",
                "primitives": [{"attributes": stone_attrs, "indices": stone_indices, "mode": 4}],
            },
            {
                "name": "keyroom_pedestal_mechanism",
                "primitives": [{"attributes": mech_attrs, "indices": mech_indices, "mode": 4}],
            },
        ],
        "buffers": [{"byteLength": len(buf)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(buf)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(buf), 0x004E4942) + bytes(buf)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(header + json_chunk + bin_chunk)


def build_sandstone_maps(size: int = 512) -> Tuple[Image.Image, Image.Image]:
    """Deterministic 512x512 seamless rough-hewn chiseled sandstone albedo & normal maps."""
    y_grid, x_grid = np.mgrid[0:size, 0:size].astype(np.float64)
    u = x_grid / size
    v = y_grid / size

    # Tileable multi-octave sandstone strata + chisel pitting using periodic trig harmonics
    tau = 2.0 * math.pi
    strata = (
        0.45 * np.sin(v * tau * 6.0 + 0.5 * np.sin(u * tau * 2.0))
        + 0.25 * np.sin(v * tau * 14.0 + 0.35 * np.cos(u * tau * 4.0 + 0.7))
        + 0.15 * np.sin(v * tau * 29.0 - 0.25 * np.sin(u * tau * 7.0))
    )
    chisel = (
        0.30 * np.sin(u * tau * 18.0 + 0.4 * np.sin(v * tau * 5.0))
        + 0.20 * np.cos((u * 11.0 + v * 9.0) * tau)
        + 0.18 * np.sin((u * 23.0 - v * 17.0) * tau + 1.3)
    )
    # Deterministic smooth limestone grain (2x2 & 4x4 filtered so normal map stays crisp & compact)
    rng = np.random.default_rng(52601)
    grain_coarse = rng.standard_normal((size // 4, size // 4))
    grain_coarse = np.repeat(np.repeat(grain_coarse, 4, axis=0), 4, axis=1)
    grain_mid = rng.standard_normal((size // 2, size // 2))
    grain_mid = np.repeat(np.repeat(grain_mid, 2, axis=0), 2, axis=1)

    # Pits & tiny limestone pores
    pits_raw = rng.random((size // 4, size // 4))
    pits = np.where(pits_raw < 0.055, -(0.055 - pits_raw) / 0.055, 0.0)
    pits = np.repeat(np.repeat(pits, 4, axis=0), 4, axis=1)

    height = 0.55 + 0.14 * strata + 0.09 * chisel + 0.07 * grain_coarse + 0.032 * grain_mid + 0.18 * pits
    # Gentle 3x3 box smoothing so carved sandstone reads as chiseled stone rather than pixel noise
    height = (
        height
        + np.roll(height, 1, axis=0)
        + np.roll(height, -1, axis=0)
        + np.roll(height, 1, axis=1)
        + np.roll(height, -1, axis=1)
    ) / 5.0
    height = np.clip(height, 0.0, 1.0)

    # Warm weathered buff-limestone albedo (calibrated to match monolithStoneMap brightness)
    base_r = 186.0 + (height - 0.55) * 74.0 + strata * 6.0
    base_g = 172.0 + (height - 0.55) * 68.0 + strata * 4.0
    base_b = 146.0 + (height - 0.55) * 56.0 - strata * 3.0
    albedo_arr = np.stack(
        [np.clip(base_r, 0, 255), np.clip(base_g, 0, 255), np.clip(base_b, 0, 255)],
        axis=-1,
    ).astype(np.uint8)
    albedo_img = Image.fromarray(albedo_arr, mode="RGB")

    # Tangent-space normal map via periodic finite differences
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 3.2
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 3.2
    nx = -dx
    ny = -dy
    nz = np.ones_like(height)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx /= nlen
    ny /= nlen
    nz /= nlen
    norm_arr = np.stack(
        [
            np.clip((nx * 0.5 + 0.5) * 255.0, 0, 255),
            np.clip((ny * 0.5 + 0.5) * 255.0, 0, 255),
            np.clip((nz * 0.5 + 0.5) * 255.0, 0, 255),
        ],
        axis=-1,
    ).astype(np.uint8)
    normal_img = Image.fromarray(norm_arr, mode="RGB")
    return albedo_img, normal_img


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    stone = build_pedestal_stone()
    mech = build_pedestal_mechanism()
    glb_path = OUT_DIR / "pedestal.glb"
    write_glb(glb_path, stone, mech)

    albedo_img, normal_img = build_sandstone_maps(512)
    albedo_path = OUT_DIR / "pedestal_albedo.webp"
    normal_path = OUT_DIR / "pedestal_normal.webp"
    albedo_img.save(albedo_path, format="WEBP", quality=84, method=6)
    normal_img.save(normal_path, format="WEBP", quality=82, method=6)

    for p in (glb_path, albedo_path, normal_path):
        print(f"WROTE {p.relative_to(ROOT)} ({p.stat().st_size} B)")
    print(f"stone verts={len(stone[0])} tris={len(stone[4]) // 3} bbox_min={stone[0].min(axis=0).round(3)} bbox_max={stone[0].max(axis=0).round(3)}")
    print(f"mech  verts={len(mech[0])} tris={len(mech[3]) // 3}")


if __name__ == "__main__":
    main()
