"""
Build Dig Camp leaning expedition shovel (camp.shovel) via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_shovel.glb
  public/assets/camp/camp_shovel_albedo.png
  public/assets/camp/camp_shovel_normal.png
  public/assets/camp/camp_shovel_orm.png

Matches the exact leaning placement against CAMP_TENT front-right wall in src/world/camp/geometry.ts.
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

GLB_PATH = os.path.join(OUT_DIR, "camp_shovel.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_shovel_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_shovel_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_shovel_orm.png")

TENT_CENTRE = (17.497, 0.0, 52.397)
TENT_SIZE = (3.5, 2.4, 3.0)
TENT_TURN_Y = math.radians(10.0)

UV_ASH_WOOD = (0.02, 0.02, 0.48, 0.98)
UV_STEEL = (0.52, 0.02, 0.98, 0.98)


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    cx, cy, cz = TENT_CENTRE
    w, h, d = TENT_SIZE
    tent_T = make_transform(cx, cy, cz, 0.0, TENT_TURN_Y, 0.0)
    S = tent_T @ make_transform(w * 0.5 + 0.10, -h * 0.5 + 0.44, d * 0.5 - 0.82, 0.06, math.pi * 0.46, 0.26)

    # 1. Ash-wood shaft (0.68 m long) + D-grip handle at top
    mb.add_cylinder(0.017, 0.019, 0.68, segs=10, matrix=S @ make_transform(0.0, 0.08, 0.0), uv_rect=UV_ASH_WOOD)
    # D-grip wooden crossbar
    mb.add_cylinder(0.014, 0.014, 0.118, segs=8, matrix=S @ make_transform(0.0, 0.495, 0.0, 0.0, 0.0, math.pi * 0.5), uv_rect=UV_ASH_WOOD)
    # D-grip side yoke arms (left & right)
    for sx in (-1.0, 1.0):
        mb.add_cylinder(0.010, 0.012, 0.095, segs=6, matrix=S @ make_transform(sx * 0.044, 0.452, 0.0, 0.0, 0.0, -sx * 0.30), uv_rect=UV_STEEL)
    # Neck ferrule collar
    mb.add_cylinder(0.023, 0.021, 0.042, segs=10, matrix=S @ make_transform(0.0, 0.415, 0.0), uv_rect=UV_STEEL)

    # 2. Riveted steel socket at lower shaft
    mb.add_cylinder(0.022, 0.026, 0.125, segs=10, matrix=S @ make_transform(0.0, -0.245, 0.008), uv_rect=UV_STEEL)

    # 3. Dished pointed steel spade blade (curved grid with central spine + turned foot-treads)
    B = S @ make_transform(0.0, -0.385, 0.022, 0.10, 0.0, 0.0)
    nx, ny = 9, 10
    blade = np.zeros((ny, nx, 3), dtype=np.float64)
    blade_h = 0.275
    blade_w = 0.205
    for iy in range(ny):
        fy = iy / (ny - 1)  # 0 = top shoulder, 1 = pointed tip
        ly = (0.5 - fy) * blade_h
        # Taper width into a rounded digging point on lower 55%
        width_scale = 1.0 if fy < 0.42 else max(0.08, math.cos(((fy - 0.42) / 0.58) * math.pi * 0.48))
        for ix in range(nx):
            fx = ix / (nx - 1)
            lx = (fx - 0.5) * blade_w * width_scale
            # Concave scoop dish + subtle central stiffening frog ridge
            u_norm = (fx - 0.5) * 2.0
            dish_z = 0.020 * (u_norm * u_norm) * (1.0 - fy * 0.65)
            spine_z = -0.008 * math.exp(-(u_norm / 0.22) ** 2) * (1.0 - fy * 0.85)
            # Forward turned foot-step lip at very top edge
            lip_z = 0.016 if iy == 0 and abs(u_norm) > 0.28 else 0.0
            blade[iy, ix] = (lx, ly, dish_z + spine_z + lip_z)
    flat = blade.reshape(-1, 3)
    blade_world = ((flat @ B[:3, :3].T) + B[:3, 3]).reshape(ny, nx, 3)
    mb.add_grid(blade_world, uv_rect=UV_STEEL, double_sided=True)

    return mb.write_glb(GLB_PATH, name="camp_shovel_mesh")


def build_maps():
    size = 256
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.55, dtype=np.float32)
    ao = np.full((size, size), 0.90, dtype=np.float32)
    rough = np.full((size, size), 0.72, dtype=np.float32)
    metal = np.full((size, size), 0.02, dtype=np.float32)

    # Hand-rubbed warm ash wood shaft (u < 0.50)
    grain = np.sin(uu * 88.0 * math.pi + np.sin(vv * 10.0 * math.pi) * 1.4) * 0.055
    m_wood = uu < 0.50
    albedo[m_wood] = np.stack([
        np.clip(0.60 + grain, 0.28, 0.78),
        np.clip(0.45 + grain * 0.75, 0.20, 0.62),
        np.clip(0.26 + grain * 0.50, 0.10, 0.40),
    ], axis=-1)[m_wood]
    height[m_wood] = np.clip(0.55 + grain * 2.6, 0.0, 1.0)[m_wood]

    # Sand-scoured weathered steel blade with dusty ochre edge (u >= 0.50)
    scuff = np.sin(vv * 74.0 * math.pi + uu * 22.0 * math.pi) * 0.04
    dust = np.clip((vv - 0.60) * 1.8, 0.0, 0.55)
    m_steel = uu >= 0.50
    albedo[m_steel] = np.stack([
        np.clip(0.38 + scuff + dust * 0.30, 0.18, 0.72),
        np.clip(0.36 + scuff + dust * 0.20, 0.16, 0.62),
        np.clip(0.34 + scuff + dust * 0.08, 0.15, 0.50),
    ], axis=-1)[m_steel]
    height[m_steel] = np.clip(0.58 + scuff * 2.5, 0.0, 1.0)[m_steel]
    rough[m_steel] = np.clip(0.42 + dust * 0.45, 0.35, 0.90)[m_steel]
    metal[m_steel] = np.clip(0.84 - dust * 0.70, 0.10, 0.90)[m_steel]

    save_png_rgb(albedo, ALBEDO_PATH)
    save_png_rgb(normal_from_height(height, 2.0, 2.0), NORMAL_PATH)
    save_png_rgb(np.stack([ao, rough, metal], axis=-1), ORM_PATH)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_shovel: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
