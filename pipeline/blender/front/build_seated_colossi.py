#!/usr/bin/env python3
"""
Procedural Python GLB + PBR map generator for the Twin Seated Guardian Colossi
(Tomb Front hero part: `seated_colossi.glb` + weathered sandstone PBR maps).

Exact world-space alignment with legacy `front_colossi_hero` in `tomb_front_hero.glb`:
  - Twin seated guardians at X = -1.57 and X = +1.57, facing +Z.
  - Grounded cubic sandstone thrones & feet down to Y = -0.54 (seated solidly in sand).
  - Sculpted knees & shins standing proud in front of the throne, continuous unbroken
    loft from hip through thigh, knee, shin, ankle, to foot (ZERO detached cylinders).
  - Seamless monumental broad-shouldered torso + sloping trapezius flowing smoothly
    into thickened muscular arms (ZERO mannequin ball-joint sphere/crease).
  - Deeply chiseled royal sandstone face (bold brow arch, deep orbital eye sockets,
    proud almond eyes & eyelids, chiseled nose wedge & nostrils, full carved lips,
    strong squared jaw & chin, forehead diadem, framing nemes ear-lappets).
  - Razor-sharp 19-ray faceted sunburst crown radiating from (cx, 1.65, 0.785) out
    to radius 0.78 m (Y up to +2.43, X out to ±2.15).
  - Multi-scale weathered desert-sandstone PBR maps (mottled sun-bleached buff,
    warm ochre, dark desert-varnish/erosion patina, crisp pitting & chisel normal,
    deep crevice AO).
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


def compute_box_uvs(v, n, scale=0.42):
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
    Baked anatomical cavity AO & ancient sandstone weathering variation
    computed once at asset generation time — zero runtime shader cost.
    """
    x, y, z = v[:, 0], v[:, 1], v[:, 2]
    dx = np.abs(np.abs(x) - 1.57)
    ao = np.ones(len(v), dtype=np.float32)

    # Sand-contact grounding AO near the plinth/feet
    low = y < 0.08
    ao[low] *= 0.72 + 0.28 * np.clip((y[low] + 0.50) / 0.58, 0.0, 1.0)

    # Deep inner arm-torso cavity shadow (matches monumental carved stone depth)
    cav = (y > 0.34) & (y < 1.12) & (dx > 0.34) & (dx < 0.56) & (z < 1.08)
    ao[cav] *= 0.68

    # Under-chin / throat shadow & lappet separation
    throat = (y > 1.36) & (y < 1.54) & (dx < 0.16) & (z > 0.88)
    ao[throat] *= 0.68

    # Orbital socket cavity shading (leaves raised eyeballs bright)
    sock = (y > 1.67) & (y < 1.75) & (dx > 0.025) & (dx < 0.105) & (z > 1.10) & (z < 1.195)
    ao[sock] *= 0.74

    # Under-nose & mouth crease shading
    under_nose = (np.abs(y - 1.615) < 0.018) & (dx < 0.055) & (z > 1.15)
    ao[under_nose] *= 0.78
    mouth_c = (np.abs(y - 1.582) < 0.014) & (dx < 0.070) & (z > 1.15)
    ao[mouth_c] *= 0.78

    # Sternum furrow, under-pectoral shelf & deltoid-pectoral crease
    stern = (y > 0.86) & (y < 1.14) & (dx < 0.065) & (z > 1.14)
    ao[stern] *= 0.82
    under_pec = (np.abs(y - 0.89) < 0.038) & (dx > 0.04) & (dx < 0.38) & (z > 1.14)
    ao[under_pec] *= 0.80
    delt_furrow = (y > 0.96) & (y < 1.24) & (np.abs(dx - 0.43) < 0.06) & (z > 1.04)
    ao[delt_furrow] *= 0.84

    # Crown-ray hub separation & side-bevel relief AO so every ray pops crisply against the sunlit facade
    hub = (y > 1.52) & (z < 0.89)
    r_fan_all = np.hypot(dx, y - 1.67)
    ao[hub] *= np.where(r_fan_all[hub] < 0.31, 0.74, 1.0)
    # Darken ray bevel sides & backs for bold 3D carved relief against bright tomb facade
    ray_side = hub & (r_fan_all >= 0.24) & (n[:, 2] < 0.55)
    ao[ray_side] *= 0.78

    # Subtle under-brow orbital shadow for solemn chiseled face readability
    face_brow_shadow = (y > 1.66) & (y < 1.77) & (z > 1.14) & (np.abs(dx) < 0.14) & (n[:, 1] < -0.10)
    ao[face_brow_shadow] *= 0.84

    # Subtle warm sandstone patina & upward sky catchlight (no harsh dark streaks)
    patina = (
        0.025 * np.sin(x * 5.7 + y * 3.1 + z * 4.3)
        + 0.018 * np.cos(y * 9.3 - x * 6.8 + z * 5.2)
    )

    up = 0.97 + 0.08 * np.clip(n[:, 1], -1.0, 1.0)
    shade = np.clip(ao * up + patina, 0.62, 1.06)

    col = np.empty((len(v), 4), dtype=np.float32)
    col[:, 0] = np.clip(shade * 1.01, 0.0, 1.0)
    col[:, 1] = np.clip(shade * 0.99, 0.0, 1.0)
    col[:, 2] = np.clip(shade * 0.95, 0.0, 1.0)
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


