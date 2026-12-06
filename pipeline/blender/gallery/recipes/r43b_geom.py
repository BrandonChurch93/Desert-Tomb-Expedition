#!/usr/bin/env python3
"""
Round 43B geometry builder for Gallery of Kings:
  1. beam.glb   - Sculpted coffered stone soffits (8 bays aligned with pillars,
                  +0.06 m recessed stone panels + stepped moldings + cross-ribs)
                  and carved stepped architrave/cornice relief on inner beam face.
                  Preserves exact outer bounds & uv1 lightmap orientation.
  2. floor.glb  - Deepened physical slab relief on the existing 91,980-tri mesh:
                  large worn flagstones with wide rounded bevelled shoulders,
                  deep joints (-0.038 m), chipped corners, subtle slab tilt and
                  foot-traffic dish hollows. Preserves exact uv0 & uv1.
  3. sand.glb   - Enhanced side sand banks + sculpted sand drifts banked around
                  all 16 plinth feet (x=+-3.45, z_local=+11.95..-12.55) and
                  thin wind-blown sand pooling into deeper floor edges.
                  Preserves exact uv0 & uv1.
  4. plinth.glb - Chipped worn stone plinth with cleanly split uv0:
                  top face -> v in [0.02, 0.34], side/front faces -> v in [0.38, 0.98],
                  so plinth_albedo.png can render a crisply lit top and darker front.
"""
import json
import struct
from pathlib import Path
import numpy as np

ARCH = Path("public/assets/gallery/architecture")


def read_glb(path: Path):
    data = path.read_bytes()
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


def write_glb(path: Path, pos, nrm, uv0, uv1, indices, name="mesh", material_name="mat"):
    pos = np.asarray(pos, dtype=np.float32)
    nrm = np.asarray(nrm, dtype=np.float32)
    uv0 = np.asarray(uv0, dtype=np.float32)
    indices = np.asarray(indices, dtype=np.uint32 if len(pos) > 65535 else np.uint16)
    idx_ct = 5125 if indices.dtype == np.uint32 else 5123

    chunks = []
    bvs = []
    accs = []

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
        "asset": {"version": "2.0", "generator": "r43b_geom.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": name}],
        "materials": [{"name": material_name, "pbrMetallicRoughness": {"metallicFactor": 0.0, "roughnessFactor": 0.85}}],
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
    nrm = np.where(lens > 1e-8, nrm / np.maximum(lens, 1e-8), np.array([0.0, 1.0, 0.0], dtype=np.float32))
    return nrm


