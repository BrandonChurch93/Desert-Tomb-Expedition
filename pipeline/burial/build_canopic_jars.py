#!/usr/bin/env python3
"""Deterministic pure-Python builder for Burial Chamber alabaster & gold canopic jars.

Generates:
  - public/assets/burial/chamber/burial_canopic_jars.glb
      Two named meshes matching the exact placements in src/world/burial/spec.ts:
        1. burial_canopic_jars_alabaster (4 turned alabaster vessels + deity heads)
        2. burial_canopic_gold_accents   (gilded bands, collars, nemes lappets, deity crowns)
  - public/assets/burial/chamber/burial_canopic_alabaster_albedo.webp
      256x256 warm banded Egyptian calcite/alabaster albedo map.

Zero bpy imports; 100% deterministic (identical SHA-256 across runs).
"""

import hashlib
import json
import math
import os
import struct
from PIL import Image

OUT_DIR = os.path.join("public", "assets", "burial", "chamber")
GLB_PATH = os.path.join(OUT_DIR, "burial_canopic_jars.glb")
WEBP_PATH = os.path.join(OUT_DIR, "burial_canopic_alabaster_albedo.webp")

RADIAL_SEGMENTS = 12

BURIAL_CANOPIC_JARS = [
    {"pos": (-2.08, -3.5, -108.55), "yawDeg": 25.0, "headKind": "falcon"},
    {"pos": (2.08, -3.5, -108.55), "yawDeg": -25.0, "headKind": "jackal"},
    {"pos": (-2.08, -3.5, -111.35), "yawDeg": 15.0, "headKind": "baboon"},
    {"pos": (2.08, -3.5, -111.35), "yawDeg": -15.0, "headKind": "royal"},
]

JAR_PROFILE = [
    (0.001, 0.0),
    (0.088, 0.0),
    (0.090, 0.022),
    (0.074, 0.036),
    (0.082, 0.12),
    (0.104, 0.24),
    (0.118, 0.33),
    (0.110, 0.38),
    (0.084, 0.41),
    (0.076, 0.43),
    (0.001, 0.43),
]


# ---------------------------------------------------------------------------
# 4x4 column-major / row-major matrix helpers (matching Three.js Euler XYZ)
# ---------------------------------------------------------------------------
def mat_mul(a, b):
    out = [[0.0] * 4 for _ in range(4)]
    for i in range(4):
        for j in range(4):
            out[i][j] = (
                a[i][0] * b[0][j]
                + a[i][1] * b[1][j]
                + a[i][2] * b[2][j]
                + a[i][3] * b[3][j]
            )
    return out


