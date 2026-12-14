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
    # Roof outer canvas (v: 0.01..0.33): sun-bleached woven canvas with stitched seams & ridge wear
    # Side/gable wall outer canvas (v: 0.34..0.68): woven canvas with heavy weathered sand-stained lower hem
    # Inner liner (v: 0.70..0.83): shadowed warm ochre interior canvas
    # Wood poles & stakes (u: 0.01..0.52, v: 0.85..0.99): seasoned cedar
    # Hemp ropes & brass grommets (u: 0.55..0.99, v: 0.85..0.99): twisted hemp / weathered brass
    UV_ROOF = (0.01, 0.01, 0.99, 0.33)
    UV_WALL = (0.01, 0.34, 0.99, 0.68)
    UV_INNER = (0.01, 0.70, 0.99, 0.83)
    UV_WOOD = (0.01, 0.85, 0.52, 0.99)
    UV_ROPE = (0.55, 0.85, 0.99, 0.99)

    # 1. Two pitched roof slopes with draped catenary cloth sag & tension folds from the 3 eave corners
    seg_z = 22
    seg_s = 12
    for side in (-1.0, 1.0):
        outer = np.zeros((seg_z + 1, seg_s + 1, 3), dtype=np.float64)
        inner = np.zeros((seg_z + 1, seg_s + 1, 3), dtype=np.float64)
        for iz in range(seg_z + 1):
            fz = iz / seg_z
            z = -half_d + fz * d
            # Gentle ridge dip between front & back king poles
            ridge_sag = -0.065 * math.sin(fz * math.pi)
            # Tension pull near front, middle, and back eave anchor points
            eave_sag = -0.032 * abs(math.sin(fz * 2.0 * math.pi))
            for is_ in range(seg_s + 1):
                fs = is_ / seg_s  # 0=ridge, 1=eave
                x = side * (0.02 + fs * (half_w - 0.02))
                y = (ridge_y + ridge_sag) * (1.0 - fs) + (eave_y + eave_sag * fs) * fs
                # Natural catenary cloth sag + multi-frequency draped cloth folds
                sag = -0.095 * math.sin(fs * math.pi) * (0.62 + 0.38 * math.sin(fz * math.pi))
                fold_a = 0.028 * math.sin(fz * math.pi * 6.0 + fs * 1.8) * math.sin(fs * math.pi)
                fold_b = 0.014 * math.cos(fz * math.pi * 11.0 - fs * 2.6) * (fs ** 0.7) * (1.0 - fs * 0.4)
                y += sag + fold_a + fold_b
                outer[iz, is_] = (x, y, z)
                inner[iz, is_] = (x - side * 0.018, y - 0.022, z)
        if side < 0:
            outer = outer[:, ::-1, :]
            inner = inner[:, ::-1, :]
        # Transpose so V runs from ridge (top) to eave (bottom) and U runs along Z!
        outer_uv = np.transpose(outer, (1, 0, 2))
        inner_uv = np.transpose(inner[:, ::-1, :], (1, 0, 2))
        mb.add_grid(xform_pts(outer_uv), uv_rect=UV_ROOF, double_sided=False)
        mb.add_grid(xform_pts(inner_uv), uv_rect=UV_INNER, double_sided=False)

    # 2. Two vertical side walls (eave down to sand floor with draped vertical cloth folds & flared hem)
    seg_w = 10
    for side in (-1.0, 1.0):
        outer = np.zeros((seg_z + 1, seg_w + 1, 3), dtype=np.float64)
        inner = np.zeros((seg_z + 1, seg_w + 1, 3), dtype=np.float64)
        for iz in range(seg_z + 1):
            fz = iz / seg_z
            z = -half_d + fz * d
            eave_sag = -0.032 * abs(math.sin(fz * 2.0 * math.pi))
            for iw in range(seg_w + 1):
                fw = iw / seg_w  # 0=eave, 1=floor
                y = (eave_y + eave_sag) * (1.0 - fw) + (-half_h) * fw
                # Vertical draped folds + slight outward skirt flare at the sand hem
                drape = (
                    0.026 * math.sin(fz * math.pi * 6.0 + 0.5) * math.sin(fw * math.pi)
                    + 0.014 * math.sin(fz * math.pi * 12.0 + fw * 1.4) * (0.3 + 0.7 * fw)
                )
                flare = 0.055 * (fw ** 1.5) + drape
                x = side * (half_w + flare)
                outer[iz, iw] = (x, y, z)
                inner[iz, iw] = (x - side * 0.018, y, z)
        if side < 0:
            outer = outer[:, ::-1, :]
            inner = inner[:, ::-1, :]
        # Transpose so V runs from eave (top, 0.34) down to sand hem (bottom, 0.68)!
        outer_uv = np.transpose(outer, (1, 0, 2))
        inner_uv = np.transpose(inner[:, ::-1, :], (1, 0, 2))
        mb.add_grid(xform_pts(outer_uv), uv_rect=UV_WALL, double_sided=False)
        mb.add_grid(xform_pts(inner_uv), uv_rect=UV_INNER, double_sided=False)

    # 3. Closed back gable wall (-Z) with draped canvas folds & sand-stained lower hem (V=0 top -> V=1 bottom)
    gb_x, gb_y = 14, 10
    back = np.zeros((gb_y + 1, gb_x + 1, 3), dtype=np.float64)
    for iy in range(gb_y + 1):
        fy = 1.0 - (iy / gb_y)  # row 0 = top (ridge/eave), row gb_y = bottom (sand floor)
        for ix in range(gb_x + 1):
            fx = (ix / gb_x) * 2.0 - 1.0  # -1..1
            x = fx * half_w
            top_y = ridge_y * (1.0 - abs(fx)) + eave_y * abs(fx)
            y = -half_h + fy * (top_y - (-half_h))
            fold = 0.032 * math.sin(fx * math.pi * 3.0) * math.sin(fy * math.pi)
            z = -half_d - 0.045 * math.sin(fy * math.pi) * (1.0 - abs(fx) * 0.45) - fold
            back[iy, ix] = (x, y, z)
    mb.add_grid(xform_pts(back), uv_rect=UV_WALL, double_sided=True)

    # 4. Tied-back front entrance flaps (+Z, left & right open mouth) with draped folds
    for side in (-1.0, 1.0):
        flap = np.zeros((11, 7, 3), dtype=np.float64)
        for iy in range(11):
            fy = 1.0 - (iy / 10.0)  # row 0 = top, row 10 = bottom (sand hem)
            for ix in range(7):
                fx = ix / 6.0  # 0=outer corner, 1=inner opening edge
                open_frac = 0.62 * (1.0 - fy * 0.78)
                x_edge = side * (half_w * (1.0 - (1.0 - open_frac) * fx))
                top_y = ridge_y * (1.0 - abs(x_edge) / half_w) + eave_y * (abs(x_edge) / half_w)
                y = -half_h + fy * (top_y - (-half_h))
                curl_z = half_d + 0.16 * fx * (1.0 - fy * 0.65) + 0.022 * math.sin(fy * math.pi * 3.0 + fx * 2.0)
                flap[iy, ix] = (x_edge, y, curl_z)
        if side < 0:
            flap = flap[:, ::-1, :]
        mb.add_grid(xform_pts(flap), uv_rect=UV_WALL, double_sided=True)

    # 5. Wooden ridge pole, front/back king poles, 6 eave corner poles
    mb.add_cylinder(0.034, 0.034, d + 0.34, segs=8, matrix=T @ make_transform(0.0, ridge_y + 0.015, 0.0, math.pi * 0.5, 0.0, 0.0), uv_rect=UV_WOOD)
    for z_end in (-half_d - 0.06, half_d + 0.06):
        mb.add_cylinder(0.036, 0.042, h + 0.12, segs=8, matrix=T @ make_transform(0.0, 0.04, z_end), uv_rect=UV_WOOD)
    for side in (-1.0, 1.0):
        for zp in (-half_d + 0.04, 0.0, half_d - 0.04):
            mb.add_cylinder(0.022, 0.025, eave_y - (-half_h) + 0.08, segs=6,
                            matrix=T @ make_transform(side * (half_w - 0.025), (-half_h + eave_y) * 0.5, zp), uv_rect=UV_WOOD)

    # 6. Taut hemp guy-lines anchored directly at the exact eave corners & mid-eave with grommet rings + stakes
    for side in (-1.0, 1.0):
        for zp in (-half_d + 0.03, 0.0, half_d - 0.03):
            # Exact eave vertex (where eave_sag == 0 at fz = 0, 0.5, 1.0)
            p_eave_local = [side * half_w, eave_y, zp]
            p_eave = xform_pts(p_eave_local)
            # Small tie-down grommet/collar right on the eave corner
            mb.add_box(0.045, 0.045, 0.045, matrix=T @ make_transform(side * half_w, eave_y, zp), uv_rect=UV_ROPE)
            stake_z = zp * 1.06
            p_stake = xform_pts([side * (half_w + 0.72), -half_h + 0.08, stake_z])
            mb.add_tube(p_eave, p_stake, 0.0085, segs=6, uv_rect=UV_ROPE)
            mb.add_cylinder(0.015, 0.010, 0.26, segs=6,
                            matrix=T @ make_transform(side * (half_w + 0.74), -half_h + 0.06, stake_z, 0.0, 0.0, -side * 0.34),
                            uv_rect=UV_WOOD)

    return mb.write_glb(GLB_PATH, name="camp_canvas_tent_mesh")


