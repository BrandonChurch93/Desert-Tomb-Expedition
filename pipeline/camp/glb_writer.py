"""
Shared deterministic glTF 2.0 (.glb) and PBR map utilities for Dig Camp asset scripts.
Pure Python + NumPy + Pillow, Three.js right-handed Y-up coordinate space.
"""

import json
import math
import os
import struct
import numpy as np
from PIL import Image


def make_transform(tx=0.0, ty=0.0, tz=0.0, rx=0.0, ry=0.0, rz=0.0, sx=1.0, sy=1.0, sz=1.0):
    """Build 4x4 column-vector transform matrix matching Three.js makeTransform (XYZ Euler)."""
    cx, sx_ = math.cos(rx), math.sin(rx)
    cy, sy_ = math.cos(ry), math.sin(ry)
    cz, sz_ = math.cos(rz), math.sin(rz)

    Rx = np.array([[1, 0, 0], [0, cx, -sx_], [0, sx_, cx]], dtype=np.float64)
    Ry = np.array([[cy, 0, sy_], [0, 1, 0], [-sy_, 0, cy]], dtype=np.float64)
    Rz = np.array([[cz, -sz_, 0], [sz_, cz, 0], [0, 0, 1]], dtype=np.float64)
    # Three.js Euler 'XYZ' applies R = Rx * Ry * Rz? Actually Three.js compose with XYZ is Rx @ Ry @ Rz!
    # Wait: in geometry.ts makeTransform uses Euler(rx, ry, rz, 'XYZ') -> R = Rx @ Ry @ Rz.
    R = Rx @ Ry @ Rz
    S = np.diag([sx, sy, sz])
    M = np.eye(4, dtype=np.float64)
    M[:3, :3] = R @ S
    M[:3, 3] = [tx, ty, tz]
    return M


