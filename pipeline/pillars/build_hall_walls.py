#!/usr/bin/env python3
"""
Deterministic pure-Python offline builder for Hall of Pillars sandstone block walls
and ceiling stone (`pillars.sandstone-block-walls`):
  1. `public/assets/pillars_treasury/hall_walls.glb` (glTF 2.0 binary, two named meshes:
     `hall_walls_relief` and `hall_ceiling_stone`, each with TEXCOORD_0 tileable stone UVs
     and TEXCOORD_1 second-UV mask coordinates).
  2. `public/assets/pillars_treasury/hall_walls_soot_mask.png` (512x256 RGBA PNG, script-made:
     RGB = wall tone calibration + upper-wall darkening + oil-fire soot plumes; A = soot roughness mask).
  3. `public/assets/pillars_treasury/hall_ceiling_mask.png` (256x256 RGB PNG, script-made:
     RGB = weathered limestone tone calibration + coffer-recess darkening + beam-soffit tint).

Base stone PBR maps are reused directly from existing build assets (`0 B` added):
  - Walls: `public/assets/bridge_keyroom/blocks_{albedo,normal,orm}.png`
  - Ceiling: `public/assets/bridge_keyroom/slab_{albedo,normal,orm}.png`

Zero bpy imports.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path
from typing import List, Tuple

import numpy as np
from PIL import Image

Vec3 = Tuple[float, float, float]
Vec2 = Tuple[float, float]


def clamp(v: float, lo: float, hi: float) -> float:
    return lo if v < lo else (hi if v > hi else v)


def smoothstep(e0: float, e1: float, x: float) -> float:
    t = clamp((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def det_hash(a: int, b: int, c: int) -> float:
    n = (a * 374761393 + b * 668265263 + c * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return (n & 0xFFFFFF) / float(0x1000000)


class MeshBuilder:
    def __init__(self, name: str) -> None:
        self.name = name
        self.positions: List[float] = []
        self.normals: List[float] = []
        self.uv0: List[float] = []
        self.uv1: List[float] = []
        self.indices: List[int] = []

    def add_quad(
        self,
        p0: Vec3,
        p1: Vec3,
        p2: Vec3,
        p3: Vec3,
        normal: Vec3,
        uv0s: Tuple[Vec2, Vec2, Vec2, Vec2],
        uv1s: Tuple[Vec2, Vec2, Vec2, Vec2],
    ) -> None:
        base = len(self.positions) // 3
        for p, u0, u1 in zip((p0, p1, p2, p3), uv0s, uv1s):
            self.positions.extend(p)
            self.normals.extend(normal)
            self.uv0.extend(u0)
            self.uv1.extend(u1)
        self.indices.extend((base, base + 1, base + 2, base, base + 2, base + 3))

    def _wall_uv0(self, p: Vec3, n: Vec3) -> Vec2:
        # Tileable stone UVs: ~2.8 m per tile of bridge_keyroom/blocks_*.png
        wx, wy, wz = p
        nx, ny, nz = abs(n[0]), abs(n[1]), abs(n[2])
        tile = 2.8
        if nx >= ny and nx >= nz:
            return ((wz + 53.0) / tile, (wy + 3.5) / tile)
        if nz >= ny:
            return ((wx + 5.0) / tile, (wy + 3.5) / tile)
        return ((wx + 5.0) / tile, (wz + 53.0) / tile)

    def _wall_uv1(self, p: Vec3, region: str) -> Vec2:
        # Second UV into hall_walls_soot_mask.png (512x256, flipY=false):
        #   left  wall: u1 in [0.01, 0.44], v1 in [0.01, 0.99] (z in [-53, -28], y in [-3.5, 5.5])
        #   right wall: u1 in [0.47, 0.90], v1 in [0.01, 0.99]
        #   end   wall: u1 in [0.93, 0.99], v1 in [0.01, 0.99]
        _, wy, wz = p
        ty = clamp((wy + 3.5) / 9.0, 0.0, 1.0)
        tz = clamp((wz + 53.0) / 25.0, 0.0, 1.0)
        v1 = 0.01 + ty * 0.98
        if region == "left":
            return (0.01 + tz * 0.43, v1)
        if region == "right":
            return (0.47 + tz * 0.43, v1)
        return (0.96, v1)

    def _ceil_uv0(self, p: Vec3, n: Vec3) -> Vec2:
        # Tileable stone UVs: ~2.6 m per tile of bridge_keyroom/slab_*.png
        wx, wy, wz = p
        nx, ny, nz = abs(n[0]), abs(n[1]), abs(n[2])
        tile = 2.6
        if ny >= nx and ny >= nz:
            return ((wx + 5.0) / tile, (wz + 53.0) / tile)
        if nx >= nz:
            return ((wz + 53.0) / tile, (wy + 3.5) / tile)
        return ((wx + 5.0) / tile, (wy + 3.5) / tile)

    def _ceil_uv1(self, p: Vec3, n: Vec3, kind: str) -> Vec2:
        # Second UV into hall_ceiling_mask.png (256x256, flipY=false):
        #   slab (upper coffer): u1 in [0.02, 0.62], v1 in [0.02, 0.98] (x in [-5, 5], z in [-53, -28])
        #   beam soffit (horiz): u1 in [0.68, 0.82], v1 in [0.02, 0.98]
        #   beam vert face     : u1 in [0.86, 0.98], v1 in [0.02, 0.98]
        wx, wy, wz = p
        tx = clamp((wx + 5.0) / 10.0, 0.0, 1.0)
        tz = clamp((wz + 53.0) / 25.0, 0.0, 1.0)
        if kind == "slab" and abs(n[1]) > 0.5:
            return (0.02 + tx * 0.60, 0.02 + tz * 0.96)
        ty = clamp((wy - 4.85) / 0.70, 0.0, 1.0)
        if abs(n[1]) > 0.5:
            return (0.75, 0.02 + ty * 0.96)
        return (0.92, 0.02 + ty * 0.96)

    def add_box(
        self,
        cx: float,
        cy: float,
        cz: float,
        sx: float,
        sy: float,
        sz: float,
        uv_mode: str = "wall",
        region: str = "end",
        skip_faces: Tuple[str, ...] = (),
    ) -> None:
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        x0, x1 = cx - hx, cx + hx
        y0, y1 = cy - hy, cy + hy
        z0, z1 = cz - hz, cz + hz

        faces = [
            ("+x", (1.0, 0.0, 0.0), (x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)),
            ("-x", (-1.0, 0.0, 0.0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)),
            ("+y", (0.0, 1.0, 0.0), (x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)),
            ("-y", (0.0, -1.0, 0.0), (x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)),
            ("+z", (0.0, 0.0, 1.0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)),
            ("-z", (0.0, 0.0, -1.0), (x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)),
        ]
        for fname, n, p0, p1, p2, p3 in faces:
            if fname in skip_faces:
                continue
            pts = (p0, p1, p2, p3)
            if uv_mode == "wall":
                u0s = tuple(self._wall_uv0(p, n) for p in pts)
                u1s = tuple(self._wall_uv1(p, region) for p in pts)
            else:
                u0s = tuple(self._ceil_uv0(p, n) for p in pts)
                u1s = tuple(self._ceil_uv1(p, n, region) for p in pts)
            self.add_quad(p0, p1, p2, p3, n, u0s, u1s)  # type: ignore[arg-type]

    def add_bevelled_block_on_x_wall(
        self,
        x_face: float,
        inward_dir: float,
        y0: float,
        y1: float,
        z0: float,
        z1: float,
        depth: float,
        bevel: float,
        region: str,
    ) -> None:
        xb = x_face
        xf = x_face + inward_dir * depth
        yb0, yb1 = y0 + bevel, y1 - bevel
        zb0, zb1 = z0 + bevel, z1 - bevel
        if yb1 <= yb0 or zb1 <= zb0:
            return

        n_front = (inward_dir, 0.0, 0.0)
        if inward_dir > 0:
            f0, f1, f2, f3 = (xf, yb0, zb1), (xf, yb0, zb0), (xf, yb1, zb0), (xf, yb1, zb1)
            b0, b1, b2, b3 = (xb, y0, z1), (xb, y0, z0), (xb, y1, z0), (xb, y1, z1)
        else:
            f0, f1, f2, f3 = (xf, yb0, zb0), (xf, yb0, zb1), (xf, yb1, zb1), (xf, yb1, zb0)
            b0, b1, b2, b3 = (xb, y0, z0), (xb, y0, z1), (xb, y1, z1), (xb, y1, z0)

        def emit(q0: Vec3, q1: Vec3, q2: Vec3, q3: Vec3, n: Vec3) -> None:
            pts = (q0, q1, q2, q3)
            u0s = tuple(self._wall_uv0(p, n_front) for p in pts)
            u1s = tuple(self._wall_uv1(p, region) for p in pts)
            self.add_quad(q0, q1, q2, q3, n, u0s, u1s)  # type: ignore[arg-type]

        emit(f0, f1, f2, f3, n_front)
        inv = 1.0 / math.sqrt(depth * depth + bevel * bevel)
        nx_b = inward_dir * bevel * inv
        nyz_b = depth * inv
        emit(b0, b1, f1, f0, (nx_b, -nyz_b, 0.0))
        emit(f3, f2, b2, b3, (nx_b, nyz_b, 0.0))
        emit(b1, b2, f2, f1, (nx_b, 0.0, -nyz_b if inward_dir > 0 else nyz_b))
        emit(f0, f3, b3, b0, (nx_b, 0.0, nyz_b if inward_dir > 0 else -nyz_b))


def build_hall_walls_mesh() -> MeshBuilder:
    m = MeshBuilder("hall_walls_relief")

    # 1. Left wall
    m.add_box(-5.25, 1.0, -40.5, 0.5, 9.0, 25.0, uv_mode="wall", region="left")

    # 2. Right wall split around Treasury doorway (unseen exterior +x=5.60 face omitted)
    m.add_box(5.3, 1.0, -33.575, 0.6, 9.0, 11.15, uv_mode="wall", region="right", skip_faces=("+x",))
    m.add_box(5.3, 2.0, -39.75, 0.6, 7.0, 1.2, uv_mode="wall", region="right", skip_faces=("+x",))
    m.add_box(5.3, 1.0, -46.675, 0.6, 9.0, 12.65, uv_mode="wall", region="right", skip_faces=("+x",))

    # 3. Far wall split around Bridge doorway
    m.add_box(-3.2, 1.0, -53.5, 3.6, 9.0, 1.0, uv_mode="wall", region="end")
    m.add_box(0.0, 3.45, -53.5, 2.8, 4.1, 1.0, uv_mode="wall", region="end")
    m.add_box(3.2, 1.0, -53.5, 3.6, 9.0, 1.0, uv_mode="wall", region="end")

    # 4. Near entry wall framing 4.5 x 4.2 m ramp opening
    m.add_box(-3.625, 1.0, -28.125, 2.75, 9.0, 0.25, uv_mode="wall", region="end")
    m.add_box(0.0, 3.1, -28.125, 4.5, 4.8, 0.25, uv_mode="wall", region="end")
    m.add_box(3.625, 1.0, -28.125, 2.75, 9.0, 0.25, uv_mode="wall", region="end")

    # 5. Four recessed carved pilasters + moulding strips
    for sx, reg in ((-1.0, "left"), (1.0, "right")):
        for pz in (-34.25, -45.25):
            m.add_box(sx * 4.94, -0.3, pz, 0.14, 4.6, 3.2, uv_mode="wall", region=reg)
            m.add_box(sx * 4.87, 1.94, pz, 0.036, 0.12, 3.24, uv_mode="wall", region=reg)
            m.add_box(sx * 4.87, -2.54, pz, 0.036, 0.12, 3.24, uv_mode="wall", region=reg)

    # 6. 3D bevelled sandstone ashlar block relief courses on interior side walls
    course_h = 0.625
    block_l = 1.25
    n_courses = 12
    pilaster_z_ranges = ((-35.90, -32.60), (-46.90, -43.60))

    for side_idx, (x_face, inward, reg) in enumerate(((-5.0, 1.0, "left"), (5.0, -1.0, "right"))):
        for r in range(n_courses):
            y0 = -3.40 + r * course_h
            y1 = y0 + course_h - 0.018
            z_off = (r % 2) * (block_l * 0.5)
            z = -52.80 + z_off
            c = 0
            while z < -28.40:
                zb0 = max(-52.80, z)
                zb1 = min(-28.40, z + block_l - 0.018)
                z += block_l
                c += 1
                if zb1 - zb0 < 0.35:
                    continue
                if side_idx == 1 and zb1 > -40.75 and zb0 < -38.75 and y0 < -0.60:
                    continue
                if y1 > -2.65 and y0 < 2.05:
                    if any(zb1 > p0 and zb0 < p1 for p0, p1 in pilaster_z_ranges):
                        continue
                h = det_hash(side_idx + 1, r + 7, c + 13)
                if h < 0.55:
                    continue
                depth = 0.008 + (h - 0.55) / 0.45 * 0.010
                m.add_bevelled_block_on_x_wall(x_face, inward, y0, y1, zb0, zb1, depth, 0.018, reg)

    return m


def build_hall_ceiling_mesh() -> MeshBuilder:
    m = MeshBuilder("hall_ceiling_stone")
    ceil_y = 5.5 + 0.15
    # 4 ceiling slabs framing the 1.5 x 1.5 m roof hole
    m.add_box(0.0, ceil_y, -28.0 - 11.25 * 0.5, 10.0, 0.3, 11.25, uv_mode="ceiling", region="slab")
    m.add_box(0.0, ceil_y, -53.0 + 12.25 * 0.5, 10.0, 0.3, 12.25, uv_mode="ceiling", region="slab")
    m.add_box(-5.0 + 4.25 * 0.5, ceil_y, -40.0, 4.25, 0.3, 1.5, uv_mode="ceiling", region="slab")
    m.add_box(5.0 - 4.25 * 0.5, ceil_y, -40.0, 4.25, 0.3, 1.5, uv_mode="ceiling", region="slab")

    # 4 carved transverse ceiling beams
    for bz in (-31.5, -37.0, -42.5, -48.0):
        m.add_box(0.0, 5.5 - 0.275, bz, 9.96, 0.55, 0.92, uv_mode="ceiling", region="beam")
        m.add_box(0.0, 5.5 - 0.58, bz, 9.60, 0.12, 0.64, uv_mode="ceiling", region="beam")

    # 2 longitudinal architrave beams
    for sx in (-3.9, 3.9):
        m.add_box(sx, 5.5 - 0.25, -40.5, 1.15, 0.5, 24.9, uv_mode="ceiling", region="beam")

    return m


def bake_wall_soot_mask(out_path: Path) -> None:
    """Offline script-made 512x256 RGBA PNG baking wall tone calibration, upper-wall darkening, and soot plumes."""
    W, H = 512, 256
    img = np.zeros((H, W, 4), dtype=np.uint8)

    # Linear calibration multiplier matching bridge_keyroom/blocks_albedo (linear ~0.56,0.38,0.16)
    # to Hall of Pillars sandstone wall albedo in join/passed-475 (linear ~0.07,0.04,0.02)
    cal_r, cal_g, cal_b = 0.15, 0.13, 0.12

    for py in range(H):
        v1 = (py + 0.5) / H
        ty = clamp((v1 - 0.01) / 0.98, 0.0, 1.0)
        wy = -3.5 + ty * 9.0
        upper_shadow = 1.0 + (0.64 - 1.0) * smoothstep(-0.2, 4.2, wy)

        for px in range(W):
            u1 = (px + 0.5) / W
            soot = 0.0
            if u1 < 0.455:
                # Left wall
                tz = clamp((u1 - 0.01) / 0.43, 0.0, 1.0)
                wz = -53.0 + tz * 25.0
                if wy <= 4.55:
                    z_band = smoothstep(-52.2, -50.8, wz) * (1.0 - smoothstep(-28.4, -27.6, wz))
                    z_phase = wz - 0.25
                    sway = 0.28 * math.sin(wy * 1.1 + z_phase * 0.65) + 0.14 * math.sin(wy * 2.5 - z_phase * 1.4)
                    zs = z_phase + sway
                    p1 = 0.5 + 0.5 * math.cos((zs + 31.6) * 1.32)
                    p2 = 0.5 + 0.5 * math.sin(zs * 2.85 - 0.8 + 0.45 * math.sin(wy * 0.9))
                    p3 = 0.5 + 0.5 * math.sin(zs * 5.8 + wy * 0.75)
                    tongue = clamp(p1 * 0.58 + p2 * 0.27 + p3 * 0.15, 0.0, 1.0)
                    ts = smoothstep(0.10, 0.80, tongue)
                    h = clamp((wy + 2.85) / 7.4, 0.0, 1.0)
                    max_h = 0.46 + 0.54 * ts
                    vf = 1.0 - smoothstep(max_h * 0.30, max_h, h)
                    base_char = (1.0 - smoothstep(-2.7, -0.55, wy)) * (0.28 + 0.56 * ts)
                    plume = vf * (0.42 + 0.54 * ts)
                    soot = clamp(max(base_char, plume) * z_band, 0.0, 0.91)
            elif u1 < 0.915:
                # Right wall (with Treasury doorway gap)
                tz = clamp((u1 - 0.47) / 0.43, 0.0, 1.0)
                wz = -53.0 + tz * 25.0
                if wy <= 4.55:
                    z_band = smoothstep(-52.2, -50.8, wz) * (1.0 - smoothstep(-28.4, -27.6, wz))
                    r_gap = 1.0 - smoothstep(-40.6, -40.1, wz) * (1.0 - smoothstep(-39.4, -38.9, wz))
                    z_phase = wz + 0.55
                    sway = 0.28 * math.sin(wy * 1.1 + z_phase * 0.65) + 0.14 * math.sin(wy * 2.5 - z_phase * 1.4)
                    zs = z_phase + sway
                    p1 = 0.5 + 0.5 * math.cos((zs + 31.6) * 1.32)
                    p2 = 0.5 + 0.5 * math.sin(zs * 2.85 - 0.8 + 0.45 * math.sin(wy * 0.9))
                    p3 = 0.5 + 0.5 * math.sin(zs * 5.8 + wy * 0.75)
                    tongue = clamp(p1 * 0.58 + p2 * 0.27 + p3 * 0.15, 0.0, 1.0)
                    ts = smoothstep(0.10, 0.80, tongue)
                    h = clamp((wy + 2.85) / 7.4, 0.0, 1.0)
                    max_h = 0.46 + 0.54 * ts
                    vf = 1.0 - smoothstep(max_h * 0.30, max_h, h)
                    base_char = (1.0 - smoothstep(-2.7, -0.55, wy)) * (0.28 + 0.56 * ts)
                    plume = vf * (0.42 + 0.54 * ts)
                    soot = clamp(max(base_char, plume) * z_band * r_gap, 0.0, 0.91)

            # Linear RGB multiplier stored in PNG (read as linear texture in WebGL, flipY=false)
            # Mix toward dark charcoal soot factor (~0.08) as soot -> 1.0
            mr = clamp((cal_r * upper_shadow) * (1.0 - soot) + 0.05 * soot, 0.0, 1.0)
            mg = clamp((cal_g * upper_shadow) * (1.0 - soot) + 0.04 * soot, 0.0, 1.0)
            mb = clamp((cal_b * upper_shadow) * (1.0 - soot) + 0.03 * soot, 0.0, 1.0)
            img[py, px, 0] = int(round(mr * 255.0))
            img[py, px, 1] = int(round(mg * 255.0))
            img[py, px, 2] = int(round(mb * 255.0))
            img[py, px, 3] = int(round(clamp(soot * 0.92, 0.0, 1.0) * 255.0))

    Image.fromarray(img, mode="RGBA").save(out_path, optimize=True, compress_level=9)
    sha = hashlib.sha256(out_path.read_bytes()).hexdigest()
    print(f"Wrote {out_path} ({out_path.stat().st_size} B, {W}x{H} RGBA, sha256={sha})")


def bake_ceiling_mask(out_path: Path) -> None:
    """Offline script-made 256x256 RGB PNG baking limestone ceiling tone, coffer darkening, and beam-soffit tint."""
    W, H = 256, 256
    img = np.zeros((H, W, 3), dtype=np.uint8)

    # Linear calibration multiplier matching bridge_keyroom/slab_albedo (linear ~0.57,0.39,0.16)
    # to weathered cool desert-limestone ceiling albedo in join/passed-475
    base_r, base_g, base_b = 0.11, 0.12, 0.18

    for py in range(H):
        v1 = (py + 0.5) / H
        for px in range(W):
            u1 = (px + 0.5) / W
            if u1 < 0.65:
                # Upper coffer ceiling slabs (x in [-5, 5], z in [-53, -28])
                tx = clamp((u1 - 0.02) / 0.60, 0.0, 1.0)
                wx = -5.0 + tx * 10.0
                crease = 0.72 + 0.28 * (1.0 - smoothstep(2.4, 4.4, abs(wx)))
                mr, mg, mb = base_r * crease * 0.94, base_g * crease * 0.95, base_b * crease * 0.98
            elif u1 < 0.84:
                # Horizontal beam soffits (warmer firelight-catching underside)
                ty = clamp((v1 - 0.02) / 0.96, 0.0, 1.0)
                wy = 4.85 + ty * 0.70
                soffit = 1.0 - smoothstep(4.96, 5.22, wy)
                w = clamp(soffit * 0.68, 0.0, 1.0)
                mr = base_r * (0.94 + (1.11 - 0.94) * w)
                mg = base_g * (0.95 + (1.04 - 0.95) * w)
                mb = base_b * (0.98 + (0.93 - 0.98) * w)
            else:
                # Vertical beam side faces (0.75 shadow + slight warm tint)
                ty = clamp((v1 - 0.02) / 0.96, 0.0, 1.0)
                wy = 4.85 + ty * 0.70
                soffit = 1.0 - smoothstep(4.96, 5.22, wy)
                w = clamp(soffit * 0.68 + 0.42, 0.0, 1.0)
                mr = base_r * (0.94 + (1.11 - 0.94) * w) * 0.75
                mg = base_g * (0.95 + (1.04 - 0.95) * w) * 0.75
                mb = base_b * (0.98 + (0.93 - 0.98) * w) * 0.75

            img[py, px, 0] = int(round(clamp(mr, 0.0, 1.0) * 255.0))
            img[py, px, 1] = int(round(clamp(mg, 0.0, 1.0) * 255.0))
            img[py, px, 2] = int(round(clamp(mb, 0.0, 1.0) * 255.0))

    Image.fromarray(img, mode="RGB").save(out_path, optimize=True, compress_level=9)
    sha = hashlib.sha256(out_path.read_bytes()).hexdigest()
    print(f"Wrote {out_path} ({out_path.stat().st_size} B, {W}x{H} RGB, sha256={sha})")


def pack_glb(meshes: List[MeshBuilder], out_path: Path) -> None:
    bin_chunks = bytearray()
    buffer_views = []
    accessors = []
    gltf_meshes = []
    nodes = []

    def append_bytes(raw: bytes, target: int) -> int:
        while len(bin_chunks) % 4 != 0:
            bin_chunks.append(0)
        offset = len(bin_chunks)
        bin_chunks.extend(raw)
        bv_idx = len(buffer_views)
        buffer_views.append(
            {"buffer": 0, "byteOffset": offset, "byteLength": len(raw), "target": target}
        )
        return bv_idx

    for m in meshes:
        vcount = len(m.positions) // 3
        icount = len(m.indices)

        pos_bv = append_bytes(struct.pack(f"<{len(m.positions)}f", *m.positions), 34962)
        pos_acc = len(accessors)
        accessors.append(
            {
                "bufferView": pos_bv,
                "componentType": 5126,
                "count": vcount,
                "type": "VEC3",
                "min": [min(m.positions[0::3]), min(m.positions[1::3]), min(m.positions[2::3])],
                "max": [max(m.positions[0::3]), max(m.positions[1::3]), max(m.positions[2::3])],
            }
        )

        nor_bv = append_bytes(struct.pack(f"<{len(m.normals)}f", *m.normals), 34962)
        nor_acc = len(accessors)
        accessors.append({"bufferView": nor_bv, "componentType": 5126, "count": vcount, "type": "VEC3"})

        uv0_bv = append_bytes(struct.pack(f"<{len(m.uv0)}f", *m.uv0), 34962)
        uv0_acc = len(accessors)
        accessors.append({"bufferView": uv0_bv, "componentType": 5126, "count": vcount, "type": "VEC2"})

        uv1_bv = append_bytes(struct.pack(f"<{len(m.uv1)}f", *m.uv1), 34962)
        uv1_acc = len(accessors)
        accessors.append({"bufferView": uv1_bv, "componentType": 5126, "count": vcount, "type": "VEC2"})

        idx_comp = 5123 if vcount < 65536 else 5125
        idx_fmt = f"<{icount}H" if vcount < 65536 else f"<{icount}I"
        idx_bv = append_bytes(struct.pack(idx_fmt, *m.indices), 34963)
        idx_acc = len(accessors)
        accessors.append({"bufferView": idx_bv, "componentType": idx_comp, "count": icount, "type": "SCALAR"})

        mesh_idx = len(gltf_meshes)
        gltf_meshes.append(
            {
                "name": m.name,
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": pos_acc,
                            "NORMAL": nor_acc,
                            "TEXCOORD_0": uv0_acc,
                            "TEXCOORD_1": uv1_acc,
                        },
                        "indices": idx_acc,
                        "mode": 4,
                    }
                ],
            }
        )
        nodes.append({"name": m.name, "mesh": mesh_idx})

    while len(bin_chunks) % 4 != 0:
        bin_chunks.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/pillars/build_hall_walls.py"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": gltf_meshes,
        "buffers": [{"byteLength": len(bin_chunks)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_chunks), 0x004E4942))
        f.write(bin_chunks)

    sha = hashlib.sha256(out_path.read_bytes()).hexdigest()
    tris = sum(len(m.indices) // 3 for m in meshes)
    verts = sum(len(m.positions) // 3 for m in meshes)
    print(f"Wrote {out_path} ({out_path.stat().st_size} B, {verts} verts, {tris} tris, sha256={sha})")


def main() -> None:
    repo_root = Path(__file__).resolve().parents[2]
    out_dir = repo_root / "public/assets/pillars_treasury"
    pack_glb([build_hall_walls_mesh(), build_hall_ceiling_mesh()], out_dir / "hall_walls.glb")
    bake_wall_soot_mask(out_dir / "hall_walls_soot_mask.png")
    bake_ceiling_mask(out_dir / "hall_ceiling_mask.png")


if __name__ == "__main__":
    main()
