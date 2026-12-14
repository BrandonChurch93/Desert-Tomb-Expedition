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

UV_PLANKS = [
    (0.01, 0.01, 0.99, 0.15),
    (0.01, 0.16, 0.99, 0.30),
    (0.01, 0.31, 0.99, 0.45),
    (0.01, 0.46, 0.99, 0.60),
]
UV_BATTEN = (0.01, 0.63, 0.64, 0.99)
UV_ROPE = (0.67, 0.63, 0.99, 0.99)


def add_closed_crate(mb, M, w, h, d):
    # Dark recessed inner shadow core (shows cleanly between individual rough-sawn planks!)
    mb.add_box(w - 0.048, h - 0.048, d - 0.048, matrix=M, uv_rect=UV_ROPE)

    # 4 physically separated rough-sawn horizontal planks on front, back, left, right, and top!
    n_slats = 4
    gap = 0.009
    slat_h = (h - 0.036 - gap * (n_slats - 1)) / n_slats
    plank_t = 0.016
    offsets = (-0.002, 0.0025, -0.0015, 0.002)
    for s in range(n_slats):
        sy = -h * 0.5 + 0.018 + slat_h * 0.5 + s * (slat_h + gap)
        uv_p = UV_PLANKS[s % len(UV_PLANKS)]
        ob = offsets[s]
        for sz in (-1.0, 1.0):
            mb.add_box(
                w - 0.044,
                slat_h,
                plank_t + ob,
                matrix=M @ make_transform(0.0, sy, sz * (d * 0.5 - 0.019 + ob * 0.4)),
                uv_rect=uv_p,
            )
        for sx in (-1.0, 1.0):
            mb.add_box(
                plank_t + ob,
                slat_h,
                d - 0.044,
                matrix=M @ make_transform(sx * (w * 0.5 - 0.019 + ob * 0.4), sy, 0.0),
                uv_rect=UV_PLANKS[(s + 2) % len(UV_PLANKS)],
            )
    # Top lid planks (3 planks along depth)
    top_slats = 3
    top_w = (d - 0.044 - gap * (top_slats - 1)) / top_slats
    for s in range(top_slats):
        sz_p = -d * 0.5 + 0.022 + top_w * 0.5 + s * (top_w + gap)
        mb.add_box(
            w - 0.044,
            plank_t,
            top_w,
            matrix=M @ make_transform(0.0, h * 0.5 - 0.018, sz_p),
            uv_rect=UV_PLANKS[(s + 1) % len(UV_PLANKS)],
        )

    # 4 vertical corner battens + top/bottom proud edge rails on all 4 sides
    b = 0.046
    t = 0.020
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            mb.add_box(b, h, b, matrix=M @ make_transform(sx * (w * 0.5 - b * 0.5), 0.0, sz * (d * 0.5 - b * 0.5)), uv_rect=UV_BATTEN)
    for sy in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            mb.add_box(w, b, t, matrix=M @ make_transform(0.0, sy * (h * 0.5 - b * 0.5), sz * (d * 0.5 - t * 0.42)), uv_rect=UV_BATTEN)
        for sx in (-1.0, 1.0):
            mb.add_box(t, b, d, matrix=M @ make_transform(sx * (w * 0.5 - t * 0.42), sy * (h * 0.5 - b * 0.5), 0.0), uv_rect=UV_BATTEN)

    # Center vertical cleat & horizontal slat on front/back (crisp expedition crate relief in clay & day!)
    for sz in (-1.0, 1.0):
        mb.add_box(0.042, h - b * 1.5, 0.016, matrix=M @ make_transform(0.0, 0.0, sz * (d * 0.5 - 0.008)), uv_rect=UV_BATTEN)
        mb.add_box(w - b * 1.5, 0.036, 0.014, matrix=M @ make_transform(0.0, 0.0, sz * (d * 0.5 - 0.010)), uv_rect=UV_BATTEN)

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

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.55, dtype=np.float32)
    ao = np.full((size, size), 0.90, dtype=np.float32)
    rough = np.full((size, size), 0.88, dtype=np.float32)
    metal = np.full((size, size), 0.01, dtype=np.float32)

    # 4 distinct weathered rough-sawn pine plank strips (v < 0.62)
    m_wood = vv < 0.62
    band_idx = np.floor(vv / 0.155)
    v_local = np.mod(vv / 0.155, 1.0)
    phase = band_idx * 1.91
    tone = 0.90 + 0.12 * np.sin(band_idx * 2.1 + 0.4)
    grain_broad = np.sin(v_local * 12.0 * math.pi + np.sin(uu * 4.0 * math.pi + phase) * 1.4 + phase) * 0.070
    grain_fine = np.sin(v_local * 36.0 * math.pi + np.cos(uu * 9.0 * math.pi - phase) * 0.9) * 0.035
    edge_bevel = np.exp(-((np.minimum(v_local, 1.0 - v_local)) / 0.08) ** 2) * 0.26
    knot = np.exp(-(((uu - 0.36) / 0.045) ** 2 + ((v_local - 0.48) / 0.16) ** 2)) * 0.16
    grain = grain_broad + grain_fine

    albedo[m_wood] = np.stack([
        np.clip((0.52 * tone) + grain - edge_bevel * 0.30 - knot, 0.14, 0.72),
        np.clip((0.37 * tone) + grain * 0.78 - edge_bevel * 0.24 - knot * 0.85, 0.09, 0.56),
        np.clip((0.20 * tone) + grain * 0.52 - edge_bevel * 0.16 - knot * 0.65, 0.04, 0.36),
    ], axis=-1)[m_wood]
    height[m_wood] = np.clip(0.58 + grain * 3.8 - edge_bevel * 1.7 - knot * 0.7, 0.0, 1.0)[m_wood]
    ao[m_wood] = np.clip(0.92 - edge_bevel * 0.55 - knot * 0.35, 0.35, 1.0)[m_wood]

    # Sun-bleached lighter framing battens (v >= 0.62, u < 0.66)
    m_bat = (vv >= 0.62) & (uu < 0.66)
    bat_grain = np.sin(uu * 72.0 * math.pi + np.sin(vv * 16.0 * math.pi) * 1.4) * 0.065 + np.sin(vv * 48.0 * math.pi) * 0.03
    albedo[m_bat] = np.stack([
        np.clip(0.60 + bat_grain, 0.22, 0.78),
        np.clip(0.45 + bat_grain * 0.78, 0.15, 0.62),
        np.clip(0.25 + bat_grain * 0.52, 0.08, 0.40),
    ], axis=-1)[m_bat]
    height[m_bat] = np.clip(0.62 + bat_grain * 3.4, 0.0, 1.0)[m_bat]
    ao[m_bat] = 0.88

    # Dark inner shadow liner & hemp rope handles (v >= 0.62, u >= 0.66)
    m_rope = (vv >= 0.62) & (uu >= 0.66)
    twist = np.sin((uu * 65.0 + vv * 65.0) * math.pi) * 0.06
    albedo[m_rope] = np.stack([
        np.clip(0.16 + twist * 0.5, 0.06, 0.30),
        np.clip(0.12 + twist * 0.4, 0.04, 0.24),
        np.clip(0.08 + twist * 0.3, 0.03, 0.16),
    ], axis=-1)[m_rope]
    height[m_rope] = np.clip(0.48 + twist * 3.2, 0.0, 1.0)[m_rope]
    rough[m_rope] = 0.96
    ao[m_rope] = 0.65

    save_png_rgb(albedo, ALBEDO_PATH)
    h_256 = np.asarray(Image.fromarray((height * 255).astype(np.uint8)).resize((256, 256), Image.BILINEAR), dtype=np.float32) / 255.0
    save_png_rgb(normal_from_height(h_256, 3.4, 3.4), NORMAL_PATH)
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
