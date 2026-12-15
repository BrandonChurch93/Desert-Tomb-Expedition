"""
Build Dig Camp open straw-lined wooden crate (camp.open-crate-lined-with-straw) via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_open_crate.glb
  public/assets/camp/camp_open_crate_albedo.png
  public/assets/camp/camp_open_crate_normal.png
  public/assets/camp/camp_open_crate_orm.png

Matches CAMP_OPEN_CRATE in src/world/camp/spec.ts (centre=[22.225, -1.05, 54.381], size=[1.1, 0.3, 0.6], turnYDeg=62.2).
Keeps the upper interior cavity clear for the 3 interactive hero tools (torch, prybar, sun disc).
"""

import math
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from glb_writer import MeshBuilder, make_transform, normal_from_height, save_png_rgb

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")

GLB_PATH = os.path.join(OUT_DIR, "camp_open_crate.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_open_crate_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_open_crate_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_open_crate_orm.png")

CENTRE = (22.225, -1.05, 54.381)
SIZE = (1.1, 0.3, 0.6)
TURN_Y_RAD = math.radians(62.2)

# 4 distinct plank UV strips so every horizontal board has unique grain & weathering
UV_PLANKS = [
    (0.01, 0.01, 0.99, 0.12),
    (0.01, 0.13, 0.99, 0.24),
    (0.01, 0.25, 0.99, 0.36),
    (0.01, 0.37, 0.99, 0.48),
]
UV_STRAW = (0.01, 0.51, 0.74, 0.99)
UV_IRON = (0.76, 0.51, 0.99, 0.99)


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    cx, cy, cz = CENTRE
    w, h, d = SIZE
    wall = 0.032
    T = make_transform(cx, cy, cz, 0.0, TURN_Y_RAD, 0.0)

    # 1. Thin dark shadow-backing strips behind the 4 outer slatted walls (keeps interior cavity 100% open for straw & tools!)
    liner_h = h - 0.036
    for sz in (-1.0, 1.0):
        mb.add_box(w - 0.056, liner_h, 0.008, matrix=T @ make_transform(0.0, -0.008, sz * (d * 0.5 - wall - 0.004)), uv_rect=UV_IRON)
    for sx in (-1.0, 1.0):
        mb.add_box(0.008, liner_h, d - wall * 2.0 - 0.016, matrix=T @ make_transform(sx * (w * 0.5 - wall - 0.004), -0.008, 0.0), uv_rect=UV_IRON)

    # 2. Bottom floor board + 4 crisp physically separated rough-sawn planks per wall with slight thickness relief
    mb.add_box(w - 0.02, 0.026, d - 0.02, matrix=T @ make_transform(0.0, -h * 0.5 + 0.013, 0.0), uv_rect=UV_PLANKS[0])
    n_slats = 4
    gap = 0.0085
    slat_h = (h - 0.014 - gap * (n_slats - 1)) / n_slats
    offsets = (-0.0025, 0.0030, -0.0018, 0.0022)
    for s in range(n_slats):
        sy = -h * 0.5 + 0.007 + slat_h * 0.5 + s * (slat_h + gap)
        uv_p = UV_PLANKS[s % len(UV_PLANKS)]
        out_bias = offsets[s]
        for sz in (-1.0, 1.0):
            mb.add_box(
                w - 0.012,
                slat_h,
                wall + out_bias,
                matrix=T @ make_transform(0.0, sy, sz * (d * 0.5 - (wall + out_bias) * 0.5 + out_bias * 0.4)),
                uv_rect=uv_p,
            )
        for sx in (-1.0, 1.0):
            mb.add_box(
                wall + out_bias,
                slat_h,
                d - wall * 2.0,
                matrix=T @ make_transform(sx * (w * 0.5 - (wall + out_bias) * 0.5 + out_bias * 0.4), sy, 0.0),
                uv_rect=UV_PLANKS[(s + 1) % len(UV_PLANKS)],
            )

    # 3. Sturdy proud corner vertical wooden posts + nail heads on each plank end
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            mb.add_box(
                0.048,
                h + 0.012,
                0.048,
                matrix=T @ make_transform(sx * (w * 0.5 - 0.016), 0.003, sz * (d * 0.5 - 0.016)),
                uv_rect=UV_PLANKS[2],
            )
            # Forged nail heads fastening each plank into the corner post
            for s in range(n_slats):
                sy = -h * 0.5 + 0.007 + slat_h * 0.5 + s * (slat_h + gap)
                mb.add_box(
                    0.011,
                    0.011,
                    0.006,
                    matrix=T @ make_transform(sx * (w * 0.5 - 0.022), sy, sz * (d * 0.5 + 0.008)),
                    uv_rect=UV_IRON,
                )

    # 4. Sculpted golden-straw bedding cushion inside bottom of crate
    gx, gz = 14, 9
    straw_grid = np.zeros((gz, gx, 3), dtype=np.float64)
    iw = w - wall * 2.0 - 0.02
    id_ = d - wall * 2.0 - 0.02
    for iz in range(gz):
        fz = iz / (gz - 1)
        lz = (fz - 0.5) * id_
        for ix in range(gx):
            fx = ix / (gx - 1)
            lx = (fx - 0.5) * iw
            edge = max(abs(fx * 2.0 - 1.0), abs(fz * 2.0 - 1.0))
            mound = 0.072 * (0.55 + 0.65 * (edge * edge)) + 0.018 * math.sin(lx * 14.0 + lz * 11.0)
            ly = -h * 0.5 + 0.055 + mound
            straw_grid[iz, ix] = (lx, ly, lz)
    flat = straw_grid.reshape(-1, 3)
    straw_world = ((flat @ T[:3, :3].T) + T[:3, 3]).reshape(gz, gx, 3)
    mb.add_grid(straw_world, uv_rect=UV_STRAW, double_sided=False)

    # 5. Individual criss-crossing loose straw stalks tucked around the inner rim & bedding
    rng = np.random.default_rng(1922)
    for i in range(72):
        sx = rng.uniform(-iw * 0.45, iw * 0.45)
        sz = rng.uniform(-id_ * 0.45, id_ * 0.45)
        edge = max(abs(sx) / (iw * 0.5), abs(sz) / (id_ * 0.5))
        sy = -h * 0.5 + 0.115 + 0.055 * (edge * edge) + rng.uniform(-0.010, 0.018)
        yaw = rng.uniform(0.0, math.pi)
        pitch = rng.uniform(-0.22, 0.22)
        slen = rng.uniform(0.16, 0.30)
        mb.add_box(slen, 0.010, 0.014, matrix=T @ make_transform(sx, sy, sz, pitch, yaw, 0.0), uv_rect=UV_STRAW)

    return mb.write_glb(GLB_PATH, name="camp_open_crate_mesh")


