#!/usr/bin/env python3
"""
Deterministic offline baker for Hall of Pillars (`pillars.painted-gilded-columns-and-pillars`).
Bakes all four previously run-time surface passes into `hall_pillars_albedo.png` (2048x2048)
and `hall_pillars_orm.png` (512x512), keeping `hall_pillars.glb` untouched at 391,948 B:
  1. softenHallFloorCracks (floor strip u >= 0.3125 dust-settled fracture fill)
  2. temperHallColumnHighlights (lower painted chevron band highlight compression & matte ORM)
  3. applyHallPillarsDistressedGoldShader (antique hammered gold, tarnish, chipped stone, base soot,
     gold/paint roughness & metalness — removes the run-time onBeforeCompile shader completely)
  4. toneHallWallPanels (mesh-space floor cooling, trough-edge contact AO, column brass/capital
     toning, architrave & wall-panel toning rasterized from hall_pillars.glb UVs)

Zero bpy imports.
"""

from __future__ import annotations

import hashlib
import json
import struct
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image


def srgb_to_linear(x: np.ndarray) -> np.ndarray:
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def linear_to_srgb(x: np.ndarray) -> np.ndarray:
    x = np.clip(x, 0.0, 1.0)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * (x ** (1.0 / 2.4)) - 0.055)


