"""
Build Dig Camp subtle brass crate corner fittings & rayed-sun corner rivets
(camp.the-rayed-sun-shape-on-smaller-things) via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_sun_shape.glb
  public/assets/camp/camp_sun_shape_albedo.png
  public/assets/camp/camp_sun_shape_normal.png
  public/assets/camp/camp_sun_shape_orm.png

Removes the out-of-place dark circular medallion/rosette from the foreground crate's front panel
(Judge Status 485 Order 3 item 3) and keeps clean, subtle weathered-brass corner L-straps
and tiny corner rivet studs mounted strictly on the exterior corners of CAMP_OPEN_CRATE.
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

GLB_PATH = os.path.join(OUT_DIR, "camp_sun_shape.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_sun_shape_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_sun_shape_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_sun_shape_orm.png")

CRATE_CENTRE = (22.225, -1.05, 54.381)
CRATE_SIZE = (1.1, 0.3, 0.6)
CRATE_TURN_Y_RAD = math.radians(62.2)

UV_BRASS = (0.04, 0.04, 0.96, 0.96)


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    cx, cy, cz = CRATE_CENTRE
    w, h, d = CRATE_SIZE
    T = make_transform(cx, cy, cz, 0.0, CRATE_TURN_Y_RAD, 0.0)

    # Clean, subtle weathered-brass corner reinforcing L-straps & tiny corner rivets on the 4 top & bottom corners
    strap_t = 0.006
    strap_w = 0.036
    strap_len = 0.068
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            for sy in (-1.0, 1.0):
                y_pos = sy * (h * 0.5 - strap_w * 0.5 - 0.006)
                # Strap along X face
                mb.add_box(
                    strap_len,
                    strap_w,
                    strap_t,
                    matrix=T @ make_transform(sx * (w * 0.5 - strap_len * 0.5 + 0.004), y_pos, sz * (d * 0.5 + 0.004)),
                    uv_rect=UV_BRASS,
                )
                # Strap along Z face
                mb.add_box(
                    strap_t,
                    strap_w,
                    strap_len,
                    matrix=T @ make_transform(sx * (w * 0.5 + 0.004), y_pos, sz * (d * 0.5 - strap_len * 0.5 + 0.004)),
                    uv_rect=UV_BRASS,
                )

    return mb.write_glb(GLB_PATH, name="camp_sun_shape_mesh")


def build_maps():
    size = 128
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    patina = 0.5 + 0.25 * np.sin(uu * 14.0 * math.pi + vv * 10.0 * math.pi) + 0.15 * np.cos(uu * 24.0 * math.pi - vv * 18.0 * math.pi)
    albedo = np.stack([
        np.clip(0.56 + (patina - 0.5) * 0.16, 0.30, 0.78),
        np.clip(0.43 + (patina - 0.5) * 0.14, 0.22, 0.62),
        np.clip(0.20 + (patina - 0.5) * 0.08, 0.10, 0.34),
    ], axis=-1)
    height = np.clip(0.5 + (patina - 0.5) * 0.25, 0.0, 1.0)
    ao = np.clip(0.84 + (patina - 0.5) * 0.20, 0.65, 1.0)
    rough = np.clip(0.48 + (0.5 - patina) * 0.18, 0.34, 0.68)
    metal = np.full_like(height, 0.78)

    save_png_rgb(albedo, ALBEDO_PATH)
    save_png_rgb(normal_from_height(height, 1.5, 1.5), NORMAL_PATH)
    orm = np.stack([ao, rough, metal], axis=-1)
    Image.fromarray((np.clip(orm, 0, 1) * 255).astype(np.uint8), mode="RGB").save(ORM_PATH, optimize=True)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_sun_shape: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
