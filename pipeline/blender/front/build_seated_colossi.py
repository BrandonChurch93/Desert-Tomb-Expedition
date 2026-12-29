#!/usr/bin/env python3
"""
Procedural Python GLB + PBR map generator for the Twin Seated Guardian Colossi
(Tomb Front hero part: `seated_colossi.glb` + weathered sandstone PBR maps).

Ruling 538lb (F10) sculpt upgrade:
  - Continuous seam-free parametric UVs on every loft, tube, and sphere (duplicated back
    seam column so zero triangles ever straddle a box-UV projection boundary -> zero UV
    contour bands).
  - Catmull-Rom resampled smooth muscular arms (20 stations x 20 segs) with flared deltoid
    shoulder transitions blending seamlessly into the torso shoulder yoke.
  - Continuous torso-to-waist-to-shendyt-belt loft (22 rings x 32 segs) with zero 8-vertex
    waist box step.
  - High-resolution chiseled royal sandstone face (44x32 sphere with back seam), smooth
    brow diadem (36 segs), and smooth cheek/ear lappets (9 stations x 16 segs).
  - Chamfered cut-stone beveled throne blocks & beveled 17-ray sunburst crown wedges with
    area-weighted smooth normals across bevels (crisp cut-stone highlights, not flat/blocky).
  - Exact world-space alignment preserved: X = -1.57 and X = +1.57, facing +Z.

Usage:
  python3 pipeline/blender/front/build_seated_colossi.py --out-dir public/assets/front
"""

import argparse
import hashlib
import json
import math
import os
import struct
import numpy as np
from PIL import Image


class MeshBuilder:
    """Accumulates closed triangle sub-meshes with guaranteed outward winding and clean UVs."""

    def __init__(self):
        self.positions = []
        self.normals = []
        self.uvs = []
        self.colors = []
        self.indices = []

    def add_closed_mesh(self, verts, tris, smooth=True, uvs=None):
        """
        Add a closed sub-mesh `(verts: (N,3) float32, tris: (M,3) int32)`.
        Automatically enforces positive signed volume (outward CCW winding).
        When `uvs` is supplied, those continuous seam-free UVs are used verbatim.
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

            uv = np.asarray(uvs, dtype=np.float32) if uvs is not None else compute_box_uvs(v, vn)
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
            if uvs is not None:
                uv_arr = np.asarray(uvs, dtype=np.float32)
                uv = uv_arr[t].reshape(-1, 2)
            else:
                uv = compute_box_uvs(fv, fn_rep)
            col = compute_vertex_ao(fv, fn_rep)
            ft = np.arange(len(fv), dtype=np.int32).reshape(-1, 3)

            base = sum(len(p) for p in self.positions)
            self.positions.append(fv)
            self.normals.append(fn_rep)
            self.uvs.append(uv)
            self.colors.append(col)
            self.indices.append(ft + base)

    def add_beveled_solid(self, verts, tris, uv_scale=0.42):
        """
        Add a chamfered cut-stone solid with area-weighted smooth normals across bevels
        (so broad faces stay crisp while chamfer edges catch smooth highlights) and
        per-triangle planar UVs (zero UV-seam interpolation across orthogonal faces).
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

        # Area-weighted smooth vertex normals (large flat faces dominate over tiny bevels -> crisp stone!)
        face_n = np.cross(v1 - v0, v2 - v0)
        vn = np.zeros_like(v)
        np.add.at(vn, t[:, 0], face_n)
        np.add.at(vn, t[:, 1], face_n)
        np.add.at(vn, t[:, 2], face_n)
        vn = vn / np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-8)

        # Split vertices ONLY where face dominant projection axis changes (eliminates UV contour bands!)
        fn_unit = face_n / np.maximum(np.linalg.norm(face_n, axis=1, keepdims=True), 1e-8)
        an = np.abs(fn_unit)
        # 0: X-dom, 1: Y-dom, 2: Z-dom
        axis = np.argmax(an, axis=1)

        out_v = []
        out_n = []
        out_uv = []
        out_t = []
        key_map = {}

        for fi in range(len(t)):
            ax = int(axis[fi])
            tri_idx = []
            for k in range(3):
                vi = int(t[fi, k])
                key = (vi, ax)
                nid = key_map.get(key)
                if nid is None:
                    nid = len(out_v)
                    key_map[key] = nid
                    p = v[vi]
                    out_v.append(p)
                    out_n.append(vn[vi])
                    if ax == 1:
                        out_uv.append((p[0] * uv_scale, p[2] * uv_scale))
                    elif ax == 0:
                        out_uv.append((p[2] * uv_scale, p[1] * uv_scale))
                    else:
                        out_uv.append((p[0] * uv_scale, p[1] * uv_scale))
                tri_idx.append(nid)
            out_t.append(tri_idx)

        ov = np.asarray(out_v, dtype=np.float32)
        on = np.asarray(out_n, dtype=np.float32)
        ouv = np.asarray(out_uv, dtype=np.float32)
        ot = np.asarray(out_t, dtype=np.int32)
        ocol = compute_vertex_ao(ov, on)

        base = sum(len(p) for p in self.positions)
        self.positions.append(ov)
        self.normals.append(on)
        self.uvs.append(ouv)
        self.colors.append(ocol)
        self.indices.append(ot + base)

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

    # Smooth inner arm-torso cavity shadow
    cav_t = (
        np.clip(1.0 - np.abs(y - 0.72) / 0.42, 0.0, 1.0)
        * np.clip(1.0 - np.abs(dx - 0.44) / 0.13, 0.0, 1.0)
        * np.clip((1.08 - z) / 0.14, 0.0, 1.0)
    )
    ao *= 1.0 - 0.30 * cav_t

    # Under-chin / throat shadow & lappet separation
    throat_t = (
        np.clip(1.0 - np.abs(y - 1.45) / 0.11, 0.0, 1.0)
        * np.clip(1.0 - dx / 0.18, 0.0, 1.0)
        * np.clip((z - 0.86) / 0.14, 0.0, 1.0)
    )
    ao *= 1.0 - 0.30 * throat_t

    # Subtle upper-eyelid fold shadow (aligned precisely to eye crease y=1.772)
    sock_t = (
        np.exp(-((y - 1.772) / 0.011) ** 2)
        * np.exp(-((dx - 0.064) / 0.036) ** 2)
        * np.clip((z - 1.18) / 0.04, 0.0, 1.0)
    )
    ao *= 1.0 - 0.12 * sock_t

    # Under-nose (y=1.678) & mouth parting line (y=1.628) — aligned to sculpted facial landmarks
    under_nose = np.exp(-((y - 1.678) / 0.009) ** 2 - (dx / 0.034) ** 2) * np.clip((z - 1.19) / 0.04, 0.0, 1.0)
    ao *= 1.0 - 0.14 * under_nose
    mouth_c = np.exp(-((y - 1.628) / 0.007) ** 2 - (dx / 0.056) ** 2) * np.clip((z - 1.19) / 0.04, 0.0, 1.0)
    ao *= 1.0 - 0.16 * mouth_c

    # Smooth, subtle sternum furrow & under-pectoral shelf (no blotchy torso shading)
    stern = np.exp(-((y - 1.00) / 0.16) ** 2 - (dx / 0.065) ** 2) * np.clip((z - 1.14) / 0.05, 0.0, 1.0)
    ao *= 1.0 - 0.10 * stern
    under_pec = (
        np.exp(-((y - 0.89) / 0.050) ** 2)
        * np.clip(1.0 - np.abs(dx - 0.21) / 0.21, 0.0, 1.0)
        * np.clip((z - 1.14) / 0.05, 0.0, 1.0)
    )
    ao *= 1.0 - 0.12 * under_pec
    belt_groove = np.exp(-((y - 0.39) / 0.028) ** 2) * np.clip(1.0 - dx / 0.42, 0.0, 1.0) * np.clip((z - 0.90) / 0.18, 0.0, 1.0)
    ao *= 1.0 - 0.14 * belt_groove

    # Crown-ray hub separation & side-bevel relief AO
    hub = (y > 1.52) & (z < 0.89)
    r_fan_all = np.hypot(dx, y - 1.67)
    ao[hub] *= np.where(r_fan_all[hub] < 0.31, 0.76, 1.0)
    ray_side = hub & (r_fan_all >= 0.24) & (n[:, 2] < 0.55)
    ao[ray_side] *= 0.80

    # Subtle under-brow orbital shadow for solemn chiseled face readability
    face_brow_shadow = (y > 1.68) & (y < 1.77) & (z > 1.14) & (dx < 0.13) & (n[:, 1] < -0.15)
    ao[face_brow_shadow] *= 0.90

    up = 0.98 + 0.06 * np.clip(n[:, 1], -1.0, 1.0)
    shade = np.clip(ao * up, 0.66, 1.04)

    col = np.empty((len(v), 4), dtype=np.float32)
    col[:, 0] = np.clip(shade * 1.01, 0.0, 1.0)
    col[:, 1] = np.clip(shade * 0.99, 0.0, 1.0)
    col[:, 2] = np.clip(shade * 0.95, 0.0, 1.0)
    col[:, 3] = 1.0
    return col


