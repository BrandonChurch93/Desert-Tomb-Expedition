#!/usr/bin/env python3
"""
Round 45B Floor & Sand Builder for Gallery of Kings:
  - floor.glb: 86 x 350 quads = 60,200 tris (down from 91,980 in 44B),
    exact origin/main bounds & TRUE origin/main UV1 orientation (eliminating
    the 90-deg rotated lightmap bright-column bands!), irregular variable-course
    and variable-width softly chipped flagstones matching LOOK (R2 1B).
  - floor_{albedo,normal,orm}.png: exact 2048x1024 (matches placement.json def.maps),
    pixel-aligned to floor.glb's irregular flagstone partition.
  - sand.glb: 72 x 280 quads = 40,320 tris (down from 80,580 in 44B),
    exact origin/main bounds & UV1 orientation, central crack cone + loose
    irregular asymmetric wind-blown side drifts around plinths and walls.
  - sand_{albedo,normal,orm}.png: exact 1024x1024 (matches placement.json def.maps).
"""
import json
import struct
from pathlib import Path
import numpy as np
from PIL import Image

ARCH = Path("public/assets/gallery/architecture")
MAPS = ARCH / "maps"

# ---------------------------------------------------------------------------
# Shared irregular flagstone layout over u in [0, 1) (8.80 m) x v_tile in [0, 1) (13.72 m)
# 9 irregular course boundaries (course lengths 1.12 m .. 1.95 m — NOT uniform!)
# ---------------------------------------------------------------------------
ROW_EDGES = np.array(
    [0.000, 0.082, 0.218, 0.320, 0.440, 0.530, 0.672, 0.778, 0.873, 1.000],
    dtype=np.float32,
)
# Per-course irregular slab X-boundaries in [0, 1] (4 to 6 slabs/course, 1.05..2.35 m wide,
# non-repeating ashlar stagger so ZERO vertical joint lines stack into columns!)
COL_EDGES_BY_ROW = [
    np.array([0.000, 0.165, 0.380, 0.565, 0.785, 1.000], dtype=np.float32),
    np.array([0.000, 0.245, 0.455, 0.695, 0.855, 1.000], dtype=np.float32),
    np.array([0.000, 0.130, 0.310, 0.525, 0.715, 0.880, 1.000], dtype=np.float32),
    np.array([0.000, 0.215, 0.460, 0.640, 0.840, 1.000], dtype=np.float32),
    np.array([0.000, 0.155, 0.355, 0.590, 0.760, 0.915, 1.000], dtype=np.float32),
    np.array([0.000, 0.265, 0.495, 0.735, 1.000], dtype=np.float32),
    np.array([0.000, 0.180, 0.395, 0.575, 0.790, 1.000], dtype=np.float32),
    np.array([0.000, 0.125, 0.335, 0.540, 0.705, 0.865, 1.000], dtype=np.float32),
    np.array([0.000, 0.230, 0.445, 0.665, 0.835, 1.000], dtype=np.float32),
]

