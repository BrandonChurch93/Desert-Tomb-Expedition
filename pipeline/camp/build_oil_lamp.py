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
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_oil_lamp_albedo.webp")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_oil_lamp_normal.webp")
ORM_PATH = os.path.join(OUT_DIR, "camp_oil_lamp_orm.webp")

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


def _smooth_noise(grid_w, grid_h, size, seed_offset=0):
    r = np.random.default_rng(192202 + seed_offset)
    g = r.random((grid_h, grid_w)).astype(np.float32)
    ys = np.linspace(0, grid_h, size, endpoint=False)
    xs = np.linspace(0, grid_w, size, endpoint=False)
    y0 = np.floor(ys).astype(int) % grid_h
    x0 = np.floor(xs).astype(int) % grid_w
    y1 = (y0 + 1) % grid_h
    x1 = (x0 + 1) % grid_w
    fy = (ys - np.floor(ys))[:, None]
    fx = (xs - np.floor(xs))[None, :]
    fy = fy * fy * (3.0 - 2.0 * fy)
    fx = fx * fx * (3.0 - 2.0 * fx)
    v00 = g[np.ix_(y0, x0)]
    v10 = g[np.ix_(y0, x1)]
    v01 = g[np.ix_(y1, x0)]
    v11 = g[np.ix_(y1, x1)]
    return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy


def build_maps():
    size = 256
    n_macro = _smooth_noise(6, 6, size, 21)
    n_med = _smooth_noise(18, 18, size, 22)
    n_fine = _smooth_noise(48, 48, size, 23)
    n_spun = _smooth_noise(6, 96, size, 24) * 0.65 + _smooth_noise(10, 160, size, 25) * 0.35
    n_hammer = _smooth_noise(26, 26, size, 26)

    v = np.linspace(0.0, 1.0, size, endpoint=False)[:, None]
    u = np.linspace(0.0, 1.0, size, endpoint=False)[None, :]
    is_dark = (u >= 0.68).astype(np.float32)

    patina = np.clip(0.50 * n_macro + 0.32 * n_med + 0.18 * n_fine, 0.0, 1.0)
    wear = np.clip(0.55 * n_spun + 0.30 * n_hammer + 0.15 * n_fine, 0.0, 1.0)
    v_sheen = 0.5 + 0.5 * np.sin(v * np.pi * 8.0)

    # Deep aged antique expedition bronze-brass (u < 0.68): calibrated for 15 cm lamp PointLight
    # so the reservoir reads as rich dark weathered antique brass instead of clipped bright orange.
    dark_brass = np.array([0.070, 0.056, 0.042], dtype=np.float32)
    mid_brass = np.array([0.140, 0.112, 0.076], dtype=np.float32)
    rub_brass = np.array([0.215, 0.172, 0.110], dtype=np.float32)

    brass_col = (
        dark_brass[None, None, :] * (1.0 - patina[:, :, None]) +
        mid_brass[None, None, :] * patina[:, :, None]
    )
    brass_col = brass_col * (0.78 + 0.38 * wear[:, :, None]) + rub_brass[None, None, :] * (0.10 * v_sheen[:, :, None] * wear[:, :, None])

    # Warm gunmetal-bronze hardware & top hood cap (u >= 0.68): readable metallic form even at night
    iron_dark = np.array([0.22, 0.18, 0.14], dtype=np.float32)
    iron_mid = np.array([0.36, 0.30, 0.23], dtype=np.float32)
    iron_col = (
        iron_dark[None, None, :] * (1.0 - patina[:, :, None]) +
        iron_mid[None, None, :] * patina[:, :, None]
    ) * (0.86 + 0.28 * wear[:, :, None])

    albedo = brass_col * (1.0 - is_dark[:, :, None]) + iron_col * is_dark[:, :, None]
    albedo_u8 = np.clip(albedo * 255.0, 0, 255).astype(np.uint8)

    # Crisp lathe-spun & hand-hammered normal map
    height = 0.45 * n_spun + 0.35 * n_hammer + 0.20 * n_med
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 2.2
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 2.2
    nz = np.ones_like(dx)
    nlen = np.sqrt(dx * dx + dy * dy + nz * nz)
    normal_u8 = np.clip(np.stack([(-dx / nlen) * 0.5 + 0.5, (-dy / nlen) * 0.5 + 0.5, (nz / nlen) * 0.5 + 0.5], axis=-1) * 255.0, 0, 255).astype(np.uint8)

    # Real ORM map (R=AO, G=Roughness, B=Metalness)
    ao = np.clip(0.95 - 0.24 * (1.0 - patina) - 0.10 * (1.0 - n_hammer), 0.56, 0.98)
    rough_brass = np.clip(0.38 + 0.30 * (1.0 - wear) + 0.10 * (1.0 - patina), 0.32, 0.80)
    rough_iron = np.clip(0.50 + 0.24 * (1.0 - wear), 0.44, 0.82)
    rough = rough_brass * (1.0 - is_dark) + rough_iron * is_dark

    metal_brass = np.clip(0.62 - 0.18 * (1.0 - patina), 0.38, 0.70)
    metal_iron = np.clip(0.38 - 0.10 * (1.0 - patina), 0.24, 0.46)
    metal = metal_brass * (1.0 - is_dark) + metal_iron * is_dark

    orm_u8 = np.clip(np.stack([ao, rough, metal], axis=-1) * 255.0, 0, 255).astype(np.uint8)

    Image.fromarray(albedo_u8, "RGB").save(ALBEDO_PATH, "WEBP", quality=84, method=6)
    Image.fromarray(normal_u8, "RGB").save(NORMAL_PATH, "WEBP", quality=76, method=6)
    Image.fromarray(orm_u8, "RGB").save(ORM_PATH, "WEBP", quality=80, method=6)


def main():
    if "--maps-only" not in sys.argv:
        tris = build_geometry()
    else:
        tris = 0
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_oil_lamp: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
