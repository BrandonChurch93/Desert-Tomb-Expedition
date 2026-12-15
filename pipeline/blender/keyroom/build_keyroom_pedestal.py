#!/usr/bin/env python3
"""
Deterministic Blender 4.5.17 generator for Key Room's dressed sandstone pedestal
(`keyroom.pedestal`, replacing procedural `keyroom_pedestal_stone`).

Outputs (all 100% deterministic across runs, verified by 2-run SHA-256):
  - public/assets/keyroom/pedestal.glb
  - public/assets/keyroom/maps/pedestal_albedo.webp   (768x512 RGB sRGB)
  - public/assets/keyroom/maps/pedestal_normal.webp   (768x512 RGB linear OpenGL +Y)
  - public/assets/keyroom/maps/pedestal_orm.webp      (768x512 RGB linear: R=AO, G=Roughness, B=Metalness)

Geometry contract (Key Room spec, Ruling 510f):
  - Parent `keyroom_key_pedestal` sits at floor `[-0.6, -3.5, -68.0]`
  - Local `keyroom_pedestal_stone` spans X in [-0.40, +0.40], Y in [0.00, 1.00], Z in [-0.40, +0.40]
  - Top surface dead flush at local Y = +1.000 m (world Y = -2.500 m) for resting bronze key
  - 10 small angular limestone spall chips resting along the outer top rim (S07)
"""

from __future__ import annotations

import hashlib
import math
import subprocess
import sys
from pathlib import Path

import numpy as np

MAPS_ONLY = "--maps-only" in sys.argv
if not MAPS_ONLY:
    import bpy
    import bmesh
    from mathutils import Vector
else:
    from PIL import Image

REPO = Path(__file__).resolve().parents[3]
OUT_DIR = REPO / "public" / "assets" / "keyroom"
MAPS_DIR = OUT_DIR / "maps"
GLB_PATH = OUT_DIR / "pedestal.glb"

HALF_X = 0.40
HALF_Y = 0.50
HALF_Z = 0.40


def _hash3(x: float, y: float, z: float) -> float:
    s = math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123
    return s - math.floor(s)


def _vnoise(x: float, y: float, z: float) -> float:
    ix, iy, iz = math.floor(x), math.floor(y), math.floor(z)
    fx, fy, fz = x - ix, y - iy, z - iz
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    uz = fz * fz * (3.0 - 2.0 * fz)

    def lerp(a: float, b: float, t: float) -> float:
        return a + (b - a) * t

    c000 = _hash3(ix, iy, iz)
    c100 = _hash3(ix + 1, iy, iz)
    c010 = _hash3(ix, iy + 1, iz)
    c110 = _hash3(ix + 1, iy + 1, iz)
    c001 = _hash3(ix, iy, iz + 1)
    c101 = _hash3(ix + 1, iy, iz + 1)
    c011 = _hash3(ix, iy + 1, iz + 1)
    c111 = _hash3(ix + 1, iy + 1, iz + 1)

    x00 = lerp(c000, c100, ux)
    x10 = lerp(c010, c110, ux)
    x01 = lerp(c001, c101, ux)
    x11 = lerp(c011, c111, ux)
    y0 = lerp(x00, x10, uy)
    y1 = lerp(x01, x11, uy)
    return lerp(y0, y1, uz) * 2.0 - 1.0


def _fbm(x: float, y: float, z: float, octaves: int = 3) -> float:
    val = 0.0
    amp = 0.5
    freq = 1.0
    for _ in range(octaves):
        val += amp * _vnoise(x * freq, y * freq, z * freq)
        freq *= 2.07
        amp *= 0.48
    return val