FLOOR_W = 8.80
TILE_L = 34.30 / 2.5  # 13.72 m per uv0_v tile


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / np.maximum(e1 - e0, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def hash2(a, b, seed=0.0):
    h = np.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453123
    return h - np.floor(h)


def eval_irregular_slabs(u, v_total):
    """
    Evaluate irregular flagstone slab IDs and physical distances (in metres) to
    nearest horizontal (Z) and vertical (X) joints for arbitrary arrays u in [0,1],
    v_total in [0, 2.5].
    """
    tile_i = np.floor(v_total).astype(np.int32)
    vt = v_total - tile_i
    vt = np.clip(vt, 0.0, 0.999999)
    u_c = np.clip(u, 0.0, 0.999999)

    row_local = np.searchsorted(ROW_EDGES, vt, side="right") - 1
    row_local = np.clip(row_local, 0, len(ROW_EDGES) - 2)
    v0 = ROW_EDGES[row_local]
    v1 = ROW_EDGES[row_local + 1]
    fv = (vt - v0) / np.maximum(v1 - v0, 1e-6)
    dv_m = np.minimum(vt - v0, v1 - vt) * TILE_L

    row_global = tile_i * (len(ROW_EDGES) - 1) + row_local
    near_row_edge = np.where(fv < 0.5, row_global, row_global + 1).astype(np.float32)

    # Per-row variable X slabs
    col_i = np.zeros_like(row_local, dtype=np.int32)
    u0 = np.zeros_like(u_c, dtype=np.float32)
    u1 = np.ones_like(u_c, dtype=np.float32)
    for r in range(len(COL_EDGES_BY_ROW)):
        m = row_local == r
        if not np.any(m):
            continue
        edges = COL_EDGES_BY_ROW[r]
        ci = np.searchsorted(edges, u_c[m], side="right") - 1
        ci = np.clip(ci, 0, len(edges) - 2)
        col_i[m] = ci
        u0[m] = edges[ci]
        u1[m] = edges[ci + 1]

    fu = (u_c - u0) / np.maximum(u1 - u0, 1e-6)
    du_m = np.minimum(u_c - u0, u1 - u_c) * FLOOR_W
    near_col_edge = np.where(fu < 0.5, col_i, col_i + 1).astype(np.float32)

    return col_i.astype(np.float32), row_global.astype(np.float32), fu, fv, du_m, dv_m, near_col_edge, near_row_edge


def compute_smooth_normals(pos, indices):
    tris = indices.reshape(-1, 3)
    p0, p1, p2 = pos[tris[:, 0]], pos[tris[:, 1]], pos[tris[:, 2]]
    fn = np.cross(p1 - p0, p2 - p0)
    nrm = np.zeros_like(pos, dtype=np.float32)
    np.add.at(nrm, tris[:, 0], fn)
    np.add.at(nrm, tris[:, 1], fn)
    np.add.at(nrm, tris[:, 2], fn)
    lens = np.linalg.norm(nrm, axis=1, keepdims=True)
    return np.where(lens > 1e-8, nrm / np.maximum(lens, 1e-8), np.array([0.0, 1.0, 0.0], dtype=np.float32))


def write_glb(path: Path, pos, nrm, uv0, uv1, indices, name="mesh", material_name="mat"):
    pos = np.asarray(pos, dtype=np.float32)
    nrm = np.asarray(nrm, dtype=np.float32)
    uv0 = np.asarray(uv0, dtype=np.float32)
    uv1 = np.asarray(uv1, dtype=np.float32)
    indices = np.asarray(indices, dtype=np.uint32 if len(pos) > 65535 else np.uint16)
    idx_ct = 5125 if indices.dtype == np.uint32 else 5123

    chunks, bvs, accs = [], [], []

    def add_buf(arr, target, comp_type, vtype, with_minmax=False):
        raw = arr.tobytes()
        off = sum(len(c) for c in chunks)
        pad = (4 - (off % 4)) % 4
        if pad:
            chunks.append(b"\x00" * pad)
            off += pad
        chunks.append(raw)
        bv_idx = len(bvs)
        bvs.append({"buffer": 0, "byteOffset": off, "byteLength": len(raw), "target": target})
        a = {"bufferView": bv_idx, "componentType": comp_type, "count": len(arr), "type": vtype}
        if with_minmax:
            a["min"] = [float(x) for x in arr.min(axis=0)]
            a["max"] = [float(x) for x in arr.max(axis=0)]
        accs.append(a)
        return len(accs) - 1

    i_pos = add_buf(pos, 34962, 5126, "VEC3", True)
    i_nrm = add_buf(nrm, 34962, 5126, "VEC3", False)
    i_uv0 = add_buf(uv0, 34962, 5126, "VEC2", False)
    i_uv1 = add_buf(uv1, 34962, 5126, "VEC2", False)
    i_idx = add_buf(indices, 34963, idx_ct, "SCALAR", False)

    bin_blob = b"".join(chunks)
    bpad = (4 - (len(bin_blob) % 4)) % 4
    if bpad:
        bin_blob += b"\x00" * bpad

    gltf = {
        "asset": {"version": "2.0", "generator": "r45b_build.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": name}],
        "materials": [{"name": material_name, "pbrMetallicRoughness": {"metallicFactor": 0.0, "roughnessFactor": 0.88}}],
        "meshes": [{"name": name, "primitives": [{"attributes": {"POSITION": i_pos, "NORMAL": i_nrm, "TEXCOORD_0": i_uv0, "TEXCOORD_1": i_uv1}, "indices": i_idx, "material": 0}]}],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": bvs,
        "accessors": accs,
    }
    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    jpad = (4 - (len(jbytes) % 4)) % 4
    if jpad:
        jbytes += b" " * jpad

    total = 12 + 8 + len(jbytes) + 8 + len(bin_blob)
    out = (
        struct.pack("<III", 0x46546C67, 2, total)
        + struct.pack("<II", len(jbytes), 0x4E4F534A) + jbytes
        + struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob
    )
    path.write_bytes(out)
    print(f"Wrote {path.name}: {len(pos)} verts, {len(indices)//3} tris, {len(out)/1024:.1f} KiB")


