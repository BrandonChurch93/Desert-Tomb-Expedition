#!/usr/bin/env python3
"""
Rule 56 Blender / Python builder for `front.tomb-front-carved-face-in-the-cliff-with-a-star-`.

Generates deterministically (world seed 1922):
  - public/assets/front/tomb_facade.glb
  - public/assets/front/tomb_facade_albedo.png  (1024x1024 warm Egyptian sandstone PBR albedo)
  - public/assets/front/tomb_facade_normal.png  (1024x1024 tangent-space sandstone chisel & strata normal)
  - public/assets/front/tomb_facade_orm.png     (1024x1024 R=AO, G=Roughness, B=Metalness=0)

Architectural layout (exact Area 2 tomb-front world space, calibrated to SR2 02 Tomb Front):
  - Flanking battered rock-cut sandstone cliff cheeks (|x| in [2.14..3.76], y in [-1.30..4.35]) with
    trapezoidal inward batter, natural stepped sedimentary strata ledges, fractured rock facets, and
    cleanly chiseled inner niche bevels tying seamlessly into the recessed tomb court and canyon walls.
  - Recessed central monolithic rock-cut portal wall (|x| <= 2.34, y in [-1.30..3.18]) with clean open
    doorway (|x| < 0.59, y < 2.76), inner doorway jamb & lintel soffit returns, proud stepped jamb
    pilasters (|x| in [0.59..0.84]), subtle baked colossus proximity AO, and lintel architrave.
  - Recessed 11-star carved frieze tablet (|x| <= 2.24, y in [3.16..3.74]) framed by crisp lower and
    upper horizontal molding rails, carrying 11 bold 3D faceted 5-pointed stars at x = k * 0.37 (k = -5..5).
  - Stepped rock-cut crown brow / cornice overhang (|x| <= 2.40, y in [3.74..4.32]) with weathered stone
    lip and tight under-brow soffit shadow.
  - Monumental natural stratified upper cliff bedrock (|x| <= 3.76, y in [4.30..13.40]) with bold
    stepped horizontal sandstone ledges, vertical geological fractures, and chipped cliff strata.

Runs inside Blender (`blender --background --python build_tomb_facade.py -- --out-dir ...`)
or standalone Python 3 (`python3 build_tomb_facade.py --out-dir ...`) with numpy + Pillow.
"""

from __future__ import annotations

import argparse
import json
import math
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


def value_noise2(x: float, y: float) -> float:
    ix = math.floor(x)
    iy = math.floor(y)
    fx = x - ix
    fy = y - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    a = hash2(ix, iy)
    b = hash2(ix + 1, iy)
    c = hash2(ix, iy + 1)
    d = hash2(ix + 1, iy + 1)
    return (a * (1.0 - ux) + b * ux) * (1.0 - uy) + (c * (1.0 - ux) + d * ux) * uy


def fbm2(x: float, y: float, octaves: int = 4) -> float:
    val = 0.0
    amp = 0.5
    freq = 1.0
    for _ in range(octaves):
        val += amp * (value_noise2(x * freq, y * freq) * 2.0 - 1.0)
        freq *= 2.03
        amp *= 0.5
    return val


def clamp(v: float, lo: float, hi: float) -> float:
    return lo if v < lo else (hi if v > hi else v)


