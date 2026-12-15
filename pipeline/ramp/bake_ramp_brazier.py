#!/usr/bin/env python3
"""
Deterministic generator for Entry Ramp C2 (`ramp.braziers-and-fire-bowls`).
Produces:
  - public/assets/ramp/ramp_brazier.glb        (meshes: ramp_brazier_body, ramp_brazier_embers)
  - public/assets/ramp/ramp_brazier_flame.glb  (mesh: ramp_brazier_flame_tongue)
  - public/assets/ramp/ramp_brazier_albedo.webp
  - public/assets/ramp/ramp_brazier_normal.webp
  - public/assets/ramp/ramp_brazier_roughness.webp
  - public/assets/ramp/ramp_brazier_emissive.webp

Pure Python + NumPy + Pillow. Zero randomness, zero timestamps: two runs produce identical SHA-256 hashes.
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

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "ramp"

# Exact layout constants from src/world/ramp/spec.ts (RAMP_BRAZIER)
BX, BY, BZ = 1.85, -0.136, -5.324


def sand_lift_at(wx: float, wz: float) -> float:
    tx = max(0.0, min(1.0, (wx - 0.96) / (2.02 - 0.96)))
    return 0.014 + 0.052 * tx * tx * (1.0 + 0.16 * math.sin(wz * 0.75 + 4.10))


class MeshBuilder:
    def __init__(self) -> None:
        self.positions: List[Tuple[float, float, float]] = []
        self.normals: List[Tuple[float, float, float]] = []
        self.uvs: List[Tuple[float, float]] = []
        self.indices: List[int] = []

    def add_mesh(
        self,
        pos: np.ndarray,
        nrm: np.ndarray,
        uv: np.ndarray,
        idx: np.ndarray,
    ) -> None:
        base = len(self.positions)
        for p in pos:
            self.positions.append((float(p[0]), float(p[1]), float(p[2])))
        for n in nrm:
            self.normals.append((float(n[0]), float(n[1]), float(n[2])))
        for t in uv:
            self.uvs.append((float(t[0]), float(t[1])))
        for i in idx:
            self.indices.append(base + int(i))

    def to_arrays(self) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
        pos = np.asarray(self.positions, dtype=np.float32)
        nrm = np.asarray(self.normals, dtype=np.float32)
        # Re-normalize defensively
        lens = np.linalg.norm(nrm, axis=1, keepdims=True)
        lens = np.where(lens < 1e-8, 1.0, lens)
        nrm = (nrm / lens).astype(np.float32)
        uv = np.asarray(self.uvs, dtype=np.float32)
        idx = np.asarray(self.indices, dtype=np.uint32)
        return pos, nrm, uv, idx


def make_lathe(
    profile: List[Tuple[float, float]],
    radial_segs: int,
    v_min: float,
    v_max: float,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    n_p = len(profile)
    # Compute smooth profile tangents in (r, y)
    prof_n = []
    for i in range(n_p):
        if i == 0:
            dr = profile[1][0] - profile[0][0]
            dy = profile[1][1] - profile[0][1]
        elif i == n_p - 1:
            dr = profile[-1][0] - profile[-2][0]
            dy = profile[-1][1] - profile[-2][1]
        else:
            dr = profile[i + 1][0] - profile[i - 1][0]
            dy = profile[i + 1][1] - profile[i - 1][1]
        # Outward normal for profile going bottom->outer->lip->inner->center: (dy, -dr)
        ln = math.hypot(dr, dy)
        if ln < 1e-8:
            prof_n.append((0.0, 1.0))
        else:
            prof_n.append((dy / ln, -dr / ln))

    # Cumulative arc length for smooth V
    arc = [0.0]
    for i in range(1, n_p):
        arc.append(arc[-1] + math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]))
    total_arc = max(arc[-1], 1e-6)

    pos = []
    nrm = []
    uv = []
    idx = []
    for j in range(radial_segs + 1):
        u = j / radial_segs
        ang = u * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        for i, (r, y) in enumerate(profile):
            x = r * ca
            z = r * sa
            nr, ny = prof_n[i]
            nx, nz = nr * ca, nr * sa
            # Map v: outer bowl y=0.22..0.502 -> v_min..v_max, inner bowl -> upper rim band
            if i <= 8:
                t = max(0.0, min(1.0, (y - 0.22) / (0.505 - 0.22)))
                v = v_min + t * (v_max - v_min)
            else:
                # Inner bowl wall gets warm fire-lit rim/inner band (v = 0.86..0.96)
                t_in = (i - 8) / max(1, (n_p - 1 - 8))
                v = 0.96 - t_in * 0.10
            pos.append((x, y, z))
            nrm.append((nx, ny, nz))
            uv.append((u, v))

    stride = n_p
    for j in range(radial_segs):
        for i in range(n_p - 1):
            a = j * stride + i
            b = (j + 1) * stride + i
            c = (j + 1) * stride + (i + 1)
            d = j * stride + (i + 1)
            idx.extend([a, d, b, b, d, c])

    return (
        np.asarray(pos, dtype=np.float32),
        np.asarray(nrm, dtype=np.float32),
        np.asarray(uv, dtype=np.float32),
        np.asarray(idx, dtype=np.uint32),
    )


def make_torus(
    R: float,
    r: float,
    tubular_segs: int,
    radial_segs: int,
    arc: float = math.tau,
    u_range: Tuple[float, float] = (0.0, 1.0),
    v_range: Tuple[float, float] = (0.88, 0.98),
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Torus in XY plane (like Three.js TorusGeometry) before caller rotates/translates."""
    pos, nrm, uv, idx = [], [], [], []
    for j in range(radial_segs + 1):
        v_t = j / radial_segs
        phi = v_t * math.tau
        cp, sp = math.cos(phi), math.sin(phi)
        for i in range(tubular_segs + 1):
            u_t = i / tubular_segs
            theta = u_t * arc
            ct, st = math.cos(theta), math.sin(theta)
            x = (R + r * cp) * ct
            y = (R + r * cp) * st
            z = r * sp
            nx = cp * ct
            ny = cp * st
            nz = sp
            pos.append((x, y, z))
            nrm.append((nx, ny, nz))
            uv.append((u_range[0] + u_t * (u_range[1] - u_range[0]), v_range[0] + v_t * (v_range[1] - v_range[0])))

    stride = tubular_segs + 1
    for j in range(radial_segs):
        for i in range(tubular_segs):
            a = j * stride + i
            b = (j + 1) * stride + i
            c = (j + 1) * stride + (i + 1)
            d = j * stride + (i + 1)
            idx.extend([a, b, d, b, c, d])

    return (
        np.asarray(pos, dtype=np.float32),
        np.asarray(nrm, dtype=np.float32),
        np.asarray(uv, dtype=np.float32),
        np.asarray(idx, dtype=np.uint32),
    )


