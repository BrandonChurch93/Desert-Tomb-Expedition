#!/usr/bin/env python3
"""
Deterministic generator for the three hand-forged iron torch holder models
(wall sconce, standing tripod cresset, and driven sand stake) and their
shared baked wrought-iron PBR texture maps.

Outputs under public/assets/hands/:
  - torch_holder_wall.glb
  - torch_holder_standing.glb
  - torch_holder_stake.glb
  - holder_iron_albedo.webp
  - holder_iron_normal.webp
  - holder_iron_orm.webp

Pure Python + NumPy + Pillow (no external CAD/3D runtime dependencies).
"""

from __future__ import annotations

import json
import math
import os
import struct
from pathlib import Path
from typing import List, Tuple

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "hands"
SEED = 19220509


# ---------------------------------------------------------------------------
# Deterministic mesh builder helpers
# ---------------------------------------------------------------------------

class MeshBuilder:
    def __init__(self) -> None:
        self.positions: List[np.ndarray] = []
        self.normals: List[np.ndarray] = []
        self.uvs: List[np.ndarray] = []
        self.indices: List[np.ndarray] = []
        self.vertex_count = 0

    def add_mesh(
        self,
        pos: np.ndarray,
        norm: np.ndarray,
        uv: np.ndarray,
        idx: np.ndarray,
    ) -> None:
        pos = np.asarray(pos, dtype=np.float32)
        norm = np.asarray(norm, dtype=np.float32)
        uv = np.asarray(uv, dtype=np.float32)
        idx = np.asarray(idx, dtype=np.uint32) + self.vertex_count
        self.positions.append(pos)
        self.normals.append(norm)
        self.uvs.append(uv)
        self.indices.append(idx)
        self.vertex_count += len(pos)

    def build(self) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
        pos = np.vstack(self.positions).astype(np.float32)
        norm = np.vstack(self.normals).astype(np.float32)
        uv = np.vstack(self.uvs).astype(np.float32)
        idx = np.concatenate(self.indices).astype(np.uint32)
        # Re-normalize normals safely
        lens = np.linalg.norm(norm, axis=1, keepdims=True)
        norm = np.where(lens > 1e-6, norm / np.maximum(lens, 1e-6), np.array([[0.0, 1.0, 0.0]], dtype=np.float32))
        # Ensure 100% of triangles are wound outward (CCW relative to vertex normals)
        tris = idx.reshape(-1, 3).copy()
        p0, p1, p2 = pos[tris[:, 0]], pos[tris[:, 1]], pos[tris[:, 2]]
        fnorm = np.cross(p1 - p0, p2 - p0)
        vnorm = norm[tris[:, 0]] + norm[tris[:, 1]] + norm[tris[:, 2]]
        flip = np.sum(fnorm * vnorm, axis=1) < 0.0
        if np.any(flip):
            tris[flip, 1], tris[flip, 2] = tris[flip, 2].copy(), tris[flip, 1].copy()
        idx = tris.reshape(-1)
        return pos, norm, uv, idx


def rot_x(a: float) -> np.ndarray:
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], dtype=np.float32)


def rot_y(a: float) -> np.ndarray:
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=np.float32)


def rot_z(a: float) -> np.ndarray:
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], dtype=np.float32)


def apply_xform(
    pos: np.ndarray,
    norm: np.ndarray,
    translate: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot: np.ndarray | None = None,
    scale: Tuple[float, float, float] = (1.0, 1.0, 1.0),
) -> Tuple[np.ndarray, np.ndarray]:
    sx, sy, sz = scale
    p = pos * np.array([sx, sy, sz], dtype=np.float32)
    n = norm * np.array([1.0 / sx, 1.0 / sy, 1.0 / sz], dtype=np.float32)
    if rot is not None:
        p = p @ rot.T
        n = n @ rot.T
    lens = np.linalg.norm(n, axis=1, keepdims=True)
    n = n / np.maximum(lens, 1e-6)
    p = p + np.array(translate, dtype=np.float32)
    return p, n