def make_grid_indices(nx, nz):
    """Build +Y facing triangle indices for an (nz+1) x (nx+1) grid with X increasing, Z increasing."""
    gx = np.arange(nx, dtype=np.uint32)
    gz = np.arange(nz, dtype=np.uint32)
    GX, GZ = np.meshgrid(gx, gz)
    v00 = GZ * (nx + 1) + GX
    v10 = v00 + 1
    v01 = v00 + (nx + 1)
    v11 = v01 + 1
    # +Y normal: (v00, v01, v11) and (v00, v11, v10) -> cross((0,0,+dz),(+dx,0,+dz)) = (0,+y,0)
    t1 = np.stack([v00, v01, v11], axis=-1)
    t2 = np.stack([v00, v11, v10], axis=-1)
    return np.concatenate([t1.reshape(-1, 3), t2.reshape(-1, 3)], axis=0).reshape(-1)


def build_floor_glb():
    nx, nz = 86, 350  # 60,200 tris, 30,537 verts
    xs = np.linspace(-4.40, 4.40, nx + 1, dtype=np.float32)
    zs = np.linspace(-17.15, 17.15, nz + 1, dtype=np.float32)
    X, Z = np.meshgrid(xs, zs)

    # uv0: u in [0, 1] across X, v in [0, 2.5] along -Z (matches floor_albedo 2048x1024)
    U0 = (X + 4.40) / 8.80
    V0 = (17.15 - Z) / 34.30 * 2.5

    # TRUE origin/main UV1 orientation!
    # (-x,-z) -> (0.998, 0.998), (+x,-z) -> (0.998, 0.002), (+x,+z) -> (0.002, 0.002)
    U1 = 0.002 + 0.996 * (17.15 - Z) / 34.30
    V1 = 0.002 + 0.996 * (4.40 - X) / 8.80

    x = X.reshape(-1)
    z = Z.reshape(-1)
    u = U0.reshape(-1)
    v = V0.reshape(-1)

    col_i, row_i, fu, fv, du_m, dv_m, near_col, near_row = eval_irregular_slabs(u, v)

    h_edge_u = hash2(near_col, row_i, 11.7)
    h_edge_v = hash2(near_row, np.floor(u * 4.5), 23.1)

    # Organic hand-dressed edge wobble
    wobble_u = (
        0.012 * np.sin(z * 3.3 + near_col * 2.3)
        + 0.008 * np.cos(z * 8.7 - x * 4.3)
        + 0.004 * np.sin(z * 17.9 + near_col * 5.1)
    )
    wobble_v = (
        0.012 * np.sin(x * 3.9 + near_row * 2.1)
        + 0.008 * np.cos(x * 9.1 + z * 4.1)
        + 0.004 * np.sin(x * 16.7 - near_row * 4.7)
    )

    du_eff = np.maximum(0.0, du_m + wobble_u)
    dv_eff = np.maximum(0.0, dv_m + wobble_v)

    def edge_profile(d_eff, edge_h, along_coord):
        is_flush = edge_h < 0.35
        is_broken = edge_h > 0.72
        j_half = np.where(is_flush, 0.006, np.where(is_broken, 0.016, 0.011))
        bevel = np.where(is_flush, 0.018, np.where(is_broken, 0.042, 0.030))
        depth = np.where(is_flush, 0.004, np.where(is_broken, 0.017, 0.011))
        t = smoothstep(j_half, j_half + bevel, d_eff)
        drop = depth * (1.0 - t)

        chip_wave = (
            np.sin(along_coord * 2.9 + edge_h * 19.0)
            * np.cos(along_coord * 6.7 - edge_h * 11.3)
            + 0.45 * np.sin(along_coord * 13.7 + edge_h * 7.1)
        )
        chip_spot = np.clip((chip_wave - 0.25) / 0.55, 0.0, 1.0)
        chip_reach = smoothstep(0.085 + 0.065 * chip_spot, 0.010, d_eff)
        chip_amp = np.where(is_broken, 0.014, np.where(is_flush, 0.002, 0.005))
        drop += chip_amp * chip_spot * chip_reach
        return drop, t

    drop_u, t_u = edge_profile(du_eff, h_edge_u, z)
    drop_v, t_v = edge_profile(dv_eff, h_edge_v, x)
    edge_drop = np.maximum(drop_u, drop_v)
    t_flat = np.minimum(t_u, t_v)

    y = -edge_drop
    h1 = hash2(col_i, row_i, 3.1)
    h2 = hash2(col_i, row_i, 7.7)
    h3 = hash2(col_i, row_i, 15.3)
    settle = (h1 - 0.5) * 0.010
    tilt = ((h2 - 0.5) * (fu - 0.5) + (h3 - 0.5) * (fv - 0.5)) * 0.009
    y += (settle + tilt) * t_flat

    # Softly chipped corners at ~45% of junctions
    corner_d = np.hypot(du_m, dv_m)
    has_chip = (h1 > 0.55).astype(np.float32)
    chip_r = 0.14 + 0.10 * h2
    c_mask = smoothstep(chip_r, 0.015, corner_d)
    c_jagged = 0.55 + 0.45 * np.sin(x * 15.3 + z * 18.7) * np.cos(x * 24.1 - z * 12.3)
    y -= 0.016 * has_chip * c_mask * c_jagged

    # Gentle centre-aisle foot wear
    aisle_wear = np.exp(-((x / 1.50) ** 2))
    y += (-0.0035 * aisle_wear + 0.0015 * np.sin(x * 2.1 + z * 1.7) * np.cos(x * 3.9 - z * 2.5)) * t_flat

    pos = np.stack([x, np.clip(y, -0.028, 0.008), z], axis=-1).astype(np.float32)
    uv0 = np.stack([u, v], axis=-1).astype(np.float32)
    uv1 = np.stack([U1.reshape(-1), V1.reshape(-1)], axis=-1).astype(np.float32)
    indices = make_grid_indices(nx, nz)
    nrm = compute_smooth_normals(pos, indices)
    write_glb(ARCH / "floor.glb", pos, nrm, uv0, uv1, indices, name="floor", material_name="floor_mat")


