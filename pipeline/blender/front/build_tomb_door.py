#!/usr/bin/env python3
"""
Rule 56 procedural builder for the Tomb Front sliding door slab & round solar
socket ring (`front.tomb-door-slab-with-its-round-socket-ring`).

Generates:
  - public/assets/front/tomb_door_slab.glb
  - public/assets/front/tomb_door_albedo.png   (512x512 offline script-synthesised)
  - public/assets/front/tomb_door_normal.png   (512x512 offline script-synthesised)
  - public/assets/front/tomb_door_orm.png      (512x512 offline script-synthesised)

Local geometry bounds match `front_door_slab_hero`:
  x in [-0.67, +0.67], y in [-2.06, +1.90], z in [-0.17, +0.195]
Node translation: [0, 1.60, 0.15] (y driven dynamically by entrySlab.position.y).
Round solar-seal socket ring centered at local (0, -0.60) -> world y = 1.00 closed.

Deterministic, zero external 3D-engine dependencies (Python 3 + NumPy + Pillow).
Usage:
  python3 pipeline/blender/front/build_tomb_door.py --out-dir public/assets/front
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import struct
from pathlib import Path
from typing import List, Tuple

import numpy as np
from PIL import Image


def _fbm3(x: float, y: float, z: float, seed: float) -> float:
    v = 0.0
    amp = 0.5
    freq = 1.0
    for o in range(3):
        s = seed + o * 5.73
        v += amp * (
            math.sin(x * freq * 3.9 + y * freq * 2.7 + s)
            * math.cos(y * freq * 4.3 - z * freq * 2.1 + s * 1.4)
        )
        freq *= 2.09
        amp *= 0.47
    return v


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
    def _box_uv(p: Tuple[float, float, float], n: Tuple[float, float, float], scale: float = 0.52) -> Tuple[float, float]:
        ax, ay, az = abs(n[0]), abs(n[1]), abs(n[2])
        if ay >= ax and ay >= az:
            return (p[0] * scale, p[2] * scale)
        if ax >= az:
            return (p[2] * scale, p[1] * scale)
        return (p[0] * scale, p[1] * scale)

    def add_quad_outward(
        self,
        p0: Tuple[float, float, float],
        p1: Tuple[float, float, float],
        p2: Tuple[float, float, float],
        p3: Tuple[float, float, float],
        outward_hint: Tuple[float, float, float],
        col_fn,
        uv_scale: float = 0.52,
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

    def add_quad_smooth(
        self,
        p0: Tuple[float, float, float],
        p1: Tuple[float, float, float],
        p2: Tuple[float, float, float],
        p3: Tuple[float, float, float],
        n0: Tuple[float, float, float],
        n1: Tuple[float, float, float],
        n2: Tuple[float, float, float],
        n3: Tuple[float, float, float],
        outward_hint: Tuple[float, float, float],
        col_fn,
        uv_scale: float = 0.52,
    ) -> None:
        ex, ey, ez = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        fx, fy, fz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
        nx = ey * fz - ez * fy
        ny = ez * fx - ex * fz
        nz = ex * fy - ey * fx
        if nx * outward_hint[0] + ny * outward_hint[1] + nz * outward_hint[2] < 0.0:
            p1, p3 = p3, p1
            n1, n3 = n3, n1
        i0 = self._add_vertex(p0, n0, self._box_uv(p0, n0, uv_scale), col_fn(p0))
        i1 = self._add_vertex(p1, n1, self._box_uv(p1, n1, uv_scale), col_fn(p1))
        i2 = self._add_vertex(p2, n2, self._box_uv(p2, n2, uv_scale), col_fn(p2))
        i3 = self._add_vertex(p3, n3, self._box_uv(p3, n3, uv_scale), col_fn(p3))
        self.indices.extend((i0, i1, i2, i0, i2, i3))

    def add_annular_ring(
        self,
        cx: float,
        cy: float,
        r_in: float,
        r_out: float,
        z_back: float,
        z_front: float,
        bevel: float,
        seg: int,
        col_fn,
    ) -> None:
        """Add a chamfered 3D circular carved sandstone ring with smooth radial normals."""
        b_out = min(bevel, (r_out - r_in) * 0.35, (z_front - z_back) * 0.45)
        b_in = min(bevel * 0.85, (r_out - r_in) * 0.35, (z_front - z_back) * 0.45)
        prof = [
            (r_out, z_back),
            (r_out, z_front - b_out),
            (r_out - b_out, z_front),
            (r_in + b_in, z_front),
            (r_in, z_front - b_in),
            (r_in, z_back),
        ]
        r_mid = 0.5 * (r_in + r_out)
        z_mid = 0.5 * (z_back + z_front)
        n_p = len(prof)
        for k in range(n_p - 1):
            ra, za = prof[k]
            rb, zb = prof[k + 1]
            dr = rb - ra
            dz = zb - za
            seg_len = math.hypot(dr, dz)
            if seg_len < 1e-9:
                continue
            # Outward normal in (r, z) profile plane, oriented away from (r_mid, z_mid)
            nr, nz = dz / seg_len, -dr / seg_len
            rm = 0.5 * (ra + rb)
            zm = 0.5 * (za + zb)
            if nr * (rm - r_mid) + nz * (zm - z_mid) < 0.0:
                nr, nz = -nr, -nz

            # Share vertices around the circumference for this chamfer band (smooth radial shading)
            ring_a: List[int] = []
            ring_b: List[int] = []
            for i in range(seg):
                ang = 2.0 * math.pi * i / seg
                ca, sa = math.cos(ang), math.sin(ang)
                n_v = (nr * ca, nr * sa, nz)
                pa = (cx + ra * ca, cy + ra * sa, za)
                pb = (cx + rb * ca, cy + rb * sa, zb)
                ring_a.append(self._add_vertex(pa, n_v, self._box_uv(pa, n_v), col_fn(pa)))
                ring_b.append(self._add_vertex(pb, n_v, self._box_uv(pb, n_v), col_fn(pb)))

            for i in range(seg):
                i_next = (i + 1) % seg
                ia0, ia1 = ring_a[i], ring_a[i_next]
                ib1, ib0 = ring_b[i_next], ring_b[i]
                p0 = self.positions[ia0]
                p1 = self.positions[ia1]
                p2 = self.positions[ib1]
                ex, ey, ez = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
                fx, fy, fz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
                cnx = ey * fz - ez * fy
                cny = ez * fx - ex * fz
                cnz = ex * fy - ey * fx
                am = 2.0 * math.pi * (i + 0.5) / seg
                hint = (nr * math.cos(am), nr * math.sin(am), nz)
                if cnx * hint[0] + cny * hint[1] + cnz * hint[2] < 0.0:
                    self.indices.extend((ia0, ib0, ib1, ia0, ib1, ia1))
                else:
                    self.indices.extend((ia0, ia1, ib1, ia0, ib1, ib0))


def _make_door_color_fn():
    wheel_cy = -0.60

    def col_fn(p: Tuple[float, float, float]) -> Tuple[float, float, float]:
        x, y, z = p
        r = math.hypot(x, y - wheel_cy)
        grain = _fbm3(x * 3.1, y * 2.5, z * 3.8, 17.0) * 0.032
        strata = math.sin(y * 7.5 + _fbm3(x * 1.4, y * 1.1, 0.0, 9.0) * 1.8) * 0.018
        ao = 0.0
        lift = 0.0

        # Subtle portal jamb edge shadow along left & right edges (|x| > 0.54)
        if abs(x) > 0.54:
            ao += min(1.0, (abs(x) - 0.54) / 0.13) * 0.16

        # Upper lintel soffit overhang shadow at top of door (y > 1.38)
        if y > 1.38:
            ao += min(1.0, (y - 1.38) / 0.52) * 0.22

        # Lower sand-drift threshold contact darkening (y < -1.32)
        if y < -1.32:
            ao += min(1.0, (-1.32 - y) / 0.74) * 0.24

        # Delicate twin-leaf vertical center seam AO (outside the solar medallion)
        if r > 0.43 and abs(x) < 0.032 and z > 0.12:
            ao += (1.0 - abs(x) / 0.032) * 0.05

        # Subtle shallow outer border reveal groove (|x| ~ 0.56)
        if abs(abs(x) - 0.565) < 0.025 and -1.60 < y < 1.68 and z > 0.13:
            ao += (1.0 - abs(abs(x) - 0.565) / 0.025) * 0.07

        # Carved round solar-seal socket ring & 16 wedge rays relief AO
        if r < 0.44 and z > 0.10:
            if r < 0.134:
                # Deep circular key-socket recess
                depth_t = max(0.0, min(1.0, (0.145 - z) / 0.032))
                ao += 0.28 + depth_t * 0.16
            else:
                relief = max(0.0, min(1.0, (z - 0.146) / 0.044))
                ao += (1.0 - relief) * 0.24
                lift += relief * 0.07

        ao = min(0.54, ao)
        shade = max(0.42, min(1.08, 0.99 - ao + lift + grain + strata))
        # Warm golden-ochre sandstone tint matching tomb_facade_albedo
        return (
            min(1.0, max(0.32, shade * 1.02)),
            min(1.0, max(0.28, shade * 0.98)),
            min(1.0, max(0.22, shade * 0.93 - ao * 0.06)),
        )

    return col_fn


def _slab_front_z(x: float, y: float) -> float:
    wheel_cy = -0.60
    r = math.hypot(x, y - wheel_cy)
    z = 0.150

    # Organic weathered sandstone bedding & subtle chisel undulations
    z += _fbm3(x * 2.2, y * 1.6, 0.3, 41.0) * 0.0038
    z += math.sin(y * 6.8 + _fbm3(x * 1.2, y * 0.9, 0.0, 11.0) * 1.4) * 0.0016

    # Gentle portal-edge chamfer along left/right jambs and top lintel
    if abs(x) > 0.625:
        t = min(1.0, (abs(x) - 0.625) / 0.045)
        z -= t * t * 0.009
    if y > 1.82:
        t = min(1.0, (y - 1.82) / 0.08)
        z -= t * t * 0.008

    # Faint carved vertical center twin-leaf groove outside the medallion (gentle so smooth normals stay clean)
    if r > 0.43 and abs(x) < 0.022:
        t = 1.0 - abs(x) / 0.022
        z -= t * t * 0.0020

    # Faint carved recessed perimeter hairline frame (subtle, never protruding)
    if r > 0.45 and -1.65 < y < 1.70:
        dx = abs(abs(x) - 0.565)
        if dx < 0.022:
            t = 1.0 - dx / 0.022
            z -= t * t * 0.0035

    # Slightly dish the stone behind the solar medallion so the socket seats cleanly
    if r < 0.42:
        t = max(0.0, 1.0 - r / 0.42)
        z -= t * 0.004

    return z


def build_monolithic_slab(mb: MeshBuilder, col_fn) -> None:
    """Build a subdivided, organically weathered monolithic sandstone door slab."""
    x_min, x_max = -0.67, 0.67
    y_min, y_max = -2.06, 1.90
    z_back = -0.17

    nx, ny = 16, 36
    xs = [x_min + (x_max - x_min) * i / nx for i in range(nx + 1)]
    ys = [y_min + (y_max - y_min) * j / ny for j in range(ny + 1)]

    # Precompute front face grid with shared vertices and smooth normals (+Z)
    grid = [[(xs[i], ys[j], _slab_front_z(xs[i], ys[j])) for i in range(nx + 1)] for j in range(ny + 1)]
    eps = 0.006
    front_idx: List[List[int]] = []
    for j in range(ny + 1):
        row: List[int] = []
        for i in range(nx + 1):
            p = grid[j][i]
            x, y = p[0], p[1]
            dzdx = (_slab_front_z(min(x_max, x + eps), y) - _slab_front_z(max(x_min, x - eps), y)) / max(
                1e-6, min(x_max, x + eps) - max(x_min, x - eps)
            )
            dzdy = (_slab_front_z(x, min(y_max, y + eps)) - _slab_front_z(x, max(y_min, y - eps))) / max(
                1e-6, min(y_max, y + eps) - max(y_min, y - eps)
            )
            ln = math.sqrt(dzdx * dzdx + dzdy * dzdy + 1.0)
            n = (-dzdx / ln, -dzdy / ln, 1.0 / ln)
            row.append(mb._add_vertex(p, n, mb._box_uv(p, n), col_fn(p)))
        front_idx.append(row)

    for j in range(ny):
        for i in range(nx):
            i0 = front_idx[j][i]
            i1 = front_idx[j][i + 1]
            i2 = front_idx[j + 1][i + 1]
            i3 = front_idx[j + 1][i]
            mb.indices.extend((i0, i1, i2, i0, i2, i3))

    # Back face (-Z)
    mb.add_quad_outward(
        (x_max, y_min, z_back),
        (x_min, y_min, z_back),
        (x_min, y_max, z_back),
        (x_max, y_max, z_back),
        (0.0, 0.0, -1.0),
        col_fn,
    )

    # Left (-X) and right (+X) side returns stitched to the front edge
    for j in range(ny):
        # Left edge (i = 0)
        p0 = (x_min, ys[j], z_back)
        p1 = grid[j][0]
        p2 = grid[j + 1][0]
        p3 = (x_min, ys[j + 1], z_back)
        mb.add_quad_outward(p0, p1, p2, p3, (-1.0, 0.0, 0.0), col_fn)

        # Right edge (i = nx)
        q0 = grid[j][nx]
        q1 = (x_max, ys[j], z_back)
        q2 = (x_max, ys[j + 1], z_back)
        q3 = grid[j + 1][nx]
        mb.add_quad_outward(q0, q1, q2, q3, (1.0, 0.0, 0.0), col_fn)

    # Top (+Y) and bottom (-Y) returns stitched to the front edge
    for i in range(nx):
        # Top edge (j = ny)
        t0 = grid[ny][i]
        t1 = grid[ny][i + 1]
        t2 = (xs[i + 1], y_max, z_back)
        t3 = (xs[i], y_max, z_back)
        mb.add_quad_outward(t0, t1, t2, t3, (0.0, 1.0, 0.0), col_fn)

        # Bottom edge (j = 0)
        b0 = (xs[i], y_min, z_back)
        b1 = (xs[i + 1], y_min, z_back)
        b2 = grid[0][i + 1]
        b3 = grid[0][i]
        mb.add_quad_outward(b0, b1, b2, b3, (0.0, -1.0, 0.0), col_fn)


def build_solar_medallion(mb: MeshBuilder, col_fn) -> None:
    """Build the carved sandstone round solar-seal socket ring & 16 wedge sun-rays."""
    wheel_cy = -0.60
    seg_ring = 48
    z_valley = 0.145
    z_socket = 0.114

    # 1. Outer chamfered sandstone ring (r = 0.340..0.422, z = 0.144..0.194)
    mb.add_annular_ring(0.0, wheel_cy, 0.340, 0.422, 0.144, 0.194, 0.017, seg_ring, col_fn)

    # 2. Inner chamfered key-socket collar ring (r = 0.132..0.180, z = 0.144..0.190)
    mb.add_annular_ring(0.0, wheel_cy, 0.132, 0.180, 0.144, 0.190, 0.013, seg_ring, col_fn)

    # 3. Recessed circular key-socket floor, inner wall, subtle seat ring, and ray valley backing
    for i in range(seg_ring):
        a0 = 2.0 * math.pi * i / seg_ring
        a1 = 2.0 * math.pi * ((i + 1) % seg_ring) / seg_ring
        c0, s0 = math.cos(a0), math.sin(a0)
        c1, s1 = math.cos(a1), math.sin(a1)
        cm, sm = math.cos(0.5 * (a0 + a1)), math.sin(0.5 * (a0 + a1))

        # Deep key-socket floor (r = 0.002..0.134 at z = z_socket)
        p0 = (0.002 * c0, wheel_cy + 0.002 * s0, z_socket)
        p1 = (0.134 * c0, wheel_cy + 0.134 * s0, z_socket)
        p2 = (0.134 * c1, wheel_cy + 0.134 * s1, z_socket)
        p3 = (0.002 * c1, wheel_cy + 0.002 * s1, z_socket)
        mb.add_quad_outward(p0, p1, p2, p3, (0.0, 0.0, 1.0), col_fn)

        # Recessed inner socket wall connecting z_socket up to inner collar base (smooth inward radial normals)
        w0 = (0.134 * c0, wheel_cy + 0.134 * s0, z_socket)
        w1 = (0.134 * c1, wheel_cy + 0.134 * s1, z_socket)
        w2 = (0.134 * c1, wheel_cy + 0.134 * s1, 0.146)
        w3 = (0.134 * c0, wheel_cy + 0.134 * s0, 0.146)
        n_w0 = (-c0, -s0, 0.0)
        n_w1 = (-c1, -s1, 0.0)
        mb.add_quad_smooth(w0, w1, w2, w3, n_w0, n_w1, n_w1, n_w0, (-cm, -sm, 0.0), col_fn)

        # Ray-channel valley backing between inner collar (0.175) and outer ring (0.345)
        q0 = (0.175 * c0, wheel_cy + 0.175 * s0, z_valley)
        q1 = (0.345 * c0, wheel_cy + 0.345 * s0, z_valley)
        q2 = (0.345 * c1, wheel_cy + 0.345 * s1, z_valley)
        q3 = (0.175 * c1, wheel_cy + 0.175 * s1, z_valley)
        mb.add_quad_outward(q0, q1, q2, q3, (0.0, 0.0, 1.0), col_fn)

    # Subtle concentric carved seat ring inside the deep socket recess
    mb.add_annular_ring(0.0, wheel_cy, 0.078, 0.098, z_socket, z_socket + 0.008, 0.003, 32, col_fn)

    # 4. 16 bold sculpted wedge-shaped carved sandstone sun-rays (SR2 02 Tomb Front)
    n_rays = 16
    for ri in range(n_rays):
        ang = 2.0 * math.pi * ri / n_rays
        ux, uy = math.cos(ang), math.sin(ang)
        px_dir, py_dir = -uy, ux

        # Wide carved bases at inner collar tapering to crisp triangular outer tips
        r0, r1 = 0.172, 0.346
        w0, w1 = 0.030, 0.011
        wt0, wt1 = 0.011, 0.003
        zb = z_valley
        zt = 0.189

        b0 = (r0 * ux - w0 * px_dir, wheel_cy + r0 * uy - w0 * py_dir, zb)
        b1 = (r0 * ux + w0 * px_dir, wheel_cy + r0 * uy + w0 * py_dir, zb)
        b2 = (r1 * ux + w1 * px_dir, wheel_cy + r1 * uy + w1 * py_dir, zb)
        b3 = (r1 * ux - w1 * px_dir, wheel_cy + r1 * uy - w1 * py_dir, zb)

        t0 = (r0 * ux - wt0 * px_dir, wheel_cy + r0 * uy - wt0 * py_dir, zt)
        t1 = (r0 * ux + wt0 * px_dir, wheel_cy + r0 * uy + wt0 * py_dir, zt)
        t2 = (r1 * ux + wt1 * px_dir, wheel_cy + r1 * uy + wt1 * py_dir, zt)
        t3 = (r1 * ux - wt1 * px_dir, wheel_cy + r1 * uy - wt1 * py_dir, zt)

        mid = (0.5 * (r0 + r1) * ux, wheel_cy + 0.5 * (r0 + r1) * uy, 0.5 * (zb + zt))
        for q0, q1, q2, q3 in [
            (t0, t1, t2, t3),  # chiseled front ridge crest
            (b1, b2, t2, t1),  # +perp beveled flank
            (b3, b0, t0, t3),  # -perp beveled flank
        ]:
            fc = (
                (q0[0] + q1[0] + q2[0] + q3[0]) * 0.25 - mid[0],
                (q0[1] + q1[1] + q2[1] + q3[1]) * 0.25 - mid[1],
                (q0[2] + q1[2] + q2[2] + q3[2]) * 0.25 - mid[2],
            )
            mb.add_quad_outward(q0, q1, q2, q3, fc, col_fn)


def build_tomb_door(mb: MeshBuilder) -> None:
    col_fn = _make_door_color_fn()
    build_monolithic_slab(mb, col_fn)
    build_solar_medallion(mb, col_fn)


# ---------------------------------------------------------------------------
# Offline script-synthesised 512x512 weathered golden sandstone PBR maps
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
    yf = yf * yf * yf * (yf * (yf * 6 - 15) + 10)
    xf = xf * xf * xf * (xf * (xf * 6 - 15) + 10)
    y0 = yi[:, None] % freq
    y1 = (yi[:, None] + 1) % freq
    x0 = xi[None, :] % freq
    x1 = (xi[None, :] + 1) % freq
    return (
        (grid[y0, x0] * (1 - xf) + grid[y0, x1] * xf) * (1 - yf)
        + (grid[y1, x0] * (1 - xf) + grid[y1, x1] * xf) * yf
    )


def generate_pbr_maps(out_dir: Path, res: int = 512) -> List[Path]:
    n1 = _tile_noise(res, 6, 5201)
    n2 = _tile_noise(res, 18, 5202)
    n3 = _tile_noise(res, 56, 5203)
    n4 = _tile_noise(res, 144, 5204)
    n5 = _tile_noise(res, 256, 5205)

    yy = np.linspace(0, 2 * math.pi, res, endpoint=False)[:, None]
    xx = np.linspace(0, 2 * math.pi, res, endpoint=False)[None, :]
    # Subtle horizontal sedimentary sandstone bedding + ancient fissures + fine sandstone grain
    bed = 0.5 + 0.5 * np.sin(yy * 5.0 + n1 * 2.4 + np.sin(yy * 13.0) * 0.30)
    chisel = 0.5 + 0.5 * np.sin(xx * 32.0 - yy * 11.0 + n3 * 2.8)
    pits = np.clip((n4 * 0.55 + n5 * 0.45 - 0.68) * 3.1, 0.0, 1.0)
    # Open-ended sandstone bedding joints + jagged stress fractures (zero closed contour loops)
    cracks = np.zeros((res, res), dtype=np.float32)
    y_norm = np.linspace(0.0, 1.0, res, endpoint=False, dtype=np.float32)[:, None]
    for y_pos, width, strength in ((0.22, 0.0055, 0.50), (0.58, 0.0060, 0.62), (0.84, 0.0050, 0.46)):
        warp = (n1 - 0.5) * 0.020 + (n2 - 0.5) * 0.008
        dy_j = np.abs(((y_norm + warp - y_pos + 0.5) % 1.0) - 0.5)
        seam_mask = np.clip((n1 * 0.6 + n2 * 0.4 - 0.25) * 2.0, 0.0, 1.0)
        cracks = np.maximum(cracks, np.exp(-((dy_j / width) ** 2)) * strength * seam_mask)
    rng_c = np.random.default_rng(5299)
    for _ in range(10):
        px = float(rng_c.uniform(0.0, 1.0))
        py = float(rng_c.uniform(0.0, 1.0))
        angle = float(rng_c.choice([0.0, 0.5 * math.pi, 0.30 * math.pi, -0.32 * math.pi]) + rng_c.uniform(-0.20, 0.20))
        length = float(rng_c.uniform(0.12, 0.34))
        steps = 18
        half_w = float(rng_c.uniform(1.1, 2.0))
        depth = float(rng_c.uniform(0.42, 0.78))
        for si in range(steps):
            t_s = si / max(1, steps - 1)
            taper = math.sin(t_s * math.pi) ** 0.7
            ang_j = angle + float(rng_c.uniform(-0.34, 0.34))
            nx_p = px + math.cos(ang_j) * (length / steps)
            ny_p = py + math.sin(ang_j) * (length / steps)
            n_sub = max(3, int(math.hypot(nx_p - px, ny_p - py) * res * 1.4))
            for k in range(n_sub):
                fk = k / max(1, n_sub - 1)
                cx_i = int((px + (nx_p - px) * fk) * res) % res
                cy_i = int((py + (ny_p - py) * fk) * res) % res
                r_px = int(math.ceil(half_w)) + 1
                for oy in range(-r_px, r_px + 1):
                    for ox in range(-r_px, r_px + 1):
                        d2 = (ox * ox + oy * oy) / (half_w * half_w)
                        if d2 < 2.2:
                            val = math.exp(-d2 * 1.35) * depth * taper
                            yy_i = (cy_i + oy) % res
                            xx_i = (cx_i + ox) % res
                            if val > cracks[yy_i, xx_i]:
                                cracks[yy_i, xx_i] = val
            px, py = nx_p, ny_p

    height = np.clip(
        0.54
        + (n1 - 0.5) * 0.16
        + (n2 - 0.5) * 0.13
        + (n3 - 0.5) * 0.11
        + (n4 - 0.5) * 0.08
        + (n5 - 0.5) * 0.05
        + (bed - 0.5) * 0.085
        + (chisel - 0.5) * 0.028
        - pits * 0.070
        - cracks * 0.22,
        0.0,
        1.0,
    )

    # Weathered carved sandstone harmonized with tomb_facade_albedo.png
    tone = 0.90 + height * 0.18 - pits * 0.06 - cracks * 0.25
    r = np.clip(206.0 * tone + (n2 - 0.5) * 10.0 + (n4 - 0.5) * 5.0 + (bed - 0.5) * 6.5, 0, 255).astype(np.uint8)
    g = np.clip(170.0 * tone + (n2 - 0.5) * 8.0 + (n4 - 0.5) * 4.0 + (bed - 0.5) * 4.8, 0, 255).astype(np.uint8)
    b = np.clip(134.0 * tone + (n1 - 0.5) * 6.5 + (n4 - 0.5) * 3.5, 0, 255).astype(np.uint8)
    albedo_path = out_dir / "tomb_door_albedo.png"
    Image.fromarray(np.stack([r, g, b], axis=-1), mode="RGB").quantize(
        colors=192, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    ).save(albedo_path, optimize=True)

    dhdx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 2.65
    dhdy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 2.65
    nx_n, ny_n, nz_n = -dhdx, -dhdy, np.ones_like(height)
    inv = 1.0 / np.sqrt(nx_n * nx_n + ny_n * ny_n + nz_n * nz_n)
    normal_path = out_dir / "tomb_door_normal.png"
    Image.fromarray(
        np.stack(
            [
                np.clip((nx_n * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8),
                np.clip((ny_n * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8),
                np.clip((nz_n * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8),
            ],
            axis=-1,
        ),
        mode="RGB",
    ).quantize(colors=192, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(normal_path, optimize=True)

    ao = np.clip((0.91 + height * 0.09 - pits * 0.10 - cracks * 0.32) * 255.0, 128, 255).astype(np.uint8)
    rough = np.clip((0.87 + (1.0 - height) * 0.08 + pits * 0.04 + cracks * 0.05) * 255.0, 214, 252).astype(np.uint8)
    metal = np.zeros((res, res), dtype=np.uint8)
    orm_path = out_dir / "tomb_door_orm.png"
    Image.fromarray(np.stack([ao, rough, metal], axis=-1), mode="RGB").quantize(
        colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    ).save(orm_path, optimize=True)

    return [albedo_path, normal_path, orm_path]


def write_glb(mb: MeshBuilder, out_path: Path, node_name: str = "front_door_slab_hero") -> None:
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

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/blender/front/build_tomb_door.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": node_name, "mesh": 0, "translation": [0.0, 1.6, 0.15]}],
        "materials": [
            {
                "name": "front_tomb_door_sandstone",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.90,
                },
            }
        ],
        "meshes": [
            {
                "name": node_name,
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2, "COLOR_0": 3},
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
            {"bufferView": 0, "componentType": 5126, "count": n_verts, "type": "VEC3", "min": pos.min(axis=0).tolist(), "max": pos.max(axis=0).tolist()},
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
    build_tomb_door(mb)

    glb_path = out_dir / "tomb_door_slab.glb"
    write_glb(mb, glb_path, node_name="front_door_slab_hero")
    maps = generate_pbr_maps(out_dir, res=512)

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