def make_cylinder_between(
    p1: np.ndarray,
    p2: np.ndarray,
    r_bot: float,
    r_top: float,
    radial_segs: int,
    u_range: Tuple[float, float] = (0.04, 0.62),
    y_to_v: bool = True,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    axis = p2 - p1
    length = float(np.linalg.norm(axis))
    up = axis / max(length, 1e-8)
    ref = np.array([1.0, 0.0, 0.0], dtype=np.float32) if abs(up[0]) < 0.9 else np.array([0.0, 0.0, 1.0], dtype=np.float32)
    t1 = np.cross(up, ref)
    t1 /= max(float(np.linalg.norm(t1)), 1e-8)
    t2 = np.cross(up, t1)

    pos, nrm, uv, idx = [], [], [], []
    height_segs = 4
    for h_i in range(height_segs + 1):
        ht = h_i / height_segs
        center = p1 + axis * ht
        rad = r_bot + (r_top - r_bot) * ht
        for j in range(radial_segs + 1):
            ut = j / radial_segs
            ang = ut * math.tau
            radial = math.cos(ang) * t1 + math.sin(ang) * t2
            pt = center + radial * rad
            u = u_range[0] + ut * (u_range[1] - u_range[0])
            if y_to_v:
                v = 0.02 + max(0.0, min(1.0, (float(pt[1]) + 0.52) / 0.86)) * 0.46
            else:
                v = 0.02 + ht * 0.46
            pos.append(pt)
            nrm.append(radial)
            uv.append((u, v))

    stride = radial_segs + 1
    for h_i in range(height_segs):
        for j in range(radial_segs):
            a = h_i * stride + j
            b = (h_i + 1) * stride + j
            c = (h_i + 1) * stride + (j + 1)
            d = h_i * stride + (j + 1)
            idx.extend([a, d, b, b, d, c])

    return (
        np.asarray(pos, dtype=np.float32),
        np.asarray(nrm, dtype=np.float32),
        np.asarray(uv, dtype=np.float32),
        np.asarray(idx, dtype=np.uint32),
    )


def rot_x(a: float) -> np.ndarray:
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], dtype=np.float32)


