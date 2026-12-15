"""
Build Dig Camp folding wooden trestle map table + open field journal (camp.folding-trestle-map-table)
via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_map_table.glb
  public/assets/camp/camp_map_table_albedo.png
  public/assets/camp/camp_map_table_normal.png
  public/assets/camp/camp_map_table_orm.png

Matches CAMP_MAP_TABLE in src/world/camp/spec.ts (centre=[24.008, -0.825, 52.523], size=[1.5, 0.75, 0.7], turnYDeg=8.2).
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

GLB_PATH = os.path.join(OUT_DIR, "camp_map_table.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_map_table_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_map_table_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_map_table_orm.png")

CENTRE = (24.008, -0.825, 52.523)
SIZE = (1.5, 0.75, 0.7)
TURN_Y_RAD = math.radians(8.2)

UV_WOOD = (0.02, 0.02, 0.98, 0.62)
UV_LEATHER = (0.02, 0.66, 0.48, 0.98)
UV_PAGES = (0.52, 0.66, 0.98, 0.98)


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    cx, cy, cz = CENTRE
    tw, th, td = SIZE
    T = make_transform(cx, cy, cz, 0.0, TURN_Y_RAD, 0.0)

    # 1. Solid planked wooden tabletop (1 contiguous slab avoids sub-pixel 4mm crack dot-aliasing
    #    at 1-sample rough 1280x720 while plank joints & bevels are cleanly rendered in 512px PBR)
    top_y = th * 0.5 - 0.017
    mb.add_box(tw, 0.034, td, matrix=T @ make_transform(0.0, top_y, 0.0), uv_rect=UV_WOOD)
    for sx in (-1.0, 1.0):
        mb.add_box(0.055, 0.036, td - 0.06, matrix=T @ make_transform(sx * (tw * 0.5 - 0.14), th * 0.5 - 0.052, 0.0), uv_rect=UV_WOOD)

    # 2. Folding X-trestle legs (left & right X-frames + lower stretcher bar + central crossbars)
    leg_h = th - 0.04
    leg_len = math.hypot(leg_h, td * 0.76)
    leg_ang = math.atan2(td * 0.76, leg_h)
    for sx in (-1.0, 1.0):
        lx = sx * (tw * 0.5 - 0.24)
        for sz in (-1.0, 1.0):
            # Front-to-back crossed legs
            mb.add_box(0.046, leg_len, 0.038, matrix=T @ make_transform(lx + sz * 0.022, -0.02, 0.0, sz * leg_ang, 0.0, 0.0), uv_rect=UV_WOOD)
        # Pivot bolt pin at X-crossing
        mb.add_cylinder(0.014, 0.014, 0.095, segs=6, matrix=T @ make_transform(lx, -0.02, 0.0, 0.0, 0.0, math.pi * 0.5), uv_rect=UV_LEATHER)
    # Longitudinal lower stretcher rail connecting left and right X-trestles
    mb.add_box(tw - 0.44, 0.042, 0.034, matrix=T @ make_transform(0.0, -0.18, 0.0), uv_rect=UV_WOOD)
    # Upper apron rails under tabletop
    for sz in (-1.0, 1.0):
        mb.add_box(tw - 0.36, 0.038, 0.026, matrix=T @ make_transform(0.0, th * 0.5 - 0.055, sz * (td * 0.5 - 0.12)), uv_rect=UV_WOOD)

    # 3. Open leather-bound expedition field journal near front-left of tabletop
    J = T @ make_transform(-0.46, th * 0.5 + 0.014, 0.21, 0.0, 0.28, 0.0)
    # Leather covers (left, right, spine)
    mb.add_box(0.145, 0.010, 0.205, matrix=J @ make_transform(-0.078, -0.004, 0.0, 0.0, 0.0, 0.03), uv_rect=UV_LEATHER)
    mb.add_box(0.145, 0.010, 0.205, matrix=J @ make_transform(0.078, -0.004, 0.0, 0.0, 0.0, -0.03), uv_rect=UV_LEATHER)
    mb.add_box(0.026, 0.012, 0.208, matrix=J @ make_transform(0.0, -0.005, 0.0), uv_rect=UV_LEATHER)
    # Arched cream paper page blocks (left & right)
    mb.add_box(0.132, 0.015, 0.190, matrix=J @ make_transform(-0.072, 0.006, 0.0, 0.0, 0.0, 0.045), uv_rect=UV_PAGES)
    mb.add_box(0.132, 0.015, 0.190, matrix=J @ make_transform(0.072, 0.006, 0.0, 0.0, 0.0, -0.045), uv_rect=UV_PAGES)

    return mb.write_glb(GLB_PATH, name="camp_map_table_mesh")


def build_maps():
    """
    Synthesise crisp 512x512 weathered sun-bleached expedition pine plank PBR maps
    matching 3d068223's rustic drift-brown wood grain, plank bevels, knots, hairline splits,
    and desert dust patina (plus clean saddle leather & field journal pages with zero dot artifacts).
    """
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    tau = 2.0 * math.pi

    rng = np.random.default_rng(192204)
    def smooth_n(gx, gy):
        raw = rng.uniform(0.0, 1.0, (gy, gx)).astype(np.float32)
        return np.asarray(Image.fromarray((raw * 255).astype(np.uint8)).resize((size, size), Image.BILINEAR), dtype=np.float32) / 255.0

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.55, dtype=np.float32)
    ao = np.full((size, size), 0.90, dtype=np.float32)
    rough = np.full((size, size), 0.84, dtype=np.float32)
    metal = np.full((size, size), 0.01, dtype=np.float32)

    # Weathered expedition pine table planks (v < 0.64, 5 soft-beveled planks with mip-safe joints)
    m_wood = vv < 0.64
    v_norm = np.clip(vv / 0.64, 0.0, 1.0)
    plank_idx = np.floor(v_norm * 5.0).astype(np.int32)
    plank_v = np.mod(v_norm * 5.0, 1.0)
    seam_dist = np.minimum(plank_v, 1.0 - plank_v)
    seam = np.where(seam_dist < 0.065, np.maximum(0.0, 1.0 - seam_dist / 0.065) ** 1.7, 0.0)
    plank_tones = np.array([0.07, -0.06, 0.05, -0.05, 0.03], dtype=np.float32)
    plank_tone = plank_tones[np.clip(plank_idx, 0, 4)]
    p_phase = plank_idx.astype(np.float32) * 2.13

    warp = (smooth_n(6, 12) - 0.5) * 0.22 + 0.05 * np.sin(uu * 3.0 * tau + p_phase)
    fibers = 0.5 + 0.5 * np.sin((plank_v * 11.0 + warp * 7.0 + p_phase) * tau)
    fine_fibers = 0.5 + 0.5 * np.sin((plank_v * 28.0 + warp * 10.0 - p_phase) * tau)
    grain_n = smooth_n(12, 64)
    dust_n = smooth_n(10, 10)
    split_n = smooth_n(8, 72)
    split = np.clip(1.0 - np.abs(split_n - 0.5) * 16.0, 0.0, 1.0) ** 2.2 * 0.16

    # Natural organic wood knots (2 subtle oval knots, zero grid dots)
    k1 = np.exp(-(((uu - 0.27) / 0.055) ** 2 + ((v_norm - 0.34) / 0.055) ** 2)) * 0.24
    k2 = np.exp(-(((uu - 0.74) / 0.048) ** 2 + ((v_norm - 0.66) / 0.050) ** 2)) * 0.20
    knot = k1 + k2

    # Warm sun-bleached expedition pine matching 3d068223's light-medium honey/driftwood table
    wood_val = 0.84 + plank_tone + (fibers - 0.5) * 0.24 + (fine_fibers - 0.5) * 0.10 + (grain_n - 0.5) * 0.16
    shade = np.clip(wood_val * (1.0 - seam * 0.44 - split * 0.30 - knot * 0.42), 0.24, 1.12)
    dust = np.clip((dust_n - 0.50) * 0.85 + seam * 0.14, 0.0, 0.28)
    r_w = np.clip((206.0 * shade + dust * 46.0) / 255.0, 0.16, 0.94)
    g_w = np.clip((168.0 * shade + dust * 42.0) / 255.0, 0.12, 0.86)
    b_w = np.clip((118.0 * shade + dust * 36.0) / 255.0, 0.07, 0.74)
    albedo[m_wood] = np.stack([r_w, g_w, b_w], axis=-1)[m_wood]
    height[m_wood] = np.clip(0.58 + (fibers - 0.5) * 0.20 + (fine_fibers - 0.5) * 0.08 + (grain_n - 0.5) * 0.10 - seam * 0.36 - split * 0.16 - knot * 0.14, 0.06, 0.96)[m_wood]
    ao[m_wood] = np.clip(0.94 - seam * 0.36 - split * 0.16 - knot * 0.20, 0.42, 1.0)[m_wood]
    rough[m_wood] = np.clip(0.84 + seam * 0.10 + dust * 0.16 - fibers * 0.05, 0.76, 0.96)[m_wood]

    # Dark chestnut saddle leather journal cover (v >= 0.64, u < 0.50) — smooth organic leather, NO aliasing dots
    leath_n = 0.6 * smooth_n(24, 24) + 0.4 * smooth_n(48, 48)
    m_leath = (vv >= 0.64) & (uu < 0.50)
    albedo[m_leath] = np.stack([
        np.clip(0.24 + (leath_n - 0.5) * 0.07, 0.12, 0.38),
        np.clip(0.14 + (leath_n - 0.5) * 0.05, 0.06, 0.24),
        np.clip(0.08 + (leath_n - 0.5) * 0.03, 0.03, 0.16),
    ], axis=-1)[m_leath]
    height[m_leath] = np.clip(0.50 + (leath_n - 0.5) * 0.18, 0.0, 1.0)[m_leath]
    rough[m_leath] = 0.66
    ao[m_leath] = 0.88

    # Cream weathered field journal pages (v >= 0.64, u >= 0.50) — soft parchment without dot artifacts
    paper_n = smooth_n(16, 16)
    lines = np.exp(-((np.mod(vv * 36.0, 1.0) - 0.5) / 0.14) ** 2) * 0.09
    margin = (uu > 0.55) & (uu < 0.94) & (vv > 0.69) & (vv < 0.94)
    ink = np.where(margin, lines, 0.0)
    m_pages = (vv >= 0.64) & (uu >= 0.50)
    albedo[m_pages] = np.stack([
        np.clip(0.84 - ink * 0.35 + (paper_n - 0.5) * 0.06, 0.35, 0.92),
        np.clip(0.77 - ink * 0.38 + (paper_n - 0.5) * 0.06, 0.30, 0.86),
        np.clip(0.63 - ink * 0.35 + (paper_n - 0.5) * 0.05, 0.22, 0.74),
    ], axis=-1)[m_pages]
    height[m_pages] = 0.52
    rough[m_pages] = 0.92
    ao[m_pages] = 0.92

    save_png_rgb(albedo, ALBEDO_PATH)
    # Full 512x512 normal & ORM so weathered wood grain & plank seams stay crisp!
    save_png_rgb(normal_from_height(height, 3.0, 3.0), NORMAL_PATH)
    save_png_rgb(np.clip(np.stack([ao, rough, metal], axis=-1), 0.0, 1.0), ORM_PATH)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_map_table: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
