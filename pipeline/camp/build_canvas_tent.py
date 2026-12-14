"""
Build Dig Camp weathered canvas ridge tent (camp.canvas-ridge-tent) via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_canvas_tent.glb
  public/assets/camp/camp_canvas_tent_albedo.png
  public/assets/camp/camp_canvas_tent_normal.png
  public/assets/camp/camp_canvas_tent_orm.png

Matches CAMP_TENT in src/world/camp/spec.ts (centre=[17.497, 0.0, 52.397], size=[3.5, 2.4, 3.0], turnYDeg=10).
"""

import math
import os
import sys
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(__file__))
from glb_writer import MeshBuilder, make_transform, normal_from_height, save_png_rgb

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")

GLB_PATH = os.path.join(OUT_DIR, "camp_canvas_tent.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_canvas_tent_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_canvas_tent_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_canvas_tent_orm.png")

CENTRE = (17.497, 0.0, 52.397)
SIZE = (3.5, 2.4, 3.0)
TURN_Y_RAD = math.radians(10.0)


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    cx, cy, cz = CENTRE
    w, h, d = SIZE
    half_w, half_h, half_d = w * 0.5, h * 0.5, d * 0.5
    eave_y = -half_h + 0.72
    ridge_y = half_h - 0.05
    T = make_transform(cx, cy, cz, 0.0, TURN_Y_RAD, 0.0)

    def xform_pts(pts):
        arr = np.asarray(pts, dtype=np.float64)
        orig_shape = arr.shape
        flat = arr.reshape(-1, 3)
        out = (flat @ T[:3, :3].T) + T[:3, 3]
        return out.reshape(orig_shape)

    # UV atlas regions:
    # Top half (v: 0.00..0.55): weathered warm expedition canvas (outer)
    # Mid band (v: 0.56..0.76): shadowed inner canvas liner
    # Lower-left (u: 0.00..0.55, v: 0.78..1.00): seasoned cedar tent poles & pegs
    # Lower-right (u: 0.56..1.00, v: 0.78..1.00): hemp guy ropes
    UV_CANVAS = (0.02, 0.02, 0.98, 0.54)
    UV_INNER = (0.02, 0.58, 0.98, 0.75)
    UV_WOOD = (0.02, 0.79, 0.52, 0.98)
    UV_ROPE = (0.58, 0.79, 0.98, 0.98)

    # 1. Two pitched roof slopes with natural catenary sag & wind-billow folds (double-sided via outer + inner offset)
    seg_z = 16
    seg_s = 10
    for side in (-1.0, 1.0):
        outer = np.zeros((seg_z + 1, seg_s + 1, 3), dtype=np.float64)
        inner = np.zeros((seg_z + 1, seg_s + 1, 3), dtype=np.float64)
        for iz in range(seg_z + 1):
            fz = iz / seg_z
            z = -half_d + fz * d
            # Gentle ridge dip between front & back poles
            ridge_sag = -0.055 * math.sin(fz * math.pi)
            for is_ in range(seg_s + 1):
                fs = is_ / seg_s
                x = side * (0.02 + fs * (half_w - 0.02))
                y = (ridge_y + ridge_sag) * (1.0 - fs) + eave_y * fs
                # Natural canvas catenary sag + gentle vertical drape ripples
                sag = -0.075 * math.sin(fs * math.pi) * (0.65 + 0.35 * math.sin(fz * math.pi))
                ripple = 0.018 * math.sin(fz * math.pi * 5.0 + fs * 2.2) * math.sin(fs * math.pi)
                y += sag + ripple
                outer[iz, is_] = (x, y, z)
                inner[iz, is_] = (x - side * 0.018, y - 0.022, z)
        if side < 0:
            outer = outer[:, ::-1, :]
            inner = inner[:, ::-1, :]
        mb.add_grid(xform_pts(outer), uv_rect=UV_CANVAS, double_sided=False)
        mb.add_grid(xform_pts(inner[:, ::-1, :]), uv_rect=UV_INNER, double_sided=False)

    # 2. Two vertical side walls (eave down to sand floor with subtle wind-flare skirt)
    seg_w = 8
    for side in (-1.0, 1.0):
        outer = np.zeros((seg_z + 1, seg_w + 1, 3), dtype=np.float64)
        inner = np.zeros((seg_z + 1, seg_w + 1, 3), dtype=np.float64)
        for iz in range(seg_z + 1):
            fz = iz / seg_z
            z = -half_d + fz * d
            for iw in range(seg_w + 1):
                fw = iw / seg_w  # 0=eave, 1=floor
                y = eave_y * (1.0 - fw) + (-half_h) * fw
                flare = 0.045 * (fw ** 1.6) + 0.016 * math.sin(fz * math.pi * 4.0) * math.sin(fw * math.pi)
                x = side * (half_w + flare)
                outer[iz, iw] = (x, y, z)
                inner[iz, iw] = (x - side * 0.018, y, z)
        if side < 0:
            outer = outer[:, ::-1, :]
            inner = inner[:, ::-1, :]
        mb.add_grid(xform_pts(outer), uv_rect=UV_CANVAS, double_sided=False)
        mb.add_grid(xform_pts(inner[:, ::-1, :]), uv_rect=UV_INNER, double_sided=False)

    # 3. Closed back gable wall (-Z)
    gb_x, gb_y = 10, 8
    back = np.zeros((gb_y + 1, gb_x + 1, 3), dtype=np.float64)
    for iy in range(gb_y + 1):
        fy = iy / gb_y
        for ix in range(gb_x + 1):
            fx = (ix / gb_x) * 2.0 - 1.0  # -1..1
            x = fx * half_w
            top_y = ridge_y * (1.0 - abs(fx)) + eave_y * abs(fx)
            y = -half_h + fy * (top_y - (-half_h))
            z = -half_d - 0.03 * math.sin(fy * math.pi) * (1.0 - abs(fx) * 0.5)
            back[iy, ix] = (x, y, z)
    mb.add_grid(xform_pts(back), uv_rect=UV_CANVAS, double_sided=True)

    # 4. Tied-back front entrance flaps (+Z, left & right open mouth)
    for side in (-1.0, 1.0):
        flap = np.zeros((9, 6, 3), dtype=np.float64)
        for iy in range(9):
            fy = iy / 8.0  # 0=bottom, 1=top
            for ix in range(6):
                fx = ix / 5.0  # 0=outer corner, 1=inner opening edge
                # Opening widens smoothly toward bottom
                open_frac = 0.62 * (1.0 - fy * 0.78)
                x_edge = side * (half_w * (1.0 - (1.0 - open_frac) * fx))
                top_y = ridge_y * (1.0 - abs(x_edge) / half_w) + eave_y * (abs(x_edge) / half_w)
                y = -half_h + fy * (top_y - (-half_h))
                curl_z = half_d + 0.14 * fx * (1.0 - fy * 0.65)
                flap[iy, ix] = (x_edge, y, curl_z)
        if side < 0:
            flap = flap[:, ::-1, :]
        mb.add_grid(xform_pts(flap), uv_rect=UV_CANVAS, double_sided=True)

    # 5. Wooden ridge pole, front/back king poles, 6 eave corner poles
    mb.add_cylinder(0.034, 0.034, d + 0.34, segs=8, matrix=T @ make_transform(0.0, ridge_y + 0.015, 0.0, math.pi * 0.5, 0.0, 0.0), uv_rect=UV_WOOD)
    for z_end in (-half_d - 0.06, half_d + 0.06):
        mb.add_cylinder(0.036, 0.042, h + 0.12, segs=8, matrix=T @ make_transform(0.0, 0.04, z_end), uv_rect=UV_WOOD)
    for side in (-1.0, 1.0):
        for zp in (-half_d + 0.06, 0.0, half_d - 0.06):
            mb.add_cylinder(0.022, 0.025, eave_y - (-half_h) + 0.08, segs=6,
                            matrix=T @ make_transform(side * (half_w - 0.03), (-half_h + eave_y) * 0.5, zp), uv_rect=UV_WOOD)

    # 6. Taut hemp guy-lines + angled wooden stakes (3 per side)
    for side in (-1.0, 1.0):
        for zp in (-half_d + 0.22, 0.0, half_d - 0.22):
            p_eave = xform_pts([side * half_w, eave_y, zp])
            p_stake = xform_pts([side * (half_w + 0.78), -half_h + 0.05, zp * 1.04])
            mb.add_tube(p_eave, p_stake, 0.0085, segs=5, uv_rect=UV_ROPE)
            mb.add_cylinder(0.014, 0.010, 0.24, segs=5,
                            matrix=T @ make_transform(side * (half_w + 0.80), -half_h + 0.06, zp * 1.04, 0.0, 0.0, -side * 0.36),
                            uv_rect=UV_WOOD)

    return mb.write_glb(GLB_PATH, name="camp_canvas_tent_mesh")


