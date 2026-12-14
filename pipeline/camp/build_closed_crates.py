"""
Build Dig Camp closed wooden expedition crates (camp.closed-camp-crates) via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_closed_crates.glb
  public/assets/camp/camp_closed_crates_albedo.png
  public/assets/camp/camp_closed_crates_normal.png
  public/assets/camp/camp_closed_crates_orm.png

Matches CAMP_CLOSED_CRATES in src/world/camp/spec.ts (5 slatted wooden crates in 3 layout placements).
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

GLB_PATH = os.path.join(OUT_DIR, "camp_closed_crates.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_closed_crates_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_closed_crates_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_closed_crates_orm.png")

UV_WOOD = (0.02, 0.02, 0.98, 0.62)
UV_BATTEN = (0.02, 0.64, 0.64, 0.98)
UV_ROPE = (0.68, 0.64, 0.98, 0.98)


def add_closed_crate(mb, M, w, h, d):
    # Main recessed plank core
    mb.add_box(w - 0.03, h - 0.03, d - 0.03, matrix=M, uv_rect=UV_WOOD)
    # 4 vertical corner battens + top/bottom edge rails on front & back
    b = 0.048
    t = 0.018
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            mb.add_box(b, h, b, matrix=M @ make_transform(sx * (w * 0.5 - b * 0.5), 0.0, sz * (d * 0.5 - b * 0.5)), uv_rect=UV_BATTEN)
    for sy in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            mb.add_box(w, b, t, matrix=M @ make_transform(0.0, sy * (h * 0.5 - b * 0.5), sz * (d * 0.5 - t * 0.4)), uv_rect=UV_BATTEN)
        for sx in (-1.0, 1.0):
            mb.add_box(t, b, d, matrix=M @ make_transform(sx * (w * 0.5 - t * 0.4), sy * (h * 0.5 - b * 0.5), 0.0), uv_rect=UV_BATTEN)
    # Mid horizontal slat & diagonal brace on front & back
    for sz in (-1.0, 1.0):
        mb.add_box(w - b * 1.4, 0.036, 0.014, matrix=M @ make_transform(0.0, 0.0, sz * (d * 0.5 - 0.008)), uv_rect=UV_BATTEN)
        diag_len = math.hypot(w - b * 2.2, h - b * 2.2)
        diag_ang = math.atan2(h - b * 2.2, w - b * 2.2)
        mb.add_box(diag_len, 0.034, 0.012, matrix=M @ make_transform(0.0, 0.0, sz * (d * 0.5 - 0.010), 0.0, 0.0, sz * diag_ang), uv_rect=UV_BATTEN)
    # Two rope carry handles on the narrow end faces
    for sx in (-1.0, 1.0):
        p0 = (M @ np.array([sx * (w * 0.5 + 0.008), 0.02, -0.07, 1.0]))[:3]
        pm = (M @ np.array([sx * (w * 0.5 + 0.028), -0.035, 0.0, 1.0]))[:3]
        p1 = (M @ np.array([sx * (w * 0.5 + 0.008), 0.02, 0.07, 1.0]))[:3]
        mb.add_tube(p0, pm, 0.011, segs=5, uv_rect=UV_ROPE)
        mb.add_tube(pm, p1, 0.011, segs=5, uv_rect=UV_ROPE)


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    rad35 = math.radians(35.0)
    # 1. Stack of 3 crates right of tent (centre [20.021, -0.75, 51.375], size [1.6, 0.9, 0.5])
    stack_base = make_transform(20.021, -0.75, 51.375, 0.0, rad35, 0.0)
    add_closed_crate(mb, stack_base @ make_transform(-0.40, -0.225, 0.0, 0.0, 0.02, 0.0), 0.78, 0.45, 0.50)
    add_closed_crate(mb, stack_base @ make_transform(0.40, -0.225, 0.01, 0.0, -0.03, 0.0), 0.78, 0.45, 0.50)
    add_closed_crate(mb, stack_base @ make_transform(-0.08, 0.225, -0.01, 0.0, -0.06, 0.0), 0.78, 0.45, 0.50)
    # 2. Single closed crate left of tent (centre [19.12, -0.975, 54.12], size [0.8, 0.45, 0.5])
    add_closed_crate(mb, make_transform(19.12, -0.975, 54.12, 0.0, rad35, 0.0), 0.80, 0.45, 0.50)
    # 3. Single closed crate at right edge (centre [25.18, -0.975, 52.32], size [0.8, 0.45, 0.5])
    add_closed_crate(mb, make_transform(25.18, -0.975, 52.32, 0.0, rad35, 0.0), 0.80, 0.45, 0.50)
    return mb.write_glb(GLB_PATH, name="camp_closed_crates_mesh")


def build_maps():
    size = 384
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    # Sun-baked expedition pine slats + plank seams
    grain = np.sin(vv * 110.0 * math.pi + np.sin(uu * 14.0 * math.pi) * 1.4) * 0.055
    plank_seam = np.exp(-((np.mod(vv * 6.0, 1.0) - 0.5) / 0.025) ** 2) * 0.22
    knot = np.exp(-(((uu - 0.34) / 0.05) ** 2 + ((vv - 0.28) / 0.03) ** 2)) * 0.14

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.55, dtype=np.float32)
    ao = np.full((size, size), 0.90, dtype=np.float32)
    rough = np.full((size, size), 0.86, dtype=np.float32)
    metal = np.full((size, size), 0.02, dtype=np.float32)

    # Main slatted wood (v < 0.63)
    m_wood = vv < 0.63
    albedo[m_wood] = np.stack([
        np.clip(0.54 + grain - plank_seam * 0.30 - knot, 0.18, 0.72),
        np.clip(0.39 + grain * 0.75 - plank_seam * 0.24 - knot * 0.8, 0.12, 0.56),
        np.clip(0.22 + grain * 0.50 - plank_seam * 0.15 - knot * 0.6, 0.06, 0.36),
    ], axis=-1)[m_wood]
    height[m_wood] = np.clip(0.58 + grain * 3.2 - plank_seam * 1.6, 0.0, 1.0)[m_wood]
    ao[m_wood] = np.clip(0.92 - plank_seam * 0.45, 0.45, 1.0)[m_wood]

    # Lighter weathered framing battens (v >= 0.63, u < 0.66)
    m_bat = (vv >= 0.63) & (uu < 0.66)
    albedo[m_bat] = np.stack([
        np.clip(0.60 + grain * 0.8, 0.25, 0.76),
        np.clip(0.45 + grain * 0.6, 0.18, 0.60),
        np.clip(0.26 + grain * 0.4, 0.10, 0.40),
    ], axis=-1)[m_bat]
    height[m_bat] = np.clip(0.62 + grain * 2.6, 0.0, 1.0)[m_bat]
    ao[m_bat] = 0.88

    # Hemp rope handles (v >= 0.63, u >= 0.66)
    m_rope = (vv >= 0.63) & (uu >= 0.66)
    twist = np.sin((uu * 65.0 + vv * 65.0) * math.pi) * 0.07
    albedo[m_rope] = np.stack([
        np.clip(0.22 + twist * 0.5, 0.08, 0.36),
        np.clip(0.17 + twist * 0.4, 0.06, 0.28),
        np.clip(0.11 + twist * 0.3, 0.04, 0.20),
    ], axis=-1)[m_rope]
    height[m_rope] = np.clip(0.5 + twist * 3.5, 0.0, 1.0)[m_rope]
    rough[m_rope] = 0.95
    ao[m_rope] = 0.78

    save_png_rgb(albedo, ALBEDO_PATH)
    h_256 = np.asarray(Image.fromarray((height * 255).astype(np.uint8)).resize((256, 256), Image.BILINEAR), dtype=np.float32) / 255.0
    save_png_rgb(normal_from_height(h_256, 2.4, 2.8), NORMAL_PATH)
    orm_256 = Image.fromarray((np.clip(np.stack([ao, rough, metal], axis=-1), 0, 1) * 255).astype(np.uint8), mode="RGB").resize((256, 256), Image.BILINEAR)
    orm_256.save(ORM_PATH, optimize=True)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_closed_crates: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
