#!/usr/bin/env python3
"""
Procedural Python GLB + PBR map generator for the Twin Seated Guardian Colossi
(Tomb Front hero part: `seated_colossi.glb` + sandstone PBR maps).

Exact world-space alignment with legacy `front_colossi_hero` in `tomb_front_hero.glb`:
  - Twin seated guardians at X = -1.40 and X = +1.40, facing +Z.
  - Grounded throne & feet down to Y = -0.52 (seated solidly in the courtyard sand).
  - Sculpted knees & shins standing proud in front of the carved throne block,
    continuous unbroken loft from hip through thigh, knee, shin, ankle, to foot.
  - Broad sculpted anatomical torso (sloping trapezius, deltoid bridge, clavicles,
    pectoral plates, sternum furrow, ribcage taper, 3-tier sweeping usekh collar,
    ceremonial belt) and continuous lofted arms resting hands on knees.
  - Noble sculpted royal sandstone face (clean brow arch, sculpted almond eyes &
    eyelids, straight chiseled nose bridge & nostrils, sculpted upper & lower lips,
    cheekbones, strong chin, forehead diadem, framing nemes ear-lappets).
  - Razor-sharp 19-ray faceted sunburst crown radiating from (cx, 1.65, 0.785) out
    to radius 0.78 m (Y up to +2.43, X out to ±2.18).
  - Outward face winding & normals mathematically enforced on EVERY closed sub-mesh
    via signed tetrahedral volume check, plus front-normal assertion before export.

Usage:
  python3 pipeline/blender/front/build_seated_colossi.py --out-dir public/assets/front
"""

import argparse
import json
import math
import os
import struct
import numpy as np
from PIL import Image


class MeshBuilder:
    """Accumulates closed triangle sub-meshes with guaranteed outward winding."""

    def __init__(self):
        self.positions = []
        self.normals = []
        self.uvs = []
        self.colors = []
        self.indices = []

    def add_closed_mesh(self, verts, tris, smooth=True):
        """
        Add a closed sub-mesh `(verts: (N,3) float32, tris: (M,3) int32)`.
        Automatically enforces positive signed volume (outward CCW winding).
        """
        v = np.asarray(verts, dtype=np.float32)
        t = np.asarray(tris, dtype=np.int32).copy()

        v0 = v[t[:, 0]]
        v1 = v[t[:, 1]]
        v2 = v[t[:, 2]]
        vol6 = np.sum(np.einsum("ij,ij->i", v0, np.cross(v1, v2)))
        if vol6 < 0.0:
            t = t[:, [0, 2, 1]]
            v1, v2 = v2, v1

        if smooth:
            face_n = np.cross(v1 - v0, v2 - v0)
            vn = np.zeros_like(v)
            np.add.at(vn, t[:, 0], face_n)
            np.add.at(vn, t[:, 1], face_n)
            np.add.at(vn, t[:, 2], face_n)
            lens = np.linalg.norm(vn, axis=1, keepdims=True)
            vn = vn / np.maximum(lens, 1e-8)

            uv = compute_box_uvs(v, vn)
            col = compute_vertex_ao(v, vn)

            base = sum(len(p) for p in self.positions)
            self.positions.append(v)
            self.normals.append(vn)
            self.uvs.append(uv)
            self.colors.append(col)
            self.indices.append(t + base)
        else:
            fv = v[t].reshape(-1, 3)
            fn = np.cross(v1 - v0, v2 - v0)
            fn = fn / np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-8)
            fn_rep = np.repeat(fn, 3, axis=0)
            uv = compute_box_uvs(fv, fn_rep)
            col = compute_vertex_ao(fv, fn_rep)
            ft = np.arange(len(fv), dtype=np.int32).reshape(-1, 3)

            base = sum(len(p) for p in self.positions)
            self.positions.append(fv)
            self.normals.append(fn_rep)
            self.uvs.append(uv)
            self.colors.append(col)
            self.indices.append(ft + base)

    def finalize(self):
        pos = np.concatenate(self.positions, axis=0).astype(np.float32)
        nrm = np.concatenate(self.normals, axis=0).astype(np.float32)
        uv = np.concatenate(self.uvs, axis=0).astype(np.float32)
        col = np.concatenate(self.colors, axis=0).astype(np.float32)
        idx = np.concatenate(self.indices, axis=0).astype(np.uint32).ravel()
        return pos, nrm, uv, col, idx


def compute_box_uvs(v, n, scale=0.45):
    an = np.abs(n)
    uv = np.empty((len(v), 2), dtype=np.float32)
    y_dom = (an[:, 1] >= an[:, 0]) & (an[:, 1] >= an[:, 2])
    x_dom = (~y_dom) & (an[:, 0] >= an[:, 2])
    z_dom = (~y_dom) & (~x_dom)
    uv[y_dom, 0] = v[y_dom, 0] * scale
    uv[y_dom, 1] = v[y_dom, 2] * scale
    uv[x_dom, 0] = v[x_dom, 2] * scale
    uv[x_dom, 1] = v[x_dom, 1] * scale
    uv[z_dom, 0] = v[z_dom, 0] * scale
    uv[z_dom, 1] = v[z_dom, 1] * scale
    return uv