def smoothstep(e0: float, e1: float, x: float) -> float:
    t = clamp((x - e0) / (e1 - e0) if abs(e1 - e0) > 1e-8 else 0.0, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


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


def cheek_inner_x(y: float) -> float:
    """Subtle trapezoidal inward batter of the rock-cut niche framing cheeks (matching SR2 02)."""
    t = clamp((y + 1.30) / 5.65, 0.0, 1.0)
    return 2.34 - t * 0.16


def cheek_front_z(y: float) -> float:
    """Battered rock-cut sandstone cliff spur front Z slope."""
    return 1.18 - (y + 0.50) * 0.088


def strata_step(wy: float, wx: float, seed_off: float = 0.0) -> float:
    """Stepped natural sedimentary sandstone strata displacement (flat shelves + crisp rock risers)."""
    warp = fbm2(wx * 0.35 + seed_off, wy * 0.25, 2) * 0.24
    u = (wy + warp) * 1.85
    band_idx = math.floor(u)
    frac = u - band_idx
    # Crisp ledge riser at bottom of each stratum, flat weathered shelf across middle
    riser = smoothstep(0.0, 0.14, frac)
    ledge_amp = (hash1(band_idx * 17.3 + seed_off) - 0.46) * 0.20
    prev_amp = (hash1((band_idx - 1.0) * 17.3 + seed_off) - 0.46) * 0.20
    terraced = prev_amp * (1.0 - riser) + ledge_amp * riser
    # Crisp horizontal undercut notch right along each stratum bedding seam
    seam_notch = -math.exp(-((frac - 0.07) / 0.045) ** 2) * 0.055
    # Secondary fine bedding + diagonal fracture fissures
    fine = math.sin(wy * 7.4 + warp * 2.4) * 0.026 + math.sin(wy * 15.2 - wx * 0.7) * 0.012
    crack = abs(fbm2(wx * 1.35 + wy * 0.26 + seed_off, wy * 0.60, 3))
    fissure = -max(0.0, 0.09 - crack) * 1.15
    return terraced + seam_notch + fine + fissure


def recompute_grid_normals(mb: MeshBuilder, base_v: int, nx_segs: int, ny_segs: int, flip: bool = False) -> None:
    stride = nx_segs + 1
    n_verts = (ny_segs + 1) * stride
    acc = [[0.0, 0.0, 0.0] for _ in range(n_verts)]
    pos = mb.pos
    for iy in range(ny_segs):
        for ix in range(nx_segs):
            a = iy * stride + ix
            b = a + 1
            c = b + stride
            d = a + stride
            tris = ((a, c, b), (a, d, c)) if flip else ((a, b, c), (a, c, d))
            for ia, ib, ic in tris:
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


def build_battered_pylon_cheeks(mb: MeshBuilder) -> None:
    """Flanking battered rock-cut sandstone cliff cheeks framing the recessed tomb niche (SR2 02)."""
    y_min, y_max = -1.30, 4.36
    x_outer = 4.25
    z_back = -0.28
    portal_z = 0.28
    nx_segs = 14
    ny_segs = 44

    for side in (-1.0, 1.0):
        base_v = len(mb.pos)
        seed_off = 31.0 if side > 0 else 73.0
        for iy in range(ny_segs + 1):
            ty = iy / ny_segs
            wy = y_min + (y_max - y_min) * ty
            xi = cheek_inner_x(wy)
            z_base = cheek_front_z(wy)

            for ix in range(nx_segs + 1):
                tx = ix / nx_segs
                ax = xi + (x_outer - xi) * tx
                wx = side * ax

                # Crisp chiseled chamfer along inner niche edge (tx in 0..0.12), rough rock-cut cliff outward
                edge_chamfer = smoothstep(0.0, 0.12, tx)
                outer_blend = smoothstep(0.82, 1.0, tx)
                # Taper displacement cleanly to 0 at y = y_max so both cheeks meet build_upper_cliff_pylon flush
                top_blend = smoothstep(y_max, y_max - 0.42, wy)
                st = strata_step(wy, wx, seed_off) * (0.35 + 0.72 * edge_chamfer) * top_blend
                rock_facet = fbm2(wx * 1.55 + seed_off, wy * 1.25, 3) * 0.095 * edge_chamfer * top_blend
                # Slight bevel pullback right at the inner niche lip
                lip_pull = (1.0 - edge_chamfer) * 0.055 * top_blend
                wz = z_base + st + rock_facet - lip_pull + outer_blend * 0.06 * top_blend

                # Baked architectural + geological shading with warm terracotta strata crevices
                cleft_ao = smoothstep(2.48, 3.65, ax) * 0.40
                foot_ao = smoothstep(0.95, -0.50, wy) * 0.18
                strata_ao = clamp(-st * 2.45, 0.0, 0.34)
                ridge_lit = clamp(st * 1.35, 0.0, 0.14)
                inner_bevel_lit = (1.0 - smoothstep(0.0, 0.26, tx)) * 0.13
                shade = (1.0 - min(0.58, cleft_ao + foot_ao + strata_ao)) * (1.0 + inner_bevel_lit + ridge_lit)
                r = min(1.18, shade * (1.05 + inner_bevel_lit * 0.18))
                g = min(1.11, shade * (0.97 + inner_bevel_lit * 0.08 - strata_ao * 0.14 - cleft_ao * 0.08))
                b = min(1.00, shade * (0.87 - (cleft_ao + strata_ao) * 0.24))

                mb.add_vert((wx, wy, wz), (0.0, 0.0, 1.0), (wx * 0.26, wy * 0.26), (r, g, b))

        stride = nx_segs + 1
        for iy in range(ny_segs):
            for ix in range(nx_segs):
                a = base_v + iy * stride + ix
                b = a + 1
                c = b + stride
                d = a + stride
                if side > 0:
                    mb.add_quad(a, b, c, d)
                else:
                    mb.add_quad(a, d, c, b)

        recompute_grid_normals(mb, base_v, nx_segs, ny_segs, flip=(side < 0))

        # Inner niche return wall at |x| = cheek_inner_x(y) tying cleanly back to portal_z
        for iy in range(ny_segs):
            y0 = y_min + (y_max - y_min) * (iy / ny_segs)
            y1 = y_min + (y_max - y_min) * ((iy + 1) / ny_segs)
            x0, x1 = cheek_inner_x(y0), cheek_inner_x(y1)
            # Match exact front-inner vertex Z so zero gap exists at the corner
            idx0 = base_v + iy * stride
            idx1 = base_v + (iy + 1) * stride
            z0 = mb.pos[idx0][2]
            z1 = mb.pos[idx1][2]
            p0 = (side * x0, y0, portal_z - 0.04)
            p1 = (side * x0, y0, z0)
            p2 = (side * x1, y1, z1)
            p3 = (side * x1, y1, portal_z - 0.04)
            c_in = (0.72, 0.67, 0.60)
            c_out = (0.98, 0.94, 0.87)
            if side > 0:
                mb.add_flat_quad(p0, p1, p2, p3, 0.28, c_in, c_out, c_out, c_in)
            else:
                mb.add_flat_quad(p1, p0, p3, p2, 0.28, c_out, c_in, c_in, c_out)

        # Outer return wall at |x| = x_outer tying back into cliff bedrock
        for iy in range(ny_segs):
            y0 = y_min + (y_max - y_min) * (iy / ny_segs)
            y1 = y_min + (y_max - y_min) * ((iy + 1) / ny_segs)
            z0 = mb.pos[base_v + iy * stride + nx_segs][2]
            z1 = mb.pos[base_v + (iy + 1) * stride + nx_segs][2]
            po0 = (side * x_outer, y0, z0)
            po1 = (side * x_outer, y0, z_back)
            po2 = (side * x_outer, y1, z_back)
            po3 = (side * x_outer, y1, z1)
            c_dk = (0.68, 0.64, 0.58)
            if side > 0:
                mb.add_flat_quad(po0, po1, po2, po3, 0.28, c_dk)
            else:
                mb.add_flat_quad(po1, po0, po3, po2, 0.28, c_dk)


def build_central_portal_and_doorway(mb: MeshBuilder) -> None:
    """Recessed monolithic rock-cut portal wall behind colossi, stepped doorway frame, and lintel."""
    y_bot = -1.30
    y_door_top = 2.76
    y_lintel_top = 3.20
    x_door = 0.59
    x_pilaster = 0.82
    x_portal = 2.38
    z_wall = 0.30
    z_pilaster = 0.38
    z_back = -0.30

    def portal_col(wx: float, wy: float, wz: float) -> tuple[float, float, float]:
        ax = abs(wx)
        # Under-frieze soffit AO + inner corner AO where cheek meets recessed niche
        under_frieze_ao = smoothstep(2.68, 3.20, wy) * 0.22
        corner_ao = smoothstep(1.85, 2.36, ax) * 0.20
        jamb_recess_ao = smoothstep(0.32, 0.05, wz) * smoothstep(1.08, 0.58, ax) * 0.28
        # Soft baked proximity AO behind each seated guardian (|x| ~ 1.57, y ~ 0.1..2.45)
        dx_g = (ax - 1.57) / 0.58
        dy_g = (wy - 1.15) / 1.35
        guardian_ao = math.exp(-(dx_g * dx_g + dy_g * dy_g)) * 0.18
        # Crisp raking highlight on the proud doorway jamb pilaster
        pilaster_lit = smoothstep(0.31, 0.37, wz) * max(0.0, 1.0 - abs(ax - 0.72) * 5.0) * 0.10
        # Subtle stone variation
        var = fbm2(wx * 0.9, wy * 0.8, 2) * 0.045
        shade = (1.0 - min(0.46, under_frieze_ao + corner_ao + jamb_recess_ao + guardian_ao)) * (1.0 + pilaster_lit + var)
        return (
            min(1.14, shade * (1.03 + pilaster_lit * 0.16)),
            min(1.09, shade * (0.99 + pilaster_lit * 0.08)),
            min(1.00, shade * (0.92 - (under_frieze_ao + corner_ao + guardian_ao) * 0.14)),
        )

    for side in (-1.0, 1.0):
        # 1) Proud stepped doorway jamb pilaster (|x| in [0.59..0.82], y in [-1.30..2.76])
        # Match ny_w = 12 vertical rows 1-to-1 so the chamfer-to-backwall seam has zero T-junctions.
        n_j = 12
        jh = (y_door_top - y_bot) / n_j
        for ji in range(n_j):
            ya = y_bot + ji * jh
            yb = ya + jh
            c0 = portal_col(side * x_door, ya, z_pilaster)
            c1 = portal_col(side * x_pilaster, ya, z_pilaster)
            c2 = portal_col(side * x_pilaster, yb, z_pilaster)
            c3 = portal_col(side * x_door, yb, z_pilaster)
            p0 = (side * x_door, ya, z_pilaster)
            p1 = (side * x_pilaster, ya, z_pilaster)
            p2 = (side * x_pilaster, yb, z_pilaster)
            p3 = (side * x_door, yb, z_pilaster)
            if side > 0:
                mb.add_flat_quad(p0, p1, p2, p3, 0.28, c0, c1, c2, c3)
            else:
                mb.add_flat_quad(p1, p0, p3, p2, 0.28, c1, c0, c3, c2)

            # Crisp chamfer step from pilaster (z=0.38) back to recessed portal wall (z=0.30)
            s0 = (side * x_pilaster, ya, z_pilaster)
            s1 = (side * (x_pilaster + 0.03), ya, z_wall)
            s2 = (side * (x_pilaster + 0.03), yb, z_wall)
            s3 = (side * x_pilaster, yb, z_pilaster)
            c_step = (0.84, 0.80, 0.74) if side > 0 else (0.94, 0.90, 0.84)
            if side > 0:
                mb.add_flat_quad(s0, s1, s2, s3, 0.28, c_step)
            else:
                mb.add_flat_quad(s1, s0, s3, s2, 0.28, c_step)

            # Inner doorway jamb return wall at |x| = x_door returning to z_back
            r0 = (side * x_door, ya, z_back)
            r1 = (side * x_door, ya, z_pilaster)
            r2 = (side * x_door, yb, z_pilaster)
            r3 = (side * x_door, yb, z_back)
            c_in_dk = (0.58, 0.54, 0.48)
            c_in_lt = (0.84, 0.80, 0.74)
            if side > 0:
                mb.add_flat_quad(r0, r1, r2, r3, 0.28, c_in_dk, c_in_lt, c_in_lt, c_in_dk)
            else:
                mb.add_flat_quad(r1, r0, r3, r2, 0.28, c_in_lt, c_in_dk, c_in_dk, c_in_lt)

        # 2) Monolithic dressed sandstone back-wall behind each seated colossus (smoothly subdivided for AO)
        nx_w = 6
        ny_w = 12
        xa = x_pilaster + 0.03
        xb = x_portal
        base_v = len(mb.pos)
        for iy in range(ny_w + 1):
            wy = y_bot + (y_door_top - y_bot) * (iy / ny_w)
            for ix in range(nx_w + 1):
                ax = xa + (xb - xa) * (ix / nx_w)
                wx = side * ax
                # Very subtle hand-dressed monolithic stone undulation (tapered to 0 at jamb/cheek/lintel seams)
                seam_taper = min(1.0, ix / 1.5, (nx_w - ix) / 1.5, (ny_w - iy) / 1.5)
                dz = fbm2(wx * 1.1, wy * 1.4, 2) * 0.012 * seam_taper
                col = portal_col(wx, wy, z_wall)
                mb.add_vert((wx, wy, z_wall + dz), (0.0, 0.0, 1.0), (wx * 0.26, wy * 0.26), col)
        stride = nx_w + 1
        for iy in range(ny_w):
            for ix in range(nx_w):
                a = base_v + iy * stride + ix
                b = a + 1
                c = b + stride
                d = a + stride
                if side > 0:
                    mb.add_quad(a, b, c, d)
                else:
                    mb.add_quad(a, d, c, b)
        recompute_grid_normals(mb, base_v, nx_w, ny_w, flip=(side < 0))

    # 3) Monumental lintel architrave above doorway (x in [-2.38..+2.38], y in [2.76..3.20], z = 0.385)
    n_l = 12
    for li in range(n_l):
        xa = -x_portal + (2.0 * x_portal) * (li / n_l)
        xb = -x_portal + (2.0 * x_portal) * ((li + 1) / n_l)
        c0 = portal_col(xa, y_door_top, z_pilaster)
        c1 = portal_col(xb, y_door_top, z_pilaster)
        c2 = tuple(v * 0.92 for v in portal_col(xb, y_lintel_top, z_pilaster))
        c3 = tuple(v * 0.92 for v in portal_col(xa, y_lintel_top, z_pilaster))
        mb.add_flat_quad(
            (xa, y_door_top, z_pilaster),
            (xb, y_door_top, z_pilaster),
            (xb, y_lintel_top, z_pilaster),
            (xa, y_lintel_top, z_pilaster),
            0.28,
            c0,
            c1,
            c2,
            c3,
        )

    # Doorway lintel soffit (y = 2.76, x in [-0.59..+0.59], z from -0.30 to +0.38, normal -Y)
    mb.add_flat_quad(
        (-x_door, y_door_top, z_back),
        (x_door, y_door_top, z_back),
        (x_door, y_door_top, z_pilaster),
        (-x_door, y_door_top, z_pilaster),
        0.28,
        (0.54, 0.50, 0.45),
        (0.54, 0.50, 0.45),
        (0.76, 0.72, 0.66),
        (0.76, 0.72, 0.66),
    )

    # Guardian alcove lintel soffits (y = 2.76, |x| in [0.80..2.52], z from 0.22 to 0.385, normal -Y)
    # plus upper-outer corner rock backing (|x| in [2.28..2.52], y in [2.50..2.92], z = 0.28, normal +Z)
    # sealing the 0.08 m gap between the recessed alcove back wall (z=0.30) and the lintel (z=0.38).
    for xa, xb in ((-(x_portal + 0.14), -(x_pilaster - 0.02)), (x_pilaster - 0.02, x_portal + 0.14)):
        mb.add_flat_quad(
            (xa, y_door_top, z_wall - 0.08),
            (xb, y_door_top, z_wall - 0.08),
            (xb, y_door_top, z_pilaster + 0.005),
            (xa, y_door_top, z_pilaster + 0.005),
            0.28,
            (0.58, 0.54, 0.48),
            (0.58, 0.54, 0.48),
            (0.76, 0.72, 0.66),
            (0.76, 0.72, 0.66),
        )
    for xa, xb in ((-(x_portal + 0.14), -(x_portal - 0.10)), (x_portal - 0.10, x_portal + 0.14)):
        mb.add_flat_quad(
            (xa, y_door_top - 0.26, z_wall - 0.02),
            (xb, y_door_top - 0.26, z_wall - 0.02),
            (xb, y_door_top + 0.16, z_wall - 0.02),
            (xa, y_door_top + 0.16, z_wall - 0.02),
            0.28,
            (0.56, 0.52, 0.46),
            (0.56, 0.52, 0.46),
            (0.52, 0.48, 0.43),
            (0.52, 0.48, 0.43),
        )

    # 4) Interior (-Z facing) masonry back wall at z = z_back sealing the doorway surround from
    #    inside the Entry Ramp (leaves exact walking doorway |x| < x_door, y in [-1.30..y_door_top] open).
    def add_interior_back_panel(xa: float, xb: float, ya: float, yb: float, nx: int, ny: int) -> None:
        for iy in range(ny):
            y0 = ya + (yb - ya) * (iy / ny)
            y1 = ya + (yb - ya) * ((iy + 1) / ny)
            for ix in range(nx):
                x0 = xa + (xb - xa) * (ix / nx)
                x1 = xa + (xb - xa) * ((ix + 1) / nx)

                def back_col(wx: float, wy: float) -> tuple[float, float, float]:
                    edge_ao = smoothstep(0.95, 0.59, abs(wx)) * 0.10 if wy < y_door_top else 0.0
                    floor_ao = smoothstep(0.20, -1.25, wy) * 0.16
                    ceil_ao = smoothstep(2.60, 4.60, wy) * 0.18
                    var = fbm2(wx * 1.15 + 19.0, wy * 1.05 + 7.0, 2) * 0.05
                    sh = clamp((0.64 - floor_ao - ceil_ao - edge_ao) * (1.0 + var), 0.34, 0.72)
                    return (sh * 1.02, sh * 0.94, sh * 0.83)

                c0 = back_col(x0, y0)
                c1 = back_col(x1, y0)
                c2 = back_col(x1, y1)
                c3 = back_col(x0, y1)
                # Winding (p0, p3, p2, p1) yields normal (0, 0, -1) facing into the Entry Ramp
                mb.add_flat_quad(
                    (x0, y0, z_back),
                    (x0, y1, z_back),
                    (x1, y1, z_back),
                    (x1, y0, z_back),
                    0.28,
                    c0,
                    c3,
                    c2,
                    c1,
                )

    y_back_top_center = 4.58
    y_back_top_flank = 5.40
    add_interior_back_panel(-4.25, -2.10, y_bot, y_back_top_flank, 3, 8)
    add_interior_back_panel(-2.10, -x_door, y_bot, y_back_top_center, 3, 7)
    add_interior_back_panel(x_door, 2.10, y_bot, y_back_top_center, 3, 7)
    add_interior_back_panel(2.10, 4.25, y_bot, y_back_top_flank, 3, 8)
    add_interior_back_panel(-x_door, x_door, y_door_top, y_back_top_center, 3, 3)


def build_star_frieze_and_torus(mb: MeshBuilder) -> None:
    """Recessed 11-star carved frieze tablet framed by crisp rock-cut horizontal moldings (SR2 02)."""
    x_tab = 2.24
    x_tor = 2.28
    z_tab = 0.410

    # Recessed frieze tablet backing (y in [3.20..3.72], z = 0.410)
    n_seg = 16
    for i in range(n_seg):
        xa = -x_tab + (2.0 * x_tab) * (i / n_seg)
        xb = -x_tab + (2.0 * x_tab) * ((i + 1) / n_seg)
        end_ao_a = smoothstep(1.75, 2.24, abs(xa)) * 0.16
        end_ao_b = smoothstep(1.75, 2.24, abs(xb)) * 0.16
        sa, sb = 1.0 - end_ao_a, 1.0 - end_ao_b
        c_bot_a = (0.90 * sa, 0.87 * sa, 0.81 * sa)
        c_bot_b = (0.90 * sb, 0.87 * sb, 0.81 * sb)
        c_mid_a = (0.98 * sa, 0.95 * sa, 0.89 * sa)
        c_mid_b = (0.98 * sb, 0.95 * sb, 0.89 * sb)
        # Tight under-brow shadow right along the top of the frieze tablet
        c_top_a = (0.74 * sa, 0.70 * sa, 0.64 * sa)
        c_top_b = (0.74 * sb, 0.70 * sb, 0.64 * sb)
        ym = 3.47
        mb.add_flat_quad((xa, 3.20, z_tab), (xb, 3.20, z_tab), (xb, ym, z_tab), (xa, ym, z_tab), 0.32, c_bot_a, c_bot_b, c_mid_b, c_mid_a)
        mb.add_flat_quad((xa, ym, z_tab), (xb, ym, z_tab), (xb, 3.72, z_tab), (xa, 3.72, z_tab), 0.32, c_mid_a, c_mid_b, c_top_b, c_top_a)

    # Lower & upper architectural frieze framing rails (clean beveled rock-cut torus/fillet moldings)
    for cy, rad, z_base in ((3.195, 0.044, 0.445), (3.735, 0.048, 0.460)):
        x_segs = 44
        p_segs = 6
        base_v = len(mb.pos)
        for ix in range(x_segs + 1):
            t = ix / x_segs
            x = -x_tor + 2.0 * x_tor * t
            chip = (hash1(ix * 7.1 + cy * 13.0) - 0.5) * 0.006
            end_ao = smoothstep(0.36, 0.50, abs(t - 0.5)) * 0.20
            for ip in range(p_segs + 1):
                ang = -0.5 * math.pi + math.pi * (ip / p_segs)
                ny = math.sin(ang)
                nz = math.cos(ang)
                r_eff = rad + chip * max(0.0, nz)
                py = cy + ny * r_eff
                pz = z_base + nz * r_eff
                sh = (1.0 - end_ao) * (0.82 + 0.24 * max(0.0, ny * 0.68 + nz * 0.72))
                mb.add_vert((x, py, pz), (0.0, ny, nz), (x * 0.38, (py - cy) * 0.75), (sh * 1.03, sh * 0.99, sh * 0.92))
        stride = p_segs + 1
        for ix in range(x_segs):
            for ip in range(p_segs):
                a = base_v + ix * stride + ip
                b = a + stride
                c = b + 1
                d = a + 1
                mb.add_quad(a, b, c, d)

    # 11 bold 3D faceted 5-pointed stars at exact centers x = k * 0.37 (k = -5..5)
    star_y = 3.465
    r_outer = 0.142
    r_inner = 0.058
    z_peak = 0.515
    z_rim = 0.432

    for k in range(-5, 6):
        cx = k * 0.37
        ring: list[tuple[float, float]] = []
        for j in range(10):
            ang = 0.5 * math.pi + j * (math.pi / 5.0)
            rad = r_outer if (j % 2 == 0) else r_inner
            ring.append((cx + math.cos(ang) * rad, star_y + math.sin(ang) * rad))

        for j in range(10):
            p1 = ring[j]
            p2 = ring[(j + 1) % 10]
            v0 = (cx, star_y, z_peak)
            v1 = (p1[0], p1[1], z_rim)
            v2 = (p2[0], p2[1], z_rim)
            ex, ey, ez = v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]
            fx, fy, fz = v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]
            nx, ny, nz = ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx
            ln = math.sqrt(nx * nx + ny * ny + nz * nz)
            n = (nx / ln, ny / ln, nz / ln) if ln > 1e-8 else (0.0, 0.0, 1.0)
            # Crisp raking upper-left sunlit bevel vs lower-right chisel undercut shadow
            rake_sun = clamp((-n[0] * 0.65 + n[1] * 0.78) * 1.05 + 0.18, 0.0, 1.0)
            rake_shad = clamp((n[0] * 0.65 - n[1] * 0.78) * 1.15, 0.0, 1.0)
            sh_peak = (1.0 - rake_shad * 0.30) * (1.0 + rake_sun * 0.26 + 0.10)
            sh_rim = (1.0 - rake_shad * 0.40) * (1.0 + rake_sun * 0.16)
            cp = (min(1.24, sh_peak * 1.05), min(1.16, sh_peak * 1.00), min(1.02, sh_peak * 0.90))
            cr = (min(1.18, sh_rim * 1.02), min(1.11, sh_rim * 0.97), min(0.98, sh_rim * 0.88))

            i0 = mb.add_vert(v0, n, (v0[0] * 0.38, v0[1] * 0.38), cp)
            i1 = mb.add_vert(v1, n, (v1[0] * 0.38, v1[1] * 0.38), cr)
            i2 = mb.add_vert(v2, n, (v2[0] * 0.38, v2[1] * 0.38), cr)
            mb.add_tri(i0, i1, i2)

            b1 = (p1[0], p1[1], z_tab)
            b2 = (p2[0], p2[1], z_tab)
            mb.add_flat_quad(v1, b1, b2, v2, 0.38, cr, (0.72, 0.68, 0.62), (0.72, 0.68, 0.62), cr)


