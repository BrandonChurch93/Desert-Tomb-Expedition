"""
Round 50B: Two independent, cleanly separated treatments on agent/gallery-r50b-near-plinths:
  --mode c1_plinth : Nearest-Two Statue Bases ONLY (L1 & R1 at z=-75.4, sand untouched!).
                     1) Subdivides 016fa8c5 plinth.glb (30 -> 480 tris, exact UV0 & UV1 preserved)
                        into two asymmetric meshes (plinth_near_l.glb & plinth_near_r.glb) with
                        real 3D silhouette-changing edge chips along the exposed aisle & front
                        arrises (central statue bearing pad untouched). Rough tier stays on
                        original 30-tri plinth.glb via tierSwaps -> zero rough-budget increase!
                     2) Derives plinth_near_{albedo,normal,orm}.png directly from 016fa8c5 plinth
                        maps so 100% of carved-limestone masonry grain is preserved, shifted to
                        approved LOOK's cooler weathered grey-ashlar limestone tone.
  --mode c2_sand   : Lower, Uneven Sand Lap ONLY (plinths untouched!).
                     In-place displacement on 016fa8c5 sand.glb (29,568 tris) and sand_rough.glb
                     (4,512 tris -> exact 8,608 rough tris): dips low (+0.010..+0.025 m) across
                     mid-plinth faces so lower stone & contact shadow stay crisp and readable,
                     and rises unevenly (+0.045..+0.068 m) at corners/pillar pockets, keeping
                     the central runner and paving joints 100% clear (|x| < 1.85 m untouched).
"""
import argparse
import io
import json
import math
import os
import struct
import subprocess
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
import r46b_floor_sand_build as r46

ARCH = r46.ARCH
MAPS = os.path.join(ARCH, "maps")


def _git_bytes(rev, repo_path):
    return subprocess.check_output(["git", "show", f"{rev}:{repo_path}"])