def compute_vertex_ao(v, n):
    """
    Subtle baked sandstone cavity & grounding vertex color (RGBA float32)
    computed once at asset generation time — zero runtime shader cost.
    """
    x, y, z = v[:, 0], v[:, 1], v[:, 2]
    dx = np.abs(np.abs(x) - 1.40)
    ao = np.ones(len(v), dtype=np.float32)

    # Sand-contact grounding AO near the plinth/feet
    low = y < 0.06
    ao[low] *= 0.80 + 0.20 * np.clip((y[low] + 0.48) / 0.54, 0.0, 1.0)

    # Inner arm-torso cavity shadow
    cav = (y > 0.36) & (y < 1.12) & (dx > 0.34) & (dx < 0.55) & (z < 1.05)
    ao[cav] *= 0.82

    # Under-chin / throat shadow
    throat = (y > 1.38) & (y < 1.54) & (dx < 0.15) & (z > 0.88)
    ao[throat] *= 0.82

    # Subtle under-brow shade (gentle — avoids dark dot artifacts on eyes)
    brow_sh = (y > 1.71) & (y < 1.75) & (dx > 0.025) & (dx < 0.095) & (z > 1.11)
    ao[brow_sh] *= 0.91

    # Subtle pectoral & sternum crease definition
    stern = (y > 0.86) & (y < 1.12) & (dx < 0.06) & (z > 1.14)
    ao[stern] *= 0.90
    under_pec = (np.abs(y - 0.89) < 0.035) & (dx > 0.05) & (dx < 0.36) & (z > 1.14)
    ao[under_pec] *= 0.90

    # Crown-ray hub separation AO
    hub = (y > 1.52) & (z < 0.85)
    r_fan = np.hypot(dx[hub], y[hub] - 1.65)
    ao[hub] *= np.where(r_fan < 0.30, 0.84, 1.0)

    # Gentle upward sky catchlight bias
    up = 0.96 + 0.06 * np.clip(n[:, 1], -1.0, 1.0)
    shade = np.clip(ao * up, 0.58, 1.06)

    col = np.empty((len(v), 4), dtype=np.float32)
    col[:, 0] = np.clip(shade * 1.02, 0.0, 1.0)
    col[:, 1] = np.clip(shade * 0.97, 0.0, 1.0)
    col[:, 2] = np.clip(shade * 0.91, 0.0, 1.0)
    col[:, 3] = 1.0
    return col


def build_loft(rings):
    """Build closed (verts, tris) from list of N rings, each with M 3D points."""
    rings = np.asarray(rings, dtype=np.float32)
    nr, ns, _ = rings.shape
    verts = rings.reshape(-1, 3)

    c0 = rings[0].mean(axis=0, keepdims=True)
    c1 = rings[-1].mean(axis=0, keepdims=True)
    idx_c0 = len(verts)
    idx_c1 = len(verts) + 1
    verts = np.vstack([verts, c0, c1])

    tris = []
    for r in range(nr - 1):
        b0 = r * ns
        b1 = (r + 1) * ns
        for i in range(ns):
            j = (i + 1) % ns
            tris.append((b0 + i, b0 + j, b1 + j))
            tris.append((b0 + i, b1 + j, b1 + i))

    for i in range(ns):
        j = (i + 1) % ns
        tris.append((idx_c0, j, i))
    top_b = (nr - 1) * ns
    for i in range(ns):
        j = (i + 1) % ns
        tris.append((idx_c1, top_b + i, top_b + j))

    return verts, np.asarray(tris, dtype=np.int32)


def build_tube(points, radii, n_seg=12, oval_x=1.0, oval_y=1.0):
    pts = [np.asarray(p, dtype=np.float32) for p in points]
    n_pts = len(pts)
    rings = []
    prev_n = None
    for idx in range(n_pts):
        p = pts[idx]
        if idx == 0:
            t = pts[1] - pts[0]
        elif idx == n_pts - 1:
            t = pts[-1] - pts[-2]
        else:
            t = pts[idx + 1] - pts[idx - 1]
        t = t / max(1e-8, float(np.linalg.norm(t)))

        if prev_n is None:
            ref = np.array([1.0, 0.0, 0.0], dtype=np.float32) if abs(t[0]) < 0.85 else np.array([0.0, 1.0, 0.0], dtype=np.float32)
            nv = ref - t * float(np.dot(ref, t))
            nv = nv / max(1e-8, float(np.linalg.norm(nv)))
        else:
            nv = prev_n - t * float(np.dot(prev_n, t))
            nl = float(np.linalg.norm(nv))
            if nl < 1e-6:
                ref = np.array([1.0, 0.0, 0.0], dtype=np.float32) if abs(t[0]) < 0.85 else np.array([0.0, 1.0, 0.0], dtype=np.float32)
                nv = ref - t * float(np.dot(ref, t))
                nv = nv / max(1e-8, float(np.linalg.norm(nv)))
            else:
                nv = nv / nl
        bv = np.cross(t, nv)
        bv = bv / max(1e-8, float(np.linalg.norm(bv)))
        prev_n = nv

        r = float(radii[idx])
        ring = []
        for s in range(n_seg):
            ang = 2.0 * math.pi * s / n_seg
            ring.append(p + nv * (math.cos(ang) * r * oval_x) + bv * (math.sin(ang) * r * oval_y))
        rings.append(ring)
    return build_loft(rings)