def build_maps():
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.zeros((size, size), dtype=np.float32)
    rough = np.full((size, size), 0.90, dtype=np.float32)
    ao = np.full((size, size), 0.92, dtype=np.float32)
    metal = np.full((size, size), 0.01, dtype=np.float32)

    # Outer canvas region (v < 0.56): sun-bleached Sahara khaki-cream woven duck canvas
    weave = (np.sin(uu * 240.0 * math.pi) * 0.5 + np.sin(vv * 240.0 * math.pi) * 0.5) * 0.035
    seams = np.exp(-((np.mod(uu * 4.0, 1.0) - 0.5) / 0.018) ** 2) * 0.10
    sun_dust = 0.08 * np.sin(uu * 6.0 * math.pi + vv * 4.0 * math.pi) + 0.14 * np.clip((vv - 0.30) / 0.25, 0.0, 1.0)
    c_r = np.clip(0.84 - sun_dust * 0.20 - seams * 0.18 + weave, 0.35, 0.95)
    c_g = np.clip(0.75 - sun_dust * 0.26 - seams * 0.18 + weave, 0.30, 0.90)
    c_b = np.clip(0.56 - sun_dust * 0.30 - seams * 0.15 + weave, 0.20, 0.78)
    mask_canvas = vv < 0.56
    albedo[mask_canvas] = np.stack([c_r, c_g, c_b], axis=-1)[mask_canvas]
    height[mask_canvas] = (0.5 + weave * 3.0 - seams * 1.2)[mask_canvas]
    rough[mask_canvas] = 0.91
    ao[mask_canvas] = np.clip(0.95 - seams * 0.35 - np.clip((vv - 0.38) / 0.18, 0.0, 1.0) * 0.18, 0.55, 1.0)[mask_canvas]

    # Inner liner region (0.56 <= v < 0.77): warm shadowed ochre canvas interior
    mask_inner = (vv >= 0.56) & (vv < 0.77)
    albedo[mask_inner] = np.stack([c_r * 0.52, c_g * 0.46, c_b * 0.38], axis=-1)[mask_inner]
    height[mask_inner] = (0.45 + weave * 2.0)[mask_inner]
    rough[mask_inner] = 0.95
    ao[mask_inner] = 0.65

    # Wood poles region (v >= 0.77, u < 0.55): weathered sun-baked cedar grain
    grain = np.sin(uu * 90.0 * math.pi + np.sin(vv * 16.0 * math.pi) * 1.8) * 0.06
    mask_wood = (vv >= 0.77) & (uu < 0.55)
    albedo[mask_wood] = np.stack([
        np.clip(0.42 + grain, 0.18, 0.62),
        np.clip(0.27 + grain * 0.75, 0.11, 0.44),
        np.clip(0.15 + grain * 0.50, 0.06, 0.28),
    ], axis=-1)[mask_wood]
    height[mask_wood] = (0.5 + grain * 4.0)[mask_wood]
    rough[mask_wood] = 0.84
    ao[mask_wood] = 0.85

    # Hemp ropes region (v >= 0.77, u >= 0.55)
    twist = np.sin((uu * 70.0 + vv * 70.0) * math.pi) * 0.08
    mask_rope = (vv >= 0.77) & (uu >= 0.55)
    albedo[mask_rope] = np.stack([
        np.clip(0.60 + twist, 0.35, 0.78),
        np.clip(0.48 + twist * 0.85, 0.28, 0.66),
        np.clip(0.30 + twist * 0.65, 0.16, 0.46),
    ], axis=-1)[mask_rope]
    height[mask_rope] = (0.5 + twist * 3.5)[mask_rope]
    rough[mask_rope] = 0.94
    ao[mask_rope] = 0.86

    # Quantize slightly via smooth PIL save for tight byte footprint
    save_png_rgb(albedo, ALBEDO_PATH)
    # 256x256 Normal & ORM for crisp detail + ultra-compact bytes
    h_256 = np.asarray(Image.fromarray((np.clip(height, 0, 1) * 255).astype(np.uint8)).resize((256, 256), Image.BILINEAR), dtype=np.float32) / 255.0
    save_png_rgb(normal_from_height(h_256, 2.2, 2.2), NORMAL_PATH)
    orm_512 = np.stack([ao, rough, metal], axis=-1)
    orm_256 = Image.fromarray((np.clip(orm_512, 0, 1) * 255).astype(np.uint8), mode="RGB").resize((256, 256), Image.BILINEAR)
    orm_256.save(ORM_PATH, optimize=True)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_canvas_tent: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
