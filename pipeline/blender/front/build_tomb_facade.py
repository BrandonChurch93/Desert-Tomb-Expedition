#!/usr/bin/env python3
"""
Rule 56 Blender / Python builder for `front.tomb-front-carved-face-in-the-cliff-with-a-star-`.

Generates deterministically (world seed 1922):
  - public/assets/front/tomb_facade.glb
  - public/assets/front/tomb_facade_albedo.png  (512x512 warm Egyptian sandstone ashlar PBR albedo)
  - public/assets/front/tomb_facade_normal.png  (512x512 tangent-space sandstone chisel & mortar normal)
  - public/assets/front/tomb_facade_orm.png     (512x512 R=AO, G=Roughness, B=Metalness=0)

Architectural layout (exact Area 2 tomb-front world space):
  - Flanking battered Egyptian pylon cheeks (|x| in [2.22..3.74], y in [-1.30..4.70]) with real 3D
    stepped/beveled horizontal sandstone ashlar courses, staggered vertical mortar joints, weathered
    chipped block edges, and inner/outer return walls tying cleanly into the portal and canyon.
  - Recessed central portal wall (|x| <= 2.22, y in [-1.30..3.18]) with clean open doorway
    (|x| < 0.62, y < 2.76), inner doorway jamb & lintel soffit returns, proud chamfered jamb
    pilasters (|x| in [0.62..0.84]), recessed ashlar back-wall behind the seated colossi, and
    monumental lintel architrave (y in [2.76..3.18]).
  - Recessed 11-star carved frieze tablet (|x| <= 2.26, y in [3.16..3.74]) framed by lower and upper
    cord-lashed torus rolls, carrying 11 crisp 3D faceted 5-pointed stars at x = k * 0.37 (k = -5..5).
  - Projecting Egyptian cavetto cornice & crown fillet (|x| <= 2.38, y in [3.74..4.68]) with 36
    carved vertical palm-reed flutes, weathered masonry block joints, and chipped stone lip.
  - Upper cliff-cut pylon wall (|x| <= 3.74, y in [4.68..13.40]) with sedimentary strata ledges.

Runs inside Blender (`blender --background --python build_tomb_facade.py -- --out-dir ...`)
or standalone Python 3 (`python3 build_tomb_facade.py --out-dir ...`) with numpy + Pillow.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SEED = 1922


def hash1(n: float) -> float:
    s = math.sin(n * 127.1 + 311.7 + SEED * 0.013) * 43758.5453123
    return s - math.floor(s)


def hash2(x: float, y: float) -> float:
    s = math.sin(x * 127.1 + y * 311.7 + SEED * 0.071) * 43758.5453123
    return s - math.floor(s)


def clamp(v: float, lo: float, hi: float) -> float:
    return lo if v < lo else (hi if v > hi else v)


class MeshBuilder:
    def __init__(self) -> None:
        self.pos: list[tuple[float, float, float]] = []
        self.nrm: list[tuple[float, float, float]] = []
        self.uv: list[tuple[float, float]] = []
        self.col: list[tuple[float, float, float]] = []
        self.idx: list[int] = []

    def add_vert(
        self,
        p: tuple[float, float, float],
        n: tuple[float, float, float],
        uv: tuple[float, float],
        c: tuple[float, float, float] = (1.0, 1.0, 1.0),
    ) -> int:
        ln = math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2])
        if ln > 1e-8:
            n = (n[0] / ln, n[1] / ln, n[2] / ln)
        else:
            n = (0.0, 0.0, 1.0)
        i = len(self.pos)
        self.pos.append(p)
        self.nrm.append(n)
        self.uv.append(uv)
        self.col.append(c)
        return i

    def add_tri(self, a: int, b: int, c: int) -> None:
        self.idx.extend((a, b, c))

    def add_quad(self, a: int, b: int, c: int, d: int) -> None:
        self.idx.extend((a, b, c, a, c, d))

    def add_flat_quad(
        self,
        p0: tuple[float, float, float],
        p1: tuple[float, float, float],
        p2: tuple[float, float, float],
        p3: tuple[float, float, float],
        uv_scale: float = 0.25,
        c0: tuple[float, float, float] = (1.0, 1.0, 1.0),
        c1: tuple[float, float, float] | None = None,
        c2: tuple[float, float, float] | None = None,
        c3: tuple[float, float, float] | None = None,
    ) -> None:
        ex, ey, ez = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        fx, fy, fz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
        nx = ey * fz - ez * fy
        ny = ez * fx - ex * fz
        nz = ex * fy - ey * fx
        ln = math.sqrt(nx * nx + ny * ny + nz * nz)
        n = (nx / ln, ny / ln, nz / ln) if ln > 1e-8 else (0.0, 0.0, 1.0)

        def proj_uv(p: tuple[float, float, float]) -> tuple[float, float]:
            if abs(n[2]) >= abs(n[0]) and abs(n[2]) >= abs(n[1]):
                return (p[0] * uv_scale, p[1] * uv_scale)
            elif abs(n[0]) >= abs(n[1]):
                return (p[2] * uv_scale, p[1] * uv_scale)
            else:
                return (p[0] * uv_scale, p[2] * uv_scale)

        i0 = self.add_vert(p0, n, proj_uv(p0), c0)
        i1 = self.add_vert(p1, n, proj_uv(p1), c1 or c0)
        i2 = self.add_vert(p2, n, proj_uv(p2), c2 or c0)
        i3 = self.add_vert(p3, n, proj_uv(p3), c3 or c0)
        self.add_quad(i0, i1, i2, i3)


def pylon_z(y: float) -> float:
    """Classic battered Egyptian pylon cheek front Z slope."""
    return 1.24 - (y + 0.50) * 0.068


def build_battered_pylon_cheeks(mb: MeshBuilder) -> None:
    """Flanking battered pylon cheeks with true 3D coursed sandstone ashlar blocks."""
    y_min, y_max = -1.30, 4.70
    n_courses = 11
    course_h = (y_max - y_min) / n_courses
    x_inner, x_outer = 2.22, 3.74
    z_back = -0.25
    portal_z = 0.30

    for side in (-1.0, 1.0):
        # 3D coursed ashlar front face: each course is a grid of beveled stone blocks
        for ci in range(n_courses):
            yb0 = y_min + ci * course_h
            yb1 = yb0 + course_h
            # 2 or 3 staggered blocks across the cheek width
            stagger = 0.52 if (ci % 2 == 1) else 0.0
            splits = [x_inner]
            x_cur = x_inner + 0.50 + stagger * 0.35
            while x_cur < x_outer - 0.32:
                splits.append(x_cur)
                x_cur += 0.62 + (hash2(ci * 3.1, side * 5.7 + x_cur) - 0.5) * 0.14
            splits.append(x_outer)

            for bi in range(len(splits) - 1):
                xa = splits[bi]
                xb = splits[bi + 1]
                # Per-block depth relief and weathered tonal variation
                bh = hash2(ci * 13.7 + bi * 5.3, side * 19.1)
                depth_off = (bh - 0.5) * 0.036
                tone = 0.94 + (bh - 0.5) * 0.13
                bevel = 0.024
                groove = 0.022

                # Inner face of block (beveled)
                xi0, xi1 = xa + bevel, xb - bevel
                yi0, yi1 = yb0 + bevel, yb1 - bevel

                def cheek_col(ax: float, wy: float, wz: float, is_groove: bool = False) -> tuple[float, float, float]:
                    cleft_ao = clamp((ax - 2.95) / 0.72, 0.0, 1.0) * 0.24
                    foot_ao = clamp((0.92 - wy) / 0.95, 0.0, 1.0) * 0.16
                    overhang_ao = clamp((wy - 3.35) / 0.58, 0.0, 1.0) * 0.14
                    corner_lit = clamp((2.58 - ax) / 0.33, 0.0, 1.0) * clamp((wz - 0.55) / 0.45, 0.0, 1.0) * 0.09
                    g_mul = 0.78 if is_groove else 1.0
                    shade = (1.0 - min(0.42, cleft_ao + foot_ao + overhang_ao)) * (1.0 + corner_lit) * tone * g_mul
                    r = min(1.14, shade * (1.01 + corner_lit * 0.22))
                    g = min(1.10, shade * (0.99 + corner_lit * 0.10))
                    b = min(1.02, shade * (0.95 - (cleft_ao + foot_ao + overhang_ao) * 0.15))
                    return (r, g, b)

                def pt(ax: float, wy: float, dz: float) -> tuple[float, float, float]:
                    # Subtle weathered stone chip wave on exposed edges
                    chip = (hash2(ax * 7.3 + side * 3.0, wy * 5.1) - 0.5) * 0.012
                    return (side * ax, wy, pylon_z(wy) + dz + chip)

                # Outer groove corners
                g00 = pt(xa, yb0, -groove)
                g10 = pt(xb, yb0, -groove)
                g11 = pt(xb, yb1, -groove)
                g01 = pt(xa, yb1, -groove)
                # Raised block face corners
                f00 = pt(xi0, yi0, depth_off)
                f10 = pt(xi1, yi0, depth_off)
                f11 = pt(xi1, yi1, depth_off)
                f01 = pt(xi0, yi1, depth_off)

                cf00 = cheek_col(xi0, yi0, f00[2])
                cf10 = cheek_col(xi1, yi0, f10[2])
                cf11 = cheek_col(xi1, yi1, f11[2])
                cf01 = cheek_col(xi0, yi1, f01[2])
                cg00 = cheek_col(xa, yb0, g00[2], True)
                cg10 = cheek_col(xb, yb0, g10[2], True)
                cg11 = cheek_col(xb, yb1, g11[2], True)
                cg01 = cheek_col(xa, yb1, g01[2], True)

                if side > 0:
                    mb.add_flat_quad(f00, f10, f11, f01, 0.28, cf00, cf10, cf11, cf01)
                    mb.add_flat_quad(g00, g10, f10, f00, 0.28, cg00, cg10, cf10, cf00)
                    mb.add_flat_quad(g10, g11, f11, f10, 0.28, cg10, cg11, cf11, cf10)
                    mb.add_flat_quad(g11, g01, f01, f11, 0.28, cg11, cg01, cf01, cf11)
                    mb.add_flat_quad(g01, g00, f00, f01, 0.28, cg01, cg00, cf00, cf01)
                else:
                    # Flip winding when mirroring X < 0 so normals point +Z
                    mb.add_flat_quad(f10, f00, f01, f11, 0.28, cf10, cf00, cf01, cf11)
                    mb.add_flat_quad(g10, g00, f00, f10, 0.28, cg10, cg00, cf00, cf10)
                    mb.add_flat_quad(g00, g01, f01, f00, 0.28, cg00, cg01, cf01, cf00)
                    mb.add_flat_quad(g01, g11, f11, f01, 0.28, cg01, cg11, cf11, cf01)
                    mb.add_flat_quad(g11, g10, f10, f11, 0.28, cg11, cg10, cf10, cf11)

            # Inner cheek return wall at |x| = x_inner tying back to portal_z (normal points inward toward x=0)
            z0 = pylon_z(yb0) + 0.02
            z1 = pylon_z(yb1) + 0.02
            p0 = (side * x_inner, yb0, portal_z - 0.04)
            p1 = (side * x_inner, yb0, z0)
            p2 = (side * x_inner, yb1, z1)
            p3 = (side * x_inner, yb1, portal_z - 0.04)
            c_in = (0.76, 0.73, 0.68)
            c_out = (0.94, 0.92, 0.88)
            if side > 0:
                # Normal points -X (inward toward doorway): (p0->p1 = +Z) x (p0->p3 = +Y) = -X
                mb.add_flat_quad(p0, p1, p2, p3, 0.28, c_in, c_out, c_out, c_in)
            else:
                # Normal points +X (inward toward doorway): (p1->p0 = -Z) x (p1->p2 = +Y) = +X
                mb.add_flat_quad(p1, p0, p3, p2, 0.28, c_out, c_in, c_in, c_out)

            # Outer return wall at |x| = x_outer tying back to z_back
            po0 = (side * x_outer, yb0, z0)
            po1 = (side * x_outer, yb0, z_back)
            po2 = (side * x_outer, yb1, z_back)
            po3 = (side * x_outer, yb1, z1)
            c_dk = (0.72, 0.69, 0.64)
            if side > 0:
                mb.add_flat_quad(po0, po1, po2, po3, 0.28, c_dk)
            else:
                mb.add_flat_quad(po1, po0, po3, po2, 0.28, c_dk)


def build_central_portal_and_doorway(mb: MeshBuilder) -> None:
    """Recessed portal wall behind colossi, doorway jamb pilasters, open doorway returns, and lintel."""
    y_bot = -1.30
    y_door_top = 2.76
    y_lintel_top = 3.22
    x_door = 0.59
    x_pilaster = 0.84
    x_portal = 2.32
    z_wall = 0.30
    z_pilaster = 0.38
    z_back = -0.30

    def portal_col(ax: float, wy: float, wz: float) -> tuple[float, float, float]:
        under_frieze_ao = clamp((wy - 2.55) / 0.62, 0.0, 1.0) * 0.16
        jamb_recess_ao = clamp((0.30 - wz) / 0.28, 0.0, 1.0) * clamp((1.18 - ax) / 0.36, 0.0, 1.0) * 0.26
        pilaster_lit = clamp((wz - 0.31) / 0.05, 0.0, 1.0) * max(0.0, 1.0 - abs(ax - 0.76) * 4.5) * 0.10
        shade = (1.0 - min(0.38, under_frieze_ao + jamb_recess_ao)) * (1.0 + pilaster_lit)
        return (
            min(1.12, shade * (1.01 + pilaster_lit * 0.20)),
            min(1.08, shade * (0.99 + pilaster_lit * 0.10)),
            min(1.00, shade * (0.95 - (under_frieze_ao + jamb_recess_ao) * 0.16)),
        )

    for side in (-1.0, 1.0):
        # 1) Proud doorway jamb pilaster (|x| in [0.62..0.84], y in [-1.30..2.76]) in 7 coursed stone blocks
        n_j = 7
        jh = (y_door_top - y_bot) / n_j
        for ji in range(n_j):
            ya = y_bot + ji * jh
            yb = ya + jh
            tone = 0.96 + (hash2(ji * 7.1, side * 11.3) - 0.5) * 0.08
            c0 = tuple(v * tone for v in portal_col(x_door, ya, z_pilaster))
            c1 = tuple(v * tone for v in portal_col(x_pilaster, ya, z_pilaster))
            c2 = tuple(v * tone for v in portal_col(x_pilaster, yb, z_pilaster))
            c3 = tuple(v * tone for v in portal_col(x_door, yb, z_pilaster))
            p0 = (side * x_door, ya, z_pilaster)
            p1 = (side * x_pilaster, ya, z_pilaster)
            p2 = (side * x_pilaster, yb, z_pilaster)
            p3 = (side * x_door, yb, z_pilaster)
            if side > 0:
                mb.add_flat_quad(p0, p1, p2, p3, 0.30, c0, c1, c2, c3)
            else:
                mb.add_flat_quad(p1, p0, p3, p2, 0.30, c1, c0, c3, c2)

            # Outer chamfer step from pilaster (z=0.38) back to recessed portal wall (z=0.30)
            s0 = (side * x_pilaster, ya, z_pilaster)
            s1 = (side * (x_pilaster + 0.03), ya, z_wall)
            s2 = (side * (x_pilaster + 0.03), yb, z_wall)
            s3 = (side * x_pilaster, yb, z_pilaster)
            c_step = (0.86, 0.84, 0.80)
            if side > 0:
                mb.add_flat_quad(s0, s1, s2, s3, 0.30, c_step)
            else:
                mb.add_flat_quad(s1, s0, s3, s2, 0.30, c_step)

            # Inner doorway jamb return wall at |x| = x_door returning back to z_back (normal points inward toward x=0)
            r0 = (side * x_door, ya, z_back)
            r1 = (side * x_door, ya, z_pilaster)
            r2 = (side * x_door, yb, z_pilaster)
            r3 = (side * x_door, yb, z_back)
            c_in_dk = (0.62, 0.59, 0.54)
            c_in_lt = (0.86, 0.83, 0.78)
            if side > 0:
                mb.add_flat_quad(r0, r1, r2, r3, 0.30, c_in_dk, c_in_lt, c_in_lt, c_in_dk)
            else:
                mb.add_flat_quad(r1, r0, r3, r2, 0.30, c_in_lt, c_in_dk, c_in_dk, c_in_lt)

        # 2) Recessed portal back-wall behind each seated colossus (|x| in [0.87..2.22], y in [-1.30..2.76])
        for ji in range(n_j):
            ya = y_bot + ji * jh
            yb = ya + jh
            bh = hash2(ji * 9.7, side * 4.3)
            dz = (bh - 0.5) * 0.014
            tone = 0.95 + (bh - 0.5) * 0.09
            xa = x_pilaster + 0.03
            xb = x_portal
            c0 = tuple(v * tone for v in portal_col(xa, ya, z_wall))
            c1 = tuple(v * tone for v in portal_col(xb, ya, z_wall))
            c2 = tuple(v * tone for v in portal_col(xb, yb, z_wall))
            c3 = tuple(v * tone for v in portal_col(xa, yb, z_wall))
            p0 = (side * xa, ya, z_wall + dz)
            p1 = (side * xb, ya, z_wall + dz)
            p2 = (side * xb, yb, z_wall + dz)
            p3 = (side * xa, yb, z_wall + dz)
            if side > 0:
                mb.add_flat_quad(p0, p1, p2, p3, 0.28, c0, c1, c2, c3)
            else:
                mb.add_flat_quad(p1, p0, p3, p2, 0.28, c1, c0, c3, c2)

    # 3) Monumental lintel architrave above doorway (x in [-2.22..+2.22], y in [2.76..3.18], z = 0.39)
    n_l = 8
    for li in range(n_l):
        xa = -x_portal + (2.0 * x_portal) * (li / n_l)
        xb = -x_portal + (2.0 * x_portal) * ((li + 1) / n_l)
        tone = 0.94 + (hash1(li * 13.3 + 5.0) - 0.5) * 0.09
        c_bot = tuple(v * tone for v in portal_col(abs(0.5 * (xa + xb)), y_door_top, z_pilaster))
        c_top = tuple(v * tone * 0.90 for v in portal_col(abs(0.5 * (xa + xb)), y_lintel_top, z_pilaster))
        mb.add_flat_quad(
            (xa, y_door_top, z_pilaster),
            (xb, y_door_top, z_pilaster),
            (xb, y_lintel_top, z_pilaster),
            (xa, y_lintel_top, z_pilaster),
            0.30,
            c_bot,
            c_bot,
            c_top,
            c_top,
        )

    # Doorway lintel soffit (y = 2.76, x in [-0.62..+0.62], z from -0.25 to +0.38, normal -Y)
    mb.add_flat_quad(
        (-x_door, y_door_top, z_back),
        (x_door, y_door_top, z_back),
        (x_door, y_door_top, z_pilaster),
        (-x_door, y_door_top, z_pilaster),
        0.30,
        (0.58, 0.55, 0.50),
        (0.58, 0.55, 0.50),
        (0.76, 0.73, 0.68),
        (0.76, 0.73, 0.68),
    )


def build_star_frieze_and_torus(mb: MeshBuilder) -> None:
    """Recessed 11-star carved frieze tablet framed by lower & upper cord-lashed torus rolls."""
    x_tab = 2.23
    x_tor = 2.27
    z_tab = 0.415

    # Recessed frieze tablet backing (y in [3.22..3.67], z = 0.415)
    n_seg = 12
    for i in range(n_seg):
        xa = -x_tab + (2.0 * x_tab) * (i / n_seg)
        xb = -x_tab + (2.0 * x_tab) * ((i + 1) / n_seg)
        c_bot = (0.91, 0.90, 0.87)
        c_mid = (0.98, 0.97, 0.94)
        c_top = (0.86, 0.85, 0.82)
        ym = 3.455
        mb.add_flat_quad((xa, 3.22, z_tab), (xb, 3.22, z_tab), (xb, ym, z_tab), (xa, ym, z_tab), 0.35, c_bot, c_bot, c_mid, c_mid)
        mb.add_flat_quad((xa, ym, z_tab), (xb, ym, z_tab), (xb, 3.67, z_tab), (xa, 3.67, z_tab), 0.35, c_mid, c_mid, c_top, c_top)

    # Lower & upper torus rolls (half-cylinder extrusions with carved cord-lashing modulation)
    for cy, rad, z_base, seed_off in ((3.205, 0.048, 0.455, 101.0), (3.695, 0.050, 0.465, 203.0)):
        x_segs = 44
        p_segs = 6
        base_v = len(mb.pos)
        for ix in range(x_segs + 1):
            t = ix / x_segs
            x = -x_tor + 2.0 * x_tor * t
            lash = math.sin(x * 26.0) * 0.005
            end_ao = max(0.0, (abs(t - 0.5) - 0.36) / 0.14) * 0.22
            for ip in range(p_segs + 1):
                ang = -0.5 * math.pi + math.pi * (ip / p_segs)
                ny = math.sin(ang)
                nz = math.cos(ang)
                r_eff = rad + lash * max(0.0, nz)
                py = cy + ny * r_eff
                pz = z_base + nz * r_eff
                sh = (1.0 - end_ao) * (0.84 + 0.22 * max(0.0, ny * 0.65 + nz * 0.75))
                mb.add_vert((x, py, pz), (0.0, ny, nz), (x * 0.40, (py - cy) * 0.80), (sh * 1.02, sh * 0.99, sh * 0.94))
        stride = p_segs + 1
        for ix in range(x_segs):
            for ip in range(p_segs):
                a = base_v + ix * stride + ip
                b = a + stride
                c = b + 1
                d = a + 1
                mb.add_quad(a, b, c, d)

    # 11 crisp 3D faceted 5-pointed stars at exact centers x = k * 0.37 (k = -5..5)
    star_y = 3.455
    r_outer = 0.106
    r_inner = 0.044
    z_peak = 0.495
    z_rim = 0.422

    for k in range(-5, 6):
        cx = k * 0.37
        # 10 perimeter points alternating outer tip & inner valley (starting at top tip, +pi/2)
        ring: list[tuple[float, float]] = []
        for j in range(10):
            ang = 0.5 * math.pi + j * (math.pi / 5.0)
            rad = r_outer if (j % 2 == 0) else r_inner
            ring.append((cx + math.cos(ang) * rad, star_y + math.sin(ang) * rad))

        # 10 crisp faceted triangles from peak to ring + 10 bevel skirt quads back to z_tab
        for j in range(10):
            p1 = ring[j]
            p2 = ring[(j + 1) % 10]
            # Facet triangle: peak -> p1 -> p2
            v0 = (cx, star_y, z_peak)
            v1 = (p1[0], p1[1], z_rim)
            v2 = (p2[0], p2[1], z_rim)
            ex, ey, ez = v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]
            fx, fy, fz = v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]
            nx, ny, nz = ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx
            ln = math.sqrt(nx * nx + ny * ny + nz * nz)
            n = (nx / ln, ny / ln, nz / ln) if ln > 1e-8 else (0.0, 0.0, 1.0)
            # Bake crisp raking upper-left sunlit bevel catchlight & lower-right chisel shadow
            rake_sun = clamp((-n[0] * 0.65 + n[1] * 0.76) * 0.95 + 0.20, 0.0, 1.0)
            rake_shad = clamp((n[0] * 0.65 - n[1] * 0.76) * 1.05, 0.0, 1.0)
            sh_peak = (1.0 - rake_shad * 0.28) * (1.0 + rake_sun * 0.24 + 0.12)
            sh_rim = (1.0 - rake_shad * 0.36) * (1.0 + rake_sun * 0.16)
            cp = (min(1.24, sh_peak * 1.05), min(1.16, sh_peak * 1.00), min(1.02, sh_peak * 0.91))
            cr = (min(1.18, sh_rim * 1.02), min(1.12, sh_rim * 0.98), min(0.98, sh_rim * 0.89))

            i0 = mb.add_vert(v0, n, (v0[0] * 0.4, v0[1] * 0.4), cp)
            i1 = mb.add_vert(v1, n, (v1[0] * 0.4, v1[1] * 0.4), cr)
            i2 = mb.add_vert(v2, n, (v2[0] * 0.4, v2[1] * 0.4), cr)
            mb.add_tri(i0, i1, i2)

            # Skirt bevel down to recessed frieze tablet z_tab
            b1 = (p1[0], p1[1], z_tab)
            b2 = (p2[0], p2[1], z_tab)
            mb.add_flat_quad(v1, b1, b2, v2, 0.40, cr, (0.76, 0.74, 0.70), (0.76, 0.74, 0.70), cr)


def build_cavetto_cornice(mb: MeshBuilder) -> None:
    """Monumental Egyptian projecting cavetto cornice with 36 vertical palm-reed flutes and crown fillet."""
    x_min, x_max = -2.42, 2.42
    x_segs = 72  # 2 segments per reed flute -> 36 crisp vertical flutes
    # Profile from bottom under-cut (y=3.70, z=0.48) -> sweeping concave cavetto -> bold crown fillet -> top return
    profile: list[tuple[float, float, float, float, float]] = [
        (3.70, 0.48, -0.70, 0.70, 0.74),
        (3.78, 0.58, -0.58, 0.81, 0.82),
        (3.87, 0.72, -0.46, 0.89, 0.90),
        (3.97, 0.90, -0.34, 0.94, 0.98),
        (4.07, 1.08, -0.22, 0.97, 1.06),
        (4.16, 1.24, -0.10, 0.99, 1.12),
        # Bold crown fillet band (flat vertical face, clearly visible at top of front.test)
        (4.18, 1.28, 0.00, 1.00, 1.08),
        (4.46, 1.30, 0.00, 1.00, 1.04),
        # Top return ledge back into upper pylon cliff
        (4.50, 1.26, 0.92, 0.38, 0.96),
        (4.68, 0.52, 1.00, 0.00, 0.84),
    ]
    p_len = len(profile)
    base_v = len(mb.pos)

    for ix in range(x_segs + 1):
        t = ix / x_segs
        x = x_min + (x_max - x_min) * t
        end_ao = max(0.0, (abs(t - 0.5) - 0.34) / 0.16) * 0.22
        # 36 vertical palm-reed flutes on the concave cavetto zone (profile indices 1..5)
        flute = math.cos(t * 36.0 * 2.0 * math.pi)
        # Weathered vertical architrave masonry joints every 9 segments
        block_idx = ix // 9
        block_tone = (hash1(block_idx * 17.3 + 41.0) - 0.5) * 0.09
        joint_groove = 0.16 if (0 < ix < x_segs and ix % 9 == 0) else 0.0
        chip = (hash1(ix * 5.7 + 19.0) - 0.5) * 0.016
        notch = -0.022 if hash1(ix * 7.3 + 41.0) > 0.88 else 0.0

        for ip, (py, pz, ny, nz, base_sh) in enumerate(profile):
            is_cavetto = 1 <= ip <= 5
            is_fillet = 6 <= ip <= 7
            z_off = (flute * 0.014 if is_cavetto else 0.0) + ((chip + notch) if is_fillet else chip * 0.4)
            y_off = chip * 0.45 if is_fillet else 0.0
            nx = -math.sin(t * 36.0 * 2.0 * math.pi) * 0.24 if is_cavetto else 0.0
            flute_sh = (flute * 0.06) if is_cavetto else 0.0
            sh = (base_sh + block_tone + flute_sh) * (1.0 - end_ao - joint_groove)
            c = (min(1.16, sh * 1.02), min(1.12, sh * 0.99), min(1.04, sh * 0.93))
            mb.add_vert((x, py + y_off, pz + z_off), (nx, ny, nz), (x * 0.32, (py - 3.70) * 0.45), c)

    for ix in range(x_segs):
        for ip in range(p_len - 1):
            a = base_v + ix * p_len + ip
            b = a + p_len
            c = b + 1
            d = a + 1
            # Winding: a->b is +X, a->d is +Y/+Z -> (a->b) x (a->d) points +Z / -Y (outward front!)
            mb.add_quad(a, b, c, d)

    # Also flip torus rolls? No, torus rolls had (a,b,c,d) with +X and +Y so they faced +Z!
    # Cap left & right ends of cornice cleanly (normal outward ±X)
    for end_x, sign in ((x_min, -1.0), (x_max, 1.0)):
        c_end = (0.78, 0.75, 0.70)
        for ip in range(p_len - 2):
            y0, z0 = profile[ip][0], profile[ip][1]
            y1, z1 = profile[ip + 1][0], profile[ip + 1][1]
            p0 = (end_x, y0, 0.48)
            p1 = (end_x, y0, z0)
            p2 = (end_x, y1, z1)
            p3 = (end_x, y1, 0.48)
            if sign > 0:
                mb.add_flat_quad(p1, p0, p3, p2, 0.30, c_end)
            else:
                mb.add_flat_quad(p0, p1, p2, p3, 0.30, c_end)


def build_upper_cliff_pylon(mb: MeshBuilder) -> None:
    """Upper rock-cut pylon cliff face rising from y = 4.68 to y = 13.40 with sedimentary strata ledges."""
    x_min, x_max = -3.74, 3.74
    y_min, y_max = 4.68, 13.40
    nx_segs = 20
    ny_segs = 18
    base_v = len(mb.pos)

    for iy in range(ny_segs + 1):
        ty = iy / ny_segs
        wy = y_min + (y_max - y_min) * ty
        # Sedimentary horizontal strata relief
        strata = math.sin(wy * 2.4) * 0.08 + math.sin(wy * 5.1 + 0.7) * 0.035
        for ix in range(nx_segs + 1):
            tx = ix / nx_segs
            wx = x_min + (x_max - x_min) * tx
            ax = abs(wx)
            # Flanking cheeks project forward smoothly to meet the lower battered cheeks at y = 4.68
            cheek_proj = clamp((ax - 2.10) / 0.55, 0.0, 1.0) * (0.36 + 0.14 * (1.0 - ty))
            rough = (hash2(ix * 2.7, iy * 3.3) - 0.5) * 0.06
            wz = 0.56 + cheek_proj + strata + rough

            cornice_shelf_ao = clamp((5.65 - wy) / 0.95, 0.0, 1.0) * 0.24
            cheek_ao = clamp((ax - 1.30) / 1.45, 0.0, 1.0) * 0.24
            high_sun = clamp((wy - 5.20) / 2.30, 0.0, 1.0) * 0.10
            diag_sun = clamp((-wx * 0.22 + (wy - 4.8) * 0.18) * 0.5 + 0.45, 0.0, 1.0) * 0.08
            strata_mod = math.sin(wy * 3.8 + wx * 0.25) * 0.045
            cliff_ao = min(0.44, cornice_shelf_ao + cheek_ao)
            sh = (1.0 - cliff_ao) * (1.0 + high_sun + diag_sun + strata_mod)
            col = (
                min(1.16, sh * (1.01 + (high_sun + diag_sun) * 0.18)),
                min(1.10, sh * (0.99 + (high_sun + diag_sun) * 0.08)),
                min(1.02, sh * (0.94 - cliff_ao * 0.16)),
            )
            mb.add_vert((wx, wy, wz), (0.0, 0.0, 1.0), (wx * 0.22, wy * 0.22), col)

    stride = nx_segs + 1
    for iy in range(ny_segs):
        for ix in range(nx_segs):
            a = base_v + iy * stride + ix
            b = a + 1
            c = b + stride
            d = a + stride
            mb.add_quad(a, b, c, d)

    # Recompute smooth normals for the upper cliff grid
    pos = mb.pos
    acc = [[0.0, 0.0, 0.0] for _ in range((ny_segs + 1) * stride)]
    for iy in range(ny_segs):
        for ix in range(nx_segs):
            a = iy * stride + ix
            b = a + 1
            c = b + stride
            d = a + stride
            for ia, ib, ic in ((a, b, c), (a, c, d)):
                pa, pb, pc = pos[base_v + ia], pos[base_v + ib], pos[base_v + ic]
                ex, ey, ez = pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]
                fx, fy, fz = pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]
                nx, ny, nz = ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx
                for k in (ia, ib, ic):
                    acc[k][0] += nx
                    acc[k][1] += ny
                    acc[k][2] += nz
    for k, v in enumerate(acc):
        ln = math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2])
        if ln > 1e-8:
            mb.nrm[base_v + k] = (v[0] / ln, v[1] / ln, v[2] / ln)


def generate_pbr_maps(out_dir: Path, size: int = 512) -> None:
    """Generate deterministic tileable 512x512 Egyptian carved sandstone PBR maps."""
    rng = np.random.default_rng(SEED)
    y, x = np.mgrid[0:size, 0:size].astype(np.float32) / size

    def fbm_tileable(freqs: list[tuple[int, int, float]]) -> np.ndarray:
        acc = np.zeros((size, size), dtype=np.float32)
        for fx, fy, amp in freqs:
            ph = rng.uniform(0.0, 2.0 * np.pi)
            acc += amp * np.sin(2.0 * np.pi * (fx * x + fy * y) + ph)
        return acc

    # Fine sandstone sedimentary grain + subtle horizontal bedding bands + chisel striations
    bedding = fbm_tileable([
        (0, 3, 0.35), (0, 7, 0.22), (1, 5, 0.18), (2, 11, 0.14),
        (1, 19, 0.10), (3, 29, 0.08), (5, 43, 0.06),
    ])
    chisel = fbm_tileable([
        (9, 2, 0.16), (17, 3, 0.12), (29, 5, 0.09), (47, 7, 0.06),
    ])
    # Smooth low-frequency warm/cool mineral variation
    mineral = fbm_tileable([
        (1, 1, 0.30), (2, 3, 0.22), (3, 2, 0.18), (5, 4, 0.12),
    ])
    # Fine sandstone micro-pitting (box-smoothed white noise for clean PNG compression)
    raw = rng.normal(0.0, 1.0, (size, size)).astype(np.float32)
    # 3x3 wrap-around blur twice
    for _ in range(2):
        raw = (
            raw
            + np.roll(raw, 1, 0) + np.roll(raw, -1, 0)
            + np.roll(raw, 1, 1) + np.roll(raw, -1, 1)
        ) * 0.2

    # Height field [0..1]
    h = 0.50 + bedding * 0.14 + chisel * 0.09 + raw * 0.08
    h = np.clip(h, 0.0, 1.0)

    # Calibrated to match front_albedo.png warm golden Egyptian sandstone (~RGB 200, 165, 128)
    r = 200.0 + mineral * 14.0 + bedding * 11.0 + chisel * 6.0 + raw * 7.0
    g = 165.0 + mineral * 12.0 + bedding * 9.0 + chisel * 5.0 + raw * 6.0
    b = 127.0 + mineral * 10.0 + bedding * 7.0 + chisel * 4.0 + raw * 5.0

    # Subtle weathered stone mortar / dust tint in troughs
    trough = np.clip((0.46 - h) * 3.5, 0.0, 1.0)
    r = np.clip(r - trough * 22.0, 80, 240)
    g = np.clip(g - trough * 20.0, 62, 220)
    b = np.clip(b - trough * 16.0, 44, 190)

    # Light 4-level quantization smoothing on micro-noise for super-compact PNG (<100 KB) while looking crisp
    albedo = np.stack([r, g, b], axis=-1).astype(np.uint8)
    albedo_img = Image.fromarray(albedo, mode="RGB").quantize(
        colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    albedo_img.save(out_dir / "tomb_facade_albedo.png", optimize=True)

    # Tangent-space normal map from height field
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 2.4
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 2.4
    nz = np.ones_like(h)
    inv = 1.0 / np.sqrt(dx * dx + dy * dy + nz * nz)
    n_rgb = np.stack([
        np.clip((-dx * inv * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((-dy * inv * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((nz * inv * 0.5 + 0.5) * 255.0, 0, 255),
    ], axis=-1).astype(np.uint8)
    normal_img = Image.fromarray(n_rgb, mode="RGB").quantize(
        colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    normal_img.save(out_dir / "tomb_facade_normal.png", optimize=True)

    # ORM map: R = AO (0.76..1.0), G = Roughness (0.83..0.96 matte sandstone), B = Metalness (0)
    ao = np.clip((0.96 - trough * 0.24 - np.maximum(0.0, -raw) * 0.05) * 255.0, 170, 255)
    rough = np.clip((0.88 + trough * 0.07 - mineral * 0.03) * 255.0, 205, 248)
    metal = np.zeros_like(ao)
    orm_rgb = np.stack([ao, rough, metal], axis=-1).astype(np.uint8)
    orm_img = Image.fromarray(orm_rgb, mode="RGB").quantize(
        colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    orm_img.save(out_dir / "tomb_facade_orm.png", optimize=True)


def write_glb(mb: MeshBuilder, out_path: Path) -> None:
    """Write minimal, valid glTF 2.0 binary (.glb) with POSITION, NORMAL, TEXCOORD_0, COLOR_0, and uint16/uint32 indices."""
    pos = np.asarray(mb.pos, dtype=np.float32)
    nrm = np.asarray(mb.nrm, dtype=np.float32)
    uv = np.asarray(mb.uv, dtype=np.float32)
    col = np.asarray(mb.col, dtype=np.float32)
    idx_dtype = np.uint16 if len(pos) < 65536 else np.uint32
    idx_comp = 5123 if idx_dtype == np.uint16 else 5125
    idx = np.asarray(mb.idx, dtype=idx_dtype)

    blobs = [pos.tobytes(), nrm.tobytes(), uv.tobytes(), col.tobytes(), idx.tobytes()]
    offsets = []
    padded = bytearray()
    for b in blobs:
        while len(padded) % 4 != 0:
            padded.append(0)
        offsets.append(len(padded))
        padded.extend(b)
    while len(padded) % 4 != 0:
        padded.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/blender/front/build_tomb_facade.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "front_facade_hero", "mesh": 0}],
        "meshes": [
            {
                "name": "front_facade_hero",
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
        "buffers": [{"byteLength": len(padded)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": len(blobs[0]), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": len(blobs[1]), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": len(blobs[2]), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": len(blobs[3]), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[4], "byteLength": len(blobs[4]), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(pos),
                "type": "VEC3",
                "min": pos.min(axis=0).astype(float).tolist(),
                "max": pos.max(axis=0).astype(float).tolist(),
            },
            {"bufferView": 1, "componentType": 5126, "count": len(nrm), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uv), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5126, "count": len(col), "type": "VEC3"},
            {"bufferView": 4, "componentType": idx_comp, "count": len(idx), "type": "SCALAR"},
        ],
    }

    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jbytes) % 4 != 0:
        jbytes += b" "
    total_len = 12 + 8 + len(jbytes) + 8 + len(padded)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    jchunk = struct.pack("<II", len(jbytes), 0x4E4F534A) + jbytes
    bchunk = struct.pack("<II", len(padded), 0x004E4942) + bytes(padded)
    out_path.write_bytes(header + jchunk + bchunk)


def main() -> None:
    argv = sys.argv[1:]
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    parser = argparse.ArgumentParser(description="Build Tomb Front carved facade GLB + PBR maps.")
    parser.add_argument("--out-dir", type=Path, default=Path("public/assets/front"))
    args = parser.parse_args(argv)
    out_dir: Path = args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)

    mb = MeshBuilder()
    build_battered_pylon_cheeks(mb)
    build_central_portal_and_doorway(mb)
    build_star_frieze_and_torus(mb)
    build_cavetto_cornice(mb)
    build_upper_cliff_pylon(mb)

    glb_path = out_dir / "tomb_facade.glb"
    write_glb(mb, glb_path)
    generate_pbr_maps(out_dir, size=256)

    files = [
        glb_path,
        out_dir / "tomb_facade_albedo.png",
        out_dir / "tomb_facade_normal.png",
        out_dir / "tomb_facade_orm.png",
    ]
    total = sum(p.stat().st_size for p in files)
    print(f"Built front_facade_hero: verts={len(mb.pos)}, tris={len(mb.idx)//3}, total_bytes={total}")
    for p in files:
        print(f"  {p.name:28s} {p.stat().st_size:8d} B")


if __name__ == "__main__":
    main()