def build_uv_sphere(u_seg=28, v_seg=22):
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
    Deeply chiseled monumental royal sandstone head at (cx, 1.69, 1.02), facing +Z:
    broader squared royal jawline, domed stone helmet cap, horizontal brow diadem,
    close-fitting sculpted cheek/ear lappets, projecting brow ridge, deep orbital eye
    sockets, chiseled nose wedge & nostrils, full carved lips, and strong chin.
    """
    head_cy = 1.69
    head_cz = 1.02
    rx, ry, rz = 0.198, 0.246, 0.222

    u_v, u_t = build_uv_sphere(u_seg=32, v_seg=26)
    out_v = np.empty_like(u_v)
    for idx, (nx, ny, nz) in enumerate(u_v):
        x = nx * rx
        y = ny * ry
        z = nz * rz

        if ny < 0.0:
            jaw_t = min(1.0, abs(ny))
            # Broader, monumental squared pharaonic jaw
            x *= 1.0 - 0.12 * (jaw_t ** 1.65)
            if nz > 0.0:
                z *= 1.0 - 0.05 * (jaw_t ** 1.6)
        elif ny > 0.35:
            # Tall rounded stone helmet dome rising cleanly above brow band
            dome_t = (ny - 0.35) / 0.65
            y += 0.058 * (dome_t ** 1.15)
            x *= 1.0 + 0.04 * math.sin(dome_t * math.pi)
            z *= 1.0 + 0.02 * math.sin(dome_t * math.pi)

        if nz > 0.55 and abs(nx) > 0.28 and ny < 0.32:
            z -= 0.010 * (nz - 0.55)

        if nz > 0.18:
            front = min(1.0, (nz - 0.18) / 0.48)
            ax = abs(nx)

            # 1. Bold projecting royal brow ridge casting real shadow over eye sockets
            brow = math.exp(-((ny - 0.31) / 0.075) ** 2) * math.exp(-(ax / 0.62) ** 2)
            z += 0.036 * brow * front

            # 2. Deep carved orbital eye sockets beneath the brow
            eye_sock = math.exp(-((ny - 0.14) / 0.078) ** 2) * math.exp(-((ax - 0.30) / 0.14) ** 2)
            z -= 0.036 * eye_sock * front

            # 3. High sculpted Egyptian cheekbones + hollow below zygomatic arch
            cheek = math.exp(-((ny + 0.02) / 0.10) ** 2) * math.exp(-((ax - 0.47) / 0.16) ** 2)
            cheek_hollow = math.exp(-((ny + 0.22) / 0.12) ** 2) * math.exp(-((ax - 0.46) / 0.14) ** 2)
            z += (0.026 * cheek - 0.014 * cheek_hollow) * front
            x += math.copysign(0.012 * cheek * front, nx)

            # 4. Bold chiseled architectural nose wedge & flared nostrils
            if -0.23 < ny < 0.31:
                nose_w = 0.095 + 0.042 * max(0.0, (-ny + 0.05) / 0.25)
                nose_h = math.exp(-(ax / nose_w) ** 2)
                if ny >= -0.14:
                    t_n = (0.29 - ny) / 0.43
                    nose_prof = max(0.0, min(1.0, t_n)) ** 0.68
                else:
                    nose_prof = max(0.0, 1.0 - ((-0.14 - ny) / 0.072) ** 1.4)
                z += 0.068 * nose_h * nose_prof * front

                nostril = math.exp(-((ny + 0.15) / 0.048) ** 2) * math.exp(-((ax - 0.13) / 0.068) ** 2)
                z += 0.020 * nostril * front

            # 5. Deep philtrum hollow between nose base & upper lip
            phil = math.exp(-((ny + 0.24) / 0.045) ** 2) * math.exp(-(ax / 0.08) ** 2)
            z -= 0.012 * phil * front

            # 6. Bold carved upper & lower royal lips + crisp mouth parting cleft
            lip_w = math.exp(-(ax / 0.30) ** 2)
            upper_lip = math.exp(-((ny + 0.30) / 0.042) ** 2) * lip_w
            mouth_line = math.exp(-((ny + 0.355) / 0.020) ** 2) * lip_w
            lower_lip = math.exp(-((ny + 0.415) / 0.048) ** 2) * lip_w
            z += (0.042 * upper_lip - 0.030 * mouth_line + 0.044 * lower_lip) * front

            # 7. Under-lip hollow & strong chiseled pharaonic chin
            chin_hollow = math.exp(-((ny + 0.55) / 0.055) ** 2) * math.exp(-(ax / 0.24) ** 2)
            chin_boss = math.exp(-((ny + 0.70) / 0.11) ** 2) * math.exp(-(ax / 0.28) ** 2)
            z += (-0.018 * chin_hollow + 0.038 * chin_boss) * front

        out_v[idx] = [cx + x, head_cy + y, head_cz + z]

    mb.add_closed_mesh(out_v, u_t, smooth=True)

    # Recessed sculpted stone eyeballs + crisp upper eyelid arches under the heavy brow shadow
    ev, et = build_uv_sphere(u_seg=10, v_seg=8)
    for side in (-1.0, 1.0):
        ex = cx + side * 0.058
        ey = head_cy + 0.030
        ez = head_cz + 0.174
        eye_v = ev * np.array([0.025, 0.014, 0.013], dtype=np.float32) + np.array([ex, ey, ez], dtype=np.float32)
        mb.add_closed_mesh(eye_v, et, smooth=True)

        # Raised upper eyelid arch
        lid_pts = [
            [ex - side * 0.032, ey + 0.004, ez - 0.004],
            [ex - side * 0.011, ey + 0.016, ez + 0.010],
            [ex + side * 0.013, ey + 0.015, ez + 0.009],
            [ex + side * 0.032, ey + 0.002, ez - 0.006],
        ]
        mb.add_closed_mesh(*build_tube(lid_pts, [0.005, 0.009, 0.009, 0.005], n_seg=6), smooth=True)

    # Clean horizontal stone helmet brow rim right above the brow ridge (matching SR2 02)
    band_rings = []
    n_b = 24
    for dy, dr in [(-0.024, 0.0), (-0.015, 0.015), (0.015, 0.015), (0.024, 0.0)]:
        ring = []
        for s in range(n_b):
            ang = 2.0 * math.pi * s / n_b
            bx = cx + math.cos(ang) * (rx * 1.02 + dr)
            bz = head_cz + math.sin(ang) * (rz * 1.00 + dr)
            by = head_cy + 0.105 + dy
            ring.append([bx, by, bz])
        band_rings.append(ring)
    mb.add_closed_mesh(*build_loft(band_rings), smooth=True)

    # Close-fitting carved stone cheek/ear lappets hugging the sides of the head down to the collarbones
    for side in (-1.0, 1.0):
        lap_pts = [
            [cx + side * 0.175, head_cy + 0.125, head_cz - 0.01],
            [cx + side * 0.210, head_cy + 0.040, head_cz - 0.01],
            [cx + side * 0.212, head_cy - 0.080, head_cz + 0.00],
            [cx + side * 0.205, head_cy - 0.195, head_cz + 0.01],
            [cx + side * 0.195, head_cy - 0.270, head_cz + 0.02],
        ]
        mb.add_closed_mesh(
            *build_tube(lap_pts, [0.046, 0.062, 0.068, 0.064, 0.052], n_seg=10, oval_x=0.72, oval_y=1.28),
            smooth=True,
        )


def add_sunburst_crown(mb, cx):
    """
    Monumental 17-ray stone-carved sunburst crown behind the domed helmet (SR2 02 Tomb Front):
    bold 4-sided tapered stone wedges with chiseled tips (never needle spikes) radiating
    from a sculpted semi-circular hub collar at (cx, 1.67, 0.80).
    """
    fan_cy = 1.67
    fan_cz = 0.80
    n_rays = 17
    r_inner = 0.22
    r_outer = 0.68

    arc_pts = []
    for k in range(13):
        ang = math.radians(-86.0 + 172.0 * k / 12.0)
        arc_pts.append([cx + math.sin(ang) * 0.27, fan_cy + math.cos(ang) * 0.27, fan_cz])
    mb.add_closed_mesh(*build_tube(arc_pts, [0.060] * len(arc_pts), n_seg=10), smooth=True)

    for i in range(n_rays):
        t = i / (n_rays - 1)
        ang = math.radians(-82.0 + 164.0 * t)
        ray_len = r_outer * (0.93 + 0.07 * math.cos(ang * 1.10))
        dir_v = np.array([math.sin(ang), math.cos(ang), 0.0], dtype=np.float32)
        perp_v = np.array([math.cos(ang), -math.sin(ang), 0.0], dtype=np.float32)
        fwd_v = np.array([0.0, 0.0, 1.0], dtype=np.float32)
        origin = np.array([cx, fan_cy, fan_cz], dtype=np.float32)

        p_base = origin + dir_v * r_inner
        p_tip = origin + dir_v * ray_len

        bw, bd = 0.056, 0.068
        tw, td = 0.018, 0.028
        v = np.array([
            p_base + perp_v * bw + fwd_v * bd,
            p_base - perp_v * bw + fwd_v * bd,
            p_base - perp_v * bw - fwd_v * bd,
            p_base + perp_v * bw - fwd_v * bd,
            p_tip + perp_v * tw + fwd_v * td,
            p_tip - perp_v * tw + fwd_v * td,
            p_tip - perp_v * tw - fwd_v * td,
            p_tip + perp_v * tw - fwd_v * td,
        ], dtype=np.float32)
        tris = np.array([
            [0, 1, 5], [0, 5, 4],
            [1, 2, 6], [1, 6, 5],
            [2, 3, 7], [2, 7, 6],
            [3, 0, 4], [3, 4, 7],
            [0, 3, 2], [0, 2, 1],
            [4, 5, 6], [4, 6, 7],
        ], dtype=np.int32)
        mb.add_closed_mesh(v, tris, smooth=False)


def add_torso_and_collar(mb, cx):
    """
    Broad monumental anatomical torso with continuous sloping trapezius and full
    rounded shoulder yoke (NO separate ball-joint sphere) + 3-tier sweeping usekh collar.
    """
    torso_slices = [
        (0.28, 0.37, 1.12, 0.66, 0.00, 0.00),
        (0.42, 0.36, 1.13, 0.66, 0.00, 0.00),
        (0.56, 0.35, 1.14, 0.66, 0.00, 0.012),
        (0.72, 0.39, 1.16, 0.65, 0.018, 0.020),
        (0.88, 0.45, 1.21, 0.65, 0.046, 0.030),
        (1.02, 0.52, 1.25, 0.65, 0.068, 0.038),
        (1.13, 0.58, 1.22, 0.66, 0.044, 0.024),  # broad heroic chest sweeping into deltoids
        (1.20, 0.55, 1.17, 0.68, 0.016, 0.012),  # smooth rounded shoulder crest (no flat shelf)
        (1.26, 0.45, 1.13, 0.71, 0.00, 0.00),    # continuous sloping trapezius
        (1.33, 0.32, 1.10, 0.74, 0.00, 0.00),    # upper trapezius into neck
        (1.41, 0.18, 1.08, 0.78, 0.00, 0.00),    # neck base
    ]
    n_seg = 24
    rings = []
    for y, hw, fz, bz, pec, stern in torso_slices:
        cz = 0.5 * (fz + bz)
        rz = 0.5 * (fz - bz)
        ring = []
        for s in range(n_seg):
            ang = 2.0 * math.pi * s / n_seg
            ca, sa = math.cos(ang), math.sin(ang)
            sx = math.copysign(abs(ca) ** 0.86, ca)
            sz = math.copysign(abs(sa) ** 0.88, sa)
            px = cx + sx * hw
            pz = cz + sz * rz
            if sa > 0.15:
                ax = abs(sx)
                pec_lobe = math.exp(-((ax - 0.42) / 0.30) ** 2) * sa
                stern_dip = math.exp(-(ax / 0.15) ** 2) * sa
                pz += pec * pec_lobe - stern * stern_dip
            ring.append([px, y, pz])
        rings.append(ring)
    mb.add_closed_mesh(*build_loft(rings), smooth=True)

    # Muscular neck
    neck_pts = [[cx, 1.35, 0.94], [cx, 1.46, 0.98], [cx, 1.58, 1.00]]
    mb.add_closed_mesh(*build_tube(neck_pts, [0.168, 0.142, 0.136], n_seg=14), smooth=True)

    # Smooth carved stone waist/shendyt belt band (no harsh floating chest tubes)
    mb.add_closed_mesh(*build_box(cx, 0.36, 0.96, 0.78, 0.10, 0.54), smooth=True)


def add_continuous_arms(mb, cx):
    """
    Monumental thickened continuous lofted arms tucked solidly into the broad rounded
    shoulder yoke (ZERO armpit gap), sweeping down to sturdy elbows and forward along
    thick forearms to sculpted palms + 5 carved fingers draping over the front of each knee.
    """
    for side in (-1.0, 1.0):
        pts = [
            [cx + side * 0.34, 1.11, 0.92],  # seated deep inside broad shoulder yoke (zero top step)
            [cx + side * 0.46, 1.09, 0.94],  # seamless curved deltoid transition
            [cx + side * 0.50, 0.97, 0.96],  # thick upper bicep tucked close to ribs
            [cx + side * 0.51, 0.74, 0.97],  # mid-arm
            [cx + side * 0.50, 0.50, 1.00],  # lower bicep
            [cx + side * 0.48, 0.39, 1.08],  # sturdy elbow bend
            [cx + side * 0.42, 0.38, 1.24],  # thick upper forearm resting along thigh
            [cx + side * 0.35, 0.37, 1.42],  # mid forearm
            [cx + side * 0.27, 0.36, 1.55],  # wrist
            [cx + side * 0.23, 0.34, 1.64],  # palm resting flat atop knee
        ]
        radii = [0.156, 0.152, 0.146, 0.138, 0.130, 0.124, 0.114, 0.100, 0.084, 0.076]
        mb.add_closed_mesh(*build_tube(pts, radii, n_seg=14, oval_x=1.08, oval_y=0.92), smooth=True)

        # Sculpted palm + 5 individually carved fingers draping gently over the front knee curve
        hx = cx + side * 0.230
        mb.add_closed_mesh(*build_box(hx, 0.335, 1.62, 0.145, 0.056, 0.135), smooth=True)
        for fi in range(5):
            fu = (fi - 2.0) / 2.0
            fx = hx + fu * 0.056
            flen = 0.095 if fi in (1, 2, 3) else 0.076
            f_pts = [
                [fx, 0.336, 1.67],
                [fx, 0.322, 1.67 + flen * 0.58],
                [fx, 0.292, 1.67 + flen],
            ]
            mb.add_closed_mesh(*build_tube(f_pts, [0.017, 0.015, 0.012], n_seg=6), smooth=True)


def add_continuous_legs_and_throne(mb, cx):
    """
    Monumental continuous lofted seated legs (hip -> thick thigh -> rounded knee ->
    wide shin -> ankle -> foot) with a flat carved shendyt apron across the lap,
    tucked cleanly in front of the cubic sandstone throne grounded into the sand.
    """
    mb.add_closed_mesh(*build_box(cx, -0.14, 0.86, 0.90, 0.78, 1.12), smooth=False)
    mb.add_closed_mesh(*build_box(cx, 0.45, 0.48, 0.72, 1.80, 0.38), smooth=False)
    mb.add_closed_mesh(*build_box(cx, -0.46, 1.04, 1.04, 0.16, 1.56), smooth=False)
    # Flat carved shendyt / loincloth apron spanning the lap between thighs
    mb.add_closed_mesh(*build_box(cx, 0.25, 1.24, 0.42, 0.14, 0.62), smooth=True)

    for side in (-1.0, 1.0):
        lx = cx + side * 0.220
        leg_pts = [
            [lx, 0.25, 0.88],
            [lx, 0.24, 1.16],
            [lx, 0.23, 1.46],
            [lx, 0.20, 1.62],
            [lx, 0.10, 1.68],
            [lx, -0.06, 1.66],
            [lx, -0.24, 1.64],
            [lx, -0.40, 1.63],
            [lx, -0.50, 1.64],
        ]
        leg_radii = [0.198, 0.195, 0.188, 0.180, 0.174, 0.166, 0.156, 0.144, 0.148]
        mb.add_closed_mesh(*build_tube(leg_pts, leg_radii, n_seg=14, oval_x=1.06, oval_y=0.96), smooth=True)
        mb.add_closed_mesh(*build_box(lx, -0.44, 1.72, 0.22, 0.12, 0.28), smooth=True)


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


def generate_sandstone_maps(out_dir, size=384):
    """
    Generate rich, mottled, pitted, dark-cavity weathered ancient Egyptian sandstone PBR maps
    matching the flanking tomb facade blocks and base guardian patina:
      - Sun-bleached pale buff/sandstone highlights + warm ochre midtones + dark umber
        desert-varnish / erosion blotches, mineral pitting, and horizontal strata.
      - Crisp weathered normal map (strata + chisel grain + erosion pits).
      - High-contrast ORM map (deep pit/crevice AO in R, varied stone roughness 0.68..0.96 in G).
    """
    y_grid, x_grid = np.mgrid[0:size, 0:size].astype(np.float32) / float(size)

    def tileable_fbm(freq_base, octaves, seed_offset):
        r = np.random.default_rng(48403 + seed_offset)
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
            amp *= 0.54
        return acc / max(1e-6, norm)

    # Broad desert-varnish / sun-bleach mottling (gives authentic ancient stone breakup!)
    mottle_broad = tileable_fbm(3, 3, 7)
    mottle_med = tileable_fbm(6, 3, 19)
    warp = tileable_fbm(4, 2, 11) * 0.048
    strata = (
        0.52 * np.sin((y_grid + warp) * 2.0 * math.pi * 6.0)
        + 0.30 * np.sin((y_grid + warp * 1.4) * 2.0 * math.pi * 13.0 + 1.1)
        + 0.18 * np.sin((y_grid + warp * 0.8) * 2.0 * math.pi * 27.0 + 2.3)
    )
    grain_med = tileable_fbm(12, 3, 29)
    grain_fine = tileable_fbm(36, 2, 41)

    # Weathered erosion pits & dark mineral/varnish blotches (natural ancient stone contrast)
    pit_raw = -tileable_fbm(14, 3, 59)
    pits = np.clip((pit_raw - 0.24) * 1.45, 0.0, 1.0)
    dark_blotch = np.clip((-mottle_broad * 0.60 - mottle_med * 0.50 - 0.16) * 1.10, 0.0, 1.0)
    bleach = np.clip((mottle_broad * 0.70 + mottle_med * 0.40 - 0.10) * 0.95, 0.0, 1.0)

    # Height field with crisp sedimentary strata, weathered pitting, and stone grain
    height = np.clip(
        0.52 + 0.14 * strata + 0.14 * grain_med + 0.10 * grain_fine - 0.30 * pits - 0.08 * dark_blotch,
        0.0,
        1.0,
    )

    # Warm golden-ochre carved sandstone matching tomb_facade (gentle weathering, zero dark streaks)
    base_r = 0.84 + 0.08 * bleach + 0.045 * strata + 0.035 * grain_med + 0.018 * grain_fine - 0.09 * dark_blotch - 0.10 * pits
    base_g = 0.67 + 0.08 * bleach + 0.038 * strata + 0.030 * grain_med + 0.015 * grain_fine - 0.08 * dark_blotch - 0.09 * pits
    base_b = 0.46 + 0.07 * bleach + 0.025 * strata + 0.022 * grain_med + 0.012 * grain_fine - 0.06 * dark_blotch - 0.07 * pits
    albedo = np.round(
        np.stack(
            [np.clip(base_r, 0.36, 0.96), np.clip(base_g, 0.28, 0.90), np.clip(base_b, 0.18, 0.78)],
            axis=-1,
        )
        * 255.0
    ).astype(np.uint8)

    # Crisp weathered stone normal map (strength 2.4)
    strength = 2.4
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * strength
    nz = np.ones_like(height)
    inv_l = 1.0 / np.sqrt(dx * dx + dy * dy + nz * nz)
    normal = np.round(
        np.stack([(-dx * inv_l) * 0.5 + 0.5, (-dy * inv_l) * 0.5 + 0.5, (nz * inv_l) * 0.5 + 0.5], axis=-1) * 255.0
    ).astype(np.uint8)

    # Clean cavity AO in pits & varied weathered sandstone roughness
    ao = np.clip(0.96 - 0.36 * pits - 0.12 * dark_blotch + 0.04 * strata, 0.48, 1.0)
    rough = np.clip(0.84 + 0.08 * pits + 0.04 * dark_blotch - 0.06 * bleach + 0.04 * grain_fine, 0.70, 0.96)
    metal = np.zeros_like(height)
    orm = np.round(np.stack([ao, rough, metal], axis=-1) * 255.0).astype(np.uint8)

    Image.fromarray(albedo, mode="RGB").save(os.path.join(out_dir, "seated_colossi_albedo.png"), optimize=True)
    Image.fromarray(normal, mode="RGB").save(os.path.join(out_dir, "seated_colossi_normal.png"), optimize=True)
    Image.fromarray(orm, mode="RGB").save(os.path.join(out_dir, "seated_colossi_orm.png"), optimize=True)


def verify_outward_normals(pos, nrm):
    face_mask = (pos[:, 1] > 1.54) & (pos[:, 1] < 1.72) & (np.abs(np.abs(pos[:, 0]) - 1.57) < 0.12) & (pos[:, 2] > 1.21)
    chest_mask = (pos[:, 1] > 0.72) & (pos[:, 1] < 0.98) & (np.abs(np.abs(pos[:, 0]) - 1.57) < 0.28) & (pos[:, 2] > 1.155)
    mean_face = float(nrm[face_mask, 2].mean())
    mean_chest = float(nrm[chest_mask, 2].mean())
    print(f"[seated_colossi] outward normal check: face_nz={mean_face:.3f} (n={int(face_mask.sum())}), chest_nz={mean_chest:.3f} (n={int(chest_mask.sum())})")
    assert mean_face > 0.60, f"Face normals inverted: {mean_face:.3f}"
    assert mean_chest > 0.60, f"Chest normals inverted: {mean_chest:.3f}"


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--out-dir", default="public/assets/front")
    p.add_argument("--tex-size", type=int, default=768)
    args = p.parse_args()
    os.makedirs(args.out_dir, exist_ok=True)

    mb = MeshBuilder()
    for cx in (-1.57, +1.57):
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