def catmull_rom_resample(points, radii, n_out):
    """Smoothly resample a 3D polyline + radius profile via centripetal Catmull-Rom."""
    pts = np.asarray(points, dtype=np.float64)
    rads = np.asarray(radii, dtype=np.float64)
    n = len(pts)
    if n < 2 or n_out <= n:
        return pts.astype(np.float32), rads.astype(np.float32)

    # Parameterize by cumulative arc length
    seg_lens = np.linalg.norm(np.diff(pts, axis=0), axis=1)
    s = np.concatenate([[0.0], np.cumsum(seg_lens)])
    total = s[-1]
    if total < 1e-8:
        return pts.astype(np.float32), rads.astype(np.float32)
    s = s / total

    # Pad endpoints linearly for Catmull-Rom tangents
    p_ext = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    r_ext = np.concatenate([[2 * rads[0] - rads[1]], rads, [2 * rads[-1] - rads[-2]]])

    ts = np.linspace(0.0, 1.0, n_out)
    out_p = np.empty((n_out, 3), dtype=np.float32)
    out_r = np.empty(n_out, dtype=np.float32)

    for oi, tval in enumerate(ts):
        seg = int(np.searchsorted(s, tval, side="right")) - 1
        seg = max(0, min(n - 2, seg))
        denom = max(1e-9, s[seg + 1] - s[seg])
        u = (tval - s[seg]) / denom
        u2 = u * u
        u3 = u2 * u

        p0, p1, p2, p3 = p_ext[seg], p_ext[seg + 1], p_ext[seg + 2], p_ext[seg + 3]
        out_p[oi] = 0.5 * (
            (2.0 * p1)
            + (-p0 + p2) * u
            + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * u2
            + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * u3
        )
        r0, r1, r2, r3 = r_ext[seg], r_ext[seg + 1], r_ext[seg + 2], r_ext[seg + 3]
        out_r[oi] = max(
            0.004,
            0.5 * (
                (2.0 * r1)
                + (-r0 + r2) * u
                + (2.0 * r0 - 5.0 * r1 + 4.0 * r2 - r3) * u2
                + (-r0 + 3.0 * r1 - 3.0 * r2 + r3) * u3
            ),
        )
    return out_p, out_r


def build_loft_uv(rings, uv_scale=0.42):
    """
    Build closed (verts, tris, uvs) from list of N rings (each M 3D points),
    with a duplicated seam column at s = M so UVs are 100% continuous and
    never interpolate across a wrap jump (zero UV-seam contour bands).
    """
    rings = np.asarray(rings, dtype=np.float32)
    nr, ns, _ = rings.shape
    ns_uv = ns + 1

    # Compute arc-length V along loft & mean circumference U scale
    ring_centers = rings.mean(axis=1)
    v_arc = np.zeros(nr, dtype=np.float32)
    for r in range(1, nr):
        v_arc[r] = v_arc[r - 1] + float(np.linalg.norm(ring_centers[r] - ring_centers[r - 1]))

    mean_circ = 0.0
    for r in range(nr):
        diffs = np.roll(rings[r], -1, axis=0) - rings[r]
        mean_circ += float(np.linalg.norm(diffs, axis=1).sum())
    mean_circ /= max(1, nr)
    u_span = max(0.25, mean_circ * uv_scale)

    verts = np.empty((nr * ns_uv + 2, 3), dtype=np.float32)
    uvs = np.empty((nr * ns_uv + 2, 2), dtype=np.float32)

    for r in range(nr):
        base = r * ns_uv
        for s in range(ns_uv):
            si = s % ns
            verts[base + s] = rings[r, si]
            uvs[base + s, 0] = (s / float(ns)) * u_span
            uvs[base + s, 1] = v_arc[r] * uv_scale

    idx_c0 = nr * ns_uv
    idx_c1 = nr * ns_uv + 1
    verts[idx_c0] = rings[0].mean(axis=0)
    verts[idx_c1] = rings[-1].mean(axis=0)
    uvs[idx_c0] = [0.5 * u_span, v_arc[0] * uv_scale]
    uvs[idx_c1] = [0.5 * u_span, v_arc[-1] * uv_scale]

    tris = []
    for r in range(nr - 1):
        b0 = r * ns_uv
        b1 = (r + 1) * ns_uv
        for s in range(ns):
            tris.append((b0 + s, b0 + s + 1, b1 + s + 1))
            tris.append((b0 + s, b1 + s + 1, b1 + s))

    for s in range(ns):
        tris.append((idx_c0, s + 1, s))
    top_b = (nr - 1) * ns_uv
    for s in range(ns):
        tris.append((idx_c1, top_b + s, top_b + s + 1))

    return verts, np.asarray(tris, dtype=np.int32), uvs