def build_box(cx, cy, cz, sx, sy, sz):
    """Build a clean, compact 8-vertex architectural box."""
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    verts = np.array([
        [cx - hx, cy - hy, cz - hz],
        [cx + hx, cy - hy, cz - hz],
        [cx + hx, cy - hy, cz + hz],
        [cx - hx, cy - hy, cz + hz],
        [cx - hx, cy + hy, cz - hz],
        [cx + hx, cy + hy, cz - hz],
        [cx + hx, cy + hy, cz + hz],
        [cx - hx, cy + hy, cz + hz],
    ], dtype=np.float32)
    tris = np.array([
        [0, 1, 2], [0, 2, 3],
        [4, 6, 5], [4, 7, 6],
        [0, 5, 1], [0, 4, 5],
        [1, 6, 2], [1, 5, 6],
        [2, 7, 3], [2, 6, 7],
        [3, 4, 0], [3, 7, 4],
    ], dtype=np.int32)
    return verts, tris


def build_uv_sphere(u_seg=24, v_seg=18):
    verts = [[0.0, -1.0, 0.0]]
    for iv in range(1, v_seg):
        phi = -0.5 * math.pi + math.pi * iv / v_seg
        cp, sp = math.cos(phi), math.sin(phi)
        for iu in range(u_seg):
            theta = 2.0 * math.pi * iu / u_seg
            verts.append([cp * math.sin(theta), sp, cp * math.cos(theta)])
    verts.append([0.0, 1.0, 0.0])

    tris = []
    for iu in range(u_seg):
        jn = (iu + 1) % u_seg
        tris.append((0, 1 + jn, 1 + iu))
    for iv in range(v_seg - 2):
        r0 = 1 + iv * u_seg
        r1 = 1 + (iv + 1) * u_seg
        for iu in range(u_seg):
            jn = (iu + 1) % u_seg
            tris.append((r0 + iu, r0 + jn, r1 + jn))
            tris.append((r0 + iu, r1 + jn, r1 + iu))
    top = len(verts) - 1
    rt = 1 + (v_seg - 2) * u_seg
    for iu in range(u_seg):
        jn = (iu + 1) % u_seg
        tris.append((top, rt + iu, rt + jn))

    return np.asarray(verts, dtype=np.float32), np.asarray(tris, dtype=np.int32)


