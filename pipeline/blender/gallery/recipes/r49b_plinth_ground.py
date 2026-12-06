"""
Round 49B: Grounding, chipped stone edges, and accumulated sand around Gallery plinth bases.
Supports two materially distinct, cleanly separated modes:
  --mode treatA : Material/UV ONLY (zero geometry changes).
                  Rebuilds plinth_albedo.png, plinth_normal.png, plinth_orm.png (1024x1024)
                  by rasterizing plinth.glb's exact 3D coordinates & edge distances onto UV0:
                  - eliminates repetitive horizontal banding, uniform brown stippling, and harsh black bottom seam;
                  - adds authentic chipped/spalled limestone edges & corners in albedo/normal/ORM;
                  - adds warm wind-blown sand-dust accumulation clinging to the lower 14 cm of the stone.
  --mode treatB : Geometry + Material/UV (separate geometry step, exact same <= 8,608 rough tris!).
                  Rebuilds sand.glb (film, 29,568 tris) and sand_rough.glb (rough, 4,512 tris)
                  with sculpted asymmetric wind-banked sand collars (+0.07..+0.13 m) hugging the
                  aisle-facing front, side, and corner edges of all 16 plinth footprints (strongest
                  on nearest Left/Right Plinths 1-2), preserving smooth vertex normals, bright-interior
                  UV1 (min3 >= 81), and improved R48B aisle flagstones.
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


def _read_glb(path):
    with open(path, "rb") as f:
        data = f.read()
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
        arr = np.frombuffer(bin_data, dtype=dt, count=cnt * dm, offset=off)
        return arr.reshape(cnt, dm).copy() if dm > 1 else arr.copy()

    p = gltf["meshes"][0]["primitives"][0]
    return (
        acc(p["attributes"]["POSITION"]),
        acc(p["attributes"]["NORMAL"]),
        acc(p["attributes"]["TEXCOORD_0"]),
        acc(p["indices"]).reshape(-1, 3),
    )


def build_plinth_maps_treatA():
    """Rasterize plinth.glb 3D coordinates onto 1024x1024 UV0 for chipped limestone edges + lower sand-dust lap."""
    TW, TH = 1024, 1024
    pos, nrm, uv0, idx = _read_glb(os.path.join(ARCH, "plinth.glb"))

    # Rasterize 3D position & normal into UV0 atlas so chips & dust follow true 3D plinth edges & height!
    px_pos = np.zeros((TH, TW, 3), dtype=np.float32)
    px_nrm = np.zeros((TH, TW, 3), dtype=np.float32)
    px_cov = np.zeros((TH, TW), dtype=np.bool_)

    for tri in idx:
        p0, p1, p2 = pos[tri[0]], pos[tri[1]], pos[tri[2]]
        n0, n1, n2 = nrm[tri[0]], nrm[tri[1]], nrm[tri[2]]
        u0, u1, u2 = uv0[tri[0]], uv0[tri[1]], uv0[tri[2]]

        x0, y0 = u0[0] * (TW - 1), u0[1] * (TH - 1)
        x1, y1 = u1[0] * (TW - 1), u1[1] * (TH - 1)
        x2, y2 = u2[0] * (TW - 1), u2[1] * (TH - 1)

        xmin = max(0, int(math.floor(min(x0, x1, x2))) - 2)
        xmax = min(TW - 1, int(math.ceil(max(x0, x1, x2))) + 2)
        ymin = max(0, int(math.floor(min(y0, y1, y2))) - 2)
        ymax = min(TH - 1, int(math.ceil(max(y0, y1, y2))) + 2)
        if xmax < xmin or ymax < ymin:
            continue

        denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(denom) < 1e-8:
            continue

        yy, xx = np.mgrid[ymin : ymax + 1, xmin : xmax + 1]
        w0 = ((y1 - y2) * (xx - x2) + (x2 - x1) * (yy - y2)) / denom
        w1 = ((y2 - y0) * (xx - x2) + (x0 - x2) * (yy - y2)) / denom
        w2 = 1.0 - w0 - w1
        m = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
        if not np.any(m):
            continue

        sub_pos = w0[m, None] * p0 + w1[m, None] * p1 + w2[m, None] * p2
        sub_nrm = w0[m, None] * n0 + w1[m, None] * n1 + w2[m, None] * n2
        nl = np.linalg.norm(sub_nrm, axis=-1, keepdims=True)
        sub_nrm = sub_nrm / np.maximum(nl, 1e-6)

        px_pos[ymin : ymax + 1, xmin : xmax + 1][m] = sub_pos
        px_nrm[ymin : ymax + 1, xmin : xmax + 1][m] = sub_nrm
        px_cov[ymin : ymax + 1, xmin : xmax + 1][m] = True

    # Broad organic limestone noise (NO uniform stippling, NO repetitive stripes!)
    n_macro = r46.fbm_2d(TH, TW, [(4, 4), (10, 10), (24, 24)], 4901)
    n_med = r46.fbm_2d(TH, TW, [(18, 18), (48, 48)], 4902)
    n_chip = r46.fbm_2d(TH, TW, [(44, 44), (110, 110)], 4903)
    n_strata = r46.fbm_2d(TH, TW, [(6, 2), (16, 4)], 4904)  # very gentle irregular sedimentary bedding
    grain = np.random.default_rng(4905).normal(0.0, 1.0, (TH, TW)).astype(np.float32)

    # 3D plinth bounds: x in [-0.80, 0.80], y in [-0.35, 0.35], z in [-0.60, 0.60]
    ax = np.abs(px_pos[..., 0])
    ay = px_pos[..., 1]
    az = np.abs(px_pos[..., 2])
    dx_edge = np.maximum(0.0, 0.80 - ax)
    dy_top = np.maximum(0.0, 0.35 - ay)
    dy_bot = np.maximum(0.0, ay + 0.35)
    dz_edge = np.maximum(0.0, 0.60 - az)

    # Distance to nearest 3D edge on the face (second-smallest of the 3 face-boundary distances)
    is_top = np.abs(px_nrm[..., 1]) > 0.65
    is_xface = np.abs(px_nrm[..., 0]) > 0.65
    is_zface = np.abs(px_nrm[..., 2]) > 0.65

    d_edge = np.full((TH, TW), 0.50, dtype=np.float32)
    d_edge = np.where(is_top, np.minimum(dx_edge, dz_edge), d_edge)
    d_edge = np.where(is_xface, np.minimum(dz_edge, np.minimum(dy_top, dy_bot)), d_edge)
    d_edge = np.where(is_zface, np.minimum(dx_edge, np.minimum(dy_top, dy_bot)), d_edge)

    # Distance to nearest vertical corner (strongest chipping happens on vertical corners & top lip!)
    d_vcorner = np.sqrt(dx_edge * dx_edge + dz_edge * dz_edge)
    d_corner3d = np.sqrt(dx_edge * dx_edge + dz_edge * dz_edge + np.minimum(dy_top, dy_bot) ** 2)

    # Irregular chipped stone bites along edges & corners
    chip_bite = np.where(n_chip > 0.54, (n_chip - 0.54) * 0.145, 0.0)
    corner_bite = np.where((d_corner3d < 0.18) & (n_med > 0.55), (n_med - 0.55) * 0.16, 0.0)
    d_eff = np.maximum(0.0, d_edge - chip_bite - corner_bite)

    # Chipped bevel mask (0 at outer chipped edge -> 1 on intact stone face)
    bevel_w = 0.048 + 0.032 * n_chip
    t_bev = np.clip(d_eff / np.maximum(bevel_w, 0.02), 0.0, 1.0)
    bevel_prof = t_bev * t_bev * (3.0 - 2.0 * t_bev)
    edge_chip = (1.0 - bevel_prof) * px_cov.astype(np.float32)

    # Deep spall gouges near corners & top lip
    spall = np.where((d_vcorner < 0.14) & (n_chip > 0.66), (n_chip - 0.66) * 2.8, 0.0)
    spall = np.clip(spall, 0.0, 1.0) * px_cov.astype(np.float32)

    # Subtle weathered stone fractures (broad, irregular — NOT stipple dots!)
    crack_band = np.abs(n_med - 0.50 + (n_chip - 0.5) * 0.14)
    crack_mask = np.clip(1.0 - crack_band / 0.012, 0.0, 1.0) * np.clip((n_macro - 0.52) * 3.0, 0.0, 1.0)

    # Warm buff Egyptian limestone palette matching LOOK & R48B warm-buff flagstones
    c_light = np.array([170.0, 156.0, 134.0], dtype=np.float32)
    c_mid = np.array([150.0, 138.0, 118.0], dtype=np.float32)
    c_deep = np.array([124.0, 112.0, 96.0], dtype=np.float32)

    t_col = np.clip(0.55 * n_macro + 0.25 * n_strata + 0.20 * n_med, 0.0, 1.0)
    albedo = np.where(
        t_col[..., None] < 0.5,
        c_deep * (1.0 - 2.0 * t_col[..., None]) + c_mid * (2.0 * t_col[..., None]),
        c_mid * (2.0 - 2.0 * t_col[..., None]) + c_light * (2.0 * t_col[..., None] - 1.0),
    )
    albedo += grain[..., None] * 2.8

    # Chipped edges expose slightly paler fresh-broken limestone on ridges + warm-umber shadow in spall hollows
    chip_fresh = np.array([174.0, 160.0, 138.0], dtype=np.float32)
    chip_hollow = np.array([104.0, 92.0, 76.0], dtype=np.float32)
    albedo = albedo * (1.0 - 0.35 * edge_chip[..., None]) + chip_fresh * (0.20 * edge_chip[..., None]) + chip_hollow * (0.15 * edge_chip[..., None])
    albedo = albedo * (1.0 - 0.32 * spall[..., None]) + chip_hollow * (0.32 * spall[..., None])
    albedo = albedo * (1.0 - 0.26 * crack_mask[..., None]) + chip_hollow * (0.26 * crack_mask[..., None])

    # Accumulated warm pale-sand dust clinging organically to lower 0..0.18 m of side faces (NO black bottom line!)
    is_side = px_cov & (~is_top)
    dust_h = 0.15 + 0.06 * (n_macro - 0.5) + 0.03 * (n_med - 0.5)
    bot_dust = np.where(is_side, np.clip(1.0 - dy_bot / np.maximum(dust_h, 0.05), 0.0, 1.0) ** 1.35, 0.0)
    # Also subtle dust pooling on top face edges
    top_dust = np.where(px_cov & is_top, np.clip((n_macro - 0.45) * 0.6, 0.0, 0.30) * (0.5 + 0.5 * edge_chip), 0.0)
    dust_amt = np.clip(bot_dust * 0.72 + top_dust, 0.0, 0.78)
    sand_dust_col = np.array([186.0, 174.0, 152.0], dtype=np.float32)
    albedo = albedo * (1.0 - dust_amt[..., None]) + sand_dust_col * dust_amt[..., None]

    # Heightfield for crisp normal map (chipped bevels + spall gouges + subtle limestone surface)
    h_field = (
        0.0085 * bevel_prof
        - 0.0065 * spall
        - 0.0030 * crack_mask
        + (n_macro - 0.5) * 0.0032
        + (n_strata - 0.5) * 0.0016
        + (n_med - 0.5) * 0.0014
        + grain * 0.00025
    )
    # Soften heightfield slightly where sand dust coats the bottom
    h_field = h_field * (1.0 - 0.45 * bot_dust)

    dh_du = np.gradient(h_field, 1.0 / TW, axis=1) * 0.065
    dh_dv = np.gradient(h_field, 1.0 / TH, axis=0) * 0.065
    nz = np.ones_like(dh_du, dtype=np.float32)
    nl = np.sqrt(dh_du * dh_du + dh_dv * dh_dv + nz * nz)
    nrm_u8 = np.stack([
        np.clip((-dh_du / nl) * 0.5 + 0.5, 0.0, 1.0) * 255.0,
        np.clip((-dh_dv / nl) * 0.5 + 0.5, 0.0, 1.0) * 255.0,
        np.clip((nz / nl) * 0.5 + 0.5, 0.0, 1.0) * 255.0,
    ], axis=-1).astype(np.uint8)

    # ORM: warm gentle AO (never black!), matte weathered limestone roughness (0.78..0.95), metallic=0
    ao = np.clip(0.95 - 0.22 * edge_chip - 0.28 * spall - 0.18 * crack_mask - 0.08 * bot_dust, 0.52, 0.98)
    rough = np.clip(0.82 + 0.10 * edge_chip + 0.10 * dust_amt + 0.05 * (n_med - 0.5), 0.72, 0.96)
    orm_u8 = np.stack([
        (ao * 255.0).astype(np.uint8),
        (rough * 255.0).astype(np.uint8),
        np.zeros((TH, TW), dtype=np.uint8),
    ], axis=-1)

    albedo_u8 = np.clip(albedo, 0, 255).astype(np.uint8)
    Image.fromarray(albedo_u8, "RGB").save(os.path.join(MAPS, "plinth_albedo.png"), optimize=True)
    Image.fromarray(nrm_u8, "RGB").save(os.path.join(MAPS, "plinth_normal.png"), optimize=True)
    Image.fromarray(orm_u8, "RGB").save(os.path.join(MAPS, "plinth_orm.png"), optimize=True)
    print(
        f"Wrote R49B Treat A plinth maps: albedo mean RGB={albedo_u8.mean(axis=(0,1)).round(1)}, "
        f"AO mean={ao.mean():.2f}, rough mean={rough.mean():.2f}, cov={px_cov.mean()*100:.1f}%"
    )


def _git_bytes(rev, repo_path):
    return subprocess.check_output(["git", "show", f"{rev}:{repo_path}"])


def build_plinth_maps_treatB_mat():
    """Material/UV refinement for Treatment B: preserve 016fa8c5 carved-limestone masonry grain
    and layer true-3D chipped-stone arris wear + warm lower sand-dust lap (no corner blotch)."""
    TW, TH = 1024, 1024
    pos, nrm, uv0, idx = _read_glb(os.path.join(ARCH, "plinth.glb"))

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

    px_pos = np.zeros((TH, TW, 3), dtype=np.float32)
    px_nrm = np.zeros((TH, TW, 3), dtype=np.float32)
    px_cov = np.zeros((TH, TW), dtype=np.bool_)

    for tri in idx:
        p0, p1, p2 = pos[tri[0]], pos[tri[1]], pos[tri[2]]
        n0, n1, n2 = nrm[tri[0]], nrm[tri[1]], nrm[tri[2]]
        u0, u1, u2 = uv0[tri[0]], uv0[tri[1]], uv0[tri[2]]

        x0, y0 = u0[0] * (TW - 1), u0[1] * (TH - 1)
        x1, y1 = u1[0] * (TW - 1), u1[1] * (TH - 1)
        x2, y2 = u2[0] * (TW - 1), u2[1] * (TH - 1)

        xmin = max(0, int(math.floor(min(x0, x1, x2))) - 2)
        xmax = min(TW - 1, int(math.ceil(max(x0, x1, x2))) + 2)
        ymin = max(0, int(math.floor(min(y0, y1, y2))) - 2)
        ymax = min(TH - 1, int(math.ceil(max(y0, y1, y2))) + 2)
        if xmax < xmin or ymax < ymin:
            continue

        denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(denom) < 1e-8:
            continue

        yy, xx = np.mgrid[ymin : ymax + 1, xmin : xmax + 1]
        w0 = ((y1 - y2) * (xx - x2) + (x2 - x1) * (yy - y2)) / denom
        w1 = ((y2 - y0) * (xx - x2) + (x0 - x2) * (yy - y2)) / denom
        w2 = 1.0 - w0 - w1
        m = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
        if not np.any(m):
            continue

        sub_pos = w0[m, None] * p0 + w1[m, None] * p1 + w2[m, None] * p2
        sub_nrm = w0[m, None] * n0 + w1[m, None] * n1 + w2[m, None] * n2
        nl = np.linalg.norm(sub_nrm, axis=-1, keepdims=True)
        sub_nrm = sub_nrm / np.maximum(nl, 1e-6)

        px_pos[ymin : ymax + 1, xmin : xmax + 1][m] = sub_pos
        px_nrm[ymin : ymax + 1, xmin : xmax + 1][m] = sub_nrm
        px_cov[ymin : ymax + 1, xmin : xmax + 1][m] = True

    n_macro = r46.fbm_2d(TH, TW, [(5, 5), (12, 12), (28, 28)], 4911)
    n_chip = r46.fbm_2d(TH, TW, [(36, 36), (92, 92)], 4913)

    ax = np.abs(px_pos[..., 0])
    ay = px_pos[..., 1]
    az = np.abs(px_pos[..., 2])
    dx_edge = np.maximum(0.0, 0.80 - ax)
    dy_top = np.maximum(0.0, 0.35 - ay)
    dy_bot = np.maximum(0.0, ay + 0.35)
    dz_edge = np.maximum(0.0, 0.60 - az)

    is_top = np.abs(px_nrm[..., 1]) > 0.65
    is_xface = np.abs(px_nrm[..., 0]) > 0.65
    is_zface = np.abs(px_nrm[..., 2]) > 0.65
    is_side = px_cov & (~is_top)

    # Distance to exposed top & vertical arris edges ONLY (NOT the buried bottom edge, preventing dark bottom blotches!)
    d_arris = np.full((TH, TW), 0.50, dtype=np.float32)
    d_arris = np.where(is_top, np.minimum(dx_edge, dz_edge), d_arris)
    d_arris = np.where(is_xface, np.minimum(dz_edge, dy_top), d_arris)
    d_arris = np.where(is_zface, np.minimum(dx_edge, dy_top), d_arris)

    # Chipped limestone arris wear: irregular pale chipped ridges + narrow warm shadow notches
    chip_bite = np.where(n_chip > 0.56, (n_chip - 0.56) * 0.13, 0.0)
    d_eff = np.maximum(0.0, d_arris - chip_bite)
    bevel_w = 0.042 + 0.028 * n_chip
    t_bev = np.clip(d_eff / np.maximum(bevel_w, 0.02), 0.0, 1.0)
    bevel_prof = t_bev * t_bev * (3.0 - 2.0 * t_bev)
    edge_chip = (1.0 - bevel_prof) * px_cov.astype(np.float32)

    # Pale freshly-chipped limestone flecks along the worn arris (reads crisp in torchlight!)
    chip_ridge = edge_chip * np.clip((n_chip - 0.48) * 2.6, 0.0, 1.0)
    chip_notch = edge_chip * np.clip((0.50 - n_chip) * 2.4, 0.0, 1.0)

    # Warm wind-blown sand-dust lap clinging organically to lower 0..0.19 m of side faces
    # (blends seamlessly into the 3D wind-banked sand collars!)
    dust_h = 0.17 + 0.065 * (n_macro - 0.5)
    bot_dust = np.where(is_side, np.clip(1.0 - dy_bot / np.maximum(dust_h, 0.06), 0.0, 1.0) ** 1.45, 0.0)
    top_dust = np.where(px_cov & is_top, np.clip((n_macro - 0.50) * 0.45, 0.0, 0.22) * (0.4 + 0.6 * edge_chip), 0.0)
    dust_amt = np.clip(bot_dust * 0.58 + top_dust, 0.0, 0.62)

    albedo = orig_alb.copy()
    # Slightly soften harsh dark vertical streaks on original maps only where sand dust laps the bottom
    sand_dust_col = np.array([188.0, 174.0, 148.0], dtype=np.float32)
    chip_pale_col = np.array([196.0, 182.0, 156.0], dtype=np.float32)
    chip_shadow_col = np.array([108.0, 94.0, 76.0], dtype=np.float32)

    albedo = albedo * (1.0 - 0.34 * chip_ridge[..., None]) + chip_pale_col * (0.34 * chip_ridge[..., None])
    albedo = albedo * (1.0 - 0.26 * chip_notch[..., None]) + chip_shadow_col * (0.26 * chip_notch[..., None])
    albedo = albedo * (1.0 - dust_amt[..., None]) + sand_dust_col * dust_amt[..., None]

    # Blend chipped-bevel normal perturbation ON TOP of original carved-limestone normal map!
    h_chip = 0.0075 * bevel_prof - 0.0040 * chip_notch
    dh_du = np.gradient(h_chip, 1.0 / TW, axis=1) * 0.055
    dh_dv = np.gradient(h_chip, 1.0 / TH, axis=0) * 0.055
    onx = (orig_nrm[..., 0] / 255.0) * 2.0 - 1.0
    ony = (orig_nrm[..., 1] / 255.0) * 2.0 - 1.0
    onz = (orig_nrm[..., 2] / 255.0) * 2.0 - 1.0
    # Slightly dampen stone micro-relief where lower sand dust fills pores
    relief_keep = 1.0 - 0.40 * bot_dust
    nx = onx * relief_keep - dh_du
    ny = ony * relief_keep - dh_dv
    nz = np.maximum(onz, 0.25)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz)
    nrm_u8 = np.stack([
        np.clip((nx / nl) * 0.5 + 0.5, 0.0, 1.0) * 255.0,
        np.clip((ny / nl) * 0.5 + 0.5, 0.0, 1.0) * 255.0,
        np.clip((nz / nl) * 0.5 + 0.5, 0.0, 1.0) * 255.0,
    ], axis=-1).astype(np.uint8)

    # Preserve original ORM masonry detail, adding matte sand-dust roughness & gentle chip AO
    ao = np.clip((orig_orm[..., 0] / 255.0) - 0.14 * chip_notch, 0.45, 0.99)
    rough = np.clip((orig_orm[..., 1] / 255.0) * (1.0 - 0.45 * dust_amt) + 0.93 * (0.45 * dust_amt) + 0.06 * edge_chip, 0.72, 0.96)
    orm_u8 = np.stack([
        (ao * 255.0).astype(np.uint8),
        (rough * 255.0).astype(np.uint8),
        np.zeros((TH, TW), dtype=np.uint8),
    ], axis=-1)

    albedo_u8 = np.clip(albedo, 0, 255).astype(np.uint8)
    Image.fromarray(albedo_u8, "RGB").save(os.path.join(MAPS, "plinth_albedo.png"), optimize=True)
    Image.fromarray(nrm_u8, "RGB").save(os.path.join(MAPS, "plinth_normal.png"), optimize=True)
    Image.fromarray(orm_u8, "RGB").save(os.path.join(MAPS, "plinth_orm.png"), optimize=True)
    print(
        f"Wrote R49B Treat B Material/UV plinth maps (preserving 016fa8c5 limestone grain): "
        f"albedo mean RGB={albedo_u8.mean(axis=(0,1)).round(1)}, AO mean={ao.mean():.2f}, rough mean={rough.mean():.2f}"
    )


def _displace_sand_glb_inplace(rev, repo_path, local_plinths):
    """Load exact baseline sand GLB from git `rev`, add sculpted wind-banked collars around
    the 16 plinth bases while preserving the central cone, UV0, UV1, and exact triangle count."""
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

    # Displace ONLY flanking sand around the 16 plinth footprints (never touch central cone |x| < 1.35!)
    xs = pos[:, 0]
    ys = pos[:, 1].copy()
    zs = pos[:, 2]
    ax = np.abs(xs)
    # Smooth radial guard so aisle flagstones & central cone are 100% untouched
    side_guard = np.clip((ax - 1.55) / 0.45, 0.0, 1.0)
    side_guard = side_guard * side_guard * (3.0 - 2.0 * side_guard)

    h_collar = np.zeros(len(pos), dtype=np.float32)
    for (px, pz, hx, hz, is_near, is_broken) in local_plinths:
        same_side = (xs * px) > 0.0
        dx = np.abs(xs - px) - hx
        dz = np.abs(zs - pz) - hz
        d_out = np.hypot(np.maximum(dx, 0.0), np.maximum(dz, 0.0))
        mask = same_side & (d_out < 1.05)
        if not np.any(mask):
            continue
        xm = xs[mask]
        zm = zs[mask]
        dm = d_out[mask]
        # Asymmetric wind-banked collar: fuller on aisle-facing front & corners, gentler on broken plinth front
        aisle_side = np.where((px * (px - xm)) > 0.0, 1.05, 0.78)
        wind_side = np.where(zm > pz - 0.15, 1.12, 0.86)
        # Corner boost where sand eddies wrap around vertical plinth corners
        corner_boost = 1.0 + 0.18 * np.exp(-((np.abs(np.abs(xm - px) - hx) + np.abs(np.abs(zm - pz) - hz)) ** 2) / 0.14)
        base_peak = 0.115 if is_near else 0.088
        if is_broken:
            base_peak *= 0.65
        # Smooth organic drift ripple
        ripple = 0.88 + 0.12 * np.sin(zm * 2.15 + xm * 1.65) + 0.06 * np.cos(zm * 4.1 - xm * 2.8)
        collar = base_peak * aisle_side * wind_side * corner_boost * ripple * np.exp(-(dm * dm) / (2.0 * 0.34 * 0.34))
        h_collar[mask] = np.maximum(h_collar[mask], collar.astype(np.float32))

    # Preserve feathered toe edge (where original y <= 0.008, keep flat so alpha feather never lifts!)
    toe_keep = np.clip((ys - 0.006) / 0.028, 0.0, 1.0)
    toe_keep = toe_keep * toe_keep * (3.0 - 2.0 * toe_keep)
    delta_y = h_collar * side_guard * toe_keep
    pos[:, 1] = ys + delta_y

    # Recompute smooth area-weighted vertex normals and blend in where displaced
    new_nrm = np.zeros_like(pos)
    v0, v1, v2 = pos[tris[:, 0]], pos[tris[:, 1]], pos[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    np.add.at(new_nrm, tris[:, 0], fn)
    np.add.at(new_nrm, tris[:, 1], fn)
    np.add.at(new_nrm, tris[:, 2], fn)
    nl = np.linalg.norm(new_nrm, axis=1, keepdims=True)
    new_nrm = new_nrm / np.maximum(nl, 1e-6)
    # Keep original normals untouched where delta_y == 0
    blend = np.clip(delta_y / 0.015, 0.0, 1.0)[:, None]
    out_nrm = nrm * (1.0 - blend) + new_nrm * blend
    out_nrm = out_nrm / np.maximum(np.linalg.norm(out_nrm, axis=1, keepdims=True), 1e-6)

    # Write modified positions & normals back into GLB binary buffer & update accessor min/max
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
        f"Wrote {os.path.basename(repo_path)} (in-place Treat B collars): "
        f"verts={len(pos):,}, tris={len(tris):,}, displaced={(delta_y > 0.002).sum():,}, "
        f"max_dy={delta_y.max():.3f}m, max_Y={pos[:,1].max():.3f}m, {len(out):,} B"
    )


def build_sand_collars_treatB_geo():
    """Geometry-ONLY step for Treatment B: sculpt asymmetric wind-banked sand collars in-place on
    sand.glb (29,568 tris) & sand_rough.glb (4,512 tris), preserving central cone, UV1, and budgets."""
    with open(os.path.join(ARCH, "placement.json")) as f:
        pl = json.load(f)
    sand_pos = next(p["position"] for p in pl["placements"] if p["part"] == "sand")
    plinths = [p for p in pl["placements"] if p["part"] in ("plinth", "plinth_broken")]

    local_plinths = []
    for p in plinths:
        lx = p["position"][0] - sand_pos[0]
        lz = p["position"][2] - sand_pos[2]
        is_near = p["position"][2] > -81.0
        is_broken = p["part"] == "plinth_broken"
        local_plinths.append((lx, lz, 0.80, 0.60, is_near, is_broken))

    _displace_sand_glb_inplace("016fa8c5", "public/assets/gallery/architecture/sand.glb", local_plinths)
    _displace_sand_glb_inplace("016fa8c5", "public/assets/gallery/architecture/sand_rough.glb", local_plinths)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["treatA", "treatB_mat", "treatB_geo", "treatB"], required=True)
    args = ap.parse_args()
    if args.mode == "treatA":
        build_plinth_maps_treatA()
    elif args.mode == "treatB_mat":
        build_plinth_maps_treatB_mat()
    elif args.mode == "treatB_geo":
        build_sand_collars_treatB_geo()
    elif args.mode == "treatB":
        build_plinth_maps_treatB_mat()
        build_sand_collars_treatB_geo()


if __name__ == "__main__":
    main()