def add_loft_smooth(mb, rings, uv_scale=0.42):
    """
    Build a smooth loft with identical normals across the duplicated seam column
    (s = 0 and s = ns) so both shading AND UVs are 100% seamless!
    """
    v, t, uv = build_loft_uv(rings, uv_scale=uv_scale)
    nr, ns, _ = np.asarray(rings).shape
    ns_uv = ns + 1

    # Check winding first
    v0, v1, v2 = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    vol6 = np.sum(np.einsum("ij,ij->i", v0, np.cross(v1, v2)))
    if vol6 < 0.0:
        t = t[:, [0, 2, 1]]
        v1, v2 = v2, v1

    face_n = np.cross(v1 - v0, v2 - v0)
    vn = np.zeros_like(v)
    np.add.at(vn, t[:, 0], face_n)
    np.add.at(vn, t[:, 1], face_n)
    np.add.at(vn, t[:, 2], face_n)

    # Weld normals across seam column s=0 and s=ns so no shading seam ever appears
    for r in range(nr):
        i0 = r * ns_uv
        i1 = r * ns_uv + ns
        avg = vn[i0] + vn[i1]
        vn[i0] = avg
        vn[i1] = avg

    vn = vn / np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-8)
    col = compute_vertex_ao(v, vn)

    base = sum(len(p) for p in mb.positions)
    mb.positions.append(v)
    mb.normals.append(vn)
    mb.uvs.append(uv)
    mb.colors.append(col)
    mb.indices.append(t + base)


def build_tube_rings(points, radii, n_seg=18, oval_x=1.0, oval_y=1.0, squareness=1.0):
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
            # Start seam on -Z (back of limb) when possible
            ref = np.array([0.0, 0.0, -1.0], dtype=np.float32) if abs(t[2]) < 0.85 else np.array([0.0, -1.0, 0.0], dtype=np.float32)
            nv = ref - t * float(np.dot(ref, t))
            nv = nv / max(1e-8, float(np.linalg.norm(nv)))
        else:
            nv = prev_n - t * float(np.dot(prev_n, t))
            nl = float(np.linalg.norm(nv))
            if nl < 1e-6:
                ref = np.array([0.0, 0.0, -1.0], dtype=np.float32) if abs(t[2]) < 0.85 else np.array([0.0, -1.0, 0.0], dtype=np.float32)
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
            ca, sa = math.cos(ang), math.sin(ang)
            if squareness != 1.0:
                ca = math.copysign(abs(ca) ** squareness, ca)
                sa = math.copysign(abs(sa) ** squareness, sa)
            ring.append(p + nv * (ca * r * oval_x) + bv * (sa * r * oval_y))
        rings.append(ring)
    return rings


def build_beveled_box(cx, cy, cz, sx, sy, sz, bevel=0.028):
    """
    Build a chamfered cut-stone block with crisp beveled edges (3x3x3 chamfered grid).
    Exact outer bounding box matches (cx±sx/2, cy±sy/2, cz±sz/2).
    """
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    b = min(bevel, hx * 0.35, hy * 0.35, hz * 0.35)
    ix, iy, iz = hx - b, hy - b, hz - b

    # 24 corner-bevel vertices (3 per corner of the cube)
    verts = []
    # Map (sx_sign, sy_sign, sz_sign, axis_pushed_out) -> idx
    vmap = {}
    for sx_s in (-1, 1):
        for sy_s in (-1, 1):
            for sz_s in (-1, 1):
                # 0: pushed to X face, 1: pushed to Y face, 2: pushed to Z face
                pts = [
                    [cx + sx_s * hx, cy + sy_s * iy, cz + sz_s * iz],
                    [cx + sx_s * ix, cy + sy_s * hy, cz + sz_s * iz],
                    [cx + sx_s * ix, cy + sy_s * iy, cz + sz_s * hz],
                ]
                for ax, p in enumerate(pts):
                    vmap[(sx_s, sy_s, sz_s, ax)] = len(verts)
                    verts.append(p)

    tris = []

    def add_quad(a, b_, c, d):
        tris.append((a, b_, c))
        tris.append((a, c, d))

    # 6 main flat faces
    # +X and -X
    add_quad(vmap[(1, -1, -1, 0)], vmap[(1, 1, -1, 0)], vmap[(1, 1, 1, 0)], vmap[(1, -1, 1, 0)])
    add_quad(vmap[(-1, -1, 1, 0)], vmap[(-1, 1, 1, 0)], vmap[(-1, 1, -1, 0)], vmap[(-1, -1, -1, 0)])
    # +Y and -Y
    add_quad(vmap[(-1, 1, -1, 1)], vmap[(-1, 1, 1, 1)], vmap[(1, 1, 1, 1)], vmap[(1, 1, -1, 1)])
    add_quad(vmap[(-1, -1, 1, 1)], vmap[(-1, -1, -1, 1)], vmap[(1, -1, -1, 1)], vmap[(1, -1, 1, 1)])
    # +Z and -Z
    add_quad(vmap[(-1, -1, 1, 2)], vmap[(1, -1, 1, 2)], vmap[(1, 1, 1, 2)], vmap[(-1, 1, 1, 2)])
    add_quad(vmap[(1, -1, -1, 2)], vmap[(-1, -1, -1, 2)], vmap[(-1, 1, -1, 2)], vmap[(1, 1, -1, 2)])

    # 12 edge chamfers
    for sy_s in (-1, 1):
        for sz_s in (-1, 1):
            # Along X (connects Y-face and Z-face)
            add_quad(vmap[(-1, sy_s, sz_s, 1)], vmap[(1, sy_s, sz_s, 1)], vmap[(1, sy_s, sz_s, 2)], vmap[(-1, sy_s, sz_s, 2)])
    for sx_s in (-1, 1):
        for sz_s in (-1, 1):
            # Along Y (connects X-face and Z-face)
            add_quad(vmap[(sx_s, -1, sz_s, 0)], vmap[(sx_s, 1, sz_s, 0)], vmap[(sx_s, 1, sz_s, 2)], vmap[(sx_s, -1, sz_s, 2)])
    for sx_s in (-1, 1):
        for sy_s in (-1, 1):
            # Along Z (connects X-face and Y-face)
            add_quad(vmap[(sx_s, sy_s, -1, 0)], vmap[(sx_s, sy_s, 1, 0)], vmap[(sx_s, sy_s, 1, 1)], vmap[(sx_s, sy_s, -1, 1)])

    # 8 corner triangles
    for sx_s in (-1, 1):
        for sy_s in (-1, 1):
            for sz_s in (-1, 1):
                tris.append((vmap[(sx_s, sy_s, sz_s, 0)], vmap[(sx_s, sy_s, sz_s, 1)], vmap[(sx_s, sy_s, sz_s, 2)]))

    # Orient every triangle outward from (cx, cy, cz)
    v_arr = np.asarray(verts, dtype=np.float32)
    center = np.array([cx, cy, cz], dtype=np.float32)
    fixed_tris = []
    for a, b_, c in tris:
        n = np.cross(v_arr[b_] - v_arr[a], v_arr[c] - v_arr[a])
        fc = (v_arr[a] + v_arr[b_] + v_arr[c]) / 3.0 - center
        if float(np.dot(n, fc)) < 0.0:
            fixed_tris.append((a, c, b_))
        else:
            fixed_tris.append((a, b_, c))

    return v_arr, np.asarray(fixed_tris, dtype=np.int32)


