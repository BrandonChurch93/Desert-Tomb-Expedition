#!/usr/bin/env python3
"""
Deterministic zero-bpy builder for the Hero Giant Scorpion (scorpion.giant-scorpion).

Generates:
  - public/assets/creatures/scorpion/scorpion.glb
  - public/assets/creatures/scorpion/scorpion_albedo.png  (1024x1024 RGB)
  - public/assets/creatures/scorpion/scorpion_normal.png  (1024x1024 RGB)
  - public/assets/creatures/scorpion/scorpion_orm.png     (1024x1024 RGB)
  - public/assets/creatures/scorpion/manifest.json

Coordinates in scorpion.glb are sculpt-local Z-up (+X right, -Y toward jaws, +Z up),
matching scorpionJointGeometry() in src/creatures/scorpionLoader.ts which converts
(x, y, z)_glb -> (x, z, -y)_three.

Run:
  python3 pipeline/scorpion/build_scorpion.py [output_dir]
"""

import json
import math
import os
import struct
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
DEFAULT_OUT = os.path.join(REPO, "public", "assets", "creatures", "scorpion")

SCORPION_FEMUR_LENGTH_M = 1.20
SCORPION_TIBIA_LENGTH_M = 1.30
TAIL_SEG_LENGTHS = [0.52, 0.55, 0.55, 0.52, 0.48]
TAIL_SEG_RADII = [0.21, 0.19, 0.17, 0.155, 0.13]
TELSON_LEN = 0.42
TELSON_RADIUS = 0.16


def _norm(v):
    n = np.linalg.norm(v)
    return v / n if n > 1e-8 else np.array([0.0, 1.0, 0.0], dtype=np.float64)