def build_pedestal_mesh() -> bpy.types.Object:
    bpy.ops.wm.read_factory_settings(use_empty=True)

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= HALF_X * 2.0
        v.co.y *= HALF_Z * 2.0
        v.co.z *= HALF_Y * 2.0

    def _coord_num(co: Vector) -> float:
        return round(co.x, 5) * 1e10 + round(co.y, 5) * 1e5 + round(co.z, 5)

    def _sort_bm() -> None:
        bm.verts.sort(key=lambda v: _coord_num(v.co))
        bm.edges.sort(key=lambda e: _coord_num((e.verts[0].co + e.verts[1].co) * 0.5))
        bm.faces.sort(key=lambda f: _coord_num(f.calc_center_median()))

    _sort_bm()
    # Crisp hand-chiseled bevel on the 12 monolith arrises (narrower than plastic bevel)
    bmesh.ops.bevel(
        bm,
        geom=list(bm.edges),
        offset=0.015,
        offset_type="OFFSET",
        segments=2,
        profile=0.62,
        affect="EDGES",
        clamp_overlap=True,
    )

    _sort_bm()
    bmesh.ops.subdivide_edges(
        bm,
        edges=list(bm.edges),
        cuts=5,
        use_grid_fill=True,
    )

    # Sculpt rough-hewn Egyptian sandstone monolith in Blender Z-up (z in [-0.5, +0.5]):
    # Keep central top bed (r < 0.25) dead flat at z = +0.500 m (world y = -2.500 m) for key seating.
    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        ax, ay = abs(x), abs(y)
        r_horiz = max(ax, ay)
        h_frac = (z + HALF_Y) / (2.0 * HALF_Y)  # 0 at floor, 1 at top

        # Subtle ancient taper + slight stepped plinth flare at floor contact
        plinth_flare = 0.018 * max(0.0, 1.0 - h_frac / 0.14) ** 1.6
        taper = 1.0 + plinth_flare - 0.014 * h_frac

        # Craggy hand-dressed limestone strata, vertical chisel flutes, and chipped arris notches
        broad = _fbm(x * 3.8 + 1.3, y * 3.8 - 2.1, z * 4.5 + 0.7, octaves=3)
        fine = _fbm(x * 11.5 - 4.2, y * 11.5 + 3.1, z * 13.0 + 1.9, octaves=2)
        strata = math.sin(z * 26.0 + broad * 2.4) * 0.0042

        # Two subtle dressed ashlar horizontal course seams along vertical sides
        c1 = math.exp(-((h_frac - 0.34) / 0.022) ** 2)
        c2 = math.exp(-((h_frac - 0.68) / 0.022) ** 2)
        course_groove = (c1 + c2) * 0.0085

        # Stronger hand-chipped notches along vertical corners and upper rim arrises
        corner_prox = max(0.0, min(1.0, (min(ax, ay) - 0.24) / 0.16))
        top_rim_prox = max(0.0, min(1.0, (h_frac - 0.86) / 0.14))
        chip_raw = max(0.0, _fbm(x * 8.5 + 7.1, y * 8.5 - 5.3, z * 8.5 + 2.4, octaves=2))
        edge_chip = (corner_prox * 0.024 + top_rim_prox * 0.016) * (chip_raw ** 1.3)

        side_mask = max(0.0, min(1.0, (r_horiz - 0.29) / 0.11))
        radial_disp = side_mask * (0.016 * broad + 0.007 * fine + strata - course_groove - edge_chip)

        x_new = x * taper + (math.copysign(1.0, x) if ax > 0.05 else 0.0) * radial_disp * (ax / max(r_horiz, 1e-4))
        y_new = y * taper + (math.copysign(1.0, y) if ay > 0.05 else 0.0) * radial_disp * (ay / max(r_horiz, 1e-4))

        # Clamp strictly within 0.400 m footprint so never intersects neighboring collision/key bounds
        x_new = max(-HALF_X, min(HALF_X, x_new))
        y_new = max(-HALF_Z, min(HALF_Z, y_new))

        # Top surface: keep central key bed dead flush at +HALF_Y; subtly spalled outer rim
        if z > 0.465:
            outer_lip = max(0.0, min(1.0, (r_horiz - 0.25) / 0.15))
            z_new = HALF_Y - 0.018 * chip_raw * outer_lip - 0.005 * (outer_lip ** 2)
            z_new = min(HALF_Y, z_new)
        elif z < -0.475:
            z_new = -HALF_Y
        else:
            z_new = z + 0.005 * broad

        v.co = Vector((x_new, y_new, z_new))

    # Shift every vertex up by +HALF_Y in Blender Z so local Z spans [0.000, 1.000]
    # (matching keyroom_pedestal_stone local Y in [0.000, 1.000], top flush at world y = -2.500 m)
    for v in bm.verts:
        v.co.z += HALF_Y

    # Add 10 deterministic tiny angular limestone spall chips resting along the pedestal top rim (S07)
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
    for cx, cz_three, sx, sy_three, sz_three, rot in rim_chips:
        res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.5)
        cos_r = math.cos(rot)
        sin_r = math.sin(rot)
        for v in res["verts"]:
            px = v.co.x * sx
            py = v.co.y * sz_three
            pz = v.co.z * sy_three
            rx = px * cos_r - py * sin_r
            ry = px * sin_r + py * cos_r
            v.co = Vector((cx + rx, -cz_three + ry, 1.001 + sy_three * 0.32 + pz))

    _sort_bm()
    bmesh.ops.triangulate(bm, faces=list(bm.faces), quad_method="BEAUTY", ngon_method="BEAUTY")
    _sort_bm()

    # Box-project clean non-overlapping UV0 (6-face atlas layout: 3x2 tiles with safe margin)
    uv_layer = bm.loops.layers.uv.new("UVMap")
    bm.faces.ensure_lookup_table()
    # Tile layout (col, row) in 3x2 grid:
    # (0,0)=+X, (1,0)=-X, (2,0)=+Y, (0,1)=-Y, (1,1)=+Z(top), (2,1)=-Z(bottom)
    pad = 0.012
    tw = 1.0 / 3.0
    th = 1.0 / 2.0

    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        if az >= ax and az >= ay:
            col, row = (1, 1) if n.z >= 0 else (2, 1)
            for loop in face.loops:
                u0 = (loop.vert.co.x / (2.0 * HALF_X)) + 0.5
                v0 = (loop.vert.co.y / (2.0 * HALF_Z)) + 0.5
                u = col * tw + pad + max(0.0, min(1.0, u0)) * (tw - 2 * pad)
                v = row * th + pad + max(0.0, min(1.0, v0)) * (th - 2 * pad)
                loop[uv_layer].uv = (u, v)
        elif ax >= ay:
            col, row = (0, 0) if n.x >= 0 else (1, 0)
            for loop in face.loops:
                u0 = (loop.vert.co.y / (2.0 * HALF_Z)) + 0.5
                v0 = loop.vert.co.z / (2.0 * HALF_Y)
                u = col * tw + pad + max(0.0, min(1.0, u0)) * (tw - 2 * pad)
                v = row * th + pad + max(0.0, min(1.0, v0)) * (th - 2 * pad)
                loop[uv_layer].uv = (u, v)
        else:
            col, row = (2, 0) if n.y >= 0 else (0, 1)
            for loop in face.loops:
                u0 = (loop.vert.co.x / (2.0 * HALF_X)) + 0.5
                v0 = loop.vert.co.z / (2.0 * HALF_Y)
                u = col * tw + pad + max(0.0, min(1.0, u0)) * (tw - 2 * pad)
                v = row * th + pad + max(0.0, min(1.0, v0)) * (th - 2 * pad)
                loop[uv_layer].uv = (u, v)

    # Bake S07 sculptural chiaroscuro + floor foot AO + key contact AO into vertex color COLOR_0
    # (zero extra texture bytes, zero extra shader programs)
    col_layer = bm.loops.layers.color.new("Color")
    for face in bm.faces:
        fn = face.normal
        top_face = max(0.0, min(1.0, (fn.z - 0.55) / 0.35))
        side_mask = 1.0 - top_face
        for loop in face.loops:
            co = loop.vert.co
            px, pz_three, py_three = co.x, -co.y, co.z
            right_grad = max(0.0, min(1.0, (px + 0.40) / 0.80))
            foot_ao = side_mask * max(0.0, 1.0 - py_three / 0.24) ** 1.5 * 0.55
            # Deeply shadowed front-left umber grading to warm torchlit right face & upper arris (S07)
            front_shade = side_mask * ((1.0 - right_grad * 0.78) ** 1.2) * 0.52
            right_boost = side_mask * (max(0.0, fn.x) * 0.28 + (right_grad ** 1.8) * 0.22)
            # Course seam darkening
            c1 = math.exp(-((py_three - 0.34) / 0.025) ** 2)
            c2 = math.exp(-((py_three - 0.68) / 0.025) ** 2)
            course_ao = side_mask * (c1 + c2) * 0.26
            # Top dusty limestone lift + subtle key contact AO
            is_chip = py_three > 1.0012
            top_lift = top_face * (0.14 + 0.22 * (right_grad ** 1.4)) + (0.16 if is_chip else 0.0)
            shade = max(0.24, min(1.18, (0.86 - front_shade + right_boost - course_ao + top_lift) * (1.0 - foot_ao)))
            r = max(0.0, min(1.0, shade * (0.97 + right_boost * 0.08)))
            g = max(0.0, min(1.0, shade * (0.97 + top_face * 0.03)))
            b = max(0.0, min(1.0, shade * (0.93 + top_face * 0.09 - right_boost * 0.04)))
            loop[col_layer] = (r, g, b, 1.0)

    mesh = bpy.data.meshes.new("keyroom_pedestal_hero")
    bm.to_mesh(mesh)
    bm.free()

    for poly in mesh.polygons:
        poly.use_smooth = True

    obj = bpy.data.objects.new("keyroom_pedestal_hero", mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _tile_noise(w: int, h: int, seed: int, freq_x: int, freq_y: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    grid = rng.uniform(0.0, 1.0, (freq_y, freq_x)).astype(np.float32)
    cx = np.linspace(0.0, freq_x, w, endpoint=False, dtype=np.float32)
    cy = np.linspace(0.0, freq_y, h, endpoint=False, dtype=np.float32)
    ix0 = np.floor(cx).astype(np.int32) % freq_x
    ix1 = (ix0 + 1) % freq_x
    iy0 = np.floor(cy).astype(np.int32) % freq_y
    iy1 = (iy0 + 1) % freq_y
    fx = cx - np.floor(cx)
    fy = cy - np.floor(cy)
    fx = (fx * fx * (3.0 - 2.0 * fx))[None, :]
    fy = (fy * fy * (3.0 - 2.0 * fy))[:, None]
    v00 = grid[np.ix_(iy0, ix0)]
    v10 = grid[np.ix_(iy0, ix1)]
    v01 = grid[np.ix_(iy1, ix0)]
    v11 = grid[np.ix_(iy1, ix1)]
    return (v00 * (1.0 - fx) + v10 * fx) * (1.0 - fy) + (v01 * (1.0 - fx) + v11 * fx) * fy


def generate_pbr_maps(w: int = 768, h: int = 512) -> None:
    MAPS_DIR.mkdir(parents=True, exist_ok=True)

    # Multi-octave deterministic limestone grain (768x512 = 256x256 px per face tile!)
    n1 = _tile_noise(w, h, 5101, 12, 8)
    n2 = _tile_noise(w, h, 5102, 24, 16)
    n3 = _tile_noise(w, h, 5103, 54, 36)
    n4 = _tile_noise(w, h, 5104, 120, 80)
    n5 = _tile_noise(w, h, 5105, 240, 160)

    u = np.linspace(0.5 / w, 1.0 - 0.5 / w, w, dtype=np.float32)[None, :]
    v = np.linspace(1.0 - 0.5 / h, 0.5 / h, h, dtype=np.float32)[:, None]

    tw, th = 1.0 / 3.0, 1.0 / 2.0
    col = np.clip(np.floor(u / tw).astype(np.int32), 0, 2)
    row = np.clip(np.floor(v / th).astype(np.int32), 0, 1)
    u_loc = np.clip((u - col * tw) / tw, 0.0, 1.0)
    v_loc = np.clip((v - row * th) / th, 0.0, 1.0)

    is_top = (col == 1) & (row == 1)
    is_bot = (col == 2) & (row == 1)
    is_side = ~(is_top | is_bot)

    # Sedimentary bedding strata, vertical chisel flutes, and two horizontal course seams
    strata = 0.5 + 0.5 * np.sin((v_loc * 22.0 + n1 * 2.0 + n2 * 0.9) * np.pi)
    chisel = 0.5 + 0.5 * np.sin((u_loc * 48.0 + v_loc * 10.0 + n2 * 2.8) * np.pi)
    course_seam = np.where(
        is_side,
        np.exp(-((v_loc - 0.34) / 0.016) ** 2) + np.exp(-((v_loc - 0.68) / 0.016) ** 2),
        0.0,
    )

    # Crisp pitted limestone pores & rough sandy micro-grain
    pit_raw = n3 * 0.50 + n4 * 0.50
    pits = np.clip((0.32 - pit_raw) / 0.19, 0.0, 1.0) ** 1.7

    height = (
        0.26 * n1
        + 0.22 * n2
        + 0.20 * n3
        + 0.18 * n4
        + 0.14 * n5
        + np.where(is_side, 0.09 * strata + 0.05 * chisel - 0.22 * course_seam, 0.0)
        - 0.28 * pits
    )
    height = np.clip(height, 0.0, 1.0)

    # Edge wear (abraded pale dusty arris) & floor-contact grime near bottom of sides
    edge_dist = np.minimum(np.minimum(u_loc, 1.0 - u_loc), np.minimum(v_loc, 1.0 - v_loc))
    edge_wear = np.clip((0.10 - edge_dist) / 0.10, 0.0, 1.0) * (0.45 + 0.55 * n3)
    base_grime = np.where(is_side, np.clip((0.24 - v_loc) / 0.24, 0.0, 1.0) ** 1.5, 0.0)
    top_dust = np.where(is_top, 0.62 + 0.38 * n2, np.where(is_side, np.clip((v_loc - 0.84) / 0.16, 0.0, 1.0) * 0.55, 0.0))

    # Shaped contact AO & subtle verdigris mineral halo on top face directly beneath the resting bronze key (S07)
    px_top = (u_loc - 0.5) * (2.0 * HALF_X)
    pz_top = -(v_loc - 0.5) * (2.0 * HALF_Z)
    shaft_d2 = ((px_top - 0.01) / 0.21) ** 2 + ((pz_top - 0.005) / 0.058) ** 2
    bow_d2 = ((px_top + 0.14) / 0.105) ** 2 + ((pz_top - 0.005) / 0.095) ** 2
    bit_d2 = ((px_top - 0.16) / 0.068) ** 2 + ((pz_top + 0.01) / 0.065) ** 2
    key_footprint = np.where(
        is_top,
        np.clip(np.exp(-shaft_d2 * 1.95) * 0.92 + np.exp(-bow_d2 * 1.65) * 0.88 + np.exp(-bit_d2 * 1.75) * 0.76, 0.0, 1.0),
        0.0,
    )
    key_stain = np.where(
        is_top,
        np.clip(np.exp(-shaft_d2 * 0.68) + np.exp(-bow_d2 * 0.72) * 0.85, 0.0, 1.0) * (0.65 + 0.35 * n2),
        0.0,
    )

    # Pale weathered desert buff-limestone palette matching SR1 07 Key Room (desaturated buff, NOT orange!)
    c_mid = np.array([0.66, 0.60, 0.49], dtype=np.float32)
    c_light = np.array([0.80, 0.75, 0.64], dtype=np.float32)
    c_dark = np.array([0.30, 0.25, 0.19], dtype=np.float32)
    c_grime = np.array([0.23, 0.19, 0.14], dtype=np.float32)
    c_verdigris = np.array([0.34, 0.45, 0.39], dtype=np.float32)

    t_var = np.clip(0.30 * n1 + 0.28 * n2 + 0.22 * n3 + 0.20 * n4, 0.0, 1.0)
    albedo = c_dark[None, None, :] * (1.0 - t_var[..., None]) + c_mid[None, None, :] * t_var[..., None]
    albedo = albedo * (1.0 - 0.45 * top_dust[..., None]) + c_light[None, None, :] * (0.45 * top_dust[..., None])
    albedo = albedo * (1.0 - 0.30 * edge_wear[..., None]) + c_light[None, None, :] * (0.30 * edge_wear[..., None])
    albedo = albedo * (1.0 - 0.48 * pits[..., None]) + c_dark[None, None, :] * (0.48 * pits[..., None])
    albedo = albedo * (1.0 - 0.55 * course_seam[..., None]) + c_dark[None, None, :] * (0.55 * course_seam[..., None])
    albedo = albedo * (1.0 - 0.52 * base_grime[..., None]) + c_grime[None, None, :] * (0.52 * base_grime[..., None])
    albedo = albedo * (1.0 - 0.24 * key_stain[..., None]) + c_verdigris[None, None, :] * (0.24 * key_stain[..., None])
    albedo = albedo * (1.0 - 0.52 * key_footprint[..., None])
    albedo = np.clip(albedo, 0.04, 0.96)

    # Crisp tangent-space OpenGL +Y normal map
    strength = 5.8
    gx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * strength
    gy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * strength
    nx = -gx
    ny = gy
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    normal = np.stack([nx * inv_len * 0.5 + 0.5, ny * inv_len * 0.5 + 0.5, nz * inv_len * 0.5 + 0.5], axis=-1)

    # ORM map: R = AO, G = Roughness (matte limestone 0.88..0.99), B = Metalness (0.0)
    ao = np.clip(0.95 - 0.38 * pits - 0.38 * course_seam - 0.30 * base_grime - 0.52 * key_footprint - 0.08 * (1.0 - n2), 0.20, 1.0)
    rough = np.clip(0.88 + 0.08 * n3 + 0.06 * pits + 0.04 * top_dust, 0.86, 0.99)
    metal = np.zeros_like(ao)
    orm = np.stack([ao, rough, metal], axis=-1)

    def save_webp(arr: np.ndarray, path: Path, quality: int) -> None:
        img = Image.fromarray(np.round(np.clip(arr, 0.0, 1.0) * 255.0).astype(np.uint8), mode="RGB")
        img.save(path, format="WEBP", quality=quality, method=6)
        raw = path.read_bytes()
        print(f"[build_keyroom_pedestal] Wrote {path.relative_to(REPO)} ({len(raw)} B, sha256={hashlib.sha256(raw).hexdigest()[:16]}...)")

    save_webp(albedo, MAPS_DIR / "pedestal_albedo.webp", quality=86)
    save_webp(normal, MAPS_DIR / "pedestal_normal.webp", quality=78)
    save_webp(orm, MAPS_DIR / "pedestal_orm.webp", quality=86)


def main() -> None:
    if MAPS_ONLY:
        generate_pbr_maps(w=768, h=512)
        return
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    obj = build_pedestal_mesh()
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.export_scene.gltf(
        filepath=str(GLB_PATH),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=True,
        export_vertex_color="ACTIVE",
        export_materials="NONE",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )
    raw = GLB_PATH.read_bytes()
    tris = len(obj.data.polygons)
    print(f"[build_keyroom_pedestal] Wrote {GLB_PATH.relative_to(REPO)} ({len(raw)} B, {tris} tris, sha256={hashlib.sha256(raw).hexdigest()[:16]}...)")
    subprocess.check_call(["python3", str(Path(__file__).resolve()), "--maps-only"])


if __name__ == "__main__":
    main()