def add_sculpted_head(mb, cx):
    """
    Deeply chiseled monumental royal sandstone head at (cx, 1.72, 1.03), facing +Z:
    52x40 front-concentrated seamless UV-sphere (resolves brow, orbital plane,
    straight Egyptian nose bridge, sculpted lips & chiseled jawline cleanly at 1-2.5 m),
    smooth 36-seg brow diadem with sculpted royal uraeus hood, and sleek nemes lappets.
    """
    head_cy = 1.72
    head_cz = 1.03
    rx, ry, rz = 0.224, 0.272, 0.240

    u_seg, v_seg = 52, 40
    rings = []
    for iv in range(1, v_seg):
        # Monotonic vertical concentration across chin-to-brow facial plane
        v_s = 2.0 * (iv / v_seg) - 1.0
        phi = 0.5 * math.pi * (0.56 * v_s + 0.44 * (v_s ** 3))
        cp, sp = math.cos(phi), math.sin(phi)
        ring = []
        for iu in range(u_seg):
            # Seam at theta = +-pi (back of head, -Z); strong front-face concentration at theta = 0 (+Z)
            u_s = 2.0 * (iu / u_seg) - 1.0
            theta = math.pi * (0.52 * u_s + 0.48 * (u_s ** 3))
            nx = cp * math.sin(theta)
            ny = sp
            nz = cp * math.cos(theta)

            # Noble carved sandstone cranium & tapered monumental pharaonic jawline
            sx = math.copysign(abs(nx) ** 0.86, nx)
            sz = math.copysign(abs(nz) ** 0.86, nz)
            x = sx * rx
            y = ny * ry
            z = sz * rz

            if ny < 0.0:
                jaw_t = min(1.0, abs(ny))
                # Clean tapered royal Egyptian jawline (noble, not bulbous)
                x *= 1.0 - 0.145 * (jaw_t ** 1.55)
                if nz > 0.0:
                    z *= 1.0 - 0.045 * (jaw_t ** 1.50)
            elif ny > 0.35:
                dome_t = (ny - 0.35) / 0.65
                y += 0.062 * (dome_t ** 1.15)
                x *= 1.0 + 0.035 * math.sin(dome_t * math.pi)
                z *= 1.0 + 0.018 * math.sin(dome_t * math.pi)

            # Subtle temple flattening framing the upper face
            if nz > 0.48 and abs(nx) > 0.30 and -0.05 < ny < 0.34:
                z -= 0.014 * (nz - 0.48)

            if nz > 0.16:
                front = min(1.0, (nz - 0.16) / 0.44)
                ax = abs(nx)

                # 1. Clean arched-horizontal pharaonic brow ridge & glabella plane
                brow_y = 0.285 - 0.020 * min(1.0, (ax / 0.60) ** 2.4)
                brow = math.exp(-((ny - brow_y) / 0.034) ** 2) * math.exp(-((ax / 0.64) ** 3.6))
                z += 0.036 * brow * front

                # 2. Smoothly recessed orbital socket framing the sculpted almond eyes
                eye_cx = 0.295
                eye_cy = 0.135
                dx_e = (ax - eye_cx) / 0.155
                dy_e = (ny - eye_cy) / 0.068
                eye_sock = math.exp(-(dy_e ** 2) * 1.05 - (dx_e ** 2) * 1.00)
                z -= 0.030 * eye_sock * front

                # 3. Smooth broad planar cheekbones & subtle jaw angle (no lumpy cheek craters)
                cheek = math.exp(-((ny - 0.015) / 0.095) ** 2) * math.exp(-((ax - 0.48) / 0.165) ** 2)
                cheek_hollow = math.exp(-((ny + 0.28) / 0.135) ** 2) * math.exp(-((ax - 0.46) / 0.170) ** 2)
                jaw_ridge = math.exp(-((ny + 0.50) / 0.085) ** 2) * math.exp(-((ax - 0.38) / 0.16) ** 2)
                z += (0.018 * cheek - 0.010 * cheek_hollow + 0.010 * jaw_ridge) * front
                x += math.copysign((0.010 * cheek + 0.006 * jaw_ridge) * front, nx)

                # 4. Crisp, straight chiseled Egyptian nose bridge, flat underside & sculpted nostril alae
                if -0.22 < ny < 0.30:
                    nose_w = 0.056 + 0.022 * max(0.0, (-ny + 0.06) / 0.24)
                    # Super-Gaussian flat-topped bridge with crisp angled side planes
                    nose_h = math.exp(-((ax / nose_w) ** 4.8))
                    if ny >= -0.115:
                        t_n = (0.285 - ny) / 0.400
                        nose_prof = (0.25 + 0.75 * max(0.0, min(1.0, t_n)) ** 0.72)
                    else:
                        # Crisp flat stone cut under the nose tip
                        nose_prof = max(0.0, 1.0 - ((-0.115 - ny) / 0.042) ** 2.4)
                    z += 0.054 * nose_h * nose_prof * front

                    # Defined nostril wings flanking the nose tip
                    nostril = math.exp(-((ny + 0.110) / 0.030) ** 2) * math.exp(-((ax - 0.098) / 0.038) ** 2)
                    z += 0.020 * nostril * front

                # 5. Subtle philtrum groove between nose base and Cupid's bow
                phil = math.exp(-((ny + 0.215) / 0.036) ** 2) * math.exp(-(ax / 0.044) ** 2)
                z -= 0.009 * phil * front

                # 6. Sculpted solemn pharaonic lips (Cupid's bow upper lip, crisp parting line, full lower lip)
                lip_w = math.exp(-((ax / 0.265) ** 4.0))
                cupid = 0.008 * math.exp(-((ax / 0.055) ** 2))
                corner_taper = 0.014 * min(1.0, (ax / 0.26) ** 2.2)
                upper_lip = math.exp(-((ny + 0.282 + cupid + corner_taper * 0.4) / 0.026) ** 2) * lip_w
                mouth_line = math.exp(-((ny + 0.340 + corner_taper * 0.6) / 0.013) ** 2) * lip_w
                lower_lip = math.exp(-((ny + 0.398 + corner_taper * 0.4) / 0.032) ** 2) * lip_w
                # Subtle mouth-corner dimples for solemn carved expression
                corner_dimp = math.exp(-((ny + 0.348) / 0.024) ** 2) * math.exp(-((ax - 0.270) / 0.036) ** 2)
                z += (0.028 * upper_lip - 0.024 * mouth_line + 0.030 * lower_lip - 0.010 * corner_dimp) * front

                # 7. Clean mentolabial hollow & strong chiseled pharaonic chin
                chin_hollow = math.exp(-((ny + 0.495) / 0.042) ** 2) * math.exp(-(ax / 0.20) ** 2)
                chin_boss = math.exp(-((ny + 0.635) / 0.095) ** 2) * math.exp(-((ax / 0.28) ** 3.0))
                z += (-0.016 * chin_hollow + 0.032 * chin_boss) * front

            ring.append([cx + x, head_cy + y, head_cz + z])
        rings.append(ring)

    add_loft_smooth(mb, rings, uv_scale=0.68)

    # Properly seated monumental almond pharaonic eyes + crisp sculpted Egyptian cosmetic eyelids
    for side in (-1.0, 1.0):
        ex = cx + side * 0.064
        ey = head_cy + 0.037
        ez = head_cz + 0.214
        eye_rings = []
        for iv in range(1, 9):
            phi = -0.5 * math.pi + math.pi * iv / 9.0
            cp, sp = math.cos(phi), math.sin(phi)
            er = []
            for iu in range(14):
                th = math.pi + 2.0 * math.pi * iu / 14.0
                er.append([ex + cp * math.sin(th) * 0.036, ey + sp * 0.019, ez + cp * math.cos(th) * 0.017])
            eye_rings.append(er)
        add_loft_smooth(mb, eye_rings, uv_scale=0.68)

        # Arched upper stone eyelid rim with subtle Egyptian cosmetic tail sweep
        up_pts = [
            [ex - side * 0.038, ey + 0.001, ez - 0.003],
            [ex - side * 0.014, ey + 0.020, ez + 0.014],
            [ex + side * 0.016, ey + 0.019, ez + 0.012],
            [ex + side * 0.044, ey + 0.005, ez - 0.006],
            [ex + side * 0.056, ey + 0.004, ez - 0.014],
        ]
        lp, lr = catmull_rom_resample(up_pts, [0.0048, 0.0085, 0.0085, 0.0055, 0.0032], 10)
        add_loft_smooth(mb, build_tube_rings(lp, lr, n_seg=8), uv_scale=0.68)

        # Clean lower stone eyelid rim
        lo_pts = [
            [ex - side * 0.036, ey - 0.002, ez - 0.003],
            [ex - side * 0.011, ey - 0.014, ez + 0.011],
            [ex + side * 0.015, ey - 0.013, ez + 0.010],
            [ex + side * 0.041, ey - 0.001, ez - 0.006],
        ]
        lp2, lr2 = catmull_rom_resample(lo_pts, [0.0040, 0.0060, 0.0060, 0.0040], 8)
        add_loft_smooth(mb, build_tube_rings(lp2, lr2, n_seg=8), uv_scale=0.68)

    # Smooth stepped horizontal stone helmet brow diadem rim (36 segs)
    band_rings = []
    n_b = 36
    for dy, dr in [
        (-0.025, 0.0),
        (-0.017, 0.020),
        (0.000, 0.018),
        (0.017, 0.020),
        (0.025, 0.0),
    ]:
        ring = []
        for s in range(n_b):
            ang = -0.5 * math.pi + 2.0 * math.pi * s / n_b
            bx = cx + math.cos(ang) * (rx * 1.02 + dr)
            bz = head_cz + math.sin(ang) * (rz * 1.00 + dr)
            by = head_cy + 0.118 + dy
            ring.append([bx, by, bz])
        band_rings.append(ring)
    add_loft_smooth(mb, band_rings, uv_scale=0.45)

    # Sculpted royal cobra uraeus hood crest at center of brow diadem (smooth lofted cobra profile)
    ur_pts = [
        [cx, head_cy + 0.095, head_cz + rz * 1.03 + 0.006],
        [cx, head_cy + 0.120, head_cz + rz * 1.03 + 0.022],
        [cx, head_cy + 0.155, head_cz + rz * 1.03 + 0.025],
        [cx, head_cy + 0.184, head_cz + rz * 1.03 + 0.014],
        [cx, head_cy + 0.194, head_cz + rz * 1.03 + 0.024],
    ]
    up_u, ur_u = catmull_rom_resample(ur_pts, [0.014, 0.026, 0.032, 0.018, 0.011], 9)
    add_loft_smooth(mb, build_tube_rings(up_u, ur_u, n_seg=10, oval_x=1.15, oval_y=0.62, squareness=0.25), uv_scale=0.50)

    # Sleek, monumental carved stone nemes cheek/ear lappets (subtle architectural taper & gentle pleat grooves)
    for side in (-1.0, 1.0):
        lap_pts = [
            [cx + side * 0.196, head_cy + 0.135, head_cz - 0.010],
            [cx + side * 0.232, head_cy + 0.045, head_cz - 0.008],
            [cx + side * 0.238, head_cy - 0.085, head_cz + 0.006],
            [cx + side * 0.232, head_cy - 0.215, head_cz + 0.020],
            [cx + side * 0.222, head_cy - 0.315, head_cz + 0.034],
        ]
        lp, lr = catmull_rom_resample(lap_pts, [0.050, 0.072, 0.080, 0.076, 0.062], 19)
        lr_pleated = [
            r * (1.0 + 0.020 * math.sin(idx * math.pi) * (1.0 if 2 <= idx <= 16 else 0.0))
            for idx, r in enumerate(lr)
        ]
        add_loft_smooth(mb, build_tube_rings(lp, lr_pleated, n_seg=12, oval_x=0.70, oval_y=1.34, squareness=0.55), uv_scale=0.45)