def add_sculpted_head(mb, cx):
    """
    Noble sculpted royal sandstone head at (cx, 1.67, 1.00), facing +Z:
    clean brow arch, sculpted almond eyes & upper/lower eyelids, straight chiseled
    nose bridge & nostrils, philtrum, fuller sculpted upper & lower lips, cheekbones,
    strong jawline & chin, carved forehead diadem, framing nemes ear-lappets.
    """
    head_cy = 1.67
    head_cz = 1.00
    rx, ry, rz = 0.172, 0.222, 0.200

    u_v, u_t = build_uv_sphere(u_seg=28, v_seg=22)
    out_v = np.empty_like(u_v)
    for idx, (nx, ny, nz) in enumerate(u_v):
        x = nx * rx
        y = ny * ry
        z = nz * rz

        if ny < 0.0:
            jaw_t = min(1.0, abs(ny))
            x *= 1.0 - 0.26 * (jaw_t ** 1.35)
            if nz > 0.0:
                z *= 1.0 - 0.08 * (jaw_t ** 1.5)
        elif nz > 0.45:
            z *= 0.96

        if nz > 0.20:
            front = min(1.0, (nz - 0.20) / 0.50)
            ax = abs(nx)

            # 1. Clean royal brow arch
            brow = math.exp(-((ny - 0.30) / 0.085) ** 2) * math.exp(-(ax / 0.60) ** 2)
            z += 0.022 * brow * front

            # 2. Gentle orbital eye socket recess (not deep dark pits)
            eye_sock = math.exp(-((ny - 0.13) / 0.080) ** 2) * math.exp(-((ax - 0.31) / 0.14) ** 2)
            z -= 0.020 * eye_sock * front

            # 3. Broad Egyptian cheekbones
            cheek = math.exp(-((ny + 0.03) / 0.11) ** 2) * math.exp(-((ax - 0.46) / 0.18) ** 2)
            z += 0.020 * cheek * front
            x += math.copysign(0.008 * cheek * front, nx)

            # 4. Crisp straight sculpted nose bridge & flared nostrils
            if -0.22 < ny < 0.30:
                nose_w = 0.095 + 0.038 * max(0.0, (-ny + 0.05) / 0.25)
                nose_h = math.exp(-(ax / nose_w) ** 2)
                if ny >= -0.14:
                    t_n = (0.28 - ny) / 0.42
                    nose_prof = max(0.0, min(1.0, t_n)) ** 0.72
                else:
                    nose_prof = max(0.0, 1.0 - ((-0.14 - ny) / 0.075) ** 1.5)
                z += 0.054 * nose_h * nose_prof * front

                nostril = math.exp(-((ny + 0.15) / 0.045) ** 2) * math.exp(-((ax - 0.125) / 0.065) ** 2)
                z += 0.016 * nostril * front

            # 5. Philtrum hollow
            phil = math.exp(-((ny + 0.24) / 0.045) ** 2) * math.exp(-(ax / 0.075) ** 2)
            z -= 0.008 * phil * front

            # 6. Full sculpted royal upper & lower lips + clean mouth line
            lip_w = math.exp(-(ax / 0.26) ** 2)
            upper_lip = math.exp(-((ny + 0.32) / 0.045) ** 2) * lip_w
            mouth_line = math.exp(-((ny + 0.375) / 0.020) ** 2) * lip_w
            lower_lip = math.exp(-((ny + 0.43) / 0.050) ** 2) * lip_w
            z += (0.028 * upper_lip - 0.016 * mouth_line + 0.030 * lower_lip) * front

            # 7. Under-lip hollow & strong royal chin
            chin_hollow = math.exp(-((ny + 0.54) / 0.055) ** 2) * math.exp(-(ax / 0.22) ** 2)
            chin_boss = math.exp(-((ny + 0.69) / 0.11) ** 2) * math.exp(-(ax / 0.26) ** 2)
            z += (-0.014 * chin_hollow + 0.030 * chin_boss) * front

        out_v[idx] = [cx + x, head_cy + y, head_cz + z]

    mb.add_closed_mesh(out_v, u_t, smooth=True)

    # Sculpted almond eyeballs + raised upper eyelids
    ev, et = build_uv_sphere(u_seg=10, v_seg=8)
    for side in (-1.0, 1.0):
        ex = cx + side * 0.058
        ey = head_cy + 0.030
        ez = head_cz + 0.178
        eye_v = ev * np.array([0.026, 0.015, 0.016], dtype=np.float32) + np.array([ex, ey, ez], dtype=np.float32)
        mb.add_closed_mesh(eye_v, et, smooth=True)

        lid_pts = [
            [ex - side * 0.030, ey + 0.004, ez - 0.004],
            [ex - side * 0.010, ey + 0.016, ez + 0.011],
            [ex + side * 0.012, ey + 0.015, ez + 0.010],
            [ex + side * 0.030, ey + 0.002, ez - 0.006],
        ]
        mb.add_closed_mesh(*build_tube(lid_pts, [0.005, 0.0085, 0.0085, 0.005], n_seg=6), smooth=True)

    # Sculpted forehead diadem headband
    band_rings = []
    n_b = 20
    for dy, dr in [(-0.034, 0.0), (-0.024, 0.018), (0.024, 0.018), (0.034, 0.0)]:
        ring = []
        for s in range(n_b):
            ang = 2.0 * math.pi * s / n_b
            bx = cx + math.cos(ang) * (rx * 1.04 + dr)
            bz = head_cz + math.sin(ang) * (rz * 1.00 + dr)
            by = head_cy + 0.146 + dy
            ring.append([bx, by, bz])
        band_rings.append(ring)
    mb.add_closed_mesh(*build_loft(band_rings), smooth=True)

    # Framing nemes ear-lappets
    for side in (-1.0, 1.0):
        lap_pts = [
            [cx + side * 0.155, head_cy + 0.135, head_cz + 0.00],
            [cx + side * 0.212, head_cy + 0.055, head_cz + 0.00],
            [cx + side * 0.222, head_cy - 0.070, head_cz + 0.02],
            [cx + side * 0.198, head_cy - 0.190, head_cz + 0.04],
            [cx + side * 0.180, head_cy - 0.270, head_cz + 0.06],
        ]
        mb.add_closed_mesh(
            *build_tube(lap_pts, [0.036, 0.054, 0.060, 0.052, 0.036], n_seg=10, oval_x=0.80, oval_y=1.18),
            smooth=True,
        )


