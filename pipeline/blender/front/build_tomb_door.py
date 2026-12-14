#!/usr/bin/env python3
"""
Rule 56 procedural builder for the Tomb Front sliding door slab & round solar
socket ring (`front.tomb-door-slab-with-its-round-socket-ring`).

Generates:
  - public/assets/front/tomb_door_slab.glb
  - public/assets/front/tomb_door_albedo.png   (offline script-synthesised)
  - public/assets/front/tomb_door_normal.png   (offline script-synthesised)
  - public/assets/front/tomb_door_orm.png      (offline script-synthesised)

Local geometry bounds match `front_door_slab_hero` in tomb_front_hero.glb:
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
    def _box_uv(p: Tuple[float, float, float], n: Tuple[float, float, float], scale: float = 0.55) -> Tuple[float, float]:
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
        uv_scale: float = 0.55,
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
        weather: float = 0.004,
        seed: float = 1.0,
    ) -> None:
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        corners = []
        for dx, dy, dz in [
            (-hx, -hy, -hz), (+hx, -hy, -hz), (+hx, -hy, +hz), (-hx, -hy, +hz),
            (-hx, +hy, -hz), (+hx, +hy, -hz), (+hx, +hy, +hz), (-hx, +hy, +hz),
        ]:
            wx, wy, wz = cx + dx, cy + dy, cz + dz
            if weather > 0.0:
                d = _fbm3(wx * 1.9, wy * 1.9, wz * 1.9, seed) * weather
                wx += d * 0.6
                wy += d * 0.4
                wz += d * 0.5
            corners.append((wx, wy, wz))
        center = (cx, cy, cz)
        for a, b, d, e in [
            (3, 2, 6, 7), (1, 0, 4, 5), (2, 1, 5, 6), (0, 3, 7, 4), (7, 6, 5, 4), (0, 1, 2, 3),
        ]:
            p0, p1, p2, p3 = corners[a], corners[b], corners[d], corners[e]
            fc = (
                (p0[0] + p1[0] + p2[0] + p3[0]) * 0.25 - center[0],
                (p0[1] + p1[1] + p2[1] + p3[1]) * 0.25 - center[1],
                (p0[2] + p1[2] + p2[2] + p3[2]) * 0.25 - center[2],
            )
            self.add_quad_outward(p0, p1, p2, p3, fc, col_fn)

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
        """Add a crisp chamfered 3D circular stone ring (outer bevel, front face, inner bevel)."""
        # Profile points (r, z) going CCW around cross-section in RZ plane
        prof = [
            (r_out, z_back),
            (r_out, z_front - bevel),
            (r_out - bevel, z_front),
            (r_in + bevel, z_front),
            (r_in, z_front - bevel),
            (r_in, z_back),
        ]
        # Compute center of cross-section for outward normal hint
        r_mid = 0.5 * (r_in + r_out)
        z_mid = 0.5 * (z_back + z_front)
        n_p = len(prof)
        for i in range(seg):
            a0 = 2.0 * math.pi * i / seg
            a1 = 2.0 * math.pi * ((i + 1) % seg) / seg
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            am = 0.5 * (a0 + a1)
            cm, sm = math.cos(am), math.sin(am)
            for k in range(n_p - 1):
                ra, za = prof[k]
                rb, zb = prof[k + 1]
                p0 = (cx + ra * c0, cy + ra * s0, za)
                p1 = (cx + ra * c1, cy + ra * s1, za)
                p2 = (cx + rb * c1, cy + rb * s1, zb)
                p3 = (cx + rb * c0, cy + rb * s0, zb)
                rm = 0.5 * (ra + rb)
                zm = 0.5 * (za + zb)
                hint = ((rm - r_mid) * cm, (rm - r_mid) * sm, zm - z_mid)
                self.add_quad_outward(p0, p1, p2, p3, hint, col_fn)


def _make_door_color_fn():
    wheel_cy = -0.60

    def col_fn(p: Tuple[float, float, float]) -> Tuple[float, float, float]:
        x, y, z = p
        r = math.hypot(x, y - wheel_cy)
        grain = _fbm3(x * 3.4, y * 2.9, z * 4.0, 17.0) * 0.045
        ao = 0.0

        # Portal jamb edge shadow along left & right door edges (|x| > 0.52)
        if abs(x) > 0.50:
            ao += min(1.0, (abs(x) - 0.50) / 0.17) * 0.22

        # Upper lintel soffit shadow at top of door (y > 1.30)
        if y > 1.25:
            ao += min(1.0, (y - 1.25) / 0.65) * 0.20

        # Lower sand-drift threshold contact darkening (y < -1.45)
        if y < -1.40:
            ao += min(1.0, (-1.40 - y) / 0.66) * 0.28

        # Central twin-leaf vertical groove AO (outside the solar seal)
        if r > 0.42 and abs(x) < 0.055 and z > 0.12:
            ao += (1.0 - abs(x) / 0.055) * 0.26

        # Upper recessed rectangular cartouche panel border groove
        if 0.12 < y < 1.38 and abs(x) < 0.48 and z > 0.12:
            d_edge = min(abs(abs(x) - 0.42), abs(y - 0.18), abs(y - 1.32))
            if d_edge < 0.05:
                ao += (1.0 - d_edge / 0.05) * 0.18

        # Solar-seal socket ring relief AO & warm chiseled highlight
        lift = 0.0
        if r < 0.44 and z > 0.11:
            if r < 0.13:
                # Deep circular key socket recess
                ao += 0.34
            else:
                relief = max(0.0, min(1.0, (z - 0.148) / 0.045))
                ao += (1.0 - relief) * 0.26
                lift += relief * 0.12

        ao = min(0.56, ao)
        shade = max(0.36, min(1.12, 0.94 - ao + lift + grain))
        return (
            min(1.0, max(0.26, shade * 1.02)),
            min(1.0, max(0.24, shade * 0.97)),
            min(1.0, max(0.20, shade * 0.91 - ao * 0.06)),
        )

    return col_fn


def build_tomb_door(mb: MeshBuilder) -> None:
    col_fn = _make_door_color_fn()
    wheel_cy = -0.60

    # 1. Monolithic stone portcullis core slab (x = -0.67..+0.67, y = -2.06..+1.90, z = -0.17..+0.15)
    # Build left and right twin leaves separated by a subtle 0.024m beveled center seam groove
    for side in (-1.0, 1.0):
        # Left leaf: x = -0.67..-0.012, Right leaf: x = +0.012..+0.67
        mb.add_box(side * 0.341, -0.08, -0.01, 0.658, 3.96, 0.32, col_fn, weather=0.003, seed=10.0 + side)
    # Solid recessed core spine behind the center seam so zero light ever leaks through x = 0
    mb.add_box(0.0, -0.08, -0.025, 0.08, 3.94, 0.28, col_fn, weather=0.002, seed=12.0)

    # 2. Carved vertical outer border pilasters (framing the door leaves)
    for side in (-1.0, 1.0):
        mb.add_box(side * 0.59, -0.08, 0.156, 0.15, 3.92, 0.022, col_fn, weather=0.003, seed=15.0 + side)

    # 3. Upper carved Egyptian recessed frame moulding (y = 0.16..1.34, x = -0.44..+0.44)
    # Top & bottom horizontal moulded bars
    mb.add_box(0.0, 1.32, 0.158, 0.88, 0.075, 0.026, col_fn, weather=0.002, seed=20.0)
    mb.add_box(0.0, 0.18, 0.158, 0.88, 0.075, 0.026, col_fn, weather=0.002, seed=21.0)
    # Left & right vertical moulded frame stiles
    for side in (-1.0, 1.0):
        mb.add_box(side * 0.41, 0.75, 0.158, 0.075, 1.08, 0.026, col_fn, weather=0.002, seed=22.0 + side)
    # Horizontal stone course band below the solar medallion
    mb.add_box(0.0, -1.24, 0.156, 1.06, 0.070, 0.022, col_fn, weather=0.003, seed=25.0)

    # 4. Iconic round solar-seal socket ring centered at (0, -0.60)
    # Recessed dark socket backing disc (r = 0..0.34, z = 0.146) so the medallion sits flush over the center seam
    seg_ring = 32
    z_bg = 0.148
    # Outer chamfered stone ring (r = 0.335..0.412, z = 0.145..0.195)
    mb.add_annular_ring(0.0, wheel_cy, 0.335, 0.412, 0.145, 0.195, 0.014, seg_ring, col_fn)
    # Inner chamfered key-socket collar ring (r = 0.128..0.172, z = 0.145..0.186)
    mb.add_annular_ring(0.0, wheel_cy, 0.128, 0.172, 0.145, 0.186, 0.011, seg_ring, col_fn)

    # Recessed circular key-socket floor disc at z = 0.126 (r = 0..0.132) + recessed inner wall
    for i in range(seg_ring):
        a0 = 2.0 * math.pi * i / seg_ring
        a1 = 2.0 * math.pi * ((i + 1) % seg_ring) / seg_ring
        c0, s0 = math.cos(a0), math.sin(a0)
        c1, s1 = math.cos(a1), math.sin(a1)
        # Socket floor quad (degenerate triangle at center -> small inner radius 0.002)
        p0 = (0.002 * c0, wheel_cy + 0.002 * s0, 0.126)
        p1 = (0.132 * c0, wheel_cy + 0.132 * s0, 0.126)
        p2 = (0.132 * c1, wheel_cy + 0.132 * s1, 0.126)
        p3 = (0.002 * c1, wheel_cy + 0.002 * s1, 0.126)
        mb.add_quad_outward(p0, p1, p2, p3, (0.0, 0.0, 1.0), col_fn)

        # Valley ring backing between inner collar (0.168) and outer ring (0.340) at z = z_bg
        q0 = (0.168 * c0, wheel_cy + 0.168 * s0, z_bg)
        q1 = (0.340 * c0, wheel_cy + 0.340 * s0, z_bg)
        q2 = (0.340 * c1, wheel_cy + 0.340 * s1, z_bg)
        q3 = (0.168 * c1, wheel_cy + 0.168 * s1, z_bg)
        mb.add_quad_outward(q0, q1, q2, q3, (0.0, 0.0, 1.0), col_fn)

    # 16 sculpted 3D faceted radial sun-rays bridging inner collar to outer ring
    n_rays = 16
    for ri in range(n_rays):
        ang = 2.0 * math.pi * ri / n_rays
        ux, uy = math.cos(ang), math.sin(ang)
        px_dir, py_dir = -uy, ux
        r0, r1 = 0.162, 0.344
        w0, w1 = 0.022, 0.036
        wt0, wt1 = 0.008, 0.015
        zb = 0.147
        zt = 0.188

        # Base footprint (4 pts) and raised beveled crest (4 pts)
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
            (t0, t1, t2, t3),  # front crest
            (b1, b2, t2, t1),  # +perp flank
            (b3, b0, t0, t3),  # -perp flank
        ]:
            fc = (
                (q0[0] + q1[0] + q2[0] + q3[0]) * 0.25 - mid[0],
                (q0[1] + q1[1] + q2[1] + q3[1]) * 0.25 - mid[1],
                (q0[2] + q1[2] + q2[2] + q3[2]) * 0.25 - mid[2],
            )
            mb.add_quad_outward(q0, q1, q2, q3, fc, col_fn)


# ---------------------------------------------------------------------------
# Offline script-synthesised 256x256 weathered carved sandstone PBR maps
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


def generate_pbr_maps(out_dir: Path, res: int = 256) -> List[Path]:
    n1 = _tile_noise(res, 6, 5201)
    n2 = _tile_noise(res, 14, 5202)
    n3 = _tile_noise(res, 32, 5203)
    n4 = _tile_noise(res, 64, 5204)

    yy = np.linspace(0, 2 * math.pi, res, endpoint=False)[:, None]
    xx = np.linspace(0, 2 * math.pi, res, endpoint=False)[None, :]
    bed = 0.5 + 0.5 * np.sin(yy * 4.0 + n1 * 3.0)
    chisel = 0.5 + 0.5 * np.sin(xx * 20.0 - yy * 8.0 + n3 * 4.0)
    pits = np.clip((n3 * 0.55 + n4 * 0.45 - 0.63) * 3.6, 0.0, 1.0)

    height = np.clip(
        0.50 + (n1 - 0.5) * 0.24 + (n2 - 0.5) * 0.18 + (n3 - 0.5) * 0.11 + (bed - 0.5) * 0.08 + (chisel - 0.5) * 0.04 - pits * 0.22,
        0.0,
        1.0,
    )

    # Rich weathered portal-sandstone tone calibrated to front_albedo.png (~[192, 155, 118])
    tone = 0.89 + height * 0.20 - pits * 0.14
    r = np.clip(192.0 * tone + (n2 - 0.5) * 10.0, 0, 255).astype(np.uint8)
    g = np.clip(155.0 * tone + (n2 - 0.5) * 8.0, 0, 255).astype(np.uint8)
    b = np.clip(118.0 * tone + (n1 - 0.5) * 6.0, 0, 255).astype(np.uint8)
    albedo_path = out_dir / "tomb_door_albedo.png"
    Image.fromarray(np.stack([r, g, b], axis=-1), mode="RGB").quantize(
        colors=160, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    ).save(albedo_path, optimize=True)

    dhdx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 2.5
    dhdy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 2.5
    nx, ny, nz = -dhdx, -dhdy, np.ones_like(height)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    normal_path = out_dir / "tomb_door_normal.png"
    Image.fromarray(
        np.stack(
            [
                np.clip((nx * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8),
                np.clip((ny * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8),
                np.clip((nz * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8),
            ],
            axis=-1,
        ),
        mode="RGB",
    ).quantize(colors=160, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(normal_path, optimize=True)

    ao = np.clip((0.86 + height * 0.14 - pits * 0.24) * 255.0, 138, 255).astype(np.uint8)
    rough = np.clip((0.86 + (1.0 - height) * 0.09 + pits * 0.05) * 255.0, 210, 252).astype(np.uint8)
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