def build_cavetto_cornice(mb: MeshBuilder) -> None:
    """Clean, stepped rock-cut sandstone brow / lintel overhang above the 11-star frieze (SR2 02)."""
    x_min, x_max = -2.38, 2.38
    x_segs = 56
    # Modest, architectural rock-cut brow projecting to z ~ 0.78 (no bulbous pipe!)
    profile: list[tuple[float, float, float, float, float]] = [
        (3.74, 0.46, -0.82, 0.57, 0.68),
        (3.80, 0.56, -0.62, 0.78, 0.78),
        (3.88, 0.67, -0.35, 0.94, 0.90),
        (3.98, 0.76, -0.10, 0.99, 1.04),
        (4.12, 0.79, 0.00, 1.00, 1.06),
        (4.24, 0.78, 0.14, 0.99, 1.04),
        (4.30, 0.72, 0.85, 0.52, 0.96),
        (4.36, 0.56, 0.96, 0.28, 0.86),
    ]
    p_len = len(profile)
    base_v = len(mb.pos)

    for ix in range(x_segs + 1):
        t = ix / x_segs
        x = x_min + (x_max - x_min) * t
        end_ao = smoothstep(0.36, 0.50, abs(t - 0.5)) * 0.18
        # Subtle natural sandstone weathering along the brow lip
        chip = fbm2(x * 2.2, 4.1, 2) * 0.020
        notch = -0.024 if hash1(ix * 7.3 + 41.0) > 0.90 else 0.0
        var = fbm2(x * 0.8, 3.9, 2) * 0.06

        for ip, (py, pz, ny, nz, base_sh) in enumerate(profile):
            is_lip = 3 <= ip <= 5
            z_off = (chip + notch) if is_lip else chip * 0.4
            y_off = chip * 0.45 if is_lip else 0.0
            sh = (base_sh + var) * (1.0 - end_ao)
            c = (min(1.16, sh * 1.03), min(1.11, sh * 0.99), min(1.02, sh * 0.91))
            mb.add_vert((x, py + y_off, pz + z_off), (0.0, ny, nz), (x * 0.30, (py - 3.74) * 0.42), c)

    for ix in range(x_segs):
        for ip in range(p_len - 1):
            a = base_v + ix * p_len + ip
            b = a + p_len
            c = b + 1
            d = a + 1
            mb.add_quad(a, b, c, d)

    # Cap left & right ends cleanly
    for end_x, sign in ((x_min, -1.0), (x_max, 1.0)):
        c_end = (0.76, 0.72, 0.66)
        for ip in range(p_len - 2):
            y0, z0 = profile[ip][0], profile[ip][1]
            y1, z1 = profile[ip + 1][0], profile[ip + 1][1]
            p0 = (end_x, y0, 0.46)
            p1 = (end_x, y0, z0)
            p2 = (end_x, y1, z1)
            p3 = (end_x, y1, 0.46)
            if sign > 0:
                mb.add_flat_quad(p1, p0, p3, p2, 0.28, c_end)
            else:
                mb.add_flat_quad(p0, p1, p2, p3, 0.28, c_end)