def make_transform(tx, ty, tz, rx=0.0, ry=0.0, rz=0.0, sx=1.0, sy=1.0, sz=1.0):
    cx, sx_ = math.cos(rx), math.sin(rx)
    cy, sy_ = math.cos(ry), math.sin(ry)
    cz, sz_ = math.cos(rz), math.sin(rz)
    # Three.js default Euler order is XYZ: R = Rx * Ry * Rz
    rx_m = [[1, 0, 0, 0], [0, cx, -sx_, 0], [0, sx_, cx, 0], [0, 0, 0, 1]]
    ry_m = [[cy, 0, sy_, 0], [0, 1, 0, 0], [-sy_, 0, cy, 0], [0, 0, 0, 1]]
    rz_m = [[cz, -sz_, 0, 0], [sz_, cz, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
    rot = mat_mul(mat_mul(rx_m, ry_m), rz_m)
    scale = [[sx, 0, 0, 0], [0, sy, 0, 0], [0, 0, sz, 0], [0, 0, 0, 1]]
    rs = mat_mul(rot, scale)
    rs[0][3] = tx
    rs[1][3] = ty
    rs[2][3] = tz
    return rs


def transform_point(m, p):
    x, y, z = p
    return (
        m[0][0] * x + m[0][1] * y + m[0][2] * z + m[0][3],
        m[1][0] * x + m[1][1] * y + m[1][2] * z + m[1][3],
        m[2][0] * x + m[2][1] * y + m[2][2] * z + m[2][3],
    )


def transform_normal(m, n):
    # Inverse-transpose of upper 3x3 for non-uniform scale
    a, b, c = m[0][0], m[0][1], m[0][2]
    d, e, f = m[1][0], m[1][1], m[1][2]
    g, h, i = m[2][0], m[2][1], m[2][2]
    c00 = e * i - f * h
    c01 = -(d * i - f * g)
    c02 = d * h - e * g
    c10 = -(b * i - c * h)
    c11 = a * i - c * g
    c12 = -(a * h - b * g)
    c20 = b * f - c * e
    c21 = -(a * f - c * d)
    c22 = a * e - b * d
    nx, ny, nz = n
    rx = c00 * nx + c01 * ny + c02 * nz
    ry = c10 * nx + c11 * ny + c12 * nz
    rz = c20 * nx + c21 * ny + c22 * nz
    ln = math.sqrt(rx * rx + ry * ry + rz * rz)
    if ln < 1e-8:
        return (0.0, 1.0, 0.0)
    return (rx / ln, ry / ln, rz / ln)


class MeshBuilder:
    def __init__(self):
        self.positions = []
        self.normals = []
        self.uvs = []
        self.indices = []

    def add_prim(self, pos, norm, uv, idx, mat):
        base = len(self.positions)
        for p, n, u in zip(pos, norm, uv):
            self.positions.append(transform_point(mat, p))
            self.normals.append(transform_normal(mat, n))
            self.uvs.append(u)
        for i in idx:
            self.indices.append(base + i)


def make_lathe(profile, segs):
    pos, norm, uv, idx = [], [], [], []
    n_pts = len(profile)
    # Profile tangent normals
    prof_n = []
    for k in range(n_pts):
        p0 = profile[max(0, k - 1)]
        p1 = profile[min(n_pts - 1, k + 1)]
        dr = p1[0] - p0[0]
        dy = p1[1] - p0[1]
        ln = math.hypot(dr, dy) or 1.0
        # Outward normal in (r, y) plane: (dy, -dr)
        prof_n.append((dy / ln, -dr / ln))
    y_min = profile[0][1]
    y_max = profile[-1][1]
    y_span = max(y_max - y_min, 1e-5)

    for i in range(segs + 1):
        u = i / segs
        phi = u * 2.0 * math.pi
        sp, cp = math.sin(phi), math.cos(phi)
        for k, (r, y) in enumerate(profile):
            nr, ny = prof_n[k]
            pos.append((r * sp, y, r * cp))
            norm.append((nr * sp, ny, nr * cp))
            uv.append((u, (y - y_min) / y_span))

    for i in range(segs):
        for k in range(n_pts - 1):
            a = i * n_pts + k
            b = (i + 1) * n_pts + k
            c = (i + 1) * n_pts + (k + 1)
            d = i * n_pts + (k + 1)
            idx.extend([a, b, d, b, c, d])
    return pos, norm, uv, idx


def make_sphere(radius, w_segs, h_segs):
    pos, norm, uv, idx = [], [], [], []
    for iy in range(h_segs + 1):
        v = iy / h_segs
        theta = v * math.pi
        st, ct = math.sin(theta), math.cos(theta)
        for ix in range(w_segs + 1):
            u = ix / w_segs
            phi = u * 2.0 * math.pi
            sp, cp = math.sin(phi), math.cos(phi)
            nx = -cp * st
            ny = ct
            nz = sp * st
            pos.append((radius * nx, radius * ny, radius * nz))
            norm.append((nx, ny, nz))
            uv.append((u, 1.0 - v))
    stride = w_segs + 1
    for iy in range(h_segs):
        for ix in range(w_segs):
            a = iy * stride + ix + 1
            b = iy * stride + ix
            c = (iy + 1) * stride + ix
            d = (iy + 1) * stride + ix + 1
            if iy != 0:
                idx.extend([a, b, d])
            if iy != h_segs - 1:
                idx.extend([b, c, d])
    return pos, norm, uv, idx


def make_cylinder(r_top, r_bot, height, segs, open_ended=False):
    pos, norm, uv, idx = [], [], [], []
    half_h = height * 0.5
    slope = (r_bot - r_top) / height if height > 1e-6 else 0.0
    for iy, (y, r) in enumerate([(half_h, r_top), (-half_h, r_bot)]):
        v = 1.0 - iy
        for ix in range(segs + 1):
            u = ix / segs
            phi = u * 2.0 * math.pi
            sp, cp = math.sin(phi), math.cos(phi)
            nx, ny, nz = sp, slope, cp
            ln = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            pos.append((r * sp, y, r * cp))
            norm.append((nx / ln, ny / ln, nz / ln))
            uv.append((u, v))
    stride = segs + 1
    for ix in range(segs):
        a = ix
        b = stride + ix
        c = stride + ix + 1
        d = ix + 1
        idx.extend([a, b, d, b, c, d])

    if not open_ended:
        for is_top, (y, r, ny_sign) in [(True, (half_h, r_top, 1.0)), (False, (-half_h, r_bot, -1.0))]:
            if r <= 1e-6:
                continue
            center = len(pos)
            pos.append((0.0, y, 0.0))
            norm.append((0.0, ny_sign, 0.0))
            uv.append((0.5, 0.5))
            ring_start = len(pos)
            for ix in range(segs + 1):
                phi = (ix / segs) * 2.0 * math.pi
                sp, cp = math.sin(phi), math.cos(phi)
                pos.append((r * sp, y, r * cp))
                norm.append((0.0, ny_sign, 0.0))
                uv.append((0.5 + 0.5 * sp, 0.5 + 0.5 * cp))
            for ix in range(segs):
                if is_top:
                    idx.extend([center, ring_start + ix, ring_start + ix + 1])
                else:
                    idx.extend([center, ring_start + ix + 1, ring_start + ix])
    return pos, norm, uv, idx


def make_torus(radius, tube, r_segs, t_segs):
    pos, norm, uv, idx = [], [], [], []
    for j in range(r_segs + 1):
        v = j / r_segs
        tv = v * 2.0 * math.pi
        cv, sv = math.cos(tv), math.sin(tv)
        for i in range(t_segs + 1):
            u = i / t_segs
            tu = u * 2.0 * math.pi
            cu, su = math.cos(tu), math.sin(tu)
            cx = radius * cu
            cy = radius * su
            x = (radius + tube * cv) * cu
            y = (radius + tube * cv) * su
            z = tube * sv
            nx, ny, nz = x - cx, y - cy, z
            ln = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            pos.append((x, y, z))
            norm.append((nx / ln, ny / ln, nz / ln))
            uv.append((u, v))
    stride = t_segs + 1
    for j in range(1, r_segs + 1):
        for i in range(1, t_segs + 1):
            a = stride * j + i - 1
            b = stride * (j - 1) + i - 1
            c = stride * (j - 1) + i
            d = stride * j + i
            idx.extend([a, b, d, b, c, d])
    return pos, norm, uv, idx


def make_box(w, h, d):
    hw, hh, hd = w * 0.5, h * 0.5, d * 0.5
    faces = [
        ((0, 0, 1), [(-hw, -hh, hd), (hw, -hh, hd), (hw, hh, hd), (-hw, hh, hd)]),
        ((0, 0, -1), [(hw, -hh, -hd), (-hw, -hh, -hd), (-hw, hh, -hd), (hw, hh, -hd)]),
        ((1, 0, 0), [(hw, -hh, hd), (hw, -hh, -hd), (hw, hh, -hd), (hw, hh, hd)]),
        ((-1, 0, 0), [(-hw, -hh, -hd), (-hw, -hh, hd), (-hw, hh, hd), (-hw, hh, -hd)]),
        ((0, 1, 0), [(-hw, hh, hd), (hw, hh, hd), (hw, hh, -hd), (-hw, hh, -hd)]),
        ((0, -1, 0), [(-hw, -hh, -hd), (hw, -hh, -hd), (hw, -hh, hd), (-hw, -hh, hd)]),
    ]
    pos, norm, uv, idx = [], [], [], []
    f_uv = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for n, verts in faces:
        base = len(pos)
        for v_p, v_u in zip(verts, f_uv):
            pos.append(v_p)
            norm.append(n)
            uv.append(v_u)
        idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return pos, norm, uv, idx


def build_meshes():
    alabaster = MeshBuilder()
    gold = MeshBuilder()

    lathe_prim = make_lathe(JAR_PROFILE, RADIAL_SEGMENTS)
    head_sphere = make_sphere(0.068, RADIAL_SEGMENTS, 8)
    foot_torus = make_torus(0.088, 0.008, 6, RADIAL_SEGMENTS)
    mid_band = make_cylinder(0.115, 0.111, 0.032, RADIAL_SEGMENTS, open_ended=True)
    collar1 = make_torus(0.108, 0.009, 6, RADIAL_SEGMENTS)
    collar2 = make_torus(0.082, 0.011, 6, RADIAL_SEGMENTS)
    lappet_box = make_box(0.024, 0.11, 0.052)

    jackal_ear = make_cylinder(0.0, 0.017, 0.105, 6)
    jackal_snout = make_cylinder(0.016, 0.030, 0.095, 8)
    brow_torus = make_torus(0.064, 0.007, 5, RADIAL_SEGMENTS)

    falcon_beak = make_cylinder(0.0, 0.022, 0.062, 6)
    solar_disc = make_sphere(0.036, 10, 8)

    baboon_mane = make_cylinder(0.086, 0.080, 0.065, RADIAL_SEGMENTS)
    baboon_muzzle = make_cylinder(0.026, 0.034, 0.055, 8)

    royal_crown = make_cylinder(0.054, 0.070, 0.095, RADIAL_SEGMENTS)
    royal_beard = make_cylinder(0.008, 0.011, 0.048, 6)

    for jar in BURIAL_CANOPIC_JARS:
        jx, jy, jz = jar["pos"]
        base_m = make_transform(jx, jy, jz, 0.0, math.radians(jar["yawDeg"]), 0.0)

        alabaster.add_prim(*lathe_prim, base_m)
        gold.add_prim(*foot_torus, mat_mul(base_m, make_transform(0, 0.024, 0, math.pi / 2, 0, 0)))
        gold.add_prim(*mid_band, mat_mul(base_m, make_transform(0, 0.30, 0)))
        gold.add_prim(*collar1, mat_mul(base_m, make_transform(0, 0.385, 0, math.pi / 2, 0, 0)))
        gold.add_prim(*collar2, mat_mul(base_m, make_transform(0, 0.425, 0, math.pi / 2, 0, 0)))

        for s in (-1.0, 1.0):
            gold.add_prim(
                *lappet_box,
                mat_mul(base_m, make_transform(s * 0.068, 0.475, -0.005, 0.08, 0.0, -s * 0.16)),
            )

        alabaster.add_prim(
            *head_sphere,
            mat_mul(base_m, make_transform(0, 0.495, 0.004, 0, 0, 0, 0.96, 1.08, 1.04)),
        )

        kind = jar["headKind"]
        if kind == "jackal":
            for s in (-1.0, 1.0):
                alabaster.add_prim(
                    *jackal_ear,
                    mat_mul(base_m, make_transform(s * 0.030, 0.595, -0.012, -0.08, 0.0, -s * 0.12)),
                )
            alabaster.add_prim(
                *jackal_snout,
                mat_mul(base_m, make_transform(0, 0.482, 0.072, math.pi * 0.54, 0, 0)),
            )
            gold.add_prim(*brow_torus, mat_mul(base_m, make_transform(0, 0.53, 0.004, math.pi / 2, 0, 0)))
        elif kind == "falcon":
            gold.add_prim(*falcon_beak, mat_mul(base_m, make_transform(0, 0.482, 0.072, math.pi * 0.64, 0, 0)))
            gold.add_prim(*brow_torus, mat_mul(base_m, make_transform(0, 0.53, 0.004, math.pi / 2, 0, 0)))
            gold.add_prim(*solar_disc, mat_mul(base_m, make_transform(0, 0.595, 0)))
        elif kind == "baboon":
            gold.add_prim(*baboon_mane, mat_mul(base_m, make_transform(0, 0.465, 0)))
            alabaster.add_prim(
                *baboon_muzzle,
                mat_mul(base_m, make_transform(0, 0.485, 0.062, math.pi * 0.56, 0, 0)),
            )
        else:
            gold.add_prim(*royal_crown, mat_mul(base_m, make_transform(0, 0.565, 0)))
            gold.add_prim(*royal_beard, mat_mul(base_m, make_transform(0, 0.445, 0.062, 0.25, 0, 0)))

    return alabaster, gold


def write_glb(path, named_meshes):
    bin_chunks = bytearray()
    buffer_views = []
    accessors = []
    meshes = []
    nodes = []

    def append_bytes(data, target):
        while len(bin_chunks) % 4 != 0:
            bin_chunks.append(0)
        offset = len(bin_chunks)
        bin_chunks.extend(data)
        bv_idx = len(buffer_views)
        buffer_views.append(
            {
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(data),
                "target": target,
            }
        )
        return bv_idx

    for name, mb in named_meshes:
        pos_bytes = bytearray()
        min_p = [1e9, 1e9, 1e9]
        max_p = [-1e9, -1e9, -1e9]
        for x, y, z in mb.positions:
            pos_bytes.extend(struct.pack("<fff", x, y, z))
            min_p[0] = min(min_p[0], x)
            min_p[1] = min(min_p[1], y)
            min_p[2] = min(min_p[2], z)
            max_p[0] = max(max_p[0], x)
            max_p[1] = max(max_p[1], y)
            max_p[2] = max(max_p[2], z)

        norm_bytes = bytearray()
        for nx, ny, nz in mb.normals:
            norm_bytes.extend(struct.pack("<fff", nx, ny, nz))

        uv_bytes = bytearray()
        for u, v in mb.uvs:
            uv_bytes.extend(struct.pack("<ff", u, v))

        use_u32 = len(mb.positions) > 65535
        idx_fmt = "<I" if use_u32 else "<H"
        idx_comp = 5125 if use_u32 else 5123
        idx_bytes = bytearray()
        for i in mb.indices:
            idx_bytes.extend(struct.pack(idx_fmt, i))

        bv_pos = append_bytes(pos_bytes, 34962)
        bv_norm = append_bytes(norm_bytes, 34962)
        bv_uv = append_bytes(uv_bytes, 34962)
        bv_idx = append_bytes(idx_bytes, 34963)

        acc_pos = len(accessors)
        accessors.append(
            {
                "bufferView": bv_pos,
                "componentType": 5126,
                "count": len(mb.positions),
                "type": "VEC3",
                "min": min_p,
                "max": max_p,
            }
        )
        acc_norm = len(accessors)
        accessors.append(
            {
                "bufferView": bv_norm,
                "componentType": 5126,
                "count": len(mb.normals),
                "type": "VEC3",
            }
        )
        acc_uv = len(accessors)
        accessors.append(
            {
                "bufferView": bv_uv,
                "componentType": 5126,
                "count": len(mb.uvs),
                "type": "VEC2",
            }
        )
        acc_idx = len(accessors)
        accessors.append(
            {
                "bufferView": bv_idx,
                "componentType": idx_comp,
                "count": len(mb.indices),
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
                            "NORMAL": acc_norm,
                            "TEXCOORD_0": acc_uv,
                        },
                        "indices": acc_idx,
                        "mode": 4,
                    }
                ],
            }
        )
        nodes.append({"name": name, "mesh": mesh_idx})

    while len(bin_chunks) % 4 != 0:
        bin_chunks.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/burial/build_canopic_jars.py"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "buffers": [{"byteLength": len(bin_chunks)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_chunks), 0x004E4942))
        f.write(bin_chunks)


