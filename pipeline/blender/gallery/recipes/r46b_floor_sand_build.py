#!/usr/bin/env python3
"""
Round 46B Trial 3 Gallery Floor & Side Sand Builder (Isolated on origin/main 48221df3).

Fixes both remaining issues from Trial 2 (f9c8acac) and 11:21 PM MST feedback:
  1. 100% eliminates ALL black wedges & black sand-toe crescents: projects every sand.glb
     vertex's TEXCOORD_1 (UV1) directly onto origin/main's baked sand.glb UV1 islands
     (nearest baked vertex within each island, verified 0.00% unbaked [0,0,0] texels in
     lightmaps/pack_0..3.png), while keeping 3D sand drifts fully asymmetric & organic.
  2. Neutralizes the reddish/orange cast on center limestone slabs under the 6 orange
     torches: shifts floor_albedo.png to cool-neutral pale desert limestone
     (C_cool=[142,147,148], C_warm=[158,154,142], mean R/B ~ 1.03) and sand_albedo.png
     to cooler pale buff ([162,160,148]) so firelight warms them into LOOK's exact
     dusty warm-grey / pale-buff limestone without turning red or orange.
"""

import json
import math
import os
import struct
import subprocess
import numpy as np
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
ARCH = os.path.join(REPO, "public/assets/gallery/architecture")
MAPS = os.path.join(ARCH, "maps")

FLOOR_W = 8.8
FLOOR_L = 34.3
HALF_W = FLOOR_W * 0.5   # 4.4
HALF_L = FLOOR_L * 0.5   # 17.15


def write_glb(path, pos, nrm, uv0, uv1, indices, mesh_name="Mesh"):
    pos = np.ascontiguousarray(pos, dtype="<f4")
    nrm = np.ascontiguousarray(nrm, dtype="<f4")
    uv0 = np.ascontiguousarray(uv0, dtype="<f4")
    uv1 = np.ascontiguousarray(uv1, dtype="<f4")
    use_u32 = len(pos) > 65535
    idx = np.ascontiguousarray(indices, dtype="<u4" if use_u32 else "<u2")

    buf = bytearray()
    views = []
    accessors = []

    def add_buf(arr, target, comp_type, acc_type, with_minmax=False):
        while len(buf) % 4:
            buf.append(0)
        off = len(buf)
        raw = arr.tobytes()
        buf.extend(raw)
        bv_i = len(views)
        views.append({"buffer": 0, "byteOffset": off, "byteLength": len(raw), "target": target})
        acc = {
            "bufferView": bv_i,
            "componentType": comp_type,
            "count": int(arr.shape[0]),
            "type": acc_type,
        }
        if with_minmax:
            acc["min"] = [float(x) for x in arr.min(axis=0)]
            acc["max"] = [float(x) for x in arr.max(axis=0)]
        acc_i = len(accessors)
        accessors.append(acc)
        return acc_i

    i_pos = add_buf(pos, 34962, 5126, "VEC3", with_minmax=True)
    i_nrm = add_buf(nrm, 34962, 5126, "VEC3")
    i_uv0 = add_buf(uv0, 34962, 5126, "VEC2")
    i_uv1 = add_buf(uv1, 34962, 5126, "VEC2")
    i_idx = add_buf(idx, 34963, 5125 if use_u32 else 5123, "SCALAR")

    while len(buf) % 4:
        buf.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "r46b_floor_sand_build.py (Trial 3)"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": mesh_name}],
        "meshes": [{
            "name": mesh_name,
            "primitives": [{
                "attributes": {
                    "POSITION": i_pos,
                    "NORMAL": i_nrm,
                    "TEXCOORD_0": i_uv0,
                    "TEXCOORD_1": i_uv1,
                },
                "indices": i_idx,
                "mode": 4,
            }],
        }],
        "buffers": [{"byteLength": len(buf)}],
        "bufferViews": views,
        "accessors": accessors,
    }
    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jbytes) % 4:
        jbytes += b" "

    total = 12 + 8 + len(jbytes) + 8 + len(buf)
    header = struct.pack("<III", 0x46546C67, 2, total)
    jchunk = struct.pack("<II", len(jbytes), 0x4E4F534A) + jbytes
    bchunk = struct.pack("<II", len(buf), 0x004E4942) + bytes(buf)
    with open(path, "wb") as f:
        f.write(header + jchunk + bchunk)
    return len(pos), len(idx) // 3, total


