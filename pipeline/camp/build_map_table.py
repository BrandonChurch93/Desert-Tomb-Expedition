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

    # 1. Planked wooden tabletop (5 longitudinal weathered planks + 2 underside cleats)
    plank_n = 5
    plank_d = (td - 0.016) / plank_n
    top_y = th * 0.5 - 0.017
    for i in range(plank_n):
        pz = -td * 0.5 + 0.008 + plank_d * (i + 0.5)
        mb.add_box(tw, 0.034, plank_d - 0.004, matrix=T @ make_transform(0.0, top_y, pz), uv_rect=UV_WOOD)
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
    size = 384
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.55, dtype=np.float32)
    ao = np.full((size, size), 0.90, dtype=np.float32)
    rough = np.full((size, size), 0.80, dtype=np.float32)
    metal = np.full((size, size), 0.02, dtype=np.float32)

    # Warm honey-oak table planks (v < 0.64) — smooth longitudinal wood grain without moire speckles
    grain = np.sin(vv * 34.0 * math.pi + np.sin(uu * 8.0 * math.pi) * 1.4) * 0.045 + np.sin(vv * 16.0 * math.pi) * 0.025
    m_wood = vv < 0.64
    albedo[m_wood] = np.stack([
        np.clip(0.56 + grain, 0.26, 0.74),
        np.clip(0.38 + grain * 0.75, 0.16, 0.54),
        np.clip(0.20 + grain * 0.50, 0.08, 0.32),
    ], axis=-1)[m_wood]
    height[m_wood] = np.clip(0.55 + grain * 1.8, 0.0, 1.0)[m_wood]
    rough[m_wood] = 0.80

    # Dark chestnut saddle leather journal cover (v >= 0.64, u < 0.50)
    pebble = np.sin(uu * 120.0 * math.pi) * np.sin(vv * 120.0 * math.pi) * 0.025
    m_leath = (vv >= 0.64) & (uu < 0.50)
    albedo[m_leath] = np.stack([
        np.clip(0.26 + pebble, 0.12, 0.40),
        np.clip(0.14 + pebble * 0.7, 0.06, 0.24),
        np.clip(0.08 + pebble * 0.5, 0.03, 0.16),
    ], axis=-1)[m_leath]
    height[m_leath] = np.clip(0.50 + pebble * 4.0, 0.0, 1.0)[m_leath]
    rough[m_leath] = 0.62

    # Cream handwritten field journal pages (v >= 0.64, u >= 0.50)
    lines = np.exp(-((np.mod(vv * 48.0, 1.0) - 0.5) / 0.12) ** 2) * 0.16
    margin = (uu > 0.55) & (uu < 0.94) & (vv > 0.69) & (vv < 0.94)
    ink = np.where(margin, lines * (0.6 + 0.4 * np.sin(uu * 65.0 * math.pi)), 0.0)
    m_pages = (vv >= 0.64) & (uu >= 0.50)
    albedo[m_pages] = np.stack([
        np.clip(0.86 - ink * 0.50, 0.25, 0.92),
        np.clip(0.79 - ink * 0.52, 0.20, 0.86),
        np.clip(0.64 - ink * 0.48, 0.15, 0.74),
    ], axis=-1)[m_pages]
    height[m_pages] = 0.52
    rough[m_pages] = 0.92

    save_png_rgb(albedo, ALBEDO_PATH)
    h_256 = np.asarray(Image.fromarray((height * 255).astype(np.uint8)).resize((256, 256), Image.BILINEAR), dtype=np.float32) / 255.0
    save_png_rgb(normal_from_height(h_256, 2.2, 2.2), NORMAL_PATH)
    orm_256 = Image.fromarray((np.clip(np.stack([ao, rough, metal], axis=-1), 0, 1) * 255).astype(np.uint8), mode="RGB").resize((256, 256), Image.BILINEAR)
    orm_256.save(ORM_PATH, optimize=True)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_map_table: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
