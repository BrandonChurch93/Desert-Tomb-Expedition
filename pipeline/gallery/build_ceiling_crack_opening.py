#!/usr/bin/env python3
"""Deterministic builder for the Gallery ceiling crack opening, falling sand grains,
sand heap, depth core, and mound-dust quad (parts row
`gallery.the-long-crack-in-the-gallery-ceiling-with-its-s`).

Outputs (byte-for-byte deterministic across runs):
  - public/assets/gallery/air/ceiling_crack_opening.glb
  - public/assets/gallery/air/maps/ceiling_crack_grain.png

Pure Python + NumPy + Pillow (no bpy, no network access).
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import struct
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_GLB = REPO_ROOT / "public" / "assets" / "gallery" / "air" / "ceiling_opening.glb"
OUT_PNG = REPO_ROOT / "public" / "assets" / "gallery" / "air" / "maps" / "ceiling_opening_grain.png"

GALLERY_CRACK_SEED = 7
ORIGIN = (0.0, 3.0, -87.35)
CONE_CENTRE = (0.0, -3.4, -85.0)
CRACK_STATIONS = 22
CRACK_HAIR_HALF = (0.04, 0.17)
CRACK_BRANCH_SHARE = 0.36
CRACK_SAND_GRAINS = 760
SAND_STREAM_SHARE = 0.48
SAND_STREAM_RADIUS_M = 0.11

# Sand heap constants (matching GALLERY_SAND_HEAP in src/world/gallery/polish.ts)
HEAP_CROWN_M = 0.652
HEAP_SLOPE = 0.84
HEAP_FOOT_SOFT_M = 0.11
HEAP_TIP_ROUND_M = 0.05
HEAP_APRON_M = 0.03
HEAP_APRON_FROM_M = 0.7
HEAP_APRON_TO_M = 1.78
HEAP_APRON_UNEVEN = 0.75
HEAP_THIN_M = 0.06
HEAP_RIM_M = 2.38
HEAP_TURNS = 80
HEAP_RINGS = 22
HEAP_RING_POWER = 1.25
HEAP_CORE_RINGS = 11
HEAP_CORE_UNDER_M = 0.02
HEAP_CHANNEL_M = 0.007
HEAP_FIRELIGHT_LEAN = (1.4, 0.6)

GALLERY_PILLAR_Z = [-73.85, -77.35, -80.85, -84.35, -87.85, -91.35, -94.85, -98.35, -101.85]
GALLERY_TORCHES = (
    [("left", -3.4, -1.0, z) for z in GALLERY_PILLAR_Z[1:]]
    + [("right", 3.4, -1.0, z) for z in GALLERY_PILLAR_Z[1:]]
)


def imul32(a: int, b: int) -> int:
    v = ((a & 0xFFFFFFFF) * (b & 0xFFFFFFFF)) & 0xFFFFFFFF
    return v - 0x100000000 if v >= 0x80000000 else v


def i32(x: int) -> int:
    v = x & 0xFFFFFFFF
    return v - 0x100000000 if v >= 0x80000000 else v


def hash01(a: int, b: int, c: int) -> float:
    """Exact replica of src/world/gallery/fire/flicker.ts hash01."""
    h = i32(imul32(i32(a), 374761393) + imul32(i32(b), 668265263) + imul32(i32(c), 2147483647))
    h = imul32(h ^ ((h & 0xFFFFFFFF) >> 13), 1274126177)
    h = h ^ ((h & 0xFFFFFFFF) >> 16)
    return (h & 0xFFFFFFFF) / 4294967296.0


def crack_stations(seed: int) -> list[tuple[float, float, float]]:
    out: list[tuple[float, float, float]] = []
    n = CRACK_STATIONS
    for i in range(n):
        u = i / (n - 1)
        over_cone = i == (n - 1) // 2 or i == math.ceil((n - 1) / 2)
        jag = 0.0 if over_cone else (hash01(seed, i, 71) - 0.5) * 0.3
        body = math.sin(math.pi * min(1.0, max(0.0, u))) ** 0.7
        half = 0.03 + (0.1 + 0.16 * hash01(seed, i, 72)) * body
        out.append((CONE_CENTRE[0] - 2.45 + 4.9 * u, CONE_CENTRE[2] + 1.6 - 3.2 * u + jag, half))
    return out


def build_crack_stone_and_lip(seed: int, origin: tuple[float, float, float]):
    stations = crack_stations(seed)
    y0 = origin[1] - 0.004

    stone_pos: list[float] = []
    stone_col: list[float] = []
    stone_uv: list[float] = []
    lip_pos: list[float] = []
    lip_col: list[float] = []
    lip_uv: list[float] = []

    black = (0.003, 0.003, 0.004)
    lip_pale = (0.098, 0.064, 0.036)
    lip_dusk = (0.045, 0.03, 0.017)
    lip_soot = (0.002, 0.002, 0.002)

    def hair(st: tuple[float, float, float]) -> float:
        x, _z, half = st
        return (
            CRACK_HAIR_HALF[0]
            + (CRACK_HAIR_HALF[1] - CRACK_HAIR_HALF[0]) * min(1.0, max(0.0, (half - 0.03) / 0.26))
        ) * (0.22 + 0.78 * math.exp(-((x / 0.95) ** 2)))

    def push_quad(pos_l, col_l, uv_l, a, b, c, d, ca, cb, cc, cd):
        pos_l.extend([*a, *b, *c, *a, *c, *d])
        col_l.extend([*ca, *cb, *cc, *ca, *cc, *cd])
        uv_l.extend([0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 0.0, 1.0, 1.0, 0.0, 1.0])

    def strip(ax: float, az: float, ah: float, bx: float, bz: float, bh: float):
        dx = bx - ax
        dz = bz - az
        length = math.hypot(dx, dz) or 1.0
        nx = -dz / length
        nz = dx / length
        push_quad(
            stone_pos, stone_col, stone_uv,
            (ax - nx * ah, y0, az - nz * ah),
            (bx - nx * bh, y0, bz - nz * bh),
            (bx + nx * bh, y0, bz + nz * bh),
            (ax + nx * ah, y0, az + nz * ah),
            black, black, black, black,
        )
        k = len(lip_pos) // 18
        ra = ah * 0.9 + 0.015 + 0.13 * (hash01(seed, k, 91) ** 2)
        rb = bh * 0.9 + 0.015 + 0.13 * (hash01(seed, k, 92) ** 2)
        for sg in (-1.0, 1.0):
            pale = lip_pale if nz * sg < 0 else lip_dusk
            ia = ah * sg
            ib = bh * sg
            oa = (ah + ra) * sg
            ob = (bh + rb) * sg
            push_quad(
                lip_pos, lip_col, lip_uv,
                (ax + nx * ia, y0, az + nz * ia),
                (bx + nx * ib, y0, bz + nz * ib),
                (bx + nx * ob, y0, bz + nz * ob),
                (ax + nx * oa, y0, az + nz * oa),
                pale, pale, lip_soot, lip_soot,
            )

    mid_i = (len(stations) - 1) // 2
    for i in range(len(stations) - 1):
        sx, sz, sh = stations[i]
        ex, ez, eh = stations[i + 1]
        mx = (sx + ex) / 2.0
        mz = (sz + ez) / 2.0 + (0.0 if i == mid_i else (hash01(seed, i, 81) - 0.5) * 0.26)
        hs = hair(stations[i])
        he = hair(stations[i + 1])
        mh = (hs + he) / 2.0
        strip(sx, sz, hs, mx, mz, mh)
        strip(mx, mz, mh, ex, ez, he)
        if i != mid_i and hash01(seed, i, 82) < CRACK_BRANCH_SHARE:
            side = -1.0 if hash01(seed, i, 83) < 0.5 else 1.0
            bx, bz, bh = mx, mz, mh * 0.7
            steps = 3
            for k in range(steps):
                length = 0.12 + 0.2 * hash01(seed, i * 7 + k, 84)
                nx_ = bx + length * (hash01(seed, i * 7 + k, 85) - 0.35) * 0.9
                nz_ = bz + side * length * (0.55 + 0.4 * hash01(seed, i * 7 + k, 86))
                nh = 0.002 if k == steps - 1 else bh * 0.6
                strip(bx, bz, bh, nx_, nz_, nh)
                bx, bz, bh = nx_, nz_, nh

    return (
        (
            np.array(stone_pos, dtype=np.float32).reshape(-1, 3),
            np.clip(np.round(np.array(stone_col, dtype=np.float32).reshape(-1, 3) * 255.0), 0, 255).astype(np.uint8),
            np.clip(np.round(np.array(stone_uv, dtype=np.float32).reshape(-1, 2) * 65535.0), 0, 65535).astype(np.uint16),
        ),
        (
            np.array(lip_pos, dtype=np.float32).reshape(-1, 3),
            np.clip(np.round(np.array(lip_col, dtype=np.float32).reshape(-1, 3) * 255.0), 0, 255).astype(np.uint8),
            np.clip(np.round(np.array(lip_uv, dtype=np.float32).reshape(-1, 2) * 65535.0), 0, 65535).astype(np.uint16),
        ),
        stations,
    )


def sand_heap_outline(q: float, th: float) -> float:
    foot = min(1.3, q / (HEAP_CROWN_M / HEAP_SLOPE))
    broad = 0.07 * math.sin(th + 0.7) + 0.04 * math.sin(3 * th + 2.1) + 0.022 * math.sin(7 * th + 0.4)
    lobes = 0.03 * math.sin(13 * th + 1.3) + 0.018 * math.sin(21 * th + 4.0 + 2.2 * math.sin(2 * th))
    return 1.0 + foot * broad + foot * foot * lobes


def sand_heap_noise(th: float, q: float, rnd: int, per_m: float, salt: int) -> float:
    u = (((th / (math.pi * 2.0)) % 1.0) + 1.0) % 1.0 * rnd
    v = q * per_m
    i = math.floor(u)
    j = math.floor(v)
    f = u - i
    g = v - j
    sf = f * f * (3.0 - 2.0 * f)
    sg = g * g * (3.0 - 2.0 * g)

    def at(a: int, b: int) -> float:
        return hash01(((a % rnd) + rnd) % rnd, b, salt)

    low = at(i, j) + (at(i + 1, j) - at(i, j)) * sf
    high = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * sf
    return low + (high - low) * sg


def sand_heap_runs(q: float, th: float) -> float:
    n = 0.62 * sand_heap_noise(th + 0.11 * math.sin(6.0 * q), q, 17, 3.1, 311) + 0.38 * sand_heap_noise(th, q, 31, 4.3, 313)
    t = min(1.0, max(0.0, (n - 0.5) / 0.3))
    return t * t * (3.0 - 2.0 * t)


def sand_heap_height(q: float, th: float) -> float:
    qe = math.sqrt(q * q + HEAP_TIP_ROUND_M * HEAP_TIP_ROUND_M) - HEAP_TIP_ROUND_M
    cone = HEAP_FOOT_SOFT_M * math.log(1.0 + math.exp((HEAP_CROWN_M - HEAP_SLOPE * qe) / HEAP_FOOT_SOFT_M))
    t = min(1.0, max(0.0, (q - HEAP_APRON_FROM_M) / (HEAP_APRON_TO_M - HEAP_APRON_FROM_M)))
    reach = 0.6 * sand_heap_noise(th, q, 7, 0.9, 331) + 0.4 * sand_heap_noise(th, q, 19, 2.3, 337)
    apron = HEAP_APRON_M * (1.0 - t * t * (3.0 - 2.0 * t)) * min(1.0, max(0.0, 1.0 - HEAP_APRON_UNEVEN + 2.0 * HEAP_APRON_UNEVEN * reach))
    mid = min(1.0, max(0.0, (q - 0.16) / 0.26)) * min(1.0, max(0.0, (0.8 - q) / 0.22))
    run = sand_heap_runs(q, th)
    return max(0.0, cone - HEAP_CHANNEL_M * mid * run) + apron * (1.0 - min(1.0, cone / 0.12))


def build_sand_heap_and_core():
    S = HEAP_TURNS
    K = HEAP_RINGS
    count = 1 + S * K
    pos = np.zeros((count, 3), dtype=np.float32)
    rgba = np.zeros((count, 4), dtype=np.float32)
    uv = np.zeros((count, 2), dtype=np.float32)

    def put(idx: int, q: float, th: float):
        r = q * sand_heap_outline(q, th)
        y = sand_heap_height(q, th)
        lift = 0.012 * max(0.0, 1.0 - q / HEAP_RIM_M)
        px = r * math.sin(th)
        py = y + lift
        pz = r * math.cos(th)
        pos[idx] = (px, py, pz)
        uv[idx] = (0.5 + px / (2.5 * HEAP_RIM_M), 0.5 + pz / (2.5 * HEAP_RIM_M))

        mottle = (
            0.13 * (sand_heap_noise(th, q, 44, 13.0, 317) - 0.5)
            + 0.07 * (sand_heap_noise(th, q, 90, 27.0, 319) - 0.5)
            + 0.03 * sand_heap_runs(q, th)
        )
        tone = (0.86 + 0.2 * min(1.0, y / HEAP_CROWN_M) + mottle) * (0.86 + 0.14 * min(1.0, y / 0.09))
        dust_reach = 0.62 * sand_heap_noise(th, q, 7, 0.85, 353) + 0.38 * sand_heap_noise(th, q, 17, 1.9, 359)
        dust_out = min(1.0, max(0.0, (HEAP_RIM_M * (0.74 + 0.24 * dust_reach) - q) / (HEAP_RIM_M * 0.44)))
        dust_in = min(1.0, max(0.0, (q - 0.85) / 0.45))
        dust_halo = dust_out * dust_out * (3.0 - 2.0 * dust_out) * dust_in
        dust_lift = 1.0 + 0.28 * dust_halo
        rgba[idx, 0] = min(1.0, max(0.0, tone * dust_lift))
        rgba[idx, 1] = min(1.0, max(0.0, tone * (0.985 + 0.03 * min(1.0, y / HEAP_CROWN_M)) * (1.0 + 0.24 * dust_halo)))
        rgba[idx, 2] = min(1.0, max(0.0, tone * (0.96 + 0.07 * min(1.0, y / HEAP_CROWN_M)) * (1.0 + 0.18 * dust_halo)))
        edge = HEAP_THIN_M * (1.0 + 0.2 * math.sin(17.0 * th + 0.6) + 0.12 * math.sin(29.0 * th + 2.0))
        a = min(1.0, max(0.0, (y - 0.003) / edge))
        base_alpha = a * a * (3.0 - 2.0 * a)
        rgba[idx, 3] = min(1.0, max(base_alpha, 0.24 * dust_halo))

    put(0, 0.0, 0.0)
    for k in range(1, K + 1):
        q = HEAP_RIM_M * ((k / K) ** HEAP_RING_POWER)
        for j in range(S):
            put(1 + (k - 1) * S + j, q, (j / S) * math.pi * 2.0)
    for j in range(S):
        rgba[1 + (K - 1) * S + j, 3] = 0.0

    def ring_index(rings: int) -> np.ndarray:
        idx: list[int] = []
        for j in range(S):
            idx.extend([0, 1 + j, 1 + ((j + 1) % S)])
        for k in range(1, rings):
            for j in range(S):
                a = 1 + (k - 1) * S + j
                b = 1 + (k - 1) * S + ((j + 1) % S)
                c = 1 + k * S + j
                d = 1 + k * S + ((j + 1) % S)
                idx.extend([a, c, d, a, d, b])
        return np.array(idx, dtype=np.uint16)

    indices = ring_index(K)
    # Compute smooth vertex normals identically to Three.js BufferGeometry.computeVertexNormals
    normals = np.zeros_like(pos)
    tris = indices.reshape(-1, 3)
    p0 = pos[tris[:, 0]]
    p1 = pos[tris[:, 1]]
    p2 = pos[tris[:, 2]]
    fn = np.cross(p1 - p0, p2 - p0)
    for c_idx in range(3):
        np.add.at(normals, tris[:, c_idx], fn)
    nlen = np.linalg.norm(normals, axis=1, keepdims=True)
    normals = np.where(nlen > 1e-12, normals / np.maximum(nlen, 1e-12), np.array([0.0, 1.0, 0.0], dtype=np.float32)).astype(np.float32)

    def torch_sum(px: float, py: float, pz: float, nx: float, ny: float, nz: float) -> float:
        e = 0.0
        for side, tx, ty, tz in GALLERY_TORCHES:
            dx = tx - px
            dy = ty - py
            dz = tz - pz
            d2 = dx * dx + dy * dy + dz * dz
            d = math.sqrt(d2)
            lean = HEAP_FIRELIGHT_LEAN[0] if side == "left" else HEAP_FIRELIGHT_LEAN[1]
            e += (lean * max(0.0, (nx * dx + ny * dy + nz * dz) / d)) / d2
        return e

    flat = torch_sum(CONE_CENTRE[0], -3.5, CONE_CENTRE[2], 0.0, 1.0, 0.0)
    bake = np.zeros(count, dtype=np.float32)
    for i in range(count):
        e = torch_sum(
            CONE_CENTRE[0] + float(pos[i, 0]),
            -3.5 + float(pos[i, 1]),
            CONE_CENTRE[2] + float(pos[i, 2]),
            float(normals[i, 0]),
            float(normals[i, 1]),
            float(normals[i, 2]),
        )
        bake[i] = 0.3 + 0.7 * (e / flat)

    color_u8 = np.clip(np.round(rgba * 255.0), 0, 255).astype(np.uint8)
    uv_u16 = np.clip(np.round(np.clip(uv, 0.0, 1.0) * 65535.0), 0, 65535).astype(np.uint16)

    # Core depth occluder
    C = HEAP_CORE_RINGS
    core_count = 1 + S * (C + 1)
    core_pos = np.zeros((core_count, 3), dtype=np.float32)
    core_uv = np.zeros((core_count, 2), dtype=np.uint16)
    core_pos[: 1 + S * C] = pos[: 1 + S * C]
    core_pos[: 1 + S * C, 1] -= HEAP_CORE_UNDER_M
    core_uv[: 1 + S * C] = uv_u16[: 1 + S * C]
    for j in range(S):
        src = 1 + (C - 1) * S + j
        dst = 1 + C * S + j
        core_pos[dst] = (pos[src, 0], -0.02, pos[src, 2])
        core_uv[dst] = uv_u16[src]
    core_indices = ring_index(C + 1)

    return (pos, normals, color_u8, uv_u16, bake, indices), (core_pos, core_uv, core_indices)


def build_sand_grains(seed: int, origin: tuple[float, float, float], stations: list[tuple[float, float, float]]):
    """760 falling-sand micro-billboard triangles (3 vertices per grain)."""
    n = CRACK_SAND_GRAINS
    pos = np.zeros((n * 3, 3), dtype=np.float32)
    uv = np.zeros((n * 3, 2), dtype=np.float32)
    afall = np.zeros((n * 3, 3), dtype=np.uint16)

    tri_uvs = ((0.0, 0.0), (2.0, 0.0), (0.0, 2.0))
    for g in range(n):
        in_stream = g < n * SAND_STREAM_SHARE
        u = (len(stations) - 1) / 2.0 if in_stream else hash01(seed, g, 76) * (len(stations) - 1)
        i = min(len(stations) - 2, math.floor(u))
        f = u - i
        ax, az, ah = stations[i]
        bx, bz, bh = stations[i + 1]
        half = ah + (bh - ah) * f
        gx = ax + (bx - ax) * f + (hash01(seed, g, 77) - 0.5) * 2.0 * (SAND_STREAM_RADIUS_M if in_stream else half)
        gy = origin[1] - 0.02
        gz = az + (bz - az) * f + ((hash01(seed, g, 87) - 0.5) * 2.0 * SAND_STREAM_RADIUS_M if in_stream else 0.0)
        f0 = hash01(seed, g, 78)
        f1 = (0.42 if in_stream else 0.11) + 0.1 * hash01(seed, g, 79)
        f2 = hash01(seed, g, 80)
        f_u16 = (
            min(65535, max(0, round(f0 * 65535.0))),
            min(65535, max(0, round(f1 * 65535.0))),
            min(65535, max(0, round(f2 * 65535.0))),
        )
        for v in range(3):
            idx = g * 3 + v
            pos[idx] = (gx, gy, gz)
            uv[idx] = tri_uvs[v]
            afall[idx] = f_u16

    return pos, uv, afall


def build_mound_dust_quad():
    pos = np.array(
        [[-0.5, -0.5, 0.0], [0.5, -0.5, 0.0], [0.5, 0.5, 0.0], [-0.5, 0.5, 0.0]],
        dtype=np.float32,
    )
    uv = np.array([[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]], dtype=np.float32)
    indices = np.array([0, 1, 2, 0, 2, 3], dtype=np.uint16)
    return pos, uv, indices


def build_grain_png(out_path: Path) -> bytes:
    """Deterministic 64x64 fine sandstone/plaster micro-grain RGB PNG (values 248..255)."""
    w, h = 64, 64
    arr = np.zeros((h, w, 3), dtype=np.uint8)
    for y in range(h):
        for x in range(w):
            n1 = hash01(x, y, 401)
            n2 = hash01(x >> 1, y >> 1, 409)
            v = 0.65 * n1 + 0.35 * n2
            # Subtle warm sandstone micro-grain in [248, 255]
            r = int(round(249 + v * 6.0))
            g = int(round(248 + v * 6.5))
            b = int(round(247 + v * 7.0))
            arr[y, x] = (min(255, r), min(255, g), min(255, b))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img = Image.fromarray(arr, mode="RGB")
    img.save(out_path, format="PNG", optimize=True)
    return out_path.read_bytes()


class GlbBuilder:
    def __init__(self):
        self.buf = bytearray()
        self.buffer_views: list[dict[str, Any]] = []
        self.accessors: list[dict[str, Any]] = []
        self.meshes: list[dict[str, Any]] = []
        self.nodes: list[dict[str, Any]] = []

    def _align4(self):
        rem = len(self.buf) % 4
        if rem:
            self.buf.extend(b"\x00" * (4 - rem))

    def add_accessor(
        self,
        arr: np.ndarray,
        component_type: int,
        acc_type: str,
        target: int | None = None,
        normalized: bool = False,
        include_minmax: bool = False,
    ) -> int:
        self._align4()
        raw = np.ascontiguousarray(arr).tobytes()
        offset = len(self.buf)
        self.buf.extend(raw)
        bv: dict[str, Any] = {"buffer": 0, "byteOffset": offset, "byteLength": len(raw)}
        if target is not None:
            bv["target"] = target
        bv_idx = len(self.buffer_views)
        self.buffer_views.append(bv)

        acc: dict[str, Any] = {
            "bufferView": bv_idx,
            "componentType": component_type,
            "count": int(arr.shape[0]),
            "type": acc_type,
        }
        if normalized:
            acc["normalized"] = True
        if include_minmax:
            if arr.ndim == 1:
                acc["min"] = [float(arr.min())]
                acc["max"] = [float(arr.max())]
            else:
                acc["min"] = [float(x) for x in arr.min(axis=0)]
                acc["max"] = [float(x) for x in arr.max(axis=0)]
        acc_idx = len(self.accessors)
        self.accessors.append(acc)
        return acc_idx

    def add_mesh(self, name: str, attributes: dict[str, int], indices: int | None = None):
        prim: dict[str, Any] = {"attributes": attributes, "mode": 4}
        if indices is not None:
            prim["indices"] = indices
        m_idx = len(self.meshes)
        self.meshes.append({"name": name, "primitives": [prim]})
        self.nodes.append({"name": name, "mesh": m_idx})

    def to_glb(self) -> bytes:
        self._align4()
        gltf = {
            "asset": {"version": "2.0", "generator": "pipeline/gallery/build_ceiling_crack_opening.py"},
            "scene": 0,
            "scenes": [{"nodes": list(range(len(self.nodes)))}],
            "nodes": self.nodes,
            "meshes": self.meshes,
            "accessors": self.accessors,
            "bufferViews": self.buffer_views,
            "buffers": [{"byteLength": len(self.buf)}],
        }
        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        while len(json_bytes) % 4:
            json_bytes += b" "
        bin_bytes = bytes(self.buf)
        total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
        header = struct.pack("<III", 0x46546C67, 2, total_len)
        json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
        bin_chunk = struct.pack("<II", len(bin_bytes), 0x004E4942) + bin_bytes
        return header + json_chunk + bin_chunk


def main() -> None:
    (stone_pos, stone_col, stone_uv), (lip_pos, lip_col, lip_uv), stations = build_crack_stone_and_lip(
        GALLERY_CRACK_SEED, ORIGIN
    )
    (m_pos, m_nrm, m_col, m_uv, m_bake, m_idx), (c_pos, c_uv, c_idx) = build_sand_heap_and_core()
    s_pos, s_uv, s_afall = build_sand_grains(GALLERY_CRACK_SEED, ORIGIN, stations)
    d_pos, d_uv, d_idx = build_mound_dust_quad()

    gb = GlbBuilder()
    ARRAY_BUFFER = 34962
    ELEMENT_ARRAY_BUFFER = 34963
    UNSIGNED_BYTE = 5121
    UNSIGNED_SHORT = 5123
    FLOAT = 5126

    gb.add_mesh(
        "gallery_ceiling_opening_stone",
        {
            "POSITION": gb.add_accessor(stone_pos, FLOAT, "VEC3", ARRAY_BUFFER, include_minmax=True),
            "COLOR_0": gb.add_accessor(stone_col, UNSIGNED_BYTE, "VEC3", ARRAY_BUFFER, normalized=True),
            "TEXCOORD_0": gb.add_accessor(stone_uv, UNSIGNED_SHORT, "VEC2", ARRAY_BUFFER, normalized=True),
        },
    )
    gb.add_mesh(
        "gallery_ceiling_opening_lip",
        {
            "POSITION": gb.add_accessor(lip_pos, FLOAT, "VEC3", ARRAY_BUFFER, include_minmax=True),
            "COLOR_0": gb.add_accessor(lip_col, UNSIGNED_BYTE, "VEC3", ARRAY_BUFFER, normalized=True),
            "TEXCOORD_0": gb.add_accessor(lip_uv, UNSIGNED_SHORT, "VEC2", ARRAY_BUFFER, normalized=True),
        },
    )
    gb.add_mesh(
        "gallery_sand_mound",
        {
            "POSITION": gb.add_accessor(m_pos, FLOAT, "VEC3", ARRAY_BUFFER, include_minmax=True),
            "NORMAL": gb.add_accessor(m_nrm, FLOAT, "VEC3", ARRAY_BUFFER),
            "COLOR_0": gb.add_accessor(m_col, UNSIGNED_BYTE, "VEC4", ARRAY_BUFFER, normalized=True),
            "TEXCOORD_0": gb.add_accessor(m_uv, UNSIGNED_SHORT, "VEC2", ARRAY_BUFFER, normalized=True),
            "_ABAKE": gb.add_accessor(m_bake, FLOAT, "SCALAR", ARRAY_BUFFER),
        },
        indices=gb.add_accessor(m_idx, UNSIGNED_SHORT, "SCALAR", ELEMENT_ARRAY_BUFFER),
    )
    gb.add_mesh(
        "gallery_sand_mound_core",
        {
            "POSITION": gb.add_accessor(c_pos, FLOAT, "VEC3", ARRAY_BUFFER, include_minmax=True),
            "TEXCOORD_0": gb.add_accessor(c_uv, UNSIGNED_SHORT, "VEC2", ARRAY_BUFFER, normalized=True),
        },
        indices=gb.add_accessor(c_idx, UNSIGNED_SHORT, "SCALAR", ELEMENT_ARRAY_BUFFER),
    )
    gb.add_mesh(
        "gallery_ceiling_opening_sand",
        {
            "POSITION": gb.add_accessor(s_pos, FLOAT, "VEC3", ARRAY_BUFFER, include_minmax=True),
            "TEXCOORD_0": gb.add_accessor(s_uv, FLOAT, "VEC2", ARRAY_BUFFER),
            "_AFALL": gb.add_accessor(s_afall, UNSIGNED_SHORT, "VEC3", ARRAY_BUFFER, normalized=True),
        },
    )
    gb.add_mesh(
        "gallery_sand_mound_dust",
        {
            "POSITION": gb.add_accessor(d_pos, FLOAT, "VEC3", ARRAY_BUFFER, include_minmax=True),
            "TEXCOORD_0": gb.add_accessor(d_uv, FLOAT, "VEC2", ARRAY_BUFFER),
        },
        indices=gb.add_accessor(d_idx, UNSIGNED_SHORT, "SCALAR", ELEMENT_ARRAY_BUFFER),
    )

    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    glb_bytes = gb.to_glb()
    OUT_GLB.write_bytes(glb_bytes)
    png_bytes = build_grain_png(OUT_PNG)

    print(f"GLB: {OUT_GLB.relative_to(REPO_ROOT)} ({len(glb_bytes)} B) sha256={hashlib.sha256(glb_bytes).hexdigest()}")
    print(f"PNG: {OUT_PNG.relative_to(REPO_ROOT)} ({len(png_bytes)} B) sha256={hashlib.sha256(png_bytes).hexdigest()}")


if __name__ == "__main__":
    main()