def add_sunburst_crown(mb, cx):
    """
    Monumental 17-ray stone-carved sunburst crown behind the domed helmet:
    crisp chamfered 8-sided cut-stone wedges (4 broad stone faces + 4 crisp bevels
    with area-weighted smooth normals and continuous wrap UVs).
    """
    fan_cy = 1.67
    fan_cz = 0.80
    n_rays = 17
    r_inner = 0.22
    r_outer = 0.68

    arc_pts = []
    for k in range(11):
        ang = math.radians(-86.0 + 172.0 * k / 10.0)
        arc_pts.append([cx + math.sin(ang) * 0.27, fan_cy + math.cos(ang) * 0.27, fan_cz])
    add_loft_smooth(mb, build_tube_rings(arc_pts, [0.062] * len(arc_pts), n_seg=8, squareness=0.72), uv_scale=0.45)

    # Crisp chamfered octagonal cross-section unit coordinates (4 broad faces + 4 sharp stone ridges)
    c = 0.85
    oct_profile = [
        ( c, -1.0), ( 1.0, -c),
        ( 1.0,  c), ( c,  1.0),
        (-c,  1.0), (-1.0,  c),
        (-1.0, -c), (-c, -1.0),
    ]

    for i in range(n_rays):
        t = i / (n_rays - 1)
        ang = math.radians(-82.0 + 164.0 * t)
        ray_len = r_outer * (0.93 + 0.07 * math.cos(ang * 1.10))
        dir_v = np.array([math.sin(ang), math.cos(ang), 0.0], dtype=np.float32)
        perp_v = np.array([math.cos(ang), -math.sin(ang), 0.0], dtype=np.float32)
        fwd_v = np.array([0.0, 0.0, 1.0], dtype=np.float32)
        origin = np.array([cx, fan_cy, fan_cz], dtype=np.float32)

        bw, bd = 0.056, 0.068
        tw, td = 0.018, 0.028
        # 2 stations: base to crisp tapered tip
        stations = [
            (r_inner, bw, bd),
            (ray_len, tw, td),
        ]
        ray_rings = []
        for r_dist, rw, rd in stations:
            center = origin + dir_v * r_dist
            ring = [center + perp_v * (px * rw) + fwd_v * (pz * rd) for (px, pz) in oct_profile]
            ray_rings.append(ring)
        add_loft_smooth(mb, ray_rings, uv_scale=0.45)