def rot_y(a: float) -> np.ndarray:
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=np.float32)


def rot_z(a: float) -> np.ndarray:
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], dtype=np.float32)


def transform_mesh(
    pos: np.ndarray,
    nrm: np.ndarray,
    R: np.ndarray,
    t: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> Tuple[np.ndarray, np.ndarray]:
    new_pos = (pos @ R.T) + np.asarray(t, dtype=np.float32)
    new_nrm = nrm @ R.T
    return new_pos.astype(np.float32), new_nrm.astype(np.float32)


def build_brazier_body() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    mb = MeshBuilder()

    # 1. Hammered antique bronze bowl (matches createRampHeroBrazier bowlProfile exactly)
    bowl_profile = [
        (0.0, 0.22),
        (0.095, 0.225),
        (0.135, 0.26),
        (0.195, 0.315),
        (0.245, 0.385),
        (0.280, 0.445),
        (0.294, 0.482),
        (0.292, 0.496),
        (0.276, 0.502),
        (0.252, 0.495),
        (0.225, 0.455),
        (0.170, 0.380),
        (0.0, 0.365),
    ]
    mb.add_mesh(*make_lathe(bowl_profile, 32, 0.52, 0.90))

    # 2. Rolled bronze rim torus
    p, n, uv, idx = make_torus(0.292, 0.021, 32, 10, math.tau, (0.0, 1.0), (0.89, 0.99))
    p, n = transform_mesh(p, n, rot_x(math.pi / 2), (0.0, 0.506, 0.0))
    mb.add_mesh(p, n, uv, idx)

    # 3. Bronze collar ring under bowl
    p, n, uv, idx = make_torus(0.232, 0.013, 24, 8, math.tau, (0.0, 1.0), (0.53, 0.60))
    p, n = transform_mesh(p, n, rot_x(math.pi / 2), (0.0, 0.385, 0.0))
    mb.add_mesh(p, n, uv, idx)

    # 4. Tripod lower ring
    p, n, uv, idx = make_torus(0.195, 0.011, 20, 6, math.tau, (0.04, 0.62), (0.14, 0.22))
    p, n = transform_mesh(p, n, rot_x(math.pi / 2), (0.0, -0.24, 0.0))
    mb.add_mesh(p, n, uv, idx)

    # 5. Three tripod legs + outward-curled scroll feet planted flush on the sloped sand
    top_pts: List[np.ndarray] = []
    bot_pts: List[np.ndarray] = []
    tripod_base_angle = 0.85
    foot_radius = 0.028

    for i in range(3):
        a = (i / 3.0) * math.tau + tripod_base_angle
        fx = math.cos(a) * 0.275
        fz = math.sin(a) * 0.275
        ground_y_local = 0.125 * (BZ + fz) + sand_lift_at(BX + fx, BZ + fz) - BY
        p_top = np.array([math.cos(a) * 0.165, 0.33, math.sin(a) * 0.165], dtype=np.float32)
        p_bot = np.array([fx, ground_y_local + 0.010, fz], dtype=np.float32)
        top_pts.append(p_top)
        bot_pts.append(p_bot)

        mb.add_mesh(*make_cylinder_between(p_bot, p_top, 0.017, 0.014, 8))

        # Scroll foot curling outward and upward
        fp, fn, fuv, fidx = make_torus(foot_radius, 0.010, 10, 6, math.pi * 0.95, (0.04, 0.30), (0.02, 0.10))
        R_foot = rot_y(-a) @ rot_z(-math.pi * 0.95)
        fp, fn = transform_mesh(
            fp,
            fn,
            R_foot,
            (
                float(p_bot[0]) + math.cos(a) * foot_radius,
                float(p_bot[1]) + foot_radius,
                float(p_bot[2]) + math.sin(a) * foot_radius,
            ),
        )
        mb.add_mesh(fp, fn, fuv, fidx)

    # 6. Six crossed X-struts between tripod legs
    for i in range(3):
        j = (i + 1) % 3
        a_hi = top_pts[i] * 0.86 + bot_pts[i] * 0.14
        b_lo = top_pts[j] * 0.28 + bot_pts[j] * 0.72
        b_hi = top_pts[j] * 0.86 + bot_pts[j] * 0.14
        a_lo = top_pts[i] * 0.28 + bot_pts[i] * 0.72
        mb.add_mesh(*make_cylinder_between(a_hi, b_lo, 0.0085, 0.0085, 6))
        mb.add_mesh(*make_cylinder_between(b_hi, a_lo, 0.0085, 0.0085, 6))

    return mb.to_arrays()


def build_ember_bed() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Sculpted glowing charcoal dome + 18 faceted ember coals nested inside the bowl."""
    mb = MeshBuilder()

    # Base charcoal mound dome (y = 0.42..0.478, r = 0..0.242)
    rings = 8
    segs = 24
    pos, nrm, uv, idx = [], [], [], []
    for ri in range(rings + 1):
        rt = ri / rings
        rad = 0.242 * rt
        for j in range(segs + 1):
            ang = (j / segs) * math.tau
            ca, sa = math.cos(ang), math.sin(ang)
            x = rad * ca
            z = rad * sa
            ripple = 0.008 * math.sin(ang * 5.0 + rt * 9.0) * math.cos(ang * 3.0 - rt * 7.0) * (1.0 - 0.5 * rt)
            y = 0.422 + 0.052 * (1.0 - rt * rt) + ripple
            nx = ca * rt * 0.55
            nz = sa * rt * 0.55
            ny = 1.0
            ln = math.sqrt(nx * nx + ny * ny + nz * nz)
            # Map (x, z) into Region C: u in [0.69, 0.97], v in [0.03, 0.47]
            u = 0.83 + (x / 0.25) * 0.14
            v = 0.25 + (z / 0.25) * 0.22
            pos.append((x, y, z))
            nrm.append((nx / ln, ny / ln, nz / ln))
            uv.append((u, v))
    stride = segs + 1
    for ri in range(rings):
        for j in range(segs):
            a = ri * stride + j
            b = (ri + 1) * stride + j
            c = (ri + 1) * stride + (j + 1)
            d = ri * stride + (j + 1)
            idx.extend([a, b, d, b, c, d])
    mb.add_mesh(
        np.asarray(pos, dtype=np.float32),
        np.asarray(nrm, dtype=np.float32),
        np.asarray(uv, dtype=np.float32),
        np.asarray(idx, dtype=np.uint32),
    )

    # 18 deterministic faceted ember coals protruding slightly above the mound
    # Build a low-poly octahedron/icosahedron-like faceted rock chunk
    phi = (1.0 + math.sqrt(5.0)) / 2.0
    ico_v = np.array(
        [
            [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
            [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
            [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
        ],
        dtype=np.float32,
    )
    ico_v /= np.linalg.norm(ico_v, axis=1, keepdims=True)
    ico_f = np.array(
        [
            [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
            [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
            [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
            [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
        ],
        dtype=np.uint32,
    ).reshape(-1)

    for c in range(18):
        ang = c * 2.39996323  # golden angle
        rad = 0.03 + 0.165 * math.sqrt((c + 0.5) / 18.0)
        cx = math.cos(ang) * rad
        cz = math.sin(ang) * rad
        cy = 0.448 + 0.048 * (1.0 - (rad / 0.24) ** 2) + 0.008 * math.sin(c * 1.9)
        sx = 0.026 + 0.010 * (0.5 + 0.5 * math.sin(c * 3.1))
        sy = 0.018 + 0.008 * (0.5 + 0.5 * math.cos(c * 2.3))
        sz = 0.024 + 0.010 * (0.5 + 0.5 * math.sin(c * 4.7))
        R_c = rot_y(ang) @ rot_x(c * 0.7)
        pts = (ico_v * np.array([sx, sy, sz], dtype=np.float32)) @ R_c.T + np.array([cx, cy, cz], dtype=np.float32)
        nrms = ico_v @ R_c.T
        uvs = np.stack(
            [
                np.clip(0.83 + (pts[:, 0] / 0.25) * 0.14, 0.69, 0.97),
                np.clip(0.25 + (pts[:, 2] / 0.25) * 0.22, 0.03, 0.47),
            ],
            axis=1,
        ).astype(np.float32)
        mb.add_mesh(pts.astype(np.float32), nrms.astype(np.float32), uvs, ico_f)

    return mb.to_arrays()


def build_flame_tongue(radial_segs: int = 16, height_segs: int = 14) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Unit 3D sculpted 3-lobe fluted flame tongue (radius=1.0, height=0..1) matching createRampFlameGeometry()
    so the browser loads a made GLB BufferGeometry instead of procedural CylinderGeometry.
    """
    pos = []
    uv = []
    idx = []
    for hi in range(height_segs + 1):
        h = hi / height_segs
        profile = (math.sin((h ** 0.46) * math.pi) ** 0.92) * ((1.0 - h) ** 0.58)
        for j in range(radial_segs + 1):
            u = j / radial_segs
            ang = u * math.tau
            lobe = 1.0 + 0.30 * math.cos(ang * 3.0 + h * 3.4) * math.sin(h * math.pi)
            r = max(0.002, profile * lobe)
            pos.append((r * math.cos(ang), h, r * math.sin(ang)))
            uv.append((u, h))

    stride = radial_segs + 1
    for hi in range(height_segs):
        for j in range(radial_segs):
            a = hi * stride + j
            b = (hi + 1) * stride + j
            c = (hi + 1) * stride + (j + 1)
            d = hi * stride + (j + 1)
            idx.extend([a, d, b, b, d, c])

    pos_arr = np.asarray(pos, dtype=np.float32)
    idx_arr = np.asarray(idx, dtype=np.uint32)
    # Smooth vertex normals by accumulating face normals
    nrm_arr = np.zeros_like(pos_arr)
    tris = idx_arr.reshape(-1, 3)
    v0 = pos_arr[tris[:, 0]]
    v1 = pos_arr[tris[:, 1]]
    v2 = pos_arr[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    for k in range(3):
        np.add.at(nrm_arr, tris[:, k], fn)
    lens = np.linalg.norm(nrm_arr, axis=1, keepdims=True)
    lens = np.where(lens < 1e-8, 1.0, lens)
    nrm_arr = (nrm_arr / lens).astype(np.float32)
    uv_arr = np.asarray(uv, dtype=np.float32)
    return pos_arr, nrm_arr, uv_arr, idx_arr


def write_glb(path: Path, named_meshes: List[Tuple[str, np.ndarray, np.ndarray, np.ndarray, np.ndarray]]) -> None:
    bin_chunks: List[bytes] = []
    buffer_views = []
    accessors = []
    meshes = []
    nodes = []
    byte_offset = 0

    def push_view(data: bytes, target: int) -> int:
        nonlocal byte_offset
        pad = (4 - (len(data) % 4)) % 4
        bin_chunks.append(data + b"\x00" * pad)
        bv_idx = len(buffer_views)
        buffer_views.append(
            {
                "buffer": 0,
                "byteOffset": byte_offset,
                "byteLength": len(data),
                "target": target,
            }
        )
        byte_offset += len(data) + pad
        return bv_idx

    for name, pos, nrm, uv, idx in named_meshes:
        # Ensure C-contiguous float32 / uint32
        pos = np.ascontiguousarray(pos, dtype=np.float32)
        nrm = np.ascontiguousarray(nrm, dtype=np.float32)
        uv = np.ascontiguousarray(uv, dtype=np.float32)
        idx = np.ascontiguousarray(idx, dtype=np.uint32)

        bv_pos = push_view(pos.tobytes(), 34962)
        bv_nrm = push_view(nrm.tobytes(), 34962)
        bv_uv = push_view(uv.tobytes(), 34962)
        bv_idx = push_view(idx.tobytes(), 34963)

        acc_pos = len(accessors)
        accessors.append(
            {
                "bufferView": bv_pos,
                "componentType": 5126,
                "count": int(pos.shape[0]),
                "type": "VEC3",
                "min": [float(x) for x in pos.min(axis=0)],
                "max": [float(x) for x in pos.max(axis=0)],
            }
        )
        acc_nrm = len(accessors)
        accessors.append(
            {
                "bufferView": bv_nrm,
                "componentType": 5126,
                "count": int(nrm.shape[0]),
                "type": "VEC3",
            }
        )
        acc_uv = len(accessors)
        accessors.append(
            {
                "bufferView": bv_uv,
                "componentType": 5126,
                "count": int(uv.shape[0]),
                "type": "VEC2",
            }
        )
        acc_idx = len(accessors)
        accessors.append(
            {
                "bufferView": bv_idx,
                "componentType": 5125,
                "count": int(idx.shape[0]),
                "type": "SCALAR",
            }
        )

        mesh_idx = len(meshes)
        meshes.append(
            {
                "name": name,
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": acc_pos,
                            "NORMAL": acc_nrm,
                            "TEXCOORD_0": acc_uv,
                        },
                        "indices": acc_idx,
                    }
                ],
            }
        )
        nodes.append({"name": name, "mesh": mesh_idx})

    bin_blob = b"".join(bin_chunks)
    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/ramp/bake_ramp_brazier.py"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_blob)}],
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_chunk = json_bytes + b" " * json_pad
    total_len = 12 + 8 + len(json_chunk) + 8 + len(bin_blob)

    header = struct.pack("<III", 0x46546C67, 2, total_len)
    j_hdr = struct.pack("<II", len(json_chunk), 0x4E4F534A)
    b_hdr = struct.pack("<II", len(bin_blob), 0x004E4942)
    path.write_bytes(header + j_hdr + json_chunk + b_hdr + bin_blob)