def build_upper_cliff_pylon(mb: MeshBuilder) -> None:
    """Monumental natural stratified sandstone cliff bedrock rising above the tomb brow with a rugged sky notch."""
    x_min, x_max = -4.25, 4.25
    y_min = 4.24
    nx_segs = 36
    ny_segs = 28
    base_v = len(mb.pos)
    bottom_row_pts: list[tuple[float, float, float]] = []

    def cliff_crest_y(wx: float) -> float:
        # Rugged natural canyon-rim notch: dips to y ~ 4.76..4.90 across |x| < 1.5 m
        # (stays cleanly above front.test's y=4.61 top frame edge so day view stays solid rock,
        # while opening a dramatic starry night sky notch above the brow in escape.s13a where y_top=5.43!)
        ax = abs(wx)
        shoulder = smoothstep(1.05, 3.35, ax)
        crag = fbm2(wx * 1.15 + 3.7, 9.2, 3) * 0.24
        asym = 0.14 * math.sin(wx * 0.65 + 0.5)
        return clamp(4.78 + shoulder * 2.15 + crag + asym, 4.72, 7.60)

    for iy in range(ny_segs + 1):
        ty = iy / ny_segs
        for ix in range(nx_segs + 1):
            tx = ix / nx_segs
            wx = x_min + (x_max - x_min) * tx
            ax = abs(wx)
            y_crest = cliff_crest_y(wx)
            wy = y_min + (y_crest - y_min) * ty

            # Flanking cliff cheeks align cleanly to cheek_front_z(4.36) ~= 0.752 at y = 4.24..4.36
            # (eliminating the 0.29 m open floating-sheet overhang gap above both ends of the cornice).
            cheek_proj = smoothstep(2.05, 2.75, ax) * (0.14 + 0.10 * smoothstep(0.0, 0.22, ty))
            # Natural stepped horizontal sedimentary strata ledges + vertical geological fractures
            st = strata_step(wy, wx, 109.0) * 1.45
            macro_rock = fbm2(wx * 0.42 + 7.0, wy * 0.32, 3) * 0.22
            # Subtle vertical cliff crack seams (like SR2 02 upper cliff)
            crack_x = abs(math.sin((wx + fbm2(wx * 0.5, wy * 0.35, 2) * 0.45) * 1.45))
            v_fissure = -smoothstep(0.10, 0.0, crack_x) * 0.14
            # Smooth tie-in right at y = 4.24..4.95 where it meets the brow top ledge and lower cheeks
            base_blend = smoothstep(0.0, 0.12, ty)
            wz = 0.62 + cheek_proj + (st + macro_rock + v_fissure) * base_blend

            # Baked cliff illumination & strata crevice AO
            brow_shelf_ao = smoothstep(5.15, 4.24, wy) * 0.20
            cheek_ao = smoothstep(2.35, 3.65, ax) * 0.38
            strata_ao = clamp(-(st + v_fissure) * 1.45, 0.0, 0.28)
            high_sun = smoothstep(4.6, 6.8, wy) * 0.12
            diag_sun = clamp((-wx * 0.18 + (wy - 4.5) * 0.14) * 0.45 + 0.42, 0.0, 1.0) * 0.10
            cliff_ao = min(0.56, brow_shelf_ao + cheek_ao + strata_ao)
            sh = (1.0 - cliff_ao) * (1.0 + high_sun + diag_sun)
            col = (
                min(1.18, sh * (1.04 + (high_sun + diag_sun) * 0.18)),
                min(1.11, sh * (0.98 + (high_sun + diag_sun) * 0.08 - strata_ao * 0.08 - cheek_ao * 0.06)),
                min(1.00, sh * (0.89 - cliff_ao * 0.20)),
            )
            mb.add_vert((wx, wy, wz), (0.0, 0.0, 1.0), (wx * 0.22, wy * 0.22), col)
            if iy == 0:
                bottom_row_pts.append((wx, wy, wz))

    stride = nx_segs + 1
    for iy in range(ny_segs):
        for ix in range(nx_segs):
            a = base_v + iy * stride + ix
            b = a + 1
            c = b + stride
            d = a + stride
            mb.add_quad(a, b, c, d)

    recompute_grid_normals(mb, base_v, nx_segs, ny_segs, flip=False)

    # Solid underside closure skirt along y = y_min so no open bottom edge can ever show from below
    z_skirt_back = 0.30
    c_skirt = (0.56, 0.50, 0.43)
    for ix in range(nx_segs):
        x0, y0, z0 = bottom_row_pts[ix]
        x1, y1, z1 = bottom_row_pts[ix + 1]
        mb.add_flat_quad(
            (x0, y0, z_skirt_back),
            (x1, y1, z_skirt_back),
            (x1, y1, z1),
            (x0, y0, z0),
            0.22,
            c_skirt,
            c_skirt,
            c_skirt,
            c_skirt,
        )