def add_lathe(
    mb: MeshBuilder,
    profile: List[Tuple[float, float]],
    radial_segs: int = 16,
    twist_rad: float = 0.0,
    uv_scale: Tuple[float, float] = (1.0, 1.0),
    translate: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot: np.ndarray | None = None,
    cap_bottom: bool = False,
    cap_top: bool = False,
) -> None:
    """Profile is list of (radius, y) from bottom to top."""
    n_rings = len(profile)
    arc = [0.0]
    for i in range(1, n_rings):
        dr = profile[i][0] - profile[i - 1][0]
        dy = profile[i][1] - profile[i - 1][1]
        arc.append(arc[-1] + math.hypot(dr, dy))
    total_arc = max(arc[-1], 1e-4)

    # Profile normals in (r, y) plane
    p_norms = []
    for i in range(n_rings):
        i0 = max(0, i - 1)
        i1 = min(n_rings - 1, i + 1)
        dr = profile[i1][0] - profile[i0][0]
        dy = profile[i1][1] - profile[i0][1]
        # Outward normal for bottom-to-top profile: (dy, -dr)
        L = math.hypot(dr, dy)
        if L < 1e-6:
            p_norms.append((1.0, 0.0))
        else:
            p_norms.append((dy / L, -dr / L))

    verts = []
    norms = []
    uvs = []
    for i, (r, y) in enumerate(profile):
        v_coord = (arc[i] / total_arc) * uv_scale[1]
        twist = (arc[i] / total_arc) * twist_rad
        nr, ny = p_norms[i]
        for j in range(radial_segs + 1):
            u_frac = j / radial_segs
            a = u_frac * math.tau + twist
            ca, sa = math.cos(a), math.sin(a)
            verts.append((r * ca, y, r * sa))
            norms.append((nr * ca, ny, nr * sa))
            uvs.append((u_frac * uv_scale[0], v_coord))

    stride = radial_segs + 1
    idxs = []
    for i in range(n_rings - 1):
        for j in range(radial_segs):
            a = i * stride + j
            b = a + 1
            c = (i + 1) * stride + j
            d = c + 1
            idxs.extend([a, d, b, a, c, d])

    pos = np.array(verts, dtype=np.float32)
    nrm = np.array(norms, dtype=np.float32)
    uv = np.array(uvs, dtype=np.float32)
    idx = np.array(idxs, dtype=np.uint32)
    pos, nrm = apply_xform(pos, nrm, translate=translate, rot=rot)
    mb.add_mesh(pos, nrm, uv, idx)

    if cap_bottom and profile[0][0] > 1e-4:
        r0, y0 = profile[0]
        c_verts = [(0.0, y0, 0.0)]
        c_norms = [(0.0, -1.0, 0.0)]
        c_uvs = [(0.5, 0.5)]
        for j in range(radial_segs):
            a = (j / radial_segs) * math.tau
            c_verts.append((r0 * math.cos(a), y0, r0 * math.sin(a)))
            c_norms.append((0.0, -1.0, 0.0))
            c_uvs.append((0.5 + 0.4 * math.cos(a), 0.5 + 0.4 * math.sin(a)))
        c_idxs = []
        for j in range(radial_segs):
            nxt = 1 + ((j + 1) % radial_segs)
            c_idxs.extend([0, 1 + j, nxt])
        cp, cn = apply_xform(np.array(c_verts, np.float32), np.array(c_norms, np.float32), translate, rot)
        mb.add_mesh(cp, cn, np.array(c_uvs, np.float32), np.array(c_idxs, np.uint32))

    if cap_top and profile[-1][0] > 1e-4:
        r1, y1 = profile[-1]
        c_verts = [(0.0, y1, 0.0)]
        c_norms = [(0.0, 1.0, 0.0)]
        c_uvs = [(0.5, 0.5)]
        for j in range(radial_segs):
            a = (j / radial_segs) * math.tau
            c_verts.append((r1 * math.cos(a), y1, r1 * math.sin(a)))
            c_norms.append((0.0, 1.0, 0.0))
            c_uvs.append((0.5 + 0.4 * math.cos(a), 0.5 + 0.4 * math.sin(a)))
        c_idxs = []
        for j in range(radial_segs):
            nxt = 1 + ((j + 1) % radial_segs)
            c_idxs.extend([0, nxt, 1 + j])
        cp, cn = apply_xform(np.array(c_verts, np.float32), np.array(c_norms, np.float32), translate, rot)
        mb.add_mesh(cp, cn, np.array(c_uvs, np.float32), np.array(c_idxs, np.uint32))


def add_torus(
    mb: MeshBuilder,
    major_r: float,
    minor_r: float,
    major_segs: int = 20,
    minor_segs: int = 8,
    arc: float = math.tau,
    translate: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot: np.ndarray | None = None,
) -> None:
    """Torus lying in the XZ plane by default (ring around Y axis)."""
    verts, norms, uvs, idxs = [], [], [], []
    for i in range(major_segs + 1):
        u = i / major_segs
        phi = u * arc
        cp, sp = math.cos(phi), math.sin(phi)
        for j in range(minor_segs + 1):
            v = j / minor_segs
            theta = v * math.tau
            ct, st = math.cos(theta), math.sin(theta)
            r = major_r + minor_r * ct
            verts.append((r * cp, minor_r * st, r * sp))
            norms.append((ct * cp, st, ct * sp))
            uvs.append((u * 2.0, v))
    stride = minor_segs + 1
    for i in range(major_segs):
        for j in range(minor_segs):
            a = i * stride + j
            b = a + 1
            c = (i + 1) * stride + j
            d = c + 1
            idxs.extend([a, c, d, a, d, b])
    pos, nrm = apply_xform(np.array(verts, np.float32), np.array(norms, np.float32), translate, rot)
    mb.add_mesh(pos, nrm, np.array(uvs, np.float32), np.array(idxs, np.uint32))