def build_sand_glb():
    nx, nz = 72, 280  # 40,320 tris, 20,513 verts
    xs = np.linspace(-4.40, 4.40, nx + 1, dtype=np.float32)
    zs = np.linspace(-17.15, 17.15, nz + 1, dtype=np.float32)
    X, Z = np.meshgrid(xs, zs)

    U0 = (X + 4.40) / 8.80 * 4.0
    V0 = (17.15 - Z) / 34.30 * 14.0
    # Match origin/main sand.glb UV1: (-x,-z)->(0,0), (+x,-z)->(1,0), (+x,+z)->(1,1)
    U1 = (X + 4.40) / 8.80
    V1 = (Z + 17.15) / 34.30

    x = X.reshape(-1)
    z = Z.reshape(-1)
    abs_x = np.abs(x)

    # Central crack sand cone at (0.0, +2.35) matching world/layout.json [0, -3.4, -85.0]
    r_cone = np.hypot(x, z - 2.35)
    cone_y = -0.036 + 0.236 * np.exp(-((r_cone / 0.58) ** 1.65))
    cone_skirt = 0.028 * np.exp(-((r_cone / 1.25) ** 2))
    y_base = np.where(r_cone < 1.85, np.maximum(-0.036, cone_y + cone_skirt), -0.036)

    # Irregular meandering side sand drifts spilling visibly & organically onto outer flagstones
    # (matching LOOK R2 1B: clear soft golden drifts hugging plinths/walls and spilling into aisle edges!)
    side_sign = np.where(x >= 0.0, 1.0, -1.0)
    skirt_edge = (
        1.68
        + 0.34 * np.sin(z * 0.41 + side_sign * 1.6)
        + 0.24 * np.cos(z * 0.89 - side_sign * 0.9)
        + 0.16 * np.sin(z * 1.63 + side_sign * 2.7)
        + 0.09 * np.cos(z * 2.77 + side_sign * 0.5)
    )
    skirt_t = smoothstep(skirt_edge - 0.28, skirt_edge + 1.45, abs_x)
    swell = (
        0.032 * np.sin(z * 0.59 + x * 1.12) * np.cos(x * 0.83 - z * 0.39)
        + 0.016 * np.sin(z * 1.37 - x * 2.01)
        + 0.008 * np.cos(z * 2.71 + x * 3.05)
    )
    side_skirt = 0.215 * (skirt_t ** 1.25) + swell * skirt_t

    # Loose asymmetric wind-blown drifts hugging each plinth base & spilling unevenly into aisle
    plinth_zs = [11.95 - k * 3.50 for k in range(8)]
    drift = np.zeros_like(y_base)
    for k, pz in enumerate(plinth_zs):
        for s_idx, side in enumerate((-1.0, 1.0)):
            h_a = float(hash2(np.array(k, dtype=np.float32), np.array(s_idx, dtype=np.float32), 4.1))
            h_b = float(hash2(np.array(k, dtype=np.float32), np.array(s_idx, dtype=np.float32), 9.3))
            h_c = float(hash2(np.array(k, dtype=np.float32), np.array(s_idx, dtype=np.float32), 17.7))

            cx = side * (2.52 + 0.36 * (h_a - 0.5))
            cz = pz + 0.55 * (h_b - 0.5)
            rx = 0.72 + 0.40 * h_c
            rz = 0.98 + 0.58 * h_a
            skew = (z - cz) * (0.22 * (h_b - 0.5))
            r2 = ((x - cx + skew) / rx) ** 2 + ((z - cz) / rz) ** 2
            lobe_h = 0.135 + 0.125 * h_c
            mound = lobe_h * np.exp(-0.82 * r2) * (0.86 + 0.14 * np.sin(z * 1.8 + x * 2.2 + h_a * 6.0))
            drift = np.maximum(drift, mound)

            tx = side * (2.02 + 0.28 * h_b)
            tz = pz + (1.05 if h_c > 0.5 else -1.05) * (0.72 + 0.42 * h_a)
            tr2 = ((x - tx) / (0.58 + 0.26 * h_a)) ** 2 + ((z - tz) / (0.68 + 0.30 * h_b)) ** 2
            tongue = (0.088 + 0.062 * h_b) * np.exp(-1.02 * tr2)
            drift = np.maximum(drift, tongue)

    aisle_mask = smoothstep(1.22, 1.92, abs_x)
    added = np.maximum(side_skirt, drift) * aisle_mask
    y_new = np.maximum(y_base, -0.028 + added)

    pos = np.stack([x, np.clip(y_new, -0.040, 0.34), z], axis=-1).astype(np.float32)
    uv0 = np.stack([U0.reshape(-1), V0.reshape(-1)], axis=-1).astype(np.float32)
    uv1 = np.stack([U1.reshape(-1), V1.reshape(-1)], axis=-1).astype(np.float32)
    indices = make_grid_indices(nx, nz)
    nrm = compute_smooth_normals(pos, indices)
    write_glb(ARCH / "sand.glb", pos, nrm, uv0, uv1, indices, name="sand", material_name="sand_mat")