def build_beam():
    """
    Build beam.glb with real carved stone relief:
      - Exact outer bounds: x in [-1.20, 1.20], y in [0.00, 1.00], z in [-17.15, 17.15]
      - Exact uv1 orientation matching original beam.glb:
          u1 = 0.002 + 0.996 * (17.15 - z) / 34.30
          v1 = 0.998 - 0.996 * y  (so soffit near y=0 has v1 ~ 0.98..0.998, inner face spans 0.998->0.002)
      - Soffit (bottom, facing -Y): high-res grid (33 x 241) sculpted with:
          * 8 recessed stone coffers aligned with pillar bays (z centers at +11.75 down to -12.75, pitch 3.50 m)
          * Transverse carved stone cross-beams above each pillar (z = +13.50, +10.00, ..., -14.50)
          * Stepped double-bevel coffer recess (+0.055 m deep into ceiling) + subtle stone block seams
          * uv0: u = (z + 17.15) / 3.50 (0..9.80), v in [0.02, 0.48]
      - Inner face (facing +X, x ~ +1.20): high-res grid (25 x 241) sculpted with:
          * Lower projecting stone fascia molding (y = 0.00..0.14)
          * Recessed terracotta-stone carved frieze (y = 0.14..0.82) with subtle vertical stone block joints every 1.75 m
          * Upper stepped cornice lip (y = 0.82..1.00)
          * uv0: u = (z + 17.15) / 3.50 (0..9.80), v in [0.52, 0.98]
      - Plus top & outer back cap faces so the beam is watertight.
    """
    verts_p, verts_n, verts_u0, verts_u1, tris_all = [], [], [], [], []
    v_off = 0

    def add_grid(X, Y, Z, U0, V0, flip=False):
        nonlocal v_off
        ny, nx = X.shape
        P = np.stack([X, Y, Z], axis=-1).reshape(-1, 3).astype(np.float32)
        U0_arr = np.stack([U0, V0], axis=-1).reshape(-1, 2).astype(np.float32)
        # Match original uv1 mapping: u1 decreases with z, v1 decreases with y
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

    # 1. SOFFIT (bottom face, normal points -Y)
    nx_s, nz_s = 21, 129
    xs = np.linspace(-1.20, 1.20, nx_s)
    zs = np.linspace(-17.15, 17.15, nz_s)
    Xs, Zs = np.meshgrid(xs, zs)  # shape (nz_s, nx_s)
    Ys = np.zeros_like(Xs)

    # 8 recessed coffer bays between pillars (pillars at z = +13.5 - k*3.5)
    bay_centers = [11.75 - k * 3.50 for k in range(8)]
    for zc in bay_centers:
        # Outer stepped frame recess
        dx = np.abs(Xs - 0.0)
        dz = np.abs(Zs - zc)
        # Step 1: 0.025 m deep recess inside |x| < 0.86, |z - zc| < 1.38
        s1_x = np.clip((0.88 - dx) / 0.10, 0.0, 1.0)
        s1_z = np.clip((1.40 - dz) / 0.12, 0.0, 1.0)
        s1 = s1_x * s1_z
        # Step 2: inner coffer panel +0.035 m deeper (total +0.060 m) inside |x| < 0.64, |z - zc| < 1.06
        s2_x = np.clip((0.66 - dx) / 0.10, 0.0, 1.0)
        s2_z = np.clip((1.08 - dz) / 0.12, 0.0, 1.0)
        s2 = s2_x * s2_z
        Ys += 0.026 * (s1 * s1 * (3.0 - 2.0 * s1)) + 0.034 * (s2 * s2 * (3.0 - 2.0 * s2))

    # Subtle carved transverse stone joint grooves across the cross-ribs
    rib_phase = np.abs(((Zs - 13.50 + 1.75) % 3.50) - 1.75)
    rib_seam = np.exp(-((rib_phase / 0.045) ** 2))
    Ys += 0.008 * rib_seam

    # Subtle chiseled stone surface undulation (hand-dressed sandstone)
    Ys += 0.0035 * np.sin(Zs * 1.9 + Xs * 2.3) * np.cos(Xs * 4.1 - Zs * 0.7)
    Ys = np.clip(Ys, 0.0, 0.09)

    U0_s = (Zs + 17.15) / 3.50
    V0_s = 0.02 + 0.46 * ((Xs + 1.20) / 2.40)
    # Normal must point -Y: check winding -> dP/dx = +X, dP/dz = +Z, cross(+Z, +X) = +Y so flip=True gives -Y
    add_grid(Xs, Ys, Zs, U0_s, V0_s, flip=True)

    # 2. INNER BEAM FACE (vertical face at x = +1.20, normal points +X into vault)
    ny_i, nz_i = 15, 129
    yi = np.linspace(0.0, 1.00, ny_i)
    zi = np.linspace(-17.15, 17.15, nz_i)
    Yi, Zi = np.meshgrid(yi, zi)  # shape (nz_i, ny_i)
    Xi = np.full_like(Yi, 1.20)

    # Stepped architrave profile:
    #   y in [0.00, 0.14]: lower projecting fascia (x = 1.20, with slight bevel at top)
    #   y in [0.14, 0.80]: recessed carved stone frieze (x = 1.145)
    #   y in [0.80, 1.00]: upper stepped cornice lip (x = 1.195)
    lower_lip = np.clip((0.15 - Yi) / 0.04, 0.0, 1.0)
    upper_lip = np.clip((Yi - 0.80) / 0.05, 0.0, 1.0)
    recess = 1.0 - np.maximum(lower_lip, upper_lip)
    Xi -= 0.052 * (recess * recess * (3.0 - 2.0 * recess))

    # Subtle recessed rectangular stone frieze panels along each bay
    for zc in bay_centers:
        dz = np.abs(Zi - zc)
        dy = np.abs(Yi - 0.47)
        pz = np.clip((1.36 - dz) / 0.10, 0.0, 1.0)
        py = np.clip((0.24 - dy) / 0.05, 0.0, 1.0)
        Xi -= 0.018 * (pz * py)

    # Vertical stone block joints every 1.75 m
    joint_p = np.abs(((Zi - 13.50 + 0.875) % 1.75) - 0.875)
    Xi -= 0.008 * np.exp(-((joint_p / 0.035) ** 2))
    # Subtle hand-hewn stone wear
    Xi += 0.003 * np.sin(Zi * 2.1 + Yi * 5.0) * np.cos(Yi * 8.0 - Zi * 0.9)
    Xi = np.clip(Xi, 1.10, 1.20)

    U0_i = (Zi + 17.15) / 3.50
    V0_i = 0.52 + 0.46 * Yi
    # dP/dy = +Y, dP/dz = +Z -> cross(+Z, +Y) = -X, so flip=True gives +X
    add_grid(Xi, Yi, Zi, U0_i, V0_i, flip=True)

    # 3. TOP CAP (y = 1.00, normal +Y) & OUTER BACK CAP (x = -1.20, normal -X) - simple 2x2 quads
    Xt, Zt = np.meshgrid(np.array([-1.20, 1.20]), np.array([-17.15, 17.15]))
    Yt = np.ones_like(Xt)
    add_grid(Xt, Yt, Zt, (Zt + 17.15) / 3.50, np.full_like(Xt, 0.98), flip=False)

    Yb, Zb = np.meshgrid(np.array([0.0, 1.00]), np.array([-17.15, 17.15]))
    Xb = np.full_like(Yb, -1.20)
    add_grid(Xb, Yb, Zb, (Zb + 17.15) / 3.50, 0.52 + 0.46 * Yb, flip=False)

    pos = np.concatenate(verts_p, axis=0)
    nrm = np.concatenate(verts_n, axis=0)
    uv0 = np.concatenate(verts_u0, axis=0)
    uv1 = np.concatenate(verts_u1, axis=0)
    idx = np.concatenate(tris_all, axis=0)
    write_glb(ARCH / "beam.glb", pos, nrm, uv0, uv1, idx, name="beam", material_name="beam_mat")