def build_maps():
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    tau = 2.0 * math.pi

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.5, dtype=np.float32)
    rough = np.full((size, size), 0.94, dtype=np.float32)
    ao = np.full((size, size), 0.92, dtype=np.float32)
    metal = np.full((size, size), 0.0, dtype=np.float32)

    # Fine woven heavy duck canvas grain (high-frequency subtle weave, zero medium-frequency plaid!)
    weave_fine = (np.sin(uu * 240.0 * math.pi) * 0.5 + np.sin(vv * 240.0 * math.pi) * 0.5) * 0.022
    weave = weave_fine

    # Organic cloth blotch / sun-aging & windblown desert dust mottling
    mottle = (
        0.5
        + 0.22 * np.sin(tau * (2.0 * uu + 1.0 * vv) + 0.7)
        + 0.16 * np.cos(tau * (4.0 * uu - 3.0 * vv) + 1.9)
        + 0.12 * np.sin(tau * (7.0 * uu + 5.0 * vv) + 0.4)
    )

    # Vertical stitched canvas panel seams (4 panels along tent length)
    seams = np.exp(-((np.mod(uu * 4.0 + 0.5, 1.0) - 0.5) / 0.016) ** 2)
    # Soft vertical draped cloth fold shading aligned with mesh folds
    fold_shade = np.sin(uu * math.pi * 6.0 + 0.5) * 0.065 + np.sin(uu * math.pi * 12.0) * 0.025

    # 1. Outer ROOF canvas (v < 0.34): sun-bleached expedition khaki-cream with stitched seams & ridge/eave wear
    m_roof = vv < 0.34
    v_roof = np.clip(vv / 0.34, 0.0, 1.0)  # 0=ridge, 1=eave
    eave_wear = np.clip((v_roof - 0.65) / 0.35, 0.0, 1.0) * (0.65 + 0.35 * mottle)
    ridge_wear = np.clip((0.18 - v_roof) / 0.18, 0.0, 1.0) * 0.45
    r_r = np.clip(0.80 - eave_wear * 0.16 - ridge_wear * 0.10 - seams * 0.14 + fold_shade + weave + (mottle - 0.5) * 0.08, 0.28, 0.92)
    r_g = np.clip(0.71 - eave_wear * 0.20 - ridge_wear * 0.12 - seams * 0.14 + fold_shade * 0.9 + weave + (mottle - 0.5) * 0.08, 0.22, 0.85)
    r_b = np.clip(0.51 - eave_wear * 0.22 - ridge_wear * 0.13 - seams * 0.12 + fold_shade * 0.7 + weave + (mottle - 0.5) * 0.06, 0.14, 0.68)
    albedo[m_roof] = np.stack([r_r, r_g, r_b], axis=-1)[m_roof]
    height[m_roof] = np.clip(0.55 + weave * 3.8 - seams * 0.24 + fold_shade * 1.4, 0.0, 1.0)[m_roof]
    ao[m_roof] = np.clip(0.92 - seams * 0.28 - eave_wear * 0.16 + fold_shade * 0.6, 0.52, 1.0)[m_roof]
    rough[m_roof] = np.clip(0.93 + eave_wear * 0.04, 0.88, 0.98)[m_roof]

    # 2. Outer WALL & GABLE canvas (0.34 <= v < 0.69): woven khaki canvas with strong sand-stained lower hem
    m_wall = (vv >= 0.34) & (vv < 0.69)
    v_wall = np.clip((vv - 0.34) / 0.35, 0.0, 1.0)  # 0=eave/ridge, 1=sand hem
    # Uneven desert-dust & damp sand-stain climbing 45% up from the lower hem
    hem_wave = 0.08 * np.sin(uu * tau * 3.0 + 0.8) + 0.05 * np.cos(uu * tau * 7.0 - 0.3) + 0.06 * (mottle - 0.5)
    sand_stain = np.clip((v_wall - 0.48 + hem_wave) / 0.52, 0.0, 1.0) ** 1.35
    deep_hem = np.clip((v_wall - 0.78 + hem_wave * 0.6) / 0.22, 0.0, 1.0)
    # Blend clean weathered canvas -> warm desert umber/ochre sand-stained lower hem
    base_r = 0.78 - seams * 0.15 + fold_shade + weave + (mottle - 0.5) * 0.09
    base_g = 0.69 - seams * 0.15 + fold_shade * 0.9 + weave + (mottle - 0.5) * 0.09
    base_b = 0.50 - seams * 0.12 + fold_shade * 0.7 + weave + (mottle - 0.5) * 0.07
    stain_r = 0.46 + (mottle - 0.5) * 0.08 + weave
    stain_g = 0.33 + (mottle - 0.5) * 0.06 + weave
    stain_b = 0.19 + (mottle - 0.5) * 0.04 + weave
    w_r = np.clip(base_r * (1.0 - sand_stain * 0.75) + stain_r * (sand_stain * 0.75) - deep_hem * 0.10, 0.18, 0.90)
    w_g = np.clip(base_g * (1.0 - sand_stain * 0.80) + stain_g * (sand_stain * 0.80) - deep_hem * 0.09, 0.13, 0.82)
    w_b = np.clip(base_b * (1.0 - sand_stain * 0.85) + stain_b * (sand_stain * 0.85) - deep_hem * 0.06, 0.08, 0.66)
    albedo[m_wall] = np.stack([w_r, w_g, w_b], axis=-1)[m_wall]
    height[m_wall] = np.clip(0.55 + weave * 4.0 - seams * 0.25 + fold_shade * 1.6, 0.0, 1.0)[m_wall]
    ao[m_wall] = np.clip(0.90 - seams * 0.30 - sand_stain * 0.26 - deep_hem * 0.12 + fold_shade * 0.7, 0.42, 1.0)[m_wall]
    rough[m_wall] = np.clip(0.94 + sand_stain * 0.04, 0.90, 0.99)[m_wall]

    # 3. Inner liner region (0.69 <= v < 0.84): warm shadowed ochre canvas interior
    m_inner = (vv >= 0.69) & (vv < 0.84)
    albedo[m_inner] = np.stack([
        np.clip(0.38 + weave * 0.7 + (mottle - 0.5) * 0.06, 0.16, 0.52),
        np.clip(0.30 + weave * 0.6 + (mottle - 0.5) * 0.05, 0.12, 0.42),
        np.clip(0.20 + weave * 0.4 + (mottle - 0.5) * 0.04, 0.08, 0.30),
    ], axis=-1)[m_inner]
    height[m_inner] = np.clip(0.45 + weave * 2.5, 0.0, 1.0)[m_inner]
    rough[m_inner] = 0.96
    ao[m_inner] = 0.62

    # 4. Wood poles & stakes (v >= 0.84, u < 0.54): weathered sun-baked cedar grain
    grain = np.sin(uu * 95.0 * math.pi + np.sin(vv * 18.0 * math.pi) * 1.8) * 0.06
    m_wood = (vv >= 0.84) & (uu < 0.54)
    albedo[m_wood] = np.stack([
        np.clip(0.40 + grain, 0.16, 0.60),
        np.clip(0.25 + grain * 0.75, 0.10, 0.42),
        np.clip(0.14 + grain * 0.50, 0.05, 0.26),
    ], axis=-1)[m_wood]
    height[m_wood] = np.clip(0.5 + grain * 4.0, 0.0, 1.0)[m_wood]
    rough[m_wood] = 0.86
    ao[m_wood] = 0.84

    # 5. Hemp ropes & eave corner lashings (v >= 0.84, u >= 0.54)
    twist = np.sin((uu * 75.0 + vv * 75.0) * math.pi) * 0.08
    m_rope = (vv >= 0.84) & (uu >= 0.54)
    albedo[m_rope] = np.stack([
        np.clip(0.56 + twist, 0.32, 0.74),
        np.clip(0.44 + twist * 0.85, 0.24, 0.62),
        np.clip(0.26 + twist * 0.65, 0.14, 0.42),
    ], axis=-1)[m_rope]
    height[m_rope] = np.clip(0.5 + twist * 3.5, 0.0, 1.0)[m_rope]
    rough[m_rope] = 0.95
    ao[m_rope] = 0.82

    save_png_rgb(albedo, ALBEDO_PATH)
    h_256 = np.asarray(
        Image.fromarray((np.clip(height, 0, 1) * 255).astype(np.uint8)).resize((256, 256), Image.BILINEAR),
        dtype=np.float32,
    ) / 255.0
    save_png_rgb(normal_from_height(h_256, 3.2, 3.2), NORMAL_PATH)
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