def smoothstep(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def hash2_vec(ix: np.ndarray, iy: np.ndarray) -> np.ndarray:
    n = (ix.astype(np.uint32) * np.uint32(374761393) + iy.astype(np.uint32) * np.uint32(668265263))
    n = (n ^ (n >> np.uint32(13))) * np.uint32(1274126177)
    n = n ^ (n >> np.uint32(16))
    return n.astype(np.float32) / np.float32(4294967295.0)


def value_noise_2d(x: np.ndarray, y: np.ndarray, period: float) -> np.ndarray:
    sx = x / period
    sy = y / period
    ix = np.floor(sx).astype(np.int32)
    iy = np.floor(sy).astype(np.int32)
    fx = sx - ix
    fy = sy - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    a = hash2_vec(ix, iy)
    b = hash2_vec(ix + 1, iy)
    c = hash2_vec(ix, iy + 1)
    e = hash2_vec(ix + 1, iy + 1)
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy


def hp_hash3(px: np.ndarray, py: np.ndarray, pz: np.ndarray) -> np.ndarray:
    fx = np.mod(px * 0.3183099 + 0.11, 1.0) * 17.0
    fy = np.mod(py * 0.3183099 + 0.17, 1.0) * 17.0
    fz = np.mod(pz * 0.3183099 + 0.23, 1.0) * 17.0
    return np.mod(fx * fy * fz * (fx + fy + fz), 1.0)


def hp_noise3(x: np.ndarray, y: np.ndarray, z: np.ndarray) -> np.ndarray:
    ix = np.floor(x)
    iy = np.floor(y)
    iz = np.floor(z)
    fx = x - ix
    fy = y - iy
    fz = z - iz
    fx = fx * fx * (3.0 - 2.0 * fx)
    fy = fy * fy * (3.0 - 2.0 * fy)
    fz = fz * fz * (3.0 - 2.0 * fz)

    c000 = hp_hash3(ix, iy, iz)
    c100 = hp_hash3(ix + 1, iy, iz)
    c010 = hp_hash3(ix, iy + 1, iz)
    c110 = hp_hash3(ix + 1, iy + 1, iz)
    c001 = hp_hash3(ix, iy, iz + 1)
    c101 = hp_hash3(ix + 1, iy, iz + 1)
    c011 = hp_hash3(ix, iy + 1, iz + 1)
    c111 = hp_hash3(ix + 1, iy + 1, iz + 1)

    x00 = c000 + (c100 - c000) * fx
    x10 = c010 + (c110 - c010) * fx
    x01 = c001 + (c101 - c001) * fx
    x11 = c011 + (c111 - c011) * fx
    y0 = x00 + (x10 - x00) * fy
    y1 = x01 + (x11 - x01) * fy
    return y0 + (y1 - y0) * fz


def hp_fbm(x: np.ndarray, y: np.ndarray, z: np.ndarray) -> np.ndarray:
    v = np.zeros_like(x, dtype=np.float32)
    a = np.float32(0.52)
    px, py, pz = x.astype(np.float32), y.astype(np.float32), z.astype(np.float32)
    for _ in range(4):
        v += a * hp_noise3(px, py, pz)
        px = px * 2.07 + 3.1
        py = py * 2.07 - 1.7
        pz = pz * 2.07 + 2.3
        a *= np.float32(0.48)
    return v


def read_glb_mesh(glb_path: Path):
    raw = glb_path.read_bytes()
    jlen = struct.unpack("<I", raw[12:16])[0]
    gltf = json.loads(raw[20 : 20 + jlen])
    bin_off = 20 + jlen + 8

    def read_acc(idx: int) -> np.ndarray:
        acc = gltf["accessors"][idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bin_off + bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[acc["componentType"]]
        ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[acc["type"]]
        return np.frombuffer(raw, dtype=dt, count=acc["count"] * ncomp, offset=off).reshape(-1, ncomp)

    prim = gltf["meshes"][0]["primitives"][0]
    pos = read_acc(prim["attributes"]["POSITION"]).copy()
    nor = read_acc(prim["attributes"]["NORMAL"]).copy()
    uv = read_acc(prim["attributes"]["TEXCOORD_0"]).copy()
    idx = read_acc(prim["indices"]).reshape(-1, 3).copy()
    return pos, nor, uv, idx


def compute_vertex_tone(pos: np.ndarray, nor: np.ndarray) -> np.ndarray:
    """Exact port of toneHallWallPanels(asset) vertex-color calculation."""
    x, y, z = pos[:, 0], pos[:, 1], pos[:, 2]
    ax = np.abs(x)
    ny = nor[:, 1]
    c = np.ones((len(pos), 3), dtype=np.float32)

    # 1. Side-wall mural relief panels
    m_wall = (ax > 4.78) & (y > -2.95) & (y < 3.6)
    if m_wall.any():
        xw, yw, zw = x[m_wall], y[m_wall], z[m_wall]
        h = np.clip((yw + 2.85) / 6.4, 0.0, 1.0)
        upper_shade = 1.0 - 0.40 * np.clip((yw + 0.35) / 3.8, 0.0, 1.0)
        lower_soot = 1.0 - 0.26 * np.clip((-1.1 - yw) / 1.8, 0.0, 1.0)
        soot_wave = 0.5 + 0.5 * np.cos((zw + 31.6) * 1.32 + np.sin(yw * 1.1) * 0.28)
        soot_plume = soot_wave * soot_wave * (1.0 - h * 0.36)
        base = (0.26 - 0.16 * soot_plume) * upper_shade * lower_soot
        fire_zone = np.clip((0.45 - yw) / 3.2, 0.0, 1.0) * np.clip((yw + 2.95) / 0.55, 0.0, 1.0)
        fire_lick = fire_zone * (1.0 - soot_wave * 0.82) * 0.14
        c[m_wall, 0] = base * 0.94 + fire_lick * 1.32
        c[m_wall, 1] = base * 0.95 + fire_lick * 0.80
        c[m_wall, 2] = base * 0.99 + fire_lick * 0.28

    # 2. Upper longitudinal architrave lintels
    m_arch = (~m_wall) & (y > 4.88)
    if m_arch.any():
        dz = z[m_arch] + 40.0
        dx = ax[m_arch] - 2.6
        rim = 0.24 / (1.0 + (dz * dz + dx * dx) * 0.065)
        top_shade = 1.0 - 0.34 * np.clip((y[m_arch] - 4.94) / 0.56, 0.0, 1.0)
        base = (0.32 + rim) * top_shade
        c[m_arch, 0] = base * 0.88
        c[m_arch, 1] = base * 0.94
        c[m_arch, 2] = base * 1.04

    # 3. Hall floor pavers
    m_floor = (~m_wall) & (~m_arch) & (y < -3.47)
    if m_floor.any():
        xf, zf, axf = x[m_floor], z[m_floor], ax[m_floor]
        trough_edge = np.clip((axf - 1.66) / 0.58, 0.0, 1.0)
        contact_shade = 1.0 - 0.34 * trough_edge * trough_edge
        dx_pool = (xf - 1.15) / 1.18
        dz_pool = (zf + 32.0) / 1.50
        sun_spill = 0.22 * np.exp(-(dx_pool * dx_pool + dz_pool * dz_pool))
        dx_seal = xf / 1.24
        dz_seal = (zf + 51.85) / 1.95
        seal_pool = np.exp(-(dx_seal * dx_seal + dz_seal * dz_seal))
        dx_thresh = xf / 0.78
        dz_thresh = (zf + 52.35) / 1.15
        seal_core = np.exp(-(dx_thresh * dx_thresh + dz_thresh * dz_thresh))
        floor_shade = contact_shade + sun_spill
        c[m_floor, 0] = floor_shade * 0.68 + seal_pool * 2.45 + seal_core * 2.85
        c[m_floor, 1] = floor_shade * 0.86 + seal_pool * 1.96 + seal_core * 2.15
        c[m_floor, 2] = floor_shade * 1.18 + seal_pool * 0.96 + seal_core * 0.92

    # 4. Lower column chevron/scale bands & plinths
    m_clow = (~m_wall) & (~m_arch) & (~m_floor) & (ax > 2.35) & (ax <= 4.78) & (y >= -3.47) & (y <= -0.45)
    if m_clow.any():
        yl, axl = y[m_clow], ax[m_clow]
        aisle = np.clip((4.35 - axl) / 1.55, 0.0, 1.0)
        top_fade = np.clip((-0.45 - yl) / 0.55, 0.0, 1.0)
        wall_shadow = 1.0 - (1.0 - aisle) * top_fade * 0.42
        base_ao = 1.0 - 0.36 * np.clip((-2.75 - yl) / 0.72, 0.0, 1.0)
        fire_band = np.sin(np.clip((yl + 2.95) / 1.85, 0.0, 1.0) * np.pi)
        patina = 1.0 - 0.14 * top_fade - 0.08 * fire_band * aisle
        shade = wall_shadow * base_ao * patina
        c[m_clow, 0] = shade
        c[m_clow, 1] = shade * (1.0 - fire_band * aisle * 0.04)
        c[m_clow, 2] = shade * (1.0 - fire_band * aisle * 0.09)

    # 5. Middle hammered-gold column shafts
    m_cmid = (~m_wall) & (~m_arch) & (~m_floor) & (~m_clow) & (ax > 2.35) & (ax <= 4.78) & (y > -0.45) & (y <= 2.35)
    if m_cmid.any():
        ym, axm = y[m_cmid], ax[m_cmid]
        shaft_bell = np.sin(np.clip((ym + 0.45) / 2.80, 0.0, 1.0) * np.pi)
        aisle = np.clip((4.35 - axm) / 1.55, 0.0, 1.0)
        brass_lift = shaft_bell * (0.42 + 0.58 * aisle)
        shadow_wrap = 1.0 - shaft_bell * (1.0 - aisle) * 0.18
        c[m_cmid, 0] = (1.0 + brass_lift * 0.14) * shadow_wrap
        c[m_cmid, 1] = (1.0 + brass_lift * 0.30) * shadow_wrap
        c[m_cmid, 2] = (1.0 + brass_lift * 0.34) * shadow_wrap

    # 6. Upper painted-band lotus collar & flared capitals
    m_ctop = (~m_wall) & (~m_arch) & (~m_floor) & (~m_clow) & (~m_cmid) & (ax > 2.35) & (ax <= 4.78) & (y > 2.35) & (y <= 4.88)
    if m_ctop.any():
        yt, zt, axt, nyt = y[m_ctop], z[m_ctop], ax[m_ctop], ny[m_ctop]
        collar_bell = np.sin(np.clip((yt - 2.35) / 2.20, 0.0, 1.0) * np.pi)
        cap_bell = np.clip((yt - 3.15) / 0.85, 0.0, 1.0) * np.clip((4.88 - yt) / 0.12, 0.0, 1.0)
        depth_boost = 0.35 + 0.65 * np.clip((-zt - 34.0) / 5.5, 0.0, 1.0)
        far_cap = np.clip((-zt - 40.5) / 7.5, 0.0, 1.0)
        aisle = np.clip((4.35 - axt) / 1.55, 0.0, 1.0)
        down_bounce = np.maximum(0.0, -nyt * 0.65 + 0.35)
        glint = collar_bell * depth_boost * (0.42 + 0.58 * aisle) * (0.55 + 0.45 * down_bounce)
        cap_lift = cap_bell * (0.22 + 0.78 * far_cap) * (0.42 + 0.58 * aisle) * (0.56 + 0.44 * down_bounce)
        c[m_ctop, 0] = 1.0 + glint * 0.34 + cap_lift * 1.24
        c[m_ctop, 1] = 1.0 + glint * 0.22 + cap_lift * 1.02
        c[m_ctop, 2] = 1.0 + glint * 0.06 + cap_lift * 0.64

    return c


def rasterize_tone_map(pos: np.ndarray, uv: np.ndarray, idx: np.ndarray, vtone: np.ndarray, size: int = 512) -> np.ndarray:
    """Rasterizes per-vertex tone multiplier from hall_pillars.glb into a UV-space multiplier grid."""
    acc = np.zeros((size, size, 3), dtype=np.float64)
    wgt = np.zeros((size, size), dtype=np.float64)

    # Compute triangle priority: floor & column triangles first, architrave/wall panels weighted cleanly
    u_px = uv[:, 0] * (size - 1)
    v_px = uv[:, 1] * (size - 1)

    for t in idx:
        i0, i1, i2 = int(t[0]), int(t[1]), int(t[2])
        x0, y0 = float(u_px[i0]), float(v_px[i0])
        x1, y1 = float(u_px[i1]), float(v_px[i1])
        x2, y2 = float(u_px[i2]), float(v_px[i2])

        xmin = max(0, int(np.floor(min(x0, x1, x2))))
        xmax = min(size - 1, int(np.ceil(max(x0, x1, x2))))
        ymin = max(0, int(np.floor(min(y0, y1, y2))))
        ymax = min(size - 1, int(np.ceil(max(y0, y1, y2))))
        if xmax < xmin or ymax < ymin:
            continue

        denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(denom) < 1e-8:
            continue

        # Weight floor & column triangles higher where UV overlaps with distant architrave/wall panels
        py_mean = (pos[i0, 1] + pos[i1, 1] + pos[i2, 1]) / 3.0
        px_mean = abs((pos[i0, 0] + pos[i1, 0] + pos[i2, 0]) / 3.0)
        tri_w = 1.0
        if py_mean < -3.47:
            tri_w = 8.0  # floor has unique UV strip
        elif px_mean > 4.78 and -2.95 < py_mean < 3.6:
            tri_w = 0.25  # keep floor UV unpolluted where wall panel overlaps
        elif py_mean > 4.88:
            tri_w = 0.25  # keep floor UV unpolluted where architrave overlaps

        gx = np.arange(xmin, xmax + 1, dtype=np.float32) + 0.5
        gy = np.arange(ymin, ymax + 1, dtype=np.float32) + 0.5
        XX, YY = np.meshgrid(gx, gy)
        w0 = ((y1 - y2) * (XX - x2) + (x2 - x1) * (YY - y2)) / denom
        w1 = ((y2 - y0) * (XX - x2) + (x0 - x2) * (YY - y2)) / denom
        w2 = 1.0 - w0 - w1
        inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not inside.any():
            continue

        c0, c1, c2 = vtone[i0], vtone[i1], vtone[i2]
        col = (
            w0[inside, None] * c0[None, :]
            + w1[inside, None] * c1[None, :]
            + w2[inside, None] * c2[None, :]
        )
        ys_idx, xs_idx = np.nonzero(inside)
        acc[ymin + ys_idx, xmin + xs_idx] += col * tri_w
        wgt[ymin + ys_idx, xmin + xs_idx] += tri_w

    tone = np.ones((size, size, 3), dtype=np.float32)
    valid = wgt > 0
    tone[valid] = (acc[valid] / wgt[valid, None]).astype(np.float32)
    # Dilate valid UV island tones into empty UV gutters (4 passes) so bilinear upsampling
    # never bleeds untoned 1.0 background across dark wall-panel seams.
    for _ in range(4):
        if valid.all():
            break
        nb_sum = np.zeros_like(tone)
        nb_cnt = np.zeros((size, size), dtype=np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            sv = np.roll(np.roll(valid, dy, axis=0), dx, axis=1)
            st = np.roll(np.roll(tone, dy, axis=0), dx, axis=1)
            nb_sum += np.where(sv[:, :, None], st, 0.0)
            nb_cnt += sv.astype(np.float32)
        fill = (~valid) & (nb_cnt > 0)
        tone[fill] = nb_sum[fill] / nb_cnt[fill, None]
        valid = valid | fill
    # Cap extreme HDR floor-seal peaks (>1.8) cleanly so sRGB PNG doesn't clip harshly
    tone = np.clip(tone, 0.08, 1.85)
    return tone


def main() -> None:
    repo_root = Path(__file__).resolve().parents[2]
    assets_dir = repo_root / "public/assets/pillars_treasury"
    glb_path = assets_dir / "hall_pillars.glb"

    # Read original unbaked source maps from join/candidate-480 (a760263d) so re-running is 100% idempotent
    import io
    base_rev = "a760263d9be7d0aa136104acc9a7ecb6cc00e9ee"
    raw_albedo = subprocess.check_output(
        ["git", "show", f"{base_rev}:public/assets/pillars_treasury/hall_pillars_albedo.png"],
        cwd=repo_root,
    )
    raw_orm = subprocess.check_output(
        ["git", "show", f"{base_rev}:public/assets/pillars_treasury/hall_pillars_orm.png"],
        cwd=repo_root,
    )

    albedo_im = Image.open(io.BytesIO(raw_albedo)).convert("RGB")
    orm_im = Image.open(io.BytesIO(raw_orm)).convert("RGB")
    W, H = albedo_im.size
    albedo = np.asarray(albedo_im, dtype=np.float32)  # [H, W, 3] in 0..255
    orm = np.asarray(orm_im, dtype=np.float32)        # [H, W, 3] in 0..255

    # --- PASS 1: softenHallFloorCracks (u >= 0.3125) ---
    start_x = int(np.ceil(W * 0.3125))
    strip = albedo[:, start_x:, :]
    r, g, b = strip[:, :, 0], strip[:, :, 1], strip[:, :, 2]
    luma = 0.299 * r + 0.587 * g + 0.114 * b
    crack_mask = luma < 126.0
    if crack_mask.any():
        py_grid, px_grid = np.mgrid[0:H, start_x:W].astype(np.float32)
        t = np.clip((126.0 - luma) / 66.0, 0.0, 1.0)
        f_crack = t * t * (3.0 - 2.0 * t)
        pocket = value_noise_2d(px_grid, py_grid, 44.0)
        grain = value_noise_2d(px_grid + 19.0, py_grid + 7.0, 5.0)
        pocket_blend = np.clip((pocket - 0.28) / 0.46, 0.0, 1.0)
        grain_mod = 0.92 + 0.16 * grain
        dust_r = (136.0 + 26.0 * pocket_blend) * grain_mod
        dust_g = (114.0 + 26.0 * pocket_blend) * grain_mod
        dust_b = (86.0 + 24.0 * pocket_blend) * grain_mod
        mix_amt = np.minimum(0.94, f_crack * (0.74 + 0.24 * pocket) * (0.90 + 0.20 * grain))
        mix_amt = np.where(crack_mask, mix_amt, 0.0)
        strip[:, :, 0] = np.round(r + (dust_r - r) * mix_amt)
        strip[:, :, 1] = np.round(g + (dust_g - g) * mix_amt)
        strip[:, :, 2] = np.round(b + (dust_b - b) * mix_amt)
    albedo[:, start_x:, :] = strip

    # --- PASS 2: temperHallColumnHighlights (u < 0.3125, v in [0.60, 0.995]) ---
    col_w = int(np.floor(W * 0.3125))
    y0 = int(np.floor(H * 0.60))
    y1 = min(H, int(np.ceil(H * 0.995)))
    v_band = np.arange(y0, y1, dtype=np.float32) / float(H)
    w_band = (smoothstep(0.61, 0.67, v_band) * (1.0 - smoothstep(0.96, 1.00, v_band)))[:, None]

    sub_a = albedo[y0:y1, :col_w, :]
    ra, ga, ba = sub_a[:, :, 0], sub_a[:, :, 1], sub_a[:, :, 2]
    bright = (ra > 130.0) | (ga > 105.0)
    tr = np.where(ra > 130.0, 130.0 + (ra - 130.0) * 0.30, ra)
    tg = np.where(ga > 105.0, 105.0 + (ga - 105.0) * 0.28, ga)
    tb = np.where(ba > 72.0, 72.0 + (ba - 72.0) * 0.38, ba)
    wb_a = np.where(bright, w_band, 0.0)
    sub_a[:, :, 0] = np.round(ra + (tr - ra) * wb_a)
    sub_a[:, :, 1] = np.round(ga + (tg - ga) * wb_a)
    sub_a[:, :, 2] = np.round(ba + (tb - ba) * wb_a)
    albedo[y0:y1, :col_w, :] = sub_a

    sub_o = orm[y0:y1, :col_w, :]
    rough_o = sub_o[:, :, 1]
    met_o = sub_o[:, :, 2]
    t_rough = np.maximum(rough_o, 204.0)
    t_met = np.minimum(met_o, np.round(met_o * 0.15))
    sub_o[:, :, 1] = np.round(rough_o + (t_rough - rough_o) * w_band)
    sub_o[:, :, 2] = np.round(met_o + (t_met - met_o) * w_band)
    orm[y0:y1, :col_w, :] = sub_o

    # --- PASS 3: applyHallPillarsDistressedGoldShader (u < 0.3120) ---
    col_x1 = int(np.floor(W * 0.3120))
    col_lin = srgb_to_linear(albedo[:, :col_x1, :] / 255.0)
    cr, cg, cb = col_lin[:, :, 0], col_lin[:, :, 1], col_lin[:, :, 2]
    cmax = np.maximum(cr, np.maximum(cg, cb))
    cmin = np.minimum(cr, np.minimum(cg, cb))
    chroma = cmax - cmin
    hp_gold = (
        smoothstep(0.18, 0.38, cr)
        * smoothstep(0.10, 0.24, cg)
        * smoothstep(1.5, 2.4, cr / np.maximum(cb, 0.02))
        * smoothstep(0.12, 0.26, chroma)
    )

    # Map column UV (u in [0, 0.312], v in [0, 1]) to representative 3D column surface coordinates
    # (column radius ~0.92 m, y in [-3.0, 5.5], seamless periodic cylinder in theta)
    uu = (np.arange(col_x1, dtype=np.float32) + 0.5) / float(col_x1)
    vv = (np.arange(H, dtype=np.float32) + 0.5) / float(H)
    UU, VV = np.meshgrid(uu, vv)
    theta = UU * (2.0 * np.pi)
    wp_x = 3.9 + 0.92 * np.cos(theta)
    wp_y = -3.0 + (1.0 - VV) * 8.5
    wp_z = -37.0 + 0.92 * np.sin(theta)

    broad = hp_fbm(wp_x * 0.95 + 1.3, wp_y * 0.95 + 0.4, wp_z * 0.95 - 2.1)
    med = hp_fbm(wp_x * 3.1 - 4.2, wp_y * 3.1 + 2.7, wp_z * 3.1 + 1.9)
    hammer = hp_fbm(wp_x * 11.5 + 0.7, wp_y * 11.5 - 3.3, wp_z * 11.5 + 5.1)
    streaks = hp_fbm(wp_x * 4.5, wp_y * 0.7, wp_z * 4.5)
    tarnish = np.clip((broad * 0.65 + streaks * 0.55 - 0.32) * 1.45, 0.0, 1.0)
    chip_field = broad * 0.58 + med * 0.42
    chip_mask = smoothstep(0.62, 0.69, chip_field) * (0.45 + 0.55 * smoothstep(-3.4, 2.5, wp_y))

    lum = cr * 0.2126 + cg * 0.7152 + cb * 0.0722
    desat = 0.30 + (0.36 - 0.30) * hp_gold
    col_lin = col_lin * (1.0 - desat[:, :, None]) + lum[:, :, None] * desat[:, :, None]

    antique = col_lin * np.array([0.86, 0.84, 0.78], dtype=np.float32)[None, None, :]
    antique *= (1.06 + (0.54 - 1.06) * tarnish)[:, :, None]
    antique *= (0.88 + 0.24 * hammer)[:, :, None]
    col_lin = col_lin * (1.0 - hp_gold[:, :, None]) + antique * hp_gold[:, :, None]

    grime = (0.84 + 0.24 * med) * (1.0 - hp_gold) + hp_gold
    col_lin *= grime[:, :, None]

    bare_stone = np.array([0.26, 0.20, 0.13], dtype=np.float32)[None, None, :] * (0.78 + 0.42 * hammer)[:, :, None]
    cm = (chip_mask * 0.92)[:, :, None]
    col_lin = col_lin * (1.0 - cm) + bare_stone * cm

    soot_zone = smoothstep(-0.9, -3.2, wp_y) * smoothstep(0.32, 0.72, streaks)
    col_lin *= (1.0 + (0.56 - 1.0) * (soot_zone * 0.75))[:, :, None]

    # Bake exact distressed roughness (G) and metalness (B) into ORM column strip
    gold_rough = np.clip(0.22 + 0.42 * tarnish + 0.26 * (1.0 - hammer), 0.18, 0.76)
    paint_rough = np.clip(0.78 + 0.14 * (1.0 - hammer), 0.72, 0.94)
    col_rough = paint_rough * (1.0 - hp_gold) + gold_rough * hp_gold
    col_rough = col_rough * (1.0 - chip_mask) + 0.93 * chip_mask

    gold_metal = np.clip(0.86 - 0.38 * tarnish - 0.12 * (1.0 - hammer), 0.35, 0.90)
    col_metal = (0.03 * (1.0 - hp_gold) + gold_metal * hp_gold) * (1.0 - chip_mask * 0.95)

    orm[:, :col_x1, 1] = np.clip(np.round(col_rough * 255.0), 0, 255)
    orm[:, :col_x1, 2] = np.clip(np.round(col_metal * 255.0), 0, 255)

    # --- PASS 4: toneHallWallPanels (mesh-space vertex tone rasterized to UV) ---
    full_lin = srgb_to_linear(albedo / 255.0)
    full_lin[:, :col_x1, :] = col_lin

    pos, nor, uv, idx = read_glb_mesh(glb_path)
    vtone = compute_vertex_tone(pos, nor)
    tone_512 = rasterize_tone_map(pos, uv, idx, vtone, size=512)
    # Upsample tone multiplier smoothly to 2048x2048
    tone_hi = np.stack(
        [
            np.asarray(Image.fromarray(tone_512[:, :, ch], mode="F").resize((W, H), Image.BILINEAR), dtype=np.float32)
            for ch in range(3)
        ],
        axis=2,
    )
    full_lin *= tone_hi

    out_albedo = np.clip(np.round(linear_to_srgb(full_lin) * 255.0), 0, 255).astype(np.uint8)
    out_albedo_path = assets_dir / "hall_pillars_albedo.png"
    Image.fromarray(out_albedo, mode="RGB").save(out_albedo_path, optimize=True, compress_level=9)

    # Downsample ORM cleanly to 1024x1024 (satisfies blenderAssets.test.ts >= 1024 px while saving bytes)
    orm_u8 = np.clip(np.round(orm), 0, 255).astype(np.uint8)
    orm_1024 = Image.fromarray(orm_u8, mode="RGB").resize((1024, 1024), Image.LANCZOS)
    out_orm_path = assets_dir / "hall_pillars_orm.png"
    orm_1024.save(out_orm_path, optimize=True, compress_level=9)

    # Update manifest.json rows for hall_pillars_albedo.png, hall_pillars_normal.png, and hall_pillars_orm.png
    man_path = assets_dir / "manifest.json"
    man = json.loads(man_path.read_text())
    a_bytes = out_albedo_path.stat().st_size
    o_bytes = out_orm_path.stat().st_size
    n_path = assets_dir / "hall_pillars_normal.png"
    n_bytes = n_path.stat().st_size
    a_sha = hashlib.sha256(out_albedo_path.read_bytes()).hexdigest()
    n_sha = hashlib.sha256(n_path.read_bytes()).hexdigest()
    o_sha = hashlib.sha256(out_orm_path.read_bytes()).hexdigest()
    for asset in man["assets"]:
        if asset["id"] == "hall_pillars":
            asset["textures"]["albedo"] = {
                "file": "hall_pillars_albedo.png",
                "px": W,
                "bytes": a_bytes,
                "mb": round(a_bytes / 1e6, 3),
                "sha256": a_sha,
            }
            asset["textures"]["normal"]["bytes"] = n_bytes
            asset["textures"]["normal"]["mb"] = round(n_bytes / 1e6, 3)
            asset["textures"]["normal"]["sha256"] = n_sha
            asset["textures"]["orm"] = {
                "file": "hall_pillars_orm.png",
                "px": 1024,
                "bytes": o_bytes,
                "mb": round(o_bytes / 1e6, 3),
                "sha256": o_sha,
            }
            asset["textureMb"] = round((a_bytes + n_bytes + o_bytes) / 1e6, 3)
    man["totals"]["textureMb"] = round(sum(a["textureMb"] for a in man["assets"]), 3)
    man_path.write_text(json.dumps(man, indent=1) + "\n")

    print(f"hall_pillars.glb        : {glb_path.stat().st_size} B (unchanged)")
    print(f"hall_pillars_albedo.png : {a_bytes} B ({W}x{H}, sha256={a_sha})")
    print(f"hall_pillars_orm.png    : {o_bytes} B (1024x1024, sha256={o_sha})")


if __name__ == "__main__":
    main()
