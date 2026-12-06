#!/usr/bin/env python3
"""
Round 44B geometry builder for Gallery of Kings:
  1. beam.glb     - Carved architectural stone beam (stepped soffit recess + carved
                    stepped inner architrave/cornice + subtle transverse stone joints)
                    WITHOUT large repeated rectangular coffer/panel box outlines.
                    Preserves exact outer bounds & verified uv1 orientation.
  2. floor.glb    - Refined 91,980-tri flagstone mesh (preserves exact topology, uv0, uv1):
                    * Flatter broad slab faces (no uniform molded-paving rolls!)
                    * Varied per-edge relief: ~35% nearly flush hairline seams,
                      ~40% hand-hewn worn edges with crisp upper arris,
                      ~25% locally chipped/broken edge pockets where compact sand collects
                    * Subtle natural slab settle/tilt + gentle aisle foot-wear dish
                    * ZERO straight incisions across slab tops!
  3. sand.glb     - Loose irregular wind-blown sand skirts & asymmetric drifts around
                    the plinths and walls (rebuilt from clean origin/main base so ZERO
                    regular parallel corduroy grooves remain). Preserves exact uv0 & uv1.
  4. end_wall.glb - Adds ONE visual stone threshold sill across the verified unfloored
                    gallery-burial gap: x in [-1.10, +1.10], y_local = 0.000 (world -3.500),
                    z_local in [-0.498, -0.002] (world [-104.998, -104.502]), with front/back
                    depth skirts down to y_local = -0.045 so zero pinhole leak and ZERO
                    coincident top faces with floor.glb (z >= -104.500) or
                    burial_chamber.glb (z <= -105.000). No change to doorway or physics.
"""
import json
import struct
import subprocess
from pathlib import Path
import numpy as np

ARCH = Path("public/assets/gallery/architecture")


