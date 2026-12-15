"""
Build Dig Camp brass-and-iron hurricane oil lamp (camp.oil-lamp-on-the-table) via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_oil_lamp.glb
  public/assets/camp/camp_oil_lamp_albedo.png
  public/assets/camp/camp_oil_lamp_normal.png
  public/assets/camp/camp_oil_lamp_orm.png

Matches CAMP_OIL_LAMP in src/world/camp/spec.ts (centre=[24.36, -0.325, 52.154], baseY=-0.45, firePoint=[24.36, -0.2, 52.154]).
Leaves an open brass wire-guard cage around firePoint so the dynamic flicker flame cards shine cleanly through.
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

GLB_PATH = os.path.join(OUT_DIR, "camp_oil_lamp.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_oil_lamp_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_oil_lamp_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_oil_lamp_orm.png")

LAMP_CENTRE = (24.36, -0.325, 52.154)
LAMP_BASE_Y = -0.45  # tabletop surface

UV_BRASS = (0.02, 0.02, 0.66, 0.98)
UV_DARK_IRON = (0.70, 0.02, 0.98, 0.98)


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    lx, _, lz = LAMP_CENTRE
    T = make_transform(lx, LAMP_BASE_Y, lz)

    # 1. Lathe-profiled stepped brass base, kerosene fount reservoir, and burner collar
    # Profile heights from 0.000 (tabletop) up to 0.135 (just below flame at 0.250 above tabletop)
    profile = [
        (0.000, 0.068),
        (0.012, 0.066),
        (0.020, 0.056),
        (0.036, 0.064),
        (0.068, 0.066),
        (0.088, 0.054),
        (0.104, 0.038),
        (0.118, 0.044),
        (0.136, 0.036),
        (0.152, 0.026),
    ]
    for i in range(len(profile) - 1):
        y0, r0 = profile[i]
        y1, r1 = profile[i + 1]
        mb.add_cylinder(r1, r0, y1 - y0, segs=16, matrix=T @ make_transform(0.0, (y0 + y1) * 0.5, 0.0), uv_rect=UV_BRASS)

    # Wick adjuster stem + knurled thumb-wheel on side of burner
    mb.add_cylinder(0.004, 0.004, 0.055, segs=6, matrix=T @ make_transform(0.044, 0.125, 0.0, 0.0, 0.0, math.pi * 0.5), uv_rect=UV_BRASS)
    mb.add_cylinder(0.013, 0.013, 0.006, segs=10, matrix=T @ make_transform(0.072, 0.125, 0.0, 0.0, 0.0, math.pi * 0.5), uv_rect=UV_BRASS)
    # Oil filler cap on shoulder of reservoir
    mb.add_cylinder(0.010, 0.011, 0.016, segs=8, matrix=T @ make_transform(-0.042, 0.092, 0.018, 0.0, 0.0, 0.35), uv_rect=UV_BRASS)

    # 2. Upper vented brass smoke hood / crown above flame (y = 0.310..0.385 above tabletop)
    # Note: firePoint is at y = -0.20 = LAMP_BASE_Y + 0.250, so y = 0.155..0.305 is open for the glowing flame!
    hood = [
        (0.308, 0.048),
        (0.326, 0.056),
        (0.344, 0.036),
        (0.366, 0.024),
        (0.384, 0.014),
    ]
    for i in range(len(hood) - 1):
        y0, r0 = hood[i]
        y1, r1 = hood[i + 1]
        mb.add_cylinder(r1, r0, y1 - y0, segs=14, matrix=T @ make_transform(0.0, (y0 + y1) * 0.5, 0.0), uv_rect=UV_DARK_IRON if i >= 2 else UV_BRASS)

    # 3. Four curved brass side tubes / wire guard struts framing the flame zone
    for k in range(4):
        ang = k * math.pi * 0.5 + math.pi * 0.25
        ca, sa = math.cos(ang), math.sin(ang)
        r_mid = 0.068
        # Lower angled leg
        mb.add_cylinder(0.0045, 0.0045, 0.10, segs=6, matrix=T @ make_transform(ca * 0.058, 0.155, sa * 0.058, sa * 0.22, 0.0, -ca * 0.22), uv_rect=UV_BRASS)
        # Vertical middle guard
        mb.add_cylinder(0.004, 0.004, 0.115, segs=6, matrix=T @ make_transform(ca * r_mid, 0.240, sa * r_mid), uv_rect=UV_BRASS)
        # Upper angled return into crown
        mb.add_cylinder(0.0045, 0.0045, 0.075, segs=6, matrix=T @ make_transform(ca * 0.056, 0.305, sa * 0.056, -sa * 0.35, 0.0, ca * 0.35), uv_rect=UV_BRASS)

    # Horizontal protective brass wire ring at mid-chimney
    ring_segs = 16
    r_ring = 0.065
    for s in range(ring_segs):
        a0 = (s / ring_segs) * math.tau
        a1 = ((s + 1) / ring_segs) * math.tau
        am = (a0 + a1) * 0.5
        seg_len = 2.0 * r_ring * math.sin(math.pi / ring_segs) + 0.002
        mb.add_box(seg_len, 0.005, 0.005, matrix=T @ make_transform(math.cos(am) * r_ring, 0.215, math.sin(am) * r_ring, 0.0, -am + math.pi * 0.5, 0.0), uv_rect=UV_BRASS)

    # Top hanging ring & arched bail handle
    mb.add_cylinder(0.016, 0.016, 0.006, segs=10, matrix=T @ make_transform(0.0, 0.398, 0.0, math.pi * 0.5, 0.0, 0.0), uv_rect=UV_DARK_IRON)

    return mb.write_glb(GLB_PATH, name="camp_oil_lamp_mesh")


def build_maps():
    size = 256
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.55, dtype=np.float32)
    ao = np.full((size, size), 0.92, dtype=np.float32)
    rough = np.full((size, size), 0.34, dtype=np.float32)
    metal = np.full((size, size), 0.88, dtype=np.float32)

    # Brushed antique expedition brass (u < 0.68)
    patina = np.sin(uu * 42.0 * math.pi + vv * 18.0 * math.pi) * 0.045 + np.sin(vv * 85.0 * math.pi) * 0.02
    m_brass = uu < 0.68
    albedo[m_brass] = np.stack([
        np.clip(0.76 + patina, 0.35, 0.92),
        np.clip(0.56 + patina * 0.85, 0.24, 0.76),
        np.clip(0.22 + patina * 0.45, 0.08, 0.38),
    ], axis=-1)[m_brass]
    height[m_brass] = np.clip(0.55 + patina * 2.5, 0.0, 1.0)[m_brass]

    # Soot-darkened bronze / iron smoke hood (u >= 0.68)
    m_iron = uu >= 0.68
    albedo[m_iron] = np.stack([
        np.clip(0.22 + patina * 0.4, 0.10, 0.34),
        np.clip(0.18 + patina * 0.3, 0.08, 0.28),
        np.clip(0.14 + patina * 0.2, 0.06, 0.22),
    ], axis=-1)[m_iron]
    rough[m_iron] = 0.58
    metal[m_iron] = 0.76

    save_png_rgb(albedo, ALBEDO_PATH)
    save_png_rgb(normal_from_height(height, 1.8, 1.8), NORMAL_PATH)
    save_png_rgb(np.stack([ao, rough, metal], axis=-1), ORM_PATH)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_oil_lamp: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