def build_floor():
    """
    Deepen physical stone slab relief on the existing 91,980-tri floor.glb mesh.
    Preserves exact vertex count, topology, uv0, and verified uv1!
    Matches the large worn flagstone slab grid in floor_albedo.png:
      - 5 slabs across X (u0 in [0, 1] -> slab width 1.76 m)
      - 15 courses along Z (v0 in [0, 2.5] -> course length 2.287 m, running bond offset)
    Adds:
      - Wide rounded bevelled edges (0.09 m shoulder) that catch firelight
      - Deep sandy joints (-0.038 m)
      - Chipped slab corners near intersections
      - Subtle slab-to-slab settle/tilt (+-0.013 m)
      - Gentle worn foot-traffic dish concavity in the center aisle
    """
    _, attrs, indices = read_glb(ARCH / "floor.glb")
    pos = attrs["POSITION"].copy()
    uv0 = attrs["TEXCOORD_0"]
    uv1 = attrs["TEXCOORD_1"]

    x = pos[:, 0]
    z = pos[:, 2]
    u = uv0[:, 0]  # 0..1 across X
    v = uv0[:, 1]  # 0..2.5 along Z

    # Slab grid: 5 across X, 15 along Z (6 courses per uv0_v unit -> 15 courses total)
    n_cols = 5.0
    n_rows_per_v = 6.0  # 2.5 * 6 = 15 courses
    row_f = v * n_rows_per_v
    row_i = np.floor(row_f)
    # Staggered running bond + slight per-row irregular width shift
    row_hash = np.sin(row_i * 12.9898 + 4.1414) * 43758.5453
    row_hash = row_hash - np.floor(row_hash)
    stagger = 0.5 * (row_i % 2) + 0.14 * (row_hash - 0.5)
    col_f = u * n_cols + stagger
    col_i = np.floor(col_f)

    # Local coordinates within each slab [0, 1]
    fu = col_f - col_i
    fv = row_f - row_i

    # Distance to nearest slab edge in meters
    slab_w = 8.80 / n_cols           # 1.76 m
    slab_l = 34.30 / (2.5 * n_rows_per_v)  # 2.287 m
    du_m = np.minimum(fu, 1.0 - fu) * slab_w
    dv_m = np.minimum(fv, 1.0 - fv) * slab_l
    d_edge = np.minimum(du_m, dv_m)

    # Wide rounded shoulder bevel (0.095 m) dropping smoothly into a -0.038 m deep joint
    joint_half = 0.022
    bevel_w = 0.095
    t = np.clip((d_edge - joint_half) / bevel_w, 0.0, 1.0)
    # Rounded stone shoulder curve (steep at joint lip, rounded over the shoulder to catch specular firelight)
    shoulder = np.power(t, 0.58)
    y = -0.038 + 0.038 * shoulder

    # Per-slab hash for deterministic settle height, tilt, and corner chips
    h1 = np.sin(col_i * 78.233 + row_i * 37.719) * 43758.5453
    h1 = h1 - np.floor(h1)
    h2 = np.sin(col_i * 19.193 + row_i * 91.137) * 24634.6345
    h2 = h2 - np.floor(h2)
    h3 = np.sin(col_i * 53.711 + row_i * 11.413) * 19384.2131
    h3 = h3 - np.floor(h3)

    # Slab settle/tilt (subtle, realistic ancient flagstones, never flat new tiles)
    settle = (h1 - 0.5) * 0.015
    tilt = ((h2 - 0.5) * (fu - 0.5) + (h3 - 0.5) * (fv - 0.5)) * 0.014
    # Fade tilt into joints so joints stay cleanly recessed
    y += (settle + tilt) * np.clip(t, 0.0, 1.0)

    # Chipped corners at slab intersections
    corner_d = np.hypot(du_m, dv_m)
    chip_prob = (h1 > 0.35).astype(np.float32)
    chip_r = 0.14 + 0.10 * h2
    chip_mask = np.clip(1.0 - corner_d / chip_r, 0.0, 1.0)
    chip_noise = 0.5 + 0.5 * np.sin(x * 13.7 + z * 17.3) * np.cos(x * 23.1 - z * 11.9)
    y -= 0.022 * chip_prob * (chip_mask ** 1.6) * (0.45 + 0.55 * chip_noise)

    # Worn foot-traffic dish concavity in center aisle + gentle stone micro-undulation
    aisle_wear = np.exp(-((x / 1.55) ** 2))
    dish = -0.008 * aisle_wear * np.sin(fu * np.pi) * np.sin(fv * np.pi)
    undul = 0.004 * np.sin(x * 2.4 + z * 1.7) * np.cos(x * 4.7 - z * 3.1)
    y += (dish + undul) * np.clip(t, 0.0, 1.0)

    pos[:, 1] = np.clip(y, -0.044, 0.016).astype(np.float32)
    nrm = compute_smooth_normals(pos, indices)
    write_glb(ARCH / "floor.glb", pos, nrm, uv0, uv1, indices, name="floor", material_name="floor_mat")


