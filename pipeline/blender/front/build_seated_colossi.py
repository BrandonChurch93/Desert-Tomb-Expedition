#!/usr/bin/env python3
"""
Rule 56 procedural builder for the Tomb Front seated guardian colossi
(`front.seated-stone-figures-at-the-tomb-front`).

Generates:
  - public/assets/front/seated_colossi.glb
  - public/assets/front/seated_colossi_albedo.png
  - public/assets/front/seated_colossi_normal.png
  - public/assets/front/seated_colossi_orm.png

Both seated pharaonic guardians sit symmetrically at x = -1.40 and x = +1.40,
facing +Z into the canyon court, anchored on the court floor (y = -1.20) and
backed into the tomb facade niche (z = 0.27), rising to their radiant sun-burst
crowns at y = +2.43. Subtle asymmetric weathering makes each guardian distinct.

Deterministic, zero external 3D-engine dependencies (Python 3 + NumPy + Pillow).
Usage:
  python3 pipeline/blender/front/build_seated_colossi.py --out-dir public/assets/front
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import struct
from pathlib import Path
from typing import List, Tuple

import numpy as np
from PIL import Image


# ---------------------------------------------------------------------------
# Deterministic hash & noise helpers
# ---------------------------------------------------------------------------

def _hash3(x: float, y: float, z: float, seed: float) -> float:
    n = math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5453123
    return n - math.floor(n)


def _fbm3(x: float, y: float, z: float, seed: float) -> float:
    # Smooth deterministic trig-based fBm for subtle sandstone erosion
    v = 0.0
    amp = 0.5
    freq = 1.0
    for o in range(3):
        s = seed + o * 7.13
        v += amp * (
            math.sin(x * freq * 3.7 + z * freq * 2.3 + s)
            * math.cos(y * freq * 4.1 - x * freq * 1.9 + s * 1.3)
            + 0.5 * math.sin((x + y + z) * freq * 5.3 + s * 2.1)
        )
        freq *= 2.07
        amp *= 0.48
    return v


# ---------------------------------------------------------------------------
# Mesh accumulator with guaranteed outward normals & box-projected UVs
# ---------------------------------------------------------------------------

class MeshBuilder:
    def __init__(self) -> None:
        self.positions: List[Tuple[float, float, float]] = []
        self.normals: List[Tuple[float, float, float]] = []
        self.uvs: List[Tuple[float, float]] = []
        self.colors: List[Tuple[float, float, float]] = []
        self.indices: List[int] = []

    def _add_vertex(
        self,
        p: Tuple[float, float, float],
        n: Tuple[float, float, float],
        uv: Tuple[float, float],
        c: Tuple[float, float, float],
    ) -> int:
        idx = len(self.positions)
        self.positions.append(p)
        self.normals.append(n)
        self.uvs.append(uv)
        self.colors.append(c)
        return idx

    @staticmethod
    def _box_uv(p: Tuple[float, float, float], n: Tuple[float, float, float], scale: float = 0.45) -> Tuple[float, float]:
        ax, ay, az = abs(n[0]), abs(n[1]), abs(n[2])
        if ay >= ax and ay >= az:
            return (p[0] * scale, p[2] * scale)
        if ax >= az:
            return (p[2] * scale, p[1] * scale)
        return (p[0] * scale, p[1] * scale)

    def add_tri(
        self,
        p0: Tuple[float, float, float],
        p1: Tuple[float, float, float],
        p2: Tuple[float, float, float],
        c0: Tuple[float, float, float],
        c1: Tuple[float, float, float],
        c2: Tuple[float, float, float],
        n0: Tuple[float, float, float] | None = None,
        n1: Tuple[float, float, float] | None = None,
        n2: Tuple[float, float, float] | None = None,
        uv_scale: float = 0.45,
    ) -> None:
        ex, ey, ez = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        fx, fy, fz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
        nx = ey * fz - ez * fy
        ny = ez * fx - ex * fz
        nz = ex * fy - ey * fx
        ln = math.sqrt(nx * nx + ny * ny + nz * nz)
        if ln < 1e-9:
            return
        fn = (nx / ln, ny / ln, nz / ln)
        vn0 = n0 if n0 is not None else fn
        vn1 = n1 if n1 is not None else fn
        vn2 = n2 if n2 is not None else fn
        i0 = self._add_vertex(p0, vn0, self._box_uv(p0, fn, uv_scale), c0)
        i1 = self._add_vertex(p1, vn1, self._box_uv(p1, fn, uv_scale), c1)
        i2 = self._add_vertex(p2, vn2, self._box_uv(p2, fn, uv_scale), c2)
        self.indices.extend((i0, i1, i2))

    def add_quad_outward(
        self,
        p0: Tuple[float, float, float],
        p1: Tuple[float, float, float],
        p2: Tuple[float, float, float],
        p3: Tuple[float, float, float],
        outward_hint: Tuple[float, float, float],
        col_fn,
        uv_scale: float = 0.45,
    ) -> None:
        ex, ey, ez = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        fx, fy, fz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
        nx = ey * fz - ez * fy
        ny = ez * fx - ex * fz
        nz = ex * fy - ey * fx
        if nx * outward_hint[0] + ny * outward_hint[1] + nz * outward_hint[2] < 0.0:
            p1, p3 = p3, p1
            ex, ey, ez = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
            fx, fy, fz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
            nx = ey * fz - ez * fy
            ny = ez * fx - ex * fz
            nz = ex * fy - ey * fx
        ln = math.sqrt(nx * nx + ny * ny + nz * nz)
        if ln < 1e-9:
            return
        fn = (nx / ln, ny / ln, nz / ln)
        i0 = self._add_vertex(p0, fn, self._box_uv(p0, fn, uv_scale), col_fn(p0))
        i1 = self._add_vertex(p1, fn, self._box_uv(p1, fn, uv_scale), col_fn(p1))
        i2 = self._add_vertex(p2, fn, self._box_uv(p2, fn, uv_scale), col_fn(p2))
        i3 = self._add_vertex(p3, fn, self._box_uv(p3, fn, uv_scale), col_fn(p3))
        self.indices.extend((i0, i1, i2, i0, i2, i3))

    def add_box(
        self,
        cx: float,
        cy: float,
        cz: float,
        sx: float,
        sy: float,
        sz: float,
        col_fn,
        bevel: float = 0.0,
        weather: float = 0.008,
        seed: float = 1.0,
        taper_top: float = 1.0,
        rot_x: float = 0.0,
        rot_z: float = 0.0,
    ) -> None:
        """Add a sculpted weathered box (optionally tapered at top and rotated)."""
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        cos_x, sin_x = math.cos(rot_x), math.sin(rot_x)
        cos_z, sin_z = math.cos(rot_z), math.sin(rot_z)

        def xform(lx: float, ly: float, lz: float) -> Tuple[float, float, float]:
            # Top taper
            t = (ly + hy) / max(sy, 1e-5)
            sc = 1.0 + (taper_top - 1.0) * t
            lx *= sc
            lz *= sc
            # Rotate X then Z
            ry = ly * cos_x - lz * sin_x
            rz = ly * sin_x + lz * cos_x
            rx = lx * cos_z - ry * sin_z
            ry2 = lx * sin_z + ry * cos_z
            wx, wy, wz = cx + rx, cy + ry2, cz + rz
            if weather > 0.0:
                d = _fbm3(wx * 1.4, wy * 1.4, wz * 1.4, seed) * weather
                wx += d * 0.8
                wy += d * 0.45
                wz += d * 0.8
            return (wx, wy, wz)

        # 8 corners
        c = [
            xform(-hx, -hy, -hz),  # 0
            xform(+hx, -hy, -hz),  # 1
            xform(+hx, -hy, +hz),  # 2
            xform(-hx, -hy, +hz),  # 3
            xform(-hx, +hy, -hz),  # 4
            xform(+hx, +hy, -hz),  # 5
            xform(+hx, +hy, +hz),  # 6
            xform(-hx, +hy, +hz),  # 7
        ]
        center = (cx, cy, cz)
        faces = [
            (3, 2, 6, 7),  # +Z
            (1, 0, 4, 5),  # -Z
            (2, 1, 5, 6),  # +X
            (0, 3, 7, 4),  # -X
            (7, 6, 5, 4),  # +Y
            (0, 1, 2, 3),  # -Y
        ]
        for a, b, d, e in faces:
            p0, p1, p2, p3 = c[a], c[b], c[d], c[e]
            fc = (
                (p0[0] + p1[0] + p2[0] + p3[0]) * 0.25 - center[0],
                (p0[1] + p1[1] + p2[1] + p3[1]) * 0.25 - center[1],
                (p0[2] + p1[2] + p2[2] + p3[2]) * 0.25 - center[2],
            )
            self.add_quad_outward(p0, p1, p2, p3, fc, col_fn)

    def add_loft(
        self,
        rings: List[List[Tuple[float, float, float]]],
        col_fn,
        cap_bottom: bool = True,
        cap_top: bool = True,
        smooth: bool = True,
        uv_scale: float = 0.48,
    ) -> None:
        """
        Loft a closed tubular sculpture from a sequence of rings (each ring has M points
        ordered consistently around the loop). Computes smooth or flat outward normals.
        """
        n_rings = len(rings)
        m = len(rings[0])
        # Verify ring winding against ring-center -> ring-point outward direction
        c0 = (
            sum(p[0] for p in rings[0]) / m,
            sum(p[1] for p in rings[0]) / m,
            sum(p[2] for p in rings[0]) / m,
        )
        c1 = (
            sum(p[0] for p in rings[-1]) / m,
            sum(p[1] for p in rings[-1]) / m,
            sum(p[2] for p in rings[-1]) / m,
        )
        # Check orientation on middle ring
        rm = rings[n_rings // 2]
        rm_next = rings[min(n_rings - 1, n_rings // 2 + 1)]
        rc = (
            sum(p[0] for p in rm) / m,
            sum(p[1] for p in rm) / m,
            sum(p[2] for p in rm) / m,
        )
        p0, p1, p2 = rm[0], rm[1], rm_next[0]
        ex, ey, ez = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        fx, fy, fz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
        nx, ny, nz = ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx
        out = (p0[0] - rc[0], p0[1] - rc[1], p0[2] - rc[2])
        if nx * out[0] + ny * out[1] + nz * out[2] < 0.0:
            rings = [list(reversed(r)) for r in rings]

        if smooth:
            # Compute smooth vertex normals across the loft grid
            vnorms = [[(0.0, 0.0, 0.0)] * m for _ in range(n_rings)]
            acc = [[np.zeros(3, dtype=np.float64) for _ in range(m)] for _ in range(n_rings)]
            for ri in range(n_rings - 1):
                for j in range(m):
                    jn = (j + 1) % m
                    a = np.array(rings[ri][j])
                    b = np.array(rings[ri][jn])
                    c = np.array(rings[ri + 1][jn])
                    d = np.array(rings[ri + 1][j])
                    n1 = np.cross(b - a, c - a)
                    n2 = np.cross(c - a, d - a)
                    acc[ri][j] += n1 + n2
                    acc[ri][jn] += n1
                    acc[ri + 1][jn] += n1 + n2
                    acc[ri + 1][j] += n2
            for ri in range(n_rings):
                for j in range(m):
                    v = acc[ri][j]
                    ln = float(np.linalg.norm(v))
                    if ln > 1e-8:
                        vnorms[ri][j] = (float(v[0] / ln), float(v[1] / ln), float(v[2] / ln))
                    else:
                        vnorms[ri][j] = (0.0, 1.0, 0.0)

            base_idx = [[0] * m for _ in range(n_rings)]
            for ri in range(n_rings):
                for j in range(m):
                    p = rings[ri][j]
                    n = vnorms[ri][j]
                    col = col_fn(p)
                    uv = (j / m * 1.4, ri / max(1, n_rings - 1) * 1.4)
                    base_idx[ri][j] = self._add_vertex(p, n, uv, col)
            for ri in range(n_rings - 1):
                for j in range(m):
                    jn = (j + 1) % m
                    i00 = base_idx[ri][j]
                    i01 = base_idx[ri][jn]
                    i11 = base_idx[ri + 1][jn]
                    i10 = base_idx[ri + 1][j]
                    self.indices.extend((i00, i01, i11, i00, i11, i10))
        else:
            for ri in range(n_rings - 1):
                for j in range(m):
                    jn = (j + 1) % m
                    p00 = rings[ri][j]
                    p01 = rings[ri][jn]
                    p11 = rings[ri + 1][jn]
                    p10 = rings[ri + 1][j]
                    c00, c01, c11, c10 = col_fn(p00), col_fn(p01), col_fn(p11), col_fn(p10)
                    self.add_tri(p00, p01, p11, c00, c01, c11, uv_scale=uv_scale)
                    self.add_tri(p00, p11, p10, c00, c11, c10, uv_scale=uv_scale)

        if cap_bottom:
            axis = (c0[0] - c1[0], c0[1] - c1[1], c0[2] - c1[2])
            aln = math.sqrt(axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2) or 1.0
            cn = (axis[0] / aln, axis[1] / aln, axis[2] / aln)
            ic = self._add_vertex(c0, cn, self._box_uv(c0, cn, uv_scale), col_fn(c0))
            rv = [self._add_vertex(p, cn, self._box_uv(p, cn, uv_scale), col_fn(p)) for p in rings[0]]
            p0, p1, p2 = c0, rings[0][1], rings[0][0]
            ex, ey, ez = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
            fx, fy, fz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
            nx, ny, nz = ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx
            flip = (nx * cn[0] + ny * cn[1] + nz * cn[2]) < 0.0
            for j in range(m):
                jn = (j + 1) % m
                if flip:
                    self.indices.extend((ic, rv[j], rv[jn]))
                else:
                    self.indices.extend((ic, rv[jn], rv[j]))

        if cap_top:
            axis = (c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2])
            aln = math.sqrt(axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2) or 1.0
            cn = (axis[0] / aln, axis[1] / aln, axis[2] / aln)
            ic = self._add_vertex(c1, cn, self._box_uv(c1, cn, uv_scale), col_fn(c1))
            rv = [self._add_vertex(p, cn, self._box_uv(p, cn, uv_scale), col_fn(p)) for p in rings[-1]]
            p0, p1, p2 = c1, rings[-1][0], rings[-1][1]
            ex, ey, ez = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
            fx, fy, fz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
            nx, ny, nz = ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx
            flip = (nx * cn[0] + ny * cn[1] + nz * cn[2]) < 0.0
            for j in range(m):
                jn = (j + 1) % m
                if flip:
                    self.indices.extend((ic, rv[jn], rv[j]))
                else:
                    self.indices.extend((ic, rv[j], rv[jn]))


# ---------------------------------------------------------------------------
# Superellipse ring generator for monumental Egyptian forms
# ---------------------------------------------------------------------------

def _ring_y(
    cx: float,
    y: float,
    cz: float,
    rx: float,
    rz: float,
    seg: int,
    power: float = 0.78,
    front_bulge: float = 0.0,
    weather: float = 0.006,
    seed: float = 1.0,
    mod_fn=None,
) -> List[Tuple[float, float, float]]:
    pts: List[Tuple[float, float, float]] = []
    for j in range(seg):
        a = 2.0 * math.pi * j / seg
        ca, sa = math.cos(a), math.sin(a)
        sx = math.copysign(abs(ca) ** power, ca)
        sz = math.copysign(abs(sa) ** power, sa)
        px = cx + sx * rx
        pz = cz + sz * rz
        if sa > 0.0 and front_bulge != 0.0:
            pz += front_bulge * (sa ** 1.5)
        py = y
        if mod_fn is not None:
            px, py, pz = mod_fn(px, py, pz, a, ca, sa)
        if weather > 0.0:
            d = _fbm3(px * 1.8, py * 1.8, pz * 1.8, seed) * weather
            px += d * ca
            pz += d * sa
        pts.append((px, py, pz))
    return pts


def _ring_z(
    cx: float,
    cy: float,
    z: float,
    rx: float,
    ry: float,
    seg: int,
    power: float = 0.80,
    weather: float = 0.005,
    seed: float = 1.0,
) -> List[Tuple[float, float, float]]:
    pts: List[Tuple[float, float, float]] = []
    for j in range(seg):
        a = 2.0 * math.pi * j / seg
        ca, sa = math.cos(a), math.sin(a)
        sx = math.copysign(abs(ca) ** power, ca)
        sy = math.copysign(abs(sa) ** power, sa)
        px = cx + sx * rx
        py = cy + sy * ry
        pz = z
        if weather > 0.0:
            d = _fbm3(px * 1.8, py * 1.8, pz * 1.8, seed) * weather
            px += d * ca
            py += d * sa
        pts.append((px, py, pz))
    return pts


# ---------------------------------------------------------------------------
# Sculpted vertex color (baked anatomical & architectural AO + desert patina)
# ---------------------------------------------------------------------------

def _make_colossus_color_fn(cx: float, seed: float):
    def col_fn(p: Tuple[float, float, float]) -> Tuple[float, float, float]:
        x, y, z = p
        dx = abs(x - cx)
        # Base warm monolithic sandstone multiplier (~0.94..1.04)
        grain = _fbm3(x * 3.1, y * 2.8, z * 3.1, seed + 5.0) * 0.045
        ao = 0.0

        # Plinth ground contact AO
        if y < -0.92:
            ao += max(0.0, (-0.92 - y) / 0.28) * 0.24

        # Recessed throne side panel AO
        if -0.88 < y < 0.20 and 0.36 < dx < 0.50 and 0.45 < z < 1.38:
            ao += 0.16

        # Deep leg-gap & under-knee shadow
        if -0.86 < y < 0.22 and dx < 0.11 and z > 1.25:
            ao += (1.0 - dx / 0.11) * 0.32
        if -0.14 < y < 0.12 and dx < 0.38 and 1.26 < z < 1.62:
            ao += 0.20

        # Waist / lap crease AO
        if 0.24 < y < 0.46 and dx < 0.44 and z > 0.92:
            ao += max(0.0, 1.0 - abs(y - 0.35) / 0.11) * 0.20

        # Under-arm & torso flank recess
        if 0.34 < y < 1.10 and 0.32 < dx < 0.48 and 0.72 < z < 1.10:
            ao += 0.18

        # Under-chin / neck shadow
        if 1.24 < y < 1.44 and dx < 0.20 and z > 0.86:
            ao += 0.24

        # Orbital eye-socket & brow undercut AO
        if 1.56 < y < 1.72 and 0.04 < dx < 0.15 and z > 1.08:
            ao += 0.20

        # Back-pillar recess behind shoulders & crown
        if z < 0.60 and y > -0.85:
            ao += 0.14

        # Crown-base junction AO
        if 1.82 < y < 1.98 and dx < 0.34 and 0.68 < z < 0.96:
            ao += 0.18

        ao = min(0.54, ao)

        # Sunlit warm top-facing highlights on shoulders, knees, head crown & sun rays
        sun_lift = 0.0
        if y > 1.92:
            sun_lift += min(0.12, (y - 1.92) * 0.22)
        if 0.24 < y < 0.42 and z > 1.38:
            sun_lift += 0.06
        if 1.12 < y < 1.32 and dx > 0.24:
            sun_lift += 0.05

        # Subtle wind-blown desert dust warming on plinth & lap shelves
        dust = 0.0
        if -1.04 < y < -0.86:
            dust = 0.05
        elif 0.28 < y < 0.40 and z > 1.18:
            dust = 0.04

        shade = max(0.38, min(1.12, (0.96 - ao + sun_lift + grain)))
        r = min(1.0, max(0.28, shade * (1.02 + dust * 0.9)))
        g = min(1.0, max(0.26, shade * (0.98 + dust * 0.5)))
        b = min(1.0, max(0.22, shade * (0.93 - ao * 0.08)))
        return (r, g, b)

    return col_fn


# ---------------------------------------------------------------------------
# Build one complete seated pharaonic guardian colossus
# ---------------------------------------------------------------------------

def build_colossus(mb: MeshBuilder, cx: float, side_sign: float, seed: float) -> None:
    col_fn = _make_colossus_color_fn(cx, seed)

    # 1. Stepped monumental throne plinth (y = -1.20..-0.92, z = 0.27..2.12)
    mb.add_box(cx, -1.13, 1.19, 1.16, 0.14, 1.86, col_fn, weather=0.010, seed=seed + 1.0, taper_top=0.98)
    mb.add_box(cx, -0.99, 1.18, 1.06, 0.14, 1.78, col_fn, weather=0.009, seed=seed + 2.0, taper_top=0.98)

    # 2. Massive carved Egyptian throne block (y = -0.92..+0.24, z = 0.27..1.46)
    mb.add_box(cx, -0.34, 0.86, 0.94, 1.16, 1.18, col_fn, weather=0.008, seed=seed + 3.0)
    # Carved seat cornice lip
    mb.add_box(cx, 0.23, 0.88, 1.00, 0.07, 1.24, col_fn, weather=0.005, seed=seed + 4.0)
    # Raised architectural frame rails forming recessed throne side panels (both sides)
    for ps in (-1.0, 1.0):
        px = cx + ps * 0.48
        mb.add_box(px, -0.34, 1.40, 0.07, 1.08, 0.10, col_fn, weather=0.005, seed=seed + 5.0 + ps)
        mb.add_box(px, -0.34, 0.36, 0.07, 1.08, 0.10, col_fn, weather=0.005, seed=seed + 6.0 + ps)
        mb.add_box(px, 0.15, 0.88, 0.07, 0.08, 1.12, col_fn, weather=0.005, seed=seed + 7.0 + ps)
        mb.add_box(px, -0.86, 0.88, 0.07, 0.08, 1.12, col_fn, weather=0.005, seed=seed + 8.0 + ps)
        # Carved vertical lotus-tie bar inside panel
        mb.add_box(px - ps * 0.01, -0.34, 0.88, 0.04, 0.78, 0.07, col_fn, weather=0.004, seed=seed + 9.0 + ps)

    # 3. High royal back-pillar / stele anchored into tomb back wall (z = 0.27..0.58)
    mb.add_box(cx, 0.44, 0.43, 0.68, 2.72, 0.32, col_fn, weather=0.007, seed=seed + 10.0, taper_top=0.86)
    # Pyramidal cap at top of back-pillar
    mb.add_box(cx, 1.86, 0.43, 0.56, 0.14, 0.26, col_fn, weather=0.005, seed=seed + 11.0, taper_top=0.45)

    # 4. Colossal seated legs, shins, knees & 5-toed feet (left & right legs)
    for leg_s in (-1.0, 1.0):
        lx = cx + leg_s * 0.195

        # Horizontal seated thigh (z = 0.88..1.66)
        thigh_rings = []
        for k, (z, cy, rx, ry) in enumerate([
            (0.86, 0.17, 0.185, 0.165),
            (1.12, 0.18, 0.178, 0.162),
            (1.38, 0.175, 0.168, 0.155),
            (1.58, 0.165, 0.156, 0.148),
            (1.68, 0.145, 0.132, 0.132),
        ]):
            thigh_rings.append(_ring_z(lx, cy, z, rx, ry, seg=12, power=0.80, weather=0.005, seed=seed + 15.0 + leg_s + k))
        mb.add_loft(thigh_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

        # Vertical tapered shin (y = -0.84..+0.16)
        shin_rings = []
        for k, (y, cz, rx, rz) in enumerate([
            (-0.84, 1.60, 0.118, 0.115),
            (-0.62, 1.60, 0.125, 0.124),
            (-0.34, 1.61, 0.142, 0.140),
            (-0.04, 1.61, 0.148, 0.146),
            (0.14, 1.59, 0.144, 0.142),
        ]):
            shin_rings.append(_ring_y(lx, y, cz, rx, rz, seg=12, power=0.82, front_bulge=0.014, weather=0.004, seed=seed + 25.0 + leg_s + k))
        mb.add_loft(shin_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

        # Colossal stone foot resting flush on upper plinth (y = -0.92..-0.74, z = 1.54..1.98)
        mb.add_box(lx, -0.84, 1.74, 0.25, 0.16, 0.44, col_fn, weather=0.005, seed=seed + 32.0 + leg_s, taper_top=0.90)
        # 5 carved toes per foot (big toe toward centerline)
        for ti in range(5):
            # Inner toe (ti=0) closest to cx
            t_off = (-leg_s) * (0.095 - ti * 0.047)
            t_len = 0.115 - ti * 0.010
            t_w = 0.042 - ti * 0.003
            t_h = 0.072 - ti * 0.004
            mb.add_box(
                lx + t_off,
                -0.885 + t_h * 0.5,
                1.96 + t_len * 0.35,
                t_w,
                t_h,
                t_len,
                col_fn,
                weather=0.002,
                seed=seed + 35.0 + leg_s * 5 + ti,
                taper_top=0.85,
            )

    # 5. Royal pleated shendyt kilt, carved belt & hanging center apron tab
    kilt_rings = []
    for k, (y, cz, rx, rz) in enumerate([
        (0.02, 1.15, 0.39, 0.40),
        (0.18, 1.12, 0.385, 0.39),
        (0.32, 1.02, 0.37, 0.34),
        (0.43, 0.94, 0.35, 0.28),
    ]):
        def pleat_mod(px, py, pz, a, ca, sa):
            if sa > 0.15:
                pleat = math.sin(ca * 22.0) * 0.008 * sa
                pz += pleat
            return (px, py, pz)

        kilt_rings.append(_ring_y(cx, y, cz, rx, rz, seg=18, power=0.72, weather=0.004, seed=seed + 42.0 + k, mod_fn=pleat_mod))
    mb.add_loft(kilt_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

    # Bold royal belt & center buckle cartouche (y = 0.35..0.46)
    belt_rings = [
        _ring_y(cx, 0.34, 0.95, 0.375, 0.30, seg=16, power=0.72, weather=0.003, seed=seed + 48.0),
        _ring_y(cx, 0.45, 0.92, 0.365, 0.285, seg=16, power=0.72, weather=0.003, seed=seed + 49.0),
    ]
    mb.add_loft(belt_rings, col_fn, cap_bottom=True, cap_top=True, smooth=False)
    mb.add_box(cx, 0.40, 1.21, 0.15, 0.11, 0.06, col_fn, weather=0.002, seed=seed + 50.0)
    # Central trapezoidal pleated apron lappet hanging between knees
    mb.add_box(cx, 0.04, 1.56, 0.16, 0.56, 0.09, col_fn, weather=0.004, seed=seed + 51.0, taper_top=0.82)

    # 6. Monumental pharaonic seated torso, pectorals & 3-tier usekh broad collar
    torso_rings = []
    for k, (y, cz, rx, rz, fb) in enumerate([
        (0.42, 0.90, 0.34, 0.26, 0.012),
        (0.62, 0.89, 0.38, 0.275, 0.022),
        (0.84, 0.88, 0.47, 0.30, 0.048),  # bold lower pecs
        (1.04, 0.88, 0.56, 0.31, 0.052),  # full broad royal chest
        (1.18, 0.87, 0.53, 0.27, 0.028),  # smooth deltoid/clavicle slope
        (1.27, 0.86, 0.34, 0.22, 0.010),  # trapezius taper into neck
    ]):
        def chest_mod(px, py, pz, a, ca, sa, _k=k):
            if sa > 0.20 and _k in (2, 3):
                dx_n = abs(px - cx)
                pec = math.exp(-((dx_n - 0.19) ** 2) / 0.020) * 0.036 * sa
                sternum = -math.exp(-(dx_n ** 2) / 0.0045) * 0.018 * sa
                pz += pec + sternum
            return (px, py, pz)

        torso_rings.append(
            _ring_y(cx, y, cz, rx, rz, seg=18, power=0.74, front_bulge=fb, weather=0.004, seed=seed + 55.0 + k, mod_fn=chest_mod)
        )
    mb.add_loft(torso_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

    # Smooth 3-tier usekh broad collar draping over upper chest & collarbones (y = 1.07..1.25)
    for ti, (ty, rx, rz) in enumerate([(1.09, 0.43, 0.315), (1.16, 0.39, 0.295), (1.22, 0.33, 0.255)]):
        c_rings = [
            _ring_y(cx, ty - 0.024, 0.88, rx, rz, seg=16, power=0.78, weather=0.002, seed=seed + 65.0 + ti),
            _ring_y(cx, ty + 0.024, 0.88, rx * 0.96, rz * 0.96, seg=16, power=0.78, weather=0.002, seed=seed + 68.0 + ti),
        ]
        mb.add_loft(c_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

    # 7. Seated upper arms, elbows, forearms & palms-down sculpted hands on knees
    for arm_s in (-1.0, 1.0):
        # Upper arm descending from rounded deltoid (y = 1.18) to elbow (y = 0.38)
        uarm_rings = []
        for k, (y, ox, oz, rx, rz) in enumerate([
            (0.38, arm_s * 0.47, 0.92, 0.122, 0.122),
            (0.62, arm_s * 0.50, 0.91, 0.130, 0.130),
            (0.86, arm_s * 0.52, 0.90, 0.144, 0.140),
            (1.06, arm_s * 0.51, 0.89, 0.156, 0.148),
            (1.19, arm_s * 0.44, 0.88, 0.135, 0.130),
        ]):
            uarm_rings.append(_ring_y(cx + ox, y, oz, rx, rz, seg=12, power=0.84, weather=0.003, seed=seed + 72.0 + arm_s + k))
        mb.add_loft(uarm_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)
        # Smooth cylindrical carved upper-arm band (hugs arm cleanly)
        cuff_rings = [
            _ring_y(cx + arm_s * 0.51, 0.74, 0.905, 0.143, 0.141, seg=12, power=0.86, weather=0.002, seed=seed + 78.0 + arm_s),
            _ring_y(cx + arm_s * 0.515, 0.81, 0.903, 0.146, 0.144, seg=12, power=0.86, weather=0.002, seed=seed + 79.0 + arm_s),
        ]
        mb.add_loft(cuff_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

        # Horizontal forearm from elbow (z = 0.88) forward to wrist on knee (z = 1.49)
        farm_rings = []
        for k, (z, ox, cy, rx, ry) in enumerate([
            (0.88, arm_s * 0.47, 0.39, 0.118, 0.116),
            (1.08, arm_s * 0.39, 0.38, 0.110, 0.104),
            (1.30, arm_s * 0.29, 0.36, 0.098, 0.090),
            (1.48, arm_s * 0.22, 0.34, 0.086, 0.074),
        ]):
            farm_rings.append(_ring_z(cx + ox, cy, z, rx, ry, seg=12, power=0.84, weather=0.003, seed=seed + 82.0 + arm_s + k))
        mb.add_loft(farm_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)
        # Smooth cylindrical wrist bracelet
        w_rings = [
            _ring_z(cx + arm_s * 0.23, 0.343, 1.42, 0.096, 0.083, seg=12, power=0.86, weather=0.001, seed=seed + 88.0 + arm_s),
            _ring_z(cx + arm_s * 0.22, 0.340, 1.48, 0.094, 0.081, seg=12, power=0.86, weather=0.001, seed=seed + 89.0 + arm_s),
        ]
        mb.add_loft(w_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

        # Smoothly sculpted monumental stone hand resting flat across knee/thigh (z = 1.47..1.69)
        hx = cx + arm_s * 0.200
        hand_rings = [
            _ring_z(hx, 0.335, 1.47, 0.082, 0.052, seg=12, power=0.76, weather=0.002, seed=seed + 90.0 + arm_s),
            _ring_z(hx, 0.328, 1.56, 0.088, 0.044, seg=12, power=0.72, weather=0.002, seed=seed + 91.0 + arm_s),
            _ring_z(hx, 0.312, 1.64, 0.082, 0.034, seg=12, power=0.72, weather=0.002, seed=seed + 92.0 + arm_s),
            _ring_z(hx, 0.292, 1.69, 0.066, 0.022, seg=12, power=0.76, weather=0.002, seed=seed + 93.0 + arm_s),
        ]
        mb.add_loft(hand_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

    # 8. Neck, sculpted pharaonic head, bold facial planes & ceremonial false beard
    neck_rings = [
        _ring_y(cx, 1.24, 0.88, 0.19, 0.18, seg=12, power=0.85, weather=0.003, seed=seed + 100.0),
        _ring_y(cx, 1.42, 0.90, 0.165, 0.165, seg=12, power=0.85, weather=0.003, seed=seed + 101.0),
    ]
    mb.add_loft(neck_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

    # Monumental sculpted Egyptian face & skull (y = 1.38..1.88) with bold readable facial planes
    head_rings = []
    for k, (y, cz, rx, rz, fb) in enumerate([
        (1.38, 0.94, 0.118, 0.145, 0.028),  # strong chin
        (1.45, 0.95, 0.158, 0.182, 0.044),  # serene carved lips & jaw
        (1.52, 0.95, 0.186, 0.200, 0.048),  # philtrum & cheeks
        (1.58, 0.95, 0.198, 0.208, 0.050),  # nose base & high cheekbones
        (1.65, 0.94, 0.198, 0.206, 0.036),  # recessed almond eye sockets & nose bridge
        (1.72, 0.93, 0.198, 0.208, 0.052),  # bold projecting pharaonic brow ridge
        (1.80, 0.91, 0.188, 0.198, 0.024),  # forehead & nemes band
        (1.88, 0.88, 0.135, 0.150, 0.000),  # crown top
    ]):
        def face_mod(px, py, pz, a, ca, sa, _k=k):
            if sa > 0.30:
                dx_n = abs(px - cx)
                # Crisp straight aquiline nose bridge (k = 3, 4)
                if _k == 3:
                    pz += math.exp(-(dx_n ** 2) / 0.0014) * 0.068 * sa
                    pz += math.exp(-((dx_n - 0.105) ** 2) / 0.0024) * 0.028 * sa
                elif _k == 4:
                    pz += math.exp(-(dx_n ** 2) / 0.0012) * 0.056 * sa
                    # Deep-set almond eye sockets flanking nose bridge
                    pz -= math.exp(-((dx_n - 0.072) ** 2) / 0.0016) * 0.036 * sa
                # Bold sculpted royal lips (k = 1)
                elif _k == 1:
                    pz += math.exp(-(dx_n ** 2) / 0.0032) * 0.030 * sa
                # Projecting brow ridge (k = 5)
                elif _k == 5:
                    pz += math.exp(-(dx_n ** 2) / 0.026) * 0.028 * sa
            return (px, py, pz)

        head_rings.append(
            _ring_y(cx, y, cz, rx, rz, seg=20, power=0.82, front_bulge=fb, weather=0.002, seed=seed + 105.0 + k, mod_fn=face_mod)
        )
    mb.add_loft(head_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

    # Ceremonial braided royal false beard descending from chin to chest (y = 1.18..1.40)
    beard_rings = [
        _ring_y(cx, 1.18, 1.14, 0.032, 0.032, seg=10, power=0.72, weather=0.002, seed=seed + 114.0),
        _ring_y(cx, 1.29, 1.12, 0.036, 0.035, seg=10, power=0.72, weather=0.002, seed=seed + 115.0),
        _ring_y(cx, 1.40, 1.10, 0.040, 0.038, seg=10, power=0.72, weather=0.002, seed=seed + 116.0),
    ]
    mb.add_loft(beard_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

    # 9. Striped pharaonic nemes headdress, cobra uraeus & sculpted front lappets
    nemes_rings = []
    for k, (y, cz, rx, rz) in enumerate([
        (1.24, 0.78, 0.34, 0.18),
        (1.40, 0.80, 0.43, 0.21),
        (1.56, 0.81, 0.47, 0.22),  # widest flared nemes wings
        (1.72, 0.82, 0.41, 0.22),
        (1.83, 0.83, 0.31, 0.23),
        (1.93, 0.82, 0.22, 0.19),
    ]):
        def nemes_mod(px, py, pz, a, ca, sa, _k=k):
            stripe = math.sin(py * 44.0) * 0.006
            if sa > 0.15 and abs(px - cx) < 0.21 and _k < 4:
                pz = min(pz, 0.90)
            else:
                pz += stripe * 0.6
                px += math.copysign(stripe, px - cx)
            return (px, py, pz)

        nemes_rings.append(
            _ring_y(cx, y, cz, rx, rz, seg=18, power=0.68, weather=0.003, seed=seed + 120.0 + k, mod_fn=nemes_mod)
        )
    mb.add_loft(nemes_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

    # Curved nemes forehead fillet hugging the brow + sculpted cobra uraeus hood
    fillet_rings = [
        _ring_y(cx, 1.755, 0.92, 0.205, 0.222, seg=18, power=0.80, front_bulge=0.032, weather=0.001, seed=seed + 127.0),
        _ring_y(cx, 1.805, 0.91, 0.202, 0.218, seg=18, power=0.80, front_bulge=0.028, weather=0.001, seed=seed + 128.0),
    ]
    mb.add_loft(fillet_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)
    uraeus_rings = [
        _ring_y(cx, 1.77, 1.15, 0.026, 0.028, seg=10, power=0.85, weather=0.001, seed=seed + 129.0),
        _ring_y(cx, 1.84, 1.16, 0.038, 0.030, seg=10, power=0.85, weather=0.001, seed=seed + 130.0),
        _ring_y(cx, 1.91, 1.13, 0.018, 0.022, seg=10, power=0.85, weather=0.001, seed=seed + 131.0),
    ]
    mb.add_loft(uraeus_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

    # Two smooth tapered pleated nemes front lappets flowing seamlessly from head onto collarbones
    for ls in (-1.0, 1.0):
        lap_rings = [
            _ring_y(cx + ls * 0.26, 1.04, 1.16, 0.072, 0.036, seg=10, power=0.68, weather=0.002, seed=seed + 132.0 + ls),
            _ring_y(cx + ls * 0.25, 1.22, 1.12, 0.080, 0.048, seg=10, power=0.68, weather=0.002, seed=seed + 133.0 + ls),
            _ring_y(cx + ls * 0.26, 1.40, 1.02, 0.088, 0.062, seg=10, power=0.68, weather=0.002, seed=seed + 134.0 + ls),
            _ring_y(cx + ls * 0.29, 1.54, 0.92, 0.095, 0.072, seg=10, power=0.68, weather=0.002, seed=seed + 135.0 + ls),
        ]
        mb.add_loft(lap_rings, col_fn, cap_bottom=True, cap_top=True, smooth=True)

    # 10. Iconic radiant sun-burst crown (solar disc + 9 sculpted 3D rays up to y = 2.43)
    crown_cy = 1.98
    crown_cz = 0.80
    # Thick beveled central solar disc
    disc_rings = []
    for k, (dz, rad) in enumerate([
        (-0.070, 0.21),
        (-0.048, 0.26),
        (0.048, 0.26),
        (0.070, 0.21),
    ]):
        disc_rings.append(_ring_z(cx, crown_cy, crown_cz + dz, rad, rad, seg=16, power=1.0, weather=0.003, seed=seed + 140.0 + k))
    mb.add_loft(disc_rings, col_fn, cap_bottom=True, cap_top=True, smooth=False)

    # 9 monumental sculpted sun-rays fanning across -78°..+78° up to y = +2.43
    n_rays = 9
    for ri in range(n_rays):
        ang = math.radians(-78.0 + ri * (156.0 / (n_rays - 1)))
        # Ray direction in XY plane (0 deg = straight up +Y)
        ux, uy = math.sin(ang), math.cos(ang)
        px_dir, py_dir = -uy, ux  # perpendicular in XY
        r_inner = 0.22
        r_outer = 0.455 if ri in (3, 4, 5) else (0.50 if ri in (2, 6) else 0.56)
        # Ensure vertical center ray reaches y = 2.43 exactly
        if ri == 4:
            r_outer = 0.45
        w_base = 0.056
        w_tip = 0.015
        z_half_base = 0.044
        z_half_tip = 0.018

        bx = cx + ux * r_inner
        by = crown_cy + uy * r_inner
        tx = cx + ux * r_outer
        ty = crown_cy + uy * r_outer

        # 4 base verts + 4 tip verts forming a crisp faceted 3D tapered ray prism
        b0 = (bx - px_dir * w_base, by - py_dir * w_base, crown_cz - z_half_base)
        b1 = (bx + px_dir * w_base, by + py_dir * w_base, crown_cz - z_half_base)
        b2 = (bx + px_dir * w_base, by + py_dir * w_base, crown_cz + z_half_base)
        b3 = (bx - px_dir * w_base, by - py_dir * w_base, crown_cz + z_half_base)

        t0 = (tx - px_dir * w_tip, ty - py_dir * w_tip, crown_cz - z_half_tip)
        t1 = (tx + px_dir * w_tip, ty + py_dir * w_tip, crown_cz - z_half_tip)
        t2 = (tx + px_dir * w_tip, ty + py_dir * w_tip, crown_cz + z_half_tip)
        t3 = (tx - px_dir * w_tip, ty - py_dir * w_tip, crown_cz + z_half_tip)

        mid = ((bx + tx) * 0.5, (by + ty) * 0.5, crown_cz)
        for q0, q1, q2, q3 in [
            (b3, b2, t2, t3),  # front +Z
            (b1, b0, t0, t1),  # back -Z
            (b2, b1, t1, t2),  # side +
            (b0, b3, t3, t0),  # side -
            (t0, t1, t2, t3),  # tip cap
        ]:
            fc = (
                (q0[0] + q1[0] + q2[0] + q3[0]) * 0.25 - mid[0],
                (q0[1] + q1[1] + q2[1] + q3[1]) * 0.25 - mid[1],
                (q0[2] + q1[2] + q2[2] + q3[2]) * 0.25 - mid[2],
            )
            mb.add_quad_outward(q0, q1, q2, q3, fc, col_fn)


# ---------------------------------------------------------------------------
# Tileable 256x256 carved warm-sandstone PBR maps (calibrated to front_albedo)
# ---------------------------------------------------------------------------

def _tile_noise(res: int, freq: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    grid = rng.random((freq, freq), dtype=np.float32)
    y = np.linspace(0, freq, res, endpoint=False)
    x = np.linspace(0, freq, res, endpoint=False)
    yi = np.floor(y).astype(np.int32)
    xi = np.floor(x).astype(np.int32)
    yf = (y - yi)[:, None]
    xf = (x - xi)[None, :]
    # Quintic smoothstep
    yf = yf * yf * yf * (yf * (yf * 6 - 15) + 10)
    xf = xf * xf * xf * (xf * (xf * 6 - 15) + 10)
    y0 = yi[:, None] % freq
    y1 = (yi[:, None] + 1) % freq
    x0 = xi[None, :] % freq
    x1 = (xi[None, :] + 1) % freq
    v00 = grid[y0, x0]
    v10 = grid[y0, x1]
    v01 = grid[y1, x0]
    v11 = grid[y1, x1]
    return (v00 * (1 - xf) + v10 * xf) * (1 - yf) + (v01 * (1 - xf) + v11 * xf) * yf


def generate_pbr_maps(out_dir: Path, res: int = 256) -> List[Path]:
    # Multi-octave carved sandstone grain + subtle chisel & bedding micro-pitting
    n1 = _tile_noise(res, 6, 4101)
    n2 = _tile_noise(res, 14, 4102)
    n3 = _tile_noise(res, 32, 4103)
    n4 = _tile_noise(res, 64, 4104)

    yy = np.linspace(0, 2 * math.pi, res, endpoint=False)[:, None]
    xx = np.linspace(0, 2 * math.pi, res, endpoint=False)[None, :]
    # Subtle horizontal sedimentary sandstone bedding + diagonal chisel strokes
    bed = 0.5 + 0.5 * np.sin(yy * 5.0 + n1 * 3.2)
    chisel = 0.5 + 0.5 * np.sin(xx * 18.0 + yy * 10.0 + n3 * 4.5)
    pits = np.clip((n3 * 0.6 + n4 * 0.4 - 0.64) * 3.8, 0.0, 1.0)

    height = np.clip(
        0.48 + (n1 - 0.5) * 0.24 + (n2 - 0.5) * 0.18 + (n3 - 0.5) * 0.12 + (bed - 0.5) * 0.08 + (chisel - 0.5) * 0.05 - pits * 0.22,
        0.0,
        1.0,
    )

    # Albedo calibrated to front_albedo.png warm sandstone patch ([202, 167, 130])
    tone = 0.90 + height * 0.18 - pits * 0.12
    r = np.clip(202.0 * tone + (n2 - 0.5) * 10.0, 0, 255).astype(np.uint8)
    g = np.clip(167.0 * tone + (n2 - 0.5) * 8.0, 0, 255).astype(np.uint8)
    b = np.clip(130.0 * tone + (n1 - 0.5) * 6.0, 0, 255).astype(np.uint8)
    albedo_img = Image.fromarray(np.stack([r, g, b], axis=-1), mode="RGB").quantize(
        colors=192, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    albedo_path = out_dir / "seated_colossi_albedo.png"
    albedo_img.save(albedo_path, optimize=True)

    # Tangent-space normal map from height field (wrap-safe finite differences)
    dhdx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 2.4
    dhdy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 2.4
    nx = -dhdx
    ny = -dhdy
    nz = np.ones_like(height)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    nr = np.clip((nx * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    ng = np.clip((ny * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    nb = np.clip((nz * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    normal_img = Image.fromarray(np.stack([nr, ng, nb], axis=-1), mode="RGB").quantize(
        colors=192, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    normal_path = out_dir / "seated_colossi_normal.png"
    normal_img.save(normal_path, optimize=True)

    # ORM map: R = AO, G = Roughness (matte weathered sandstone 0.86..0.96), B = Metallic (0)
    ao = np.clip((0.86 + height * 0.14 - pits * 0.24) * 255.0, 140, 255).astype(np.uint8)
    rough = np.clip((0.87 + (1.0 - height) * 0.08 + pits * 0.05) * 255.0, 210, 250).astype(np.uint8)
    metal = np.zeros((res, res), dtype=np.uint8)
    orm_img = Image.fromarray(np.stack([ao, rough, metal], axis=-1), mode="RGB").quantize(
        colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    orm_path = out_dir / "seated_colossi_orm.png"
    orm_img.save(orm_path, optimize=True)

    return [albedo_path, normal_path, orm_path]


# ---------------------------------------------------------------------------
# Compact GLB 2.0 writer (UINT16 indices when <= 65535 verts, FLOAT32 attrs)
# ---------------------------------------------------------------------------

def write_glb(mb: MeshBuilder, out_path: Path, node_name: str = "front_colossi_hero") -> None:
    pos = np.asarray(mb.positions, dtype=np.float32)
    nrm = np.asarray(mb.normals, dtype=np.float32)
    uv = np.asarray(mb.uvs, dtype=np.float32)
    col_f = np.clip(np.asarray(mb.colors, dtype=np.float32), 0.0, 1.0)
    col = np.concatenate(
        [np.round(col_f * 255.0).astype(np.uint8), np.full((len(col_f), 1), 255, dtype=np.uint8)],
        axis=1,
    )
    n_verts = len(pos)
    idx_dtype = np.uint16 if n_verts <= 65535 else np.uint32
    idx_comp = 5123 if idx_dtype is np.uint16 else 5125
    idx = np.asarray(mb.indices, dtype=idx_dtype)

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    chunks = [pad4(pos.tobytes()), pad4(nrm.tobytes()), pad4(uv.tobytes()), pad4(col.tobytes()), pad4(idx.tobytes())]
    offsets = []
    cur = 0
    for ch in chunks:
        offsets.append(cur)
        cur += len(ch)
    bin_blob = b"".join(chunks)

    pmin = pos.min(axis=0).tolist()
    pmax = pos.max(axis=0).tolist()

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/blender/front/build_seated_colossi.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": node_name, "mesh": 0}],
        "materials": [
            {
                "name": "front_colossi_sandstone",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.92,
                },
            }
        ],
        "meshes": [
            {
                "name": node_name,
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
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": len(pos.tobytes()), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": len(nrm.tobytes()), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": len(uv.tobytes()), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": len(col.tobytes()), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[4], "byteLength": len(idx.tobytes()), "target": 34963},
        ],
        "accessors": [
            {"bufferView": 0, "componentType": 5126, "count": n_verts, "type": "VEC3", "min": pmin, "max": pmax},
            {"bufferView": 1, "componentType": 5126, "count": n_verts, "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": n_verts, "type": "VEC2"},
            {"bufferView": 3, "componentType": 5121, "normalized": True, "count": n_verts, "type": "VEC4"},
            {"bufferView": 4, "componentType": idx_comp, "count": len(idx), "type": "SCALAR"},
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    with open(out_path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total_len))
        f.write(struct.pack("<I4s", len(json_bytes), b"JSON"))
        f.write(json_bytes)
        f.write(struct.pack("<I4s", len(bin_blob), b"BIN\x00"))
        f.write(bin_blob)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-dir", type=Path, default=Path("public/assets/front"))
    args = ap.parse_args()
    out_dir: Path = args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)

    mb = MeshBuilder()
    build_colossus(mb, cx=-1.40, side_sign=-1.0, seed=11.0)
    build_colossus(mb, cx=+1.40, side_sign=+1.0, seed=29.0)

    glb_path = out_dir / "seated_colossi.glb"
    write_glb(mb, glb_path, node_name="front_colossi_hero")
    maps = generate_pbr_maps(out_dir, res=256)

    total = 0
    print(f"Verts: {len(mb.positions):,}  Tris: {len(mb.indices) // 3:,}")
    for p in [glb_path, *maps]:
        sz = p.stat().st_size
        total += sz
        sha = hashlib.sha256(p.read_bytes()).hexdigest()
        print(f"  {p.name:30s} {sz:8d} B  sha256={sha}")
    print(f"Total bytes: {total:,} B")


if __name__ == "__main__":
    main()
