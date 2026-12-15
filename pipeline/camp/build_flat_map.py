"""
Build Dig Camp flat expedition parchment map (camp.map-laid-flat-on-the-table) via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_flat_map.glb
  public/assets/camp/camp_flat_map_albedo.png
  public/assets/camp/camp_flat_map_normal.png
  public/assets/camp/camp_flat_map_orm.png

Sits on CAMP_MAP_TABLE (centre=[24.008, -0.825, 52.523], size=[1.5, 0.75, 0.7], turnYDeg=8.2).
"""

import math
import os
import sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
from glb_writer import MeshBuilder, make_transform, normal_from_height, save_png_rgb

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")

GLB_PATH = os.path.join(OUT_DIR, "camp_flat_map.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_flat_map_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_flat_map_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_flat_map_orm.png")

TABLE_CENTRE = (24.008, -0.825, 52.523)
TABLE_SIZE = (1.5, 0.75, 0.7)
TABLE_TURN_Y = math.radians(8.2)


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    cx, cy, cz = TABLE_CENTRE
    tw, th, td = TABLE_SIZE
    T = make_transform(cx, cy, cz, 0.0, TABLE_TURN_Y, 0.0) @ make_transform(-0.04, th * 0.5 + 0.004, 0.03, 0.0, -0.04, 0.0)

    # Curled parchment sheet (0.68 m x 0.48 m) with subtle fold creases & lifted corners
    mw, md = 0.68, 0.48
    nx, nz = 18, 14
    grid = np.zeros((nz, nx, 3), dtype=np.float64)
    for iz in range(nz):
        fz = iz / (nz - 1)
        lz = (fz - 0.5) * md
        for ix in range(nx):
            fx = ix / (nx - 1)
            lx = (fx - 0.5) * mw
            # Subtle corner curl + fold ridge along center creases
            dx = abs(fx * 2.0 - 1.0)
            dz = abs(fz * 2.0 - 1.0)
            corner_curl = 0.014 * max(0.0, dx - 0.68) * max(0.0, dz - 0.68) * 9.0
            fold_x = 0.003 * math.exp(-((fx - 0.5) / 0.05) ** 2)
            fold_z = 0.0025 * math.exp(-((fz - 0.5) / 0.06) ** 2)
            wave = 0.0018 * math.sin(fx * 9.0 + fz * 5.0)
            ly = 0.0015 + corner_curl + fold_x + fold_z + wave
            grid[iz, ix] = (lx, ly, lz)
    flat = grid.reshape(-1, 3)
    world = ((flat @ T[:3, :3].T) + T[:3, 3]).reshape(nz, nx, 3)
    mb.add_grid(world, uv_rect=(0.0, 0.0, 1.0, 1.0), double_sided=True)

    # Small brass paperweight stone resting on top-left corner of map
    mb.add_cylinder(0.024, 0.028, 0.018, segs=8, matrix=T @ make_transform(-mw * 0.40, 0.011, -md * 0.36), uv_rect=(0.02, 0.02, 0.10, 0.10))

    return mb.write_glb(GLB_PATH, name="camp_flat_map_mesh")