def add_box(
    mb: MeshBuilder,
    sx: float,
    sy: float,
    sz: float,
    translate: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot: np.ndarray | None = None,
    uv_scale: float = 4.0,
) -> None:
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    faces = [
        # +Z
        ([(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)], (0, 0, 1), (sx, sy)),
        # -Z
        ([(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)], (0, 0, -1), (sx, sy)),
        # +X
        ([(hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz)], (1, 0, 0), (sz, sy)),
        # -X
        ([(-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz)], (-1, 0, 0), (sz, sy)),
        # +Y
        ([(-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz)], (0, 1, 0), (sx, sz)),
        # -Y
        ([(-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)], (0, -1, 0), (sx, sz)),
    ]
    verts, norms, uvs, idxs = [], [], [], []
    for k, (corners, n, (uw, vh)) in enumerate(faces):
        base = k * 4
        verts.extend(corners)
        norms.extend([n] * 4)
        uvs.extend([(0.0, 0.0), (uw * uv_scale, 0.0), (uw * uv_scale, vh * uv_scale), (0.0, vh * uv_scale)])
        idxs.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    pos, nrm = apply_xform(np.array(verts, np.float32), np.array(norms, np.float32), translate, rot)
    mb.add_mesh(pos, nrm, np.array(uvs, np.float32), np.array(idxs, np.uint32))


def add_sphere(
    mb: MeshBuilder,
    radius: float,
    segs_u: int = 10,
    segs_v: int = 7,
    translate: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    scale: Tuple[float, float, float] = (1.0, 1.0, 1.0),
    rot: np.ndarray | None = None,
) -> None:
    verts, norms, uvs, idxs = [], [], [], []
    for iv in range(segs_v + 1):
        v = iv / segs_v
        theta = v * math.pi
        st, ct = math.sin(theta), math.cos(theta)
        for iu in range(segs_u + 1):
            u = iu / segs_u
            phi = u * math.tau
            cp, sp = math.cos(phi), math.sin(phi)
            nx, ny, nz = st * cp, ct, st * sp
            verts.append((radius * nx, radius * ny, radius * nz))
            norms.append((nx, ny, nz))
            uvs.append((u, v))
    stride = segs_u + 1
    for iv in range(segs_v):
        for iu in range(segs_u):
            a = iv * stride + iu
            b = a + 1
            c = (iv + 1) * stride + iu
            d = c + 1
            idxs.extend([a, d, b, a, c, d])
    pos, nrm = apply_xform(np.array(verts, np.float32), np.array(norms, np.float32), translate, rot, scale)
    mb.add_mesh(pos, nrm, np.array(uvs, np.float32), np.array(idxs, np.uint32))


def add_swept_bar(
    mb: MeshBuilder,
    points: List[Tuple[float, float, float]],
    radii: List[Tuple[float, float]],
    sides: int = 6,
    translate: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot: np.ndarray | None = None,
) -> None:
    """Sweep an elliptical/chamfered wrought-iron bar along a 3D curve."""
    pts = [np.array(p, dtype=np.float32) for p in points]
    n_pts = len(pts)
    arc = [0.0]
    for i in range(1, n_pts):
        arc.append(arc[-1] + float(np.linalg.norm(pts[i] - pts[i - 1])))
    total = max(arc[-1], 1e-4)

    verts, norms, uvs, idxs = [], [], [], []
    up_ref = np.array([0.0, 0.0, 1.0], dtype=np.float32)

    for i in range(n_pts):
        if i == 0:
            t = pts[1] - pts[0]
        elif i == n_pts - 1:
            t = pts[-1] - pts[-2]
        else:
            t = pts[i + 1] - pts[i - 1]
        tl = float(np.linalg.norm(t))
        t = t / max(tl, 1e-6)
        # Choose stable frame
        ref = up_ref if abs(float(np.dot(t, up_ref))) < 0.92 else np.array([1.0, 0.0, 0.0], dtype=np.float32)
        b = np.cross(t, ref)
        b = b / max(float(np.linalg.norm(b)), 1e-6)
        n = np.cross(b, t)
        rx, ry = radii[i]
        v_coord = (arc[i] / total) * 2.5
        for j in range(sides + 1):
            u = j / sides
            a = u * math.tau + math.pi / sides
            ca, sa = math.cos(a), math.sin(a)
            offset = n * (ca * rx) + b * (sa * ry)
            nrm_v = n * (ca / max(rx, 1e-4)) + b * (sa / max(ry, 1e-4))
            nrm_v = nrm_v / max(float(np.linalg.norm(nrm_v)), 1e-6)
            p_v = pts[i] + offset
            verts.append((float(p_v[0]), float(p_v[1]), float(p_v[2])))
            norms.append((float(nrm_v[0]), float(nrm_v[1]), float(nrm_v[2])))
            uvs.append((u, v_coord))

    stride = sides + 1
    for i in range(n_pts - 1):
        for j in range(sides):
            a = i * stride + j
            b = a + 1
            c = (i + 1) * stride + j
            d = c + 1
            idxs.extend([a, b, d, a, d, c])
    pos, nrm = apply_xform(np.array(verts, np.float32), np.array(norms, np.float32), translate, rot)
    mb.add_mesh(pos, nrm, np.array(uvs, np.float32), np.array(idxs, np.uint32))


