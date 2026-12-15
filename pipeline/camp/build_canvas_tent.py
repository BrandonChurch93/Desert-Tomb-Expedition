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

    # Deterministic organic dirt/dust & sun-fading mottling matching 3d068223
    rng = np.random.default_rng(192203)
    def smooth_n(grid_n):
        raw = rng.uniform(0.0, 1.0, (grid_n, grid_n)).astype(np.float32)
        return np.asarray(Image.fromarray((raw * 255).astype(np.uint8)).resize((size, size), Image.BILINEAR), dtype=np.float32) / 255.0

    patch = 0.60 * smooth_n(8) + 0.40 * smooth_n(16)
    dirt = 0.55 * smooth_n(16) + 0.45 * smooth_n(32)
    streak = smooth_n(24)

    # Crisp heavy expedition duck-linen cross-weave cleanly resolved at 512x512
    weave_u = np.sin(uu * 96.0 * tau) * 0.5 + 0.5
    weave_v = np.sin(vv * 96.0 * tau) * 0.5 + 0.5
    weave = (weave_u + weave_v) * 0.5
    slub = (np.sin(uu * 38.0 * tau + (dirt - 0.5) * 4.0) * 0.5 + 0.5) * 0.55 + (np.sin(vv * 48.0 * tau + (patch - 0.5) * 3.5) * 0.5 + 0.5) * 0.45
    weave_var = (weave - 0.5) * 0.065 + (slub - 0.5) * 0.045

    # Pronounced taut cloth drape folds & diagonal wind-tension creases
    drape_a = np.sin((uu * 3.5 + (patch - 0.5) * 0.55) * tau)
    drape_b = np.sin((uu * 7.0 + vv * 0.8 + (dirt - 0.5) * 0.45) * tau)
    wind_crease = np.sin((uu * 5.0 + vv * 6.5 + (patch - 0.5) * 0.75) * tau)
    fold_crease = (
        np.clip(-drape_a, 0.0, 1.0) ** 2.0 * 0.24
        + np.clip(-drape_b, 0.0, 1.0) ** 2.1 * 0.14
        + np.clip(-wind_crease, 0.0, 1.0) ** 2.2 * 0.11
    )
    fold_ridge = (
        np.clip(drape_a, 0.0, 1.0) * 0.20
        + np.clip(drape_b, 0.0, 1.0) * 0.12
        + np.clip(wind_crease, 0.0, 1.0) * 0.09
    )

    # Felled stitched canvas panel seams (4 panels along tent length)
    panel_pos = np.mod(uu * 4.0, 1.0)
    seam_off = panel_pos - 0.5
    seam_shadow = np.exp(-((seam_off + 0.016) / 0.015) ** 2) * 0.34
    seam_hl = np.exp(-((seam_off - 0.014) / 0.016) ** 2) * 0.18
    stitch = (
        np.exp(-((seam_off - 0.022) / 0.006) ** 2) * 0.24 * (0.5 + 0.5 * np.sin(vv * 84.0 * tau))
        + np.exp(-((seam_off + 0.004) / 0.006) ** 2) * 0.20 * (0.5 + 0.5 * np.sin(vv * 84.0 * tau))
    )
    panel_idx = np.floor(uu * 4.0).astype(np.int32) % 4
    panel_tint = np.where(panel_idx % 2 == 0, 0.018, -0.018)

    # 1. Outer ROOF canvas (v < 0.34): sun-bleached cream-linen with drape folds, weave & dusty eave patina
    m_roof = vv < 0.34
    v_roof = np.clip(vv / 0.34, 0.0, 1.0)  # 0=ridge, 1=eave
    eave_dust = np.clip((v_roof - 0.58) / 0.42, 0.0, 1.0) ** 1.35 * (0.65 + 0.35 * patch)
    ridge_wear = np.clip((0.18 - v_roof) / 0.18, 0.0, 1.0) * 0.38
    grime = np.clip((patch - 0.38) * 1.85, 0.0, 1.0) ** 1.4 * 0.45
    stain_r = (dirt - 0.45) * 0.38 + grime + (streak - 0.47) * 0.22 + eave_dust * 0.72 + ridge_wear * 0.35 + seam_shadow + stitch * 0.65 + fold_crease * 0.58
    bleach_r = fold_ridge * 0.08 - fold_crease * 0.08 + seam_hl * 0.06 + panel_tint + weave_var + (patch - 0.5) * 0.07
    r_r = np.clip(0.82 * (1.0 - stain_r * 0.40) + bleach_r + eave_dust * 0.08, 0.24, 0.94)
    r_g = np.clip(0.75 * (1.0 - stain_r * 0.44) + bleach_r * 0.96 + eave_dust * 0.03, 0.20, 0.88)
    r_b = np.clip(0.64 * (1.0 - stain_r * 0.50) + bleach_r * 0.90 - eave_dust * 0.05, 0.14, 0.78)
    albedo[m_roof] = np.stack([r_r, r_g, r_b], axis=-1)[m_roof]
    height[m_roof] = np.clip(0.50 + fold_ridge * 0.26 - fold_crease * 0.30 + weave * 0.22 + seam_hl * 0.18 - seam_shadow * 0.18 - stitch * 0.14 + (dirt - 0.5) * 0.12, 0.04, 0.96)[m_roof]
    ao[m_roof] = np.clip(0.92 - seam_shadow * 0.35 - eave_dust * 0.20 - fold_crease * 0.25, 0.46, 1.0)[m_roof]
    rough[m_roof] = np.clip(0.89 + eave_dust * 0.07 + weave * 0.05, 0.86, 0.99)[m_roof]

    # 2. Outer WALL & GABLE canvas (0.34 <= v < 0.69): woven linen with rich weathered umber lower hem
    m_wall = (vv >= 0.34) & (vv < 0.69)
    v_wall = np.clip((vv - 0.34) / 0.35, 0.0, 1.0)  # 0=eave/ridge, 1=sand hem
    hem_wave = 0.09 * np.sin(uu * tau * 3.0 + 0.8) + 0.06 * np.cos(uu * tau * 7.0 - 0.3) + 0.08 * (patch - 0.5)
    sand_stain = np.clip((v_wall - 0.42 + hem_wave) / 0.58, 0.0, 1.0) ** 1.30
    deep_hem = np.clip((v_wall - 0.76 + hem_wave * 0.6) / 0.24, 0.0, 1.0)
    stain_w = (dirt - 0.45) * 0.36 + grime * 0.85 + (streak - 0.47) * 0.20 + sand_stain * 0.72 + seam_shadow + stitch * 0.62 + fold_crease * 0.56
    bleach_w = fold_ridge * 0.08 - fold_crease * 0.08 + seam_hl * 0.06 + panel_tint + weave_var + (patch - 0.5) * 0.07
    w_r = np.clip(0.82 * (1.0 - stain_w * 0.38) + bleach_w + sand_stain * 0.08 - deep_hem * 0.06, 0.22, 0.93)
    w_g = np.clip(0.75 * (1.0 - stain_w * 0.43) + bleach_w * 0.96 + sand_stain * 0.02 - deep_hem * 0.06, 0.17, 0.87)
    w_b = np.clip(0.64 * (1.0 - stain_w * 0.50) + bleach_w * 0.90 - sand_stain * 0.06 - deep_hem * 0.05, 0.11, 0.77)
    albedo[m_wall] = np.stack([w_r, w_g, w_b], axis=-1)[m_wall]
    height[m_wall] = np.clip(0.50 + fold_ridge * 0.28 - fold_crease * 0.32 + weave * 0.24 + seam_hl * 0.18 - seam_shadow * 0.20 - stitch * 0.14 + (dirt - 0.5) * 0.12, 0.04, 0.96)[m_wall]
    ao[m_wall] = np.clip(0.90 - seam_shadow * 0.35 - sand_stain * 0.30 - deep_hem * 0.16 - fold_crease * 0.26, 0.38, 1.0)[m_wall]
    rough[m_wall] = np.clip(0.90 + sand_stain * 0.08 + weave * 0.04, 0.88, 0.99)[m_wall]

    # 3. Inner liner region (0.69 <= v < 0.84): warm shadowed ochre canvas interior
    m_inner = (vv >= 0.69) & (vv < 0.84)
    albedo[m_inner] = np.stack([
        np.clip(0.38 + weave_var * 0.7 + (patch - 0.5) * 0.06, 0.16, 0.52),
        np.clip(0.30 + weave_var * 0.6 + (patch - 0.5) * 0.05, 0.12, 0.42),
        np.clip(0.20 + weave_var * 0.4 + (patch - 0.5) * 0.04, 0.08, 0.30),
    ], axis=-1)[m_inner]
    height[m_inner] = np.clip(0.45 + weave * 0.20, 0.0, 1.0)[m_inner]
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
    # Full 512x512 normal & ORM so canvas weave, seams, and cloth drape folds stay crisp!
    save_png_rgb(normal_from_height(height, 4.6, 4.6), NORMAL_PATH)
    orm_512 = np.stack([ao, rough, metal], axis=-1)
    save_png_rgb(orm_512, ORM_PATH)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_canvas_tent: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