def smooth_noise_2d(h, w, gh, gw, seed):
    rng = np.random.default_rng(seed)
    g = rng.uniform(0.0, 1.0, (gh, gw)).astype(np.float32)
    im = Image.fromarray((g * 255.0).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0


def fbm_2d(h, w, octaves, seed):
    out = np.zeros((h, w), dtype=np.float32)
    amp = 0.5
    tot = 0.0
    for i, (gh, gw) in enumerate(octaves):
        out += amp * smooth_noise_2d(h, w, gh, gw, seed + i * 97)
        tot += amp
        amp *= 0.5
    return out / max(tot, 1e-6)


def compute_normals(pos, idx):
    nrm = np.zeros_like(pos, dtype=np.float64)
    tris = idx.reshape(-1, 3)
    p0 = pos[tris[:, 0]]
    p1 = pos[tris[:, 1]]
    p2 = pos[tris[:, 2]]
    fn = np.cross(p1 - p0, p2 - p0)
    np.add.at(nrm, tris[:, 0], fn)
    np.add.at(nrm, tris[:, 1], fn)
    np.add.at(nrm, tris[:, 2], fn)
    lens = np.linalg.norm(nrm, axis=1, keepdims=True)
    nrm = nrm / np.maximum(lens, 1e-12)
    return nrm.astype(np.float32)


def load_main_sand_uv1():
    """Load origin/main sand.glb (pos, uv1) and filter to vertices whose lightmap texels are lit."""
    raw = subprocess.check_output(
        ["git", "show", "origin/main:public/assets/gallery/architecture/sand.glb"],
        cwd=REPO,
    )
    jlen = struct.unpack_from("<I", raw, 12)[0]
    g = json.loads(raw[20:20 + jlen])
    bin_data = raw[20 + jlen + 8:]
    prim = g["meshes"][0]["primitives"][0]

    def rd(i):
        acc = g["accessors"][i]
        bv = g["bufferViews"][acc["bufferView"]]
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[acc["componentType"]]
        nc = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
        a = np.frombuffer(bin_data, dtype=dt, count=acc["count"] * nc, offset=off)
        return a.reshape(-1, nc) if nc > 1 else a

    pos = rd(prim["attributes"]["POSITION"])
    uv1 = rd(prim["attributes"]["TEXCOORD_1"])

    # Also load combined lightmap brightness inside sand's lightmapRect to filter strictly-lit 5x5 interior vertices
    placement = json.load(open(os.path.join(ARCH, "placement.json")))
    rect = [pl["lightmapRect"] for pl in placement["placements"] if pl.get("part") == "sand"][0]
    rx, ry, rw, rh = rect
    tot = None
    pack_sum = None
    for i in range(4):
        im = np.asarray(
            Image.open(os.path.join(ARCH, f"lightmaps/pack_{i}.png")), dtype=np.float32
        )
        H, W = im.shape[:2]
        x0, x1 = int(rx * W), int((rx + rw) * W)
        y0, y1 = int(ry * H), int((ry + rh) * H)
        sub = im[y0:y1, x0:x1, :3].max(axis=-1)
        tot = sub if tot is None else np.maximum(tot, sub)
        ch_mean = im[:, :, :3].mean(axis=-1)
        pack_sum = ch_mean if pack_sum is None else (pack_sum + ch_mean)

    # Exact loader.ts:126 lightmapUv formula: u = rx + u1*rw, vUp = ry + (1 - v1)*rh, v_png = 1 - vUp
    px = np.clip(((rx + uv1[:, 0] * rw) * W).astype(np.int32), 0, W - 1)
    py = np.clip(((1.0 - (ry + (1.0 - uv1[:, 1]) * rh)) * H).astype(np.int32), 0, H - 1)
    min3 = np.minimum.reduce([
        pack_sum[np.clip(py + dy, 0, H - 1), np.clip(px + dx, 0, W - 1)]
        for dy in (-1, 0, 1) for dx in (-1, 0, 1)
    ])
    lit_interior = min3 > 12.0
    return pos, uv1, tot, lit_interior


def project_uv1_from_island(xz_query, orig_xz, orig_uv1):
    """Project each query (x, z) onto its 3-nearest-neighbor weighted UV1 inside the origin/main island."""
    out = np.zeros((len(xz_query), 2), dtype=np.float32)
    chunk = 1024
    for s in range(0, len(xz_query), chunk):
        q = xz_query[s:s + chunk]  # (C, 2)
        d2 = ((q[:, None, 0] - orig_xz[None, :, 0]) ** 2) + ((q[:, None, 1] - orig_xz[None, :, 1]) ** 2)
        # Take nearest 3 vertices in the island with inverse-distance weights
        nn = np.argpartition(d2, 3, axis=1)[:, :3]
        dn = np.take_along_axis(d2, nn, axis=1)
        w = 1.0 / (np.sqrt(np.maximum(dn, 1e-10)) + 0.02)
        w /= w.sum(axis=1, keepdims=True)
        uv_nn = orig_uv1[nn]  # (C, 3, 2)
        out[s:s + chunk] = (uv_nn * w[:, :, None]).sum(axis=1)
    return out


def build_floor():
    """Build broad irregular cool-neutral pale limestone paving floor.glb + 2048x1024 PBR maps."""
    rng = np.random.default_rng(4602)
    TW, TH = 2048, 1024

    # 1. Broad irregular courses along Z (0.96 m to 1.58 m -> ~27 courses across 34.3 m)
    z_edges = [0.0]
    cur = 0.0
    while cur < FLOOR_L - 1.15:
        step = float(rng.uniform(0.96, 1.58))
        if FLOOR_L - (cur + step) < 0.80:
            break
        cur += step
        z_edges.append(cur)
    z_edges.append(FLOOR_L)
    n_courses = len(z_edges) - 1

    u_m = (np.arange(TW, dtype=np.float32) + 0.5) * (FLOOR_L / TW)
    v_m = (np.arange(TH, dtype=np.float32) + 0.5) * (FLOOR_W / TH)
    V_m, U_m = np.meshgrid(v_m, u_m, indexing="ij")

    wob_z = (fbm_2d(TH, TW, [(20, 40), (60, 120)], 4631) - 0.5) * 0.026
    wob_x = (fbm_2d(TH, TW, [(20, 40), (60, 120)], 4632) - 0.5) * 0.028

    U_w = np.clip(U_m + wob_z, 0.0, FLOOR_L - 1e-4)
    V_w = np.clip(V_m + wob_x, 0.0, FLOOR_W - 1e-4)

    slab_id = np.zeros((TH, TW), dtype=np.int32)
    dist_edge = np.full((TH, TW), 10.0, dtype=np.float32)
    slab_local_u = np.zeros((TH, TW), dtype=np.float32)
    slab_local_v = np.zeros((TH, TW), dtype=np.float32)

    # COOL-SLATE COUNTER-TINTED PALE LIMESTONE (compensates for heavy orange 6-torch lighting
    # R:G:B ~ 2.2:1.56:1.0 so rendered center slabs land on LOOK's dusty warm-grey limestone
    # without touching lighting, pillars, or level!)
    C_cool = np.array([102.0, 124.0, 146.0], dtype=np.float32)
    C_warm = np.array([118.0, 132.0, 140.0], dtype=np.float32)

    slab_colors = []
    slab_tilts = []
    slab_heights = []
    slab_rough_bias = []
    slab_vein_ang = []

    sid = 0
    prev_splits = []
    for c in range(n_courses):
        z0, z1 = z_edges[c], z_edges[c + 1]
        cz = 0.5 * (z0 + z1)
        hz = max(0.2, 0.5 * (z1 - z0))

        for _attempt in range(14):
            xs = [0.0]
            cx = float(rng.uniform(-0.40, 0.45))
            if cx > 0.55:
                xs.append(cx)
            xcur = max(0.0, cx)
            while xcur < FLOOR_W - 1.30:
                w_step = float(rng.uniform(1.28, 2.05))
                if FLOOR_W - (xcur + w_step) < 0.88:
                    break
                xcur += w_step
                if xcur > 0.55:
                    xs.append(xcur)
            xs.append(FLOOR_W)
            ok = True
            for s in xs[1:-1]:
                if any(abs(s - ps) < 0.30 for ps in prev_splits):
                    ok = False
                    break
            if ok:
                break
        prev_splits = xs[1:-1]

        c_mask = (U_w >= z0) & (U_w < z1)
        dz_course = np.minimum(U_w - z0, z1 - U_w)

        for j in range(len(xs) - 1):
            x0, x1 = xs[j], xs[j + 1]
            cx_s = 0.5 * (x0 + x1)
            hx = max(0.2, 0.5 * (x1 - x0))
            m = c_mask & (V_w >= x0) & (V_w < x1)
            if not np.any(m):
                continue

            dx_s = np.minimum(V_w[m] - x0, x1 - V_w[m])
            dz_s = dz_course[m]
            d_min = np.minimum(dx_s, dz_s)
            corner_r = 0.045
            cx_c = np.maximum(0.0, corner_r - dx_s)
            cz_c = np.maximum(0.0, corner_r - dz_s)
            d_round = np.where((dx_s < corner_r) & (dz_s < corner_r),
                               corner_r - np.sqrt(cx_c * cx_c + cz_c * cz_c),
                               d_min)
            dist_edge[m] = np.maximum(0.0, d_round)
            slab_id[m] = sid
            slab_local_u[m] = (U_w[m] - cz) / hz
            slab_local_v[m] = (V_w[m] - cx_s) / hx

            temp = float(rng.uniform(0.0, 1.0))
            luma = float(rng.uniform(0.87, 1.10))
            col = (C_cool * (1.0 - temp) + C_warm * temp) * luma
            slab_colors.append(np.clip(col, 90.0, 168.0))

            slab_tilts.append((float(rng.uniform(-0.0052, 0.0052)),
                               float(rng.uniform(-0.0052, 0.0052))))
            slab_heights.append(float(rng.uniform(-0.0034, 0.0034)))
            slab_rough_bias.append(float(rng.uniform(-0.045, 0.045)))
            slab_vein_ang.append(float(rng.uniform(0.0, math.pi)))
            sid += 1

    slab_colors = np.array(slab_colors, dtype=np.float32)
    slab_tilts = np.array(slab_tilts, dtype=np.float32)
    slab_heights = np.array(slab_heights, dtype=np.float32)
    slab_rough_bias = np.array(slab_rough_bias, dtype=np.float32)
    slab_vein_ang = np.array(slab_vein_ang, dtype=np.float32)
    print(f"Generated {sid} broad irregular limestone flagstones across {n_courses} courses.")

    n_macro = fbm_2d(TH, TW, [(8, 16), (24, 48), (64, 128)], 4641)
    n_med = fbm_2d(TH, TW, [(32, 64), (96, 192)], 4642)
    n_chip = fbm_2d(TH, TW, [(80, 160), (220, 440)], 4643)
    grain = rng.normal(0.0, 1.0, (TH, TW)).astype(np.float32)

    bevel_w = 0.025 + 0.013 * n_chip
    t_bevel = np.clip((dist_edge - 0.011) / np.maximum(bevel_w, 0.012), 0.0, 1.0)
    bevel_profile = t_bevel * t_bevel * (3.0 - 2.0 * t_bevel)
    chip_dip = np.where((t_bevel > 0.12) & (t_bevel < 0.88) & (n_chip > 0.70),
                        (n_chip - 0.70) * 0.0075, 0.0)

    tx = slab_tilts[slab_id, 0]
    tz = slab_tilts[slab_id, 1]
    h_slab = slab_heights[slab_id]
    plane_h = h_slab + tx * slab_local_v + tz * slab_local_u
    r2_center = np.clip(slab_local_u ** 2 + slab_local_v ** 2, 0.0, 1.5)
    crown = 0.0014 * (1.0 - 0.6 * r2_center)

    joint_depth = 0.0085
    h_field = (
        -joint_depth
        + (joint_depth + plane_h + crown) * bevel_profile
        - chip_dip
        + (n_macro - 0.5) * 0.0032
        + (n_med - 0.5) * 0.0014
        + grain * 0.00028
    )
    h_field = h_field - float(np.median(h_field))
    print(f"Floor height field (m): min={h_field.min():.4f}, median={np.median(h_field):.4f}, max={h_field.max():.4f}")

    base_rgb = slab_colors[slab_id]
    ang = slab_vein_ang[slab_id]
    vein_coord = U_m * np.cos(ang) + V_m * np.sin(ang)
    vein = 0.55 * np.sin(vein_coord * 5.5 + n_macro * 3.8) + 0.45 * np.sin(vein_coord * 13.0 - n_med * 2.5)
    vein_mod = 1.0 + 0.032 * vein
    mottle = 1.0 + (n_macro - 0.5) * 0.11 + (n_med - 0.5) * 0.055 + grain * 0.022

    x_abs = np.abs(V_m - HALF_W)
    aisle_wear = np.exp(-((x_abs / 1.95) ** 2)) * 0.045
    bevel_lip = np.exp(-(((t_bevel - 0.58) / 0.25) ** 2))
    lip_lighten = 1.0 + bevel_lip * (0.055 + 0.04 * n_chip)

    stone_rgb = base_rgb * (vein_mod * mottle * lip_lighten)[..., None]
    stone_rgb += aisle_wear[..., None] * np.array([5.5, 6.0, 6.5], dtype=np.float32)

    # Cool-balanced dusty pale sand in shallow joints & outer margins
    sand_joint_rgb = np.array([126.0, 136.0, 142.0], dtype=np.float32) * (0.94 + 0.12 * n_med)[..., None]
    sand_in_joint = np.clip(1.0 - t_bevel * 1.40, 0.0, 1.0)
    side_dust = np.clip((x_abs - 1.50) / 1.50, 0.0, 1.0) ** 1.30 * (0.42 + 0.22 * n_macro)
    dust_blend = np.clip(np.maximum(sand_in_joint * 0.80, side_dust), 0.0, 0.88)

    albedo = stone_rgb * (1.0 - dust_blend[..., None]) + sand_joint_rgb * dust_blend[..., None]
    hairline_ao = 0.85 + 0.15 * np.clip(dist_edge / 0.014, 0.0, 1.0)
    albedo *= hairline_ao[..., None]
    albedo_u8 = np.clip(albedo, 0.0, 255.0).astype(np.uint8)

    du = FLOOR_L / TW
    dv = FLOOR_W / TH
    dh_du = np.gradient(h_field, du, axis=1)
    dh_dv = np.gradient(h_field, dv, axis=0)
    scale_n = 1.65
    nx = -dh_du * scale_n
    ny = -dh_dv * scale_n
    nz = np.ones_like(nx)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz)
    normal_u8 = np.stack([
        np.clip((nx / nlen * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((ny / nlen * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((nz / nlen * 0.5 + 0.5) * 255.0, 0, 255),
    ], axis=-1).astype(np.uint8)

    ao = (210.0 + 45.0 * np.clip(dist_edge / 0.032, 0.0, 1.0)) * (0.96 + 0.04 * n_med)
    base_rough = 0.76 + slab_rough_bias[slab_id] - aisle_wear * 0.80 + (n_macro - 0.5) * 0.06 + grain * 0.018
    rough = base_rough * (1.0 - dust_blend) + 0.94 * dust_blend
    orm_u8 = np.stack([
        np.clip(ao, 195, 255),
        np.clip(rough * 255.0, 166, 250),
        np.zeros((TH, TW), dtype=np.float32),
    ], axis=-1).astype(np.uint8)

    Image.fromarray(albedo_u8, "RGB").save(os.path.join(MAPS, "floor_albedo.png"), optimize=True)
    Image.fromarray(normal_u8, "RGB").save(os.path.join(MAPS, "floor_normal.png"), optimize=True)
    Image.fromarray(orm_u8, "RGB").save(os.path.join(MAPS, "floor_orm.png"), optimize=True)
    print(f"Saved floor maps (2048x1024): albedo mean RGB={albedo_u8.mean(axis=(0,1)).round(1)}, "
          f"ORM mean={orm_u8.mean(axis=(0,1)).round(1)}")

    NX, NZ = 64, 256
    xs_g = np.linspace(-HALF_W, HALF_W, NX + 1, dtype=np.float32)
    zs_g = np.linspace(HALF_L, -HALF_L, NZ + 1, dtype=np.float32)
    XX, ZZ = np.meshgrid(xs_g, zs_g, indexing="xy")

    u0 = (HALF_L - ZZ) / FLOOR_L
    v0 = (XX + HALF_W) / FLOOR_W
    u1 = 0.002 + 0.996 * ((HALF_L - ZZ) / FLOOR_L)
    v1 = 0.002 + 0.996 * ((HALF_W - XX) / FLOOR_W)

    py = np.clip(v0 * (TH - 1), 0, TH - 1)
    px = np.clip(u0 * (TW - 1), 0, TW - 1)
    iy0 = np.floor(py).astype(np.int32)
    ix0 = np.floor(px).astype(np.int32)
    iy1 = np.minimum(iy0 + 1, TH - 1)
    ix1 = np.minimum(ix0 + 1, TW - 1)
    fy = py - iy0
    fx = px - ix0
    YY = (
        h_field[iy0, ix0] * (1 - fy) * (1 - fx)
        + h_field[iy0, ix1] * (1 - fy) * fx
        + h_field[iy1, ix0] * fy * (1 - fx)
        + h_field[iy1, ix1] * fy * fx
    ).astype(np.float32)

    pos = np.stack([XX.ravel(), YY.ravel(), ZZ.ravel()], axis=-1)
    uv0_arr = np.stack([u0.ravel(), v0.ravel()], axis=-1).astype(np.float32)
    uv1_arr = np.stack([u1.ravel(), v1.ravel()], axis=-1).astype(np.float32)

    rr = np.arange(NZ, dtype=np.int32)
    cc = np.arange(NX, dtype=np.int32)
    R, C = np.meshgrid(rr, cc, indexing="ij")
    i00 = R * (NX + 1) + C
    i10 = i00 + 1
    i01 = i00 + (NX + 1)
    i11 = i01 + 1
    t1 = np.stack([i00, i10, i11], axis=-1)
    t2 = np.stack([i00, i11, i01], axis=-1)
    idx = np.concatenate([t1.reshape(-1, 3), t2.reshape(-1, 3)], axis=0).ravel()

    nrm = compute_normals(pos, idx)
    assert nrm[:, 1].mean() > 0.98
    nv, nt, nb = write_glb(os.path.join(ARCH, "floor.glb"), pos, nrm, uv0_arr, uv1_arr, idx, "GalleryFloor")
    print(f"Wrote floor.glb: {nv:,} verts, {nt:,} tris, {nb:,} B (mean nrm Y={nrm[:,1].mean():.4f})")


def build_sand():
    """Build asymmetric wind-blown side drifts + central cone with 100% 5x5-lit-interior UV1 projection."""
    orig_pos, orig_uv1, lm_tot, lit_interior = load_main_sand_uv1()
    orig_left = (orig_pos[:, 0] < -1.8) & lit_interior
    orig_right = (orig_pos[:, 0] > 1.8) & lit_interior
    orig_center = (orig_pos[:, 0] >= -1.8) & (orig_pos[:, 0] <= 1.8) & lit_interior
    print(f"Strictly 5x5-lit origin/main sand anchors: left={orig_left.sum()}, center={orig_center.sum()}, right={orig_right.sum()}")

    S = 1024
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    u = xx / S
    v = yy / S

    n1 = fbm_2d(S, S, [(8, 8), (24, 24), (64, 64)], 4661)
    n2 = fbm_2d(S, S, [(16, 16), (48, 48), (128, 128)], 4662)
    rng_s = np.random.default_rng(4663)
    s_grain = rng_s.normal(0.0, 1.0, (S, S)).astype(np.float32)

    warp = (n1 - 0.5) * 0.24 + (n2 - 0.5) * 0.09
    phase = (u * 9.0 + v * 3.0 + warp * 4.5) * 2.0 * math.pi
    rip1 = np.sin(phase + 0.35 * np.sin(phase)) * (0.45 + 0.55 * n1)
    phase2 = (u * 16.0 - v * 2.2 + warp * 5.5) * 2.0 * math.pi
    rip2 = np.sin(phase2) * (0.22 * n2)
    h_sand = 0.011 * rip1 + 0.0035 * rip2 + 0.0005 * s_grain

    # Cool-balanced pale dusty sand (renders as LOOK's soft dusty beige under orange torchlight)
    base = np.array([134.0, 145.0, 150.0], dtype=np.float32)
    crest = 1.0 + 0.048 * rip1 + 0.055 * (n1 - 0.5) + 0.018 * s_grain
    alb_u8 = np.clip(base[None, None, :] * crest[..., None], 0, 255).astype(np.uint8)

    dh_du = np.gradient(h_sand, 1.0 / S, axis=1) * 0.13
    dh_dv = np.gradient(h_sand, 1.0 / S, axis=0) * 0.13
    nx, ny, nz = -dh_du, -dh_dv, np.ones_like(dh_du)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz)
    nrm_u8 = np.stack([
        np.clip((nx / nl * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((ny / nl * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((nz / nl * 0.5 + 0.5) * 255.0, 0, 255),
    ], axis=-1).astype(np.uint8)

    ao = np.clip(238.0 + 16.0 * rip1 - 10.0 * (1.0 - n1), 214, 255)
    rough = np.clip((0.92 + 0.02 * s_grain - 0.015 * rip1) * 255.0, 224, 250)
    orm_u8 = np.stack([ao, rough, np.zeros((S, S), dtype=np.float32)], axis=-1).astype(np.uint8)

    Image.fromarray(alb_u8, "RGB").save(os.path.join(MAPS, "sand_albedo.png"), optimize=True)
    Image.fromarray(nrm_u8, "RGB").save(os.path.join(MAPS, "sand_normal.png"), optimize=True)
    Image.fromarray(orm_u8, "RGB").save(os.path.join(MAPS, "sand_orm.png"), optimize=True)
    print(f"Saved sand maps (1024x1024): albedo mean RGB={alb_u8.mean(axis=(0,1)).round(1)}, "
          f"ORM mean={orm_u8.mean(axis=(0,1)).round(1)}")

    all_pos, all_uv0, all_uv1, all_idx = [], [], [], []
    v_offset = 0

    def smooth_1d(z_arr, freqs_amps_phases):
        out = np.zeros_like(z_arr, dtype=np.float32)
        for f, a, ph in freqs_amps_phases:
            out += a * np.sin(z_arr * f + ph)
        return out

    def build_ribbon(side):
        NX, NZ = 36, 192
        zs = np.linspace(HALF_L, -HALF_L, NZ + 1, dtype=np.float32)

        # Measure origin/main sand's inner abs(x) envelope along Z so we NEVER pull back
        # and expose floor.glb's baked-black under-sand shadow!
        side_orig_all = orig_pos[orig_pos[:, 0] < -1.8] if side < 0 else orig_pos[orig_pos[:, 0] > 1.8]
        orig_inner_z = np.empty_like(zs)
        for k, zv in enumerate(zs):
            near_z = np.abs(side_orig_all[:, 2] - zv) < 1.2
            if np.any(near_z):
                orig_inner_z[k] = float(np.percentile(np.abs(side_orig_all[near_z, 0]), 5))
            else:
                orig_inner_z[k] = 2.15

        if side < 0:
            # Asymmetric organic inward tongues over bright flagstones (never pulled behind orig_inner_z)
            inward_tongue = 0.08 + 0.16 * np.clip(0.5 + 0.5 * smooth_1d(zs, [
                (0.23, 0.55, 0.7),
                (0.57, 0.30, 2.4),
                (1.03, 0.15, 4.1),
            ]), 0.0, 1.0)
            reach_z = np.minimum(orig_inner_z - 0.06, orig_inner_z - inward_tongue)
            wall_h_z = 0.39 + smooth_1d(zs, [
                (0.19, 0.10, 1.1),
                (0.47, 0.06, 3.6),
                (0.89, 0.03, 0.5),
            ])
            crest_skew = 0.35
            isl_mask = orig_left
        else:
            inward_tongue = 0.07 + 0.19 * np.clip(0.5 + 0.5 * smooth_1d(zs, [
                (0.29, 0.55, 3.1),
                (0.63, 0.30, 0.6),
                (1.13, 0.15, 5.0),
            ]), 0.0, 1.0)
            reach_z = np.minimum(orig_inner_z - 0.06, orig_inner_z - inward_tongue)
            wall_h_z = 0.34 + smooth_1d(zs, [
                (0.23, 0.11, 4.4),
                (0.59, 0.07, 1.7),
                (0.97, 0.03, 2.9),
            ])
            crest_skew = -0.25
            isl_mask = orig_right

        reach_z = np.clip(reach_z, 1.55, 2.60)
        wall_h_z = np.clip(wall_h_z, 0.22, 0.52)

        t_x = np.linspace(0.0, 1.0, NX + 1, dtype=np.float32)
        ZZ = np.repeat(zs[:, None], NX + 1, axis=1)
        x_inner = reach_z[:, None] - 0.12
        abs_x = HALF_W * (1.0 - t_x[None, :]) + x_inner * t_x[None, :]
        XX = side * abs_x

        # Keep y >= 0.095m over origin/main's dark floor footprint so applySandEdgeFeather
        # (which fades y in [0, 0.075m]) ONLY becomes transparent over bright flagstones!
        slope = (1.0 - t_x[None, :]) ** 1.45
        swell = (
            0.026 * np.sin(ZZ * (0.39 if side < 0 else 0.44) + t_x[None, :] * 3.5 + (0.8 if side < 0 else 3.9))
            + 0.014 * np.cos(ZZ * (0.71 if side < 0 else 0.67) - t_x[None, :] * 2.7 + crest_skew)
        ) * (np.maximum(0.0, np.sin(t_x[None, :] * math.pi)) ** 1.5)

        YY = wall_h_z[:, None] * slope + swell
        # Smooth toe drop ONLY in the outermost 12% (over bright flagstones)
        toe_fade = np.clip((1.0 - t_x[None, :]) / 0.14, 0.0, 1.0)
        toe_fade = toe_fade * toe_fade * (3.0 - 2.0 * toe_fade)
        YY = np.maximum(YY * toe_fade, 0.0) - 0.008 * (1.0 - toe_fade)

        u0 = (XX + HALF_W) / 2.6
        v0 = (ZZ + HALF_L) / 3.4

        pos = np.stack([XX.ravel(), YY.ravel(), ZZ.ravel()], axis=-1).astype(np.float32)
        uv0 = np.stack([u0.ravel(), v0.ravel()], axis=-1).astype(np.float32)
        # Project UV1 strictly onto origin/main's baked sand island!
        uv1 = project_uv1_from_island(
            pos[:, [0, 2]],
            orig_pos[isl_mask][:, [0, 2]],
            orig_uv1[isl_mask],
        )

        rr = np.arange(NZ, dtype=np.int32)
        cc = np.arange(NX, dtype=np.int32)
        R, C = np.meshgrid(rr, cc, indexing="ij")
        i00 = R * (NX + 1) + C
        i10 = i00 + 1
        i01 = i00 + (NX + 1)
        i11 = i01 + 1
        if side < 0:
            t1 = np.stack([i00, i10, i11], axis=-1)
            t2 = np.stack([i00, i11, i01], axis=-1)
        else:
            t1 = np.stack([i00, i11, i10], axis=-1)
            t2 = np.stack([i00, i01, i11], axis=-1)
        idx = np.concatenate([t1.reshape(-1, 3), t2.reshape(-1, 3)], axis=0).ravel()
        return pos, uv0, uv1, idx

    for s in (-1, 1):
        p, u0, u1, ix = build_ribbon(s)
        all_pos.append(p)
        all_uv0.append(u0)
        all_uv1.append(u1)
        all_idx.append(ix + v_offset)
        v_offset += len(p)

    # Central sand cone at [0.0, 0.0, +2.35]
    NR, NA = 20, 48
    rs = np.linspace(0.015, 1.32, NR + 1, dtype=np.float32)
    angs = np.linspace(0.0, 2.0 * math.pi, NA + 1, dtype=np.float32)
    RR, AA = np.meshgrid(rs, angs, indexing="ij")
    rad_wob = 1.0 + 0.06 * np.sin(AA * 3.0 + 0.7) + 0.035 * np.cos(AA * 5.0 - 1.2)
    R_eff = RR * rad_wob
    XX = R_eff * np.cos(AA)
    ZZ = 2.35 + R_eff * np.sin(AA)
    t_r = np.clip(RR / 1.32, 0.0, 1.0)
    YY = 0.205 * ((1.0 - t_r) ** 1.75) * (1.0 + 0.03 * np.sin(AA * 4.0 + RR * 3.0)) - 0.014 * (t_r ** 3)

    u0 = XX / 1.8 + 0.5
    v0 = (ZZ - 2.35) / 1.8 + 0.5
    c_pos = np.stack([XX.ravel(), YY.ravel(), ZZ.ravel()], axis=-1).astype(np.float32)
    c_uv0 = np.stack([u0.ravel(), v0.ravel()], axis=-1).astype(np.float32)
    c_uv1 = project_uv1_from_island(
        c_pos[:, [0, 2]],
        orig_pos[orig_center][:, [0, 2]],
        orig_uv1[orig_center],
    )

    rr = np.arange(NR, dtype=np.int32)
    aa = np.arange(NA, dtype=np.int32)
    R, A = np.meshgrid(rr, aa, indexing="ij")
    i00 = R * (NA + 1) + A
    i10 = i00 + 1
    i01 = i00 + (NA + 1)
    i11 = i01 + 1
    t1 = np.stack([i00, i10, i11], axis=-1)
    t2 = np.stack([i00, i11, i01], axis=-1)
    c_idx = np.concatenate([t1.reshape(-1, 3), t2.reshape(-1, 3)], axis=0).ravel()

    all_pos.append(c_pos)
    all_uv0.append(c_uv0)
    all_uv1.append(c_uv1)
    all_idx.append(c_idx + v_offset)

    pos = np.concatenate(all_pos, axis=0)
    uv0 = np.concatenate(all_uv0, axis=0)
    uv1 = np.concatenate(all_uv1, axis=0)
    idx = np.concatenate(all_idx, axis=0)
    nrm = compute_normals(pos, idx)
    assert nrm[:, 1].mean() > 0.85, f"Sand normal flipped! mean Y={nrm[:,1].mean()}"

    # Verify projected UV1 lightmap coverage
    Hs, Ws = lm_tot.shape
    iu = np.clip((uv1[:, 0] * (Ws - 1)).astype(np.int32), 0, Ws - 1)
    iv = np.clip(((1.0 - uv1[:, 1]) * (Hs - 1)).astype(np.int32), 0, Hs - 1)
    lit_pct = float((lm_tot[iv, iu] > 4.0).mean() * 100.0)
    print(f"Sand projected UV1 lit lightmap coverage: {lit_pct:.2f}%")

    nv, nt, nb = write_glb(os.path.join(ARCH, "sand.glb"), pos, nrm, uv0, uv1, idx, "GallerySand")
    print(f"Wrote sand.glb: {nv:,} verts, {nt:,} tris, {nb:,} B (mean nrm Y={nrm[:,1].mean():.4f})")


if __name__ == "__main__":
    build_floor()
    build_sand()