def write_alabaster_webp(path):
    """256x256 warm banded Egyptian calcite/alabaster with subtle horizontal veins."""
    w, h = 256, 256
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        v = y / h
        for x in range(w):
            u = x / w
            # Gentle horizontal mineral banding + organic wave
            wave = (
                0.018 * math.sin(u * 2.0 * math.pi * 2.0 + v * 6.0)
                + 0.009 * math.sin(u * 2.0 * math.pi * 5.0 - v * 11.0)
            )
            band = math.sin((v + wave) * 2.0 * math.pi * 7.0) * 0.5 + 0.5
            fine = math.sin((v * 23.0 + wave * 9.0) * math.pi) * 0.5 + 0.5
            # Warm cream-honey Egyptian alabaster with subtle amber calcite veins
            vein = 0.65 * band + 0.35 * fine
            # Slight antique darkening near foot (v~0) and neck seam (v~1)
            edge = 0.90 + 0.10 * math.sin(v * math.pi)
            r = int(max(0, min(255, (196 + 34 * vein) * edge)))
            g = int(max(0, min(255, (166 + 38 * vein) * edge)))
            b = int(max(0, min(255, (124 + 34 * vein) * edge)))
            px[x, y] = (r, g, b)
    img.save(path, "WEBP", quality=88, method=6)


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    alabaster, gold = build_meshes()
    write_glb(
        GLB_PATH,
        [
            ("burial_canopic_jars_alabaster", alabaster),
            ("burial_canopic_gold_accents", gold),
        ],
    )
    write_alabaster_webp(WEBP_PATH)
    for p in (GLB_PATH, WEBP_PATH):
        print(f"{p}: {os.path.getsize(p)} B  sha256={sha256_file(p)}")
    print(
        f"alabaster verts={len(alabaster.positions)} tris={len(alabaster.indices)//3}, "
        f"gold verts={len(gold.positions)} tris={len(gold.indices)//3}"
    )


if __name__ == "__main__":
    main()