def add_sunburst_crown(mb, cx):
    """
    Iconic 19-ray faceted sunburst crown behind the head:
    center (cx, 1.65, 0.785), radius 0.19..0.78 m, reaching Y=2.43 and X=cx±0.78.
    Crisp 4-sided faceted obelisk pyramids tapering to razor-sharp 4 mm tips.
    """
    fan_cy = 1.65
    fan_cz = 0.785
    n_rays = 19
    r_inner = 0.19
    r_outer = 0.78

    arc_pts = []
    for k in range(11):
        ang = math.radians(-88.0 + 176.0 * k / 10.0)
        arc_pts.append([cx + math.sin(ang) * 0.24, fan_cy + math.cos(ang) * 0.24, fan_cz])
    mb.add_closed_mesh(*build_tube(arc_pts, [0.042] * len(arc_pts), n_seg=8), smooth=True)

    for i in range(n_rays):
        t = i / (n_rays - 1)
        ang = math.radians(-86.0 + 172.0 * t)
        ray_len = r_outer * (0.94 + 0.06 * math.cos(ang * 1.15))
        dir_v = np.array([math.sin(ang), math.cos(ang), 0.0], dtype=np.float32)
        perp_v = np.array([math.cos(ang), -math.sin(ang), 0.0], dtype=np.float32)
        fwd_v = np.array([0.0, 0.0, 1.0], dtype=np.float32)
        origin = np.array([cx, fan_cy, fan_cz], dtype=np.float32)

        p_base = origin + dir_v * r_inner
        p_tip = origin + dir_v * ray_len

        # Compact 5-vertex 4-sided obelisk pyramid (6 tris per ray, bold base -> razor-sharp point)
        v = np.array([
            p_base + perp_v * 0.038,
            p_base + fwd_v * 0.032,
            p_base - perp_v * 0.038,
            p_base - fwd_v * 0.032,
            p_tip,
        ], dtype=np.float32)
        tris = np.array([
            [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4],
            [0, 3, 2], [0, 2, 1],
        ], dtype=np.int32)
        mb.add_closed_mesh(v, tris, smooth=False)


def add_torso_and_collar(mb, cx):
    """Broad sculpted anatomical torso with seamless trapezius/shoulder yoke + 3-tier usekh collar."""
    torso_slices = [
        (0.28, 0.37, 1.12, 0.66, 0.00, 0.00),
        (0.42, 0.36, 1.13, 0.66, 0.00, 0.00),
        (0.56, 0.34, 1.14, 0.66, 0.00, 0.010),
        (0.72, 0.38, 1.16, 0.65, 0.012, 0.015),
        (0.88, 0.43, 1.20, 0.65, 0.032, 0.022),
        (1.02, 0.49, 1.23, 0.65, 0.050, 0.028),
        (1.14, 0.51, 1.21, 0.66, 0.034, 0.018),
        (1.23, 0.48, 1.15, 0.68, 0.012, 0.010),  # rounded shoulder yoke flowing into deltoids
        (1.31, 0.35, 1.10, 0.72, 0.00, 0.00),    # muscular trapezius slope
        (1.39, 0.18, 1.08, 0.78, 0.00, 0.00),    # base of neck
    ]
    n_seg = 22
    rings = []
    for y, hw, fz, bz, pec, stern in torso_slices:
        cz = 0.5 * (fz + bz)
        rz = 0.5 * (fz - bz)
        ring = []
        for s in range(n_seg):
            ang = 2.0 * math.pi * s / n_seg
            ca, sa = math.cos(ang), math.sin(ang)
            sx = math.copysign(abs(ca) ** 0.85, ca)
            sz = math.copysign(abs(sa) ** 0.88, sa)
            px = cx + sx * hw
            pz = cz + sz * rz
            if sa > 0.15:
                ax = abs(sx)
                pec_lobe = math.exp(-((ax - 0.44) / 0.30) ** 2) * sa
                stern_dip = math.exp(-(ax / 0.16) ** 2) * sa
                pz += pec * pec_lobe - stern * stern_dip
            ring.append([px, y, pz])
        rings.append(ring)
    mb.add_closed_mesh(*build_loft(rings), smooth=True)

    # Neck
    neck_pts = [[cx, 1.33, 0.94], [cx, 1.44, 0.96], [cx, 1.56, 0.98]]
    mb.add_closed_mesh(*build_tube(neck_pts, [0.150, 0.120, 0.118], n_seg=14), smooth=True)

    # 3-tier sweeping usekh collar bands across the upper chest
    collar_tiers = [
        (1.205, 0.28, 0.022, 1.215),
        (1.132, 0.35, 0.022, 1.232),
        (1.060, 0.41, 0.021, 1.240),
    ]
    for cy_c, span_x, rad_c, front_z in collar_tiers:
        n_c = 13
        c_pts = []
        for k in range(n_c):
            u = -1.0 + 2.0 * k / (n_c - 1)
            px = cx + u * span_x
            py = cy_c - (1.0 - u * u) * 0.052
            pz = front_z - (u * u) * 0.090
            c_pts.append([px, py, pz])
        mb.add_closed_mesh(*build_tube(c_pts, [rad_c] * n_c, n_seg=8), smooth=True)

    # Ceremonial waist belt
    mb.add_closed_mesh(*build_box(cx, 0.38, 0.95, 0.74, 0.11, 0.50), smooth=False)


