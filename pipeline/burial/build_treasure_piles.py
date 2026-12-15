#!/usr/bin/env python3
"""Deterministic pure-Python builder (zero bpy) for Burial Chamber gilded offering mounds
(`burial.dark-heaps-of-small-pieces-beside-the-platform`).

Outputs (under public/assets/burial/mummy/):
  - treasure_piles.glb           (1 draw call, 1 material, <= 8,000 tris, POSITION/NORMAL/TEXCOORD_0/TANGENT)
  - treasure_piles_albedo.png    (2048x2048 8-bit RGB)
  - treasure_piles_normal.png    (2048x2048 8-bit RGB)
  - treasure_piles_orm.png       (2048x2048 8-bit RGB: R=AO, G=Roughness, B=Metalness)
  - manifest.json                (updated bytes, sha256, triangles, mounds, totalBytes)

Origin: [0, -3.5, -109.875] (chamber floor under the dais platform centre).
Left mound:  x in [-2.96, -1.89], y in [-0.03, 0.89], z in [-1.19, 0.33]
Right mound: x in [ 1.89,  2.98], y in [-0.03, 0.90], z in [-1.19, 0.33]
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

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "assets" / "burial" / "mummy"

# UV quadrant helper (padded slightly inward to avoid bilinear bleed across quadrant edges)
PAD = 0.012
QUAD_COINS = (0.0 + PAD, 0.5 - PAD, 0.0 + PAD, 0.5 - PAD)
QUAD_CHEST = (0.5 + PAD, 1.0 - PAD, 0.0 + PAD, 0.5 - PAD)
QUAD_BRONZE = (0.0 + PAD, 0.5 - PAD, 0.5 + PAD, 1.0 - PAD)
QUAD_JARS = (0.5 + PAD, 1.0 - PAD, 0.5 + PAD, 1.0 - PAD)


def map_uv(u: np.ndarray, v: np.ndarray, quad: Tuple[float, float, float, float]) -> Tuple[np.ndarray, np.ndarray]:
    u0, u1, v0, v1 = quad
    return u0 + np.clip(u, 0.0, 1.0) * (u1 - u0), v0 + np.clip(v, 0.0, 1.0) * (v1 - v0)


class MeshBuilder:
    def __init__(self) -> None:
        self.pos: List[np.ndarray] = []
        self.uv: List[np.ndarray] = []
        self.idx: List[np.ndarray] = []
        self.mound_ids: List[int] = []  # 0 for left, 1 for right
        self.vcount = 0

    def add_mesh(
        self,
        positions: np.ndarray,
        uvs: np.ndarray,
        indices: np.ndarray,
        quad: Tuple[float, float, float, float],
        mound_id: int,
    ) -> None:
        p = np.asarray(positions, dtype=np.float32)
        t = np.asarray(uvs, dtype=np.float32)
        u, v = map_uv(t[:, 0], t[:, 1], quad)
        t_mapped = np.stack([u, v], axis=1).astype(np.float32)
        ind = np.asarray(indices, dtype=np.uint32) + self.vcount
        self.pos.append(p)
        self.uv.append(t_mapped)
        self.idx.append(ind)
        self.mound_ids.extend([mound_id] * len(p))
        self.vcount += len(p)

    def build_lathe(
        self,
        profile: List[Tuple[float, float]],
        segs: int,
        center: Tuple[float, float, float],
        rot_xyz: Tuple[float, float, float],
        scale: Tuple[float, float, float],
        quad: Tuple[float, float, float, float],
        mound_id: int,
        u_repeat: float = 1.0,
    ) -> None:
        """Build a closed lathe-turned vessel/jar/chalice/platter."""
        rings = len(profile)
        verts = []
        uvs = []
        # Compute arc length for V
        arc = [0.0]
        for i in range(1, rings):
            dr = profile[i][0] - profile[i - 1][0]
            dy = profile[i][1] - profile[i - 1][1]
            arc.append(arc[-1] + math.hypot(dr, dy))
        total_arc = max(arc[-1], 1e-6)

        for r_i, (rad, y_val) in enumerate(profile):
            v_coord = arc[r_i] / total_arc
            for s_i in range(segs + 1):
                theta = (s_i / segs) * 2.0 * math.pi
                x = rad * math.cos(theta)
                z = rad * math.sin(theta)
                verts.append((x, y_val, z))
                uvs.append(((s_i / segs) * u_repeat % 1.0001, v_coord))

        indices = []
        stride = segs + 1
        for r_i in range(rings - 1):
            for s_i in range(segs):
                a = r_i * stride + s_i
                b = a + 1
                c = (r_i + 1) * stride + s_i
                d = c + 1
                # Outward winding (profile goes bottom -> top)
                indices.extend([a, c, b, b, c, d])

        p = np.array(verts, dtype=np.float32)
        p *= np.array(scale, dtype=np.float32)
        p = rotate_points(p, rot_xyz)
        p += np.array(center, dtype=np.float32)
        self.add_mesh(p, np.array(uvs, dtype=np.float32), np.array(indices, dtype=np.uint32), quad, mound_id)

    def build_vaulted_chest(
        self,
        center: Tuple[float, float, float],
        size: Tuple[float, float, float],
        yaw: float,
        quad: Tuple[float, float, float, float],
        mound_id: int,
    ) -> None:
        """Sculpted Egyptian domed/vaulted shrine offering chest with stepped plinth & arched lid."""
        w, h, d = size
        hx, hz = w * 0.5, d * 0.5
        body_h = h * 0.62
        lid_h = h * 0.38

        # Cross-section profile along Z (extruded along Z with 6 arch steps over top)
        # Build main box + stepped plinth + vaulted lid as clean manifold boxes/prism
        def add_box(cx: float, cy: float, cz: float, sx: float, sy: float, sz: float, uv_scale: float = 1.0) -> None:
            x0, x1 = cx - sx * 0.5, cx + sx * 0.5
            y0, y1 = cy - sy * 0.5, cy + sy * 0.5
            z0, z1 = cz - sz * 0.5, cz + sz * 0.5
            faces = [
                # +Z
                ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], [(0, 0), (1, 0), (1, 1), (0, 1)]),
                # -Z
                ([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], [(0, 0), (1, 0), (1, 1), (0, 1)]),
                # +X
                ([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], [(0, 0), (1, 0), (1, 1), (0, 1)]),
                # -X
                ([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], [(0, 0), (1, 0), (1, 1), (0, 1)]),
                # +Y
                ([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], [(0, 0), (1, 0), (1, 1), (0, 1)]),
                # -Y
                ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], [(0, 0), (1, 0), (1, 1), (0, 1)]),
            ]
            pts = []
            uvs = []
            inds = []
            base = 0
            for fv, fu in faces:
                pts.extend(fv)
                uvs.extend([(u * uv_scale, v * uv_scale) for u, v in fu])
                inds.extend([base, base + 1, base + 2, base, base + 2, base + 3])
                base += 4
            p = rotate_points(np.array(pts, dtype=np.float32), (0.0, yaw, 0.0))
            p += np.array(center, dtype=np.float32)
            self.add_mesh(p, np.array(uvs, dtype=np.float32), np.array(inds, dtype=np.uint32), quad, mound_id)

        # Stepped base plinth
        add_box(0.0, h * 0.05, 0.0, w * 1.06, h * 0.10, d * 1.06)
        # Main chest body
        add_box(0.0, h * 0.10 + body_h * 0.5, 0.0, w, body_h, d)
        # Upper cornice lip
        add_box(0.0, h * 0.10 + body_h + h * 0.03, 0.0, w * 1.05, h * 0.06, d * 1.05)

        # Vaulted arched lid along Z
        arch_segs = 8
        y_base = h * 0.10 + body_h + h * 0.05
        lid_w = w * 0.98
        lid_d = d * 1.02
        # Side barrel + end caps
        pts = []
        uvs = []
        inds = []
        for s in range(arch_segs + 1):
            t = s / arch_segs
            ang = math.pi * (1.0 - t)  # pi -> 0 (left to right)
            lx = (lid_w * 0.5) * math.cos(ang)
            ly = y_base + lid_h * 0.85 * math.sin(ang)
            pts.append((lx, ly, lid_d * 0.5))
            uvs.append((t, 0.0))
            pts.append((lx, ly, -lid_d * 0.5))
            uvs.append((t, 1.0))
        for s in range(arch_segs):
            a = s * 2
            b = a + 1
            c = a + 2
            d_i = a + 3
            inds.extend([a, c, b, b, c, d_i])

        # Front (+Z) and back (-Z) arch end-caps
        for sign, z_end in [(1.0, lid_d * 0.5), (-1.0, -lid_d * 0.5)]:
            c_idx = len(pts)
            pts.append((0.0, y_base, z_end))
            uvs.append((0.5, 0.15))
            ring_start = len(pts)
            for s in range(arch_segs + 1):
                t = s / arch_segs
                ang = math.pi * (1.0 - t)
                lx = (lid_w * 0.5) * math.cos(ang)
                ly = y_base + lid_h * 0.85 * math.sin(ang)
                pts.append((lx, ly, z_end))
                uvs.append((t, 0.15 + 0.7 * math.sin(ang)))
            for s in range(arch_segs):
                if sign > 0:
                    inds.extend([c_idx, ring_start + s + 1, ring_start + s])
                else:
                    inds.extend([c_idx, ring_start + s, ring_start + s + 1])

        p = rotate_points(np.array(pts, dtype=np.float32), (0.0, yaw, 0.0))
        p += np.array(center, dtype=np.float32)
        self.add_mesh(p, np.array(uvs, dtype=np.float32), np.array(inds, dtype=np.uint32), quad, mound_id)

    def build_coin_mound(
        self,
        center_xz: Tuple[float, float],
        radii_xz: Tuple[float, float],
        peak_h: float,
        seed: int,
        mound_id: int,
        rings: int = 10,
        segs: int = 24,
    ) -> None:
        """Organic displaced coin/rubble offering heap tapering smoothly to y = -0.025 floor skirt."""
        cx, cz = center_xz
        rx, rz = radii_xz
        verts = []
        uvs = []
        indices = []

        # Apex vertex
        apex_y = peak_h + 0.02 * math.sin(seed * 1.7)
        verts.append((cx, apex_y, cz))
        uvs.append((0.5, 0.5))

        for r_i in range(1, rings + 1):
            t = r_i / rings  # 0..1
            for s_i in range(segs + 1):
                theta = (s_i / segs) * 2.0 * math.pi
                # Organic irregular perimeter wobble (clamped so it never crosses dais or wall)
                wobble = (
                    1.0
                    + 0.06 * math.sin(theta * 3.0 + seed * 1.3)
                    + 0.04 * math.cos(theta * 5.0 - seed * 0.9)
                    + 0.025 * math.sin(theta * 7.0 + seed * 2.1)
                )
                r_eff = t * wobble
                lx = cx + rx * r_eff * math.cos(theta)
                lz = cz + rz * r_eff * math.sin(theta)
                # Smooth dome profile with lumpy coin-cluster ripples
                dome = math.cos(min(1.0, t) * math.pi * 0.5) ** 1.25
                ripple = (
                    0.024 * math.sin(lx * 14.0 + lz * 11.0 + seed) * math.cos(lz * 13.0 - lx * 9.0)
                    + 0.015 * math.sin(lx * 26.0 - lz * 21.0 + seed * 2.3)
                ) * math.sin(min(1.0, t) * math.pi)
                y = -0.024 + (peak_h + 0.024) * dome + ripple
                if r_i == rings:
                    y = -0.025  # solid floor-contact skirt
                verts.append((lx, y, lz))
                u = 0.5 + 0.48 * t * math.cos(theta)
                v = 0.5 + 0.48 * t * math.sin(theta)
                uvs.append((u, v))

        stride = segs + 1
        # Apex fan
        for s_i in range(segs):
            indices.extend([0, 1 + s_i + 1, 1 + s_i])
        # Rings
        for r_i in range(rings - 1):
            base0 = 1 + r_i * stride
            base1 = base0 + stride
            for s_i in range(segs):
                a = base0 + s_i
                b = a + 1
                c = base1 + s_i
                d = c + 1
                indices.extend([a, b, c, b, d, c])

        self.add_mesh(
            np.array(verts, dtype=np.float32),
            np.array(uvs, dtype=np.float32),
            np.array(indices, dtype=np.uint32),
            QUAD_COINS,
            mound_id,
        )

    def build_ingot_cluster(
        self,
        center: Tuple[float, float, float],
        size: Tuple[float, float, float],
        rot_xyz: Tuple[float, float, float],
        quad: Tuple[float, float, float, float],
        mound_id: int,
    ) -> None:
        """Trapezoidal gold/bronze bar ingot or stacked coin puck."""
        sx, sy, sz = size
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        tx, tz = hx * 0.78, hz * 0.82
        pts = np.array(
            [
                (-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz),
                (-tx,  hy, -tz), (tx,  hy, -tz), (tx,  hy, tz), (-tx,  hy, tz),
            ],
            dtype=np.float32,
        )
        uvs = np.array(
            [
                (0.1, 0.1), (0.9, 0.1), (0.9, 0.9), (0.1, 0.9),
                (0.2, 0.2), (0.8, 0.2), (0.8, 0.8), (0.2, 0.8),
            ],
            dtype=np.float32,
        )
        inds = np.array(
            [
                4, 7, 6, 4, 6, 5,  # top
                0, 1, 2, 0, 2, 3,  # bottom
                3, 2, 6, 3, 6, 7,  # +z
                1, 0, 4, 1, 4, 5,  # -z
                2, 1, 5, 2, 5, 6,  # +x
                0, 3, 7, 0, 7, 4,  # -x
            ],
            dtype=np.uint32,
        )
        pts = rotate_points(pts, rot_xyz) + np.array(center, dtype=np.float32)
        self.add_mesh(pts, uvs, inds, quad, mound_id)


def rotate_points(pts: np.ndarray, rot_xyz: Tuple[float, float, float]) -> np.ndarray:
    rx, ry, rz = rot_xyz
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    mx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]], dtype=np.float32)
    my = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], dtype=np.float32)
    mz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], dtype=np.float32)
    m = mz @ my @ mx
    return pts @ m.T


def compute_normals_and_tangents(
    positions: np.ndarray, uvs: np.ndarray, indices: np.ndarray
) -> Tuple[np.ndarray, np.ndarray]:
    """Compute smooth vertex normals and MikkTSpace-compatible vec4 tangents."""
    n_verts = len(positions)
    normals = np.zeros((n_verts, 3), dtype=np.float64)
    tan1 = np.zeros((n_verts, 3), dtype=np.float64)
    tan2 = np.zeros((n_verts, 3), dtype=np.float64)

    tris = indices.reshape(-1, 3)
    p0 = positions[tris[:, 0]].astype(np.float64)
    p1 = positions[tris[:, 1]].astype(np.float64)
    p2 = positions[tris[:, 2]].astype(np.float64)
    uv0 = uvs[tris[:, 0]].astype(np.float64)
    uv1 = uvs[tris[:, 1]].astype(np.float64)
    uv2 = uvs[tris[:, 2]].astype(np.float64)

    e1 = p1 - p0
    e2 = p2 - p0
    fn = np.cross(e1, e2)

    du1 = uv1[:, 0] - uv0[:, 0]
    dv1 = uv1[:, 1] - uv0[:, 1]
    du2 = uv2[:, 0] - uv0[:, 0]
    dv2 = uv2[:, 1] - uv0[:, 1]
    det = du1 * dv2 - du2 * dv1
    inv_det = np.where(np.abs(det) > 1e-10, 1.0 / np.where(np.abs(det) > 1e-10, det, 1.0), 0.0)

    sdir = (e1 * dv2[:, None] - e2 * dv1[:, None]) * inv_det[:, None]
    tdir = (e2 * du1[:, None] - e1 * du2[:, None]) * inv_det[:, None]

    for k in range(3):
        np.add.at(normals, tris[:, k], fn)
        np.add.at(tan1, tris[:, k], sdir)
        np.add.at(tan2, tris[:, k], tdir)

    n_len = np.linalg.norm(normals, axis=1, keepdims=True)
    normals = np.where(n_len > 1e-10, normals / np.maximum(n_len, 1e-10), np.array([[0.0, 1.0, 0.0]]))

    # Gram-Schmidt orthogonalize tangent
    dot_nt = np.sum(normals * tan1, axis=1, keepdims=True)
    t_ortho = tan1 - normals * dot_nt
    t_len = np.linalg.norm(t_ortho, axis=1, keepdims=True)

    # Fallback tangent perpendicular to normal where UV area was degenerate
    fallback_axis = np.where(np.abs(normals[:, 1:2]) < 0.9, np.array([[0.0, 1.0, 0.0]]), np.array([[1.0, 0.0, 0.0]]))
    fallback_t = np.cross(fallback_axis, normals)
    fallback_t /= np.maximum(np.linalg.norm(fallback_t, axis=1, keepdims=True), 1e-10)

    t_unit = np.where(t_len > 1e-8, t_ortho / np.maximum(t_len, 1e-8), fallback_t)
    w = np.where(np.sum(np.cross(normals, tan1) * tan2, axis=1) < 0.0, -1.0, 1.0)
    tangents = np.concatenate([t_unit, w[:, None]], axis=1).astype(np.float32)
    return normals.astype(np.float32), tangents


def build_geometry() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray, List[dict]]:
    mb = MeshBuilder()

    # Reusable Egyptian vessel profiles (radius, y)
    amphora_profile = [
        (0.001, 0.00), (0.065, 0.01), (0.095, 0.08), (0.125, 0.19),
        (0.118, 0.28), (0.062, 0.36), (0.056, 0.43), (0.076, 0.46),
        (0.062, 0.465), (0.042, 0.42),
    ]
    canopic_profile = [
        (0.001, 0.00), (0.062, 0.01), (0.082, 0.10), (0.098, 0.21),
        (0.092, 0.29), (0.068, 0.33), (0.080, 0.36), (0.070, 0.41),
        (0.040, 0.445), (0.001, 0.455),
    ]
    chalice_profile = [
        (0.001, 0.00), (0.068, 0.008), (0.052, 0.028), (0.024, 0.065),
        (0.022, 0.135), (0.042, 0.165), (0.088, 0.225), (0.102, 0.265),
        (0.090, 0.270), (0.064, 0.210), (0.001, 0.160),
    ]
    bowl_profile = [
        (0.001, 0.00), (0.072, 0.01), (0.118, 0.048), (0.132, 0.088),
        (0.122, 0.094), (0.096, 0.055), (0.001, 0.028),
    ]
    squat_jar_profile = [
        (0.001, 0.00), (0.070, 0.01), (0.115, 0.09), (0.122, 0.16),
        (0.082, 0.23), (0.066, 0.26), (0.082, 0.28), (0.064, 0.285),
        (0.048, 0.24),
    ]

    for mound_id, sign in [(0, -1.0), (1, 1.0)]:
        seed = 17 if sign < 0 else 43

        # 1. Primary undulating coin & tarnished-metal offering mound (floor skirt at y = -0.025)
        mb.build_coin_mound(
            center_xz=(sign * 2.43, -0.44),
            radii_xz=(0.48, 0.69),
            peak_h=0.40 if sign < 0 else 0.42,
            seed=seed,
            mound_id=mound_id,
            rings=9,
            segs=24,
        )
        # Secondary forward spill lobe toward +z
        mb.build_coin_mound(
            center_xz=(sign * 2.38, 0.02),
            radii_xz=(0.38, 0.27),
            peak_h=0.25 if sign < 0 else 0.27,
            seed=seed + 7,
            mound_id=mound_id,
            rings=6,
            segs=16,
        )
        # Rear spill lobe toward -z
        mb.build_coin_mound(
            center_xz=(sign * 2.48, -0.88),
            radii_xz=(0.38, 0.26),
            peak_h=0.31 if sign < 0 else 0.33,
            seed=seed + 13,
            mound_id=mound_id,
            rings=6,
            segs=16,
        )

        # 2. Vaulted gilded Egyptian funerary offering chests nestled along outer wall flank
        mb.build_vaulted_chest(
            center=(sign * 2.66, 0.30, -0.46),
            size=(0.42, 0.54, 0.62),
            yaw=sign * 0.08,
            quad=QUAD_CHEST,
            mound_id=mound_id,
        )
        mb.build_vaulted_chest(
            center=(sign * 2.62, 0.16, 0.02),
            size=(0.36, 0.38, 0.44),
            yaw=-sign * 0.14,
            quad=QUAD_CHEST,
            mound_id=mound_id,
        )

        # 3. Sculpted Egyptian offering jars, amphorae & canopic vessels facing the dais
        mb.build_lathe(
            amphora_profile, 14,
            center=(sign * 2.26, 0.22, -0.62),
            rot_xyz=(0.06, sign * 0.4, -sign * 0.08),
            scale=(1.05, 1.08, 1.05),
            quad=QUAD_JARS,
            mound_id=mound_id,
        )
        mb.build_lathe(
            canopic_profile, 14,
            center=(sign * 2.16, 0.18, -0.22),
            rot_xyz=(-0.04, sign * 0.9, sign * 0.06),
            scale=(0.98, 1.02, 0.98),
            quad=QUAD_JARS,
            mound_id=mound_id,
        )
        mb.build_lathe(
            squat_jar_profile, 14,
            center=(sign * 2.28, 0.14, 0.10),
            rot_xyz=(0.08, -sign * 0.5, -sign * 0.10),
            scale=(0.95, 0.96, 0.95),
            quad=QUAD_JARS,
            mound_id=mound_id,
        )
        mb.build_lathe(
            amphora_profile, 12,
            center=(sign * 2.54, 0.24, -0.92),
            rot_xyz=(-0.10, sign * 1.1, sign * 0.07),
            scale=(0.92, 0.95, 0.92),
            quad=QUAD_JARS,
            mound_id=mound_id,
        )

        # 4. Hammered bronze & gilded chalices and offering bowls catching firelight
        mb.build_lathe(
            chalice_profile, 14,
            center=(sign * 2.10, 0.16, -0.46),
            rot_xyz=(0.12, sign * 0.3, -sign * 0.14),
            scale=(1.0, 1.05, 1.0),
            quad=QUAD_BRONZE,
            mound_id=mound_id,
        )
        mb.build_lathe(
            bowl_profile, 14,
            center=(sign * 2.12, 0.10, -0.02),
            rot_xyz=(0.18, sign * 0.7, sign * 0.12),
            scale=(1.08, 1.05, 1.08),
            quad=QUAD_BRONZE,
            mound_id=mound_id,
        )
        mb.build_lathe(
            bowl_profile, 12,
            center=(sign * 2.34, 0.34, -0.36),
            rot_xyz=(-0.22, -sign * 0.4, -sign * 0.18),
            scale=(0.94, 0.95, 0.94),
            quad=QUAD_BRONZE,
            mound_id=mound_id,
        )
        mb.build_lathe(
            chalice_profile, 12,
            center=(sign * 2.22, 0.20, -0.84),
            rot_xyz=(0.24, sign * 1.4, -sign * 0.22),
            scale=(0.88, 0.92, 0.88),
            quad=QUAD_BRONZE,
            mound_id=mound_id,
        )

        # 5. Faceted antique gold/bronze ingots & coin-bar stacks embedded along the mound slopes
        ingot_specs = [
            ((sign * 2.04, 0.08, -0.32), (0.14, 0.045, 0.07), (0.15, sign * 0.45, -sign * 0.28)),
            ((sign * 2.18, 0.24, -0.50), (0.13, 0.042, 0.065), (-0.18, -sign * 0.30, sign * 0.22)),
            ((sign * 2.06, 0.07,  0.14), (0.12, 0.040, 0.062), (0.22, sign * 0.80, -sign * 0.15)),
            ((sign * 2.36, 0.38, -0.58), (0.15, 0.048, 0.075), (-0.12, sign * 0.15, sign * 0.18)),
            ((sign * 2.12, 0.12, -0.72), (0.13, 0.044, 0.068), (0.14, -sign * 0.65, -sign * 0.20)),
            ((sign * 2.48, 0.22,  0.18), (0.12, 0.040, 0.060), (-0.20, sign * 0.55, sign * 0.16)),
        ]
        for pos_i, sz_i, rot_i in ingot_specs:
            mb.build_ingot_cluster(pos_i, sz_i, rot_i, QUAD_BRONZE, mound_id)

    positions = np.concatenate(mb.pos, axis=0).astype(np.float32)
    uvs = np.concatenate(mb.uv, axis=0).astype(np.float32)
    indices = np.concatenate(mb.idx, axis=0).astype(np.uint32)
    mound_ids = np.array(mb.mound_ids, dtype=np.int32)

    # Compute exact per-mound bounding boxes
    mounds = []
    for mid in (0, 1):
        mp = positions[mound_ids == mid]
        mounds.append(
            {
                "min": [round(float(v), 4) for v in mp.min(axis=0)],
                "max": [round(float(v), 4) for v in mp.max(axis=0)],
            }
        )

    normals, tangents = compute_normals_and_tangents(positions, uvs, indices)
    return positions, normals, uvs, tangents, indices, mounds


def write_glb(
    path: Path,
    positions: np.ndarray,
    normals: np.ndarray,
    uvs: np.ndarray,
    tangents: np.ndarray,
    indices: np.ndarray,
) -> None:
    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    pos_b = positions.astype("<f4").tobytes()
    nrm_b = normals.astype("<f4").tobytes()
    uv_b = uvs.astype("<f4").tobytes()
    tan_b = tangents.astype("<f4").tobytes()
    idx_b = indices.astype("<u4").tobytes()

    chunks = [pos_b, nrm_b, uv_b, tan_b, idx_b]
    offsets = []
    cur = 0
    for c in chunks:
        offsets.append(cur)
        cur += len(c)
    bin_blob = pad4(b"".join(chunks))

    pos_min = [float(x) for x in positions.min(axis=0)]
    pos_max = [float(x) for x in positions.max(axis=0)]

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_treasure_piles.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "treasure_piles", "mesh": 0}],
        "materials": [
            {
                "name": "burial_treasure_piles_mat",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "metallicFactor": 1.0,
                    "roughnessFactor": 1.0,
                },
                "emissiveFactor": [0.0, 0.0, 0.0],
            }
        ],
        "meshes": [
            {
                "name": "treasure_piles",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 0,
                            "NORMAL": 1,
                            "TEXCOORD_0": 2,
                            "TANGENT": 3,
                        },
                        "indices": 4,
                        "material": 0,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": len(pos_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": len(nrm_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": len(uv_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": len(tan_b), "target": 34962},
            {"buffer": 0, "byteOffset": offsets[4], "byteLength": len(idx_b), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(positions),
                "type": "VEC3",
                "min": pos_min,
                "max": pos_max,
            },
            {"bufferView": 1, "componentType": 5126, "count": len(normals), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uvs), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5126, "count": len(tangents), "type": "VEC4"},
            {"bufferView": 4, "componentType": 5125, "count": len(indices), "type": "SCALAR"},
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    rem = len(json_bytes) % 4
    if rem:
        json_bytes += b" " * (4 - rem)

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<3I", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<2I", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<2I", len(bin_blob), 0x004E4942) + bin_blob
    path.write_bytes(header + json_chunk + bin_chunk)


def value_noise_2d(h: int, w: int, grid: int, rng: np.random.Generator) -> np.ndarray:
    """Smooth tileable 2D value noise upsampled to (h, w)."""
    base = rng.random((grid, grid), dtype=np.float32)
    img = Image.fromarray((base * 255.0).astype(np.uint8), mode="L").resize((w, h), resample=Image.BICUBIC)
    return np.asarray(img, dtype=np.float32) / 255.0


def build_pbr_maps(size: int = 2048) -> Tuple[Image.Image, Image.Image, Image.Image]:
    """Generate 2048x2048 8-bit RGB Albedo, Normal, and ORM maps with 4 quadrant material zones."""
    rng = np.random.default_rng(20261215)
    half = size // 2

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.zeros((size, size), dtype=np.float32)
    ao = np.ones((size, size), dtype=np.float32)
    rough = np.full((size, size), 0.55, dtype=np.float32)
    metal = np.zeros((size, size), dtype=np.float32)

    # Coordinate grids for one quadrant (half x half)
    yy, xx = np.mgrid[0:half, 0:half].astype(np.float32) / float(half)
    n_coarse = value_noise_2d(half, half, 24, rng)
    n_mid = value_noise_2d(half, half, 64, rng)
    n_fine = value_noise_2d(half, half, 192, rng)
    fbm = 0.50 * n_coarse + 0.32 * n_mid + 0.18 * n_fine

    # ------------------------------------------------------------------
    # Q0 (v in [0, 0.5], u in [0, 0.5]): Heaped antique coins, bronze pieces & dark rubble
    # Note: glTF flipY=false -> image row 0 is v=0, row half is v=0.5.
    # ------------------------------------------------------------------
    coin_h = np.zeros((half, half), dtype=np.float32)
    coin_tint = np.zeros((half, half), dtype=np.float32)
    # Stamp 2,600 overlapping hammered gold/bronze coin discs & small nuggets
    n_coins = 2600
    cxs = rng.integers(18, half - 18, size=n_coins)
    cys = rng.integers(18, half - 18, size=n_coins)
    crads = rng.integers(7, 17, size=n_coins)
    ctones = rng.random(n_coins, dtype=np.float32)
    for cx, cy, rad, tone in zip(cxs, cys, crads, ctones):
        r = int(rad)
        y0, y1 = cy - r, cy + r + 1
        x0, x1 = cx - r, cx + r + 1
        dy, dx = np.ogrid[-r:r + 1, -r:r + 1]
        d2 = (dx * dx + dy * dy).astype(np.float32) / float(r * r)
        mask = d2 <= 1.0
        # Raised coin rim + slightly recessed stamped face
        disc_h = np.where(mask, 0.55 + 0.35 * np.exp(-((np.sqrt(np.minimum(d2, 1.0)) - 0.80) / 0.18) ** 2) + 0.10 * (1.0 - d2), 0.0)
        cur = coin_h[y0:y1, x0:x1]
        # Layer coins so newer ones sit slightly higher with crevice drop around rim
        upd = mask & (disc_h >= cur * 0.62)
        cur[upd] = np.maximum(cur[upd] * 0.45, disc_h[upd])
        coin_tint[y0:y1, x0:x1][upd] = tone

    q0_h = np.clip(coin_h * 0.82 + fbm * 0.22, 0.0, 1.0)
    # Dark dusty offering crevices -> antique patinated bronze -> warm hammered gold coin faces
    crevice = np.clip((q0_h - 0.22) / 0.58, 0.0, 1.0)
    gold_col = np.array([0.62, 0.42, 0.14], dtype=np.float32)
    bronze_col = np.array([0.28, 0.18, 0.09], dtype=np.float32)
    dark_col = np.array([0.055, 0.038, 0.022], dtype=np.float32)
    piece_col = bronze_col[None, None, :] * (1.0 - coin_tint[:, :, None]) + gold_col[None, None, :] * coin_tint[:, :, None]
    q0_alb = dark_col[None, None, :] * (1.0 - crevice[:, :, None]) + piece_col * crevice[:, :, None]
    q0_alb *= (0.80 + 0.35 * fbm[:, :, None])

    albedo[0:half, 0:half] = np.clip(q0_alb, 0.0, 1.0)
    height[0:half, 0:half] = q0_h
    ao[0:half, 0:half] = np.clip(0.32 + 0.68 * crevice, 0.25, 1.0)
    rough[0:half, 0:half] = np.clip(0.86 - 0.46 * crevice + 0.10 * n_fine, 0.28, 0.94)
    metal[0:half, 0:half] = np.clip(0.10 + 0.78 * crevice * (0.55 + 0.45 * coin_tint), 0.0, 0.92)

    # ------------------------------------------------------------------
    # Q1 (v in [0, 0.5], u in [0.5, 1.0]): Gilded cedar & hammered gold-leaf chests
    # ------------------------------------------------------------------
    border_u = np.minimum(xx, 1.0 - xx)
    border_v = np.minimum(yy, 1.0 - yy)
    edge_d = np.minimum(border_u, border_v)
    frame_mask = (edge_d < 0.10).astype(np.float32)
    inner_rib = ((edge_d >= 0.10) & (edge_d < 0.145)).astype(np.float32)
    # Beaten gold-leaf hammer dimples + subtle vertical cedar grain
    dimple = 0.5 + 0.5 * np.sin(xx * 110.0 + n_mid * 6.0) * np.cos(yy * 110.0 - n_mid * 5.0)
    wood_grain = 0.5 + 0.5 * np.sin(xx * 180.0 + n_coarse * 14.0)
    q1_h = 0.45 + 0.32 * frame_mask - 0.18 * inner_rib + 0.12 * dimple + 0.08 * fbm

    gilt_panel = np.array([0.34, 0.20, 0.07], dtype=np.float32) * (0.76 + 0.34 * fbm[:, :, None])
    cedar_dark = np.array([0.11, 0.06, 0.025], dtype=np.float32) * (0.75 + 0.40 * wood_grain[:, :, None])
    gold_band = np.array([0.46, 0.29, 0.10], dtype=np.float32) * (0.80 + 0.28 * dimple[:, :, None])
    q1_alb = gilt_panel * (1.0 - inner_rib[:, :, None]) + cedar_dark * inner_rib[:, :, None]
    q1_alb = q1_alb * (1.0 - frame_mask[:, :, None]) + gold_band * frame_mask[:, :, None]

    albedo[0:half, half:size] = np.clip(q1_alb, 0.0, 1.0)
    height[0:half, half:size] = np.clip(q1_h, 0.0, 1.0)
    ao[0:half, half:size] = np.clip(0.84 - 0.44 * inner_rib + 0.08 * frame_mask, 0.38, 1.0)
    rough[0:half, half:size] = np.clip(0.54 + 0.32 * inner_rib - 0.08 * frame_mask + 0.12 * fbm, 0.36, 0.92)
    metal[0:half, half:size] = np.clip(0.68 - 0.56 * inner_rib + 0.10 * frame_mask, 0.08, 0.84)

    # ------------------------------------------------------------------
    # Q2 (v in [0.5, 1.0], u in [0, 0.5]): Hammered antique bronze & burnished gold vessels
    # ------------------------------------------------------------------
    lathe_rings = 0.5 + 0.5 * np.sin(yy * 240.0 + n_mid * 3.0)
    rim_band = ((yy > 0.78) & (yy < 0.92)).astype(np.float32)
    q2_h = 0.45 + 0.18 * rim_band + 0.14 * fbm + 0.08 * lathe_rings + 0.08 * dimple
    patina = np.clip((n_coarse - 0.45) * 1.8, 0.0, 1.0)
    brz_base = np.array([0.46, 0.28, 0.11], dtype=np.float32)
    brz_gold = np.array([0.74, 0.51, 0.18], dtype=np.float32)
    brz_tarnish = np.array([0.16, 0.11, 0.06], dtype=np.float32)
    q2_alb = brz_base[None, None, :] * (1.0 - rim_band[:, :, None]) + brz_gold[None, None, :] * rim_band[:, :, None]
    q2_alb = q2_alb * (1.0 - 0.48 * patina[:, :, None]) + brz_tarnish[None, None, :] * (0.48 * patina[:, :, None])
    q2_alb *= (0.82 + 0.30 * fbm[:, :, None])

    albedo[half:size, 0:half] = np.clip(q2_alb, 0.0, 1.0)
    height[half:size, 0:half] = np.clip(q2_h, 0.0, 1.0)
    ao[half:size, 0:half] = np.clip(0.84 - 0.24 * patina + 0.12 * rim_band, 0.45, 1.0)
    rough[half:size, 0:half] = np.clip(0.36 + 0.32 * patina - 0.08 * rim_band + 0.08 * n_fine, 0.22, 0.80)
    metal[half:size, 0:half] = np.clip(0.86 - 0.35 * patina + 0.06 * rim_band, 0.35, 0.94)

    # ------------------------------------------------------------------
    # Q3 (v in [0.5, 1.0], u in [0.5, 1.0]): Honey-veined Egyptian alabaster & terracotta jars
    # ------------------------------------------------------------------
    veins = 0.5 + 0.5 * np.sin(yy * 46.0 + n_coarse * 8.5 + 0.4 * np.sin(xx * 18.0))
    collar = (((yy > 0.66) & (yy < 0.71)) | ((yy > 0.74) & (yy < 0.77))).astype(np.float32)
    q3_h = 0.50 + 0.12 * collar + 0.10 * veins + 0.10 * fbm
    alab_light = np.array([0.66, 0.48, 0.28], dtype=np.float32)
    alab_dark = np.array([0.36, 0.21, 0.11], dtype=np.float32)
    collar_col = np.array([0.14, 0.09, 0.05], dtype=np.float32)
    q3_alb = alab_dark[None, None, :] * (1.0 - veins[:, :, None]) + alab_light[None, None, :] * veins[:, :, None]
    q3_alb = q3_alb * (1.0 - collar[:, :, None]) + collar_col[None, None, :] * collar[:, :, None]
    q3_alb *= (0.84 + 0.28 * fbm[:, :, None])

    albedo[half:size, half:size] = np.clip(q3_alb, 0.0, 1.0)
    height[half:size, half:size] = np.clip(q3_h, 0.0, 1.0)
    ao[half:size, half:size] = np.clip(0.88 - 0.22 * collar - 0.12 * (1.0 - veins), 0.50, 1.0)
    rough[half:size, half:size] = np.clip(0.56 + 0.18 * collar + 0.12 * fbm, 0.38, 0.86)
    metal[half:size, half:size] = np.full((half, half), 0.04, dtype=np.float32)

    # Compute tangent-space normal map from height field via Sobel-like central differences
    strength = 4.2
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * strength
    nx = -dx
    ny = -dy
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    nrm_rgb = np.stack([nx * inv_len * 0.5 + 0.5, ny * inv_len * 0.5 + 0.5, nz * inv_len * 0.5 + 0.5], axis=2)

    orm_rgb = np.stack([ao, rough, metal], axis=2)

    def to_img(arr: np.ndarray) -> Image.Image:
        u8 = np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8)
        return Image.fromarray(u8, mode="RGB")

    return to_img(albedo), to_img(nrm_rgb), to_img(orm_rgb)


def sha256_file(path: Path) -> Tuple[int, str]:
    data = path.read_bytes()
    return len(data), hashlib.sha256(data).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    positions, normals, uvs, tangents, indices, mounds = build_geometry()
    tris = len(indices) // 3
    assert tris <= 8000, f"triangle budget exceeded: {tris} > 8000"

    glb_path = OUT_DIR / "treasure_piles.glb"
    write_glb(glb_path, positions, normals, uvs, tangents, indices)

    alb_img, nrm_img, orm_img = build_pbr_maps(2048)
    alb_path = OUT_DIR / "treasure_piles_albedo.png"
    nrm_path = OUT_DIR / "treasure_piles_normal.png"
    orm_path = OUT_DIR / "treasure_piles_orm.png"
    alb_img.save(alb_path, format="PNG", optimize=True)
    nrm_img.save(nrm_path, format="PNG", optimize=True)
    orm_img.save(orm_path, format="PNG", optimize=True)

    manifest_path = OUT_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    manifest["source"] = (
        "treasure_piles built by pipeline/burial/build_treasure_piles.py (deterministic pure-Python, zero bpy); "
        "mummy from MPFB v2.0.18 CC0 base mesh"
    )
    manifest["assets"]["treasure_piles"]["triangles"] = int(tris)
    manifest["assets"]["treasure_piles"]["drawCalls"] = 1
    manifest["assets"]["treasure_piles"]["materials"] = 1
    manifest["assets"]["treasure_piles"]["mounds"] = mounds

    for fname in ("treasure_piles.glb", "treasure_piles_albedo.png", "treasure_piles_normal.png", "treasure_piles_orm.png"):
        b, h = sha256_file(OUT_DIR / fname)
        manifest["files"][fname] = {"bytes": b, "sha256": h}

    manifest["totalBytes"] = sum(entry["bytes"] for entry in manifest["files"].values())
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    print(
        f"Built treasure_piles: verts={len(positions)} tris={tris} "
        f"mounds={mounds} totalBytes={manifest['totalBytes']}"
    )


if __name__ == "__main__":
    main()