def read_glb_bytes(data: bytes):
    jlen = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20 : 20 + jlen].decode("utf-8"))
    blen = struct.unpack_from("<I", data, 20 + jlen)[0]
    buf = data[20 + jlen + 8 : 20 + jlen + 8 + blen]

    def acc(idx):
        a = gltf["accessors"][idx]
        bv = gltf["bufferViews"][a["bufferView"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        ct = {5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a["componentType"]]
        cnt = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        arr = np.frombuffer(buf, dtype=ct, count=a["count"] * cnt, offset=off)
        return arr.reshape(-1, cnt).copy() if cnt > 1 else arr.copy()

    pr = gltf["meshes"][0]["primitives"][0]
    attrs = {k: acc(v) for k, v in pr["attributes"].items()}
    indices = acc(pr["indices"])
    return gltf, attrs, indices


def read_glb(path: Path):
    return read_glb_bytes(path.read_bytes())


def write_glb(path: Path, pos, nrm, uv0, uv1, indices, name="mesh", material_name="mat"):
    pos = np.asarray(pos, dtype=np.float32)
    nrm = np.asarray(nrm, dtype=np.float32)
    uv0 = np.asarray(uv0, dtype=np.float32)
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
        acc = {
            "bufferView": bv_idx,
            "componentType": comp_type,
            "count": len(arr),
            "type": vtype,
        }
        if with_minmax:
            acc["min"] = [float(x) for x in arr.min(axis=0)]
            acc["max"] = [float(x) for x in arr.max(axis=0)]
        acc_idx = len(accs)
        accs.append(acc)
        return acc_idx

    i_pos = add_buf(pos, 34962, 5126, "VEC3", True)
    i_nrm = add_buf(nrm, 34962, 5126, "VEC3", False)
    i_uv0 = add_buf(uv0, 34962, 5126, "VEC2", False)
    prim_attrs = {"POSITION": i_pos, "NORMAL": i_nrm, "TEXCOORD_0": i_uv0}
    if uv1 is not None:
        uv1 = np.asarray(uv1, dtype=np.float32)
        prim_attrs["TEXCOORD_1"] = add_buf(uv1, 34962, 5126, "VEC2", False)
    i_idx = add_buf(indices, 34963, idx_ct, "SCALAR", False)

    bin_blob = b"".join(chunks)
    bpad = (4 - (len(bin_blob) % 4)) % 4
    if bpad:
        bin_blob += b"\x00" * bpad

    gltf = {
        "asset": {"version": "2.0", "generator": "r44b_geom.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": name}],
        "materials": [{"name": material_name, "pbrMetallicRoughness": {"metallicFactor": 0.0, "roughnessFactor": 0.88}}],
        "meshes": [{"name": name, "primitives": [{"attributes": prim_attrs, "indices": i_idx, "material": 0}]}],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": bvs,
        "accessors": accs,
    }
    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    jpad = (4 - (len(jbytes) % 4)) % 4
    if jpad:
        jbytes += b" " * jpad

    total = 12 + 8 + len(jbytes) + 8 + len(bin_blob)
    hdr = struct.pack("<III", 0x46546C67, 2, total)
    c0 = struct.pack("<II", len(jbytes), 0x4E4F534A) + jbytes
    c1 = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob
    path.write_bytes(hdr + c0 + c1)
    print(f"Wrote {path.name}: {len(pos)} verts, {len(indices)//3} tris, {path.stat().st_size/1024:.1f} KiB")


def compute_smooth_normals(pos, indices):
    tris = indices.reshape(-1, 3)
    p0 = pos[tris[:, 0]]
    p1 = pos[tris[:, 1]]
    p2 = pos[tris[:, 2]]
    fn = np.cross(p1 - p0, p2 - p0)
    nrm = np.zeros_like(pos, dtype=np.float32)
    np.add.at(nrm, tris[:, 0], fn)
    np.add.at(nrm, tris[:, 1], fn)
    np.add.at(nrm, tris[:, 2], fn)
    lens = np.linalg.norm(nrm, axis=1, keepdims=True)
    return np.where(lens > 1e-8, nrm / np.maximum(lens, 1e-8), np.array([0.0, 1.0, 0.0], dtype=np.float32))


def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / np.maximum(edge1 - edge0, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def hash2(a, b, seed=0.0):
    h = np.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453123
    return h - np.floor(h)


def build_beam():
    """
    Carved stone architrave beam WITHOUT large repeated coffer/panel box outlines:
      - Soffit (-Y): continuous stepped stone recess along Z (outer border mouldings
        framing a gentle +0.024 m recessed stone soffit channel) + subtle hand-hewn
        transverse lintel stone joints above pillars (no repeated square coffer frames!).
      - Inner face (+X): carved stepped architrave profile (projecting lower fascia,
        recessed continuous stone frieze with subtle stone block joints, upper cornice lip)
        WITHOUT repeated rectangular bay box outlines.
    """
    verts_p, verts_n, verts_u0, verts_u1, tris_all = [], [], [], [], []
    v_off = 0

    def add_grid(X, Y, Z, U0, V0, flip=False):
        nonlocal v_off
        ny, nx = X.shape
        P = np.stack([X, Y, Z], axis=-1).reshape(-1, 3).astype(np.float32)
        U0_arr = np.stack([U0, V0], axis=-1).reshape(-1, 2).astype(np.float32)
        u1 = 0.002 + 0.996 * np.clip((17.15 - Z) / 34.30, 0.0, 1.0)
        v1 = 0.998 - 0.996 * np.clip(Y / 1.00, 0.0, 1.0)
        U1_arr = np.stack([u1, v1], axis=-1).reshape(-1, 2).astype(np.float32)

        idx = []
        for j in range(ny - 1):
            for i in range(nx - 1):
                a = j * nx + i
                b = a + 1
                c = a + nx
                d = c + 1
                if not flip:
                    idx.extend([a, c, b, b, c, d])
                else:
                    idx.extend([a, b, c, b, d, c])
        idx_arr = np.array(idx, dtype=np.uint32)
        N = compute_smooth_normals(P, idx_arr)
        verts_p.append(P)
        verts_n.append(N)
        verts_u0.append(U0_arr)
        verts_u1.append(U1_arr)
        tris_all.append(idx_arr + v_off)
        v_off += len(P)

    # 1. SOFFIT (bottom face, normal -Y): continuous stepped stone carving, no repeated boxes
    nx_s, nz_s = 21, 129
    xs = np.linspace(-1.20, 1.20, nx_s)
    zs = np.linspace(-17.15, 17.15, nz_s)
    Xs, Zs = np.meshgrid(xs, zs)
    dx = np.abs(Xs)
    # Continuous stepped stone recess running the length of the beam
    step1 = smoothstep(0.96, 0.80, dx)
    step2 = smoothstep(0.66, 0.52, dx)
    Ys = 0.016 * step1 + 0.012 * step2
    # Subtle carved transverse stone lintel joint grooves above pillars (every 3.50 m)
    rib_phase = np.abs(((Zs - 13.50 + 1.75) % 3.50) - 1.75)
    Ys += 0.007 * np.exp(-((rib_phase / 0.040) ** 2))
    # Subtle hand-chiseled masonry stone undulation
    Ys += 0.003 * np.sin(Zs * 1.7 + Xs * 2.1) * np.cos(Xs * 3.9 - Zs * 0.6)
    Ys = np.clip(Ys, 0.0, 0.05)

    U0_s = (Zs + 17.15) / 3.50
    V0_s = 0.02 + 0.46 * ((Xs + 1.20) / 2.40)
    add_grid(Xs, Ys, Zs, U0_s, V0_s, flip=True)

    # 2. INNER BEAM FACE (+X): carved stepped architrave & cornice, no repeated panel boxes
    ny_i, nz_i = 15, 129
    yi = np.linspace(0.0, 1.00, ny_i)
    zi = np.linspace(-17.15, 17.15, nz_i)
    Yi, Zi = np.meshgrid(yi, zi)
    Xi = np.full_like(Yi, 1.20)

    lower_lip = smoothstep(0.16, 0.10, Yi)
    upper_lip = smoothstep(0.78, 0.85, Yi)
    recess = 1.0 - np.maximum(lower_lip, upper_lip)
    Xi -= 0.044 * recess
    # Subtle carved stepped shadow reveal moulding just below cornice & above fascia
    reveal = np.exp(-(((Yi - 0.76) / 0.03) ** 2)) + np.exp(-(((Yi - 0.18) / 0.03) ** 2))
    Xi -= 0.010 * reveal
    # Subtle masonry stone block joints every 1.75 m
    joint_p = np.abs(((Zi - 13.50 + 0.875) % 1.75) - 0.875)
    Xi -= 0.007 * np.exp(-((joint_p / 0.032) ** 2))
    # Subtle hand-hewn stone relief
    Xi += 0.0025 * np.sin(Zi * 1.9 + Yi * 4.5) * np.cos(Yi * 7.2 - Zi * 0.8)
    Xi = np.clip(Xi, 1.12, 1.20)

    U0_i = (Zi + 17.15) / 3.50
    V0_i = 0.52 + 0.46 * Yi
    add_grid(Xi, Yi, Zi, U0_i, V0_i, flip=True)

    # 3. TOP & OUTER BACK CAPS
    Xt, Zt = np.meshgrid(np.array([-1.20, 1.20]), np.array([-17.15, 17.15]))
    add_grid(Xt, np.ones_like(Xt), Zt, (Zt + 17.15) / 3.50, np.full_like(Xt, 0.98), flip=False)
    Yb, Zb = np.meshgrid(np.array([0.0, 1.00]), np.array([-17.15, 17.15]))
    add_grid(np.full_like(Yb, -1.20), Yb, Zb, (Zb + 17.15) / 3.50, 0.52 + 0.46 * Yb, flip=False)

    pos = np.concatenate(verts_p, axis=0)
    nrm = np.concatenate(verts_n, axis=0)
    uv0 = np.concatenate(verts_u0, axis=0)
    uv1 = np.concatenate(verts_u1, axis=0)
    idx = np.concatenate(tris_all, axis=0)
    write_glb(ARCH / "beam.glb", pos, nrm, uv0, uv1, idx, name="beam", material_name="beam_mat")


def build_floor():
    """
    Round 44B flagstone geometry on the exact 91,980-tri floor.glb topology (preserving uv0 & uv1):
      - Flatter broad stone faces (NO broad uniform molded-paving rolls!)
      - Per-edge varied relief:
          * ~35% nearly flush hairline seams (narrow 8-12 mm joint, 3-6 mm drop)
          * ~40% hand-hewn worn edges (14-22 mm joint, crisp 25-36 mm arris, 9-15 mm drop)
          * ~25% locally chipped/broken edge pockets (organic jagged notches dropping 16-24 mm)
      - Subtle natural slab-to-slab settle & slight planar tilt (+-6 mm)
      - Gentle centre-aisle foot wear depression (-4 mm)
      - ZERO straight incisions across slab tops!
    """
    _, attrs, indices = read_glb(ARCH / "floor.glb")
    pos = attrs["POSITION"].copy()
    uv0 = attrs["TEXCOORD_0"]
    uv1 = attrs["TEXCOORD_1"]

    x = pos[:, 0]
    z = pos[:, 2]
    u = uv0[:, 0]  # 0..1 across X (8.80 m)
    v = uv0[:, 1]  # 0..2.5 along Z (34.30 m)

    # Slab grid matching floor_albedo.png (5 cols across X, 9 rows per uv0_v -> 1.52 m course length like LOOK!)
    n_cols = 5.0
    n_rows_per_v = 9.0  # 2.5 * 9 = 22.5 courses (1.524 m each, matching LOOK foreground slabs!)
    row_f = v * n_rows_per_v
    row_i = np.floor(row_f)
    row_hash = hash2(row_i, np.zeros_like(row_i), 1.3)
    stagger = 0.5 * (row_i % 2) + 0.18 * (row_hash - 0.5)
    col_f = u * n_cols + stagger
    col_i = np.floor(col_f)

    fu = col_f - col_i
    fv = row_f - row_i

    slab_w = 8.80 / n_cols                # 1.760 m
    slab_l = 34.30 / (2.5 * n_rows_per_v)  # 1.524 m
    du_m = np.minimum(fu, 1.0 - fu) * slab_w
    dv_m = np.minimum(fv, 1.0 - fv) * slab_l

    # Identify WHICH specific horizontal or vertical edge is nearest so adjacent slabs share edge style!
    near_col_edge = np.where(fu < 0.5, col_i, col_i + 1.0)
    near_row_edge = np.where(fv < 0.5, row_i, row_i + 1.0)

    # Edge-style hash for horizontal (Z) joints and vertical (X) joints independently
    h_edge_u = hash2(near_col_edge, row_i, 11.7)
    h_edge_v = hash2(near_row_edge, np.floor((u * n_cols + stagger) * 0.5), 23.1)

    # Multi-frequency organic wobble along each joint (real irregular hand-dressed junctions!)
    wobble_u = (
        0.011 * np.sin(z * 3.7 + near_col_edge * 2.1)
        + 0.007 * np.cos(z * 9.3 - x * 4.7)
        + 0.004 * np.sin(z * 19.1 + near_col_edge * 5.7)
    )
    wobble_v = (
        0.011 * np.sin(x * 4.1 + near_row_edge * 1.9)
        + 0.007 * np.cos(x * 9.7 + z * 4.3)
        + 0.004 * np.sin(x * 18.3 - near_row_edge * 4.3)
    )

    du_eff = np.maximum(0.0, du_m + wobble_u)
    dv_eff = np.maximum(0.0, dv_m + wobble_v)

    def edge_profile(d_eff, edge_h, along_coord):
        # 30% nearly flush (depth 4-6 mm, tight 12 mm arris),
        # 40% hand-hewn worn (depth 12-17 mm, crisp 26 mm arris),
        # 30% locally chipped/broken (deep 18-26 mm pockets along irregular segments)
        is_flush = edge_h < 0.30
        is_broken = edge_h > 0.70

        j_half = np.where(is_flush, 0.006, np.where(is_broken, 0.016, 0.012))
        bevel = np.where(is_flush, 0.013, np.where(is_broken, 0.032, 0.024))
        depth = np.where(is_flush, 0.005, np.where(is_broken, 0.020, 0.013))

        # Crisp flat-topped slab shoulder (plateau stays FLAT right up to bevel edge!)
        t = smoothstep(j_half, j_half + bevel, d_eff)
        drop = depth * (1.0 - t)

        # Localized jagged chips/breaks along broken edges & occasional worn edges
        chip_wave = (
            np.sin(along_coord * 3.1 + edge_h * 19.0)
            * np.cos(along_coord * 7.3 - edge_h * 11.3)
            + 0.45 * np.sin(along_coord * 14.3 + edge_h * 7.1)
        )
        chip_spot = np.clip((chip_wave - 0.25) / 0.55, 0.0, 1.0)
        chip_w = 0.075 + 0.065 * chip_spot
        chip_reach = smoothstep(chip_w, 0.010, d_eff)
        chip_amp = np.where(is_broken, 0.016, np.where(is_flush, 0.002, 0.006))
        drop += chip_amp * chip_spot * chip_reach
        return drop, t

    drop_u, t_u = edge_profile(du_eff, h_edge_u, z)
    drop_v, t_v = edge_profile(dv_eff, h_edge_v, x)
    edge_drop = np.maximum(drop_u, drop_v)
    t_flat = np.minimum(t_u, t_v)

    # Start from flat stone surface y = 0 and carve only the varied joints & local chips
    y = -edge_drop

    # Subtle per-slab natural settle & slight planar tilt (flat broad faces, slight ancient settle)
    h1 = hash2(col_i, row_i, 3.1)
    h2 = hash2(col_i, row_i, 7.7)
    h3 = hash2(col_i, row_i, 15.3)
    settle = (h1 - 0.5) * 0.013
    tilt = ((h2 - 0.5) * (fu - 0.5) + (h3 - 0.5) * (fv - 0.5)) * 0.011
    y += (settle + tilt) * t_flat

    # Real chipped slab corners at ~45% of T-junctions (irregular broken notches!)
    corner_d = np.hypot(du_m, dv_m)
    has_chip = (h1 > 0.55).astype(np.float32)
    chip_r = 0.13 + 0.09 * h2
    c_mask = smoothstep(chip_r, 0.012, corner_d)
    c_jagged = 0.55 + 0.45 * np.sin(x * 16.3 + z * 19.7) * np.cos(x * 27.1 - z * 13.3)
    y -= 0.020 * has_chip * c_mask * c_jagged

    # Subtle broad foot-wear polish along centre aisle + very gentle stone face variation
    aisle_wear = np.exp(-((x / 1.45) ** 2))
    y += (-0.004 * aisle_wear + 0.0018 * np.sin(x * 2.3 + z * 1.9) * np.cos(x * 4.1 - z * 2.7)) * t_flat

    pos[:, 1] = np.clip(y, -0.032, 0.010).astype(np.float32)
    nrm = compute_smooth_normals(pos, indices)
    write_glb(ARCH / "floor.glb", pos, nrm, uv0, uv1, indices, name="floor", material_name="floor_mat")


def build_sand():
    """
    Round 44B sand.glb: rebuilt cleanly on the high-res 80,580-tri sand mesh from
    commit 66d24a74 (preserving exact topology, uv0, uv1, and central crack cone)
    with LOOSE IRREGULAR WIND-BLOWN SAND SKIRTS around the plinths and walls
    (NO regular parallel sinusoidal grooves!).
    """
    base_bytes = subprocess.check_output(
        ["git", "show", "66d24a74:public/assets/gallery/architecture/sand.glb"]
    )
    _, attrs, indices = read_glb_bytes(base_bytes)
    pos = attrs["POSITION"].copy()
    uv0 = attrs["TEXCOORD_0"]
    uv1 = attrs["TEXCOORD_1"]

    x = pos[:, 0]
    y_prev = pos[:, 1].copy()
    z = pos[:, 2]

    # Preserve ONLY the central crack cone (|x| < 1.55) from previous high-res sand;
    # rebuild the outer skirts (|x| >= 1.55) from scratch so ZERO regular parallel grooves remain!
    abs_x = np.abs(x)
    cone_mask = smoothstep(1.65, 1.10, abs_x)
    y_base = np.where(cone_mask > 0.01, y_prev * cone_mask + (-0.042) * (1.0 - cone_mask), -0.042)

    # Irregular meandering side sand skirts spilling unevenly onto outer flagstones
    # (multi-frequency non-repeating drift contour — ZERO equal parallel grooves!)
    side_sign = np.where(x >= 0.0, 1.0, -1.0)
    skirt_edge = (
        2.10
        + 0.36 * np.sin(z * 0.43 + side_sign * 1.7)
        + 0.25 * np.cos(z * 0.91 - side_sign * 0.8)
        + 0.17 * np.sin(z * 1.67 + side_sign * 2.9)
        + 0.09 * np.cos(z * 2.83 + side_sign * 0.4)
    )
    skirt_t = smoothstep(skirt_edge - 0.30, skirt_edge + 1.55, abs_x)
    # Soft irregular wind-sculpted swells (broad organic dunes, not narrow parallel ridges)
    swell = (
        0.022 * np.sin(z * 0.62 + x * 1.15) * np.cos(x * 0.85 - z * 0.37)
        + 0.011 * np.sin(z * 1.41 - x * 2.05)
        + 0.006 * np.cos(z * 2.75 + x * 3.10)
    )
    side_skirt = (0.120 * (skirt_t ** 1.35) + swell * skirt_t)

    # Loose asymmetric wind-blown sand skirts around each plinth foot (unique per plinth!)
    plinth_zs = [11.95 - k * 3.50 for k in range(8)]
    drift = np.zeros_like(y_base)
    for k, pz in enumerate(plinth_zs):
        for s_idx, side in enumerate((-1.0, 1.0)):
            h_a = float(hash2(np.array(k, dtype=np.float32), np.array(s_idx, dtype=np.float32), 4.1))
            h_b = float(hash2(np.array(k, dtype=np.float32), np.array(s_idx, dtype=np.float32), 9.3))
            h_c = float(hash2(np.array(k, dtype=np.float32), np.array(s_idx, dtype=np.float32), 17.7))

            # Asymmetric sand lobe hugging the plinth base & spilling unevenly into aisle
            cx = side * (2.68 + 0.32 * (h_a - 0.5))
            cz = pz + 0.48 * (h_b - 0.5)
            rx = 0.60 + 0.36 * h_c
            rz = 0.88 + 0.54 * h_a
            skew = (z - cz) * (0.18 * (h_b - 0.5))
            r2 = ((x - cx + skew) / rx) ** 2 + ((z - cz) / rz) ** 2
            lobe_h = 0.068 + 0.088 * h_c
            mound = lobe_h * np.exp(-0.88 * r2) * (0.85 + 0.15 * np.sin(z * 1.9 + x * 2.3 + h_a * 6.0))
            drift = np.maximum(drift, mound)

            # Secondary loose sand tongue spilling softly around the front/back corner of the plinth
            tx = side * (2.32 + 0.25 * h_b)
            tz = pz + (0.95 if h_c > 0.5 else -0.95) * (0.75 + 0.4 * h_a)
            tr2 = ((x - tx) / (0.48 + 0.22 * h_a)) ** 2 + ((z - tz) / (0.58 + 0.26 * h_b)) ** 2
            tongue = (0.044 + 0.040 * h_b) * np.exp(-1.10 * tr2)
            drift = np.maximum(drift, tongue)

    # Keep central flagstone aisle clear of side skirts (leaving central crack cone untouched)
    aisle_mask = smoothstep(1.50, 2.25, abs_x)
    added = np.maximum(side_skirt, drift) * aisle_mask

    y_new = np.maximum(y_base, -0.028 + added)
    pos[:, 1] = np.clip(y_new, -0.045, 0.34).astype(np.float32)
    nrm = compute_smooth_normals(pos, indices)
    write_glb(ARCH / "sand.glb", pos, nrm, uv0, uv1, indices, name="sand", material_name="sand_mat")


def build_end_wall_with_sill():
    """
    Add ONE visual stone threshold sill to end_wall.glb across the unfloored gallery-burial gap:
      - Gallery floor.glb ends at world z = -104.500 (end_wall local z = 0.000), y = -3.500.
      - Burial burial_chamber.glb starts at world z = -105.000 (end_wall local z = -0.500), y = -3.500.
      - Sill top face: x in [-1.10, +1.10], y_local = 0.000 (world -3.500),
        z_local in [-0.498, -0.002] (world [-104.998, -104.502]) -> 2 mm clearance at both ends,
        ZERO coincident top faces with either floor!
      - Subtle front/back vertical edge skirts down to y_local = -0.045 so zero pinhole leak.
      - Doorway opening (x in [-1.10, +1.10], y_local in [0.00, 2.60]) and physics untouched!
    """
    base_bytes = subprocess.check_output(
        ["git", "show", "origin/main:public/assets/gallery/architecture/end_wall.glb"]
    )
    _, attrs, indices = read_glb_bytes(base_bytes)
    pos = attrs["POSITION"].copy()
    nrm = attrs["NORMAL"].copy()
    uv0 = attrs["TEXCOORD_0"].copy()
    uv1 = attrs["TEXCOORD_1"].copy()
    idx = indices.astype(np.uint32).copy()

    x0, x1 = -1.10, 1.10
    z0, z1 = -0.498, -0.002
    yt, yb = 0.000, -0.045

    # Sill geometry: 1 top quad (+Y), 1 front skirt (+Z at z1), 1 back skirt (-Z at z0) = 6 tris, 12 verts
    sill_pos = np.array([
        # Top face (normal +Y)
        [x0, yt, z0], [x1, yt, z0], [x1, yt, z1], [x0, yt, z1],
        # Front skirt facing gallery (+Z at z1)
        [x0, yb, z1], [x1, yb, z1], [x1, yt, z1], [x0, yt, z1],
        # Back skirt facing burial (-Z at z0)
        [x1, yb, z0], [x0, yb, z0], [x0, yt, z0], [x1, yt, z0],
    ], dtype=np.float32)

    sill_nrm = np.array([
        [0.0, 1.0, 0.0], [0.0, 1.0, 0.0], [0.0, 1.0, 0.0], [0.0, 1.0, 0.0],
        [0.0, 0.0, 1.0], [0.0, 0.0, 1.0], [0.0, 0.0, 1.0], [0.0, 0.0, 1.0],
        [0.0, 0.0, -1.0], [0.0, 0.0, -1.0], [0.0, 0.0, -1.0], [0.0, 0.0, -1.0],
    ], dtype=np.float32)

    # Map sill UV0 & UV1 to the dark bottom stone zone of end_wall (matches jamb bases)
    sill_uv0 = np.array([
        [0.38, 0.92], [0.62, 0.92], [0.62, 0.98], [0.38, 0.98],
        [0.38, 0.98], [0.62, 0.98], [0.62, 0.99], [0.38, 0.99],
        [0.38, 0.98], [0.62, 0.98], [0.62, 0.99], [0.38, 0.99],
    ], dtype=np.float32)
    sill_uv1 = sill_uv0.copy()

    base_v = len(pos)
    sill_idx = np.array([
        # Top (+Y): (0,3,2), (0,2,1) -> cross((0,0,+z), (+x,0,+z)) = (0,+y,0)
        base_v + 0, base_v + 3, base_v + 2,
        base_v + 0, base_v + 2, base_v + 1,
        # Front (+Z): (4,5,6), (4,6,7) -> cross((+x,0,0), (+x,+y,0)) = (0,0,+z)
        base_v + 4, base_v + 5, base_v + 6,
        base_v + 4, base_v + 6, base_v + 7,
        # Back (-Z): (8,9,10), (8,10,11) -> cross((-x,0,0), (-x,+y,0)) = (0,0,-z)
        base_v + 8, base_v + 9, base_v + 10,
        base_v + 8, base_v + 10, base_v + 11,
    ], dtype=np.uint32)

    pos_out = np.concatenate([pos, sill_pos], axis=0)
    nrm_out = np.concatenate([nrm, sill_nrm], axis=0)
    uv0_out = np.concatenate([uv0, sill_uv0], axis=0)
    uv1_out = np.concatenate([uv1, sill_uv1], axis=0)
    idx_out = np.concatenate([idx, sill_idx], axis=0)
    write_glb(ARCH / "end_wall.glb", pos_out, nrm_out, uv0_out, uv1_out, idx_out, name="end_wall", material_name="end_wall_mat")


def build_pillar():
    """
    Rebuild pillar.glb with the flared lotus/papyrus bell capital (from R42B) AND
    EXACT TEXCOORD_1 matching origin/main's baked world-space lightmap contract:
      - Seam duplicated cleanly at -X (theta = +-pi), stepping CW from +pi down to -pi:
          +180 deg (-X) -> u1 = 0.0040
           +90 deg (+Z) -> u1 = 0.2520
             0 deg (+X) -> u1 = 0.5000
           -90 deg (-Z) -> u1 = 0.7480
          -180 deg (-X) -> u1 = 0.9960
      - Vertical chart matches origin/main's arc-length profile from y=5.500 (v1=0.0040)
        down to y=0.000 (v1=0.9960), with exact 0.004 inset on all four sides!
      - All 18 pillars in placement.json keep turnYDeg = 0 so baked world-space fires
        stay locked to the exact torch-facing side of every pillar.
    """
    # Profile (y, radius): exact flared lotus/papyrus silhouette (h = 5.50 m)
    profile = [
        (5.500, 0.850),  # abacus top rim
        (5.430, 0.850),
        (5.360, 0.835),
        (5.260, 0.790),
        (5.140, 0.720),
        (5.000, 0.635),
        (4.860, 0.555),
        (4.740, 0.505),
        (4.650, 0.480),
        (4.580, 0.488),  # neck torus ring
        (4.510, 0.468),
        (4.440, 0.458),
        (4.200, 0.456),
        (3.900, 0.454),
        (3.680, 0.466),  # upper-band collar torus
        (3.620, 0.452),
        (3.200, 0.450),
        (2.600, 0.450),
        (2.000, 0.450),
        (1.400, 0.450),
        (1.100, 0.452),
        (1.040, 0.465),  # foot-band torus
        (0.960, 0.452),
        (0.550, 0.456),
        (0.240, 0.465),
        (0.140, 0.510),  # flared plinth collar
        (0.060, 0.595),
        (0.000, 0.630),  # base
    ]
    ys = np.array([p[0] for p in profile], dtype=np.float64)
    rs = np.array([p[1] for p in profile], dtype=np.float64)

    # Arc-length v_raw from top (0.0) to bottom (1.0), matching origin/main's vertical chart!
    ds = np.hypot(np.diff(ys), np.diff(rs))
    cum = np.concatenate([[0.0], np.cumsum(ds)])
    v_raw = cum / cum[-1]

    n_seg = 48  # 48 radial segments -> 49 seam-duplicated columns, smooth flared bell!
    # Step theta CW from +pi down to -pi so u_raw = (pi - theta)/(2*pi) runs 0 -> 1 cleanly!
    thetas = np.linspace(np.pi, -np.pi, n_seg + 1)
    u_raw = (np.pi - thetas) / (2.0 * np.pi)

    n_rings = len(profile)
    pos = np.zeros((n_rings, n_seg + 1, 3), dtype=np.float32)
    uv0 = np.zeros((n_rings, n_seg + 1, 2), dtype=np.float32)
    uv1 = np.zeros((n_rings, n_seg + 1, 2), dtype=np.float32)

    for j in range(n_rings):
        r = rs[j]
        y = ys[j]
        pos[j, :, 0] = (r * np.cos(thetas)).astype(np.float32)
        pos[j, :, 1] = float(y)
        pos[j, :, 2] = (r * np.sin(thetas)).astype(np.float32)
        uv0[j, :, 0] = u_raw.astype(np.float32)
        uv0[j, :, 1] = float(v_raw[j])
        # Exact origin/main 0.004 inset on all four sides!
        uv1[j, :, 0] = (0.004 + 0.992 * u_raw).astype(np.float32)
        uv1[j, :, 1] = float(0.004 + 0.992 * v_raw[j])

    P = pos.reshape(-1, 3)
    U0 = uv0.reshape(-1, 2)
    U1 = uv1.reshape(-1, 2)

    # Outward-facing winding: j increases downward (-Y), i increases CW around Y ->
    # dP/di = (sin(th), 0, -cos(th))? Wait: cos(th) at th=0 is +X, d/d(th) is (-sin, 0, +cos);
    # since th DECREASES with i, dP/di = (+sin(th), 0, -cos(th)).
    # dP/dj = (0, -1, 0). cross(dP/dj, dP/di) = (cos(th), 0, sin(th)) = OUTWARD (+R)!
    # So triangle (a, c, b) where c=j+1, b=i+1 gives cross(c-a, b-a) = OUTWARD!
    cols = n_seg + 1
    idx = []
    for j in range(n_rings - 1):
        for i in range(n_seg):
            a = j * cols + i
            b = a + 1
            c = a + cols
            d = c + 1
            idx.extend([a, c, b, b, c, d])
    idx_arr = np.array(idx, dtype=np.uint32)
    N = compute_smooth_normals(P, idx_arr)
    # Stitch seam normals cleanly so shading is seamless across -X!
    for j in range(n_rings):
        a = j * cols
        b = j * cols + n_seg
        avg = N[a] + N[b]
        ln = np.linalg.norm(avg)
        if ln > 1e-6:
            N[a] = N[b] = avg / ln

    write_glb(ARCH / "pillar.glb", P, N, U0, U1, idx_arr, name="pillar", material_name="pillar_mat")


if __name__ == "__main__":
    build_pillar()
    build_beam()
    build_floor()
    build_sand()
    build_end_wall_with_sill()
    print("Done R44B geometry rebuild.")