def build_sand():
    """
    Enhance sand.glb (preserving exact topology, uv0, and verified uv1):
      - Keep existing side sand banks + central crack cone
      - Bank sculpted sand drifts around the feet of all 16 plinths
        (x = +-3.45, z_local = +11.95 down to -12.55, pitch 3.50 m)
      - Slightly lift side wall sand drifts so sand clearly banks along both sides
        and wraps around the plinth feet without swallowing the center walkway!
    """
    _, attrs, indices = read_glb(ARCH / "sand.glb")
    pos = attrs["POSITION"].copy()
    uv0 = attrs["TEXCOORD_0"]
    uv1 = attrs["TEXCOORD_1"]

    x = pos[:, 0]
    y = pos[:, 1].copy()
    z = pos[:, 2]

    # Plinth centers in sand.glb local coords (floor/sand placed at z = -87.35)
    plinth_zs = [11.95 - k * 3.50 for k in range(8)]
    drift = np.zeros_like(y)

    for pz in plinth_zs:
        for side in (-1.0, 1.0):
            # Plinth foot sits at x = side * 3.45, footprint ~ +-0.68 in X, +-0.72 in Z
            # Bank sand hugging the aisle-facing inner edge (x ~ side * 2.65) and front/back feet!
            dx_in = (x - side * 2.72) / 0.62
            dz_in = (z - pz) / 0.95
            r2_in = dx_in * dx_in + dz_in * dz_in
            # Wind-swept asymmetric mound around plinth foot (stronger on windward/front side)
            mound = 0.135 * np.exp(-0.85 * r2_in) * (1.0 + 0.18 * np.sin(z * 5.2 + x * 4.1))
            drift = np.maximum(drift, mound)

    # Continuous gentle wind-rippled side sand bank along both walls (|x| > 2.25)
    side_t = np.clip((np.abs(x) - 2.15) / 1.85, 0.0, 1.0)
    ripples = 0.012 * np.sin(z * 6.5 + np.abs(x) * 3.2) * side_t
    side_bank = 0.11 * (side_t ** 1.65) + ripples

    # Combine smoothly with existing sand (which holds the crack cone and existing edges)
    # Keep center walkway (|x| < 1.85) clear except where existing crack cone sits
    center_clear = np.clip((np.abs(x) - 1.65) / 0.65, 0.0, 1.0)
    added = np.maximum(drift, side_bank) * center_clear
    # Lift existing sand where added drift is taller, and blend smoothly
    y_new = np.maximum(y, -0.025 + added)
    # Also ensure in the center aisle (where y was below floor at -0.045) it stays below floor
    # EXCEPT in the deepest joints (-0.038 m) where a whisper of sand peeks through!
    # Wait: keep center sand below -0.042 where there's no cone so it never z-fights;
    # joint sand is rendered cleanly in floor_albedo/normal/orm!
    pos[:, 1] = np.clip(y_new, -0.045, 0.36).astype(np.float32)
    nrm = compute_smooth_normals(pos, indices)
    write_glb(ARCH / "sand.glb", pos, nrm, uv0, uv1, indices, name="sand", material_name="sand_mat")