def _read_glb_full(data):
    c0_len, _ = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20 : 20 + c0_len].decode("utf-8"))
    c1_off = 20 + c0_len
    c1_len, _ = struct.unpack_from("<II", data, c1_off)
    bin_data = data[c1_off + 8 : c1_off + 8 + c1_len]

    def acc(i):
        a = gltf["accessors"][i]
        bv = gltf["bufferViews"][a["bufferView"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        cnt = a["count"]
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a["componentType"]]
        dm = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        arr = np.frombuffer(bin_data, dtype=dt, count=cnt * dm, offset=off).copy()
        return arr.reshape(cnt, dm) if dm > 1 else arr

    p = gltf["meshes"][0]["primitives"][0]
    return (
        acc(p["attributes"]["POSITION"]),
        acc(p["attributes"]["NORMAL"]),
        acc(p["attributes"]["TEXCOORD_0"]),
        acc(p["attributes"]["TEXCOORD_1"]),
        acc(p["indices"]).reshape(-1, 3),
    )


def _subdivide_mesh(pos, nrm, uv0, uv1, tris, n=4):
    """Exact n x n barycentric subdivision of every triangle, preserving UV0 and UV1."""
    out_pos, out_nrm, out_uv0, out_uv1, out_tris = [], [], [], [], []
    base = 0
    for tri in tris:
        i0, i1, i2 = int(tri[0]), int(tri[1]), int(tri[2])
        p0, p1, p2 = pos[i0], pos[i1], pos[i2]
        n0, n1, n2 = nrm[i0], nrm[i1], nrm[i2]
        u0, u1, u2 = uv0[i0], uv0[i1], uv0[i2]
        l0, l1, l2 = uv1[i0], uv1[i1], uv1[i2]

        grid = {}
        for a in range(n + 1):
            for b in range(n + 1 - a):
                c = n - a - b
                wa, wb, wc = a / n, b / n, c / n
                vp = wa * p0 + wb * p1 + wc * p2
                vn = wa * n0 + wb * n1 + wc * n2
                nl = np.linalg.norm(vn)
                if nl > 1e-6:
                    vn = vn / nl
                vu0 = wa * u0 + wb * u1 + wc * u2
                vu1 = wa * l0 + wb * l1 + wc * l2
                grid[(a, b)] = base
                out_pos.append(vp)
                out_nrm.append(vn)
                out_uv0.append(vu0)
                out_uv1.append(vu1)
                base += 1

        for a in range(n):
            for b in range(n - a):
                v00 = grid[(a, b)]
                v10 = grid[(a + 1, b)]
                v01 = grid[(a, b + 1)]
                out_tris.append([v00, v10, v01])
                if a + b + 1 < n:
                    v11 = grid[(a + 1, b + 1)]
                    out_tris.append([v10, v11, v01])

    return (
        np.array(out_pos, dtype=np.float32),
        np.array(out_nrm, dtype=np.float32),
        np.array(out_uv0, dtype=np.float32),
        np.array(out_uv1, dtype=np.float32),
        np.array(out_tris, dtype=np.uint32),
    )


def _carve_chips_on_plinth(pos, nrm, tris, chips):
    """
    Carve real 3D silhouette-changing angular stone chips into a subdivided plinth mesh.
    Each chip is (cx, cy, cz, rx, ry, rz, depth, dir_vec) in plinth local space
    (x in [-0.80, 0.80], y in [-0.35, 0.35], z in [-0.60, 0.60]).
    Preserves the central statue bearing pad (|x| < 0.54, |z| < 0.40, y > 0.22).
    """
    p = pos.copy()
    displaced = np.zeros(len(p), dtype=np.float32)

    for (cx, cy, cz, rx, ry, rz, depth, dvec) in chips:
        dv = np.array(dvec, dtype=np.float32)
        dv = dv / max(float(np.linalg.norm(dv)), 1e-6)
        dx = (p[:, 0] - cx) / rx
        dy = (p[:, 1] - cy) / ry
        dz = (p[:, 2] - cz) / rz
        # Slightly faceted ellipsoidal fracture pocket (angular stone spall, not a soft bubble!)
        r = np.sqrt(dx * dx + dy * dy + dz * dz)
        # Protect central statue bearing pad
        in_pad = (np.abs(p[:, 0]) < 0.54) & (np.abs(p[:, 2]) < 0.40) & (p[:, 1] > 0.22)
        m = (r < 1.0) & (~in_pad)
        if not np.any(m):
            continue
        # Crisp angular spall profile: flat fractured bevel inside r < 0.55, steep rim out to 1.0
        t = np.clip(1.0 - r[m], 0.0, 1.0)
        # Faceted fracture modulation
        fac = 0.85 + 0.15 * np.sin(p[m, 0] * 31.0 + p[m, 1] * 27.0 + p[m, 2] * 23.0)
        amt = depth * (t ** 0.72) * fac
        p[m] += amt[:, None] * dv[None, :]
        displaced[m] = np.maximum(displaced[m], amt)

    # Recompute crisp face-weighted normals on chipped triangles while keeping intact faces clean
    v0, v1, v2 = p[tris[:, 0]], p[tris[:, 1]], p[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    new_nrm = np.zeros_like(p)
    np.add.at(new_nrm, tris[:, 0], fn)
    np.add.at(new_nrm, tris[:, 1], fn)
    np.add.at(new_nrm, tris[:, 2], fn)
    nl = np.linalg.norm(new_nrm, axis=1, keepdims=True)
    new_nrm = new_nrm / np.maximum(nl, 1e-6)

    # Blend smoothly only where vertices were displaced (chipped scar gets true fractured normal!)
    blend = np.clip(displaced / 0.008, 0.0, 1.0)[:, None]
    out_nrm = nrm * (1.0 - blend) + new_nrm * blend
    out_nrm = out_nrm / np.maximum(np.linalg.norm(out_nrm, axis=1, keepdims=True), 1e-6)
    return p, out_nrm, int((displaced > 0.004).sum()), float(displaced.max())


def build_c1_near_plinths():
    """Change 1 ALONE: cooler ashlar maps (preserving 016fa8c5 grain) + chipped near-plinth GLBs."""
    # 1) Build plinth_near_l.glb & plinth_near_r.glb from 016fa8c5 plinth.glb
    orig_glb = _git_bytes("016fa8c5", "public/assets/gallery/architecture/plinth.glb")
    pos0, nrm0, uv0_0, uv1_0, tris0 = _read_glb_full(orig_glb)
    # n=8 gives 1,920 tris per near plinth in film tier (~20cm x 15cm x 8.7cm grid) for crisp angular chips;
    # rough tier swaps back to 30-tri plinth.glb -> zero rough-budget impact!
    s_pos, s_nrm, s_uv0, s_uv1, s_tris = _subdivide_mesh(pos0, nrm0, uv0_0, uv1_0, tris0, n=8)

    # Left nearest plinth ('Plinth, left 1', turnYDeg=0, pos=[-3.45, -3.15, -75.4]):
    #   world aisle (+X) = local +X (+0.80)
    #   world camera front (+Z) = local +Z (+0.60)
    chips_left = [
        # 1. Localized upper front-aisle corner spall (crisp angular bite, not a full-height chamfer!)
        (+0.80, +0.34, +0.60, 0.22, 0.16, 0.20, 0.095, [-0.66, -0.50, -0.56]),
        # 2. Aisle-facing top arris fracture notch (breaks top-right silhouette in LOOK & closeup)
        (+0.80, +0.35, -0.06, 0.14, 0.11, 0.22, 0.072, [-0.78, -0.62, 0.00]),
        # 3. Camera-facing front top-edge chip (breaks front top lip silhouette)
        (+0.18, +0.35, +0.60, 0.20, 0.11, 0.14, 0.068, [0.00, -0.62, -0.78]),
        # 4. Small lower front-aisle corner knock (distinct from upper spall, leaves straight vertical arris between them)
        (+0.80, -0.14, +0.60, 0.14, 0.12, 0.14, 0.058, [-0.72, 0.08, -0.69]),
    ]

    # Right nearest plinth ('Plinth, right 1', turnYDeg=180, pos=[+3.45, -3.15, -75.4]):
    #   Because turnYDeg=180 maps local (x, z) -> world (-x, -z):
    #   world aisle (-X)        = local +X (+0.80)
    #   world camera front (+Z) = local -Z (-0.60)
    #   Asymmetric placements vs Left-1 ("nothing twice"!)
    chips_right = [
        # 1. Localized weathered upper front-aisle corner spall (matches approved LOOK's right plinth corner!)
        (+0.80, +0.33, -0.60, 0.24, 0.18, 0.22, 0.105, [-0.64, -0.50, +0.58]),
        # 2. Aisle-facing top arris fracture (offset further back than Left-1 -> local +Z)
        (+0.80, +0.35, +0.16, 0.15, 0.12, 0.24, 0.076, [-0.78, -0.62, 0.00]),
        # 3. Camera-facing front top-edge notch (offset toward center-right -> local +0.28)
        (+0.28, +0.35, -0.60, 0.22, 0.11, 0.14, 0.070, [0.00, -0.60, +0.80]),
        # 4. Distinct lower-mid vertical corner chip on front-aisle arris
        (+0.80, -0.06, -0.60, 0.15, 0.13, 0.15, 0.062, [-0.71, -0.04, +0.70]),
    ]

    for fname, name_tag, chips in [
        ("plinth_near_l.glb", "plinth_near_l", chips_left),
        ("plinth_near_r.glb", "plinth_near_r", chips_right),
    ]:
        cp, cn, ndisp, maxd = _carve_chips_on_plinth(s_pos, s_nrm, s_tris, chips)
        out_path = os.path.join(ARCH, fname)
        r46.write_glb(out_path, cp, cn, s_uv0, s_uv1, s_tris.reshape(-1), name_tag)
        print(
            f"Wrote {fname}: verts={len(cp)}, tris={len(s_tris)}, chipped_verts={ndisp}, "
            f"max_chip={maxd*100:.1f}cm, {os.path.getsize(out_path):,} B"
        )

    # 2) Build cooler ashlar limestone maps preserving 100% of 016fa8c5 masonry grain!
    TW, TH = 1024, 1024
    orig_alb = np.asarray(
        Image.open(io.BytesIO(_git_bytes("016fa8c5", "public/assets/gallery/architecture/maps/plinth_albedo.png")))
        .convert("RGB")
        .resize((TW, TH), Image.Resampling.LANCZOS),
        dtype=np.float32,
    )
    orig_nrm = np.asarray(
        Image.open(io.BytesIO(_git_bytes("016fa8c5", "public/assets/gallery/architecture/maps/plinth_normal.png")))
        .convert("RGB")
        .resize((TW, TH), Image.Resampling.LANCZOS),
        dtype=np.float32,
    )
    orig_orm = np.asarray(
        Image.open(io.BytesIO(_git_bytes("016fa8c5", "public/assets/gallery/architecture/maps/plinth_orm.png")))
        .convert("RGB")
        .resize((TW, TH), Image.Resampling.LANCZOS),
        dtype=np.float32,
    )

    # Desaturate warm orange-tan by 52% toward neutral luma & shift toward cooler weathered ashlar
    # (approved LOOK has cooler grey-buff limestone under warm torchlight: R/B ~2.0 vs base ~5.2)
    lum = 0.299 * orig_alb[..., 0] + 0.587 * orig_alb[..., 1] + 0.114 * orig_alb[..., 2]
    desat = orig_alb * 0.48 + lum[..., None] * 0.52
    # Preserve and slightly crisp the carved masonry texture micro-contrast
    mean_d = desat.mean(axis=(0, 1), keepdims=True)
    desat = mean_d + (desat - mean_d) * 1.08
    # Cool ashlar spectral balance (counters warm torch orange without looking painted blue)
    cool_gain = np.array([0.80, 0.89, 1.06], dtype=np.float32)
    albedo = desat * cool_gain[None, None, :]

    # Rasterize plinth 3D positions onto UV0 to add subtle pale freshly-chipped stone along arrises
    px_pos = np.zeros((TH, TW, 3), dtype=np.float32)
    px_nrm = np.zeros((TH, TW, 3), dtype=np.float32)
    px_cov = np.zeros((TH, TW), dtype=np.bool_)
    for tri in tris0:
        p0, p1, p2 = pos0[tri[0]], pos0[tri[1]], pos0[tri[2]]
        n0, n1, n2 = nrm0[tri[0]], nrm0[tri[1]], nrm0[tri[2]]
        u0, u1, u2 = uv0_0[tri[0]], uv0_0[tri[1]], uv0_0[tri[2]]
        x0, y0 = u0[0] * (TW - 1), u0[1] * (TH - 1)
        x1, y1 = u1[0] * (TW - 1), u1[1] * (TH - 1)
        x2, y2 = u2[0] * (TW - 1), u2[1] * (TH - 1)
        xmin, xmax = max(0, int(math.floor(min(x0, x1, x2))) - 2), min(TW - 1, int(math.ceil(max(x0, x1, x2))) + 2)
        ymin, ymax = max(0, int(math.floor(min(y0, y1, y2))) - 2), min(TH - 1, int(math.ceil(max(y0, y1, y2))) + 2)
        denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if xmax < xmin or ymax < ymin or abs(denom) < 1e-8:
            continue
        yy, xx = np.mgrid[ymin : ymax + 1, xmin : xmax + 1]
        w0 = ((y1 - y2) * (xx - x2) + (x2 - x1) * (yy - y2)) / denom
        w1 = ((y2 - y0) * (xx - x2) + (x0 - x2) * (yy - y2)) / denom
        w2 = 1.0 - w0 - w1
        m = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
        if not np.any(m):
            continue
        sub_p = w0[m, None] * p0 + w1[m, None] * p1 + w2[m, None] * p2
        sub_n = w0[m, None] * n0 + w1[m, None] * n1 + w2[m, None] * n2
        sub_n = sub_n / np.maximum(np.linalg.norm(sub_n, axis=-1, keepdims=True), 1e-6)
        px_pos[ymin : ymax + 1, xmin : xmax + 1][m] = sub_p
        px_nrm[ymin : ymax + 1, xmin : xmax + 1][m] = sub_n
        px_cov[ymin : ymax + 1, xmin : xmax + 1][m] = True

    n_chip = r46.fbm_2d(TH, TW, [(32, 32), (84, 84)], 5001)
    dx_e = np.maximum(0.0, 0.80 - np.abs(px_pos[..., 0]))
    dy_t = np.maximum(0.0, 0.35 - px_pos[..., 1])
    dz_e = np.maximum(0.0, 0.60 - np.abs(px_pos[..., 2]))
    is_top = np.abs(px_nrm[..., 1]) > 0.65
    is_xf = np.abs(px_nrm[..., 0]) > 0.65
    is_zf = np.abs(px_nrm[..., 2]) > 0.65
    d_arris = np.full((TH, TW), 0.50, dtype=np.float32)
    d_arris = np.where(is_top, np.minimum(dx_e, dz_e), d_arris)
    d_arris = np.where(is_xf, np.minimum(dz_e, dy_t), d_arris)
    d_arris = np.where(is_zf, np.minimum(dx_e, dy_t), d_arris)

    edge_t = np.clip(1.0 - d_arris / 0.055, 0.0, 1.0) * px_cov.astype(np.float32)
    fresh_chip = edge_t * np.clip((n_chip - 0.44) * 2.2, 0.0, 1.0)
    pale_ashlar = np.array([154.0, 152.0, 146.0], dtype=np.float32)
    albedo = albedo * (1.0 - 0.28 * fresh_chip[..., None]) + pale_ashlar * (0.28 * fresh_chip[..., None])

    # Keep 100% of original normal map relief; slightly drier matte ashlar roughness (0.82..0.95)
    ao = np.clip(orig_orm[..., 0] / 255.0, 0.45, 0.99)
    rough = np.clip((orig_orm[..., 1] / 255.0) * 0.85 + 0.14 + 0.04 * edge_t, 0.78, 0.96)
    orm_u8 = np.stack([
        (ao * 255.0).astype(np.uint8),
        (rough * 255.0).astype(np.uint8),
        np.zeros((TH, TW), dtype=np.uint8),
    ], axis=-1)
    alb_u8 = np.clip(albedo, 0, 255).astype(np.uint8)
    nrm_u8 = np.clip(orig_nrm, 0, 255).astype(np.uint8)

    Image.fromarray(alb_u8, "RGB").save(os.path.join(MAPS, "plinth_near_albedo.png"), optimize=True)
    Image.fromarray(nrm_u8, "RGB").save(os.path.join(MAPS, "plinth_near_normal.png"), optimize=True)
    Image.fromarray(orm_u8, "RGB").save(os.path.join(MAPS, "plinth_near_orm.png"), optimize=True)
    print(
        f"Wrote plinth_near_{{albedo,normal,orm}}.png: albedo mean RGB={alb_u8.mean(axis=(0,1)).round(1)}, "
        f"AO mean={ao.mean():.2f}, rough mean={rough.mean():.2f}"
    )


def _displace_low_uneven_sand(rev, repo_path, local_plinths):
    """Change 2 ALONE: lower, uneven sand lap (+0.010..+0.068 m) dipping low on mid-faces
    so lower stone & contact shadow stay crisp, and keeping central runner (|x|<1.85 m) 100% clear."""
    data = _git_bytes(rev, repo_path)
    c0_len, _ = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20 : 20 + c0_len].decode("utf-8"))
    c1_off = 20 + c0_len
    c1_len, _ = struct.unpack_from("<II", data, c1_off)
    bin_data = bytearray(data[c1_off + 8 : c1_off + 8 + c1_len])

    def acc_slice(i):
        a = gltf["accessors"][i]
        bv = gltf["bufferViews"][a["bufferView"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        cnt = a["count"]
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a["componentType"]]
        dm = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        nbytes = cnt * dm * np.dtype(dt).itemsize
        arr = np.frombuffer(bin_data, dtype=dt, count=cnt * dm, offset=off).copy()
        return (arr.reshape(cnt, dm) if dm > 1 else arr), off, nbytes, a

    p = gltf["meshes"][0]["primitives"][0]
    pos, pos_off, pos_nb, pos_acc = acc_slice(p["attributes"]["POSITION"])
    nrm, nrm_off, nrm_nb, nrm_acc = acc_slice(p["attributes"]["NORMAL"])
    idx, _, _, _ = acc_slice(p["indices"])
    tris = idx.reshape(-1, 3)

    xs = pos[:, 0]
    ys = pos[:, 1].copy()
    zs = pos[:, 2]
    ax = np.abs(xs)

    # Strict runner & paving-joint clearance: ZERO lift inside |x| < 1.85 m!
    runner_guard = np.clip((ax - 1.85) / 0.42, 0.0, 1.0)
    runner_guard = runner_guard * runner_guard * (3.0 - 2.0 * runner_guard)

    h_lap = np.zeros(len(pos), dtype=np.float32)
    for (px, pz, hx, hz, is_near, is_broken) in local_plinths:
        same_side = (xs * px) > 0.0
        dx = np.abs(xs - px) - hx
        dz = np.abs(zs - pz) - hz
        d_out = np.hypot(np.maximum(dx, 0.0), np.maximum(dz, 0.0))
        mask = same_side & (d_out < 0.85)
        if not np.any(mask):
            continue
        xm = xs[mask]
        zm = zs[mask]
        dm = d_out[mask]

        # Uneven profile: LOW across the center of the aisle face (|z - pz| < 0.30 -> 0.30x)
        # so the lower plinth face & contact shadow remain crisp and readable,
        # rising unevenly at the windward/leeward corners & pillar gaps!
        z_rel = np.abs(zm - pz) / hz  # 0 at face center, 1 at front/back corners
        corner_mound = 0.28 + 0.72 * np.clip((z_rel - 0.32) / 0.68, 0.0, 1.0) ** 1.25
        # Asymmetric windward vs leeward bias (different per side & bay)
        wind_asym = np.where((zm - pz) * (1.0 if px > 0 else -1.0) > -0.10, 1.12, 0.76)
        # Fine organic wind-scoured unevenness (never uniform!)
        uneven = 0.78 + 0.22 * np.sin(zm * 3.1 + xm * 2.4 + (1.2 if px > 0 else 0.0))
        peak = (0.062 if is_near else 0.050) * (0.65 if is_broken else 1.0)
        # Tighter decay (sigma=0.25m) so sand laps closely against plinth corners without encroaching on paving joints
        lap = peak * corner_mound * wind_asym * uneven * np.exp(-(dm * dm) / (2.0 * 0.25 * 0.25))
        h_lap[mask] = np.maximum(h_lap[mask], lap.astype(np.float32))

    toe_keep = np.clip((ys - 0.006) / 0.025, 0.0, 1.0)
    toe_keep = toe_keep * toe_keep * (3.0 - 2.0 * toe_keep)
    delta_y = h_lap * runner_guard * toe_keep
    pos[:, 1] = ys + delta_y

    # Recompute smooth area-weighted vertex normals where displaced
    new_nrm = np.zeros_like(pos)
    v0, v1, v2 = pos[tris[:, 0]], pos[tris[:, 1]], pos[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    np.add.at(new_nrm, tris[:, 0], fn)
    np.add.at(new_nrm, tris[:, 1], fn)
    np.add.at(new_nrm, tris[:, 2], fn)
    nl = np.linalg.norm(new_nrm, axis=1, keepdims=True)
    new_nrm = new_nrm / np.maximum(nl, 1e-6)
    blend = np.clip(delta_y / 0.012, 0.0, 1.0)[:, None]
    out_nrm = nrm * (1.0 - blend) + new_nrm * blend
    out_nrm = out_nrm / np.maximum(np.linalg.norm(out_nrm, axis=1, keepdims=True), 1e-6)

    bin_data[pos_off : pos_off + pos_nb] = pos.astype(np.float32).tobytes()
    bin_data[nrm_off : nrm_off + nrm_nb] = out_nrm.astype(np.float32).tobytes()
    pos_acc["min"] = [float(x) for x in pos.min(axis=0)]
    pos_acc["max"] = [float(x) for x in pos.max(axis=0)]
    nrm_acc["min"] = [float(x) for x in out_nrm.min(axis=0)]
    nrm_acc["max"] = [float(x) for x in out_nrm.max(axis=0)]

    jbytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(jbytes) % 4:
        jbytes += b" "
    while len(bin_data) % 4:
        bin_data += b"\x00"
    total_len = 12 + 8 + len(jbytes) + 8 + len(bin_data)
    out = bytearray()
    out += struct.pack("<4sII", b"glTF", 2, total_len)
    out += struct.pack("<II", len(jbytes), 0x4E4F534A)
    out += jbytes
    out += struct.pack("<II", len(bin_data), 0x004E4942)
    out += bin_data
    with open(repo_path, "wb") as f:
        f.write(out)
    print(
        f"Wrote {os.path.basename(repo_path)} (R50B C2 low uneven sand lap): "
        f"verts={len(pos):,}, tris={len(tris):,}, displaced={(delta_y > 0.002).sum():,}, "
        f"max_dy={delta_y.max():.3f}m, max_Y={pos[:,1].max():.3f}m, {len(out):,} B"
    )


def build_c2_sand():
    with open(os.path.join(ARCH, "placement.json")) as f:
        pl = json.load(f)
    sand_pos = next(p["position"] for p in pl["placements"] if p["part"] == "sand")
    plinths = [p for p in pl["placements"] if p["part"] in ("plinth", "plinth_broken")]
    local_plinths = []
    for p in plinths:
        lx = p["position"][0] - sand_pos[0]
        lz = p["position"][2] - sand_pos[2]
        local_plinths.append((lx, lz, 0.80, 0.60, p["position"][2] > -76.0, p["part"] == "plinth_broken"))
    _displace_low_uneven_sand("016fa8c5", "public/assets/gallery/architecture/sand.glb", local_plinths)
    _displace_low_uneven_sand("016fa8c5", "public/assets/gallery/architecture/sand_rough.glb", local_plinths)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["c1_plinth", "c2_sand", "combined"], required=True)
    args = ap.parse_args()
    if args.mode in ("c1_plinth", "combined"):
        build_c1_near_plinths()
    if args.mode in ("c2_sand", "combined"):
        build_c2_sand()


if __name__ == "__main__":
    main()