class MeshBuilder:
    """Accumulates indexed triangle sub-meshes in Three.js (+Y up, +Z forward) space."""

    def __init__(self):
        self.pos = []
        self.uv = []
        self.idx = []

    def add_raw(self, positions, uvs, indices):
        base = len(self.pos)
        self.pos.extend(positions)
        self.uv.extend(uvs)
        self.idx.extend([i + base for i in indices])

    def add_loft(self, rings, radial_segs=16, cap_start=True, cap_end=True, u_scale=1.0, v_range=(0.08, 0.92)):
        """Lofts an anatomical ring sequence with optional ventral flattening and 4-keel chitin carinae."""
        cols = radial_segs + 1
        base = len(self.pos)
        positions = []
        uvs = []
        indices = []

        v0_map, v1_map = v_range
        n_rings = len(rings)
        for ri, ring in enumerate(rings):
            c = np.array(ring["center"], dtype=np.float64)
            t = _norm(np.array(ring["tangent"], dtype=np.float64))
            up_in = np.array(ring["up"], dtype=np.float64)
            right = np.cross(up_in, t)
            if np.linalg.norm(right) < 1e-6:
                right = np.array([1.0, 0.0, 0.0], dtype=np.float64)
            else:
                right = _norm(right)
            n_up = _norm(np.cross(t, right))

            rx = ring["rx"]
            ry = ring["ry"]
            keel = ring.get("keel", 0.0)
            flat_bottom = ring.get("flat_bottom", 0.0)
            v_local = ring.get("v", ri / max(1, n_rings - 1))
            v_tex = v0_map + (v1_map - v0_map) * v_local

            for si in range(cols):
                u = si / radial_segs
                theta = u * math.pi * 2.0
                cx = math.cos(theta)
                cy = math.sin(theta)
                if flat_bottom > 0.0 and cy < 0.0:
                    cy *= 1.0 - flat_bottom * 0.55
                ridge = 1.0
                if keel > 0.0:
                    k_wave = math.cos(theta * 4.0)
                    ridge += keel * 0.14 * max(0.0, k_wave)
                p = c + right * (cx * rx * ridge) + n_up * (cy * ry * ridge)
                positions.append((float(p[0]), float(p[1]), float(p[2])))
                uvs.append((float((u * u_scale) % 1.0 if u < 1.0 else u_scale % 1.0 or 1.0), float(v_tex)))

        for ri in range(n_rings - 1):
            for si in range(radial_segs):
                a = ri * cols + si
                b = (ri + 1) * cols + si
                c_i = (ri + 1) * cols + (si + 1)
                d = ri * cols + (si + 1)
                indices.extend([a, d, b, b, d, c_i])

        if cap_start:
            r0 = rings[0]
            ci = len(positions)
            positions.append(tuple(float(x) for x in r0["center"]))
            uvs.append((0.5, float(v0_map)))
            for si in range(radial_segs):
                indices.extend([ci, si + 1, si])

        if cap_end:
            rN = rings[-1]
            row = (n_rings - 1) * cols
            ci = len(positions)
            positions.append(tuple(float(x) for x in rN["center"]))
            uvs.append((0.5, float(v1_map)))
            for si in range(radial_segs):
                indices.extend([ci, row + si, row + si + 1])

        self.add_raw(positions, uvs, indices)

    def add_ellipsoid(self, center, radii, segs_u=14, segs_v=10, uv_box=(0.05, 0.95, 0.05, 0.95)):
        """Adds a smooth UV-mapped ellipsoid (used for ocular tubercle, sternum, and ocelli eyes)."""
        cx, cy, cz = center
        rx, ry, rz = radii
        u0, u1, v0, v1 = uv_box
        positions = []
        uvs = []
        indices = []
        cols = segs_u + 1
        for iv in range(segs_v + 1):
            fv = iv / segs_v
            phi = fv * math.pi
            sp = math.sin(phi)
            cp = math.cos(phi)
            for iu in range(cols):
                fu = iu / segs_u
                th = fu * math.pi * 2.0
                x = cx + rx * sp * math.cos(th)
                y = cy + ry * cp
                z = cz + rz * sp * math.sin(th)
                positions.append((float(x), float(y), float(z)))
                uvs.append((float(u0 + (u1 - u0) * fu), float(v0 + (v1 - v0) * fv)))
        for iv in range(segs_v):
            for iu in range(segs_u):
                a = iv * cols + iu
                b = (iv + 1) * cols + iu
                c_i = (iv + 1) * cols + (iu + 1)
                d = iv * cols + (iu + 1)
                if iv > 0:
                    indices.extend([a, d, b])
                if iv < segs_v - 1:
                    indices.extend([b, d, c_i])
        self.add_raw(positions, uvs, indices)

    def add_cone(self, radius, height, segs=6, rot_x=0.0, rot_y=0.0, rot_z=0.0, translate=(0.0, 0.0, 0.0), uv_box=(0.1, 0.9, 0.1, 0.9)):
        """Adds an oriented sculpted cone (spines, brow horns, crushing teeth, claws, setae)."""
        u0, u1, v0, v1 = uv_box
        # Build along +Y from -height/2 to +height/2 like THREE.ConeGeometry
        verts = []
        uvs = []
        idxs = []
        half = height * 0.5
        # Base ring (0..segs), tip ring (segs+1..2*segs+1)
        for i in range(segs + 1):
            fu = i / segs
            th = fu * math.pi * 2.0
            verts.append((radius * math.cos(th), -half, radius * math.sin(th)))
            uvs.append((u0 + (u1 - u0) * fu, v0))
        tip_start = len(verts)
        for i in range(segs + 1):
            fu = i / segs
            verts.append((0.0, half, 0.0))
            uvs.append((u0 + (u1 - u0) * fu, v1))
        for i in range(segs):
            idxs.extend([i, tip_start + i, i + 1])
        # Base cap (outward normal -Y)
        c_idx = len(verts)
        verts.append((0.0, -half, 0.0))
        uvs.append(((u0 + u1) * 0.5, v0))
        for i in range(segs):
            idxs.extend([c_idx, i, i + 1])

        # Apply Euler rotations in X -> Y -> Z order matching THREE calls
        arr = np.array(verts, dtype=np.float64)
        if abs(rot_x) > 1e-8:
            cx, sx = math.cos(rot_x), math.sin(rot_x)
            m = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
            arr = arr @ m.T
        if abs(rot_y) > 1e-8:
            cy, sy = math.cos(rot_y), math.sin(rot_y)
            m = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
            arr = arr @ m.T
        if abs(rot_z) > 1e-8:
            cz, sz = math.cos(rot_z), math.sin(rot_z)
            m = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
            arr = arr @ m.T
        arr += np.array(translate, dtype=np.float64)
        self.add_raw([tuple(float(v) for v in row) for row in arr], uvs, idxs)

    def finalize_z_up(self):
        """Converts accumulated Three.js (+Y up, +Z forward) mesh to Z-up GLB (+Z up, -Y forward) with smooth normals."""
        p_three = np.array(self.pos, dtype=np.float32)
        uv = np.array(self.uv, dtype=np.float32)
        idx = np.array(self.idx, dtype=np.uint32)

        # (x, y, z)_three -> (x, -z, y)_glb (det = +1, preserves triangle winding)
        p_glb = np.empty_like(p_three)
        p_glb[:, 0] = p_three[:, 0]
        p_glb[:, 1] = -p_three[:, 2]
        p_glb[:, 2] = p_three[:, 1]

        # Compute area-weighted smooth vertex normals and verify outward signed volume
        nrm = np.zeros_like(p_glb, dtype=np.float64)
        tris = idx.reshape(-1, 3)
        v0 = p_glb[tris[:, 0]].astype(np.float64)
        v1 = p_glb[tris[:, 1]].astype(np.float64)
        v2 = p_glb[tris[:, 2]].astype(np.float64)
        fn = np.cross(v1 - v0, v2 - v0)
        signed_vol = float(np.sum(np.einsum("ij,ij->i", v0, np.cross(v1, v2))) / 6.0)
        if signed_vol <= 0.0:
            raise ValueError(f"Inverted winding detected: signed_vol={signed_vol:.6f}")
        for k in range(3):
            np.add.at(nrm, tris[:, k], fn)
        lens = np.linalg.norm(nrm, axis=1, keepdims=True)
        nrm = np.where(lens > 1e-10, nrm / np.maximum(lens, 1e-10), np.array([0.0, 0.0, 1.0]))
        nrm = nrm.astype(np.float32)

        return p_glb, nrm, uv, idx


# ---------------------------------------------------------------------------
# 20 Canonical Scorpion Part Builders
# ---------------------------------------------------------------------------

