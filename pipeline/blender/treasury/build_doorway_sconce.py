#!/usr/bin/env python3
"""
Deterministic GLB + PBR map builder for Area 4a (Treasury) doorway threshold,
doorway reveal lining, and forged iron sconce wall mount (Ruling 538ch).

Replaces the three remaining code-built stand-in meshes in `src/world/treasury/geometry.ts`:
  - `treasury_doorway_threshold` (beveled weathered limestone ramp bridging Pillars sill -> Treasury floor)
  - `treasury_doorway_reveal`    (chiseled ashlar limestone north/south jambs & soffit inside the doorway)
  - `treasury_sconce_wall_mount` (hammered-iron wall escutcheon, bracket arm, diagonal strut & shaft collar)

Outputs:
  - public/assets/treasury/doorway_sconce.glb
  - public/assets/treasury/doorway_sconce_stone_albedo.png  (256x256 RGB)
  - public/assets/treasury/doorway_sconce_stone_normal.png  (256x256 RGB)
  - public/assets/treasury/doorway_sconce_stone_orm.png     (256x256 RGB)
  - public/assets/treasury/doorway_sconce_iron_albedo.png   (128x128 RGB)
  - public/assets/treasury/doorway_sconce_iron_normal.png   (128x128 RGB)
  - public/assets/treasury/doorway_sconce_iron_orm.png      (128x128 RGB)

Deterministic: pure analytic math, zero randomness, two-run SHA-256 identical.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path
from typing import Dict, List, Tuple

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "treasury"

Vec3 = Tuple[float, float, float]
Vec2 = Tuple[float, float]


def v_sub(a: Vec3, b: Vec3) -> Vec3:
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def v_cross(a: Vec3, b: Vec3) -> Vec3:
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )


def v_norm(a: Vec3) -> Vec3:
    l = math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
    if l < 1e-9:
        return (0.0, 1.0, 0.0)
    return (a[0] / l, a[1] / l, a[2] / l)


def hash2(ix: int, iy: int, seed: int) -> float:
    n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFF) / float(0x1000000)


def value_noise(x: float, y: float, seed: int) -> float:
    ix = math.floor(x)
    iy = math.floor(y)
    fx = x - ix
    fy = y - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    a = hash2(ix, iy, seed)
    b = hash2(ix + 1, iy, seed)
    c = hash2(ix, iy + 1, seed)
    d = hash2(ix + 1, iy + 1, seed)
    return (a * (1.0 - ux) + b * ux) * (1.0 - uy) + (c * (1.0 - ux) + d * ux) * uy


def fbm(x: float, y: float, seed: int, octaves: int = 4) -> float:
    val = 0.0
    amp = 0.5
    freq = 1.0
    norm = 0.0
    for o in range(octaves):
        val += amp * value_noise(x * freq, y * freq, seed + o * 31)
        norm += amp
        amp *= 0.5
        freq *= 2.0
    return val / norm


def clamp_u8(v: float) -> int:
    return max(0, min(255, int(round(v))))


class MeshBuilder:
    def __init__(self, name: str) -> None:
        self.name = name
        self.positions: List[Vec3] = []
        self.normals: List[Vec3] = []
        self.uvs: List[Vec2] = []
        self.indices: List[int] = []

    def add_quad(
        self,
        p0: Vec3,
        p1: Vec3,
        p2: Vec3,
        p3: Vec3,
        uv0: Vec2,
        uv1: Vec2,
        uv2: Vec2,
        uv3: Vec2,
        normal: Vec3 | None = None,
    ) -> None:
        n = normal if normal is not None else v_norm(v_cross(v_sub(p1, p0), v_sub(p2, p0)))
        base = len(self.positions)
        for p, uv in ((p0, uv0), (p1, uv1), (p2, uv2), (p3, uv3)):
            self.positions.append(p)
            self.normals.append(n)
            self.uvs.append(uv)
        self.indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])

    def add_box(
        self,
        cx: float,
        cy: float,
        cz: float,
        sx: float,
        sy: float,
        sz: float,
        uv_scale: float = 0.55,
        rot_z: float = 0.0,
    ) -> None:
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        cz_r = math.cos(rot_z)
        sz_r = math.sin(rot_z)

        def xform(x: float, y: float, z: float) -> Vec3:
            rx = x * cz_r - y * sz_r + cx
            ry = x * sz_r + y * cz_r + cy
            return (rx, ry, z + cz)

        def nxform(nx: float, ny: float, nz: float) -> Vec3:
            return v_norm((nx * cz_r - ny * sz_r, nx * sz_r + ny * cz_r, nz))

        # +X, -X, +Y, -Y, +Z, -Z (CCW outward)
        faces = [
            ((hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz), (1, 0, 0), sz, sy),
            ((-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz), (-1, 0, 0), sz, sy),
            ((-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz), (0, 1, 0), sx, sz),
            ((-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz), (0, -1, 0), sx, sz),
            ((-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz), (0, 0, 1), sx, sy),
            ((hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz), (0, 0, -1), sx, sy),
        ]
        for a, b, c, d, n, ulen, vlen in faces:
            self.add_quad(
                xform(*a),
                xform(*b),
                xform(*c),
                xform(*d),
                (0.0, 0.0),
                (ulen * uv_scale, 0.0),
                (ulen * uv_scale, vlen * uv_scale),
                (0.0, vlen * uv_scale),
                nxform(*n),
            )

    def add_cylinder(
        self,
        cx: float,
        cy: float,
        cz: float,
        r_bottom: float,
        r_top: float,
        length: float,
        segs: int = 12,
        axis: str = "y",
    ) -> None:
        half = length * 0.5

        def pt(angle: float, r: float, h: float) -> Vec3:
            ca = math.cos(angle)
            sa = math.sin(angle)
            if axis == "x":
                return (cx + h, cy + ca * r, cz + sa * r)
            return (cx + ca * r, cy + h, cz + sa * r)

        # Side quads
        for i in range(segs):
            a0 = (2.0 * math.pi * i) / segs
            a1 = (2.0 * math.pi * (i + 1)) / segs
            p0 = pt(a0, r_bottom, -half)
            p1 = pt(a1, r_bottom, -half)
            p2 = pt(a1, r_top, half)
            p3 = pt(a0, r_top, half)
            u0 = i / segs
            u1 = (i + 1) / segs
            if axis == "x":
                self.add_quad(p0, p3, p2, p1, (u0, 0.0), (u0, 1.0), (u1, 1.0), (u1, 0.0))
            else:
                self.add_quad(p0, p1, p2, p3, (u0, 0.0), (u1, 0.0), (u1, 1.0), (u0, 1.0))

        # Caps (fan)
        for cap_sign, r_cap in ((-1.0, r_bottom), (1.0, r_top)):
            if r_cap <= 1e-5:
                continue
            center = (cx + cap_sign * half, cy, cz) if axis == "x" else (cx, cy + cap_sign * half, cz)
            n = (cap_sign, 0.0, 0.0) if axis == "x" else (0.0, cap_sign, 0.0)
            c_idx = len(self.positions)
            self.positions.append(center)
            self.normals.append(n)
            self.uvs.append((0.5, 0.5))
            ring_start = len(self.positions)
            for i in range(segs):
                a = (2.0 * math.pi * i) / segs
                self.positions.append(pt(a, r_cap, cap_sign * half))
                self.normals.append(n)
                self.uvs.append((0.5 + 0.45 * math.cos(a), 0.5 + 0.45 * math.sin(a)))
            for i in range(segs):
                ni = (i + 1) % segs
                if (cap_sign > 0 and axis == "y") or (cap_sign < 0 and axis == "x"):
                    self.indices.extend([c_idx, ring_start + ni, ring_start + i])
                else:
                    self.indices.extend([c_idx, ring_start + i, ring_start + ni])


def build_threshold_mesh() -> MeshBuilder:
    """
    Weathered limestone threshold ramp spanning x = 4.97..5.88, z = -40.38..-39.12.
    Level at Hall sill (y = -3.38 for x <= 5.10), gently sloping to flush 2 mm lip
    at Treasury floor (y = -3.498 at x = 5.88), with subtle worn stone undulation
    and beveled east/north/south edges.
    """
    mb = MeshBuilder("treasury_doorway_threshold")
    floor_y = -3.50
    x_min, x_max = 4.97, 5.88
    z_min, z_max = -40.38, -39.12
    nx, nz = 12, 8

    def top_y(x: float, z: float) -> float:
        t = max(0.0, min(1.0, (x - 5.10) / (x_max - 5.10)))
        smooth_t = t * t * (3.0 - 2.0 * t)
        base = floor_y + 0.12 * (1.0 - smooth_t) + 0.002 * smooth_t
        # Subtle worn-footstep dish in center of passage + slight organic stone relief
        zn = (z - (-39.75)) / 0.63
        wear = -0.0045 * max(0.0, 1.0 - zn * zn) * math.sin(t * math.pi)
        relief = 0.0018 * (fbm(x * 4.5, z * 4.5, 101, 3) - 0.5)
        return base + wear + relief

    xs = [x_min + (x_max - x_min) * (i / nx) for i in range(nx + 1)]
    zs = [z_min + (z_max - z_min) * (j / nz) for j in range(nz + 1)]

    # Top surface grid
    top_idx: List[List[int]] = []
    for i, x in enumerate(xs):
        row: List[int] = []
        for j, z in enumerate(zs):
            y = top_y(x, z)
            # Compute smooth analytic normal by finite differences
            eps = 0.01
            dy_dx = (top_y(min(x_max, x + eps), z) - top_y(max(x_min, x - eps), z)) / (2.0 * eps)
            dy_dz = (top_y(x, min(z_max, z + eps)) - top_y(x, max(z_min, z - eps))) / (2.0 * eps)
            n = v_norm((-dy_dx, 1.0, -dy_dz))
            row.append(len(mb.positions))
            mb.positions.append((x, y, z))
            mb.normals.append(n)
            mb.uvs.append(((x - x_min) / (x_max - x_min), (z - z_min) / (z_max - z_min)))
        top_idx.append(row)

    for i in range(nx):
        for j in range(nz):
            a = top_idx[i][j]
            b = top_idx[i + 1][j]
            c = top_idx[i + 1][j + 1]
            d = top_idx[i][j + 1]
            # +Y normal: (x0,z0)->(x0,z1)->(x1,z1)->(x1,z0)
            mb.indices.extend([a, d, c, a, c, b])

    # Skirt sides down to y = floor_y - 0.012 so zero hairline gap ever shows
    bot_y = floor_y - 0.012
    # East skirt (x = x_max)
    for j in range(nz):
        z0, z1 = zs[j], zs[j + 1]
        y0, y1 = top_y(x_max, z0), top_y(x_max, z1)
        mb.add_quad(
            (x_max, bot_y, z1),
            (x_max, bot_y, z0),
            (x_max, y0, z0),
            (x_max, y1, z1),
            (j / nz, 0.0),
            ((j + 1) / nz, 0.0),
            ((j + 1) / nz, 0.15),
            (j / nz, 0.15),
            (1.0, 0.0, 0.0),
        )
    # West skirt (x = x_min)
    for j in range(nz):
        z0, z1 = zs[j], zs[j + 1]
        y0, y1 = top_y(x_min, z0), top_y(x_min, z1)
        mb.add_quad(
            (x_min, bot_y, z0),
            (x_min, bot_y, z1),
            (x_min, y1, z1),
            (x_min, y0, z0),
            (j / nz, 0.0),
            ((j + 1) / nz, 0.0),
            ((j + 1) / nz, 0.15),
            (j / nz, 0.15),
            (-1.0, 0.0, 0.0),
        )
    # North skirt (z = z_min) & South skirt (z = z_max)
    for i in range(nx):
        x0, x1 = xs[i], xs[i + 1]
        y0n, y1n = top_y(x0, z_min), top_y(x1, z_min)
        mb.add_quad(
            (x1, bot_y, z_min),
            (x0, bot_y, z_min),
            (x0, y0n, z_min),
            (x1, y1n, z_min),
            (i / nx, 0.0),
            ((i + 1) / nx, 0.0),
            ((i + 1) / nx, 0.15),
            (i / nx, 0.15),
            (0.0, 0.0, -1.0),
        )
        y0s, y1s = top_y(x0, z_max), top_y(x1, z_max)
        mb.add_quad(
            (x0, bot_y, z_max),
            (x1, bot_y, z_max),
            (x1, y1s, z_max),
            (x0, y0s, z_max),
            (i / nx, 0.0),
            ((i + 1) / nx, 0.0),
            ((i + 1) / nx, 0.15),
            (i / nx, 0.15),
            (0.0, 0.0, 1.0),
        )
    return mb


def build_reveal_mesh() -> MeshBuilder:
    """
    Chiseled ashlar limestone reveal lining inside the doorway opening (x = 4.99..5.596):
    - North jamb liner: 4 stacked ashlar blocks (z = -40.355..-40.292)
    - South jamb liner: 4 stacked ashlar blocks (z = -39.208..-39.145)
    - Top soffit lintel liner: 3 lintel stones (y = -1.555..-1.495)
    Flushed to x_max = 5.596 (4 mm inside the x = 5.60 west wall face) so no bright
    vertical edge sliver protrudes inside the Treasury arch in oblique views (Ruling 538ck).
    """
    mb = MeshBuilder("treasury_doorway_reveal")
    x_min, x_max = 4.99, 5.596
    x_mid = 0.5 * (x_min + x_max)
    x_len = x_max - x_min
    floor_y = -3.505
    total_h = 2.01
    courses = 4
    course_h = total_h / courses

    for side_z in (-40.3235, -39.1765):
        for c in range(courses):
            cy = floor_y + (c + 0.5) * course_h
            # Slight mortar-joint bevel inset (2 mm) between courses
            mb.add_box(x_mid, cy, side_z, x_len, course_h - 0.004, 0.063, uv_scale=0.62)

    # Top soffit lintel (3 contiguous blocks spanning z = -40.355..-39.145)
    z_total = 1.21
    n_soffit = 3
    seg_z = z_total / n_soffit
    for s in range(n_soffit):
        cz = -39.75 - z_total * 0.5 + (s + 0.5) * seg_z
        mb.add_box(x_mid, -1.525, cz, x_len, 0.060, seg_z - 0.003, uv_scale=0.62)

    return mb


def build_sconce_mount_mesh() -> MeshBuilder:
    """
    Hammered-iron wall escutcheon rosette, lower anchor boss, tapered bracket arm,
    diagonal forged brace, and shaft clasp collar anchoring the west-wall sconce
    at TREASURY_SCONCE.bracketPos = [5.95, -2.1, -38.6] into west wall x = 5.605.
    """
    mb = MeshBuilder("treasury_sconce_wall_mount")
    bx, by, bz = 5.95, -2.10, -38.60

    # Stepped octagonal wall rosette escutcheon plate flush against west wall (x = 5.605)
    mb.add_cylinder(5.612, by - 0.04, bz, 0.068, 0.060, 0.014, segs=12, axis="x")
    mb.add_cylinder(5.623, by - 0.04, bz, 0.046, 0.036, 0.010, segs=12, axis="x")

    # Lower wall anchor stud for diagonal brace
    mb.add_cylinder(5.612, by - 0.16, bz, 0.034, 0.026, 0.016, segs=10, axis="x")

    # Horizontal forged bracket arm from wall rosette (x = 5.61) to shaft collar (x = 5.95)
    mb.add_box(5.78, by - 0.04, bz, 0.34, 0.026, 0.028, uv_scale=2.0)

    # Diagonal forged brace sloping up from lower wall stud (5.61, by-0.16) to arm (5.84, by-0.04)
    mb.add_box(5.725, by - 0.10, bz, 0.255, 0.020, 0.022, uv_scale=2.0, rot_z=0.48)

    # Sculpted iron collar clasp hugging bronze torch shaft at x = 5.95
    mb.add_cylinder(bx, by - 0.04, bz, 0.066, 0.068, 0.038, segs=14, axis="y")
    mb.add_cylinder(bx, by - 0.018, bz, 0.072, 0.066, 0.010, segs=14, axis="y")
    mb.add_cylinder(bx, by - 0.062, bz, 0.066, 0.072, 0.010, segs=14, axis="y")

    return mb


def generate_stone_textures() -> None:
    """256x256 warm weathered buff-ochre Treasury limestone PBR maps (albedo, normal, ORM)."""
    size = 256
    albedo = Image.new("RGB", (size, size))
    normal = Image.new("RGB", (size, size))
    orm = Image.new("RGB", (size, size))
    a_px = albedo.load()
    n_px = normal.load()
    o_px = orm.load()

    heights = [[0.0] * size for _ in range(size)]
    for y in range(size):
        v = y / size
        course_idx = 0 if v < 0.5 else 1
        for x in range(size):
            u = x / size
            n_coarse = fbm(u * 5.0, v * 5.0, 211, 4)
            n_fine = fbm(u * 18.0, v * 18.0, 317, 3)
            # Horizontal bed seams (v = 0.0, 0.5) + staggered vertical ashlar head joints
            seam_v = min(abs(v - 0.5), v, 1.0 - v)
            h_groove = max(0.0, 1.0 - seam_v / 0.026)
            u_shift = (u + (0.5 if course_idx == 1 else 0.0)) % 1.0
            seam_u = min(u_shift, 1.0 - u_shift)
            v_groove = max(0.0, 1.0 - seam_u / 0.022)
            seam_groove = max(h_groove, v_groove * 0.85)
            chisel = 0.5 + 0.5 * math.sin(v * 64.0 * math.pi + n_coarse * 4.0)
            h = 0.52 * n_coarse + 0.30 * n_fine + 0.09 * chisel - 0.34 * seam_groove
            heights[y][x] = h

            # Warm weathered buff-ochre limestone matching Treasury floor flagstones & carved arch (Ruling 538ck)
            base_r = 76.0 + (n_coarse - 0.5) * 26.0 + (n_fine - 0.5) * 14.0 - seam_groove * 34.0
            base_g = 64.0 + (n_coarse - 0.5) * 22.0 + (n_fine - 0.5) * 12.0 - seam_groove * 29.0
            base_b = 48.0 + (n_coarse - 0.5) * 16.0 + (n_fine - 0.5) * 9.0 - seam_groove * 22.0
            a_px[x, y] = (clamp_u8(base_r), clamp_u8(base_g), clamp_u8(base_b))

            ao = 0.84 - 0.42 * seam_groove - 0.12 * (1.0 - n_coarse)
            rough = 0.90 + 0.08 * n_fine + 0.02 * seam_groove
            o_px[x, y] = (clamp_u8(ao * 255.0), clamp_u8(rough * 255.0), 0)

    strength = 3.4
    for y in range(size):
        ym = (y - 1) % size
        yp = (y + 1) % size
        for x in range(size):
            xm = (x - 1) % size
            xp = (x + 1) % size
            dx = (heights[y][xp] - heights[y][xm]) * strength
            dy = (heights[yp][x] - heights[ym][x]) * strength
            nx_v, ny_v, nz_v = v_norm((-dx, -dy, 1.0))
            n_px[x, y] = (
                clamp_u8((nx_v * 0.5 + 0.5) * 255.0),
                clamp_u8((ny_v * 0.5 + 0.5) * 255.0),
                clamp_u8((nz_v * 0.5 + 0.5) * 255.0),
            )

    albedo.save(OUT_DIR / "doorway_sconce_stone_albedo.png", optimize=True)
    normal.save(OUT_DIR / "doorway_sconce_stone_normal.png", optimize=True)
    orm.save(OUT_DIR / "doorway_sconce_stone_orm.png", optimize=True)


def generate_iron_textures() -> None:
    """128x128 hand-forged dark iron PBR maps (albedo, normal, ORM)."""
    size = 128
    albedo = Image.new("RGB", (size, size))
    normal = Image.new("RGB", (size, size))
    orm = Image.new("RGB", (size, size))
    a_px = albedo.load()
    n_px = normal.load()
    o_px = orm.load()

    heights = [[0.0] * size for _ in range(size)]
    for y in range(size):
        v = y / size
        for x in range(size):
            u = x / size
            hammer = fbm(u * 10.0, v * 10.0, 503, 4)
            pit = fbm(u * 24.0, v * 24.0, 619, 3)
            heights[y][x] = 0.65 * hammer + 0.35 * pit

            # Forged dark iron with subtle warm charcoal-rust patina
            r = 46.0 + hammer * 26.0 + (pit - 0.5) * 14.0
            g = 40.0 + hammer * 22.0 + (pit - 0.5) * 12.0
            b = 35.0 + hammer * 19.0 + (pit - 0.5) * 10.0
            a_px[x, y] = (clamp_u8(r), clamp_u8(g), clamp_u8(b))

            ao = 0.85 + 0.15 * hammer
            rough = 0.58 + 0.22 * (1.0 - hammer)
            metal = 0.78
            o_px[x, y] = (clamp_u8(ao * 255.0), clamp_u8(rough * 255.0), clamp_u8(metal * 255.0))

    strength = 2.2
    for y in range(size):
        ym = (y - 1) % size
        yp = (y + 1) % size
        for x in range(size):
            xm = (x - 1) % size
            xp = (x + 1) % size
            dx = (heights[y][xp] - heights[y][xm]) * strength
            dy = (heights[yp][x] - heights[ym][x]) * strength
            nx_v, ny_v, nz_v = v_norm((-dx, -dy, 1.0))
            n_px[x, y] = (
                clamp_u8((nx_v * 0.5 + 0.5) * 255.0),
                clamp_u8((ny_v * 0.5 + 0.5) * 255.0),
                clamp_u8((nz_v * 0.5 + 0.5) * 255.0),
            )

    albedo.save(OUT_DIR / "doorway_sconce_iron_albedo.png", optimize=True)
    normal.save(OUT_DIR / "doorway_sconce_iron_normal.png", optimize=True)
    orm.save(OUT_DIR / "doorway_sconce_iron_orm.png", optimize=True)


def write_glb(builders: List[MeshBuilder], out_path: Path) -> None:
    bin_chunks = bytearray()
    buffer_views: List[Dict[str, int]] = []
    accessors: List[Dict[str, object]] = []
    meshes: List[Dict[str, object]] = []
    nodes: List[Dict[str, object]] = []

    def append_bytes(data: bytes, target: int) -> int:
        while len(bin_chunks) % 4 != 0:
            bin_chunks.append(0)
        offset = len(bin_chunks)
        bin_chunks.extend(data)
        bv_idx = len(buffer_views)
        buffer_views.append(
            {"buffer": 0, "byteOffset": offset, "byteLength": len(data), "target": target}
        )
        return bv_idx

    for idx, mb in enumerate(builders):
        pos_bytes = bytearray()
        norm_bytes = bytearray()
        uv_bytes = bytearray()
        min_p = [1e9, 1e9, 1e9]
        max_p = [-1e9, -1e9, -1e9]
        for p, n, uv in zip(mb.positions, mb.normals, mb.uvs):
            pos_bytes.extend(struct.pack("<fff", *p))
            norm_bytes.extend(struct.pack("<fff", *n))
            uv_bytes.extend(struct.pack("<ff", *uv))
            for k in range(3):
                if p[k] < min_p[k]:
                    min_p[k] = p[k]
                if p[k] > max_p[k]:
                    max_p[k] = p[k]

        idx_bytes = bytearray()
        for i in mb.indices:
            idx_bytes.extend(struct.pack("<H", i))

        pos_bv = append_bytes(bytes(pos_bytes), 34962)
        norm_bv = append_bytes(bytes(norm_bytes), 34962)
        uv_bv = append_bytes(bytes(uv_bytes), 34962)
        idx_bv = append_bytes(bytes(idx_bytes), 34963)

        pos_acc = len(accessors)
        accessors.append(
            {
                "bufferView": pos_bv,
                "componentType": 5126,
                "count": len(mb.positions),
                "type": "VEC3",
                "min": min_p,
                "max": max_p,
            }
        )
        norm_acc = len(accessors)
        accessors.append(
            {
                "bufferView": norm_bv,
                "componentType": 5126,
                "count": len(mb.normals),
                "type": "VEC3",
            }
        )
        uv_acc = len(accessors)
        accessors.append(
            {
                "bufferView": uv_bv,
                "componentType": 5126,
                "count": len(mb.uvs),
                "type": "VEC2",
            }
        )
        idx_acc = len(accessors)
        accessors.append(
            {
                "bufferView": idx_bv,
                "componentType": 5123,
                "count": len(mb.indices),
                "type": "SCALAR",
            }
        )

        meshes.append(
            {
                "name": mb.name,
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": pos_acc,
                            "NORMAL": norm_acc,
                            "TEXCOORD_0": uv_acc,
                        },
                        "indices": idx_acc,
                    }
                ],
            }
        )
        nodes.append({"name": mb.name, "mesh": idx})

    while len(bin_chunks) % 4 != 0:
        bin_chunks.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "build_doorway_sconce.py"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_chunks)}],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_hdr = struct.pack("<II", len(json_bytes), 0x4E4F534A)
    bin_hdr = struct.pack("<II", len(bin_chunks), 0x004E4942)
    out_path.write_bytes(header + json_hdr + json_bytes + bin_hdr + bytes(bin_chunks))


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    builders = [
        build_threshold_mesh(),
        build_reveal_mesh(),
        build_sconce_mount_mesh(),
    ]
    glb_path = OUT_DIR / "doorway_sconce.glb"
    write_glb(builders, glb_path)
    generate_stone_textures()
    generate_iron_textures()

    files = [
        glb_path,
        OUT_DIR / "doorway_sconce_stone_albedo.png",
        OUT_DIR / "doorway_sconce_stone_normal.png",
        OUT_DIR / "doorway_sconce_stone_orm.png",
        OUT_DIR / "doorway_sconce_iron_albedo.png",
        OUT_DIR / "doorway_sconce_iron_normal.png",
        OUT_DIR / "doorway_sconce_iron_orm.png",
    ]
    total_bytes = 0
    for f in files:
        data = f.read_bytes()
        total_bytes += len(data)
        h = hashlib.sha256(data).hexdigest()[:12]
        print(f"  {f.name:38s} {len(data):7d} B  sha256:{h}")
    for mb in builders:
        print(f"  mesh {mb.name:30s}: {len(mb.positions):4d} verts, {len(mb.indices)//3:4d} tris")
    print(f"  TOTAL: {total_bytes} B")


if __name__ == "__main__":
    main()