def add_torso_and_collar(mb, cx):
    """
    Broad monumental anatomical torso with continuous Catmull-Rom resampled loft
    flowing seamlessly down through the carved shendyt waist belt (ZERO 8-vertex
    waist box step!) and up through the rounded shoulder yoke and sloping trapezius.
    """
    # (y, half_width, front_z, back_z, pec, stern) — broad V-tapered monumental chest & squared shoulder yoke
    raw_slices = [
        (0.16, 0.390, 1.180, 0.65, 0.00, 0.00),    # lower shendyt hip skirt seated smoothly into lap
        (0.24, 0.380, 1.160, 0.66, 0.00, 0.00),    # upper hip / lower belt
        (0.32, 0.388, 1.190, 0.66, 0.00, 0.00),    # crisp carved shendyt belt ridge
        (0.38, 0.365, 1.155, 0.66, 0.00, 0.00),    # upper belt taper into waist
        (0.46, 0.340, 1.125, 0.66, 0.00, 0.00),    # trimmer sculpted architectural waist
        (0.58, 0.352, 1.138, 0.66, 0.00, 0.016),   # lower ribs / solar plexus
        (0.72, 0.405, 1.160, 0.65, 0.022, 0.026),  # ribcage flare
        (0.86, 0.470, 1.215, 0.65, 0.068, 0.040),  # sharp lower-pectoral undercut shelf
        (1.01, 0.525, 1.262, 0.65, 0.092, 0.046),  # broad monumental pectoral blocks
        (1.13, 0.555, 1.235, 0.66, 0.056, 0.028),  # broad squared shoulder yoke
        (1.20, 0.530, 1.190, 0.68, 0.022, 0.014),  # crisp collarbone / shoulder crest
        (1.26, 0.435, 1.140, 0.71, 0.00, 0.00),    # strong sculpted trapezius
        (1.33, 0.330, 1.105, 0.74, 0.00, 0.00),    # upper trapezius into neck
        (1.42, 0.190, 1.085, 0.78, 0.00, 0.00),    # sturdy monumental neck base
    ]

    # Resample smoothly to 16 vertical rings via Catmull-Rom interpolation
    arr = np.asarray(raw_slices, dtype=np.float64)
    n_in = len(arr)
    n_out = 16
    t_in = np.linspace(0.0, 1.0, n_in)
    t_out = np.linspace(0.0, 1.0, n_out)
    # Catmull-Rom 1D per column
    ext = np.vstack([2 * arr[0] - arr[1], arr, 2 * arr[-1] - arr[-2]])
    interp_slices = []
    for tv in t_out:
        seg = int(np.searchsorted(t_in, tv, side="right")) - 1
        seg = max(0, min(n_in - 2, seg))
        u = (tv - t_in[seg]) / max(1e-9, t_in[seg + 1] - t_in[seg])
        u2, u3 = u * u, u * u * u
        p0, p1, p2, p3 = ext[seg], ext[seg + 1], ext[seg + 2], ext[seg + 3]
        row = 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
        interp_slices.append(row)

    n_seg = 20
    rings = []
    for y, hw, fz, bz, pec, stern in interp_slices:
        cz = 0.5 * (fz + bz)
        rz = 0.5 * (fz - bz)
        ring = []
        for s in range(n_seg):
            # Seam at ang = -pi/2 (-Z back of torso) -> front chest 100% seamless!
            ang = -0.5 * math.pi + 2.0 * math.pi * s / n_seg
            ca, sa = math.cos(ang), math.sin(ang)
            # Crisp chiseled architectural stone planes (strong Egyptian chest/side plane breaks)
            sx = math.copysign(abs(ca) ** 0.58, ca)
            sz = math.copysign(abs(sa) ** 0.64, sa)
            px = cx + sx * hw
            pz = cz + sz * rz
            if sa > 0.15 and pec > 0.0:
                ax = abs(sx)
                pec_lobe = math.exp(-((ax - 0.46) / 0.26) ** 2) * sa
                stern_dip = math.exp(-(ax / 0.115) ** 2) * sa
                pz += max(0.0, pec) * 1.24 * pec_lobe - max(0.0, stern) * 1.32 * stern_dip
            # Subtle chiseled lower-rib / abdominal plane step below pectorals
            if sa > 0.25 and 0.52 < y < 0.80:
                ax = abs(sx)
                rib_shelf = math.exp(-((y - 0.72) / 0.045) ** 2) * math.exp(-((ax - 0.34) / 0.28) ** 2)
                linea_alba = math.exp(-(ax / 0.09) ** 2) * math.exp(-((y - 0.64) / 0.11) ** 2)
                pz += (0.018 * rib_shelf - 0.014 * linea_alba) * sa
            # Crisp horizontal clavicle / collarbone chisel ridge across upper chest
            if sa > 0.25 and 1.12 < y < 1.24:
                clav = math.exp(-((y - 1.185) / 0.022) ** 2) * math.exp(-((abs(sx) - 0.36) / 0.34) ** 2)
                pz += 0.028 * clav * sa
            ring.append([px, y, pz])
        rings.append(ring)
    add_loft_smooth(mb, rings, uv_scale=0.68)

    # Detached 3-tier collar tubes removed (Order 212): the continuous sculpted clavicle/collarbone
    # chisel ridge above reads as monolithic carved sandstone from 1-2.5 m with zero floating bars.

    # Carved stepped shendyt waist belt + royal central belt buckle boss
    mb.add_beveled_solid(*build_beveled_box(cx, 0.335, 1.02, 0.78, 0.092, 0.42, bevel=0.014), uv_scale=0.45)
    mb.add_beveled_solid(*build_beveled_box(cx, 0.338, 1.225, 0.16, 0.106, 0.064, bevel=0.010), uv_scale=0.50)

    # Sturdy monumental neck (6 stations x 16 segs)
    neck_pts = [[cx, 1.36, 0.94], [cx, 1.48, 0.99], [cx, 1.60, 1.01]]
    np_r, nr_r = catmull_rom_resample(neck_pts, [0.182, 0.156, 0.148], 6)
    add_loft_smooth(mb, build_tube_rings(np_r, nr_r, n_seg=16, squareness=0.80), uv_scale=0.68)