def add_continuous_arms(mb, cx):
    """
    Continuous lofted arms starting deep inside the broad shoulder yoke,
    curving seamlessly over a rounded deltoid cap down to the elbow and
    forward along the forearm to sculpted hands resting on the knees.
    """
    sv, st = build_uv_sphere(u_seg=12, v_seg=10)
    for side in (-1.0, 1.0):
        # Smooth rounded deltoid shoulder cap bridging torso yoke to upper arm
        sh_v = sv * np.array([0.168, 0.150, 0.155], dtype=np.float32) + np.array(
            [cx + side * 0.51, 1.19, 0.93], dtype=np.float32
        )
        mb.add_closed_mesh(sh_v, st, smooth=True)

        pts = [
            [cx + side * 0.36, 1.21, 0.92],  # deep inside torso shoulder
            [cx + side * 0.53, 1.18, 0.93],  # deltoid cap center
            [cx + side * 0.62, 1.05, 0.94],  # upper bicep
            [cx + side * 0.63, 0.76, 0.95],  # mid-arm
            [cx + side * 0.62, 0.50, 0.96],  # lower bicep
            [cx + side * 0.60, 0.37, 1.02],  # elbow bend
            [cx + side * 0.53, 0.34, 1.18],  # upper forearm
            [cx + side * 0.41, 0.33, 1.38],  # mid forearm
            [cx + side * 0.29, 0.32, 1.54],  # wrist
            [cx + side * 0.24, 0.30, 1.64],  # palm on knee
        ]
        radii = [0.140, 0.145, 0.122, 0.108, 0.098, 0.096, 0.092, 0.082, 0.068, 0.066]
        mb.add_closed_mesh(*build_tube(pts, radii, n_seg=12, oval_x=1.04, oval_y=0.92), smooth=True)

        # Sculpted flat hand & fingers resting atop knee
        mb.add_closed_mesh(*build_box(cx + side * 0.245, 0.295, 1.64, 0.125, 0.052, 0.15), smooth=False)


def add_continuous_legs_and_throne(mb, cx):
    """
    Continuous lofted seated legs (hip -> thigh -> rounded knee -> shin -> ankle -> foot)
    standing PROUD in front of the carved cubic sandstone throne grounded into the sand.
    ZERO detached knee cylinders.
    """
    # Carved cubic throne tucked cleanly behind the calves/shins (front face at z = 1.50)
    mb.add_closed_mesh(*build_box(cx, -0.14, 0.90, 0.96, 0.78, 1.20), smooth=False)
    # Raised architectural back-pillar behind the torso up to shoulders
    mb.add_closed_mesh(*build_box(cx, 0.45, 0.48, 0.70, 1.80, 0.38), smooth=False)
    # Carved side-panel reliefs on outer & inner throne cheeks
    for side in (-1.0, 1.0):
        mb.add_closed_mesh(*build_box(cx + side * 0.485, -0.10, 0.98, 0.055, 0.58, 0.96), smooth=False)
    # Grounded lower plinth buried smoothly into the courtyard sand
    mb.add_closed_mesh(*build_box(cx, -0.46, 1.06, 1.08, 0.16, 1.62), smooth=False)

    # Continuous lofted seated legs standing proud in front of the throne (knees at z = 1.66)
    for side in (-1.0, 1.0):
        lx = cx + side * 0.235
        leg_pts = [
            [lx, 0.25, 0.88],
            [lx, 0.24, 1.16],
            [lx, 0.22, 1.46],
            [lx, 0.19, 1.61],
            [lx, 0.10, 1.66],
            [lx, -0.05, 1.64],
            [lx, -0.22, 1.62],
            [lx, -0.38, 1.61],
            [lx, -0.48, 1.62],
        ]
        leg_radii = [0.172, 0.166, 0.154, 0.142, 0.138, 0.130, 0.118, 0.102, 0.108]
        mb.add_closed_mesh(*build_tube(leg_pts, leg_radii, n_seg=12, oval_x=1.04, oval_y=0.96), smooth=True)
        mb.add_closed_mesh(*build_box(lx, -0.43, 1.72, 0.19, 0.11, 0.26), smooth=False)