def perturb_forged(pos: np.ndarray, norm: np.ndarray, seed: int, amp: float = 0.00055) -> np.ndarray:
    """Subtle deterministic hand-forged hammer unevenness along vertex normals."""
    # Spatial hash by quantized coordinates so welded seams stay sealed
    qx = np.round(pos[:, 0] * 1000.0).astype(np.int64)
    qy = np.round(pos[:, 1] * 1000.0).astype(np.int64)
    qz = np.round(pos[:, 2] * 1000.0).astype(np.int64)
    h = (qx * 73856093) ^ (qy * 19349663) ^ (qz * 83492791) ^ seed
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    val = (h.astype(np.float32) / float(0xFFFFFFFF)) * 2.0 - 1.0
    return pos + norm * (val[:, None] * amp)


# ---------------------------------------------------------------------------
# 1. Standing forged-iron tripod torch holder (Burial beside sarcophagus)
# ---------------------------------------------------------------------------

def build_standing_holder() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    mb = MeshBuilder()

    # Stepped octagonal hammered-iron central plinth (bottom y = -0.934)
    plinth_profile = [
        (0.094, -0.934),
        (0.094, -0.916),
        (0.078, -0.902),
        (0.068, -0.886),
        (0.064, -0.878),
        (0.046, -0.858),
        (0.030, -0.844),
    ]
    add_lathe(mb, plinth_profile, radial_segs=8, uv_scale=(1.5, 0.8), cap_bottom=True)
    add_torus(mb, 0.071, 0.0065, major_segs=18, minor_segs=7, translate=(0.0, -0.884, 0.0))

    # 3 sweeping S-curved forged tripod legs + tucked volute scrolls + riveted foot pads
    for i in range(3):
        a = (i / 3.0) * math.tau + math.pi / 6.0
        ry = rot_y(-a)
        leg_pts = [
            (0.024, -0.792, 0.0),
            (0.056, -0.808, 0.0),
            (0.096, -0.838, 0.0),
            (0.136, -0.882, 0.0),
            (0.166, -0.914, 0.0),
            (0.180, -0.923, 0.0),
        ]
        leg_radii = [
            (0.013, 0.012),
            (0.013, 0.011),
            (0.012, 0.010),
            (0.011, 0.0095),
            (0.011, 0.009),
            (0.010, 0.009),
        ]
        add_swept_bar(mb, leg_pts, leg_radii, sides=6, rot=ry)

        # Curled wrought-iron scroll volute tucked under the arch
        scroll_pts = []
        scroll_r = []
        for s_idx in range(11):
            t = s_idx / 10.0
            ang = t * math.pi * 1.55 - 0.35
            rad = 0.030 * (1.0 - 0.36 * t)
            sx = 0.090 + math.cos(ang) * rad
            sy = -0.892 + math.sin(ang) * rad
            scroll_pts.append((sx, sy, 0.0))
            scroll_r.append((0.0068 * (1.0 - 0.25 * t), 0.0060 * (1.0 - 0.25 * t)))
        add_swept_bar(mb, scroll_pts, scroll_r, sides=6, rot=ry)

        # Hammered circular foot pad flush at y = -0.934 + dome rivet
        ca, sa = math.cos(a), math.sin(a)
        foot_prof = [(0.037, -0.934), (0.036, -0.924), (0.028, -0.915), (0.016, -0.913)]
        add_lathe(mb, foot_prof, radial_segs=10, translate=(ca * 0.178, 0.0, sa * 0.178), cap_bottom=True, cap_top=True)
        add_sphere(mb, 0.009, 8, 6, translate=(ca * 0.178, -0.912, sa * 0.178), scale=(1.0, 0.65, 1.0))

    # Tapered lightly-twisted octagonal forged shaft with baluster swells (y = -0.846..-0.098)
    shaft_profile = [
        (0.025, -0.846),
        (0.024, -0.768),
        (0.033, -0.752),
        (0.034, -0.728),
        (0.023, -0.712),
        (0.022, -0.468),
        (0.032, -0.452),
        (0.032, -0.428),
        (0.021, -0.412),
        (0.020, -0.198),
        (0.031, -0.182),
        (0.031, -0.158),
        (0.019, -0.142),
        (0.022, -0.102),
    ]
    add_lathe(mb, shaft_profile, radial_segs=8, twist_rad=math.pi * 0.35, uv_scale=(1.2, 4.5))

    # Forged collar rings & 4 dome rivets on each of the 3 shaft knops
    for cy in (-0.74, -0.44, -0.17):
        for dy in (-0.017, 0.017):
            add_torus(mb, 0.030, 0.0055, major_segs=16, minor_segs=6, translate=(0.0, cy + dy, 0.0))
        for r in range(4):
            ra = (r / 4.0) * math.tau + math.pi / 4.0
            add_sphere(mb, 0.0068, 7, 5, translate=(math.cos(ra) * 0.033, cy, math.sin(ra) * 0.033))

    # Wide dished pitch/ash drip saucer beneath the torch cup
    saucer_prof = [
        (0.024, -0.112),
        (0.048, -0.107),
        (0.078, -0.096),
        (0.094, -0.083),
        (0.091, -0.079),
        (0.070, -0.089),
        (0.038, -0.095),
        (0.026, -0.094),
    ]
    add_lathe(mb, saucer_prof, radial_segs=18, uv_scale=(2.0, 1.0))
    add_torus(mb, 0.093, 0.0068, major_segs=20, minor_segs=7, translate=(0.0, -0.082, 0.0))

    # 3 forged S-scroll brackets bracing the drip saucer to the upper shaft
    for i in range(3):
        a = (i / 3.0) * math.tau + math.pi / 6.0
        ry = rot_y(-a)
        b_pts = [
            (0.022, -0.162, 0.0),
            (0.042, -0.156, 0.0),
            (0.062, -0.138, 0.0),
            (0.074, -0.116, 0.0),
            (0.076, -0.098, 0.0),
        ]
        b_r = [(0.0068, 0.0062)] * len(b_pts)
        add_swept_bar(mb, b_pts, b_r, sides=6, rot=ry)
        ca, sa = math.cos(a), math.sin(a)
        add_sphere(mb, 0.0072, 7, 5, translate=(ca * 0.074, -0.102, sa * 0.074))

    # Riveted flared cresset torch basket centered around socketAnchor (y = 0.01)
    cup_prof = [
        (0.026, -0.092),
        (0.030, -0.072),
        (0.038, -0.032),
        (0.048, 0.024),
        (0.052, 0.030),
        (0.046, 0.030),
        (0.036, -0.030),
        (0.025, -0.076),
    ]
    add_lathe(mb, cup_prof, radial_segs=16, uv_scale=(2.0, 1.2))
    add_torus(mb, 0.051, 0.0085, major_segs=20, minor_segs=7, translate=(0.0, 0.027, 0.0))
    add_torus(mb, 0.041, 0.0058, major_segs=18, minor_segs=6, translate=(0.0, -0.024, 0.0))

    # 4 vertical forged basket straps + rim dome rivets
    for i in range(4):
        a = (i / 4.0) * math.tau
        ca, sa = math.cos(a), math.sin(a)
        strap_pts = [
            (0.030, -0.076, 0.0),
            (0.039, -0.026, 0.0),
            (0.050, 0.028, 0.0),
        ]
        add_swept_bar(mb, strap_pts, [(0.0055, 0.0065)] * 3, sides=6, rot=rot_y(-a))
        add_sphere(mb, 0.0072, 7, 5, translate=(ca * 0.055, 0.027, sa * 0.055))

    pos, norm, uv, idx = mb.build()
    pos = perturb_forged(pos, norm, SEED + 11, amp=0.0005)
    return pos, norm, uv, idx