def fbm2(h, w, freqs, seed=0):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), dtype=np.float32)
    amp_sum = 0.0
    for f, amp in freqs:
        gh = max(2, int(round(f)))
        gw = max(2, int(round(f * w / max(h, 1))))
        g = rng.random((gh, gw), dtype=np.float32)
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC)
        out += (np.asarray(im, dtype=np.float32) / 255.0) * amp
        amp_sum += amp
    return out / max(amp_sum, 1e-6)


def height_to_normal(height, strength=3.0):
    h = height.astype(np.float32)
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5
    nx, ny, nz = -dx * strength, -dy * strength, np.ones_like(h)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    r = np.clip((nx * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    g = np.clip((ny * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    b = np.clip((nz * inv * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    return np.stack([r, g, b], axis=-1)


def save_rgb(path: Path, arr):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGB").save(path, optimize=True)
    print(f"Wrote {path.name}: {arr.shape[1]}x{arr.shape[0]}, {path.stat().st_size/1024:.1f} KiB")


def build_floor_maps():
    # EXACT placement.json def.maps size: [2048, 1024] (W=2048, H=1024)!
    W, H = 2048, 1024
    u = np.linspace(0.0, 1.0, W, endpoint=False, dtype=np.float32)[None, :]
    v = np.linspace(0.0, 1.0, H, endpoint=False, dtype=np.float32)[:, None]
    U, V = np.broadcast_to(u, (H, W)), np.broadcast_to(v, (H, W))

    col_i, row_i, fu, fv, du_m, dv_m, near_col, near_row = eval_irregular_slabs(U, V)

    # Organic joint wobble matching floor.glb
    n_coarse = fbm2(H, W, [(6, 0.5), (14, 0.3), (32, 0.2)], seed=4501)
    n_fine = fbm2(H, W, [(24, 0.45), (64, 0.35), (140, 0.20)], seed=4502)
    n_grain = fbm2(H, W, [(96, 0.5), (220, 0.35), (420, 0.15)], seed=4503)

    wob = (n_coarse - 0.5) * 0.036 + (n_fine - 0.5) * 0.014
    du_eff = np.maximum(0.0, du_m + wob)
    dv_eff = np.maximum(0.0, dv_m + np.roll(wob, 97, axis=1))

    h_u = hash2(near_col, row_i, 11.7)
    h_v = hash2(near_row, np.floor(U * 4.5), 23.1)

    def map_edge(d_eff, eh):
        is_flush = eh < 0.35
        is_broken = eh > 0.72
        # Crisp thin dark crevice (4-10 mm) + soft weathered bevel (16-36 mm) — NO thick dark bars!
        j_half = np.where(is_flush, 0.004, np.where(is_broken, 0.010, 0.007))
        bevel = np.where(is_flush, 0.016, np.where(is_broken, 0.036, 0.024))
        depth = np.where(is_flush, 0.42, np.where(is_broken, 0.95, 0.72))
        t_crevice = smoothstep(j_half * 0.5, j_half * 1.4, d_eff)
        t_bevel = smoothstep(j_half, j_half + bevel, d_eff)
        crevice = depth * (1.0 - t_crevice)
        slope = depth * (1.0 - t_bevel)
        return crevice, slope, t_bevel

    cu, su, tu = map_edge(du_eff, h_u)
    cv, sv, tv = map_edge(dv_eff, h_v)
    crevice = np.maximum(cu, cv)
    groove = np.maximum(su, sv)
    t_flat = np.minimum(tu, tv)

    # Softly chipped corners & edge notches
    corner_d = np.hypot(du_m, dv_m)
    h_slab = hash2(col_i, row_i, 3.1)
    h_tone = hash2(col_i, row_i, 9.7)
    h_warm = hash2(col_i, row_i, 19.3)
    c_chip = (h_slab > 0.50).astype(np.float32) * smoothstep(0.16, 0.02, corner_d) * (0.55 + 0.45 * n_fine)
    groove = np.clip(groove + 0.38 * c_chip, 0.0, 1.0)

    # Fine mineral speckles & weathered sandstone surface pits matching LOOK R2 1B
    n_speck = fbm2(H, W, [(160, 0.5), (340, 0.35), (600, 0.15)], seed=4504)
    pits = smoothstep(0.76, 0.92, n_speck) * (0.4 + 0.6 * n_fine)

    # Warm pale weathered buff-limestone/sandstone base matching LOOK (NO bright column bands!)
    base_r = 176.0 + (h_tone - 0.5) * 28.0 + (h_warm - 0.5) * 10.0 + (n_coarse - 0.5) * 24.0 + (n_fine - 0.5) * 18.0 + (n_grain - 0.5) * 18.0 - pits * 24.0
    base_g = 144.0 + (h_tone - 0.5) * 23.0 + (h_warm - 0.5) * 5.0 + (n_coarse - 0.5) * 20.0 + (n_fine - 0.5) * 15.0 + (n_grain - 0.5) * 15.0 - pits * 20.0
    base_b = 102.0 + (h_tone - 0.5) * 16.0 - (h_warm - 0.5) * 5.0 + (n_coarse - 0.5) * 14.0 + (n_fine - 0.5) * 11.0 + (n_grain - 0.5) * 11.0 - pits * 15.0

    # Pale worn stone highlight right on softly chipped arris shoulders
    arris_lip = smoothstep(0.10, 0.45, groove) * (1.0 - smoothstep(0.45, 0.85, groove)) * (0.5 + 0.5 * n_fine)
    base_r += arris_lip * 14.0
    base_g += arris_lip * 12.0
    base_b += arris_lip * 9.0

    # Warm pale sand tucked softly into wider joints & chipped corners; crisp thin dark shadow line in deepest seam
    sand_in_joint = smoothstep(0.22, 0.78, groove) * (0.45 + 0.55 * n_fine)
    dark_line = smoothstep(0.25, 0.85, crevice) * (1.0 - 0.35 * sand_in_joint)

    r = base_r * (1.0 - 0.42 * sand_in_joint) + 188.0 * 0.42 * sand_in_joint
    g = base_g * (1.0 - 0.42 * sand_in_joint) + 154.0 * 0.42 * sand_in_joint
    b = base_b * (1.0 - 0.42 * sand_in_joint) + 104.0 * 0.42 * sand_in_joint

    r *= (1.0 - 0.56 * dark_line)
    g *= (1.0 - 0.58 * dark_line)
    b *= (1.0 - 0.60 * dark_line)

    # Subtle weathered sand-dust patina across slab faces
    dust_veil = smoothstep(0.48, 0.86, n_coarse) * 0.16 * t_flat
    r = r * (1.0 - dust_veil) + 186.0 * dust_veil
    g = g * (1.0 - dust_veil) + 152.0 * dust_veil
    b = b * (1.0 - dust_veil) + 104.0 * dust_veil

    albedo = np.stack([r, g, b], axis=-1)
    save_rgb(MAPS / "floor_albedo.png", albedo)

    # Height -> normal map (crisp stone grain + worn bevels + fine pits)
    h_map = (1.0 - 0.55 * groove - 0.35 * crevice) + (n_coarse - 0.5) * 0.12 + (n_fine - 0.5) * 0.11 + (n_grain - 0.5) * 0.09 - pits * 0.10
    save_rgb(MAPS / "floor_normal.png", height_to_normal(h_map, strength=5.8))

    # ORM: AO in R, matte-honed weathered stone Roughness in G (188..224 flats, 236..250 sandy joints), Metallic=0 in B
    ao = np.clip((1.0 - 0.38 * dark_line - 0.14 * groove) * (0.90 + 0.10 * n_fine) * 255.0, 105, 255)
    rough = np.clip(196.0 + (n_coarse - 0.5) * 26.0 + (n_grain - 0.5) * 18.0 + 42.0 * groove, 174, 250)
    metal = np.zeros_like(ao)
    save_rgb(MAPS / "floor_orm.png", np.stack([ao, rough, metal], axis=-1))


def build_sand_maps():
    # EXACT placement.json def.maps size: [1024, 1024]
    W, H = 1024, 1024
    n_broad = fbm2(H, W, [(4, 0.55), (9, 0.30), (20, 0.15)], seed=4511)
    n_mid = fbm2(H, W, [(16, 0.45), (36, 0.35), (72, 0.20)], seed=4512)
    n_grain = fbm2(H, W, [(110, 0.5), (240, 0.35), (420, 0.15)], seed=4513)

    # Soft non-repeating organic wind swells (ZERO equal parallel grooves!)
    v = np.linspace(0.0, 2.0 * np.pi, H, endpoint=False, dtype=np.float32)[:, None]
    u = np.linspace(0.0, 2.0 * np.pi, W, endpoint=False, dtype=np.float32)[None, :]
    warp = (n_broad - 0.5) * 2.4 + (n_mid - 0.5) * 0.9
    soft_swell = 0.5 + 0.5 * np.sin(v * 3.0 + u * 1.0 + warp) * np.cos(u * 2.0 - v * 1.0 + warp * 0.7)

    h_map = 0.42 * n_broad + 0.24 * soft_swell + 0.20 * n_mid + 0.14 * n_grain

    r = 186.0 + (n_broad - 0.5) * 22.0 + (soft_swell - 0.5) * 12.0 + (n_grain - 0.5) * 18.0
    g = 148.0 + (n_broad - 0.5) * 18.0 + (soft_swell - 0.5) * 10.0 + (n_grain - 0.5) * 14.0
    b = 94.0 + (n_broad - 0.5) * 12.0 + (soft_swell - 0.5) * 7.0 + (n_grain - 0.5) * 10.0
    save_rgb(MAPS / "sand_albedo.png", np.stack([r, g, b], axis=-1))
    save_rgb(MAPS / "sand_normal.png", height_to_normal(h_map, strength=3.4))

    ao = np.clip((0.86 + 0.14 * h_map) * 255.0, 195, 255)
    rough = np.clip(236.0 + (n_grain - 0.5) * 16.0, 224, 250)
    metal = np.zeros_like(ao)
    save_rgb(MAPS / "sand_orm.png", np.stack([ao, rough, metal], axis=-1))


if __name__ == "__main__":
    build_floor_glb()
    build_sand_glb()
    build_floor_maps()
    build_sand_maps()