def _tile_noise(res: int, freq: int, seed: int) -> np.ndarray:
    """Smooth tileable bilinear value noise matching F8 tomb door dressed-sandstone grain."""
    rng = np.random.default_rng(seed)
    grid = rng.random((freq, freq), dtype=np.float32)
    t = np.linspace(0.0, float(freq), res, endpoint=False, dtype=np.float32)
    ti = np.floor(t).astype(np.int32)
    tf = t - ti
    tf = tf * tf * (3.0 - 2.0 * tf)
    y0 = ti[:, None] % freq
    y1 = (ti[:, None] + 1) % freq
    x0 = ti[None, :] % freq
    x1 = (ti[None, :] + 1) % freq
    xf = tf[None, :]
    yf = tf[:, None]
    return (
        (grid[y0, x0] * (1.0 - xf) + grid[y0, x1] * xf) * (1.0 - yf)
        + (grid[y1, x0] * (1.0 - xf) + grid[y1, x1] * xf) * yf
    )


def generate_pbr_maps(out_dir: Path, size: int = 1024) -> None:
    """Generate deterministic tileable 1024x1024 warm Egyptian sandstone PBR maps matching F8 door grain."""
    n1 = _tile_noise(size, 10, 6201)
    n2 = _tile_noise(size, 28, 6202)
    n3 = _tile_noise(size, 76, 6203)
    n4 = _tile_noise(size, 180, 6204)
    n5 = _tile_noise(size, 320, 6205)

    yy = np.linspace(0.0, 2.0 * np.pi, size, endpoint=False, dtype=np.float32)[:, None]
    xx = np.linspace(0.0, 2.0 * np.pi, size, endpoint=False, dtype=np.float32)[None, :]

    # Subtle horizontal sedimentary sandstone bedding + weathered stress fissures + fine dressed chisel tooling
    bed = 0.5 + 0.5 * np.sin(yy * 7.0 + n1 * 2.4 + np.sin(yy * 17.0) * 0.30)
    chisel = 0.5 + 0.5 * np.sin(xx * 42.0 - yy * 14.0 + n3 * 2.4)
    pits = np.clip((n4 * 0.55 + n5 * 0.45 - 0.68) * 3.1, 0.0, 1.0)

    # Authentic horizontal sedimentary bedding joints + jagged piecewise-linear sandstone stress fractures
    # (zero closed contour loops: fractures are real open-ended geological crack lines)
    cracks = np.zeros((size, size), dtype=np.float32)
    # 1. Irregular horizontal sedimentary bedding seams (gentle warp < 0.06 rad, never wrapping)
    y_norm = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)[:, None]
    x_norm = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)[None, :]
    for y_pos, width, strength in ((0.17, 0.0045, 0.55), (0.44, 0.0055, 0.72), (0.71, 0.0040, 0.48), (0.89, 0.0050, 0.62)):
        warp = (n1 - 0.5) * 0.022 + (n2 - 0.5) * 0.008
        dy_j = np.abs(((y_norm + warp - y_pos + 0.5) % 1.0) - 0.5)
        seam_mask = np.clip((n1 * 0.6 + n2 * 0.4 - 0.22) * 2.1, 0.0, 1.0)
        cracks = np.maximum(cracks, np.exp(-((dy_j / width) ** 2)) * strength * seam_mask)

    # 2. Deterministic open-ended jagged sandstone fracture lines (tapered at both ends)
    rng_c = np.random.default_rng(6299)
    for _ in range(18):
        x0 = float(rng_c.uniform(0.0, 1.0))
        y0 = float(rng_c.uniform(0.0, 1.0))
        angle = float(rng_c.choice([0.0, 0.5 * math.pi, 0.25 * math.pi, -0.28 * math.pi]) + rng_c.uniform(-0.22, 0.22))
        length = float(rng_c.uniform(0.10, 0.34))
        steps = 24
        px, py = x0, y0
        half_w = float(rng_c.uniform(1.4, 2.8))
        depth = float(rng_c.uniform(0.45, 0.88))
        for si in range(steps):
            t_s = si / max(1, steps - 1)
            taper = math.sin(t_s * math.pi) ** 0.7
            ang_j = angle + float(rng_c.uniform(-0.38, 0.38))
            nx_p = px + math.cos(ang_j) * (length / steps)
            ny_p = py + math.sin(ang_j) * (length / steps)
            # Rasterize short jagged segment onto tileable grid
            n_sub = max(3, int(math.hypot(nx_p - px, ny_p - py) * size * 1.4))
            for k in range(n_sub):
                fk = k / max(1, n_sub - 1)
                cx_i = int((px + (nx_p - px) * fk) * size) % size
                cy_i = int((py + (ny_p - py) * fk) * size) % size
                r_px = int(math.ceil(half_w)) + 1
                for oy in range(-r_px, r_px + 1):
                    for ox in range(-r_px, r_px + 1):
                        d2 = (ox * ox + oy * oy) / (half_w * half_w)
                        if d2 < 2.2:
                            val = math.exp(-d2 * 1.35) * depth * taper
                            yy_i = (cy_i + oy) % size
                            xx_i = (cx_i + ox) % size
                            if val > cracks[yy_i, xx_i]:
                                cracks[yy_i, xx_i] = val
            px, py = nx_p, ny_p

    spall = np.clip((n2 * 0.55 + n3 * 0.45 - 0.66) * 3.0, 0.0, 1.0) * (0.20 + 0.80 * cracks)

    h = np.clip(
        0.54
        + (n1 - 0.5) * 0.15
        + (n2 - 0.5) * 0.12
        + (n3 - 0.5) * 0.10
        + (n4 - 0.5) * 0.080
        + (n5 - 0.5) * 0.055
        + (bed - 0.5) * 0.095
        + (chisel - 0.5) * 0.024
        - pits * 0.070
        - cracks * 0.22
        - spall * 0.08,
        0.0,
        1.0,
    )

    # Weathered sunlit Egyptian desert sandstone calibrated to SR2 02 Tomb Front (less flat orange, richer stone patina)
    tone = 0.90 + h * 0.18 - pits * 0.060 - cracks * 0.24 - spall * 0.08
    r = np.clip(206.0 * tone + (n2 - 0.5) * 11.0 + (n4 - 0.5) * 5.5 + (bed - 0.5) * 7.0, 52, 244)
    g = np.clip(170.0 * tone + (n2 - 0.5) * 9.0 + (n4 - 0.5) * 4.5 + (bed - 0.5) * 5.2, 40, 224)
    b = np.clip(134.0 * tone + (n1 - 0.5) * 7.5 + (n4 - 0.5) * 3.8, 30, 196)

    albedo = np.stack([r, g, b], axis=-1).astype(np.uint8)
    Image.fromarray(albedo, mode="RGB").quantize(
        colors=192, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    ).save(out_dir / "tomb_facade_albedo.png", optimize=True)

    # Tangent-space normal map with crisp carved stone fissures, bedding ledges & tactile sandstone grain
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 2.85
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 2.85
    nz = np.ones_like(h)
    inv = 1.0 / np.sqrt(dx * dx + dy * dy + nz * nz)
    n_rgb = np.stack([
        np.clip((-dx * inv * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((-dy * inv * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((nz * inv * 0.5 + 0.5) * 255.0, 0, 255),
    ], axis=-1).astype(np.uint8)
    Image.fromarray(n_rgb, mode="RGB").quantize(
        colors=192, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    ).save(out_dir / "tomb_facade_normal.png", optimize=True)

    # ORM map: R = AO (deeper in fissures & pits), G = Roughness (matte weathered sandstone), B = Metalness (0)
    trough = np.clip((0.52 - h) * 2.5, 0.0, 1.0)
    ao = np.clip((0.97 - trough * 0.24 - pits * 0.10 - cracks * 0.34) * 255.0, 128, 255)
    rough = np.clip((0.88 + trough * 0.07 + cracks * 0.06 - (n1 - 0.5) * 0.04) * 255.0, 210, 252)
    metal = np.zeros_like(ao)
    orm_rgb = np.stack([ao, rough, metal], axis=-1).astype(np.uint8)
    Image.fromarray(orm_rgb, mode="RGB").quantize(
        colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    ).save(out_dir / "tomb_facade_orm.png", optimize=True)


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
    generate_pbr_maps(out_dir, size=1024)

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