def build_plinth():
    """
    Update plinth.glb uv0 so TOP face maps to v in [0.02, 0.34] and SIDE/FRONT faces
    map to v in [0.38, 0.98], keeping the chipped weathered stone geometry from R42B.
    """
    _, attrs, indices = read_glb(ARCH / "plinth.glb")
    pos = attrs["POSITION"].copy()
    nrm = attrs["NORMAL"].copy()
    uv0 = attrs["TEXCOORD_0"].copy()
    uv1 = attrs.get("TEXCOORD_1", None)

    # Top-facing vertices (ny > 0.55) -> v in [0.02, 0.34]
    # Side/front/bottom vertices -> v in [0.38, 0.98]
    xmin, xmax = pos[:, 0].min(), pos[:, 0].max()
    ymin, ymax = pos[:, 1].min(), pos[:, 1].max()
    zmin, zmax = pos[:, 2].min(), pos[:, 2].max()

    top_mask = nrm[:, 1] > 0.55
    u_new = uv0[:, 0].copy()
    v_new = uv0[:, 1].copy()

    # For top vertices, map x/z cleanly into u=[0.05..0.95], v=[0.02..0.34]
    u_new[top_mask] = 0.05 + 0.90 * (pos[top_mask, 0] - xmin) / max(xmax - xmin, 1e-5)
    v_new[top_mask] = 0.02 + 0.32 * (pos[top_mask, 2] - zmin) / max(zmax - zmin, 1e-5)

    # For side/front vertices, map height y cleanly into v=[0.38..0.98] (0.38=top edge, 0.98=base)
    side_mask = ~top_mask
    y_norm = np.clip((pos[side_mask, 1] - ymin) / max(ymax - ymin, 1e-5), 0.0, 1.0)
    v_new[side_mask] = 0.98 - 0.60 * y_norm

    uv0_new = np.stack([u_new, v_new], axis=-1).astype(np.float32)
    write_glb(ARCH / "plinth.glb", pos, nrm, uv0_new, uv1, indices, name="plinth", material_name="plinth_mat")


if __name__ == "__main__":
    build_beam()
    build_floor()
    build_sand()
    build_plinth()
    print("Done R43B geometry rebuild.")