def add_continuous_arms(mb, cx):
    """
    Monumental chiseled stone arms (16 stations x 18 segs) with broad squared deltoid
    shoulder caps, crisp 90-degree architectural seated elbows, planar forearms resting
    firmly along the thighs, and bold carved stone hands resting squarely on the knees.
    """
    for side in (-1.0, 1.0):
        pts = [
            [cx + side * 0.32, 1.17, 0.92],  # seated deep inside broad shoulder yoke
            [cx + side * 0.50, 1.15, 0.95],  # broad squared deltoid shoulder cap
            [cx + side * 0.55, 0.98, 0.96],  # chiseled upper arm
            [cx + side * 0.54, 0.72, 0.97],  # mid upper arm
            [cx + side * 0.52, 0.46, 0.98],  # lower upper arm above elbow
            [cx + side * 0.50, 0.38, 1.03],  # crisp architectural 90-deg seated elbow
            [cx + side * 0.43, 0.37, 1.22],  # strong planar forearm resting on thigh
            [cx + side * 0.36, 0.36, 1.42],  # mid forearm
            [cx + side * 0.27, 0.35, 1.56],  # wrist
            [cx + side * 0.23, 0.33, 1.65],  # palm resting flat atop knee
        ]
        radii = [0.172, 0.172, 0.156, 0.142, 0.132, 0.126, 0.118, 0.104, 0.088, 0.080]
        ap, ar = catmull_rom_resample(pts, radii, 12)
        add_loft_smooth(mb, build_tube_rings(ap, ar, n_seg=12, oval_x=1.08, oval_y=0.92, squareness=0.64), uv_scale=0.68)

        # Detached axis-aligned wrist cuff box removed (Order 212): the continuous lofted stone
        # forearm flows directly into the sculpted palm and fingers with zero floating pieces.

        # Crisp beveled sculpted palm + 5 chiseled stone fingers resting squarely atop the knee
        hx = cx + side * 0.230
        mb.add_beveled_solid(*build_beveled_box(hx, 0.338, 1.63, 0.168, 0.058, 0.152, bevel=0.010), uv_scale=0.45)
        for fi in range(5):
            fu = (fi - 2.0) / 2.0
            fx = hx + fu * 0.066
            flen = 0.112 if fi in (1, 2, 3) else 0.088
            f_pts = [
                [fx, 0.340, 1.685],
                [fx, 0.330, 1.685 + flen * 0.54],
                [fx, 0.292, 1.685 + flen],
            ]
            fp, fr = catmull_rom_resample(f_pts, [0.0185, 0.0170, 0.0135], 3)
            add_loft_smooth(mb, build_tube_rings(fp, fr, n_seg=5, squareness=0.68), uv_scale=0.5)


def add_continuous_legs_and_throne(mb, cx):
    """
    Monumental continuous Catmull-Rom lofted seated legs (16 stations x 20 segs),
    beveled carved shendyt lap apron & feet, and chamfered cut-stone sandstone throne.
    """
    # Chamfered cut-stone throne blocks (crisp edges with smooth bevel highlights!)
    mb.add_beveled_solid(*build_beveled_box(cx, -0.14, 0.86, 0.90, 0.78, 1.12, bevel=0.026), uv_scale=0.42)
    mb.add_beveled_solid(*build_beveled_box(cx, 0.45, 0.48, 0.72, 1.80, 0.38, bevel=0.024), uv_scale=0.42)
    mb.add_beveled_solid(*build_beveled_box(cx, -0.46, 1.04, 1.04, 0.16, 1.56, bevel=0.022), uv_scale=0.42)

    # Carved stepped cornice molding around the throne seat rim & recessed Egyptian serekh side stiles
    mb.add_beveled_solid(*build_beveled_box(cx, 0.245, 0.86, 0.96, 0.072, 1.18, bevel=0.012), uv_scale=0.45)
    for side in (-1.0, 1.0):
        sx_t = cx + side * 0.452
        # Vertical front & rear carved panel stiles framing the recessed throne side face
        mb.add_beveled_solid(*build_beveled_box(sx_t, -0.14, 1.35, 0.042, 0.66, 0.095, bevel=0.008), uv_scale=0.45)
        mb.add_beveled_solid(*build_beveled_box(sx_t, -0.14, 0.42, 0.042, 0.66, 0.095, bevel=0.008), uv_scale=0.45)
        # Bottom carved rail along throne side
        mb.add_beveled_solid(*build_beveled_box(sx_t, -0.39, 0.88, 0.042, 0.085, 0.96, bevel=0.008), uv_scale=0.45)
        # Central carved vertical serekh rib on throne side
        mb.add_beveled_solid(*build_beveled_box(sx_t, -0.14, 0.88, 0.032, 0.56, 0.064, bevel=0.007), uv_scale=0.45)

    # Carved pleated shendyt kilt across the lap + central ceremonial royal apron hanging between shins
    mb.add_beveled_solid(*build_beveled_box(cx, 0.248, 1.24, 0.50, 0.14, 0.62, bevel=0.022), uv_scale=0.42)
    mb.add_beveled_solid(*build_beveled_box(cx, -0.04, 1.56, 0.20, 0.58, 0.10, bevel=0.016), uv_scale=0.45)
    # 5 bold carved vertical kilt pleat ribs across lap & thighs
    for pi in range(5):
        pu = (pi - 2.0) / 2.0
        px_rib = cx + pu * 0.25
        mb.add_beveled_solid(*build_beveled_box(px_rib, 0.326, 1.28, 0.050, 0.032, 0.56, bevel=0.008), uv_scale=0.50)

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
        lp, lr = catmull_rom_resample(leg_pts, leg_radii, 10)
        add_loft_smooth(mb, build_tube_rings(lp, lr, n_seg=12, oval_x=1.06, oval_y=0.96, squareness=0.66), uv_scale=0.42)
        # Subtle chiseled knee-cap / patella architectural facet
        mb.add_beveled_solid(*build_beveled_box(lx, 0.155, 1.72, 0.165, 0.155, 0.088, bevel=0.022), uv_scale=0.45)
        mb.add_beveled_solid(*build_beveled_box(lx, -0.44, 1.72, 0.22, 0.12, 0.28, bevel=0.020), uv_scale=0.42)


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