class MeshBuilder:
    """Accumulates transformed triangle meshes and writes a single-primitive GLB 2.0."""

    def __init__(self, use_vertex_colors=False):
        self.use_vertex_colors = use_vertex_colors
        self._pos = []
        self._nrm = []
        self._uv = []
        self._col = []
        self._idx = []
        self._vcount = 0

    def add_raw(self, pos, nrm, uv, idx, matrix=None, col=None):
        pos = np.asarray(pos, dtype=np.float64)
        nrm = np.asarray(nrm, dtype=np.float64)
        uv = np.asarray(uv, dtype=np.float32)
        idx = np.asarray(idx, dtype=np.uint32)
        if matrix is not None:
            M = np.asarray(matrix, dtype=np.float64)
            pos = (pos @ M[:3, :3].T) + M[:3, 3]
            Nmat = np.linalg.inv(M[:3, :3]).T
            nrm = nrm @ Nmat.T
            lens = np.linalg.norm(nrm, axis=1, keepdims=True)
            nrm = np.where(lens > 1e-8, nrm / np.maximum(lens, 1e-8), np.array([0.0, 1.0, 0.0]))
        self._pos.append(pos.astype(np.float32))
        self._nrm.append(nrm.astype(np.float32))
        self._uv.append(uv.astype(np.float32))
        if self.use_vertex_colors:
            if col is None:
                self._col.append(np.ones((len(pos), 3), dtype=np.float32))
            else:
                self._col.append(np.asarray(col, dtype=np.float32))
        self._idx.append(idx + self._vcount)
        self._vcount += len(pos)

    def add_tri(self, p0, p1, p2, uv0, uv1, uv2, col_rgb=(1.0, 1.0, 1.0)):
        v0 = np.asarray(p0, dtype=np.float64)
        v1 = np.asarray(p1, dtype=np.float64)
        v2 = np.asarray(p2, dtype=np.float64)
        n = np.cross(v1 - v0, v2 - v0)
        ln = np.linalg.norm(n)
        n = n / ln if ln > 1e-8 else np.array([0.0, 1.0, 0.0])
        col = [col_rgb] * 3 if self.use_vertex_colors else None
        self.add_raw([v0, v1, v2], [n, n, n], [uv0, uv1, uv2], [0, 1, 2], col=col)

    def add_box(self, w, h, d, matrix=None, uv_rect=(0.0, 0.0, 1.0, 1.0), col_rgb=(1.0, 1.0, 1.0)):
        u0, v0, u1, v1 = uv_rect
        hw, hh, hd = w * 0.5, h * 0.5, d * 0.5
        faces = [
            # +Z front
            ([(-hw, -hh, hd), (hw, -hh, hd), (hw, hh, hd), (-hw, hh, hd)], (0, 0, 1)),
            # -Z back
            ([(hw, -hh, -hd), (-hw, -hh, -hd), (-hw, hh, -hd), (hw, hh, -hd)], (0, 0, -1)),
            # +X right
            ([(hw, -hh, hd), (hw, -hh, -hd), (hw, hh, -hd), (hw, hh, hd)], (1, 0, 0)),
            # -X left
            ([(-hw, -hh, -hd), (-hw, -hh, hd), (-hw, hh, hd), (-hw, hh, -hd)], (-1, 0, 0)),
            # +Y top
            ([(-hw, hh, hd), (hw, hh, hd), (hw, hh, -hd), (-hw, hh, -hd)], (0, 1, 0)),
            # -Y bottom
            ([(-hw, -hh, -hd), (hw, -hh, -hd), (hw, -hh, hd), (-hw, -hh, hd)], (0, -1, 0)),
        ]
        pos, nrm, uv, idx = [], [], [], []
        for fi, (corners, n) in enumerate(faces):
            base = fi * 4
            pos.extend(corners)
            nrm.extend([n] * 4)
            uv.extend([(u0, v1), (u1, v1), (u1, v0), (u0, v0)])
            idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
        col = np.tile(np.array(col_rgb, dtype=np.float32), (len(pos), 1)) if self.use_vertex_colors else None
        self.add_raw(pos, nrm, uv, idx, matrix=matrix, col=col)

    def add_cylinder(
        self,
        r_top,
        r_bot,
        height,
        segs=12,
        open_ended=False,
        matrix=None,
        uv_rect=(0.0, 0.0, 1.0, 1.0),
        col_rgb=(1.0, 1.0, 1.0),
    ):
        u0, v0, u1, v1 = uv_rect
        hh = height * 0.5
        pos, nrm, uv, idx = [], [], [], []
        slope = (r_bot - r_top) / max(height, 1e-6)
        for j, (y, r, v) in enumerate([(hh, r_top, v0), (-hh, r_bot, v1)]):
            for i in range(segs + 1):
                u_frac = i / segs
                ang = u_frac * 2.0 * math.pi
                ca, sa = math.cos(ang), math.sin(ang)
                pos.append((ca * r, y, sa * r))
                nx, ny, nz = ca, slope, sa
                ln = math.hypot(nx, ny, nz)
                nrm.append((nx / ln, ny / ln, nz / ln))
                uv.append((u0 + u_frac * (u1 - u0), v))
        row = segs + 1
        for i in range(segs):
            a, b = i, i + 1
            c, d = row + i, row + i + 1
            idx.extend([a, c, b, b, c, d])
        if not open_ended:
            for is_top, y, r, ny in [(True, hh, r_top, 1.0), (False, -hh, r_bot, -1.0)]:
                if r <= 1e-6:
                    continue
                center_i = len(pos)
                pos.append((0.0, y, 0.0))
                nrm.append((0.0, ny, 0.0))
                uv.append(((u0 + u1) * 0.5, (v0 + v1) * 0.5))
                ring_start = len(pos)
                for i in range(segs + 1):
                    ang = (i / segs) * 2.0 * math.pi
                    ca, sa = math.cos(ang), math.sin(ang)
                    pos.append((ca * r, y, sa * r))
                    nrm.append((0.0, ny, 0.0))
                    uv.append((u0 + (0.5 + 0.5 * ca) * (u1 - u0), v0 + (0.5 + 0.5 * sa) * (v1 - v0)))
                for i in range(segs):
                    if is_top:
                        idx.extend([center_i, ring_start + i + 1, ring_start + i])
                    else:
                        idx.extend([center_i, ring_start + i, ring_start + i + 1])
        col = np.tile(np.array(col_rgb, dtype=np.float32), (len(pos), 1)) if self.use_vertex_colors else None
        self.add_raw(pos, nrm, uv, idx, matrix=matrix, col=col)

    def add_lathe(self, profile_ry, segs=16, matrix=None, uv_rect=(0.0, 0.0, 1.0, 1.0), col_rgb=(1.0, 1.0, 1.0)):
        """profile_ry: list of (radius, y) from bottom to top."""
        u0, v0, u1, v1 = uv_rect
        n_rings = len(profile_ry)
        pos, nrm, uv, idx = [], [], [], []
        # Compute 2D profile normals
        p_nrm = []
        for k in range(n_rings):
            k0 = max(0, k - 1)
            k1 = min(n_rings - 1, k + 1)
            dr = profile_ry[k1][0] - profile_ry[k0][0]
            dy = profile_ry[k1][1] - profile_ry[k0][1]
            # Outward normal for bottom-to-top profile: (dy, -dr)
            ln = math.hypot(dy, dr) or 1.0
            p_nrm.append((dy / ln, -dr / ln))
        for k, (r, y) in enumerate(profile_ry):
            v_frac = k / max(1, n_rings - 1)
            nr, ny = p_nrm[k]
            for i in range(segs + 1):
                u_frac = i / segs
                ang = u_frac * 2.0 * math.pi
                ca, sa = math.cos(ang), math.sin(ang)
                pos.append((ca * r, y, sa * r))
                nrm.append((ca * nr, ny, sa * nr))
                uv.append((u0 + u_frac * (u1 - u0), v1 - v_frac * (v1 - v0)))
        row = segs + 1
        for k in range(n_rings - 1):
            for i in range(segs):
                a = k * row + i
                b = a + 1
                c = a + row
                d = c + 1
                idx.extend([a, b, c, b, d, c])
        col = np.tile(np.array(col_rgb, dtype=np.float32), (len(pos), 1)) if self.use_vertex_colors else None
        self.add_raw(pos, nrm, uv, idx, matrix=matrix, col=col)

    def add_tube(self, p0, p1, radius, segs=6, uv_rect=(0.0, 0.0, 1.0, 1.0), col_rgb=(1.0, 1.0, 1.0)):
        """Add cylinder connecting 3D points p0 and p1 in world space."""
        p0 = np.asarray(p0, dtype=np.float64)
        p1 = np.asarray(p1, dtype=np.float64)
        d = p1 - p0
        length = float(np.linalg.norm(d))
        if length < 1e-6:
            return
        y_axis = d / length
        up = np.array([1.0, 0.0, 0.0]) if abs(y_axis[1]) > 0.95 else np.array([0.0, 1.0, 0.0])
        x_axis = np.cross(up, y_axis)
        x_axis /= np.linalg.norm(x_axis)
        z_axis = np.cross(x_axis, y_axis)
        M = np.eye(4, dtype=np.float64)
        M[:3, 0] = x_axis
        M[:3, 1] = y_axis
        M[:3, 2] = z_axis
        M[:3, 3] = (p0 + p1) * 0.5
        self.add_cylinder(radius, radius, length, segs=segs, open_ended=False, matrix=M, uv_rect=uv_rect, col_rgb=col_rgb)

    def add_grid(self, verts_2d, uv_rect=(0.0, 0.0, 1.0, 1.0), double_sided=False, col_rgb=(1.0, 1.0, 1.0)):
        """verts_2d: shape (rows, cols, 3) array of 3D positions."""
        u0, v0, u1, v1 = uv_rect
        arr = np.asarray(verts_2d, dtype=np.float64)
        rows, cols, _ = arr.shape
        pos = arr.reshape(-1, 3)
        # Compute smooth normals
        du = np.zeros_like(arr)
        dv = np.zeros_like(arr)
        du[:, 1:-1] = arr[:, 2:] - arr[:, :-2]
        du[:, 0] = arr[:, 1] - arr[:, 0]
        du[:, -1] = arr[:, -1] - arr[:, -2]
        dv[1:-1, :] = arr[2:, :] - arr[:-2, :]
        dv[0, :] = arr[1, :] - arr[0, :]
        dv[-1, :] = arr[-1, :] - arr[-2, :]
        nrm_grid = np.cross(dv, du)
        lens = np.linalg.norm(nrm_grid, axis=2, keepdims=True)
        nrm_grid = np.where(lens > 1e-8, nrm_grid / np.maximum(lens, 1e-8), np.array([0.0, 1.0, 0.0]))
        nrm = nrm_grid.reshape(-1, 3)
        uu = np.linspace(u0, u1, cols, dtype=np.float32)
        vv = np.linspace(v0, v1, rows, dtype=np.float32)
        ug, vg = np.meshgrid(uu, vv)
        uv = np.stack([ug, vg], axis=-1).reshape(-1, 2)
        idx = []
        for r in range(rows - 1):
            for c in range(cols - 1):
                a = r * cols + c
                b = a + 1
                d_ = a + cols
                e = d_ + 1
                idx.extend([a, d_, b, b, d_, e])
        col = np.tile(np.array(col_rgb, dtype=np.float32), (len(pos), 1)) if self.use_vertex_colors else None
        self.add_raw(pos, nrm, uv, idx, col=col)
        if double_sided:
            idx_rev = []
            for k in range(0, len(idx), 3):
                idx_rev.extend([idx[k], idx[k + 2], idx[k + 1]])
            self.add_raw(pos, -nrm, uv, idx_rev, col=col)

    def write_glb(self, path, name="camp_asset"):
        pos = np.concatenate(self._pos, axis=0).astype(np.float32)
        nrm = np.concatenate(self._nrm, axis=0).astype(np.float32)
        uv = np.concatenate(self._uv, axis=0).astype(np.float32)
        idx = np.concatenate(self._idx, axis=0).astype(np.uint32)
        use_u16 = int(pos.shape[0]) < 65535
        if use_u16:
            idx_arr = idx.astype(np.uint16)
            idx_comp = 5123
        else:
            idx_arr = idx.astype(np.uint32)
            idx_comp = 5125

        chunks = [pos.tobytes(), nrm.tobytes(), uv.tobytes()]
        if self.use_vertex_colors:
            col = np.concatenate(self._col, axis=0).astype(np.float32)
            chunks.append(col.tobytes())
        chunks.append(idx_arr.tobytes())

        bin_parts = []
        offsets = []
        lengths = []
        cur = 0
        for ch in chunks:
            pad = (-len(ch)) % 4
            offsets.append(cur)
            lengths.append(len(ch))
            bin_parts.append(ch + b"\x00" * pad)
            cur += len(ch) + pad
        bin_blob = b"".join(bin_parts)

        views = []
        for i, (off, ln) in enumerate(zip(offsets, lengths)):
            target = 34963 if i == len(chunks) - 1 else 34962
            views.append({"buffer": 0, "byteOffset": off, "byteLength": ln, "target": target})

        pmin = [float(x) for x in pos.min(axis=0)]
        pmax = [float(x) for x in pos.max(axis=0)]
        accessors = [
            {"bufferView": 0, "componentType": 5126, "count": len(pos), "type": "VEC3", "min": pmin, "max": pmax},
            {"bufferView": 1, "componentType": 5126, "count": len(nrm), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uv), "type": "VEC2"},
        ]
        attrs = {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}
        idx_acc = 3
        if self.use_vertex_colors:
            accessors.append({"bufferView": 3, "componentType": 5126, "count": len(pos), "type": "VEC3"})
            attrs["COLOR_0"] = 3
            idx_acc = 4
        accessors.append({"bufferView": idx_acc, "componentType": idx_comp, "count": len(idx_arr), "type": "SCALAR"})

        gltf = {
            "asset": {"version": "2.0", "generator": "dte-camp-pipeline"},
            "scene": 0,
            "scenes": [{"nodes": [0]}],
            "nodes": [{"mesh": 0, "name": name}],
            "meshes": [{"name": name, "primitives": [{"attributes": attrs, "indices": idx_acc, "mode": 4}]}],
            "buffers": [{"byteLength": len(bin_blob)}],
            "bufferViews": views,
            "accessors": accessors,
        }
        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        jpad = (-len(json_bytes)) % 4
        json_bytes += b" " * jpad

        total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as f:
            f.write(struct.pack("<III", 0x46546C67, 2, total_len))
            f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
            f.write(json_bytes)
            f.write(struct.pack("<II", len(bin_blob), 0x004E4942))
            f.write(bin_blob)
        return len(idx) // 3


def normal_from_height(h, strength_u=2.5, strength_v=2.5, tileable=False):
    h = np.asarray(h, dtype=np.float32)
    if tileable:
        du = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5
        dv = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5
    else:
        du = np.gradient(h, axis=1)
        dv = np.gradient(h, axis=0)
    nx = -du * strength_u
    ny = -dv * strength_v
    nz = np.ones_like(h)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx / ln * 0.5 + 0.5, ny / ln * 0.5 + 0.5, nz / ln * 0.5 + 0.5], axis=-1)


def save_png_rgb(arr_float01, path, colors=256):
    arr = np.clip(np.asarray(arr_float01, dtype=np.float32) * 255.0, 0, 255).astype(np.uint8)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img = Image.fromarray(arr, mode="RGB")
    if colors and colors <= 256:
        img = img.quantize(colors=colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    img.save(path, optimize=True)