def build_carapace():
    mb = MeshBuilder()
    # A. Bevelled shield-shaped Prosoma / Cephalothorax (z in [0.22, 1.24], progressing along -Z)
    prosoma = [
        {"center": (0, -0.02, 1.24), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": 0.18, "ry": 0.075, "flat_bottom": 0.80, "keel": 0.25, "v": 0.00},
        {"center": (0, 0.015, 1.16), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": 0.34, "ry": 0.13, "flat_bottom": 0.85, "keel": 0.40, "v": 0.12},
        {"center": (0, 0.045, 1.04), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": 0.46, "ry": 0.18, "flat_bottom": 0.85, "keel": 0.50, "v": 0.28},
        {"center": (0, 0.075, 0.86), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": 0.56, "ry": 0.23, "flat_bottom": 0.85, "keel": 0.58, "v": 0.52},
        {"center": (0, 0.085, 0.62), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": 0.60, "ry": 0.25, "flat_bottom": 0.85, "keel": 0.54, "v": 0.74},
        {"center": (0, 0.075, 0.40), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": 0.59, "ry": 0.24, "flat_bottom": 0.85, "keel": 0.44, "v": 0.88},
        {"center": (0, 0.055, 0.24), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": 0.56, "ry": 0.22, "flat_bottom": 0.85, "keel": 0.30, "v": 1.00},
    ]
    mb.add_loft(prosoma, radial_segs=28, v_range=(0.06, 0.82))

    # Median ocular tubercle
    mb.add_ellipsoid((0.0, 0.245, 0.85), (0.14, 0.065, 0.175), segs_u=16, segs_v=10, uv_box=(0.15, 0.85, 0.25, 0.75))

    # Anterior brow horns flanking the chelicerae
    for s in (-1.0, 1.0):
        mb.add_cone(0.10, 0.25, segs=10, rot_x=math.pi * 0.46, rot_y=s * 0.22, translate=(s * 0.27, 0.08, 1.14), uv_box=(0.15, 0.85, 0.10, 0.80))

    # B. 7 overlapping arched Mesosoma tergite plates (z in [-1.26, +0.28])
    tergites = [
        (0.16, 0.59, 0.25, 0.25, 0.068),
        (-0.05, 0.62, 0.26, 0.26, 0.075),
        (-0.27, 0.61, 0.26, 0.26, 0.072),
        (-0.49, 0.56, 0.24, 0.25, 0.064),
        (-0.70, 0.49, 0.22, 0.24, 0.054),
        (-0.90, 0.40, 0.19, 0.23, 0.044),
        (-1.10, 0.30, 0.16, 0.25, 0.036),
    ]
    for zc, rx, ry, length, yc in tergites:
        half = length * 0.5
        rings = [
            {"center": (0, yc - 0.022, zc + half), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": rx * 0.88, "ry": ry * 0.84, "flat_bottom": 0.85, "keel": 0.22, "v": 0.00},
            {"center": (0, yc + 0.008, zc + half * 0.45), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": rx * 0.99, "ry": ry * 0.99, "flat_bottom": 0.85, "keel": 0.52, "v": 0.25},
            {"center": (0, yc + 0.018, zc - half * 0.10), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": rx * 1.02, "ry": ry * 1.03, "flat_bottom": 0.85, "keel": 0.62, "v": 0.55},
            {"center": (0, yc + 0.012, zc - half * 0.58), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": rx * 1.00, "ry": ry * 1.00, "flat_bottom": 0.85, "keel": 0.54, "v": 0.80},
            {"center": (0, yc - 0.026, zc - half), "tangent": (0, 0, -1), "up": (0, 1, 0), "rx": rx * 0.83, "ry": ry * 0.79, "flat_bottom": 0.85, "keel": 0.18, "v": 1.00},
        ]
        mb.add_loft(rings, radial_segs=24, v_range=(0.04, 0.82))

    # Ventral sternum under-plate
    mb.add_ellipsoid((0.0, -0.105, 0.04), (0.48, 0.155, 0.95), segs_u=20, segs_v=10, uv_box=(0.10, 0.90, 0.02, 0.22))
    return mb.finalize_z_up()


def build_eyes():
    mb = MeshBuilder()
    # UV box maps to dedicated glossy ocular corner (v in [0.88, 0.99])
    eye_uv = (0.04, 0.22, 0.88, 0.98)
    for s in (-1.0, 1.0):
        mb.add_ellipsoid((s * 0.056, 0.275, 0.88), (0.038, 0.034, 0.038), segs_u=12, segs_v=8, uv_box=eye_uv)
    lat_offsets = [
        (0.24, 0.155, 1.07),
        (0.29, 0.150, 1.02),
        (0.33, 0.145, 0.96),
    ]
    for s in (-1.0, 1.0):
        for x, y, z in lat_offsets:
            mb.add_ellipsoid((s * x, y, z), (0.024, 0.022, 0.024), segs_u=10, segs_v=6, uv_box=eye_uv)
    return mb.finalize_z_up()


def build_chelicera(side_sign):
    s = float(side_sign)
    mb = MeshBuilder()
    rings = [
        {"center": (0, 0, 0), "tangent": (0, 0, 1), "up": (0, 1, 0), "rx": 0.066, "ry": 0.062, "v": 0.0},
        {"center": (0, -0.008, 0.095), "tangent": (0, 0, 1), "up": (0, 1, 0), "rx": 0.082, "ry": 0.076, "keel": 0.30, "v": 0.45},
        {"center": (-s * 0.02, -0.018, 0.195), "tangent": (0, 0, 1), "up": (0, 1, 0), "rx": 0.052, "ry": 0.046, "v": 1.0},
    ]
    mb.add_loft(rings, radial_segs=10, v_range=(0.06, 0.80))
    for fang_sign in (-1.0, 1.0):
        mb.add_cone(
            0.028, 0.145, segs=6,
            rot_x=math.pi * 0.5 + fang_sign * 0.18,
            rot_z=s * 0.25,
            translate=(-s * 0.03, fang_sign * 0.032 - 0.01, 0.225),
            uv_box=(0.20, 0.80, 0.15, 0.75),
        )
    return mb.finalize_z_up()


def build_tail_segment(length, radius):
    mb = MeshBuilder()
    r_mid = radius * 1.06
    r_top = radius * 0.86
    rings = [
        {"center": (0, 0.0, 0), "tangent": (0, 1, 0), "up": (0, 0, 1), "rx": radius * 0.78, "ry": radius * 0.78, "keel": 0.15, "v": 0.00},
        {"center": (0, length * 0.12, 0), "tangent": (0, 1, 0), "up": (0, 0, 1), "rx": radius, "ry": radius * 1.04, "keel": 0.55, "v": 0.16},
        {"center": (0, length * 0.34, -radius * 0.06), "tangent": (0, 1, 0), "up": (0, 0, 1), "rx": r_mid * 0.99, "ry": r_mid * 1.06, "keel": 0.72, "v": 0.38},
        {"center": (0, length * 0.58, -radius * 0.08), "tangent": (0, 1, 0), "up": (0, 0, 1), "rx": r_mid, "ry": r_mid * 1.08, "keel": 0.76, "v": 0.60},
        {"center": (0, length * 0.86, -radius * 0.04), "tangent": (0, 1, 0), "up": (0, 0, 1), "rx": r_top * 1.05, "ry": r_top * 1.06, "keel": 0.65, "v": 0.86},
        {"center": (0, length, 0), "tangent": (0, 1, 0), "up": (0, 0, 1), "rx": r_top * 0.76, "ry": r_top * 0.76, "keel": 0.15, "v": 1.00},
    ]
    mb.add_loft(rings, radial_segs=22, v_range=(0.04, 0.82))
    for s in (-1.0, 1.0):
        mb.add_cone(
            radius * 0.19, radius * 0.56, segs=8,
            rot_x=-0.35, rot_z=-s * 0.30,
            translate=(s * radius * 0.56, length * 0.78, -radius * 0.65),
            uv_box=(0.25, 0.75, 0.25, 0.75),
        )
    return mb.finalize_z_up()


def build_telson():
    mb = MeshBuilder()
    L, R = TELSON_LEN, TELSON_RADIUS
    rings = [
        {"center": (0, 0.00, 0.00), "tangent": (0, 1, 0), "up": (0, 0, 1), "rx": R * 0.52, "ry": R * 0.52, "keel": 0.10, "v": 0.00},
        {"center": (0, L * 0.22, -0.02), "tangent": (0, 1, -0.08), "up": (0, 0, 1), "rx": R * 1.04, "ry": R * 1.14, "keel": 0.24, "v": 0.18},
        {"center": (0, L * 0.50, -0.03), "tangent": (0, 1, 0.00), "up": (0, 0, 1), "rx": R * 1.18, "ry": R * 1.28, "keel": 0.20, "v": 0.40},
        {"center": (0, L * 0.76, -0.015), "tangent": (0, 0.97, 0.24), "up": (0, 0, 1), "rx": R * 0.96, "ry": R * 1.04, "keel": 0.16, "v": 0.58},
        {"center": (0, L * 0.98, 0.025), "tangent": (0, 0.88, 0.48), "up": (0, 0, 1), "rx": R * 0.50, "ry": R * 0.54, "v": 0.72},
        {"center": (0, L + 0.09, 0.075), "tangent": (0, 0.76, 0.65), "up": (0, 0, 1), "rx": R * 0.30, "ry": R * 0.32, "v": 0.84},
        {"center": (0, L + 0.18, 0.135), "tangent": (0, 0.60, 0.80), "up": (0, 0, 1), "rx": R * 0.15, "ry": R * 0.16, "v": 0.93},
        {"center": (0, L + 0.255, 0.185), "tangent": (0, 0.45, 0.89), "up": (0, 0, 1), "rx": 0.008, "ry": 0.008, "v": 1.00},
    ]
    mb.add_loft(rings, radial_segs=20, v_range=(0.06, 0.82))
    return mb.finalize_z_up()


def build_claw_upper(side_sign):
    s = float(side_sign)
    mb = MeshBuilder()
    rings = [
        {"center": (0.0, 0.0, 0.0), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.14, "ry": 0.13, "keel": 0.20, "v": 0.00},
        {"center": (s * 0.16, 0.02, 0.03), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.165, "ry": 0.155, "keel": 0.55, "v": 0.20},
        {"center": (s * 0.44, 0.032, 0.042), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.175, "ry": 0.155, "keel": 0.65, "v": 0.48},
        {"center": (s * 0.72, 0.02, 0.024), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.16, "ry": 0.145, "keel": 0.55, "v": 0.76},
        {"center": (s * 0.86, 0.008, 0.008), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.148, "ry": 0.138, "keel": 0.40, "v": 0.89},
        {"center": (s * 0.95, 0.0, 0.0), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.125, "ry": 0.12, "keel": 0.05, "v": 1.00},
    ]
    mb.add_loft(rings, radial_segs=14, v_range=(0.04, 0.82))
    for i in range(3):
        mb.add_cone(0.036, 0.095, segs=6, rot_x=math.pi * 0.48, translate=(s * (0.28 + i * 0.22), 0.04, 0.15), uv_box=(0.2, 0.8, 0.2, 0.75))
    return mb.finalize_z_up()


def build_claw_forearm(side_sign):
    s = float(side_sign)
    mb = MeshBuilder()
    rings = [
        {"center": (0.0, 0.0, 0.0), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.13, "ry": 0.125, "keel": 0.10, "v": 0.00},
        {"center": (s * 0.18, 0.02, 0.02), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.175, "ry": 0.165, "keel": 0.55, "v": 0.22},
        {"center": (s * 0.50, 0.032, 0.032), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.195, "ry": 0.175, "keel": 0.65, "v": 0.56},
        {"center": (s * 0.78, 0.012, 0.012), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.172, "ry": 0.162, "keel": 0.45, "v": 0.86},
        {"center": (s * 0.90, 0.0, 0.0), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.14, "ry": 0.14, "keel": 0.15, "v": 1.00},
    ]
    mb.add_loft(rings, radial_segs=14, v_range=(0.04, 0.82))
    mb.add_cone(0.052, 0.145, segs=6, rot_x=math.pi * 0.5, translate=(s * 0.36, 0.01, 0.18), uv_box=(0.2, 0.8, 0.2, 0.75))
    return mb.finalize_z_up()


def build_claw_palm(side_sign):
    s = float(side_sign)
    mb = MeshBuilder()
    rings = [
        {"center": (0.0, 0.0, 0.0), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.155, "ry": 0.155, "keel": 0.15, "v": 0.00},
        {"center": (s * 0.12, 0.018, 0.018), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.235, "ry": 0.21, "keel": 0.32, "v": 0.16},
        {"center": (s * 0.24, 0.028, 0.028), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.275, "ry": 0.24, "keel": 0.36, "v": 0.34},
        {"center": (s * 0.38, 0.032, 0.032), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.265, "ry": 0.23, "keel": 0.34, "v": 0.54},
        {"center": (s * 0.50, 0.042, 0.042), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.205, "ry": 0.175, "keel": 0.26, "v": 0.72},
        {"center": (s * 0.64, 0.072, 0.056), "tangent": (s * 0.96, 0.18, 0.12), "up": (0, 1, 0), "rx": 0.125, "ry": 0.105, "keel": 0.22, "v": 0.84},
        {"center": (s * 0.80, 0.094, 0.074), "tangent": (s * 0.96, 0.02, 0.16), "up": (0, 1, 0), "rx": 0.082, "ry": 0.072, "keel": 0.15, "v": 0.92},
        {"center": (s * 0.94, 0.082, 0.088), "tangent": (s * 0.92, -0.26, 0.18), "up": (0, 1, 0), "rx": 0.048, "ry": 0.044, "v": 0.97},
        {"center": (s * 1.06, 0.048, 0.098), "tangent": (s * 0.84, -0.50, 0.20), "up": (0, 1, 0), "rx": 0.016, "ry": 0.016, "v": 1.00},
    ]
    mb.add_loft(rings, radial_segs=30, v_range=(0.05, 0.82))
    for i in range(5):
        mb.add_cone(
            0.026 - i * 0.0025, 0.060, segs=8,
            rot_x=math.pi,
            translate=(s * (0.56 + i * 0.095), 0.036 - i * 0.003, 0.054 + i * 0.007),
            uv_box=(0.2, 0.8, 0.2, 0.75),
        )
    return mb.finalize_z_up()


def build_claw_movable(side_sign):
    s = float(side_sign)
    mb = MeshBuilder()
    rings = [
        {"center": (0.0, 0.0, 0.0), "tangent": (s, 0, 0), "up": (0, 1, 0), "rx": 0.096, "ry": 0.086, "v": 0.00},
        {"center": (s * 0.14, -0.018, 0.022), "tangent": (s, -0.06, 0.14), "up": (0, 1, 0), "rx": 0.086, "ry": 0.076, "keel": 0.20, "v": 0.28},
        {"center": (s * 0.30, -0.016, 0.048), "tangent": (s * 0.98, 0.08, 0.16), "up": (0, 1, 0), "rx": 0.068, "ry": 0.060, "keel": 0.18, "v": 0.56},
        {"center": (s * 0.44, 0.002, 0.070), "tangent": (s * 0.94, 0.26, 0.19), "up": (0, 1, 0), "rx": 0.044, "ry": 0.039, "v": 0.80},
        {"center": (s * 0.56, 0.038, 0.088), "tangent": (s * 0.84, 0.48, 0.22), "up": (0, 1, 0), "rx": 0.016, "ry": 0.016, "v": 1.00},
    ]
    mb.add_loft(rings, radial_segs=20, v_range=(0.06, 0.82))
    for i in range(5):
        mb.add_cone(
            0.024 - i * 0.0025, 0.054, segs=6,
            translate=(s * (0.09 + i * 0.09), 0.042 + i * 0.002, 0.018 + i * 0.013),
            uv_box=(0.2, 0.8, 0.2, 0.75),
        )
    return mb.finalize_z_up()


def build_leg_femur():
    L = SCORPION_FEMUR_LENGTH_M
    mb = MeshBuilder()
    rings = [
        {"center": (0.0, 0.0, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.086, "ry": 0.086, "v": 0.00},
        {"center": (L * 0.12, 0.016, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.096, "ry": 0.084, "keel": 0.42, "v": 0.16},
        {"center": (L * 0.36, 0.026, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.078, "ry": 0.072, "keel": 0.50, "v": 0.40},
        {"center": (L * 0.64, 0.024, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.072, "ry": 0.068, "keel": 0.48, "v": 0.66},
        {"center": (L * 0.88, 0.012, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.068, "ry": 0.066, "keel": 0.35, "v": 0.90},
        {"center": (L, 0.0, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.074, "ry": 0.074, "keel": 0.10, "v": 1.00},
    ]
    mb.add_loft(rings, radial_segs=14, v_range=(0.04, 0.82))
    for i in range(4):
        mb.add_cone(0.009, 0.090, segs=5, rot_z=-0.45, translate=(L * (0.24 + i * 0.20), 0.094, 0.0), uv_box=(0.2, 0.8, 0.2, 0.75))
    return mb.finalize_z_up()


def build_leg_tibia():
    L = SCORPION_TIBIA_LENGTH_M
    mb = MeshBuilder()
    rings = [
        {"center": (0.0, 0.0, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.068, "ry": 0.068, "v": 0.00},
        {"center": (L * 0.16, 0.016, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.067, "ry": 0.065, "keel": 0.45, "v": 0.18},
        {"center": (L * 0.44, 0.012, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.056, "ry": 0.054, "keel": 0.42, "v": 0.46},
        {"center": (L * 0.72, 0.005, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.046, "ry": 0.044, "keel": 0.30, "v": 0.74},
        {"center": (L * 0.90, 0.001, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.030, "ry": 0.028, "v": 0.91},
        {"center": (L, 0.0, 0.0), "tangent": (1, 0, 0), "up": (0, 1, 0), "rx": 0.008, "ry": 0.008, "v": 1.00},
    ]
    mb.add_loft(rings, radial_segs=14, v_range=(0.04, 0.82))
    for s in (-1.0, 1.0):
        mb.add_cone(
            0.012, 0.075, segs=5,
            rot_z=-math.pi * 0.48, rot_y=s * 0.32,
            translate=(L - 0.036, 0.0, s * 0.018),
            uv_box=(0.2, 0.8, 0.2, 0.75),
        )
    for i in range(4):
        mb.add_cone(0.007, 0.085, segs=5, rot_z=-0.55, translate=(L * (0.22 + i * 0.20), 0.068, 0.0), uv_box=(0.2, 0.8, 0.2, 0.75))
    return mb.finalize_z_up()


# ---------------------------------------------------------------------------
# Deterministic GLB 2.0 Writer
# ---------------------------------------------------------------------------

def write_glb(parts, out_path):
    """Writes a deterministic glTF 2.0 binary (.glb) with 20 identity-transform named part nodes."""
    bin_chunks = bytearray()
    buffer_views = []
    accessors = []
    meshes = []
    nodes = []

    def append_buf(raw_bytes, target):
        while len(bin_chunks) % 4 != 0:
            bin_chunks.append(0)
        offset = len(bin_chunks)
        bin_chunks.extend(raw_bytes)
        bv_idx = len(buffer_views)
        buffer_views.append({
            "buffer": 0,
            "byteLength": len(raw_bytes),
            "byteOffset": offset,
            "target": target,
        })
        return bv_idx

    for name, (pos, nrm, uv, idx) in parts:
        pos_f32 = np.ascontiguousarray(pos, dtype="<f4")
        nrm_f32 = np.ascontiguousarray(nrm, dtype="<f4")
        uv_f32 = np.ascontiguousarray(uv, dtype="<f4")
        if len(pos_f32) < 65536:
            idx_arr = np.ascontiguousarray(idx, dtype="<u2")
            idx_comp = 5123
        else:
            idx_arr = np.ascontiguousarray(idx, dtype="<u4")
            idx_comp = 5125

        bv_pos = append_buf(pos_f32.tobytes(), 34962)
        bv_nrm = append_buf(nrm_f32.tobytes(), 34962)
        bv_uv = append_buf(uv_f32.tobytes(), 34962)
        bv_idx = append_buf(idx_arr.tobytes(), 34963)

        acc_pos = len(accessors)
        accessors.append({
            "bufferView": bv_pos,
            "componentType": 5126,
            "count": int(len(pos_f32)),
            "max": [float(x) for x in pos_f32.max(axis=0)],
            "min": [float(x) for x in pos_f32.min(axis=0)],
            "type": "VEC3",
        })
        acc_nrm = len(accessors)
        accessors.append({
            "bufferView": bv_nrm,
            "componentType": 5126,
            "count": int(len(nrm_f32)),
            "type": "VEC3",
        })
        acc_uv = len(accessors)
        accessors.append({
            "bufferView": bv_uv,
            "componentType": 5126,
            "count": int(len(uv_f32)),
            "type": "VEC2",
        })
        acc_idx = len(accessors)
        accessors.append({
            "bufferView": bv_idx,
            "componentType": idx_comp,
            "count": int(len(idx_arr)),
            "type": "SCALAR",
        })

        mesh_idx = len(meshes)
        meshes.append({
            "name": name,
            "primitives": [{
                "attributes": {
                    "NORMAL": acc_nrm,
                    "POSITION": acc_pos,
                    "TEXCOORD_0": acc_uv,
                },
                "indices": acc_idx,
                "material": 0,
            }],
        })
        nodes.append({"mesh": mesh_idx, "name": name})

    while len(bin_chunks) % 4 != 0:
        bin_chunks.append(0)

    gltf = {
        "accessors": accessors,
        "asset": {"generator": "pipeline/scorpion/build_scorpion.py", "version": "2.0"},
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_chunks)}],
        "materials": [{
            "doubleSided": True,
            "name": "ScorpionHeroPBR",
            "pbrMetallicRoughness": {
                "baseColorFactor": [0.03, 0.03, 0.03, 1.0],
                "metallicFactor": 0.05,
                "roughnessFactor": 0.28,
            },
        }],
        "meshes": meshes,
        "nodes": nodes,
        "scene": 0,
        "scenes": [{"name": "Scene", "nodes": list(range(len(nodes)))}],
    }

    json_bytes = json.dumps(gltf, sort_keys=True, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
    with open(out_path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_chunks), 0x004E4942))
        f.write(bin_chunks)


# ---------------------------------------------------------------------------
# Deterministic 1024x1024 Chitin PBR Map Baker
# ---------------------------------------------------------------------------

def bake_chitin_maps(out_dir):
    """Bakes deterministic 1024x1024 RGB albedo, normal, and ORM maps for dark desert chitin."""
    H = W = 1024
    rng = np.random.default_rng(709)

    def fbm(sigma):
        n = ndi.gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), sigma, mode="wrap")
        return (n - n.mean()) / (n.std() + 1e-6)

    fine = fbm(1.15)
    gran = fbm(2.8)
    mid = fbm(7.5)
    broad = fbm(24.0)
    ultra = fbm(56.0)

    # Coordinate grids (v=0 bottom joint seam, v=0.82 top joint seam, v in [0.88..0.99] smooth glossy ocelli)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    u = xx / W
    v = 1.0 - yy / H  # glTF UV v=0 at bottom, v=1 at top (flipY=false in Three.js GLTFLoader)

    # Anatomical joint-seam & plate-edge darkening at v near 0.04 and 0.82
    seam_lo = np.exp(-((v - 0.04) / 0.055) ** 2)
    seam_hi = np.exp(-((v - 0.82) / 0.055) ** 2)
    # Subtle circumferential carinae keel bands at 4x u
    keel_band = np.clip(np.cos(u * math.pi * 8.0), 0.0, 1.0) ** 2
    seam = np.clip(seam_lo + seam_hi, 0.0, 1.0)

    # Granulated chitin pits & micro-tubercles
    pits = np.clip(-fine - 0.55, 0.0, 2.5)
    tubercles = np.clip(gran - 0.35, 0.0, 2.5)

    # Ocular patch mask (smooth glossy obsidian eyes at v >= 0.86, u <= 0.28)
    eye_mask = np.clip((v - 0.85) / 0.03, 0.0, 1.0) * np.clip((0.30 - u) / 0.04, 0.0, 1.0)

    # 1. Heightfield -> Tangent-space normal map (crisp hammered chitin granulation & carinae keels)
    height = (
        0.22 * keel_band
        - 0.30 * seam
        + 0.095 * tubercles
        - 0.115 * pits
        + 0.062 * mid
        + 0.028 * fine
    )
    height = height * (1.0 - eye_mask)
    gx = ndi.sobel(height, axis=1, mode="wrap") / 8.0
    gy = ndi.sobel(height, axis=0, mode="wrap") / 8.0
    nx = -7.5 * gx
    ny = -7.5 * gy
    nz = np.ones_like(nx)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    nrm = np.stack([nx * inv * 0.5 + 0.5, ny * inv * 0.5 + 0.5, nz * inv * 0.5 + 0.5], axis=-1)

    # 2. Albedo: cool obsidian-slate chitin matching approved mean ~[0.39, 0.42, 0.46]
    #    (multiplied by body.color=[0.64, 0.64, 0.66] in makeScorpionChitin)
    base_rgb = np.array([0.405, 0.428, 0.470], dtype=np.float32)
    seam_rgb = np.array([0.195, 0.225, 0.295], dtype=np.float32)
    eye_rgb = np.array([0.155, 0.185, 0.275], dtype=np.float32)
    mottle = (1.0 + 0.13 * ultra + 0.11 * broad + 0.08 * mid - 0.10 * pits + 0.065 * keel_band)[..., None]
    alb = base_rgb * (1.0 - seam[..., None] * 0.70) + seam_rgb * (seam[..., None] * 0.70)
    alb = alb * mottle
    alb = alb * (1.0 - eye_mask[..., None]) + eye_rgb * eye_mask[..., None]
    alb = np.clip(alb, 0.12, 0.58)

    # 3. ORM: R=AO (mean ~0.61 matching deep obsidian recesses), G=Roughness (mean ~0.78), B=0.0 (dielectric)
    ao = 0.63 - 0.24 * seam - 0.12 * pits + 0.11 * keel_band + 0.07 * broad
    ao = ao * (1.0 - eye_mask) + 0.96 * eye_mask
    ao = np.clip(ao, 0.43, 0.99)

    rough = 0.79 + 0.18 * seam - 0.26 * keel_band + 0.11 * pits + 0.07 * mid + 0.06 * broad
    rough = rough * (1.0 - eye_mask) + 0.24 * eye_mask
    rough = np.clip(rough, 0.24, 0.95)

    orm = np.stack([ao, rough, np.zeros_like(ao)], axis=-1)

    def save_png(name, arr):
        p = os.path.join(out_dir, name)
        Image.fromarray((np.clip(arr, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8), "RGB").save(p, optimize=True)
        return os.path.getsize(p)

    b_alb = save_png("scorpion_albedo.png", alb)
    b_nrm = save_png("scorpion_normal.png", nrm)
    b_orm = save_png("scorpion_orm.png", orm)
    return b_alb, b_nrm, b_orm


def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_OUT
    os.makedirs(out_dir, exist_ok=True)

    parts = [
        ("scorpion_carapace", build_carapace()),
        ("scorpion_eyes", build_eyes()),
        ("scorpion_chelicera_jaw_L", build_chelicera(-1)),
        ("scorpion_chelicera_jaw_R", build_chelicera(1)),
        ("scorpion_tail_mesh_0", build_tail_segment(TAIL_SEG_LENGTHS[0], TAIL_SEG_RADII[0])),
        ("scorpion_tail_mesh_1", build_tail_segment(TAIL_SEG_LENGTHS[1], TAIL_SEG_RADII[1])),
        ("scorpion_tail_mesh_2", build_tail_segment(TAIL_SEG_LENGTHS[2], TAIL_SEG_RADII[2])),
        ("scorpion_tail_mesh_3", build_tail_segment(TAIL_SEG_LENGTHS[3], TAIL_SEG_RADII[3])),
        ("scorpion_tail_mesh_4", build_tail_segment(TAIL_SEG_LENGTHS[4], TAIL_SEG_RADII[4])),
        ("scorpion_telson_mesh", build_telson()),
        ("scorpion_claw_upper_mesh_L", build_claw_upper(-1)),
        ("scorpion_claw_forearm_mesh_L", build_claw_forearm(-1)),
        ("scorpion_claw_palm_mesh_L", build_claw_palm(-1)),
        ("scorpion_claw_movable_mesh_L", build_claw_movable(-1)),
        ("scorpion_claw_upper_mesh_R", build_claw_upper(1)),
        ("scorpion_claw_forearm_mesh_R", build_claw_forearm(1)),
        ("scorpion_claw_palm_mesh_R", build_claw_palm(1)),
        ("scorpion_claw_movable_mesh_R", build_claw_movable(1)),
        ("scorpion_leg_femur_mesh", build_leg_femur()),
        ("scorpion_leg_tibia_mesh", build_leg_tibia()),
    ]

    glb_path = os.path.join(out_dir, "scorpion.glb")
    write_glb(parts, glb_path)
    glb_bytes = os.path.getsize(glb_path)

    b_alb, b_nrm, b_orm = bake_chitin_maps(out_dir)

    part_manifest = {}
    unique_tris = 0
    instanced_tris = 0
    draw_calls = 0
    for name, (_, _, _, idx) in parts:
        tris = len(idx) // 3
        instances = 8 if name in ("scorpion_leg_femur_mesh", "scorpion_leg_tibia_mesh") else 1
        part_manifest[name] = {"triangles": tris, "instances": instances}
        unique_tris += tris
        instanced_tris += tris * instances
        draw_calls += instances

    tex_bytes = b_alb + b_nrm + b_orm
    dust_path = os.path.join(out_dir, "scorpion_dust_atlas.png")
    textures_dict = {
        "albedo": "scorpion_albedo.png",
        "normal": "scorpion_normal.png",
        "orm": "scorpion_orm.png",
    }
    if os.path.exists(dust_path):
        textures_dict["dustAtlas"] = "scorpion_dust_atlas.png"
        tex_bytes += os.path.getsize(dust_path)

    manifest = {
        "asset": "hero_giant_scorpion",
        "version": 2,
        "glb": "scorpion.glb",
        "textures": textures_dict,
        "textureResolution": 1024,
        "textureDiskMB": round(tex_bytes / (1024 * 1024), 3),
        "glbDiskMB": round(glb_bytes / (1024 * 1024), 3),
        "uniqueTriangles": unique_tris,
        "instancedTriangles": instanced_tris,
        "drawCalls": draw_calls,
        "emissive": False,
        "parts": part_manifest,
    }
    manifest_path = os.path.join(out_dir, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")

    print(
        f"Built scorpion assets in {out_dir}: "
        f"glb={glb_bytes} B, albedo={b_alb} B, normal={b_nrm} B, orm={b_orm} B, "
        f"uniqueTris={unique_tris}, instancedTris={instanced_tris}, drawCalls={draw_calls}"
    )


if __name__ == "__main__":
    main()