def bake_pbr_maps(size: int = 512) -> None:
    """
    Bake deterministic 512x512 WebP PBR maps (albedo, normal, roughness, emissive):
      - v in [0.50, 1.00]: Hammered antique bronze bowl, soot-mottled lower curve, fire-kissed rolled rim
      - v in [0.00, 0.50], u in [0.00, 0.66]: Forged bronze-iron tripod legs/struts/ring + sand-dusted scroll feet
      - v in [0.00, 0.50], u in [0.66, 1.00]: Glowing charcoal & incandescent ember coal bed
    Note: Pillow row 0 = top of image = Three.js v = 1.0 (default flipY=True).
    """
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)[None, :]
    v = np.linspace(1.0, 0.0, size, endpoint=False, dtype=np.float32)[:, None]
    ang = u * math.tau

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    emissive = np.zeros((size, size, 3), dtype=np.float32)
    rough = np.full((size, size), 0.45, dtype=np.float32)
    height = np.zeros((size, size), dtype=np.float32)

    # --- Region A: Hammered Antique Bronze Bowl & Rim (v >= 0.50) ---
    bowl_mask = v >= 0.50
    bv = np.clip((v - 0.52) / 0.46, 0.0, 1.0)  # 0 = lower collar, 0.8 = upper belly, 1.0 = rolled rim

    # Hand-hammered dimple relief + subtle firing patina
    dimple = (
        0.5
        + 0.28 * np.sin(ang * 24.0 + bv * 36.0) * np.cos(ang * 18.0 - bv * 28.0)
        + 0.14 * np.sin(ang * 42.0 - bv * 52.0 + 0.7)
    )
    soot_mottle = np.clip(
        0.5 + 0.42 * np.sin(ang * 5.0 + bv * 14.0) * np.cos(ang * 11.0 - bv * 18.0 + 1.1)
        + 0.22 * np.sin(ang * 17.0 + bv * 26.0 + 0.6),
        0.0,
        1.0,
    )
    low_bowl = np.clip(1.0 - (bv / 0.38), 0.0, 1.0)
    soot_weight = low_bowl * np.clip((soot_mottle - 0.25) / 0.75, 0.0, 1.0)
    rim_weight = np.clip((bv - 0.78) / 0.22, 0.0, 1.0)

    # Directional warm corridor sheen on -x/+z side (matches S03 bronze shoulder catchlight)
    key_side = 0.72 + 0.38 * np.clip(-np.cos(ang) * 0.78 + np.sin(ang) * 0.63, 0.0, 1.0)

    # Base antique bronze gradient: dark bronze base -> warm hammered belly -> burnished golden rim
    r_b = (0.28 + 0.36 * bv + 0.18 * rim_weight) * (0.90 + 0.18 * dimple) * key_side
    g_b = (0.17 + 0.24 * bv + 0.13 * rim_weight) * (0.90 + 0.18 * dimple) * key_side
    b_b = (0.08 + 0.11 * bv + 0.05 * rim_weight) * (0.90 + 0.18 * dimple) * key_side

    # Apply soot patina darkening on lower bowl
    r_b = r_b * (1.0 - 0.54 * soot_weight)
    g_b = g_b * (1.0 - 0.56 * soot_weight)
    b_b = b_b * (1.0 - 0.58 * soot_weight)

    # Emissive lighting baked into sRGB emissiveMap: dark soot-patinated lower bowl rising to burnished antique bronze belly & golden rim
    e_r = (0.15 + 0.34 * (bv ** 1.35) + 0.30 * (rim_weight ** 1.25)) * (0.86 + 0.24 * dimple) * key_side * (1.0 - 0.62 * soot_weight)
    e_g = (0.09 + 0.22 * (bv ** 1.35) + 0.23 * (rim_weight ** 1.25)) * (0.86 + 0.24 * dimple) * key_side * (1.0 - 0.64 * soot_weight)
    e_b = (0.04 + 0.11 * (bv ** 1.35) + 0.14 * (rim_weight ** 1.25)) * (0.86 + 0.24 * dimple) * key_side * (1.0 - 0.66 * soot_weight)

    rough_b = 0.34 + 0.30 * soot_weight - 0.10 * rim_weight + 0.06 * (1.0 - dimple)
    height_b = 0.5 + 0.38 * dimple + 0.12 * rim_weight

    albedo[:, :, 0] = np.where(bowl_mask, r_b, albedo[:, :, 0])
    albedo[:, :, 1] = np.where(bowl_mask, g_b, albedo[:, :, 1])
    albedo[:, :, 2] = np.where(bowl_mask, b_b, albedo[:, :, 2])
    emissive[:, :, 0] = np.where(bowl_mask, e_r, emissive[:, :, 0])
    emissive[:, :, 1] = np.where(bowl_mask, e_g, emissive[:, :, 1])
    emissive[:, :, 2] = np.where(bowl_mask, e_b, emissive[:, :, 2])
    rough = np.where(bowl_mask, rough_b, rough)
    height = np.where(bowl_mask, height_b, height)

    # --- Region B: Forged Bronze-Iron Tripod Stand & Scroll Feet (v < 0.50, u < 0.66) ---
    stand_mask = (v < 0.50) & (u < 0.66)
    sv = np.clip((v - 0.02) / 0.46, 0.0, 1.0)  # 0 = scroll feet on sand, 1 = upper shoulder
    su = np.clip(u / 0.66, 0.0, 1.0)
    forge = 0.5 + 0.35 * np.sin(su * 48.0 + sv * 34.0) * np.cos(su * 26.0 - sv * 44.0)
    foot_dust = np.clip(1.0 - sv / 0.24, 0.0, 1.0) * (0.70 + 0.30 * np.sin(su * 28.0 + sv * 18.0))

    r_s = (0.24 + 0.34 * sv) * (0.88 + 0.20 * forge)
    g_s = (0.15 + 0.22 * sv) * (0.88 + 0.20 * forge)
    b_s = (0.08 + 0.11 * sv) * (0.88 + 0.20 * forge)
    # Blend windblown desert sand dust on scroll feet
    r_s = r_s * (1.0 - 0.52 * foot_dust) + 0.52 * (0.52 * foot_dust)
    g_s = g_s * (1.0 - 0.52 * foot_dust) + 0.38 * (0.52 * foot_dust)
    b_s = b_s * (1.0 - 0.52 * foot_dust) + 0.21 * (0.52 * foot_dust)

    # Dark forged charcoal-bronze sheen on tripod legs, X-struts & scroll feet (neutral iron-bronze, not orange)
    es_r = (0.16 + 0.22 * sv) * (0.86 + 0.22 * forge) * (1.0 - 0.25 * foot_dust)
    es_g = (0.13 + 0.18 * sv) * (0.86 + 0.22 * forge) * (1.0 - 0.26 * foot_dust)
    es_b = (0.09 + 0.13 * sv) * (0.86 + 0.22 * forge) * (1.0 - 0.28 * foot_dust)

    rough_s = 0.44 - 0.08 * sv + 0.40 * foot_dust + 0.06 * (1.0 - forge)
    height_s = 0.5 + 0.32 * forge

    albedo[:, :, 0] = np.where(stand_mask, r_s, albedo[:, :, 0])
    albedo[:, :, 1] = np.where(stand_mask, g_s, albedo[:, :, 1])
    albedo[:, :, 2] = np.where(stand_mask, b_s, albedo[:, :, 2])
    emissive[:, :, 0] = np.where(stand_mask, es_r, emissive[:, :, 0])
    emissive[:, :, 1] = np.where(stand_mask, es_g, emissive[:, :, 1])
    emissive[:, :, 2] = np.where(stand_mask, es_b, emissive[:, :, 2])
    rough = np.where(stand_mask, rough_s, rough)
    height = np.where(stand_mask, height_s, height)

    # --- Region C: Charcoal & Glowing Ember Bed (v < 0.50, u >= 0.66) ---
    ember_mask = (v < 0.50) & (u >= 0.66)
    ex = (u - 0.83) / 0.15  # -1..1
    ez = (v - 0.25) / 0.23  # -1..1
    er = np.sqrt(ex * ex + ez * ez)
    # Multi-frequency coal chunk & glowing fissure pattern
    c1 = np.sin(ex * 19.0 + ez * 13.0) * np.cos(ex * 11.0 - ez * 21.0)
    c2 = np.sin(ex * 33.0 - ez * 27.0 + 1.2)
    fissure = np.clip(1.0 - np.abs(c1 * 0.68 + c2 * 0.32) * 2.1, 0.0, 1.0)
    core_heat = np.clip(1.0 - (er ** 1.65) * 0.88, 0.0, 1.0)
    glow = np.clip(core_heat * (0.35 + 0.85 * (fissure ** 1.35)), 0.0, 1.0)

    r_e = 0.09 + 0.24 * glow
    g_e = 0.05 + 0.10 * glow
    b_e = 0.03 + 0.03 * glow

    # Incandescent orange-red -> bright golden-amber hot coal fissures
    ee_r = np.clip(glow * 1.35, 0.0, 1.0)
    ee_g = np.clip((glow ** 1.45) * 0.92, 0.0, 1.0)
    ee_b = np.clip((glow ** 2.6) * 0.42, 0.0, 1.0)

    rough_e = 0.92 - 0.10 * glow
    height_e = 0.5 + 0.45 * (1.0 - fissure)

    albedo[:, :, 0] = np.where(ember_mask, r_e, albedo[:, :, 0])
    albedo[:, :, 1] = np.where(ember_mask, g_e, albedo[:, :, 1])
    albedo[:, :, 2] = np.where(ember_mask, b_e, albedo[:, :, 2])
    emissive[:, :, 0] = np.where(ember_mask, ee_r, emissive[:, :, 0])
    emissive[:, :, 1] = np.where(ember_mask, ee_g, emissive[:, :, 1])
    emissive[:, :, 2] = np.where(ember_mask, ee_b, emissive[:, :, 2])
    rough = np.where(ember_mask, rough_e, rough)
    height = np.where(ember_mask, height_e, height)

    # Convert height to tangent-space normal map
    dh_dx = np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)
    dh_dy = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
    strength = 2.2
    nx = -dh_dx * strength
    ny = dh_dy * strength
    nz = np.ones_like(height)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz)
    normal_rgb = np.stack(
        [
            np.clip((nx / nlen) * 0.5 + 0.5, 0.0, 1.0),
            np.clip((ny / nlen) * 0.5 + 0.5, 0.0, 1.0),
            np.clip((nz / nlen) * 0.5 + 0.5, 0.0, 1.0),
        ],
        axis=2,
    )

    def save_webp(arr: np.ndarray, name: str, quality: int = 88) -> None:
        u8 = np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8)
        mode = "RGB" if u8.ndim == 3 else "L"
        img = Image.fromarray(u8, mode=mode)
        img.save(OUT_DIR / name, format="WEBP", quality=quality, method=6)

    save_webp(np.clip(albedo, 0.0, 1.0), "ramp_brazier_albedo.webp", 88)
    save_webp(normal_rgb, "ramp_brazier_normal.webp", 90)
    save_webp(np.clip(rough, 0.0, 1.0), "ramp_brazier_roughness.webp", 88)
    save_webp(np.clip(emissive, 0.0, 1.0), "ramp_brazier_emissive.webp", 88)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    body = build_brazier_body()
    embers = build_ember_bed()
    write_glb(
        OUT_DIR / "ramp_brazier.glb",
        [
            ("ramp_brazier_body", *body),
            ("ramp_brazier_embers", *embers),
        ],
    )
    flame = build_flame_tongue(16, 14)
    write_glb(
        OUT_DIR / "ramp_brazier_flame.glb",
        [("ramp_brazier_flame_tongue", *flame)],
    )
    bake_pbr_maps(512)

    files = [
        "ramp_brazier.glb",
        "ramp_brazier_flame.glb",
        "ramp_brazier_albedo.webp",
        "ramp_brazier_normal.webp",
        "ramp_brazier_roughness.webp",
        "ramp_brazier_emissive.webp",
    ]
    total = 0
    for f in files:
        p = OUT_DIR / f
        data = p.read_bytes()
        total += len(data)
        h = hashlib.sha256(data).hexdigest()
        print(f"{f:32s} {len(data):8d} B  sha256={h}")
    print(f"TOTAL = {total} B")


if __name__ == "__main__":
    main()