def export_glb(path, pos, nrm, uv, col, idx):
    """Write a minimal, spec-compliant glTF 2.0 binary (.glb) with COLOR_0 + TEXCOORD_0."""
    col_u8 = np.clip(np.round(col * 255.0), 0, 255).astype(np.uint8)
    if len(pos) < 65535:
        idx_arr = idx.astype(np.uint16)
        idx_comp_type = 5123
    else:
        idx_arr = idx.astype(np.uint32)
        idx_comp_type = 5125

    chunks = [
        ("idx", idx_arr.tobytes()),
        ("pos", pos.astype(np.float32).tobytes()),
        ("nrm", nrm.astype(np.float32).tobytes()),
        ("uv", uv.astype(np.float32).tobytes()),
        ("col", col_u8.tobytes()),
    ]
    buf = bytearray()
    views = {}
    for key, raw in chunks:
        while len(buf) % 4 != 0:
            buf.append(0)
        off = len(buf)
        buf.extend(raw)
        views[key] = (off, len(raw))
    while len(buf) % 4 != 0:
        buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "build_seated_colossi.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "front_colossi_hero", "mesh": 0}],
        "meshes": [
            {
                "name": "front_colossi_hero",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 1,
                            "NORMAL": 2,
                            "TEXCOORD_0": 3,
                            "COLOR_0": 4,
                        },
                        "indices": 0,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(buf)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": views["idx"][0], "byteLength": views["idx"][1], "target": 34963},
            {"buffer": 0, "byteOffset": views["pos"][0], "byteLength": views["pos"][1], "target": 34962},
            {"buffer": 0, "byteOffset": views["nrm"][0], "byteLength": views["nrm"][1], "target": 34962},
            {"buffer": 0, "byteOffset": views["uv"][0], "byteLength": views["uv"][1], "target": 34962},
            {"buffer": 0, "byteOffset": views["col"][0], "byteLength": views["col"][1], "target": 34962},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": idx_comp_type,
                "count": int(len(idx_arr)),
                "type": "SCALAR",
                "min": [int(idx_arr.min())],
                "max": [int(idx_arr.max())],
            },
            {
                "bufferView": 1,
                "componentType": 5126,
                "count": int(len(pos)),
                "type": "VEC3",
                "min": [float(x) for x in pos.min(axis=0)],
                "max": [float(x) for x in pos.max(axis=0)],
            },
            {
                "bufferView": 2,
                "componentType": 5126,
                "count": int(len(nrm)),
                "type": "VEC3",
            },
            {
                "bufferView": 3,
                "componentType": 5126,
                "count": int(len(uv)),
                "type": "VEC2",
            },
            {
                "bufferView": 4,
                "componentType": 5121,
                "normalized": True,
                "count": int(len(col_u8)),
                "type": "VEC4",
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(buf)
    with open(path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total_len))
        f.write(struct.pack("<I4s", len(json_bytes), b"JSON"))
        f.write(json_bytes)
        f.write(struct.pack("<I4s", len(buf), b"BIN\x00"))
        f.write(buf)