def generate_sandstone_maps(out_dir, size=768):
    """
    Generate weathered ancient Egyptian carved sandstone 768x768 PBR maps
    calibrated to the flanking tomb facade blocks.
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

    # Crisp weathered ancient Egyptian carved sandstone: smooth macro planes (zero knobby
    # mid-frequency lumps) paired with crisp high-frequency crystalline grain, horizontal
    # sedimentary bedding striations, fine chisel tooling & wind-eroded micro-pits (Order 495gn).
    warp = tileable_fbm(4, 2, 11) * 0.016
    strata = (
        0.52 * np.sin((y_grid + warp) * 2.0 * math.pi * 8.0)
        + 0.30 * np.sin((y_grid + warp * 1.2) * 2.0 * math.pi * 17.0 + 1.1)
        + 0.18 * np.sin((y_grid + warp * 0.8) * 2.0 * math.pi * 33.0 + 2.3)
    )
    grain_med = tileable_fbm(18, 2, 29)
    grain_fine = tileable_fbm(48, 2, 41)
    grain_micro = tileable_fbm(96, 2, 67)
    subtle_warmth = tileable_fbm(4, 2, 7)

    # Crisp wind-eroded sandstone micro-pores & fine horizontal erosion streaks
    pit_patch = np.clip(tileable_fbm(6, 2, 83) * 0.48 + 0.48, 0.0, 1.0)
    pit_noise = tileable_fbm(64, 2, 91) * 0.48 + tileable_fbm(128, 2, 97) * 0.52
    pits = np.power(np.clip((-pit_noise - 0.44) * 2.4, 0.0, 1.0), 1.9) * pit_patch
    bed_seam = np.power(np.clip((-strata - 0.52) * 2.4, 0.0, 1.0), 1.8)
    chisel = np.sin((x_grid * 0.88 + y_grid * 0.48 + warp * 1.2) * 2.0 * math.pi * 64.0) * 0.018

    height = np.clip(
        0.56
        + 0.032 * strata
        + 0.022 * grain_med
        + 0.056 * grain_fine
        + 0.058 * grain_micro
        + chisel
        - 0.145 * pits
        - 0.065 * bed_seam,
        0.0,
        1.0,
    )

    # Harmonized pale weathered desert sandstone palette matching carved cliff facade
    stone_var = 0.028 * subtle_warmth + 0.024 * strata + 0.016 * grain_med + 0.028 * grain_fine + 0.024 * grain_micro
    crevice_dark = 1.0 - np.clip(pits * 0.24 + bed_seam * 0.16, 0.0, 0.28)
    dust_fleck = np.clip((grain_micro - 0.30) * 2.0, 0.0, 1.0) * 0.036
    base_r = (0.87 + stone_var + dust_fleck) * crevice_dark
    base_g = (0.75 + stone_var * 0.88 + dust_fleck * 0.94) * crevice_dark
    base_b = (0.60 + stone_var * 0.74 + dust_fleck * 0.86) * crevice_dark
    albedo = np.round(
        np.stack(
            [np.clip(base_r, 0.40, 0.95), np.clip(base_g, 0.33, 0.89), np.clip(base_b, 0.26, 0.80)],
            axis=-1,
        )
        * 255.0
    ).astype(np.uint8)

    strength = 2.05
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * strength
    nz = np.ones_like(height)
    inv_l = 1.0 / np.sqrt(dx * dx + dy * dy + nz * nz)
    normal = np.round(
        np.stack([(-dx * inv_l) * 0.5 + 0.5, (-dy * inv_l) * 0.5 + 0.5, (nz * inv_l) * 0.5 + 0.5], axis=-1) * 255.0
    ).astype(np.uint8)

    ao = np.clip(0.95 + 0.022 * strata + 0.016 * grain_med - 0.24 * pits - 0.12 * bed_seam, 0.68, 1.0)
    rough = np.clip(0.87 - 0.024 * subtle_warmth + 0.038 * grain_fine + 0.08 * pits, 0.78, 0.98)
    metal = np.zeros_like(height)
    orm = np.round(np.stack([ao, rough, metal], axis=-1) * 255.0).astype(np.uint8)

    Image.fromarray(albedo, mode="RGB").save(os.path.join(out_dir, "seated_colossi_albedo.png"), optimize=True, compress_level=9)
    Image.fromarray(normal, mode="RGB").save(os.path.join(out_dir, "seated_colossi_normal.png"), optimize=True, compress_level=9)
    Image.fromarray(orm, mode="RGB").save(os.path.join(out_dir, "seated_colossi_orm.png"), optimize=True, compress_level=9)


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
        fp = os.path.join(args.out_dir, fn)
        sz = os.path.getsize(fp)
        sha = hashlib.sha256(open(fp, "rb").read()).hexdigest()
        total += sz
        print(f"  {fn:30s} {sz:8,d} B  sha256={sha}")
    print(f"  TOTAL: {total:,} B")


if __name__ == "__main__":
    main()
