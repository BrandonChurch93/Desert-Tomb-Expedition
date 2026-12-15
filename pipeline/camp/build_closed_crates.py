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
    """
    Synthesise crisp 512x512 weathered sun-bleached expedition pine crate PBR maps
    matching 3d068223's rustic drift-brown wood planks, grain fibers, knots, splits,
    dusty patina, sun-bleached framing battens, and hemp rope handles.
    """
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    tau = 2.0 * math.pi

    rng = np.random.default_rng(192205)
    def smooth_n(gx, gy):
        raw = rng.uniform(0.0, 1.0, (gy, gx)).astype(np.float32)
        return np.asarray(Image.fromarray((raw * 255).astype(np.uint8)).resize((size, size), Image.BILINEAR), dtype=np.float32) / 255.0

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.55, dtype=np.float32)
    ao = np.full((size, size), 0.90, dtype=np.float32)
    rough = np.full((size, size), 0.88, dtype=np.float32)
    metal = np.full((size, size), 0.01, dtype=np.float32)

    # 4 distinct weathered rough-sawn expedition pine plank strips (v < 0.62)
    m_wood = vv < 0.62
    v_norm = np.clip(vv / 0.62, 0.0, 1.0)
    band_idx = np.floor(v_norm * 4.0).astype(np.int32)
    v_local = np.mod(v_norm * 4.0, 1.0)
    seam_dist = np.minimum(v_local, 1.0 - v_local)
    seam = np.where(seam_dist < 0.055, np.maximum(0.0, 1.0 - seam_dist / 0.055) ** 1.45, 0.0)
    bevel = np.where((seam_dist >= 0.055) & (seam_dist < 0.11), 1.0 - (seam_dist - 0.055) / 0.055, 0.0)

    plank_tones = np.array([0.08, -0.09, 0.06, -0.06], dtype=np.float32)
    tone = plank_tones[np.clip(band_idx, 0, 3)]
    phase = band_idx.astype(np.float32) * 1.91
    warp = (smooth_n(6, 16) - 0.5) * 0.24 + 0.06 * np.sin(uu * 3.0 * tau + phase)
    fibers = 0.5 + 0.5 * np.sin((v_local * 13.0 + warp * 8.0 + phase) * tau)
    fine_fibers = 0.5 + 0.5 * np.sin((v_local * 38.0 + warp * 12.0 - phase) * tau)
    grain_n = smooth_n(12, 96)
    dust_n = smooth_n(12, 12)
    split_n = smooth_n(8, 100)
    split = np.clip(1.0 - np.abs(split_n - 0.5) * 18.0, 0.0, 1.0) ** 2.2 * 0.24
    knot = np.exp(-(((uu - 0.36) / 0.045) ** 2 + ((v_local - 0.48) / 0.16) ** 2)) * 0.26

    # Warm sun-bleached expedition pine matching 3d068223's light-medium honey/driftwood crates
    wood_val = 0.80 + tone + (fibers - 0.5) * 0.26 + (fine_fibers - 0.5) * 0.12 + (grain_n - 0.5) * 0.16
    shade = np.clip(wood_val * (1.0 - seam * 0.62 - split * 0.34 - knot * 0.44) + bevel * 0.06, 0.16, 1.12)
    dust = np.clip((dust_n - 0.50) * 0.88 + seam * 0.22, 0.0, 0.30)
    albedo[m_wood] = np.stack([
        np.clip((204.0 * shade + dust * 48.0) / 255.0, 0.12, 0.92),
        np.clip((166.0 * shade + dust * 44.0) / 255.0, 0.09, 0.84),
        np.clip((116.0 * shade + dust * 38.0) / 255.0, 0.06, 0.72),
    ], axis=-1)[m_wood]
    height[m_wood] = np.clip(0.56 + (fibers - 0.5) * 0.24 + (fine_fibers - 0.5) * 0.10 + (grain_n - 0.5) * 0.12 - seam * 0.48 - split * 0.22 - knot * 0.18, 0.04, 0.96)[m_wood]
    ao[m_wood] = np.clip(0.92 - seam * 0.46 - split * 0.20 - knot * 0.24, 0.38, 1.0)[m_wood]
    rough[m_wood] = np.clip(0.86 + seam * 0.10 + dust * 0.16 - fibers * 0.06, 0.76, 0.98)[m_wood]

    # Sun-bleached lighter framing battens (v >= 0.62, u < 0.66)
    m_bat = (vv >= 0.62) & (uu < 0.66)
    bat_fibers = 0.5 + 0.5 * np.sin((uu * 42.0 + (smooth_n(16, 8) - 0.5) * 3.0) * tau)
    bat_shade = np.clip(0.90 + (bat_fibers - 0.5) * 0.24 + (grain_n - 0.5) * 0.14, 0.42, 1.12)
    albedo[m_bat] = np.stack([
        np.clip((214.0 * bat_shade + dust * 42.0) / 255.0, 0.22, 0.95),
        np.clip((178.0 * bat_shade + dust * 38.0) / 255.0, 0.17, 0.88),
        np.clip((126.0 * bat_shade + dust * 32.0) / 255.0, 0.11, 0.76),
    ], axis=-1)[m_bat]
    height[m_bat] = np.clip(0.60 + (bat_fibers - 0.5) * 0.24 + (grain_n - 0.5) * 0.10, 0.04, 0.96)[m_bat]
    ao[m_bat] = 0.88
    rough[m_bat] = 0.88

    # Dark inner shadow liner & hemp rope handles (v >= 0.62, u >= 0.66)
    m_rope = (vv >= 0.62) & (uu >= 0.66)
    twist = np.sin((uu * 65.0 + vv * 65.0) * math.pi) * 0.06
    albedo[m_rope] = np.stack([
        np.clip(0.18 + twist * 0.5, 0.06, 0.32),
        np.clip(0.14 + twist * 0.4, 0.04, 0.26),
        np.clip(0.10 + twist * 0.3, 0.03, 0.18),
    ], axis=-1)[m_rope]
    height[m_rope] = np.clip(0.48 + twist * 3.2, 0.0, 1.0)[m_rope]
    rough[m_rope] = 0.96
    ao[m_rope] = 0.65

    save_png_rgb(albedo, ALBEDO_PATH)
    save_png_rgb(normal_from_height(height, 3.2, 3.2), NORMAL_PATH)
    save_png_rgb(np.clip(np.stack([ao, rough, metal], axis=-1), 0.0, 1.0), ORM_PATH)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_closed_crates: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