def build_maps():
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    # Aged desert parchment base with browned edges and fold darkening
    edge_dist = np.minimum(np.minimum(uu, 1.0 - uu), np.minimum(vv, 1.0 - vv))
    vignette = np.clip(edge_dist / 0.12, 0.0, 1.0)
    fiber = np.sin(uu * 90.0 * math.pi) * np.sin(vv * 85.0 * math.pi) * 0.018 + np.sin((uu + vv) * 28.0 * math.pi) * 0.015
    fold = np.exp(-((uu - 0.5) / 0.014) ** 2) * 0.09 + np.exp(-((vv - 0.5) / 0.014) ** 2) * 0.08

    r = np.clip(0.86 - (1.0 - vignette) * 0.22 - fold + fiber, 0.25, 0.94)
    g = np.clip(0.76 - (1.0 - vignette) * 0.24 - fold * 1.1 + fiber * 0.9, 0.20, 0.88)
    b = np.clip(0.56 - (1.0 - vignette) * 0.22 - fold * 1.2 + fiber * 0.7, 0.12, 0.72)
    base_img = Image.fromarray((np.stack([r, g, b], axis=-1) * 255).astype(np.uint8), mode="RGB")

    # Draw crisp vintage cartographic ink lines: border, canyon contours, tomb entrance X, compass rose, route
    draw = ImageDraw.Draw(base_img)
    ink = (56, 36, 22)
    red_ink = (148, 42, 26)
    faint_ink = (118, 86, 54)

    # Double neatline border
    draw.rectangle([22, 22, size - 23, size - 23], outline=ink, width=3)
    draw.rectangle([30, 30, size - 31, size - 31], outline=faint_ink, width=1)

    # Grid lines
    for step in range(80, size - 40, 88):
        draw.line([(step, 30), (step, size - 31)], fill=faint_ink, width=1)
        draw.line([(30, step), (size - 31, step)], fill=faint_ink, width=1)

    # Topographic canyon & escarpment contour loops
    for rad in (110, 86, 62, 40):
        draw.ellipse([190 - rad, 195 - int(rad * 0.72), 190 + rad, 195 + int(rad * 0.72)], outline=faint_ink, width=2)
    for rad in (95, 68, 44):
        draw.ellipse([350 - rad, 290 - int(rad * 0.65), 350 + rad, 290 + int(rad * 0.65)], outline=faint_ink, width=2)

    # Winding canyon path & expedition route in red ink
    route = [(92, 410), (140, 355), (185, 315), (210, 260), (240, 215), (288, 185), (338, 152)]
    draw.line(route, fill=red_ink, width=4)
    # Tomb X marker
    tx, ty = 342, 148
    draw.line([(tx - 14, ty - 14), (tx + 14, ty + 14)], fill=red_ink, width=4)
    draw.line([(tx - 14, ty + 14), (tx + 14, ty - 14)], fill=red_ink, width=4)
    draw.ellipse([tx - 24, ty - 24, tx + 24, ty + 24], outline=red_ink, width=2)

    # Compass rose in lower right
    cx_r, cy_r = 412, 404
    draw.ellipse([cx_r - 44, cy_r - 44, cx_r + 44, cy_r + 44], outline=ink, width=2)
    draw.ellipse([cx_r - 36, cy_r - 36, cx_r + 36, cy_r + 36], outline=faint_ink, width=1)
    for deg in range(0, 360, 45):
        ang = math.radians(deg)
        ln = 42 if deg % 90 == 0 else 28
        draw.line([(cx_r, cy_r), (cx_r + int(math.cos(ang) * ln), cy_r + int(math.sin(ang) * ln))], fill=ink, width=3 if deg % 90 == 0 else 2)

    # Cartouche title block in upper left
    draw.rectangle([46, 46, 178, 92], outline=ink, width=2)
    draw.line([(56, 62), (168, 62)], fill=ink, width=3)
    draw.line([(64, 76), (160, 76)], fill=faint_ink, width=2)

    base_img.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(ALBEDO_PATH, optimize=True)

    # Normal & ORM maps (256x256 compact)
    h = np.clip(0.54 + fiber * 3.0 - fold * 1.6, 0.0, 1.0)
    h_256 = np.asarray(Image.fromarray((h * 255).astype(np.uint8)).resize((256, 256), Image.BILINEAR), dtype=np.float32) / 255.0
    save_png_rgb(normal_from_height(h_256, 1.8, 1.8), NORMAL_PATH)
    ao = np.clip(0.94 - fold * 1.8, 0.5, 1.0)
    rough = np.full((size, size), 0.90, dtype=np.float32)
    metal = np.full((size, size), 0.0, dtype=np.float32)
    orm_256 = Image.fromarray((np.clip(np.stack([ao, rough, metal], axis=-1), 0, 1) * 255).astype(np.uint8), mode="RGB").resize((256, 256), Image.BILINEAR)
    orm_256.save(ORM_PATH, optimize=True)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_flat_map: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