def generate_sandstone_maps(out_dir, size=256):
    """
    Generate smooth, carved desert-sandstone PBR maps (albedo, normal, ORM)
    with fine horizontal sedimentary strata and subtle stone grain (no blobby pitting).
    """
    y_grid, x_grid = np.mgrid[0:size, 0:size].astype(np.float32) / float(size)

    def tileable_fbm(freq_base, octaves, seed_offset):
        r = np.random.default_rng(48402 + seed_offset)
        acc = np.zeros((size, size), dtype=np.float32)
        amp = 1.0
        norm = 0.0
        for o in range(octaves):
            f = freq_base * (2 ** o)
            g = r.standard_normal((f, f)).astype(np.float32)
            xi = (x_grid * f).astype(np.int32) % f
            yi = (y_grid * f).astype(np.int32) % f
            xf = (x_grid * f) - np.floor(x_grid * f)
            yf = (y_grid * f) - np.floor(y_grid * f)
            ux = xf * xf * (3.0 - 2.0 * xf)
            uy = yf * yf * (3.0 - 2.0 * yf)
            c00 = g[yi, xi]
            c10 = g[yi, (xi + 1) % f]
            c01 = g[(yi + 1) % f, xi]
            c11 = g[(yi + 1) % f, (xi + 1) % f]
            n = (c00 * (1 - ux) + c10 * ux) * (1 - uy) + (c01 * (1 - ux) + c11 * ux) * uy
            acc += n * amp
            norm += amp
            amp *= 0.50
        return acc / max(1e-6, norm)

    warp = tileable_fbm(4, 2, 11) * 0.032
    strata = (
        0.55 * np.sin((y_grid + warp) * 2.0 * math.pi * 5.0)
        + 0.30 * np.sin((y_grid + warp * 1.3) * 2.0 * math.pi * 11.0 + 1.1)
        + 0.15 * np.sin((y_grid + warp * 0.8) * 2.0 * math.pi * 23.0 + 2.3)
    )
    grain_med = tileable_fbm(8, 3, 23)
    grain_fine = tileable_fbm(32, 2, 37)
    pits = np.clip(-tileable_fbm(16, 2, 53) - 0.55, 0.0, 1.0) * 0.45

    height = np.clip(0.5 + 0.14 * strata + 0.12 * grain_med + 0.08 * grain_fine - 0.10 * pits, 0.0, 1.0)

    # Warm dressed Egyptian sandstone matching facade ochre
    base_r = np.clip(0.80 + 0.055 * strata + 0.040 * grain_med + 0.020 * grain_fine - 0.05 * pits, 0.18, 0.96)
    base_g = np.clip(0.63 + 0.045 * strata + 0.035 * grain_med + 0.018 * grain_fine - 0.045 * pits, 0.14, 0.88)
    base_b = np.clip(0.42 + 0.030 * strata + 0.025 * grain_med + 0.012 * grain_fine - 0.035 * pits, 0.08, 0.72)
    albedo = np.round(np.stack([base_r, base_g, base_b], axis=-1) * 255.0).astype(np.uint8)

    # Crisp subtle normal map (strength 1.15 — keeps sculpted anatomy clean)
    strength = 1.15
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * strength
    nz = np.ones_like(height)
    inv_l = 1.0 / np.sqrt(dx * dx + dy * dy + nz * nz)
    normal = np.round(
        np.stack([(-dx * inv_l) * 0.5 + 0.5, (-dy * inv_l) * 0.5 + 0.5, (nz * inv_l) * 0.5 + 0.5], axis=-1) * 255.0
    ).astype(np.uint8)

    ao = np.clip(0.95 - 0.14 * pits + 0.03 * strata, 0.65, 1.0)
    rough = np.clip(0.86 + 0.05 * pits - 0.04 * grain_med + 0.02 * grain_fine, 0.76, 0.96)
    metal = np.zeros_like(height)
    orm = np.round(np.stack([ao, rough, metal], axis=-1) * 255.0).astype(np.uint8)

    Image.fromarray(albedo, mode="RGB").save(os.path.join(out_dir, "seated_colossi_albedo.png"), optimize=True)
    Image.fromarray(normal, mode="RGB").save(os.path.join(out_dir, "seated_colossi_normal.png"), optimize=True)
    Image.fromarray(orm, mode="RGB").save(os.path.join(out_dir, "seated_colossi_orm.png"), optimize=True)


def verify_outward_normals(pos, nrm):
    face_mask = (pos[:, 1] > 1.52) & (pos[:, 1] < 1.68) & (np.abs(np.abs(pos[:, 0]) - 1.40) < 0.11) & (pos[:, 2] > 1.195)
    chest_mask = (pos[:, 1] > 0.72) & (pos[:, 1] < 0.98) & (np.abs(np.abs(pos[:, 0]) - 1.40) < 0.28) & (pos[:, 2] > 1.155)
    mean_face = float(nrm[face_mask, 2].mean())
    mean_chest = float(nrm[chest_mask, 2].mean())
    print(f"[seated_colossi] outward normal check: face_nz={mean_face:.3f} (n={int(face_mask.sum())}), chest_nz={mean_chest:.3f} (n={int(chest_mask.sum())})")
    assert mean_face > 0.60, f"Face normals inverted: {mean_face:.3f}"
    assert mean_chest > 0.60, f"Chest normals inverted: {mean_chest:.3f}"


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--out-dir", default="public/assets/front")
    p.add_argument("--tex-size", type=int, default=256)
    args = p.parse_args()
    os.makedirs(args.out_dir, exist_ok=True)

    mb = MeshBuilder()
    for cx in (-1.40, +1.40):
        add_continuous_legs_and_throne(mb, cx)
        add_torso_and_collar(mb, cx)
        add_continuous_arms(mb, cx)
        add_sculpted_head(mb, cx)
        add_sunburst_crown(mb, cx)

    pos, nrm, uv, col, idx = mb.finalize()
    verify_outward_normals(pos, nrm)

    glb_path = os.path.join(args.out_dir, "seated_colossi.glb")
    export_glb(glb_path, pos, nrm, uv, col, idx)
    generate_sandstone_maps(args.out_dir, size=args.tex_size)

    print(
        f"[seated_colossi] verts={len(pos)} tris={len(idx)//3} "
        f"min={pos.min(axis=0).round(3).tolist()} max={pos.max(axis=0).round(3).tolist()}"
    )
    total = 0
    for fn in [
        "seated_colossi.glb",
        "seated_colossi_albedo.png",
        "seated_colossi_normal.png",
        "seated_colossi_orm.png",
    ]:
        sz = os.path.getsize(os.path.join(args.out_dir, fn))
        total += sz
        print(f"  {fn}: {sz:,} B")
    print(f"  TOTAL: {total:,} B")


if __name__ == "__main__":
    main()