# ---------------------------------------------------------------------------
# 2. Wall-mounted forged-iron torch sconce (Ramp, Pillars, Treasury, Bridge, Keyroom, Gallery)
# ---------------------------------------------------------------------------

def build_wall_holder() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    mb = MeshBuilder()
    plate_z = -0.146

    # Forged chamfered escutcheon backplate + rear stone-seating lip (zero floating gap)
    add_box(mb, 0.104, 0.285, 0.020, translate=(0.0, 0.0, plate_z))
    add_box(mb, 0.094, 0.268, 0.014, translate=(0.0, 0.0, plate_z - 0.014))

    # Tapered forged diamond escutcheon finials at top & bottom
    for sy in (1.0, -1.0):
        add_box(mb, 0.058, 0.046, 0.018, translate=(0.0, sy * 0.158, plate_z + 0.001), rot=rot_z(math.pi / 4.0))

    # Raised central forge-welded mounting boss + bevel strips
    add_box(mb, 0.060, 0.120, 0.014, translate=(0.0, -0.005, plate_z + 0.015))
    for sx in (-1.0, 1.0):
        add_box(mb, 0.008, 0.278, 0.008, translate=(sx * 0.051, 0.0, plate_z + 0.010))
    for sy in (-1.0, 1.0):
        add_box(mb, 0.104, 0.008, 0.008, translate=(0.0, sy * 0.141, plate_z + 0.010))

    # 6 prominent forged dome rivets with washer collars
    rivet_coords = [
        (-0.031, 0.112), (0.031, 0.112),
        (-0.031, -0.112), (0.031, -0.112),
        (-0.034, 0.0), (0.034, 0.0),
    ]
    rx90 = rot_x(math.pi / 2.0)
    for rx, ry in rivet_coords:
        add_lathe(
            mb,
            [(0.0135, -0.0025), (0.0125, 0.0025)],
            radial_segs=10,
            translate=(rx, ry, plate_z + 0.012),
            rot=rx90,
            cap_top=True,
        )
        add_sphere(mb, 0.0095, 8, 6, translate=(rx, ry, plate_z + 0.016), scale=(1.0, 1.0, 0.68))

    # Heavy horizontal forged support arm spanning from backplate boss to torch ring (z = 0)
    add_box(mb, 0.025, 0.024, 0.148, translate=(0.0, 0.032, -0.070))
    add_box(mb, 0.014, 0.007, 0.142, translate=(0.0, 0.045, -0.070))

    # Lower diagonal wrought-iron brace strut + curled scroll volute
    brace_pts = [
        (0.0, -0.088, plate_z + 0.016),
        (0.0, -0.055, -0.095),
        (0.0, -0.012, -0.036),
        (0.0, 0.014, -0.008),
    ]
    add_swept_bar(mb, brace_pts, [(0.010, 0.011)] * 4, sides=6)

    scroll_pts = []
    scroll_r = []
    for k in range(11):
        t = k / 10.0
        ang = t * math.pi * 1.50 + 0.4
        rad = 0.026 * (1.0 - 0.35 * t)
        scroll_pts.append((0.0, -0.006 + math.sin(ang) * rad, -0.108 + math.cos(ang) * rad))
        scroll_r.append((0.0062, 0.0068))
    add_swept_bar(mb, scroll_pts, scroll_r, sides=6)

    # Tapered forged torch ring + ribbed catch cup centered at local z = 0, tilted -0.14 rad around X
    tilt = rot_x(-0.14)
    cup_prof = [
        (0.022, -0.046),
        (0.026, -0.036),
        (0.035, 0.005),
        (0.040, 0.042),
        (0.035, 0.042),
        (0.029, 0.002),
        (0.019, -0.042),
    ]
    add_lathe(mb, cup_prof, radial_segs=16, translate=(0.0, -0.006, -0.004), rot=tilt, uv_scale=(2.0, 1.0))
    add_torus(mb, 0.040, 0.0088, major_segs=20, minor_segs=7, translate=(0.0, 0.034, 0.002), rot=tilt)
    add_torus(mb, 0.027, 0.0048, major_segs=16, minor_segs=6, translate=(0.0, -0.038, -0.008), rot=tilt)
    add_sphere(mb, 0.0125, 9, 7, translate=(0.0, -0.055, -0.010), scale=(1.0, 1.25, 1.0))

    pos, norm, uv, idx = mb.build()
    pos = perturb_forged(pos, norm, SEED + 23, amp=0.00045)
    return pos, norm, uv, idx