def build_maps():
    """
    Synthesise crisp 512x512 weathered sun-bleached expedition pine open-crate PBR maps
    matching 3d068223's rustic drift-brown wood slats, grain fibers, knots, splits,
    desert dust patina, golden dry straw, and forged iron nails.
    """
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    tau = 2.0 * math.pi

    rng = np.random.default_rng(192206)
    def smooth_n(gx, gy):
        raw = rng.uniform(0.0, 1.0, (gy, gx)).astype(np.float32)
        return np.asarray(Image.fromarray((raw * 255).astype(np.uint8)).resize((size, size), Image.BILINEAR), dtype=np.float32) / 255.0

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.55, dtype=np.float32)
    ao = np.full((size, size), 0.90, dtype=np.float32)
    rough = np.full((size, size), 0.88, dtype=np.float32)
    metal = np.full((size, size), 0.01, dtype=np.float32)

    # Rough-sawn weathered expedition pine slats (v < 0.50, 4 distinct plank bands)
    m_wood = vv < 0.50
    v_norm = np.clip(vv / 0.50, 0.0, 1.0)
    band_idx = np.floor(v_norm * 4.0).astype(np.int32)
    v_local = np.mod(v_norm * 4.0, 1.0)
    seam_dist = np.minimum(v_local, 1.0 - v_local)
    seam = np.where(seam_dist < 0.055, np.maximum(0.0, 1.0 - seam_dist / 0.055) ** 1.45, 0.0)
    bevel = np.where((seam_dist >= 0.055) & (seam_dist < 0.11), 1.0 - (seam_dist - 0.055) / 0.055, 0.0)

    plank_tones = np.array([0.08, -0.07, 0.06, -0.06], dtype=np.float32)
    tone = plank_tones[np.clip(band_idx, 0, 3)]
    phase = band_idx.astype(np.float32) * 1.73
    warp = (smooth_n(6, 16) - 0.5) * 0.24 + 0.06 * np.sin(uu * 3.0 * tau + phase)
    fibers = 0.5 + 0.5 * np.sin((v_local * 13.0 + warp * 8.0 + phase) * tau)
    fine_fibers = 0.5 + 0.5 * np.sin((v_local * 38.0 + warp * 12.0 - phase) * tau)
    grain_n = smooth_n(12, 96)
    dust_n = smooth_n(12, 12)
    split_n = smooth_n(8, 100)
    split = np.clip(1.0 - np.abs(split_n - 0.5) * 18.0, 0.0, 1.0) ** 2.2 * 0.24
    knot1 = np.exp(-(((uu - 0.28) / 0.045) ** 2 + ((v_local - 0.45) / 0.16) ** 2)) * 0.26
    knot2 = np.exp(-(((uu - 0.74) / 0.040) ** 2 + ((v_local - 0.60) / 0.14) ** 2)) * 0.22
    knot = knot1 + knot2

    # Warm sun-bleached expedition pine matching 3d068223's light-medium honey/driftwood open crate
    wood_val = 0.82 + tone + (fibers - 0.5) * 0.26 + (fine_fibers - 0.5) * 0.12 + (grain_n - 0.5) * 0.16
    shade = np.clip(wood_val * (1.0 - seam * 0.62 - split * 0.34 - knot * 0.44) + bevel * 0.06, 0.16, 1.12)
    dust = np.clip((dust_n - 0.50) * 0.88 + seam * 0.22, 0.0, 0.30)
    albedo[m_wood] = np.stack([
        np.clip((208.0 * shade + dust * 48.0) / 255.0, 0.12, 0.94),
        np.clip((170.0 * shade + dust * 44.0) / 255.0, 0.09, 0.85),
        np.clip((120.0 * shade + dust * 38.0) / 255.0, 0.06, 0.74),
    ], axis=-1)[m_wood]
    height[m_wood] = np.clip(0.56 + (fibers - 0.5) * 0.24 + (fine_fibers - 0.5) * 0.10 + (grain_n - 0.5) * 0.12 - seam * 0.48 - split * 0.22 - knot * 0.18, 0.04, 0.96)[m_wood]
    ao[m_wood] = np.clip(0.92 - seam * 0.46 - split * 0.20 - knot * 0.24, 0.38, 1.0)[m_wood]
    rough[m_wood] = np.clip(0.86 + seam * 0.10 + dust * 0.16 - fibers * 0.06, 0.76, 0.98)[m_wood]

    # Golden dry wheat straw (v >= 0.50, u < 0.75)
    straw_n = smooth_n(32, 32)
    stalks = (
        np.sin((uu * 42.0 + vv * 28.0) * math.pi) * 0.07
        + np.sin((uu * 24.0 - vv * 52.0) * math.pi) * 0.06
        + (straw_n - 0.5) * 0.08
    )
    m_straw = (vv >= 0.50) & (uu < 0.75)
    albedo[m_straw] = np.stack([
        np.clip(0.78 + stalks, 0.44, 0.94),
        np.clip(0.65 + stalks * 0.85, 0.36, 0.82),
        np.clip(0.32 + stalks * 0.55, 0.15, 0.48),
    ], axis=-1)[m_straw]
    height[m_straw] = np.clip(0.55 + stalks * 3.4, 0.0, 1.0)[m_straw]
    rough[m_straw] = 0.94
    ao[m_straw] = np.clip(0.84 + stalks * 1.1, 0.50, 1.0)[m_straw]

    # Dark interior liner & forged iron nails (v >= 0.50, u >= 0.75)
    m_iron = (vv >= 0.50) & (uu >= 0.75)
    albedo[m_iron] = np.array([0.13, 0.10, 0.07], dtype=np.float32)
    height[m_iron] = 0.45
    rough[m_iron] = 0.72
    metal[m_iron] = 0.35

    save_png_rgb(albedo, ALBEDO_PATH)
    save_png_rgb(normal_from_height(height, 3.2, 3.2), NORMAL_PATH)
    save_png_rgb(np.clip(np.stack([ao, rough, metal], axis=-1), 0.0, 1.0), ORM_PATH)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_open_crate: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
