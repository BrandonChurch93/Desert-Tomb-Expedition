#!/usr/bin/env python3
"""
Deterministic, zero-bpy procedural builder for the Hall of Pillars grand columns,
plinths, abacus slabs, segmented architraves, flagstone floor, and recessed
side-wall relief panels (`pillars.painted-gilded-columns-and-pillars`).

Generates from scratch (no external asset reads, no bpy):
  - public/assets/pillars_treasury/hall_pillars.glb
  - public/assets/pillars_treasury/hall_pillars_normal.png (2048x2048 tangent-space)

Companion albedo and ORM maps are baked by `pipeline/pillars/bake_hall_pillars_maps.py`.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image


# ---------------------------------------------------------------------------
# Procedural noise helpers (100% deterministic, vectorized numpy)
# ---------------------------------------------------------------------------

def _hash2(ix: np.ndarray, iy: np.ndarray, seed: int = 0) -> np.ndarray:
    n = (
        ix.astype(np.uint32) * np.uint32(374761393)
        + iy.astype(np.uint32) * np.uint32(668265263)
        + np.uint32((seed * 1442695041) & 0xFFFFFFFF)
    )
    n = (n ^ (n >> np.uint32(13))) * np.uint32(1274126177)
    n = n ^ (n >> np.uint32(16))
    return n.astype(np.float32) / np.float32(4294967295.0)


def _vnoise2(x: np.ndarray, y: np.ndarray, period_x: int = 0, period_y: int = 0, seed: int = 0) -> np.ndarray:
    ix = np.floor(x).astype(np.int32)
    iy = np.floor(y).astype(np.int32)
    fx = (x - ix).astype(np.float32)
    fy = (y - iy).astype(np.float32)
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    ix1 = ix + 1
    iy1 = iy + 1
    if period_x > 0:
        ix = np.mod(ix, period_x)
        ix1 = np.mod(ix1, period_x)
    if period_y > 0:
        iy = np.mod(iy, period_y)
        iy1 = np.mod(iy1, period_y)
    a = _hash2(ix, iy, seed)
    b = _hash2(ix1, iy, seed)
    c = _hash2(ix, iy1, seed)
    d = _hash2(ix1, iy1, seed)
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy


def _fbm2(x: np.ndarray, y: np.ndarray, octaves: int = 4, period_x: int = 0, period_y: int = 0, seed: int = 0) -> np.ndarray:
    out = np.zeros_like(x, dtype=np.float32)
    amp = 0.5
    freq = 1
    norm = 0.0
    for o in range(octaves):
        px = period_x * freq if period_x > 0 else 0
        py = period_y * freq if period_y > 0 else 0
        out += amp * _vnoise2(x * freq, y * freq, px, py, seed + o * 97)
        norm += amp
        amp *= 0.5
        freq *= 2
    return out / norm


# ---------------------------------------------------------------------------
# Mesh assembly helpers
# ---------------------------------------------------------------------------

class MeshBuilder:
    def __init__(self) -> None:
        self.pos: list[np.ndarray] = []
        self.nrm: list[np.ndarray] = []
        self.uv: list[np.ndarray] = []
        self.idx: list[np.ndarray] = []
        self._vcount = 0

    def add_indexed(
        self,
        positions: np.ndarray,
        normals: np.ndarray,
        uvs: np.ndarray,
        indices: np.ndarray,
    ) -> None:
        p = np.asarray(positions, dtype=np.float32)
        n = np.asarray(normals, dtype=np.float32)
        t = np.asarray(uvs, dtype=np.float32)
        i = np.asarray(indices, dtype=np.uint32) + np.uint32(self._vcount)
        self.pos.append(p)
        self.nrm.append(n)
        self.uv.append(t)
        self.idx.append(i)
        self._vcount += len(p)

    def add_box(
        self,
        x0: float, x1: float,
        y0: float, y1: float,
        z0: float, z1: float,
        u0: float, u1: float,
        v0: float, v1: float,
    ) -> None:
        # 6 faces, outward CCW winding
        faces = [
            # +X
            ([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], (1, 0, 0)),
            # -X
            ([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], (-1, 0, 0)),
            # +Y
            ([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], (0, 1, 0)),
            # -Y
            ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (0, -1, 0)),
            # +Z
            ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1)),
            # -Z
            ([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], (0, 0, -1)),
        ]
        fuv = [(u0, v1), (u1, v1), (u1, v0), (u0, v0)]
        ps, ns, ts, ix = [], [], [], []
        base = 0
        for verts, norm in faces:
            for k, vtx in enumerate(verts):
                ps.append(vtx)
                ns.append(norm)
                ts.append(fuv[k])
            ix.extend([base, base + 1, base + 2, base, base + 2, base + 3])
            base += 4
        self.add_indexed(np.array(ps), np.array(ns), np.array(ts), np.array(ix))

    def build_arrays(self) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
        return (
            np.concatenate(self.pos, axis=0).astype(np.float32),
            np.concatenate(self.nrm, axis=0).astype(np.float32),
            np.concatenate(self.uv, axis=0).astype(np.float32),
            np.concatenate(self.idx, axis=0).astype(np.uint32),
        )


def _add_lathe(
    mb: MeshBuilder,
    cx: float,
    cz: float,
    rings: list[tuple[float, float, float]],  # (y, r, v)
    segs: int,
    u0: float,
    u1: float,
    hard_rings: set[int] | None = None,
) -> None:
    """Build a smooth-normal UV-mapped lathe surface with optional top/bottom caps."""
    n_rings = len(rings)
    cols = segs + 1
    angles = np.linspace(0.0, 2.0 * math.pi, cols, dtype=np.float32)
    ca = np.cos(angles)
    sa = np.sin(angles)
    us = np.linspace(u0, u1, cols, dtype=np.float32)

    # Compute ring radial/vertical tangents for smooth outward normals
    ys = np.array([r[0] for r in rings], dtype=np.float32)
    rs = np.array([r[1] for r in rings], dtype=np.float32)
    vs = np.array([r[2] for r in rings], dtype=np.float32)

    nr = np.zeros(n_rings, dtype=np.float32)
    ny = np.zeros(n_rings, dtype=np.float32)
    for k in range(n_rings):
        if k == 0:
            dy = ys[1] - ys[0]
            dr = rs[1] - rs[0]
        elif k == n_rings - 1:
            dy = ys[k] - ys[k - 1]
            dr = rs[k] - rs[k - 1]
        else:
            dy = ys[k + 1] - ys[k - 1]
            dr = rs[k + 1] - rs[k - 1]
        # Outward normal for (r(t), y(t)) moving upward: (dy, -dr)
        length = math.hypot(float(dy), float(dr))
        if length < 1e-6:
            nr[k], ny[k] = 1.0, 0.0
        else:
            nr[k] = float(dy) / length
            ny[k] = -float(dr) / length

    positions = np.zeros((n_rings * cols, 3), dtype=np.float32)
    normals = np.zeros((n_rings * cols, 3), dtype=np.float32)
    uvs = np.zeros((n_rings * cols, 2), dtype=np.float32)

    for k in range(n_rings):
        off = k * cols
        positions[off:off + cols, 0] = cx + rs[k] * ca
        positions[off:off + cols, 1] = ys[k]
        positions[off:off + cols, 2] = cz + rs[k] * sa
        normals[off:off + cols, 0] = nr[k] * ca
        normals[off:off + cols, 1] = ny[k]
        normals[off:off + cols, 2] = nr[k] * sa
        uvs[off:off + cols, 0] = us
        uvs[off:off + cols, 1] = vs[k]

    indices = []
    for k in range(n_rings - 1):
        r0 = k * cols
        r1 = (k + 1) * cols
        for s in range(segs):
            a = r0 + s
            b = r0 + s + 1
            c = r1 + s + 1
            d = r1 + s
            # Outward CCW looking from outside (angles increase from +X toward +Z = clockwise from +Y)
            indices.extend([a, c, b, a, d, c])

    mb.add_indexed(positions, normals, uvs, np.array(indices, dtype=np.uint32))


def build_hall_pillars_mesh() -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    mb = MeshBuilder()

    # 1. Flagstone Floor: X in [-5.0, 5.0], Z in [-53.0, -28.0], 21 x 51 grid at exact y = -3.485
    # Exact y = -3.485 matches e226ab1c / 3d068223 so 3D floor_debris_unit pebbles and sand_drifts sit cleanly above the slab.
    nx, nz = 21, 51
    xs = np.linspace(-5.0, 5.0, nx, dtype=np.float32)
    zs = np.linspace(-53.0, -28.0, nz, dtype=np.float32)
    gx, gz = np.meshgrid(xs, zs, indexing="xy")  # (nz, nx)
    gy = np.full_like(gx, -3.485, dtype=np.float32)
    fnx = np.zeros_like(gy)
    fny = np.ones_like(gy)
    fnz = np.zeros_like(gy)
    fpos = np.stack([gx, gy, gz], axis=-1).reshape(-1, 3)
    fnrm = np.stack([fnx, fny, fnz], axis=-1).reshape(-1, 3)
    fu = np.linspace(0.31396484, 0.7114258, nx, dtype=np.float32)
    fv = np.linspace(0.00146484, 0.99853516, nz, dtype=np.float32)
    fgu, fgv = np.meshgrid(fu, fv, indexing="xy")
    fuv = np.stack([fgu, fgv], axis=-1).reshape(-1, 2)
    fidx = []
    for iz in range(nz - 1):
        for ix in range(nx - 1):
            a = iz * nx + ix
            b = a + 1
            c = a + nx + 1
            d = a + nx
            # +Y upward CCW: (a, d, c), (a, c, b) since z increases with iz
            fidx.extend([a, d, c, a, c, b])
    mb.add_indexed(fpos, fnrm, fuv, np.array(fidx, dtype=np.uint32))

    # 2. Eight Grand Painted & Gilded Lotus Columns
    col_x = [-3.90, 3.90]
    col_z = [-31.50, -37.00, -42.50, -48.00]
    col_profile_yr = [
        (-3.000, 0.920),
        (-2.750, 0.955),
        (-2.300, 0.950),
        (-1.450, 0.900),
        (-0.300, 0.875),
        (1.200, 0.860),
        (2.900, 0.855),
        (3.250, 0.860),
        (3.300, 0.900),
        (3.360, 0.900),
        (3.420, 0.860),
        (3.600, 0.870),
        (4.000, 0.930),
        (4.350, 1.060),
        (4.600, 1.220),
        (4.670, 1.280),
        (4.750, 1.260),
    ]
    v_top = 0.0014648438
    v_bot = 0.99853516
    col_rings = [
        (y, r, v_top + (v_bot - v_top) * (4.750 - y) / 7.750)
        for (y, r) in col_profile_yr
    ]

    for cx in col_x:
        for cz in col_z:
            # Column shaft + flaring lotus capital
            _add_lathe(mb, cx, cz, col_rings, segs=36, u0=0.0014648438, u1=0.31103516)
            # Flat top cap of lotus capital (y = 4.750, r = 1.260 -> 0.700)
            _add_lathe(
                mb, cx, cz,
                [(4.750, 1.260, 0.0068), (4.750, 0.700, 0.0015)],
                segs=36, u0=0.0014648438, u1=0.31103516,
            )

            # 3. Round Column Plinth (y = -3.485 .. -2.988)
            plinth_rings = [
                (-3.485, 1.130, 0.9980),
                (-3.380, 1.148, 0.9500),
                (-3.060, 1.150, 0.7800),
                (-2.988, 1.100, 0.7150),
                (-2.988, 0.800, 0.6860),
            ]
            _add_lathe(mb, cx, cz, plinth_rings, segs=28, u0=0.7140, u1=0.9980)

            # 4. Square Abacus Slab (1.60 x 0.25 x 1.60 m, y = 4.75 .. 5.00)
            mb.add_box(
                cx - 0.80, cx + 0.80,
                4.75, 5.00,
                cz - 0.80, cz + 0.80,
                0.7286, 0.9451, 0.6851, 0.9689,
            )

    # 5. Two Segmented Longitudinal Architraves (X = +/- [3.30, 4.50], Y = [4.95, 5.50], Z = [-53, -28])
    z_breaks = [-53.0, -50.33, -44.61, -39.84, -33.45, -29.69, -28.0]
    for side in (-1.0, 1.0):
        x0 = 3.30 if side > 0 else -4.50
        x1 = 4.50 if side > 0 else -3.30
        for i in range(len(z_breaks) - 1):
            za = z_breaks[i] + (0.02 if i > 0 else 0.0)
            zb = z_breaks[i + 1] - (0.02 if i < len(z_breaks) - 2 else 0.0)
            mb.add_box(
                x0, x1,
                4.95, 5.50,
                za, zb,
                0.7270, 0.9985, 0.6851, 0.9794,
            )

    # 6. Six Recessed Side-Wall Relief Panels (3 per side at X = +/- 4.95, Y = [-2.20, 2.80])
    panel_z = [(-47.35, -43.15), (-41.85, -37.65), (-36.35, -32.15)]
    for side in (-1.0, 1.0):
        px = 4.95 if side > 0 else -4.95
        nx_dir = -1.0 if side > 0 else 1.0
        for za, zb in panel_z:
            if side > 0:
                verts = [(px, -2.20, za), (px, -2.20, zb), (px, 2.80, zb), (px, 2.80, za)]
            else:
                verts = [(px, -2.20, zb), (px, -2.20, za), (px, 2.80, za), (px, 2.80, zb)]
            nrms = [(nx_dir, 0.0, 0.0)] * 4
            uvs = [(0.7145, 0.6835), (0.9980, 0.6835), (0.9980, 0.0020), (0.7145, 0.0020)]
            mb.add_indexed(
                np.array(verts), np.array(nrms), np.array(uvs),
                np.array([0, 1, 2, 0, 2, 3], dtype=np.uint32),
            )

    return mb.build_arrays()


# ---------------------------------------------------------------------------
# GLB serializer (glTF 2.0 binary, single mesh `hall_pillars`, zero materials)
# ---------------------------------------------------------------------------

def write_glb(
    out_path: Path,
    pos: np.ndarray,
    nrm: np.ndarray,
    uv: np.ndarray,
    idx: np.ndarray,
) -> None:
    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b + (b"\x00" * (4 - rem) if rem else b"")

    pos_b = pad4(pos.astype("<f4").tobytes())
    nrm_b = pad4(nrm.astype("<f4").tobytes())
    uv_b = pad4(uv.astype("<f4").tobytes())
    if len(pos) < 65536:
        idx_arr = idx.astype("<u2")
        idx_ctype = 5123
    else:
        idx_arr = idx.astype("<u4")
        idx_ctype = 5125
    idx_b = pad4(idx_arr.tobytes())

    off_pos = 0
    off_nrm = off_pos + len(pos_b)
    off_uv = off_nrm + len(nrm_b)
    off_idx = off_uv + len(uv_b)
    bin_blob = pos_b + nrm_b + uv_b + idx_b

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/pillars/build_hall_pillars.py"},
        "scene": 0,
        "scenes": [{"name": "Scene", "nodes": [0]}],
        "nodes": [{"name": "hall_pillars", "mesh": 0}],
        "meshes": [
            {
                "name": "hall_pillars",
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                        "indices": 3,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": off_pos, "byteLength": len(pos_b), "target": 34962},
            {"buffer": 0, "byteOffset": off_nrm, "byteLength": len(nrm_b), "target": 34962},
            {"buffer": 0, "byteOffset": off_uv, "byteLength": len(uv_b), "target": 34962},
            {"buffer": 0, "byteOffset": off_idx, "byteLength": len(idx_b), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": int(len(pos)),
                "type": "VEC3",
                "min": [float(v) for v in pos.min(axis=0)],
                "max": [float(v) for v in pos.max(axis=0)],
            },
            {
                "bufferView": 1,
                "componentType": 5126,
                "count": int(len(nrm)),
                "type": "VEC3",
            },
            {
                "bufferView": 2,
                "componentType": 5126,
                "count": int(len(uv)),
                "type": "VEC2",
            },
            {
                "bufferView": 3,
                "componentType": idx_ctype,
                "count": int(len(idx_arr)),
                "type": "SCALAR",
            },
        ],
    }

    json_b = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    rem = len(json_b) % 4
    if rem:
        json_b += b" " * (4 - rem)

    total_len = 12 + 8 + len(json_b) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    chunk0 = struct.pack("<II", len(json_b), 0x4E4F534A) + json_b
    chunk1 = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob
    out_path.write_bytes(header + chunk0 + chunk1)


# ---------------------------------------------------------------------------
# Procedural 2048x2048 Tangent-Space Normal Map (aligned to hall_pillars UV)
# ---------------------------------------------------------------------------

def build_hall_pillars_normal(size: int = 2048) -> Image.Image:
    # UV coordinates: u in [0, 1] left->right, v in [0, 1] top->bottom
    lin = (np.arange(size, dtype=np.float32) + 0.5) / float(size)
    u, v = np.meshgrid(lin, lin, indexing="xy")

    height = np.zeros((size, size), dtype=np.float32)

    # --- Region 1: Column strip (u in [0.0, 0.3125]) ---
    col_mask = u < 0.3125
    cu = np.clip(u / 0.3125, 0.0, 1.0)  # wraps 0..1 around column circumference
    cv = v

    # Seamless angular coordinate for column noise
    ang = cu * (2.0 * math.pi)
    col_h = np.zeros((size, size), dtype=np.float32)

    # 1a. Lotus capital petals (v in 0.00..0.175): 18 radiating fluted petals
    cap_w = np.clip((0.180 - cv) / 0.025, 0.0, 1.0) * np.clip(cv / 0.015, 0.0, 1.0)
    petal_phase = np.abs(np.sin(ang * 9.0))  # 18 petals around circumference
    petal_rib = np.power(petal_phase, 0.65)
    petal_midrib = np.exp(-np.square((np.mod(cu * 18.0, 1.0) - 0.5) * 14.0)) * 0.25
    col_h += cap_w * (0.55 * petal_rib + petal_midrib)

    # 1b. Necking astragal / torus rings (v in 0.172..0.210)
    for vc, hw, amp in [(0.176, 0.006, 0.55), (0.189, 0.007, 0.65), (0.203, 0.006, 0.50)]:
        col_h += amp * np.exp(-np.square((cv - vc) / hw))

    # 1c. Upper painted chevron & cartouche frieze (v in 0.210..0.372)
    frieze_w = np.clip((cv - 0.208) / 0.012, 0.0, 1.0) * np.clip((0.374 - cv) / 0.012, 0.0, 1.0)
    chev_tri = np.abs(np.mod(cu * 24.0 + cv * 18.0, 1.0) - 0.5) * 2.0
    reg_grooves = np.sin(cv * 2.0 * math.pi * 22.0) * 0.28
    vert_seams = np.exp(-np.square(np.sin(ang * 6.0) * 10.0)) * -0.35
    col_h += frieze_w * (0.30 * chev_tri + reg_grooves + vert_seams)

    # 1d. Burnished hammered gold central shaft (v in 0.372..0.660)
    gold_w = np.clip((cv - 0.370) / 0.010, 0.0, 1.0) * np.clip((0.662 - cv) / 0.010, 0.0, 1.0)
    hammer = _fbm2(cu * 96.0, cv * 240.0, octaves=3, period_x=96, seed=31)
    # Subtle engraved horizontal gold collar bands
    gold_bands = (
        -0.45 * np.exp(-np.square((cv - 0.375) / 0.0035))
        - 0.35 * np.exp(-np.square((cv - 0.485) / 0.0030))
        - 0.35 * np.exp(-np.square((cv - 0.575) / 0.0030))
        - 0.45 * np.exp(-np.square((cv - 0.656) / 0.0035))
    )
    col_h += gold_w * (0.28 * (hammer - 0.5) + gold_bands)

    # 1e. Lower lotus-bud & chevron register (v in 0.660..0.855)
    low_w = np.clip((cv - 0.658) / 0.012, 0.0, 1.0) * np.clip((0.858 - cv) / 0.015, 0.0, 1.0)
    low_ribs = np.power(np.abs(np.sin(ang * 12.0)), 0.75) * 0.42
    low_bands = np.sin(cv * 2.0 * math.pi * 16.0) * 0.22
    col_h += low_w * (low_ribs + low_bands)

    # 1f. Lower sandstone shaft base & soot zone (v in 0.855..1.00)
    base_w = np.clip((cv - 0.850) / 0.018, 0.0, 1.0)
    base_stone = _fbm2(cu * 48.0, cv * 128.0, octaves=4, period_x=48, seed=73)
    col_h += base_w * (0.55 * (base_stone - 0.5))

    # Universal crisp sandstone/gesso micro-grain + weathered vertical/diagonal shaft cracks & gouges
    col_micro = _fbm2(cu * 128.0, cv * 320.0, octaves=2, period_x=128, seed=101)
    # Sharp ridged fractures on upper & mid gilded column shafts (crisp weathered cracks & gouges)
    crack_warp_u = (_fbm2(cu * 16.0, cv * 32.0, octaves=3, period_x=16, seed=131) - 0.5) * 0.08
    crack_warp_v = (_fbm2(cu * 16.0, cv * 32.0, octaves=3, period_x=16, seed=137) - 0.5) * 0.04
    cr1 = 1.0 - np.abs(_vnoise2((cu + crack_warp_u) * 18.0, (cv + crack_warp_v) * 26.0, period_x=18, seed=149) * 2.0 - 1.0)
    cr2 = 1.0 - np.abs(_vnoise2((cu - crack_warp_u) * 32.0, (cv + crack_warp_v) * 58.0, period_x=32, seed=151) * 2.0 - 1.0)
    cr_mask = np.clip((_fbm2(cu * 8.0, cv * 14.0, octaves=2, period_x=8, seed=157) - 0.42) * 3.0, 0.0, 1.0)
    col_cracks = -0.65 * (np.power(np.clip(cr1, 0.0, 1.0), 14.0) + 0.55 * np.power(np.clip(cr2, 0.0, 1.0), 16.0)) * cr_mask
    # Occasional chipped plaster/stone gouge pockets along column shaft
    gouge_n = _fbm2(cu * 24.0, cv * 64.0, octaves=3, period_x=24, seed=163)
    col_gouges = -0.42 * np.clip((0.30 - gouge_n) / 0.10, 0.0, 1.0)
    col_h += 0.12 * (col_micro - 0.5) + col_cracks + col_gouges
    height = np.where(col_mask, col_h, height)

    # --- Region 2: Flagstone Floor strip (u in [0.3125, 0.7125]) ---
    fl_mask = (u >= 0.3125) & (u < 0.7125)
    fu = (u - 0.3125) / 0.4000
    fv = v
    # Crisp staggered sandstone flagstone ashlar joints + weathered stone fractures + sandstone grain
    fl_broad = _fbm2(fu * 14.0, fv * 36.0, octaves=3, seed=41)
    fl_grain = _fbm2(fu * 72.0, fv * 180.0, octaves=3, seed=53)
    # Staggered flagstone courses (7 across hall width x 22 along hall length)
    row_f = fv * 22.0
    row_i = np.floor(row_f)
    stagger = np.mod(row_i, 2.0) * 0.5
    col_f = fu * 7.0 + stagger
    jw_u = (_vnoise2(fu * 28.0, fv * 64.0, seed=61) - 0.5) * 0.045
    jw_v = (_vnoise2(fu * 28.0, fv * 64.0, seed=67) - 0.5) * 0.045
    du_joint = np.abs(np.mod(col_f + jw_u, 1.0) - 0.5) * 2.0
    dv_joint = np.abs(np.mod(row_f + jw_v, 1.0) - 0.5) * 2.0
    joint_u = np.clip((du_joint - 0.935) / 0.065, 0.0, 1.0)
    joint_v = np.clip((dv_joint - 0.940) / 0.060, 0.0, 1.0)
    fl_grout = -0.65 * np.maximum(joint_u, joint_v)
    # Jagged diagonal flagstone cracks
    fcr = 1.0 - np.abs(_vnoise2(fu * 16.0 + jw_u * 4.0, fv * 40.0 + jw_v * 4.0, seed=71) * 2.0 - 1.0)
    fcr_gate = np.clip((_fbm2(fu * 7.0, fv * 18.0, octaves=2, seed=79) - 0.44) * 3.2, 0.0, 1.0)
    fl_cracks = -0.58 * np.power(np.clip(fcr, 0.0, 1.0), 14.0) * fcr_gate
    fl_h = 0.24 * (fl_broad - 0.5) + 0.24 * (fl_grain - 0.5) + fl_grout + fl_cracks
    height = np.where(fl_mask, fl_h, height)

    # --- Region 3: Wall relief panels (u >= 0.7125, v < 0.6845) ---
    wp_mask = (u >= 0.7125) & (v < 0.6845)
    wu = (u - 0.7125) / 0.2875
    wv = v / 0.6845
    # Deeply recessed border frame + crisp carved relief registers & weathered stone pitting
    frame_d = np.minimum(np.minimum(wu, 1.0 - wu), np.minimum(wv, 1.0 - wv))
    frame_h = np.where(frame_d < 0.055, 0.65, 0.0)
    reg_groove = -0.55 * np.exp(-np.square(np.sin(wv * math.pi * 4.0) * 16.0))
    relief_motif = 0.40 * np.sin(wu * 2.0 * math.pi * 6.0) * np.sin(wv * 2.0 * math.pi * 8.0)
    relief_fine = 0.22 * np.sin(wu * 2.0 * math.pi * 18.0) * np.cos(wv * 2.0 * math.pi * 24.0)
    wp_stone = _fbm2(wu * 72.0, wv * 144.0, octaves=3, seed=89)
    wp_h = frame_h + reg_groove + relief_motif + relief_fine + 0.42 * (wp_stone - 0.5)
    height = np.where(wp_mask, wp_h, height)

    # --- Region 4: Plinths, Abacus & Architraves (u >= 0.7125, v >= 0.6845) ---
    st_mask = (u >= 0.7125) & (v >= 0.6845)
    su = (u - 0.7125) / 0.2875
    sv = (v - 0.6845) / 0.3155
    # Dressed sandstone blocks + crisp mortar seams + sharp chisel tooling & pitted stone grain
    chisel = 0.24 * np.sin(sv * 2.0 * math.pi * 44.0 + _vnoise2(su * 24.0, sv * 24.0, seed=11) * 2.0)
    st_grain = _fbm2(su * 72.0, sv * 72.0, octaves=3, seed=113)
    st_seam = -0.58 * np.exp(-np.square(np.sin(sv * math.pi * 6.0) * 18.0))
    st_h = chisel + st_seam + 0.56 * (st_grain - 0.5)
    height = np.where(st_mask, st_h, height)

    # Convert heightfield to tangent-space normal map (OpenGL +Y up)
    strength = 2.6
    gx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * (0.5 * strength)
    gy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * (0.5 * strength)
    nx = -gx
    ny = gy
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    nx *= inv_len
    ny *= inv_len
    nz *= inv_len

    rgb = np.empty((size, size, 3), dtype=np.uint8)
    rgb[..., 0] = np.clip(np.round((nx * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8)
    rgb[..., 1] = np.clip(np.round((ny * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8)
    rgb[..., 2] = np.clip(np.round((nz * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8)
    return Image.fromarray(rgb, mode="RGB")


def _sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:16]


def main() -> None:
    repo = Path(__file__).resolve().parents[2]
    out_dir = repo / "public" / "assets" / "pillars_treasury"
    glb_path = out_dir / "hall_pillars.glb"
    nrm_path = out_dir / "hall_pillars_normal.png"

    pos, nrm, uv, idx = build_hall_pillars_mesh()
    write_glb(glb_path, pos, nrm, uv, idx)

    normal_img = build_hall_pillars_normal(2048)
    normal_img.save(nrm_path, format="PNG", optimize=True)

    print(
        f"Wrote {glb_path.name}: {glb_path.stat().st_size} B "
        f"({len(pos)} verts, {len(idx)//3} tris, sha256={_sha256(glb_path)})"
    )
    print(
        f"Wrote {nrm_path.name}: {nrm_path.stat().st_size} B "
        f"({normal_img.size[0]}x{normal_img.size[1]}, sha256={_sha256(nrm_path)})"
    )


if __name__ == "__main__":
    main()