# ---------------------------------------------------------------------------
# 3. Driven iron sand-stake torch holder (Area 2 door seal)
# ---------------------------------------------------------------------------

def build_stake_holder() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    mb = MeshBuilder()

    # Tapered forged octagonal stake shaft driven into sand drift (y = -0.925..+0.048)
    stake_prof = [
        (0.004, -0.925),
        (0.010, -0.780),
        (0.013, -0.450),
        (0.015, -0.080),
        (0.017, 0.025),
        (0.022, 0.042),
        (0.018, 0.050),
    ]
    add_lathe(mb, stake_prof, radial_segs=8, twist_rad=math.pi * 0.25, uv_scale=(1.0, 4.0), cap_top=True)

    # Forged collar clamp + short bracket neck connecting shaft to torch ring at z = 0.038
    add_torus(mb, 0.018, 0.0055, major_segs=14, minor_segs=6, translate=(0.0, 0.018, 0.0))
    add_box(mb, 0.016, 0.018, 0.038, translate=(0.0, 0.018, 0.019))

    # Forged iron torch ring + flared catch cup at socketAnchor = (0, 0.01, 0.038)
    cup_prof = [
        (0.021, -0.064),
        (0.028, -0.022),
        (0.037, 0.020),
        (0.033, 0.020),
        (0.024, -0.022),
        (0.018, -0.060),
    ]
    add_lathe(mb, cup_prof, radial_segs=16, translate=(0.0, 0.0, 0.038), uv_scale=(2.0, 1.0))
    add_torus(mb, 0.037, 0.0082, major_segs=18, minor_segs=7, translate=(0.0, 0.020, 0.038))
    add_torus(mb, 0.025, 0.0045, major_segs=16, minor_segs=6, translate=(0.0, -0.048, 0.038))

    pos, norm, uv, idx = mb.build()
    pos = perturb_forged(pos, norm, SEED + 37, amp=0.00045)
    return pos, norm, uv, idx


# ---------------------------------------------------------------------------
# Minimal valid glTF 2.0 binary (.glb) writer
# ---------------------------------------------------------------------------

def write_glb(
    out_path: Path,
    mesh_name: str,
    pos: np.ndarray,
    norm: np.ndarray,
    uv: np.ndarray,
    idx: np.ndarray,
) -> None:
    pos_bytes = pos.astype("<f4").tobytes()
    norm_bytes = norm.astype("<f4").tobytes()
    uv_bytes = uv.astype("<f4").tobytes()
    use_u16 = len(pos) < 65535
    idx_bytes = idx.astype("<u2" if use_u16 else "<u4").tobytes()
    idx_comp_type = 5123 if use_u16 else 5125

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    parts = [pos_bytes, norm_bytes, uv_bytes, idx_bytes]
    offsets = []
    lengths = []
    cur = 0
    buf = bytearray()
    for p in parts:
        offsets.append(cur)
        lengths.append(len(p))
        p_pad = pad4(p)
        buf.extend(p_pad)
        cur += len(p_pad)

    p_min = [float(x) for x in pos.min(axis=0)]
    p_max = [float(x) for x in pos.max(axis=0)]

    gltf = {
        "asset": {"version": "2.0", "generator": "desert-tomb-hands-holders-1.0"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": mesh_name, "mesh": 0}],
        "materials": [
            {
                "name": "forged_iron_holder",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "metallicFactor": 0.9,
                    "roughnessFactor": 0.55,
                },
            }
        ],
        "meshes": [
            {
                "name": mesh_name,
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                        "indices": 3,
                        "material": 0,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(buf)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": lengths[0], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": lengths[1], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": lengths[2], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": lengths[3], "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": int(len(pos)),
                "type": "VEC3",
                "min": p_min,
                "max": p_max,
            },
            {
                "bufferView": 1,
                "componentType": 5126,
                "count": int(len(norm)),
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
                "componentType": idx_comp_type,
                "count": int(len(idx)),
                "type": "SCALAR",
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(buf)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(buf), 0x004E4942) + bytes(buf)
    out_path.write_bytes(header + json_chunk + bin_chunk)


# ---------------------------------------------------------------------------
# Baked 512x512 hand-forged wrought-iron PBR maps (tileable WebP)
# ---------------------------------------------------------------------------

def tileable_fbm(size: int, seed: int, octaves: int = 5) -> np.ndarray:
    rng = np.random.default_rng(seed)
    acc = np.zeros((size, size), dtype=np.float32)
    amp = 0.5
    norm = 0.0
    for oct_i in range(octaves):
        grid_n = 4 * (2 ** oct_i)
        g = rng.random((grid_n, grid_n), dtype=np.float32)
        # Tileable bilinear upsample
        coords = np.linspace(0, grid_n, size, endpoint=False, dtype=np.float32)
        i0 = np.floor(coords).astype(np.int32) % grid_n
        i1 = (i0 + 1) % grid_n
        f = coords - np.floor(coords)
        f = f * f * (3.0 - 2.0 * f)
        fy = f[:, None]
        fx = f[None, :]
        v00 = g[np.ix_(i0, i0)]
        v10 = g[np.ix_(i0, i1)]
        v01 = g[np.ix_(i1, i0)]
        v11 = g[np.ix_(i1, i1)]
        layer = (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy
        acc += layer * amp
        norm += amp
        amp *= 0.5
    return acc / max(norm, 1e-6)


def bake_forged_iron_maps(out_dir: Path, size: int = 512) -> None:
    rng = np.random.default_rng(SEED + 101)
    y_grid, x_grid = np.mgrid[0:size, 0:size].astype(np.float32)

    # Tileable hammered anvil-peen dimples (cellular Voronoi-like depressions)
    n_dimples = 160
    pts_x = rng.uniform(0, size, n_dimples).astype(np.float32)
    pts_y = rng.uniform(0, size, n_dimples).astype(np.float32)
    rad_d = rng.uniform(size * 0.026, size * 0.062, n_dimples).astype(np.float32)

    height = np.full((size, size), 0.65, dtype=np.float32)
    for k in range(n_dimples):
        dx = np.abs(x_grid - pts_x[k])
        dx = np.minimum(dx, size - dx)
        dy = np.abs(y_grid - pts_y[k])
        dy = np.minimum(dy, size - dy)
        dist = np.sqrt(dx * dx + dy * dy) / rad_d[k]
        # Soft bowl depression with slight raised forged rim
        bowl = np.where(dist < 1.0, np.maximum(0.0, 1.0 - dist * dist) ** 1.4, 0.0)
        rim = np.exp(-((dist - 1.05) ** 2) / 0.045) * 0.12
        height -= bowl * 0.14
        height += rim * 0.06

    # Fine forge-scale grain + subtle longitudinal smithing draw marks
    grain = tileable_fbm(size, SEED + 202, octaves=5)
    fine = tileable_fbm(size, SEED + 303, octaves=4)
    streaks = np.roll(tileable_fbm(size, SEED + 404, octaves=3), shift=0, axis=0)
    streaks = 0.5 * streaks + 0.5 * np.roll(streaks, 8, axis=0)

    height = height + (grain - 0.5) * 0.24 + (fine - 0.5) * 0.10 + (streaks - 0.5) * 0.08
    height = (height - height.min()) / max(float(height.max() - height.min()), 1e-6)

    # 1. Albedo: dark blackened wrought iron with warm charcoal-bronze patina on hammered ridges & subtle crevice oxide
    ridge = np.clip((height - 0.52) / 0.48, 0.0, 1.0)
    crevice = np.clip((0.42 - height) / 0.42, 0.0, 1.0)
    oxide_mask = np.clip((grain - 0.54) * 2.4, 0.0, 1.0) * crevice

    base_r = 0.16 + 0.14 * ridge - 0.06 * crevice + 0.10 * oxide_mask
    base_g = 0.13 + 0.11 * ridge - 0.055 * crevice + 0.05 * oxide_mask
    base_b = 0.105 + 0.085 * ridge - 0.05 * crevice + 0.015 * oxide_mask
    albedo = np.stack([base_r, base_g, base_b], axis=-1)
    albedo = np.clip(albedo * 255.0, 0, 255).astype(np.uint8)
    Image.fromarray(albedo, mode="RGB").save(out_dir / "holder_iron_albedo.webp", format="WEBP", quality=86, method=6)

    # 2. Tangent-space Normal map from tileable height gradients
    hx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 4.2
    hy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 4.2
    nx = -hx
    ny = -hy
    nz = np.ones_like(height)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx /= nlen
    ny /= nlen
    nz /= nlen
    normal_rgb = np.stack([(nx * 0.5 + 0.5), (ny * 0.5 + 0.5), (nz * 0.5 + 0.5)], axis=-1)
    normal_rgb = np.clip(normal_rgb * 255.0, 0, 255).astype(np.uint8)
    Image.fromarray(normal_rgb, mode="RGB").save(out_dir / "holder_iron_normal.webp", format="WEBP", quality=88, method=6)

    # 3. ORM map: R = AO, G = Roughness, B = Metalness
    ao = np.clip(0.62 + 0.38 * height - 0.12 * crevice, 0.42, 1.0)
    roughness = np.clip(0.68 - 0.24 * ridge + 0.14 * oxide_mask + (fine - 0.5) * 0.08, 0.38, 0.86)
    metalness = np.clip(0.72 + 0.10 * ridge - 0.28 * oxide_mask, 0.38, 0.84)
    orm = np.stack([ao, roughness, metalness], axis=-1)
    orm = np.clip(orm * 255.0, 0, 255).astype(np.uint8)
    Image.fromarray(orm, mode="RGB").save(out_dir / "holder_iron_orm.webp", format="WEBP", quality=86, method=6)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    variants = [
        ("torch_holder_standing", build_standing_holder),
        ("torch_holder_wall", build_wall_holder),
        ("torch_holder_stake", build_stake_holder),
    ]
    for name, fn in variants:
        pos, norm, uv, idx = fn()
        out_path = OUT_DIR / f"{name}.glb"
        write_glb(out_path, name, pos, norm, uv, idx)
        print(f"wrote {out_path.relative_to(REPO_ROOT)}: {len(pos)} verts, {len(idx)//3} tris, {out_path.stat().st_size} B")

    bake_forged_iron_maps(OUT_DIR, size=512)
    for map_name in ("holder_iron_albedo.webp", "holder_iron_normal.webp", "holder_iron_orm.webp"):
        p = OUT_DIR / map_name
        print(f"wrote {p.relative_to(REPO_ROOT)}: {p.stat().st_size} B")


if __name__ == "__main__":
    main()
